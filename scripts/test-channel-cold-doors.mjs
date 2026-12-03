#!/usr/bin/env node
// test-channel-cold-doors — B-f37d C3 (lane hub-loop-stalls, 主开发 r8138 / r8393 / r8399): THE PROMOTE DOORS. FAST, in-process: the
// real channels engine over its poll fake (VIBESPACE_CHANNELS_FAKE), the REAL router (src/routes/channels.js) on a loopback port, the
// real cold store (C1b) started by the suite (C2 starts it in the product). Made-up threads only; the archive is LANDED by the store's
// own land() — the record's check (rec.archive) and identity are set by hand, standing in for the walk's record write (C2) and consent.
//   ① DARK: a record with no archive — the open answers as the release does (404 for an unknown key), no await, no read
//   ② THE OPEN of a cold thread: born durable from its line (readAt the record's linkedAt, no listedAt, app absent, tracked absent),
//      the open answers 200, the pages are told. RED: the open route without its door — «No such conversation» for a thread on disk
//   ③ THE 29 ROUTES' CLASSES: 27 carry the door, touches and around none (they need no row); around of a cold key births nothing
//   ④ A RESTART (must 1): the account's shadow pass after its ready — the promoted thread counted once. RED: no pass, counted twice
//   ⑤ THE GATE IS A FACT OF THE KEY (D2): a second door during the first one's durable wait waits too. RED: hot-first passes it
//   ⑥ A BIRTH THAT DID NOT LAND: refused by the door's own name («nothing was sent or changed»); landed, the next ask passes
//   ⑦ THE AGENTS: no reach — the uniform not-found at once, no read, no birth; reach — the thread born. RED: the line read first
//   ⑧ AN ARCHIVE NOT READ (must 4, r8399): pending holds (named «cannot say»), FAILED runs hot-only (named false, born counted). RED:
//      a failed archive treated as pending holds the new mail
//   ⑨ THE REMOVAL (must 2): the store's memory of the account dropped, the disk untouched. RED: no forget — the memory stands
//   ⑩ THE LISTING DOOR: a forced pass lists a thread whose cold copy stands — born from its line, listed for its send row. RED: born bare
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
const MC = mutantCopies('channel-cold-doors', REPO);
const ROOT = scratchDir('channel-cold-doors');
const express = require('express');
const CD = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
const DOORS_REL = 'src/server/channels-cold-doors.js', ROUTES_REL = 'src/routes/channels.js';
const DOORS_SRC = fs.readFileSync(path.join(REPO, DOORS_REL), 'utf8'), ROUTES_SRC = fs.readFileSync(path.join(REPO, ROUTES_REL), 'utf8');
const quiet = { log() {}, warn() {}, error() {}, info() {} };
const A = 'fake-poll', T0 = 1700000000000, N = 10, OWN_ID = { email: 'userl@example.invalid' };
const th = (i) => ({ id: `arch_${i}`, title: `Made-up archived thread ${i}`, participants: 'userL, userW', lastAt: T0 - 86400e3 - i * 1000 });
const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' };
const stores = [], servers = [];

/** an engine over its own data folder, the cold store started; `archive`: land N threads and say so in the record */
async function world(tag, { archive = true, eng = null } = {}) {
  const ENG = eng || require(path.join(REPO, 'src/server/channels-engine.js'));
  const dataDir = path.join(ROOT, tag);
  const sent = [];
  const e = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: (m) => { sent.push(m); }, now: () => T0, log: quiet, censusTimer: () => ({ cancel() {} }),
    liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }] });
  stores.push(e);
  const rec = () => e.adapterRecords().adapters.find((r) => r.id === A);
  await e.store.adapters.update(() => { const r = rec(); r.identity = { ...OWN_ID }; r.linkedAt = T0; });
  e.store.cold.start();
  if (archive && !(rec().archive)) {
    await e.store.cold.ready(A, { owner: CD.ownerOf(rec()), linkedAt: T0 });
    await e.store.cold.land(A, Array.from({ length: N }, (_, i) => th(i)));
    await e.store.cold.settled(A);
    await e.store.adapters.update(() => { rec().archive = { next: 1, rows: N }; });
  }
  return { e, rec, sent, dataDir };
}
async function serve(e, routes = require(path.join(REPO, ROUTES_REL))) {
  routes.setup({ getEngine: () => e });
  const app = express(); app.use(express.json()); app.use(routes.router);
  const s = await new Promise((z) => { const x = app.listen(0, '127.0.0.1', () => z(x)); }); servers.push(s);
  const base = `http://127.0.0.1:${s.address().port}`;
  return async (method, url) => { const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' } }); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, body: j }; };
}
const keyOf = (id) => `${A}/${id}`;

try {
  console.log('① DARK: a record with no archive — the release\'s road, no await, no read');
  {
    const w = await world('dark', { archive: false });
    const call = await serve(w.e);
    let reads = 0; const real = w.e.store.cold.lookup; w.e.store.cold.lookup = (...a) => { reads++; return real(...a); };
    const r = await call('GET', `/api/channels/${A}/arch_1`);
    ok(r.status === 404 && /No such conversation/.test((r.body && r.body.error) || '') && reads === 0 && !w.e.store.index.has(keyOf('arch_1')),
      `no archive in the record: the open of an unknown key answers today's 404 («${r.body && r.body.error}»), no cold read (${reads}), no birth`);
  }

  console.log('② THE OPEN of a cold thread, and ③ the 29 routes\' classes');
  const W = await world('main');
  const call = await serve(W.e);
  {
    const n0 = W.sent.length;
    const r = await call('GET', `/api/channels/${A}/arch_1`);
    const en = W.e.store.index.live()[keyOf('arch_1')] || null;
    ok(r.status === 200 && !!en && en.title === 'Made-up archived thread 1' && en.named === true && en.readAt === T0 && !('listedAt' in en) && !('app' in en) && !('tracked' in en) && W.e.store.index.landed(keyOf('arch_1')),
      `the open of an archived thread: 200, born from its line (title «${en && en.title}», readAt the record's linkedAt, no listedAt, no app, no tracked), its line on disk`);
    ok(W.sent.slice(n0).some((m) => m && m.type === 'channels-updated' && JSON.stringify(m).includes('arch_1')), '(e) the open pages are told of the birth, by its key');
    const r2 = await call('GET', `/api/channels/${A}/arch_1`);
    ok(r2.status === 200 && W.e.coldDoors.stats().inflight === 0, 'the next open is the hot road (nothing left in flight)');
    // RED: the open route without its door
    const NODOOR = anchored(ROUTES_SRC, "router.get('/api/channels/:adapterId/:convId', needsRow, ", "router.get('/api/channels/:adapterId/:convId', ", 'the open\'s door');
    const callR = await serve(W.e, MC.load(ROUTES_REL, NODOOR, 'no-door'));
    const rr = await callR('GET', `/api/channels/${A}/arch_2`);
    ok(rr.status === 404 && /No such conversation/.test((rr.body && rr.body.error) || ''), `RED (the open without its door, in a copy): a thread on disk answers «${rr.body && rr.body.error}»`);
    // ③ the classes: 27 routes carry the door, touches and around none
    const lines = ROUTES_SRC.split('\n').filter((l) => /^router\.(get|post|put|delete)\('\/api\/channels\/:adapterId\/:convId/.test(l));
    const door = lines.filter((l) => l.includes("', needsRow, ")), none = lines.filter((l) => !l.includes("', needsRow, ")).map((l) => /'([^']+)'/.exec(l)[1]);
    ok(lines.length === 29 && door.length === 27 && none.join() === '/api/channels/:adapterId/:convId/touches,/api/channels/:adapterId/:convId/around',
      `the 29 routes classed: ${door.length} need the row (the door), ${none.length} need none (${none.map((p) => p.split('/').pop()).join(', ')})`);
    const planted = ROUTES_SRC + "\nrouter.get('/api/channels/:adapterId/:convId/planted', (req, res) => res.end());\n";
    const pl = planted.split('\n').filter((l) => /^router\.(get|post|put|delete)\('\/api\/channels\/:adapterId\/:convId/.test(l));
    ok(pl.length === 30 && pl.filter((l) => !l.includes("', needsRow, ")).length === 3, 'CONTROL: a planted 30th route with no class is seen (three without the door)');
    await call('GET', `/api/channels/${A}/arch_3/around?msg=m1`);
    ok(!W.e.store.index.has(keyOf('arch_3')), 'around of a cold key births nothing (its own law: nothing stored)');
  }

  console.log('⑤ THE GATE IS A FACT OF THE KEY — and ⑥ a birth that did not land');
  {
    const two = async (mod) => {
      const d = mod.create({ store: W.e.store, adapterRecords: W.e.adapterRecords, notify: () => {}, log: quiet }).coldDoors;
      const realDurable = W.e.store.index.durable;
      let release; const held = new Promise((z) => { release = z; });
      W.e.store.index.durable = async (...a) => { await held; return realDurable(...a); };
      const order = [];
      const id = mod === CD ? 'arch_4' : 'arch_5';
      const p1 = d.gate(W.rec(), id).then((r) => { order.push(`first:${r.ok}`); });
      await new Promise((z) => setTimeout(z, 30));   // the first birth is in memory, its line awaited
      const hotNow = W.e.store.index.has(keyOf(id));
      const p2 = d.gate(W.rec(), id).then((r) => { order.push(`second:${r.ok}:${W.e.store.index.landed(keyOf(id))}`); });
      await new Promise((z) => setTimeout(z, 30));
      const before = order.slice();
      release(); await Promise.all([p1, p2]);
      W.e.store.index.durable = realDurable;
      return { hotNow, before, order };
    };
    const g = await two(CD);
    ok(g.hotNow && g.before.length === 0 && g.order.includes('second:true:true'), `a second door during the first one's durable wait WAITS (nothing answered before the line: ${JSON.stringify(g.before)}; then ${g.order.join(', ')})`);
    const HOTFIRST = anchored(DOORS_SRC, "    const f = await inFlight(key);\n    if (f) return f;\n    if (store.index.has(key)) return { ok: true };\n    const st = await coldReady(rec, { retry: true });\n",
      "    if (store.index.has(key)) return { ok: true };\n    const f = await inFlight(key);\n    if (f) return f;\n    const st = await coldReady(rec, { retry: true });\n", 'hot first');
    const r = await two(MC.load(DOORS_REL, HOTFIRST, 'hot-first'));
    ok(r.before.some((x) => /^second:true:false/.test(x)), `RED (hot first, in a copy): the second door passes before the birth is on disk (${JSON.stringify(r.before)})`);
    // ⑥ the journal does not take the line
    const d = W.e.coldDoors, realDurable = W.e.store.index.durable;
    W.e.store.index.durable = async () => false;
    const f1 = await d.gate(W.rec(), 'arch_6');
    W.e.store.index.durable = realDurable;
    const f2 = await d.gate(W.rec(), 'arch_6');
    ok(!f1.ok && f1.code === 'not-durable' && /nothing was sent or changed/.test(f1.error) && f2.ok === true && W.e.store.index.landed(keyOf('arch_6')),
      `a birth not on disk: refused by the door's own name («${f1.error}»), never the index's «Saved»; once landed the next ask passes`);
  }

  console.log('⑦ THE AGENTS: reach first — no wait, no read, no birth for an agent the account cannot reach');
  {
    let reads = 0; const real = W.e.store.cold.lookup; W.e.store.cold.lookup = (...a) => { reads++; return real(...a); };
    const r0 = await W.e.coldDoors.forAgent(AG, A, 'arch_7');
    ok(r0.ok === true && r0.unknown === true && reads === 0 && !W.e.store.index.has(keyOf('arch_7')), `no reach on the account, no rule, no grant: the uniform not-found at once (no read: ${reads}), no birth`);
    const ga = await W.e.setGrain(A, { kind: 'account' }, { access: [{ principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, authority: 'draft' }] });
    const r1 = await W.e.coldDoors.forAgent(AG, A, 'arch_7');
    ok(!!(ga && ga.ok) && r1.ok === true && !r1.unknown && W.e.store.index.has(keyOf('arch_7')), 'the account\'s reach granted: the agent\'s verb finds the thread born from its line');
    W.e.store.cold.lookup = real;
    const READFIRST = anchored(DOORS_SRC, "      if (typeof ctx.coldMayReach === 'function' && !ctx.coldMayReach(actx, rec, key)) return { ok: true, unknown: true };\n", '', 'reach first');
    const dr = MC.load(DOORS_REL, READFIRST, 'read-first').create(Object.assign(Object.create(W.e), { store: W.e.store, adapterRecords: W.e.adapterRecords, notify: () => {}, log: quiet, coldMayReach: () => false, coldReachOf: () => false })).coldDoors;
    let reads2 = 0; W.e.store.cold.lookup = (...a) => { reads2++; return real(...a); };
    await dr.forAgent(AG, A, 'arch_8');
    W.e.store.cold.lookup = real;
    ok(reads2 > 0, `RED (the line read before reach, in a copy): an agent with no reach makes the archive read (${reads2}) — its timing says the thread exists`);
  }

  console.log('⑧ AN ARCHIVE NOT READ (must 4, r8399): pending holds, failed runs hot-only');
  {
    const facade = (mode) => {
      let readyP = mode === 'pending' ? new Promise(() => {}) : mode === 'failed' ? Promise.reject(Object.assign(new Error('x'), { code: 'archive-unreadable' })) : Promise.resolve({ verdict: null });
      if (mode === 'failed') readyP.catch(() => {});
      return { stats: () => ({ started: true, stopped: false }), ready: () => readyP, shadow: () => 0, probe: () => ({ any: true, live: true }), verdictOf: () => null, promoting() {} };
    };
    const doorsOver = (mod, mode) => mod.create({ store: { cold: facade(mode), index: W.e.store.index }, adapterRecords: W.e.adapterRecords, notify: () => {}, log: quiet }).coldDoors;
    const R = W.rec();
    const pend = doorsOver(CD, 'pending'); pend.namedCold(R, 'brand-new');
    const fail = doorsOver(CD, 'failed'); fail.namedCold(R, 'brand-new'); await new Promise((z) => setTimeout(z, 20));
    const sp = await fail.coldSplit(R, [{ id: 'brand-new' }]);
    ok(pend.namedCold(R, 'brand-new') === true && fail.namedCold(R, 'brand-new') === false && sp.rows.size === 0 && sp.state === 'failed' && fail.stats().states[0].bornWhileNotRead === 1,
      'pending: named «cannot say» (the id stays in the adapter\'s set); FAILED: hot-only as today (named false, the birth counted «born while the archive was not read»)');
    const ASPENDING = anchored(DOORS_SRC, "    if (st === 'failed') return false;\n", "    if (st === 'failed') return true;\n", 'failed runs hot-only');
    const red = doorsOver(MC.load(DOORS_REL, ASPENDING, 'failed-holds'), 'failed'); red.namedCold(R, 'brand-new'); await new Promise((z) => setTimeout(z, 20));
    ok(red.namedCold(R, 'brand-new') === true, 'RED (a failed archive held as a pending one, in a copy): a NEW thread\'s mail is held for as long as the archive cannot be read');
  }

  console.log('④ A RESTART (must 1): the account\'s shadow pass after its ready');
  {
    const restart = async (tag, eng) => {
      const w2 = await world(tag, { archive: true });
      const call2 = await serve(w2.e);
      await call2('GET', `/api/channels/${A}/arch_1`);   // promoted: hot and its cold copy shadowed in this process
      await w2.e.store.cold.stop(); try { w2.e.stop(); } catch { } try { w2.e.store.close(); } catch { }   // the first process ends: its index and records on disk
      const w3 = await world(tag, { archive: false, eng });   // the same folder: a restart
      const st = await w3.e.coldDoors.coldReady(w3.rec());
      return { st, live: (w3.e.store.cold.counts(A) || {}).live, hot: w3.e.store.index.has(keyOf('arch_1')) };
    };
    const g = await restart('restart');
    ok(g.st.state === 'ready' && g.hot && g.live === N - 1, `after a restart the promoted thread is hot and its cold copy hidden by the pass: live ${g.live} of ${N}`);
    const ENGSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
    const NOPASS = MC.write(DOORS_REL, anchored(DOORS_SRC, '        await shadowPass(rec.id);\n', '', 'the pass'), 'no-pass');
    const ENG2 = MC.load('src/server/channels-engine.js', anchored(ENGSRC, "require('./channels-cold-doors.js')", `require(${JSON.stringify(NOPASS)})`, 'the doors without the pass'), 'eng-no-pass');
    const r = await restart('restart-red', ENG2);
    ok(r.hot && r.live === N, `RED (no shadow pass, in a copy): the promoted thread is hot AND live cold — counted twice (live ${r.live})`);
  }

  console.log('⑨ THE REMOVAL (must 2): the store\'s memory of the account dropped, the disk untouched');
  {
    const w = await world('removal');
    await w.e.coldDoors.coldReady(w.rec());
    const man = path.join(w.dataDir, 'channels', A, 'cold', 'manifest.json');
    const had = w.e.store.cold.holds(A), before = fs.existsSync(man) ? fs.readFileSync(man) : null;
    await w.e.coldDoors.removed(A);
    ok(had && !w.e.store.cold.holds(A) && w.e.store.cold.verdictOf(A) === null && (before === null || fs.readFileSync(man).equals(before)),
      'the removal: the store holds nothing of the account in memory (no state, no verdict), the archive on disk untouched');
    const NOFORGET = anchored(DOORS_SRC, "    if (cold && typeof cold.forgetMemory === 'function') return cold.forgetMemory(acctId);\n", '', 'the memory forget');
    const w4 = await world('removal-red');
    const dr = MC.load(DOORS_REL, NOFORGET, 'no-forget').create({ store: w4.e.store, adapterRecords: w4.e.adapterRecords, notify: () => {}, log: quiet }).coldDoors;
    await dr.coldReady(w4.rec()); await dr.removed(A);
    ok(w4.e.store.cold.holds(A), 'RED (the removal not reaching the store, in a copy): the removed account\'s memory stands — its old binding would serve a new link');
  }
  console.log('⑩ THE LISTING DOOR: a listed conversation over the archive is born from its cold line, never bare over it; (b) it is listed');
  {
    const probeW = await world('list-ids', { archive: false });
    await probeW.e.pass(A, { force: true });
    const ids = probeW.e.store.index.keysOf(A).map((k) => k.slice(A.length + 1));
    const listLeg = async (tag, eng) => {
      const w = await world(tag, { archive: false, eng });
      await w.e.store.cold.ready(A, { owner: CD.ownerOf(w.rec()), linkedAt: T0 });
      await w.e.store.cold.land(A, [{ id: ids[0], title: 'An archived title', participants: 'userL', lastAt: T0 - 864e5 }]);
      await w.e.store.cold.settled(A);
      await w.e.store.adapters.update(() => { w.rec().archive = { next: 1, rows: 1 }; });
      await w.e.coldDoors.coldReady(w.rec());
      await w.e.pass(A, { force: true });
      return { hot: w.e.store.index.has(keyOf(ids[0])), over: w.e.store.cold.bornOverCold(A), listed: w.e.coldDoors.coldListed(A, ids[0]) };
    };
    const g = await listLeg('list');
    ok(ids.length > 0 && g.hot && g.over === 0 && g.listed, `a forced pass lists «${ids[0]}», whose cold copy stands: born from its line (born over cold ${g.over}), and its send row reads it as listed by the account's walk`);
    const ENGSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
    const NOSPLIT = anchored(ENGSRC, "      const convs0 = page.conversations || [], split = coldOf() ? await coldOf().coldSplit(rec, convs0) : null;\n", "      const convs0 = page.conversations || [], split = null;\n", 'the listing door');
    const r = await listLeg('list-red', MC.load('src/server/channels-engine.js', NOSPLIT, 'no-listing-door'));
    ok(r.hot && r.over === 1, `RED (the listing as the release lists, in a copy): the listed thread is born BARE over its cold copy (born over cold ${r.over})`);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  for (const s of servers) { try { s.close(); } catch { } }
  for (const e of stores) { try { await e.store.cold.stop(); } catch { } try { e.stop(); } catch { } try { e.store.close(); } catch { } }
}
report();
