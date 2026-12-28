#!/usr/bin/env node
// test-pool-signin-refused.mjs — A CODEX ACCOUNT WHOSE SIGN-IN IS DEAD, IN A POOL WITH ANOTHER ONE THAT STANDS READY (row B-8764, 主开发 r18762 (B), lane bl-fleet).
//
// The refusal was told in one event and did nothing else: the account stayed the pool's choice, and turn after turn failed on it. A turn that ENDS on its sign-in, by the
// vendor's typed word, sets the account aside now as Claude's is, and the pool goes on with a healthy member. Every scene comes in through the real reader of Codex's records.
//   ① the pool goes on: the default, the conversation, whoever else ran on it and was in no turn; nothing is sent again and nothing is continued
//   ② what is no such word moves nothing: an error that is tried again, a plain 401, the sentences beside the word, a model refused, a record that comes late
//   ③ ONE REFUSAL, ONE MOVE, AND AN END: two members that both refuse, three of them, a second conversation taken along; ④ a turn served in between ends the row
//   ⑤ who pays is the pool's setting; ⑥ a person's pin stays, a running turn is not cut (nor a terminal, which tells none), whoever runs elsewhere is left alone
//   ⑦ one heard later goes where the pool went
//   ⑧ signed in again: back at once, on the row too; ⑨ behind the ten minutes the pool does not go back by itself; ⑩ a turn served there takes the refusal back
//   ⑪ whose word it is: the wrapper's one record that ends a turn, and the harnesses that say nothing
// (Where the hub keeps what it knows and a move lands later: test-pool-signin-landing.)
import { anchored } from './scratch.mjs';
import { ck, end, world, ended, served, later, now, tick, said, events, words, read, require, REPO, M, ENG, ENGINE, engText, harnessOf, listHarnesses, SERVES, ASIDE } from './lib/signin-refused-world.mjs';
import path from 'node:path';
const { tokenTieOf } = require(path.join(REPO, 'src/login-tie.js')), PA = require(path.join(REPO, 'src/account-pool-auto.js'));
const J = JSON.stringify, REFUSED = () => ended('unauthorized', 'Your access could not be refreshed.');
const copy = (tag, ...edits) => M.load(ENG, edits.reduce((t, [from, to]) => anchored(t, from, to, tag), engText), tag.replace(/\W+/g, '-'));

// ── ① the pool goes on ──
const goesOn = async (E = ENGINE, o = {}) => {
  const w = await world('codex', { E, ...o }), a = w.talk('A'), idle = w.talk('A'), before = [w.now('A'), w.def()].join(' · ');
  await a.hears({ type: 'event_msg', timestamp: new Date(Date.now()).toISOString(), payload: { type: 'task_started', turn_id: 'turn-1' } }, REFUSED());
  return { w, a, idle, before, aside: w.now('A'), def: w.def(), asked: a.asked(), along: idle.asked() };
};
{ const r = await goesOn();
  ck('① a turn that ended on its sign-in: the account is set aside, the pool\'s default goes to the healthy member, its page is asked once to start the conversation anew, and one that ran on it idle goes along', r.before === `${SERVES} · A` && r.aside === ASIDE && r.def === 'B' && r.asked === 1 && r.along === 1, { ...r, w: undefined, a: undefined, idle: undefined });
  ck('① nothing is sent again and nothing is continued: not a line into the program, no continue armed', r.a.wrote.length === 0 && r.idle.wrote.length === 0 && r.w.armed.length === 0, { wrote: r.a.wrote, armed: r.w.armed.length });
  const n = r.w.saidOf('moved');
  ck('① it is said once, with where the pool goes and what to do; the account\'s row says that its sign-in was refused, and the list was told', n.length === 1 && n[0].text === 'Pool "made-up-pool": the sign-in of made-up-A was refused, so the pool goes on with made-up-B. Sign in again on made-up-A in Manage Agents.' && !n[0].journal.includes('made-up') && r.w.refusedRow('A') && !r.w.refusedRow('B'), { n, row: r.w.refusedRow('A') });
  const b = await r.a.again(); await b.hears(served());
  ck('① …and on the other account its next turn is served', b.s._heldPoolMember === r.w.id.B && r.w.now('B') === SERVES && r.w.def() === 'B');
  const red = await goesOn(copy('the release: told, and nothing more', [" === 'refused') noteSignInRefused(session);", " === 'refused') { /* the release */ }"]));
  ck('① RED CONTROL: told in an event and nothing more (the release) the dead account stays the pool\'s choice', red.aside === SERVES && red.def === 'A' && red.asked === 0 && !red.w.refusedRow('A'), { aside: red.aside, def: red.def, asked: red.asked }); }

// ── ② what is no such word ──
{ const MODEL = JSON.stringify({ type: 'error', status: 400, error: { type: 'invalid_request_error', code: 'model_not_available', message: 'The model made-up-model is not available.' } });
  const noEnd = REFUSED(); delete noEnd.payload.turn_id;
  const late = REFUSED(); late.timestamp = new Date(Date.now() - 3 * 3600e3).toISOString();
  const cases = [['the error beside it, which may be tried again', noEnd], ['one the program says it will try again', ended('unauthorized', 'x', { willRetry: true })], ['a plain 401', ended({ httpConnectionFailed: { httpStatusCode: 401 } }, 'unexpected status 401 Unauthorized')],
    ['the sentences beside the word', ended('other', 'Forbidden: insufficient permissions, not logged in, the token has expired')], ['a model refused', ended('badRequest', MODEL)], ['the overloaded model', ended('serverOverloaded', 'x')], ['no word at all', ended(null, '401 Unauthorized')], ['a record that comes three hours late', late]];
  const moved = [];
  for (const [name, rec] of cases) { const w = await world('codex'), a = w.talk('A'); await a.hears(rec); if (w.now('A') !== SERVES || w.def() !== 'A' || a.asked() || w.refusedRow('A')) moved.push(name); }
  const w = await world('codex'), a = w.talk('A'); await a.hears(noEnd); const first = [w.def(), a.asked()].join(); await a.hears(REFUSED());
  ck(`② ${cases.length} others set nobody aside and move nothing: ${cases.map(([n]) => n).join('; ')}`, moved.length === 0, moved);
  ck('② …and where the same error comes twice, first as it may be tried again and then as the turn\'s end, the end alone moves, once', first === 'A,0' && w.def() === 'B' && a.asked() === 1, { first, def: w.def(), asked: a.asked() });
  const q = harnessOf('codex').quota, word = q.signInWord;
  try { q.signInWord = (r) => (q.classifyAuthFailure({ codexErrorInfo: r && r.codexErrorInfo, message: String((r && r.error) || '') }) ? 'refused' : null);
    const m = []; for (const [name, rec] of cases) { const x = await world('codex'), y = x.talk('A'); await y.hears(rec); if (x.def() !== 'A') m.push(name); }
    ck('② RED CONTROL: read by the wide pattern, the sentences, a plain 401 and the error that may be tried again each move the pool', ['the error beside it, which may be tried again', 'a plain 401', 'the sentences beside the word'].every((n) => m.includes(n)), m);
  } finally { q.signInWord = word; } }

// ── ③ one refusal, one move, and an end ──
const row3 = async (tags, E = ENGINE, o = {}) => {
  const w = await world('codex', { tags, E, ...o }), at = [], talks = [w.talk('A')];
  for (let i = 0; i < 4; i++) { const t = talks.at(-1), n0 = t.asked(); await t.hears(REFUSED()); const moved = t.asked() > n0; at.push(`${w.tagOf(t.s._heldPoolMember)}${moved ? ' → ' + w.def() : ' stays'}`); if (!moved) break; talks.push(await t.again()); }
  return { w, at: at.join(', '), def: w.def(), last: talks.at(-1), aside: tags.split('').filter((t) => w.now(t) === ASIDE).join('') };
};
/** …and what holds beside it (the restart door, and who goes along with a move: nobody is carried onto a refused account), taken out as well where a copy shows what comes of it */
const DOORS = [['    if (!byHand && signInStillRefused(landsOn)) {', '    if (false) {'], ['      if (signInStillRefused(on)) return;', '      if (false) return;']];
const NO_END = ['    if (!behind && (held || (key && _refusalCarried.has(key)))) return', '    if (false) return'];
{ const two = await row3('AB'), three = await row3('ABC');
  ck('③ two members that both refuse: the conversation goes from the first to the second and stays there; the second is set aside too, and nobody goes back to the first', two.at === 'A → B, B stays' && two.def === 'B' && two.w.saidOf('stays').length === 1 && two.w.refusedRow('A') && two.w.refusedRow('B'), { at: two.at, def: two.def, stays: two.w.saidOf('stays').length });
  ck('③ three that all refuse: it is not carried on to the third, which nobody asked; said once, with what to do', three.at === 'A → B, B stays' && three.aside === 'AB' && three.def === 'B' && three.w.saidOf('stays').length === 1 && /sign-in of made-up-B was refused too, right after another account’s/.test(three.w.saidOf('stays')[0].text), { at: three.at, aside: three.aside });
  await three.last.hears(REFUSED()); await three.last.hears(REFUSED());
  ck('③ …and the person\'s next tries there say nothing anew and move nothing', three.w.saidOf('stays').length === 1 && three.last.asked() === 0 && three.w.def() === 'B', three.w.saidOf('stays').length);
  const red = await row3('ABC', copy('no end to the row', NO_END));
  ck('③ RED CONTROL: without that end it is carried from account to account', red.at.startsWith('A → B, B → C'), red.at);
  const ring = await row3('AB', copy('the escape too', NO_END, [' && !memberAuthFailed(m.id) && !signInStillRefused(m.id) && sameProvider(', ' && sameProvider('], ...DOORS));
  ck('③ RED CONTROL: with the lists\' own escape as well («every member marked, so the marks are wrong») two members send it back and forth', ring.at.startsWith('A → B, B → A'), ring.at);
  const w = await world('codex', { tags: 'ABC' }), a = w.talk('A'), other = w.talk('A', { name: 'Another Talk' }); await a.hears(REFUSED()); const other2 = await other.again(); await other2.hears(REFUSED());
  ck('③ a second conversation, taken along by the first one\'s refusal and refused there at its own first turn, goes no further either', w.def() === 'B' && other2.asked() === 0 && w.now('C') === SERVES, { def: w.def(), asked: other2.asked() }); }

// …and no other road undoes the end: the pool's own pass by the person's order, and the next refusal behind the ten minutes
const passAfter = async (ms, E = ENGINE) => { const w = await world('codex', { order: 'AB', E }), a = w.talk('A'); await a.hears(REFUSED()); const b = await a.again(); await b.hears(REFUSED()); await later(ms); w.freshReads(); await tick(); w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }); await tick(); const pass = [w.def(), b.asked()].join(); await b.hears(REFUSED()); const out = { pass, then: [w.def(), b.asked()].join() }; now(); return out; };
{ const four = await passAfter(4 * 60e3), eleven = await passAfter(11 * 60e3), red4 = await passAfter(4 * 60e3, copy('the pass takes the lists as they are', ['const members = neverRefused(switchCandidates(poolId), currentId);', 'const members = switchCandidates(poolId);'], ...DOORS)), red11 = await passAfter(11 * 60e3, copy('behind the ten minutes any member will do', [' && !memberAuthFailed(m.id) && !signInStillRefused(m.id) && sameProvider(', ' && !memberAuthFailed(m.id) && sameProvider('], ...DOORS));
  ck('③ a pool in the person\'s own order, both refused: neither its pass, four minutes later or eleven, nor the next refusal goes back onto the first', four.pass === 'B,0' && four.then === 'B,0' && eleven.pass === 'B,0' && eleven.then === 'B,0', { four, eleven });
  ck('③ RED CONTROLS: the pass that takes the lists as they are goes back by the order; and a refusal past the ten minutes that takes any member goes back too', red4.pass.startsWith('A,') && red4.then === 'A,1' && red11.then === 'A,1', { red4, red11 }); }

// ── ④ a turn served in between ──
const between = async (E = ENGINE) => { const w = await world('codex', { tags: 'ABC', E }), a = w.talk('A'); await a.hears(REFUSED()); const b = await a.again(); await b.hears(served()); await b.hears(REFUSED()); return { def: w.def(), asked: b.asked() }; };
{ const r = await between(), red = await between(copy('a served turn is not heard', ['  if (rec) noteSignInServed(session, rec);', '']));
  ck('④ a turn served on the second account ends the row: a refusal there after it is a first one again, and the pool goes on to the third', r.def === 'C' && r.asked === 1, r);
  ck('④ RED CONTROL: where the served turn is not heard, it stays', red.def === 'B' && red.asked === 0, red);
  const w = await world('codex', { tags: 'ABC' }), a = w.talk('A'); await a.hears(REFUSED()); const b = await a.again(); await later(10 * 60e3 + 5e3); w.freshReads(); await tick(); await b.hears(REFUSED());
  ck('④ …and so do ten minutes', w.def() === 'C' && b.asked() === 1, { def: w.def(), asked: b.asked() }); now(); }

// ── ⑤ who pays ──
{ const at = async (o, on = 'A') => { const w = await world('codex', o), a = w.talk('A'); if (on !== 'A') { w.am.setPoolTarget(w.P, w.id[on]); await tick(); } await a.hears(REFUSED()); return { def: w.def(), asked: a.asked(), waits: w.saidOf('waits').length, aside: w.now('A') === ASIDE, why: w.why(a).join(' | ') }; };
  const stays = await at({ never: true, reads: { B: 'pays' } }), free = await at({ tags: 'ABC', never: true, reads: { B: 'pays' } }), may = await at({ reads: { B: 'pays' }, settings: { 'spend.allowOverageTurns': true } }), guard = await at({ reads: { B: 'pays' } }), there = await at({ never: true, reads: { B: 'pays' } }, 'B'), spent = await at({ reads: { B: 'spent' } });
  ck('⑤ a pool that never pays beyond its plans: the one member left bills, so nothing moves and that is said once; with one more that bills nothing it goes there', stays.def === 'A' && stays.asked === 0 && stays.waits === 1 && stays.aside && free.def === 'C' && free.asked === 1, { stays, free });
  ck('⑤ …also where the pool\'s default stands on the member that bills already', there.def === 'B' && there.asked === 0 && there.waits === 1, there);
  ck('⑤ CONTROL: the same member where the pool may pay is taken; and the conversation\'s own restart, which nobody pressed, asks the spending guard as ever: while that account bills paid use it waits, by that name', may.def === 'B' && may.asked === 1 && guard.def === 'B' && guard.asked === 0 && guard.why.includes('overage-in-use'), { may, guard });
  ck('⑤ a member whose week is used up is no healthy one: nobody is sent there', spent.def === 'A' && spent.asked === 0 && spent.aside, spent);
  const credits = await at({ reads: { B: 'credits' } }), kept = await at({ never: true, reads: { B: 'credits' } }), before = await at({ tags: 'ABC', reads: { B: 'credits' } });
  ck('⑤ …but one that may go on for pay is taken where the pool may pay and no other can, and named where it may not', credits.def === 'B' && credits.asked === 1 && kept.def === 'A' && kept.waits === 1 && before.def === 'C', { credits, kept, before });
  const red = await at({ reads: { B: 'credits' }, E: copy('such a one is no member', ['free.length ? free : sound.filter((m) => (creditsMemberIds([m]) || new Set()).has(m.id));', 'free;']) });
  ck('⑤ RED CONTROL: were it not asked for, the pool would stay on the dead account though it may pay', red.def === 'A' && red.asked === 0, red);
  const own = async (E = ENGINE) => { const w = await world('codex', { tags: 'ABC', reads: { C: 'credits' }, E }), a = w.talk('A'); w.failedAt.set(a.sid, ['B']); await a.hears(REFUSED()); return { def: w.def(), asked: a.asked() }; };
  const plan = await own(), bills = await own(copy('this conversation alone is asked', ['can.length ? can : free.length ? free : sound.filter(', 'can.length ? can : sound.filter(']));
  ck('⑤ a member inside its plan that cannot serve this one conversation (its own limit there) is still where the pool goes, before one that bills', plan.def === 'B' && plan.asked === 1, plan);
  ck('⑤ RED CONTROL: asked for this conversation alone, the whole pool would go onto the one that bills', bills.def === 'C', bills); }

// ── ⑥ whom it leaves alone ──
{ const w = await world('codex', { tags: 'ABC' }), a = w.talk('A'), pinned = w.talk('A', { name: 'Pinned Talk' }), busy = w.talk('A', { busy: true }), away = w.talk('C'), term = w.talk('A', { mode: 'terminal' }); w.eng.setConversationPin(pinned.sid, w.id.A);
  await a.hears(REFUSED());
  ck('⑥ the pool goes on, and leaves four alone: one that a person pinned to the refused account, one whose turn runs, a terminal, which tells nobody whether a turn runs in it, one that runs on another account', w.def() !== 'A' && a.asked() === 1 && pinned.asked() === 0 && busy.asked() === 0 && term.asked() === 0 && away.asked() === 0, { def: w.def(), pinned: pinned.asked(), busy: busy.asked(), term: term.asked(), away: away.asked() });
  { const E = copy('whoever runs there goes along', ["(id2 !== sid && (def !== from || s2.mode !== 'chat' || inTurnOf(s2)))", '(id2 !== sid && def !== from)']), v = await world('codex', { E }), x = v.talk('A'), y = v.talk('A', { busy: true }), z = v.talk('A', { mode: 'terminal' }); await x.hears(REFUSED());
    ck('⑥ RED CONTROL: without that question the running turn and the terminal are both asked to end', y.asked() === 1 && z.asked() === 1, { y: y.asked(), z: z.asked() }); }
  await pinned.hears(REFUSED());
  ck('⑥ the pinned one, refused itself, stays where the person put it; that is said with its name', pinned.asked() === 0 && w.saidOf('pinned').length === 1 && /“Pinned Talk \d+” is pinned to it, so it stays there/.test(w.saidOf('pinned')[0].text), w.saidOf('pinned'));
  const v = await world('codex'), p = v.talk('A'), idle = v.talk('A'); v.eng.setConversationPin(p.sid, v.id.A); await p.hears(REFUSED());
  ck('⑥ …and where the pinned one is the first to hear it, the others go on and it stays', v.def() === 'B' && idle.asked() === 1 && p.asked() === 0 && v.saidOf('pinned').length === 1, { def: v.def(), idle: idle.asked(), p: p.asked() });
  // ⑦ one heard later
  busy.s._isStreaming = false; busy.s._turnState = 'idle'; await busy.hears(REFUSED());
  ck('⑦ the one whose turn ran is refused later: it goes where the pool went, and the pool goes no further', busy.asked() === 1 && w.saidOf('moved').length === 1 && w.saidOf('stays').length === 0, { asked: busy.asked(), moved: w.saidOf('moved').length });
  { const v = await world('codex', { tags: 'ABC' }), one = v.talk('A'), long = v.talk('A', { busy: true }); await one.hears(REFUSED()); const two = await one.again(); await two.hears(served()); await two.hears(REFUSED()); const at = v.def(); await long.hears(REFUSED());
    ck('⑦ …also where the pool has gone on twice since, for a turn was served in between: its own first refusal leads it to the account that is good now', at === 'C' && long.asked() === 1 && v.def() === 'C' && v.saidOf('stays').length === 0, { at, asked: long.asked(), def: v.def() }); }
  { const slowOne = async (E = ENGINE) => { const v = await world('codex', { tags: 'ABC', E }), one = v.talk('A'), long = v.talk('A', { busy: true }), on = async (ms) => { await later(ms); v.freshReads(); await v.looks(); await tick(); };
      await one.hears(REFUSED()); const two = await one.again(); await two.hears(served()); await on(9 * 60e3); await two.hears(REFUSED()); const at = v.def(); await on(3 * 60e3); await long.hears(REFUSED()); now(); return { at, asked: long.asked(), def: v.def(), stays: v.saidOf('stays').length, why: v.why(long).join(' | ') }; };
    const r = await slowOne(), red = await slowOne(copy('ten minutes and it is a first refusal again', ['stood = known || signInStillRefused(from);', 'stood = known;'])), none = await slowOne(copy('no refusal is heard as one that stood', ['const behind = stood && ', 'const behind = false && ']));
    ck('⑦ …and where its long turn ends behind the ten minutes: the account it ran on was refused before, so it goes where the pool stands', r.at === 'C' && r.asked === 1 && r.def === 'C' && r.stays === 0, r);
    ck('⑦ RED CONTROLS: heard as a first refusal by the clock alone, or never as one that stood, it is left on the dead account', red.asked === 0 && none.asked === 0, { red, none }); }
  const x = await world('codex', { tags: 'ABC' }), a1 = x.talk('A'), slow = x.talk('A', { busy: true }); await a1.hears(REFUSED()); const b1 = await a1.again(); await b1.hears(REFUSED()); await slow.hears(REFUSED());
  ck('⑦ …but not onto an account that was refused meanwhile; and what is said is said of its own account as it is: refused, and the pool could not move it', slow.asked() === 0 && x.def() === 'B' && x.saidOf('nobody').length === 1 && x.saidOf('nobody')[0].text.includes('the sign-in of made-up-A was refused, and the pool could not move') && !x.saidOf('stays').some((n) => n.text.includes('made-up-A')), { asked: slow.asked(), def: x.def(), nobody: x.saidOf('nobody').map((n) => n.text) }); }

// ── ⑧ signed in again ──
{ const r = await goesOn(), { w } = r; await new Promise((f) => setTimeout(f, 130)); const told0 = w.rowsTold(), row0 = w.refusedRow('A'); await w.signIn('A', 2); w.eng.noteSignedIn(w.id.A); await new Promise((f) => setTimeout(f, 130));
  ck('⑧ signed in again it is back at once: its row says nothing any more, the list was told, a press moves there', row0 && !w.refusedRow('A') && w.rowsTold() > told0 && w.now('A') === SERVES, { row0, row: w.refusedRow('A'), told: w.rowsTold() - told0, now: w.now('A') });
  const x = await row3('ABC'); await x.w.signIn('B', 2); x.w.eng.noteSignedIn(x.w.id.B); await x.last.hears(REFUSED());
  ck('⑧ …and a row of refusals ends with it: the next one is a first again', x.w.def() === 'C' && x.last.asked() === 1, { def: x.w.def(), asked: x.last.asked() });
  const blind = async (E = ENGINE) => { const w = await world('codex', { tags: 'ABC', E }), a = w.talk('A'); await w.signIn('A', 0); await a.hears(REFUSED()); const at = w.def(), b = await a.again(); await w.signIn('A', 1); w.eng.noteSignedIn(w.id.A); await tick(); await b.hears(REFUSED()); return { at, def: w.def(), asked: b.asked() }; };
  const kept = await blind(), undone = await blind(copy('whatever is read next ends the row', ['  if (m.tok) for (const [p, x] of _refusalMove)', '  for (const [p, x] of _refusalMove)']));
  ck('⑧ …but not where nothing could be read of it at the refusal: what is read next may be the refused one itself, so the row of refusals stands', kept.at === 'B' && kept.def === 'B' && kept.asked === 0, kept);
  ck('⑧ RED CONTROL: were the row ended by it, the conversation would be carried on again', undone.at === 'B' && undone.asked === 1, undone);
  const routes = read('src/server/account-usage-routes.js'), at = routes.indexOf('const wakeOnLoginSuccess = '), asks = routes.indexOf('engine.noteSignedIn?.(target)', at), cmp = routes.indexOf('lastWakeFingerprint.get(id) === fp', at);
  ck('⑧ every sign-in that a route finishes asks it, before the comparison that does not tell one Codex sign-in from the next; the row\'s fact is wired beside it', at > 0 && asks > at && cmp > asks && routes.includes('accounts.setSignInRefusals((id) => engine.signInRefusedAt(id))'), { at, asks, cmp }); }

// ── ⑨ behind the ten minutes ──
const later11 = async (E = ENGINE) => { const w = await world('codex', { order: 'AB', E }), a = w.talk('A'); await a.hears(REFUSED()); const b = await a.again(); await b.hears(served()); await later(11 * 60e3); w.freshReads(); await tick(); w.eng.maybePoolAutoSwitchForPool(w.P, { force: true }); await tick(); const out = { def: w.def(), asked: b.asked(), start: w.tagOf(w.eng.poolChooserForModel(w.P, {})), press: w.now('A'), row: w.refusedRow('A') }; return { w, out }; };
{ const { out } = await later11(); now();
  ck('⑨ a pool in the person\'s own order, its first account refused: behind the ten minutes it does not go back onto it by itself, and nothing starts there; the row still says so, and a person may move there', out.def === 'B' && out.asked === 0 && out.start !== 'A' && out.row === true && out.press === SERVES, out);
  const x = await later11(); await x.w.signIn('A', 2); x.w.eng.noteSignedIn(x.w.id.A); await tick(); x.w.eng.maybePoolAutoSwitchForPool(x.w.P, { force: true }); await tick(); const back = x.w.def(); now();
  ck('⑨ …signed in again, it goes back to the first of the order as ever', back === 'A', back);
  const red = await later11(copy('the ten minutes alone', ['const members = neverRefused(switchCandidates(poolId), currentId);', 'const members = switchCandidates(poolId);'], ...DOORS)); now();
  ck('⑨ RED CONTROL: by the ten minutes alone the pool goes back onto the dead account and starts its conversations anew there', red.out.def === 'A' && red.out.asked === 1, red.out); }

// ── ⑩ served there after all ──
{ const w = await world('codex'), a = w.talk('A'), old = w.talk('A', { busy: true }); await later(1000); await a.hears(REFUSED()); await old.hears(served()); const still = w.refusedRow('A'); await later(1000); const young = w.talk('A'); await young.hears(served());
  ck('⑩ a program that ran before the refusal may still be served by what it holds: that says nothing; one that was started since and is served takes the refusal back', still === true && !w.refusedRow('A') && w.now('A') === SERVES, { still, row: w.refusedRow('A'), now: w.now('A') }); now(); }

// ── ⑪ whose word it is ──
{ const wr = read('data/bin/codex-chat-wrapper.js'), fails = wr.split("'task_failed'").slice(1), withTurn = fails.filter((x) => /^,? ?\{?[^}]*?\bturn_id: currentTurnId/.test(x.slice(0, 90)));
  ck('⑪ the wrapper writes a failed turn\'s id in one place alone, where the turn ended', withTurn.length === 1 && wr.indexOf(withTurn[0]) > wr.indexOf("else if (status === 'failed' || status === 'error') {"), { fails: fails.length, withTurn: withTurn.length });
  const says = listHarnesses().filter((h) => h.quota && typeof h.quota.signInWord === 'function').map((h) => h.id);
  ck('⑪ Codex says it; Claude\'s road is its own (its stream names a refusal to notePoolAuthFailure), Antigravity and the others say nothing', says.join() === 'codex', says);
  const w = q0(); ck('⑪ the word: a turn\'s end in both spellings, a served one, and nothing for anything else', w.join() === 'refused,refused,refused,served,,,,', w);
  function q0() { const f = harnessOf('codex').quota.signInWord; return [f(REFUSED()), f(REFUSED().payload), f({ type: 'task_failed', turn_id: null, codex_error_info: { unauthorized: {} } }), f(served()), f(null), f({}), f({ type: 'task_failed', turn_id: 'x' }), f({ type: 'turn_aborted', turn_id: 'x' })].map((x) => x || ''); }
  ck('⑪ the row, a press and a blocked pool say it in one sentence, with the sign-in\'s door', PA.unplaceableText({ code: 'signin-refused' }) === PA.enOfSaid(PA.unplaceableSaid({ code: 'signin-refused' })) && PA.wallDoor({ code: 'signin-refused' }) === 'relogin'); }

// ── nothing of a sign-in was said ──
{ const secrets = [...words, ...words.map(tokenTieOf)], hit = [...said, ...events].filter((l) => secrets.some((x) => l.includes(x))).length;
  ck('no journal line and no event of this whole run names a sign-in or its digest', hit === 0 && said.length > 20 && words.length > 6, { hit, said: said.length }); }
end('test-pool-signin-refused');
