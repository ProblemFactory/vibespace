'use strict';
/**
 * PURE (imports src/conversation-spec.js's bound of a name alone) — THE STATED PICKS LIVE WITH THE CONVERSATION (主开发 r15027 / r15029 /
 * r15159, lane lg-providers; the owner 2026-12-22: «resume on the model I picked»).
 *
 * What a person (or an automation's open) STATED when a conversation was opened — its model, effort, permission mode and name — was
 * kept with the RUN (the session + its record) and ended with it: both resume roads (the page's resumeSession, the hub's
 * src/server/inbox-reopen.js) read the per-CONVERSATION settings of the user state, which only a page press wrote. A conversation
 * opened by the verb on a model, an effort and a name came back as «Session N», on no effort and the instance's permission.
 *
 * THE LAW
 *  ① ONE hub writer (src/server/conversation-ops.js settlePicks, at the session list's one notify point and as a held list is read), once a conversation, the
 *    moment it has its OWN id: only STATED picks, only into EMPTY fields. A default is never saved (an untouched form row, an instance
 *    setting, a blank name's folder): not stated ⇒ not saved ⇒ not commanded. A permission row a person SET to «Default» is stated: the
 *    harness's ask-first mode is saved for it (none declared ⇒ nothing can be: OpenCode, Antigravity).
 *  ② The model is saved AS PICKED: an alias stays the alias, its `[1m]` with it.
 *  ③ THE LAST HAND CHANGE WINS: a press before the id is what lands; after it the page's own save (the status bar, the gear) and the
 *    hub's (`handPick`: a permission at the CLI's confirmation; a `/model` a person typed, once the CLI's echo names it in that turn).
 *    One the store could not take (held unread, a failed write) stays owed and lands OVER the pick before (`lateChange`).
 *    What a run that ended still owed lands all the same, and so does what one owed that the hub finds dead at its own start (row B-89ee: conversation-ops noteOwed).
 *  ④ A fallback, a limit's step down, any switch by the hub or the CLI NEVER touches a saved pick: none of them passes here. The CLI
 *    leaving «plan» replaces a saved «plan» only after the person allowed that plan in this run — by the pick from before that plan where it
 *    goes back to the mode it was in then (none ⇒ none), else by the mode it goes on in.
 *  ⑤ A knob the harness reads back from the conversation's OWN record (`store.lastTurnModel` / `lastTurnEffort`: codex, OpenCode's model)
 *    is not saved here: that record already follows a change made inside the conversation, a typed one included.
 *  ⑥ A TERMINAL conversation saves its name and its account alone: a mode, a model or an effort changed inside it is not heard by the hub. But for ⑩.
 *  ⑦ A run from before this rule (its record names no picks) owes NOTHING (r15159): what it was born with may be a default, and a default
 *    is never saved. What is changed by hand from there on is saved as anywhere.
 *  ⑧ THEY ARE FOR THE CONVERSATION THE START BEGAN, AND FOR NO OTHER (`paysOf`, row B-4480): an older one that is brought back in the window gets none of them here.
 *  ⑨ THE ACCOUNT GOES WITH THE CONVERSATION (row B-8604; the owner 2026-12-23): one a person or an automation's open PICKED is saved as picked, where Session Properties keeps its own («Account on
 *    resume»: the same field, no other), and every resume runs on it. «Default» is no pick, nor is an account a form still shows from the one before it: nothing is saved, a resume finds its account as ever. Only the conversation
 *    the start began keeps it (⑧ «own»); where nothing can tell it is not kept: who pays is never moved to a conversation its start did not begin. A harness whose conversation lives in ONE account's
 *    own store (`store.accountBound`: Antigravity) keeps none: it comes back on the account that holds it.
 *  ⑩ WHAT A BRANCH TOOK FROM ITS SOURCE IS SAVED WITH THE BRANCH (row B-a545, src/fork-keeps.js): the narrower mode, a terminal's too, and what of the source's tools narrows (`tools`): else its next start would take the default again.
 *  ⑪ A MODE A PERSON PICKED BY HAND SAYS SO OF ITSELF (row B-4492, 主开发 r16952 / r16957): beside `permission` stands `permissionByHand`, THE MODE THAT WAS PICKED, no yes or no. It holds only while the two are equal
 *    (`byHandOf`), so a later save of another mode ends it whoever made it, and a record from before has none. What it does: src/mode-args.js. Who may write it: a press in the chat at the program's yes, from a socket
 *    proven a person's at its handshake (src/server/press-road.js); the session's own parameters, on a request with that same proof (`handsKept`, src/routes/persistence.js); the New Session form's row where the
 *    person changed it, by its socket's proof (src/ws-create.js). A branch has its source's. Never a default, a key's or an agent's mode, or one the program moved to by itself.
 *
 * session._picks (record: `picks`): {model?, effort?, permission?, permissionByHand?, tools?, account?, name?} = owed · …with {over: [knobs], leaving?, start?: [what of the start is still owed beside it]} = a later hand change
 * the store has not taken yet; an empty list: a start that brings an older one back, which owes nothing of its own · {saved: true} = landed, or a
 * run that owes none (a resume, a restart, a record from before this rule).
 */
const { boundName } = require('./conversation-spec.js');
const word = (v) => (typeof v === 'string' ? v.trim() : '');
const SAVED = Object.freeze({ saved: true });
const KNOBS = Object.freeze(['model', 'effort', 'permission']);
/** ⑪ the mark beside `mode`, where `hand` names that very mode → {permissionByHand} | {} · …and the mode a saved setting (or what is owed) says was picked by hand, '' = none */
const handMark = (mode, hand) => (word(mode) && word(hand) === word(mode) ? { permissionByHand: word(mode) } : {});
const byHandOf = (config) => handMark(config && config.permission, config && config.permissionByHand).permissionByHand || '';
/** the knobs a later hand change names (its mark is none: it goes with its mode) */
const knobsIn = (config) => Object.keys(config).filter((k) => k !== 'permissionByHand');

/** WHICH KNOBS THIS CREATE STATED (①) → {model, effort, permission, account, name: true | false}. `origins` = the create's own verdict of the model
 *  and the effort; `hint` = the sender's words (`spawnOriginHint`): `untouched` names the rows its form prefilled and nobody touched (`name`:
 *  the field was blank, the folder's name was sent), `permission: 'chosen'` a stated permission, `account: 'chosen'` an account picked for this conversation (a form shows the one of before: the start's, nobody's pick). A sender that names no untouched rows (a
 *  page from before this rule: its form said «chosen» for a prefill too) states a value only where it is not the instance's own default. */
function statedOf({ origins = {}, hint = {}, values = {}, defaults = {} } = {}) {
  const o = origins || {}, h = hint && typeof hint === 'object' ? hint : {}, left = Array.isArray(h.untouched) ? h.untouched : null;
  const one = (k) => o[k] === 'chosen' && (left ? !left.includes(k) : word(values[k]) !== word(defaults[k]));
  return { model: one('model'), effort: one('effort'), permission: h.permission === 'chosen', account: h.account === 'chosen', name: !(left && left.includes('name')) };
}

/** WHAT A CREATE OWES ITS CONVERSATION. `stated` = statedOf's answer; `reads` = the harness reads the knob back
 *  from the conversation itself (⑤); `askFirst` = the harness's ask-first mode, what a stated «Default» is saved as. The name is bounded as
 *  the rename verb bounds it; `branch` = what a fork takes from its source (⑩, src/server/fork-start.js: `keep` its mode, `hand` with its mark, `keeps` of its tools); `byHand` = the person changed the form's own row (⑪). → the owed picks (`{}`: nothing stated yet — a press before the id still joins them); a start that CONTINUES a
 *  conversation owes none, nor does one with a flag of the program's own that brings one back (`broughtBack`; `dropped` hears the kinds it stated, for the journal): what a person changes in that window by hand, before it shows its id, is owed as such (`over`). */
function birthPicks({ continues = false, broughtBack = false, dropped = null, branch = null, mode = 'chat', model = '', effort = '', permission = '', account = '', askFirst = '', name = '', nameGiven = false, stated = {}, reads = {}, byHand = false } = {}) {
  if (continues) return { ...SAVED };
  const st = stated || {}, r = reads || {}, out = {};
  if (mode === 'chat') {
    if (st.model === true && word(model) && !r.model) out.model = word(model);
    if (st.effort === true && word(effort) && !r.effort) out.effort = word(effort);
    const p = st.permission === true ? word(permission) || word(askFirst) : '';
    if (p) out.permission = p;
  } else if (branch && branch.keep && word(permission)) out.permission = word(permission);
  if (out.permission && (byHand || (branch && branch.hand))) Object.assign(out, handMark(out.permission, out.permission));
  if (branch && branch.keeps) out.tools = branch.keeps;
  if (st.account === true && word(account)) out.account = word(account);
  const n = nameGiven && st.name !== false ? boundName(name) : '';
  if (n) out.name = n;
  if (!broughtBack) return out;
  if (dropped && kindsOf(out).length) dropped(kindsOf(out));
  return { over: [] };
}

/** the kinds of pick somebody owes, never a value */
const kindsOf = (p) => [...KNOBS, 'account', 'tools', 'name'].filter((k) => (k === 'tools' ? !!(p && p.tools) : word(p && p[k])));
const owes = (s) => !!(s && s._picks && typeof s._picks === 'object' && s._picks.saved !== true);

/** A HAND CHANGE THE STORE COULD NOT TAKE (③), a rename too: owed as it was made — over the pick before, an empty one (it was taken away) as
 *  a removal; `leaving` = only where that is the saved one. */
function lateChange(config, { leaving = '' } = {}) { return { ...config, over: leaving ? [] : knobsIn(config), ...(leaving ? { leaving } : {}) }; }
/** …A NAME typed for what a TERMINAL shows, which owes its start's name, its account and what a fork took from its source (⑩): over the start's name, the others still owed beside it (`start`: they go by whose conversation this is; the name lands once that is answered, whoever began it) */
function lateName(s, name) { const { name: _was, over: _over, start: _start, ...rest } = asksWhose(s) ? s._picks : {}, start = knobsIn(rest); return start.length ? { ...rest, name, over: ['name'], start } : lateChange({ name }); }

/** A HAND CHANGE WHILE SOMETHING IS OWED (③): it takes the owed pick's place; «automatic» (empty) takes the pick away. `leaving` = the
 *  permission it replaces, and no other. → the owed picks as they stand now, or null (nothing is owed, or this change replaces none of it). */
function handChange(s, change = {}, { reads = {}, leaving = '' } = {}) {
  if (!owes(s)) return null;
  const p = s._picks, next = { ...p }, r = reads || {}, late = Array.isArray(p.over);
  if (leaving) {
    const to = word(change.permission), at = word(p.permission);
    if (to === leaving || s.mode !== 'chat' || (at ? at !== leaving : !late || p.over.includes('permission'))) return null;
    if (to || late) next.permission = to; else delete next.permission;   // (nothing was picked before the plan: nothing is owed)
    delete next.permissionByHand; Object.assign(next, handMark(to, change.permissionByHand));
    if (!at) next.leaving = leaving;
    return next;
  }
  const over = new Set(late ? p.over : []);
  for (const k of [...KNOBS, 'name']) {
    if (!(k in change) || r[k] || (k !== 'name' && s.mode !== 'chat')) continue;
    if (word(change[k]) || (late && k !== 'name')) { next[k] = word(change[k]); over.add(k); } else if (k !== 'name') delete next[k];   // («automatic»: at birth nothing is owed; over a saved pick it is owed as its removal)
    if (k === 'permission') { delete next.leaving; delete next.permissionByHand; Object.assign(next, handMark(next.permission, change.permissionByHand || byHandOf(p))); }   // (⑪: the same mode set again by nobody's hand takes no mark away, as over a saved one: picksInto)
  }
  return late ? { ...next, over: [...over] } : next;
}

/** WHOSE CONVERSATION THE WINDOW SHOWS DECIDES WHAT ITS START PAYS (⑧, row B-4480; `word` = src/claude-lock-capture.js begunWord). `own` takes all of it · `older`, one that was there before this
 *  window, takes nothing · `cannot`, where nothing can tell, takes the name alone: a name only labels; a mode, a model, an effort or an account changes how a conversation runs and who pays, and it may be an older one's ·
 *  `asking` and `none`: it waits. What a person changed BY HAND (`over`) is for the conversation the window shows, whoever began it. → 'all' | 'name' | 'nothing' | 'wait' */
const startsOf = (p) => (Array.isArray(p.over) ? (Array.isArray(p.start) ? p.start : []) : Object.keys(p));   // what is owed of the start itself
function paysOf(s, word) {
  const p = (s && s._picks) || {};
  if (!startsOf(p).length || word === 'own') return 'all';
  return word === 'older' && !Array.isArray(p.over) ? 'nothing' : word === 'older' || word === 'cannot' ? 'name' : 'wait';   // (beside a hand change of the name: that one)
}
/** …and is that worth asking: a pick of the start itself is owed */
const asksWhose = (s) => owes(s) && startsOf(s._picks).length > 0;

/** …AND WHAT OF A START'S PICKS THAT LETS GO, SAID (主开发 r16791): the kinds alone, for the journal's one line a window (`droppedLine`; `code`: older · brought-back · cannot-tell · ended · no-id, a terminal whose id the hub never read) */
const droppedOf = (s, pays) => (!asksWhose(s) || (pays !== 'nothing' && pays !== 'name') ? [] : kindsOf(s._picks).filter((k) => startsOf(s._picks).includes(k) && (k !== 'name' || pays === 'nothing')));
const droppedLine = (id, code, kinds) => `[picks] ${id}: what was stated for this window is not saved${code === 'no-id' ? ': it ended before the hub knew its conversation' : ' with the conversation it shows'} (${code}): ${kinds.join(', ')}`;
/** WHAT LANDS for a session that owes, its own id known → {config, name, over, leaving}, or null (none of it, or not now: `pays`, paysOf's answer). An effort the start (or a model change) dropped —
 *  the model takes none, or carries its own — is not one a resume should ask for again: the run's own word decides (`_effort`). */
function landingOf(s, pays) {
  if (!owes(s) || (pays !== 'all' && pays !== 'name')) return null;
  const p = s._picks, out = {}, over = Array.isArray(p.over) ? p.over : [], leaving = word(p.leaving);
  if (s.mode === 'chat' && pays === 'all') {
    if (word(p.model) || over.includes('model')) out.model = word(p.model);
    if (word(p.effort) ? word(s._effort) : over.includes('effort')) out.effort = word(p.effort);
    if (word(p.permission) || over.includes('permission') || leaving) out.permission = word(p.permission);
  } else if (pays === 'all' && word(p.permission) && startsOf(p).includes('permission')) out.permission = word(p.permission);   // (⑩: a terminal owes a mode only as a branch, and still does beside a name typed meanwhile: `start`)
  if (out.permission) Object.assign(out, handMark(out.permission, p.permissionByHand));
  if (pays === 'all' && p.tools) out.tools = p.tools;
  if (word(p.account) && pays === 'all') out.account = word(p.account);   // (⑨: a terminal's too)
  return { config: out, name: word(p.name), over, leaving };
}

/** a per-conversation map's value: under the state key, or (older entries) the bare conversation id */
function ofKey(map, key) {
  if (!map || typeof map !== 'object') return null;
  if (Object.hasOwn(map, key)) return map[key];
  const id = String(key).slice(String(key).indexOf(':') + 1);
  return id && Object.hasOwn(map, id) ? map[id] : null;
}
/** THE WRITE, PURE: what of `config` and `name` goes into the state. A field that already holds a value stands, except those `over`
 *  names (a later hand change; an empty one takes the field away); `leaving` = the saved permission this one REPLACES, and no other (a plan
 *  the person approved: the CLI left «plan»). → the two maps' changed copies, or null (nothing to write). */
function picksInto(state, key, { config = {}, name = '', over = [], leaving = '' } = {}) {
  const st = state && typeof state === 'object' ? state : {}, out = {};
  const have = ofKey(st.sessionConfigs, key) || {}, next = { ...have }, named = word(ofKey(st.customNames, key));
  let moved = false;
  for (const k of [...KNOBS, 'account']) {
    if (!config || !(k in config)) continue;
    const v = word(config[k]), was = word(have[k]), may = k === 'permission' && leaving ? was === leaving : !was || over.includes(k);
    if (!may) continue;
    // (⑪: the mark goes with the mode it names; the same mode saved again by somebody else takes no mark away, and one pressed by hand gets it)
    if (k === 'permission') { const by = handMark(v, config.permissionByHand).permissionByHand; if (by ? next.permissionByHand !== by : was !== v && 'permissionByHand' in next) { delete next.permissionByHand; if (by) next.permissionByHand = by; moved = true; } }
    if (was === v) continue;
    if (v) next[k] = v; else delete next[k];
    moved = true;
  }
  if (config && config.tools && !have.tools) { next.tools = config.tools; moved = true; }   // (⑩)
  if (moved) out.sessionConfigs = { ...(st.sessionConfigs || {}), [key]: next };
  if (word(name) && word(name) !== named && (!named || over.includes('name'))) out.customNames = { ...(st.customNames || {}), [key]: word(name) };
  return Object.keys(out).length ? out : null;
}

/** ⑪ AT A DOOR THAT TAKES THE WHOLE STATE, OR A PAGE'S CHANGES OF IT (src/routes/persistence.js): what of `next` may stand beside what is saved now. A mark is written by a person's page alone (`person`, the proof its
 *  socket has at a press), it stands only beside the mode it names, and it leaves only with that mode: a page from before the mark sends a conversation's settings back without it. → `next`, or a copy with those settings put right */
function handsKept(cur, next, person) {
  const was = (cur && cur.sessionConfigs) || {}, now = (next && next.sessionConfigs) || {}; let out = null;
  if (was === now || typeof now !== 'object') return next;
  for (const k of Object.keys(now)) {
    const c = now[k], had = was[k]; if (!c || typeof c !== 'object' || c === had || !(c.permissionByHand || (had && had.permissionByHand))) continue;
    const held = byHandOf(had), mode = word(c.permission), hand = (person && byHandOf(c)) || (held && held === mode ? held : '');
    if ((c.permissionByHand || '') === hand) continue;
    const { permissionByHand: _gone, ...rest } = c;
    (out ||= { ...now })[k] = hand ? { ...rest, permissionByHand: hand } : rest;
  }
  return out ? { ...next, sessionConfigs: out } : next;
}

/** `/model <one word>` as a person types it → {word, ends}, else null. `ends` = the turn ends that come before the one it runs in (typed
 *  while a turn ran, it waits for that turn's end); at its own turn's end, or at a press, the word is over: no later echo is its answer. */
function typedModelOf(text, { running = false } = {}) { const m = /^\/model[ \t]+(\S+)$/.exec(String(text == null ? '' : text).trim()); return m ? { word: m[1], ends: running ? 1 : 0 } : null; }
const typedAtTurnEnd = (typed) => (typed && typed.ends > 0 ? { ...typed, ends: typed.ends - 1 } : null);
/** the CLI's echo answers the word typed: it names it (its alias or its id) */
function echoNames(typed, echo) { const w = word(typed && typed.word); return !!(w && echo && (echo.alias === w || echo.id === w)); }

/** A RECORD THAT NAMES THE MODE A PERSON ASKED FOR (codex, an ACP wrapper: their answer carries no id of the ask) confirms that ask, once,
 *  within the bound a tracked ask has too (src/server/press-road.js pressMode, which notes both): an old one is over, a record that names it later is
 *  the wrapper's own word. Each press has its own note, in press order, and the agent works through them in that order: the oldest that asked
 *  for this mode is the one answered, and those before it are over (主开发 r15748). → its note, or null */
const MODE_ASK_MS = 120000;
const openPresses = (s, mode) => (s && s._pendingModeReqs && mode ? [...s._pendingModeReqs].filter(([, a]) => a && a.untracked === true) : []);
const pressFor = (notes, mode, now) => notes.find(([, a]) => a.mode === mode && now - Number(a.ts) <= MODE_ASK_MS);
function confirmsMode(s, mode, now = Date.now()) {
  const notes = openPresses(s, mode), hit = pressFor(notes, mode, now);
  if (!hit) return null;
  for (const [k] of notes) { s._pendingModeReqs.delete(k); if (k === hit[0]) break; }
  return hit[1];
}
/** the change a confirmed press saves (src/server/conversation-ops.js handPick): its mode, with the mark where a person's page pressed it (⑪) */
const pressedMode = (note) => ({ permission: note.mode, ...(note.person === true ? handMark(note.mode, note.mode) : {}) });
/** A REFUSAL THAT NAMES THE MODE (an ACP wrapper's notice, `modeRefused`) answers the oldest press of that mode and ends ITS NOTE ALONE: the wrapper
 *  refuses a mode its agent does not offer at once, while an older press still waits for the agent; that one's yes is still to come (lane lg-providers).
 *  → the note, whose `by` names the window that pressed; null when no press waits for it. */
function refusedPress(s, mode, now = Date.now()) {
  const hit = pressFor(openPresses(s, mode), mode, now);
  if (hit) s._pendingModeReqs.delete(hit[0]);
  return hit ? hit[1] : null;
}

/** SAID after a resume whose saved model the provider it runs on does not serve (src/ws-create.js pvModelHere): it started, and on what */
const NOT_SERVED = '{name}: {provider} does not serve {picked}, the model picked for this conversation — it started on {model}. The pick is kept.';
/** …and after a fork that starts on another account than its source, a login, which takes no provider's own row (src/ws-create.js `_pickLeft`): nothing of that pick is saved with the fork */
const LEFT_BY_FORK = '{name}: the account this fork starts on does not serve {picked}, the model picked for the conversation it comes from. It started on that account’s default model; the pick stays with that conversation.';
const LEFT_UNKNOWN = '{name}: {picked}, the model picked for the conversation this fork comes from, is no name Claude Code is known to take, and it may be a provider’s own. The fork started on its account’s default model; the pick stays with that conversation.';
/** …and of a Codex fork whose source ran on a provider, by an account that nobody had picked and that was removed (that provider, or a pool that held it): its model was picked, or is read back from the conversation */
const LEFT_GONE = '{name}: the account of the conversation it was forked from was removed, so the fork was started without asking for that conversation’s model, {picked}.';

module.exports = { ofKey, handMark, byHandOf, knobsIn, handsKept, pressedMode, statedOf, birthPicks, lateChange, lateName, handChange, paysOf, asksWhose, droppedOf, droppedLine, landingOf, picksInto, owes, typedModelOf, typedAtTurnEnd, echoNames, confirmsMode, refusedPress, MODE_ASK_MS, NOT_SERVED, LEFT_BY_FORK, LEFT_UNKNOWN, LEFT_GONE, SAVED };
