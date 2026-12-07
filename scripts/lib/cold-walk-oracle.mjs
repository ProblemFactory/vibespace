// scripts/lib/cold-walk-oracle.mjs — B-f37d C5 (lane hub-loop-stalls, 主开发 r9483 / r9640): THE WALK's ORACLE — the machinery two
// suites share (test-channel-cold-walk: the first table and the bitmap's borders; test-channel-cold-walk-runs: the second follow's
// layouts and the reader's run orders). A layout world is the real engine over two archived fake accounts landed segment by segment; each
// list is walked page by page to its end against the plain order of what is there now (the page its prefix, the end exactly when nothing is
// left, unreadable lines counted where the layout says, a ready account never standing still). Made-up threads only.
import fs from 'node:fs';
import path from 'node:path';

export function coldWalkOracle({ REPO, ROOT, require, stores, T0, MC, ok, anchored }) {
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
  let engHopEnd = null, engLateBack = null, engStill = null;
  const ENG_HOPEND = () => engHopEnd || (engHopEnd = MC.load(ENG_REL, anchored(ENG_TXT, "const ChannelsAccess = require('./channels-access.js');", `const ChannelsAccess = require(${JSON.stringify(MC.write(ACC_REL, anchored(ACC_TXT, '        if (hop >= 4) { x.hopCap = x.c.run.at; break; }   // r9640 (2): the bound reached — the page carries a place at this run, never an end\n', '        if (hop >= 4) break;\n', 'the hop bound an end'), 'hop-end'))});`, 'the access copy'), 'hop-end-eng'));
  const ENG_LATEBACK = () => engLateBack || (engLateBack = MC.load(ENG_REL, anchored(ENG_TXT, '    if (!last && next && b0 && FO.pageOrder(next, b0) < 0) next = { lastAt: Number(b0.lastAt), key: String(b0.key) };\n', '', 'the late page sent back'), 'late-back'));
  // r9765 (c): THE STAND-STILL's OWN RED — rowsMerged's empty page hands back the ask's own cursor (the clamp made the rule)
  const ENG_STILL = () => engStill || (engStill = MC.load(ENG_REL, anchored(ENG_TXT,
    "      // only keeps a cursor a later change would have moved back; the page that stands still for a read that did not answer is stuckPage's\n"
    + '      if (next && before && FO.pageOrder(next, before) < 0) next = { lastAt: Number(before.lastAt), key: String(before.key) };\n',
    '      if (before) next = { lastAt: Number(before.lastAt), key: String(before.key) };   // the red: the ask\'s own cursor back\n', 'the empty page standing still'), 'stand-still'));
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
  /** each layout and list its own line, said as it ends (a walk that throws is its own red, never the suite's end); a layout's red: the
   *  same walk over today's code in a copy, which must NOT hold — and FORMED only by the failure its `words` name (r9765 (c): a copy
   *  that threw, or that failed some other way, proves nothing about the fault it stands for — said as a skipped leg, r9820) */
  async function runLayouts(LAYOUTS) {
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
        try { const W = await world(`${li}-${kind}-red`, { ...L, eng: L.red.eng }); rr = await walk(W, kind, { between: L.between || null, only: L.only || null, allowStill: L.allowStill || 0 }); } catch (e) { rr = { fail: `it threw: ${e && e.message}`, threw: true }; }
        CDo.PERSON_MS = PERSON0;
        const words = String(L.red.words || ''), formed = !rr.ok && !rr.threw && !!words && String(rr.fail).includes(words) && !/ threw: /.test(String(rr.fail));
        // 主开发 r9820: a copy that threw, or failed with other words, is a scene that did not form — the skipped leg said by name (the
        // runner reads it PARTIAL), never a cross and never a green; a copy whose walk HELD did not catch its fault — a real cross
        if (rr.ok) ok(false, `RED (${L.red.name}, in a copy) — ${L.name.split(' (')[0]}: the walk held — the copy did not catch its fault`);
        else if (!formed) console.log(`  ⊘ SKIPPED: RED (${L.red.name}, in a copy) — ${L.name.split(' (')[0]}: the scene did not form — its words «${words}» are not the failure: ${String(rr.fail).slice(0, 300)}`);
        else ok(true, `RED (${L.red.name}, in a copy) — ${L.name.split(' (')[0]}: ${rr.fail}`);
      }
    }
  }
  return { ENGo, CDo, PA, PB, TA, at, th, run, span, chunk, ALL, B_DEFAULT, born, segFileOf, tear, block, spoil, landMore, world, setOf, pageOf, walk, PERSON0, ENG_HOPEND, ENG_LATEBACK, ENG_STILL, runLayouts };
}
