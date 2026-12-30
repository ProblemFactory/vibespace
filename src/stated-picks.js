'use strict';
/**
 * PURE (imports src/conversation-spec.js's bound of a name and src/saved-mode.js alone) — THE STATED PICKS LIVE WITH THE CONVERSATION (主开发 r15027 / r15029 /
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
 *    leaving «plan» is a word about what is saved only after the person allowed that plan in this run (⑭).
 *  ⑤ A knob the harness reads back from the conversation's OWN record (`store.lastTurnModel` / `lastTurnEffort`: codex, OpenCode's model)
 *    is not saved here: that record already follows a change made inside the conversation, a typed one included.
 *  ⑥ A TERMINAL conversation saves its name and its account alone: a mode, a model or an effort changed inside it is not heard by the hub. But for ⑩.
 *  ⑦ A run from before this rule (its record names no picks) owes NOTHING (r15159): what it was born with may be a default, and a default
 *    is never saved. What is changed by hand from there on is saved as anywhere.
 *  ⑧ THEY ARE FOR THE CONVERSATION THE START BEGAN, AND FOR NO OTHER (`paysOf`, row B-4480): an older one that is brought back in the window gets none of them here. But for ONE, a name a person typed beside
 *    the resume flag in the extra arguments: they named the conversation and the name in one form, so it is that one's where it has none, once the run is proven to have it (`nameAlong`, 主开发 r17800).
 *  ⑨ THE ACCOUNT GOES WITH THE CONVERSATION (row B-8604; the owner 2026-12-23): one a person or an automation's open PICKED is saved as picked, where Session Properties keeps its own («Account on
 *    resume»: the same field, no other), and every resume runs on it. «Default» is no pick, nor is an account a form still shows from the one before it: nothing is saved, a resume finds its account as ever. Only the conversation
 *    the start began keeps it (⑧ «own»); where nothing can tell it is not kept: who pays is never moved to a conversation its start did not begin. A harness whose conversation lives in ONE account's
 *    own store (`store.accountBound`: Antigravity) keeps none: it comes back on the account that holds it.
 *  ⑩ WHAT A BRANCH TOOK FROM ITS SOURCE IS SAVED WITH THE BRANCH (row B-a545, src/fork-keeps.js): the narrower mode, a terminal's too, and what of the source's tools narrows (`tools`): else its next start would take the default again.
 *  ⑪ A MODE A PERSON PICKED BY HAND SAYS SO OF ITSELF (row B-4492, 主开发 r16952 / r16957): beside `permission` stands `permissionByHand`, THE MODE THAT WAS PICKED, no yes or no. It holds only while the two are equal
 *    (`markOf`; of the mode it starts in: `byHandOf`), so a later save of another mode ends it whoever made it, and a record from before has none. What it does: src/mode-args.js. Who may write it: a press in the chat at the program's yes, from a socket
 *    proven a person's at its handshake (src/server/press-road.js); the session's own parameters, on a request with that same proof (`handsKept`, src/routes/persistence.js); the New Session form's row where the
 *    person changed it, by its socket's proof (src/ws-create.js). A branch has its source's. Never a default, a key's or an agent's mode, or one the program moved to by itself.
 *  ⑫ AN ACCOUNT VIBESPACE ITSELF NOTED IS NO PICK (row B-a2bc, 主开发 r17541). A conversation that its terminal's program left is saved with the account it ran on, or nothing would say who pays for it (row B-0848:
 *    conversation-ops savePicksLeft). Beside `account` stands `accountRan`, THAT VERY ACCOUNT: true only while the two are equal, as the mark of ⑪. Removed since, it gives way to the default as the one of a kept record
 *    does; an account a person picked is refused by its name (`pickedAccountOf`, `ranAccountOf`: every reader of who pays asks one of the two). It goes along where the account goes, any other account saved ends it, and no page writes one (`handsKept`).
 *    Its newer word goes over its older one, never over a pick. The account a person names for a start, in the Resume bar or the billing switcher, is saved by the hub, as their pick, once that start runs on it (conversation-ops keepAccount): their page may never hear that it stands.
 *
 *  ⑬ A MODEL PICKED ON A PROVIDER'S ACCOUNT SAYS SO ONCE THE CONVERSATION IS MOVED TO ANOTHER ACCOUNT (row B-206b, 主开发 r17638). The pick stands, so that moving back brings it back; beside `model` stands `modelThere`, THAT VERY MODEL AND THE
 *    PROVIDER IT IS OF (`wordNote`: «the account's id|the model»), for a provider can be removed later: true only while it names the model beside it, as the marks of ⑪ and ⑫. The hub writes it, at its one write of the list (`placesKept`), where the account changes under a model that the provider it had till then serves: at that moment both are known, and
 *    no run of the conversation need ever have used it. Who reads it: src/server/fork-start.js staysBehind. Another model saved ends it.
 *  ⑭ «PLAN» STANDS BESIDE THE SAVED MODE, NEVER IN ITS PLACE (row B-4e07, 主开发 r17747; the rule and its two fields, `plan` and `yes`: src/saved-mode.js). One pressed in a window, or that the window was started in, is laid there; the yes that ends it takes it away, and
 *    where it goes on in another mode that one is saved, but never over a stricter one that somebody picked since. What of this the list has not taken yet is owed in its own order (`modes`: the acts since the last mode that was named).
 *
 * session._picks (record: `picks`): {model?, effort?, permission?, permissionByHand?, modes?, tools?, account?, name?} = owed · …with {over: [knobs], at?, ran?, start?: [what of the start is still owed beside it]} = a later hand change
 * the store has not taken yet; an empty list: a start that brings an older one back, which owes nothing of its own · {saved: true} = landed, or a
 * run that owes none (a resume, a restart, a record from before this rule).
 */
const { boundName } = require('./conversation-spec.js');
const { offeredAfter } = require('./start-ticks.js');   // PURE (row B-604a): what a person ticked for a conversation and was not given by itself, offered with it
const { PLAN, LAYER, MODE_FIELDS, handMark, markOf, planOf, byHandOf, savedMode, withLayer, withAct } = require('./saved-mode.js');
const word = (v) => (typeof v === 'string' ? v.trim() : '');
const SAVED = Object.freeze({ saved: true });
const KNOBS = Object.freeze(['model', 'effort', 'permission']);
/** ⑫ the mark beside `account`, where `ran` names that very account → {accountRan} | {} · the account a saved setting names that VibeSpace noted there itself, '' = none · and the one a person picked, '' = none */
const ranMark = (account, ran) => (word(account) && word(ran) === word(account) ? { accountRan: word(account) } : {});
const ranAccountOf = (config) => ranMark(config && config.account, config && config.accountRan).accountRan || '';
const pickedAccountOf = (config) => (ranAccountOf(config) ? '' : word(config && config.account));
/** ⑬ WHOSE A MODEL'S WORD IS, in one string (the mark's, and the note a run's record keeps: src/server/fork-start.js staysBehind): «the account's id|the model» · read → {by, model}, `by` '' = it names none (a record of 2.369.459: that one's account was removed) · the
 *  saved model that was picked on a provider's account the conversation has been moved away from → the same, or null */
const wordNote = (by, model) => (word(by) ? `${word(by)}|${word(model)}` : word(model));
const noteOf = (v) => { const s = word(v), i = s.indexOf('|'); return { by: i > 0 ? s.slice(0, i) : '', model: s.slice(i + 1) }; };
const thereModelOf = (config) => { const n = noteOf(config && config.modelThere); return n.by && n.model && n.model === word(config.model) ? n : null; };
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

/** WHAT A START GAVE THAT ITS WINDOW'S NEXT CONVERSATION IS OWED TOO (row B-0848): a terminal's name as stated, kept beside what is owed (`_startGave`, the record's `startGave`), because that is gone once it has landed; not its account, which was picked for the first one (row B-8604). `raw` = the birth's picks, or a record's own → { name } or null */
function startGaveOf(raw) { const p = raw && typeof raw === 'object' && raw.saved !== true && !Array.isArray(raw.over) ? raw : {}; return word(p.name) ? { name: boundName(p.name) } : null; }

/** the kinds of pick somebody owes, never a value */
const kindsOf = (p) => [...KNOBS, 'account', 'tools', 'name'].filter((k) => (k === 'tools' ? !!(p && p.tools) : word(p && p[k]) || (k === 'permission' && !!(p && p.modes))));
/** ⑭ what is owed, AS THIS HUB SAYS IT. A record from before it says of a plan otherwise: a «plan» that was pressed is one that stands beside the mode; one that was allowed by then goes back to a mode by the memory of a hub that is gone, and says nothing here: what stands in the list stands, the strict side */
function owedNow(p) {
  if (!p || typeof p !== 'object' || !(p.leaving || p.undone || p.under || p.allowed || (Array.isArray(p.over) && p.over.includes('permission') && word(p.permission) === PLAN))) return p;   // (beside a press of another field a «plan» is the start's own, and lands as one)
  const { permission, permissionByHand, leaving, undone, under: _under, allowed: _allowed, ...rest } = p, { permission: when, ...at } = p.at || {}, over = (p.over || []).filter((k) => k !== 'permission');
  return { ...rest, over, ...(p.at ? { at } : {}), ...(leaving || undone ? {} : { modes: withAct(p.modes, { plan: true, at: when || 0, wall: true, ...(markOf(p) ? { hand: true } : {}) }) }) };
}
const owes = (s) => !!(s && s._picks && typeof s._picks === 'object' && s._picks.saved !== true);
/** …and the mode in it that a person picked by hand: of a conversation with no id yet, or that the list has not taken (row B-5418), '' = none */
const handOwed = (s) => { const p = owes(s) ? owedNow(s._picks) : null, plan = p && Array.isArray(p.modes) ? p.modes.find((a) => a && a.plan) : null; return !p ? '' : plan ? (plan.hand ? PLAN : '') : markOf(p); };

/** A HAND CHANGE THE STORE COULD NOT TAKE (③), a rename too: owed as it was made — over the pick before, an empty one (it was taken away) as
 *  a removal; `at` = when it was made, kept a field till it lands (a word of a page made since is the later one). `ran` = the conversation that ran then, where the window holds another one
 *  (row B-560b): the same change is owed to that one too, by itself (`ran`: [its id] → what it is owed), whether the window still runs it when the list takes it, has gone on once more or has ended. */
function lateChange(config, { at = 0, ran = '' } = {}) {
  if (ran) { const owed = lateChange(config, { at }); return { ...owed, ran: { [ran]: owed } }; }
  return { ...config, over: knobsIn(config), ...(at ? { at: Object.fromEntries(knobsIn(config).map((k) => [k, at])) } : {}) };
}
/** ⑭ …AND A «plan» THAT WAS PRESSED, OR ALLOWED (`act`: src/saved-mode.js modeAct), behind what is owed already, `picks` (null: nothing is), in the order they were made; `ran`: as there → the owed picks */
function modeOwed(picks, act, { ran = '' } = {}) {
  const p = (picks && picks.saved !== true && owedNow(picks)) || { over: [] }, next = { ...p, modes: withAct(p.modes, act) };
  return ran && Array.isArray(p.over) ? { ...next, ran: { ...p.ran, [ran]: modeOwed((p.ran || {})[ran], act) } } : next;
}
/** what a hand change says of the settings the store keeps, but for those a program reads at its start itself (`reads`); an empty one was taken away (⑪: a mode picked by hand says so) */
function handConfig(change = {}, reads = {}) { const config = {}; for (const k of KNOBS) if (k in change && !(reads || {})[k]) config[k] = word(String(change[k] || '')); return Object.assign(config, handMark(config.permission, change.permissionByHand)); }
/** …A NAME typed for what a TERMINAL shows, which owes its start's name, its account and what a fork took from its source (⑩): over the start's name, the others still owed beside it (`start`: they go by whose conversation this is; the name lands once that is answered, whoever began it) */
function lateName(s, name) { const { name: _was, over: _over, start: _start, ...rest } = asksWhose(s) ? s._picks : {}, start = knobsIn(rest); return start.length ? { ...rest, name, over: ['name'], start } : lateChange({ name }); }

/** …A NAME typed at the start of an OLDER conversation, beside the flag that brings it back (⑧; conversation-ops `typedRun`): owed beside what a hand change still owes there, into an empty field alone (`over` does not name it). A name given by hand since stands in its place → what is owed now */
function nameAlong(s, name) { const p = owes(s) ? s._picks : { over: [] }; return !Array.isArray(p.over) || word(p.name) || p.over.includes('name') || !boundName(name) ? p : { ...p, name: boundName(name) }; }

/** WHAT WAS PRESSED BY HAND IN A CHAT, of all that it owes → those picks, or null: nothing was. In one that was cleared and whose next conversation is not its own yet, that is a word to the next one (row B-8656; src/server/conversation-ops.js waitsYet) */
function pressedOf(s) { const p = owes(s) && s.mode === 'chat' ? owedNow(s._picks) : null; return p && Array.isArray(p.over) && (p.over.length || (p.modes || []).length) ? p : null; }

/** A HAND CHANGE WHILE SOMETHING IS OWED (③): it takes the owed pick's place; «automatic» (empty) takes the pick away, and a mode what was owed of a plan before it (⑭). → the owed picks as they stand now, or null (nothing is owed). */
function handChange(s, change = {}, { reads = {}, at: when = 0, ran = '' } = {}) {
  if (!owes(s)) return null;
  const p = owedNow(s._picks), next = { ...p }, r = reads || {}, late = Array.isArray(p.over);
  if (late && ran) { const had = p.ran && p.ran[ran]; next.ran = { ...p.ran, [ran]: had ? handChange({ mode: s.mode, _picks: had }, change, { reads, at: when }) || had : lateChange(handConfig(change, r), { at: when }) }; }   // (its own row of what is owed, by this very rule)
  const over = new Set(late ? p.over : []);
  for (const k of [...KNOBS, 'name']) {
    if (!(k in change) || r[k] || (k !== 'name' && s.mode !== 'chat')) continue;
    if (word(change[k]) || (late && k !== 'name')) { next[k] = word(change[k]); over.add(k); } else if (k !== 'name') delete next[k];   // («automatic»: at birth nothing is owed; over a saved pick it is owed as its removal)
    if (late && when && k !== 'name') next.at = { ...next.at, [k]: when };
    if (k === 'permission') { delete next.modes; delete next.permissionByHand; Object.assign(next, handMark(next.permission, change.permissionByHand || markOf(p))); }   // (⑪: the same mode set again by nobody's hand takes no mark away, as over a saved one: picksInto)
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

/** …AND WHAT OF A START'S PICKS THAT LETS GO, SAID (主开发 r16791): the kinds alone, for the journal's one line a window (`droppedLine`; `code`: older · brought-back · cannot-tell · ended · no-id, a terminal whose id the hub never read · unproven, a name typed beside a resume flag whose run nothing proved) */
const droppedOf = (s, pays) => (!asksWhose(s) || (pays !== 'nothing' && pays !== 'name') ? [] : kindsOf(s._picks).filter((k) => (startsOf(s._picks).includes(k) || (k === 'permission' && startsOf(s._picks).includes('modes'))) && (k !== 'name' || pays === 'nothing')));
const droppedLine = (id, code, kinds) => `[picks] ${id}: what was stated for this window is not saved${code === 'no-id' ? ': it ended before the hub knew its conversation' : ' with the conversation it shows'} (${code}): ${kinds.join(', ')}`;
/** …of what is owed to a conversation the window has left, the effort was the last word there about how it thinks: no model was pressed after it, so the run's effort of now, another one's, says nothing of it */
const pressedLast = (at) => !!at && !!at.effort && !(at.model > at.effort);
/** WHAT LANDS for a session that owes, its own id known → {config, name, over, modes?, at?, ran?: [{id, …the same for that conversation}]}, or null (none of it, or not now: `pays`, paysOf's answer). An effort the start (or a model change) dropped —
 *  the model takes none, or carries its own — is not one a resume should ask for again: the run's own word decides (`_effort`). */
function landingOf(s, pays) {
  if (!owes(s) || (pays !== 'all' && pays !== 'name')) return null;
  const p = owedNow(s._picks), out = {}, over = Array.isArray(p.over) ? p.over : [], modes = s.mode === 'chat' && pays === 'all' && Array.isArray(p.modes) ? p.modes : [];
  if (s.mode === 'chat' && pays === 'all') {
    if (word(p.model) || over.includes('model')) out.model = word(p.model);
    if (word(p.effort) ? word(s._effort) : over.includes('effort')) out.effort = word(p.effort);
    if (word(p.permission) || over.includes('permission')) out.permission = word(p.permission);
  } else if (pays === 'all' && word(p.permission) && startsOf(p).includes('permission')) out.permission = word(p.permission);   // (⑩: a terminal owes a mode only as a branch, and still does beside a name typed meanwhile: `start`)
  if (out.permission) Object.assign(out, handMark(out.permission, p.permissionByHand));
  if (pays === 'all' && p.tools) out.tools = p.tools;
  if (word(p.account) && pays === 'all') Object.assign(out, { account: word(p.account) }, ranMark(p.account, p.accountRan));   // (⑨: a terminal's too; ⑫)
  return { config: out, name: word(p.name), over, ...(modes.length ? { modes } : {}), ...(p.at && typeof p.at === 'object' ? { at: p.at } : {}), ...(p.poolPin && pays === 'all' ? { pin: p.poolPin } : {}),   // (the pin of a terminal that a Restart began: src/ws-create.js, row B-0848)
    ...(pays === 'all' && p.ran && typeof p.ran === 'object' ? { ran: Object.entries(p.ran).map(([id, owed]) => ({ id, ...landingOf({ mode: s.mode, _effort: pressedLast(owed.at) ? owed.effort : s._effort, _picks: owed }, 'all') })) } : {}) };
}

/** a per-conversation map's value: under the state key, or (older entries) the bare conversation id */
function ofKey(map, key) {
  if (!map || typeof map !== 'object') return null;
  if (Object.hasOwn(map, key)) return map[key];
  const id = String(key).slice(String(key).indexOf(':') + 1);
  return id && Object.hasOwn(map, id) ? map[id] : null;
}
/** THE WRITE, PURE: what of `config` and `name` goes into the state. A field that already holds a value stands, except those `over`
 *  names (a later hand change; an empty one takes the field away) and an account that VibeSpace noted there itself (⑫: a newer word than that one, its own too, goes over it). A «plan» that a window was started in is laid beside the mode, as old as that start (`began`, ⑭), where no
 *  mode and no plan stands; one that was pressed, and a mode that was named by hand, are acts of the one who writes (src/saved-mode.js modeAct). `noted` = what was saved with this conversation as its run began (src/resume-continuity.js savedByHub): one of those that is empty now was TAKEN AWAY by the
 *  person, who said «as the instance does» of it, so nothing the run ran on comes in its place (row B-ea64). `offers` = { add, drop }: what is offered with it now (row B-604a). → the two maps' changed copies, or null (nothing to write). */
function picksInto(state, key, { config = {}, name = '', over = [], pin = null, noted = null, began = 0, offers = null } = {}) {
  const st = state && typeof state === 'object' ? state : {}, out = {};
  const have = ofKey(st.sessionConfigs, key) || {}, next = { ...have }, named = word(ofKey(st.customNames, key));
  let moved = false;
  for (const k of [...KNOBS, 'account']) {
    if (!config || !(k in config)) continue;
    const v = word(config[k]), was = word(have[k]), may = (k === 'permission' ? !savedMode(have) : !was) || over.includes(k) || (k === 'account' && !!ranAccountOf(have));
    if (!may || (!was && !over.includes(k) && noted && word(noted[k]))) continue;
    if (k === 'permission' && v === PLAN && !over.includes(k)) { next.plan = { at: Number(began) || 1, ...(markOf(config) ? { hand: true } : {}) }; moved = true; continue; }   // (⑭)
    // (⑪: the mark goes with the mode it names; the same mode saved again by somebody else takes no mark away, and one pressed by hand gets it)
    if (k === 'permission') { const by = handMark(v, config.permissionByHand).permissionByHand; if (by ? next.permissionByHand !== by : was !== v && 'permissionByHand' in next) { delete next.permissionByHand; if (by) next.permissionByHand = by; moved = true; } }
    if (was === v && k === 'account' && over.includes(k) && 'accountRan' in next && !word(config.accountRan)) { delete next.accountRan; moved = true; }   // (⑫: …and the very same one, named by a person, is their pick from then on)
    if (was === v) continue;
    if (v) next[k] = v; else delete next[k];
    if (k === 'account') { delete next.accountRan; Object.assign(next, ranMark(v, config.accountRan)); }   // (⑫)
    moved = true;
  }
  if (config && config.tools && (!have.tools || over.includes('tools'))) { next.tools = config.tools; moved = true; }   // (⑩; over the saved ones by a person's own press alone, row B-604a)
  const offered = offers ? offeredAfter(have.offered, offers) : null; if (offered) { if (offered.length) next.offered = offered; else delete next.offered; moved = true; }
  if (pin && word(pin.memberId) && !have.poolPin) { next.poolPin = { memberId: word(pin.memberId), at: Number(pin.at) || null, ...(word(pin.poolId) ? { poolId: word(pin.poolId) } : {}) }; moved = true; }   // row B-0848: a person's pin goes on with the window's own next conversation, in the settings where Session Properties keeps it
  if (moved) out.sessionConfigs = { ...(st.sessionConfigs || {}), [key]: next };
  if (word(name) && word(name) !== named && (!named || over.includes('name'))) out.customNames = { ...(st.customNames || {}), [key]: word(name) };
  return Object.keys(out).length ? out : null;
}

/** ⑪ AT A DOOR THAT TAKES THE WHOLE STATE, OR A PAGE'S CHANGES OF IT (src/routes/persistence.js): what of `next` may stand beside what is saved now. A mark is written by a person's page alone (`person`, the proof its
 *  socket has at a press), it stands only beside the mode it names, and it leaves only with that mode: a page from before the mark sends a conversation's settings back without it. ⑫'s is the hub's own: no page writes one, and one that stands
 *  leaves with the account it names. What is OFFERED with a conversation (row B-604a) is the hub's word too: none is written, changed or taken off here (src/server/start-ticks.js). ⑭: nor does a page write a plan or a yes: they stand as they stood, whatever it sends of them, and also where it sends no settings of that conversation any more. → `next`, or a copy with those settings put right */
function handsKept(cur, next, person) {
  const was = (cur && cur.sessionConfigs) || {}, now = (next && next.sessionConfigs) || {}; let out = null;
  if (was === now || typeof now !== 'object') return next;
  for (const k of new Set([...Object.keys(was).filter((x) => (was[x] || {}).offered), ...Object.keys(now)])) {
    const had = (was[k] || {}).offered, c = now[k]; if (c === was[k] || JSON.stringify(((c && typeof c === 'object' && c) || {}).offered) === JSON.stringify(had)) continue;
    const { offered: _said, ...rest } = (c && typeof c === 'object' && c) || {}; (out ||= { ...now })[k] = { ...rest, ...(had ? { offered: had } : {}) };
  }
  const put = out || now;
  for (const k of Object.keys(put)) {
    const c = put[k], had = was[k]; if (!c || typeof c !== 'object' || c === had || !['permissionByHand', 'accountRan', ...LAYER].some((m) => c[m] || (had && had[m]))) continue;
    const held = markOf(had), mode = word(c.permission), hand = (person && markOf(c)) || (held && held === mode ? held : ''), ran = ranMark(c.account, ranAccountOf(had)), layer = LAYER.some((m) => c[m] !== (had || {})[m]);
    if ((c.permissionByHand || '') === hand && (c.accountRan || '') === (ran.accountRan || '') && !layer) continue;
    const { permissionByHand: _gone, accountRan: _ran, ...rest } = c;
    (out ||= { ...now })[k] = { ...withLayer(rest, had), ...(hand ? { permissionByHand: hand } : {}), ...ran };
  }
  for (const k of Object.keys(was)) if (!now[k] && LAYER.some((m) => (was[k] || {})[m])) (out ||= { ...now })[k] = withLayer({}, was[k]);
  return out ? { ...next, sessionConfigs: out } : next;
}

/** ⑬ AT THE ONE WRITE OF THE LIST, whoever writes (src/routes/persistence.js writeUserState): what of `next` was picked on a provider's account that the conversation leaves by this write. `serves(backend, account, model)` = that account is a
 *  third-party provider's and has this model. A mark that stands stays with its model (a page from before it sends the settings back without; one that a page sends back is taken as it is), and leaves with it; moved off another provider that has the model, it is that one's. → `next`, or a copy with those settings put right */
function placesKept(cur, next, serves) {
  const was = (cur && cur.sessionConfigs) || {}, now = (next && next.sessionConfigs) || {}; let out = null;
  if (was === now || typeof now !== 'object') return next;
  for (const k of Object.keys(now)) {
    const c = now[k], had = was[k]; if (!c || typeof c !== 'object' || c === had) continue;
    const model = word(c.model), at = word(had && had.account), moved = !!model && word(had && had.model) === model && !!at && at !== word(c.account), mark = [c, had].find((x) => x && thereModelOf({ model, modelThere: x.modelThere }));
    const there = !model ? '' : moved && serves(String(k).slice(0, Math.max(0, String(k).indexOf(':'))) || 'claude', at, model) === true ? wordNote(at, model) : mark ? mark.modelThere : '';
    if ((c.modelThere || '') === there) continue;
    const { modelThere: _gone, ...rest } = c;
    (out ||= { ...now })[k] = { ...rest, ...(there ? { modelThere: there } : {}) };
  }
  return out ? { ...next, sessionConfigs: out } : next;
}

// ═══ WHAT A PERSON SAVED WITH A CONVERSATION GOES ON WITH IT (row B-ea64, lane lg-providers) ═══
// A conversation can go on under another id: a resume whose conversation another program holds is a copy (src/copied-from.js), and a terminal's own
// program begins the next one (src/window-standing.js). What was saved by hand stood under the old id alone, and a resume of the new one ran on the defaults
// instead. Every key of the conversation list says here what becomes of it:
//   copied   both have it: the old conversation is still there, can be resumed by itself, and must not come back wider than it was saved
//   moved    it is the going-on conversation's now, as its Task Groups and its grants are
//   stays    it is no word about the conversation that goes on
const SAVED_GOES = Object.freeze({ sessionConfigs: 'copied', customNames: 'copied', sessionModes: 'copied', starredSessions: 'moved', sessionGroups: 'moved', archivedSessions: 'stays', archivedFolders: 'stays', groupFolders: 'stays' });
/** …and inside the settings: a power is one conversation's, as a grant is, and so are one that is only offered to it (`offered`, row B-604a) and a mute (`muted`, 主开发 r19459: what a person hushed is the one that goes on); the rest is how it runs: copied.
 *  A MUTE GOES ALONG WITH ITS WINDOW (主开发 r19595): where the same window goes on in the next conversation (a /clear, a terminal's next one) both have it, as they have a mode; a copy whose original still runs has none */
const SAVED_POWERS = Object.freeze(['groupManager', 'offered', 'muted']);
const staysWithIt = (k, window) => SAVED_POWERS.includes(k) && !(window && k === 'muted');
/** …A SETTING THAT MEANS SOMETHING ONLY BESIDE ANOTHER ONE'S VALUE goes with that one, or not at all (主开发 r17336): `permissionByHand` (⑪) names the mode that was picked, and says of no other one that it was, and `accountRan` (⑫) the account nobody picked, `modelThere` (⑬) the model picked on another account. So it goes
 *  where the mode it names goes, in the place of whatever mark stood there alone; where the new one has a mode of its own the old one's mark stays, and so does one that no longer names the mode beside it */
const SAVED_BESIDE = Object.freeze({ permissionByHand: 'permission', accountRan: 'account', modelThere: 'model' });
/** ⑭ …AND WHAT IS SAID OF ITS MODE IS ONE: the mode, its mark, the plan beside it and the last yes go along together, where the other one has none of them itself, or not at all */
const hasMode = (config) => ['permission', ...LAYER].some((k) => Object.hasOwn(config || {}, k));
/** …but one that has a plan alone: nobody named the mode beneath it there, so that one is open still, and what is saved with the other one is laid beneath the plan that stands (what the plan's yes, or its restart, goes back to) */
const openBeneath = (config) => !!planOf(config) && !['permission', 'yes'].some((k) => Object.hasOwn(config, k));
/** …what such a mark names: the value beside it, itself (⑪, ⑫) or within the note (⑬) */
const markNames = (mark, v) => (mark === 'modelThere' ? noteOf(v).model : word(v));
/** …and so at the START of a conversation that is to begin by another one's settings, before it has them itself (rows B-ea64, B-0848: a terminal's next one that nobody had spoken to): `own` = what is saved with it by now, `before` = the
 *  other one's, for what is empty there. Who pays is no part of it: that start goes on the account its last run was on (src/resume-continuity.js takenStart) → the settings it starts by */
function startsBy(own, before) { const { account: _pays, ...rest } = before || {}; return overOf(own, rest); }
/** …one conversation's settings over another's, field by field, each mark with the setting it stands beside */
function overOf(own, before) {
  const mine = own || {}, out = { ...before, ...mine };
  for (const [mark, of] of Object.entries(SAVED_BESIDE)) if (Object.hasOwn(mine, of)) { delete out[mark]; if (Object.hasOwn(mine, mark)) out[mark] = mine[mark]; }
  if (hasMode(mine)) for (const k of openBeneath(mine) ? ['plan'] : MODE_FIELDS) { if (Object.hasOwn(mine, k)) out[k] = mine[k]; else delete out[k]; }   // (⑭: a mode, its mark, a plan and a yes are one)
  return out;
}
/** …AS THEY STOOD WHEN THE NEXT ONE BEGAN (row B-69d0, 主开发 r17597): what a conversation begun in a terminal takes is what was saved with the one before it at that moment, whichever road it goes: taken at once, taken later, or left while it waits. `saved` = that one's row
 *  then, `before` = what that one itself was still to take. Noted with the next one, in its window's record too: no power and no pinned member, which never go along → the settings, {} where nothing was saved, or null: not known (no such row could be read, or, as text, it has more characters than a note may), and the one before is read when they are laid */
const BEGAN_CHARS = 4096;
function asBegan(saved, before = null) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
  const out = Object.fromEntries(Object.entries(overOf(saved, before || {})).filter(([k]) => !staysWithIt(k, true) && k !== SAVED_PIN));
  let text = null; try { text = JSON.stringify(out); } catch { return null; } return text.length <= BEGAN_CHARS ? JSON.parse(text) : null;
}

/** …AND OF THESE A MODE AND AN EFFORT CAN WAIT FOR THE NEXT START (row B-8656): saved in Session Properties while the run goes on in others. `noted` = what the note of that run says was saved as it began, each only where another one is saved by now (null: none, by what somebody said since). It goes
 *  along with them, into the note of the run under its next id, so the Restart of that one lands on them as the Restart of this one would have · `waitsOn`: …as far as the next one has the very same saved: what somebody said for that one itself is news by itself */
const WAIT = Object.freeze(['permission', 'effort']), savedIn = (saved, k) => word((saved || {})[k]), isNoted = (v) => v === null || (typeof v === 'string' && v.length <= 128);
const waitsIn = (saved, noted) => Object.fromEntries(WAIT.filter((k) => noted && typeof noted === 'object' && isNoted(noted[k]) && noted[k] !== savedIn(saved, k)).map((k) => [k, noted[k]]));
const waitsOn = (stood, saved) => (stood && stood.noted ? Object.fromEntries(Object.entries(stood.noted).filter(([k]) => savedIn(stood.saved, k) === savedIn(saved, k))) : {});
/** …with the moment it began, as a record holds it → { at, saved, noted: only where something waits }, or null: not known */
const stoodBack = (raw) => { const saved = raw && typeof raw === 'object' ? asBegan(raw.saved) : null, noted = saved ? waitsIn(saved, raw.noted) : {}; return saved ? { at: Number(raw.at) > 0 ? Number(raw.at) : 0, saved, ...(Object.keys(noted).length ? { noted } : {}) } : null; };

/** …A PINNED MEMBER is a word about the pool that pays: it goes where the account goes, and stays behind where that does (主开发 r17397) */
const SAVED_PIN = 'poolPin';

/** …and what a line calls it, counted (a key without a word here is counted under its own name) */
const SAVED_WORDS = Object.freeze({ sessionConfigs: 'settings', customNames: 'name', sessionModes: 'view', starredSessions: 'star', sessionGroups: 'groups' });

/** …AN ACCOUNT THAT WAITS FOR ITS NEXT START (row B-4e07, 主开发 r17757): picked by a person since the run began, or put off by its start, no run has gone by it yet. It goes on with THAT conversation when its id changes, and its run's note goes on saying so. `noted` = that note's word of who pays as the id
 *  changed {known: until when it knew of the account that was saved, in the list's clock, since: one was picked since, off: the one that its start put off}, `saved` = what stands there {account, at: when the act was that gave it (null: none is remembered), ran: VibeSpace noted it there itself, ⑫}, `pays` = who the run
 *  pays by (null: not known), `when` = the change → that account, or '': the one the run pays by (it goes along by itself: savedInto), an OLD PICK that this run did not begin with, one that the hub noted, one picked behind the change (somebody opened the earlier id again), or one of which that cannot be told */
function waitsFor(noted, { account = '', at = null, ran = false } = {}, { pays = null, when = Infinity } = {}) {
  if (!noted || !pays || !account || account === pays || ran || (at !== null && at > when)) return '';
  return account === noted.off || (at === null ? noted.since === true : at > noted.known) ? account : '';
}

/** THE CARRY, PURE: what stands under `from` goes to `to`, key by key as SAVED_GOES says it, into EMPTY fields alone (what was saved with the new one itself stands). `settingsOnly` = how it runs and nothing
 *  else (the next conversation of a terminal, a copy whose original still runs here): no name, no star, no group, no power, and nothing leaves the old one; `window` = the same window goes on in it: then a mute does too; `without` = settings the window itself answers for. `pays` = the account the run that goes on was started on ('subscription' = that machine's
 *  own login; null = not known), or the one that waits for its next start (`waitsFor`): WHO PAYS goes along only where that is the one saved (主开发 r17298). A page saves an account picked at a Resume once that start is confirmed, under the id it knew: an
 *  earlier one still saved there is not what this run pays by, and carried it would read as a pick made since. `emptied(key, field)` = that place of the new one
 *  was emptied by an act later than the change (row B-f2a0: the change is followed late): empty is what somebody chose, and it stays so; a star too, and a place in a group of the sidebar (`emptied(key, null, group)`).
 *  `had` = `from`'s settings as they stood when `to` began (asBegan), in the place of what is saved there now; that row itself is not touched then. → {state: the changed keys, n: {settings, name, view, star, groups}, config: the settings it took} or null (nothing to carry) */
function savedInto(state, from, to, { settingsOnly = false, window = false, pays = null, without = [], emptied = null, had = null } = {}) {
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), bare = (key) => String(key).slice(String(key).indexOf(':') + 1);
  const st = obj(state), out = {}, n = { settings: 0, name: 0, view: 0, star: 0, groups: 0 }, config = {};
  if (!from || !to || from === to || !bare(from) || !bare(to)) return null;
  const chosen = (key, field) => !!emptied && !!emptied(key, field), is = (x) => x === from || x === bare(from), oldIn = (map) => (Object.hasOwn(map, from) ? from : bare(from));
  const inList = (list, moves, off) => (Array.isArray(list) && list.some(is) ? [...new Set(list.flatMap((x) => (!is(x) ? [x] : [...(moves ? [] : [x]), ...(off ? [] : [to])])))] : null);   // (in its place)
  for (const [key, goes] of Object.entries(SAVED_GOES)) {
    const began = key === 'sessionConfigs' ? had : null, all = st[key] || (began ? {} : null), moves = goes === 'moved'; let now = null, went = 0;
    if (goes === 'stays' || !all || (settingsOnly && key !== 'sessionConfigs')) continue;
    const was = began || (Array.isArray(all) ? null : ofKey(all, from)), there = Array.isArray(all) ? null : ofKey(all, to);
    if (Array.isArray(all)) { const off = chosen(key, null); now = inList(all, moves, off); went = now && !off ? 1 : 0; }   // a list of conversations
    else if (word(was)) { if (!word(there) && !chosen(key, null)) { now = { ...all, [to]: word(was) }; if (moves) delete now[oldIn(all)]; went = 1; } }   // a conversation's one value
    else if (was && typeof was === 'object' && !Array.isArray(was)) {                                   // a conversation's settings
      const have = obj(there), next = { ...have }, left = moves ? {} : { ...was };
      const open = openBeneath(have), aMode = (open ? Object.hasOwn(was, 'permission') : hasMode(was) && !hasMode(have)) && !without.includes('permission') && !chosen(key, 'permission'); if (aMode) went++;   // (⑭: one setting, whatever of it stands there)
      for (const k of Object.keys(was)) {
        if (MODE_FIELDS.includes(k)) { if (aMode && k !== 'permissionByHand' && !(open && k === 'plan')) next[k] = config[k] = was[k]; continue; }
        const power = SAVED_POWERS.includes(k); if ((settingsOnly && staysWithIt(k, window)) || without.includes(k) || (k === 'account' && word(was[k]) !== pays) || (k === SAVED_PIN && (!!word(have.account) || chosen(key, 'account') || (!!word(was.account) && word(was.account) !== pays)))) continue;
        if (power && !settingsOnly) delete left[k];
        if (Object.hasOwn(have, k) || Object.hasOwn(SAVED_BESIDE, k) || chosen(key, k)) continue;
        next[k] = config[k] = was[k]; went++;
      }
      for (const [mark, of] of Object.entries(SAVED_BESIDE)) { if (!Object.hasOwn(config, of)) continue; delete next[mark]; if (word(was[mark]) && markNames(mark, was[mark]) === word(was[of])) next[mark] = config[mark] = was[mark]; }   // (no setting of its own: it is not counted)
      if (began) { if (went) now = { ...all, [to]: next }; }
      else if (went || Object.keys(left).length < Object.keys(was).length) { now = { ...all, [to]: next }; if (Object.keys(left).length) now[oldIn(all)] = left; else delete now[oldIn(all)]; }
    } else for (const [name, list] of Object.entries(all)) { const off = !!emptied && !!emptied(key, null, name), l = inList(list, moves, off); if (l) { now = { ...(now || all), [name]: l }; went += off ? 0 : 1; } }   // groups of conversations
    if (now) out[key] = now;
    if (went) { const w = SAVED_WORDS[key] || key; n[w] = (n[w] || 0) + went; }
  }
  return Object.keys(out).length ? { state: out, n, config } : null;
}

/** …AND A WINDOW WHOSE PROGRAM RUNS ANOTHER CONVERSATION THAN IT HOLDS (a /clear in a chat; row B-560b): everything a person changes there is saved under the id it holds, by the page's bar, its card, Session
 *  Properties or the hub alike, and is a change for the one that runs too. `was`, `is` = the list before and after one write, `pairs` = [[the key it holds, the key it runs]…] → {sessionConfigs, went}, or null.
 *  A power is one conversation's; a mute is its window's, so it goes. AN ACCOUNT set or taken off there goes along where the running one's is the window's, and WHOSE IT IS, IS ASKED OF THE ACT, NOT OF THE VALUE (主开发 r17397, r17470): what a person said for the running one itself, in its own row, stands,
 *  «Default» and the very same account too, and is never replaced in silence by what is said of the older one's next resume. `picked`(held, runs) → true: said for it itself · false: it came at the change or with a press in the window · null: no act is remembered, and the
 *  values tell (another one than the window had before that write is its own). A pinned member goes only where both are on the same account then (who pays the run decides of an OLDER pick alone, at the change: savedInto). What the same write says of
 *  the running one itself stands; where each act has a time of its own, the later one does (`later`(held, runs, changed, all of them) → is what was said of the running one itself the later word), and an act that finds the
 *  value as it is counts like any other (`acted`(held, field); a mark counts where it differs). `stands`(runs, all of them) → the write is the act of another time, and what the running one itself has or was told is the later word.
 *  A setting and what stands beside it (SAVED_BESIDE) are ONE here: both go or neither, and the running one's own word about either is a word about both, so no mark is left beside a mode it does not name; its own mark stays where it names
 *  the mode that comes (the same mode saved again takes no mark away: picksInto).
 *  `waits` = the held ones that the hub's own write gives an account which waits for the next start (`waitsFor`): it is that conversation's alone, as at a /clear.
 *  (The hub's own save of a pick goes by picksInto and modeAct for both, not by this.) `went` = [the key it holds, the key it runs, the field, the fields whose act it comes by] */
function savedAlong(was, is, pairs, { later = null, acted = null, picked = null, stands = null } = {}, waits = null) {
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), of = (st, key) => obj(ofKey(obj(obj(st).sessionConfigs), key)), eq = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b), went = []; let all = null;
  const lead = (k) => (Object.hasOwn(SAVED_BESIDE, k) ? SAVED_BESIDE[k] : LAYER.includes(k) ? 'permission' : k), says = (c, k) => (Object.hasOwn(SAVED_BESIDE, k) && markNames(k, c[k]) !== word(c[lead(k)]) ? undefined : c[k]);   // (a mark that names another mode says nothing)
  for (const [held, runs] of pairs || []) {
    const a = of(was, held), b = of(is, held); if (a === b) continue;
    const had = of(was, runs), has = of(all ? { sessionConfigs: all } : is, runs), next = { ...has }; let moved = false;
    const said = picked ? picked(held, runs) : null, own = (!!acted && acted(runs, 'account')) || (said === null ? !!word(has.account) && word(has.account) !== word(a.account) : said), last = (k) => (k === SAVED_PIN ? 1 : 0);
    for (const k of [...new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(has)].map(lead))].sort((x, y) => last(x) - last(y))) {   // (`has`: one that only the running one has can have been set and taken off again here; a pinned member after the account it goes by)
      const one = [k, ...Object.keys(SAVED_BESIDE).filter((m) => lead(m) === k), ...(k === 'permission' ? LAYER.filter((f) => !eq(a[f], b[f])) : [])], changed = one.filter((f) => (f === k && !!acted && acted(held, f)) || !eq(says(a, f), says(b, f)));
      if (!changed.length || staysWithIt(k, true) || (k === 'account' && own) || (k === 'account' && !!waits && waits.has(held)) || (k === SAVED_PIN && word(next.account) !== word(b.account)) || (later ? later(held, runs, changed, one) : one.some((f) => !eq(had[f], has[f])) || (!!stands && stands(runs, k === 'permission' ? MODE_FIELDS : one)))) continue;   // (⑭: a plan or a yes changes there by a carry alone, and goes with the mode; a page's pick goes by itself, and the list lays it beside the running one's own)
      for (const f of one) {
        const v = says(b, f) === undefined && f !== k && word(has[f]) && markNames(f, has[f]) === word(b[k]) ? has[f] : says(b, f); if (f !== k && v === undefined && has[f] === undefined) continue;
        if (!eq(has[f], v)) { moved = true; if (v === undefined) delete next[f]; else next[f] = v; }
        went.push([held, runs, f, changed]);
      }
    }
    if (moved) { all = { ...(all || obj(is.sessionConfigs)), [runs]: next }; if (!Object.keys(next).length) delete all[runs]; }
  }
  return went.length ? { sessionConfigs: all || is.sessionConfigs, went } : null;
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
/** …and after a fork that starts on another account than its source, a login, which takes no provider's own row (src/ws-create.js `_pickLeft`): nothing of it is saved with the fork. Its model was picked, or is read back from the conversation (Codex) */
const LEFT_BY_FORK = '{name}: the account this fork starts on does not serve {picked}, the model of the conversation it comes from. It started on that account’s default model; that conversation keeps its own.';
const LEFT_UNKNOWN = '{name}: {picked}, the model picked for the conversation this fork comes from, is no name Claude Code is known to take, and it may be a provider’s own. The fork started on its account’s default model; the pick stays with that conversation.';
/** …and of a Codex fork whose source ran on a provider, by an account that nobody had picked and that was removed (that provider, or a pool that held it): its model was picked, or is read back from the conversation */
const LEFT_HERE = '{name}: {picked} is a model of another account than the one this conversation runs on now, so it was started on the default model. To use another one, pick it for this conversation.';   // …and of a Resume (rows B-a2bc, B-206b): that account was removed, or the conversation was moved to another one; true of both, and of the starts after that one
const LEFT_GONE = '{name}: an account that the conversation it was forked from ran on was removed, so the fork was started without asking for that conversation’s model, {picked}.';

module.exports = { pressedOf, waitsFor, ofKey, handMark, byHandOf, ranAccountOf, pickedAccountOf, wordNote, noteOf, thereModelOf, knobsIn, handsKept, placesKept, pressedMode, statedOf, birthPicks, startGaveOf, lateChange, modeOwed, owedNow, handConfig, lateName, nameAlong, handChange, paysOf, asksWhose, droppedOf, droppedLine, landingOf, picksInto, savedInto, savedAlong, startsBy, asBegan, stoodBack, waitsOn, SAVED_GOES, SAVED_POWERS, SAVED_BESIDE, SAVED_PIN, owes, handOwed, typedModelOf, typedAtTurnEnd, echoNames, confirmsMode, refusedPress, MODE_ASK_MS, NOT_SERVED, LEFT_BY_FORK, LEFT_UNKNOWN, LEFT_GONE, LEFT_HERE, SAVED };
