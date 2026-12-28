// A PAGE THAT SHOWS THE CARDS OF A LIVE TERMINAL (row B-1c52), without the page: what scripts/test-terminal-cards.mjs (the module by itself) and scripts/test-terminal-cards-hub.mjs (the hub's own
// roads) hold the hub to. It has a socket and what a window has: the cards it was handed (`attached`) and the numbered edits since, each as it came over the wire. One that comes back names the last edit it has (`since()`): it is sent what came after (`held` = how many), or the newest part again.
/** A page: its socket, and what it holds. `odd` = what must never come */
export function page(name = 'a page') {
  const p = { name, sid: null, conv: null, epoch: null, seq: 0, mark: null, cards: null, handed: 0, given: 0, states: [], odd: [], lagged: 0, last: null, held: null, now: null };   // (`now`: the hub's newest word of it)
  const apply = (o) => {
    const at = (id) => p.cards.findIndex((m) => m.id === id);
    if (o.op === 'create') { if (o.before) p.cards.splice(at(o.before), 0, o.message); else p.cards.push(o.message); }
    else if (o.op === 'edit') { if (at(o.id) < 0) p.odd.push(`an edit of no card of its own: ${o.id}`); else Object.assign(p.cards[at(o.id)], o.fields); }
    else if (o.op === 'move') { const [m] = p.cards.splice(at(o.id), 1); if (o.before) p.cards.splice(at(o.before), 0, m); else p.cards.push(m); }
    else if (o.op === 'meta' && o.subtype === 'rewound') { for (const id of o.data.ids) { const m = p.cards[at(id)]; if (m && !m.rewound) m.rewound = o.data.kind; } } else p.odd.push(`a word that is no card's: ${o.op} ${o.subtype || ''}`);
  };
  const take = (m) => { if (m.sessionId !== p.sid) p.odd.push(`an edit of ${m.sessionId}`); else if (m.seq !== p.seq + 1) p.odd.push(`edit ${m.seq} behind ${p.seq}`); else { p.seq = m.seq; apply(m); } };
  p.ws = { readyState: 1, bufferedAmount: 0, send(text) {
    const m = JSON.parse(text); if (m.type === 'attached') p.now = m.state; else if (m.type === 'terminal-cards') p.now = m;
    if (m.type === 'attached' && m.slab === 'held') {
      p.last = m; p.held = m.replay.length; p.states.push(m.state.now); if (m.sessionId !== p.sid || m.normEpoch !== p.epoch || m.messages) p.odd.push('a return to another list'); else { for (const o of m.replay) take(o); if (p.seq !== m.opSeq) p.odd.push(`it says ${m.opSeq}, and is at ${p.seq}`); }
    } else if (m.type === 'attached') { p.held = null; Object.assign(p, { sid: m.sessionId, conv: m.conv, epoch: m.normEpoch, seq: m.opSeq, mark: m.residentMark, cards: m.messages, handed: m.messages.length, last: m }); p.given++; p.states.push(m.state.now); if (m.mode !== 'chat' || m.viewOnly !== true) p.odd.push('no read-only list'); }
    else if (m.type === 'terminal-cards') p.states.push(m.why ? `${m.now}: ${m.why}` : m.now);
    else if (m.type === 'terminal-waiting') (p.waits ||= []).push([m.terminal, m.conv, m.waiting]);
    else if (m.type === 'lagged') p.lagged++;
    else if (m.type === 'msg') take(m); else p.odd.push(`a frame nobody knows: ${m.type}`);
  } };
  p.said = () => p.states.splice(0); p.since = () => ({ sinceSeq: p.seq, sinceEpoch: p.epoch });
  return p;
}
