'use strict';
// WHO SET A VALUE, AND WHEN (row B-6631, the owner through 主开发 r19851) — PURE (CJS: the hub's stores write it, the page reads it). What new conversations start on, who is in a pool and in which order, which agents may use a key, a computer
// that stays free of VibeSpace's tools: each of them has one small mark beside it, IN THE RECORD THAT OWNS THE VALUE. There is no second store of them, and the mark admits nobody to anything: it explains.
//   · A MARK NAMES THE VALUE IT SPEAKS OF (`v`), and counts only while that is the value. Whatever changes one without writing its mark (an older release, a file put back by hand) leaves «not known», never a wrong name.
//   · THE AUTHOR has the shape of the book of decisions (src/trail.js there): { kind, id?, name? }. kind = `person` (id: the handle of a sign-in, name: its browser), `agent` (a conversation), `key` (an automation key),
//     `hub` (VibeSpace itself, id: one of RULES), `unknown`. It is minted by src/server/who-set.js, never typed by a caller from outside.
//   · A PAGE is told the kind, the name and the time, never the handle of a sign-in (`told`).

const KINDS = Object.freeze(['person', 'agent', 'key', 'hub', 'unknown']);
/** what VibeSpace does with one of these values by itself */
const RULES = Object.freeze(['first-signin', 'account-gone', 'pool-empty', 'key-gone', 'folded', 'import']);
const line = (v, most) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);

/** anything → an author; what is none is `unknown` */
function authorOf(by) {
  const b = by && typeof by === 'object' && !Array.isArray(by) ? by : {}, kind = KINDS.includes(b.kind) ? b.kind : 'unknown', id = line(b.id, 120), name = line(b.name, 120);
  if (kind === 'hub') return RULES.includes(id) ? { kind, id } : { kind: 'unknown' };
  return { kind, ...(id && kind !== 'unknown' ? { id } : {}), ...(name && kind !== 'unknown' ? { name } : {}) };
}
const hub = (rule) => authorOf({ kind: 'hub', id: rule });

/** one value as a mark names it: a list by its ids as they stand, no list (`null`: all of them) and no value by a word of their own */
const keyOf = (v) => (v === undefined || v === null ? '-' : Array.isArray(v) ? `[${v.map(String).join(' ')}]` : `=${v}`);
/** …of a list whose order says nothing */
const setKey = (v) => keyOf(Array.isArray(v) ? v.map(String).sort() : v);

/** `was`: the mark that this one takes the place of, for a press that is taken back (one step, no further) */
const mark = (v, by, at, was = null) => ({ v, at: Number(at) > 0 ? Number(at) : 0, by: authorOf(by), ...(was ? { was: { v: was.v, at: was.at, by: was.by } } : {}) });
/** a kept mark, read again → a mark | null */
const markOf = (m) => (m && typeof m === 'object' && typeof m.v === 'string' && Number(m.at) > 0 ? mark(m.v, m.by, m.at, m.was ? markOf({ ...m.was, was: null }) : null) : null);
/** does it speak of the value that stands → the mark | null */
const stands = (m, v) => { const x = markOf(m); return x && x.v === v ? x : null; };
/** the mark after a write: somebody who sets what stands already decides nothing anew */
const after = (m, was, is, by, at) => { const had = stands(m, was); return was === is && had ? had : mark(is, by, at, had); };
/** …and after a press that is taken back: the mark that stood before it, where that is the value again */
const back = (m, was, is, by, at) => { const had = stands(m, was); return had && had.was && had.was.v === is ? markOf(had.was) : after(m, was, is, by, at); };
/** …and where the value only lost what is gone (an account that was removed), its author stays */
const carried = (m, was, is) => { const had = stands(m, was); return had ? { ...had, v: is } : null; };

/** what a page reads: { kind, rule?, name?, at } | null: not known */
const told = (m, v) => { const x = stands(m, v); return x ? { kind: x.by.kind, ...(x.by.kind === 'hub' ? { rule: x.by.id } : {}), ...(x.by.name ? { name: x.by.name } : {}), at: x.at } : null; };

module.exports = { KINDS, RULES, authorOf, hub, keyOf, setKey, mark, markOf, stands, after, back, carried, told };
