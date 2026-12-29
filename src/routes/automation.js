'use strict';
// THE AUTOMATION DOORS (design q-046 L1, lane automation-keys-core — docs/kb-api.md «Automation keys»).
//   · A PERSON (this instance's own page, its sign-in; every bearer refused `human_only`): the keys and their grants
//     (GET /api/automation/keys — never a value, never a digest), 铸造 (POST /api/automation/keys {name, scopes}), 撤销
//     (POST …/keys/:id/revoke), 授权给 (POST …/keys/:id/grants {subjects}), take a grant back (DELETE
//     /api/automation/grants/:grantId), and the answer to a first-use card (POST /api/automation/asks/:askId {answer, reach?}).
//     Lane key-instance-scope: a grant carries its REACH — 授权给 takes `reach` ('opened' | 'instance' | {taskGroups}), the
//     card's answer `reach` ('opened' | 'groups' | 'instance'), and the key row's reach chip writes an existing grant's
//     (POST /api/automation/grants/:grantId/reach {reach}) — every one a person's door, audited key.grant / key.reach.
//     Lane automation-open-limits (the q-048 verify's M2): 铸造 carries the key's LIMITS ({…, limits}), 边界… sets them
//     (POST …/keys/:id/limits {limits}), 审计… reads one key's audit lines (GET …/keys/:id/audit); the list carries the
//     pickers' choices (`limitChoices`: the accounts, the harness tables' permission modes and models).
//     Lane key-folder-picker-all: 编辑… changes a minted key's verbs and limits (POST …/keys/:id/edit {scopes, limits} — the
//     mint's own rules and store write; the value never changes).
//     Lane vault-key-row-compact: the list marks a grant whose conversation is not running `ended` (+ the name the sidebar
//     kept), and 清理已结束的授权 takes every such grant of a key back at once (POST …/keys/:id/prune-ended — one audit line).
//   · AN AGENT (its own conversation's vsst_ — a job's jbt_ is refused `session_only`: L1 grants conversations and
//     Task Groups only): POST /api/agent/automation/:verb (the body = the verb's arguments; `?key=` names a key), GET
//     /api/agent/automation/keys (the keys THIS conversation may use: names + scopes), GET /api/agent/automation/audit
//     (THIS conversation's lines). The caller is the TOKEN's conversation, never anything the body says.
//   · THE MAINTAINER KEY (lane fleet-feedback-marks): a `vsmk_` bearer on POST /api/agent/automation/:verb is the engine's
//     useMaintainer (the instance's env sha; feedback.list / feedback.handled only) — never read as a session token; on the
//     two GET doors (keys, audit: a conversation's) it is refused by name `maintainer_key_scope`.
// Every answer carries a CODE (src/automation-keys.js CODES); the vault locked ⇒ 423 `vault_locked`, every door.
const A = require('../automation-keys.js');
const { personVerdict, askedOf } = require('./vault.js');
const { answerTo } = require('../server/team-facts.js');   // row B-5418: whom an answer gives a key to, where the one who asked is of a team
const VB = require('../vault-blocked.js');   // PURE: THE words toward an agent on a LOCKED refusal (lane vault-locked-refusal-notice)
const GM = require('../grant-model.js');   // lane held-except-doors: the ONE writer's «除了 leaves by name» sentence
const { agentTokenOf } = require('../window-standing.js');   // the one reader of the token a window's agent hands

const WORDS = Object.freeze({
  not_granted: 'no grant lets this conversation use that key, or the key does not reach that target — the owner grants it (or widens the grant\'s reach) in the Vault window, or answers the For-you card',
  key_revoked: 'that key was revoked',
  old_page: 'not given',
  verb_not_in_scope: 'that key does not hold this verb',
  vault_locked: VB.agentWords('every automation waits until a person unlocks it on this instance\'s page'),   // lane vault-locked-refusal-notice: the owner was told (For you names this conversation) — the agent never asks
  vault_not_set_up: 'the vault is not set up — automation keys live in it',
  subject_ended: 'this conversation is not running any more',
  once_spent: 'the one use the owner allowed was spent — the next call asks again',
  key_ambiguous: 'several keys hold this verb — name one with --key',
  unknown_verb: 'no such verb',
  verb_not_wired: 'that verb is in the table but not wired yet',
  bad_args: 'the arguments were refused',
  ask_denied: 'the owner refused it',
  ask_expired: 'nobody answered in 60 s — refused',
  ask_quiet: 'the owner refused this key for this conversation a moment ago',
  ask_unfiled: 'the question could not be filed in For you — refused',
  caller_gone: 'the call went away while its card waited — nothing ran',
  not_written: 'not saved',   // B-574d: a card's answer the disk refused (`why`: that nothing ran)
  // lane automation-open-limits: the open asks for what its key's limits do not allow (the answer names them: `limits`)
  cwd_outside_roots: 'that folder is outside this key\'s folders', account_not_allowed: 'that account is not one of this key\'s',
  permission_not_allowed: 'that permission mode is not one of this key\'s', model_not_allowed: 'that model is not one of this key\'s',
  mode_not_allowed: 'that mode is not one of this key\'s', agent_not_allowed: 'that agent is not one of this key\'s',
  running_full: 'as many of this key\'s conversations run as it may have at a time',   // row B-5418: `why` names them
  folder_programs_not_allowed: 'this key opens a folder nobody here knows without the programs it brings',   // row B-d4c0
  ask_unknown: 'that question is gone', ask_settled: 'already answered',
  except_unnamed: GM.EXCEPT_UNNAMED_WORDS,   // lane held-except-doors: a Save that leaves a 除了 out without naming it
  ...require('../list-stamp.js').WORDS,   // list_changed, base_needed (row B-acf4)
  ...require('../team-answer.js').WHY,   // place_moved, place_unread (row B-5418)
  write_failed: 'the change could not be written on the server — nothing changed; try again in a minute',   // lane feedback-handled-verb
  maintainer_key_scope: 'the maintainer key opens the two feedback verbs only (feedback.list, feedback.handled)',   // lane fleet-feedback-marks
  maintainer_key_unknown: 'this instance does not know that maintainer key',
  session_only: 'only a conversation uses automation keys (a job does not, yet)',
  'todos-unread': 'For you is held unread',   // B-44f3: a verb For you held refuses (conversations.archive / .propose)
  taken_out: 'that conversation was taken out of the Task Group',   // row B-34bd: `why` says by whom
  team_member: 'that conversation is of a team, where no key acts', team_open: 'that Task Group is a team, which no key opens a conversation into',   // row B-5418 (src/team-record.js REFUSALS: `why` says whose it is)
  TASK_GROUPS_UNREAD: 'the Task Groups could not be read just now',
  fork_pending: 'this conversation is a copy, and until this copy\'s own conversation is known it uses no automation key: nothing was done. It becomes known by itself: try again in a moment',   // row B-f7b2
  // the manager design's piece 4 (conversations.resume) — the answer's `why` says which and the door
  not_ended: 'that conversation is running', archived: 'that conversation is archived',
  needs_a_page: 'that conversation resumes only in a window a person opens',
  goal_active: 'resuming it could start a billed turn nobody pressed', timer_marked: 'resuming it could start a billed turn nobody pressed',
  goal_unknown: 'resuming it could start a billed turn nobody pressed', queue_kept: 'resuming it could start a billed turn nobody pressed', queue_unknown: 'resuming it could start a billed turn nobody pressed',
  harness_unread: 'that harness has not declared what its resume does', line_full: 'the resume line is full for this key',
  resume_failed: 'the conversation did not start', still_runs_there: 'that conversation was not resumed',
  id_changed: 'that conversation goes on under another id', id_not_shown: 'that conversation may go on under another id', names_unread: 'what that conversation is called now is not known yet',   // row B-0b2c
  human_only: 'only a person mints, grants, revokes or answers — an agent never writes a grant',
  cross_site: 'these doors answer this instance\'s own page only',
  automation_unread: 'the automation keys could not be read',   // r3285 (9): the list's hold by its own code (the family's 503)
  unauthorized: 'missing or unknown session token', not_found: 'not found', not_ready: 'the server is still starting — try again in a moment', failed: 'it failed',
});
const STATUS = Object.freeze({ ...A.CODES, automation_unread: 503, feedback_unread: 503, TASK_GROUPS_UNREAD: 503, not_written: 503, vault_not_set_up: 409, ask_unknown: 404, ask_settled: 409, human_only: 403, cross_site: 403, not_ready: 503, old_page: 409, except_unnamed: 409, list_changed: 409, base_needed: 409, 'todos-unread': 503, place_moved: 409, place_unread: 503 });

/**
 * @param {object} o
 * @param {object} o.engine      src/server/automation-engine.js
 * @param {(token: string) => object|null} o.callerOf  a vsst_ → its conversation ({conversationId, sessionKey, name, live, groups})
 * @param {() => {sessions: object[], groups: object[]}} [o.subjects]  the grant picker's choices (live conversations + Task Groups)
 * @param {() => {accounts: object[], permissionModes: object[], models: object[]}} [o.limitChoices]  the limit pickers' choices
 * @param {(cwd: string|null) => Promise<object|null>} [o.permissionNow]  q-049 M2: the CLI's own permission mode resolved for a folder (null = the hub's own folder)
 * @param {() => {agent: string, lines: object[]}[]} [o.itself]  row B-36ef: what a program says of its own asking, said where a key's permission modes are picked
 * @param {() => object} [o.conversationNames]  lane vault-key-row-compact: { <conversation id>: the name the sidebar kept } (an ended grant's words)
 * @param {(req) => string|null} [o.who]  the sign-in handle (the `by` of a person's act)
 */
function registerAutomationRoutes(app, { engine, callerOf, subjects = () => ({ sessions: [], groups: [] }), limitChoices = () => ({ accounts: [], permissionModes: [], models: [] }), permissionNow = null, itself = () => [], conversationNames = () => ({}), who = () => null }) {
  // r3285 (9): while the list is HELD every door's failure IS the hold's — answered by its code and the family's status (503), its
  // words the engine's own; a road that THROWS the hold (its code) is answered the same, never 500 and the generic «failed»
  const heldNow = () => { try { return typeof engine.held === 'function' ? engine.held() : null; } catch { return null; } };
  const answer = (res, r0) => {
    let r = r0;
    if (r && r.ok) return res.status(r.taken ? 202 : 200).json(r);   // r5716 (2): a revoke TAKEN while the list is held answers 202
    if ((!r || !r.code || r.code === 'failed') && heldNow()) r = { ...(r || {}), code: 'automation_unread', why: heldNow().why };
    const code = (r && r.code) || 'failed';
    res.status(STATUS[code] || 400).json({ ...r, ok: false, code, error: r && r.why ? `${WORDS[code] || code}: ${r.why}` : WORDS[code] || code });
  };
  const byOf = (req) => { try { const h = who(req); return h ? `user:${String(h).slice(0, 24)}` : 'user'; } catch { return 'user'; } };
  const person = (fn) => async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const v = personVerdict(req);
    if (!v.ok) return answer(res, v);
    try { answer(res, await fn(req)); } catch (e) { if (e && e.code === 'automation_unread') return answer(res, { ok: false, code: 'automation_unread', why: e.message }); res.status(500).json({ ok: false, code: 'failed', error: 'the automation door failed — nothing changed' }); }
  };
  const body = (req) => (req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {});

  // ── people ──
  // lane automation-open-permission-resolve (q-049 M2): what a key's `default` IS right now — the CLI's own permission mode
  // resolved for the key's first folder (the hub's own folder for the mint dialog), so the picker's row can say
  // 「CLI 自己的设置（现在是 X）」; null when the hub cannot say (no resolver, another harness) — the row then says no more than before
  const nowOf = async (cwd) => { if (typeof permissionNow !== 'function') return null; try { const r = await permissionNow(cwd || null); return r && r.ok ? { mode: String(r.mode || 'default'), layer: r.layer ? { short: r.layer.short, file: r.layer.file } : null, disabledBy: r.disabledBy ? { short: r.disabledBy.short, file: r.disabledBy.file } : null, cwd: r.cwd || cwd || null } : null; } catch { return null; } };
  // lane vault-key-row-compact: the running conversations' subjects — a `session:` grant outside them is ENDED (PURE grantEnded)
  const liveOf = (subj) => new Set([...((subj || {}).sessions || []), ...((subj || {}).pages || [])].map((x) => x && x.subject).filter(Boolean));   // (`pages`, row B-f7b2: a copy that goes by its page's name)
  const keysNow = async () => {
    const l = engine.list();
    for (const k of l.keys) if (k.scopes.includes('conversations.open')) k.permissionNow = await nowOf(k.limits && Array.isArray(k.limits.cwdRoots) ? k.limits.cwdRoots[0] : null); else k.permissionNow = null;   // (a key that opens nothing has no folder to say a mode of)
    const subj = subjects(), live = liveOf(subj);
    // lane vault-key-row-compact: an ENDED grant says so (dim, 已结束) and carries the conversation's name when the sidebar kept one
    let names = null;
    for (const k of l.keys) for (const g of k.grants) if (A.grantEnded(g, live)) { g.ended = true; if (!names) { try { names = conversationNames() || {}; } catch { names = {}; } } const n = names[String(g.subject).slice(8)]; if (n) g.name = String(n).slice(0, 120); }
    return { ...l, verbs: A.SCOPES.map((s) => ({ verb: s.verb, label: s.label, billed: s.billed })), subjects: subj, limitChoices: { ...limitChoices(), permissionNow: await nowOf(null), itself: itself() } };
  };
  app.get('/api/automation/keys', person(keysNow));
  app.post('/api/automation/keys/read', person(keysNow));   // the page's road (src/routes/vault.js askedOf)
  app.post('/api/automation/keys', person((req) => engine.mint({ name: body(req).name, scopes: body(req).scopes, limits: body(req).limits, by: byOf(req) })));
  app.post('/api/automation/keys/:id/edit', person((req) => engine.save(String(req.params.id), { scopes: body(req).scopes, limits: body(req).limits }, { by: byOf(req), base: body(req).base })));
  app.post('/api/automation/keys/:id/limits', person((req) => engine.save(String(req.params.id), { limits: body(req).limits === undefined ? null : body(req).limits }, { by: byOf(req), base: body(req).base })));
  const auditNow = (req) => engine.auditOfKey(String(req.params.id), { limit: askedOf(req).limit });
  app.get('/api/automation/keys/:id/audit', person(auditNow));
  app.post('/api/automation/keys/:id/audit/read', person(auditNow));
  const asksNow = (req) => engine.asksOfKey(String(req.params.id));   // row B-36ef: what the files of its folders answer in the person's place; asked by the page behind the list, for a share may take its time
  app.get('/api/automation/keys/:id/asks', person(asksNow));
  app.post('/api/automation/keys/:id/asks/read', person(asksNow));
  app.post('/api/automation/keys/:id/revoke', person((req) => engine.revoke(String(req.params.id), { by: byOf(req) })));
  // (row B-604a: a page from before that change writes its form's ticks here by itself, whichever conversation its window shows: asked first)
  const formOf = async (req) => require('../server/conversation-ops.js').oldPageGives('key', req.params.id, (Array.isArray(body(req).subjects) ? body(req).subjects : []).map((x) => String(x).replace(/^session:/, '')));
  app.post('/api/automation/keys/:id/grants', person(async (req) => await formOf(req) || engine.grant(String(req.params.id), body(req).subjects, { by: byOf(req), ...(Array.isArray(body(req).only) ? { only: body(req).only } : {}), ...(body(req).reach !== undefined ? { reach: body(req).reach } : {}), ...(body(req).except !== undefined ? { except: body(req).except } : {}) })));
  app.delete('/api/automation/grants/:grantId', person((req) => engine.ungrant(String(req.params.grantId), { by: byOf(req) })));
  app.post('/api/automation/keys/:id/prune-ended', person((req) => engine.pruneEnded(String(req.params.id), liveOf(subjects()), { by: byOf(req) })));   // lane vault-key-row-compact: 清理已结束的授权
  app.post('/api/automation/grants/:grantId/reach', person((req) => engine.setReach(String(req.params.grantId), body(req).reach, { by: byOf(req), base: body(req).base })));   // lane key-instance-scope: the key row's reach chip
  app.post('/api/automation/grants/:grantId/only', person((req) => engine.setOnly(String(req.params.grantId), body(req).only, { by: byOf(req), base: body(req).base })));   // the chain's cure (C, U5c): «仅本组» on a Task Group grant
  app.post('/api/automation/grants/:grantId/except', person((req) => engine.setExcept(String(req.params.grantId), { except: body(req).except, reachExcept: body(req).reachExcept, removeExcept: body(req).removeExcept, reachRemoveExcept: body(req).reachRemoveExcept }, { by: byOf(req) })));   // lane grants-unify: «除了» — a Task Group grant's members / its reach's conversations left out
  app.post('/api/automation/asks/:askId', person((req) => engine.answer(String(req.params.askId), { answer: body(req).answer, answeredBy: byOf(req), to: answerTo(req), ...(body(req).reach !== undefined ? { reach: body(req).reach } : {}) })));

  // ── agents: THEIR conversation's token names the caller ──
  const callerFrom = (req, res) => {
    const token = agentTokenOf(req, { body: false });
    if (token.startsWith('jbt_')) { answer(res, { ok: false, code: 'session_only' }); return null; }
    if (A.isMaintainerToken(token)) { answer(res, { ok: false, code: 'maintainer_key_scope', why: 'these doors read a conversation\'s own keys and audit' }); return null; }
    const c = token.startsWith('vsst_') ? callerOf(token) : null;
    if (!c) { answer(res, { ok: false, code: 'unauthorized' }); return null; }
    return c;
  };
  app.post('/api/agent/automation/:verb', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    // lane fleet-feedback-marks: the maintainer key (the instance's env sha) — its own judgment, never a session's
    const bearer = agentTokenOf(req, { body: false });
    if (A.isMaintainerToken(bearer)) {
      try { return answer(res, await engine.useMaintainer({ token: bearer, verb: String(req.params.verb), args: body(req) })); }
      catch (e) { if (e && e.code === 'automation_unread') return answer(res, { ok: false, code: 'automation_unread', why: e.message }); return res.status(500).json({ ok: false, code: 'failed', error: 'the automation door failed — nothing ran' }); }
    }
    const caller = callerFrom(req, res);
    if (!caller) return;
    // q-048 verify M1: the caller's request closing before its answer (the CLI killed, the turn stopped) withdraws it from its
    // card — an answer then runs nothing (`res` close, not `req`: a request's own close fires once its body is read)
    const gone = new AbortController();
    res.on('close', () => { if (!res.writableFinished) gone.abort(); });
    try { answer(res, await engine.use({ caller, verb: String(req.params.verb), args: body(req), want: req.query && req.query.key ? String(req.query.key) : null, signal: gone.signal })); }
    catch (e) { if (e && e.code === 'automation_unread') return answer(res, { ok: false, code: 'automation_unread', why: e.message }); res.status(500).json({ ok: false, code: 'failed', error: 'the automation door failed — nothing ran' }); }
  });
  app.get('/api/agent/automation/keys', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const caller = callerFrom(req, res);
    if (!caller) return;
    if (caller.forkPending) return answer(res, { ok: false, code: 'fork_pending' });   // row B-f7b2: as a use is answered, never an empty list
    const keys = engine.keysFor(caller), h = typeof engine.held === 'function' ? engine.held() : null;   // r3104 (a): while held, the hold's words — never an empty key list
    if (h) answer(res, { ok: false, code: 'automation_unread', why: h.why });   // r3285 (9): by its code, 503
    else res.json({ ok: true, keys, verbs: A.SCOPES.map((s) => ({ verb: s.verb, billed: s.billed })) });
  });
  app.get('/api/agent/automation/audit', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const caller = callerFrom(req, res);
    const q = req.query || {};
    if (caller) { const { lines, unread } = await engine.auditFor(caller, { key: q.key ? String(q.key) : null, since: q.since ? String(q.since) : null, limit: q.limit }); res.json({ ok: true, lines, ...(unread ? { unread } : {}) }); }
  });
}

module.exports = { registerAutomationRoutes, STATUS, WORDS };
