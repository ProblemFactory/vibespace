'use strict';
/**
 * list-answer.js — A LONG LIST AS ONE JSON ANSWER, built and sent in slices with a turn of the loop between them (row B-9a2a). A row of a
 * list of jobs costs what its words cost: each passes the belt, its times go into the owner's zone, and a hub keeps thousands of ended
 * jobs. Two routes answer by it: the agents' (src/agent-routes.js) and the page's (src/server/jobs-wiring.js).
 *
 *   listAnswer(res, head, items, rowOf, { last, what })   → { ...head, jobs: [rowOf(item)…, ...last] }
 *
 * A slice is LIST_SLICE_MS of work, LIST_SLICE_MIN rows at the least; where one does it, the answer goes out by `res.json` in its caller's
 * turn, as any other. `rowOf` answers null for a job that is no longer to be told: between two slices one can go. Never rejects: a throw
 * is answered 500 by name, and one after the first piece went ends the answer unfinished, which no reader takes for whole.
 */
const LIST_SLICE_MS = 8, LIST_SLICE_MIN = 16;
async function listAnswer(res, head, items, rowOf, { last = [], what = 'the jobs' } = {}) {
  try {
    let i = 0, left = false;
    const slice = () => { const rows = [], t0 = performance.now(); for (let n = 0; i < items.length && (n < LIST_SLICE_MIN || performance.now() - t0 < LIST_SLICE_MS); n++) { const r = rowOf(items[i++]); if (r) rows.push(r); } return rows; };
    const first = slice();
    if (i >= items.length) return void res.json({ ...head, jobs: [...first, ...last] });
    const turn = () => new Promise((r) => setImmediate(r)), textOf = (rows) => JSON.stringify(rows).slice(1, -1), parts = [textOf(first)];
    res.on('close', () => { left = true; });   // its caller went: nothing more is built for it
    while (i < items.length) { await turn(); if (left) return; parts.push(textOf(slice())); }
    parts.push(textOf(last));
    // whole now, so a throw above could still be answered by name; sent piece by piece too, for some megabytes are a stretch of their own to encode
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.write(JSON.stringify({ ...head, jobs: [] }).slice(0, -2));
    let begun = false;
    for (const p of parts) if (p) { await turn(); if (left) return; res.write(begun ? `,${p}` : p); begun = true; }
    res.end(']}');
  } catch (e) { if (!res.headersSent) res.status(500).json({ error: `${what} could not be read: ${(e && e.message) || e}` }); else res.destroy?.(); }
}
module.exports = { listAnswer, LIST_SLICE_MS, LIST_SLICE_MIN };
