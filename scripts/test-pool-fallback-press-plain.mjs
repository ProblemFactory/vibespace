#!/usr/bin/env node
// A PERSON'S PRESS («Move to», «Move back» of one conversation) WITH THE POOL's OWN PLAIN RESTART AHEAD OF IT (主开发 r16801 (S1) (S4); lane lg-store-writes): the
// conversation's member is at the wall, another took it, and its restart stands in the hub's line. The door says «already on its way to …» with the place THAT one goes to;
// where it is not made after all (refused at its turn, or a page made it first) the press is asked again, judged from the top, or its conversation says that nothing moved.
// Beside it: a second page that has not heard of the press; the For-you item's Allow once for all; a restart's stamp with nothing on its way behind it.
// The world: scripts/lib/pool-press-world.mjs. Cut from test-pool-fallback-press-ahead, which stood over ten seconds. Each red copy is LOADED and RUN.
// Run: node scripts/test-pool-fallback-press-plain.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, eq, ds, world, cacheOf, onFbRec, NOT_MADE, hubRoad, alreadyTo, NOBODY, nextSid, pressAt } from './lib/pool-press-world.mjs';

const { ok, report } = checker();
const M = mutantCopies('pool-press-plain', REPO);
const engX = (from, to, why, name) => M.load('src/server/usage-pool-engine.js', anchored(ENG, from, to, why), name);

console.log('— a press with the pool\'s plain restart ahead of it');
// (主开发 r16801 (S1)) THE POOL's PLAIN RESTART STANDS AHEAD, in the hub's line (its own member at the wall, another took it): the queue lets the press go for it.
// Refused at its turn, that restart is nobody's answer to a press: the press is asked again there, judged from the top, or its conversation says so — once
const plain = async ({ engM = null, refuse = 'hour-cap', walled = true, twin = false, all = false, none = false, late = false } = {}) => {
  const road = hubRoad(), sid = nextSid(), w = world({ ...(engM ? { engM } : {}), bHealthy: true, road, landingMs: 40 }), G = w.eng.spendGuard, asked = []; road.w = w;
  const s = w.mk(sid); s.clients = new Map(); w.am.updatePool(w.P, { hot: false });
  G.authorize = (o) => (asked.push(o.reason) === 1 ? { ok: false, why: refuse } : { ok: true }); G.note = G.release = () => { };
  const open = road.shut(), lineOf = () => { const l = road.line.state(); return l.running + l.waiting; }; await w.pass();
  if (!(s._heldRestartAskedAt > 0) || lineOf() !== 1) throw new Error('NOT FORMED: the pool\'s plain restart of it stands in the hub\'s line');
  // another page, which has not heard of a press: its ask is answered, or stands for other conversations alone
  const gone = () => w.mute(() => w.eng.answerCrossProviderAsk('ask-gone', { answer: 'once', sid })), others = () => w.mute(() => w.eng.answerFallbackAsk({ askId: 'ask-others', key: w.P + ':' + ds.id, poolId: w.P, pv: ds.id, sids: new Map([['cw-other', Date.now()]]), todoId: null, n: 1 }, 'once', Date.now(), { sid }));
  const press = () => (all ? w.mute(() => w.eng.answerFallbackAsk({ askId: 'ask-all', key: w.P + ':' + ds.id, poolId: w.P, pv: ds.id, sids: new Map([[sid, Date.now()]]), todoId: null, n: 1 }, 'once')) : pressAt(w, sid));
  const before = late ? [gone(), others()] : [], door = press(), after = late ? [gone(), others()] : [];
  // …and where the restart on its way is a LATER one than the press was noted behind (a page never made the first), that one answers for no such press
  const at = s._heldRestartAskedAt; s._heldRestartAskedAt = at + 1; const later = late ? gone().status || 'already' : null; s._heldRestartAskedAt = at;
  if (walled) { fs.writeFileSync(path.join(w.cacheDir, w.B + '.json'), JSON.stringify({ ...JSON.parse(cacheOf(1)), fetchedAt: Date.now() - 5e3 })); await w.pass(); }   // the member it was to land on walls too
  if (twin) { w.mk(sid + '-twin', w.P, { claudeSessionId: s.claudeSessionId }); }   // a page restarted it: another run of the conversation stands
  const notMade = () => w.cards.filter((c) => c.sid === sid && c.text === NOT_MADE('DeepSeek')).length;
  open(); for (let i = 0; i < (none ? 8 : 80) && !(road.reopened.length || notMade()); i++) await w.settle(); await w.settle();
  const once = notMade(), second = twin ? press() : null; if (twin) { await w.settle(); await w.settle(); }   // …and pressed again behind that stamp
  return { door, before, after, later, second, asked: asked.length, gone: road.reopened.length, own: road.own, once, notMade: notMade(), B: w.B };
};
const goes = (r) => alreadyTo(r.door, r.B, 'Member B') && r.asked === 2 && r.gone === 1 && eq(r.own, [true]) && r.notMade === 0;
const pl = await plain({ late: true }), plL = await plain({ refuse: 'ledger-unwritten' }), plN = await plain({ walled: false }), plT = await plain({ twin: true });
ok(goes(pl), '(r16801) «Move to» while the pool\'s own restart of the conversation stands in the hub\'s line: the page is told that it is on its way to Member B, where that restart goes; refused at its turn by the hourly limit, it is not made, and the press goes on by itself: one move, the person\'s own', pl);
ok(eq(pl.before.map((r) => r.status), [400, 409]) && pl.after.every((r) => alreadyTo(r, pl.B, 'Member B')) && pl.later === 400, '(r16801) …and pressed on a second page that has not heard of it, its ask answered or standing for others alone: told the same, where the same press before the first was refused by name, and is behind a restart that answers for no press noted before it', { before: pl.before, after: pl.after, later: pl.later });
ok(goes(plL), '(r16801) …and refused for the spend ledger\'s write, which holds that restart without a word: the press asks the guard itself and goes on, one move', plL);
ok(alreadyTo(plN.door, plN.B, 'Member B') && plN.asked === 1 && plN.gone === 0 && plN.notMade === 1, '(r16801) …and with a member that can take it by then, the press has nothing to move for: the conversation says so, once', plN);
const oneEach = (r, state = 'not-made') => r.asked === 0 && r.gone === 0 && r.once === 1 && !!r.second && r.second.ok === true && r.second.state === state && r.second.queued === 0 && r.second.notMade === 1 && !r.second.already && r.notMade === 2;
const plU = await plain({ twin: true, all: true });
ok(oneEach(plT) && oneEach(plU, 'allowed'), '(r16801) …and a restart that is not made because a page made it first: its stamp still keeps the pool from asking again, with nothing on its way behind it. The conversation says so, once a press, and a second press, of it alone or of all that wait, hears from its door that nothing moved: never «on its way», never «queued»', { one: plT, all: plU });
const plX = await plain({ none: true, engM: engX(...NOBODY, 'a press nobody answers for', 'engine-press-behind-a-plain-restart') });
const plS = await plain({ none: true, twin: true, engM: engX('  if (r && r.over && r.at === s._heldRestartAskedAt) {', '  if (false) {', 'a press let go for the same stamp again', 'engine-press-same-stamp') });
const plO = await plain({ twin: true, engM: engX('  if (known && known.over) return null;\n', '', 'a stamp read as a restart on its way', 'engine-press-over-is-on-its-way') });
const SAID_QUEUED = engX(' e.press.none = true;', '', 'a door that does not hear that the press is over', 'engine-press-over-and-queued'), plM = await plain({ twin: true, engM: SAID_QUEUED });
const plP = await plain({ late: true, engM: engX("  return p && s && /^pv-/", "  return false && /^pv-/", 'a noted press no second page hears of', 'engine-press-second-page') });
const plB = await plain({ late: true, none: true, engM: engX('(p.behind && p.behind === s._heldRestartAskedAt)', 'p.behind', 'a press behind any restart', 'engine-press-behind-any') });
ok(plX.asked === 1 && plX.gone === 0 && plX.notMade === 0 && plS.gone === 0 && plS.notMade === 0, 'CONTROL (loaded, run): an engine copy whose plain restart answers for no press, and one that lets a press go behind a stamp with nothing on its way, lose it in silence ⇒ the legs go RED', { plX, plS });
ok(!oneEach(plO) && plO.second.already === 1 && plM.second.queued === 1 && plM.notMade === 2 && eq(plP.after.map((r) => r.status), [400, 409]) && plB.later === 'already', 'CONTROL (loaded, run): an engine copy that reads that stamp as a restart tells the second press that it is on its way, one whose door does not hear of the end says «queued» of it, one that does not look at the noted press refuses the second page, and one that does not ask which restart it stands behind promises it a later one ⇒ the legs go RED', { plO, plM: plM.second, plP: plP.after, plB: plB.later });
// …the same stamp where the conversation has no id to be restarted by: the pool asks nothing for ten minutes, and nothing is on its way
const noId = async (engM = null) => {
  const sid = nextSid(), w = world({ ...(engM ? { engM } : {}), bHealthy: true }), s = onFbRec(w, sid, { fromModel: 'sonnet' }); s.claudeSessionId = null; w.client(); w.am.setPoolTarget(w.P, w.B); w.mute(() => w.eng.requestHeldRestart(s));
  if (!(s._heldRestartAskedAt > 0) || w.restarts().length) throw new Error('NOT FORMED: stamped, and nothing asked');
  const door = w.mute(() => w.eng.fallbackMoveBack(w.P, [sid])); await w.settle(); await w.settle(); return { door, notMade: w.cards.filter((c) => c.sid === sid && c.text === NOT_MADE('Member B')).length };
};
const nw = await noId(), nwM = await noId(SAID_QUEUED), nwX = await noId(engX(" _restartsOut.set(session._webuiId, { at: now, over: true });", '', 'a stamp that names nothing', 'engine-press-no-id-stamp'));
ok(nw.door.queued === 0 && nw.door.notMade === 1 && !nw.door.already && nw.notMade === 1 && nwM.door.queued === 1 && !nwM.door.notMade && nwX.door.already === 1 && nwX.notMade === 0, '(r16801) …and the stamp of a conversation that has no id to be restarted by, at its «Move back»: never «on its way» nor «queued», the press ends with its sentence — CONTROL (loaded, run): an engine copy whose stamp does not say so, and one whose door does not hear of the end ⇒ RED', { now: nw, copy: nwX, queued: nwM });
const plA = await plain({ all: true, walled: false }), plQ = await plain({ walled: false, engM: engX('    if (under) return {', '    if (false) return {', 'a door that answers «queued»', 'engine-press-door-queued') });
const plW = await plain({ all: true, walled: false, engM: engX('const under = sids.filter((sid) => wayNow(sid, activeSessions.get(sid), now)).length;', 'const under = 0;', 'a whole answer that counts all as queued', 'engine-press-whole-answer-queued') });
ok(plA.door.queued === 0 && plA.door.already === 1 && plA.door.state === 'allowed' && plA.notMade === 1, '(r16801) the For-you item\'s own Allow once, for every conversation that waits: one on its way already is counted apart, never as queued', plA.door);
ok(plQ.door.queued === 1 && !plQ.door.already && plW.door.queued === 1 && !plW.door.already, 'CONTROL (loaded, run): engine copies whose door does not look, at one conversation or at all that wait, say «queued» of one that goes elsewhere ⇒ the legs go RED', { one: plQ.door, all: plW.door });

report();
