// A MEASUREMENT, in NO tier (主开发 r11902 / r11904; lane bl-tests-chrome) — read ONCE, alone, on the kit, by name, for the placement of
// test-exit-slow-chrome II⑦'s hosted first-try red (r11871). On real Chrome, road ⑦ of scripts/lib/exit-slow-world.mjs — the page
// before VibeSpace answers 204, so the exit is cancelled; the stay; then the next back — FIVE times with the forward step's fallback
// FORCED (a copy of src/lib/mobile-back.js, forward()'s 500 ms bound at nought: its fallback pushes a fresh entry every time) and FIVE
// with the shipped bound (the control), with the back/forward cache ON (as the red) and then OFF. The placement under test: two
// pushes with one tap (the fallback's, then the stay's re-arm) let Chrome's back-button intervention skip VibeSpace's entry
// (src/lib/back-guard.js 6–9), so the next back LEAVES the document. Each try prints its forward-step rows (go1:<ms> its step
// landed; go1-push its fallback PUSHED) and whether the next back LEFT. THE FIGURES ARE THE FINDING: the measure is green where its
// scenes formed, whatever the figures; a try whose scene did not form is named and not counted.
// Requires google-chrome (it stops at once without) and a fresh `npm run build`. Run: node scripts/test-exit-forward-measure.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { ONBOARDED_SOURCE } from './scratch.mjs';   // test-architecture §113: the scratch import first (after node's own); §47: the probe's own navigate
import { productClientOptions } from './client-bundle.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { ROUND3, buildRound, useBundle, realBundle, launch, quit, pageErrors, sleep, cancelBackRoad, wt, repo, cdp, evalJs, phone, afterBoot, tapAt, ORIGIN, AUX } from './lib/exit-slow-world.mjs';

const TRIES = 5;
// forward()'s fallback (src/lib/mobile-back.js, its 500 ms bound): at nought it pushes before any step can land — the forced copy
const FORCED = [["    setTimeout(() => { if (g === gen && !isSentinel(history.state) && enabled()) { fwdAt = 0; navNote({ k: 'go1', landed: 0, push: 1 }); push(); } }, 500);",
  "    setTimeout(() => { if (g === gen && !isSentinel(history.state) && enabled()) { fwdAt = 0; navNote({ k: 'go1', landed: 0, push: 1 }); push(); } }, 0);"]];
let pass = 0, fail = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}`); if (e !== undefined) console.log('    ' + JSON.stringify(e).slice(0, 1500)); } };
// a try's scene FORMED: the toast at the first back, the 204 page asked AGAIN by the exit, the page stayed with its app, the page
// before VibeSpace not shown from the cache (that judges nothing of the product: r5133) — and, forced, the fallback's push seen
const formedOf = (x, forced) => !x.prevKept && x.armed === true && x.asked >= 2 && !!(x.stayed && x.stayed.app) && (!forced || /\bgo1-push\b/.test(x.fwd || ''));
// 主开发 r11941 (3)/(4), r11952 (1): THE JOINT-STEP PROBE — the iframe road's first part, built as scripts/lib/exit-slow-world.mjs
// iframeRoad builds it (the page before VibeSpace, the older document, a tap on it, the other site's /link in a fixed iframe, its link
// tapped at 150,100), read BEFORE and AFTER that tap: history.length, the tab's own navigation entries (Page.getNavigationHistory),
// and the other site's own count of /b (did the embedded page go to its link at all). It judges nothing of the product: it says what
// this Chrome did — the tap did not land, or it landed and made no entry, or it made one
const jointStepProbe = async (tag) => {
  await phone();
  // test-architecture §47: the shared idiom before the probe's own navigate (launch() in the world module adds it too: the same keys);
  // removed again after the probe, so the tries below run in exactly the suite's world
  const pre = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `${AUX}/plain-probe-${tag}` }); await sleep(600);
  await loadPage(cdp, ORIGIN + '/', { bootMs: 25000 }); await afterBoot(); await tapAt(191, 300);
  await evalJs(`(() => { const f = document.createElement('iframe'); f.src = ${JSON.stringify(AUX + '/link')}; f.style.cssText = 'position:fixed;left:0;top:0;width:380px;height:220px;z-index:2147483647;border:0'; document.body.appendChild(f); return true; })()`);
  await sleep(1500);
  const read = async () => ({ len: await evalJs('history.length'), entries: (await cdp('Page.getNavigationHistory')).entries.length, b: ((await (await fetch(AUX + '/hits')).json())['/b']) || 0 });
  const before = await read();
  await tapAt(150, 100); await sleep(1200);
  const after = await read();
  await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: pre.identifier });
  return { before, after };
};
const probeWords = (p) => { const went = p.after.b > p.before.b, grew = p.after.len > p.before.len; return `history.length ${p.before.len} → ${p.after.len}; the tab's entries ${p.before.entries} → ${p.after.entries}; the embedded page went to its link: ${went ? 'yes' : 'NO'} (the other site's /b ${p.before.b} → ${p.after.b}) — ${!went ? 'the tap did NOT land on the link' : grew ? 'it landed and MADE an entry (the joint step formed)' : 'it landed and made NO entry'}`; };
const whyNot = (x, forced) => (x.prevKept ? `the page before VibeSpace came back from the cache (${x.prevKept})` : x.armed !== true ? 'no toast at the first back' : !(x.asked >= 2) ? `the 204 page was asked ${x.asked} time(s)` : !(x.stayed && x.stayed.app) ? 'the page did not stay' : forced && !/\bgo1-push\b/.test(x.fwd || '') ? 'the forced fallback did not push' : '?');

try {
  // 主开发 r11914: THE PROOF OF (2a), BY ITS INPUTS, before any try. The options the red read (the module's old hand-written ones, a
  // plain table here, never a build call) against the product's own client step (productClientOptions of the worktree), EVERY field
  // both ways: a field standing on one side only is a difference too. LEFT OUT, and why no byte changes: the entry (the worktree's
  // src/client.js on both roads); the out file (the old road named one only to pick its output from memory, the helper hands back
  // its one output); write (false on both: in memory); the log level (messages, never bytes); the plugin (the same onLoad swap of
  // mobile-back.js, handed on both roads). Equal options, the same esbuild and the same inputs give the same bytes: no second build.
  const RED_OPTS = { bundle: true, format: 'iife', platform: 'browser', target: 'es2020', loader: { '.css': 'css' }, minify: true };
  const NOW_OPTS = productClientOptions(wt);
  const keys = [...new Set([...Object.keys(RED_OPTS), ...Object.keys(NOW_OPTS)])].sort();
  const differ = keys.filter((k) => JSON.stringify(RED_OPTS[k]) !== JSON.stringify(NOW_OPTS[k])).map((k) => `${k}: the red's ${k in RED_OPTS ? JSON.stringify(RED_OPTS[k]) : '(absent)'} · the product's ${k in NOW_OPTS ? JSON.stringify(NOW_OPTS[k]) : '(absent)'}`);
  const pkgOf = (base) => fs.realpathSync(createRequire(path.join(base, 'package.json')).resolve('esbuild/package.json'));
  const pRed = pkgOf(repo), pNow = pkgOf(wt);
  const vRed = JSON.parse(fs.readFileSync(pRed, 'utf8')).version, vNow = JSON.parse(fs.readFileSync(pNow, 'utf8')).version;
  console.log(`  · the options the red read: ${JSON.stringify(RED_OPTS)}`);
  console.log(`  · the product's own (productClientOptions of the worktree): ${JSON.stringify(NOW_OPTS)}`);
  console.log(`  · esbuild: the red's road ${vRed} (${pRed}) · the helper's ${vNow} (${pNow})`);
  const r3 = await buildRound(ROUND3, 'proof-round-3');
  const sha = r3 ? createHash('sha256').update(r3).digest('hex') : null;
  console.log(`  · round 3 built through the helper: sha256 ${sha} (${r3 ? r3.length : 0} bytes)`);
  const held = differ.length === 0 && pRed === pNow && !!sha;
  check(`THE PROOF (主开发 r11914): the options the red read and the product's own agree in EVERY field both ways${differ.length ? ` — DIFFER: ${differ.join('; ')}` : ''}; one esbuild package on both roads (${vNow}${pRed === pNow ? '' : ' — TWO PACKAGES'}); round 3 built through the helper`, held, { differ, pRed, pNow, sha });
  if (!held) throw new Error('the proof did not hold — no try is run (主开发 r11914: it stops before any try and names what differs)');
  const forced = await buildRound(FORCED, 'forward-forced');
  check('the client rebuilds with the forward step\'s fallback FORCED (its 500 ms bound at nought; the anchor found once)', !!forced);
  for (const cache of ['on', 'off']) {
    console.log(`the back/forward cache ${cache.toUpperCase()} — road ⑦, ${TRIES} tries forced, then ${TRIES} with the shipped bound`);
    await launch(cache);
    const ver = await cdp('Browser.getVersion').then((v) => (v && v.product) || '?').catch(() => '?');   // every figure names its Chrome (主开发 r11941 (2))
    const probe = await jointStepProbe(cache);
    console.log(`  · THE JOINT-STEP PROBE (${ver}, the cache ${cache.toUpperCase()}): ${probeWords(probe)}`);
    check(`the joint-step probe read its scene (${ver}, the cache ${cache.toUpperCase()})`, typeof probe.before.len === 'number' && typeof probe.after.len === 'number' && typeof probe.after.b === 'number', probe);
    const fig = {};
    for (const [label, bundle] of [['forced', forced], ['shipped', null]]) {
      if (label === 'forced' && !bundle) continue;
      const tries = [];
      if (bundle) useBundle(bundle);
      try { for (let i = 1; i <= TRIES; i++) { const x = await cancelBackRoad(); tries.push(x); const f = formedOf(x, label === 'forced'); console.log(`  · ${label} try ${i}: ${f ? (x.same ? 'the next back STAYED (ours: the toast on the same document)' : 'the next back LEFT the document') : `NOT FORMED — ${whyNot(x, label === 'forced')}`} — fwd «${x.fwd}» rows «${x.rows}» (loads ${x.loads}, restored ${x.restored}, said ${x.said})`); } } finally { if (bundle) useBundle(realBundle); }
      const formed = tries.filter((x) => formedOf(x, label === 'forced'));
      fig[label] = { formed: formed.length, left: formed.filter((x) => !x.same).length, pushed: formed.filter((x) => /\bgo1-push\b/.test(x.fwd || '')).length };
      check(`${label === 'forced' ? 'the forward step\'s fallback FORCED' : 'the shipped bound (the control)'}, the cache ${cache.toUpperCase()}: its scene formed (${formed.length} of ${TRIES} tries)`, formed.length > 0, tries.map((x) => ({ fwd: x.fwd, rows: x.rows, same: x.same, prevKept: x.prevKept, asked: x.asked })));
    }
    console.log(`  ▶ THE FIGURES (${ver}), the cache ${cache.toUpperCase()}: forced — ${fig.forced ? `${fig.forced.left} of ${fig.forced.formed} formed tries LEFT the document` : 'not built'}; the shipped bound — ${fig.shipped.left} of ${fig.shipped.formed} LEFT (its fallback pushed in ${fig.shipped.pushed} of them)`);
    await quit();
  }
  console.log(`  (page errors seen: ${pageErrors.length})`);
} catch (err) {
  fail++; console.log('  ✗ the measure threw: ' + (err?.stack || err));
}
console.log(`${fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`}`);
await quit();
await sleep(300);
process.exit(fail ? 1 : 0);
