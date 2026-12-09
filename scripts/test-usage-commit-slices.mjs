#!/usr/bin/env node
// THE LEDGER'S COMMIT IN SLICES (lane hub-loop-stalls, 主开发 r10634 (9); src/usage-history.js `_walkAndAppend`). Measured on a scratch
// hub at 40 / 80 live conversations: the boot's longest named hold was the usage walk's first commit after a start — ONE turn over
// every row of the pass, its refusal filter JSON-parsing every row again for its id (107 / 198 ms). The commit
// now reads the ids kept as each row was built and lands the rows at most `commitSliceBytes` a turn, a mark
// (usage/commit-unlanded.json) keeping each shard's size since the cursors last landed. The legs, each beside its RED:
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
//   ⑤ TWO STOPS IN A ROW, then a whole walk: the mark spans both (a shard it names keeps its older size) — every request once.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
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
const OLD_COMMIT = "      const partial = this._partialRids || null;\n      const refuses = partial ? (id) => partial.has(id) || !!(knows && knows(id)) : knows;\n      if (refuses) for (const shard of Object.keys(shardBuffers)) shardBuffers[shard] = shardBuffers[shard].filter((l) => { let rid = null; try { rid = JSON.parse(l).rid; } catch { } if (rid && refuses(rid)) { reAppended++; return false; } return true; });\n      added -= reAppended;\n      if (reAppended) console.log(`[usage-history] the walk met ${reAppended} request${reAppended === 1 ? '' : 's'} the ledger already holds (a re-walk after a lost cursor write${tailRids ? ' — the ledger cold: its shards\\' tails read' : ''}) — not appended again`);\n      this._lastReWalked = reAppended;\n      const landed = [];\n      try {\n        for (const [shard, lines] of Object.entries(shardBuffers)) {\n          if (lines.length) { appendedNow = true; const text = lines.join('\\n') + '\\n'; timedSync('usage-shards.write', () => fs.appendFileSync(shard, text)); landed.push(lines); if (this._evCache) this._evCache.checkedAt = 0; } // our own append ⇒ next _loadEvents re-checks (2.369.36 throttle)\n        }\n      } catch (e) {   // B-6ded list 4: an append failed after others landed — what landed is known to the next walk's filter\n        if (landed.length) { const p = this._partialRids || (this._partialRids = new Set()); for (const ls of landed) for (const l of ls) { try { const rid = JSON.parse(l).rid; if (rid) p.add(rid); } catch { } } }\n        throw e;\n      }\n";
const NEW_HEAD = '      const partial = this._partialRids || null, stopped = unlanded';
const R5919 = '      // r5919 (1) (the pace unit)';
const releaseCommit = (src) => { const i = src.indexOf(NEW_HEAD), j = src.indexOf(R5919, i); if (i < 0 || j < 0) throw new Error('the commit block is not where the red expects it'); return src.slice(0, i) + OLD_COMMIT + src.slice(j); };
const TAIL = 'const TAIL_DEDUP_MIN = 256 * 1024, TAIL_DEDUP_MAX = 4 * 1024 * 1024;';
const smallTail = (src) => cut(src, TAIL, 'const TAIL_DEDUP_MIN = 512, TAIL_DEDUP_MAX = 1024;   // ③: the cold tail window, cut small', 'the tail window');
const UH_SMALL = M.load('src/usage-history.js', smallTail(SRC), 'small-tail').UsageHistory;
const UH_NOMARK = M.load('src/usage-history.js', cut(smallTail(SRC), '      const unlanded = await this._unlandedRids();\n', '      const unlanded = null;   // RED ③: the mark never read\n', 'no mark read'), 'no-mark-read').UsageHistory;
const UH_RELEASE = M.load('src/usage-history.js', releaseCommit(SRC), 'release-commit').UsageHistory;
const UH_NOCAP = M.load('src/usage-history.js', cut(SRC, "      const lim = capAt !== undefined && capAt < st.size ? Math.max(capAt, consumed) : st.size;\n", '      const lim = st.size;   // RED ④: the reader without its cap\n', 'no reader cap'), 'no-reader-cap').UsageHistory;

const S1 = '11111111-2222-4333-8444-555555555555', S2 = '66666666-7777-4888-8999-aaaaaaaaaaaa';
const line = (k, month) => JSON.stringify({ type: 'assistant', requestId: `req_${k}`, timestamp: new Date(Date.UTC(2026, month, 12, 10, 0, 0) + k * 1000).toISOString(), cwd: '/srv/proj/a',
  message: { id: `msg_${k}`, model: 'claude-fable-5', usage: { input_tokens: 100 + k, output_tokens: 20 } } }) + '\n';
let sceneNo = 0;
const scene = () => { const root = path.join(ROOT, 'sc-' + (++sceneNo)), home = path.join(root, 'home'), data = path.join(root, 'data'), A = path.join(home, '.claude', 'projects', '-srv-proj-a'); fs.mkdirSync(A, { recursive: true }); fs.mkdirSync(data, { recursive: true }); return { home, data, A }; };
const plant = (sc, from, to) => { for (let k = from; k <= to; k++) fs.appendFileSync(path.join(sc.A, (k % 2 ? S1 : S2) + '.jsonl'), line(k, k % 3 ? 10 : 11)); };   // two months: two shards
const open = (sc, UH, { slice = 2048, onSlice = null } = {}) => { const prev = process.env.CODEX_HOME; process.env.CODEX_HOME = path.join(sc.home, '.codex'); try { return new UH({ dataDir: sc.data, homeDir: sc.home, scanBudgetBytes: 1 << 20, scanYield: () => new Promise(setImmediate), commitSliceBytes: slice, onCommitSlice: onSlice }); } finally { if (prev === undefined) delete process.env.CODEX_HOME; else process.env.CODEX_HOME = prev; } };
const walk = async (h) => { h._lastScanAt = 0; const r = h.scan(true); return r && typeof r.then === 'function' ? await r : r; };
const shards = (h) => fs.readdirSync(h.dir).filter((f) => /^events-\d{4}-\d{2}\.ndjson$/.test(f)).sort();
const ledger = (h) => { const ids = []; let sum = 0; for (const f of shards(h)) for (const l of fs.readFileSync(path.join(h.dir, f), 'utf8').split('\n')) { if (!l) continue; const r = JSON.parse(l); ids.push(r.rid); sum += r.i || 0; } return { lines: ids.length, distinct: new Set(ids).size, sum, shards: shards(h).length }; };
const J = JSON.stringify;
const N = 120;
const quiet = async (fn) => { const e0 = console.error, l0 = console.log; console.error = () => { }; console.log = () => { }; try { return await fn(); } finally { console.error = e0; console.log = l0; } };

console.log('① ONE TURN BOUNDED WHATEVER THE ROWS: the bytes appended to the shards in one loop turn');
const A0 = fs.appendFileSync, TURN = { on: false, n: 0, armed: false, per: new Map() };
const turnMark = () => { if (TURN.armed) return; TURN.armed = true; setImmediate(() => { TURN.armed = false; TURN.n++; }); };
fs.appendFileSync = function (f, data, ...rest) { if (TURN.on && /events-\d{4}-\d{2}\.ndjson$/.test(String(f))) { TURN.per.set(TURN.n, (TURN.per.get(TURN.n) || 0) + Buffer.byteLength(String(data))); turnMark(); } return A0.call(this, f, data, ...rest); };
{
  const turns = async (UH) => { const sc = scene(); plant(sc, 1, N); const h = open(sc, UH); TURN.per = new Map(); TURN.on = true; try { await quiet(() => walk(h)); } finally { TURN.on = false; } const all = [...TURN.per.values()]; return { total: all.reduce((a, b) => a + b, 0), turns: all.length, max: Math.max(0, ...all), led: ledger(h) }; };
  const g = await turns(UsageHistory), r = await turns(UH_RELEASE);
  const row = Buffer.byteLength(line(N, 11)) * 2;   // a row of the ledger is under twice a transcript line here
  ok(g.led.distinct === N && g.turns >= 4 && g.max <= 2048 + row, `the commit lands ${g.total} bytes over ${g.turns} loop turns, at most ${g.max} in one (the slice 2048 and one row past it) — every request once (${g.led.distinct} of ${N})`, g);
  ok(r.led.distinct === N && r.turns <= 1 && r.max === r.total, `RED (the release's commit, planted back): ONE turn holds all ${r.total} bytes of the pass (${r.turns} turn)`, r);
}
fs.appendFileSync = A0;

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
  const mark = fs.existsSync(path.join(sc.data, 'usage', 'commit-unlanded.json')) || fs.existsSync(path.join(h1.dir, 'commit-unlanded.json'));
  const h2 = open(sc, UH);   // the restart: a new instance, its ledger cold
  const r2 = await quiet(() => walk(h2));
  return { b, stopped: !!(r1 && r1.error), mark, after: ledger(h2), reWalked: r2 && r2.reWalked };
};
{
  const g = [], r = [];
  for (let b = 1; b < SLICES; b++) { g.push(await stopAt(UH_SMALL, b)); r.push(await stopAt(UH_NOMARK, b)); }
  const good = g.filter((x) => x.stopped && x.mark && x.after.lines === N && x.after.distinct === N && x.after.sum === whole.sum && x.after.shards === whole.shards);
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
  ok(led.lines === N && led.distinct === N && led.sum === whole.sum, `a stop at slice 2, a restart that stops at slice 3, a restart that walks whole: ${led.lines} rows, ${led.distinct} distinct of ${N}, the totals the unsliced pass's (${led.sum})`, led);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
