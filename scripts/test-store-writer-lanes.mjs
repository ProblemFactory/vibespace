#!/usr/bin/env node
// test-store-writer-lanes — the writer unit (lane lg-store-writes, 主开发 r1323 / r1328; its round wyjiekiey's cure, r1388). FAST, in
// process: stand-in threads running the REAL writeJob / pieceJob, and the REAL thread through a recorded postMessage. TWO LANES (a
// whole-write thread, an append thread), THE FENCE A FILE, A WHOLE WRITE BY REFERENCE IN PIECES (one a turn): (a) law 2, (b) the
// fence, (c) law 1, (d) a flush / the exit mid-pieces, (e) a second write mid-pieces, (f) EBYREF, (g) the append thread's
// failures, (h) unit 1 on the pieces road, (i) the producer census, (j) a post that throws mid-pieces at the exit, (k) a detached
// handed buffer, (l) a buffer spanning pieces, (m) the exit's rank-0 pass and a parked job, (n) both isolates in the memory
// census, (p) the own numbers of an own-only store's file across the lanes, (q) THE ANSWER LANE (主开发 r7888: a synchronous flush never
// waits on a write of another class; its size bound; (q2) r8104: never behind another store's HUNG write — its thread sidelined; (q9) nor what is only HANDED, by the writer's own clock; (q3) r8158: the writer's own outcome for a write held past its bound) — each with its RED where one exists. Split out of test-store-writer-r4 (its fast seconds).
// Run: node scripts/test-store-writer-lanes.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import './scratch.mjs';   // the build's own order (§113, r1845): the scratch import first, after node's own
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();

// ── ⑫ THE WRITER UNIT (lane lg-store-writes, 主开发 r1323 / r1328): TWO LANES, THE FENCE A FILE, A WHOLE WRITE IN PIECES ───────
// (a) LAW 2: an append to ANOTHER file lands, its durable() answering true, while a whole write is held by its storage — RED:
//     one lane for every job (the single queue): the append waits behind it. (b) THE FENCE IS A FILE: an append of F asked while
//     F's own whole write is held begins only after it (RED: no fence — it runs beside it, and the rename would drop it); the
//     reverse too. (c) LAW 1: a whole write handed BY REFERENCE goes to the REAL thread in pieces of PIECE_BYTES or less, one a
//     turn, the bytes on disk the whole — RED: a plain list, one message of every byte in one turn. (d) a synchronous flush and
//     the exit mid-pieces send the rest IN THEIR CALL; (e) a second whole write of the file mid-pieces waits and writes the
//     NEWER snapshot — never two temps of one file; (f) a handed buffer WRITTEN INTO before its piece fails the write (EBYREF,
//     verifyByRef), the previous version kept — its control lands; (g) THE APPEND THREAD's FAILURES: a thread lost after an
//     append's bytes left the main thread — answered false (ETHREAD), its store told, restarted and said, written again; past
//     its restarts every append on the main thread, said; (h) B-9275 unit 1 on the pieces road (open, write, fsync, close,
//     rename) — RED: no sync; an abort renames nothing.
console.log('⑫ the writer unit — two lanes, the fence a file, a whole write in pieces');
await (async () => {
  const { anchored } = await import('./scratch.mjs');
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { Worker } = require('worker_threads');
  const SW = require(path.join(REPO, 'src/store-writer.js')), WK = require(path.join(REPO, 'src/store-writer-worker.js'));
  const T12 = fs.mkdtempSync(path.join(os.tmpdir(), 'store-r4-lanes-'));
  const quiet = { warn: () => { }, log: () => { }, error: () => { } };
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  const timerTurns = async (n) => { for (let i = 0; i < n; i++) { await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setImmediate(r)); } };   // PLACED: the writer's timer turns, no wall-clock window
  const until = async (cond, what, ms = 8000) => { for (let k = 0; !cond(); k++) { if (k * 5 > ms) throw new Error(`waited ${ms} ms for ${what}`); await sl(5); } };
  const scene = (name, cfg) => { const dir = path.join(T12, name); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'scene.json'), JSON.stringify(cfg)); return dir; };
  const evs = (dir) => { try { return fs.readFileSync(path.join(dir, 'events.ndjson'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  try {
    // the stand-in thread: the product's handler over the REAL writeJob / pieceJob, with a scene's HOLD (a job of a kind held at
    // its end until <dir>/release stands), a DEATH (the thread exits at a job of a kind while <dir>/die stands) and its events
    const STAND = path.join(T12, 'lanes-worker.cjs');
    fs.writeFileSync(STAND, `'use strict';
const { parentPort, workerData } = require('worker_threads'); const fs = require('fs'), P = require('path');
const { writeJob, pieceJob } = require(${JSON.stringify(path.join(REPO, 'src/store-writer-worker.js'))});
const S = new Int32Array(workerData.sab), nap = new Int32Array(new SharedArrayBuffer(4));
let cur = null;
const cfgOf = (f) => { try { return JSON.parse(fs.readFileSync(P.join(P.dirname(f), 'scene.json'), 'utf8')); } catch { return {}; } };
const note = (f, o) => fs.appendFileSync(P.join(P.dirname(f), 'events.ndjson'), JSON.stringify(o) + '\\n');
const end = (m, err, ms, own = null) => {
  const B = new BigUint64Array(S.buffer, 48, 2); B[0] = own ? BigInt(own.dev) : 0n; B[1] = own ? BigInt(own.ino) : 0n;   // the own numbers, as the product's cells
  if (err) { const c = Buffer.from(String(err.code || 'EWRITE').slice(0, 32), 'latin1'); new Uint8Array(S.buffer, 16, 32).set(c); Atomics.store(S, 3, c.length); } else Atomics.store(S, 3, 0);
  Atomics.store(S, 2, err ? 2 : 1); Atomics.store(S, 1, S[1] + 1); Atomics.store(S, 0, 0); Atomics.notify(S, 1);
  parentPort.postMessage({ ev: m.ev === 'unlink' ? 'unlinked' : 'written', id: m.id, ms, err, file: m.file, own });
};
parentPort.on('message', (m) => {
  if (!m || !['write', 'unlink', 'piece'].includes(m.ev)) return;
  const kind = m.ev === 'unlink' ? 'unlink' : m.append ? 'append' : 'whole', name = P.basename(m.file), dir = P.dirname(m.file), c = cfgOf(m.file);
  if (m.ev !== 'piece' || m.first) { Atomics.store(S, 0, m.id); note(m.file, { ev: 'begin', kind, name }); }
  if (c.die === kind && fs.existsSync(P.join(dir, 'die'))) { fs.unlinkSync(P.join(dir, 'die')); process.exit(3); }
  if ((m.ev !== 'piece' || m.last) && c.hold === kind && (!c.holdName || c.holdName === name) && !fs.existsSync(P.join(dir, c.releaseOn || 'release'))) {
    fs.writeFileSync(P.join(dir, 'held'), name);
    for (let k = 0; c.turnsFrom && k < 12000 && !fs.existsSync(P.join(dir, c.turnsFrom)); k++) Atomics.wait(nap, 0, 0, 5);   // a hold that ends by itself: its turns are counted from the scene's own mark, once what the scene needs stands (a minute at most)
    for (let k = 0; k < (c.holdTurns || 2000) && !fs.existsSync(P.join(dir, c.releaseOn || 'release')); k++) Atomics.wait(nap, 0, 0, 5);
  }
  let err = null, own = null;
  if (m.ev === 'piece') { const r = pieceJob(m, cur, fs); cur = r.cur; if (!r.done) return; err = r.done.err ? { code: r.done.err.code || null, message: r.done.err.message } : null; note(m.file, { ev: 'end', kind, name }); end(m, err, r.done.ms, r.done.own || null); note(m.file, { ev: 'answered', kind, name }); return; }
  if (m.ev === 'unlink') { try { fs.unlinkSync(m.file); } catch { } }
  else { try { own = (writeJob(m, fs) || {}).own || null; } catch (e) { err = { code: e.code || null, message: e.message }; if (!m.append) { try { fs.unlinkSync(m.tmp); } catch { } } } }
  note(m.file, { ev: 'end', kind, name });
  end(m, err, 0, own);
  note(m.file, { ev: 'answered', kind, name });   // r10063: after end() has set the lane's cells — a leg reading the cells waits on THIS, never a count of milliseconds
});
`);
    const srcW = fs.readFileSync(path.join(REPO, 'src/store-writer.js'), 'utf8');
    const M12 = mutantCopies('store-r4-lanes', REPO);
    const ONE_LANE = M12.load('src/store-writer.js', anchored(srcW, 'const laneOf = (p) => (p && p.onS ? LS : p && p.append ? LA : LW);', 'const laneOf = () => LW;', 'the single queue: every job on one lane'), 'one-lane');
    const NO_CHECK = M12.load('src/store-writer.js', anchored(srcW, "    if (!l.inflight) return true;   // the drain's post threw: the job is over, its failure said (fail) — the flush and the EXIT go on (r1388 (2))\n", '', 'the settle reads its job after a drain that ended it'), 'no-check');
    const ALL_PARKED = M12.load('src/store-writer.js', anchored(srcW, '(!names || names.includes(x.s.file)) && (!only || only(x.s))', '(!names || names.includes(x.s.file))', 'the exit\'s rank-0 pass writes every parked job'), 'all-parked');
    const NO_FENCE = M12.load('src/store-writer.js', anchored(srcW, 'const holder = (file) => LANES.find((l) => (l.inflight && l.inflight.name === file) || l.parked.some((j) => j.s.file === file) || (l.sidelined || []).some((x) => x.inflight && x.inflight.name === file)) || null;', 'const holder = () => null;', 'no fence: a file\'s jobs on both lanes at once'), 'no-fence');

    // (a) LAW 2
    const lawTwo = async (SWx, tag) => {
      const dir = scene(`a-${tag}`, { hold: 'whole' }), big = path.join(dir, 'big.json'), acts = path.join(dir, 'acts.ndjson');
      const w = SWx.create({ log: quiet, workerPath: STAND });
      try {
        w.dirty(big, { name: 'big.write', produce: () => '{"big":1}', debounceMs: 0 });
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the whole write held');
        w.dirty(acts, { name: 'acts.write', produce: () => ({ append: 'line\n' }), debounceMs: 0, urgent: true });
        let answered = null;
        const d = w.durable(acts, { timeoutMs: 8000 }); d.then((v) => { answered = v; });
        if (tag === 'lanes') await d;   // the lanes answer while the whole write is held
        else { await timerTurns(4); await until(() => { const r = w.stats().find((x) => x.file === acts); return !!(r && r.inflight && !r.dirty); }, 'the append made and waiting behind the held write'); }   // the single queue: made, WAITING (never a sleep)
        const out = { answered, heldStill: !fs.existsSync(path.join(dir, 'release')), acts: fs.existsSync(acts) ? fs.readFileSync(acts, 'utf8') : null, actsBegun: evs(dir).some((e) => e.ev === 'begin' && e.name === 'acts.ndjson') };
        fs.writeFileSync(path.join(dir, 'release'), '1');
        out.bigLanded = await w.durable(big, { timeoutMs: 8000 }); out.actsLanded = await d;
        out.order = evs(dir).filter((e) => e.ev !== 'answered').map((e) => `${e.ev} ${e.name}`).join(' · ');
        return out;
      } finally { try { w.stop(); } catch { } }
    };
    // (b) THE FENCE: an append of F while F's whole write is held (then the reverse)
    const fence = async (SWx, tag, hold) => {
      const dir = scene(`b-${tag}-${hold}`, { hold }), f = path.join(dir, 'journal.ndjson');
      let phase = 0;
      const produce = () => (phase === (hold === 'whole' ? 1 : 2) ? 'compacted\n' : { append: `line ${phase}\n` });
      const w = SWx.create({ log: quiet, workerPath: STAND });
      try {
        if (hold === 'whole') { w.dirty(f, { name: 'journal.write', produce, debounceMs: 0, urgent: true }); await w.durable(f, { timeoutMs: 8000 }); }   // an append store
        phase = 1; w.dirty(f, { name: 'journal.write', produce, debounceMs: 0, urgent: true });   // held at its end: the compaction (or the append)
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the first job held');
        phase = 2; w.dirty(f, { name: 'journal.write', produce, debounceMs: 0, urgent: true });   // the OTHER kind of job of THAT file
        await timerTurns(4);   // the writer's timer has run for the dirty store: FENCED it stays dirty; with no fence it was taken
        const st = w.stats().find((x) => x.file === f), taken = !!(st && !st.dirty);
        if (taken) await until(() => evs(dir).filter((e) => e.ev === 'begin').length >= 3, 'the unfenced job to begin');   // a positive wait (RED road)
        const begun = evs(dir).filter((e) => e.ev === 'begin').length;
        fs.writeFileSync(path.join(dir, 'release'), '1');
        await until(() => !w.pending(f), 'the journal landed');
        return { begun, order: evs(dir).filter((e) => e.ev !== 'answered').map((e) => `${e.ev} ${e.kind}`).join(' · '), bytes: fs.readFileSync(f, 'utf8') };
      } finally { try { w.stop(); } catch { } }
    };
    // (g) THE APPEND THREAD's FAILURES
    const death = async (restartsMax, tag) => {
      const dir = scene(`g-${tag}`, { die: 'append' }), f = path.join(dir, 'audit.ndjson'), lines = [], told = [];
      fs.writeFileSync(path.join(dir, 'die'), '1');
      const w = SW.create({ log: { warn: (l) => lines.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND, restartsMax });
      try {
        w.dirty(f, { name: 'audit.write', produce: () => ({ append: 'one line\n' }), debounceMs: 0, urgent: true, onWritten: (okW, e) => told.push(`${okW}${e && e.code ? ' ' + e.code : ''}`) });
        const first = await w.durable(f, { timeoutMs: 8000 });
        await until(() => !w.pending(f), 'the append written again', 8000);
        return { first, told: told.join(','), bytes: fs.readFileSync(f, 'utf8'), lines, modes: w.modes() };
      } finally { try { w.stop(); } catch { } }
    };
    // (c)–(f) through the REAL thread: every message to a thread is recorded (its kind, its bytes, the loop's turn it went in)
    const withRecord = async (fn) => {
      const seen = [], orig = Worker.prototype.postMessage;
      let turn = 0, ticking = true;
      const spin = () => { if (!ticking) return; turn++; setImmediate(spin); }; setImmediate(spin);
      const hooks = [], failOnce = new Set();
      Worker.prototype.postMessage = function (msg, tr) {
        if (msg && msg.ev === 'piece' && !msg.first && failOnce.has(msg.file)) { failOnce.delete(msg.file); throw new Error('the post failed (planted)'); }
        const bytes = msg && (msg.ev === 'write' || msg.ev === 'piece') ? (msg.parts || []).reduce((n, b) => n + (b.byteLength || 0), 0) : 0;   // BEFORE the post: a transferred buffer reads 0 after it
        const r = orig.call(this, msg, tr);
        if (msg && (msg.ev === 'write' || msg.ev === 'piece')) {
          seen.push({ ev: msg.ev, file: path.basename(msg.file), bytes, turn, first: !!msg.first, last: !!msg.last, abort: !!msg.abort });
          if (msg.ev === 'piece' && msg.first) for (const h of hooks.filter((x) => x.file === msg.file)) { hooks.splice(hooks.indexOf(h), 1); queueMicrotask(h.fn); }   // ITS file's first piece only: mid-pieces by construction
        }
        return r;
      };
      try { return await fn({ seen, onPost: (file, h) => hooks.push({ file, fn: h }), failNextPiece: (file) => failOnce.add(file) }); } finally { Worker.prototype.postMessage = orig; ticking = false; }
    };
    const rowsOf = (n, tag) => Array.from({ length: n }, (_, i) => Buffer.from(`  "${tag}${i}": ${JSON.stringify({ i, t: 'x'.repeat(3000) })}${i < n - 1 ? ',' : ''}\n`));
    const PB = SW.PIECE_BYTES;
    const pieceScenes = async () => withRecord(async ({ seen, onPost, failNextPiece }) => {
      const out = {};
      // (c) by reference vs a plain list
      for (const [tag, hand] of [['byref', (r) => SW.byRef(r)], ['list', (r) => r]]) {
        const dir = path.join(T12, `c-${tag}`); fs.mkdirSync(dir); const f = path.join(dir, 'index.json'), rows = rowsOf(6000, tag), all = Buffer.concat(rows);
        const w = SW.create({ log: quiet });
        try { const from = seen.length; w.dirty(f, { name: 'index.write', produce: () => hand(rows), debounceMs: 0 }); const landed = await w.durable(f, { timeoutMs: 20000 }); out[tag] = { landed, same: fs.readFileSync(f).equals(all), size: all.length, msgs: seen.slice(from).filter((x) => x.file === 'index.json') }; }
        finally { try { w.stop(); } catch { } }
      }
      // (d) a synchronous flush, and the exit, mid-pieces: the rest in their call
      for (const road of ['flushSync', 'exitFlush']) {
        const dir = path.join(T12, `d-${road}`); fs.mkdirSync(dir); const f = path.join(dir, 'index.json'), rows = rowsOf(6000, road), all = Buffer.concat(rows);
        const w = SW.create({ log: quiet });
        try {
          const from = seen.length; let inCall = null;
          onPost(f, () => { const r = road === 'flushSync' ? w.flushSync([f]) : w.exitFlush(); inCall = { whole: fs.existsSync(f) && fs.readFileSync(f).equals(all), left: (r.left || []).length }; });
          w.dirty(f, { name: 'index.write', produce: () => SW.byRef(rows), debounceMs: 0 });
          await until(() => inCall !== null, `the ${road} mid-pieces`);
          const msgs = seen.slice(from).filter((x) => x.file === 'index.json');
          out[road] = { ...inCall, msgs: msgs.length, oneTurn: msgs.every((x) => x.turn === msgs[0].turn), lastSent: msgs.length > 1 && msgs[msgs.length - 1].last };
        } finally { try { w.stop(); } catch { } }
      }
      // (e) a second whole write of the file mid-pieces: it waits, then writes the NEWER snapshot
      {
        const dir = path.join(T12, 'e-again'); fs.mkdirSync(dir); const f = path.join(dir, 'index.json'), one = rowsOf(6000, 'one'), two = rowsOf(6000, 'two');
        const w = SW.create({ log: quiet });
        try {
          const from = seen.length; let rows = one;
          onPost(f, () => { rows = two; w.dirty(f, { name: 'index.write', produce: () => SW.byRef(rows), debounceMs: 0, urgent: true }); });   // urgent: a waiter's write (a large store's pace would hold it ~9 s)
          w.dirty(f, { name: 'index.write', produce: () => SW.byRef(rows), debounceMs: 0 });
          await until(() => !w.pending(f) && fs.existsSync(f) && fs.readFileSync(f).equals(Buffer.concat(two)), 'the newer snapshot on disk');
          const msgs = seen.slice(from).filter((x) => x.file === 'index.json'), firsts = msgs.map((x, i) => (x.first ? i : -1)).filter((i) => i >= 0), lastOne = msgs.findIndex((x) => x.last);
          out.again = { writes: firsts.length, apart: firsts.length === 2 && firsts[1] > lastOne };
        } finally { try { w.stop(); } catch { } }
      }
      // (f) a handed buffer written into before its piece (verifyByRef): EBYREF, the previous version kept; its control lands
      for (const tag of ['written-into', 'kept']) {
        const dir = path.join(T12, `f-${tag}`); fs.mkdirSync(dir); const f = path.join(dir, 'index.json'), rows = rowsOf(4000, tag), lines = [];
        fs.writeFileSync(f, '{"old":1}');
        const w = SW.create({ log: { warn: (l) => lines.push(String(l)), log: () => { }, error: () => { } }, verifyByRef: true });
        try {
          if (tag === 'written-into') onPost(f, () => { rows[rows.length - 1][0] ^= 1; });
          w.dirty(f, { name: 'index.write', produce: () => SW.byRef(rows), debounceMs: 0 });
          const landed = await w.durable(f, { timeoutMs: 20000 });
          out[tag] = { landed, disk: fs.readFileSync(f, 'utf8').slice(0, 12), said: lines.find((l) => /index\.write/.test(l)) || '' };
        } finally { try { w.stop(); } catch { } }
      }
      // (j) a post that THROWS mid-pieces while the exit's flush drains it: nothing escapes the flush, every other store lands
      const postThrows = async (SWx, tag) => {
        const dir = path.join(T12, `j-${tag}`); fs.mkdirSync(dir); const big = path.join(dir, 'index.json'), small = path.join(dir, 'small.json'), rows = rowsOf(6000, tag), lines = [];
        const w = SWx.create({ log: { warn: (l) => lines.push(String(l)), log: () => { }, error: () => { } } });
        try {
          let r = null, threw = null;
          w.dirty(small, { name: 'small.write', produce: () => '{"s":1}', debounceMs: 60000 });
          onPost(big, () => { failNextPiece(big); try { r = w.exitFlush(); } catch (e) { threw = (e && e.message) || String(e); } });
          w.dirty(big, { name: 'index.write', produce: () => SW.byRef(rows), debounceMs: 0 });
          await until(() => r !== null || threw !== null, `the exit mid-pieces (${tag})`);
          return { threw, small: fs.existsSync(small) ? fs.readFileSync(small, 'utf8') : null, said: lines.find((l) => /index\.write not written/.test(l)) || '' };
        } finally { try { w.stop(); } catch { } }
      };
      out.throwLive = await postThrows(SW, 'live');
      out.throwRed = await postThrows(NO_CHECK, 'no-check');
      // (k) a handed buffer DETACHED before its piece (a producer's mistake): the write fails by name, the hub lives, a later write lands
      {
        const dir = path.join(T12, 'k-detached'); fs.mkdirSync(dir); const f = path.join(dir, 'index.json'), lines = [];
        const rows = Array.from({ length: 80 }, (_, i) => Buffer.alloc(65536, 97 + (i % 20)));   // each its own memory (alloc never pools)
        fs.writeFileSync(f, '{"old":1}');
        const w = SW.create({ log: { warn: (l) => lines.push(String(l)), log: () => { }, error: () => { } } });
        try {
          onPost(f, () => { const ab = rows[rows.length - 1].buffer; structuredClone(ab, { transfer: [ab] }); });   // detached under the writer
          w.dirty(f, { name: 'index.write', produce: () => SW.byRef(rows), debounceMs: 0 });
          const landed = await w.durable(f, { timeoutMs: 20000 });
          const keptNow = fs.readFileSync(f, 'utf8');   // read NOW: the next write lands below
          const good = Array.from({ length: 80 }, () => Buffer.alloc(65536, 98));
          w.dirty(f, { name: 'index.write', produce: () => SW.byRef(good), debounceMs: 0 });
          const again = w.flushSync([f]);
          out.detached = { landed, kept: landed === false ? keptNow : null, said: lines.find((l) => /index\.write not written/.test(l)) || '', againLeft: (again.left || []).length, again: fs.readFileSync(f).equals(Buffer.concat(good)) };
        } finally { try { w.stop(); } catch { } }
      }
      // (l) a buffer SPANNING pieces written into after its first slice was copied (verifyByRef): caught at its last slice
      {
        const dir = path.join(T12, 'l-span'); fs.mkdirSync(dir); const f = path.join(dir, 'index.json'), lines = [];
        const rows = [Buffer.alloc(6 * 1048576, 120)];
        fs.writeFileSync(f, '{"old":1}');
        const w = SW.create({ log: { warn: (l) => lines.push(String(l)), log: () => { }, error: () => { } }, verifyByRef: true });
        try {
          onPost(f, () => { rows[0][5 * 1048576] = 122; });   // its later part, after its first slice went
          w.dirty(f, { name: 'index.write', produce: () => SW.byRef(rows), debounceMs: 0 });
          out.span = { landed: await w.durable(f, { timeoutMs: 20000 }), disk: fs.readFileSync(f, 'utf8').slice(0, 12), said: lines.find((l) => /index\.write not written/.test(l)) || '' };
        } finally { try { w.stop(); } catch { } }
      }
      return out;
    });
    // (m) THE EXIT's FIRST PASS (a person's acts first) honours its own list: a parked whole write of another store waits for the rest pass
    const rankZero = async (SWx, tag) => {
      const dir = scene(`m-${tag}`, { hold: 'whole', holdName: 'a.json', holdTurns: 40, turnsFrom: 'parked' }), a = path.join(dir, 'a.json'), b = path.join(dir, 'b.json'), c = path.join(dir, 'c.json');
      const w = SWx.create({ log: quiet, workerPath: STAND });
      try {
        w.dirty(a, { name: 'a.write', produce: () => '{"a":1}', debounceMs: 0 });
        await until(() => fs.existsSync(path.join(dir, 'held')), 'a.json held');
        w.dirty(b, { name: 'b.write', produce: () => '{"b":1}', debounceMs: 0 });   // made by the append lane while W is busy: PARKED on W
        await until(() => { const r = w.stats().find((x) => x.file === b); return !!(r && r.inflight && !r.dirty); }, 'b.json made and waiting');
        w.dirty(c, { name: 'c.write', produce: () => '{"c":1}', debounceMs: 60000, rank: 0 });   // a person's act
        fs.writeFileSync(path.join(dir, 'parked'), '1');   // only now may a.json's hold run out, inside the exit
        w.beginExit(); w.exitFlush({ only: 'rank0' });
        const afterRank0 = evs(dir).filter((e) => e.ev === 'begin').map((e) => e.name).join(',');
        w.exitFlush();
        return { afterRank0, order: evs(dir).filter((e) => e.ev === 'begin').map((e) => e.name).join(',') };
      } finally { try { w.stop(); } catch { } }
    };
    // (n) both writer isolates answer the memory census by name
    const census = async () => {
      const WM = require(path.join(REPO, 'src/worker-memory.js')), dir = path.join(T12, 'n-census'); fs.mkdirSync(dir);
      const before = new Set(WM.trackedWorkers().map((x) => x.worker));   // this writer's own isolates only (others may still be leaving)
      const w = SW.create({ log: quiet });
      try {
        const whole = path.join(dir, 'w.json'), app = path.join(dir, 'a.ndjson');
        w.dirty(whole, { name: 'n.whole', produce: () => '{}', debounceMs: 0 }); await w.durable(whole, { timeoutMs: 8000 });
        w.dirty(app, { name: 'n.append', produce: () => ({ append: 'x\n' }), debounceMs: 0, urgent: true }); await w.durable(app, { timeoutMs: 8000 });
        const mine = WM.trackedWorkers().filter((x) => !before.has(x.worker) && (x.name === 'store-writer' || x.name === 'store-writer-append'));
        const hold = setInterval(() => { }, 1000);   // the census's own timer and the writer's threads are unref'd: this leg keeps the loop up (an empty loop ends the run with exit 13)
        let answers; try { answers = await WM.askMemory(mine, { timeoutMs: 4000 }); } finally { clearInterval(hold); }
        return answers.map((x) => `${x.name}:${x.mem ? Math.round(x.mem.heapTotal / 1048576) + 'MB' : 'none'}`).sort();
      } finally { try { w.stop(); } catch { } }
    };
    const [a1, a0, b1, b0, br, g1, g0, pc] = await Promise.all([lawTwo(SW, 'lanes'), lawTwo(ONE_LANE, 'one-lane'), fence(SW, 'fence', 'whole'), fence(NO_FENCE, 'no-fence', 'whole'), fence(SW, 'fence', 'append'), death(3, 'restart'), death(0, 'main'), pieceScenes()]);
    const [m1, m0, n1] = [await rankZero(SW, 'live'), await rankZero(ALL_PARKED, 'all-parked'), await census()];
    ok(!pc.throwLive.threw && pc.throwLive.small === '{"s":1}' && /index\.write not written/.test(pc.throwLive.said), `⑫ (j) a post that threw mid-pieces while the exit drained it: nothing escaped the flush, every other store landed («${pc.throwLive.said.slice(0, 100)}»)`, pc.throwLive);
    ok(!!pc.throwRed.threw && pc.throwRed.small === null, `⑫ (j) RED (the settle reads its job after the drain ended it): «${String(pc.throwRed.threw).slice(0, 80)}» out of the exit's flush — the other store never written`, pc.throwRed);
    ok(pc.detached.landed === false && pc.detached.kept === '{"old":1}' && /EBYREF/.test(pc.detached.said) && pc.detached.againLeft === 0 && pc.detached.again, `⑫ (k) a handed buffer detached before its piece: the write failed BY NAME («${pc.detached.said.slice(0, 110)}»), the previous version kept, the hub alive; the next write landed`, pc.detached);
    ok(pc.span.landed === false && pc.span.disk === '{"old":1}' && /EBYREF/.test(pc.span.said), `⑫ (l) a buffer spanning pieces, written into after its first slice: caught at its last slice (EBYREF), the previous version kept`, pc.span);
    ok(m1.afterRank0 === 'a.json,c.json' && m1.order === 'a.json,c.json,b.json', `⑫ (m) the exit's rank-0 pass wrote the person's act and left the parked whole write of another store for the rest pass (${m1.order})`, m1);
    ok(m0.afterRank0 !== 'a.json,c.json' && /b\.json.*c\.json/.test(m0.order), `⑫ (m) RED (the parked loop without the pass's list): the parked write went ahead of the person's act (${m0.order})`, m0);
    ok(n1.length === 2 && n1.every((x) => !/none$/.test(x)), `⑫ (n) both writer isolates answer the memory census by name (${n1.join(', ')})`, n1);
    ok(a1.answered === true && a1.heldStill && a1.acts === 'line\n' && a1.bigLanded === true && /begin big\.json · begin acts\.ndjson · end acts\.ndjson · end big\.json/.test(a1.order), `⑫ (a) LAW 2: an append to another file landed and was answered WHILE the whole write was held (${a1.order})`, a1);
    ok(a0.answered === null && a0.acts === null && !a0.actsBegun && a0.actsLanded === true && /end big\.json.*begin acts\.ndjson/.test(a0.order), `⑫ (a) RED (one lane for every job): the append was made and WAITED behind the held whole write — not begun while it was held (${a0.order})`, a0);
    ok(b1.begun === 2 && b1.bytes === 'compacted\nline 2\n' && /begin append · end append · begin whole · end whole · begin append · end append/.test(b1.order), `⑫ (b) THE FENCE: an append of the file asked while its own whole write was held began only after it (${b1.order})`, b1);
    ok(b0.begun === 3 && b0.bytes !== 'compacted\nline 2\n', `⑫ (b) RED (no fence): the append ran beside its own file's whole write — ${JSON.stringify(b0.bytes)} on disk (${b0.order})`, b0);
    ok(br.begun === 1 && br.bytes === 'compacted\n' && /begin append · end append · begin whole · end whole/.test(br.order), `⑫ (b) the reverse: a whole write of the file asked while its append was held began only after it (${br.order})`, br);
    const c1 = pc.byref, c0 = pc.list, n = Math.ceil(c1.size / PB);
    ok(c1.landed && c1.same && c1.msgs.length === n && c1.msgs.every((x) => x.ev === 'piece' && x.bytes > 0 && x.bytes <= PB) && c1.msgs.reduce((k, x) => k + x.bytes, 0) === c1.size && c1.msgs[0].first && c1.msgs[n - 1].last && c1.msgs.every((x, i) => !i || x.turn > c1.msgs[i - 1].turn),
      `⑫ (c) LAW 1: ${(c1.size / 1048576).toFixed(1)} MB handed by reference went to the real thread in ${c1.msgs.length} pieces of ≤ ${PB / 1048576} MB, ONE A TURN (turns ${c1.msgs.map((x) => x.turn).join(',')}), the bytes on disk the whole`, c1.msgs);
    ok(c0.landed && c0.same && c0.msgs.length === 1 && c0.msgs[0].ev === 'write' && c0.msgs[0].bytes === c0.size, `⑫ (c) RED (a plain list, the road before): ONE message of every byte (${c0.msgs.map((x) => `${x.ev} ${x.bytes}`).join(', ')}) in one turn`, c0.msgs);
    ok(pc.flushSync.whole && pc.flushSync.left === 0 && pc.flushSync.oneTurn && pc.flushSync.lastSent && pc.exitFlush.whole && pc.exitFlush.oneTurn && pc.exitFlush.lastSent, `⑫ (d) a synchronous flush and the exit mid-pieces sent the rest in their call, in order: the whole on disk when they returned (${pc.flushSync.msgs} / ${pc.exitFlush.msgs} pieces in one turn)`, { flushSync: pc.flushSync, exitFlush: pc.exitFlush });
    ok(pc.again.writes === 2 && pc.again.apart, '⑫ (e) a second whole write asked mid-pieces waited for the first to end, then wrote the NEWER snapshot — never two temps of one file', pc.again);
    ok(pc['written-into'].landed === false && pc['written-into'].disk === '{"old":1}' && /EBYREF/.test(pc['written-into'].said) && pc.kept.landed === true && pc.kept.disk !== '{"old":1}', `⑫ (f) a handed buffer written into before its piece: the write failed by name («${pc['written-into'].said.slice(0, 120)}»), the previous version kept; its control landed`, { into: pc['written-into'], kept: pc.kept });
    ok(g1.first === false && /^false ETHREAD,true$/.test(g1.told) && g1.bytes === 'one line\n' && g1.lines.some((l) => /the append thread stopped \(it exited \(3\)\) — restarted \(1 of 3 this hour\)/.test(l)) && g1.lines.some((l) => /audit\.write not written \(ETHREAD; attempt 1\)/.test(l)),
      `⑫ (g) the append thread lost after the bytes left: answered false (ETHREAD), its store told (${g1.told}), restarted and said, written again once`, g1);
    ok(g0.first === false && g0.bytes === 'one line\n' && g0.modes.append === 'main' && g0.lines.some((l) => /the append thread stopped 1 times within an hour \(it exited \(3\)\) — from now on every append is written ON THE MAIN THREAD/.test(l)),
      `⑫ (g) past its restarts (0 here): every append on the main thread, said — the whole lane untouched (${JSON.stringify(g0.modes)})`, g0);
    // (i) THE SNAPSHOT IS NEVER WRITTEN INTO (r1328 (1)): every producer that hands a list BY REFERENCE is a row here, with the
    // reason its buffers are never written into after the hand-over (a store's chunks REPLACED, never written into); a new
    // caller of byRef( without its row is red by name. A producer that cannot promise it hands a plain list (copied, as before).
    const BYREF_PRODUCERS = [   // [file, why]
      ['src/channel-store.js', 'B-360d found holder 1 (lane bl-loop-b): produceIndex hands the index\'s parts — the layout\'s chunk buffers, with the top and the separators assemble() makes fresh each write — and none is written into after the hand-over: serializeChunk is the ONE place a chunk\'s buffer is made, and it REPLACES it (c.buf = Buffer.from(…)), never writes into it; no Buffer-writing call touches a part (test-channel-index-burst ① censuses the store\'s text for it, a planted writer its red)'],
      ['src/hosts.js', 'B-0248 unit 4 (lane bl-loop-b): _landCacheWhole hands a remote transcript\'s fetched buffer — the fetch\'s own, never written into after the hand-over (its copy goes to disk, the buffer is dropped)'],
      ['src/kept-seed.js', '主开发 r9606 / r10160 (lane lg-rewind): keep hands a kept state\'s buffer — the transcript worker\'s own, transferred to this thread; nothing writes into it after the hand-over (keep holds only the view it hands on)'],
    ];
    const { trackedFiles } = await import('./tracked-files.mjs');
    // a call ON THE WRITER (a member call `….byRef(`), never a bare name anywhere: src/lib's own byRef functions are not the writer's
    const byRefCallers = (texts) => Object.entries(texts).filter(([f, t]) => f !== 'src/store-writer.js' && /\.byRef\(/.test(t)).map(([f]) => f).sort();
    const callers = byRefCallers(Object.fromEntries(trackedFiles(REPO, 'src', 'server.js').filter((f) => /\.(?:c|m)?js$/.test(f)).map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')])));
    const planted = byRefCallers({ 'src/zz-store.js': "const W = () => require('./store-writer.js');\nW().dirty(f, { produce: () => W().byRef(chunks) });", 'src/lib/zz-pick.js': 'function byRef(ref) { return ref; }\nconst x = byRef(1);' });
    ok(JSON.stringify(planted) === JSON.stringify(['src/zz-store.js']), `⑫ (i) CONTROL: a planted producer handing to the writer is found (${planted.join(', ')}); a bare byRef of src/lib is not the writer's`, planted);
    ok(JSON.stringify(callers) === JSON.stringify(BYREF_PRODUCERS.map((r) => r[0]).sort()), `⑫ (i) every producer handing a list by reference is a row with its promise (${callers.length ? callers.join(', ') : 'none yet'})`, { callers, rows: BYREF_PRODUCERS });
    // 主开发 r11404 E4 — A WRITE FED IN PIECES CANNOT BE SIDELINED (a thread mid-pieces is never moved aside: sideline refuses l.feed), so no
    // store that hands its bytes BY REFERENCE may answer at once — each producer's store by name, none in ANSWERING nor declared answers
    const BYREF_STORES = { 'src/channel-store.js': 'channels-index.write', 'src/hosts.js': 'remote-jsonl.write', 'src/kept-seed.js': 'kept-seed.write' };
    const answeringOf = (wsrc) => { const m = /const ANSWERING = new Set\(\[([\s\S]*?)\]\)/.exec(wsrc); return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null; };
    const piecesAnswer = (wsrc, texts) => { const A = answeringOf(wsrc) || []; return Object.entries(BYREF_STORES).filter(([f, n]) => A.includes(n) || new RegExp(`name: '${n.replace(/\./g, '\\.')}'[^\\n]*answers: true`).test(texts[f] || '')).map(([, n]) => n); };
    const byrefTexts = Object.fromEntries(Object.keys(BYREF_STORES).map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]));
    ok(!!answeringOf(srcW) && answeringOf(srcW).includes('msg-stash.write') && Object.keys(BYREF_STORES).sort().join() === BYREF_PRODUCERS.map((r) => r[0]).sort().join() && piecesAnswer(srcW, byrefTexts).length === 0,
      `⑫ (i) r11404 E4: no producer of pieces answers at once — its stores (${Object.values(BYREF_STORES).join(', ')}) neither in ANSWERING nor declared answers (a write fed in pieces is never sidelined)`, piecesAnswer(srcW, byrefTexts));
    ok(JSON.stringify(piecesAnswer(srcW.replace('const ANSWERING = new Set([', "const ANSWERING = new Set(['channels-index.write', "), byrefTexts)) === '["channels-index.write"]', '⑫ (i) r11404 E4 CONTROL: a producer of pieces planted into ANSWERING is found by name');
    // (h) unit 1 on the pieces road, with a recording file system — RED: the sync removed
    const recOf = (file, tmp) => {
      const order = [], fds = new Map(), role = (x) => (String(x) === tmp ? 'temp' : String(x) === file ? 'file' : path.basename(String(x)));
      return { order, fs: { ...fs,
        openSync: (q, ...a) => { const fd = fs.openSync(q, ...a); fds.set(fd, role(q)); order.push('open ' + role(q)); return fd; },
        writeSync: (fd, ...a) => { const k = fs.writeSync(fd, ...a); if (order[order.length - 1] !== 'write ' + fds.get(fd)) order.push('write ' + fds.get(fd)); return k; },
        fsyncSync: (fd) => { order.push('fsync ' + fds.get(fd)); return fs.fsyncSync(fd); },
        closeSync: (fd) => { order.push('close ' + fds.get(fd)); return fs.closeSync(fd); },
        renameSync: (x, y) => { order.push(`rename ${role(x)} > ${role(y)}`); return fs.renameSync(x, y); } } };
    };
    const ab = (t) => { const b = Buffer.from(t); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
    const byPieces = (W, tag, abort = false) => {
      const dir = path.join(T12, `h-${tag}`); fs.mkdirSync(dir); const file = path.join(dir, 's.json'), tmp = file + '.tmp-h'; fs.writeFileSync(file, 'old');
      const r = recOf(file, tmp), base = { id: 7, file, tmp, mode: 0o600 };
      let cur = null, done = null;
      for (const m of [{ ...base, ev: 'piece', first: true, parts: [ab('{"a":')] }, { ...base, ev: 'piece', parts: [ab('1')] }, { ...base, ev: 'piece', last: true, abort, parts: [ab('}')] }]) { const x = W.pieceJob(m, cur, r.fs); cur = x.cur; done = x.done; }
      return { order: r.order.join(' → '), disk: fs.readFileSync(file, 'utf8'), err: done && done.err ? done.err.code : null, tempLeft: fs.existsSync(tmp) };
    };
    const srcK = fs.readFileSync(path.join(REPO, 'src/store-writer-worker.js'), 'utf8');
    const NO_SYNC = M12.load('src/store-writer-worker.js', anchored(srcK, 'try { writeAll(fs, cur.fd, m.parts); if (m.last) { try { fs.fsyncSync(cur.fd); } catch (e) { cur.noSync = unsynced(e); } } } catch (e) { cur.err = e; }', 'try { writeAll(fs, cur.fd, m.parts); } catch (e) { cur.err = e; }', 'a write in pieces renamed with no sync'), 'pieces-no-sync');
    const h1 = byPieces(WK, 'real'), h0 = byPieces(NO_SYNC, 'no-sync'), hA = byPieces(WK, 'abort', true);
    ok(h1.order === 'open temp → write temp → fsync temp → close temp → rename temp > file' && h1.disk === '{"a":1}' && !h1.err && !h1.tempLeft, `⑫ (h) the pieces road: ${h1.order}`, h1);
    ok(!/fsync/.test(h0.order) && /rename temp > file/.test(h0.order), `⑫ (h) RED (the sync removed): ${h0.order}`, h0);
    ok(!!hA.err && !/rename/.test(hA.order) && hA.disk === 'old' && !hA.tempLeft, `⑫ (h) an ABORT at the last piece renames nothing, removes the temp, keeps the previous version (${hA.err})`, hA);

    // 主开发 r13911 / r13922 — THE BLOCKS BELOW RUN IN FOUR GROUPS SIDE BY SIDE (the fast row's law: in-process under ten seconds). Each
    // block holds its stand-in by its OWN scene folder (a release marker there) on a writer of its own, with copies of its own: they share
    // nothing but the helpers above and the definitions of (i) and (h), which ran first. A block that reads another's copy runs in that
    // block's group, after it: (q7) after (p) (its ANSWER), (r13296 (2)) after (q) (its LEAVES). Every leg and every red is kept; only the
    // order of the lines between the groups moves
    const runs = [];
    runs.push((async () => {   // group A — (o): the chain's move, its meetings
    // (o) THE CHAIN'S MOVE, ITS MEETINGS (round wgxur2rci (1)–(3)): line 42's REWRITE of an append store between two appends of THAT
    // store across the two lanes — the fence keeps it in order (RED: no fence — the second append runs beside the held rewrite, and
    // the rewrite carries it ahead of its own line); a thread LOST during a rewrite takes the base's road, the store dirty again
    // (RED: the lost-append road, «ETHREAD» — the trim told FAILED though its rename may have landed); the PIECE ROAD under B-f276
    // 1b's two laws, as the plain road: a store read missing lands by its EXCLUSIVE link, a file that appeared kept (RED: a plain
    // rename writes over it), and a temp still a second name of the store is never written through (RED: no check)
    const RW = { rewrite: { ranges: new Float64Array([0, 7]), size: 7 }, then: 'R\n' };   // keep «line 0\n» (7 bytes), then its own line
    const rewriteBetween = async (SWx, tag) => {
      const dir = scene(`o-${tag}`, { hold: 'whole' }), f = path.join(dir, 'stash.ndjson');
      let phase = 0;
      const produce = () => (phase === 1 ? { ...RW, rewrite: { ranges: RW.rewrite.ranges.slice(), size: 7 } } : { append: `line ${phase}\n` });
      const w = SWx.create({ log: quiet, workerPath: STAND });
      try {
        w.dirty(f, { name: 'stash.write', produce, debounceMs: 0, urgent: true }); await w.durable(f, { timeoutMs: 8000 });   // an append store
        phase = 1; w.dirty(f, { name: 'stash.write', produce, debounceMs: 0, urgent: true });   // the REWRITE (a whole job to the stand-in), held
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the rewrite held');
        phase = 2; w.dirty(f, { name: 'stash.write', produce, debounceMs: 0, urgent: true });   // an append of THAT store
        await timerTurns(4);
        const st = w.stats().find((x) => x.file === f), taken = !!(st && !st.dirty);
        if (taken) await until(() => evs(dir).filter((e) => e.ev === 'begin').length >= 3, 'the unfenced append to begin');
        const begun = evs(dir).filter((e) => e.ev === 'begin').length;
        fs.writeFileSync(path.join(dir, 'release'), '1');
        await until(() => !w.pending(f), 'the stash landed');
        return { begun, order: evs(dir).filter((e) => e.ev !== 'answered').map((e) => `${e.ev} ${e.kind}`).join(' · '), bytes: fs.readFileSync(f, 'utf8') };
      } finally { try { w.stop(); } catch { } }
    };
    const rewriteLost = async (SWx, tag) => {
      const dir = scene(`o-d-${tag}`, { die: 'whole' }), f = path.join(dir, 'stash.ndjson'), told = [];
      let phase = 0;
      const produce = () => (phase === 1 ? { ...RW, rewrite: { ranges: RW.rewrite.ranges.slice(), size: 7 } } : { append: `line ${phase}\n` });
      const onWritten = (okW, e) => told.push(`${okW}${e && e.code ? ' ' + e.code : ''}`);
      const w = SWx.create({ log: quiet, workerPath: STAND });
      try {
        w.dirty(f, { name: 'stash.write', produce, debounceMs: 0, urgent: true, onWritten }); await w.durable(f, { timeoutMs: 8000 });
        fs.writeFileSync(path.join(dir, 'die'), '1');   // the whole lane's thread exits at the rewrite
        phase = 1; w.dirty(f, { name: 'stash.write', produce, debounceMs: 0, urgent: true, onWritten });
        await until(() => !w.pending(f) && told.length >= 2 && told[told.length - 1] === 'true', 'the rewrite written again by the restarted thread');
        return { told: told.join(', '), bytes: fs.readFileSync(f, 'utf8') };
      } finally { try { w.stop(); } catch { } }
    };
    const NO_REWRITE_ROAD = M12.load('src/store-writer.js', anchored(srcW, 'if (s && f.append && !f.rewrite && !f.unlink && !s.forgotten) fail(', 'if (s && f.append && !f.unlink && !s.forgotten) fail(', 'a lost rewrite takes the base\'s road'), 'no-rewrite-road');   // stale-pins: kept (the old requeue's line: the RED)
    const [o1, o0, d1, d0] = await Promise.all([rewriteBetween(SW, 'fence'), rewriteBetween(NO_FENCE, 'no-fence'), rewriteLost(SW, 'road'), rewriteLost(NO_REWRITE_ROAD, 'append-road')]);
    ok(o1.begun === 2 && o1.bytes === 'line 0\nR\nline 2\n' && o1.order === 'begin append · end append · begin whole · end whole · begin append · end append', `⑫ (o) a REWRITE between two appends of ONE store on the two lanes: the second append began only after the rewrite landed, the file in order (${JSON.stringify(o1.bytes)}; ${o1.order})`, o1);
    ok(o0.bytes !== 'line 0\nR\nline 2\n', `⑫ (o) RED (no fence): the append ran beside the held rewrite — ${JSON.stringify(o0.bytes)} on disk (${o0.order})`, o0);
    ok(!/ETHREAD/.test(d1.told) && d1.bytes === 'line 0\nR\n', `⑫ (o) a thread LOST during a rewrite: the store dirty again (the base's road — its producer says «not confirmed»), written again by the restarted thread, never told ETHREAD (${d1.told})`, d1);
    ok(/false ETHREAD/.test(d0.told), `⑫ (o) RED (the lost-append road for a rewrite): the trim was told FAILED by ETHREAD though its rename may have landed (${d0.told})`, d0);
    // the piece road, B-f276 1b's two laws (a recording fs, as (h)) — the link and an unlink the storage refuses
    const recX = (file, tmp, { unlinkFails = false } = {}) => {
      const order = [], fds = new Map(), role = (x) => (String(x) === tmp ? 'temp' : String(x) === file ? 'file' : path.basename(String(x)));
      return { order, fs: { ...fs,
        openSync: (q, ...a) => { const fd = fs.openSync(q, ...a); fds.set(fd, role(q)); order.push('open ' + role(q)); return fd; },
        writeSync: (fd, ...a) => { const k = fs.writeSync(fd, ...a); if (order[order.length - 1] !== 'write ' + fds.get(fd)) order.push('write ' + fds.get(fd)); return k; },
        linkSync: (x, y) => { order.push(`link ${role(x)} > ${role(y)}`); return fs.linkSync(x, y); },
        unlinkSync: (x) => { if (unlinkFails && String(x) === tmp) { order.push('unlink temp REFUSED'); throw Object.assign(new Error('the storage refused the removal'), { code: 'EBUSY' }); } order.push('unlink ' + role(x)); return fs.unlinkSync(x); },
        renameSync: (x, y) => { order.push(`rename ${role(x)} > ${role(y)}`); return fs.renameSync(x, y); } } };
    };
    const piecesOf = (W, r, file, tmp, extra) => {
      const base = { id: 11, file, tmp, mode: 0o600, ...extra };
      let cur = null, done = null;
      for (const m of [{ ...base, ev: 'piece', first: true, parts: [ab('{"x":')] }, { ...base, ev: 'piece', last: true, parts: [ab('1}')] }]) { const x = W.pieceJob(m, cur, r.fs); cur = x.cur; done = x.done; }
      return { order: r.order.join(' → '), disk: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null, err: done && done.err ? done.err.code : null };
    };
    const exclusive = (W, tag, appeared) => {
      const dir = path.join(T12, `o-x-${tag}`); fs.mkdirSync(dir); const file = path.join(dir, 's.json'), tmp = file + '.tmp-x';
      if (appeared) fs.writeFileSync(file, 'appeared');
      const x = piecesOf(W, recX(file, tmp), file, tmp, { exclusive: true });
      return { ...x, tempLeft: fs.existsSync(tmp) };
    };
    const linkedTemp = (W, tag) => {
      const dir = path.join(T12, `o-l-${tag}`); fs.mkdirSync(dir); const file = path.join(dir, 's.json'), tmp = file + '.tmp-l';
      fs.writeFileSync(file, 'old'); fs.writeFileSync(tmp, 'a temp that is a second name');
      W.linkedHere(recX(path.join(dir, 'other.json'), tmp, { unlinkFails: true }).fs, tmp, path.join(dir, 'other.json'));   // its removal refused: THIS module's temp is still linked
      return piecesOf(W, recX(file, tmp, { unlinkFails: true }), file, tmp, {});
    };
    const NO_XLINK = M12.load('src/store-writer-worker.js', anchored(srcK, '        if (m.exclusive && linkedHere(fs, m.tmp, m.file)) { if (m.ownOnly) { cur.own = made1; OWN.set(m.file, made1); } }', '        if (false) { }', 'the piece road\'s exclusive landing'), 'no-xlink');   // the piece road's own commit lines (as writeJob's, since the move onto the train)
    const NO_LCHECK = M12.load('src/store-writer-worker.js', anchored(srcK, '    else if (LINKED.has(m.tmp) && !dropTemp(fs, m.tmp)) cur.err = ', '    else if (false) cur.err = ', 'the piece road\'s linked-temp check'), 'no-lcheck');
    const x1 = exclusive(WK, 'missing', false), x2 = exclusive(WK, 'appeared', true), x0 = exclusive(NO_XLINK, 'red', true);
    ok(!x1.err && x1.disk === '{"x":1}' && /link temp > file/.test(x1.order) && !/rename/.test(x1.order) && !x1.tempLeft, `⑫ (o) the piece road lands a store read MISSING by its exclusive link, as writeJob does (${x1.order})`, x1);
    ok(x2.err === 'EEXIST' && x2.disk === 'appeared' && !x2.tempLeft, `⑫ (o) …and a file that APPEARED is kept: the write fails EEXIST (its store's «appeared» road), the temp removed (${x2.order})`, x2);
    ok(x0.disk === '{"x":1}', `⑫ (o) RED (the piece road with no exclusive link: a plain rename at the last piece): the file that appeared was written over (${x0.order})`, x0);
    const l1 = linkedTemp(WK, 'check'), l0 = linkedTemp(NO_LCHECK, 'red');
    ok(l1.err === 'ETEMPLINKED' && !/(open|write) temp/.test(l1.order) && l1.disk === 'old', `⑫ (o) a temp still a SECOND NAME of a store is never written through on the piece road: refused ETEMPLINKED, the store as it was (${l1.order})`, l1);
    ok(/write temp/.test(l0.order) || l0.err !== 'ETEMPLINKED', `⑫ (o) RED (no check): the piece road wrote through a temp that is still a second name (${l0.order}; ${l0.err})`, l0);
    // round w7skcarva (r2248): a rewrite's lines handed BY REFERENCE are refused by name (EBADBYTES), the file as it was
    { const dir = path.join(T12, 'o-byref'); fs.mkdirSync(dir); const f = path.join(dir, 's.ndjson'); fs.writeFileSync(f, 'kept\n'); const told = [], w = SW.create({ log: quiet });
      try { w.dirty(f, { name: 's.write', produce: () => ({ rewrite: { ranges: new Float64Array([0, 5]), size: 5 }, then: SW.byRef([Buffer.from('x\n')]) }), debounceMs: 0, urgent: true, onWritten: (okW, e) => told.push(`${okW} ${e && e.code}`) }); await until(() => told.length > 0, 'the refusal said'); } finally { try { w.stop(); } catch { } }
      ok(told[0] === 'false EBADBYTES' && fs.readFileSync(f, 'utf8') === 'kept\n', `⑫ (o) a rewrite's lines handed BY REFERENCE are refused by name (${told[0]}), the file as it was`, told); }
    })());
    runs.push((async () => {   // group B — (p), (p3), (p4), (q), then (q7) and (r13296 (2)), which read (p)'s and (q)'s copies
    // (p) THE OWN NUMBERS ACROSS THE LANES (B-f276 1c × the lanes): an own-only store's file that ONE thread made is its store's own
    // on the OTHER thread too (each thread's map is its own) — (p1) through the SHARED CELLS: its first append settled by a
    // synchronous flush (the answer not read yet), the compaction flushed IN THE SAME CALL on the whole-write thread lands; RED: a
    // settle that reads no numbers from the cells — refused as a file that appeared. (p2) through the ANSWER: a first append that
    // CREATED the file and then failed, then the compaction, lands; RED: an answer that carries only a job's own result — refused.
    const ownCells = async (SWx, tag) => {
      const dir = path.join(T12, `p-cells-${tag}`); fs.mkdirSync(dir); const f = path.join(dir, 'acts.ndjson'), said = [];
      const w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } } });
      try {
        const wa = path.join(dir, 'warm.ndjson'), ww = path.join(dir, 'warm.json');
        w.dirty(wa, { name: 'warm.append', produce: () => ({ append: 'w\n' }), debounceMs: 0, urgent: true });
        w.dirty(ww, { name: 'warm.write', produce: () => '{"w":1}', debounceMs: 0, urgent: true });
        await Promise.all([w.durable(wa, { timeoutMs: 8000 }), w.durable(ww, { timeoutMs: 8000 })]);   // both threads up: the flushes below wait on writes only
        let whole = false;
        const produce = () => (whole ? 'compacted\n' : { append: 'line 1\n' });
        w.dirty(f, { name: 'acts.write', produce, debounceMs: 0, ownOnly: true });
        const a = w.flushSync([f]);   // the append thread: its file made ('ax'), the job settled through the cells
        whole = true; w.dirty(f, { name: 'acts.write', produce, debounceMs: 0, ownOnly: true });
        const b = w.flushSync([f]);   // the SAME turn: the whole-write thread, the append's answer still unread
        return { a: a.written.length, b: b.written.length, disk: fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null, refused: said.some((l) => /appeared since/.test(l)) };
      } finally { try { w.stop(); } catch { } }
    };
    const srcK0 = fs.readFileSync(path.join(REPO, 'src/store-writer-worker.js'), 'utf8');
    const asThread = (src) => anchored(src, 'if (parentPort && require.main === module) serve(parentPort, S);', 'if (parentPort) serve(parentPort, S);', 'the copy is the thread\'s own script');
    const plantFail = (src) => anchored(src, '      writeAll(fs, fd, m.parts);\n      if (m.flushed !== false) { try { fs.fsyncSync(fd); }', "      if (FS.existsSync(m.file + '.fail')) { FS.unlinkSync(m.file + '.fail'); throw Object.assign(new Error('a planted failure after the create'), { code: 'EIO' }); }\n      writeAll(fs, fd, m.parts);\n      if (m.flushed !== false) { try { fs.fsyncSync(fd); }", 'an append that fails after its create');
    const ANSWER = M12.write('src/store-writer-worker.js', plantFail(asThread(srcK0)), 'answer');
    const ANSWER_RED = M12.write('src/store-writer-worker.js', anchored(plantFail(asThread(srcK0)), '  const ownNow = (m, own, was) => own || (m.ownOnly && m.file && OWN.get(m.file) !== was ? OWN.get(m.file) || null : null);', '  const ownNow = (m, own, was) => own || null;', 'an answer that carries only a job\'s own result'), 'answer-red');
    const ownAnswer = async (workerPath, tag) => {
      const dir = path.join(T12, `p-answer-${tag}`); fs.mkdirSync(dir); const f = path.join(dir, 'acts.ndjson'), said = [];
      const w = SW.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath });
      try {
        let whole = false;
        const produce = () => (whole ? 'compacted\n' : { append: 'line 1\n' });
        fs.writeFileSync(f + '.fail', '1');   // the FIRST append makes the file, then fails (planted after the create)
        w.dirty(f, { name: 'acts.write', produce, debounceMs: 0, ownOnly: true, urgent: true });
        const first = await w.durable(f, { timeoutMs: 8000 });   // false: its answer read (the failure said), the store owed again
        const made = fs.existsSync(f);
        whole = true;
        const b = w.flushSync([f]);   // the compaction, on the whole-write thread, before the append's retry
        return { first, made, b: b.written.length, disk: fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null, refused: said.some((l) => /appeared since/.test(l)) };
      } finally { try { w.stop(); } catch { } }
    };
    const NO_CELLS_OWN = M12.load('src/store-writer.js', anchored(srcW, '    if (s) { const o = jobOwn(l); if (o) s.own = o; }', '    void 0;', 'a settle that reads no own numbers from the cells'), 'no-cells-own');
    const [p1, p0, q1, q0] = await Promise.all([ownCells(SW, 'cells'), ownCells(NO_CELLS_OWN, 'no-cells'), ownAnswer(ANSWER, 'answer'), ownAnswer(ANSWER_RED, 'answer-red')]);
    ok(p1.disk === 'compacted\n' && !p1.refused && p1.a === 1, `⑫ (p1) an own-only store's first append settled by a synchronous flush, its compaction flushed in the same call on the OTHER thread: written (${JSON.stringify(p1.disk)}), never refused as a file that appeared — the cells carried its own numbers`, p1);
    ok(p0.refused && p0.disk === 'line 1\n', `⑫ (p1) RED (a settle that reads no numbers from the cells): the compaction refused its store's own file (${JSON.stringify(p0.disk)})`, p0);
    ok(q1.first === false && q1.made && q1.disk === 'compacted\n' && !q1.refused, `⑫ (p2) an own-only store's FIRST append made the file and then failed: the answer carried the numbers — the compaction on the other thread landed (${JSON.stringify(q1.disk)})`, q1);
    ok(q0.refused && q0.disk === '', `⑫ (p2) RED (an answer that carries only a job's own result): the compaction refused the file its own failed append made (${JSON.stringify(q0.disk)})`, q0);
    // (p3) r2593 (1): A STALE MAP ENTRY IS NEVER HANDED BACK — the append thread made X, a compaction on the whole-write thread
    // renamed Y over it, an append on the append thread fails at its open (before its own numbers): the append retried THERE
    // lands over Y. RED: the thread hands back its map entry whatever the job's end — the old pair X over the store's Y, the
    // retried append refused as a file that appeared, for good
    const plantOpen = (src) => anchored(src, '    try { fd = openA(); } catch (e) {', "    if (FS.existsSync(m.file + '.failopen')) { FS.unlinkSync(m.file + '.failopen'); throw Object.assign(new Error('a planted open failure'), { code: 'EMFILE' }); }\n    try { fd = openA(); } catch (e) {", 'an append that fails at its open');
    const STALE = M12.write('src/store-writer-worker.js', plantOpen(asThread(srcK0)), 'stale');
    const STALE_RED = M12.write('src/store-writer-worker.js', anchored(plantOpen(asThread(srcK0)), '  const ownNow = (m, own, was) => own || (m.ownOnly && m.file && OWN.get(m.file) !== was ? OWN.get(m.file) || null : null);', '  const ownNow = (m, own) => own || (m.ownOnly && m.file ? OWN.get(m.file) || null : null);', 'the map entry handed back whatever the job\'s end'), 'stale-red');   // stale-pins: kept (the line before r2593, the RED copy)
    const staleScene = async (workerPath, tag) => {
      const dir = path.join(T12, `p-stale-${tag}`); fs.mkdirSync(dir); const f = path.join(dir, 'acts.ndjson'), said = [];
      const w = SW.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath });
      try {
        let phase = 0;
        const produce = () => (phase === 1 ? 'compacted\n' : { append: phase === 0 ? 'line 1\n' : 'line 2\n' });
        const step = () => { w.dirty(f, { name: 'acts.write', produce, debounceMs: 0, ownOnly: true, urgent: true }); return w.durable(f, { timeoutMs: 8000 }); };
        const made = await step();                     // the append thread makes X
        phase = 1; const compacted = await step();     // the whole-write thread renames Y over it
        phase = 2; fs.writeFileSync(f + '.failopen', '1');
        const failed = await step();                   // the append thread fails at its open: false, its answer read
        const b = w.flushSync([f]);                    // the append retried on the append thread, before the writer's backoff
        return { made, compacted, failed, b: b.written.length, disk: fs.readFileSync(f, 'utf8'), refused: said.some((l) => /appeared since/.test(l)) };
      } finally { try { w.stop(); } catch { } }
    };
    // (p4) r2593 (2): THE MAIN-THREAD ROAD ON A FAILURE — the append lane past its restarts (main-only): a FIRST own-only append
    // that made the file there and then failed hands its numbers to the store's cell off its error, and the owed compaction on
    // the whole-write thread lands. RED: writeHere's catch records no numbers — the compaction refused for good
    const mainScene = async (SWx, tag) => {
      const dir = scene(`p-main-${tag}`, { die: 'append' }), f = path.join(dir, 'acts.ndjson'), said = [], told = [];
      fs.writeFileSync(path.join(dir, 'die'), '1');   // the append thread exits at its first append: past restartsMax 0, appends go to the main thread
      fs.writeFileSync(f + '.mfail', '1');            // the main thread's write of it then fails after its create
      const mfs = { ...fs, writeSync: (fd, ...a) => { if (fs.existsSync(f + '.mfail')) { fs.unlinkSync(f + '.mfail'); throw Object.assign(new Error('a planted failure after the create (the main thread)'), { code: 'EIO' }); } return fs.writeSync(fd, ...a); } };
      const w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND, restartsMax: 0, fs: mfs });
      try {
        let whole = false;
        const produce = () => (whole ? 'compacted\n' : { append: 'line 1\n' });
        w.dirty(f, { name: 'acts.write', produce, debounceMs: 0, ownOnly: true, urgent: true, onWritten: (okW, e) => told.push(`${okW}${e && e.code ? ' ' + e.code : ''}`) });
        await until(() => told.some((x) => /EIO/.test(x)), 'the main thread\'s append failed after its create');
        const mode = w.modes().append, made = fs.existsSync(f);
        whole = true;
        const b = w.flushSync([f]);   // the owed compaction, on the whole-write lane's own thread
        return { mode, made, told: told.join(','), b: b.written.length, disk: fs.readFileSync(f, 'utf8'), refused: said.some((l) => /appeared since/.test(l)) };
      } finally { try { w.stop(); } catch { } }
    };
    const NO_MAIN_OWN = M12.load('src/store-writer.js', anchored(srcW, '    } catch (e) { if (e && e.own) s.own = e.own; if (!p.append)', '    } catch (e) { if (!p.append)', 'writeHere\'s catch that records no numbers'), 'no-main-own');   // stale-pins: kept (the line before r2593, the RED copy)
    const [staleOk, staleRed, mainOk, mainRed] = await Promise.all([staleScene(STALE, 'stale'), staleScene(STALE_RED, 'stale-red'), mainScene(SW, 'main'), mainScene(NO_MAIN_OWN, 'main-red')]);
    ok(staleOk.made && staleOk.compacted && staleOk.failed === false && staleOk.disk === 'compacted\nline 2\n' && !staleOk.refused, `⑫ (p3) a compaction on the whole-write thread, an append failing at its open on the append thread: the append retried THERE lands (${JSON.stringify(staleOk.disk)}) — no stale pair handed back`, staleOk);
    ok(staleRed.refused && staleRed.disk === 'compacted\n', `⑫ (p3) RED (the map entry handed back whatever the job's end): the retried append refused its store's own file for good (${JSON.stringify(staleRed.disk)})`, staleRed);
    ok(mainOk.mode === 'main' && mainOk.made && /EIO/.test(mainOk.told) && mainOk.disk === 'compacted\n' && !mainOk.refused, `⑫ (p4) a FIRST own-only append on the main-only append lane made the file and failed: its numbers reached the store's cell — the compaction on the other lane's thread landed (${JSON.stringify(mainOk.disk)}, the append lane ${mainOk.mode})`, mainOk);
    ok(mainRed.refused && mainRed.disk === '', `⑫ (p4) RED (writeHere's catch records no numbers): the compaction refused the file the failed main-thread append made (${JSON.stringify(mainRed.disk)})`, mainRed);
    // (q) 主开发 r7888 (B-574d U3b) — THE ANSWER LANE: A SYNCHRONOUS FLUSH NEVER WAITS ON A WRITE OF ANOTHER CLASS. A large store's whole
    // write HELD by its storage on the writer thread (PLACED: the stand-in holds big.json's job until <dir>/release); then the stash
    // (msg-stash.write: its doors answer «stored» at once) asks its synchronous flush — it lands on the answer lane's own thread while the
    // held write still stands (counts: nothing left, the stash's job begun and ended, big.json's not ended). RED: one lane for every whole
    // write (no answer lane) — the flush waits behind the held write and is left at its bound, its own job never begun.
    // 主开发 r11371 — THE SIZE IS NO BOUND: the same store's write past 1 MiB, the large store's write STILL HELD on the writer thread, lands
    // on the answer lane while it stands (counts: landed, its lane S, big.json's job not ended, nothing said); RED (this tip's form, the size
    // bound back — a store past 1 MiB leaves for W, said once): its flush stands behind the held write and is left at its bound
    const answerLane = async (SWx, tag, { huge: hugeOn = true, budgetMs = 600, hugeBudgetMs = 600 } = {}) => {   // r11371, r15353: a bound that must be met is wide (the flush returns at its landing), a red's the leg's own 600 ms
      const dir = scene(`q-${tag}`, { hold: 'whole', holdName: 'big.json' }), big = path.join(dir, 'big.json'), stash = path.join(dir, 'msg-stash.json'), said = [];
      const w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND });
      try {
        w.dirty(big, { name: 'big.write', produce: () => '{"big":1}', debounceMs: 0, urgent: true });
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the large store\'s write held on the writer thread');
        w.dirty(stash, { name: 'msg-stash.write', produce: () => '{"a-made-up-conversation":[]}', urgent: true });
        const r = w.flushSync([stash], { budgetMs, waitedBy: 'the suite' });   // a BOUND (the red's road returns at it), never a measure
        const e0 = evs(dir), laneOfStash = () => (w.stats().find((x) => x.file === stash) || {}).lane || null;
        const out = { left: r.left.map((x) => x.name), written: r.written, stashBegun: e0.some((e) => e.ev === 'begin' && e.name === 'msg-stash.json'), stashEnded: e0.some((e) => e.ev === 'end' && e.name === 'msg-stash.json'),
          bigEnded: e0.some((e) => e.ev === 'end' && e.name === 'big.json'), disk: fs.existsSync(stash) ? fs.readFileSync(stash, 'utf8') : null, lane: laneOfStash() };
        const huge = 'x'.repeat(1024 * 1024 + 64);   // r11371: the same store's write past 1 MiB, big.json's write STILL HELD
        if (hugeOn) {
          w.dirty(stash, { name: 'msg-stash.write', produce: () => huge, urgent: true });
          const r2 = w.flushSync([stash], { budgetMs: hugeBudgetMs, waitedBy: 'the suite' });   // a BOUND (a red's road returns at it), never a measure
          const e1 = evs(dir);
          Object.assign(out, { hugeLanded: r2.written.includes('msg-stash.write'), hugeLeft: r2.left.map((x) => x.name), hugeLane: laneOfStash(), bigEndedAtHuge: e1.some((e) => e.ev === 'end' && e.name === 'big.json'),
            hugeOnDisk: fs.existsSync(stash) && fs.statSync(stash).size === huge.length, boundSaid: said.filter((l) => /over the answer lane's/.test(l)).length });
        }
        fs.writeFileSync(path.join(dir, 'release'), '1');
        await until(() => !w.pending(big) && !w.pending(stash), 'both landed after the release');
        return out;
      } finally { try { w.stop(); } catch { } }
    };
    const ONE_CLASS = M12.load('src/store-writer.js', anchored(srcW, 'const laneOf = (p) => (p && p.onS ? LS : p && p.append ? LA : LW);', 'const laneOf = (p) => (p && p.append ? LA : LW);', 'one lane for every whole write: no answer lane'), 'one-class');
    // r11371's red: THIS TIP's answer lane (70628e80a), planted back — a store past 1 MiB leaves it for the writer thread, said once
    const LEAVES = M12.load('src/store-writer.js', anchored(srcW, '  /** r7888: a store whose door answers at once joins the answer lane — r11371: whatever its size, and it never leaves it */\n  function answering(s) {\n    if (!s || s.onS) return;\n    s.onS = true;\n  }\n  /** r7888: the job takes its store\'s lane, marked where its bytes are made (r11371: no size takes a store off the answer lane) */\n  function laneMark(s, p) { if (s.onS && p && !p.append && !p.rewrite) p.onS = true; if (p) p.asks = asksOf(s); return p; }', '  const SMALL_LANE_MAX = 1024 * 1024;\n  function answering(s) { if (!s || s.onS || s.offS) return; if ((s.bytes || 0) > SMALL_LANE_MAX) { leaveS(s, s.bytes); return; } s.onS = true; }\n  function leaveS(s, size) { s.onS = false; if (s.offS) return; s.offS = true; say(`[store-write] ${s.name} is ${mbOf(size)}, over the answer lane\'s ${mbOf(SMALL_LANE_MAX)} — written on the writer thread from now on (a synchronous flush of it may wait behind a large write there)`); }\n  function laneMark(s, p) { if (s.onS && p && !p.append && !p.rewrite && p.size > SMALL_LANE_MAX) leaveS(s, p.size); if (s.onS && p && !p.append && !p.rewrite) p.onS = true; if (p) p.asks = asksOf(s); return p; }', 'the answer lane with its size bound (this tip)'), 'leaves');
    const [a1q, a0q, alq] = await Promise.all([answerLane(SW, 'answer', { budgetMs: 60000, hugeBudgetMs: 60000 }), answerLane(ONE_CLASS, 'one-class', { huge: false }), answerLane(LEAVES, 'leaves', { budgetMs: 60000 })]);
    ok(a1q.left.length === 0 && a1q.written.includes('msg-stash.write') && a1q.stashEnded && !a1q.bigEnded && a1q.disk === '{"a-made-up-conversation":[]}' && a1q.lane === 'S',
      `⑫ (q) r7888 THE ANSWER LANE: a large store's write HELD on the writer thread; the stash's synchronous flush landed on the answer lane while it still stood (left ${a1q.left.length}, the stash's job ended, big.json's not; lane ${a1q.lane})`, a1q);
    ok(a0q.left.includes('msg-stash.write') && !a0q.stashBegun && !a0q.bigEnded, `⑫ (q) RED (one lane for every whole write): the stash's flush waited behind the held write and was left at its bound, its own job never begun (${JSON.stringify(a0q.left)})`, a0q);
    ok(a1q.hugeLanded && a1q.hugeLane === 'S' && !a1q.bigEndedAtHuge && a1q.hugeOnDisk && a1q.boundSaid === 0, `⑫ (q) r11371 THE SIZE IS NO BOUND: the stash's write past 1 MiB landed on the answer lane while the large store's write still stood HELD on the writer thread (lane ${a1q.hugeLane}, big.json's job not ended, ${a1q.boundSaid} line said)`, a1q);
    ok(alq.hugeLeft.includes('msg-stash.write') && !alq.hugeLanded && alq.hugeLane === 'W' && alq.boundSaid === 1, `⑫ (q) r11371 RED (this tip's size bound planted back): the write past 1 MiB left the answer lane for the writer thread, said once, and its flush stood behind the held write — left at its bound (lane ${alq.hugeLane}, left ${JSON.stringify(alq.hugeLeft)})`, alq);
    // (q7) the round's should — THE ANSWER LANE's NAMES ARE STORES: every code name in ANSWERING is a store's own dirty() name in src (a
    // misspelt one would leave its store on W silently). RED: a planted misspelt name is caught.
    {
      const names = [...((/const ANSWERING = new Set\(\[([\s\S]*?)\]\);/.exec(srcW) || [, ''])[1]).matchAll(/'([^']+)'/g)].map((m) => m[1]);
      const texts = ['src', 'src/server'].flatMap((d) => fs.readdirSync(path.join(REPO, d)).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(REPO, d, f), 'utf8'))).join('\n');
      const unnamed = (list) => list.filter((n) => !texts.includes(`name: '${n}'`));
      ok(names.length >= 29 && unnamed(names).length === 0, `⑫ (q7) every one of the ${names.length} names of the answer lane is a store's own name in src (${JSON.stringify(unnamed(names))})`);
      ok(unnamed([...names, 'accounts.wirte']).join() === 'accounts.wirte', '⑫ (q7) RED: a planted misspelt name is caught');
    }
    // (r13296 (2)) THE EXIT's LINE NAMES EVERYTHING IT LEAVES: a made-again job already MADE and PARKED on a lane (the whole lane busy with
    // another store's held write) is left by both passes — and named «left for the next start». RED: the list of the dirty stores only
    // (the base's): a made job is no longer dirty — left, and not named. The keeper's summary says the same apart from «still owed»
    {
      const parkedAgain = async (SWx, tag) => {
        const dir = scene(`r13296-parked-${tag}`, { hold: 'whole', holdName: 'a.json', holdTurns: 40, turnsFrom: 'parked' }), a = path.join(dir, 'a.json'), b = path.join(dir, 'tool-b.sh');
        const said = [], w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND });
        try {
          w.dirty(a, { name: 'a.write', produce: () => '{"a":1}', debounceMs: 0 });
          await until(() => fs.existsSync(path.join(dir, 'held')), 'a.json held');
          w.dirty(b, { name: 'agent-tools.write', produce: () => 'TOOL', rederived: true, debounceMs: 0 });   // made while W is busy: PARKED on W
          await until(() => { const r = w.stats().find((x) => x.file === b); return !!(r && r.inflight && !r.dirty); }, 'the tool made and parked');
          fs.writeFileSync(path.join(dir, 'parked'), '1');   // only now may a.json's hold run out, inside the exit: by its turns alone it had ended on a busy machine before the tool was made, which then went straight to the disk, never parked
          w.beginExit(); w.exitFlush({ only: 'rank0' }); w.exitFlush({ debtMs: 0 });
          const line = said.find((l) => /^\[store-write\] exit/.test(l)) || '';
          return { line, onDisk: fs.existsSync(b) };
        } finally { try { w.stop(); } catch { } }
      };
      const p1 = await parkedAgain(SW, 'ok');
      ok(/left for the next start, which makes them again: agent-tools\.write/.test(p1.line) && p1.onDisk === false,
        `⑫ (r13296 (2)) a made-again job MADE and PARKED on a lane is left by the exit and NAMED «left for the next start» (${p1.line})`, p1);
      const OLDLIST = M12.load('src/store-writer.js', anchored(srcW, '    const madeAgain = madeAgainLeft();', '    const madeAgain = [...stores.values()].filter((s) => s.rederived && s.dirty).map((s) => s.name);', 'r13296 the dirty list'), 'r13296-dirty-list');
      const p0 = await parkedAgain(OLDLIST, 'red');
      ok(!/agent-tools\.write/.test(p0.line) && p0.onDisk === false, `⑫ (r13296 (2)) RED (the dirty stores only): the parked made-again job is left and NOT named (${p0.line})`, p0);
      const SP = require(path.join(REPO, 'src/store-pace.js'));
      const k1 = SP.exitSummary({ written: [], owed: ['a.write'], madeAgain: ['agent-tools.write', 'agent-tools.write'] });
      ok(k1 === "the writer's stores: none written yet; still owed a.write; left for the next start, which makes them again: agent-tools.write ×2; the main thread's own stores: not counted here"
        && SP.exitSummary({ written: ['x'], owed: [] }) === "the writer's stores: written x; none owed; the main thread's own stores: not counted here",
        `⑫ (r13296 (2)) the keeper's summary says the made-again stores APART from «still owed», with their count — and nothing when there are none (${k1})`);
    }
    })());
    runs.push((async () => {   // group C — the hung-write family: (q2), (q8), (q3), (q4), (q5), (q6)
    // (q2) 主开发 r8104 (U3b's find) — A HUNG WRITE OF ANOTHER STORE NEVER HOLDS AN ANSWERING DOOR, on a PLACED CLOCK (the writer's own `now`,
    // set by the leg: r8169's should — the sideline's moment a fact, never a race). A store of the answer lane whose write is HELD by its
    // storage (PLACED: the stand-in holds hung.json's job — until <dir>/release, at most holdTurns); the clock set 1.5 s past that job's
    // start, then frozen; the stash's synchronous flush meets it, SIDELINES that thread and lands on a fresh one while the held write still
    // stands (counts: nothing left, the stash's job ended, hung.json's not; said once by the hung store's name). THE FENCE (r8169's should):
    // hung.json changed again while sidelined is never written a second time beside it — one job of that file at a time; released, the held
    // write answers and its NEWER state follows (the file's last bytes the newer). RED no sideline: the flush ends only after the hung write
    // ended. RED no sidelined fence (holder blind to a sidelined job): a second job of hung.json begins while the first still hangs.
    const sideScene = async (SWx, tag, holdTurns = 2000, settleMs = 8000, big = false) => {   // big: r11404 E2 — the held answering store a MEGABYTE (it stays on the answer lane since r11371)   // the hold ends at <dir>/release (or, for the red that waits it out, by itself after holdTurns); settleMs: the soft wait after the release (a red's verdict needs none of it)
      const dir = scene(`q2-${tag}`, { hold: 'whole', holdName: 'hung.json', holdTurns, turnsFrom: 'asked' }), hung = path.join(dir, 'hung.json'), stash = path.join(dir, 'msg-stash.json'), said = [];
      let T = 0; const clock = () => T;
      const w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND, now: clock });
      try {
        let v = 1; const PAD = big ? 'x'.repeat(1024 * 1024) : null; const produce = () => (PAD ? `{"hung":${v},"pad":"${PAD}"}` : `{"hung":${v}}`);
        w.dirty(hung, { name: 'hung.write', produce, debounceMs: 0, urgent: true, answers: true });
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the answering store\'s write held by its storage');
        T = 1500;   // PLACED: 1.5 s past the held job's start, frozen
        w.dirty(stash, { name: 'msg-stash.write', produce: () => '{"a-made-up-conversation":[]}', urgent: true });
        fs.writeFileSync(path.join(dir, 'asked'), '1');   // the hold's turns are counted from here: the flush always meets a write that is held
        const r = w.flushSync([stash], { budgetMs: 60000, waitedBy: 'the suite' });   // the frozen clock: no bound reached — the flush ends when its write ends
        const e0 = evs(dir);
        const out = { left: r.left.map((x) => x.name), stashEnded: e0.some((e) => e.ev === 'end' && e.name === 'msg-stash.json'), hungEnded: e0.some((e) => e.ev === 'end' && e.name === 'hung.json'),
          said: said.filter((l) => /hung\.write's write has been in flight/.test(l)).length };
        v = 2; w.dirty(hung, { name: 'hung.write', produce, debounceMs: 0, urgent: true, answers: true });   // changed again while sidelined
        await timerTurns(4);
        out.hungBegunWhileHeld = evs(dir).filter((e) => e.ev === 'begin' && e.name === 'hung.json').length;
        fs.writeFileSync(path.join(dir, 'release'), '1');
        // SOFT (gate 10 at c7e625b40: the no-fence RED's two jobs of one file never both answered and its throw ended the suite): the green judges it
        out.settled = await until(() => !w.pending(hung) && !w.pending(stash), 'both answered after the release', settleMs).then(() => true, () => false);
        out.hungDisk = fs.existsSync(hung) ? fs.readFileSync(hung, 'utf8') : null;
        out.order = evs(dir).filter((e) => e.name === 'hung.json' && e.ev !== 'answered').map((e) => e.ev).join(' ');   // r10063: the stand-in's reply note is no job event
        return out;
      } finally { try { w.stop(); } catch { } }
    };
    const NO_SIDELINE = M12.load('src/store-writer.js', anchored(srcW, '      sidelineFor(l, s, deadline, waitedBy);   // r8104: never behind ANOTHER store\'s hung write on the answer lane\n', '', 'a door behind another store\'s hung write'), 'no-sideline');
    const NO_SIDE_FENCE = M12.load('src/store-writer.js', anchored(srcW, 'const holder = (file) => LANES.find((l) => (l.inflight && l.inflight.name === file) || l.parked.some((j) => j.s.file === file) || (l.sidelined || []).some((x) => x.inflight && x.inflight.name === file)) || null;', 'const holder = (file) => LANES.find((l) => (l.inflight && l.inflight.name === file) || l.parked.some((j) => j.s.file === file)) || null;', 'a sidelined job unfenced'), 'no-side-fence');
    const [s1q, s0q, sfq, sbq] = await Promise.all([sideScene(SW, 'side'), sideScene(NO_SIDELINE, 'no-side', 100), sideScene(NO_SIDE_FENCE, 'no-fence', 2000, 300), sideScene(SW, 'side-big', 2000, 8000, true)]);   // the no-fence red's two jobs of one file never both answer: its soft wait is short (the row's time: lgsl7 read 19.8 s alone, mostly this wait)
    ok(s1q.settled && s1q.left.length === 0 && s1q.stashEnded && !s1q.hungEnded && s1q.said === 1 && s1q.hungBegunWhileHeld === 1 && s1q.hungDisk === '{"hung":2}' && s1q.order === 'begin end begin end',
      `⑫ (q2) r8104 A HUNG WRITE OF ANOTHER STORE (a placed clock): the stash's flush landed on a fresh thread while hung.json's write still stood (said ${s1q.said}); hung.json changed again stayed fenced (${s1q.hungBegunWhileHeld} job while it hung), then its newer state followed (${s1q.order}: ${s1q.hungDisk})`, s1q);
    ok(s0q.stashEnded && s0q.hungEnded && s0q.said === 0, `⑫ (q2) RED (no sideline): the stash's flush ended only after the hung write had ended (${JSON.stringify(s0q)})`, s0q);
    ok(sfq.hungBegunWhileHeld === 2, `⑫ (q2) RED (no sidelined fence): a second job of hung.json began while the first still hung (${sfq.hungBegunWhileHeld} begun)`, sfq);
    let bigHung = null; try { bigHung = JSON.parse(sbq.hungDisk || 'null'); } catch { }
    ok(sbq.settled && sbq.left.length === 0 && sbq.stashEnded && !sbq.hungEnded && sbq.said === 1 && sbq.hungBegunWhileHeld === 1 && !!bigHung && bigHung.hung === 2 && (sbq.hungDisk || '').length > 1024 * 1024 && sbq.order === 'begin end begin end',
      `⑫ (q2) r11404 E2 THE DOOR BEHIND A MEGABYTE WRITE (a placed clock): another answering store's write of ${((sbq.hungDisk || '').length / 1048576).toFixed(1)} MB held on the answer lane — the stash's flush, its clock placed past the sideline's second, landed on a fresh thread while the megabyte write still stood held (said ${sbq.said}); released, the megabyte write landed after it by itself (its newer state, ${sbq.order})`, { ...sbq, hungDisk: (sbq.hungDisk || '').slice(0, 40) });
    // (q9) B-574d SET TWO — WHAT IS ONLY HANDED WAITS BEHIND A HUNG WRITE NO LONGER: no door flushes, the writer's own clock (watchHung) meets the
    // held job past the sideline's second (the placed clock, as (q2)) and moves it aside for the act behind it. A store merely PACED behind it
    // moves nothing. RED (no such clock): the handed write is not begun for as long as the other hangs. `owed`: a THIRD answering store, asked again, stands in
    // its failure backoff (its fifth failure: sixteen seconds) when the write hangs — the look armed for it moves forward for the act that is due
    // now. RED (a look once armed stays): the handed write waits for that store's turn. And a flush that NAMES the hung store, its write on the
    // sidelined thread and nothing newer owed, names it NOT on disk. RED: an empty «left», read as written
    const handedScene = async (SWx, tag, { urgent = true, turns = 40, owed = false } = {}) => {
      const dir = scene(`q9-${tag}`, { hold: 'whole', holdName: 'hung.json', holdTurns: 2000 }), hung = path.join(dir, 'hung.json'), stash = path.join(dir, 'msg-stash.json'), said = [];
      let T = 0; const w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND, now: () => T });
      try {
        let fails = 0;
        // five failures AT ONCE, each by a flush (it tries a store inside its backoff). Never by the writer's own retries: a timer it has armed does not come forward with a placed clock, so they took the real 1 + 2 + 4 + 8 s
        if (owed) for (let k = 1; k <= 5; k++) { T += 60000; w.dirty(path.join(dir, 'owed.json'), { name: 'owed.write', produce: () => { fails++; throw new Error('a placed failure'); }, debounceMs: 0, urgent: true, answers: true }); w.flushSync([path.join(dir, 'owed.json')], { waitedBy: 'the suite' }); }
        if (owed) w.dirty(path.join(dir, 'owed.json'), { name: 'owed.write', debounceMs: 0, urgent: true, answers: true });   // asked again INSIDE its backoff: an act, due in sixteen seconds (a failed write's own retry is no act: no look is armed for it)
        const T1 = T;
        w.dirty(hung, { name: 'hung.write', produce: () => '{"hung":1}', debounceMs: 0, urgent: true, answers: true });
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the answering store\'s write held by its storage');
        T = T1 + 1500;   // PLACED: 1.5 s past the held job's start, frozen
        w.dirty(stash, { name: 'msg-stash.write', produce: () => '{"handed":1}', debounceMs: 0, urgent, answers: true });
        const ended = (n) => evs(dir).some((e) => e.ev === 'end' && e.name === n);
        if (turns) await timerTurns(turns); else await until(() => ended('msg-stash.json'), 'the handed write on a fresh thread');
        const out = { stashEnded: ended('msg-stash.json'), stashBegun: evs(dir).some((e) => e.ev === 'begin' && e.name === 'msg-stash.json'), hungEnded: ended('hung.json'), said: said.filter((l) => /hung\.write's write has been in flight/.test(l)).length, fails };
        out.named = (w.flushSync([hung], { budgetMs: 0, waitedBy: 'the suite' }).left || []).map((x) => `${x.name}: ${x.why}`); out.hungStill = !evs(dir).some((e) => e.ev === 'end' && e.name === 'hung.json');
        fs.writeFileSync(path.join(dir, 'release'), '1');
        out.settled = await until(() => !w.pending(hung) && !w.pending(stash), 'both answered after the release', 8000).then(() => true, () => false);
        out.disk = [hung, stash].every((f) => fs.existsSync(f));
        return out;
      } finally { try { w.stop(); } catch { } }
    };
    const NO_WATCH = M12.load('src/store-writer.js', anchored(srcW, '    watchHung(LS);', '    void 0;', 'the writer\'s own clock moves nothing aside'), 'no-watch');
    const STAYS = M12.load('src/store-writer.js', anchored(srcW, '    if (hungTimer && hungAt <= old) return;', '    if (hungTimer) return;', 'a look once armed stays'), 'look-stays');
    const UNNAMED = M12.load('src/store-writer.js', anchored(srcW, '    if (names && !exiting) for (const f of names) { const side = sideOf(f),', '    if (false) for (const f of names) { const side = sideOf(f),', 'a sidelined store named by nobody'), 'unnamed');
    const [c1q, c0q, cpq, cwq, csq, cnq] = await Promise.all([handedScene(SW, 'handed', { turns: 0 }), handedScene(NO_WATCH, 'handed-red'), handedScene(SW, 'handed-paced', { urgent: false }), handedScene(SW, 'handed-owed', { turns: 0, owed: true }), handedScene(STAYS, 'handed-owed-red', { owed: true }), handedScene(UNNAMED, 'handed-unnamed', { turns: 0 })]);
    ok(c1q.stashEnded && !c1q.hungEnded && c1q.said === 1 && c1q.settled && c1q.disk, `⑫ (q9) WHAT IS ONLY HANDED (a placed clock, no flush asked): its write landed on a fresh thread while hung.json's still stood (said ${c1q.said}); released, both on disk`, c1q);
    ok(!c0q.stashBegun && !c0q.hungEnded && c0q.said === 0 && c0q.settled, `⑫ (q9) RED (no such clock): the handed write was not begun while the other hung, and landed only after it`, c0q);
    ok(!cpq.stashBegun && cpq.said === 0 && cpq.settled, `⑫ (q9) a PACED write behind it moves nothing aside (said ${cpq.said})`, cpq);
    ok(cwq.fails === 5 && cwq.stashEnded && !cwq.hungEnded && cwq.said === 1 && cwq.settled, `⑫ (q9) a THIRD store in its failure backoff (${cwq.fails} failures) when the write hung: the look moved forward for the act due now, its write landed while hung.json's still stood`, cwq);
    ok(csq.fails === 5 && !csq.stashBegun && !csq.hungEnded && csq.said === 0, `⑫ (q9) RED (a look once armed stays): the handed write was not begun — it waits for the third store's turn`, csq);
    ok(c1q.hungStill && c1q.named.length === 1 && /^hung\.write: its write is still held by the storage .*sidelined thread/.test(c1q.named[0]), `⑫ (q9) a flush that NAMES the store on the sidelined thread, nothing newer owed: left, by name (${c1q.named.join()})`, c1q);
    ok(cnq.hungStill && cnq.named.length === 0, `⑫ (q9) RED (named by nobody): an empty «left» while its write still hangs — read as written`, cnq);
    // (q8) 主开发 r11404 E1 — THE EXIT WRITES A STORE's NEWEST STATE EVEN WHERE AN OLDER JOB OF IT STANDS ON A SIDELINED THREAD. An answering
    // store's write HELD (the stand-in: until trigger.json is on disk — a store the exit itself writes, so the hold ends INSIDE the exit, by a
    // fact); a door's flush sidelines it (a placed clock); the store changed again; then the exit: the file holds the NEWEST bytes, nothing of it
    // left. RED (this tip's last pass: its «failed» set built from every left entry): the older bytes, its sidelined line left. A store of
    // the first rank (B-574d SET TWO, 主开发 r15284): its newest bytes on disk when the rank-0 PASS returns, before the shutdown's other stores. RED
    // (that pass leaves it to the last one): the older bytes there — a kill between the two passes loses what was said last
    const sidelinedExit = async (SWx, tag, { rank0 = false } = {}) => {
      const dir = scene(`q8-${tag}`, { hold: 'whole', holdName: 'hung.json', releaseOn: 'trigger.json' }), hung = path.join(dir, 'hung.json'), stash = path.join(dir, 'msg-stash.json'), trigger = path.join(dir, 'trigger.json'), said = [];
      let T = 0; const clock = () => T;
      const w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND, now: clock });
      try {
        let v = 1; const produce = () => `{"hung":${v}}`, opts = () => ({ name: 'hung.write', produce, debounceMs: 0, urgent: true, answers: true, ...(rank0 ? { rank: 0 } : {}) });
        w.dirty(hung, opts());
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the answering store\'s write held by its storage');
        T = 1500;   // PLACED: 1.5 s past the held job's start, frozen
        w.dirty(stash, { name: 'msg-stash.write', produce: () => '{"a-made-up-conversation":[]}', urgent: true });
        w.flushSync([stash], { budgetMs: 60000, waitedBy: 'the suite' });   // sidelines hung.json's job (said once)
        v = 2; w.dirty(hung, opts());   // changed again while its older job stands sidelined
        w.dirty(trigger, { name: 'trigger.write', produce: () => '{"t":1}', debounceMs: 0, ...(rank0 ? { rank: 0 } : {}) });   // the exit writes it: its landing ends the hold
        const formed = said.filter((l) => /hung\.write's write has been in flight/.test(l)).length === 1 && !evs(dir).some((e) => e.ev === 'end' && e.name === 'hung.json');
        w.beginExit();
        let first = null; if (rank0) { w.exitFlush({ only: 'rank0' }); first = fs.existsSync(hung) ? fs.readFileSync(hung, 'utf8') : null; }   // what a kill between the exit's two passes leaves
        const r = w.exitFlush() || {};
        return { formed, first, disk: fs.existsSync(hung) ? fs.readFileSync(hung, 'utf8') : null, left: (r.left || []).filter((x) => x.file === hung).map((x) => x.why) };
      } finally { try { w.stop(); } catch { } }
    };
    const OLD_EXIT = M12.load('src/store-writer.js', anchored(srcW, '      const failedNow = new Set(left.filter((x) => !(x.sidelined && !sideOf(x.file))).map((x) => x.file));', '      const failedNow = new Set(left.map((x) => x.file));', 'the exit\'s last pass with every left entry a failure (this tip)'), 'old-exit');
    const LATE_FIRST = M12.load('src/store-writer.js', anchored(srcW, '    if (exiting && !exited && !names) {', '    if (false) {', 'the first pass leaves a freed store to the last one'), 'late-first');
    const [x1q, x0q, xrq, xlq] = await Promise.all([sidelinedExit(SW, 'exit'), sidelinedExit(OLD_EXIT, 'old-exit'), sidelinedExit(SW, 'exit-rank0', { rank0: true }), sidelinedExit(LATE_FIRST, 'exit-rank0-red', { rank0: true })]);
    ok(x1q.formed && x1q.disk === '{"hung":2}' && x1q.left.length === 0, `⑫ (q8) r11404 E1 THE EXIT AND A SIDELINED STORE: an answering store changed again while its older job stood sidelined — the exit wrote its NEWEST bytes once that job settled (${x1q.disk}; left ${x1q.left.length})`, x1q);
    ok(x0q.formed && x0q.disk === '{"hung":1}' && x0q.left.some((y) => /sidelined thread/.test(y)), `⑫ (q8) RED (this tip's last pass): the exit left it — the OLDER bytes on disk (${x0q.disk}), its sidelined line left`, x0q);
    ok(xrq.formed && xrq.first === '{"hung":2}' && xrq.disk === '{"hung":2}' && xrq.left.length === 0, `⑫ (q8) a store of the FIRST RANK: its newest bytes on disk when the rank-0 pass returns (${xrq.first}), before the shutdown's other stores`, xrq);
    ok(xlq.formed && xlq.first === '{"hung":1}' && xlq.disk === '{"hung":2}', `⑫ (q8) RED (the first pass leaves it to the last one): the OLDER bytes on disk between the two passes (${xlq.first}) — a kill there loses what was said last`, xlq);
    // (q3) 主开发 r8158 — THE WRITER's OWN OUTCOME FOR A WRITE HELD PAST ITS BOUND (its callers act on these fields). A store's write, posted
    // by its own synchronous flush, is HELD by its storage (PLACED: the stand-in holds held.json's job until <dir>/release); the flush's bound
    // of 1 s runs on a PLACED CLOCK (the writer's own `now`, 100 ms a read — never a real write raced against a real bound). The answer
    // names NOTHING written for it, names it LEFT «its write was still held by the storage at the bound», the lane still HELD (laneHeld) and
    // the store still owed (pending); released, the write lands and the lane is free. RED: a copy that reports the held write as written.
    const heldScene = async (SWx, tag) => {
      const dir = scene(`q3-${tag}`, { hold: 'whole', holdName: 'held.json' }), held = path.join(dir, 'held.json');
      let t = 0; const clock = () => (t += 100);
      const w = SWx.create({ log: quiet, workerPath: STAND, now: clock });
      try {
        w.dirty(held, { name: 'held.write', produce: () => '{"held":1}', debounceMs: 60000 });   // paced: no timer posts it before the flush
        const r = w.flushSync([held], { budgetMs: 1000, waitedBy: 'the suite' });
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the stand-in holding the write (the plant\'s witness)');
        const out = { written: r.written, left: r.left.map((x) => `${x.name}: ${x.why}`), laneHeld: w.laneHeld(held), pending: w.pending(held), ended: evs(dir).some((e) => e.ev === 'end' && e.name === 'held.json') };
        fs.writeFileSync(path.join(dir, 'release'), '1');
        // the held write's END (its store stays owed: the flush marked its newer state dirty again, written at its own pace — so not «pending»)
        await until(() => evs(dir).some((e) => e.ev === 'end' && e.name === 'held.json') && !w.laneHeld(held), 'the held write landed after the release');
        Object.assign(out, { disk: fs.readFileSync(held, 'utf8'), laneHeldAfter: w.laneHeld(held) });
        return out;
      } finally { try { w.stop(); } catch { } }
    };
    const HELD_AS_WRITTEN = M12.load('src/store-writer.js', anchored(srcW, `      else { held.add(l); l.heldBy = l.inflight; s.dirty = true; s.dirtySince = since;   // F1 (row B-9a24 R9's follow, r4551): laneHeld() reads it
        left.push({ name: s.name, file: s.file, why: \`its write was still held by the storage at the bound (\${((now() - (l.inflight ? l.inflight.startedAt : t0)) / 1000).toFixed(1)} s)\` }); }`, '      else { written.push(s.name); }', 'a held write reported as written'), 'held-as-written');
    const [h1q, h0q] = await Promise.all([heldScene(SW, 'held'), heldScene(HELD_AS_WRITTEN, 'held-red')]);
    ok(!h1q.written.includes('held.write') && h1q.left.length === 1 && /^held\.write: its write was still held by the storage at the bound \(\d+\.\d s\)$/.test(h1q.left[0]) && h1q.laneHeld === true && h1q.pending === true && !h1q.ended && h1q.disk === '{"held":1}' && h1q.laneHeldAfter === false,
      `⑫ (q3) r8158 A WRITE HELD PAST ITS BOUND (a placed clock): written names nothing of it, left «${h1q.left[0]}», the lane held (${h1q.laneHeld}), the store owed (${h1q.pending}); released, it landed and the lane is free`, h1q);
    ok(h0q.written.includes('held.write') && h0q.left.length === 0, `⑫ (q3) RED (a held write reported as written): written ${JSON.stringify(h0q.written)}, left ${h0q.left.length}`, h0q);
    // a store of the answer lane whose write is HELD (placed) and SIDELINED by the stash's flush, on the placed clock (as (q2))
    const sidelineOne = async (w, dir, setT, hungOf) => {
      const hung = path.join(dir, 'hung.json'), stash = path.join(dir, 'msg-stash.json');
      w.dirty(hung, { name: 'hung.write', produce: () => '{"hung":1}', debounceMs: 0, urgent: true, answers: true });
      await until(() => fs.existsSync(path.join(dir, 'held')), 'the answering store\'s write held by its storage');
      setT(1500);
      w.dirty(stash, { name: 'msg-stash.write', produce: () => '{"a-made-up-conversation":[]}', urgent: true });
      w.flushSync([stash], { budgetMs: 60000, waitedBy: 'the suite' });
      return { hung, sidelined: !evs(dir).some((e) => e.ev === 'end' && e.name === 'hung.json') };
    };
    // (q4) 主开发 r8169 (1), THE MUST — THE EXIT WAITS FOR A SIDELINED WRITE, LAST (r8176 (1): after the parked and dirty stores — a healthy
    // store owed at the exit is written before the held one is waited for; RED the r8169 order, settled first). hung.json's write sidelined and still held (PLACED: the stand-in
    // holds it until <dir>/release, which a helper THREAD writes once the exit has begun — on <dir>/verdict-read, the MARK this scene writes
    // right after its read of the disk; BACKSTOPS only, each scene the one its own order needs (`stops`, 主开发 r15718): 300 ms after well.json's END
    // event for the product as it stands (its exit waits for the held job then); 300 ms after the exit's start for the copy that settles the held
    // job FIRST (well.json never ends before it); none for the blind copy, which waits for nothing: the mark lets go. Every other one stands at
    // 20 s, a scene that did not form — on 2026-12-22, at load 35, well.json had not ended 300 ms after the start, and the start's backstop, then
    // every scene's, let the blind copy's held write go before its exit was read — since the exit's flush blocks this loop; gate 10 at c7e625b40 read the release's old form, a hold of 200 turns that let go by
    // itself, ended before the sideline on a loaded machine 1: never a clock of the machine's load again; 主开发 r11502: the form after it let go
    // AT well.json's END, inside the exit, so a blind exit that returned at once raced the held write to the scene's read — a red decided by the
    // machine's load, read at load 11 by lane bl-windows); the exit begins and its flush runs: it settles the sidelined job through that job's
    // own cells (an exit that waits for the held job never lets the scene write the mark: its hold goes by a backstop), and the bytes are ON
    // DISK when exitFlush returns. RED (267f627f1, the tip the round read): the exit walks only the lanes' in-flight place — hung.json is not on
    // disk when it returns, read BEFORE the hold may go (the mark comes after the read), so it fails for the copy's blindness alone. ITS CONTROL:
    // the same scene, the same release, over the product as it stands — the green below — has the bytes on disk.
    const exitScene = async (SWx, tag, stops = {}) => {
      const dir = scene(`q4-${tag}`, { hold: 'whole', holdName: 'hung.json', holdTurns: 12000 });
      let T = 0; const w = SWx.create({ log: quiet, workerPath: STAND, now: () => T });
      const well = path.join(dir, 'well.json'), go = new Int32Array(new SharedArrayBuffer(8));
      // the release's helper thread, started (online) BEFORE the exit: it waits for the exit's signal, then writes <dir>/release — on the MARK
      // (<dir>/verdict-read, written by this scene after its read of the disk), else by a backstop: `afterWell` ms after well.json's END event (the
      // order is judged by the end events), or `afterStart` ms after the signal while well.json has not ended; the release file names which — no
      // spawn and no timer of this loop inside the exit's blocking flush
      const helper = new Worker(`const { workerData: d } = require('worker_threads'); const fs = require('fs'); const g = new Int32Array(d.go);
        const wellEnded = () => { try { return fs.readFileSync(d.events, 'utf8').split('\\n').some((l) => l.includes('"ev":"end"') && l.includes('"name":"well.json"')); } catch { return false; } };
        Atomics.wait(g, 0, 0); const t0 = Date.now(); let tw = 0, by = '';
        while (!by) { if (fs.existsSync(d.mark)) by = 'the mark'; else { const t = Date.now(); if (!tw && wellEnded()) tw = t; if (tw && t - tw >= d.afterWell) by = 'the backstop after well.json'; else if (!tw && t - t0 >= d.afterStart) by = 'the backstop after the start'; else Atomics.wait(g, 1, 0, 5); } }
        fs.writeFileSync(d.release, by);`,
        { eval: true, workerData: { go: go.buffer, events: path.join(dir, 'events.ndjson'), release: path.join(dir, 'release'), mark: path.join(dir, 'verdict-read'), afterWell: 20000, afterStart: 20000, ...stops } });
      try {
        await new Promise((r, j) => { helper.once('online', r); helper.once('error', j); });
        const o = await sidelineOne(w, dir, (t) => { T = t; });
        w.dirty(well, { name: 'well.write', produce: () => '{"well":1}', debounceMs: 60000 });   // a healthy store owed at the exit
        Atomics.store(go, 0, 1); Atomics.notify(go, 0);   // the exit begins: the helper's clock starts
        w.beginExit(); w.exitFlush();
        const order = evs(dir).filter((e) => e.ev === 'end' && (e.name === 'hung.json' || e.name === 'well.json')).map((e) => e.name).join(' ');
        const read = { sidelined: o.sidelined, disk: fs.existsSync(o.hung) ? fs.readFileSync(o.hung, 'utf8') : null, wellDisk: fs.existsSync(well) ? fs.readFileSync(well, 'utf8') : null, order };
        fs.writeFileSync(path.join(dir, 'verdict-read'), '1');   // THE MARK: the disk is read — only now may the hold go (an exit that waited for it was let go by a backstop)
        const rel = path.join(dir, 'release'); for (let k = 0; k < 400 && !fs.existsSync(rel); k++) await sl(5);
        return { ...read, releasedBy: fs.existsSync(rel) ? fs.readFileSync(rel, 'utf8') : null };
      } finally { Atomics.store(go, 0, 1); Atomics.notify(go, 0); try { fs.writeFileSync(path.join(dir, 'release'), '1'); } catch { } try { await helper.terminate(); } catch { } try { w.stop(); } catch { } }
    };
    const EXIT_FIRST = M12.load('src/store-writer.js', anchored(srcW, '    // the jobs MADE and waiting for a lane (their bytes are this turn\'s or older): written next, in the order they were made\n', '    if (exiting) for (const l of LANES) for (const side of [...(l.sidelined || [])]) { if (side.inflight) settleSide(l, side, deadline, waitedBy); }\n    // the jobs MADE and waiting for a lane (their bytes are this turn\'s or older): written next, in the order they were made\n', 'the sidelined jobs settled FIRST at the exit (7e1b1a257)'), 'exit-first');
    const EXIT_BLIND = M12.load('src/store-writer.js', anchored(srcW, '    if (exiting) for (const l of LANES) for (const side of [...(l.sidelined || [])]) {', '    if (false) for (const l of LANES) for (const side of [...(l.sidelined || [])]) {', 'the exit blind to a sidelined write'), 'exit-blind');
    // (q5) r8169 (2) — AN UNLINK IS NEVER UNDONE BY A RENAME THAT LANDS AFTER IT: hung.json's store FORGOTTEN by its owner while its write hangs
    // on a sidelined thread; released, the write lands — and the file goes again (on that thread, fenced till then). RED (267f627f1): the
    // landed write leaves the file its owner removed.
    const forgotScene = async (SWx, tag, unlinkMs = 3000) => {   // unlinkMs: the soft wait for the unlink's end (the red never unlinks: short)
      const dir = scene(`q5-${tag}`, { hold: 'whole', holdName: 'hung.json', holdTurns: 2000 });
      let T = 0; const w = SWx.create({ log: quiet, workerPath: STAND, now: () => T });
      try {
        const o = await sidelineOne(w, dir, (t) => { T = t; });
        w.forget(o.hung);   // the owner removes the store (its file was never there yet)
        fs.writeFileSync(path.join(dir, 'release'), '1');
        await until(() => !w.pending(o.hung) && evs(dir).some((e) => e.ev === 'end' && e.name === 'hung.json'), 'the sidelined write answered');
        // the unlink follows the write's answer ON THAT THREAD (a job of its own): its end is the fact judged — waited for, SOFT (the red
        // never unlinks); gate 11 at 71298bca2 read the file right after the write's end, before the unlink's (the UTC zone)
        await until(() => evs(dir).some((e) => e.ev === 'end' && e.kind === 'unlink'), 'the forgotten file\'s unlink', unlinkMs).catch(() => { });
        return { sidelined: o.sidelined, there: fs.existsSync(o.hung), unlinked: evs(dir).some((e) => e.ev === 'end' && e.kind === 'unlink') };
      } finally { try { w.stop(); } catch { } }
    };
    const FORGOT_BACK = M12.load('src/store-writer.js', anchored(srcW, '    if (s && s.forgotten && !m.err && !f.append) {\n      const id = ++seq;', '    if (false) {\n      const id = ++seq;', 'a forgotten store\'s file put back'), 'forgot-back');
    // (q6) r8169 (3) — A JOB THAT ALREADY ENDED IS SETTLED, NEVER SIDELINED: hung.json's write released and ENDED on its thread while the loop
    // was busy (the leg waits for its bytes synchronously, no loop turn: its answer still queued); the placed clock past 1 s; the stash's
    // flush reads the lane's cells first and settles it — nothing sidelined, nothing said. RED: the cells not read — sidelined for nothing.
    const endedScene = async (SWx, tag) => {
      const dir = scene(`q6-${tag}`, { hold: 'whole', holdName: 'hung.json', holdTurns: 2000 }), hung = path.join(dir, 'hung.json'), stash = path.join(dir, 'msg-stash.json'), said = [];
      let T = 0; const w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND, now: () => T });
      try {
        w.dirty(hung, { name: 'hung.write', produce: () => '{"hung":1}', debounceMs: 0, urgent: true, answers: true });
        await until(() => fs.existsSync(path.join(dir, 'held')), 'the write held');
        fs.writeFileSync(path.join(dir, 'release'), '1');
        const nap = new Int32Array(new SharedArrayBuffer(4));
        for (let k = 0; k < 1600 && !fs.existsSync(hung); k++) Atomics.wait(nap, 0, 0, 5);   // SYNCHRONOUS: its bytes landed, the loop never turned
        // r10063 (主开发): its cells are set by the thread right after its rename — waited on BY ORDER (the stand-in notes its answer after
        // end() set them), never a count of milliseconds (a 30 ms margin read the cells unset once, the UTC zone at a load of 62.9)
        for (let k = 0; k < 1600 && !evs(dir).some((e) => e.ev === 'answered' && e.name === 'hung.json'); k++) Atomics.wait(nap, 0, 0, 5);
        T = 1500;
        w.dirty(stash, { name: 'msg-stash.write', produce: () => '{"a-made-up-conversation":[]}', urgent: true });
        const r = w.flushSync([stash], { budgetMs: 60000, waitedBy: 'the suite' });
        return { landedFirst: fs.existsSync(hung), left: r.left.length, said: said.filter((l) => /hung\.write's write has been in flight/.test(l)).length };
      } finally { try { w.stop(); } catch { } }
    };
    const NO_CELLS = M12.load('src/store-writer.js', anchored(srcW, '    if (settleInflight(l, now(), waitedBy)) return;   // r8169 (3): a job that already ENDED (its answer still queued) is settled, never sidelined\n', '', 'the cells not read before a sideline'), 'no-cells');
    const [xq1, xq0, xqf, fq1, fq0, eq1, eq0] = await Promise.all([exitScene(SW, 'exit', { afterWell: 300 }), exitScene(EXIT_BLIND, 'exit-red'), exitScene(EXIT_FIRST, 'exit-first', { afterStart: 300 }), forgotScene(SW, 'forgot'), forgotScene(FORGOT_BACK, 'forgot-red', 300), endedScene(SW, 'ended'), endedScene(NO_CELLS, 'ended-red')]);
    ok(xq1.sidelined && xq1.disk === '{"hung":1}' && xq1.wellDisk === '{"well":1}' && xq1.order === 'well.json hung.json', `⑫ (q4) r8169 (1) / r8176 (1) THE EXIT WAITS FOR A SIDELINED WRITE — LAST: sidelined and held when the exit began; the healthy store's write ended first, then the sidelined one (${xq1.order}); both on disk when exitFlush returned`, xq1);
    ok(xqf.sidelined && xqf.order === 'hung.json well.json', `⑫ (q4) RED (7e1b1a257: the sidelined job settled FIRST): the healthy store's exit write waited behind the held one (${xqf.order})`, xqf);
    ok(xq0.sidelined && xq0.disk === null, `⑫ (q4) RED (267f627f1: the exit blind to a sidelined write): not on disk when exitFlush returned`, xq0);
    ok(xq1.sidelined && xq1.disk === '{"hung":1}' && xq1.releasedBy !== 'the mark', `⑫ (q4) CONTROL of that red (主开发 r11502): the same scene and the same release over the product as it stands — the held store's bytes on disk when exitFlush returned; the exit waited for the held job, so its hold went by ${xq1.releasedBy}, never by the mark the scene writes after its read`, xq1);
    ok(fq1.sidelined && fq1.unlinked && !fq1.there, `⑫ (q5) r8169 (2) A FORGOTTEN STORE's SIDELINED WRITE: it landed and its file went again (unlinked ${fq1.unlinked}; there ${fq1.there})`, fq1);
    ok(fq0.sidelined && !fq0.unlinked && fq0.there, `⑫ (q5) RED (267f627f1): the landed write left the file its owner removed (there ${fq0.there})`, fq0);
    ok(eq1.landedFirst && eq1.left === 0 && eq1.said === 0, `⑫ (q6) r8169 (3) A JOB THAT ALREADY ENDED: settled from the lane's cells, never sidelined (said ${eq1.said})`, eq1);
    ok(eq0.landedFirst && eq0.said === 1, `⑫ (q6) RED (the cells not read): an ended job sidelined for nothing (said ${eq0.said})`, eq0);
    })());
    runs.push((async () => {   // group D — (r13213), (r13320), (r13296 (1)): the rank law, the exit's start hook, the five doors
    // (r13213) 主开发 r13209 / r13213 — A STORE MADE AGAIN IS NEVER RANK 0: rank 0 is what cannot be made again, urgent is someone
    // waiting now. The tools' shape (rederived, on the answer lane) beside a person's act (rank 0, urgent, the same lane). No clock: an
    // exit begun BEFORE the stores are marked keeps them owed (its timer starts nothing); a held job keeps the answer lane busy while a
    // queue stands behind it. Each RED is the tools' call as a7174d501 made it (urgent at every write), on this same writer.
    {
      const TOOL = 'x'.repeat(100), ACT = 'y'.repeat(4000);
      const toolOpts = (today) => (today ? { name: 'agent-tools.write', produce: () => TOOL, urgent: true, answers: true } : { name: 'agent-tools.write', produce: () => TOOL, rederived: true, answers: true });
      const actOpts = { name: 'acts.write', produce: () => ACT, rank: 0, urgent: true, answers: true, debounceMs: 0 };
      const toolsIn = (dir) => Array.from({ length: 8 }, (_, i) => path.join(dir, `tool-${i}.sh`));
      // (a) THE STOP — eight tool writes owed and one person's act owed
      const stopScene = (today) => {
        const dir = scene(`r13213a-${today ? 'red' : 'ok'}`, {}), said = [];
        const w = SW.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND });
        try {
          const tools = toolsIn(dir), act = path.join(dir, 'acts.json');
          fs.writeFileSync(tools[0], 'OLD');   // yesterday's bytes of one tool
          w.beginExit();
          for (const f of tools) w.dirty(f, { ...toolOpts(today), debounceMs: 0 });
          w.dirty(act, actOpts);
          const r0 = w.exitFlush({ only: 'rank0' }), rest = w.exitFlush({ debtMs: 0 });
          return { first: r0.written[0] || null, r0: r0.written.length, actAt: [...r0.written, ...rest.written].indexOf('acts.write'),
            toolsOnDisk: tools.filter((f) => fs.existsSync(f) && fs.readFileSync(f, 'utf8') === TOOL).length, old: fs.readFileSync(tools[0], 'utf8'),
            tmps: fs.readdirSync(dir).filter((f) => /\.tmp/.test(f)).length, line: said.find((l) => /^\[store-write\] exit/.test(l)) || '' };
        } finally { try { w.stop(); } catch { } }
      };
      // (b) SERVING — the first tool's write held on the answer lane, seven more queued, then a person's act on that lane
      const serveScene = async (today) => {
        const dir = scene(`r13213b-${today ? 'red' : 'ok'}`, { hold: 'whole', holdName: 'tool-0.sh' });
        const w = SW.create({ log: quiet, workerPath: STAND });
        try {
          const tools = toolsIn(dir), act = path.join(dir, 'acts.json');
          w.dirty(tools[0], { ...toolOpts(today), debounceMs: 0 });
          await until(() => fs.existsSync(path.join(dir, 'held')), 'the first tool write held');
          for (const f of tools.slice(1)) w.dirty(f, { ...toolOpts(today), debounceMs: 0 });
          w.dirty(act, actOpts);
          const d = w.durable(act, { timeoutMs: 8000 });
          fs.writeFileSync(path.join(dir, 'release'), '1');
          const landed = await d;
          await until(() => tools.every((f) => !w.pending(f)), 'every tool landed');
          const begins = evs(dir).filter((e) => e.ev === 'begin').map((e) => e.name);
          return { landed, actAt: begins.indexOf('acts.json'), begins: begins.join(' ') };
        } finally { try { w.stop(); } catch { } }
      };
      // (c) A ROAD THAT WAITS — the tool asked by it (durable: toolsLanded's hurryTools) is urgent from that moment, never rank 0
      const roadScene = () => {
        const dir = scene('r13213c', {}), w = SW.create({ log: quiet, workerPath: STAND });
        try {
          const f = path.join(dir, 'tool-0.sh');
          w.beginExit();   // nothing starts: the row is read as the road leaves it
          w.dirty(f, { ...toolOpts(false), debounceMs: 0 });
          const row = () => { const x = w.stats().find((y) => y.file === f) || {}; return { urgent: x.urgent, rank: x.rank, rederived: x.rederived }; };
          const before = row();
          w.durable(f, { timeoutMs: 8000 }).catch(() => { });
          const after = row(), r0 = w.exitFlush({ only: 'rank0' }); w.exitFlush({ debtMs: 0 });
          return { before, after, inRank0: r0.written.includes('agent-tools.write') };
        } finally { try { w.stop(); } catch { } }
      };
      // (d) THE RANK REFUSED, NEVER THE WRITE (主开发 r13218): a rank 0 asked of a store made again — with the mark, or after it — is
      // refused and SAID by its code once a store; nothing is thrown, and the write lands at its kept rank
      const refusal = async (SWx, tag) => {
        const dir = scene(`r13213d-${tag}`, {}), said = [], w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND });
        try {
          const f = path.join(dir, 'tool.sh'), g = path.join(dir, 'tool2.sh'); let thrown = null;
          try {
            w.dirty(f, { name: 'agent-tools.write', produce: () => TOOL, rederived: true, rank: 0, debounceMs: 60000 });
            w.dirty(f, { name: 'agent-tools.write', produce: () => TOOL, rederived: true, rank: 0, debounceMs: 60000 });   // asked again: said once a store
            w.dirty(g, { ...toolOpts(false), debounceMs: 60000 });
            w.dirty(g, { name: 'agent-tools.write', produce: () => TOOL, rank: 0, debounceMs: 60000 });   // rank 0 after the mark
          } catch (e) { thrown = e; }
          const rankOf = (x) => (w.stats().find((y) => y.file === x) || {}).rank;
          const fRank = rankOf(f), gRank = rankOf(g);   // read while owed (a landed store goes back to its kept rank)
          const landed = [await w.durable(f, { timeoutMs: 8000 }), await w.durable(g, { timeoutMs: 8000 })];
          const lines = said.filter((l) => /EREDERIVEDRANK/.test(l));
          return { thrown: thrown && (thrown.code || thrown.message), fRank, gRank, landed, onDisk: [f, g].every((x) => fs.existsSync(x) && fs.readFileSync(x, 'utf8') === TOOL), lines: lines.length, words: lines[0] || null };
        } finally { try { w.stop(); } catch { } }
      };
      const ra1 = stopScene(false), ra0 = stopScene(true);
      ok(ra1.first === 'acts.write' && ra1.r0 === 1 && ra1.toolsOnDisk === 0 && ra1.old === 'OLD' && ra1.tmps === 0 && /left for the next start, which makes them again: agent-tools\.write ×8/.test(ra1.line) && !/NOT written|bound/.test(ra1.line),
        `⑫ (r13213 a) THE STOP: the person's act is the rank-0 pass's first and only write, no tool in it; the rest pass leaves the eight tools owed and names them, the old tool whole (${ra1.line})`, ra1);
      ok(ra0.actAt === 8 && ra0.toolsOnDisk === 8, `⑫ (r13213 a) RED (the tools urgent at every write, a7174d501's call): the person's act is the stop's NINTH write (at ${ra0.actAt})`, ra0);
      const [rb1, rb0] = await Promise.all([serveScene(false), serveScene(true)]);
      ok(rb1.landed === true && rb1.actAt >= 1 && rb1.actAt <= 2, `⑫ (r13213 b) SERVING: a person's act on the answer lane waits for the ONE tool write in flight (and at most one overdue paced turn), never the queue of eight (its write began at ${rb1.actAt}: ${rb1.begins})`, rb1);
      ok(rb0.landed === true && rb0.actAt === 8, `⑫ (r13213 b) RED (the tools urgent at every write): the act waits behind all eight (its write began at ${rb0.actAt})`, rb0);
      const rc = roadScene();
      ok(rc.before.urgent === false && rc.before.rank !== 0 && rc.after.urgent === true && rc.after.rank !== 0 && rc.after.rederived === true && rc.inRank0 === false,
        '⑫ (r13213 c) a road that waits makes the tool URGENT from its own moment, never rank 0 — the stop after it still leaves it out of the rank-0 pass', rc);
      const NO_REFUSE = M12.load('src/store-writer.js', anchored(srcW, "    if (rank === 0) { if (s.rederived) { if (!s.rankRefusedSaid) {", '    if (rank === 0) { s.rank = 0; if (false) { if (!s.rankRefusedSaid) {', 'r13213 the rank refused'), 'r13213-no-refuse');
      const rd1 = await refusal(SW, 'ok'), rd0 = await refusal(NO_REFUSE, 'red');
      ok(rd1.thrown === null && rd1.fRank !== 0 && rd1.gRank !== 0 && rd1.landed.every((x) => x === true) && rd1.onDisk && rd1.lines === 2 && /refused \(EREDERIVEDRANK\)/.test(rd1.words || ''),
        `⑫ (r13213 d) a rank 0 asked of a store made again is REFUSED, never the write: nothing thrown, both written at their kept rank, said by its code once a store (${rd1.lines} lines)`, rd1);
      ok(rd0.thrown === null && (rd0.fRank === 0 || rd0.gRank === 0) && rd0.lines === 0, '⑫ (r13213 d) RED (the rank not refused): the made-again store takes rank 0, nothing said', rd0);
    }
    // (r13320) THE EXIT'S START HOOK (主开发 r13320 (1)): onExitBegin's listeners run ONCE, synchronously, at the first beginExit, each in its
    // own catch (a throw said by its code, the exit goes on); one registered after the exit began runs AT ONCE; nothing else of the exit
    // moves — with listeners present the act (rank 0) is still the rank-0 pass's FIRST write. RED: a writer whose listeners run at EVERY beginExit
    {
      const hookScene = (SWx, tag) => {
        const dir = scene(`r13320-${tag}`, {}), said = [], seen = [];
        const w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND });
        try {
          const act = path.join(dir, 'act.json');
          w.onExitBegin(() => { seen.push('first'); });
          w.onExitBegin(() => { throw Object.assign(new Error('a listener'), { code: 'ELISTENER' }); });
          w.onExitBegin(() => { seen.push('third'); });
          w.beginExit(); const atBegin = seen.slice();
          w.beginExit();   // a second beginExit (the crash road after a stop) runs nothing again
          w.onExitBegin(() => { seen.push('late'); });   // registered after the exit began: at once
          w.dirty(act, { name: 'acts.write', produce: () => 'y', rank: 0, urgent: true, debounceMs: 0 });
          const r0 = w.exitFlush({ only: 'rank0' }); w.exitFlush({ debtMs: 0 });
          return { atBegin: atBegin.join(','), seen: seen.join(','), throwSaid: said.filter((l) => /a listener at the exit's start threw \(ELISTENER\)/.test(l)).length, first: r0.written[0] || null };
        } finally { try { w.stop(); } catch { } }
      };
      const h1 = hookScene(SW, 'ok');
      ok(h1.atBegin === 'first,third' && h1.seen === 'first,third,late' && h1.throwSaid === 1 && h1.first === 'acts.write',
        `⑫ (r13320) THE EXIT'S START HOOK: each listener ran ONCE at the first beginExit (a second ran nothing), a throwing one said by its code and the exit went on, a late one ran at once; the act still the rank-0 pass's first write (${h1.seen})`, h1);
      const EVERY = M12.load('src/store-writer.js', anchored(srcW, "    if (!exitBegan) { exitBegan = true; const fns = [...exitBeginFns]; exitBeginFns.clear(); for (const fn of fns) runExitBegin(fn); }", "    { exitBegan = true; for (const fn of [...exitBeginFns]) runExitBegin(fn); }", 'r13320 listeners at every beginExit'), 'r13320-every');
      const h0 = hookScene(EVERY, 'red');
      ok(h0.seen.split(',').filter((x) => x === 'first').length === 2, `⑫ (r13320) RED (listeners at every beginExit): a listener answers twice (${h0.seen})`, h0);
    }
    // (r13296 (1)) THE FIVE DOORS, ONE TABLE (主开发 r13296 (1)): every door that marks an act goes through actRank — a store made again
    // reaching each door keeps its KEPT rank (read while owed: a landing gives it back anyway) and stays out of the exit's rank-0 pass.
    // A RED A DOOR: a copy with THAT one site back to `s.rank = 0` gives the made-again store rank 0 (the exit's filter is the second
    // belt: it still leaves the store out of the first pass — the rank is what the red reads)
    {
      const TT = 'x'.repeat(100), NM = 'agent-tools.write';
      const DOORS = [
        ['dirty\'s urgent', "    if (urgent) { if (!s.urgent) s.urgentSince = now(); s.urgent = true; actRank(s); }", async (w, f) => {
          w.beginExit(); w.dirty(f, { name: NM, produce: () => TT, rederived: true, urgent: true, debounceMs: 0 }); }],
        ['the carry (urgentNext)', "s.urgentNextSince = null; s.urgent = true; actRank(s); }", async (w, f) => {
          // its making (the writer's own step — a synchronous flush's LATER arms no carry) said LATER while a durable waited
          // (urgentNext); the exit begun (no step after it), the store is marked again: the carry
          let n = 0;
          w.dirty(f, { name: NM, produce: () => { n++; return w.LATER; }, rederived: true, debounceMs: 0 });
          w.durable(f, { timeoutMs: 8000 }).catch(() => { });
          await until(() => n >= 1, 'its making said LATER');
          w.beginExit();
          w.dirty(f, { name: NM, produce: () => TT, rederived: true, debounceMs: 0 }); }],
        ['durable', "    if (s.dirty) { if (!s.urgent) s.urgentSince = now(); s.urgent = true; actRank(s); }\n", async (w, f) => {
          w.beginExit(); w.dirty(f, { name: NM, produce: () => TT, rederived: true, debounceMs: 0 }); w.durable(f, { timeoutMs: 8000 }).catch(() => { }); }],
        ['afterLanding', "s.urgent = true; actRank(s); }   // as durable(): the writer's next writes", async (w, f) => {
          w.beginExit(); w.dirty(f, { name: NM, produce: () => TT, rederived: true, debounceMs: 0 }); w.afterLanding(f, () => { }).catch?.(() => { }); }],
        ['the re-made write after a drop', "    if (!s.noCopy && s.waiters.length) { if (!s.urgent) s.urgentSince = now(); s.urgent = true; actRank(s); }", async (w, f, dir) => {
          // its lane (W) held by another store's write: a synchronous flush MAKES it and cannot post it — dropped, a waiter standing. A
          // made-again store of the WHOLE lane (the tools ride the answer lane, where a held write of another store is set aside instead)
          const other = path.join(dir, 'other.json');
          w.dirty(other, { name: 'other.write', produce: () => '{}', debounceMs: 0 });
          await until(() => fs.existsSync(path.join(dir, 'held')), 'the other store\'s write held');
          // all in ONE synchronous run, BEFORE the exit (a flush asked during the exit is deferred, never made — r12667 M1), the exit begun
          // right after it (no step of the writer's timer comes between: the made job is the flush's alone)
          w.dirty(f, { name: 'made-again.write', produce: () => TT, rederived: true, debounceMs: 60000 });
          w.durable(f, { timeoutMs: 8000 }).catch(() => { });
          w.__flushed = w.flushSync([f], { budgetMs: 60 });
          w.beginExit();
          return async () => { fs.writeFileSync(path.join(dir, 'release'), '1'); await until(() => !w.pending(other), 'the other store\'s write landed'); }; }],
      ];
      const doorScene = async (SWx, i, tag) => {
        const [, , run] = DOORS[i], dir = scene(`r13296-door${i}-${tag}`, i === 4 ? { hold: 'whole', holdName: 'other.json' } : {});
        const said = [], w = SWx.create({ log: { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } }, workerPath: STAND });
        try {
          const f = path.join(dir, 'tool.sh');
          const after = await run(w, f, dir);
          const x = w.stats().find((y) => y.file === f) || {};   // read while owed
          const row = { rank: x.rank, rederived: x.rederived, urgent: x.urgent, dirty: x.dirty };
          if (typeof after === 'function') await after();
          const r0 = w.exitFlush({ only: 'rank0' }); w.exitFlush({ debtMs: 0 });
          return { ...row, inRank0: r0.written.includes(NM) || r0.written.includes('made-again.write'), dropped: said.some((l) => /its lane was held/.test(l)),
            ...(w.__flushed ? { flushed: { written: w.__flushed.written, left: w.__flushed.left }, said: said.filter((l) => /store-write/.test(l)).slice(0, 6) } : {}) };
        } finally { try { w.stop(); } catch { } }
      };
      const table = [];
      for (let i = 0; i < DOORS.length; i++) {
        const [door, site] = DOORS[i];
        const ok1 = await doorScene(SW, i, 'ok');
        const RED = M12.load('src/store-writer.js', anchored(srcW, site, site.replace('actRank(s);', 's.rank = 0;'), `r13296 door ${i}`), `r13296-door-${i}`);
        const red = await doorScene(RED, i, 'red');
        table.push({ door, ok: ok1, red });
        ok(ok1.rederived === true && ok1.urgent === true && ok1.rank !== 0 && ok1.inRank0 === false && (i !== 4 || ok1.dropped),
          `⑫ (r13296 (1)) THE DOOR «${door}»: a store made again reaching it is urgent at its KEPT rank (${ok1.rank}) and out of the exit's rank-0 pass`, ok1);
        ok(red.rank === 0, `⑫ (r13296 (1)) RED «${door}» (that one site back to rank 0, in a copy): the made-again store takes rank 0`, red);
      }
      console.log(`  · (r13296 (1)) the five doors: ${table.map((r) => `${r.door} → kept ${r.ok.rank}, red ${r.red.rank}`).join(' · ')}`);
    }
    })());
    // every group ends before the scene folders go (a group that threw is said after the others ended, as one block's throw was before)
    const settled = await Promise.allSettled(runs);
    const failed = settled.find((x) => x.status === 'rejected');
    if (failed) throw failed.reason;
  } finally { fs.rmSync(T12, { recursive: true, force: true }); }
})();

report();
