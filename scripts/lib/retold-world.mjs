// retold-world.mjs — a made-up conversation with an agent over the protocol, drawn by a seed, as its wrapper wrote it; what of that stands in files; and what its program tells of it at each resume. Then: is what `chain` (src/own-lines.js) makes of these the conversation that it was?
// `faults` holds the one against the other, each thing by a word of its own: nothing twice, nothing lost, each word under its message, and what no program says again beside what it stood beside. One world for test-own-lines.
const dice = (seed) => { let x = (seed * 7919 + 13) >>> 0; const n = (k) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * k); }; for (let i = 0; i < 5; i++) n(2); return n; };
const updateOf = (r) => (r.kind === 'update' && r.update ? r.update.sessionUpdate : ''), wordsOf = (r) => { const u = r.kind === 'update' ? r.update : null, c = u ? u.content : null; return r.kind === 'user' ? r.content[0].text : c && c.text ? c.text : u && u.toolCallId ? u.toolCallId : ''; };
// THE TURN OF A WORD STANDS IN THE BLANKS BEHIND IT (three of them, a plain one or a no-break one): what goes by letters cannot see it, `faults` can, so the same answer may be given twice and each is still known for itself
const inBlanks = (t) => [4, 2, 1].map((b) => (t & b ? '\u00a0' : ' ')).join(''), saidIn = (s) => [...s.matchAll(/(\S+)([ \u00a0]{3})?/g)].map((m) => (m[2] ? `${m[1]}@${[...m[2]].reduce((n, c) => 2 * n + (c === ' ' ? 0 : 1), 0)}` : m[1]));
export function conversation(seed, OWN) {
  let clock = 0, mark = 0, call = 0; const rec = (o) => ({ ts: new Date(Date.UTC(2026, 11, 1) + ++clock * 1000).toISOString(), type: 'acp', ...o }), up = (u) => rec({ kind: 'update', update: u }), text = (t) => ({ type: 'text', text: t });
  const d = dice(seed), truth = [], turns = 3 + d(4), thinks = d(3), ids = d(2), begins = d(3) ? '' : 'Letmecheckthefolder.', typed = [];   // begins: every answer of it begins alike
    // thinks: 0 the telling has every thought, 1 the last one of a turn, 2 none
  const add = (kind, turn, r, o = {}) => truth.push({ kind, turn, r, ...o }), mids = Array.from({ length: turns }, (_, t) => (d(5) ? `m-${t}` : '')), person = (t) => add('person', t, rec({ kind: 'user', msgId: mids[t], content: [text(`question ${t}`)] }), { w: `question ${t}` });
  person(0);
  for (let t = 0; t < turns; t++) {
    if (!typed[t] && t) person(t); add('own', t, rec({ kind: 'prompt_start', promptId: `p${t}` }));
    const n = d(7), when = t + 1 < turns && !d(3) ? d(n + 1) : -1, before = truth.filter((x) => x.kind === 'text' && x.turn === t - 1), same = before.length && !d(5) ? before : null;   // (same: its answer is the one before, word for word, and nothing else)
    for (let i = 0; i <= n; i++) {
      if (i === when) { typed[t + 1] = true; person(t + 1); add('own', t, rec({ kind: 'queue_changed', items: [{ id: 'i', msgId: mids[t + 1], text: 'x' }], q: ++mark })); }
      if (i === n) break;
      if (same) { if (!i) for (const x of same) add('text', t, up({ sessionUpdate: 'agent_message_chunk', ...(ids ? { messageId: `a${t}` } : {}), content: text(`${x.say}${inBlanks(t)}`) }), { w: `${x.say}@${t}`, say: x.say, same: true }); continue; }
      switch (truth[truth.length - 1].kind === 'thought' ? 0 : d(7)) {   // (two thoughts, one behind the other, are one)
        case 0: case 1: case 2: for (let k = d(2); k >= 0; k--) { const w = `${begins}w${t}x${++mark}.${'abcdefghijklmnopqrst'.slice(d(9))}`; add('text', t, up({ sessionUpdate: 'agent_message_chunk', ...(ids ? { messageId: `a${t}` } : {}), content: text(`${w}${inBlanks(t)}`) }), { w: `${w}@${t}`, say: w }); } break;
        case 3: { const w = `t${t}x${++mark}.asitthinks`; add('thought', t, up({ sessionUpdate: 'agent_thought_chunk', content: text(`${w} `) }), { w }); break; }
        case 4: { const c = `c${++call}`; add('tool', t, up({ sessionUpdate: 'tool_call', toolCallId: c, title: c, status: 'in_progress' }), { w: c }); if (d(5)) add('done', t, up({ sessionUpdate: 'tool_call_update', toolCallId: c, status: 'completed', rawOutput: `out-${c}` }), { w: c }); break; }
        case 5: add('own', t, up({ sessionUpdate: 'usage_update', used: ++mark })); break;
        default: add('own', t, rec({ kind: 'notice', level: 'info', text: `note ${++mark}` }));
      }
    }
    if (!same && !d(3)) add('text', t, up({ sessionUpdate: 'agent_message_chunk', ...(ids ? { messageId: `a${t}` } : {}), content: text(`Done.${inBlanks(t)}`) }), { w: `Done.@${t}`, say: 'Done.' });   // (many an answer ends alike)
    add('own', t, rec({ kind: 'prompt_end', promptId: `p${t}`, stopReason: d(5) ? 'end_turn' : 'cancelled' })); if (typed[t + 1]) add('own', t, rec({ kind: 'queue_changed', items: [], q: ++mark }));
  }
  // what stands in files: up to two holes, and now and then its end is gone
  const holes = d(10) < 7 ? Array.from({ length: 1 + d(2) }, () => { const a = d(truth.length); return [a, a + 1 + d(6)]; }) : [], at = (t) => truth.findIndex((x) => x.kind === 'person' && x.turn === t), end = d(10) < 3 ? (d(2) ? 1 + d(truth.length) : at(1 + d(turns - 1))) : truth.length;   // (its end: anywhere, or right in front of a message)
  truth.forEach((x, i) => { x.i = i; x.kept = i < end && !holes.some(([a, b]) => i >= a && i < b); });
  // (the same answer twice, and a hole in one of them: nobody can say whose the rest is. So of two such turns each is there, or the second is not at all)
  for (let t = 1; t < turns; t++) if (truth.some((x) => x.same && x.turn === t)) { const two = truth.filter((x) => x.turn === t || x.turn === t - 1), i = at(t); if (!two.every((x) => x.kept === (x.i < i))) for (const x of two) x.kept = true; }
  // the program's telling, turn by turn: texts that follow each other are one; a message now and then in other words, where its answer is there to know it by
  const unit = new Map(), whole = new Set(Array.from({ length: turns }, (_, t) => t).filter((t) => t > 0 && truth.some((x) => x.turn === t && x.kind === 'text') && truth.every((x) => x.turn !== t || x.kept))), tells = []; let units = 0;
  for (let t = 0; t < turns; t++) {
    const its = truth.filter((x) => x.turn === t && ['text', 'thought', 'tool', 'done'].includes(x.kind)), last = its.filter((x) => x.kind === 'thought').pop(), other = whole.has(t) && !d(8) && truth.some((x) => x.turn === t && x.kind === 'text' && x.say !== 'Done.') && !truth.some((x) => x.same && (x.turn === t || x.turn === t + 1)); let open = null;
    tells.push({ turn: t, r: up({ sessionUpdate: 'user_message_chunk', messageId: `u${t}`, content: text(`${other ? 'quite another' : 'question'} ${t}`) }) });
    for (const x of its) {
      if (x.kind === 'text') { const its = `${x.say}${inBlanks(t)}`; if (open) open.update.content.text += `\n${its}`; else { units++; tells.push({ turn: t, r: open = up({ sessionUpdate: 'agent_message_chunk', ...(ids ? { messageId: `h${t}-${units}` } : {}), content: text(its) }) }); } unit.set(x.w, units); continue; }
      if (x.kind === 'thought' && (thinks === 2 || (thinks === 1 && x !== last))) continue; open = null; units++; const r = structuredClone(x.r); if (r.update.rawOutput) r.update.rawOutput = r.update.rawOutput.replace('out-', 'told-'); tells.push({ turn: t, r });
    }
  }
  // …or of its last messages alone, or of those behind a summary of the others
  let late = d(7) ? 0 : 1 + d(turns - 1); if (late && !(truth.some((x) => x.turn === late && x.kind === 'person' && x.kept) && !typed[late] && wordsOf(tells.find((x) => x.turn === late).r).startsWith('question'))) late = 0;   // (where none of what is kept is told, nobody can put the two together)
  if (late) { while (tells[0].turn < late) tells.shift(); if (d(2)) tells.unshift({ turn: -1, r: up({ sessionUpdate: 'user_message_chunk', messageId: 's', content: text('what was said before, in short') }) }, { turn: -1, r: up({ sessionUpdate: 'agent_message_chunk', content: text('a-summary-of-it-all-in-a-few-words') }) }); }
  // its runs: in one, or gone on with in a second before the one that is read
  const RUNS = ['abcdefgh', 'bcdefghi', 'cdefghij'], cut = turns > 3 && !d(3) ? [1, 2].map((x) => x + d(turns - 2)).find((t) => !typed[t]) || 0 : 0, foot = (run) => rec({ kind: 'own_run', run, conv: 'ses' }), told = (till) => tells.filter((x) => x.turn < till).map((x) => ({ ...x.r, replay: true })), out = [], said = (rs) => { const J = OWN.joiner(); return [...rs.flatMap((r) => J.take(r)), ...J.rest()].map((x) => x.rec); };   // (the pieces of one text are kept as one line)
 
  const parts = cut ? [[0, cut], [cut, turns]] : [[0, turns]]; parts.forEach(([from, till], p) => { const its = truth.filter((x) => x.turn >= from && x.turn < till); if (p) out.push(...told(from), rec({ kind: 'session', how: 'load' })); its.forEach((x, k) => { x.r = { ...x.r, n: `${RUNS[p]}.${k + 1}` }; }); out.push(...said(its.filter((x) => x.kept).map((x) => x.r)), foot(RUNS[p])); });
  // (…and now and then that telling has a hole itself)
  const last = told(turns), all = last.length, tear = d(6) || tells.some((x) => wordsOf(x.r).startsWith('quite')) ? null : [d(last.length), 1 + d(4)], torn = tear && tells.some((x, k) => (k < tear[0] || k >= tear[0] + tear[1]) && updateOf(x.r) === 'user_message_chunk' && truth.some((y) => y.kind === 'person' && y.turn === x.turn && y.kept)) && !tells.slice(Math.max(0, tear[0] - 1), tear[0] + tear[1] + 1).some((x) => truth.some((y) => y.same && !y.kept && (y.turn === x.turn || y.turn === x.turn + 1))) ? tear : null;   // (…but not of the only message that both have, nor where of the same answer twice one is here and one is told)
  if (torn) { last.forEach((r, k) => { r.n = `${RUNS[parts.length]}.${k + 1}`; }); const gone = new Set(last.splice(torn[0], torn[1]).map((r) => r.update)); for (let k = tells.length - 1; k >= 0; k--) if (gone.has(tells[k].r.update)) tells.splice(k, 1); }
  out.push(...last, rec({ kind: 'session', how: 'load', ...(torn ? { n: `${RUNS[parts.length]}.${all + 1}` } : {}) }), rec({ kind: 'user', msgId: 'z', content: [text('at last')] }), foot(RUNS[parts.length]));
  return { truth, tells, unit, turns, torn: !!torn, rows: OWN.chain(OWN.holed(out)) };
}
/** what is wrong with it, in words; [] = it is the conversation that it was, but for the places that say what is missing there */
export function faults({ truth, tells, unit, turns, rows, torn = false }) {
  const out = [], pos = new Map(), many = new Map(), see = (w, i) => { many.set(w, (many.get(w) || 0) + 1); if (!pos.has(w)) pos.set(w, i); }, thought = new Set(tells.filter((x) => updateOf(x.r) === 'agent_thought_chunk').map((x) => wordsOf(x.r).trim()));
  rows.forEach((r, i) => {
    const u = updateOf(r); if (r.kind === 'user' || u === 'user_message_chunk') { const m = /(\d+)$/.exec(wordsOf(r)); if (m) see(`message ${m[1]}`, i); } else if (u === 'agent_message_chunk' || u === 'agent_thought_chunk') for (const w of saidIn(wordsOf(r))) see(w, i); else if (u === 'tool_call') see(r.update.toolCallId, i);
    else if (u === 'tool_call_update') see(`the end of ${r.update.toolCallId}`, i); else if (r.n && !r.replay && r.kind !== 'own_run') see(`line ${r.n}`, i);
  });
  // (…and the few letters of an answer whose message lies in a hole say nothing of whose they are: that one may be told a second time)
  const lettersTold = (t) => tells.filter((x) => x.turn === t && updateOf(x.r) === 'agent_message_chunk').map((x) => wordsOf(x.r).replace(/\s+/g, '')).join('').length, few = (w) => { const x = truth.find((y) => y.w === w), its = x ? truth.filter((y) => y.turn === x.turn) : [], i = its.findLastIndex((y) => !y.kept); return !!x && !truth.some((y) => y.kind === 'person' && y.turn === x.turn && y.kept) && (its.slice(i + 1).filter((y) => y.kind === 'text').map((y) => y.say).join('').length < 20 || (torn && lettersTold(x.turn) < 20)); };
  for (const [w, n] of many) if (n > 1 && !/^(?:the end of )?c\d+$/.test(w) && !few(w) && !(torn && w.startsWith('Done.'))) out.push(`${w} twice`);   // (a tool that is told twice is one card: src/acp-message-manager.js)
  const nameOf = (x) => (x.kind === 'person' ? `message ${x.turn}` : x.kind === 'done' ? `the end of ${x.w}` : x.kind === 'own' ? `line ${x.r.n}` : x.w), at = (x) => pos.get(nameOf(x));
  // a thing that is gone: only where the place says so, between what stood beside it, or where no program tells it and it was kept by nobody
  const told = new Set(tells.flatMap((x) => { const u = updateOf(x.r); return u === 'tool_call_update' ? [`the end of ${x.r.update.toolCallId}`] : u === 'user_message_chunk' ? [`message ${x.turn}`] : saidIn(wordsOf(x.r)); })), gaps = rows.flatMap((r, i) => (r.kind === 'lines_missing' || r.kind === 'lines_told' ? [i] : [])), here = (x, s) => { for (let k = x.i + s; truth[k]; k += s) if (truth[k].kept && at(truth[k]) !== undefined) return at(truth[k]); return s < 0 ? -1 : Infinity; }, endOf = (x) => { const run = x.r.n.split('.')[0]; return !truth.some((y) => y.kept && y.i > x.i && y.r.n.startsWith(run)); };   // (the end of a run that no program tells: nobody can know that there was more. A thought that is told nowhere else is let go)
  for (const x of truth) if (at(x) === undefined) { const a = here(x, -1), b = here(x, 1), says = gaps.some((i) => i >= Math.min(a, b) && i <= Math.max(a, b)); if (x.kept) out.push(`${nameOf(x)} gone, though it was kept`); else if (!says && x.kind !== 'thought' && !(torn && (!told.has(`message ${x.turn}`) || (x.kind === 'done' && !told.has(x.w)) || (x.kind === 'tool' && truth.some((y) => y.kind === 'done' && y.w === x.w && y.kept)))) && !(!told.has(nameOf(x)) && endOf(x)) && ((told.has(nameOf(x)) && !(torn && x.say === 'Done.')) || (!torn && (x.kind === 'text' || x.kind === 'tool' || x.kind === 'person')))) out.push(`${nameOf(x)} gone without a word`); }
  if (torn) return out;   // (of a telling that has a hole itself this is asked alone: nothing twice, nothing that was kept gone, and nothing that it does tell gone without a word)
  let last = -1; for (const x of truth) if ((x.kind === 'text' && !few(x.w)) || x.kind === 'tool') { const p = at(x); if (p !== undefined && p < last) out.push(`${x.w} out of its order`); else if (p !== undefined) last = p; }
  for (let t = 0; t < turns; t++) {
    const p = pos.get(`message ${t}`), me = truth.find((x) => x.kind === 'person' && x.turn === t); if (p === undefined) continue; if (t && pos.get(`message ${t - 1}`) > p) out.push(`message ${t} above the one before it`);
    const typed = truth.some((x) => x.i > me.i && x.turn === t - 1); for (const x of truth) if (['text', 'thought', 'tool'].includes(x.kind) && pos.has(x.w) && !few(x.w) && (me.kept || unit.has(x.w) || thought.has(x.w))) { if (x.turn >= t && pos.get(x.w) < p) out.push(`${x.w} above its message ${t}`); if (x.turn < t && pos.get(x.w) > p && !(typed && me.kept)) out.push(`${x.w} below message ${t}`); }
  }
  // what no program tells stands in its order, and beside what it stood beside
  const own = truth.filter((x) => x.kept && x.kind === 'own'); let least = -1;
  for (const x of truth) if (x.kept && (x.kind === 'own' || x.kind === 'person')) { const p = at(x); if (p !== undefined && p < least) out.push(`${x.r.kind} of turn ${x.turn} out of its order`); else if (p !== undefined) least = p; }
  for (const x of own) {
    const p = at(x), near = (s) => { for (let k = x.i + s; truth[k] && truth[k].kept; k += s) if (['text', 'tool', 'done', 'thought'].includes(truth[k].kind) && pos.has(truth[k].w)) return truth[k].say === 'Done.' ? null : truth[k]; return null; }, inside = (y) => { const u = y && unit.get(y.w), its = u ? truth.filter((z) => unit.get(z.w) === u) : []; return its.length > 0 && its[0].i < x.i && its[its.length - 1].i > x.i; };
    const a = near(-1), b = near(1); if (p === undefined || inside(a) || inside(b)) continue; if (a && pos.get(a.w) > p) out.push(`${x.r.kind} above ${a.w}, behind which it stood`); if (b && b.kind !== 'done' && pos.get(b.w) < p) out.push(`${x.r.kind} below ${b.w}, before which it stood`);
  }
  return out;
}
/** …and how it reads, one word a thing: `~` = as the program tells it, `-` (of what it was) = in no file */
export const shown = (rs) => rs.map((r) => `${r.replay ? '~' : ''}${r.kind === 'lines_missing' ? `[${r.lines}]` : wordsOf(r).trim().replace(/\n/g, ' ') || r.kind}`).join(' | ');
