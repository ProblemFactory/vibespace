#!/usr/bin/env node
// test-channel-cold-store — B-f37d C1b (lane bl-scratch, 主开发 r6756 / r7257 / r7298): THE COLD ARCHIVE's STORE AND ITS READER, DARK.
// FAST, in-process: a scratch folder, the REAL store writer (its own thread) and the real reader thread; made-up threads only. Every
// whole state is made by the product's own landing (law 9); only DAMAGE is made by hand (a torn byte, a removed file, a newer
// build's version) — the states the verdicts exist for.
//   (a) a KILL at each step of the landing: a child that ends ITSELF at the marked step, at once and with no signal (主开发 r8142 (1): a
//       process.exit with no exit hook set and nothing of its writer in flight — the child proves both, else it exits 3 — leaves on
//       disk exactly what a kill there leaves: every step is marked after a durable answer or before the next write is asked) —
//       no thread lost, none counted twice; (b) a stray → its number burned, the burned list bounded; (c) a torn, a missing and a short
//       segment; (d) a foreign, an unparsed, a newer manifest (HELD), a missing one (LOST at the record's next), the record ahead
//       (listing owed); (e) a re-add with an equal, another and an unknown owner; (f) a read that fails marks nothing; (g) a purge with
//       a read in flight; (h) nothing of the archive on the main thread, nothing before start(); (i) the one-writer law and the five
//       laws; the reader's end; the buffers sized once; the memory census's row and its ceiling enforced; scan and the newest.
//   THE CURE (lane hub-loop-stalls, 主开发 r8142): the reader's bound is progress (a walk queued is not charged the wait; a step past
//   the bound ends the thread, a fresh one at the next need); a call belongs to its thread; the ceiling is ONE rule (the sum) on the
//   merge and the build roads, a landing past it refused by name; «gone» read again after every await; a segment read at the
//   manifest's size; no stuck state (a burn run goes on, no manifest made with no owner, the torn mark from the queued manifest);
//   the refusals with no leg before (the account id, the full archive, the owed manifest, the unwritable lost one, the owed merges).
//   ITS FOLLOW (主开发 r8359): an account held for «owner not known» is read again once the owner is named; a thread's own start is
//   not a step (its keyed calls bound from its «up»).
//   C4b ⑩'s LAW AT THE STORE (主开发 r9216): a thread shadowed by a hot birth never answers a scan — with its red.
//   C4b's ROUND (主开发 r9038): MUST 2 — a segment NOT READ ends a search page at its top (the next page plans it again); (b) a segment
//   marked torn stays counted as not searched in every later search.
// Each law with its RED in a copy. Run: node scripts/test-channel-cold-store.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-store', REPO);
const ROOT = scratchDir('channel-cold-store');
const STORE_REL = 'src/channel-cold-store.js', WORKER_REL = 'src/channel-cold-worker.js';
const STORE_SRC = fs.readFileSync(path.join(REPO, STORE_REL), 'utf8'), WORKER_SRC = fs.readFileSync(path.join(REPO, WORKER_REL), 'utf8');
const CS = require(path.join(REPO, STORE_REL));
const F = require(path.join(REPO, 'src/channel-cold-format.js'));
const X = require(path.join(REPO, 'src/channel-cold-index.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { safeSeg } = require(path.join(REPO, 'src/channel-store.js'));
const crypto = require('node:crypto');
const sum = (b) => crypto.createHash('sha1').update(b).digest('hex');

const Wr = SW.create({ log: { warn() { }, log() { }, error() { } } });
const said = [];
const LOG = { warn: (l) => said.push(String(l)), log: () => { }, error: () => { } };
const ACCT = 'acct-made-up', T0 = 1700000000000;
const KNOWN = { owner: '00000000000000c1', linkedAt: 0 };   // a made-up owner: every archive here is begun under a known one (r8142 (7))
const th = (i, x = {}) => ({ id: `c${i}`, title: `Made-up thread ${i}`, participants: 'userL, userW', lastAt: T0 - i * 1000, ...x });
const range = (a, b) => Array.from({ length: b - a }, (_, k) => th(a + k));
const stores = [];
/** a store over its own leg's folder (a copy of the module when given) */
function storeAt(leg, o = {}, mod = CS) { const dir = path.join(ROOT, leg); fs.mkdirSync(dir, { recursive: true }); const s = mod.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg, ...o }); stores.push(s); return s; }
const coldOf = (leg, acct = ACCT) => path.join(ROOT, leg, safeSeg(acct), 'cold');
const segAt = (leg, n, acct) => path.join(coldOf(leg, acct), CS.segName(n));
const manPath = (leg, acct) => path.join(coldOf(leg, acct), 'manifest.json');
const manOf = (leg, acct) => JSON.parse(fs.readFileSync(manPath(leg, acct), 'utf8'));
const codeOf = async (p) => { try { await p; return 'answered'; } catch (e) { return e.code || `(no code: ${e.message})`; } };
const storeCopy = (text, tag) => MC.load(STORE_REL, text, tag);
const workerCopy = (text, tag) => MC.write(WORKER_REL, text, tag);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const look = async (s, id) => { try { return await s.lookup(ACCT, id); } catch (e) { return { failed: e.code }; } };
const said0 = () => said.length;

try {
  console.log('(h) NOTHING BEFORE start(); NOTHING OF THE ARCHIVE ON THE MAIN THREAD');
  {
    const s = storeAt('h');
    const r1 = await codeOf(s.ready(ACCT, KNOWN)), r2 = await codeOf(s.land(ACCT, range(0, 3)));
    ok(r1 === 'cold-not-started' && r2 === 'cold-not-started' && !s.stats().reader && !fs.existsSync(path.join(ROOT, 'h', safeSeg(ACCT))),
      `before start(): ready «${r1}», a landing «${r2}» — no thread made, no folder touched`);
    const code = (src) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
    const mainReads = (src) => [/require\((['"])(node:)?fs\1\)/, /\bfs\.\w+/, /Sync\(/, /readFile|readdir|\.stat\(|\.lstat\(|\.access\(/].filter((re) => re.test(code(src))).map(String);
    ok(mainReads(STORE_SRC).length === 0, `the store's own code holds no fs, no read, no stat, no list, no synchronous call (${mainReads(STORE_SRC).join(', ') || 'clean'})`);
    const planted = anchored(STORE_SRC, "const path = require('path');\n", "const path = require('path');\nconst peek = (f) => require('fs').readFileSync(f);\n", 'a main-thread read planted');
    ok(mainReads(planted).length >= 2, `RED (a read planted on the main thread, in the text): named — ${mainReads(planted).join(', ')}`);
    ok(/fs\.promises\.open\(/.test(WORKER_SRC) && !/Sync\(/.test(code(WORKER_SRC)), 'the reader thread reads by fs.promises alone (no synchronous call even there)');
    const CSRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
    const iMake = CSRC.indexOf("require('./channel-cold-store.js').createColdStore({ dir, writer: W, now, log, segOf: safeSeg })");
    const iHead = CSRC.indexOf('const coldGone = cold.forgetAccount(adapterId);'), iLru = CSRC.indexOf('W().forget(lruFile(adapterId))');
    const iAwait = CSRC.indexOf('    await coldGone;'), iRm = CSRC.indexOf('r[k] = await removeOne(q);');
    ok(iMake > 0 && !/\bcold\.start\(/.test(CSRC) && iLru > 0 && iHead > iLru && iAwait > iHead && iRm > iAwait,
      'channel-store.js makes each account\'s cold store and never starts it (C2 does); the purge\'s HEAD forgets the archive with its other owed writes and awaits the reader before its first removal');
  }

  console.log('(i) THE FIVE LAWS: (a) a hot key landing in a NEWER segment stays shadowed');
  {
    const lawA = async (s) => {
      await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 10)); await s.settled(ACCT);
      const c0 = s.counts(ACCT);
      s.shadow(ACCT, 'c3');
      await s.land(ACCT, [th(3, { title: 'Made-up thread 3, again' }), ...range(10, 15)]); await s.settled(ACCT);
      return { c0, c: s.counts(ACCT), l3: await look(s, 'c3'), l12: await look(s, 'c12') };
    };
    const NO_A = anchored(STORE_SRC, '    for (const t of A.tail) if (t.seg === seg && A.hot.has(t.print)) sh(t.print);\n', '', 'law (a)');   // C5 unit C: the swap's shadow moves the counts too
    const [g, r] = await Promise.all([lawA(storeAt('i-a').start()), lawA(storeAt('i-a-red', {}, storeCopy(NO_A, 'no-a')).start())]);
    ok(g.c0.rows === 10 && g.c0.live === 10 && g.c.rows === 16 && g.c.dead === 1 && g.c.shadowed === 1 && g.c.live === 14 && g.l3 === null && !!g.l12 && g.l12.title === 'Made-up thread 12',
      `the older copy dead, the newer one shadowed: ${JSON.stringify(g.c)}; c3 answers none (the hot index owns it), c12 «${g.l12 && g.l12.title}»`);
    ok(r.c.live === 15 && !!(r.l3 && r.l3.title), `RED (law (a) cut, in a copy): the hot key comes back LIVE from the newer segment (live ${r.c.live}; c3 «${r.l3 && r.l3.title}»)`);
  }

  console.log('(i) THE ONE-WRITER LAW, (c) pages and counts never the tail, (d) a shadow set during a merge kept');
  {
    const lawD = async (leg, mod = CS, workerPath = undefined) => {
      let hook = null, inHold = null;
      const s = storeAt(leg, { holdMs: 250, ...(workerPath ? { workerPath } : {}), onStep: (st) => { if (st === 'merge-built' && hook) { const h = hook; hook = null; h(); } } }, mod).start();
      await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 10)); await s.settled(ACCT);
      s.shadow(ACCT, 'c1');   // shadowed BEFORE the merge: the old generation holds it while the merge runs
      const g0 = s.genOf(ACCT), snap = ['H', 'A', 'O', 'K', 'T'].map((k) => Buffer.from(g0[k].buffer).toString('base64'));
      hook = () => {   // the reader has BUILT the new arrays (it read F then) and holds them: a shadow set now is after its read
        s.shadow(ACCT, 'c5');
        const k3 = look(s, 'c3').then((v) => ({ v, early: s.genOf(ACCT) === g0 }));   // KEYED FIRST: a keyed read while the merge holds the reader
        inHold = (async () => ({ counts: s.counts(ACCT), page: (await s.page(ACCT, null, 100)).rows.map((x) => x.vendorId), l20: await look(s, 'c20'), l1: await look(s, 'c1'), k3: await k3 }))();
      };
      await s.land(ACCT, range(20, 25)); await s.settled(ACCT);
      const during = inHold ? await inHold : null;
      const oldSame = ['H', 'A', 'O', 'K', 'T'].every((k, i) => Buffer.from(g0[k].buffer).toString('base64') === snap[i]);
      const g1 = s.genOf(ACCT);
      return { during, oldSame, g1, after: { counts: s.counts(ACCT), l5: await look(s, 'c5'), l1: await look(s, 'c1'), l20: await look(s, 'c20'), page: (await s.page(ACCT, null, 100)).rows.length } };
    };
    // the green beside every red (each a copy, its own folder and reader): law (d) cut, the reader writing F, and r8142 (8)'s — law (c),
    // keyed first, the one-writer law for H, A, O, K, T
    const NO_D = anchored(STORE_SRC, '    if (A.sinceMerge) for (const pr of A.sinceMerge) sh(pr);\n', '', 'law (d)');   // C5 unit C: the swap's shadow moves the counts too
    const WRITES_F = anchored(WORKER_SRC, '    const gen = await X.mergeAsync(m.gen, r.g, X.sharedAlloc, sliceTurn(m));\n', '    m.gen.F.fill(0);\n    const gen = await X.mergeAsync(m.gen, r.g, X.sharedAlloc, sliceTurn(m));\n', 'the reader writing F');
    const TAILC = anchored(anchored(STORE_SRC, '  function counts(acct) { const A = accts.get(acct); return A && A.gen && A.kept && !A.gone ? { ...A.kept } : null; }',
      '  function counts(acct) { const A = accts.get(acct); if (!(A && A.gen && A.kept && !A.gone)) return null; return { ...A.kept, rows: A.kept.rows + A.tail.length, live: A.kept.live + A.tail.length }; }', 'counts read the tail'),
      '    return { rows };\n  }\n  /** the counts F10 keeps', '    for (const t of A.tail) rows.push({ key: `${acct}/${t.line.id}`, ...F.coldRow(t.line, { linkedAt: A.linkedAt }) });\n    return { rows };\n  }\n  /** the counts F10 keeps', 'pages read the tail');
    const NOKEY = anchored(WORKER_SRC, "const KEYED = new Set(['manifest', 'rows', 'runPage', 'runKey']);", "const KEYED = new Set(['manifest', 'runPage', 'runKey']);", 'keyed first');   // C5 unit B (ii): + a long run's page
    const WRITES_HAOKT = anchored(WORKER_SRC, '    const gen = await X.mergeAsync(m.gen, r.g, X.sharedAlloc, sliceTurn(m));\n', "    for (const k of ['H', 'A', 'O', 'K', 'T']) m.gen[k][0] = m.gen[k][0] + 1;\n    const gen = await X.mergeAsync(m.gen, r.g, X.sharedAlloc, sliceTurn(m));\n", 'the reader writing H, A, O, K, T');
    const [g, rd, rf, rcR, rkR, rwR] = await Promise.all([lawD('i-d'), lawD('i-d-red', storeCopy(NO_D, 'no-d')), lawD('i-f-red', CS, workerCopy(WRITES_F, 'writes-f')),
      lawD('i-c-red', storeCopy(TAILC, 'tail-read')), lawD('i-k-red', CS, workerCopy(NOKEY, 'no-keyed')), lawD('i-w-red', CS, workerCopy(WRITES_HAOKT, 'writes-haokt'))]);
    const d = g.during;
    ok(!!d && d.counts.rows === 10 && d.counts.live === 8 && d.page.length === 8 && !d.page.includes('c20') && !!d.l20 && d.l20.title === 'Made-up thread 20' && d.l1 === null,
      `(c) while the merge holds its arrays: counts and the page are the OLD generation's (${d && JSON.stringify(d.counts)}, ${d && d.page.length} rows, no c20) — a key landed answers from the tail (c20), the shadowed c1 none`);
    ok(g.after.counts.rows === 15 && g.after.counts.shadowed === 2 && g.after.counts.live === 13 && g.after.l5 === null && g.after.l1 === null && !!g.after.l20 && g.after.page === 13,
      `(d) after the swap: the shadow set DURING the merge stands (c5 none), the one before it carried (c1 none): ${JSON.stringify(g.after.counts)}, a page of ${g.after.page}`);
    ok(g.oldSame, 'THE ONE-WRITER LAW: the generation the reader posted is never written again — its H, A, O, K, T byte for byte the same after the merge that read it');
    ok(!!d && d.k3.early && !!d.k3.v && d.k3.v.title === 'Made-up thread 3', 'KEYED FIRST: a keyed read asked while a merge holds the reader is answered BEFORE that merge\'s swap (from the old generation)');
    ok(!!(rd.after.l5 && rd.after.l5.title) && rd.after.counts.live === 14, `RED (law (d) cut, in a copy — the merge carries F as it read it, no re-shadow): the key shadowed during the merge comes BACK (c5 «${rd.after.l5 && rd.after.l5.title}», live ${rd.after.counts.live})`);
    ok(!!(rf.during && rf.during.l1 && rf.during.l1.title), `RED (the reader writing F, in a copy): while the merge runs the OLD generation loses its shadow — c1 answers «${rf.during && rf.during.l1 && rf.during.l1.title}» from the archive though the hot index holds it`);
    ok(!!rcR.during && rcR.during.counts.rows === 15 && rcR.during.page.includes('c20'), `RED (law (c) cut, in a copy: counts and pages read the tail): while the merge holds, the counts say ${rcR.during && rcR.during.counts.rows} and the page shows c20 — a landing not merged yet`);
    ok(!!rkR.during && !rkR.during.k3.early, 'RED (keyed first cut in the reader, in a copy): the keyed read waits behind the merge — answered only after its swap');
    ok(rwR.oldSame === false, 'RED (the reader writing H, A, O, K, T during a merge, in a copy): the posted generation is changed under the main thread');
    // (4) NO BUFFER THAT GROWS: the posted generation's six arrays, each its own fixed SharedArrayBuffer of exactly n elements
    const arrs = ['H', 'A', 'O', 'K', 'T', 'F'].map((k) => g.g1[k]);
    ok(arrs.every((a) => a.buffer instanceof SharedArrayBuffer && a.buffer.growable !== true && a.buffer.byteLength === a.length * a.BYTES_PER_ELEMENT && a.length === g.g1.n) && new Set(arrs.map((a) => a.buffer)).size === 6,
      `r7298 (4): the generation's buffers are sized once — six fixed shared buffers of ${g.g1.n} elements, none growable`);
  }

  console.log('(i) (b) the swap and the tail\'s drop in ONE turn, swap first; (e) no unshadow while the account stands');
  {
    const body = (src) => { const i = src.indexOf('  function swap(A, gen, seg) {'), j = src.indexOf('\n  }\n', i); return i < 0 ? '' : src.slice(i, j); };
    const oneTurn = (src) => { const b = body(src); return !!b && !/\bawait\b|\.then\(|setTimeout|setImmediate/.test(b) && b.indexOf('A.gen = gen;') >= 0 && b.indexOf('A.gen = gen;') < b.indexOf('A.tail = X.dropTail(A.tail, seg);'); };
    ok(oneTurn(STORE_SRC), '(b) the swap is ONE synchronous turn: the generation assigned first, its shadows set again, the tail dropped last');
    const LATE = anchored(STORE_SRC, '  function swap(A, gen, seg) {\n    A.gen = gen;\n', '  function swap(A, gen, seg) {\n    A.tail = X.dropTail(A.tail, seg);\n    A.gen = gen;\n', 'the drop first');   // C5 unit C: the swap's counts come between
    ok(!oneTurn(LATE), 'RED (the tail dropped before the swap, in the text): named — a key between the two would be answered by neither');
    const api = Object.keys(storeAt('e').start());
    ok(!api.some((k) => /unshadow/i.test(k)) && !/A\.hot\.delete\(/.test(STORE_SRC) && (STORE_SRC.match(/hot = new Set\(\)/g) || []).length === 1 && /A\.hot = new Set\(\); A\.want = null;/.test(STORE_SRC),
      '(e) no unshadow: a hot print leaves only with its whole account (forgetAccount) — no verb, no delete');
  }

  console.log('(a) A KILL AT EACH STEP OF THE LANDING: no thread lost, none counted twice (its children run beside the legs below; judged after the cure\'s)');
  const killLegs = (async () => {
    const CHILD = path.join(ROOT, 'kill-child.cjs');
    fs.writeFileSync(CHILD, [
      "'use strict';",
      "const path = require('path'), fs = require('fs');",
      "const [repo, dir, acct, n, killAt, cursorFile, storePath] = process.argv.slice(2);",
      "const SW = require(path.join(repo, 'src/store-writer.js')), CS = require(storePath);",
      "const W = SW.create({ log: { warn() {}, log() {}, error() {} } });",
      // the child ends ITSELF at its marked step, with no signal (r8142 (1)): no exit hook is set and its writer holds nothing in flight
      // (each step is marked after a durable answer or before the next write is asked), so what is on disk is what a kill there leaves —
      // the child PROVES both before it ends, else it exits 3 and the leg is red
      "const die = (st) => { if (st !== killAt) return; const quiet = process.listenerCount('exit') === 0 && !W.stats().some((x) => x.inflight || x.dirty); process.exit(quiet ? 137 : 3); };",
      "const s = CS.createColdStore({ dir, writer: W, segOf: (a) => a, log: { warn() {} }, onStep: die }).start();",
      "const cur = fs.existsSync(cursorFile) ? Number(fs.readFileSync(cursorFile, 'utf8')) : 0;",
      "s.ready(acct, { owner: '00000000000000c1', linkedAt: 0 }).then(async () => {",
      "  const threads = Array.from({ length: Number(n) }, (_, k) => ({ id: 'c' + (cur + k), title: 'Made-up thread ' + (cur + k), participants: 'userL', lastAt: 1700000000000 - (cur + k) * 1000 }));",
      "  await s.land(acct, threads);",
      "  fs.writeFileSync(cursorFile, String(cur + Number(n)));   // THE CALLER's CURSOR: moved only after the landing answered",
      "  die('cursor');",
      "  await s.stop(); W.stop(); process.exit(0);",
      "}).catch((e) => { process.stderr.write('child: ' + (e.code || e.message) + '\\n'); process.exit(2); });",
      ''].join('\n'));
    const runChild = (args) => new Promise((res) => { const c = spawn(process.execPath, [CHILD, ...args], { stdio: ['ignore', 'ignore', 'pipe'] }); let err = ''; c.stderr.on('data', (x) => { err += x; }); c.on('exit', (code, signal) => res({ code, signal, err: err.trim() })); });
    const STEPS = { built: { segs: '0,1', burned: '' }, 'segment-durable': { segs: '1,2', burned: '0' }, 'manifest-durable': { segs: '0,1,2', burned: '' } };
    const legOf = async (K, storePath = path.join(REPO, STORE_REL), tag = K) => {
      const dir = path.join(ROOT, `a-${tag}`); fs.mkdirSync(dir, { recursive: true });
      const cur = path.join(dir, 'cursor'), base = [REPO, dir, ACCT, '10'];
      const r1 = await runChild([...base, K, cur, storePath]);        // killed at its step
      const r2 = await runChild([...base, 'none', cur, storePath]);   // the caller again, from its cursor
      const r3 = await runChild([...base, 'none', cur, storePath]);   // the next batch
      const s = CS.createColdStore({ dir, writer: Wr, segOf: (a) => a, log: LOG }).start(); stores.push(s);
      await s.ready(ACCT, KNOWN); await s.settled(ACCT);
      const mp = path.join(dir, ACCT, 'cold', 'manifest.json'), m = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp, 'utf8')) : { segs: [], burned: [] };
      const found = (await Promise.all(range(0, 20).map((t) => look(s, t.id)))).filter((x) => x && x.title).length;
      return { r1, r2, r3, c: s.counts(ACCT), m, found, cursor: fs.existsSync(cur) ? fs.readFileSync(cur, 'utf8') : null };
    };
    // RED: the manifest step cut (a copy that never names its segment) — the caller moved its cursor on a landing no manifest holds
    const NO_MAN = anchored(STORE_SRC, '    const ok = await writeManifest(A);\n    if (A.gone) throw goneErr();\n    if (!ok) { A.owed = true;', '    const ok = true;\n    if (A.gone) throw goneErr();\n    if (!ok) { A.owed = true;', 'the manifest step');
    const [legs, red] = await Promise.all([Promise.all(Object.keys(STEPS).map((K) => legOf(K))), legOf('cursor', MC.write(STORE_REL, NO_MAN, 'no-manifest'), 'red')]);
    Object.keys(STEPS).forEach((K, i) => {
      const g = legs[i], want = STEPS[K];
      ok(g.r1.code === 137 && g.r1.signal === null && g.r2.code === 0 && g.r3.code === 0 && g.cursor === '20' && g.c.live === 20 && g.found === 20 && g.m.segs.map((x) => x.seg).join() === want.segs && g.m.burned.join() === want.burned,
        `ended at «${K}» (no exit hook, nothing in flight: exit ${g.r1.code}): every one of the 20 threads answers once (${JSON.stringify(g.c)}), the manifest holds ${g.m.segs.map((x) => x.seg).join(', ')}, burned [${g.m.burned.join(', ')}] (${g.r1.signal || g.r1.code}${g.r2.err ? ' · ' + g.r2.err : ''})`);
    });
    ok(Number(red.cursor) >= 20 && red.c.live < 20, `RED (the manifest step cut, in a copy): the caller's cursor says ${red.cursor} while the archive answers ${red.c.live} — the landed threads are LOST`);
  })();
  killLegs.catch(() => { });   // judged where it is awaited (after the cure's legs) — never an unheard rejection meanwhile

  console.log('(b) A STRAY: its number burned, never written over, never read; the burned list bounded');
  {
    const s = storeAt('b').start(); await s.ready(ACCT, KNOWN);
    fs.mkdirSync(coldOf('b'), { recursive: true });
    const stray = F.build([th(90)], { acct: ACCT, owner: null, seg: 0, landedAt: T0, sum });   // the product's own bytes, left unlisted by a kill
    fs.writeFileSync(segAt('b', 0), stray);
    const r = await s.land(ACCT, range(0, 5)); await s.settled(ACCT);
    ok(r.seg === 1 && r.burned.join() === '0' && manOf('b').burned.join() === '0' && fs.readFileSync(segAt('b', 0)).equals(Buffer.from(stray)) && s.counts(ACCT).live === 5 && (await look(s, 'c90')) === null,
      `a stray at the next name: landed at ${r.seg}, burned [${r.burned}] — the stray's bytes untouched and never read (its thread answers none)`);
    const NO_BURN = anchored(STORE_SRC, "      if (why && why.code === 'EEXIST') { burned.push(n); n++; continue; }", '', 'the burn');
    const rb = storeAt('b-red', {}, storeCopy(NO_BURN, 'no-burn')).start(); await rb.ready(ACCT, KNOWN);
    fs.mkdirSync(coldOf('b-red'), { recursive: true }); fs.writeFileSync(segAt('b-red', 0), stray);
    const rr = await codeOf(rb.land(ACCT, range(0, 5)));
    ok(rr === 'cold-unwritten', `RED (the burn cut, in a copy): the stray stops the archive — every landing refused («${rr}»)`);
    // r7298 (6) THE BOUND: one burned number a kill; the manifest keeps the newest ${CS.BURNED_KEEP}
    for (let k = 0; k < 5; k++) {
      const next = manOf('b').next;
      for (let j = 0; j < CS.BURN_MAX - 1; j++) fs.writeFileSync(segAt('b', next + j), stray);
      await s.land(ACCT, [th(100 + k)]);
    }
    const mb = manOf('b');
    ok(mb.burned.length === CS.BURNED_KEEP && mb.burned[mb.burned.length - 1] === mb.next - 2 && 1 + 5 * (CS.BURN_MAX - 1) > CS.BURNED_KEEP,
      `${1 + 5 * (CS.BURN_MAX - 1)} numbers burned over six landings: the manifest lists the newest ${mb.burned.length} (to ${mb.burned[mb.burned.length - 1]}) — an older one's file stays unread, as every unlisted name`);
    const next = manOf('b').next;
    for (let j = 0; j < CS.BURN_MAX; j++) fs.writeFileSync(segAt('b', next + j), stray);
    const before = fs.readFileSync(manPath('b'));
    const ro = await codeOf(s.land(ACCT, [th(200)]));
    ok(ro === 'cold-burned-out' && fs.readFileSync(manPath('b')).equals(before), `${CS.BURN_MAX} strays in a row: the landing stops by name («${ro}»), the manifest unchanged`);
  }

  console.log('(c) A TORN, A MISSING AND A SHORT SEGMENT');
  {
    const s = storeAt('c').start(); await s.ready(ACCT, KNOWN);
    for (const k of [0, 1, 2, 3]) await s.land(ACCT, range(k * 5, k * 5 + 5));
    await s.settled(ACCT);
    const b0 = fs.readFileSync(segAt('c', 0)); b0[b0.length - 5] ^= 0x01; fs.writeFileSync(segAt('c', 0), b0);
    fs.rmSync(segAt('c', 1));
    const b2 = fs.readFileSync(segAt('c', 2)); fs.writeFileSync(segAt('c', 2), b2.subarray(0, b2.length - 7));
    // FIRST the RED (before the right store writes the torn marks): a torn segment taken for a failed read, in a copy
    const THROWS = anchored(WORKER_SRC, "  } catch (e) { if (e && e.reason) return { torn: { seg: s.seg, reason: e.reason }, read: buf.length }; throw e; }", '  } catch (e) { throw e; }', 'the torn verdict');
    const rs = storeAt('c', { workerPath: workerCopy(THROWS, 'torn-throws') }).start();
    const rc = await codeOf(rs.ready(ACCT, KNOWN));
    // then a second store over the same folder, with the real reader
    const tornOf = async (leg, mod = CS) => { const s2 = storeAt(leg, {}, mod).start(); return { s2, v: await codeOf(s2.ready(ACCT, KNOWN).then((v) => { s2._v = v; })) }; };
    const t = await tornOf('c');
    const v = t.s2._v, m = manOf('c');
    ok(t.v === 'answered' && JSON.stringify(v.torn.map((x) => [x.seg, x.reason])) === '[[0,"sum"],[1,"missing"],[2,"size"]]' && t.s2.counts(ACCT).live === 5 && m.torn.length === 3 && fs.existsSync(segAt('c', 0)) && fs.existsSync(segAt('c', 2)),
      `torn by name, written into the manifest (${v && v.torn.map((x) => `${x.seg}: ${x.reason}`).join(', ')}), their threads in no count (live ${t.s2.counts(ACCT).live}), the files left in place`);
    const r = await t.s2.land(ACCT, range(30, 32));
    ok(r.seg === 4, `their numbers stay used: the next landing takes ${r.seg}`);
    ok(rc === 'archive-unreadable', `RED (a torn segment taken for a failed read, in a copy): one torn file holds the WHOLE archive closed («${rc}») — every other segment unreadable with it`);
  }

  console.log('(d) THE MANIFEST: foreign, unparsed, newer — HELD; missing — LOST at the record\'s next; behind its record — listing owed');
  {
    // a foreign one: another account's archive, made by the product, found where this account's stands (a moved folder)
    const so = storeAt('d-made').start(); await so.ready('acct-other', KNOWN); await so.land('acct-other', range(0, 2)); await so.settled('acct-other');
    const plantFrom = (leg) => { fs.mkdirSync(path.dirname(coldOf(leg)), { recursive: true }); fs.cpSync(coldOf('d-made', 'acct-other'), coldOf(leg), { recursive: true }); };
    plantFrom('d-foreign');
    const damage = { 'd-unparsed': (t) => t.slice(0, 20), 'd-newer': (t) => t.replace('"v":1,', '"v":2,'), 'd-shape': (t) => t.replace('"segs":[', '"segs":"x","was":[') };
    for (const leg of Object.keys(damage)) { plantFrom(leg); const p = manPath(leg); fs.writeFileSync(p, damage[leg](fs.readFileSync(p, 'utf8').replace('"acct":"acct-other"', `"acct":"${ACCT}"`))); }
    for (const [leg, why] of [['d-foreign', /another account/], ['d-unparsed', /does not parse/], ['d-newer', /newer version/], ['d-shape', /another shape/]]) {
      const before = fs.readFileSync(manPath(leg)), names = fs.readdirSync(coldOf(leg)).sort().join();
      const s = storeAt(leg).start(); const v = await s.ready(ACCT, KNOWN); const l = await codeOf(s.land(ACCT, range(0, 2)));
      ok(v.verdict && v.verdict.kind === 'held' && why.test(v.verdict.why) && l === 'cold-held' && s.counts(ACCT) === null && fs.readFileSync(manPath(leg)).equals(before) && fs.readdirSync(coldOf(leg)).sort().join() === names,
        `${leg.slice(2)}: HELD («${v.verdict && v.verdict.why}»), a landing «${l}», nothing counted, nothing deleted or rewritten`);
    }
    // LOST: the product's archive of three segments, its manifest gone; the record's check says next = 3
    const s = storeAt('d-lost').start(); await s.ready(ACCT, KNOWN); for (const k of [0, 1, 2]) await s.land(ACCT, range(k * 3, k * 3 + 3)); await s.settled(ACCT);
    fs.rmSync(manPath('d-lost'));
    const olds = [0, 1, 2].map((n) => fs.readFileSync(segAt('d-lost', n)));
    const lostLeg = async (leg, mod = CS) => { const s2 = storeAt(leg, {}, mod).start(); const v = await s2.ready(ACCT, { ...KNOWN, check: { next: 3 } }); const r = await s2.land(ACCT, range(50, 52)); await s2.settled(ACCT); return { v, r }; };   // its merge done before the leg removes a file it reads
    const g = await lostLeg('d-lost');
    ok(g.v.verdict && g.v.verdict.kind === 'lost' && g.r.seg === 3 && g.r.burned.length === 0 && manOf('d-lost').next === 4 && [0, 1, 2].every((n) => fs.readFileSync(segAt('d-lost', n)).equals(olds[n])),
      `LOST: a new manifest at the record's next — the landing takes 3 at once, burned none, the three old segments never written over («${g.v.verdict && g.v.verdict.why}»)`);
    fs.rmSync(manPath('d-lost')); fs.rmSync(segAt('d-lost', 3));
    const AT0 = anchored(STORE_SRC, '        A.manifest = fresh(A, checkNext); A.want = A.manifest;\n', '        A.manifest = fresh(A, 0); A.want = A.manifest;\n', 'the lost manifest\'s next');
    const gr = await lostLeg('d-lost', storeCopy(AT0, 'lost-at-0'));
    ok(gr.r.burned.join() === '0,1,2', `RED (the new manifest at 0, in a copy): the landing walks over every old name first (burned [${gr.r.burned}])`);
    // listing owed: the record ahead of the manifest
    const so2 = storeAt('d-tail').start(); await so2.ready(ACCT, KNOWN); await so2.land(ACCT, range(0, 2)); await so2.settled(ACCT);
    const n0 = said0();
    const st = storeAt('d-tail').start(); const vt = await st.ready(ACCT, { ...KNOWN, check: { next: 5 } });
    ok(vt.listingOwed === true && vt.verdict === null && st.counts(ACCT).live === 2 && said.slice(n0).some((l) => /listing owed again/.test(l)), 'the record ahead of its manifest (5 > 1): «listing owed again», said — the archive read as it stands');
  }

  console.log('(e) A RE-ADD: an equal owner, the same owner at another link (ADOPTABLE), another owner and an unknown one (HELD)');
  {
    const OWN = '0123456789abcdef', OTHER = 'fedcba9876543210';
    const made = async (leg, owner, linkedAt) => { const s = storeAt(leg).start(); await s.ready(ACCT, { owner, linkedAt }); await s.land(ACCT, range(0, 3)); await s.settled(ACCT); };
    const readd = async (leg, owner, linkedAt, mod = CS) => { const s = storeAt(leg, {}, mod).start(); const v = await s.ready(ACCT, { owner, linkedAt }); return { v, c: s.counts(ACCT), l: await codeOf(s.land(ACCT, range(5, 6))) }; };
    await made('e-1', OWN, 1); await made('e-2', OWN, 1); await made('e-3', OWN, 1); await made('e-4', OWN, 1);
    // the product makes no manifest with no owner (r8142 (7)); an unknown owner on disk is DAMAGE (an older hand): planted by hand
    fs.writeFileSync(manPath('e-4'), fs.readFileSync(manPath('e-4'), 'utf8').replace(`"owner":"${OWN}"`, '"owner":null'));
    const eq = await readd('e-1', OWN, 1), ad = await readd('e-2', OWN, 2), ot = await readd('e-3', OTHER, 2), un = await readd('e-4', OWN, 2);
    ok(eq.v.verdict === null && eq.c.live === 3 && eq.l === 'answered', 'the same owner at the same link: its archive, counted and landed on');
    ok(ad.v.verdict && ad.v.verdict.kind === 'adoptable' && ad.c === null && ad.l === 'cold-adoptable', `the same owner at another link: ADOPTABLE — not counted until the switch, a landing «${ad.l}»`);
    ok(ot.v.verdict && ot.v.verdict.kind === 'held' && ot.c === null && ot.l === 'cold-held', `another owner: HELD («${ot.l}»)`);
    ok(un.v.verdict && un.v.verdict.kind === 'held' && un.c === null, 'an archive whose owner is not known: HELD — an unknown identity never equals');
    const ANY = anchored(STORE_SRC, '        if (m.owner !== null && A.owner !== null && m.owner === A.owner) A.verdict', '        if (true) A.verdict', 'the owner\'s equality');
    const otr = await readd('e-3', OTHER, 3, storeCopy(ANY, 'any-owner'));
    ok(otr.v.verdict && otr.v.verdict.kind === 'adoptable', 'RED (the owner\'s equality cut, in a copy): ANOTHER owner\'s archive is offered for adoption');
  }

  console.log('(e2) B-5ab4 (主开发 r13975): THE TAKE-BACK — the orphans a link may take, all four proofs; the re-bind of a taken-back archive, once');
  {
    // Five archives under one channels folder, each begun by its own link: the first link of a mailbox (the bare id, 3 threads), a
    // later link of the SAME mailbox (5 threads), another mailbox (9), another KIND under the same owner mark (4), and the same mailbox
    // under an id a LIVE record holds (7). Then a sixth whose manifest does not parse.
    const OWN = '0123456789abcdef', OTHER = 'fedcba9876543210', J = JSON.stringify, leg = 'e2-orph';
    const mk = async (acct, owner, n, linkedAt) => { const s = storeAt(leg).start(); await s.ready(acct, { owner, linkedAt }); await s.land(acct, range(0, n)); await s.settled(acct); };
    await mk('gmail', OWN, 3, 10); await mk('gmail:aaaa1111', OWN, 5, 20); await mk('gmail:bbbb2222', OTHER, 9, 30); await mk('slack', OWN, 4, 40); await mk('gmail:cccc3333', OWN, 7, 50);
    fs.mkdirSync(coldOf(leg, 'gmail:dddd4444'), { recursive: true }); fs.writeFileSync(manPath(leg, 'gmail:dddd4444'), '{ not json');
    const LIVE = ['gmail:cccc3333'];
    const so = storeAt(leg).start();
    const list = await so.orphansOf('gmail', { owner: OWN, liveIds: LIVE });
    ok(J(list.map((x) => x.acct)) === J(['gmail:aaaa1111', 'gmail']) && list[0].threads === 5 && list[1].threads === 3 && list[0].linkedAt === 20 && list[0].bytes > 0,
      `the orphans a Gmail link of this mailbox may take: the same kind, the same KNOWN owner, no live record, the manifest whole — the one holding the MOST threads first (${J(list.map((x) => `${x.acct}:${x.threads}`))}); another mailbox, another kind, a live id and a manifest that does not parse are never offered`, list);
    ok(J(await so.orphansOf('gmail', { owner: null, liveIds: LIVE })) === '[]' && J(await so.orphansOf('gmail', { owner: 'not-a-mark', liveIds: LIVE })) === '[]', 'an owner mark not known (or not a mark): none offered');
    ok(J(await storeAt(leg).orphansOf('gmail', { owner: OWN, liveIds: LIVE })) === '[]', 'a store not started: none (nothing read)');
    // THE REDS, each one proof cut in a copy of the store
    const cut = async (from, to, tag) => storeAt(leg, {}, storeCopy(anchored(STORE_SRC, from, to, tag), tag)).start().orphansOf('gmail', { owner: OWN, liveIds: LIVE });
    const rk = await cut('      if (!(acct === kind || acct.startsWith(`${kind}:`)) || folderOf(acct)', '      if (folderOf(acct)', 'b5ab4-any-kind');   // r13977: the kind check now leads the listing's one walk (archivesOf)
    ok(rk.some((x) => x.acct === 'slack'), 'RED (the kind cut, in a copy): another kind\'s archive under the same owner mark is offered');
    const ro = await cut("      if (m.owner === null || m.owner !== mark) continue;\n", '', 'b5ab4-any-owner');
    ok(ro.some((x) => x.acct === 'gmail:bbbb2222'), 'RED (the owner cut, in a copy): ANOTHER mailbox\'s archive is offered by its kind and id alone');
    const rl = await cut('|| live.has(acct) ||', '||', 'b5ab4-live-id');
    ok(rl.some((x) => x.acct === 'gmail:cccc3333'), 'RED (the live check cut, in a copy): an archive a live record holds is offered');
    // 主开发 r14105 W1: «NOT READ» IS ITS OWN ANSWER — a store not started, a folder listing that fails (the folder is a file here), a manifest
    // that stands and cannot be read (a folder in its place): `unread`, never «read, nothing found»; W5: a folder whose manifest does not
    // parse still gives its id to the ids a plain mint skips
    const notRead = async (mod) => {
      const fair = await storeAt(leg, {}, mod).start().archivesOf('gmail', { owner: OWN, liveIds: LIVE });
      const notStarted = await storeAt(leg, {}, mod).archivesOf('gmail', { owner: OWN, liveIds: LIVE });
      const fileDir = path.join(ROOT, 'e2-orph-file'); if (!fs.existsSync(fileDir)) fs.writeFileSync(fileDir, 'a file where the channels folder stands');
      const sf = mod.createColdStore({ dir: fileDir, writer: Wr, log: LOG, segOf: safeSeg }); stores.push(sf);
      const notDir = await sf.start().archivesOf('gmail', { owner: OWN, liveIds: LIVE });
      const leg2 = 'e2-orph-bad';
      if (!fs.existsSync(coldOf(leg2, 'gmail'))) { const s2 = storeAt(leg2).start(); await s2.ready('gmail', { owner: OWN, linkedAt: 10 }); await s2.land('gmail', range(0, 3)); await s2.settled('gmail'); fs.mkdirSync(path.join(coldOf(leg2, 'gmail:eeee5555'), 'manifest.json'), { recursive: true }); }
      const badMan = await storeAt(leg2, {}, mod).start().archivesOf('gmail', { owner: OWN, liveIds: [] });
      return { fair: { unread: fair.unread, ids: fair.ids }, notStarted: notStarted.unread, notDir: { unread: notDir.unread, failed: notDir.failed }, badMan: { unread: badMan.unread, failed: badMan.failed, orphans: badMan.orphans.length } };
    };
    const nr = await notRead(CS);
    ok(nr.fair.unread === false && nr.notStarted === true && nr.notDir.unread === true && nr.badMan.unread === true && nr.badMan.orphans === 0,
      `W1: a listing that answers says so (unread false); a store not started, a folder listing that failed (${nr.notDir.failed}) and a manifest that stands but cannot be read (${nr.badMan.failed}) each answer «not read» — nothing offered, nothing read as empty`, nr);
    ok(nr.fair.ids.includes('gmail:dddd4444'), `W5: the folder whose manifest does not parse still gives its id (gmail:dddd4444) to the ids a plain mint skips (${J(nr.fair.ids)})`, nr.fair);
    const W1RED = storeCopy(anchored(STORE_SRC, "    if (rejected || !r || !Array.isArray(r.list) || r.failed) return { orphans: [], ids: [], unread: true, ...(r && r.failed ? { failed: String(r.failed) } : {}) };", '    if (rejected || !r || !Array.isArray(r.list)) return { orphans: [], ids: [] };', 'w1-failed-read-as-empty'), 'w1-failed-read-as-empty');
    const nrr = await notRead(W1RED);
    ok(nrr.notDir.unread !== true && nrr.badMan.unread !== true, 'RED W1 (a failed listing read as answered, in a copy): the folder that could not be listed and the manifest that could not be read are read as «nothing found»', nrr);
    const W5RED = storeCopy(anchored(STORE_SRC, '        if (back && (back === kind || back.startsWith(`${kind}:`)) && folderOf(back) === path.join(dir, String(e.name), COLD)) ids.push(back);', '        void back;', 'w5-unparsed-not-avoided'), 'w5-unparsed-not-avoided');
    const n5 = await storeAt(leg, {}, W5RED).start().archivesOf('gmail', { owner: OWN, liveIds: LIVE });
    ok(!n5.ids.includes('gmail:dddd4444'), 'RED W5 (the unparsed folder skipped, in a copy): its id is not avoided — a plain mint could land on its segments', n5.ids);
    // THE RE-BIND: the record that took «gmail:aaaa1111» back names the earlier link it took it from (20) — the manifest is bound to the
    // new link (99) once, then counted and landed on; a record naming another earlier link, or another owner, is judged as before
    const rb = storeAt(leg).start();
    const v = await rb.ready('gmail:aaaa1111', { owner: OWN, linkedAt: 99, takenFrom: 20 });
    const man = JSON.parse(fs.readFileSync(manPath(leg, 'gmail:aaaa1111'), 'utf8'));
    const landed = await codeOf(rb.land('gmail:aaaa1111', range(20, 21)));
    ok(v.verdict === null && rb.counts('gmail:aaaa1111').live === 5 && man.linkedAt === 99 && man.owner === OWN && man.acct === 'gmail:aaaa1111' && landed === 'answered',
      `the taken-back archive is RE-BOUND to the new link (its manifest now names ${man.linkedAt}), counted (${rb.counts('gmail:aaaa1111').live} threads) and landed on («${landed}»); nothing else of it changed`, { v, man });
    const v2 = await storeAt(leg).start().ready('gmail', { owner: OWN, linkedAt: 99, takenFrom: 7 });
    const v3 = await storeAt(leg).start().ready('gmail:bbbb2222', { owner: OWN, linkedAt: 99, takenFrom: 30 });
    const otherAt = () => JSON.parse(fs.readFileSync(manPath(leg, 'gmail:bbbb2222'), 'utf8')).linkedAt;
    ok(v2.verdict && v2.verdict.kind === 'adoptable' && v3.verdict && v3.verdict.kind === 'held' && JSON.parse(fs.readFileSync(manPath(leg, 'gmail'), 'utf8')).linkedAt === 10 && otherAt() === 30,
      'a record naming ANOTHER earlier link: ADOPTABLE as before, its manifest untouched; another owner\'s archive with a take-back named: HELD, its manifest untouched');
    const RB = anchored(STORE_SRC, ' && m.owner !== null && A.owner !== null && m.owner === A.owner) {\n        A.want = { ...m, linkedAt: A.linkedAt };', ') {\n        A.want = { ...m, linkedAt: A.linkedAt };', 'b5ab4-rebind-any-owner');
    const vr = await storeAt(leg, {}, storeCopy(RB, 'b5ab4-rebind-any-owner')).start().ready('gmail:bbbb2222', { owner: OWN, linkedAt: 99, takenFrom: 30 });
    ok(otherAt() === 99, `RED (the re-bind's owner check cut, in a copy): ANOTHER mailbox's manifest is written over (bound to ${otherAt()}) — verdict ${vr.verdict && vr.verdict.kind}`);
  }

  console.log('(f) A READ THAT FAILS IS NO ANSWER: nothing marked; the next need asks again');
  {
    const s = storeAt('f').start(); await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 5)); await s.land(ACCT, range(5, 10)); await s.settled(ACCT);
    const f1 = segAt('f', 1), keep = fs.readFileSync(f1);
    fs.rmSync(f1); fs.mkdirSync(f1);   // where a segment stands, a FOLDER: its read fails (EISDIR) — neither missing nor short
    const s2 = storeAt('f').start();
    const r = await codeOf(s2.ready(ACCT, KNOWN)), k = await codeOf(s.lookup(ACCT, 'c7'));
    ok(r === 'archive-unreadable' && k === 'archive-unreadable' && manOf('f').torn.length === 0 && s2.verdictOf(ACCT).verdict === null,
      `a build and a keyed read that could not read: «${r}», «${k}» (503) — nothing marked torn, no verdict`);
    fs.rmdirSync(f1); fs.writeFileSync(f1, keep);
    await s2.ready(ACCT, KNOWN); await s2.settled(ACCT);
    ok(s2.counts(ACCT).live === 10 && !!(await look(s2, 'c7')), 'the file back: the next need asks again and answers whole');
    const MARKS = anchored(WORKER_SRC, "if (e && (e.code === 'ENOENT' || e.code === 'ESHORT' || e.code === 'ESIZE')) return", 'if (e) return', 'a failed read taken for a torn one');
    fs.rmSync(f1); fs.mkdirSync(f1);
    const s3 = storeAt('f', { workerPath: workerCopy(MARKS, 'marks') }).start(); await codeOf(s3.ready(ACCT, KNOWN));
    ok(manOf('f').torn.some((t) => t.seg === 1), 'RED (any failed read taken for a torn segment, in a copy): a passing failure MARKS the segment torn in the manifest — its threads out of every count for good');
    fs.rmdirSync(f1); fs.writeFileSync(f1, keep);
  }

  console.log('(g) A PURGE WITH A READ IN FLIGHT: the reader awaited, nothing of the archive left, no descriptor open');
  {
    const purge = async (leg, mod = CS) => {
      const s = storeAt(leg, { holdMs: 400 }, mod).start(); await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 5));   // its merge now holds 400 ms in the reader
      await sleep(60);
      const land2 = s.land(ACCT, range(5, 8)).then(() => 'landed', (e) => e.code);
      const t0 = Date.now(); const r = await s.forgetAccount(ACCT); const ms = Date.now() - t0, inFlight = s.stats().calls;   // calls still owed an answer when the forget answered
      const l2 = await land2;
      const own = path.join(ROOT, leg, safeSeg(ACCT));
      for (let k = 0; k < 100 && Wr.stats().some((x) => x.inflight && String(x.file || '').startsWith(own + path.sep)); k++) await sleep(20);
      fs.rmSync(own, { recursive: true, force: true });   // the purge's own removal, after its head
      await sleep(150);
      return { r, ms, inFlight, l2, left: fs.existsSync(own), c: s.counts(ACCT) };
    };
    const NOWAIT = anchored(STORE_SRC, "    if (!worker) return Promise.resolve({ forgotten: true, open: 0 });\n    return call('forget', { dir: folder })", "    if (true) return Promise.resolve({ forgotten: true, open: 0 });\n    return call('forget', { dir: folder })", 'the awaited forget');
    const [g, gr] = await Promise.all([purge('g'), purge('g-red', storeCopy(NOWAIT, 'no-wait'))]);
    ok(g.r.forgotten === true && g.r.open === 0 && g.inFlight === 0 && g.l2 === 'cold-gone' && !g.left && g.c === null,
      `the forget answered only after the read in flight (${g.ms} ms; no call owed then, no descriptor open); a landing after it «${g.l2}»; the folder gone and not made again`);
    ok(gr.inFlight >= 1, `RED (the reader not awaited, in a copy): the purge's head answers (${gr.ms} ms) while ${gr.inFlight} read of the folder is still owed an answer`);
  }

  console.log('THE READER\'s END (r7298 (3)): a stop during a merge never hangs; a reader that dies in a merge leaves the OLD generation, said; the next build clean');
  {
    const s = storeAt('r1', { holdMs: 3000 }).start(); await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 3)); await sleep(50);
    const n1 = said0(), t0 = Date.now(); await s.stop(); const ms = Date.now() - t0; await s.settled(ACCT);
    ok(!s.stats().reader && said.slice(n1).some((l) => /merge did not finish \(cold-reader-ended\)/.test(l)), `a stop while a merge holds for 3 s ends the reader through its own handle (${ms} ms): the merge is ended by the stop, never waited for`);
    const DIES = anchored(WORKER_SRC, '    const gen = await X.mergeAsync(m.gen, r.g, X.sharedAlloc, sliceTurn(m));\n', '    if (m.seg.seg === 1) process.exit(3);\n    const gen = await X.mergeAsync(m.gen, r.g, X.sharedAlloc, sliceTurn(m));\n', 'a reader that dies in a merge');
    const s2 = storeAt('r2', { workerPath: workerCopy(DIES, 'dies') }).start(); await s2.ready(ACCT, KNOWN);
    await s2.land(ACCT, range(0, 4)); await s2.settled(ACCT);
    const n0 = said0();
    await s2.land(ACCT, range(4, 8)); await s2.settled(ACCT);
    const c = s2.counts(ACCT), l5 = await look(s2, 'c5');
    ok(c.rows === 4 && !!l5 && !!l5.title && said.slice(n0).some((l) => /merge did not finish \(cold-reader-ended\)/.test(l)),
      `the reader died in the second merge: the OLD generation stays (${JSON.stringify(c)}), the landed rows still answer by key from the tail, said by name`);
    const s3 = storeAt('r2').start(); await s3.ready(ACCT, KNOWN); await s3.settled(ACCT);
    ok(s3.counts(ACCT).live === 8, 'the next build starts clean: a fresh read holds both segments (8)');
    // r8142 (4): a reader that keeps failing its merges holds at most OWED_MERGE_MAX landed segments on the heap — then a landing waits by name
    const codes = []; for (let k = 0; k < 5; k++) codes.push(await codeOf(s2.land(ACCT, range(8 + k * 2, 10 + k * 2))));
    ok(codes.slice(0, 3).every((x) => x === 'answered') && codes[3] === 'cold-merge-behind' && codes[4] === 'cold-merge-behind', `the merges keep failing: three more landings, then «${codes[3]}» — nothing more on the heap (${codes.join(', ')})`);
  }

  console.log('THE CURE (主开发 r8142): the reader\'s bound is progress; a call belongs to its thread; the ceiling one rule; gone after every await; the manifest\'s size; no stuck state; the refusals');
  {
    // a stand-in of the store writer whose MANIFEST write fails on demand (the failure is the damage; every byte it writes is the product's own)
    const fakeW = () => { const owed = new Map(), why = new Map(); const fk = { fail: null,
      dirty(file, o) { owed.set(file, o); },
      async durable(file) { const o = owed.get(file); if (!o) return true; if (fk.fail && fk.fail(file)) { why.set(file, { why: 'failed', code: 'EMADEUP' }); return false; }
        try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, o.produce(), { flag: o.exclusive ? 'wx' : 'w' }); owed.delete(file); why.delete(file); return true; } catch (e) { owed.delete(file); why.set(file, { why: 'failed', code: e.code }); return false; } },
      whyNotDurable: (file) => why.get(file) || null, forget(file) { owed.delete(file); }, stats: () => [] }; return fk; };
    const isMan = (f) => f.endsWith('manifest.json');
    const STRAY = F.build([th(90)], { acct: ACCT, owner: KNOWN.owner, seg: 0, landedAt: T0, sum });   // the product's own bytes, left unlisted by a kill
    const ONE_STEP = '      const r = await judged(m.dir, m, s);\n      read += r.read || 0;\n';   // a build's step, before it reads its segment
    // the archives the bound's legs read: one of three segments, one of one
    const sp = storeAt('p').start(); await sp.ready('acct-qa', KNOWN); await sp.ready('acct-qb', KNOWN);
    for (const k of [0, 1, 2]) await sp.land('acct-qa', range(k * 3, k * 3 + 3));
    await sp.land('acct-qb', range(0, 3)); await sp.settled('acct-qa'); await sp.settled('acct-qb');

    const progress = async () => {
      // (2) A SLOW ARCHIVE THAT MOVES, JUDGED BY ORDER (主开发 r9798: the copy's red read «answered» on a loaded box — it hung on the
      // second account's 600 ms bound firing before the first one's 750 ms build ended, a margin a stalled main thread outran). Now:
      // account qa's build is HELD at its first segment while a gate file stands, a progress beat every 100 ms (it MOVES: its bound
      // starts again at each beat — never cut); account qb asked behind it: its walk waits in the reader's queue. The product's walk
      // and the copy's are posted IN ORDER — the copy's only once the product's has reached its reader — so when the copy's bound
      // (from its post) cuts its queued walk, the product's, queued LONGER, still stands: a bound from the post would have cut it
      // first (one main thread, its timers in order). No margin of time decides either side; the gates fall after the copy's cut.
      const heldW = (tag) => {
        const gate = path.join(ROOT, `held-gate-${tag}`), held = `${gate}.held`, queued = `${gate}.queued`;
        fs.writeFileSync(gate, '');
        const src = anchored(anchored(WORKER_SRC, ONE_STEP,
          `      if (m.dir.includes('/acct-qa/')) { const fs_ = require('fs'); fs_.writeFileSync(${JSON.stringify(held)}, ''); while (fs_.existsSync(${JSON.stringify(gate)})) { await new Promise((z) => setTimeout(z, 100)); beat(m); } }\n` + ONE_STEP, 'a held segment'),
          '  chain = chain.then(() => { beat(m);', `  if (String(m.dir || '').includes('/acct-qb/')) require('fs').writeFileSync(${JSON.stringify(queued)}, '');   // its walk reached the reader\n  chain = chain.then(() => { beat(m);`, 'a walk received');
        return { path: workerCopy(src, `held-${tag}`), gate, held, queued };
      };
      const until = async (done, capMs = 30000) => { const t0 = Date.now(); while (!done() && Date.now() - t0 < capMs) await sleep(20); return done(); };   // a wait: its end is the evidence
      const settledOf = (p) => { const s = { done: false, code: null }; p.then((c) => { s.done = true; s.code = c; }); return s; };
      const wg = heldW('g'), wr = heldW('r');
      // the copy: a WALK bound from its post (a keyed call keeps the product's rule — bound from the thread's «up»)
      const WALK_FROM_POST = storeCopy(anchored(STORE_SRC, '      if (KEYED.has(op) && w.coldUp) c.arm();', '      if (!KEYED.has(op) || w.coldUp) c.arm();', 'a walk bound from its post'), 'walk-from-post');
      const sg = storeAt('p', { workerPath: wg.path, deadlineMs: 600 }).start(), sr = storeAt('p', { workerPath: wr.path, deadlineMs: 600 }, WALK_FROM_POST).start();
      const gaP = codeOf(sg.ready('acct-qa', KNOWN)), raP = codeOf(sr.ready('acct-qa', KNOWN));
      const notFormed = [];
      if (!(await until(() => fs.existsSync(wg.held) && fs.existsSync(wr.held)))) notFormed.push('a held build never reached its first segment');
      const gbP = codeOf(sg.ready('acct-qb', KNOWN)), gb = settledOf(gbP);
      if (!notFormed.length && !(await until(() => fs.existsSync(wg.queued)))) notFormed.push('the product\'s queued walk never reached its reader');
      const rbP = codeOf(sr.ready('acct-qb', KNOWN)), rb = settledOf(rbP);
      if (!notFormed.length && !(await until(() => rb.done))) notFormed.push('the copy\'s queued walk was never cut');
      const stood = !gb.done;   // read AT the copy's cut: the product's walk, posted first, still waiting
      fs.rmSync(wg.gate); fs.rmSync(wr.gate);
      const [ga, gbc, ra, rbc] = await Promise.all([gaP, gbP, raP, rbP]);
      const c = sg.counts('acct-qa'), d = sg.counts('acct-qb');
      if (notFormed.length) ok(false, `THE BOUND IS PROGRESS: the scene did not form — ${notFormed.join('; ')} (product ${ga} / ${gbc}, copy ${ra} / ${rbc})`);
      else {
        ok(stood && ga === 'answered' && gbc === 'answered' && c.live === 9 && d.live === 3,
          `THE BOUND IS PROGRESS: a build held at its first segment (moving: a beat every 100 ms, a step's bound 600 ms) and the account asked behind it — its walk queued LONGER than the copy's walk the copy's bound cut, still standing at that cut (${stood}); once the hold ends both are read whole (${c.live}, ${d.live})`);
        ok(rbc === 'archive-unreadable' && ra === 'cold-reader-ended',
          `RED (a walk bound from its post, in a copy): its queued walk cut while it waited («${rbc}»), and the held build with it — the thread ended by the cut («${ra}»)`);
      }
    };
    const bound = async () => {
      // (2)+(3) a step that makes no progress: the bound met, THIS thread ended through its own handle; at once a need and a forget on
      // a FRESH thread (before the old one's exit is heard) are answered — a thread's exit answers only its own calls
      const hangW = workerCopy(anchored(WORKER_SRC, ONE_STEP, "      if (fs.existsSync(m.dir + '.hang')) { fs.rmSync(m.dir + '.hang'); await new Promise((z) => setTimeout(z, 5000)); }\n" + ONE_STEP, 'a step that hangs once'), 'hang');
      const leg = async (mod = CS) => {
        const s = storeAt('p', { workerPath: hangW, deadlineMs: 400 }, mod).start();
        fs.writeFileSync(coldOf('p', 'acct-qa') + '.hang', '');
        const t0 = Date.now(), r1 = await codeOf(s.ready('acct-qa', KNOWN)), ms = Date.now() - t0, ended = !s.stats().reader;
        const [r2, rf] = await Promise.all([codeOf(s.ready('acct-qb', KNOWN)), s.forgetAccount('acct-qc')]);
        const r3 = await codeOf(s.ready('acct-qa', KNOWN));
        return { r1, ms, ended, r2, rf, r3, c: s.counts('acct-qa') };
      };
      const g = await leg();
      ok(g.r1 === 'archive-unreadable' && g.ended && g.r2 === 'answered' && g.rf.forgotten === true && g.r3 === 'answered' && g.c.live === 9,
        `a step with no progress for 400 ms: «${g.r1}» in ${g.ms} ms, the thread ended; at once a need and a forget on a fresh thread answered («${g.r2}», forgotten ${g.rf.forgotten}); the next need reads the archive whole (${g.c && g.c.live})`);
      const r = await leg(storeCopy(anchored(STORE_SRC, '      for (const [id, c] of calls) { if (c.w !== w) continue; calls.delete(id);', '      for (const [id, c] of calls) { calls.delete(id);', 'a call belongs to its thread'), 'all-calls'));
      ok(r.r2 === 'cold-reader-ended' || r.rf.forgotten === false, `RED (an exit that answers every call, in a copy): the old thread's exit answers the NEW thread's calls — a need «${r.r2}», a purge's forget told forgotten ${r.rf.forgotten} while the new thread reads`);
    };
    const gone = async () => {
      // (5) after every await «gone» is read again: a walk queued behind a held merge, a keyed read whose ready's await is not over —
      // the purge's head runs between: both told cold-gone, nothing read
      const leg = async (tag, mod = CS) => {
        const s = storeAt(`y-${tag}`, { holdMs: 300 }, mod).start(); await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 4)); await s.settled(ACCT);
        await s.land(ACCT, range(4, 8));                                    // its merge now holds the reader 300 ms
        const sc = codeOf(s.scan(ACCT, 'made-up')); await sleep(40);         // a walk posted, queued behind that merge
        const lk = codeOf(s.lookup(ACCT, 'c1'));                            // a keyed read: its ready's await not over
        const f = await s.forgetAccount(ACCT);
        return { sc: await sc, lk: await lk, f };
      };
      const NOGONE = anchored(anchored(STORE_SRC, "    if (A.gone) throw goneErr();   // r8142 (5): after every await the account's «gone» is read again\n", '', 'gone after the ready'),
        '    if (A.gone || r.forgotten) throw goneErr();\n    const out = [];\n', '    const out = [];\n', 'gone after the scan');
      const [g, r] = await Promise.all([leg('g'), leg('r', storeCopy(NOGONE, 'no-gone'))]);
      ok(g.sc === 'cold-gone' && g.lk === 'cold-gone' && g.f.forgotten === true, `a purge's head between a read and its answer: the queued scan «${g.sc}», the keyed read «${g.lk}» — never an answer for an account being removed`);
      ok(r.lk === 'answered' && r.sc !== 'cold-gone', `RED (gone not read again, in a copy): the keyed read answers «nothing archived» for an account being removed, the scan fails on a forgotten answer («${r.sc}»)`);
    };
    const size = async () => {
      // (6) a segment read at the manifest's size: one grown past its listed bytes is torn «size» before a byte of it is read
      const s = storeAt('z').start(); await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 3)); await s.land(ACCT, range(3, 6)); await s.settled(ACCT);
      const sz0 = fs.statSync(segAt('z', 0)).size;
      fs.appendFileSync(segAt('z', 1), Buffer.alloc(4096, 0x20));            // grown by another hand
      const dir2 = path.join(ROOT, 'z-red2'); fs.cpSync(path.join(ROOT, 'z'), dir2, { recursive: true });   // the red's folder: copied before the torn mark is written
      const v = await storeAt('z').start().ready(ACCT, KNOWN);
      ok(v.torn.some((t) => t.seg === 1 && t.reason === 'size') && v.read === sz0, `a segment larger than its manifest lists: torn «size» before it is read — the build read ${v.read} bytes, the good segment's ${sz0}`);
      const WHOLE = anchored(WORKER_SRC, "      if (size != null && st.size !== size) throw Object.assign(new Error(`its size (${st.size} bytes) is not the manifest's (${size})`), { code: 'ESIZE' });\n      len = size != null ? size : st.size;\n", '      len = st.size;\n', 'the read at the manifest\'s size');
      const sr = CS.createColdStore({ dir: dir2, writer: Wr, log: LOG, segOf: safeSeg, workerPath: workerCopy(WHOLE, 'stat-size') }).start(); stores.push(sr);
      const v2 = await sr.ready(ACCT, KNOWN);
      ok(v2.read > sz0 + 4096, `RED (a segment read at its own size, in a copy): the grown file is allocated and read whole (${v2.read} bytes) before its parse refuses it`);
    };
    const stuck = async () => {
      // (7) a burn run goes on where it stopped: a missing manifest, no record check, more strays than one landing may burn
      const run = async (leg, mod = CS) => {
        fs.mkdirSync(coldOf(leg), { recursive: true });
        for (let n = 0; n <= CS.BURN_MAX; n++) fs.writeFileSync(segAt(leg, n), STRAY);
        const s = storeAt(leg, {}, mod).start(); await s.ready(ACCT, KNOWN);
        const r1 = await codeOf(s.land(ACCT, range(0, 2)));
        let r2; try { r2 = await s.land(ACCT, range(0, 2)); } catch (e) { r2 = e.code; }
        return { r1, r2, strays: [...Array(CS.BURN_MAX + 1).keys()].every((n) => fs.readFileSync(segAt(leg, n)).equals(Buffer.from(STRAY))) };
      };
      const [g, r] = await Promise.all([run('b2'), run('b2-red', storeCopy(anchored(STORE_SRC, '    let n = Math.max(A.manifest.next, A.burnFrom || 0), bytes = null;\n', '    let n = A.manifest.next, bytes = null;\n', 'the burn run\'s place'), 'burn-restarts'))]);
      ok(g.r1 === 'cold-burned-out' && g.r2 && g.r2.seg === CS.BURN_MAX + 1 && g.r2.burned.join() === String(CS.BURN_MAX) && g.strays,
        `${CS.BURN_MAX + 1} strays and no manifest: the first landing stops by name («${g.r1}»), the next goes ON from there — landed at ${g.r2 && g.r2.seg}, every stray untouched`);
      ok(r.r2 === 'cold-burned-out', `RED (each landing restarting at the manifest's next, in a copy): the account refuses every landing for ever («${r.r2}»)`);
      // (7) no manifest is MADE while the owner is not known; the owner named, the next ready reads again and the archive begins
      const so = storeAt('o').start(); await so.ready(ACCT);
      const o1 = await codeOf(so.land(ACCT, range(0, 2))), none = !fs.existsSync(manPath('o'));
      await so.ready(ACCT, KNOWN); const o2 = await codeOf(so.land(ACCT, range(0, 2)));
      ok(o1 === 'cold-owner-unknown' && none && o2 === 'answered' && manOf('o').owner === KNOWN.owner, `the owner not known: «${o1}», no manifest made; the owner named, the next ready reads again and the archive begins under it`);
      const NOOWN = anchored(STORE_SRC, "    if (!A.onDisk && A.owner === null) throw named('cold-owner-unknown',", "    if (false) throw named('cold-owner-unknown',", 'the owner\'s refusal');
      const sr = storeAt('o-red', {}, storeCopy(NOOWN, 'no-owner')).start(); await sr.ready(ACCT); const o3 = await codeOf(sr.land(ACCT, range(0, 2)));
      const later = await storeAt('o-red').start().ready(ACCT, KNOWN);
      ok(o3 === 'answered' && later.verdict && later.verdict.kind === 'held', `RED (a manifest made with no owner, in a copy): once the owner is known that archive is HELD for good («${later.verdict && later.verdict.why}»)`);
      // (7) the torn mark from the QUEUED manifest while one is owed: a segment's merge finds it torn after a later landing's manifest failed
      const torn = async (leg, mod = CS) => {
        const fw = fakeW(), s = storeAt(leg, { writer: fw, holdMs: 400 }, mod).start(); await s.ready('acct-hold', KNOWN); await s.ready(ACCT, KNOWN);
        await s.land('acct-hold', range(0, 2));                              // its merge holds the reader 400 ms
        await s.land(ACCT, range(0, 3));                                     // seg 0: its merge waits behind that one
        const b0 = fs.readFileSync(segAt(leg, 0)); b0[b0.length - 5] ^= 0x01; fs.writeFileSync(segAt(leg, 0), b0);   // torn before its merge reads it
        fw.fail = isMan; const t1 = await codeOf(s.land(ACCT, range(3, 6))); fw.fail = null;   // seg 1 written, its manifest owed
        await s.settled(ACCT);
        for (let k = 0; k < 50 && !manOf(leg).torn.length; k++) await sleep(20);
        return { t1, m: manOf(leg) };
      };
      const [t, tr] = await Promise.all([torn('t'), torn('t-red', storeCopy(anchored(STORE_SRC, '    const base = A.owed && A.want ? A.want : A.manifest;\n', '    const base = A.manifest;\n', 'the queued manifest'), 'torn-from-disk'))]);
      ok(t.t1 === 'cold-manifest-unwritten' && t.m.torn.some((x) => x.seg === 0) && t.m.segs.map((x) => x.seg).join() === '0,1',
        `the torn mark written while a manifest is owed is built from the QUEUED one: torn [${t.m.torn.map((x) => x.seg)}], it still lists ${t.m.segs.map((x) => x.seg).join(', ')}`);
      ok(tr.m.segs.map((x) => x.seg).join() === '0', `RED (the torn mark from the manifest on disk, in a copy): the owed segment is dropped from the listing (${tr.m.segs.map((x) => x.seg).join(', ')})`);
    };
    const refusals = async () => {
      // (8) the refusals with no leg before: the owed manifest and its retry; the unwritable LOST manifest; the account's id at the first
      // landing; the full archive
      const fw = fakeW(), s = storeAt('w', { writer: fw }).start(); await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 2)); await s.settled(ACCT);
      fw.fail = isMan;
      const w1 = await codeOf(s.land(ACCT, range(2, 4))), names1 = fs.readdirSync(coldOf('w')).sort().join();
      const w2 = await codeOf(s.land(ACCT, range(4, 6))), names2 = fs.readdirSync(coldOf('w')).sort().join();
      fw.fail = null;
      const w3 = await s.land(ACCT, range(4, 6)); await s.settled(ACCT);
      const again = await storeAt('w').start().ready(ACCT, KNOWN);
      ok(w1 === 'cold-manifest-unwritten' && w2 === 'cold-manifest-owed' && names2 === names1 && w3.seg === 2 && manOf('w').segs.map((x) => x.seg).join() === '0,1,2' && again.rows === 6,
        `a manifest owed: «${w1}», then «${w2}» with nothing written; once it can be written the next landing writes it first and lands at ${w3.seg} — the owed segment listed, a fresh read counts ${again.rows}`);
      const su = storeAt('u').start(); await su.ready(ACCT, KNOWN); for (const k of [0, 1, 2]) await su.land(ACCT, range(k * 2, k * 2 + 2)); await su.settled(ACCT);
      fs.rmSync(manPath('u'));
      const fu = fakeW(); fu.fail = isMan;
      const u1 = await codeOf(storeAt('u', { writer: fu }).start().ready(ACCT, { ...KNOWN, check: { next: 3 } }));
      ok(u1 === 'archive-unwritable' && !fs.existsSync(manPath('u')), `LOST and its new manifest cannot be written: «${u1}» — nothing marked, the next need asks again`);
      const LONG = 'a'.repeat(154), sl = storeAt('l').start(); await sl.ready(LONG, KNOWN);
      const l1 = await codeOf(sl.land(LONG, range(0, 2)));
      ok(l1 === 'cold-account-id' && !fs.existsSync(coldOf('l', LONG)), `an account id of 154 bytes: «${l1}» at its first landing, nothing written`);
      const sx = storeAt('x').start(); await sx.ready(ACCT, KNOWN); await sx.land(ACCT, range(0, 2)); await sx.settled(ACCT);
      fs.writeFileSync(manPath('x'), fs.readFileSync(manPath('x'), 'utf8').replace('"next":1,', `"next":${F.MAX_SEG + 1},`));
      const sx2 = storeAt('x').start(); await sx2.ready(ACCT, KNOWN); const x1 = await codeOf(sx2.land(ACCT, range(2, 4)));
      ok(x1 === 'cold-full', `an archive past its last segment number: «${x1}»`);
    };
    const ceiling = async () => {
      // (4) THE CEILING IS ONE RULE: the SUM of the accounts' arrays (29 B a thread) against one ceiling of 580 bytes, on the merge road
      // and on the build road; past it a landing is refused by name and nothing grows
      const run = async (leg, mod = CS) => {
        const s = storeAt(leg, { arraysMaxBytes: 29 * 20 }, mod).start();
        for (const a of ['acct-k1', 'acct-k2', 'acct-k3']) await s.ready(a, KNOWN);
        await s.land('acct-k1', range(0, 10)); await s.settled('acct-k1');
        await s.land('acct-k2', range(0, 8)); await s.settled('acct-k2');
        await s.land('acct-k3', range(0, 4)); await s.settled('acct-k3');
        const k3 = s.counts('acct-k3'), next = await codeOf(s.land('acct-k3', range(4, 5))), row = s.cacheCensus()[0];
        const f = storeAt(leg, { arraysMaxBytes: 29 * 20 }, mod).start();
        const b = [await codeOf(f.ready('acct-k1', KNOWN)), await codeOf(f.ready('acct-k2', KNOWN)), await codeOf(f.ready('acct-k3', KNOWN))];
        return { k3, next, row, b, l3: await codeOf(f.land('acct-k3', range(4, 5))), frow: f.cacheCensus()[0] };
      };
      const g = await run('k');
      ok(g.k3.rows === 0 && g.next === 'cold-ceiling' && g.row.bytes === 522 + X.liveBytes(10) + X.liveBytes(8) && g.row.over === false,
        `the merge road: two accounts' ${g.row.bytes} bytes (29 a thread + C5 unit B's live bitmap) and a third's 116 would pass 580 — not merged (its count ${g.k3.rows}), its next landing «${g.next}», the row ${g.row.bytes} of ${g.row.ceiling}`);
      ok(g.b.join() === 'answered,answered,archive-over-ceiling' && g.l3 === 'cold-ceiling' && g.frow.bytes === 522 + X.liveBytes(10) + X.liveBytes(8),
        `the build road: a fresh start builds the first two and refuses the third by name (${g.b.join(', ')}), its landing «${g.l3}», the row ${g.frow.bytes}`);
      const OLD = anchored(anchored(STORE_SRC, '    if (!fits(X.bytesFor(A.gen.n + s.rows))) {', '    if (X.bytesOf(A.gen) + X.bytesFor(A.gen.n + s.rows) > arraysMaxBytes) {', 'the per-account rule'),
        '      if (!fits(need)) {\n', '      if (false) {\n', 'no build road check');
      const r = await run('k-red', storeCopy(OLD, 'per-account'));
      ok(r.k3.rows === 4 && r.row.bytes > r.row.ceiling && r.b[2] === 'answered' && r.frow.bytes > r.frow.ceiling,
        `RED (the ceiling per account and not on the build road, in a copy): the sum passes it on both roads (${r.row.bytes} and ${r.frow.bytes} bytes over ${r.row.ceiling})`);
    };
    const follow = async () => {
      // r8359 (1) AN ACCOUNT HELD FOR «OWNER NOT KNOWN» IS READ AGAIN once a need names the owner (its manifest names one already)
      const sv = storeAt('v').start(); await sv.ready(ACCT, KNOWN); await sv.land(ACCT, range(0, 3)); await sv.settled(ACCT);
      const again = async (leg, mod = CS) => {
        if (leg !== 'v') fs.cpSync(path.join(ROOT, 'v'), path.join(ROOT, leg), { recursive: true });
        const s = storeAt(leg, {}, mod).start(); const v1 = await s.ready(ACCT); const v2 = await s.ready(ACCT, KNOWN);
        return { v1, v2, c: s.counts(ACCT) };
      };
      const OLD = anchored(STORE_SRC, '    if (A.ready && A.readyDone && other && !A.pending && !A.merging && !A.owed) {\n', '    if (A.ready && A.readyDone && A.owner === null && owner != null && !A.onDisk) {\n', 'the re-read only with nothing on disk');
      const [g, r] = await Promise.all([again('v'), again('v-red', storeCopy(OLD, 'owner-kept'))]);
      ok(g.v1.verdict && g.v1.verdict.kind === 'held' && g.v2.verdict === null && g.c && g.c.live === 3,
        `a ready before the owner is known: HELD («${g.v1.verdict && g.v1.verdict.why}»); the owner named, the archive is read again and counted (${g.c && g.c.live})`);
      ok(r.v2.verdict && r.v2.verdict.kind === 'held' && r.c === null, 'RED (the re-read only with nothing on disk, in a copy): the kept «not known» answer stands for every later ready — held until a restart');
      // r8359 (2) THE THREAD's OWN START IS NOT A STEP: a reader copy that starts slowly (600 ms) under a step's bound of 400 ms
      const slowUp = workerCopy(anchored(anchored(WORKER_SRC, "parentPort.on('message', (msg) => {\n  if (answerMemory(msg, parentPort)) return;",
        "const booted = new Promise((z) => setTimeout(z, 600));   // a slow start (a loaded machine)\nparentPort.on('message', async (msg) => {\n  await booted;\n  if (answerMemory(msg, parentPort)) return;", 'a slow start'),
        "parentPort.postMessage({ ev: 'up' });", "booted.then(() => parentPort.postMessage({ ev: 'up' }));", 'up after the slow start'), 'slow-up');
      const up = async (mod = CS) => codeOf(storeAt('v', { workerPath: slowUp, deadlineMs: 400 }, mod).start().ready(ACCT, KNOWN));
      const [u, ur] = await Promise.all([up(), up(storeCopy(anchored(STORE_SRC, '      if (KEYED.has(op) && w.coldUp) c.arm();', '      if (KEYED.has(op)) c.arm();', 'bound from the post, the start included'), 'start-charged'))]);
      ok(u === 'answered', `a fresh thread that takes 600 ms to start, a step's bound of 400 ms: its first keyed read is bound from the thread's «up» and answered («${u}»)`);
      ok(ur === 'archive-unreadable', `RED (the start charged to the step, in a copy): the slow start alone cuts the first read («${ur}») — a loaded machine turns it red`);
    };
    const c3 = async () => {
      // B-f37d C3's additions to the store (主开发 r8418 must 4): the probe, a key proven not hot, the batch, the memory forget, the
      // bound of four keyed reads in flight, the sliced replay
      const t3 = () => new Promise((z) => setImmediate(z));
      const s = storeAt('c3').start(); await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 6)); await s.settled(ACCT);
      const p0 = s.probe(ACCT, 'c2'), pn = s.probe(ACCT, 'nope');
      s.shadow(ACCT, 'c2');
      const p1 = s.probe(ACCT, 'c2');
      ok(p0.live && p0.any && !pn.any && !pn.live && !p1.live && p1.any && s.probe('acct-none', 'c1') === null,
        'THE PROBE from memory: a live copy; none for an unknown key; shadowed = a copy but not live; an account not read = null');
      const l0 = await s.lookup(ACCT, 'c2'), l1 = await s.lookup(ACCT, 'c2', { notHot: true });
      ok(l0 === null && !!l1 && l1.title === 'Made-up thread 2', 'a shadowed copy answers none — a caller that PROVED the key not hot reads it, proven by its id');
      const m = await s.lookupMany(ACCT, ['c1', 'c3', 'nope']);
      ok(m.size === 2 && m.get('c1').title === 'Made-up thread 1' && !m.has('nope'), `THE BATCH: ${m.size} rows in one reader call, an unknown key absent`);
      // the bound of four: a reader copy whose keyed read takes 200 ms; eight lookups asked at once — four calls in flight
      const four = async (mod, leg) => {
        const slowRows = workerCopy(anchored(WORKER_SRC, '  async rows(m) {\n    const out = new Array(m.reads.length).fill(null)', '  async rows(m) {\n    await new Promise((z) => setTimeout(z, 200));\n    const out = new Array(m.reads.length).fill(null)', 'a slow keyed read'), 'slow-rows');   // C4b: the anchor moved with rows' one open a segment
        const sb = storeAt(leg, { workerPath: slowRows }, mod).start(); await sb.ready(ACCT, KNOWN); await sb.land(ACCT, range(0, 8)); await sb.settled(ACCT);
        const asks = range(0, 8).map((x) => sb.lookup(ACCT, x.id));
        for (let k = 0; k < 8; k++) await t3();
        const inFlight = sb.stats().calls;
        await Promise.all(asks);
        return inFlight;
      };
      const [n4, nAll] = await Promise.all([four(CS, 'c3-four'), four(storeCopy(anchored(STORE_SRC, 'const READS_MAX = 4;', 'const READS_MAX = 100;', 'the bound'), 'no-bound'), 'c3-four-red')]);
      ok(n4 === 4 && nAll === 8, `THE BOUND OF FOUR: eight keyed reads asked at once, ${n4} in flight, the rest waiting in memory (RED, no bound, in a copy: ${nAll})`);
      // the sliced replay: a re-read with more hot prints than a slice holds shadows every one of them (and the text holds its turn)
      const sr = storeAt('c3-slice').start(); await sr.ready(ACCT, KNOWN); await sr.land(ACCT, range(0, 3)); await sr.settled(ACCT);
      const sr2 = storeAt('c3-slice').start();
      for (let k = 0; k < 5003; k++) sr2.shadow(ACCT, k === 5002 ? 'c1' : `hot-${k}`);
      await sr2.ready(ACCT, KNOWN);
      // C5 unit C: the hot set iterated (a print added meanwhile is shadowed too), each shadow's own answer moving the kept counts
      const sliced = /for \(const pr of A\.hot\) \{ const m = X\.shadow\(A\.gen, pr\); A\.kept\.live -= m; A\.kept\.shadowed \+= m; if \(\+\+k % SLICE === 0\) \{ await turn\(\);/.test(STORE_SRC);
      ok(sliced && sr2.probe(ACCT, 'c1').live === false && sr2.counts(ACCT).live === 2, 'THE SLICED REPLAY: 5 003 hot prints set again in slices of 5 000 with a turn between (the text holds it), the last one past the slice shadowed');
      // the memory forget: nothing held, the disk untouched
      const f = await s.forgetMemory(ACCT);
      ok(f.forgotten && f.memory && !s.holds(ACCT) && fs.existsSync(manPath('c3')), 'THE MEMORY FORGET: nothing of the account held, its archive on disk untouched');
    };
    await Promise.all([progress(), bound(), gone(), size(), stuck(), refusals(), ceiling(), follow(), c3()]);
  }
  await killLegs;   // the kill legs' children ran beside the blocks above: judged by now

  console.log('THE MEMORY CENSUS\'s ROW (r7298 (2)) and its ceiling ENFORCED; scan; the newest proven by the rows');
  {
    const s = storeAt('m', { arraysMaxBytes: 29 * 15 }).start(); await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 10)); await s.settled(ACCT);
    const row = s.cacheCensus()[0];
    ok(row.name === 'channel cold arrays' && row.bytes === 290 + X.liveBytes(10) && row.count === 10 && row.kind === 'arraybuffers' && row.ceiling === 435 && row.enforced && row.enforced.by[0] === 'src/channel-cold-store.js#mergeNext' && /PROVISIONAL/.test(row.basis) && row.over === false,
      `the row: ${row.bytes} bytes for ${row.count} threads (29 each + ${X.liveBytes(10)} of C5 unit B's live bitmap), ceiling ${row.ceiling}, enforced by ${row.enforced && row.enforced.by}, provisional`);
    const n0 = said0();
    await s.land(ACCT, range(10, 20)); await s.settled(ACCT);
    ok(s.counts(ACCT).rows === 10 && !!(await look(s, 'c15')) && said.slice(n0).some((l) => /ceiling/.test(l)), 'past the ceiling: the next generation is not built — the counts stay 10, the landed rows answer by key, said once');
    const NOCAP = anchored(STORE_SRC, '    if (!fits(X.bytesFor(A.gen.n + s.rows)))', '    if (false)', 'the ceiling');   // C5's follow: the bitmap's bytes asked too
    const sr = storeAt('m-red', { arraysMaxBytes: 29 * 15 }, storeCopy(NOCAP, 'no-cap')).start(); await sr.ready(ACCT, KNOWN); await sr.land(ACCT, range(0, 10)); await sr.settled(ACCT); await sr.land(ACCT, range(10, 20)); await sr.settled(ACCT);
    ok(sr.counts(ACCT).rows === 20, `RED (the ceiling cut, in a copy): the arrays grow past it (${sr.counts(ACCT).rows} threads, ${sr.cacheCensus()[0].bytes} bytes over ${sr.cacheCensus()[0].ceiling})`);
    // scan: the names blocks, every match live; the newest: from the ROWS, a lying head never believed
    const sn = storeAt('n').start(); await sn.ready(ACCT, KNOWN); await sn.land(ACCT, range(0, 6)); await sn.land(ACCT, range(6, 12)); await sn.settled(ACCT);
    const hits = await sn.scan(ACCT, 'made-up thread 1');
    sn.shadow(ACCT, 'c10');
    const hits2 = await sn.scan(ACCT, 'made-up thread 1');
    ok(hits.length === 3 && hits2.length === 2, `scan «made-up thread 1»: ${hits.length} live rows (c1, c10, c11), ${hits2.length} once c10 is hot`);
    const b1 = fs.readFileSync(segAt('n', 1)), h = JSON.parse(b1.subarray(0, 511).toString('utf8').replace(/ +$/, ''));
    const hb = Buffer.from(JSON.stringify({ ...h, maxAt: T0 + 999999000 })); const lie = Buffer.from(b1); lie.fill(0x20, 0, 511); hb.copy(lie, 0); fs.writeFileSync(segAt('n', 1), lie);
    const at = await sn.newest(ACCT);
    ok(at === T0, `the newest is the rows' own (${at === T0 ? 'c0' : at}), never a head's claim (${T0 + 999999000}: that segment's head lies, its parse refuses it)`);
  }
  console.log('C4a (主开发 r8567 / r8585): THE STORE\'s FOLLOW — the counts KEPT, the candidates from memory, the lines by ord one by one');
  {
    // (1) THE COUNTS KEPT: equal to the oracle's walk after landings, shadows (one twice) and two merges — and a count reads no flag byte
    const keptLeg = async (leg, mod = CS) => {
      const s = storeAt(leg, {}, mod).start();
      await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 30)); await s.settled(ACCT);
      s.shadow(ACCT, 'c3'); s.shadow(ACCT, 'c3'); s.shadow(ACCT, 'c7');
      await s.land(ACCT, [th(7, { title: 'Made-up thread 7, again' }), ...range(30, 40)]); await s.settled(ACCT);
      s.shadow(ACCT, 'c31');
      const real = X.counts; let walks = 0, kept = null;
      X.counts = (ix) => { walks++; return real(ix); };
      try { for (let k = 0; k < 1000; k++) kept = s.counts(ACCT); } finally { X.counts = real; }
      return { kept, oracle: X.counts(s.genOf(ACCT)), walks };
    };
    const WALK = anchored(STORE_SRC, '  function counts(acct) { const A = accts.get(acct); return A && A.gen && A.kept && !A.gone ? { ...A.kept } : null; }',
      '  function counts(acct) { const A = accts.get(acct); return A && A.gen && !A.gone ? X.counts(A.gen) : null; }', 'counts by a walk');
    const [kg, kr] = await Promise.all([keptLeg('c4a-kept'), keptLeg('c4a-kept-red', storeCopy(WALK, 'counts-walk'))]);
    ok(JSON.stringify(kg.kept) === JSON.stringify(kg.oracle) && kg.kept.live === 37 && kg.kept.dead === 1 && kg.kept.shadowed === 3 && kg.walks === 0,
      `the counts KEPT equal the walk's (${JSON.stringify(kg.kept)}) — 1000 counts asked, ${kg.walks} walks of the flags`);
    ok(kr.walks === 1000 && JSON.stringify(kr.kept) === JSON.stringify(kg.oracle), `RED (today's count, a walk each ask, in a copy): 1000 counts asked, ${kr.walks} walks of every flag byte`);

    // (2) THE CANDIDATES FROM MEMORY: no await, no read — null while the account is not read; after a cursor, by time
    const s = storeAt('c4a-cand').start();
    const before = s.candidates(ACCT, null, 5);
    await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 12)); await s.settled(ACCT);
    s.shadow(ACCT, 'c1');
    const calls0 = s.stats().calls, c = s.candidates(ACCT, null, 4), c2 = s.candidates(ACCT, { lastAt: T0 - 4000, key: `${ACCT}/c4` }, 3);
    const ids = (cc) => cc.ords.map((o) => o.lastAt);
    ok(before === null && c && s.stats().calls === calls0 && JSON.stringify(ids(c)) === JSON.stringify([T0, T0 - 2000, T0 - 3000, T0 - 4000]) && JSON.stringify(ids(c2)) === JSON.stringify([T0 - 4000, T0 - 5000, T0 - 6000, T0 - 7000]),
      `candidates from memory: null before the account is read; the newest four live (c1 hot, left out) ${JSON.stringify(ids(c).map((x) => (T0 - x) / 1000))}; after c4's time: the ties at the cursor's own time, then three older ${JSON.stringify(ids(c2).map((x) => (T0 - x) / 1000))} — no reader call`);

    // (3) THE LINES BY ORD, one by one: a segment whose file is gone costs its own lines only, counted — never the page
    await s.land(ACCT, range(12, 16)); await s.settled(ACCT);
    const all = s.candidates(ACCT, null, 20);
    fs.rmSync(segAt('c4a-cand', 1));   // the second segment's file gone after its build (damage made by hand)
    const r = await s.linesAt(ACCT, all.gen, all.ords.map((o) => o.ord));
    ok(r.rows.length === 11 && r.unread === 4 && r.rows.every((x) => x.key === `${ACCT}/${x.vendorId}` && /^Made-up thread/.test(x.title)) && said.some((l) => /each left out and counted/.test(l)),
      `the page's lines by ord: ${r.rows.length} answered, ${r.unread} of the missing segment left out and counted (said once) — the page stands`);
    const NOEACH = anchored(WORKER_SRC, '    const out = new Array(m.reads.length).fill(null), codes = m.each ?', '    m.each = false;\n    const out = new Array(m.reads.length).fill(null), codes = m.each ?', 'the lines one by one')   // C4b: rows' one open a segment — the copy answers no line on its own;
    const se = storeAt('c4a-cand-red', { workerPath: workerCopy(NOEACH, 'no-each') }).start();
    await se.ready(ACCT, KNOWN); await se.land(ACCT, range(0, 12)); await se.land(ACCT, range(12, 16)); await se.settled(ACCT);
    const alle = se.candidates(ACCT, null, 20);
    fs.rmSync(segAt('c4a-cand-red', 1));
    const re = await codeOf(se.linesAt(ACCT, alle.gen, alle.ords.map((o) => o.ord)));
    ok(re === 'archive-unreadable', `RED (the reader answering the page whole, in a copy): one missing file refuses the whole page «${re}»`);
  }

  console.log('C4b ⑩\'s law at the store (主开发 r9216): a thread shadowed by a hot birth never answers a scan');
  {
    const leg = async (tag, mod = CS) => {
      const s = storeAt(tag, {}, mod).start();
      await s.ready(ACCT, KNOWN); await s.land(ACCT, range(0, 7)); await s.settled(ACCT);
      s.shadow(ACCT, 'c3');   // a hot birth's net (channel-store's entry) shadows its older copy
      const r = await s.scanSteps(ACCT, 'made-up', { n: 100 });
      return r.rows.map((x) => x.row.key);
    };
    const keys = await leg('c4b-shadow');
    ok(keys.length === 6 && !keys.includes(`${ACCT}/c3`), `a scan over seven threads, c3 shadowed: ${keys.length} answer — never c3`, keys);
    const READS = anchored(STORE_SRC, '(gen.F[ord] & (X.SHADOWED | X.DEAD))', '(gen.F[ord] & X.DEAD)', 'a scan that reads a shadowed copy');
    const kr = await leg('c4b-shadow-red', storeCopy(READS, 'reads-shadowed'));
    ok(kr.length === 7 && kr.includes(`${ACCT}/c3`), `RED (a copy whose scan reads a shadowed copy): ${kr.length} answer, c3 among them — a hot thread's older copy shown beside it`, kr);
  }

  console.log('C4b r9038 MUST 2: a segment NOT READ ends the page at its top — the next page plans it again');
  {
    const leg = async (tag, mod = CS) => {
      const s = storeAt(tag, {}, mod).start();
      await s.ready(ACCT, KNOWN);
      for (const [a, b] of [[30, 40], [20, 30], [10, 20], [0, 10]]) { await s.land(ACCT, range(a, b)); await s.settled(ACCT); }   // the newest last
      const dir = coldOf(tag), names = fs.readdirSync(dir).filter((n) => /^seg-\d+\.vsc$/.test(n)).sort(), newest = path.join(dir, names[names.length - 1]);
      fs.renameSync(newest, newest + '.aside'); fs.mkdirSync(newest);   // a name that is no file: its read fails by its code (no verdict on the bytes)
      const p1 = await s.scanSteps(ACCT, 'made-up', { n: 100 });
      fs.rmdirSync(newest); fs.renameSync(newest + '.aside', newest);   // it reads again
      const p2 = p1.cut > -Infinity ? await s.scanSteps(ACCT, 'made-up', { n: 100, before: { lastAt: p1.cut, key: '' } }) : null;
      return { cut: p1.cut, unread: p1.unread, scanned1: p1.scanned, rows2: p2 ? p2.rows.length : null, state2: p2 && p2.state, torn: s.verdictOf ? (s.verdictOf(ACCT).torn || []).length : 0 };
    };
    const r = await leg('c4b-notread');
    ok(r.cut === T0 && r.unread === 1 && r.scanned1 === 0 && r.rows2 === 40 && r.state2 === 'done' && r.torn === 0,
      `the newest segment not read: the page cut at its top (${r.cut === T0 ? 'T0' : r.cut}), ${r.unread} counted, nothing below it read (${r.scanned1}); it reads again — the next page plans it: ${r.rows2} rows, «${r.state2}»; nothing marked torn`, r);
    const GOESON = anchored(STORE_SRC, "else if (r.code) { unread++; break; } else scanned++;", 'else if (r.code) unread++; else scanned++;', 'the scan that goes on past a segment not read');
    const rr = await leg('c4b-notread-red', storeCopy(GOESON, 'goes-on'));
    ok(rr.cut === -Infinity && rr.scanned1 === 3, `RED (a copy whose scan goes on past it, today's): the page not cut (${rr.cut}) — ${rr.scanned1} segments below read and shown, a deeper page would plan below the one not read, and its matches never come`, rr);
  }

  console.log('C4b r9038 (b): a segment marked torn stays counted in every later search');
  {
    const leg = async (tag, mod = CS) => {
      const s = storeAt(tag, {}, mod).start();
      await s.ready(ACCT, KNOWN);
      for (const [a, b] of [[20, 30], [10, 20], [0, 10]]) { await s.land(ACCT, range(a, b)); await s.settled(ACCT); }
      const dir = coldOf(tag), names = fs.readdirSync(dir).filter((n) => /^seg-\d+\.vsc$/.test(n)).sort();
      fs.rmSync(path.join(dir, names[1]));   // its file gone, its folder standing: torn when read
      const a = await s.scanSteps(ACCT, 'made-up', { n: 100 });
      const b = await s.scanSteps(ACCT, 'made-up', { n: 100 });
      return { first: { unread: a.unread, torn: a.torn, of: a.of }, second: { unread: b.unread, torn: b.torn, of: b.of } };
    };
    const r = await leg('c4b-torn-again');
    ok(r.first.torn === 1 && r.first.of === 3 && r.second.torn === 1 && r.second.unread === 1 && r.second.of === 3, `the first search: ${r.first.torn} torn of ${r.first.of}; the same words again: ${r.second.torn} torn, ${r.second.unread} not searched of ${r.second.of} — the same count, never less the second time`, r);
    const DROPS = anchored(STORE_SRC, "if (A.tornNow.has(s.seg)) torn++; else segs.push(", "if (A.tornNow.has(s.seg)) { } else segs.push(", 'a plan that leaves a torn segment out of the count');
    const rr = await leg('c4b-torn-again-red', storeCopy(DROPS, 'drops-torn'));
    ok(rr.second.torn === 0 && rr.second.of === 2, `RED (a copy whose plan leaves a torn segment out, today's): the second search counts ${rr.second.torn} torn of ${rr.second.of} — it says less than the first`, rr);
  }

  console.log('C4a (主开发 r8567 / r8393 D3): THE UNITS\' ORDER — only the all-mail walk (C2) starts the cold store, lands a segment or writes a record\'s archive');
  {
    // C2 (lane lg-providers, B-5ab4 unit 3, 主开发 r9356 (4)) edited these lists by hand when its switch landed: the engine's all-mail walk
    // is the ONE site of each — the start inside coldStartOwed alone (a person's press, or an archive that exists: a hub where nobody
    // pressed stays dark — test-channel-allmail-walk's dark leg reads it on a real engine), the landing in coldWalkLand alone, the record's
    // check in coldCheckTo alone (raised, never lowered)
    const files = [];
    const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const rel = `${d}/${e.name}`; if (e.isDirectory()) walk(rel); else if (/\.(c|m)?js$/.test(e.name)) files.push(rel); } };
    walk('src'); files.push('server.js');
    // B-5ab4's take-back (主开发 r13975, r13976 (1), round 316) adds TWO sites, each pinned in its ONE function below: a link of a kind
    // that takes back starts the store for its ONE listing of the manifests (the doors' orphanFor), and the record that takes an
    // archive back is written with that archive's check (channels-auth connectFromFlow)
    const RULES = [
      ['starts the cold store', [/\bcold\.start\(/, /createColdStore\([^)]*\)\s*\.start\(/, /\bcoldStore\.start\(/], ['src/server/channels-engine.js', 'src/server/channels-cold-doors.js']],
      ['lands a segment', [/\bcold\.land\(/, /\bcoldStore\.land\(/], ['src/server/channels-engine.js']],
      ['writes a record\'s archive', [/\.archive\s*=\s*\{\s*next\b/, /\barchive\s*:\s*\{\s*next\b/, /\.archive\.(next|rows)\s*([+\-]?=[^=]|\+\+|--)/], ['src/server/channels-engine.js', 'src/server/channels-auth.js']],
    ];
    const strip = (src) => src.split('\n').map((l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l.replace(/\s\/\/ .*$/, ''))).join('\n');
    const sites = (texts) => RULES.map(([what, res, allowed]) => [what, Object.entries(texts).filter(([, t]) => res.some((re) => re.test(strip(t)))).map(([f]) => f).filter((f) => !allowed.includes(f))]);
    const texts = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]));
    const found = sites(texts);
    ok(files.length > 300 && found.every(([, f]) => f.length === 0), `over ${files.length} files of src/ and server.js: ${found.map(([w, f]) => `${w}: ${f.length ? f.join(' ') : 'none'}`).join(' · ')}`);
    const planted = { ...texts, 'src/routes/channels.js': texts['src/routes/channels.js'] + '\nstore.cold.start();\n', 'server.js': texts['server.js'] + '\nrec.archive = { next: 1, rows: 0 };\n', 'src/channel-store.js': texts['src/channel-store.js'] + '\nawait cold.land(id, rows);\n' };
    const pf = sites(planted);
    ok(pf[0][1].join() === 'src/routes/channels.js' && pf[1][1].join() === 'src/channel-store.js' && pf[2][1].join() === 'server.js', `RED (a start, a landing and an archive write planted, in the text): named by file — ${pf.filter(([, f]) => f.length).map(([w, f]) => `${w}: ${f.join(' ')}`).join(' · ')}`);
    // INSIDE the engine (the allowed file): each site in its ONE function — the start in coldStartOwed, the landing in coldWalkLand, the
    // record's check in coldCheckTo; a start planted in any other function of the engine is named
    const bodyOf = (src, head) => { const i = src.indexOf(head); if (i < 0) return ''; const j = src.indexOf('\n  }\n', i); return j < 0 ? '' : src.slice(i, j); };
    const inEngine = (src) => {
      const code = strip(src);
      const count = (re) => (code.match(new RegExp(re.source, 'g')) || []).length;
      const owed = strip(bodyOf(src, '  function coldStartOwed() {')), land = strip(bodyOf(src, '  async function coldWalkLand(rec) {')), check = strip(bodyOf(src, '  function coldCheckTo(r0, next, bytes = 0) {'));
      return { starts: count(/\bcold\.start\(/), startsOwed: count(/\bcold\.start\(/) === 1 && /\bcold\.start\(/.test(owed), lands: count(/\bcold\.land\(/) === 1 && /\bcold\.land\(/.test(land), archive: count(/\.archive\s*=\s*\{\s*next\b/) === 1 && /\.archive\s*=\s*\{\s*next\b/.test(check) && !/\barchive\s*:\s*\{\s*next\b/.test(code) };
    };
    const ENG_REL = 'src/server/channels-engine.js', ie = inEngine(texts[ENG_REL]);
    ok(ie.starts === 1 && ie.startsOwed && ie.lands && ie.archive, `the engine: ONE start of the cold store, inside coldStartOwed; ONE landing, inside coldWalkLand; ONE write of the record's check, inside coldCheckTo`, ie);
    // B-5ab4 round 316: the doors' ONE start, inside orphanFor (a link's listing); channels-auth's ONE archive write, inside connectFromFlow
    // (the record that takes an archive back) — a start or a write planted in any other function of those files is named
    const DOORS_REL = 'src/server/channels-cold-doors.js', AUTH_REL = 'src/server/channels-auth.js';
    const inFamily = (doors, auth) => {
      const dc = strip(doors), ac = strip(auth);
      const n = (code, re) => (code.match(new RegExp(re.source, 'g')) || []).length;
      const ofd = strip(bodyOf(doors, '  async function orphanFor(kind, identity, liveIds) {')), ofa = strip(bodyOf(auth, '  async function connectFromFlow(mod, b) {'));
      return { doorStart: n(dc, /\bcold\.start\(/) === 1 && /\bcold\.start\(/.test(ofd), authArchive: n(ac, /\.archive\s*=\s*\{\s*next\b/) === 1 && /\.archive\s*=\s*\{\s*next\b/.test(ofa) && !/\barchive\s*:\s*\{\s*next\b/.test(ac) };
    };
    const fam = inFamily(texts[DOORS_REL], texts[AUTH_REL]);
    ok(fam.doorStart && fam.authArchive, 'B-5ab4 round 316: the doors start the cold store ONCE, inside orphanFor (a link\'s one listing); channels-auth writes a record\'s archive ONCE, inside connectFromFlow (the take-back)', fam);
    const famRed = inFamily(texts[DOORS_REL].replace('  function coldReady(rec, { retry = false } = {}) {\n', '  function coldReady(rec, { retry = false } = {}) {\n    store.cold.start();\n'), texts[AUTH_REL].replace('  function newRecord(mod, { id = mod.kind, credentialKey = null } = {}) {\n', '  function newRecord(mod, { id = mod.kind, credentialKey = null } = {}) {\n    const z = {}; z.archive = { next: 1 };\n'));
    ok(!famRed.doorStart && !famRed.authArchive, 'RED (a start planted in the doors\' coldReady and an archive write in channels-auth\'s newRecord, in the text): both named', famRed);
    const strayStart = texts[ENG_REL].replace('  function coldWalkResume() {\n', '  function coldWalkResume() {\n    store.cold.start();\n');
    const ir = strayStart !== texts[ENG_REL] ? inEngine(strayStart) : null;
    ok(!!(ir && ir.starts === 2 && !ir.startsOwed), 'RED (a start planted at the boot\'s resume, outside coldStartOwed): named', ir);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map((s) => s.stop().catch(() => { })));
  try { Wr.stop(); } catch { }
}
report();
