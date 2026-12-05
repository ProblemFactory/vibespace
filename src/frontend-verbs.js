'use strict';
// THE PAIRED FRONTENDS' READ VERBS — PURE (row B-3dc8 P2 U3, lane bl-tests-chrome; 主开发 r8980 — the ten lines:
// lines/bl-tests-chrome-b3dc8-u3-ten-lines.md). A CLOSED table, one row a verb, in the automation keys' row shape
// {verb, layer, billed, args}: every verb here READS (layer 'read', billed false) — a verb that writes, wakes, decides or bills is
// out of this row until the owner's own line (r8757). Arguments are judged by the automation keys' OWN validators
// (src/automation-keys.js argsOf / idArg / shapeArg), imported, never copied; an unknown argument is refused by name (bad_args).
//   hello        {}                  → the hub's version, this table, the frontend's own id, name, limit and scopes
//   foryou.list  {mark?, page?}      → the OPEN For-you items, 50 a page, in For you's own order; a mark equal to the page's ⇒ unchanged
//   foryou.read  {id, mark?}         → one item; a mark equal to its own ⇒ unchanged
// A verb's NAME never means two things across this table and the automation keys' (a census leg).
const AK = require('./automation-keys.js');

const PAGE = 50;
const MARK_RE = /^[0-9a-f]{64}$/;
const opt = (fn) => (v) => (v == null || v === '' ? { ok: true, value: null } : fn(v));
const markArg = opt((v) => AK.shapeArg(v, 'mark', MARK_RE, 'the mark this door answered (64 hex)'));
const pageArg = opt((v) => { const r = AK.shapeArg(v, 'page', /^[0-9]{1,4}$/, 'a page number from 0'); return r.ok ? { ok: true, value: Number(r.value) } : r; });

// each row's arguments are ONE spec (name → validator): the door judges by it and hello's table is derived from it (主开发 r9143 (i))
const row = (verb, label, spec, { none = false } = {}) => Object.freeze({ verb, layer: 'read', billed: false, label, spec: Object.freeze(spec),
  args: (a) => AK.argsOf(a == null && none ? {} : a, spec) });
const VERBS = Object.freeze([
  row('hello', 'The hub\'s version and this table', {}, { none: true }),
  row('foryou.list', 'The open For-you items, a page at a time', { mark: markArg, page: pageArg }, { none: true }),
  row('foryou.read', 'One For-you item', { id: (v) => AK.idArg(v, 'id'), mark: markArg }),
]);
const NAMES = Object.freeze(VERBS.map((r) => r.verb));
const rowOf = (verb) => VERBS.find((r) => r.verb === verb) || null;
/** a verb the frontend may call: hello always; a For-you verb only when its row's scopes hold it */
const allowed = (verb, scopes) => verb === 'hello' || (Array.isArray(scopes) && scopes.includes(verb));
/** the table as hello tells it: each verb and its arguments' names — DERIVED from the rows' own specs, never a second copy */
const tableOf = () => VERBS.map((r) => ({ verb: r.verb, args: Object.keys(r.spec) }));

module.exports = { VERBS, NAMES, PAGE, MARK_RE, rowOf, allowed, tableOf };
