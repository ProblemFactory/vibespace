#!/usr/bin/env node
// THE LEDGER'S COMMIT IN SLICES (lane hub-loop-stalls, 主开发 r10634 (9); src/usage-history.js `_walkAndAppend`). Measured on a scratch
// hub at 40 / 80 live conversations: the boot's longest named hold was the usage walk's first commit after a start — ONE turn over
// every row of the pass, its refusal filter JSON-parsing every row again for its id (107 / 198 ms). The commit
// now reads the ids kept as each row was built and lands the rows at most `commitSliceBytes` a turn, a mark
// (usage-history/commit-unlanded.json) keeping each shard's size since the cursors last landed. The legs, each beside its RED:
//   ① ONE TURN BOUNDED WHATEVER THE ROWS: the bytes appended to the shards in one loop turn, counted (a lazy turn mark armed at each
//      append: nothing spins) — at most one slice (and one row past it); RED the release's commit planted back: ONE turn holds all.
//   ② NO ROW PARSED AGAIN AT THE COMMIT: the ledger rows JSON-parsed while a cold first walk commits — 0; RED the release's: every row.
//   ③ A STOP AT EVERY SLICE BOUNDARY of a planted pass over two shards (the stop thrown by the slice seam, as a kill there: the
//      cursors unmoved, the mark left), then the next walk by a NEW instance (a restart: the cold ledger, the boot's own order) —
//      every request once in the shards and the totals equal to the unsliced pass's, at EVERY boundary; the cold tail window is cut
//      small in both forms (the field's 4 MiB against a commit of hundreds of MB, scaled to the plant); RED the form without the
//      mark's read: rows twice.
//   ④ NO HALF LEDGER BETWEEN TWO SLICES: a reader of the ledger at every slice boundary sees the rows before the commit, never part
//      of it; all of them after the cursor write; RED the reader without its cap: part of the pass between two slices.
//   ⑤ TWO STOPS IN A ROW, then a whole walk: the mark spans both (a shard it names keeps its older size) — every request once; RED the
//      older entry dropped.
//   ③b (主开发 r10737) THREE MORE STOPS: BEFORE the first slice (the mark alone on disk), AFTER the last before the cursor write LANDS
//      (R4: the mark goes when the cursors landed — RED the mark removed at the hand-over: rows twice), INSIDE an append (R2: a torn
//      last line never eats the next row — RED the slice without its leading line end: a request lost to every reader).
//   ⑥ R1 A MARK NOT READ (an I/O fault) is never «no mark»: the walk dropped by name, nothing appended; RED read as none: rows twice.
//   ⑦ R1 A MARK READ THAT IS NO MARK (torn bytes; another version): said once by name, the widest refusal — every request once;
//      RED taken as no mark: rows twice.
//   ⑧ R3 THE READERS NEVER LEFT CAPPED: the cursors' hand-over throws — the cap lifted, the next read sees the pass; RED capped.
//   ⑨ THE MARK's WRITE FAILS ⇒ nothing appended; RED the failure swallowed: rows with no mark under them.
//   ⑨b A SHARD THAT GAVE NO ANSWER AT THE MARK is never «no such shard» (row B-e5ba): nothing appended; RED taken for a new file: while
//      the slices run, whoever reads the ledger anew sees nothing of that month.
//   ⑩ THE CURSORS RELOADED between two slices ⇒ the mark stays, the next walk refuses what landed; RED the mark removed on that road.
//   ⑪ A READ OF A MARKED SHARD THAT COMES SHORT ⇒ the walk dropped by name; RED a short read taken as the end: rows twice.
//   ⑫ R6 A SHARD OF ANOTHER FILE SINCE THE MARK (a rename over it): its entry left to the other roads — rows may stand twice in the
//      FILE, never in a figure (the cache keeps the first row of an id): every request once in the cache, the totals the leg's own.
//   ⑬ AN APPEND THAT FAILS AFTER SOME SLICES: the landed ids kept from the commit's own lists — the set is exactly the ids that landed,
//      and no landed row is parsed from the failure to the walk's end; the next walk adds each request once (the mark's read refuses
//      them too, R1: a parse off the loop, a slice a turn). RED kept by nobody: none of the landed ids kept.
//   THE TRUTH IS THE LEG's OWN (r10737): the totals are the sum of the requests the leg generated, never the product's unsliced run.
// 主开发 r10917 (the short round's cure, lane hub-loop-stalls):
//   ⑭ S2 R2's EDGE: a torn last line that is a whole row lacking only its line end, on a shard the re-walk appends nothing to (every row
//      refused): its line end written anyway — the cache holds each request once. RED no line end without a row: the request out of every
//      figure until a later append.
//   ⑮ S3 R4's POSITIVE HALF: after a whole walk and the cursors' landing the mark is gone. RED a removal that does nothing: the mark
//      stays (every later walk would read a growing tail).
// B-574d (主开发 r15199 (3), lane bl-accounts): the slices are appended OFF THE LOOP, each landed (written and synced) in its shard's lane:
//   ① counts the appends made on the loop too (0; the release's: every one);
//   ⑯ A PAIRED MACHINE's APPEND CUT IN THE MIDDLE OF A ROW BETWEEN TWO SLICES: the next slice begins with a line end — every request of
//      the walk whole, the half row alone, the machine's batch sent again lands once. RED a lane that forgets the failed append: the
//      slice's first row glued to the half one and lost.
//   ⑰ (主开发 r15237 (4)) AN APPEND THAT DOES NOT ANSWER KEEPS ITS WALK WAITING: said once a walk by its code word (`walk-waits`), and the
//      scan asked meanwhile starts no second walk beside it; answered, the walk ends whole. RED: nothing said; said at each append; two walks.
//   ⑱ (round 429) THE ROWS A FAILED APPEND LEFT (written, its sync refused) are refused by the next walk as there already: the shard is
//      synced before that walk's cursors pass them. RED the sync not asked for: the cursors alone.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { onShardAppend, SHARD_FILE } from './lib/shard-append.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = scratch('usage-commit-slices');
const M = mutantCopies('usage-commit-slices', REPO);
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string — the arguments are swapped'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1500) : '')); } return !!c; };
const UHP = path.join(REPO, 'src/usage-history.js');
const SRC = fs.readFileSync(UHP, 'utf8');
const { UsageHistory } = require(UHP);
const cut = (src, a, b, tag) => { const i = src.indexOf(a); if (i < 0 || src.indexOf(a, i + 1) >= 0) throw new Error(`${tag}: its anchor is not in src/usage-history.js once («${a.slice(0, 60)}…»)`); return src.slice(0, i) + b + src.slice(i + a.length); };
// THE RELEASE's COMMIT (0e9dc6973, verbatim): the filter that parses every row again, every shard appended whole in one turn
const OLD_COMMIT = "      const partial = this._partialRids || null;\n      const refuses = partial ? (id) => partial.has(id) || !!(knows && knows(id)) : knows;\n      if (refuses) for (const shard of Object.keys(shardBuffers)) shardBuffers[shard] = shardBuffers[shard].filter((l) => { let rid = null; try { rid = JSON.parse(l).rid; } catch { } if (rid && refuses(rid)) { reAppended++; return false; } return true; });\n      added -= reAppended;\n      if (reAppended) console.log(`[usage-history] the walk met ${reAppended} request${reAppended === 1 ? '' : 's'} the ledger already holds (a re-walk after a lost cursor write${tailRids ? ' — the ledger cold: its shards\\' tails read' : ''}) — not appended again`);\n      this._lastReWalked = reAppended;\n      const landed = [];\n      try {\n        for (const [shard, lines] of Object.entries(shardBuffers)) {\n          if (lines.length) { appendedNow = true; const text = lines.join('\\n') + '\\n'; timedSync('usage-shards.write', () => fs.appendFileSync(shard, text)); landed.push(lines); if (this._evCache) this._evCache.checkedAt = 0; } // our own append ⇒ next _loadEvents re-checks (2.369.36 throttle)\n        }\n      } catch (e) {   // B-6ded list 4: an append failed after others landed — what landed is known to the next walk's filter\n        if (landed.length) { const p = this._partialRids || (this._partialRids = new Set()); for (const ls of landed) for (const l of ls) { try { const rid = JSON.parse(l).rid; if (rid) p.add(rid); } catch { } } }\n        throw e;\n      }\n";   // the release's block, quoted (stale-pins: kept)
const NEW_HEAD = '      const partial = this._partialRids || null, stopped = unlanded';
const R5919 = '      // r5919 (1) (the pace unit)';
const releaseCommit = (src) => { const i = src.indexOf(NEW_HEAD), j = src.indexOf(R5919, i); if (i < 0 || j < 0) throw new Error('the commit block is not where the red expects it'); return src.slice(0, i) + OLD_COMMIT + src.slice(j); };
const TAIL = 'const TAIL_DEDUP_MIN = 256 * 1024, TAIL_DEDUP_MAX = 4 * 1024 * 1024;';
const smallTail = (src) => cut(src, TAIL, 'const TAIL_DEDUP_MIN = 512, TAIL_DEDUP_MAX = 1024;   // ③: the cold tail window, cut small', 'the tail window');
const UH_SMALL = M.load('src/usage-history.js', smallTail(SRC), 'small-tail').UsageHistory;
const UH_NOMARK = M.load('src/usage-history.js', cut(smallTail(SRC), '      const unlanded = await this._unlandedRids(Object.keys(shardBuffers).map((sh) => path.basename(sh)));\n', '      const unlanded = null;   // RED ③: the mark never read\n', 'no mark read'), 'no-mark-read').UsageHistory;
const UH_RELEASE = M.load('src/usage-history.js', releaseCommit(SRC), 'release-commit').UsageHistory;
const small = smallTail(SRC);
const UH_DROPOLD = M.load('src/usage-history.js', cut(small, "      if (!keepOld) shards[fn] = { size, ino };", "      shards[fn] = { size, ino };   // RED ⑤: the older entry dropped", 'drop older'), 'drop-older').UsageHistory;
const UH_HANDOVER = M.load('src/usage-history.js', cut(small, "      if (markGen != null && this._cursorsJson === JSON.stringify(this._cursors)) await this._clearUnlandedIf(markGen);", "      if (markGen != null) await this._clearUnlandedIf(markGen);   // RED R4: the mark removed at the hand-over", 'mark at hand-over'), 'mark-at-handover').UsageHistory;
const UH_NONL = M.load('src/usage-history.js', cut(small, 'const torn = this._commitNeedNl && this._commitNeedNl.delete(shard);', 'const torn = false;   // RED R2', 'no line end'), 'no-line-end').UsageHistory;
const UH_UNREADNONE = M.load('src/usage-history.js', cut(small, "return { unread: `${COMMIT_MARK}: ${(e && e.code) || (e && e.message) || e}`, cause: `mark|${(e && e.code) || 'error'}` }; }", 'return null; }   // RED R1: not read taken as no mark', 'unread as none'), 'unread-as-none').UsageHistory;
const UH_SHAPENONE = M.load('src/usage-history.js', cut(small, "      mark = { v: COMMIT_MARK_V, shards: Object.fromEntries(passShards.map((fn) => [fn, { size: 0, ino: null }])) };", '      return { ids: new Set(), mark: null };   // RED R1: no mark of this shape taken as none', 'shape as none'), 'shape-as-none').UsageHistory;
const UH_CAPPED = M.load('src/usage-history.js', cut(SRC, '    } finally { this._scanning = false; if (this._commitCaps) this._liftCaps(); }', '    } finally { this._scanning = false; }   // RED R3', 'left capped'), 'left-capped').UsageHistory;
const UH_NOSHARD = M.load('src/usage-history.js', cut(small, "catch (e) { if (!(e && e.code === 'ENOENT')) throw e; st = null; }", 'catch { st = null; }   // RED ⑨b: no answer taken for no shard', 'no answer is no shard'), 'no-answer-no-shard').UsageHistory;
const UH_SWALLOW = M.load('src/usage-history.js', cut(small, "{ where: `[usage-history] ${COMMIT_MARK}`, say: (l) => console.warn(l) }));", "{ where: `[usage-history] ${COMMIT_MARK}`, say: (l) => console.warn(l) })).catch(() => { });   // RED ⑨: the mark's failure swallowed", 'mark failure swallowed'), 'mark-swallowed').UsageHistory;
const UH_RELOADCLEAR = M.load('src/usage-history.js', cut(small, "              if (this._cursors !== cursorsAtStart) { this._liftCaps(); return { added: 0, filesTouched, dropped: 'cursors-reloaded' }; }", "              if (this._cursors !== cursorsAtStart) { this._liftCaps(); await this._clearUnlandedIf(this._commitMarkGen); return { added: 0, filesTouched, dropped: 'cursors-reloaded' }; }   // RED ⑩ (r10917 M1: the commit's own generation's name)", 'reload clears'), 'reload-clears').UsageHistory;
const UH_SHORTEND = M.load('src/usage-history.js', cut(small, "          if (!(bytesRead > 0)) return { unread: `${fn}: ${pos - at.size} of ${st.size - at.size} bytes`, cause: `${fn}|short` };", '          if (!(bytesRead > 0)) break;   // RED ⑪: a short read taken as the end', 'short as end'), 'short-as-end').UsageHistory;
const UH_NOPARTIAL = M.load('src/usage-history.js', cut(small, '        if (landed.length) { const p = this._partialRids || (this._partialRids = new Set()); for (const ids of landed) for (const rid of ids) if (rid) p.add(rid); }', '        // RED ⑬: what landed is kept by nobody', 'no partial'), 'no-partial').UsageHistory;
const UH_NOCAP = M.load('src/usage-history.js', cut(SRC, "    const lim = capAt !== undefined && capAt < st.size ? Math.max(capAt, consumed) : st.size;\n", '    const lim = st.size;   // RED ④: the reader without its cap\n', 'no reader cap'), 'no-reader-cap').UsageHistory;
const UH_ENDLESS = M.load('src/usage-history.js', cut(small, 'if (keep.length || endNl) {', 'if (keep.length) {', 'no line end without a row'), 'endless').UsageHistory;
const UH_KEEPMARK = M.load('src/usage-history.js', cut(small, 'try { await fs.promises.unlink(path.join(this.dir, COMMIT_MARK)); }', 'try { /* RED ⑮: the removal does nothing */ }', 'the mark kept'), 'keep-mark').UsageHistory;

const S1 = '11111111-2222-4333-8444-555555555555', S2 = '66666666-7777-4888-8999-aaaaaaaaaaaa';
// 主开发 r13456 (2): THE TWO MONTHS ARE TAKEN FROM THE RUN'S OWN CLOCK. The ledger cuts its hot window (45 days, src/cache-bounds.js
// LEDGER_WINDOW_DAYS) by the REAL clock (src/usage-history.js _trimSteps / _take) and the cache legs count the hot rows alone: stamps
// written on 2026-11-12 and 2026-12-12 (as this suite stood) went cold from 2026-12-27, 120 rows becoming 40, then none. LATE: ten
// minutes before NOW (in a month's first hour, an hour before that month began); EARLY: an hour before LATE's month began — two
// UTC months (two shards), both inside the window on every day. The RED at the end reads the same rows past the window.
const NOW0 = Date.now(), monthOf = (ms) => { const d = new Date(ms); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1); };
const LATE = monthOf(NOW0) <= NOW0 - 3600e3 ? NOW0 - 600e3 : monthOf(NOW0) - 3600e3, EARLY = monthOf(LATE) - 3600e3;
const line = (k, month) => JSON.stringify({ type: 'assistant', requestId: `req_${k}`, timestamp: new Date((month === 'early' ? EARLY : LATE) + k * 1000).toISOString(), cwd: '/srv/proj/a',
  message: { id: `msg_${k}`, model: 'claude-fable-5', usage: { input_tokens: 100 + k, output_tokens: 20 } } }) + '\n';
let sceneNo = 0;
const scene = () => { const root = path.join(ROOT, 'sc-' + (++sceneNo)), home = path.join(root, 'home'), data = path.join(root, 'data'), A = path.join(home, '.claude', 'projects', '-srv-proj-a'); fs.mkdirSync(A, { recursive: true }); fs.mkdirSync(data, { recursive: true }); return { home, data, A }; };
const plant = (sc, from, to) => { for (let k = from; k <= to; k++) fs.appendFileSync(path.join(sc.A, (k % 2 ? S1 : S2) + '.jsonl'), line(k, k % 3 ? 'early' : 'late')); };   // two months: two shards
const open = (sc, UH, { slice = 2048, onSlice = null } = {}) => { const prev = process.env.CODEX_HOME; process.env.CODEX_HOME = path.join(sc.home, '.codex'); try { return new UH({ dataDir: sc.data, homeDir: sc.home, scanBudgetBytes: 1 << 20, scanYield: () => new Promise(setImmediate), commitSliceBytes: slice, onCommitSlice: onSlice }); } finally { if (prev === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prev; } };
const walk = async (h) => { h._lastScanAt = 0; const r = h.scan(true); return r && typeof r.then === 'function' ? await r : r; };
const shards = (h) => fs.readdirSync(h.dir).filter((f) => /^events-\d{4}-\d{2}\.ndjson$/.test(f)).sort();
const ledger = (h) => { const ids = []; let sum = 0; for (const f of shards(h)) for (const l of fs.readFileSync(path.join(h.dir, f), 'utf8').split('\n')) { if (!l) continue; const r = JSON.parse(l); ids.push(r.rid); sum += r.i || 0; } return { lines: ids.length, distinct: new Set(ids).size, sum, shards: shards(h).length }; };
const J = JSON.stringify;
const N = 120;
const EXPECT = (n) => { let s = 0; for (let k = 1; k <= n; k++) s += 100 + k; return s; };   // THE TRUTH IS THE LEG's OWN: each request k carries input_tokens 100 + k
const seen = (h) => { const ids = []; let sum = 0, torn = 0; for (const f of shards(h)) for (const l of fs.readFileSync(path.join(h.dir, f), 'utf8').split('\n')) { if (!l) continue; let r = null; try { r = JSON.parse(l); } catch { torn++; continue; } ids.push(r.rid); sum += r.i || 0; } const first = new Map(); for (let i = 0; i < ids.length; i++) if (!first.has(ids[i])) first.set(ids[i], i); return { lines: ids.length, distinct: new Set(ids).size, sum, torn }; };   // what a reader of the lines can see
const quiet = async (fn) => { const e0 = console.error, l0 = console.log; console.error = () => { }; console.log = () => { }; try { return await fn(); } finally { console.error = e0; console.log = l0; } };

console.log('① ONE TURN BOUNDED WHATEVER THE ROWS: the bytes appended to the shards in one loop turn');
const A0 = fs.appendFileSync, TURN = { on: false, n: 0, armed: false, per: new Map(), sync: 0 };
const turnMark = () => { if (TURN.armed) return; TURN.armed = true; setImmediate(() => { TURN.armed = false; TURN.n++; }); };
const turnBytes = (data) => { TURN.per.set(TURN.n, (TURN.per.get(TURN.n) || 0) + Buffer.byteLength(String(data))); turnMark(); };
fs.appendFileSync = function (f, data, ...rest) { if (TURN.on && SHARD_FILE.test(String(f))) { TURN.sync++; turnBytes(data); } return A0.call(this, f, data, ...rest); };
const undoTurns = onShardAppend((f, text, write) => { if (TURN.on) turnBytes(text); return write(text); });   // B-574d: the tree's appends are off the loop
{
  const turns = async (UH) => { const sc = scene(); plant(sc, 1, N); const h = open(sc, UH); TURN.per = new Map(); TURN.sync = 0; TURN.on = true; try { await quiet(() => walk(h)); } finally { TURN.on = false; } const all = [...TURN.per.values()]; return { total: all.reduce((a, b) => a + b, 0), turns: all.length, max: Math.max(0, ...all), sync: TURN.sync, led: ledger(h) }; };
  const g = await turns(UsageHistory), r = await turns(UH_RELEASE);
  const row = Buffer.byteLength(line(N, 11)) * 2;   // a row of the ledger is under twice a transcript line here
  ok(g.led.distinct === N && g.turns >= 4 && g.max <= 2048 + row && g.sync === 0, `the commit lands ${g.total} bytes over ${g.turns} loop turns, at most ${g.max} in one (the slice 2048 and one row past it), ${g.sync} appends made ON the loop (B-574d) — every request once (${g.led.distinct} of ${N})`, g);
  ok(r.led.distinct === N && r.turns <= 1 && r.max === r.total && r.sync > 0, `RED (the release's commit, planted back): ONE turn holds all ${r.total} bytes of the pass (${r.turns} turn), its ${r.sync} appends made on the loop`, r);
}
undoTurns(); fs.appendFileSync = A0;

console.log('② NO ROW PARSED AGAIN AT THE COMMIT: the ledger rows JSON-parsed while a cold first walk commits');
{
  const parsed = async (UH) => { const sc = scene(); plant(sc, 1, N); const h = open(sc, UH); const P0 = JSON.parse; let rows = 0; JSON.parse = function (t, ...rest) { if (typeof t === 'string' && t.startsWith('{"rid":"req_')) rows++; return P0.call(this, t, ...rest); }; try { await quiet(() => walk(h)); } finally { JSON.parse = P0; } return { rows, led: ledger(h) }; };
  const g = await parsed(UsageHistory), r = await parsed(UH_RELEASE);
  ok(g.rows === 0 && g.led.distinct === N, `the commit parses ${g.rows} ledger rows (the ids kept as each row was built), every request once`, g);
  ok(r.rows >= N, `RED (the release's commit): ${r.rows} ledger rows parsed again by its filter — every row of the pass`, r);
}

console.log('③ A STOP AT EVERY SLICE BOUNDARY, then the next walk by a new instance: every request once, the totals the unsliced pass\'s');
const whole = await (async () => { const sc = scene(); plant(sc, 1, N); const h = open(sc, UsageHistory, { slice: Infinity }); await quiet(() => walk(h)); return ledger(h); })();
let SLICES = 0;
{ const sc = scene(); plant(sc, 1, N); const h = open(sc, UH_SMALL, { onSlice: () => { SLICES++; } }); await quiet(() => walk(h)); }
const stopAt = async (UH, b) => {
  const sc = scene(); plant(sc, 1, N);
  const h1 = open(sc, UH, { onSlice: ({ slice }) => { if (slice === b) throw Object.assign(new Error('stopped at a slice boundary'), { stopped: true }); } });
  const r1 = await quiet(() => walk(h1));
  const mark = fs.existsSync(path.join(h1.dir, 'commit-unlanded.json'));
  const h2 = open(sc, UH);   // the restart: a new instance, its ledger cold
  const r2 = await quiet(() => walk(h2));
  return { b, stopped: !!(r1 && r1.error), mark, after: ledger(h2), reWalked: r2 && r2.reWalked };
};
{
  const g = [], r = [];
  for (let b = 1; b < SLICES; b++) { g.push(await stopAt(UH_SMALL, b)); r.push(await stopAt(UH_NOMARK, b)); }
  const good = g.filter((x) => x.stopped && x.mark && x.after.lines === N && x.after.distinct === N && x.after.sum === EXPECT(N) && x.after.shards === whole.shards);
  ok(SLICES >= 6 && whole.distinct === N && whole.shards === 2 && good.length === SLICES - 1, `a stop at each of the ${SLICES - 1} slice boundaries of a ${N}-request pass over two shards (the mark left, the cursors unmoved), then a restart's walk: ${good.length} of ${SLICES - 1} hold every request once with the unsliced totals (${whole.sum})`, g.filter((x) => !good.includes(x)).slice(0, 3));
  const twice = r.filter((x) => x.after.lines > x.after.distinct);
  ok(twice.length > 0, `RED (the mark never read; the same small tail window): rows TWICE after a stop at ${twice.length} of ${SLICES - 1} boundaries (the most: ${Math.max(0, ...twice.map((x) => x.after.lines - x.after.distinct))} rows) — the tail road alone does not know what a stopped commit landed`, r.slice(0, 2));
}

console.log('④ NO HALF LEDGER BETWEEN TWO SLICES: a reader at every slice boundary sees the rows before the commit, never part of it');
{
  // the reader's view: after a refresh of the ledger's cache, how many of the planted requests it knows (hot or cold rows alike)
  const known = (h, n) => { h._loadEvents(); let k = 0; for (let i = 1; i <= n; i++) if (h.ledgerKnowsId('req_' + i)) k++; return k; };
  const reads = async (UH) => {
    const sc = scene(); plant(sc, 1, 40);
    const seen = [];
    let h = null; h = open(sc, UH, { onSlice: () => { if (h && h._evCache) seen.push(known(h, 40 + N)); } });
    await quiet(() => walk(h));
    const before = known(h, 40 + N);
    seen.length = 0; plant(sc, 41, 40 + N);
    await quiet(() => walk(h));
    if (h._evCache) h._evCache.checkedAt = 0;
    const after = known(h, 40 + N);
    return { before, between: [...new Set(seen)], after, slices: seen.length };
  };
  const g = await reads(UsageHistory), r = await reads(UH_NOCAP);
  ok(g.before === 40 && g.slices >= 4 && g.between.length === 1 && g.between[0] === 40 && g.after === 40 + N, `at each of ${g.slices} slice boundaries the reader knows ${J(g.between)} requests — the ledger before the commit — and all ${g.after} after the cursor write`, g);
  ok(r.between.some((n) => n > 40 && n < 40 + N), `RED (the reader without its cap): part of the pass between two slices — ${J(r.between)}`, r);
}

console.log('⑤ TWO STOPS IN A ROW, then a whole walk: the mark spans both');
{
  const sc = scene(); plant(sc, 1, N);
  const stopper = (b) => ({ onSlice: ({ slice }) => { if (slice === b) throw Object.assign(new Error('stopped'), { stopped: true }); } });
  await quiet(() => walk(open(sc, UH_SMALL, stopper(2))));
  await quiet(() => walk(open(sc, UH_SMALL, stopper(3))));
  const h3 = open(sc, UH_SMALL); await quiet(() => walk(h3));
  const led = ledger(h3);
  ok(led.lines === N && led.distinct === N && led.sum === EXPECT(N), `a stop at slice 2, a restart that stops at slice 3, a restart that walks whole: ${led.lines} rows, ${led.distinct} distinct of ${N}, the totals the leg's own (${led.sum})`, led);
  const sc2 = scene(); plant(sc2, 1, N);
  await quiet(() => walk(open(sc2, UH_DROPOLD, stopper(2)))); await quiet(() => walk(open(sc2, UH_DROPOLD, stopper(3))));
  const h4 = open(sc2, UH_DROPOLD); await quiet(() => walk(h4)); const red = ledger(h4);
  ok(red.lines > red.distinct, `RED (the older entry dropped at the second stop): ${red.lines - red.distinct} rows twice`, red);
}

const stop = (why) => Object.assign(new Error(why), { stopped: true });
const markOf = (sc) => path.join(sc.data, 'usage-history', 'commit-unlanded.json');
const stopAtSlice = (b) => ({ onSlice: ({ slice }) => { if (slice === b) throw stop('stopped at a slice boundary'); } });

console.log('③b THREE MORE STOPS: before the first slice, after the last before the cursors land, inside an append');
{
  // BEFORE the first slice: the mark alone on disk, nothing appended
  { const sc = scene(); plant(sc, 1, N); const h1 = open(sc, UH_SMALL); const m0 = h1._markUnlanded; h1._markUnlanded = async function (...a) { await m0.apply(this, a); throw stop('stopped before the first slice'); };
    const r1 = await quiet(() => walk(h1)); const alone = fs.existsSync(markOf(sc)) && shards(h1).every((f) => fs.statSync(path.join(h1.dir, f)).size === 0);
    const h2 = open(sc, UH_SMALL); await quiet(() => walk(h2)); const led = ledger(h2);
    ok(!!(r1 && r1.error) && alone && led.distinct === N && led.lines === N && led.sum === EXPECT(N), `a stop BEFORE the first slice (the mark on disk, ${alone ? 'nothing' : 'something'} appended), then a restart: every request once, the totals the leg's own (${led.sum})`, { r1, led }); }
  // AFTER the last slice, before the cursor write lands (a kill then): the mark stays until cursors that hold the commit LAND
  const afterLast = async (UH) => { const sc = scene(); plant(sc, 1, N); const h1 = open(sc, UH); h1._writeCursors = () => true;   // handed, never landed
    await quiet(() => walk(h1)); await new Promise(setImmediate); const left = fs.existsSync(markOf(sc));
    const h2 = open(sc, UH); await quiet(() => walk(h2)); return { left, led: ledger(h2) }; };
  const g = await afterLast(UH_SMALL), r = await afterLast(UH_HANDOVER);
  ok(g.left && g.led.lines === N && g.led.distinct === N && g.led.sum === EXPECT(N), `a stop AFTER the last slice before the cursors landed: the mark still on disk, the restart's walk adds each request once (${g.led.lines} rows)`, g);
  ok(r.led.lines > r.led.distinct, `RED (the mark removed at the hand-over — the release's window): ${r.led.lines - r.led.distinct} rows twice after that stop`, r);
  // INSIDE an append (a kill mid-write): a torn last line; the next life's first slice on that shard begins with a line end
  const inside = async (UH) => { const sc = scene(); plant(sc, 1, N); const h1 = open(sc, UH); let n = 0;
    const undo = onShardAppend(async (f, text, write) => { if (++n === 2) { await write(text.slice(0, Math.floor(text.length / 2))); throw stop('killed inside an append'); } return write(text); });
    try { await quiet(() => walk(h1)); } finally { undo(); }
    const h2 = open(sc, UH); await quiet(() => walk(h2)); return seen(h2); };
  const gi = await inside(UH_SMALL), ri = await inside(UH_NONL);
  ok(gi.torn === 1 && gi.distinct === N && gi.sum === EXPECT(N), `a stop INSIDE an append (half a slice written, its last line torn), then a restart: the torn line stands alone, every request once to a reader (${gi.distinct} of ${N}, the totals the leg's own)`, gi);
  ok(ri.distinct < N, `RED (the slice without its leading line end): the next row joins the torn line — ${N - ri.distinct} request(s) lost to every reader`, ri);
}

console.log('⑥ R1 A MARK NOT READ is never «no mark»');
{
  const run = async (UH) => { const sc = scene(); plant(sc, 1, N); await quiet(() => walk(open(sc, UH, stopAtSlice(2))));
    const before = shards(open(sc, UH)).map((f) => fs.statSync(path.join(sc.data, 'usage-history', f)).size).join(',');
    const RF = fs.promises.readFile, said = [], w0 = console.warn;
    fs.promises.readFile = function (f, ...a) { if (String(f).endsWith('commit-unlanded.json')) return Promise.reject(Object.assign(new Error('EIO: i/o error'), { code: 'EIO' })); return RF.call(this, f, ...a); };
    const h2 = open(sc, UH); let r2; console.warn = (...x) => said.push(x.join(' '));
    try { r2 = await walk(h2); } finally { fs.promises.readFile = RF; console.warn = w0; }
    const after = shards(h2).map((f) => fs.statSync(path.join(h2.dir, f)).size).join(',');
    const h3 = open(sc, UH); await quiet(() => walk(h3)); return { r2, same: before === after, said: said.filter((l) => l.includes('commit-unlanded.json')).length, led: ledger(h3) }; };
  const g = await run(UH_SMALL), r = await run(UH_UNREADNONE);
  ok(g.r2 && g.r2.dropped === 'unlanded-unread' && g.same && g.said === 1 && g.led.lines === N && g.led.distinct === N, `the mark's read fails (EIO): the walk dropped by name (${g.r2 && g.r2.dropped}), nothing appended, said once; the next walk adds each request once`, g);
  ok(r.led.lines > r.led.distinct, `RED (not read taken as no mark): ${r.led.lines - r.led.distinct} rows twice`, r);
}

console.log('⑦ R1 A MARK READ THAT IS NO MARK — said once, the widest refusal');
{
  for (const [what, bytes] of [['torn bytes', '{"v":1,"at":12,"shar'], ['another version', JSON.stringify({ v: 2, at: 1, shards: {} })]]) {
    const run = async (UH) => { const sc = scene(); plant(sc, 1, N); await quiet(() => walk(open(sc, UH, stopAtSlice(2)))); fs.writeFileSync(markOf(sc), bytes);
      const said = [], w0 = console.warn; console.warn = (...x) => said.push(x.join(' ')); const h2 = open(sc, UH);
      try { await walk(h2); } finally { console.warn = w0; } return { said: said.filter((l) => l.includes('is no commit mark')).length, led: ledger(h2) }; };
    const g = await run(UH_SMALL), r = await run(UH_SHAPENONE);
    ok(g.said === 1 && g.led.lines === N && g.led.distinct === N && g.led.sum === EXPECT(N), `a mark of ${what}: said once by name, the widest refusal — every request once (${g.led.lines} rows)`, g);
    ok(r.led.lines > r.led.distinct, `RED (${what} taken as no mark): ${r.led.lines - r.led.distinct} rows twice`, r);
  }
}

console.log('⑧ R3 THE READERS NEVER LEFT CAPPED — the cursors\' hand-over throws');
{
  const run = async (UH) => { const sc = scene(); plant(sc, 1, 40); const h = open(sc, UH); await quiet(() => walk(h)); plant(sc, 41, 40 + N);
    const w0 = h._writeCursors; h._writeCursors = function () { throw new Error('the hand-over threw'); };
    const r = await quiet(() => walk(h)); h._writeCursors = w0; if (h._evCache) h._evCache.checkedAt = 0; h._loadEvents();
    let k = 0; for (let i = 1; i <= 40 + N; i++) if (h.ledgerKnowsId('req_' + i)) k++; return { r, capped: !!h._commitCaps, k }; };
  const g = await run(UsageHistory), r = await run(UH_CAPPED);
  ok(g.r && !!g.r.error && !g.capped && g.k === 40 + N, `the hand-over threw (${g.r && g.r.error}): the cap lifted at the walk's end, the next read sees the pass (${g.k} of ${40 + N})`, g);
  ok(r.capped && r.k < 40 + N, `RED (no lift at the walk's end): the readers stay capped — ${r.k} of ${40 + N} seen`, r);
}

console.log('⑨ THE MARK\'s WRITE FAILS ⇒ nothing appended');
{
  const run = async (UH) => { const sc = scene(); plant(sc, 1, N); const h = open(sc, UH); fs.mkdirSync(h.dir, { recursive: true }); fs.mkdirSync(markOf(sc) + '.tmp', { recursive: true });   // the mark's temp cannot be written
    const r = await quiet(() => walk(h)); return { r, rows: shards(h).reduce((a, f) => a + fs.statSync(path.join(h.dir, f)).size, 0), mark: fs.existsSync(markOf(sc)) }; };
  const g = await run(UsageHistory), r = await run(UH_SWALLOW);
  ok(g.r && !!g.r.error && g.rows === 0 && !g.mark, `the mark's write failed: the walk ends with its error, nothing appended (${g.rows} bytes)`, g);
  ok(r.rows > 0 && !r.mark, `RED (the mark's failure swallowed): ${r.rows} bytes appended with no mark under them`, r);
}

console.log('⑨b A SHARD THAT GAVE NO ANSWER AT THE MARK is never «no such shard»');
{
  const run = async (UH) => {
    const sc = scene(), HAD = 40, seen = [], anew = (h) => { h._evCache = null; h._loadEvents(); let k = 0; for (let i = 1; i <= HAD; i++) if (h.ledgerKnowsId('req_' + i)) k++; return k; };   // whoever reads the ledger from its files now: how many of the rows that stood there
    plant(sc, 1, HAD); await quiet(() => walk(open(sc, UH))); plant(sc, HAD + 1, HAD + N);
    let h2 = null; h2 = open(sc, UH, { onSlice: () => { if (h2 && h2._commitCaps) seen.push(anew(h2)); } }); const before = ledger(h2).lines, mark = h2._markUnlanded, real = fs.promises.stat; let asked = 0;
    h2._markUnlanded = async function (...a) { fs.promises.stat = function (f, ...x) { if (SHARD_FILE.test(String(f))) { asked++; return Promise.reject(Object.assign(new Error('the drive gave no answer'), { code: 'EIO' })); } return real.call(this, f, ...x); }; try { return await mark.apply(this, a); } finally { fs.promises.stat = real; } };
    const r = await quiet(() => walk(h2)), after = ledger(h2).lines; h2._markUnlanded = mark; const h3 = open(sc, UH); await quiet(() => walk(h3)); return { error: !!(r && r.error), asked, before, after, seen, led: ledger(h3), all: HAD + N };
  };
  const g = await run(UH_SMALL), r = await run(UH_NOSHARD);
  ok(g.asked > 0 && g.error && g.before === 40 && g.after === 40 && g.seen.length === 0 && g.led.lines === g.all && g.led.distinct === g.all, `the walk ends with that error, nothing appended (${g.after} rows as before); the next one adds every request once (${g.led.distinct} of ${g.all})`, g);
  ok(r.asked > 0 && !r.error && r.seen.length > 0 && Math.min(...r.seen) < 40, `RED (no answer taken for a new file): between two slices a reader finds ${r.seen.length ? Math.min(...r.seen) : '?'} of the 40 rows that stood there`, r);
}

console.log('⑩ THE CURSORS RELOADED BETWEEN TWO SLICES ⇒ the mark stays, the next walk refuses what landed');
{
  const run = async (UH) => { const sc = scene(); plant(sc, 1, N); let h1 = null; h1 = open(sc, UH, { onSlice: ({ slice }) => { if (slice === 2) h1.reloadCursors(); } });
    const r1 = await quiet(() => walk(h1)); const left = fs.existsSync(markOf(sc)); const h2 = open(sc, UH); await quiet(() => walk(h2)); return { r1, left, led: ledger(h2) }; };
  const g = await run(UH_SMALL), r = await run(UH_RELOADCLEAR);
  ok(g.r1 && g.r1.dropped === 'cursors-reloaded' && g.left && g.led.lines === N && g.led.distinct === N, `a repair reloaded the cursors between two slices: the walk dropped (${g.r1 && g.r1.dropped}), the mark stays; the next walk adds each request once`, g);
  ok(r.led.lines > r.led.distinct, `RED (the mark removed on that road): ${r.led.lines - r.led.distinct} rows twice`, r);
}

console.log('⑪ A READ OF A MARKED SHARD THAT COMES SHORT ⇒ the walk dropped by name');
{
  // the stopped commit's read comes short (its reads > 1 KiB); the cold tail window (at most 1 KiB here) and a line end's one byte read whole
  const run = async (UH) => { const sc = scene(); plant(sc, 1, N); await quiet(() => walk(open(sc, UH, stopAtSlice(2))));
    const O = fs.promises.open; fs.promises.open = async function (f, ...a) { const fh = await O.call(this, f, ...a); if (/events-\d{4}-\d{2}\.ndjson$/.test(String(f))) { const rd = fh.read.bind(fh); fh.read = (buf, off, len, pos) => (len > 1024 ? Promise.resolve({ bytesRead: 0, buffer: buf }) : rd(buf, off, len, pos)); } return fh; };
    const h2 = open(sc, UH); let r2; try { r2 = await quiet(() => walk(h2)); } finally { fs.promises.open = O; }
    const h3 = open(sc, UH); await quiet(() => walk(h3)); return { r2, led: ledger(h3) }; };
  const g = await run(UH_SMALL), r = await run(UH_SHORTEND);
  ok(g.r2 && g.r2.dropped === 'unlanded-unread' && g.led.lines === N && g.led.distinct === N, `a marked shard's read came short: the walk dropped by name (${g.r2 && g.r2.dropped}); the next walk adds each request once`, g);
  ok(r.led.lines > r.led.distinct, `RED (a short read taken as the end): ${r.led.lines - r.led.distinct} rows twice`, r);
}

console.log('⑫ R6 A SHARD OF ANOTHER FILE SINCE THE MARK — twice in the FILE at most, never in a figure');
{
  const sc = scene(); plant(sc, 1, N); await quiet(() => walk(open(sc, UH_SMALL, stopAtSlice(3))));
  const dir = path.join(sc.data, 'usage-history');
  for (const f of fs.readdirSync(dir).filter((x) => /^events-\d{4}-\d{2}\.ndjson$/.test(x))) { const p = path.join(dir, f), t = fs.readFileSync(p); fs.writeFileSync(p + '.new', t); fs.renameSync(p + '.new', p); }   // another file under the name
  const h2 = open(sc, UH_SMALL); await quiet(() => walk(h2));
  const file = ledger(h2), h3 = open(sc, UsageHistory); h3._loadEvents(); const ev = (h3._evCache && h3._evCache.events) || [];
  const sum = ev.reduce((a, e) => a + (e.i || 0), 0), ids = new Set(ev.map((e) => e.rid));
  ok(ev.length === N && ids.size === N && sum === EXPECT(N), `the cache (every figure's door) holds each request once, the totals the leg's own (${sum}); the FILE holds ${file.lines} rows for ${file.distinct} requests (said in the kb: a copy the dedup's next pass takes)`, { cache: ev.length, file });
}

console.log('⑬ AN APPEND THAT FAILS AFTER SOME SLICES — the landed ids kept without a parse');
{
  // r10737 R1/R4: the first walk's mark may stand at the failing walk's start (its cursors not landed yet) — its read parses the
  // first walk's rows by design; the leg counts only what is parsed FROM THE FAILURE to the walk's end, and only rows that landed
  const run = async (UH) => { const sc = scene(); plant(sc, 1, N); const h = open(sc, UH); await quiet(() => walk(h)); plant(sc, N + 1, 2 * N);
    const at0 = Object.fromEntries(shards(h).map((f) => [f, fs.statSync(path.join(h.dir, f)).size]));
    let failed = false; const seen = [];
    let n = 0; const undo = onShardAppend((f, text, write) => { if (++n === 3) { failed = true; throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' }); } return write(text); });
    const P0 = JSON.parse; JSON.parse = function (t, ...x) { if (failed && typeof t === 'string' && t.startsWith('{"rid":"')) { const m = /^\{"rid":"([^"]+)"/.exec(t); if (m) seen.push(m[1]); } return P0.call(this, t, ...x); };
    let r1; try { r1 = await quiet(() => walk(h)); } finally { undo(); JSON.parse = P0; }
    const kept = h._partialRids ? [...h._partialRids].map(String).sort() : [];
    const landed = []; for (const f of shards(h)) { const b = fs.readFileSync(path.join(h.dir, f)); for (const l of b.subarray(at0[f] || 0).toString('utf8').split('\n')) if (l) landed.push(String(JSON.parse(l).rid)); }
    landed.sort();
    const parsedLanded = seen.filter((rid) => landed.includes(rid)).length;
    await quiet(() => walk(h)); return { r1, kept: kept.length, landed: landed.length, same: JSON.stringify(kept) === JSON.stringify(landed), parsedLanded, led: ledger(h) }; };
  const g = await run(UH_SMALL), r = await run(UH_NOPARTIAL);
  ok(g.r1 && !!g.r1.error && g.landed > 0 && g.same && g.parsedLanded === 0 && g.led.lines === 2 * N && g.led.distinct === 2 * N, `the third append failed (${g.r1 && g.r1.error}): the ${g.landed} ids that landed kept from the commit's own lists (the set exactly theirs; ${g.parsedLanded} landed rows parsed from the failure on); the next walk adds each request once`, g);
  ok(r.landed > 0 && r.kept === 0, `RED (what landed kept by nobody): none of the ${r.landed} landed ids kept (the next walk still adds each request once by the mark's read: ${r.led.lines} rows, ${r.led.distinct} requests)`, r);
}

console.log('⑭ r10917 S2 (R2\'s edge): a torn last line that is a whole row lacking only its line end, on a shard the re-walk appends nothing to');
{
  const run = async (UH) => {
    const sc = scene(); plant(sc, 1, N);
    const h1 = open(sc, UH); h1._writeCursors = () => true;   // handed, never landed: the next walk re-walks every row, each refused
    await quiet(() => walk(h1));
    const p = path.join(h1.dir, shards(h1)[0]), b = fs.readFileSync(p);
    fs.writeFileSync(p, b.subarray(0, b.length - 1));   // a kill between a row's closing brace and its line end
    const h2 = open(sc, UH); const r2 = await quiet(() => walk(h2));
    const ends = fs.readFileSync(p).at(-1) === 10;
    const h3 = open(sc, UsageHistory); h3._loadEvents(); const ev = (h3._evCache && h3._evCache.events) || [];
    return { r2: r2 && (r2.error || r2.dropped || 'walked'), ends, cache: ev.length, ids: new Set(ev.map((e) => e.rid)).size, sum: ev.reduce((a, e) => a + (e.i || 0), 0), led: ledger(h2) };
  };
  const g = await run(UH_SMALL), r = await run(UH_ENDLESS);
  ok(g.ends && g.cache === N && g.ids === N && g.sum === EXPECT(N) && g.led.lines === N, `the re-walk appended no row to the torn shard (every row refused): its line end written anyway — the cache holds each request once (${g.cache} of ${N}), the totals the leg's own (${g.sum})`, g);
  ok(!r.ends && r.cache < N, `RED (no line end without a row): the shard still ends inside its last row — ${N - r.cache} request(s) out of every figure until a later append`, r);
}

console.log('⑮ r10917 S3 (R4\'s positive half): after a whole walk and the cursors\' landing, the mark is gone');
{
  const SW = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
  const run = async (UH) => {
    const sc = scene(); plant(sc, 1, N); const h = open(sc, UH);
    await quiet(() => walk(h)); h.flushCursors();
    const landed = await SW.durable(h.cursorsFile);   // the cursors on disk: their onWritten has run (the mark's removal queued)
    await h._markChain;   // the mark's own queue: its removal done (a fact, never a sleep)
    return { landed, gone: !fs.existsSync(markOf(sc)), led: ledger(h) };
  };
  const g = await run(UH_SMALL), r = await run(UH_KEEPMARK);
  ok(g.landed === true && g.gone && g.led.distinct === N, `a whole walk, its cursors landed: the mark is gone (every request once, ${g.led.distinct} of ${N})`, g);
  ok(r.landed === true && !r.gone, `RED (a removal that does nothing): the mark stays after the cursors landed — every later walk would read a growing tail`, r);
}

console.log('⑯ B-574d: a paired machine\'s append cut in the middle of a row BETWEEN two slices never takes the next slice\'s first row');
{
  const LD_SRC = fs.readFileSync(path.join(REPO, 'src/usage-ledger-dedup.js'), 'utf8');
  const BLIND = M.load('src/usage-ledger-dedup.js', cut(LD_SRC, "      await fh.appendFile(cut && cut.at !== st.size && !text.startsWith('\\n') ? '\\n' + text : text);\n", '      await fh.appendFile(text);   // RED ⑯: what a failed append left is not asked about\n', 'the failed append forgotten'), 'blind-lanes').ShardLanes;
  const batch = Array.from({ length: 3 }, (_, k) => JSON.stringify({ rid: `req_z${k}`, ts: EARLY + 1000 * k, sid: 'sid-z', model: 'claude-fable-5', cwd: '/srv/proj/z', origin: 'main', i: 0, o: 20, cw5: 0, cw1: 0, cr: 0 })).join('\n') + '\n';
  const run = async (Lanes) => {
    const sc = scene(); plant(sc, 1, N); let h = null, sent = null, code = null, torn = 0;
    h = open(sc, UH_SMALL, { onSlice: ({ slice }) => { if (slice === 1) sent = Promise.resolve(h.ingestRemoteEvents('host-z', 'Z', batch)).then(() => { code = 'landed'; }, (e) => { code = e && e.code; }); } });
    if (Lanes) h._lanes = new Lanes();
    const undo = onShardAppend(async (f, text, write) => { if (text.includes('"rid":"h:host-z:') && !torn++) { await write(text.slice(0, Math.floor(text.length / 2))); throw Object.assign(new Error('ENOSPC: no space left on device'), { code: 'ENOSPC' }); } return write(text); });
    let r1; try { r1 = await quiet(() => walk(h)); await sent; } finally { undo(); }
    const mid = seen(h), again = await quiet(() => h.ingestRemoteEvents('host-z', 'Z', batch));   // unacked: its device sends the batch again
    return { r1: r1 && (r1.error || r1.dropped || 'walked'), code, mid, again: again && { appended: again.appended, duplicates: again.duplicates }, after: seen(h) };
  };
  const g = await run(null), r = await run(BLIND);
  ok(g.r1 === 'walked' && g.code === 'ENOSPC' && g.mid.torn === 1 && g.mid.distinct === N + 1 && g.mid.sum === EXPECT(N) && g.again.appended === 2 && g.again.duplicates === 1 && g.after.lines === N + 3 && g.after.distinct === N + 3,
    `the machine's append failed (${g.code}) with one row and a half on disk: the next slice begins with a line end — the walk's ${N} requests whole (the totals the leg's own), the half row alone; the batch sent again adds the two that were missing, the landed one a duplicate`, g);
  ok(r.mid.distinct < N + 1 && r.mid.sum < EXPECT(N), `RED (what the failed append left not asked about): the slice's first row joins the half row — ${N + 1 - r.mid.distinct} request lost to every reader`, r);
}

console.log('⑰ 主开发 r15237 (4): a walk whose append does not answer says so ONCE, by its code word — and no second walk starts beside it');
{
  const UH_MUTE = M.load('src/usage-history.js', cut(small, 'this._walkWaitSaid = true; console.warn(`[usage-history] walk-waits:', 'this._walkWaitSaid = true; void (`[usage-history] walk-waits:', 'the wait unsaid'), 'mute-wait').UsageHistory;
  const UH_EACH = M.load('src/usage-history.js', cut(small, 'const t = this._walkWaitSaid ? null : setTimeout(() => { if (this._walkWaitSaid) return; this._walkWaitSaid = true;', 'const t = setTimeout(() => {', 'said at each wait'), 'each-wait').UsageHistory;
  const UH_TWO = M.load('src/usage-history.js', cut(small, '    if (this._scanning) return { skipped: true };\n', '', 'no guard of the walk in flight'), 'two-walks').UsageHistory;
  const run = async (UH) => {
    const sc = scene(); plant(sc, 1, N); const h = open(sc, UH), BOUND = 30, W0 = console.warn, said = [];
    // the bound is short for a shard's append alone (主开发 r16052 (b)): the walk's own calls and the commit's mark wait by the same word, and one of them slow would be said first
    const ww = h._walkWait; h._walkWait = function (what, ...a) { this.walkWaitMs = /^events-/.test(what) ? BOUND : 60e3; return ww.call(this, what, ...a); };
    let walks = 0, n = 0; const real = h._walkAndAppend; h._walkAndAppend = function () { walks++; return real.call(this); };
    const mk = () => { let go; const p = new Promise((r) => { go = r; }); return { p, go }; }, held = [mk(), mk()], come = [mk(), mk()];
    const past = () => new Promise((r) => setTimeout(r, 3 * BOUND));   // set after the walk's own clock was started, and longer: it ends after it
    const undo = onShardAppend(async (f, text, write) => { const k = n++; if (k < 2) { come[k].go(); await held[k].p; } return write(text); });
    console.warn = (l) => { said.push(String(l)); };
    try {
      return await quiet(async () => {
        const first = h.scan(true); await come[0].p; await past();
        const one = said.filter((l) => /walk-waits/.test(l)).length;
        h._lastScanAt = 0; const second = h.scan(true), beside = walks;   // the next scan, the first one's append still out
        held[0].go(); await come[1].p; await past();
        const two = said.filter((l) => /walk-waits/.test(l)).length;      // the next slice's append waited past the bound too
        held[1].go(); const [a] = await Promise.all([first, second]);
        const after = await walk(h);
        return { one, two, second: !!(second && second.skipped), beside, a: a && (a.error || a.dropped || 'walked'), after: !!(after && !after.skipped), led: ledger(h), line: said.find((l) => /walk-waits/.test(l)) || null };
      });
    } finally { console.warn = W0; for (const x of held) x.go(); undo(); }
  };
  const g = await run(UH_SMALL), m = await run(UH_MUTE), e = await run(UH_EACH), t = await run(UH_TWO);
  ok(g.one === 1 && g.two === 1, `the first append still out past the bound: ONE line, by its code word («${(g.line || '').slice(0, 60)}…»); the next one waits past it too: still one`, g);
  ok(g.second && g.beside === 1 && g.a === 'walked' && g.after && g.led.lines === N && g.led.distinct === N, `the scan asked meanwhile starts no walk (${g.beside} walk begun); the appends answered: the walk ends, every request once (${g.led.distinct} of ${N}), and the next scan walks again`, g);
  ok(m.one === 0 && m.two === 0, 'RED (the line cut): the walk waits and nothing says so', m);
  ok(e.one === 1 && e.two >= 2, `RED (no memory of the word): said again at the next append (${e.two} lines for one walk)`, e);
  ok(!t.second && t.beside === 2, `RED (the guard cut): a second walk begins beside the one that waits (${t.beside} begun, ${t.led.lines} rows for ${N} requests)`, t);
}

console.log('⑱ round 429: the rows a FAILED append left in a shard are refused by the next walk as there already — and synced before its cursors pass them');
{
  const UH_UNSYNCED = M.load('src/usage-history.js', cut(small, '        for (const shard of order) if (this._lanes.owes(shard)) await this._walkWait(path.basename(shard), () => this._lanes.run(shard, () => this._lanes.settle(shard)));\n', '', 'the sync owed is not asked for'), 'unsynced').UsageHistory;
  const run = async (UH) => {
    const sc = scene(); plant(sc, 1, N); const h = open(sc, UH, { slice: 1 << 20 }), O = fs.promises.open; let seen = [], syncs = 0;   // one slice a shard: two appends, the second one's sync fails
    fs.promises.open = async function (f, flags, ...x) { const fh = await O.call(this, f, flags, ...x); if (flags === 'a' && SHARD_FILE.test(String(f))) { const s = fh.datasync.bind(fh); fh.datasync = async () => { if (++syncs === 2) throw Object.assign(new Error('EIO: i/o error, fdatasync'), { code: 'EIO' }); await s(); seen.push('synced'); }; } return fh; };
    const w = h._writeCursors; h._writeCursors = function (...a) { seen.push('cursors'); return w.apply(this, a); };
    try {
      const r1 = await quiet(() => walk(h)), left = ledger(h); seen = [];
      const r2 = await quiet(() => walk(h)), then = seen.join(' · '); seen = [];
      await quiet(() => walk(h));
      return { failed: !!(r1 && r1.error), left: left.lines, r2: r2 && (r2.error || r2.dropped || 'walked'), then, after: seen.filter((x) => x === 'synced').length, led: ledger(h) };
    } finally { fs.promises.open = O; }
  };
  const g = await run(UH_SMALL), r = await run(UH_UNSYNCED);
  ok(g.failed && g.left === N && g.r2 === 'walked' && g.then === 'synced · cursors' && g.after === 0 && g.led.lines === N && g.led.distinct === N, `the second shard's sync failed with its rows written (${g.left} rows in the files, the walk failed): the next walk appends none of them again and says «${g.then}»; the walk after it syncs nothing more (${g.after})`, g);
  ok(r.r2 === 'walked' && r.then === 'cursors', `RED (the sync owed not asked for): «${r.then}» — the cursors pass rows no sync ever took to the disk`, r);
}

{   // 主开发 r13456 (2): THE RED AT WILL — the same rows read under a clock past the ledger's 45-day hot window (the written stamps'
  // fate from 2026-12-27): the cache — every figure's door, the legs above — holds none of them; on the run's own clock it holds all
  const sc = scene(); plant(sc, 1, N); await quiet(() => walk(open(sc, UH_SMALL)));
  const now = Date.now, held = (ms) => { Date.now = () => now.call(Date) + ms; try { const h = open(sc, UsageHistory); h._loadEvents(); return ((h._evCache && h._evCache.events) || []).length; } finally { Date.now = now; } };
  const today = held(0), past = held(46 * 864e5);
  ok(today === N && past < N, `RED (the written stamps' fate): the same ${N} rows read on a clock 46 days on hold ${past} in the cache — on the run's own clock all ${today}: the cache legs above count the hot ledger alone`, { today, past });
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
