#!/usr/bin/env node
// A PERSON'S PRESS («Move to», «Move back» of one conversation) WITH THE POOL's OWN PLAIN RESTART AHEAD OF IT (主开发 r16801 (S1) (S4); lane lg-store-writes): the
// conversation's member is at the wall, another took it, and its restart stands in the hub's line. The door says «already on its way to …» with the place THAT one goes to;
// where it is not made after all (refused at its turn, or a page made it first) the press is asked again, judged from the top, or its conversation says that nothing moved.
// Ahead too: a resume somebody else asked for, which answers for no press; the pool's own move to the SAME place, refused by the provider (a press's words, never the pool's).
// Beside it: a second page that has not heard of the press; the For-you item's Allow once for all; a restart's stamp with nothing on its way behind it.
// The world: scripts/lib/pool-press-world.mjs. Cut from test-pool-fallback-press-ahead, which stood over ten seconds. Each red copy is LOADED and RUN.
// Run: node scripts/test-pool-fallback-press-plain.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, eq, ds, world, cacheOf, onFbRec, NOT_MADE, hubRoad, alreadyTo, placeUnsaid, NOBODY, nextSid, pressAt, pressHeld, failed } from './lib/pool-press-world.mjs';

const require = createRequire(import.meta.url), MAN = require(path.join(REPO, 'src/managed-claude-settings.js'));
const { ok, report } = checker();
const M = mutantCopies('pool-press-plain', REPO);
const engX = (from, to, why, name) => M.load('src/server/usage-pool-engine.js', anchored(ENG, from, to, why), name);

console.log('— a press with the pool\'s plain restart ahead of it');
// (主开发 r16801 (S1)) THE POOL's PLAIN RESTART STANDS AHEAD, in the hub's line (its own member at the wall, another took it): the queue lets the press go for it.
// Refused at its turn, that restart is nobody's answer to a press: the press is asked again there, judged from the top, or its conversation says so — once
const plain = async ({ engM = null, refuse = 'hour-cap', walled = true, twin = false, all = false, none = false, late = false, unread = null, pinned = false } = {}) => {
  const road = hubRoad(), sid = nextSid(), w = world({ ...(engM ? { engM } : {}), bHealthy: true, road, landingMs: 40 }), G = w.eng.spendGuard, asked = []; road.w = w;
  const s = w.mk(sid); s.clients = new Map(); w.am.updatePool(w.P, { hot: false }); if (unread) s._heldPoolMember = w.A;   // its process holds the member it was started on
  G.authorize = (o) => (asked.push(o.reason) === 1 && unread !== 'place' ? { ok: false, why: refuse } : { ok: true }); G.note = G.release = () => { };
  const open = road.shut(), lineOf = () => { const l = road.line.state(); return l.running + l.waiting; }; await w.pass();
  if (!(s._heldRestartAskedAt > 0) || lineOf() !== 1) throw new Error('NOT FORMED: the pool\'s plain restart of it stands in the hub\'s line');
  if (pinned) { w.am.ensureSessionPoolLink(w.P, sid, w.A, { why: 'test' }); s._poolPin = { memberId: w.B, at: Date.now() }; }   // its link names the one at the wall again; the person pinned it to the other
  // another page, which has not heard of a press: its ask is answered, or stands for other conversations alone
  const gone = () => w.mute(() => w.eng.answerCrossProviderAsk('ask-gone', { answer: 'once', sid })), others = () => w.mute(() => w.eng.answerFallbackAsk({ askId: 'ask-others', key: w.P + ':' + ds.id, poolId: w.P, pv: ds.id, sids: new Map([['cw-other', Date.now()]]), todoId: null, n: 1 }, 'once', Date.now(), { sid }));
  const press = () => (all ? w.mute(() => w.eng.answerFallbackAsk({ askId: 'ask-all', key: w.P + ':' + ds.id, poolId: w.P, pv: ds.id, sids: new Map([[sid, Date.now()]]), todoId: null, n: 1 }, 'once')) : pressAt(w, sid));
  // the conversation's link does not read: 'press' while the press is made and no longer, 'place' until that restart has left its place in the line
  let pressing = true; const reads = w.am.poolCurrentFor, stamp = s._heldRestartAskedAt;
  if (unread) w.am.poolCurrentFor = function (pool, id, o, ...more) { if (unread === 'place' ? s._heldRestartAskedAt === stamp : pressing) { if (o && o.told) Object.assign(o.told, { why: 'unread', code: 'EIO' }); return null; } return reads.call(this, pool, id, o, ...more); };
  const before = late ? [gone(), others()] : [], door = press(), after = late ? [gone(), others()] : [];
  pressing = false;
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
const plG = await plain({ pinned: true }), plGX = await plain({ pinned: true, engM: engX('pinLands(s._accountId, {}, s, now) || linkMemberOf(s, told)', 'linkMemberOf(s, told)', 'a place that asks no pin', 'engine-press-way-asks-no-pin') });
ok(goes(plG), 'B-3fc9: …and where a person pinned the conversation to an account of the pool, and its link names another, the door names the pin', plG);
ok(plGX.door.already === 1 && plGX.door.toLabel === 'Member A', 'CONTROL (loaded, run): an engine copy that asks no pin names the member its link names ⇒ RED', plGX);
const unsaid = (r, asked) => placeUnsaid(r.door) && eq(r.before.map((x) => x.status), [400, 409]) && r.after.length === 2 && r.after.every(placeUnsaid) && r.later === 400 && r.asked === asked && r.gone === 1 && eq(r.own, [true]) && r.notMade === 0;
const plR = await plain({ unread: 'press', late: true }), plRP = await plain({ unread: 'place', late: true }), plRW = await plain({ unread: 'press', all: true });
const plRN = await plain({ unread: 'press', late: true, engM: engX('  return { to };\n', '  return to && { to };\n', 'a place not known read as nothing on its way', 'engine-press-place-unknown-is-none') });
const plRX = await plain({ unread: 'press', engM: engX('(linkLost(told, s._accountId) ? null : known && known.to)', '(known && known.to)', 'a place named that the restart does not land on', 'engine-press-named-by-the-decision') });
ok(unsaid(plR, 2) && plRW.door.queued === 0 && plRW.door.already === 1, 'B-b189: …and where the conversation\'s link does not read as the press is made, the page is told that it is on its way, and no place: never «queued» to the place pressed, for the link may read again before that restart\'s turn. A second page hears the same, and the answer to all that wait counts it so', { plR, all: plRW.door });
ok(unsaid(plRP, 1), 'B-b189: …and where the link still does not read at that restart\'s turn, nobody is put in its place: nothing is asked for it, and the press goes on by itself, one move, the person\'s own', plRP);
ok(alreadyTo(plRX.door, plRX.B, 'Member B') && plRN.door.queued === 1 && !plRN.door.already && eq(plRN.after.map((r) => r.status), [400, 409]), 'CONTROL (loaded, run): an engine copy that names the member decided before the wait promises a place that restart may not go to; one that takes a place not known for nothing on its way says «queued» and refuses the second page ⇒ RED', { named: plRX.door, none: plRN.door, second: plRN.after });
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
// …and «Move back» of a conversation whose restart on a member stands in the hub's line, its link not reading: it is on its way back, and no member is named. Pressed for the
// whole pool it counts there, at each press
const backUnsaid = async (engM = null) => {
  const road = hubRoad(), sid = nextSid(), w = world({ ...(engM ? { engM } : {}), bHealthy: true, road, landingMs: 40 }), s = onFbRec(w, sid, { fromModel: 'sonnet' }), G = w.eng.spendGuard, back = (sids) => w.mute(() => w.eng.fallbackMoveBack(w.P, sids));
  road.w = w; s.clients = new Map(); G.authorize = () => ({ ok: true }); G.note = G.release = () => { }; const open = road.shut(); w.am.setPoolTarget(w.P, w.B); w.mute(() => w.eng.requestHeldRestart(s));
  const l = road.line.state(); if (!(s._heldRestartAskedAt > 0) || l.running + l.waiting !== 1) throw new Error('NOT FORMED: its restart on Member B stands in the hub\'s line');
  w.am.poolCurrentFor = (pool, id, o) => { if (o && o.told) Object.assign(o.told, { why: 'unread', code: 'EIO' }); return null; };
  const one = back([sid]), all = [back(null), back(null)]; delete w.am.poolCurrentFor; open(); for (let i = 0; i < 80 && !road.reopened.length; i++) await w.settle(); return { one, all, gone: road.reopened.length };
};
const counted = (r) => r.queued === 0 && r.already === 1 && !('to' in r), bu = await backUnsaid(), buX = await backUnsaid(engX('(one || !/^pv-/.test(String(way.to)))', '(one || (way.to && !/^pv-/.test(String(way.to))))', 'a member not known read as none', 'engine-press-back-unknown-is-queued'));
ok(placeUnsaid(bu.one) && bu.all.every(counted) && bu.gone === 1 && placeUnsaid(buX.one) && buX.all.every((r) => r.queued === 1 && !r.already), 'B-b189: «Move back» of a conversation whose restart on a member stands in the hub\'s line, its link not reading: on its way, and no member named; pressed for the whole pool, twice, it is on its way back each time, never «queued» again — CONTROL (loaded, run): an engine copy that counts a member not known as none says «queued» at both ⇒ RED', { bu, buX });
const plA = await plain({ all: true, walled: false }), plQ = await plain({ walled: false, engM: engX('    if (under) return onItsWay(', '    if (false) return onItsWay(', 'a door that answers «queued»', 'engine-press-door-queued') });
const plW = await plain({ all: true, walled: false, engM: engX('const under = sids.filter((sid) => wayNow(sid, activeSessions.get(sid), now)).length;', 'const under = 0;', 'a whole answer that counts all as queued', 'engine-press-whole-answer-queued') });
ok(plA.door.queued === 0 && plA.door.already === 1 && plA.door.state === 'allowed' && plA.notMade === 1, '(r16801) the For-you item\'s own Allow once, for every conversation that waits: one on its way already is counted apart, never as queued', plA.door);
ok(plQ.door.queued === 1 && !plQ.door.already && plW.door.queued === 1 && !plW.door.already, 'CONTROL (loaded, run): engine copies whose door does not look, at one conversation or at all that wait, say «queued» of one that goes elsewhere ⇒ the legs go RED', { one: plQ.door, all: plW.door });

// (主开发 r16801 (S2) (S3)) A RESUME SOMEBODY ELSE ASKED FOR stands in the line (a delivery's wake, a person's): the press's restart joins it, and nothing of that
// resume answers for a press. The wait's own line is its word the first time (once an episode), the press's own from then on; the strip is told at that instant
const joins = (engM = null) => { const at = { lines: [], told: [] }; return pressHeld({ engM, none: true, back: true, hub: true, end: async (H, { w, sid, until, road }) => {
  await failed(H, w, sid, until); const open = road.shut(), lines = () => w.cards.filter((c) => c.sid === sid).length;
  road.line.submit({ target: 'claude:cid-' + sid, by: 'person', payload: { run: async () => ({ ok: true }) } });
  for (let i = 0; i < 2; i++) { const l = lines(), r = w.mute(() => w.eng.fallbackMoveBack(w.P, [sid])); if (r.queued !== 1) throw new Error('NOT FORMED: nothing of the pool\'s is on its way'); await until(() => lines() > l, 400); await w.settle(); at.lines.push(lines() - l); at.told.push(w.mute(() => w.eng.tellFallbackFacts(w.P)) === false); }
  open();
} }).then((r) => ({ ...r, ...at })); };
const jn = await joins(), jnX = await joins(engX("  if (why === 'joined' && ahead) {", "  if (why === 'joined') {", 'a press behind nobody\'s stamp', 'engine-press-joined-another')), jnS = await joins(engX("  tellFallbackFacts(e.poolId, Date.now());   // at once: the strip no longer says «on its way»\n", '', 'a strip told by the next pass', 'engine-press-strip-late'));
ok(eq(jn.lines, [1, 1]) && jn.notMade === 1 && jn.gone === 0, '(r16801) another asker\'s resume of the conversation stands in the line: each press ends with one word, the wait\'s own line the first time, the press\'s own once that was said', jn);
ok(eq(jn.told, [true, true]) && eq(jnS.told, [false, false]), '(r16801) …and the strip hears it at that instant, never «on its way» until the next pass — CONTROL (loaded, run): an engine copy that leaves it to the pass ⇒ RED', { now: jn.told, copy: jnS.told });
ok(eq(jnX.lines, [1, 0]) && jnX.notMade === 0, 'CONTROL (loaded, run): an engine copy that keeps such a press behind a stamp nobody answers for loses the second one in silence ⇒ the leg goes RED', jnX);

// (主开发 r16801 (S5)) THE POOL's OWN MOVE AHEAD, TO THE SAME PLACE, IS REFUSED BY THE PROVIDER: the press rides it, and its words are a press's — under «never» nothing asks again
const refusedAhead = async (engM = null) => {
  const real = MAN.managedHelperFact, at = {}; let go = null; const gate = new Promise((r) => { go = r; });
  try {
    await pressHeld({ engM, none: true, end: async (H, { w, sid, until }) => {
      MAN.managedHelperFact = () => gate.then(() => { throw new Error('a placed throw'); }); const flying = () => [...w.eng._fbInFlight.values()][0];
      w.am.updatePool(w.P, { crossProvider: 'allow' }); await w.pass(); if (!(await until(() => flying() && flying().by === 'pool'))) throw new Error('NOT FORMED: the pool\'s own move of it is being checked');
      H.land(); if (!(await until(() => flying().press && flying().press.to === ds.id && !w.eng._fbQueue.size))) throw new Error('NOT FORMED: the press rides the pool\'s own move');
      go(); const words = () => w.cards.filter((c) => c.sid === sid).map((c) => c.text); await until(() => words().length); await w.settle(); at.words = words();
    } });
  } finally { MAN.managedHelperFact = real; }
  return at.words;
};
const UNREAD = 'DeepSeek cannot take this conversation now: its refusals could not be checked — nothing moved';
const rf = await refusedAhead(), rfX = await refusedAhead(engX("const byPress = underPress(e)", "const byPress = e.by === 'person'", 'the pool\'s words for a press', 'engine-press-the-pools-words'));
ok(eq(rf, [UNREAD]), '(r16801) the pool\'s own move to the place pressed is refused by the provider\'s check: the conversation is told once, in a press\'s words, that nothing moved', rf);
ok(eq(rfX, [UNREAD + '; the pool asks again later']), 'CONTROL (loaded, run): an engine copy that hands the press the pool\'s wording promises that the pool asks again ⇒ the leg goes RED', rfX);

report();
