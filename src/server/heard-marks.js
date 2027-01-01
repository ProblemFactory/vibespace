'use strict';
/**
 * HOW FAR EACH CHAT WAS HEARD, KEPT OVER A START OF THE HUB (the rule: PURE ../heard-marks.js) — ORCH, one small file: data/heard-marks.json = { v: 1, marks: { '<window>': { at, lines: [digest…], end } } }.
 *   hear(session, id)   the listener that goes beside the reader of its stream (./session-stdout.js setupSessionPty): what its reader was given is heard
 *   markOf(id)          what the hub before this one had heard last of it
 *   place(session)      …and what this one has, for a line that is made again with no start between
 * WRITTEN at once behind a line that something follows from, else every TEN SECONDS, and as the hub stops. So a hub that is killed hears again what came in its last moments, and nothing that a turn, an answer or a message hung on: those were on the disk the step after they were heard.
 * A file that cannot be read says nothing: then a start draws what was said meanwhile and hears it not, as it did before there was this file.
 */
const path = require('path');
const SH = require('../store-hold.js'), H = require('../heard-marks.js');

const SOON_MS = 10000, GONE_MS = 48 * 3600e3;
const valid = (v) => !!v && typeof v === 'object' && v.v === 1 && !!v.marks && typeof v.marks === 'object' && !Array.isArray(v.marks);
function create({ dataDir, runs = () => false, writer, now = () => Date.now(), setTimer = (f, ms) => { const t = setTimeout(f, ms); t?.unref?.(); return t; }, log = console }) {
  const hold = SH.create({ file: path.join(dataDir, 'heard-marks.json'), valid, log, writer: writer === undefined ? (() => require('../store-writer.js').storeWriter()) : writer, onLift: () => { }, onSaid: () => { } });
  const ears = new WeakMap(), moved = new Map(); let marks = null, before = {}, timer = null, due = false;
  const load = () => { if (marks) return; marks = {}; try { hold.readAtStart(); const v = hold.answer(); hold.takeText(); if (v) { marks = v.marks; before = { ...v.marks }; } } catch { /* (held: this life keeps its own, and is not written over what could not be read) */ } };
  function write() {
    due = false; if (timer) { clearTimeout(timer); timer = null; } load(); if (!moved.size) return; const t = now();
    const next = {}; for (const [id, m] of Object.entries(marks)) if (runs(id) || t - (Number(m && m.at) || 0) < GONE_MS) next[id] = m;
    for (const [id, ear] of moved) { const m = ear.mark(); if (m.lines.length) next[id] = { at: t, ...m }; } moved.clear(); marks = next;
    try { hold.owe({ v: 1, marks }, { name: 'heard-marks.write', bytes: (v) => JSON.stringify(v) }); } catch { /* held, or refused: the next one tries */ }
  }
  const soon = () => { if (!timer) timer = setTimer(() => { timer = null; write(); }, SOON_MS); }, atOnce = () => { if (!due) { due = true; setImmediate(write); } };
  return {
    hear(session, id) {
      let ear = ears.get(session); if (!ear) { ear = H.createEar((line) => { moved.set(id, ear); if (H.weighty(line)) atOnce(); else soon(); }); ears.set(session, ear); load(); ear.begin(before[id]); }
      return (piece) => { try { ear.take(piece); } catch (e) { log.warn(`[heard] ${id}: a piece of its stream was not noted (${(e && (e.code || e.name)) || 'an error'})`); } };
    },
    markOf(id) { load(); const m = before[id]; return m && Array.isArray(m.lines) && m.lines.length && m.lines.every((x) => typeof x === 'string') ? m : null; },
    place: (session) => { const ear = ears.get(session), m = ear && ear.mark(); return m && m.lines.length ? m : null; },
    write, stop() { write(); try { hold.stop(); } catch { } },
  };
}
let shared = null;
/** whose last turn, of those that ended while nobody listened, is being heard this moment: its end is how the conversation stands, however old (./usage-pool-engine.js) */
const standing = new WeakSet();
module.exports = { create, configure: (o) => (shared = create(o)), current: () => shared, standing, SOON_MS };
