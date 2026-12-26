#!/usr/bin/env node
// test-channel-cold-search — B-f37d C4b (lane hub-loop-stalls, 主开发 r8892 / r8896 / r8898): THE SEARCH REACHES OLDER MAIL. FAST,
// in-process: the real channels engine over its poll fake (VIBESPACE_CHANNELS_FAKE), the REAL router (src/routes/channels.js) on a
// loopback port, the real cold store and its reader thread started by the suite (C2 starts it in the product). Made-up threads only;
// the archive is LANDED by the store's own land() (seven threads a segment) and the hot rows are born by the index's own entry().
// THE FAKE's TITLES READ AS SUBJECTS here (its caps' titleForm set to 'subject', the mail kind's own — a stand-in in this process
// only), so a «Re: Fwd:» chain, a doubled space and a rule line are drawn as a mail account draws them.
//   ① THE STATES: the first ask answers at once — the hot matches, «searching», no cursor, the total open; the ONE awaited ask
//      (older=wait) answers the merged page and «done»; a query nothing matches answers «done» with no row (the no-match sentence's
//      only state). RED: the release's answer to a filter — the hot list alone
//   ② THE FILTER's PAGES OVER THREADS ALL COLD EQUAL THOSE ALL HOT — a «Re: Fwd:» chain, a doubled space, a rule line: four queries
//      walked page by page in both worlds, the same keys in the same order, none twice, the walk ends. RED: the release's whole-query
//      scan (store.scan, still the release's) finds none of what the list shows for the chain, the space and the rule
//   ③ THE EARLY STOP COUNTS JUDGED ROWS: a name standing only in six newer threads' participants (the owner's own name's case) above
//      three title matches — the page holds the three. RED (a copy whose judge takes every candidate): the participants rows shown
//   ④ NOT READ IS NEVER EMPTY: a torn segment (its file gone, its folder standing) is marked and counted «unread»; a failed read of
//      one segment is counted and marks nothing; the other segments' rows shown. RED: the release's scan drops the torn report
//   ⑤ THE FOLDER ABSENT tears nothing: the search answers «unread» (every part), a list page counts its lines unread and marks no
//      segment torn, a ready makes no new manifest over it; the folder back, the search answers «done» whole
//   ⑥ A NEWER ASK SUPERSEDES: the older scan stops between segments (the segment in hand dropped unjudged) and its awaited ask
//      answers «over»; the newer one runs to «done». RED (a copy that never reads «superseded»): the older one runs on to «done»
//   ⑦ THE BOUNDS: four scans run, a fifth waits («busy» on its first ask), sixteen at most wait, the next is «busy» at once; every
//      one waiting runs in its turn
//   ⑧ THE READS COUNTED: a common word's first page reads fewer segments than the archive holds; a rare word reads them all
//   ⑨ A LABEL MATCH: every thread of that account matches — its older rows by the list's own keyed read, no segment scanned
//   ⑩ AN UNLISTED HOT ROW hides its older copy from the search too (r8896 (b))
//   ⑪ ONE STATUS BY CODE (C4a's round): the merged answer refused by the rows' own code answers as the first rows() does
//   ⑫ ONE STUCK READ (C4a's round): a list page whose older lines cannot be read answers its hot rows, cut at the newest untried
//      older time, the account «failed» with its code. RED (a copy with the release's refusal): 503, no row
//   ⑬ A SEARCH HIT IN AN OLDER THREAD answers its older title, known:'archived'. RED (a copy with no older titles): «not synced»
//   ⑭ THE WORDS: every new key of the panel in zh and ja
//   ⑮ r8898 (1), at the train standing on 2.369.435: FOR A MAIL ACCOUNT (the fake's directory class read as the mail kind's 'single',
//      this process only), an agent with no visible reach of its own is told NO count and NO mark of older threads, whatever the
//      account's directory switches say (off, single chats on, both on). CONTROL: the account grain visible to it — the count said
//   ④b r9038 (b) beside «over»: a segment marked torn by an earlier search stays counted; a later scan stopped by its bound answers
//      «over» (further down as one scrolls) WITH the part counted beside it. RED (a copy where a counted part overrides «over»): «unread»
//   r9216 (the reds C4b named owed): ①, ② and ④ now red against THIS unit's road (copies of the engine); ⑦ a red for each bound;
//      ⑨ a copy with no label road; ⑪ a copy of the route; ⑩'s red lives in test-channel-cold-store (the store's shadow)
//   ⑯ r9038 MUST 1 — NOT READ IS NEVER EMPTY: two archived accounts in scope, one ready, one never searched (its archive not read):
//      a query nothing matches in the ready one answers «unread» (the account counted, the count open), never «done». RED (a copy that
//      makes the state from the scan alone): «done» — the no-match sentence over mail nobody searched. r9156 (1): THEN that account's
//      archive becomes ready (its read kicked by the list) and the SAME words are asked again inside the thirty seconds an ended scan
//      is kept: the answer covers it — its match there, its «being read» gone. RED (today's join of the ended scan): the same frozen
//      answer, the account still «pending», its match never offered
//   ⑰ r9038 (c): A REQUESTER THAT WENT AWAY (its awaited ask's connection closed) frees its scan still waiting — out of the queue at
//      once. RED (a copy whose awaited ask never hears it leave): the wait slot held
//   ⑱ the queued scan's bound (PERSON_MS, shortened in this process) ends it «busy»; the same words asked again START a new scan that
//      runs to «done» (r9038's should, taken). RED (a copy whose re-ask joins the ended one): «busy» again, for ever
// Run: node scripts/test-channel-cold-search.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

process.env.VIBESPACE_CHANNELS_FAKE_SEARCH = '1';   // the fake vendor's own search (⑬), read when its module loads
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-search', REPO);
const ROOT = scratchDir('channel-cold-search');
const express = require('express');
const CD = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
require(path.join(REPO, 'src/channels/fake.js')).fakePoll.caps.titleForm = 'subject';   // the mail kind's titles (a stand-in, this process only)
require(path.join(REPO, 'src/channels/fake.js')).fakePoll.caps.directoryClass = 'single';   // ⑮: the mail kind's directory class (gmail.js declares 'single'; a stand-in, this process only)
const ENG_REL = 'src/server/channels-engine.js', ROUTES_REL = 'src/routes/channels.js';
const ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
const quiet = { log() {}, warn() {}, error() {}, info() {} };
const A = 'fake-poll', T0 = 1700000000000, DAY = 86400e3, OWN_ID = { email: 'userl@example.invalid' };
const stores = [], servers = [];

async function world(tag, { cold = true, archive = [], hot = [], eng = null } = {}) {
  const ENG = eng || require(path.join(REPO, ENG_REL));
  const dataDir = path.join(ROOT, tag);
  const e = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T0, log: quiet, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
  stores.push(e);
  const rec = () => e.adapterRecords().adapters.find((r) => r.id === A);
  await e.store.adapters.update(() => { const r = rec(); r.identity = { ...OWN_ID }; r.linkedAt = T0; });
  if (cold) e.store.cold.start();
  if (archive.length) {
    await e.store.cold.ready(A, { owner: CD.ownerOf(rec()), linkedAt: T0 });
    for (let i = 0; i < archive.length; i += 7) { await e.store.cold.land(A, archive.slice(i, i + 7)); await e.store.cold.settled(A); }
    await e.store.adapters.update(() => { rec().archive = { next: Math.ceil(archive.length / 7), rows: archive.length }; });
    await e.coldDoors.coldReady(rec());
  }
  if (hot.length) await e.store.index.update(() => { for (const h of hot) Object.assign(e.store.index.entry(A, h.id), { title: h.title, participants: h.participants || '', named: true, listedAt: T0 - 1, lastAt: h.lastAt, ...(h.unlisted ? { unlistedAt: T0 - 1 } : {}) }); });
  return { e, rec, dataDir };
}
async function serve(e, routes = require(path.join(REPO, ROUTES_REL))) {
  routes.setup({ getEngine: () => e });
  const app = express(); app.use(express.json()); app.use(routes.router);
  const s = await new Promise((z) => { const x = app.listen(0, '127.0.0.1', () => z(x)); }); servers.push(s);
  const base = `http://127.0.0.1:${s.address().port}`;
  return async (url) => { routes.setup({ getEngine: () => e }); const r = await fetch(base + url); const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch { j = null; } return { status: r.status, body: j, text }; };
}
const q = (o) => `/api/channels/rows?${new URLSearchParams(o)}`;
/** a search walked page by page with the awaited ask → {keys, states, totals, pages, failed?} */
async function swalk(call, query, limit, who, max = 40) {
  const keys = [], states = [], totals = [];
  let next = null;
  for (let p = 0; p < max; p++) {
    const o = { q: query, limit: String(limit), who, older: 'wait' };
    if (next) { o.beforeAt = String(next.lastAt); o.beforeKey = next.key; }
    const r = await call(q(o));
    if (r.status !== 200) return { failed: r.status, body: r.body, keys, states };
    for (const row of r.body.rows) keys.push(row.key);
    states.push(r.body.archive ? r.body.archive.state : null); totals.push(r.body.total);
    next = r.body.next;
    if (!next) return { keys, states, totals, pages: p + 1 };
  }
  return { keys, states, totals, pages: max, unended: true };
}
const arch = (i, title = `Made-up archived thread ${i}`, participants = 'userL, userW', at = T0 - DAY - i * 1000) => ({ id: `arch_${i}`, title, participants, lastAt: at });
const coldDirOf = (dataDir) => { for (const rel of fs.readdirSync(dataDir, { recursive: true })) { const p = path.join(dataDir, String(rel)); if (path.basename(p) === 'cold' && fs.statSync(p).isDirectory()) return p; } return null; };
const segFiles = (dir) => fs.readdirSync(dir).filter((n) => /^seg-\d+\.vsc$/.test(n)).sort();

try {
  console.log('① THE STATES: the first ask at once («searching»), the ONE awaited ask («done»), a query nothing matches');
  {
    const ARCH = Array.from({ length: 21 }, (_, i) => arch(i));
    const HOT = [{ id: 'hot_0', title: 'Made-up hot thread 0', lastAt: T0 - 5000 }];
    const w = await world('states', { archive: ARCH, hot: HOT });
    const call = await serve(w.e);
    const first = await call(q({ q: 'made-up', who: 's1' }));
    const a = first.body && first.body.archive;
    ok(first.status === 200 && a && a.state === 'searching' && a.open === true && first.body.rows.length === 1 && first.body.rows[0].key === `${A}/hot_0` && first.body.next === null,
      `the first ask at once: the hot match (${first.body && first.body.rows.map((r) => r.key).join()}), «${a && a.state}», no cursor, the total open`, first.body);
    const later = await call(q({ q: 'made-up', who: 's1', older: 'wait' }));
    const b = later.body && later.body.archive;
    ok(later.status === 200 && b && b.state === 'done' && later.body.rows.length === 22 && later.body.rows.filter((r) => r.older).length === 21 && b.scanned === 3 && b.of === 3 && later.body.total === 22,
      `the awaited ask: the merged page (${later.body && later.body.rows.length} rows, ${later.body && later.body.rows.filter((r) => r.older).length} older), «${b && b.state}», ${b && b.scanned} of ${b && b.of} parts read, total ${later.body && later.body.total}`, b);
    const none = await call(q({ q: 'nothing-like-this', who: 's2', older: 'wait' }));
    ok(none.status === 200 && none.body.rows.length === 0 && none.body.archive.state === 'done' && none.body.next === null, `a query nothing matches: no row, «${none.body && none.body.archive && none.body.archive.state}», no cursor — the only state where «No conversation matches» is drawn`);
    // r9216: the red against THIS unit's road — a copy that never routes a filter to the search over older mail
    const NOSEARCH = anchored(ENG_SRC, '    if (FO.queryOf(args.q)) return searchCold(args, hot, { ready, accounts, n });\n', '', 'a filter never routed to the search');
    const wr = await world('states-red', { archive: ARCH, hot: HOT, eng: MC.load(ENG_REL, NOSEARCH, 'no-search') });
    const fr = await (await serve(wr.e))(q({ q: 'made-up', who: 's1r', older: 'wait' }));
    const ar = fr.body && fr.body.archive;
    ok(fr.status === 200 && !(ar && ar.state), `RED (a copy that never routes a filter to the search): no state of the search at all (${JSON.stringify(ar && { state: ar.state })}) — the older matches never judged`, ar);
  }

  console.log('② THE FILTER\'s PAGES OVER THREADS ALL COLD EQUAL THOSE ALL HOT (a «Re: Fwd:» chain, a doubled space, a rule line)');
  {
    const SUBJ = (i) => (i % 3 === 0 ? `Re: Fwd: Budget review ${i}` : i % 3 === 1 ? `Quarterly  numbers ${i}` : `Plan ==== review ${i}`);
    const T = Array.from({ length: 30 }, (_, i) => arch(i, SUBJ(i)));
    const wc = await world('eq-cold', { archive: T }), wh = await world('eq-hot', { hot: T.map((x) => ({ id: x.id, title: x.title, participants: x.participants, lastAt: x.lastAt })) });
    const cc = await serve(wc.e), ch = await serve(wh.e);
    const bad = [], seen = [];
    for (const query of ['re: budget', 'quarterly numbers', 'plan review', 'review 1']) {
      for (const limit of [4, 7]) {
        const a = await swalk(cc, query, limit, `eq-${limit}`), b = await swalk(ch, query, limit, `eqh-${limit}`);
        seen.push(`${query}/${limit}: ${b.keys.length}`);
        if (a.failed || b.failed || a.unended || JSON.stringify(a.keys) !== JSON.stringify(b.keys) || new Set(a.keys).size !== a.keys.length || !b.keys.length) bad.push({ query, limit, cold: a.keys.slice(0, 6), hot: b.keys.slice(0, 6), states: a.states, failed: a.failed || b.failed });
      }
    }
    ok(!bad.length, `4 queries × pages of 4 and 7: the cold walks equal the hot walks key for key (${seen.join(' · ')})`, bad.slice(0, 2));
    // r9216: the red against THIS unit's road — a copy whose cold judge reads the raw title (not the hot list's own judge)
    const RAWJUDGE = anchored(ENG_SRC, '      const judge = (row, acctId) => { const rec = byId.get(acctId); return !!rec && matches(rec, coldEntryOf(rec, row)); };', '      const judge = (row) => String(row.title || \'\').toLowerCase().includes(S.s);', 'a cold judge of its own');
    const wcr = await world('eq-cold-red', { archive: T, eng: MC.load(ENG_REL, RAWJUDGE, 'raw-judge') }), ccr = await serve(wcr.e);
    const rel = [];
    for (const query of ['re: budget', 'quarterly numbers', 'plan review']) { const a = await swalk(ccr, query, 7, `eqr-${query}`), b = await swalk(ch, query, 7, `eqhr-${query}`); rel.push(`${query}: ${a.keys.length} of ${b.keys.length}`); }
    ok(rel.every((x) => /: (\d+) of (\d+)$/.test(x) && Number(x.match(/: (\d+) of/)[1]) < Number(x.match(/of (\d+)$/)[1])), `RED (a copy whose cold judge reads the raw title): ${rel.join(' · ')} — the cold pages miss what the hot pages hold`);
  }

  console.log('③ THE EARLY STOP COUNTS JUDGED ROWS: a name in six newer threads\' participants only, three title matches below');
  {
    const T = [...Array.from({ length: 6 }, (_, i) => arch(i, `Weekly notes ${i}`, 'userL, Zorvex Smith')), ...Array.from({ length: 3 }, (_, i) => arch(6 + i, `Zorvex launch ${i}`)), ...Array.from({ length: 12 }, (_, i) => arch(9 + i))];
    const w = await world('stop', { archive: T });
    const r = await (await serve(w.e))(q({ q: 'zorvex', limit: '3', who: 'st', older: 'wait' }));
    const keys = r.body ? r.body.rows.map((x) => x.key.slice(A.length + 1)) : [];
    ok(r.status === 200 && keys.join() === 'arch_6,arch_7,arch_8' && r.body.archive.state === 'done', `the page holds the three title matches (${keys.join()}), «${r.body && r.body.archive.state}» — the six participants-only threads judged and refused`);
    const NOJUDGE = anchored(ENG_SRC, '      const judge = (row, acctId) => { const rec = byId.get(acctId); return !!rec && matches(rec, coldEntryOf(rec, row)); };\n', '      const judge = (row, acctId) => !!byId.get(acctId);\n', 'a judge that takes every candidate');
    const wr = await world('stop-red', { archive: T, eng: MC.load(ENG_REL, NOJUDGE, 'no-judge') });
    const rr = await (await serve(wr.e))(q({ q: 'zorvex', limit: '3', who: 'st', older: 'wait' }));
    const rk = rr.body ? rr.body.rows.map((x) => x.key.slice(A.length + 1)) : [];
    ok(rk.join() !== 'arch_6,arch_7,arch_8' && rk.some((k) => Number(k.slice(5)) < 6), `RED (a copy whose judge takes every candidate): the page shows ${rk.join()} — participants-only threads`);
  }

  console.log('④ NOT READ IS NEVER EMPTY: a torn segment counted and marked; a failed read counted, nothing marked');
  {
    const T = Array.from({ length: 21 }, (_, i) => arch(i));
    const w = await world('torn', { archive: T });
    const dir = coldDirOf(w.dataDir), segs = segFiles(dir);
    fs.rmSync(path.join(dir, segs[1]));
    const r = await (await serve(w.e))(q({ q: 'made-up', who: 'tn', older: 'wait' }));
    for (let k = 0; k < 40 && !w.e.store.cold.verdictOf(A).torn.length; k++) await new Promise((z) => setTimeout(z, 25));   // the mark's manifest write, chained behind the landings (bounded)
    const v = w.e.store.cold.verdictOf(A);
    ok(r.status === 200 && r.body.archive.state === 'unread' && r.body.archive.parts === 1 && r.body.archive.of === 3 && r.body.rows.length === 14 && v.torn.length === 1,
      `a torn segment (${segs[1]}, its folder standing): «${r.body && r.body.archive.state}», ${r.body && r.body.archive.parts} of ${r.body && r.body.archive.of} parts not searched, the other ${r.body && r.body.rows.length} rows shown, marked torn as the build marks it (${JSON.stringify(v.torn.map((t) => t.reason))})`, r.body && r.body.archive);
    const w2 = await world('failed', { archive: T });
    const dir2 = coldDirOf(w2.dataDir), segs2 = segFiles(dir2);
    fs.rmSync(path.join(dir2, segs2[2])); fs.mkdirSync(path.join(dir2, segs2[2]));   // a name that is no file: the read fails (no verdict on the bytes)
    const r2 = await (await serve(w2.e))(q({ q: 'made-up', who: 'fl', older: 'wait' }));
    ok(r2.status === 200 && r2.body.archive.state === 'unread' && r2.body.archive.parts === 1 && r2.body.rows.length === 14 && !!r2.body.next && w2.e.store.cold.verdictOf(A).torn.length === 0,
      `a failed read of one segment (the oldest): «${r2.body && r2.body.archive.state}», counted (${r2.body && r2.body.archive.parts}), the ${r2.body && r2.body.rows.length} rows above it shown, the page cut at its top (a cursor: ${!!(r2.body && r2.body.next)} — r9038 MUST 2), NOTHING marked torn`);
    // ④b: the same archive, its segment marked torn by the search above — a later scan stopped by its bound (PERSON_MS at nought here)
    const overLeg = async (tag, eng) => {
      const wo = await world(tag, { archive: T, eng });
      const dirO = coldDirOf(wo.dataDir); fs.rmSync(path.join(dirO, segFiles(dirO)[1]));
      const callO = await serve(wo.e);
      await callO(q({ q: 'made-up', who: 'ob1', older: 'wait' }));   // marks it torn
      const was = CD.PERSON_MS; let ro;
      try { CD.PERSON_MS = 0; ro = await callO(q({ q: 'thread', who: 'ob2', older: 'wait' })); } finally { CD.PERSON_MS = was; }
      return ro.body && ro.body.archive;
    };
    const ob = await overLeg('torn-over');
    ok(!!ob && ob.state === 'over' && ob.parts === 1 && ob.open === true, `④b a scan stopped by its bound after a segment was marked torn: «${ob && ob.state}» with ${ob && ob.parts} part counted beside it (the panel says both)`, ob);
    const PARTSWIN = anchored(ENG_SRC, "r.failed ? 'unread' : r.state === 'over' ? 'over' : parts > 0 || notSearched > 0 ? 'unread' : r.state;", "r.failed || parts > 0 ? 'unread' : notSearched > 0 && r.state === 'done' ? 'unread' : r.state;", 'a counted part overrides «over»');
    const obr = await overLeg('torn-over-red', MC.load(ENG_REL, PARTSWIN, 'parts-win'));
    ok(!!obr && obr.state === 'unread', `RED (a copy where a counted part overrides «over»): «${obr && obr.state}» — «further down as you scroll» never said once a segment was torn`, obr);
    // r9216: the red against THIS unit's road — a copy that counts no part not read
    const NOPARTS = anchored(ENG_SRC, '    const parts = (r.unread || 0) + (r.label.unread || 0);', '    const parts = 0;', 'a part not read never counted');
    const w3 = await world('torn-red', { archive: T, eng: MC.load(ENG_REL, NOPARTS, 'no-parts') });
    const dir3 = coldDirOf(w3.dataDir); fs.rmSync(path.join(dir3, segFiles(dir3)[1]));
    const r3 = await (await serve(w3.e))(q({ q: 'made-up', who: 'tnr', older: 'wait' }));
    ok(r3.status === 200 && r3.body.archive.state === 'done' && !r3.body.archive.parts, `RED (a copy that counts no part not read): «${r3.body && r3.body.archive.state}» over a torn segment — empty where it was not read`, r3.body && r3.body.archive);
  }

  console.log('⑤ THE FOLDER ABSENT tears nothing — the search, a list page, a ready; the folder back, «done» whole');
  {
    const T = Array.from({ length: 14 }, (_, i) => arch(i));
    const w = await world('nofolder', { archive: T });
    const call = await serve(w.e);
    const dir = coldDirOf(w.dataDir), aside = dir + '.aside';
    fs.renameSync(dir, aside);
    const r = await call(q({ q: 'made-up', who: 'nf1', older: 'wait' }));
    const p = await call(q({ limit: '10' }));
    const v = w.e.store.cold.verdictOf(A);
    ok(r.status === 200 && r.body.archive.state === 'unread' && r.body.archive.parts === 1 && r.body.archive.of === 2 && r.body.rows.length === 0 && !!r.body.next && v.torn.length === 0 && !fs.existsSync(dir),
      `the folder away: the search «${r.body && r.body.archive.state}» — its first part not read ends the page at its top (${r.body && r.body.archive.parts} of ${r.body && r.body.archive.of} parts counted, the rest below the cut, a cursor: ${!!(r.body && r.body.next)}), no segment marked torn, the folder not made again`, { s: r.body && r.body.archive, torn: v.torn });
    ok(p.status === 200 && p.body.archive && p.body.archive.unread > 0 && w.e.store.cold.verdictOf(A).torn.length === 0, `a list page with the folder away: ${p.body && p.body.archive && p.body.archive.unread} lines counted unread, no segment marked torn (C4a's page tear met the folder first)`);
    await w.e.store.cold.forgetMemory(A);
    let refused = null;
    try { await w.e.store.cold.ready(A, { check: { next: 2 }, owner: CD.ownerOf(w.rec()), linkedAt: T0 }); } catch (e) { refused = e.code; }
    ok(refused === 'archive-unreadable' && !fs.existsSync(dir), `a ready with the folder away and the record's next 2: no LOST manifest made (${refused}), the folder not made`);
    fs.renameSync(aside, dir);
    await w.e.store.cold.ready(A, { check: { next: 2 }, owner: CD.ownerOf(w.rec()), linkedAt: T0 });
    const back = await call(q({ q: 'made-up', who: 'nf2', older: 'wait' }));
    ok(back.status === 200 && back.body.archive.state === 'done' && back.body.rows.length === 14, `the folder back: «${back.body && back.body.archive.state}», all ${back.body && back.body.rows.length} rows`);
  }

  console.log('⑥ A NEWER ASK OF THE SAME REQUESTER SUPERSEDES the older scan');
  {
    const T = Array.from({ length: 70 }, (_, i) => arch(i));
    const leg = async (tag, eng) => {
      const w = await world(tag, { archive: T, eng });
      const a1 = { view: 'all', q: 'made-up', who: 'same', older: 'wait', limit: 200 };
      const c1 = w.e.rowsCold(a1, w.e.rows(a1));
      const a2 = { view: 'all', q: 'thread 1', who: 'same', older: '', limit: 200 };
      const c2 = w.e.rowsCold(a2, w.e.rows(a2));
      const r1 = await w.e.rowsMerged(c1);
      const c3 = w.e.rowsCold({ ...a2, older: 'wait' }, w.e.rows(a2));
      const r2 = c3.search ? await w.e.rowsMerged(c3) : c3.answer;
      return { s1: r1.archive, s2: r2.archive, first2: c2.answer && c2.answer.archive && c2.answer.archive.state, rows2: r2.rows.length };
    };
    const r = await leg('supersede');
    ok(r.s1.state === 'over' && r.s1.scanned === 0 && r.first2 === 'searching' && r.s2.state === 'done', `the older scan «${r.s1.state}» (${r.s1.scanned} parts judged: stopped between segments), the newer «${r.first2}» then «${r.s2.state}» with ${r.rows2} rows`, r);
    const NOSUP = anchored(ENG_SRC, 'superseded: () => S.superseded,', 'superseded: () => false,', 'a scan that never reads «superseded»');
    const rr = await leg('supersede-red', MC.load(ENG_REL, NOSUP, 'no-supersede'));
    ok(rr.s1.state === 'done', `RED (a copy that never reads «superseded»): the older scan runs on to «${rr.s1.state}» (${rr.s1.scanned} of ${rr.s1.of} parts)`);
  }

  console.log('⑦ THE BOUNDS: four scans run, the rest wait their turn (sixteen at most), then «busy» at once');
  {
    const T = Array.from({ length: 70 }, (_, i) => arch(i));
    const leg7 = async (tag, eng) => {
      const w = await world(tag, { archive: T, eng });
      const ask = (who, older) => { const a = { view: 'all', q: 'made-up', who, older: older ? 'wait' : '', limit: 200 }; return w.e.rowsCold(a, w.e.rows(a)); };
      const running = [1, 2, 3, 4].map((k) => ask(`b${k}`, true));
      const fifth = ask('b5', false);
      const st1 = w.e.searchStats();
      const waiting = Array.from({ length: 15 }, (_, k) => ask(`w${k}`, false));
      const st2 = w.e.searchStats();
      const over = ask('w-over', false);
      const st3 = w.e.searchStats();
      const ends = await Promise.all(running.map((c) => (c.search ? w.e.rowsMerged(c) : c.answer)));
      const c5 = ask('b5', true);
      const r5 = c5.search ? await w.e.rowsMerged(c5) : c5.answer;
      return { running: running.every((c) => c.search), fifth: fifth.answer ? fifth.answer.archive.state : 'scan', st1, waiting: waiting.every((c) => c.answer && c.answer.archive.state === 'busy'), st2, over: over.answer ? over.answer.archive.state : 'scan', st3, ends: ends.every((r) => r.archive && r.archive.state === 'done'), r5: r5.archive.state, rows5: r5.rows.length };
    };
    const r = await leg7('bounds');
    ok(r.running && r.fifth === 'busy' && r.st1.running === 4 && r.st1.waiting === 1 && r.waiting && r.st2.waiting === 16 && r.over === 'busy' && r.st3.waiting === 16,
      `four run (${r.st1.running}), the fifth waits («${r.fifth}», ${r.st1.waiting} waiting), sixteen wait at most (${r.st2.waiting}), the next «busy» at once (still ${r.st3.waiting} waiting)`, r);
    ok(r.ends && r.r5 === 'done' && r.rows5 === 70, `the four end «done»; the fifth runs in its turn: «${r.r5}», ${r.rows5} rows`);
    // r9216: each bound with a red of its own
    const FIVE = anchored(ENG_SRC, '  const SCANS_MAX = 4;', '  const SCANS_MAX = 5;', 'five scans run at once');
    const r5r = await leg7('bounds-red-run', MC.load(ENG_REL, FIVE, 'five-run'));
    ok(r5r.st1.running === 5 && r5r.fifth === 'searching', `RED (a copy that runs five at once): ${r5r.st1.running} run, the fifth never waits («${r5r.fifth}» at once)`, r5r.st1);
    const SEVENTEEN = anchored(ENG_SRC, '  const SCAN_WAIT_MAX = 16;', '  const SCAN_WAIT_MAX = 17;', 'seventeen wait');
    const r17 = await leg7('bounds-red-wait', MC.load(ENG_REL, SEVENTEEN, 'seventeen-wait'));
    ok(r17.over === 'busy' && r17.st3.waiting === 17, `RED (a copy where seventeen wait): the next one queued too (${r17.st3.waiting} waiting) — «busy» comes one later`, r17.st3);
  }

  console.log('⑧ THE READS COUNTED: a common word reads fewer segments than the archive holds; a rare word reads them all');
  {
    const T = Array.from({ length: 70 }, (_, i) => arch(i, i === 66 ? 'Made-up zephyrine notes' : `Made-up archived thread ${i}`));
    const w = await world('reads', { archive: T });
    const call = await serve(w.e);
    const c = await call(q({ q: 'archived', limit: '3', who: 'rd1', older: 'wait' }));
    const r = await call(q({ q: 'zephyrine', limit: '3', who: 'rd2', older: 'wait' }));
    ok(c.body.archive.scanned < c.body.archive.of && c.body.rows.length === 3 && r.body.archive.scanned === r.body.archive.of && r.body.rows.length === 1,
      `a common word's first page: ${c.body.archive.scanned} of ${c.body.archive.of} segments read; a rare word: ${r.body.archive.scanned} of ${r.body.archive.of} (${r.body.rows.length} row)`);
  }

  console.log('⑨ A LABEL MATCH: every thread of the account matches — no segment scanned');
  {
    const T = Array.from({ length: 14 }, (_, i) => arch(i));
    const w = await world('label', { archive: T });
    await w.e.store.adapters.update(() => { w.rec().label = 'Zylo Mail'; });
    const r = await (await serve(w.e))(q({ q: 'zylo', limit: '5', who: 'lb', older: 'wait' }));
    ok(r.status === 200 && r.body.rows.length === 5 && r.body.rows.every((x) => x.older) && r.body.archive.of === 0 && r.body.archive.state === 'done' && !!r.body.next,
      `«zylo» matches the account's label: ${r.body && r.body.rows.length} older rows by the keyed read, ${r.body && r.body.archive.of} segments scanned, «${r.body && r.body.archive.state}», a cursor on`);
    // r9216: the label road's red — a copy that scans the label account's segments like any other
    const NOLABEL = anchored(ENG_SRC, '      const label = recs.filter((rec) => FO.textMatches([rec.label || rec.id], S.s)), scan = recs.filter((rec) => !label.includes(rec));', '      const label = [], scan = recs;', 'no label road');
    const wl = await world('label-red', { archive: T, eng: MC.load(ENG_REL, NOLABEL, 'no-label') });
    await wl.e.store.adapters.update(() => { wl.rec().label = 'Zylo Mail'; });
    const rl = await (await serve(wl.e))(q({ q: 'zylo', limit: '5', who: 'lbr', older: 'wait' }));
    ok(rl.status === 200 && rl.body.archive.of > 0 && rl.body.rows.length === 0, `RED (a copy with no label road): ${rl.body && rl.body.archive.of} segments scanned, ${rl.body && rl.body.rows.length} rows — every thread of the account missed`, rl.body && rl.body.archive);
  }

  console.log('⑩ AN UNLISTED HOT ROW hides its older copy from the search too');
  {
    const T = Array.from({ length: 7 }, (_, i) => arch(i));
    const w = await world('unlisted', { archive: T, hot: [{ id: 'arch_3', title: 'Made-up archived thread 3', lastAt: T0 - DAY - 3000, unlisted: true }] });
    const r = await (await serve(w.e))(q({ q: 'made-up', who: 'ul', older: 'wait' }));
    const keys = r.body ? r.body.rows.map((x) => x.key) : [];
    ok(r.status === 200 && keys.length === 6 && !keys.includes(`${A}/arch_3`), `the search shows ${keys.length} rows — never arch_3 (its hot row unlisted, its older copy shadowed)`);
    // r9216: its red lives where its law lives — test-channel-cold-store «C4b ⑩'s law at the store» (a copy whose scan reads a shadowed
    // copy); the merge's own filter (no older row whose key is hot) is a belt behind that shadow and cannot go red while it holds
  }

  console.log('⑪ ONE STATUS BY CODE at the route');
  {
    const w = await world('status', { cold: false });
    const view = (code) => new Proxy(w.e, { get: (t, k) => (k === 'rowsCold' ? () => ({ plan: {} }) : k === 'rowsMerged' ? async () => ({ ok: false, code, error: 'made-up' }) : t[k]) });
    const got = [];
    for (const code of ['not-found', 'bad-request', 'archive-unreadable']) got.push((await (await serve(view(code)))('/api/channels/rows')).status);
    ok(got.join() === '404,400,503', `the merged answer refused by not-found / bad-request / an archive code: ${got.join(' / ')} — the codes the first rows() answers with`);
    // r9216: its red — a copy of the route whose merged refusal answers 503 for every code
    const ROUTES_SRC = fs.readFileSync(path.join(REPO, ROUTES_REL), 'utf8');
    const ALL503 = anchored(ROUTES_SRC, "res.status(r.status || (r.code === 'not-found' ? 404 : r.code === 'bad-request' ? 400 : 503))", 'res.status(r.status || 503)', 'every refusal 503');
    const R503 = MC.load(ROUTES_REL, ALL503, 'all-503');
    const gotr = [];
    for (const code of ['not-found', 'bad-request', 'archive-unreadable']) gotr.push((await (await serve(view(code), R503))('/api/channels/rows')).status);
    ok(gotr.join() === '503,503,503', `RED (a copy of the route: every merged refusal 503): ${gotr.join(' / ')}`);
  }

  console.log('⑫ ONE STUCK READ answers the hot rows (C4a\'s round, should 2)');
  {
    const T = Array.from({ length: 7 }, (_, i) => arch(i));
    const HOT = [{ id: 'hot_a', title: 'Made-up hot a', lastAt: T0 - 1000 }, { id: 'hot_b', title: 'Made-up hot b', lastAt: T0 - 2000 }, { id: 'hot_c', title: 'Made-up hot c', lastAt: T0 - DAY - 500 }];
    const leg = async (tag, eng) => {
      const w = await world(tag, { archive: T, hot: HOT, eng });
      w.e.store.cold.linesAt = async () => { throw Object.assign(new Error('made-up failure'), { code: 'archive-unreadable' }); };
      return (await serve(w.e))(q({ limit: '5' }));
    };
    const r = await leg('stuck');
    const keys = r.body && r.body.rows ? r.body.rows.map((x) => x.key.slice(A.length + 1)) : [];
    const acc = r.body && r.body.archive && r.body.archive.accounts && r.body.archive.accounts[0];
    ok(r.status === 200 && keys.join() === 'hot_a,hot_b' && acc && acc.state === 'failed' && acc.code === 'archive-unreadable' && !!r.body.next,
      `a page whose older lines cannot be read: ${r.status}, the hot rows above the newest untried older time (${keys.join()}), the account «${acc && acc.state}» (${acc && acc.code}), a cursor on`);
    const REF = anchored(ENG_SRC, "      return stuckPage(plan, code);   // C4b (C4a's round, should 2): ONE stuck read no longer refuses the page\n", '      return { ...ChannelsColdDoors.refusal(code), archive: { accounts: plan.accounts } };\n', 'the release\'s refusal');
    const rr = await leg('stuck-red', MC.load(ENG_REL, REF, 'refused'));
    ok(rr.status === 503, `RED (a copy with the release's refusal): ${rr.status}, no row`);
  }

  console.log('⑬ A SEARCH HIT IN AN OLDER THREAD answers its older title');
  {
    const T = [{ id: 'fake-poll-archived-chat', title: 'Made-up older chat', participants: 'userL, Brook', lastAt: T0 - DAY }];
    const leg = async (tag, eng) => { const w = await world(tag, { archive: T, eng }); const r = await w.e.searchVendor(A, 'budget'); return { r, hit: r && r.ok ? r.hits.find((h) => h.convId === 'fake-poll-archived-chat') : null }; };
    const { r, hit } = await leg('hits');
    ok(!!hit && hit.known === 'archived' && hit.title === 'Made-up older chat', `the vendor's hit in the archived thread: known «${hit && hit.known}», title «${hit && hit.title}»`, r && !r.ok ? r : undefined);
    const NOTITLE = anchored(ENG_SRC, '    await coldTitles(rec, sc, hits);   // B-f37d C4b: a hit in an older thread answers its older title\n', '', 'no older titles');
    const red = await leg('hits-red', MC.load(ENG_REL, NOTITLE, 'no-titles'));
    ok(!!red.hit && red.hit.known === false, `RED (a copy with no older titles): known ${red.hit && red.hit.known} — «A conversation not yet synced»`);
  }

  console.log('⑭ THE WORDS: every new key of the panel in zh and ja');
  {
    const dict = (f) => { const t = fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\\'/g, "'"); const out = {}; for (const m of t.matchAll(/^\s+"((?:[^"\\]|\\.)*)": "((?:[^"\\]|\\.)*)",/gm)) out[JSON.parse(`"${m[1]}"`)] = JSON.parse(`"${m[2]}"`); return out; };
    const zh = dict('src/lib/i18n-zh.js'), ja = dict('src/lib/i18n-ja.js');
    const KEYS = ['Searching older mail…', 'Part of the older mail could not be searched ({n} of {m} parts)', 'Older mail further down is searched as you scroll', 'Many searches are running — older mail is searched when one ends', '{n}+ more in All'];
    const panel = fs.readFileSync(path.join(REPO, 'src/lib/channels-panel.js'), 'utf8');
    const miss = KEYS.filter((k) => !zh[k] || !ja[k] || !panel.includes(`t('${k}'`) || (/\{n\}/.test(k) && (!zh[k].includes('{n}') || !ja[k].includes('{n}'))));
    ok(!miss.length, `${KEYS.length} keys drawn by the panel, each in zh and ja with its placeholders`, miss);
    // r9038 (a): no state stands with nothing left that can change it — the panel asks again while the answer says searching or busy (or failed)
    ok(/let pause = SEARCH_REASK_MS;\n\s+for \(;;\) \{\n\s+const gen2 = store\.gen;\n\s+const later = await fetchJson\(url\(\{ \.\.\.qs, older: 'wait' \}\)\);/.test(panel) && /if \(st !== 'searching' && st !== 'busy' && st !== 'failed'\) break;/.test(panel) && /const SEARCH_REASK_MS = 2000, SEARCH_REASK_MAX_MS = 30000;/.test(panel),
      'PIN (r9038 (a)): the panel asks again while its answer says «searching» or «busy» or the ask failed (a pause from 2 s doubled to at most 30 s) — the browser suite\'s busy scene reads it at a turn waited past its bound', null);
    // r9156 (2): a re-read of the same words in flight is remembered and asked once more; (4) an answer with no archive ends the loop
    const pin2 = (src) => /if \(name === 'search' && !more && q === searchQ\) searchAgain = true; return; \}/.test(src) && /if \(name === 'search' && !more && searchAgain && searchQ === q && c\.isConnected\) \{ searchAgain = false; readList\('search', \{ q \}\)/.test(src);
    const pin4 = (src) => /if \(later && !later\.error && !later\.archive\) break;/.test(src);
    const DROPS = panel.replace(/if \(reading\.has\(name\) && !\(name === 'search' && !more && q !== searchQ\)\) \{[^\n]*\n/, "if (reading.has(name) && !(name === 'search' && !more && q !== searchQ)) return;\n");
    ok(pin2(panel) && pin4(panel) && !pin2(DROPS), `PIN (r9156 (2), (4)): a re-read of the same words arriving in flight is remembered and asked once more when the read ends; an answer with no archive ends the ask-again loop. RED (the pin over today's guard, a re-read dropped in flight): ${pin2(DROPS)}`, null);
    // the chrome suite's no-match pictures (26, 27): a hub with no group and no attention row drew «No groups yet» over a search that found nothing
    ok(/const hint = groupsPausedNow \|\| pausedNow \? 'paused' : !rows\.length && !q\.trim\(\) \? 'none' : /.test(panel) && /\} else if \(hint === 'none'\) \{/.test(panel), 'PIN: «No groups yet» is drawn with no query only — a search that found nothing says «No conversation matches» with no group and no attention row too', null);
  }

  console.log('⑮ r8898 (1): a mail account\'s archive and an agent with no visible reach — no count, no mark, whatever the directory switches say');
  {
    const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' }, SPEC = { kind: 'agent', id: 'agent-1', name: 'Worker' };
    const w = await world('no-reach', { archive: Array.from({ length: 9 }, (_, i) => arch(i)), hot: [{ id: 'hot_0', title: 'Made-up hot thread 0', lastAt: T0 - 1000 }] });
    const got = [];
    for (const dir of [{ groups: false, singles: false }, { groups: false, singles: true }, { groups: true, singles: true }]) {
      const set = await w.e.setAgentDirectory(A, dir);
      const l = w.e.listFor(AG, {});
      got.push({ dir, set: !!(set && set.ok), archive: l && 'archive' in l ? l.archive : null, listed: ((l && l.conversations) || []).length });
    }
    ok(got.every((r) => r.set && r.archive === null), `no visible reach of its own — the directory off / single chats on / both on: no archive key in the agent's list (${got.map((r) => `${JSON.stringify(r.dir)} → ${r.archive === null ? 'none' : JSON.stringify(r.archive)}, ${r.listed} listed`).join(' · ')})`, got);
    const ga = await w.e.setGrain(A, { kind: 'account' }, { access: [{ principal: SPEC, authority: 'draft' }] });
    const seen = w.e.listFor(AG, {});
    ok(!!(ga && ga.ok) && !!seen.archive && seen.archive.rows === 9, `CONTROL: the same account, its grain visible to the agent, says its older threads (${JSON.stringify(seen.archive)}) — a count that leaked would be seen`);
  }
  console.log('⑯ r9038 MUST 1: two archived accounts in scope, one never searched — never «done»');
  {
    const T = Array.from({ length: 14 }, (_, i) => arch(i));
    const leg16 = async (tag, eng) => {
      const w = await world(tag, { archive: T, eng });
      const push = () => w.e.adapterRecords().adapters.find((r) => r.id === 'fake-push');
      await w.e.store.adapters.update(() => { const r = push(); r.identity = { email: 'push@example.invalid' }; r.linkedAt = T0; });
      // fake-push's archive landed by the store's own road, its record named — but the doors never asked: «pending» at the first list
      await w.e.store.cold.ready('fake-push', { owner: CD.ownerOf(push()), linkedAt: T0 });
      await w.e.store.cold.land('fake-push', [0, 1, 2].map((i) => ({ id: `push_${i}`, title: `Pushed-only thread ${i}`, participants: 'userL, userW', lastAt: T0 - DAY - 500 - i * 1000 })));
      await w.e.store.cold.settled('fake-push');
      await w.e.store.adapters.update(() => { push().archive = { next: 1, rows: 3 }; });
      const call = await serve(w.e);
      const r = await call(q({ q: 'pushed-only', who: 'mx', older: 'wait' }));
      const a = r.body && r.body.archive;
      const first = { status: r.status, state: a && a.state, unreadAccts: a && a.accountsUnread, open: a && a.open, rows: r.body && r.body.rows ? r.body.rows.length : -1, push: a && (a.accounts || []).find((x) => x.id === 'fake-push') };
      // r9156 (1): the list kicked fake-push's read — it becomes ready; the SAME words asked again inside the thirty seconds
      for (let k = 0; k < 200 && w.e.coldDoors.coldState(push()).state !== 'ready'; k++) await new Promise((z) => setTimeout(z, 25));
      const nowReady = w.e.coldDoors.coldState(push()).state;
      const r2 = await call(q({ q: 'pushed-only', who: 'mx', older: 'wait' }));
      const a2 = r2.body && r2.body.archive;
      const again = { nowReady, state: a2 && a2.state, unreadAccts: a2 && a2.accountsUnread, rows: r2.body && r2.body.rows ? r2.body.rows.map((x) => x.key) : [], push: a2 && (a2.accounts || []).find((x) => x.id === 'fake-push') };
      return { ...first, again };
    };
    const r = await leg16('mixed');
    ok(r.again.nowReady === 'ready' && r.again.state === 'done' && !r.again.unreadAccts && r.again.rows.length === 3 && r.again.rows.every((k) => k.startsWith('fake-push/')) && r.again.push && r.again.push.state === 'ready',
      `r9156 (1): fake-push's archive became ready; the same words asked again inside the thirty seconds: «${r.again.state}», its ${r.again.rows.length} matches there offered, its «being read» gone (${r.again.push && r.again.push.state})`, r.again);
    const JOINS = anchored(ENG_SRC, "    if (S && S.readyKey !== readyNow) { if (!S.ended) { S.superseded = true; dropQueued(S); } searches.delete(key); S = null; }\n", '', 'today\'s join of the ended scan');
    const rj = await leg16('mixed-join-red', MC.load(ENG_REL, JOINS, 'joins-frozen'));
    ok(rj.again.nowReady === 'ready' && rj.again.state === 'unread' && rj.again.rows.length === 0, `RED (today's join of the ended scan): «${rj.again.state}», ${rj.again.rows.length} matches, fake-push still said «${rj.again.push && rj.again.push.state}» — nothing left that can change it`, rj.again);
    ok(r.status === 200 && r.state === 'unread' && r.unreadAccts === 1 && r.open === true && r.rows === 0 && r.push && r.push.state !== 'ready', `fake-poll ready and searched, fake-push «${r.push && r.push.state}» never searched: «${r.state}», ${r.unreadAccts} account counted, the count open — never «done» (no «No conversation matches» over mail nobody searched)`, r);
    const SCANONLY = anchored(ENG_SRC, "const notSearched = (S.accounts || []).filter((a) => a && a.state !== 'ready').length;", 'const notSearched = 0;', 'the state made from the scan alone');
    const rr = await leg16('mixed-red', MC.load(ENG_REL, SCANONLY, 'scan-alone'));
    ok(rr.state === 'done' && rr.open === false, `RED (a copy that makes the state from the scan alone): «${rr.state}», the count closed — the no-match sentence's state over an account nobody searched`, rr);
  }

  /** scans HELD: every scan of this engine waits for the gate before its first segment (as the browser suite's preload holds them) */
  const holdScans = (w) => { let open; const gate = new Promise((z) => { open = z; }); const real = w.e.store.cold.scanSteps; w.e.store.cold.scanSteps = async (...x) => { await gate; return real(...x); }; return () => { open(); }; };
  const askOf = (w) => (who, older) => { const a = { view: 'all', q: 'made-up', who, older: older ? 'wait' : '', limit: 200 }; return w.e.rowsCold(a, w.e.rows(a)); };

  console.log('⑰ r9038 (c): a requester that went away frees its scan still waiting');
  {
    const T = Array.from({ length: 21 }, (_, i) => arch(i));
    const leg17 = async (tag, eng) => {
      const w = await world(tag, { archive: T, eng });
      const lift = holdScans(w), ask = askOf(w);
      const running = [1, 2, 3, 4].map((k) => ask(`g${k}`, true));
      ask('g5', false);   // the fifth waits its turn
      const c5 = ask('g5', true), before = w.e.searchStats().waiting;
      const r5 = c5.search ? await w.e.rowsMerged(c5, { left: Promise.resolve() }) : c5.answer;   // its page closed before the answer
      const after = w.e.searchStats().waiting;
      lift(); await Promise.all(running.map((c) => w.e.rowsMerged(c)));
      return { before, after, answered: !!(r5 && r5.archive) };
    };
    const r = await leg17('left');
    ok(r.before === 1 && r.after === 0 && !r.answered, `the fifth scan waiting (${r.before}); its awaited ask's connection closed: out of the queue at once (${r.after} waiting) — the slot never held to its bound; no answer computed for the closed socket (r9156 (5))`, r);
    const DEAF = anchored(ENG_SRC, '    if (gone) { searchLeft(S); return', '    if (gone) { return', 'an awaited ask that never hears its requester leave');
    const rr = await leg17('left-red', MC.load(ENG_REL, DEAF, 'deaf'));
    ok(rr.after === 1, `RED (a copy whose awaited ask never hears its requester leave): the wait slot held (${rr.after} waiting)`, rr);
  }

  console.log('⑱ the queued scan\'s bound ends it «busy»; the same words asked again start a new scan (r9038\'s should, taken)');
  {
    const T = Array.from({ length: 21 }, (_, i) => arch(i));
    const leg18 = async (tag, eng) => {
      const w = await world(tag, { archive: T, eng });
      const lift = holdScans(w), ask = askOf(w), was = CD.PERSON_MS;
      let expired, again;
      try {
        CD.PERSON_MS = 150;   // the product's 20 s, shortened in this process
        const running = [1, 2, 3, 4].map((k) => ask(`h${k}`, true));
        ask('h5', false);
        const c5 = ask('h5', true);
        expired = c5.search ? await w.e.rowsMerged(c5) : c5.answer;   // its turn never came within its bound
        lift(); await Promise.all(running.map((c) => w.e.rowsMerged(c)));
        CD.PERSON_MS = was;
        const c5b = ask('h5', true);   // the same words asked again (the panel's re-ask)
        again = c5b.search ? await w.e.rowsMerged(c5b) : c5b.answer;
      } finally { CD.PERSON_MS = was; lift(); }
      return { expired: expired && expired.archive && expired.archive.state, again: again && again.archive && again.archive.state, rows: again && again.rows ? again.rows.length : 0 };
    };
    const r = await leg18('reask');
    ok(r.expired === 'busy' && r.again === 'done' && r.rows === 21, `a turn waited past its bound: «${r.expired}»; the same words asked again: a new scan, «${r.again}» with ${r.rows} rows`, r);
    const JOINS = anchored(ENG_SRC, "    if (S && (S.superseded || (S.ended && S.result && S.result.never))) { if (!S.ended) S.superseded = true; searches.delete(key); S = null; }\n", '', 'a re-ask that joins the ended scan');
    const rr = await leg18('reask-red', MC.load(ENG_REL, JOINS, 'joins-ended'));
    ok(rr.again === 'busy', `RED (a copy whose re-ask joins the ended scan): «${rr.again}» again — nothing left that can change it`, rr);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  for (const s of servers) { try { s.close(); } catch { } }
  await Promise.all(stores.map(async (e) => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } }));
}
report();
