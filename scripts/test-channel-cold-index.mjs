#!/usr/bin/env node
// test-channel-cold-index — B-f37d C1a (lane bl-scratch, 主开发 r6756 / r7013 / r7144): THE BORN-COLD ARCHIVE's INDEX, PURE. FAST,
// in-process, made-up keys only: the lookup equals a Map over the same keys, a forced collision (a test print) read through to the
// right id; the page's candidates after ANY cursor, ordered by the page's own order once their keys are read, equal a sort of the
// same rows, ties of equal time included; two segments holding one key — the higher lives, the lower is dead and in no count; a hot
// key SHADOWS its cold copies (out of every count); a MERGE makes new arrays and leaves the old index whole; the tail (what landed
// since the generation) answers before the arrays and is dropped by segment once merged; the floor count; the module requires
// nothing. Each law has its RED: the index with that rule cut, in a copy. Run: node scripts/test-channel-cold-index.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-index', REPO); scratch('channel-cold-index');
const REL = 'src/channel-cold-index.js', SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const X = require(path.join(REPO, REL)), FMT = require(path.join(REPO, 'src/channel-cold-format.js'));
const { pageOrder, afterCursor } = require(path.join(REPO, 'src/channel-focus.js'));
const copy = (text, tag) => MC.load(REL, text, tag);
const sum = (b) => crypto.createHash('sha1').update(b).digest('hex');
const ACCT = 'acct-made-up';
// a deterministic made-up spread of times (several rows share a time: ties are the point)
const timeOf = (i) => 1700000000000 - Math.floor(i / 3) * 60000;
/** segments of made-up threads, built and parsed through the real format; keys: 'acct/id' */
function segsOf(spec) {
  const rows = new Map();   // ord-independent truth: key → {key, lastAt, seg}
  const segs = spec.map(({ seg, ids, at = timeOf }) => {
    const ts = ids.map((id, i) => ({ id, title: `Made-up ${id}`, participants: 'userL', lastAt: typeof at === 'function' ? at(i + seg * 7) : at }));
    const parsed = FMT.parse(FMT.build(ts, { acct: ACCT, owner: null, seg, landedAt: 1700000000000, sum }), {}, { sum });
    for (const t of parsed.threads) rows.set(`${ACCT}/${t.id}`, { key: `${ACCT}/${t.id}`, lastAt: t.lastAt, seg, id: t.id });
    return { parsed, seg: X.segmentOf(parsed, FMT.printOf) };
  });
  return { segs, rows };
}
// the caller's half: an ord → its key (the line read — here from the parsed threads, in segment order)
const keysOf = (segs) => segs.slice().sort((a, b) => a.seg.seg - b.seg.seg).flatMap((g) => g.parsed.threads.map((t) => `${ACCT}/${t.id}`));

try {
  console.log('① THE LOOKUP equals a Map over the same keys; a forced collision is read through to the right id');
  {
    const ids = Array.from({ length: 300 }, (_, i) => `c${i}`);
    const { segs } = segsOf([{ seg: 1, ids: ids.slice(0, 150) }, { seg: 2, ids: ids.slice(150) }]);
    const ix = X.fromSegments(segs.map((g) => g.seg)), keys = keysOf(segs);
    const map = new Map(keys.map((k, ord) => [k, ord]));
    const found = (k) => X.lookup(ix, FMT.fpOf(k)).find((ord) => keys[ord] === k);
    const miss = ['c300', 'nobody', 'c-1'].map((id) => X.lookup(ix, FMT.printOf(ACCT, id)).length);
    ok(keys.every((k) => found(k) === map.get(k)) && miss.every((n) => n === 0), `every one of ${keys.length} keys found at its ord; an unknown key: no ord at all (zero reads)`);
    // a forced collision INSIDE one segment: a test print folding every key onto 4 values (the real print's collisions are a 2⁻⁵³
    // chance). Across two segments equal prints are taken for one key by the dead rule — the memo's accepted residue, named in the line
    const one = segsOf([{ seg: 1, ids }]), keys1 = keysOf(one.segs), map1 = new Map(keys1.map((k, ord) => [k, ord]));
    const weak = (k) => FMT.fpOf(k) % 4;
    const ix2 = X.fromSegments(one.segs.map((g) => ({ ...g.seg, prints: g.parsed.threads.map((t) => weak(`${ACCT}/${t.id}`)) })));
    const collide = keys1.every((k) => { const ords = X.lookup(ix2, weak(k)); return ords.length > 1 && ords.find((o) => keys1[o] === k) === map1.get(k); });
    ok(collide, 'with a test print that folds every key of a segment onto four values: every lookup returns ALL the ords under its print, and the id read picks the right one');
    const seg2 = segs[1].parsed, at = X.lineAt(ix, map.get(`${ACCT}/${seg2.threads[1].id}`)), want = seg2.head.rowsAt + new TextEncoder().encode(JSON.stringify(seg2.threads[0]) + '\n').length;
    ok(at.seg === 2 && at.offset === want && at.length === new TextEncoder().encode(JSON.stringify(seg2.threads[1]) + '\n').length, `a hit names one read: segment ${at.seg}, offset ${at.offset}, ${at.length} bytes — its line`);
  }

  console.log('② THE PAGE: the candidates after ANY cursor, ordered by pageOrder once read, equal a sort of the same rows — ties included');
  {
    const ids = Array.from({ length: 90 }, (_, i) => `p${i}`);
    const { segs, rows } = segsOf([{ seg: 3, ids: ids.slice(0, 40) }, { seg: 4, ids: ids.slice(40) }]);
    const ix = X.fromSegments(segs.map((g) => g.seg)), keys = keysOf(segs);
    const all = [...rows.values()].sort(pageOrder);
    const pageVia = (m, before, n) => m.pageCandidates(ix, before, n).map((o) => rows.get(keys[o])).filter((r) => afterCursor(r, before)).sort(pageOrder).slice(0, n).map((r) => r.key);
    const truth = (before, n) => all.filter((r) => afterCursor(r, before)).slice(0, n).map((r) => r.key);
    const cursors = [null, ...all.filter((_, i) => i % 7 === 0).map((r) => ({ lastAt: r.lastAt, key: r.key })), { lastAt: all[5].lastAt, key: '' }, { lastAt: all[5].lastAt + 1, key: 'zz' }];
    const bad = [];
    for (const c of cursors) for (const n of [1, 3, 10, 60]) if (JSON.stringify(pageVia(X, c, n)) !== JSON.stringify(truth(c, n))) bad.push({ c, n });
    ok(!bad.length, `${cursors.length} cursors × 4 page sizes: every page equals the sorted truth (${bad.length} differ)`, bad.slice(0, 3));
    // RED: the cursor's own time not taken as candidates (a tie at the cursor ordered by ord) — a page loses or repeats a row
    const NO_TIES = anchored(SRC, '    for (i = next(i); i < ix.n && A[T[i]] === at; i = next(i + 1)) out.push(T[i]);\n', '    while (i < ix.n && A[T[i]] === at) i++;\n', 'the cursor\'s own time');   // C5 unit B: the loop by the live bitmap
    const red = copy(NO_TIES, 'no-ties'); let redBad = 0;
    for (const c of cursors) for (const n of [1, 3, 10]) if (JSON.stringify(pageVia(red, c, n)) !== JSON.stringify(truth(c, n))) redBad++;
    ok(NO_TIES !== SRC && redBad > 0, `RED (the cursor's own time skipped, in a copy): ${redBad} pages differ from the truth`);
    ok(X.floorCount(ix, all[10].lastAt) === all.filter((r) => r.lastAt < all[10].lastAt).length, 'the floor count: the live rows strictly older than a time');
  }

  console.log('③ THE DEAD RULE: two segments holding one key — the higher lives, the lower is dead and in NO count');
  {
    const { segs } = segsOf([{ seg: 5, ids: ['k1', 'k2', 'k3'] }, { seg: 9, ids: ['k2', 'k4'] }]);
    const ix = X.fromSegments(segs.map((g) => g.seg)), keys = keysOf(segs);
    const k2 = X.lookup(ix, FMT.printOf(ACCT, 'k2')), c = X.counts(ix);
    ok(k2.length === 1 && X.lineAt(ix, k2[0]).seg === 9 && c.rows === 5 && c.dead === 1 && c.live === 4, `k2 in segments 5 and 9: only segment 9's copy answers; counts ${JSON.stringify(c)}`);
    const pageKeys = X.pageCandidates(ix, null, 10).map((o) => keys[o]);
    ok(pageKeys.length === 4 && new Set(pageKeys).size === 4, `the page holds each key once (${pageKeys.join(', ')})`);
    // C5 unit A1: the build's sliced twin (fromSegmentsAsync) carries the same rule — the copy cuts both roads
    const NO_DEAD = anchored(SRC, 'if (segOf(K[k]).seg !== top) F[K[k]] |= DEAD;', 'if (false) F[K[k]] |= DEAD;', 'the dead rule (both roads)', { count: 2 });
    const red = copy(NO_DEAD, 'no-dead'), rix = red.fromSegments(segs.map((g) => g.seg)), rc = red.counts(rix);
    ok(rc.live === 5 && red.lookup(rix, FMT.printOf(ACCT, 'k2')).length === 2, `RED (the dead rule cut, in a copy): the lower copy kept — counted twice (${JSON.stringify(rc)})`);
  }

  console.log('④ A HOT KEY SHADOWS its cold copies: out of every count and every page, moved in the turn of its cause');
  {
    const { segs } = segsOf([{ seg: 1, ids: ['s1', 's2', 's3'] }]);
    const ix = X.fromSegments(segs.map((g) => g.seg)), keys = keysOf(segs);
    const before = X.counts(ix).live, moved = X.shadow(ix, FMT.printOf(ACCT, 's2')), again = X.shadow(ix, FMT.printOf(ACCT, 's2')), after = X.counts(ix);
    ok(before === 3 && moved === 1 && again === 0 && after.live === 2 && after.shadowed === 1 && !X.pageCandidates(ix, null, 10).map((o) => keys[o]).includes(`${ACCT}/s2`),
      `shadowed once (${moved}, then ${again}); live ${before} → ${after.live}; the page holds no shadowed row`);
  }

  console.log('⑤ A MERGE makes NEW arrays: the old index stays whole; numbers only rise; shadows carried, the dead rule derived again; the tail answers first and is dropped by segment');
  {
    const { segs } = segsOf([{ seg: 1, ids: ['m1', 'm2'] }, { seg: 2, ids: ['m3', 'm2'] }]);
    const ix = X.fromSegments([segs[0].seg]); X.shadow(ix, FMT.printOf(ACCT, 'm1'));
    const snap = { H: Array.from(ix.H), F: Array.from(ix.F), K: Array.from(ix.K), n: ix.n };
    const nx = X.merge(ix, segs[1].seg);
    const kept = JSON.stringify({ H: Array.from(ix.H), F: Array.from(ix.F), K: Array.from(ix.K), n: ix.n }) === JSON.stringify(snap);
    const c = X.counts(nx);
    ok(kept && nx.H !== ix.H && nx.K !== ix.K && nx.n === 4 && c.dead === 1 && c.shadowed === 1 && c.live === 2 && X.lineAt(nx, X.lookup(nx, FMT.printOf(ACCT, 'm2'))[0]).seg === 2,
      `the old index byte for byte; the new one: ${JSON.stringify(c)} (m2's older copy dead, m1's shadow carried)`);
    let refusedLower = false; try { X.merge(nx, segs[0].seg); } catch { refusedLower = true; }
    ok(refusedLower, 'a segment number not above the last one is refused (a segment is written once; numbers only rise)');
    // C5 unit A1: the merge's sliced twin (mergeAsync) makes its arrays the same way — the copy writes in place on both roads
    const IN_PLACE = anchored(SRC, '  const H = alloc(Float64Array, n), A = alloc(Float64Array, n), O = alloc(Uint32Array, n), F = alloc(Uint8Array, n);\n  H.set(ix.H);', '  const H = ix.H, A = ix.A, O = ix.O, F = ix.F;\n  if (false) H.set(ix.H);', 'new arrays for a merge (both roads)', { count: 2 });
    let shared = false; try { const red = copy(IN_PLACE, 'in-place'), rix = red.fromSegments([segs[0].seg]), rnx = red.merge(rix, segs[1].seg); shared = rnx.H === rix.H && rnx.F === rix.F; } catch { shared = true; }
    ok(IN_PLACE !== SRC && shared, 'RED (the merge writing into the arrays it was handed, in a copy): the new generation shares the old one\'s arrays — a reader of the old index reads them change');
    // THE TAIL (the ten lines' 5): what landed since this generation is looked at BEFORE the arrays; once a generation holds its
    // segment, its entries are dropped by that segment's number — one key is never answered twice
    const tail = [{ print: FMT.printOf(ACCT, 'm3'), seg: 2, id: 'm3' }, { print: FMT.printOf(ACCT, 'm9'), seg: 3, id: 'm9' }];
    const early = X.lookupWithTail(ix, tail, FMT.printOf(ACCT, 'm3'));   // ix holds segment 1 alone: m3 is in the tail only
    const left = X.dropTail(tail, 2), late = X.lookupWithTail(nx, left, FMT.printOf(ACCT, 'm3'));   // nx holds segment 2
    ok(early.tail.length === 1 && early.ords.length === 0 && late.tail.length === 0 && late.ords.length === 1 && left.length === 1 && left[0].seg === 3,
      `the tail answers before the arrays hold its key (tail ${early.tail.length}, arrays ${early.ords.length}); merged, its entries dropped by segment (tail ${late.tail.length}, arrays ${late.ords.length}; segment 3's entry kept)`);
    const KEEP_TAIL = anchored(SRC, 'const dropTail = (tail, seg) => tail.filter((t) => t.seg !== seg);', 'const dropTail = (tail, seg) => tail.filter((t) => t.seg !== seg || true);', 'the tail dropped by segment');
    const rt = copy(KEEP_TAIL, 'keep-tail'), rl = rt.lookupWithTail(nx, rt.dropTail(tail, 2), FMT.printOf(ACCT, 'm3'));
    ok(KEEP_TAIL !== SRC && rl.tail.length + rl.ords.length === 2, `RED (the tail never dropped, in a copy): one key answered twice — from the tail and from the arrays (${rl.tail.length} + ${rl.ords.length})`);
  }

  console.log('⑥ THE PAGE MERGE (src/channel-focus.js mergePage): hot rows and cold candidates in ONE order, a key in both — the hot row; nothing of the page calls it');
  {
    const FOC_REL = 'src/channel-focus.js', FOC = fs.readFileSync(path.join(REPO, FOC_REL), 'utf8'), Fo = require(path.join(REPO, FOC_REL));
    const hot = [{ key: 'a/1', lastAt: 50, hot: true }, { key: 'a/2', lastAt: 30, hot: true }, { key: 'a/5', lastAt: 10, hot: true }];
    const cold = [{ key: 'a/2', lastAt: 30 }, { key: 'a/3', lastAt: 30 }, { key: 'a/4', lastAt: 40 }, { key: 'a/0', lastAt: 30 }];
    const page = Fo.mergePage(hot, cold, null, 10).map((r) => r.key);
    const truth = [...hot, ...cold.filter((c) => !hot.some((h) => h.key === c.key))].sort(Fo.pageOrder).map((r) => r.key);
    const after = Fo.mergePage(hot, cold, { lastAt: 30, key: 'a/0' }, 2).map((r) => r.key);
    ok(JSON.stringify(page) === JSON.stringify(truth) && page.filter((k) => k === 'a/2').length === 1 && Fo.mergePage(hot, cold, null, 10).find((r) => r.key === 'a/2').hot === true && JSON.stringify(after) === '["a/2","a/3"]',
      `one order (${page.join(', ')}), ties by key; a key in both — the hot row; after a cursor, the next ones (${after.join(', ')})`);
    // r7258 (5): a missing or nought limit is read as the page's own selector reads it (one rule); RED: the release's «0 rows»
    const rowsAll = [...hot, ...cold.filter((c) => !hot.some((h) => h.key === c.key))];
    const nLim = [undefined, 0, null].map((l) => Fo.mergePage(hot, cold, null, l).length), sel = Fo.selectPage(rowsAll, { limit: undefined }).items.length;
    const ZERO = anchored(FOC, "  return rows.slice(0, Math.max(1, Math.floor(num(limit)) || PAGE_ROWS));", "  return rows.slice(0, Math.max(0, Math.floor(Number(limit) || 0)));", 'the page\'s limit rule');   // stale-pins: kept — the RED restores the release's text
    const zr = MC.load(FOC_REL, ZERO, 'focus-zero').mergePage(hot, cold, null, undefined).length;
    ok(nLim.every((n) => n === sel) && sel === rowsAll.length && zr === 0, `a missing or nought limit: ${nLim.join(' / ')} rows, as selectPage's own ${sel}; RED (the release's rule, in a copy): ${zr} rows`);
    const BOTH = anchored(FOC, 'hot.concat(cold.filter((r) => !hotKeys.has(String(r && r.key))))', 'hot.concat(cold)', 'the hot row wins');
    ok(BOTH !== FOC && MC.load(FOC_REL, BOTH, 'focus-both').mergePage(hot, cold, null, 10).filter((r) => r.key === 'a/2').length === 2, 'RED (the hot row\'s win cut, in a copy): one key twice on a page');
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.m?js$/.test(e.name) ? [path.join(d, e.name)] : []));
    // the page's own SOURCES: src/lib whole and its entry src/client.js (public/ holds only what the build makes — its bundle carries
    // the server module whole, so it would name the merge without calling it)
    const pageFiles = [...walk(path.join(REPO, 'src/lib')), path.join(REPO, 'src/client.js')];
    const callers = pageFiles.filter((f) => /\bmergePage\b/.test(fs.readFileSync(f, 'utf8'))).map((f) => path.relative(REPO, f));
    ok(!callers.length && /export \{[^}]*\bpageOrder\b[^}]*\} from '\.\.\/channel-focus\.js'/.test(fs.readFileSync(path.join(REPO, 'src/lib/channel-focus.js'), 'utf8')),
      `nothing of the page calls the merge (${callers.join(', ') || 'no page file names it'}); src/lib/channel-focus.js re-exports a named list without it (主开发 r7144 (d))`);
  }

  console.log('⑥b THE ALLOCATOR (C1b, 主开发 r7298 (5)): shared arrays answer as plain ones; every buffer sized once; 29 bytes a thread');
  {
    const ids = Array.from({ length: 120 }, (_, i) => `s${i}`);
    const { segs } = segsOf([{ seg: 1, ids: ids.slice(0, 60) }, { seg: 2, ids: ids.slice(40, 100) }, { seg: 3, ids: ids.slice(90) }]);
    const plain = X.merge(X.fromSegments([segs[0].seg, segs[1].seg]), segs[2].seg);
    const shared = X.merge(X.fromSegments([segs[0].seg, segs[1].seg], X.sharedAlloc), segs[2].seg, X.sharedAlloc);
    const arrs = (ix) => ['H', 'A', 'O', 'K', 'T', 'F'].map((k) => ix[k]);
    const same = ['H', 'A', 'O', 'K', 'T', 'F'].every((k) => JSON.stringify(Array.from(plain[k])) === JSON.stringify(Array.from(shared[k]))) && JSON.stringify(X.counts(plain)) === JSON.stringify(X.counts(shared));
    ok(same && ids.every((id) => JSON.stringify(X.lookup(plain, FMT.printOf(ACCT, id))) === JSON.stringify(X.lookup(shared, FMT.printOf(ACCT, id)))),
      `the same index either way: every array equal, every lookup equal, the counts ${JSON.stringify(X.counts(shared))}`);
    // r7298 (4) NO BUFFER THAT GROWS: each array its OWN fixed SharedArrayBuffer of exactly n elements (never growable, never shared
    // between two arrays) — and the plain default allocates no shared memory at all
    const fixed = arrs(shared).every((a) => a.buffer instanceof SharedArrayBuffer && a.buffer.growable !== true && a.buffer.byteLength === a.length * a.BYTES_PER_ELEMENT && a.length === shared.n)
      && new Set(arrs(shared).map((a) => a.buffer)).size === 6 && arrs(plain).every((a) => !(a.buffer instanceof SharedArrayBuffer));
    ok(fixed, `six fixed shared buffers of ${shared.n} elements each, none growable; the plain default none shared`);
    ok(X.bytesOf(shared) === X.BYTES_PER_THREAD * shared.n + X.liveBytes(shared.n) && X.BYTES_PER_THREAD === 29 && X.bytesOf(null) === 0, `the generation's bytes: ${X.bytesOf(shared)} = 29 × ${shared.n} (H 8, A 8, O 4, K 4, T 4, F 1) + ${X.liveBytes(shared.n)} of C5 unit B's live bitmap`);
  }

  console.log('⑦ PURE: the module requires nothing, reads no clock, no random, no process, no file');
  {
    const code = SRC.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
    const bad = [/\brequire\(/, /\bprocess\./, /\bDate\b/, /Math\.random/, /\bset(?:Timeout|Interval|Immediate)\(/, /\bfs\./].filter((r) => r.test(code));
    ok(!bad.length, `none of require / process / Date / Math.random / timers / fs in its code (${bad.map(String).join(', ') || 'clean'})`);
    const pureSet = (/const PURE = new Set\(\[([\s\S]*?)\]\);/.exec(fs.readFileSync(path.join(REPO, 'scripts/test-architecture.mjs'), 'utf8')) || [])[1] || '';   // the set whole, to its closing «]);»
    ok(pureSet.includes("'src/channel-cold-index.js'"), 'the PURE tier holds it (test-architecture judges that it imports nothing)');
  }
  console.log('C4a (主开发 r8567): THE CURSOR\'s PLACE by a binary search — a deep page visits at most log n + the page + the ties of T');
  {
    const N = 20000;
    const prints = Array.from({ length: N }, (_, i) => i + 1), lastAts = Array.from({ length: N }, (_, i) => timeOf(i)), ends = Array.from({ length: N + 1 }, (_, i) => 100 + i * 50);
    const ix = X.fromSegments([{ seg: 0, rows: N, prints, lastAts, ends }]);
    const visitsOf = (m, before, n) => {
      const seen = new Set();
      const T = new Proxy(ix.T, { get(t, k) { if (typeof k === 'string' && /^\d+$/.test(k)) seen.add(k); const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
      const out = m.pageCandidates({ ...ix, T }, before, n);
      return { seen: seen.size, out };
    };
    const deep = { lastAt: timeOf(N - 600), key: 'zz' };
    const g = visitsOf(X, deep, 60), bound = Math.ceil(Math.log2(N)) + 1 + 4 + 60 + 4;   // the search, the cursor's ties and the first after them, the page, the edge's ties and the stop
    const linear = (before, n) => { let i = 0; const out = []; const at = Number(before.lastAt); while (i < ix.n && ix.A[ix.T[i]] > at) i++; for (; i < ix.n && ix.A[ix.T[i]] === at; i++) out.push(ix.T[i]); let taken = 0, edge = null; for (; i < ix.n; i++) { const o = ix.T[i]; if (taken >= n && ix.A[o] !== edge) break; out.push(o); taken++; edge = ix.A[o]; } return out; };
    ok(g.seen <= bound && JSON.stringify(Array.from(g.out)) === JSON.stringify(linear(deep, 60)), `a page 600 rows from the end of ${N}: ${g.seen} entries of T visited (bound ${bound}), the same candidates as the walk`);
    const WALKED = anchored(SRC, '    i = seek(ix, at);', '    while (i < ix.n && A[T[i]] > at) i++;', 'the binary search');
    const r = visitsOf(copy(WALKED, 'walked'), deep, 60);
    ok(r.seen > N - 1000, `RED (the walk from the top, in a copy): ${r.seen} entries of T visited for the same page`);
    ok(X.seek(ix, Number.NaN) === 0 && X.seek(ix, timeOf(0) + 1) === 0 && X.seek(ix, timeOf(N - 1) - 1) === N, 'seek: no place for NaN (0, as the walk), 0 above the newest, n below the oldest');
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' · ') : e}`); }
report();
