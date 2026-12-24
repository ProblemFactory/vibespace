#!/usr/bin/env node
// A REFUSAL NEVER RE-SENDS THE RECORD IT REFUSED · ONE CONVERSATION, ONE WINDOW ENTRY — the real page's clock of userW
// inc-mw1ogdno-5jny (the fast half — PURE, the real handler's A and C, the toast — is test-layout-dup-storm; the harness
// scripts/layout-dup-world.mjs, the shape scripts/fixtures/layout-dup-triple.json). In-process, no ports, real timers (the
// autosave's 500 ms debounce, a switch's 1 s gate — why this suite is heavy):
//   §3 THE LOOP on the real DesktopManager + LayoutManager wired to the real handler: the page boots on X, switches to V and runs
//      5 s of autosaves — 0 refusals (2.369.374: one per ~515 ms), V and Y lose their copies (evidence 'dup', by X's window), S
//      is listed ONCE, 0 toasts. B — A removed (the handler's verdict without its duplicate rule): at most ONE refusal per
//      desktop, the re-send CARRIES the kept row, then quiet; THE BREAKER: a server that refuses what the page cannot fix ⇒ the
//      refused record is never re-sent unchanged; ≥ 2 refusals of one key ⇒ «…disagree…» said ONCE
//   §5 E — THE WRITER, a census of the doors over the shape (a conversation listed on ONE desktop, the page on another; the peak
//      of entries any write left on disk): the REAL session-lifecycle attachSession (a person's open) made the second entry and,
//      on a second page, the THIRD — every other door keeps one; now it goes to the desktop that lists it; a page that shows S
//      normalizes the triple at its next save
//   §6 MUTANTS: B's rearm restored (no breaker), B's kept rows removed (2.369.374's reconcile), E's door removed — each RED
//   §7 ROUND 2: two pages over one hub (the hub's dedup verdict; the kept close), the breaker off-screen, a deduped tab member, the reveal
//   §8 ROUND 3: F — a page whose socket is down (F1 on show, F2 hidden) and a NEW hub process over the same data/ (F3, F4) never
//      loses the window it shows: closed [] on both pages, both entries on the hub (the hub's trace + the page's keep); G — a refused dedup
//      beside a tab group leaves the hub's record JSON-equal and every page's group as it was; H — a late reveal retires on any act
//      (H1 a switch, H4 a key), waits while its window is still coming (H2, r6 R), fires once and silently when nothing happened (H3);
//      mutants (the page's keep, the trace, the partial restore ± the hub's chain gate, the token) each RED
//   §9 ROUND 4 (I J K L M) · §10 ROUND 5 (O N P) · §11 ROUND 6: Q — the person's front tab belongs to the desktop (a relay of V while a
//      member is still opening never moves it: a theme change, a box move, the deferred reveal, a double-click; an act elsewhere drops
//      it); R — a reveal is never given up in silence (the open's error said once, a build with no sign of life said once, the ask clear)
//   §12 ROUND 7: Q′ — only the person's act drops the mark (the switch a reveal performs — keepInFront's revealWindow, also held
//      behind the 1 s gate — keeps it); S — an open resolves to the window this page has first (shown, then still attaching — `sessions`
//      counts only ATTACHED windows now), never to a copy on another desktop; an opener still out past the grace is said once
//   §13 ROUND 8: the latest act wins after the gate (L4: an open on the desktop on show consumes the switch queued before it; its
//      control — a press after the open still drains); «bysession» on the real timing (BS: a copy is never restored, a restore never
//      raises — one switch, V on show to +12 s; BSR: a deferred reveal in flight completes, nothing said); r9 BS′: V's row names S
//      by its conversation id alone (S attaching on X, answered at +3 s, the visit at +1 s) — a copy by the restore's own ladder;
//      r10 GS: V's row names T's conversation beside S's server id, S built on X — the person's act's save (normalizeDups its first
//      step) keeps it, the visit at +2.6 s builds T's window (one verdict, the autosave's dup proposal too)
//   §14 (lane phone-resume-keeps-layout, userW 2026-11-05 11:30Z): the user's shape on the real timing — the hub restarts (a new
//      process over the same data/), a PHONE page accepts «Resume all» first (V read-only, X and Y never visited), then a DESKTOP
//      page visits every desktop: every row keeps its id and box on the hub, each window stands where it was, 0 refusals, one
//      toast «Resumed 4 conversations where they were»; mutant r14-remint (a5dedfed1's resume) RED
import { REPO, LIB, read, J, tick, made, mkEl, toasts, toastText, S, T, CID, GB, chat, files, DESKS, TRIPLE, SINGLE, DOC, ids, sessionEntries, MODEL, loadHandler, hub, refusals, acks, RealDM, RealLM, world, switchTo, loadLifecycle, pageOn, press, sessionIds } from './layout-dup-world.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { scratchDir } from './scratch.mjs';
// 主开发 r14404 (3), lane bl-tests-a: A SAVE'S ANSWER IS WAITED ON, NOT A CLOCK. A page is SETTLED when the page itself says so —
// no switch or apply gate (dm._restoring, lm._restoring), no deferred save (lm._deferT), no relayed record waiting (lm._pendingRemote),
// every layout-sync it sent answered by an ack or a refusal (lm._unacked: noteLayoutSent adds, _settleSave takes away), no re-sync
// after a reconnect, and no save DUE (asked after the last save left while the page is dirty or owes a desktop). A wait after an act
// whose checks read only that save and its answer waits for every page of its leg to be settled, the old tick its CEILING: reached,
// the leg goes on exactly as it did. A wait whose claim is an ABSENCE keeps its time (only time shows an absence).
// 主开发 r14600 (round 363's must): the asked and saved stamps are wall-clock and the stand-in hub answers by a 1 ms timer on the loop's
// own clock, so an answer can land in the save's own millisecond: an asked stamp EQUAL to the saved one counts as DUE (>=), or a refusal
// re-armed in that millisecond reads settled before its re-send (the worst case left: an idle page waits out the old ceiling).
// TWO TIMERS OF THE PRODUCT ARE IN NONE OF THESE FIELDS: desktop-manager's keep re-send of a relay for a hidden desktop
// (cacheRemoteState → resendKeptShown, one second later) and its chain-disagrees re-arm (_chainsDisagreed → rearmSave after a member's
// build grace). This wait is not for a leg that leans on either: those legs kept their time.
const settledOf = (P) => { const lm = P.lm, dm = P.dm;
  return !dm._restoring && !lm._restoring && !lm._deferT && !(lm._pendingRemote && lm._pendingRemote.size) && !(lm._unacked && lm._unacked.length) && !lm._resyncing
    && (!(lm._saveAskedAt >= (lm._savedAt || 0)) || !(lm._userDirty || (typeof lm._owedDesks === 'function' && lm._owedDesks().size))); };
// what holds a page that is not settled, by field (the line a reached ceiling prints)
const heldBy = (P) => { const lm = P.lm, dm = P.dm, h = [];
  if (dm._restoring) h.push('dm._restoring'); if (lm._restoring) h.push('lm._restoring'); if (lm._deferT) h.push('lm._deferT');
  if (lm._pendingRemote && lm._pendingRemote.size) h.push(`lm._pendingRemote ${lm._pendingRemote.size}`); if (lm._unacked && lm._unacked.length) h.push(`lm._unacked ${lm._unacked.length}`);
  if (lm._resyncing) h.push('lm._resyncing'); if (!h.length && !settledOf(P)) h.push('a save due'); return h.length ? h.join(', ') : 'settled after the last look'; };
// 主开发 r14600: a ceiling reached is PRINTED, in a green run too (a fact that never comes true is otherwise unseen): the caller's line,
// the ceiling and what held each page (in the order the site names them)
const answered = async (ceilingMs, ...pages) => { const at = ((new Error().stack || '').split('\n')[2] || '').match(/:(\d+):\d+\)?\s*$/); const t0 = Date.now(); await tick(0); while (Date.now() - t0 < ceilingMs) { if (pages.every(settledOf)) return true; await tick(20); }
  console.log(`  · A SETTLED WAIT REACHED ITS CEILING (主开发 r14600): line ${at ? at[1] : '?'}, ${ceilingMs} ms — ${pages.map((P, i) => `page ${i + 1}: ${heldBy(P)}`).join('; ')} — the leg went on at its old time`);
  return false; };
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!CUR) STRAY.push(String(n).slice(0, 80)); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : J(extra)).slice(0, 900) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
// 主开发 r14676 (2), lane bl-tests-a: THE MUTANTS AS A ROW OF THEIR OWN. The row read 803 s alone at f2f19259d after its real cut (the
// rest is the product's own 1 s gate after a relayed record's apply, which no fact shortens), so §6 MUTANTS runs as a heavy row of its
// own: ONE table names each section (by its id, the title's first word) with its part; scripts/test-layout-dup-storm-loop-mutants.mjs
// sets the part IN ITS OWN PROCESS (a global: no row, kit or machine can hand it in) before it loads this file; this file run by itself
// runs 'main'. A section is a section() call: one off the table runs in no part, a leg outside every section in each — each red. The
// setup between the sections (the lifecycle bundle, the shared data folders, the helpers) runs in both: each part keeps its own boot.
const LOOP_PARTS = ['main', 'mutants'];
const LOOP_ROW = { main: 'test-layout-dup-storm-loop', mutants: 'test-layout-dup-storm-loop-mutants' };
const LOOP_SECTIONS = [['§3', 'main'], ['§5', 'main'], ['§7', 'main'], ['§8', 'main'], ['§9', 'main'], ['§10', 'main'], ['§11', 'main'], ['§12', 'main'], ['§13', 'main'], ['§6', 'mutants'], ['§14', 'main'], ['§14b', 'main'], ['§14c', 'main']];
const PART = globalThis.__VS_LDS_LOOP_PART === undefined ? 'main' : globalThis.__VS_LDS_LOOP_PART;
/** r14676: the parts of `table` as `part` sees them — PURE: every part's count, a section named twice, one in no part; whole = a known
 *  part, every id once, none in two parts, none in no part, every part holding a section */
const partsOf = (table, part, parts = LOOP_PARTS) => {
  const ids = table.map(([x]) => x), byId = new Map();
  for (const [x, q] of table) byId.set(x, [...(byId.get(x) || []), q]);
  const twice = [...byId].filter(([, qs]) => qs.length > 1).map(([x]) => x), none = table.filter(([, q]) => !parts.includes(q)).map(([x]) => x);
  const count = Object.fromEntries(parts.map((q) => [q, table.filter(([, r]) => r === q).length]));
  return { mine: count[part] || 0, count, twice, none, whole: parts.includes(part) && new Set(ids).size === ids.length && !twice.length && !none.length && parts.every((q) => count[q] > 0) };
};
/** r14676 (as 主开发 r14633 for the i18n split): THE PROCESS IS BOUND TO ITS PART — PURE: `file` is the row the table names for `part` */
const boundTo = (file, part) => path.basename(String(file || '')).replace(/\.mjs$/, '') === LOOP_ROW[part];
let CUR = null; const STRAY = [], MET = new Map();   // CUR = the section running (a leg outside every section is STRAY)
const section = async (title, fn) => {
  const id = String(title).split(' ')[0];
  MET.set(id, (MET.get(id) || 0) + 1);
  const row = LOOP_SECTIONS.find(([x]) => x === id);
  if (!row || row[1] !== PART) { console.log(`— (${id}: ${row ? `the ${row[1]} part — ${LOOP_ROW[row[1]]}` : 'OFF THE TABLE'})`); return; }
  console.log('— ' + title); CUR = id;
  try { await fn(); } catch (e) { ok(false, title + ' — threw', e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e)); } finally { CUR = null; }
};
CUR = 'the table';   // r14676: this run's part and the other are disjoint, their union the whole table; this process runs its own row's part
{
  const H = partsOf(LOOP_SECTIONS, PART), other = (q) => LOOP_PARTS.find((r) => r !== q);
  ok(verdictOf(H.whole), `r14676 THE TWO PARTS: this run is the ${PART} part (${H.mine} sections, ${LOOP_ROW[PART] || '?'}), the other ${LOOP_ROW[other(PART)] || '?'} (${H.count[other(PART)] || 0}) — disjoint, their union the whole table of ${LOOP_SECTIONS.length}`, H);
  ok(!partsOf([...LOOP_SECTIONS, [LOOP_SECTIONS[0][0], other(LOOP_SECTIONS[0][1])]], PART).whole && !partsOf([...LOOP_SECTIONS, ['§99', 'neither']], PART).whole && !partsOf(LOOP_SECTIONS, 'both').whole && !partsOf(LOOP_SECTIONS.filter(([, q]) => q !== 'mutants'), PART).whole,
    'r14676 CONTROLS: a section named in two parts, one in no part, a part that is no part, a part left empty — each is red');
  ok(verdictOf(boundTo(process.argv[1], PART)), `r14676 THIS PROCESS RUNS ITS OWN ROW'S PART: ${path.basename(String(process.argv[1] || '?'))} is ${LOOP_ROW[PART] || '?'}, the row the table names for the ${PART} part`, { file: process.argv[1] || null, part: PART });
  ok(!boundTo(path.join(REPO, 'scripts', `${LOOP_ROW[other(PART)]}.mjs`), PART) && !boundTo(path.join(REPO, 'scripts', 'test-layout-dup-storm-loop.mjs'), 'mutants') && verdictOf(boundTo(path.join(REPO, 'scripts', 'test-layout-dup-storm-loop-mutants.mjs'), 'mutants')),
    'r14676 CONTROLS: the other row\'s file handed this part, the main file handed the mutants part — each red; the mutants twin handed its own part — bound');
}
CUR = null;
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** §3: the page boots on X (X built), switches to V (the person's act) and is left alone for `ms` — what saves now is the page's
 *  own (2.369.374: each refusal re-armed the save; a person's input inside the debounce would only have delayed it) */
async function loopRun({ WSH, DM = RealDM, LM = RealLM, ms = 5000, records = TRIPLE() } = {}) {
  const H = hub(WSH, DOC(records));
  const W = world({ records, active: 'desk-x', DM, LM, H });
  const t0 = made.length;
  await switchTo(W, 'desk-v');
  const start = Date.now();
  W.act();
  while (Date.now() - start < ms) await tick(250);
  await tick(700);
  const sockFrames = W.sent.filter((m) => m.type === 'layout-sync');
  return { H, W, toasts: toasts(t0), sockFrames };
}
async function loopLegs({ WSH, DM = RealDM, LM = RealLM, quiet = false, legs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  if (want('A')) {
    const r = await loopRun({ WSH, DM, LM });
    const nRef = r.H.tele.filter((e) => e.name === 'layout-sync-refused').length + r.H.tele.filter((e) => e.name === 'layout-sync-storm').length;
    const doc = r.H.layouts();
    leg(nRef === 0, `§3 THE LOOP (the real page on the real handler, 5 s on V): 0 refusals (2.369.374: one per ~515 ms) — here ${nRef}`, r.H.logs.filter((l) => /REFUSED|STORM/.test(l)).slice(0, 3));
    leg(J(sessionEntries(doc)) === J(['desk-x:win-x-s']), '§3 …ONE conversation, ONE window entry: S is listed once across the three desktops (X\'s, the window the page shows); V and Y lost their copies', sessionEntries(doc));
    const ev = r.W.syncs().flatMap((m) => m.evidence || []).filter((e) => e.why === 'dup');
    leg(gateOf(ev.some((e) => e.id === 'win-v-s' && e.by === 'win-x-s')) && gateOf(ev.some((e) => e.id === 'win-y-s' && e.by === 'win-x-s')) && !r.W.syncs().some((m) => (m.evidence || []).some((e) => e.why === 'unbuilt' && /-s$/.test(e.id))), '§3 …each copy left WITH evidence {why:\'dup\', by:\'win-x-s\'} (the dedup is its own evidence, never a silent delete; never \'unbuilt\')', ev);
    leg(r.toasts.length === 0, `§3 …and the screen says nothing: 0 toasts (2.369.374: a warn every ~500 ms) — here ${r.toasts.length}`, r.toasts.map(toastText));
    leg(J(ids(doc.desktops['desk-v'].autoSave.windows).sort()) === J(['v-1', 'v-2', 'v-3', 'win-v-t']) && J(ids(doc.desktops['desk-y'].autoSave.windows).sort()) === J(['y-1', 'y-2']) && J(ids(doc.desktops['desk-x'].autoSave.windows).sort()) === J(['win-x-s', 'x-1', 'x-2']), '§3 …every other window of the three records stays', { v: ids(doc.desktops['desk-v'].autoSave.windows), y: ids(doc.desktops['desk-y'].autoSave.windows) });
  }
  return failed;
}
/** B: A removed on the server (the planted copy is a refused drop) — the kept row is carried, ONE refusal, then quiet */
async function breakerLegs({ WSH, DM = RealDM, LM = RealLM, quiet = false, legs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  if (want('B1')) {
    const r = await loopRun({ WSH, DM, LM });
    const per = (d) => r.H.logs.filter((l) => l.includes(`[layout-sync] REFUSED a record of desktop ${d}:`)).length;
    const vSends = r.W.syncs('desk-v').length;
    leg(per('desk-v') <= 1 && per('desk-y') <= 1 && per('desk-x') === 0 && vSends <= 4, `§3 B: A removed (the server will not explain the copy): at most ONE refusal per record change, no 2 Hz storm — V ${per('desk-v')}, Y ${per('desk-y')} refusal(s), ${vSends} write(s) of V in 5 s (2.369.374: ~10 of each)`, r.H.logs.filter((l) => /REFUSED|STORM/.test(l)).slice(0, 4));
    const v = r.H.layouts().desktops['desk-v'].autoSave.windows;
    leg(gateOf(ids(v).includes('win-v-s')) && J(v.find((w) => w.winId === 'win-v-s').openSpec) === J(TRIPLE()['desk-v'][2].openSpec), '§3 B: …the reconciled re-send CARRIED the server\'s row for the copy (verbatim — its id and its recipe), so nothing was dropped twice', ids(v));
    leg(r.toasts.length === 0, `§3 B: …and no toast: a refused cleanup of the page's own (its 'dup') is nothing the person asked for (here ${r.toasts.length})`, r.toasts.map(toastText));
  }
  if (want('B2')) {
    // THE BREAKER: a server that refuses every write and keeps the record as the page sent it (a disagreement the page cannot fix)
    const recs = TRIPLE(); delete recs['desk-y']; delete recs['desk-v'];
    const W = world({ records: { 'desk-x': [files('x-1', 1), files('x-2', 2)] }, active: 'desk-x', DM, LM, refuseAll: (c) => c.state });
    const t0 = made.length;
    W.act();
    for (let i = 0; i < 12; i++) await tick(400); // 4.8 s of the page left alone after its act
    const quietSends = W.syncs('desk-x').length;
    leg(quietSends === 1, `§3 B THE BREAKER: a refused record the page cannot change is NEVER re-sent unchanged — 1 write in 5 s, never a cadence (the rearm after the refusal cancelled: the capture equals the refused one) — here ${quietSends}`, W.syncs('desk-x').map((m) => m.sentAt));
    W.act(); await tick(1200);
    leg(W.syncs('desk-x').length === 1, '§3 B …a person\'s act that changes nothing is still held (the same record)', W.syncs('desk-x').length);
    W.wins.get('x-1').gridBounds = { left: 0.5, top: 0.5, width: 0.25, height: 0.25 }; W.act(); await answered(1200, W);
    W.wins.get('x-1').gridBounds = { left: 0.6, top: 0.5, width: 0.25, height: 0.25 }; W.act(); await tick(1200);
    const said = toasts(t0).filter((e) => /disagree/.test(toastText(e)));
    leg(W.syncs('desk-x').length === 3 && said.length === 1, '§3 B …each act that changes the record is sent (and refused); the 2nd refusal of one key is said ONCE — «This page and the server disagree about desktop “Desk X” — reload…»', { writes: W.syncs('desk-x').length, said: said.map(toastText) });
    W.wins.get('x-1').gridBounds = { left: 0.7, top: 0.5, width: 0.25, height: 0.25 }; W.act(); await tick(1200);
    leg(toasts(t0).filter((e) => /disagree/.test(toastText(e))).length === 1, '§3 B …a third refusal says nothing more (said once, never a cadence)');
  }
  return failed;
}
const realDR = require(MODEL);
const noDupRule = (args = {}) => realDR.shrinkVerdict({ ...args, evidence: (args.evidence || []).map((e) => (e && e.why === 'dup' ? { id: e.id, why: 'unbuilt' } : e)) }); // A removed: a duplicate is the page's 'unbuilt' again
await section('§3 THE LOOP on the real classes + the real handler — A converges, B holds with A removed', async () => {
  await loopLegs({ WSH: loadHandler() });
  await breakerLegs({ WSH: loadHandler({ shrinkVerdict: noDupRule }) });
});

async function censusLegs(install, { quiet = false } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const rows = [];
  const settle = async (W, ...others) => { W.act(); await answered(1300, W, ...others); };   // 主开发 r14404: the answer, the old 1300 ms its ceiling
  // THE PERSON'S OPEN (a sidebar row, the palette, a For-you link — attachSession, not a replay) — page 1 on X, then page 2 on Y
  {
    const H = hub(loadHandler(), DOC(SINGLE()));
    const P1 = pageOn(H, install, 'desk-x');
    P1.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID });
    await tick(1200); await settle(P1);
    const one = H.peak();
    const P2 = pageOn(H, install, 'desk-y');
    P2.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID });
    await tick(1200); await settle(P2, P1);
    const two = H.peak();
    rows.push(['attachSession — a person opens the conversation on a page that has not built its desktop', one, two]);
    leg(one === 1 && two === 1 && P1.dm.activeDesktopId === 'desk-v' && P2.dm.activeDesktopId === 'desk-v', `§5 E THE WRITER: a person opening S (the REAL attachSession) on a page that has not built V goes TO V — its switch builds V's window; on two pages no write ever lists S twice (2.369.374: 2, then 3 — the triple) — peak here ${one}, then ${two}`, { one, two, now: sessionEntries(H.layouts()), p1: P1.dm.activeDesktopId, p2: P2.dm.activeDesktopId });
    leg(gateOf(P1.wins.has('win-v-s')) && ![...P1.wins.values()].some((w) => w.id !== 'win-v-s' && w._openSpec && w._openSpec.serverId === S), '§5 E …the window built is V\'s own entry (its id) — no second window of S', [...P1.wins.keys()]);
  }
  // the other doors keep one entry (the census's rows)
  {
    const H = hub(loadHandler(), DOC(SINGLE()));
    const P = pageOn(H, install, 'desk-x');
    await switchTo(P, 'desk-v'); await settle(P);
    const a = H.peak();
    P.dm.moveWindowToDesktop('win-v-s', 'desk-y'); await settle(P);
    const b = H.peak(), bNow = sessionEntries(H.layouts());
    P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID }); await tick(1200); await settle(P);
    const c = H.peak();
    rows.push(['the switch (V\'s replay builds it)', a, a], ['a move to another desktop (the menu)', b, b], ['attachSession of a window this page BUILT (the shortcut)', c, c]);
    leg(a === 1 && b === 1 && J(bNow) === J(['desk-y:win-v-s']) && c === 1, '§5 E census: the switch, a move between desktops and an open of a BUILT window each keep ONE entry at every write', { a, b, bNow, c });
  }
  // the normalization: a page that SHOWS S cleans an existing triple at its next save
  {
    const H = hub(loadHandler(), DOC(TRIPLE()));
    const P = pageOn(H, install, 'desk-x');
    await settle(P);
    leg(J(sessionEntries(H.layouts())) === J(['desk-x:win-x-s']) && !H.tele.some((e) => e.name === 'layout-sync-refused'), '§5 E NORMALIZATION: a page that shows S on X writes V\'s and Y\'s copies away at its next save (evidence \'dup\'), accepted — the triple is ONE entry', sessionEntries(H.layouts()));
  }
  if (!quiet) { console.log('    THE DOOR CENSUS (entries of S across the records after the door, then on a second page):'); for (const r of rows) console.log('      ' + r.slice(0, 3).join(' · ')); }
  return failed;
}
const install0 = await loadLifecycle();
await section('§5 E — THE WRITER: the door census over the shape (the REAL session-lifecycle attachSession)', async () => { await censusLegs(install0); });

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// §7 ROUND 2 (the r1 acceptance on b3a058eb2 — each leg RED there by name): A DEDUP NEVER REMOVES A WINDOW SOMEONE IS LOOKING AT
// (the verifier's world ×2 over one hub); a refused dedup is KEPT, so the person's close beside it lands; THE BREAKER holds for a
// desktop NOT on show too; B a deduped copy leaves its tab group; C a person's open reveals the conversation (its own tab)
const chainOf = (tabs, active = 0) => ({ tabs: [...tabs], active, layout: 'tabs', order: [...tabs] });
const member = (w, tabs, active = 0) => ({ ...w, tabChain: chainOf(tabs, active), isTabGuest: tabs[0] !== w.winId });
const TWO = () => ({ 'desk-x': [chat('win-x-s', S, 0), files('x-1', 1), files('x-2', 2)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0), chat('win-v-s', S, 2)] });
async function r2Legs({ WSH = loadHandler(), DM = RealDM, LM = RealLM, install = null, quiet = false, legs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  if (want('A')) {
    const H = hub(WSH, DOC(TWO()));
    const A = world({ records: TWO(), active: 'desk-x', DM, LM, H }), B = world({ records: TWO(), active: 'desk-v', DM, LM, H });
    const t0 = made.length, v0 = J(H.layouts().desktops['desk-v'].autoSave.windows);
    A.act(); await answered(2500, A, B);
    const vAfter = J(H.layouts().desktops['desk-v'].autoSave.windows); // after A's refusal and its reconciled re-send — before B's own act writes V
    B.act(); await answered(2500, B, A);
    const aSock = A.sock(), vRefused = refusals(aSock).filter((f) => f.desktopId === 'desk-v');
    leg(gateOf(vRefused.some((f) => (f.unexplained || []).includes('win-v-s'))) && !H.logs.some((l) => /duplicate window\(s\) left/.test(l)), `§7 r2 A: the HUB refuses A's dedup of V's copy — another client has S attached (no write lets the copy go) — refusals of V ${J(vRefused.map((f) => f.unexplained))}`, H.logs.filter((l) => /layout-sync/.test(l)).slice(0, 4));
    leg(vAfter === v0, '§7 r2 A + r3 G: …and after the refusal the hub\'s record of V is JSON-equal to the record before the proposal (every row, every field)', JSON.parse(vAfter));
    leg(!B.closed.length && !A.closed.length && gateOf(B.wins.has('win-v-s')) && verdictOf(A.wins.has('win-x-s')), `§7 r2 A: two pages each SHOWING S on another desktop (A on X, B on V) — an act on either removes NOTHING on the other; no relay closes a shown window (b3a058eb2: B closed win-v-s with no act of its own) — closed A ${J(A.closed)} B ${J(B.closed)}`);
    leg(J(sessionEntries(H.layouts()).sort()) === J(['desk-v:win-v-s', 'desk-x:win-x-s']), '§7 r2 A: …both entries stay on the hub while both are shown (the verdict is the hub\'s: another client has S attached)', sessionEntries(H.layouts()));
    leg(toasts(t0).length === 0, `§7 r2 A: …and nothing is said on either page (here ${toasts(t0).length})`, toasts(t0).map(toastText));
    // the refused dedup is KEPT: A visits V and the person closes v-1 — the close lands beside the kept copy (claim 1's probe d)
    await switchTo(A, 'desk-v'); A.app.wm.closeWindow('v-1'); A.act(); await answered(1500, A, B);
    const v = ids(H.layouts().desktops['desk-v'].autoSave.windows);
    leg(J(v) === J(['win-v-s']), `§7 r2 A: …the refused copy is KEPT on A, so A's person's close of v-1 lands (V = [win-v-s]); nothing re-proposes it (with the kept row gone the copy is dropped again, the hub swallows the repeat and the close is lost) — V ${J(v)}`, H.logs.filter((l) => /REFUSED|STORM/.test(l)).slice(0, 3));
  }
  if (want('H')) {
    // THE BREAKER for a desktop NOT on show (claim 1's probe h): V refused, then four acts on X re-send nothing of V
    const W = world({ records: { 'desk-x': [files('x-1', 1), files('x-2', 2)], 'desk-v': [files('v-1', 0)] }, active: 'desk-x', DM, LM, refuseAll: (c) => (c.desktopId === 'desk-v' ? c.state : null) });
    W.dm.moveWindowToDesktop('x-2', 'desk-v'); W.act(); await answered(1200, W);
    for (let i = 0; i < 4; i++) { W.act(); await tick(800); }
    leg(W.syncs('desk-v').length === 1, `§7 r2 THE BREAKER on a desktop NOT on show: its refused record is never re-sent by four acts elsewhere — V written ${W.syncs('desk-v').length}× (holdsBack off: once per act)`, W.syncs('desk-v').map((m) => ids(m.state.windows)));
  }
  if (want('B')) {
    const recs = { 'desk-x': [files('x-1', 1), chat('win-x-s', S, 0)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), ['v-h', 'win-v-s', 'v-g']), member(chat('win-v-s', S, 1), ['v-h', 'win-v-s', 'v-g']), member(files('v-g', 2), ['v-h', 'win-v-s', 'v-g'])] };
    const H = hub(WSH, DOC(recs));
    const W = world({ records: recs, active: 'desk-x', DM, LM, H });
    W.act(); await answered(1500, W);
    const v = H.layouts().desktops['desk-v'].autoSave.windows;
    const host = v.find((w) => w.winId === 'v-h') || {}, guest = v.find((w) => w.winId === 'v-g') || {};
    leg(J(ids(v)) === J(['v-h', 'v-g']) && J(host.tabChain && host.tabChain.tabs) === J(['v-h', 'v-g']) && !host.isTabGuest && J(guest.tabChain && guest.tabChain.tabs) === J(['v-h', 'v-g']) && guest.isTabGuest === true, '§7 r2 B: A DEDUPED COPY LEAVES ITS TAB GROUP TOO — V = [v-h, v-g] and the members\' recorded chain no longer names win-v-s (b3a058eb2: the host kept [v-h, win-v-s, v-g] — a member no record lists)', v.map((w) => [w.winId, w.tabChain && w.tabChain.tabs, !!w.isTabGuest]));
    await switchTo(W, 'desk-v');
    leg(verdictOf(W.ops.some((o) => o[0] === 'chain' && o[1] === 'v-h,v-g')), '§7 r2 B: …and the group RE-FORMS without it on the next replay (b3a058eb2: the chain waits for ever)', W.ops);
  }
  if (want('C') && install) {
    const recs = { 'desk-x': [files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), ['v-h', 'win-v-s']), member(chat('win-v-s', S, 1), ['v-h', 'win-v-s'])] };
    const H = hub(WSH, DOC(recs));
    const P = pageOn(H, install, 'desk-x', { DM, LM });
    P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID });
    await tick(2200);
    const w = P.wins.get('win-v-s'), c = w && w._tabChain;
    leg(P.dm.activeDesktopId === 'desk-v' && P.app.wm.activeWindowId === 'win-v-s' && !!c && c.tabs[c.active] === 'win-v-s' && verdictOf(P.ops.some((o) => o[0] === 'reveal' && o[1] === 'win-v-s' && o[2] === false)), `§7 r2 C: A PERSON'S OPEN REVEALS THE CONVERSATION — its entry a tab GUEST on V: the open switches to V and shows ITS tab, in front (inc-muiq348r-jwb5's rule; b3a058eb2: the host's tab v-h) — active ${P.app.wm.activeWindowId}, chain ${J(c && { tabs: c.tabs, active: c.active })}`, P.ops);
  }
  return failed;
}
await section('§7 ROUND 2 — dedup never removes a shown window; the kept close; the breaker off-screen; the tab group; the reveal', async () => { await r2Legs({ install: install0 }); });

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// ROUND 3 (the r2 acceptance of ab1226ff2): F — WHO IS LOOKING IS A FACT ABOUT THE PAGE, NOT A STATE OF ITS SOCKET; G — A REFUSAL
// LEAVES THE RECORD EXACTLY AS IT WAS; H — A LATE REVEAL NEVER TAKES THE PERSON BACK. `over` = the desktop-record overrides every
// handler of a leg is loaded with (a mutant's).
const DATA3 = scratchDir('ldup-r3'); // the data/ dir the restart legs' two hub processes share (layouts.json on disk)
const BOTH = J(['desk-v:win-v-s', 'desk-x:win-x-s']);
const entries = (H) => J(sessionEntries(H.layouts()).sort());
const traceOf = (H, d = 'desk-v') => (H.layouts().desktops[d] || {}).dupsLeft || [];
const G3 = ['v-h', 'win-v-s', 'v-g'];
const chainRecs = () => ({ 'desk-x': [chat('win-x-s', S, 0), files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), G3), member(chat('win-v-s', S, 1), G3), member(files('v-g', 2), G3)] });
const stubChains = (P) => Object.assign(P.app.wm, { _ungroupLast(ch) { for (const id of ch.tabs) { const w = P.wins.get(id); if (w) w._tabChain = null; } P.ops.push(['ungroup', ch.tabs.join(',')]); }, applyChainRecord() { return false; }, setSplitRatio() {} });
async function r3Legs({ over = {}, DM = RealDM, LM = RealLM, install = null, quiet = false, legs = null, logs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  const handler = (o = {}) => loadHandler({ ...over, ...o });
  const pair = (H) => ({ A: world({ records: TWO(), active: 'desk-x', DM, LM, H }), B: world({ records: TWO(), active: 'desk-v', DM, LM, H }) });
  if (want('F1')) {
    // (i) THE SOCKET DOWN: B shows S on V and has saved; its socket closes (a backgrounded phone, a network flap, a laptop asleep); A dedups
    const H = hub(handler(), DOC(TWO()));
    const { A, B } = pair(H);
    const t0 = made.length;
    B.act(); await answered(1800, B, A);
    B.hangUp();
    A.act(); await answered(2500, A, B);
    const tr = traceOf(H);
    leg(entries(H) === J(['desk-x:win-x-s']) && verdictOf(tr.some((e) => e.id === 'win-v-s' && e.by === 'win-x-s')), `§8 r3 F1: B's socket closed — the hub hears no page there and accepts A's dedup, TRACING it beside V's record (desktops[V].dupsLeft names win-v-s by win-x-s) — trace ${J(tr)}`, H.logs.filter((l) => /layout-sync/.test(l)).slice(0, 4));
    B.reconnect(); await tick(2800);
    leg(!A.closed.length && !B.closed.length && verdictOf(B.wins.has('win-v-s')), `§8 r3 F1: WHO IS LOOKING OUTLIVES THE SOCKET — B comes back (a new socket, its re-read of the layouts): the window it SHOWS is kept, the trace names it (ab1226ff2: B closed win-v-s) — closed A ${J(A.closed)} B ${J(B.closed)}`);
    leg(entries(H) === BOTH && !traceOf(H).some((e) => e.id === 'win-v-s'), `§8 r3 F1: …and B's next save lists it again — both entries on the hub, the trace forgets it (the hub learned it) — entries ${entries(H)}, trace ${J(traceOf(H))}`, B.syncs('desk-v').slice(-2).map((m) => ids(m.state.windows)));
    leg(toasts(t0).length === 0, `§8 r3 F1: …and nothing is said on either page (here ${toasts(t0).length})`, toasts(t0).map(toastText));
  }
  if (want('F2')) {
    // …the same with V HIDDEN on B (B moved on to Y — the re-read's road for a desktop not on show: cacheRemoteState)
    for (const hidden of [true]) {
      const H = hub(handler(), DOC(TWO()));
      const { A, B } = pair(H);
      const t0 = made.length, how = hidden ? 'V hidden on B (B moved on to Y)' : 'V on show on B';
      if (hidden) await switchTo(B, 'desk-y');
      B.act(); await answered(1800, B, A);
      B.hangUp(); await tick(120);
      A.act(); await answered(2500, A, B);
      const tr = traceOf(H);
      leg(entries(H) === J(['desk-x:win-x-s']) && verdictOf(tr.some((e) => e.id === 'win-v-s' && e.by === 'win-x-s')), `§8 r3 F2 (${how}): B's socket down — A's dedup is accepted and TRACED beside V's record — trace ${J(tr)}`, H.logs.filter((l) => /layout-sync/.test(l)).slice(0, 4));
      B.reconnect(); await tick(2800);
      leg(!B.closed.length && gateOf(B.wins.has('win-v-s')) && !A.closed.length, `§8 r3 F2 (${how}): …B wakes and re-reads: the window it SHOWS is kept — the trace names it (ab1226ff2: closed) — closed A ${J(A.closed)} B ${J(B.closed)}`);
      leg(entries(H) === BOTH && !traceOf(H).some((e) => e.id === 'win-v-s'), `§8 r3 F2 (${how}): …and B's next save lists it again — both entries on the hub, the trace forgets it (the hub learned it) — entries ${entries(H)}, trace ${J(traceOf(H))}`, B.syncs('desk-v').slice(-2).map((m) => ids(m.state.windows)));
      leg(toasts(t0).length === 0, `§8 r3 F2 (${how}): …nothing said (here ${toasts(t0).length})`, toasts(t0).map(toastText));
    }
  }
  if (want('F3')) {
    // (ii) A HUB RESTART BETWEEN: every socket closes and the process ends (its memory with it); a NEW process over the same data/
    const file = path.join(DATA3, 'f3-layouts.json');
    const H1 = hub(handler(), DOC(TWO()), { file });
    const { A, B } = pair(H1);
    const t0 = made.length;
    B.act(); await answered(1800, B, A);
    B.hangUp(); A.hangUp();
    const H2 = hub(handler(), null, { file });
    A.reconnect(H2); await tick(1200);
    A.act(); await answered(2500, A, B);
    leg(entries(H2) === J(['desk-x:win-x-s']) && verdictOf(traceOf(H2).some((e) => e.id === 'win-v-s')), `§8 r3 F3 (a NEW hub process over the same data/): A is back first and dedups — the new process knows no page: accepted, and traced on disk — entries ${entries(H2)}`, H2.logs.filter((l) => /layout-sync/.test(l)).slice(0, 4));
    B.reconnect(H2); await tick(2800);
    leg(!A.closed.length && !B.closed.length && gateOf(B.wins.has('win-v-s')) && entries(H2) === BOTH, `§8 r3 F3: …B is back on the new process: its re-read keeps the window it shows and its next save lists it again — closed [] on both, both entries on the hub (ab1226ff2: B closed win-v-s) — closed A ${J(A.closed)} B ${J(B.closed)}, entries ${entries(H2)}`);
    leg(toasts(t0).length === 0, `§8 r3 F3: …nothing said (here ${toasts(t0).length})`, toasts(t0).map(toastText));
    logs?.push(['F3 old process', H1.logs], ['F3 new process', H2.logs]);
  }
  if (want('F4')) {
    // the OLD process accepted the dedup while B was away; the hub restarts; B comes back to the NEW process — the trace it
    // reads is the one on disk
    const file = path.join(DATA3, 'f4-layouts.json');
    const H1 = hub(handler(), DOC(TWO()), { file });
    const { A, B } = pair(H1);
    const t0 = made.length;
    B.act(); await answered(1800, B, A);
    B.hangUp(); await tick(120);
    A.act(); await answered(2500, A, B);
    A.hangUp();
    const H2 = hub(handler(), null, { file });
    leg(entries(H2) === J(['desk-x:win-x-s']) && verdictOf(traceOf(H2).some((e) => e.id === 'win-v-s' && e.by === 'win-x-s')), `§8 r3 F4: the old process accepted A's dedup while B was away — the NEW process reads the trace from data/ (${J(traceOf(H2))})`);
    A.reconnect(H2); B.reconnect(H2); await tick(2800);
    leg(!A.closed.length && !B.closed.length && gateOf(B.wins.has('win-v-s')) && entries(H2) === BOTH, `§8 r3 F4: …B is back on the new process: closed [] on both, both entries on the hub — closed A ${J(A.closed)} B ${J(B.closed)}, entries ${entries(H2)}`);
    leg(toasts(t0).length === 0, `§8 r3 F4: …nothing said (here ${toasts(t0).length})`, toasts(t0).map(toastText));
    logs?.push(['F4 old process', H1.logs], ['F4 new process', H2.logs]);
  }
  if (want('G')) {
    // A REFUSAL LEAVES THE RECORD EXACTLY AS IT WAS (the acceptance's probe 3): V = the group [v-h, win-v-s(S), v-g]; B shows it
    // (idle from here on); A shows S on X, visits V and acts — its dedup of win-v-s is refused (B has S attached)
    const H = hub(handler(), DOC(chainRecs()));
    const A = world({ records: chainRecs(), active: 'desk-x', DM, LM, H }), B = world({ records: chainRecs(), active: 'desk-y', DM, LM, H });
    for (const P of [A, B]) stubChains(P);
    await switchTo(B, 'desk-v'); await tick(1500);
    B.lm._userDirty = false; B.lm._lastUserInputAt = 0;
    const before = J(H.layouts().desktops['desk-v'].autoSave.windows), bOps = B.ops.length, t0 = made.length;
    const bChain = () => { const w = B.wins.get('win-v-s'); return w && w._tabChain ? w._tabChain.tabs.join(',') : null; };
    await switchTo(A, 'desk-v'); A.act(); await answered(3000, A, B);
    const fr = refusals(A.sock()).filter((f) => f.desktopId === 'desk-v');
    leg(fr.length >= 1 && fr[0].reason === 'shrink-without-close' && J(fr[0].unexplained) === J(['win-v-s']) && !fr.some((f) => f.reason === 'chain-disagrees'), `§8 r3 G: A's dedup of the copy in V's group is refused (B shows S) — and nothing A sends after it is a record whose rows disagree (ab1226ff2: the shrunk host chain beside the restored guest row) — refusals ${J(fr.map((f) => [f.reason, f.unexplained || f.windows]))}`);
    leg(J(H.layouts().desktops['desk-v'].autoSave.windows) === before, '§8 r3 G: …the hub\'s record of V after the refusal is JSON-equal to the record before the proposal (every row, its chain, its active tab)', H.layouts().desktops['desk-v'].autoSave.windows.map((w) => [w.winId, w.tabChain && w.tabChain.tabs, w.tabChain && w.tabChain.active, !!w.isTabGuest]));
    const held = A.dm._savedStates.get('desk-v');
    leg(J((held.windows || []).map((w) => [w.winId, w.tabChain && w.tabChain.tabs, w.tabChain && w.tabChain.active, !!w.isTabGuest])) === J(JSON.parse(before).map((w) => [w.winId, w.tabChain && w.tabChain.tabs, w.tabChain && w.tabChain.active, !!w.isTabGuest])), '§8 r3 G: …and A\'s own record of V reads every group as the hub\'s (whatever A proposed ahead of the verdict waited for it — its group was never shrunk)', (held.windows || []).map((w) => [w.winId, w.tabChain && w.tabChain.tabs]));
    leg(bChain() === G3.join(',') && !B.ops.slice(bOps).some((o) => o[0] === 'ungroup' || o[0] === 'chain'), `§8 r3 G: …B's group, on show, is untouched — no ungroup, no rebuild (ab1226ff2: B ungrouped win-v-s) — B's chain ${bChain()}, ops ${J(B.ops.slice(bOps))}`);
    leg(toasts(t0).length === 0, `§8 r3 G: …nothing said (here ${toasts(t0).length})`, toasts(t0).map(toastText));
  }
  if (install && ['H1', 'H2', 'H3', 'H4'].some(want)) {
    // A LATE REVEAL NEVER TAKES THE PERSON BACK (the acceptance's probe 2): V = the group [v-h, win-v-s(S), v-slow]; the page is on X
    // and the person opens S. r5 O: a reveal waits only for what is not yet standing (its switch, its build) — never for a group —
    // so the slow one here is the conversation's OWN window (`slow` = 'win-v-s': its build answers after `slowMs`, or never); H3
    // keeps the slow group member (v-slow) and the window stands at once
    const HG = ['v-h', 'win-v-s', 'v-slow'];
    const recs = () => ({ 'desk-x': [files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), HG), member(chat('win-v-s', S, 1), HG), member(files('v-slow', 2), HG)] });
    const page = (slowMs, slow = 'win-v-s') => {
      const H = hub(handler(), DOC(recs()));
      const P = pageOn(H, install, 'desk-x', { DM, LM });
      const orig = P.app.replayOpenSpec;
      P.app.replayOpenSpec = (spec, winId) => {
        if (winId !== slow) return orig(spec, winId);
        if (slowMs != null) setTimeout(() => { const w = P.mkWin(slow, 'desk-v', slow === 'win-v-s' ? { type: 'chat', _openSpec: spec } : { type: 'viewer', _openSpec: spec }); P.lm.onWindowCreated(w); }, slowMs);
        return null;
      };
      return P;
    };
    const open = (P) => P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID });
    const reveals = (P) => P.ops.filter((o) => o[0] === 'reveal');
    if (want('H1')) {
      const P = page(3000), t0 = made.length, at = [];
      open(P); await tick(1000);
      await P.dm.switchTo('desk-y'); // the person moves on (the switcher, a key)
      await tick(3000); at.push(P.dm.activeDesktopId);
      await tick(3000); at.push(P.dm.activeDesktopId);
      leg(J(at) === J(['desk-y', 'desk-y']) && reveals(P).length === 0 && toasts(t0).length === 0, `§8 r3 H1: A LATE REVEAL NEVER TAKES THE PERSON BACK — open, switch away at 1 s, the conversation's window stands at 3 s: nothing moves at 4 s or 7 s (ab1226ff2: back on desk-v at 4.0 s) — active ${J(at)}, reveals ${J(reveals(P))}`);
    }
    if (want('H2')) {
      const P = page(6500), t0 = made.length;
      open(P); await tick(400);
      const first = P.dm.activeDesktopId;
      await tick(6800);
      const c = P.wins.get('win-v-s')?._tabChain;
      leg(first === 'desk-v' && P.dm.activeDesktopId === 'desk-v' && J(reveals(P)) === J([['reveal', 'win-v-s', false]]) && P.app.wm.activeWindowId === 'win-v-s' && !!c && c.tabs[c.active] === 'win-v-s' && P.dm._revealAsk === null && toasts(t0).length === 0, `§8 r3 H2 (r6 R): …A REVEAL IS NEVER GIVEN UP WHILE THE WINDOW IS STILL COMING — nothing done since the open, the window stands only at 6.5 s: revealed then, its own tab in front, nothing said (a3fb7b40e: gave up at 5 s in silence — reveals [], _revealAsk left set) — reveals ${J(reveals(P))}, window ${P.app.wm.activeWindowId}, chain ${J(c && { tabs: c.tabs, active: c.active })}, ask ${J(P.dm._revealAsk)}`);
    }
    if (want('H3')) {
      const P = page(2000, 'v-slow'), t0 = made.length;
      open(P); await tick(3500);
      const w = P.wins.get('win-v-s'), c = w && w._tabChain;
      leg(J(reveals(P)) === J([['reveal', 'win-v-s', false]]) && P.app.wm.activeWindowId === 'win-v-s' && !!c && c.tabs[c.active] === 'win-v-s' && P.dm.activeDesktopId === 'desk-v' && toasts(t0).length === 0, `§8 r3 H3: …nothing done since the open, the window stands at once and a member of its group at 2 s: revealed ONCE — its own tab, in front once the group forms (r5 O: never waiting for it), silent (law C) — reveals ${J(reveals(P))}, chain ${J(c && { tabs: c.tabs, active: c.active })}`);
    }
    if (want('H4')) {
      const P = page(2000);
      open(P); await tick(1000);
      press('keydown'); // the person types (in the window in front, a shortcut) — an act since the open
      await tick(2500);
      leg(reveals(P).length === 0 && P.dm.activeDesktopId === 'desk-v', `§8 r3 H4: …a key the person pressed after the open retires it too — the window stands at 2 s and nothing is revealed — reveals ${J(reveals(P))}`);
    }
  }
  return failed;
}
const r3Logs = [];
await section('§8 ROUND 3 — who is looking outlives the socket (F); a refusal leaves the record as it was (G); a late reveal never takes the person back (H)', async () => {
  await r3Legs({ install: install0, logs: r3Logs });
  for (const [name, l] of r3Logs) console.log(`    [${name}] ` + l.filter((x) => /layout-sync/.test(x)).map((x) => x.replace(/\s+/g, ' ').slice(0, 260)).join('\n    [' + name + '] '));
});

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// ROUND 4 (the r3 acceptance of 36bd0c866 — its probes 4–7 and p1, as legs): I — a page's view of a desktop is the record (a kept
// copy's group forms around the members the page builds; its acts land; a 'chain-disagrees' refusal is repaired); J — a kept
// window keeps its group on both roads; K — a person's close is never undone by a keep (the restore that spread the trace);
// L — a reveal waits for the switch it asked for; M — the trace is never cut by count
const grpOf = (P, id) => { const w = P.wins.get(id); return w && w._tabChain ? w._tabChain.tabs.join(',') + '@' + w._tabChain.active : null; };
const hubRows = (H, d = 'desk-v') => (H.layouts().desktops[d].autoSave.windows || []).map((w) => [w.winId, w.tabChain ? w.tabChain.tabs.join(',') : null]);
async function r4Legs({ over = {}, DM = RealDM, LM = RealLM, install = null, quiet = false, legs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  const handler = (o = {}) => loadHandler({ ...over, ...o });
  if (want('I')) {
    // probe 4's shape: B shows V = [v-h, win-v-s(S), v-g] + v-z and stays connected; A shows S on X and visits V
    const recs = () => ({ ...chainRecs(), 'desk-v': [...chainRecs()['desk-v'], files('v-z', 3)] });
    const H = hub(handler(), DOC(recs()));
    const A = world({ records: recs(), active: 'desk-x', DM, LM, H }), B = world({ records: recs(), active: 'desk-y', DM, LM, H });
    for (const P of [A, B]) stubChains(P);
    const t0 = made.length;
    await switchTo(B, 'desk-v'); await tick(1500);
    B.lm._userDirty = false; B.lm._lastUserInputAt = 0;
    const before = J(H.layouts().desktops['desk-v'].autoSave.windows), bOps = B.ops.length;
    await switchTo(A, 'desk-v'); A.act(); await answered(3000, A, B);
    const rA = () => refusals(A.sock()).filter((f) => f.desktopId === 'desk-v'), kA = () => acks(A.sock()).filter((f) => f.desktopId === 'desk-v');
    leg(rA().length === 1 && rA()[0].reason === 'shrink-without-close' && grpOf(A, 'v-h') === 'v-h,v-g@0' && grpOf(A, 'v-g') === 'v-h,v-g@0' && !A.lm.pendingChainOf('v-h'), `§9 r4 I: A's dedup of the grouped copy is refused (B shows S) — and A SHOWS the record's group around the members it builds: v-h + v-g grouped within the apply, nothing pending (36bd0c866: both loose for the page's life, the group pending on the copy) — v-h ${grpOf(A, 'v-h')}, v-g ${grpOf(A, 'v-g')}, pending ${J(A.lm.pendingChainOf('v-h')?.tabs || null)}, refusals ${J(rA().map((f) => f.reason))}`);
    leg(J(H.layouts().desktops['desk-v'].autoSave.windows) === before, '§9 r4 I: …and what A writes beside its kept copy agrees with it — the hub\'s V is still JSON-equal to the record before the proposal (G holds)', hubRows(H));
    // A's person regroups v-h + v-g (tab-group's merge: one new chain on both, `_chainAt` now) — probe 4's act
    const n0 = rA().length, a0 = kA().length;
    const ch = { tabs: ['v-h', 'v-g'], active: 1, layout: 'tabs', order: ['v-h', 'v-g'] };
    for (const id of ch.tabs) { const w = A.wins.get(id); w._tabChain = ch; w._chainAt = Date.now(); }
    A.act(); await answered(2500, A, B);
    const vh = H.layouts().desktops['desk-v'].autoSave.windows.find((w) => w.winId === 'v-h');
    leg(rA().length === n0 && kA().length > a0 && J(hubRows(H).filter(([id]) => id !== 'v-z').map(([, c]) => c)) === J(['v-h,win-v-s,v-g', 'v-h,win-v-s,v-g', 'v-h,win-v-s,v-g']) && vh.tabChain.tabs[vh.tabChain.active] === 'v-g', `§9 r4 I: …A's regroup LANDS — acked, and the hub's group names the kept member (it rides every chain A sends for that group: [v-h, win-v-s, v-g] on all three rows, the person's shown tab v-g) (36bd0c866: 'chain-disagrees', 0 acks) — new refusals ${rA().length - n0}, new acks ${kA().length - a0}, hub ${J(hubRows(H))}`);
    // a later act on V: the person moves v-z (an unrelated window)
    const a1 = kA().length;
    A.wins.get('v-z').gridBounds = { left: 0.5, top: 0.5, width: 0.2, height: 0.2 }; A.act(); await answered(2500, A, B);
    const vz = H.layouts().desktops['desk-v'].autoSave.windows.find((w) => w.winId === 'v-z');
    leg(rA().length === n0 && kA().length > a1 && J(vz.gridBounds) === J({ left: 0.5, top: 0.5, width: 0.2, height: 0.2 }), `§9 r4 I: …and A's later move of v-z lands (36bd0c866: refused 'chain-disagrees', the hub's box unchanged) — hub v-z ${J(vz.gridBounds)}`);
    leg(!B.ops.slice(bOps).some((o) => o[0] === 'ungroup') && toasts(t0).length === 0, `§9 r4 I: …B's group was never taken apart, and nothing was said — B ops ${J(B.ops.slice(bOps))}, toasts ${toasts(t0).length}`, toasts(t0).map(toastText));
    // A DISAGREEMENT INJECTED BY HAND (p2b's act: v-h re-chained with v-z alone, v-g left on the group object it had — a page
    // state the real tab-group never makes): the hub refuses 'chain-disagrees' — the page REPAIRS it (takes the hub's groups,
    // says so once) and its next write is acked; the desktop is never unwritable from the page
    const n2 = rA().length, t2 = made.length;
    const bad = { tabs: ['v-h', 'v-z'], active: 0, layout: 'tabs', order: ['v-h', 'v-z'] };
    for (const id of bad.tabs) { const w = A.wins.get(id); w._tabChain = bad; w._chainAt = Date.now(); }
    A.act(); await tick(2500);
    const told = toasts(t2).map(toastText);
    leg(gateOf(rA().slice(n2).some((f) => f.reason === 'chain-disagrees')) && gateOf(grpOf(A, 'v-h')) && gateOf(grpOf(A, 'v-h').startsWith('v-h,v-g')) && !A.wins.get('v-z')._tabChain && told.length === 1 && verdictOf(/did not match the server's — this page now shows the server's/.test(told[0])), `§9 r4 I: an injected disagreement is REPAIRED on the page — refused 'chain-disagrees', the page takes the hub's groups (v-h + v-g again, v-z alone) and says so ONCE — v-h ${grpOf(A, 'v-h')}, v-z ${grpOf(A, 'v-z')}, toasts ${J(told)}`);
    const a3 = kA().length, n3 = rA().length;
    A.wins.get('v-z').gridBounds = { left: 0.1, top: 0.6, width: 0.2, height: 0.2 }; A.act(); await answered(2500, A, B);
    const vz2 = H.layouts().desktops['desk-v'].autoSave.windows.find((w) => w.winId === 'v-z');
    leg(kA().length > a3 && rA().length === n3 && J(vz2.gridBounds) === J({ left: 0.1, top: 0.6, width: 0.2, height: 0.2 }) && toasts(t2).length === 1, `§9 r4 I: …and the page's next write is ACKED — the desktop stays writable (v-z's move lands) — new acks ${kA().length - a3}, new refusals ${rA().length - n3}, hub v-z ${J(vz2.gridBounds)}`);
  }
  for (const [k, hidden] of [['J1', false], ['J2', true]]) {
    if (!want(k)) continue;
    // probe 7's shape: B shows V's group [v-h, win-v-s(S), v-g] with win-v-s the tab in front, saves, and its socket drops; A
    // dedups win-v-s (accepted, traced); B comes back and re-reads — V on show (J1) or hidden on B (J2: B moved on to Y before
    // its socket dropped — the cacheRemoteState road)
    const recs = () => ({ ...chainRecs(), 'desk-v': [member(files('v-h', 0), G3, 1), member(chat('win-v-s', S, 1), G3, 1), member(files('v-g', 2), G3, 1)] });
    const H = hub(handler(), DOC(recs()));
    const A = world({ records: recs(), active: 'desk-x', DM, LM, H }), B = world({ records: recs(), active: 'desk-v', DM, LM, H });
    for (const P of [A, B]) stubChains(P);
    B.app.wm.restoreTabChain(G3, 1);
    B.act(); await answered(2600, B, A);
    if (hidden) { await switchTo(B, 'desk-y'); await tick(600); }
    B.lm._userDirty = false; B.lm._lastUserInputAt = 0;
    const pre = J(H.layouts().desktops['desk-v'].autoSave.windows), bOps = B.ops.length, aOps = A.ops.length, t0 = made.length;
    const how = hidden ? 'V hidden on B' : 'V on show on B';
    B.hangUp();
    A.act(); await answered(3000, A, B);
    leg(!hubRows(H).some(([id]) => id === 'win-v-s') && verdictOf(traceOf(H).some((e) => e.id === 'win-v-s')), `§9 r4 ${k} (${how}): B's socket down — A's dedup of the copy in V's group is accepted and traced — hub ${J(hubRows(H))}`);
    B.reconnect(); await tick(4500);
    leg(!B.closed.length && grpOf(B, 'win-v-s') === 'v-h,win-v-s,v-g@1' && !B.ops.slice(bOps).length, `§9 r4 ${k} (${how}): A KEPT WINDOW KEEPS ITS GROUP — B back: win-v-s still in [v-h, win-v-s, v-g], its tab in front, no ungroup / rebuild (36bd0c866 on show: win-v-s torn out, «ungroup v-h, chain v-h,v-g») — win-v-s ${grpOf(B, 'win-v-s')}, B ops ${J(B.ops.slice(bOps))}, closed ${J(B.closed)}`);
    leg(J(H.layouts().desktops['desk-v'].autoSave.windows) === pre, `§9 r4 ${k} (${how}): …and the re-send writes the record BEFORE the dedup — the hub's V JSON-equal to it (every row in its place, its chain, its active tab; 36bd0c866: win-v-s standalone on show, appended last hidden)`, J(hubRows(H)));
    leg(!A.ops.slice(aOps).some((o) => o[0] === 'ungroup' || o[0] === 'chain') && toasts(t0).length === 0, `§9 r4 ${k} (${how}): …nothing the kept window belonged to changed on the other page, and nothing was said — A ops ${J(A.ops.slice(aOps))}, toasts ${toasts(t0).length}`, toasts(t0).map(toastText));
  }
  if (want('K')) {
    // probe 5's shape: A dedups win-v-s (traced); A closes its own copy and leaves; V is restored to the point before the dedup by a
    // road that spread the old desktops[V] (persistence.js before r4: `{ ...desktops[only], autoSave }`) — the record lists
    // win-v-s and the trace still names it; B and C boot on V; C's person CLOSES win-v-s
    const recs = () => ({ 'desk-x': [chat('win-x-s', S, 0), files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0), chat('win-v-s', S, 1)] });
    const H = hub(handler(), DOC(recs()));
    const t0 = made.length;
    const A = world({ records: recs(), active: 'desk-x', DM, LM, H });
    A.act(); await answered(3000, A);
    A.app.wm.closeWindow('win-x-s'); A.act(); await answered(3000, A);
    A.hangUp();
    const L0 = H.layouts(); L0.desktops['desk-v'] = { ...L0.desktops['desk-v'], autoSave: { windows: [files('v-1', 0), chat('win-v-s', S, 1)], grid: null, updatedAt: Date.now() + 5 } };
    const spread = (L0.desktops['desk-v'].dupsLeft || []).some((e) => e.id === 'win-v-s');
    const now = () => Object.fromEntries(Object.entries(H.layouts().desktops).map(([d, v]) => [d, JSON.parse(J(v.autoSave.windows))]));
    const B = world({ records: now(), active: 'desk-v', DM, LM, H }), C = world({ records: now(), active: 'desk-v', DM, LM, H });
    for (const P of [B, C]) { const st = H.layouts().desktops; for (const d of Object.keys(st)) P.dm.noteStamp(d, st[d].autoSave.updatedAt); P.lm._userDirty = false; P.lm._lastUserInputAt = 0; }
    await tick(500);
    C.app.wm.closeWindow('win-v-s'); C.act(); await answered(4000, C, A, B);
    leg(gateOf(spread) && J(ids(H.layouts().desktops['desk-v'].autoSave.windows)) === J(['v-1']) && gateOf(B.closed.includes('win-v-s')) && !B.wins.has('win-v-s') && !C.wins.has('win-v-s'), `§9 r4 K: A PERSON'S CLOSE IS NEVER UNDONE BY A KEEP — the restored V lists win-v-s while the trace (spread) still names it; C's person closes it: it leaves the hub's record and every page (36bd0c866: B kept it and re-listed it — the close undone on the hub and on C's own screen) — hub V ${J(ids(H.layouts().desktops['desk-v'].autoSave.windows))}, B closed ${J(B.closed)}, C windows ${J([...C.wins.keys()])}`);
    leg(!traceOf(H).some((e) => e.id === 'win-v-s') && toasts(t0).length === 0, `§9 r4 K: …the close's own write took win-v-s out of the trace (only a 'dup' drop enters it; a person's act leaves it) — trace ${J(traceOf(H))}, toasts ${toasts(t0).length}`);
  }
  if (install && want('L')) {
    // probe 6's shape: V = [v-h, win-v-s(S) as a tab guest]; the page on X switches to Y, and the person opens S `gap` ms later
    const recs = () => ({ 'desk-x': [files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), ['v-h', 'win-v-s']), member(chat('win-v-s', S, 1), ['v-h', 'win-v-s'])] });
    for (const gap of [300, 1300]) {
      const P = pageOn(hub(handler(), DOC(recs())), install, 'desk-x', { DM, LM });
      await P.dm.switchTo('desk-y');
      await tick(gap);
      P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID });
      await tick(3500);
      const c = P.wins.get('win-v-s')?._tabChain;
      leg(P.dm.activeDesktopId === 'desk-v' && P.app.wm.activeWindowId === 'win-v-s' && gateOf(c) && c.tabs[c.active] === 'win-v-s' && J(P.ops.filter((o) => o[0] === 'reveal')) === J([['reveal', 'win-v-s', false]]), `§9 r4 L (gap ${gap} ms): A REVEAL WAITS FOR THE SWITCH IT ASKED FOR — the open lands while the switch to Y still holds its gate: its own switch is queued, and the reveal waits for it and fires once — its own tab in front (36bd0c866 at 300 ms: the host's tab, reveals []) — active ${P.dm.activeDesktopId}, window ${P.app.wm.activeWindowId}, chain ${J(c && { tabs: c.tabs, active: c.active })}`);
    }
    // a DOUBLE-CLICK on the sidebar row (p5's): press + open, 200 ms later press + open again; a member of the group opens at 2 s
    const HG = ['v-h', 'win-v-s', 'v-slow'];
    const recs2 = () => ({ 'desk-x': [files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), HG), member(chat('win-v-s', S, 1), HG), member(files('v-slow', 2), HG)] });
    const P = pageOn(hub(handler(), DOC(recs2())), install, 'desk-x', { DM, LM });
    const orig = P.app.replayOpenSpec;
    P.app.replayOpenSpec = (spec, winId) => { if (winId !== 'v-slow') return orig(spec, winId); setTimeout(() => { const w = P.mkWin('v-slow', 'desk-v', { type: 'viewer', _openSpec: spec }); P.lm.onWindowCreated(w); }, 2000); return null; };
    const open = () => { press('pointerdown'); P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID }); };
    open(); await tick(200); open(); await tick(4000);
    const c = P.wins.get('win-v-s')?._tabChain;
    const rv = P.ops.filter((o) => o[0] === 'reveal');
    leg(rv.length >= 1 && rv.length <= 2 && gateOf(rv.every((o) => o[1] === 'win-v-s')) && gateOf(c) && c.tabs[c.active] === 'win-v-s' && P.app.wm.activeWindowId === 'win-v-s', `§9 r4 L: …a DOUBLE-CLICK lands on the tab it asked for — each open reveals win-v-s once it stands (r5 O: never waiting for the group), and the group forming at 2 s keeps its own tab in front (36bd0c866: the host's tab) — reveals ${J(rv)}, chain ${J(c && { tabs: c.tabs, active: c.active })}`);
  }
  if (want('M')) {
    // p1's shape: B shows 60 copies on V (60 conversations, each shown by A on X) and saves; its socket drops; A's write of V lets
    // all 60 go as duplicates; B comes back
    const N = 60, sids = Array.from({ length: N }, (_, i) => `sess-${i + 1}-41000`);
    const recs = () => ({ 'desk-x': sids.map((s, i) => chat(`win-x-${i + 1}`, s, i % 6)), 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-0', 0), ...sids.map((s, i) => chat(`win-v-${i + 1}`, s, (i + 1) % 6))] });
    const H = hub(handler(), DOC(recs()), { alive: sids });
    const B = world({ records: recs(), active: 'desk-v', DM, LM, H });
    const A = H.connect(); for (const s of sids) H.attach(A, s);
    B.act(); await answered(1800, B);
    B.hangUp();
    const vNow = () => H.layouts().desktops['desk-v'].autoSave;
    await A.send({ type: 'layout-sync', desktopId: 'desk-v', state: { ...vNow(), windows: [files('v-0', 0)] }, evidence: sids.map((s, i) => ({ id: `win-v-${i + 1}`, why: 'dup', by: `win-x-${i + 1}` })), sentAt: Date.now(), viewport: 'desktop', base: vNow().updatedAt });
    await tick(20);
    const tr = traceOf(H);
    B.reconnect(); await tick(3500);
    const kept = [...B.wins.keys()].filter((id) => /^win-v-/.test(id));
    leg(tr.length === N && !B.closed.length && kept.length === N, `§9 r4 M: THE TRACE IS NEVER CUT BY COUNT — 60 distinct dedups accepted while B was away: the trace holds all 60, and B keeps every copy it shows (36bd0c866: the newest 50 — B closed win-v-1…10) — trace ${tr.length}, B closed ${J(B.closed.slice(0, 4))}, kept ${kept.length}`);
  }
  return failed;
}
await section('§9 ROUND 4 — a page\'s view of a desktop is the record (I); a kept window keeps its group (J); a close is never undone by a keep (K); a reveal waits for its switch (L); the trace is never cut by count (M)', async () => {
  await r4Legs({ install: install0 });
});

/** ROUND 5 (the r4 acceptance of 4ad07d751): O — a copy this page cannot build is a ghost from the moment the record names it (the
 *  acceptance's q1 / q1c / q3 / qR / qR2: the proposer's group taken apart by a keep re-send, a person's merge refused and undone,
 *  an open that revealed nothing); N — alive for the trace means «a window can still show it» (q4 / q4b: a STOPPED conversation's
 *  window closed); P — the page never undoes a person's act (q3's repair; an act made after the refused write left). → failed names. */
async function r5Legs({ over = {}, WSH = null, DM = RealDM, LM = RealLM, install = null, quiet = false, legs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  const handler = (o = {}) => WSH || loadHandler({ ...over, ...o });
  // the real applyChainRecord's in-place apply (`active` stays this client's) — a membership change still rebuilds
  const inPlace = (P) => Object.assign(P.app.wm, { _ungroupLast(ch) { for (const id of ch.tabs) { const w = P.wins.get(id); if (w) w._tabChain = null; } P.ops.push(['ungroup', ch.tabs.join(',')]); }, applyChainRecord(ch, rc) { ch.tabs.splice(0, ch.tabs.length, ...rc.tabs.map(String)); ch.order = [...(rc.order || rc.tabs)].map(String); ch.layout = rc.layout || 'tabs'; P.ops.push(['apply', ch.tabs.join(',')]); return false; }, setSplitRatio() {} });
  const chainOps = (P, from) => P.ops.slice(from).filter((o) => o[0] === 'ungroup' || o[0] === 'chain');
  // tab-group _mergeDrop's own branch: the target in a group ⇒ addToTabChain (end of the strip, shown; witnessChain stamps every
  // member), else createTabChain — the acceptance's skeptic wrote the same (its "faithful merge")
  const merge = (P, target, guest) => {
    const host = P.wins.get(target), g = P.wins.get(guest), at = Date.now();
    let ch = host._tabChain;
    if (ch) { ch.tabs.push(guest); if (Array.isArray(ch.order)) ch.order.push(guest); ch.active = ch.tabs.length - 1; g._tabChain = ch; } else { ch = { tabs: [target, guest], active: 1, layout: 'tabs' }; host._tabChain = ch; g._tabChain = ch; }
    for (const id of ch.tabs) { const w = P.wins.get(id); if (w) w._chainAt = at; }
    P.act();
  };
  const stamps = (P, H) => { const st = H.layouts().desktops; for (const d of Object.keys(st)) P.dm.noteStamp(d, st[d].autoSave.updatedAt); };
  for (const [k, change] of [['O1', false], ['O2', true]]) {
    if (!want(k)) continue;
    // q1c / q1 (J's own shape): B shows V's group [v-h, win-v-s(S), v-g], saves, drops; A dedups (accepted, traced) and shows V —
    // [v-h, v-g] grouped; O2: A's person reorders the group and a third member joins it first; B comes back: its keep re-send
    // lists the copy in its group again
    const recs = () => ({ ...chainRecs(), 'desk-v': [member(files('v-h', 0), G3, 1), member(chat('win-v-s', S, 1), G3, 1), member(files('v-g', 2), G3, 1), files('v-n', 3)] });
    const H = hub(handler(), DOC(recs()));
    const A = world({ records: recs(), active: 'desk-x', DM, LM, H }), B = world({ records: recs(), active: 'desk-v', DM, LM, H });
    for (const P of [A, B]) inPlace(P);
    B.app.wm.restoreTabChain(G3, 1);
    B.act(); await answered(2600, B, A);
    B.lm._userDirty = false; B.lm._lastUserInputAt = 0;
    B.hangUp();
    A.act(); await answered(3000, A, B);
    await switchTo(A, 'desk-v'); await tick(1500);
    if (change) { merge(A, 'v-h', 'v-n'); await answered(2500, A, B); }
    const want0 = change ? 'v-h,v-g,v-n' : 'v-h,v-g', grp = (id) => (A.wins.get(id)?._tabChain?.tabs || []).join(',');
    const aOps = A.ops.length, aS = A.syncs('desk-v').length, rA = () => refusals(A.sock()).filter((f) => f.desktopId === 'desk-v'), r0 = rA().length, t0 = made.length;
    const stood = grp('v-h') === want0;
    B.reconnect();
    const seen = [];
    for (let i = 0; i < 5; i++) { await tick(1000); seen.push(grp('v-h')); }
    const hubV = J(hubRows(H).filter(([id]) => id !== 'v-n' || change).map(([, c]) => c));
    const riding = change ? J(['v-h,win-v-s,v-g,v-n', 'v-h,win-v-s,v-g,v-n', 'v-h,win-v-s,v-g,v-n', 'v-h,win-v-s,v-g,v-n']) : J(['v-h,win-v-s,v-g', 'v-h,win-v-s,v-g', 'v-h,win-v-s,v-g']);
    leg(gateOf(stood) && gateOf(seen.every((x) => x === want0)) && !chainOps(A, aOps).length && !A.lm.pendingChainOf('v-h') && hubV === riding && toasts(t0).length === 0, `§10 r5 ${k}: A COPY THIS PAGE CANNOT BUILD IS A GHOST — B's keep re-send lists win-v-s in its group again; A (it shows S on X) keeps its own group [${want0}] standing for 5 s, no ungroup / rebuild, nothing pending; the hub holds it with the copy riding${change ? ' (A\'s change kept)' : ''} (4ad07d751: A ungrouped v-h, both loose until its next act) — A v-h ${J(seen)}, A ops ${J(chainOps(A, aOps))}, hub ${hubV}`);
    const kn = acks(A.sock()).filter((f) => f.desktopId === 'desk-v').length;
    A.wins.get('v-g').gridBounds = { left: 0.6, top: 0.1, width: 0.3, height: 0.3 }; A.wins.get('v-g')._boundsAt = Date.now(); A.act(); await answered(2500, A, B);
    leg(rA().length === r0 && acks(A.sock()).filter((f) => f.desktopId === 'desk-v').length > kn && grp('v-h') === want0 && A.syncs('desk-v').length > aS, `§10 r5 ${k}: …A's next act lands at once — acked, NO refusal (a copy the hub let go is asked for once: the re-list is B's keep, carried — 4ad07d751: one silent 'shrink-without-close' first) — new refusals ${J(rA().slice(r0).map((f) => f.reason))}`);
  }
  if (want('O3') || want('O3a')) {
    // q3 (the incident shape, nobody else shows S) with tab-group's own merge: A on X shows S; V = [v-h, win-v-s(S), v-g] + v-z; A
    // visits V and the person drags v-z onto v-h at once / 1150 ms later (the skeptic's timings)
    for (const gap of want('O3') ? [0, 1150] : [0]) {
      const recs = () => ({ ...chainRecs(), 'desk-v': [...chainRecs()['desk-v'], files('v-z', 3)] });
      const H = hub(handler(), DOC(recs()));
      const A = world({ records: recs(), active: 'desk-x', DM, LM, H }); inPlace(A);
      const t0 = made.length;
      await switchTo(A, 'desk-v'); if (gap) await tick(gap);
      const formed = (A.wins.get('v-h')?._tabChain?.tabs || []).join(',');
      merge(A, 'v-h', 'v-z'); await answered(4000, A);
      const rows = J(hubRows(H).map(([, c]) => c));
      leg(formed === 'v-h,v-g' && refusals(A.sock()).length === 0 && toasts(t0).length === 0 && rows === J(['v-h,v-g,v-z', 'v-h,v-g,v-z', 'v-h,v-g,v-z']) && (A.wins.get('v-z')?._tabChain?.tabs || []).join(',') === 'v-h,v-g,v-z', `§10 r5 O3 (merge at ${gap} ms): …the group stands the moment the page arrives (v-h + v-g, the copy a ghost) and the person's merge onto it LANDS — 0 refusals, 0 toasts, the hub's V = the merge (A's dedup of the copy accepted with it: nobody else shows S) (4ad07d751: 'chain-disagrees', then the repair undid the merge and said so) — formed ${formed}, refusals ${J(refusals(A.sock()).map((f) => f.reason))}, hub ${rows}, toasts ${J(toasts(t0).map(toastText))}`);
    }
  }
  if (want('O4')) {
    // q3 with B showing S on V (connected — its attach): A's dedup is refused (r2), the copy KEPT — the person's merge must ride it
    const recs = () => ({ ...chainRecs(), 'desk-v': [...chainRecs()['desk-v'], files('v-z', 3)] });
    const H = hub(handler(), DOC(recs()));
    const B = world({ records: recs(), active: 'desk-y', DM, LM, H }); inPlace(B);
    await switchTo(B, 'desk-v'); await tick(1500); B.lm._userDirty = false; B.lm._lastUserInputAt = 0;
    const A = world({ records: recs(), active: 'desk-x', DM, LM, H }); inPlace(A); stamps(A, H);
    const t0 = made.length;
    await switchTo(A, 'desk-v'); await tick(2500);
    merge(A, 'v-h', 'v-z'); await answered(4000, A, B);
    const rows = J(hubRows(H).map(([id, c]) => id + ':' + c)), r = refusals(A.sock()).map((f) => f.reason + ':' + J(f.unexplained || f.windows || []));
    leg(J(r) === J(['shrink-without-close:["win-v-s"]']) && rows === J(['v-h:v-h,win-v-s,v-g,v-z', 'win-v-s:v-h,win-v-s,v-g,v-z', 'v-g:v-h,win-v-s,v-g,v-z', 'v-z:v-h,win-v-s,v-g,v-z']) && (B.wins.get('win-v-s')?._tabChain?.tabs || []).join(',') === 'v-h,win-v-s,v-g,v-z' && !B.closed.length && toasts(t0).length === 0, `§10 r5 O4: …and with the copy KEPT (B shows S — the dedup's one refusal is the hub's r2 verdict, silent) the merge lands WITH THE GHOST RIDING it: every row of the hub's group names win-v-s, B keeps its window inside the merged group — refusals ${J(r)}, hub ${rows}, B ${(B.wins.get('win-v-s')?._tabChain?.tabs || []).join(',')}, toasts ${toasts(t0).length}`);
  }
  if (install && want('O5')) {
    // qR2 (the incident shape): V's group [v-h, win-v-s(S copy), v-t(T)]; the page shows S on X, arrives on V; the person opens T
    const G = ['v-h', 'win-v-s', 'v-t'];
    const recs = () => ({ 'desk-x': [chat('win-x-s', S, 0), files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), G), member(chat('win-v-s', S, 1), G), member(chat('v-t', T, 2), G)] });
    const P = pageOn(hub(handler(), DOC(recs())), install, 'desk-x', { DM, LM });
    await P.dm.switchTo('desk-v'); await tick(1500);
    const t0 = made.length;
    press('pointerdown'); P.app.attachSession(T, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: 'b' + CID.slice(1) });
    await tick(300);
    const rv = P.ops.filter((o) => o[0] === 'reveal'), c = P.wins.get('v-t')?._tabChain;
    leg(J(rv) === J([['reveal', 'v-t', false]]) && P.app.wm.activeWindowId === 'v-t' && gateOf(c) && c.tabs[c.active] === 'v-t' && toasts(t0).length === 0, `§10 r5 O5: AN OPEN OF A WINDOW THAT STANDS REVEALS IT NOW — the group beside a copy stands at once ([v-h, v-t], the copy a ghost) and the person's open of T reveals v-t within 300 ms, its own tab in front (4ad07d751: 7 s later reveals [], active window null) — reveals ${J(rv)}, active ${P.app.wm.activeWindowId}, chain ${J(c && { tabs: c.tabs, active: c.active })}`);
  }
  if (install && want('O6')) {
    // qR (its member at 4.5 s here — the acceptance's 8 s reads the same): a member of the group opens late; the conversation's window
    // stands — the open focuses it now, and the group forms around it when the member stands, its tab in front
    const HG = ['v-h', 'win-v-s', 'v-slow'];
    const recs = () => ({ 'desk-x': [files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), HG), member(chat('win-v-s', S, 1), HG), member(files('v-slow', 2), HG)] });
    const P = pageOn(hub(handler(), DOC(recs())), install, 'desk-x', { DM, LM });
    const orig = P.app.replayOpenSpec;
    P.app.replayOpenSpec = (spec, winId) => { if (winId !== 'v-slow') return orig(spec, winId); setTimeout(() => { const w = P.mkWin('v-slow', 'desk-v', { type: 'viewer', _openSpec: spec }); P.lm.onWindowCreated(w); }, 4500); return null; };
    await P.dm.switchTo('desk-v'); await tick(1500);
    press('pointerdown'); P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID });
    await tick(300);
    const now = J(P.ops.filter((o) => o[0] === 'reveal')), win0 = P.app.wm.activeWindowId;
    await tick(3500);
    const c = P.wins.get('win-v-s')?._tabChain;
    leg(now === J([['reveal', 'win-v-s', false]]) && win0 === 'win-v-s' && gateOf(c) && J(c.tabs) === J(HG) && c.tabs[c.active] === 'win-v-s' && P.app.wm.activeWindowId === 'win-v-s', `§10 r5 O6: …a reveal never waits for a group — its member opening only at 4.5 s: the open focuses win-v-s within 300 ms, and the group forms around it then with its tab in front (4ad07d751: reveals [] — qR) — reveals at 300 ms ${now}, group at 5.3 s ${J(c && { tabs: c.tabs, active: c.active })}, active ${P.app.wm.activeWindowId}`);
  }
  for (const k of ['N1', 'N2', 'N3']) {
    if (!want(k)) continue;
    // q4 (N1) / q4b (N2): B shows win-v-s(S) on V; S STOPS (its CLI exited — not killed: it leaves the live-session set, B keeps its
    // window as read-only history). N1: B's socket drops, A's dedup is traced, S stops, C makes an unrelated move on V, B comes back;
    // N2: S stops first, B stays connected, A dedups. N3: N1 with S KILLED (the real kill case) instead of stopped
    const TWO = () => ({ 'desk-x': [chat('win-x-s', S, 0), files('x-1', 1), files('x-2', 2)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0), chat('win-v-s', S, 2)] });
    const H = hub(handler(), DOC(TWO()));
    const A = world({ records: TWO(), active: 'desk-x', DM, LM, H }), B = world({ records: TWO(), active: 'desk-v', DM, LM, H });
    const t0 = made.length;
    B.act(); await answered(1800, B, A);
    if (k === 'N2') H.stop(S); else B.hangUp();
    A.act(); await answered(2500, A, B);
    const traced = traceOf(H).some((e) => e.id === 'win-v-s' && e.sid === S);
    if (k === 'N2') {
      await tick(1500);
      leg(gateOf(traced) && !B.closed.length && gateOf(B.wins.has('win-v-s')) && toasts(t0).length === 0, `§10 r5 N2: ALIVE FOR THE TRACE MEANS «A WINDOW CAN STILL SHOW IT» — S STOPPED first (B, connected, keeps its window as read-only history), then A's dedup is accepted: it is TRACED with its conversation and B closes nothing (4ad07d751: trace [], B closed win-v-s live) — traced ${traced}, B closed ${J(B.closed)}`);
      continue;
    }
    let killed = null;
    if (k === 'N3') killed = await H.kill(S); else H.stop(S);
    const now = () => Object.fromEntries(Object.entries(H.layouts().desktops).map(([d, v]) => [d, JSON.parse(J(v.autoSave.windows))]));
    const C = world({ records: now(), active: 'desk-v', DM, LM, H });
    { const st = H.layouts().desktops; for (const d of Object.keys(st)) C.dm.noteStamp(d, st[d].autoSave.updatedAt); }
    await tick(300);
    const w1 = C.wins.get('v-1'); w1.gridBounds = { left: 0.5, top: 0.5, width: 0.2, height: 0.2 }; w1._movedAt = Date.now();
    C.act(); await answered(3000, C, A, B);
    const afterC = traceOf(H).some((e) => e.id === 'win-v-s');
    B.reconnect(); await tick(3000);
    const hubV = ids(H.layouts().desktops['desk-v'].autoSave.windows);
    if (k === 'N1') leg(gateOf(traced) && gateOf(afterC) && !B.closed.length && gateOf(B.wins.has('win-v-s')) && gateOf(hubV.includes('win-v-s')) && toasts(t0).length === 0, `§10 r5 N1: ALIVE FOR THE TRACE MEANS «A WINDOW CAN STILL SHOW IT» — A's dedup traced while B was away, S STOPPED, C wrote V: the trace still names the copy, and B's return closes nothing and lists it again (4ad07d751: trace [] after C's write, B closed win-v-s) — trace after C ${afterC}, B closed ${J(B.closed)}, hub V ${J(hubV)}`);
    else leg(gateOf(traced) && gateOf(killed) && gateOf(killed.ok) && !afterC && gateOf(B.closed.includes('win-v-s')) && !hubV.includes('win-v-s') && verdictOf(ids(H.layouts().desktops['desk-x'].autoSave.windows).includes('win-x-s')), `§10 r5 N3: …only the conversation's END (the real kill — the hub's end seam) takes it out of the trace, at once: B's return closes the copy, its other window stays on X — killed ${J(killed && killed.ok)}, trace after C ${afterC}, B closed ${J(B.closed)}, hub V ${J(hubV)}`);
  }
  if (want('P1')) {
    // THE PAGE NEVER UNDOES A PERSON'S ACT, the belt: an injected disagreement (p2b's hand-made state — v-h and v-z on a new group
    // object, v-g left on the old one); right after that write leaves, the person drags v-q onto v-z (a real merge, `_chainAt` after
    // the write) — the refusal's repair takes the hub's groups for what the person did not touch since, and keeps the act
    const recs = () => ({ ...chainRecs(), 'desk-v': [...chainRecs()['desk-v'], files('v-z', 3), files('v-q', 4)] });
    const H = hub(handler(), DOC(recs()));
    const A = world({ records: recs(), active: 'desk-x', DM, LM, H }); stubChains(A);
    await switchTo(A, 'desk-v'); await tick(2500);
    const t0 = made.length, rA = () => refusals(A.sock()).filter((f) => f.desktopId === 'desk-v'), kA = () => acks(A.sock()).filter((f) => f.desktopId === 'desk-v'), r0 = rA().length;
    const bad = { tabs: ['v-h', 'v-z'], active: 0, layout: 'tabs', order: ['v-h', 'v-z'] };
    for (const id of bad.tabs) { const w = A.wins.get(id); w._tabChain = bad; w._chainAt = Date.now(); }
    const send = A.app.ws.send; let armed = true;
    A.app.ws.send = (m) => { send(m); if (armed && m && m.type === 'layout-sync' && m.desktopId === 'desk-v') { armed = false; setTimeout(() => {}, 0); merge(A, 'v-z', 'v-q'); } };
    A.act(); await tick(3500);
    A.app.ws.send = send;
    const told = toasts(t0).map(toastText), vh = (A.wins.get('v-h')?._tabChain?.tabs || []).join(','), a1 = kA().length;
    A.wins.get('v-q').gridBounds = { left: 0.1, top: 0.6, width: 0.2, height: 0.2 }; A.wins.get('v-q')._boundsAt = Date.now(); A.act(); await answered(2500, A);
    const hv = (H.layouts().desktops['desk-v'].autoSave.windows.find((w) => w.winId === 'v-q') || {}).tabChain;
    leg(gateOf(rA().slice(r0).some((f) => f.reason === 'chain-disagrees')) && vh === 'v-h,v-z,v-q' && !A.wins.get('v-g')._tabChain && told.length === 1 && kA().length > a1 && gateOf(hv) && gateOf(hv.tabs.includes('v-q')) && gateOf(hv.tabs.includes('v-z')) && verdictOf(hv.tabs.includes('v-h')), `§10 r5 P1: AN ACT MADE AFTER THE REFUSED WRITE LEFT SURVIVES THE REPAIR — the injected write is refused 'chain-disagrees' and repaired ONCE (v-g off the stale group), while the person's merge of v-q made since stands on the page and lands on the hub at the next write (4ad07d751's repair: every touched group taken — v-h + v-g again, v-z and v-q loose) — v-h ${vh}, v-g ${(A.wins.get('v-g')?._tabChain?.tabs || []).join(',') || 'alone'}, toasts ${J(told)}, hub v-q ${J(hv && hv.tabs)}`);
  }
  if (want('P2')) {
    // …and a 'chain-disagrees' that crossed the person's act (an older hub's verdict; the page's groups hold together — each member
    // holds its group): never the hub's groups — the act stays, nothing is said, the write goes again and is acked
    const recs = () => ({ ...chainRecs(), 'desk-v': [...chainRecs()['desk-v'], files('v-z', 3)] });
    const H = hub(handler(), DOC(recs()));
    const A = world({ records: recs(), active: 'desk-x', DM, LM, H }); stubChains(A);
    await switchTo(A, 'desk-v'); await tick(2500);
    const t0 = made.length, kA = () => acks(A.sock()).filter((f) => f.desktopId === 'desk-v'), a0 = kA().length;
    merge(A, 'v-h', 'v-z');
    const rec = JSON.parse(J(H.layouts().desktops['desk-v'].autoSave));
    A.dm.onSyncRefused({ type: 'layout-sync-refused', desktopId: 'desk-v', reason: 'chain-disagrees', windows: ['v-g'], state: rec, sentAt: Date.now() - 1 });
    await tick(3000);
    const g = (A.wins.get('v-h')?._tabChain?.tabs || []).join(','), hv = (H.layouts().desktops['desk-v'].autoSave.windows.find((w) => w.winId === 'v-z') || {}).tabChain;
    leg(g === 'v-h,v-g,v-z' && toasts(t0).length === 0 && kA().length > a0 && gateOf(hv) && J(hv.tabs) === J(['v-h', 'v-g', 'v-z']), `§10 r5 P2: …a 'chain-disagrees' refusal of a write whose groups the page shows hold together (an older hub's, one crossing the act) never takes the hub's groups — the merge stays, nothing said, the write goes again and lands (4ad07d751: the merge undone, the warn said) — A ${g}, toasts ${J(toasts(t0).map(toastText))}, hub v-z ${J(hv && hv.tabs)}`);
  }
  return failed;
}
await section('§10 ROUND 5 — a copy this page cannot build is a ghost from the moment the record names it (O); alive for the trace means a window can still show it (N); the page never undoes a person\'s act (P)', async () => {
  await r5Legs({ install: install0 });
});

/** ROUND 6 (the r5 acceptance of a3fb7b40e): Q — the person's «this tab in front» belongs to the desktop, never to a pending entry (a
 *  relay of the desktop on show while a member was still opening — a theme change, a box move — re-queued the group without the mark:
 *  the conversation just opened formed as a hidden tab, the host in front, nothing said); R — a reveal is never given up in silence
 *  (the open's failure is said with its error word; a build with no sign of life within its grace is said once; `_revealAsk` clear).
 *  → failed names. */
async function r6Legs({ DM = RealDM, LM = RealLM, install = null, quiet = false, legs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  if (!install) return failed;
  // O6's shape: V = the group [v-h, win-v-s(S), v-slow]; v-slow opens `slowAt` ms after its replay (the slow member); `build(spec)`
  // replaces the replay of win-v-s (R: an opener that fails, or never answers)
  const HG = ['v-h', 'win-v-s', 'v-slow'];
  const recs = () => ({ 'desk-x': [files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), HG), member(chat('win-v-s', S, 1), HG), member(files('v-slow', 2), HG)] });
  const page = (H, active, { slowAt = 4500, build = null } = {}) => {
    const P = pageOn(H, install, active, { DM, LM });
    const orig = P.app.replayOpenSpec;
    P.app.replayOpenSpec = (spec, winId) => {
      if (winId === 'win-v-s' && build) return build(spec);
      if (winId !== 'v-slow') return orig(spec, winId);
      setTimeout(() => { const w = P.mkWin('v-slow', 'desk-v', { type: 'viewer', _openSpec: spec }); P.lm.onWindowCreated(w); }, slowAt); return null;
    };
    return P;
  };
  const open = (P) => { press('pointerdown'); P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID }); press('pointerup'); }; // a click (its release: no page's save waits on a held pointer)
  const front = (P) => { const c = P.wins.get('win-v-s')?._tabChain; return J(c ? { tabs: c.tabs.join(','), front: c.tabs[c.active], focus: P.app.wm.activeWindowId } : { focus: P.app.wm.activeWindowId }); };
  const IN_FRONT = J({ tabs: HG.join(','), front: 'win-v-s', focus: 'win-v-s' });
  // another page's write of V carrying only a change of its own (the theme) — the hub acks and relays it to A
  const relay = async (H) => { const R = H.connect(); const rec = JSON.parse(J(H.layouts().desktops['desk-v'].autoSave)); await R.send({ type: 'layout-sync', desktopId: 'desk-v', state: { ...rec, theme: 'light' }, sentAt: Date.now(), viewport: 'desktop' }); await tick(30); return R.frames.map((f) => f.type).filter((t) => /layout-sync/.test(t)); };
  const waiting = (P) => (P.lm._pendingChains || []).some((e) => e.tc.tabs.includes('win-v-s')); // the group still forming (the relay landed before the member)
  if (want('Q1')) {
    // A on V opens S (its window stands; v-slow opens at 4.5 s); the person types in S's window at +0.5 s (an act INSIDE it keeps the
    // mark); another page writes V (a theme change) at +1 s — before the member stands
    const H = hub(loadHandler(), DOC(recs())), P = page(H, 'desk-x');
    await P.dm.switchTo('desk-v'); await tick(1500);
    const t0 = made.length;
    open(P); await tick(500);
    press('keydown', P.wins.get('win-v-s').element.content || P.wins.get('win-v-s').element); await tick(500);
    const rf = await relay(H), mid = waiting(P);
    await tick(4000);
    leg(front(P) === IN_FRONT && J(rf) === J(['layout-sync-ack']) && gateOf(mid) && toasts(t0).length === 0, `§11 r6 Q1: THE PERSON'S FRONT TAB BELONGS TO THE DESKTOP — A opens S while a member of its group is still opening, types in it, and another page writes V (a theme change) before the member stands: the group forms with S's tab in front and focused (a3fb7b40e: the relay re-queued the group without the mark — v-h in front, S a hidden tab, nothing said) — A ${front(P)}, the writer got ${J(rf)}`);
  }
  if (want('Q2')) {
    // …B, a real page on V, MOVES a window of V 1 s after A's open (B's write relayed to A before the member stands); B unchanged
    const H = hub(loadHandler(), DOC(recs())), P = page(H, 'desk-x', { slowAt: 6500 });
    const B = world({ records: recs(), active: 'desk-y', DM, LM, H });
    await switchTo(B, 'desk-v'); await P.dm.switchTo('desk-v'); await tick(1500);
    const bGroup = () => { const w = B.wins.get('win-v-s'); return w && w._tabChain ? w._tabChain.tabs.join(',') + '@' + w._tabChain.active : null; };
    const b0 = bGroup(), bc = B.closed.length, t0 = made.length;
    open(P); await tick(300);
    const w = B.wins.get('v-h'); w.gridBounds = { left: 0.5, top: 0.5, width: 0.2, height: 0.2 }; w._movedAt = Date.now(); B.act();
    await tick(3700);
    const mid = waiting(P) && P.wins.get('v-h').gridBounds?.left === 0.5; // B's move applied on A while the group still waits (at +4 s; the member at +5 s)
    await tick(2000);
    const hv = (H.layouts().desktops['desk-v'].autoSave.windows.find((x) => x.winId === 'v-h') || {}).gridBounds;
    leg(front(P) === IN_FRONT && gateOf(mid) && bGroup() === b0 && B.closed.length === bc && gateOf(hv) && hv.left === 0.5 && toasts(t0).length === 0, `§11 r6 Q2: …the same when another page MOVES a window of V meanwhile (B's box move lands on the hub and is relayed to A before the member stands): S's tab in front and focused on A, B's group as it was (a3fb7b40e: v-h in front on A) — A ${front(P)}, relayed while waiting ${mid}, B ${bGroup()} (was ${b0}), hub v-h ${J(hv)}`);
  }
  if (want('Q3')) {
    // the DEFERRED reveal: A on X opens S — the switch to V builds it (_revealWhenBuilt) — and another page writes V at +1.8 s
    const H = hub(loadHandler(), DOC(recs())), P = page(H, 'desk-x');
    const t0 = made.length;
    open(P); await tick(1800);
    const rf = await relay(H), mid = waiting(P);
    await tick(3700);
    leg(P.dm.activeDesktopId === 'desk-v' && front(P) === IN_FRONT && J(rf) === J(['layout-sync-ack']) && gateOf(mid) && toasts(t0).length === 0, `§11 r6 Q3: …and through the DEFERRED reveal after a switch (A on X opens S, its desktop's switch builds it, a relay of V at +1.8 s): S's tab in front and focused once the group forms (a3fb7b40e: v-h) — active ${P.dm.activeDesktopId}, A ${front(P)}`);
  }
  if (want('Q4')) {
    // a DOUBLE-CLICK (the r4 L shape: A on X, two opens 200 ms apart) and a relay of V at +1.8 s
    const H = hub(loadHandler(), DOC(recs())), P = page(H, 'desk-x');
    const t0 = made.length;
    open(P); await tick(200); open(P); await tick(1600);
    const rf = await relay(H), mid = waiting(P);
    await tick(3700);
    const rv = P.ops.filter((o) => o[0] === 'reveal');
    leg(front(P) === IN_FRONT && rv.length >= 1 && gateOf(rv.every((o) => o[1] === 'win-v-s')) && J(rf) === J(['layout-sync-ack']) && gateOf(mid) && toasts(t0).length === 0, `§11 r6 Q4: …and through a DOUBLE-CLICK (the CHANGELOG's «lands on its own tab»): two opens 200 ms apart, a relay of V at +1.8 s — S's tab in front and focused when the group forms (a3fb7b40e: v-h) — A ${front(P)}, reveals ${J(rv)}`);
  }
  if (want('Q5')) {
    // …until the person's own next act ELSEWHERE: A opens S, then presses in v-h's window (the host) before the member stands — the
    // mark is dropped, the group forms as its record has it
    const H = hub(loadHandler(), DOC(recs())), P = page(H, 'desk-x');
    await P.dm.switchTo('desk-v'); await tick(1500);
    open(P); await tick(800);
    press('pointerdown', P.wins.get('v-h').element);
    await tick(4200);
    const c = P.wins.get('win-v-s')?._tabChain;
    leg(!!c && c.tabs[c.active] === 'v-h' && !(P.lm._fronts && P.lm._fronts.size), `§11 r6 Q5: …the mark lasts until the person's own next act elsewhere — a press in another window of V (v-h) before the member stands drops it: the group forms as its record has it (v-h in front) — group ${J(c && { tabs: c.tabs, active: c.active })}`);
  }
  if (want('R2')) {
    // A on X opens S; the switch to V replays its window and the opener FAILS at +1 s (its error word)
    const H = hub(loadHandler(), DOC(recs()));
    const P = page(H, 'desk-x', { slowAt: 0, build: () => { const p = new Promise((_, no) => setTimeout(() => no(new Error('the conversation could not be attached')), 1000)); p.catch(() => {}); return p; } });
    const t0 = made.length;
    open(P); await tick(1500);
    const ask = P.dm._revealAsk, said = toasts(t0).map(toastText);
    await tick(800);
    leg(said.length === 1 && gateOf(/Atlas notes/.test(said[0])) && gateOf(/could not be attached/.test(said[0])) && ask === null && toasts(t0).length === 1 && !P.ops.some((o) => o[0] === 'reveal'), `§11 r6 R2: A REVEAL IS NEVER GIVEN UP IN SILENCE — the open's own failure (its opener answers an error at +1 s) reaches the person as that failure, ONCE, naming the conversation, and _revealAsk is clear (a3fb7b40e: nothing said, _revealAsk left set) — toasts ${J(said)}, ask ${J(ask)}`);
  }
  if (want('R3')) {
    // …and a build with no sign of life (its opener answered nothing and the window never comes): said once when the page's own grace
    // for that build runs out (BUILD_GRACE_MS — moved here by shifting the attempt's start back), _revealAsk clear
    const H = hub(loadHandler(), DOC(recs()));
    const P = page(H, 'desk-x', { slowAt: 0, build: () => null });
    const t0 = made.length;
    open(P); await tick(1500);
    const before = toasts(t0).length, a = P.dm._buildAttempts.get('win-v-s');
    if (a) a.at -= 20000;
    await tick(400);
    const said = toasts(t0).map(toastText), ask = P.dm._revealAsk;
    await tick(800);
    leg(before === 0 && !!a && said.length === 1 && gateOf(/Atlas notes/.test(said[0])) && gateOf(/did not appear/.test(said[0])) && ask === null && toasts(t0).length === 1, `§11 r6 R3: …a build with no sign of life is said ONCE when its grace runs out — «Could not open “Atlas notes”: its window did not appear» — and _revealAsk is clear; nothing said while it was still within its grace (a3fb7b40e: silent) — before ${before}, toasts ${J(said)}, ask ${J(ask)}`);
  }
  return failed;
}
await section('§11 ROUND 6 — the person\'s front tab belongs to the desktop (Q); a reveal is never given up in silence (R)', async () => {
  await r6Legs({ install: install0 });
});

/** ROUND 7 (the r6 acceptance of d5f74914f): Q′ — only the PERSON's act drops the front mark: the switch a reveal performs (keepInFront,
 *  then the caller's revealWindow — at once or held behind the 1 s gate) is the act that SET it (d5f74914f: switchTo took it for the
 *  person's act, dropFront(null) — the group forming on V came together with v-h in front, S hidden, nothing said); S — an open
 *  resolves to the window this page has first (the one shown, then the one still attaching), only then to a held window elsewhere, and
 *  never to a copy (d5f74914f: with S's window still attaching here the open went to another desktop's copy, where nothing is built,
 *  and said «its window did not appear»); the minor — an opener still out past the grace is said once. → failed names. */
async function r7Legs({ DM = RealDM, LM = RealLM, install = null, quiet = false, legs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  if (!install) return failed;
  const HG = ['v-h', 'win-v-s', 'v-slow'];
  const recs = () => ({ 'desk-x': [files('x-1', 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), HG), member(chat('win-v-s', S, 1), HG), member(files('v-slow', 2), HG)] });
  const page = (H, active, { slowAt = 6000, build = null, attachMs = 500 } = {}) => {
    const P = pageOn(H, install, active, { DM, LM, attachMs });
    const orig = P.app.replayOpenSpec;
    P.app.replayOpenSpec = (spec, winId) => {
      if (winId === 'win-v-s' && build) return build(spec);
      if (winId !== 'v-slow') return orig(spec, winId);
      setTimeout(() => { const w = P.mkWin('v-slow', 'desk-v', { type: 'viewer', _openSpec: spec }); P.lm.onWindowCreated(w); }, slowAt); return null;
    };
    return P;
  };
  const open = (P) => { press('pointerdown'); P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID }); press('pointerup'); };
  const front = (P) => { const c = P.wins.get('win-v-s')?._tabChain; return J(c ? { tabs: c.tabs.join(','), front: c.tabs[c.active], focus: P.app.wm.activeWindowId } : { focus: P.app.wm.activeWindowId }); };
  const IN_FRONT = J({ tabs: HG.join(','), front: 'win-v-s', focus: 'win-v-s' });
  const waiting = (P) => (P.lm._pendingChains || []).some((e) => e.tc.tabs.includes('win-v-s'));
  const marked = (P) => !!(P.lm._fronts && P.lm._fronts.get('desk-v') === 'win-v-s');
  const sWins = (P) => [...P.wins.values()].filter((w) => w._openSpec && w._openSpec.serverId === S).map((w) => w.id + '@' + w._desktopId + (w._attached ? '' : '(attaching)'));
  const reveals = (P) => P.ops.filter((o) => o[0] === 'reveal');
  // the person's own switch: a press on the desktop strip, then the switch
  const personSwitch = (P, d) => { press('pointerdown'); const p = P.dm.switchTo(d); press('pointerup'); return p; };
  if (want('Q6')) {
    // V's group waits on a slow member (v-slow stands 6 s after the first visit's replay); the page visited V (it built S's window
    // there) and went back to X; at +2.7 s the person clicks S — its window stands on V: the page switches there and shows it
    const H = hub(loadHandler(), DOC(recs())), P = page(H, 'desk-x');
    await P.dm.switchTo('desk-v'); await tick(1200);
    await personSwitch(P, 'desk-x'); await tick(1500);
    const t0 = made.length;
    open(P); await tick(300);
    const mid = P.dm.activeDesktopId === 'desk-v' && marked(P) && waiting(P);
    await tick(4500);
    leg(front(P) === IN_FRONT && gateOf(mid) && P.dm.activeDesktopId === 'desk-v' && toasts(t0).length === 0, `§12 r7 Q6: ONLY THE PERSON'S ACT DROPS THE MARK — the person on X opens S, whose window stands on V where its group still waits for a member: the page switches to V for the reveal, and THAT switch keeps the mark — the group forms with S's tab in front and focused, nothing said (d5f74914f: the reveal's own switch dropped every mark — v-h in front, S a hidden tab) — after the switch: active ${P.dm.activeDesktopId}, marked+waiting ${mid}; at the end ${front(P)}`);
  }
  if (want('Q7')) {
    // …and when that switch is HELD behind the 1 s gate (r4 L: the person's own switch to X 0.3 s before still holds it) — queued, then
    // drained: still the reveal's own (the generation of the open)
    const H = hub(loadHandler(), DOC(recs())), P = page(H, 'desk-x');
    await P.dm.switchTo('desk-v'); await tick(1200);
    personSwitch(P, 'desk-x'); await tick(300);
    const t0 = made.length;
    open(P);
    const queued = P.dm._pendingSwitch === 'desk-v' && P.dm.activeDesktopId === 'desk-x' && marked(P);
    await tick(1000);
    const mid = P.dm.activeDesktopId === 'desk-v' && marked(P) && waiting(P);
    await tick(4800);
    leg(front(P) === IN_FRONT && gateOf(queued) && gateOf(mid) && toasts(t0).length === 0, `§12 r7 Q7: …the reveal's switch held behind the 1 s gate (queued, drained 0.7 s later) is the reveal's own too — the mark is kept through both, the group forms with S's tab in front and focused (d5f74914f: dropped at the queued call) — queued+marked ${queued}, after the drain marked+waiting ${mid}; at the end ${front(P)}`);
  }
  // S: X lists S (its window built by the reload — layout.js restoreState's machine attach — STILL ATTACHING: answered at +3 s), V a copy
  const recsS = () => ({ 'desk-x': [files('x-1', 0), chat('win-x-s', S, 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0), chat('win-v-s', S, 1)] });
  const reload = (H, { attachMs = 3000 } = {}) => {
    const P = page(H, 'desk-x', { attachMs });
    P.wins.delete('win-x-s'); // the boot builds it through attachSession (a machine open): attaching until its answer
    P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID, syncId: 'win-x-s', machine: true });
    return P;
  };
  if (want('S1')) {
    const H = hub(loadHandler(), DOC(recsS())), P = reload(H);
    await tick(300);
    const t0 = made.length, attaching = !P.wins.get('win-x-s')._attached;
    open(P); await tick(1500);
    const at = [P.dm.activeDesktopId], ask = P.dm._revealAsk;
    await tick(2000);
    at.push(P.dm.activeDesktopId);
    leg(gateOf(attaching) && J(at) === J(['desk-x', 'desk-x']) && J(reveals(P)) === J([['reveal', 'win-x-s', false]]) && P.app.wm.activeWindowId === 'win-x-s' && J(sWins(P)) === J(['win-x-s@desk-x']) && ask === null && toasts(t0).length === 0, `§12 r7 S1: AN OPEN RESOLVES TO THE WINDOW THIS PAGE HAS FIRST — S's window on X still attaching (answered at +3 s) and a copy listed on V: the person's open raises S's window on X, no switch, nothing said; it attaches there (d5f74914f: taken to V, where nothing is built, and told «Could not open “Atlas notes”: its window did not appear») — active ${J(at)}, reveals ${J(reveals(P))}, S windows ${J(sWins(P))}, toasts ${J(toasts(t0).map(toastText))}`);
  }
  if (want('S2')) {
    // X lists no S; Y and V both do (the triple's copies): a DOUBLE-CLICK from X — the first open goes to Y and builds its window there
    // (attaching, answered at +3 s); the second, 200 ms later, finds it still attaching
    const H = hub(loadHandler(), DOC({ 'desk-x': [files('x-1', 0)], 'desk-y': [files('y-1', 0), chat('win-y-s', S, 1)], 'desk-v': [files('v-1', 0), chat('win-v-s', S, 1)] }));
    const P = page(H, 'desk-x', { attachMs: 3000 });
    const t0 = made.length;
    open(P); await tick(200);
    const attaching = !!P.wins.get('win-y-s') && !P.wins.get('win-y-s')._attached;
    open(P); await tick(1500);
    const at = [P.dm.activeDesktopId];
    await tick(2000);
    at.push(P.dm.activeDesktopId);
    const rv = reveals(P);
    leg(gateOf(attaching) && J(at) === J(['desk-y', 'desk-y']) && rv.length >= 1 && gateOf(rv.every((o) => o[1] === 'win-y-s')) && P.app.wm.activeWindowId === 'win-y-s' && J(sWins(P)) === J(['win-y-s@desk-y']) && P.dm._revealAsk === null && toasts(t0).length === 0, `§12 r7 S2: …a DOUBLE-CLICK on a conversation listed on two other desktops: the second open finds the window the first is still attaching on Y and raises it — no switch to V's copy, nothing said (d5f74914f: the second open went to V and said its window did not appear) — active ${J(at)}, reveals ${J(rv)}, S windows ${J(sWins(P))}, toasts ${J(toasts(t0).map(toastText))}`);
  }
  if (want('S3')) {
    // the HELD case (r2 C stays): no window of S on this page, V lists it — the open goes to V, builds it, reveals it
    const H = hub(loadHandler(), DOC({ 'desk-x': [files('x-1', 0)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0), chat('win-v-s', S, 1)] }));
    const P = page(H, 'desk-x');
    const t0 = made.length;
    open(P); await tick(1500);
    leg(P.dm.activeDesktopId === 'desk-v' && J(reveals(P)) === J([['reveal', 'win-v-s', false]]) && P.app.wm.activeWindowId === 'win-v-s' && J(sWins(P)) === J(['win-v-s@desk-v']) && toasts(t0).length === 0, `§12 r7 S3: …and with NO window of S on this page the held entry is still the open's answer — the switch to V builds it and reveals it, silently (r2 C) — active ${P.dm.activeDesktopId}, reveals ${J(reveals(P))}, S windows ${J(sWins(P))}`);
  }
  if (want('S4')) {
    // A COPY IS NEVER A REVEAL TARGET — S's window on X still loading from a slow host past B-0cc8's 15 s in-flight window (a remote
    // attach: 15–120 s), so the attach check no longer answers; V's entry of S is a copy of it
    const H = hub(loadHandler(), DOC(recsS())), P = reload(H, { attachMs: 60000 });
    P.app.ws._attachInFlight.set(S, Date.now() - 16000); // sent 16 s ago
    const t0 = made.length;
    open(P); await tick(1500);
    leg(P.dm.activeDesktopId === 'desk-x' && P.dm._pendingSwitch == null && P.dm._revealAsk === null && !reveals(P).some((o) => o[1] === 'win-v-s') && toasts(t0).length === 0, `§12 r7 S4: …A COPY IS NEVER A REVEAL TARGET — S's window on X still loading past B-0cc8's 15 s (a slow host): the open never goes to V's copy and says nothing (d5f74914f: taken to V, «…its window did not appear»; past the 15 s the open attaches on X as master does) — active ${P.dm.activeDesktopId}, reveals ${J(reveals(P))}, S windows ${J(sWins(P))}, toasts ${J(toasts(t0).map(toastText))}`);
  }
  if (want('R4')) {
    // the minor: an opener that NEVER settles (its promise out for ever) — a sign of life only within the page's grace for that build
    const H = hub(loadHandler(), DOC(recs()));
    const P = page(H, 'desk-x', { slowAt: 0, build: () => new Promise(() => {}) });
    const t0 = made.length;
    open(P); await tick(1500);
    const before = toasts(t0).length, o = P.dm._openers?.get('win-v-s');
    if (o) o.at -= 20000; // its start moved back past BUILD_GRACE_MS
    await tick(400);
    const said = toasts(t0).map(toastText), ask = P.dm._revealAsk;
    let polls = 0; const own = P.dm._revealWhenBuilt; P.dm._revealWhenBuilt = function (...a) { polls++; return own.apply(this, a); };
    await tick(600);
    P.dm._revealGen = (P.dm._revealGen || 0) + 1; // whatever still polls retires (no timer outlives the leg)
    leg(before === 0 && !!o && said.length === 1 && gateOf(/Atlas notes/.test(said[0])) && gateOf(/did not appear/.test(said[0])) && ask === null && polls === 0 && toasts(t0).length === 1, `§12 r7 R4: AN OPENER STILL OUT IS A SIGN OF LIFE ONLY WITHIN THE GRACE — an opener whose promise never settles: nothing said while within BUILD_GRACE_MS, then said ONCE «…its window did not appear», _revealAsk clear, the poll stopped (d5f74914f: 'coming' for ever, 10 Hz, silent) — before ${before}, toasts ${J(said)}, ask ${J(ask)}, polls after ${polls}`);
  }
  return failed;
}
await section('§12 ROUND 7 — only the person\'s act drops the mark (Q′); an open resolves to the window this page has first, never a copy (S); an opener past the grace is said (R)', async () => {
  await r7Legs({ install: install0 });
});

/** §13 ROUND 8 (the r7 acceptance's roads) — the shapes that need the page's own clocks (the fast half is test-layout-dup-storm §R8):
 *  L4 the latest act wins AFTER the gate (and its control: a press made after the open drains — the brief's R1 (a)); BS «bysession»
 *  on the real timing (a copy is never restored, a restore never raises); BSR the same with a deferred reveal in flight. */
async function r8Legs({ DM = RealDM, LM = RealLM, install = null, quiet = false, legs = null } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  const want = (k) => !legs || legs.includes(k);
  if (!install) return failed;
  const G = ['x-h', 'win-x-s', 'x-slow'];
  const recG = () => ({ 'desk-x': [member(files('x-h', 0), G), member(chat('win-x-s', S, 1), G), member(files('x-slow', 2), G)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0)] });
  // a page over its own hub; `never` = windows whose build never comes, `slow` = windows that stand `ms` after their visit asked
  const page = (recs, active, { attachMs = 500, never = [], slow = {} } = {}) => {
    const H = hub(loadHandler(), DOC(recs)), P = pageOn(H, install, active, { DM, LM, attachMs });
    const orig = P.app.replayOpenSpec;
    P.app.replayOpenSpec = (spec, winId) => {
      if (never.includes(winId)) return null;
      const s = slow[winId];
      if (s) { setTimeout(() => { const w = P.mkWin(winId, s.desk, s.o(spec)); P.lm.onWindowCreated(w); }, s.ms); return null; }
      return orig(spec, winId);
    };
    P.H = H;
    return P;
  };
  const open = (P, sid = S) => { press('pointerdown'); if (sid === S) P.app.attachSession(S, 'Atlas notes', '/srv/u/atlas', { mode: 'chat', backend: 'claude', backendSessionId: CID }); else P.app.attachSession(sid, 'Tide log', '/srv/u/tide', { mode: 'chat', backend: 'claude', backendSessionId: 'b' + CID.slice(1) }); press('pointerup'); };
  const personSwitch = (P, d) => { press('pointerdown'); const p = P.dm.switchTo(d); press('pointerup'); return p; };
  const fronts = (P) => J([...(P.lm._fronts || new Map())]), MARK = J([['desk-x', 'win-x-s']]);
  const sWins = (P) => [...P.wins.values()].filter((w) => w._openSpec && w._openSpec.serverId === S).map((w) => w.id + '@' + w._desktopId + (w._attached ? '' : '(attaching)'));
  if (want('L4')) {
    // the person switches to X (S's window built there by the visit, in a group still forming), presses Y's tile 0.3 s later (queued
    // behind the 1 s gate), opens S 0.3 s after that — S's window stands on X, the desktop on show
    const P = page(recG(), 'desk-y', { never: ['x-slow'] }), t0 = made.length;
    await personSwitch(P, 'desk-x'); await tick(300);
    personSwitch(P, 'desk-y'); await tick(300);
    const queued = P.dm._pendingSwitch === 'desk-y';
    open(P);
    await tick(800); // the gate has ended: its drain found nothing
    const at = P.dm.activeDesktopId, pend = P.dm._pendingSwitch, f = fronts(P), foc = P.app.wm.activeWindowId;
    await tick(5);
    leg(gateOf(queued) && at === 'desk-x' && pend == null && f === MARK && foc === 'win-x-s' && toasts(t0).length === 0, `§13 r8 L4: THE LATEST ACT WINS, after the gate — the person presses Y inside the gate (queued), then opens S, whose window stands on X, on show: when the gate ends the person is still on X with S marked in front and focused, nothing said (8bde36a5c: the drain moved the person to Y, away from what they had just opened) — queued ${queued}, after the gate active ${at}, pending ${pend}, fronts ${f}, focus ${foc}`);
  }
  if (want('L4c')) {
    // control — the brief's R1 (a), in Road 4's order: the open FIRST, then the person presses Y inside the gate (that press is the later act)
    const P = page(recG(), 'desk-y', { never: ['x-slow'] }), t0 = made.length;
    await personSwitch(P, 'desk-x'); await tick(300);
    open(P); await tick(300);
    const marked = fronts(P) === MARK;
    personSwitch(P, 'desk-y');
    const queued = P.dm._pendingSwitch === 'desk-y';
    await tick(800);
    const at = P.dm.activeDesktopId, f = fronts(P);
    await tick(5);
    leg(gateOf(marked) && gateOf(queued) && at === 'desk-y' && f === '[]' && toasts(t0).length === 0, `§13 r8 L4 control (R1 a): …a press made AFTER the open is the later act — queued behind the gate, drained to Y, the mark dropped by that press (r7 u2 «latest wins»; 8bde36a5c the same) — marked ${marked}, queued ${queued}, after the drain active ${at}, fronts ${f}`);
  }
  // «bysession» (the r7 acceptance): V lists S with NO openSpec — built by its identity (lane layout-stopped-window's row)
  const bare = (id) => ({ winId: id, title: 'Atlas notes — /srv/u/atlas', type: 'chat', isMinimized: false, isMaximized: false, gridBounds: GB(1), zIndex: 101, serverSessionId: S, backend: 'claude', backendSessionId: CID, cwd: '/srv/u/atlas' });
  const watch = (P) => {
    P.lm._bootJson = async (u) => (u === '/api/active' ? { sessions: [{ id: S, name: 'Atlas notes', cwd: '/srv/u/atlas', backend: 'claude', backendSessionId: CID, mode: 'chat' }, { id: T, name: 'Tide log', cwd: '/srv/u/tide', backend: 'claude', backendSessionId: 'b' + CID.slice(1), mode: 'chat' }] } : { sessions: [] });
    const w = { switches: [], restores: [] }, t00 = Date.now(), sw = P.dm.switchTo, rs = P.lm.restoreState.bind(P.lm);
    P.dm.switchTo = function (d) { if (d !== this._activeId) w.switches.push([Date.now() - t00, this._activeId + '→' + d]); return sw.call(this, d); };
    P.lm.restoreState = (st) => { w.restores.push(...ids(st && st.windows)); return rs(st); };
    return w;
  };
  if (want('BS')) {
    // the person opens S on X — a slow host: its window attaches at +10 s; at +1 s the person presses V
    const P = page({ 'desk-x': [files('x-1', 0)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0), bare('win-v-s')] }, 'desk-x', { attachMs: 10000 }), t0 = made.length;
    const w = watch(P);
    open(P); await tick(1000);
    personSwitch(P, 'desk-v');
    const samples = [];
    for (let i = 0; i < 11; i++) { await tick(1000); samples.push(P.dm.activeDesktopId); }
    const sw = sWins(P), onHub = sessionIds(P.H.layouts());
    await tick(5);
    leg(J(w.switches.map((s) => s[1])) === J(['desk-x→desk-v']) && gateOf(samples.every((d) => d === 'desk-v')) && J(w.restores) === '[]' && sw.length === 1 && gateOf(/@desk-x$/.test(sw[0])) && onHub.length === 1 && toasts(t0).length === 0, `§13 r8 BS: A COPY IS NEVER RESTORED, A RESTORE NEVER RAISES («bysession») — S's window attaching on X for 10 s, V listing S with no openSpec, the person presses V at +1 s: ONE switch, V on show across 11 samples to +12 s, the copy never restored, S's window stands on X once attached — ONE window of S on the hub, nothing said (8bde36a5c: the copy restored, its attach sent the person back to X ~1 s later — [[1001,x→v],[1006,v→x],[2006,v→x]]) — switches ${J(w.switches)}, samples ${J(samples)}, restored ${J(w.restores)}, S windows ${J(sw)}, on the hub ${J(onHub)}, toasts ${J(toasts(t0).map(toastText))}`);
  }
  if (want('BSR')) {
    // …with a DEFERRED REVEAL in flight when the visit's restore would run: the person opens T, whose window waits in V's held record
    // (its group [v-h, win-v-t, v-slow]: win-v-t stands 2 s after the visit, v-slow 4 s); V lists S's copy too
    const HG = ['v-h', 'win-v-t', 'v-slow'];
    const P = page({ 'desk-x': [files('x-1', 0)], 'desk-y': [files('y-1', 0)], 'desk-v': [member(files('v-h', 0), HG), member(chat('win-v-t', T, 1), HG), member(files('v-slow', 2), HG), bare('win-v-s')] }, 'desk-x',
      { attachMs: 10000, slow: { 'win-v-t': { ms: 2000, desk: 'desk-v', o: (spec) => ({ type: 'chat', title: 'Tide log — /srv/u/tide', _openSpec: spec }) }, 'v-slow': { ms: 4000, desk: 'desk-v', o: (spec) => ({ type: 'viewer', _openSpec: spec }) } } }), t0 = made.length;
    const w = watch(P);
    open(P); await tick(1000);
    open(P, T); await tick(300);
    const inFlight = !!(P.dm._revealAsk && P.dm._revealAsk.id === 'win-v-t' && !P.wins.has('win-v-t'));
    const samples = [];
    for (let i = 0; i < 6; i++) { await tick(1000); samples.push(P.dm.activeDesktopId); }
    const c = P.wins.get('win-v-t')?._tabChain, front = c ? c.tabs[c.active] : null, foc = P.app.wm.activeWindowId, ask = P.dm._revealAsk;
    await tick(5);
    leg(gateOf(inFlight) && J(w.switches.map((s) => s[1])) === J(['desk-x→desk-v']) && gateOf(samples.every((d) => d === 'desk-v')) && J(w.restores) === '[]' && front === 'win-v-t' && foc === 'win-v-t' && ask === null && toasts(t0).length === 0, `§13 r8 BSR: …A REVEAL IN FLIGHT IS NEVER RETIRED IN SILENCE — the person opens T, whose window waits in V's record (it stands 2 s after the visit, its group 4 s): the visit restores nothing of S's copy, the reveal completes — T's tab in front of its group and focused, the person on V throughout, nothing said (8bde36a5c: the copy's restore noted an act nobody made — the reveal retired unsaid — and switched back to X) — in flight ${inFlight}, switches ${J(w.switches)}, samples ${J(samples)}, restored ${J(w.restores)}, front ${front}, focus ${foc}, toasts ${J(toasts(t0).map(toastText))}`);
  }
  if (want('BS9')) {
    // ROUND 9 (the r8 acceptance): V's row names S by its CONVERSATION ID alone — captureState's row while a resume's create was in
    // flight on another device (no serverSessionId, no recipe); S's window attaching on X (answered at +3 s), the person presses V
    // at +1 s. The page has not heard the server's live list yet: the census's own windows name S (the attach in flight carries
    // its conversation id) — the restore's ladder finds S there first
    const { serverSessionId: _drop, ...byConv } = bare('win-v-s');
    const P = page({ 'desk-x': [files('x-1', 0)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0), byConv] }, 'desk-x', { attachMs: 3000 }), t0 = made.length;
    const w = watch(P);
    open(P); await tick(1000);
    personSwitch(P, 'desk-v');
    const samples = [];
    for (let i = 0; i < 4; i++) { await tick(1000); samples.push(P.dm.activeDesktopId); }
    const sw = sWins(P), att = [...P.wins.values()].filter((x) => x._openSpec && x._openSpec.serverId === S).every((x) => x._attached), onHub = sessionIds(P.H.layouts());
    const carried = Object.entries(P.H.layouts().desktops).flatMap(([d, v]) => ((v.autoSave && v.autoSave.windows) || []).filter((x) => x && x.backendSessionId === CID && !x.serverSessionId && !x.openSpec).map((x) => d + ':' + x.winId));
    await tick(5);
    leg(J(w.switches.map((s) => s[1])) === J(['desk-x→desk-v']) && gateOf(samples.every((d) => d === 'desk-v')) && J(w.restores) === '[]' && sw.length === 1 && gateOf(/@desk-x$/.test(sw[0])) && gateOf(att) && onHub.length === 1 && J(carried) === J(['desk-v:win-v-s']) && toasts(t0).length === 0, `§13 r9 BS′: A COPY IS NAMED BY WHAT ITS RESTORE NAMES — V lists S by its conversation id alone, S's window attaching on X (answered at +3 s), the person presses V at +1 s: ONE switch, V on show across 4 samples to +5 s, the row never restored, S's window stands on X once attached — ONE window of S on the hub, V's row kept as its record holds it (a carried copy: never built while X shows S — r5 O), nothing said (65a28cd29: restored — the copy verdict read the server id alone) — switches ${J(w.switches)}, samples ${J(samples)}, restored ${J(w.restores)}, S windows ${J(sw)} attached ${att}, on the hub ${J(onHub)} + carried ${J(carried)}, toasts ${J(toasts(t0).map(toastText))}`);
  }
  if (want('GS')) {
    // ROUND 10 (the r9 acceptance): V's row names T's CONVERSATION beside S's server id (no recipe — §R9 (g): its restore attaches
    // T); S's window built on X, the page has the server's live list (S, T). The person acts on X — the debounce's save at +0.5 s,
    // normalizeDups its first step — and presses V at +2.6 s
    const tl = { id: T, name: 'Tide log', cwd: '/srv/u/tide', backend: 'claude', backendSessionId: 'b' + CID.slice(1), mode: 'chat' };
    const rowG = { ...bare('win-v-s'), title: 'Tide log — /srv/u/tide', cwd: '/srv/u/tide', backendSessionId: tl.backendSessionId };
    const P = page({ 'desk-x': [files('x-1', 0), chat('win-x-s', S, 1)], 'desk-y': [files('y-1', 0)], 'desk-v': [files('v-1', 0), rowG] }, 'desk-x'), t0 = made.length;
    const w = watch(P);
    P.app.sidebar._webuiSessions = [{ id: S, name: 'Atlas notes', cwd: '/srv/u/atlas', backend: 'claude', backendSessionId: CID, mode: 'chat' }, tl];
    let nd = 0; const nm = P.dm.normalizeDups.bind(P.dm); P.dm.normalizeDups = () => { nd++; return nm(); };
    P.act(); await tick(2600);
    const onHubV = ids(P.H.layouts().desktops['desk-v'].autoSave.windows), left = P.dm._departed.has('win-v-s');
    personSwitch(P, 'desk-v');
    const samples = [];
    for (let i = 0; i < 3; i++) { await tick(1000); samples.push(P.dm.activeDesktopId); }
    const tW = [...P.wins.values()].filter((x) => x._openSpec && x._openSpec.serverId === T).map((x) => x.id + '@' + x._desktopId), sw = sWins(P);
    await tick(5);
    leg(nd >= 1 && J(onHubV) === J(['v-1', 'win-v-s']) && !left && J(w.switches.map((s) => s[1])) === J(['desk-x→desk-v']) && gateOf(samples.every((d) => d === 'desk-v')) && J(w.restores) === J(['win-v-s']) && J(tW) === J(['win-v-s@desk-v']) && sw.length === 1 && gateOf(/^win-x-s@desk-x/.test(sw[0])) && toasts(t0).length === 0, `§13 r10 GS: ONE VERDICT, EVERYWHERE A COPY IS DECIDED — V's row names T's conversation beside S's server id (its restore attaches T), S built on X; the person acts on X, the save the debounce sends (normalizeDups ${nd}×) keeps the row — the hub's V record ${J(onHubV)}, departed ${left} — and the visit at +2.6 s builds T's window on V: ONE switch, V on show across 3 samples, restored ${J(w.restores)}, T windows ${J(tW)}, S windows ${J(sw)}, toasts ${toasts(t0).length} (9d11dd973: the save dropped it as S's 'dup', the visit built nothing)`);
  }
  return failed;
}
await section('§13 ROUND 8 — the latest act wins after the gate; «bysession»: a copy is never restored, a restore never raises, a reveal in flight completes', async () => {
  await r8Legs({ install: install0 });
});

await section('§6 MUTANTS — each fix removed turns its own legs RED', async () => {
  const M = mutantCopies('ldupl', REPO);
  const DSRC = read('src/lib/desktop-manager.js'), LSRC = read('src/lib/session-lifecycle.js');
  // B's rearm restored (the unconditional rearm after a refusal)
  {
    const find = '    if (!same) lm.rearmSave?.();';
    ok(verdictOf(DSRC.includes(find)), 'mutant B-rearm-restored: the patched line exists in desktop-manager.js');
    const DMx = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(editAnchor(DSRC, find, '    lm.rearmSave?.();', "src/lib/desktop-manager.js"), '    if (this.holdsBack(desktopId, state)) return;', '', "src/lib/desktop-manager.js"), 'b-rearm-restored', { esm: true })).href)).DesktopManager;
    const LSRC0 = read('src/lib/layout.js');
    const brk1 = "    if (desktopId && dm?.holdsBack?.(desktopId, state)) { this.noteLayoutSent(sentDesks, sentAt); return; }", brk2 = '      if (dm.holdsBack?.(d, st)) continue;';
    ok(gateOf(LSRC0.includes(brk1)) && verdictOf(LSRC0.includes(brk2)), 'mutant B-rearm-restored: the breaker\'s two lines exist in layout.js');
    const LMx = (await import(pathToFileURL(M.write('src/lib/layout.js', editAnchor(editAnchor(LSRC0, brk1, '', "src/lib/layout.js"), brk2, '      if (false) continue;', "src/lib/layout.js"), 'b-no-breaker', { esm: true })).href)).LayoutManager;
    const f = await breakerLegs({ WSH: loadHandler({ shrinkVerdict: noDupRule }), DM: DMx, LM: LMx, quiet: true, legs: ['B2'] });
    ok(verdictOf(f.some((n) => /THE BREAKER: a refused record the page cannot change is NEVER re-sent unchanged/.test(n))), `mutant B-rearm-restored (the rearm after a refusal, no breaker): the refused record goes out again every ~500 ms — RED (${f.length})`);
    const findK = "    if (msg.reason === 'shrink-without-close') for (const id of msg.unexplained || []) this._keep(d, id);";
    ok(gateOf(DSRC.includes(findK)) && verdictOf(DSRC.includes('    if (this.holdsBack(desktopId, state)) return;')), 'mutant B-nothing-kept: the patched lines exist in desktop-manager.js');
    const DMk = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(editAnchor(editAnchor(DSRC, findK, '', "src/lib/desktop-manager.js"), find, '    lm.rearmSave?.();', "src/lib/desktop-manager.js"), '    if (this.holdsBack(desktopId, state)) return;', '', "src/lib/desktop-manager.js"), 'b-nothing-kept', { esm: true })).href)).DesktopManager;
    const g = await breakerLegs({ WSH: loadHandler({ shrinkVerdict: noDupRule, refusalStorm: () => ({ answer: true, ended: null }) }), DM: DMk, LM: LMx, quiet: true, legs: ['B1'] });
    ok(verdictOf(g.some((n) => /at most ONE refusal per record change/.test(n))), `mutant B-nothing-kept (2.369.374's reconcile — nothing kept, the rearm restored, no breaker; the server's guard off): the 2 Hz storm — RED (${g.length})`);
  }
  // E's door removed (attachSession builds a second window)
  {
    const find = "    if (!(syncId || machine) && this.desktopManager?.revealHeldSession?.(serverId)) return null;\n";
    ok(verdictOf(LSRC.includes(find)), 'mutant E-no-door: the patched line exists in session-lifecycle.js');
    const f = await censusLegs(await loadLifecycle(LSRC.replace(find, '')), { quiet: true });
    ok(verdictOf(f.some((n) => /THE WRITER: a person opening S/.test(n))), `mutant E-no-door (2.369.374's attachSession): two pages make the TRIPLE — RED (${f.length})`);
  }

  // r2: A the hub's `showing` dropped; the kept row removed (probe d); holdsBack off (probe h); B the chain shrink removed; C the reveal removed
  {
    const fA = await r2Legs({ WSH: loadHandler({ shrinkVerdict: (a) => realDR.shrinkVerdict({ ...a, showing: () => false }) }), quiet: true, legs: ['A'] });
    ok(verdictOf(fA.some((n) => /the HUB refuses A's dedup of V's copy/.test(n))), `mutant r2-A-no-showing (b3a058eb2's verdict): the hub lets page A's dedup of the window page B shows go — RED (${fA.length})`);
    const findK = "    if (msg.reason === 'shrink-without-close') for (const id of msg.unexplained || []) this._keep(d, id);";
    ok(verdictOf(DSRC.includes(findK)), 'mutant r2-nothing-kept: the patched line exists in desktop-manager.js');
    const DMk = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findK, '', "src/lib/desktop-manager.js"), 'r2-nothing-kept', { esm: true })).href)).DesktopManager;
    const fK = await r2Legs({ DM: DMk, quiet: true, legs: ['A'] });
    ok(verdictOf(fK.some((n) => /the refused copy is KEPT on A/.test(n))), `mutant r2-nothing-kept (_keep gone — claim 1's M3): the person's close of v-1 is lost — RED (${fK.length})`);
    const findH = '    return !!(r && r.json != null && r.json === this._writeJson(desktopId, state));';
    ok(verdictOf(DSRC.includes(findH)), 'mutant r2-no-holdsBack: the patched line exists in desktop-manager.js');
    const DMh = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findH, '    return false;', "src/lib/desktop-manager.js"), 'r2-no-holdsBack', { esm: true })).href)).DesktopManager;
    const fH = await r2Legs({ DM: DMh, quiet: true, legs: ['H'] });
    ok(verdictOf(fH.some((n) => /THE BREAKER on a desktop NOT on show/.test(n))), `mutant r2-no-holdsBack (claim 1's M4): the refused record of V is re-sent on every act on X — RED (${fH.length})`);
    const findB = "      this._setRecord(x.desk, mergeDesktopRecord({ record: this._savedStates.get(x.desk), remove: [x.id], add: chainWithout(this._savedStates.get(x.desk), x.id) }));\n      this._ask(x.desk, x.id); // …and the page's own group waits for the hub's verdict (r3 G: a refusal leaves every group as it was)\n";
    ok(verdictOf(DSRC.includes(findB)), 'mutant r2-chain-kept: the patched lines exist in desktop-manager.js');
    const DMb = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findB, "      this._setRecord(x.desk, mergeDesktopRecord({ record: this._savedStates.get(x.desk), remove: [x.id] }));\n", "src/lib/desktop-manager.js"), 'r2-chain-kept', { esm: true })).href)).DesktopManager;
    const fB = await r2Legs({ DM: DMb, quiet: true, legs: ['B'] });
    ok(gateOf(fB.some((n) => /LEAVES ITS TAB GROUP TOO/.test(n))) && verdictOf(fB.some((n) => /RE-FORMS without it/.test(n))), `mutant r2-chain-kept (b3a058eb2's normalizeDups): the host keeps naming the copy, the group never re-forms — RED (${fB.length})`);
    const findC = '    Promise.resolve(this.switchTo(desk)).then(() => this._revealWhenBuilt(id, desk, gen))';
    ok(verdictOf(DSRC.includes(findC)), 'mutant r2-no-reveal: the patched line exists in desktop-manager.js');
    const DMc = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findC, '    Promise.resolve(this.switchTo(desk)).then(() => null)', "src/lib/desktop-manager.js"), 'r2-no-reveal', { esm: true })).href)).DesktopManager;
    const installC = await loadLifecycle();
    const fC = await r2Legs({ DM: DMc, install: installC, quiet: true, legs: ['C'] }).catch((e) => [String(e)]);
    ok(fC.length >= 1, `mutant r2-no-reveal (b3a058eb2's door): the open lands on the host's tab — RED (${fC.length})`);
  }
  // r3: F the page's keep removed; F the trace never written (the hub's memory); G the partial restore (ab1226ff2's
  // normalizeDups: the group shrunk ahead of the verdict) — with the hub's chain gate, and without it; H the token removed; H the
  // give-up reveals
  {
    const findF = "    if (!dupsLeft.some((e) => e && String(e.id) === String(win.id))) return false;";
    ok(verdictOf(DSRC.includes(findF)), 'mutant r3-F-no-keep: the patched line exists in desktop-manager.js');
    const DMf = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findF, '    return false;', "src/lib/desktop-manager.js"), 'r3-f-no-keep', { esm: true })).href)).DesktopManager;
    const fK = await r3Legs({ DM: DMf, quiet: true, legs: ['F1', 'F2', 'F3'] });
    ok(gateOf(fK.some((n) => /WHO IS LOOKING OUTLIVES THE SOCKET/.test(n))) && gateOf(fK.some((n) => /F2 \(V hidden on B \(B moved on to Y\)\): …B wakes/.test(n))) && verdictOf(fK.some((n) => /F3: …B is back on the new process/.test(n))), `mutant r3-F-no-keep (ab1226ff2's page: it closes what the record dropped): B closes the window it shows — on show, hidden, after a restart — RED (${fK.length})`);
    const fT = await r3Legs({ over: { noteDupsLeft: () => [] }, quiet: true, legs: ['F1', 'F4'] });
    ok(gateOf(fT.some((n) => /TRACING it beside V's record/.test(n))) && gateOf(fT.some((n) => /WHO IS LOOKING OUTLIVES THE SOCKET/.test(n))) && verdictOf(fT.some((n) => /the NEW process reads the trace from data/.test(n))), `mutant r3-F-no-trace (the hub keeps no memory of the dedup): B's re-read closes the window — after a restart too — RED (${fT.length})`);
    const findG = "      this._ask(x.desk, x.id); // …and the page's own group waits for the hub's verdict (r3 G: a refusal leaves every group as it was)\n";
    ok(verdictOf(DSRC.includes(findG)), 'mutant r3-G-partial-restore: the patched line exists in desktop-manager.js');
    // r4: the kept copy RIDES its group in what the page writes (rideKept) — the partial restore's re-send agrees with the kept row by
    // construction, so the mutant takes the ride out too (alone it is harmless now: the page's group forms without the copy either way)
    const findRide = '    const rode = ghosts.length ? rideKept(held, built, ghosts) : null;';
    ok(verdictOf(DSRC.includes(findRide)), 'mutant r3-G-partial-restore: the ride\'s line exists in desktop-manager.js');
    const DMg = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(editAnchor(DSRC, findG, '      this.app.layoutManager?.dropUnbuiltMembers?.([x.id]);\n', "src/lib/desktop-manager.js"), findRide, '    const rode = null;', "src/lib/desktop-manager.js"), 'r3-g-partial', { esm: true })).href)).DesktopManager;
    const fG = await r3Legs({ DM: DMg, quiet: true, legs: ['G'] });
    ok(gateOf(fG.some((n) => /nothing A sends after it is a record whose rows disagree/.test(n))) && verdictOf(fG.some((n) => /A's own record of V reads every group as the hub's/.test(n))), `mutant r3-G-partial-restore (ab1226ff2: the group shrunk ahead of the verdict, only the copy's row restored — and since r4 without the ride): A re-sends rows that disagree — the hub's gate refuses them — RED (${fG.length})`);
    const fG2 = await r3Legs({ DM: DMg, over: { chainsAgree: () => ({ ok: true, rows: [] }) }, quiet: true, legs: ['G'] });
    ok(gateOf(fG2.some((n) => /JSON-equal to the record before the proposal/.test(n))) && verdictOf(fG2.some((n) => /B's group, on show, is untouched/.test(n))), `mutant r3-G-partial-restore + no chain gate (ab1226ff2 whole): the inconsistent re-send is written and B ungroups — RED (${fG2.length})`);
    const findH = "    if ((this._revealGen || 0) !== gen) return; // the person moved on: the reveal retires";
    ok(verdictOf(DSRC.includes(findH)), 'mutant r3-H-no-token: the patched line exists in desktop-manager.js');
    const DMh = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findH, '', "src/lib/desktop-manager.js"), 'r3-h-no-token', { esm: true })).href)).DesktopManager;
    const fH = await r3Legs({ DM: DMh, install: install0, quiet: true, legs: ['H1', 'H4'] });
    ok(verdictOf(fH.some((n) => /a key the person pressed after the open retires it/.test(n))), `mutant r3-H-no-token: a key press retires nothing — RED (${fH.length}; H1's switch away is held twice since r4: the reveal also waits for ITS desktop on show)`);
    // (r3-H-never-gives-up retired in r6: a reveal that waits while its window is still coming is LAW R — §6's r6 R mutants)
  }
  // r4: I the group waits for the kept copy (36bd0c866's forget-without-rebuild) / no repair of a 'chain-disagrees'; J the chain sync
  // rebuilds from the shrunk chain (on show) / the hidden road appends the kept row; K a keep on a close (the trace ignores the
  // person's act); L retire on the first call; M the newest 50
  {
    const LSRC4 = read('src/lib/layout.js');
    const findI = "    const v = restoreVerdict(entry.tc, (id) => wm.windows.has(id), ghosts.length ? [...entry.gone, ...ghosts] : entry.gone);";
    ok(verdictOf(LSRC4.includes(findI)), 'mutant r4-I-wait-for-kept: the patched line exists in layout.js');
    const LMi = (await import(pathToFileURL(M.write('src/lib/layout.js', editAnchor(LSRC4, findI, "    const v = restoreVerdict(entry.tc, (id) => wm.windows.has(id), entry.gone);", "src/lib/layout.js"), 'r4-i-wait', { esm: true })).href)).LayoutManager;
    const fI = await r4Legs({ LM: LMi, quiet: true, legs: ['I'] }), fI5 = await r5Legs({ LM: LMi, quiet: true, legs: ['O3a'] });
    ok(gateOf(fI.some((n) => /an injected disagreement is REPAIRED on the page/.test(n))) && verdictOf(fI5.some((n) => /r5 O3 \(merge at 0 ms\)/.test(n))), `mutant r4-I-wait-for-kept (36bd0c866: the group waits for a copy the page never builds — since r5 the relayed record's groups are read without the ghost too, so the first visit and the repair carry it): the group pending on the copy at the first visit (q3) and after the repair — RED (${fI.length + fI5.length}: ${[...fI, ...fI5].map((n) => n.slice(0, 30)).join(' | ')})`);
    const findR = "    if (!lm?.takeChains) return false;";
    ok(verdictOf(DSRC.includes(findR)), 'mutant r4-I-no-repair: the patched line exists in desktop-manager.js');
    const DMr = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findR, '    return false;', "src/lib/desktop-manager.js"), 'r4-i-no-repair', { esm: true })).href)).DesktopManager;
    const fR = await r4Legs({ DM: DMr, quiet: true, legs: ['I'] });
    ok(gateOf(fR.some((n) => /an injected disagreement is REPAIRED on the page/.test(n))) && verdictOf(fR.some((n) => /the page's next write is ACKED/.test(n))), `mutant r4-I-no-repair (36bd0c866: onSyncRefused has no repair for 'chain-disagrees'): the desktop stays unwritable from A — RED (${fR.length})`);
    const findJ = "        if (keptIds.length) state = this.app.desktopManager?.keptRecord?.(activeDesk, state, keptIds) || state;";
    ok(verdictOf(LSRC4.includes(findJ)), 'mutant r4-J-shrunk-chain: the patched line exists in layout.js');
    const LMj = (await import(pathToFileURL(M.write('src/lib/layout.js', editAnchor(LSRC4, findJ, '', "src/lib/layout.js"), 'r4-j-shrunk', { esm: true })).href)).LayoutManager;
    const fJ = await r4Legs({ LM: LMj, quiet: true, legs: ['J1'] });
    ok(gateOf(fJ.some((n) => /J1 \(V on show on B\): A KEPT WINDOW KEEPS ITS GROUP/.test(n))) && verdictOf(fJ.some((n) => /J1 \(V on show on B\): …and the re-send writes the record BEFORE the dedup/.test(n))), `mutant r4-J-shrunk-chain (36bd0c866's apply: the chain sync rebuilds from the record's shrunk chain): the kept window is torn out of its group and re-sent alone — RED (${fJ.length})`);
    const findJ2 = "    state = this.keptRecord(desktopId, state, this._takeKept(desktopId));\n    if (gone.length) {";
    ok(verdictOf(DSRC.includes(findJ2)), 'mutant r4-J-hidden-appends: the patched line exists in desktop-manager.js');
    const DMj = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findJ2, '    this._takeKept(desktopId);\n    if (gone.length) {', "src/lib/desktop-manager.js"), 'r4-j-hidden', { esm: true })).href)).DesktopManager;
    const fJ2 = await r4Legs({ DM: DMj, quiet: true, legs: ['J2'] });
    ok(verdictOf(fJ2.some((n) => /J2 \(V hidden on B\): …and the re-send writes the record BEFORE the dedup/.test(n))), `mutant r4-J-hidden-appends (36bd0c866's hidden road: the kept row appended last): the re-send is not the record before the dedup — RED (${fJ2.length})`);
    const ND = require(MODEL).noteDupsLeft;
    const fK = await r4Legs({ over: { noteDupsLeft: (t, o = {}) => ND(t, { ...o, gone: [] }) }, quiet: true, legs: ['K'] });
    ok(verdictOf(fK.some((n) => /A PERSON'S CLOSE IS NEVER UNDONE BY A KEEP/.test(n))), `mutant r4-K-keep-on-close (the trace blind to a person's act — 36bd0c866's): B keeps the window C's person closed and re-lists it — RED (${fK.length})`);
    const findL = "    if (this._activeId !== desk && !coming) return this._revealFailed(id, null);"; // (r6 R: that end is said)
    ok(verdictOf(DSRC.includes(findL)), 'mutant r4-L-retire-first-call: the patched line exists in desktop-manager.js');
    const DMl = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC, findL, '    if (this._activeId !== desk) return;', "src/lib/desktop-manager.js"), 'r4-l-first-call', { esm: true })).href)).DesktopManager;
    const fL = await r4Legs({ DM: DMl, install: install0, quiet: true, legs: ['L'] });
    ok(verdictOf(fL.some((n) => /L \(gap 300 ms\): A REVEAL WAITS FOR THE SWITCH IT ASKED FOR/.test(n))), `mutant r4-L-retire-first-call (36bd0c866: the reveal retires while its own switch is queued): the host's tab at gap 300 — RED (${fL.length})`);
    const fM = await r4Legs({ over: { noteDupsLeft: (t, o = {}) => ND(t, o).slice(-50) }, quiet: true, legs: ['M'] });
    ok(verdictOf(fM.some((n) => /THE TRACE IS NEVER CUT BY COUNT/.test(n))), `mutant r4-M-fifo-50 (36bd0c866's DUP_TRACE_CAP): B closes the ten oldest copies it shows — RED (${fM.length})`);
  }
  // r5: O the copy a build attempt until a save (4ad07d751's ghostsOf), O the reveal waiting for a group (4ad07d751's revealWhenFormed),
  // O a re-listed copy asked for again, P the repair discarding the act made since, P the hub's groups taken over a group the page
  // shows whole, N the live-session set alone (4ad07d751's `alive`)
  {
    const DSRC5 = read('src/lib/desktop-manager.js'), LSRC5 = read('src/lib/session-lifecycle.js'), WSRC5 = read('src/ws-handler.js');
    // B-0d3e (card-door-in-chat, r5285): a call whose patched line stands more than once SAYS its count — a row beside it names a lost or
    // a third copy (the join mode alone passes while one copy stands); every copy is still patched
    const dm5 = (find, repl, tag, count = null) => { ok(verdictOf(DSRC5.includes(find)), `mutant ${tag}: the patched line exists in desktop-manager.js`); if (count !== null) ok(DSRC5.split(find).length - 1 === count, `mutant ${tag}: its patched line stands ${count} times in desktop-manager.js, every copy patched (a lost or a third copy is named here)`); return import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC5, find, repl, "src/lib/desktop-manager.js", 'join'), tag, { esm: true })).href).then((m) => m.DesktopManager); };
    const DMo = await dm5('    if (!census.shows.size) return out;', '    return out;', 'r5-o-attempt'); // copiesOf answers nothing (r9: its one census)
    const fO = await r5Legs({ DM: DMo, install: install0, quiet: true, legs: ['O1', 'O3a', 'O5'] });
    ok(gateOf(fO.some((n) => /r5 O1: A COPY THIS PAGE CANNOT BUILD IS A GHOST/.test(n))) && gateOf(fO.some((n) => /r5 O3 \(merge at 0 ms\)/.test(n))) && verdictOf(fO.some((n) => /r5 O5: AN OPEN OF A WINDOW THAT STANDS/.test(n))), `mutant r5-O-build-attempt-until-save (4ad07d751's ghostsOf: only _kept / _carried): A's group taken apart by B's re-send (q1), the merge refused (q3), v-t's group still pending at the open (qR2) — RED (${fO.length}: ${fO.map((n) => n.slice(0, 22)).join(' | ')})`);
    const kif = "  keepInFront(id) {\n    const w = this.app.wm.windows.get(String(id));\n    if (!w || w._onStage) return;\n    this._noteAct();\n    const desk = w._desktopId || this._activeId;\n    this.app.layoutManager?.showWhenFormed?.(String(id), desk);\n    // THE LATEST ACT WINS (r8 — the r7 acceptance: the person pressed another desktop's tile inside the 1 s gate, then opened a\n    // conversation whose window stands on the desktop on show; the open made no switch, the queued one stayed armed and its drain\n    // took the person away from what they had just opened): an open that lands on the desktop on show consumes a switch queued\n    // before it, as switchTo(active) does; a press made after the open queues its own and wins (r7 u2)\n    if (desk === this._activeId) this._pendingSwitch = null;\n    this._revealing = { gen: this._revealGen || 0, desk }; // the caller's revealWindow switches to THIS desktop next: the reveal's own switch (r7 Q′, r8)\n  }";
    const r4k = "  keepInFront(id) {\n    const w = this.app.wm.windows.get(String(id));\n    if (!w || w._onStage || !this.app.layoutManager?.pendingChainOf?.(String(id))) return false;\n    const desk = w._desktopId || this._activeId;\n    if (desk !== this._activeId) return false;\n    this._noteAct();\n    const gen = this._revealGen || 0;\n    this._revealAsk = { id: String(id), desk, gen };\n    this._revealWhenBuilt(String(id), desk, gen);\n    return true;\n  }";
    const wl = '    if (this._activeId !== desk || !wm.windows.has(id)) {', wb = "      const b = this._activeId !== desk ? { s: 'coming' } : this._buildState(id, desk);";
    ok(gateOf(DSRC5.includes(kif)) && gateOf(DSRC5.includes(wl)) && verdictOf(DSRC5.includes(wb)), 'mutant r5-O-reveal-waits-for-group: the patched lines exist in desktop-manager.js');
    const DMw = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(editAnchor(editAnchor(DSRC5, kif, r4k, "src/lib/desktop-manager.js"), wl, '    if (this._activeId !== desk || !wm.windows.has(id) || !!this.app.layoutManager?.pendingChainOf?.(id)) {', "src/lib/desktop-manager.js"), wb, "      const b = this._activeId !== desk || wm.windows.has(id) ? { s: 'coming' } : this._buildState(id, desk);", "src/lib/desktop-manager.js"), 'r5-o-waits', { esm: true })).href)).DesktopManager;
    const lf = '        if (!replay) this.desktopManager?.keepInFront?.(winId);';
    ok(verdictOf(LSRC5.includes(lf)), 'mutant r5-O-reveal-waits-for-group: the patched line exists in session-lifecycle.js');
    const installW = await loadLifecycle(editAnchor(LSRC5, lf, '        if (!replay && this.desktopManager?.keepInFront?.(winId)) return true;', "src/lib/session-lifecycle.js"));
    const fW5 = await r5Legs({ DM: DMw, install: installW, quiet: true, legs: ['O6'] });
    ok(verdictOf(fW5.some((n) => /r5 O6: …a reveal never waits for a group/.test(n))), `mutant r5-O-reveal-waits-for-group (4ad07d751's revealWhenFormed for a window that stands): the open of win-v-s reveals nothing while its group waits 8 s for a member (qR) — RED (${fW5.length})`);
    const DMa = await dm5('    this._relisted(desktopId, state);\n', '', 'r5-o-ask-again', 2);
    const fA5 = await r5Legs({ DM: DMa, quiet: true, legs: ['O1'] });
    ok(verdictOf(fA5.some((n) => /r5 O1: …A's next act lands at once — acked, NO refusal/.test(n))), `mutant r5-O-ask-again (a copy the hub let go asked for again at the next save): A's next act is refused 'shrink-without-close' first — RED (${fA5.length})`);
    const DMp = await dm5('    lm.takeChains(d, rec, take, { keep });', '    lm.takeChains(d, rec, [...touch]);', 'r5-p-discard');
    const fP = await r5Legs({ DM: DMp, quiet: true, legs: ['P1'] });
    ok(verdictOf(fP.some((n) => /r5 P1: AN ACT MADE AFTER THE REFUSED WRITE LEFT SURVIVES THE REPAIR/.test(n))), `mutant r5-P-repair-discards-the-act (4ad07d751's repair: every touched group taken): the person's merge made after the refused write is undone — RED (${fP.length})`);
    const DMt = await dm5('    if ([...touch].every(holds)) {', '    if (false) {', 'r5-p-take');
    const fT5 = await r5Legs({ DM: DMt, quiet: true, legs: ['P2'] });
    ok(verdictOf(fT5.some((n) => /r5 P2: …a 'chain-disagrees' refusal of a write whose groups the page shows hold together/.test(n))), `mutant r5-P-take-over-the-act (4ad07d751's: any disagreement with no member building takes the hub's groups): the person's merge undone and said — RED (${fT5.length})`);
    const fn = 'gone, alive: (sid) => !endedConvs.has(sid) });';
    ok(verdictOf(WSRC5.includes(fn)), 'mutant r5-N-live-set: the patched line exists in ws-handler.js');
    const Wn = M.load('src/ws-handler.js', editAnchor(WSRC5, fn, 'gone, alive: (sid) => activeSessions.has(sid) });', "src/ws-handler.js"), 'r5-n-live');
    const fN = await r5Legs({ WSH: Wn, quiet: true, legs: ['N1', 'N2'] });
    ok(gateOf(fN.some((n) => /r5 N1: ALIVE FOR THE TRACE/.test(n))) && verdictOf(fN.some((n) => /r5 N2: ALIVE FOR THE TRACE/.test(n))), `mutant r5-N-live-set (4ad07d751's \`activeSessions.has\` alone): a STOPPED conversation's copy leaves the trace and B closes the window it shows — RED (${fN.length})`);
  }
  // r6: Q the front mark on the pending entry only (a3fb7b40e's `e.shown`); R the reveal that gives up while its window is still
  // coming (a bound that says so), R the silent 50 × 100 ms cap (a3fb7b40e's)
  {
    const DSRC6 = read('src/lib/desktop-manager.js'), LSRC6 = read('src/lib/layout.js');
    const sw = "    const hit = (this._pendingChains || []).some((e) => e.tc.tabs.includes(sid));\n    if (hit) (this._fronts || (this._fronts = new Map())).set(d, sid);\n    return hit;";
    const rf = '    const fd = entry.desk || dm?.activeDesktopId || null, front = this._fronts?.get(fd);', rc = '    if (front && tc.tabs.includes(front)) this._fronts.delete(fd); // consumed: the group that names it formed with it in front\n';
    ok(gateOf(LSRC6.includes(sw)) && gateOf(LSRC6.includes(rf)) && verdictOf(LSRC6.includes(rc)), 'mutant r6-Q-mark-on-the-entry: the patched lines exist in layout.js');
    const LMq = (await import(pathToFileURL(M.write('src/lib/layout.js', editAnchor(editAnchor(editAnchor(LSRC6, sw, "    let hit = false;\n    for (const e of this._pendingChains || []) if (e.tc.tabs.includes(sid)) { e.shown = sid; hit = true; }\n    return hit;", "src/lib/layout.js"), rf, '    const front = entry.shown;', "src/lib/layout.js"), rc, '', "src/lib/layout.js"), 'r6-q-entry', { esm: true })).href)).LayoutManager;
    const fQ = await r6Legs({ LM: LMq, install: install0, quiet: true, legs: ['Q1', 'Q2', 'Q3', 'Q4'] });
    ok(verdictOf(['Q1', 'Q2', 'Q3', 'Q4'].every((k) => fQ.some((n) => n.startsWith(`§11 r6 ${k}:`)))), `mutant r6-Q-mark-on-the-entry (a3fb7b40e: the person's front tab kept as \`shown\` on the pending entry — a relay of V re-queues the group without it): v-h in front on all four roads — RED (${fQ.length}: ${fQ.map((n) => n.slice(0, 13)).join(' | ')})`);
    const sig = '  _revealWhenBuilt(id, desk, gen) {', cw = "      if (b.s === 'coming') { setTimeout(() => this._revealWhenBuilt(id, desk, gen), 100); return; }";
    const rr = '      return this._revealFailed(id, b.why || null);', rn = '    if (this._activeId !== desk && !coming) return this._revealFailed(id, null);';
    ok(gateOf(DSRC6.includes(sig)) && gateOf(DSRC6.includes(cw)) && gateOf(DSRC6.includes(rr)) && verdictOf(DSRC6.includes(rn)), 'mutant r6-R: the patched lines exist in desktop-manager.js');
    // the bound is 5 s of wall clock from the reveal's first call (a3fb7b40e counted 50 × 100 ms tries — under load the timers stretch
    // past the 6.5 s the H2 window takes, and a tries-count mutant reveals it after all: no verdict)
    const capped = editAnchor(editAnchor(DSRC6, sig, '  _revealWhenBuilt(id, desk, gen, t0 = Date.now()) {', "src/lib/desktop-manager.js"), cw, "      if (b.s === 'coming' && Date.now() - t0 < 5000) { setTimeout(() => this._revealWhenBuilt(id, desk, gen, t0), 100); return; }", "src/lib/desktop-manager.js");
    const DMg = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', capped, 'r6-r-gives-up', { esm: true })).href)).DesktopManager;
    const fG6 = await r3Legs({ DM: DMg, install: install0, quiet: true, legs: ['H2'] });
    ok(verdictOf(fG6.some((n) => /r3 H2 \(r6 R\): …A REVEAL IS NEVER GIVEN UP WHILE THE WINDOW IS STILL COMING/.test(n))), `mutant r6-R-gives-up-while-coming (a 5 s bound that even says so): the window standing at 6.5 s is not revealed — RED (${fG6.length})`);
    const DMs = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(editAnchor(editAnchor(capped, rr, '      return;', "src/lib/desktop-manager.js"), rn, '    if (this._activeId !== desk && !coming) return;', "src/lib/desktop-manager.js"), "      const b = this._activeId !== desk ? { s: 'coming' } : this._buildState(id, desk);", "      const b = { s: 'coming' };", "src/lib/desktop-manager.js"), 'r6-r-silent', { esm: true })).href)).DesktopManager;
    const fS6 = [...await r3Legs({ DM: DMs, install: install0, quiet: true, legs: ['H2'] }), ...await r6Legs({ DM: DMs, install: install0, quiet: true, legs: ['R2', 'R3'] })];
    ok(gateOf(fS6.some((n) => /r3 H2 \(r6 R\)/.test(n))) && gateOf(fS6.some((n) => n.startsWith('§11 r6 R2:'))) && verdictOf(fS6.some((n) => n.startsWith('§11 r6 R3:'))), `mutant r6-R-silent-cap (a3fb7b40e's ~5 s cap, nothing said): H2 unrevealed, the open's failure unsaid, the build with no sign of life unsaid, _revealAsk left set — RED (${fS6.length})`);
  }
  // r7: Q′ the reveal's own switch taken for the person's act (d5f74914f's switchTo: every switch but a deferred reveal's drops the
  // mark); S the open's order (revealHeldSession before the attaching check) and the copies rule; R an opener 'coming' with no grace
  {
    const DSRC7 = read('src/lib/desktop-manager.js'), LSRC7 = read('src/lib/session-lifecycle.js');
    const sq = '    if (!this._revealsSwitch(desktopId)) this._noteAct();';
    ok(verdictOf(DSRC7.includes(sq)), 'mutant r7-Q-switch-drops: the patched line exists in desktop-manager.js');
    const DMq = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC7, sq, '    if (!(this._revealAsk && this._revealAsk.desk === desktopId)) this._noteAct();', "src/lib/desktop-manager.js"), 'r7-q-drops', { esm: true })).href)).DesktopManager;
    const fQ7 = await r7Legs({ DM: DMq, install: install0, quiet: true, legs: ['Q6', 'Q7'] });
    ok(gateOf(fQ7.some((n) => n.startsWith('§12 r7 Q6:'))) && verdictOf(fQ7.some((n) => n.startsWith('§12 r7 Q7:'))), `mutant r7-Q-switch-drops (d5f74914f's switchTo — r6's _noteAct, dropFront(null), on every switch but a deferred reveal's): the reveal's own switch drops the mark, at once and behind the gate — RED (${fQ7.length}: ${fQ7.map((n) => n.slice(0, 13)).join(' | ')})`);
    const fa = "    if (this._focusPendingAttach(serverId, { replay: !!(syncId || machine) })) return null; // B-0cc8: the attach in flight IS the answer — no second frame\n";
    const rh = "    if (!(syncId || machine) && this.desktopManager?.revealHeldSession?.(serverId)) return null;\n";
    const cp = '      if (!e || this.copiesOf(desk).includes(String(e.winId || e.id))) continue;';
    ok(gateOf(LSRC7.includes(fa + '    // ONE CONVERSATION')) && gateOf(LSRC7.includes(rh)) && verdictOf(DSRC7.includes(cp)), 'mutant r7-S: the patched lines exist in session-lifecycle.js and desktop-manager.js');
    const heldFirst = LSRC7.replace(fa, '').replace(rh, rh + fa);
    const DMc = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC7, cp, '      if (!e) continue;', "src/lib/desktop-manager.js"), 'r7-s-copies', { esm: true })).href)).DesktopManager;
    const fB7 = await r7Legs({ DM: DMc, install: await loadLifecycle(heldFirst), quiet: true, legs: ['S1', 'S2', 'S3', 'S4'] });
    ok(gateOf(['S1', 'S2', 'S4'].every((k) => fB7.some((n) => n.startsWith(`§12 r7 ${k}:`)))) && !fB7.some((n) => n.startsWith('§12 r7 S3:')), `mutant r7-S-held-first (d5f74914f's open: revealHeldSession before the attaching check, no copies rule): taken to a copy's desktop and told its window did not appear — RED (${fB7.length}: ${fB7.map((n) => n.slice(0, 13)).join(' | ')}); S3, the held case, green`);
    const fC7 = await r7Legs({ DM: DMc, install: install0, quiet: true, legs: ['S1', 'S2', 'S4'] });
    ok(verdictOf(fC7.some((n) => n.startsWith('§12 r7 S4:'))), `mutant r7-S-copies-ignored (the order kept, copiesOf not consulted): past B-0cc8's 15 s the open goes to V's copy — RED (${fC7.length}: ${fC7.map((n) => n.slice(0, 13)).join(' | ')})`);
    const fH7 = await r7Legs({ install: await loadLifecycle(heldFirst), quiet: true, legs: ['S1', 'S2', 'S4'] });
    ok(fH7.length === 0, `mutant r7-S-held-first ALONE (the copies rule kept) is EQUIVALENT — every entry of a conversation with a window on this page, attaching included, is a copy, so revealHeldSession passes it over and the attaching check answers next; should copiesOf ever stop counting a window still attaching, this turns RED (${fH7.length}: ${fH7.map((n) => n.slice(0, 13)).join(' | ')})`);
    const og = "      if (o.why == null && Date.now() - o.at <= BUILD_GRACE_MS) return { s: 'coming' };";
    ok(verdictOf(DSRC7.includes(og)), 'mutant r7-R-opener-no-grace: the patched line exists in desktop-manager.js');
    const DMr = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC7, og, "      if (o.why == null) return { s: 'coming' };", "src/lib/desktop-manager.js"), 'r7-r-no-grace', { esm: true })).href)).DesktopManager;
    const fR7 = await r7Legs({ DM: DMr, install: install0, quiet: true, legs: ['R4'] });
    ok(verdictOf(fR7.some((n) => n.startsWith('§12 r7 R4:'))), `mutant r7-R-opener-no-grace (d5f74914f's _buildState: an opener entry with no error is 'coming' whatever its age): the never-settling opener polls for ever, nothing said — RED (${fR7.length})`);
  }
  // r8: the reveal's switch spent at its call, before the queued drain lands (Q7); the open on the desktop on show leaving the queue
  // armed (L4); 8bde36a5c's restore road — the copy restored AND the machine door's act + switch — and the copy restored alone
  {
    const DSRC8 = read('src/lib/desktop-manager.js'), LSRC8 = read('src/lib/session-lifecycle.js');
    const dm8 = async (find, repl, tag) => { ok(verdictOf(DSRC8.includes(find)), `mutant ${tag}: the patched line exists in desktop-manager.js`); return (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC8, find, repl, "src/lib/desktop-manager.js"), tag, { esm: true })).href)).DesktopManager; };
    const heads = (f) => f.map((n) => n.slice(0, 16)).join(' | ');
    const land = "    if (this._restoring) { this._pendingSwitch = desktopId; this._pendingPress = this.app._carryPress?.(); return; }   // row B-0577: whoever pressed it, its drain runs in that press\n    this._revealing = null; // a switch lands: a reveal's own switch is spent — once (r8); queued, it stays the reveal's until its drain lands\n";
    const DMe = await dm8(land, "    this._revealing = null;\n    if (this._restoring) { this._pendingSwitch = desktopId; this._pendingPress = this.app._carryPress?.(); return; }   // row B-0577: whoever pressed it, its drain runs in that press\n", 'r8-r1-clear-early');
    const fE = await r7Legs({ DM: DMe, install: install0, quiet: true, legs: ['Q6', 'Q7'] });
    ok(gateOf(fE.some((n) => n.startsWith('§12 r7 Q7:'))) && !fE.some((n) => n.startsWith('§12 r7 Q6:')), `mutant r8-R1-clear-early (the reveal's switch spent at its call, queued or not): the drain behind the gate is taken for an act — Q7 RED, Q6 (at once) green (${fE.length}: ${heads(fE)})`);
    const DMa = await dm8('    if (desk === this._activeId) this._pendingSwitch = null;\n', '', 'r8-r4-armed');
    const fA = await r8Legs({ DM: DMa, install: install0, quiet: true, legs: ['L4', 'L4c'] });
    ok(gateOf(fA.some((n) => n.startsWith('§13 r8 L4:'))) && !fA.some((n) => n.startsWith('§13 r8 L4 control')), `mutant r8-R4-armed (8bde36a5c's keepInFront): the drain takes the person to Y, away from what they opened — L4 RED, its control green (${fA.length}: ${heads(fA)})`);
    const DMc = await dm8('        if (this._isCopy(ws, census)) { noSpec.push(winId); continue; }\n', '', 'r8-r2-restore-copy');
    const fC = await r8Legs({ DM: DMc, install: install0, quiet: true, legs: ['BS'] });
    ok(verdictOf(fC.some((n) => n.startsWith('§13 r8 BS:'))), `mutant r8-R2-restore-copy ALONE (the visit restores S's copy; its door now only raises): BS RED by the restore (${fC.length})`);
    const door = "    if (!replay) this.desktopManager?.keepInFront?.(w.id); // a person's open: it stands — revealed now, in front of a group still forming around it (r5 O)\n    this.wm.revealWindow(w.id, { replay, press: !replay && !unattended });\n";
    ok(verdictOf(LSRC8.includes(door)), 'mutant r8-R2: the patched lines exist in session-lifecycle.js');
    const fB = await r8Legs({ DM: DMc, install: await loadLifecycle(editAnchor(LSRC8, door, '    this.desktopManager?.keepInFront?.(w.id);\n    this.wm.revealWindow(w.id);\n', "src/lib/session-lifecycle.js")), quiet: true, legs: ['BS', 'BSR'] });
    ok(gateOf(fB.some((n) => n.startsWith('§13 r8 BS:'))) && verdictOf(fB.some((n) => n.startsWith('§13 r8 BSR:'))), `mutant r8-R2 (8bde36a5c's road whole: the copy restored, and the machine door's act and switch): sent back to X, the reveal in flight retired unsaid — BS and BSR RED (${fB.length}: ${heads(fB)})`);
    // r9: 65a28cd29's copy verdict — the server id alone (sessionOf)
    const imp9 = "import { duplicatesOf, refusalKey, namesOf, doorSessionOf } from './desktop-record.js';";
    const key9 = '    const sid = doorSessionOf(w, census.live);\n';
    if (ok(gateOf(DSRC8.includes(imp9)) && verdictOf(DSRC8.includes(key9)), 'mutant r9-serverid-only: the patched lines exist in desktop-manager.js')) {
      const DMs2 = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(editAnchor(DSRC8, imp9, imp9.replace('doorSessionOf }', 'doorSessionOf, sessionOf }'), "src/lib/desktop-manager.js"), '    const sid = doorSessionOf(w, census.live);\n', '    const sid = sessionOf(w);\n', "src/lib/desktop-manager.js"), 'r9-serverid-only-i', { esm: true })).href)).DesktopManager;
      const fS = await r8Legs({ DM: DMs2, install: install0, quiet: true, legs: ['BS', 'BS9'] });
      ok(gateOf(fS.some((n) => n.startsWith('§13 r9 BS′:'))) && !fS.some((n) => n.startsWith('§13 r8 BS:')), `mutant r9-serverid-only (65a28cd29's verdict: the server id alone): V's row named by its conversation id is restored — BS′ RED; BS (its server id) green (${fS.length}: ${heads(fS)})`);
    }
    // r10: 9d11dd973's dup proposal — the server id alone (duplicatesOf), on the real autosave
    const PSRC10 = read('src/lib/desktop-record.js'), imp10 = "from './desktop-record.js';";
    const dupKey10 = '      const id = idOf(w), sid = sessionOf(w), door = doorSessionOf(w, live), by = sid && door && shows.has(door) ? shows.get(sid) : null;\n';
    if (ok(gateOf(PSRC10.includes(dupKey10)) && verdictOf(DSRC8.includes(imp10)), 'mutant r10-dups-on-sessionof: the patched lines exist in desktop-record.js / desktop-manager.js')) {
      const dr10 = M.write('src/lib/desktop-record.js', editAnchor(PSRC10, dupKey10, '      const id = idOf(w), sid = sessionOf(w), by = sid ? shows.get(sid) : null;\n', "src/lib/desktop-record.js"), 'r10-dups-on-sessionof-i');
      const DMd = (await import(pathToFileURL(M.write('src/lib/desktop-manager.js', editAnchor(DSRC8, imp10, `from ${J(dr10)};`, "src/lib/desktop-manager.js", 'join'), 'r10-dups-on-sessionof-dm-i', { esm: true })).href)).DesktopManager;
      const fD = await r8Legs({ DM: DMd, install: install0, quiet: true, legs: ['GS'] });
      ok(fD.length === 1 && verdictOf(fD[0].startsWith('§13 r10 GS:')), `mutant r10-dups-on-sessionof (9d11dd973's duplicatesOf: the server id alone): the person's act's save proposes T's row as S's 'dup', the hub takes it, the visit builds nothing — GS RED (${fD.length})`);
    }
  }
  for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 27, label: '§6 ' })) ok(verdictOf(r.pass), r.name, r.detail);
});


// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// §14 (lane phone-resume-keeps-layout, userW 2026-11-05 11:30Z — THE USER'S SHAPE ON THE PAGE'S REAL TIMING): the hub RESTARTS (a
// new handler process over the same data/), a PHONE page reconnects first and accepts «Resume all» (the resume-all's 400 ms stagger,
// the 500 ms autosave), then a DESKTOP page connects and visits each desktop (the 1 s gate) — every desktop's rows keep their ids and
// boxes, the desktop's windows stand where they were, 0 refusals, ONE toast («Resumed 4 conversations where they were»)
const R14C = (i) => `c0ffee1${i}-0000-4000-8000-00000000001${i}`;
const R14GB = (i) => ({ left: 0.05 + 0.1 * i, top: 0.04 * i, width: 0.32, height: 0.42 });
const r14Row = (id, i) => ({ winId: id, title: `Conv ${i} — /srv/q${i}`, type: 'chat', isMinimized: false, isMaximized: false, gridBounds: R14GB(i), zIndex: 400 + i, backend: 'claude', backendSessionId: R14C(i), claudeSessionId: R14C(i), cwd: '/srv/q' + i, serverSessionId: 'old-' + i });
const R14_RECS = () => ({ 'desk-v': [r14Row('v-q1', 1), files('v-f', 0)], 'desk-x': [r14Row('x-q2', 2), r14Row('x-q4', 4), files('x-f', 3)], 'desk-y': [r14Row('y-q3', 3)] });
const R14_AT = { 'v-q1': ['desk-v', 1], 'x-q2': ['desk-x', 2], 'x-q4': ['desk-x', 4], 'y-q3': ['desk-y', 3] };
const r14Rows = (H) => ['desk-v', 'desk-x', 'desk-y'].map((d) => (H.layouts().desktops[d].autoSave.windows || []).map((w) => [w.winId, w.gridBounds ? J(w.gridBounds) : null]));
const DATA14 = scratchDir('ldup-r14');
let r14Runs = 0;
// lane resume-all-paced (L1): the paced resume's progress line («Resuming i of n…», data-progress="resume-all") is the bulk's own,
// not a word said about the result — the legs that count what a page SAID set it apart
const saidNotProgress = (from) => toasts(from).filter((e) => !(e.dataset && /^resume-all/.test(e.dataset.progress || ''))).map(toastText);
async function r14Legs({ install = null, DM = RealDM, LM = RealLM, quiet = false } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  if (!install) return failed;
  const file = path.join(DATA14, `layouts-${++r14Runs}.json`);
  const H1 = hub(loadHandler(), DOC(R14_RECS()), { file, alive: [] }), before = r14Rows(H1);
  // THE RESTART: the old process ends with no page on it; a NEW process over the same data/ (its live sessions: the resumes' — the
  // creates the phone sends are answered by the hub, here as the live list the restore reads)
  const live = [1, 2, 3, 4].map((i) => ({ id: 'new-' + i, name: 'Conv ' + i, cwd: '/srv/q' + i, backend: 'claude', backendSessionId: R14C(i), mode: 'chat' }));
  const H2 = hub(loadHandler(), null, { file, alive: live.map((s) => s.id) });
  // THE PHONE reconnects FIRST: booted on V (q1's read-only window built under its row's id, drawn full screen), X and Y never visited
  const P = pageOn(H2, install, 'desk-v', { DM, LM, attachMs: 300 });
  class Life {} install(Life);
  for (const k of ['resumeSession', 'createSession', '_windowPending', '_snapshotWinBounds', '_placeCarried', '_reopenWin', '_reopenedAs', '_attachInRow', '_closeSecondView', '_markResume', '_closeFenced', '_fenceSays', '_winIs', '_pendingResumeWin']) if (Life.prototype[k]) P.app[k] = Life.prototype[k].bind(P.app);   // stale-pins: kept — _closeSecondView lives in src/lib/session-lifecycle.js (this copies SessionLifecycle's methods); only src/lib/user-todos-actions.js lost the token (the manager design's piece 4)
  Object.assign(P.app, { isMobile: true, _getBackendSessionDefaults: () => ({}) });
  // lane resume-all-paced (L1): «Resume all» is PACED — one create in flight, the next when the previous one's create has ENDED — so
  // the hub here answers each create as the restarted hub does (`created`: the conversation its live list names, new-i), 60 ms after
  // it is sent; a page that never heard an answer would wait for ever (the pace never moves on a clock)
  const rowI14 = Object.fromEntries([1, 2, 3, 4].map((i) => [R14C(i), i]));
  const creates = []; P.app.ws.request = (m, cb, o = {}) => {
    if (m && m.type === 'create') {
      creates.push(m);
      const i = rowI14[m.resumeId];
      setTimeout(() => { if (cb && !(o.isAlive && !o.isAlive())) cb({ type: 'created', sessionId: 'new-' + i, cwd: '/srv/q' + i, mode: 'chat', reqId: m.reqId }); }, 60); // ws.js's rule: a window gone takes no answer
    }
    return () => {};
  };
  P.app.sidebar.getSessionConfig = () => ({}); P.app.sidebar._getSessionTasks = () => [];
  Object.assign(P.wins.get('v-q1'), { type: 'chat', gridBounds: { left: 0, top: 0, width: 1, height: 1 }, _attached: true, _openSpec: { action: 'attachSession', serverId: 'old-1', backend: 'claude', backendSessionId: R14C(1) } });
  // the collector's list (restoreState's read-only window on V; scanStoppedInDesktopStates' rows on X and Y — each names its row)
  const stopped = [{ sessionId: R14C(1), cwd: '/srv/q1', name: 'Conv 1', opts: { backend: 'claude', backendSessionId: R14C(1) } }]
    .concat(['x-q2', 'x-q4', 'y-q3'].map((id) => { const [d, i] = R14_AT[id]; return { sessionId: R14C(i), cwd: '/srv/q' + i, name: 'Conv ' + i, opts: { backend: 'claude', backendSessionId: R14C(i), winBounds: { gridBounds: R14GB(i), desktopId: d, winId: id } } }; }));
  const t0 = made.length, s0 = Date.now();
  // the person accepts «Resume all» (the offer's dialog is the page's; its resumes run on the real 400 ms stagger)
  const kept = P.lm._resumeAll ? await P.lm._resumeAll(stopped) : await (async () => { for (const d of stopped) { P.app.resumeSession(d.sessionId, d.cwd, d.name, d.opts); await tick(400); } return null; })();
  await tick(1600); // the autosave's 500 ms debounce, its sends and acks
  const phoneSaid = saidNotProgress(t0), phoneRefused = refusals(P.sock()).length, afterPhone = r14Rows(H2);
  leg(creates.length === 4 && J(afterPhone) === J(before) && !phoneRefused && Date.now() - s0 >= 1200,
    `§14 (the user's shape, real timing) THE PHONE first, after the restart: «Resume all» re-opens 4 conversations (V built read-only, X ×2 and Y never visited) — every desktop's rows on the hub keep their ids and boxes, 0 refusals`, { creates: creates.length, before, afterPhone, phoneRefused });
  leg(kept === 4 && J(phoneSaid) === J(['Resumed 4 conversations where they were']), '§14 …the phone says it ONCE: «Resumed 4 conversations where they were»', { kept, phoneSaid });
  // THE DESKTOP connects to the new process and visits each desktop — each conversation's window built where its row stands
  const D = pageOn(H2, install, 'desk-v', { DM, LM, attachMs: 300 }), t1 = made.length;
  for (const [d, v] of Object.entries(H2.layouts().desktops)) D.dm.noteStamp(d, v.autoSave.updatedAt); // its boot's base: the records as it read them (loadFromServer — the world seeds 1000)
  D.app.sidebar._webuiSessions = live;
  D.lm._bootJson = async (u) => (u === '/api/active' ? { sessions: live } : { sessions: [] });
  for (const d of ['desk-x', 'desk-y', 'desk-v']) await switchTo(D, d);
  await tick(1600);
  const at = Object.entries(R14_AT).map(([id, [d, i]]) => { const w = D.wins.get(id); return [id, !!w, w && w._desktopId === d, w && J(w.gridBounds) === J(R14GB(i))]; });
  const minted = [...D.wins.keys()].filter((id) => !(id in R14_AT) && !['v-f', 'x-f'].includes(id));
  leg(gateOf(at.every((r) => r[1] && r[2] && r[3])) && !minted.length, '§14 …THE DESKTOP connects and visits X, Y, V: every conversation\'s window is its row (its id) on its desktop at its box — windows where they were, none minted', { at, minted });
  leg(J(r14Rows(H2)) === J(before) && !refusals(D.sock()).length && !toasts(t1).length, '§14 …after the desktop\'s saves every desktop\'s rows still hold their ids and boxes — 0 refusals on either page, 0 toasts beyond the phone\'s one', { rows: r14Rows(H2), refused: refusals(D.sock()).length, said: toasts(t1).map(toastText) });
  return failed;
}
const install14 = LOOP_SECTIONS.some(([x, q]) => /^§14/.test(x) && q === PART) ? await loadLifecycle() : null;   // r14692 (2): only the part that holds the §14 sections pays this bundle
await section('§14 THE USER\'S SHAPE (lane phone-resume-keeps-layout): the hub restarts, a PHONE page accepts «Resume all» first, then a DESKTOP page visits every desktop — rows, ids and boxes kept; one toast', async () => {
  await r14Legs({ install: install14 });
  const LSRC = read('src/lib/session-lifecycle.js');
  const a = '      syncId: syncId || row?.id, // LAW 1: the row\'s own id — the record keeps the row, its box and its group\n', b = '    this.desktopManager?.reopenRow?.(out.id);\n';
  if (ok(gateOf(LSRC.includes(a)) && verdictOf(LSRC.includes(b)), 'mutant r14-remint: the patched lines exist in session-lifecycle.js')) {
    const f = await r14Legs({ install: await loadLifecycle(LSRC.replace(a, '      syncId,\n').replace(b, '')), quiet: true });
    ok(verdictOf(f.some((n) => n.startsWith('§14 (the user\'s shape, real timing) THE PHONE first'))), `mutant r14-remint (a5dedfed1's resume: a NEW window per conversation, its row closed / replaced for it): §14 RED (${f.length}: ${f.map((n) => n.slice(0, 40)).join(' | ')})`);
  }
});

// §14b (lane phone-resume-keeps-layout r2 — the r1 acceptance: userW's DESKTOP TAB WAS OPEN across the restart while the phone resumed):
// the desktop page D keeps showing V's two conversations as dead views (v-q1, v-q5 read-only); the phone accepts «Resume all» first
// (real stagger, each create answered as the hub answers it); D's person presses the RESUME BAR on v-q1 while the phone's create of it
// is in flight (the hub answers 'resume-already-live'); D's v-q5 follows the phone's record — every row keeps its id and box, D's
// windows are the live ones under their ids, nothing writes a dead recipe back, 0 'closed', 0 refusals
const { showToast: realToast14 } = await import(pathToFileURL(path.join(LIB, 'utils.js')).href);
const resumeBarDoor14 = (src) => {
  const i = src.indexOf('\n  _resumeAndClose({'), j = src.indexOf('\n  }\n', i), o = src.match(/\n {2}(_ownsWindow\(\) \{[^\n]*\})\n/);
  const M = new Function('showToast', 't', `return ({\n${o ? o[1] + ',\n' : ''}${src.slice(i + 1, j + 4)}\n});`)(realToast14, (s) => s);
  return function door(...a) { if (M._ownsWindow && !this._ownsWindow) this._ownsWindow = M._ownsWindow; if (!this._resumeAndClose) this._resumeAndClose = door; return M._resumeAndClose.apply(this, a); }; // the stand-in view gets the methods the door calls on itself (r3)
};
const R14B_RECS = () => ({ ...R14_RECS(), 'desk-v': [r14Row('v-q1', 1), r14Row('v-q5', 5), files('v-f', 0)] });
const R14B_AT = { ...R14_AT, 'v-q5': ['desk-v', 5] };
const r14bLive = (sid, i) => ({ action: 'attachSession', serverId: sid, backend: 'claude', backendSessionId: R14C(i), cwd: '/srv/q' + i, mode: 'chat', name: 'Conv ' + i });
function r14Page(H, install, { phone, LM = RealLM }) {
  const P = pageOn(H, install, 'desk-v', { DM: RealDM, LM, attachMs: 300 });
  class Life {} install(Life);
  for (const k of ['resumeSession', 'createSession', '_windowPending', '_snapshotWinBounds', '_placeCarried', '_reopenWin', '_reopenedAs', '_attachInRow', '_closeSecondView', '_markResume', '_closeFenced', '_fenceSays', '_winIs', '_pendingResumeWin']) if (Life.prototype[k]) P.app[k] = Life.prototype[k].bind(P.app);   // stale-pins: kept — _closeSecondView lives in src/lib/session-lifecycle.js (this copies SessionLifecycle's methods); only src/lib/user-todos-actions.js lost the token (the manager design's piece 4)
  Object.assign(P.app, { isMobile: phone, _getBackendSessionDefaults: () => ({}) });
  P.app.sidebar.getSessionConfig = () => ({}); P.app.sidebar._getSessionTasks = () => [];
  for (const [id, i] of [['v-q1', 1], ['v-q5', 5]]) Object.assign(P.wins.get(id), { type: 'chat', gridBounds: phone ? { left: 0, top: 0, width: 1, height: 1 } : R14GB(i), _attached: true, _readOnly: true, _openSpec: r14bLive('old-' + i, i) });
  return P;
}
async function r14bLegs({ install = null, CV = read('src/lib/chat-view.js'), LM = RealLM, quiet = false, visits = true, r4 = true } = {}) { // `r4`: the round-4 scenarios to run — true (both), 'owe', 'rel', false (a mutant runs only what it targets)
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  if (!install) return failed;
  const file = path.join(DATA14, `layouts-b${++r14Runs}.json`);
  const H1 = hub(loadHandler(), DOC(R14B_RECS()), { file, alive: [] }), before = r14Rows(H1);
  const rowOf = Object.fromEntries(Object.entries(R14B_AT).map(([id, [, i]]) => [R14C(i), [id, i]]));
  const H2 = hub(loadHandler(), null, { file, alive: [1, 2, 3, 4, 5].map((i) => 'new-' + i) }); // THE RESTART: a new process over the same data/
  const D = r14Page(H2, install, { phone: false, LM }), P = r14Page(H2, install, { phone: true, LM }), t0 = made.length;
  for (const X of [D, P]) for (const [d, v] of Object.entries(H2.layouts().desktops)) X.dm.noteStamp(d, v.autoSave.updatedAt);
  // the hub answers each create: the phone's spawn the conversation (its window attaches new-i, as ChatView's 'created' does); a
  // second create of a conversation already live is answered 'resume-already-live'
  const spawned = new Set(), creates = { P: 0, D: 0 };
  for (const [k, X] of [['P', P], ['D', D]]) X.app.ws.request = (m, cb, o = {}) => {
    if (!m || m.type !== 'create') return () => {};
    creates[k]++;
    const [, i] = rowOf[m.resumeId] || [];
    const answer = (msg) => { if (!(o.isAlive && !o.isAlive())) cb(msg); }; // ws.js's rule: a window gone takes no answer
    setTimeout(() => {
      if (spawned.has(m.resumeId)) { answer({ type: 'error', code: 'resume-already-live', existingId: 'new-' + i, existingName: 'Conv ' + i, reqId: m.reqId }); return; }
      spawned.add(m.resumeId); answer({ type: 'created', sessionId: 'new-' + i, cwd: '/srv/q' + i, mode: 'chat', reqId: m.reqId }); // createSession's own 'created' (r3: the window owes the hub its live recipe)
    }, 60);
    return () => {};
  };
  const stopped = [1, 5].map((i) => ({ sessionId: R14C(i), cwd: '/srv/q' + i, name: 'Conv ' + i, opts: { backend: 'claude', backendSessionId: R14C(i) } }))
    .concat(['x-q2', 'x-q4', 'y-q3'].map((id) => { const [d, i] = R14_AT[id]; return { sessionId: R14C(i), cwd: '/srv/q' + i, name: 'Conv ' + i, opts: { backend: 'claude', backendSessionId: R14C(i), winBounds: { gridBounds: R14GB(i), desktopId: d, winId: id } } }; }));
  const all = P.lm._resumeAll ? P.lm._resumeAll(stopped) : (async () => { for (const d of stopped) { P.app.resumeSession(d.sessionId, d.cwd, d.name, d.opts); await tick(400); } return null; })(); // a tree before the resume-all's own door (a5dedfed1): the same stagger
  await tick(30); // the phone's create of q1 is out; D's person presses «Resume this session» on v-q1 before the hub's answer
  resumeBarDoor14(CV).call({ winInfo: D.wins.get('v-q1'), app: D.app, _resumeBar: null, _getSessionIds: () => ({ backend: 'claude', backendSessionId: R14C(1), cwd: '/srv/q1' }) }, {});
  const kept = await all;
  // lane resume-all-paced (L1): the paced resume ends at its LAST create's answer — here ~1.3 s sooner than the old 400 ms stagger's
  // last send — so the leg waits for what it asserts: the phone's owed recipes carried (they leave on the phone's own save clock: the
  // 500 ms debounce, deferred while a restore runs — measured, V's at ~3.9 s), at most 8 s; then the relays and D's apply
  for (let w = 0; w < 160 && P.lm._owedDesks?.().size; w++) await tick(50);
  await tick(1800); // the autosaves' 500 ms debounce, the relays, D's apply
  const d1 = D.wins.get('v-q1'), d5 = D.wins.get('v-q5');
  const evOf = (X) => X.syncs().flatMap((m) => m.evidence || []).filter((e) => e.why === 'closed' || e.why === 'replaced' || e.why === 'dup');
  const fence = [...(D.app._fenceRefused || []), ...(P.app._fenceRefused || [])]; // r4 N5: a door that tried a close in a resume's turn is journaled
  leg(kept === 5 && creates.P === 5 && creates.D === 1 && J(r14Rows(H2)) === J(before) && d1?._openSpec?.serverId === 'new-1' && J(d1?.gridBounds) === J(R14GB(1)) && d5?._openSpec?.serverId === 'new-5' && J(d5?.gridBounds) === J(R14GB(5)) && !evOf(D).length && !evOf(P).length && !refusals(D.sock()).length && !refusals(P.sock()).length && !fence.length,
    '§14b (userW\'s case — the desktop tab open across the restart, real timing) the phone resumes 5, D\'s person presses the Resume bar on v-q1 meanwhile (\'resume-already-live\') — D\'s v-q1 and v-q5 are the live windows under their own ids at their boxes, every desktop\'s rows keep ids and boxes, 0 \'closed\', 0 refusals',
    { kept, creates, rows: r14Rows(H2), before, d1: d1 && [d1._openSpec?.serverId, d1.gridBounds], d5: d5 && [d5._openSpec?.serverId, d5.gridBounds], ev: [evOf(D), evOf(P)], refused: [refusals(D.sock()).length, refusals(P.sock()).length], fence });
  const v = H2.layouts().desktops['desk-v'].autoSave.windows;
  leg(verdictOf(['v-q1', 'v-q5'].every((id, k) => v.find((w) => w.winId === id)?.openSpec?.serverId === 'new-' + [1, 5][k])), '§14b …the hub\'s V names the LIVE sessions for v-q1 and v-q5 — no page wrote a dead recipe back', v.map((w) => [w.winId, w.openSpec?.serverId || null]));
  leg(J(saidNotProgress(t0)) === J(['Resumed 5 conversations where they were']), '§14b …one toast in all: the phone\'s «Resumed 5 conversations where they were»', toasts(t0).map(toastText));
  if (r4 === true || r4 === 'owe') {
    // (r4 N1) THE OWED RECIPE IS CARRIED ONCE AND NEVER ECHOES, on the real timing (the r3 acceptance's shape): the hub answers the phone's
    // creates LATE — after the resume-all's saves were acked; the desktop tab stays open beside it ⇒ ONE phone save carries the five live
    // recipes (V, and X / Y never on show there); then the phone idles and D's person moves v-f six times (each record applied on the
    // phone) ⇒ the phone writes 0 records — nothing owed, no input fabricated
    const H4 = hub(loadHandler(), DOC(R14B_RECS()), { alive: [1, 2, 3, 4, 5].map((i) => 'new-' + i) });
    const D4 = r14Page(H4, install, { phone: false, LM }), P4 = r14Page(H4, install, { phone: true, LM });
    for (const X of [D4, P4]) for (const [d, r] of Object.entries(H4.layouts().desktops)) X.dm.noteStamp(d, r.autoSave.updatedAt);
    const late = [];
    P4.app.ws.request = (m, cb, o = {}) => { if (m && m.type === 'create') late.push(() => { const [, i] = rowOf[m.resumeId] || []; if (!(o.isAlive && !o.isAlive())) cb({ type: 'created', sessionId: 'new-' + i, cwd: '/srv/q' + i, mode: 'chat', reqId: m.reqId }); }); return () => {}; };
    // lane resume-all-paced (L1, as test-layout-dup-storm's owe leg): the bulk is PACED — create 1 goes out and the next waits for its
    // answer — so the resume-all's saves leave and are acked with create 1 IN FLIGHT, unanswered; then the hub answers each create
    // ONCE, late, as the pace sends it
    const run4 = P4.lm._resumeAll ? P4.lm._resumeAll(stopped) : (async () => { for (const s of stopped) { P4.app.resumeSession(s.sessionId, s.cwd, s.name, s.opts); await tick(400); } })();
    await tick(1800); // the resume-all's saves leave and are acked
    const inFlight4 = late.length;
    const idleAt = Date.now() - 120000; P4.lm._userDirty = false; P4.lm._lastUserInputAt = idleAt; // the person's last input on the phone: two minutes ago
    const from = P4.syncs().length;
    if (P4.lm._resumeAll) { for (let k = 0; k < stopped.length; k++) { for (let w = 0; w < 400 && !late.length; w++) await tick(5); const f = late.shift(); if (f) f(); } } // the hub's answers, late, one per create as the pace sends it
    else for (const f of late.splice(0)) f(); // a tree before the pace: every create out, all answered at once
    await run4;
    await tick(2200);
    const saves = [...new Set(P4.syncs().slice(from).map((m) => m.sentAt))].length, v4 = H4.layouts().desktops;
    const names = Object.entries(R14B_AT).map(([id, [d]]) => (v4[d].autoSave.windows.find((w) => w.winId === id) || {}).openSpec?.serverId || null);
    const before4 = P4.syncs().length;
    for (let k = 0; k < 6; k++) { const f = D4.wins.get('v-f'); if (f) f.gridBounds = { ...(f.gridBounds || {}), left: k % 2 ? 0 : 0.02 }; D4.act(); await tick(1700); }
    const echoes = P4.syncs().length - before4;
    leg((P4.lm._resumeAll ? inFlight4 === 1 && saves >= 1 : saves === 1) && gateOf(names.every((s, k) => s === 'new-' + Object.values(R14B_AT)[k][1])) && echoes === 0 && P4.lm._lastUserInputAt === idleAt && !P4.lm._owedRecipes?.size,
      '§14b (r4 N1) …THE OWED RECIPE IS CARRIED ONCE AND NEVER ECHOES: the phone\'s five creates answered after its saves were acked (paced: create 1 in flight at the ack, each answered once as the pace sends it) ⇒ the saves carry the five live recipes (the hub names new-1…5); the phone then idles and D\'s person moves v-f six times ⇒ the phone writes 0 records — nothing owed, no input fabricated',
      { inFlight4, saves, names, echoes, owed: [...(P4.lm._owedRecipes || [])], inputAge: Date.now() - P4.lm._lastUserInputAt });
  }
  if (r4 === true || r4 === 'rel') {
    // (r4 N2) THE RELEASED PENDING, on the real timing: on a fresh desktop page the person presses Conv 1's Resume bar; the hub answers with
    // an error naming no request (ws-create's «Failed to spawn session») ⇒ the wait is released — the person's next press (the card)
    // sends a create and its answer lands in row v-q1 itself, live at its box; 0 'closed', no door tried a close
    const H3 = hub(loadHandler(), DOC(R14B_RECS()), { alive: ['new-1'] }), D2 = r14Page(H3, install, { phone: false, LM });
    for (const [d, r] of Object.entries(H3.layouts().desktops)) D2.dm.noteStamp(d, r.autoSave.updatedAt);
    let n = 0;
    D2.app.ws.request = (m, cb, o = {}) => { if (!m || m.type !== 'create') return () => {}; const k = ++n; setTimeout(() => { if (o.isAlive && !o.isAlive()) return; cb(k === 1 ? { type: 'error', message: 'Failed to spawn session: spawn ENOENT' } : { type: 'created', sessionId: 'new-1', cwd: '/srv/q1', mode: 'chat', reqId: m.reqId }); }, 60); return () => {}; };
    resumeBarDoor14(CV).call({ winInfo: D2.wins.get('v-q1'), app: D2.app, _resumeBar: null, _getSessionIds: () => ({ backend: 'claude', backendSessionId: R14C(1), cwd: '/srv/q1' }) }, {});
    await tick(400);
    D2.app.resumeSession(R14C(1), '/srv/q1', 'Conv 1', { backend: 'claude', backendSessionId: R14C(1) });
    await tick(1500);
    const w = D2.wins.get('v-q1'), mine = [...D2.wins.values()].filter((x) => x._openSpec?.backendSessionId === R14C(1) || x._conversation?.backendSessionId === R14C(1));
    leg(n === 2 && mine.length === 1 && w?._openSpec?.serverId === 'new-1' && J(w.gridBounds) === J(R14GB(1)) && !evOf(D2).length && !(D2.app._fenceRefused || []).length,
      '§14b (r4 N2) …THE RELEASED PENDING: the Resume bar\'s create ended by an error naming no request ⇒ the next press sends a create (2 in all) and its answer lands in row v-q1 itself, live at its box — one window, 0 \'closed\'',
      { creates: n, windows: mine.map((x) => x.id), w: w && [w._openSpec?.serverId, w.gridBounds], ev: evOf(D2), fence: D2.app._fenceRefused || [] });
  }
  if (visits) {
    for (const d of ['desk-x', 'desk-y', 'desk-v']) await switchTo(D, d);
    await tick(1200);
    const at = Object.entries(R14B_AT).map(([id, [d, i]]) => { const w = D.wins.get(id); return [id, !!w, w && w._desktopId === d, w && J(w.gridBounds) === J(R14GB(i))]; });
    leg(gateOf(at.every((r) => r[1] && r[2] && r[3])) && J(r14Rows(H2)) === J(before) && !refusals(D.sock()).length, '§14b …D then visits X, Y, V: every conversation\'s window is its row at its box, the rows still hold — 0 refusals', { at, rows: r14Rows(H2) });
  }
  return failed;
}
await section('§14b THE DESKTOP TAB OPEN ACROSS THE RESTART (lane phone-resume-keeps-layout r2 — N1 the Resume bar, N2 every page follows the re-key, the c4 shape on the real timing)', async () => {
  await r14bLegs({ install: install14 });
  const CVSRC = read('src/lib/chat-view.js'), LYSRC = read('src/lib/layout.js');
  const a = "    return this.app.resumeSession(backendSessionId, cwd, name, {\n      mode: 'chat',\n      backend,\n      // THE WINDOW PRESSED IN IS THE ROW (lane phone-resume-keeps-layout r2, N1): resumeSession closes it as its re-opening and the\n      // resumed session takes its id — never closed here (a close after the resume closed the RESUMED window: the row went as 'closed')\n      fromWin: this.winInfo?.id,\n";
  const b = "      ...(accountId ? { accountId, onCreateResult: this.app._persistAccountOnCreate?.(`${backend}:${backendSessionId}`, accountId) } : {}),\n    });\n  }";
  if (ok(gateOf(CVSRC.includes(a)) && verdictOf(CVSRC.includes(b)), 'mutant r14b-resume-bar-closes: the patched lines exist in chat-view.js')) {
    const cv = CVSRC.replace(a, "    const winId = this.winInfo?.id;\n    this.app.resumeSession(backendSessionId, cwd, name, {\n      mode: 'chat',\n      backend,\n").replace(b, "      ...(accountId ? { accountId, onCreateResult: this.app._persistAccountOnCreate?.(`${backend}:${backendSessionId}`, accountId) } : {}),\n    });\n    if (winId) this.app.wm?.closeWindow?.(winId);\n  }");
    const f = await r14bLegs({ install: install14, CV: cv, quiet: true, visits: false, r4: false });
    ok(verdictOf(f.some((n) => n.startsWith('§14b (userW'))), `mutant r14b-resume-bar-closes (461b41f78's Resume bar: resume, then close the window it named): §14b RED (${f.length})`);
  }
  const c = '          } else if (this._deadFor(win, rw.openSpec)) {\n';
  if (ok(verdictOf(LYSRC.includes(c)), 'mutant r14b-dead-view-kept: the patched line exists in layout.js')) {
    const M = mutantCopies('ldup-r14b', REPO);
    const LMp = (await import(pathToFileURL(M.write('src/lib/layout.js', editAnchor(LYSRC, c, '          } else if (false) {\n', "src/lib/layout.js"), 'r14b-dead-view-kept', { esm: true })).href)).LayoutManager;
    const f = await r14bLegs({ install: install14, quiet: true, visits: false, LM: LMp, r4: false });
    ok(verdictOf(f.some((n) => n.startsWith('§14b (userW'))) || verdictOf(f.some((n) => n.startsWith('§14b …the hub'))), `mutant r14b-dead-view-kept (461b41f78's apply: a dead view kept under the reused id): §14b RED (${f.length})`);
    // r4: the owed recipe put back as 5033f0a06 shipped it (re-armed after every remote record, a fabricated input time); the wait an error naming no request ends
    const cut = [
      ["  noteOwnRecipe(winId) {\n    if (winId == null) return;\n    const id = String(winId), w = this.app.wm.windows.get(id);\n    this._recipeTries?.delete(id); // a NEW recipe (a resume re-opens its row under the same id) has its own two tries — per recipe, never per row for the page's life (r5)\n    (this._owedRecipes || (this._owedRecipes = new Set())).add(id);\n    this.app.desktopManager?.markDirty?.(w?._desktopId); // its desktop goes with the next save (the one on show always does)\n    this.scheduleAutoSave();\n  }\n",
        "  noteOwnRecipe(winId) {\n    if (winId == null) return;\n    (this._owedRecipes || (this._owedRecipes = new Set())).add(String(winId));\n    this._resendOwedRecipes();\n  }\n  _resendOwedRecipes(tries = 0) {\n    if (!this._owedRecipes?.size) return;\n    if (this._restoring) { if (tries < 25) setTimeout(() => this._resendOwedRecipes(tries + 1), 200); return; }\n    this._userDirty = true;\n    this._lastUserInputAt = Math.max(this._lastUserInputAt || 0, Date.now());\n    this.scheduleAutoSave();\n  }\n"],
      ["    // (an owed RECIPE is not re-armed here — r4 N1: it is no act of the person's; it rides the next save of its desktop, once — noteOwnRecipe)\n", "    if (this._owedRecipes?.size) setTimeout(() => this._resendOwedRecipes(), 1000); // …and a live recipe this page owes the hub (noteOwnRecipe)\n"],
      ["    if (!this._userDirty && this._owedDesks().size) { this._saveOwedRecipes(); return; } // a RECIPE this page owes the hub goes as its OWN save (r4 N1 — noteOwnRecipe)\n", ''],
      ["{ this._userDirty = false; if (this._owedDesks().size) this._saveOwedRecipes(); return; } // (a recipe owed goes as its own — r4 N1)", '{ this._userDirty = false; return; }'],
      ["    for (const d of this._owedDesks()) dm?.markDirty?.(d); // an owed recipe's desktop not on show (the person switched since its answer) goes too (r4 N1)\n", ''],
      ["    if (!this._userDirty && !this._applying && !this._deferT && this._owedDesks().size) { this._deferT = setTimeout(() => { this._deferT = null; this.scheduleAutoSave(); }, 200); return; } // an owed recipe (r4 N1) waits for the gate too — asked again every 200 ms until it opens; no dirty bit, no input time\n", ''],
    ];
    if (ok(verdictOf(cut.every(([x]) => LYSRC.includes(x))), 'mutant r14b-owed-rearm: the patched lines exist in layout.js')) {
      const LMo = (await import(pathToFileURL(M.write('src/lib/layout.js', cut.reduce((s, [x, y]) => editAnchor(s, x, y, "src/lib/layout.js"), LYSRC), 'r14b-owed-rearm', { esm: true })).href)).LayoutManager;
      const f = await r14bLegs({ install: install14, quiet: true, visits: false, LM: LMo, r4: 'owe' });
      ok(verdictOf(f.some((n) => n.startsWith('§14b (r4 N1)'))), `mutant r14b-owed-rearm (5033f0a06's owed recipe: re-armed after every remote record with a fabricated input time): §14b (r4 N1) RED — the idle phone echoes (${f.length})`, f);
    }
    for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 2, label: '§14b ' })) ok(verdictOf(r.pass), r.name, r.detail);
  }
  {
    // lane resume-all-paced (L1): settled() says the create's END — this line hands it the error ('error', msg); the mutant cuts the same line
    const LS = read('src/lib/session-lifecycle.js'), d = "      if (msg.type === 'error' && !msg.reqId && !msg.sessionId) settled('error', msg);\n";
    if (ok(verdictOf(LS.includes(d)), 'mutant r14b-reqless-holds: the patched line exists in session-lifecycle.js')) {
      const f = await r14bLegs({ install: await loadLifecycle(LS.replace(d, '')), quiet: true, visits: false, r4: 'rel' });
      ok(verdictOf(f.some((n) => n.startsWith('§14b (r4 N2)'))), `mutant r14b-reqless-holds (5033f0a06's request: an error naming no request ends nothing — the next press joins the dead wait): §14b (r4 N2) RED (${f.length})`, f);
    }
  }
});

// §14c (lane phone-resume-keeps-layout r3 — the r2 acceptance: «Try resuming anyway» closed the window its own retry had re-opened; a
// double press closed the first resume's window in flight) on the REAL timing, the same restart: (rb) D's person presses the Resume bar
// on dead v-q1, the hub answers the no-transcript breaker, the rescued window's retry bar is pressed — the retry re-opens the row, its
// answer lands there; (dp) the phone's person presses Conv 5's stopped card twice inside 200 ms while the hub takes 400 ms to answer —
// ONE create, ONE window (row v-q5); every desktop's rows keep ids and boxes, the hub names the live sessions, 0 'closed', 0 refusals
const retryBarOf14 = (src) => { const i = src.indexOf('\n  _showRetryResumeBar('), j = src.indexOf('\n  }\n', i); return new Function('t', 'UI_ICONS', `return ({\n${src.slice(i + 1, j + 4)}\n})._showRetryResumeBar;`)((x) => x, {}); };
async function r14cLegs({ install = null, CV = read('src/lib/chat-view.js'), quiet = false } = {}) {
  const failed = [];
  const leg = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`leg: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (!quiet) ok(verdictOf(c), n, extra); if (!c) failed.push(n); return !!c; };
  if (!install) return failed;
  const file = path.join(DATA14, `layouts-c${++r14Runs}.json`);
  const H1 = hub(loadHandler(), DOC(R14B_RECS()), { file, alive: [] }), before = r14Rows(H1);
  const rowOf = Object.fromEntries(Object.entries(R14B_AT).map(([id, [, i]]) => [R14C(i), [id, i]]));
  const H2 = hub(loadHandler(), null, { file, alive: [1, 2, 3, 4, 5].map((i) => 'new-' + i) });
  const D = r14Page(H2, install, { phone: false }), P = r14Page(H2, install, { phone: true });
  for (const X of [D, P]) for (const [d, v] of Object.entries(H2.layouts().desktops)) X.dm.noteStamp(d, v.autoSave.updatedAt);
  // the hub answers each create as ws.js delivers it (a window gone — isAlive false — takes no answer): D's first create of q1 is the
  // breaker (no transcript turned up), every other is 'created'; the phone's hub is slow (400 ms — a remote create)
  const creates = { P: [], D: [] };
  for (const [k, X] of [['P', P], ['D', D]]) X.app.ws.request = (m, cb, o = {}) => {
    if (!m || m.type !== 'create') return () => {};
    creates[k].push(m);
    const [, i] = rowOf[m.resumeId] || [];
    const answer = (msg) => { if (!(o.isAlive && !o.isAlive())) cb(msg); };
    setTimeout(() => answer(k === 'D' && i === 1 && !m.ignoreNoConvo ? { type: 'error', code: 'no-convo-breaker', transcriptKnown: false, message: 'No conversation found', reqId: m.reqId } : { type: 'created', sessionId: 'new-' + i, cwd: '/srv/q' + i, mode: 'chat', reqId: m.reqId }), k === 'P' ? 400 : 60);
    return () => {};
  };
  D.app._viewIntoWindow = (w) => { w._readOnly = true; w._view = { winInfo: w, app: D.app, _container: mkEl(), _resumeBar: null, _statusBar: null, sessionId: null, _readOnly: true, focus() {}, _showRetryResumeBar: retryBarOf14(CV) }; };
  const tap = (X) => { X.lm._userDirty = true; X.lm._lastUserInputAt = Date.now(); }; // the person's pointerdown on THAT page (its document listener)
  tap(D); resumeBarDoor14(CV).call({ winInfo: D.wins.get('v-q1'), app: D.app, _resumeBar: null, _getSessionIds: () => ({ backend: 'claude', backendSessionId: R14C(1), cwd: '/srv/q1' }) }, {});
  await tick(200);
  const rescued = D.wins.get('v-q1'), btn = rescued && rescued._view && rescued._view._resumeBar && rescued._view._resumeBar.children.find((c) => c.tagName === 'BUTTON');
  tap(D); btn?.onclick?.();
  const press = () => tap(P) || P.app.resumeSession(R14C(5), '/srv/q5', 'Conv 5', { backend: 'claude', backendSessionId: R14C(5) });
  press(); await tick(150); press();
  await tick(2200); // the answers, the autosaves' 500 ms debounce, the relays, each page's apply
  const d1 = D.wins.get('v-q1'), p5 = P.wins.get('v-q5');
  const evOf = (X) => X.syncs().flatMap((m) => m.evidence || []).filter((e) => e.why === 'closed' || e.why === 'replaced' || e.why === 'dup');
  leg(!!btn && creates.D.length === 2 && creates.D[1].ignoreNoConvo === true && !!d1 && d1 !== rescued && d1._openSpec?.serverId === 'new-1' && J(d1.gridBounds) === J(R14GB(1)) && !evOf(D).length && !refusals(D.sock()).length && !(D.app._fenceRefused || []).length,
    '§14c (rb) «TRY RESUMING ANYWAY» on the real timing: D\'s Resume bar answered by the no-transcript breaker, the rescued window\'s retry pressed ⇒ one retry create, its answer lands in row v-q1 itself (live, at its box) — 0 \'closed\', 0 refusals',
    { bar: !!btn, creates: creates.D.map((m) => [m.resumeId && m.resumeId.slice(0, 9), !!m.ignoreNoConvo]), d1: d1 && [d1.id, d1 === rescued, d1._openSpec?.serverId, d1.gridBounds], ev: evOf(D), refused: refusals(D.sock()).length });
  leg(creates.P.length === 1 && !!p5 && p5._openSpec?.serverId === 'new-5' && [...P.wins.values()].filter((w) => w._openSpec?.backendSessionId === R14C(5) || w._conversation?.backendSessionId === R14C(5)).length === 1 && !evOf(P).length && !refusals(P.sock()).length,
    '§14c (dp) the phone\'s person presses Conv 5\'s card TWICE inside 200 ms while the hub takes 400 ms ⇒ ONE create, ONE window — row v-q5 itself, live — 0 \'closed\', 0 refusals',
    { creates: creates.P.length, p5: p5 && [p5.id, p5._openSpec?.serverId], ev: evOf(P), refused: refusals(P.sock()).length });
  const v = H2.layouts().desktops['desk-v'].autoSave.windows;
  leg(J(r14Rows(H2)) === J(before) && verdictOf(['v-q1', 'v-q5'].every((id, k) => v.find((w) => w.winId === id)?.openSpec?.serverId === 'new-' + [1, 5][k])),
    '§14c …every desktop\'s rows keep their ids and boxes, and the hub\'s V names the LIVE sessions for v-q1 and v-q5', { v: v.map((w) => [w.winId, w.openSpec?.serverId || null]), same: J(r14Rows(H2)) === J(before), rows: r14Rows(H2) });
  return failed;
}
await section('§14c THE RETRY BAR AND THE DOUBLE PRESS ON THE REAL TIMING (lane phone-resume-keeps-layout r3 — N1 the retry bar closes nothing, N2 two presses join)', async () => {
  await r14cLegs({ install: install14 });
  const CVSRC = read('src/lib/chat-view.js'), LSRC = read('src/lib/session-lifecycle.js');
  const a = '    btn.onclick = () => { btn.disabled = true; onRetry?.(); };';
  if (ok(verdictOf(CVSRC.includes(a)), 'mutant r14c-retry-bar-closes: the patched line exists in chat-view.js')) {
    const f = await r14cLegs({ install: install14, CV: CVSRC.replace(a, '    btn.onclick = () => { btn.disabled = true; try { onRetry?.(); } finally { this.app.wm?.closeWindow?.(this.winInfo?.id); } };'), quiet: true });
    ok(verdictOf(f.some((n) => n.startsWith('§14c (rb)'))), `mutant r14c-retry-bar-closes (d159c081b's retry bar: a close after the retry): §14c (rb) RED (${f.length})`);
  }
  const b = '    const pend = this._pendingResumeWin(backend, targetBackendId);\n';
  if (ok(verdictOf(LSRC.includes(b)), 'mutant r14c-no-join: the patched line exists in session-lifecycle.js')) {
    const f = await r14cLegs({ install: await loadLifecycle(LSRC.replace(b, '    const pend = null;\n')), quiet: true });
    ok(verdictOf(f.some((n) => n.startsWith('§14c (dp)'))), `mutant r14c-no-join (d159c081b's resume: the second press closes the first one's window in flight): §14c (dp) RED (${f.length})`);
  }
  const c = "        if (this.layoutManager.noteOwnRecipe) this.layoutManager.noteOwnRecipe(winInfo.id); else this.layoutManager.scheduleAutoSave(); // re-broadcast with openSpec — owed until a save carries it (r3)\n";
  if (ok(verdictOf(LSRC.includes(c)), 'mutant r14c-recipe-dropped: the patched line exists in session-lifecycle.js')) {
    const f = await r14cLegs({ install: await loadLifecycle(LSRC.replace(c, '        this.layoutManager.scheduleAutoSave(); // re-broadcast with openSpec\n')), quiet: true });
    ok(verdictOf(f.some((n) => n.startsWith('§14c …every'))), `mutant r14c-recipe-dropped (d159c081b's created: the re-broadcast dropped once another page's record landed — the hub keeps the dead recipe): §14c RED (${f.length})`);
  }
});

CUR = 'the table';   // r14676: every row of the table met ONE section call, none off it, no leg outside a section
{
  const unmet = LOOP_SECTIONS.map(([x]) => x).filter((x) => MET.get(x) !== 1), offTable = [...MET.keys()].filter((x) => !LOOP_SECTIONS.some(([y]) => y === x));
  ok(unmet.length === 0 && offTable.length === 0 && STRAY.length === 0, `r14676 NO LEG FALLS BETWEEN THE TWO: each of the table's ${LOOP_SECTIONS.length} rows met ONE section call, none off the table, no leg outside a section`, { unmet, offTable, stray: STRAY.slice(0, 4) });
}
CUR = null;
console.log(`the ${PART} part (主开发 r14676) — the other row: ${LOOP_ROW[LOOP_PARTS.find((q) => q !== PART)]}`);
console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
