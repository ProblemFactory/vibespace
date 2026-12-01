'use strict';
// THE SEAM's RUN RULE (E1 «the seam tells the truth», 主开发 r7068 / r7081 / r7092; memo-3 §3). PURE: imports nothing.
// One claude API message is written as SEVERAL transcript lines that share its `message.id` (thinking, tool_use, …, text): a RUN.
// The manager numbers a key's cards from the first line IT reads (src/message-window.js `_nextId`: `.1`, `.2`, …), so a reader that
// starts inside a run mints that run's later blocks with the numbers of its first ones, and a page that drops a card it already holds
// by id would then drop a REAL card. Every place the seam cuts therefore lands on a RUN START, moving FORWARD over lines already read
// (never a second read): the resident's leading records of one message (they may continue a run that began before the tail) go to the
// first older slab, and every slab's leading records of one message go to the slab below it. Codex and ACP lines carry no such runs.

/** A record's RUN key: a claude assistant record's message id (`m:<id>`, the key the manager mints from — src/message-manager.js
 *  recordKey), else null (a line that is its own run). */
function runKeyOf(rec) {
  const m = rec && typeof rec === 'object' ? rec.message : null;
  const id = m && typeof m === 'object' ? m.id : null;
  return typeof id === 'string' && id && id !== '<synthetic>' ? 'm:' + id : null;
}

/** How many LEADING records share the first record's run key: 0 when the first record has none. `whole` = every record is one run
 *  (the named exit: nothing can be skipped — the caller says it). */
function leadingRun(records) {
  const list = Array.isArray(records) ? records : [];
  const k0 = list.length ? runKeyOf(list[0]) : null;
  if (!k0) return { n: 0, key: null, whole: false };
  let n = 1;
  while (n < list.length && runKeyOf(list[n]) === k0) n++;
  return { n, key: k0, whole: n === list.length };
}

/** How many TRAILING records share the last record's run key (the downward read's end may cut a run that goes on below it). */
function trailingRun(records) {
  const list = Array.isArray(records) ? records : [];
  const kN = list.length ? runKeyOf(list[list.length - 1]) : null;
  if (!kN) return { n: 0, key: null, whole: false };
  let n = 1;
  while (n < list.length && runKeyOf(list[list.length - 1 - n]) === kN) n++;
  return { n, key: kN, whole: n === list.length };
}

/** THE EXIT's ids: a piece read from INSIDE one run (no run start within it) mints that key's cards with the piece's first line in
 *  the discriminator — `<prefix>:m:<id>@L<line>[.n]` — so they never meet the numbers another piece of the same message minted. */
function exitId(id, prefix, key, line) {
  const head = `${prefix}:${key}`;
  const s = String(id || '');
  if (!s.startsWith(head)) return s;
  const rest = s.slice(head.length);
  return rest === '' || rest[0] === '.' ? `${head}@L${line}${rest}` : s;
}

module.exports = { runKeyOf, leadingRun, trailingRun, exitId };
