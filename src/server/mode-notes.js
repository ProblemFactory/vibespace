'use strict';
// IN WHICH PERMISSION MODE A CONVERSATION RUNS, AND WHAT WAS ANSWERED ON ITS CARDS, IN THE BOOK OF DECISIONS (src/trail.js) — ORCH. Neither has a file of ours that decides it: the mode is the agent program's, and so is the rule behind an «always»; so a
// line goes straight to the book, by the place that heard of it, and the book says what was decided and never what stands.
//   · `noteMode` is asked BESIDE EACH PLACE THAT SETS `_permissionMode`, before it does: the program's yes to a press, a card or a plan that a person answered, the program's own word, an opening (`noteOpened`). Every place is a row of test-architecture §116.
//   · WHO is known at the press and is asked for later, when the program has said yes or the answer has gone: it rides on the note of the press (src/server/press-road.js), on the accepted switch and the allowed plan (src/server/helper-asks.js).
//     Nobody pressed: `program`, the agent program itself.
//   · …AND OVER A START OF THE HUB: what somebody said of the mode and the program has not answered yet stands in the session's record (`owes`, meta `modeOwed`), for the program goes on while no hub listens, and its next word is then that one's.
//   · A CONVERSATION'S NAME MAY CHANGE UNDER ITS MODE (`goesOn`): a new one is opened under its window's name and has an id with its first message; a chat that is cleared goes on as another conversation in the same program, in the same mode.
//   · It stops nobody: what cannot be said is counted in the book's health.
const { capsOf } = require('../backend-caps.js');
const { addressableId } = require('../claude-lock-capture.js');
const { K } = require('../trail.js');
const { keptOf } = require('../trail-answers.js');
const WHO = require('./who-acts.js'), TRAIL = require('./trail.js');

/** the conversation as the book names it: by its own id, by its window's while it has none (a changed id is one line of its own) */
const convOf = (s, id) => addressableId(s) || `webui:${id}`;
/** an author in hand: minted, or as it was kept with what was owed */
const byOf = (who, said) => (WHO.minted(who) ? who : WHO.again(who) || WHO.nobody(said));
/** live session → { as: the name that the book has it by, as the last line or the last look had it · kept: what of `owes` its record has · due: it is to be looked at once this turn is through } */
const OF = new WeakMap(), of = (s) => { let m = OF.get(s); if (!m) OF.set(s, m = { as: undefined, kept: null, due: false }); return m; };
let keep = null;
/** `keep(session, facts, window id)`: into that session's record (src/ws-handler.js) */
const wire = (d) => { keep = d.keep; };
/** one line, with nothing of whatever chain it is written in: a program's pipe was opened inside somebody's press, and would say for ever what was said round that one */
const say = (act, { under = [], how = null, ask = null }) => TRAIL.saying({ under, how, ask, why: null, meant: null }, () => TRAIL.here().note(act));

/** THE MODE OF A CONVERSATION IS ANOTHER ONE FROM HERE ON: `to` ('': the program's own, nobody named one). `from`: what the session has until then, null for an opening → its line, none where nothing changed */
function noteMode(s, id, to, { who = null, via = null, how = null, under = [], from = (s && s._permissionMode) || '', said = 'a press' } = {}) {
  const is = String(to || ''), was = from === null ? null : String(from || ''); if (!s || was === is) return []; const conv = convOf(s, id); of(s).as = conv; owes(s, id, { over: true });
  return say({ act: 'mode', sets: [{ k: K.mode(conv), from: was === null ? null : { mode: was }, to: { mode: is } }], by: byOf(who, said), via }, { under, how });
}
/** …by the agent program itself: nobody pressed. But where this hub was started since somebody did, it is the word that one waited for */
const waited = (s, to) => ((s && s._modeOwed) || []).filter((x) => x.then === true && (x.mode === to || (x.how === 'plan' && to !== 'plan'))).pop() || null;   // (whoever said it before this start of the hub, and its answer had not come)
const byProgram = (s, id, to) => { const had = waited(s, to); return noteMode(s, id, to, had ? { who: had.who, via: had.via, how: had.how, under: had.under || [], said: 'a press before this start' } : { who: WHO.program(id, s) }); };
/** …by a press, as its note has it (src/server/press-road.js pressMode) */
const byPress = (s, id, press) => noteMode(s, id, press.mode, { who: press.who, via: press.via, under: press.under });

/** WHAT SOMEBODY SAID OF ITS MODE AND THE PROGRAM HAS NOT ANSWERED YET, written into the session's record as it changes: a press on its way, a switch accepted on a card, a yes to its plan, each with whose it is. `then`: one of before this start of the hub, which goes with the program's next word of its
 *  mode, or with its next message (`over`). Asked at each of those places, and written once they are through */
function owes(s, id, { over = false } = {}) {
  if (!s) return; const m = of(s); if (m.kept === null) m.kept = s._modeOwed ? JSON.stringify(s._modeOwed) : ''; if (over && s._modeOwed) s._modeOwed = s._modeOwed.filter((x) => x.then !== true); if (m.due) return; m.due = true;
  setImmediate(() => {
    m.due = false; const yes = s._modeAccepted, row = (mode, how, x) => ({ mode, how, who: x.who, ...(x.via ? { via: x.via } : {}), ...(x.under && x.under.length ? { under: x.under } : {}) });
    const now = [...(s._modeOwed || []).filter((x) => x.then === true), ...[...(s._pendingModeReqs ? s._pendingModeReqs.values() : [])].map((p) => row(p.mode, null, p)), ...(yes ? [row(yes.mode, 'card', yes)] : []), ...(s._planAllowed ? [row(null, 'plan', { who: s._planWho })] : [])].filter((x) => x.who).slice(-6);
    const is = now.length ? JSON.stringify(now) : ''; s._modeOwed = now.length ? now : null; if (is === m.kept || !s.sockName || !keep) return; m.kept = is;
    try { keep(s, { modeOwed: s._modeOwed }, id); } catch (e) { console.warn(`[trail] ${id}: whose mode is on its way is not in its record (${(e && (e.code || e.name)) || 'an error'})`); }
  });
}
/** THE NAME OF A LIVE CONVERSATION IS ANOTHER ONE THAN ITS LINES HAVE (asked at each change of the list: conversation-ops.js settleBirthGroups). Its first id: what stands under its window's name is its own, where it began there (`begun()`: claude-lock-capture begunWord; an older one that the window shows is none
 *  of that). A cleared chat's next one: it goes on in the mode of the one before, by VibeSpace's rule, and leans on that one's. Any other change is said where it is heard (`renamed`) → 'asking': not known yet whose it is, ask again */
function goesOn(s, id, begun) {
  const m = of(s), is = convOf(s, id), was = m.as; if (was === is) return null; if (was === undefined) { m.as = is; return null; } if (is.startsWith('webui:')) return null;   // (none of its own for now)
  if (was.startsWith('webui:')) { const word = begun(); if (word === 'asking') return word; m.as = is; return ['own', 'cannot'].includes(word) ? TRAIL.here().renamed(was, is, { rule: 'id-known' }) : null; }
  m.as = is; return s._permissionMode && (s._letGoThreads || []).includes(was) ? say({ act: 'mode', sets: [{ k: K.mode(is), from: null, to: { mode: s._permissionMode } }], by: WHO.hub('clear') }, { under: [K.mode(was)] }) : null;
}

/** …OF ONE THAT DOES NOT RUN, from its next start on, by whoever acts now (`vibespace-team set`): nobody else says it then, and a start in it is no more than the mode that was kept. `ran`: the mode it ran in last, where that is known */
function noteNext(conv, mode, { ran = null, under = [] } = {}) {
  const is = String(mode || ''), at = WHO.now(); return say({ act: 'mode', sets: [{ k: K.mode(conv), from: ran === null || ran === is ? null : { mode: String(ran) }, to: { mode: is } }], by: at.by, via: at.via }, { under, how: 'next' });
}
/** HOW THE MODE OF A START CAME ABOUT → 'named': somebody picked it for this start · 'ran': the one that the run before it ended in, and it goes on in that · 'saved': kept with the conversation, or what its team has for it · 'default': what the settings give · null: nobody named one.
 *  `saved`: what is kept with that conversation ({ is, plan }), `ran`: the mode of the run that this one goes on from (null: not known), `laid`: its team's rule laid the mode in (src/server/team-acts.js atStart) */
function howOpened(data, { saved = null, ran = null, laid = false } = {}) {
  const mode = String(data.permissionMode || ''); if (!mode) return null; const on = !!(data.resume && data.resumeId) && !data.fork;
  if (on && ran === mode) return 'ran';
  const kept = on ? [saved && saved.is && saved.is.permission, saved && saved.plan ? 'plan' : null, (data.savedPicks || {}).permission, laid ? mode : null] : [];
  return kept.includes(mode) ? 'saved' : (data._stated || {}).permission === true || (data.spawnOriginHint || {}).permission === 'chosen' ? 'named' : 'default';
}
/** A CONVERSATION WAS OPENED, in its first mode of this run. `who`: whoever asked for the start (one that nobody pressed, a wake's or a pool's restart, is VibeSpace's own act) · `lead`: of a member of a team whose mode was made narrower for its lead's · `under`: the rights the opener leans on. Not where a start went back into
 *  a program that ran already, nor where no agent runs (a terminal, a sign-in) */
function noteOpened(s, id, data, { who = null, via = null, under = [], saved = null, ran = null, laid = false, headless = false, lead = null } = {}) {
  if (!s || s._purpose || data.heldSid || data.keeperSid || data._wentInto || !capsOf(s.backend || 'claude').modeOrder) return [];
  if (data._modeHeld) return noteMode(s, id, s._permissionMode || '', { who: WHO.hub('settings-unread'), via, from: null });   // (nobody named it: src/ws-create.js)
  const word = howOpened(data, { saved, ran, laid }), how = word === 'default' && who && (who.kind === 'key' || (who.kind === 'agent' && (who.key || !(data.resume && data.resumeId)))) ? 'named' : word, to = s._permissionMode || '';   // (what an agent opens, or a key, runs in the mode that it named or in the widest that its limits leave: no setting of the person's gave that. One that an agent's message brings back is in the mode that is saved with it, or in the settings', and the writer named none)
  if (lead && to) return noteMode(s, id, to, { who: WHO.hub('team-ceiling'), via, under: [K.mode(lead)], from: null });
  return noteMode(s, id, to, { who: !to ? WHO.program(id, s) : who || (headless ? WHO.hub('brought-back') : null), via, how, under, from: null, said: 'a start' });
}

/** AN ANSWER THAT WENT, of a card of this conversation (src/trail-answers.js: what is kept of it). `ask`: the id of what was asked · `under`: by which right, where whoever leads answered for a member */
function noteAnswer(s, id, what, { who = null, via = null, ask = null, conv = null, under = [] } = {}) {
  const of = conv || (s ? convOf(s, id) : ''); if (!of) return [];
  return say({ act: 'answer', sets: [{ k: K.answer(of), from: null, to: keptOf(what) }], by: byOf(who, 'an answer'), via }, { under, ask: /^[\w.:-]{1,120}$/.test(String(ask ?? '')) ? String(ask) : null });
}

module.exports = { wire, noteNext, noteMode, waited, byProgram, byPress, owes, goesOn, howOpened, noteOpened, noteAnswer, convOf };
