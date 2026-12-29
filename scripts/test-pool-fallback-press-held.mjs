#!/usr/bin/env node
// A PERSON'S PRESS HELD ONLY FOR THE SPEND LEDGER's OWN WRITE (B-574d, 主开发 r15568 (1), r16751; lane lg-store-writes) — «Move to» or «Move back» of one
// conversation, its restart by a page or by the hub: every turn the ledger on disk has room for is used, the write that books more is kept back. The press
// is made by that write's LANDING, once — or, the write refused by the disk, its conversation says that nothing moved. Never lost without a word.
//   · meanwhile it is under way as a queued one is; the strip offers no second one; the hub's own stop ends the wait with a word of its own
//   · ONE bound a press, over its waits on that write alone (a turn in between, and what it does at its landing: -lands)
// The world: scripts/lib/pool-press-world.mjs. Beside it: test-pool-fallback-press (the fact, the doors), -ahead (a move or a restart ahead of the press),
// -plain (the pool's plain restart ahead of it), -ends (how a press ends). Each red copy is LOADED and RUN. Run: node scripts/test-pool-fallback-press-held.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, eq, pressHeld, heldStill, WHOLE, kept } from './lib/pool-press-world.mjs';

const { ok, report } = checker();
const M = mutantCopies('pool-press-held', REPO);
const engX = (from, to, why, name) => M.load('src/server/usage-pool-engine.js', anchored(ENG, from, to, why), name);

console.log('— a press held for the spend ledger\'s own write');
for (const [what, o] of [['«Move to», a page open', {}], ['«Move to», no page: the hub\'s own restart', { hub: true }], ['«Move back», a page open', { back: true }], ['«Move back», no page', { back: true, hub: true }]]) {
  const g = await pressHeld(o);
  ok(heldStill(g.before) && g.asked === 2 && g.gone === 1 && eq(g.own, [true]) && g.ended === (o.hub ? 1 : 0) && g.quiet, `(B-574d) ${what}: held for the spend ledger's own write, nothing is sent, ended or left half-moved, and a second page reads it as on its way; its landing asks ONCE more and the one move is made, still the person's own press (r15131)`, g);
  const f = await pressHeld({ ...o, end: (H) => H.refuse('ENOSPC') });
  ok(heldStill(f.before) && f.asked === 1 && f.gone === 0 && f.said === 1 && f.record, `(B-574d) ${what}: that write refused by the disk — nothing moved, the conversation says so once and holds the record it had`, f);
}
// …the strip too, after a pass that asks again about the conversation at its wall (the pool waits for an answer; this one has its own)
const strip = (back, engM = null) => { const at = {}; return pressHeld({ engM, back, end: async (H, { w, sid }) => { await w.pass(); at.fact = w.eng.fallbackFactOf(sid); at.asks = [...w.eng._fbAsks.values()].some((x) => x.sids.has(sid)); H.land(); } }).then((r) => ({ ...r, ...at })); };
const stTo = await strip(false), stBack = await strip(true);
ok(heldStill(stTo.before) && heldStill(stBack.before) && stTo.asks && stTo.fact === null && stTo.gone === 1 && !!stBack.fact && !!stBack.fact.on && stBack.fact.on.queued === true && stBack.gone === 1, '(r16751) while a press is held the strip offers no second one: no «Move to» though the pool asks again, and «Move back» says where it is going', { to: stTo.fact, asks: stTo.asks, back: stBack.fact });
const unseen = await strip(true, engX('if (w && w.waits) return w.to;', '', 'a held press no page is told of', 'engine-press-unseen')), offered = await strip(false, engX('  const noted = _fbPress.get(sid); if (noted && noted.waits) return null;', '', 'a held press the strip offers again', 'engine-press-offered-again'));
ok(!unseen.before.way && !(unseen.fact && unseen.fact.on && unseen.fact.on.queued) && !!(offered.fact && offered.fact.can), 'CONTROL (loaded, run): engine copies that do not count a held press as under way: the strip offers it again, a second page is told it does not wait ⇒ the legs go RED', { way: unseen.before.way, back: unseen.fact, to: offered.fact });
// (主开发 r16628) the hub's own stop ends that wait too: no write failed, and the conversation is not told that one did
const atStop = (engM = null) => pressHeld({ engM, end: (H) => { H.guard.endLandingWaits(); } }), st = await atStop();
const stX = await atStop(M.load('src/server/usage-pool-engine.js', anchored(ENG, '      const ends = SG.hubEnds();\n', '      const ends = false;\n', 'a stop read as a failed write'), 'engine-press-stop'));
ok(heldStill(st.before) && st.asked === 1 && st.gone === 0 && st.stopped === 1 && st.said === 0 && st.record, '(B-574d) the hub is told to stop while the press waits: nothing moved, the conversation says that VibeSpace was stopping — once, and no word of a write that failed', st);
ok(stX.stopped === 0 && stX.said === 1, 'CONTROL (loaded, run): an engine copy that does not look at the stop says that the record could not be saved ⇒ the leg goes RED', stX);
const twice = async (engM = null) => pressHeld({ engM, end: async (H, { w, asked, until, later }) => { await w.settle(); later(3000); H.land(); H.useUp(); await until(() => asked.length === 2); await w.settle(); H.land(); } });
const b2 = await twice(), bx = await twice(M.load('src/server/usage-pool-engine.js', anchored(ENG, 'left = p.left ?? SG.LEDGER_WAIT_MS;', 'left = SG.LEDGER_WAIT_MS;', 'a bound anew at each try'), 'engine-press-bound-anew'));
ok(b2.asked === 3 && b2.gone === 1 && kept(b2) && eq(b2.own, [true]), '(B-574d) the room of the landing used up before the press is judged again: it waits for the next one, under what is left of its ONE bound, and is still the person\'s own press (r15131)', b2);
ok(bx.bounds.length === 2 && bx.bounds[1] === WHOLE, 'CONTROL (loaded, run): an engine copy that gives each try a bound of its own waits the whole bound anew — a press could wait without end ⇒ the leg goes RED', bx.bounds);
const nobody = await pressHeld({ engM: M.load('src/server/usage-pool-engine.js', anchored(ENG, '    pressFallbackMove(e.poolId, e.sid, p.to, { again: p });\n    pumpFallbackMoves();\n', '    p.own = false; pressFallbackMove(e.poolId, e.sid, p.to, { again: p });\n    pumpFallbackMoves();\n', 'the press asked again as the pool\'s'), 'engine-press-not-own') });
ok(nobody.gone === 1 && eq(nobody.own, [false]), 'CONTROL (loaded, run): an engine copy whose landing forgets whose press it was: the restart reads as the pool\'s own, and an account saved before it would stand over the move ⇒ the legs go RED', nobody.own);

report();
