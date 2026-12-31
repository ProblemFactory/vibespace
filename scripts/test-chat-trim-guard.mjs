#!/usr/bin/env node
// Fold-dominated trim guard (inc-mtajy6wr "上翻的时候出现大量白屏", 2.368.29):
// with semantic collapse folding whole tool/agent runs, a 150-message window
// can render shorter than the viewport — trimBottom then removes the only
// VISIBLE content and every wheel-tick teleports the window 50 messages
// through fold-space on a white screen (captured: extendTop:done sh=787=ch
// every ~0.5s, ws 4572→4036). The guard: while the rendered window is
// shorter than ~2 viewports, the cap grows to 600 instead of trimming.
// DOM-heavy machinery has no functional harness — these pins keep the guard
// (and its symmetry) from being refactored away silently.
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import fs from 'node:fs';
import path from 'node:path';
import { judgeGesture, PAGE_UP_BAND_PX, DELIVERY_MIN_FRACTION, KEEP_ZONE_VIEWPORTS, SNAP_SOURCE } from './paging-gesture-rules.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { stripRows } from '../src/strip-rows.js';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + (typeof e === 'object' ? JSON.stringify(e) : e) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const cv = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
// chat-view imports telemetry-client → build-version.js, which `npm run build`
// GENERATES (gitignored); ci.mjs builds before any suite runs.
if (!fs.existsSync(path.join(REPO, 'src/lib/build-version.js'))) {
  console.error('src/lib/build-version.js is missing — run `npm run build` first (it is a generated file)');
  process.exit(1);
}

// 2.369.129 (inc-mub8xwrb-z57x): the 2.368.29 residual ("a single fold run longer than
// 600 re-enters the slide regime") was SEEN — at the bound every extend trimmed the
// visible bottom and the reader landed on the top of the previous slab; 2.369.129
// refused any trim under three viewports and made _extendTop grow by height.
// inc-mubvu3a4-x8sb (the 976 MB compact-mode session, 2026-09-21) then showed that
// gate measuring the WHOLE window — including the content it was about to remove —
// and trimming BY COUNT to 150: `trimBottom n:400 removed:250 sh:2851 sh2:972` took
// the anchor with it, the delta fallback clamped scrollTop to 0 and the grow loop
// refilled and trimmed again (750–1,300 messages walked per wheel notch). THE TRIM IS
// BY HEIGHT NOW: one implementation for both edges, a KEEP ZONE around the viewport
// nothing inside is ever removed from, a soft card target, and the fold ceiling as
// the one hard bound.
const sk = fs.readFileSync(path.join(REPO, 'src/lib/chat-view-seek.js'), 'utf8');
const rulesSrc = fs.readFileSync(path.join(REPO, 'scripts/paging-gesture-rules.mjs'), 'utf8');
const pagingSrc = fs.readFileSync(path.join(REPO, 'scripts/test-chat-paging.mjs'), 'utf8');
const dbgSrc = fs.readFileSync(path.join(REPO, 'scripts/dbg-huge-paging.mjs'), 'utf8');
const hugeSrc = fs.readFileSync(path.join(REPO, 'scripts/huge-transcript-fixture.mjs'), 'utf8'); // the §1c generator's home since it is shared with test-ax-budget
ok('ONE trim implementation for both edges (_trimEdge) — _trimBottom / _trimTop are its two spellings', gateOf(/_trimEdge\(side\) \{/.test(cv)) && gateOf(/_trimBottom\(\) \{ return this\._trimEdge\('bottom'\); \}/.test(cv)) && verdictOf(/_trimTop\(\) \{ return this\._trimEdge\('top'\); \}/.test(cv)));
ok('the keep zone is ONE named number of viewports on each side of the viewport, read through _keepZone — and the seek trim (chat-view-seek _trimGapDom) reads the same one', gateOf(/const TRIM_KEEP_VIEWPORTS = 1;/.test(cv)) && gateOf(/_keepZone\(\) \{/.test(cv)) && gateOf(/top: st - ch \* TRIM_KEEP_VIEWPORTS, bottom: st \+ ch \* \(1 \+ TRIM_KEEP_VIEWPORTS\)/.test(cv)) && verdictOf(/const zone = this\._keepZone\(\);\s*const pos = this\._cardPositions\(els\);/.test(sk)));
ok('the card target is SOFT (TRIM_SOFT_CARDS) and the zone wins: the bottom loop stops at the first card whose top is inside the zone, the top loop at the first card whose bottom is', gateOf(/const TRIM_SOFT_CARDS = 150;/.test(cv)) && gateOf(/if \(n >= must && pos\[i\]\.top < zone\.bottom\) break;/.test(cv)) && verdictOf(/if \(n >= must && pos\[i\]\.bottom > zone\.top\) break;/.test(cv)));
ok('the ceiling is ONE named number ≥ 2000 (fold members are display:none — cheap) and the only thing that removes INSIDE the zone (`must`)', gateOf(/const FOLD_DOM_CEILING = (\d+);/.test(cv)) && Number(cv.match(/const FOLD_DOM_CEILING = (\d+);/)[1]) >= 2000 && verdictOf(/const must = Math\.max\(0, els\.length - FOLD_DOM_CEILING\);/.test(cv)));
ok('the pre-fix COUNT trim is gone: no `maxRendered` parameter, no three-viewport gate, no bare `.chat-msg` selector (a nested card could match)', !/_trimBottom\(maxRendered/.test(cv) && !/_trimTop\(maxRendered/.test(cv) && !/scrollHeight < list\.clientHeight \* 3/.test(cv) && verdictOf(/querySelectorAll\(':scope > \.chat-msg:not\(\.chat-gap-msg\)'\)/.test(cv)));
ok('folded cards take the span of the nearest VISIBLE thing above them — _cardPositions, one layout pass, reads only', gateOf(/_cardPositions\(els\) \{/.test(cv)) && verdictOf(/if \(h > 0 && c\.offsetParent !== null\) \{ lastTop = c\.offsetTop; lastBottom = lastTop \+ h; \}/.test(cv)));
ok('_extendTop grows by the history ABOVE THE VIEWPORT (the restored scrollTop), not the whole window\'s height: a bounded loop (never while pinned, never past the top), doubling the slab, naming the landing once', gateOf(/let slab = count, passes = 0;\s*for \(;;\) \{/.test(cv)) && gateOf(/const short = above < this\._messageList\.clientHeight;/.test(cv)) && gateOf(/if \(!short \|\| this\._pinned \|\| this\._windowStart <= this\._floorAt\(\) \|\| passes >= FOLD_GROW_PASSES \|\| newStart > askedFrom\)/.test(cv)) && gateOf(/slab = Math\.min\(200, slab \* 2\);/.test(cv)) && verdictOf(/_trace\('extendTop:grown'/.test(cv)));
ok('_extendBottom grows by the content BELOW THE VIEWPORT — the mirror loop under the same bound', gateOf(/const short = below < list\.clientHeight;/.test(cv)) && gateOf(/if \(!short \|\| this\._windowEnd >= this\._total \|\| passes >= FOLD_GROW_PASSES \|\| !msgs\.length\)/.test(cv)) && verdictOf(/_trace\('extendBottom:grown'/.test(cv)));
ok('all three incidents are named at the trim (future readers find the bundles)', gateOf(/inc-mtajy6wr/.test(cv)) && gateOf(/inc-mub8xwrb-z57x/.test(cv)) && verdictOf(/inc-mubvu3a4-x8sb/.test(cv)));
ok('_extendTop measures the fresh slab and folds INSIDE the anchored landing, and trims AFTER it (a trim that reads the restored scrollTop cannot take the anchor with it), re-folding after a trim', verdictOf(/this\._reserveFreshHeights\(fresh\);[\s\S]{0,400}this\._updateRuns\(\);\s*\}\);[\s\S]{0,1600}if \(this\._pinned\) this\._trace\('trimSkipPinned'[\s\S]{0,200}this\._trimBottom\(\); if \(this\._windowEnd !== before\) this\._updateRuns\(\);/.test(cv)));
ok('_extendBottom folds BEFORE its trim and re-folds after one (the downward mirror of the 2.369.129 order defect — the owner\'s `trimTop removed:351 anchored:false`)', verdictOf(/this\._reserveFreshHeights\(fresh\);[\s\S]{0,500}this\._updateRuns\(\);\s*\{ const before = this\._windowStart; this\._trimTop\(\); if \(this\._windowStart !== before\) this\._updateRuns\(\); \}/.test(cv)));
ok('the trim trace tags survive with their decision inputs (the capture channel that caught all three)', gateOf(cv.includes("'trimBottom' : 'trimTop'")) && gateOf(/zone: \[Math\.round\(zone\.top\), Math\.round\(zone\.bottom\)\]/.test(cv)) && gateOf(cv.includes("_trace('extendTop:done'")) && verdictOf(cv.includes("_trace('trimSkipZone'")));
ok('a fresh slab is rendered ONCE at insert so the landing and the zone read MEASURED heights (content-visibility placeholders are estimates) — the override comes off two frames later, after the remembered size is recorded', gateOf(/_reserveFreshHeights\(els(, \{ live = false \} = \{\})?\) \{/.test(cv)) && gateOf(/el\.style\.contentVisibility = 'visible';/.test(cv)) && verdictOf(/requestAnimationFrame\(\(\) => requestAnimationFrame\(\(\) => \{/.test(cv)));
ok('PINNED ⇔ AT THE LIVE TAIL: the pin predicate carries windowEnd ≥ total and not-teleported, and every pin site reads it (scroll handler, run-bar landing, the read-only scroll button)', gateOf(/_atLiveTail\(scrollTop, scrollHeight, clientHeight\) \{\s*return !this\._teleported && this\._windowEnd >= this\._total && scrollHeight - scrollTop - clientHeight < 50;/.test(cv)) && gateOf(/const atTail = atBottom && this\._atLiveTail\(scrollTop, scrollHeight, clientHeight\);\s*const repin = this\._repinVerdict\(atTail\);/.test(cv)) && gateOf(/_repinVerdict\(atTail\) \{\s*if \(!atTail \|\| this\._pinned\) return null;/.test(cv)) && gateOf(/const atBottom = this\._atLiveTail\(list\.scrollTop, list\.scrollHeight, list\.clientHeight\);/.test(cv)) && verdictOf(/if \(!\(this\._windowEnd < this\._total && this\._canPaginate\)\) \{\s*(?:\/\/[^\n]*\n\s*)*this\._noteTailPress\('scrollBtn'\);\s*this\._resumeSettleUntil = 0;\s*this\._setPinned\(true, 'scrollBtn'\);/.test(cv))); // inc-mvl02dkn-gop0: ANY view at the tail pins and scrolls (a live one no longer refetches); lane needs-card-tail r8: a press that keeps the tail
ok('the viewport anchor never picks the seek sentinel (a huge session\'s first child) — at the top edge it is the first VISIBLE card, delta included', gateOf(/const skip = \(c\) => runChrome\(c\) \|\| c\._isSeekSentinel;/.test(cv)) && !/\} else if \(list\.children\.length\) \{/.test(cv) && verdictOf(/if \(!el && list\.children\.length\) \{ el = list\.children\[0\]; delta = 0; \}/.test(cv)));
// ── SHORT-VIEW RESCUE after attach (2.369.43) ───────────────────────────────
// The 2.369.36 gate `_windowStart > 0 && rendered < 30 && sh <= ch` was
// UNSATISFIABLE: every attach path ships tail(50) (ws-handler `_normalizer
// .tail(50)`, transcripts.page), `_windowStart > 0` holds EXACTLY when those
// 50 arrived, and the semantic fold HIDES members (`.chat-run-collapsed`,
// display:none) instead of removing them — measured over 33 real production
// transcripts with total>50: 50 of 50 tail messages render a `.chat-msg`
// child, min 50. So the rescue never fired for anyone, and the case it exists
// for — a fold-dominated slab shorter than the viewport, with NO scrollable
// range and therefore no scroll events (and no wheel path at all on touch) —
// was a dead end. Re-derived: corroborate the geometry across the settle
// window (the transient collapsed-geometry artifact resolves inside ~1.5s,
// the same premise collapsedGeomSkip runs on) and keep only the harm bound.
ok('the unsatisfiable `rendered < 30` gate is gone from the code (it made the rescue dead code)', !/rendered < 30 &&/.test(cv) && !/this\._windowStart > 0 && rendered/.test(cv));
ok('the rescue is a named predicate + a two-reading schedule', gateOf(/_shortViewNeedsFill\(list\) \{/.test(cv)) && gateOf(/_scheduleAttachFill\(\) \{/.test(cv)) && verdictOf(/this\._scheduleAttachFill\(\);/.test(cv)));
const disposeBody = cv.slice(cv.indexOf('\n  dispose() {'));
ok('…both timers are cleared on dispose (no rescue against a torn-down view)', gateOf(/clearTimeout\(this\._autoFillT1\)/.test(disposeBody)) && verdictOf(/clearTimeout\(this\._autoFillT2\)/.test(disposeBody)));

// FUNCTIONAL: chat-view.js is DOM-free at import, so the decision runs here
// against fake geometry (the whole point — the pre-fix gate looked plausible
// in review and was arithmetically impossible in production).
const { ChatView } = await import(path.join(REPO, 'src/lib/chat-view.js'));
const mkList = (rendered, sh, ch) => ({ scrollHeight: sh, clientHeight: ch, querySelectorAll: () => ({ length: rendered }) });
const decide = (state, list) => ChatView.prototype._shortViewNeedsFill.call({ _floorAt: () => 0, ...state }, list);
const attached = { _windowStart: 4550, _suspended: false, _disposed: false, _teleported: false };
ok('THE CASE: a fold-dominated attach slab (50 cards collapsed into run headers, 240px in a 700px viewport) asks for one page', verdictOf(decide(attached, mkList(50, 240, 700))));
ok('…and the OLD gate refused exactly that (rendered 50 ≥ 30) — the regression this pins', !(attached._windowStart > 0 && 50 < 30 && 240 <= 700));
ok('a normal attach that already fills the viewport asks for nothing', !decide(attached, mkList(50, 6000, 700)));
ok('a window with no history above it asks for nothing', !decide({ ...attached, _windowStart: 0 }, mkList(50, 240, 700)));
ok('a desktop-hidden (suspended) window decides nothing — its geometry is meaningless (inc-mtd1d0ft)', !decide({ ...attached, _suspended: true }, mkList(50, 240, 700)));
ok('a disposed view decides nothing', !decide({ ...attached, _disposed: true }, mkList(50, 240, 700)));
ok('teleport mode is left to its own seek paths (window indices are stale there)', !decide({ ...attached, _teleported: true }, mkList(50, 240, 700)));
// THE HARM BOUND, RE-DERIVED (perf lane A): the attach slab is a TEXT window
// now (src/text-window.js, 50–maxRecords records), so the old
// `rendered + 50 > 150` refused every slab of 101+ cards — constant-false for
// exactly the slab that can still be short (a pure-tool conversation capped at
// maxRecords, folded into a few run headers). The bound is the largest slab
// any attach path ships; below it the live tail is protected by HEIGHT (a
// window that does not fill lies wholly inside the keep zone) and by the pin
// (a pinned _extendTop never trims).
{
  const { TEXT_WINDOW } = await import(path.join(REPO, 'src/text-window.js'));
  const cap = TEXT_WINDOW.maxRecords;
  ok('the bound is ONE named number read from the text window (SHORT_FILL_MAX_CARDS = TEXT_WINDOW.maxRecords), not a literal', gateOf(/const SHORT_FILL_MAX_CARDS = TEXT_WINDOW\.maxRecords;/.test(cv)) && gateOf(/if \(rendered > SHORT_FILL_MAX_CARDS\) return false;/.test(cv)) && !/rendered \+ 50 > 150/.test(cv));
  ok(`THE CAPPED SHORT SLAB: ${cap} cards folded into 240 px of a 700 px viewport still asks for one page (satisfiable, never constant-false)`, verdictOf(decide(attached, mkList(cap, 240, 700))));
  ok('…the pre-fix bound refused exactly that slab (the regression this pins: 400 + 50 > 150)', cap + 50 > 150);
  ok('a 300-card slab that FILLS its viewport asks for nothing (the geometry clause, not the count, decides)', !decide(attached, mkList(300, 4200, 700)));
  ok('a window grown PAST any attach slab by paging is the paging machinery\'s, never the rescue\'s', !decide(attached, mkList(cap + 1, 240, 700)));
  // the in-zone removal is FOLD_DOM_CEILING's `must`; one rescue (a pinned view adds exactly one page,
  // an unpinned one at most one grow burst) can never reach it from a slab of ≤ maxRecords cards
  const ceiling = Number(cv.match(/const FOLD_DOM_CEILING = (\d+);/)[1]);
  const passes = Number(cv.match(/const FOLD_GROW_PASSES = (\d+);/)[1]);
  let burst = 0; for (let i = 0, slab = 50; i < passes; i++) { burst += slab; slab = Math.min(200, slab * 2); }
  ok(`the only in-zone trim (FOLD_DOM_CEILING ${ceiling}) is out of reach: ${cap} + one grow burst (${burst}) = ${cap + burst} < ${ceiling}`, cap + burst < ceiling);
  ok('…and a PINNED view (every fresh attach) never trims inside _extendTop, nor grows past one page there', gateOf(/if \(this\._pinned\) this\._trace\('trimSkipPinned'/.test(cv)) && verdictOf(/if \(!short \|\| this\._pinned \|\| this\._windowStart <= this\._floorAt\(\) \|\| passes >= FOLD_GROW_PASSES/.test(cv)));
}

// FUNCTIONAL: the two-reading corroboration (the artifact the 2.369.36 fix saw
// was a TALL pinned window reading sh<=ch while heights were unresolved).
const runFill = async (frames, mutate) => {
  let extended = 0;
  const state = Object.assign(Object.create(ChatView.prototype), {
    _windowStart: 4550, _suspended: false, _disposed: false, _teleported: false,
    _lastStructuralAt: 1000, _messageList: frames[0], _trace: () => {},
    _extendTop: () => { extended++; },
  });
  ChatView.prototype._scheduleAttachFill.call(state);
  await new Promise((r) => setTimeout(r, 800));
  state._messageList = frames[1];
  if (mutate) mutate(state);
  await new Promise((r) => setTimeout(r, 1100));
  return extended;
};
const short = mkList(50, 240, 700), tall = mkList(50, 6000, 700);
const [genuine, artifact, mutated] = await Promise.all([
  runFill([short, short]),
  runFill([short, tall]),                                       // heights resolved between the readings
  runFill([short, short], (s) => { s._lastStructuralAt = 99999; }), // paging/trim ran in between
]);
ok('a view still short at BOTH readings extends exactly once', genuine === 1);
ok('a view whose heights resolve between the readings (the 2.369.36 artifact) never extends', artifact === 0);
ok('a structural change between the readings hands the decision back to the paging machinery', mutated === 0);

// ── suspend gate (inc-mtd1d0ft "桌面切换卡死30-60s"): a desktop-hidden chat
// window's geometry is meaningless — the paging machinery must make no
// decisions off it, and a switch re-measures 4-6 windows at once.
ok('ChatView.setSuspended exists and arms the structural settle window on resume', gateOf(/setSuspended\(on\) \{/.test(cv)) && verdictOf(/this\._lastStructuralAt = Date\.now\(\);/.test(cv.slice(cv.indexOf('setSuspended')))));
ok('resume returns a pinned view to the LIVE tail — behind-the-tail windows take the full jumpToBottom (inc-mtfi6034 mobile old-position), and it does NOT stamp a user navigation over its own series',
  verdictOf(/this\._windowEnd < this\._total\) this\.jumpToBottom\(\{ user: false, stale: \(\) => this\._positionedSince\(resumeAt\) \}\);/.test(cv.slice(cv.indexOf('setSuspended'))))); // (lane needs-card-tail r4: its page dropped once the reader — or a landing — went somewhere while it was out; r6: _positionedSince — an act OR a landing)
// four paging entries: extendTop / extendBottom / the scroll handler's
// decisions / the short-view rescue (which answers `false`, not `return`)
ok('all four paging entries gate on _suspended (extendTop/extendBottom/scroll decisions/short-view rescue)',
  (cv.match(/this\._suspended(?: \|\| this\._disposed)?\) return(?: false)?;/g) || []).length >= 4);
const dm = fs.readFileSync(path.join(REPO, 'src/lib/desktop-manager.js'), 'utf8');
// inc-munl8jkl-gaih: the hiders no longer write the flag or the marks — they add / remove their REASON through the one
// door (WindowManager.setWindowHidden) and the ONE derivation (WindowManager._deriveHiders) drives the view's per-reason
// setHidden ('desktop' / 'stage' included) and the marks (PURE view-visibility windowMarks); test-stage-visibility holds it
const wjs = fs.readFileSync(path.join(REPO, 'src/lib/window.js'), 'utf8'), vvs = fs.readFileSync(path.join(REPO, 'src/lib/view-visibility.js'), 'utf8');
ok('desktop hide/show wires the suspend flag (through the one door: the derivation sets the desktop reason on the view)', gateOf(/_hideWin\(win\) \{\n\s+this\.app\.wm\.setWindowHidden\(win, \{ desktop: true \}\);/.test(dm)) && gateOf(/_showWin\(win\) \{\n\s+this\.app\.wm\.setWindowHidden\(win, \{ desktop: false \}\);/.test(dm)) && gateOf(/desktop: !!top\._hiddenByDesktop,/.test(wjs)) && verdictOf(/for \(const r of HIDE_REASONS\) \{ try \{ sess\.setHidden\(r, reasons\[r\]\); \} catch \{ \} \}/.test(wjs)));
ok("hidden chat windows get content-visibility:hidden (state-preserving render skip — the switch-jank render leg, inc-mtd54h45) — DERIVED (PURE windowMarks), applied by the one derivation", gateOf(/contentVisibility: box && type === 'chat' \? 'hidden' : ''/.test(vvs)) && verdictOf(/el\.style\.contentVisibility = m\.contentVisibility;/.test(wjs)));
ok('stage un-hide paths resume too (the borrow clears every reason of the frame through the door — the view resumes from the derivation)', verdictOf(/for \(const m of this\._frameOf\(win\)\) this\.app\.wm\.setWindowHidden\(m, \{ desktop: false, stage: false \}\);/.test(fs.readFileSync(path.join(REPO, 'src/lib/stage-manager.js'), 'utf8'))));
const ap = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8');
ok('the legacy dialog overlay closes only when the interaction STARTED on it (inc-mtd1c2sd select-drag)', gateOf(/_downOnOverlay = e\.target === overlay/.test(ap)) && verdictOf(/e\.target === overlay && _downOnOverlay/.test(ap)));

// ── reconnect no-op (inc-mtd2pg6x "刚刚又卡死了": ws reconnect re-attaches
// every session; identical slabs must not rebuild N windows' DOM)
ok('loadHistory skips the rebuild for an IDENTICAL slab (same epoch/total/tail ids, tail-anchored)', gateOf(/loadHistory:identical-skip/.test(cv)) && gateOf(/lastCur\.id === lastNew\.id/.test(cv)) && verdictOf(/this\._windowEnd === this\._total/.test(cv)));
ok('…the skip still applies meta/status/live state and the typing indicator', verdictOf(/identical-skip[\s\S]{0,900}applyStatus\(meta\.chatStatus\)[\s\S]{0,600}_applyLiveMeta\?\.\(meta\)/.test(cv)));
// FUNCTIONAL (perf lane A): the identical-skip stays REACHABLE with the text-window slab. The window is a
// pure function of the message list, so two independent conversions of one transcript (content-derived ids,
// R0) ship the SAME ~300-card slab and a same-epoch re-attach skips the rebuild — run through the REAL
// loadHistory prototype on a view that rendered the first slab.
{
  const require = (await import('node:module')).createRequire(import.meta.url);
  const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
  const recs = [];
  let u = 0;
  for (let t = 0; t < 60; t++) {
    recs.push({ type: 'user', uuid: 'tu' + (u++), message: { role: 'user', content: [{ type: 'text', text: 'turn ' + t }] } });
    for (let k = 0; k < 12; k++) {
      recs.push({ type: 'assistant', uuid: 'tu' + (u++), message: { id: `m${t}_${k}`, role: 'assistant', content: [{ type: 'tool_use', id: `x${t}_${k}`, name: 'Bash', input: { command: 'ls ' + k } }] } });
      recs.push({ type: 'user', uuid: 'tu' + (u++), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: `x${t}_${k}`, content: 'ok' }] } });
    }
  }
  const a = new MessageManager('skip'); a.convertHistory(recs);
  const b = new MessageManager('skip'); b.convertHistory(recs);
  const first = a.tailWindow(), again = b.tailWindow();
  const total = a.total;
  const reattach = (slab, tot, epoch) => {
    const traces = [];
    const view = Object.assign(Object.create(ChatView.prototype), {
      _normEpoch: 'e1', _teleported: false, _messages: first.slice(), _total: total, _windowStart: total - first.length, _windowEnd: total,
      _trace: (tag) => traces.push(tag), _hideTyping: () => {}, _applyLiveMeta: () => {},
    });
    try { ChatView.prototype.loadHistory.call(view, slab, tot, false, { normEpoch: epoch }); } catch { /* a rebuild needs the DOM — reaching it IS the non-skip */ }
    return traces.includes('loadHistory:identical-skip');
  };
  ok(`the attach slab is ~300 cards here (${first.length} records, total ${total}) — well past tail(50)`, first.length >= 290 && first.length <= 400);
  ok('a same-epoch re-attach of the SAME transcript ships the same slab and SKIPS the rebuild (2.369.2 stays reachable)', again.length === first.length && verdictOf(reattach(again, total, 'e1')));
  ok('…control: a new epoch rebuilds', !reattach(again, total, 'e2'));
  b.processLive({ type: 'user', uuid: 'tu-new', message: { role: 'user', content: [{ type: 'text', text: 'one more' }] } });
  ok('…control: one more message (a different list ⇒ a different slab) rebuilds', !reattach(b.tailWindow(), b.total, 'e1'));
}

// ── the RESUME transition (inc-mtq5bpjt-0o0n "切换桌面后，新桌面的窗口内容跳到
// 历史消息了"): suspending covered the HIDDEN state; the un-hide TRANSITION was
// unguarded, and the ONE upward-paging entry point with no gate at all — the
// gap sentinel's IntersectionObserver → _loadEarlierGap's tail-mode branch —
// paged three PINNED windows into history with zero user input. The end-to-end
// reproduction (with the negative control that proves the path is exercised)
// lives in scripts/test-desktop-resume-paging.mjs; these pin the mechanism.
ok('the gap path has ONE gate predicate, _autoPagingBlocked (never re-invented per entry point)',
  verdictOf(/_autoPagingBlocked\(\) \{/.test(cv)));
ok('…and it names every law the scroll handler obeys (suspend / resume-settle / pin / settle / no-input)',
  verdictOf(["'suspended'", "'resume-settle'", "'pinned'", "'settling'", "'no-input'"].every((r) => cv.includes(r))));
ok('_loadEarlierGap applies the gate BEFORE its tail-mode _extendTop branch (the guard sits on the path that is alive in the failure state)',
  verdictOf(/if \(auto\) \{[\s\S]{0,220}_autoPagingBlocked\(\)[\s\S]{0,220}\}[\s\S]{0,800}const inList = !this\._teleported && this\._windowStart > this\._floorAt\(\);[\s\S]{0,220}if \(inList\) \{ await this\._extendTop\(\); return; \}/.test(sk)));
ok('…and traces WHY it refused (gapSkip + reason, so the tracer shows the refusal)', verdictOf(/_trace\?\.\('gapSkip', \{ why, via \}\)/.test(sk)));
ok('the sentinel IntersectionObserver goes through _loadEarlierGap as an AUTOMATIC caller (never a bare _extendTop)',
  verdictOf(/isIntersecting\) continue;[\s\S]{0,900}this\._loadEarlierGap\(entry\.target, null, \{ via: 'io' \}\)/.test(cv)));
ok('an explicit RETRY click bypasses the gate (auto: false — a click is intent): it is the act once more, and its road by the lines names it',
  verdictOf(/retry: \(\) => this\._pageUp\(\{ press: true \}\)/.test(sk) && /if \(press && s && s\.isConnected\) \{ s\._gapRetryAt = 0; return this\._loadEarlierGap\(s, null, \{ auto: false, via: 'retry' \}\); \}/.test(fs.readFileSync(path.join(REPO, 'src/lib/chat-floor.js'), 'utf8'))));
ok('the scroll/wheel-driven _maybeSeekEarlier is an automatic caller too', verdictOf(/_maybeSeekEarlier\(\) \{[\s\S]{0,700}_loadEarlierGap\(s, null\);\s*\/\/ AUTOMATIC/.test(sk)));
ok('setSuspended(false) arms the resume settle window — WITH the re-tail timer\'s slack, so nothing can decide in the gap between the window expiring and the re-tail running',
  gateOf(/_applySuspend\(on\) \{[\s\S]{0,1100}this\._resumeAt = Date\.now\(\);\s*this\._resumeSettleUntil = this\._resumeAt \+ RESUME_SETTLE_MS \+ RESUME_RETAIL_SLACK_MS;/.test(cv)) // 2.369.112: the body lives in _applySuspend (setSuspended = the desktop reason of the hidden set, test-hidden-view-suspend)
  && verdictOf(/const RESUME_RETAIL_SLACK_MS = 40;/.test(cv)));
ok('…and the pinned re-tail is a BOUNDED SERIES, not a one-shot cliff (round-2: an input-less displacement at resume+1400ms still stranded the window 3/3 — +1240/+1280 only survived on _forceScrollToBottom\'s 10-frame chain)',
  gateOf(/const RESUME_RETAIL_AT_MS = \[RESUME_SETTLE_MS \+ RESUME_RETAIL_SLACK_MS, 2000\];/.test(cv))
  && gateOf(/this\._resumeRetailTimers = RESUME_RETAIL_AT_MS\.map\(\(ms\) => setTimeout\(reTail, ms\)\);/.test(cv))
  && gateOf(/_clearResumeRetail\(\) \{[\s\S]{0,160}clearTimeout\(tm\)/.test(cv))
  && verdictOf(/this\._clearResumeRetail\(\);/.test(cv.slice(cv.indexOf('\n  dispose() {')))));
ok('…and the pin SNAPSHOT outlives the last re-tail, so the unpin gate keeps its evidence for the whole displacement horizon',
  gateOf(/const RESUME_DISPLACEMENT_MS = 2800;/.test(cv))
  && verdictOf(/setTimeout\(\(\) => \{ this\._pinnedAtSuspend = false; \}, RESUME_DISPLACEMENT_MS\)/.test(cv)));
ok('…and it asserts off the pin SNAPSHOT taken when the window was HIDDEN (a transitional unpin during the resume must not strand the window in history)',
  gateOf(/this\._pinnedAtSuspend = this\._pinned;/.test(cv))
  && gateOf(/if \(!this\._pinned && !this\._pinnedAtSuspend\) return;/.test(cv))
  && verdictOf(/if \(this\._pinned \|\| this\._pinnedAtSuspend\) \{/.test(cv)));
// ORDER pin. The settle return moved BELOW the run-bar readout (round-2
// minor: returning above it froze the 2.369.45 floating bar for the whole
// 1.24s settle) and stays ABOVE every pin/paging decision; round 3 puts the
// scrollbar-drag stamp between the programmatic return and the settle (the
// drag must be able to end the very settle it starts inside). Budgets per
// segment: suspend→runBar ≤400 (was one 700 hop to the settle),
// runBar→programmatic ≤200, programmatic→drag ≤700 (round 4 explains the
// gutter re-key there), drag→settle ≤1400 (the comment block that explains why
// the readout comes first), settle→atBottom ≤2400. The budgets bound DISTANCE,
// not prose — raise one when a comment legitimately grows; what is pinned is
// the ORDER.
ok('the scroll handler updates the run-bar READOUT first, stamps a scrollbar DRAG, then no-ops for the settle BEFORE it touches the pin (transitional geometry must not unpin)',
  verdictOf(/this\._suspended\) return;[\s\S]{0,400}this\._updateRunBar\(scrollTop\);[\s\S]{0,200}this\._programmaticScroll\) return;[\s\S]{0,700}this\._pointerDragScroll\(scrollTop\)\)[\s\S]{0,1400}Date\.now\(\) < \(this\._resumeSettleUntil \|\| 0\)\) return;[\s\S]{0,2400}const atBottom =/.test(cv)));
ok('…and the UNPIN itself is gated on positive evidence for the rest of the horizon (the settle alone was a one-shot cliff)',
  gateOf(/if \(this\._pinned && this\._resumeDisplacement\(\)\) \{[\s\S]{0,260}_scrollToBottom\(\);\s*return;\s*\}[\s\S]{0,360}this\._setPinned\(false, 'scrolledAway'/.test(cv))
  && verdictOf(/_resumeDisplacement\(\) \{/.test(cv)));
ok('the loadHistory auto-fill DEFERS through the settle instead of deciding on transitional geometry',
  verdictOf(/const tryAutoFill = \(retries\) => \{[\s\S]{0,400}this\._resumeSettleUntil \|\| 0\) - Date\.now\(\)[\s\S]{0,200}tryAutoFill\(retries - 1\)/.test(cv)));
ok('a POSITIONING act clears the settle AND the pin snapshot (the settle only suppresses input-LESS displacement, it never fights a reader who MOVED the view)',
  gateOf(/_notePositioning\(via\) \{[\s\S]{0,320}this\._lastPositionAt = now;[\s\S]{0,600}this\._endResumeSettle\(\);/.test(cv))
  && verdictOf(/_endResumeSettle\(\) \{ this\._resumeSettleUntil = 0; this\._pinnedAtSuspend = false; this\._clearResumeRetail\(\); \}/.test(cv)));

// ── ROUND 3, THE MAJOR (reproduced with TRUSTED CDP input): a plain
// left-click/tap in the message list during the 1.24s settle ran the FULL
// _endResumeSettle() — window + pin snapshot + re-tail series — so the
// resume's own input-LESS displacement, arriving a beat later behind the
// click, reproduced the incident. A click is not a positioning act: it says
// where the reader IS, not that the view moved.
ok('a bare CLICK / non-navigation key only stamps input and ends the settle WINDOW — the pin snapshot and the re-tail series survive it',
  gateOf(/_noteUserInput\(\) \{\s*this\._lastUserScrollAt = Date\.now\(\);\s*this\._resumeSettleUntil = 0;/.test(cv))
  && !/_noteUserInput\(\) \{[\s\S]{0,200}_pinnedAtSuspend|_noteUserInput\(\) \{[\s\S]{0,200}_clearResumeRetail/.test(cv));
ok('…and the message-list listeners route by GRADE: wheel/touchmove/navigation keys position, pointerdown and other keys merely input',
  gateOf(/addEventListener\('wheel', \(e\) => \{[\s\S]{0,400}this\._notePositioning\('wheel'\);/.test(cv))
  && gateOf(/addEventListener\('touchmove', \(\) => this\._notePositioning\('touch'\)/.test(cv))
  && gateOf(/addEventListener\('pointerdown', \(e\) => \{\s*this\._noteUserInput\(\);\s*this\._pointerDownOnScrollbar = !\(e\.button > 1\) && this\._pointerOnScrollbar\(e\);[^\n]*\n\s*this\._pointerDownScrollTop = this\._messageList\.scrollTop;/.test(cv))
  && gateOf(/if \(NAV_KEYS\.includes\(e\.key\)\) this\._notePositioning\('key'\);\s*else this\._noteUserInput\(\);/.test(cv))
  && verdictOf(/const NAV_KEYS = \['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp', 'Home', 'End', ' '\];/.test(cv)));
// ── ROUND 4: the drag signature is WHERE the press landed, never WHEN a
// scroll follows it. The 400ms window had two MAJORs: the resume's OWN
// input-less displacement (the incident's re-measure bounces at +366…+602ms)
// landing inside a plain content click's window was read as a drag — the click
// then disarmed the snapshot + series and the incident reproduced behind it —
// and a real drag whose first move came later than the window was never
// positioning at all, so the re-tail series yanked that reader back (a NEW harm
// vs master). The press now carries a gutter FLAG for its whole lifetime.
ok('…and a SCROLLBAR DRAG is keyed on the GUTTER the press landed in (position), not on a time window after any pointerdown',
  gateOf(/_pointerDragScroll\(scrollTop\) \{\s*if \(!this\._pointerDownOnScrollbar\) return false;\s*return Math\.abs\(scrollTop - \(this\._pointerDownScrollTop \|\| 0\)\) > POINTER_DRAG_PX;/.test(cv))
  && gateOf(/_pointerOnScrollbar\(e\) \{/.test(cv))
  && verdictOf(/this\._pointerDragScroll\(scrollTop\)\) this\._notePositioning\('scrollbar-drag'\);/.test(cv)));
ok('…a press on the bar\'s TRACK is the act itself, noted as it is pressed (its scroll may come after the release), and only such a press is',
  gateOf(/if \(this\._pointerDownOnScrollbar && this\._pressPages\(e\)\) \{\s*this\._notePositioning\('scrollbar-track'\);/.test(cv)) && (cv.match(/_pressPages\(/g) || []).length === 2);
ok('…a FOCUS that lands in the list is asked whether it moved it, in the event\'s own task (the browser has scrolled to what it focuses by then)',
  gateOf(/addEventListener\('focusin', \(e\) => \{[\s\S]{0,300}this\._focusScroll\(e\.target\);\n    \}\);/.test(cv)) && (cv.match(/_focusScroll\(/g) || []).length === 2);
ok('…the time-window signature is GONE (POINTER_DRAG_MS / _pointerDownAt cannot come back by accident)',
  !/POINTER_DRAG_MS/.test(cv) && !/_pointerDownAt/.test(cv));
ok('…the gutter hit-test measures the strip the CONTENT box does not reach, in LAYOUT px (uiScale zoom scales the rect, not clientWidth — the 2.369.5 VNC-pointer class), and handles RTL + a horizontal gutter',
  gateOf(/const scale = list\.offsetWidth \? \(r\.width \/ list\.offsetWidth\) : 1;/.test(cv))
  && gateOf(/const vGutter = list\.offsetWidth - list\.clientWidth - bl - br;/.test(cv))
  && gateOf(/const hGutter = list\.offsetHeight - list\.clientHeight - bt - bb;/.test(cv))
  && verdictOf(/rtl = cs\.direction === 'rtl';/.test(cv)));
ok('…and the press is CLEARED on pointerup/pointercancel, window-scoped on the winInfo AbortController (a drag routinely releases outside the list) and removed on dispose',
  gateOf(/window\.addEventListener\('pointerup', this\._endPointerPress, \{ passive: true, signal: pressSignal \}\);/.test(cv))
  && gateOf(/window\.addEventListener\('pointercancel', this\._endPointerPress, \{ passive: true, signal: pressSignal \}\);/.test(cv))
  && gateOf(/const pressSignal = winInfo\?\._listenerCtl\?\.signal;/.test(cv))
  && gateOf(/this\._endPointerPress = \(\) => \{ this\._pointerDownOnScrollbar = false; \};/.test(cv))
  && verdictOf(/window\.removeEventListener\('pointerup', this\._endPointerPress\);/.test(cv.slice(cv.indexOf('\n  dispose() {')))));

// ── ROUND 2, THE MAJOR: only the four message-list listeners ended the settle,
// so a reader who navigated through a surface that is NOT the list — the
// minimap (its pointer events live on the container), a search reveal, the
// floating run bar (this._container), jumpToIndex — was YANKED back to the
// live tail by the 1240ms re-tail (measured: jump at +400ms → pinned at the
// tail at +2600ms). Every such entry point stamps and ends the settle, and the
// re-tail compares nav-vs-resume: the chat-view-seek `userScrolled` idiom.
ok('there is ONE navigation stamp (_noteUserNav) and it ends the settle like a wheel does',
  verdictOf(/_noteUserNav\(via\) \{[\s\S]{0,220}this\._lastNavAt = Date\.now\(\);[\s\S]{0,360}this\._endResumeSettle\(\);/.test(cv)));
ok('…and the reader-position test generalises the seek idiom over every POSITIONING stamp (positioning act, nav, jump landing, search reveal) — and reads _lastUserScrollAt NOWHERE, because a click is not one (round 3; lane needs-card-tail r5: the stamps are THE one list, _readerActs — jumpToBottom\'s default reads it too; r6: a reader act is stamped when it STARTS — the jump LANDING is not in the list, only the resume\'s _positionedSince reads it; r8: a press that KEEPS the tail is one of them, and the resume\'s question leaves it out — `tail: false`)',
  gateOf(/_navigatedSince\(since\) \{\s*return Math\.max\(\.\.\.this\._readerActs\(\)\) > since;\s*\}/.test(cv))
  && gateOf(/_readerActs\(\{ scroll = true, tail = true \} = \{\}\) \{\s*return \[this\._lastNavAt \|\| 0, scroll \? this\._lastPositionAt \|\| 0 : 0, this\._search\?\._lastRevealAt \|\| 0, tail \? this\._lastTailPressAt \|\| 0 : 0\];\s*\}/.test(cv))
  && gateOf(/_positionedSince\(since\) \{\s*return Math\.max\(\.\.\.this\._readerActs\(\{ tail: false \}\)\) > since \|\| \(this\._lastJumpAt \|\| 0\) > since;\s*\}/.test(cv))
  && !/_navigatedSince\(since\) \{[^}]*_lastUserScrollAt/.test(cv) && !/_readerActs\(\{ scroll = true, tail = true \} = \{\}\) \{[^}]*_lastUserScrollAt/.test(cv) && !/_positionedSince\(since\) \{[^}]*_lastUserScrollAt/.test(cv));
ok('A PRESS THAT KEEPS THE TAIL STAMPS ONLY (lane needs-card-tail r8; r9: every door judged where it lands — the run bar\'s landing and a needs card\'s open at the live tail, a needs card landing until its road leaves; five callers, each named — r7 stamped the send at the live tail through the whole _noteUserNav and switched the resume repair off): _noteTailPress writes _lastTailPressAt and nothing the repair keeps (no _endResumeSettle, no _lastNavAt, no snapshot, no series); the send at the live tail and the ↓ on a window that ends there are its only callers, and the ↓ — a click on its own button — ends the settle WINDOW only',
  gateOf(/  _noteTailPress\(via\) \{\n\s+this\._lastTailPressAt = Date\.now\(\);\n\s+this\._trace\?\.\('userNav', \{ via, keepsTail: true \}\);\n\s+this\._placeOver\?\.\(via\);\n\s+this\._clearWheelCarry\?\.\(via\);[^\n]*\n  \}/.test(cv))
  && gateOf(/this\._noteTailPress\('scrollBtn'\);\n\s+this\._resumeSettleUntil = 0;\n\s+this\._setPinned\(true, 'scrollBtn'\);/.test(cv))
  // r9: …and the doors judged where they land — the run bar's landing at the live tail (chat-view.js), a needs card opened
  // and a needs card landing (chat-needs-card.js: the open's own landing decides the rest; the landing's roads stamp theirs)
  && gateOf(/if \(atBottom\) \{ this\._noteTailPress\('runBar'\); this\._resumeSettleUntil = 0; \} else this\._noteUserNav\('runBar'\);\n\s+this\._setPinned\(atBottom, 'runLand'\);/.test(cv))
  && (cv.match(/this\._noteTailPress\(/g) || []).length === 3
  && verdictOf((() => { const nc = fs.readFileSync(path.join(REPO, 'src/lib/chat-needs-card.js'), 'utf8');
    return /view\._noteTailPress\?\.\('needsOpen'\);\n\s+view\._cancelForcedScroll\?\.\('needsOpen'\);/.test(nc) && /if \(!atTail\) \{ view\._noteUserNav\?\.\('needsOpen'\); if \(view\._pinned\) view\._setPinned\?\.\(false, 'needsOpen'\); \}/.test(nc)
      && /const filing = this\._flying = filingOf\(item\);\n(?:\s+\/\/[^\n]*\n)*\s+view\._noteTailPress\?\.\('needsLand'\);/.test(nc) && !/_noteUserNav\?\.\('needs(?:Open|Land)'\);\n\s+(?:this\._slot|let mark)/.test(nc)
      && (nc.match(/_noteTailPress\?\.\(/g) || []).length === 2; })()));
ok('the resume re-tail BAILS when the reader navigated after the resume (never yank a reader back to the tail)',
  gateOf(/const resumeAt = this\._resumeAt;[\s\S]{0,400}if \(this\._positionedSince\(resumeAt\)\) return;/.test(cv)) && verdictOf(/return !this\._positionedSince\(at\);/.test(cv))); // (r6: an act of the reader's OR the landing of one)
ok('every off-list navigation surface stamps: minimap (index + time), search reveal, run-bar landing, jumpToIndex, user jumpToBottom; a send at the live tail too (lane needs-card-tail r7 — r8: as a press that KEEPS the tail)',
  gateOf(/_noteUserNav\('minimap'\); return at\.ts \? this\._jumpToFileTime\(at\.ts, null\) : this\.jumpToIndex/.test(cv))
  && gateOf(/_noteUserNav\('minimap-time'\); return this\._jumpToFileTime/.test(cv))
  && gateOf(/onNav: \(via = 'search-reveal'\) => this\._noteUserNav\(via\)/.test(cv)) // (r7: the search's press names itself — 'search')
  && gateOf(/this\._noteTailPress\('send'\);\n\s+this\._setPinned\(true, 'send'\);/.test(cv))
  && gateOf(/_landOnHeader\(run\) \{[\s\S]{0,2000}if \(atBottom\) \{ this\._noteTailPress\('runBar'\); this\._resumeSettleUntil = 0; \} else this\._noteUserNav\('runBar'\);\n\s+this\._setPinned\(atBottom, 'runLand'\);/.test(cv)) // (r9: judged where it lands; r10: a keeps-door outside the list ends the settle WINDOW)
  && gateOf(/async jumpToIndex\(targetIdx(?:, \{ land = null(?:, stale = null)?(?:, id = null)?(?:, again = null)?(?:, page = null)?(?:, older = null)? \} = \{\})?\) \{[^\n]*\n\s*(?:if \(!page\) )?this\._noteUserNav\('jumpToIndex'\);/.test(cv)) // (`page`: a page that is home already, src/lib/chat-picture.js: nobody pressed) (lane needs-card-tail: its optional `land` — the needs cards' landing — and r2's `stale` never move the stamp off the first line)
  && verdictOf(/async jumpToBottom\(\{ user = true(?:, land = null, stale = null(?:, send = false)?)? \} = \{\}\) \{\s*if \(user\) this\._noteUserNav\('jumpToBottom'\);/.test(cv))); // (lane needs-card-tail r3: the landing's `land` / `stale` never move the stamp off the first line; r5: nor the send's `send`)
// r10 (the r9 acceptance, minor): the run bar's chain cancel runs BEFORE the landing's programmatic mute — a running chain's
// cancel resets _programmaticScroll, so a cancel deleted or moved after the mute leaves the landing's own scrollTop write to
// be decided as a reader's scroll (B-9702's class). The source's order, and the REAL _landOnHeader pressed off the tail while
// a bottom-follow chain of ours runs: the mute held after the press
{
  const lh = cv.slice(cv.indexOf('  _landOnHeader(run) {'), cv.indexOf('  _collapseRunTo(run) {'));
  const order = /\n    this\._cancelForcedScroll\('runBar'\);\n    this\._programmaticScroll = true;\n/.test(lh) && (lh.match(/_cancelForcedScroll\(/g) || []).length === 1;
  const raf0 = globalThis.requestAnimationFrame; if (typeof raf0 !== 'function') globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
  let held = null;
  try {
    const v = Object.assign(Object.create(ChatView.prototype), { _messageList: { scrollTop: 0, scrollHeight: 5320, clientHeight: 702 }, _pinned: true, _teleported: false, _windowEnd: 5029, _total: 5029, _newMsgCount: 0,
      _scrollBtn: { classList: { add() {}, remove() {} } }, _scheduleRunBar() {}, _traceExpect() {}, _clearWheelCarry() {}, _trace() {},
      _fsbActive: true, _fsbEpoch: 7, _programmaticScroll: true });   // a bottom-follow chain of ours mid-flight (a pinned, streaming view)
    v._landOnHeader({ header: { isConnected: true, offsetTop: 1200 } }); // a header well above the live tail: the landing leaves it
    held = { mute: v._programmaticScroll, chain: v._fsbActive, pinned: v._pinned }; clearTimeout(v._jumpGuardTimer);
  } catch (e) { held = { threw: String(e && e.message || e) }; } finally { if (typeof raf0 !== 'function') delete globalThis.requestAnimationFrame; }
  ok('r10: THE RUN BAR\'S CHAIN CANCEL PRECEDES ITS MUTE — _landOnHeader cancels our bottom-follow chain (_cancelForcedScroll(\'runBar\'), once) on the line before `_programmaticScroll = true`; pressed off the tail while a chain runs, the mute HOLDS after the press (a mutant that deletes the cancel or moves it after the mute: LOST)',
    gateOf(order) && gateOf(held) && held.mute === true && held.chain === false && held.pinned === false, JSON.stringify({ order, held }));
}
{
  const sch = fs.readFileSync(path.join(REPO, 'src/lib/chat-search.js'), 'utf8');
  ok('…and ChatSearch actually calls it on a REVEAL (the reveal scrolls the list from outside its own listeners)',
    gateOf(/this\._onNav = onNav \|\| null;/.test(sch)) && verdictOf(/this\._lastRevealAt = Date\.now\(\);\s*this\._onNav\?\.\(\);/.test(sch)));
  ok('…and on its PRESS, as the search\'s jump starts — both roads, before any await (lane needs-card-tail r7: a full-file hit with no rendered range stamped nothing)',
    verdictOf(/async _jumpToSearchResult\(idx\) \{\n\s+const results = this\._serverSearchResults;\n\s+if \(!results \|\| idx < 0 \|\| idx >= results\.length\) return;\n(?:\s+\/\/[^\n]*\n)*\s+this\._onNav\?\.\('search'\);/.test(sch)));
  ok('…and the minimap time landing stamps in the seek module too', verdictOf(/_jumpToFileTime\(ts, line, turn = null, of = this\._gapMapFile \|\| null\) \{\s*this\._noteUserNav\('jumpToFileTime'\);/.test(sk)));
  ok('…and so does the Retry on «Couldn\'t jump there», as it starts (lane needs-card-tail r8: it called _seekTeleport bare — no stamp at all)',
    verdictOf(/retry: async \(\) => \{\n\s+this\._noteUserNav\('teleportRetry'\); this\._jumpMiss = null;\n\s+const el = await again\(\);/.test(sk)));
}
ok('INVARIANT a pinned view never loses its tail: _extendTop skips trimBottom while pinned',
  verdictOf(/if \(this\._pinned\) this\._trace\('trimSkipPinned'[\s\S]{0,200}else \{ const before = this\._windowEnd; this\._trimBottom\(\);/.test(cv)));
ok('…and re-asserts the tail after the prepend (the anchor restore fails under transitional geometry: anchored:false, scrollTop 0)',
  verdictOf(/if \(this\._pinned\) \{ this\._trace\('pinnedRetail'[\s\S]{0,80}this\._scrollToBottom\(\); \}/.test(cv)));
ok('the incident is named at the fix (future readers find the bundle)', gateOf(/inc-mtq5bpjt-0o0n/.test(cv)) && verdictOf(/inc-mtq5bpjt-0o0n/.test(sk)));

// ── B-9702 (round 5): OUR OWN SCROLL CHAIN IS AUTOMATIC REPOSITIONING ───────
// `_forceScrollToBottom` writes `scrollTop = scrollHeight` for up to 10 frames
// (~166ms). Round 2 cancelled the re-tail TIMERS on a positioning act and left
// that chain running, so a rung armed at resume+1240ms was still writing when
// the reader wheeled up at +1400ms: one of its frames landed 3ms AFTER the
// reader's own scroll, the pin re-engaged off that position (trace `repin
// st:1760 sh:2468 ch:708 … posAgo:3` — ordinary geometry, sh-ch = 2.5
// viewports, no collapsedGeomSkip) and `_extendTop`'s pinned-tail invariant
// re-asserted the bottom. Measured 5/20 on the pre-fix build, 0/20 after.
// The end-to-end reproduction + its per-mechanism control live in
// test-desktop-resume-paging.mjs; these are the DOM-free semantics, which is
// where the two ways of getting this wrong (a cancel that kills auto-follow
// for good, a mute that lifts before its own last write is delivered) are
// cheap to pin.
ok('a POSITIONING act and an off-list NAVIGATION both cancel the chain — a bare CLICK does not (it moved nothing)',
  gateOf(/_notePositioning\(via\) \{[\s\S]{0,600}this\._cancelForcedScroll\(via\);/.test(cv))
  && gateOf(/_noteUserNav\(via\) \{[\s\S]{0,300}this\._cancelForcedScroll\(via\);/.test(cv))
  && !/_noteUserInput\(\) \{[\s\S]{0,200}_cancelForcedScroll/.test(cv));
{
  const realRaf = globalThis.requestAnimationFrame;
  let frames = [];
  globalThis.requestAnimationFrame = (cb) => { frames.push(cb); return frames.length; };
  const drain = (n) => { for (let i = 0; i < n && frames.length; i++) frames.shift()(); };
  const mkList = () => ({ scrollTop: 0, scrollHeight: 5000, clientHeight: 700 });
  const mkView = (list) => Object.assign(Object.create(ChatView.prototype), {
    _messageList: list, _disposed: false, _trace: () => {},
  });
  try {
    // ① the chain writes and mutes
    let list = mkList(), v = mkView(list);
    v._forceScrollToBottom();
    drain(1);
    ok('unit: the force-scroll chain writes scrollTop each frame and mutes the boundary decision while it runs',
      list.scrollTop === 5000 && v._programmaticScroll === true && v._fsbActive === true);
    // ② a reader cancels it: no further write, mute released, flag down
    v._cancelForcedScroll?.('wheel');
    list.scrollTop = 123;                       // the reader's own position
    drain(20);
    ok('unit: a cancelled chain writes NOTHING more — the reader\'s position stands (the queued frames find themselves orphaned)',
      list.scrollTop === 123 && v._fsbActive === false && v._programmaticScroll === false);
    // ③ …and auto-follow is not dead afterwards (the regression an epoch-less
    //    cancel would cause: a pinned view that never follows the stream again)
    v._forceScrollToBottom();
    drain(1);
    ok('unit: auto-follow still works after a cancel — the next _forceScrollToBottom starts a fresh chain',
      list.scrollTop === 5000 && v._fsbActive === true);
    // ④ the mute outlives the LAST write by one frame (a scroll event is
    //    delivered after the callback that wrote scrollTop)
    // (since inc-mudv05ja-n5rv a steady scrollHeight CONVERGES the chain after
    // three frames — write, then two unchanged reads — instead of ten writes)
    list = mkList(); v = mkView(list); frames = [];
    v._forceScrollToBottom();
    drain(3);                                    // write · steady · steady ⇒ converged
    ok('unit: after the final write the chain is over but the mute is STILL up — its own scroll event has not been delivered yet',
      v._fsbActive === false && v._programmaticScroll === true && frames.length === 1);
    drain(1);
    ok('unit: …and one frame later the mute lifts (no permanent mute, ever)', v._programmaticScroll === false);
    // ⑤ a chain restarted inside that trailing frame keeps ITS mute
    list = mkList(); v = mkView(list); frames = [];
    v._forceScrollToBottom();
    drain(3);
    v._forceScrollToBottom();                    // a live append while pinned, in the gap
    drain(2);
    ok('unit: a chain restarted in that trailing frame keeps its own mute (the release is guarded on _fsbActive)',
      v._programmaticScroll === true && v._fsbActive === true);
    // ⑦ THE PIN NEVER WRITES WHEN ALREADY AT THE BOTTOM, AND STOPS ONCE
    //    CONVERGED (inc-mudv05ja-n5rv): the ten-frame rewrite re-followed a
    //    scrollHeight that content-visibility alternated every frame — the
    //    owner's ring shows 12 writes in 197 ms, ±678–836 px. A counting list:
    {
      const mkCounting = (shSeq) => { let st = 0, i = 0; const l = { clientHeight: 700, writes: 0 };
        Object.defineProperty(l, 'scrollHeight', { get: () => shSeq[Math.min(i, shSeq.length - 1)] });
        // the browser's clamp: a shrinking scrollHeight pulls scrollTop down with it
        Object.defineProperty(l, 'scrollTop', { get: () => Math.min(st, Math.max(0, l.scrollHeight - l.clientHeight)), set: (x) => { l.writes++; st = Math.min(x, l.scrollHeight - l.clientHeight); } });
        l.tick = () => { i++; }; return l; };
      // a) already at the bottom: zero writes, chain ends after two steady reads
      let cl = mkCounting([5000]); cl.scrollTop = 4300; cl.writes = 0; frames = [];
      v = mkView(cl); v._forceScrollToBottom(); drain(12);
      ok('unit: a chain step at the bottom writes NOTHING and the chain ends once scrollHeight held still for two frames (3 frames, not 10)',
        cl.writes === 0 && v._fsbActive === false && v._fsbFrames === 3, { writes: cl.writes, frames: v._fsbFrames });
      // b) an A-B-A scrollHeight (a card resolving and re-locking): the old
      //    chain wrote on every frame; the new one ends at the first A-B-A
      const seq = [5000, 5060, 5000, 5060, 5000, 5060, 5000, 5060, 5000, 5060];
      cl = mkCounting(seq); frames = []; v = mkView(cl);
      v._forceScrollToBottom();
      for (let k = 0; k < 12 && frames.length; k++) { frames.shift()(); cl.tick(); }
      const newWrites = cl.writes;
      // CONTROL: the pre-fix step, verbatim semantics (`scrollTop = scrollHeight` every frame for 10)
      const old = mkCounting(seq); for (let k = 0; k < 10; k++) { old.scrollTop = old.scrollHeight; old.tick(); }
      ok(`unit: an alternating scrollHeight is not re-followed every frame — ${newWrites} write(s) vs the pre-fix chain's ${old.writes} (the control reproduces the per-frame chase)`,
        old.writes === 10 && newWrites <= 2 && v._fsbActive === false, { newWrites, old: old.writes });
      // c) a GROWING scrollHeight keeps the chain alive (convergence is its purpose)
      cl = mkCounting([5000, 5200, 5400, 5600, 5800, 6000, 6000, 6000]); frames = []; v = mkView(cl);
      v._forceScrollToBottom();
      for (let k = 0; k < 12 && frames.length; k++) { frames.shift()(); cl.tick(); }
      ok('unit: a growing scrollHeight is followed to the end (every growth frame written, the landing is the real bottom)',
        cl.writes === 6 && cl.scrollTop === 6000 - 700, { writes: cl.writes, st: cl.scrollTop });
    }
    // ⑥ cancelling when no chain of OURS is running touches nothing: a jump
    //    landing (_scrollElStable / _landOnHeader) owns _programmaticScroll
    v = mkView(mkList()); v._programmaticScroll = true;   // a jump landing's mute
    v._cancelForcedScroll?.('wheel');
    ok('unit: with no chain of ours running the cancel touches nothing — a jump landing keeps its own mute',
      v._programmaticScroll === true);
  } finally {
    globalThis.requestAnimationFrame = realRaf;
  }
}

// ── B-7b3d: WHAT THE VIEW TELLS ITS KEEPER (src/lib/chat-end.js; the keeper's own rules: test-chat-end). The REAL call of keepEnd and the REAL scroll
// listener, cut out of the constructor, on the REAL prototype with the REAL keeper: a stopped clock, frames by hand, the box's observer told by hand
{
  const { keepEnd, HAND_MS } = await import(path.join(REPO, 'src/lib/chat-end.js'));
  const cut = (from, to) => { const a = cv.indexOf(from), b = a < 0 ? -1 : cv.indexOf(to, a); return b < 0 ? null : cv.slice(a, b + to.length); };
  const CALL = cut('    this._endKeeper = keepEnd(this._messageList, {', '});'), LISTEN = cut("    let scrollTick = false;\n    this._messageList.addEventListener('scroll', () => {", '    }, { passive: true });');
  const ENDS = cut('    const handle = this._handler;\n', 'this.ws.onGlobal(this._handler);');
  ok('B-7b3d the keeper\'s call, the scroll listener and the session\'s end are found in the constructor', !!CALL && !!LISTEN && !!ENDS);
  const run = (text, names, ...values) => new Function(...names, `return (function () {${text}\n});`)(...values);
  const realRaf = globalThis.requestAnimationFrame, realNow = Date.now;
  let frames = [], T = 1e12;
  globalThis.requestAnimationFrame = (cb) => { frames.push(cb); return frames.length; };
  Date.now = () => T;
  try {
    /** a pinned view at its end (4618 + 702 = 5320), its last scroll told and its box seen */
    const scene = (listen = LISTEN) => {
      const list = { _st: 4618, scrollHeight: 5320, clientHeight: 702, offsetWidth: 800, childElementCount: 156, _l: {},
        get scrollTop() { return this._st; }, set scrollTop(x) { this._st = Math.max(0, Math.min(x, this.scrollHeight - this.clientHeight)); }, addEventListener(t, fn) { this._l[t] = fn; } };
      const traces = [], s = { list, traces, box: null, told: null };
      const v = s.v = Object.assign(Object.create(ChatView.prototype), {
        _messageList: list, _suspended: false, _disposed: false, _pinned: true, _teleported: false, _windowStart: 4873, _windowEnd: 5029, _total: 5029, _newMsgCount: 0,
        _canPaginate: true, _loading: false, _scrollBtn: { classList: { add() {}, remove() {} } }, _chatMinimap: { setViewport() {} }, _updateRunBar() {}, _scheduleAxSync() {},
        _updatePosIndicator() {}, _traceExpect() {}, _trace(k, d) { traces.push(k + (d?.why ? '/' + d.why : '')); } });
      run(listen, ['window'], {}).call(v);
      run(CALL, ['keepEnd'], (l, o) => { s.told = o; return keepEnd(l, { ...o, ResizeObs: class { constructor(cb) { s.box = cb; } observe() { s.box(); } disconnect() {} } }); }).call(v);
      s.frame = () => { const f = frames; frames = []; for (const cb of f) cb(); T += 16; };
      s.scroll = () => { list._l.scroll(); s.frame(); };
      s.scroll(); T += 5000;
      return s;
    };
    const kept = (s) => s.v._pinned === true && !s.traces.some((x) => x.startsWith('unpin'));
    const unpinned = (s) => s.v._pinned === false && s.traces.includes('unpin/scrolledAway');
    // a scroll the browser made is told beside a box that got smaller since
    const a = scene(); a.list.clientHeight = 602; const asked = T; a.scroll();
    const aKept = kept(a), aAsked = a.v._followAskedAt === asked; for (let i = 0; i < 5; i++) a.frame();
    ok('B-7b3d a scroll told beside a box 100 px smaller: the pin stays, the view\'s own follow is asked for, and it stands at the end', aKept && aAsked && a.list.scrollTop === 4718, { aKept, aAsked, st: a.list.scrollTop, traces: a.traces });
    // THE HEIGHT TOLD BEFORE THIS SCROLL: the cards got 20 px shorter in the same frame, so where the view stood is not known
    const shorter = (listen) => { const s = scene(listen); s.list.clientHeight = 602; s.list.scrollHeight = 5300; s.scroll(); return s; };
    const b = shorter(), bRed = shorter(anchored(LISTEN, 'this._endKeeper?.stays(shWas)', 'this._endKeeper?.stays(this._geomSeen?.sh)', 'this scroll\'s own height'));
    ok('B-7b3d …the keeper is asked with the height as the scroll BEFORE this one was told: over cards that got shorter in the same frame the pin goes, as it always did', unpinned(b), b.traces);
    ok('B-7b3d …RED (this scroll\'s own height handed over, in a copy): «the cards are as long as they were», and the pin is kept', kept(bRed), bRed.traces);
    // THE HAND: the scrollbar taken just now is a hand as a wheel is
    const hand = (o) => { const s = scene(); Object.assign(s.v, o); s.list.clientHeight = 602; s.scroll(); return s; };
    ok('B-7b3d a scrollbar taken just now is a hand on the list: that scroll takes the pin off; an older press does not', unpinned(hand({ _gutterPressAt: T + 5016 - HAND_MS + 1 })) && kept(hand({ _gutterPressAt: T + 5016 - HAND_MS })));
    const h = scene().v, isHand = (o) => { Object.assign(h, { _lastPositionAt: 0, _gutterPressAt: 0, _pointerDownOnScrollbar: false }, o); return h._handOnList(); };
    ok('B-7b3d the hand: a positioning act or the scrollbar taken within HAND_MS, or the scrollbar held however long; a finger that lies still is none', !isHand({}) && isHand({ _pointerDownOnScrollbar: true })
      && ['_lastPositionAt', '_gutterPressAt'].every((k) => isHand({ [k]: T - HAND_MS + 1 }) && !isHand({ [k]: T - HAND_MS })));
    // THE BOX: its observer's word, answered in the same call
    const c = scene(); c.v._listMovedAt = null; c.list.clientHeight = 602; const at = T; c.box();
    ok('B-7b3d the box 100 px smaller: the end is written in the observer\'s own call, the list is known to have moved under a still pointer, and the follow is asked for', c.list.scrollTop === 4718 && typeof c.v._listMovedAt === 'number' && c.v._followAskedAt === at && c.v._fsbActive === true);
    // WHAT THE CALL ANSWERS
    const d = scene(), mayOf = (o) => { Object.assign(d.v, { _pinned: true, _suspended: false, _disposed: false, _needsCards: null }, o); return d.told.may(); };
    ok('B-7b3d the keeper may: pinned, on the screen, alive, and no needs card holds lent room', mayOf({}) === true && mayOf({ _needsCards: { _lent: 0 } }) === true && [{ _pinned: false }, { _suspended: true }, { _disposed: true }, { _needsCards: { _lent: 40 } }].every((o) => mayOf(o) === false));
    const followed = (o, t) => { Object.assign(d.v, { _fsbActive: false, _followAskedAt: undefined }, o); return d.told.followed(t); };
    ok('B-7b3d «followed since»: the follow asked for then or later, or its chain running; an older one, or none, is not', followed({ _followAskedAt: 500 }, 500) && followed({ _followAskedAt: 1 }, 500) === false && followed({}, 500) === false && followed({ _fsbActive: true }, 500));
    // ── WHO LEAVES THE END HAS LEFT IT, HOWEVER LITTLE (主开发 r17803). The REAL listeners of the hand, the REAL scroll listener and the REAL follow, the list a
    // stand-in that tells its scroll with the next frame, as a browser does; `reply` = a reply that grows by `px` every `each` ms, each piece asking for the end
    const HANDS = cut("    this._messageList.addEventListener('wheel', (e) => {\n      // A wheel is a POSITIONING act", "if (!fingerInner) this._handGoes(deltaY, Math.abs(deltaY));\n    };\n    this._messageList.addEventListener('touchmove', pulls, { passive: true });");
    const BAR = cut("    this._messageList.addEventListener('pointerdown', (e) => {\n      this._noteUserInput();", '    }, { passive: true });'), KEYS = cut("    this._messageList.addEventListener('keydown', (e) => {\n      // NAVIGATION", '    });');
    const NAV = cut('const NAV_KEYS = ', '];'), PIECE = cut('    if (this._pinned) this._scrollToBottom();\n    else if (this._leftEnd || this._scrollBtn?.classList.contains(\'hidden\')) this._scheduleScrollBtnSync();   //', 'grows out of sight');
    ok('r17803 the hand\'s listeners and a piece\'s own ask are found', !!HANDS && !!BAR && !!KEYS && !!NAV && !!PIECE);
    // (r17962) the page whose catch-up and whose read-only watch ask no arrow: loaded while the clock is still the real one
    const LATER = 'if (this._pinned) this._scrollToBottom(); else this._syncScrollBtn();', { ChatView: Unasked } = await import(mutantCopies('r843', REPO).write('src/lib/chat-view.js', anchored(anchored(anchored(cv, ' this._handUp = this._handDown = 0;   // the end,', '   // the end,', 'the follow leaves the px they went'), LATER, 'if (this._pinned) this._scrollToBottom();', 'the two roads ask no arrow', { count: 2 }), 'for (const ms of RESUME_RETAIL_AT_MS) setTimeout(() => { if (!this._disposed && !this._suspended) this._scheduleScrollBtnSync(); }, ms);', '', 'a show asks for ↓ in its first frame alone'), 'no-arrow', { esm: true }));
    const realLater = globalThis.setTimeout, realNever = globalThis.clearTimeout, realStyle = globalThis.getComputedStyle; let timers = [], timerNo = 0;
    globalThis.setTimeout = (fn, ms) => { timers.push({ fn, no: ++timerNo, at: T + (ms || 0) }); return timerNo; }; globalThis.clearTimeout = (no) => { timers = timers.filter((x) => x.no !== no); };
    globalThis.getComputedStyle = (el) => ({ overflowY: el.scrolls ? 'auto' : 'visible' });
    try {
      const END = 4618, inner = { scrolls: true, scrollTop: 90, scrollHeight: 900, clientHeight: 300 };
      const hand = (over = {}, listen, bar = BAR, text = PIECE, hands = HANDS) => {
        timers = []; const s = scene(listen), { list, v } = s, on = {}; let told = list.scrollTop, hidden = true;
        inner.parentElement = list;
        const kept = list._l.scroll; list.addEventListener = (t, fn) => { (on[t] = on[t] || []).push(fn); };
        Object.assign(v, { _chooseAim() { }, _clearWheelCarry() { }, _pointerOnScrollbar: () => true, _pressPages: () => false, _pointerDownOnScrollbar: false, _scrollBtn: { classList: { add() { hidden = true; }, remove() { hidden = false; }, contains: () => hidden } } }, over);
        run(hands, []).call(v); run(bar, []).call(v); run(KEYS, ['NAV_KEYS'], new Function(`${NAV} return NAV_KEYS;`)()).call(v);
        s.on = (t, e) => { for (const fn of on[t]) fn({ target: list, ...e }); };
        s.go = (ms) => { for (const to = T + ms; T < to;) { if (list.scrollTop !== told) { told = list.scrollTop; kept(); } s.frame(); for (const x of timers.filter((q) => q.at <= T)) if (timers.includes(x)) { timers.splice(timers.indexOf(x), 1); x.fn(); } } return s; };
        const piece = run(text, []); s.piece = (px) => { list.scrollHeight += px; piece.call(v); return s; };
        s.reply = (ms, each, px) => { for (const to = T + ms; T < to;) s.piece(px).go(each); return s; };
        s.end = () => list.scrollHeight - list.clientHeight; s.at = () => list.scrollTop; s.btn = () => !hidden;
        s.wheel = (px, e = {}) => { s.on('wheel', { deltaY: px, ...e }); return s; };
        /** a finger that takes the list `px` up (below nought: down) in steps of `step` a frame, a piece of the reply in each frame where `px1` is given */
        s.finger = (px, step = 5, px1 = null) => { let y = 300; s.on('touchstart', { touches: [{ clientY: y }] }); for (let d = 0; d < Math.abs(px); d += step) { y += Math.sign(px) * step; s.on('touchmove', { touches: [{ clientY: y }] }); list.scrollTop -= Math.sign(px) * step; if (px1 != null) s.piece(px1); s.go(16); } return s; };
        s.go(32); return s;
      };
      const why = (s) => s.traces.filter((x) => /pin/.test(x)).join(' ');
      // a pull of 30 px while a reply runs
      const pulled = (over) => hand(over).finger(30).reply(1000, 48, 7), p = pulled(), pRed = pulled({ _letsGo: () => false });
      ok('r17803 A SMALL PULL STAYS: 30 px by a finger, then a second of a reply: the pin is off, the list stands where the finger left it, and ↓ shows once the reply has grown out of sight', p.v._pinned === false && p.at() === END - 30 && p.end() - p.at() > 50 && p.btn() && why(p) === 'unpin/pulledUp', { at: p.at() - END, room: p.end() - p.at(), btn: p.btn(), why: why(p) });
      ok('r17803 …RED (the 50 px alone, as before): the pin stays, and the reader is back at the end', pRed.v._pinned === true && pRed.at() === pRed.end(), { at: pRed.at() - END, room: pRed.end() - pRed.at() });
      const few = hand().finger(10).reply(100, 48, 7);
      ok('r17803 …after 10 px, and no ↓ while nothing is out of sight', few.v._pinned === false && few.at() === END - 10 && !few.btn(), { at: few.at() - END, btn: few.btn() });
      // …begun slowly while the pieces come with every frame: the follow waits for the hand
      const slow = (over) => hand(over).finger(24, 2, 1).reply(600, 16, 1), q = slow(), qRed = slow({ _handOnList: () => false });
      ok('r17803 A SLOW PULL UNDER A QUICK REPLY (2 px a frame, a piece in each) gets away: no follow is written under the hand', q.v._pinned === false && q.at() === END - 24, { at: q.at() - END, why: why(q) });
      ok('r17803 …RED (a follow that waits for no hand): each piece takes it back before it is 4 px', qRed.v._pinned === true && qRed.at() === qRed.end(), { at: qRed.at() - END, room: qRed.end() - qRed.at() });
      const late = hand(); late.wheel(-30); late.list.scrollTop -= 30; late.piece(7);
      ok('r17803 …a piece that comes before that scroll is told lets go of the end too', late.v._pinned === false && late.v._fsbActive !== true && late.go(400).at() === END - 30, { why: why(late), at: late.at() - END });
      // what the 50 px are for is no person's: the pin holds
      const three = hand().finger(3, 1).reply(400, 48, 7);
      ok('r17803 A HAND THAT RESTS (3 px) has not left: the pin holds, and the list goes to its end once the hand is off', three.v._pinned === true && three.at() === three.end(), { at: three.at(), end: three.end() });
      const still = hand().wheel(-30).piece(40), waits = still.at() === END && still.v._fsbActive !== true, went = still.go(HAND_MS + 60).at() === still.end();
      ok('r17803 …an act that moved nothing: the follow waits for the hand, then goes', waits && went && still.v._pinned === true, { waits, went });
      const moved = hand(); moved.list.scrollTop -= 30; moved.go(48);
      ok('r17803 …the same 30 px by nobody\'s act: the pin holds, as it always did', moved.v._pinned === true && why(moved) === '');
      const trim = hand().wheel(-30, { target: inner }); trim.v._handGoes(-1); trim.v._windowStart += 50; trim.list.scrollHeight += 40 - 900; trim.list.scrollTop -= 900; trim.go(48);
      ok('r17803 …the oldest cards trimmed away under an act: what the list moved by is not the person\'s', trim.v._pinned === true && trim.end() - trim.at() === 40, { why: why(trim), room: trim.end() - trim.at() });
      // THE FOLLOW IS OWED UNDER THE HAND, and the reply grows by more than the 50 px meanwhile: a scroll told then is no reader who left
      const grown = (f, over) => { const s = hand(over); f(s); s.piece(60); s.list.scrollTop += 5; s.go(48); const pin = s.v._pinned; s.go(HAND_MS + 60); return { pin, end: s.v._pinned && s.at() === s.end(), why: why(s) }; };
      const under = [(s) => s.wheel(30), (s) => s.on('keydown', { key: ' ' }), (s) => s.wheel(-3, { target: inner }), (s) => s.wheel(-30)].map((f) => grown(f)), underRed = grown((s) => s.wheel(30), { _wentUp: () => null });
      ok('r17803 A CARD OF 60 px UNDER A HAND THAT DOES NOT TAKE THE LIST UP (a notch down, the space bar, a notch a card\'s own block takes, a notch up that moved nothing): the pin holds, and the list is at its end once the hand is off', under.every((x) => x.pin && x.end && x.why === ''), under);
      ok('r17803 …RED (not asked which way the hand went): the scroll told under it takes the pin off, and the reply is followed no more', underRed.pin === false && underRed.end === false && underRed.why === 'unpin/scrolledAway', underRed);
      const gone = [(s) => { s.wheel(-30); s.list.scrollTop -= 30; }, (s) => { s.on('touchstart', { touches: [{ clientY: 300 }, { clientY: 400 }] }); s.on('touchmove', { touches: [{ clientY: 310 }, { clientY: 410 }] }); s.v._stoodAt = null; s.list.scrollTop -= 30; }].map((f) => grown(f));
      ok('r17803 …while who went up under that card has left, two fingers whose way is not read too, by the rule there always was', gone.every((x) => x.pin === false) && gone[0].why === 'unpin/pulledUp' && gone[1].why === 'unpin/scrolledAway', gone);
      // …and by the scroll handler's own question, the end already owed when they go: up by a notch, by a press on the track too near the thumb, by a key in a one-line box
      const BOX = { closest: () => ({}) }, off = (f, listen) => { const s = hand({}, listen); s.wheel(30).piece(60); f(s); s.list.scrollTop -= 120; s.go(48); return s.v._pinned === false && why(s) === 'unpin/scrolledAway'; };
      const goes = [(s) => s.wheel(-120), (s) => { s.on('pointerdown', {}); s.v._pointerDownOnScrollbar = false; }, (s) => s.on('keydown', { key: 'PageUp', target: BOX })].map((f) => off(f));
      const redHeld = off((s) => s.wheel(-120), anchored(LISTEN, 'this._followOwed && this._wentUp(scrollTop) === false', 'this._followOwed && this._wentUp(scrollTop) !== null', 'who went up is held too'));
      ok('r17803 WHO GOES UP WHILE THE END IS OWED HAS LEFT: a notch, a track press that is not told from the thumb, PageUp in a one-line box of a card; RED (held whoever went up): the notch is taken back', goes.every(Boolean) && redHeld === false, { goes, redHeld });
      // the way back
      const back = (f) => { const s = hand().finger(30).go(700); f(s); s.go(48); return s; };
      const down = back((s) => s.finger(-20)), alone = back((s) => { s.list.scrollTop += 20; }), whole = back((s) => { s.list.scrollTop += 30; });
      ok('r17803 THE WAY BACK: down again by an act, the 50 px count as the end once more and the reply is followed', down.v._pinned === true && down.piece(7).go(300).at() === down.end(), why(down));
      ok('r17803 …20 px down by nobody\'s act are no way back, the very end is by any road', alone.v._pinned === false && whole.v._pinned === true, { alone: why(alone), whole: why(whole) });
      const sent = hand().finger(30); sent.v._noteTailPress('send'); sent.v._setPinned(true, 'send'); sent.v._scrollToBottom();
      ok('r17803 A SEND right after a pull waits for nothing and is not let go of again', sent.v._fsbActive === true && sent.go(200).at() === END && sent.v._pinned === true, why(sent));
      const far = hand().wheel(-120); far.list.scrollTop -= 120; far.go(32);
      ok('r17803 a notch past the 50 px leaves by the rule it always did', far.v._pinned === false && why(far) === 'unpin/scrolledAway', why(far));
      // which way the hand goes, by the listeners themselves
      const way = (f) => { const s = hand(); s.v._handWay = 0; f(s); return s.v._handWay; }, key = (k, e = {}) => way((s) => s.on('keydown', { key: k, ...e })), finger = (...ys) => way((s) => { s.on('touchstart', { touches: ys[0].map((clientY) => ({ clientY })) }); for (const y of ys.slice(1)) s.on('touchmove', { touches: y.map((clientY) => ({ clientY })) }); });
      ok('r17803 THE WAY of a notch, a finger and a key', way((s) => s.wheel(-3)) === -1 && way((s) => s.wheel(3)) === 1 && finger([300], [310]) === -1 && finger([300], [290]) === 1 && ['ArrowUp', 'PageUp', 'Home'].every((k) => key(k) === -1) && ['ArrowDown', 'PageDown', 'End', ' '].every((k) => key(k) === 1) && key(' ', { shiftKey: true }) === -1);
      ok('r17803 …none of a pinch, two fingers, a finger that moves sideways, a key that is no way, or a block inside a card that takes the notch itself', way((s) => s.wheel(-3, { ctrlKey: true })) === 0 && finger([300, 400], [310, 390]) === 0 && finger([300], [300]) === 0 && key('ArrowLeft') === 0 && key('a') === 0 && way((s) => s.wheel(-3, { target: inner })) === 0 && way((s) => { s.on('touchstart', { touches: [{ clientY: 300 }] }); s.on('touchmove', { target: inner, touches: [{ clientY: 310 }] }); }) === 0);
      ok('r17803 …nor of a caret\'s key in a text box of a card; two fingers are an act whose way is not known', key('ArrowUp', { target: BOX }) === 0 && (() => { const s = hand().finger(-5).go(500), was = s.v._handWayAt; s.on('touchmove', { touches: [{ clientY: 1 }, { clientY: 2 }] }); return s.v._handWay === 0 && s.v._handWayAt > was; })());
      const two = (hands, y) => { const s = hand({}, LISTEN, BAR, PIECE, hands), a = { clientY: 300, identifier: 0 }, b = { clientY: 500, identifier: 1 }; s.v._handWay = 0; s.on('touchstart', { touches: [a] }); s.on('touchstart', { touches: [a, b] }); s.on('touchmove', { touches: [{ ...b, clientY: 501 }] }); const first = s.v._handWay; s.on('touchmove', { touches: [{ ...b, clientY: y }] }); return [first, s.v._handWay].join(); };
      ok('r17987 …the first of two fingers is up: how far apart they were is no way, the other\'s next move is; RED (any finger\'s place for its own): «up»', two(HANDS, 505) === '0,-1' && two(HANDS, 495) === '0,1' && two(anchored(HANDS, ' || first.identifier !== fingerId', '', 'any finger\'s place'), 505) === '-1,-1');
      const track = hand({ _pressPages: () => true }); track.on('pointerdown', {});
      const thumb = hand(); thumb.on('pointerdown', {}); thumb.v._pointerDownOnScrollbar = false; const press = thumb.v._handWay; thumb.list.scrollTop -= 30; thumb.go(HAND_MS + 60);
      ok('r17803 …THE SCROLLBAR PRESSED: from the end its track goes up; its thumb goes nowhere, and what moves the list behind that press is not the person\'s', track.v._handWay === -1 && !(press < 0) && thumb.v._pinned === true && why(thumb) === '', { track: track.v._handWay, press, why: why(thumb) });
      const bar = hand(); bar.on('pointerdown', {}); const first = bar.v._handWay; bar.list.scrollTop -= 30; bar.go(300); const held = bar.v._pinned; bar.v._pointerDownOnScrollbar = false;
      ok('r17803 …drawn 30 px up its thumb\'s own scrolls say which way, and the pin is off', !(first < 0) && held === false && bar.reply(600, 48, 7).at() === END - 30, { first, held, at: bar.at() - END });
      // ── WHERE THEY WENT FROM (主开发 r17962: read by three, one must). `was` = one method of the view as it stood before, one line of it changed; everything else the real one
      const OWN = cut('const HAND_GOES_MS = ', ';'), { AT_END_PX } = await import(path.join(REPO, 'src/lib/chat-end.js'));
      const was = (name, from, to, tag) => { const at = cv.indexOf(`\n  ${name}(`) + 3; return { [name]: new Function('AT_END_PX', `${OWN} return ({ ${anchored(cv.slice(at, cv.indexOf('\n  }\n', at) + 4), from, to, tag)} }).${name};`)(AT_END_PX) }; };
      const NOTED = 'if (on || turns) { this._stoodAt = null; if (list?.clientHeight > 0) this._noteStood(list.scrollTop, list.scrollHeight - list.scrollTop - list.clientHeight); }', LOWER = 'if (end && st > end.at) this._noteStood(st, room);';
      const unnoted = was('_setPinned', NOTED, '', 'the place is not noted as the pin goes on'), unlowered = was('_handAtEnd', LOWER, 'if (0) ;', 'nor followed further down');
      const unmeasured = { _handGoes(by) { ChatView.prototype._handGoes.call(this, by); } };   // the act as it was read before r17987: which way, never how far
      const BACK = 'down && this._handDown >= LEAVES_END_PX && st - end.at >= LEAVES_END_PX', LATE = 'const down = this._handDown > 0 && Date.now() - this._handWayAt <= HAND_GOES_MS;', HIGHER = 'else if (!end || !down || st < end.at) this._noteStood(st, room);';
      // THE PIN TAKEN AGAIN 30 px SHORT OF AN END THAT MOVED: up two screens, the reply grows by 900 px, down again, and round in the same movement (`steps` of 20 px)
      const round = (steps, over, px = 20) => {
        const s = hand(over); s.wheel(-1500); s.list.scrollTop -= 1500; s.go(48); const off = s.v._pinned === false; s.list.scrollHeight += 900; s.go(2000);
        s.wheel(2370); s.list.scrollTop = s.end() - 30; s.go(16); const on = s.v._pinned === true, from = s.at();
        for (let i = 0; i < steps; i++) { s.wheel(-px); s.list.scrollTop -= px; s.piece(3).go(16); }
        s.reply(1000, 48, 7); return { off, on, pin: s.v._pinned, up: from - s.at(), short: s.end() - s.at(), btn: s.btn(), why: why(s) };
      };
      const stays = (x, up) => x.off && x.on && x.pin === false && x.up === up && x.btn, taken = (x) => x.off && x.on && x.pin === true && x.short === 0;
      const turned = [round(15), round(3), round(1)], turnedRed = round(15, { ...unnoted, ...unlowered }), onceRed = round(1, unnoted), least = round(1, {}, 10), leastRed = round(1, was('_setPinned', NOTED, 'this._stoodAt = null;', 'the old place forgotten, the new one not noted'), 10);
      ok('r17962 ROUND IN THE SAME MOVEMENT, 30 px short of an end that has moved on (up two screens, 900 px of reply, down and up again by 300, 60 or 20 px): the reader stays where they went', stays(turned[0], 300) && stays(turned[1], 60) && stays(turned[2], 20), turned);
      ok('r17962 …RED (held by the end of long ago, as it was): 300 px up, and taken down to the end once the hand is off', taken(turnedRed), turnedRed);
      ok('r17962 …RED (the place not noted as the pin goes on): one small notch up is taken back', taken(onceRed), onceRed);
      ok('r17962 …by 10 px, within the 50 px still: only the place noted as the pin goes on tells it; RED (the old place forgotten and no new one noted): taken back', stays(least, 10) && least.why.endsWith('unpin/pulledUp') && taken(leastRed), { least, leastRed });
      // A CARD THAT COMES BELOW WHO LEFT BY A FEW px AND CLOSES AGAIN (a step folded away, a thought that ends): it grew past the 50 px and shrank, no scroll told; and
      // `far` = the same with a scroll of theirs told while it stood open. Up again by 10 px: they go on up, they do not come back
      const folds = (far, over) => { const s = hand(over).finger(30).go(700); s.list.scrollHeight += 72; s.v._scheduleScrollBtnSync(); s.go(48); const open = s.btn(); if (far) { s.wheel(-5); s.list.scrollTop -= 5; s.go(48); } s.list.scrollHeight -= 72; s.go(48);
        s.wheel(-10); s.list.scrollTop -= 10; s.go(16); s.piece(7).go(HAND_MS + 60); return { open, pin: s.v._pinned, at: s.at() - END, short: s.end() - s.at() }; };
      const AGAIN = 'if (atBottom && this._handWay < 0 && this._wentUp(st) === true) this._leftEnd = true;', forgets = was('_handAtEnd', AGAIN, '', 'who goes on up is not asked'), fold = [folds(false), folds(true)], drops = was('_syncScrollBtn', '    if (this._teleported ||', '    if (!(room < 50)) this._leftEnd = false;\n    if (this._teleported ||', 'more than the 50 px below takes the mark off'), foldRed = [folds(false, { ...forgets, ...drops }), folds(true, forgets)];
      ok('r17962 A CARD OF 72 px THAT COMES BELOW WHO LEFT BY 30 px AND CLOSES AGAIN: up by 10 px more they stay where they are; RED (the 50 px alone): taken for back at the end, and taken down to it', fold.every((x) => x.open && x.pin === false) && fold[0].at === -40 && fold[1].at === -45 && foldRed.every((x) => x.pin === true && x.short === 0), { fold, foldRed });
      // …nor is what grows and shrinks again with no act up behind it: the message box 40 px higher and back, then 2 px down by a hand that rests, or a card above that grows by 40 px
      const above = (s, px) => { s.list.scrollHeight += px; s.list.scrollTop += px; s.go(48); }, swells = (then, over) => { const s = hand(over).finger(30).go(700); s.list.clientHeight -= 40; s.box(); s.go(48); const open = s.btn(); s.list.clientHeight += 40; s.box(); s.go(48); then(s); s.reply(600, 48, 7); return { open, pin: s.v._pinned, short: s.end() - s.at() }; };
      const rests = (s) => s.finger(-2, 2), swell = [swells(rests), swells((s) => above(s, 40))], swellRed = [swells(rests, drops), swells((s) => above(s, 40), drops)];
      ok('r17962 …the message box grown by 40 px and small again over who left by 30 px: 2 px down by a hand that rests, or a card above that grows, does not bring them back; RED (more than 50 px below takes the mark off): each does', swell.every((x) => x.open && x.pin === false && x.short > 50) && swellRed.every((x) => x.pin === true && x.short === 0), { swell, swellRed });
      // A CARD ABOVE THAT GROWS puts who left further down the list, no nearer to its end: the next 1 px down is counted from there
      const lifted = (over) => { const s = hand(over).finger(30).go(700); above(s, 40); const at = s.at(); s.finger(-1, 1).reply(600, 48, 7); return { pin: s.v._pinned, by: s.at() - at, short: s.end() - s.at() }; };
      const lift = lifted(), liftRed = lifted({ ...was('_handAtEnd', HIGHER, 'else if (!end || st < end.at) this._noteStood(st, room);', 'the highest since, whoever moved them'), ...unmeasured });
      ok('r17962 …a card above that grows by 40 px, then a finger that rolls 1 px down: not back; RED (the highest since, whoever moved them): 41 px of a way back, and taken to the end', lift.pin === false && lift.by === 1 && lift.short > 50 && liftRed.pin === true && liftRed.short === 0, { lift, liftRed });
      // …and who comes down from far off, the finger rolled 1 px back as it lifts, HAS come back: up is told from the highest they stood, not from where they once left
      const lands = (over, back = 1) => { const s = hand(over); s.wheel(-1500); s.list.scrollTop -= 1500; s.go(700); s.on('touchstart', { touches: [{ clientY: 300 }] }); for (const clientY of [200, 200 + back]) s.on('touchmove', { touches: [{ clientY }] }); s.list.scrollTop = s.end() - 30; s.go(16); return { way: s.v._handWay, pin: s.v._pinned }; };
      const landed = lands(), landed5 = lands({}, 5), landedRed = lands(unnoted, 5);
      ok('r17962 …down from 1500 px off to 30 px short, the finger rolled 1 px back, or 5: at the end again; RED (the place not noted as the pin went off): «gone up»', [landed, landed5].every((x) => x.way === -1 && x.pin === true) && landedRed.way === -1 && landedRed.pin === false, { landed, landed5, landedRed });
      // WHAT THE LIST MOVES BY ITSELF BEHIND A HAND THAT RESTS is not theirs (r17987): they pull 45 px up, roll 1 px down as they lift, and a card above gets its 80 px after it;
      // or a notch of 2 px up at the end, then a card above closes (60 px shorter) and one of 30 px comes below
      const behind = (over) => { const s = hand(over).finger(45); s.finger(-1, 1); above(s, 80); s.reply(600, 48, 7); return { pin: s.v._pinned, short: s.end() - s.at() }; };
      const nudged = (over) => { const s = hand(over); s.wheel(-2); s.list.scrollTop -= 2; s.go(16); above(s, -60); s.piece(30).go(HAND_MS + 60); return { pin: s.v._pinned, short: s.end() - s.at() }; };
      const own = [behind(), nudged()], ownRed = [behind(unmeasured), nudged(unmeasured)];
      ok('r17987 …1 px down as the finger lifts, then a card above that grows by 80 px: no way back; 2 px up at the end, then a card above that closes: nobody left; RED (which way the hand went, never how far), each', own[0].pin === false && own[0].short > 44 && own[1].pin === true && own[1].short === 0 && ownRed[0].pin === true && ownRed[0].short === 0 && ownRed[1].pin === false, { own, ownRed });
      // …and what they went themselves is added up as the list's own px are: 3 px, 0.7 s, 3 px; or a finger that trembles, 0.9 px up twice and 0.2 px down, a piece in every third frame
      const anew = (when) => ({ _handGoes(by, px) { if (when(this, by)) this._handUp = this._handDown = 0; ChatView.prototype._handGoes.call(this, by, px); } });
      const halts = (over) => { const s = hand(over); for (let i = 0; i < 10; i++) s.finger(3, 3).go(700); s.piece(40).go(HAND_MS + 60); return { pin: s.v._pinned, at: s.at() - END, short: s.end() - s.at() }; };
      const trembles = (over) => { const s = hand(over); let y = 300; s.on('touchstart', { touches: [{ clientY: y }] }); for (let i = 0; i < 60; i++) { const by = i % 3 === 1 ? -0.2 : 0.9; y += by; s.on('touchmove', { touches: [{ clientY: y }] }); s.list.scrollTop -= by; s.go(16); if (i % 3 === 0) s.piece(1); } s.reply(600, 48, 7); return { pin: s.v._pinned, at: Math.round(s.at() - END), short: s.end() - s.at() }; };
      const halt = halts(), haltRed = halts(anew((v) => T - v._handWayAt > 600)), shake = trembles(), shakeRed = trembles(anew((v, by) => Math.sign(by) !== v._handWay));
      ok('r17987 SLOW STEPS ADD UP: 3 px at a time with 0.7 s between them, and a finger that trembles on its way, have left; RED (counted anew at a stop; at a turn): taken down', halt.pin === false && halt.at === -30 && shake.pin === false && shake.at === -32 && haltRed.pin === true && haltRed.short === 0 && shakeRed.pin === true && shakeRed.short === 0, { halt, haltRed, shake, shakeRed });
      // …while who rests on a trackpad at the end is asked anew: 2 px up behind a reply that wrote the end 0.1 s ago, or 0.7 s after a notch that moved nothing (a card closed under it); then a card above that closes
      const idles = (first, over) => { const s = hand(over); first(s); s.wheel(-2); s.list.scrollTop -= 2; s.go(16); above(s, -60); s.piece(30).go(HAND_MS + 60); return { pin: s.v._pinned, short: s.end() - s.at() }; };
      const under2 = (s) => { for (let i = 0; i < 3; i++) { s.wheel(-2); s.list.scrollTop -= 2; s.go(16); s.piece(7).go(300); } }, shut0 = (s) => { s.wheel(-30); s.list.scrollHeight -= 260; s.list.scrollTop = s.at(); s.go(700); }, never = (name) => ({ [name](st, room) { ChatView.prototype[name].call(this, st, room); this._endIsHere = false; } });
      const idle = [idles(under2), idles(shut0)], idleRed = [idles(under2, { _forceScrollToBottom: Unasked.prototype._forceScrollToBottom }), idles(shut0, { ...never('_noteStood'), ...never('_handAtEnd') })];
      ok('r17987 …2 px at the end, taken back by the reply three times over, or behind a notch that moved nothing, are 2 px; RED (the follow leaves what they went; a stop at the end does): a card above that closes lets them go, each', idle.every((x) => x.pin === true && x.short === 0) && idleRed.every((x) => x.pin === false), { idle, idleRed });
      // …AND THE WAY BACK the same: 0.9 px down twice and 0.2 px up, over and over, is back after 4 px
      const shakes = (over) => { const s = hand(over).finger(30).go(700); let y = 300; s.on('touchstart', { touches: [{ clientY: y }] }); for (let i = 0; i < 15; i++) { const by = i % 3 === 2 ? 0.2 : -0.9; y += by; s.on('touchmove', { touches: [{ clientY: y }] }); s.list.scrollTop -= by; s.go(16); } s.reply(600, 48, 7); return { pin: s.v._pinned, short: s.end() - s.at() }; };
      const shaken = shakes(), shakenRed = shakes(was('_handAtEnd', LATE, LATE.replace('this._handDown > 0', 'this._handWay > 0'), 'the last act alone'));
      ok('r17987 …AND THE WAY BACK: a finger that trembles on its way down is back after 4 px, and followed; RED (the last act alone says «down»): each px back is a new start', shaken.pin === true && shaken.short === 0 && shakenRed.pin === false, { shaken, shakenRed });
      // AN ACT WHOSE WAY IS NOT KNOWN WENT NOWHERE: two fingers rest at the end, the first lifts, the other rolls 2 px up, a card above closes
      const pair = (over) => { const s = hand(over), a = { clientY: 300, identifier: 0 }, b = { clientY: 500, identifier: 1 }; s.on('touchstart', { touches: [a, b] }); s.on('touchmove', { touches: [a, b] }); s.on('touchmove', { touches: [b] }); s.on('touchmove', { touches: [{ ...b, clientY: 502 }] }); s.list.scrollTop -= 2; s.go(16); above(s, -60); s.piece(30).go(HAND_MS + 60); return { pin: s.v._pinned, way: s.v._handWay, short: s.end() - s.at() }; };
      const pair1 = pair(), pairRed = pair({ _handGoes(by, px) { ChatView.prototype._handGoes.call(this, by, px); if (!by) this._handUp = 4; } });
      ok('r17987 …two fingers at rest, one lifts, the other rolls 2 px: nobody left; RED (a way not known counted as up): let go', pair1.way === -1 && pair1.pin === true && pair1.short === 0 && pairRed.pin === false, { pair1, pairRed });
      // A RUN FOLDED FROM ITS BAR AT THE END, the pin on already: 2000 px of cards go, and the view stands at its end anew; then the first px of a notch, a card of 30 px in the same frame
      const folded = (over) => { const s = hand(over); s.list.scrollHeight -= 2000; s.v._landOnHeader({ header: { isConnected: true, offsetTop: s.end() } }); s.go(16); const landed = s.v._pinned === true && s.at() === s.end(); s.wheel(-5); s.list.scrollTop -= 1; s.piece(30); return { landed, pin: s.v._pinned }; };
      const bar2 = folded(), bar2Red = folded(was('_setPinned', 'if (on || turns) {', 'if (turns) {', 'the place noted only where the pin changes'));
      ok('r17987 A RUN FOLDED FROM ITS BAR at the end of a view that is pinned already: the place is where it landed, and 1 px up leaves nothing; RED (noted only where the pin changes): thousands of px up', bar2.landed && bar2.pin === true && bar2Red.landed && bar2Red.pin === false, { bar2, bar2Red });
      // A TOLD SCROLL IS JUDGED BY THE NUMBERS IT WAS TOLD WITH: the list is not measured again
      const told3 = hand().finger(30).go(700); let looks = 0; const theirs = told3.list; Object.defineProperty(told3.v, '_messageList', { configurable: true, get() { looks++; return theirs; } }); told3.v._handGoes(1, 2); told3.v._handAtEnd(theirs.scrollTop + 2, 28); told3.v._handAtEnd(theirs.scrollTop - 900, 930);
      ok('r17987 …who left: a told scroll within the 50 px and one far off are judged without one look at the list', looks === 0 && told3.v._leftEnd === false, { looks });
      // THE TEXT UNDER THE FINGER IS DRAWN ANEW by a piece of the reply: the browser goes on telling its moves to the one that is gone, and the list hears none of them
      const TOLD = "on.addEventListener('touchmove', (m) => { if (!on.isConnected) { this._notePositioning('touch'); pulls(m); } }, opts);", LIFTS = "for (const type of ['touchend', 'touchcancel']) on.addEventListener(type, (m) => { if (m.target === on && !m.targetTouches?.length) held.abort(); }, opts);";
      const torn = (hands) => { const s = hand({}, LISTEN, BAR, PIECE, hands), heard = [], ends = [], p = { isConnected: true, parentElement: null, addEventListener(t, fn, o) { if (t === 'touchmove') heard.push([fn, o.signal]); else if (t === 'touchend') ends.push(fn); } }, move = (y) => { for (const [fn, off] of heard) if (!off.aborted) fn({ target: p, touches: [{ clientY: y }] }); };
        s.v._handWay = 0; s.on('touchstart', { target: p, touches: [{ clientY: 300 }] }); move(305); const early = s.v._handWay; p.isConnected = false;
        for (let y = 303; y <= 345; y += 3) { move(y); s.list.scrollTop -= 3; s.piece(3).go(16); } s.reply(1000, 48, 7); for (const fn of ends) fn({ target: p, touches: [], targetTouches: [] }); return { early, pin: s.v._pinned, at: s.at() - END, short: s.end() - s.at(), off: heard.every(([, off]) => off.aborted), n: heard.length }; };
      const rip = torn(HANDS), ripRed = torn(anchored(HANDS, TOLD, '', 'the text under the finger is not listened to'));
      ok('r17962 A FINGER ON A TEXT THAT THE REPLY DRAWS ANEW, pulled 45 px at 3 px a frame: the pull is heard and they stay; told by the list while that text stands, never twice; its lift ends it; RED (the list alone listens): taken down', rip.early === 0 && rip.n === 1 && rip.off && rip.pin === false && rip.at === -45 && ripRed.n === 0 && ripRed.pin === true && ripRed.short === 0, { rip, ripRed });
      // …and it is let go of with the last finger that went down on it, whatever else is on the screen
      const lifts = (hands, targetTouches, type = 'touchend', link = null) => { const s = hand({}, LISTEN, BAR, PIECE, hands), on = [], p = { isConnected: false, parentElement: null, addEventListener(t, fn, o) { on.push([t, fn, o.signal]); } }; s.on('touchstart', { target: p, touches: [{ clientY: 300 }] }); const own = on.filter(([t]) => t === type); for (const [, fn] of own) fn({ target: link || p, touches: [{ clientY: 9 }], targetTouches }); return on.length > 0 && on.every(([, , off]) => off.aborted); };
      ok('r17987 THE TEXT UNDER THE FINGER is let go of as the last finger on it is up, or its touch is cancelled, a palm on the screen or not; RED (nobody hears it lift; every finger of the screen asked): held; not while another is down on it, nor as one lifts from a link in it; RED (whose lift it is not asked): let go', lifts(HANDS, []) && !lifts(HANDS, [], 'touchend', {}) && lifts(anchored(HANDS, 'm.target === on && ', '', 'any lift told there'), [], 'touchend', {}) && lifts(HANDS, [], 'touchcancel') && !lifts(HANDS, [{ clientY: 9 }]) && !lifts(anchored(HANDS, LIFTS, '', 'nobody hears the finger lift'), []) && !lifts(anchored(HANDS, 'm.targetTouches', 'm.touches', 'every finger of the screen'), []));
      // ↓ AS SOMETHING OF THE PAGE'S OWN PUTS THE END OUT OF SIGHT: the message box grows by 40 px, a line of the page's own of 60 px comes
      const covered = (act, over) => { const s = hand(over).finger(30).go(700), before = s.btn(); act(s); s.go(48); return !before && s.btn() && s.v._pinned === false && s.at() === END - 30; };
      const typed2 = (s) => { s.list.clientHeight -= 40; s.box(); }, says = (s) => s.v._endKeeper.line(() => { s.list.scrollHeight += 60; }), mute = { _scheduleScrollBtnSync() { } };
      ok('r17962 ↓ for who left by 30 px as the message box grows by 40 px, and as a line of the page\'s own comes below; RED (nobody asks), each', covered(typed2) && covered(says) && !covered(typed2, mute) && !covered(says, mute));
      // …and with the pin on all the while: the hand goes down with a reply that outgrows it, then round
      const chased = (over) => { const s = hand(over); s.wheel(30).piece(900); for (let i = 0; i < 10; i++) { s.wheel(30); s.list.scrollTop += 30; s.piece(3).go(16); } const held = s.v._pinned === true && s.at() === END + 300; for (let i = 0; i < 10; i++) { s.wheel(-20); s.list.scrollTop -= 20; s.piece(3).go(16); } s.reply(1000, 48, 7); return { held, pin: s.v._pinned, at: s.at() - END, short: s.end() - s.at() }; };
      const chase = chased(), chaseRed = chased(unlowered);
      ok('r17962 DOWN WITH A REPLY THAT OUTGROWS THE HAND, THEN ROUND: who goes up goes up from the furthest down they stood, and stays; RED (from where the pin was taken): held, and taken to the end', chase.held && chase.pin === false && chase.at === 100 && chaseRed.held && chaseRed.pin === true && chaseRed.short === 0, { chase, chaseRed });
      // A CARD CLOSES under an act up that moved nothing: the browser cuts the scroll, the list stands at its end still, and the next card comes in the same frame
      const closes = (over) => { const s = hand(over); s.wheel(-30); s.list.scrollHeight -= 260; s.list.scrollTop = s.at(); s.piece(0).piece(44).go(HAND_MS + 60); return { pin: s.v._pinned, short: s.end() - s.at(), why: why(s) }; };
      const shut = closes(), shutRed = closes(was('_letsGo', 'if (room < AT_END_PX) this._noteStood(st, room); return false;', 'return false;', 'the end it stands at now is not noted'));
      ok('r17962 A CARD THAT CLOSES (260 px shorter) under a notch that moved nothing, a card of 44 px behind it: the pin holds and the list is at its end; RED (the end that is gone): «pulled up»', shut.pin === true && shut.short === 0 && shut.why === '' && shutRed.pin === false && shutRed.why === 'unpin/pulledUp', { shut, shutRed });
      // THE WAY BACK IS ASKED AS THE WAY UP: 4 px or more below the highest they stood, by an act down no older than 600 ms
      const slowBack = (over) => { const s = hand(over).finger(30).go(700).finger(-20, 2); return s.v._pinned && s.piece(7).go(300).at() === s.end(); };
      const lateBack = (over) => { const s = hand(over).finger(30).go(700); s.wheel(20); s.go(200); s.list.scrollTop += 20; s.go(48); return s.v._pinned && s.piece(7).go(300).at() === s.end(); };
      const rolls = (over) => { const s = hand(over).finger(45).finger(-3, 3).reply(1000, 48, 7); return { pin: s.v._pinned, at: s.at() - END }; };
      const rolled = rolls(), rolledRed = rolls(was('_handAtEnd', BACK, 'down', 'any act down is the way back'));
      ok('r17962 THE WAY BACK at 2 px a frame adds up, and is followed; RED (each step measured from the one before): it never does', slowBack() === true && slowBack(was('_handAtEnd', HIGHER, 'else this._noteStood(st, room);', 'no step adds up')) === false);
      ok('r17962 …a notch down that a busy page tells 200 ms late is one too; RED (150 ms): it is not', lateBack() === true && lateBack(was('_handAtEnd', LATE, 'const down = this._handWay > 0 && this._handOnList();', 'the act is off the list')) === false);
      ok('r17962 …a finger pulled 45 px that rolls 3 px back as it lifts has not come back; RED (any act down): taken to the end', rolled.pin === false && rolled.at === -42 && rolledRed.pin === true, { rolled, rolledRed });
      const begins = (over, grown = 0) => { const s = hand(over).finger(30).go(700); if (grown) above(s, grown); s.wheel(20); s.list.scrollTop += 1; s.go(16); const at1 = s.v._pinned; s.list.scrollTop += 19; s.go(48); return [at1, s.v._pinned]; };
      const begun = begins(), begunRed = begins(was('_handAtEnd', BACK, 'down && this._handDown >= LEAVES_END_PX', 'the hand alone'));
      ok('r17987 …and by the list as well: the first px of a notch down is not back yet, its 20 px are; RED (the hand alone): at the first', begun[0] === false && begun[1] === true && begunRed[0] === true, { begun, begunRed });
      const begun2 = begins({}, 15), begun2Red = begins(was('_handAtEnd', HIGHER, 'else if (!end || st < end.at) this._noteStood(st, room);', 'the highest since, whoever moved them'), 15);
      ok('r17987 …counted from where a card above that grew by 15 px had put them; RED (from the highest since): at the first px', begun2[0] === false && begun2[1] === true && begun2Red[0] === true, { begun2, begun2Red });
      // THE PLACE PAST THE END (a page pulled over its edge, as a phone draws it) is the end itself: easing back from it is no way up
      const tugged = (over) => { const s = hand(over); s.list._st = END + 40; s.go(16); s.on('touchstart', { touches: [{ clientY: 300 }] }); s.on('touchmove', { touches: [{ clientY: 310 }] }); s.list._st = END + 10; s.piece(20).go(HAND_MS + 60); return { pin: s.v._pinned, short: s.end() - s.at() }; };
      const tug = tugged(), tugRed = tugged({ _noteStood(st) { this._stoodAt = { at: st, from: this._windowStart }; } });
      ok('r17962 PULLED 40 px PAST THE END and easing back while the reply grows: still at the end; RED (the place as the browser says it): let go of', tug.pin === true && tug.short === 0 && tugRed.pin === false, { tug, tugRed });
      // WHOSE THE PULL IS, asked as the finger sets out and where it turns
      const drag = (ys, takes, target) => { const s = hand(); let asks = 0; s.v._handWay = 0; s.v._innerTakes = (e) => { asks++; return takes(e, asks); }; s.on('touchstart', { touches: [{ clientY: ys[0] }] }); for (const y of ys.slice(1)) s.on('touchmove', { target, touches: [{ clientY: y }] }); return { asks, way: s.v._handWay }; };
      const listOwn = drag([300, 303, 306, 309, 306, 303, 306], () => false), blockOwn = drag([300, 303, 306, 309], (e, n) => n === 1);
      ok('r17962 A FINGER\'S INNER BOX is asked at its first move and at each turn (3 times in 6 moves), and one it began in keeps the whole pull', listOwn.asks === 3 && listOwn.way === -1 && blockOwn.asks === 1 && blockOwn.way === 0, { listOwn, blockOwn });
      // THE BAR UNDER THE RIGHT BUTTON: it moves nothing, and its release may go to the system's own menu
      const right = (bar) => { const s = hand({}, LISTEN, bar); s.on('pointerdown', { button: 2 }); s.piece(60).go(3 * HAND_MS); return { held: s.v._pointerDownOnScrollbar, short: s.end() - s.at() }; }, mid = hand(); mid.on('pointerdown', { button: 1 });
      const menu = right(), menuRed = right(anchored(BAR, '!(e.button > 1) && ', '', 'the bar under any button'));
      ok('r17962 THE SCROLLBAR PRESSED WITH THE RIGHT BUTTON, its release never told: the reply is followed; the middle one draws the bar in Chrome on Linux and counts; RED (any button): held for good', menu.held === false && menu.short === 0 && mid.v._pointerDownOnScrollbar === true && menuRed.held === true && menuRed.short === 60, { menu, menuRed });
      // PageUp IN THE MESSAGE BOX while the end is owed
      const PAGE = cut('      onPageKey: (dir) => {', ' },\n'), typed = (page) => { const s = hand(); s.list.scrollBy = ({ top }) => { s.list.scrollTop += top; }; const key = new Function(`return ({ ${page} }).onPageKey;`).call(s.v); s.wheel(30).piece(60); key(-1); s.go(48).reply(600, 48, 7); return { pin: s.v._pinned, up: END - s.at() }; };
      const paged = typed(PAGE), pagedRed = typed(anchored(PAGE, 'this._handGoes(dir); ', '', 'a page key of the box says no way'));
      ok('r17962 PageUp IN THE MESSAGE BOX while the end is owed leaves; RED (its way not said): taken back', paged.pin === false && paged.up === 632 && pagedRed.pin === true && pagedRed.up < 0, { paged, pagedRed });
      const hid = hand(); hid.wheel(30).piece(60); hid.v._suspended = true; const hidAt = hid.go(3 * HAND_MS).at(), chain = hid.v._fsbActive === true; hid.v._suspended = false;
      ok('r17962 …an end owed as the view is hidden is not written behind its back', hidAt === END && !chain && hid.piece(7).go(200).at() === hid.end());
      // ↓ FOR WHO LEFT BY A FEW px, wherever cards come below: a text drawn as it streams, a catch-up behind a lost link, a read-only view that grows, a window with no box
      const STREAM = cut('    if (this._pinned) this._scrollToBottom();\n    else if (this._leftEnd || this._scrollBtn?.classList.contains(\'hidden\')) this._scheduleScrollBtnSync();\n', "contains('hidden')) this._scheduleScrollBtnSync();\n");
      const streamed = (piece, act) => { const s = hand({}, LISTEN, BAR, piece).finger(30); act?.(s); const before = s.btn(); s.reply(600, 48, 7); return !before && s.btn(); };
      ok('r17962 ↓ comes as a streamed text grows out of the sight of who left by 30 px; RED (not asked there): it does not', !!STREAM && streamed(STREAM) && !streamed(anchored(STREAM, 'else if (this._leftEnd || this._scrollBtn?.classList.contains(\'hidden\')) this._scheduleScrollBtnSync();', '', 'the streamed text asks no arrow')));
      const found = (s) => s.v._noteUserNav('search'), byMark = (text) => anchored(text, " || this._scrollBtn?.classList.contains('hidden')", '', 'asked by the mark alone');
      ok('r17987 …and for who pressed a search hit that is in sight already (a jump takes the mark down, the list stands): by a text and by an edit; RED (asked by the mark): the rest of the answer below, unsaid', [STREAM, PIECE].every((x) => streamed(x, found) && !streamed(byMark(x), found)));
      const folded2 = (piece) => { const s = hand({}, LISTEN, BAR, piece).finger(30).piece(72).go(48), up = s.btn(); return [up, s.piece(-72).go(48).btn()].join(); };
      ok('r17987 …and goes again as what came below folds: nothing is out of sight; RED (asked while it is hidden only): it stays', [STREAM, PIECE].every((x) => folded2(x) === 'true,false' && folded2(anchored(x, 'this._leftEnd || ', '', 'a shown arrow is asked of nobody')) === 'true,true'));
      const settle = async (s) => { for (let i = 0; i < 40; i++) { await null; s.go(16); } }, doc = globalThis.document;
      const later = async (Of, act) => { const s = hand().finger(30).go(300), before = s.btn(); let told = 0; Object.assign(s.v, { _messages: [{ id: 'last' }], _windowGen: 1, _floorAt: () => 0, _endsBelowFloor: () => false, _noHole() { }, _atEndAgain() { }, _reattachCatchUp: Of.prototype._reattachCatchUp, _startReadOnlyPolling: Of.prototype._startReadOnlyPolling, _onCreateMessage() { told++; s.list.scrollHeight += 120; } }); act(s.v); await settle(s); return { before, told, btn: s.btn(), at: s.at() - END }; };
      const link = (v) => { v._fetchMessages = async (from) => ({ messages: [{ id: 'last' }, { id: 'new', role: 'assistant' }], at: from }); void v._reattachCatchUp(); };
      const review = (v) => { let once = true; Object.assign(v, { _readOnly: true, sessionId: 'view-1', _getSessionIds: () => ({ backend: 'codex' }), _fetchMessagePage: async (from) => { const messages = once ? [{ id: 'new', role: 'assistant' }] : []; once = false; return { messages, at: from }; } }); v._startReadOnlyPolling(); for (const x of timers.splice(0)) x.fn(); };
      try {
        globalThis.document = { hidden: false };
        const roads = [await later(ChatView, link), await later(ChatView, review)], roadsRed = [await later(Unasked, link), await later(Unasked, review)];
        ok('r17962 …the catch-up behind a lost link and a read-only view that grows (120 px each) show it too, the reader where they were; RED (the cards drawn and nothing asked): the rest of the answer below, unsaid', roads.every((x) => !x.before && x.told === 1 && x.btn && x.at === -30) && roadsRed.every((x) => !x.before && x.told === 1 && !x.btn && x.at === -30), { roads, roadsRed });
      } finally { if (doc === undefined) delete globalThis.document; else globalThis.document = doc; }
      const QUIET = Object.fromEntries(['_scheduleRunBar', '_tickCollab', '_askOwedChips', '_showAsks', '_sayShown', '_placeHides', '_pictureHides'].map((k) => [k, () => { }]));
      const away = (grow, more, over) => { const s = hand({ ...QUIET, ...over }).finger(30).go(100); if (grow) s.reply(300, 48, 7); const { scrollHeight: sh, clientHeight: ch } = s.list, st = s.at(), before = s.btn(); s.v.setHidden('minimized', true); Object.assign(s.list, { scrollHeight: 0, clientHeight: 0, _st: 0 }); s.v._syncScrollBtn(); const hiddenBtn = s.btn(); Object.assign(s.list, { scrollHeight: sh + more, clientHeight: ch, _st: st }); s.v.setHidden('minimized', false); s.v._resumeSettleUntil = 0; s.go(48); return { before, hiddenBtn, btn: s.btn(), pin: s.v._pinned }; };
      const grew = away(false, 300), kept2 = away(true, 0), grewRed = away(false, 300, { _scheduleScrollBtnSync() { } }), keptRed = away(true, 0, was('_syncScrollBtn', 'else if (list.clientHeight !== 0) btn', 'else btn', 'a list with no box measured as any other'));
      ok('r17962 …A WINDOW THAT HAD NO BOX: what came below meanwhile shows ↓ as it is shown again, and a ↓ that was there is not lost to a list that measures nothing; RED, each', !grew.before && grew.btn && !grew.pin && kept2.before && kept2.hiddenBtn && kept2.btn && !grewRed.btn && keptRed.hiddenBtn === false, { grew, kept2, grewRed, keptRed });
      // …AND ONCE MORE AS A SHOW HAS SETTLED: in its first frame the cards below have not been measured yet, and nothing tells of their height
      const shows = (over, act, left = true) => { const s = hand({ ...QUIET, ...over }); if (left) s.finger(30); s.go(100); s.v.setHidden('minimized', true); s.go(48); s.v.setHidden('minimized', false); s.go(100); act?.(s); const first = s.btn(); s.list.scrollHeight += 300; s.go(600); const mid = s.btn(); s.go(700); return { first, mid, last: s.btn(), pin: s.v._pinned }; };
      const shown = shows(), shownRed = shows({ _applySuspend: Unasked.prototype._applySuspend });
      ok('r17987 …AND AS THE SHOW HAS SETTLED: 300 px of cards below, measured after its first frame and told by nobody, show ↓ then; RED (the first frame alone): it does not come', !shown.first && !shown.mid && shown.last && shown.pin === false && !shownRed.last, { shown, shownRed });
      const notch = (s) => s.wheel(-1, { target: inner }), pulls30 = (s) => s.finger(30), one = { _clearResumeRetail() { ChatView.prototype._clearResumeRetail.call(this); timers = []; } }, touched = shows({}, notch), leaves = shows({}, pulls30, false), touchedRed = shows(one, notch), leavesRed = shows(one, pulls30, false);
      ok('r17987 …whatever they did meanwhile: a notch for a card\'s own block, or left by 30 px since a show that stood at its end; RED (one clock with the series an act ends): it does not come', [touched, leaves].every((x) => !x.first && x.last && x.pin === false) && [touchedRed, leavesRed].every((x) => !x.last), { touched, leaves, touchedRed, leavesRed });
    } finally { globalThis.setTimeout = realLater; globalThis.clearTimeout = realNever; globalThis.getComputedStyle = realStyle; }
    // A SESSION'S END: the page's own lines go and come as ONE change; every other word of the hub is no change of them
    const seen = []; let inside = 0, lines = 0, reg = null;
    const view = { _handler: (m) => seen.push(`${m.type}:${m.sessionId}:${inside}`), _endKeeper: { line(f) { lines++; inside = 1; try { return f(); } finally { inside = 0; } } }, ws: { onGlobal(f) { reg = f; } } };
    run(ENDS, ['sessionId'], 's1').call(view);
    for (const m of [{ type: 'exited', sessionId: 's1' }, { type: 'exited', sessionId: 's2' }, { type: 'state', sessionId: 's1' }]) reg(m);
    view._endKeeper = null; reg({ type: 'exited', sessionId: 's1' });
    ok('B-7b3d this session\'s end is ONE change of the page\'s own lines; another\'s end and any other word are handed on as they come; a view let go of still hears its end', lines === 1 && seen.join(' ') === 'exited:s1:1 exited:s2:0 state:s1:0 exited:s1:0', { lines, seen });
  } finally { globalThis.requestAnimationFrame = realRaf; Date.now = realNow; }
}

// ── DOM-free UNIT: the decision table itself. The method reads only `this`
// fields and `window`, so the SHIPPED source is lifted out and exercised
// directly — no jsdom, no bundle, and a rewrite that changes the ORDER of the
// reasons (which is the diagnostic value of the trace) fails here.
{
  const start = cv.indexOf('  _autoPagingBlocked() {');
  const end = cv.indexOf('\n  }\n', start);
  ok('the _autoPagingBlocked source is extractable for the unit below', start > 0 && end > start);
  if (start > 0 && end > start) {
    const body = cv.slice(cv.indexOf('{', start) + 1, end);
    const win = {};
    const decide = new Function('window', `return function () {${body}\n}`)(win);
    const NOW = Date.now();
    const clear = () => ({ _pinned: false, _lastStructuralAt: NOW - 9e5, _lastUserScrollAt: NOW - 100, _resumeSettleUntil: 0 });
    const call = (over) => { win.__vsInputResizeAt = 0; win.__vsViewportResizeAt = 0; return decide.call({ ...clear(), ...over }); };
    ok('unit: a clean, recently-scrolled, unpinned view may page', call({}) === null);
    ok('unit: disposed blocks', call({ _disposed: true }) === 'disposed');
    ok('unit: a desktop-HIDDEN view blocks (geometry is meaningless)', call({ _suspended: true }) === 'suspended');
    ok('unit: a just-RESUMED view blocks for the settle window', call({ _resumeSettleUntil: NOW + 500 }) === 'resume-settle');
    ok('unit: a PINNED view blocks — it is at the live tail by definition (THE inc-mtq5bpjt-0o0n case)', call({ _pinned: true }) === 'pinned');
    ok('unit: our own recent structural mutation blocks (it is still moving scrollTop)', call({ _lastStructuralAt: NOW - 200 }) === 'settling');
    ok('unit: no recent user input blocks — displacement is not intent', call({ _lastUserScrollAt: NOW - 5000 }) === 'no-input');
    ok('unit: …and a view that NEVER saw user input blocks too (undefined, not just stale)', call({ _lastUserScrollAt: undefined }) === 'no-input');
    ok('unit: input-box / viewport resize blocks (the 2.338/2.339 displacement doors)',
      verdictOf((() => { win.__vsInputResizeAt = NOW - 50; win.__vsViewportResizeAt = 0; return decide.call(clear()) === 'input-resize'; })()));
    ok('unit: suspend outranks pin outranks no-input (reason ORDER is the diagnostic)',
      call({ _suspended: true, _pinned: true, _lastUserScrollAt: 0 }) === 'suspended'
      && call({ _pinned: true, _lastUserScrollAt: 0 }) === 'pinned');
  }
}

// ── FUNCTIONAL: the resume RE-TAIL and its pin SNAPSHOT. The settle expires
// and the pinned re-tail runs a beat later; an input-LESS displacement landing
// in that gap reached the scroll handler, unpinned the window, and the re-tail
// — which asserted off the LIVE flag — then refused, stranding the window in
// history for good (repro: scrollTop=0 injected at resume+1210ms). setSuspended
// is DOM-free enough to run right here, so the two behaviours are pinned by
// EXECUTION, not by regex: a transitional unpin still returns to the tail, and
// a real reader who scrolled away is left exactly where they are.
if (typeof globalThis.requestAnimationFrame !== 'function') globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
{
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const mkView = (over = {}) => Object.assign(Object.create(ChatView.prototype), {
    _suspended: false, _disposed: false, _pinned: true, _teleported: false,
    _windowEnd: 100, _total: 100, _newMsgCount: 3,
    _scrollBtn: { classList: { add() {}, remove() {} } },
    _updateRunBar() {}, _scheduleRunBar() {},
    jumpToBottom() { this._jumps = (this._jumps || 0) + 1; this._pinned = true; },
    _scrollToBottom() { this._scrolls = (this._scrolls || 0) + 1; },
    ...over,
  });
  const retails = (v) => (v._scrolls || 0) + (v._jumps || 0);
  const resumeThen = async (mutate, over) => {
    const v = mkView(over);
    v.setSuspended(true);                            // desktop hidden
    v.setSuspended(false);                           // …and shown again
    await nap(60);                                   // the immediate rAF re-tail
    const baseline = retails(v);
    mutate?.(v);
    await nap(1500);                                 // past RESUME_SETTLE_MS + the slack
    return { v, retailed: retails(v) > baseline };
  };
  // THE DOOR LIST IS THE SOURCE'S (lane needs-card-tail r8 — the door census, test-conversation-needs ⑩g, was a fixed list,
  // and the Retry on «Couldn't jump there» was a door it never named): every call of a jump entry point in src/lib is named
  // here — a door of that census, or a road inside one; a call nobody named is red BY ITS FILE until it is (a new door: its
  // census row first). It reads all of src/lib, so it runs inside the legs' sleep below.
  const doorList = (async () => {
    await nap(5);
    const ENTRY = /\.(_seekTeleport|jumpToIndex|_jumpToIndex|_jumpToTime|jumpToBottom|_jumpToFileTime|jumpToFileMatch|_jumpToFileMatch|_jumpToSearchResult|jumpToPendingAsk|_landOnHeader|land|landOnItem|jumpToNewest|openCard|_jumpByShare)\??\.?\(/g;
    const NAMED = {
      'chat-view.js': { jumpToPendingAsk: [3, 'the waiting chip; the stream label\'s «waiting»; the same press made again by the Retry of its page that failed'], land: [1, 'landOnItem — every For-you door'],
        jumpToIndex: [4, 'the minimap; the search\'s paged-in hit; its Retry; jumpToPendingAsk\'s paged-in ask'], _jumpToFileTime: [3, 'the minimap (a time); a row of the map of another file, whose number names nothing in this one; the minimap\'s place that the hub\'s list let go of (E8 cut (ii)): its turn\'s own time'], _jumpByShare: [1, 'the minimap, at such a place no turn is known for'],
        jumpToBottom: [6, '↓ on a slab; ↓ paged out; a send paged out; the resume re-tail (nobody\'s press: user false); its Retry; the end of a read-only conversation that was not drawn whole (_fillHole, nobody\'s press: user false)'], jumpToFileMatch: [2, 'the search\'s full-file road; a waiting question\'s own line, where the list let go of its card: inside jumpToPendingAsk'], _landOnHeader: [2, 'the run bar: its click, its top'] },
      'chat-view-seek.js': { _seekTeleport: [3, 'jumpToFileMatch\'s road; the «Couldn\'t jump there» Retry of a bare jump; _jumpToFileTime\'s road'], _jumpToFileTime: [2, 'the same press made again by its own Retry (主开发 r15270 (7)): stamped by its first line; and once by itself, where the page crossed it (主开发 r17893): inside the minimap\'s door'], jumpToFileMatch: [1, 'a search hit\'s press made again by the «Couldn\'t jump there» Retry (r15270 (7)): stamped by the Retry'], jumpToIndex: [1, '_jumpToFileTime\'s road for a turn whose row has no line yet (主开发 r15242 (b)): inside the minimap\'s door'] },
      'chat-floor.js': { _seekTeleport: [3, '_jumpByShare\'s road: inside the minimap\'s door; nobody\'s press: the next step down from a window that lies before the hub\'s list (E8 cut (ii), _stepDown), asked by the reader\'s own line, and laid once it is home'], jumpToBottom: [1, 'the same step, of a window that follows the end (nobody\'s press: user false)'], _jumpByShare: [1, 'the same press made again by its own Retry'], jumpToIndex: [1, 'that press where no floor stands any more'] },
      'chat-search.js': { _jumpToSearchResult: [5, 'its landing (E5: the first page\'s newest hit, or the seek\'s wanted hit on whichever page it comes); ↑ / ↓ between hits; a stale press\'s jump back makes the newest landing again (主开发 r9914 (ii), a road inside the search\'s door); a hit whose place the list let go of, by its line (E8 cut (ii)); the same press made again by the Retry of its page that failed'], _jumpToFileMatch: [1, 'its road by line (E5: a hit past the window the hub holds)'], _jumpToIndex: [2, 'its paged-in road; that page once more by its Retry, where another list of hits stands'] },
      'chat-minimap.js': { _jumpToIndex: [2, 'its press and its drag (one jump), its outline\'s row — the minimap\'s index wiring'], _jumpToTime: [2, 'its press and its drag (one jump), its outline\'s row — the minimap\'s time wiring'] },
      'chat-said.js': { jumpToIndex: [1, 'the talk\'s press on what was done for an answer (row B-5418): the turn\'s own place, stamped by jumpToIndex\'s first line'], jumpToFileMatch: [1, 'the same press, of a turn that was read from the file: its line'], _jumpToFileTime: [1, 'the same press, where the list let go of the turn: its time'] },
      'chat-needs-card.js': { openCard: [1, 'a card\'s click / keys'], land: [5, 'the attention dock\'s landings — its meta / question keys (lane needs-card-tail r10; the chip\'s jumpToNewest and onJumpToNeed are gone) and its worded door «Show it in the conversation» (.cad-jump — lane ui-phone-and-fit pick 0: the question\'s press opens the item in place); the landing made again by the Retry of its page that failed (the one round its line, the one at its place in the list: r17108), and once by itself over a conversation drawn anew under it (r16806)'], jumpToBottom: [2, 'the landing\'s tail road; its put-back'], jumpToIndex: [2, 'the landing\'s index road; its put-back'], jumpToFileMatch: [2, 'the landing\'s road by the file\'s line (主开发 r16806): stamped as it starts; its put-back where the list let go of what was read (E8 cut (ii))'] },
      'chat-picture.js': { _seekTeleport: [2, 'nobody\'s press: the page around the card a reader stands on, asked for by its line while the old cards stay (row B-54e3, 2a prime); the same page laid once it is home'], jumpToIndex: [1, 'nobody\'s press: that page asked for by its place, laid once it is home'] },
      'user-todos-actions.js': { landOnItem: [1, 'every For-you door'], jumpToPendingAsk: [1, 'a For-you ask that waits'] },
    };
    const unnamed = [], LIB = path.join(REPO, 'src/lib');
    for (const f of fs.readdirSync(LIB).filter((x) => x.endsWith('.js'))) {
      const text = fs.readFileSync(path.join(LIB, f), 'utf8'), n = {}, want = NAMED[f] || {};
      for (const m of text.matchAll(ENTRY)) {   // a call on a comment line, or behind a ` // `, is no call
        const line = text.slice(text.lastIndexOf('\n', m.index) + 1, m.index);
        if (!/^\s*(\/\/|\*|\/\*)/.test(line) && !/\s\/\/\s/.test(line)) n[m[1]] = (n[m[1]] || 0) + 1;
      }
      for (const k of new Set([...Object.keys(n), ...Object.keys(want)])) if ((n[k] || 0) !== (want[k] ? want[k][0] : 0)) unnamed.push(`${f} .${k}(): ${n[k] || 0} call(s), the census names ${want[k] ? want[k][0] + ' — ' + want[k][1] : 'none'}`);
    }
    return unnamed;
  })();
  // ── ROUND 8 (lane needs-card-tail, the r7 delta verdict's MAJOR): A PRESS THAT KEEPS THE TAIL NEVER ENDS THE RESUME
  // REPAIR. r7 stamped a send at the live tail through the whole _noteUserNav, which ends the settle, drops the pin snapshot
  // and the re-tail series and makes the resume's own _positionedSince true: a send within 2.8 s of the window being shown
  // again let the resume's input-less displacement unpin it (`scrolledAway`, 3637 px up in history — in-process and in real
  // headless Chrome). THE REAL scroll listener (cut out of the constructor), the REAL onSend and ↓ bodies, the REAL
  // setSuspended on the REAL prototype; the displacement is test-desktop-resume-paging's own (scrollTop 0 at a scrollHeight
  // the re-measure shrank). Started here, read at the end of this block — its clock runs beside the legs below.
  const r8Legs = (async () => {
    const grab = (re) => { const m = re.exec(cv); try { return m ? new Function(`return (function () ${m[1]});`)() : null; } catch { return null; } };
    const onSend = grab(/\n {6}onSend: \(\) => (\{[\s\S]*?\n {6}\}),\n {6}onInterrupt:/), downBtn = grab(/this\._scrollBtn\.onclick = \(\) => (\{[\s\S]*?\n {4}\});/);
    const a = cv.indexOf("    let scrollTick = false;\n    this._messageList.addEventListener('scroll', () => {"), b = a < 0 ? -1 : cv.indexOf('    }, { passive: true });', a);
    let listen = null; try { listen = a < 0 || b < 0 ? null : new Function('window', `return (function () {${cv.slice(a, b + '    }, { passive: true });'.length)}\n});`)({}); } catch { } // (its input-resize guard reads a page global)
    if (!onSend || !downBtn || !listen) return { missing: { onSend: !!onSend, downBtn: !!downBtn, listen: !!listen } };
    // r9: THE LEG'S CLOCK IS THE PRODUCT'S — the settle, the two re-tail rungs and the displacement horizon read from
    // chat-view.js (r8's «send at +1900, displaced at +2000» sat ON the second rung: when the rung's _scrollToBottom ran
    // between the displacement and the rAF-coalesced decision, the handler traced nothing and the leg went red with the
    // pin HELD — 2 of 8 under load). Every displacement stands in a gap's middle, ≥ 300 ms from each rung
    const K = (() => { try { return new Function(`${(cv.match(/^const RESUME_[A-Z_]+ = [^\n]+;$/gm) || []).join('\n')}\nreturn { settle: RESUME_SETTLE_MS, rungs: RESUME_RETAIL_AT_MS, horizon: RESUME_DISPLACEMENT_MS };`)(); } catch { return null; } })();
    const { NeedsCards } = await import(path.join(REPO, 'src/lib/chat-needs-card.js'));   // (chat-view.js's own import: cached)
    if (!K || !Array.isArray(K.rungs) || K.rungs.length !== 2 || !(K.rungs[0] < K.rungs[1] && K.rungs[1] < K.horizon) || typeof NeedsCards !== 'function') return { missing: { constants: K, NeedsCards: typeof NeedsCards } };
    const [r1, r2] = K.rungs, gap = (lo, hi, f) => Math.round(lo + (hi - lo) * f);
    const view = (pinned) => {
      const list = { _st: 4618, scrollHeight: 5320, clientHeight: 702, childElementCount: 156, clientTop: 0, _l: {},
        get scrollTop() { return this._st; }, set scrollTop(x) { this._st = Math.max(0, Math.min(x, this.scrollHeight - this.clientHeight)); },
        addEventListener(t, fn) { this._l[t] = fn; }, fire(t) { this._l[t]?.(); },
        // (r9: what a needs card's open reads — one folded card at the very bottom of the live tail: the open moves nothing)
        getBoundingClientRect() { return { top: 0, bottom: 702, left: 0, right: 800, width: 800, height: 702 }; },
        querySelectorAll(sel) { return /cn-card/.test(sel) ? [card] : []; }, querySelector() { return null; },
        get lastElementChild() { return { getBoundingClientRect: () => ({ top: 600, bottom: 702 }) }; } };
      const card = { dataset: { item: 'ask-1' }, classList: { contains: () => false, add() {}, remove() {} },
        getBoundingClientRect() { return { top: 600, bottom: 700, left: 0, right: 800, width: 800, height: 100 }; }, querySelector() { return null; }, querySelectorAll() { return []; } };
      const traces = [];
      const v = Object.assign(Object.create(ChatView.prototype), {
        _messageList: list, _suspended: false, _disposed: false, _pinned: pinned, _teleported: false,
        _windowStart: 4873, _windowEnd: 5029, _total: 5029, _newMsgCount: 0, _canPaginate: true, _loading: false,
        _scrollBtn: { classList: { add() {}, remove() {} } }, _chatMinimap: { setViewport() {} },
        _updateRunBar() {}, _scheduleRunBar() {}, _tickCollab() {}, _scheduleAxSync() {}, _updatePosIndicator() {}, _traceExpect() {},
        _trace(k, d) { traces.push(k + (d?.why ? '/' + d.why : d?.via ? ':' + d.via : '')); },
        _scrollToBottom() { list.scrollTop = list.scrollHeight; },
        jumpToBottom() { traces.push('jumpToBottom'); this._pinned = true; this._scrollToBottom(); },
        _maybeSeekEarlier() { traces.push('SEEK-EARLIER'); }, _extendTop() { traces.push('EXTEND-TOP'); }, _hasEarlier() { return true; },
      });
      if (!pinned) list.scrollTop = 3000;   // a reader up in the live window: the ↓ shows
      listen.call(v);
      const nc = Object.assign(Object.create(NeedsCards.prototype), { view: v, app: {}, render() {} });
      return { v, list, traces, nc };
    };
    /** the REAL door, pressed: the send, the ↓, a needs card opened (the REAL openCard), the run bar landing at the live tail */
    const PRESS = {
      send: (v) => onSend.call(v), down: (v) => downBtn.call(v),
      open: (v, list, nc) => { const g = globalThis.getComputedStyle; globalThis.getComputedStyle = () => ({ paddingBottom: '0', direction: 'ltr' }); try { nc.openCard('ask-1'); } finally { if (g === undefined) delete globalThis.getComputedStyle; else globalThis.getComputedStyle = g; } },
      bar: (v, list) => v._landOnHeader({ header: { isConnected: true, offsetTop: list.scrollHeight - list.clientHeight } }),
    };
    /** hidden, shown, `press` at `pressAt` ms after the resume (`unpinAt`: the re-measure took the live flag first — the one
     *  the re-tail never trusts), the re-measure's displacement at `at`; THE STATE read 50 ms after it (the decision's frame
     *  has run; the next rung is ≥ 300 ms away) and 0.4 s after it */
    const leg = async ({ press = null, pressAt = Math.round(K.settle / 4), at = gap(r1, r2, 0.5), pinned = true, unpinAt = null, inside = false, afterMute = false }) => {
      const { v, list, traces, nc } = view(pinned);
      v.setSuspended(true); v.setSuspended(false);
      const t0 = v._resumeAt, wait = (ms) => nap(Math.max(0, ms - (Date.now() - t0)));
      const state = () => ({ pinned: v._pinned, fromBottom: list.scrollHeight - list.scrollTop - list.clientHeight });
      if (unpinAt != null) { await wait(unpinAt); v._pinned = false; }
      let afterPress = null;
      if (press) {
        await wait(pressAt); PRESS[press](v, list, nc);
        afterPress = { pinnedAtSuspend: v._pinnedAtSuspend, series: (v._resumeRetailTimers || []).length, settle: (v._resumeSettleUntil || 0) > Date.now(),
          positioned: v._positionedSince(t0), stamped: v._navigatedSince(t0) };
      }
      // r7545 (2) — THE DISPLACEMENT AT A FACT, NOT ONLY A CLOCK (the .429 proof's fast 2/2 on Node 24, first try: eleven scenes on one
      // loop at load 3.3 to 5.4 — the press's timer and the displacement's came due together and ran back to back, the displacement
      // landing INSIDE the ↓'s own chain of frames (_forceScrollToBottom), whose next frame wrote the bottom again). Each scene's
      // displacement now waits for the press's chain to have ENDED (the view's own fact: _fsbActive false), then its time; `inside`
      // places it in the chain on purpose (the other order, judged by itself: the press wins). Every read is timed from the displacement
      let chainLive = null, muteEnded = null;
      if (inside) chainLive = !!v._fsbActive;
      else { await wait(at); const tEnd = Date.now() + 2000; while (v._fsbActive && Date.now() < tEnd) await nap(5); }
      // 主开发 r8922 (the 434 and 435 proofs' first tries, loads 3.2 to 6): a displacement a scene judges as A READER's must come after
      // the page's OWN mute — the ↓'s chain keeps `_programmaticScroll` one frame past its last write (B-9702) and the run bar's landing
      // 400 ms (_landOnHeader) — else, with the press late on a loaded loop, the displacement lands inside it and is read as the page's
      // own scroll (no unpin): the fact waited for, bounded, then the displacement
      if (afterMute && !inside) { const tM = Date.now() + 2000; while (v._programmaticScroll && Date.now() < tM) await nap(5); muteEnded = !v._programmaticScroll; }
      const tD = Date.now(); list.scrollHeight = 4339; list.scrollTop = 0; list.fire('scroll');
      await nap(Math.max(0, tD + 50 - Date.now())); const mid = state();
      await nap(Math.max(0, tD + 400 - Date.now()));
      return { press, pressAt, at, inside, chainLive, chainEnded: !v._fsbActive, muteEnded, wasPinned: pinned, afterPress, mid, ...state(), traces: [...new Set(traces)] };
    };
    return Promise.all([
      leg({}),                                                                  // the control: no press
      leg({ press: 'send' }), leg({ press: 'send', at: gap(r2, K.horizon, 0.5) }), // a send 0.3 s after: displaced between the rungs, and after the last
      leg({ press: 'send', pressAt: gap(r1, r2, 0.2), at: gap(r1, r2, 0.5) }),  // a send past the settle window, displaced between the rungs
      leg({ press: 'send', pressAt: gap(r2, K.horizon, 0.2), at: gap(r2, K.horizon, 0.5) }), // …and past the last rung, inside the horizon
      leg({ press: 'send', pressAt: r2 - 100, at: r2 }),                        // ON the second rung, by name (r8's leg): either order holds
      leg({ press: 'down', pressAt: Math.round(K.settle / 4) + 50, unpinAt: Math.round(K.settle / 4) }), // the ↓ on a window the re-measure unpinned
      leg({ press: 'down', at: Math.round(K.settle / 4) + 150, pinned: false, afterMute: true }), // the ↓ in a window that had no repair (r8922: after the page's own mute)
      leg({ press: 'down', pinned: false, inside: true }),                    // r7545 (2): …the displacement INSIDE the ↓'s own chain (the other order)
      leg({ press: 'open' }), leg({ press: 'bar' }),                            // r9: a needs card opened, a run-bar landing — at the live tail
      leg({ press: 'bar', at: Math.round(K.settle / 4) + 600, pinned: false, afterMute: true }), // r10: the run bar in a window that had no repair (the ↓'s downB) — displaced past the landing's 400 ms mute, inside the settle window
    ]).then((legs) => Object.assign(legs, { K }));
  })();
  const snap = mkView(); snap.setSuspended(true);
  ok('setSuspended(true) SNAPSHOTS the pin — the last honest reading before the geometry starts lying', snap._pinnedAtSuspend === true);
  const snapOff = mkView({ _pinned: false }); snapOff.setSuspended(true);
  ok('…and an unpinned window snapshots FALSE (a reader in history is not dragged anywhere)', snapOff._pinnedAtSuspend === false);
  // THE FOUR TIMED GROUPS RUN SIDE BY SIDE (主开发 r16875 (S6): one after the other they were seven of the suite's ten seconds); each scene has its
  // own view, and nothing it reads is another's
  const firstGroup = Promise.all([
    resumeThen((v) => { v._pinned = false; }),                        // input-LESS transitional unpin (THE hole)
    resumeThen((v) => { v._pinned = false; v._endResumeSettle(); }),  // a real reader scrolled away
    resumeThen(null, { _pinned: false }),                             // was never pinned to begin with
  ]), navGroup = navScenes(), clickGroup = clickScenes(), lateGroup = lateScene();
  const [gap, reader, never] = await firstGroup;
  ok('a transitional (input-LESS) unpin during the resume still ends at the LIVE tail — the re-tail asserts off the snapshot', gateOf(gap.retailed) && gap.v._pinned === true);
  ok('…and a REAL reader who scrolled away during the settle is left alone (input drops the snapshot)', !reader.retailed && reader.v._pinned === false);
  ok('a window that was NOT pinned when it was hidden is never dragged to the tail', !never.retailed && retails(never.v) === 0);

  // ROUND 2 (a): a reader who NAVIGATED (minimap / search reveal / run bar /
  // jumpToIndex) during the settle is left where they landed. The four
  // message-list listeners were the only thing that ended the settle, so this
  // reader used to be yanked to the live tail by the 1240ms re-tail.
  function navScenes() { return Promise.all([
    resumeThen((v) => { v._pinned = false; v._noteUserNav('minimap'); }),
    resumeThen((v) => { v._pinned = false; v._lastJumpAt = Date.now(); }),         // a jump LANDING (_scrollElStable) with no other stamp
    resumeThen((v) => { v._pinned = false; v._search = { _lastRevealAt: Date.now() }; }), // a search reveal
  ]); }
  const navs = await navGroup;
  ok('a reader who navigates during the settle (minimap/run-bar/jumpToIndex → _noteUserNav) is NEVER yanked back to the tail',
    !navs[0].retailed && navs[0].v._pinned === false);
  ok('…and a bare jump LANDING counts as navigation too (the seek idiom generalised: _lastJumpAt)',
    !navs[1].retailed && navs[1].v._pinned === false);
  ok('…as does a search reveal (it scrolls the list from outside the list\'s own listeners)',
    !navs[2].retailed && navs[2].v._pinned === false);

  // ROUND 3: a CLICK during the settle must NOT disarm the repair, while a
  // real positioning act still owns the position. This is the verifier's
  // MAJOR in unit form — the pre-fix listener ran _endResumeSettle() for both.
  function clickScenes() { return Promise.all([
    resumeThen((v) => { v._noteUserInput(); v._pinned = false; }),      // click, then the resume's own displacement
    resumeThen((v) => { v._notePositioning('wheel'); v._pinned = false; }), // a reader who actually moved the view
  ]); }
  const [clicked, positioned] = await clickGroup;
  ok('a CLICK during the settle leaves the repair armed — the input-LESS displacement behind it is still repaired (round-3 MAJOR)',
    gateOf(clicked.retailed) && clicked.v._pinned === true);
  ok('…while a real POSITIONING act during the settle still hands the position to the reader (nothing yanks them back)',
    !positioned.retailed && positioned.v._pinned === false);
  ok('…and the click did end the settle WINDOW (a reader who touched the view is never left with a frozen one)',
    clicked.v._resumeSettleUntil === 0);

  // ROUND 2 (b): the re-assert SERIES — the transitional unpin is repaired at
  // every rung while the snapshot holds, not once at a cliff edge.
  async function lateScene() {
    const v = mkView();
    v.setSuspended(true); v.setSuspended(false);
    await nap(1400);                       // past the settle AND the first re-tail
    const baseline = retails(v);
    v._pinned = false;                     // input-LESS displacement, the 1400ms repro
    await nap(900);                        // the 2000ms rung
    return { v, repaired: retails(v) > baseline };
  }
  const late = await lateGroup;
  ok('an input-LESS unpin AFTER the settle expires is still repaired by the bounded series (the +1400ms strand, 3/3 sessions)',
    gateOf(late.repaired) && late.v._pinned === true);

  // ROUND 2 (c): the UNPIN gate itself — positive evidence, DOM-free, run
  // against the SHIPPED predicate.
  const disp = (over) => ChatView.prototype._resumeDisplacement.call(Object.assign(
    Object.create(ChatView.prototype),
    { _resumeAt: Date.now() - 1400, _pinnedAtSuspend: true, _lastUserScrollAt: Date.now() - 9e5, _lastPositionAt: 0, _lastNavAt: 0, _lastJumpAt: 0 },
    over));
  ok('unit: an input-less unpin 1.4s after a resume, off a pinned snapshot, is DISPLACEMENT', disp({}) === true);
  ok('unit: …but a reader who MOVED the view since the resume is INTENT', disp({ _lastPositionAt: Date.now() }) === false);
  ok('unit: …and a bare CLICK since the resume is NOT (round-3 MAJOR: it stamps input, it positions nothing)',
    disp({ _lastUserScrollAt: Date.now() }) === true);
  ok('unit: …and so is a reader who navigated since the resume', disp({ _lastNavAt: Date.now() }) === false);
  ok('unit: a window that was reading history when it was hidden is never re-pinned', disp({ _pinnedAtSuspend: false }) === false);
  ok('unit: past the horizon the gate is off — a normal unpin must always be possible', disp({ _resumeAt: Date.now() - 4000 }) === false);
  ok('unit: a view that never resumed is unaffected (the gate is scoped to the resume)', disp({ _resumeAt: 0 }) === false);

  // ROUND 3 (b) / ROUND 4: the scrollbar-drag predicate — the only way a drag
  // can be told from a click, and the reason a click can stay non-positioning.
  // Round 4 re-keyed it from WHEN (a 400ms window after any pointerdown, which
  // the resume's own displacement walked straight through) to WHERE the press
  // landed, held for the whole press.
  const drag = (over, st) => ChatView.prototype._pointerDragScroll.call(Object.assign(
    Object.create(ChatView.prototype),
    { _pointerDownOnScrollbar: true, _pointerDownScrollTop: 900 }, over), st);
  ok('unit: a scroll while a GUTTER press is held, that MOVED the view, is a drag', drag({}, 400) === true);
  ok('unit: …in either direction', drag({}, 1400) === true);
  ok('unit: …and however LATE it comes — the press is held, so it is still the reader dragging (round-4 MAJOR ②: the 400ms window dropped this reader and the re-tail yanked them back)',
    drag({}, 1400) === true && drag({}, 400) === true);
  ok('unit: a gutter press with no displacement positions nothing', drag({}, 901) === false);
  ok('unit: a press in the CONTENT area is never a drag, however large the displacement that follows (round-4 MAJOR ①: the resume\'s own re-measure behind a click)',
    drag({ _pointerDownOnScrollbar: false }, 0) === false);
  ok('unit: …and with no press at all it is never a drag', drag({ _pointerDownOnScrollbar: undefined }, 0) === false);

  // THE TRACK OFF THE THUMB: a list 600 px high over 3000, so a thumb of 120 px; `y` = px below the list's top
  const pages = (y, over = {}, e = {}) => ChatView.prototype._pressPages.call(Object.assign(Object.create(ChatView.prototype), { _messageList: {
    offsetHeight: 600, clientHeight: 600, scrollHeight: 3000, scrollTop: 2400, clientTop: 0, getBoundingClientRect: () => ({ top: 50, height: 600 }), ...over } }), { button: 0, clientY: 50 + y, ...e });
  ok('unit: a press on the track above the thumb pages the list, one below it too', pages(30) === true && pages(300) === true && pages(560, { scrollTop: 0 }) === true);
  ok('unit: …a press on the thumb moves nothing, at the end, at the beginning and between', pages(590) === false && pages(500) === false && pages(20, { scrollTop: 0 }) === false && pages(300, { scrollTop: 1200 }) === false);
  ok('unit: …nor is one within 16 px of the thumb, whose edge is reckoned here', pages(465) === false && pages(463) === true && pages(135, { scrollTop: 0 }) === false && pages(137, { scrollTop: 0 }) === true && pages(-1) === false);
  ok('unit: …a long list has a thumb of 40 px at least', pages(545, { scrollHeight: 90000, scrollTop: 89400 }) === false && pages(543, { scrollHeight: 90000, scrollTop: 89400 }) === true);
  ok('unit: …no other button, no list that fits its box, no press on the bar along the bottom', pages(30, {}, { button: 2 }) === false && pages(30, { scrollHeight: 600, scrollTop: 0 }) === false && pages(607, { offsetHeight: 615, scrollTop: 0, getBoundingClientRect: () => ({ top: 50, height: 615 }) }) === false);
  ok('unit: …measured in the list\'s own px where the page is drawn larger, and inside its border', pages(932, { getBoundingClientRect: () => ({ top: 50, height: 1200 }) }) === false && pages(924, { getBoundingClientRect: () => ({ top: 50, height: 1200 }) }) === true && pages(473, { clientTop: 10, offsetHeight: 620, getBoundingClientRect: () => ({ top: 50, height: 620 }) }) === true && pages(475, { clientTop: 10, offsetHeight: 620, getBoundingClientRect: () => ({ top: 50, height: 620 }) }) === false);

  // A FOCUS THAT MOVED THE LIST, asked when the browser has scrolled: `from` = the list's place as its last scroll was told, `to` = its place now (600 px in
  // sight of 3000, the live tail at 2400), `at`, `tall` = the focused element in the list, `zoom` = the page drawn larger. An act = 'focus', a stamp of the tail's = 'tail …'
  const focus = (from, to, at, { tall = 30, zoom = 1, over = false, self = false, ...o } = {}) => { const noted = [], box = (t, h) => ({ top: 50 + t * zoom, bottom: 50 + (t + h) * zoom, height: h * zoom }), matches = (q) => q === ':hover' && over;
    const list = { scrollTop: to, scrollHeight: 3000, clientHeight: 600, offsetHeight: 600, getBoundingClientRect: () => box(0, 600), matches }; ChatView.prototype._focusScroll.call(Object.assign(Object.create(ChatView.prototype), {
    _messageList: list, _geomSeen: { st: from }, _windowEnd: 10, _total: 10, _teleported: false,
    _notePositioning: (via) => noted.push(via), _noteTailPress: (via) => noted.push('tail ' + via), _setPinned: (on, why) => noted.push(`pin ${on} ${why}`), ...o }), self ? list : { getBoundingClientRect: () => box(at - to, tall), matches }); return noted.join(); };
  ok('unit: a focus the browser scrolled to is positioning, up or down, its element out of sight before it, whole or in part', focus(2400, 1500, 1700) === 'focus' && focus(1000, 1500, 2050) === 'focus' && focus(2400, 2300, 2300, { tall: 200 }) === 'focus');
  ok('unit: …judged WHERE IT LANDS: at the live tail nothing is noted (a reply box opened below the edge there, a button cut by the upper edge), the pin and the resume\'s repair stay', focus(2300, 2400, 2800, { tall: 180 }) === '' && focus(2400, 2385, 2385) === '' && focus(2300, 2400, 2800, { tall: 180, _windowEnd: 9 }) === 'focus');
  ok('unit: …a view that follows lets go of the end in the same task (a piece of a reply before the next frame asks for the end only of a pinned view), one kept at the tail does not', focus(2400, 1500, 1700, { _pinned: true }) === 'focus,pin false focus' && focus(2300, 2400, 2800, { tall: 180, _pinned: true }) === '');
  ok('unit: …one that moved nothing is none, nor one whose element stood in sight before, nor one that stays out of sight, whatever moved the list', focus(2400, 2400, 1700) === '' && focus(2300, 2200, 2500) === '' && focus(2400, 1500, 900) === '');
  ok('unit: …nor what a press focuses: it stands under the pointer, and the browser has not scrolled to it; nor the list itself, focused for the page keys', focus(2400, 1500, 1700, { over: true }) === '' && focus(2400, 1500, 1500, { self: true }) === '');
  ok('unit: …what is taller than the list is in sight when it covers it', focus(2400, 1650, 1600, { tall: 700 }) === 'focus' && focus(2400, 2300, 2250, { tall: 800 }) === '');
  ok('unit: …measured as the page is drawn, and never asked of a hidden view or before its first scroll', focus(2400, 2200, 2350, { zoom: 2 }) === 'focus' && focus(2400, 1500, 1700, { _suspended: true }) === '' && focus(2400, 1500, 1700, { _geomSeen: undefined }) === '');

  // ROUND 4: the gutter hit-test itself. DOM-free (injected geometry), so the
  // SHIPPED predicate runs right here — content click false, gutter press true.
  const mkList = (over = {}) => ({
    offsetWidth: 800, clientWidth: 785, offsetHeight: 600, clientHeight: 600,
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 800, height: 600 }),
    ...over,
  });
  const onSb = (x, y, list) => ChatView.prototype._pointerOnScrollbar.call(
    Object.assign(Object.create(ChatView.prototype), { _messageList: list || mkList() }), { clientX: x, clientY: y });
  ok('unit: a click in the CONTENT area is not on the scrollbar', onSb(400, 300) === false);
  ok('unit: …not even at the last content pixel before the gutter', onSb(884, 300) === false);
  ok('unit: a press in the vertical GUTTER is (x = rect.left + clientWidth …+ gutter)', onSb(893, 300) === true);
  ok('unit: a list with NO scrollbar (the semantic minimap sets scrollbar-width:none) has no gutter to press',
    onSb(899, 300, mkList({ clientWidth: 800 })) === false);
  // uiScale body zoom 1.5×: the rect and clientX are scaled, clientWidth is
  // not. A CONTENT press at layout x=600 reads (clientX - left) = 900 in
  // viewport px — which the un-converted comparison would call a gutter press
  // (900 >= 785). The 2.369.5 VNC-pointer class, in miniature.
  {
    const zoomed = () => mkList({ getBoundingClientRect: () => ({ left: 100, top: 50, width: 1200, height: 900 }) });
    ok('unit: under uiScale zoom the rect is scaled and clientWidth is not — the hit-test converts to layout px first (2.369.5 class)',
      onSb(100 + 793 * 1.5, 300, zoomed()) === true
      && onSb(100 + 600 * 1.5, 300, zoomed()) === false);
  }
  ok('unit: a HORIZONTAL gutter along the bottom counts too', onSb(400, 50 + 595, mkList({ clientHeight: 585 })) === true);
  ok('unit: a detached / unmeasurable list answers false rather than throwing',
    onSb(400, 300, mkList({ getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) })) === false);
  // …and with a computed style available (the browser case): RTL puts the
  // vertical gutter on the LEFT, and a border is part of neither box.
  {
    const prev = globalThis.getComputedStyle;
    globalThis.getComputedStyle = (el) => ({
      direction: el.__dir || 'ltr', borderLeftWidth: (el.__b || 0) + 'px', borderRightWidth: (el.__b || 0) + 'px',
      borderTopWidth: (el.__b || 0) + 'px', borderBottomWidth: (el.__b || 0) + 'px',
    });
    try {
      const rtl = mkList({ __dir: 'rtl' });
      ok('unit: RTL — the vertical gutter is on the LEFT', onSb(103, 300, rtl) === true && onSb(893, 300, rtl) === false);
      // 4px borders: gutter = offsetWidth - clientWidth - 8 = 7px, at [789, 796)
      const bordered = mkList({ clientWidth: 785, __b: 4 });
      ok('unit: a BORDER is not a scrollbar — the gutter is measured inside it', onSb(100 + 792, 300, bordered) === true && onSb(100 + 700, 300, bordered) === false);
    } finally { globalThis.getComputedStyle = prev; }
  }

  // ROUND 8: the door list and the legs started above
  const unnamed = await doorList;
  ok('r8: THE DOOR LIST IS THE SOURCE\'S — every call of a jump entry point in src/lib (the view\'s jumps, the seek, the search\'s roads, the minimap\'s wiring, the needs cards\' landing, the For-you doors) is a door of test-conversation-needs ⑩g\'s census or a road inside one, by name; a call nobody named is red by its file', unnamed.length === 0, JSON.stringify(unnamed));
  const R8 = await r8Legs;
  if (R8.missing) ok('r8: the REAL scroll listener, onSend and ↓ are read out of chat-view.js', false, JSON.stringify(R8.missing));
  else {
    const [ctl, sA, sB, sG1, sG2, sRung, downA, downB, downIn, open, bar, barB] = R8, { K } = R8, [r1, r2] = K.rungs;
    // THE ORACLE IS THE STATE (r9): the pin held and the view at the bottom 50 ms after the displacement (before any later rung
    // could repair it) and at the end, and the setter's own unpin never written — `unpinSkipResume` is evidence (printed),
    // never the pass condition: a rung that re-asserts the bottom first leaves the handler nothing to trace
    const held = (r) => r.mid.pinned === true && r.mid.fromBottom <= 1 && r.pinned === true && r.fromBottom <= 1 && !r.traces.some((x) => /^unpin\//.test(x));
    const armed = (r) => !!r.afterPress && r.afterPress.pinnedAtSuspend === true && r.afterPress.series === 3 && r.afterPress.positioned === false && r.afterPress.stamped === true;
    const clock = `the clock read from chat-view.js: settle ${K.settle} ms, rungs ${r1} / ${r2} ms, horizon ${K.horizon} ms`;
    const seen = R8.filter((r) => r.traces.includes('unpinSkipResume')).length;
    console.log(`    r8/r9 legs — ${clock}; unpinSkipResume traced in ${seen} of ${R8.length} (evidence: a rung that re-asserted the bottom first leaves none)`);
    ok(`r8 control: no press — the resume's own displacement at +${ctl.at} ms keeps the pin (the state: pinned at the bottom, no unpin; ${clock})`, verdictOf(held(ctl)), JSON.stringify(ctl));
    ok(`RED-able (r8 — fdf241de: scrolledAway, 3637 px up in history; 15475151 kept the pin and stamped nothing): A SEND AT THE LIVE TAIL ${sA.pressAt} ms after the window is shown again is stamped and leaves the resume repair armed — the snapshot, the series, the settle; the resume's question false — so the displacement at +${sA.at} / +${sB.at} ms (between the rungs, after the last) keeps the pin`,
      verdictOf([sA, sB].every((r) => armed(r) && r.afterPress.settle === true && held(r))), JSON.stringify([sA, sB]));
    ok(`RED-able (r8 — fdf241de: scrolledAway; 15475151: unstamped): …and a send ${sG1.pressAt} / ${sG2.pressAt} ms after it (past the settle window, between the rungs / past the last, inside the horizon — r9: the clock from the product's constants, never a literal ON a rung) — the displacement at +${sG1.at} / +${sG2.at} ms keeps the pin`,
      verdictOf([sG1, sG2].every((r) => armed(r) && held(r))), JSON.stringify([sG1, sG2]));
    ok(`r9: …and a displacement ON the second rung (+${sRung.at} ms = RESUME_RETAIL_AT_MS[1], by name — r8's leg that flaked on its trace) keeps the pin in EITHER order: the oracle is the state`, gateOf(armed(sRung)) && verdictOf(held(sRung)), JSON.stringify(sRung));
    ok(`RED-able (r8 — 15475151 and fdf241de alike: the ↓ ran the whole _noteUserNav): THE ↓ AT THE TAIL keeps the tail too — on a window the re-measure unpinned (the live flag the re-tail never trusts) it is stamped, leaves the repair armed and the displacement at +${downA.at} ms keeps the pin; a click on its own button, it ends the settle WINDOW`,
      gateOf(armed(downA)) && downA.afterPress.settle === false && verdictOf(held(downA)), JSON.stringify(downA));
    ok('…while behind a ↓ in a window that had NO repair (unpinned when it was hidden) the re-measure\'s displacement unpins honestly (scrolledAway, the ↓ back) — as on every tree: no pinned window left displaced with the ↓ hidden',
      !!downB.afterPress && downB.afterPress.stamped && downB.pinned === false && downB.traces.includes('unpin/scrolledAway') && downB.chainEnded === true && downB.muteEnded === true, JSON.stringify(downB));
    ok('r7545 (2): …and the OTHER ORDER, placed — the displacement INSIDE the ↓\'s own chain of frames (no frame between the press and it): the press wins — pinned at the bottom 50 ms after and at the end, nothing left displaced, no unpin (what a person who pressed ↓ gets)',
      !!downIn.afterPress && downIn.chainLive === true && downIn.mid.pinned === true && downIn.mid.fromBottom <= 1 && downIn.pinned === true && downIn.fromBottom <= 1 && !downIn.traces.some((x) => /^unpin\//.test(x)), JSON.stringify(downIn));
    ok(`RED-able (r9 — 215604e74 and every tree before: scrolledAway, 3637 px up): A NEEDS CARD OPENED and A RUN-BAR LANDING at the live tail ${open.pressAt} ms after the window is shown again keep the tail — stamped, the repair left armed (the REAL openCard and _landOnHeader judge it where they land) — so the displacement at +${open.at} ms keeps the pin`,
      verdictOf([open, bar].every((r) => armed(r) && held(r))), JSON.stringify([open, bar]));
    ok(`RED-able (r10 — the r9 acceptance's MAJOR: bd5c5fd98 left the settle WINDOW open at the bar, pinned 3637 px up with the ↓ hidden): THE RUN BAR AT THE TAIL ends the settle WINDOW as the ↓ does (a keeps-door outside the list — a click on the list ends it through _noteUserInput) — the repair kept (pinned window: the displacement at +${bar.at} ms holds), and behind a bar landing in a window that had NO repair the re-measure's displacement at +${barB.at} ms unpins honestly (scrolledAway, the ↓ back)`,
      bar.afterPress.settle === false && !!barB.afterPress && gateOf(barB.afterPress.stamped) && barB.afterPress.settle === false && barB.muteEnded === true && barB.pinned === false && verdictOf(barB.traces.includes('unpin/scrolledAway')), JSON.stringify([bar.afterPress, barB]));
  }
}

// ── WIRING PIN: the desktop show/hide path must keep flowing the flag (a new
// hide/show writer that forgets it re-opens the whole class)
ok('desktop _showWin resumes the ChatView (the resume settle is armed from there — the door re-derives, the view\'s desktop reason clears)',
  gateOf(/_showWin\(win\) \{\n\s+this\.app\.wm\.setWindowHidden\(win, \{ desktop: false \}\);/.test(dm)) && verdictOf(/setWindowHidden\(win, reasons = \{\}\) \{[\s\S]{0,400}this\.syncFrameHiders\(win\);/.test(fs.readFileSync(path.join(REPO, 'src/lib/window.js'), 'utf8'))));

// ── THE KEEP ZONE, EXECUTED (inc-mubvu3a4-x8sb). _trimEdge reads only the list's
// geometry (children, offsetTop/offsetHeight/offsetParent, scrollTop/Height,
// clientHeight) and the view's own bookkeeping, so the SHIPPED method runs here
// against injected geometry — the owner's numbers first (list 790 px, compact
// rows, three of four cards folded), then the tall window, then the folded far
// end, then the ceiling. The pre-fix count trim is the control: it is computed
// beside every case and must differ where the incident said it did.
{
  const CH = 790;
  // cards: [{ id, h, hidden }] in document order (hidden = a folded run member,
  // display:none). offsetTop is a GETTER over the current children, as in a
  // browser after a removal; the sentinel and run chrome are skipped by the
  // same predicates the real list children answer.
  const fakeList = ({ ch = CH, st = 0, cards }) => {
    const list = { children: [], clientHeight: ch, scrollTop: st };
    for (const c of cards) {
      const el = {
        dataset: c.id ? { msgId: c.id } : {}, _isSeekSentinel: !!c.sentinel, _chrome: !!c.chrome, isConnected: true,
        classList: { contains: (k) => (k === 'chat-msg' && !c.sentinel && !c.chrome) || (k === 'chat-run-header' && !!c.chrome) },
        get offsetParent() { return c.hidden ? null : {}; },
        get offsetHeight() { return c.hidden ? 0 : c.h; },
        get offsetTop() { let y = 0; for (const x of list.children) { if (x === this) return y; if (x.offsetParent) y += x.offsetHeight; } return 0; },
        remove() { this.isConnected = false; const i = list.children.indexOf(this); if (i >= 0) list.children.splice(i, 1); },
      };
      list.children.push(el);
    }
    Object.defineProperty(list, 'scrollHeight', { get() { let h = 0; for (const x of list.children) if (x.offsetParent) h += x.offsetHeight; return Math.max(h, ch); } });
    list.querySelectorAll = () => list.children.filter((x) => !x._isSeekSentinel && !x._chrome);
    return list;
  };
  const mkView = (list, over = {}) => Object.assign(Object.create(ChatView.prototype), {
    _messageList: list, _elements: new Map(), _renderedMsgIds: new Set(), _messages: [], _windowStart: 1000, _windowEnd: 1400, _total: 3201, _pinned: false, _traces: [],
    _trace(tag, d) { this._traces.push({ tag, ...d }); }, _traceExpect() {}, ...over,
  });
  const ids = (list) => list.children.filter((x) => x.dataset.msgId).map((x) => x.dataset.msgId);
  const preFixCount = (n, max = 150) => Math.max(0, n - max);   // the 2.369.129 trim: by COUNT to 150 (when ≥ 3 viewports)

  // ① THE OWNER'S WINDOW: 400 cards after a 200-card prepend, one visible 28 px
  //    row per four cards → 2,800 px ≈ 3.5 viewports (the trace: n:400 sh:2851).
  //    The reader's anchor (the old first card) landed at st≈1400.
  {
    const cards = []; for (let i = 0; i < 400; i++) cards.push({ id: 'c' + i, h: 28, hidden: i % 4 !== 0 });
    const list = fakeList({ st: 1400, cards });
    const v = mkView(list);
    const before = ids(list);
    const removed = v._trimBottom();
    ok(`THE OWNER'S SHAPE: 400 compact cards, viewport at 1400 of 2800 px — the zone (1400…${1400 + 2 * CH}) reaches past the window's end, so the trim removes NOTHING (pre-fix: ${preFixCount(400)} by count, the anchor among them)`,
      removed === 0 && ids(list).length === before.length && v._windowEnd === 1400 && list.scrollTop === 1400 && verdictOf(v._traces.some((t) => t.tag === 'trimSkipZone')), JSON.stringify({ removed, traces: v._traces }));
    ok('…and the pre-fix count trim would have differed exactly there (the control computes what 2.369.129 removed: 250)', preFixCount(400) === 250);
  }
  // ② A TALL WINDOW (unfolded 100 px cards, reader mid-window): the trim removes
  //    only what lies beyond one viewport below the viewport, and stops there
  //    even though the count target would allow more.
  {
    const cards = []; for (let i = 0; i < 400; i++) cards.push({ id: 'c' + i, h: 100 });
    const list = fakeList({ st: 20000, cards });
    const v = mkView(list);
    const removed = v._trimBottom();
    // zone.bottom = 20000 + 2·790 = 21580 → the first removable card starts at 21600 (index 216)
    ok(`a tall window: bottom trim removes only cards beyond the zone (${removed} of the 250 the count would allow), the viewport does not move, windowEnd follows`,
      removed === 184 && ids(list).length === 216 && ids(list)[215] === 'c215' && list.scrollTop === 20000 && v._windowEnd === 1400 - 184 && v._pinned === false, JSON.stringify({ removed, n: ids(list).length, last: ids(list)[215] }));
  }
  {
    const cards = []; for (let i = 0; i < 400; i++) cards.push({ id: 'c' + i, h: 100 });
    const list = fakeList({ st: 20000, cards });
    const v = mkView(list);
    const removed = v._trimTop();
    // zone.top = 20000 − 790 = 19210 → cards whose bottom ≤ 19210 = indices 0…191; the anchor
    // (c200, at 20000) sits at 800 after 192 removals and the restore puts scrollTop there
    ok(`…top trim: removes only cards above the zone (${removed}), and the ANCHORED restore lands the viewport on the same card (scrollTop 20000 → 800), windowStart follows`,
      removed === 192 && ids(list)[0] === 'c192' && list.scrollTop === 800 && v._windowStart === 1000 + 192, JSON.stringify({ removed, first: ids(list)[0], st: list.scrollTop }));
    // r17803: WHERE THE END WAS GOES WITH THE CARDS THAT STAY. A person pulled 30 px up from it, and a card of the reply has the oldest trimmed away
    const pulled = (from) => { const l = fakeList({ st: 20000, cards }), w = mkView(l, { _stoodAt: { at: 20030, from }, _handWay: -1, _handWayAt: Date.now() }); w._trimTop(); return { ...w._stoodAt, st: l.scrollTop, up: w._wentUp() }; };
    const known = pulled(1000), stale = pulled(999);
    ok('r17803 …the top trim takes the place where the view last stood at its end along (20030 → 830 beside 20000 → 800): a small pull is still one; a place noted by another first card stays unknown',
      known.st === 800 && known.at === 830 && known.from === 1192 && known.up === true && stale.at === 20030 && stale.from === 999 && stale.up === null, JSON.stringify({ known, stale }));
  }
  // ③ A FOLDED FAR END: 100 visible cards then 300 folded members of one run.
  //    Folded cards sit at their header (the nearest visible thing above), so
  //    they are beyond the zone and removable at no pixel cost; the visible
  //    cards inside the zone stay.
  {
    const cards = []; for (let i = 0; i < 100; i++) cards.push({ id: 'v' + i, h: 100 }); for (let i = 0; i < 300; i++) cards.push({ id: 'f' + i, h: 0, hidden: true });
    const list = fakeList({ st: 0, cards });
    const v = mkView(list);
    const sh0 = list.scrollHeight;
    const removed = v._trimBottom();
    ok(`a folded far end: the trim removes ${removed} folded members (count target 150 → 250 of the 300 folded), NO visible card, and the height does not change (${sh0} → ${list.scrollHeight})`,
      removed === 250 && ids(list).filter((x) => x.startsWith('v')).length === 100 && list.scrollHeight === sh0 && list.scrollTop === 0, JSON.stringify({ removed, n: ids(list).length }));
  }
  // ④ THE CEILING: more cards than FOLD_DOM_CEILING, all inside the zone (folded)
  //    — the hard bound removes past the zone, and says so.
  {
    const CEIL = Number(cv.match(/const FOLD_DOM_CEILING = (\d+);/)[1]);
    const cards = [{ id: 'head', h: 100 }]; for (let i = 0; i < CEIL + 199; i++) cards.push({ id: 'f' + i, h: 0, hidden: true });
    const list = fakeList({ st: 0, cards });
    const v = mkView(list);
    const removed = v._trimBottom();
    ok(`the ceiling: ${CEIL + 200} cards all inside the zone → exactly the excess over FOLD_DOM_CEILING is removed (${removed}) and the foldCeiling trace names it`,
      removed === 200 && ids(list).length === CEIL && verdictOf(v._traces.some((t) => t.tag === 'foldCeiling' && t.forced === 200)), JSON.stringify({ removed, traces: v._traces.slice(0, 2) }));
  }
  // ⑤ A WINDOW UNDER THE SOFT TARGET is never touched, whatever its height.
  {
    const cards = []; for (let i = 0; i < 150; i++) cards.push({ id: 'c' + i, h: 400 });
    const list = fakeList({ st: 0, cards });
    const v = mkView(list);
    ok('a window at the soft target (150 cards, 60,000 px) is not trimmed', v._trimBottom() === 0 && v._trimTop() === 0 && ids(list).length === 150);
  }
  // ⑤b THE WINDOW'S RECORDS ARE THE WINDOW (lane needs-card-tail r3 — the r2 delta verdict's stale-tail.mjs): a record drawn
  //    as nothing (an unknown-record notice: in _messages, no element) inside the trimmed range lingered in loadedRecords()
  //    past the window's end, and the bounds moved by the elements alone (a record the window no longer holds was claimed).
  //    The tall window of ② with three element-less records: n100 (kept), n250 and n399 (trimmed at the bottom), and at the
  //    top n100 (trimmed) and n250 (kept).
  {
    const mk = () => {
      const cards = []; for (let i = 0; i < 400; i++) cards.push({ id: 'c' + i, h: 100 });
      const list = fakeList({ st: 20000, cards });
      const recs = []; for (let i = 0; i < 400; i++) { recs.push({ id: 'c' + i }); if (i === 100 || i === 250 || i === 399) recs.push({ id: 'n' + i }); }
      const v = mkView(list, { _messages: recs, _windowStart: 1000, _windowEnd: 1403 });
      for (const el of list.children) v._elements.set(el.dataset.msgId, el);
      return { list, v };
    };
    const want = (from, to, nothing) => { const out = []; for (let i = from; i < to; i++) { out.push('c' + i); if (nothing.includes(i)) out.push('n' + i); } return out; };
    { const { list, v } = mk();
      const removed = v._trimBottom();
      const got = v.loadedRecords().map((m) => m.id);
      ok(`RED-able (ed660f19: n250 and n399 lingered past the window's end, windowEnd 1219): a bottom trim (${removed} cards) cuts the record list where it cut the elements — loadedRecords() is exactly the window's records (c0…c215 + n100), and windowEnd moves by the records cut (1403 → 1217)`,
        removed === 184 && JSON.stringify(got) === JSON.stringify(want(0, 216, [100])) && v._windowEnd === 1217 && ids(list).length === 216, JSON.stringify({ removed, n: got.length, tail: got.slice(-3), we: v._windowEnd })); }
    { const { list, v } = mk();
      const removed = v._trimTop();
      const got = v.loadedRecords().map((m) => m.id);
      ok(`RED-able (ed660f19: n100 lingered at the window's top, windowStart 1192): a top trim (${removed} cards) the same — loadedRecords() is c192…c399 + n250 + n399, and windowStart moves by the records cut (1000 → 1193)`,
        removed === 192 && JSON.stringify(got) === JSON.stringify(want(192, 400, [250, 399])) && v._windowStart === 1193 && ids(list)[0] === 'c192', JSON.stringify({ removed, n: got.length, head: got.slice(0, 2), ws: v._windowStart })); }
  }
  // ⑤c THE ROUND TRIP (lane needs-card-tail r4 — the r3 delta verdict's rev-delta-trim-hole / refute-trim-hole-real-extend):
  //    r3's cut took a record drawn as nothing out of _messages but kept its id in _renderedMsgIds — paged back over it,
  //    _onCreateMessage refused it, the window held one record fewer than its bounds and the NEXT trim moved them one short:
  //    a drawn record was never fetched again (c216 / c558–c559), one round trip later. The REAL _extendTop / _extendBottom
  //    with their REAL trims and the REAL _onCreateMessage (a card per record, nothing for the notice), three round trips over
  //    a window mid-history with the notice inside it: every round, every drawn record in the bounds is drawn and the
  //    window's records are exactly the server's records between its bounds.
  {
    const S = [];
    for (let i = 0; i < 1200; i++) { S.push({ id: 'c' + i, role: 'tool', ts: 1e12 + i * 1000, content: [{ type: 'tool_use', input: {} }] }); if (i === 600) S.push({ id: 'n601', role: 'system', noticeKind: 'unknown-record', content: [{ type: 'unknown_record' }] }); }
    const list = { children: [], clientHeight: CH, scrollTop: 0 };
    Object.defineProperty(list, 'scrollHeight', { get() { return Math.max(list.children.length * 100, CH); } });
    Object.defineProperty(list, 'childElementCount', { get() { return list.children.length; } });
    Object.defineProperty(list, 'firstChild', { get() { return list.children[0] || null; } });
    list.querySelectorAll = () => list.children.slice();
    list.querySelector = () => list.children[0] || null;
    list.appendChild = (el) => { el.isConnected = true; list.children.push(el); return el; };
    list.insertBefore = (frag, ref) => { const at = ref ? list.children.indexOf(ref) : 0; const els = frag.children || [frag]; for (const e of els) e.isConnected = true; list.children.splice(Math.max(0, at), 0, ...els); };
    const mkEl = (id) => ({ dataset: { msgId: id }, isConnected: false, style: {}, classList: { contains: (k) => k === 'chat-msg', add() { }, remove() { }, toggle() { } },
      get parentNode() { return this.isConnected ? list : null; }, get offsetParent() { return {}; }, get offsetHeight() { return 100; }, get offsetTop() { return list.children.indexOf(this) * 100; },
      remove() { this.isConnected = false; const i = list.children.indexOf(this); if (i >= 0) list.children.splice(i, 1); }, querySelector: () => null, querySelectorAll: () => [] });
    const v = Object.assign(Object.create(ChatView.prototype), {
      _messageList: list, _elements: new Map(), _renderedMsgIds: new Set(), _messages: [], _windowStart: 0, _windowEnd: 0, _total: S.length, _pinned: false, _traces: [], _windowGen: 1,
      _trace(tag, d) { this._traces.push({ tag, ...d }); }, _traceExpect() { }, _scheduleAxSync() { }, _applyInitHealth() { }, _syncReviewAvailability() { }, _applyElementMarks() { },
      _statusBar: null, _channelTouches: null, app: null, _search: null,
      _beginHistoryLoad() { return () => { }; }, _reserveFreshHeights() { }, _updateRuns() { }, _applyWheelCarry() { }, _dropWheelCarry() { }, _liftLoadLock() { this._loading = false; },
      _setPinned(p) { this._pinned = p; }, _dropGapSlab() { }, _showHistoryStatus(m) { throw new Error('history status: ' + m); },
      async _fetchMessages(offset, limit) { return { messages: S.slice(offset, offset + limit).map((m) => ({ ...m })), at: offset }; },
      _withViewportAnchor(fn) { const st = list.scrollTop; const a = list.children.find((e) => e.offsetTop + 100 > st); const off = a ? st - a.offsetTop : 0; fn(); if (a && a.isConnected) { list.scrollTop = a.offsetTop + off; return true; } return false; },
      _renderers: { renderToolMsg: (m) => mkEl(m.id), renderSystemMsg: () => null, addWrapToggles() { }, addOpenInEditorBtn() { } },
    });
    v._loadingHistory = true; for (const m of S.slice(460, 700)) v._onCreateMessage({ ...m }); v._loadingHistory = false;
    v._windowStart = 460; v._windowEnd = 700;
    const holes = () => { const drawn = new Set(list.children.map((e) => e.dataset.msgId)); return S.slice(v._windowStart, v._windowEnd).filter((m) => m.id !== 'n601' && !drawn.has(m.id)).map((m) => m.id); };
    const same = () => JSON.stringify(v.loadedRecords().map((m) => m.id)) === JSON.stringify(S.slice(v._windowStart, v._windowEnd).map((m) => m.id));
    const rounds = [];
    const doc0 = globalThis.document;
    globalThis.document = { createDocumentFragment: () => ({ children: [], appendChild(el) { this.children.push(el); return el; } }) };
    try {
      for (let r = 1; r <= 3; r++) {
        v._loading = false; list.scrollTop = 0; await v._extendTop();
        rounds.push({ r, side: 'up', ws: v._windowStart, we: v._windowEnd, holes: holes(), same: same(), notice: v._messages.some((m) => m.id === 'n601') });
        v._loading = false; list.scrollTop = list.scrollHeight - list.clientHeight; await v._extendBottom();
        rounds.push({ r, side: 'down', ws: v._windowStart, we: v._windowEnd, holes: holes(), same: same(), notice: v._messages.some((m) => m.id === 'n601') });
      }
    } finally { globalThis.document = doc0; }
    const trims = v._traces.filter((x) => /^trim(Top|Bottom)$/.test(x.tag)).length;
    ok(`RED-able (r4 #1 — b3fef024: c558, c559 never fetched again by the third round; ed660f19 from the first): three scroll round trips over a window mid-history (the REAL _extendTop/_extendBottom and their ${trims} trims, the REAL _onCreateMessage), a notice drawn as nothing inside it — every round, every drawn record between the bounds is drawn and the window's records are exactly the server's between its bounds`,
      trims >= 4 && rounds.length === 6 && verdictOf(rounds.every((x) => !x.holes.length && x.same)), JSON.stringify(rounds));
    ok('…and the cut releases every mark of a record it cuts as drop(el) does — ONE release for both roads (_elements, _renderedMsgIds, the removed set)',
      gateOf(/const release = \(id\) => \{ if \(!id\) return; this\._elements\.delete\(id\); this\._renderedMsgIds\.delete\(id\); removedIds\.add\(id\); \};\n\s+const drop = \(el\) => \{ release\(el\.dataset\.msgId\); el\.remove\(\); \};/.test(cv)) && verdictOf(/for \(const m of ms\) if \(m && !stays\.has\(m\)\) release\(m\.id\);/.test(cv)));
  }
  // ⑥ THE PIN PREDICATE: the DOM edge is not the tail.
  {
    const at = (over) => ChatView.prototype._atLiveTail.call(Object.assign(Object.create(ChatView.prototype), { _teleported: false, _windowEnd: 3201, _total: 3201, ...over }), 1418, 2095, 677);
    ok('unit: at the DOM bottom with windowEnd = total → the live tail (a pin)', at({}) === true);
    ok('unit: at the DOM bottom with windowEnd < total → NOT the tail (the owner\'s `repin we:1851 total:3201` can no longer happen)', at({ _windowEnd: 1851 }) === false);
    ok('unit: a teleported view is never at the live tail', at({ _teleported: true }) === false);
    ok('unit: away from the DOM bottom → not the tail', ChatView.prototype._atLiveTail.call(Object.assign(Object.create(ChatView.prototype), { _teleported: false, _windowEnd: 3201, _total: 3201 }), 100, 2095, 677) === false);
  }
  // ⑦ THE ANCHOR SKIPS THE SEEK SENTINEL: a huge session's list starts with the
  //    1 px sentinel; at the top edge the anchor is the first visible CARD, and a
  //    500 px prepend lands the viewport back on it — not at scrollTop 0.
  {
    const list = fakeList({ st: 0, cards: [{ sentinel: true, h: 1 }, { chrome: true, h: 24 }, { id: 'a', h: 30 }, { id: 'b', h: 30 }] });
    const v = mkView(list);
    const ok1 = v._withViewportAnchor(() => {
      // prepend a 500 px card after the sentinel (where _extendTop inserts the fresh slab)
      const fresh = fakeList({ cards: [{ id: 'fresh', h: 500 }] }).children[0];
      Object.defineProperty(fresh, 'offsetTop', { get() { let y = 0; for (const x of list.children) { if (x === fresh) return y; if (x.offsetParent) y += x.offsetHeight; } return 0; } });
      list.children.splice(1, 0, fresh);
    });
    ok(`the top-edge anchor is card "a" (sentinel + header skipped, delta 25): after a 500 px prepend the viewport is restored to it (scrollTop ${list.scrollTop}, pre-fix: 0 = the top of the fresh slab)`,
      ok1 === true && list.scrollTop === 500, JSON.stringify({ ok1, st: list.scrollTop }));
  }
  // ⑧ THE RE-PIN UNDER A PAGE-UP (2.369.167 r1, the Actions mirror's §4b red on
  //    3207e03b): a window within the 50 px pin band of one viewport is "at the
  //    live tail" at EVERY scrollTop, so the scroll the wheel-up itself produced
  //    re-pinned the view and the grow loop stopped after one slab. The scroll
  //    handler asks _repinVerdict; _extendTop raises `_extendingTop` for its whole
  //    loading span. THE LOOP below is the real _extendTop over a fake list in the
  //    band (428 px list, a 50-record slab = 48 px of folded cards, as measured on
  //    the fold transcript), the scroll handler's decision applied during the
  //    first fetch exactly where the browser delivers the wheel's scroll; THE
  //    CONTROL is the same loop with the gate neutered on the instance.
  {
    const V = (over) => Object.assign(Object.create(ChatView.prototype), { _pinned: false, _extendingTop: false, ...over });
    ok('unit: at the live tail, unpinned, no page in flight → re-pin (the designed pin)', V({})._repinVerdict(true) === 'repin');
    ok('unit: …with an upward page in flight → skip (the wheel-up\'s own scroll never re-pins the view it just unpinned)', V({ _extendingTop: true })._repinVerdict(true) === 'skip');
    ok('unit: …left by a person\'s own act (r17803) → no decision until they come back', V({ _leftEnd: true })._repinVerdict(true) === null);
    ok('unit: already pinned, or not at the tail → no decision', V({ _pinned: true })._repinVerdict(true) === null && V({})._repinVerdict(false) === null && V({ _extendingTop: true })._repinVerdict(false) === null);
    ok('the scroll handler routes its re-pin through _repinVerdict (skip traced as repinSkipPageUp) and _extendTop raises the flag with _loading and drops it in its finally',
      gateOf(/const repin = this\._repinVerdict\(atTail\);\n\s*if \(repin === 'skip'\) this\._trace\('repinSkipPageUp'/.test(cv)) && gateOf(/else if \(repin === 'repin'\) \{\n\s*this\._trace\('repin'/.test(cv))
      && gateOf(/this\._loading = true;\n\s*this\._extendingTop = true;/.test(cv)) && verdictOf(/\} finally \{\n\s*this\._extendingTop = false;\n\s*endLoad\(\);/.test(cv)));
    const runLoop = async ({ neuter }) => {
      const CHB = 428, PX_PER_RECORD = 48 / 50;
      let contentPx = CHB + 25; // the band: the rendered window 25 px taller than its list
      const list = { clientHeight: CHB, scrollTop: 0, childElementCount: 310, firstChild: null, _slabs: [] };
      Object.defineProperty(list, 'scrollHeight', { get: () => Math.max(contentPx, CHB) });
      list.querySelector = () => ({ parentNode: list });
      list.insertBefore = (frag) => { list._slabs.push(frag.children.length); };
      const verdicts = [], errors = [];
      const v = Object.assign(Object.create(ChatView.prototype), {
        _messageList: list, _windowStart: 1229, _windowEnd: 1539, _total: 1539, _pinned: false, _loading: false, _suspended: false, _traces: [],
        _trace(tag, d) { this._traces.push({ tag, ...d }); }, _traceExpect() {}, _beginHistoryLoad: () => () => {}, _renderDetached: (m) => ({ m }),
        _reserveFreshHeights() {}, _updateRuns() {}, _trimBottom() { return 0; }, _applyWheelCarry() {}, _scheduleAxSync() {}, _liftLoadLock() {},
        _scrollToBottom() { this._retailed = (this._retailed || 0) + 1; list.scrollTop = list.scrollHeight - CHB; },
        _showHistoryStatus(msg) { errors.push(String(msg)); },
        async _fetchMessages(start, count) {
          // the browser delivers the wheel's own scroll while the first slab is in flight: the handler's decision, applied as it applies it
          if (!verdicts.length) { const d = this._repinVerdict(true); verdicts.push(d); if (d === 'repin') this._pinned = true; }
          return { messages: Array.from({ length: count }, (_, i) => ({ id: 'm' + (start + i) })), at: start };
        },
        _withViewportAnchor(fn) { const n0 = list._slabs.length; fn(); const n = list._slabs[n0] || 0; contentPx += n * PX_PER_RECORD; list.scrollTop += n * PX_PER_RECORD; return true; },
      });
      if (neuter) Object.defineProperty(v, '_extendingTop', { configurable: true, get: () => false, set: () => {} });
      const doc0 = globalThis.document;
      globalThis.document = { createDocumentFragment: () => ({ children: [], appendChild(el) { this.children.push(el); } }) };
      try { v._pinned = false; await v._extendTop(); } finally { globalThis.document = doc0; }
      const passes = v._traces.filter((e) => e.tag === 'extendTop:done').length;
      return { passes, grown: v._traces.some((e) => e.tag === 'extendTop:grown'), pinned: v._pinned, retailed: v._retailed || 0, verdicts, above: Math.round(list.scrollTop), ch: CHB, flagAfter: v._extendingTop, errors, slabs: list._slabs };
    };
    const fix = await runLoop({ neuter: false });
    ok(`THE LOOP in the pin band: the wheel's own scroll is skipped (${fix.verdicts.join(',')}), the view stays unpinned and the loop GROWS by height until a viewport of history is above the reader (${fix.passes} passes, slabs ${fix.slabs.join('+')}, ${fix.above} px ≥ ${fix.ch}); the flag is down afterwards`,
      fix.verdicts[0] === 'skip' && !fix.pinned && fix.retailed === 0 && fix.passes > 1 && gateOf(fix.grown) && fix.above >= fix.ch && fix.flagAfter === false && !fix.errors.length, JSON.stringify(fix));
    const ctl = await runLoop({ neuter: true });
    ok(`NEGATIVE CONTROL ⑧: the same loop with the gate neutered re-pins on the wheel's own scroll (${ctl.verdicts.join(',')}), stops after ONE slab and re-tails (${ctl.passes} pass, ${ctl.above} px above, retailed ${ctl.retailed}) — the runner's shape, and the unit can go red`,
      ctl.verdicts[0] === 'repin' && gateOf(ctl.pinned) && ctl.passes === 1 && !ctl.grown && ctl.retailed >= 1 && ctl.above < ctl.ch, JSON.stringify(ctl));
  }
  // ⑨ THE BAND-0 NOTCH (2.369.167 r1b, the verifier's reproduction on r1 — identical on 3207e03b): a list
  //    TALLER than its rendered window has no scroll range, so the grow loop's first passes add history with NO
  //    room above the reader (the anchored landing clamps at scrollTop 0). _applyWheelCarry consumed the carry
  //    at that room-less pass, the loop landed at the very bottom and the landing's own scroll re-pinned the
  //    view (`wheelTop{carry:120} extendTop:done{st:0,sh:565} … extendTop:grown repin`, no wheelCarry). THE LOOP
  //    below is the real _extendTop with the REAL carry accounting (add / apply / drop) over a fake list 120 px
  //    taller than its 445 px window (the fold transcript's 48 px per 50 records), the anchor restore clamped at
  //    the list's range as a browser clamps it; THE CONTROL strips keepRest on the instance (pre-r1b).
  {
    const runBand0 = async ({ strip }) => {
      const CHB = 565, PX_PER_RECORD = 48 / 50, NOTCH = 120;
      let contentPx = 445; // band 0: the list 120 px taller than the rendered window
      const list = { clientHeight: CHB, scrollTop: 0, childElementCount: 310, firstChild: null, _slabs: [] };
      Object.defineProperty(list, 'scrollHeight', { get: () => Math.max(contentPx, CHB) });
      list.querySelector = () => ({ parentNode: list });
      list.insertBefore = (frag) => { list._slabs.push(frag.children.length); };
      const errors = [];
      const v = Object.assign(Object.create(ChatView.prototype), {
        _messageList: list, _windowStart: 1229, _windowEnd: 1539, _total: 1539, _pinned: false, _loading: false, _suspended: false, _traces: [],
        _trace(tag, d) { this._traces.push({ tag, ...d }); }, _traceExpect() {}, _beginHistoryLoad: () => () => {}, _renderDetached: (m) => ({ m }),
        _reserveFreshHeights() {}, _updateRuns() {}, _trimBottom() { return 0; }, _scheduleAxSync() {}, _liftLoadLock() {},
        _scrollToBottom() { this._retailed = (this._retailed || 0) + 1; list.scrollTop = list.scrollHeight - CHB; },
        _showHistoryStatus(msg) { errors.push(String(msg)); },
        async _fetchMessages(start, count) { return { messages: Array.from({ length: count }, (_, i) => ({ id: 'm' + (start + i) })), at: start }; },
        // the anchored restore keeps the anchor where it was — as far as the list's range allows (a browser clamps scrollTop)
        _withViewportAnchor(fn) { const n0 = list._slabs.length; fn(); const add = (list._slabs[n0] || 0) * PX_PER_RECORD; contentPx += add; list.scrollTop = Math.min(list.scrollTop + add, Math.max(0, contentPx - CHB)); return true; },
      });
      if (strip) { const a0 = ChatView.prototype._applyWheelCarry; v._applyWheelCarry = function (dir, by) { return a0.call(this, dir, by); }; }
      // the wheel at the top edge of a list with no range: roomUp 0 → the whole notch is carried (the handler's _addWheelCarry)
      v._addWheelCarry('up', NOTCH);
      const doc0 = globalThis.document;
      globalThis.document = { createDocumentFragment: () => ({ children: [], appendChild(el) { this.children.push(el); } }) };
      try { await v._extendTop(); } finally { globalThis.document = doc0; }
      const done = v._traces.filter((e) => e.tag === 'extendTop:done');
      const st = Math.round(list.scrollTop), sh = list.scrollHeight;
      return { passes: done.length, pass1: done[0] && { st: done[0].st, sh: done[0].sh }, st, sh, ch: CHB, fromBottom: sh - st - CHB,
        carried: v._traces.filter((e) => e.tag === 'wheelCarry').map((e) => e.px), drops: v._traces.filter((e) => e.tag === 'wheelCarry:drop').map((e) => e.px),
        left: v._wheelCarry || 0, ws: v._windowStart, errors };
    };
    const b = await runBand0({ strip: false });
    ok(`BAND 0, the construction: the first pass landed with NO room above the reader (st ${b.pass1?.st}, sh ${b.pass1?.sh} = ch ${b.ch})`, b.pass1?.st === 0 && b.pass1?.sh === b.ch, JSON.stringify(b));
    ok(`BAND 0, THE LOOP: the room-less passes keep the carry and a later one applies it — the whole notch (${b.carried.join('+')} = 120 px) reaches the reader, the loop lands ONE NOTCH above the bottom (${b.fromBottom} px ≥ 120 — past the 50 px pin band, so the landing's own scroll cannot re-pin), nothing dropped or left over`,
      b.carried.reduce((a, x) => a + x, 0) === 120 && b.carried.length >= 2 && b.fromBottom >= 120 - 1 && !b.drops.length && b.left === 0 && b.ws > 0 && !b.errors.length, JSON.stringify(b));
    const c = await runBand0({ strip: true });
    ok(`NEGATIVE CONTROL ⑨: the same loop with keepRest stripped (pre-r1b) consumes the notch at the room-less first pass (carried: ${c.carried.join('+') || 'none'}) and lands AT THE BOTTOM (${c.fromBottom} px from it — inside the pin band, where the landing's scroll re-pins) — the verifier's shape, and the unit can go red`,
      c.pass1?.st === 0 && c.carried.length === 0 && c.fromBottom < 50, JSON.stringify(c));
  }
}


// ── VERIFIER r1 ON THE HUGE-PAGING FIX (inc-mubvu3a4-x8sb, 2026-09-21): five
// reproduced findings, each pinned at the source AND executed against the
// shipped methods. (1) the carry captured only a notch that STARTED at the top
// edge — a 700 px notch beginning 232 px from it lost 468 px and a 4×700 fling
// parked at scrollTop 43 with 2,178 messages above; (2) inside a loaded gap
// slab with content-visibility on, wheels in BOTH directions were absorbed
// (native anchoring against the slab's placeholder flips — the gap cards got
// no measured heights); (3) a gap slab survived the walk back to the tail and
// the next prepend landed the fresh slab ABOVE the ancient cards; (4) ring
// reads by INDEX went blind after the 600→400 splice; (5) a carried notch
// survived a jump. The judge (scripts/paging-gesture-rules.mjs) gained the
// pageUp BAND with history above (window OR gap) and the dead-wheel rule.
{
  ok('the wheel handler carries the OVERSHOOT of a notch that CROSSES an edge (what the browser had no room for), not only a notch that starts there — both directions',
    gateOf(/const roomUp = list\.scrollTop;/.test(cv)) && gateOf(/if \(e\.deltaY < 0 && \(roomUp < 10 \|\| px > roomUp\)\) \{/.test(cv)) && gateOf(/this\._addWheelCarry\('up', over\);/.test(cv)) && gateOf(/const over = this\._overNotch\(e\.deltaY < 0 \? 'up' : 'down', px, e\.deltaY < 0 \? roomUp : roomDown\);/.test(cv))
    && gateOf(/\(roomDown < 10 \|\| px > roomDown\)\s*&& \(this\._teleported \|\| this\._windowEnd < this\._total\)\) \{/.test(cv)) && verdictOf(/this\._addWheelCarry\('down', over\);/.test(cv)));
  ok('a notch eaten by the load lock leaves its trace BEFORE the early return (wheelTop / wheelBottom {eaten:1})',
    gateOf(/this\._wheelPending = 'up'; this\._trace\('wheelTop', \{ st: Math\.round\(roomUp\), eaten: 1/.test(cv)) && verdictOf(/this\._wheelPending = 'down'; this\._trace\('wheelBottom', \{[^}]*eaten: 1/.test(cv)));
  ok('ONE carry accounting (_addWheelCarry / _applyWheelCarry / _clearWheelCarry / _dropWheelCarry): both extends AND both gap slabs consume it; nothing else assigns _wheelCarry',
    gateOf(/_applyWheelCarry\('up', 'extendTop:carry'[,)]/.test(cv)) && gateOf(/_applyWheelCarry\('down', 'extendBottom:carry'[,)]/.test(cv))
    && gateOf(/_applyWheelCarry\?\.\('up', 'gapUp:carry'[,)]/.test(sk)) && gateOf(/_applyWheelCarry\?\.\('down', 'gapDown:carry'\)/.test(sk))
    && (cv.match(/this\._wheelCarry = /g) || []).length === 4 && !/_wheelCarry = /.test(sk), `assignments in chat-view.js: ${(cv.match(/this\._wheelCarry = /g) || []).length} (want 4: add / apply / clear / drop)`);
  ok('r1b: both GROW LOOPS keep the rest a pass had no room for (keepRest) and drop what no pass applied in their finally; the single-landing gap slabs consume the carry either way',
    gateOf(/this\._applyWheelCarry\('up', 'extendTop:carry', \{ keepRest: true \}\);/.test(cv)) && gateOf(/this\._applyWheelCarry\('down', 'extendBottom:carry', \{ keepRest: true \}\);/.test(cv))
    && gateOf(/this\._extendingTop = false;\n\s*endLoad\(\);\n\s*if \(!older\) this\._dropWheelCarry\('up', 'extendTop:end'\);/.test(cv)) && gateOf(/endLoad\(\);\n\s*let went = false;\n\s*if \(rose && !this\._disposed\) \{[^\n]*\n\s*if \(!went\) \{ this\._dropWheelCarry\('down', 'extendBottom:end'\);/.test(cv))
    && gateOf(/this\._wheelCarry = keepRest \? held - carry : 0;/.test(cv)) && gateOf(/_applyWheelCarry\?\.\('up', 'gapUp:carry'(, \{ less: rest \})?\);/.test(sk)) && verdictOf(/_applyWheelCarry\?\.\('down', 'gapDown:carry'\);/.test(sk)));
  ok('a chosen destination clears a carried notch: _noteUserNav (jumps, minimap, search reveal, run bar), _resetGapAfterJump (both jumps), _seekTeleport',
    gateOf(/_noteUserNav\(via\) \{[\s\S]{0,400}this\._clearWheelCarry\?\.\(via\);/.test(cv)) && gateOf(/_resetGapAfterJump\(\) \{[\s\S]{0,300}this\._clearWheelCarry\?\.\('gapReset'\);/.test(sk)) && verdictOf(/this\._clearWheelCarry\?\.\('teleport'\);[^\n]*\n\s*this\._teleported = true;/.test(sk)));
  ok('_extendTop prepends before the first NON-GAP card, and the top trim drops the gap slab when the window leaves message 0 — inside the same anchored removal',
    gateOf(cv.includes("querySelector(':scope > .chat-msg:not(.chat-gap-msg)');\n        this._loadingHistory = true;")) && gateOf(/const leavesZero = !this\._teleported && this\._windowStart <= this\._floorAt\(\);/.test(cv)) && verdictOf(/if \(leavesZero\) this\._dropGapSlab\('trimTop', zone\); \}\);/.test(cv)));
  ok('a TAIL-MODE gap slab runs with STABLE HEIGHTS from its anchored insert (content-visibility on made its cards flip size on alternate frames and the wheel was absorbed; the reserve alone did not stop it) — teleport keeps its own regime',
    gateOf(/if \(!this\._teleported\) this\._setStableHeights\(true, \{ why: 'gapSlab' \}\);/.test(sk)) && gateOf(/_setStableHeights\(stable, \{ recenter = true, why = '' \} = \{\}\) \{/.test(sk)) && verdictOf(/if \(!recenter\) \{ this\._trace\?\.\('stableHeights'/.test(sk)));
  ok('a gap slab is rendered once at insert like a window slab (both gap loaders reserve measured heights), and a slab landing on a bumped sentinel epoch is discarded',
    gateOf(/this\._reserveFreshHeights\?\.\(inserted\);/.test(sk)) && gateOf(/this\._reserveFreshHeights\?\.\(appended\);/.test(sk)) && gateOf(/const epoch = markerEl\._gapEpoch \|\| 0;/.test(sk)) && gateOf(/if \(\(markerEl\._gapEpoch \|\| 0\) !== epoch\) \{ this\._trace\?\.\('gapUp:stale'/.test(sk)) && verdictOf(/s\._gapEpoch = \(s\._gapEpoch \|\| 0\) \+ 1;/.test(fs.readFileSync(path.join(REPO, 'src/lib/chat-floor.js'), 'utf8'))));   // stale-pins: kept — the last one is read out of chat-floor.js
  ok('every ring entry carries a monotonic seq (the ring splices 600→400; an index mark goes blind) and the shared reader slices by it',
    gateOf(/const seq = this\._traceSeq = \(this\._traceSeq \|\| 0\) \+ 1;/.test(cv)) && gateOf(/r\.push\(data \? \{ t: Date\.now\(\), seq, tag, \.\.\.data \}/.test(cv))
    && gateOf(/ringSeq: v\._traceSeq \|\| 0/.test(rulesSrc)) && gateOf(/\(e\.seq \|\| 0\) > \$\{Number\(mark\) \|\| 0\}/.test(rulesSrc))
    && gateOf(/const ringSince = \(mark\) => evaljs\(RING_SINCE_SOURCE\(mark\)\);/.test(pagingSrc)) && gateOf(/const ringSince = \(mark\) => evaljs\(RING_SINCE_SOURCE\(mark\)\);/.test(dbgSrc)) && !/before\.ring\b/.test(pagingSrc) && !/before\.ring\b/.test(dbgSrc));
  ok('the §1c fixture MINTS every record id through fixtureSid (test-fixture-isolation refuses a hand-spelled member of the family) — in its shared home, scripts/huge-transcript-fixture.mjs, which test-chat-paging is WIRED to (imports + calls it with SID3)',
    gateOf(/const uuid = \(\) => fixtureSid\(\(n\+\+\)\.toString\(16\)\);/.test(hugeSrc)) && gateOf(/import \{ fixtureSid \} from '\.\/scratch\.mjs';/.test(hugeSrc)) && !/['"`]e2e00000-0000-4000-8000-/i.test(hugeSrc)
    && gateOf(/import \{ writeHugeTranscript \} from '\.\/huge-transcript-fixture\.mjs';/.test(pagingSrc)) && gateOf(/await writeHugeTranscript\(\{ file: path\.join\(PROJ, `\$\{SID3\}\.jsonl`\), sid: SID3, cwd: CWD, targetBytes: HUGE_TARGET_BYTES \}\)/.test(pagingSrc)) && !/['"`]e2e00000-0000-4000-8000-/i.test(pagingSrc));
  ok('the by-hand driver re-tails after emulating content-visibility (a live window opens pinned at the tail, never at scrollTop 0 unpinned) and walks the gap legs',
    gateOf(/v\._pinned = true; v\._forceScrollToBottom\(\); await sleep\(600\);/.test(dbgSrc)) && verdictOf(/gesture\(`gap-up-hold-\$\{i \+ 1\}`, 'up', 'hold'\)/.test(dbgSrc)));
  ok('both drivers wheel over a PLAIN point of the viewport (WHEEL_POINT_SOURCE — a card\'s own scroll box under the pointer takes the notches), never a fixed centre',
    gateOf(/export const WHEEL_POINT_SOURCE = \(dir, px\) => `/.test(rulesSrc)) && gateOf(/if \(!\/\(auto\|scroll\)\/\.test\(cs\.overflowY\)\) continue;/.test(rulesSrc)) && gateOf(/if \(!paged && after\.topDev != null && !row\.wheelFallback\) \{/.test(rulesSrc))
    && gateOf(/const pt = \(await evaljs\(WHEEL_POINT_SOURCE\(dir, /.test(pagingSrc)) && gateOf(/x: pt\.x, y: pt\.y/.test(pagingSrc)) && gateOf(/const pt = \(await evaljs\(WHEEL_POINT_SOURCE\(deltaY < 0 \? 'up' : 'down', /.test(dbgSrc)) && verdictOf(/x: pt\.x, y: pt\.y/.test(dbgSrc)));

  // (b) THE WHEEL HANDLER, EXECUTED: the listener body lifted out of the shipped source
  const wStart = cv.indexOf("this._messageList.addEventListener('wheel', (e) => {\n      if (!this._canPaginate) return;"); // the PAGING wheel listener (the first one is the positioning stamp)
  const wEnd = cv.indexOf('}, { passive: true });', wStart);
  ok('the wheel handler source is extractable for the unit below', wStart > 0 && wEnd > wStart);
  if (wStart > 0 && wEnd > wStart) {
    const body = cv.slice(cv.indexOf('{', wStart) + 1, wEnd);
    const handler = new Function('e', body);
    const mk = (over) => Object.assign(Object.create(ChatView.prototype), {
      _canPaginate: true, _loading: false, _pinned: true, _teleported: false, _windowStart: 1000, _windowEnd: 1400, _total: 3201,
      _messageList: { scrollTop: 232, scrollHeight: 5000, clientHeight: 700 }, _traces: [], calls: [],
      _trace(tag, d) { this._traces.push({ tag, ...d }); }, _extendTop() { this.calls.push('extendTop'); }, _extendBottom() { this.calls.push('extendBottom'); },
      _maybeSeekEarlier() { this.calls.push('seekEarlier'); this._seekSentinel = { ...this._seekSentinel, _gapLoading: true }; /* …and the older page's */ }, _maybeSeekLater() { this.calls.push('seekLater'); this._gapDownLoading = true; /* the real one's mark: its page is on its way */ }, ...over });
    const wheel = (v, deltaY) => handler.call(v, { deltaY, deltaMode: 0 });
    let v = mk({}); wheel(v, -700);
    ok(`unit: the verifier's notch — 700 px beginning 232 px from the top — carries the OVERSHOOT (${v._wheelCarry}, want 468), unpins, fires _extendTop (${v.calls})`,
      v._wheelCarry === 468 && v._wheelCarryDir === 'up' && v._pinned === false && v.calls.join() === 'extendTop' && verdictOf(v._traces.some((t) => t.tag === 'wheelTop' && t.carry === 468)));
    v = mk({ _messageList: { scrollTop: 5, scrollHeight: 5000, clientHeight: 700 } }); wheel(v, -120);
    ok('unit: at the edge (st 5) a 120 px notch carries 115 (px − room)', v._wheelCarry === 115 && v.calls.join() === 'extendTop');
    v = mk({ _messageList: { scrollTop: 900, scrollHeight: 5000, clientHeight: 700 } }); wheel(v, -120);
    ok('unit: a notch the browser delivers whole (st 900, 120 px) carries nothing, pages nothing, keeps the pin', !v._wheelCarry && !v._wheelCarryDir && v.calls.length === 0 && v._pinned === true);
    v = mk({ _loading: true }); wheel(v, -700);
    ok('unit: a crossing notch during the load lock is carried, marked pending, traced {eaten:1} — and fires nothing', v._wheelCarry === 468 && v._wheelPending === 'up' && v.calls.length === 0 && verdictOf(v._traces.some((t) => t.tag === 'wheelTop' && t.eaten === 1 && t.carry === 468)));
    v = mk({}); wheel(v, -700); wheel(v, -700); wheel(v, -700);
    ok('unit: the carry is bounded to ONE VIEWPORT per landing of a page of the window (three 700 px notches from st 232 → 700, not 1404)', v._wheelCarry === 700);
    // E8 unit 8 (主开发 r9345 / r16750): a page that lands BY LINE gives back up to four viewports. The two states that ask one going up, and what stays at one
    const LIST = { scrollTop: 232, scrollHeight: 5000, clientHeight: 700 }, held = (over, n, dy = -700) => { const w = mk({ _messageList: { ...LIST }, ...over }); for (let i = 0; i < n; i++) wheel(w, dy); return w._wheelCarry || 0; };
    const SEEK = { _windowStart: 0, _gapMinimapActive: true, _seekSentinel: { isConnected: true, _gapCursor: null } }, TELE = { _teleported: true };
    const byLine = [SEEK, TELE].map((o) => [held(o, 3), held(o, 9)]), index = [held({ _windowStart: 60 }, 3), held({ _pinned: false, _messageList: { ...LIST, scrollTop: 4300 } }, 3, 700)], teleDown = held({ ...TELE, _pinned: false, _messageList: { ...LIST, scrollTop: 4300 } }, 3, 700);
    ok(`unit: …and of a page that lands by line to FOUR: the window's first message reached, a view jumped into the middle of the file — three such notches wait whole, less the 232 px the browser had room for (1868), nine stop at 2800; one viewport stays for a page of the window itself, older or newer (${JSON.stringify([byLine, index, teleDown])})`,
      JSON.stringify(byLine) === JSON.stringify([[1868, 2800], [1868, 2800]]) && index.every((x) => x === 700) && teleDown === 2100);
    // WHAT IS KEPT WAITS FOR A PAGE (E8 unit 8, its reading): kept where no page came, four viewports of it rode into a landing minutes later. The page's
    // own two roads by line run here (chat-view-seek.js _loadLaterGap / _loadEarlierGap), the hub's answer placed by the leg; 700 px a viewport
    const win0 = globalThis.window; if (!win0) globalThis.window = {};   // the roads' gate reads two marks of the browser's window
    try {
      const tick = () => new Promise((r) => setTimeout(r, 5)), J = JSON.stringify, NOW = Symbol('never answered');
      const road = (answer, over = {}) => { const list = { scrollHeight: 5000, clientHeight: 700, scrollTop: 0, querySelectorAll: () => [], ...(over.list || {}) }; delete over.list;
        return mk({ _teleported: true, _pinned: false, _windowStart: 0, _gapMinimapActive: true, _messageList: list, _seekSentinel: { isConnected: true, _gapCursor: 6000 }, _gapCursorDown: 6600, _gapBounds: { totalLines: 6600 }, _lastUserScrollAt: Date.now(), said: [], asked: 0,
          _maybeSeekEarlier: ChatView.prototype._maybeSeekEarlier, _maybeSeekLater: ChatView.prototype._maybeSeekLater, _gapQueryBase() { return 'cwd=x&id=y'; }, _beginHistoryLoad() { return () => { }; }, _showHistoryStatus(text, o) { this.said.push(o && o.retry ? 'a retry' : 'said'); }, _cancelForcedScroll() { }, _endResumeSettle() { }, _chooseAim() { },
          _gapFetch() { this.asked++; const a = typeof answer === 'function' ? answer(this.asked) : answer; return a === NOW ? new Promise(() => { }) : Promise.resolve(a); }, ...over }); };
      const EMPTY = { ok: true, data: { fromLine: 6600, toLine: 6600, totalLines: 6600, messages: [] } }, BLANK = { ok: true, data: { fromLine: 6600, toLine: 8600, totalLines: 9000, messages: [] } }, AT_END = { scrollTop: 4300 };
      const spin = (v, dy, n) => { for (let i = 0; i < n; i++) wheel(v, dy); return v._wheelCarry || 0; };
      /** as it was: nothing dropped at a road's end nor at a notch that asks nothing, every notch added to what is kept */
      const BARE = { _carryRoadOver: undefined, _dropUnasked() { }, _addWheelCarry(dir, px) { if (px > 0) { this._wheelCarry = Math.min((this._wheelCarryDir === dir ? this._wheelCarry || 0 : 0) + px, this._carryMost(dir)); this._wheelCarryDir = dir; } } };
      const atEnd = async (bare) => { const v = road((n) => (n === 1 ? EMPTY : NOW), { list: AT_END, ...bare }), kept = spin(v, 300, 12); await tick(); const after = v._wheelCarry || 0, idle = spin(v, 300, 3); v._gapDownIdleUntil = 0; v._wheelCarryAt = Date.now() - 60000; return { kept, after, idle, asked: v.asked, next: spin(v, 40, 1), then: v.asked, drops: v._traces.filter((t) => t.tag === 'wheelCarry:drop' && t.by === 'noPage').length }; };
      const e = await atEnd({}), eR = await atEnd(BARE);
      ok(`unit (E8 unit 8): the wheel spun on at the file's end, whose page comes back empty: nothing stays kept, nor while the road rests; a minute later the text has grown and a notch of 40 px gives the page it asks 40 px (${J(e)})`,
        e.kept === 2800 && e.after === 0 && e.idle === 0 && e.asked === 1 && e.next === 40 && e.then === 2 && e.drops >= 2, J(e));
      ok(`CONTROL (as it was): the same notch hands 2800 px to that page, four viewports of new text passed unseen (${J(eR)})`, eR.after === 2800 && eR.next === 2800 && eR.then === 2, J(eR));
      const failed = async (bare) => { const v = road({ ok: false, data: null }, bare), kept = spin(v, -300, 5); await tick(); const after = v._wheelCarry || 0, waits = spin(v, -300, 5); return { kept, after, waits, asked: v.asked, said: v.said }; };
      const f = await failed({}), fR = await failed(BARE);
      ok(`unit (E8 unit 8): the older page failed: the px that waited for it go with it, and the notches turned before its Retry keep nothing, so the Retry's page lands where the reader is (${J(f)})`, f.kept === 1500 && f.after === 0 && f.waits === 0 && f.asked === 1 && f.said.join() === 'a retry', J(f));
      ok(`CONTROL (as it was): 1500 px wait for whoever asks the next page, and grow to the bound (${J(fR)})`, fR.after === 1500 && fR.waits === 2800, J(fR));
      const held = (bare) => { const v = road(NOW, { _lastStructuralAt: Date.now(), ...bare }), kept = spin(v, -300, 5), asked = v.asked; v._wheelCarryAt = Date.now() - 2000; v._lastStructuralAt = 0; return { kept, asked, next: spin(v, -120, 1), then: v.asked }; };
      const h = held({}), hR = held(BARE);
      ok(`unit (E8 unit 8): a page held back because the view has just moved is asked by the next notch of the same gesture, and what the wheel asked waits for it; another gesture, two seconds later, starts over (${J(h)}; as it was ${J(hR)})`,
        h.kept === 1500 && h.asked === 0 && h.next === 120 && h.then === 1 && hR.next === 1620, J([h, hR]));
      const goesOn = road((n) => (n === 1 ? BLANK : NOW), { list: AT_END }), was = spin(goesOn, 300, 5); await tick(); await tick();
      ok(`unit (E8 unit 8): a road that asks again at once (lines that draw no card, passed) keeps them for its next page (${was} → ${goesOn._wheelCarry}, asked ${goesOn.asked})`, was === 1500 && goesOn._wheelCarry === 1500 && goesOn.asked === 2);
      const P0 = cv.indexOf('  _notePositioning(via) {'), posText = cv.slice(P0, cv.indexOf('\n  }\n', P0)), CLEARS = "    if (via !== 'wheel') this._clearWheelCarry?.(via);", posOf = (text) => new Function('via', text.slice(text.indexOf('{') + 1));
      const moved = (via, text = posText) => { const v = road(NOW); spin(v, -300, 5); posOf(text).call(v, via); return v._wheelCarry || 0; }, ways = ['wheel', 'key', 'touch', 'scrollbar-drag'];
      const m = ways.map((w) => moved(w)), mR = ways.map((w) => moved(w, posText.replace(CLEARS, '')));
      ok(`unit (E8 unit 8): the reader moves the view another way while the page is on its way: a key, a finger, the scrollbar each end what the wheel asked, the wheel itself does not (${J(m)}); CONTROL (the line taken out): the landing would throw them 1500 px back (${J(mR)})`,
        posText.includes(CLEARS) && J(m) === J([1500, 0, 0, 0]) && J(mR) === J([1500, 1500, 1500, 1500]), J([m, mR]));
      const z = road(NOW); handler.call(z, { deltaY: -700, deltaMode: 0, ctrlKey: true });
      ok('unit (E8 unit 8): a pinch, or the wheel with Ctrl held, is the browser\'s zoom: at the top it keeps no px', !z._wheelCarry && z.asked === 1, J([z._wheelCarry, z.asked]));
      // 主开发 r16875 (S1): NOTHING KEPT OUTLIVES ITS GESTURE. The gesture's time is the leg's own: its timers are held, and run when the leg says it has passed
      const GESTURE = Number((cv.match(/const CARRY_GESTURE_MS = (\d+);/) || [])[1]);
      const clocked = (fn) => { const set = globalThis.setTimeout, clear = globalThis.clearTimeout, due = new Map(); let n = 0;
        globalThis.setTimeout = (f, ms, ...a) => { if (ms !== GESTURE) return set(f, ms, ...a); due.set(--n, f); return n; };
        globalThis.clearTimeout = (id) => { if (!due.delete(id)) clear(id); };
        try { return fn(() => { const run = [...due.values()]; due.clear(); for (const f of run) f(); return run.length; }); } finally { globalThis.setTimeout = set; globalThis.clearTimeout = clear; } };
      const landing = (v) => { v._messageList = { ...v._messageList, scrollTop: 4000, scrollHeight: 9000 }; v._traceExpect = () => { }; return v._applyWheelCarry('up', 'gapUp:carry'); };
      const inLock = (over) => clocked((pass) => { const v = road(NOW, { _teleported: false, _loading: true, ...over }), kept = spin(v, -300, 5); v._liftLoadLock(); return { kept, asked: v.asked, timers: pass(), lands: landing(v) }; });
      const lastOne = (over) => clocked((pass) => { const v = road(NOW, { _lastStructuralAt: Date.now(), ...over }), kept = spin(v, -300, 5); return { kept, asked: v.asked, timers: pass(), lands: landing(v) }; });
      const waits = clocked((pass) => { const v = road(NOW), kept = spin(v, -300, 5), first = pass(), second = pass(); return { kept, asked: v.asked, first, second, lands: landing(v) }; });
      const AGELESS = { _carryAged() { } }, g1 = inLock({}), g2 = lastOne({}), g1R = inLock(AGELESS), g2R = lastOne(AGELESS);
      ok(`unit (r16875 S1): px kept with no page asked go when their gesture's time has passed, whoever asks the next page: five notches in the load lock once the first message was reached (${J(g1)}), five held back while the view settles, the last of their gesture (${J(g2)}); CONTROL (no age): 1500 px each at a landing nobody turned the wheel for (${J([g1R.lands, g2R.lands])})`,
        [g1, g2].every((x) => x.kept === 1500 && x.asked === 0 && x.timers === 1 && x.lands === 0) && g1R.lands === 1500 && g2R.lands === 1500, J([g1, g2, g1R, g2R]));
      ok(`unit (r16875 S1): …while a page is on its way they wait for it as long as it takes (${J(waits)})`, waits.kept === 1500 && waits.asked === 1 && waits.first === 1 && waits.second === 1 && waits.lands === 1500, J(waits));
      // 主开发 r16875 (S2): THE NOTCH A CARD'S OWN BLOCK TAKES. 2000 px of text in a block of 300, inside a card of the list; the pointer on a word in it
      const overBlock = (dy, block, over = {}) => {
        const v = road(NOW, { ...over }), was = globalThis.getComputedStyle, list = v._messageList, st = list.scrollTop; let stopped = 0;
        const card = { scrollTop: 0, scrollHeight: 900, clientHeight: 900, parentElement: list }, b = { scrollHeight: 2000, clientHeight: 300, scrollTop: 400, overflowY: 'auto', ...block, parentElement: card };
        globalThis.getComputedStyle = (el) => ({ overflowY: el.overflowY || 'visible' });
        try { handler.call(v, { deltaY: dy, deltaMode: 0, target: { scrollTop: 0, scrollHeight: 20, clientHeight: 20, parentElement: b }, preventDefault() { stopped++; } }); }
        finally { if (was === undefined) delete globalThis.getComputedStyle; else globalThis.getComputedStyle = was; }
        return [v._wheelCarry || 0, v.asked, list.scrollTop - st, stopped]; };
      const FOOT = { list: AT_END }, blocks = { up: overBlock(-700, {}), upAtTop: overBlock(-700, { scrollTop: 0 }), clipped: overBlock(-700, { overflowY: 'hidden' }), down: overBlock(700, {}, FOOT), downAtEnd: overBlock(700, { scrollTop: 1700 }, FOOT),
        landed: overBlock(-700, {}, { _landingFrame: true, list: { scrollTop: 2000 } }), landedPlain: overBlock(-700, { scrollTop: 0 }, { _landingFrame: true, list: { scrollTop: 2000 } }), blind: overBlock(-700, {}, { _innerTakes: () => false }) };
      ok(`unit (r16875 S2): a notch a card's own scrolling block takes keeps nothing for the list's landing, up and down, nor does the page scroll the list by it in a landing's frame; a block at its end, or one that only clips, keeps it as before; CONTROL (the list never asks): 700 px (${J(blocks)})`,
        J(blocks) === J({ up: [0, 1, 0, 0], upAtTop: [700, 1, 0, 0], clipped: [700, 1, 0, 0], down: [0, 1, 0, 0], downAtEnd: [700, 1, 0, 0], landed: [0, 0, 0, 0], landedPlain: [0, 0, -700, 0], blind: [700, 1, 0, 0] }), J(blocks));
      // 主开发 r17651 / r17657: ONE NOTCH, ONCE. The listener is passive: when the page is told of a notch the browser may have moved nothing, all of it or a part. A browser of the leg's own:
      // `moves` scrolls the list as far as it has room, `told` is the scroll event (the listener's two lines), `lands` a page of 6000 px. What a person sees go by, from the first notch to the end,
      // is what they asked for, never more and never less. CONTROL: the two readings of the release (the room as it stands when told; in the landing's frame the whole notch)
      const RELEASE = { _overNotch(dir, px, room) { return this._landingFrame && room >= px ? px : Math.max(0, px - room); } };
      const seenGo = (from, steps, { dir = 'up', over = {}, by: told = handler } = {}) => {
        const up = dir === 'up', at = up ? from : 4300 - from, v = road(NOW, { list: { scrollTop: at }, ...over }), list = v._messageList; let grown = 0, asked = 0;
        const geom = () => { v._geomSeen = { st: Math.round(list.scrollTop), sh: list.scrollHeight, ch: list.clientHeight, t: Date.now() }; }; v._notchMoved(); geom(); v._traceExpect = ChatView.prototype._traceExpect;
        // each writer of the page stamps, then writes; `end` = its task is over (the product reads its own way there, in a microtask)
        const end = () => v._ownWritten(), put = (by, px) => { v._traceExpect(by); list.scrollTop += px; }; let gave = 0;
        const by = (px) => { list.scrollTop = Math.min(Math.max(0, list.scrollTop - (up ? px : -px)), list.scrollHeight - list.clientHeight); };
        const act = { moves: by, notch: (px) => { asked += px; told.call(v, { deltaY: up ? -px : px, deltaMode: 0 }); end(); }, told: () => { v._notchMoved(); geom(); },
          // a page of `page` px, and `cut` px of rows gone at the list's other end: going down they stood above, and the page puts the list's place back by them
          lands: (cut = 0, page = 6000) => { list.scrollHeight += page - cut; if (up) { put('gapUp:reader', page); grown += page; } else if (cut) { put('trimTop:delta', -cut); grown -= cut; } gave = v._wheelCarry || 0; v._applyWheelCarry(dir, up ? 'gapUp:carry' : 'gapDown:carry'); end(); },
          // a row above the reader takes its height (going down: loses it), and the page answers; `grows` = one below, nothing to answer, a stamp all the same
          settles: (px) => { const d = up ? px : -px; list.scrollHeight += d; put('gapUp:settle', d); grown += d; end(); }, grows: (px) => { list.scrollHeight += px; put('runsRestore', 0); end(); },
          waits: (ms) => { const r = v._notchRest; if (r) { r.at -= ms; if (r.cutAt) r.cutAt -= ms; if (r.goesAt) r.goesAt -= ms; } v._geomSeen.t -= ms; }, later: () => act.waits(9999), frame: () => { v._landingFrame = false; }, pinned: (on) => { v._pinned = on; } };
        for (const [what, ...a] of steps) act[what](...a);
        const went = up ? at - (list.scrollTop - grown) : list.scrollTop - grown - at; return { asked, went: Math.round(went * 100) / 100, gave, rest: v._notchRest || null, kept: v._wheelCarry || 0, pages: v.asked }; };
      const ONCE = {
        'nothing moved yet at two notches': [100, [['notch', 300], ['notch', 300], ['moves', 100], ['told'], ['lands']], 600, 500],
        'the whole notch moved': [316, [['moves', 300], ['notch', 300], ['told'], ['lands']], 300, 584],
        'a part moved, the rest behind the landing': [316, [['moves', 100], ['notch', 300], ['told'], ['lands'], ['moves', 200]], 300, 384],
        'a second notch while the first still moves': [316, [['notch', 300], ['moves', 100], ['told'], ['moves', 50], ['notch', 300], ['told'], ['moves', 166], ['told'], ['lands']], 600, 450],
        'three small notches in one frame': [100, [['moves', 90], ['notch', 30], ['notch', 30], ['notch', 30], ['told'], ['lands']], 90, 150],
        'three of them over the edge': [40, [['moves', 40], ['notch', 30], ['notch', 30], ['notch', 30], ['told'], ['lands']], 90, 130],
        'a turn in between': [316, [['moves', 300], ['notch', 300], ['told'], ['moves', -100], ['notch', -100], ['told'], ['moves', 116], ['notch', 300], ['told'], ['lands']], 500, 616],
        'a notch the list never got, and one long after': [300, [['notch', 300], ['later'], ['moves', 300], ['notch', 300], ['told'], ['lands']], 300, 600],
        'the landing\'s own frame, room before it': [316, [['lands'], ['moves', 300], ['notch', 300]], 300, 600],
        'the landing\'s own frame, room for a part': [100, [['lands'], ['moves', 100], ['notch', 300]], 300, 400],
      };
      const once = Object.entries(ONCE).map(([name, [from, steps, want, was]]) => { const up = seenGo(from, steps), down = seenGo(from, steps, { dir: 'down' }), red = seenGo(from, steps, { over: RELEASE }); return { name, want, went: up.went, down: down.went, release: red.went, was }; });
      ok(`unit (r17651): one notch, once, up and down, whatever the browser had moved when the page was told of it: ${once.map((o) => `${o.name} ${o.went} of ${o.want}`).join('; ')}`, once.length === 10 && once.every((o) => o.went === o.want && o.down === o.want), J(once));
      ok(`CONTROL (the release's two readings of the room): each of them goes wrong (${J(once.map((o) => o.release))})`, once.every((o) => o.release === o.was && o.was !== o.want), J(once));
      // 主开发 r19073: THE PAGE'S OWN WRITES ARE NO WAY OF THE BROWSER'S. The browser scrolled the 61 px it was left in a landing's frame, but the landing had set the list 6000 px the other
      // way: they were never taken off, each next notch within 250 ms kept them, and the next page's edge gave them again. TODAY = the two readings of 2.369.464, word for word (REST its constant, which stands)
      const REST = Number((cv.match(/const NOTCH_REST_MS = (\d+);/) || [])[1]), TODAY = {
        _overNotch(dir, px, room) {
          if (!(px > 0)) return 0;
          const st = this._messageList.scrollTop, g = this._geomSeen, now = Date.now(), before = g ? Math.max(0, dir === 'up' ? g.st - st : st - g.st) : 0;
          let rest = this._notchRest;
          if (!rest || rest.dir !== dir || now - Math.max(rest.at, g ? g.t : 0) > REST) rest = this._notchRest = { dir, px: 0, at: now };
          const had = this._landingFrame && room >= px ? (!g ? 0 : dir === 'up' ? g.st : g.sh - g.st - g.ch) : room + before;
          const takes = Math.min(px, Math.max(0, had - rest.px));
          rest.px += takes; rest.at = now;
          return px - takes;
        },
        _notchMoved() {
          const g = this._geomSeen, rest = this._notchRest, st = this._messageList.scrollTop;
          if (g && rest) rest.px = Math.max(0, rest.px - Math.max(0, rest.dir === 'up' ? g.st - st : st - g.st));
        } };
      const turned = (n, px, ms) => Array.from({ length: n }, () => [['waits', ms], ['moves', px], ['notch', px], ['told']]).flat(), PAGE = ['lands', 3000], IN_FRAME = [PAGE, ['notch', 300], ['moves', 61]], AFTER = [['frame'], ['told']];
      const TWICE = {   // [how far from the edge, up and down; the steps; what is asked; what 2.369.464 gave]
        'a notch in a landing\'s frame, then on without a pause to the next page\'s edge': [[61, 61], [...IN_FRAME, ...AFTER, ...turned(20, 300, 100), PAGE], 6300, 6361],
        'the same with the wheel flung': [[61, 61], [...IN_FRAME, ...AFTER, ...turned(20, 300, 5), PAGE], 6300, 6361],
        'a row over the reader settles as a notch is scrolled, then on to the edge': [[2000, 2150], [['moves', 300], ['notch', 300], ['settles', 150], ['told'], ...turned(7, 300, 100), PAGE], 2400, 2550],
        'the same with the edge two notches on': [[500, 650], [['moves', 300], ['notch', 300], ['settles', 150], ['told'], ...turned(2, 300, 100), PAGE], 900, 1050],
        'it settles before the notch, at the edge': [[200, 350], [['settles', 150], ['moves', 300], ['notch', 300], ['told'], PAGE], 300, 400],
      };
      const goes = ([from, steps], over) => [seenGo(from[0], steps, { over }).went, seenGo(from[1], steps, { dir: 'down', over }).went];
      const own = Object.entries(TWICE).map(([name, s]) => ({ name, want: s[2], was: s[3], went: goes(s), today: goes(s, TODAY) }));
      ok(`unit (r19073): the browser's scroll is told from the page's own writes, up and down, and nothing is given a second time: ${own.map((o) => `${o.name} ${o.went[0]} of ${o.want}`).join('; ')}`, own.length === 5 && own.every((o) => o.went.every((x) => x === o.want)), J(own));
      ok(`CONTROL (2.369.464): each of them goes further than the wheel (${J(own.map((o) => o.today))})`, own.every((o) => o.today.every((x) => x === o.was) && o.was > o.want), J(own));
      // A TRACKPAD: 130 steps of 2 px on a list that stands at a part of a px; noted in whole px each step left 0.4 behind
      const PAD = [[240.4, 240.4], [...turned(130, 2, 8), PAGE]], pad = [goes(PAD), goes(PAD, TODAY)];
      ok(`unit (r19073): a trackpad's small steps leave nothing behind (${J(pad[0])} of 260); CONTROL (2.369.464, the place in whole px): ${J(pad[1])}`, J(pad) === '[[260,260],[270.4,270.4]]', J(pad));
      // A BROWSER THAT SCROLLS A NOTCH OVER SOME FRAMES. No write of the page's, or one that moves nothing (a stamp, a row that grows below): what it still has to do is known for as long as it takes. Over a write that moves
      // the list it goes on, which is seen where no notch comes between, or it stops there. Each scene [how far from the edge, the steps], what it comes to, and the red copy that says otherwise
      const NOTE = ChatView.prototype._notchMoved, noting = (then) => ({ _notchMoved() { then.call(this, () => NOTE.call(this)); } });
      const SOFT = [[790, 790], [['notch', 300], ['moves', 120], ['told'], ['waits', 60], ['moves', 100], ['notch', 300], ['told'], ['waits', 60], ['moves', 180], ['told'], ['waits', 60], ['moves', 100], ['notch', 300], ['told'], ['waits', 60], ['moves', 200], ['told'], ['waits', 60], ['moves', 100], ['told'], PAGE]];
      const LINE = [['notch', 300], ['moves', 120], ['grows', 40], ['told'], ...turned(6, 300, 60), ['moves', 80], PAGE], FROM40 = [2000, 2040], STOPS = [['notch', 300], ['moves', 120], ['told'], PAGE, ...AFTER];
      const TIME = {
        'a line that comes in below doubts nothing': [[2000], LINE, 2100, noting(function (go) { go(); const n = this._notchRest; if (n && n.px > 0) { if (!n.cut) n.cutAt = Date.now(); n.cut = n.px; } }), 2000],
        'a row settles, and it is seen to go on': [FROM40, [['notch', 300], ['moves', 120], ['settles', 40], ['told'], ['waits', 16], ['moves', 60], ['told'], ...turned(6, 300, 60), ['moves', 120], PAGE], 2100, noting(function (go) { if (this._notchRest) this._notchRest.turned = true; go(); }), 2040],
        'a row settles, and a notch comes in each frame: what was left is given up, no more': [[1560, 1600], [['notch', 300], ['moves', 120], ['settles', 40], ['told'], ['waits', 60], ['moves', 380], ['notch', 300], ['told'], ...turned(3, 300, 60), ...turned(1, 300, 80), PAGE], 1700, noting(function (go) { const n = this._notchRest, c = n ? n.cut : 0; go(); if (n && n.cut < c) n.cut = c; }), 1620],
        'a short page lands meanwhile and it goes on': [[100, 100], [['notch', 300], ['lands', 0, 250], ...AFTER, ['waits', 16], ['moves', 60], ['notch', 300], ['told'], ['moves', 90], ['told'], ['lands', 0, 250]], 600, null, null],
        'the page scrolls a part of the notch itself in the landing\'s frame': [[100, 100], [['lands', 0, 350], ['notch', 300], ...AFTER, ['waits', 16], ['moves', 60], ['notch', 300], ['told'], ['moves', 190], ['told'], ['lands', 0, 250]], 600, { _ownWrite() { if (/_traceExpect/.test(String(new Error().stack).split('\n')[2])) ChatView.prototype._ownWrite.call(this); } }, 500],
        'it stops at a landing: the 180 px it dropped are not given at the next edge': [[800, 800], [...STOPS, ...turned(23, 300, 100), PAGE], 7020, noting(function (go) { go(); if (this._notchRest) this._notchRest.cut = 0; }), 7200],
        '…nor where a row settles at every notch behind it': [[800], [...STOPS, ...Array.from({ length: 23 }, () => [['waits', 100], ['moves', 300], ['notch', 300], ['settles', 10], ['told']]).flat(), PAGE], 7020, noting(function (go) { go(); if (this._notchRest) this._notchRest.cutAt = Date.now(); }), 7200],
        'turned up from a pinned view as its end is written': [FROM40, [['pinned', true], ['settles', 40], ['moves', 300], ['notch', 300], ['told'], ['pinned', false], ...turned(6, 300, 60), PAGE], 2100, noting(function (go) { const was = this._pinned; this._pinned = false; go(); this._pinned = was; }), 2140],
      };
      const both = (from, steps, over) => from.map((n, i) => seenGo(n, steps, { dir: i ? 'down' : 'up', over }).went), soft = both(...SOFT);
      const time = Object.entries(TIME).map(([name, [from, steps, want, red, was]]) => ({ name, want, went: both(from, steps), red: red ? both(from, steps, red) : null, was }));
      ok(`unit (r19073): a scroll that takes its time, three notches one into the other: ${J(soft)} of 900; and with the page writing meanwhile: ${time.map((o) => `${o.name} ${o.went[0]}`).join('; ')}`, J(soft) === '[900,900]' && time.length === 8 && time.every((o) => o.went.every((x) => x === o.want)), J([soft, time]));
      const shortWas = both(...TIME['a short page lands meanwhile and it goes on'].slice(0, 2), TODAY)[1];
      ok(`RED (each rule taken out by itself): ${time.filter((o) => o.red).map((o) => `${o.red[0]} for ${o.want}`).join('; ')}; the short page going down, by 2.369.464: ${shortWas} for 600`, time.filter((o) => o.red).length === 7 && time.every((o) => !o.red || (o.red.every((x) => x === o.was) && o.was !== o.want)) && shortWas === 500, J([time, shortWas]));
      // 主开发 r19125: THE ROOM READ IS LONG ENOUGH AND YET SPOKEN FOR: the notch before still moves the list, so the edge is met within this one. What is left over is kept, and no page is asked by it: the scroll that runs asks
      // near the edge. RED (the listener of before): it is lost. Only where the list is SEEN to move: notches turned over a card's own block that is at its end never reach the list, 900 px away from its edge; RED (not asked): 540 px kept
      const FAR = new Function('e', anchored(body, '} else if (over > 0 && this._notchGoes() && ', '} else if (false && ', 'what is left over far from the edge')), EATEN = Array.from({ length: 12 }, () => [['notch', 120], ['waits', 80]]).flat();
      const TOLD = { _notchGoes: () => true }, far = (n, steps, o) => ['up', 'down'].map((dir) => { const s = seenGo(n, steps, { dir, ...o }); return [s.went, s.kept, s.pages]; });
      // …the first of them while the list still moves by the notch before; and a row that settles in between: nobody knows whether the list goes on, so nothing is kept on that word
      const BEHIND = [['notch', 300], ['moves', 200], ['told'], ['waits', 60], ['notch', 120], ['moves', 100], ['told'], ...Array.from({ length: 11 }, () => [['waits', 80], ['notch', 120]]).flat()];
      const CUT = [['notch', 300], ['moves', 120], ['settles', 10], ['told'], ['waits', 60], ['moves', 100], ['notch', 300], ['notch', 300]];
      const spoken = { third: far(800, SOFT[1]), thirdRed: far(800, SOFT[1], { by: FAR }), eaten: far(900, EATEN), eatenRed: far(900, EATEN, { over: TOLD }), behind: far(1200, BEHIND), behindRed: far(1200, BEHIND, { over: TOLD }), cut: far(800, CUT), cutRed: far(800, CUT, { over: { _notchGoes() { return this._notchRest.goesAt > 0; } } }), unseen: far(500, [['notch', 300], ['notch', 300], ['moves', 500], ['told'], PAGE]) };
      ok(`unit (r19125): a notch that meets the edge behind one that still moves the list keeps what the browser has no room for, up and down, and asks no page itself ([went, kept, pages] ${J(spoken.third)} of 900; RED ${J(spoken.thirdRed)}); twelve notches that never reach the list keep nothing (${J(spoken.eaten)}, ${J(spoken.behind)}; RED ${J(spoken.eatenRed)}); nor does one behind a row that settled (${J(spoken.cut)}; RED ${J(spoken.cutRed)}); two before the list is seen to move at all: as it was (${J(spoken.unseen)} of 600)`,
        J(spoken) === J({ third: [[900, 0, 0], [900, 0, 0]], thirdRed: [[800, 0, 0], [800, 0, 0]], eaten: [[0, 0, 0], [0, 0, 0]], eatenRed: [[0, 540, 0], [0, 540, 0]], behind: [[300, 0, 0], [300, 0, 0]], behindRed: [[300, 540, 0], [300, 540, 0]], cut: [[220, 0, 0], [220, 0, 0]], cutRed: [[220, 90, 0], [220, 100, 0]], unseen: [[500, 0, 0], [500, 0, 0]] }), J(spoken));
      // A FINGER HAS NO NOTCHES: the list goes as far as it goes and nothing is noted. A TAB HIDDEN before the landing's frame draws none: the page's own way is read in a microtask, which needs no frame, and is there when the tab is shown
      const finger = seenGo(1000, [['moves', 300], ['told'], ['lands'], ['moves', 200], ['frame'], ['told']]), away = seenGo(61, [...IN_FRAME, ['waits', 5000], ...AFTER, ...turned(20, 300, 100), PAGE]);
      const task = await (async () => { const v = road(NOW, { list: { scrollTop: 61 } }); v._traceExpect = ChatView.prototype._traceExpect; v._traceExpect('gapUp:reader'); v._messageList.scrollTop += 6000; v._traceExpect('gapUp:carry'); v._messageList.scrollTop -= 239; const at = v._ownMove || 0; await null; await null;
        v._messageList.scrollTop -= 61; const then = v._ownMove; v._pinned = true; v._traceExpect('fsb'); v._messageList.scrollTop += 500; await null; await null; return [at, then, v._ownMove]; })();
      ok(`unit (r19073): a finger's 500 px are 500 and leave no note (${J([finger.went, finger.rest])}); a landing's two writes are one way of the page's own, read as its task ends, the browser's 61 behind it are not in it, and a pinned view's are not read (${J(task)}); a tab hidden for five seconds before the landing's frame: ${away.went} of ${away.asked}`,
        finger.asked === 0 && finger.went === 500 && finger.rest === null && J(task) === '[0,5761,5761]' && away.went === 6300, J([finger, task, away]));
      const top0 = seenGo(0, [['lands'], ['notch', 300]]), waits0 = (over) => { let px = null; const v = road(NOW, { list: { scrollTop: 16 }, _geomSeen: { st: 316, sh: 5000, ch: 700, t: Date.now() }, _hasEarlier: () => false, _startUnknown: () => true, _awaitStart(n) { px = n; }, ...over }); handler.call(v, { deltaY: -300, deltaMode: 0 }); return px; };
      ok(`unit (r17651): a notch at the very top in the landing's frame is the page's whole (${top0.went}); one that waits for the conversation's start waits with what the browser could not scroll (${waits0({})}; CONTROL ${waits0(RELEASE)})`, top0.went === 300 && waits0({}) === 0 && waits0(RELEASE) === 284, J([top0, waits0({}), waits0(RELEASE)]));
      ok('the scroll listener tells it before it notes the new place, so the way the list went is read off both', gateOf(/this\._notchMoved\?\.\(\);\n\s*const \{ scrollTop, scrollHeight, clientHeight \} = this\._messageList;\n\s*this\._geomSeen = \{/.test(cv)));
      // 主开发 r16875 (S3): A PAGE'S MARK IS ITS OWN ASK'S. A page asked before a jump comes home after it, with a newer one on its way
      const RedSeek = await (async () => { const { installChatSeek } = await import(mutantCopies('trim-guard-seek', REPO).write('src/lib/chat-view-seek.js',
        anchored(anchored(anchored(sk, 'if (markerEl._gapLoading === mine) markerEl._gapLoading = false;', 'markerEl._gapLoading = false;', 'the mark up'), 'if (this._gapDownLoading === mine) this._gapDownLoading = false;', 'this._gapDownLoading = false;', 'the mark down'),
          'seedOut = seedLine != null && seedLine - list.scrollTop > list.clientHeight;', 'seedOut = false;', 'the seed line'),
          'seek-red')); class Red extends ChatView { } installChatSeek(Red); return Red.prototype; })();
      const NONE = { ok: true, data: { fromLine: 4000, toLine: 6000, totalLines: 9000, messages: [] } };
      const crossed = async (proto) => { let home = null; const v = Object.setPrototypeOf(road((n) => (n === 1 ? new Promise((r) => { home = r; }) : NOW), { _installSeekSentinel() { return this._seekSentinel; }, _setStableHeights() { }, _hideHistoryStatus() { } }), proto);
        spin(v, -300, 2); v._resetGapAfterJump(); v._teleported = true; v._seekSentinel._gapCursor = 3000;   // the jump, and the part it drew
        const kept = spin(v, -300, 5), asked = v.asked; home(NONE); await tick(); await tick(); const after = v._wheelCarry || 0; spin(v, -300, 1); return { kept, asked, after, then: v.asked }; };
      const beside = async (proto) => { let home = null; const v = Object.setPrototypeOf(road((n) => (n === 1 ? new Promise((r) => { home = r; }) : NOW), { list: AT_END }), proto);
        spin(v, 300, 1); v._loadLaterGap(); const kept = spin(v, 300, 4), asked = v.asked; home({ ok: false, data: null }); await tick(); await tick(); return { kept, asked, after: v._wheelCarry || 0 }; };
      const c1 = await crossed(ChatView.prototype), c2 = await beside(ChatView.prototype), c1R = await crossed(RedSeek), c2R = await beside(RedSeek);
      ok(`unit (r16875 S3): the answer of a page asked before a jump leaves the page asked after it its mark: the px that wait for it stay and it is not asked twice (${J(c1)}); a newer page's Retry beside one still out alike (${J(c2)}); RED (the mark taken by whichever comes home): ${J([c1R, c2R])}`,
        J(c1) === J({ kept: 1500, asked: 2, after: 1500, then: 2 }) && J(c2) === J({ kept: 1500, asked: 2, after: 1500 }) && c1R.after === 0 && c1R.then === 3 && c2R.after === 0, J([c1, c2, c1R, c2R]));
      // 主开发 r16875 (S4): the other ends of a page by line, each by the page's own road
      const endOf = async (dy, answer, over = {}, meanwhile = null) => { let home = null; const v = road((n) => (n === 1 ? new Promise((r) => { home = r; }) : NOW), over), kept = spin(v, dy, 5); meanwhile?.(v); home(answer); await tick(); await tick(); return [kept, v._wheelCarry || 0, v.asked]; };
      const FAIL = { ok: false, data: null }, LIVE = { _teleported: false, _gapBounds: { tailStartLine: 6000, totalLines: 9000 } }, ends = {
        stale: await endOf(-300, NONE, {}, (v) => { v._seekSentinel._gapEpoch = 1; }), newerFailed: await endOf(300, FAIL, { list: AT_END }),
        firstOfALiveView: await endOf(-300, FAIL, { ...LIVE, _seekSentinel: { isConnected: true, _gapCursor: null } }),
        askedAgain: await endOf(-300, { ok: true, data: { refused: 'file-moved', file: 'f-2', tailStartLine: 6000 } }, { ...LIVE, _messages: [{ id: 's:m:1', uuid: 'f1000000-0000-4000-8000-000000000042' }] }) };
      ok(`unit (r16875 S4): a page dropped as stale, a newer page that failed and the first older page of an ordinary view that failed leave nothing kept; a road up that asks again one task later (its file moved) keeps it for that page ([kept, after, pages asked] ${J(ends)})`,
        J(ends) === J({ stale: [1500, 0, 1], newerFailed: [1500, 0, 1], firstOfALiveView: [1500, 0, 1], askedAgain: [1500, 1500, 2] }), J(ends));
      // …and THE SETTLE WATCH'S LINE: twelve rows of 400 px, the card read before the landing at 4000
      const settled = (proto, { at, row, top = 0, folded = null }) => { const RO = globalThis.ResizeObserver; globalThis.ResizeObserver = class { observe() { } unobserve() { } disconnect() { } };
        try {
          const rows = Array.from({ length: 12 }, () => ({ isConnected: true, offsetHeight: 400, children: [], getElementsByTagName: () => [], get offsetTop() { return rows.slice(0, rows.indexOf(this)).reduce((n, r) => n + r.offsetHeight, 0); } }));
          const list = { scrollTop: at, clientHeight: 700, children: rows, style: {}, addEventListener() { }, removeEventListener() { } }; for (const r of rows) r.parentNode = r.offsetParent = list;
          const v = Object.assign(Object.create(proto), { _messageList: list, _trace() { }, _traceExpect() { } }); if (folded != null) Object.defineProperties(rows[10], { offsetTop: { value: 0 }, offsetParent: { value: null } }); v._watchGapSettle({ el: rows[10], top }, folded != null ? rows[folded] : rows[10]);
          rows[row].offsetHeight += 258; v._gapSettle.flush(); const moved = list.scrollTop - at; v._stopGapSettle('leg'); return moved;
        } finally { if (RO === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = RO; } };
      const P = ChatView.prototype, OUT = { at: 1400, row: 7 }, sets = { under: settled(P, OUT), above: settled(P, { at: 1400, row: 1 }), inView: settled(P, { at: 3600, row: 9 }), underRed: settled(RedSeek, OUT) };
      ok(`unit (r16875 S4): the landing gave back more than the view's height: a row growing UNDER the view, over the card read before it, moves nothing on the screen; one above the view is answered; with that card still in the view, the row over it is answered as before. RED (the line of that card kept): the screen moves 258 px (${J(sets)})`,
        J(sets) === J({ under: 0, above: 258, inView: 258, underRed: 258 }), J(sets));
      // …A CARD THAT STANDS BELOW THE VIEW'S TOP IS READ FROM ITS OWN TOP: asked at the very top, it stood 60 px under it (the road's row, the list's
      // edge), and the card right over it ended below a line 60 px above it. The same for the head a card was folded into by that page
      const RedLine = await (async () => { const { installChatSeek } = await import(mutantCopies('trim-guard-line', REPO).write('src/lib/chat-view-seek.js',
        anchored(sk, 'stand.offsetTop - (stand === reader.el ? Math.min(0, reader.top) : 0)', 'reader.el.offsetTop - reader.top', 'the line above the card'), 'line-red')); class Red extends ChatView { } installChatSeek(Red); return Red.prototype; })();   // stale-pins: kept — the red copy's own text
      const EDGE = { at: 3500, row: 9, top: 60 }, HEAD = { at: 3100, row: 8, top: 60, folded: 9 }, over = { edge: settled(P, EDGE), itself: settled(P, { ...EDGE, row: 10 }), deep: settled(P, { at: 4100, row: 10, top: -100 }), head: settled(P, HEAD), edgeRed: settled(RedLine, EDGE), headRed: settled(RedLine, HEAD) };
      ok(`unit: a picture that loads in the card right over the one being read, before any scroll, leaves what is read where it stands (the list goes 258 px with it), also where that card was folded into a run's head by the page; the card itself growing moves nothing. RED (the line as far above the card as it stood under the view's top; a folded card's own place): not answered (${J(over)})`,
        J(over) === J({ edge: 258, itself: 0, deep: 0, head: 258, edgeRed: 0, headRed: 0 }), J(over));
      // 主开发 r17666: A NOTCH IN THE LANDING's OWN FRAME, WHICH THE PAGE SCROLLS ITSELF, LEAVES THE LINE WHERE THE LANDING PUT IT. The real wheel listener over the same twelve rows: the view at 3700, the card read
      // before the landing at 4000, the row right over it grows. `rest`: what the browser adds of the same notch; `plain`: a notch after that frame, which the browser scrolls (the line is the view's top before it, as ever)
      const RedNotch = await (async () => { const { installChatSeek } = await import(mutantCopies('trim-guard-notch', REPO).write('src/lib/chat-view-seek.js',
        anchored(sk, '        fr.at += d; if (rebaseQueued) stW += d; fr.moved = performance.now();\n', '        return;\n', 'the notch told'), 'notch-red')); class Red extends ChatView { } installChatSeek(Red); return Red.prototype; })();
      const inFrame = (proto, { px = 300, row = 9, rest = 0, plain = false }) => { const RO = globalThis.ResizeObserver, was = Object.getOwnPropertyDescriptor(performance, 'now'); globalThis.ResizeObserver = class { observe() { } unobserve() { } disconnect() { } };
        try {
          Object.defineProperty(performance, 'now', { configurable: true, value: () => 5000 });   // one frame: the clock stands
          const rows = Array.from({ length: 12 }, () => ({ isConnected: true, offsetHeight: 400, children: [], getElementsByTagName: () => [], get offsetTop() { return rows.slice(0, rows.indexOf(this)).reduce((n, r) => n + r.offsetHeight, 0); } }));
          const list = { scrollTop: 3700, clientHeight: 700, get scrollHeight() { return rows.reduce((n, r) => n + r.offsetHeight, 0); }, children: rows, style: {}, addEventListener() { }, removeEventListener() { } }; for (const r of rows) r.parentNode = r.offsetParent = list;
          const v = Object.assign(Object.create(proto), { _messageList: list, _canPaginate: true, _landingFrame: true, _geomSeen: { st: rest, sh: 700, ch: 700, t: Date.now() }, _listZoom: () => 1, _innerTakes: () => false, _trace() { }, _traceExpect() { } }); v._watchGapSettle({ el: rows[10], top: 0 }, rows[10]);
          if (plain) list.scrollTop -= px; else handler.call(v, { deltaY: -px, deltaMode: 0 });
          list.scrollTop -= rest; const at = list.scrollTop; rows[row].offsetHeight += 258; v._gapSettle.flush(); const moved = list.scrollTop - at; v._stopGapSettle('leg'); return [3700 - at, moved];
        } finally { if (was) Object.defineProperty(performance, 'now', was); else delete performance.now; if (RO === undefined) delete globalThis.ResizeObserver; else globalThis.ResizeObserver = RO; } };
      const OWN = {}, ln = { own: inFrame(P, OWN), rest: inFrame(P, { rest: 100 }), itself: inFrame(P, { row: 10 }), out: inFrame(P, { px: 500 }), above: inFrame(P, { px: 500, row: 7 }), plain: inFrame(P, { plain: true }), ownRed: inFrame(RedNotch, OWN) };
      ok(`unit (r17666): the page scrolls a notch itself in the landing's frame, and the row over the card read before it then takes its height: the list goes along with it, also where the browser had room for a part of the notch; the card itself growing moves nothing, nor does that row once the notch took the card out of the view, where a row above the view is answered; a notch after that frame as ever. RED (the watch not told): not answered ([the notch, the answer] ${J(ln)})`,
        J(ln) === J({ own: [300, 258], rest: [300, 258], itself: [300, 0], out: [500, 0], above: [500, 258], plain: [300, 0], ownRed: [300, 0] }), J(ln));
    } finally { if (!win0) delete globalThis.window; }
    v = mk({}); wheel(v, -700); wheel(v, 120);
    ok('unit: a reversal clears the carry and says so', !v._wheelCarry && v._wheelCarryDir === null && verdictOf(v._traces.some((t) => t.tag === 'wheelCarry:clear' && t.why === 'reversal')));
    v = mk({ _pinned: false, _messageList: { scrollTop: 4200, scrollHeight: 5000, clientHeight: 700 } }); wheel(v, 700);
    ok('unit: the down mirror — a 700 px wheel-down with 100 px of room below carries 600 and fires _extendBottom', v._wheelCarry === 600 && v._wheelCarryDir === 'down' && v.calls.join() === 'extendBottom');
    v = mk({ _pinned: false, _windowEnd: 3201, _messageList: { scrollTop: 4200, scrollHeight: 5000, clientHeight: 700 } }); wheel(v, 700);
    ok('unit: …and at the live tail (windowEnd = total) the down branch fires nothing', v.calls.length === 0);
    v = mk({ _windowStart: 0, _gapMinimapActive: true, _seekSentinel: { isConnected: true, _gapCursor: null } }); wheel(v, -700);
    ok('unit: with the registered tail exhausted (a huge session, its seek sentinel short of line 0) the crossing notch is carried into the SEEK path (_maybeSeekEarlier consumes it at the slab landing)', v._wheelCarry === 468 && v.calls.join() === 'seekEarlier');
    // inc-mvl02dkn-gop0 (the owner's chat, from the bundle): a LIVE chat at its conversation's start — window 0 … 37,
    // one screen (st 0, sh 818 = ch 818), pinned — and six wheel-ups at the top (the capture's carry 100 … 818, then unpinned).
    const atStart = (over) => mk({ _windowStart: 0, _windowEnd: 37, _total: 37, _messageList: { scrollTop: 0, scrollHeight: 818, clientHeight: 818 }, ...over });
    v = atStart({}); for (let i = 0; i < 6; i++) wheel(v, -100);
    ok(`unit: nothing earlier (window 0 … 37, one screen): six wheel-ups at the top page nothing, carry nothing and KEEP the pin (${v.calls} · carry ${v._wheelCarry || 0} · pin ${v._pinned})`,
      v.calls.length === 0 && !v._wheelCarry && !v._wheelCarryDir && v._pinned === true && !v._traces.some((t) => t.tag === 'unpin' || t.tag === 'wheelTop'));
    ok('unit: …and say «No earlier messages» ONCE (one noEarlier trace for six notches)', v._traces.filter((t) => t.tag === 'noEarlier').length === 1);
    v = atStart({ _gapMinimapActive: true, _seekSentinel: { isConnected: true, _gapCursor: 0 } }); wheel(v, -100);
    ok('unit: a huge session whose seek reached line 0 has nothing earlier either', v.calls.length === 0 && v._pinned === true);
    v = atStart({ _windowStart: 4 }); wheel(v, -100);
    ok('unit: CONTROL — with four messages above the window the same notch unpins (traced `unpin` {why: wheelUp}) and pages', v.calls.join() === 'extendTop' && v._pinned === false && verdictOf(v._traces.some((t) => t.tag === 'unpin' && t.why === 'wheelUp')));
    v = atStart({ _messageList: { scrollTop: 1200, scrollHeight: 2018, clientHeight: 818 } }); wheel(v, 100);
    ok('unit: at the live tail a wheel-down carries nothing and pages nothing (the capture\'s 46 wheelBottom carry:818 traces)', v.calls.length === 0 && !v._wheelCarry && !v._traces.some((t) => t.tag === 'wheelBottom'));
  }
  // (c) _applyWheelCarry, EXECUTED
  {
    const mk = (over) => Object.assign(Object.create(ChatView.prototype), { _messageList: { scrollTop: 720, scrollHeight: 5000, clientHeight: 700 }, _pinned: false, _wheelCarry: 468, _wheelCarryDir: 'up', _traces: [], _trace(tag, d) { this._traces.push({ tag, ...d }); }, _by: null, _traceExpect(by) { this._by = by; }, ...over });
    let v = mk({}); let r = v._applyWheelCarry('up', 'extendTop:carry');
    ok(`unit: the landing applies the carried 468 px upward (st 720 → ${v._messageList.scrollTop}), stamps the author, traces wheelCarry, consumes the carry`,
      r === 468 && v._messageList.scrollTop === 252 && v._by === 'extendTop:carry' && v._wheelCarry === 0 && verdictOf(v._traces.some((t) => t.tag === 'wheelCarry' && t.dir === 'up' && t.px === 468 && t.by === 'extendTop:carry')));
    v = mk({ _messageList: { scrollTop: 100, scrollHeight: 5000, clientHeight: 700 } }); r = v._applyWheelCarry('up', 'x');
    ok('unit: bounded by the room the landing produced (100 px above → 100 applied)', r === 100 && v._messageList.scrollTop === 0);
    v = mk({ _pinned: true }); r = v._applyWheelCarry('up', 'x');
    ok('unit: never upward while pinned — the carry is consumed anyway', r === 0 && v._messageList.scrollTop === 720 && v._wheelCarry === 0);
    v = mk({ _wheelCarryDir: 'down', _wheelCarry: 300 }); r = v._applyWheelCarry('down', 'gapDown:carry');
    ok('unit: the down mirror scrolls further down, bounded by the room below', r === 300 && v._messageList.scrollTop === 1020);
    v = mk({}); r = v._applyWheelCarry('down', 'x');
    ok('unit: a carry in the OTHER direction applies nothing and is consumed', r === 0 && v._wheelCarry === 0 && v._messageList.scrollTop === 720);
    v = mk({ _messageList: { scrollTop: 100, scrollHeight: 5000, clientHeight: 700 } }); r = v._applyWheelCarry('up', 'x', { keepRest: true });
    ok('unit (r1b): a grow loop\'s pass (keepRest) with 100 px of room applies 100 and KEEPS the other 368 for its next pass', r === 100 && v._messageList.scrollTop === 0 && v._wheelCarry === 368 && v._wheelCarryDir === 'up');
    v = mk({ _messageList: { scrollTop: 0, scrollHeight: 700, clientHeight: 700 } }); r = v._applyWheelCarry('up', 'x', { keepRest: true });
    ok('unit (r1b): …a ROOM-LESS pass (band 0: no scroll range) applies nothing and keeps all of it, no wheelCarry trace', r === 0 && v._wheelCarry === 468 && !v._traces.some((t) => t.tag === 'wheelCarry'));
    v = mk({ _wheelCarry: 1868 }); r = v._applyWheelCarry('up', 'gapUp:carry');
    ok('unit (E8 unit 8): a page by line gives back what waited for it, bounded by its room (720 px above → 720 of 1868), and nothing is left for a later landing', r === 720 && v._wheelCarry === 0);
    v = mk({ _wheelCarry: 1868, _messageList: { scrollTop: 4000, scrollHeight: 5000, clientHeight: 700 } }); r = v._applyWheelCarry('up', 'gapUp:carry'); const back = mk({ _wheelCarry: 1868, _messageList: { scrollTop: 4000, scrollHeight: 5000, clientHeight: 700 } }), r2 = back._applyWheelCarry('up', 'extendTop:carry', { keepRest: true });
    ok('unit (E8 unit 8): …whole where it has the room (1868 px up); the same px kept for a page by line that the hub sent back to the window\'s own road give back one viewport there (700) and leave no rest', r === 1868 && v._messageList.scrollTop === 2132 && r2 === 700 && back._wheelCarry === 0 && back._messageList.scrollTop === 3300);
    v = mk({ _wheelCarry: 2800, _messageList: { scrollTop: 4000, scrollHeight: 5000, clientHeight: 200 } }); r = v._applyWheelCarry('up', 'gapUp:carry');
    ok(`unit (E8 unit 8): the window made small meanwhile: four viewports of it as it is NOW (${r} of 2800), the rest dropped and said`, r === 800 && v._wheelCarry === 0 && v._traces.some((t) => t.tag === 'wheelCarry:drop' && t.px === 2000));
    v = mk({ _pinned: true }); r = v._applyWheelCarry('up', 'x', { keepRest: true });
    ok('unit (r1b): …never while pinned, keepRest or not — the carry goes', r === 0 && v._wheelCarry === 0);
    v = mk({ _wheelCarry: 368 }); v._dropWheelCarry('up', 'extendTop:end');
    ok('unit (r1b): the loop\'s end drops what no pass applied and says so (wheelCarry:drop, the px, the author)', v._wheelCarry === 0 && verdictOf(v._traces.some((t) => t.tag === 'wheelCarry:drop' && t.px === 368 && t.by === 'extendTop:end')));
    v = mk({ _wheelCarryDir: 'down', _wheelCarry: 300 }); v._dropWheelCarry('up', 'extendTop:end');
    ok('unit (r1b): …and never a carry of the other direction', v._wheelCarry === 300 && !v._traces.length);
  }
  // (d) the stale carry: a chosen destination clears it
  {
    const v = Object.assign(Object.create(ChatView.prototype), { _wheelCarry: 300, _wheelCarryDir: 'up', _wheelPending: 'up', _traces: [], _trace(tag, d) { this._traces.push({ tag, ...d }); }, _cancelForcedScroll() {}, _endResumeSettle() {} });
    v._noteUserNav('jumpToBottom');
    ok('unit: _noteUserNav clears the carry, its direction and the pending arm (the stale probe {c:0, d:"up"} survived the scroll-to-bottom button before)',
      v._wheelCarry === 0 && v._wheelCarryDir === null && v._wheelPending === null && verdictOf(v._traces.some((t) => t.tag === 'wheelCarry:clear' && t.why === 'jumpToBottom' && t.px === 300)));
    v._noteUserNav('minimap');
    ok('unit: …and clearing nothing traces nothing', v._traces.filter((t) => t.tag === 'wheelCarry:clear').length === 1);
  }
  // (e) the ring's seq across the splice
  {
    const v = Object.assign(Object.create(ChatView.prototype), {});
    for (let i = 0; i < 650; i++) v._trace('x', { i });
    const r = v._traceRing, mark = 500; // an INDEX mark taken at entry 500, before the splice at 601 (600→400, then 49 more)
    ok(`unit: after 650 entries the ring holds ${r.length} (449) with seq 202…650; the index mark 500 reads ${r.slice(mark).length} entries (blind), the seq mark reads ${r.filter((e) => e.seq > mark).length} (150)`,
      r.length === 449 && r[0].seq === 202 && r[r.length - 1].seq === 650 && r.slice(mark).length === 0 && r.filter((e) => e.seq > mark).length === 150 && v._traceSeq === 650);
  }
  // (f) THE GAP SLAB IS DROPPED BY THE TOP TRIM when the window leaves message 0
  {
    const CH = 790;
    const fakeList = ({ ch = CH, st = 0, cards }) => {
      const list = { children: [], clientHeight: ch, scrollTop: st };
      for (const c of cards) {
        const el = {
          dataset: c.id ? { msgId: c.id } : {}, _isSeekSentinel: !!c.sentinel, _gap: !!c.gap, isConnected: true,
          classList: { contains: (k) => (k === 'chat-msg' && !c.sentinel) || (k === 'chat-gap-msg' && !!c.gap) },
          get offsetParent() { return {}; }, get offsetHeight() { return c.h; },
          get offsetTop() { let y = 0; for (const x of list.children) { if (x === this) return y; y += x.offsetHeight; } return 0; },
          remove() { this.isConnected = false; const i = list.children.indexOf(this); if (i >= 0) list.children.splice(i, 1); },
        };
        list.children.push(el);
      }
      Object.defineProperty(list, 'scrollHeight', { get() { let h = 0; for (const x of list.children) h += x.offsetHeight; return Math.max(h, ch); } });
      // selector-aware: the trim asks for non-gap cards, the drop for gap cards
      list.querySelectorAll = (sel = '') => list.children.filter((x) => !x._isSeekSentinel && (/:not\(\.chat-gap-msg\)/.test(sel) ? !x._gap : /\.chat-gap-msg/.test(sel) ? x._gap : true));
      return list;
    };
    const build = () => { const cards = [{ sentinel: true, h: 1 }]; for (let i = 0; i < 30; i++) cards.push({ id: 'g' + i, h: 100, gap: true }); for (let i = 0; i < 400; i++) cards.push({ id: 'c' + i, h: 100 }); return cards; };
    const mkView = (list, over = {}) => Object.assign(Object.create(ChatView.prototype), {
      _messageList: list, _elements: new Map(), _renderedMsgIds: new Set(), _messages: [], _windowStart: 0, _windowEnd: 400, _total: 3785, _pinned: false, _teleported: false, _traces: [],
      _seekSentinel: { _gapCursor: 5000, _gapAnchor: {}, _gapRetryAt: 0, _gapEpoch: 0 }, _stable: null,
      _setStableHeights(on, opts) { this._stable = [on, opts]; },   // the seek mixin's toggle, recorded
      _trace(tag, d) { this._traces.push({ tag, ...d }); }, _traceExpect() {}, ...over });
    const gaps = (list) => list.children.filter((x) => x._gap).length;
    {
      const list = fakeList({ st: 30000, cards: build() }), v = mkView(list);
      const removed = v._trimTop();
      // zone.top = 29210 → the soft target stops the tail removal at 250 (c0…c249); the 30 gap cards go with them; the
      // anchor c269 (top 29901, delta −99) lands at 1 + 19·100 + 99 = 2000
      ok(`the top trim leaving message 0 removes ${removed} tail cards AND the 30 gap cards, rewinds the sentinel (cursor null, epoch 1), traces gapDrop, keeps the viewport on its card (st 30000 → ${list.scrollTop})`,
        removed === 250 && gaps(list) === 0 && v._windowStart === 250 && v._seekSentinel._gapCursor === null && v._seekSentinel._gapAnchor === null && v._seekSentinel._gapEpoch === 1
        && list.scrollTop === 2000 && verdictOf(v._traces.some((t) => t.tag === 'gapDrop' && t.why === 'trimTop' && t.n === 30)), JSON.stringify({ removed, gaps: gaps(list), ws: v._windowStart, st: list.scrollTop, traces: v._traces.map((t) => t.tag) }));
      ok('…and the slab\'s stable-heights regime ends with it: _setStableHeights(false, {recenter:false}) — no jump-target replay from inside the trim', gateOf(Array.isArray(v._stable)) && v._stable[0] === false && v._stable[1]?.recenter === false && v._stable[1]?.why === 'gapDrop', JSON.stringify(v._stable));
    }
    {
      const list = fakeList({ st: 30000, cards: build() }), v = mkView(list, { _windowStart: 1000, _windowEnd: 1400 });
      v._trimTop();
      ok('control: a window that was NOT at message 0 does not run the sweep (the gate is leaving zero, not the trim itself)', gaps(list) === 30 && v._seekSentinel._gapEpoch === 0);
    }
    {
      const list = fakeList({ st: 30000, cards: build() }), v = mkView(list, { _teleported: true });
      v._trimTop();
      ok('control: a teleported view keeps its gap slab (there is no registered tail to leave)', gaps(list) === 30);
    }
    {
      const list = fakeList({ st: 500, cards: build() }), v = mkView(list);
      const n = v._dropGapSlab('probe', { top: 1000, bottom: 3000 });
      ok('_dropGapSlab refuses when a gap card still touches the keep zone, and says so (gapDrop:skip)', n === 0 && gaps(list) === 30 && verdictOf(v._traces.some((t) => t.tag === 'gapDrop:skip')));
    }
  }
  // (g) THE JUDGE's new rules (scripts/paging-gesture-rules.mjs is PURE — the heavy gate feeds it real rows)
  {
    const base = { st: 1500, sh: 6000, ch: 700, ws: 2000, we: 2200, total: 3785, pin: 0, tp: 0, topId: 'a', topOff: 0, blankPct: 0, emptyBelow: 0, gapCursor: null, gapAbove: 0, gapCards: 0, gapBelowTail: 0, loading: 0 };
    const row = (dir, wheelPx, before, after, ring = [{ tag: 'x' }]) => judgeGesture({ name: 't', dir, wheelPx, before: { ...base, ...before }, after: { ...base, ...after }, ring });
    let j = row('up', -2800, { st: 876, ws: 2328 }, { st: 43, ws: 2178, topDev: 1765 });
    ok('judge: the verifier\'s landing — st 43 with 2,178 messages above — is inside the pageUp band → violation (was one pixel from red at `<= 0`)', !j.ok && verdictOf(j.reasons.some((x) => /pageUp band/.test(x))), j.reasons.join('; '));
    j = row('up', -2800, { st: 876, ws: 0, gapAbove: 1, gapCursor: 5000 }, { st: 43, ws: 0, gapAbove: 1, gapCursor: 5000, topDev: 1765 });
    ok('judge: ws 0 with the GAP still above counts as history above', !j.ok && verdictOf(j.reasons.some((x) => /pageUp band/.test(x) && /and the gap/.test(x))), j.reasons.join('; '));
    j = row('up', -2800, { st: 876, ws: 0, gapAbove: 0, gapCursor: 0 }, { st: 43, ws: 0, gapAbove: 0, gapCursor: 0, topDev: 833 });
    ok('judge: ws 0 and no gap above → the top is the top, no violation', verdictOf(j.ok), j.reasons.join('; '));
    j = row('up', -2800, { st: 876, ws: 2328 }, { st: 43, ws: 2178, topDev: 1765, loading: 1 });
    ok('judge: a slab still in flight at the sample is not judged on its scrollTop', verdictOf(j.ok), j.reasons.join('; '));
    j = row('down', 720, { st: 1554, sh: 4284, gapCards: 540, gapCursor: 3000 }, { st: 1671, sh: 4447, gapCards: 540, gapCursor: 3000, topDev: -80 });
    ok('judge: a mid-list 720 px wheel-down that moved the card 80 px is a DEAD WHEEL → violation (the gap-slab absorption was "OK" before)', !j.ok && verdictOf(j.reasons.some((x) => /moved the reader's card only 80 px/.test(x))), j.reasons.join('; '));
    j = row('up', -720, { st: 3000, sh: 4284, gapCards: 540, gapCursor: 3000 }, { st: 2900, sh: 4300, gapCards: 540, gapCursor: 3000, topDev: 60 });
    ok('judge: …and the same dead wheel upward', !j.ok && verdictOf(j.reasons.some((x) => /mid-list up wheel of 720 px moved the reader's card only 60 px/.test(x))), j.reasons.join('; '));
    j = row('down', 720, { st: 1554, sh: 4284 }, { st: 2274, sh: 4284, topDev: -717 });
    ok('judge: a wheel delivered whole is fine', verdictOf(j.ok), j.reasons.join('; '));
    j = row('up', -2800, { st: 1000 }, { st: 0, ws: 2000, topDev: 900, loading: 1 });
    ok('judge: a wheel that reaches an edge is not held to the delivery rule (a page is expected there instead)', !j.reasons.some((x) => /moved the reader's card only/.test(x)), j.reasons.join('; '));
    j = row('down', 720, { st: 1554, sh: 4284, gapCursor: 3000 }, { st: 1600, sh: 8284, gapCursor: 1000, topDev: -80 });
    ok('judge: a gap slab load counts as a page (the window indices do not move for it) — the delivery rule steps aside, the evidence rule applies', j.paged === true && !j.reasons.some((x) => /moved the reader's card only/.test(x)), j.reasons.join('; '));
    ok('judge: the band and the delivery fraction are the exported constants the gate prints', PAGE_UP_BAND_PX === 100 && DELIVERY_MIN_FRACTION === 0.5);
    // B-1192: the heavy tier's once-per-few-runs red was THIS geometry — §4c's 720 px `mid` wheel-down against a
    // 714 px viewport trims, by the keep-zone rule, a reader card whose bottom sat ≤ 6 px below the viewport top
    // (the witness: the trim at st 1386 with zone.top 672, the card's bottom ≤ 672). The judge's flat 2-viewport
    // excuse called the rule's own trim a jump; downward it is now the zone plus the card's bottom edge.
    const b1192 = { st: 666, ch: 714, topOff: -14, topH: 18 };
    j = row('down', 720, b1192, { st: 725, ch: 714, ws: 2074, topDev: null }, [{ tag: 'pageDown' }, { tag: 'trimTop' }, { tag: 'extendBottom' }]);
    ok('judge (B-1192): a 720 px wheel-down that carried the reader\'s card (bottom 4 px below the top) past the 714 px keep zone — its trim is the rule, not a jump', !j.reasons.some((x) => /gone from the DOM/.test(x)), j.reasons.join('; '));
    j = row('down', 720, { ...b1192, topOff: 0 }, { st: 725, ch: 714, ws: 2074, topDev: null }, [{ tag: 'pageDown' }, { tag: 'trimTop' }, { tag: 'extendBottom' }]);
    ok('judge (B-1192) CONTROL: the same wheel with the card\'s bottom 18 px below the top leaves it INSIDE the zone — gone is a violation, and the reason names the geometry', !j.ok && verdictOf(j.reasons.some((x) => /gone from the DOM \(its bottom was 18 px below the viewport top: the 720 px wheel left it 12 px inside the 1-viewport keep zone\)/.test(x))), j.reasons.join('; '));
    j = row('up', -720, b1192, { st: 725, ch: 714, ws: 2074, topDev: null });
    ok('judge (B-1192): upward the bound stays two viewports (the card must cross the viewport and the zone below it)', !j.ok && verdictOf(j.reasons.some((x) => /gone from the DOM$/.test(x))), j.reasons.join('; '));
    j = row('down', 720, { st: 666, ch: 714, topOff: -14 }, { st: 725, ch: 714, ws: 2074, topDev: null });
    ok('judge (B-1192): a snapshot without the card\'s height keeps the two-viewport bound (never a silent pass)', !j.ok && verdictOf(j.reasons.some((x) => /gone from the DOM$/.test(x))), j.reasons.join('; '));
    ok('judge (B-1192): the rules\' keep zone is the product\'s (TRIM_KEEP_VIEWPORTS), and the snapshot carries the card\'s height', KEEP_ZONE_VIEWPORTS === Number((cv.match(/const TRIM_KEEP_VIEWPORTS = (\d+(?:\.\d+)?);/) || [])[1]) && verdictOf(/topOff: Math\.round\(topOff\), topH,/.test(SNAP_SOURCE)));
    // ② DURING the gesture (2.369.155, the Actions runner's control rows): the pre-fix copy re-pinned mid-history on
    // every mirror run and a later scroll event unpinned it before the settle sample — the rule reads the ring's own
    // repin record, so the verdict no longer depends on when the sample landed
    j = row('down', 120, { st: 1208, sh: 2002 }, { st: 0, sh: 1828, ws: 2150, we: 2300, pin: 0, topDev: -500 }, [{ tag: 'wheelBottom' }, { tag: 'repin', we: 2200, total: 3785 }, { tag: 'extendBottom' }, { tag: 'unpin' }]);
    ok('judge: a repin with a PARTIAL window in the gesture\'s ring is a ② violation even when the settle sample is unpinned', !j.ok && verdictOf(j.reasons.some((x) => /re-pinned mid-history during the gesture \(repin at window end 2200 of 3785\)/.test(x))), j.reasons.join('; '));
    j = row('down', 120, { st: 1208, sh: 2002, we: 3700 }, { st: 1300, sh: 2102, we: 3785, ws: 3600, pin: 1, topDev: -120 }, [{ tag: 'wheelBottom' }, { tag: 'extendBottom' }, { tag: 'repin', we: 3785, total: 3785 }]);
    ok('judge: …a repin AT the live tail (we = total) is the designed pin — no violation (control)', !j.reasons.some((x) => /re-pinned mid-history|pinned with the window/.test(x)), j.reasons.join('; '));
    j = row('down', 120, { st: 1208, sh: 2002 }, { st: 1300, sh: 2102, ws: 2150, we: 2300, pin: 1, topDev: -120 }, [{ tag: 'repin', we: 2300, total: 3785 }]);
    ok('judge: …a pin that is still there at the settle is reported ONCE, by the sample (the ring clause is its else)', j.reasons.filter((x) => /pinned/.test(x)).length === 1 && verdictOf(j.reasons.some((x) => /^pinned with the window ending at 2300 of 3785/.test(x))), j.reasons.join('; '));
  }
}

// B-4735: A CATCH-UP AFTER A RECONNECT hands a huge session's minimap (full extent, time coordinates) its missed user
// turns — addTurn is a no-op there and the live append's appendFullTurn never ran for them (the catch-up renders under
// _loadingHistory). FUNCTIONAL over the real _reattachCatchUp, with a RED control (the line removed).
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MUT = mutantCopies('chat-trim-guard-4735', REPO);
  const missed = [{ id: 'u1', role: 'user', ts: 5000, turnIndex: 3, content: [{ type: 'text', text: 'missed while offline' }] },
    { id: 'a1', role: 'assistant', ts: 5001, content: [{ type: 'text', text: 'the reply' }] },
    { id: 'u2', role: 'user', ts: 5002, turnIndex: 4, originKind: 'peer-message', peerVia: 'peer', content: [{ type: 'text', text: 'a peer\'s words' }] }];
  const catchUp = async (CV, gap, { windowEnd = 10, total = 10 } = {}) => {
    const calls = { add: 0, full: [], status: 0 };
    const v = Object.assign(Object.create(CV.prototype), {
      _windowEnd: windowEnd, _windowStart: 0, _total: total, _disposed: false, _pinned: false, _search: null, _gapMinimapActive: gap,
      _messages: [{ id: 'last' }], _fetchMessages: async (at) => ({ messages: [{ id: 'last' }, ...missed], at }), _onCreateMessage() { }, _updatePosIndicator() { }, _showHistoryStatus() { calls.status++; }, _trace() { },
      _chatMinimap: { addTurn() { calls.add++; }, appendFullTurn(t, o) { calls.full.push({ t, o }); }, setViewport() { } },
    });
    const rnd = Math.random; Math.random = () => 0;   // the catch-up's own stagger (Math.random() × 400 ms) at 0: the leg awaits the work, never a sleep
    try { await CV.prototype._reattachCatchUp.call(v); } // the catch-up's own promise: the leg awaits the work itself (no poll, no ceiling, no reliance on one synchronous pass)
    finally { Math.random = rnd; }
    return calls;
  };
  const on = await catchUp(ChatView, true), off = await catchUp(ChatView, false);
  ok(`B-4735: the catch-up hands the full-extent minimap each missed USER turn once, with the live append's facts (${on.full.length} turns)`,
    on.status === 0 && on.full.length === 2 && on.full[0].t.ts === 5000 && on.full[0].t.preview === 'missed while offline' && !on.full[0].t.other && on.full[1].t.other === 'peer' && verdictOf(on.full.every((c) => c.o && c.o.once === true)));
  ok('…a view with no full-extent minimap takes the turns through addTurn only, as before', off.full.length === 0 && off.add === 2);
  // the reader's F1: a window TRIMMED at its bottom (paged up) re-fetches its own tail — those turns are on the map
  const trimmed = await catchUp(ChatView, true, { windowEnd: 8, total: 10 }); // fetched from 8: indices 8, 9 known, 10 new
  ok(`…a trimmed window's re-fetched tail is not handed again — only the turn past the total the view knew (${trimmed.full.length}: ${trimmed.full.map((c) => c.t.ts).join(', ')})`, trimmed.full.length === 1 && trimmed.full[0].t.ts === 5002);
  const LINE = "        if (this._gapMinimapActive && next + i >= knownTotal && m.role === 'user' && !m.imageAttachment) this._chatMinimap.appendFullTurn({ turnIndex: m.turnIndex, ts: m.ts, role: 'user', ...turnPreviewOf(m) }, { once: true });\n";
  ok('…the control\'s anchor is in chat-view.js once', cv.split(LINE).length === 2);
  const { pathToFileURL } = await import('node:url');
  const pre = await import(pathToFileURL(MUT.write('src/lib/chat-view.js', editAnchor(cv, LINE, '', "src/lib/chat-view.js"), 'nofull', { esm: true })).href);
  { const c = await catchUp(pre.ChatView, true); ok(`CONTROL (the catch-up line removed): the catch-up ran (${c.add} turns through addTurn) and no missed turn reaches the full-extent minimap — the leg goes RED`, c.add === 2 && c.full.length === 0, c); }
  // the minimap's own once: a turn it already holds (by instant) is not drawn twice; a live append is unchanged
  const { ChatMinimap } = await import(path.join(REPO, 'src/lib/chat-minimap.js'));
  const doc0 = globalThis.document;
  globalThis.document = { createElement: () => ({ className: '', style: {} }) };
  try {
    const mm = Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: { fullTurns: [{ ts: 5000 }], firstTs: 1000, lastTs: 5000 }, _minimap: { appendChild() { } }, updateThumb() { } });
    ChatMinimap.prototype.appendFullTurn.call(mm, { ts: 5000, preview: 'x' }, { once: true });
    ChatMinimap.prototype.appendFullTurn.call(mm, { ts: 6000, preview: 'y' }, { once: true });
    ChatMinimap.prototype.appendFullTurn.call(mm, { ts: 6000, preview: 'y' });
    ok('…the minimap\'s once: a turn it holds by instant is skipped, a new one is drawn; a live append (no once) is as before', mm._fullExtent.fullTurns.length === 3 && stripRows({ ...mm.stripState(), height: 600 }).rows.map((r) => r.n).join() === '1,2', mm._fullExtent);
  } finally { globalThis.document = doc0; }
}

// B-f1f0 (lane needs-card-tail's find on 9de5c902): _updateRuns kept the TOPMOST visible element still — when that element itself
// FOLDED (a new turn folding the previous turn's run) the restore fell back to the run's header at the view's top and a scrolled
// reader jumped (196 px measured). A PROGRAMMATIC FOLD NEVER MOVES A SCROLLED READER: the REAL _runsAnchor / _runsRestore over a
// fake list (heights laid out in order; a folded element is display:none — no offsetParent, 0 tall): E0 300 · E1 196 · E2 204 ·
// E3 200 · E4 300, the view 400–800 (E1 its topmost, cut 104 px above). The pass folds E1 under a 30-px run header ⇒ E2 stays
// where the reader saw it (96 px down the view); a pass that folds nothing keeps E1's own distance; a pass that folds the whole
// view falls back to the header as before; a pass that COMPACTS the anchor (a channel / machine card its run closes: it keeps
// showing, 60 px — the adversarial read) keeps E2 where it was too; on a patched copy (the anchor below never kept) E2 jumps — RED by name
{
  const mk = (list, id, h, cls = []) => { const e = { id, h, shown: true, cls: new Set(['chat-msg', ...cls]), isConnected: true, classList: { contains: (c) => e.cls.has(c) },
    get offsetParent() { return e.shown ? {} : null; }, get offsetHeight() { return e.shown ? e.h : 0; },
    get offsetTop() { let y = 0; for (const x of list.children) { if (x === e) return e.shown ? y : 0; if (x.shown) y += x.h; } return 0; },
    get previousElementSibling() { const k = list.children.indexOf(e); return k > 0 ? list.children[k - 1] : null; },
    get nextElementSibling() { const k = list.children.indexOf(e); return k >= 0 && k < list.children.length - 1 ? list.children[k + 1] : null; } }; return e; };
  const scene = (CV, fold) => {
    const list = { children: [], scrollTop: 400, clientHeight: 400 };
    const E = [300, 196, 204, 200, 300].map((h, k) => mk(list, 'E' + k, h)); list.children.push(...E);
    const v = Object.assign(Object.create(CV.prototype), { _pinned: false, _trace() {}, _traceExpect() {} });
    const seen = (e) => e.offsetTop - list.scrollTop, before = E.map(seen);
    const a = v._runsAnchor(list);
    if (fold === 'compact') { const H = mk(list, 'H', 30, ['chat-run-header']); list.children.splice(1, 0, H); E[1].h = 60; }
    else if (fold.length) { const H = mk(list, 'H', 30, ['chat-run-header']); list.children.splice(list.children.indexOf(E[fold[0]]), 0, H); for (const k of fold) E[k].shown = false; }
    else { const H = mk(list, 'H', 30, ['chat-run-header']); list.children.splice(0, 0, H); }   // (a header drawn above the view, nothing in it folded)
    v._runsRestore(list, a);
    return { anchor: a && a.el.id, below: a && a.below.map(([e, d]) => [e.id, d]), before, after: E.map((e) => (e.shown ? seen(e) : null)), top: list.scrollTop };
  };
  const one = scene(ChatView, [1]), none = scene(ChatView, []), all = scene(ChatView, [1, 2, 3]), cpt = scene(ChatView, 'compact');
  ok(`B-f1f0: the anchor read before the pass — E1 at ${one.before[1]} and the elements below it in the view, each with its own distance (${JSON.stringify(one.below)})`, one.anchor === 'E1' && JSON.stringify(one.below) === '[["E2",96],["E3",300]]');
  ok(`B-f1f0 RED-able (b06f36e90: the header put at the view's top, E2 at 30): the topmost element folds ⇒ E2 stays where the reader saw it (${one.before[2]} → ${one.after[2]})`, one.after[2] === one.before[2] && one.after[2] === 96, JSON.stringify(one));
  ok(`B-f1f0: a pass that folds nothing in the view keeps the topmost element's own distance (${none.before[1]} → ${none.after[1]})`, none.after[1] === none.before[1]);
  ok(`B-f1f0: a pass that folds the whole view falls back to its run header as before (scrollTop ${all.top} = the header's place)`, all.top === 300, JSON.stringify(all));
  ok(`B-f1f0 RED-able (8658d36be: the compacted anchor kept its top and E2 jumped up): a pass that COMPACTS the topmost element (still shown, 196 → 60 px) ⇒ E2 stays where the reader saw it (${cpt.before[2]} → ${cpt.after[2]})`, cpt.after[2] === cpt.before[2] && cpt.after[2] === 96, JSON.stringify(cpt));
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const CVS = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8'), from = "keep = changed ? anchor.below.find(([e]) => e.isConnected && e.offsetParent !== null) : null;";
  const CVm = CVS.split(from).length === 2 ? (await import(mutantCopies('f1f0', REPO).write('src/lib/chat-view.js', editAnchor(CVS, from, 'keep = null;', "src/lib/chat-view.js"), 'no-below'))).ChatView : null;
  const red = CVm ? scene(CVm, [1]) : null;
  ok(`B-f1f0 CONTROL: the patched copy that never keeps an element below the anchor moves the reader (E2 ${red && red.before[2]} → ${red && red.after[2]}) — the leg goes red`, !!red && red.after[2] !== red.before[2], JSON.stringify(red));
  const fromH = 'changed = anchorEl.offsetParent === null || anchorEl.offsetHeight !== anchor.h;';
  const CVh = CVS.split(fromH).length === 2 ? (await import(mutantCopies('f1f0h', REPO).write('src/lib/chat-view.js', editAnchor(CVS, fromH, 'changed = anchorEl.offsetParent === null;', "src/lib/chat-view.js"), 'no-height'))).ChatView : null;
  const redH = CVh ? scene(CVh, 'compact') : null;
  ok(`B-f1f0 CONTROL (the height clause — a reader's should on 487a63379): the patched copy that keeps a COMPACTED anchor's top moves the reader (E2 ${redH && redH.before[2]} → ${redH && redH.after[2]}) — the compact leg goes red`, !!redH && redH.after[2] !== redH.before[2], JSON.stringify(redH));
}

// B-ef04 (int358's race hunt on 571f1903: a turn landing grew the drafted row and the tail pin scrolled the card ~110 px between the
// person's aim and the press — the click opened the NEIGHBOUR's conversation): THE PRESS-ARM RULE FOR A ROW THAT OPENS A
// CONVERSATION, and ITS CURE (主开发's must on 487a63379 — a person who scrolls with the wheel and then clicks without moving the
// mouse was refused for as long as a turn streamed). THE LAW: a press is refused only when the list moved BY ITSELF after the
// person last chose where to point. The REAL _pressMovedUnder over row KEYS; the REAL _reaim (the person's own scroll ended: the
// row under the pointer's last place is the aim); the REAL _runsMovedUnder (a pass that moved nothing in the view stamps nothing);
// the REAL capture handler from its source. Patched copies, each RED by name
{
  const J = JSON.stringify, T = 1_000_000, A = 'k:rowA', B = 'k:rowB', C = 'k:rowC';
  const call = (CV, o, key, now = T) => { const v = Object.assign(Object.create(CV.prototype), o); return typeof v._pressMovedUnder === 'function' ? v._pressMovedUnder(key, now) : null; }; // (a tree without the rule: null, never a TypeError)
  const caseOf = (CV) => ({ moved: call(CV, { _listMovedAt: T - 100, _aimAt: T - 400, _aimKey: A }, B), offRow: call(CV, { _listMovedAt: T - 100, _aimAt: T - 400, _aimKey: null }, B),
    same: call(CV, { _listMovedAt: T - 100, _aimAt: T - 400, _aimKey: A }, A), chosen: call(CV, { _listMovedAt: T - 100, _aimAt: T - 50, _aimKey: B }, B),
    old: call(CV, { _listMovedAt: T - 800, _aimAt: T - 900, _aimKey: A }, B), never: call(CV, { _aimAt: T - 50, _aimKey: A }, B) });
  const c = caseOf(ChatView);
  ok(`B-ef04 RED-able (b06f36e90: no rule — every press opens what is under it): another row than the aimed one, the list moved by itself after the last choice within 700 ms ⇒ refused (aimed at a row or at none); the aimed row itself, chosen since, 800 ms ago, never moved ⇒ answered (${J(c)})`, J(c) === '{"moved":true,"offRow":true,"same":false,"chosen":false,"old":false,"never":false}', J(c));
  // THE CURE ① — THE PERSON'S OWN SCROLL IS A CHOICE: the pointer last moved over row A; the person turns the wheel (the mouse still)
  // until row B stands under it; the scroll ends ⇒ _reaim asks the page what stands at the pointer's last place (B) — a press on B
  // opens it, even with a move of the list's own stamped before the scroll ended; a fold under the still pointer AFTER it (C now
  // there) is still refused
  const page = (CV, under) => { const had = globalThis.document; const cell = { closest: (q) => (q.includes('.chat-channel-touch') ? under : null) };
    globalThis.document = { elementFromPoint: () => cell }; try { const v = Object.assign(Object.create(CV.prototype), { _messageList: { contains: () => true }, _aimX: 300, _aimY: 400, _aimAt: performance.now() - 2000, _aimKey: A, _listMovedAt: performance.now() - 300 });
      if (typeof v._reaim === 'function') v._reaim(); const now = performance.now();
      const wheel = v._pressMovedUnder?.(B, now + 50), aimKey = v._aimKey; v._listMovedAt = now + 20; const fold = v._pressMovedUnder?.(C, now + 50);
      return { aimKey, wheel, fold }; } finally { globalThis.document = had; } };
  const w = page(ChatView, { dataset: { key: 'rowB' } });
  ok(`B-ef04 CURE ① RED-able (487a63379: refused while a turn streamed): the wheel ends with row B under the still pointer ⇒ the aim is B (${w.aimKey}) and a press on B opens it (refused: ${w.wheel}); a fold that brings C under the still pointer after that ⇒ refused (${w.fold})`, w.aimKey === B && w.wheel === false && w.fold === true, J(w));
  // THE CURE ② — A PASS THAT MOVED NOTHING IN THE VIEW STAMPS NOTHING: the REAL _runsMovedUnder over a fake laid-out list (E1 the view's
  // topmost element, E2 / E3 below it): nothing folded ⇒ no move; E1 folds (the restore keeps E2) ⇒ a move; E2 shifts 30 px ⇒ a move
  const mk = (list, id, h) => { const e = { id, h, shown: true, isConnected: true, get offsetParent() { return e.shown ? {} : null; }, get offsetHeight() { return e.shown ? e.h : 0; },
    get offsetTop() { let y = 0; for (const x of list.children) { if (x === e) return e.shown ? y : 0; if (x.shown) y += x.h; } return 0; } }; return e; };
  const movedOf = (CV) => { const scene = (act) => { const list = { children: [], scrollTop: 400 }; const E = [300, 196, 204, 200].map((h, k) => mk(list, 'E' + k, h)); list.children.push(...E);
      const v = Object.create(CV.prototype); const anchor = { el: E[1], delta: E[1].offsetTop - 400, h: E[1].h, below: [[E[2], E[2].offsetTop - 400], [E[3], E[3].offsetTop - 400]] };
      act(E, list); return typeof v._runsMovedUnder === 'function' ? v._runsMovedUnder(list, anchor) : null; };
    return { none: scene(() => {}), fold: scene((E, list) => { E[1].shown = false; list.scrollTop = 400 - 196; }), shift: scene((E) => { E[0].h += 30; }) }; };
  const m = movedOf(ChatView);
  ok(`B-ef04 CURE ② RED-able (487a63379: every runs pass stamped): a pass that moved nothing in the view is no move (${m.none}); a fold, an element shifted ⇒ a move (${m.fold}, ${m.shift})`, m.none === false && m.fold === true && m.shift === true, J(m));
  const CVS = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  const h0 = CVS.indexOf("    this._messageList.addEventListener('click', (e) => {"), h1 = CVS.indexOf('    }, { capture: true });', h0);
  const arrow = h0 > 0 && h1 > h0 ? CVS.slice(CVS.indexOf('(e) =>', h0), h1 + '    }'.length) : null;
  const pressOf = (moved) => { const said = []; let stopped = 0; const view = { _pressMovedUnder: (key) => moved && !!key };
    const fn = arrow ? new Function('MOVED_PRESS_ROWS', 'showToast', 't', 'pressKeyOf', `return function () { return ${arrow}; };`)('.chat-channel-touch, .chat-peer-name', (m) => said.push(m), (k) => k, (r) => (r ? 'k:r' : null)).call(view) : null;
    const ev = (detail, row) => ({ detail, target: { closest: (q) => (q === '.chat-channel-touch, .chat-peer-name' && row ? {} : null) }, stopPropagation: () => { stopped++; }, preventDefault() {} });
    if (!fn) return null; fn(ev(1, true)); const mouse = [stopped, said.length]; fn(ev(0, true)); const key = [stopped, said.length]; fn(ev(1, false)); const other = [stopped, said.length];
    return { mouse, key, other, words: said[0] || null }; };
  const pr = pressOf(true), pr0 = pressOf(false);
  ok(`B-ef04: the capture handler refuses a mouse press the rule refuses and says why («${pr && pr.words}»); a key's press and a press elsewhere pass (${J(pr)}); the rule answering ⇒ nothing refused (${J(pr0)})`,
    !!pr && J(pr.mouse) === '[1,1]' && J(pr.key) === '[1,1]' && J(pr.other) === '[1,1]' && gateOf(/moved under the pointer/.test(pr.words || '')) && !!pr0 && J(pr0.other) === '[0,0]');
  const wire = { pin: /        list\.scrollTop = sh;\n        this\._listMovedAt = performance\.now\(\);/.test(CVS),
    pass: CVS.includes('const anchor = this._runsAnchor(list), sig0 = this._runsSig(list);') && CVS.includes('      if (this._runsSig(list) !== sig0 || this._runsMovedUnder(list, anchor)) this._listMovedAt = performance.now();'),
    restore: CVS.includes('if (Math.abs(list.scrollTop - stBefore) > 1) { this._listMovedAt = performance.now();'),
    aim: CVS.includes("this._messageList.addEventListener('pointermove', aim, { passive: true });") && CVS.includes("this._messageList.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') aim(e); }, { passive: true });") && CVS.includes('this._aimKey = pressKeyOf(e.target?.closest?.(MOVED_PRESS_ROWS));'),
    chose: CVS.includes("    this._endResumeSettle();\n    this._chooseAim();") && CVS.includes("this._messageList.addEventListener('scrollend', () => { if (!this._reaimT) return;") && CVS.includes('if (row && this._reaimT) { clearTimeout(this._reaimT); this._reaimT = 0; this._reaim(); }') && !CVS.includes(", chose, { passive: true });"), // stale-pins: kept (a deliberate absence check: the three separate re-aim listeners must stay gone)
    rows: /^const MOVED_PRESS_ROWS = '\.chat-channel-touch, \.chat-peer-name';$/m.test(CVS), row: /rowEl\.className = 'chat-channel-touch';/.test(fs.readFileSync(path.join(REPO, 'src/lib/channel-touch-view.js'), 'utf8')) && /<span class="chat-peer-name" role="link"/.test(fs.readFileSync(path.join(REPO, 'src/lib/chat-renderers.js'), 'utf8')) };
  ok(`B-ef04: the list's own moves are stamped (the tail pin; a runs pass only when it moved what the view shows; its restore); the aim is the pointer's last move, a finger's / a pen's landing, or the end of the person's own positioning (ONE road: _notePositioning arms it — the wheel, a touch, a paging key from the list or the message box, a scrollbar drag; a press flushes it); the rule's rows are the ones the transcript draws (${J(wire)})`, verdictOf(Object.values(wire).every(Boolean)), J(wire));
  // CURE 2 (主开发's verdict on 3b196bfae — PageUp typed in the MESSAGE BOX scrolled the chat but never re-aimed): THE ONE ROAD — the
  // REAL _notePositioning arms the re-aim (as the box's onPageKey calls it: 'key'); the REAL capture handler flushes a pending one
  const notedOf = (CV) => { const v = Object.assign(Object.create(CV.prototype), { _cancelForcedScroll() {}, _endResumeSettle() {}, _trace() {} });
    if (typeof v._notePositioning !== 'function') return null; v._notePositioning('key'); const armed = !!v._reaimT; clearTimeout(v._reaimT); return armed; };
  const noted = notedOf(ChatView);
  const flushOf = () => { let reaimed = 0; const view = { _reaimT: 7, _reaim() { reaimed++; }, _pressMovedUnder: () => false };
    const fn = arrow ? new Function('MOVED_PRESS_ROWS', 'showToast', 't', 'pressKeyOf', `return function () { return ${arrow}; };`)('.chat-channel-touch, .chat-peer-name', () => {}, (k) => k, (r) => (r ? 'k:r' : null)).call(view) : null;
    if (!fn) return null; fn({ detail: 1, target: { closest: () => ({}) }, stopPropagation() {}, preventDefault() {} }); return { reaimed, pending: view._reaimT }; };
  const fu = flushOf();
  ok(`B-ef04 CURE 2 RED-able (3b196bfae: the message box's PageUp never re-aimed): the one note of the person's positioning — the box's paging key included — arms the re-aim (${noted}); a press inside its window flushes it before the verdict (${J(fu)})`, noted === true && !!fu && fu.reaimed === 1 && fu.pending === 0, J({ noted, fu }));
  const { mutantCopies } = await import('./mutant-copy.mjs'), MU = mutantCopies('ef04', REPO);
  const muts = { never: ['    return !pressVerdict({ since: moved, now }).ok;', '    return false;'], noReaim: ['    if (this._disposed) return;\n    this._aimAt = performance.now();\n    const x = this._aimX', '    return;\n    this._aimAt = performance.now();\n    const x = this._aimX'],
    alwaysMoved: ['    if (!anchor) return false;\n    return [[anchor.el, anchor.delta], ...anchor.below]', '    if (!anchor) return true;\n    return true || [[anchor.el, anchor.delta], ...anchor.below]'],
    noNote: ['    this._endResumeSettle();\n    this._chooseAim();', '    this._endResumeSettle();'] };
  const red = {};
  for (const [k, [from, to]] of Object.entries(muts)) { if (CVS.split(from).length !== 2) { red[k] = 'ANCHOR GONE'; continue; } const CVm = (await import(MU.write('src/lib/chat-view.js', editAnchor(CVS, from, to, "src/lib/chat-view.js"), 'ef04-' + k))).ChatView;
    red[k] = k === 'never' ? caseOf(CVm).moved : k === 'noReaim' ? page(CVm, { dataset: { key: 'rowB' } }).wheel : k === 'noNote' ? notedOf(CVm) : movedOf(CVm).none; }
  ok(`B-ef04 CONTROLS: the copy whose rule never refuses answers the moved press (refused: ${red.never}); the copy without the scroll's re-aim refuses the wheel-then-click (refused: ${red.noReaim}); the copy whose pass always moved stamps a pass that moved nothing (moved: ${red.alwaysMoved}); the copy whose note of positioning arms no re-aim leaves the message box's PageUp un-aimed (armed: ${red.noNote}) — each RED by name`, red.never === false && red.noReaim === true && red.alwaysMoved === true && red.noNote === false, J(red));
}

// ── E8 (b), 主开发 r12651 b2 (lane bl-chat-a): A JUMP OUT WHILE THE VIEW's RESIDENT MOVED drops its answer — the move's redraw stands (the
// jumps compare the view's count of resident moves, `_residentGen`, which only _residentMoved advances: it moves only under the held
// setting). DARK WITH THE SETTING OFF: another jump's or a teleport's redraw moves the window's generation, never that count, so a jump
// out across it is judged by its own stale checks as before (test-conversation-needs pins those). RED, a real cut: the release's jump
// (no compare) clears the move's redraw for the older answer
{
  // r12741 F4: the jump to the TAIL (jumpToBottom: the ↓, a send) driven as the jump to an index is — its page out, the same two scenes
  const scene = async (CV, bump, tail = false) => {
    let release = null; const gate = new Promise((r) => { release = r; });
    let cleared = 0;
    const v = Object.assign(Object.create(CV.prototype), {
      _total: 300, _windowGen: 1, _residentGen: 0, _traces: [],
      _noteUserNav() { }, _trace(tag) { this._traces.push(tag); }, _traceExpect() { }, _beginHistoryLoad() { return () => { }; },
      _readerActs() { return []; },   // the reader moved nothing meanwhile (the tail jump's own stale check stays quiet)
      async _fetchMessages(at) { await gate; return { messages: Array.from({ length: 50 }, (_, i) => ({ id: 'm' + i })), at }; },   // a page that holds the target: an answer without it clears nothing (r15242 (a), test-chat-press-lands)
      async _fetchMessagePage(at) { await gate; return { messages: [{ id: 'm0' }], at }; },
      _messageList: { querySelectorAll() { cleared++; return []; } },
      _resetGapAfterJump() { throw new Error('past the drop'); },
    });
    const p = (tail ? v.jumpToBottom() : v.jumpToIndex(200)).catch((e) => ({ threw: e.message }));
    bump(v);
    release();
    const r = await p;
    return { r, cleared, moved: v._traces.includes(tail ? 'jumpToBottom:moved' : 'jumpToIndex:moved'), held: v._tailHold || null };
  };
  const moveOf = (v) => { v._residentGen++; v._windowGen++; };   // the view's resident moved while the jump's page was out (its redraw)
  const redrawOf = (v) => { v._windowGen++; };   // another jump's or a teleport's redraw (the setting off)
  const g = await scene(ChatView, moveOf), dark = await scene(ChatView, redrawOf);
  const gt = await scene(ChatView, moveOf, true), darkT = await scene(ChatView, redrawOf, true);
  let rd = null, rdT = null;
  try {
    const cvSrc = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
    const cut = anchored(anchored(cvSrc, "    if (movesAsked !== this._residentGen) { this._trace('jumpToIndex:moved', { idx: targetIdx }); return false; }", "    // the release: no compare", 'the release jump'),
      "    if (movesAsked !== this._residentGen) { this._trace('jumpToBottom:moved', { start }); this._releaseTailHold(hold); return false; }", "    // the release: no compare", 'the release tail jump');
    const rel = mutantCopies('trim-guard-b2', REPO).write('src/lib/chat-view.js', cut, 'b2-release', { esm: true });
    const { ChatView: ReleaseView } = await import(rel);
    rd = await scene(ReleaseView, moveOf); rdT = await scene(ReleaseView, moveOf, true);
  } catch (e) { rd = rdT = { threw: String(e && e.message || e).slice(0, 200) }; }
  ok(`E8 (b) r12651 b2: a jump to an index out while the view's resident moved is dropped before anything is cleared (cleared ${g.cleared}, «jumpToIndex:moved» ${g.moved}); DARK WITH THE SETTING OFF: across another jump's redraw it goes on as before, its stale checks the judges (cleared ${dark.cleared}, not «moved»: ${!dark.moved}) — RED (the release's jump, no compare): ${rd && rd.threw ? 'threw ' + rd.threw : `the move's redraw cleared for the older answer (${rd && rd.cleared})`}`, g.r === false && g.cleared === 0 && g.moved && dark.cleared >= 1 && !dark.moved && !!rd && !rd.threw && rd.cleared >= 1, JSON.stringify({ g, dark, rd }));
  ok(`E8 (b) r12741 F4: THE JUMP TO THE TAIL (↓, a send), driven as the jump to an index is — out while the view's resident moved it is dropped before anything is cleared (cleared ${gt.cleared}, «jumpToBottom:moved» ${gt.moved}, the held live ops let go: ${gt.held === null}); DARK WITH THE SETTING OFF: across another jump's redraw it goes on as before (cleared ${darkT.cleared}, not «moved»: ${!darkT.moved}) — RED (the release's tail jump, no compare): ${rdT && rdT.threw ? 'threw ' + rdT.threw : `the move's redraw cleared for the older answer (${rdT && rdT.cleared})`}`, gt.r === false && gt.cleared === 0 && gt.moved && gt.held === null && darkT.cleared >= 1 && !darkT.moved && !!rdT && !rdT.threw && rdT.cleared >= 1, JSON.stringify({ gt, darkT, rdT }));
}

// ── E8 (b), 主开发 r12741 F3 (lane bl-chat-a): NO SILENT DEAD WINDOW AFTER A RELOAD THAT REPLACED NOTHING — a refusal's forced reload whose
// answer holds no messages and is not «not loaded» lets the once-mark go, so the old mark's next refusal SAYS the plain line with a way to
// try again (r12651 b1); a «not loaded» answer that kept the slab keeps it (its own re-ask goes on). RED, a real cut: the tip's reload,
// the once-mark let go only where the slab was replaced — the second refusal silent
{
  const scene = async (CV, answer) => {
    const said = [];
    const ws = { request(spec, cb) { ws.cb = cb; return () => { }; } };
    const v = Object.assign(Object.create(CV.prototype), {
      sessionId: 'view-f3', app: {}, _readOnly: true, _residentMark: 'm-old', _residentGen: 0, _windowGen: 1, ws,   // a conversation of this machine: the view asks whose copy it shows (row B-1309, step A3)
      _viewSpecNow() { return { type: 'attach', sessionId: 'view-f3', viewOnly: true }; },
      _showHistoryStatus(text, o) { said.push((o && o.kind) || 'info'); },
      _historyLoadedNow() { }, _sayHistoryNotLoaded() { said.push('not-loaded'); },
      _reloadViewSlab() { said.push('slab'); return false; },
    });
    v._residentMoved('m-old');   // a refusal: the forced reload out (once a mark), nothing said yet (主开发 r16897 (2a): what came of the redraw is said when it is drawn, src/lib/chat-place.js)
    const asked = typeof ws.cb === 'function';
    if (asked) ws.cb(Object.assign({ type: 'attached', sessionId: 'view-f3', messages: [], totalCount: 0 }, answer));
    v._residentMoved('m-old');   // the old mark refused again
    return { asked, said: said.join(','), movedFor: v._residentMovedFor || null };
  };
  const g = await scene(ChatView, {}), nl = await scene(ChatView, { historyNotLoaded: 'transcript_reader_restarting' });
  let rd = null;
  try {
    const cvSrc = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
    const rel = mutantCopies('trim-guard-f3', REPO).write('src/lib/chat-view.js', anchored(cvSrc, "      const replaced = !!(msg.messages?.length && this._reloadViewSlab(msg));\n      if (replaced || !msg.historyNotLoaded) this._residentMovedFor = null;", "      if (msg.messages?.length && this._reloadViewSlab(msg)) this._residentMovedFor = null;", 'the tip reload'), 'f3-tip', { esm: true });
    const { ChatView: TipView } = await import(rel);
    rd = await scene(TipView, {});
  } catch (e) { rd = { threw: String(e && e.message || e).slice(0, 200) }; }
  ok(`E8 (b) r12741 F3: a refusal's reload answered with NO messages, not «not loaded», lets the once-mark go — the old mark's next refusal says the plain line with a way to try again (said ${g.said}); a «not loaded» answer that kept the slab keeps it, its own re-ask going on (said ${nl.said}) — RED (the tip's reload): ${rd && rd.threw ? 'threw ' + rd.threw : `the second refusal silent (said ${rd && (rd.said || 'nothing')})`}`,
    g.asked && g.said === 'error' && g.movedFor === null && nl.asked && nl.said === 'not-loaded' && nl.movedFor === 'm-old' && !!rd && !rd.threw && rd.asked && rd.said === '', JSON.stringify({ g, nl, rd }));
}

// 主开发 r17659: THE READER'S BAND JUDGES EVERY ROW OF THE LIST. A run's head and foot are rows and no cards, so the band never took them out of
// the tree a screen reader is given, and with the older pages folded each page left its heads there. The REAL _updateRuns / _setRunOpen /
// _syncAxExposure over a stand-in list 400 tall: closed runs s1+s2, s3, s4, s7 (a head of 30), the open run s5+s6 (a head and a foot), text
// between them. The view stands at 1860, so the band is 1060 to 3060. RED: the band over the cards alone; a pass whose heads carry no word
{
  const scene = (CV) => {
    const doc0 = globalThis.document, list = { children: [], scrollTop: 1860, clientHeight: 400, isConnected: true, contains(n) { for (; n; n = n.parentElement) if (n === list) return true; return false; },
      insertBefore(el, at) { el.parentNode = list; list.children.splice(at ? list.children.indexOf(at) : list.children.length, 0, el); },
      querySelectorAll(sel) { const want = sel.split(',').map((x) => { const m = /^:scope > \.([\w-]+)$/.exec(x.trim()); if (!m) throw new Error(`the stand-in list reads no such selector: ${x}`); return m[1]; }); return list.children.filter((c) => want.some((k) => c.classList.contains(k))); } };
    const row = (h, cls, own) => { const on = new Set(cls.split(' ').filter(Boolean)), at = {}, next = (d) => list.children[list.children.indexOf(r) + d] || null;
      const r = { own, parentNode: null, onclick: null, innerHTML: '', get parentElement() { return r.parentNode; }, get isConnected() { return !!r.parentNode; }, set className(v) { on.clear(); for (const k of v.split(' ')) on.add(k); },
        classList: { contains: (k) => on.has(k), add: (...k) => k.forEach((x) => on.add(x)), remove: (...k) => k.forEach((x) => on.delete(x)), toggle: (k, y) => { if (y ?? !on.has(k)) on.add(k); else on.delete(k); } },
        getAttribute: (k) => at[k] ?? null, setAttribute: (k, v) => { at[k] = String(v); }, removeAttribute: (k) => { delete at[k]; }, querySelector: () => null, querySelectorAll: () => [],
        remove() { const k = list.children.indexOf(r); if (k >= 0) list.children.splice(k, 1); r.parentNode = null; }, get nextSibling() { return next(1); }, get previousSibling() { return r.parentNode ? next(-1) : null; },
        get offsetHeight() { return !r.parentNode || on.has('chat-run-collapsed') ? 0 : h; }, get offsetParent() { return r.offsetHeight ? list : null; },
        get offsetTop() { let y = 0; for (const c of list.children) { if (c === r) return r.offsetHeight ? y : 0; y += c.offsetHeight; } return 0; },
        get name() { return own || (on.has('chat-run-header') ? 'head of ' + next(1).name : 'foot of ' + next(-1).name); } };
      return r; };
    const step = (name) => Object.assign(row(40, 'chat-msg chat-msg-tool-result', name), { _rawMsg: { id: name, role: 'tool', content: [{ type: 'tool_call', toolName: 'Bash', input: { command: 'ls' } }] } }), text = (name, h) => Object.assign(row(h, 'chat-msg', name), { _rawMsg: { id: name, role: 'assistant', content: [{ type: 'text', text: 'words' }] } });
    const R = [step('s1'), step('s2'), text('p1', 1500), step('s3'), text('p2', 300), text('p3', 400), step('s4'), text('p4', 1500), step('s5'), step('s6'), text('p5', 50), step('s7'), text('p6', 50)], by = Object.fromEntries(R.map((r) => [r.own, r]));
    for (const r of R) list.insertBefore(r, null);
    const v = Object.assign(Object.create(CV.prototype), { _messageList: list, _elements: new Map(), _runExpanded: new Set([by.s5]), _runStickyOpen: new Set(), _pinned: false, app: null, _runsAnchor: () => null, _scheduleRunBar() { }, _scheduleAxSync(why) { asked.push(why); }, _trace() { }, _traceExpect() { } }), asked = [];
    const hidden = () => list.children.filter((r) => r.getAttribute('aria-hidden') === 'true').map((r) => r.name).join(', '), sync = () => { v._syncAxExposure('leg'); return hidden(); }, doc = globalThis.document = { activeElement: null, createElement: () => row(30, '') };
    try {
      const out = {};
      v._updateRuns(); out.rows = list.children.map((r) => r.name).join(', '); out.band = sync();
      v._updateRuns(); out.anew = hidden(); out.asked = asked.join(','); sync();   // the pass makes every head anew; the next band is still to come
      const head = (name) => list.children.find((r) => r.name === 'head of ' + name), name = { isConnected: true, parentElement: head('s5') };
      out.unit = v._axCardOf(name) === head('s5') && v._axCardOf(by.s5) === by.s5 && v._axCardOf({ isConnected: true, parentElement: { parentElement: null } }) === null;
      doc.activeElement = name; out.focus = sync(); doc.activeElement = null;
      Object.assign(v, { _lastJumpTargetEl: by.s7, _lastJumpAt: 5, _lastUserScrollAt: 1 }); out.jump = sync();
      v._lastUserScrollAt = 9; out.left = sync(); list.scrollTop = 3660; out.end = sync();
      return out;
    } catch (e) { return { threw: String(e && e.stack || e).slice(0, 400) }; } finally { globalThis.document = doc0; }
  };
  const CVS = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8'), MU = mutantCopies('ax-heads', REPO), cut = async (tag, from, to) => (await import(MU.write('src/lib/chat-view.js', editAnchor(CVS, from, to, 'src/lib/chat-view.js'), tag))).ChatView;
  const FAR = 'head of s5, s5, s6, foot of s6, p5, head of s7, s7, p6', AT = 'head of s1, s1, s2, ' + FAR, now = scene(ChatView);
  ok(`r17659: the list as the pass draws it, four closed runs and an open one (${now.rows})`, now.rows === 'head of s1, s1, s2, p1, head of s3, s3, p2, p3, head of s4, s4, p4, head of s5, s5, s6, foot of s6, p5, head of s7, s7, p6', JSON.stringify(now));
  ok(`r17659: every row two views from the view and more is out of the tree, the heads and the foot with the cards, those nearer stay (${now.band}); at the list's end the band went along (${now.end})`, now.band === AT && now.end === 'head of s1, s1, s2, p1, head of s3, s3, p2, p3, head of s4, s4', JSON.stringify(now));
  ok(`r17659: a pass over the runs makes every head anew, and before the next band each carries the word of the card it stands at (${now.anew}); the band is asked for again (${now.asked})`, now.anew === AT && now.asked === 'fold,fold', JSON.stringify(now));
  ok(`r17659: the head that holds the focus stays, alone (${now.focus}); a folded card a jump aims at stays with the head of its run (${now.jump}) until the reader scrolls (${now.left})`, now.unit === true && now.focus === AT.replace('head of s5, ', '') && now.jump === AT.replace('head of s7, s7, ', '') && now.left === AT, JSON.stringify(now));
  const cards = scene(await cut('cards-alone', "const AX_ROWS = ':scope > .chat-msg, :scope > .chat-run-header, :scope > .chat-run-footer';", "const AX_ROWS = ':scope > .chat-msg';")), bare = scene(await cut('no-word', "if (card?.getAttribute('aria-hidden') === 'true') row.setAttribute('aria-hidden', 'true');", ''));
  ok(`r17659 RED (.458's band, the cards alone): the heads and the foot far from the view stay in the tree (${cards.band}); RED (a head born without a word): after a pass every far head is back in the tree (${bare.anew})`, cards.band === 's1, s2, s5, s6, p5, s7, p6' && bare.band === AT && bare.anew === 's1, s2, s5, s6, p5, s7, p6', JSON.stringify({ cards, bare }));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
