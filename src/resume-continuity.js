'use strict';
// PURE resume-continuity ladder (B-6b6d, owner ruling 2026-09-07 on the known
// residue of 2.369.62 "THE EFFORT A TURN RAN AT").
//
// THE RULE: **a conversation's OWN value wins on resume / fork / restart; the
// instance default (`<prefix>.defaultModel` / `.defaultEffort`) is a NEW-session
// default.** An explicit per-session pick (the card ⚙, Session Properties, the
// New Session dialog's own pickers) still beats both.
//
// Why this exists as a module instead of two `||` chains at the spawn: before
// it, the CLIENT filled the instance default into every create — including
// resumes that carried no pick — so ws-create's continuity fallback
// (`lastCodexTurnEffort`, the whole point of B-21e4 item 4) could never fire,
// and a conversation the owner had set to `ultra` resumed at `xhigh`, with the
// wrapper then synthesizing a `turn_context` that stated the wrong value on
// every message of the session.
//
// TWO FACTS DECIDE, AND THEY ARE ASKED SEPARATELY:
//   `resume`     — is this create a continuation at all (a resumeId rides it:
//                  resume, fork, restart-in-place)?
//   `hasSource`  — can THIS harness recover the knob from the conversation
//                  itself? It is NOT declared twice: the caller derives it from
//                  the harness descriptor's `store.lastTurn<Knob>` hook, so a
//                  harness either ships the reader or it does not
//                  (src/harnesses/*.js). codex has both (its rollout writes a
//                  `turn_context` per turn); claude has the MODEL only (its
//                  transcript names the model that SERVED each assistant
//                  message, and nothing anywhere records the effort a claude
//                  turn ran at — the CLI never reports it back).
//
// THE ASYMMETRY THAT FALLS OUT OF `hasSource`, stated because it looks like an
// omission: on a knob with NO conversation source, a resume sends NOTHING
// rather than the instance default. Falling back there would mean "the instance
// default applies to every resume", which is the defect itself wearing a
// fallback's clothes. With a source that came up EMPTY (a thread resumed before
// its first turn) the instance default is honest — and the caller logs it.
//
// '' IS A STATED CHOICE, undefined IS SILENCE — AND THE DIFFERENCE ONLY
// SURVIVES ON A NEW SESSION (r2 review). The New Session dialog's first option
// IS `''` ("Auto (model default)" / "Default", src/lib/app.js) and it always
// sends a defined string, so collapsing `''` into "no pick" made an explicit
// Auto resolve to the instance default — the user picked "let the agent
// decide" and got `codex.defaultEffort`. On a NEW session `''` therefore wins
// as `{value:'', origin:'chosen'}`, and the client sends the resolved value
// VERBATIM there so the empty string survives the wire.
// On a CONTINUATION the distinction is not available and must not be faked: the
// create message carries `model: sessionModel || undefined` on that path, so an
// explicit Auto and an absent field are the same bytes by the time the server
// sees them — and the per-session config store has always written '' for "no
// override" (session-card.js). A pick of Auto on a resumed conversation
// therefore restores the conversation's own value; the only way to command
// "auto" for real is to change it inside the session.

/** The vocabulary BOTH tiers speak (the client labels these strings in
 *  src/lib/agent-meta.js; nothing else may invent one). */
// `task-group` (agent browser P1, design-agent-browser-v2 §3.2.5): the profile
// pin's third rung — a Task Group's default — is "the user did not state this
// for THIS session", the same claim as `instance` made more specific. Added
// here AND in the client mirror (agent-meta.spawnValueOrigin) in one commit;
// `resumeSpawnPick` itself never emits it (the pin resolves it before calling).
const SPAWN_ORIGINS = Object.freeze(['chosen', 'conversation', 'task-group', 'instance', 'harness']);

/**
 * Decide ONE spawn knob (model or effort) for ONE create.
 * @param {object} a
 * @param {string} [a.explicit]         the value the client sent for THIS session (undefined/null = silence;
 *                                      '' = a STATED "Auto (model default)", honoured on a NEW session only)
 * @param {string} [a.conversation]     the value read out of the conversation's own records ('' = none recorded)
 * @param {string} [a.instanceDefault]  `<prefix>.default<Knob>` ('' = the setting is unset)
 * @param {boolean} [a.resume]          this create continues an existing conversation (resume/fork/restart)
 * @param {boolean} [a.hasSource]       this harness can read the knob back off the conversation
 * @returns {{value: string, origin: 'chosen'|'conversation'|'instance'|'harness'}}
 *          `value` '' = send nothing (the agent's own config decides).
 */
function resumeSpawnPick({ explicit, conversation, instanceDefault, resume, hasSource } = {}) {
  const s = (v) => (v === undefined || v === null ? '' : String(v).trim());
  const e = s(explicit), c = s(conversation), d = s(instanceDefault);
  if (e) return { value: e, origin: 'chosen' };
  // A STATED empty ("Auto (model default)") is a choice, not silence — but only
  // where the wire can still tell the two apart, i.e. on a NEW session.
  const statedAuto = explicit !== undefined && explicit !== null && e === '';
  if (!resume && statedAuto) return { value: '', origin: 'chosen' };
  if (!resume) return d ? { value: d, origin: 'instance' } : { value: '', origin: 'harness' };
  if (c) return { value: c, origin: 'conversation' };
  // A resume on a knob this harness cannot read back: the instance default is
  // NOT a fallback here (see the asymmetry note above) — say nothing.
  if (!hasSource) return { value: '', origin: 'harness' };
  return d ? { value: d, origin: 'instance' } : { value: '', origin: 'harness' };
}

/**
 * THE WIRE CANNOT TELL A PICK FROM A CLIENT-RESOLVED DEFAULT — SO THE CLIENT
 * SAYS WHICH IT IS (B-6b6d round 3, adversarial verifier).
 *
 * On a NEW session the CLIENT runs the ladder first (`session-lifecycle.js`
 * needs the resolved value for its own status chip, and it owns two facts the
 * server does not: the legacy `session.defaultEffort` key, honoured only while
 * `<prefix>.defaultEffort` is UNMODIFIED, and `settings.isModified` itself).
 * It then sends the resolved value VERBATIM so a stated "Auto (model default)"
 * survives as `''`. Both are right — but they leave the server looking at a
 * bare string it can only read as an explicit pick, so `_modelOrigin` /
 * `_effortOrigin` were ALWAYS 'chosen' for a new session, 'instance' was
 * unreachable there, and Session Properties labelled `<prefix>.defaultModel`
 * "your choice for this session" on every create path that shows no picker at
 * all (openShellTerminal, the toolbar, setup-flows, manage-agents).
 *
 * The fix is not to guess: the client already computed the origin and threw it
 * away, so it now sends it as `spawnOriginHint` and this function reconciles.
 * It may only DOWNGRADE a 'chosen' to a fact the user did not state, never
 * upgrade or re-point anything — the value itself is untouched, and the only
 * party that could lie here is the same client that made the pick it would be
 * lying about. An absent/older client sends no hint and keeps master's answer.
 *
 * @param {string} origin  what the server's own ladder decided for this knob
 * @param {*} hint         the client's `spawnOriginHint.<knob>` (untrusted)
 */
function applyOriginHint(origin, hint) {
  // Only a 'chosen' can be a client-resolved default wearing a pick's clothes:
  // every other rung was decided by the SERVER from facts the client never had
  // (the conversation's own records, serverSetting) and no hint may touch it.
  if (origin !== 'chosen') return origin;
  // …and the hint is only believed when it says "the user did NOT state this".
  // 'chosen'/'conversation' would add nothing (the first agrees, the second is
  // a fact only the server can hold), so they are ignored rather than trusted.
  return (hint === 'instance' || hint === 'harness') ? hint : origin;
}

/** One line for the spawn log — a resume that quietly took the instance default
 *  because the conversation recorded nothing must be READABLE afterwards (the
 *  "no silent failures" rule applied to a decision rather than an error). */
function continuityLogLine(backend, resumeId, picks) {
  const bits = Object.entries(picks || {})
    .map(([knob, p]) => `${knob}=${p && p.value ? p.value : '∅'}(${(p && p.origin) || '?'})`)
    .join(' ');
  return `[session] resume continuity ${backend} ${String(resumeId || '').slice(0, 8)}: ${bits}`;
}

// ═══ A RESTART OF A RUNNING CONVERSATION CARRIES THE RUN's OWN VALUES (主开发 r15027, lane lg-providers) ═══
// Wherever the hub or a page ENDS a run to start the same conversation again (the pool's restart, a restart in place, the billing
// switch, a permission restart, the sign-in card's re-send, the respawn after an unexpected exit), the new run gets the permission,
// the effort, the account and the name THE ENDING RUN HAD. Before, the create took the conversation's saved config and, for the
// permission, the INSTANCE default: a run a person had put on «plan», under a wider instance default, came back wider.
//   · the door says WHICH run it ended (`restartOf: {run, states}`) — the hub alone knows what that run had (`runValuesOf`, read off
//     the live session as it ends: src/server/conversation-ops.js noteRun); a page's own list row is seconds old and names no permission
//   · `states` = what the press itself chose (a permission restart's mode, a billing switch's account): that stands
//   · a value NOT KNOWN (no note of that run: the hub restarted in between; a record it could not read) takes THE NARROWER ROAD:
//     the person's saved one, else the harness's strictest mode that still runs (its `spawn.strictestPermission`; none declared ⇒
//     nothing stated, the harness's own default) — never the instance's default
//   · a run started with NO permission stated is a known value: the next one states none either
//   · A SAVED PICK THAT CHANGED SINCE THE RUN BEGAN STANDS over the run's value (主开发 r15096), at every restart, a page's and the hub's:
//     the person set it for the next start, and this is that start. The run notes what was saved as it began (`savedAtStart`, in its
//     record), the door hands what is saved now (`savedPicks`): different ⇒ the saved one («picked»; one taken away ⇒ the road of a value
//     not known); equal ⇒ the run's, so a mode the CLI left by itself still carries. What was saved then is NOT KNOWN (a record from
//     before): the account and the effort ⇒ the saved one where one is stated; the PERMISSION ⇒ the run's own, never a saved one over it
//     (r15131: which of the two is newer is not known, and the run's is never wider than what ran). A harness that keeps a conversation
//     in ONE account's own store (`bound`) resumes on the account that holds it whatever is saved: there no account pick decides
//   · THE NEWEST ACT WINS (r15131): a door that ended the run BECAUSE its account could not serve (the sign-in card) and a move the person
//     pressed for THIS conversation (a pin, «Move now», the card's Allow) state the account; a restart nobody pressed says `alone`: a
//     picked account that cannot start (signed out, deleted) then gives way to the run's («stands-in») — it never ends the conversation
//   · A MODEL A POOL CHOSE FOR ITS OWN ACCOUNT TRAVELS WITH THAT ACCOUNT (`modelOf: {account, saved}`): landed on another one, the create
//     goes by what is saved (`saved`, '' = the ladder). A move BACK from the fallback provider names the conversation's own model, the one
//     from before the fallback: no `modelOf` but `modelKept`, with what is saved now (`modelSaved`). A MODEL PICKED SINCE THE FALLBACK BEGAN
//     STANDS OVER IT (r15186): saved another than the fallback's record says was saved then ⇒ the saved one, where the account serves it
//   · A PICK THAT WAS ONLY PUT OFF («stands-in») is not an applied one (r15159): the new run notes what was saved before it
// The model keeps its own ladder above (the door names it, the saved pick, the conversation's own).
const RESTART_STATES = Object.freeze(['permission', 'effort', 'account']);
const NONE_SAVED = Object.freeze({ id: '', permission: '', effort: '', account: '' });

/** What is SAVED with a conversation, as the door that starts it reads it → {permission, effort, account} ('' = nothing), or null (not said). */
function savedPicksOf(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const word = (v) => (typeof v === 'string' ? v.trim().slice(0, 128) : '');
  return { permission: word(x.permission), effort: word(x.effort), account: word(x.account) };
}
/** …as a run BEGINS: noted for its own restarts, under the conversation it was read for (a clear inside the run makes another one, with
 *  nothing saved). A new conversation, or a fork, starts with nothing saved; null = the door did not say. */
function savedAtStart({ resume, resumeId, fork, keeperSid, savedPicks } = {}) {
  if (keeperSid) return null;
  if (!resume || !resumeId || fork) return { ...NONE_SAVED };
  const p = savedPicksOf(savedPicks);
  return p ? { id: String(resumeId), ...p } : null;
}

/** …and what THE HUB ITSELF saves off a running conversation (a stated pick landing at its own id, a mode the CLI confirmed —
 *  conversation-ops settlePicks / handPick) is the run's own word, no pick for the next start: the note takes it, so it is no change. */
function savedByHub(note, id, config) {
  if (!note || !id) return note || null;
  const next = note.id === String(id) ? { ...note } : { ...NONE_SAVED, id: String(id) };
  for (const k of RESTART_STATES) if (config && typeof config[k] === 'string') next[k] = config[k].trim().slice(0, 128);   // ('' = a pick taken away)
  return next;
}

/** What a live session runs with, as the hub holds it now → the note, or null (no session; a record the hub could not read). */
function runValuesOf(s) {
  if (!s || typeof s !== 'object' || s._metaUnread) return null;
  const word = (v) => (typeof v === 'string' && v ? v : null);
  return {
    backend: word(s.backend) || 'claude', ids: [s.claudeSessionId, s.backendSessionId].filter((x) => word(x)),
    permission: word(s._permissionMode), effort: word(s._effort), effortOrigin: word(s._effortOrigin),
    accountId: word(s._accountId), name: word(s.name), nameExplicit: s._nameExplicit === true,
    saved: s._savedAtStart && typeof s._savedAtStart === 'object' ? { ...NONE_SAVED, ...s._savedAtStart } : null,   // r15096: what was saved with the conversation as this run began; null = not known
    savedAtFallback: s._poolFallback && typeof s._poolFallback.savedModel === 'string' ? s._poolFallback.savedModel : null,   // r15186: the model saved with it as the pool moved it onto its fallback; null = not there, or not known
  };
}

/**
 * The create a restart sends, with the ending run's values over its own.
 * @param {object} data   the create ({backend, resumeId, permissionMode, effort, accountId, sessionName, restartOf}): permissionMode /
 *                        effort / accountId / sessionName are the person's SAVED values or absent — a restart's door fills no default
 * @param {object|null} run  runValuesOf of the run `restartOf.run` names, or null (not known)
 *                        (`savedPicks` says them once more, as saved: what the compare below reads)
 * @param {{strictest?: string, accounts?: boolean, bound?: boolean, canStart?: (id, model) => boolean, serves?: (id, model) => boolean}} o  the harness's strictest mode that
 *                        still runs; whether it has accounts at all; whether this conversation lives in one account's own store (no saved
 *                        account decides there); whether an account can start one now (asked of a picked one alone, for a restart nobody pressed, with the model that start is held to: '' = none); whether an account can be commanded with a model
 * @returns null (no restart) | {data: the fields to lay over the create, effortOrigin (the run's effort was laid, else null), nameExplicit,
 *                        from: {knob → 'stated'|'picked'|'run'|'stands-in'|'saved'|'strictest'|'none'}, putOff: the picked account that could not start it, or ''}
 */
function restartCarry(data, run, { strictest = '', accounts = false, bound = false, canStart = null, serves = null } = {}) {
  const ask = data && data.restartOf;
  if (!ask || typeof ask !== 'object' || typeof ask.run !== 'string' || !ask.run) return null;
  const states = new Set(Array.isArray(ask.states) ? ask.states.filter((k) => RESTART_STATES.includes(k)) : []);
  const r = run && run.backend === (data.backend || 'claude') && run.ids.includes(data.resumeId) ? run : null;
  const out = {}, from = {};
  let effortOrigin = null, nameExplicit = null;
  // r15096: is what is saved NOW another pick than what was saved as the run began? (not known then ⇒ a pick stated now is one — never the permission: r15131)
  const now = savedPicksOf(data.savedPicks), then = !r || !r.saved ? null : r.saved.id === data.resumeId ? r.saved : NONE_SAVED;
  const moved = (k) => !!r && !!now && (then ? now[k] !== then[k] : k !== 'permission' && !!now[k]);
  if (states.has('permission')) from.permission = 'stated';
  else if (r && !moved('permission')) { out.permissionMode = r.permission || undefined; from.permission = 'run'; }
  else if (data.permissionMode) from.permission = r ? 'picked' : 'saved';
  else { out.permissionMode = strictest || undefined; from.permission = 'strictest'; }
  if (states.has('effort')) from.effort = 'stated';
  else if (r && r.effort && !moved('effort')) { out.effort = r.effort; effortOrigin = r.effortOrigin || 'conversation'; from.effort = 'run'; }   // …with the origin it had there (none on its record ⇒ this conversation's own): set only here
  else from.effort = data.effort ? (moved('effort') ? 'picked' : 'saved') : 'none';   // none ⇒ the ladder reads the conversation's own, never the instance default
  const pools = ask.modelOf && typeof ask.modelOf === 'object' ? ask.modelOf : null;   // r15131: the door's model is that account's own choice
  // a run not known: the account saved with the conversation is the person's word there too, over the pool a restart nobody pressed names
  const picked = !!now && !!now.account && (r ? moved('account') : ask.alone === true && accounts && !bound);
  // r15186: a move BACK names the model from before the fallback; one saved with the conversation SINCE it began (another than was saved then) is the newer act: it stands, where the account this lands on serves it
  const since = ask.modelKept === true && r && typeof r.savedAtFallback === 'string' && typeof ask.modelSaved === 'string' && ask.modelSaved.trim() !== r.savedAtFallback ? ask.modelSaved.trim() : '';
  const newest = (acct) => (since && typeof serves === 'function' && serves(acct, since) ? since : data.model);
  // the model a start there is HELD to (a locked one; the conversation's own on a move back): an account that does not serve it cannot start this
  const goes = !picked ? data.model : pools && pools.account !== now.account ? pools.saved : newest(now.account), held = (data.modelLock || ask.modelKept === true) && typeof goes === 'string' ? goes : '';
  const standsIn = ask.alone === true && accounts && !bound && picked && typeof canStart === 'function' && !canStart(now.account, held);   // r15131: nobody pressed, and the picked account cannot start
  if (states.has('account')) from.account = 'stated';
  else if (r && accounts && (bound || standsIn || !moved('account'))) { out.accountId = r.accountId || 'subscription'; from.account = standsIn ? 'stands-in' : 'run'; }   // no account = this machine's own login, SAID (silence means the instance's default account)
  else if (accounts && picked && !standsIn) { out.accountId = now.account; from.account = r ? 'picked' : 'saved'; }   // …over the account a restart nobody pressed names (the pool's own)
  else from.account = standsIn ? 'stands-in' : data.accountId ? 'saved' : 'none';
  if (from.account === 'stands-in') out.savedPicks = { ...now, account: then ? then.account : '' };   // r15159: the pick was not applied, only put off: the new run notes what was saved BEFORE it, so the next restart after its login is signed in lands on it
  const lands = ('accountId' in out ? out.accountId : data.accountId) || '';
  if (pools && pools.account !== lands) { out.model = (typeof pools.saved === 'string' && pools.saved.trim()) || undefined; from.model = 'saved'; }
  else if (newest(lands) !== data.model) { out.model = since; from.model = 'picked'; }
  if (r && r.nameExplicit && r.name) { out.sessionName = r.name; nameExplicit = true; from.name = 'run'; }
  else if (data.sessionName && !(r && r.name === data.sessionName)) from.name = 'saved';
  else if (r && r.name) { out.sessionName = r.name; nameExplicit = false; from.name = 'run'; }   // the hub's own «Session N» (a page's list row hands the same word back): carried, never made a given name
  else from.name = 'none';
  return { data: out, effortOrigin, nameExplicit, from, putOff: from.account === 'stands-in' ? now.account : '' };
}

/** One line for the spawn log: which of the restart's values are the run's (the name itself is never said). */
function restartLine(backend, resumeId, carry) {
  const f = (carry && carry.from) || {}, d = (carry && carry.data) || {};
  return `[session] restart ${backend} ${String(resumeId || '').slice(0, 8)}: permission=${('permissionMode' in d ? d.permissionMode : '') || '∅'}(${f.permission}) effort=${d.effort || '∅'}(${f.effort}) account=(${f.account}) name=(${f.name})${f.model ? ` model=${d.model || '∅'}(${f.model})` : ''}`;   // r15159: the model is said where the pool's own was given back
}

/** SAID after such a stand-in (from.account «stands-in»): nobody pressed, so nobody was there to see where the conversation went (src/ws-create.js) */
const PUT_OFF = '{name}: {account}, the account picked for this conversation, cannot start it now — it was restarted where it ran before. The pick is kept: once that account can start it, the next restart goes there.';

module.exports = { resumeSpawnPick, applyOriginHint, continuityLogLine, SPAWN_ORIGINS, runValuesOf, restartCarry, restartLine, savedPicksOf, savedAtStart, savedByHub, PUT_OFF };
