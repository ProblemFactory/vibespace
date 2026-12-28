#!/usr/bin/env node
// test-pass-changed — row B-f8f8, step 3 (主开发 r18220 (4) (7)), lane hub-loop-stalls: THE POOL IS CHANGED WHILE A MOVE OF ITS LINK IS OUT. One of three: test-pass-known read fourteen seconds by itself, and
// what is here and in test-pass-person was moved out of it word for word on 12-28. The decision, who paid, the message and the census are there; the worlds are the same (scripts/lib/pass-world.mjs).
//   ⑨ a member taken out, the pool changed, a person's pick, a write of the hub's own, while a move is out: it is judged by where it goes, and the continue or the restart that follows it is asked once, where the link comes to
//     rest; the pool's default and whoever follows it the same
// Every account, sign-in, link and reading is made up; a held disk is a promise in the leg's hand.
import './scratch.mjs';   // FIRST of the lib imports (B-ba47): the suite runs on a temp home of its own
import { checker } from './lib/check.mjs';
import { sleep, until, quietly, scene } from './lib/payer-world.mjs';   // the world of the who-pays suites
import { ENGINE, engText } from './lib/looks-world.mjs';   // …with the hub's three keepers awake
import { engineWith, disk, gate, WALL, three, leaving, rest, passDiskBack } from './lib/pass-world.mjs';   // …and a conversation in it, its disk in the leg's hand
import fs from 'node:fs';
import path from 'node:path';
const { ok, report } = checker(), J = JSON.stringify;

console.log('⑨ THE POOL IS CHANGED WHILE A MOVE IS OUT');
{
  /** a restart asked for of `sid` while `end` is not called (this world's conversations have no id to be resumed by: the restart's door says so, once an ask) */
  const restartsOf = (w, sid) => { const was = console.log; let n = 0; console.log = (...a) => { if (a.join(' ').startsWith(`[pool] restart ${w.P}/${sid}: no conversation id`)) n++; was(...a); }; return Object.assign(() => { console.log = was; return n; }, { any: () => n > 0 }); };
  const passes = (w) => { const m = w.eng._passOwed, own = m.set; let n = 0; m.set = function (...a) { n++; return own.apply(this, a); }; return () => n; };
  /** the move to the chosen one is at its rename; `how` something happens meanwhile; it lands, and everything comes to rest */
  const rests = async (E, how, hot = true) => {
    const { w, open, to, other } = await leaving(E, hot), as = (x) => String(x).replaceAll(to, 'chosen').replaceAll(other, 'other'), asked = passes(w), restarts = restartsOf(w, w.sid); let goes = null;
    if (how === 'taken out') quietly(() => { w.am.updatePool(w.P, { members: [w.id.B, w.all[other]] }); w.eng.memberRemoved(w.P, [w.all[to]]); });
    if (how === 'order') quietly(() => w.am.updatePool(w.P, { priority: [w.all[to], w.all[other]] }));
    if (how === 'pin') quietly(() => w.eng.setConversationPin(w.sid, w.all[other]));
    if (how === 'alone') quietly(() => { w.am.updatePool(w.P, { members: [w.id.B] }); w.eng.memberRemoved(w.P, [w.all[to], w.all[other]]); });
    if (how === 'unlisted') { quietly(() => w.am.updatePool(w.P, { members: [w.id.B] })); fs.rmSync(path.join(w.am.subDir(w.id.B), '.credentials.json')); w.am.displayRefresh(w.id.B); await w.am.displaySettled(); }   // …and the one it lists is signed out: nobody can take the conversation over
    if (how === 'written') quietly(() => w.am.ensureSessionPoolLink(w.P, w.sid, w.all[other], { why: 'pin' }));
    goes = w.goes(); open(); await w.landed(); await rest(w);   // …a second one has come by then
    return { goes: as(goes), on: as(w.on()), rows: w.rows().map(as), fired: w.fired.map(as), restarts: restarts(), asked: asked(), owed: w.eng._passOwed.size };
  };
  const g = await rests(ENGINE, 'taken out');
  ok(g.goes === 'other' && g.on === 'other' && J(g.rows) === J(['B>chosen per-session-switch', 'chosen>other removed-from-pool']), 'the member it is on its way to is taken out of the pool: in that very step it is sent on to the third', g);
  ok(J(g.fired) === J(['other']), '…its limit is what it was moved for: the continue it waits for is offered once, where its link comes to rest', g);
  const x = await rests(engineWith('if (linkMoves(poolId, sid) && !removed.has(goes)) continue;', 'if (linkMoves(poolId, sid)) continue;', 'a removal passes over what moves'), 'taken out');
  ok(x.goes === 'chosen', 'RED CONTROL (what moves is passed over): it goes on, onto the member that was taken out', x);
  const p = await rests(ENGINE, 'pin');
  ok(p.on === 'other' && J(p.rows) === J(['B>chosen per-session-switch', 'chosen>other pin']) && J(p.fired) === J(['other']), 'a person picks the third meanwhile: the continue goes out once, on the account the person picked', p);
  const q = await rests(engineWith(/\n  if \(linkMoves\(poolId, sid\)\) \{ console\.log\([^\n]*said, then, true\)\); \}/.exec(engText)[0], '', 'what follows a move does not wait'), 'pin');
  ok(J(q.fired) === J(['chosen']), 'RED CONTROL (it does not wait for the last of its moves): it is offered on the one the conversation is just leaving', q);
  const c = await rests(ENGINE, 'order'), n = await rests(ENGINE, 'nothing'), dropped = engineWith('return behindPass(passOut(poolId), () => atRest(poolId, sid, null, says, then, true)); }', 'return; }', 'an edited pool drops what follows'), y = await rests(dropped, 'order');
  ok(c.on === 'chosen' && c.rows.length === 1 && c.asked === 1 && c.owed === 0 && J(c.fired) === J(['chosen']), 'a person changes the pool\'s order meanwhile: the landing is written down as it is, the pool is asked anew on what it says now, and then the continue is offered', c);
  ok(n.on === 'chosen' && J(n.fired) === J(['chosen']) && n.asked === 0, 'CONTROL (nothing changed): the armed conversation gets its continue at the landing, and nothing is asked anew', n);
  ok(y.fired.length === 0, 'RED CONTROL (an edited pool drops what follows, as it was): the conversation waits for the hour its limit ends, and nobody asks for it', y);
  const z = await rests(engineWith('  if (says !== said) { owePass(', '  if (false) { owePass(', 'nobody asks what the pool says now'), 'order');
  ok(z.asked === 0, 'RED CONTROL (the landing asks nothing): what follows stands on a decision the pool no longer says', z);
  const k = await rests(ENGINE, 'order', false), kn = await rests(ENGINE, 'nothing', false), ky = await rests(dropped, 'order', false);
  ok(k.on === 'chosen' && k.restarts === 1 && kn.restarts === 1, 'a pool that cannot switch a running conversation in place: its restart is asked once all the same, changed or not', { changed: k, not: kn });
  ok(ky.restarts === 0, 'RED CONTROL (dropped, as it was): its process stays with the account that is at its limit, and nobody asks for the restart', ky);
  const a = await rests(ENGINE, 'alone');
  ok(a.fired.length === 0 && a.restarts === 0, 'every other member is taken out meanwhile: no continue is offered on an account the pool lists no more', a);
  const LISTED = ['if (on && (!listed || listed.includes(on))) then(on, late);', 'if (on) then(on, late);', 'nobody asks whether the pool lists it'];
  const u = await rests(ENGINE, 'unlisted'), ux = await rests(engineWith(...LISTED), 'unlisted');
  ok(u.on === 'chosen' && u.fired.length === 0, 'its account is taken out, and the one the pool still lists is signed out: nobody can take it over, its link stands there, and no continue goes out on it', u);
  ok(J(ux.fired) === J(['chosen']), 'RED CONTROL (nobody asks what the pool lists): the continue is billed to an account that was taken out', ux);
  // the hub writes the link itself while the move is out: the move is told to nobody, and what it was made for is still due
  const TAKEN = ["if (how === 'superseded') atRest(poolId, sid, null, said, then, true);", '', 'a move that was taken over is over'];
  const t = await rests(ENGINE, 'written'), tx = await rests(engineWith(...TAKEN), 'written'), tc = await rests(ENGINE, 'written', false);
  ok(t.on === 'other' && t.rows.every((r) => !/per-session-switch/.test(r)) && J(t.fired) === J(['other']) && tc.restarts === 1, 'the hub writes the link in a step of its own while the move is out: no row tells of the move, and the continue (in a pool that cannot switch in place, the restart) comes once, where the link stands', { hot: t, not: tc });
  ok(tx.on === 'other' && tx.fired.length === 0, 'RED CONTROL (what followed it is dropped with it): the conversation waits for the hour its limit ends', tx);
}
{
  // the pool's default, and a conversation that follows it: its move is at its rename while the pool is changed
  const follows = async (E, hot, change = true) => {
    const w = await three({ E, hot }), f = await scene('default', { w: w.W }), link = f.dflt, g = gate(); w.sessions.delete(w.sid); quietly(() => w.am.setPoolTarget(w.P, w.id.B)); await sleep(3);
    disk.hold.set(link, g); Object.assign(f.s, { _isStreaming: true, _turnState: 'running', _turnStartedAt: Date.now(), _lastRequestOutAt: Date.now() }); await sleep(3); quietly(() => w.eng.recordRateLimitEvent(f.s, WALL())); Object.assign(f.s, { _isStreaming: false, _turnState: 'idle' }); quietly(() => w.eng.maybePoolAutoSwitch(f.s, { stop: true })); await until(() => disk.out.has(link));
    const to = w.nm(w.am.linkGoesTo(w.P)), other = to === 'A' ? 'C' : 'A', was = console.log; let restarts = 0; console.log = (...a) => { if (a.join(' ').startsWith(`[pool] restart ${w.P}/${f.sid}: no conversation id`)) restarts++; was(...a); };
    if (change === true) quietly(() => w.am.updatePool(w.P, { priority: [w.all[to], w.all[other]] })); if (change === 'hot') quietly(() => w.am.updatePool(w.P, { hot: true })); if (change === 'written') quietly(() => w.am.setPoolTarget(w.P, w.all[other])); disk.hold.delete(link); g.open(); await until(() => !w.am.linkMoving(w.P)); await rest(w); const word = (m) => (m === to ? 'there' : m === other ? 'other' : m); console.log = was;
    return { on: word(w.dflt()) === (change === 'written' ? 'other' : 'there'), fired: w.fired.map(word), restarts };
  };
  const g = await follows(ENGINE, true), c = await follows(ENGINE, false), n = await follows(ENGINE, false, false), x = await follows(engineWith('return behindPass(passOut(poolId), () => atRest(poolId, sid, null, says, then, true)); }', 'return; }', 'an edited pool drops what follows'), false);
  ok(g.on && J(g.fired) === J(['there']), 'the pool\'s default is on its way while a person changes the pool: whoever follows it and waits is offered its continue behind the pass that is asked anew', g);
  ok(c.on && c.restarts === 1 && n.restarts === 1, '…and in a pool that cannot switch in place its restart is asked once, changed or not', { changed: c, not: n });
  ok(x.on && x.restarts === 0, 'RED CONTROL (dropped, as it was): the default has moved, and the conversation\'s process stays with the account at its limit', x);
  const h = await follows(ENGINE, false, 'hot'), hx = await follows(engineWith('if (!switchesHot(poolId)) { if (list.length)', 'if (!hot) { if (list.length)', 'as the pool switched when it was decided'), false, 'hot');
  ok(h.on && h.restarts === 0 && J(h.fired) === J(['there']), 'a person sets the pool to switch in place while the default is out: nobody is restarted, the continue is offered', h);
  ok(hx.restarts === 1 && hx.fired.length === 0, 'RED CONTROL (as it was when the move was decided): the conversation is ended and started again in a pool that does not do that', hx);
  const t = await follows(ENGINE, true, 'written'), tx = await follows(engineWith("if (how === 'superseded') atRest(poolId, sid, null, said, then, true);", '', 'a move that was taken over is over'), true, 'written');
  ok(t.on && J(t.fired) === J(['other']), 'a person moves the default elsewhere while it is out: whoever follows it and waits is offered its continue there', t); ok(tx.on && tx.fired.length === 0, 'RED CONTROL (dropped with the move): nobody asks for it', tx);
}

passDiskBack();
report();
