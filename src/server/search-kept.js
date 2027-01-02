'use strict';
/**
 * search-kept.js — ORCH (row B-333c): WHAT THE FULL SEARCH READS OF A CONVERSATION THAT ITS PROGRAM GIVES NO FILE OF ⇒ kb-file-structure «SEARCH EVERYTHING».
 *
 * The index reads a program's own file of a conversation (src/search-index-worker.js indexConversation). Antigravity, OpenCode and the ACP agents have none that it could read, and of a Claude or Codex conversation the file may be gone: their words came into the index as they were said, and never again. An index
 * made anew lost all of them, and what was said before there was one, or in an agent's own terminal, was never in it. VibeSpace has them: in the conversation's record (src/server/conversation-record.js), which is asked here, as it stands now, a portion at a time.
 *   · A PROGRAM WHOSE LINES ARE OURS: its record is made, or goes on, as for somebody who opens it, and behind whoever waits for one.
 *   · ONE WHOSE OWN FILE IS GONE, or could not be read by the index: the record that stands of it; where only its copy does, the record is made of that. One of whose file nobody can say now whether it stands is asked for again later.
 *   · IT TAKES ITS PART OF THE ROOM OF THE RECORDS and pushes nobody's out (src/record-store.js SHARE). Past that a conversation's record is made, read into the index, and let go again: it can be searched, and is opened as one that has none. It is not made again until our own lines of it are others (`once`).
 * Nothing of it is read on the hub's loop, and no more than a portion is ever in its memory.
 */
const REC = require('./conversation-record.js');

const once = new Map(), ONCE_MOST = 5000;   // those that were read and let go → how our own lines of each stood
/** `c`: { sid, backend, cwd, name, host }; `why`: what the index said of its file → { w, made, page(from), done() } | { same: true }: it was read, and let go, and has nothing new | { no: a word: it is asked for again, 'none': VibeSpace has no line of it } | null: there is nothing to read */
async function keptOf(c, why = '') {
  const R = REC.installed(); if (!R || !c || !c.sid || (c.host && !REC.keepsOf(c.backend))) return null;
  const of = (w, m, done = async () => { }) => ({ w, made: m.made, page: (from = 0) => R.tell(w, m.made, 'said', { from }), done }), says = (m, w, done) => (m.made && !m.no ? of(w, m, done) : m.unheard ? { no: 'none' } : ['nothing-said', 'deleted'].includes(m.no) ? null : { no: m.no || 'failed' });
  /** its record, made or gone on with; where the room for those is taken, one to be read and let go */
  const made = async (w) => {
    const m = await R.idle(w); if (m.no !== 'full') return says(m, w); const k = `${w.program} ${w.conv}`, as = await R.standsAs(w); if (as && once.get(k) === as) return { same: true };
    const r = await R.idle(w, { once: true }); return says(r, w, async (read) => { if (!r.once) return; await R.letGo(w, r.made); if (read && as) { once.delete(k); once.set(k, as); if (once.size > ONCE_MOST) once.delete(once.keys().next().value); } });
  };
  if (REC.keepsOf(c.backend)) return made({ program: c.backend, conv: c.sid });
  const w = REC.ofEnded({ backend: c.backend, conv: c.sid, cwd: c.cwd || '', name: c.name || '' }); if (!w) return null;
  if (why !== 'no-transcript') return made(w);   // (its file stands, and the index could not read it)
  const h = await R.holds(w); if (h.rec) return of(h.rec.w, h.rec); if (!h.copies) return h.no && h.no !== 'place' ? { no: h.no } : null;
  const s = await REC.standsSomewhere(w); if (s.runs || s.at) return null; return s.at === undefined ? { no: 'storage' } : says(await R.gone(w, { at: null }), w);
}
module.exports = { keptOf };
