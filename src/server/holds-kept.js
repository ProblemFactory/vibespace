'use strict';
/**
 * WHO WAS ON HOLD WHEN THE TASK GROUPS WERE READ LAST (src/server/member-holds.js) — ORCH, one small file: data/member-holds.json = { v: 1, holds: [{ T, key, id, until, how, by, why, at, goal? }] }.
 * The holds themselves stand on the members' rows in the Task Groups' store, and there alone are they put and ended. Where that file cannot be read, this copy says who was on hold, so that a member starts nothing that nobody typed, and everybody else goes on.
 * It decides nothing while the store reads, and it is written at each change of who is on hold.
 */
const path = require('path');
const SH = require('../store-hold.js');

const valid = (v) => !!v && typeof v === 'object' && v.v === 1 && Array.isArray(v.holds);
function create({ dataDir, writer, log = console }) {
  const hold = SH.create({ file: path.join(dataDir, 'member-holds.json'), valid, log, writer: writer === undefined ? (() => require('../store-writer.js').storeWriter()) : writer, onLift: (v) => { doc = v; said = JSON.stringify(v.holds); }, onSaid: () => { } });
  let doc, said = null, read = false;
  const now = () => { if (!read) { read = true; hold.readAtStart(); const v = hold.answer(); hold.takeText(); doc = v === undefined ? { v: 1, holds: [] } : v; said = v === undefined ? null : JSON.stringify(v.holds); } return doc; };
  return {
    /** → the rows, or null: this file cannot be read either */
    rows() { try { const d = now(); return d ? d.holds.filter((h) => h && typeof h === 'object' && typeof h.key === 'string' && typeof h.id === 'string') : null; } catch { return null; } },
    /** who is on hold now, out of a store that reads. Nobody, and never anybody: no file is made */
    keep(holds) {
      const is = JSON.stringify(holds); try { now(); } catch { return; } if (said === is || (said === null && !holds.length)) return;
      const next = { v: 1, holds: JSON.parse(is) }; try { hold.owe(next, { name: 'member-holds.write', bytes: (v) => JSON.stringify(v) }); doc = next; said = is; } catch (e) { log.warn(`[hold] who is on hold was not copied (${(e && (e.code || e.name)) || 'an error'})`); }
    },
    stop: () => { try { hold.stop(); } catch { } },
  };
}
module.exports = { create };
