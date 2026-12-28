'use strict';
// THE REAL PATHS OF THE CONVERSATIONS' FOLDERS, READ BESIDE THE LOOP (主开发 r18901, lane hub-loop-stalls). ORCH. The list of conversations says of each folder
// where it really is, where a link leads there: a Task Group's folder may be set on the real path. It was asked with a synchronous call, once a folder since the
// start: a drive that hangs held the hub's one thread at the first list, once for each folder on it, or the list's one worker, and with it the list.
//   · THE READER is the hub's file workers (SafeFs): each call has its deadline and a path that hung is refused by name for a while, so a dead drive ends no worker
//     after worker. Two reads are out at a time, whatever is asked. One that failed is no fact: asked again at a later list, behind a growing pause.
//   · WHO WANTS ONE: `want(folders)`: the folders that the last list could not say (src/sessions-assemble.js takeUnread). `pairs()`: what is known so far, for
//     the next list, `packed()`: the same as one text for the list's worker; `real(cwd)`: one of them, with no call on a disk ever.
//   · THE LIST IS TOLD ONCE, not once a folder: `onKnown` runs when the reads that are out are over, or `TELL_MS` behind the first that landed where some are still out,
//     and only where one of them says more than «its own path». A folder that is no link changes no row.
// The deciding road does not go by this: what a start or a hook hands an agent of its group waits for its own read, within its bound (src/task-groups.js
// groupsForSessionDecided, over the same workers).
const fs = require('fs');
const MF = require('../member-facts.js');

/** a process without the hub's file workers (a suite, an embedded store): the thread pool, never the loop */
const POOL = Object.freeze({ realpath: async (p) => ({ path: await fs.promises.realpath(p) }) });
const TELL_MS = 3000, MOST_KNOWN = 65536, SAY_MS = 60e3;

function create({ reader = () => null, fallback = POOL, onKnown = () => { }, log = () => { }, most = 2, tellMs = TELL_MS, mostKnown = MOST_KNOWN, timeoutMs = 5000, now = Date.now, set = setTimeout, clear = clearTimeout } = {}) {
  const known = new Map();   // folder → its real path, or null: none, or it is its own
  let news = 0, timer = null, gen = 0, packed = null, saidAt = 0, more = 0;
  // the journal: one line a minute, with how many it stands for (a drive that is away fails for each folder on it)
  const say = (m) => { if (saidAt && now() - saidAt < SAY_MS) { more++; return; } log(`${m.replace(/^membership: /, '')}${more ? ` (and ${more} more such lines since)` : ''}`); saidAt = now(); more = 0; };
  const facts = MF.create({ reader, fallback, most, timeoutMs, keepMs: 24 * 3600e3, now, onMoved: (op, p, v) => landed(p, v), log: (m) => say(String(m)) });
  function put(p, v) { const real = v && v !== p ? v : null; if (known.size >= mostKnown && !known.has(p)) known.delete(known.keys().next().value); known.set(p, real); gen++; if (real) news++; }
  function tell() { if (timer) { clear(timer); timer = null; } if (!news) return; news = 0; try { onKnown(); } catch { /* the next list has them */ } }
  function landed(p, v) {
    if (v !== undefined) put(p, v);
    if (!facts.pending()) tell(); else if (news && !timer) { timer = set(tell, tellMs); if (timer && timer.unref) timer.unref(); }
  }
  return {
    want(folders) {
      const l = (Array.isArray(folders) ? folders : []).filter((p) => typeof p === 'string' && p.startsWith('/') && !known.has(p)), open = l.length ? facts.need(l.map((p) => ['realpath', p])) : [];
      if (open.length < l.length) { const out = new Set(open.map(([, p]) => p)); for (const p of l) if (!out.has(p)) put(p, facts.real(p)); if (!facts.pending()) tell(); }   // read before, and left out of `known` since
      return l.length;
    },
    real: (p) => known.get(p),
    pairs: () => [...known],
    /** all of it for the list's worker, as ONE text that is made anew only when something landed: { id, text }: folder, real path or nothing, in turn (it crosses with every list; ten thousand pairs of strings would cost the loop milliseconds each time) */
    packed() { if (!packed || packed.gen !== gen) packed = { gen, id: `${process.pid}.${ID}.${gen}`, text: [...known].map(([p, r]) => `${p}\0${r || ''}`).join('\0') }; return { id: packed.id, text: packed.text }; },
    settled: facts.settled, out: facts.busy, stop() { if (timer) clear(timer); timer = null; },
  };
}
const ID = Math.random().toString(36).slice(2, 8);
module.exports = { create, TELL_MS };
