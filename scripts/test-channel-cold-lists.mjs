#!/usr/bin/env node
// test-channel-cold-lists — B-f37d C4a (lane hub-loop-stalls, 主开发 r8567 / r8585): THE LIST REACHES OLDER MAIL. FAST, in-process: the
// real channels engine over its poll fake (VIBESPACE_CHANNELS_FAKE), the REAL router (src/routes/channels.js) on a loopback port, the
// real cold store (C1b) started by the suite (C2 starts it in the product). Made-up threads only; the archive is LANDED by the store's
// own land() and the hot rows are born by the index's own entry() — the record's check (rec.archive) and identity set by hand,
// standing in for the walk's record write (C2) and consent.
//   ① DARK: an engine with no store started and one with a store started and no record's archive answer every list form exactly as
//      the route answers with no second step (the release's road): rows, an account's card, conv=, keys=, a filter — no new key
//   ② THE MERGED WALK: pages walked end to end over hot and archived threads (ties across both, one thread promoted and shadowed)
//      equal the pages of the same threads ALL HOT — the same keys, order, cursors and totals; none twice, none missing; the hot count
//      an exact multiple of the page with every archived thread older (the page after it still comes); the true end answers null.
//      RED: the route with no second step — the walk ends at the hot rows
//   ③ THE STATES: an archive nobody asked for is KICKED by the list and said «pending»; a failed one said «failed» with its code;
//      the hot rows answered at once either way
//   ④ A STORED ID (conv=): an archived thread found (RED: no second step — the release's miss); under a pending archive the answer
//      is its code, never the miss (RED: the not-read branch cut — the miss)
//   ⑤ keys=: the release's rows and ONE honest field: an asked key that is older says so
//   ⑥ A PROMOTE BETWEEN THE TWO STEPS: the thread stands on the page ONCE, as its hot row. RED: the hot page taken before the read
//   ⑦ AN UNREAD ARCHIVE, THEN THE WHOLE PUSH (C5 unit C's follow, 主开发 r9765 law 4): before anybody asked, the account says «unread»,
//      its card is NOT whole (a cursor after its hot rows) and its count is drawn «2+»; the page its end asks reads exactly THAT
//      account (a second archived account stays «unread»). RED: today's client in a copy — the card whole at its hot rows, so its end
//      never asks and the archive is never read. Once read, ONE whole broadcast (after the shadow pass): the count hot + live cold in
//      ONE sum, unread and the badge stay hot, the card pages on. RED: a counts-only push — the card ends under the larger total
//   ⑦b (r9879) THE CARD's WORDS FOLLOW THE ACCOUNT's STATE OF NOW: a read the card's end asked that ended READY with the archive in the
//      head says nothing of being read; one that FAILED says the cannot-be-read words, its count «N+». RED today's client in a copy
//      («being read» for good). A failed card is not whole — its end asks again; the doors' clock placed: a second ask inside the retry
//      time reads nothing, the first past it reads once. REDS: a failed card whole (today's client); the doors with no retry time.
//      r10017: a failed archive that FAILS AGAIN while a whole digest said «pending» — the card keeps its end, the failure is pushed
//      (RED today's door: nothing pushed, «being read» for good); (R1) an older page's reply after the whole digest writes nothing
//      over it (RED today's page in a copy). r10096: a failed record under ANOTHER link, one list ask told «pending», the read fails —
//      ONE whole push (RED today's doors: none); either half alone pushes it — the list door's mark, «the record before» only the
//      same link's. ⑦c (R4) an own entry's key split in one place, the longest known account id.
//   ⑧ THE FIRST SCREEN's HEADS: an archived account's newest older threads KEPT (64 or 64 KB, a census row) and merged — the heads
//      equal the same threads all hot; a kept head promoted stands once, as its hot row. RED: the release's heads (none kept)
//   ⑨ THE AGENTS' LIST STAYS HOT and says the archive apart: no reach — byte for byte the list with no archive; a rule only — a
//      plain mark, no number; the account grain — the number of its live older threads; never an older row, never a cold boundary
//   ⑩ THE WORDS: the pill «older mail» (never «unknown»), its zh and ja rows; a page's archive kept by the client store for the
//      list's end row. RED: the release's freshness words — «unknown»
//   ⑪ THE CURE (主开发 r8627 MUST): a SHORT merged page never ends the list — a deep walk over an archive one of whose segments lost
//      its file reaches every readable thread, the segment marked torn as the build marks it (out of every count and page, the
//      manifest says so). RED: the guard that asked «a full page»
//   ⑫ keys= under an archive not read: the key's code; a FILTER with an archive in scope: the hot match at once and «searching»
//      (C4b, 主开发 r8892: the search over older mail is test-channel-cold-search's)
//   ⑬ THE TABLE THAT WALKS (主开发 r8638): small worlds, GENERATED and EXHAUSTIVE (no draw) — three accounts (a READY archive, none, a
//      PENDING archive), up to eight threads each, times that interleave and tie, pages of one to three, and ONE loss of each kind at
//      EACH position of the walk (a line unread by a failed read, a line torn, a thread promoted between the two steps, a hot row
//      removed between them, a thread whose time moved up): each world walked to its end through the route's own two steps and the
//      real store, judged against the same threads all hot less the lost one — every readable thread ONCE, in order, the walk ends,
//      no cursor twice, no total under what was shown. Every failing cell printed with its world. REDS: the merge with no cut; the
//      full-page guard of before
// Run: node scripts/test-channel-cold-lists.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-lists', REPO);
const ROOT = scratchDir('channel-cold-lists');
const express = require('express');
const CD = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
const ENG_REL = 'src/server/channels-engine.js', ROUTES_REL = 'src/routes/channels.js';
const ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const quiet = { log() {}, warn() {}, error() {}, info() {} };
const A = 'fake-poll', T0 = 1700000000000, DAY = 86400e3, OWN_ID = { email: 'userl@example.invalid' };
const stores = [], servers = [];

/** an engine over its own folder; `cold`: start the store; `archive`: threads landed in it and said so in the record */
async function world(tag, { cold = true, archive = [], hot = [], eng = null, broadcast = () => {}, now = () => T0 } = {}) {
  const ENG = eng || require(path.join(REPO, ENG_REL));
  const dataDir = path.join(ROOT, tag);
  const e = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast, now, log: quiet, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
  stores.push(e);
  const rec = () => e.adapterRecords().adapters.find((r) => r.id === A);
  await e.store.adapters.update(() => { const r = rec(); r.identity = { ...OWN_ID }; r.linkedAt = T0; });
  if (cold) e.store.cold.start();
  if (archive.length) {
    await e.store.cold.ready(A, { owner: CD.ownerOf(rec()), linkedAt: T0 });
    // every third landing waits for the reader's merges: past four landed segments the next landing is refused by name (OWED_MERGE_MAX), so a reader slower than this loop refused the fifth
    const merged = async () => { if (!(await e.store.cold.settled(A))) throw new Error(`NOT FORMED (${tag}): a merge of the archive had not ended after its wait`); };
    for (let i = 0, k = 0; i < archive.length; i += 7) { await e.store.cold.land(A, archive.slice(i, i + 7)); if (++k % 3 === 0) await merged(); }
    await merged();
    await e.store.adapters.update(() => { rec().archive = { next: Math.ceil(archive.length / 7), rows: archive.length }; });
  }
  if (hot.length) await e.store.index.update(() => { for (const h of hot) Object.assign(e.store.index.entry(A, h.id), { title: h.title, named: true, listedAt: T0 - 1, lastAt: h.lastAt }); });
  return { e, rec };
}
/** the REAL router on a loopback port over this engine (a view of it when given: the route's own road with no second step) */
async function serve(e) {
  const routes = require(path.join(REPO, ROUTES_REL));
  routes.setup({ getEngine: () => e });
  const app = express(); app.use(express.json()); app.use(routes.router);
  const s = await new Promise((z) => { const x = app.listen(0, '127.0.0.1', () => z(x)); }); servers.push(s);
  const base = `http://127.0.0.1:${s.address().port}`;
  // the router module is ONE (its setup names one engine): each ask names this server's engine again — asks are sequential
  return async (url) => { routes.setup({ getEngine: () => e }); const r = await fetch(base + url); const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch { j = null; } return { status: r.status, body: j, text }; };
}
/** the engine as the release's route met it: no second step (rowsCold absent) */
const releaseView = (e) => new Proxy(e, { get: (t, k) => (k === 'rowsCold' || k === 'rowsMerged' ? undefined : t[k]) });
/** a whole walk of one list: every page by its cursor until next is null → {keys, cursors, totals, pages} */
async function walk(call, qs, max = 40) {
  const keys = [], cursors = [], totals = [], older = [];
  let next = null;
  for (let p = 0; p < max; p++) {
    const u = new URLSearchParams(qs);
    if (next) { u.set('beforeAt', String(next.lastAt)); u.set('beforeKey', next.key); }
    const r = await call(`/api/channels/rows?${u}`);
    if (r.status !== 200) return { failed: r.status, body: r.body, keys, cursors, totals };
    for (const row of r.body.rows) { keys.push(row.key); if (row.older) older.push(row.key); }
    totals.push(r.body.total); cursors.push(r.body.next ? `${r.body.next.lastAt}|${r.body.next.key}` : null);
    next = r.body.next;
    if (!next) return { keys, cursors, totals, older, pages: p + 1 };
  }
  return { keys, cursors, totals, older, pages: max, unended: true };
}
const arch = (i, at = T0 - DAY - i * 1000) => ({ id: `arch_${i}`, title: `Made-up archived thread ${i}`, participants: 'userL, userW', lastAt: at });
const hotT = (j, at) => ({ id: `hot_${j}`, title: `Made-up hot thread ${j}`, lastAt: at });

try {
  console.log('① DARK: no store started, or a store started and no record\'s archive — every list form as the release\'s route answers it');
  {
    const HOT = [hotT(0, T0 - 5000), hotT(1, T0 - 6000), hotT(2, T0 - 7000)];
    const forms = ['/api/channels/rows', `/api/channels/rows?adapter=${A}&limit=2`, '/api/channels/rows?conv=hot_1', '/api/channels/rows?conv=nobody', `/api/channels/rows?key=${A}/hot_0&key=${A}/arch_1`, '/api/channels/rows?q=made-up'];
    const bad = [];
    for (const [tag, o] of [['dark-none', { cold: false }], ['dark-empty', { cold: true }]]) {
      const w = await world(tag, { ...o, hot: HOT });
      const now = await serve(w.e), rel = await serve(releaseView(w.e));
      for (const f of forms) { const a = await now(f), b = await rel(f); if (a.status !== b.status || a.text !== b.text || /"archive"|"olderKeys"|"older"/.test(a.text)) bad.push({ tag, f, a: a.text.slice(0, 120), b: b.text.slice(0, 120) }); }
      ok(w.e.rowsCold({}, w.e.rows({})) === null, `${tag}: the one synchronous question answers null — the release's road`);
      const d = w.e.digest({ scope: 'first' });
      ok(d.adapters.every((a) => !('archive' in a)) && d.counts.byAdapter[A] === 3, `${tag}: the first screen's accounts carry no «archive» key; the count is the hot count (${d.counts.byAdapter[A]})`);
    }
    ok(!bad.length, `${forms.length} list forms × 2 dark engines: byte for byte the release's route (no archive key, no olderKeys, no older row)`, bad.slice(0, 2));
  }

  console.log('② THE MERGED WALK equals the same threads all hot');
  {
    // 17 archived threads, 10 hot ones interleaved by time, one hot thread tied with an archived one, one archived thread promoted (hot, its copy shadowed)
    const ARCH = Array.from({ length: 17 }, (_, i) => arch(i));
    const HOT = [...Array.from({ length: 10 }, (_, j) => hotT(j, T0 - DAY - j * 1700 - 300)), hotT('tie', T0 - DAY - 5000)];
    const promoted = { id: 'arch_9', title: 'Made-up archived thread 9', lastAt: ARCH[9].lastAt };
    const wm = await world('walk-m', { archive: ARCH, hot: [...HOT, promoted] });
    await wm.e.coldDoors.coldReady(wm.rec());
    const allHot = [...HOT, ...ARCH.map((a) => ({ id: a.id, title: a.title, lastAt: a.lastAt }))];
    const wh = await world('walk-h', { cold: false, hot: allHot });
    const cm = await serve(wm.e);
    const ch = await serve(wh.e);
    const bad = [];
    for (const qs of [{ limit: '4' }, { adapter: A, limit: '5' }, { limit: '60' }]) {
      const m = await walk(cm, qs), h = await walk(ch, qs);
      const same = !m.failed && !m.unended && JSON.stringify(m.keys) === JSON.stringify(h.keys) && JSON.stringify(m.cursors) === JSON.stringify(h.cursors) && JSON.stringify(m.totals) === JSON.stringify(h.totals) && new Set(m.keys).size === m.keys.length && m.keys.length === 28;
      if (!same) bad.push({ qs, m: { n: m.keys.length, pages: m.pages, failed: m.failed, totals: m.totals.slice(0, 3) }, h: { n: h.keys.length, pages: h.pages, totals: h.totals.slice(0, 3) } });
    }
    const m4 = await walk(cm, { limit: '4' });
    ok(!bad.length && m4.older.length === 16 && !m4.older.includes(`${A}/arch_9`), `three walks (pages of 4, an account's card by 5, one page of 60): keys, order, cursors and totals equal the all-hot walk — 28 threads, none twice; 16 drawn as older mail, the promoted one hot`, bad);
    // the hot count an EXACT multiple of the page, every archived thread older: the page after the hot rows still comes
    const HOT8 = Array.from({ length: 8 }, (_, j) => hotT(j, T0 - j * 1000));
    const we = await world('walk-edge', { archive: ARCH, hot: HOT8 });
    await we.e.coldDoors.coldReady(we.rec());
    const ce = await serve(we.e), edge = await walk(ce, { limit: '4' });
    const re = await walk(await serve(releaseView(we.e)), { limit: '4' });
    ok(!edge.failed && edge.keys.length === 25 && edge.cursors[1] !== null && edge.cursors[edge.cursors.length - 1] === null && edge.totals.every((t) => t === 25),
      `8 hot rows (two full pages) and every archived thread older: page 2 is all hot and still answers a cursor (merged from memory), the walk reaches all 25, the true end answers null; totals ${[...new Set(edge.totals)].join()}`);
    ok(re.keys.length === 8 && re.cursors[1] === null, `RED (the route with no second step): the walk ends at the hot rows (${re.keys.length} of 25), under no cursor`);
  }

  console.log('③ THE STATES: the list kicks an archive nobody read and says «pending»; a failed one says «failed» — the hot rows at once');
  {
    const ARCH = Array.from({ length: 5 }, (_, i) => arch(i));
    const wp = await world('state-p', { archive: ARCH, hot: [hotT(0, T0 - 1000)] });
    const cold = wp.e.store.cold, real = cold.ready;
    cold.ready = async (...x) => { await new Promise(() => {}); return real(...x); };   // a read that never ends
    await cold.forgetMemory(A);
    const before = wp.e.coldDoors.coldState(wp.rec()).state;
    const cp = await serve(wp.e);
    const r = await cp(`/api/channels/rows?adapter=${A}`);
    const after = wp.e.coldDoors.coldState(wp.rec()).state;
    ok(before === 'unread' && after === 'pending' && r.status === 200 && r.body.rows.length === 1 && r.body.total === 1 && r.body.archive && r.body.archive.accounts[0].state === 'pending',
      `nobody asked: «${before}»; the list answers its hot row at once (total ${r.body.total}) and says ${JSON.stringify(r.body.archive)}; the read kicked: «${after}»`);
    const wf = await world('state-f', { archive: ARCH, hot: [hotT(0, T0 - 1000)] });
    wf.e.store.cold.ready = async () => { throw Object.assign(new Error('a read refused'), { code: 'archive-unreadable' }); };
    await wf.e.store.cold.forgetMemory(A);
    await wf.e.coldDoors.coldReady(wf.rec());
    const rf = await (await serve(wf.e))(`/api/channels/rows?adapter=${A}`);
    ok(rf.status === 200 && rf.body.rows.length === 1 && rf.body.archive.accounts[0].state === 'failed' && rf.body.archive.accounts[0].code === 'archive-unreadable',
      `a failed archive: the hot row at once and ${JSON.stringify(rf.body.archive)} — never «being read» once failed`);
  }

  console.log('④ A STORED ID (conv=): an archived thread found; under a pending archive its code, never the miss');
  {
    const ARCH = Array.from({ length: 5 }, (_, i) => arch(i));
    const w = await world('conv', { archive: ARCH });
    await w.e.coldDoors.coldReady(w.rec());
    const r = await (await serve(w.e))('/api/channels/rows?conv=arch_3');
    const rr = await (await serve(releaseView(w.e)))('/api/channels/rows?conv=arch_3');
    ok(r.status === 200 && r.body.rows.length === 1 && r.body.rows[0].key === `${A}/arch_3` && r.body.rows[0].older === true && r.body.rows[0].title === 'Made-up archived thread 3' && !w.e.store.index.has(`${A}/arch_3`),
      `a chat card's stored id finds the archived thread «${r.body.rows[0] && r.body.rows[0].title}» (older, nothing born by the list)`);
    ok(rr.status === 200 && rr.body.rows.length === 0, 'RED (the route with no second step): the release\'s miss — no row for a thread on disk');
    const wp = await world('conv-p', { archive: ARCH });
    wp.e.store.cold.ready = async () => { await new Promise(() => {}); };
    await wp.e.store.cold.forgetMemory(A);
    const p = await (await serve(wp.e))('/api/channels/rows?conv=arch_3');
    ok(p.status === 503 && p.body.code === 'archive-not-ready' && /still being read/.test(p.body.error), `under a pending archive: ${p.status} «${p.body.code}» — ${p.body.error}`);
    const CUT = anchored(ENG_SRC, "    if (!live.length) return notRead.length ? { answer: { ...ChannelsColdDoors.refusal(coldCodeOf(notRead[0])), archive: { accounts: notRead } } } : null;\n", '    if (!live.length) return null;\n', 'the not-read branch');
    const wr = await world('conv-p-red', { archive: ARCH, eng: MC.load(ENG_REL, CUT, 'no-not-read') });
    wr.e.store.cold.ready = async () => { await new Promise(() => {}); };
    await wr.e.store.cold.forgetMemory(A);
    const pr = await (await serve(wr.e))('/api/channels/rows?conv=arch_3');
    ok(pr.status === 200 && pr.body.rows.length === 0, 'RED (the not-read branch cut, in a copy): an empty answer — the card would say «not in Channels any more» for a thread on disk');
  }

  console.log('⑤ keys=: the release\'s rows and ONE honest field');
  {
    const w = await world('keys', { archive: Array.from({ length: 5 }, (_, i) => arch(i)), hot: [hotT(0, T0 - 1000)] });
    await w.e.coldDoors.coldReady(w.rec());
    const r = await (await serve(w.e))(`/api/channels/rows?key=${A}/hot_0&key=${A}/arch_2&key=${A}/nobody`);
    ok(r.status === 200 && r.body.rows.length === 1 && r.body.rows[0].key === `${A}/hot_0` && JSON.stringify(r.body.olderKeys) === JSON.stringify({ [`${A}/arch_2`]: 'older' }),
      `the hot row as the release answers it, and olderKeys ${JSON.stringify(r.body.olderKeys)} (a key in neither place stays absent)`);
  }

  console.log('⑥ A PROMOTE BETWEEN THE TWO STEPS: the thread on the page ONCE, as its hot row');
  {
    const ARCH = Array.from({ length: 6 }, (_, i) => arch(i));
    const leg = async (tag, eng) => {
      const w = await world(tag, { archive: ARCH, hot: [hotT(0, T0 - 1000)], eng });
      await w.e.coldDoors.coldReady(w.rec());
      const cold = w.e.store.cold, real = cold.linesAt;
      let open = null, entered = null; const held = new Promise((z) => { open = z; }), inRead = new Promise((z) => { entered = z; });
      cold.linesAt = async (...x) => { entered(); const r = await real(...x); await held; return r; };   // the page's read held open
      const call = await serve(w.e);
      const page = call(`/api/channels/rows?adapter=${A}&limit=10`);
      await inRead;   // the route is between its two steps
      const pr = await w.e.coldDoors.promote(w.rec(), 'arch_2');   // a card's link, between the two steps
      open();
      const r = await page;
      const rows = r.body.rows.filter((x) => x.key === `${A}/arch_2`);
      return { pr: pr && pr.ok, n: rows.length, older: rows.length ? !!rows[0].older : null, total: r.body.total };
    };
    const g = await leg('promote');
    const STALE = anchored(ENG_SRC, '    const hot2 = rows(plan.args);', '    const hot2 = plan.hot;', 'the hot page again');
    const r = await leg('promote-red', MC.load(ENG_REL, STALE, 'stale-hot'));
    ok(g.pr && g.n === 1 && g.older === false && g.total === 7, `promoted during the read: on the page once, as its hot row (older ${g.older}; total ${g.total})`);
    ok(r.pr && r.n === 0, 'RED (the hot page taken before the read, in a copy): the thread is on neither half — missing from the page');
  }
  console.log('⑦ AN UNREAD ARCHIVE (r9765 law 4): a card that is not whole, its end reads exactly that account — then ONE whole broadcast');
  {
    const R = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-rows.js')).href);
    const sent = [];
    const w = await world('push', { archive: Array.from({ length: 50 }, (_, i) => arch(i)), hot: [hotT(0, T0 - 1000), hotT(1, T0 - 2000)], broadcast: (m) => sent.push(m) });   // more than a head of 30: the card pages
    const cold = w.e.store.cold, real = cold.ready;
    // a SECOND archived account, nobody's page: the end of A's card may read A only (r9765 law 2: «that ONE account's read»)
    const B = 'fake-push', recB = () => w.e.adapterRecords().adapters.find((r) => r.id === B);
    await w.e.store.adapters.update(() => { const r = recB(); r.identity = { email: 'userw@example.invalid' }; r.linkedAt = T0; });
    await cold.ready(B, { owner: CD.ownerOf(recB()), linkedAt: T0 });
    await cold.land(B, Array.from({ length: 9 }, (_, i) => ({ id: `b_${i}`, title: `Made-up archived thread b${i}`, participants: 'userL, userW', lastAt: T0 - DAY - i * 1000 })));
    await cold.settled(B);
    await w.e.store.adapters.update(() => { recB().archive = { next: 2, rows: 9 }; });
    let release = null; const gate = new Promise((z) => { release = z; });
    const asked = [];
    cold.ready = async (id, ...x) => { asked.push(id); await gate; return real(id, ...x); };
    await cold.forgetMemory(A); await cold.forgetMemory(B);
    const d0 = w.e.digest({ scope: 'first' });   // the first screen while nobody had asked: C5 unit C (主开发 r9321) — it reads the state and kicks NOTHING
    const kickedByScreen = cold.stats ? w.e.coldDoors.coldState(w.rec()).state : null;   // still «unread»: the first screen built no archive
    const a0 = d0.adapters.find((a) => a.id === A);
    const store0 = R.createRowStore(); R.applyFirst(store0, d0);
    const l0 = store0.lists.get(R.accountList(A));
    const s0 = { next: l0.next, total: l0.total, n: l0.keys.size };   // the card AS IT WAS (the list is one object: the push below changes it in place)
    const b0 = d0.adapters.find((a) => a.id === B);
    // its end asks as the panel's end does (pull → readList → pageQueryOf), through the real router
    const call = await serve(w.e);
    const qA = R.pageQueryOf(store0, R.accountList(A));
    const pg = await call(`/api/channels/rows?${new URLSearchParams(qA)}`);
    const after = { A: w.e.coldDoors.coldState(w.rec()).state, B: w.e.coldDoors.coldState(recB()).state };
    const pgA = pg.body && pg.body.archive ? (pg.body.archive.accounts || []).find((x) => x.id === A) : null;
    if (pg.body) R.applyPage(store0, R.accountList(A), pg.body);   // the panel lands the page its end asked
    const d0p = w.e.digest({ scope: 'first' });   // the first screen again while A is read: its card whole at its hot rows, «being read»
    // RED: today's client (the card whole at its hot rows) in a copy — its end is no sentinel, nothing asks, the archive is never read
    const RSRC = fs.readFileSync(path.join(REPO, 'src/lib/channel-rows.js'), 'utf8');
    const WHOLE = anchored(anchored(RSRC, "      if (!l.next && ad && ad.archive && (ad.archive.state === 'unread' || ad.archive.state === 'failed' || ad.archive.state === 'pending')) l.next = last ? pageCursor(last) : { lastAt: Number.MAX_SAFE_INTEGER, key: '' };\n", '', 'the unread card'),
      "export const archiveNotReady = (archive) => !!(archive && archive.state && archive.state !== 'ready');\n", 'export const archiveNotReady = () => false;\n', 'the whole count');
    const RR = await import(pathToFileURL(MC.write('src/lib/channel-rows.js', WHOLE, 'whole-card')).href);
    const storeR = RR.createRowStore(); RR.applyFirst(storeR, d0);
    const lR = storeR.lists.get(RR.accountList(A));
    sent.length = 0;
    cold.ready = real; release();
    await w.e.coldDoors.coldReady(w.rec());
    for (let k = 0; k < 4; k++) await new Promise((z) => setImmediate(z));
    const whole = sent.filter((m) => m && m.type === 'channels-updated' && m.partial === false);
    const d1 = whole.length ? whole[0].digest : null, a1 = d1 ? d1.adapters.find((a) => a.id === A) : null;
    R.applyBroadcast(store0, d1);
    const l1 = store0.lists.get(R.accountList(A));
    ok(JSON.stringify(a0.archive) === JSON.stringify({ state: 'unread' }) && kickedByScreen === 'unread' && d0.counts.byAdapter[A] === 2 && R.cardCount(d0.counts.byAdapter[A], a0.archive) === '2+'
      && !!s0.next && s0.next.key === `${A}/hot_1` && s0.total === 2 && s0.n === 2,
      `before any page asks (the first screen kicks nothing): the account says ${JSON.stringify(a0.archive)} (its state ${kickedByScreen}), its count drawn «${R.cardCount(d0.counts.byAdapter[A], a0.archive)}» — never as the whole; its card NOT whole at its ${s0.n} hot rows (its end a cursor ${JSON.stringify(s0.next)})`);
    ok(pg.status === 200 && after.A === 'pending' && after.B === 'unread' && pgA && pgA.state === 'pending' && JSON.stringify(b0.archive) === JSON.stringify({ state: 'unread' }),
      `the card's end asks its page (${new URLSearchParams(qA)}): it reads exactly that account — A «${after.A}» (the page says ${JSON.stringify(pgA)}), the other archived account still «${after.B}»`);
    ok(lR && lR.next === null && lR.keys.size === 2 && RR.cardCount(2, a0.archive) === '2',
      `RED (today's client, in a copy): the card is whole at its ${lR && lR.keys.size} hot rows (cursor ${JSON.stringify(lR && lR.next)}) — its end is no sentinel, nothing asks, the older mail is never read; its count drawn «${RR.cardCount(2, a0.archive)}», as if whole`);
    ok(JSON.stringify(asked) === JSON.stringify([A]), `over the whole leg the store was asked ${asked.length} read(s): ${JSON.stringify(asked)} — the page's own account, once (the kick and the later wait share it)`);
    ok(whole.length === 1 && JSON.stringify(a1.archive) === JSON.stringify({ state: 'ready', archived: 50 }) && d1.counts.byAdapter[A] === 52 && d1.counts.all === 52 && d1.unreadTotal === d0.unreadTotal && d1.needsMe === d0.needsMe && l1.total === 52 && !!l1.next,
      `once read: ONE whole broadcast (${whole.length}); the account says ${JSON.stringify(a1 && a1.archive)}, its count ${d1 && d1.counts.byAdapter[A]} in ONE sum (unread ${d1 && d1.unreadTotal} and the badge unmoved); the card re-armed by its total — it pages on`);
    // RED: a counts-only push (a partial broadcast carrying the new counts) leaves the card at its hot end under the larger total
    // the card whole at its hot rows before the read ended — r10017: a card told pending keeps its end, so the whole card is one whose
    // digest named no archive state (the release's card); the counts-only push alone never re-arms it
    const d0w = { ...d0p, adapters: d0p.adapters.map((a) => (a.id === A ? Object.fromEntries(Object.entries(a).filter(([k]) => k !== 'archive')) : a)) };
    const store1 = R.createRowStore(); R.applyFirst(store1, d0w);
    R.applyBroadcast(store1, w.e.digest({ keys: [] }));
    const l2 = store1.lists.get(R.accountList(A));
    ok(l2.total === 52 && l2.next === null, `RED (a counts-only push): the card's total says ${l2.total} over its 2 hot rows and no cursor — it never pages on until a reconnect`);
  }
  console.log('⑦b THE CARD\'s WORDS FOLLOW THE ACCOUNT\'s STATE OF NOW (r9879 M, (1), (2)): a read that ended or failed after its page; a failed card asks again, read no sooner than the retry time');
  {
    const R = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-rows.js')).href);
    const RSRC = fs.readFileSync(path.join(REPO, 'src/lib/channel-rows.js'), 'utf8');
    // the client as the follow's tip had it, in copies: a page's state kept over a whole digest (M); a failed card whole ((2))
    const KEPT = anchored(RSRC, "    if (ad && ad.archive) { l.coldCode = null; if (l.archive) l.archive = paged && Number(l.archive.unread) > 0 ? { unread: Number(l.archive.unread) } : null; }\n", '', "today's client: a page's state kept");
    const RK = await import(pathToFileURL(MC.write('src/lib/channel-rows.js', KEPT, 'page-state-kept')).href);
    const RW = await import(pathToFileURL(MC.write('src/lib/channel-rows.js', anchored(RSRC, "(ad.archive.state === 'unread' || ad.archive.state === 'failed' || ad.archive.state === 'pending')", "(ad.archive.state === 'unread' || ad.archive.state === 'pending')", "today's client: a failed card whole"), 'failed-whole')).href);
    const RP = await import(pathToFileURL(MC.write('src/lib/channel-rows.js', anchored(RSRC, '    l.next = page.next || (keepHere ? l.next : null);\n', '    l.next = page.next || null;\n', "today's page: a failed answer ends the card"), 'failed-page-ends')).href);
    const RG = await import(pathToFileURL(MC.write('src/lib/channel-rows.js', anchored(RSRC, '  if (!(Number.isFinite(gen) && gen < (store.wholeGen || 0))) {\n', '  if (true) {\n', "today's page: the generation not read"), 'page-gen-unread')).href);
    const RC = await import(pathToFileURL(MC.write('src/lib/channel-rows.js', anchored(RSRC, "export const archiveNotReady = (archive) => !!(archive && archive.state && archive.state !== 'ready');", "export const archiveNotReady = (archive) => !!(archive && archive.state === 'unread');", "today's count: a plus for unread only"), 'plus-unread-only')).href);
    const acctOf = (d) => { const a = d.adapters.find((x) => x.id === A); return a && a.archive && a.archive.state !== 'ready' ? a.archive : null; };
    const noteOf = (Rm, st, d) => Rm.archiveNoteState(st.lists.get(Rm.accountList(A)), acctOf(d));
    // the card's end asks as the panel's end does: a page refused by the older mail's own code keeps the cursor and says so (coldCode)
    const askAs = async (call, Rm, st) => {
      const name = Rm.accountList(A), pg = await call(`/api/channels/rows?${new URLSearchParams(Rm.pageQueryOf(st, name))}`);
      if (pg.status !== 200) { if (pg.body && /^(archive-|cold-)/.test(String(pg.body.code || ''))) st.lists.get(name).coldCode = String(pg.body.code); } else Rm.applyPage(st, name, pg.body);
      return pg;
    };
    const settledFrom = async (w, from) => { for (let k = 0; k < 200 && w.e.coldDoors.coldState(w.rec()).state === from; k++) await new Promise((z) => setImmediate(z)); return w.e.coldDoors.coldState(w.rec()).state; };
    { // M (ii): a READY read whose whole archive fits the card's head — nothing of being read after it
      const w = await world('fits', { archive: Array.from({ length: 5 }, (_, i) => arch(i)), hot: [hotT(0, T0 - 1000), hotT(1, T0 - 2000)] });
      const cold = w.e.store.cold, real = cold.ready;
      let release = null; const gate = new Promise((z) => { release = z; });
      cold.ready = async (...x) => { await gate; return real(...x); };
      await cold.forgetMemory(A);
      const call = await serve(w.e), d0 = w.e.digest({ scope: 'first' });
      const sG = R.createRowStore(), sK = RK.createRowStore(); R.applyFirst(sG, d0); RK.applyFirst(sK, d0);
      await askAs(call, R, sG); await askAs(call, RK, sK);   // the card's end asked: the read is pending
      const during = noteOf(R, sG, w.e.digest({ scope: 'first' }));
      cold.ready = real; release(); await w.e.coldDoors.coldReady(w.rec());
      const d1 = w.e.digest({ scope: 'first' }), a1 = d1.adapters.find((x) => x.id === A);
      R.applyFirst(sG, d1); RK.applyFirst(sK, d1);
      const lG = sG.lists.get(R.accountList(A));
      ok(during === 'reading' && JSON.stringify(a1.archive) === JSON.stringify({ state: 'ready', archived: 5 }) && lG.keys.size === 7 && !lG.next && noteOf(R, sG, d1) === null && R.cardCount(d1.counts.byAdapter[A], a1.archive) === '7',
        `a read the card's end asked, ended READY with the whole archive in the card's head: while read «${during}»; then the card holds its ${lG.keys.size} rows whole, says ${JSON.stringify(noteOf(R, sG, d1))} of the older mail, its count «${R.cardCount(d1.counts.byAdapter[A], a1.archive)}»`);
      ok(noteOf(RK, sK, d1) === 'reading', `RED (today's client, in a copy — a whole digest leaves the page's state): the card still says «${noteOf(RK, sK, d1)}» after the read ended — for good, no page comes`);
    }
    { // M (i), (1), (2): a read that FAILED after its page; the failed card asks again — the doors read again no sooner than their retry time
      const leg = async (tag, eng) => {
        let clock = T0, reads = 0, fail = null;
        const failed = new Promise((z) => { fail = z; });
        const w = await world(tag, { archive: Array.from({ length: 5 }, (_, i) => arch(i)), hot: [hotT(0, T0 - 1000)], now: () => clock, eng });
        const cold = w.e.store.cold;
        cold.ready = async () => { reads++; await failed; throw Object.assign(new Error('a made-up read fault'), { code: 'archive-unreadable' }); };
        await cold.forgetMemory(A);
        const call = await serve(w.e), d0 = w.e.digest({ scope: 'first' });
        const sG = R.createRowStore(), sK = RK.createRowStore(), sW = RW.createRowStore();
        for (const [Rm, st] of [[R, sG], [RK, sK], [RW, sW]]) Rm.applyFirst(st, d0);
        await askAs(call, R, sG); await askAs(call, RK, sK); await askAs(call, RW, sW);   // the end asked: one read kicked, pending
        const pendingAt = noteOf(R, sG, w.e.digest({ scope: 'first' }));
        fail(); const st1 = await settledFrom(w, 'pending');
        const dF = w.e.digest({ scope: 'first' }), aF = dF.adapters.find((x) => x.id === A);
        for (const [Rm, st] of [[R, sG], [RK, sK], [RW, sW]]) Rm.applyFirst(st, dF);   // the whole push a change of state sends
        const lG = sG.lists.get(R.accountList(A)), lW = sW.lists.get(RW.accountList(A));
        const r1 = reads;
        clock = T0 + 30e3; const pg2 = await askAs(call, R, sG); await settledFrom(w, 'pending');   // inside the doors' retry time (60 s)
        const afterAsk = !!lG.next;   // the page that said «failed» kept the card not whole
        const sP = RP.createRowStore(); RP.applyFirst(sP, dF); if (pg2.status === 200) RP.applyPage(sP, RP.accountList(A), pg2.body);
        const nextP = sP.lists.get(RP.accountList(A)).next, pg2Shape = { status: pg2.status, next: pg2.body && pg2.body.next, archive: pg2.body && pg2.body.archive };
        const r2 = reads;
        clock = T0 + 61e3; await askAs(call, R, sG); await settledFrom(w, 'pending');   // past it
        const r3 = reads;
        return { pendingAt, st1, failedArchive: aF.archive, count: R.cardCount(dF.counts.byAdapter[A], aF.archive), noteG: noteOf(R, sG, dF), noteK: noteOf(RK, sK, dF), nextG: !!lG.next, afterAsk, nextW: lW.next, nextP, pg2Shape, r1, r2, r3 };
      };
      const g = await leg('retry');
      ok(g.pendingAt === 'reading' && g.st1 === 'failed' && g.failedArchive && g.failedArchive.state === 'failed' && g.noteG === 'cannot' && g.count === '1+',
        `a read the card's end asked, then FAILED: the whole push says ${JSON.stringify(g.failedArchive)} — the card says «${g.noteG}» (the cannot-be-read words; while read «${g.pendingAt}»), its count «${g.count}» (a partial total never drawn as the whole)`, g);
      ok(g.noteK === 'reading', `RED (today's client, in a copy — a whole digest leaves the page's state): after the read FAILED the card still says «${g.noteK}»`, g);
      const plusRed = ['pending', 'failed', 'held'].map((s) => RC.cardCount(1, { state: s })), plusNow = ['pending', 'failed', 'held'].map((s) => R.cardCount(1, { state: s }));
      ok(JSON.stringify(plusNow) === '["1+","1+","1+"]' && R.cardCount(1, { state: 'ready', archived: 3 }) === '1' && R.cardCount(1, null) === '1' && JSON.stringify(plusRed) === '["1","1","1"]',
        `(1) a partial total is never drawn as the whole — pending, failed, held: ${plusNow.join(' ')}; ready and no archive: plain. RED (today's count, in a copy): ${plusRed.join(' ')} — drawn as the whole`);
      ok(g.nextG && g.afterAsk && g.r1 === 1 && g.r2 === 1 && g.r3 === 2,
        `the failed card is NOT whole — its end asks again (a cursor ${g.nextG}); the doors' clock placed: the first ask read ${g.r1}, a second ask 30 s later (inside the retry time) read ${g.r2 - g.r1} more, the first ask past it ${g.r3 - g.r2} more — never a read at the rate of the asks`, g);
      ok(g.nextW === null, `RED (today's client, in a copy): a failed card is whole (cursor ${JSON.stringify(g.nextW)}) — its older mail waits for a search, an agent or a restart`, g);
      // r10017 (R2): a red never degrades to a skip — the second ask is answered 200 by the hub's own road, or this red fails
      ok(g.pg2Shape.status === 200 && g.nextP === null, `RED (today's page, in a copy — the answer the second ask got, ${JSON.stringify(g.pg2Shape)}): the card whole again after one ask (cursor ${JSON.stringify(g.nextP)}) — no push re-arms it (failed again is no change of state)`, g);
      const CDSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-cold-doors.js'), 'utf8');
      const NORETRY = MC.write('src/server/channels-cold-doors.js', anchored(CDSRC, "    if (a && same && a.state === 'failed' && !retry && clock() - a.at < RETRY_MS) return a.p;\n", '', 'the retry time'), 'no-retry-time');
      const r = await leg('retry-red', MC.load(ENG_REL, anchored(ENG_SRC, "const ChannelsColdDoors = require('./channels-cold-doors.js');", `const ChannelsColdDoors = require(${JSON.stringify(NORETRY)});`, 'the doors copy'), 'no-retry-eng'));
      ok(r.r2 - r.r1 >= 1, `RED (the doors without their retry time, in a copy): the ask 30 s later read ${r.r2 - r.r1} more — a failed archive read again at every ask`, r);
    }
    { // r10017 THE MUST: a failed archive that FAILS AGAIN while a client was told «pending» — and (R1) an older page's reply
      const leg = async (tag, eng) => {
        let clock = T0, reads = 0, failNow = null;
        const sent = [];
        const w = await world(tag, { archive: Array.from({ length: 5 }, (_, i) => arch(i)), hot: [hotT(0, T0 - 1000)], now: () => clock, eng, broadcast: (m) => sent.push(m) });
        const cold = w.e.store.cold;
        cold.ready = async () => { reads++; await new Promise((z) => { failNow = z; }); throw Object.assign(new Error('a made-up read fault'), { code: 'archive-unreadable' }); };
        await cold.forgetMemory(A);
        const call = await serve(w.e), name = R.accountList(A);
        const st = R.createRowStore(), sG = RG.createRowStore();
        for (const [Rm, s] of [[R, st], [RG, sG]]) Rm.applyFirst(s, w.e.digest({ scope: 'first' }));
        // (R1): the first page asked at this generation — answered «pending» — reaches the store only AFTER the whole digest of the failure
        const g0 = st.gen, pg0 = await call(`/api/channels/rows?${new URLSearchParams(R.pageQueryOf(st, name))}`);
        failNow(); await settledFrom(w, 'pending');
        const dF = w.e.digest({ scope: 'first' });
        for (const [Rm, s] of [[R, st], [RG, sG]]) { Rm.applyFirst(s, dF); if (pg0.status === 200) Rm.applyPage(s, name, pg0.body, { gen: g0 }); }
        const r1 = { page: pg0.status === 200 ? (pg0.body.archive || {}).accounts : pg0.status, note: noteOf(R, st, dF), noteRG: noteOf(RG, sG, dF) };
        clock = T0 + 61e3; await askAs(call, R, st);   // past the retry time: the failed card's end asks, a second read runs
        const dP = w.e.digest({ scope: 'first' }); R.applyFirst(st, dP);   // a whole digest built while it runs: it says «pending»
        const l = st.lists.get(name), during = { state: (dP.adapters.find((x) => x.id === A) || {}).archive, note: noteOf(R, st, dP), next: !!l.next };
        sent.length = 0; failNow(); await settledFrom(w, 'pending');
        for (let k = 0; k < 6; k++) await new Promise((z) => setImmediate(z));   // the doors' push rides one turn (its wave)
        const whole = sent.filter((m) => m && m.type === 'channels-updated' && m.partial === false);
        const last = whole.length ? whole[whole.length - 1].digest : dP;
        if (whole.length) R.applyFirst(st, last);
        const after = { pushes: whole.length, note: noteOf(R, st, last), next: !!l.next };
        const ra = reads; clock = T0 + 122e3; await askAs(call, R, st); const rb = reads; if (failNow) failNow();
        return { r1, during, after, later: rb - ra };
      };
      const g = await leg('told');
      ok(g.during.state && g.during.state.state === 'pending' && g.during.note === 'reading' && g.during.next && g.after.pushes === 1 && g.after.note === 'cannot' && g.after.next && g.later === 1,
        `a failed archive that FAILS AGAIN while a whole digest said «pending»: the card told pending keeps its end (a cursor ${g.during.next}); the failure is pushed ${g.after.pushes} time — the card says «${g.after.note}» with its cursor (${g.after.next}), and a later ask reads ${g.later} more`, g);
      const CDSRC2 = fs.readFileSync(path.join(REPO, 'src/server/channels-cold-doors.js'), 'utf8');
      const UNTOLD = MC.write('src/server/channels-cold-doors.js', anchored(CDSRC2, "        if (!prevSame || prev.state !== 'failed' || mine.told) pushWhole();", "        if (!prevSame || prev.state !== 'failed') pushWhole();", "today's door: failed again is no push"), 'no-told-push');
      const r = await leg('told-red', MC.load(ENG_REL, anchored(ENG_SRC, "const ChannelsColdDoors = require('./channels-cold-doors.js');", `const ChannelsColdDoors = require(${JSON.stringify(UNTOLD)});`, 'the doors copy'), 'no-told-push-eng'));
      ok(r.after.pushes === 0 && r.after.note === 'reading', `RED (today's door, in a copy — «failed again» pushes nothing): ${r.after.pushes} pushes; the card says «${r.after.note}» for good`, r);
      ok(Array.isArray(g.r1.page) && g.r1.page.some((x) => x && x.state === 'pending') && g.r1.note === 'cannot' && g.r1.noteRG === 'reading',
        `(R1) a page asked before the whole digest of the failure, its reply ${JSON.stringify(g.r1.page)} applied after it: the card still says «${g.r1.note}» — RED (today's page, in a copy — the generation not read): «${g.r1.noteRG}», the older page wrote over the digest`, g.r1);
    }
    { // r10096: THE MARK OF THE ASK THAT STARTS THE READ, and «the record before» is only the same owner's and link's — one scene:
      // a FAILED record (the first read failed), the account linked again (that record is another link's); ONE list ask starts the
      // read and replies «pending»; the read fails: ONE whole push. Either half alone pushes it (each in a copy beside the other's
      // today); today's doors whole push nothing (the ruling's red). A list ask over a failed record of the SAME link replies «failed»
      // for the read it starts (no client is told pending there): a read that fails again is what that card already says
      const DOORS_REL = 'src/server/channels-cold-doors.js', CD3 = fs.readFileSync(path.join(REPO, DOORS_REL), 'utf8');
      const OLDDOOR = MC.write(DOORS_REL, anchored(CD3, "        if (!prevSame || prev.state !== 'failed' || mine.told) pushWhole();", "        if (!prev || prev.state !== 'failed' || mine.told) pushWhole();", "today's door: any record before"), 'prev-any-link');
      const onDoors = (src, doors) => anchored(src, "const ChannelsColdDoors = require('./channels-cold-doors.js');", `const ChannelsColdDoors = require(${JSON.stringify(doors)});`, 'the doors it stands on');
      const UNMARKED_SRC = anchored(ENG_SRC, "    if (st.state === 'unread') { cd.coldReady(rec); cd.coldState(rec); return { state: 'pending' }; }\n", "    if (st.state === 'unread') { cd.coldReady(rec); return { state: 'pending' }; }\n", "today's list door: no mark");
      const BEFORE_ONLY = MC.load(ENG_REL, onDoors(UNMARKED_SRC, path.join(REPO, DOORS_REL)), 'record-before-only-eng');   // today's list door over these doors
      const MARK_ONLY = MC.load(ENG_REL, onDoors(ENG_SRC, OLDDOOR), 'mark-only-eng');                                      // this list door over today's doors
      const TODAY = MC.load(ENG_REL, onDoors(UNMARKED_SRC, OLDDOOR), 'mark-missed-today-eng');                             // today's both
      // the read's end is awaited through its OWN promise (coldReady of a pending read of the same link hands it back), never by asking
      // the state — coldState marks a pending read told, and the suite would tell it itself
      const whole = (sent) => sent.filter((m) => m && m.type === 'channels-updated' && m.partial === false).length;
      const leg = async (tag, eng = null) => {
        let reads = 0, failNow = null;
        const sent = [];
        const w = await world(tag, { archive: Array.from({ length: 5 }, (_, i) => arch(i)), hot: [hotT(0, T0 - 1000)], eng, broadcast: (m) => sent.push(m) });
        const cold = w.e.store.cold;
        cold.ready = async () => { reads++; await new Promise((z) => { failNow = z; }); throw Object.assign(new Error('a made-up read fault'), { code: 'archive-unreadable' }); };
        await cold.forgetMemory(A);
        const call = await serve(w.e);
        const st = R.createRowStore(); R.applyFirst(st, w.e.digest({ scope: 'first' }));
        await askAs(call, R, st); failNow(); await w.e.coldDoors.coldReady(w.rec());   // the first read: a FAILED record
        await w.e.store.adapters.update(() => { w.rec().linkedAt = T0 + 1000; });   // linked again: that record is another link's
        const d1 = w.e.digest({ scope: 'first' }); R.applyFirst(st, d1);
        const before = ((d1.adapters.find((x) => x.id === A) || {}).archive || {}).state;
        for (let k = 0; k < 6; k++) await new Promise((z) => setImmediate(z));
        sent.length = 0;
        const pg = await askAs(call, R, st);   // ONE list ask: it starts the read and replies «pending» — no digest, no other door between
        const told = pg.status === 200 && pg.body && pg.body.archive ? ((pg.body.archive.accounts || []).find((x) => x && x.id === A) || {}).state : pg.status;
        const quiet = whole(sent);   // nothing pushed while the read ran (a whole push builds a digest, which reads the state)
        failNow(); await w.e.coldDoors.coldReady(w.rec());
        for (let k = 0; k < 6; k++) await new Promise((z) => setImmediate(z));   // the doors' push rides one turn (its wave)
        return { before, told, reads, quiet, pushes: whole(sent) };
      };
      const g = await leg('relinked');
      ok(g.before === 'unread' && g.told === 'pending' && g.reads === 2 && g.quiet === 0 && g.pushes === 1,
        `a failed archive under ANOTHER link time (the digest says «${g.before}»), ONE list ask that starts the read and says «${g.told}»: the read fails — ${g.pushes} whole push`, g);
      const r = await leg('relinked-red', TODAY);
      ok(r.told === 'pending' && r.reads === 2 && r.quiet === 0 && r.pushes === 0, `RED (today's doors, in a copy — the list door starts the read unmarked, the other link's failed record taken for the record before): ${r.pushes} pushes — the card told «being read» stays so`, r);
      const h = await leg('record-before-only', BEFORE_ONLY);
      ok(h.told === 'pending' && h.reads === 2 && h.quiet === 0 && h.pushes === 1, `the record before ALONE (today's list door over these doors, in a copy — the read unmarked): another link's failed record is no record before — ${h.pushes} whole push`, h);
      const m = await leg('mark-only', MARK_ONLY);
      ok(m.told === 'pending' && m.reads === 2 && m.quiet === 0 && m.pushes === 1, `the mark ALONE (this list door over today's doors, in a copy — any record before): the door that started the read marked it — ${m.pushes} whole push`, m);
    }
  }
  console.log('⑦c AN OWN ENTRY\'s KEY SPLIT IN ONE PLACE (r10017 (R4)): the longest known account id — the grouping and the keys reader both through it');
  {
    const CA = require(path.join(REPO, 'src/channel-record.js'));   // the pure record module both families require
    const ids = new Set(['a', 'a/x', A]);
    const got = [CA.accountOfKey('a/x/1', ids), CA.accountOfKey('a/1', ids), CA.accountOfKey(`${A}/hot_0`, ids), CA.accountOfKey('zz/1', ids), CA.accountOfKey('a', ids)];
    const ACC_TXT2 = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf8');
    const callers = [ENG_SRC.includes('const acct = accountOfKey(k, byId)'), ACC_TXT2.includes('const acct = accountOfKey(key, ids);')];
    ok(JSON.stringify(got) === JSON.stringify(['a/x', 'a', A, null, null]) && callers.every(Boolean),
      `the longest known id: ${JSON.stringify(got)}; the engine's keys reader and the own keys' grouping both split through it (${callers.join(', ')})`);
  }
  console.log('⑧ THE FIRST SCREEN\'s HEADS: the newest older threads kept and merged — the heads equal the same threads all hot');
  {
    const ARCH = Array.from({ length: 100 }, (_, i) => arch(i));
    const HOT = Array.from({ length: 12 }, (_, j) => hotT(j, T0 - DAY - j * 4000 - 500));   // interleaved with the newest archived
    const w = await world('heads', { archive: ARCH, hot: HOT });
    await w.e.coldDoors.coldReady(w.rec());
    const wh = await world('heads-h', { cold: false, hot: [...HOT, ...ARCH.map((a) => ({ id: a.id, title: a.title, lastAt: a.lastAt }))] });
    const dm = w.e.digest({ scope: 'first' }), dh = wh.e.digest({ scope: 'first' });
    const row = w.e.store.cold.cacheCensus().find((r) => r.name === 'channel cold heads');
    const olderIn = dm.conversations.filter((v) => v.older).length;
    ok(JSON.stringify(dm.heads[A]) === JSON.stringify(dh.heads[A]) && dm.heads[A].length === 30 && olderIn > 0 && row && row.count === 64 && row.bytes <= 64 * 1024,
      `the account's 30 heads equal the all-hot engine's (${olderIn} of them older, drawn from the kept ${row && row.count} rows, ${row && row.bytes} bytes under ${64 * 1024})`);
    await w.e.coldDoors.promote(w.rec(), 'arch_0');
    const d2 = w.e.digest({ scope: 'first' });
    const v0 = d2.conversations.find((v) => v.key === `${A}/arch_0`);
    ok(d2.heads[A].filter((k) => k === `${A}/arch_0`).length === 1 && v0 && !v0.older, 'a kept head promoted: in the heads ONCE, as its hot row (the hot map tested at every use)');
    const NOHEADS = anchored(ENG_SRC, '      const cv = coldHeadsOf(byId.get(id), ctx);', '      const cv = null;', 'the kept heads');
    const wr = await world('heads-red', { archive: ARCH, hot: HOT, eng: MC.load(ENG_REL, NOHEADS, 'no-heads') });
    await wr.e.coldDoors.coldReady(wr.rec());
    const dr = wr.e.digest({ scope: 'first' });
    ok(dr.heads[A].length === 12 && JSON.stringify(dr.heads[A]) !== JSON.stringify(dh.heads[A]), `RED (the release's heads, in a copy): the card's first screen holds its ${dr.heads[A].length} hot rows only — the newest older threads between them missing`);
  }
  console.log('⑨ THE AGENTS\' LIST STAYS HOT and says the archive apart — a number only by the account grain, nothing with no reach');
  {
    const AG1 = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' }, SPEC = { kind: 'agent', id: 'agent-1', name: 'Worker' };
    const w = await world('agents', { archive: Array.from({ length: 9 }, (_, i) => arch(i)), hot: [hotT(0, T0 - 1000)] });
    await w.e.coldDoors.coldReady(w.rec());
    const w0 = await world('agents-0', { hot: [hotT(0, T0 - 1000)] });
    const none = w.e.listFor(AG1, {}), none0 = w0.e.listFor(AG1, {});
    ok(JSON.stringify(none) === JSON.stringify(none0) && !('archive' in none), `no reach: the agent's list is byte for byte the one with no archive (${JSON.stringify(none).length} bytes, no archive key)`);
    const pr = await w.e.setGrain(A, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Made-up' }] }, access: [{ principal: SPEC, authority: 'draft' }] });
    const rule = w.e.listFor(AG1, {});
    ok(!!(pr && pr.ok) && JSON.stringify(rule.archive) === JSON.stringify({ listed: false, counted: false }) && rule.conversations.length === 1 && rule.conversations.every((c) => !/arch_/.test(c.key)),
      `a rule only: the hot row listed, the archive a plain mark ${JSON.stringify(rule.archive)} — no number over threads a rule may never admit`);
    const ga = await w.e.setGrain(A, { kind: 'account' }, { access: [{ principal: SPEC, authority: 'draft' }] });
    const acct = w.e.listFor(AG1, {});
    ok(!!(ga && ga.ok) && JSON.stringify(acct.archive) === JSON.stringify({ rows: 9, listed: false }) && acct.conversations.length === 1 && !acct.next,
      `the account grain: the list stays hot (${acct.conversations.length} row, no cold boundary) and says ${JSON.stringify(acct.archive)}`);
  }
  console.log('⑩ THE WORDS: the pill «older mail» in three languages; the client keeps a page\'s archive for the list\'s end row');
  {
    const caps = require(path.join(REPO, 'src/channel-caps.js'));
    const R = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-rows.js')).href);
    const dict = (f) => { const t = fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\\'/g, "'"); const out = {}; for (const m of t.matchAll(/^\s+"((?:[^"\\]|\\.)*)": "((?:[^"\\]|\\.)*)",/gm)) out[JSON.parse(`"${m[1]}"`)] = JSON.parse(`"${m[2]}"`); return out; };
    const zh = dict('src/lib/i18n-zh.js'), ja = dict('src/lib/i18n-ja.js');
    const KEYS = ['older mail', 'older mail — checked for new mail once it is opened', 'Older mail is being read…', 'The older mail of this account cannot be read now', 'Searching older mail…', '{n} older threads could not be read now',
      'Older mail is not read yet — it is read when this list reaches its end', '{n} conversations here · older mail not read yet'];   // C4b: «not searched here yet» left with its road; r9765 (1): not read yet
    const short = caps.freshnessText({ state: 'older' }, { short: true }), long = caps.freshnessText({ state: 'older' });
    ok(short === 'older mail' && long === 'older mail — checked for new mail once it is opened' && KEYS.every((k) => zh[k] && ja[k]), `the pill «${short}» (its tooltip «${long}»); every new sentence has its zh and ja rows (${KEYS.filter((k) => zh[k] && ja[k]).length} of ${KEYS.length})`);
    const CSRC = fs.readFileSync(path.join(REPO, 'src/channel-caps.js'), 'utf8');
    const NOCASE = anchored(CSRC, "    case 'older': return short ? t('older mail') : t('older mail — checked for new mail once it is opened');\n", '', 'the older pill');
    const red = MC.load('src/channel-caps.js', NOCASE, 'no-older').freshnessText({ state: 'older' }, { short: true });
    ok(red === 'unknown', `RED (the release's words, in a copy): an older row's pill reads «${red}»`);
    const st = R.createRowStore();
    const l = R.applyPage(st, 'all', { rows: [], next: null, total: 3, archive: { accounts: [{ id: A, state: 'pending', code: 'archive-not-ready' }] } });
    const l2 = R.applyPage(st, 'all', { rows: [], next: null, total: 3 });
    ok(l === l2 && st.lists.get('all').archive === null, 'the client store drops a page\'s archive with the next page that has none (the end row follows the page on screen)');
    const l3 = R.applyPage(R.createRowStore(), 'all', { rows: [], next: null, total: 3, archive: { accounts: [{ id: A, state: 'pending' }] } });
    ok(l3.archive && l3.archive.accounts[0].state === 'pending', `a page's archive kept for the end row: ${JSON.stringify(l3.archive)}`);
  }
  console.log('⑪ THE CURE (r8627): a short merged page never ends the list — a deep walk over a lost segment reaches every readable thread');
  {
    const ARCH = Array.from({ length: 30 }, (_, i) => arch(i));   // landed 7 a segment: arch_7 … arch_13 are segment 1
    const findSeg = (dir, name) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) { const x = findSeg(f, name); if (x) return x; } else if (e.name === name) return f; } return null; };
    const leg = async (tag, eng) => {
      const w = await world(tag, { archive: ARCH, hot: [hotT(0, T0 - 1000), hotT(1, T0 - 2000), hotT(2, T0 - 3000)], eng });
      await w.e.coldDoors.coldReady(w.rec());
      const seg1 = findSeg(path.join(ROOT, tag), 'seg-000001.vsc');
      fs.rmSync(seg1);   // the file of segment 1 gone after its build (damage made by hand)
      const m = await walk(await serve(w.e), { adapter: A, limit: '4' });   // pages of 4: arch_5, arch_6 and two lost lines — a SHORT page, not an empty one
      const k = w.e.store.cold.counts(A);
      for (let i = 0; i < 40 && !(JSON.parse(fs.readFileSync(path.join(path.dirname(seg1), 'manifest.json'), 'utf8')).torn || []).length; i++) await new Promise((z) => setTimeout(z, 25));
      const torn = JSON.parse(fs.readFileSync(path.join(path.dirname(seg1), 'manifest.json'), 'utf8')).torn || [];
      return { m, k, torn };
    };
    const g = await leg('torn-walk');
    const want = [0, 1, 2].map((j) => `${A}/hot_${j}`).concat(ARCH.filter((_, i) => i < 7 || i > 13).map((a) => `${A}/${a.id}`));
    ok(!g.m.failed && !g.m.unended && JSON.stringify([...g.m.keys].sort()) === JSON.stringify([...want].sort()) && g.m.keys.includes(`${A}/arch_29`) && g.k.live === 23 && g.m.totals[g.m.totals.length - 1] === 26 && g.torn.some((t) => t.seg === 1 && t.reason === 'missing'),
      `walked in pages of 4 to its end: ${g.m.keys.length} of the 26 readable threads (the oldest, arch_29, reached), none twice; the lost segment out of the count (live ${g.k.live}) and the total (${g.m.totals[g.m.totals.length - 1]}), torn in the manifest ${JSON.stringify(g.torn.map((t) => [t.seg, t.reason]))}`, { pages: g.m.pages, keys: g.m.keys.length, totals: g.m.totals });
    const GUARD = anchored(anchored(ENG_SRC, '    if (last) {\n      const more =', '    if (last && page.length >= plan.n) {\n      const more =', 'the full-page guard'), '    } else {\n      // an EMPTY page', '    } else if (false) {\n      // an EMPTY page', 'no empty-page branch (before r8627)');
    const r = await leg('torn-walk-red', MC.load(ENG_REL, GUARD, 'full-page-guard'));
    ok(!r.m.keys.includes(`${A}/arch_29`) && r.m.keys.length < 26, `RED (the guard that asked «a full page», in a copy): the walk ends at the short page — ${r.m.keys.length} of 26 reached, every older thread after it lost to the list`);
  }

  console.log('⑫ keys= under an archive not read says its code; a filter with an archive in scope: the hot match at once, «searching»');
  {
    const ARCH = Array.from({ length: 5 }, (_, i) => arch(i));
    const w = await world('keys-pending', { archive: ARCH, hot: [hotT(0, T0 - 1000)] });
    w.e.store.cold.ready = async () => { await new Promise(() => {}); };
    await w.e.store.cold.forgetMemory(A);
    const call = await serve(w.e);
    const k = await call(`/api/channels/rows?key=${A}/hot_0&key=${A}/arch_2`);
    ok(k.status === 200 && k.body.rows.length === 1 && JSON.stringify(k.body.olderKeys) === JSON.stringify({ [`${A}/arch_2`]: 'archive-not-ready' }), `keys= under a pending archive: the hot row, and ${JSON.stringify(k.body.olderKeys)} — never silence for a key on disk`);
    const wr = await world('filter', { archive: ARCH, hot: [hotT(0, T0 - 1000), hotT(1, T0 - 2000)] });
    await wr.e.coldDoors.coldReady(wr.rec());
    const f = await (await serve(wr.e))(`/api/channels/rows?q=${encodeURIComponent('hot thread 1')}`);
    ok(f.status === 200 && f.body.rows.length === 1 && f.body.rows[0].key === `${A}/hot_1` && f.body.total === 1 && f.body.archive && f.body.archive.state === 'searching' && f.body.archive.open === true && f.body.next === null && f.body.rows.every((x) => !x.older),
      `a filter with an archive in scope: the hot match at once (${f.body.rows.map((x) => x.key).join()}), its own total ${f.body.total} said open, «${f.body.archive && f.body.archive.state}» — C4b's search reads the older mail behind it (test-channel-cold-search)`);
  }
  console.log('⑬ THE TABLE THAT WALKS (主开发 r8638): small worlds, generated and exhaustive — one loss of each kind at each position of each walk');
  {
    const FOC = require(path.join(REPO, 'src/channel-focus.js'));
    const P = 'fake-poll', Q = 'fake-push', S = 'fake-scan';
    const at = (x) => T0 - DAY + x * 1000;
    // the layouts: P a READY archive, Q no archive, S a PENDING one (its hot rows listed, its older mail never read here)
    const LAYOUTS = {
      interleaved: { pending: S, cold: { [P]: [100, 90, 90, 70, 60, 40], [S]: [85, 50] }, hot: { [P]: [95, 60], [Q]: [90, 65, 30], [S]: [80] } },
      sparse: { pending: null, cold: { [P]: [100, 95, 90, 85, 80, 75, 70, 65] }, hot: { [P]: [200], [Q]: [300, 20, 10] } },   // the round's scene: hot rows older than the archive's edge
    };
    const build = async (tag, lay, eng = null) => {
      const ENGM = eng || require(path.join(REPO, ENG_REL));
      const e = ENGM.create({ dataDir: path.join(ROOT, tag), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T0, log: quiet, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
      stores.push(e);
      const recOf = (id) => e.adapterRecords().adapters.find((r) => r.id === id);
      const archived = Object.keys(lay.cold);
      for (const id of [...archived, ...Object.keys(lay.hot)]) if (!recOf(id)) throw new Error(`no ${id} account in the fake seam`);   // adapterRecords() seeds the fake accounts
      await e.store.adapters.update(() => { for (const id of archived) { const r = e.store.adapters.live().adapters.find((x) => x.id === id); r.identity = { email: `${id}@example.invalid` }; r.linkedAt = T0; } });
      e.store.cold.start();
      for (const id of archived) {
        await e.store.cold.ready(id, { owner: CD.ownerOf(recOf(id)), linkedAt: T0 });
        await e.store.cold.land(id, lay.cold[id].map((x, i) => ({ id: `oc${i}`, title: `Older ${id} ${i}`, participants: 'userL', lastAt: at(x) })));
        await e.store.cold.settled(id);
      }
      await e.store.adapters.update(() => { for (const id of archived) e.store.adapters.live().adapters.find((x) => x.id === id).archive = { next: 1, rows: lay.cold[id].length }; });
      await e.store.index.update(() => { for (const [id, xs] of Object.entries(lay.hot)) xs.forEach((x, i) => Object.assign(e.store.index.entry(id, `h${i}`), { title: `Hot ${id} ${i}`, named: true, listedAt: T0 - 1, lastAt: at(x) })); });
      if (lay.pending) { const real = e.store.cold.ready; e.store.cold.ready = (acct, o) => (acct === lay.pending ? new Promise(() => {}) : real(acct, o)); await e.store.cold.forgetMemory(lay.pending); }
      for (const id of archived) if (id !== lay.pending) await e.coldDoors.coldReady(recOf(id));
      return { e, recOf };
    };
    // the oracle: every hot thread of every account and the READY archive's older threads, in the page's own order
    const oracle = (lay) => {
      const t = [];
      for (const [id, xs] of Object.entries(lay.hot)) xs.forEach((x, i) => t.push({ key: `${id}/h${i}`, lastAt: at(x), hot: true }));
      for (const [id, xs] of Object.entries(lay.cold)) if (id !== lay.pending) xs.forEach((x, i) => t.push({ key: `${id}/oc${i}`, lastAt: at(x), hot: false }));
      return t.sort(FOC.pageOrder);
    };
    // the route's own two steps, as src/routes/channels.js calls them (rows first, the one question, the awaited merge); `between`
    // runs where the route awaits — after the question, before the merge
    const route = async (e, args, between) => { const r = e.rows(args); if (!r.ok) return r; const c = e.rowsCold(args, r); if (between) await between(c); return c ? (c.answer || await e.rowsMerged(c.plan || c)) : r; };
    const walkOf = async (e, n, hooks = {}) => {
      const shown = [], seen = new Set(); let next = null, under = 0, repeat = false;
      for (let p = 0; p < 80; p++) {
        if (hooks.page) hooks.page(p);
        const out = await route(e, { view: 'all', adapter: null, q: '', before: next, limit: String(n), keys: null, conv: null }, hooks.between ? (c) => hooks.between(p, c) : null);
        if (!out.ok) return { failed: out.code, shown };
        for (const r of out.rows) shown.push(r.key);
        if (out.total < new Set(shown.filter((k) => !(hooks.gone && hooks.gone.has(k)))).size) under++;   // a removed thread shown before its removal is no total's debt
        if (!out.next) return { shown, pages: p + 1, under, repeat };
        const ck = `${out.next.lastAt}|${out.next.key}`;
        if (seen.has(ck)) return { shown, pages: p + 1, under, repeat: true };
        seen.add(ck); next = out.next;
      }
      return { shown, unended: true, under, repeat };
    };
    const judge = (base, w, loss) => {
      const bad = [], n = new Map();
      for (const k of w.shown) n.set(k, (n.get(k) || 0) + 1);
      for (const t of base) { if (loss && t.key === loss.key) continue; if (n.get(t.key) !== 1) bad.push(`${t.key} shown ${n.get(t.key) || 0} times`); }
      if (loss) { const c = n.get(loss.key) || 0, may = loss.kind === 'promote' ? [1] : loss.kind === 'torn' ? [0] : [0, 1]; if (!may.includes(c)) bad.push(`${loss.key} (${loss.kind}) shown ${c} times`); }
      for (const k of n.keys()) if (!base.some((t) => t.key === k)) bad.push(`${k} is no listed thread`);
      const order = w.shown.filter((k) => !(loss && k === loss.key && loss.kind === 'moved')).map((k) => base.findIndex((t) => t.key === k));
      if (order.some((x, i) => i && x < order[i - 1])) bad.push(`out of order: ${w.shown.join(' ')}`);
      if (w.failed) bad.push(`refused ${w.failed}`);
      if (w.unended) bad.push('the walk did not end');
      if (w.repeat) bad.push('a cursor came twice');
      if (w.under) bad.push('a total under what was shown');
      return bad;
    };
    /** ONE world: a layout, a page size, one loss (or none) at the page where its thread stands in the walk with no loss */
    const world = async (W, lay, n, loss, basePages) => {
      const { e, recOf } = W, cold = e.store.cold, real = { linesAt: cold.linesAt, candidates: cold.candidates, counts: cold.counts };
      let tornOrd = null, applied = false;
      const page = loss ? basePages.get(loss.key) : -1;
      const hooks = {};
      if (loss && (loss.kind === 'unread' || loss.kind === 'torn')) {
        let cur = -1;
        hooks.page = (p) => { cur = p; };
        cold.linesAt = async (acct, gen, ords) => {
          const r = await real.linesAt(acct, gen, ords);
          const k = cur === page && !applied ? r.rows.findIndex((x) => x.key === loss.key) : -1;
          if (k >= 0) { applied = true; if (loss.kind === 'torn') tornOrd = ords[k]; r.rows.splice(k, 1); r.unread++; }   // the line lost (rows and ords in step: every other line proved)
          return r;
        };
        if (loss.kind === 'torn') {   // the tear's effect on the store as tearAt lays it: out of every candidate list and count from then on
          cold.candidates = (acct, b, m) => { const c = real.candidates(acct, b, m); return c && tornOrd != null && acct === P ? { ...c, ords: c.ords.filter((o) => o.ord !== tornOrd) } : c; };
          cold.counts = (acct) => { const k = real.counts(acct); return k && tornOrd != null && acct === P ? { ...k, live: k.live - 1, dead: k.dead + 1 } : k; };
        }
      }
      const [lacct, lid] = loss ? [loss.key.slice(0, loss.key.indexOf('/')), loss.key.slice(loss.key.indexOf('/') + 1)] : [];
      let was = null;
      if (loss && (loss.kind === 'promote' || loss.kind === 'removed' || loss.kind === 'moved')) {
        hooks.between = async (p) => {
          if (p !== page || applied) return;
          applied = true;
          if (loss.kind === 'promote') { await e.coldDoors.promote(recOf(lacct), lid); return; }
          const en = e.store.index.live()[loss.key];
          was = { ...en };
          if (loss.kind === 'removed') { hooks.gone = new Set([loss.key]); await e.store.index.update((x) => { delete x.conversations[loss.key]; }); }
          else await e.store.index.update(() => { e.store.index.entry(lacct, lid).lastAt = at(1000); });   // new mail: the thread's time moves up
        };
      }
      let w;
      try { w = await walkOf(e, n, hooks); } finally {
        Object.assign(cold, real);
        if (loss && loss.kind === 'promote' && applied) { await e.store.index.update((x) => { delete x.conversations[loss.key]; }); await e.coldDoors.removed(lacct); await e.coldDoors.coldReady(recOf(lacct)); }
        if (loss && loss.kind === 'removed' && was) await e.store.index.update(() => { Object.assign(e.store.index.entry(lacct, lid), { title: was.title, named: true, listedAt: was.listedAt, lastAt: was.lastAt }); });
        if (loss && loss.kind === 'moved' && was) await e.store.index.update(() => { e.store.index.entry(lacct, lid).lastAt = was.lastAt; });
      }
      return { w, applied };
    };
    /** a layout's whole table: the no-loss walk at each page size, then every loss at every position → {worlds, fails} */
    const tableOf = async (name, lay, eng = null, { sizes = [1, 2, 3], stopAtFirst = false } = {}) => {
      const W = await build(`table13-${name}-${eng ? 'red' : 'g'}`, lay, eng);
      const base = oracle(lay), fails = [];
      let worlds = 0;
      for (const n of sizes) {
        const b = await world(W, lay, n, null, null);
        worlds++;
        const bb = judge(base, b.w, null);
        if (bb.length) { fails.push({ world: `${name} · pages of ${n} · no loss`, bad: bb }); if (stopAtFirst) return { worlds, fails }; }
        // the page each thread stands on in the walk with no loss: a loss is laid at THAT request
        const basePages = new Map(); { let i = 0; for (let p = 0; i < b.w.shown.length; p++) for (let k = 0; k < n && i < b.w.shown.length; k++, i++) basePages.set(b.w.shown[i], p); }
        for (const t of base) {
          for (const kind of t.hot ? ['removed', 'moved'] : ['unread', 'torn', 'promote']) {
            const loss = { key: t.key, kind };
            const r = await world(W, lay, n, loss, basePages);
            worlds++;
            const bad = judge(base, r.w, loss);
            if (!r.applied) bad.push('the loss was never laid');
            if (bad.length) { fails.push({ world: `${name} · pages of ${n} · ${kind} of ${t.key} (page ${basePages.get(t.key)})`, bad }); if (stopAtFirst) return { worlds, fails }; }
          }
        }
      }
      return { worlds, fails };
    };
    let worlds = 0; const fails = [];
    for (const [name, lay] of Object.entries(LAYOUTS)) { const r = await tableOf(name, lay); worlds += r.worlds; fails.push(...r.fails); }
    for (const f of fails) console.log(`    ✗ cell ${f.world}: ${f.bad.join('; ')}`);
    ok(worlds >= 150 && fails.length === 0, `THE TABLE THAT WALKS: ${worlds} worlds (2 layouts x pages of 1, 2, 3 x every loss at every position), ${fails.length} failing — every readable thread once, in order, every walk ended, no cursor twice, no total under what was shown`);
    // THE REDS, each its own engine over the round's own scene (the sparse layout): the first failing cell printed
    const NOCUT = anchored(ENG_SRC, '    const page = FO.mergePage(hot2.rows, views, before, plan.n).filter((r) => Number(r.lastAt) > cut);\n', '    const page = FO.mergePage(hot2.rows, views, before, plan.n);\n', 'the cut');
    const rc = await tableOf('sparse', LAYOUTS.sparse, MC.load(ENG_REL, NOCUT, 'no-cut'), { sizes: [2, 3], stopAtFirst: true });
    ok(rc.fails.length > 0, `RED (the merge with no cut, in a copy): ${rc.fails[0] ? `${rc.fails[0].world} — ${rc.fails[0].bad.slice(0, 2).join('; ')}` : 'no cell failed'}`);
    const GUARD = anchored(anchored(ENG_SRC, '    if (last) {\n      const more = cut > -Infinity ||', '    if (last && page.length >= plan.n) {\n      const more = cut > -Infinity ||', 'the full-page guard'), '    } else {\n      // an EMPTY page', '    } else if (false) {\n      // an EMPTY page', 'no empty-page branch (before r8627)');
    const rg = await tableOf('sparse', LAYOUTS.sparse, MC.load(ENG_REL, GUARD, 'full-page-guard-13'), { sizes: [2, 3], stopAtFirst: true });
    ok(rg.fails.length > 0, `RED (the full-page guard of before, in a copy): ${rg.fails[0] ? `${rg.fails[0].world} — ${rg.fails[0].bad.slice(0, 2).join('; ')}` : 'no cell failed'}`);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  for (const s of servers) { try { s.close(); } catch { } }
  await Promise.all(stores.map(async (e) => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } }));
}
report();
