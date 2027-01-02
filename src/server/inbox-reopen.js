'use strict';
/**
 * A REPLY TO A CONVERSATION THAT ENDED REOPENS IT — the ORCH half (lane inbox-reply-dead-session; the create message is
 * PURE src/inbox-reopen.js reopenCreate, the caller src/routes/user-todos-reply.js). userW inc-mvfuzlom-nwav
 * (2026-10-19, 2.369.318): 「在 inbox 里面回复 session 的时候, 如果那个 session 已经挂了, 就回不了了.」
 *
 * `create(deps).reopen(item, {by})` → Promise<{ok:true, sessionId, conversation, already?} | {ok:false, why}>.
 * THE RESUME ROAD is the ws `create {resume:true, resumeId}` case itself (src/ws-create.js handleCreate — what every
 * Resume press, sidebar card and resume bar sends), reached through THE conversation seam — this server's own
 * conversation-ops `openConversation(spec, {kind: 'human'}, {ws})` (int322: every create caller goes through it), handed
 * the message the page's own resume road would build
 * (reopenCreate over the same facts: the discovery row, user-state's per-conversation config, the harness defaults,
 * the conversation's first Task Group) and a HEADLESS creator — a socket stand-in that keeps the frames the create
 * answers ('created' / an 'error' by name) and leaves the session's clients the moment it answered; the window the
 * page then opens attaches like any other. NOTHING is sent into the conversation here: the reply route types the reply
 * through THE typing path once this answered. ONE reopen per conversation in flight — a second reply (a double press,
 * a second device) waits for the first's answer and lands in the same session.
 */
const { reopenCreate, conversationOfKey } = require('../inbox-reopen.js');
const { HELD_RUNS, HELD_LOST } = require('../spawn/dial-hold.js');
const CALLED = require('./called.js');   // what a conversation is called: its one writer, and the one reader of the names a person gave
const MUTE = 'keeper-probe-failed';   // the look for a run of VibeSpace's own there was not answered (src/spawn/dial-hold.js heldMute)

const WS_OPEN = 1;
const i18nKey = (s) => s;   // the extraction marker (scripts/i18n-extract.mjs): the page words it with t()
/** a person's reply to a member of a team that is not started: what they can do (the full cause is in `why`; the codes: src/team-opening.js START_CODES) */
const TEAM_SAYS = Object.freeze({
  mode_not_known: i18nKey('Your reply was not sent. This conversation is a member of a team, and what its lead may do without asking is not known now, so nothing was started that might do more. To go on with it yourself, resume it from its own window.'),
  no_mode_fits: i18nKey('Your reply was not sent. This conversation is a member of a team, and no permission mode of its agent fits what you allow there. To go on with it yourself, resume it from its own window.'),
  agent_off: i18nKey('Your reply was not sent. This conversation is a member of a team, and you do not allow its agent there any more. To go on with it yourself, resume it from its own window.'),
  team_here_only: i18nKey('Your reply was not sent. This conversation is a member of a team and was last seen on another machine, and a team runs on VibeSpace\'s own machine alone. To go on with it yourself, resume it from its own window.'),
  settings_not_allowed: i18nKey('Your reply was not sent. This conversation is a member of a team, and its folder has settings that you have not allowed for this team yet: the question is in For you. To go on with it yourself, resume it from its own window.'),
  settings_unread: i18nKey('Your reply was not sent. This conversation is a member of a team, and the settings in its folder could not be read, so nothing was started that might do more than its lead. To go on with it yourself, resume it from its own window.'),
  lead_in_terminal: i18nKey('Your reply was not sent. This conversation is a member of a team whose lead runs in a terminal, and there VibeSpace does not hear what the lead may do without asking. To go on with it yourself, resume it from its own window.'),
  not_ready: i18nKey('Your reply was not sent: VibeSpace cannot tell yet whether this conversation is a member of a team. Try again in a moment.'),
});
function headlessCreator(by = null, byKey = false, ranGone = '', reply = false, lineHere = false, endsNone = false, { mayFolder = false, asksEach = false, ranIn = null, laid = false } = {}) {
  const frames = [];
  const sock = {
    readyState: WS_OPEN, _actBy: by, _headless: true, ...(byKey ? { _byKey: true } : {}), ...(lineHere ? { _lineHere: true } : {}), ...(ranGone ? { _ranGone: String(ranGone) } : {}), ...(reply ? { _forReply: true } : {}), ...(mayFolder ? { _mayFolder: true } : {}), ...(asksEach ? { _asksEach: true } : {}), ...(typeof ranIn === 'string' ? { _ranIn: ranIn } : {}), ...(laid ? { _laid: true } : {}), _endsNone: endsNone, frames,   // `_ranIn`: in which mode it ran last, of a key's start: another mode is what the key's limits left of it, and none that was kept (the book of decisions, src/server/mode-notes.js) · `_laid`: a narrower one that its team set for it since (row B-5418) · `_mayFolder` (row B-d4c0): its key, or the person's card, lets it take along what the folder brings · `_asksEach` (row B-36ef U3): its key asks at each step · `_byKey`: an automation key's resume (主开发 r16359: ws-create) · `_lineHere`: a member of a team, on this machine alone (src/team-opening.js elsewhere) · `_ranGone`: a wake was judged on another account than the conversation's last, which was removed (row B-a2bc: ws-create says it)
    send(s) { try { frames.push(typeof s === 'string' ? JSON.parse(s) : s); } catch { } },
    on() { }, once() { }, ping() { }, terminate() { }, close() { },
  };
  return sock;
}

/** user-state's per-conversation maps are keyed by the state key, or (older entries) the bare conversation id. */
const stateOf = (map, key) => {
  if (!map || typeof map !== 'object') return null;
  if (Object.hasOwn(map, key)) return map[key];
  const id = key.split(':').slice(1).join(':');
  return id && Object.hasOwn(map, id) ? map[id] : null;
};

function create({ getOpenConversation, activeSessions, discover = async () => null, locate = () => null, readUserState = () => ({}), defaultsFor = () => ({}),
  taskFor = () => null, log = console.log, teamStart = null, teamNarrows = (key, facts) => require('./conversation-ops.js').teamNarrows(key, facts), keptOf = (key) => require('./boot-restore.js').keptRecordOf(key) } = {}) {
  const inflight = new Map(); // conversation key → the reopen in flight

  async function run(item, by, accountId = null, judged = null, byKey = false, still = null, endsNone = false, leave = null) {
    const key = String(item.sessionKey || '');
    if (!conversationOfKey(key)) return reopenCreate({ key }); // the PURE refusal by name
    const open = typeof getOpenConversation === 'function' ? getOpenConversation() : null;
    if (typeof open !== 'function') return { ok: false, why: 'this server cannot start conversations yet (still booting) — try again in a moment' };
    const conv = conversationOfKey(key);
    // a harness that keeps each conversation in ONE account's own store: which account holds this one — the resume seam's own answer, asked once a reopen
    const bound = (() => { try { return require('../harnesses').get(conv.backend)?.store?.accountBound === true; } catch { return false; } })();
    let held;   // undefined = not asked yet
    const askHeld = async () => {
      if (held === undefined) try { held = await require('../routes/sessions').heldAccountOfNow(conv.backend, conv.id); } catch { held = null; }
      return held;
    };
    let entry = null;
    try { entry = await discover(key); } catch (e) { log(`[inbox-reopen] ${key}: discovery failed (${e.message}) — asking the harness's own store`); }
    // not listed by discovery (paused, a cwd it does not list): the harness's OWN transcript lookup is the evidence a local
    // conversation exists, in the folder the ask was filed from — never a remote copy cached here (that one resumes on its host)
    if (!entry && !item.hostId && typeof item.cwd === 'string' && item.cwd) {
      let fp = null;
      try { fp = await locate(conv.backend, conv.id, item.cwd); } catch { }   // B-a60e remainder: awaited (codex: the rollout index)
      if (fp && !/[\\/]remote-jsonl[\\/]/.test(String(fp))) entry = { cwd: item.cwd, located: true };
      // round 422 (report fb-17e12f6c47's follow): such a harness has no lookup by folder and its list leaves conversations out (a sub-agent's,
      // one past its cut) — its account stores are the evidence. One of them holds it, or the seam refuses BY A CODE (two copies, a store not
      // read, a move under way): the create is sent, and the create is the one that says the refusal, with its key; held by none ⇒ refused as before
      else if (bound && (await askHeld()) && !held.host && !held.nobody && (held.accountId || held.code)) entry = { cwd: item.cwd, located: true };
    }
    let us = {};
    // (B-0248 (c) r1053 (1): server.js hands the PENDING list — the config and the account the reopened turn is billed to, the moment a person set them)
    try { us = readUserState() || {}; } catch (e) { if (e && e.code === 'store_unread') return { ok: false, code: 'store_unread', why: `the conversation's saved settings cannot be read yet — ${e.message}` }; }   // B-225b R3: never reopened on the defaults (another account, another model)
    // 主开发 r15027 (the name's roads): the row may be older than the end (swept while it ran), or there may be none: a name somebody GAVE the
    // conversation, held by its own kept record, goes before the row's word (its first message). None at all: the create asks the record too
    let kept = null; try { kept = ((await keptOf(key)) || {}).meta || null; } catch { kept = null; }
    const own = CALLED.ownIn(kept);   // (what it was called by itself: the person's own name is read where that is kept, and may have been taken away since)
    const given = CALLED.savedName(key, () => us), name = given || (own.explicit ? own.name : '') || (entry && entry.name) || item.sessionName || '';
    let taskId = null;
    try { taskId = taskFor(key) || null; } catch { }
    let defaults = {};
    try { defaults = defaultsFor(conv.backend) || {}; } catch { }
    const reqId = `reopen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const spec = reopenCreate({ key, entry, item, cfg: stateOf(us.sessionConfigs, key), defaults, name, nameSaved: !!given, nameGiven: require('../session-name.js').wasGiven(name, entry, given) && !!(given || !kept || own.explicit), taskId, reqId });
    if (!spec.ok) return spec;
    // B-87fd, the pool's restart (主开发 r5913 (3)): a move to another provider names the model it chose — the resume starts on THAT one, as the
    // page's own restart does (never the old model the new provider may refuse)
    if (item && item.model && by === 'pool-restart' && spec.data) {   // its one producer (r5961 (g))
      spec.data.model = String(item.model); spec.data.spawnOriginHint = { ...(spec.data.spawnOriginHint || {}), model: 'chosen' }; }
    // B-a5a4 follow-up r3: an account-bound harness reopens on the account that HOLDS the conversation, over a stale saved pick
    // (as the page's resumeAccountOf { bound }) — the seam's own answer; no held account known ⇒ the saved pick, as before
    if (bound && spec.data && spec.data.accountId && !(spec.conversation && spec.conversation.hostId)) {
      await askHeld();
      if (held && held.accountId) spec.data.accountId = held.accountId;
    }
    if (accountId) spec.data.accountId = String(accountId);   // piece 7: the account the delivery's gate judged, and no other
    let startsIn = null, laid = false;
    // A KEY'S RESUME (主开发 r16199 M1) starts in the mode the key's limits judged — never the gear's or the instance's setting — and without the instance's extra
    // arguments: a «skip every question» flag among them goes before any mode, and no opening of a key carries them. A person's reopen has no `judged`
    if (judged) {
      // …AND A STRICTER ONE A PERSON PICKED BY HAND FOR IT HOLDS (row B-4492, 主开发 r16957 (2)): the judging lies a wait back, in the resume line, and a pick may have come since. The stricter of the two, never a wider. A plan that stands beside the saved mode holds whoever's press it was (row B-4e07): every start is in it, and the answer names the mode it started in
      const caps = require('../backend-caps.js').capsOf(conv.backend); let mode = require('../mode-args.js').stricterOf(caps.modeOrder, judged.permission, !judged.here && require('../saved-mode.js').planOf(stateOf(us.sessionConfigs, key)) ? 'plan' : require('../stated-picks.js').byHandOf(stateOf(us.sessionConfigs, key)));
      // …and a sandbox or an approval a person picked by hand for it goes over EVERY mode (Codex, the one harness of that kind): it rides where it keeps within the mode judged
      // (r16227 (3)); a looser one would run in place of what was judged, so it is refused, never dropped
      if (judged.tools !== undefined) spec.data.tools = judged.tools || undefined;   // (row B-5418: the pick that was judged WITH the mode, for a team's member)
      const tp = judged.tools ? {} : require('../backend-caps.js').toolAllowlistArgs({ backend: conv.backend, pick: spec.data.tools });
      if (tp.kind === 'sandbox' && tp.dirty && !require('../codex-permission-table.js').codexPickWithin(mode, tp)) return { ok: false, code: 'permission_not_allowed', why: `its sandbox or its approvals were picked by hand (${[tp.sandbox, tp.approval].filter(Boolean).join(', ')}), and that may be looser than the permission mode ${mode || 'default'} it would come back in` };
      const less = judged.here ? null : await teamNarrows(key, { mode }); if (less) { laid = true; mode = less.mode; if (less.pick !== undefined) spec.data.tools = less.pick || undefined; }   // (row B-5418: …and the narrower one that its team set for it since, 主开发 r19963)
      if (judged.less) spec.data._modeLess = true; spec.data.permissionMode = mode || undefined; spec.data.extraArgs = undefined; startsIn = mode; if ((judged.here || less) && mode !== 'plan') spec.data._planJudged = true;
    }
    // A MEMBER OF A TEAM DOES NO MORE UNASKED THAN ITS LEAD MAY, ON THESE ROADS TOO (row B-5418; src/server/team-acts.js atStart): a wake, or a person's reply. In which mode it comes back is asked now,
    // over what its lead may do now; the one a person set for it by hand is the person's word and stands. Nothing of the instance's own settings rides. A run that the pool ended to start it
    // again goes on with what that run had (r16359): the same conversation, moments later; but for a narrower mode that its team set in those moments (主开发 r19963)
    let team = null;
    if (!judged && by === 'pool-restart') {
      const less = await teamNarrows(key, { mode: kept ? require('./resume-line.js').keptFacts({ meta: kept }).permission : null });
      if (less) { team = { ok: true, ...less }; if (team.mode !== 'plan') spec.data._planJudged = true; spec.data.permissionMode = team.mode; spec.data.extraArgs = undefined; if (team.pick !== undefined) spec.data.tools = team.pick || undefined; if (spec.data.restartOf) spec.data.restartOf.states = [...spec.data.restartOf.states, 'permission']; }
    }
    if (!judged && by !== 'pool-restart' && typeof teamStart === 'function') {
      const saved = stateOf(us.sessionConfigs, key), own = require('./conversation-ops.js').specTables().byBackend[conv.backend] || {};
      team = await teamStart(key, { cwd: spec.data.cwd || null, builtIn: own.permissionBuiltIn || null, builtInAlso: own.permissionBuiltInAlso || null, backend: conv.backend, hostId: spec.data.hostId || null, ranIn: kept ? require('./resume-line.js').keptFacts({ meta: kept }).permission : null, saved: require('../saved-mode.js').savedMode(saved) || null /* (row B-4e07: in the plan, while one stands beside that mode) */, ofTeam: !!kept && require('./resume-line.js').keptFacts({ meta: kept }).ofTeam, askedBy: (item && item.askedBy) || [] });
      if (team && !team.ok) { log(`[inbox-reopen] ${key}: not started, a member of a team (${team.code})`); return { ok: false, code: team.code, why: team.why, ...(team.code === 'set_by_person' ? { ofAsker: true } : {}), i18n: { key: TEAM_SAYS[team.code] || TEAM_SAYS.mode_not_known } }; }   // (`ofAsker`: refused for whoever wrote; a person's reply that has joined asks for itself)
      if (team) { if (team.less) spec.data._modeLess = true; if (!team.byHand && team.mode !== 'plan') spec.data._planJudged = true; spec.data.permissionMode = team.mode || undefined; spec.data.extraArgs = undefined; if (team.pick !== undefined) spec.data.tools = team.pick || undefined; if (spec.data.restartOf) spec.data.restartOf.states = [...spec.data.restartOf.states, 'permission']; }
    }
    { const no = typeof still === 'function' ? still({ hostId: spec.data.hostId || null }) : null; if (no) return { ...no, ofAsker: true }; }   // row B-8893: its asker's last word, with nothing left to wait for before the create (what was waited for above took seconds). It is told on which machine this start will be, by the conversation's own row: the record it judged by may name another (row B-7c5e). That asker's alone: whoever joined asks for itself (`reopen` below)
    const sock = headlessCreator(by, byKey || !!team, item && item.ranGone, typeof still !== 'function', (!!team && !(by === 'pool-restart' && spec.data.hostId)) || !!(judged && judged.here), byKey || endsNone, { ...(typeof leave === 'function' ? leave() : {}), ...(judged && judged.here !== true ? { ranIn: judged.ranIn, laid } : {}) });   // (…and a later restart of a team's member adds no arguments either: it goes on as a key's run)   // row B-7c5e: a person's reply has no such last word of its own, so the create has it: a conversation that may run still on another machine is not started beside that run, and the person reads why
    // THE SEAM (src/server/conversation-ops.js openConversation): with a socket it runs the ws create case itself,
    // byte-identical — a person's reopen, so no spend gate and no spec judging (those are an automation's)
    try { await open(spec.data, { kind: 'human', actBy: typeof by === 'string' ? by : null }, { ws: sock, attachedSessions: new Set() }); }
    catch (e) { const madeAt = sock.frames.find((f) => f && f.type === 'created' && f.sessionId); return { ok: false, why: 'the conversation did not start: ' + e.message, ...(madeAt ? { created: true, sessionId: madeAt.sessionId } : {}) }; }   // B-882d r7847 (a): a throw AFTER the create said «created» — a run may stand; the caller is told
    const made = sock.frames.find((f) => f && f.type === 'created' && f.sessionId);
    const err = sock.frames.find((f) => f && f.type === 'error');
    if (made) {
      const s = activeSessions.get(made.sessionId);
      if (s && s.clients && typeof s.clients.delete === 'function') s.clients.delete(sock); // nobody looks through this socket
      log(`[inbox-reopen] ${key}: reopened as ${made.sessionId} for ${by === 'pool-restart' ? 'the pool\'s restart' : 'a For-you reply'}`);   // its real asker (B-87fd r5961)
      return { ok: true, sessionId: made.sessionId, conversation: { ...spec.conversation, name: made.name || spec.conversation.name }, ...(startsIn ? { permission: startsIn } : {}) };   // (the mode it started in: the key's answer and its audit line name that one)
    }
    // a page resumed it a moment ago under another id: THAT session carries the reply
    if (err && err.code === 'resume-already-live' && err.existingId && activeSessions.has(err.existingId)) {
      return { ok: true, sessionId: err.existingId, already: true, conversation: spec.conversation };
    }
    const why = err ? String(err.unnamed || err.message || err.code || 'the create was refused') : 'the conversation did not start (no answer from the create)';
    if (err && (err.code === HELD_RUNS || err.code === HELD_LOST)) { log(`[inbox-reopen] ${key}: not resumed — it still runs${err.heldIn ? ` in a ${err.heldIn}` : ''} on its machine${err.code === HELD_LOST ? ', and no window can reach it' : ''}`); return { ok: false, code: err.code, why, i18n: err.i18n }; }   // B-fb3d (主开发 r16737): its code goes along, so that the asker says it in its own words
    log(`[inbox-reopen] ${key}: the resume failed — ${why.slice(0, 300)}`);
    // an automation's own start, or a wake's (`endsNone`, row B-de11). A person's goes on with that program, or ends it, and goes on where nobody could look: it meets none of these three
    if (err && err.code === require('../resume-line.js').STILL_RUNS) return { ok: false, code: err.code, why };
    if (err && (byKey || endsNone) && (err.look === true || err.code === MUTE)) return { ok: false, code: require('../resume-line.js').LOOK_UNREAD, look: true, why };   // …nobody could look: the sweep's look, or the look for a run of VibeSpace's own before it (`MUTE`)
    if (err && byKey && err.code === require('../resume-line.js').LOOK_UNREAD) return { ok: false, code: err.code, why };   // what is saved for it could not be read
    if (err && err.code === 'team_here_only') return { ok: false, code: err.code, why, i18n: { key: TEAM_SAYS.team_here_only } };   // (a member of a team that was last seen on another machine)
    return { ok: false, why, ...(err && require('../window-standing.js').WAITS_FOR_WINDOW.includes(err.code) ? { code: err.code, ...(err.inId ? { inId: err.inId } : {}) } : {}), ...(err && err.i18n && err.i18n.key ? { i18n: err.i18n } : {}) };   // B-a5a4 follow-up r2: a sentence with a name keeps its key + params
  }

  /** `accountId` (the manager design's piece 7): the account a DELIVERY's gate judged — the reopen spawns on exactly that one
   *  (never the pool's or the default's other pick: a limit on the paying account means wait, never a turn elsewhere). */
  function reopen(item, { by = null, accountId = null, judged = null, byKey = false, still = null, endsNone = false, leave = null } = {}) {   // `leave`: () => { mayFolder, asksEach }, what the key of whoever asks says of this start (src/server/automation-engine.js), read as it goes: it may have rested for hours
    const key = String((item && item.sessionKey) || '');
    // …and a delivery's start (`endsNone`) asks for itself after a refusal with no word to go by, a person's: that start may have met a program that nobody could judge, which refuses a person for good and leaves a wake owed (row B-de11). Not where a run may stand (`created`)
    // …and an asker that is no automation goes on with a program that still runs: where the start it met was refused beside one, it asks for itself (row B-8893: as it does where a delivery took its own start back: a person who opens the earlier conversation opens it)
    if (inflight.has(key) && byKey !== true) return inflight.get(key).then((r) => (r && (r.ofAsker || [require('../resume-line.js').STILL_RUNS, require('../resume-line.js').LOOK_UNREAD].includes(r.code) || (endsNone && !r.ok && !r.code && r.created !== true)) ? reopen(item, { by, accountId, judged, still, endsNone }) : r));
    // (only a caller with the mark comes this far: one that hands a judged mode WITHOUT it is answered in the line above, and would have to say `already` there)
    if (inflight.has(key)) return judged ? inflight.get(key).then((r) => (r && r.ofAsker ? reopen(item, { by, accountId, judged, byKey, still, leave }) : r && r.ok ? { ...r, already: true } : r)) : inflight.get(key);   // a key's resume that meets another's start did not start it: `already`, and no mode told
    const p = run(item || {}, by, accountId, judged, byKey === true, still, endsNone === true, leave).finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  }

  return { reopen, inflightCount: () => inflight.size };
}

module.exports = { create, headlessCreator, TEAM_SAYS };
