'use strict';
// A TEAM AS IT STOOD AT A MOMENT, out of the book of decisions (the chart of a past evening). PURE (CJS): what each key of the book said then → a record of the form that src/team-record.js reads, so every rule of today judges it: who is in it, under which label, who leads what, and what was given to whom.
//   The book has a conversation by its id alone; `keyOf` gives the key of it. What no chart asks (values, limits, who may pay, holds) is left out.
const TT = require('./trail-team.js');
const LAB = require('./team-labels.js');

/** the beginnings of the keys that say it */
const headsOf = (T) => ['in', 'lead', 'label', 'label-lead', 'under', 'right'].map((h) => TT.headOf(h, T));
/** `standing`: [[key, value]] of that moment, none that was taken back → { led, here: the keys of who was in it } */
function recordAt(standing, keyOf) {
  const led = { lead: null, labels: [], members: [], manage: [] }, here = [], lid = new Map(), leads = new Map(), rights = new Map();
  for (const [k, v] of standing) {
    const [head, , ...p] = k.split('|'); if (head === 'in') here.push(keyOf(p.join('|'))); else if (head === 'lead') led.lead = keyOf(p[0]); else if (head === 'label') led.labels.push({ id: p[0], name: v.name, up: v.up || null, ...(v.away ? { away: true } : {}), at: 1 }); else if (head === 'label-lead') leads.set(p[0], keyOf(p[1])); else if (head === 'under') lid.set(keyOf(p[0]), v);
    else if (head === 'right') { const [act, giver, to, over] = p, by = giver === 'lead' ? null : LAB.isPlace(giver) ? giver : keyOf(giver), id = [act, giver, to, !!v.pass].join('|'), r = rights.get(id) || { act, to: keyOf(to), by, pass: !!v.pass, at: 1, over: [] }; r.over = over === 'team' || r.over === 'team' ? 'team' : over === '' ? [] : [...r.over, over === 'own' ? over : keyOf(over)]; rights.set(id, r); }
  }
  for (const l of led.labels) if (leads.has(l.id)) l.lead = leads.get(l.id); led.members = here.map((key) => ({ key, at: 1, ...(lid.has(key) ? { lid: lid.get(key) } : {}) })); led.manage = [...rights.values()]; if (led.lead && !here.includes(led.lead)) led.lead = null; return { led, here };
}
module.exports = { headsOf, recordAt };
