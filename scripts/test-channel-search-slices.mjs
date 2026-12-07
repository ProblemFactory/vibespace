#!/usr/bin/env node
// test-channel-search-slices — B-5ab4 STEP 4 (lane lg-providers, 主开发 r9495 / r9583): THE SEARCH's CAP SLICED. The message search
// reads an account's logs in SLICES (at most 64 MiB or 2 s each, the first reached, judged between two windows): newest conversation
// first, each slice going on from the cursor the one before handed on (a log's sort key and the byte it stopped at), a log changed
// since read again whole, a log that cannot be read COUNTED. The person's lane: one scan a requester and an account — a newer ask of
// other words supersedes it, a retry joins it, Stop ends it. FAST, in-process: the REAL store in this suite's own folder and the REAL
// engine over a stand-in account; no vendor call, no network.
// THE LEGS, each with its RED (a copy of the product with ONE named edit, written outside the tree):
//   ① the slices: every log once, newest conversation first, the cursor handed on until the last log (RED: a copy that starts every
//     slice from the first log — logs read again, the scan never ends inside its bound)
//   ② a log bigger than a slice: the slice stops INSIDE it and the next goes on from that byte — every line once
//   ③ a log that cannot be read is COUNTED (RED: a copy that passes it over in silence)
//   ④ a log changed since the slice before is read again (RED: a copy with no «again»: its older line is lost)
//   ⑤ Stop ends the slice between two windows (RED: a copy that ignores it — the whole log read)
//   ⑥ the person's lane: a newer ask supersedes, a retry joins, Stop by requester; the cursor carries no word of the query
//   ⑦ the coverage line: only what was read — running, at its end, at the bound, the logs not read counted
//   ⑧ the agents' lane: ONE slice an ask with `next`, the next ask going on from it; at the hits' bound the scan ENDS (r9583 (c));
//     an ask waited past its bound answers busy, by name (r9583 (b); RED: a lane of two — the second ask runs)
//   ⑨ no typed word in a log line or an error: a planted word searched through both lanes and a refused cursor — every captured
//     console line and every error read for it
//   ⑩ the loop pin, by the WORK: a sliced scan reads at most one window a turn (its longest turn printed) (RED: a whole log in one turn)
//   ⑪ an agent's ask is ONE bounded slice (RED: a copy whose slice has no bound — the whole account read in one call)
//   ⑫ a person's ask is answered while an agent's slice holds the agents' lane (RED: a copy whose person's slice waits in that lane)
//   ⑬ reach at every slice: a conversation unshared between two slices of an agent's scan gives nothing after it (RED: a copy
//     that judges reach at the scan's first slice only)
// 主开发 r10021 (the full round wf_d10c3b71-311) — THE FOLLOW's LEGS, each with its RED:
//   ⑭ the person's scan is one press's: «Search all conversations» after a scoped search reads every conversation; the same words
//     pressed again read anew; a retry of the same ask takes its answer (REDS: a scan remembered without its scope / its press)
//   ⑮ an agent is never told «nothing matches» while more remains (RED: the said kind blind to what remains)
//   ⑯ a conversation changed while a large log is paused is never skipped (RED: the paused log first, the new instant handed on)
//   ⑰ the changed logs within the slice's bound, none handing a hit twice (REDS: changed logs outside the bound / handed whole again)
//   ⑱ a cursor that fits nothing in this ask is refused by name (RED: no refusal — «nothing is shared»)
//   ⑲ a slice that throws is never joined again (RED: the thrown slice kept)
//   ⑳ a stopped answer is never served again (RED: a stopped answer remembered)
//   ㉑ an agent slice's clock starts when the lane is taken (RED: the clock started before the wait)
//   ㉒ a cursor never names an account the asker cannot reach (RED: the spent cursor built before the reach walk)
//   ㉓ section two's rows from ONE pure table — never a hit section one holds (RED: section one's keys ignored)
//   ⑥b the join's red (a copy without the join reads a second slice); ⑫ the person's answer raced against a timer
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { engineSource } from './channels-engine-src.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const { makeRecord } = require(path.join(REPO, 'src/channel-record.js'));
const STORE = require(path.join(REPO, 'src/channel-store.js'));
const SR = require(path.join(REPO, 'src/channel-search.js'));
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const CH = require(path.join(REPO, 'src/channels/index.js'));
const fake = require(path.join(REPO, 'src/channels/fake.js'));
const ROOT = scratch('chan-search-slices');
const MUT = mutantCopies('chan-search-slices', REPO);
const STORE_SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const A = 'acct', T0 = 1_700_000_000_000, MiB = 1024 * 1024;
const storeCopy = (a, b, what, tag) => MUT.load('src/channel-store.js', anchored(STORE_SRC, a, b, what), `ss-${tag}`);

/** a store of `n` logs of one message each (a made-up conversation, its needle), conversation i active at T0 + i minutes */
async function mkStore(mod, dir, n, { big = 0 } = {}) {
  const st = mod.createChannelStore({ dir, log: { log() {}, warn() {} } });
  for (let i = 0; i < n; i++) {
    const c = `c-${String(i).padStart(3, '0')}`, at = T0 + i * 60e3;
    st.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: `${c}-m`, at, author: { id: 'u1', name: 'userA' }, text: `needle ${'p'.repeat(900)}`, mentions: [], attachments: [] })]);
    await st.index.update(() => { const e = st.index.entry(A, c); e.lastAt = at; });
  }
  if (big) {   // ONE log bigger than a window (2 MiB): `big` messages of ~1 KB, each its needle and its number
    const c = 'c-big', recs = [];
    for (let k = 0; k < big; k++) recs.push(makeRecord({ adapterId: A, convId: c, vendorId: `big-${k}`, at: T0 - 86400e3 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `needle big ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
    st.appendRecords(A, c, recs);
    await st.index.update(() => { const e = st.index.entry(A, c); e.lastAt = T0 - 86400e3 + big * 1000; });
  }
  return st;
}
/** every slice of one scan, each from the cursor the one before handed on (at most `max` slices) */
async function scan(st, q, opts = {}, max = 200) {
  const slices = [];
  let from = null;
  for (let i = 0; i < max; i++) {
    const r = await st.searchSlice(A, q, { limit: 200, ...opts, from });
    slices.push(r);
    if (!r.next) break;
    from = r.next;
    if (opts.between) await opts.between(i, st);
  }
  return slices;
}
const hitsOf = (slices) => slices.flatMap((r) => r.results.map((x) => x.vendorId));

try {
// ── ① THE SLICES ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('① the slices: every log once, newest conversation first, the cursor handed on until the last log');
{
  const st = await mkStore(STORE, path.join(ROOT, 's1'), 40);
  const one = fs.statSync(st.logPath(A, 'c-000')).size;
  const sl = await scan(st, 'needle', { maxBytes: one * 10, sliceMs: 60e3 });   // a slice reads until its budget is spent: ten logs
  const ids = hitsOf(sl);
  const firstTen = sl[0].results.map((x) => x.convId).sort().join(',');
  const newestTen = Array.from({ length: 10 }, (_, i) => `c-${String(39 - i).padStart(3, '0')}`).sort().join(',');
  ok(sl.length >= 4 && sl.slice(0, -1).every((r) => r.next) && !sl[sl.length - 1].next && ids.length === 40 && new Set(ids).size === 40 && sl.reduce((s, r) => s + r.files, 0) === 40 && sl.every((r) => r.total === 40),
    `40 logs in ${sl.length} slices of about ten: each log read ONCE, each slice handing on its cursor, none after the last log`, { slices: sl.length, files: sl.map((r) => r.files), hits: ids.length });
  ok(firstTen === newestTen && sl[0].nextAt === T0 + 29 * 60e3, 'the FIRST slice is the ten most recently active conversations; its nextAt is the next log\'s instant (the bound rule\'s edge)', { first: firstTen, nextAt: sl[0].nextAt });
  const red = await mkStore(storeCopy("    const againTa = cur && cur.ak ? cur.ta : t1;\n    if (cur) {\n", "    const againTa = cur && cur.ak ? cur.ta : t1;\n    if (false) {\n", 'every slice from the first log', 'restart'), path.join(ROOT, 's1-red'), 40);
  const rs = await scan(red, 'needle', { maxBytes: one * 10, sliceMs: 60e3 }, 8);
  const rids = hitsOf(rs);
  ok(rs.length === 8 && rs[7].next && new Set(rids).size < rids.length, `RED (a copy whose every slice starts from the first log): ${rids.length} hits for ${new Set(rids).size} messages in 8 slices, the scan not ended — the leg above would go red`, { slices: rs.length, hits: rids.length, unique: new Set(rids).size });
}
// ── ② A LOG BIGGER THAN A SLICE ──────────────────────────────────────────────────────────────────────────────────────────────
console.log('② a log bigger than a slice: the slice stops inside it, the next goes on from that byte');
const BIG = 3000;
{
  const st = await mkStore(STORE, path.join(ROOT, 's2'), 0, { big: BIG });
  const sl = await scan(st, 'needle', { maxBytes: 1, sliceMs: 60e3, limit: BIG });   // every hit kept: the leg counts lines, not the bound
  const ids = hitsOf(sl);
  ok(sl.length >= 2 && sl[0].files === 0 && sl[0].next && sl[0].next.end > 0 && ids.length === BIG && new Set(ids).size === BIG && sl[sl.length - 1].files === 1,
    `a ${BIG}-message log (about ${(fs.statSync(st.logPath(A, 'c-big')).size / MiB).toFixed(1)} MiB) over a 1-byte slice: the first slice stops INSIDE it (at byte ${sl[0].next && sl[0].next.end}), the next go on from there — every message once, never half a line`, { slices: sl.length, hits: ids.length, unique: new Set(ids).size });
}
// ── ③ A LOG THAT CANNOT BE READ ──────────────────────────────────────────────────────────────────────────────────────────────
console.log('③ a log that cannot be read is counted, never passed over in silence');
const unreadScene = async (mod, tag) => {
  const st = await mkStore(mod, path.join(ROOT, `s3-${tag}`), 6);
  const p = st.logPath(A, 'c-003');
  fs.rmSync(p); fs.mkdirSync(p);   // the log's name stands, its bytes cannot be read
  const sl = await scan(st, 'needle', { sliceMs: 60e3 });
  return { unread: sl.reduce((s, r) => s + r.unread, 0), files: sl.reduce((s, r) => s + r.files, 0), hits: hitsOf(sl).length };
};
{
  const u = await unreadScene(STORE, 'tree');
  ok(u.unread === 1 && u.files === 5 && u.hits === 5, 'one log of six cannot be read: COUNTED (1 not read), the other five read and their hits found', u);
  const r = await unreadScene(storeCopy("      } catch { changed = true; } finally {", "      } catch { changed = false; paused = 0; } finally {", 'an unreadable log passed over', 'silent'), 'red');
  ok(r.unread === 0, `RED (a copy that passes an unreadable log over in silence): ${r.unread} counted — the leg above would go red`, r);
}
// ── ④ A LOG CHANGED SINCE THE SLICE BEFORE ───────────────────────────────────────────────────────────────────────────────────
console.log('④ a log changed since the slice before (now sorted ahead of the cursor) is read again — its older line never lost');
const changedScene = async (mod, tag) => {
  const st = await mkStore(mod, path.join(ROOT, `s4-${tag}`), 20);
  const one = fs.statSync(st.logPath(A, 'c-000')).size;
  const sl = await scan(st, 'needle', { maxBytes: one * 5 + 5, sliceMs: 60e3, between: async (i, s) => {
    if (i !== 0) return;
    // after the FIRST slice (the five newest read), the OLDEST conversation — not read yet — gets a new message: it now sorts first
    s.appendRecords(A, 'c-000', [makeRecord({ adapterId: A, convId: 'c-000', vendorId: 'c-000-new', at: Date.now() + 60e3, author: { id: 'u1', name: 'userA' }, text: 'a made-up newer line', mentions: [], attachments: [] })]);
    await s.index.update(() => { const e = s.index.entry(A, 'c-000'); e.lastAt = Date.now() + 60e3; });
  } });
  return { ids: hitsOf(sl) };
};
{
  const c = await changedScene(STORE, 'tree');
  ok(c.ids.includes('c-000-m') && new Set(c.ids).size === 20, 'the oldest conversation, given a new message after the first slice, is read again in the next: its older needle FOUND (20 of 20)', { n: c.ids.length, unique: new Set(c.ids).size, has: c.ids.includes('c-000-m') });
  const r = await changedScene(storeCopy("if (cmpKey(k, cur) < 0 && k.at > cur.t && (!readThisRound || k.at > cur.ta)) plan.push({ n, again: true, since: readThisRound ? cur.ta : cur.t });", "if (false) plan.push({ n, again: true });", 'no log read again', 'noagain'), 'red');
  ok(!r.ids.includes('c-000-m'), `RED (a copy that never reads a changed log again): the older needle ${r.ids.includes('c-000-m') ? 'found' : 'LOST'} — the leg above would go red`, { n: r.ids.length });
}
// ── ⑤ STOP ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑤ Stop ends the slice between two windows — nothing more is read');
const stopScene = async (mod, tag) => {
  const st = await mkStore(mod, path.join(ROOT, `s5-${tag}`), 0, { big: BIG });
  let asked = 0;
  const r = await st.searchSlice(A, 'needle', { limit: 200, sliceMs: 60e3, stop: () => ++asked > 1 });
  return { stopped: r.stopped, read: r.scannedBytes, size: fs.statSync(st.logPath(A, 'c-big')).size };
};
{
  const s = await stopScene(STORE, 'tree');
  ok(s.stopped && s.read <= 2 * MiB && s.read < s.size, `Stop after the first window: the slice says it stopped, ${s.read} of ${s.size} bytes read`, s);
  const r = await stopScene(storeCopy("            if ((stop && stop()) || (!again && over())) {", "            if (!again && over()) {", 'Stop not looked at between windows', 'nostop'), 'red');
  ok(r.read >= r.size, `RED (a copy that does not look at Stop between windows): ${r.read} of ${r.size} bytes read — the leg above would go red`, r);
}
// ── ⑥ THE PERSON's LANE ──────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑥ the person\'s lane: a newer ask supersedes, a retry joins, Stop by requester; the cursor carries no word');
{
  const dataDir = path.join(ROOT, 'eng');
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: A, kind: 'fake-poll', label: A, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, options: {} }] }));
  const registry = CH.createChannelRegistry();
  registry.register(fake.fakePoll);
  const eng = ENG.create({ dataDir, registry, env: {}, broadcast: () => {}, now: () => Date.now(), searchSliceBytes: 1 });   // a slice of one window: the cursor handed on
  try {
    const recs = [];
    for (let k = 0; k < BIG; k++) recs.push(makeRecord({ adapterId: A, convId: 'c-big', vendorId: `big-${k}`, at: T0 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `needle zebra big ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
    eng.store.appendRecords(A, 'c-big', recs);
    await eng.store.index.update(() => { const e = eng.store.index.entry(A, 'c-big'); e.lastAt = T0 + BIG * 1000; });
    const p1 = eng.search(A, 'needle', { slice: true, who: 'w1' });
    const p1b = eng.search(A, 'needle', { slice: true, who: 'w1' });
    const p2 = eng.search(A, 'zebra', { slice: true, who: 'w1' });
    const [a1, a1b, a2] = await Promise.all([p1, p1b, p2]);
    ok(a1 === a1b, 'a retry of the same slice (same requester, words and place) JOINS the one in flight — one answer, read once');
    ok(a1.ok && a1.stopped && a2.ok && !a2.stopped, 'a newer ask of OTHER words by the same requester supersedes it: the first slice answers stopped (between two windows), the newer runs', { first: a1.stopped, second: a2.stopped });
    const other = await eng.search(A, 'needle', { slice: true, who: 'w2' });
    ok(other.ok && !other.stopped, 'another requester\'s ask of the same words (a second device) starts its own scan, superseding nothing', { stopped: other.stopped });
    const pStop = eng.search(A, 'needle', { slice: true, who: 'w3' });
    const said = eng.stopSearches('w3');
    const st3 = await pStop;
    ok(said.ok && said.stopped === 1 && st3.stopped, 'Stop by requester: its scan ends between two windows', { said, stopped: st3.stopped });
    const nx = a2.next ? Buffer.from(String(a2.next), 'base64url').toString('utf8') : '';
    ok(!!a2.next && !/zebra|needle/.test(nx) && !/zebra|needle/.test(String(a2.next)), 'the cursor handed on (`next`) is opaque and carries no word of the query', { next: String(a2.next).slice(0, 40) });
    const back = await eng.search(A, 'zebra', { slice: true, who: 'w1', from: a2.next });
    const bad = await eng.search(A, 'zebra', { slice: true, who: 'w1', from: 'not-a-cursor' });
    ok(back.ok && back.results.length > 0 && !bad.ok && bad.code === 'bad-request', 'the next slice goes on from that cursor; a cursor this hub did not hand on is refused by name', { back: back.results.length, bad: bad.code });
  } finally { eng.stop(); }
}
// ── ⑦ THE COVERAGE LINE ──────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑦ the coverage line: only what was read');
{
  const run = SR.sliceText({ read: 12, total: 40, unread: 0, running: true }), end = SR.sliceText({ read: 40, total: 40 }), bound = SR.sliceText({ read: 22, total: 40, bounded: true }), un = SR.sliceText({ read: 39, total: 40, unread: 1 });
  ok(run === 'Searching… 12 of 40 conversations read' && end === 'Searched the 40 conversations saved here' && bound === 'Searched the 22 most recently active of 40 conversations saved here' && un === 'Searched the 39 conversations saved here · 1 conversations could not be read now — the rest was searched',
    'running «N of M read»; at its end the release\'s words; at the bound «the N most recently active»; a log not read COUNTED — never a time, never a percentage', { run, end, bound, un });
}
// ── ⑧ THE AGENTS' LANE ───────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑧ the agents\' lane: one slice an ask with its next; the scan ends at the hits\' bound; busy past the wait, by name');
const ENGINE_SRC = engineSource(REPO);
const laneEngine = (mod, tag) => {
  const dataDir = path.join(ROOT, `lane-${tag}`);
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: A, kind: 'fake-poll', label: A, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, options: {} }] }));
  const registry = CH.createChannelRegistry();
  registry.register(fake.fakePoll);
  return mod.create({ dataDir, registry, env: {}, broadcast: () => {}, now: () => Date.now(), searchSliceBytes: 1 });
};
const seedLog = async (eng) => {
  const recs = [];
  for (let k = 0; k < BIG; k++) recs.push(makeRecord({ adapterId: A, convId: 'c-lane', vendorId: `lane-${k}`, at: T0 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `${k % 300 === 0 ? 'rare' : 'common'} line ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
  eng.store.appendRecords(A, 'c-lane', recs);
  await eng.store.index.update(() => { const e = eng.store.index.entry(A, 'c-lane'); e.lastAt = T0 + BIG * 1000; });
};
{
  const eng = laneEngine(ENG, 'tree');
  try {
    await seedLog(eng);
    const me = { kind: 'user' };
    const asks = [];
    let from = null;
    for (let i = 0; i < 20; i++) { const r = await eng.searchFor(me, 'rare', { adapterId: A, from }); asks.push(r); if (!r.ok || !r.next) break; from = r.next; }
    const got = asks.flatMap((r) => (r.results || []).map((x) => x.text));
    ok(asks.length >= 2 && asks.every((r) => r.ok) && asks.slice(0, -1).every((r) => r.next) && !asks[asks.length - 1].next && got.length === BIG / 300,
      `ONE SLICE an ask: ${asks.length} asks, each handing on its next, the last none — every rare line found once (${got.length} of ${BIG / 300}); never a whole account in one call`, { asks: asks.length, got: got.length });
    const many = await eng.searchFor(me, 'common', { adapterId: A, limit: 50 });
    ok(many.ok && many.results.length === 50 && many.truncated && !many.next, 'AT THE HITS\' BOUND THE SCAN ENDS (r9583 (c)): an ask whose slice holds more hits than its 50 answers them, says more exist, and hands on NO next — nothing further is read', { n: many.results.length, truncated: many.truncated, next: many.next });
  } finally { eng.stop(); }
  // BUSY: the lane's wait made short and the store slowed, two asks at once
  const busyScene = async (src, tag) => {
    const e = laneEngine(MUT.load('src/server/channels-engine.js', src, `ss-${tag}`), tag);
    try {
      await seedLog(e);
      const real = e.store.searchSlice;
      e.store.searchSlice = async (...a) => { await new Promise((z) => setTimeout(z, 400)); return real(...a); };
      const [r1, r2] = await Promise.all([e.searchFor({ kind: 'user' }, 'rare', { adapterId: A }), e.searchFor({ kind: 'user' }, 'rare', { adapterId: A })]);
      return { codes: [r1.ok ? 'ok' : r1.code, r2.ok ? 'ok' : r2.code], words: [r1.error || '', r2.error || ''].join(' ') };
    } finally { e.stop(); }
  };
  const shortWait = anchored(ENGINE_SRC, 'AGENT_WAIT_MS = 5000,', 'AGENT_WAIT_MS = 60,', 'the lane\'s wait made short (the leg\'s clock)');
  const b = await busyScene(shortWait, 'busy');
  ok(b.codes.includes('ok') && b.codes.includes('search-busy') && /busy — another agent's search is reading now; ask again in a moment/.test(b.words), 'ONE agent slice hub-wide (r9583 (b)): a second ask that waited past the lane\'s bound answers BUSY by name — it never hangs, never jumps the line', b);
  const r = await busyScene(anchored(shortWait, 'AGENT_SLICES_MAX = 1,', 'AGENT_SLICES_MAX = 2,', 'a lane of two'), 'two');
  ok(r.codes.every((c) => c === 'ok'), `RED (a copy with a lane of two): both asks run at once (${r.codes.join(', ')}) — the leg above would go red`, r);
}
// ── ⑨ NO TYPED WORD IN A LOG LINE OR AN ERROR ────────────────────────────────────────────────────────────────────────────────
console.log('⑨ no typed word in a log line or an error');
{
  const PLANT = 'qzplantedword';
  const eng = laneEngine(ENG, 'plant');
  const lines = [];
  const keep = { log: console.log, warn: console.warn, error: console.error };
  try {
    await seedLog(eng);
    for (const k of ['log', 'warn', 'error']) console[k] = (...a) => { lines.push(a.map(String).join(' ')); };
    const errs = [];
    const p1 = await eng.search(A, `${PLANT} rare`, { slice: true, who: 'wp' });
    const p2 = await eng.search(A, `${PLANT} rare`, { slice: true, who: 'wp', from: 'not-a-cursor' });
    const a1 = await eng.searchFor({ kind: 'user' }, `${PLANT} rare`, { adapterId: A });
    const a2 = await eng.searchFor({ kind: 'user' }, `${PLANT} rare`, { adapterId: A, from: 'not-a-cursor' });
    for (const r of [p1, p2, a1, a2]) errs.push(String((r && r.error) || ''), String((r && r.code) || ''), String((r && r.next) || ''));
    for (const k of ['log', 'warn', 'error']) console[k] = keep[k];
    const said = [...lines, ...errs].filter((x) => x.includes(PLANT));
    ok(p1.ok && a1.ok && !p2.ok && !a2.ok && said.length === 0, `a planted word searched through both lanes (and refused cursors): no captured log line (${lines.length}), no error, no cursor carries it`, { said: said.slice(0, 3), codes: [p2.code, a2.code] });
  } finally { for (const k of ['log', 'warn', 'error']) console[k] = keep[k]; eng.stop(); }
}
{
  // RED: a copy whose refused cursor's error carries the typed words
  const PLANT = 'qzplantedword';
  const red = laneEngine(MUT.load('src/server/channels-engine.js', anchored(ENGINE_SRC, "error: 'that search cursor is not one this hub handed on — search again' })", "error: `that search cursor is not one this hub handed on — search again (${query})` })", 'the words in the refusal'), 'ss-plant-red'), 'plant-red');
  try {
    const r = await red.search(A, `${PLANT} rare`, { slice: true, who: 'wp', from: 'not-a-cursor' });
    ok(String(r.error || '').includes(PLANT), `RED (a copy whose refusal carries the typed words): «${String(r.error || '').slice(0, 80)}» — the leg above would go red`, { code: r.code });
  } finally { red.stop(); }
}
// ── ⑩ THE LOOP PIN ───────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('⑩ the loop pin, by the work: one window a turn');
const loopScene = async (mod, tag) => {
  const st = await mkStore(mod, path.join(ROOT, `s10-${tag}`), 0, { big: 14000 });
  let last = Date.now(), worst = 0, peak = 0;
  const tick = setInterval(() => { const t = Date.now(); worst = Math.max(worst, t - last); last = t; }, 1);
  // the bytes ONE turn reads: the reader's window buffer, its size seen (allocUnsafe — a whole log in one turn is one buffer of it)
  const real = Buffer.allocUnsafe;
  Buffer.allocUnsafe = function (n, ...a) { if (n > peak) peak = n; return real.call(this, n, ...a); };
  try { last = Date.now(); await scan(st, 'needle', { sliceMs: 60e3, limit: 50 }); }
  finally { clearInterval(tick); Buffer.allocUnsafe = real; }
  return { worst, peakMiB: +(peak / MiB).toFixed(2), mib: +(fs.statSync(st.logPath(A, 'c-big')).size / MiB).toFixed(1) };
};
{
  const l = await loopScene(STORE, 'tree');
  ok(l.peakMiB <= 2.1, `a sliced scan over a ${l.mib} MiB log reads at most ONE window a turn (${l.peakMiB} MiB) — the loop given back between windows; its longest turn measured ${l.worst} ms (a measure, said: a fast suite holds no wall-clock bound)`, l);
  const r = await loopScene(storeCopy("          const wStart = Math.max(0, wEnd - TAIL_BYTES);", "          const wStart = 0;", 'a whole log in one turn', 'oneturn'), 'red');
  ok(r.peakMiB >= r.mib * 0.9, `RED (a copy that reads a whole log in one turn): ${r.peakMiB} MiB read in one turn (its longest turn ${r.worst} ms) — the leg above would go red`, r);
}
// ── ⑪ ⑫ ⑬ THE TEN LINES' (7) THREE MORE: THE AGENTS' SLICE BOUNDED, THE PERSON NEVER IN THE AGENTS' LINE, REACH AT EVERY SLICE ──
console.log('⑪ an agent\'s ask is ONE bounded slice (red: a slice with no bound reads the whole account in one call)');
{
  const askAll = async (eng) => {
    const asks = [];
    let from = null;
    for (let i = 0; i < 20; i++) { const r = await eng.searchFor({ kind: 'user' }, 'rare', { adapterId: A, from }); asks.push(r); if (!r.ok || !r.next) break; from = r.next; }
    return asks;
  };
  const noBound = anchored(ENGINE_SRC, 'const budget = { bytes: sliced ? SLN.SLICE_BYTES : 0, until: sliced ? Date.now() + SLN.SLICE_MS : 0 };', 'const budget = { bytes: sliced ? Infinity : 0, until: sliced ? Date.now() + 3600e3 : 0 };', 'an agent slice with no bound');
  const whole = laneEngine(MUT.load('src/server/channels-engine.js', noBound, 'ss-whole'), 'whole');
  try {
    await seedLog(whole);
    const asks = await askAll(whole);
    ok(asks.length === 1 && asks[0].ok && !asks[0].next, `RED (a copy whose agent slice has no bound): the whole account read in ${asks.length} call — ⑧'s ONE SLICE leg would go red`, { asks: asks.length });
  } finally { whole.stop(); }
}
console.log('⑫ a person\'s ask is answered while an agent\'s slice holds the agents\' lane (red: one shared line)');
{
  const waitShort = anchored(ENGINE_SRC, 'AGENT_WAIT_MS = 5000,', 'AGENT_WAIT_MS = 60,', 'the agents\' wait made short (the red\'s clock: a person in that line answers busy at once)');
  const heldScene = async (src, tag) => {
    const e = laneEngine(MUT.load('src/server/channels-engine.js', src, `ss-${tag}`), tag);
    const keep = setInterval(() => {}, 60e3);   // the agents' line timer is unref'd: the leg holds the process while a red's ask waits in it
    let open = () => {}, entered = () => {};
    const gate = new Promise((z) => { open = z; });
    const inStore = new Promise((z) => { entered = z; });
    try {
      await seedLog(e);
      const real = e.store.searchSlice;
      // the agents' read names the conversations it may read (convIds): held inside the store until the leg lets it go
      e.store.searchSlice = async (id, q, o = {}) => { if (o.convIds) { entered(); await gate; } return real(id, q, o); };
      const pa = e.searchFor({ kind: 'user' }, 'rare', { adapterId: A });
      await inStore;
      // 主开发 r10021: the person's answer RACED against a timer — a person's ask that waits for the held agent slice loses to it (the
      // agent's slice is let go only after the race)
      let timer = null;
      const late = new Promise((z) => { timer = setTimeout(() => z(null), 30e3); });
      const person = await Promise.race([e.search(A, 'rare', { slice: true, who: 'p-held' }), late]);
      clearTimeout(timer);
      const heldThen = person !== null;
      open();
      const agent = await pa;
      return { person: !person ? 'timer' : person.ok ? 'ok' : person.code, hits: person && person.ok ? person.results.length : 0, heldThen, agent: agent.ok ? 'ok' : agent.code };
    } finally { open(); clearInterval(keep); e.stop(); }
  };
  const h = await heldScene(waitShort, 'held');
  ok(h.person === 'ok' && h.hits > 0 && h.heldThen && h.agent === 'ok', 'A PERSON NEVER WAITS IN THE AGENTS\' LINE (ten lines (2)): an agent slice held inside the store, a person\'s ask of the same account answered with its hits meanwhile; the agent\'s slice answered when let go', h);
  const shared = anchored(waitShort, '    S.p = (async () => {\n      const r = await store.searchSlice(rec.id, query, {', '    S.p = (async () => {\n      if (!(await agentSlot())) return { ok: false, code: \'search-busy\' };\n      const r = await store.searchSlice(rec.id, query, {', 'the person\'s slice taken through the agents\' lane');
  const r = await heldScene(shared, 'shared');
  ok(r.person === 'search-busy', `RED (a copy whose person\'s slice waits in the agents\' line — one shared line): the person\'s ask answered «${r.person}» while the agent\'s slice was held — the leg above would go red`, r);
}
console.log('⑬ reach is judged at every slice: a conversation unshared between two slices of an agent\'s scan gives nothing after it');
{
  const AGT = { kind: 'agent', id: 'agent-slices', name: 'Slicer', groups: [] };
  const reachScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      // two conversations of more than one window each: c-drop the NEWER (the scan begins inside it), c-keep the older
      for (const [cid, base] of [['c-drop', T0 + 10 * 86400e3], ['c-keep', T0]]) {
        const recs = [];
        for (let k = 0; k < BIG; k++) recs.push(makeRecord({ adapterId: A, convId: cid, vendorId: `${cid}-${k}`, at: base + k * 1000, author: { id: 'u1', name: 'userA' }, text: `${k % 300 === 0 ? 'rare' : 'common'} ${cid} line ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
        e.store.appendRecords(A, cid, recs);
        await e.store.index.update(() => { const en = e.store.index.entry(A, cid); en.lastAt = base + BIG * 1000; });
        await e.setAccess(A, { kind: 'conversation', convId: cid }, [{ principal: { kind: 'agent', id: AGT.id, name: AGT.name } }]);
      }
      const asks = [];
      let from = null;
      for (let i = 0; i < 20; i++) {
        const r = await e.searchFor(AGT, 'rare', { adapterId: A, from });
        asks.push(r);
        if (i === 0) await e.setAccess(A, { kind: 'conversation', convId: 'c-drop' }, []);   // unshared between the first slice and the second
        if (!r.ok || !r.next) break;
        from = r.next;
      }
      const texts = (rs) => rs.flatMap((r) => (r.results || []).map((x) => String(x.text || '')));
      return { asks: asks.length, ok: asks.every((r) => r.ok), dropFirst: texts(asks.slice(0, 1)).filter((t) => t.includes('c-drop')).length, dropAfter: texts(asks.slice(1)).filter((t) => t.includes('c-drop')).length, keep: texts(asks).filter((t) => t.includes('c-keep')).length };
    } finally { e.stop(); }
  };
  const t = await reachScene(ENG, 'reach');
  ok(t.ok && t.asks >= 2 && t.dropFirst > 0 && t.dropAfter === 0 && t.keep === BIG / 300, `REACH AT EVERY SLICE (ten lines (3)): the first slice read the shared conversation (${t.dropFirst} hits), it was unshared, and the next slices gave nothing of it (${t.dropAfter}) — the other conversation's every hit found (${t.keep} of ${BIG / 300})`, t);
  const trusted = anchored(anchored(ENGINE_SRC, 'if (ACL.canSee(lv)) { visible.set(en.id, agentTitle(en, en.id)); knows = true; }', 'if (ACL.canSee(lv) || curHere) { visible.set(en.id, agentTitle(en, en.id)); knows = true; }', 'a continuing slice trusts the cursor (every conversation readable)'), 'if (visible.has(cid) && !gone.has(cid) && !stillSees(ctx, rec.id, cid)) gone.add(cid);', 'if (!curHere && visible.has(cid) && !gone.has(cid) && !stillSees(ctx, rec.id, cid)) gone.add(cid);', 'no reach asked after a continuing slice');
  const r = await reachScene(MUT.load('src/server/channels-engine.js', trusted, 'ss-trusted'), 'trusted');
  ok(r.dropAfter > 0, `RED (a copy that judges reach at the scan's first slice only — the cursor trusted): ${r.dropAfter} hits of the unshared conversation after it was unshared — the leg above would go red`, r);
}
// ── ⑭–㉓ 主开发 r10021 (the full round wf_d10c3b71-311): THE FOLLOW's LEGS, each with its red ──────────────────────────────────────
const TX = require(path.join(REPO, 'src/agent-cli-text.js'));
const engCopy = (src, tag) => MUT.load('src/server/channels-engine.js', src, `ss-${tag}`);
const threeRooms = async (e) => {
  for (const c of ['c-one', 'c-two', 'c-three']) {
    e.store.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: `${c}-m`, at: T0 + 1000, author: { id: 'u1', name: 'userA' }, text: 'needle scoped', mentions: [], attachments: [] })]);
    await e.store.index.update(() => { const en = e.store.index.entry(A, c); en.lastAt = T0 + 1000; });
  }
};
console.log('⑭ the person\'s scan is ONE press\'s: its scope (one conversation or all) and its press are in its identity');
{
  const scopeScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      await threeRooms(e);
      const one = await e.search(A, 'needle', { slice: true, who: 'w-scope', convId: 'c-one', press: 1 });
      const all = await e.search(A, 'needle', { slice: true, who: 'w-scope', press: 1 });   // «Search all conversations»: the same who, words and place
      const again = await e.search(A, 'needle', { slice: true, who: 'w-scope', press: 1 });   // a retry of that same ask
      const pressed = await e.search(A, 'needle', { slice: true, who: 'w-scope', press: 2 });   // the same words pressed again
      return { one: one.total, all: all.total, retrySame: again === all, newPress: pressed !== all };   // total: the logs this scan reads (one conversation, or all three)
    } finally { e.stop(); }
  };
  const t = await scopeScene(ENG, 'scope');
  ok(t.one === 1 && t.all === 3 && t.retrySame && t.newPress, `M1 + R6: the dialog scoped to one conversation (${t.one} log), then «Search all conversations» from the same dialog — every conversation searched (${t.all} logs), never the scoped answer; a retry of the same ask takes its answer again; the same words pressed again are read anew`, t);
  const noScope = await scopeScene(engCopy(anchored(ENGINE_SRC, ' && was.scope === scope && was.press === pr) {', ' && was.press === pr) {', 'the scan remembered without its scope'), 'noscope'), 'noscope');
  ok(noScope.all === 1, `RED (a copy that remembers a scan without its scope): «Search all conversations» answered the scoped search (${noScope.all} log) — the leg above would go red`, noScope);
  const noPress = await scopeScene(engCopy(anchored(ENGINE_SRC, ' && was.scope === scope && was.press === pr) {', ' && was.scope === scope) {', 'the scan remembered without its press'), 'nopress'), 'nopress');
  ok(!noPress.newPress, 'RED (a copy that remembers a scan without its press): the same words pressed again took the old answer — the leg above would go red', noPress);
}
console.log('⑮ an agent is never told «nothing matches» while more remains');
{
  const farScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      const recs = [];
      for (let k = 0; k < BIG; k++) recs.push(makeRecord({ adapterId: A, convId: 'c-far', vendorId: `far-${k}`, at: T0 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `${k === 0 ? 'zzfarword' : 'common'} line ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
      e.store.appendRecords(A, 'c-far', recs);
      await e.store.index.update(() => { const en = e.store.index.entry(A, 'c-far'); en.lastAt = T0 + BIG * 1000; });
      const r = await e.searchFor({ kind: 'user' }, 'zzfarword', { adapterId: A });
      const words = TX.searchSaid(r.saidKind, { q: 'zzfarword', hiddenMatch: r.hiddenMatch }) || [];
      return { n: (r.results || []).length, next: !!r.next, kind: r.saidKind, words: words.join(' | ') };
    } finally { e.stop(); }
  };
  const t = await farScene(ENG, 'far');
  ok(t.n === 0 && t.next && t.kind === 'hits' && !/nothing/i.test(t.words), `M2: a slice with no hit while more remains (its only match in the log's oldest window) says nothing of absence — kind «${t.kind}», words «${t.words}» — the CLI's «more remains» line is all`, t);
  const r = await farScene(engCopy(anchored(ENGINE_SRC, ', accounts, more: !!(sliced && nextOut) });', ', accounts });', 'the said kind blind to «more»'), 'nomore'), 'nomore');
  ok(/nothing/i.test(r.words), `RED (a copy whose said kind ignores what remains): «${r.words}» — the leg above would go red`, r);
}
console.log('⑯ a conversation changed while a large log is paused is never skipped (the changed logs are read first)');
{
  const pausedScene = async (mod, tag) => {
    const st = mod.createChannelStore({ dir: path.join(ROOT, `s16-${tag}`), log: { log() {}, warn() {} } });
    const big = [];
    for (let k = 0; k < 5000; k++) big.push(makeRecord({ adapterId: A, convId: 'c-big', vendorId: `big-${k}`, at: T0 + 864e6 + k, author: { id: 'u1', name: 'userA' }, text: `filler ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
    st.appendRecords(A, 'c-big', big);
    await st.index.update(() => { const e = st.index.entry(A, 'c-big'); e.lastAt = T0 + 864e6 + 5000; });
    st.appendRecords(A, 'c-old', [makeRecord({ adapterId: A, convId: 'c-old', vendorId: 'c-old-m', at: T0, author: { id: 'u1', name: 'userA' }, text: 'needle older', mentions: [], attachments: [] })]);
    await st.index.update(() => { const e = st.index.entry(A, 'c-old'); e.lastAt = T0; });
    const ids = [];
    let from = null;
    for (let i = 0; i < 30; i++) {
      const r = await st.searchSlice(A, 'needle', { limit: 200, maxBytes: 1, sliceMs: 60e3, from });
      for (const x of r.results) ids.push(x.vendorId);
      if (!r.next) break;
      if (i === 0) {   // the scan paused inside c-big: c-old — never read yet — gets a new message, now the newest conversation
        const at = Number(r.next.t) + 1;
        st.appendRecords(A, 'c-old', [makeRecord({ adapterId: A, convId: 'c-old', vendorId: 'c-old-new', at, author: { id: 'u1', name: 'userA' }, text: 'needle newer', mentions: [], attachments: [] })]);
        await st.index.update(() => { const e = st.index.entry(A, 'c-old'); e.lastAt = at; });
        await new Promise((z) => setTimeout(z, 5));   // the next slice begins after the write's instant
      }
      from = r.next;
    }
    return { ids };
  };
  const t = await pausedScene(STORE, 'tree');
  ok(t.ids.includes('c-old-m') && t.ids.includes('c-old-new') && t.ids.filter((x) => x === 'c-old-m').length === 1, `R1: a conversation that changed while the scan was paused inside a large log is read (its older needle and its new one found, each once: ${JSON.stringify(t.ids)})`, t);
  const oldOrder = anchored(anchored(STORE_SRC,
    "      for (const n of sNames) { if (n !== cur.n) { const k = keyOf(n); const readThisRound",
    "      if (cur.end > 0 && sNames.includes(cur.n)) plan.push({ n: cur.n, endAt: cur.end });\n      for (const n of sNames) { if (n !== cur.n) { const k = keyOf(n); const readThisRound", 'the paused log planned first'),
    "    if (firstLeft < plan.length && plan.slice(firstLeft).some((e) => e.again)) {", "    if (false) {", 'a pause hands on the new instant');
  const r = await pausedScene(MUT.load('src/channel-store.js', anchored(oldOrder, "      if (cur.end > 0 && sNames.includes(cur.n)) plan.push({ n: cur.n, endAt: cur.end });\n      for (const n of sNames) { if (n !== cur.n && cmpKey(keyOf(n), cur) > 0) plan.push({ n }); }", "      for (const n of sNames) { if (n !== cur.n && cmpKey(keyOf(n), cur) > 0) plan.push({ n }); }", 'its second place gone'), 'ss-r1-old'), 'red');
  ok(!r.ids.includes('c-old-m'), `RED (a copy that reads the paused log first and hands on the new instant): the older needle ${r.ids.includes('c-old-m') ? 'found' : 'NEVER read'} — the leg above would go red`, r);
}
console.log('⑰ the changed logs are within the slice\'s bound, and none hands a hit twice');
{
  const manyScene = async (mod, tag) => {
    const st = await mkStore(mod, path.join(ROOT, `s17-${tag}`), 20);
    const one = fs.statSync(st.logPath(A, 'c-000')).size;
    const maxBytes = one * 5 + 5;
    const ids = [], bytes = [];
    let from = null;
    for (let i = 0; i < 40; i++) {
      const r = await st.searchSlice(A, 'needle', { limit: 200, maxBytes, sliceMs: 60e3, from });
      for (const x of r.results) ids.push(x.vendorId);
      bytes.push(r.scannedBytes);
      if (!r.next) break;
      if (i === 0) {   // after the first slice (six logs read, c-019 … c-014), five it read and five it did not get a new message each
        const at = Number(r.next.t) + 1;
        for (const c of ['c-019', 'c-018', 'c-017', 'c-016', 'c-015', 'c-000', 'c-001', 'c-002', 'c-003', 'c-004']) {
          st.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: `${c}-new`, at, author: { id: 'u1', name: 'userA' }, text: 'needle newer', mentions: [], attachments: [] })]);
          await st.index.update(() => { const e = st.index.entry(A, c); e.lastAt = at; });
        }
        await new Promise((z) => setTimeout(z, 5));   // the next slice begins after the writes' instant
      }
      from = r.next;
    }
    const twice = [...new Set(ids)].filter((v) => ids.filter((x) => x === v).length > 1);
    return { second: bytes[1], bound: maxBytes + one * 2, all: new Set(ids).size, twice, n: ids.length };
  };
  const t = await manyScene(STORE, 'tree');
  ok(t.second <= t.bound && t.all === 30 && t.twice.length === 0, `R2: ten logs changed between two slices — the second slice read ${t.second} bytes (≤ the bound plus one log, ${t.bound}); all 30 needles found, none twice`, t);
  const free = await manyScene(storeCopy("      if (idx > 0 && over()) break;", "      if (idx > 0 && !again && over()) break;", 'the changed logs outside the bound', 'r2-free'), 'free');
  ok(free.second > free.bound, `RED (a copy that reads every changed log whatever the bound): the second slice read ${free.second} bytes — the leg above would go red`, free);
  const twice = await manyScene(storeCopy("        const wasRead = prevOld !== null && cmpKey({ has: 1, at: prevOld, n }, cur) < 0;", "        const wasRead = false;", 'a changed log handed whole again', 'r2-twice'), 'twice');
  ok(twice.twice.length > 0, `RED (a copy that hands a changed log whole though it was read): ${twice.twice.length} needles handed twice — the leg above would go red`, twice);
}
console.log('⑱ a cursor that fits nothing in this ask is refused by name');
{
  const fitScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      await seedLog(e);
      const first = await e.searchFor({ kind: 'user' }, 'rare', { adapterId: A });
      const r = await e.searchFor({ kind: 'user' }, 'rare', { adapterId: 'acct-other', from: first.next });
      return { next: !!first.next, ok: r.ok, code: r.code || null, kind: r.saidKind || null, error: String(r.error || '') };
    } finally { e.stop(); }
  };
  const t = await fitScene(ENG, 'fit');
  ok(t.next && t.ok === false && t.code === 'bad-request' && /does not read now/.test(t.error), `R4: a cursor of one account asked with another --account is refused by name («${t.error.slice(0, 90)}…»), never «nothing is shared»`, t);
  const r = await fitScene(engCopy(anchored(ENGINE_SRC, "    if (SLN && c && c.acct && !adapterRecords().adapters.some((r) => r.id === c.acct && r.enabled !== false && (!adapterId || r.id === adapterId))) return", "    if (false) return", 'no refusal of a cursor that fits nothing'), 'nofit'), 'nofit');
  ok(r.ok === true && r.kind === 'none-not-shared', `RED (a copy without that refusal): the ask answered «${r.kind}» — the leg above would go red`, r);
}
console.log('⑲ a slice that throws is never joined for ever');
{
  const throwScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      await seedLog(e);
      const real = e.store.searchSlice;
      let n = 0;
      e.store.searchSlice = async (...a) => { if (++n === 1) throw new Error('a made-up store fault (this leg)'); return real(...a); };
      const first = await e.search(A, 'rare', { slice: true, who: 'w-throw', press: 1 }).then((x) => (x.ok ? 'ok' : x.code), () => 'threw');
      const second = await e.search(A, 'rare', { slice: true, who: 'w-throw', press: 1 }).then((x) => (x.ok ? 'ok' : x.code), () => 'threw');
      return { first, second };
    } finally { e.stop(); }
  };
  const t = await throwScene(ENG, 'throw');
  ok(t.first === 'threw' && t.second === 'ok', 'R5: a slice that threw is not joined again — the same ask asked again reads anew and answers', t);
  const r = await throwScene(engCopy(anchored(ENGINE_SRC, "    })().finally(() => { S.p = null; });", "    })();", 'the thrown slice kept'), 'keepthrow'), 'keepthrow');
  ok(r.second === 'threw', 'RED (a copy that keeps the thrown slice): the same ask joined the rejection again — the leg above would go red', r);
}
console.log('⑳ a stopped answer is never served again');
{
  const stopScene2 = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      await seedLog(e);
      const p = e.search(A, 'rare', { slice: true, who: 'w-stop2', press: 1 });
      e.stopSearches('w-stop2');
      const a = await p;
      const b = await e.search(A, 'rare', { slice: true, who: 'w-stop2', press: 1 });
      return { aStopped: !!a.stopped, same: a === b, bStopped: !!b.stopped };
    } finally { e.stop(); }
  };
  const t = await stopScene2(ENG, 'stop2');
  ok(t.aStopped && !t.same && !t.bStopped, 'R6: a stopped (partial) answer is not remembered — the same ask after it reads anew', t);
  const r = await stopScene2(engCopy(anchored(ENGINE_SRC, '      if (!ans.stopped) { S.answer = ans; S.endedAt = Date.now(); }', '      { S.answer = ans; S.endedAt = Date.now(); }', 'a stopped answer remembered'), 'keepstop'), 'keepstop');
  ok(r.same && r.bStopped, 'RED (a copy that remembers a stopped answer): the same ask took the partial answer again — the leg above would go red', r);
}
console.log('㉑ an agent slice\'s two seconds start when the lane is taken, never while it waits in the lane');
{
  const clockScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    const keep = setInterval(() => {}, 60e3);
    let open = () => {}, entered = () => {};
    const gate = new Promise((z) => { open = z; });
    const inStore = new Promise((z) => { entered = z; });
    try {
      await seedLog(e);
      const real = e.store.searchSlice;
      let n = 0; const ms = [];
      e.store.searchSlice = async (id, q, o = {}) => { const k = ++n; ms.push(o.sliceMs); if (k === 1) { entered(); await gate; } return real(id, q, o); };
      const p1 = e.searchFor({ kind: 'user' }, 'rare', { adapterId: A });
      await inStore;
      const p2 = e.searchFor({ kind: 'user' }, 'rare', { adapterId: A });   // waits in the lane while the first slice is held
      setTimeout(() => open(), 1200);
      const [a1, a2] = await Promise.all([p1, p2]);
      return { a1: a1.ok, a2: a2.ok, waitedSliceMs: ms[1] };
    } finally { open(); clearInterval(keep); e.stop(); }
  };
  const t = await clockScene(ENG, 'clock');
  ok(t.a1 && t.a2 && t.waitedSliceMs >= 1500, `R7: an ask that waited 1.2 s in the lane still gets its whole slice (${t.waitedSliceMs} ms of its 2 000)`, t);
  const r = await clockScene(engCopy(anchored(ENGINE_SRC, ' if (release) budget.until = Date.now() + SLN.SLICE_MS;', '', 'the clock started before the lane'), 'clockearly'), 'clockearly');
  ok(r.waitedSliceMs < 1500, `RED (a copy whose clock starts before the wait): the waited ask got ${r.waitedSliceMs} ms — the leg above would go red`, r);
}
console.log('㉒ a cursor never names an account the asker cannot reach');
{
  const twoScene = async (mod, tag) => {
    const dataDir = path.join(ROOT, `two-${tag}`);
    fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [A, 'acct-b'].map((id) => ({ id, kind: 'fake-poll', label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, options: {}, ...(id === 'acct-b' ? { agentDirectory: { groups: false, singles: false } } : {}) })) }));   // acct-b: no directory lists a conversation of it to agents, none shared — one the agent cannot reach (the default directory lists groups: a reachable account)
    const registry = CH.createChannelRegistry();
    registry.register(fake.fakePoll);
    const e = mod.create({ dataDir, registry, env: {}, broadcast: () => {}, now: () => Date.now(), searchSliceBytes: 1 });
    try {
      for (const [acc, cid] of [[A, 'c-mine'], ['acct-b', 'c-theirs']]) {
        e.store.appendRecords(acc, cid, [makeRecord({ adapterId: acc, convId: cid, vendorId: `${cid}-m`, at: T0 + 1000, author: { id: 'u1', name: 'userA' }, text: 'needle two', mentions: [], attachments: [] })]);
        await e.store.index.update(() => { const en = e.store.index.entry(acc, cid); en.lastAt = T0 + 1000; });
      }
      const AGT = { kind: 'agent', id: 'agent-two', name: 'Two', groups: [] };
      await e.setAccess(A, { kind: 'conversation', convId: 'c-mine' }, [{ principal: { kind: 'agent', id: AGT.id, name: AGT.name } }]);
      const r = await e.searchFor(AGT, 'needle', {});
      const named = r.next ? JSON.parse(Buffer.from(String(r.next), 'base64url').toString('utf8')).a || null : null;
      return { ok: r.ok, hits: (r.results || []).length, named };
    } finally { e.stop(); }
  };
  const t = await twoScene(ENG, 'tree');
  ok(t.ok && t.hits === 1 && t.named !== 'acct-b', `R3: the slice spent on the account the agent reads, the next account (nothing of it shared, no directory listing it to agents: one it cannot reach) is never named in the cursor (${t.named || 'no cursor'})`, t);
  const SPENT_NOW = "      // the slice spent: this account from its first log, next ask — r10021 R3: only past the reach walk, so the cursor never names\n      // an account the asker cannot reach\n      if (sliced && !curHere && (budget.bytes <= 0 || Date.now() >= budget.until)) { nextOut = SLN.nextOf(null, rec.id); break; }\n";
  const early = anchored(anchored(ENGINE_SRC, SPENT_NOW, '', 'the spent check past the reach walk'), '      if (view && searchKnowsNothing(ctx, rec, view, reachOf,', '      if (sliced && !curHere && (budget.bytes <= 0 || Date.now() >= budget.until)) { nextOut = SLN.nextOf(null, rec.id); break; }\n      if (view && searchKnowsNothing(ctx, rec, view, reachOf,', 'the spent check before the reach');
  const r = await twoScene(engCopy(early, 'spentearly'), 'spentearly');
  ok(r.named === 'acct-b', `RED (a copy that builds the spent cursor before the reach walk): the cursor named «${r.named}» — the leg above would go red`, r);
}
console.log('㉓ section two\'s rows (the fault cured at 8718f4173): ONE pure table — never a hit section one holds, never twice, the scope kept');
{
  const sv = new Set([SR.searchHitKey(A, 'c1', 'v1')]);
  const hitsV = [{ convId: 'c1', vendorId: 'v1' }, { convId: 'c1', vendorId: 'v2' }, { convId: 'c2', vendorId: 'v3' }, { convId: 'c1', vendorId: 'v2' }];
  const rows = SR.vendorRowsToDraw(hitsV, { accId: A, savedKeys: sv, shown: new Set() }).map((x) => x.h.vendorId);
  const scoped2 = SR.vendorRowsToDraw(hitsV, { accId: A, scopeConv: 'c2', savedKeys: sv, shown: new Set() }).map((x) => x.h.vendorId);
  const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
  ok(rows.join() === 'v2,v3' && scoped2.join() === 'v3' && PANEL.split('SR.vendorRowsToDraw(').length === 2 && PANEL.split('savedKeys.add(SR.searchHitKey(').length === 2,
    `section two draws ${rows.join(', ')} of v1 (section one holds it), v2, v3, v2 (twice); scoped to c2: ${scoped2.join(', ')}; the dialog draws section two from this table and keeps section one's keys in its form`, { rows, scoped2 });
  const SRSRC = fs.readFileSync(path.join(REPO, 'src/channel-search.js'), 'utf8');
  const red = MUT.load('src/channel-search.js', anchored(SRSRC, 'if (shown.has(key) || savedKeys.has(key) || here.has(key)) continue;', 'if (shown.has(key) || here.has(key)) continue;', 'section one\'s keys ignored'), 'sr-nosaved');
  const rr = red.vendorRowsToDraw(hitsV, { accId: A, savedKeys: sv, shown: new Set() }).map((x) => x.h.vendorId);
  ok(rr.includes('v1'), `RED (a copy that ignores section one's keys): section two draws ${rr.join(', ')} — the leg above would go red`, { rr });
}
console.log('⑥b a retry joins the slice in flight (the join\'s red)');
{
  const joinScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      await seedLog(e);
      const p1 = e.search(A, 'rare', { slice: true, who: 'w-join', press: 1 });
      const p1b = e.search(A, 'rare', { slice: true, who: 'w-join', press: 1 });
      const [a1, a1b] = await Promise.all([p1, p1b]);
      return { same: a1 === a1b, firstStopped: !!a1.stopped };
    } finally { e.stop(); }
  };
  const t = await joinScene(ENG, 'join');
  ok(t.same && !t.firstStopped, 'a retry of the same slice joins the one in flight — one answer, read once', t);
  const r = await joinScene(engCopy(anchored(ENGINE_SRC, '      if (was.p) return was.p;   // a retry joins the slice in flight\n', '', 'no join'), 'nojoin'), 'nojoin');
  ok(!r.same, 'RED (a copy without the join): the retry read a second slice — the leg above would go red', r);
}
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
report();
