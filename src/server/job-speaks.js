'use strict';
/**
 * FOR WHOM A BACKGROUND JOB SPEAKS TO THE PERSON (the owner, 2026-12-31: «我可能让它设个定时任务，然后到时候通知我»; 主开发 r19944). `vibespace-team report user` in a job's script says it in the talk of the conversation that started it (src/routes/team-agent.js, which lets a job do nothing else there).
 *   ONLY WHILE IT RUNS. A job hands its token to everything it starts, and some of that outlives it: what is left of an ended job says nothing in anybody's name any more. (The token is the job's, not one run's: what an earlier run of a service left may speak while a later one is up, for the same conversation.)
 *   FOR THAT CONVERSATION, as it is called now (./groups-hold.js ownerNow: a resume may have given it another id), and with its right: whether it may speak first is asked where the line is written, as for its own words.
 *   NOT IN A LOOP: a script writes as fast as it runs, and each line is one new message to the person. MOST in EACH_MS of one job, and the next is refused.
 */
const { isRunningJob } = require('../browser-job-principal.js');
const HOLD = require('./groups-hold.js');

const MOST = 12, EACH_MS = 10 * 60e3, JOBS_MAX = 500;

/** `keyOf(conversation id)` → its session key in the team it is of, null: of none → (token) => { ok, caller: { sessionKey }, job: its id } | a refusal */
function over({ getJobs, keyOf, now = () => Date.now() }) {
  const said = new Map();   // job → when it spoke of late
  const no = (code, why) => ({ ok: false, code, why: `${why}: nothing was sent` });
  return (token) => {
    const jm = (typeof getJobs === 'function' && getJobs()) || null; if (!jm || !jm.ready || typeof jm.jobByToken !== 'function') return no('not_ready', (jm && typeof jm.lockHeldWords === 'function' && jm.lockHeldWords()) || 'the jobs are not read yet; ask again in a moment');
    const job = jm.jobByToken(token); if (!job) { const held = typeof jm.tokenHeldAnswer === 'function' ? jm.tokenHeldAnswer(token) : null; return held ? no('not_ready', held.error) : no('unauthorized', 'there is no job with this token'); }
    if (!isRunningJob(job)) return no('job_ended', 'this job does not run any more, so what it left behind speaks for nobody'); const lost = HOLD.ownerUnread(job); if (lost) return no('not_ready', lost.error);
    const cid = HOLD.ownerNow(job), key = cid ? keyOf(cid) : null; if (!key) return no('not_in_team', 'the conversation that started this job is in no team that is at work');
    const late = (said.get(job.id) || []).filter((at) => at > now() - EACH_MS); if (late.length >= MOST) return no('too_often', `a job says ${MOST} things to the user in ten minutes at the most: say what came of it, not each step`);
    said.delete(job.id); said.set(job.id, [...late, now()]); if (said.size > JOBS_MAX) said.delete(said.keys().next().value); return { ok: true, caller: { sessionKey: key }, job: job.id };
  };
}
module.exports = { over, MOST, EACH_MS };
