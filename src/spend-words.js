'use strict';
// THE ONE DOOR (B-ef83 unit 2, 主开发 r4696): a spend verdict's words for ANY caller that is not a person.
// A verdict the gate could not judge (src/spend-authorizer.js HELD_WHYS, `isHeldWhy`) can carry a detail that names ANOTHER
// process's id and its host (a ledger another VibeSpace keeps). Every road that answers an agent, a key holder or a stored record
// an agent reads takes its words HERE: a held verdict becomes «the spend gate could not judge (CODE)» — the code and the family,
// nothing else; any other verdict keeps its detail, as before. The person's own pages (the guard's notice, the reset-credit press,
// the bulk resume page, the wall card) keep the full detail and do not come here. scripts/test-spend-held-lift.mjs §12's census leg
// walks every file that asks the gate: a read of a verdict's detail beside this door is red.
const SA = require('./spend-authorizer.js');
/** → string | null (null: no verdict, or one with neither detail nor why) */
function agentSpendWords(v) {
  if (!v || typeof v !== 'object') return null;
  if (v.why === 'payer-unknown') return 'which account this conversation would be billed to cannot be told right now (payer-unknown)';   // B-b189: said as itself — no pool named, no error of the disk
  if (v.why === 'overage-unproven') return 'turns nobody typed go one at a time on this account until its program has said whether paid overage is in use (overage-unproven)';   // B-574d U2b
  if (v.why === 'picture-next') return 'turns nobody typed go one at a time on one account, and another one is out on it (picture-next)';   // B-54e3 c3a (M4): judged, and in line
  if (v.why === 'hold-unread') return 'who is on hold cannot be read right now, and nothing starts by itself until it can be: what comes is kept, and goes in then (hold-unread)';
  if (v.why === 'on-hold') return 'this conversation is on hold in its team: what comes for it is kept, and goes in when that ends (on-hold)';   // piece 3 of spending: judged, and it waits
  if (v.why === 'team-busy' || v.why === 'team-day' || v.why === 'team-pay') return `${v.detail} (${v.why})`;   // judged, and it waits for room in its team, or for the next day: the sentence names a label of that team and no conversation
  if (SA.isHeldWhy(v.why)) return `the spend gate could not judge (${v.why})`;
  const w = v.detail || v.why;
  return w ? String(w) : null;
}
/** B-b189: a refused wake's closed code for a stored row or an answer whose words a person reads (channel-caps wakeRefusalText): the
 *  spend gate's «who pays cannot be told» is a code of its own — it is no budget that ran out; nor is «what the hub knows of who pays is too
 *  old» (B-54e3 c3a), which reads the same there; one that waited for the turn before it on its account says that. Any other refusal keeps the
 *  ladder's code */
const wakeRefusedCode = (r) => (r && r.refused === 'spend' && (r.why === 'payer-unknown' || r.why === 'picture-old') ? 'payer-unknown' : r && r.refused === 'spend' && SA.isLineWhy(r.why) ? 'spend-next' : (r && r.refused) || null);
module.exports = { agentSpendWords, wakeRefusedCode };
