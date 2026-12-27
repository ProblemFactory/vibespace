#!/usr/bin/env node
// HOW A CHAT RUNS, ACROSS A CLEAR (rows B-8656 and B-a993, 主开发 r17938): the window holds the new conversation from the clear's own line on, and what is saved with the two of them, the mode above all, is what a person said of each.
// The real create, the real reader of a chat's lines, the real conversation operations, the real store of the list on disk (scripts/stated-picks-world.mjs), and over them the real part that lets one conversation go and takes the next (src/server/window-standing.js); nothing is started:
//   ① what goes along at the first word · ② a press by hand before that word · ③ a plan accepted with a fresh start · ④ the same while what the one before is left out of waits for the disk · ⑤ while the list takes nothing · ⑥ what a person saved for the next start alone
//   ⑦ a restart pressed on a page that has not heard of the clear: the real page door and the real create
// The chat whose program never says the line of a clear keeps the older law: scripts/test-cleared-picks.mjs. Beside a rule, a copy of the product without it, red for it.
// Run: node scripts/test-cleared-chat-picks.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import { checker } from './lib/check.mjs';
import { REPO, J, tick } from './layout-dup-world.mjs';
import { quiet } from './live-run-world.mjs';
import { require, say, cry, read, M, OPS_REL, CL_REL, PICK, NAME, OPS, same, CID, CWD, startOf, world, hearsOps, creator, wsDoor } from './stated-picks-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker({ log: say, err: cry });
const STAND = 'src/server/window-standing.js', SW = require(path.join(REPO, STAND)), W = require(path.join(REPO, 'src/window-standing.js')), { savedMode } = require(path.join(REPO, 'src/saved-mode.js'));
const cut = (rel, from, to, why) => M.load(rel, anchored(read(rel), from, to, why), why.replace(/[^a-z]+/gi, '-').slice(0, 24)), OPSCUT = (...x) => ({ ops: cut(OPS_REL, ...x) }), HUBCUT = (...x) => ({ HUBS: cut(STAND, ...x) });
const quietLog = { log() { }, warn() { } }, key = (id) => `claude:${id}`;

let hubs = 0;
/** A CHAT IN A WINDOW OF ONE HUB, a mode, a model and an effort stated at its start and saved with its first conversation, and a word said in it. `held` = the list takes nothing from the start on · `stated` = which of the three · `shut` = what the store of the grants answers for the next one ('' = it is written) */
async function chat({ mode = 'acceptEdits', held = false, stated = ['model', 'effort', 'permission'], shut = '', HUBS = SW, ops = null } = {}) {
  const dir = scratchDir(`cleared-chat-picks-${++hubs}`); fs.writeFileSync(path.join(dir, 'user-state.json'), J({ stateVersion: 2, starredSessions: [], archivedSessions: [], archivedFolders: [], customNames: {}, sessionModes: {}, sessionConfigs: {}, sessionGroups: {}, groupFolders: {} }));
  const w = world({ dir, ...(ops ? { ops, parser: hearsOps() } : {}) }), c = { w, held, shut, rec: {} }, R = w.R, no = () => { if (c.held) throw Object.assign(new Error('the list is held'), { code: 'store_unread' }); };
  w.save = (rows) => (c.held ? null : R.savePicks(rows));
  w.provide({ carrySaved: (from, to, how) => (c.held ? null : R.carrySaved(from, to, how)), userState: () => { no(); return R.readUserStatePending(); }, userStateOut: () => { no(); return R.readUserState(); }, savedNote: (p, id) => (c.held ? null : R.savedNote(p, id)), savedClock: (t) => (c.held ? null : R.savedClock(t)), savedRev: R.savedRev, keepStart: (_s, facts) => { Object.assign(c.rec, JSON.parse(J(facts))); }, keepPicks: (_s, picks) => { c.rec.picks = JSON.parse(J(picks)); } });
  c.front = () => { w.provide({}); globalThis.vsOpsAsked = ops ? w.ops : null; };
  const hubOn = c.hubOn = () => SW.install(HUBS.create({ activeSessions: w.active, buffersDir: dir, ops: w.ops, patchMeta: (_sock, p) => { Object.assign(c.rec, JSON.parse(J(p))); }, along: () => c.shut || true, sessionsDir: dir, projectsDir: dir, procDir: dir, isClaude: async () => false, log: quietLog })); hubOn();
  const A = c.A = CID(), run = await w.open(await w.pageCreate(w.form({ ...PICK, permission: mode }, stated)), { id: false }), s = c.s = run.run.session; c.id = run.run.id; c.cli = run.cli;
  c.feed = async (...msgs) => { c.front(); await c.cli.feed(...msgs); await quiet(async () => { w.notify(); await tick(3); }); };
  c.says = (id, text = 'a word') => c.feed({ type: 'assistant', session_id: id, uuid: CID(), message: { id: `msg_${CID()}`, type: 'message', role: 'assistant', model: 'claude-opus-4-1', content: [{ type: 'text', text }] } });
  c.clear = (to, trigger = 'clear') => c.feed({ type: 'conversation_reset', session_id: W.heldIdOf(s) || (W.nobodyOf(s) || {}).named, new_conversation_id: to, trigger, uuid: CID() });
  /** …a mode, a model or an effort pressed in the window, as its program says yes to it · …and a person's yes to its plan, the run going on in `into` */
  c.press = (change) => quiet(async () => { c.front(); if ('permission' in change) { w.ops.modePressed(s, { mode: change.permission, ts: Date.now(), person: true }); s._permissionMode = change.permission; } else w.ops.handPick(s, change); await tick(3); });
  c.allows = (into) => quiet(async () => { c.front(); w.ops.planEnds(s, into, { t: Date.now() }); s._permissionMode = into; await tick(3); });
  c.opens = async () => { c.shut = ''; await quiet(async () => { c.front(); SW.current().payAll(); await tick(8); }); };   // (the next one can be left out now: an unlock)
  c.lifts = async () => { c.held = false; await quiet(async () => { c.front(); w.ops.settlePicks(); await tick(5); w.ops.settlePicks(); await tick(3); }); };
  /** …a mode or an effort that a person saves in Session Properties, for the next start of `id` alone · …and a Restart of the window on `id`, by what its page has saved → the mode and the effort its program is started with */
  const batches = R.stack.find((x) => x.route && x.route.path === '/api/user-state/batches' && x.route.methods.patch).route.stack[0], answer = { status: () => answer, json: () => answer }; let nth = 0;
  c.saves = (id, field, value) => quiet(async () => { c.front(); batches.handle({ body: { batches: [{ batch: `pageone:${++nth}`, age: 0, ops: [{ key: 'sessionConfigs', item: key(id), field, value }] }] }, query: {}, params: {}, headers: {} }, answer, () => { }); await tick(5); w.ops.settlePicks(); await tick(3); });
  c.restarts = async (id) => { c.front(); OPS.noteRun(w.active, c.id, s); w.active.delete(c.id); const { permission = '', effort = '' } = w.saved(key(id)), r = await quiet(() => w.H.create({ backend: 'claude', cwd: CWD, mode: 'chat', resume: true, resumeId: id, savedPicks: { permission, effort, account: '' }, permissionMode: permission || undefined, effort: effort || undefined, restartOf: { run: c.id } })); await quiet(() => tick(5)); const g = startOf(r); return g.none || [g.permission, g.effort]; };
  c.mode = (id) => savedMode(w.saved(key(id))) || null; c.at = (id) => { const x = w.saved(key(id)); return [x.permission || null, x.model || null, x.effort || null]; }; c.modes = (...ids) => ids.map(c.mode); c.holds = () => W.heldIdOf(s);
  await c.feed(w.init(A, { permissionMode: mode })); await c.says(A); return c;
}
const HOW = ['acceptEdits', PICK.model, PICK.effort];

say('— ① WHAT GOES ALONG AT THE FIRST WORD');
{
  const c = await chat(), X = CID(); await c.clear(X); const early = [c.holds() === X, c.at(X)]; await c.says(X);
  ok(same(early, [true, [null, null, null]]) && same(c.at(X), HOW) && same(c.at(c.A), HOW) && c.w.nameOf(key(X)) === NAME, 'the window holds the new conversation at once; nothing is saved with it before a word, and with the first one it has the mode, the model, the effort and the name of the one before', { early, X: c.at(X), A: c.at(c.A), name: c.w.nameOf(key(X)) });
  await c.press({ permission: 'default' }); await c.press({ effort: 'high' }); ok(same(c.at(X), ['default', PICK.model, 'high']) && same(c.at(c.A), HOW), 'what is pressed after that is the new one\'s alone: the one before keeps how it ran', { X: c.at(X), A: c.at(c.A) });
}

say('— ② A PRESS BY HAND BEFORE ANYBODY HAS SPOKEN TO THE NEXT ONE');
{
  const DEAF = () => OPSCUT("if (s._nextWaits === true) firstPrompt(s._webuiId || null, s);", '', 'a press is no word');
  const twice = async (o) => { const c = await chat(o), X = CID(), Y = CID(); await c.clear(X); await c.press({ permission: 'default' }); await c.clear(Y); await c.says(Y); return c.modes(c.A, X, Y); }, t1 = await twice(), t2 = await twice(DEAF());
  ok(same(t1, ['acceptEdits', 'default', 'default']) && t2[1] === null, 'a stricter mode is pressed and the chat is cleared once more before a word: the one it was pressed in has it, and the third one starts in it (RED, a press is no word to the one it is made in: nothing is saved with that one, and it opens in the instance\'s own)', { t1, t2 });
  const planned = async (o) => { const c = await chat(o), X = CID(); await c.clear(X); await c.press({ permission: 'plan' }); const mid = c.mode(X); await c.says(X); await c.allows('acceptEdits'); return [mid, ...c.modes(X, c.A)]; }, p1 = await planned(), p2 = await planned(DEAF());
  ok(same(p1, ['plan', 'acceptEdits', 'acceptEdits']) && p2[0] === null, 'a plan pressed right after the clear is saved with the new one at once, beside the mode of the one before, so the yes to it goes back to that one (RED, a press is no word: the list has nothing of it until somebody speaks)', { p1, p2 });
  const knob = async () => { const c = await chat(), X = CID(); await c.clear(X); await c.press({ model: 'haiku' }); return [c.at(X), c.s._nextWaits]; }, k = await knob(); ok(same(k, [['acceptEdits', 'haiku', PICK.effort], false]), 'a model pressed there: the same, and the new one is spoken to from then on', k);
}

say('— ③ A PLAN ACCEPTED WITH A FRESH START');
/** a plan is pressed in the first conversation and allowed; its program begins the next one, and says there which mode it goes on in */
const fresh = async (o = {}, into = 'acceptEdits') => { const c = await chat(o), X = CID(); await c.press({ permission: 'plan' }); c.s._planAllowed = Date.now(); await tick(2); await c.clear(X, 'plan_mode_exit'); c.mid = c.mode(X); await c.feed(c.w.init(X, { permissionMode: into })); c.X = X; return c; };
{
  const of = async (o, into) => { const c = await fresh(o, into); return [c.mid, ...c.modes(c.X, c.A)]; }, ALONE = () => OPSCUT('if (x) owesTo(s, x, \'said\',', 'if (false) owesTo(s, x, \'said\',', 'the yes is for the held one alone');
  const f1 = await of(), f2 = await of(ALONE()), f3 = await of({ mode: 'default' }, 'acceptEdits');
  ok(same(f1, ['plan', 'acceptEdits', 'acceptEdits']) && same(f2, ['plan', 'acceptEdits', 'plan']), 'the yes ends the plan for both, the new one goes on in the mode from before it (RED, it is said of the one the window holds alone: the one before starts in that plan for good)', { f1, f2 });
  ok(same(f3, ['plan', 'acceptEdits', 'acceptEdits']), 'a yes into another mode: that one, for both', f3);
  // …and a plan that goes on across a clear, allowed in the new one, is a yes to that one
  const later = async (o) => { const c = await chat(o), X = CID(); await c.press({ permission: 'plan' }); await c.clear(X); await tick(2); await c.says(X); await c.allows('acceptEdits'); return c.modes(X, c.A); }, l1 = await later(), l2 = await later(OPSCUT('x = left >= act.at ? ', 'x = true ? ', 'any yes is the one before s too'));
  ok(same(l1, ['acceptEdits', 'plan']) && same(l2, ['acceptEdits', 'acceptEdits']), 'a plan that was pressed before a clear and is allowed after it: the new one leaves it, and the one that was left in its plan opens in it still (RED, any yes is said to both)', { l1, l2 });
}

say('— ④ WHILE WHAT THE ONE BEFORE IS LEFT OUT OF WAITS FOR THE DISK');
{
  const NOBODY = { shut: 'EIO' }, LOST = () => OPSCUT('if (s._nobody) return true;', '', 'nothing is owed while it is nobody');
  const yes = async (o, into) => { const c = await fresh({ ...NOBODY, ...o }, into), no = c.holds(); await c.opens(); return [no, c.holds() === c.X, ...c.modes(c.X, c.A), ((c.s._savedAtStart || {}).yes || {}).mode || null]; }, y1 = await yes(), y2 = await yes({ mode: 'default' }, 'acceptEdits'), y3 = await yes(LOST());
  ok(same(y1.slice(0, 4), [null, true, 'acceptEdits', 'acceptEdits']) && same(y2, [null, true, 'acceptEdits', 'acceptEdits', 'acceptEdits']) && y3[2] === 'plan', 'the yes is heard while the chat is nobody: it is owed, and ends the plan of the new one as that is taken; the run\'s own note keeps a yes into another mode (RED, it is dropped: the new one starts in plan for good)', { y1, y2, y3 });
  const pressed = async (o) => { const c = await chat({ ...NOBODY, ...o }), X = CID(); await c.clear(X); await c.press({ permission: 'default' }); await c.press({ effort: 'high' }); const rec = c.rec.picks; await c.opens(); return { now: [c.holds() === X, c.at(X), c.s._nextWaits === true, c.mode(c.A)], rec }; }, d1 = await pressed(), d2 = await pressed(OPSCUT('{ over: [], ...gives, ...pressed }', '{ over: [], ...gives }', 'what was pressed is forgotten'));
  ok(same(d1.now, [true, ['default', PICK.model, 'high'], false, 'acceptEdits']) && same([d1.rec.permission, d1.rec.effort, d1.rec.over], ['default', 'high', ['permission', 'effort']]) && d2.now[1][0] === 'acceptEdits', 'a mode and an effort pressed then stand in the window\'s record, and go to the new one as it is taken, over what comes along from the one before (RED, forgotten as it is taken: the wider mode is what it has)', { d1, d2 });
  // …and one that the window never takes has them too: cleared once more, its window closed, the hub started anew
  const never = async (o) => { const c = await chat({ ...NOBODY, ...o }), X = CID(), Y = CID(); await c.clear(X); await c.press({ permission: 'default' }); await c.clear(Y); await c.opens(); await c.says(Y); return c.modes(X, Y); }, n1 = await never(), n2 = await never(HUBCUT('    if (pressed) ops.pressedLeft(s, x);\n', '', 'what was pressed goes to nobody'));
  ok(same(n1, ['default', 'default']) && same(n2.slice(0, 1), ['acceptEdits']), 'cleared once more before it could be taken: both that one and the one after it have the mode that was pressed (RED, nobody lays it there: the one in between opens in the wider one)', { n1, n2 });
  const shut = await (async () => { const c = await chat(NOBODY), X = CID(); await c.clear(X); await c.press({ permission: 'default' }); await quiet(async () => { c.front(); SW.current().ended(c.id, c.s); await tick(3); }); return c.at(X); })(); ok(same(shut, ['default', PICK.model, PICK.effort]), 'its window is closed before that: the conversation it waited for opens in the mode that was pressed', shut);
  const boot = await (async () => { const c = await chat(NOBODY), X = CID(); await c.clear(X); await c.press({ permission: 'default' }); const m = c.rec, t = { ...c.s, _nobody: null, _picks: m.picks, _savedAtStart: m.savedAtStart || null, _letGoThreads: m.letGoThreads, _letGoAt: m.letGoAt, claudeSessionId: m.claudeSessionId, backendSessionId: m.backendSessionId }; Object.assign(t, W.standingBack(t, m)); c.w.active.set(c.id, t); c.hubOn(); await c.opens(); return [W.heldIdOf(t) === X, c.at(X)]; })();
  ok(same(boot, [true, ['default', PICK.model, PICK.effort]]), 'the hub is started anew before that: by the window\'s record the new one is taken, with the mode that was pressed', boot);
}

say('— ⑤ WHILE THE LIST TAKES NOTHING');
{
  const press = async (o) => { const c = await chat(o), X = CID(); c.held = true; await c.clear(X); await c.press({ permission: 'default' }); await c.says(X); await c.lifts(); return [c.at(X), c.mode(c.A), c.w.nameOf(key(X))]; }, h1 = await press(), h2 = await press(OPSCUT('{ over: [], ...gives, ...pressed }', 'gives', 'the press lands as a start s own'));
  ok(same(h1, [['default', PICK.model, PICK.effort], 'acceptEdits', NAME]) && h2[0][0] === 'acceptEdits', 'a stricter mode pressed after the clear while the list is held: as the hold lifts it goes over what comes along (RED, it is owed as something the start stated: the place is taken by then, and the press is lost)', { h1, h2 });
  const own = async (o) => { const c = await chat(o), X = CID(); c.held = true; await c.press({ permission: 'default' }); await c.clear(X); const waits = c.s._nextWaits === true; await c.lifts(); const mid = c.modes(c.A, X); await c.says(X); return [waits, ...mid, c.mode(X)]; }, o1 = await own();
  ok(same(o1, [true, 'default', null, 'default']), 'one that was pressed BEFORE the clear, and that the list has not taken yet, is the one before\'s: that one has it at the lift, the new one waits for its first word and has it then', o1);
  const named = async (o) => { const c = await chat({ held: true, stated: [], shut: 'EIO', ...o }), X = CID(); await c.clear(X); await c.press({ permission: 'default' }); await c.lifts(); await c.opens(); await c.says(X); return [c.holds() === X, c.mode(X), c.w.nameOf(key(c.A))]; }, a1 = await named(), a2 = await named(HUBCUT("each('what it still owed', () => ops.owesNone(s));", '{ }', 'the start s own words stay owed'));
  ok(same(a1, [true, 'default', NAME]) && a2[1] !== 'default', 'the chat was started with a name alone while the list was held, and a mode is pressed while it is nobody: the name is the one before\'s, the press the new one\'s (RED, what the start stated stays owed by the window: the press is laid among those words, and is lost as the new one is taken)', { a1, a2 });
  const start = async (o) => { const c = await chat({ held: true, stated: ['model', 'effort'], ...o }), X = CID(); await c.clear(X); await c.lifts(); await c.says(X); return [c.at(c.A), c.at(X)]; }, s1 = await start(), s2 = await start(OPSCUT('!p.permission && !p.model && !p.effort && !p.tools', '!p.permission && !p.tools', 'a mode alone is owed'));
  ok(same(s1, [[null, PICK.model, PICK.effort], [null, PICK.model, PICK.effort]]) && same(s2[0], [null, null, null]), 'the chat was started on a model and an effort while the list was held, and cleared before the lift: both conversations have them (RED, only a mode is handed on: the first one has none)', { s1, s2 });
}
say('— ⑥ WHAT A PERSON SAVED FOR THE NEXT START ALONE');
{
  // the run goes on in «acceptEdits»; a stricter mode is saved with its conversation, for the next start. A Restart lands on it, whichever conversation the window has by then
  const DEAF = () => HUBCUT('ops.knobsNoted(s, x) || waitsOn(before, saved)', 'null', 'nobody says that it waits'), EFFORT = PICK.effort;
  const of = async (o, ...steps) => { const c = await chat(o), X = CID(), Y = CID(); await c.saves(c.A, 'permission', 'default'); for (const step of steps) await step(c, X, Y); return c.restarts(c.holds()); };
  const CLEAR = (c, X) => c.clear(X), WORD = (c) => c.says(c.holds()), AGAIN = (c, _X, Y) => c.clear(Y), OPENS = (c) => c.opens(), SHUT = { shut: 'EIO' };
  const none = await of({}), word = await of({}, CLEAR, WORD), before = await of({}, CLEAR), red1 = await of(DEAF(), CLEAR, WORD), red2 = await of(DEAF(), CLEAR);
  ok([none, word, before].every((x) => same(x, ['default', EFFORT])) && [red1, red2].every((x) => same(x, ['acceptEdits', EFFORT])), 'a stricter mode saved for the next start, and the chat is cleared: its Restart comes in that mode, behind the first word and before it, as with no clear at all (RED twice, nobody says that it waits: it comes back in the wider mode of the run)', { none, word, before, red1, red2 });
  const twice = await of({}, CLEAR, AGAIN, WORD), red3 = await of(HUBCUT(' || waitsOn(before, saved)', '', 'it is not handed on'), CLEAR, AGAIN, WORD), nobody = await of(SHUT, CLEAR, AGAIN, OPENS, WORD), waits = await of(SHUT, CLEAR, OPENS);
  ok([twice, nobody, waits].every((x) => same(x, ['default', EFFORT])) && same(red3, ['acceptEdits', EFFORT]), 'cleared twice with no word between, and cleared while the chat is nobody: the same (RED, the one in between does not hand it on)', { twice, red3, nobody, waits });
  const since = await of({}, CLEAR, WORD, (c) => c.press({ permission: 'acceptEdits' })), own = await of({}, CLEAR, WORD, (c, X) => c.saves(X, 'permission', 'plan'));
  ok(same(since, ['acceptEdits', EFFORT]) && same(own, ['plan', EFFORT]), 'a mode pressed in the new one is the later word, and so is one saved with it', { since, own });
  // WIDER DOES NOT GO ALONG (主开发 r17375): what waits for the start of that conversation opens no other one
  const wide = async (o, ...steps) => { const c = await chat({ mode: 'default', ...o }), X = CID(); await c.saves(c.A, 'permission', 'acceptEdits'); for (const step of steps) await step(c, X); return c.restarts(c.holds()); }, w0 = await wide({}), w1 = await wide({}, CLEAR, WORD), w2 = await wide({}, CLEAR), w3 = await wide(OPSCUT("inOrder(program, saved, run.permission || '') > 0 ? {} : { permission }", '{ permission }', 'a wider one waits too'), CLEAR, WORD);
  ok(same(w0, ['acceptEdits', EFFORT]) && [w1, w2].every((x) => same(x, ['default', EFFORT])) && same(w3, ['acceptEdits', EFFORT]), 'a WIDER one saved for the next start is that conversation\'s: its own Restart has it, the Restart behind a clear stays in the mode of the run (RED, it waits as a stricter one does)', { w0, w1, w2, w3 });
  const effort = async (...steps) => { const c = await chat(), X = CID(); await c.saves(c.A, 'effort', 'high'); for (const step of steps) await step(c, X); return c.restarts(c.holds()); }, e1 = await effort(), e2 = await effort(CLEAR, WORD), e3 = await effort(CLEAR);
  ok([e1, e2, e3].every((x) => same(x, ['acceptEdits', 'high'])), 'an effort saved for the next start goes along the same way', { e1, e2, e3 });
  const kept = await (async () => { const c = await chat(), X = CID(); await c.saves(c.A, 'permission', 'default'); await c.clear(X); const { takes, stood } = c.rec.savedAtStart || {}; return [takes === c.A, (stood || {}).noted || null]; })(); ok(same(kept, [true, { permission: 'acceptEdits' }]), 'and the window\'s record says it, for a hub that is started in between', kept);
}
say('— ⑦ A RESTART PRESSED ON A PAGE THAT HAS NOT HEARD OF THE CLEAR (one of the release before asks nobody first)');
{
  // what such a page sends: the end of the window in two frames of one press, the first alone with the conversation it thinks the window has, and then the start of that conversation, with the window it ended
  const DOOR = (from, to, why) => cut('src/ws-handler.js', from, to, why), CREATE = (from, to, why) => cut('src/ws-create.js', from, to, why), WENT = /This chat has just begun a new conversation\. Press again to act on that one\./;
  const cleared = async (o) => { const c = await chat(o), X = CID(); await c.clear(X); await c.says(X); return { c, X }; };
  const heard = (door) => door.said.map((t) => JSON.parse(t));   // (an end asks the computer for its processes first: each frame has its answer, sooner or later)
  // `saw`: a page of now, whose second frame says which conversation the press is for as well · `lost`: the first frame went with its socket, and the second is sent again alone
  const press = async (c, door, names, { saw = false, lost = false } = {}) => { const press = CID().slice(-9), ended = () => heard(door).filter((m) => m.type === 'killed').length, want = ended() + (lost ? 1 : 2); c.front(); await quiet(async () => { if (!lost) { door.send({ type: 'kill', sessionId: c.id, press, ...(names ? { backendSessionId: names } : {}) }); await tick(3); } door.send({ type: 'kill', sessionId: c.id, press, ...(saw && names ? { saw: names } : {}) }); for (const end = Date.now() + 60000; ended() < want && Date.now() < end;) await tick(2); }); return heard(door); };
  const ends = async (named, changed, how) => { const { c, X } = await cleared(), said = await press(c, changed ? wsDoor(c.w.active, changed) : c.w.door, named === 'before' ? c.A : named === 'now' ? X : null, how); return { lives: c.w.active.has(c.id), answers: said.filter((m) => m.type === 'killed' && m.sessionId === c.id).map((m) => [m.ok !== false, m.reason || null]), told: said.filter((m) => m.type === 'server-notice' && WENT.test(m.text)).length, c, X }; };
  const old = await ends('before'), now = await ends('now'), plain = await ends(null);
  ok(old.lives === true && same(old.answers, [[false, 'went-on'], [false, 'went-on']]) && old.told === 1, 'a restart that names the conversation the window has let go ends nothing, at neither of its two frames, and the page is told so once', [old.lives, old.answers, old.told]);
  ok(!now.lives && !plain.lives && now.told + plain.told === 0, 'one that names the conversation the window runs ends it; and so does a plain Terminate, which names none', [now.lives, now.answers, plain.lives, plain.answers]);
  const r1 = await ends('before', DOOR('if (pressedOnLeft(data)) break;', '', 'the door asks nothing')), r2 = await ends('before', DOOR('heard = !!press && leftPresses.has(press);', 'heard = false;', 'the second frame is anybody s'));
  ok(!r1.lives && !r2.lives, 'RED twice (the door asks nothing; the second frame of the press is taken for a Terminate): the new conversation is ended', [r1.lives, r2.lives]);
  const both = await ends('before', null, { saw: true }), alone = await ends('before', null, { saw: true, lost: true }), unread = await ends('before', DOOR('data.backendSessionId || data.saw', 'data.backendSessionId', 'the second frame s word is not read'), { saw: true, lost: true });
  ok(both.lives && both.told === 1 && same(both.answers, old.answers) && alone.lives && alone.told === 1 && same(alone.answers, [[false, 'went-on']]) && !unread.lives, 'a page whose socket died under the press sends the second frame again, alone: it says which conversation the press was for, so nothing ends, and the page is told once either way (RED, that word is not read: the new conversation is ended)', { both: both.answers, alone: [alone.lives, alone.answers, alone.told], unread: unread.lives });
  // …in the moment behind a start of the hub, too: it knows from the program's lock that the chat went on, and the window still goes by the one before. `held`: another window holds that one, so this one never will
  const moment = async (changed, { held = false } = {}) => { const c = await chat(), X = CID(); c.s._cliSaidId = null; c.s._lockSaidId = X; if (held) c.w.active.set('w-other', { backend: 'claude', mode: 'chat', claudeSessionId: X, backendSessionId: X, clients: new Map() }); const said = await press(c, changed ? wsDoor(c.w.active, changed) : c.w.door, c.A, { saw: true }); return [c.w.active.has(c.id), said.filter((m) => m.type === 'killed' && m.reason === 'went-on').length]; };
  const n1 = await moment(), n2 = await moment(null, { held: true }), n3 = await moment(DOOR("require('./server/window-standing.js').current().goesYet(data.sessionId, s)", 'false', 'the step is not known'));
  ok(same([n1, n2, n3], [[true, 2], [false, 0], [false, 0]]), 'pressed in the moment behind a start of the hub, before the window has taken the step: nothing ends either; where the window never takes it, the restart goes on as ever (RED, the step is not counted: the new conversation is ended)', { n1, n2, n3 });
  // …and the start that follows it. `first`: what happens before that start arrives · `names`: the window it ended
  const starts = async (changed, { id = 'before', first = null, names = true, ...o } = {}) => { const { c, X } = await cleared(o); if (first) await first(c); const was = c.w.active.size, sent = []; c.front(); await quiet(() => creator(c.w.active, changed || undefined).handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', reqId: 'r-7', backend: 'claude', cwd: CWD, mode: 'chat', resume: true, resumeId: id === 'before' ? c.A : X, ...(names ? { restartOf: { run: c.id } } : {}) })); return { made: c.w.active.size - was, over: !c.w.active.has(c.id), answer: sent.filter((m) => m.type === 'error').map((m) => [m.code, m.existingId === c.id]) }; };
  const s1 = await starts(), s2 = await starts(CREATE("past = run ? STANDING.current().wentPast(run, String(data.resumeId)) : '';", "past = '';", 'the start asks nothing'));
  ok(same(s1, { made: 0, over: false, answer: [['resume-already-live', true]] }), 'the start it asks for begins no program: the answer names the window, which lives on, and the page shows it', s1);
  ok(s2.made === 1, 'RED (the start asks nothing): the conversation that was cleared is back, beside the new one', s2);
  // …which arrives once the window is over: that page starts what it knows a moment behind the window's end, whoever ended it (the person pressed again, as told, or pressed Terminate); and an older page's lost first frame ends the window itself
  const twice = async (c) => { await press(c, c.w.door, c.A); await press(c, c.w.door, null); }, lost = (c) => press(c, c.w.door, c.A, { lost: true }), NONE = [['went-on', false]];
  const o1 = await starts(null, { first: twice }), o2 = await starts(null, { first: lost }), o3 = await starts(null, { first: twice, ...HUBCUT('if (ids.length) { OVER.delete(id);', 'if (false) { OVER.delete(id);', 'an ended window is forgotten') }), o4 = await starts(null, { first: twice, names: false }), o5 = await starts(null, { first: twice, id: 'now' });
  ok([o1, o2].every((x) => same(x, { made: 0, over: true, answer: NONE })) && o3.over && o3.made === 1, 'the window has ended before that start arrives, by a second press or by the lost frame of an older page: the cleared conversation is not started, and why is said (RED, an ended window is forgotten: it is back)', { o1, o2, o3 });
  ok(o4.made === 1 && o5.made === 1 && !o4.answer.length && !o5.answer.length, 'a Resume of that conversation, which names no window, starts it; and so does the Restart of the new one', { o4, o5 });
  let clock = 1e12; const live = new Map(), hub = SW.create({ activeSessions: live, buffersDir: '/none', ops: OPS, patchMeta() { }, log: quietLog, now: () => clock }), ids = Array.from({ length: 65 }, () => [CID(), CID()]);
  ids.forEach(([a, x], i) => { const s = { backend: 'claude', mode: 'chat', claudeSessionId: x, _letGoThreads: [a] }; live.set('w' + i, s); hub.ended('w' + i, s); live.delete('w' + i); }); const at = (i) => [hub.wentPast('w' + i, ids[i][0]), hub.wentPast('w' + i, ids[i][1])], soon = [at(0), at(1), at(64)]; clock += 60000; ok(same([...soon, at(64)], [['', ''], ['over', ''], ['over', ''], ['', '']]), 'it is known for a minute, of the last sixty-four windows, and never of the conversation the window ended with', { soon, later: at(64) });
  // a window that goes by that one again, or was never cleared, is ended as ever
  const H = (s, id) => W.hasLeft(s, id), A = CID(), X = CID(), win = { backend: 'claude', mode: 'chat', claudeSessionId: X, _letGoThreads: [A] };
  ok(H(win, A) === true && [H(win, X), H({ ...win, _letGoThreads: [] }, A), H({ ...win, claudeSessionId: A }, A), H({ ...win, claudeSessionId: null, _nobody: { named: A, was: null } }, A), H({ ...win, backend: 'codex' }, A), H(win, 'no id: at all')].every((x) => x === false), 'only one that the window let go, and does not go by again, of a program that can go on by itself');
  // a branch on a paired machine: only a terminal's was ever served by its window's name for good (row B-f7b2), a chat's stream tells its own id
  const branch = { backend: 'claude', mode: 'chat', host: 'h-1', _forkSourceId: CID(), claudeSessionId: X }, there = { ...branch, mode: 'terminal' }, left = { begun: true };
  ok(W.rightsOf(branch, left) === 'its' && W.copyNoted(branch) === null && W.rightsOf(there, left) === 'none' && W.copyNoted(there).copy === true, 'what stands under the name of a chat that began as a branch on a paired machine goes with the one it leaves, and nothing is noted on it; a terminal\'s goes by its own rule', [W.rightsOf(branch, left), W.copyNoted(branch), W.rightsOf(there, left)]);
}
SW.install(null); globalThis.vsOpsAsked = null; OPS.provide({});
report();
