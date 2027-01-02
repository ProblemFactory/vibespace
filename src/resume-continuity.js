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

/** row B-853f (主开发 r19555): WHAT A CONVERSATION WITHOUT A WORD IS STARTED WITH ANEW, model and effort, where its resume turns out to be its start (src/spawn/line.js startsAnew). A resume without a pick names neither, for the program goes by its own record of the
 *  conversation; this one has no record, so its first message would run, and be billed, on whatever the program itself takes, and nobody would say so. Each is therefore what its window was OPENED with, by the note of its last run; where that does not say it, what a new
 *  conversation gets here now. A pick stands before both (`named`: the line has it already), and an alias stays one.
 *  `ran`: that note (runValuesOf), or null · `defaults`: the instance's · `takes(model)`: how the account that pays now is commanded with that word, or null: it has none of that name (a provider's own word, after a move)
 *  → { model, modelOrigin, effort, effortOrigin }, each only where the start has to name it */
function openedAgain({ named = {}, ran = null, defaults = {}, takes = (m) => m } = {}) {
  const out = {}, known = !!ran && ran.accountOnly !== true, inst = (k) => String(defaults[k] || '');
  if (!named.model) {
    const was = known && typeof ran.model === 'string' ? ran.model : inst('model'), own = was ? takes(was) : '', model = own || (own === null && was !== inst('model') && inst('model') ? takes(inst('model')) : '');
    if (model) Object.assign(out, { model, modelOrigin: own && was !== inst('model') ? 'conversation' : 'instance' });
  }
  if (!named.effort) {
    const was = known ? ran.effort || '' : inst('effort'); if (was) Object.assign(out, { effort: was, effortOrigin: (known && ran.effortOrigin) || (was === inst('effort') ? 'instance' : 'conversation') });
  }
  return out;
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
//   · A HUB RESTARTED IN BETWEEN HAS NO NOTE OF IT: what that run had is read off its KEPT RECORD (主开发 r16359: `keptRunValues`), the hub's own write, taken for THAT run
//     alone, its id and its start both
//   · WHO STARTED IT goes on too (r16359): a run that an automation key started carries none of the instance's extra arguments (no opening of a key does: a «skip every
//     question» flag among them goes before any mode), so whoever restarts it lays none; a person's run keeps them. Where its note does not say, the key's own list of
//     what it opened; where that cannot be read, none
//   · a value NOT KNOWN (no note and no record of that run; a record from before, or one it could not read) takes THE NARROWER ROAD:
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
const { isThirdPartyAccount } = require('./provider-ids.js');
const { ownIn } = require('./session-name.js');   // PURE: what a record says that its conversation is called by itself (row B-333c)
const { PLAN, savedMode } = require('./saved-mode.js');   // PURE (row B-4e07): the mode a conversation starts in, and the plan that stands beside it
const { startCarried } = require('./task-membership.js');   // PURE: what a start still owes its Task Groups goes on with a restart (row B-16eb)
const { endsHere } = require('./start-ticks.js');   // PURE: …and what was ticked for its window (row B-604a)
const RESTART_STATES = Object.freeze(['permission', 'effort', 'account']);
const NONE_SAVED = Object.freeze({ id: '', permission: '', effort: '', account: '' });

/** What is SAVED with a conversation, as the door that starts it reads it → {permission, effort, account} ('' = nothing), or null (not said). */
function savedPicksOf(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const word = (v) => (typeof v === 'string' ? v.trim().slice(0, 128) : '');
  return { permission: word(x.permission), effort: word(x.effort), account: word(x.account) };
}
/** …as a run BEGINS: noted for its own restarts, under the conversation it was read for (a clear inside the run makes another one, with
 *  nothing saved). A new conversation, or a fork, starts with nothing saved; null = the door did not say. `_savedAsked` (the create's own: conversation-ops savedAsked) = when its sender was heard, and until when
 *  the run knows what was said of each of the three (`at`, in the list's clock; `wall`: told by the machine's, for that list was held): not of one that the sender named otherwise than the list had it. A list without that clock says no time, and neither does a note from before */
function savedAtStart({ resume, resumeId, fork, keeperSid, savedPicks, _savedAsked } = {}) {
  if (keeperSid) return null;
  const a = _savedAsked, t = a ? { at: a.at, ...(a.wall ? { wall: true } : {}) } : {}, g = a && a.goes;
  if (!resume || !resumeId || fork) return { ...NONE_SAVED, ...t, ...(a ? { at: Object.fromEntries(RESTART_STATES.map((k) => [k, a.t])) } : {}) };
  const p = savedPicksOf(savedPicks);
  if (!p || !g) return p ? { id: String(resumeId), ...p, ...t, ...(a && a.yes ? { yes: a.yes } : {}) } : null;   // (`yes`, row B-4e07: a yes of the run that this restart goes on from, past a plan that stands in the list)
  const { permission: _now, ...at } = t.at || {};   // (`goes`, row B-4e07: a restart that goes on in a plan: what the ending run's note says of the mode, and until when it knew, is what this one's says)
  return { id: String(resumeId), ...p, permission: g.permission, ...t, at: { ...at, ...(g.at !== undefined ? { permission: g.at } : {}) }, ...(g.yes ? { yes: g.yes } : {}), ...(g.told ? { told: g.told } : {}) };
}
const timesOf = (note) => ({ ...(note.at ? { at: note.at } : {}), ...(note.wall ? { wall: true } : {}), ...(note.told ? { told: note.told } : {}), ...(note.yes ? { yes: note.yes } : {}) });

/** …and what THE HUB ITSELF saves off a running conversation (a stated pick landing at its own id, a mode the CLI confirmed —
 *  conversation-ops settlePicks / handPick) is the run's own word, no pick for the next start: the note takes it, so it is no change. `at` = {when each was said, as the list has it} (of one that is not in it the time stays). */
function savedByHub(note, id, config, at = {}) {
  if (!note || !id) return note || null;
  const next = note.id === String(id) ? { ...note } : { ...NONE_SAVED, ...timesOf(note), id: String(id) };
  for (const k of RESTART_STATES) if (config && typeof config[k] === 'string') { next[k] = config[k].trim().slice(0, 128); if (k in at) next.at = { ...next.at, [k]: at[k] }; if (k === 'permission') delete next.told; if (k === 'account') { delete next.since; delete next.off; } }   // ('' = a pick taken away)
  return next;
}

/** …and where the conversation goes on under another id with what was saved (row B-ea64: `from` → `to`, `config` = the settings it took): the note of this run goes on with it, so what
 *  stands under the new id is no change by a person either. WHO PAYS is noted as what was carried of it, or as nothing (主开发 r17298): the hub carries the account this run pays by, or one that waits for its next start (savedWaits), and with none
 *  carried the run goes on on its own. A note that is neither id's (a new conversation's, before anything was saved with it) says «nothing saved»: what stood there was saved while the run went on, and is
 *  the person's word for the next start. `to`: the note is the new one's already, and takes what the hub carried. */
function savedMoved(note, from, to, config = {}) {
  if (!note || !to) return note || null;
  if (note.id === String(to)) return savedByHub(note, to, config);
  const { since, off, ...own } = note;   // (an account picked since, or put off, did not come along then: the note says nothing of it either; where it did, savedWaits)
  return note.id === String(from) ? { ...own, id: String(to), account: (savedPicksOf(config) || NONE_SAVED).account } : { ...NONE_SAVED, ...timesOf(note), id: String(to) };
}

/** …AND WHERE THE ACCOUNT THAT CAME ALONG IS ONE THAT WAITS FOR ITS NEXT START (row B-4e07, 主开发 r17757; src/stated-picks.js waitsFor): the run does not pay by it, so the note that went along (`moved`, by savedMoved) says of the account what `note` said of it under `from`: what was saved as the run began, and that another one was
 *  picked since, or put off. So the next start lands on it, under the new id as under the earlier one */
function savedWaits(note, moved, from) {
  if (!moved) return moved; const waits = moved.account;
  return { ...moved, account: [String(from), moved.id].includes(note.id) ? note.account || '' : '', ...(note.off && note.off === waits ? { off: waits } : { since: true }) };
}

/** WHAT MODEL A RUN IS ON, by its session or its record: the one picked in it last, else the one it was started with → {model: '' = it was started with none and none was picked in it, pickedIn: the one picked in it, modelLeft: whose word the model was that its start asked for or left behind
 *  (src/stated-picks.js `noteOf`; rows B-a2bc, B-206b: src/server/fork-start.js staysBehind), servedBy: the third-party provider that a pool's run was held on}, each only where it is said */
const ranOnModel = (x) => { const at = (k) => (x[`_${k}`] !== undefined ? x[`_${k}`] : x[k]), left = at('modelLeft'), held = at('heldPoolMember'); return { ...(at('spawnModel') === undefined ? {} : { model: at('pickedModel') || at('spawnModel') || '' }), ...(at('pickedModel') ? { pickedIn: at('pickedModel') } : {}), ...(typeof left === 'string' && left ? { modelLeft: left } : {}), ...(isThirdPartyAccount(held) ? { servedBy: held } : {}) }; };

/** THE NAME THAT A PERSON GAVE A WINDOW goes with it (row B-8656, 主开发 r17938). While the window is nobody it stands in that fact, for the window shows its plain one → '' = none was given */
const nameGiven = (s) => { const v = s._nameExplicit === true ? s.name : (s._nobody || {}).name; return typeof v === 'string' ? v.trim() : ''; };

/** the tools that a run refuses though its conversation may use them (`here` beside its pick: src/older-in-place.js deniedHere) → a list, or null */
const deniedOf = (pick) => (pick && Array.isArray(pick.here) && pick.here.length ? pick.here.map(String) : null);
/** What a live session runs with, as the hub holds it now → the note, or null (no session; a record the hub could not read; a run whose values nobody has read, `_valuesNotKnown`: B-fb3d, B-a69b,
 *  of which neither who pays it, nor the mode it has named, nor that its start left arguments out is known: else the note says those alone). */
/** row B-853f: what is known of a conversation in which nobody has said a word → true · 'resume': its last start under its own id was refused, so the next one is its resume · false: a word was said, or not known. (A run that IS that resume bears 'resumed': the one after it asks again, as after any other) */
const unsaidOf = (v) => (v === 'resume' ? v : v === true || v === 'resumed');
function runValuesOf(s) {
  if (!s || typeof s !== 'object' || s._metaUnread) return null;
  const word = (v) => (typeof v === 'string' && v ? v : null);
  // B-fb3d: it went back into a program that ran already, and nobody has read what that one runs with: known of it is at most whose account it is (`accountOnly`), an
  // account's id or, by the word «own-login», that machine's own login: that one is SAID, for a blank is «not known»
  // …and `saysMode`, the mode that program has named of itself since: heard for one question alone, whether the instance's arguments lay a wider one over it (row B-4492, restartCarry `argsLeft`)
  // …and `argsLeft`, this hub's own word of that program: it was started from here without those of them that name a mode (a held terminal: src/server/dial-holds.js find; a chat's run: src/server/conversation-ops.js runPays)
  if (s._valuesNotKnown) { const on = word(s._accountId) || (s._valuesNotKnown === 'own-login' ? 'subscription' : null), says = word(s._permissionMode), left = s._argsLeftOut === true, unsaid = unsaidOf(s._unsaid); return on || says || left || unsaid ? { backend: word(s.backend) || 'claude', ids: [s.claudeSessionId, s.backendSessionId].filter((x) => word(x)), accountId: on, accountOnly: true, ...(says ? { saysMode: says } : {}), ...(left ? { argsLeft: true } : {}), ...(unsaid ? { unsaid } : {}) } : null; }
  const ticksHere = endsHere(s, s.claudeSessionId || s.backendSessionId);
  return {
    backend: word(s.backend) || 'claude', ids: [s.claudeSessionId, s.backendSessionId].filter((x) => word(x)),
    permission: word(s._permissionMode), effort: word(s._effort), effortOrigin: word(s._effortOrigin),
    accountId: word(s._accountId), billingHow: word(s._billingHow), name: nameGiven(s) || word(s.name), nameExplicit: s._nameExplicit === true || !!nameGiven(s),   // `billingHow`: how it billed (`paidBy` asks it); null = not said
    ...(s._permissionMode === PLAN && s._beforePlan && typeof s._beforePlan === 'object' ? { beforePlan: s._beforePlan } : {}),   // row B-4e07: what it was in before the plan it is in (src/server/conversation-ops.js planBegan)
    saved: s._savedAtStart && typeof s._savedAtStart === 'object' ? { ...NONE_SAVED, ...s._savedAtStart } : null,   // r15096: what was saved with the conversation as this run began; null = not known
    savedAtFallback: s._poolFallback && typeof s._poolFallback.savedModel === 'string' ? s._poolFallback.savedModel : null,   // r15186: the model saved with it as the pool moved it onto its fallback; null = not there, or not known
    byKey: typeof s._startedByKey === 'boolean' ? s._startedByKey : null,   // r16359: did an automation key start it; null = not known
    ...(s._argsLeftOut === true ? { argsLeft: true } : {}),   // row B-4492: it was started without the instance's arguments that name a mode
    ...(deniedOf(s._toolPick) ? { denied: deniedOf(s._toolPick) } : {}),   // row B-0848, step two: the tools this run refuses though its conversation may use them, for the window had them refused as it went on with it
    ...(word(s.form) ? { form: s.form } : {}),   // row B-1c52: which form of its mode it ran in
    ...ranOnModel(s),   // row B-a2bc
    opened: s._openedMode && typeof s._openedMode === 'object' ? s._openedMode : null,   // what its conversation was OPENED with (src/resume-line.js openedAs); null = not known
    ...(unsaidOf(s._unsaid) ? { unsaid: unsaidOf(s._unsaid) } : {}),   // row B-853f: nobody has said a word in its conversation
    ...(s._nameAsk && typeof s._nameAsk === 'object' ? { nameAsk: { tries: Number(s._nameAsk.tries) || 0, words: word(s._nameAsk.words) || '', ...(s._nameAsk.words || s._nameAsk.said === true ? { said: true } : {}) } } : {}),   // row B-333c: its program is still to be asked for a name
    owes: startCarried(s),   // row B-16eb: what its start still owes its Task Groups, or its conversation of what was ticked for it (row B-604a), with that start's own times; null = nothing
    ...(ticksHere ? { ticksHere } : {}),   // row B-604a: …and what was ticked for its window: a restart is that window, whichever number it has
  };
}

/** WHAT A CONVERSATION THAT IS LEFT BY ITS WINDOW COMES BACK ON (row B-0848): the two of these that a stopped row hands its Resume, the account it ran on and a name that was GIVEN to it →
 *  a row of the store's writer (src/stated-picks.js picksInto: empty fields alone) or null. A model, an effort or a mode changed inside a terminal is not heard by the hub: none is stated */
function leftPicksOf(s) {
  const v = runValuesOf(s), name = v && v.nameExplicit ? v.name || '' : '', config = v && v.accountId ? { account: v.accountId } : {};
  return name || config.account ? { config, name } : null;
}
/** …AS ITS KEPT RECORD SAYS IT (r16359), where the hub that noted it is gone: `meta` = what boot-restore keeps of an ended run, each value named as the live record names it (a
 *  dead socket's record is a copy of that one). `run` = {id, at}: the run a restart names, `at` its start where the one who asks knows it (else the one its id was given with)
 *  → { run: the note } | { run: null, why, argsLeft? }. Never another run's: a record of the same conversation that is not that run's says nothing here. Of one that nobody can match with the run (it names none, or its start cannot be told)
 *  one word is handed on: that the start it was made of left those of the instance's arguments out that name a mode (`argsLeft`, row B-4492, 主开发 r17192); a record without it says nothing of them */
function keptRunValues(meta, { id = '', at = 0 } = {}) {
  const no = (why) => ({ run: null, why, ...(meta && meta.argsLeftOut === true ? { argsLeft: true } : {}) });
  if (!meta || typeof meta !== 'object' || !id) return no('no record of it is kept');
  if (!meta.webuiSessionId) return no('its record does not say which run it is of');
  if (meta.webuiSessionId !== id) return { run: null, why: 'the record kept is another run\'s' };
  const made = Number(meta.createdAt) || 0, minted = Number((/^sess-\d+-(\d+)$/.exec(id) || [])[1]) || 0;
  if (at ? made !== at : !minted || made < minted) return no('the record kept has another start');
  if (meta.valuesNotKnown) { const run = runValuesOf({ backend: meta.backend, claudeSessionId: meta.claudeSessionId, backendSessionId: meta.backendSessionId, _accountId: meta.accountId, _valuesNotKnown: meta.valuesNotKnown, _argsLeftOut: meta.argsLeftOut, _unsaid: unsaidOf(meta.unsaid) }); return run ? { run } : no('it had gone back into a program that ran already, and nobody read what that one ran with'); }   // B-fb3d
  if (!('permissionMode' in meta)) return no('its record does not say what it ran with');   // (an older one, or of a run whose own record could not be read)
  const its = ownIn(meta), given = nameGiven({ name: its.name, _nameExplicit: its.explicit, _nobody: meta.nobody });   // (what it is called by itself: the person's own name is kept elsewhere, and may have been taken away since)
  return { run: runValuesOf({ backend: meta.backend, claudeSessionId: meta.claudeSessionId, backendSessionId: meta.backendSessionId, _permissionMode: meta.permissionMode, _effort: meta.effort, _effortOrigin: meta.effortOrigin,
    _accountId: meta.accountId, _billingHow: meta.billingHow, name: given || its.name, _nameExplicit: its.explicit || !!given, _savedAtStart: meta.savedAtStart, _beforePlan: meta.beforePlan, _poolFallback: typeof meta.savedAtFallback === 'string' ? { savedModel: meta.savedAtFallback } : meta.poolFallback, _startedByKey: meta.startedByKey, _argsLeftOut: meta.argsLeftOut, _toolPick: meta.toolPick, _openedMode: meta.openedMode, _spawnModel: meta.spawnModel, _pickedModel: meta.pickedModel, _modelLeft: meta.modelLeft, _heldPoolMember: meta.heldPoolMember,
    mode: meta.mode, form: meta.form, host: meta.host, createdAt: meta.createdAt, _birthBind: meta.startOwes, _ticked: meta.ticked, _ticksHere: meta.ticksHere, _nextWaits: meta.nextWaits === true, _begunNot: meta.begunNot, _begunId: meta.begunId, _openedThere: meta.openedThere, _letGoAt: meta.letGoAt, _unsaid: unsaidOf(meta.unsaid), _nameAsk: meta.nameAsk, _initialGroupId: meta.taskId, _initialGroupIds: meta.taskIds }) };
}
/** …and what a kept record holds for it (boot-restore keptMetaOfSession): nothing where the hub could not read the run's own record; of a run that went back
 *  into a running program, that word alone (B-fb3d), and that program's own of its arguments where this hub has it: with none, a restart after this hub's own would find nothing paid and take this hub's default */
function keptRunFacts(s) {
  if (s && s._valuesNotKnown && !s._metaUnread && unsaidOf(s._unsaid)) return { ...keptRunFacts({ ...s, _unsaid: false }), unsaid: unsaidOf(s._unsaid) };   // (row B-853f)
  if (s && s._valuesNotKnown && !s._metaUnread) return { valuesNotKnown: s._valuesNotKnown, ...(s._argsLeftOut === true ? { argsLeftOut: true } : {}) };
  const v = runValuesOf(s); if (!v) return {};
  return { permissionMode: v.permission, effort: v.effort, effortOrigin: v.effortOrigin, savedAtStart: v.saved, ...(v.form ? { form: v.form } : {}), ...(v.beforePlan ? { beforePlan: v.beforePlan } : {}), ...(v.savedAtFallback === null ? {} : { savedAtFallback: v.savedAtFallback }), ...(v.byKey === null ? {} : { startedByKey: v.byKey }), ...(v.argsLeft ? { argsLeftOut: true } : {}), ...(v.unsaid ? { unsaid: v.unsaid } : {}), ...(v.nameAsk ? { nameAsk: { tries: v.nameAsk.tries, ...(v.nameAsk.said ? { said: true } : {}) } } : {}), ...(v.billingHow === null ? {} : { billingHow: v.billingHow }), ...(v.owes ? { startOwes: v.owes.mark, begunNot: v.owes.begunNot, begunId: v.owes.begunId, ...(v.owes.ticked ? { ticked: v.owes.ticked } : {}) } : {}), ...(v.ticksHere ? { ticksHere: v.ticksHere } : {}) };
}

/** Has nobody read which permission mode such a window's run is in? Neither that run's own word (its init, a pick it confirmed) stands on the record nor a start's: the page
 *  then says «Not known», never a default's name (B-a69b, 主开发 r16880) */
const modeNotRead = (s) => !!(s && s._valuesNotKnown) && !s._permissionMode;

/** WHO PAYS FOR A RUN, from its own note (runValuesOf; its kept record's, keptRunValues), asked by a start that met it where it still stands (row B-8604, 主开发 r16968) → an account's id, a pool's
 *  its own; 'subscription' = that machine's own login, where the note says what the run was started with and names no account, or one that was just that login as the run began (`billingHow`
 *  «host-login», 主开发 r17014 / r17050): the program reads that machine's sign-in file and pays as whoever is signed in there now, so the login is known and whose it is is not; '' = not known: no note, one of a window that went
 *  into a program that ran already (`accountOnly`: the word of that window, not of the run), or the note of another conversation's run; nor by a note that names an account and does not
 *  say how it billed, so not that the program has that account's own sign-in */
const paidBy = (run, { backend, conversationId }) => (!(run && run.accountOnly !== true && run.backend === backend && run.ids.includes(conversationId)) ? ''
  : !run.accountId || run.billingHow === 'host-login' ? 'subscription' : run.billingHow ? run.accountId : '');

/**
 * The create a restart sends, with the ending run's values over its own.
 * @param {object} data   the create ({backend, resumeId, permissionMode, effort, accountId, sessionName, restartOf}): permissionMode /
 *                        effort / accountId / sessionName are the person's SAVED values or absent — a restart's door fills no default
 * @param {object|null} run  runValuesOf of the run `restartOf.run` names, or null (not known)
 *                        (`savedPicks` says them once more, as saved: what the compare below reads)
 * @param {{strictest?: string, accounts?: boolean, bound?: boolean, canStart?: (id, model) => boolean, serves?: (id, model) => boolean, keyOpened?: () => boolean|null, argsLeft?: boolean, noted?: string, listed?: string|null}} o  the harness's strictest mode that
 *                        still runs; whether it has accounts at all; whether this conversation lives in one account's own store (no saved
 *                        account decides there); whether an account can start one now (asked of a picked one alone, for a restart nobody pressed, with the model that start is held to: '' = none); whether an account can be commanded with a model; whether a key opened that run or its conversation, asked where the run's note does not say (null: that cannot be read); argsLeft: what a record that cannot be matched with the run says of its arguments (keptRunValues); noted: the account saved with the conversation where VibeSpace noted it there itself
 * @returns null (no restart) | {data: the fields to lay over the create, effortOrigin (the run's effort was laid, else null), nameExplicit,
 *                        from: {knob → 'stated'|'picked'|'run'|'stands-in'|'saved'|'strictest'|'none'}, byKey: a key's run goes on (null: not known), loginSaid: the account is this machine's own login, laid by this rule and stated by nobody, putOff: the picked account that could not start it, or '', off: the picked account that this start leaves for the next one, whatever the cause, or '' (row B-4e07), opened: what that run's conversation was opened with, null: not known, owes: what its start still owes its Task Groups, or null, takes: whose saved settings the conversation was to have from its first word on, or null (row B-ea64),
 *                        argsLeft (row B-4492, src/server/hand-mode.js; 主开发 r17192): the instance's arguments that name a mode give way at a restart ON A FACT ALONE. true = this hub's record says that the run was started without them, and the
 *                        restart goes on in that run's own mode (a pick made or taken away since then decides for itself, as at a Resume); a mode = the one that a program which nobody here can speak for has named of itself (while this hub ran:
 *                        its kept record does not say who named the mode in it): they stay out where they name a wider one. Absent = nothing says so, and they stand}
 */
function restartCarry(data, run, { strictest = '', accounts = false, bound = false, canStart = null, serves = null, keyOpened = null, argsLeft = false, noted: own = '', listed = null } = {}) {
  const ask = data && data.restartOf;
  if (!ask || typeof ask !== 'object' || typeof ask.run !== 'string' || !ask.run) return null;
  const states = new Set(Array.isArray(ask.states) ? ask.states.filter((k) => RESTART_STATES.includes(k)) : []);
  const met = run && run.accountOnly === true && run.backend === (data.backend || 'claude') && run.ids.includes(data.resumeId) ? run : null, paid = met ? met.accountId : ''; if (run && run.accountOnly) run = null;   // B-fb3d: a run of which this hub knows what paid it, or the mode it has named, and nothing else
  const r = run && run.backend === (data.backend || 'claude') && run.ids.includes(data.resumeId) ? run : null;
  const out = {}, from = {};
  let effortOrigin = null, nameExplicit = null;
  // r15096: is what is saved NOW another pick than what was saved as the run began? (not known then ⇒ a pick stated now is one — never the permission: r15131)
  // (`own`, row B-a2bc: the saved account is VibeSpace's own word, src/stated-picks.js ⑫: no pick, so none made since that run began either, and none to put off)
  const says = savedPicksOf(data.savedPicks), then = !r || !r.saved ? null : r.saved.id === data.resumeId ? r.saved : NONE_SAVED, unheard = !states.has('account') && !!says && !!then && typeof then.was === 'string' && says.account === then.was && listed === then.account && listed !== then.was, now = says && (unheard || (own && says.account === own)) ? { ...says, account: then ? then.account : '' } : says;
  // (`unheard`, row B-a2bc: the page still says what stood there before the hub itself saved, or took off, the account as this run began, `was`; what is saved there now, `listed`, is the run's own. Taken for no pick made since: a page hears of a save once it is on disk)
  // (`again`, row B-4e07: the note says that an account was picked since that run began, `since`, and the list, which reads now, has the very one it had then, while the run pays by another: picked again. A sender's word alone is none: it may be older than that pick)
  const pays = r ? r.accountId || 'subscription' : '', back = !!then && then.since === true && !!now && !!now.account && now.account === listed, again = back && now.account !== pays;   // (`pays`: whom that run pays by; no account = this machine's own login)
  const moved = (k) => !!r && !!now && (then ? now[k] !== then[k] : k !== 'permission' && !!now[k]);
  // (`back`: picked since, whoever that run pays by: a delivery's gate may have judged another one in between. `gone`: an act since that run began leaves the place empty: somebody let go of the account, whatever the note had there, which names none where that start put the pick off. `taken`: the account taken away had come along, where nothing was saved as that run began (`was`),
  //  and is not the one it was started on, also where it was picked by hand in between: the run never paid by it, and goes on by its own. `unread`: that word can be asked of nobody, for the list is held: put off)
  const gone = !!then && then.since === true && !!now && !now.account && listed === '', taken = !!then && !!now && !now.account && !!then.account && then.was === '' && then.account !== pays;
  const payer = (moved('account') || again || gone) && !taken, unread = !states.has('account') && !payer && accounts && !bound && listed === null && !!then && then.since === true && !!now && !!now.account && now.account !== pays;
  if (states.has('permission')) from.permission = 'stated';
  else if (r && !moved('permission')) { out.permissionMode = r.permission || undefined; from.permission = 'run'; }
  else if (data.permissionMode) from.permission = r ? 'picked' : 'saved';
  else { out.permissionMode = strictest || undefined; from.permission = 'strictest'; }
  if (states.has('effort')) from.effort = 'stated';
  else if (r && r.effort && !moved('effort')) { out.effort = r.effort; effortOrigin = r.effortOrigin || 'conversation'; from.effort = 'run'; }   // …with the origin it had there (none on its record ⇒ this conversation's own): set only here
  else from.effort = data.effort ? (moved('effort') ? 'picked' : 'saved') : 'none';   // none ⇒ the ladder reads the conversation's own, never the instance default
  const pools = ask.modelOf && typeof ask.modelOf === 'object' ? ask.modelOf : null;   // r15131: the door's model is that account's own choice
  // a run not known: the account saved with the conversation is the person's word there too, over the pool a restart nobody pressed names
  const picked = !!now && !!now.account && (r ? payer : ask.alone === true && accounts && !bound);
  // r15186: a move BACK names the model from before the fallback; one saved with the conversation SINCE it began (another than was saved then) is the newer act: it stands, where the account this lands on serves it
  const since = ask.modelKept === true && r && typeof r.savedAtFallback === 'string' && typeof ask.modelSaved === 'string' && ask.modelSaved.trim() !== r.savedAtFallback ? ask.modelSaved.trim() : '';
  const newest = (acct) => (since && typeof serves === 'function' && serves(acct, since) ? since : data.model);
  // the model a start there is HELD to (a locked one; the conversation's own on a move back): an account that does not serve it cannot start this
  const goes = !picked ? data.model : pools && pools.account !== now.account ? pools.saved : newest(now.account), held = (data.modelLock || ask.modelKept === true) && typeof goes === 'string' ? goes : '';
  const standsIn = ask.alone === true && accounts && !bound && picked && typeof canStart === 'function' && !canStart(now.account, held);   // r15131: nobody pressed, and the picked account cannot start
  // nobody pressed, and no account is named: this machine's own login, SAID (r16359: a delivery's gate judged that one). r16410: a mark says that it is this rule's word and no person's
  // (a look for a process that still runs there is not switched off by it), and a pick saved since the gate read is put off, not lost: the next restart lands on it
  const gated = states.has('account') && ask.alone === true && accounts && !bound, loginSaid = gated && !data.accountId;
  const passed = gated && !!now && !!now.account && (loginSaid || ((payer || back) && now.account !== data.accountId));   // (row B-4e07: so it is where that gate judged an account by its name; asked against that one, not against what the ended run paid by)
  const before = then && !again && !(passed && back) ? then.account : '';
  if (states.has('account')) { from.account = 'stated'; if (loginSaid) out.accountId = 'subscription'; if (passed) out.savedPicks = { ...now, account: before }; }
  else if (r && accounts && (bound || standsIn || !payer)) { out.accountId = pays; from.account = standsIn ? 'stands-in' : 'run'; }   // no account = this machine's own login, SAID (silence means the instance's default account)
  else if (accounts && picked && !standsIn) { out.accountId = now.account; from.account = r ? 'picked' : 'saved'; }   // …over the account a restart nobody pressed names (the pool's own)
  else if (paid && accounts && !data.accountId) { out.accountId = paid; from.account = 'run'; }   // B-fb3d: nobody named another
  else from.account = standsIn ? 'stands-in' : data.accountId ? 'saved' : 'none';
  if (unheard) out.savedPicks = now;   // (…and the new run's note hands `was` on: that page may not have heard by the next Restart either)
  if (unread) out.savedPicks = { ...now, account: '' };
  if (from.account === 'stands-in') out.savedPicks = { ...now, account: before };   // r15159: the pick was not applied, only put off: the new run notes what was saved BEFORE it, so the next restart after its login is signed in lands on it
  const lands = ('accountId' in out ? out.accountId : data.accountId) || '';
  if (pools && pools.account !== lands) { out.model = (typeof pools.saved === 'string' && pools.saved.trim()) || undefined; from.model = 'saved'; }
  else if (newest(lands) !== data.model) { out.model = since; from.model = 'picked'; }
  const renamed = !!r && ask.nameSaved === true && !!data.sessionName && data.sessionName !== r.name;   // r16359: a conversation that ended is renamed in the saved list alone: that is the newer word
  if (r && r.nameExplicit && r.name && !renamed) { out.sessionName = r.name; nameExplicit = true; from.name = 'run'; }
  else if (data.sessionName && !(r && r.name === data.sessionName)) from.name = 'saved';
  else if (r && r.name) { out.sessionName = r.name; nameExplicit = false; from.name = 'run'; }   // the hub's own «Session N» (a page's list row hands the same word back): carried, never made a given name
  else from.name = 'none';
  const noted = r && typeof r.byKey === 'boolean' ? r.byKey : null, asked = noted === null && typeof keyOpened === 'function' ? keyOpened() : null, byKey = noted !== null ? noted : typeof asked === 'boolean' ? asked : null;
  if (data.extraArgs && byKey !== false) { out.extraArgs = undefined; from.args = byKey ? 'key' : 'not-known'; }
  if (r && r.denied) { const t = data.tools && typeof data.tools === 'object' ? data.tools : {}, list = (v) => (Array.isArray(v) ? v.map(String) : []); out.tools = { ...t, allow: list(t.allow).filter((x) => !r.denied.includes(x)), deny: [...new Set([...list(t.deny), ...r.denied])] }; out._deniedHere = r.denied; from.tools = 'run'; }   // (never wider than the run it replaces: `denied`, above; its own saved pick is not touched: src/ws-create.js)
  const left = r ? r.argsLeft === true && from.permission === 'run' : (met && (met.saysMode || met.argsLeft)) || argsLeft === true;
  return { data: out, effortOrigin, nameExplicit, from, byKey, loginSaid, putOff: from.account === 'stands-in' ? now.account : '', off: from.account === 'stands-in' || passed || unread ? now.account : '', opened: r ? r.opened || null : null, owes: r ? r.owes || null : null, nameAsk: r ? r.nameAsk || null : null, takes: (then && then.takes) || null, stood: then && then.takes && then.stood ? { at: then.stood.at, saved: then.stood.saved } : null, unheard: unheard ? { was: then.was } : null, ...(left ? { argsLeft: left } : {}) };
}

/** A START OF A CONVERSATION NOBODY HAD SPOKEN TO YET (rows B-ea64, B-0848: its run's note names whose settings it was to take, `takes`): `saved` = what is saved with that one, laid under the create, for its own
 *  list is still empty and that is what every door reads. What the start states stands. A restart has the permission, the effort and the account of the run it names; any other one takes the saved ones over the
 *  instance's defaults, never the other way (a key's start, `keyed`, keeps the mode its limits judged), and goes to the account its last run was on (`paid`, '' = not known): silence means the instance's
 *  default one. `branch`: a branch of it takes its model and its effort, as the page names a source's own for one (its mode, its tools and who pays are said in src/server/fork-start.js). A pin is the window's own
 *  → the fields to lay over the create; a model or an effort laid is said as picked, as where the page names it */
const TAKEN_KEYS = Object.freeze(['model', 'outputStyle', 'fileCheckpoints', 'worktree', 'tools', 'autoResume', 'modelLock', 'lockModel', 'lockContext']);
function takenStart(data, saved, { restarts = false, branch = false, keyed = false, paid = '' } = {}) {
  const out = {}, c = saved && typeof saved === 'object' ? saved : {}, mode = savedMode(c), blank = (v) => v === undefined || v === null || v === '', hint = data.spawnOriginHint || {};
  for (const k of branch ? ['model'] : TAKEN_KEYS) if (blank(data[k]) && !blank(c[k])) out[k] = c[k];
  if (!restarts && !blank(c.effort) && blank(data.effort)) out.effort = c.effort;
  if (!restarts && !branch && !keyed && !blank(mode) && (blank(data.permissionMode) || (hint.permission !== 'chosen' && blank((data.savedPicks || {}).permission)))) out.permissionMode = mode;   // (one saved with this conversation itself is a person's word for it, whoever asks for the start)
  if (!restarts && !branch && paid && blank(data.accountId)) out.accountId = paid;
  const picked = ['model', 'effort'].filter((k) => k in out);
  if (picked.length) out.spawnOriginHint = { ...hint, ...Object.fromEntries(picked.map((k) => [k, 'chosen'])) };
  return out;
}

/** One line for the spawn log: which of the restart's values are the run's (the name itself is never said). `known` = where the run's values came from, where that is not this
 *  hub's own memory (r16359). */
function restartLine(backend, resumeId, carry, known = '') {
  const f = (carry && carry.from) || {}, d = (carry && carry.data) || {};
  return `[session] restart ${backend} ${String(resumeId || '').slice(0, 8)}: permission=${('permissionMode' in d ? d.permissionMode : '') || '∅'}(${f.permission}) effort=${d.effort || '∅'}(${f.effort}) account=(${f.account}) name=(${f.name})${f.model ? ` model=${d.model || '∅'}(${f.model})` : ''}${f.args ? ` extra-args=∅(${f.args === 'key' ? 'a key started it' : 'who started it is not known'})` : ''}${known ? `; the run it names: ${known}` : ''}`;   // r15159: the model is said where the pool's own was given back
}

/** SAID after such a stand-in (from.account «stands-in»): nobody pressed, so nobody was there to see where the conversation went (src/ws-create.js) */
const PUT_OFF = '{name}: {account}, the account picked for this conversation, cannot start it now — it was restarted where it ran before. The pick is kept: once that account can start it, the next restart goes there.';
const PUT_OFF_GONE = '{name}: the account picked for this conversation was removed — it was restarted where it ran before. Pick another account for it.';   // (row B-8604: …or was removed since)
/** SAID of a start whose conversation has no account saved and last ran on one that was removed since: it runs on the default account, named (row B-a2bc), or, with none or where that one is not used, on its machine's own login, this one's or a paired one's (src/ws-create.js) */
const RAN_GONE_ON = '{name}: the account this conversation last ran on was removed — it started on “{account}”. To use another one, pick it in its Session Properties.';
const RAN_GONE = '{name}: the account this conversation ran on was removed — it started on its machine’s own login. Pick another account for it.';
/** (row B-6631) a wake that starts nobody: the only account that is left to pay is the default, a key paid by use */
const WAITS_FOR_PAYER = '{name}: something waits for this conversation. The account it last ran on was removed, and your default, “{account}”, is paid by use, so it does not go there by itself. Resume it and pick what it runs on.';
const WAITS_PAYER_UNKNOWN = '{name}: something waits for this conversation. Which account it last ran on is not known here, and your default, “{account}”, is paid by use, so it does not go there by itself. Resume it and pick what it runs on.';
const WAITS_SIGNED_OUT = '{name}: something waits for this conversation. It last ran on this machine’s own sign-in, which is gone, and your default, “{account}”, is paid by use, so it does not go there by itself. Resume it and pick what it runs on.';

module.exports = { nameGiven, savedWaits, resumeSpawnPick, openedAgain, applyOriginHint, continuityLogLine, SPAWN_ORIGINS, runValuesOf, unsaidOf, ranOnModel, leftPicksOf, keptRunValues, keptRunFacts, modeNotRead, paidBy, restartCarry, takenStart, TAKEN_KEYS, restartLine, savedPicksOf, savedAtStart, savedByHub, savedMoved, PUT_OFF, PUT_OFF_GONE, RAN_GONE, RAN_GONE_ON, WAITS_FOR_PAYER, WAITS_PAYER_UNKNOWN, WAITS_SIGNED_OUT };
