#!/usr/bin/env node
// test-usage-shape-off-loop — record 3128's named hole (lane hub-loop-stalls, 主开发 r8892 (4) / r8906 / r8910): a paired machine's
// usage batch no longer reads its month's ledger file SYNCHRONOUSLY on the hub's main loop to judge its shape, and a file nobody
// read is never «in shape». FAST, in-process: the real UsageHistory over a ledger folder of the suite's own (made-up rows), every
// synchronous open and read of the month's shard COUNTED on this thread (fs patched in this process only) and the asynchronous ones
// counted apart; a failure or a hold placed on the shard's asynchronous reads by the same patch (no mount, no load).
//   ① NOT READ IS NEVER IN SHAPE (leads the unit, 主开发 r8906): a shard whose sample cannot be read (EIO placed) — the month WAITS,
//      unacked with its code, said once in the journal by month and machine id, said in the window; RED: the release's verdict of
//      the same shard (a copy with its catch) answers {ok: true}
//   ② A FIRST BATCH AFTER A START makes NO synchronous read of the shard on the loop — the sample and the index read off it — the
//      month waits «judging» (unacked), the batch's other month is appended; asked again until acked: the same, every row once.
//      RED (a copy with the release's sample): its reads on the loop; RED (a copy with the release's stepped index read, r8910):
//      its reads on the loop
//   ③ A STEADY PASS reads no sample once the index has read the shard (the kept sample stale, the shard grown): no read of the
//      shard at all, acked. RED (a copy that falls through to the sample): a read started and the month waits
//   ④ A LATE SAMPLE (its read held past the bound) answers «judging», is said once as slow, and lands for a later pass
//   ⑤ A WAITING VERDICT NEVER PAUSES OR RESUMES: a paused month whose shape is being read stays paused at its machine's next batch
//   ⑥ THE WINDOW's WORDS: a waiting month's line (reading, unread) under the totals, in zh and ja
//   ⑦ r8950 (2): A PAUSE RESTORED AT A START while its shape is read — kept, marked waiting, its size the file's, NO dedup started;
//      the read lands and the month in shape resumes. RED (a copy whose made-up verdict carries no judging mark): a dedup starts
//   ⑧ r8950 (3): past four waiting months the window COUNTS the rest — never a smaller number in silence
//   ⑨ r8950 (4): a first index read that fails again and again: the month's wait is said «could not be read» with its code
//   ⑨b at the train (its r7308 catch on the index's INLINE read): a first read that fails THERE is «could not be read» too. RED (a
//      copy whose inline catch keeps no failure): «reading»
//   ⑦ (r9014 MUST): the waiting mark is read where the WINDOW, the NOTICE and the JOURNAL read it — the stored record (the paused
//      list's entry), never the copy the call returns. RED (today's line: the mark set on the returned copy): the list unmarked
//   ⑪ r9014 (a): a dedup that RENAMED the file while a read of the old one ran — the landing never joins that same read again: the
//      new file is read and the month resumes, no batch needed. RED (a copy whose landing keeps its read): the month stays paused
//   ⑫ r9014 (b): a read that FAILS while a month is paused on its shard is read again by the hub on its back-off (a suite's seam:
//      30 ms) and the month resumes; nothing is timed for a shard with no paused month. RED (no retry): the month stays paused
//   ⑩ (the round's should): a stat that FAILS with another code than not-found (EIO) is «unread», never in shape. RED (a copy with
//      the release's catch): {ok: true}
// Run: node scripts/test-usage-shape-off-loop.mjs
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
const MC = mutantCopies('usage-shape-off-loop', REPO);
const ROOT = scratchDir('usage-shape-off-loop');
const MiB = 1024 * 1024;
const T0 = Date.UTC(2026, 9, 22, 23, 0, 0, 195), PREV = Date.UTC(2026, 8, 30, 12, 0, 0, 0);
const HOST = 'host-0000c4b1', NAME = 'Paired machine (made up)';

// ── THE COUNTS AND THE PLACED FAILURES (this process only; patched before the product is required) ──
const watched = new Set();   // shard paths whose calls are counted
const n = { open: 0, read: 0, aopen: 0, aread: 0 };
const fds = new Set();
let asyncFail = null, asyncGate = null;   // a code thrown by the shard's async open; a promise its async reads wait on
const o = { openSync: fs.openSync, readSync: fs.readSync, closeSync: fs.closeSync, popen: fs.promises.open };
fs.openSync = function (p, ...a) { const fd = o.openSync.call(this, p, ...a); if (watched.has(String(p))) { n.open++; fds.add(fd); } return fd; };
fs.readSync = function (fd, ...a) { if (fds.has(fd)) n.read++; return o.readSync.call(this, fd, ...a); };
fs.closeSync = function (fd, ...a) { fds.delete(fd); return o.closeSync.call(this, fd, ...a); };
fs.promises.open = async function (p, ...a) {
  if (watched.has(String(p)) && a[0] !== 'a') {   // its reads: an append opens the shard too (B-574d: off the loop, src/usage-ledger-dedup.js ShardLanes)
    n.aopen++;
    if (asyncFail) throw Object.assign(new Error(`made-up failure (${asyncFail})`), { code: asyncFail });
    const fh = await o.popen.call(this, p, ...a), rd = fh.read.bind(fh);
    fh.read = async (...b) => { n.aread++; if (asyncGate) await asyncGate; return rd(...b); };
    return fh;
  }
  return o.popen.call(this, p, ...a);
};
const snap = () => ({ ...n });
const syncReads = (a, b) => (b.open - a.open) + (b.read - a.read);

const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const LN = await import(pathToFileURL(path.join(REPO, 'src/lib/usage-ledger-note.js')).href);
const NOTICE = require(path.join(REPO, 'src/server/ledger-shape-notice.js'));   // r9014 MUST: the notice built from the paused event
const HR_REL = 'src/usage-hold-road.js', HR_SRC = fs.readFileSync(path.join(REPO, HR_REL), 'utf8');

const remote = (i, ts = T0 + i * 1000) => JSON.stringify({ rid: 'req_' + String(i).padStart(8, '0'), ts, sid: 'sid-' + (i % 7), model: 'claude-opus-5-5', cwd: '/srv/work/app', origin: 'main', i: 10, cw5: 1, cw1: 0, cr: 5000, o: 300 });
const batchOf = (from, k, ts = T0 + 1000) => Array.from({ length: k }, (_, j) => remote(from + j, ts + j)).join('\n') + '\n';   // every event in ts's month
const row = (i) => JSON.stringify({ rid: `h:${HOST}:req_${String(i).padStart(8, '0')}`, ts: T0 - 86400e3 + i, sid: 'sid-' + (i % 7), be: 'claude', model: 'claude-opus-5-5', acct: HOST, atype: 'host', aname: NAME, mode: null, host: HOST, cwd: '/srv/work/app', origin: 'main', i: 10, cw5: 1, cw1: 0, cr: 5000, o: 300 });
/** a ledger folder whose October shard holds `bytes` of a paired machine's rows (a fifth written twice: in shape) */
function ledger(tag, bytes) {
  const d = path.join(ROOT, tag); fs.mkdirSync(path.join(d, 'usage-history'), { recursive: true });
  const sh = path.join(d, 'usage-history', 'events-2026-10.ndjson'), out = [];
  for (let i = 0, b = 0; b < bytes; i++) { const r = row(i); out.push(r); b += r.length + 1; if (i % 5 === 0) { out.push(r); b += r.length + 1; } }
  fs.writeFileSync(sh, out.join('\n') + '\n');
  watched.add(sh);
  return { d, sh, rows: out.length };
}
/** a history over the folder with the shape rule scaled to the fixture (the product's 64 MiB) */
function history(d, Cls = UsageHistory) { const uh = new Cls({ dataDir: d, homeDir: path.join(d, 'home') }); uh.shapeRatioMinBytes = 0; return uh; }
/** a history whose ONE method is a copy's (the release's line planted back) */
function withCopy(name, src, tag) { const P = MC.load(HR_REL, src, tag).UsageHoldRoad.prototype; class C extends UsageHistory { } Object.defineProperty(C.prototype, name, Object.getOwnPropertyDescriptor(P, name)); return C; }
const quiet = async (fn) => { const w = console.warn, l = console.log, said = []; console.warn = (...a) => said.push(a.join(' ')); console.log = (...a) => said.push(a.join(' ')); try { return [await fn(), said]; } finally { console.warn = w; console.log = l; } };
const settle = async (uh) => { await uh.ingestIndexSettled(); await new Promise((z) => setImmediate(z)); };
/** the same batch asked again (as its device does) until acked, at most `max` asks → {asks, a} */
async function untilAcked(uh, text, max = 8) { let a = null, k = 0; for (; k < max; k++) { await settle(uh); [a] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, text)); if (a && a.ack) break; } return { asks: k + 1, a }; }

try {
  console.log('① NOT READ IS NEVER IN SHAPE: a shard whose sample cannot be read');
  {
    const { d, sh } = ledger('unread', 2 * MiB);
    const uh = history(d);
    asyncFail = 'EIO';
    const [a1, said1] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(900000, 5)));
    await quiet(() => settle(uh));
    const [a2, said2] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(900000, 5)));
    const [, said3] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(900000, 5)));
    asyncFail = null;
    const f = (a2.holdFailed || [])[0] || {}, w = uh.ingestWaiting();
    const lines = [...said1, ...said2, ...said3].filter((x) => /could not be read to judge its shape/.test(x));
    ok(a1.ack === false && a2.ack === false && f.error === 'ledger-shape-unread' && a2.appended === 0 && w.length === 1 && w[0].why === 'unread' && w[0].code === 'EIO',
      `the month waits, unacked: ${JSON.stringify({ first: (a1.holdFailed || [])[0] && a1.holdFailed[0].error, then: f.error, appended: a2.appended, ack: a2.ack })}, kept as waiting (${w[0] && w[0].why} ${w[0] && w[0].code})`, { a1, a2, w });
    ok(lines.length === 1 && /of 2026-10/.test(lines[0]) && lines[0].includes(HOST) && !lines[0].includes(NAME), `said ONCE in the journal, by month and machine id only: «${lines[0] || '—'}»`, lines);
    const REL = anchored(HR_SRC, "      return this._shapeWait(shard, st, null);\n    }\n", "      try { s = { ...LD.shapeOf(shard), at: Date.now() }; } catch { return { ok: true, size: st.size }; }\n      this._shapes.set(shard, s);\n    }\n", 'the release\'s sample and its catch');
    const Rel = withCopy('_shapeVerdict', REL, 'release-sample'), ur = history(d, Rel);
    const sync0 = fs.openSync;
    fs.openSync = function (p, ...x) { if (String(p) === sh) throw Object.assign(new Error('made-up failure (EIO)'), { code: 'EIO' }); return sync0.call(this, p, ...x); };
    let rv; try { rv = ur._shapeVerdict(sh); } finally { fs.openSync = sync0; }
    ok(rv && rv.ok === true, `RED (a copy with the release's sample): the same unread shard judged ${JSON.stringify(rv)} — «in shape»`);
  }

  console.log('② A FIRST BATCH AFTER A START: no synchronous read of the shard on the loop; the month waits, the other month appended');
  {
    const { d } = ledger('first', 3 * MiB);
    const uh = history(d);
    const mixed = batchOf(800000, 5) + batchOf(810000, 3, PREV);   // October (the big shard) + September (no shard yet)
    const c0 = snap();
    const [a1] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, mixed));
    const c1 = snap();
    const r = await untilAcked(uh, mixed);
    const c2 = snap();
    const sep = path.join(d, 'usage-history', 'events-2026-09.ndjson');
    ok(syncReads(c0, c2) === 0 && a1.ack === false && (a1.holdFailed || []).some((f) => f.month === '2026-10' && /ledger-shape-judging|ledger-index-loading/.test(f.error)) && fs.existsSync(sep) && fs.readFileSync(sep, 'utf8').split('\n').filter(Boolean).length === 3,
      `the first ask: ${syncReads(c0, c1)} synchronous opens and reads of the shard on the loop (${c1.aopen - c0.aopen} opens off it), October waits (${JSON.stringify(a1.holdFailed)}), September's 3 rows appended`, { a1, c0, c1 });
    ok(r.a && r.a.ack === true && r.a.appended === 5 && syncReads(c0, c2) === 0 && uh.ingestWaiting().length === 0, `asked again until acked: ${r.asks} ask(s), October's 5 rows appended once (${r.a && r.a.appended}, ${r.a && r.a.duplicates} duplicates of September's), ${syncReads(c0, c2)} synchronous reads of the shard over the whole road; nothing waiting`, r.a);
    // the reds: the release's sample, the release's stepped index read
    const REL = anchored(HR_SRC, "      return this._shapeWait(shard, st, null);\n    }\n", "      try { s = { ...LD.shapeOf(shard), at: Date.now() }; } catch { return { ok: true, size: st.size }; }\n      this._shapes.set(shard, s);\n    }\n", 'the release\'s sample');
    const { d: d2 } = ledger('first-red', 3 * MiB);
    const u2 = history(d2, withCopy('_shapeVerdict', REL, 'release-sample-2'));
    const e0 = snap(); await untilAcked(u2, batchOf(800000, 5)); const e1 = snap();
    ok(syncReads(e0, e1) > 0, `RED (a copy with the release's sample): ${syncReads(e0, e1)} synchronous opens and reads of the shard on the loop`);
    const STEP = anchored(HR_SRC, "    ix.loading = LD.eachLineAsync(shard, ix.size, (buf, a, b) => { const rid = LD.ridAt(buf, a, b); if (rid && rid.startsWith('h:') && !ix.over) { ix.rows = (ix.rows || 0) + 1; ix.rids.add(rid); if (ix.rids.size > LD.MAX_IDS) ix.over = true; } })\n      .then((r) => { if (r && !r.missing) ix.size = r.lineEnd;",
      "    const gen = (function* (self) { while (ix.size < st.size) { const end = self._readRids(shard, ix, ix.size, st.size, WARM_SLICE_BYTES); if (end === ix.size) break; ix.size = end; yield; } })(this);\n    ix.loading = LD.runStepped(gen, { sliceMs: 20 }).then((r) => {", 'the release\'s stepped index read');   // r8950: the anchor ends where the .then's own line goes on (its failure note)
    const { d: d3 } = ledger('first-red-ix', 3 * MiB);
    const u3 = history(d3, withCopy('_ingestIndex', STEP, 'release-index'));
    const s0 = snap(); await untilAcked(u3, batchOf(800000, 5)); const s1 = snap();
    ok(syncReads(s0, s1) > 0, `RED (a copy with the release's stepped index read, r8910): ${syncReads(s0, s1)} synchronous opens and reads of the shard on the loop`);
  }

  console.log('③ A STEADY PASS reads no sample once the index has read the shard');
  {
    const run = async (tag, Cls) => {
      const { d, sh } = ledger(tag, 3 * MiB);
      const uh = history(d, Cls);
      await untilAcked(uh, batchOf(700000, 5));
      const kept = uh._shapes.get(sh);
      if (kept) kept.at -= 10 * 60e3 + 1;   // the clock: ten minutes on (the release's SHAPE_RESAMPLE_MS)
      const c0 = snap();
      const [a] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(710000, 5)));
      const c1 = snap();
      return { a, reads: syncReads(c0, c1), aopens: c1.aopen - c0.aopen, kept: !!kept };
    };
    const r = await run('steady');
    ok(r.kept && r.a.ack === true && r.a.appended === 5 && r.reads === 0 && r.aopens === 0, `ten minutes on, the shard grown: acked (${r.a.appended} appended), ${r.reads} synchronous reads and ${r.aopens} opens of the shard — the index's exact count judged`, r);
    const FALL = anchored(HR_SRC, "      return { ok: true, size: st.size, ratio, exact: true };\n", '', 'the release\'s fall-through');
    const rr = await run('steady-red', withCopy('_shapeVerdict', FALL, 'fall-through'));
    ok(rr.aopens > 0 && rr.a.ack === false, `RED (a copy that falls through to the sample): ${rr.aopens} read(s) of the shard started, the month waits (ack ${rr.a.ack})`);
  }

  console.log('④ A LATE SAMPLE answers «judging», is said once as slow, and lands for a later pass');
  {
    const { d } = ledger('late', 3 * MiB);
    const uh = history(d); uh.shapeReadMs = 50;
    let open; asyncGate = new Promise((z) => { open = z; });
    const [a1] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(600000, 5)));
    await new Promise((z) => setTimeout(z, 120));
    const [a2, said] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(600000, 5)));
    const [, said2] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(600000, 5)));
    open(); asyncGate = null;
    const slow = [...said, ...said2].filter((x) => /slow to read for its shape check/.test(x));
    const r = await untilAcked(uh, batchOf(600000, 5));
    ok(a1.ack === false && a2.ack === false && (a2.holdFailed || []).some((f) => /judging|index-loading/.test(f.error)) && slow.length === 1 && r.a.ack === true && r.a.appended === 5,
      `held past its bound: «${(a2.holdFailed || [])[0] && a2.holdFailed[0].error}», said once as slow (${slow.length}); released, it lands: acked after ${r.asks} ask(s), ${r.a.appended} appended`, { a2, slow });
  }

  console.log('⑤ A WAITING VERDICT NEVER PAUSES OR RESUMES');
  {
    const leg = async (tag2, Cls) => {
    const { d, sh } = ledger(tag2, 3 * MiB);
    const uh = history(d, Cls); uh.dedupShard = () => new Promise(() => { });   // the remedy's pass is not this leg's
    const v0 = { ok: false, why: 'ratio', size: fs.statSync(sh).size, ratio: 2.4, shard: sh };
    await quiet(() => uh._pause(HOST, NAME, sh, v0));
    const before = uh.ingestPaused().length;
    asyncFail = 'EIO';
    await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(500000, 3, PREV)));   // a batch of its OTHER month: the paused months judged again
    await quiet(() => uh._rejudge(sh));
    asyncFail = null;
    return { before, after: uh.ingestPaused(), tag2 };
    };
    const r = await leg('paused');
    ok(r.before === 1 && r.after.length === 1 && r.after[0].why === 'ratio', `a paused month whose shape cannot be read now: still paused, still «${r.after[0] && r.after[0].why}», after its machine's next batch and a re-judge`);
    const NOGUARD = anchored(HR_SRC, "      if (v.wait) continue;   // record 3128's hole: never paused, never resumed on a shape nobody read\n", '', 'a re-judge with no wait guard');
    const rr = await leg('paused-red', withCopy('_rejudge', NOGUARD, 'no-wait-guard'));
    ok(rr.after.length === 1 && rr.after[0].why !== 'ratio', `RED (a copy whose re-judge has no wait guard): the paused month re-paused on a verdict nobody read — «${rr.after[0] && rr.after[0].why}»`);
  }

  console.log('⑥ THE WINDOW\'s WORDS: a waiting month said under the totals, in zh and ja');
  {
    const notes = LN.ledgerNote({ ingestWaiting: [{ host: HOST, hostName: NAME, month: '2026-10', why: 'judging' }, { host: HOST, hostName: NAME, month: '2026-09', why: 'unread', code: 'EIO' }] });
    const t = (w, v) => w.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
    const said = notes.filter((x) => x.kind === 'waiting').map((x) => t(x.words, x.vars));
    ok(said.length === 2 && said[0].includes(NAME) && /2026-10/.test(said[0]) && /nothing is lost/.test(said[0]) && /could not be read \(EIO\)/.test(said[1]), `two lines under the totals: «${said.join('» · «')}»`);
    const dict = (f) => { const x = fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\\'/g, "'"); const out = {}; for (const m of x.matchAll(/^\s+"((?:[^"\\]|\\.)*)": "((?:[^"\\]|\\.)*)",/gm)) out[JSON.parse(`"${m[1]}"`)] = JSON.parse(`"${m[2]}"`); return out; };
    const zh = dict('src/lib/i18n-zh.js'), ja = dict('src/lib/i18n-ja.js');
    const disk = LN.ledgerNote({ ingestWaiting: [{ host: HOST, hostName: NAME, month: '2026-10', why: 'disk', code: 'ledger-busy' }] })[0];   // B-574d, round 429: its rows not taken in time
    ok(!!disk && disk.words === LN.LEDGER_NOTE_WORDS.waitDisk && /is slow to take it — nothing is lost/.test(t(disk.words, disk.vars)), `a month refused for a slow disk: «${disk && t(disk.words, disk.vars)}»`);
    const keys = [LN.LEDGER_NOTE_WORDS.waitReading, LN.LEDGER_NOTE_WORDS.waitUnread, LN.LEDGER_NOTE_WORDS.waitDisk];
    ok(keys.every((k) => zh[k] && ja[k] && ['{machine}', '{month}'].every((p) => zh[k].includes(p) && ja[k].includes(p))), `the three words in zh and ja, with their {machine} and {month}`);
  }

  console.log('⑦ r8950 (2): a pause restored at a start while its shape is read — kept, marked, no dedup');
  {
    const leg7 = async (tag, Cls) => {
      const { d, sh } = ledger(tag, 512 * 1024);   // what the scene needs (a read held or failed off the loop, a dedup) — the suite's time (r9014's line)
      const uh = history(d, Cls);
      let open; asyncGate = new Promise((z) => { open = z; });
      const shapes = []; uh.onShape = (e) => { shapes.push(e); };
      const [rec, said] = await quiet(() => uh.restorePause(HOST, NAME, 'events-2026-10.ndjson', { why: 'ratio', exact: false, ratio: 2.4 }));
      // r9014 MUST: what the window's reader hands (the paused list), its note, the notice built from the event, the journal
      const listed = uh.ingestPaused()[0] || {}, note = LN.ledgerNote({ ingestPaused: uh.ingestPaused() }).find((x) => x.kind === 'paused');
      const ev = shapes.find((e) => e && e.kind === 'paused'), notice = ev ? NOTICE.noticeOf(ev).detail : '';
      const mid = { waiting: !!listed.waiting, returned: !!(rec && rec.waiting), note: !!note && note.words === LN.LEDGER_NOTE_WORDS.pausedReading, notice: /is being read again to judge its shape/.test(notice) && !/while the file is out of shape/.test(notice), journal: said.some((l) => /read again to judge its shape/.test(l)) && !said.some((l) => /is out of shape/.test(l)), size: listed.size, file: fs.statSync(sh).size, jobs: uh._dedupJobs ? uh._dedupJobs.size : 0, paused: uh.ingestPaused().length };
      open(); asyncGate = null;
      await quiet(async () => { await uh.ingestIndexSettled(); for (let i = 0; i < 100 && uh.ingestPaused().length; i++) await new Promise((z) => setTimeout(z, 10)); });
      return { ...mid, after: uh.ingestPaused().length };
    };
    const r = await leg7('restored');
    ok(r.paused === 1 && r.waiting && r.note && r.notice && r.journal && r.size === r.file && r.jobs === 0 && r.after === 0, `restored while its shape is read: kept paused (${r.paused}); the STORED record marked (the window's list ${r.waiting}, its note «being read again» ${r.note}, the notice ${r.notice}, the journal ${r.journal} — never «out of shape»); its size the file's (${r.size} B), no dedup started (${r.jobs}); the read landed in shape and the month resumed (${r.after} paused)`, r);
    const COPYMARK = anchored(HR_SRC, "    if (v.wait) return this._pause(hostId, hostName, shard, { ok: false, why: why || 'ratio', exact: !!exact, ratio, size: v.size == null ? null : v.size, shard, judging: true, waiting: true });",
      "    if (v.wait) { const rec = this._pause(hostId, hostName, shard, { ok: false, why: why || 'ratio', exact: !!exact, ratio, size: v.size == null ? null : v.size, shard, judging: true }); if (rec) rec.waiting = true; return rec; }", 'today\'s line: the mark on the returned copy');
    const rc = await leg7('restored-copy-red', withCopy('restorePause', COPYMARK, 'mark-on-copy'));
    ok(rc.returned && !rc.waiting && !rc.note && !rc.notice, `RED (today's line, the mark set on the returned copy): the returned value marked (${rc.returned}), the window's list unmarked (${rc.waiting}), its note and the notice say no reading`, rc);
    const NOMARK = anchored(HR_SRC, ', shard, judging: true, waiting: true });', ', shard, waiting: true });', 'the made-up verdict with no judging mark');
    const rr = await leg7('restored-red', withCopy('restorePause', NOMARK, 'no-judging-mark'));
    ok(rr.jobs === 1, `RED (a copy whose made-up verdict carries no judging mark): a whole dedup started (${rr.jobs}) for a file that reads in shape`);
  }

  console.log('⑧ r8950 (3): past four waiting months the window counts the rest');
  {
    const ws = Array.from({ length: 6 }, (_, k) => ({ host: HOST, hostName: NAME, month: `2026-0${k + 1}`, why: 'judging' }));
    const lines = LN.ledgerNote({ ingestWaiting: ws }).filter((x) => x.kind === 'waiting');
    const last = lines[lines.length - 1];
    ok(lines.length === 5 && last.words === LN.LEDGER_NOTE_WORDS.waitMore && last.vars.n === 2, `six waiting months: four said, then «${last && last.words.replace('{n}', last.vars.n)}»`);
    const five = LN.ledgerNote({ ingestWaiting: ws.slice(0, 5) }).filter((x) => x.kind === 'waiting'), one = five[five.length - 1];
    ok(five.length === 5 && one.words === LN.LEDGER_NOTE_WORDS.waitMoreOne, `r9014 (d) five waiting months: four said, then «${one && one.words}» (one month more reads as one)`);
  }

  console.log('⑨ r8950 (4): a first index read that fails again and again — «could not be read»');
  {
    const { d } = ledger('ix-fails', 3 * MiB);
    const uh = history(d); uh.shapeRatioMinBytes = 64 * MiB;   // the product's rule: a 3 MiB shard needs no sample — only its index
    asyncFail = 'EIO';
    const [a1] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(400000, 3)));
    await quiet(() => settle(uh));
    const [a2] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(400000, 3)));
    asyncFail = null;
    const w = uh.ingestWaiting();
    ok(a1.ack === false && a2.ack === false && w.length === 1 && w[0].why === 'unread' && w[0].code === 'EIO', `the first read failed: the next ask says the month's file «could not be read» (${w[0] && w[0].why} ${w[0] && w[0].code}), never «reading» for ever`, { a1, a2, w });
  }

  console.log('⑨b the index\'s INLINE first read failing (the train\'s r7308 catch) — «could not be read» too');
  {
    const leg9b = async (tag, Cls) => {
      const { d, sh } = ledger(tag, 256 * 1024);   // under one slice: the index's first read is INLINE
      const uh = history(d, Cls); uh.shapeRatioMinBytes = 64 * MiB;   // the product's rule: no sample — only its index
      const sync0 = fs.openSync;
      fs.openSync = function (p, ...x) { if (String(p) === sh) throw Object.assign(new Error('made-up failure (EIO)'), { code: 'EIO' }); return sync0.call(this, p, ...x); };
      let a1, a2;
      try { [a1] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(300000, 3))); [a2] = await quiet(() => uh.ingestRemoteEvents(HOST, NAME, batchOf(300000, 3))); } finally { fs.openSync = sync0; }
      return { a1, a2, w: uh.ingestWaiting() };
    };
    const r = await leg9b('ix-inline-fails');
    ok(r.a1.ack === false && r.a2.ack === false && r.w.length === 1 && r.w[0].why === 'unread' && r.w[0].code === 'EIO', `the inline first read failed: the month's file «could not be read» (${r.w[0] && r.w[0].why} ${r.w[0] && r.w[0].code}), never «reading» for ever`, r);
    const KEEPS = anchored(HR_SRC, "} catch (e) { (this._ixFails || (this._ixFails = new Map())).set(shard, { code: (e && e.code) || 'EREAD', at: Date.now() }); console.warn(", '} catch (e) { console.warn(', 'the inline catch keeps no failure');
    const rr = await leg9b('ix-inline-fails-red', withCopy('_ingestIndex', KEEPS, 'inline-no-fail'));
    ok(rr.w.length === 1 && rr.w[0].why !== 'unread', `RED (a copy whose inline catch keeps no failure): the month said «${rr.w[0] && rr.w[0].why}»`, rr.w);
  }

  console.log('⑪ r9014 (a): a dedup that renamed the file while the old file\'s read ran — the new file is read, the month resumes');
  {
    const leg11 = async (tag, Cls) => {
      const { d, sh } = ledger(tag, 512 * 1024);   // what the scene needs (a read held or failed off the loop, a dedup) — the suite's time (r9014's line)
      const uh = history(d, Cls);
      const real = uh.dedupShard; uh.dedupShard = () => new Promise(() => { });   // the pause's own remedy is not started here
      await quiet(() => uh._pause(HOST, NAME, sh, { ok: false, why: 'ratio', size: fs.statSync(sh).size, ratio: 2.4, shard: sh }));
      uh.dedupShard = real;
      let open; asyncGate = new Promise((z) => { open = z; });
      const a0 = n.aread;
      uh._shapeVerdict(sh);   // the OLD file's read starts, held at its first read
      for (let i = 0; i < 400 && n.aread === a0; i++) await new Promise((z) => setImmediate(z));
      const ino0 = fs.statSync(sh).ino;
      await quiet(() => uh.dedupShard(sh));   // the dedup renames the file under the read
      const renamed = fs.statSync(sh).ino !== ino0, mid = uh.ingestPaused().length;
      open(); asyncGate = null;
      await quiet(async () => { for (let i = 0; i < 200 && uh.ingestPaused().length; i++) await new Promise((z) => setTimeout(z, 10)); });
      return { renamed, mid, after: uh.ingestPaused().length };
    };
    const r = await leg11('renamed');
    ok(r.renamed && r.mid === 1 && r.after === 0, `the dedup renamed the file (${r.renamed}) while the old file's read ran; paused at its check (${r.mid}), the landing read the NEW file and the month resumed (${r.after} paused), no batch asked`, r);
    const KEEP = anchored(HR_SRC, "        if (reads.get(shard) === r) reads.delete(shard);   // r9014 (a): the judge below never joins THIS read again (a file renamed while it ran is read anew)\n", '', 'the landing keeps its read');
    const rr = await leg11('renamed-red', withCopy('_shapeWait', KEEP, 'landing-keeps-read'));
    ok(rr.renamed && rr.after === 1, `RED (a copy whose landing keeps its read): the judge joined the old read again — the month stays paused (${rr.after}) until a machine's next batch`, rr);
  }

  console.log('⑫ r9014 (b): a read that fails while a month is paused is read again by the hub on its back-off');
  {
    const leg12 = async (tag, Cls) => {
      const { d, sh } = ledger(tag, 512 * 1024);   // what the scene needs (a read held or failed off the loop, a dedup) — the suite's time (r9014's line)
      const uh = history(d, Cls); uh.shapeRetryMs = 30;   // the seam (the product's 1 min, doubled, ≤ 30 min)
      uh.dedupShard = () => new Promise(() => { });
      await quiet(() => uh._pause(HOST, NAME, sh, { ok: false, why: 'ratio', size: fs.statSync(sh).size, ratio: 2.4, shard: sh }));
      asyncFail = 'EIO';
      await quiet(() => uh._rejudge(sh));   // the hub's own judge: its read fails
      for (let i = 0; i < 400 && !(uh._shapeFails && uh._shapeFails.has(sh)); i++) await new Promise((z) => setImmediate(z));
      const timed = !!(uh._shapeRetry && uh._shapeRetry.get(sh));
      asyncFail = null;   // the storage answers again; no machine sends anything
      await quiet(async () => { for (let i = 0; i < 100 && uh.ingestPaused().length; i++) await new Promise((z) => setTimeout(z, 10)); });
      return { timed, after: uh.ingestPaused().length, left: uh._shapeRetry ? uh._shapeRetry.size : 0 };
    };
    const r = await leg12('retry');
    ok(r.timed && r.after === 0 && r.left === 0, `the read failed while the month was paused: read again by the hub on its back-off (${r.timed}), it landed in shape and the month resumed (${r.after} paused), no retry left (${r.left})`, r);
    {
      const { d, sh } = ledger('retry-none', 512 * 1024);   // what the scene needs (a read held or failed off the loop, a dedup) — the suite's time (r9014's line)
      const uh = history(d);
      asyncFail = 'EIO';
      uh._shapeVerdict(sh);
      for (let i = 0; i < 400 && !(uh._shapeFails && uh._shapeFails.has(sh)); i++) await new Promise((z) => setImmediate(z));
      asyncFail = null;
      ok(!!(uh._shapeFails && uh._shapeFails.has(sh)) && !(uh._shapeRetry && uh._shapeRetry.get(sh)), `a failed read with no paused month on its shard: nothing timed (${uh._shapeRetry ? uh._shapeRetry.size : 0})`);
    }
    const NORETRY = anchored(HR_SRC, ' this._shapeRetryLater(shard); })', ' })', 'no retry');
    const rr = await leg12('retry-red', withCopy('_shapeWait', NORETRY, 'no-retry'));
    ok(rr.after === 1, `RED (a copy with no retry): the month stays paused (${rr.after}) on a read that failed once, until a machine sends again`, rr);
  }

  console.log('⑩ a stat that fails with EIO — «unread», never in shape');
  {
    const { d, sh } = ledger('stat-eio', 2 * MiB);
    const plant = (fn) => { const s0 = fs.statSync; fs.statSync = function (p, ...x) { if (String(p) === sh) throw Object.assign(new Error('made-up failure (EIO)'), { code: 'EIO' }); return s0.call(this, p, ...x); }; try { return fn(); } finally { fs.statSync = s0; } };
    const v = plant(() => history(d)._shapeVerdict(sh));
    ok(!!v && v.wait === true && v.why === 'unread' && v.code === 'EIO', `the shard's stat failed (EIO): the verdict waits «unread» (${JSON.stringify(v)})`);
    // r12554 (lane bl-accounts): the anchor moved with its product line (the judging mark now lifts only on ENOENT) — the red is still
    // «every stat failure is in shape», the release's catch
    const REL = anchored(HR_SRC, "if (e && e.code === 'ENOENT') { this._judging.delete(shard); return { ok: true }; } return this._shapeWait(shard, null, e); }", 'this._judging.delete(shard); return { ok: true }; }', 'the release\'s catch');
    const rv = plant(() => history(d, withCopy('_shapeVerdict', REL, 'release-stat'))._shapeVerdict(sh));
    ok(!!rv && rv.ok === true, `RED (a copy with the release's catch): the same unread shard judged ${JSON.stringify(rv)}`);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
report();
