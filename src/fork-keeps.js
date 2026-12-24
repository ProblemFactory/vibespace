'use strict';
/**
 * PURE — WHAT A BRANCH KEEPS OF THE CONVERSATION IT COMES FROM (row B-a545, 主开发 r16905 / r16912, lane bl-accounts).
 *
 * THE LAW: a branch never starts with more leave than its source keeps, and never with more than a branch takes today.
 *  ① THE PERMISSION MODE is the narrower of two: the one the source keeps (saved with it; with none saved, the one its program runs in now) and the one a branch would take without this rule (what its
 *    create names: the instance's default). A source that keeps a wider one gives nothing away: the default stands.
 *  ② THE ORDER of a program's modes is written once, in its own descriptor (`spawn.permissionOrder`, «a < b = c < d», narrow to wide). A pair it cannot order (a word it does not hold, a setting nobody
 *    could read) takes the one that asks more: the narrowest of what IS known of the two and the mode the program asks in (`spawn.strictestPermission`). A program that declares no such mode goes on in the source's.
 *  ③ THE TOOLS picked for the source come along where they narrow, and only there: a tool switched off is off in the branch; a sandbox or an approval picked by hand (Codex) comes where it keeps within the mode the
 *    branch starts in (src/codex-permission-table.js codexPickWithin, each half by itself). A tool let through without asking, or a wider sandbox, stays behind.
 *  ④ WHAT WAS TAKEN FROM THE SOURCE IS KEPT WITH THE BRANCH (src/stated-picks.js), else its next start would take the default again. What was the default is not.
 * The reader of what a source keeps, and the one caller of this: src/server/fork-start.js.
 */
const { codexPickWithin } = require('./codex-permission-table.js');
const { toolAllowlistArgs } = require('./backend-caps.js');
const word = (v) => (typeof v === 'string' ? v.trim() : '');

/** «plan < default = manual < auto» → Map word → its place, narrow to wide; a row that is no such line gives an empty one: then nothing is ordered */
function orderOf(row) {
  const out = new Map();
  word(row).split('<').forEach((step, i) => { for (const w of step.split('=')) if (word(w)) out.set(word(w), i); });
  return out;
}

/** …and is this its widest one: nothing it could be started in gives more leave */
const isWidest = (mode, row) => { const at = orderOf(row); return at.has(word(mode)) && at.get(word(mode)) === Math.max(...at.values()); };

/** ①② → { mode, from }: `mode` '' = none is named, the program's own setting decides · `from`: 'today' (nothing of the source's), 'same' (both name it), 'kept' (the source's), 'asks' (the program's asking mode)
 *  @param {string|null} o.kept   the mode the source keeps; '' = it keeps none; null = it keeps one, and which is not known
 *  @param {string} o.today  the mode this create names; '' = none
 *  @param {string|null} o.own    the mode the program runs in where none is named; null = not known
 *  @param {string} o.order, o.asks   the descriptor's two rows */
function branchMode({ kept = '', today = '', own = null, order = '', asks = '' } = {}) {
  const now = word(today), was = kept === null ? null : word(kept), at = orderOf(order), ask = word(asks);
  if (was === '') return { mode: now, from: 'today' };
  if (was !== null && was === now) return { mode: now, from: 'same' };
  const T = now || word(own), known = (m) => m !== null && at.has(m);
  if (known(was) && known(T)) return at.get(was) < at.get(T) ? { mode: was, from: 'kept' } : { mode: now, from: at.get(was) === at.get(T) ? 'same' : 'today' };
  if (!ask) return was === null ? { mode: now, from: 'today' } : { mode: was, from: 'kept' };
  const least = [[was, was, 'kept'], [T, now, 'today'], [ask, ask, 'asks']].filter(([m]) => known(m)).sort((a, b) => at.get(a[0]) - at.get(b[0]))[0];
  return least ? { mode: least[1], from: least[2] } : { mode: ask, from: 'asks' };
}

/** ③ → { keeps, tools }: `keeps` = what of the source's pick narrows, in the shape a start reads (`{deny}` · `{sandbox, approval}`), null: nothing does · `tools` = the pick the branch starts with: that, over the one
 *  its create names (`asked`; no page names one), or null. A tool the source has switched off is let through by no create */
function branchTools({ backend = 'claude', kept = null, asked = null, mode = '' } = {}) {
  const p = toolAllowlistArgs({ backend, pick: kept }), a = toolAllowlistArgs({ backend, pick: asked }), keeps = {}, tools = { ...(a.pick || {}) };
  if (p.kind === 'tools' && p.deny.length) { keeps.deny = p.deny; tools.deny = [...new Set([...a.deny, ...p.deny])]; tools.allow = a.allow.filter((x) => !p.deny.includes(x)); }
  if (p.kind === 'sandbox') for (const k of ['sandbox', 'approval']) if (p[k] && codexPickWithin(mode, { [k]: p[k] })) keeps[k] = tools[k] = p[k];
  const some = (o) => (Object.keys(o).length ? o : null);
  return { keeps: some(keeps), tools: some(tools) };
}

module.exports = { orderOf, isWidest, branchMode, branchTools };
