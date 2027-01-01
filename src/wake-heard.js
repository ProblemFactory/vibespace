'use strict';
// IS A MESSAGE THAT SHALL WAKE SOMEBODY HEARD (row B-5418, 主开发 r19966). PURE. ONE RULE for whoever hands a wake to the message groups (src/server/groups-engine.js sendToAgent) and does one thing where it is heard and another where it is not: a member's question (src/server/team-questions.js), its
// program's request (src/server/team-approvals.js). Each of the two once had a reading of its own, and they were each other's contrary: one took every wake that is kept for one that is heard, the other none but the pace's, so a request went to the person while its lead's turn was a second away.
//   now    a turn was begun for it, or is being started, or it stands behind the turn that runs there
//   soon   it is kept, and GOES BY ITSELF as what holds it ends: a clock of its own (the pace between two: `at`, when that is over), or the line on one account, where turns that nobody typed go one after the other, seconds each,
//          or the line of its team, where as many are at work as were set there: whoever leads goes first in it (src/team-at-once.js).
//          Which waits of the spend gate the second are says src/spend-authorizer.js isPictureWhy, and nobody else; the third is `team-busy`. (`team-day`, a share of the day that is used, is none of them: that is over tomorrow.) HOW LONG THAT IS WAITED FOR IS THE CALLER'S: a member that stands still waits a minute, a question half an hour
//   no     it was not sent, or nobody is woken by it: an account whose turns are spent, a hold, one that has ended, one that reads it at its next turn whenever that is
const { isPictureWhy } = require('./spend-authorizer.js');
const goesSoon = (why) => isPictureWhy(why) || why === 'team-busy';
const some = (l) => Array.isArray(l) && l.length > 0;

/** `r`: the answer of the message groups · `now`: the hour → { heard: 'now' } | { heard: 'soon', by: 'rate-floor' · 'picture-next' · …, at: when that is over | null: nobody can say } | { heard: 'no', why } */
function hearing(r, now = 0) {
  if (!r || !r.ok) return { heard: 'no', why: String((r && r.code) || 'not_sent') }; if (some(r.woke) || some(r.queued) || !!r.starting) return { heard: 'now' };
  const held = (Array.isArray(r.refused) ? r.refused : []).filter((x) => x && x.parked), clock = held.find((x) => Number(x.retryInMs) > 0), line = held.find((x) => x.refused === 'spend' && goesSoon(x.waits));
  if (clock) return { heard: 'soon', by: String(clock.refused || 'kept'), at: now + Number(clock.retryInMs) }; if (line) return { heard: 'soon', by: String(line.waits), at: null };
  const x = (r.refused || [])[0]; return { heard: 'no', why: String((x && (x.waits || x.refused)) || 'nobody_woken') };
}
module.exports = { hearing };
