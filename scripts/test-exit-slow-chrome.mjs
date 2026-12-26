#!/usr/bin/env node
// THE EXIT ON A SLOW LINK — A STAYED go() IS SUSPENDED, NEVER FORGOTTEN, in a real Chrome both ways of the back/forward
// cache (lane phone-back-reload, acceptance rounds 4 and 7). test-exit-hop-chrome's harness: a throwaway server in a git
// worktree (the built public/ overlaid), another site beside it (the page before VibeSpace; the older document's
// embedded page), headless Chrome over raw CDP at 382×580 (an Android UA, touch, hover:none / pointer:coarse), the
// BROWSER's own back (Alt+Left); the network is slowed per document with the Fetch domain (the older document's HTML
// held — a cold cache on a slow link; the HTTP cache off while it is held). Chrome is launched twice — the cache OFF,
// then ON — and each road runs on a bundle rebuilt with ROUND 3's rules (RED: the bound drops the intent and watches
// nothing after, no re-arm, a tap only drops the intent, no incident for a late landing) — ⑨ ⑩ on ROUND 6's (cb8c0a86:
// while the go() is pending, a tap at the first pointerdown or keydown) — then on the shipped one:
//   ⑤ the exit on a slow link: G7's road (one iframe link followed inside the older document, so the exit's go() lands
//      ON it), the older document's HTML answering in 3.5 s — round 3 dropped the intent at the 3 s bound and the older
//      document booted with none, filing nothing (the owner's silent load); shipped: it goes on — the tab ends on the
//      page before VibeSpace; the diary has the stay AND the late commit (leave why cancelled, rearm, leave slow ≈3500)
//   ⑥ the same at 12 s, past the intent's 10 s window: the older document boots and files ONE incident «a slow exit»
//      (round 3: none)
//   ⑦ a cancelled exit, then a back: G3's road onto a page before VibeSpace that answers 204 — after the stay, the next
//      back is ours: the 「再返回一次退出」 toast on the same document (round 3: no sentinel above the page — the
//      browser's own back LOADED the older document). A key of the person's goes ahead of that back (keyAhead, r17872): with
//      no input at all the browser steps over the page, by row B-0673 as it was closed, and so did once a back that ran
//      before the browser had heard its own key
//   ⑧ a tap while the exit's go() is pending (G7's road, the older document answering in 6 s; the tap — its pointerdown
//      and pointerup, round 7 — 1 s in): the go() is ABORTED by the step onto the sentinel above — the page stays,
//      re-armed, the older document never loads (round 3: the traversal went on and the older document booted — the tap
//      lost)
//   ⑨ a PAN while the exit's go() is pending (the same road; CDP touch moves 1 s in — the page gets a pointerdown, then
//      the pointercancel of the touch the browser took): no tap — the stay at 3 s, the commit at 6 s, the older document
//      goes on, the tab outside (round 6: the pointerdown was the tap — the step up cancelled the exit)
//   ⑩ a MOUSE's back button while the exit's go() is pending (CDP Input.dispatchMouseEvent button 'back' 1 s in — the
//      page gets its pointerdown and pointerup, button 3, and the browser goes back at the release): no tap — no step;
//      the browser's own back aborts the pending go() and takes the tab onto the page before VibeSpace, the older
//      document never loads (round 6: read as a tap — the step up ran, the exit cancelled)
// Its own clock: 840 s (suite-watchdog); run bare it assumes its ci.mjs row's budget (900 s) and says so at start.
// Requires google-chrome (SKIP without) and a fresh `npm run build`. Run: node scripts/test-exit-slow-chrome.mjs
// 主开发 r11904: the world, its helpers, its bundles and its roads live in scripts/lib/exit-slow-world.mjs (moved verbatim, shared
// with the exit-forward measure); importing it builds the world. This file keeps its own checks, counts and verdict.
import './scratch.mjs';   // test-architecture §113: the scratch import first
import { verdictOf, gateOf } from './lib/check.mjs';
import { ROUND3, ROUND6, buildRound, useBundle, realBundle, launch, quit, pageErrors, sleep, slowRoad, cancelBackRoad, probeLine, probeNotice, tapRoad, pendingRoad, ORIGIN, AUX } from './lib/exit-slow-world.mjs';
import { factsLines } from './joint-step.mjs';
let pass = 0, fail = 0;
// A SCENE THAT DID NOT FORM (主开发 r5133, Chrome 158): a road onto a page that must be ASKED AGAIN judges nothing of the
// product when the browser's back/forward cache showed that page again instead — such a leg is a NAMED, COUNTED skip (the
// gate's SKIP_LINE), never a red of both legs; and only on POSITIVE evidence, a main-frame BackForwardCacheRestore commit of
// exactly that page during the road (a product that never goes there leaves none: its leg stays a red).
let skipped = 0;
// 主开发 r12016 / r12102 (scripts/joint-step.mjs): THE JOINT STEP is the helper's — read from the frame itself, pressed inside the link
// and the frame's own size, its forming a FACT. A road whose joint step did NOT form is red BY ITS OWN NAME, the Chrome named: never
// green, never a skip, never the product's red. jointRed says so and is true (the leg then judges nothing of the product).
const jointRed = (n, x, e) => { if (!x || !x.joint || x.joint.formed) return false; check(`${n} — THE JOINT STEP DID NOT FORM (${x.joint.chrome}): ${x.joint.words}`, false, e); return true; };
const jchecked = (n, x, c, e) => { if (!jointRed(n, x, e)) check(n, c, e); };
const judged = (n, x, c, e) => { if (jointRed(n, x, e)) return; if (x && x.prevKept) { skipped++; console.log(`  ⊘ SKIP ${n}: PRECONDITION NOT MET (the page before VibeSpace, ${x.prevKept}, came back from the back/forward cache and was never asked again) — not judged in this run`); return; } check(n, verdictOf(c), e); };
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
import { markCheck } from './lib/exit-slow-world.mjs';   // row B-0673 unit 1: beside ⑦'s probe

try {
  const round3 = await buildRound(ROUND3, 'round-3'), round6 = await buildRound(ROUND6, 'round-6');
  check('the client rebuilds with round 3\'s rules from the tree\'s own mobile-back.js (every anchor found once)', !!round3);
  check('…and with round 6\'s (cb8c0a86: while the go() is pending, a tap at the first pointerdown or keydown)', !!round6);
  for (const cache of ['off', 'on']) {
    console.log(`${cache === 'off' ? 'I' : 'II'}  the back/forward cache ${cache.toUpperCase()} — each road on round 3's rules (RED), then the shipped ones`);
    await launch(cache);
    const R = {}, G = {};
    if (round3) { useBundle(round3); try { R.late = await slowRoad(3500); R.later = await slowRoad(12000); R.back = await cancelBackRoad(); R.tap = await tapRoad(); } finally { useBundle(realBundle); } }
    if (round6) { useBundle(round6); try { R.pan = await pendingRoad('pan'); R.mouse = await pendingRoad('mouse'); } finally { useBundle(realBundle); } }
    G.late = await slowRoad(3500); G.later = await slowRoad(12000); G.back = await cancelBackRoad(); G.tap = await tapRoad(); G.pan = await pendingRoad('pan'); G.mouse = await pendingRoad('mouse');
    const heard = await markCheck().catch(() => null);   // row B-0673 unit 1 (主开发 r15145): ⑦'s count of the browser's marks has an ear that hears — printed beside it, after every road
    console.log(`  · round 3/6 ${JSON.stringify(R).slice(0, 2400)}`);
    console.log(`  · shipped ${JSON.stringify(G).slice(0, 2400)}`);
    const C = cache === 'off' ? 'I' : 'II';
    for (const l of factsLines(C, [['round 3/6', R], ['shipped', G]], [[ORIGIN, 'vs'], [AUX, 'aux']])) console.log(l);   // 主开发 r15086 (3)
    jchecked(`${C}⑤ RED (round 3): the exit on a slow link (the older document's HTML at 3.5 s) — the bound dropped the intent; the older document booted with none and filed NOTHING (the owner's silent load)`,
      R.late, !!R.late && gateOf(R.late.armed) && R.late.held >= 1 && gateOf(R.late.onApp) && gateOf(R.late.booted) && R.late.incidents.length === 0 && !/slow:/.test(R.late.rows), R.late);
    jchecked(`${C}⑤ the shipped rules: the same road — the page stayed at the bound and re-armed, the late commit told (leave slow ≈3.5 s), and the older document WENT ON: the tab on the page before VibeSpace, nothing filed`,
      G.late, gateOf(G.late.armed) && G.late.held >= 1 && gateOf(G.late.outside) && G.late.loads === 1 && gateOf(/^3\/0 cancelled rearm:cancelled slow:\d+ hop1\b/.test(G.late.rows)) && G.late.slow >= 3400 && G.late.slow < 5000 && G.late.incidents.length === 0, G.late);
    jchecked(`${C}⑥ RED (round 3): the same at 12 s, past the intent's window — the older document booted and filed nothing`,
      R.later, !!R.later && R.later.held >= 1 && gateOf(R.later.onApp) && gateOf(R.later.booted) && R.later.incidents.length === 0, R.later);
    jchecked(`${C}⑥ the shipped rules: at 12 s the older document boots and files ONE incident «a slow exit» (the diary: leave slow ≈12 s, then its cost row why slow)`,
      G.later, G.later.held >= 1 && gateOf(G.later.onApp) && gateOf(G.later.booted) && G.later.incidents.length === 1 && gateOf(/a slow exit/.test(G.later.incidents[0])) && gateOf(/slow:\d+/.test(G.later.rows)) && gateOf(/cost:slow/.test(G.later.rows)) && G.later.slow >= 11900, G.later);
    judged(`${C}⑦ RED (round 3): a cancelled exit (the page before VibeSpace answers 204), then a back — no sentinel above the page: the browser's own back LOADED the older document`,
      R.back, !!R.back && R.back.armed && R.back.asked === 2 && !R.back.same && R.back.loads + R.back.restored === 1, R.back);
    judged(`${C}⑦ the shipped rules: after the stay the page stands on a sentinel again (rearm why cancelled), and the next back, behind a key of the person's, is ours — the 「再返回一次退出」 toast on the same document, no load`,
      G.back, G.back.armed && G.back.asked === 2 && G.back.keyed === true && G.back.stayed?.st?.vs === 1 && G.back.same && G.back.said && G.back.loads === 0 && /cancelled rearm:cancelled/.test(G.back.rows) && !/input/.test(G.back.rows), G.back);   // (that key was no tap of the page's)
    // 主开发 r13667 (row B-0673): ⑦'s PROBE, printed for both rule sets on every run, green or red — no judge reads it. Since r15145 it
    // begins with the browser's own word on the cause: how many times it marked an entry skippable between the exit and the next back
    // (round 3 pushes nothing at the stay: none is its ready control)
    for (const [tag, x] of [['round 3', R.back], ['shipped', G.back]]) if (x) console.log(`  · ${C}⑦ PROBE (${tag}): ${probeLine(x.probe, heard)}`);
    // ON THE HOSTED RUNNER ONLY (GITHUB_ACTIONS): the same probe as a notice, so a GREEN run's job log carries it too (lane bl-ci's
    // seam, record 4423: a green suite's own «::notice …» lines follow its row, ten at most — this run prints four). Off the runner
    // the output is as it was
    if (process.env.GITHUB_ACTIONS) for (const [tag, x] of [['round 3', R.back], ['shipped', G.back]]) if (x) console.log(`::notice title=exit-slow-probe ${C}⑦ ${tag}::${probeNotice(x.probe, heard)}`);
    jchecked(`${C}⑧ RED (round 3): a tap 1 s into the exit's pending go() (the older document at 6 s) — the traversal went on: the older document LOADED and booted, the tap lost`,
      R.tap, !!R.tap && gateOf(R.tap.armed) && !R.tap.same && gateOf(R.tap.onApp) && R.tap.loads === 1, R.tap);
    jchecked(`${C}⑧ the shipped rules: the tap ABORTS the pending go() by the step onto the sentinel above — the page stays, re-armed (leave why input, rearm why input), the older document never loads`,
      G.tap, gateOf(G.tap.armed) && gateOf(G.tap.same) && G.tap.st?.vs === 1 && G.tap.loads === 0 && verdictOf(/input rearm:input/.test(G.tap.rows)), G.tap);
    // round 7 — the press sent by CDP while the go() is pending, answered at once (sent → answered)
    jchecked(`${C}⑨ RED (round 6, cb8c0a86): a pan 1 s into the exit's pending go() (a pointerdown, then the pointercancel of the touch the browser took) — the pointerdown was the tap: the step up CANCELLED the exit (leave why input, rearm why input), the page stays`,
      R.pan, !!R.pan && gateOf(R.pan.armed) && gateOf(/^pointerdown:0 pointercancel:/.test(R.pan.ptr)) && gateOf(R.pan.same) && R.pan.loads === 0 && gateOf(/^3\/0 input rearm:input\b/.test(R.pan.rows)) && R.pan.answered - R.pan.sent < 1500, R.pan);
    jchecked(`${C}⑨ the shipped rules: the pan is no tap — no step; the stay at 3 s, the commit at 6 s told (leave slow): the older document goes on, the tab outside, nothing filed`,
      G.pan, gateOf(G.pan.armed) && G.pan.held >= 1 && gateOf(/^pointerdown:0 pointercancel:/.test(G.pan.ptr)) && !/pointerup/.test(G.pan.ptr) && gateOf(G.pan.outside) && G.pan.loads === 1 && gateOf(/^3\/0 cancelled rearm:cancelled slow:\d+ hop1\b/.test(G.pan.rows)) && !/\binput/.test(G.pan.rows) && G.pan.incidents.length === 0, G.pan);
    jchecked(`${C}⑩ RED (round 6, cb8c0a86): a mouse's back button 1 s into the exit's pending go() (pointerdown and pointerup, button 3) — read as a tap: the step up ran (leave why input, rearm why input), the exit cancelled`,
      R.mouse, !!R.mouse && gateOf(R.mouse.armed) && gateOf(/^pointerdown:3 pointerup:3\b/.test(R.mouse.ptr)) && gateOf(/^3\/0 input rearm:input\b/.test(R.mouse.rows)) && R.mouse.answered - R.mouse.sent < 1500, R.mouse);
    jchecked(`${C}⑩ the shipped rules: the mouse's back button is no tap — no step; the browser's own back at the release: the tab outside on the page before VibeSpace, the older document never loads, nothing filed`,
      G.mouse, gateOf(G.mouse.armed) && gateOf(/^pointerdown:3 pointerup:3\b/.test(G.mouse.ptr)) && !/\binput/.test(G.mouse.rows) && gateOf(G.mouse.outside) && G.mouse.loads === 0 && G.mouse.incidents.length === 0, G.mouse);
    await quit();
  }
  check('no page errors', pageErrors.length === 0, pageErrors.slice(0, 5));
} catch (err) {
  fail++; console.log('  ✗ the suite threw: ' + (err?.stack || err));
}
console.log(`${fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`}`);
await quit();
await sleep(300);
process.exit(fail ? 1 : 0);
