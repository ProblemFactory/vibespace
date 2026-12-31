'use strict';
/**
 * THE LAST LOOK AT EACH PAIRED MACHINE (row B-6631) — ORCH, the ONE writer of data/machine-looks.json. Manage agents asks a machine three things: its programs, whose sign-ins, VibeSpace's own tools. What it
 * answered last is kept here, each with its time, so a machine that is slow or silent is drawn at once with what it said, and said to be old: also after a reload, on a second screen, after a restart of the hub.
 *   · `last(id, what)` → { at, facts } | null. It is never an answer of now: it goes to the page as the last look, with its time (src/server/machine-programs.js `lastLooks`), or beside an error
 *   · beside it how the last act on a program there ended (`ends`: an install, an update, one taken off), so that a page which was closed meanwhile hears it too
 *   · a removed machine's looks go with it (`forget`), and one that the list does not hold any more goes at the next write
 *   · memory counts; the write is the store writer's, half a minute behind a look (a hub killed in between draws an older one). The file unread: looks of this hub's life are drawn and join it once it reads
 * It holds addresses that a machine's sign-ins named, as the accounts file does: 0600, never sent to an agent (the routes are a person's).
 */
const fs = require('fs');
const path = require('path');
const SR = require('../store-read.js');
const HOLD = require('../store-read-hold.js');

const WHAT = Object.freeze(['status', 'accounts', 'tools']), LATE_MS = 30 * 1000, FACTS_MAX = 256 * 1024;
const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const SHAPE = (v) => plain(v) && plain(v.machines);
const rowOf = (r) => {
  const out = {}; if (!plain(r)) return out;
  for (const w of WHAT) if (plain(r[w]) && Number.isFinite(r[w].at) && plain(r[w].facts)) out[w] = { at: r[w].at, facts: r[w].facts };
  if (plain(r.ends)) { const e = Object.entries(r.ends).filter(([k, x]) => /^[a-z][a-z0-9-]{0,39}$/.test(k) && plain(x) && Number.isFinite(x.at)); if (e.length) out.ends = Object.fromEntries(e); }
  return out;
};

/** @param {object} o · dataDir · known: () => the ids of the machines the list holds, or null: not known now · writer, now: a suite's */
function create({ dataDir, known = () => null, writer = null, now = Date.now, log = (l) => console.warn(l) } = {}) {
  if (!dataDir) throw new Error('machine-looks: dataDir is required');
  const FILE = path.join(dataDir, 'machine-looks.json'), W = () => writer || require('../store-writer.js').storeWriter();
  let all = new Map();
  const listOf = (doc) => new Map(Object.entries(doc ? doc.machines : {}).map(([id, r]) => [id, rowOf(r)]));
  const hold = HOLD.create({
    file: FILE, valid: SHAPE, code: 'machine_looks_unread', aside: (mark) => FILE + '.corrupt-' + mark,
    words: (h) => `VibeSpace cannot read right now what its paired machines said last (${h.code}); it reads it again by itself every few minutes. Nothing is written over it`,
    log: (l) => log('[machine-looks] ' + l),
    onLift: (v) => { const mine = all; all = listOf(v); for (const [id, r] of mine) all.set(id, { ...(all.get(id) || {}), ...r }); if (mine.size) land(); },
  });
  function readStore() {
    let read; try { read = { text: fs.readFileSync(FILE, 'utf8') }; } catch (error) { read = { error }; }
    const a0 = SR.storeAnswer(read, { valid: SHAPE });
    return hold.start(a0) === 'data' ? a0.value : null;
  }
  all = listOf(readStore());
  function land({ soon = false } = {}) {
    if (hold.held()) return false;
    let ids = null; try { ids = known(); } catch { ids = null; } if (Array.isArray(ids)) for (const id of [...all.keys()]) if (!ids.includes(id)) all.delete(id);
    try {
      W().dirty(FILE, { name: 'machine-looks.write', mode: 0o600, makeDir: true, ...(soon ? {} : { debounceMs: LATE_MS }), ...hold.firstLanding(), produce: () => JSON.stringify({ v: 1, machines: Object.fromEntries(all) }), onWritten: (ok, e) => { if (!ok && e && e.code === 'EEXIST') hold.appeared(); } });
      return true;
    } catch (e) { log(`[machine-looks] a look was not handed to the store writer (${(e && e.code) || 'an error'}): it stands in memory`); return false; }
  }
  const of = (id) => { const k = String(id); if (!all.has(k)) all.set(k, {}); return all.get(k); };
  return {
    /** that machine answered just now: what it said is its last look */
    note(id, what, facts) { if (!WHAT.includes(what) || !plain(facts) || JSON.stringify(facts).length > FACTS_MAX) return false; of(id)[what] = { at: now(), facts }; return land(); },
    last(id, what) { const r = all.get(String(id)); return (r && r[what]) || null; },
    /** an act on a program there ended: { act: 'install' | 'update' | 'remove', ok, … } */
    end(id, program, e) { const r = of(id); r.ends = { ...(r.ends || {}), [program]: { ...e, at: now() } }; land({ soon: true }); return r.ends[program]; },
    ends(id) { const r = all.get(String(id)); return (r && r.ends) || {}; },
    forget(id) { if (all.delete(String(id))) land({ soon: true }); },
    stop() { hold.stop(); },
    file: FILE,
  };
}

module.exports = { create, WHAT, LATE_MS };
