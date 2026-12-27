// THE PICTURES ON THEIR WAY INTO THE BOX (row B-1e68, 主开发 r18246): those that come back with a message a Stop took out of the queue, and those a person pasted or picked that are still being read.
// The hub keeps the first kind (src/server/draft-pictures.js) and says its rows with the attach and in the frame `draft-pictures`; each row is fetched ONCE here and handed to the one door every
// picture of this box goes through (src/lib/image-attach.js): what is too big, too wide or too much together is that door's word, never a second rule.
//   · WHILE ONE IS ON ITS WAY, ENTER DOES NOT SEND: a message that leaves without its picture is the fault this is about. NOBODY IS LOCKED BY IT: a fetch that brings no byte for SILENT_MS, or
//     is not done after its whole time (wholeMs), is over; its chip says so and offers to try again or to take it off, and from then on Enter sends, and says that the picture stayed behind;
//   · one that has no room in this message keeps its chip, and goes in when there is room (the next message);
//   · its row leaves the hub's list (sent or taken off on another page): so does the picture here. A row of a message THIS page sent stays with that send until the hub took it: a refused one
//     gives words and pictures back (chat-input.js refusedSend);
//   · an attach asks once more, by itself, for what failed here and the hub still names: the page slept, or its line was gone. An attach's list can be laid late, over a frame that came after it
//     (chat-view.js _armViewReset): the older one of the two changes nothing.
// No DOM and no word of the page's language here: the box draws `chips()`; the clock and the fetch come in from outside, so a node suite drives it.

export const SILENT_MS = 20000, WHOLE_MS = 90000;
/** the whole time of one fetch: a minute and a half, or as long as its bytes need at 32 KiB a second (three at once: a weak phone line), so that a large picture on a slow line that goes on comes in */
export const wholeMs = (bytes) => Math.max(WHOLE_MS, Math.ceil((Number(bytes) || 0) / 32768) * 1000);
const AT_ONCE = 3;                                         // fetches at one time: a phone's line is not split further
const NO_ROOM = new Set(['too_much', 'too_much_here']);    // the door's two words for «not in this message» (src/image-attach-rule.js)
const ON_ITS_WAY = new Set(['coming', 'fetching']), IN_VIEW = new Set(['coming', 'fetching', 'failed', 'noroom', 'refused']);

/** the bytes of a row, read piece by piece; `touch` at each: a slow line that goes on is no silent one */
export async function loadPicture(run, row, signal, touch, fetchOf = fetch) {
  const r = await fetchOf(`/api/draft-picture/${encodeURIComponent(run)}/${encodeURIComponent(row.id)}`, { signal });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const parts = [], rd = r.body.getReader();
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); touch(); }
  return new File(parts, '', { type: row.mediaType });
}

/** `load(row, signal, touch)` → a File · `add(files, tag)` → { added, refused }: the box's door; what it takes is in the tray by then, under `tag.id`, and `tag.run.took(file)` is told of each file ·
 *  `untray(id)`: out of the tray again · `onChange()`: draw · `onLost(n)`: so many do not come back after all · `onTold(ids)`: the hub's marks of those, which end now that the person was told */
export function createGivenPictures({ load, add, untray = () => {}, onChange = () => {}, onLost = () => {}, onTold = () => {}, later = (fn, ms) => setTimeout(fn, ms), cancel = (t) => clearTimeout(t) }) {
  const inOrder = (a, b) => (a.at === b.at ? 0 : a.at - b.at);
  const known = new Map();   // row id (the box's own hand-overs: «own-<n>») → { id, own, name, mediaType, bytes, at, state: coming | fetching | in | sent | failed | noroom | refused, why, run }
  const told = new Set();   // the hub's marks { id, lost } that were told here and that its list still holds
  let own = 0, running = 0, over = false, was = null, heard = 0;   // was: the hub's life that spoke last; heard: when that list came
  /** one try of one entry: nothing of it counts once it is over */
  const begin = (e, state, whole) => {
    endRun(e);
    const run = { over: false, slot: whole, ctl: new AbortController(), silent: null, whole: null };
    if (whole) running++;
    // …and with it those that still stand behind it: the line is dead, and nobody waits for them one bound after the other
    const late = () => { if (run.over) return; const behind = whole ? wanted() : []; endRun(e); for (const x of [e, ...behind]) x.state = 'failed'; onChange(); };
    run.touch = () => { if (run.over) return; cancel(run.silent); run.silent = later(late, SILENT_MS); };
    run.touch(); if (whole) run.whole = later(late, wholeMs(e.bytes));
    e.state = state; e.run = run;
    return run;
  };
  const endRun = (e) => { const run = e.run; e.run = null; if (!run || run.over) return; run.over = true; if (run.slot) running--; cancel(run.silent); cancel(run.whole); try { run.ctl.abort(); } catch { } };
  const wanted = () => [...known.values()].filter((e) => !e.own && e.state === 'fetching' && !e.run).sort(inOrder);
  function pump() { while (!over && running < AT_ONCE) { const e = wanted()[0]; if (!e) return; one(e); } }
  async function one(e) {
    const run = begin(e, 'fetching', true);
    try {
      const file = await load(e, run.ctl.signal, run.touch);
      if (run.over) return;
      const { added, refused } = await add([file], { id: e.id, run });
      if (run.over) return;
      e.why = refused[0] || null;
      e.state = added.length ? 'in' : NO_ROOM.has(e.why && e.why.code) ? 'noroom' : 'refused';
    } catch { if (!run.over) e.state = 'failed'; }
    finally { const mine = !run.over; if (mine) endRun(e); if (!over) { if (mine) onChange(); pump(); } }
  }
  const fetchNow = (e) => { endRun(e); e.state = 'fetching'; e.why = null; };
  const askAgain = (e) => { if (e.unready) begin(e, 'coming', false); else fetchNow(e); };
  /** the tray has room again: what had none is asked for once more */
  const room = () => { let n = 0; for (const e of known.values()) if (e.state === 'noroom') { fetchNow(e); n++; } if (n) { onChange(); pump(); } };
  function lay(all, life, torn) {
    const anew = !!life && !!was && life !== was; was = life || was;
    const marks = all.filter((r) => r.lost > 0), rows = all.filter((r) => !(r.lost > 0)), marked = new Set(marks.map((r) => r.id)), now = new Set(rows.map((r) => r.id));
    let gone = marks.reduce((n, r) => n + (told.has(r.id) ? 0 : r.lost), 0), left = 0;
    told.clear(); for (const id of marked) told.add(id);
    for (const e of [...known.values()]) {
      if (e.own || now.has(e.id)) continue;
      if (anew && (torn || e.unready) && e.state !== 'sent' && !marked.has(e.id)) gone++;
      endRun(e); known.delete(e.id);
      if (e.state === 'in') { untray(e.id); left++; }
    }
    rows.forEach((r, at) => {
      let e = known.get(r.id);
      if (!e) known.set(r.id, e = { id: r.id, own: false, name: '', mediaType: r.mediaType, bytes: r.bytes, state: '', why: null, run: null });
      e.at = at;
      if (r.coming) { if (!e.state) begin(e, 'coming', false); e.unready = true; return; }
      const first = !e.state || e.unready;
      e.unready = false;
      if (first) fetchNow(e);
    });
    if (gone) onLost(gone);
    if (marks.length) onTold([...marked]);
    if (left) room();
  }

  return {
    /** THE HUB's ROWS NOW, and among them its marks { id, lost: n }: so many do not come, which is told once. `life`: which life of the hub says it. In another one than before, what was on its way
     *  then and is not among these never stood (that hub was ended before its list had reached the disk); in the same one it was sent or taken off on another page. `torn`: this life began with a
     *  list that could not be used, so nothing of the one before is known any more. `at`: when the word came; `attach`: it is the answer to one */
    setRows(all, { life = null, torn = false, at = null, attach = false } = {}) {
      if (over) return;
      if (at === null || at > heard || (at === heard && !attach)) { heard = at === null ? heard : at; lay(all, life, torn); }   // in one tick of the clock (a browser may step by a whole millisecond) the answer to an attach loses: it is laid late, a frame at once
      if (attach) for (const e of known.values()) if (!e.own && e.state === 'failed') askAgain(e);
      onChange(); pump();
    },
    /** what the person pasted, picked or shot: handed to the door, and waited for as the others are → the door's answer */
    async take(files) {
      const list = files && typeof files.length === 'number' ? Array.from(files) : [files];
      const e = { id: `own-${++own}`, own: true, name: (list[0] && list[0].name) || '', files: list, at: Infinity, state: '', why: null, run: null };
      known.set(e.id, e);
      return this.read(e);
    },
    async read(e) {
      const run = begin(e, 'fetching', false);
      run.took = (file) => { e.files = e.files.filter((f) => f !== file); e.name = (e.files[0] && e.files[0].name) || ''; };   // …so that «Try again» hands over what is left, not all of them once more
      onChange();
      const said = await add(e.files, { run });
      if (!run.over) { endRun(e); known.delete(e.id); if (!over) onChange(); }
      return said;
    },
    /** how many are on their way: Enter waits for them */
    waiting: () => [...known.values()].filter((e) => ON_ITS_WAY.has(e.state)).length,
    /** how many stand in the box and do not go with this message */
    behind: () => [...known.values()].filter((e) => IN_VIEW.has(e.state) && !ON_ITS_WAY.has(e.state)).length,
    /** what the box draws beside its pictures: those not in the message, in the order of the hub's list */
    chips: () => [...known.values()].filter((e) => IN_VIEW.has(e.state)).sort(inOrder).map(({ id, own: mine, name, state, why }) => ({ id, own: mine, name, state, why })),
    placeOf: (id) => { const e = known.get(id); return e ? e.at : Infinity; },
    again(id) { const e = known.get(id); if (!e) return; if (e.own) { this.read(e); return; } askAgain(e); onChange(); pump(); },
    /** taken off by the person → is it a row of the hub's (which is told)? */
    takeOff(id) { const e = known.get(id); if (!e) return false; endRun(e); known.delete(id); onChange(); pump(); return !e.own; },
    /** they left with a message / its words are in the box again: which of them the hub's list still holds, as far as this page knows (its next list takes the others out of the tray) */
    sent(ids) { for (const id of ids) { const e = known.get(id); if (e) e.state = 'sent'; } },
    back(ids) { return ids.filter((id) => { const e = known.get(id); if (e) e.state = 'in'; return !!e; }); },
    room,
    end() { over = true; for (const e of known.values()) endRun(e); known.clear(); },
  };
}
