'use strict';
// WHAT WAS CHANGED IN A TEAM, BY WHOM AND FROM WHAT TO WHAT (the page's «who changed what»; the book of decisions has it all, and nothing is written for it). PURE (CJS): the lines of that book about one team → one row an act, the newest first.
//   ONE LINE OF THE BOOK IS ONE SAVE, and may be of several things: each has a row, with the line's number. What belongs to another one is told with it and has none: under which label one was opened, and what was picked for it then; that it stands under none as it goes.
//   WHAT FELL WITH SOMETHING ELSE (a right over one that went) is one row, `fell`, with the list of it.
//   A LABEL HAS THE NAME THAT IT HAD THEN: read from the newest line to the oldest, each new name on the way gives the one before.
// ACTS: open (opened in the team), takein (it was there, and was put in), end (archived), out (taken out of the team) · label (made), rename, relabel (put below another one), away, unaway · lead · move (one goes under another label) · set (a value of a layer, or for one) · give, take (a right) · pay, unpay, nopay (it spends nothing), asteam (the team's from now on: after an amount of its own, or after nothing), unnopay (it is kept from nothing any more, and the team has no right of which it could spend) ·
//   limit, not, unnot, folder, settings, hold, unhold · fell.
const TT = require('./trail-team.js');
const { partsOf } = require('./trail.js');

/** the beginnings of the keys that say it */
const headsOf = (T) => [...new Set(['in', 'team-pay', ...TT.HEADS])].map((h) => TT.headOf(h, T));
const MOST = 200;
const one = (id) => ({ kind: 'one', id }), label = (id) => ({ kind: 'label', id }), TEAM = Object.freeze({ kind: 'team', id: '' });

/** ONE SAVE → its rows. `l`: { line, sets: [{ k, from, to, fell }] } · `stood(cid, n)`: under which label one stood before the line n: whoever goes keeps its place in the record, and stands there again as it comes back, so no line says it · `shared(n)`: might the whole team spend by use behind the line n: what becomes of one that has nothing of its own any more */
function actsOf({ line, sets }, stood = () => null, shared = () => false) {
  const out = [], fell = [], left = new Set(sets), parts = (x) => String(x.k).split('|').slice(2), put = (act, on, more = {}) => out.push({ act, on, ...more }), its = (head) => [...left].filter((x) => partsOf(x.k).head === head), take = (x) => { left.delete(x); return x; };
  for (const x of its('in')) {
    take(x); const cid = parts(x).join('|'), under = its('under').find((y) => parts(y)[0] === cid);
    if (x.to !== null) { const pick = {}; for (const v of its('team-value').filter((y) => parts(y)[0] === cid && y.to !== null)) pick[parts(take(v))[1]] = v.to; if (under) take(under); put(line.how === 'start' ? 'open' : 'takein', one(cid), { ...inIt(under ? under.to : stood(cid, line.n)), ...(Object.keys(pick).length ? { pick } : {}) }); } else { if (under) take(under); const own = its('team-pay').find((y) => parts(y)[0] === cid && y.to === null); if (own) take(own); put(line.how === 'archived' ? 'end' : 'out', one(cid), { ...inIt(under ? under.from : stood(cid, line.n)), ...(own ? { paid: own.from } : {}) }); }
  }
  for (const x of [...left].filter((y) => y.fell && y.to === null)) { const p = parts(take(x)), head = partsOf(x.k).head; fell.push({ what: head, ...(head === 'right' ? { k: p[0], on: one(p[2]), ...overOf([p[3]]) } : head === 'team-value' ? { k: p[1], on: placeOf(p[0]) } : head === 'label' || head === 'label-lead' ? { on: label(p[0]) } : head === 'lead' || head === 'under' || head === 'told' || head === 'hold' || head === 'not' ? { on: one(p[0]) } : { on: TEAM }) }); }
  for (const x of its('label')) {
    const [id] = parts(take(x)), a = x.from, b = x.to; if (!a) { put('label', label(id), { name: b.name, ...(b.up ? { up: b.up } : {}) }); continue; } if (!b || (b.away && !a.away)) { put('away', label(id)); continue; } if (a.away && !b.away) put('unaway', label(id));
    if (a.name !== b.name) put('rename', label(id), { from: a.name, to: b.name }); if ((a.up || null) !== (b.up || null)) put('relabel', label(id), { from: a.up || null, to: b.up || null });
  }
  const leads = (head, on, i) => { const by = new Map(); for (const x of its(head)) { const p = parts(take(x)), k = i ? p[0] : ''; if (!by.has(k)) by.set(k, { from: null, to: null }); by.get(k)[x.to ? 'to' : 'from'] = p[i]; } for (const [k, v] of by) put('lead', on(k), v); }; leads('lead', () => TEAM, 0); leads('label-lead', label, 1);
  for (const x of its('under')) put('move', one(parts(take(x))[0]), { from: x.from, to: x.to });
  for (const x of its('team-value')) { const [at, k, place] = parts(take(x)); put('set', placeOf(at), { k, place, from: x.from, to: x.to }); }
  for (const x of its('told')) put('set', one(parts(take(x))[0]), { k: 'told', place: 'own', from: x.from, to: x.to });
  // (a right over several is one act, and so is what was given with one save for the same)
  const rights = new Map(); for (const x of its('right')) { const [act, giver, cid, over] = parts(take(x)), sign = x.to ? 'give' : 'take', k = [sign, act, giver, cid, !!(x.to || x.from).pass].join('|'), r = rights.get(k) || { sign, act, cid, pass: !!(x.to || x.from).pass, over: [] }; r.over.push(over); rights.set(k, r); }
  for (const r of rights.values()) put(r.sign, one(r.cid), { k: r.act, ...overOf(r.over), ...(r.pass ? { pass: true } : {}) });
  for (const x of its('team-pay')) { const [to] = parts(take(x)); put(x.to && x.to.none ? 'nopay' : x.to ? 'pay' : to !== 'team' && shared(line.n) ? 'asteam' : x.from && x.from.none ? 'unnopay' : 'unpay', to === 'team' ? TEAM : one(to), { from: x.from, to: x.to }); } for (const x of its('hold')) put(x.to ? 'hold' : 'unhold', one(parts(take(x))[0]), { from: x.from, to: x.to });
  for (const x of its('not')) { const [cid, ...what] = parts(take(x)); put(x.to ? 'not' : 'unnot', one(cid), { k: what.join('|') }); } for (const x of its('limit')) put('limit', TEAM, { k: parts(take(x)).join('|'), from: x.from, to: x.to });
  for (const x of its('team-folder')) { const f = parts(take(x)).join('|'); put('folder', TEAM, { from: x.from ? f : null, to: x.to ? f : null }); } for (const x of its('team-settings')) { const [agent, ...f] = parts(take(x)); const at = f.join('|'); put('settings', TEAM, { k: agent, folder: at, from: x.from ? at : null, to: x.to ? at : null }); }
  if (fell.length) put('fell', TEAM, { list: fell }); return out;
}
const inIt = (lid) => (lid ? { lid } : {});
/** where a value stands, as its key has it */
const placeOf = (at) => (at === 'team' ? TEAM : at.startsWith('label:') ? label(at.slice(6)) : one(at));
/** over whom a right is: `over`: 'team' | 'own' (whom that one opens itself) | null (an act done to nobody) | 'some', with `those`: their ids */
const overOf = (l) => (l.includes('team') ? { over: 'team' } : l.every((x) => x === '') ? { over: null } : l.length === 1 && l[0] === 'own' ? { over: 'own' } : { over: 'some', those: l.filter((x) => x !== 'own'), ...(l.includes('own') ? { own: true } : {}) });

/** is a row about that label, or that conversation: done to it, or one that went to it or from it */
function isOf(r, { lid = null, cid = null }) {
  const fell = (on) => (r.list || []).some((x) => x.on.kind === on.kind && x.on.id === on.id);
  if (lid) return (r.on.kind === 'label' && r.on.id === lid) || r.lid === lid || r.up === lid || (['move', 'relabel'].includes(r.act) && (r.from === lid || r.to === lid)) || fell(label(lid));
  return !cid || (r.on.kind === 'one' && r.on.id === cid) || (r.act === 'lead' && (r.from === cid || r.to === cid)) || (r.those || []).includes(cid) || fell(one(cid));
}
/**
 * @param {Array<{k, line: {n, at, by, why?, how?}, set: {from, to, fell?}}>} o.lines   in any order; `k`: the key as its conversation is called now
 * @param {Map<string, string>} o.labels   what each label is called now, by id
 * @param {string|null} o.lid, o.cid       of one label, or of one conversation alone
 * @param {string[]|null} o.acts           of these acts alone
 * @param {number} o.before                only what stands before the line with this number
 * @param {number} o.from, o.till          only what was done between these two instants
 * @returns {{ n: {[act]: number}, rows: Array<{n, at, by, why, act, on, …}>, more: number|null }}   `n`: how many of each act there are, whatever `acts` leaves out; `rows`: the newest first, MOST of them and the whole of a line; each label has in `name` (and `names`: id → name, of the others that the row speaks of) what it was called then
 */
function changesOf({ lines, labels = new Map(), lid = null, cid = null, acts = null, before = Infinity, from = 0, till = Infinity, most = MOST }) {
  const by = new Map(); for (const x of lines) { if (!by.has(x.line.n)) by.set(x.line.n, { line: x.line, sets: [] }); by.get(x.line.n).sets.push({ k: x.k, ...x.set }); }
  const under = new Map(); for (const x of lines) if (partsOf(x.k).head === 'under') { const c = partsOf(x.k).rest; if (!under.has(c)) under.set(c, []); under.get(c).push([x.line.n, x.set.to]); } for (const l of under.values()) l.sort((a, b) => b[0] - a[0]); const stood = (c, n1) => ((under.get(c) || []).find(([at]) => at < n1) || [0, null])[1];
  // (the team's right to spend by use, and what was said of a program before there was one: src/team-pay.js)
  const open = new Map(); for (const x of lines) { const p = partsOf(x.k), rest = p.rest; if (!(p.head === 'team-pay' && rest === 'team') && !(p.head === 'limit' && rest.startsWith('agent:'))) continue; if (!open.has(x.k)) open.set(x.k, []); open.get(x.k).push([x.line.n, p.head === 'limit' ? !!x.set.to && x.set.to.accounts === 'billed' : x.set.to !== null]); } for (const l of open.values()) l.sort((a, b) => b[0] - a[0]); const shared = (n1) => [...open.values()].some((l) => (l.find(([at]) => at <= n1) || [0, false])[1]);
  const called = new Map(labels), n = {}, rows = []; let more = null, last = 0;
  for (const l of [...by.values()].sort((a, b) => b.line.n - a.line.n)) {
    const its = actsOf(l, stood, shared), back = []; for (const r of its) if (r.on.kind === 'label' && r.act === 'rename') { called.set(r.on.id, r.to); back.push(r); } else if (r.act === 'label') called.set(r.on.id, r.name);
    for (const r of its) {
      if (l.line.n >= before || l.line.at < from || l.line.at >= till || !isOf(r, { lid, cid })) continue; n[r.act] = (n[r.act] || 0) + 1; if (acts && !acts.includes(r.act)) continue; if (rows.length >= most && l.line.n !== last) { more = more || last; continue; } last = l.line.n;
      const ids = [r.lid, r.up, ...(['move', 'relabel'].includes(r.act) ? [r.from, r.to] : []), ...(r.list || []).filter((x) => x.on.kind === 'label').map((x) => x.on.id)].filter(Boolean);
      rows.push({ n: l.line.n, at: l.line.at, by: l.line.by, why: l.line.why || '', ...r, ...(r.on.kind === 'label' ? { name: called.get(r.on.id) || '' } : {}), ...(ids.length ? { names: Object.fromEntries(ids.map((id) => [id, called.get(id) || ''])) } : {}) });
    }
    for (const r of back) called.set(r.on.id, r.from);
  }
  return { n, rows, more };
}
module.exports = { MOST, headsOf, actsOf, changesOf };
