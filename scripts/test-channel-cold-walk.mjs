#!/usr/bin/env node
// test-channel-cold-walk — B-f37d C5 (lane hub-loop-stalls, 主开发 r9483 / r9640): THE WALK's ORACLE, moved verbatim out of
// test-channel-cold-scale (whose row stood at 9.6 s of its ten, r9321 (3)) — every list over the older mail walked page by page to its
// end against the plain order of what is there, and the bitmap's borders. FAST, in-process: the real engine over the real cold store, its
// writer and reader threads on a scratch folder (made-up threads only).
//   B0 (主开发 r9483) THE BITMAP's BORDERS: 0, 1, 32, 33, 1 024, 1 025 and 32 768 threads with random shadow and dead marks and a word
//      cleared whole — the summary bits true at every level, every page equal to a plain walk.
//   B5 (主开发 r9483) THE WALK's ORACLE: a table of made-up layouts (a long run under a page's candidates, two runs back to back, runs
//      of 400 and 401, a cursor on a run's last key and on a key no longer there, hot ids before / inside / after a run's, a thread
//      shadowed, a segment dead, new mail and a merge between two pages, the fifth run evicting the first, lines that cannot be read
//      inside a run, a run mostly hidden from the agent) — the person's list, the agents' list (part of the threads hidden) and the
//      label search beside a scan of a second account, each walked page by page to its end against the plain order of what is there
//      now: every thread once, in order, to the end, the unread ones counted. Its red: unit B's own tip (4fcdf92ec), read once.
// Run: node scripts/test-channel-cold-walk.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-walk', REPO);
const ROOT = scratchDir('channel-cold-walk');
const IX_REL = 'src/channel-cold-index.js', STORE_REL = 'src/channel-cold-store.js';
const IX_SRC = fs.readFileSync(path.join(REPO, IX_REL), 'utf8');
const X = require(path.join(REPO, IX_REL));
const CS = require(path.join(REPO, STORE_REL));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { safeSeg } = require(path.join(REPO, 'src/channel-store.js'));
const Wr = SW.create({ log: { warn() { }, log() { }, error() { } } });
const LOG = { warn() { }, log() { }, error() { } };
const T0 = 1700000000000, ACCT = 'acct-made-up', KNOWN = { owner: '00000000000000c1', linkedAt: 0 };
const stores = [];

/** a pure index of n made-up threads (a segment a 2 048, newest first), the newest `hot` share shadowed and the next `deadShare` dead */
function indexOf(Xm, n, hot, deadShare) {
  const segs = [];
  for (let s = 0, i = 0; i < n; s++) {
    const rows = Math.min(2048, n - i), prints = [], lastAts = [], ends = [0];
    for (let k = 0; k < rows; k++, i++) { prints.push(1000 + i); lastAts.push(T0 - i * 1000); ends.push((k + 1) * 100); }
    segs.push({ seg: s + 1, rows, prints, lastAts, ends });
  }
  const ix = Xm.fromSegments(segs);
  const h = Math.floor(n * hot), d = Math.floor(n * deadShare);
  for (let i = 0; i < h; i++) Xm.shadow(ix, 1000 + i);
  for (let i = h; i < h + d; i++) (Xm.dead ? Xm.dead(ix, i) : (ix.F[i] |= Xm.DEAD));   // ord i is the i-th newest here (one ord a print)
  return { ix, firstLive: h + d };
}
try {
  console.log('B0 THE BITMAP\'s BORDERS (主开发 r9483): 0, 1, 32, 33, 1 024, 1 025 and 32 768 threads, a last partial word, a word cleared whole — the summary bits true and every page equal to a plain walk');
  {
    let seed = 12345;
    const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
    const rows = [];
    for (const n of [0, 1, 32, 33, 1024, 1025, 32768]) {
      const ix = n ? indexOf(X, n, 0, 0).ix : X.empty();
      for (let o = 0; o < n; o++) { const u = rnd(); if (u < 0.2) X.shadow(ix, 1000 + o); else if (u < 0.3) X.dead(ix, o); }
      if (n >= 64) for (let o = 32; o < 64; o++) X.dead(ix, o);   // a whole word of places cleared: its summary bit with it
      const isLive = (o) => !(ix.F[o] & (X.DEAD | X.SHADOWED));
      const plain = [];
      for (let p = 0; p < n; p++) if (isLive(ix.T[p])) plain.push(ix.T[p]);
      let words = true;   // level 0: bit p set exactly while T[p] is live (none past n); level k+1: bit w set exactly while level k's word w holds a bit
      const L = ix.L || [];
      for (let p = 0; p < (L[0] ? L[0].length * 32 : 0); p++) { const b = (L[0][p >>> 5] >>> (p & 31)) & 1; if (b !== (p < n && isLive(ix.T[p]) ? 1 : 0)) { words = false; break; } }
      for (let k = 0; words && k + 1 < L.length; k++) for (let w = 0; w < L[k].length; w++) if (((L[k + 1][w >>> 5] >>> (w & 31)) & 1) !== (L[k][w] ? 1 : 0)) { words = false; break; }
      const got = [];
      let before = null;
      for (let k = 0; k <= n + 1; k++) {
        const c = X.pageCandidates(ix, before, 50);
        for (const o of c) if (!before || ix.A[o] < before.lastAt) got.push(o);
        if (!c.length || (before && ix.A[c[c.length - 1]] >= before.lastAt)) break;
        before = { lastAt: ix.A[c[c.length - 1]], key: '' };
      }
      rows.push({ n, words, live: plain.length, same: JSON.stringify(got) === JSON.stringify(plain), levels: L.length });
    }
    ok(rows.every((r) => r.words && r.same), `the bitmap at ${rows.map((r) => `${r.n} (${r.levels} levels, ${r.live} live)`).join(', ')}: the summary bits true at every level, pages of 50 equal to a plain walk`, rows.filter((r) => !r.words || !r.same));
  }

  console.log('B5 THE WALK\'s ORACLE (主开发 r9483): a table of made-up layouts, each list walked page by page to its end against the order computed the plain way from the whole set — every thread once, in order, to the end, the unread ones counted');
  {
    const ENGo = require(path.join(REPO, 'src/server/channels-engine.js'));
    const CDo = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
    const quietO = { log() {}, warn() {}, error() {}, info() {} };
    const PA = 'fake-poll', PB = 'fake-push', SPECO = { kind: 'agent', id: 'agent-1', name: 'Worker' }, AGO = { ...SPECO, groups: [], msgLevelFor: () => 'none' };
    const TA = T0 - 86400e3, at = (k) => TA - k * 1000;
    const opt = (o, i) => (typeof o === 'function' ? o(i) : o);
    const th = (id, t, { ops = false, zylo = true } = {}) => ({ id, title: `${ops ? 'Ops ' : ''}${zylo ? 'Zylo ' : ''}made-up thread ${id}`, participants: 'userL, userW', lastAt: t });
    const run = (p, t, n, o = {}) => Array.from({ length: n }, (_, i) => th(`${p}${String(i).padStart(3, '0')}`, t, opt(o, i)));
    const span = (p, k0, k1, o = {}) => Array.from({ length: k1 - k0 }, (_, i) => th(`${p}${k0 + i}`, at(k0 + i), opt(o, i)));
    const chunk = (xs, sizes = []) => { const out = []; let i = 0; for (const s of sizes) { out.push(xs.slice(i, i + s)); i += s; } if (i < xs.length) out.push(xs.slice(i)); return out.filter((c) => c.length); };
    const cmp = (p, q) => (q.lastAt - p.lastAt) || (p.key < q.key ? -1 : p.key > q.key ? 1 : 0);
    const after = (x, c) => !c || x.lastAt < c.lastAt || (x.lastAt === c.lastAt && x.key > c.key);
    const KIND = { person: () => true, agent: (x) => /\bOps\b/.test(x.title), search: (x) => x.acct === PA || /zylo/i.test(x.title) };
    const B_DEFAULT = () => ({ chunks: [span('b', 0, 60, (i) => ({ ops: i % 4 === 0, zylo: i % 2 === 0 }))] });
    /** a hot thread born by the index's own door (the birth net shadows a cold copy of the same id) */
    const born = async (W, id, xs) => {
      await W.e.store.index.update(() => { for (const x of xs) Object.assign(W.e.store.index.entry(id, x.id), { vendorId: x.id, kind: 'thread', title: x.title, participants: 'userL, userW', named: true, listedAt: T0 - 1, lastAt: x.lastAt }); });
      for (const x of xs) W.accts[id].hot.set(x.id, x);
    };
    const segFileOf = (W, id, k) => {
      const base = path.join(ROOT, `walk-${W.tag}`);
      for (const rel of fs.readdirSync(base, { recursive: true })) {
        const p = path.join(base, String(rel));
        if (path.basename(p) === 'cold' && String(rel).split(path.sep).includes(id) && fs.statSync(p).isDirectory()) return path.join(p, fs.readdirSync(p).filter((x) => /^seg-\d+\.vsc$/.test(x)).sort()[k]);
      }
      return null;
    };
    /** a segment's file gone (its threads torn: out of every page once a page meets it — the model drops them now) */
    const tear = (W, id, k) => { fs.rmSync(segFileOf(W, id, k)); for (const t of W.accts[id].chunks[k]) W.accts[id].gone.add(t.id); };
    /** a segment that cannot be read for a while (a name that is no file — no verdict on its bytes); the returned call puts it back */
    const block = (W, id, k) => { const f = segFileOf(W, id, k); fs.renameSync(f, `${f}.aside`); fs.mkdirSync(f); return () => { fs.rmdirSync(f); fs.renameSync(`${f}.aside`, f); }; };
    /** a line that does not parse, in place (the same length): its id's closing quote turned to a backslash — the reader's text fails
     *  JSON, the line's own verdict tears its segment (the model drops the segment's threads) */
    const spoil = (W, id, k, thId) => {
      const f = segFileOf(W, id, k), b = fs.readFileSync(f), at = b.indexOf(Buffer.from(`"id":"${thId}"`));
      if (at < 0) throw new Error(`no line of ${thId} in its segment`);
      b[at + `"id":"${thId}"`.length - 1] = 0x5c; fs.writeFileSync(f, b);
      for (const x of W.accts[id].chunks[k]) W.accts[id].gone.add(x.id);
    };
    const PERSON0 = CDo.PERSON_MS;
    const ENG_REL = 'src/server/channels-engine.js', ACC_REL = 'src/server/channels-access.js';
    const ENG_TXT = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8'), ACC_TXT = fs.readFileSync(path.join(REPO, ACC_REL), 'utf8');
    let engHopEnd = null, engLateBack = null;
    const ENG_HOPEND = () => engHopEnd || (engHopEnd = MC.load(ENG_REL, anchored(ENG_TXT, "const ChannelsAccess = require('./channels-access.js');", `const ChannelsAccess = require(${JSON.stringify(MC.write(ACC_REL, anchored(ACC_TXT, '        if (hop >= 4) { x.hopCap = x.c.run.at; break; }   // r9640 (2): the bound reached — the page carries a place at this run, never an end\n', '        if (hop >= 4) break;\n', 'the hop bound an end'), 'hop-end'))});`, 'the access copy'), 'hop-end-eng'));
    const ENG_LATEBACK = () => engLateBack || (engLateBack = MC.load(ENG_REL, anchored(ENG_TXT, '    if (!last && next && b0 && FO.pageOrder(next, b0) < 0) next = { lastAt: Number(b0.lastAt), key: String(b0.key) };\n', '', 'the late page sent back'), 'late-back'));
    /** one more landing (a new segment, merged: a new generation) */
    const landMore = async (W, id, xs) => {
      const m = W.accts[id];
      await W.e.store.cold.land(id, xs); await W.e.store.cold.settled(id);
      for (const t of xs) m.cold.set(t.id, t);
      m.chunks.push(xs);
      await W.e.store.adapters.update(() => { m.rec().archive = { next: m.chunks.length, rows: m.cold.size }; });
    };
    async function world(tag, L) {
      const e = (L.eng ? L.eng() : ENGo).create({ dataDir: path.join(ROOT, `walk-${tag}`), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T0, log: quietO, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
      stores.push({ stop: async () => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } } });
      e.store.cold.start();
      const W = { e, tag, accts: {} };
      for (const id of [PA, PB]) {
        const spec = (id === PA ? L.A() : (L.B || B_DEFAULT)()), rec = () => e.adapterRecords().adapters.find((r) => r.id === id);
        await e.store.adapters.update(() => { const r = rec(); r.identity = { email: `${id}@example.invalid` }; r.linkedAt = T0; if (id === PA) r.label = 'Zylo Mail'; });
        const m = W.accts[id] = { cold: new Map(), hot: new Map(), gone: new Set(), chunks: [...spec.chunks], rec };
        if (spec.chunks.length) {
          await e.store.cold.ready(id, { owner: CDo.ownerOf(rec()), linkedAt: T0 });
          for (const c of spec.chunks) { await e.store.cold.land(id, c); await e.store.cold.settled(id); for (const t of c) m.cold.set(t.id, t); }
          await e.store.adapters.update(() => { rec().archive = { next: spec.chunks.length, rows: m.cold.size }; });
          await e.coldDoors.coldReady(rec());
        }
        if (spec.hot) await born(W, id, spec.hot);
        await e.setAgentDirectory(id, { groups: false, singles: false });
        await e.setGrain(id, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] }, access: [{ principal: SPECO, authority: 'draft' }] });
      }
      return W;
    }
    const setOf = (W, kind, only) => {
      const out = [];
      for (const [acct, m] of Object.entries(W.accts)) {
        if (only && acct !== only) continue;
        for (const [id, h] of m.hot) out.push({ key: `${acct}/${id}`, lastAt: h.lastAt, title: h.title, acct });
        for (const [id, c] of m.cold) if (!m.hot.has(id) && !m.gone.has(id)) out.push({ key: `${acct}/${id}`, lastAt: c.lastAt, title: c.title, acct });
      }
      return out.filter(KIND[kind]).sort(cmp);
    };
    async function pageOf(W, kind, cur, limit, only) {
      const e = W.e;
      if (kind === 'agent') {
        const r = await e.listColdFor(AGO, cur ? { before: cur } : {});
        if (!r || !r.ok) return { refused: r };
        return { keys: r.conversations.filter((c) => c.level !== 'requestable').map((c) => c.key), requestable: r.conversations.filter((c) => c.level === 'requestable').length, unread: r.archive && r.archive.unread ? 1 : 0, next: r.next || null, more: Number(r.more) || 0 };
      }
      const a = { view: 'all', limit, ...(only ? { adapter: only } : {}), ...(kind === 'search' ? { q: 'zylo', who: `w-${W.tag}`, older: 'wait' } : {}), ...(cur ? { before: cur } : {}) };
      const h = e.rows(a), s = e.rowsCold(a, h);
      const r = s == null ? h : s.answer ? s.answer : s.plan ? await e.rowsMerged(s.plan) : await e.rowsMerged(s);
      if (!r || !r.ok) return { refused: r };
      return { keys: r.rows.map((x) => x.key), unread: kind === 'search' ? Number(r.archive && r.archive.parts) || 0 : Number(r.archive && r.archive.unread) || 0, next: r.next || null };
    }
    /** THE ORACLE: before each page the plain order of what is there NOW after the last row shown; the page must be its prefix; the walk
     *  ends exactly when nothing is left — a mutation between two pages (`between`) changes what is there */
    async function walk(W, kind, { limit = 100, between = null, only = null, max = 80, allowStill = 0, repeatOk = false } = {}) {
      const shown = [], start = repeatOk ? setOf(W, kind, only).map((x) => x.key) : null;
      let cur = null, last = null, unread = 0, empty = 0, stood = 0;
      for (let p = 0; p < max; p++) {
        if (between) await between(p, W, kind, last);
        const exp = repeatOk ? [] : setOf(W, kind, only).filter((x) => after(x, last));
        let r;
        let bound = null;
        try { r = await Promise.race([pageOf(W, kind, cur, limit, only), new Promise((z) => { bound = setTimeout(() => z({ hung: true }), 60000); if (bound.unref) bound.unref(); })]); } catch (e) { return { fail: `page ${p} threw: ${e && e.message}`, shown, unread }; } finally { clearTimeout(bound); }
        if (r.hung) return { fail: `page ${p} did not answer in 60 s (cursor ${JSON.stringify(cur)})`, shown, unread };
        if (r.refused) return { fail: `page ${p} refused: ${JSON.stringify(r.refused).slice(0, 160)}`, shown, unread };
        if (r.requestable) return { fail: `page ${p}: ${r.requestable} requestable rows (a withheld thread named)`, shown, unread };
        // r9640 (4): A READY ACCOUNT NEVER STANDS STILL (the page empty, its next the ask's own cursor) — the panel would ask it for good
        if (!r.keys.length && r.next != null && JSON.stringify(r.next) === JSON.stringify(cur) && ++stood > allowStill) return { fail: `page ${p} stood still (an empty page whose next is its own cursor, ${stood} time(s))`, shown, unread };
        if (r.keys.length) W.lastShown = r.keys[r.keys.length - 1];
        if (repeatOk) { shown.push(...r.keys); unread += r.unread; if (!r.keys.length) empty++; if (!r.next) { const uniq = [...new Set(shown)]; return JSON.stringify(uniq) === JSON.stringify(start) ? { ok: true, shown, pages: p + 1, unread, empty, repeats: shown.length - uniq.length } : { fail: `with repeats allowed: ${start.filter((k) => !uniq.includes(k)).length} threads never listed, first-seen order ${JSON.stringify(uniq) === JSON.stringify(start.filter((k) => uniq.includes(k))) ? 'kept' : 'broken'}`, shown, unread }; } cur = r.next; continue; }
        for (let i = 0; i < r.keys.length; i++) if (!exp[i] || r.keys[i] !== exp[i].key) return { fail: `page ${p} row ${i}: «${r.keys[i]}» where the plain order has «${exp[i] ? exp[i].key : 'nothing'}» (${shown.length} rows before it)`, shown, unread };
        if (kind === 'agent' && r.more > exp.length - r.keys.length) return { fail: `page ${p}: more ${r.more} past the ${exp.length - r.keys.length} threads it may see (a hidden count)`, shown, unread };
        shown.push(...r.keys); unread += r.unread;
        if (r.keys.length) last = exp[r.keys.length - 1]; else empty++;
        if (!r.next) return exp.length === r.keys.length ? { ok: true, shown, pages: p + 1, unread, empty } : { fail: `the walk ENDED on page ${p} with ${exp.length - r.keys.length} threads never listed (the first «${exp[r.keys.length].key}»)`, shown, unread };
        cur = r.next;
      }
      return { fail: `no end in ${max} pages`, shown, unread };
    }
    const ALL = ['person', 'agent', 'search'];
    const LAYOUTS = [
      { name: 'L1 a long run right under a page\'s candidates (must 1)', lists: ALL,
        A: () => ({ chunks: chunk([...span('n', 1, 11, (i) => ({ ops: i % 2 === 0 })), ...run('r', at(20), 450, (i) => ({ ops: i % 9 === 0 })), ...span('o', 30, 50, (i) => ({ ops: i % 3 === 0 }))], [250]) }) },
      { name: 'L2 two long runs back to back (must 2)', lists: ALL,
        A: () => ({ chunks: chunk([...run('p', at(20), 410, (i) => ({ ops: i % 7 === 0 })), ...run('q', at(21), 410, (i) => ({ ops: i % 7 === 3 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [300, 300]) }) },
      { name: 'L3 the label search beside a scan stopped above a long run (must 3)', lists: ['search'],
        A: () => ({ chunks: chunk([...run('r', at(20), 450), ...span('o', 30, 35)], [250]) }),
        B: () => ({ chunks: [span('b', 5, 16), span('c', 40, 46)] }),
        between: (() => { let back = null; return (p, W) => { if (p === 0) back = block(W, PB, 0); if (p === 1 && back) { back(); back = null; } }; })() },
      { name: 'L4 lines that cannot be read inside a run, after its order is kept (must 4)', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 450, (i) => ({ ops: i % 5 === 0 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [200, 150]) }),
        between: (p, W) => { if (p === 1) tear(W, PA, 1); } },
      { name: 'L5 lines that cannot be read inside a run, before its first order (must 5)', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 450, (i) => ({ ops: i % 5 === 0 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [200, 150]) }),
        between: (p, W) => { if (p === 0) tear(W, PA, 1); } },
      { name: 'L6 runs of exactly 400 and 401', lists: ALL,
        A: () => ({ chunks: chunk([...run('s', at(10), 400, (i) => ({ ops: i % 6 === 0 })), ...run('t', at(11), 401, (i) => ({ ops: i % 6 === 1 })), ...span('o', 20, 24, { ops: true })], [400]) }) },
      { name: 'L7 a cursor on a run\'s last key, and on a key no longer there', lists: ALL,
        A: () => ({ chunks: chunk([...run('u', at(5), 600, { ops: true }), ...span('o', 10, 15, { ops: true })], [300]) }), B: () => ({ chunks: [] }),
        // before page 2 the last row shown is born hot at a NEWER time (a promote that moved it up): the cursor's key is no longer in the run
        // (the agents' list: born hot at its own time — an agent's cursor is a KEY, and a hot key's place is its hot row's: a thread that
        // moved up restarts an agent's walk from it, the release's own class — repeated, never lost)
        between: async (p, W, kind, last) => { if (p !== 2 || !last) return; const c = W.accts[PA].cold.get(last.key.slice(PA.length + 1)); if (c) await born(W, PA, [{ ...c, lastAt: kind === 'agent' ? c.lastAt : TA + 5000 }]); } },
      { name: 'L8 hot threads whose ids sort before, inside and after the run\'s', lists: ALL,
        A: () => ({ chunks: chunk([...run('v', at(10), 450, (i) => ({ ops: i % 4 === 0 })), ...span('o', 20, 23, { ops: true })], [250]),
          hot: [th('a_hot', at(10), { ops: true }), th('v200x', at(10), { ops: true }), th('v201y', at(10)), th('z_hot', at(10), { ops: true }), th('h_new', at(1), { ops: true })] }) },
      { name: 'L9 between two pages: a thread shadowed, a segment marked dead, new mail at the run\'s time, a new generation merged', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('w', at(10), 450, (i) => ({ ops: i % 4 === 0 })), ...span('o', 20, 31, { ops: true })], [200, 3]) }),
        between: async (p, W) => {
          if (p !== 1) return;
          const c = W.accts[PA].cold.get('w300');
          await born(W, PA, [{ ...c }, th('w250n', at(10), { ops: true })]);
          tear(W, PA, 1);
          await landMore(W, PA, [th('w100m', at(10), { ops: true }), th('w400m', at(10), { ops: true }), th('m25', at(25), { ops: true })]);
        } },
      { name: 'L10 the fifth run evicting the first mid-walk', lists: ['person'], only: PA,
        A: () => ({ chunks: chunk([...run('x', at(10), 420), ...span('o', 20, 25)], [300]) }),
        B: () => ({ chunks: chunk([...run('e', at(30), 405), ...run('f', at(31), 405), ...run('g', at(32), 405), ...run('h', at(33), 405)], [810]) }),
        between: async (p, W) => { if (p === 1) { const side = await walk(W, 'person', { only: PB }); if (!side.ok) W.sideFail = side.fail; } } },
      { name: 'L11 a run mostly hidden from the agent (no hidden id, no hidden count, a place as next)', lists: ['agent'],
        A: () => ({ chunks: chunk([...run('y', at(10), 450, (i) => ({ ops: i === 100 || i === 300 })), ...span('o', 20, 26, (i) => ({ ops: i % 2 === 0 }))], [250]) }) },
      { name: 'L12 the agents\' list: a run page whose rows are all filtered on the main thread (required 6)', lists: ['agent'],
        A: () => ({ chunks: chunk([...run('z', at(10), 600, (i) => ({ ops: i >= 590 })), ...span('o', 20, 24, { ops: true })], [300]) }),
        between: async (p, W) => { if (p === 1) await born(W, PA, Array.from({ length: 200 }, (_, i) => W.accts[PA].cold.get(`z${String(200 + i).padStart(3, '0')}`))); } },
      { name: 'L13 the agents\' list: its place inside a segment found torn (required 7)', lists: ['agent'],
        A: () => ({ chunks: chunk([...run('z', at(10), 600, (i) => ({ ops: i >= 590 })), ...span('o', 20, 24, { ops: true })], [200, 200]) }),
        between: (p, W) => { if (p === 1) tear(W, PA, 0); } },
      { name: 'L14 six long runs back to back, each read to its end with nothing to show (r9640 (2): a hop bound is never an end)', lists: ['agent'],
        A: () => { const runs = [0, 1, 2, 3, 4, 5].flatMap((k) => run(`h${k}`, at(10 + k), 401)); return { chunks: chunk([...runs, ...span('o', 20, 26, { ops: true })], [1203, 1203]), hot: runs.map((x) => ({ ...x })) }; },
        red: { name: 'the hop bound an end', lists: ['agent'], eng: ENG_HOPEND } },
      { name: 'L15 a run\'s segment that cannot be read for one page, then back — its threads come in order (r9640 (3): never kept short)', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 450, (i) => ({ ops: i % 5 === 0 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [200, 150]) }),
        between: (() => { const back = new Map(); return (p, W) => { if (p === 0) back.set(W, block(W, PA, 1)); if (p === 1 && back.get(W)) { back.get(W)(); back.delete(W); } }; })() },
      { name: 'L16 a late page with the cursor inside a long run — the cursor never goes back (r9640 (3))', lists: ['person'], allowStill: 1,
        A: () => ({ chunks: chunk([...run('r', at(20), 600, { ops: true }), ...span('o', 30, 34)], [300]) }), B: () => ({ chunks: [] }),
        between: (p) => { if (p === 2) CDo.PERSON_MS = 0; if (p === 3) CDo.PERSON_MS = PERSON0; },
        red: { name: 'the late page sent back to the run\'s first key', lists: ['person'], eng: ENG_LATEBACK } },
      { name: 'L17 a line that does not parse inside a run, before its first order (the line\'s own verdict tears its segment)', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 450, (i) => ({ ops: i % 5 === 0 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [200, 150]) }),
        between: (p, W) => { if (p === 0) spoil(W, PA, 1, 'r200'); } },
      { name: 'L18 two accounts with a long run at the same time', lists: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 420, (i) => ({ ops: i % 3 === 0 })), ...span('o', 30, 34, { ops: true })], [300]) }),
        B: () => ({ chunks: chunk([...run('s', at(20), 410, (i) => ({ ops: i % 4 === 0, zylo: i % 2 === 0 })), ...span('b', 25, 31, (i) => ({ ops: i % 2 === 0, zylo: true }))], [300]) }) },
      { name: 'L7b the agents\' cursor names a thread that moves up (C4d\'s own class, r9640 (5): a repeat allowed, never a gap)', lists: ['agent'], repeatOk: true,
        A: () => ({ chunks: chunk([...run('u', at(5), 600, { ops: true }), ...span('o', 10, 15, { ops: true })], [300]) }), B: () => ({ chunks: [] }),
        between: async (p, W, kind, last) => { if (p !== 2) return; const k = W.lastShown; if (!k) return; const c = W.accts[PA].cold.get(k.slice(PA.length + 1)); if (c) await born(W, PA, [{ ...c, lastAt: TA + 5000 }]); } },
    ];
    const say = (L, kind, r) => {
      const needU = (L.need || []).includes(kind);
      ok(!!r.ok && (!needU || r.unread > 0), `${L.name} — the ${kind === 'person' ? 'person\'s list' : kind === 'agent' ? 'agents\' list (part of the threads hidden)' : 'label search beside a scan of a second account'}: ${r.ok ? `${r.shown.length} rows in ${r.pages} pages (${r.empty} empty), every thread once, in order, to the end${needU ? `; ${r.unread} unread counted` : ''} — ${r.ms} ms` : `${r.fail} — ${r.ms} ms`}`,
        r.ok && needU && !(r.unread > 0) ? { unread: r.unread, why: 'lines that could not be read went by without a count' } : r.ok ? undefined : { fail: r.fail, rows: (r.shown || []).length, unread: r.unread });
    };
    // each layout and list its own line, said as it ends (a walk that throws is its own red, never the suite's end)
    for (const [li, L] of LAYOUTS.entries()) {
      const mut = !!L.between;
      let shared = null;
      for (const kind of L.lists) {
        let r;
        const t0 = Date.now();
        try {
          const W = mut || !shared ? await world(`${li}-${kind}`, L) : shared;
          if (!mut) shared = W;
          r = await walk(W, kind, { between: L.between || null, only: L.only || null, allowStill: L.allowStill || 0, repeatOk: !!L.repeatOk });
          if (W.sideFail) r = { fail: `the side walk over the second account's runs: ${W.sideFail}`, shown: r.shown || [], unread: r.unread };
        } catch (e) { r = { fail: `it threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' · ') : e}`, shown: [], unread: 0 }; }
        CDo.PERSON_MS = PERSON0;
        r.ms = Date.now() - t0;
        say(L, kind, r);
      }
      // the layout's red: the same walk over today's code in a copy — it must NOT hold
      if (L.red) for (const kind of L.red.lists) {
        let rr;
        try { const W = await world(`${li}-${kind}-red`, { ...L, eng: L.red.eng }); rr = await walk(W, kind, { between: L.between || null, only: L.only || null, allowStill: L.allowStill || 0 }); } catch (e) { rr = { fail: `it threw: ${e && e.message}` }; }
        CDo.PERSON_MS = PERSON0;
        ok(!rr.ok, `RED (${L.red.name}, in a copy) — ${L.name.split(' (')[0]}: ${rr.ok ? 'the walk held — the red did not form' : rr.fail}`);
      }
    }
  }
  console.log('W THE READER\'s RUN ORDERS (主开发 r9640): the unreadable list bounded, never kept short, a forget overtaking a build, two asks sharing one');
  {
    const WK_REL = 'src/channel-cold-worker.js', WK_TXT = fs.readFileSync(path.join(REPO, WK_REL), 'utf8');
    const TR = T0 - 86400e3, th = (i) => ({ id: `r${String(i).padStart(4, '0')}`, title: `Made-up run thread ${i}`, participants: 'userL, userW', lastAt: TR });
    const segsUnder = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).filter((x) => /seg-\d+\.vsc$/.test(x)).map((x) => path.join(dir, x)).sort();
    const blocked = (f) => { fs.renameSync(f, `${f}.aside`); fs.mkdirSync(f); return () => { fs.rmdirSync(f); fs.renameSync(`${f}.aside`, f); }; };
    const storeOf = async (tag, sizes, workerPath = null, accts = [ACCT]) => {
      const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true });
      const s = CS.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg, ...(workerPath ? { workerPath } : {}) }).start(); stores.push(s);
      for (const a of accts) { await s.ready(a, KNOWN); let i = 0; for (const n of sizes) { await s.land(a, Array.from({ length: n }, (_, k) => th(i + k))); await s.settled(a); i += n; } }
      return { s, dir };
    };
    const walkRun = async (s, acct = ACCT) => { const keys = []; let after = null, more = true; for (let g = 0; more && g < 12; g++) { const r = await s.runPage(acct, s.genOf(acct), TR, after, 400); keys.push(...r.rows.map((x) => x.key)); after = r.lastKey; more = r.more; } return keys; };
    // W1 (1): a segment of the run that cannot be read for a while (a name that is no file: no verdict) — the page counts every one of its
    // lines, the reader hands at most one page of them; RED the whole list handed (today's answer, in a copy)
    const w1 = async (tag, wp) => { const { s, dir } = await storeOf(tag, [700, 800], wp); const back = blocked(segsUnder(dir)[1]); try { const r = await s.runPage(ACCT, s.genOf(ACCT), TR, null, 400); return { unread: r.unread, handed: r.badHanded, rows: r.rows.length, more: r.more }; } finally { back(); } };
    const g1 = await w1('w1');
    ok(g1.unread === 800 && g1.handed <= 400 && g1.rows === 400 && g1.more, `W1 a run of 1 500 whose second segment (800 lines) cannot be read: ${g1.unread} counted, ${g1.handed} handed to the main thread (at most a page of 400), ${g1.rows} rows read, more after`, g1);
    const WHOLE = MC.write(WK_REL, anchored(WK_TXT, 'bad: boundBad(g, bad, m.count), badCount: bad.length', 'bad, badCount: bad.length', 'the whole list'), 'whole-bad');
    const r1 = await w1('w1-red', WHOLE);
    ok(r1.handed === 800, `RED (the whole unreadable list handed, in a copy): ${r1.handed} lines posted to the main thread for one page`, r1);
    // W2 (3): blocked before the first order, put back after one page — the run read from its start then holds every line, in key order;
    // RED today's keep (an order with lines it could not read kept when its bytes fit, in a copy)
    const w2 = async (tag, wp) => { const { s, dir } = await storeOf(tag, [500, 500], wp); const back = blocked(segsUnder(dir)[1]); let first; try { first = await s.runPage(ACCT, s.genOf(ACCT), TR, null, 400); } finally { back(); } const keys = await walkRun(s); return { first: first.unread, keys: keys.length, inOrder: keys.every((k, i) => i === 0 || keys[i - 1] < k) }; };
    const g2 = await w2('w2');
    ok(g2.first === 500 && g2.keys === 1000 && g2.inOrder, `W2 a run's segment unreadable for its first page (${g2.first} counted), then back: the run read from its start holds ${g2.keys} of 1 000 lines, in key order`, g2);
    const KEEP = MC.write(WK_REL, anchored(WK_TXT, '  if (!bad.length && run.bytes <= m.keepBytes && !forgotten(m)) {', '  if (run.bytes <= m.keepBytes && !forgotten(m)) {', 'the old keep'), 'keep-short');
    const r2 = await w2('w2-red', KEEP);
    ok(r2.keys === 500, `RED (an order kept short, in a copy): after the segment came back the run reads ${r2.keys} of 1 000 lines`, r2);
    // W3 (smaller): a build still running when its account is forgotten keeps nothing; RED the copy that keeps after the forget
    const w3 = async (tag, wp) => {
      const { s } = await storeOf(tag, [450], wp, [ACCT, 'acct-made-up-b']);
      await s.runPage(ACCT, s.genOf(ACCT), TR, null, 400);   // one kept
      const p = s.runPage('acct-made-up-b', s.genOf('acct-made-up-b'), TR, null, 400).catch(() => null);   // a build in flight
      await new Promise((z) => setImmediate(z));   // the run's ask posted first (its slot takes a turn), then the forget overtakes its build
      await s.forgetMemory('acct-made-up-b'); await p;
      await s.runPage(ACCT, s.genOf(ACCT), TR, null, 400);   // the reader's word on what it keeps now
      const row = s.cacheCensus().find((x) => x.name === 'channel cold run orders');
      return { runs: row ? row.count : null };
    };
    const g3 = await w3('w3');
    ok(g3.runs === 1, `W3 a build its account's forget overtook: the reader keeps ${g3.runs} run order (the live account's only)`, g3);
    const LATEKEEP = MC.write(WK_REL, anchored(WK_TXT, '  if (!bad.length && run.bytes <= m.keepBytes && !forgotten(m)) {', '  if (!bad.length && run.bytes <= m.keepBytes) {', 'kept after the forget'), 'keep-forgotten');
    const r3 = await w3('w3-red', LATEKEEP);
    ok(r3.runs === 2, `RED (kept after the forget, in a copy): ${r3.runs} run orders kept, the forgotten account's among them`, r3);
    // W4 (smaller): two asks of one run at once share ONE build — the kept bytes are one order's
    const { s: s4a } = await storeOf('w4-one', [450]); await s4a.runPage(ACCT, s4a.genOf(ACCT), TR, null, 400);
    const one = s4a.cacheCensus().find((x) => x.name === 'channel cold run orders');
    const { s: s4 } = await storeOf('w4-two', [450]); await Promise.all([s4.runPage(ACCT, s4.genOf(ACCT), TR, null, 400), s4.runPage(ACCT, s4.genOf(ACCT), TR, null, 400)]);
    const two = s4.cacheCensus().find((x) => x.name === 'channel cold run orders');
    ok(!!one && !!two && two.count === 1 && two.bytes === one.bytes && one.bytes > 0, `W4 two asks of one run at once: ${two && two.count} order kept, ${two && two.bytes} bytes (one ask alone: ${one && one.bytes})`, { one, two });
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map((s) => s.stop().catch(() => { })));
  try { Wr.stop(); } catch { }
}
report();
