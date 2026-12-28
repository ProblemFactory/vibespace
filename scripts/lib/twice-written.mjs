// A FILE WHOSE RECORDS STAND TWICE, MADE UP (rows B-54e3, E8; lane lg-vault-file, 主开发 r16307): the judge's own makers, for the loaded list (scripts/test-read-once.mjs) and
// for the walks above it (scripts/test-read-once-file.mjs). WHO a record is, the makers know by its object: no suite asks the product for it.
const J = (x) => JSON.stringify(x);

// ── made-up records: line i is said at minute i; a copy keeps its record's time ──
let uN = 100, sN = 0;   // uN: past …-000000000001, the stream's stand-in for a record not written yet
export const MIN = 60000, T0 = Date.UTC(2026, 11, 22, 6), when = (i) => new Date(T0 + i * MIN).toISOString();
// two ids differ in their FIRST part: the program knows the message a rewind names by the first 24 characters of its id (measured, 主开发 r16555)
export const uid = () => `f2${(++uN).toString(16).padStart(6, '0')}-0000-4000-8000-${String(uN).padStart(12, '0')}`, sess = () => `f2000000-0000-4000-9000-${String(++sN).padStart(12, '0')}`;
/** WHO a record is: the judge's own knowledge, by the object; a copy is its record, other words are another */
export const WHO = new WeakMap();
export const mint = (rec) => { WHO.set(rec, `r${++uN}`); return rec; };
export const again = (recs, change = (x) => x) => recs.map((r) => { const c = change(JSON.parse(J(r))); WHO.set(c, WHO.get(r)); return c; });
export const who = (recs) => recs.map((r) => WHO.get(r) || `? ${J(r).slice(0, 80)}`);
export const typed = (text) => mint({ type: 'user', uuid: uid(), message: { role: 'user', content: text } });
export const agent = (mid, content, x = {}) => mint({ type: 'assistant', uuid: uid(), message: { id: mid, role: 'assistant', model: x.model || 'claude-one', content, ...(x.used ? { usage: { input_tokens: x.used, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, output_tokens: 5 } } : {}) } });
export const said = (mid, text, x) => agent(mid, [{ type: 'text', text }], x);
export const call = (mid, id, name = 'Bash', input = { command: `count ${id}` }, x = {}) => agent(mid, [{ type: 'tool_use', id, name, input }], x);
export const result = (id, words = 'four') => mint({ type: 'user', uuid: uid(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: words }] } });
export const note = (words) => mint({ type: 'system', subtype: 'informational', uuid: uid(), content: words });
export const bare = (words) => mint({ type: 'last-prompt', lastPrompt: words });   // a row with no id
/** A COMPACTION's own two lines, its boundary and its summary: the one writer of a stretch that was seen. Each with the fields the program writes around a record of the file: a boundary
 *  without one of them is read as the stream's, whose shape names neither its words nor its time, and draws a card «unknown fields» (round 649) */
export const SUMS = new Set(), isSum = (m) => SUMS.has(m.uuid);
const around = (parentUuid) => ({ parentUuid, isSidechain: false, userType: 'external', cwd: '/work/harbour', sessionId: 'f2000000-0000-4000-9000-00000000c0de', version: '2.1.354' });
export const compaction = () => { const b = mint({ ...around(null), type: 'system', subtype: 'compact_boundary', uuid: uid(), content: 'Conversation compacted', isMeta: false, level: 'info', compactMetadata: { trigger: 'auto', preTokens: 1000 } }), s = mint({ ...around(b.uuid), type: 'user', uuid: uid(), isCompactSummary: true, isVisibleInTranscriptOnly: true, message: { role: 'user', content: 'This session is being continued from a previous conversation that ran out of context.' } }); SUMS.add(s.uuid); return [b, s]; };
/** the file's times, laid where a line has none yet: a copy came with its record's */
export const timed = (recs) => { recs.forEach((r, i) => { if (r.uuid && !r.timestamp) r.timestamp = when(i); }); return recs; };
/** ten records: a question, one message of words, a call, its result and more words, a question, the same again */
export const stretch = (w) => {
  const M = `msg_${w}${++sN}`, C = `toolu_${w}${sN}`;
  return [typed(`${w}: raise the lamp`), said(`${M}a`, `${w}: raising.`), call(`${M}a`, C), result(C), said(`${M}a`, `${w}: it hangs.`), typed(`${w}: and the bell`), said(`${M}b`, `${w}: ringing.`), call(`${M}b`, `${C}b`), result(`${C}b`), said(`${M}b`, `${w}: it rang.`)];
};
export const near = (w) => [typed(`${w}: what next?`), said(`msg_n${++sN}`, `${w}: this next.`)];
/** build(piece) with every copy made AFTER the times of what it copies are laid: pieces are laid in turn */
export const file = (...pieces) => { const recs = []; for (const p of pieces) { recs.push(...(typeof p === 'function' ? p() : p)); timed(recs); } return recs; };
export const FILES = {};
{
  const S = stretch('whole'); FILES['a stretch copied whole'] = file(near('a'), S, near('b'), () => again(S), near('c'));
  const S2 = stretch('part'); FILES['a copy that ends inside a message'] = file(near('d'), S2, near('e'), () => again(S2.slice(0, 7)), near('f'));
  const S3 = stretch('end'); FILES['a file that ends with the copy'] = file(near('g'), S3, near('h'), () => again(S3));
  const S4 = stretch('three'); FILES['three places'] = file(near('i'), S4, near('j'), () => again(S4), near('k'), () => again(S4.slice(5)), near('l'));
  // what was seen to differ between the two places of real records: the parent, the usage block, the envelope, an attachment's body
  const shell = (x) => { x.parentUuid = uid(); x.requestId = `req_${++sN}`; x.isSidechain = false; if (x.message && x.message.usage) x.message.usage = { input_tokens: 7 }; if (x.attachment) x.attachment = { type: 'hook_success', content: 'written anew' }; return x; };
  const S5 = stretch('dress'); S5.splice(4, 0, mint({ type: 'attachment', uuid: uid(), attachment: { type: 'hook_success', content: 'as it was' } }), note('a note of the program')); FILES['a copy in another envelope'] = file(near('m'), S5, near('n'), () => again(S5, shell), near('o'));
  // an id that comes back with other words is another record: both are shown
  const S6 = stretch('other'), swap = (at, words) => () => again(S6).map((c, i) => { if (i !== at) return c; c.message.content = typeof c.message.content === 'string' ? words : [{ type: 'text', text: words }]; return mint(c); });
  FILES['a copy with other words in it'] = file(near('p'), S6, near('q'), swap(6, 'other: ringing, said again.'), near('r'), swap(0, 'other: raise both lamps'));
  // rows with no id: one that stands in the stretch and is copied with it, one that is new inside the copy, one right before the copy, two alike side by side
  const S7 = stretch('rows'), inner = bare('raise the lamp'), pair = [bare('twice'), bare('twice')]; WHO.set(pair[1], WHO.get(pair[0]) + '′');
  const first = [...S7.slice(0, 3), inner, ...S7.slice(3, 6), ...pair, ...S7.slice(6)];
  FILES['rows with no id'] = file(near('s'), first, near('t'), [bare('before the copy')], () => { const c = again(first); c.splice(4, 0, bare('new inside the copy')); return c; }, near('u'));
  const S8 = stretch('mixed'); FILES['parts of a stretch, out of their order'] = file(near('v'), S8, near('w'), () => again(S8.slice(5)), near('x'), () => again(S8.slice(0, 5)));
  // messages whose last part is a call: a tail that begins in one begins, behind the cut, at that call's answer. Two calls in one message, answered one after the other
  const S9 = [typed('ends: raise the lamp'), said('msg_e1', 'ends: raising.'), call('msg_e1', 'toolu_e1'), result('toolu_e1'), said('msg_e2', 'ends: and the bell.'), call('msg_e2', 'toolu_e2'), call('msg_e2', 'toolu_e3'), result('toolu_e2'), result('toolu_e3'), said('msg_e4', 'ends: both hang.')];
  FILES['a message that ends with its call'] = file(near('A'), S9, near('B'), () => again(S9), near('C'));
  // a compaction that keeps its last turns: they stand again behind its own two lines, so the file ends with a question older than the words it goes on with
  const S10 = stretch('kept');
  FILES['a compaction that keeps its last turns'] = file(near('L'), S10, compaction(), () => again(S10.slice(5)));
}
/** …and each with a compaction before every stretch that is written again, said a second after all that stands above it */
export const compacted = (recs) => {
  const out = [], met = new Set(); let top = '', inCopy = false;
  for (const r of recs) {
    if (r.uuid) {
      const old = met.has(WHO.get(r));
      if (old && !inCopy && !(out.at(-1).isCompactSummary)) { const pair = compaction(), at = new Date(Date.parse(top) + 1000).toISOString(); for (const c of pair) c.timestamp = at; out.push(...pair); }
      inCopy = old; met.add(WHO.get(r)); if (r.timestamp > top) top = r.timestamp;
    }
    out.push(r);
  }
  return out;
};
export const APART = 'a copy with other words in it', SHORTER = Object.fromEntries(Object.entries(FILES).filter(([n]) => n !== APART).map(([n, recs]) => [`${n}; compacted`, compacted(recs)]));

/** the lines of a file as its bytes, and each line's first byte */
export const line = (r) => J(r) + '\n';
/** THE JUDGE of a whole file: each line whose record stands further up already → that record's first line; a row with no id goes with the record it stands behind, where the same row stands
 *  behind that one's first place. `lines` = how many of the file are asked. A record nobody here named is itself: laid down twice, the same object stands twice */
export const laterOf = (recs, lines = recs.length) => {
  const first = new Map(), out = new Map(), behind = (i) => { const l = []; for (let j = i + 1; j < lines && !recs[j].uuid; j++) l.push(j); return l; };
  for (let i = 0; i < lines; i++) {
    const w = recs[i].uuid ? WHO.get(recs[i]) || recs[i] : null; if (!w) continue;
    if (!first.has(w)) { first.set(w, i); continue; }
    out.set(i, first.get(w)); const there = behind(first.get(w));
    for (const j of behind(i)) { const at = there.find((k) => J(recs[k]) === J(recs[j])); if (at !== undefined) out.set(j, at); }
  }
  return out;
};
