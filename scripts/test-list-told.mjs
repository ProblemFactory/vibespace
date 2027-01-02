#!/usr/bin/env node
// THE LIST NEVER GOES ON SAYING THAT A TURN RUNS WHICH IS OVER (主开发 r20265; src/server/list-told.js). A new chat learns its id in the middle of its first turn, and the whole list is told for that: it says «it runs». Where the turn began and ended between two looks, the looks saw it at rest before and
// behind, and nobody was told: up to a minute every page, its team and every other front end had it at work. Real turn facts (src/server/turn-facts.js), pages made up here.
//   ① every order, up to six steps, of: a turn begins · it ends · it stands still for the person · the list is told for another reason · a page comes · the hub looks: behind a look every page holds what is so, and nobody is told what everybody has · ② by the clock: an end is on every page within half a second, whenever the looks fall
//   ③ whoever follows the turns (a team's tasks) hears of each that was seen, told or not · ④ the hub asks it so: server.js · ⑤ where some turn moves with every look: what the tellings take of the time · the reds: as it was
// Run: node scripts/test-list-told.mjs
import { anchored } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), FILE = 'src/server/list-told.js', text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const LT = require(path.join(REPO, FILE)), { turnDigest, turnOf } = require(path.join(REPO, 'src/server/turn-facts.js')), M = mutantCopies('list-told', REPO), WAS = require(M.write(FILE, anchored(text(FILE), 'if (held.size ? [...held].some((h) => h !== is) : other) again();', 'if (other) again();', 'the look compares with itself'), 'was'));

/** a hub with one chat, and its pages: what each of them was told last */
function world(mod) {
  const s = { mode: 'chat', _isStreaming: false, _turnState: 'idle', _turnStateSeen: true }, live = new Map([['a', s]]), pages = [null], w = { told: 0, heard: 0, pages, is: () => turnOf(s), turn(on, state) { s._isStreaming = on; s._turnState = state; } };
  w.all = () => { w.told++; it.toOne(); pages.fill(turnOf(s)); it.toAll(); }; w.comes = () => { it.toOne(); pages.push(turnOf(s)); };   // (as server.js has it: the one builder says `toOne`, the one sender to all `toAll`)
  const it = mod.create({ digest: () => turnDigest(live), now: () => 0, tell: w.all, moved: () => { w.heard++; } }); w.look = it.look; w.all(); w.look(); w.told = w.heard = 0; return w;
}
const STEPS = { begins: (w) => w.turn(true, 'running'), ends: (w) => w.turn(false, 'idle'), stands: (w) => w.turn(true, 'requires_action'), told: (w) => w.all(), comes: (w) => w.comes(), look: (w) => w.look() }, NAMES = Object.keys(STEPS);
/** every order of up to `most` steps, and a look behind each → how many, and the shortest in which a page holds another one than is so, or in which all are told what they have */
function every(mod, most) {
  let n = 0; const lies = [], again = []; const walk = (way) => { if (way.length) { n++; const w = world(mod); for (const k of way) STEPS[k](w); w.look(); if (w.pages.some((p) => p !== w.is())) lies.push(way); const had = w.told; w.look(); if (w.told !== had) again.push(way); } if (way.length < most) for (const k of NAMES) walk([...way, k]); };
  walk([]); const first = (l) => l.sort((a, b) => a.length - b.length)[0] || null; return { n, lies: first(lies), again: first(again) };
}
{
  const now = every(LT, 6), was = every(WAS, 4);
  ok(now.n > 50000 && now.lies === null, `①: ${now.n} orders of up to six steps, and behind a look no page holds another turn than the one that is so`, now.lies); ok(now.again === null, '…and where nothing moved nobody is told again', now.again);
  ok(was.lies && was.lies.join(' → ') === 'begins → told → ends', `RED (as it was, the look compared with the look before it): ${was.lies && was.lies.join(' → ')}`, was);
}
{
  // ②: a turn of `long` ms that begins at 0; the list is told for another reason at `at`; the looks come at `from`, and then each LOOK_MS
  const late = (mod, every_) => { let worst = 0, n = 0; for (const long of [5, 60, 300, 390, 410, 900, 1300]) for (let at = 1; at < long; at += Math.max(1, Math.floor(long / 7))) for (let from = 0; from < every_; from += 20) {
    const w = world(mod); let cured = null; n++; for (let t = 0; t <= long + 3000 && cured === null; t++) { if (t === 1) STEPS.begins(w); if (t === at) w.all(); if (t === long) STEPS.ends(w); if (t % every_ === from) w.look(); if (t >= long && w.pages.every((p) => p === 'idle')) cured = t - long; } worst = Math.max(worst, cured === null ? Infinity : cured); } return { worst, n }; };
  const now = late(LT, LT.LOOK_MS), was = late(WAS, 1000); ok(now.worst < 500, `②: of ${now.n} turns, the last page knows of the end ${now.worst} ms behind it at the latest: within half a second`, now); ok(was.worst === Infinity, 'RED (as it was, a look a second that compared with itself): of some nobody is ever told', was);
}
{
  const w = world(LT); STEPS.begins(w); w.all(); w.look(); ok(w.told === 1 && w.heard === 1, '③: a turn that everybody was told of already: whoever follows the turns hears of it with the look, and the list is not told once more', { told: w.told, heard: w.heard });
  STEPS.ends(w); w.look(); ok(w.told === 2 && w.heard === 2, '…and of its end, with the list', { told: w.told, heard: w.heard }); const x = world(LT); STEPS.begins(x); x.all(); STEPS.ends(x); x.look(); ok(x.told === 2 && x.heard === 0, '…of one that came and went between two looks only the list says anything', { told: x.told, heard: x.heard });
}
{
  const src = text('server.js'); ok(/function activeSessionsPayload\(\) \{\n[^\n]*\n  require\('\.\/src\/server\/list-told\.js'\)\.toOne\(\);/.test(src) && /sessions: activeSessionsPayload\(\) \}\); require\('\.\/src\/server\/list-told\.js'\)\.toAll\(\);/.test(src), '④: the one place that makes the list says that it was told, and the one that sends it to all says so');
  ok(/list-told\.js'\)\.install\(\{ digest: \(\) => `\$\{turnDigest\(activeSessions\)\}\|[^\n]*tell: broadcastActiveSessions, moved: \(\) => \{[^\n]*turnsMoved\(\);[^\n]*moved\(\); \} \}\)/.test(src), '…the looks are the turns, the lines and the terminals, by the one broadcast; the teams\' tasks are asked behind them');
}
{
  // ⑤: for a minute some turn moves before every look, and the whole list takes `cost` ms to make and send (16, 37, 152: measured with 100, 300, 1000 conversations)
  const busy = (mod, cost) => { let t = 0, told = 0, turn = 0; const it = mod.create({ digest: () => String(turn), tell: () => { told++; t += cost; it.toAll(); }, now: () => t }); it.toAll(); for (let k = 1; k <= 150; k++) { t = Math.max(t, k * LT.LOOK_MS); turn++; it.look(); } const last = told; for (let k = 151; k < 154; k++) { t = k * LT.LOOK_MS; it.look(); } return { a: last / 60, share: (last * cost) / 60000, caught: told - last }; };
  const few = busy(LT, 16), some = busy(LT, 37), many = busy(LT, 152), FREE = require(M.write(FILE, anchored(text(FILE), 'if (t - at < rest) return; ', '', 'no rest between'), 'no-rest')), un = busy(FREE, 152);
  ok(few.a > 2.2 && some.a > 2.0 && some.share < 0.1, '⑤: with a hundred or three hundred conversations every look may tell it, and that takes less than a tenth of the time', { few, some }); ok(many.a < 1 && many.share < 0.152 && many.caught === 1, '…with a thousand every third look does, no dearer than the one a second that it was, and what moved meanwhile is told then, once', many);
  ok(un.share > 0.25, `RED (no rest between): a thousand conversations would take ${(un.share * 100).toFixed(0)} % of the hub's time`, un);
}
report();
