#!/usr/bin/env node
// A PERSON'S PRESS HELD FOR THE SPEND LEDGER's OWN WRITE, AT ITS LANDING (B-574d, 主开发 r16751; lane lg-store-writes): the second half of test-pool-fallback-press-held,
// moved word for word (lane bl-ci, 主开发 r18795: that suite read 9.8 s of a quick test's ten).
//   · it does at its landing what a press does at that instant: the place pressed last wins, the pool's own move of it is ridden
//   · ONE bound a press, over its waits on that write alone: a turn in between is not counted
// The world: scripts/lib/pool-press-world.mjs. Each red copy is LOADED and RUN. Run: node scripts/test-pool-fallback-press-lands.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, eq, ds, fbItems, pressHeld, WHOLE, kept, write, pressOther, waiting } from './lib/pool-press-world.mjs';

const { ok, report } = checker();
const M = mutantCopies('pool-press-held', REPO);
const engX = (from, to, why, name) => M.load('src/server/usage-pool-engine.js', anchored(ENG, from, to, why), name);

console.log('— a press held for the spend ledger\'s own write, at its landing');
// (主开发 r16751) A HELD PRESS DOES AT ITS LANDING WHAT A PRESS DOES AT THAT INSTANT, AND THE PLACE PRESSED LAST WINS. `write` holds the next record's
// write back, so a move is ON ITS WAY for as long as a leg needs; `go` lets it land
const LAST = "    if (_fbPress.get(e.sid) !== p) return;\n    p.waits = false;\n";
// …pressed again, to the same place, while the first waits: the list's own press this time, its move on its way when the write lands
const again = (engM = null) => pressHeld({ engM, end: async (H, { w, asked, until, later }) => {
  await w.pass(); const go = write(w), r = w.mute(() => w.eng.answerCrossProviderAsk((fbItems(w).filter((x) => x.status === 'open').pop() || { action: {} }).action.askId, { answer: 'once' }));
  if (!(r && r.queued === 1 && await until(() => w.meta.held.length === 1))) throw new Error('NOT FORMED: the second press is on its way');
  later(3000); H.land(); H.useUp(); await w.settle(); go(); await until(() => asked.length === 2); await w.settle(); H.land();
} });
const ag = await again(), agX = await again(engX(LAST, "    const l = _fbPress.get(e.sid); if (l !== p) { l.left = Math.max(0, left - (Date.now() - from)); return; }\n    p.waits = false;\n", 'the older press writes its bound onto the newer one', 'engine-press-older-bound'));
ok(ag.asked === 3 && ag.gone === 1 && eq(ag.own, [true]) && eq(ag.bounds, [WHOLE, WHOLE]) && ag.quiet, '(r16751) pressed again while the first press waits: one move, by the newer press and under ITS bound, which the older one\'s end does not touch; the first was this conversation\'s own, and so is the move', ag);
ok(kept(agX), 'CONTROL (loaded, run): an engine copy whose older press writes its bound onto the entry on its way cuts the newer press\'s wait short ⇒ the leg goes RED', agX.bounds);
// …and to ANOTHER place, waiting in the queue behind a turn when the first one's write lands (or fails)
const other = (engM = null, end = (H) => H.land()) => { const at = {}; return pressHeld({ engM, none: true, end: async (H, { w, s, sid }) => {
  s._isStreaming = true; at.queued = pressOther(w, sid).queued; end(H); await w.settle(); const to = () => waiting(w); at.to = to();
  w.am.updatePool(w.P, { crossProvider: 'allow' }); await w.pass(); at.pass = to();   // …and the pool's own pass, which would take it to its own choice
} }).then((r) => ({ ...r, ...at, ds: ds.id })); };
const ot = await other(), otF = await other(null, (H) => H.refuse('ENOSPC')), otX = await other(M.load('src/server/usage-pool-engine.js', anchored(anchored(ENG, LAST, '    p.waits = false;\n', 'the older press asked again'), '  if (again && last !== again) return null;\n', '', 'the older press asked again'), 'engine-press-older-wins'));
ok(ot.queued === 1 && eq(ot.to, ['pv-other']) && ot.gone === 0 && eq(otF.to, ['pv-other']) && otF.quiet, '(r16751) pressed to another place while the first press waits: the place pressed LAST stands, whether the first one\'s write lands or fails, and nothing is said of the older one', { ot, otF });
const otP = await other(engX("  if (q && q.by === 'person' && by !== 'person') return q;", '', 'the pool\'s pass over a person\'s press', 'engine-press-under-the-pass'));
ok(eq(ot.pass, ['pv-other']) && eq(otP.to, ['pv-other']) && eq(otP.pass, [ds.id]), '(r16751) the pool\'s own pass, which may move by now, leaves that press where the person put it — CONTROL (loaded, run): an engine copy whose pass puts its own choice in its place ⇒ RED', { now: ot.pass, copy: otP.pass });
ok(eq(otX.to, [ds.id]), 'CONTROL (loaded, run): an engine copy whose older press is asked again puts the place pressed first over the last one ⇒ the leg goes RED', otX.to);
// …and the pool's OWN move of it on its way at that instant («Move without asking» switched on meanwhile): it is this conversation's own press from then on
const pools = (engM = null, { never = false, none = false } = {}) => pressHeld({ engM, none, end: async (H, { w, until }) => {
  w.am.updatePool(w.P, { crossProvider: 'allow' }); const go = write(w); await w.pass();
  if (!(await until(() => [...w.eng._fbInFlight.values()].some((e) => e.by === 'pool')))) throw new Error('NOT FORMED: the pool\'s own move is on its way');
  H.land(); await w.settle(); if (never) w.am.updatePool(w.P, { crossProvider: 'never' }); go();
} });
const po = await pools(), poX = await pools(engX('  if (e.to === p.to) e.own = p.own', "  if (e.to === p.to && e.by === 'person') e.own = p.own", 'the mark on a person\'s entry alone', 'engine-press-own-person-entry'));
ok(po.gone === 1 && eq(po.own, [true]) && po.quiet, '(r16751) the pool\'s own move of the conversation is on its way when the press lands: one move, and it carries the person\'s own press, as with a press made at that instant', po);
ok(poX.gone === 1 && eq(poX.own, [false]), 'CONTROL (loaded, run): an engine copy that marks a person\'s entry alone: the move reads as the pool\'s own ⇒ the leg goes RED', poX.own);
// …and that move is not made after all (the pool's setting turned back while its record was written): the press is its own authority
const nv = await pools(null, { never: true }), nvX = await pools(engX('  if (!here || (e.by !== \'person\' && !said)) return', '  if (!here) return', 'a press lost with the pool\'s move', 'engine-press-lost-with-the-pools'), { never: true, none: true });
ok(nv.asked === 2 && nv.gone === 1 && eq(nv.own, [true]) && nv.quiet, '(r16751) the pool\'s own move that carried the press is not made, its setting turned back meanwhile: the press goes on by itself, one move, the person\'s own', nv);
ok(nvX.asked === 1 && nvX.gone === 0 && nvX.said === 0, 'CONTROL (loaded, run): an engine copy that ends the press with the pool\'s move moves nothing ⇒ the leg goes RED', nvX);
// (P2) a turn in between, and what was left of the press's ONE bound: only its waits on the ledger's write are counted, never the twenty seconds of a turn — one that
// began while its record was written, or one that began while it waited and that the queue waited out
const turned = ({ back = false, wrote = true, engM = null } = {}) => pressHeld({ engM, back, end: async (H, { w, s, asked, until, later }) => {
  await w.settle(); const go = wrote ? write(w) : null; if (!wrote) s._isStreaming = true; later(3000); H.land(); H.useUp();
  if (wrote) { if (!(await until(() => w.meta.held.length === 1))) throw new Error('NOT FORMED: the press asked again writes its record'); s._isStreaming = true; go(); }
  if (!(await until(() => w.eng._fbQueue.size === 1))) throw new Error('NOT FORMED: a turn began, the press waits for its stop');
  later(20000); s._isStreaming = false; w.mute(() => w.eng.pumpFallbackMoves()); await until(() => asked.length === 2); await w.settle(); H.land();
} });
const byClock = engX('SG.whenLedgerHasRoom(left)', 'SG.whenLedgerHasRoom((p.by = p.by || from + left) - from)', 'the bound as an instant', 'engine-press-bound-by-the-clock');
for (const [what, o] of [['«Move to», a turn that began while its record was written', {}], ['«Move to», a turn that began while it waited', { wrote: false }], ['«Move back», a turn that began while its record was written', { back: true }], ['«Move back», a turn that began while it waited', { back: true, wrote: false }]]) {
  const tu = await turned(o);
  ok(tu.asked === 3 && tu.gone === 1 && eq(tu.own, [true]) && kept(tu) && tu.said === 0, `(r16751) ${what}: held again after it, the press has what was left of its ONE bound — the turn's own twenty seconds are not counted — and is still the person's own`, tu);
}
for (const wrote of [true, false]) { const tuX = await turned({ wrote, engM: byClock });
  ok(tuX.bounds.length === 2 && tuX.bounds[1] < 0 && tuX.gone === 0 && tuX.said === 1, `CONTROL (loaded, run): an engine copy whose bound is an instant counts the turn (${wrote ? 'its record' : 'its wait'}): the press is over, and its conversation is told of a write that did not fail ⇒ the leg goes RED`, tuX); }

report();
