'use strict';
// WHO STOOD IN A TEAM, OR UNDER ONE OF ITS LABELS, AND STANDS THERE NO MORE (the page that the person accepted on 2027-01-01: «went», a press under a label). PURE (CJS): out of the lines of the book of decisions about who is in the team (`in|T|C`) and who stands under which label (`under|T|C`).
//   One goes in two ways: into another label, or none (`to`), or out of the team (`to` null: archived, or taken out). Of one that went more than once the last time is told; one that stands there again is no row.
const TT = require('./trail-team.js');
const { partsOf } = require('./trail.js');

/**
 * @param {object} o
 * @param {Array<{k: string, line: {n: number, at: number, by: object, why?: string, how?: string}, set: {from, to}}>} o.lines   in any order; `k`: the key as its conversation is called now
 * @param {Map<string, string|null>} o.now   who is in the team: the conversation's id → the label it stands under | null
 * @param {string|null} o.label              the label's id, null: who was in the team at all
 * @returns {Array<{cid, at, n, by, why, how, to: {lid: string|null}|null, from: number, lid: string|null}>}   the newest first; `from`: since when it stood there, 0 where these lines do not say · `lid`: under which label it stood as it went
 */
function wentFrom({ lines, now, label = null }) {
  const by = new Map(); for (const x of lines) { const cid = partsOf(x.k).rest; if (!by.has(cid)) by.set(cid, []); by.get(cid).push(x); }
  const out = []; for (const [cid, l] of by) {
    if (now.has(cid) && (label === null || now.get(cid) === label)) continue; l.sort((a, b) => a.line.n - b.line.n); let lid = (l.find((x) => partsOf(x.k).head === 'under') || { set: {} }).set.from || null, since = 0, went = null;
    for (let i = 0; i < l.length; i++) {
      const { line, set, k } = l[i], off = (n) => l.some((x) => x.line.n === n && partsOf(x.k).head === 'in' && x.set.to === null), row = (to) => ({ cid, at: line.at, n: line.n, by: line.by, why: line.why || '', how: line.how || '', to, from: since, lid });
      if (partsOf(k).head === 'in') { if (set.to === null) { if (label === null || lid === label) went = row(null); } else { went = null; since = label === null ? line.at : since; } continue; }
      // (in the save that takes one out of the team its label may fall with it: that is the going out, and no move)
      if (off(line.n) && set.to === null) { if (label !== null && set.from === label) went = { ...row(null), lid: set.from }; continue; } if (label !== null && set.from === label) went = { ...row({ lid: set.to || null }), lid: set.from }; if (label !== null && set.to === label) { went = null; since = line.at; } lid = set.to || null;
    }
    if (went) out.push(went);
  }
  return out.sort((a, b) => b.n - a.n);
}
/** the beginnings of the keys that say it */
const headsOf = (T) => [TT.headOf('in', T), TT.headOf('under', T)];
module.exports = { wentFrom, headsOf };
