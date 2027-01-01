'use strict';
/**
 * PURE — HOW EACH STATE OF A CONVERSATION IS KNOWN, PROGRAM BY PROGRAM (row B-5418; the person, 2026-12-31: «这些都是有稳定source of truth跨harness工作的吗？»; 主开发 r19864). Every description of a program has a row for each of them (`nowFrom`), or it is refused at the hub's start: whoever adds a program says by which
 * word OF THE PROGRAM'S OWN a state is known, or `null`: NOT KNOWN. Then the page says less («works», «at rest», «open in a terminal»), and never guesses. Nothing is ever read out of what an agent writes.
 *   by     the program's own word for it · from   'recorded': said by the real program in a recording that the tree has (`of`: which build), and walked through the hub by scripts/test-states-by-program.mjs · 'format': made after its protocol and walked there; nobody has recorded that moment yet
 *   where  only there, if not everywhere
 * `kept(side)`: WHAT OUTLIVES THE HUB. A hub that starts anew has an empty list of each chat; its wrapper went on, and its own file (`side`) says what stood open → { helpers: how many work on, or null: it does not say · asks: the questions its turn stands still for · left: those it went on without }. Claude's open question is its own state word, in the ring
 * What every program shares is the hub's own and has no row: whether it runs at all, whether its machine is reached, a question in For you, its team's hold, a limit it waits behind (src/conv-now.js).
 */
const CHAT = Object.freeze({
  begins: 'a turn begins', ends: 'the turn is over: at its end, stopped, or failed', thinks: 'it makes a thought', writes: 'it writes an answer', runs: 'a command runs', works: 'any other step runs', yes: 'it stands still for your yes before it acts', asks: 'it asks you a question and waits for the answer',
  helpers: 'it waits for helpers of its own, in its turn', behind: 'helpers that work on once its turn is over',
}), TERMINAL = 'terminal', KEYS = Object.freeze([...Object.keys(CHAT), TERMINAL]), FROM = Object.freeze(['recorded', 'format']);
/** → what is wrong with a description's rows, [] = nothing. A program without a chat has the terminal's row alone */
function nowFromErrs(h) {
  const t = h && h.nowFrom, want = h && h.kind === 'chat' ? KEYS : [TERMINAL]; if (!t || typeof t !== 'object') return ['no row at all'];
  const errs = Object.keys(t).filter((k) => !want.includes(k) && !(h.kind === 'chat' && k === 'kept')).map((k) => `«${k}» is no state`);
  for (const k of want) { if (!Object.hasOwn(t, k)) { errs.push(`no row for «${k}»`); continue; } const r = t[k]; if (r !== null && !(r && typeof r.by === 'string' && r.by.trim() && FROM.includes(r.from) && (r.from !== 'recorded' || (typeof r.of === 'string' && r.of)))) errs.push(`«${k}»: neither known by a word of the program's own nor null`); }
  if (h.kind === 'chat' && typeof t.kept !== 'function') errs.push('it does not say what of it outlives a start of the hub (kept)');
  if (h.kind === 'chat') for (const f of ['seesNow', 'helpersNow']) if (!h.Normalizer || typeof h.Normalizer.prototype[f] !== 'function') errs.push(`its list does not answer ${f}()`);
  return errs;
}
const assertNowFrom = (h) => { const e = nowFromErrs(h); if (e.length) throw new Error(`harness "${h.id}" does not say how its states are known (nowFrom, src/harnesses/now-from.js): ${e.join('; ')}`); };
const count = (n) => (Number.isInteger(n) && n >= 0 ? n : null), names = (o) => Object.keys((o && typeof o === 'object' && o) || {});   // (for `kept`)
const recorded = (of, by, more) => Object.freeze({ by, from: 'recorded', of, ...more }), format = (by, more) => Object.freeze({ by, from: 'format', ...more });
module.exports = { CHAT, KEYS, FROM, nowFromErrs, assertNowFrom, recorded, format, count, names };
