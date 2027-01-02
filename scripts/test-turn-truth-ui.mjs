#!/usr/bin/env node
// B3 TURN TRUTH — the BROWSER half (design-harness-features §2.5 / §2.10 / §2.11).
//
// The server suites (test-stdout-registry, test-codex-history, test-attach-rebuild,
// test-harness-contract) prove the records are consumed and the ops are right.
// This one proves the three things a user can actually SEE, measured in a real
// headless chrome at 375×667 — the ≤768px viewport, where this product's status
// bar becomes a single swipeable lane and a chip that "renders" can still be
// unreachable:
//   ① the status bar's THIRD state ('requires_action') — the value we never had
//   ② the compaction card's hint: the hardcoded 1–2-minute apology BEFORE any
//      stage record, the CLI's real stage after one — driven by the frames the
//      server builds from `system/status`, the lane a REAL compaction (incl.
//      the AUTO one nobody typed /compact for) actually uses on 2.1.257
//      (round 4: `compact_progress` never reaches our stdout at all)
//   ③ retraction: a claude tombstone is REMOVED (its own instruction), a codex
//      rollback is STRUCK IN PLACE (hiding it would rewrite what someone read)
//   ④ the tool-granular run set marks the executing card, not every pending one
//      — DORMANT since round 4: `set_in_progress_tool_use_ids` never reaches
//      our stdout (the CLI hands it to a host callback), so caps.inProgressTools
//      is false everywhere and NO user sees this dot today. The legs stay as a
//      pin on the code, and say so.
//   ⑤ and BOTH of those per-element marks survive every rebuild — three of the
//      FOUR paths that build an element for a message (create/_renderDetached,
//      the status re-render in _onEditMessage, _rerenderVisible). Round-2
//      finding: they were written straight to the DOM and dropped on the
//      first replacement, and the tombstone's own case ALWAYS gets one.
//   ⑥ the FOURTH one — `_renderGapMsg`, the huge-session seek renderer, whose
//      elements deliberately never enter `_elements` and so were skipped by a
//      hook keyed to that map (round-3 finding). Guarded structurally by ⓪.
//
// SKIPs (exit 0) without chrome, like every other browser suite here.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12909, the last slice T): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage
// of what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-turn-truth-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.resolve(new URL('..', import.meta.url).pathname);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
const check = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { passed++; console.log('  ✓ ' + name); }
  else { failed++; console.error('  ✗ ' + name + (extra ? ' — ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : '')); }
};
const done = () => { console.log(failed ? `\n${failed} FAILED (${passed} passed)` : `\nALL PASS (${passed})`); process.exit(failed ? 1 : 0); };

// ── ⓪ SOURCE DRIFT GUARD — runs with or WITHOUT chrome ─────────────────────
//    Round-2's fix rests on one sentence: "ONE `_applyElementMarks`, called at
//    every place an element is built for a message". Round 3's verifier found
//    the ENUMERATION was wrong, not the mechanism — the huge-session seek
//    renderer `_renderGapMsg` (chat-view-seek.js) is a FOURTH builder and had
//    no marks at all, so a retracted turn reached through a gap slab rendered
//    as ordinary live history. A count in a comment cannot fail; this guard
//    COUNTS the builders in the source and demands a mark call inside each one,
//    so a fifth path added without marks goes red here even on a machine with
//    no browser. (`renderAssistantMsg` is the per-role switch's fingerprint:
//    every builder has exactly one, and nothing else calls it.)
{
  const BUILDER = /\.renderAssistantMsg\(/g;   // a CALL — chat-renderers' definition has no leading dot
  const MARK = /this\._applyElementMarks\(/g;
  // A builder may DELEGATE. Owner ruling 9's round 2 collapsed the two
  // element-SWAP sites into one named method (`_swapMessageEl`), which is the
  // same law one level up: the marks are re-derived in exactly one place for
  // both. So a site satisfies this guard by calling the mark directly OR by
  // handing the element to that method — and the delegate is then held to the
  // mark itself by its own assert below, so the escape hatch cannot be used to
  // launder a builder that marks nothing.
  const DELEGATE = /this\._swapMessageEl\(/;
  const MARKED = /this\._applyElementMarks\(/;
  // THE LAW this census holds: every path that builds a message element marks it (_applyElementMarks, directly or
  // through _swapMessageEl) BEFORE the element is stored or drawn. What was read on the .388 tree (主开发's ruling A,
  // 2026-11-10): in chat-view's _onCreateMessage the role switch builds the element, and this._applyElementMarks(el, msg)
  // runs in the SAME method before this._elements.set and the list insert; the only exits between them («default: return»,
  // «if (!el) { … return; }») carry no element. midturn-order's counted-card lines sit between builder and mark (2056 chars;
  // 1573 before), so the window is 3000 chars (.388, the train's seam; was 2000). The other sites sit 195–411 chars from
  // their mark. The window stays under every same-file gap between two builders (20 251 / 160 630 now) — ASSERTED below —
  // so it cannot borrow the NEXT builder's mark; the NEGATIVE CONTROL (a builder with no mark call is reported) is
  // unchanged. Judging by method scope and order instead of a distance: B-8f7a, below.
  // B-8f7a (lane bl-tests-e, 2026-11-17 — 主开发's ruling 2026-11-10 00:17Z on the .388 mirror's heavy 6/6 red): judged by METHOD
  // SCOPE and ORDER, never by a character distance (a 2000- then 3000-char window reddened a train on moved text: midturn-order's
  // counted-card lines pushed _onCreateMessage's builder 1573 → 2056 chars from its mark, the law intact). For each builder call:
  // its ENCLOSING function (brace depth back to the first `name(…) {` / `function …(…) {` / `=> {` that is no if / for / while /
  // switch / catch), and inside it, after the builder, the mark (directly or through the swap method) must come BEFORE the first
  // store or insert (`this._elements.set(`, `insertBefore(`, `appendChild(el`), with only element-less exits (`return;`,
  // `return null;`) between the builder and the mark. A mark in ANOTHER method — the next one, however near — never counts.
  // a store or an insert OF THE BUILDER'S OWN ELEMENT (the name its result is bound to — `el`, `newEl`): the index set, or any
  // DOM placement that takes it (B-8f7a reader: `oldEl.replaceWith(newEl)`, `.append(el)` — the swap method's own insert)
  const storeRe = (v) => new RegExp(`this\\._elements\\.set\\(|\\b(?:insertBefore|appendChild|append|prepend|replaceWith|replaceChildren|after|before)\\(\\s*${v.replace(/\$/g, '\\$')}\\b`, 'g');
  // the source with strings, templates and comments blanked (same length) — braces inside them are not code
  const maskOf = (src) => {
    let out = '', k = 0;
    const blank = (s) => s.replace(/[^\n]/g, ' ');
    while (k < src.length) {
      const c = src[k], n = src[k + 1];
      if (c === '/' && n === '/') { const e = src.indexOf('\n', k); const j = e < 0 ? src.length : e; out += blank(src.slice(k, j)); k = j; continue; }
      if (c === '/' && n === '*') { const e = src.indexOf('*/', k + 2); const j = e < 0 ? src.length : e + 2; out += blank(src.slice(k, j)); k = j; continue; }
      if (c === "'" || c === '"' || c === '`') {
        let j = k + 1, d = 0;
        for (; j < src.length; j++) { const x = src[j]; if (x === '\\') { j++; continue; } if (c === '`' && x === '$' && src[j + 1] === '{') { d++; j++; continue; } if (c === '`' && d && x === '}') { d--; continue; } if (x === c && !d) break; if (x === '\n' && c !== '`') break; }
        out += c + blank(src.slice(k + 1, j)) + (src[j] === c ? c : ''); k = src[j] === c ? j + 1 : j; continue;
      }
      out += c; k++;
    }
    return out;
  };
  const NOT_FN = new Set(['if', 'for', 'while', 'switch', 'catch', 'with', 'return', 'typeof']);
  const isFnHead = (m, k) => {   // m[k] === '{' — is it a function body?
    const head = m.slice(Math.max(0, k - 400), k).replace(/\s+$/, '');
    if (head.endsWith('=>')) return true;
    if (!head.endsWith(')')) return false;
    let d = 0, i = head.length - 1;
    for (; i >= 0; i--) { if (head[i] === ')') d++; else if (head[i] === '(' && --d === 0) break; }
    const word = (head.slice(0, i).match(/([A-Za-z_$][\w$]*)\s*$/) || [])[1];
    return !!word && !NOT_FN.has(word);
  };
  const fnOf = (m, at) => {   // [open, close] of the function body that encloses `at`, or null
    let d = 0, open = -1;
    for (let k = at; k >= 0; k--) { const c = m[k]; if (c === '}') d++; else if (c === '{') { if (d > 0) d--; else if (isFnHead(m, k)) { open = k; break; } } }
    if (open < 0) return null;
    for (let k = open, e = 0; k < m.length; k++) { if (m[k] === '{') e++; else if (m[k] === '}' && --e === 0) return [open, k]; }
    return null;
  };
  const firstAt = (re, s) => { re.lastIndex = 0; const x = new RegExp(re.source, 'g').exec(s); return x ? x.index : -1; };
  const scan = (src) => {
    const m = maskOf(src), out = { builders: 0, marks: (src.match(MARK) || []).length, unmarked: [], scopes: 0 };
    for (const b of m.matchAll(BUILDER)) {
      out.builders++;
      const line = src.slice(0, b.index).split('\n').length, fn = fnOf(m, b.index);
      if (!fn) { out.unmarked.push(`${line} (in no function)`); continue; }
      out.scopes++;
      const body = m.slice(b.index, fn[1]);
      // the statement the builder sits in (from the last ; { } or case label before it): what its result is bound to, and
      // whether the statement itself already carries the element out (`return …build(m)`, `this._elements.set(id, …build(m))`)
      const head = m.slice(fn[0] + 1, b.index), stmt = head.slice(Math.max(head.lastIndexOf(';'), head.lastIndexOf('{'), head.lastIndexOf('}'), head.search(/case [^:]*:[^:]*$/)) + 1);
      const bound = (stmt.match(/([A-Za-z_$][\w$]*)\s*=\s*[\w$.]*$/) || [])[1] || 'el';
      if (/\breturn\b/.test(stmt) || /(?:this\._elements\.set|insertBefore|appendChild|append|prepend|replaceWith)\s*\([^)]*$/.test(stmt)) { out.unmarked.push(`${line} (the element leaves in the builder's own statement, before any mark)`); continue; }
      const mk = Math.min(...[firstAt(MARKED, body), firstAt(DELEGATE, body)].filter((x) => x >= 0), Infinity), st = firstAt(storeRe(bound), body);
      const exits = [...body.slice(0, Number.isFinite(mk) ? mk : body.length).matchAll(/\breturn\b\s*([^;\n}]*)/g)].map((x) => x[1].trim()).filter((e) => e && !/^(?:null|undefined|false)$/.test(e));
      if (!Number.isFinite(mk)) out.unmarked.push(`${line} (no mark in its own method)`);
      else if (st >= 0 && st < mk) out.unmarked.push(`${line} (stored / inserted before its mark)`);
      else if (exits.length) out.unmarked.push(`${line} (an exit carries the element out before its mark: return ${exits[0]})`);
    }
    return out;
  };
  // The whole client tree, not a hardcoded pair: a fifth builder is as likely
  // to land in a new mixin file as in these two (chat-view-seek itself was
  // split out of chat-view, and that split is how this defect got in).
  const files = fs.readdirSync(path.join(repo, 'src/lib')).filter((f) => f.endsWith('.js')).map((f) => 'src/lib/' + f);
  let builders = 0, marks = 0, scopes = 0;
  const unmarked = [];
  for (const f of files) {
    const r = scan(fs.readFileSync(path.join(repo, f), 'utf8'));
    builders += r.builders; marks += r.marks; scopes += r.scopes;
    for (const line of r.unmarked) unmarked.push(`${f}:${line}`);
  }
  // B-8f7a: the census FOUND each builder's own method (the window and its premise — no two builders closer than it — are gone)
  check(`…each builder's enclosing method was found (${scopes} of ${builders}) — the mark is judged inside it, by order, at any distance`,
    builders >= 4 && scopes === builders, `scopes=${scopes} builders=${builders}`);
  check(`every path that BUILDS an element for a message re-derives its marks, directly or through the ONE swap method (${builders} builders, ${marks} direct call sites)`,
    builders >= 4 && marks >= 1 && unmarked.length === 0,
    unmarked.length ? 'unmarked builders: ' + unmarked.join(', ') : `builders=${builders} marks=${marks}`);
  // …and the delegate owes the mark. Without this, "call `_swapMessageEl`"
  // would be a way to satisfy the guard while marking nothing at all.
  const swapSrc = fs.readFileSync(path.join(repo, 'src/lib/chat-view.js'), 'utf8');
  const swapBody = (() => {
    const i = swapSrc.indexOf('_swapMessageEl(oldEl, newEl, id) {');
    if (i < 0) return null;
    let depth = 0;
    for (let k = swapSrc.indexOf('{', i); k < swapSrc.length; k++) {
      if (swapSrc[k] === '{') depth++;
      else if (swapSrc[k] === '}' && --depth === 0) return swapSrc.slice(i, k + 1);
    }
    return null;
  })();
  check('…and the ONE swap method re-derives the marks itself, BEFORE it places the element (B-8f7a: its mark precedes `oldEl.replaceWith(newEl)`) — the delegation the guard accepts is not a hole in it',
    !!swapBody && gateOf(MARKED.test(swapBody)) && gateOf(/oldEl\.replaceWith\(newEl\)/.test(swapBody)) && swapBody.search(MARKED) < swapBody.indexOf('oldEl.replaceWith(newEl)'),
    swapBody ? swapBody.slice(0, 160) : 'no _swapMessageEl found');
  // NEGATIVE CONTROL for the guard itself — a matcher that can only ever say
  // "clean" is not a guard. The exact shape round 3 found (a builder switch
  // with no mark call) must be REPORTED, and the fixed shape must not be.
  // (B-8f7a: each plant is a METHOD now — the census judges inside the builder's own function)
  const M = (body) => `_build(m, oldEl, id) {\n  let el = null;\n  switch (m.role) { case 'assistant': el = this._renderers.renderAssistantMsg(m); break; default: return; }\n${body}\n}\n`;
  const bad = scan(M("  el.classList.add('chat-gap-msg');\n  return el;"));
  const good = scan(M("  this._applyElementMarks(el, m);\n  this._elements.set(m.id, el);\n  return el;"));
  const viaSwap = scan(M("  this._swapMessageEl(oldEl, el, id);\n  return el;"));
  check('NEGATIVE CONTROL: the guard actually detects an unmarked builder (and passes both the marked twin and the one that delegates)',
    bad.builders === 1 && bad.unmarked.length === 1 && good.builders === 1 && good.unmarked.length === 0
    && viaSwap.builders === 1 && viaSwap.unmarked.length === 0,
    JSON.stringify([bad, good, viaSwap]));
  // B-8f7a's laws, each planted: far is fine (the moved-text case), the NEXT method's mark never counts, a store before the
  // mark is red, an exit carrying the element before the mark is red, an element-less exit is not, braces in strings are text
  const far = scan(M("  const pad = 1;\n" + "  this._noteCount(m); // counted-card lines\n".repeat(120) + "  if (!el) { this._log('none'); return; }\n  this._applyElementMarks(el, m);\n  this._elements.set(m.id, el);"));
  const nextMethod = scan(M("  return el;") + "_other(el, m) {\n  this._applyElementMarks(el, m);\n}\n");
  const storedFirst = scan(M("  this._elements.set(m.id, el);\n  this._applyElementMarks(el, m);"));
  const escapes = scan(M("  if (m.quick) return el;\n  this._applyElementMarks(el, m);\n  return el;"));
  const braces = scan(M("  const t = '}{ } }';\n  const u = `${'}'} {`;\n  this._applyElementMarks(el, m); // } a brace in a comment\n  return el;"));
  const N = (body) => `_swap(m, oldEl, id) {\n  let newEl = null;\n  switch (m.role) { case 'assistant': newEl = this._renderers.renderAssistantMsg(m); break; }\n${body}\n}\n`;
  const replacedFirst = scan(N("  oldEl.replaceWith(newEl);\n  this._applyElementMarks(newEl, m);"));
  const appendedFirst = scan(M("  this.list.append(el);\n  this._applyElementMarks(el, m);"));
  const otherAppend = scan(M("  el.append(this._badge(m));\n  this._applyElementMarks(el, m);\n  this._elements.set(m.id, el);"));
  const wrapReturn = scan("_quick(m) {\n  if (m.quick) return this._renderers.renderAssistantMsg(m);\n  const el = this._renderers.renderAssistantMsg(m);\n  this._applyElementMarks(el, m);\n  return el;\n}\n");
  const wrapStore = scan("_store(m, id) {\n  this._elements.set(id, this._renderers.renderAssistantMsg(m));\n}\n");
  check('B-8f7a: by SCOPE and ORDER — a mark far from its builder (5 000+ chars) in the same method passes; the next method\'s mark, a store or ANY placement of the built element before the mark (replaceWith, append), an exit carrying it, and a builder whose own statement returns or stores it are each red; another element\'s append is not; braces in strings and comments are text',
    far.unmarked.length === 0 && far.builders === 1 && nextMethod.unmarked.length === 1 && gateOf(/no mark in its own method/.test(nextMethod.unmarked[0]))
    && storedFirst.unmarked.length === 1 && gateOf(/stored/.test(storedFirst.unmarked[0])) && escapes.unmarked.length === 1 && gateOf(/return el/.test(escapes.unmarked[0]))
    && braces.unmarked.length === 0 && braces.builders === 1
    && replacedFirst.unmarked.length === 1 && appendedFirst.unmarked.length === 1 && otherAppend.unmarked.length === 0
    && wrapReturn.unmarked.length === 1 && gateOf(/own statement/.test(wrapReturn.unmarked[0])) && wrapStore.unmarked.length === 1,
    JSON.stringify({ far: far.unmarked, nextMethod: nextMethod.unmarked, storedFirst: storedFirst.unmarked, escapes: escapes.unmarked, braces: braces.unmarked, replacedFirst: replacedFirst.unmarked, appendedFirst: appendedFirst.unmarked, otherAppend: otherAppend.unmarked, wrapReturn: wrapReturn.unmarked, wrapStore: wrapStore.unmarked }));
}

// ── ⓪ b SESSION DEATH RETIRES EVERY CLIENT-HELD "RIGHT NOW" CLAIM ───────
//    (chrome-free wiring pin; the CONSEQUENCE is measured in chrome, leg ⑦)
//    Round 6 closed the two exits the SERVER can see for the compaction
//    stage. Session death is the third one and it is client-side: the wrapper
//    dies, no record ever arrives, and the view keeps its last frame forever.
//    Round 8's verifier found the round-7 fix was ONE LINE SHORT — the
//    compaction stage is not the only claim of that shape held on this view:
//      • `_compactStage`  → "a compaction is running"       (round 7)
//      • `_turnState`     → "the agent is waiting for you"  (round 8, the chip
//                            pulses on a dead session, forever)
//      • `_inFlightTools` → "this tool is executing"        (round 8; the
//                            DORMANT twin — `set_in_progress_tool_use_ids`
//                            never reaches our stdout, so no user sees it
//                            today, but the lane is kept alive by tests and
//                            must be right the day the CLI forwards one)
//    Each is a statement about a process that is GONE, and each is drawn
//    until something overwrites it — nothing ever will. A retirement nobody
//    calls is the 2.331.0 lesson verbatim, so the CALLS are pinned here.
{
  const cv = fs.readFileSync(path.join(repo, 'src/lib/chat-view.js'), 'utf8');
  const exitedAt = cv.indexOf("msg.type === 'exited'");
  // The branch EXACTLY, not a byte window: a call that drifts into the NEXT
  // `else if` must not be counted as this branch's.
  const rest = exitedAt >= 0 ? cv.slice(exitedAt) : '';
  const nextAt = rest.indexOf("} else if (msg.type ===", 10);
  const branch = exitedAt >= 0 ? (nextAt > 0 ? rest.slice(0, nextAt) : rest.slice(0, 2000)) : '';
  check('the client retirement is ONE named method (the twin of the server’s retireCompaction)',
    gateOf(/_retireCompactionStage\(\)\s*\{/.test(cv)) && verdictOf(/compactInFlight\?\.\(\)/.test(cv)), 'no _retireCompactionStage in chat-view.js');
  // …and ONE OWNER for the whole set. Round 7 called the compaction retirement
  // straight from the branch, so "which claims does session death retire" had
  // no home and the answer stayed one line long. Now the branch calls one
  // named method and the ENUMERATION is what this guard reads.
  const ownerAt = cv.indexOf('_retireLiveClaims() {');
  const owner = ownerAt >= 0 ? cv.slice(ownerAt, ownerAt + 700).split('\n  }')[0] : '';
  check("the 'exited' branch calls ONE named retirement (a retirement nobody calls is the 2.331.0 unstaged-wiring class)",
    exitedAt >= 0 && verdictOf(/this\._retireLiveClaims\(\)/.test(branch)), `exitedAt=${exitedAt} branch=${JSON.stringify(branch.slice(0, 300))}`);
  // ONE table, three rows — a fourth live claim added later gets a row here
  // and a leg in ⑦; the shape of the omission is identical every time.
  const CLAIMS = [
    ['the compaction stage (round 7)', /this\._retireCompactionStage\(\)/],
    ['the harness turn-state chip (round 8)', /this\._statusBar\?\.setTurnState\?\.\(null\)/],
    ['the executing-tool run set (round 8, dormant lane)', /this\._onToolsInProgress\(\[\]\)/],
    ['the pending asks the waiting chip names (lane S1)', /this\._setPendingAsks\(\[\]\)/],
  ];
  for (const [what, re] of CLAIMS) {
    check(`…and that retirement retires ${what} — a claim about RIGHT NOW dies with its producer`,
      ownerAt >= 0 && verdictOf(re.test(owner)), `ownerAt=${ownerAt} owner=${JSON.stringify(owner.slice(0, 400))}`);
  }
  // NEGATIVE CONTROLS for this guard: the round-6 shape AND the round-7 shape
  // (which retired the compaction stage and nothing else) must each be
  // REPORTED, or the guard is decoration that would have passed on the very
  // code being fixed — plus an owner that forgot one row.
  const r6branch = "} else if (msg.type === 'exited' && msg.sessionId === sessionId) {\n  this._hideTyping();\n  this._renderers.appendSystem('Session ended.');\n  this._setReadOnly();\n}";
  const r7branch = "} else if (msg.type === 'exited' && msg.sessionId === sessionId) {\n  this._hideTyping();\n  this._retireCompactionStage();\n  this._renderers.appendSystem('Session ended.');\n  this._setReadOnly();\n}";
  const missing = (src) => CLAIMS.filter(([, re]) => !re.test(src)).length;
  check('NEGATIVE CONTROL: the guard detects the round-6 branch (hideTyping + system line + read-only, no retirement at all)',
    !/this\._retireLiveClaims\(\)/.test(r6branch) && missing(r6branch) === CLAIMS.length, String(missing(r6branch)));
  check('NEGATIVE CONTROL: …and the round-7 branch, which retired the compaction stage and nothing else (the shape this round fixes)',
    !/this\._retireLiveClaims\(\)/.test(r7branch) && missing(r7branch) === CLAIMS.length - 1, String(missing(r7branch)));
  const halfOwner = '_retireLiveClaims() {\n    const wasCompacting = this._retireCompactionStage();\n    this._onToolsInProgress([]);\n    this._setPendingAsks([]);\n    return wasCompacting;';
  check('NEGATIVE CONTROL: …and an OWNER that forgot the chip is reported by name (the enumeration is the thing being guarded)',
    missing(halfOwner) === 1 && !CLAIMS[1][1].test(halfOwner), String(missing(halfOwner)));
}

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('  SKIP: no chrome/chromium — the browser measurement did not run'); done(); }

const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs) — a pid-modulo port was a 1-in-20 collision
const wt = `/tmp/vs-turntruth-${process.pid}`;
const fakeHome = `${wt}-home`;
const CWD = `${wt}-cwd`;
const SID = 'b3000000-0000-4000-8000-0000000000b3';

// ── fixture: two answered turns + one PENDING tool call (so a [data-tool-id]
//    card exists to mark as executing). Small on purpose — this suite measures
//    chrome, not paging.
{
  const lines = [];
  let ts0 = Date.now() - 3600e3;
  const ts = () => new Date((ts0 += 5e3)).toISOString();
  const push = (o) => lines.push(JSON.stringify(o));
  let n = 0;
  for (const k of [0, 1]) {
    push({ type: 'user', message: { role: 'user', content: `question ${k}` }, uuid: `u-${n++}`, timestamp: ts() });
    push({ type: 'assistant', message: { id: `msg_a${k}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `answer ${k}` }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: `a-${n++}`, timestamp: ts() });
    push({ type: 'result', subtype: 'success', duration_ms: 5, total_cost_usd: 0.001, timestamp: ts() });
  }
  push({ type: 'user', message: { role: 'user', content: 'run the two tools' }, uuid: `u-${n++}`, timestamp: ts() });
  for (const b of [0, 1]) {
    push({ type: 'assistant', message: { id: `msg_t${b}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: `toolu_${b}`, name: 'Bash', input: { command: `echo ${b}` } }], usage: {} }, uuid: `tu-${n++}`, timestamp: ts() });
  }
  const proj = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
  fs.mkdirSync(proj, { recursive: true });
  fs.mkdirSync(CWD, { recursive: true });
  fs.writeFileSync(path.join(proj, `${SID}.jsonl`), lines.join('\n') + '\n');
}

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
// Overlay the ALREADY-BUILT public/ (the gate's build step ran first); a
// standalone run measures whatever the last `npm run build` produced.
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv({ ...process.env, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }), TMPDIR: SCRUB_TMP }, stdio: 'ignore' });
// 375×667 = the mobile viewport this project measures at. --window-size is the
// OUTER size in headless=new, so the inner viewport is set through CDP below.
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=375,667',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => {
  endsOf([wt, fakeHome, CWD]);   // B-1279 (r12909, slice T): the roots first — what the hub started, by identity
  try { chrome.kill('SIGKILL'); } catch { }
  try { srv.kill('SIGKILL'); } catch { }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  for (const d of [`${wt}-chrome`, fakeHome, CWD]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
};
process.on('exit', cleanup);
for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); break; } catch { await sleep(250); } }

const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { }
  if (!target) await sleep(250);
}
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch { } }
});
const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evaljs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600));
  return r.result?.result?.value;
};
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
for (let i = 0; i < 100; i++) { if (await evaljs('!!(window.app && window.app.ready && window.app.wm)').catch(() => false)) break; await sleep(300); }
await evaljs('window.app.ready.then(() => true)').catch(() => { });
await sleep(1200);

const vp = await evaljs('JSON.stringify({ w: innerWidth, h: innerHeight, mobile: !!(window.app && window.app.isMobile) })');
check(`viewport is the 375×667 mobile shape (${vp})`, gateOf(/"w":375/.test(vp)) && verdictOf(/"h":667/.test(vp)), vp);

const opened = await evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.app.viewSession('${SID}', '${CWD}', 'turn truth');
  for (let i = 0; i < 80; i++) {
    const v = [...(window.app.sessions?.values?.() || [])].pop();
    if (v && v._messageList && v._messageList.querySelectorAll('.chat-msg').length >= 5) { window.__v = v; return { ok: true, n: v._messageList.querySelectorAll('.chat-msg').length }; }
    await sleep(250);
  }
  const v = [...(window.app.sessions?.values?.() || [])].pop();
  window.__v = v || null;
  return { ok: false, n: v?._messageList?.querySelectorAll('.chat-msg').length ?? -1 };
})()`);
check(`the view-only chat rendered the fixture (${JSON.stringify(opened)})`, opened?.ok === true, opened);
if (!opened?.ok) { console.error(pageErrors.join('\n')); done(); }

// ── ① the status bar's THIRD state at 375px ─────────────────────────────────
{
  const before = await evaljs(`(() => {
    const bar = window.__v._statusBar?._element || document.querySelector('.chat-status-bar');
    return JSON.stringify({ hasBar: !!bar, chips: bar ? bar.querySelectorAll('.chat-status-turnstate').length : -1 });
  })()`);
  check('nothing is drawn before the harness reports a state (null ≠ idle ≠ a claim)', verdictOf(/"chips":0/.test(before)), before);
  const idle = await evaljs(`(() => { window.__v._statusBar.setTurnState('idle'); const bar = window.__v._statusBar._element; return bar.querySelectorAll('.chat-status-turnstate').length; })()`);
  check("'idle' and 'running' draw nothing either — the composer's spinner already says that, and one fact must not have two voices", idle === 0, String(idle));
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const sb = window.__v._statusBar;
    sb.setTurnState('requires_action');
    await sleep(120);
    const bar = sb._element;
    const chip = bar.querySelector('.chat-status-turnstate');
    if (!chip) return { chip: false };
    // the ≤768px lane is horizontally SWIPEABLE — a chip past the fold is
    // reachable, not lost; scroll it into view and measure it there.
    chip.scrollIntoView({ block: 'nearest', inline: 'end' });
    await sleep(120);
    const cs = getComputedStyle(chip), br = bar.getBoundingClientRect(), cr = chip.getBoundingClientRect();
    return {
      chip: true, text: chip.textContent.trim(), title: chip.getAttribute('title') || '',
      w: Math.round(cr.width), h: Math.round(cr.height),
      display: cs.display, visibility: cs.visibility,
      insideBar: cr.left >= br.left - 1 && cr.right <= br.right + 1,
      insideViewport: cr.left >= -1 && cr.right <= innerWidth + 1,
      barScrolls: bar.scrollWidth >= bar.clientWidth,
      barOverflowX: getComputedStyle(bar).overflowX,
      barH: Math.round(br.height),
      fold: !!bar.querySelector('.chat-status-more'), // lane mask-value-shape (the strip's step two): there is no ⋯ fold any more — the same two rows at every width
      first: bar.firstElementChild === chip,   // the owner's arrangement (2026-11-14): what asks for the person is FIRST on row 1
    };
  })()`);
  check(`'requires_action' draws the third state at 375×667 (${JSON.stringify(m)})`, m?.chip === true && m.w > 0 && m.h > 0 && m.display !== 'none' && m.visibility !== 'hidden', m);
  check('…it says what it means, and the tooltip names WHO reported it', gateOf(/waiting for you|等你操作|あなた待ち/.test(m?.text || '')) && verdictOf(/harness/.test(m?.title || '')), JSON.stringify([m?.text, m?.title]));
  check('…and at ≤768px it is the FIRST mark of row 1, fully inside the bar and the 375px viewport, never behind a fold (re-pointed by lane mask-value-shape: the strip\'s two rows replaced the swipe lane and its ⋯)', m?.insideBar === true && m?.insideViewport === true && m?.first === true && m?.fold === false, m);
  check('…the bar is at most the arrangement\'s TWO rows (the owner, 2026-11-14: the same two rows at 360 — never a third row eating the space above the input)', m?.barH > 0 && m.barH <= 84, String(m?.barH));
  const back = await evaljs(`(() => { window.__v._statusBar.setTurnState('idle'); return window.__v._statusBar._element.querySelectorAll('.chat-status-turnstate').length; })()`);
  check('…and it goes away again when the harness says idle (the chip is a live state, not a sticky banner)', back === 0, String(back));
}

// ── ② the compaction card: apology → real stage → real OUTCOME ──────────────
// The frames below are EXACTLY what src/server/stdout/claude-stream-json.js
// broadcasts for the real production sequence captured in a session buffer
// (system/status compacting → hook_started SessionStart:compact → system/status
// {status:null, compact_result:'success'}), plus one failure frame. The node
// suite pins that the server builds these; this one pins what the user reads.
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(80);
    const hintEl = () => v._messageList.querySelector('.chat-ctx-full-hint');
    const fallback = hintEl().textContent.trim();
    v._onCompactProgress({ event: 'compact_start', hookType: null, hint: null, result: null, error: null });
    await sleep(60);
    const started = hintEl().textContent.trim();
    v._onCompactProgress({ event: 'hooks_start', hookType: 'SessionStart:compact', hint: null, result: null, error: null });
    await sleep(60);
    const stage1 = hintEl().textContent.trim();
    // the richer (declared) lane's hint still lands if a CLI ever forwards one
    v._onCompactProgress({ event: 'compact_start', hookType: null, hint: 'summarizing 812 messages', result: null, error: null });
    await sleep(60);
    const stage2 = hintEl().textContent.trim();
    const r = hintEl().getBoundingClientRect();
    v._onCompactProgress({ event: 'compact_end', hookType: null, hint: null, result: 'success', error: null });
    await sleep(60);
    const ended = hintEl().textContent.trim();
    const rEnd = hintEl().getBoundingClientRect();
    v._onCompactProgress({ event: 'compact_end', hookType: null, hint: null, result: 'error', error: 'ran out of context' });
    await sleep(60);
    const failedTxt = hintEl().textContent.trim();
    return { fallback, started, stage1, stage2, ended, failedTxt,
             w: Math.round(r.width), inViewport: r.left >= -1 && r.right <= innerWidth + 1,
             wEnd: Math.round(rEnd.width), endInViewport: rEnd.left >= -1 && rEnd.right <= innerWidth + 1 };
  })()`);
  check('before any stage record the card shows the hardcoded 1–2-minute apology (the FALLBACK, unchanged)', verdictOf(/1.2 minutes|1–2|1〜2|do not press Stop|不要按 Stop|Stop を押さないで/.test(m?.fallback || '')), m?.fallback);
  check("the wire's own compaction START (system/status 'compacting') replaces the apology with a live sentence", gateOf(m?.started) && m.started !== m.fallback && verdictOf(/Compact|压缩|圧縮/.test(m.started)), m?.started);
  check('a hooks_start record names the hook phase (the one intermediate stage this lane has)', gateOf(/SessionStart:compact/.test(m?.stage1 || '')) && m.stage1 !== m.fallback, m?.stage1);
  check("a compact_start carries the CLI's own hint text into the card", verdictOf(/summarizing 812 messages/.test(m?.stage2 || '')), m?.stage2);
  // THE ROUND-4 BEHAVIOUR CHANGE, measured: the end of a compaction must not
  // silently revert to "this takes 1–2 minutes, do not press Stop" — the thing
  // it is describing already finished.
  check('compact_end reports the real OUTCOME and never falls back to the apology', gateOf(m?.ended) && m.ended !== m.fallback && verdictOf(/finish|完成|完了/.test(m.ended)), JSON.stringify([m?.ended, m?.fallback]));
  check('…and a FAILED compaction says so, with the CLI’s own reason', gateOf(/ran out of context/.test(m?.failedTxt || '')) && m.failedTxt !== m.fallback, m?.failedTxt);
  check(`the hint fits the 375px viewport (${m?.w}px, no horizontal overflow)`, m?.inViewport === true && m?.w > 0 && m.w <= 375, m);
  check(`…and so does the outcome sentence (${m?.wEnd}px)`, m?.endInViewport === true && m?.wEnd > 0 && m.wEnd <= 375, m);
}

// ── ②b THE STAGE BELONGS TO ITS COMPACTION, NOT TO THE VIEW ────────────────
// Round 4 made a `compact_end` STICK (a card watching the compaction must not
// revert to "this takes 1–2 minutes" the moment it finished). Round-5 finding:
// nothing ever cleared it, so the FIRST compaction of a view — now including
// the AUTO one round 4 wired up, which no user action precedes — permanently
// replaced the guidance card's actionable sentence for the rest of the view's
// life. The exact frames the server builds for the production AUTO capture are
// replayed here with NO card on screen; the card is appended AFTERWARDS, and
// what it must read is the thing it exists to say.
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    for (const el of [...v._messageList.querySelectorAll('.chat-ctx-full')]) el.closest('.chat-msg').remove();
    v._compactStage = null;
    v._renderers.setCompactStage(null);
    // THE PRODUCTION AUTO COMPACTION (data/session-buffers/sess-5-*.buf):
    // status compacting -> hook_started SessionStart:compact -> status null +
    // compact_result success. Nobody typed /compact; there is no card yet.
    v._onCompactProgress({ event: 'compact_start', hookType: null, hint: null, result: null, error: null });
    v._onCompactProgress({ event: 'hooks_start', hookType: 'SessionStart:compact', hint: null, result: null, error: null });
    v._onCompactProgress({ event: 'compact_end', hookType: null, hint: null, result: 'success', error: null });
    await sleep(80);
    const held = JSON.stringify(v._compactStage);
    // ...and only NOW does the context fill up again
    const card = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(80);
    const hint = card.querySelector('.chat-ctx-full-hint');
    const later = hint.textContent.trim();
    const r = hint.getBoundingClientRect();
    const btn = card.querySelector('.chat-ctx-compact-btn');
    // NEGATIVE CONTROL 1: a card built while a compaction IS in flight still
    // opens on the live stage (that is what round 4 bought and must survive).
    v._onCompactProgress({ event: 'compact_start', hookType: null, hint: 'summarizing 812 messages', result: null, error: null });
    await sleep(60);
    const card2 = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(60);
    const liveNew = card2.querySelector('.chat-ctx-full-hint').textContent.trim();
    // NEGATIVE CONTROL 2: the card that WATCHED the compaction keeps its
    // outcome - the round-4 behaviour, unchanged.
    v._onCompactProgress({ event: 'compact_end', hookType: null, hint: null, result: 'success', error: null });
    await sleep(60);
    const watchedEnd = card2.querySelector('.chat-ctx-full-hint').textContent.trim();
    // ...and a THIRD card, built after that end, is actionable again.
    const card3 = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(60);
    const third = card3.querySelector('.chat-ctx-full-hint').textContent.trim();
    for (const el of [card, card2, card3]) el.remove();
    return { held, later, liveNew, watchedEnd, third,
             hasBtn: !!btn, w: Math.round(r.width), inViewport: r.left >= -1 && r.right <= innerWidth + 1 };
  })()`);
  const APOLOGY = /1.2 minutes|1–2|1〜2|do not press Stop|不要按 Stop|Stop を押さないで/;
  check('the terminal stage is still HELD after the compaction (round 4: the last true thing we know)', verdictOf(/compact_end/.test(m?.held || '')), m?.held);
  check('…but a card built AFTER it opens on the actionable guidance, not on "Compaction finished."',
    gateOf(APOLOGY.test(m?.later || '')) && !/finish|完成|完了/.test(m?.later || ''), m?.later);
  check('…with its Compact-now button still there (the card is unchanged apart from the sentence)', m?.hasBtn === true, m);
  check('NEGATIVE CONTROL: a card built while a compaction is IN FLIGHT still opens on the live stage', verdictOf(/summarizing 812 messages/.test(m?.liveNew || '')), m?.liveNew);
  check('NEGATIVE CONTROL: the card that WATCHED the compaction keeps its outcome (round 4 preserved)', verdictOf(/finish|完成|完了/.test(m?.watchedEnd || '')), m?.watchedEnd);
  check('…and the next card after that end is actionable again (the stage never becomes the view’s permanent voice)', verdictOf(APOLOGY.test(m?.third || '')), m?.third);
  check(`the late card's hint still fits the 375px viewport (${m?.w}px)`, m?.inViewport === true && m?.w > 0 && m.w <= 375, m);
}

// ── ②c "ENDED" IS NOT "SUCCEEDED" ───────────────────────────────────────────
// The wire really produces a `compact_end` with NO outcome: a PreCompact hook
// that BLOCKS the compaction makes the CLI emit `sdk_status status:null` with
// no metadata at all, and the retained `compact_progress` lane hardcodes
// result:null on every frame. Nothing was compacted — the card must not say it
// finished.
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    for (const el of [...v._messageList.querySelectorAll('.chat-ctx-full')]) el.closest('.chat-msg').remove();
    v._compactStage = null; v._renderers.setCompactStage(null);
    const card = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(60);
    v._onCompactProgress({ event: 'compact_start', hookType: null, hint: null, result: null, error: null });
    await sleep(40);
    v._onCompactProgress({ event: 'compact_end', hookType: null, hint: null, result: null, error: null });
    await sleep(60);
    const blocked = card.querySelector('.chat-ctx-full-hint').textContent.trim();
    v._onCompactProgress({ event: 'compact_end', hookType: null, hint: null, result: 'success', error: null });
    await sleep(60);
    const success = card.querySelector('.chat-ctx-full-hint').textContent.trim();
    card.remove();
    return { blocked, success };
  })()`);
  check('a compact_end with NO outcome says the compaction ENDED, never that it finished (a hook-blocked compaction compacted nothing)',
    !!m?.blocked && !/finished|完成了|完了しました/.test(m.blocked) && verdictOf(/ended|结束|終了/i.test(m.blocked)), m?.blocked);
  check('…while POSITIVE CONTROL compact_result:"success" does say it finished (the two are not collapsed)',
    gateOf(/finish|完成|完了/.test(m?.success || '')) && m.success !== m.blocked, JSON.stringify([m?.success, m?.blocked]));
}

// ── ②d A COMPACTION THAT ENDS WITHOUT AN OUTCOME RECORD (round 6) ───────────
// The three legs above feed the client frames written BY HAND, which can only
// prove "we render them right". This one asks the REAL server consumer
// (src/server/stdout/claude-stream-json.js, over a fake pty) what it actually
// broadcasts for a compaction that ends the way a hook-blocked one does — no
// `status:null` outcome record, just the turn finishing — and replays THOSE
// frames into the real client. Before round 6 the producer said nothing at
// that exit: the client kept `hooks_start` forever, `compactInFlight()` stayed
// true, and every later "Prompt is too long" card lost the rewind-and-retry
// sentence it exists to give (reproduced on this engine: frames
// ["hooks_start"], _streamingKind null, no compact_end).
{
  const frames = (() => {
    const out = [];
    const stub = () => { };
    const consumer = require(path.join(repo, 'src/server/stdout/claude-stream-json.js')).create({
      activeSessions: new Map(), CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result']),
      _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub,
      noteModelSeen: stub, sbSeenFirst: () => true, hosts: null, usageHistory: null,
      engine: {
        _vsuPending: new Map(), armWorkflowUsageWatcher: stub, kickPoolEval: stub, markLimitBanner: stub,
        maybeRepinLockedModel: stub, maybeStopOnFallback: stub, notePoolAuthFailure: stub, modelsMatch: () => false,
        noteServedModel: (s, m) => { s._servedModel = m; s._servedModelAt = Date.now(); }, noteModelFallback: stub, // 2026-09-13
        noteSessionProduced: stub, noteTurnEnd: stub, recordRateLimitEvent: stub, resolveUsageKey: () => '__g__',
        usageEstimator: { noteLive: stub },
      },
    });
    const pty = { data: null, onData(cb) { pty.data = cb; }, onExit: stub };
    const session = { mode: 'chat', backend: 'claude', cwd: '/tmp', sockName: 'cw-ui-compact', buffer: '', createdAt: Date.now(), _normalizer: { processLive: stub, listeners: [] } };
    consumer.attach(session, 'ui-compact', pty, {
      feedLive: stub, broadcastActiveSessions: stub, readSessionMeta: () => ({}), writeSessionMeta: stub,
      updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub,
      broadcastToSession: (s, id, msg) => { if (msg.type === 'compact-progress') out.push(msg); },
    });
    // ws-handler.js's `/compact` send site, then a PreCompact hook, then the
    // turn simply ends — the shape a BLOCKED compaction leaves on the wire.
    session._streamingKind = 'compacting';
    pty.data(JSON.stringify({ type: 'system', subtype: 'hook_started', hook_name: 'PreCompact:guard', session_id: 'sid-ui' }) + '\n');
    pty.data(JSON.stringify({ type: 'result', subtype: 'success', session_id: 'sid-ui', duration_ms: 1 }) + '\n');
    return out.map(({ event, hookType, hint, result, error }) => ({ event, hookType, hint, result, error }));
  })();
  check(`the REAL producer terminates the compaction it opened (frames ${JSON.stringify(frames.map((f) => f.event))})`,
    frames.length === 2 && frames[0].event === 'hooks_start' && frames[1].event === 'compact_end' && frames[1].result === null,
    JSON.stringify(frames));
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    for (const el of [...v._messageList.querySelectorAll('.chat-ctx-full')]) el.closest('.chat-msg').remove();
    v._compactStage = null; v._renderers.setCompactStage(null);
    const frames = ${JSON.stringify(frames)};
    const card = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(60);
    // CONTROL: mid-compaction (only the frames produced so far) the card really
    // is on the live stage — the terminal frame is what changes, not the lane.
    v._onCompactProgress(frames[0]);
    await sleep(60);
    const mid = card.querySelector('.chat-ctx-full-hint').textContent.trim();
    const midInFlight = v._renderers.compactInFlight();
    const midCard = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(40);
    const midLater = midCard.querySelector('.chat-ctx-full-hint').textContent.trim();
    for (const f of frames.slice(1)) v._onCompactProgress(f);
    await sleep(60);
    const watched = card.querySelector('.chat-ctx-full-hint').textContent.trim();
    const endInFlight = v._renderers.compactInFlight();
    const later = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(60);
    const laterTxt = later.querySelector('.chat-ctx-full-hint').textContent.trim();
    const r = later.querySelector('.chat-ctx-full-hint').getBoundingClientRect();
    for (const el of [card, midCard, later]) el.remove();
    return { mid, midInFlight, midLater, watched, endInFlight, laterTxt,
             w: Math.round(r.width), inViewport: r.left >= -1 && r.right <= innerWidth + 1 };
  })()`);
  const APOLOGY = /1.2 minutes|1–2|1〜2|do not press Stop|不要按 Stop|Stop を押さないで/;
  check('CONTROL: while the hook stage is the last frame the compaction IS in flight — the card names the hook, and a card built then joins it',
    m?.midInFlight === true && gateOf(/PreCompact:guard/.test(m?.mid || '')) && verdictOf(/PreCompact:guard/.test(m?.midLater || '')), JSON.stringify([m?.mid, m?.midLater]));
  check('the producer’s terminal frame ends it: the watching card says the compaction ENDED (never still "running … hooks")',
    !/hooks/i.test(m?.watched || '') && gateOf(/ended|结束|終了/i.test(m?.watched || '')) && !/finished|完成了|完了しました/.test(m?.watched || ''), m?.watched);
  check('…compactInFlight() is false again, so a card built AFTERWARDS opens on the rewind-and-retry guidance the user actually needs',
    m?.endInFlight === false && gateOf(APOLOGY.test(m?.laterTxt || '')) && !/hooks/i.test(m?.laterTxt || ''), JSON.stringify([m?.endInFlight, m?.laterTxt]));
  check(`…and that sentence still fits the 375px viewport (${m?.w}px)`, m?.inViewport === true && m?.w > 0 && m.w <= 375, m);
}

// ── ②d SESSION DEATH IS THE THIRD EXIT (round 7) ──────────────────────
// The wrapper dies mid-compaction: no outcome record, no turn end, nothing —
// the producer is gone, so no frame can ever arrive. Before this the view kept
// the last mid-compaction frame forever (compactInFlight() true), and every
// later guidance card opened on "Compacting: running <hook> hooks…" for a
// process that no longer exists. Measured on the real client at 375×667.
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    for (const el of [...v._messageList.querySelectorAll('.chat-ctx-full')]) el.closest('.chat-msg').remove();
    v._compactStage = null; v._renderers.setCompactStage(null);
    // mid-compaction, exactly the shape the server broadcasts
    v._onCompactProgress({ event: 'compact_start', hookType: null, hint: null, result: null, error: null });
    v._onCompactProgress({ event: 'hooks_start', hookType: 'PreCompact:guard', hint: null, result: null, error: null });
    const watching = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(60);
    const midTxt = watching.querySelector('.chat-ctx-full-hint').textContent.trim();
    const midInFlight = v._renderers.compactInFlight();
    // …and now the session dies. THE call the 'exited' branch makes.
    const retired = v._retireLiveClaims();
    await sleep(60);
    const watchedTxt = watching.querySelector('.chat-ctx-full-hint').textContent.trim();
    const endInFlight = v._renderers.compactInFlight();
    const later = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(60);
    const laterTxt = later.querySelector('.chat-ctx-full-hint').textContent.trim();
    // NEGATIVE CONTROL: a view that never compacted must not be made to claim
    // one ended. Fresh state, same call.
    v._compactStage = null; v._renderers.setCompactStage(null);
    const retiredAgain = v._retireLiveClaims();
    const virgin = v._renderers.appendContextFullCard('Prompt is too long');
    await sleep(60);
    const virginTxt = virgin.querySelector('.chat-ctx-full-hint').textContent.trim();
    const r = later.querySelector('.chat-ctx-full-hint').getBoundingClientRect();
    for (const el of [watching, later, virgin]) el.remove();
    return { midTxt, midInFlight, retired, watchedTxt, endInFlight, laterTxt, retiredAgain, virginTxt,
             stage: JSON.stringify(v._compactStage), w: Math.round(r.width), inViewport: r.left >= -1 && r.right <= innerWidth + 1 };
  })()`);
  const APOLOGY2 = /1.2 minutes|1–2|1〜2|do not press Stop|不要按 Stop|Stop を押さないで/;
  check('CONTROL: mid-compaction the card really is holding a LIVE stage (the failure needs something to get stuck on)',
    m?.midInFlight === true && verdictOf(/PreCompact:guard/.test(m?.midTxt || '')), JSON.stringify([m?.midInFlight, m?.midTxt]));
  check('session death RETIRES the stage: the watching card stops claiming a compaction is running',
    m?.retired === true && m?.endInFlight === false && !/hooks/i.test(m?.watchedTxt || ''), JSON.stringify([m?.retired, m?.endInFlight, m?.watchedTxt]));
  check('…and it says ENDED, never FINISHED — nothing told us the compaction worked (round 5’s law at the third exit)',
    gateOf(/ended|结束|終了/i.test(m?.watchedTxt || '')) && !/finished|完成了|完了しました/.test(m?.watchedTxt || ''), m?.watchedTxt);
  check('…so a card built after the session died opens on the rewind-and-retry guidance again',
    gateOf(APOLOGY2.test(m?.laterTxt || '')) && !/hooks/i.test(m?.laterTxt || ''), m?.laterTxt);
  check('NEGATIVE CONTROL: a view that never compacted is NOT made to claim one ended (the retirement is guarded, not unconditional)',
    m?.retiredAgain === false && gateOf(APOLOGY2.test(m?.virginTxt || '')) && !/ended|结束|終了/i.test(m?.virginTxt || ''), JSON.stringify([m?.retiredAgain, m?.virginTxt]));
  check(`…and the restored guidance still fits the 375px viewport (${m?.w}px)`, m?.inViewport === true && m?.w > 0 && m.w <= 375, m);
}

// ── r12881 (lane lg-providers, 主开发 r12883 / r12897): A CODEX RESUME STILL LOADING — the hub's word drawn as ONE status line that
// updates (the history's size and how long, the page's own seconds) with its Cancel — the CONVERSATION's OWN END (App.killSession,
// caught here: nothing reaches a hub); the line STANDS AGAIN after a rebuild of the messages took it (B4); the session's «exited» takes
// it away and, where this page pressed Cancel, says «You cancelled…» once; an ended resume's notice drawn through the renderer's system
// branch in the page's words. Checked by structure and numbers in whatever language the page speaks; every wait is on a fact, bounded.
{
  const m = await evaljs(`(async () => {
    const v = window.__v, kills = [], wasKill = v.app.killSession;
    v.app.killSession = (id, bsid) => { kills.push(id); };
    const until = async (pred, ms) => { let w = 0; while (!pred() && w < ms) { await new Promise((r) => setTimeout(r, 50)); w += 50; } return w; };
    const lineEl = () => v._messageList.querySelector('.chat-resume-loading');
    const wordsOf = () => (lineEl() && lineEl().querySelector('.chat-resume-words') ? lineEl().querySelector('.chat-resume-words').textContent : '');
    v._resumeLoadingSay({ state: 'loading', bytes: 865075200, startedAt: Date.now() - 190000 });
    const words1 = wordsOf();
    const waited = await until(() => wordsOf() !== words1, 3000);
    const words2 = wordsOf();
    v._resumeLoadingSay({ state: 'loading', bytes: 865075200, startedAt: Date.now() - 190000 });
    const lines = v._messageList.querySelectorAll('.chat-resume-loading').length;
    lineEl().remove();   // a rebuild of the messages takes the line
    const restoodIn = await until(() => !!lineEl(), 2500);
    const restood = !!lineEl() && v._messageList.querySelectorAll('.chat-resume-loading').length === 1;
    const cancel = lineEl() ? lineEl().querySelector('.chat-resume-cancel') : null;
    if (cancel) { cancel.click(); cancel.click(); }
    const disabled = !!(cancel && cancel.disabled);
    v._resumeLoadingEnded();   // the session's «exited» after the press
    const gone = !lineEl();
    const saidEls = [...v._messageList.querySelectorAll('.chat-resume-ended')];
    const said = saidEls.map((e) => e.textContent);
    for (const e of saidEls) e.remove();
    // r12958 (6): the program's END RECORD arriving BEFORE «exited» on the page that pressed reads «You cancelled», never «ended», once
    v._resumeLoadingSay({ state: 'loading', bytes: 865075200, startedAt: Date.now() - 190000 });
    await until(() => !!lineEl(), 2500);
    lineEl().querySelector('.chat-resume-cancel').click();
    v._resumeLoadingSay({ state: 'ended' });   // the hub's word: the load ended
    const early = v._renderers.renderSystemMsg({ id: 'rw-end-early', role: 'system', status: 'complete', noticeKind: 'resume-ended', content: [{ type: 'resume_ended', why: 'exit', ms: 190000, bytes: 865075200, lineBytes: null, unsent: 0 }] });
    const earlyText = early && early.el ? early.el.textContent : '';
    v._resumeLoadingEnded();   // then «exited»
    const afterExit = [...v._messageList.querySelectorAll('.chat-resume-ended')];
    const earlyCount = afterExit.length;
    for (const e of afterExit) e.remove();
    // r12958 (6): a kill that answers a FAILURE gives the Cancel back — no control stays greyed for good
    v._resumeLoadingSay({ state: 'loading', bytes: null, startedAt: Date.now() - 5000 });
    await until(() => !!lineEl(), 2500);
    const c2 = lineEl().querySelector('.chat-resume-cancel'); c2.click();
    const greyed = c2.disabled === true;
    v._resumeCancelGiveBack();   // the view's «killed» with ok false
    const givenBack = c2.disabled === false;
    v._resumeLoadingSay({ state: 'none' });
    v._resumeLoadingSay({ state: 'loading', bytes: null, startedAt: Date.now() - 5000 });
    v._resumeLoadingEnded();   // an «exited» with NO press of this page: the line goes, nothing is said
    const quietEnd = !lineEl() && !v._messageList.querySelector('.chat-resume-ended');
    const notice = v._renderers.renderSystemMsg({ id: 'rw-end-1', role: 'system', status: 'complete', noticeKind: 'resume-ended', content: [{ type: 'resume_ended', why: 'exit', ms: 190000, bytes: 865075200, lineBytes: null }] });
    const noticeText = notice && notice.el ? notice.el.textContent : '';
    if (notice && notice.el) notice.el.remove();
    v.app.killSession = wasKill;
    return { words1, words2, waited, lines, restoodIn, restood, kills, sid: v.sessionId, disabled, gone, said, quietEnd, noticeText, earlyText, earlyCount, greyed, givenBack };
  })()`);
  check('r12881: a Codex resume still loading is ONE status line naming the history\'s size and how long (825.0 MB, 3:1x), its seconds counted on by the page', verdictOf(/825\.0 MB/.test(m?.words1 || '')) && verdictOf(/3:1\d/.test(m?.words1 || '')) && (m?.words2 || '') !== (m?.words1 || '') && m?.lines === 1, JSON.stringify(m));
  check('…r12897 B4: a rebuild of the messages that takes the line finds it standing again (one line, within its tick)', m?.restood === true && typeof m?.restoodIn === 'number' && m.restoodIn < 2500, JSON.stringify({ restood: m?.restood, restoodIn: m?.restoodIn }));
  check('…r12897 B1/B2: its Cancel is the CONVERSATION\'s OWN END (App.killSession), pressed ONCE however often clicked; the session\'s «exited» takes the line and says «You cancelled…» where it was pressed', Array.isArray(m?.kills) && m.kills.length >= 1 && m.kills[0] === m?.sid && m?.disabled === true && m?.gone === true && Array.isArray(m?.said) && m.said.length === 1 && verdictOf(/3:1\d/.test(m.said[0] || '')), JSON.stringify(m));
  check('…r12958 (6): on the page that pressed, the program\'s end record arriving BEFORE «exited» reads «You cancelled» (as the press\'s own words) — said ONCE, never «the program ended»', (m?.earlyText || '').length > 0 && (m?.earlyText || '').replace(/\d/g, '#') === (m?.said?.[0] || '').replace(/\d/g, '#') && m?.earlyCount === 1 && !/Codex program ended|程序已结束|プログラムが終了/.test(m?.earlyText || ''), JSON.stringify({ earlyText: m?.earlyText, earlyCount: m?.earlyCount }));
  check('…r12958 (6): a kill that answers a failure gives the Cancel back (greyed while it is asked, pressable again after)', m?.greyed === true && m?.givenBack === true, JSON.stringify({ greyed: m?.greyed, givenBack: m?.givenBack }));
  check('…an «exited» this page did not cancel takes the line and says nothing (only a person\'s press is «You cancelled»)', m?.quietEnd === true, JSON.stringify(m));
  check('…an ended resume is said in the page\'s words — how long, and never the bare English of a timed-out call', verdictOf(/3:10/.test(m?.noticeText || '')) && !/timed out|120000|thread\/resume/.test(m?.noticeText || ''), m?.noticeText);
}

// ── ③ retraction: two kinds, two treatments ─────────────────────────────────
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    const users = v._messages.filter((x) => x.role === 'user');
    const assts = v._messages.filter((x) => x.role === 'assistant');
    const rollbackId = users[users.length - 1].id, supersededId = assts[assts.length - 1].id;
    v._applyRewound({ harness: 'codex', numTurns: 1, ids: [rollbackId], kind: 'rollback', ts: Date.now() });
    v._applyRewound({ harness: 'claude', toMessageId: supersededId, ids: [supersededId], kind: 'superseded', ts: Date.now() });
    await sleep(120);
    const rb = v._elements.get(rollbackId), sup = v._elements.get(supersededId);
    const rbCs = getComputedStyle(rb), supCs = getComputedStyle(sup);
    const rbRect = rb.getBoundingClientRect();
    const tag = rb.querySelector('.chat-rewound-tag');
    // idempotence: the same op again (a reconnect replay) must not double the tag
    v._applyRewound({ harness: 'codex', numTurns: 1, ids: [rollbackId], kind: 'rollback', ts: Date.now() });
    await sleep(60);
    return {
      rollbackVisible: supCs.display === 'none' ? true : true,
      rbDisplay: rbCs.display, rbOpacity: Number(rbCs.opacity), rbH: Math.round(rbRect.height),
      rbInViewport: rbRect.left >= -1 && rbRect.right <= innerWidth + 1,
      supDisplay: supCs.display,
      tagText: tag ? tag.textContent.trim() : null,
      tagCount: rb.querySelectorAll('.chat-rewound-tag').length,
      modelRewound: v._messages.find((x) => x.id === rollbackId)?.rewound || null,
    };
  })()`);
  check('a codex ROLLBACK stays on screen, dimmed (hiding it would silently rewrite what the reader remembers)', m?.rbDisplay !== 'none' && m?.rbH > 0 && m?.rbOpacity > 0 && m.rbOpacity < 1, m);
  check('…wearing a "rewound" tag that says why', !!m?.tagText, m?.tagText);
  check('a claude TOMBSTONE is REMOVED instead — the CLI\'s own instruction for a superseded partial', m?.supDisplay === 'none', m?.supDisplay);
  check('the op is idempotent: a replayed op does not stack a second tag', m?.tagCount === 1, String(m?.tagCount));
  // The model field is a PRECONDITION for leg ⑤, not evidence — "so a
  // re-render keeps it" was the claim the round-2 verifier falsified (the
  // replacement paths dropped the DOM mark while this field stayed set).
  check('…and the client message model carries the mark too (the precondition leg ⑤ then MEASURES)', m?.modelRewound === 'rollback', String(m?.modelRewound));
  check(`the struck message still fits the 375px viewport (h=${m?.rbH})`, m?.rbInViewport === true, m);
}

// ── ④ the tool-granular run set — DORMANT, and pinned as dormant ────────────
// Round 4: no harness reports one today (caps.inProgressTools is false
// everywhere — claude's record never leaves the CLI's host callback, measured
// on the wire by test-stdout-registry's leg ⓕ). These legs therefore describe
// CODE, not a shipped user-visible behaviour: they keep the rendering honest
// for the day a harness does report a run set, and the caps row is what stops
// any surface from claiming the dot in the meantime. The first assert below is
// the honesty pin — if a caps row ever turns true, this leg's framing must be
// revisited together with it.
{
  {
    const { capsOf, BACKEND_CAPS } = require(path.join(repo, 'src/backend-caps.js'));
    check('this leg exercises DORMANT code: no harness declares inProgressTools, so no user sees a dot today',
      gateOf(Object.values(BACKEND_CAPS).every((r) => r.inProgressTools === false)) && capsOf('claude').inProgressTools === false,
      'a harness now claims a run set — re-read this leg: it is written as "the code is ready", not "the user sees this"');
  }
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    const cards = [...v._messageList.querySelectorAll('[data-tool-id]')];
    const ids = cards.map((c) => c.dataset.toolId);
    v._onToolsInProgress([ids[0]]);
    await sleep(80);
    const marked = cards.map((c) => c.classList.contains('chat-tool-inflight'));
    const dot = cards[0].querySelector('.chat-tool-label') ? getComputedStyle(cards[0].querySelector('.chat-tool-label'), '::after').content : '(no label)';
    v._onToolsInProgress([]);
    await sleep(60);
    const cleared = cards.map((c) => c.classList.contains('chat-tool-inflight'));
    return { n: cards.length, ids, marked, cleared, dot };
  })()`);
  check(`the fixture has two pending tool cards (${m?.n})`, m?.n === 2, m);
  check('only the tool the harness says is EXECUTING is marked — a pending card is not a running one (it may be sitting on a permission prompt)', JSON.stringify(m?.marked) === '[true,false]', m);
  check('…and the resolved set is authoritative: an empty set clears every mark (a delta record, a resolved view)', JSON.stringify(m?.cleared) === '[false,false]', m);
}

// ── ⑤ EVERY per-element mark survives EVERY rebuild ─────────────────────────
//    Round-2 finding, reproduced here before the fix: a mark written straight
//    to the DOM at its origin (`_applyRewound`, `_onToolsInProgress`) died at
//    the next element REPLACEMENT, and three code paths build an element for a
//    message. The claude tombstone case ALWAYS gets one — the message it
//    retracts is a streaming partial, and MessageManager._finalizeStreaming
//    emits `{op:'edit', fields:{status:'complete'}}` for exactly that message
//    at the next `result`. Measured as COMPUTED STYLE (the no-global-.hidden
//    law: never by the class being present), at 375×667, with two negative
//    controls that must stay unmarked through all of it.
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    const assts = v._messages.filter((x) => x.role === 'assistant');
    const users = v._messages.filter((x) => x.role === 'user');
    const supId = assts[assts.length - 1].id;   // marked 'superseded' in leg ③
    const rbId = users[users.length - 1].id;    // marked 'rollback' in leg ③
    const ctrlId = assts[0].id;                 // NEGATIVE CONTROL: never retracted
    const cards = [...v._messageList.querySelectorAll('[data-tool-id]')];
    const msgA = cards[0].dataset.msgId, msgB = cards[1].dataset.msgId;
    v._onToolsInProgress([cards[0].dataset.toolId]); // A executes, B only pends
    await sleep(80);
    const styleOf = (id) => {
      const el = v._elements.get(id); if (!el) return { gone: true };
      const cs = getComputedStyle(el);
      return { display: cs.display, opacity: Number(cs.opacity), tags: el.querySelectorAll('.chat-rewound-tag').length };
    };
    const dotOf = (id) => {
      const el = v._elements.get(id); if (!el) return { gone: true };
      const lab = el.querySelector('.chat-tool-label');
      const af = lab ? getComputedStyle(lab, '::after') : null;
      return { cls: el.classList.contains('chat-tool-inflight'), content: af ? af.content : '(no label)', w: af ? af.width : '(no label)' };
    };
    const shot = () => ({ sup: styleOf(supId), rb: styleOf(rbId), ctrl: styleOf(ctrlId), toolA: dotOf(msgA), toolB: dotOf(msgB) });
    const s0 = shot();
    // ① the status-transition re-render inside _onEditMessage
    for (const id of [supId, rbId, ctrlId, msgA, msgB]) v._onOp({ op: 'edit', id, fields: { status: 'complete' } });
    await sleep(160);
    const s1 = shot();
    // ② _rerenderVisible — the full rebuild a compact-mode toggle runs
    v._rerenderVisible();
    await sleep(160);
    const s2 = shot();
    // ③ the CREATE path — page out and back in, exactly what a trim followed
    //    by _extendTop does (_renderDetached → _onCreateMessage)
    v._loadingHistory = true;
    for (const id of [supId, rbId, ctrlId, msgA, msgB]) {
      const el = v._elements.get(id), msg = v._messages.find((x) => x.id === id);
      const anchor = el.nextSibling;
      v._renderedMsgIds.delete(id); v._elements.delete(id); el.remove();
      const fresh = v._renderDetached(msg);
      if (fresh) v._messageList.insertBefore(fresh, anchor);
    }
    v._loadingHistory = false;
    await sleep(160);
    const s3 = shot();
    return { s0, s1, s2, s3, inflightStillHeld: !!(v._inFlightTools && v._inFlightTools.has(cards[0].dataset.toolId)) };
  })()`);
  const stages = m ? [m.s0, m.s1, m.s2, m.s3] : [];
  const names = ['before any rebuild', 'after the _onEditMessage status re-render', 'after _rerenderVisible', 'after a page-out/page-in (create path)'];
  const supHidden = stages.map((s) => s?.sup?.display);
  check(`the tombstoned partial stays REMOVED through all three rebuilds (computed display: ${JSON.stringify(supHidden)}) — an edit op used to bring a retracted answer back on screen`, supHidden.length === 4 && verdictOf(supHidden.every((d) => d === 'none')), JSON.stringify(m?.s1?.sup));
  const rbOk = stages.map((s) => s?.rb).every((r) => r && r.display !== 'none' && r.opacity > 0 && r.opacity < 1 && r.tags === 1);
  check(`…and the rollback stays struck: dimmed, exactly one tag, at every stage (${JSON.stringify(stages.map((s) => [s?.rb?.opacity, s?.rb?.tags]))})`, verdictOf(rbOk), JSON.stringify(stages.map((s) => s?.rb)));
  const dotOk = stages.map((s) => s?.toolA).every((d) => d && d.cls === true && d.w === '6px');
  check(`the EXECUTING tool keeps its dot through all three rebuilds (computed ::after width: ${JSON.stringify(stages.map((s) => s?.toolA?.w))}) — for a long-running tool no second delta ever comes`, verdictOf(dotOk), JSON.stringify(stages.map((s) => s?.toolA)));
  check('…and the view still holds the id, so the dot is re-derived from state, not remembered by an element', m?.inflightStillHeld === true, JSON.stringify(m?.inflightStillHeld));
  const ctrlOk = stages.map((s) => s?.ctrl).every((c) => c && c.display !== 'none' && c.opacity === 1 && c.tags === 0);
  check(`NEGATIVE CONTROL: a message that was never retracted is untouched by every rebuild (${JSON.stringify(stages.map((s) => [s?.ctrl?.display, s?.ctrl?.opacity, s?.ctrl?.tags]))})`, verdictOf(ctrlOk), JSON.stringify(stages.map((s) => s?.ctrl)));
  const ctrlDotOk = stages.map((s) => s?.toolB).every((d) => d && d.cls === false && d.w !== '6px');
  check(`NEGATIVE CONTROL: the PENDING-but-not-executing tool never gains a dot on a rebuild (${JSON.stringify(stages.map((s) => s?.toolB?.w))}) — re-deriving must not mark everything`, verdictOf(ctrlDotOk), JSON.stringify(stages.map((s) => s?.toolB)));
}

// ── ⑥ the FOURTH builder: the huge-session gap/seek renderer ───────────────
//    Round-3 finding, reproduced here before the fix. `_renderGapMsg`
//    (chat-view-seek.js) builds a message element for every record of a seek
//    slab and applied NONE of the per-element marks — it carries only
//    `.chat-gap-msg`, `dataset.line` and `dataset.ts`, and its elements never
//    enter `this._elements`, which is the set leg ⑤'s hook is keyed to.
//    REACHABILITY IS REAL, and it is exactly the case §2.10 exists for: codex
//    carries `thread_rolled_back` in the ROLLOUT (verified on the owner's two
//    real rollouts), the server's `gapSlab` normalizes the slab through the
//    same message manager, so a slab genuinely arrives with `rewound` set —
//    and past 34MB (JSONL_HEAD_BYTES + JSONL_TAIL_BYTES) the seek path is the
//    ONLY way to read that history. The reader could not tell the agent had
//    taken those turns back.
//    Measured the way leg ⑤ is: COMPUTED STYLE off a gap element that is IN
//    the document (a detached element has no computed style), with the same
//    two negative controls.
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v;
    const assts = v._messages.filter((x) => x.role === 'assistant');
    const users = v._messages.filter((x) => x.role === 'user');
    const supMsg = assts[assts.length - 1];  // 'superseded' (marked in leg ③)
    const rbMsg = users[users.length - 1];   // 'rollback'   (marked in leg ③)
    const ctrlMsg = assts[0];                // NEGATIVE CONTROL: never retracted
    const cards = [...v._messageList.querySelectorAll('[data-tool-id]')].filter((c) => !c.classList.contains('chat-gap-msg'));
    const toolA = v._messages.find((x) => x.id === cards[0].dataset.msgId);
    const toolB = v._messages.find((x) => x.id === cards[1].dataset.msgId);
    v._onToolsInProgress([cards[0].dataset.toolId]); // A executes, B only pends
    await sleep(80);
    // Render each through the GAP path and put it in the document, exactly as
    // _loadEarlierGap does (it inserts before the sentinel; the parent is the
    // same message list either way).
    const built = [];
    const gap = (msg) => { const el = v._renderGapMsg(msg); if (el) { v._messageList.appendChild(el); built.push(el); } return el; };
    const supEl = gap(supMsg), rbEl = gap(rbMsg), ctrlEl = gap(ctrlMsg), aEl = gap(toolA), bEl = gap(toolB);
    await sleep(140);
    const styleOf = (el) => { if (!el) return { gone: true }; const cs = getComputedStyle(el); return { display: cs.display, opacity: Number(cs.opacity), tags: el.querySelectorAll('.chat-rewound-tag').length }; };
    const dotOf = (el) => { if (!el) return { gone: true }; const lab = el.querySelector('.chat-tool-label'); const af = lab ? getComputedStyle(lab, '::after') : null; return { cls: el.classList.contains('chat-tool-inflight'), w: af ? af.width : '(no label)' }; };
    const out = {
      n: built.length,
      gapClass: built.every((e) => e.classList.contains('chat-gap-msg')),
      notInElements: built.every((e) => ![...v._elements.values()].includes(e)),
      sup: styleOf(supEl), rb: styleOf(rbEl), ctrl: styleOf(ctrlEl),
      toolA: dotOf(aEl), toolB: dotOf(bEl),
      rbRect: rbEl ? (() => { const r = rbEl.getBoundingClientRect(); return { w: Math.round(r.width), inViewport: r.left >= -1 && r.right <= innerWidth + 1 }; })() : null,
      modelMarks: [supMsg.rewound || null, rbMsg.rewound || null, ctrlMsg.rewound || null],
    };
    for (const e of built) e.remove();  // leave the live view exactly as found
    return out;
  })()`);
  check(`the gap renderer built all five elements and they are gap elements OUTSIDE _elements (${JSON.stringify([m?.n, m?.gapClass, m?.notInElements])})`,
    m?.n === 5 && m?.gapClass === true && m?.notInElements === true, m);
  check(`a tombstoned partial reached through a GAP SLAB is REMOVED, like everywhere else (computed display: ${m?.sup?.display})`,
    m?.sup?.display === 'none', JSON.stringify(m?.sup));
  check(`…a codex ROLLBACK reached through a gap slab is struck in place: dimmed, exactly one tag (${JSON.stringify([m?.rb?.display, m?.rb?.opacity, m?.rb?.tags])})`,
    gateOf(m?.rb) && m.rb.display !== 'none' && m.rb.opacity > 0 && m.rb.opacity < 1 && m.rb.tags === 1, JSON.stringify(m?.rb));
  check(`…and the EXECUTING tool card keeps its dot on the gap path too (computed ::after width: ${m?.toolA?.w})`,
    m?.toolA?.cls === true && m?.toolA?.w === '6px', JSON.stringify(m?.toolA));
  check(`NEGATIVE CONTROL: a never-retracted message renders through the gap path untouched (${JSON.stringify([m?.ctrl?.display, m?.ctrl?.opacity, m?.ctrl?.tags])})`,
    gateOf(m?.ctrl) && m.ctrl.display !== 'none' && m.ctrl.opacity === 1 && m.ctrl.tags === 0, JSON.stringify(m?.ctrl));
  check(`NEGATIVE CONTROL: the PENDING-but-not-executing tool gains no dot on the gap path (${m?.toolB?.w})`,
    m?.toolB?.cls === false && m?.toolB?.w !== '6px', JSON.stringify(m?.toolB));
  check(`the struck gap message still fits the 375px viewport (w=${m?.rbRect?.w})`, m?.rbRect?.inViewport === true, JSON.stringify(m?.rbRect));
  check('…and the model marks are unchanged by the gap render (it READS view state, it must never write it)',
    JSON.stringify(m?.modelMarks) === '["superseded","rollback",null]', JSON.stringify(m?.modelMarks));
}

// ── ⑦ SESSION DEATH RETIRES THE CHIP AND THE DOT (round 8) ────────────────
//    The behaviour behind ⓪b's wiring pin, measured on the real client and
//    driven through the REAL dispatcher, because the defect IS the dispatcher
//    branch — calling the retirement directly would exercise the method while
//    the bug lives one level up (that is exactly how round 7 shipped it).
//    Failure mode: a session terminated or crashed while the turn was PARKED
//    keeps a pulsing "waiting for you — the turn is paused, not finished
//    (reported by the harness)" chip forever, on a dead session.
//
//    `window.__v` CANNOT be used for this: a view-only ChatView installs a
//    MINIMAL handler (`msg` ops only, chat-view.js's `if (this._readOnly)`
//    early return), so it never receives a turn-state push in the first place
//    — the claims only exist on a LIVE view. So this leg builds one the way
//    session-lifecycle does (`new ChatView(winInfo, app.ws, id, app)`, no
//    options = live) on its own window, and closes it again. No session is
//    spawned: the frames are the ws frames the server sends, fed to the real
//    `_handler`, which is the code under test.
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const CV = window.__v.constructor;
    const app = window.app;
    const SID = 'live-b3r8-' + Date.now().toString(36);
    const win = app.wm.createWindow({ title: 'turn-truth live', type: 'chat' });
    const live = new CV(win, app.ws, SID, app);
    window.__live = { view: live, winId: win.id };
    await sleep(200);
    const sb = live._statusBar;
    const chips = () => sb._element.querySelectorAll('.chat-status-turnstate').length;
    const built = { handler: typeof live._handler === 'function', readOnly: !!live._readOnly, chips: chips() };
    // a tool card to carry the executing dot. CLONED from a message the real
    // normalizer produced for the fixture (never a hand-written shape — the
    // "fixture self-consistent but production dead" class), re-identified so
    // it is this view's own message.
    const srcCard = [...window.__v._messageList.querySelectorAll('[data-tool-id]')].filter((c) => !c.classList.contains('chat-gap-msg'))[0];
    const src = window.__v._messages.find((x) => x.id === srcCard.dataset.msgId);
    const clone = JSON.parse(JSON.stringify(src));
    clone.id = 'live-tool-msg-1';
    const toolId = srcCard.dataset.toolId;
    live._onCreateMessage(clone);
    await sleep(120);
    const card = live._messageList.querySelector('[data-tool-id="' + toolId + '"]');
    const dot = () => (card ? card.classList.contains('chat-tool-inflight') : null);
    // THE HARNESS PARKS THE TURN — the exact ws frames the server broadcasts
    live._handler({ type: 'streaming-label', sessionId: SID, label: 'running Bash', kind: null });
    live._handler({ type: 'turn-state', sessionId: SID, state: 'requires_action' });
    live._handler({ type: 'tools-in-progress', sessionId: SID, ids: [toolId] });
    await sleep(160);
    const parked = { chips: chips(), state: sb._turnState, dot: dot(),
      text: (sb._element.querySelector('.chat-status-turnstate') || {}).textContent || '' };
    // NEGATIVE CONTROL: ANOTHER session's death must change nothing here
    live._handler({ type: 'exited', sessionId: SID + '-someone-else', reason: null, detail: 'not ours' });
    await sleep(120);
    const other = { chips: chips(), state: sb._turnState, dot: dot(), readOnly: !!live._readOnly };
    // …and now THIS session dies
    live._handler({ type: 'exited', sessionId: SID, reason: null, detail: 'wrapper died' });
    await sleep(200);
    const dead = { chips: chips(), state: sb._turnState, dot: dot(),
      held: live._inFlightTools ? live._inFlightTools.size : -1,
      readOnly: !!live._readOnly,
      ended: /Session ended|${zhSays('Session ended')}|セッションが終了/.test(live._messageList.textContent || '') };
    // teardown: only the window this chain created (never a heuristic match)
    try { live.dispose(); } catch (e) {}
    try { app.wm.closeWindow(window.__live.winId); } catch (e) {}
    window.__live = null;
    return { built, parked, other, dead };
  })()`);
  check(`CONTROL: a LIVE ChatView was built (full dispatcher, not the read-only stub) with no chip on it yet (${JSON.stringify(m?.built)})`,
    m?.built?.handler === true && m?.built?.readOnly === false && m?.built?.chips === 0, JSON.stringify(m?.built));
  check(`CONTROL: the harness parked the turn, so the chip is UP before the session dies (${JSON.stringify(m?.parked)})`,
    m?.parked?.chips === 1 && m?.parked?.state === 'requires_action' && verdictOf(/waiting for you|等你操作|あなた待ち/.test(m?.parked?.text || '')), JSON.stringify(m?.parked));
  check('CONTROL: …and the executing-tool dot is on the card too (the dormant twin of the same claim)', m?.parked?.dot === true, JSON.stringify(m?.parked));
  check('NEGATIVE CONTROL: ANOTHER session dying leaves this view untouched — the retirement is session-scoped, never unconditional',
    m?.other?.chips === 1 && m?.other?.state === 'requires_action' && m?.other?.dot === true && m?.other?.readOnly === false, JSON.stringify(m?.other));
  check('session death RETIRES the "waiting for you" chip — a pulsing claim about RIGHT NOW must not outlive its producer',
    m?.dead?.chips === 0 && m?.dead?.state === null, JSON.stringify(m?.dead));
  check('…and the executing-tool dot goes with it (nothing is executing inside a process that is gone)',
    m?.dead?.dot === false && m?.dead?.held === 0, JSON.stringify(m?.dead));
  check('…while the rest of the branch is unchanged: the session-ended notice is written and the view went read-only',
    m?.dead?.ended === true && m?.dead?.readOnly === true, JSON.stringify(m?.dead));
}

// ── B-e243 piece one (lane lg-providers, 主开发 r12727 / r12733): THE VENDOR REFUSED THIS CONVERSATION's MODEL — the card a marked failed
// turn draws (the measured case: a remote COMPACT task's failure words carrying the codes): ONE sentence naming the machine by the name
// the page shows, the two doors (Manage agents at that machine; the conversation's own model picker), the raw words under «Details» as
// TEXT — and nothing pressed by itself. Checked by its structure and names, in whatever language the page speaks.
// THE FOLLOW (主开发 r12808): F5 the card is drawn from a MARKED MESSAGE through the renderer's error branch (renderSystemMsg — the road
// every failed turn takes), never the card's function called by hand, and the machine's name is WAITED FOR as a fact (bounded), never a
// sleep; F2 a later compaction's resolver dims and strikes the context-full card beside it and passes the refused card by.
{
  const m = await evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const v = window.__v, R = v._renderers;
    const wasApp = R.app, app = R.app || (R.app = {});
    const agents = [], picks = [];
    const wasAgents = app._showAgentsFor, wasPick = R._onOpenModelPicker, wasCtx = R._getSessionCtx, wasName = app.hostName, wasEnsure = app._ensureHostNames;
    app._showAgentsFor = (h) => { agents.push(h); };
    R._onOpenModelPicker = () => { picks.push(1); return true; };
    R._getSessionCtx = () => ({ host: 'h-dev7' });
    let named = false;   // App's names arrive after the card is drawn: the sentence is said again with the machine's name
    app.hostName = (id) => (named && id === 'h-dev7' ? 'build box' : id);
    app._ensureHostNames = async () => { named = true; };
    // the measured record's words (the incident's window, read by 主开发 r12813), and a tag after them: the raw words are TEXT
    const words = 'Error running remote compact task: {"type":"error","status":400,"error":{"type":"invalid_request_error","message":"The \\x27gpt-6.3-astra\\x27 model is not supported when using Codex with a ChatGPT account.","code":"model_not_found","subreason":"model_not_in_accessible_catalog"}} <b>x</b>';
    const marked = (id, text, refusal) => ({ id, role: 'system', status: 'error', errorKind: 'model-refused', refusal, content: [{ type: 'text', text }] });
    const drawn = R.renderSystemMsg(marked('mr-e243-1', 'Error: ' + words, { codes: ['model_not_found', 'model_not_in_accessible_catalog'], model: 'gpt-6.3-astra' }));
    const card = drawn && drawn.el;
    const titleOf = (c) => c?.querySelector('.chat-refused-title')?.textContent || '';
    let waited = 0;   // THE FACT waited for: App's names arrive, the sentence is said again with the machine's name (bounded)
    while (!/build box/.test(titleOf(card)) && waited < 3000) { await sleep(20); waited += 20; }
    const title = titleOf(card);
    const raw = card.querySelector('.chat-refused-raw .tech-fold-body');
    const btns = [...card.querySelectorAll('.chat-refused-btn')].map((b) => b.className);
    const pressedBefore = agents.length + picks.length;
    card.querySelector('.chat-refused-update')?.click(); card.querySelector('.chat-refused-model')?.click();
    const out = { viaBranch: !!card && card.parentElement === v._messageList && !!card.querySelector('.chat-model-refused'), waited, title, rawText: raw ? raw.textContent : null, rawHasMarkup: !!(raw && raw.querySelector('b')), inDetails: !!(raw && raw.closest('details')), btns, pressedBefore, agents: agents.slice(), picks: picks.length };
    // F2: A LATER COMPACTION's RESOLVER — the context-full card beside it is dimmed and struck (the control); the refused card is passed by
    const ctx = R.appendContextFullCard('Prompt is too long');
    const resolvedN = R.resolveContextFullCards({});
    const rTitle = card.querySelector('.chat-refused-title'), rBox = card.querySelector('.chat-model-refused');
    out.resolver = { n: resolvedN, ctxResolved: !!ctx.querySelector('.chat-ctx-full-resolved'), refusedResolved: !!card.querySelector('.chat-ctx-full-resolved, .chat-ctx-full'),
      strike: rTitle ? getComputedStyle(rTitle).textDecorationLine : null, opacity: rBox ? getComputedStyle(rBox).opacity : null, doors: card.querySelectorAll('.chat-refused-btn').length };
    ctx.remove();
    R._onOpenModelPicker = null;   // a window with no picker drawn: its door is absent, never a dead button
    const card2 = R.renderSystemMsg(marked('mr-e243-2', 'Error: x', { codes: ['model_not_found'], model: 'gpt-x' })).el;
    out.noPicker = !card2.querySelector('.chat-refused-model'); out.title2 = titleOf(card2);
    R._onOpenModelPicker = () => false;   // r12743 THE FALSE ROAD: the bar holds no model chip — a press that opens nothing says so, once
    const card3 = R.renderSystemMsg(marked('mr-e243-3', 'Error: y', { codes: ['model_not_found'] })).el;
    card3.querySelector('.chat-refused-model')?.click(); card3.querySelector('.chat-refused-model')?.click();
    const nop = [...card3.querySelectorAll('.chat-refused-nopicker')];
    out.falseRoad = { lines: nop.length, text: nop[0] ? nop[0].textContent : '' };
    out.label = card.querySelector('.chat-refused-update')?.textContent || ''; out.help = card.querySelector('.chat-refused-help')?.textContent || '';   // r13471 B1, B2 (names loaded)
    R._getSessionCtx = () => ({});   // r13471 B2: a conversation on THIS machine — the help line says this machine
    const card4 = R.renderSystemMsg(marked('mr-e243-4', 'Error: z', { codes: ['model_not_found'], model: 'gpt-z' })).el;
    out.localHelp = card4.querySelector('.chat-refused-help')?.textContent || '';
    // r13471 B4: a refused turn's row that carries a Stop's late line — the card says it as the error row does
    const withStop = marked('mr-e243-5', 'Error: w', { codes: ['model_not_found'], model: 'gpt-w' });
    withStop.content = [{ type: 'text', text: 'Error: w', stopLate: { how: 'answered', cut: true } }];
    const card5 = R.renderSystemMsg(withStop).el;
    out.stopLate = { inCard: !!card5.querySelector('.chat-model-refused') && !!card5.querySelector('.chat-stop-late'), text: card5.querySelector('.chat-stop-late')?.textContent || '' };
    for (const el of [card, card2, card3, card4, card5]) el.remove();
    app._showAgentsFor = wasAgents; app.hostName = wasName; app._ensureHostNames = wasEnsure; R.app = wasApp; R._onOpenModelPicker = wasPick; R._getSessionCtx = wasCtx;
    return out;
  })()`);
  check('B-e243 (r12808 F5): a MARKED message through the renderer\'s error branch draws the card, and the machine\'s name is waited for as a fact', m?.viaBranch === true && typeof m?.waited === 'number' && m.waited < 3000, JSON.stringify({ viaBranch: m?.viaBranch, waited: m?.waited }));
  check('B-e243: the refused model\'s card says ONE sentence naming the machine by the page\'s name and the model the vendor named, never the vendor\'s other words', verdictOf(/build box/.test(m?.title || '')) && verdictOf(/gpt-6\.3-astra/.test(m?.title || '')) && !/model_not_found|400|ChatGPT account/.test(m?.title || ''), m?.title);
  check('…r12808 F2: a later compaction\'s resolver dims and strikes the context-full card beside it (the control) and passes the refused card by — its sentence not struck, not dimmed, its doors kept',
    m?.resolver?.ctxResolved === true && m?.resolver?.n >= 1 && m?.resolver?.refusedResolved === false && m?.resolver?.strike === 'none' && m?.resolver?.opacity === '1' && m?.resolver?.doors === 2, JSON.stringify(m?.resolver));
  check('…the raw words sit under «Details», as TEXT (a tag in them is no markup)', m?.inDetails === true && m?.rawHasMarkup === false && verdictOf(/model_not_found/.test(m?.rawText || '')) && verdictOf(/<b>x<\/b>/.test(m?.rawText || '')), JSON.stringify(m));
  check('…its two doors, nothing pressed by itself: «Open Manage agents» opens Manage agents AT THAT MACHINE, «Choose a model» the conversation\'s own picker', m?.btns?.length === 2 && m?.pressedBefore === 0 && JSON.stringify(m?.agents) === '["h-dev7"]' && m?.picks === 1, JSON.stringify(m));
  check('…a model its words name is said; where no picker is drawn that door is absent (never a dead button)', m?.noPicker === true && verdictOf(/gpt-x/.test(m?.title2 || '')), JSON.stringify({ noPicker: m?.noPicker, title2: m?.title2 }));
  check('…r12743 NO SILENT PRESS: where the bar holds no model chip, «Choose a model» says in ONE plain line that nothing opened (twice pressed, said once)', m?.falseRoad?.lines === 1 && (m?.falseRoad?.text || '').length > 0, JSON.stringify(m?.falseRoad));
  check('…r13471 B1: THE DOOR SAYS WHAT ITS PRESS DOES — its label is the door\'s own name, «Open Manage agents»', m?.label === 'Open Manage agents', JSON.stringify({ label: m?.label }));
  check('…r13471 B2: THE HELP LINE FOLLOWS THE TITLE\'s MACHINE — the paired machine by its name once the names load, this machine where the conversation is here', /Update the CLI on build box, or choose a model this sign-in lists\./.test(m?.help || '') && m?.localHelp === 'Update the CLI on this machine, or choose a model this sign-in lists.', JSON.stringify({ help: m?.help, localHelp: m?.localHelp }));
  check('…r13471 B4: a refused turn that carries a Stop\'s late line keeps it — the card says it as the error row does', m?.stopLate?.inCard === true && (m?.stopLate?.text || '').length > 0, JSON.stringify(m?.stopLate));
}

check('no uncaught page exceptions during the measurement', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
{ // B-1279 / B-442c (主开发 r12909, the last slice T): what the hub started, ended by identity while the hub lives, judged
  const hubPid = srv ? srv.pid : null, first = endsOf([wt, fakeHome, CWD]), again = endsOf([wt, fakeHome, CWD]);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, hubPid != null && first.includes(hubPid) && again.length === 0, JSON.stringify({ first, again }));
}
done();
