'use strict';
/**
 * browser-job-principal.js — A BACKGROUND WORK JOB BROWSES AS ITS OWNER CONVERSATION (lane jobs-browser, B-dbc1,
 * 2026-10-02). PURE: imports only the PURE browser-profiles.js (its key shapes).
 *
 * WHY. A user's daily reconciliation job could not leave the old desktop Chromium: every /api/agent/browser/* route
 * refused a job's `jbt_` token (only `vsst_` was admitted), so a scheduled job had no way to use the logged-in profile
 * its conversation uses. Every other agent route already admits a job AS THE CONVERSATION THAT OWNS IT (vibespace-msg,
 * vibespace-channels withdraw, vibespace-docs) — the browser now does too, under the same rules.
 *
 * THE PRINCIPAL — jobPrincipalOf({job, ownerKey}):
 *   ADMISSION = the OWNER conversation's: the job's lease key is a CHILD HANDLE of the owner's browser key
 *     (`bk-<owner>.<n>`, recorded with `job: <jobId>`), and every admission rule judges a child key as its parent
 *     (browser-profiles mayAttach / whoMayUse via parentKeyOf). A conversation that may not use a profile ⇒ its job is
 *     refused by the same name (`not_owner`). A job never widens anything: it cannot pin, attach, create, detach, switch
 *     a backend, file a claim or reset a site (JOB_ROUTES_REFUSED — refused `job_token`).
 *   THE PROFILE = the owner conversation's CURRENT pin / default attachment (jobResolveVerdict): same profile, same
 *     logins. No pin and no attachment ⇒ `job_no_profile` (the owner's own temporary browser is never a job's).
 *   ITS OWN WINDOW: its own lease in that profile's browser (one window per holder, lane browser-windows) — like a helper.
 *   LIFETIME: the lease lives while the job RUNS (state starting | up — RUNNING_STATES): the keeper counts a running
 *     job's handle as carried, so a job whose owner conversation is GONE (killed, archived) keeps browsing until the
 *     job ends (the kept-logins rule is unchanged — the profile's logins are the profile's). The run's finalize
 *     releases it at once; the boot reconcile drops the handle of any job that is not running (jobChildrenToRelease).
 *   NAMES: a job's NAME is never persisted with its browsing (lane-redact verify r9: a copy of its words the job's
 *     "Clear content…" never reaches) — the trace stores `job: <jobId>`, the name is read live (jobLabelOf).
 */
const B = require('./browser-profiles.js');

const RUNNING_STATES = Object.freeze(['starting', 'up']);
/** The /api/agent/browser/<route> verbs a job may call: read, act, answer a dialog or a page's passkey wait, decide a page
 *  permission on its own browser (lane browser-ui-prompts-r2), fix its page's picture size (lane launch-picture-size — a page
 *  act like `set viewport`, the owner conversation's own browser); fill one vault field into an element on its browser (lane
 *  vault-login r22 — judged by the owner conversation's own `browser-login` grant, like a passkey's sign-in). */
const JOB_ROUTES_ALLOWED = Object.freeze(['profiles', 'status', 'providers', 'resolve', 'audit', 'tab', 'dialog', 'direct', 'passkey', 'permission', 'size', 'fill-vault']);
/** …and the ones that would change the conversation's browsers — refused by name. Any route in neither list is refused too. */
const JOB_ROUTES_REFUSED = Object.freeze(['use', 'pin', 'new', 'new-child', 'detach', 'backend', 'blocked', 'site-hint', 'site-reset', 'resume', 'restart', 'takeover-request', 'peer-run']); // int220: `restart` (lane browser-unresponsive) stops the browser under every holder — a conversation's act, never a job's // lane browser-takeover-queue: `ask-human`'s route — asking a person to take over is the conversation's (a job's run asks nobody)

function isRunningJob(job) { return !!job && typeof job === 'object' && RUNNING_STATES.includes(job.state); }
/** B-f276 family unit 2 (主开发 r3084 — the law of r3019): is job `jobId` running, asked of the jobs engine `jm` → true | false |
 *  'unknown'. While the jobs store is HELD (its read failed: `jm._unread.store`) its memory is EMPTY because it is unread — every job
 *  would read as «not running» and the keeper's reconcile would release every job's browser handle and close its tabs: the answer is
 *  'unknown', and the release rule below keeps a handle on 'unknown' (nothing is removed on a store's silence) */
/** r3571 (the job handles' keep): the jobs engine CANNOT SAY yet → that reason's code, else null — absent, not loaded (it loads its
 *  jobs on a timer after the listen turn, and the keeper's first look comes before), or its start failed (its list stays empty for
 *  the run). «Could not be told» is never «not running»: the keeper's ask answers unknown, and unknown releases nothing */
function jobsUnknownCode(jm) {
  if (!jm) return 'jobs_engine_absent';
  if (jm.initError) return 'jobs_engine_failed';
  if (typeof jm.lockHeldWords === 'function' && jm.lockHeldWords()) return 'jobs_lock_unread';   // B-f276 (s1126, r5017): the lock held — said by its own code (the handle kept)
  if (jm.ready !== true) return 'jobs_engine_not_ready';
  return null;
}
function jobRunningIn(jm, jobId) {
  if (jobsUnknownCode(jm)) return 'unknown';   // r3571: its handle is carried until the engine can say (judged by facts then)
  if (jm && jm._unread && jm._unread.store) return 'unknown';
  const j = jm && jm.jobs && typeof jm.jobs.get === 'function' ? jm.jobs.get(String(jobId)) : null;
  // 主开发 r3115 (1), the census's J1: a job the engine CANNOT VERIFY — `unverified` (a skeleton recovered from torn bytes, a job whose
  // wrapper a restart could not own again) — is UNKNOWN to the keeper: its handle is kept, never released on a guess. Bounded: they
  // are the jobs that existed (one handle each at most); none is closed by a timer — the person ends it in the jobs panel (its state
  // then final), or its own record says it ended
  if (j && j.state === 'unverified') return 'unknown';
  // r3115 (2): a job NO LONGER LISTED that a kept copy of torn jobs.json still names is unknown too — its handle kept
  if (!j && jm && typeof jm.namedByCopy === 'function') { try { if (jm.namedByCopy(String(jobId))) return 'unknown'; } catch { return 'unknown'; } }
  return isRunningJob(j);
}
function ownerConversationOf(job) {
  const cid = job && job.owner && job.owner.conversation && job.owner.conversation.id;
  return typeof cid === 'string' && cid ? cid : null;
}
/** The words a surface shows for a job (read live — never stored with its browsing): its NAME through the engine's ONE
 *  accessor the caller hands (`labelOf` = M.labelVia(jm) — lane job-notify-user r5: the browser's label read the record
 *  raw), else its id — never the record's words. */
function jobLabelOf(job, labelOf = null) {
  if (!job) return 'job';
  const name = typeof labelOf === 'function' ? String(labelOf(job) || '').trim().slice(0, 40) : '';
  return 'job ' + (name || String(job.id || '?'));
}

/**
 * → {ok:true, principal:{kind:'job', jobId, ownerConversationId, ownerKey}} | {ok:false, code, error}.
 * `ownerKey` = the owner conversation's browser key (its live session's, else its recorded binding), '' when none.
 * `went` (row B-8656, 主开发 r18328 e): the browser it had went along with the conversation begun in its window, and it has none since.
 */
function jobPrincipalOf({ job = null, ownerKey = '', labelOf = null, went = false } = {}) {
  if (!job || typeof job !== 'object' || !job.id) return { ok: false, code: 'unauthorized', error: 'unknown job token' };
  if (!isRunningJob(job)) return { ok: false, code: 'job_not_running', error: `${jobLabelOf(job, labelOf)} is not running — a job uses the browser only while its run is alive` };
  const cid = ownerConversationOf(job);
  if (!cid) return { ok: false, code: 'job_no_owner', error: 'this job has no owner conversation — a job uses the browser as the conversation that created it; run vibespace-browser from a conversation' };
  if (went) return { ok: false, code: 'no_browser_key', error: 'the browser of this job\'s conversation went along with the new conversation that began in its window (a /clear, for one), and this job does not go on in it — start the job again from the new conversation; or open the job\'s own conversation again and use vibespace-browser once from there (it starts with an empty browser), then this job can use that one' };
  if (!B.isBrowserKey(ownerKey)) {
    return { ok: false, code: 'no_browser_key', error: 'this job\'s conversation has no browser of its own yet — use vibespace-browser once from that conversation (pin the profile the job needs), then the job can use it' };
  }
  return { ok: true, principal: { kind: 'job', jobId: String(job.id), ownerConversationId: cid, ownerKey: String(ownerKey) } };
}

/** May a job call this route? Fail closed: only JOB_ROUTES_ALLOWED. */
function jobRouteVerdict(route) {
  const r = String(route || '');
  if (JOB_ROUTES_ALLOWED.includes(r)) return { ok: true };
  return { ok: false, code: 'job_token', error: `a Background Work job uses the browser as its conversation but never changes that conversation's browsers — "${r || '?'}" is refused for a job; run it from the conversation` };
}

/**
 * Which profile a job's command runs in: the OWNER's resolve verdict over the owner's set (browser-profiles
 * resolveHandle) → {ok:true, profileId} | a refusal. The owner's pin or attachment (by its handle or the default) is
 * the job's profile; the owner's temporary browser and a helper's handle never are.
 */
function jobResolveVerdict(v) {
  if (!v || typeof v !== 'object') return { ok: false, code: 'job_no_profile', error: 'this job\'s conversation has no profile to browse in' };
  if (!v.ok) return v;
  if (v.kind === 'attachment' && v.attachment && typeof v.attachment.profileId === 'string') return { ok: true, profileId: v.attachment.profileId };
  if (v.kind === 'pin' && typeof v.profileId === 'string') return { ok: true, profileId: v.profileId };
  if (v.kind === 'child') return { ok: false, code: 'job_no_profile', error: 'a job uses its conversation\'s profile — a helper\'s handle is not one; drop --profile, or name one of the conversation\'s profiles' };
  return { ok: false, code: 'job_no_profile', error: 'this job\'s conversation has no profile pinned — a job browses in its conversation\'s pinned profile (the same logins): pin one from the conversation (vibespace-browser pin <profile>)' };
}

/** The job's existing handle under this owner, or null (one handle per job per owner key). */
function jobHandleOf(children, jobId, ownerKey) {
  for (const [h, c] of Object.entries(children || {})) {
    if (c && c.job === String(jobId) && c.parent === ownerKey && B.isChildKey(h) && B.parentKeyOf(h) === ownerKey) return h;
  }
  return null;
}
/** Every job handle in the registry with its job id: [{handle, jobId}]. */
function jobHandles(children) {
  return Object.entries(children || {}).filter(([h, c]) => c && typeof c.job === 'string' && c.job && B.isChildKey(h)).map(([h, c]) => ({ handle: h, jobId: c.job }));
}
/** The handles a running job carries (the keeper adds them to its live set). `isRunning(jobId)` asks the jobs engine. */
function carriedJobHandles(children, isRunning) {
  const out = new Set();
  for (const { handle, jobId } of jobHandles(children)) { let on = false; try { on = !!isRunning(jobId); } catch { on = true; /* r3571: an ask that throws could not tell — carried, never released */ } if (on) out.add(handle); }
  return out;
}
/** THE RELEASE RULE (evidence, never a name): a job handle whose job is not running — finished, archived, an id the engine does not
 *  know. A job whose state is UNKNOWN (isRunning answers 'unknown' — the jobs store held: jobRunningIn) is CARRIED: never released on
 *  a store's silence (B-f276 family unit 2, r3084), nor while the engine cannot say, nor on an ask that throws (r3571) */
function jobChildrenToRelease(children, isRunning) {
  const carried = carriedJobHandles(children, isRunning);
  return jobHandles(children).filter((x) => !carried.has(x.handle));
}

module.exports = {
  RUNNING_STATES, JOB_ROUTES_ALLOWED, JOB_ROUTES_REFUSED,
  isRunningJob, jobRunningIn, jobsUnknownCode, ownerConversationOf, jobLabelOf, jobPrincipalOf, jobRouteVerdict, jobResolveVerdict,
  jobHandleOf, jobHandles, carriedJobHandles, jobChildrenToRelease,
};
