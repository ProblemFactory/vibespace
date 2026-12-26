// A MEASUREMENT, in NO tier (主开发 r11902 / r11904, lane bl-tests-chrome; its two hands: row B-0673 unit 1, 主开发 r15145, lane bl-tests-a) —
// read ONCE, alone, on the kit, by name. On real Chrome, road ⑦ of scripts/lib/exit-slow-world.mjs — the page before VibeSpace answers
// 204, so the exit is cancelled; the stay; then the next back.
// THE QUESTION: does a back that gives the page NO INPUT leave the page after a cancelled exit? A phone's back gesture is reasoned to
// be such a back; the suites' back is Alt+Left, a key press, and a key press is an activation that can itself clear the browser's mark.
// THE CAUSE UNDER TEST (read in the vendor's source, not measured before this): the browser's own back switches the page's earlier tap
// off, so the entry the stay pushes (mobile-back.js rearm) marks the page's own entry as skippable and the next back steps over it.
// THE TRIES go in PAIRS, side by side in ONE headed browser on a display of the measure's own: all three backs of the road (the first,
// the exit's, the next) by the browser's own toolbar button, pressed with xdotool — KEYLESS —, then all three by Alt+Left. TRIES pairs a cell,
// the back/forward cache ON (as the hosted red, r11871) and then OFF, first with the SHIPPED rules, then with the forward step LOST (a copy
// of mobile-back.js: forward() takes no step and its fallback pushes a fresh entry at once, every time. Up to r15145 the copy only set the
// fallback's bound at nought, and the step still landed first in 6 of 10 tries: the kit's run 1d418d8ae-20261214114910-box).
// EACH TRY PRINTS the marks the browser told between the exit and the next back, the browser's own index before and after each of the
// three backs (two down = an entry skipped), the page's own count of the keys and presses it was given, and where the tab went.
// NOTHING IS A STAY BY SILENCE: a stay is the toast, or the page's own row of a back; a press that moved nothing, a keyless try whose page
// was given any input, a key try whose page was given no key — each is NOT FORMED, named and not counted.
// THE FIGURES ARE THE FINDING: the measure is green where its scenes formed, whatever the figures. A pair the suite's own clock no longer
// allows is said as NOT RUN, never left out in silence (one try is about 21 s: the boots' own waits, kept as the road has them).
// Requires google-chrome (it stops at once without), Xvfb and xdotool, and a fresh `npm run build`. Run: node scripts/test-exit-forward-measure.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawn, execFile } from 'node:child_process';
import { ONBOARDED_SOURCE, scratchDir } from './scratch.mjs';   // test-architecture §113: the scratch import first (after node's own); §47: the probe's own navigate
import { productClientOptions } from './client-bundle.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { ROUND3, buildRound, useBundle, realBundle, launch, quit, pageErrors, sleep, cancelBackRoad, wt, repo, cdp, evalJs, phone, afterBoot, tapAt, ORIGIN, AUX, nav, browserBack, markCheck, timeLeft } from './lib/exit-slow-world.mjs';

const TRIES = 2;   // a cell: 16 tries of about 22 s; five (40 tries, about 15 minutes) do not fit this suite's own clock of 840 s
// forward() (src/lib/mobile-back.js) with its step LOST: no go(1), and the fallback's 500 ms bound at nought — it pushes every time
const FORCED = [["    fwdAt = Date.now();\n    history.go(1);\n", "    fwdAt = Date.now();\n"], ["    setTimeout(() => { if (g === gen && !isSentinel(history.state) && enabled()) { fwdAt = 0; navNote({ k: 'go1', landed: 0, push: 1 }); push(); } }, 500);",
  "    setTimeout(() => { if (g === gen && !isSentinel(history.state) && enabled()) { fwdAt = 0; navNote({ k: 'go1', landed: 0, push: 1 }); push(); } }, 0);"]];
let pass = 0, fail = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}`); if (e !== undefined) console.log('    ' + JSON.stringify(e).slice(0, 1500)); } };

// ── THE SCREEN: an X display of the measure's own (its number from the server itself, its cookie in the run's own folder, no TCP) ──
const D = createRequire(import.meta.url)('../src/desktop-display.js');
const screen = { kid: null, env: null, display: null, auth: null, why: '' };
const openScreen = async () => {
  const dir = scratchDir('exit-forward-screen'); fs.chmodSync(dir, 0o700);
  const auth = path.join(dir, 'Xauthority'), cookieHex = D.newCookie(), env = driverEnv(process.env, { runnerNames: false, tmp: dir });
  D.writeXauthority(auth, [{ display: '0', cookieHex }]);
  const kid = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '1000x1000x24', '-nolisten', 'tcp', '-noreset', '-auth', auth], { env, stdio: ['ignore', 'ignore', 'ignore', 'pipe'] });
  screen.kid = kid;
  const n = await new Promise((res) => { let t = ''; const late = setTimeout(() => res(null), 10000); const end = (v, why = '') => { clearTimeout(late); screen.why = why; res(v); };
    kid.once('error', (e) => end(null, e.message)); kid.once('exit', (c) => end(null, `it ended (${c})`)); kid.stdio[3].on('data', (d) => { t += d; if (/\n/.test(t)) end(t.trim()); }); });
  if (n === null) { screen.why = `no display: Xvfb ${screen.why || 'said no number within 10 s'}`; return false; }
  D.writeXauthority(auth, [{ display: n, cookieHex }]);
  Object.assign(screen, { display: ':' + n, auth, env: { ...env, DISPLAY: ':' + n, XAUTHORITY: auth } });
  try { await xdo('getmouselocation'); } catch (e) { screen.why = e.message; screen.display = null; return false; }
  return true;
};
const closeScreen = async () => { const k = screen.kid; if (!k || k.exitCode !== null || k.signalCode !== null) return; const gone = new Promise((r) => k.once('exit', r)); endChild(k, 'SIGTERM'); await Promise.race([gone, sleep(3000)]); endChild(k); };
process.on('exit', () => endChild(screen.kid, 'SIGTERM'));   // TERM: the server takes its own lock and socket with it
const xdo = (...args) => new Promise((res, rej) => execFile('xdotool', args.map(String), { env: screen.env, timeout: 5000 }, (e, out) => (e ? rej(new Error(`xdotool ${args.join(' ')}: ${e.message}`)) : res(out))));
const pressAt = ([x, y]) => xdo('mousemove', x, y, 'click', 1);
/** THE BROWSER'S OWN BACK BUTTON, found by WHAT IT DOES, never by a drawn place: on a page with one page of its own below it, the left end
 *  of the browser's own bars is pressed from the top down; the first place whose press takes the tab ONE entry back is it — and it must
 *  do so a second time, on a fresh page. The places tried before it, which moved nothing, are its red control: each is printed. */
const findBack = async (cache) => {
  const w = await evalJs('({ x: screenX, y: screenY, bars: outerHeight - innerHeight })');   // before the phone's metrics take the page over
  await phone();
  // test-architecture §47: the shared idiom before this search's own navigates (launch() in the world module adds it too: the same keys), taken away at its end
  const pre = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const said = async (r) => { await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: pre.identifier }); return r; };
  const show = async (tag) => { await cdp('Page.navigate', { url: `${AUX}/plain-find-${cache}-${tag}` }); await sleep(600); await tapAt(191, 300); return (await nav()).index; };
  await show('a'); let top = await show('b');
  const tried = [];
  for (const x of [20, 30, 12]) for (let y = 36; y <= Math.max(w.bars, 60); y += 8) {
    const at = [w.x + x, w.y + y];
    await pressAt(at); await sleep(700);
    const step = (await nav()).index - top; tried.push(`${at.join(',')}: ${step}`);
    if (step === 0) continue;
    top = await show('c');
    if (step !== -1) continue;
    await pressAt(at); await sleep(700);
    const again = (await nav()).index - top; tried.push(`${at.join(',')} again: ${again}`);
    if (again === -1) return said({ at, tried, bars: w.bars });
    top = await show('d');
  }
  return said({ at: null, tried, bars: w.bars });
};

// ── ONE TRY, read: { left } | { stayed } | { exitLeft } (the exit's own back already stepped over the page's entry) | { no: why } ──
const readTry = (x, { forced, keyless }) => {
  const got = x.inputs, keys = (got || []).filter(([t]) => t === 'keydown').length, [, exit, next] = x.probe.steps, stay = x.probe.atStay.browser;
  if (!got) return { no: 'the page\'s own count of its inputs was not read' };
  if (keyless && got.length) return { no: `a keyless try whose page was given ${got.length} input(s): ${got.map(([t]) => t).join(' ')}` };
  if (!keyless && !keys) return { no: 'the key back gave the page no key (the control did not raise its count)' };
  if (x.prevKept) return { no: `the page before VibeSpace came back from the cache (${x.prevKept})` };   // it judges nothing of the product: r5133
  if (x.armed !== true) return { no: 'no toast at the first back' };
  if (forced && !/\bgo1-push\b/.test(x.fwd || '')) return { no: 'the forced fallback did not push' };
  if (!x.stayed) return { no: 'the tab at the stay could not be read' };
  if (!x.stayed.doc) return stay && stay.cur < exit[0] ? { exitLeft: true } : { no: `another page at the stay and the browser's index did not fall (${exit[0]} → ${stay ? stay.cur : '-'})` };
  if (!(x.asked >= 2)) return { no: `the 204 page was asked ${x.asked} time(s): the exit's back did not go there` };
  if (!x.stayed.app) return { no: 'the page did not stay' };
  if (x.same) return x.said || x.popped > 0 ? { stayed: true } : { no: 'the next press moved nothing: the same page, no toast, no row of a back in its diary' };
  return next[1] < next[0] ? { left: true } : { no: `another page after the next back and the browser's index did not fall (${next.join(' → ')})` };
};
const wordsOf = (r) => (r.no ? `NOT FORMED — ${r.no}` : r.exitLeft ? 'THE EXIT\'S OWN BACK stepped over the page (before any stay)' : r.left ? 'the next back LEFT the page' : 'the next back STAYED (ours: on the same document)');
const marksOf = (x) => { const m = x.probe.marks; return m ? `${m.after.length}${m.after.length ? ` (at ${m.after.join(', ')} ms from the exit)` : ''}, before the exit ${m.before.length}` : 'UNREAD'; };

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
  check('the client rebuilds with the forward step LOST and its fallback at once (each anchor found once)', !!forced);
  const seen = await openScreen();
  check(`the measure's own display stands and xdotool reaches it${seen ? ` (${screen.display})` : ` — ${screen.why}: the keyless half is NOT READ`}`, seen);
  const table = []; let worst = 25e3;   // the dearest try so far (ms): a pair starts only while two of it and the end fit in the suite's own clock
  for (const [label, cache] of [['shipped', 'on'], ['shipped', 'off'], ['forced', 'on'], ['forced', 'off']]) {
    const isForced = label === 'forced', cell = `the cache ${cache.toUpperCase()}, ${isForced ? 'the forward step LOST' : 'the shipped rules'}`;
    const room = () => timeLeft() - 2 * worst - 20e3;
    if (isForced && !forced) continue;
    if (room() < 20e3) { console.log(`${cell}: NOT RUN — ${Math.round(timeLeft() / 1000)} s of the suite's own clock left`); table.push(`${cell}: NOT RUN (the suite's own clock)`); continue; }
    console.log(`${cell} — road ⑦, ${TRIES} pairs: keyless, then with the key`);
    await launch(cache, { tag: `${label}-${cache}`, ...(seen ? { screen } : {}) });
    const ver = await cdp('Browser.getVersion').then((v) => (v && v.product) || '?').catch(() => '?');   // every figure names its Chrome (主开发 r11941 (2))
    const button = seen ? await findBack(cache) : null;   // first: it reads the window's own bars before the phone's metrics
    if (seen) check(`the browser's own back button found by what it does${button.at ? ` (at ${button.at.join(',')}, its bars ${button.bars} px)` : ''} — each place pressed and the entries it moved: ${button.tried.join(' · ')}`, !!button.at);
    const heard = await markCheck();
    check(`the listener hears (${ver}): a push with no touch — ONE mark told by the browser; RED CONTROL: a push after a real touch — none`, !!heard && heard.bare === 1 && heard.touched === 0, heard);
    const hands = [...(button && button.at ? [['keyless', async (wait = 700) => { await pressAt(button.at); await sleep(wait); }]] : []), ['with the key', browserBack]];
    const got = Object.fromEntries(hands.map(([hand]) => [hand, []]));
    let pairs = 0;
    if (isForced) useBundle(forced);
    try {
      for (let i = 1; i <= TRIES; i++) {
        if (room() < 0) { console.log(`  · pairs ${i} to ${TRIES}: NOT RUN — ${Math.round(timeLeft() / 1000)} s of the suite's own clock left, a try takes up to ${Math.round(worst / 1000)} s`); break; }
        pairs = i;
        for (const [hand, back] of hands) {
          const t = Date.now(), x = await cancelBackRoad({ back, watch: true, ahead: false }), r = readTry(x, { forced: isForced, keyless: hand === 'keyless' });
          worst = Math.max(worst, Date.now() - t); got[hand].push({ x, r });
          console.log(`  · ${hand}, try ${i}: ${wordsOf(r)} — marks between the exit and the next back ${marksOf(x)}; the browser's index at the three backs ${x.probe.steps.map((p) => p.join('→')).join(', ')}; the page was given ${(x.inputs || []).map(([k]) => k).join(' ') || 'nothing'}; the tab at ${x.probe.after}; fwd «${x.fwd}» rows «${x.probe.rowsAt}» (loads ${x.loads}, restored ${x.restored}, said ${x.said}, its back rows ${x.popped})`);
        }
      }
    } finally { if (isForced) useBundle(realBundle); }
    for (const [hand, list] of Object.entries(got)) {
      const f = list.filter((y) => !y.r.no), n = (k) => f.filter((y) => y.r[k]).length, m = f.map((y) => (y.x.probe.marks ? y.x.probe.marks.after.length : '?')), b = f.map((y) => (y.x.probe.marks ? y.x.probe.marks.before.length : '?'));
      const line = `${cell}, ${hand}: ${f.length} of ${list.length} tries formed — the next back LEFT ${n('left')}, STAYED ${n('stayed')}, the exit's own back stepped over the page ${n('exitLeft')}; marks a formed try between the exit and the next back [${m.join(' ')}], before the exit [${b.join(' ')}]`;
      table.push(`${line}${pairs < TRIES ? ` (pairs ${pairs + 1} to ${TRIES} NOT RUN: the suite's own clock)` : ''}`);
      if (list.length) check(`${cell}, ${hand}: its scene formed (${f.length} of ${list.length} tries)`, f.length > 0, list.map((y) => ({ no: y.r.no, fwd: y.x.fwd, rows: y.x.rows, same: y.x.same, asked: y.x.asked })));
    }
    if (isForced && cache === 'off' && room() > 0) {   // last, and only on time the tries left: its question is answered (scripts/joint-step.mjs)
      const probe = await jointStepProbe(cache);
      console.log(`  · THE JOINT-STEP PROBE (${ver}, the cache ${cache.toUpperCase()}): ${probeWords(probe)}`);
      check(`the joint-step probe read its scene (${ver}, the cache ${cache.toUpperCase()})`, typeof probe.before.len === 'number' && typeof probe.after.len === 'number' && typeof probe.after.b === 'number', probe);
    }
    await quit();
    table.ver = ver;
  }
  console.log(`▶ THE FIGURES (${table.ver || 'no browser'}, headed on a display of its own: ${seen ? 'yes' : 'NO'})`);
  for (const l of table) console.log(`  ▶ ${l}`);
  console.log(`  (page errors seen: ${pageErrors.length})`);
} catch (err) {
  fail++; console.log('  ✗ the measure threw: ' + (err?.stack || err));
}
console.log(`${fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`}`);
await quit();
await closeScreen();
await sleep(300);
process.exit(fail ? 1 : 0);
