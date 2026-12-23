#!/usr/bin/env node
// HOW A PERSON'S PRESS ENDS (B-574d, 主开发 r16751, r16801; lane lg-store-writes): «Move to» or «Move back» of one conversation that the page answered «queued» has ONE end, and the
// person reads it in the conversation: the move is made, or a line says that nothing moved — once, and never of a move that was made.
//   · the ledger's write lands before anybody waits for it; by the landing no member can take the conversation back; its page cannot be sent to
//   · another process holds the ledger: the press asks the guard itself, once
//   · a line said once an episode is the first press's end alone: the second one's word is its own
//   · the conversation left its pool, or is gone, while its press waited: nothing is asked and nothing is said there
// The world: scripts/lib/pool-press-world.mjs. Beside it: test-pool-fallback-press (the fact, the doors), -held (the ledger's write), -ahead (a move or a
// restart ahead of the press), -plain (the pool's plain restart ahead of it). Each red copy is LOADED and RUN. Run: node scripts/test-pool-fallback-press-ends.mjs
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, ENG, SG, eq, ds, world, wall, NOT_MADE, nextSid, pressHeld, pressAt, waiting, failed } from './lib/pool-press-world.mjs';

const { ok, report } = checker();
const M = mutantCopies('pool-press-ends', REPO);
const engX = (from, to, why, name) => M.load('src/server/usage-pool-engine.js', anchored(ENG, from, to, why), name);

console.log('— how a press ends');
// …the ledger's write lands while «Move back» puts the conversation's record back as it was: nobody has begun to wait for it yet, and the next landing (whoever waits
// for one asks for one) is as far off as a slow storage makes it
const raced = (engM = null, none = false) => pressHeld({ engM, none, back: true, end: async (H, { w, asked, until }) => {
  const mode = (d) => Object.defineProperty(w.meta, 'mode', { configurable: true, ...d }); mode({ get: () => (asked.length === 2 ? 'hold' : 'ok') });
  H.land(); H.useUp(); if (!(await until(() => w.meta.held.length === 1)) || asked.length !== 2) throw new Error('NOT FORMED: refused again, its record is being put back');
  H.land(); H.keep(); mode({ value: 'ok', writable: true }); for (const f of w.meta.held.splice(0)) f();
} });
const ra = await raced(), raX = await raced(engX('SG.whenLedgerHasRoom(left)', 'SG.whenLedgerLands(left)', 'a landing that came before the wait', 'engine-press-late-to-the-landing'), true);
ok(ra.asked === 3 && ra.gone === 1 && eq(ra.own, [true]) && ra.quiet, '(B-574d) «Move back»: the write lands while its record is put back, before the press waits for it: the room is there, the press is asked again at once, whatever the next write takes', ra);
ok(raX.asked === 2 && raX.gone === 0, 'CONTROL (loaded, run): an engine copy that waits for a landing has missed the one that came, and waits for one more write with the room there ⇒ the leg goes RED', raX);
// …and by the landing there is nowhere to go back to: nothing moves, and the conversation says so — as for a press made in a turn, whose end finds no place, and for one
// whose page could not be sent to (that end is told twice, as a wait and as the answer; the word is one)
const nowhere = (engM = null, none = false) => pressHeld({ engM, none, back: true, end: async (H, { w }) => { wall(w); await w.pass(); H.land(); } });
const inTurn = (engM = null) => pressHeld({ engM, none: true, back: true, end: async (H, { w, s, sid, until }) => {
  await failed(H, w, sid, until); s._isStreaming = true; w.mute(() => w.eng.fallbackMoveBack(w.P, [sid])); if (!eq(waiting(w), [w.A])) throw new Error('NOT FORMED: the press waits for the turn');
  wall(w); await w.pass(); s._isStreaming = false; await w.pass();
} });
const unsent = (engM = null) => pressHeld({ engM, none: true, back: true, end: async (H, { w }) => { for (const c of w.client()) c.send = () => { throw new Error('its page is gone'); }; H.land(); } });
const no = await nowhere(), it = await inTurn(), un = await unsent();
ok(no.asked === 1 && no.gone === 0 && no.notMade === 1 && no.said === 0 && no.record, '(r16751) by the landing no member can take the conversation back: nothing moves, and the conversation says so, once', no);
ok(it.asked === 1 && it.gone === 0 && it.notMade === 1 && it.record && un.asked === 2 && un.gone === 0 && un.notMade === 1 && un.record, '(r16751) …a press that waited for a turn, whose end finds no member, and one whose page cannot be sent to: the same word, once', { it, un });
const noX = await nowhere(engX('  if (!said) sayNotMade(', '  if (false) sayNotMade(', 'a press that ends without a word', 'engine-press-no-word'), true), itX = await inTurn(engX('  if (!said) sayNotMade(', '  if (p.left !== null && !said) sayNotMade(', 'the word of a held press alone', 'engine-press-word-of-the-held')), unX = await unsent(engX('  if (e.over) return false; e.over = true;', '', 'a move with two ends', 'engine-press-two-ends'));
ok(noX.gone === 0 && noX.notMade === 0 && noX.said === 0 && itX.notMade === 0 && unX.notMade === 2, 'CONTROL (loaded, run): engine copies without that word, or with it for a held press alone, lose the press in silence; one that ends a move twice says it twice ⇒ the legs go RED', { noX, itX, unX });
// …ANOTHER PROCESS HOLDS THE LEDGER by then: no landing comes, the list of restarts held for one stays as it is, and there is room (none is kept from it). A press
// asks the guard itself, ONCE, and hears its word: the wait's own line the first time, the press's own where that line was said before
const elsewhere = (engM = null) => { const at = { asked: [], lines: [] }; return pressHeld({ engM, none: true, back: true, end: async (H, { w, sid, asked, until, bounds }) => {
  await failed(H, w, sid, until); const lines = () => w.cards.filter((c) => c.sid === sid).length, was = SG.whenLedgerHasRoom;
  SG.whenLedgerHasRoom = (ms) => { if (bounds.length > 6) w.sessions.delete(sid); return was(ms); };   // a copy that asks for ever is ended here
  fs.writeFileSync(path.join(H.dir, 'spend-budget.lock'), JSON.stringify({ pid: 424242, host: 'another-machine.example.invalid', ident: null, at: Date.now() })); H.refuse('ENOTKEEPER');   // the lock names another process, the next write meets it
  if (!(await until(() => !!H.guard.snapshot().ledgerHeldBy))) throw new Error('NOT FORMED: another process holds the ledger');
  for (let i = 0; i < 2; i++) { const a = asked.length, l = lines(); w.mute(() => w.eng.fallbackMoveBack(w.P, [sid])); await until(() => lines() > l || bounds.length > 6, 500); await w.settle(); at.asked.push(asked.length - a); at.lines.push(lines() - l); }
} }).then((r) => ({ ...r, ...at })); };
const el = await elsewhere(), elX = await elsewhere(engX('if (e.press) _restartsForLedger.delete(e.sid);', '', 'a press answered by the list', 'engine-press-asks-for-ever')), elS = await elsewhere(engX('((_restartSaid.get(sid) || {}).ep || 0) > ep;', 'true;', 'a wait taken for said', 'engine-press-taken-for-said'));
ok(eq(el.asked, [1, 1]) && eq(el.lines, [1, 1]) && el.bounds.length === 1 && el.notMade === 1 && el.gone === 0, '(r16751) another process holds the ledger: each press asks the guard once and its conversation says that nothing moved, once a press', el);
ok(elX.asked[0] === 0 && elX.bounds.length > 6 && eq(elS.lines, [1, 0]), 'CONTROL (loaded, run): an engine copy whose press is answered by the list of held restarts asks again without end; one that takes every wait for said loses the second press in silence ⇒ the leg goes RED', { asked: elX.asked, waits: elX.bounds.length, lines: elS.lines });
const left = await pressHeld({ none: true, end: async (H, { s }) => { s._accountId = 'sub-of-its-own'; H.land(); } });
const leftRefused = (engM = null) => pressHeld({ engM, none: true, end: async (H, { s }) => { s._accountId = 'sub-of-its-own'; H.refuse('ENOSPC'); } });
const leftR = await leftRefused(), leftX = await leftRefused(M.load('src/server/usage-pool-engine.js', anchored(ENG, '    if (!s || s._accountId !== e.poolId) return;   // it ended, or left the pool, while the press waited\n', '    if (!s) return;\n', 'a press said to a conversation that left'), 'engine-press-left'));
ok(left.before.asked === 1 && left.asked === 1 && left.gone === 0 && left.said === 0 && leftR.before.asked === 1 && leftR.asked === 1 && leftR.gone === 0 && leftR.said === 0, '(B-574d) the conversation left the pool while its press waited: the landing asks nothing, and neither it nor a write that fails says a word there', { left, leftR });
ok(leftX.said === 1, 'CONTROL (loaded, run): an engine copy that does not look tells a conversation that left the pool that nothing moved ⇒ the leg goes RED', leftX);
const LOST = M.load('src/server/usage-pool-engine.js', anchored(ENG, "  if (why === 'ledger-unwritten') { pressAtLanding(e, p); return false; }\n", "  if (why === 'ledger-unwritten') return false;\n", 'a press kept for no landing'), 'engine-press-lost');
const x1 = await pressHeld({ engM: LOST, none: true });
ok(x1.asked === 1 && x1.gone === 0 && x1.said === 0, 'CONTROL (loaded, run): an engine copy that keeps no press for the landing loses it without a word ⇒ the legs go RED', x1);
// (主开发 r16801 (S5)) A LINE THAT IS SAID ONCE AN EPISODE is the end of the first press alone: a conversation the provider could not resume says so once; the second press's own word
const noId = async (engM = null) => {
  const sid = nextSid(), w = world(engM ? { engM } : {}), out = []; w.client(); w.mk(sid, w.P, { claudeSessionId: null }); await w.pass();
  const words = () => w.cards.filter((c) => c.sid === sid).map((c) => c.text);
  for (let i = 0; i < 2; i++) { const n = words().length; pressAt(w, sid); for (let t = 0; t < 400 && words().length === n; t += 25) await w.settle(); await w.settle(); out.push(words().slice(n)); }
  return out;
};
const NO_ID = 'DeepSeek cannot take this conversation yet: it has no conversation of its own the provider could resume — nothing moved';
const ni = await noId(), niX = await noId(engX("return { moved: false, why: 'no-resume-id', told }; }", "return { moved: false, why: 'no-resume-id', told: true }; }", 'a line taken for said', 'engine-press-once-said'));
ok(eq(ni, [[NO_ID], [NOT_MADE('DeepSeek')]]), '(r16801) pressed twice on a conversation that has nothing to resume yet: the reason the first time, the press\'s own word the second, for that reason is said once an episode', ni);
ok(eq(niX, [[NO_ID], []]), 'CONTROL (loaded, run): an engine copy that takes the unwritten line for said loses the second press in silence ⇒ the leg goes RED', niX);
// …«Move back» pressed again while the first is held for the ledger's write: on its way already, one move
const heldTwice = (engM = null) => { const at = {}; return pressHeld({ engM, back: true, end: (H, { w, sid }) => { at.door = w.mute(() => w.eng.fallbackMoveBack(w.P, [sid])); at.A = w.A; H.land(); } }).then((r) => ({ ...r, ...at })); };
const h2 = await heldTwice(), h2X = await heldTwice(engX(' || !!(h0 && h0.waits && h0.to === to)', '', 'a held press nobody counts', 'engine-press-held-not-counted'));
ok(h2.door.queued === 0 && h2.door.already === 1 && h2.door.to === h2.A && h2.door.toLabel === 'Member A' && h2.gone === 1 && h2.quiet, '(r16801) «Move back» pressed again while the first press waits for the ledger\'s write: the page is told that it is on its way to Member A already, and there is one move', h2);
ok(h2X.door.queued === 1 && h2X.door.already === 0, 'CONTROL (loaded, run): an engine copy that does not count a held press answers «queued» a second time ⇒ the leg goes RED', h2X.door);
// …and a press goes with its conversation: gone while the press waited, nothing of it is left for whatever stands there later
const swept = (engM = null) => { const at = {}; return pressHeld({ engM, none: !engM, end: (H, { w, s, sid }) => {
  w.sessions.delete(sid); w.mute(() => w.eng.pumpFallbackMoves()); w.sessions.set(sid, s); at.way = w.eng.fallbackMoveOf(sid, Date.now(), { made: false }); H.land();
} }).then((r) => ({ ...r, ...at })); };
const sw = await swept(), swX = await swept(engX('for (const m of [_fbBackoff, _fbPress])', 'for (const m of [_fbBackoff])', 'a press nobody sweeps', 'engine-press-never-swept'));
ok(sw.way === null && sw.gone === 0 && sw.quiet && sw.said === 0, '(r16801) the conversation is gone while its press waits: the press goes with it, the landing asks nothing', sw);
ok(swX.way === ds.id && swX.gone === 1, 'CONTROL (loaded, run): an engine copy that keeps the press of a conversation that is gone moves what stands there later ⇒ the leg goes RED', swX);

report();
