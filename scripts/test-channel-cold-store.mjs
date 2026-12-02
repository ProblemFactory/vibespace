#!/usr/bin/env node
// test-channel-cold-store — B-f37d C1b (lane bl-scratch, 主开发 r6756 / r7257 / r7298): THE COLD ARCHIVE's STORE AND ITS READER, DARK.
// FAST, in-process: a scratch folder, the REAL store writer (its own thread) and the real reader thread; made-up threads only. Every
// whole state is made by the product's own landing (law 9); only DAMAGE is made by hand (a torn byte, a removed file, a newer
// build's version) — the states the verdicts exist for.
//   (a) a KILL at each step of the landing: a child that ends ITSELF hard at the marked step (this suite signals no other process) —
//       no thread lost, none counted twice; (b) a stray → its number burned, the burned list bounded; (c) a torn, a missing and a short
//       segment; (d) a foreign, an unparsed, a newer manifest (HELD), a missing one (LOST at the record's next), the record ahead
//       (listing owed); (e) a re-add with an equal, another and an unknown owner; (f) a read that fails marks nothing; (g) a purge with
//       a read in flight; (h) nothing of the archive on the main thread, nothing before start(); (i) the one-writer law and the five
//       laws; the reader's end; the buffers sized once; the memory census's row and its ceiling enforced; scan and the newest.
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
    const r1 = await codeOf(s.ready(ACCT)), r2 = await codeOf(s.land(ACCT, range(0, 3)));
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
      await s.ready(ACCT); await s.land(ACCT, range(0, 10)); await s.settled(ACCT);
      const c0 = s.counts(ACCT);
      s.shadow(ACCT, 'c3');
      await s.land(ACCT, [th(3, { title: 'Made-up thread 3, again' }), ...range(10, 15)]); await s.settled(ACCT);
      return { c0, c: s.counts(ACCT), l3: await look(s, 'c3'), l12: await look(s, 'c12') };
    };
    const g = await lawA(storeAt('i-a').start());
    ok(g.c0.rows === 10 && g.c0.live === 10 && g.c.rows === 16 && g.c.dead === 1 && g.c.shadowed === 1 && g.c.live === 14 && g.l3 === null && !!g.l12 && g.l12.title === 'Made-up thread 12',
      `the older copy dead, the newer one shadowed: ${JSON.stringify(g.c)}; c3 answers none (the hot index owns it), c12 «${g.l12 && g.l12.title}»`);
    const NO_A = anchored(STORE_SRC, '    for (const t of A.tail) if (t.seg === seg && A.hot.has(t.print)) X.shadow(gen, t.print);\n', '', 'law (a)');
    const r = await lawA(storeAt('i-a-red', {}, storeCopy(NO_A, 'no-a')).start());
    ok(r.c.live === 15 && !!(r.l3 && r.l3.title), `RED (law (a) cut, in a copy): the hot key comes back LIVE from the newer segment (live ${r.c.live}; c3 «${r.l3 && r.l3.title}»)`);
  }

  console.log('(i) THE ONE-WRITER LAW, (c) pages and counts never the tail, (d) a shadow set during a merge kept');
  {
    const lawD = async (leg, mod = CS, workerPath = undefined) => {
      let hook = null, inHold = null;
      const s = storeAt(leg, { holdMs: 250, ...(workerPath ? { workerPath } : {}), onStep: (st) => { if (st === 'merge-built' && hook) { const h = hook; hook = null; h(); } } }, mod).start();
      await s.ready(ACCT); await s.land(ACCT, range(0, 10)); await s.settled(ACCT);
      s.shadow(ACCT, 'c1');   // shadowed BEFORE the merge: the old generation holds it while the merge runs
      const g0 = s.genOf(ACCT), snap = ['H', 'A', 'O', 'K', 'T'].map((k) => Buffer.from(g0[k].buffer).toString('base64'));
      hook = () => {   // the reader has BUILT the new arrays (it read F then) and holds them: a shadow set now is after its read
        s.shadow(ACCT, 'c5');
        inHold = (async () => ({ counts: s.counts(ACCT), page: (await s.page(ACCT, null, 100)).rows.map((x) => x.vendorId), l20: await look(s, 'c20'), l1: await look(s, 'c1') }))();
      };
      await s.land(ACCT, range(20, 25)); await s.settled(ACCT);
      const during = inHold ? await inHold : null;
      const oldSame = ['H', 'A', 'O', 'K', 'T'].every((k, i) => Buffer.from(g0[k].buffer).toString('base64') === snap[i]);
      const g1 = s.genOf(ACCT);
      return { during, oldSame, g1, after: { counts: s.counts(ACCT), l5: await look(s, 'c5'), l1: await look(s, 'c1'), l20: await look(s, 'c20'), page: (await s.page(ACCT, null, 100)).rows.length } };
    };
    const g = await lawD('i-d');
    const d = g.during;
    ok(!!d && d.counts.rows === 10 && d.counts.live === 8 && d.page.length === 8 && !d.page.includes('c20') && !!d.l20 && d.l20.title === 'Made-up thread 20' && d.l1 === null,
      `(c) while the merge holds its arrays: counts and the page are the OLD generation's (${d && JSON.stringify(d.counts)}, ${d && d.page.length} rows, no c20) — a key landed answers from the tail (c20), the shadowed c1 none`);
    ok(g.after.counts.rows === 15 && g.after.counts.shadowed === 2 && g.after.counts.live === 13 && g.after.l5 === null && g.after.l1 === null && !!g.after.l20 && g.after.page === 13,
      `(d) after the swap: the shadow set DURING the merge stands (c5 none), the one before it carried (c1 none): ${JSON.stringify(g.after.counts)}, a page of ${g.after.page}`);
    ok(g.oldSame, 'THE ONE-WRITER LAW: the generation the reader posted is never written again — its H, A, O, K, T byte for byte the same after the merge that read it');
    const NO_D = anchored(STORE_SRC, '    if (A.sinceMerge) for (const pr of A.sinceMerge) X.shadow(gen, pr);\n', '', 'law (d)');
    const rd = await lawD('i-d-red', storeCopy(NO_D, 'no-d'));
    ok(!!(rd.after.l5 && rd.after.l5.title) && rd.after.counts.live === 14, `RED (law (d) cut, in a copy — the merge carries F as it read it, no re-shadow): the key shadowed during the merge comes BACK (c5 «${rd.after.l5 && rd.after.l5.title}», live ${rd.after.counts.live})`);
    const WRITES_F = anchored(WORKER_SRC, '    const gen = X.merge(m.gen, r.g, X.sharedAlloc);\n', '    m.gen.F.fill(0);\n    const gen = X.merge(m.gen, r.g, X.sharedAlloc);\n', 'the reader writing F');
    const rf = await lawD('i-f-red', CS, workerCopy(WRITES_F, 'writes-f'));
    ok(!!(rf.during && rf.during.l1 && rf.during.l1.title), `RED (the reader writing F, in a copy): while the merge runs the OLD generation loses its shadow — c1 answers «${rf.during && rf.during.l1 && rf.during.l1.title}» from the archive though the hot index holds it`);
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
    const LATE = anchored(STORE_SRC, '    A.gen = gen;\n    for (const t of A.tail)', '    A.tail = X.dropTail(A.tail, seg);\n    A.gen = gen;\n    for (const t of A.tail)', 'the drop first');
    ok(!oneTurn(LATE), 'RED (the tail dropped before the swap, in the text): named — a key between the two would be answered by neither');
    const api = Object.keys(storeAt('e').start());
    ok(!api.some((k) => /unshadow/i.test(k)) && !/A\.hot\.delete\(/.test(STORE_SRC) && (STORE_SRC.match(/hot = new Set\(\)/g) || []).length === 1 && /A\.hot = new Set\(\); A\.want = null;/.test(STORE_SRC),
      '(e) no unshadow: a hot print leaves only with its whole account (forgetAccount) — no verb, no delete');
  }

  console.log('(a) A KILL AT EACH STEP OF THE LANDING: no thread lost, none counted twice');
  {
    const CHILD = path.join(ROOT, 'kill-child.cjs');
    fs.writeFileSync(CHILD, [
      "'use strict';",
      "const path = require('path'), fs = require('fs');",
      "const [repo, dir, acct, n, killAt, cursorFile, storePath] = process.argv.slice(2);",
      "const SW = require(path.join(repo, 'src/store-writer.js')), CS = require(storePath);",
      "const W = SW.create({ log: { warn() {}, log() {}, error() {} } });",
      "const die = (st) => { if (st === killAt) process.kill(process.pid, 'SIGKILL'); };   // the child ends ITSELF, hard, at its marked step",
      "const s = CS.createColdStore({ dir, writer: W, segOf: (a) => a, log: { warn() {} }, onStep: die }).start();",
      "const cur = fs.existsSync(cursorFile) ? Number(fs.readFileSync(cursorFile, 'utf8')) : 0;",
      "s.ready(acct).then(async () => {",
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
      await s.ready(ACCT); await s.settled(ACCT);
      const mp = path.join(dir, ACCT, 'cold', 'manifest.json'), m = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp, 'utf8')) : { segs: [], burned: [] };
      const found = (await Promise.all(range(0, 20).map((t) => look(s, t.id)))).filter((x) => x && x.title).length;
      return { r1, r2, r3, c: s.counts(ACCT), m, found, cursor: fs.existsSync(cur) ? fs.readFileSync(cur, 'utf8') : null };
    };
    const legs = await Promise.all(Object.keys(STEPS).map((K) => legOf(K)));
    Object.keys(STEPS).forEach((K, i) => {
      const g = legs[i], want = STEPS[K];
      ok(g.r1.signal === 'SIGKILL' && g.r2.code === 0 && g.r3.code === 0 && g.cursor === '20' && g.c.live === 20 && g.found === 20 && g.m.segs.map((x) => x.seg).join() === want.segs && g.m.burned.join() === want.burned,
        `killed at «${K}»: every one of the 20 threads answers once (${JSON.stringify(g.c)}), the manifest holds ${g.m.segs.map((x) => x.seg).join(', ')}, burned [${g.m.burned.join(', ')}] (${g.r1.signal || g.r1.code}${g.r2.err ? ' · ' + g.r2.err : ''})`);
    });
    // RED: the manifest step cut (a copy that never names its segment) — the caller moved its cursor on a landing no manifest holds
    const NO_MAN = anchored(STORE_SRC, '    const ok = await writeManifest(A);\n    if (A.gone) throw goneErr();\n    if (!ok) { A.owed = true;', '    const ok = true;\n    if (A.gone) throw goneErr();\n    if (!ok) { A.owed = true;', 'the manifest step');
    const red = await legOf('cursor', MC.write(STORE_REL, NO_MAN, 'no-manifest'), 'red');
    ok(Number(red.cursor) >= 20 && red.c.live < 20, `RED (the manifest step cut, in a copy): the caller's cursor says ${red.cursor} while the archive answers ${red.c.live} — the landed threads are LOST`);
  }

  console.log('(b) A STRAY: its number burned, never written over, never read; the burned list bounded');
  {
    const s = storeAt('b').start(); await s.ready(ACCT);
    fs.mkdirSync(coldOf('b'), { recursive: true });
    const stray = F.build([th(90)], { acct: ACCT, owner: null, seg: 0, landedAt: T0, sum });   // the product's own bytes, left unlisted by a kill
    fs.writeFileSync(segAt('b', 0), stray);
    const r = await s.land(ACCT, range(0, 5)); await s.settled(ACCT);
    ok(r.seg === 1 && r.burned.join() === '0' && manOf('b').burned.join() === '0' && fs.readFileSync(segAt('b', 0)).equals(Buffer.from(stray)) && s.counts(ACCT).live === 5 && (await look(s, 'c90')) === null,
      `a stray at the next name: landed at ${r.seg}, burned [${r.burned}] — the stray's bytes untouched and never read (its thread answers none)`);
    const NO_BURN = anchored(STORE_SRC, "      if (why && why.code === 'EEXIST') { burned.push(n); n++; continue; }", '', 'the burn');
    const rb = storeAt('b-red', {}, storeCopy(NO_BURN, 'no-burn')).start(); await rb.ready(ACCT);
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
    const s = storeAt('c').start(); await s.ready(ACCT);
    for (const k of [0, 1, 2, 3]) await s.land(ACCT, range(k * 5, k * 5 + 5));
    await s.settled(ACCT);
    const b0 = fs.readFileSync(segAt('c', 0)); b0[b0.length - 5] ^= 0x01; fs.writeFileSync(segAt('c', 0), b0);
    fs.rmSync(segAt('c', 1));
    const b2 = fs.readFileSync(segAt('c', 2)); fs.writeFileSync(segAt('c', 2), b2.subarray(0, b2.length - 7));
    // FIRST the RED (before the right store writes the torn marks): a torn segment taken for a failed read, in a copy
    const THROWS = anchored(WORKER_SRC, "  } catch (e) { if (e && e.reason) return { torn: { seg: s.seg, reason: e.reason } }; throw e; }", '  } catch (e) { throw e; }', 'the torn verdict');
    const rs = storeAt('c', { workerPath: workerCopy(THROWS, 'torn-throws') }).start();
    const rc = await codeOf(rs.ready(ACCT));
    // then a second store over the same folder, with the real reader
    const tornOf = async (leg, mod = CS) => { const s2 = storeAt(leg, {}, mod).start(); return { s2, v: await codeOf(s2.ready(ACCT).then((v) => { s2._v = v; })) }; };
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
    const so = storeAt('d-made').start(); await so.ready('acct-other'); await so.land('acct-other', range(0, 2)); await so.settled('acct-other');
    const plantFrom = (leg) => { fs.mkdirSync(path.dirname(coldOf(leg)), { recursive: true }); fs.cpSync(coldOf('d-made', 'acct-other'), coldOf(leg), { recursive: true }); };
    plantFrom('d-foreign');
    const damage = { 'd-unparsed': (t) => t.slice(0, 20), 'd-newer': (t) => t.replace('"v":1,', '"v":2,'), 'd-shape': (t) => t.replace('"segs":[', '"segs":"x","was":[') };
    for (const leg of Object.keys(damage)) { plantFrom(leg); const p = manPath(leg); fs.writeFileSync(p, damage[leg](fs.readFileSync(p, 'utf8').replace('"acct":"acct-other"', `"acct":"${ACCT}"`))); }
    for (const [leg, why] of [['d-foreign', /another account/], ['d-unparsed', /does not parse/], ['d-newer', /newer version/], ['d-shape', /another shape/]]) {
      const before = fs.readFileSync(manPath(leg)), names = fs.readdirSync(coldOf(leg)).sort().join();
      const s = storeAt(leg).start(); const v = await s.ready(ACCT); const l = await codeOf(s.land(ACCT, range(0, 2)));
      ok(v.verdict && v.verdict.kind === 'held' && why.test(v.verdict.why) && l === 'cold-held' && s.counts(ACCT) === null && fs.readFileSync(manPath(leg)).equals(before) && fs.readdirSync(coldOf(leg)).sort().join() === names,
        `${leg.slice(2)}: HELD («${v.verdict && v.verdict.why}»), a landing «${l}», nothing counted, nothing deleted or rewritten`);
    }
    // LOST: the product's archive of three segments, its manifest gone; the record's check says next = 3
    const s = storeAt('d-lost').start(); await s.ready(ACCT); for (const k of [0, 1, 2]) await s.land(ACCT, range(k * 3, k * 3 + 3)); await s.settled(ACCT);
    fs.rmSync(manPath('d-lost'));
    const olds = [0, 1, 2].map((n) => fs.readFileSync(segAt('d-lost', n)));
    const lostLeg = async (leg, mod = CS) => { const s2 = storeAt(leg, {}, mod).start(); const v = await s2.ready(ACCT, { check: { next: 3 } }); const r = await s2.land(ACCT, range(50, 52)); return { v, r }; };
    const g = await lostLeg('d-lost');
    ok(g.v.verdict && g.v.verdict.kind === 'lost' && g.r.seg === 3 && g.r.burned.length === 0 && manOf('d-lost').next === 4 && [0, 1, 2].every((n) => fs.readFileSync(segAt('d-lost', n)).equals(olds[n])),
      `LOST: a new manifest at the record's next — the landing takes 3 at once, burned none, the three old segments never written over («${g.v.verdict && g.v.verdict.why}»)`);
    fs.rmSync(manPath('d-lost')); fs.rmSync(segAt('d-lost', 3));
    const AT0 = anchored(STORE_SRC, '        A.manifest = fresh(A, checkNext); A.want = A.manifest;\n', '        A.manifest = fresh(A, 0); A.want = A.manifest;\n', 'the lost manifest\'s next');
    const gr = await lostLeg('d-lost', storeCopy(AT0, 'lost-at-0'));
    ok(gr.r.burned.join() === '0,1,2', `RED (the new manifest at 0, in a copy): the landing walks over every old name first (burned [${gr.r.burned}])`);
    // listing owed: the record ahead of the manifest
    const so2 = storeAt('d-tail').start(); await so2.ready(ACCT); await so2.land(ACCT, range(0, 2)); await so2.settled(ACCT);
    const n0 = said0();
    const st = storeAt('d-tail').start(); const vt = await st.ready(ACCT, { check: { next: 5 } });
    ok(vt.listingOwed === true && vt.verdict === null && st.counts(ACCT).live === 2 && said.slice(n0).some((l) => /listing owed again/.test(l)), 'the record ahead of its manifest (5 > 1): «listing owed again», said — the archive read as it stands');
  }

  console.log('(e) A RE-ADD: an equal owner, the same owner at another link (ADOPTABLE), another owner and an unknown one (HELD)');
  {
    const OWN = '0123456789abcdef', OTHER = 'fedcba9876543210';
    const made = async (leg, owner, linkedAt) => { const s = storeAt(leg).start(); await s.ready(ACCT, { owner, linkedAt }); await s.land(ACCT, range(0, 3)); await s.settled(ACCT); };
    const readd = async (leg, owner, linkedAt, mod = CS) => { const s = storeAt(leg, {}, mod).start(); const v = await s.ready(ACCT, { owner, linkedAt }); return { v, c: s.counts(ACCT), l: await codeOf(s.land(ACCT, range(5, 6))) }; };
    await made('e-1', OWN, 1); await made('e-2', OWN, 1); await made('e-3', OWN, 1); await made('e-4', null, 1);
    const eq = await readd('e-1', OWN, 1), ad = await readd('e-2', OWN, 2), ot = await readd('e-3', OTHER, 2), un = await readd('e-4', OWN, 2);
    ok(eq.v.verdict === null && eq.c.live === 3 && eq.l === 'answered', 'the same owner at the same link: its archive, counted and landed on');
    ok(ad.v.verdict && ad.v.verdict.kind === 'adoptable' && ad.c === null && ad.l === 'cold-adoptable', `the same owner at another link: ADOPTABLE — not counted until the switch, a landing «${ad.l}»`);
    ok(ot.v.verdict && ot.v.verdict.kind === 'held' && ot.c === null && ot.l === 'cold-held', `another owner: HELD («${ot.l}»)`);
    ok(un.v.verdict && un.v.verdict.kind === 'held' && un.c === null, 'an archive whose owner is not known: HELD — an unknown identity never equals');
    const ANY = anchored(STORE_SRC, '        if (m.owner !== null && A.owner !== null && m.owner === A.owner) A.verdict', '        if (true) A.verdict', 'the owner\'s equality');
    const otr = await readd('e-3', OTHER, 3, storeCopy(ANY, 'any-owner'));
    ok(otr.v.verdict && otr.v.verdict.kind === 'adoptable', 'RED (the owner\'s equality cut, in a copy): ANOTHER owner\'s archive is offered for adoption');
  }

  console.log('(f) A READ THAT FAILS IS NO ANSWER: nothing marked; the next need asks again');
  {
    const s = storeAt('f').start(); await s.ready(ACCT); await s.land(ACCT, range(0, 5)); await s.land(ACCT, range(5, 10)); await s.settled(ACCT);
    const f1 = segAt('f', 1), keep = fs.readFileSync(f1);
    fs.rmSync(f1); fs.mkdirSync(f1);   // where a segment stands, a FOLDER: its read fails (EISDIR) — neither missing nor short
    const s2 = storeAt('f').start();
    const r = await codeOf(s2.ready(ACCT)), k = await codeOf(s.lookup(ACCT, 'c7'));
    ok(r === 'archive-unreadable' && k === 'archive-unreadable' && manOf('f').torn.length === 0 && s2.verdictOf(ACCT).verdict === null,
      `a build and a keyed read that could not read: «${r}», «${k}» (503) — nothing marked torn, no verdict`);
    fs.rmdirSync(f1); fs.writeFileSync(f1, keep);
    await s2.ready(ACCT); await s2.settled(ACCT);
    ok(s2.counts(ACCT).live === 10 && !!(await look(s2, 'c7')), 'the file back: the next need asks again and answers whole');
    const MARKS = anchored(WORKER_SRC, "if (e && (e.code === 'ENOENT' || e.code === 'ESHORT')) return", 'if (e) return', 'a failed read taken for a torn one');
    fs.rmSync(f1); fs.mkdirSync(f1);
    const s3 = storeAt('f', { workerPath: workerCopy(MARKS, 'marks') }).start(); await codeOf(s3.ready(ACCT));
    ok(manOf('f').torn.some((t) => t.seg === 1), 'RED (any failed read taken for a torn segment, in a copy): a passing failure MARKS the segment torn in the manifest — its threads out of every count for good');
    fs.rmdirSync(f1); fs.writeFileSync(f1, keep);
  }

  console.log('(g) A PURGE WITH A READ IN FLIGHT: the reader awaited, nothing of the archive left, no descriptor open');
  {
    const purge = async (leg, mod = CS) => {
      const s = storeAt(leg, { holdMs: 400 }, mod).start(); await s.ready(ACCT); await s.land(ACCT, range(0, 5));   // its merge now holds 400 ms in the reader
      await sleep(60);
      const land2 = s.land(ACCT, range(5, 8)).then(() => 'landed', (e) => e.code);
      const t0 = Date.now(); const r = await s.forgetAccount(ACCT); const ms = Date.now() - t0;
      const l2 = await land2;
      const own = path.join(ROOT, leg, safeSeg(ACCT));
      for (let k = 0; k < 100 && Wr.stats().some((x) => x.inflight && String(x.file || '').startsWith(own + path.sep)); k++) await sleep(20);
      fs.rmSync(own, { recursive: true, force: true });   // the purge's own removal, after its head
      await sleep(150);
      return { r, ms, l2, left: fs.existsSync(own), c: s.counts(ACCT) };
    };
    const g = await purge('g');
    ok(g.r.forgotten === true && g.r.open === 0 && g.ms >= 150 && g.l2 === 'cold-gone' && !g.left && g.c === null,
      `the forget waited ${g.ms} ms for the read in flight (no descriptor open after it); a landing after it «${g.l2}»; the folder gone and not made again`);
    const NOWAIT = anchored(STORE_SRC, "    if (!worker) return Promise.resolve({ forgotten: true, open: 0 });\n    return call('forget', { dir: folder })", "    if (true) return Promise.resolve({ forgotten: true, open: 0 });\n    return call('forget', { dir: folder })", 'the awaited forget');
    const gr = await purge('g-red', storeCopy(NOWAIT, 'no-wait'));
    ok(gr.ms < 50, `RED (the reader not awaited, in a copy): the purge's head answers in ${gr.ms} ms while the reader still reads the folder`);
  }

  console.log('THE READER\'s END (r7298 (3)): a stop during a merge never hangs; a reader that dies in a merge leaves the OLD generation, said; the next build clean');
  {
    const s = storeAt('r1', { holdMs: 3000 }).start(); await s.ready(ACCT); await s.land(ACCT, range(0, 3)); await sleep(50);
    const t0 = Date.now(); await s.stop(); const ms = Date.now() - t0;
    ok(ms < 1000 && !s.stats().reader, `a stop while a merge holds for 3 s ends the reader through its own handle in ${ms} ms`);
    const DIES = anchored(WORKER_SRC, '    const gen = X.merge(m.gen, r.g, X.sharedAlloc);\n', '    if (m.seg.seg === 1) process.exit(3);\n    const gen = X.merge(m.gen, r.g, X.sharedAlloc);\n', 'a reader that dies in a merge');
    const s2 = storeAt('r2', { workerPath: workerCopy(DIES, 'dies') }).start(); await s2.ready(ACCT);
    await s2.land(ACCT, range(0, 4)); await s2.settled(ACCT);
    const n0 = said0();
    await s2.land(ACCT, range(4, 8)); await s2.settled(ACCT);
    const c = s2.counts(ACCT), l5 = await look(s2, 'c5');
    ok(c.rows === 4 && !!l5 && !!l5.title && said.slice(n0).some((l) => /merge did not finish \(cold-reader-ended\)/.test(l)),
      `the reader died in the second merge: the OLD generation stays (${JSON.stringify(c)}), the landed rows still answer by key from the tail, said by name`);
    const s3 = storeAt('r2').start(); await s3.ready(ACCT); await s3.settled(ACCT);
    ok(s3.counts(ACCT).live === 8, 'the next build starts clean: a fresh read holds both segments (8)');
  }

  console.log('THE MEMORY CENSUS\'s ROW (r7298 (2)) and its ceiling ENFORCED; scan; the newest proven by the rows');
  {
    const s = storeAt('m', { arraysMaxBytes: 29 * 15 }).start(); await s.ready(ACCT); await s.land(ACCT, range(0, 10)); await s.settled(ACCT);
    const row = s.cacheCensus()[0];
    ok(row.name === 'channel cold arrays' && row.bytes === 290 && row.count === 10 && row.kind === 'arraybuffers' && row.ceiling === 435 && row.enforced && row.enforced.by[0] === 'src/channel-cold-store.js#mergeNext' && /PROVISIONAL/.test(row.basis) && row.over === false,
      `the row: ${row.bytes} bytes for ${row.count} threads (29 each), ceiling ${row.ceiling}, enforced by ${row.enforced && row.enforced.by}, provisional`);
    const n0 = said0();
    await s.land(ACCT, range(10, 20)); await s.settled(ACCT);
    ok(s.counts(ACCT).rows === 10 && !!(await look(s, 'c15')) && said.slice(n0).some((l) => /ceiling/.test(l)), 'past the ceiling: the next generation is not built — the counts stay 10, the landed rows answer by key, said once');
    const NOCAP = anchored(STORE_SRC, '    if (X.bytesOf(A.gen) + (A.gen.n + s.rows) * X.BYTES_PER_THREAD > arraysMaxBytes)', '    if (false)', 'the ceiling');
    const sr = storeAt('m-red', { arraysMaxBytes: 29 * 15 }, storeCopy(NOCAP, 'no-cap')).start(); await sr.ready(ACCT); await sr.land(ACCT, range(0, 10)); await sr.settled(ACCT); await sr.land(ACCT, range(10, 20)); await sr.settled(ACCT);
    ok(sr.counts(ACCT).rows === 20, `RED (the ceiling cut, in a copy): the arrays grow past it (${sr.counts(ACCT).rows} threads, ${sr.cacheCensus()[0].bytes} bytes over ${sr.cacheCensus()[0].ceiling})`);
    // scan: the names blocks, every match live; the newest: from the ROWS, a lying head never believed
    const sn = storeAt('n').start(); await sn.ready(ACCT); await sn.land(ACCT, range(0, 6)); await sn.land(ACCT, range(6, 12)); await sn.settled(ACCT);
    const hits = await sn.scan(ACCT, 'made-up thread 1');
    sn.shadow(ACCT, 'c10');
    const hits2 = await sn.scan(ACCT, 'made-up thread 1');
    ok(hits.length === 3 && hits2.length === 2, `scan «made-up thread 1»: ${hits.length} live rows (c1, c10, c11), ${hits2.length} once c10 is hot`);
    const b1 = fs.readFileSync(segAt('n', 1)), h = JSON.parse(b1.subarray(0, 511).toString('utf8').replace(/ +$/, ''));
    const hb = Buffer.from(JSON.stringify({ ...h, maxAt: T0 + 999999000 })); const lie = Buffer.from(b1); lie.fill(0x20, 0, 511); hb.copy(lie, 0); fs.writeFileSync(segAt('n', 1), lie);
    const at = await sn.newest(ACCT);
    ok(at === T0, `the newest is the rows' own (${at === T0 ? 'c0' : at}), never a head's claim (${T0 + 999999000}: that segment's head lies, its parse refuses it)`);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map((s) => s.stop().catch(() => { })));
  try { Wr.stop(); } catch { }
}
report();
