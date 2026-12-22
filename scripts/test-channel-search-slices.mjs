#!/usr/bin/env node
// test-channel-search-slices — B-5ab4 STEP 4 (lane lg-providers, 主开发 r9495 / r9583): THE SEARCH's CAP SLICED. The message search
// reads an account's logs in SLICES (at most 64 MiB or 2 s each, the first reached, judged between two windows). 主开发 r10120 / r10121:
// THE READ-ONCE WALK — the logs in the order of their own names (never their time), each read ONCE as it stands when reached, a paused
// log going on from its byte; what arrives after a log was read is SAID at the end (the hub's own append count), never hunted; a log
// that cannot be read COUNTED. The person's lane: one scan a requester and an account — a newer ask of
// other words supersedes it, a retry joins it, Stop ends it. FAST, in-process: the REAL store in this suite's own folder and the REAL
// engine over a stand-in account; no vendor call, no network.
// THE LEGS, each with its RED (a copy of the product with ONE named edit, written outside the tree):
//   ① the slices: every log once, in the walk's order (the logs' names), the cursor handed on until the last log (RED: a copy that
//     starts every slice from the first log — logs read again, the scan never ends inside its bound)
//   ② a log bigger than a slice: the slice stops INSIDE it and the next goes on from that byte — every line once
//   ③ a log that cannot be read is COUNTED (RED: a copy that passes it over in silence)
//   ④ THE READ-ONCE WALK (r10121): a log changed after it was read, before it was reached, twice around a pause, and while being read —
//     every needle stored before the mark found EXACTLY once, the end counting what arrived (REDS: a walk by the moving time; a paused log
//     resumed from its current end; no arrival count) · ④b the arrival journal bounded by count (and a day): past it «may have arrived»,
//     a restart's mark likewise (RED: bounded by time alone) · ④c a log rewritten under a paused walk is read again whole and said (RED:
//     the old byte kept — a line cut)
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
//   ⑱ a cursor that fits nothing in this ask is refused by name (RED: no refusal — «nothing is shared»)
//   ⑲ a slice that throws is never joined again (RED: the thrown slice kept)
//   ⑳ a stopped answer is never served again (RED: a stopped answer remembered)
//   ㉑ an agent slice's clock starts when the lane is taken (RED: the clock started before the wait)
//   ㉒ a cursor never names an account the asker cannot reach (RED: the spent cursor built before the reach walk)
//   ㉓ section two's rows from ONE pure table — never a hit section one holds (RED: section one's keys ignored)
//   ⑥b the join's red (a copy without the join reads a second slice); ⑫ the person's answer raced against a timer
//   ㉔ (r10121 (3)) the agent's cursor SEALED: no id in it, a made-up one refused by name (RED: plain base64url JSON)
//   ㉕ (r10121 (5)) the end's count for an agent only over what it may read, never «missed» (RED: a count over the whole account)
// 主开发 r10219 (the FULL round wf_698ff71a-7df) — THE FOLLOW's LEGS: ㉖ an older page landed in a log already read is said at the end (RED: the
//   prepend roads noting nothing) · ㉗ a stop before the paused log is begun keeps its byte (RED: the byte dropped) · ㉘ the generation
//   through the walk's open handle (pin; RED: a second open) · ㉙ the person's words name the restart (RED: the tip's words) · ㉚ an agent's
//   cursor bound to its asker (RED: bound to nobody) · ㉛ the journal floor at its exact bound and the day bound on the store's clock (REDS:
//   <=, no day bound) · ㉜ the lost account refused by name (RED: passed over) · ㉝ the spent check after the lane (RED: before it) · ㉞ the
//   CLI's words (pins) · ㉟ the count carried across two accounts (RED: dropped)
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
// 主开发 r13183 (the speed unit, lane lg-providers): A FIXTURE's RECORDS ARE MADE ONCE — the same made records (the same inputs, the
// same bytes) appended into each scene's OWN fresh store or engine, never one store, engine or folder shared. FROZEN: the product
// files are strict, so one that wrote into a shared record would throw and red its leg (appendRecords reads its records and writes
// their JSON; the store's and the engine's write hooks keep references, never write into them)
const deepFreeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) deepFreeze(v); } return o; };
const MADE = new Map();
const madeOnce = (key, n, one) => { let a = MADE.get(key); if (!a) { a = []; for (let k = 0; k < n; k++) a.push(one(k)); deepFreeze(a); MADE.set(key, a); } return a; };
// r13183: EACH SECTION's OWN TIME, printed as the next one begins (the measure the cures were taken by; no bound is put on them)
let SECT_AT = performance.now(), SECT_NAME = 'setup';
const section = (title) => { const now = performance.now(); console.log(`  · ${SECT_NAME} took ${Math.round(now - SECT_AT)} ms`); SECT_AT = now; SECT_NAME = String(title).split(' ')[0]; console.log(title); };
const storeCopy = (a, b, what, tag) => MUT.load('src/channel-store.js', anchored(STORE_SRC, a, b, what), `ss-${tag}`);

/** a store of `n` logs of one message each (a made-up conversation, its needle), conversation i active at T0 + i minutes */
async function mkStore(mod, dir, n, { big = 0 } = {}) {
  const st = mod.createChannelStore({ dir, log: { log() {}, warn() {} } });
  for (let i = 0; i < n; i++) {
    const c = `c-${String(i).padStart(3, '0')}`, at = T0 + i * 60e3;
    await st.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: `${c}-m`, at, author: { id: 'u1', name: 'userA' }, text: `needle ${'p'.repeat(900)}`, mentions: [], attachments: [] })]);
    await st.index.update(() => { const e = st.index.entry(A, c); e.lastAt = at; });
  }
  if (big) {   // ONE log bigger than a window (2 MiB): `big` messages of ~1 KB, each its needle and its number
    const c = 'c-big', recs = madeOnce(`mk-big-${big}`, big, (k) => makeRecord({ adapterId: A, convId: c, vendorId: `big-${k}`, at: T0 - 86400e3 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `needle big ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
    await st.appendRecords(A, c, recs);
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
section('① the slices: every log once, in the walk\'s order (the logs\' own names — r10121), the cursor handed on until the last log');
{
  const st = await mkStore(STORE, path.join(ROOT, 's1'), 40);
  const one = fs.statSync(st.logPath(A, 'c-000')).size;
  const sl = await scan(st, 'needle', { maxBytes: one * 10, sliceMs: 60e3 });   // a slice reads until its budget is spent: ten logs
  const ids = hitsOf(sl);
  const firstTen = sl[0].results.map((x) => x.convId).sort().join(',');
  const newestTen = Array.from({ length: 10 }, (_, i) => `c-${String(i).padStart(3, '0')}`).sort().join(',');   // r10121: the first ten NAMES (their times play no part)
  ok(sl.length >= 4 && sl.slice(0, -1).every((r) => r.next) && !sl[sl.length - 1].next && ids.length === 40 && new Set(ids).size === 40 && sl.reduce((s, r) => s + r.files, 0) === 40 && sl.every((r) => r.total === 40),
    `40 logs in ${sl.length} slices of about ten: each log read ONCE, each slice handing on its cursor, none after the last log`, { slices: sl.length, files: sl.map((r) => r.files), hits: ids.length });
  ok(firstTen === newestTen && sl[0].nextAt === T0 + 39 * 60e3, 'the FIRST slice is the first ten logs by NAME (r10121: never by time); its nextAt is the newest instant an UNREAD log holds (the bound rule\'s edge)', { first: firstTen, nextAt: sl[0].nextAt });
  const red = await mkStore(storeCopy("    if (cur) {\n      if (cur.e > 0 && sNames.includes(cur.n))", "    if (false) {\n      if (cur.e > 0 && sNames.includes(cur.n))", 'every slice from the first log', 'restart'), path.join(ROOT, 's1-red'), 40);
  const rs = await scan(red, 'needle', { maxBytes: one * 10, sliceMs: 60e3 }, 8);
  const rids = hitsOf(rs);
  ok(rs.length === 8 && rs[7].next && new Set(rids).size < rids.length, `RED (a copy whose every slice starts from the first log): ${rids.length} hits for ${new Set(rids).size} messages in 8 slices, the scan not ended — the leg above would go red`, { slices: rs.length, hits: rids.length, unique: new Set(rids).size });
}
// ── ② A LOG BIGGER THAN A SLICE ──────────────────────────────────────────────────────────────────────────────────────────────
section('② a log bigger than a slice: the slice stops inside it, the next goes on from that byte');
const BIG = 3000;
{
  const st = await mkStore(STORE, path.join(ROOT, 's2'), 0, { big: BIG });
  const sl = await scan(st, 'needle', { maxBytes: 1, sliceMs: 60e3, limit: BIG });   // every hit kept: the leg counts lines, not the bound
  const ids = hitsOf(sl);
  ok(sl.length >= 2 && sl[0].files === 0 && sl[0].next && sl[0].next.e > 0 && ids.length === BIG && new Set(ids).size === BIG && sl[sl.length - 1].files === 1,
    `a ${BIG}-message log (about ${(fs.statSync(st.logPath(A, 'c-big')).size / MiB).toFixed(1)} MiB) over a 1-byte slice: the first slice stops INSIDE it (at byte ${sl[0].next && sl[0].next.e}), the next go on from there — every message once, never half a line`, { slices: sl.length, hits: ids.length, unique: new Set(ids).size });
}
// ── ③ A LOG THAT CANNOT BE READ ──────────────────────────────────────────────────────────────────────────────────────────────
section('③ a log that cannot be read is counted, never passed over in silence');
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
// ── ④ THE READ-ONCE WALK (主开发 r10120's law, r10121's shape (A)): EVERY LOG READ EXACTLY ONCE, what arrives after said at the end ──
section('④ every log read exactly once, its place its own name: a log changed after it was read, before it was reached, twice around a pause, and while it was being read');
const onceScene = async (mod, tag) => {
  const st = mod.createChannelStore({ dir: path.join(ROOT, `s4-${tag}`), log: { log() {}, warn() {} } });
  const put = async (c, vid, at, text) => {
    await st.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: vid, at, author: { id: 'u1', name: 'userA' }, text, mentions: [], attachments: [] })]);
    await st.index.update(() => { const e = st.index.entry(A, c); if (!(Number(e.lastAt) >= at)) e.lastAt = at; });
  };
  // the walk's order is the names': c-1a, c-2big, c-3b, c-4c — their times the other way round (the newest sorts LAST by name)
  await put('c-1a', 'a-m', T0 + 1, 'needle a old');
  const big = madeOnce('once-2big', 5000, (k) => makeRecord({ adapterId: A, convId: 'c-2big', vendorId: `d-${k}`, at: T0 + 10 + k, author: { id: 'u1', name: 'userA' }, text: `needle big ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
  await st.appendRecords(A, 'c-2big', big);
  await st.index.update(() => { const e = st.index.entry(A, 'c-2big'); e.lastAt = T0 + 10 + 4999; });
  await put('c-3b', 'b-m', T0 + 20000, 'needle b old');
  await put('c-4c', 'c-m', T0 + 30000, 'needle c old');
  const before = new Set(['a-m', 'b-m', 'c-m', ...big.map((r) => r.vendorId)]);   // stored before the scan's mark
  const ids = [], slices = [];
  let from = null, last = null;
  for (let i = 0; i < 40; i++) {
    const r = await st.searchSlice(A, 'needle', { limit: 6000, maxBytes: 1, sliceMs: 60e3, from });
    slices.push(r); last = r;
    for (const x of r.results) ids.push(x.vendorId);
    if (!r.next) break;
    const now = Date.now();
    if (i === 0) {   // after the first slice (c-1a read whole): (a) c-1a changes AFTER it was read; (c) c-4c changes the first time
      await put('c-1a', 'a-new', now + 1, 'needle a new');
      await put('c-4c', 'c-new1', now + 2, 'needle c new one');
    }
    if (i === 1) {   // the walk paused INSIDE c-2big: (d) it changes while it is being read; (b) c-3b changes before it is reached; (c) c-4c again
      await put('c-2big', 'd-new', now + 3, 'needle big new');
      await put('c-3b', 'b-new', now + 4, 'needle b new');
      await put('c-4c', 'c-new2', now + 5, 'needle c new two');
    }
    from = r.next;
  }
  const count = (v) => ids.filter((x) => x === v).length;
  const lostOrTwice = [...before].filter((v) => count(v) !== 1);
  return { lostOrTwice: lostOrTwice.length, sample: lostOrTwice.slice(0, 4), aNew: count('a-new'), dNew: count('d-new'), bNew: count('b-new'), c1: count('c-new1'), c2: count('c-new2'), arrived: last && last.arrived, ended: !!last && !last.next, slices: slices.length, firstPaused: !!(slices[1] && slices[1].next && slices[1].next.e > 0) };
};
{
  const t = await onceScene(STORE, 'tree');
  ok(t.ended && t.firstPaused && t.lostOrTwice === 0, `EVERY LOG ONCE — the census: each of the ${5003} needles stored before the scan's mark found EXACTLY once across ${t.slices} slices (the walk by the logs' names; c-2big paused inside and gone on from its byte)`, t);
  ok(t.aNew === 0 && t.dNew === 0, '(a) a log changed AFTER the walk read it is not read again — its new needle not handed; (d) a log changed WHILE being read (paused inside it) — its older part read once from the pause\'s byte, the appended line not read', t);
  ok(t.bNew === 1 && t.c1 === 1 && t.c2 === 1, '(b) a log changed BEFORE the walk reached it is read once with its new line and its history; (c) a log changed TWICE around a pause before it was reached (the round\'s must scene) — its history and both new needles found once', t);
  ok(t.arrived === 4, `THE END SAYS WHAT ARRIVED — by the hub's own count since the mark: ${t.arrived} conversations got new messages while this search ran (c-1a, c-2big, c-3b, c-4c — read or not; never «missed»)`, t);
  const byTime = await onceScene(storeCopy("    sNames.sort();   // THE WALK's ORDER", "    sNames.sort((a, b) => (Number(sLastAt.get(b)) || 0) - (Number(sLastAt.get(a)) || 0));   // THE WALK's ORDER", 'the walk by the logs\' moving time', 'bytime'), 'bytime');
  ok(byTime.lostOrTwice > 0, `RED (a copy that ORDERS the walk by the logs' time — a key a later message moves — its plan still comparing names: the order matters): ${byTime.lostOrTwice} needles lost or read twice — the census above would go red`, byTime);
  const fromEnd = await onceScene(storeCopy("        let wEnd = resumeAt > 0 ? resumeAt : stat0.size, wCarry", "        let wEnd = stat0.size, wCarry", 'a paused log resumed from its current end', 'fromend'), 'fromend');
  ok(fromEnd.lostOrTwice > 0 || fromEnd.dNew > 0, `RED (a copy that resumes a paused log from its current end): ${fromEnd.lostOrTwice} needles twice, the appended line handed ${fromEnd.dNew}× — (d) above would go red`, fromEnd);
  const silent = await onceScene(storeCopy("    const arrived = next || stopped ? undefined : arrivedSince(adapterId, new Set(sNames), mark);", "    const arrived = undefined;", 'no arrival count', 'noarrive'), 'noarrive');
  ok(silent.arrived === undefined, `RED (a copy with no arrival count): the end says ${JSON.stringify(silent.arrived)} — the leg above would go red`, silent);
}
section('④b the arrival journal is BOUNDED by count (and a day): past it the oldest go, the floor rises, and a mark under it says «may have arrived»; another process\'s mark likewise');
{
  const journalScene = async (mod, tag) => {
    const dir = path.join(ROOT, `s4b-${tag}`);
    const st = mod.createChannelStore({ dir, log: { log() {}, warn() {} }, arrivalsMax: 5 });
    for (const c of ['c-0', 'c-1']) { await st.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: `${c}-m`, at: T0, author: { id: 'u1', name: 'userA' }, text: `needle ${'p'.repeat(900)}`, mentions: [], attachments: [] })]); await st.index.update(() => { st.index.entry(A, c).lastAt = T0; }); }
    const r1 = await st.searchSlice(A, 'needle', { maxBytes: 1, sliceMs: 60e3 });
    for (let k = 0; k < 7; k++) await st.appendRecords(A, `x-${k}`, [makeRecord({ adapterId: A, convId: `x-${k}`, vendorId: `x-${k}`, at: T0, author: { id: 'u1', name: 'userA' }, text: 'other', mentions: [], attachments: [] })]);
    const state = st.arrivalsState();
    const r2 = await st.searchSlice(A, 'needle', { maxBytes: 1 << 30, sliceMs: 60e3, from: r1.next });
    // ANOTHER PROCESS (a restart): a mark of another epoch
    const r3 = await st.searchSlice(A, 'needle', { maxBytes: 1 << 30, sliceMs: 60e3, from: { ...r1.next, m: { e: 'another-process', q: 0 } } });
    return { size: state.size, floor: state.floor, seq: state.seq, markQ: r1.next && r1.next.m && r1.next.m.q, arrived: r2.arrived, next2: !!r2.next, arrivedOther: r3.arrived };
  };
  const t = await journalScene(STORE, 'tree');
  ok(t.size <= 5 && t.floor > t.markQ && t.arrived === null && !t.next2 && t.arrivedOther === null, `9 logs appended against a bound of 5: the journal holds ${t.size}, its floor rose to ${t.floor} past the scan's mark (${t.markQ}) — the end says «may have arrived» (null), never a count it cannot know; a mark of another process (a restart) likewise`, t);
  const r = await journalScene(storeCopy("      if (arrivals.size <= arrivalsBound && v.t >= old) break;", "      if (v.t >= old) break;", 'an unbounded journal', 'unbounded'), 'unbounded');
  ok(r.size > 5 && r.arrived !== null, `RED (a copy whose journal is bounded by time alone): ${r.size} entries held, the end counts ${r.arrived} — the leg above would go red`, r);
}
section('④c a log REWRITTEN (not appended) while the walk is paused inside it: read again whole, said («may repeat»), never cut mid-line');
{
  const rewriteScene = async (mod, tag) => {
    const st = mod.createChannelStore({ dir: path.join(ROOT, `s4c-${tag}`), log: { log() {}, warn() {} } });
    const recs = madeOnce('rw', 5000, (k) => makeRecord({ adapterId: A, convId: 'c-rw', vendorId: `rw-${k}`, at: T0 + k, author: { id: 'u1', name: 'userA' }, text: `needle rw ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
    await st.appendRecords(A, 'c-rw', recs);
    await st.index.update(() => { st.index.entry(A, 'c-rw').lastAt = T0 + 4999; });
    const ids = [];
    const r1 = await st.searchSlice(A, 'needle', { limit: 6000, maxBytes: 1, sliceMs: 60e3 });
    for (const x of r1.results) ids.push(x.vendorId);
    // a REWRITE of the unread part (an edit that makes the OLDEST line longer: every byte after it moves), the file replaced whole
    const fp = st.logPath(A, 'c-rw');
    const lines = fs.readFileSync(fp, 'utf8').split('\n');
    const o0 = JSON.parse(lines[0]); o0.text = `${o0.text} ${'r'.repeat(333)}`; lines[0] = JSON.stringify(o0);
    fs.writeFileSync(`${fp}.tmp`, lines.join('\n')); fs.renameSync(`${fp}.tmp`, fp);
    let from = r1.next, last = r1;
    for (let i = 0; i < 20 && from; i++) { const r = await st.searchSlice(A, 'needle', { limit: 6000, maxBytes: 1 << 30, sliceMs: 60e3, from }); for (const x of r.results) ids.push(x.vendorId); last = r; from = r.next; }
    const missing = recs.filter((x) => !ids.includes(x.vendorId)).length;
    return { paused: !!(r1.next && r1.next.e > 0), missing, rewritten: last.rewritten, ended: !last.next };
  };
  const t = await rewriteScene(STORE, 'tree');
  ok(t.paused && t.ended && t.missing === 0 && t.rewritten === 1, `paused inside a 5 000-line log, the log rewritten under the pause (its bytes moved): read again WHOLE — every needle found (${t.missing} missing), the end counts it rewritten (${t.rewritten}: «hits of 1 conversation may repeat»)`, t);
  const r = await rewriteScene(storeCopy("      if (endAt > 0 && (endAt > stat0.size || (await genAt(handle, endAt)) !== g)) { if (n !== rewrittenLast) { rewritten++; rewrittenLast = n; } resumeAt = 0; }", "      if (false) { resumeAt = 0; }", 'a rewrite under a pause not seen', 'norewrite'), 'norewrite');
  ok(r.missing > 0, `RED (a copy that goes on from the old byte of a rewritten log — the line cut, the needle lost; the round's should: asserted alone): ${r.missing} needles lost (a line cut at the stale byte), rewritten ${r.rewritten} — the leg above would go red`, r);
}
// ── ⑤ STOP ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
section('⑤ Stop ends the slice between two windows — nothing more is read');
const stopScene = async (mod, tag) => {
  const st = await mkStore(mod, path.join(ROOT, `s5-${tag}`), 0, { big: BIG });
  let asked = 0;
  const r = await st.searchSlice(A, 'needle', { limit: 200, sliceMs: 60e3, stop: () => ++asked > 1 });
  return { stopped: r.stopped, read: r.scannedBytes, size: fs.statSync(st.logPath(A, 'c-big')).size };
};
{
  const s = await stopScene(STORE, 'tree');
  ok(s.stopped && s.read <= 2 * MiB && s.read < s.size, `Stop after the first window: the slice says it stopped, ${s.read} of ${s.size} bytes read`, s);
  const r = await stopScene(storeCopy("            if ((stop && stop()) || over()) {", "            if (over()) {", 'Stop not looked at between windows', 'nostop'), 'red');
  ok(r.read >= r.size, `RED (a copy that does not look at Stop between windows): ${r.read} of ${r.size} bytes read — the leg above would go red`, r);
}
// ── ⑥ THE PERSON's LANE ──────────────────────────────────────────────────────────────────────────────────────────────────────
section('⑥ the person\'s lane: a newer ask supersedes, a retry joins, Stop by requester; the cursor carries no word');
{
  const dataDir = path.join(ROOT, 'eng');
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: A, kind: 'fake-poll', label: A, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, options: {} }] }));
  const registry = CH.createChannelRegistry();
  registry.register(fake.fakePoll);
  const eng = ENG.create({ dataDir, registry, env: {}, broadcast: () => {}, now: () => Date.now(), searchSliceBytes: 1 });   // a slice of one window: the cursor handed on
  try {
    const recs = madeOnce('zebra-big', BIG, (k) => makeRecord({ adapterId: A, convId: 'c-big', vendorId: `big-${k}`, at: T0 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `needle zebra big ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
    await eng.store.appendRecords(A, 'c-big', recs);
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
section('⑦ the coverage line: only what was read');
{
  const run = SR.sliceText({ read: 12, total: 40, unread: 0, running: true }), end = SR.sliceText({ read: 40, total: 40 }), bound = SR.sliceText({ read: 22, total: 40, bounded: true }), un = SR.sliceText({ read: 39, total: 40, unread: 1 });
  ok(run === 'Searching… 12 of 40 conversations read' && end === 'Searched the 40 conversations saved here' && bound === 'Searched the 22 most recently active of 40 conversations saved here' && un === 'Searched the 39 conversations saved here · 1 conversations could not be read now — the rest was searched',
    'running «N of M read»; at its end the release\'s words; at the bound «the N most recently active»; a log not read COUNTED — never a time, never a percentage', { run, end, bound, un });
}
// ── ⑧ THE AGENTS' LANE ───────────────────────────────────────────────────────────────────────────────────────────────────────
section('⑧ the agents\' lane: one slice an ask with its next; the scan ends at the hits\' bound; busy past the wait, by name');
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
  const recs = madeOnce('lane', BIG, (k) => makeRecord({ adapterId: A, convId: 'c-lane', vendorId: `lane-${k}`, at: T0 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `${k % 300 === 0 ? 'rare' : 'common'} line ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
  await eng.store.appendRecords(A, 'c-lane', recs);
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
  // r13183: the green and the red side by side — separate module copies (each its own 60 ms wait and 400 ms store), each lane inside its own create()
  const [b, r] = await Promise.all([busyScene(shortWait, 'busy'), busyScene(anchored(shortWait, 'AGENT_SLICES_MAX = 1,', 'AGENT_SLICES_MAX = 2,', 'a lane of two'), 'two')]);
  ok(b.codes.includes('ok') && b.codes.includes('search-busy') && /busy — another agent's search is reading now; ask again in a moment/.test(b.words), 'ONE agent slice hub-wide (r9583 (b)): a second ask that waited past the lane\'s bound answers BUSY by name — it never hangs, never jumps the line', b);
  ok(r.codes.every((c) => c === 'ok'), `RED (a copy with a lane of two): both asks run at once (${r.codes.join(', ')}) — the leg above would go red`, r);
}
// ── ⑨ NO TYPED WORD IN A LOG LINE OR AN ERROR ────────────────────────────────────────────────────────────────────────────────
section('⑨ no typed word in a log line or an error');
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
  const red = laneEngine(MUT.load('src/server/channels-engine.js', anchored(ENGINE_SRC, "error: 'that search cursor is not one this hub handed on (or the hub restarted since) — search again' })", "error: `that search cursor is not one this hub handed on — search again (${query})` })", 'the words in the refusal'), 'ss-plant-red'), 'plant-red');
  try {
    const r = await red.search(A, `${PLANT} rare`, { slice: true, who: 'wp', from: 'not-a-cursor' });
    ok(String(r.error || '').includes(PLANT), `RED (a copy whose refusal carries the typed words): «${String(r.error || '').slice(0, 80)}» — the leg above would go red`, { code: r.code });
  } finally { red.stop(); }
}
// ── ⑩ THE LOOP PIN ───────────────────────────────────────────────────────────────────────────────────────────────────────────
section('⑩ the loop pin, by the work: one window a turn');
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
section('⑪ an agent\'s ask is ONE bounded slice (red: a slice with no bound reads the whole account in one call)');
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
section('⑫ a person\'s ask is answered while an agent\'s slice holds the agents\' lane (red: one shared line)');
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
section('⑬ reach is judged at every slice: a conversation unshared between two slices of an agent\'s scan gives nothing after it');
{
  const AGT = { kind: 'agent', id: 'agent-slices', name: 'Slicer', groups: [] };
  const reachScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      // two conversations of more than one window each: c-drop the NEWER (the scan begins inside it), c-keep the older
      for (const [cid, base] of [['c-drop', T0 + 10 * 86400e3], ['c-keep', T0]]) {
        const recs = madeOnce(`reach-${cid}-${base}`, BIG, (k) => makeRecord({ adapterId: A, convId: cid, vendorId: `${cid}-${k}`, at: base + k * 1000, author: { id: 'u1', name: 'userA' }, text: `${k % 300 === 0 ? 'rare' : 'common'} ${cid} line ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
        await e.store.appendRecords(A, cid, recs);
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
    await e.store.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: `${c}-m`, at: T0 + 1000, author: { id: 'u1', name: 'userA' }, text: 'needle scoped', mentions: [], attachments: [] })]);
    await e.store.index.update(() => { const en = e.store.index.entry(A, c); en.lastAt = T0 + 1000; });
  }
};
section('⑭ the person\'s scan is ONE press\'s: its scope (one conversation or all) and its press are in its identity');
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
section('⑮ an agent is never told «nothing matches» while more remains');
{
  const farScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      const recs = madeOnce('far', BIG, (k) => makeRecord({ adapterId: A, convId: 'c-far', vendorId: `far-${k}`, at: T0 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `${k === 0 ? 'zzfarword' : 'common'} line ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
      await e.store.appendRecords(A, 'c-far', recs);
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
section('⑱ a cursor that fits nothing in this ask is refused by name');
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
section('⑲ a slice that throws is never joined for ever');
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
section('⑳ a stopped answer is never served again');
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
section('㉑ an agent slice\'s two seconds start when the lane is taken, never while it waits in the lane');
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
  // r13183: the green and the red side by side — separate module copies, separate folders, each lane inside its own create(); the 1 200 ms hold stays
  const [t, r] = await Promise.all([clockScene(ENG, 'clock'), clockScene(engCopy(anchored(ENGINE_SRC, ' if (release) budget.until = Date.now() + SLN.SLICE_MS;', '', 'the clock started before the lane'), 'clockearly'), 'clockearly')]);
  ok(t.a1 && t.a2 && t.waitedSliceMs >= 1500, `R7: an ask that waited 1.2 s in the lane still gets its whole slice (${t.waitedSliceMs} ms of its 2 000)`, t);
  ok(r.waitedSliceMs < 1500, `RED (a copy whose clock starts before the wait): the waited ask got ${r.waitedSliceMs} ms — the leg above would go red`, r);
}
section('㉒ a cursor never names an account the asker cannot reach');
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
        await e.store.appendRecords(acc, cid, [makeRecord({ adapterId: acc, convId: cid, vendorId: `${cid}-m`, at: T0 + 1000, author: { id: 'u1', name: 'userA' }, text: 'needle two', mentions: [], attachments: [] })]);
        await e.store.index.update(() => { const en = e.store.index.entry(acc, cid); en.lastAt = T0 + 1000; });
      }
      const AGT = { kind: 'agent', id: 'agent-two', name: 'Two', groups: [] };
      await e.setAccess(A, { kind: 'conversation', convId: 'c-mine' }, [{ principal: { kind: 'agent', id: AGT.id, name: AGT.name } }]);
      const r = await e.searchFor(AGT, 'needle', {});
      const opened = r.next ? e.searchCursorOpen(String(r.next)) : null;   // r10121 (3): the cursor is sealed — opened by the engine's own opener (a suite's)
      const named = opened ? opened.acct : null;
      return { ok: r.ok, hits: (r.results || []).length, named };
    } finally { e.stop(); }
  };
  const t = await twoScene(ENG, 'tree');
  ok(t.ok && t.hits === 1 && t.named !== 'acct-b', `R3: the slice spent on the account the agent reads, the next account (nothing of it shared, no directory listing it to agents: one it cannot reach) is never named in the cursor (${t.named || 'no cursor'})`, t);
  const SPENT_LINE = ENGINE_SRC.split('\n').find((l) => l.includes('nextOut = SLN.nextOf(null, rec.id, carry, asker); break; }')) + '\n';
  const early = anchored(anchored(ENGINE_SRC, SPENT_LINE, '', 'the spent check past the reach walk'), '      if (view && searchKnowsNothing(ctx, rec, view, reachOf,', SPENT_LINE + '      if (view && searchKnowsNothing(ctx, rec, view, reachOf,', 'the spent check before the reach');
  const r = await twoScene(engCopy(early, 'spentearly'), 'spentearly');
  ok(r.named === 'acct-b', `RED (a copy that builds the spent cursor before the reach walk): the cursor named «${r.named}» — the leg above would go red`, r);
}
section('㉓ section two\'s rows (the fault cured at 8718f4173): ONE pure table — never a hit section one holds, never twice, the scope kept');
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
section('㉔ (r10121 (3)) the cursor an agent holds is SEALED: it shows no conversation id it could read, and one it makes itself is refused by name');
{
  const sealScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      await seedLog(e);
      const first = await e.searchFor({ kind: 'user' }, 'rare', { adapterId: A });
      const raw = Buffer.from(String(first.next || ''), 'base64url').toString('utf8');
      let readable = null; try { readable = JSON.parse(raw); } catch { readable = null; }
      const made = Buffer.from(JSON.stringify({ v: 2, a: A, n: 'c-lane.ndjson', e: 0, g: '', m: null, r: 0, c: { d: 0, w: 0 }, k: 'user' }), 'utf8').toString('base64url');   // made for this asker (r10219 (5)): only the seal refuses it
      const forged = await e.searchFor({ kind: 'user' }, 'rare', { adapterId: A, from: made });
      const back = await e.searchFor({ kind: 'user' }, 'rare', { adapterId: A, from: first.next });
      return { next: !!first.next, readable: !!readable, namesLog: raw.includes('c-lane'), forged: forged.ok ? 'ok' : forged.code, forgedWords: String(forged.error || ''), back: back.ok };
    } finally { e.stop(); }
  };
  const t = await sealScene(ENG, 'seal');
  ok(t.next && !t.readable && !t.namesLog && t.forged === 'bad-request' && /not one this hub handed on/.test(t.forgedWords) && t.back, 'the next cursor is sealed (no JSON, no conversation id in it); a cursor made by hand naming a log is REFUSED by name; the hub\'s own goes on', t);
  const open = anchored(anchored(ENGINE_SRC, '  function seal(o) {\n', "  function seal(o) { return Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');\n", 'the seal off'),
    '    const o = unseal(s);\n', "    let o = null; try { o = JSON.parse(Buffer.from(s, 'base64url').toString('utf8')); } catch {}\n", 'the cursor read plain');
  const r = await sealScene(engCopy(open, 'unsealed'), 'unsealed');
  ok(r.readable && r.namesLog && r.forged === 'ok', `RED (a copy whose cursor is plain base64url JSON): the conversation id reads in it and a made-up cursor is taken (${r.forged}) — the leg above would go red`, r);
}
section('㉕ (r10121 (5)) the END\'s count for an agent counts only the conversations it may read, and the words never say «missed»');
{
  const AGT5 = { kind: 'agent', id: 'agent-count', name: 'Counter', groups: [] };
  const countScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      const recs = madeOnce('mine', BIG, (k) => makeRecord({ adapterId: A, convId: 'c-mine', vendorId: `mine-${k}`, at: T0 + k * 1000, author: { id: 'u1', name: 'userA' }, text: `${k % 300 === 0 ? 'rare' : 'common'} line ${k} ${'q'.repeat(1000)}`, mentions: [], attachments: [] }));
      await e.store.appendRecords(A, 'c-mine', recs);
      await e.store.appendRecords(A, 'c-theirs', [makeRecord({ adapterId: A, convId: 'c-theirs', vendorId: 'theirs-0', at: T0, author: { id: 'u1', name: 'userA' }, text: 'rare theirs', mentions: [], attachments: [] })]);
      await e.store.index.update(() => { e.store.index.entry(A, 'c-mine').lastAt = T0 + BIG * 1000; e.store.index.entry(A, 'c-theirs').lastAt = T0; });
      await e.setAccess(A, { kind: 'conversation', convId: 'c-mine' }, [{ principal: { kind: 'agent', id: AGT5.id, name: AGT5.name } }]);
      const asks = [];
      let from = null;
      for (let i = 0; i < 20; i++) {
        const r = await e.searchFor(AGT5, 'rare', { adapterId: A, from });
        asks.push(r);
        if (i === 0) {   // while the scan runs, BOTH conversations get a new message — one the agent reads, one it may not
          await e.store.appendRecords(A, 'c-mine', [makeRecord({ adapterId: A, convId: 'c-mine', vendorId: 'mine-new', at: Date.now(), author: { id: 'u1', name: 'userA' }, text: 'common new', mentions: [], attachments: [] })]);
          await e.store.appendRecords(A, 'c-theirs', [makeRecord({ adapterId: A, convId: 'c-theirs', vendorId: 'theirs-new', at: Date.now(), author: { id: 'u1', name: 'userA' }, text: 'common new', mentions: [], attachments: [] })]);
        }
        if (!r.ok || !r.next) break;
        from = r.next;
      }
      const end = asks[asks.length - 1];
      return { asks: asks.length, ok: asks.every((x) => x.ok), newDuring: end.newDuring, words: TX.searchEndWords(end) };
    } finally { e.stop(); }
  };
  const t = await countScene(ENG, 'count');
  ok(t.ok && t.asks >= 2 && t.newDuring === 1 && t.words.join(' ') === '1 conversation(s) got messages saved while this search ran — ask again to be sure they are included', `two conversations got new messages while the agent's scan ran, one it may read: the end counts ${t.newDuring} — «${t.words.join(' ')}»`, t);
  // the count's SCOPE is the store's: the conversations the walk was handed (an agent's: those it may read) — a scene of the store and its red
  const scopeScene = async (mod, tag) => {
    const st = mod.createChannelStore({ dir: path.join(ROOT, `s25-${tag}`), log: { log() {}, warn() {} } });
    for (const c of ['c-mine', 'c-mine2', 'c-theirs']) { await st.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: `${c}-m`, at: T0, author: { id: 'u1', name: 'userA' }, text: 'needle', mentions: [], attachments: [] })]); await st.index.update(() => { st.index.entry(A, c).lastAt = T0; }); }
    const r1 = await st.searchSlice(A, 'needle', { maxBytes: 1, sliceMs: 60e3, convIds: ['c-mine', 'c-mine2'] });
    for (const c of ['c-mine', 'c-theirs']) await st.appendRecords(A, c, [makeRecord({ adapterId: A, convId: c, vendorId: `${c}-new`, at: T0 + 1, author: { id: 'u1', name: 'userA' }, text: 'new', mentions: [], attachments: [] })]);
    const r2 = await st.searchSlice(A, 'needle', { maxBytes: 1, sliceMs: 60e3, convIds: ['c-mine', 'c-mine2'], from: r1.next });
    return { first: !!r1.next, ended: !r2.next, arrived: r2.arrived };
  };
  const sc = await scopeScene(STORE, 'tree');
  ok(sc.first && sc.ended && sc.arrived === 1, `the store counts within the scan's scope only: two conversations got new messages, one in the scope handed to it — ${sc.arrived}`, sc);
  const r = await scopeScene(storeCopy("key.startsWith(pre) && names.has(key.slice(pre.length))", "key.startsWith(pre)", 'a count over the whole account', 'countall'), 'countall');
  ok(r.arrived === 2, `RED (a copy counting over the whole account): the end counts ${r.arrived} — a hidden conversation's arrival told — the legs above would go red`, r);
  const said = [];
  for (const nd of [null, 0, 1, 7]) for (const rw of [0, 1, 3]) { said.push(...TX.searchEndWords({ newDuring: nd, rewritten: rw })); said.push(...SR.arrivalText({ arrived: nd, rewritten: rw })); }
  ok(said.length > 0 && said.every((w) => !/miss/i.test(w)), `the end's words, to an agent and to a person, never say «missed» (${said.length} lines read: «${said[0]}» …)`, said.slice(0, 3));
}
// ── ㉖–㉟ 主开发 r10219 (the FULL round wf_698ff71a-7df): THE FOLLOW's LEGS ─────────────────────────────────────────────────────
const AU = { id: 'u1', name: 'userA' };
const rec1 = (acc, c, vid, at, text) => makeRecord({ adapterId: acc, convId: c, vendorId: vid, at, author: AU, text, mentions: [], attachments: [] });
const twoAccounts = (dataDir, ids, extra = {}) => {
  fs.mkdirSync(path.join(dataDir, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(dataDir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: ids.map((id) => ({ id, kind: 'fake-poll', label: id, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, options: {}, ...(extra[id] || {}) })) }));
};
const engOver = (mod, tag, ids, extra) => {
  const dataDir = path.join(ROOT, `e-${tag}`);
  twoAccounts(dataDir, ids, extra);
  const registry = CH.createChannelRegistry();
  registry.register(fake.fakePoll);
  return mod.create({ dataDir, registry, env: {}, broadcast: () => {}, now: () => Date.now(), searchSliceBytes: 1 });
};
section('㉖ (r10219 (1)) an older page landed in a log the walk already read is SAID at the end — both prepend roads note it as the append does');
{
  const olderScene = async (mod, tag, road) => {
    const st = mod.createChannelStore({ dir: path.join(ROOT, `s26-${tag}`), log: { log() {}, warn() {} } });
    await st.appendRecords(A, 'c-a', [rec1(A, 'c-a', 'a-1', T0 + 5000, 'needle a')]);
    await st.appendRecords(A, 'c-b', [rec1(A, 'c-b', 'b-1', T0 + 6000, 'needle b')]);
    await st.index.update(() => { st.index.entry(A, 'c-a').lastAt = T0 + 5000; st.index.entry(A, 'c-b').lastAt = T0 + 6000; });
    const r1 = await st.searchSlice(A, 'needle', { maxBytes: 1, sliceMs: 60e3 });   // c-a read whole (the walk's first name)
    const older = [rec1(A, 'c-a', 'a-0', T0 + 1000, 'needle a older')];
    if (road === 'async') await st.prependRecordsAsync(A, 'c-a', older); else await st.prependRecords(A, 'c-a', older);
    const r2 = await st.searchSlice(A, 'needle', { maxBytes: 1 << 30, sliceMs: 60e3, from: r1.next });
    return { first: !!r1.next && r1.next.n === 'c-a.ndjson', ended: !r2.next, arrived: r2.arrived, found: r2.results.map((x) => x.vendorId) };
  };
  const ta = await olderScene(STORE, 'async', 'async'), ts = await olderScene(STORE, 'sync', 'sync');
  const words = SR.arrivalText({ arrived: ta.arrived });
  ok(ta.first && ta.ended && ta.arrived === 1 && ts.arrived === 1 && !ta.found.includes('a-0') && words.join(' ') === '1 got messages saved while this search ran — search again to be sure they are included',
    `an older page landed in c-a AFTER the walk read it (the earlier-messages walk, a scroll-up): not hunted, and SAID at the end through either prepend road (async ${ta.arrived}, sync ${ts.arrived}) — «${words.join(' ')}»`, { ta, ts });
  const NOTE = "    noteArrival(adapterId, path.basename(logPath(adapterId, convId)));   // 主开发 r10219 (1): an older page landed is an arrival — a running search says it at its end\n";
  const silent = MUT.load('src/channel-store.js', anchored(STORE_SRC, NOTE, '', 'the prepend roads noting nothing', { count: 2 }), 'ss-prepend-silent');
  const r = await olderScene(silent, 'silent', 'async');
  ok(r.arrived === 0, `RED (a copy whose prepend roads note nothing — the tip's 535bb2d72 form): the end counts ${r.arrived} — the leg above would go red`, r);
}
section('㉗ (r10219 (3)) a stop before the paused log is begun keeps its byte');
{
  const stopKeeps = async (mod, tag) => {
    const st = await mkStore(mod, path.join(ROOT, `s27-${tag}`), 0, { big: BIG });
    const r1 = await st.searchSlice(A, 'needle', { maxBytes: 1, sliceMs: 60e3 });
    const r2 = await st.searchSlice(A, 'needle', { maxBytes: 1 << 30, sliceMs: 60e3, from: r1.next, stop: () => true });
    return { n1: r1.next && r1.next.n, e1: r1.next && r1.next.e, n2: r2.next && r2.next.n, e2: r2.next && r2.next.e, stopped: r2.stopped };
  };
  const t = await stopKeeps(STORE, 'tree');
  ok(t.e1 > 0 && t.stopped && t.n2 === t.n1 && t.e2 === t.e1, `paused inside c-big at byte ${t.e1}, the next slice stopped before reading: its cursor keeps the byte (${t.e2})`, t);
  const KEEP = "    else if (idx < plan.length && plan[idx].endAt) next = { n: plan[idx].n, e: plan[idx].endAt, g: plan[idx].g, m: mark, r: rewritten, rl: rewrittenLast };   // r10219 (3): stopped before the paused log was begun — its byte kept\n";
  const r = await stopKeeps(MUT.load('src/channel-store.js', anchored(STORE_SRC, KEEP, '', 'the byte dropped at a stop'), 'ss-stop-drops'), 'drops');
  ok(r.e2 === 0, `RED (a copy that hands on the log as read): the byte became ${r.e2} — the rest of c-big would be skipped — the leg above would go red`, r);
}
section('㉘ (r10219 (2)) a paused log\'s generation is read through the walk\'s own OPEN handle, never a second open of its path');
{
  const pin = (src) => src.includes('pausedGen = await genAt(handle, paused)') && src.includes('(await genAt(handle, endAt)) !== g') && !/genAt\(logPath0/.test(src) && /async function genAt\(h, e\)/.test(src) && /stat0 = await handle\.stat\(\)/.test(src);
  ok(pin(STORE_SRC), 'at the pause (before the handle closes) and at the resume (after it opens, its size the open file\'s own) the generation is read through the walk\'s handle — a rewrite between two opens never passes');
  ok(!pin(STORE_SRC.replace('pausedGen = await genAt(handle, paused)', 'pausedGen = await genAt(logPath0, paused)')), 'RED (the tip\'s 535bb2d72 form, a second open of the path at the pause): the pin above would go red');
}
section('㉙ (r10219 (4)) the person\'s words for a cursor from before a restart say the restart, as the agent\'s do');
{
  const restartScene = async (mod, tag) => {
    const e1 = laneEngine(mod, `${tag}-a`), e2 = laneEngine(mod, `${tag}-b`);   // two hub processes: each seals with its own key
    try {
      await seedLog(e1);
      const first = await e1.search(A, 'rare', { slice: true, who: 'w-rs', press: 1 });
      const after = await e2.search(A, 'rare', { slice: true, who: 'w-rs', press: 1, from: first.next });
      const agent = await e2.searchFor({ kind: 'user' }, 'rare', { adapterId: A, from: first.next });
      return { next: !!first.next, person: String(after.error || ''), code: after.code, agent: String(agent.error || '') };
    } finally { e1.stop(); e2.stop(); }
  };
  const t = await restartScene(ENG, 'rs');
  ok(t.next && t.code === 'bad-request' && /or the hub restarted since/.test(t.person) && /or the hub restarted since/.test(t.agent), `a cursor of another hub process (a restart): the person is told «${t.person}», as the agent is`, t);
  const r = await restartScene(engCopy(anchored(ENGINE_SRC, "error: 'that search cursor is not one this hub handed on (or the hub restarted since) — search again' })", "error: 'that search cursor is not one this hub handed on — search again' })", 'the person\'s words without the restart'), 'rs-old'), 'rs-old');
  ok(!/restarted/.test(r.person), 'RED (the tip\'s words): the person is not told of the restart — the leg above would go red', r);
}
section('㉚ (r10219 (5)) an agent\'s sealed cursor is BOUND to its asker: another\'s is refused by name');
{
  const AG1 = { kind: 'agent', id: 'agent-one', name: 'One', groups: [] }, AG2 = { kind: 'agent', id: 'agent-two', name: 'Two', groups: [] };
  const bindScene = async (mod, tag) => {
    const e = laneEngine(mod, tag);
    try {
      await seedLog(e);
      await e.setAccess(A, { kind: 'conversation', convId: 'c-lane' }, [{ principal: { kind: 'agent', id: AG1.id, name: AG1.name } }, { principal: { kind: 'agent', id: AG2.id, name: AG2.name } }]);
      const a1 = await e.searchFor(AG1, 'rare', { adapterId: A });
      const b = await e.searchFor(AG2, 'rare', { adapterId: A, from: a1.next });
      const a2 = await e.searchFor(AG1, 'rare', { adapterId: A, from: a1.next });
      return { next: !!a1.next, other: b.ok ? 'ok' : b.code, words: String(b.error || ''), own: a2.ok };
    } finally { e.stop(); }
  };
  const t = await bindScene(ENG, 'bind');
  ok(t.next && t.other === 'bad-request' && /handed to another asker/.test(t.words) && t.own, `agent One's cursor in agent Two's ask is refused by name («${t.words}»); One goes on with it`, t);
  const r = await bindScene(engCopy(anchored(ENGINE_SRC, "    if (SLN && c && c.asker !== asker) return { ok: false, code: 'bad-request', error: 'that search cursor was handed to another asker — search again without --from' };\n", '', 'the cursor bound to nobody'), 'bind-none'), 'bind-none');
  ok(r.other === 'ok', 'RED (a copy whose cursor is bound to nobody): agent Two went on with One\'s cursor (and its carried count) — the leg above would go red', r);
}
section('㉛ the journal\'s floor at its exact bound, and its day bound on the store\'s own clock (the round\'s shoulds)');
{
  const edgeScene = async (mod, tag, extra, hours = 0) => {
    let clk = 1_800_000_000_000;
    const st = mod.createChannelStore({ dir: path.join(ROOT, `s31-${tag}`), log: { log() {}, warn() {} }, arrivalsMax: 5, now: () => clk });
    for (const c of ['c-0', 'c-1']) { await st.appendRecords(A, c, [rec1(A, c, `${c}-m`, T0, `needle ${'p'.repeat(900)}`)]); await st.index.update(() => { st.index.entry(A, c).lastAt = T0; }); }
    const r1 = await st.searchSlice(A, 'needle', { maxBytes: 1, sliceMs: 60e3 });
    for (let k = 0; k < 5 + extra; k++) await st.appendRecords(A, `x-${k}`, [rec1(A, `x-${k}`, `x-${k}`, T0, 'other')]);
    clk += hours * 3600e3;
    const r2 = await st.searchSlice(A, 'needle', { maxBytes: 1 << 30, sliceMs: 60e3, from: r1.next });
    return { arrived: r2.arrived, state: st.arrivalsState() };
  };
  const at = await edgeScene(STORE, 'at', 0), over = await edgeScene(STORE, 'over', 1), day = await edgeScene(STORE, 'day', 0, 25);
  ok(at.arrived === 5 && over.arrived === null && day.arrived === null, `exactly the bound (5) after the mark: counted (${at.arrived}); one more: not known (${over.arrived}); a day later (the store's clock): not known (${day.arrived})`, { at, over, day });
  const le = await edgeScene(storeCopy('    if (!mark || mark.e !== arrivalEpoch || mark.q < arrivalFloor) return null;', '    if (!mark || mark.e !== arrivalEpoch || mark.q <= arrivalFloor) return null;', 'the floor judged one too soon', 'floor-le'), 'le', 0);
  ok(le.arrived === null, `RED (a copy judging the floor with <=): exactly the bound says «not known» (${le.arrived}) — the leg above would go red`, le);
  const ageless = await edgeScene(storeCopy('      if (arrivals.size <= arrivalsBound && v.t >= old) break;', '      if (arrivals.size <= arrivalsBound) break;', 'no day bound', 'ageless'), 'ageless', 0, 25);
  ok(ageless.arrived === 5, `RED (a copy with no day bound): a day later it still counts ${ageless.arrived} — the leg above would go red`, ageless);
}
section('㉜ the account a cursor walks, no longer readable by its agent, is refused by name (never «nothing is shared»)');
{
  const AGL = { kind: 'agent', id: 'agent-lost', name: 'Lost', groups: [] };
  const lostScene = async (mod, tag) => {
    const e = engOver(mod, tag, [A], { [A]: { agentDirectory: { groups: false, singles: false } } });
    try {
      await seedLog(e);
      await e.setAccess(A, { kind: 'conversation', convId: 'c-lane' }, [{ principal: { kind: 'agent', id: AGL.id, name: AGL.name } }]);
      const a1 = await e.searchFor(AGL, 'rare', { adapterId: A });
      await e.setAccess(A, { kind: 'conversation', convId: 'c-lane' }, []);   // unshared mid-scan: the account is no longer one it can read
      const a2 = await e.searchFor(AGL, 'rare', { adapterId: A, from: a1.next });
      return { next: !!a1.next, code: a2.ok ? `ok:${a2.saidKind}` : a2.code, words: String(a2.error || '') };
    } finally { e.stop(); }
  };
  const t = await lostScene(ENG, 'lost');
  ok(t.next && t.code === 'bad-request' && /no longer one you can read/.test(t.words), `its cursor's account unshared mid-scan: «${t.words}»`, t);
  const r = await lostScene(engCopy(anchored(ENGINE_SRC, "{ if (sliced && c && rec.id === c.acct) return LOST; continue; }\n      // kept (checked again", "continue;\n      // kept (checked again", 'the lost account passed over'), 'lost-silent'), 'lost-silent');
  ok(r.code !== 'bad-request', `RED (a copy that passes the lost account over): «${r.code}» — the leg above would go red`, r);
}
section('㉝ the slice\'s clock is never spent by the reach walk before the lane is taken (the spent check waits for it)');
{
  const ZERO = anchored(ENGINE_SRC, 'SLICE_MS = 2000,', 'SLICE_MS = 0,', 'a slice of no time (the leg\'s clock: any wait spends it)');
  const clockScene2 = async (src, tag) => {
    const e = laneEngine(engCopy(src, tag), tag);
    try {
      await seedLog(e);
      let from = null, hits = 0, asks = 0;
      for (let i = 0; i < 3; i++) { const r = await e.searchFor({ kind: 'user' }, 'rare', { adapterId: A, from }); asks++; hits += (r.results || []).length; if (!r.ok || !r.next) break; from = r.next; }
      return { asks, hits };
    } finally { e.stop(); }
  };
  const t = await clockScene2(ZERO, 'zero');
  ok(t.hits > 0, `a slice with no time to spare: the ask takes the lane first, then reads (${t.hits} hits in ${t.asks} asks)`, t);
  const r = await clockScene2(anchored(ZERO, '      if (sliced && !curHere && release && (budget.bytes <= 0 || Date.now() >= budget.until))', '      if (sliced && !curHere && (budget.bytes <= 0 || Date.now() >= budget.until))', 'the spent check before the lane'), 'zero-early');
  ok(r.hits === 0, `RED (a copy whose spent check runs before the lane — the R3/R7 loop): ${r.hits} hits in ${r.asks} asks, the same cursor each time — the leg above would go red`, r);
}
section('㉞ the CLI says the walk\'s order, the end\'s words, and never «either» while more remains');
{
  const CLI = fs.readFileSync(path.join(REPO, 'data/bin/vibespace-channels'), 'utf8');
  ok(CLI.includes("if (r.next && TX && TX.SEARCH_ORDER_TEXT) console.log(`(${TX.SEARCH_ORDER_TEXT})`);") && CLI.includes('for (const l of TX.searchEndWords(r)) console.log(`(${l})`);') && CLI.includes("if (r.next) qs.delete('saved'); else qs.set('saved', String(rows.length));") && CLI.includes('r.next ? null : rows.length);'),
    'the search verb prints TX.SEARCH_ORDER_TEXT while a next is handed and TX.searchEndWords at the end; while more remains it sends no saved count (the vendor\'s words then never say «either»)');
}
section('㉟ an agent\'s scan over two accounts: the end counts both (the count carried in the sealed cursor)');
{
  const AGC = { kind: 'agent', id: 'agent-carry', name: 'Carry', groups: [] };
  const carryScene = async (mod, tag) => {
    const e = engOver(mod, tag, [A, 'acct-c']);
    try {
      for (const [acc, c] of [[A, 'c-a1'], ['acct-c', 'c-c1']]) {
        const recs = madeOnce(`carry-${acc}-${c}`, BIG, (k) => rec1(acc, c, `${c}-${k}`, T0 + k * 1000, `${k % 300 === 0 ? 'rare' : 'common'} ${c} ${k} ${'q'.repeat(1000)}`));
        await e.store.appendRecords(acc, c, recs);
        await e.store.index.update(() => { e.store.index.entry(acc, c).lastAt = T0 + BIG * 1000; });
        await e.setAccess(acc, { kind: 'conversation', convId: c }, [{ principal: { kind: 'agent', id: AGC.id, name: AGC.name } }]);
      }
      let from = null, end = null, n = 0;
      for (let i = 0; i < 20; i++) {
        const r = await e.searchFor(AGC, 'rare', { from });
        n++;
        for (const [acc, c] of [[A, 'c-a1'], ['acct-c', 'c-c1']]) await e.store.appendRecords(acc, c, [rec1(acc, c, `${c}-new-${i}`, Date.now(), 'common new')]);   // every ask: both conversations get a message
        if (!r.ok || !r.next) { end = r; break; }
        from = r.next;
      }
      return { asks: n, ok: !!end && end.ok, newDuring: end && end.newDuring };
    } finally { e.stop(); }
  };
  const t = await carryScene(ENG, 'carry');
  ok(t.ok && t.asks >= 3 && t.newDuring === 2, `two accounts, a conversation of each got messages while the agent's scan ran: the end counts ${t.newDuring} (the first account's count carried in the cursor to the second's end)`, t);
  const r = await carryScene(engCopy(anchored(ENGINE_SRC, 'nextOut = SLN.nextOf(null, rec.id, carry, asker); break; }', 'nextOut = SLN.nextOf(null, rec.id, null, asker); break; }', 'the carry dropped between accounts'), 'carry-dropped'), 'carry-dropped');
  ok(r.newDuring === 1, `RED (a copy dropping the carry when the slice moves to the next account): the end counts ${r.newDuring} — the leg above would go red`, r);
}
section('⑥b a retry joins the slice in flight (the join\'s red)');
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
{ const now = performance.now(); console.log(`  · ${SECT_NAME} took ${Math.round(now - SECT_AT)} ms`); }
report();
