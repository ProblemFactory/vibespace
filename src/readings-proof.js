'use strict';
/**
 * WHAT A KILL OF THE HUB CAN HAVE LOST OF THE ACCOUNTS' READINGS, AND WHO IS HELD FOR IT (row B-574d U2b, 主开发 r16082 / r16135 / r18249). PURE.
 *
 * A reading reaches the disk a moment after the hub knows it (src/usage-cache-folder.js: the store writer's thread). A hub that is killed in between starts again
 * from the older text, and of all it can have lost one word costs money: «paid overage in use». So the hub's own run record (data/hub-run.json) says in one
 * field, `readings`, how it stands:
 *   'running'  a hub is at work, or was killed at it
 *   [ids]      it stopped in order, and of these accounts the newest reading did not reach the disk, or was not proven yet when it stopped
 *   'clean'    it stopped in order and every reading is on the disk
 * A start reads it once, before it takes the first reading: `toProve`. An account on the list is UNPROVEN until its program states overage again (from any turn of
 * this hub: no report silent on it, no person's refresh). Until then one turn that nobody typed goes at a time on it, alone (src/server/spend-guard.js).
 */
const ROW = '2026-12-readings-proof';   // the one-shot whose row in data/migrations.json says that a hub of this kind has run here

/** the record a start met → 'all' | [ids], [] = nothing to prove. `prev`: the record (an object) · null: it is not there, or cannot be read · `row`: ROW stands in the
 *  migrations ledger. A record without the field is an older version's, which wrote each reading in place; so is no record at all, before the row stands */
function toProve(prev, { row = false } = {}) {
  if (!prev || typeof prev !== 'object') return row ? 'all' : [];
  const r = prev.readings;
  if (r === undefined || r === 'clean') return [];
  return Array.isArray(r) ? [...new Set(r.filter((k) => typeof k === 'string' && k))] : 'all';
}
/** what the record says of the readings, at work or at a stop · `pending`: the accounts whose newest text is not on the disk, `unproven`: those still held from this start on */
function wordOf({ stopping = false, pending = [], unproven = [] } = {}) {
  if (!stopping) return 'running';
  const ids = [...new Set([...pending, ...unproven])].sort();
  return ids.length ? ids : 'clean';
}
/** WHO IS HELD: `want` = toProve's answer, `kept` = [[id, reading · null: none that can be read]]. Nobody waits for a word that cannot come: only an account whose program states
 *  overage at all (`states`). Of 'all' of them, not the one whose stored reading says that overage cannot be billed; one on a list is held whatever that older reading says */
function unprovenOf(want, kept, { states, modeOf }) {
  const by = new Map(kept), all = want === 'all';
  return (all ? [...by.keys()] : want).filter((id) => { const r = by.get(id) || null; try { return states(id, r) === true && !(all && r && modeOf(r) === 'disabled'); } catch { return true; } });
}
module.exports = { ROW, toProve, wordOf, unprovenOf };
