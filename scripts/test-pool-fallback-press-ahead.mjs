#!/usr/bin/env node
// A PERSON'S PRESS («Move to», «Move back» of one conversation) WITH SOMETHING AHEAD OF IT (主开发 r16751, r16799, r16801; lane lg-store-writes): a move of the
// conversation on its way, or a restart of it standing in the hub's line. The door says «already on its way to …» with the place THAT one goes to, never «queued»; the press is
// noted all the same, and where what is ahead is not made after all it has its one end: it goes on by itself, or its conversation says that nothing moved. Ahead stands
//   · a fallback move's own restart, at its turn held for the spend ledger, refused, or its window cleared; past ten minutes too
//   · a move to ANOTHER place, the person's own or the pool's, that is not made
//   · a resume somebody else asked for, which answers for no press
//   · the pool's own move to the SAME place, refused by the provider: a press's words, never the pool's
// The world: scripts/lib/pool-press-world.mjs. Beside it: test-pool-fallback-press (the fact, the doors), -held (the ledger's write), -plain (the pool's plain restart
// ahead), -ends (how a press ends).
// Each red copy is LOADED and RUN. Run: node scripts/test-pool-fallback-press-ahead.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, eq, ds, world, onFbRec, alreadyTo, NOBODY, nextSid, pressHeld, write, pressOther, waiting, failed } from './lib/pool-press-world.mjs';

const require = createRequire(import.meta.url), MAN = require(path.join(REPO, 'src/managed-claude-settings.js'));
const { ok, report } = checker();
const M = mutantCopies('pool-press-ahead', REPO);
const engX = (from, to, why, name) => M.load('src/server/usage-pool-engine.js', anchored(ENG, from, to, why), name);

console.log('— a press with a move or a restart ahead of it');
// …and pressed again while the first one's restart stands in the hub's line, its slot freed (90 s in the product): the queue lets the second go, that restart answers
// for it. Held for the ledger's write when its turn comes, the press made LAST is the one that waits. `ms`: how long the first stood there (past ten minutes the
// queue lets the second try, and the line answers that a restart of it is in line already)
const behind = (engM = null, none = false, ms = 0) => pressHeld({ engM, none, back: true, hub: true, landingMs: 40, end: async (H, { w, s, sid, asked, until, road, later }) => {
  const open = road.shut(); H.land(); H.useUp();
  if (!(await until(() => s._heldRestartAskedAt > 0 && !w.eng._fbInFlight.size && !w.eng._fbQueue.size))) throw new Error('NOT FORMED: the restart stands in the line, its slot is freed');
  later(ms); const r = w.mute(() => w.eng.fallbackMoveBack(w.P, [sid]));
  if (!(await until(() => !w.eng._fbInFlight.size)) || !alreadyTo(r, w.A, 'Member A') || w.eng._fbQueue.size || asked.length !== 1) throw new Error(`NOT FORMED: pressed again, told that it is on its way to Member A already, and let go for that restart — ${JSON.stringify(r)}`);
  open(); await until(() => asked.length === 2); await w.settle(); H.land();
} });
const be = await behind(), beX = await behind(M.load('src/server/usage-pool-engine.js', anchored(anchored(ENG, 'return last && last.behind && last.behind === e.asked ? last : e.press; }', 'return e.press; }', 'a press nobody answers for'), ...NOBODY, 'a press nobody answers for'), 'engine-press-behind-a-restart'), true);
ok(be.asked === 3 && be.gone === 1 && be.ended === 1 && eq(be.own, [true]) && be.quiet, '(r16751) pressed again while the first press\'s restart stands in the hub\'s line, and that restart is then held for the ledger\'s write: the last press waits for it, one move', be);
ok(beX.asked === 2 && beX.gone === 0 && beX.said === 0, 'CONTROL (loaded, run): an engine copy whose restart answers for its own press alone loses both without a word ⇒ the leg goes RED', beX);
const jo = await behind(null, false, 11 * 60e3), joX = await behind(engX("  if (why === 'joined' && ahead) {", '  if (false) {', 'a press the line joined to another', 'engine-press-joined'), true, 11 * 60e3);
ok(jo.asked === 3 && jo.gone === 1 && jo.ended === 1 && jo.quiet, '(r16751) …and the same eleven minutes later, when that restart still stands in the line', jo);
ok(joX.asked === 2 && joX.gone === 0 && joX.said === 0, 'CONTROL (loaded, run): an engine copy that forgets a press the line joined to a restart of it loses both ⇒ the leg goes RED', joX);
// …and a press of ANOTHER place is not judged by a move that is not made, whoever made it and whenever it ends: refused before it starts (it rode the person's own move,
// or the pool's), or at its restart's turn in the hub's line. It goes on by itself (seen in the queue, a turn holds it there), and never lent that move its mark
const rides = (pool, engM = null) => { const at = {}; return pressHeld({ engM, none: true, end: async (H, { w, s, sid, until }) => {
  if (pool) w.am.updatePool(w.P, { crossProvider: 'allow' }); const go = write(w); if (pool) await w.pass(); else H.land();
  if (!(await until(() => w.meta.held.length === 1))) throw new Error('NOT FORMED: a move of it writes its record');
  const e = [...w.eng._fbInFlight.values()][0]; at.by = e.by; at.door = pressOther(w, sid); at.own = e.own === true;
  s._isStreaming = true; w.am.updatePool(w.P, { fallbackProviders: [] }); go(); await w.settle(); await w.settle(); at.to = waiting(w);
} }).then((r) => ({ ...r, ...at })); };
const passed = (engM = null, cleared = false) => { const at = {}; return pressHeld({ engM, none: true, hub: true, landingMs: 40, end: async (H, { w, s, sid, until, road }) => {
  const open = road.shut(); H.land();
  if (!(await until(() => s._heldRestartAskedAt > 0 && !w.eng._fbInFlight.size && !w.eng._fbQueue.size))) throw new Error('NOT FORMED: the restart stands in the line, its slot is freed');
  at.door = pressOther(w, sid); if (w.eng._fbQueue.size) throw new Error('NOT FORMED: let go for the restart on its way');
  s._isStreaming = true; if (cleared) s.claudeSessionId = 'cid-another'; else w.am.updatePool(w.P, { fallbackProviders: [] }); open(); await w.settle(); await w.settle(); at.to = waiting(w);
} }).then((r) => ({ ...r, ...at })); };
const judgedByAnother = engX("  if (!here || (e.by !== 'person' && !said)) return", "  if (here && e.by !== 'person' && !said) return", 'a press of another place that ends with the move it rode', 'engine-press-ends-with-another');
const goesOn = (r) => alreadyTo(r.door, ds.id, 'DeepSeek') && eq(r.to, ['pv-other']) && r.gone === 0 && r.quiet;
const rp = await rides(false), ro = await rides(true), pa = await passed(), pc = await passed(null, true);
ok(goesOn(rp) && rp.by === 'person' && rp.own === true && goesOn(ro) && ro.by === 'pool' && ro.own === false && goesOn(pa) && goesOn(pc), '(r16751) pressed to another place while a move of the conversation is on its way, and that move is not made after all — the person\'s own, the pool\'s, or one refused at its turn in the hub\'s line, the window cleared meanwhile too: the page is told where it is going, and the last press goes on by itself', { rp, ro, pa, pc });
const rpX = await rides(false, judgedByAnother), paX = await passed(judgedByAnother), pcX = await passed(engX("try { s._heldRestartAskedAt = 0; } catch { } waited('its window holds another conversation');", "waited('its window holds another conversation');", 'a stamp left behind', 'engine-press-behind-nothing'), true), roX = await rides(true, engX('  if (e.to === p.to) e.own = p.own', '  e.own = p.own', 'the mark lent to another place', 'engine-press-lends-its-mark'));
ok(eq(rpX.to, []) && eq(paX.to, []) && eq(pcX.to, []) && roX.own === true, 'CONTROL (loaded, run): an engine copy that ends such a press with the move it rode, one that leaves the stamp of a restart that is over, and one that marks a move to a place nobody pressed ⇒ the leg goes RED', { person: rpX.to, line: paX.to, cleared: pcX.to, own: roX.own });
// …THE PLACE THE DOOR NAMES is where what is ahead really goes: a move that has its place in the hub's line has not touched the conversation's link yet
const paL = await passed(engX('to = (known && known.own && known.to) || linkMemberOf(s, told)', 'to = linkMemberOf(s, told)', 'the link read for the move', 'engine-press-door-reads-the-link'));
ok(paL.door.already === 1 && paL.door.toLabel === 'Member A', 'CONTROL (loaded, run): an engine copy whose door reads the link alone names the member the conversation is leaving ⇒ the leg goes RED', paL.door);
// …and «Move back» goes to the member that can take the conversation NOW, not the one of the press's instant: whoever presses while it is under way hears THAT one. The pool's
// default moves twice here: the member pressed first is A, the move goes to B, and A is the one again before its record is written
const elsewhere = async (engM = null) => {
  const sid = nextSid(), w = world({ ...(engM ? { engM } : {}), aHealthy: true, bHealthy: true }), s = onFbRec(w, sid, { fromModel: 'sonnet' }), back = () => w.mute(() => w.eng.fallbackMoveBack(w.P, [sid])); w.client(); await w.pass();
  s._isStreaming = true; const first = back(); if (first.queued !== 1 || !eq(waiting(w), [w.A])) throw new Error(`NOT FORMED: the press for Member A waits for the turn — ${JSON.stringify(first)}`);
  w.am.setPoolTarget(w.P, w.B); const go = write(w); s._isStreaming = false; w.mute(() => w.eng.pumpFallbackMoves());
  for (let i = 0; i < 80 && !w.meta.held.length; i++) await w.settle(); if (w.meta.held.length !== 1) throw new Error('NOT FORMED: the move writes its record');
  const second = back(); w.am.setPoolTarget(w.P, w.A); const third = back();
  go(); for (let i = 0; i < 80 && !w.restarts().length; i++) await w.settle(); await w.settle();
  return { second, third, B: w.B, to: w.restarts().map((t) => t.to), A: w.A, quiet: !w.cards.some((c) => /^Could not move to /.test(c.text)) };
};
const toB = (r) => alreadyTo(r.second, r.B, 'Member B') && alreadyTo(r.third, r.B, 'Member B'), ew = await elsewhere();
ok(toB(ew) && eq(ew.to, [ew.A]) && ew.quiet, '(r16801) «Move back» whose move goes to another member than at the press: pressed again, the page is told that one, whatever a press made now would choose; that move not made, the last press goes on to its own place, one move', ew);
const ewX = await elsewhere(engX("  e.to = to;   // a press goes to", "  // a press goes to", 'the member of the press\'s instant', 'engine-press-back-elsewhere')), ewT = await elsewhere(engX('going = way ? way.to : to;', 'going = to;', 'the place pressed for the place it goes to', 'engine-press-back-names-the-press'));
ok(!toB(ewX) && ewX.second.toLabel === 'Member A' && !toB(ewT) && ewT.third.toLabel === 'Member A', 'CONTROL (loaded, run): an engine copy that keeps the member of the press\'s instant, and one whose «Move back» names the place pressed ⇒ the leg goes RED', { ewX, ewT });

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
const rf = await refusedAhead(), rfX = await refusedAhead(engX("const byPress = e.by === 'person' || !!(e.press && e.press.to === e.to)", "const byPress = e.by === 'person'", 'the pool\'s words for a press', 'engine-press-the-pools-words'));
ok(eq(rf, [UNREAD]), '(r16801) the pool\'s own move to the place pressed is refused by the provider\'s check: the conversation is told once, in a press\'s words, that nothing moved', rf);
ok(eq(rfX, [UNREAD + '; the pool asks again later']), 'CONTROL (loaded, run): an engine copy that hands the press the pool\'s wording promises that the pool asks again ⇒ the leg goes RED', rfX);

report();
