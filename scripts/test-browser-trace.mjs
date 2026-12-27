#!/usr/bin/env node
// THE ACTION TRACE'S PAGE-SIZE FOLD (lane trace-fits, 2026-10-01 — the owner: "浏览器每次resize窗口或者移动窗口你都会算作一次操作，
// 导致我的操作列表里全是view fit操作，毫无信息量 … 但也不要完全不要这个信息"). In the busiest production profile 37 of 194
// trace entries were `viewer-fit` rows (the live view's own re-fit of the page on every drag / resize / snap / desktop
// switch), each with a 3 KB before and a 33 KB after frame — the Actions pane and the tool card counted page sizes as
// actions. The fast gate:
//   ① PURE (src/browser-trace.js): `fitCoalesceVerdict` — a fit within FIT_COALESCE_MS of the previous fit of the SAME
//      browser + scope REPLACES it; another traced action between ⇒ a new run; another browser ⇒ never; `coalesceFits`
//      keeps the FIRST at / id / before frame, takes the LAST geometry / result / after frame, counts `n`, stamps `lastAt`;
//   ② PURE: `foldFits` — consecutive fits fold into ONE row (a click between splits, `expand` undoes it); `traceSummary`
//      and `scopeDigest` count agent actions and report fits beside them, never in them;
//   ③ THE FLOOD through the REAL recorder (src/server/browser-trace.js) over a fake bridge: a synthetic trace in the
//      production census's shape (157 agent actions + 37 fits in 10 storms) ⇒ 10 fit rows on disk, every superseded
//      after frame unlinked at once, the index (append-only: a later line under the same id supersedes) folded at reload,
//      a fit after a click and a fit 11 s later each start a new run, the session count excludes fits;
//   ④ PURE + the recorder: the size sweep drops page-size frames FIRST (`traceSizePlan`), `usageOf` / `housekeeping`
//      report fit bytes beside the agent actions' bytes;
//   ⑤ patched-copy CONTROLS (scripts/mutant-copy.mjs), one per rule: a verdict blind to the action between, a fold that
//      never folds, a plan without the fit-first pass, a recorder that leaves the superseded frame — each RED by name;
//   ⑥ wiring pins: the three surfaces (Actions pane, tool card, replay) and the route's `summary` read `foldFits` /
//      `traceSummary`; the bridge's fit storm is bounded upstream (F4: ONE in flight per relay, the latest geometry wins —
//      `scheduleFit` re-arms one timer, `runFit` parks `fitAgain`); the toggle has a label; zh + ja for every new word;
//      ci.mjs carries this suite.
//   ⑦ lane browser-viewport-answer (B-6dae ①): THE ROW CENSUS — every action the trace records and its kind (a new traced
//      action is named here first; `agent-viewport` joins as kind viewport, the daemon's raw `viewport` mirror stays an
//      untraced observation, so an agent's set is ONE row); the agent's own set through the REAL recorder: asked → got and
//      who ruled (a pin), ok false when it did not apply, never a fit and never folded (a fit on either side stays its own
//      run); CONTROL: a copy without the row ⇒ the recorder drops the agent's set.
//   ⑧ B-2449 (the owner's picture, 2026-12-02): A TARGET's WHY IS PLAIN WORDS — the box probe's failure (Node's «Command
//      failed: <the program's absolute path> --cdp ws://127.0.0.1:<port>/m/<token> get box …») was kept whole in the step's
//      record and drawn beside «succeeded»: `targetWhy` drops the echoed command line, every address with a scheme and every
//      absolute path (the CLI's own words after them stay); `positionOf` keeps it so, `positionText` shows a record stored
//      before the cure clean, and the REAL recorder serves such a record clean (its one index parser). CONTROLS: each of the
//      three roads planted back raw — red by name.
//   ⑨ THE RECORDER'S LANE (B-574d «browser record», 主开发 r15237 (5) / r15249 (2) / r15260) through the REAL recorder, the disk of
//      each world under the suite's hand (a call is held, refused, or costs a placed time): no synchronous write; the order on the
//      disk; a waiting picture answered from its bytes by the route; the pictures' bound over all browsers; a refused picture; a line
//      refused half way; the stop with steps waiting, with a disk that does not answer, inside its own five seconds; the slow line
//      once; Forget and Delete with steps waiting; the size sweep and the index's rewrite beside the lane. Each with its red copy.
//   ⑩ THE RECORD'S FIRST READ (B-574d, 主开发 r15273 (4) / r15310 (4)) through the REAL recorder and the REAL router, the reads of each
//      world under the suite's hand (held, or refused): no synchronous read of a list; what the browsers do meanwhile recorded once, in
//      its order, at its own instant; the pictures that wait inside the one bound; an ask meanwhile told «being read», one whose wait the
//      read beats answered; a stop meanwhile; an end whose start was not read; a list that cannot be read said by name to the asks that
//      cover it, one bad file that browser's alone, what is done then on the disk at the next start; half a line at a file's end; the
//      panel meanwhile. A red copy beside each lettered leg.
//   ⑪ THE PAGES MEANWHILE (主开发 r15321): the Actions pane, a tool card, the replay window (the shipped modules on a small page of this
//      suite) and the panel's two lines — the record's own sentence, asked again only while the reply says «being read», never by a
//      hidden or a closed page; a step pushed before the list came; a pane switched meanwhile. A red copy beside each lettered leg.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, deadPort, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const T = require('../src/browser-trace.js');
const BS = require('../src/browser-sessions.js');
const R = require('../src/server/browser-trace.js');

let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const quiet = { log() { }, warn() { } };
const MB = 1048576, DAY = 86400000, SEC = 1000;
const ROOT = scratch('browser-trace');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { fs.rmSync(ROOT, { recursive: true, force: true }); });
const M = mutantCopies('browser-trace', REPO);
const KA = 'bk-0000000a', KB = 'bk-0000000b', P1 = 'bp-00000001';
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const built = typeof T.fitCoalesceVerdict === 'function' && typeof T.foldFits === 'function' && typeof T.coalesceFits === 'function';
ok(verdictOf(built), 'the PURE fold exists (fitCoalesceVerdict / coalesceFits / foldFits in src/browser-trace.js)');

// ── the recorder world: a stub keeper + a fake bridge whose taps the suite pushes records into ──
function world(name) {
  const DATA = path.join(ROOT, name, 'data'); fs.mkdirSync(DATA, { recursive: true });
  const reg = { profiles: [{ id: P1, label: 'work', provider: 'chromium', dir: path.join(ROOT, name, 'p1'), record: false, host: null }], leases: [], browsers: { [P1]: { state: 'ready', pid: 1 } } };
  const fns = new Set();
  const keeper = { profile: (id) => reg.profiles.find((p) => p.id === id) || null, browserOf: (id) => reg.browsers[id] || null, leasesOn: (id) => reg.leases.filter((l) => l.profileId === id), _reg: () => reg, isEphemeral: () => false, onLease: (fn) => { fns.add(fn); return () => fns.delete(fn); }, addDigest: () => () => { }, list: () => ({ profiles: reg.profiles }), holdersFor: () => [] };
  const taps = new Map();
  const bridge = { _relays: new Map(), async tap(sessionId, ref, fn) { const key = `${sessionId}|${ref}`; taps.set(key, fn); this._relays.set(key, { key, sessionId, browserKey: sessionId === 's-b' ? KB : KA, target: { kind: 'attachment', profileId: P1 } }); return { ok: true, key, untap: () => taps.delete(key) }; }, broadcastTo() { return 1; } };
  const emit = (ev) => { const out = []; for (const f of fns) out.push(f(ev)); return Promise.all(out.filter(Boolean)); };
  const push = (key, msg) => { const fn = taps.get(key); if (!fn) throw new Error('no tap ' + key); fn(msg, JSON.stringify(msg), bridge._relays.get(key)); };
  return { DATA, reg, keeper, bridge, emit, push, taps };
}
let clock = 2000 * DAY;
const now = () => clock;
const settings = { 'browser.actionTrace': true };
const mkRecorder = (w, bc, Rmod = R, extra = {}) => Rmod.create({ dataDir: w.DATA, homeDir: path.join(ROOT, 'home'), keeper: w.keeper, bridge: w.bridge, serverSetting: (k) => settings[k], broadcast: (m) => bc.push(m), log: quiet, now, sweepEveryMs: 0, execFileImpl: (c, a, o, cb) => setTimeout(() => cb(null, '', ''), 1), ...extra });
const jpeg = (tag, size = 0) => Buffer.from('JPEG-' + tag + (size ? '-' + 'x'.repeat(size) : '')).toString('base64');
let seq = 0;
/** One agent action on a tap: a frame before, the command, its result 10 ms later, a frame 500 ms after it. */
function action(w, key, id, { action = 'click', params = { x: 5, y: 6 } } = {}) {
  w.push(key, { type: 'frame', seq: ++seq, data: jpeg(id + 'b'), metadata: { deviceWidth: 800, deviceHeight: 600 } });
  w.push(key, { type: 'command', id, action, params });
  clock += 10; w.push(key, { type: 'result', id, action, data: {} });
  clock += 500; w.push(key, { type: 'frame', seq: ++seq, data: jpeg(id + 'a'), metadata: { deviceWidth: 800, deviceHeight: 600 } });
}
/** The live view's own re-fit as the bridge taps it (src/server/browser-stream.js tapOwnSet): ONE command + result pair, then the reflowed frame. */
function fit(w, key, id, width, height, { why = 'fit', afterBytes = 3000 } = {}) {
  const params = { width, height, why };
  w.push(key, { type: 'command', action: 'viewer-fit', id, params, timestamp: 0 });
  w.push(key, { type: 'result', action: 'viewer-fit', id, success: true, data: { ...params }, timestamp: 0 });
  clock += 500; w.push(key, { type: 'frame', seq: ++seq, data: jpeg(id + 'a', afterBytes), metadata: { deviceWidth: width, deviceHeight: height } });
}
const filesOf = (w, scope = P1) => { try { return fs.readdirSync(path.join(w.DATA, 'browser-trace', scope)); } catch { return []; } };
const indexLines = (w, scope = P1) => { try { return fs.readFileSync(path.join(w.DATA, 'browser-trace', scope, 'index.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const isFit = (e) => e && e.action === 'viewer-fit';
/** The production census's shape: 157 agent actions with 10 fit storms (37 fits) between them. */
const STORMS = [4, 3, 5, 3, 4, 3, 5, 4, 3, 3];
const STORM_AT = [10, 25, 40, 55, 70, 85, 100, 115, 130, 145];
async function flood(w, key) {
  let fits = 0, acts = 0;
  for (let i = 0; i < 157; i++) {
    action(w, key, `c${i}`, i % 7 === 3 ? { action: 'navigate', params: { url: `https://shop.example/p/${i}` } } : {});
    acts++;
    clock += 3 * SEC;
    const s = STORM_AT.indexOf(i);
    if (s >= 0) {
      for (let k = 0; k < STORMS[s]; k++) { fit(w, key, `f${fits}`, 1000 + fits, 900, { afterBytes: 3000 }); fits++; clock += 2 * SEC; } // a drag: one re-fit every 2.5 s
      clock += 3 * SEC;
    }
  }
  return { fits, acts };
}

// ═══ ① PURE: the coalesce verdict and the merge ═══════════════════════════════
console.log('— ① the coalesce verdict: same browser within 10 s ⇒ replaced; another action between ⇒ a new run; another browser ⇒ never');
if (built) {
  const prev = { id: 'tr-000000000001', action: 'viewer-fit', at: 1000, lastAt: 1000, n: 1, browserKey: KA, scope: P1, profileId: P1, before: { file: 'tr-000000000001-before.jpg', bytes: 10 }, after: { file: 'tr-000000000001-after.jpg', bytes: 20 }, params: { width: 1000, height: 900, why: 'fit' }, position: { kind: 'viewport', width: 1000, height: 900, why: 'fit' }, text: 'live view: set viewport 1000 900 (fit)', browserSession: 'bs-00000001' };
  const next = { id: 'tr-000000000002', action: 'viewer-fit', at: 1000 + 4 * SEC, browserKey: KA, scope: P1, profileId: P1, before: { file: 'tr-000000000002-before.jpg', bytes: 11 }, after: { file: 'tr-000000000002-after.jpg', bytes: 22 }, params: { width: 1072, height: 907, why: 'fit' }, position: { kind: 'viewport', width: 1072, height: 907, why: 'fit' }, text: 'live view: set viewport 1072 907 (fit)', ok: true, browserSession: 'bs-00000001' };
  const V = (p, n, o) => T.fitCoalesceVerdict(p, n, o);
  ok(T.FIT_COALESCE_MS === 10 * SEC, `FIT_COALESCE_MS is 10 s (${T.FIT_COALESCE_MS})`);
  ok(V(prev, next).coalesce === true, 'the same browser + scope, 4 s after the last fit ⇒ coalesce');
  ok(V(prev, { ...next, at: 1000 + 10 * SEC }).coalesce === true && V(prev, { ...next, at: 1000 + 10 * SEC + 1 }).coalesce === false, 'exactly 10 s still coalesces; 10 s + 1 ms starts a new run');
  ok(V({ ...prev, lastAt: 1000 + 8 * SEC }, { ...next, at: 1000 + 15 * SEC }).coalesce === true, 'the window is measured from the run\'s LAST fit (`lastAt`), not its first — a long drag stays one row');
  ok(V(prev, next, { between: { action: 'click', id: 'c1', at: 1000 + 2 * SEC } }).coalesce === false && verdictOf(/click/.test(V(prev, next, { between: { action: 'click', id: 'c1', at: 1000 + 2 * SEC } }).why)), 'a traced action between the two fits ⇒ a new run (the reflow between two agent actions stays its own row), named');
  ok(V(prev, { ...next, browserKey: KB }).coalesce === false && V(prev, { ...next, scope: 'ephemeral', profileId: null }).coalesce === false, 'another browser (key) or another scope ⇒ never');
  ok(V(null, next).coalesce === false && V({ ...prev, action: 'click' }, next).coalesce === false && V(prev, { ...next, action: 'click' }).coalesce === false, 'no previous fit / a previous click / a next click ⇒ never');
  ok(V(prev, next, { coalesceMs: 3 * SEC }).coalesce === false, 'the window is a parameter (3 s ⇒ 4 s apart is a new run)');
  const m = T.coalesceFits(prev, next);
  ok(m.id === prev.id && m.at === prev.at && m.lastAt === next.at && m.n === 2 && m.before.file === prev.before.file && m.after.file === next.after.file && m.afterSame === false && m.params.width === 1072 && m.position.width === 1072 && m.text === next.text && m.ok === true && m.browserSession === 'bs-00000001', 'the merge keeps the FIRST id / at / before frame / session, takes the LAST geometry / text / result / after frame, counts n, stamps lastAt', m);
  ok(T.coalesceFits({ ...m }, { ...next, id: 'tr-000000000003', at: 1000 + 7 * SEC }).n === 3 && T.coalesceFits(prev, { ...next, after: null }).after.file === prev.after.file, 'n accumulates over a run; a fit with no new after frame keeps the run\'s');
  ok(BS.FIT_ACTION === T.FIT_ACTION && T.FIT_ACTION === 'viewer-fit', 'browser-sessions.js (imports nothing) spells the fit action exactly as browser-trace.js does');
  ok(gateOf(T.isFitEntry(prev)) && !T.isFitEntry({ action: 'click' }) && !T.isFitEntry({ action: 'viewport', kind: 'viewport' }) && T.fitCount(m) === 2 && T.fitCount({ action: 'click' }) === 0, 'isFitEntry names only the live view\'s `viewer-fit` (the agent\'s own `viewport` verb is not one); fitCount reads n');
}

// ═══ ② PURE: the fold and the counts ═══════════════════════════════════════════
console.log('— ② foldFits: consecutive fits are ONE row; a click between splits; expand undoes; the counts exclude fits');
if (built) {
  const e = (id, at, x = {}) => ({ id, at, action: 'click', ok: true, ...x });
  const f = (id, at, w, x = {}) => ({ id, at, lastAt: at, n: 1, action: 'viewer-fit', ok: true, params: { width: w, height: 900, why: 'fit' }, position: { kind: 'viewport', width: w, height: 900, why: 'fit' }, text: `live view: set viewport ${w} 900 (fit)`, ...x });
  const list = [e('tr-0000000000c1', 1000), f('tr-0000000000f1', 2000, 1000), f('tr-0000000000f2', 3000, 1010, { n: 3, lastAt: 6000 }), e('tr-0000000000c2', 7000, { ok: false }), f('tr-0000000000f3', 8000, 1072), e('tr-0000000000c3', 9000)];
  const rows = T.foldFits(list);
  ok(rows.length === 5 && rows.map((r) => r.kind).join() === 'entry,fits,entry,fits,entry', `two consecutive fits fold into ONE row, a click between keeps two runs apart (${rows.map((r) => r.kind).join(' ')})`);
  const run = rows[1];
  ok(run.id === 'tr-0000000000f1' && run.n === 4 && run.at === 2000 && run.lastAt === 6000 && run.last.id === 'tr-0000000000f2' && run.entries.length === 2 && run.last.position.width === 1010, 'the fold row is keyed by its FIRST fit, counts every coalesced fit (1 + 3), spans first at → last lastAt, names the LAST geometry', run);
  const ex = T.foldFits(list, { expand: true });
  ok(ex.length === 6 && gateOf(ex.every((r) => r.kind === 'entry')) && ex.filter((r) => r.fit).length === 3, 'expand: every fit is its own row, marked `fit`');
  ok(T.foldFits([]).length === 0 && T.foldFits(null).length === 0 && T.foldFits([f('tr-0000000000f9', 1, 5)]).length === 1 && T.foldFits([f('tr-0000000000f9', 1, 5)])[0].kind === 'fits', 'an empty list folds to nothing; a lone fit is a fits row of one');
  ok(T.visibleEntries(rows).map((x) => x.id).join() === 'tr-0000000000c1,tr-0000000000f2,tr-0000000000c2,tr-0000000000f3,tr-0000000000c3', 'visibleEntries: the agent actions and the LAST fit of each run (what the dialog steps through)');
  const s = T.traceSummary(list);
  ok(s.n === 3 && s.failed === 1 && s.fits === 5 && s.first === 1000 && s.last === 9000, `traceSummary: n counts agent actions (3), failed theirs (1), fits beside them (5 = 1 + 3 + 1) — never in n (${JSON.stringify(s)})`);
  const d = T.scopeDigest([...list.map((x) => ({ ...x, before: { bytes: 10 }, after: { bytes: 20 } }))]);
  ok(d.n === 3 && d.fits === 5 && d.bytes === 180 && d.fitBytes === 90 && d.last === 9000, `scopeDigest: n = agent actions, fits beside, fitBytes = the fits' frames (${JSON.stringify(d)})`);
  // the session count excludes fits too (the end card's "N actions")
  const ss = BS.pairSessions({ markers: [BS.markerFor({ phase: 'start', id: 'bs-00000001', browserKey: KA, profileId: P1, at: 500 })], entries: list.map((x) => ({ ...x, browserKey: KA, profileId: P1, browserSession: 'bs-00000001' })), now: 10000 });
  ok(ss.length === 1 && ss[0].count === 3 && ss[0].fits === 5, `pairSessions: a session counts its agent actions (3) and its fits beside (5) (${ss[0].count} / ${ss[0].fits})`);
}

// ═══ ③ THE FLOOD through the real recorder ═══════════════════════════════════════
console.log('— ③ the flood: 157 agent actions + 37 fits in 10 storms through the REAL recorder');
const w1 = world('w1');
const bc1 = [];
const tr1 = mkRecorder(w1, bc1);
tr1.install();
w1.reg.leases.push({ profileId: P1, browserKey: KA, sessionId: 's-a' });
await w1.emit({ kind: 'attach', browserKey: KA, profileId: P1, sessionId: 's-a' });
const K1 = `s-a|${P1}`;
{
  const { fits, acts } = await flood(w1, K1);
  const all = tr1.list({ profileId: P1, limit: 1000 });
  const fitRows = all.filter(isFit);
  await tr1.whenWritten();   // B-574d: the files are written by the recorder's lane, off the loop — read once it is done
  const files = filesOf(w1);
  const fitAfterFiles = files.filter((f) => /^tr-[0-9a-f]{12}-after/.test(f) && fitRows.some((e) => e.after && e.after.file === f));
  const fitBytes = fitRows.reduce((n, e) => n + T.entryFrameBytes(e), 0);
  const allJpg = files.filter((f) => f.endsWith('.jpg'));
  console.log(`  census: ${all.length} entries (${acts} agent actions + ${fits} fits pushed) — ${fitRows.length} fit rows carrying ${fitRows.reduce((n, e) => n + (e.n || 1), 0)} fits; ${allJpg.length} frame files on disk, ${fitAfterFiles.length} of them fit after-frames (${Math.round(fitBytes / 1024)} KB of fit frames)`);
  ok(acts === 157 && fits === 37, 'the synthetic trace has the census\'s shape (157 agent actions, 37 fits in 10 storms)');
  ok(all.filter((e) => !isFit(e)).length === 157, 'every agent action is its own entry (157)');
  ok(fitRows.length === STORMS.length, `the 37 fits land as ${STORMS.length} rows — one per storm (${fitRows.length})`);
  ok(fitRows.map((e) => e.n).join() === STORMS.join(), `each row counts its storm's fits: n = ${STORMS.join(',')} (${fitRows.map((e) => e.n).join(',')})`);
  const r0 = fitRows[0];
  ok(gateOf(r0) && r0.n === 4 && r0.lastAt > r0.at && r0.lastAt - r0.at === 3 * 2500 && r0.params.width === 1003 && r0.position.width === 1003 && verdictOf(/set viewport 1003 900/.test(r0.text)), `a row keeps the FIRST at and the LAST geometry (at → lastAt = ${r0 && (r0.lastAt - r0.at)} ms; ${r0 && r0.text})`);
  ok(gateOf(r0) && gateOf(r0.before) && gateOf(r0.before.file) && gateOf(r0.after) && gateOf(r0.after.file) && r0.after.file !== r0.before.file && gateOf(files.includes(r0.before.file)) && gateOf(files.includes(r0.after.file)) && verdictOf(Buffer.from(fs.readFileSync(path.join(w1.DATA, 'browser-trace', P1, r0.after.file))).toString().startsWith('JPEG-f3a')), 'the row\'s before frame is the FIRST fit\'s, its after frame the LAST fit\'s, both on disk');
  ok(allJpg.length === 157 * 2 + STORMS.length * 2, `every superseded fit frame is gone at once: ${allJpg.length} frame files = 157 × 2 agent frames + ${STORMS.length} × 2 fit frames (never left for the sweep)`);
  const lines = indexLines(w1);
  ok(lines.length === 157 + 37 && new Set(lines.map((l) => l.id)).size === 157 + STORMS.length, `the index stays APPEND-ONLY: ${lines.length} lines (one per fit landed), ${new Set(lines.map((l) => l.id)).size} ids — a later line under the same id supersedes the earlier`);
  // a fresh recorder over the same directory folds the file at load: the same entries, the same counts
  const tr1b = mkRecorder(w1, []);
  const all2 = tr1b.list({ profileId: P1, limit: 1000 });
  ok(all2.length === all.length && all2.filter(isFit).map((e) => e.id + ':' + e.n).join() === fitRows.map((e) => e.id + ':' + e.n).join(), 'a reload folds the index: the same 167 entries, each fit row once with its count');
  ok(JSON.parse(fs.readFileSync(path.join(w1.DATA, 'browser-trace', P1, r0.id + '.json'), 'utf8')).n === 4, 'the entry\'s own <id>.json is rewritten with the run');
  // the stream + the broadcast carry the replaced row under its id
  const appended = bc1.filter((m) => m.type === 'browser-trace-appended' && m.entry && m.entry.action === 'viewer-fit');
  ok(appended.length === 37 && appended.filter((m) => m.entry.replaced).length === 37 - STORMS.length && appended.filter((m) => m.entry.id === r0.id).length === 4 && appended.filter((m) => m.entry.id === r0.id).pop().entry.n === 4, 'every fit is broadcast (37); a coalesced one rides as `replaced` under the run\'s id with its count (the clients patch the row in place)');
  // the session counts agent actions; the fits ride beside
  const ss = tr1.sessions({ browserKey: KA });
  ok(ss.length === 1 && ss[0].count === 157 && ss[0].fits === 37, `the session counts 157 agent actions, 37 fits beside (${ss[0] && ss[0].count} / ${ss[0] && ss[0].fits})`);
  // a fit after a click starts a new run; a fit 11 s after the last starts a new run; one 9 s after does not
  const n0 = tr1.list({ profileId: P1, limit: 1000 }).filter(isFit).length;
  clock += 30 * SEC;
  fit(w1, K1, 'g1', 1100, 800); clock += 9 * SEC;
  fit(w1, K1, 'g2', 1101, 800); clock += 11 * SEC;
  fit(w1, K1, 'g3', 1102, 800); clock += SEC;
  action(w1, K1, 'c-between'); clock += SEC;
  fit(w1, K1, 'g4', 1103, 800);
  const later = tr1.list({ profileId: P1, limit: 1000 }).filter(isFit).slice(n0);
  ok(later.length === 3 && later.map((e) => e.n).join() === '2,1,1' && later[0].params.width === 1101 && later[1].params.width === 1102 && later[2].params.width === 1103, `9 s after the last ⇒ the same run (n 2); 11 s after ⇒ a new run; a click between ⇒ a new run (${later.map((e) => e.n).join(',')})`);
  // an agent action right after a storm does not inherit anything (its own before frame, no n)
  const c = tr1.list({ profileId: P1, limit: 1000 }).find((e) => e.id && !isFit(e) && e.at > later[1].at);
  ok(gateOf(c) && c.n === undefined && c.lastAt === undefined, 'an agent action carries no n / lastAt');
  // the session's end marker counts agent actions only
  await w1.emit({ kind: 'detach', browserKey: KA, profileId: P1, sessionId: 's-a' });
  await tr1.whenWritten();
  const ms = fs.readFileSync(path.join(w1.DATA, 'browser-trace', P1, BS.MARKERS_FILE), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  ok(ms[ms.length - 1].phase === 'end' && ms[ms.length - 1].count === 158, `the end marker counts the agent actions (158), never the fits (${ms[ms.length - 1].count})`);
}

// ═══ ④ retention: fit frames go FIRST; the usage reports them beside ═══════════════
console.log('— ④ the size sweep drops page-size frames first; usage / housekeeping report fit bytes beside');
if (built) {
  const sess = (id, startAt, open, list) => ({ id, startAt, open, entries: list.map(([eid, at, fb, fit]) => ({ id: eid, at, frameBytes: fb, listBytes: 100, fit: !!fit })) });
  // an old closed session of agent frames (300 MB), a newer one holding 200 MB of fit frames + 100 MB of agent frames; limit 400 MB
  const scopes = [{ key: P1, sessions: [sess('bs-00000001', 1000, false, [['tr-0000000000a1', 1000, 150 * MB], ['tr-0000000000a2', 2000, 150 * MB]]), sess('bs-00000002', 5000, false, [['tr-0000000000f1', 5000, 100 * MB, true], ['tr-0000000000b1', 6000, 100 * MB], ['tr-0000000000f2', 7000, 100 * MB, true]])] }];
  const plan = T.traceSizePlan({ scopes, bytesPerScope: 400 * MB + 1000 }); // (+ the five 100-byte list lines)
  ok(plan.removeFrames.map((r) => r.id).join() === 'tr-0000000000f1,tr-0000000000f2' && gateOf(plan.removeFrames.every((r) => /page-size frames go first/.test(r.why))) && plan.bytesRemoved === 200 * MB, `over by 100 MB: the two fit frames go FIRST (oldest fit first), the agent frames of the oldest session stay (${plan.removeFrames.map((r) => r.id).join(' ')})`);
  ok(plan.kept[0].used <= 400 * MB + 1000 && plan.kept[0].fitFrameBytes === 0 && plan.kept[0].frameBytes === 400 * MB, 'after the pass the scope fits; its kept fit frames are 0, the agent frames whole');
  const plan2 = T.traceSizePlan({ scopes, bytesPerScope: 250 * MB });
  ok(plan2.removeFrames.map((r) => r.id).join() === 'tr-0000000000f1,tr-0000000000f2,tr-0000000000a1,tr-0000000000a2' && verdictOf(/oldest session's frames go first/.test(plan2.removeFrames[2].why)), 'still over after every fit frame ⇒ the old rule (the oldest session\'s frames, whole)');
  const plan3 = T.traceSizePlan({ scopes, bytesPerScope: 1024 * MB });
  ok(plan3.removeFrames.length === 0 && plan3.kept[0].fitFrameBytes === 200 * MB, 'under the limit nothing goes; the kept row names the fit frames it holds (200 MB)');
  // the recorder's usage and housekeeping over the flood
  const u = tr1.usageOf(P1);
  const fitRows = tr1.list({ profileId: P1, limit: 1000 }).filter(isFit);
  const fitB = fitRows.reduce((n, e) => n + T.entryFrameBytes(e) + T.entryListBytes(e), 0);
  ok(u.fitBytes === fitB && u.used + u.fitBytes === u.total && u.total === u.frameBytes + u.listBytes && u.limit === 1024 * MB, `usageOf: used = the agent actions' bytes, fitBytes beside (${Math.round(u.fitBytes / 1024)} KB), total = both`, u);
  const hk = await tr1.housekeeping();
  const row = hk.profiles.find((r) => r.id === P1);
  ok(gateOf(row) && row.trace.n === 158 && row.trace.fits === 41 && row.trace.fitBytes === fitB && row.trace.used === u.used, `housekeeping: the row counts 158 agent actions, 41 fits beside (37 + the 4 of the run legs), and their bytes separately (${row && row.trace.fits} / ${row && Math.round(row.trace.fitBytes / 1024)} KB)`);
  // the sweep over real files: a limit just under the total takes fit frames first
  const w3 = world('w3');
  const tr3 = mkRecorder(w3, []);
  tr3.install();
  w3.reg.leases.push({ profileId: P1, browserKey: KA, sessionId: 's-a' });
  await w3.emit({ kind: 'attach', browserKey: KA, profileId: P1, sessionId: 's-a' });
  const K3 = `s-a|${P1}`;
  action(w3, K3, 'a1'); clock += 20 * SEC; fit(w3, K3, 'f1', 900, 700, { afterBytes: 200 }); clock += 20 * SEC; action(w3, K3, 'a2'); clock += 20 * SEC; fit(w3, K3, 'f2', 901, 700, { afterBytes: 200 });
  const u3 = tr3.usageOf(P1);
  const limitUnderTotal = u3.total - 50; // (the limit's floor is 64 MB — a sweep over a 1 KB index is driven through the PURE plan over the real index)
  const plan4 = T.traceSizePlan({ scopes: [{ key: P1, sessions: [{ id: 'x', startAt: 1, open: true, entries: tr3.list({ profileId: P1, limit: 100 }).map((e) => ({ id: e.id, at: e.at, frameBytes: T.entryFrameBytes(e), listBytes: T.entryListBytes(e), fit: isFit(e) })) }] }], bytesPerScope: limitUnderTotal });
  ok(plan4.removeFrames.length >= 1 && verdictOf(plan4.removeFrames.every((r) => isFit(tr3.list({ profileId: P1, limit: 100 }).find((e) => e.id === r.id)))), `over the limit by 50 bytes on a real index: the plan names fit frames only (${plan4.removeFrames.map((r) => r.id).join(' ')})`);
  tr3.shutdown();
}

// ═══ row B-8b15 (主开发 r8201 (7)): THE STEP's COVER through the REAL recorder — a press the hub did not judge carries the hub's note
// (its verb, ≤ 15 s, the next command only); the hub's own step of a press it refused carries «covered» and says so; a press with no
// note carries nothing; PURE entryFor keeps the field CLOSED; the steps window says the covered words, never «failed» ═══
console.log('— row B-8b15: the step\'s cover — the not-judged note, the refused step, the closed field, the window\'s words');
{
  const wc = world('cover'); const trc = mkRecorder(wc, []); trc.install();
  wc.reg.leases.push({ profileId: P1, browserKey: KA, sessionId: 's-a' });
  await wc.emit({ kind: 'attach', browserKey: KA, profileId: P1, sessionId: 's-a' });
  const KC = `s-a|${P1}`;
  wc.push(KC, { type: 'cover-note', action: 'click', cover: { state: 'not_judged', why: 'scrolled', ms: 4 } });
  action(wc, KC, 'cv1');                                                       // the driver's press the note was for
  action(wc, KC, 'cv2');                                                       // the next press: no note left for it
  wc.push(KC, { type: 'cover-note', action: 'click', cover: { state: 'not_judged', why: 'ancestor', ms: 2 } });
  clock += 16 * SEC; action(wc, KC, 'cv3');                                   // a note older than 15 s is not this press's
  wc.push(KC, { type: 'command', id: 'r-vs-cover-1', action: 'click', params: { x: 5, y: 6 }, cover: { state: 'covered', role: 'dialog', ms: 7 } });
  clock += 10; wc.push(KC, { type: 'result', id: 'r-vs-cover-1', action: 'click', success: false, error: 'covered — not pressed' });
  clock += 500; wc.push(KC, { type: 'frame', seq: ++seq, data: jpeg('cvha'), metadata: { deviceWidth: 800, deviceHeight: 600 } });
  const clicksC = trc.list({ profileId: P1, limit: 100 }).filter((e) => e.action === 'click').sort((a, b) => a.at - b.at);
  const covers = clicksC.map((e) => (e.cover ? `${e.cover.state}:${e.cover.role || e.cover.why}` : '-'));
  ok(clicksC.length === 4 && JSON.stringify(covers) === JSON.stringify(['not_judged:scrolled', '-', '-', 'covered:dialog']) && clicksC[3].ok === false,
    'row B-8b15: the REAL recorder — a not-judged press carries the hub\'s note (its reason), the next press none, a note older than 15 s none; the hub\'s own step of a refused press carries «covered» with its role', covers);
  trc.shutdown();
  const ent = (cover) => T.entryFor({ cover, id: 'tr-000000000001', at: 1, command: { action: 'click', params: {} }, result: { success: false }, position: null });
  ok(JSON.stringify(ent({ state: 'covered', role: 'dialog', why: 'x', ms: 7.4, page: '<b>x</b>' }).cover) === JSON.stringify({ state: 'covered', role: 'dialog', why: null, ms: 7 })
    && JSON.stringify(ent({ state: 'not_judged', why: '<script>' }).cover) === JSON.stringify({ state: 'not_judged', role: null, why: null, ms: null }) && ent({ state: 'clear', ms: 3 }).cover === undefined && ent(null).cover === undefined,
    'row B-8b15: PURE entryFor keeps the cover CLOSED — a state, a role word, a reason word, a time; a page\'s string never passes; a clear press carries nothing');
  const viewC = fs.readFileSync(path.join(REPO, 'src/lib/browser-trace-view.js'), 'utf8');
  ok(viewC.includes("  if (e.cover && e.cover.state === 'covered') return t(cw);") && viewC.includes("  const note = cw ? ` · ${t(cw)}` : '';") && viewC.includes("const coveredClass = (e) => (e && e.cover && e.cover.state === 'covered' ? ' covered' : '');"),
    'row B-8b15: the steps window says a refused press in its own words (never «failed») and a not-judged one\'s note beside its outcome; the covered row, thumbnail and mark drawn apart (pinned)');
}

// ═══ ⑤ patched-copy CONTROLS, one per rule ═══════════════════════════════════════
console.log('— ⑤ controls: each rule\'s patched copy goes red by name');
if (built) {
  const src = read('src/browser-trace.js');
  // (a) a verdict blind to the action between
  const a = editAnchor(src, "if (between && between.action !== FIT_ACTION) return { coalesce: false, why: `another action between (${between.action})` };", '', "src/browser-trace.js");
  ok(a !== src, 'control (a) patched: the between-action rule removed');
  const Ta = M.load('src/browser-trace.js', a, 'no-between');
  ok(Ta.fitCoalesceVerdict({ id: 'tr-000000000001', action: 'viewer-fit', at: 1000, browserKey: KA, scope: P1 }, { action: 'viewer-fit', at: 3000, browserKey: KA, scope: P1 }, { between: { action: 'click' } }).coalesce === true, 'control (a): the copy coalesces across a click (① would be red)');
  // (b) a fold that never folds
  const b = editAnchor(src, 'if (run) { run.entries.push(e);', 'if (false) { run.entries.push(e);', "src/browser-trace.js");
  ok(b !== src, 'control (b) patched: the fold never joins a run');
  const Tb = M.load('src/browser-trace.js', b, 'no-fold');
  ok(Tb.foldFits([{ id: 'tr-0000000000f1', at: 1, action: 'viewer-fit' }, { id: 'tr-0000000000f2', at: 2, action: 'viewer-fit' }]).length === 2, 'control (b): two consecutive fits stay two rows (② would be red)');
  // (c) a plan without the fit-first pass
  const c = editAnchor(src, /for \(const \{ s, e \} of fitsFirst\) \{[\s\S]*?\n    \}\n/, '', "src/browser-trace.js");
  ok(c !== src, 'control (c) patched: the fit-first pass removed');
  const Tc = M.load('src/browser-trace.js', c, 'no-fit-first');
  const sess = (id, startAt, open, list) => ({ id, startAt, open, entries: list.map(([eid, at, fb, fit]) => ({ id: eid, at, frameBytes: fb, listBytes: 100, fit: !!fit })) });
  const pc = Tc.traceSizePlan({ scopes: [{ key: P1, sessions: [sess('bs-00000001', 1000, false, [['tr-0000000000a1', 1000, 150 * MB]]), sess('bs-00000002', 5000, false, [['tr-0000000000f1', 5000, 100 * MB, true]])] }], bytesPerScope: 200 * MB });
  ok(gateOf(pc.removeFrames.length) && pc.removeFrames[0].id === 'tr-0000000000a1', 'control (c): the copy takes the oldest session\'s agent frames before the fit frames (④ would be red)');
  // (d) a recorder that leaves the superseded after frame on disk
  const rsrc = read('src/server/browser-trace.js');
  const d = editAnchor(rsrc, "if (outOf && !laneStopped) {", "if (false) {", "src/server/browser-trace.js");
  ok(d !== rsrc, 'control (d) patched: the superseded after frame is not unlinked');
  const Rd = M.load('src/server/browser-trace.js', d, 'keep-superseded');
  const wd = world('wd');
  const trd = mkRecorder(wd, [], Rd);
  trd.install();
  wd.reg.leases.push({ profileId: P1, browserKey: KA, sessionId: 's-a' });
  await wd.emit({ kind: 'attach', browserKey: KA, profileId: P1, sessionId: 's-a' });
  fit(wd, `s-a|${P1}`, 'd1', 900, 700); clock += 2 * SEC; fit(wd, `s-a|${P1}`, 'd2', 901, 700); clock += 2 * SEC; fit(wd, `s-a|${P1}`, 'd3', 902, 700);
  await trd.whenWritten();
  const dj = filesOf(wd).filter((f) => f.endsWith('.jpg'));
  // the same three fits through the REAL recorder: one row, ONE frame file (a run that began before any frame has no before)
  const wr = world('wr');
  const trr = mkRecorder(wr, []);
  trr.install();
  wr.reg.leases.push({ profileId: P1, browserKey: KA, sessionId: 's-a' });
  await wr.emit({ kind: 'attach', browserKey: KA, profileId: P1, sessionId: 's-a' });
  fit(wr, `s-a|${P1}`, 'd1', 900, 700); clock += 2 * SEC; fit(wr, `s-a|${P1}`, 'd2', 901, 700); clock += 2 * SEC; fit(wr, `s-a|${P1}`, 'd3', 902, 700);
  await trr.whenWritten();
  const rj = filesOf(wr).filter((f) => f.endsWith('.jpg'));
  ok(trr.list({ profileId: P1 }).length === 1 && rj.length === 1 && trd.list({ profileId: P1 }).length === 1 && dj.length === 3, `control (d): the copy keeps one row but ${dj.length} frame files (the real recorder: ${rj.length}) — the superseded after frames stayed (③ would be red)`);
  trr.shutdown();
  trd.shutdown();
  ok(M.files.length === 4 && verdictOf(M.files.every((f) => !f.startsWith(path.join(REPO, 'src')))), 'the four copies live in the scratch dir, never in src/');
}

// ═══ ⑥ wiring pins ═══════════════════════════════════════════════════════════════
console.log('— ⑥ wiring: the surfaces fold, the route sums, the bridge bounds its storm, the words exist');
{
  const view = read('src/lib/browser-trace-view.js'), replay = read('src/lib/browser-replay-window.js'), route = read('src/routes/browser-trace.js'), bridge = read('src/server/browser-stream.js'), live = read('src/lib/browser-live-window.js');
  ok(gateOf(/foldFits/.test(view)) && verdictOf(/foldFits\(st\.entries, \{ expand: /.test(view)), 'the Actions pane (createTraceTimeline) draws foldFits rows (expand = the toggle)');
  ok(gateOf(/const s = traceSummary\(entries\)/.test(view)) && gateOf(/s\.fits/.test(view)) && verdictOf(/renderTraceStrip\(strip, entries, \{ expand:/.test(view)), 'the tool card\'s count reads traceSummary (fits beside, never in n) and its strip folds');
  ok(gateOf(/foldFits\(st\.entries, \{ expand: showFitsPref\(\) \}\)/.test(replay)) && verdictOf(/brp-tick/.test(replay)), 'the replay folds fits into a thin tick between steps (a step only with the toggle on)');
  ok(verdictOf(/summary: T\.traceSummary\(entries\)/.test(route)), 'GET /api/browser/actions answers `summary` (n / failed / fits)');
  ok(gateOf(/export function showFitsPref\(\)/.test(view)) && gateOf(/export function fitsToggle\(/.test(view)) && gateOf(/localStorage/.test(view)) && verdictOf(/SHOW_FITS_KEY = 'vibespace\.browserTrace\.showFits'/.test(view)), 'ONE per-device preference (localStorage) read by every surface; ONE toggle builder');
  ok(gateOf(/const lab = el\('label', 'browser-trace-fits-toggle'\)/.test(view)) && verdictOf(/lab\.append\(cb, document\.createTextNode\(' ' \+ t\('Show page-size changes'\)\)\)/.test(view)), 'the toggle is a <label> wrapping its checkbox with the words (test-ax-paint: a control has a name)');
  ok(gateOf(/'page-size frames: \{size\}'/.test(view)) && verdictOf(/bprof-trace-fits/.test(view)), 'the Agent browser panel prints the fit bytes beside the row\'s {used} of {size}');
  ok(gateOf(/timeline\.count\(\)/.test(live)) && verdictOf(/count: \(\) => st\.entries\.filter\(\(e\) => !isFitEntry\(e\)\)\.length/.test(view)), 'the live view\'s "Actions (N)" counts agent actions');
  // F4: the bridge's own fit storm is bounded upstream — pinned, not rebuilt (lane S4's scheduler)
  ok(verdictOf(/function scheduleFit\(relay, why, \{ force = false, delay = FIT\.FIT_DEBOUNCE_MS \} = \{\}\) \{[\s\S]*?if \(relay\.fitTimer\) clearTimeout\(relay\.fitTimer\);/.test(bridge)), 'F4 (pinned): scheduleFit re-arms ONE timer per relay — a burst of pane reports is one fit');
  ok(gateOf(/if \(relay\.fitBusy\) \{ relay\.fitAgain = why; return; \}/.test(bridge)) && verdictOf(/if \(relay\.fitAgain\) \{ const w = relay\.fitAgain; relay\.fitAgain = null; scheduleFit\(relay, w, \{ delay: 0 \}\); \}/.test(bridge)), 'F4 (pinned): runFit parks a fit asked while one is in flight (`fitAgain`) and runs it ONCE after — the latest geometry wins (the verdict reads the live `fits` map)');
  ok(verdictOf(/const v = FIT\.fitVerdict\(\{ fits: \[\.\.\.relay\.fits\.values\(\)\]/.test(bridge)), 'F4 (pinned): the fit that runs reads the CURRENT pane sizes, never the ones it was scheduled with');
  // the words, in zh and ja
  const zh = (await import('../src/lib/i18n-zh.js')).default, ja = (await import('../src/lib/i18n-ja.js')).default;
  const keys = ['Show page-size changes', 'Live view fitted ×{n} · {size} (last)', 'Live view fitted · {size}', '{n} page-size change(s)', 'page-size frames: {size}', 'Every resize or move of the live view fits the page to it and is recorded. Off: consecutive page-size changes are one dim row. On: each is its own row with its frames.', '{n} page-size change(s) between {from} and {to} — the live view was resized or moved and the page fitted to it; click for the last one.'];
  const miss = keys.filter((k) => !zh[k] || !ja[k]);
  ok(miss.length === 0, `every new word has zh + ja (${miss.join(' | ') || 'all present'})`);
  ok(gateOf(/实时视图/.test(zh['Live view fitted ×{n} · {size} (last)'] || '')) && verdictOf(/ライブビュー/.test(ja['Live view fitted ×{n} · {size} (last)'] || '')), 'the fold row names the live view in each language');
  const css = read('public/style.css');
  ok(gateOf(/\.browser-live-trace-row\.fits/.test(css)) && gateOf(/\.brp-tick/.test(css)) && gateOf(/\.browser-trace-row\.fits/.test(css)) && verdictOf(/\.browser-trace-fits-toggle/.test(css)), 'the dim fold rows, the replay tick and the toggle have their rules');
  const ci = read('scripts/ci.mjs');
  ok(verdictOf(/\{ name: 'test-browser-trace', tier: 'fast'/.test(ci)), 'ci.mjs carries this suite (fast)');
}

// ═══ ⑦ lane browser-viewport-answer: the agent's own set is ONE row (`agent-viewport`, kind viewport) ═══
console.log('— ⑦ the row census + the agent\'s own set viewport: one agent-viewport row (asked → got, ruled by), never folded');
{
  const ROWS = ['agent-viewport:viewport', 'back:navigation', 'check:target', 'click:target', 'dblclick:target', 'drag:target', 'fill:target', 'focus:target', 'forward:navigation',
    'goto:navigation', 'hover:target', 'keydown:keys', 'keyup:keys', 'mouseclick:point', 'mousedown:point', 'mousemove:point', 'mouseup:point', 'mousewheel:point', 'navigate:navigation',
    'open:navigation', 'permission:permission', 'press:keys', 'pushstate:navigation', 'reload:navigation', 'scroll:scroll', 'scrollintoview:target', 'select:target', 'type:target',
    'uncheck:target', 'upload:target', 'viewer-fit:viewport'];
  const rows = Object.entries(T.TRACED_ACTIONS).map(([a, k]) => `${a}:${k}`).sort();
  ok(rows.join(' ') === [...ROWS].sort().join(' '), `THE ROW CENSUS: ${rows.length} traced actions and their kinds — the agent's own set (agent-viewport → viewport) is one of them (${rows.filter((r) => !ROWS.includes(r)).join(', ') || 'no stray row'}; ${ROWS.filter((r) => !rows.includes(r)).join(', ') || 'none missing'})`);
  ok(T.AGENT_VIEWPORT_ACTION === 'agent-viewport' && T.classifyAction('agent-viewport') === 'viewport' && T.classifyAction('viewport') === null && !T.isTracedCommand({ type: 'command', id: 'v1', action: 'viewport' }), 'the agent\'s set is a traced row; the daemon\'s raw `viewport` mirror stays an untraced observation — one row per set, never two');
  const FIT = require('../src/browser-fit.js');
  const w7 = world('w7');
  const bc7 = [];
  const tr7 = mkRecorder(w7, bc7);
  tr7.install();
  w7.reg.leases.push({ profileId: P1, browserKey: KA, sessionId: 's-a' });
  await w7.emit({ kind: 'attach', browserKey: KA, profileId: P1, sessionId: 's-a' });
  const K7 = `s-a|${P1}`;
  // the bridge's tap shape (src/server/browser-stream.js tapAgentViewport): ONE command + result pair, then the page's frame
  const vp = (id, ans) => {
    const params = FIT.agentSetTraceParams(ans);
    w7.push(K7, { type: 'command', action: 'agent-viewport', id, params: { action: 'agent-viewport', id, ...params }, timestamp: 0 });
    w7.push(K7, { type: 'result', action: 'agent-viewport', id, success: ans.applied !== false, data: { ...params }, ...(ans.applied === false ? { error: ans.line } : {}), timestamp: 0 });
    clock += 500; w7.push(K7, { type: 'frame', seq: ++seq, data: jpeg(id + 'a'), metadata: { deviceWidth: 1280, deviceHeight: 720 } });
  };
  const asked = FIT.agentSetAsked(['set', 'viewport', '1280', '720']);
  fit(w7, K7, 'v-f1', 1200, 800); clock += SEC;
  vp('v-a1', FIT.agentSetAnswer({ asked, got: { width: 1920, height: 1080 }, ruling: FIT.agentSetRuling({ fixed: { w: 1920, h: 1080 }, fixedBy: 'user' }), ran: false })); clock += SEC;
  fit(w7, K7, 'v-f2', 1201, 800); clock += SEC;
  vp('v-a2', FIT.agentSetAnswer({ asked, got: { width: 1280, height: 720 } })); clock += SEC;
  vp('v-a3', FIT.agentSetAnswer({ asked: FIT.agentSetAsked(['set', 'device', 'iPhone 12']), got: { error: 'the page answered no layout viewport' } }));
  const all7 = tr7.list({ profileId: P1, limit: 100 });
  const ag = all7.filter((e) => e.action === 'agent-viewport');
  ok(ag.length === 3 && verdictOf(ag.every((e) => e.kind === 'viewport' && !T.isFitEntry(e) && e.n === undefined)), 'the agent\'s three sets are three rows of kind viewport — never a fit, never folded', JSON.stringify(ag.map((e) => [e.action, e.kind, e.n])));
  ok(gateOf(ag[0]) && ag[0].ok === false && ag[0].text === 'vibespace-browser set viewport 1280 720 → 1920×1080 (pinned by the user: not applied)' && ag[0].position.width === 1920 && ag[0].position.height === 1080 && ag[0].position.why === 'fixed' && gateOf(/pinned by the user, your 1280x720 did not apply/.test(ag[0].error || '')) && T.timelineLabel(ag[0]) === 'agent-viewport 1920×1080 ✗',
    'a set a PIN ruled: asked 1280 720 → the page\'s 1920×1080, "pinned by the user", ok false with the answer line as its error', JSON.stringify(ag[0] && { text: ag[0].text, pos: ag[0].position, ok: ag[0].ok, error: ag[0].error }));
  ok(gateOf(ag[1]) && ag[1].ok === true && ag[1].text === 'vibespace-browser set viewport 1280 720 → 1280×720' && T.positionText(ag[1].position) === '1280×720', 'a set that applied: asked → got, ok', JSON.stringify(ag[1] && ag[1].text));
  ok(gateOf(ag[2]) && ag[2].text === 'vibespace-browser set device iPhone 12 → unreadable' && T.positionText(ag[2].position) === 'unreadable' && T.timelineLabel(ag[2]) === 'agent-viewport unreadable', 'a page that could not be read is "unreadable" in the row — never a guessed number', JSON.stringify(ag[2] && ag[2].text));
  const fits7 = all7.filter(isFit);
  ok(fits7.length === 2 && verdictOf(fits7.every((e) => e.n === 1)), 'a fit on either side of the agent\'s set stays its own run (the set is an action between, 2 s apart)', JSON.stringify(fits7.map((e) => [e.id, e.n])));
  const sum = T.traceSummary(all7);
  ok(sum.n === 3 && sum.failed === 1 && sum.fits === 2, `the summary counts the sets as the agent's actions (n ${sum.n}, failed ${sum.failed}) and the fits beside (${sum.fits})`);
  ok(bc7.filter((m) => m.type === 'browser-trace-appended' && m.entry && m.entry.action === 'agent-viewport').length === 3, 'each set is broadcast once as an appended row');
  // CONTROL: a copy of the table without the agent's row ⇒ the recorder never sees the set (isTracedCommand false: no row)
  const src7 = read('src/browser-trace.js');
  const x = editAnchor(src7, "  [AGENT_VIEWPORT_ACTION]: 'viewport', // lane browser-viewport-answer: the agent's own set (asked → got, ruled by)\n", '', "src/browser-trace.js");
  ok(x !== src7, 'control (e) patched: the agent-viewport row removed from the table');
  const Tx = M.load('src/browser-trace.js', x, 'no-agent-viewport');
  ok(Tx.classifyAction('agent-viewport') === null && !Tx.isTracedCommand({ type: 'command', id: 'v1', action: 'agent-viewport' }), 'control (e): the copy drops the agent\'s set — ⑦ would be red');
  tr7.shutdown();
}

// ═══ ⑧ B-2449: a target's why is plain words — written clean, shown clean, read back clean ═══
console.log('— ⑧ B-2449: the box probe\'s raw «Command failed: <path> --cdp <the mediator\'s address + token>» never reaches a record or a page');
{
  const TOK = ['9f3c2a1b', '7e6d5c4b', '3a2f1e0d'].join('');   // a token-shaped value built at run time, never a literal
  const PROG = ['', 'opt', 'vs', 'node_modules', '.bin', 'agent-browser'].join('/');
  const DEAD = await deadPort();   // the mediator's port in the owner's shape: one the kernel just released (§81 — never a fixed endpoint)
  const RAW = `Command failed: ${PROG} --cdp ws://127.0.0.1:${DEAD}/m/${TOK} get box #go`;   // the owner's shape, cut by the 200-char slice before any more
  const RAW2 = `${RAW}\nError: Element not found: #go`;
  const leaks = (x) => { const j = JSON.stringify(x); return j.includes(TOK) || j.includes('127.0.0.1') || j.includes('ws://') || j.includes(PROG) || /Command failed/i.test(j); };
  ok(T.targetWhy(RAW) === T.BOX_UNREAD && T.targetWhy(RAW2) === `${T.BOX_UNREAD}: Error: Element not found: #go`,
    `⑧ targetWhy: the echoed command line, the address with its token and the path go; the CLI's own words after them stay, said as the element box not read (${JSON.stringify([T.targetWhy(RAW), T.targetWhy(RAW2)])})`);
  ok(T.targetWhy('no runtime to ask') === 'no runtime to ask' && T.targetWhy(null) === T.BOX_UNREAD && T.targetWhy(T.targetWhy(RAW2)) === T.targetWhy(RAW2) && T.targetWhy(`stalled on ${PROG} at ws://127.0.0.1:${DEAD}/m/${TOK}`) === 'stalled on … at …',
    '⑧ targetWhy: a plain why is itself, none says the box was not read, it is idempotent, and a path or an address anywhere in it goes');
  const pos = T.positionOf({ kind: 'target', params: { selector: '#go' }, box: null, boxWhy: RAW });
  ok(pos.kind === 'target' && pos.selector === '#go' && pos.why === T.BOX_UNREAD && !leaks(pos), `⑧ positionOf (the record WRITTEN): the target keeps its selector and a plain why — no path, no address, no token (${JSON.stringify(pos)})`);
  const stored = { kind: 'target', selector: '#go', box: null, why: RAW };   // a record stored BEFORE the cure (kept up to a gigabyte a profile)
  ok(T.positionText(stored) === `#go (${T.BOX_UNREAD})` && !leaks(T.positionText(stored)), `⑧ positionText (every page: the step dialog's Action line, the replay's caption, the Actions pane): a stored raw why is SHOWN clean («${T.positionText(stored)}»)`);
  // the REAL recorder's read road: an index line stored before the cure is served clean (its one parser)
  const plant = (w) => {
    const dir = path.join(w.DATA, T.TRACE_DIR, P1); fs.mkdirSync(dir, { recursive: true });
    const e = { id: 'tr-0000000b2449', at: clock, sessionId: 's-a', browserKey: KA, profileId: P1, action: 'click', kind: 'target', ok: true, durationMs: 231, params: { selector: '#go' }, position: stored, text: 'agent-browser click #go' };
    fs.appendFileSync(path.join(dir, R.INDEX_FILE), JSON.stringify(e) + '\n');
  };
  const served = (Rmod, name) => { const w = world(name); plant(w); const tr = mkRecorder(w, [], Rmod); const got = tr.list({ profileId: P1, limit: 10 }).find((x) => x.id === 'tr-0000000b2449') || null; try { tr.shutdown(); } catch { } return got; };
  const got = served(R, 'w8');
  ok(!!got && got.ok === true && got.position && got.position.why === T.BOX_UNREAD && !leaks(got), `⑧ the REAL recorder: a stored record with the raw why is SERVED clean — the step's own result (ok, 231 ms) as it was (${JSON.stringify(got && got.position)})`);
  // CONTROLS: each road planted back raw
  const TSRC = read('src/browser-trace.js'), RSRC = read('src/server/browser-trace.js');
  const Tw = M.load('src/browser-trace.js', editAnchor(TSRC, "why: targetWhy(boxWhy) };", "why: boxWhy || BOX_UNREAD };", 'src/browser-trace.js'), 'b2449-raw-write');
  ok(leaks(Tw.positionOf({ kind: 'target', params: { selector: '#go' }, box: null, boxWhy: RAW })), '⑧ CONTROL (the write kept raw, as 2.369.429): the record holds the program\'s path, the mediator\'s address and its token — red');
  const Ts = M.load('src/browser-trace.js', editAnchor(TSRC, "` (${targetWhy(p.why)})`", "` (${p.why})`", 'src/browser-trace.js'), 'b2449-raw-show');
  ok(leaks(Ts.positionText(stored)), '⑧ CONTROL (the page shows the stored why as it stands): «Command failed: …» with the address and token on the page — red');
  const Rr = M.load('src/server/browser-trace.js', editAnchor(RSRC, 'e = T.cleanStoredEntry(e);', '', 'src/server/browser-trace.js'), 'b2449-raw-read');
  ok(leaks(served(Rr, 'w8x')), '⑧ CONTROL (the index read back as it stands): the stored token is served to the page — red');
}

// ═══ ⑨ B-574d (主开发 r15237 (5) / r15249 (2)): THE RECORDER'S LANE — no write on the hub's loop, one order on the disk, nothing lost ═══
console.log('— ⑨ B-574d: a step\'s pictures, its file and its line are ONE job of one lane, off the loop: the order, the bytes in hand, the bound, what fails, the stop');
{
  // the disk of ONE world under the suite's hand (PLACED, never a clock): its asynchronous calls are noted, may WAIT (holds) or be REFUSED
  // (refuses → a code); its synchronous writes are counted
  const stage = (w) => {
    const P = fs.promises, was = {}, wasS = {}, here = (f) => String(f).startsWith(w.DATA);
    const st = { seen: [], sync: [], holds: null, refuses: null, before: null, waiting: [], opensOnly: false, opened: 0 };
    for (const k of ['mkdir', 'writeFile', 'appendFile', 'unlink']) {
      was[k] = P[k];
      P[k] = async function (f, ...a) {
        if (!here(f)) return was[k].call(P, f, ...a);
        const n = path.basename(String(f)); st.seen.push(`${k} ${n}`);
        if (st.before) st.before(k, n, a[0]);
        if (st.holds && st.holds(k, n)) await new Promise((r) => st.waiting.push(r));
        const no = st.refuses && st.refuses(k, n, f, a[0]);
        if (no) throw Object.assign(new Error('a placed refusal'), { code: no });
        if (st.opensOnly && k === 'writeFile') { const h = await P.open(f, a[1].flag || 'w', a[1].mode); await h.close(); st.opened++; return; }   // the hub ends between this call's open and its bytes
        return was[k].call(P, f, ...a);
      };
    }
    for (const k of ['mkdirSync', 'writeFileSync', 'appendFileSync', 'unlinkSync']) { wasS[k] = fs[k]; fs[k] = function (f, ...a) { if (here(f)) { const n = path.basename(String(f)); st.sync.push(`${k} ${n}`); if (st.cost) st.cost(n); } return wasS[k].call(fs, f, ...a); }; }
    st.one = () => { const r = st.waiting.shift(); if (r) r(); };
    st.release = () => { st.holds = null; while (st.waiting.length) st.one(); };
    st.off = () => { st.release(); Object.assign(P, was); Object.assign(fs, wasS); };
    return st;
  };
  const J9 = (x) => JSON.stringify(x);
  const until = async (fn, what) => { for (let i = 0; !fn(); i++) { if (i > 1500) throw new Error(`never came: ${what}`); await new Promise((r) => setTimeout(r, 10)); } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const armed = async (name, Rmod, extra = {}) => {
    const w = world(name), bc = [], said = [];
    const tr = mkRecorder(w, bc, Rmod, { log: { log() { }, warn: (x) => said.push(String(x)) }, ...extra });
    tr.install();
    w.reg.leases.push({ profileId: P1, browserKey: KA, sessionId: 's-a' });
    await w.emit({ kind: 'attach', browserKey: KA, profileId: P1, sessionId: 's-a' });
    await tr.whenWritten();   // the session's start marker — the scenes begin after it
    return { w, tr, bc, said, K: `s-a|${P1}`, st: stage(w) };
  };
  const jpgs = (w, scope) => filesOf(w, scope).filter((f) => f.endsWith('.jpg')).sort();
  const named = (e) => [e.before, e.after].filter(Boolean).map((f) => f.file);
  const onlyOnDisk = (w, lines) => lines.every((e) => named(e).every((f) => jpgs(w).includes(f)));
  const nextStart = (w) => { const tr = mkRecorder(w, []); const got = tr.list({ profileId: P1, limit: 100 }); tr.shutdown(); return got; };
  const RS = read('src/server/browser-trace.js'), RF = 'src/server/browser-trace.js';
  const copy = (from, to, tag) => M.load(RF, editAnchor(RS, from, to, RF), 'lane-' + tag);
  const LOOP = copy('if (laneStopped) { laneNow([job]); return; }', 'if (true) { laneNow([job]); return; }', 'on-the-loop');
  const LINE1 = copy('    let lost = 0;\n', "    await lineIn(scope, INDEX_FILE, JSON.stringify(entry) + '\\n');\n    let lost = 0;\n", 'line-first');
  const NOBOUND = copy('if (!need || heldPics + handBytes + need <= stepPicsMax) return false;', 'return false;', 'no-bound');
  const NAMESIT = copy('lost++; pictureGone(job, p.file);', 'lost++;', 'names-a-picture-not-kept');
  const NORETRY = copy('      await pause(laneRetryMs);\n', '      return;\n', 'line-given-up');
  const NOLINEEND = copy("(halfLine.has(file) ? '\\n' : '') + line, {", 'line, {', 'no-line-end');
  const STOPLOSES = copy('laneNow(laneQ.splice(0));', 'laneQ.splice(0);', 'stop-writes-nothing');
  const STOPWAITS = copy('if (out) { atStop.left++;', 'if (false) { atStop.left++;', 'stop-waits-for-the-disk');
  const SAYSMORE = copy('if (slowSaid) return; slowSaid = true;', '', 'said-each-time');
  const DROPS = copy('    const moveAside = () => {\n', '    const moveAside = () => {\n      for (let i = laneQ.length - 1; i > 0; i--) if (laneQ[i].scope === id) laneQ.splice(i, 1);\n', 'forget-drops-steps');
  const keep = setInterval(() => { }, 1000);   // the recorder's own timers hold no process: the scenes do
  try {
    // (a) + (b): one press, a fit, its re-fit
    const orderRun = async (Rmod, name) => {
      const { w, tr, K, st } = await armed(name, Rmod);
      let absent = 0;
      st.before = (k, n, data) => { if (k === 'appendFile' && n === R.INDEX_FILE) for (const f of named(JSON.parse(String(data).trim()))) if (!jpgs(w).includes(f)) absent++; };
      try {
        action(w, K, 'l1'); clock += SEC; fit(w, K, 'lf1', 900, 700); clock += SEC; fit(w, K, 'lf2', 901, 700);
        await w.emit({ kind: 'detach', browserKey: KA, profileId: P1, sessionId: 's-a' });
        await tr.whenWritten();
        return { sync: st.sync.length, absent, order: st.seen.map((x) => x.replace(/tr-[0-9a-f]{12}/, 'tr')).join(' > '), pictures: jpgs(w).length, lines: indexLines(w).length };
      } finally { st.off(); tr.shutdown(); }
    };
    const STEP = `mkdir ${P1} > writeFile tr-before.jpg > writeFile tr-after.jpg > writeFile tr.json > appendFile ${R.INDEX_FILE}`;
    const REFIT = `mkdir ${P1} > writeFile tr-after-2.jpg > writeFile tr.json > unlink tr-after.jpg > appendFile ${R.INDEX_FILE}`;
    const a = await orderRun(R, 'lane-order'), aL = await orderRun(LOOP, 'lane-order-loop'), aF = await orderRun(LINE1, 'lane-order-line-first');
    ok(a.sync === 0 && a.pictures === 4 && a.lines === 3, '⑨ (a) a press, a page-size change and its re-fit, a session\'s end: NO synchronous write under the data folder — four pictures, three lines, written off the loop', a);
    ok(aL.sync > 0, `⑨ CONTROL (a): a recorder that writes in the turn of the step (the release's) makes ${aL.sync} synchronous calls there — RED`, aL);
    ok(a.order === [STEP, STEP, REFIT, `mkdir ${P1} > appendFile ${BS.MARKERS_FILE}`].join(' > ') && a.absent === 0, '⑨ (b) THE ORDER: a step\'s pictures, its own file, the superseded picture gone, then its line; one step after the other, the session\'s marker in its turn — no line names a picture that is not there', a.order);
    ok(aF.absent > 0, '⑨ CONTROL (b): a line written before its pictures names what is not on the disk — RED', aF.absent);

    // (c) the disk does not answer: the step is on the page at once and its picture is answered from the bytes in hand
    {
      const { w, tr, bc, K, st } = await armed('lane-in-hand', R);
      const RT0 = 'src/routes/browser-trace.js', RSRC = read(RT0);
      const get = (RT, id, which) => {
        RT.setup({ trace: tr, keeper: null });
        const layer = RT.router.stack.find((l) => l.route && l.route.path === '/api/browser/actions/:id/frame/:which');
        const out = { status: 200, bytes: null, file: null };
        const res = { status(c) { out.status = c; return res; }, json() { return res; }, set() { return res; }, send(b) { out.bytes = Buffer.from(b).toString(); return res; }, sendFile(f) { out.file = path.basename(f); return res; } };
        layer.route.stack[0].handle({ params: { id, which }, query: {}, headers: {}, body: {} }, res);
        return out;
      };
      const RT = require('../src/routes/browser-trace.js'), RTx = M.load(RT0, editAnchor(RSRC, "typeof tr.frameInHand === 'function' ? tr.frameInHand(req.params.id, which) : null;", 'null;', RT0), 'lane-route-disk-only');
      try {
        st.holds = (k, n) => k === 'writeFile' && n.endsWith('.jpg');
        action(w, K, 'h1');
        await until(() => st.waiting.length === 1, 'the first picture waiting for the disk');
        const e = tr.list({ profileId: P1 }).find((x) => x.action === 'click'), told = bc.some((m) => m.type === 'browser-trace-appended' && m.entry && e && m.entry.id === e.id);
        const held = { list: !!e, told, before: get(RT, e.id, 'before'), after: get(RT, e.id, 'after'), disk: jpgs(w).length, red: get(RTx, e.id, 'before').status };
        st.release(); await tr.whenWritten();
        const later = { before: get(RT, e.id, 'before'), hand: tr.frameInHand(e.id, 'before'), disk: jpgs(w).length };
        ok(held.list && held.told && held.disk === 0 && held.before.status === 200 && held.before.bytes === 'JPEG-h1b' && held.after.status === 200 && held.after.bytes === 'JPEG-h1a' && later.before.file === `${e.id}-before.jpg` && later.hand === null && later.disk === 2,
          '⑨ (c) while the disk does not take a picture the step is in the list and told to the page, and the picture\'s route answers its bytes; written, the route serves the file and nothing is held in memory', { held, later });
        ok(held.red === 404, '⑨ CONTROL (c): a route that knows the disk alone answers «no frame» for a step the page was just told of — RED', held.red);
      } finally { st.off(); tr.shutdown(); }
    }

    // (d) the pictures' bound counts every browser together
    const boundRun = async (Rmod, name) => {
      const { w, tr, said, K, st } = await armed(name, Rmod, { stepPicsMax: 20 });   // a step's two pictures here: 16 bytes
      const KE = `s-b|${require('../src/browser-stream.js').EPHEMERAL_REF}`;
      try {
        await tr.watch({ sessionId: 's-b' });   // a second browser: a conversation's own (scope ephemeral)
        st.holds = (k, n) => k === 'writeFile' && n.endsWith('.jpg');
        action(w, K, 'q1'); action(w, K, 'q2'); action(w, KE, 'q3');
        await until(() => st.waiting.length === 1, 'the first picture waiting for the disk');
        st.release(); await tr.whenWritten();
        action(w, K, 'q4'); await tr.whenWritten();
        const L = indexLines(w), E = indexLines(w, 'ephemeral');
        return { pictures: [jpgs(w).length, jpgs(w, 'ephemeral').length], lines: [L.length, E.length], kept: L.map((e) => named(e).length), lost: [...L, ...E].map((e) => (e.framesLost ? e.framesLost.why : '-')), text: L.every((e) => !!e.text && e.ok === true), said: said.filter((x) => /pictures wait for the disk|kept their line and no picture$/.test(x)).length, again: said.some((x) => /took the browser record again: 2 step\(s\)/.test(x)), next: nextStart(w).map((e) => !!e.framesLost) };
      } finally { st.off(); tr.shutdown(); }
    };
    const d = await boundRun(R, 'lane-bound'), dR = await boundRun(NOBOUND, 'lane-bound-none');
    ok(J9(d.pictures) === '[4,0]' && J9(d.lines) === '[3,1]' && J9(d.kept) === '[2,0,2]' && J9(d.lost) === '["-","storage","-","storage"]' && d.text && d.said === 2 && d.again && J9(d.next) === '[false,true,false]',
      '⑨ (d) past the bound of pictures waiting — every browser\'s counted together — a step keeps its line, words and result and no picture, and says so (framesLost, also after a new start); once the disk takes them the next step keeps its pictures; one journal line when it begins, one with the count when it ends', d);
    ok(J9(dR.pictures) === '[6,2]', '⑨ CONTROL (d): no bound — every picture stays in memory for as long as the disk does not answer — RED', dR.pictures);

    // (e) a picture whose write fails
    const failRun = async (Rmod, name) => {
      const { w, tr, bc, said, K, st } = await armed(name, Rmod);
      try {
        st.refuses = (k, n) => (k === 'writeFile' && n.endsWith('-before.jpg') ? 'ENOSPC' : null);
        action(w, K, 'x1'); await tr.whenWritten();
        const L = indexLines(w), e = L[0] || {}, own = JSON.parse(fs.readFileSync(path.join(w.DATA, 'browser-trace', P1, e.id + '.json'), 'utf8'));
        return { lines: L.length, real: onlyOnDisk(w, [...L, own]), before: e.before, after: !!e.after, lost: e.framesLost && e.framesLost.why, told: bc.filter((m) => m.type === 'browser-trace-appended').map((m) => !!m.entry.replaced), hand: tr.frameInHand(e.id, 'before'), said: said.filter((x) => /a picture was not written .*ENOSPC$/.test(x)).length, path: said.some((x) => x.includes(w.DATA)) };
      } finally { st.off(); tr.shutdown(); }
    };
    const x = await failRun(R, 'lane-picture-fails'), xR = await failRun(NAMESIT, 'lane-picture-fails-named');
    ok(x.lines === 1 && x.real && x.before === null && x.after && x.lost === 'storage' && J9(x.told) === '[false,true]' && x.hand === null && x.said === 1 && !x.path,
      '⑨ (e) a picture the disk refuses is taken from its step before the step\'s file and line are written: neither names it, the step says so, the page is told again; one journal line with the code and no path', x);
    ok(!xR.real, '⑨ CONTROL (e): a step that still names it — the line points at a picture that never was — RED', xR);

    // (f) a line whose append fails half way
    const halfRun = async (Rmod, name) => {
      const { w, tr, said, K, st } = await armed(name, Rmod, { laneRetryMs: 5 });
      let n = 0;
      try {
        st.refuses = (k, f, file, data) => { if (k !== 'appendFile' || f !== R.INDEX_FILE || n++) return null; fs.appendFileSync(file, String(data).slice(0, 40)); return 'ENOSPC'; };
        action(w, K, 'y1'); action(w, K, 'y2'); await tr.whenWritten();
        const got = nextStart(w).map((e) => e.id), want = tr.list({ profileId: P1, limit: 100 }).map((e) => e.id);
        return { same: J9(got) === J9(want), n: got.length, said: said.filter((s) => /a line was not written/.test(s)).length };
      } finally { st.off(); tr.shutdown(); }
    };
    const f = await halfRun(R, 'lane-half-line'), fG = await halfRun(NORETRY, 'lane-line-given-up'), fL = await halfRun(NOLINEEND, 'lane-no-line-end');
    ok(f.same && f.n === 2 && f.said === 1, '⑨ (f) a line whose append fails after half of it: written again, whole, on a line of its own, and the next step\'s after it — a new start reads both, in their order; one journal line', f);
    ok(!fG.same && fG.n === 1, '⑨ CONTROL (f): a line given up at its first refusal — the step is gone at the next start — RED', fG);
    ok(!fL.same && fL.n === 1, '⑨ CONTROL (f): written again straight behind the half line — both are one torn line, the step is gone — RED', fL);

    // (g) the hub's stop with a picture out and steps waiting; (h) the same with a disk that has not answered for the bound
    const stopRun = async (Rmod, name, { slow = null } = {}) => {
      const { w, tr, said, K, st } = await armed(name, Rmod, slow ? { stepSlowMs: slow } : {});
      try {
        st.holds = (k, n) => k === 'writeFile' && n.endsWith('.jpg');
        action(w, K, 'z1'); action(w, K, 'z2'); tr.endSession({ browserKey: KA, profileId: P1, reason: 'released' });
        w.push(K, { type: 'command', id: 'z3', action: 'click', params: { x: 1, y: 1 } });   // an action still open at the stop
        await until(() => st.waiting.length === 1, 'the first picture waiting for the disk');
        if (slow) await wait(slow * 4);
        const sync0 = st.sync.length; tr.shutdown(); const syncAtStop = st.sync.length - sync0;
        const list = tr.list({ profileId: P1, limit: 100 }).map((e) => e.id), L = indexLines(w), marks = (() => { try { return fs.readFileSync(path.join(w.DATA, 'browser-trace', P1, BS.MARKERS_FILE), 'utf8').trim().split('\n').map((l) => JSON.parse(l).phase); } catch { return []; } })();
        const own = L.filter((e) => filesOf(w).includes(e.id + '.json')).length;
        st.release(); await wait(20);   // the call that was out comes back after the stop: nothing is written twice
        return { list: list.length, same: J9(L.map((e) => e.id)) === J9(list), own, real: onlyOnDisk(w, L), pictures: jpgs(w).length, marks: marks.join(), linesAfter: indexLines(w).length, syncAtStop, said: said.filter((s) => /not written at the stop/.test(s)) };
      } finally { st.off(); }
    };
    const g = await stopRun(R, 'lane-stop'), gR = await stopRun(STOPLOSES, 'lane-stop-loses');
    ok(g.list === 3 && g.same && g.own === 3 && g.real && g.pictures === 5 && g.marks === 'start,end,start' && g.linesAfter === 3 && g.said.length === 0,
      '⑨ (g) the hub\'s STOP while a picture is out and steps wait: every step with its pictures, its file and its line, the session\'s end, and the action still open are on the disk when the stop returns — in their order, each line once', g);
    ok(!gR.same && gR.linesAfter === 0, '⑨ CONTROL (g): a stop that leaves the queue — three steps gone — RED', gR);
    const h = await stopRun(R, 'lane-stop-hung', { slow: 20 }), hR = await stopRun(STOPWAITS, 'lane-stop-hung-waits', { slow: 20 });
    ok(h.syncAtStop === 0 && h.said.length === 1 && /5 step\(s\)/.test(h.said[0]) && !h.said[0].includes('/'), '⑨ (h) the stop with a disk that has not answered past the bound: NOT ONE more call is asked of it (it would hold the exit) — what was not written is counted in one journal line, no path', h);
    ok(hR.syncAtStop > 0, `⑨ CONTROL (h): a stop that writes to it all the same (${hR.syncAtStop} synchronous calls into a disk that does not answer) — RED`, hR.syncAtStop);

    // (i) the slow line: once until the queue is empty again
    const slowRun = async (Rmod, name) => {
      const { w, tr, said, K, st } = await armed(name, Rmod, { stepSlowMs: 20 });
      said.length = 0;   // (the arming's own calls, on a loaded machine)
      const n = () => said.filter((s) => /trace-waits: the disk of the data folder has not answered/.test(s)).length;
      try {
        st.holds = (k, f0) => k === 'writeFile' && f0.endsWith('.jpg');
        action(w, K, 's1');
        await until(() => n() >= 1, 'the first slow line');
        st.one(); await until(() => st.waiting.length === 1, 'the second picture waiting'); await wait(80);
        const once = n(), waits = said.find((s) => /has not answered/.test(s)) || '';
        st.release(); await tr.whenWritten();
        st.holds = (k, f0) => k === 'writeFile' && f0.endsWith('.jpg'); action(w, K, 's2');
        await until(() => n() > once, 'the slow line of the next wait');
        return { once, again: n(), path: waits.includes('/'), waits };
      } finally { st.off(); await tr.whenWritten(); tr.shutdown(); }
    };
    const s9 = await slowRun(R, 'lane-slow'), sR = await slowRun(SAYSMORE, 'lane-slow-each');
    ok(s9.once === 1 && s9.again === 2 && !s9.path, '⑨ (i) a disk that does not answer past the bound is said ONCE (trace-waits, the steps that wait, no path) however many calls are slow after it; the queue empty again, a later one is said again', s9);
    ok(sR.once > 1, '⑨ CONTROL (i): a line for every slow call — RED', sR.once);

    // (j) Forget, then Delete permanently, pressed while steps wait: neither touches the recorded steps (as the release) — every one is written
    const forgetRun = async (Rmod, name) => {
      const landed = { dirty() { }, durable: async () => true };
      const { w, tr, K, st } = await armed(name, Rmod, { storeWriter: landed });
      try {
        const prof = w.reg.profiles[0]; prof.dir = path.join(ROOT, 'home', '.agent-browser', name); fs.mkdirSync(prof.dir, { recursive: true });
        w.keeper.removeProfile = (id) => { w.reg.profiles = w.reg.profiles.filter((p) => p.id !== id); return { removed: true }; };
        st.holds = (k, n) => k === 'writeFile' && n.endsWith('.jpg');
        action(w, K, 'v1'); action(w, K, 'v2');
        await until(() => st.waiting.length === 1, 'the first picture waiting for the disk');
        w.reg.leases = []; w.reg.browsers = {};
        await w.emit({ kind: 'detach', browserKey: KA, profileId: P1, sessionId: 's-a' });
        const r = await tr.forgetProfile(P1), aside = !!r.to && fs.existsSync(r.to) && !fs.existsSync(prof.dir);
        const x9 = await tr.deleteForgotten(r.ledger.id), gone = x9.ok && !fs.existsSync(r.to);
        st.release(); await tr.whenWritten();
        const L = indexLines(w);
        return { aside, gone, lines: L.length, pictures: jpgs(w).length, real: onlyOnDisk(w, L) };
      } finally { st.off(); tr.shutdown(); }
    };
    const j = await forgetRun(R, 'lane-forget'), jR = await forgetRun(DROPS, 'lane-forget-drops');
    ok(j.aside && j.gone && j.lines === 2 && j.pictures === 4 && j.real, '⑨ (j) a browser forgotten and its folder deleted while its steps wait for the disk: the folder goes, the recorded steps stay as they do in the release — the ones that waited are written too', j);
    ok(jR.aside && jR.gone && jR.lines === 1, '⑨ CONTROL (j): a Forget that drops what waits — the record ends with a step missing that the page had shown — RED', jR);

    // (k) the size sweep while a step's pictures wait: it leaves that step to its next pass, and the new index leaves every step whose
    // line is not written yet to that line; (l) the lines held during a rewrite, their append refused once
    const W64 = { serverSetting: (key) => (key === T.TRACE_BYTES_SETTING ? 64 : settings[key]) };
    // the store writer's place: the new index in one write, in the suite's own turn (the writer's thread has its suite, test-browser-trace-sweep)
    const hand = () => { const o = { dirty(file, x9) { o.file = file; o.body = x9.produce(); }, durable: async () => true, afterLanding: async () => { fs.writeFileSync(o.file, o.body); return { landed: true }; } }; return o; };
    const put = (tr, id, at, mb) => {
      const pic = (which) => ({ file: `${id}-${which}.jpg`, bytes: mb * MB });
      const e = T.entryFor({ id, at, browserKey: KA, profileId: P1, browserSession: tr.sessions({ profileId: P1 })[0].id, command: { action: 'click', params: { x: 1, y: 1 } }, result: { data: {} }, position: { kind: 'point', x: 1, y: 1 }, before: pic('before'), after: pic('after') });
      tr._appendIndex(P1, e, { file: true, pics: ['before', 'after'].map((which) => ({ file: pic(which).file, buf: Buffer.from(which) })) });
    };
    const OLD = 'tr-0000000000a1', WAITING = 'tr-0000000000a2', NEW = 'tr-0000000000a3', HELD = 'tr-0000000000a4';
    const sweepRun = async (Rmod, name) => {
      const { w, tr, st } = await armed(name, Rmod, { ...W64, storeWriter: hand() });
      try {
        put(tr, OLD, clock + 1, 40); await tr.whenWritten();
        st.holds = (k, n) => k === 'writeFile' && n.endsWith('.jpg');
        put(tr, WAITING, clock + 2, 40); put(tr, NEW, clock + 3, 1);
        await until(() => st.waiting.length === 1, 'the first picture waiting for the disk');
        const r = await tr.sweep(), during = indexLines(w);
        const out = { removed: r.removed, planned: r.plan.removeFrames.length, mb: r.bytesRemoved / MB, during: during.map((e) => e.id), honest: onlyOnDisk(w, during) };
        st.release(); await tr.whenWritten();
        const L = indexLines(w), names = new Set(L.flatMap(named));
        return { ...out, after: L.map((e) => e.id), gone: !!(L[0] && L[0].framesRemoved), real: onlyOnDisk(w, L), strays: jpgs(w).filter((x9) => !names.has(x9)).length };
      } finally { st.off(); tr.shutdown(); }
    };
    const NEWLINE = copy('if (!newSteps.has(list[k].id)) parts.push(', 'parts.push(', 'rewrite-takes-a-waiting-step');
    const SWEEPSIT = copy('if (stepWaits(e.id)) {', 'if (false) {', 'sweep-takes-a-waiting-step');
    const k = await sweepRun(R, 'lane-sweep'), kN = await sweepRun(NEWLINE, 'lane-sweep-index'), kS = await sweepRun(SWEEPSIT, 'lane-sweep-takes');
    ok(k.planned === 2 && k.removed === 1 && k.mb === 80 && J9(k.during) === J9([OLD]) && k.honest && J9(k.after) === J9([OLD, WAITING, NEW]) && k.gone && k.real && k.strays === 0,
      '⑨ (k) the size sweep over a browser with a step still waiting for the disk: the written step loses its pictures, the waiting one is left to the next pass and not counted; the new index holds no line of a step whose pictures are not there; the disk back, each step\'s line follows — every picture named is there, none is there unnamed', k);
    ok(!kN.honest, '⑨ CONTROL (k): a rewrite that takes the waiting steps from the list — its index names pictures that are not on the disk — RED', kN);
    ok(kS.strays > 0, '⑨ CONTROL (k): a sweep that takes the waiting step — its pictures are written after it and no line names them, so nothing ever removes them — RED', kS);
    const heldRun = async (Rmod, name) => {
      let tr = null, asked = false, n = 0;
      const sweepHold = async ({ where }) => { if (where !== 'rewrite-written' || asked) return; asked = true; put(tr, HELD, clock + 9, 1); await tr.whenWritten(); };   // handed to the index's rewrite: held
      const A9 = await armed(name, Rmod, { ...W64, storeWriter: hand(), sweepHold, laneRetryMs: 5 }); tr = A9.tr;
      try {
        put(tr, OLD, clock + 1, 40); await tr.whenWritten();
        A9.st.refuses = (k9, f9, file, data) => { if (k9 !== 'appendFile' || f9 !== R.INDEX_FILE || n++) return null; fs.appendFileSync(file, String(data).slice(0, 40)); return 'EIO'; };
        await tr.sweep();
        return { asked, refused: n > 0, next: nextStart(A9.w).map((e) => e.id), said: A9.said.filter((s) => /index append failed .*EIO/.test(s)).length };
      } finally { A9.st.off(); tr.shutdown(); }
    };
    const GIVESUP = copy('rw.held = q.concat(rw.held); ', '', 'held-lines-given-up');
    const l = await heldRun(R, 'lane-held-lines'), lR = await heldRun(GIVESUP, 'lane-held-lines-given-up');
    ok(l.asked && l.refused && J9(l.next) === J9([OLD, HELD]) && l.said === 1, '⑨ (l) a line held while the index is written anew, its append refused after half of it: kept, written again on a line of its own — the next start reads it; one journal line', l);
    ok(lR.asked && lR.refused && J9(lR.next) === J9([OLD]), '⑨ CONTROL (l): the held lines given up at the refusal — the step is gone at the next start — RED', lR);

    // (m) r15260: THE STOP'S OWN BOUND, on a placed clock: a picture takes the disk 900 ms, a line 500
    const slowStop = async (Rmod, name) => {
      let at9 = 1000;
      const { w, tr, said, K, st } = await armed(name, Rmod, { tick: () => at9 });
      try {
        st.holds = (k9, n) => k9 === 'writeFile' && n.endsWith('.jpg');
        for (const n of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']) action(w, K, n);
        await until(() => st.waiting.length === 1, 'the first picture waiting for the disk');
        st.cost = (n) => { at9 += n.endsWith('.jpg') ? 900 : n === R.INDEX_FILE ? 500 : 0; };
        tr.shutdown(); st.cost = null;
        const L = indexLines(w), list = tr.list({ profileId: P1, limit: 100 }).map((e) => e.id);
        return { took: at9 - 1000, shown: list.length, first: J9(L.map((e) => e.id)) === J9(list.slice(0, L.length)), kept: L.map((e) => named(e).length), lost: L.map((e) => (e.framesLost ? e.framesLost.why : '-')), pictures: jpgs(w).length, real: onlyOnDisk(w, L), said: said.filter((s) => /not written at the stop/.test(s)) };
      } finally { st.off(); }
    };
    const NOSTOPBOUND = copy('stopAt !== null && tick() - stopAt > STOP_BOUND_MS * part;', 'false;', 'stop-without-a-bound');
    const m = await slowStop(R, 'lane-stop-bound'), mR = await slowStop(NOSTOPBOUND, 'lane-stop-no-bound');
    ok(m.took === 5100 && m.shown === 6 && m.first && J9(m.kept) === '[2,2,0]' && J9(m.lost) === '["-","-","storage"]' && m.pictures === 4 && m.real && m.said.length === 1 && /^\[browser-trace\] 3 step\(s\) .*, 1 kept their line and not every picture: the stop has 5 s for them$/.test(m.said[0]) && !m.said[0].includes('/'),
      '⑨ (m) six steps wait at the stop and the disk is slow: the stop writes for its own five seconds — whole steps for the first half, the line alone after it, nothing more past the whole — and one journal line counts what did not fit; no line names a picture that is not there', m);
    ok(mR.took === 13800 && mR.said.length === 0, '⑨ CONTROL (m): a stop with no bound of its own holds the exit for all of it (13.8 s here), the stores flushed after it waiting — RED', mR);

    // (n) + (o) r15260: ONE HAND ON THE INDEX — a line's append is out, or was refused, when the sweep comes to write the index anew
    const APPEND = `appendFile ${R.INDEX_FILE}`;
    const oneHand = async (Rmod, name, { beside = false } = {}) => {
      const sw = hand(), dirty0 = sw.dirty; let outAt = null, st9 = null;
      sw.dirty = (...a) => { outAt = st9.waiting.length; dirty0(...a); };
      const { w, tr, st } = await armed(name, Rmod, { ...W64, storeWriter: sw }); st9 = st;
      try {
        put(tr, OLD, clock + 1, 40); await tr.whenWritten();
        st.holds = (k9, n) => k9 === 'appendFile' && n === R.INDEX_FILE;
        put(tr, NEW, clock + 2, 1); await until(() => st.waiting.length === 1, 'the new step\'s line out');
        const p = tr.sweep();
        if (beside) await until(() => outAt !== null, 'the index handed to the writer'); else await wait(60);
        st.release(); await p; await tr.whenWritten();
        return { outAt, lines: indexLines(w).map((e) => e.id), next: nextStart(w).map((e) => e.id) };
      } finally { st.off(); tr.shutdown(); }
    };
    const NOWAIT = copy('if (lineOut && lineOut.file === file) await lineOut.out.catch(() => { });', '', 'rewrite-beside-an-append');
    const n = await oneHand(R, 'lane-one-hand'), nR = await oneHand(NOWAIT, 'lane-two-hands', { beside: true });
    ok(n.outAt === 0 && J9(n.lines) === J9([OLD, NEW]) && J9(n.next) === J9([OLD, NEW]), '⑨ (n) the sweep comes to write the index anew while a line\'s append is out: the new index is handed to the writer only when that append has ended, and holds the line once', n);
    ok(nR.outAt === 1 && nR.lines.length === 3, '⑨ CONTROL (n): a rewrite that does not wait — two hands on one file, the line stands twice — RED', nR);
    const refusedRun = async (Rmod, name, { beside = false } = {}) => {
      let st9 = null, open = false, during = null, refused = 0;
      const calls = () => st9.seen.filter((x9) => x9 === APPEND).length;
      const sweepHold = async ({ where }) => {
        if (where !== 'rewrite-written' || during !== null) return;
        const c0 = calls(); if (beside) await until(() => calls() > c0, 'the refused line tried beside the rewrite'); else await wait(60);
        during = calls() - c0; open = true;
      };
      const { w, tr, st } = await armed(name, Rmod, { ...W64, storeWriter: hand(), sweepHold, laneRetryMs: 5 }); st9 = st;
      try {
        put(tr, OLD, clock + 1, 40); await tr.whenWritten();
        st.refuses = (k9, f9) => (k9 === 'appendFile' && f9 === R.INDEX_FILE && !open && ++refused ? 'ENOSPC' : null);   // a full disk, until the sweep has made room
        put(tr, NEW, clock + 2, 1); await until(() => refused > 1, 'the new step\'s line refused twice');
        await tr.sweep(); await tr.whenWritten();
        return { during, next: nextStart(w).map((e) => e.id) };
      } finally { st.off(); tr.shutdown(); }
    };
    const TRIESON = copy('const rw = f === INDEX_FILE ? rewriting.get(scope) : null;', 'const rw = f === INDEX_FILE && !said ? rewriting.get(scope) : null;', 'refused-line-beside-the-rewrite');
    const o = await refusedRun(R, 'lane-refused-held'), oR = await refusedRun(TRIESON, 'lane-refused-beside', { beside: true });
    ok(o.during === 0 && J9(o.next) === J9([OLD, NEW]), '⑨ (o) a line the full disk refused, the sweep making room meanwhile: from the rewrite\'s first act the line is held like the others and follows the new index — the sweep never waits for it, the next start reads both steps', o);
    ok(oR.during > 0, '⑨ CONTROL (o): a refused line that goes on being tried beside the rewrite — RED', oR);

    // ── round 434's cures (主开发 r15273 (2) / r15279 (2)) ──
    const jpgHeld = (k9, n) => k9 === 'writeFile' && n.endsWith('.jpg'), KEB = `s-b|${require('../src/browser-stream.js').EPHEMERAL_REF}`;
    const textOf = (w, f) => { try { return fs.readFileSync(path.join(w.DATA, 'browser-trace', P1, f), 'utf8').slice(0, 9); } catch { return null; } };
    // (p) A RE-FIT WHOSE NEW PICTURE IS NOT KEPT — past the bound, refused by the disk, or past the half of the stop: the run keeps the one it had
    const refitRun = async (Rmod, name, how) => {
      let at9 = 1000;
      const { w, tr, K, st } = await armed(name, Rmod, { ...(how === 'bound' ? { stepPicsMax: 4000 } : {}), tick: () => at9 });
      let on = true;
      try {
        await tr.watch({ sessionId: 's-b' });
        fit(w, K, 'r1', 900, 700); await tr.whenWritten();   // the run's first picture stands (about 3 KB)
        const id = tr.list({ profileId: P1 }).find(isFit).id;
        if (how === 'refused') st.refuses = (k9, n) => (k9 === 'writeFile' && n.includes('-after-2') ? 'ENOSPC' : null);
        else { st.holds = jpgHeld; fit(w, KEB, 'o1', 900, 700); await until(() => st.waiting.length === 1, 'the other browser\'s picture waiting for the disk'); }
        clock += SEC; fit(w, K, 'r2', 901, 700);
        if (how === 'stop') { st.cost = (n) => { at9 += n.endsWith('.jpg') ? 3000 : 0; }; tr.shutdown(); on = false; st.cost = null; st.release(); } else { st.release(); await tr.whenWritten(); }
        const e = nextStart(w).find((x9) => x9.id === id) || {}, live = tr.list({ profileId: P1 }).find((x9) => x9.id === id) || {};
        const say = (x9) => [x9.n, x9.after ? x9.after.file.replace(id, 'tr') : null, x9.framesLost ? x9.framesLost.which.join() : '-'].join(' ');
        return { disk: say(e), page: say(live), bytes: textOf(w, `${id}-after.jpg`), pictures: jpgs(w).length };
      } finally { st.off(); if (on) tr.shutdown(); }
    };
    const DROPSOLD = copy('const putOut = ({ entry: e, old }) => (old && e.after && e.after.file !== old.file && !(e.before && e.before.file === old.file) ? old.file : null);', 'const putOut = ({ old }) => (old ? old.file : null);', 'old-picture-dropped-all-the-same');
    const GIVESNONE = copy('if (old) { e.after = { ...old }; e.afterSame = !!job.oldSame; } else {', '{', 'run-left-with-none');
    const KEPT9 = { disk: '2 tr-after.jpg -', page: '2 tr-after.jpg -', bytes: 'JPEG-r1a-', pictures: 1 };
    for (const [how, words] of [['bound', 'past the bound of pictures waiting'], ['refused', 'refused by the disk'], ['stop', 'past the half of the stop\'s own time']]) {
      const p9 = await refitRun(R, `lane-refit-${how}`, how), pR = await refitRun(DROPSOLD, `lane-refit-${how}-drops`, how);
      ok(J9(p9) === J9(KEPT9), `⑨ (p) a page-size step takes the run's place and its new picture is ${words}: the run keeps the picture it had — on the disk, in the list and at the next start — counts the step, and says nothing of a lost picture`, p9);
      ok(pR.bytes === null && pR.pictures === 0, `⑨ CONTROL (p, ${how}): the old picture dropped all the same — the run ends with none — RED`, pR);
    }
    const pN = await refitRun(GIVESNONE, 'lane-refit-none', 'refused');
    ok(pN.disk === '2  after', '⑨ CONTROL (p): a run whose refused picture is not taken back for the old one ends with none and says it was lost — RED', pN);
    // (q) two re-fits wait and the first one's picture is refused: the next one puts out the picture that really stands
    const chainRun = async (Rmod, name) => {
      const { w, tr, K, st } = await armed(name, Rmod);
      try {
        fit(w, K, 'q1', 900, 700); await tr.whenWritten();
        st.holds = jpgHeld; st.refuses = (k9, n) => (k9 === 'writeFile' && n.includes('-after-2') ? 'ENOSPC' : null);
        clock += SEC; fit(w, K, 'q2', 901, 700); clock += SEC; fit(w, K, 'q3', 902, 700);
        await until(() => st.waiting.length === 1, 'the first re-fit\'s picture waiting for the disk');
        st.release(); await tr.whenWritten();
        const L = nextStart(w).filter(isFit);
        return { runs: L.length, n: L[0] && L[0].n, after: L[0] && L[0].after && L[0].after.file.replace(L[0].id, 'tr'), lost: !!(L[0] && L[0].framesLost), pictures: jpgs(w).map((f9) => f9.replace(/^tr-[0-9a-f]{12}/, 'tr')).join() };
      } finally { st.off(); tr.shutdown(); }
    };
    const FORGETS = copy('for (const j of mine) if (j !== job && j.old && j.old.file === file) { j.old = old; j.oldSame = !!job.oldSame; }', '', 'later-refit-not-told');
    const q9 = await chainRun(R, 'lane-refit-chain'), qR = await chainRun(FORGETS, 'lane-refit-chain-untold');
    ok(J9(q9) === J9({ runs: 1, n: 3, after: 'tr-after-3.jpg', lost: false, pictures: 'tr-after-3.jpg' }), '⑨ (q) two re-fits wait, the first one\'s picture is refused: the run ends with the second one\'s, and the picture that stood till then is gone', q9);
    ok(qR.pictures === 'tr-after-3.jpg,tr-after.jpg', '⑨ CONTROL (q): the later re-fit not told — it drops a picture that never was, and the old one stays, named by no line — RED', qR);
    // (r) a picture lost at the run's first step: said over a later re-fit, of the side that still has none
    const carryRun = async (Rmod, name) => {
      const { w, tr, K, st } = await armed(name, Rmod);
      try {
        action(w, K, 'c1'); await tr.whenWritten();   // its last frame is the run's picture before
        st.refuses = (k9, n) => (k9 === 'writeFile' && n.endsWith('.jpg') ? 'ENOSPC' : null);
        clock += SEC; fit(w, K, 'c2', 900, 700); await tr.whenWritten();
        const sides = () => { const e = nextStart(w).find(isFit) || {}; return `${e.n || 0} ${e.before ? 'B' : '-'}${e.after ? 'A' : '-'} ${e.framesLost ? [...e.framesLost.which].sort().join() : 'none'}`; };
        const first = sides(); st.refuses = null;
        clock += SEC; fit(w, K, 'c3', 901, 700); await tr.whenWritten();
        return { first, then: sides() };
      } finally { st.off(); tr.shutdown(); }
    };
    const LETSGO = copy('((run.framesLost && run.framesLost.which.includes(w)) || ((lost || (p.after && p.after.lost)) && w === \'after\'))', "((lost || (p.after && p.after.lost)) && w === 'after')", 'lost-side-forgotten');
    const r9c = await carryRun(R, 'lane-lost-carried'), r9R = await carryRun(LETSGO, 'lane-lost-forgotten');
    ok(r9c.first === '1 -- after,before' && r9c.then === '2 -A before', '⑨ (r) both pictures of a run\'s first step refused, the next re-fit\'s kept: the run says of its before picture that it was lost, and of the one it has nothing', r9c);
    ok(r9R.then === '2 -A none', '⑨ CONTROL (r): a re-fit that forgets it — the lost before picture reads as one that never was — RED', r9R);
    // (s) a side that never had a picture is never said to be lost: the first step after the stream opened, past the bound
    const neverRun = async (Rmod, name) => {
      const { w, tr, K, st } = await armed(name, Rmod, { stepPicsMax: 100 });
      try { fit(w, K, 'e1', 900, 700); await tr.whenWritten(); const e = nextStart(w).find(isFit) || {}; return e.framesLost ? e.framesLost.which.join() : null; } finally { st.off(); tr.shutdown(); }
    };
    const BOTHSIDES = copy("['before', 'after'].filter((w) => p[w] && (p[w].lost || (lost && p[w].data)));", "lost ? ['before', 'after'] : [];", 'both-sides-said');
    const s9n = await neverRun(R, 'lane-never-was'), s9R = await neverRun(BOTHSIDES, 'lane-never-was-said');
    ok(s9n === 'after' && s9R === 'before,after', '⑨ (s) a step with no picture before it (the stream had just opened), its picture after refused by the bound: the after side alone is lost; CONTROL: both said — RED', { s9n, s9R });
    // (t) the picture is opened WITHOUT cutting it: the lane's open still out when the stop writes the same picture, and nothing after it
    const cutRun = async (Rmod, name) => {
      const { w, tr, K, st } = await armed(name, Rmod);
      try {
        st.holds = jpgHeld; action(w, K, 'u1'); await until(() => st.waiting.length === 1, 'the first picture waiting for the disk');
        tr.shutdown(); const e = indexLines(w)[0] || {};
        st.opensOnly = true; st.release(); await until(() => st.opened === 1, 'the late open');
        return textOf(w, `${e.id}-before.jpg`);
      } finally { st.off(); }
    };
    const CUTS = copy('const PIC_FLAG = fs.constants.O_WRONLY | fs.constants.O_CREAT;', "const PIC_FLAG = 'w';", 'picture-cut-by-a-late-open');
    const t9 = await cutRun(R, 'lane-late-open'), t9R = await cutRun(CUTS, 'lane-late-open-cuts');
    ok(t9 === 'JPEG-u1b' && t9R === '', '⑨ (t) an open that was out at the stop lands after the stop has written that picture, and VibeSpace ends before its bytes: the picture stands; CONTROL: opened as a new file — the picture is empty — RED', { t9, t9R });
    // (u) a browser whose own folder still waits for the disk is a scope already
    const folderRun = async (Rmod, name) => {
      const { w, tr, st } = await armed(name, Rmod);
      try {
        await tr.watch({ sessionId: 's-b' }); st.holds = (k9) => k9 === 'mkdir';
        action(w, KEB, 'n1'); await until(() => st.waiting.length === 1, 'the new folder waiting for the disk');
        return { folder: fs.existsSync(path.join(w.DATA, 'browser-trace', 'ephemeral')), steps: tr.list({ sessionId: 's-b' }).length };
      } finally { st.off(); await tr.whenWritten(); tr.shutdown(); }
    };
    const DISKSCOPES = copy('for (const by of [indexes, markersBy]) for (const [sc, l] of by) if (l.length && !names.includes(sc) && SCOPE_RE.test(sc)) names.push(sc);', '', 'scopes-of-the-disk-alone');
    const u9 = await folderRun(R, 'lane-folder-waits'), uR = await folderRun(DISKSCOPES, 'lane-folder-waits-disk');
    ok(!u9.folder && u9.steps === 1, '⑨ (u) the first step of a browser whose folder is not on the disk yet is in the list of its conversation', u9);
    ok(!uR.folder && uR.steps === 0, '⑨ CONTROL (u): the browsers read from the disk alone — the step the page was just told of is in no list — RED', uR);
    // (v) half a line on the disk when the stop comes: the stop writes it whole on a line of its own
    const halfStop = async (Rmod, name) => {
      const { w, tr, said, K, st } = await armed(name, Rmod, { laneRetryMs: 60000 });
      let n = 0;
      try {
        st.refuses = (k9, f9, file, data) => { if (k9 !== 'appendFile' || f9 !== R.INDEX_FILE || n++) return null; fs.appendFileSync(file, String(data).slice(0, 40)); return 'ENOSPC'; };
        action(w, K, 'v1'); await until(() => said.some((x9) => /a line was not written/.test(x9)), 'half a line');
        tr.shutdown(); return nextStart(w).length;
      } finally { st.off(); }
    };
    const GLUED = copy("(flag === 'a' && halfLine.has(path.join(dir, f)) ? '\\n' : '') + data", 'data', 'stop-behind-the-half-line');
    const v9s = await halfStop(R, 'lane-half-at-stop'), v9R = await halfStop(GLUED, 'lane-half-at-stop-glued');
    ok(v9s === 1 && v9R === 0, '⑨ (v) a line half written, and the stop comes before it is tried again: the stop writes it whole, on a line of its own; CONTROL: straight behind the half — one torn line, the step is gone — RED', { v9s, v9R });
    // (w) a step given after the stop's own turn, the disk not answering: counted in the stop's line
    const lateRun = async (Rmod, name) => {
      const { w, tr, said, K, st } = await armed(name, Rmod, { stepSlowMs: 20 });
      try {
        st.holds = jpgHeld; action(w, K, 'x1'); action(w, K, 'x2'); await until(() => st.waiting.length === 1, 'the first picture waiting for the disk'); await wait(80);
        const sync0 = st.sync.length; tr.shutdown(); put(tr, OLD, clock + 1, 1);
        return { sync: st.sync.length - sync0, said: said.filter((x9) => /not written at the stop/.test(x9)).map((x9) => Number((/(\d+) step\(s\)/.exec(x9) || [])[1])), path: said.some((x9) => x9.includes(w.DATA)) };
      } finally { st.off(); }
    };
    const UNCOUNTED = copy('if (laneStopped) { laneNow([job]); return; }', 'if (laneStopped) { if (!outFor()) laneNow([job]); return; }', 'after-the-stop-uncounted');
    const w9 = await lateRun(R, 'lane-after-stop'), w9R = await lateRun(UNCOUNTED, 'lane-after-stop-uncounted');
    ok(w9.sync === 0 && J9(w9.said) === '[2,3]' && !w9.path, '⑨ (w) two steps wait at the stop and one is given after it, the disk not answering: nothing more is asked of the disk, and the stop\'s line is said again with the count of all three', w9);
    ok(J9(w9R.said) === '[2]', '⑨ CONTROL (w): the step given after the stop counted nowhere — RED', w9R);
  } finally { clearInterval(keep); }
  // the words: one step's own card alone
  const SW9 = await import('../src/lib/browser-session-words.js');
  const LOST = 'Its pictures were not kept because the storage did not take them', zh9 = (await import('../src/lib/i18n-zh.js')).default, ja9 = (await import('../src/lib/i18n-ja.js')).default;
  const S9 = (which, more = {}) => ({ framesLost: { why: 'storage', which }, ...more }), NOBEFORE = /^no before frame/, NOAFTER = /^no after frame/;
  ok(SW9.noPictureText(S9(['before', 'after']), 'before') === LOST && SW9.noPictureText(S9(['before', 'after']), 'after') === LOST && NOBEFORE.test(SW9.noPictureText({}, 'before')) && NOAFTER.test(SW9.noPictureText({}, 'after')) && !!zh9[LOST] && !!ja9[LOST],
    '⑨ the words: a step whose pictures were not kept says so in its own card (the step\'s dialog and the replay read ONE function), any other step without a picture says what it said; zh and ja');
  ok(NOBEFORE.test(SW9.noPictureText(S9(['after']), 'before')) && SW9.noPictureText(S9(['after']), 'after') === LOST && NOAFTER.test(SW9.noPictureText(S9(['before', 'after'], { framesRemoved: { why: 'size' } }), 'after')),
    '⑨ the words are said of the side that was lost alone — never of a before picture that never was, nor of a step whose pictures the size limit took (r15279 (b))');
  const v9 = read('src/lib/browser-trace-view.js'), r9 = read('src/lib/browser-replay-window.js');
  ok(v9.includes("el('div', 'browser-trace-dialog-missing', noPictureText(e, which))") && r9.includes('empty.textContent = noPictureText(e, st.which);'), '⑨ (pinned) the step\'s dialog and the replay draw those words');
}

// ═══ ⑩ B-574d «first read» (主开发 r15273 (4) / r15310 (4)): THE RECORD's FIRST READ — off the hub's loop; what the browsers do meanwhile
//     recorded in its order and once; an ask that comes before it told so by name, never an empty list ═══
console.log('— ⑩ B-574d: the browser record is read off the loop at a start: what is done meanwhile, what is asked meanwhile, a stop meanwhile, a list that cannot be read');
{
  // the READS of ONE world under the suite's hand (PLACED, never a clock): the asynchronous ones may WAIT or be REFUSED, the synchronous ones
  // are counted — not the suite's own (`own`)
  const readStage = (w) => {
    const P = fs.promises, was = {}, wasS = {}, here = (f) => String(f).startsWith(path.join(w.DATA, 'browser-trace'));
    const st = { sync: 0, mute: false, holds: null, refuses: null, garbles: null, waiting: [] };
    for (const k of ['readFile', 'readdir']) { was[k] = P[k]; P[k] = async function (f, ...a) {
      if (!here(f)) return was[k].call(P, f, ...a);
      const n = path.basename(String(f));
      if (st.holds && st.holds(n)) await new Promise((r) => st.waiting.push(r));
      const no = st.refuses && st.refuses(n);
      if (no) throw Object.assign(new Error('a placed refusal'), { code: no });
      if (st.garbles && st.garbles(String(f))) return 7;   // no text at all: reading it throws
      const got = await was[k].call(P, f, ...a); return Array.isArray(got) ? got.sort() : got; }; }
    for (const k of ['readFileSync', 'readdirSync']) { wasS[k] = fs[k]; fs[k] = function (f, ...a) { if (!st.mute && here(f)) st.sync++; return wasS[k].call(fs, f, ...a); }; }
    st.own = (fn) => { st.mute = true; try { return fn(); } finally { st.mute = false; } };
    st.release = () => { st.holds = null; for (const r of st.waiting.splice(0)) r(); };
    st.off = () => { st.release(); Object.assign(P, was); Object.assign(fs, wasS); };
    return st;
  };
  const until = async (fn, what) => { for (let i = 0; !fn(); i++) { if (i > 1500) throw new Error(`never came: ${what}`); await new Promise((r) => setTimeout(r, 10)); } };
  const J10 = (x) => JSON.stringify(x), OPEN = 'bs-0000aaaa', OLD = 'tr-00000000aa01', K = `s-a|${P1}`, P9 = 'bp-00000009';
  /** what the hub before this start left on the disk: one browser still open, one step of it */
  const plant = (w) => {
    const sd = path.join(w.DATA, 'browser-trace', P1); fs.mkdirSync(sd, { recursive: true });
    fs.writeFileSync(path.join(sd, BS.MARKERS_FILE), JSON.stringify(BS.markerFor({ phase: 'start', id: OPEN, browserKey: KA, profileId: P1, at: clock, label: 'work' })) + '\n');
    fs.writeFileSync(path.join(sd, R.INDEX_FILE), JSON.stringify(T.entryFor({ id: OLD, at: clock, browserKey: KA, profileId: P1, browserSession: OPEN, command: { action: 'click', params: { x: 1, y: 1 } }, position: { kind: 'point', x: 1, y: 1 } })) + '\n');
    clock += 60 * SEC;
  };
  const marksOf = (w) => fs.readFileSync(path.join(w.DATA, 'browser-trace', P1, BS.MARKERS_FILE), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const start = (name, Rmod, extra = {}) => { const w = world(name), bc = [], said = []; plant(w); const st = readStage(w), tr = mkRecorder(w, bc, Rmod, { recordWaitMs: 30, log: { log() { }, warn: (x) => said.push(String(x)) }, ...extra }); tr.install(); return { w, bc, said, st, tr }; };
  const attach = async (w) => { w.reg.leases.push({ profileId: P1, browserKey: KA, sessionId: 's-a' }); await w.emit({ kind: 'attach', browserKey: KA, profileId: P1, sessionId: 's-a' }); };
  const readHeld = async (x) => { x.st.holds = () => true; x.tr.readRecord(); await until(() => x.st.waiting.length === 1, 'the record\'s folder asked for'); };
  // one GET through the real router (its own middleware, in its order), no socket
  const ask = (RT, tr, where, query) => new Promise((resolve, reject) => {
    RT.setup({ trace: tr, keeper: null });
    const out = { status: 200 }, req = { method: 'GET', url: `${where}?${new URLSearchParams(query)}`, path: where, query, headers: {}, body: {} };
    const res = { status(c) { out.status = c; return res; }, json(b) { resolve({ status: out.status, code: (b && b.code) || null, why: (b && b.why) || null, n: b && b.entries ? b.entries.length : b && b.sessions ? b.sessions.length : null }); return res; }, set() { return res; } };
    RT.router(req, res, (e) => (e ? reject(e) : resolve({ status: 404, code: 'no-route' })));
  });
  const RF = 'src/server/browser-trace.js', RS = read(RF), RTF = 'src/routes/browser-trace.js', RTS = read(RTF), RT = require('../src/routes/browser-trace.js');
  const copy = (from, to, tag) => M.load(RF, editAnchor(RS, from, to, RF), 'first-' + tag);
  const LOSES = copy('if (reading()) { holdStep(tp, p); return; }', 'if (reading()) return;', 'step-lost');
  const EMPTY = copy('const inMemory = () => { if (reading()) {', 'const inMemory = () => { if (false) {', 'empty-list');
  const LATE = copy('heldAt = h.at; try { h.run(); }', 'heldAt = 0; try { h.run(); }', 'instants-of-the-landing');
  const NOBOUND = copy('if (!need || heldPics + handBytes + need <= stepPicsMax) return false;', 'if (!need || handBytes + need <= stepPicsMax) return false;', 'held-pictures-uncounted');   // stale-pins: kept — the red copy puts the release's text back on purpose
  const STOPLOSES = copy('if (first) recordHome(first); for (', 'for (', 'stop-loses');
  const FRAMES = copy('p.since.length = 0;', '', 'frames-kept');
  const UNTOLD = copy("{ late: (!!first && first.homing === true) || m.reason === 'restart' }", '{ late: false }', 'past-not-said');
  const ENDLOST = copy('{ endNotRecorded(scope, browserKey, reason); return null; }', 'return null;', 'end-not-said');   // stale-pins: kept — the red copy puts the release's text back on purpose
  const COVERSALL = copy('return !known.length || known.some(its); };', 'return true; };', 'every-list-covered');
  const ONETRY = copy('try { await loadMarkersAsync(sc, step, whole); } catch (e) { markersFailed.set(sc, bad(e)); loadedNone(markersBy, sc, BS.MARKERS_FILE); }', 'await loadMarkersAsync(sc, step, whole);', 'one-try-for-all');   // stale-pins: kept — the red copy puts the release's text back on purpose
  const NOWORD = copy('{ n: 0, reading: true, limit: bytesLimit() }', '{ n: 0, limit: bytesLimit() }', 'panel-says-none'), NOTSAID = copy(', ...unreadOf(sc) });', ' });', 'panel-not-told');
  const route = (from, to, tag) => M.load(RTF, editAnchor(RTS, from, to, RTF), 'first-route-' + tag);
  const RTopen = M.load(RTF, editAnchor(editAnchor(RTS, "if (!tr || typeof tr.reading !== 'function' || !tr.reading()) return next();", 'return next();', RTF), 'const un = entries.length ? null : unreadOf(', 'const un = true ? null : unreadOf(', RTF), 'first-route-asks-at-once');   // both its guards: the ask that waits, and the empty list refused while a list is unread
  const RTnow = route('tr.recordWithin().then(', 'Promise.resolve(false).then(', 'waits-for-nothing');
  const RTempty = route("const code = typeof tr.recordUnread === 'function' ? tr.recordUnread(ask) : null;", 'const code = null;', 'unread-is-empty'), RTsteps = route('const un = all.length ? null : unreadOf(', 'const un = true ? null : unreadOf(', 'asked-is-empty');
  const keep = setInterval(() => { }, 1000);
  try {
    // (a) + (b): the read waits for the disk; the browser left open is taken up again, two steps, its end — each at its own instant
    const held = async (name, Rmod, { asked = true, RTmod = RT } = {}) => {
      const x = start(name, Rmod), { w, bc, st, tr } = x;
      try {
        if (asked) await readHeld(x);
        await attach(w); clock += 5 * SEC;
        const at = [clock]; action(w, K, 'r1'); clock += 5 * SEC; at.push(clock); action(w, K, 'r2'); clock += 5 * SEC;
        const end = clock; await w.emit({ kind: 'detach', browserKey: KA, profileId: P1, sessionId: 's-a' });
        clock += 60 * SEC;
        const sync = st.sync;
        let list = null; try { list = tr.list({ profileId: P1 }).length; } catch (e) { list = e.code; }
        const route = await ask(RTmod, tr, '/api/browser/actions', { browserKey: KA }), sess = await ask(RTmod, tr, '/api/browser/sessions', { browserKey: KA });
        const early = { list, route, sess, reading: tr.reading(), lines: st.own(() => indexLines(w).length) };
        st.release(); if (asked) await tr.readRecord();
        await tr.whenWritten();
        const lines = st.own(() => indexLines(w)), marks = st.own(() => marksOf(w));
        return { sync, early, late: { route: await ask(RTmod, tr, '/api/browser/actions', { browserKey: KA }), sess: await ask(RTmod, tr, '/api/browser/sessions', { browserKey: KA }) },
          order: lines.map((e) => (e.id === OLD ? 'old' : at.indexOf(e.at) >= 0 ? `r${at.indexOf(e.at) + 1}` : 'at another instant')).join(' '), its: lines.every((e) => e.browserSession === OPEN),
          marks: marks.map((m) => `${m.phase} ${m.id === OPEN ? 'open' : 'another'}`).join(' > '), ended: marks.filter((m) => m.phase === 'end').map((m) => [m.at === end, m.count, m.reason]),
          told: bc.filter((m) => m.type === 'browser-trace-appended').length, home: bc.filter((m) => m.type === 'browser-housekeeping-updated' && m.sweep && m.sweep.record === true).length };
      } finally { st.off(); tr.shutdown(); }
    };
    const a = await held('first-held', R), aS = await held('first-on-the-loop', R, { asked: false });
    ok(a.sync === 0 && aS.sync > 0, `⑩ (a) OFF THE LOOP: a browser taken up again, two steps and its end while the record is read — no synchronous read of a list; CONTROL: the read never asked (the release's first asker): ${aS.sync} on the loop — RED`, { a: a.sync, control: aS.sync });
    ok(a.order === 'old r1 r2' && a.its && a.marks === 'start open > end open' && J10(a.ended) === J10([[true, 3, 'released']]) && a.told === 2,
      '⑩ (b) WHAT WAS DONE MEANWHILE is recorded once, in its order, each step at its own instant — into the session the last hub left open on the disk (no second start), its end at the instant it ended, with the count of all three', { order: a.order, marks: a.marks, ended: a.ended, told: a.told });
    const aL = await held('first-loses', LOSES), aT = await held('first-late', LATE);
    ok(aL.order === 'old' && aL.told === 0, '⑩ CONTROL (b): a step that does not wait for the record is lost — RED', { order: aL.order, told: aL.told });
    ok(J10(aT.ended) === J10([[false, 3, 'released']]), '⑩ CONTROL (b): what waited recorded at the instant of the landing — the browser\'s end is a minute late — RED', aT.ended);
    // 主开发 r15331: the wiring's hook is told which mark is of the past — its chat card takes its own place, never the end of the chat
    const hooked = async (name, Rmod) => { const hook = [], x = start(name, Rmod, { onSession: (m, how) => hook.push(`${m.phase}${how.late ? ' late' : ''}`) }), on = (kind) => x.w.emit({ kind, browserKey: KA, profileId: P1, sessionId: 's-a' });
      try { await readHeld(x); await attach(x.w); clock += SEC; await on('detach'); const early = hook.length; x.st.release(); await x.tr.readRecord(); clock += SEC; await on('attach'); return `${early}: ${hook.join()}`; }
      finally { x.st.off(); x.tr.shutdown(); } };
    { const k = await hooked('first-hook', R), kR = await hooked('first-hook-untold', UNTOLD); ok(k === '0: end late,start', '⑩ (b) …and the hook hears it when the record is home, said to be of the past; what comes after is not', k); ok(kR === '0: end,start', '⑩ CONTROL (b): a mark of the past told like one of now — its card would stand at the end of the chat — RED', kR); }
    // (c) what is asked meanwhile
    const TOLD = { status: 503, code: 'browser_record_reading', why: null, n: null };
    ok(a.early.reading === true && a.early.lines === 1 && a.early.list === 'browser_record_reading' && J10(a.early.route) === J10(TOLD) && J10(a.early.sess) === J10(TOLD) && a.late.route.status === 200 && a.late.route.n === 3 && a.late.sess.n === 1 && a.home === 1,
      '⑩ (c) AN ASK BEFORE THE RECORD IS HOME waits its short bound and is told that it is still being read — never an empty list; the pages are told when it is home, and then it is all there', { early: a.early, late: a.late, home: a.home });
    const aE = await held('first-empty', EMPTY, { RTmod: RTopen });
    ok(aE.early.route.status === 200 && aE.early.route.n === 0, '⑩ CONTROL (c): a list answered before it is read is empty — «no actions» of a browser that has some — RED', aE.early.route);
    // …and one that comes in time is answered without a word of it
    const inTime = async (name, RTmod) => { const x = start(name, R, { recordWaitMs: 60 * SEC });
      try { await readHeld(x); const r = ask(RTmod, x.tr, '/api/browser/actions', { browserKey: KA }); await new Promise((r2) => setImmediate(r2)); x.st.release(); return await r; }
      finally { x.st.off(); x.tr.shutdown(); } };
    { const g = await inTime('first-in-time', RT), gN = await inTime('first-in-time-not', RTnow); ok(g.status === 200 && g.n === 1, '⑩ (c) …one whose wait the read beats is answered with the list', g); ok(gN.status === 503, '⑩ CONTROL (c): an ask that waits for nothing is turned back beside a read that was about to land — RED', gN); }
    // (d) the pictures that wait for the record count in the recorder's one bound
    const pics = async (name, Rmod) => {
      const x = start(name, Rmod, { stepPicsMax: 20 }), { w, st, tr, said } = x, picks = new Set(), pickWas = T.afterFramePick;   // one step's two pictures are 18 bytes here
      T.afterFramePick = (q) => { picks.add(q.frames); return pickWas(q); };   // the frames each step's after picture is picked from
      try {
        await readHeld(x); await attach(w); action(w, K, 'p1'); clock += SEC; action(w, K, 'p2'); clock += SEC;
        const full = said.some((s) => s.includes('of pictures wait'));   // said while the record is still being read: the second step's pictures are not kept in memory
        const frames = picks.size === 2 ? [...picks].reduce((k, l) => k + l.length, 0) : 'no two steps';
        st.release(); await tr.readRecord(); await tr.whenWritten(); action(w, K, 'p3'); await tr.whenWritten();
        return { full, frames, steps: st.own(() => indexLines(w)).filter((e) => e.id !== OLD).map((e) => (e.before && e.after ? 'both' : `none, ${e.framesLost ? `${e.framesLost.why} ${e.framesLost.which.join('+')}` : 'nothing said'}`)) };
      } finally { T.afterFramePick = pickWas; st.off(); tr.shutdown(); }
    };
    const d = await pics('first-pics', R), dR = await pics('first-pics-unbound', NOBOUND), dF = await pics('first-pics-frames', FRAMES);
    ok(d.full === true && d.frames === 0 && J10(d.steps) === J10(['both', 'none, storage before+after', 'both']), '⑩ (d) THE PICTURES THAT WAIT count in the recorder\'s bound: past it a step waits without them and says so; the frames a picture was picked from do not wait with it; the record home, the next one keeps its own', d);
    ok(dR.full === false, '⑩ CONTROL (d): the pictures that wait for the record not counted — they are kept without a bound for as long as the read takes — RED', dR);
    ok(dF.frames > 0, '⑩ CONTROL (d): the frames a picture was picked from wait with the step, outside the bound — RED', dF);
    // (e) a stop before the record is home: what waited is on the disk, once; the next start has it all, and ends the browser the hub before left open
    const stop = async (name, Rmod) => {
      const x = start(name, Rmod), { w, st, tr } = x, n = () => st.own(() => `${indexLines(w).length} line(s), ${marksOf(w).length} mark(s)`);
      try {
        await readHeld(x); await attach(w); action(w, K, 's1'); tr.shutdown();
        const at = n(); st.release(); await tr.readRecord(); await new Promise((r) => setTimeout(r, 20));
        const after = n(), next = mkRecorder(w, []); const list = st.own(() => next.list({ profileId: P1 }).length), browsers = st.own(() => next.sessions({ browserKey: KA }).map((s) => (s.open ? 'open' : s.reason)).join(' ')); await next.whenWritten(); next.shutdown();
        return { at, after, list, browsers };
      } finally { st.off(); }
    };
    const e = await stop('first-stop', R), eR = await stop('first-stop-loses', STOPLOSES);
    ok(J10(e) === J10({ at: '2 line(s), 2 mark(s)', after: '2 line(s), 2 mark(s)', list: 2, browsers: 'open restart' }), '⑩ (e) A STOP WHILE THE RECORD IS READ: the start and the step that waited are written at the stop, once — the next start reads the step beside the old one, and the browser left open before is ended there', e);
    ok(eR.at === '1 line(s), 1 mark(s)', '⑩ CONTROL (e): a stop that forgets what waited has nothing of it on the disk — RED', eR);
    // …and THE END of a browser whose start is on the disk that was not read (the stop came first, or the disk refused): it has no session to
    // end — said once, by ids; the start stays open there for the next start to end
    const lostEnd = async (name, Rmod, { refused = false, ev = { kind: 'detach', browserKey: KA, sessionId: 's-a' } } = {}) => {
      const x = start(name, Rmod), { w, st, tr, said } = x;
      try {
        if (refused) { st.refuses = (n) => (n === BS.MARKERS_FILE ? 'EIO' : null); await tr.readRecord(); } else await readHeld(x);
        for (let i = 0; i < 2; i++) await w.emit({ ...ev, profileId: P1 });
        tr.shutdown(); st.refuses = null; st.release(); await tr.readRecord();
        const its = said.filter((s) => s.includes('may not be recorded')), next = mkRecorder(w, []), open = st.own(() => next.sessions({ browserKey: KA }).map((s) => (s.open ? 'open' : s.reason)).join(' ')); next.shutdown();
        return { said: its.length, code: (/not read \((\w+)\)/.exec(its[0] || '') || [])[1] || null, path: its.some((s) => s.includes(w.DATA)), open };
      } finally { st.off(); }
    };
    const STOPPED = { kind: 'browser-stopped', why: 'user' }, eE = [await lostEnd('first-end', R), await lostEnd('first-end-refused', R, { refused: true }), await lostEnd('first-end-stopped', R, { ev: STOPPED })], eL = await lostEnd('first-end-lost', ENDLOST), one = (code) => ({ said: 1, code, path: false, open: 'open' });
    ok(J10(eE) === J10([one('not_read'), one('EIO'), one('not_read')]), '⑩ (e) AN END WHOSE START WAS NOT READ — at a stop, of a list the disk refused, of a browser that was stopped — is said in the journal, once, with the reason; its start stays open for the next start to end', eE);
    ok(eL.said === 0, '⑩ CONTROL (e): that end goes and nothing says so — RED', eL);
    // (f) a list that cannot be read is said by name where it would have been empty; what is done from now on is recorded and answered —
    // and is on the disk behind the old steps at the next start, which reads both («new actions are still recorded»: the page's own words)
    const nextRead = async (w) => { const next = mkRecorder(w, []); try { await next.readRecord(); return next.list({ profileId: P1 }).map((s) => (s.id === OLD ? 'old' : 'new')).join(' ') + `, ${next.sessions({ browserKey: KA }).length} browser(s)`; } finally { next.shutdown(); } };
    const unread = async (name, RTmod, Rmod = R) => {
      const x = start(name, Rmod), { w, st, tr, said } = x; let r = null;
      try {
        st.refuses = (n) => (n === R.INDEX_FILE || n === BS.MARKERS_FILE ? 'EIO' : null); await tr.readRecord();
        const of = (q, where = '/api/browser/actions') => ask(RTmod, tr, where, q); r = { mine: await of({ browserKey: KA }), sess: await of({ browserKey: KA }, '/api/browser/sessions'), other: await of({ browserKey: KA, profile: P9 }) };
        await attach(w); action(w, K, 'u1'); await tr.whenWritten();
        r = { ...r, then: await of({ browserKey: KA }), lines: st.own(() => indexLines(w).length), path: said.some((s) => s.includes(w.DATA)) };
      } finally { st.off(); tr.shutdown(); }
      return { ...r, next: await nextRead(w) };
    };
    const SHUT = copy('for (let said = false; !laneStopped;) {', 'for (let said = false; !laneStopped && !readState.has(scope);) {', 'unread-list-takes-no-line');
    const f = await unread('first-unread', RT), fR = await unread('first-unread-empty', RTempty), fN = await unread('first-unread-shut', RT, SHUT), NOT_READ = { status: 503, code: 'browser_record_unread', why: 'EIO', n: null };
    ok(J10(f.mine) === J10(NOT_READ) && J10(f.sess) === J10(NOT_READ) && f.other.status === 200 && f.other.n === 0 && f.then.status === 200 && f.then.n === 1 && f.lines === 2 && !f.path,
      '⑩ (f) A LIST THE START COULD NOT READ: an empty answer is refused by name with the storage\'s code; another browser, whose list is no file, is answered «none»; a step made now is written behind the old lines and answered', f);
    ok(f.next === 'old new, 2 browser(s)', '⑩ (f) «NEW ACTIONS ARE STILL RECORDED»: the next start, whose disk answers, reads the step made in that state behind the old one, and both browsers', f.next);
    ok(fR.mine.status === 200 && fR.mine.n === 0, '⑩ CONTROL (f): an unread list answered as an empty one — RED', fR.mine);
    ok(fN.then.n === 1 && !/new/.test(fN.next), '⑩ CONTROL (f): a list that takes no line until it is read — the step is shown now and gone at the next start — RED', { then: fN.then, next: fN.next });
    // …WHICH LISTS AN ASK COVERS: a browser whose other half was read and names other conversations alone is none of its; the steps are not
    // the sessions; a session that stands with no step of it is no answer where its browser's list was not read
    const SESS = '/api/browser/sessions', covered = async (name, Rmod = R, RTmod = RT) => {
      const one = async (file, tag) => { const x = start(`${name}-${tag}`, Rmod), of = async (q, where = '/api/browser/actions') => { const r = await ask(RTmod, x.tr, where, q); return r.code ? `${r.status} ${r.code}` : r.n; };
        try { x.st.refuses = (n) => (n === file ? 'EIO' : null); await x.tr.readRecord(); return { mine: await of({ browserKey: KA }), another: await of({ browserKey: KB }), sessions: await of({ browserKey: KB }, SESS), asked: await of({ browserKey: KA, session: OPEN }, SESS) }; }
        finally { x.st.off(); x.tr.shutdown(); } };
      return { steps: await one(R.INDEX_FILE, 'steps'), marks: (({ mine, another, sessions }) => ({ mine, another, sessions }))(await one(BS.MARKERS_FILE, 'marks')) };
    };
    const NO = '503 browser_record_unread', c1 = await covered('first-covers'), cA = await covered('first-covers-all', COVERSALL), cS = await covered('first-covers-asked', R, RTsteps);
    ok(J10(c1) === J10({ steps: { mine: NO, another: 0, sessions: 0, asked: NO }, marks: { mine: 1, another: 0, sessions: 0 } }), '⑩ (f) AN ASK IS REFUSED FOR A LIST IT COVERS alone: a conversation whose marks stand on that browser, and the replay of a session whose steps were not read; one that never used it is answered «none»', c1);
    ok(cA.steps.another === NO, '⑩ CONTROL (f): every list taken for its own — a conversation that did nothing is told its record could not be read — RED', cA.steps);
    ok(cS.steps.asked === 0, '⑩ CONTROL (f): the replay of a session whose steps were not read is answered «the agent did not act» — RED', cS.steps);
    // …ONE TRY FOR EACH BROWSER: a file whose reading throws is that browser's alone
    const P0 = 'bp-00000000', bad = async (name, Rmod) => {
      const x = start(name, Rmod), of = async (q) => { const r = await ask(RT, x.tr, '/api/browser/actions', q); return r.code ? `${r.status} ${r.code}` : r.n; };
      try { fs.mkdirSync(path.join(x.w.DATA, 'browser-trace', P0)); x.st.garbles = (p) => p.includes(P0); await x.tr.readRecord(); return { it: await of({ browserKey: KA, profile: P0 }), others: await of({ browserKey: KA }), said: x.said.filter((s) => s.includes(P0)).length, path: x.said.some((s) => s.includes(x.w.DATA)) }; }
      finally { x.st.off(); x.tr.shutdown(); }
    };
    const b1 = await bad('first-bad-one', R), bR = await bad('first-bad-all', ONETRY);
    ok(J10(b1) === J10({ it: NO, others: 1, said: 2, path: false }), '⑩ (f) ONE BROWSER\'S BAD FILE ends its own read alone: it is said unread, the browsers after it are read', b1);
    ok(bR.others === NO, '⑩ CONTROL (f): one try for all — the first bad file leaves every browser after it unread (and says so: never an empty list) — RED', bR);
    // (h) a hub killed in the middle of a line: half of it stands at the list's end (and the marks'); the first line of the next hub is one of its own
    const torn = async (name, Rmod, { read = true, refused = false } = {}) => {
      const w = world(name), of = (n) => path.join(w.DATA, 'browser-trace', P1, n); plant(w); for (const n of [R.INDEX_FILE, BS.MARKERS_FILE]) fs.appendFileSync(of(n), '{"id":"tr-00000000');
      const st = readStage(w), tr = mkRecorder(w, [], Rmod); tr.install();
      try {
        if (refused) st.refuses = (n) => (n === R.INDEX_FILE || n === BS.MARKERS_FILE ? 'EIO' : null); if (read) await tr.readRecord();
        await attach(w); clock += SEC; action(w, K, 'h1'); clock += SEC; await w.emit({ kind: 'detach', browserKey: KA, profileId: P1, sessionId: 's-a' }); await tr.whenWritten();
      } finally { st.off(); tr.shutdown(); }
      const marks = fs.readFileSync(of(BS.MARKERS_FILE), 'utf8').split('\n').filter((l) => { try { return BS.isMarker(JSON.parse(l)); } catch { return false; } }).length;
      return `${(await nextRead(w)).split(',')[0]}, ${marks} mark(s)`;
    };
    const NOTAIL = copy("if (unknown || (text && !text.endsWith('\\n'))) halfLine.add(", 'if (false) halfLine.add(', 'end-not-looked-at');
    const ends = async (tag, Rmod) => ({ home: await torn(`first-torn-${tag}`, Rmod), byAsk: await torn(`first-torn-ask-${tag}`, Rmod, { read: false }), refused: await torn(`first-torn-unread-${tag}`, Rmod, { refused: true }) }), h = await ends('own', R), hR = await ends('red', NOTAIL);
    ok(J10(h) === J10({ home: 'old new, 2 mark(s)', byAsk: 'old new, 2 mark(s)', refused: 'old new, 3 mark(s)' }), '⑩ (h) HALF A LINE AT THE END of the list and of the marks (a hub killed as it wrote): the next hub\'s first step and its first mark stand on lines of their own — read off the loop, by the first asker, or not readable at all', h);
    ok(J10(hR) === J10({ home: 'old, 1 mark(s)', byAsk: 'old, 1 mark(s)', refused: 'old, 2 mark(s)' }), '⑩ CONTROL (h): written straight behind the half line — the step and the mark are gone at the next start — RED', hR);
    // (g) the panel meanwhile: the browser's row is answered, its record said as being read — and as not read where the disk refused it
    const panel = async (name, Rmod, refused = false) => {
      const x = start(name, Rmod), row = async () => ((await x.tr.housekeeping()).profiles.find((p) => p.id === P1) || {}).trace;
      try {
        if (refused) { x.st.refuses = (n) => (n === R.INDEX_FILE ? 'EIO' : null); await x.tr.readRecord(); return await row(); }
        await readHeld(x); const was = await row(); x.st.release(); await x.tr.readRecord(); return { was, is: await row() };
      } finally { x.st.off(); x.tr.shutdown(); }
    };
    const g = await panel('first-panel', R), gR = await panel('first-panel-none', NOWORD), gU = await panel('first-panel-unread', R, true), gN = await panel('first-panel-not-told', NOTSAID, true);
    ok(g.was.reading === true && g.was.n === 0 && !('used' in g.was) && !g.is.reading && !('unread' in g.is) && g.is.n === 1 && g.is.used > 0 && gU.n === 0 && gU.unread === 'EIO', '⑩ (g) THE PANEL answers while the record is read, each browser\'s record said as being read, no size of it; home, its figures; a record the disk refused, its code', { g, gU });
    ok(!gR.was.reading && gR.was.n === 0 && !('unread' in gN) && gN.n === 0, '⑩ CONTROL (g): neither is said — a browser that has actions is shown with none — RED', { was: gR.was, unread: gN });
  } finally { clearInterval(keep); }
}

// ═══ ⑪ B-574d «first read», THE PAGES (主开发 r15321): the record's own sentence where a list would stand, never «no actions»; asked again
//     by itself only while the server says «being read», ended by the first other reply; a hidden page asks nothing ═══
console.log('— ⑪ B-574d: the pages while the record is read — the Actions pane, a tool card, the replay window, the browsers panel');
{
  // a page small enough to hold: elements with their lists changed in place, a document that can be hidden
  const kin = (n) => (typeof n === 'string' ? Object.assign(new Nd('#text'), { own: n }) : n);
  class Nd {
    constructor(tag) { this.tag = tag; this.childNodes = []; this.parentNode = null; this.dataset = {}; this.style = {}; this.on = {}; this.own = ''; this.cls = new Set(); this.attrs = {}; }
    get className() { return [...this.cls].join(' '); } set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
    get classList() { const s = this.cls; return { add: (...c) => c.forEach((x) => s.add(x)), remove: (...c) => c.forEach((x) => s.delete(x)), contains: (c) => s.has(c), toggle: (c, on = !s.has(c)) => { if (on) s.add(c); else s.delete(c); return on; } }; }
    get textContent() { return this.own + this.childNodes.map((n) => n.textContent).join(''); } set textContent(v) { this.replaceChildren(); this.own = String(v); }
    set innerHTML(v) { this.textContent = ''; }
    get firstChild() { return this.childNodes[0] || null; } get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
    get nextElementSibling() { const k = this.parentNode ? this.parentNode.childNodes : []; return k[k.indexOf(this) + 1] || null; }
    get isConnected() { let e = this; while (e.parentNode) e = e.parentNode; return e === page.body; }
    remove() { const p = this.parentNode; if (p) p.childNodes.splice(p.childNodes.indexOf(this), 1); this.parentNode = null; }
    insertBefore(n, ref) { const k = kin(n); k.remove(); const i = ref ? this.childNodes.indexOf(ref) : -1; this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, k); k.parentNode = this; return k; }
    appendChild(n) { return this.insertBefore(n, null); } append(...ns) { ns.forEach((n) => this.appendChild(n)); } removeChild(n) { n.remove(); return n; }
    replaceChildren(...ns) { this.own = ''; for (const c of [...this.childNodes]) c.remove(); this.append(...ns); }
    all() { return this.childNodes.flatMap((c) => [c, ...c.all()]); }
    querySelectorAll(sel) { const c = String(sel).split('[')[0].slice(1); return this.all().filter((e) => e.cls.has(c)); } querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    closest(sel) { let e = this; while (e && !e.cls.has(String(sel).slice(1))) e = e.parentNode; return e; } contains(n) { return this === n || this.all().includes(n); }
    setAttribute(k, v) { this.attrs[k] = String(v); } addEventListener(k, fn) { this.on[k] = fn; } removeEventListener() { } focus() { } scrollIntoView() { }
    getBoundingClientRect() { return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; }
  }
  const page = { body: new Nd('body'), hidden: false, seen: new Set(), createElement: (t) => new Nd(t), createTextNode: (s) => kin(String(s)), addEventListener: (k, fn) => { if (k === 'visibilitychange') page.seen.add(fn); }, removeEventListener: (k, fn) => page.seen.delete(fn) };
  const show = (hidden) => { page.hidden = hidden; for (const fn of [...page.seen]) fn(); };
  const was = { document: globalThis.document, fetch: globalThis.fetch, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  const TV = await import('../src/lib/browser-trace-view.js'), RW = await import('../src/lib/browser-replay-window.js'), PM = await import('../src/lib/browser-panel-model.js'), SW = await import('../src/lib/browser-session-words.js');
  const zh = (await import('../src/lib/i18n-zh.js')).default, ja = (await import('../src/lib/i18n-ja.js')).default;
  const TVF = 'src/lib/browser-trace-view.js', RWF = 'src/lib/browser-replay-window.js', J = (x) => JSON.stringify(x);
  // a copy of a page module, without the lines that register it (`end` on: one page holds each once)
  const CUT = '\u0000', cutAt = (file, end) => (end ? anchored(read(file), end, CUT, file).split(CUT)[0] : read(file));
  const copy = async (file, end, from, to, tag) => import(M.write(file, anchored(cutAt(file, end), from, to, tag), 'pages-' + tag, { esm: true }));
  const TVend = '// B-acb9: the two CORE commands', RWend = 'export function installBrowserReplay';
  // the seconds of the re-ask are PLACED: each waits in `due` until the scene lets it go; every other timer of the pages runs at once
  const due = [], ran = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => was.setTimeout(r, 2)); }, passed = async () => { for (const fn of due.splice(0)) fn(); await ran(); };
  let reply = null, asked = 0;
  const READING = { error: 'the browser record is still being read — ask again in a moment', code: 'browser_record_reading' }, UNREAD = { error: 'the browser record could not be read', code: 'browser_record_unread', why: 'EIO' };
  const E1 = { id: 'tr-0000000000e1', at: 1700000000000, action: 'click', ok: true, text: 'click 1 1', params: { x: 1, y: 1 }, position: { kind: 'point', x: 1, y: 1 }, browserKey: KA, profileId: P1, browserSession: 'bs-0000aaaa' };
  const S1 = { id: 'bs-0000aaaa', browserKey: KA, profileId: P1, label: 'work', startAt: 1700000000000, endAt: 1700000060000, open: false, count: 1, durationMs: 60000, frameEntries: 0, framesRemoved: 0 };
  const LIST = { traceOn: true, limit: 1024 * MB, sessionId: 's-a', browserKey: KA, entries: [E1], sessions: [S1], entriesTotal: 1 }, NONE = { ...LIST, entries: [], sessions: [], entriesTotal: 0 };
  const A = 'The browser record is still being read — this list fills in by itself.', B2 = 'The browser record could not be read — VibeSpace reads it again at its next start; new actions are still recorded.', C = 'actions are still being read', C2 = 'actions could not be read', C3 = '{n} action(s), earlier ones could not be read';
  globalThis.document = page;
  globalThis.fetch = async () => { asked++; const r = reply; return { json: async () => r }; };
  globalThis.setTimeout = (fn, ms, ...a) => { if (ms === TV.RECORD_ASK_MS) { due.push(fn); return fn; } return was.setTimeout(fn, Math.min(ms || 0, 1), ...a); };
  globalThis.clearTimeout = (x) => { if (typeof x === 'function') { const i = due.indexOf(x); if (i >= 0) due.splice(i, 1); } else was.clearTimeout(x); };
  try {
    ok(SW.recordText(READING) === A && SW.recordText(UNREAD) === B2 && SW.recordText({ code: 'trace_off' }) === null && SW.recordText(null) === null && [A, B2, C, C2, C3].every((k) => !!zh[k] && !!ja[k]), '⑪ the words: «being read» and «could not be read» by the reply\'s code, nothing for any other; zh and ja');
    // (a) the Actions pane: its sentence, its number, its next ask
    const pane = async (T2 = TV) => {
      const tl = T2.createTraceTimeline({}, { sessionId: 's-a' }); page.body.appendChild(tl.el);
      const [count, empty] = ['.browser-live-trace-count', '.browser-live-trace-empty'].map((s) => tl.el.querySelector(s));
      const says = () => ({ head: count.textContent, body: empty.style.display === 'none' ? null : empty.textContent, rows: tl.el.querySelectorAll('.browser-live-trace-row').length, due: due.length });
      const load = async (r) => { reply = r; const p = tl.load({ profileId: P1 }), first = says(); await p; await ran(); return first; };
      return { tl, says, load, end: () => { tl.dispose(); tl.el.remove(); due.length = 0; } };
    };
    { const p = await pane(), first = await p.load(READING), told = p.says(); await passed(); const still = p.says(); reply = LIST; await passed(); const home = p.says(), n = asked; await passed();
      ok(first.body === null && first.head === '' && J(told) === J({ head: '', body: A, rows: 0, due: 1 }) && J(still) === J(told), '⑪ (a) THE ACTIONS PANE says that the record is still being read — no number, never «No actions yet», nor before the first reply — and asks again while the replies say so', { first, told, still });
      ok(home.rows === 1 && home.body === null && home.due === 0 && asked === n, '⑪ (a) …the list ends it: drawn, nothing asked any more', home); p.end(); }
    { const p = await pane(); await p.load(UNREAD); const u = p.says(); p.end(); const q = await pane(); await q.load(NONE); const none = q.says(); q.end();
      ok(J(u) === J({ head: '', body: B2, rows: 0, due: 0 }) && /^No actions yet/.test(none.body || '') && none.due === 0, '⑪ (a) a record that could not be read is said so and not asked again; an empty list is «No actions yet» as before', { u, none }); }
    { const p = await pane(); await p.load(READING); page.hidden = true; const n = asked; await passed(); const hidden = { asks: asked - n, waits: page.seen.size }; reply = LIST; show(false); await ran(); const back = p.says(); p.end();
      ok(J(hidden) === J({ asks: 0, waits: 1 }) && back.rows === 1 && page.seen.size === 0, '⑪ (a) A HIDDEN PAGE asks nothing; shown again, it asks at once', { hidden, back }); }
    { const p = await pane(); await p.load(READING); const n = due.length; p.tl.dispose(); const closed = due.length; reply = READING; const q = await pane(); const going = q.tl.load({ profileId: P1 }); q.tl.dispose(); await going; await ran(); const late = due.length; q.end(); p.end();
      ok(n === 1 && closed === 0 && late === 0, '⑪ (a) a closed window asks no more — neither the ask that was due nor one a late reply would start', { n, closed, late }); }
    { const Tx = await copy(TVF, TVend, "if (r && r.code === 'browser_record_reading' && ", 'if (r && r.error && ', 'asks-on'), p = await pane(Tx); await p.load(UNREAD); const u = p.says(); p.end(); ok(u.due === 1, '⑪ CONTROL (a): a page that asks again after any refusal — it would ask for as long as it is open — RED', u);
      const Th = await copy(TVF, TVend, 'if (!doc || !doc.hidden) { ask(); return; }', 'ask(); return;', 'asks-hidden'), q = await pane(Th); await q.load(READING); page.hidden = true; const n = asked; await passed(); const asks = asked - n; page.hidden = false; q.end(); ok(asks > 0, '⑪ CONTROL (a): a hidden page that asks — RED', asks);
      const Te = await copy(TVF, TVend, 'st.loading = false; st.record = recordText(r);', 'st.loading = false; if (r && r.code) r.error = null;', 'reads-as-empty'), z = await pane(Te); await z.load({ ...READING }); const e = z.says(); z.end(); ok(/^No actions yet/.test(e.body || ''), '⑪ CONTROL (a): the reply taken for an empty list — «No actions yet» of a browser that has some — RED', e); }
    // …a step pushed between «being read» and the list stands at its own time, below the older ones the list brings
    { const E2 = { ...E1, id: 'tr-0000000000e2', at: E1.at + SEC }, order = async (T2) => { const p = await pane(T2); await p.load(READING); p.tl.push(E2); reply = { ...LIST, entries: [E1, E2] }; await passed(); const ids = p.tl.el.querySelectorAll('.browser-live-trace-row').map((r) => (r.dataset.traceId === E1.id ? 'older' : 'pushed')).join(); p.end(); return ids; };
      const o = await order(TV), oR = await order(await copy(TVF, TVend, 'st.entries.sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0));', '', 'as-it-came'));
      ok(o === 'older,pushed', '⑪ (a) A STEP PUSHED BEFORE THE LIST CAME stands at its own time: «newest last» is true of the pane that filled in by itself', o); ok(oR === 'pushed,older', '⑪ CONTROL (a): the entries left as they came — the newest step stands first — RED', oR); }
    // …the live window's button: a number only once a list named one
    { const seen = async (T2) => { const p = await pane(T2), at = [p.tl.unread()]; await p.load(READING); at.push(p.tl.unread()); reply = NONE; await passed(); at.push(p.tl.unread()); p.tl.clear(); at.push(p.tl.unread()); p.end(); return at.map((u) => (u ? 'none' : 'number')).join(); };
      const s = await seen(TV), sR = await seen(await copy(TVF, TVend, '(!!st.record || !st.known)', '!!st.record', 'number-at-once'));
      ok(s === 'none,none,number,none', '⑪ (a) THE BUTTON «Actions» has no number before a list named one — not at the start, not while the record is read, not after a switch', s); ok(sR === 'number,none,number,number', '⑪ CONTROL (a): «Actions (0)» of a list nobody has read — RED', sR); }
    // (b) a pane switched while the first ask still waits — by the next load, or cleared at once as the live window does: the late reply is not drawn
    { const switched = async (T2, cleared) => { const p = await pane(T2), late = [], real = globalThis.fetch; globalThis.fetch = async (u) => (String(u).includes(P1) ? new Promise((r) => late.push(() => r({ json: async () => LIST }))) : { json: async () => NONE });
        const one = p.tl.load({ profileId: P1 }); let two = null; if (cleared) p.tl.clear(); else two = p.tl.load({ profileId: 'bp-00000002' }); await two; await ran(); for (const f of late) f(); await one; await ran(); globalThis.fetch = real; const out = `${late.length} late, ${p.says().rows} row(s), ${p.tl.sessionsCount()} session(s)`; p.end(); return out; };
      const s = [await switched(TV, false), await switched(TV, true)], sR = await switched(await copy(TVF, TVend, 'if (my !== st.seq) return;   // closed, cleared,', 'if (false) return;   // closed, cleared,', 'late-sessions'), true);
      ok(s.every((x) => x === '2 late, 0 row(s), 0 session(s)'), '⑪ (b) a reply that comes after the pane was switched — by the next load, or cleared first — is not drawn into the other one: neither the steps nor the sessions', s);
      ok(sR === '2 late, 0 row(s), 1 session(s)', '⑪ CONTROL (b): the sessions of the browser before, in the pane of the next — RED', sR); }
    // (c) a tool card in the chat
    { const card = () => { const m = new Nd('div'), h = new Nd('div'); m.className = 'chat-msg'; h.className = 'chat-browser-trace'; h.dataset.traceTs = String(E1.at); for (const c of ['btn', 'sum', 'strip', 'list']) { const x = new Nd('div'); x.className = 'chat-browser-trace-' + c; h.appendChild(x); } m.appendChild(h); return m; };
      const cards = async (T2) => { const list = new Nd('div'); page.body.appendChild(list); const m = card(); list.appendChild(m); const L = T2.createCardTraceLoader({ sessionId: 's-a', _messageList: list, app: {} }), sum = m.querySelector('.chat-browser-trace-sum'), rows = m.querySelector('.chat-browser-trace-list');
        reply = READING; L.observe(m); await ran(); m.querySelector('.chat-browser-trace-btn').on.click({ stopPropagation() { } }); const told = [sum.textContent, rows.textContent, due.length]; reply = LIST; await passed(); const home = [sum.textContent, due.length, m.querySelectorAll('.browser-trace-row').length];
        reply = READING; L.onStatus({ type: 'browser-trace-status', code: 'settings-lifted' }); await ran(); const again = due.length; L.dispose(); const closed = due.length; list.remove(); due.length = 0; return { told, home, again, closed }; };
      const c = await cards(TV), cR = await cards(await copy(TVF, TVend, 'if (st.disposed) return;\n    again.see(r);', 'if (st.disposed) return;', 'card-never-asks'));
      ok(J(c) === J({ told: [A, A, 1], home: ['1 action(s)', 0, 1], again: 1, closed: 0 }), '⑪ (c) A TOOL CARD says the same — its line and its open list —, fills in by itself, and a closed chat asks no more', c);
      ok(cR.home[0] === A && cR.home[2] === 0, '⑪ CONTROL (c): a card that says «fills in by itself» and never asks — RED', cR); }
    // (d) the replay window
    const replay = async (R2 = RW, first = READING) => {
      const win = { id: 'w1', content: new Nd('div') }, hears = []; page.body.appendChild(win.content);
      const app = { wm: { windows: new Map(), createWindow: () => win, setTitle() { } }, ws: { onGlobal: (fn) => hears.push(fn), offGlobal() { } } };
      reply = first; R2.openBrowserReplayWindow(app, { browserKey: KA, syncId: 'x' }); const q = (s) => win.content.querySelector(s), says = () => ({ head: q('.brp-head').textContent, body: q('.brp-empty').style.display === 'none' ? null : q('.brp-empty').textContent, sessions: win.content.querySelectorAll('.brp-session').length, due: due.length });
      const at0 = says(); await ran(); return { win, says, at0, hears, end: () => { win.onClose(); win.content.remove(); due.length = 0; } };
    };
    { const w = await replay(), told = w.says(); reply = LIST; await passed(); const home = w.says(); w.end();
      ok(w.at0.body === null && w.at0.head === 'Browsing records' && J(told) === J({ head: 'Browsing records', body: A, sessions: 0, due: 1 }) && home.head === 'Browsing records (1)' && home.sessions === 1 && home.due === 0 && home.body !== A, '⑪ (d) THE REPLAY WINDOW says it in the picture\'s place, no number and never «No browser sessions recorded», nor before the first reply; the list ends it', { at0: w.at0, told, home });
      const u = await replay(RW, UNREAD), un = u.says(); u.end(); const n = await replay(RW, NONE), none = n.says(); n.end(); const c = await replay(), d1 = due.length; c.win.onClose(); const d0 = due.length; c.end();
      ok(J(un) === J({ head: 'Browsing records', body: B2, sessions: 0, due: 0 }) && none.body === 'No browser sessions recorded for this conversation' && d1 === 1 && d0 === 0, '⑪ (d) …a record that could not be read is said and not asked again; an empty one says «none» as before; a closed window asks no more', { un, none, d1, d0 });
      const Rx = await copy(RWF, RWend, '    again.see(r);\n', '', 'never-asks-again'), x = await replay(Rx), xs = x.says(); x.end(); ok(xs.body === A && xs.due === 0, '⑪ CONTROL (d): a window that says «fills in by itself» and never asks — RED', xs); }
      // 主开发 r15360: another record chosen, and that one cannot be read — the steps of the one before go with it
      { const S2 = { ...S1, id: 'bs-0000bbbb', startAt: S1.startAt - 9 * SEC }, chosen = async (R2) => { const w = await replay(R2, { ...LIST, sessions: [S1, S2] }), at = () => [w.win.content.querySelectorAll('.brp-action').length, w.win.content.querySelectorAll('.brp-head').map((h) => h.textContent).join(' / ')], first = at();
          reply = UNREAD; w.win.content.querySelectorAll('.brp-session').find((r) => r.dataset.session === S2.id).onclick(); await ran(); const then = at(), body = w.says().body; w.end(); return { first, then, body }; };
        const s = await chosen(RW), sR = await chosen(await copy(RWF, RWend, 'st.of !== st.chosen) { st.entries = []; st.entriesTotal = 0; st.of = null; }', 'false) { }', 'steps-of-the-one-before'));
        ok(J(s.first) === J([1, 'Browsing records (2) / Actions (1)']) && J(s.then) === J([0, 'Browsing records / Actions']) && s.body === B2, '⑪ (d) …a record chosen that cannot be read is said so, with none of the steps of the one before and no number of its own', s);
        ok(sR.then[0] === 1, '⑪ CONTROL (d): the steps of the record before, listed under the one that could not be read — RED', sR); }
    // (f) whose record the button asks for, and which window is brought to the front (row B-8656: a clear hands the browser on, 主开发 r18415)
    { const opens = [], press = async (T2, r) => { const tl = T2.createTraceTimeline({ openBrowserReplay: (o) => opens.push(o) }, { sessionId: 's-a' }); page.body.appendChild(tl.el); reply = r; await tl.load({ profileId: P1 }); await ran(); const b = tl.el.querySelector('.browser-live-session-replay'); b.onclick({ stopPropagation() { }, preventDefault() { } }); tl.dispose(); tl.el.remove(); due.length = 0; return opens.pop(); };
      const o = await press(TV, { ...LIST, conversation: 'conv-b' }), n = await press(TV, LIST), oR = await press(await copy(TVF, TVend, 'conversation: st.conversation, session: x.id', 'session: x.id', 'button-by-browser'), { ...LIST, conversation: 'conv-b' });
      ok(J(o) === J({ browserKey: KA, conversation: 'conv-b', session: S1.id }) && n.conversation === null && n.browserKey === KA, '⑪ (f) THE BUTTON «Replay» of the live view names the conversation whose list it stands in, beside its browser; of a list that is nobody\'s, the browser alone', { o, n });
      ok(!('conversation' in oR), '⑪ CONTROL (f): a button that names the browser alone asks for what was done before the clear too — RED', oR);
      const rows = [{ sessionId: 'w-2', backendSessionId: 'conv-b', browserKey: KA, webuiName: 'the new one' }, { sessionId: 'w-3', backendSessionId: 'conv-a', webuiName: 'the one before' }];
      const front = async (R2, asks) => { const made = [], went = [], titles = [], windows = new Map(); let k = 0;
        const app = { sidebar: { _allSessions: rows }, goToWinId: (id) => went.push(id), wm: { windows, createWindow: (o) => { const win = { id: 'w' + (++k), type: o.type, content: new Nd('div') }; page.body.appendChild(win.content); windows.set(win.id, win); made.push(o); return win; }, setTitle: (id, s) => { titles[Number(id.slice(1)) - 1] = s; } }, ws: { onGlobal() { }, offGlobal() { } } };
        for (const q of asks) { reply = { ...LIST, conversation: q.conversation || null }; R2.openBrowserReplayWindow(app, q); await ran(); }
        for (const w of windows.values()) { w.onClose(); w.content.remove(); } due.length = 0; return { made: made.length, went: went.join(), titles: titles.map((s) => rows.map((x) => x.webuiName).filter((x) => String(s).includes(x)).join() || '-').join(' / ') }; };
      const [a, b, bare] = [{ browserKey: KA, conversation: 'conv-a', session: S1.id }, { browserKey: KA, conversation: 'conv-b', session: S1.id }, { browserKey: KA }];
      const two = await front(RW, [a, b, b, a]), one = await front(RW, [bare, b]), oneR = await front(await copy(RWF, RWend, 'a.conversation && b.conversation ? a.conversation === b.conversation : a.id === b.id', 'a.id === b.id', 'one-window-a-browser'), [a, b]);
      ok(two.made === 2 && two.went === 'w2,w1' && two.titles === 'the one before / the new one', '⑪ (f) THE REPLAY WINDOW is the conversation\'s: the one that was left and the new one have a window each with a title of its own, and a second press brings its own to the front', two);
      ok(one.made === 1 && one.went === 'w1' && one.titles === 'the new one', '⑪ (f) …a window that names nobody is the browser\'s, as before: the same browser asked for again brings it to the front', one);
      ok(oneR.made === 1 && oneR.went === 'w1', '⑪ CONTROL (f): a window known by its browser alone: the press of the new one brings the window of the one before to the front — RED', oneR);
      const byKey = await front(await copy(RWF, RWend, 'const r = itself || (tg.browserKey && rows.find((s) => s.browserKey === tg.browserKey && !(tg.conversation && (s.backendSessionId || s.claudeSessionId))));', 'const r = rows.find((s) => s.browserKey === tg.browserKey) || itself;', 'name-by-browser'), [a]);
      ok(byKey.titles === 'the new one', '⑪ CONTROL (f): a title by the browser first: the record of the one before under the name of the new one — RED', byKey); }
    // (e) the browsers panel: a row and its fold
    { const x = { w: { t: (s, p = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in p ? p[k] : m)) } }, txt = (trace, P = PM) => { const r = { id: P1, label: 'work', trace: { limit: 1024 * MB, ...trace } }; return J([P.usageLine(r, x), P.rowFold(r, x)]); }, twice = (s, w) => s.split(w).length === 3, SIZE = '0 of ';
      const r0 = txt({ n: 0 }), r1 = txt({ n: 0, reading: true }), r2 = txt({ n: 0, unread: 'EIO' }), r3 = txt({ n: 2, unread: 'EIO' });
      ok(twice(r0, 'no actions') && r0.includes(SIZE) && !r0.includes(C) && twice(r1, C) && !r1.includes('no actions') && !r1.includes(SIZE), '⑪ (e) THE PANEL\'s row and its fold say that the actions are still being read, in the place of «no actions» and of the size', { r1, r0 });
      ok(twice(r2, C2) && !r2.includes('no actions') && !r2.includes(SIZE) && twice(r3, C3.replace('{n}', '2')) && !r3.includes(SIZE), '⑪ (e) …and that they could not be read, beside the count of the new ones when there are some', { r2, r3 });
      const Pn = await copy('src/lib/browser-panel-model.js', null, "if (tr.reading) return t('actions are still being read');\n  if (tr.unread) return", 'if (false) return', 'panel-says-none'), n1 = txt({ n: 0, reading: true }, Pn), n2 = txt({ n: 0, unread: 'EIO' }, Pn);
      ok(twice(n1, 'no actions') && twice(n2, 'no actions'), '⑪ CONTROL (e): neither word known — «no actions» of a browser that has some — RED', { n1, n2 }); }
  } finally { Object.assign(globalThis, was); if (was.document === undefined) delete globalThis.document; }
}

tr1.shutdown();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
