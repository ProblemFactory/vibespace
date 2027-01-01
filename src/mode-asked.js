'use strict';
/**
 * PURE — A PERMISSION MODE THAT WAS PICKED AND THAT ITS PROGRAM HAS NOT ANSWERED, OVER A START OF THE HUB. The pick is the person's from the press on: what the hub does by itself under a mode waits for that answer, and so it has to know of the pick after a start too.
 *   Asked        the live list of a conversation (`session._pendingModeReqs`): a Map that says each change of itself, so that the record follows it, whoever settles a pick
 *   rowsOf       the list as the record keeps it (`modeAsked`), oldest first, with the picks that are on their way still → [{ id, mode, at, person }]   `id`: what the program answers by, null where it names none
 *   readRows     …read back, each part looked at, none older than a day: another hub may have been here since, which took nothing off this list, and the person picked anew
 *   answerOf     what became of them while nobody listened → { row, ok, n } of the newest one that has an answer, `n` = how many are over with it; null: none has
 *                `ring`: what the program said (Claude answers by the id) · `runs`: the mode that the wrapper of another program names as the one it runs in
 * src/server/press-road.js writes, reads back and settles them.
 */
const DAY_MS = 86400000, KEPT = 8, ANSWER_MS = 120000;   // so many on the record · one without an id that no program took in so long is none any more, as while the hub runs (src/stated-picks.js)

class Asked extends Map {
  constructor(changed) { super(); this._changed = changed; }
  _say() { if (this._changed) this._changed(); }
  set(k, v) { super.set(k, v); this._say(); return this; }
  delete(k) { const had = super.delete(k); if (had) this._say(); return had; }
  clear() { const had = this.size > 0; super.clear(); if (had) this._say(); }
}

const rowOf = (id, p) => ({ id: typeof id === 'string' ? id : null, mode: String(p.mode), at: Number(p.ts) || 0, person: p.person === true });
/** `onTheWay`: [{ mode, person, at }], the picks whose line has not gone; one that is in the list already is not said twice */
function rowsOf(asked, onTheWay = []) {
  const rows = [...(asked || [])].filter(([, p]) => p && p.mode).map(([id, p]) => rowOf(id, p));
  for (const w of onTheWay) if (w && w.mode && !rows.some((r) => r.mode === w.mode)) rows.push(rowOf(null, { mode: w.mode, ts: w.at, person: w.person }));
  return rows.slice(-KEPT);
}
function readRows(kept, now = Date.now()) {
  return (Array.isArray(kept) ? kept : []).filter((r) => r && typeof r === 'object' && typeof r.mode === 'string' && /^[\w:.-]{1,80}$/.test(r.mode) && now - (Number(r.at) || 0) < DAY_MS).slice(-KEPT)
    .map((r) => ({ id: typeof r.id === 'string' && r.id ? r.id.slice(0, 200) : null, mode: r.mode, at: Number(r.at) || 0, person: r.person === true }));
}

function answersIn(ring, ids) {
  const out = new Map(); if (!ids.length) return out;
  for (const line of String(ring || '').split('\n')) {
    if (!line.includes('control_response') || !ids.some((id) => line.includes(id))) continue;
    let r = null; try { r = JSON.parse(line); } catch { continue; }
    const a = r && r.type === 'control_response' ? r.response : null; if (a && ids.includes(a.request_id)) out.set(a.request_id, a.subtype === 'success');
  }
  return out;
}
function answerOf(rows, { ring = '', runs = null, now = Date.now() } = {}) {
  const said = answersIn(ring, rows.map((r) => r.id).filter(Boolean));
  for (let i = rows.length - 1; i >= 0; i--) {
    const r = rows[i];
    if (r.id ? said.has(r.id) : !!runs && r.mode === runs) return { row: r, ok: r.id ? said.get(r.id) : true, n: i + 1 };
  }
  return null;
}
/** is there still somebody to answer it? One with an id waits for that answer, however long it takes */
const waitsStill = (r, now = Date.now()) => !!r.id || now - r.at <= ANSWER_MS;

module.exports = { Asked, rowsOf, readRows, answerOf, waitsStill, ANSWER_MS, KEPT };
