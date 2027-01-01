'use strict';
/**
 * A REPLY TO A CONVERSATION THAT ENDED REOPENS IT — the PURE half (lane inbox-reply-dead-session; the ORCH half is
 * src/server/inbox-reopen.js, the route src/routes/user-todos-reply.js). userW inc-mvfuzlom-nwav (2026-10-19,
 * 2.369.318): 「在 inbox 里面回复 session 的时候, 如果那个 session 已经挂了, 就回不了了.」 — the For-you box was
 * DISABLED on a conversation that was not running, its reason only in a hover title.
 *
 * `reopenCreate({key, entry, item, cfg, defaults, name, taskId, reqId})` → {ok:true, data} | {ok:false, why}:
 * the ws `create` message the page's OWN resume road sends for this conversation — the For-you's "open the session"
 * door (src/lib/user-todos-actions.js jump: `app.resumeSession(s.sessionId, s.cwd, name, {backend, hostId})`) through
 * src/lib/session-lifecycle.js resumeSession → createSession, FIELD FOR FIELD, over the facts that page reads:
 *   key      — the item's `<backend>:<conversation id>` (a `webui:<id>` key has no conversation id to resume)
 *   entry    — the conversation's discovery record (the sidebar's row: cwd, host), or `{cwd, located:true}` when
 *              discovery does not list it but the harness's own store locates its transcript (the ORCH asks);
 *              null ⇒ the item's own cwd/hostId (the asker's, filed with the ask) — and a LOCAL conversation
 *              with neither has no transcript to resume (said, never guessed)
 *   cfg      — user-state `sessionConfigs[key]` (the gear popover the page's getSessionConfig reads: model,
 *              permission, effort, outputStyle, worktree, autoResume, account, modelLock, lockModel, poolPin, tools)
 *   defaults — the harness's instance defaults a resume is filled with: {permission, extraArgs} (a restart: no permission — `item.restartOf`)
 * Always mode 'chat' — the reply is a chat turn. A continuation sends model / effort only when the conversation's own
 * config STATES one (resumeSpawnPick with resume:true, hasSource:false — the client's own call; the server's
 * continuity ladder reads the rest from the transcript). Nothing here spends: a resume sends nothing into the
 * conversation — the reply that follows is the PERSON's typed turn (the route says so at its call).
 */
const { resumeSpawnPick } = require('./resume-continuity.js');
const { savedMode, modeBeneath } = require('./saved-mode.js');   // PURE (row B-4e07): the mode a conversation starts in, a plan that stands beside the saved one first
/** B-a5a4 (6): THE refusal of a conversation this machine holds no transcript of — ONE sentence for the For-you reopen and the
 *  resume seam (src/routes/sessions.js heldAccountOf); the i18n row translates it once. */
const NO_TRANSCRIPT_HERE = 'no transcript of this conversation was found on this machine — it cannot be reopened here';

/** The fields of a conversation's config a resume carries (session-lifecycle resumeSession's `savedCfg.*` reads). */
const REOPEN_CFG_KEYS = Object.freeze(['model', 'permission', 'effort', 'outputStyle', 'worktree', 'autoResume', 'account', 'modelLock', 'lockModel', 'lockContext', 'poolPin', 'tools', 'fileCheckpoints', 'permissionByHand', 'plan']);   // B-437e U1: the files switch rides a resume (its next start applies it) · row B-4492: the mark of a mode picked by hand is read by the start itself, from what is saved (src/server/hand-mode.js): no word of this frame's

const str = (v) => (typeof v === 'string' ? v : '');
/** "host: /path" (a merged record's display cwd) → the real path — the client's stripCwdHostLabel (src/lib/utils.js). */
// THE ONE label rule (src/user-state-ops.js HOST_LABEL_RE — the follow, 主开发 r11489 F1: a POSIX, a drive-letter and a UNC path), copied
// here because this module is PURE (test-architecture: it imports nothing); test-user-state-echo pins the copy to the rule, byte for byte
const HOST_LABEL_RE = /^[^/~]+?: (?=[/~]|[A-Za-z]:[\\/]|\\\\)/;
const realCwd = (cwd) => { const c = str(cwd); const m = c.match(HOST_LABEL_RE); return m ? c.slice(m[0].length) : c; };

/** `<backend>:<id>` → {backend, id} | null (no conversation id: a `webui:` key, a server producer's bucket). */
function conversationOfKey(key) {
  const k = str(key);
  const at = k.indexOf(':');
  if (at <= 0 || at === k.length - 1) return null;
  const backend = k.slice(0, at), id = k.slice(at + 1);
  if (backend === 'webui' || !/^[\w.-]+$/.test(backend) || !/^[\w.-]+$/.test(id)) return null;
  return { backend, id };
}

function reopenCreate({ key, entry = null, item = null, cfg = null, defaults = null, name = '', nameSaved = false, nameGiven = true, taskId = null, reqId = '' } = {}) {
  const conv = conversationOfKey(key);
  if (!conv) return { ok: false, why: 'this item was filed before its conversation had an id — open the conversation from the sidebar, then reply' };
  const it = item || {};
  const e = entry && typeof entry === 'object' ? entry : null;
  const hostId = (e ? str(e.hostId || e.host) : str(it.hostId)) || '';
  const cwd = realCwd(e ? e.cwd : it.cwd);
  if (!e && !hostId) return { ok: false, why: NO_TRANSCRIPT_HERE };
  if (!cwd) return { ok: false, why: 'the folder this conversation ran in is not known — open it from the sidebar, then reply' };
  const c = cfg && typeof cfg === 'object' ? cfg : {};
  const d = defaults && typeof defaults === 'object' ? defaults : {};
  // createSession: a continuation's model / effort = the conversation's own STATED pick, else nothing (the server's ladder)
  const modelPick = resumeSpawnPick({ explicit: c.model, instanceDefault: '', resume: true, hasSource: false });
  const effortPick = resumeSpawnPick({ explicit: c.effort, instanceDefault: '', resume: true, hasSource: false });
  // 主开发 r15027: a RESTART (the hub ended `restartOf` to start this again) states no instance default: the create fills the permission,
  // effort, account and name from the run it names (resume-continuity restartCarry), the person's saved ones where that run is not known
  const restartOf = str(it.restartOf);
  // r15151: `goOn` = the hub's own move put it on another account and owes it one continue: the account it is started on is the move's word
  // (stated: never the ended run's, which is the one it left); the key rides to the create
  const goOn = restartOf ? str(it.goOn) : '';
  // 主开发 r16359: a DELIVERY's start names the run that ended (`restartAt` = its start, read from the same record: held against it again at the create, it proves only that the record did not change in between) and states the account: its gate judged that one, and bills it
  // r15131: a POOL's restart names its pool, as the page's own does (an account saved since the run began stands over it — the create's rule);
  // `own` = the person moved THIS conversation: the pool is stated; the move's model is that pool's choice, with what is saved beside it; `modelKept` = a move back's: the conversation's own, with what is saved now (r15186)
  const pool = restartOf ? str(it.pool) : '';
  const permission = savedMode(c) || (c.permission !== undefined || restartOf ? '' : d.permission);
  const pin = c.poolPin && typeof c.poolPin === 'object' && typeof c.poolPin.memberId === 'string' ? c.poolPin : null;
  const data = {
    type: 'create', backend: conv.backend, hostId: hostId || undefined, mode: 'chat', cwd, sessionName: str(name) || undefined, ...(str(name) && nameGiven === false ? { nameGiven: false } : {}),
    model: modelPick.value || undefined, permissionMode: str(permission) || undefined, effort: effortPick.value || undefined,
    outputStyle: str(c.outputStyle) || undefined, autoResume: c.autoResume, extraArgs: str(d.extraArgs) || undefined,
    worktree: c.worktree || undefined,
    fileCheckpoints: c.fileCheckpoints === true || undefined,   // B-437e U1 (r5839 (2)): the files switch rides the reopen as it rides a resume
    tools: c.tools && typeof c.tools === 'object' && !Array.isArray(c.tools) ? c.tools : undefined, // lane new-session-form: the 「可用工具」 pick (the spawn re-judges it)
    spawnOriginHint: { model: modelPick.origin, effort: effortPick.origin },
    resume: true, resumeId: conv.id, cols: 120, rows: 30, reqId: str(reqId) || undefined,
    restartOf: restartOf ? { run: restartOf, ...(Number(it.restartAt) > 0 ? { at: Number(it.restartAt) } : {}), ...(nameSaved === true ? { nameSaved: true } : {}), states: (pool && it.own === true) || goOn || it.accountJudged === true ? ['account'] : [], ...(goOn ? { goOn } : {}), ...(it.own === true ? {} : { alone: true }), ...(pool && str(it.model) && it.modelKept === true ? { modelKept: true, modelSaved: modelPick.value || '' } : {}), ...(pool && str(it.model) && it.modelKept !== true ? { modelOf: { account: pool, saved: modelPick.value || '' } } : {}) } : undefined,
    savedPicks: { permission: modeBeneath(c), effort: str(c.effort), account: str(c.account) },   // 主开发 r15096: what is saved now, as the page's resume says it (a restart compares it with what was saved as the run began)
    taskId: str(taskId) || undefined,
    accountId: pool || (it.accountJudged === true ? '' : str(c.account)) || undefined,   // r16410: the gate judged one and hands it on (none = this machine's own login, or the account that holds it): a pick saved a moment later is not read for it
    modelLock: c.modelLock || undefined, lockModel: c.lockModel || undefined, lockContext: c.modelLock && c.lockContext === '1m' ? '1m' : undefined,   // B-6c55
    poolPin: pin ? { memberId: pin.memberId, at: pin.at || null, ...(pin.poolId ? { poolId: pin.poolId } : {}) } : undefined,
  };
  return { ok: true, data, conversation: { backend: conv.backend, backendSessionId: conv.id, cwd, hostId: hostId || null, name: str(name) || null } };
}

module.exports = { REOPEN_CFG_KEYS, conversationOfKey, reopenCreate, NO_TRANSCRIPT_HERE };
