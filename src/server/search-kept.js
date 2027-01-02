'use strict';
/**
 * search-kept.js — ORCH (row B-333c): WHAT THE FULL SEARCH READS OF A CONVERSATION THAT ITS PROGRAM GIVES NO FILE OF ⇒ kb-file-structure «SEARCH EVERYTHING».
 *
 * The index reads a program's own file of a conversation (src/search-index-worker.js indexConversation). Antigravity, OpenCode and the ACP agents have none that it could read, and of a Claude or Codex conversation the file may be gone: their words came into the index as they were said, and never again. An index
 * made anew lost all of them, and what was said before there was one, or in an agent's own terminal, was never in it. VibeSpace has them: in the conversation's record (src/server/conversation-record.js), which is asked here, as it stands now, a portion at a time.
 *   · A PROGRAM WHOSE LINES ARE OURS: its record is made, or goes on, as for somebody who opens it, and behind whoever waits for one.
 *   · ONE WHOSE OWN FILE IS GONE, or could not be read by the index: the record that stands of it; where only its copy does, the record is made of that. One of whose file nobody can say now whether it stands is asked for again later.
 * Nothing of it is read on the hub's loop, and no more than a portion is ever in its memory.
 */
const REC = require('./conversation-record.js');

/** `c`: { sid, backend, cwd, name, host }; `why`: what the index said of its file → { w, made, page(from) } | { no: a word: it is asked for again } 'none': VibeSpace has no line of it | null: there is nothing to read */
async function keptOf(c, why = '') {
  const R = REC.installed(); if (!R || !c || c.host || !c.sid) return null; const of = (w, m) => ({ w, made: m.made, page: (from = 0) => R.tell(w, m.made, 'said', { from }) }), says = (m, w) => (m.made && !m.no ? of(w, m) : m.unheard ? { no: 'none' } : ['nothing-said', 'deleted'].includes(m.no) ? null : { no: m.no || 'failed' });
  if (REC.keepsOf(c.backend)) { const w = { program: c.backend, conv: c.sid }; return says(await R.make(w, { front: false }), w); }
  const w = REC.ofEnded({ backend: c.backend, conv: c.sid, cwd: c.cwd || '', name: c.name || '' }); if (!w) return null;
  if (why !== 'no-transcript') return says(await R.make(w, { front: false }), w);   // (its file stands, and the index could not read it)
  const h = await R.holds(w); if (h.rec) return of(h.rec.w, h.rec); if (!h.copies) return h.no && h.no !== 'place' ? { no: h.no } : null;
  const s = await REC.standsSomewhere(w); if (s.runs || s.at) return null; return s.at === undefined ? { no: 'storage' } : says(await R.gone(w, { at: null }), w);
}
module.exports = { keptOf };
