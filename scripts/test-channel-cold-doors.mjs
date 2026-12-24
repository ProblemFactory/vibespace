#!/usr/bin/env node
// test-channel-cold-doors — B-f37d C3 (lane hub-loop-stalls, 主开发 r8138 / r8393 / r8399): THE PROMOTE DOORS. FAST, in-process: the
// real channels engine over its poll fake (VIBESPACE_CHANNELS_FAKE), the REAL router (src/routes/channels.js) on a loopback port, the
// real cold store (C1b) started by the suite (C2 starts it in the product). Made-up threads only; the archive is LANDED by the store's
// own land() — the record's check (rec.archive) and identity are set by hand, standing in for the walk's record write (C2) and consent.
//   ① DARK: a record with no archive — the open answers as the release does (404 for an unknown key), no await, no read
//   ② THE OPEN of a cold thread: born durable from its line (readAt the record's linkedAt, no listedAt, app absent, tracked absent),
//      the open answers 200, the pages are told. RED: the open route without its door — «No such conversation» for a thread on disk
//   ③ THE 31 ROUTES' CLASSES: 28 carry the door, touches, around and walk/stop none (they need no row); around of a cold key births nothing;
//      record 3003's history walk: its START births a cold thread from its line (a walk keeps its messages), its STOP births nothing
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
const A = 'fake-poll', T0 = 1700000000000, N = 17, OWN_ID = { email: 'userl@example.invalid' };
const th = (i) => ({ id: `arch_${i}`, title: `Made-up archived thread ${i}`, participants: 'userL, userW', lastAt: T0 - 86400e3 - i * 1000 });
const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' };
const stores = [], servers = [];
// ⏱ EACH LEG's COST (B-f37d C3's line: the suite read 23.9 s at b8aec7fb4's gate, its row states 6 s): a leg header (a circled number)
// closes the leg before it with its milliseconds — printed, never judged (the row is restated from these)
let legEnd = () => {};
{ const log0 = console.log; let at = Date.now(), leg = 'the start'; console.log = (...a) => { const s = String(a[0] == null ? '' : a[0]); if (/^[\u2460-\u2473]/.test(s)) { log0(`  ⏱ ${leg}: ${Date.now() - at} ms`); at = Date.now(); leg = s.slice(0, 1); } log0(...a); }; legEnd = () => log0(`  ⏱ ${leg}: ${Date.now() - at} ms`); }
const turns = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((z) => setImmediate(z)); };   // a few turns of the loop — never a clock

/** an engine over its own data folder, the cold store started; `archive`: land N threads and say so in the record */
async function world(tag, { archive = true, eng = null, keep = false } = {}) {   // keep: a RESTART over the same folder keeps the record's own link time
  const ENG = eng || require(path.join(REPO, 'src/server/channels-engine.js'));
  const dataDir = path.join(ROOT, tag);
  const sent = [];
  const e = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: (m) => { sent.push(m); }, now: () => T0, log: quiet, censusTimer: () => ({ cancel() {} }),
    liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: [] }] });
  stores.push(e);
  const rec = () => e.adapterRecords().adapters.find((r) => r.id === A);
  await e.store.adapters.update(() => { const r = rec(); r.identity = { ...OWN_ID }; if (!(keep && Number(r.linkedAt) > 0)) r.linkedAt = T0; });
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
  return async (method, url, body) => { const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, body: j }; };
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
    const ENGSRC0 = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
    const STATEHAS = MC.write(DOORS_REL, anchored(DOORS_SRC, '  const has = (rec) => !!rec && archiveOf(rec) && started() && !leaving.has(rec) && !leaving.has(recOf(rec.id) || rec);\n', '  const has = (rec) => !!rec && started() && !leaving.has(rec);\n', 'the record\'s word'), 'store-state');
    const wr = await world('dark-red', { archive: false, eng: MC.load('src/server/channels-engine.js', anchored(ENGSRC0, "require('./channels-cold-doors.js')", `require(${JSON.stringify(STATEHAS)})`, 'the doors asking the store'), 'eng-store-state') });
    const callR0 = await serve(wr.e);
    let asked = 0; const rr0 = wr.e.store.cold.ready; wr.e.store.cold.ready = (...a) => { asked++; return rr0(...a); };
    await callR0('GET', `/api/channels/${A}/arch_1`);
    ok(asked > 0, `RED («an archive» read from the store's state, not the record, in a copy): the dark open asks the archive (${asked} readies)`);
  }

  console.log('② THE OPEN of a cold thread, and ③ the 31 routes\' classes');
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
    const NODOOR = anchored(ROUTES_SRC, "router.param('convId', (req, res, next) => needsRow(req, res, next));\n", '', 'the door\'s hook');
    const callR = await serve(W.e, MC.load(ROUTES_REL, NODOOR, 'no-door'));
    const rr = await callR('GET', `/api/channels/${A}/arch_2`);
    ok(rr.status === 404 && /No such conversation/.test((rr.body && rr.body.error) || ''), `RED (the router without the door's hook, in a copy): a thread on disk answers «${rr.body && rr.body.error}»`);
    // ③ the classes: ONE param hook on :convId covers all 31 routes; the three that need no row pass by path (NEEDS_NO_ROW)
    const routeRe = /^router\.(get|post|put|delete)\('(\/api\/channels\/:adapterId\/:convId[^']*)'/;
    const paths = (src) => src.split('\n').map((l) => routeRe.exec(l)).filter(Boolean).map((m) => m[2]);
    const noRow = ((/const NEEDS_NO_ROW = new Set\(\[([^\]]*)\]\)/.exec(ROUTES_SRC) || [])[1] || '').match(/'[^']+'/g) || [];
    const hook = /^router\.param\('convId', \(req, res, next\) => needsRow\(req, res, next\)\);$/m.test(ROUTES_SRC);
    const p29 = paths(ROUTES_SRC);
    ok(hook && p29.length === 31 && noRow.join() === "'/api/channels/:adapterId/:convId/touches','/api/channels/:adapterId/:convId/around','/api/channels/:adapterId/:convId/walk/stop'" && noRow.every((q) => p29.includes(q.slice(1, -1))),
      `the 31 routes classed: ONE param hook covers them (${hook}); ${p29.length - noRow.length} need the row, ${noRow.length} pass by path (touches, around, walk/stop)`);
    const pl = paths(ROUTES_SRC + "\nrouter.get('/api/channels/:adapterId/:convId/planted', (req, res) => res.end());\n");
    ok(pl.length === 32, 'CONTROL: a planted 32nd route is counted (the census says 31: red until classed)');
    // r8547: THE DOOR BY THE PARAMETER, IN ACTION — a route added tomorrow gets it with nobody remembering it; touches passes by PATH.
    // A copy of the router with a 30th route planted (no word of the door in it): a cold thread's key is born there before its handler;
    // the touches route of a cold key births nothing. RED: the path list emptied (touches then births a row of a thread it only lists)
    {
      const PLANT = ROUTES_SRC.replace("\nmodule.exports = {", "\nrouter.get('/api/channels/:adapterId/:convId/planted-tomorrow', (req, res) => res.json({ ok: true }));\nmodule.exports = {");
      const tomorrow = await serve(W.e, MC.load(ROUTES_REL, PLANT, 'route-tomorrow'));
      const rp = await tomorrow('GET', `/api/channels/${A}/arch_14/planted-tomorrow`);
      const rt = await tomorrow('GET', `/api/channels/${A}/arch_15/touches`);
      ok(PLANT !== ROUTES_SRC && rp.status === 200 && W.e.store.index.landed(keyOf('arch_14')) && !W.e.store.index.has(keyOf('arch_15')),
        `a route planted tomorrow with no word of the door: the cold thread is born before its handler (landed: ${W.e.store.index.landed(keyOf('arch_14'))}); touches of a cold key passes by its path — no row`);
      const NOPATH = anchored(PLANT, "const NEEDS_NO_ROW = new Set(['/api/channels/:adapterId/:convId/touches', '/api/channels/:adapterId/:convId/around', '/api/channels/:adapterId/:convId/walk/stop']);", 'const NEEDS_NO_ROW = new Set([]);', 'the path list');
      const nopath = await serve(W.e, MC.load(ROUTES_REL, NOPATH, 'no-path'));
      await nopath('GET', `/api/channels/${A}/arch_16/touches`);
      ok(W.e.store.index.has(keyOf('arch_16')), 'RED (the path list emptied, in a copy): touches of a cold key births a row of a thread it only lists');
    }
    await call('GET', `/api/channels/${A}/arch_3/around?msg=m1`);
    ok(!W.e.store.index.has(keyOf('arch_3')), 'around of a cold key births nothing (its own law: nothing stored)');
    // record 3003 (lane lg-providers): THE HISTORY WALK's two routes under the ONE hook — its START needs the row (a walk keeps the
    // conversation's messages: the thread is born from its line, then walked as any conversation is); its STOP passes by its path (no
    // walk runs for a thread with no row: a stop of a cold key births nothing and changes nothing)
    {
      const ww = await world('walk-routes');
      const cw = await serve(ww.e);
      await cw('POST', `/api/channels/${A}/arch_5/walk/stop`);
      ok(!ww.e.store.index.has(keyOf('arch_5')), 'POST walk/stop of a cold key passes by its path: no row is born (no walk runs for a thread with no row)');
      await cw('POST', `/api/channels/${A}/arch_6/walk`);
      ok(ww.e.store.index.landed(keyOf('arch_6')), 'POST walk of a cold key: the thread is born from its line before the walk is asked (a walk keeps its messages), on disk');
      await serve(W.e);   // the router named for the world the next legs ask
    }
    // MUST 3 (r8418): a SEND whose birth did not land — the door's own code and sentence, through the REAL router; nothing in the outbox
    {
      const realDurable = W.e.store.index.durable;
      W.e.store.index.durable = async () => false;
      const r3 = await call('POST', `/api/channels/${A}/arch_10/send`, { text: 'Made-up words' });
      W.e.store.index.durable = realDurable;
      const ob = W.e.store.outbox.live(), anyRow = Object.values((ob && ob.proposals) || {}).some((p) => p && p.convId === 'arch_10');
      ok(r3.status === 503 && r3.body && r3.body.code === 'cold-not-landed' && /nothing was sent or changed/.test(r3.body.error || '') && !anyRow,
        `a send whose birth is not on disk: 503 «${r3.body && r3.body.error}» (code ${r3.body && r3.body.code}), never «Saved»; no proposal in the outbox`);
    }
    // a promote that REJECTS is answered — no request left open
    {
      const real = W.e.store.cold.lookup;
      W.e.store.cold.lookup = async () => { throw Object.assign(new Error('an odd failure'), { code: 'odd' }); };
      const r4 = await call('GET', `/api/channels/${A}/arch_11`);
      W.e.store.cold.lookup = real;
      ok(r4.status === 503 && !!(r4.body && r4.body.code), `a promote that rejects is answered (${r4.status} ${r4.body && r4.body.code}) — the request does not stay open`);
    }
    // MUST 1 (r8418): a removal BEGUN while a promote's read is held open — no row, no journal line. RED: the fill's guard cut
    {
      const straddle = async (mod, id) => {
        const d = mod.create({ store: W.e.store, adapterRecords: W.e.adapterRecords, notify: () => {}, log: quiet }).coldDoors;
        await d.coldReady(W.rec());
        const real = W.e.store.cold.lookup; let release; const held = new Promise((z) => { release = z; }); let entered; const inRead = new Promise((z) => { entered = z; });
        W.e.store.cold.lookup = async (...a) => { entered(); await held; return real(...a); };
        const p = d.gate(W.rec(), id);
        await inRead; d.removing(A); release();
        const r = await p;
        W.e.store.cold.lookup = real;
        return { r, born: W.e.store.index.has(keyOf(id)) };
      };
      const g = await straddle(CD, 'arch_12');
      ok(!g.r.ok && g.r.code === 'cold-gone' && !g.born, `a removal begun while the read was held: «${g.r.code}», no row of the account being removed`);
      const NOGUARD = anchored(DOORS_SRC, "    if (isLeaving(rec)) return false;   // r8418 must 1: the removal BEGAN (marked at its start) or the record is gone — no birth\n", '', 'the fill\'s guard');
      const rg = await straddle(MC.load(DOORS_REL, NOGUARD, 'no-guard'), 'arch_13');
      ok(rg.born, 'RED (the fill\'s guard cut, in a copy): the account being removed gets a row born under the removal');
    }
    // (c) the read stamp: the promoted row's readAt is the LIVE record's, whatever the line carries. RED: the line's own stamp
    {
      const stamp = async (mod, id) => { const d = mod.create({ store: W.e.store, adapterRecords: W.e.adapterRecords, notify: () => {}, log: quiet }).coldDoors;
        await W.e.store.index.update(() => { d.fill(W.rec(), id, { vendorId: id, kind: 'thread', title: 'A stamp leg', participants: 'userL', named: true, app: false, lastAt: T0 - 5000, readAt: 1 }); });
        return (W.e.store.index.live()[keyOf(id)] || {}).readAt; };
      const g = await stamp(CD, 'stamp_a');
      const LINESTAMP = anchored(DOORS_SRC, "    en.readAt = Number(rec.linkedAt) || 0;   // (c): the LIVE record's, never the store's\n", '    en.readAt = row.readAt;\n', 'the record\'s stamp');
      const r = await stamp(MC.load(DOORS_REL, LINESTAMP, 'line-stamp'), 'stamp_b');
      ok(g === T0 && r === 1, `the read stamp is the live record's (${g}), never the line's (RED, the line's own, in a copy: ${r})`);
    }
  }

  console.log('⑤ THE GATE IS A FACT OF THE KEY — and ⑥ a birth that did not land');
  {
    const two = async (mod) => {
      const d = mod.create({ store: W.e.store, adapterRecords: W.e.adapterRecords, notify: () => {}, log: quiet }).coldDoors;
      const realDurable = W.e.store.index.durable;
      let release; const held = new Promise((z) => { release = z; });
      let entered; const atDisk = new Promise((z) => { entered = z; });
      W.e.store.index.durable = async (...a) => { entered(); await held; return realDurable(...a); };
      const order = [];
      const id = mod === CD ? 'arch_4' : 'arch_5';
      const p1 = d.gate(W.rec(), id).then((r) => { order.push(`first:${r.ok}`); });
      await atDisk;   // the fact: the first birth is in memory and its line awaited
      const hotNow = W.e.store.index.has(keyOf(id));
      const p2 = d.gate(W.rec(), id).then((r) => { order.push(`second:${r.ok}:${W.e.store.index.landed(keyOf(id))}`); });
      await turns();
      const before = order.slice();
      release(); await Promise.all([p1, p2]);
      W.e.store.index.durable = realDurable;
      return { hotNow, before, order };
    };
    const g = await two(CD);
    ok(g.hotNow && g.before.length === 0 && g.order.includes('second:true:true'), `a second door during the first one's durable wait WAITS (nothing answered before the line: ${JSON.stringify(g.before)}; then ${g.order.join(', ')})`);
    const HOTFIRST = anchored(DOORS_SRC, "    const f = await inFlight(key);\n    if (f) return f;\n    if (store.index.has(key)) return (await landedNow(key)) ? { ok: true } : refusal('row-not-landed');   // (b) / r8434 (iii): a row a background road bore, not on disk yet\n",
      "    if (store.index.has(key)) return { ok: true };\n    const f = await inFlight(key);\n    if (f) return f;\n", 'hot first');
    const r = await two(MC.load(DOORS_REL, HOTFIRST, 'hot-first'));
    ok(r.before.some((x) => /^second:true:false/.test(x)), `RED (hot first, in a copy): the second door passes before the birth is on disk (${JSON.stringify(r.before)})`);
    // ⑥ the journal does not take the line
    const d = W.e.coldDoors, realDurable = W.e.store.index.durable;
    W.e.store.index.durable = async () => false;
    const f1 = await d.gate(W.rec(), 'arch_6');
    W.e.store.index.durable = realDurable;
    const f2 = await d.gate(W.rec(), 'arch_6');
    ok(!f1.ok && f1.code === 'cold-not-landed' && /nothing was sent or changed/.test(f1.error) && f2.ok === true && W.e.store.index.landed(keyOf('arch_6')),
      `a birth not on disk: refused by the door's own name («${f1.error}»), never the index's «Saved»; asked again, once landed the next ask passes`);
    const PASSES = anchored(DOORS_SRC, "      if (!(await store.index.durable())) return refusal('cold-not-landed');\n", '', 'the landed refusal');
    const dp = MC.load(DOORS_REL, PASSES, 'passes').create({ store: W.e.store, adapterRecords: W.e.adapterRecords, notify: () => {}, log: quiet }).coldDoors;
    W.e.store.index.durable = async () => false;
    const f3 = await dp.gate(W.rec(), 'arch_2');
    W.e.store.index.durable = realDurable;
    ok(f3.ok === true, 'RED (no refusal for a birth not on disk, in a copy): the door passes a row whose line is not on disk');
  }

  console.log('⑦ THE AGENTS: reach first — no wait, no read, no birth for an agent the account cannot reach');
  {
    let reads = 0; const real = W.e.store.cold.lookup; W.e.store.cold.lookup = (...a) => { reads++; return real(...a); };
    const r0 = await W.e.coldDoors.forAgent(AG, A, 'arch_9');
    ok(r0.ok === true && r0.unknown === true && reads === 0 && !W.e.store.index.has(keyOf('arch_9')) , `no reach on the account, no rule, no grant: the uniform not-found at once (no read: ${reads}), no birth`);
    const AGENT2 = { kind: 'agent', id: 'agent-2', name: 'Other' };
    const pr = await W.e.setGrain(A, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Made-up' }] }, access: [{ principal: AGENT2, authority: 'draft' }] });
    const ra = await W.e.coldDoors.forAgent(AG, A, 'arch_9');
    ok(!!(pr && pr.ok) && ra.unknown === true && reads === 0, `(a) a rule that admits ANOTHER agent lets this one no further: the same not-found at the same speed (no read: ${reads})`);
    const ga = await W.e.setGrain(A, { kind: 'account' }, { access: [{ principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, authority: 'draft' }] });
    const r1 = await W.e.coldDoors.forAgent(AG, A, 'arch_7');
    ok(!!(ga && ga.ok) && r1.ok === true && !r1.unknown && W.e.store.index.has(keyOf('arch_7')) && reads === 1, `the account's reach granted: the agent's verb finds the thread born from its line — the line read ONCE (${reads})`);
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
    const doorsOver = (mod, mode) => mod.create({ store: { cold: facade(mode), index: W.e.store.index }, adapterRecords: W.e.adapterRecords, notify: () => {}, log: quiet, coldPassWaitMs: 50 }).coldDoors;   // the pass's own wait, short here
    const R = W.rec();
    const pend = doorsOver(CD, 'pending'); pend.namedCold(R, 'brand-new');
    const fail = doorsOver(CD, 'failed'); fail.namedCold(R, 'brand-new'); await fail.coldReady(R);   // the fact: the ready failed
    const sp = await fail.coldSplit(R, [{ id: 'brand-new' }]);
    ok(pend.namedCold(R, 'brand-new') === true && fail.namedCold(R, 'brand-new') === false && sp.rows.size === 0 && sp.state === 'failed' && fail.stats().states[0].bornWhileNotRead === 1,
      'pending: named «cannot say» (the id stays in the adapter\'s set); FAILED: hot-only as today (named false, the birth counted «born while the archive was not read»)');
    const ASPENDING = anchored(DOORS_SRC, "    if (st === 'failed') return false;\n", "    if (st === 'failed') return true;\n", 'failed runs hot-only');
    const red = doorsOver(MC.load(DOORS_REL, ASPENDING, 'failed-holds'), 'failed'); red.namedCold(R, 'brand-new'); await red.coldReady(R);
    ok(red.namedCold(R, 'brand-new') === true, 'RED (a failed archive held as a pending one, in a copy): a NEW thread\'s mail is held for as long as the archive cannot be read');
    const ch = await doorsOver(CD, 'pending').changedCold(R, ['arch_8']);
    const ch2 = await W.e.coldDoors.changedCold(W.rec(), ['arch_8']);
    ok(ch.held.join() === 'arch_8' && ch.promoted.length === 0 && ch2.promoted.join() === 'arch_8' && W.e.store.index.landed(keyOf('arch_8')),
      'a changed id while the archive is PENDING is held (neither due nor dropped); once read it is promoted, on disk before it is due');
    const pd = doorsOver(CD, 'pending'), sp2 = await pd.coldSplit(R, [{ id: 'listed-new' }, { id: 'listed-old' }]);
    ok(sp2.skipped.size === 2 && sp2.rows.size === 0 && pd.stats().states[0].heldWhilePending === 2, `MUST 2 (r8418): the listing under a PENDING archive holds every listed thread that is not hot (${sp2.skipped.size}), never born bare, counted`);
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
    await turns(8);   // C4a: the ready's whole push lands first (the product removes the record before it forgets; this leg keeps it standing)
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
    // REMOVE AND LINK AGAIN in ONE process: the same owner at another link ADOPTABLE (not served); another owner HELD; the same link
    // read again, and a thread promoted before the removal opens again
    const w5 = await world('relink');
    await w5.e.coldDoors.coldReady(w5.rec());
    await turns(8);
    const g1 = await w5.e.coldDoors.gate(w5.rec(), 'arch_1');
    await w5.e.store.index.update(() => { w5.e.store.index.touch(keyOf('arch_1')); delete w5.e.store.index.rows()[keyOf('arch_1')]; });   // the removal's own delete of its rows
    await w5.e.coldDoors.removed(A);
    const ad = await w5.e.store.cold.ready(A, { owner: CD.ownerOf(w5.rec()), linkedAt: T0 + 1 }); await w5.e.store.cold.forgetMemory(A);
    const ot = await w5.e.store.cold.ready(A, { owner: '00000000000abcde', linkedAt: T0 }); await w5.e.store.cold.forgetMemory(A);
    const g2 = await w5.e.coldDoors.gate(w5.rec(), 'arch_1');
    ok(g1.ok && ad.verdict && ad.verdict.kind === 'adoptable' && ot.verdict && ot.verdict.kind === 'held' && g2.ok && w5.e.store.index.has(keyOf('arch_1')),
      `remove and link again: the same owner at another link «${ad.verdict && ad.verdict.kind}» (not served), another owner «${ot.verdict && ot.verdict.kind}»; the same link read afresh, a thread promoted before the removal opens again`);
  }
  console.log('⑨b B-5ab4 (主开发 r13975): A TAKEN-BACK ARCHIVE through the doors — the new link\'s record names the earlier link it took the archive from: re-bound ONCE, then served; a restart between the record and the re-bind re-runs that step once');
  {
    // the earlier link (T0) made the archive; the removal forgot its memory; the NEW link's record took the same id (src/server/channels-auth.js
    // takeBackOf): a later link time, the archive's totals, and «takenFrom» the earlier link's time
    const newLink = async (w) => { await w.e.store.adapters.update(() => { const r = w.rec(); r.linkedAt = T0 + 5000; r.archive = { ...r.archive, takenFrom: T0 }; }); };
    const manAt = (w) => JSON.parse(fs.readFileSync(path.join(w.dataDir, 'channels', A, 'cold', 'manifest.json'), 'utf8')).linkedAt;
    const w = await world('takeback');
    await w.e.coldDoors.coldReady(w.rec()); await turns(8);
    await w.e.coldDoors.removed(A); await newLink(w);
    await w.e.coldDoors.coldReady(w.rec()); await turns(8);
    const v = w.e.store.cold.verdictOf(A), g = await w.e.coldDoors.gate(w.rec(), 'arch_3');
    ok(!!(v && v.verdict === null && manAt(w) === T0 + 5000 && g.ok && w.e.store.index.has(keyOf('arch_3'))),
      `the taken-back archive: its manifest bound to the new link (${manAt(w)}), served (no verdict), and a thread of the earlier link opens through the gate`, { v, g });
    // A RESTART BETWEEN THE TWO WRITES: the new record written, the hub stopped before any ready — the next start re-binds once, then serves
    const w2 = await world('takeback-restart');
    await w2.e.coldDoors.coldReady(w2.rec()); await turns(8);
    await w2.e.coldDoors.removed(A); await newLink(w2);
    const unbound = manAt(w2);
    w2.e.stop();
    const w3 = await world('takeback-restart', { keep: true });   // the hub started again: the record as it was written (its new link, takenFrom)
    await w3.e.coldDoors.coldReady(w3.rec()); await turns(8);
    const v3 = w3.e.store.cold.verdictOf(A);
    ok(!!(unbound === T0 && v3 && v3.verdict === null && manAt(w3) === T0 + 5000), `a restart between the record (taken back) and the re-bind: the manifest still named the earlier link (${unbound}); the next start re-bound it (${manAt(w3)}) and serves it`, { v3 });
    // RED (the doors not naming the earlier link, in a copy): the store is never told — the archive stays ADOPTABLE, not served
    const NOTAKE = anchored(DOORS_SRC, ', takenFrom: takenFromOf(rec) });', ' });', 'b5ab4-no-taken-from');
    const w4 = await world('takeback-red');
    await w4.e.coldDoors.coldReady(w4.rec()); await turns(8);
    await w4.e.coldDoors.removed(A); await newLink(w4);
    const dr = MC.load(DOORS_REL, NOTAKE, 'b5ab4-no-taken-from').create({ store: w4.e.store, adapterRecords: w4.e.adapterRecords, notify: () => {}, log: quiet }).coldDoors;
    await dr.coldReady(w4.rec()); await turns(8);
    const v4 = w4.e.store.cold.verdictOf(A);
    ok(!!(v4 && v4.verdict && v4.verdict.kind === 'adoptable' && manAt(w4) === T0), `RED (the earlier link not handed to the store, in a copy): «${v4 && v4.verdict && v4.verdict.kind}», its manifest untouched — the earlier archive stays dark`);
  }
  console.log('⑨c B-5ab4 round 316 (主开发 r13977 K7): THE ROAD FROM A CONSENT\'s IDENTITY TO THE ARCHIVE\'s OWNER MARK, fast — a change of the mark\'s rule is red here before the heavy tier');
  {
    const CI = require(path.join(REPO, 'src/channel-identity.js'));
    const crypto = require('node:crypto');
    const mark = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);   // the rule as the kb states it: 16 hex of sha1 over «key=value» lines, keys sorted
    // a Gmail consent's token names the mailbox by its address (src/channel-identity.js identityOf: trimmed, in lower case); Lark's by three keys
    const gm = CI.identityOf({ email: '  Member.D@Example.invalid ' }), gm2 = CI.identityOf({ email: 'member.d@example.invalid' }), other = CI.identityOf({ email: 'member.e@example.invalid' });
    const lk = CI.identityOf({ userId: 'u_1', openId: 'ou_1', unionId: 'on_1' });
    const STORED = { userId: 'u_1', openId: 'ou_1', unionId: 'on_1' };   // a record's identity as read back from disk, its keys in another order
    const R = { gm: CD.ownerOf({ identity: gm }), gm2: CD.ownerOf({ identity: gm2 }), other: CD.ownerOf({ identity: other }), lark: CD.ownerOf({ identity: lk }), stored: CD.ownerOf({ identity: STORED }), empty: CD.ownerOf({ identity: {} }), none: CD.ownerOf({}) };
    ok(R.gm === mark('email=member.d@example.invalid') && R.gm2 === R.gm && R.other !== R.gm && R.lark === mark('openId=ou_1\nunionId=on_1\nuserId=u_1') && R.stored === R.lark && R.empty === null && R.none === null,
      'the same mailbox gives the same mark however the vendor writes its address; another mailbox another mark; Lark\'s three keys give one mark in any order; a record naming nobody has no mark (it takes nothing back)', R);
    // RED (the keys not sorted, a placed change of the tip's ownerOf): the stored record's mark moves with the order its keys were written in
    const NOSORT = anchored(DOORS_SRC, 'const parts = Object.keys(id).sort().filter(', 'const parts = Object.keys(id).filter(', 'b5ab4-mark-unsorted');
    const ru = MC.load(DOORS_REL, NOSORT, 'b5ab4-mark-unsorted').ownerOf({ identity: STORED });
    ok(ru !== R.lark, `RED (the mark's keys not sorted, in a copy): the same Lark mailbox read back in another key order gets another mark (${ru} for ${R.lark}) — its archive would never be taken back`, { ru });
  }
  console.log('⑨d B-5ab4 round 316 (主开发 r13977 K5): A LINK WAITS FOR THE LISTING OF EARLIER ARCHIVES A BOUNDED TIME — a listing that answers names every id a plain mint skips; one held past the bound takes nothing and says so');
  {
    const w = await world('takeback-bound');
    await w.e.coldDoors.coldReady(w.rec()); await turns(8);
    const mk = (src, tag) => (src ? MC.load(DOORS_REL, src, tag) : CD).create({ store: w.e.store, adapterRecords: w.e.adapterRecords, notify: () => {}, log: quiet, takeBackWaitMs: 40 }).coldDoors;
    const fair = await mk(null).orphanFor(A, { ...OWN_ID }, [A]);   // the account is live: its archive is no orphan, its id is one a mint skips
    // the listing held past the bound (the worker busy with another account's build): it answers only when the leg lets it
    const cold = w.e.store.cold, archivesOf0 = cold.archivesOf;
    let letGo = null; const held = new Promise((z) => { letGo = z; });
    cold.archivesOf = async (...args) => { await held; return archivesOf0(...args); };
    const slow = await mk(null).orphanFor(A, { ...OWN_ID }, [A]);
    // RED (the tip without the bound — its race a placed change in a copy): the link waits for as long as the listing takes
    const NOBOUND = anchored(DOORS_SRC, 'try { r = await Promise.race([asked, late]); } finally { clearTimeout(timer); }', 'try { r = await asked; } finally { clearTimeout(timer); }', 'b5ab4-no-bound');
    const STILL = Symbol('still waiting');
    const red = await Promise.race([mk(NOBOUND, 'b5ab4-no-bound').orphanFor(A, { ...OWN_ID }, [A]), new Promise((z) => setTimeout(() => z(STILL), 400))]);
    letGo(); cold.archivesOf = archivesOf0;
    ok(!!(fair && fair.unread === false && fair.ids.includes(A) && fair.orphans.length === 0 && slow && slow.unread === true && slow.orphans.length === 0 && slow.ids.length === 0),
      'the listing that answers names the live account\'s id (a plain mint skips it) and offers no orphan; a listing held past the bound (40 ms here, four seconds in the product) answers «not read»: nothing taken, the archive held, the link says so', { fair, slow });
    ok(red === STILL, 'RED (no bound, in a copy): the link still waits on the held listing after ten times the bound');
  }
  console.log('⑪ A REMOVAL THAT FAILS HALF WAY (主开发 r8425): the record stands, its mark lifted — its doors read the archive again');
  {
    const failLeg = async (tag, eng) => {
      const w = await world(tag, { eng });
      await w.e.coldDoors.coldReady(w.rec());
      const real = w.e.store.index.update;
      w.e.store.index.update = (fn, o) => (o && o.durable === true ? (w.e.store.index.update = real, Promise.reject(Object.assign(new Error('a refused write'), { code: 'store-blocked' }))) : real(fn, o));   // the removal's durable delete refused
      let threw = null; try { await w.e.remove(A); } catch (e) { threw = (e && (e.code || e.message)) || 'thrown'; }
      w.e.store.index.update = real;
      return { threw, stands: !!w.rec(), has: w.e.coldDoors.has(w.rec()) };
    };
    const g = await failLeg('remove-fails');
    const AUTHSRC = fs.readFileSync(path.join(REPO, 'src/server/channels-auth.js'), 'utf8'), ENGSRC1 = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
    const KEPT = MC.write('src/server/channels-auth.js', anchored(AUTHSRC, "try { if (engineCtx.coldDoors) engineCtx.coldDoors.removingFailed(rec.id); } catch { }", '', 'the lifted mark'), 'mark-kept');
    const r = await failLeg('remove-fails-red', MC.load('src/server/channels-engine.js', anchored(ENGSRC1, "require('./channels-auth.js')", `require(${JSON.stringify(KEPT)})`, 'the auth copy'), 'eng-mark-kept'));
    ok(!!g.threw && g.stands && g.has && !!r.threw && r.stands && !r.has, `a removal refused half way (${g.threw}): the record stands and its doors read the archive again (has ${g.has}); RED (the mark kept, in a copy): the account stays dark until a restart (has ${r.has})`);
  }

  console.log('⑫ THE TABLE (主开发 r8434): every background road × every state of the archive × every kind of id — the REAL engine, a stand-in mail adapter (an authoritative history feed)');
  {
    const CH = require(path.join(REPO, 'src/channels/index.js')), FK = require(path.join(REPO, 'src/channels/fake.js'));
    const { makeConversation } = require(path.join(REPO, 'src/channel-record.js'));
    const M = 'mail0', HIST = Object.freeze({ via: 'history', authority: 'authoritative', scope: null, pagesPerPass: 1, perMin: 600 });
    const ROADS = ['listing', 'feed', 'changed'], KINDS = ['hot', 'cold', 'new'], STATES = ['none', 'pending', 'failed', 'ready', 'unread'];
    const idOf = (road, kind) => `${road}-${kind}`;
    const conv = (id) => makeConversation({ id, vendorId: id, title: `Stand-in ${id}`, kind: 'group', participants: 'Ada', lastAt: T0 - 1000, standIn: true });
    const modOf = (W) => ({ kind: 'mailx', caps: { ...FK.fakePoll.caps, receive: 'poll', pollInterval: { hot: 30, cold: 300, floor: 10 }, budget: { unit: 'request', default: 1e9, settingKey: null, metered: true }, changeFeed: HIST },
      create() { return {
        auth: { async state() { return { state: 'connected', expiresAt: null, scopes: ['x'], why: null }; } },
        async listConversations() { return { conversations: W.list.map(conv), cursor: null }; },
        async convCaps() { return { read: 'yes', sendAs: [], why: 'read-only-mailbox', at: Date.now() }; },
        async history(id, { anchor = null } = {}) { return { records: [], anchor, reachedAnchor: true, complete: true }; },
        async older() { return { records: [], exhausted: true }; },
        async fetchAttachment() { throw new CH.ChannelError('not-found', 'none'); },
        // the feed: its births handed ONCE (a page's births never come back); its changed ids kept until read, as the adapter keeps them
        changes: async () => ({ changed: [...W.changed], conversations: W.births.splice(0).map(conv), mustWalk: false }),
      }; } });
    /** one account in one state, two passes: the first in the state, the second once the archive reads (a hold offered again) */
    async function cellsOf(state, engMod = null) {
      const W = { list: KINDS.map((k) => idOf('listing', k)), births: KINDS.map((k) => idOf('feed', k)), changed: new Set(KINDS.map((k) => idOf('changed', k))) };
      const dir = path.join(ROOT, `table-${state}-${engMod ? 'red' : 'g'}-${Math.random().toString(16).slice(2, 8)}`);
      fs.mkdirSync(path.join(dir, 'channels'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [{ id: M, kind: 'mailx', label: M, enabled: true, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, identity: { ...OWN_ID }, linkedAt: T0 }] }));
      const reg = CH.createChannelRegistry(); reg.register(modOf(W));
      let clk = T0;
      const e = (engMod || require(path.join(REPO, 'src/server/channels-engine.js'))).create({ dataDir: dir, registry: reg, env: {}, now: () => clk, broadcast: () => {}, serverSetting: () => undefined, liveSessions: () => [], deliver: null, log: quiet, censusTimer: () => ({ cancel() {} }), coldPassWaitMs: 150 });
      stores.push(e);
      const rec = () => e.adapterRecords().adapters.find((r) => r.id === M);
      await e.store.index.update(() => { for (const r of ROADS) Object.assign(e.store.index.entry(M, idOf(r, 'hot')), { title: `Hot ${r}`, named: true, listedAt: T0 - 1, lastAt: T0 - 5000 }); });
      e.store.cold.start();
      const cold = e.store.cold;
      if (state !== 'none') {
        await cold.ready(M, { owner: CD.ownerOf(rec()), linkedAt: T0 });
        await cold.land(M, ROADS.map((r) => ({ id: idOf(r, 'cold'), title: `Archived ${r}`, participants: 'Ada', lastAt: T0 - 864e5 })));
        await cold.settled(M);
        await e.store.adapters.update(() => { rec().archive = { next: 1, rows: ROADS.length }; });
      }
      const realReady = cold.ready, realMany = cold.lookupMany;
      let release = null;
      if (state === 'pending') { const gate = new Promise((z) => { release = z; }); cold.ready = async (...x) => { await gate; return realReady(...x); }; await cold.forgetMemory(M); }
      if (state === 'failed') { cold.ready = async () => { throw Object.assign(new Error('a read refused'), { code: 'archive-unreadable' }); }; await cold.forgetMemory(M); }
      if (state === 'unread') cold.lookupMany = async (acct, ids) => { const m = await realMany(acct, ids); for (const id of ids) if (/-cold$/.test(id)) m.delete(id); return m; };   // one line of each cold copy not read
      if (state === 'ready' || state === 'unread') await e.coldDoors.coldReady(rec());   // read before the pass: the short bound never meets a ready archive
      const look = () => { const ids = new Set(e.coldDoors.heldIds(M)); return Object.fromEntries(ROADS.flatMap((r) => KINDS.map((k) => { const id = idOf(r, k), en = e.store.index.live()[`${M}/${id}`];
        return [id, !en ? (ids.has(id) ? 'held' : 'none') : k === 'hot' ? 'stands' : /^Archived /.test(en.title || '') ? 'line' : 'bare']; }))); };
      await e.pass(M, { force: true });
      const first = look();
      // the archive reads again (pending released; a failed or unread one read whole now) — the next pass offers every hold again
      cold.ready = realReady; cold.lookupMany = realMany; if (release) release();
      await e.coldDoors.coldReady(rec(), { retry: true });
      clk += 3600e3;   // the account's NEXT pass: its feed due again
      await e.pass(M, { force: true });
      const second = look();
      return { first, second };
    }
    // THE LAW, cell by cell: [after the first pass, after the next pass once the archive reads]
    const LAW = {
      none: { hot: ['stands', 'stands'], cold: ['bare', 'bare'], new: ['bare', 'bare'] },
      pending: { hot: ['stands', 'stands'], cold: ['held', 'line'], new: ['held', 'bare'] },
      failed: { hot: ['stands', 'stands'], cold: ['bare', 'bare'], new: ['bare', 'bare'] },
      ready: { hot: ['stands', 'stands'], cold: ['line', 'line'], new: ['bare', 'bare'] },
      unread: { hot: ['stands', 'stands'], cold: ['held', 'line'], new: ['bare', 'bare'] },
    };
    // the changed road births nothing new (as today: a changed id with no row is not a birth); its cold copy is promoted
    // failed: no hold (hot-only), but the adapter keeps a changed id until it is read — offered again once the archive reads, its copy promoted
    const LAW_CHANGED = { none: ['none', 'none'], pending: ['held', 'line'], failed: ['none', 'line'], ready: ['line', 'line'], unread: ['held', 'line'] };
    const want = (st, r, k) => (r === 'changed' && k !== 'hot' ? (k === 'cold' ? LAW_CHANGED[st] : st === 'pending' ? ['held', 'none'] : ['none', 'none']) : LAW[st][k]);
    const table = async (engMod, states = STATES) => { const out = {}; await Promise.all(states.map(async (st) => { out[st] = await cellsOf(st, engMod); })); return out; };   // the states side by side
    const print = (tb) => Object.keys(tb).sort((x, y) => STATES.indexOf(x) - STATES.indexOf(y)).flatMap((st) => ROADS.flatMap((r) => KINDS.map((k) => { const id = idOf(r, k), got = [tb[st].first[id], tb[st].second[id]], w = want(st, r, k); return { st, r, k, got, want: w, eq: got[0] === w[0] && got[1] === w[1] }; })));
    const g = print(await table());
    for (const c of g) console.log(`   ${c.eq ? '=' : '≠'} ${c.st.padEnd(8)} ${c.r.padEnd(8)} ${c.k.padEnd(4)} now ${c.got[0].padEnd(6)} next pass ${c.got[1].padEnd(6)} — the law: ${c.want.join(' / ')}`);
    ok(g.every((c) => c.eq), `THE TABLE: ${g.filter((c) => c.eq).length} of ${g.length} cells as the law demands (none born bare over a copy that stands; every hold offered again within one pass after the archive reads)`, g.filter((c) => !c.eq));
    // THE NET (a birth by any other road) over each kind: a copy that stands is shadowed and counted; a new id adds nothing
    {
      const w = await world('table-net');
      await w.e.coldDoors.coldReady(w.rec());
      const n0 = w.e.store.cold.bornOverCold(A);
      await w.e.store.index.update(() => { w.e.store.index.entry(A, 'arch_13'); w.e.store.index.entry(A, 'net-new'); });
      ok(w.e.store.cold.bornOverCold(A) === n0 + 1 && w.e.store.cold.probe(A, 'arch_13').live === false && w.e.store.cold.probe(A, 'net-new').any === false,
        'THE NET: a birth over a copy that stands hides it and is counted once; a new id has no copy to hide');
    }
    // THE REDS: e03429b02's listing (pending bears bare) and 810d2cb15's feed (a held birth never offered again), each as a copy
    const ENGT = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
    const withDoors = (doorsText, tag) => MC.load('src/server/channels-engine.js', anchored(ENGT, "require('./channels-cold-doors.js')", `require(${JSON.stringify(MC.write(DOORS_REL, doorsText, `${tag}-doors`))})`, 'the doors copy'), tag);
    const BARE = anchored(DOORS_SRC, "    if (out.state === 'pending') {   // r8418 must 2 / r8434: HELD — kept, never born bare, offered again by this road's next pass\n", "    if (out.state === 'pending') return out;\n    if (false) {\n", 'pending holds');
    const NEVER = anchored(DOORS_SRC, "  function take(rec, road) { const m = held.get(rec.id); if (!m) return [];", "  function take(rec, road) { return []; const m = held.get(rec.id); if (!m) return [];", 'offered again');
    const [rbT, rnT] = await Promise.all([table(withDoors(BARE, 'e03429b02-form'), ['pending']), table(withDoors(NEVER, '810d2cb15-form'), ['pending'])]);   // the reds' own state only
    const rb = print(rbT), rn = print(rnT);
    const bad = (tb, st, r, k) => { const c = tb.find((x) => x.st === st && x.r === r && x.k === k); return c && !c.eq ? `${c.got.join(' / ')}` : null; };
    ok(!!bad(rb, 'pending', 'listing', 'cold'), `RED (e03429b02's form: pending bears bare): the listing's cold copy under a pending archive reads «${bad(rb, 'pending', 'listing', 'cold')}»`);
    ok(!!bad(rn, 'pending', 'feed', 'new'), `RED (810d2cb15's form: a hold never offered again): the feed's new birth under a pending archive reads «${bad(rn, 'pending', 'feed', 'new')}» — no row after the archive reads`);
  }

  console.log('⑬ THE REMOVAL\'s MARK, WIRED (主开发 r8434 (i)): a promote\'s read held open across the REAL removal — no row. RED: the removal\'s call to the mark cut');
  {
    const realLeg = async (tag, eng) => {
      const w = await world(tag, { eng });
      await w.e.coldDoors.coldReady(w.rec());
      const real = w.e.store.cold.lookup; let release; const held = new Promise((z) => { release = z; }); let entered; const inRead = new Promise((z) => { entered = z; });
      w.e.store.cold.lookup = async (...x) => { entered(); await held; return real(...x); };
      const gp = w.e.coldDoors.gate(w.rec(), 'arch_5');
      await inRead;
      const realRemoved = w.e.coldDoors.removed, has = () => w.e.store.index.has(keyOf('arch_5')); let born = null;
      // the removal's middle: its rows deleted, the record still standing — the held read returns HERE, then the removal goes on
      w.e.coldDoors.removed = async (id) => { release(); await gp; born = has(); return realRemoved(id); };
      let threw = null; try { await w.e.remove(A); } catch (e) { threw = (e && (e.code || e.message)) || 'thrown'; }
      w.e.store.cold.lookup = real; w.e.coldDoors.removed = realRemoved;
      return { threw, born, left: has(), r: await gp };
    };
    const g = await realLeg('remove-real');
    const AUTHT = fs.readFileSync(path.join(REPO, 'src/server/channels-auth.js'), 'utf8'), ENGT2 = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
    const CUT = MC.write('src/server/channels-auth.js', anchored(AUTHT, "    try { if (engineCtx.coldDoors) engineCtx.coldDoors.removing(rec.id); } catch { }\n", '', 'the mark\'s call'), 'mark-cut');
    const rr = await realLeg('remove-real-red', MC.load('src/server/channels-engine.js', anchored(ENGT2, "require('./channels-auth.js')", `require(${JSON.stringify(CUT)})`, 'the auth copy'), 'eng-mark-cut'));
    ok(!g.threw && g.born === false && !g.left && g.r && g.r.ok === false && rr.born === true && !rr.left, `the real removal with a promote's read held across its middle: no row (${g.r && g.r.code}); RED (the removal's call to the mark cut, in a copy): the row is born under the removal, and only the last look behind the record takes it away`, { g, rr });
  }

  console.log('⑭ THE HINTS ROAD (主开发 r8434): a hinted cold copy under a PENDING archive is held on its road and offered again once it reads');
  {
    const hintLeg = async (mod, tag) => {
      const w = await world(tag);
      const d = mod.create({ store: w.e.store, adapterRecords: w.e.adapterRecords, notify: () => {}, log: quiet, coldPassWaitMs: 150 }).coldDoors;   // the pass's short bound (each run waited the doors' 10 s: 20 s of the suite's 24, read alone)
      const real = w.e.store.cold.ready; let release; const gate = new Promise((z) => { release = z; });
      w.e.store.cold.ready = async (...x) => { await gate; return real(...x); };
      const c1 = await d.changedCold(w.rec(), ['arch_3'], { road: 'hints' });   // pending: held, kept on the hints road
      const kept = d.holdsOn(w.rec(), 'hints');
      release(); w.e.store.cold.ready = real; await d.coldReady(w.rec());
      const c2 = await d.changedCold(w.rec(), [], { road: 'hints' });             // the account's next ingest, no new hint: the hold offered again
      return { c1, kept, c2, hot: w.e.store.index.has(keyOf('arch_3')) };
    };
    const g = await hintLeg(CD, 'hints');
    const NEVER2 = anchored(DOORS_SRC, "  function take(rec, road) { const m = held.get(rec.id); if (!m) return [];", "  function take(rec, road) { return []; const m = held.get(rec.id); if (!m) return [];", 'offered again');
    const r = await hintLeg(MC.load(DOORS_REL, NEVER2, 'hints-never'), 'hints-red');
    ok(g.c1.held.join() === 'arch_3' && g.kept && g.c2.promoted.join() === 'arch_3' && g.hot && !r.hot,
      `a hint under a pending archive is held on its road (kept: ${g.kept}); the next ingest offers it again — promoted (${g.c2.promoted.join()}); RED (never offered again, in a copy): no row`);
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
    const NOSPLIT = anchored(ENGSRC, "      const cdl = coldOf(), convs0 = page.conversations || [], split = cdl && cdl.has(rec) ? await cdl.coldSplit(rec, convs0) : null;   // (e): no archive, no await\n", "      const cdl = coldOf(), convs0 = page.conversations || [], split = null;\n", 'the listing door');
    const r = await listLeg('list-red', MC.load('src/server/channels-engine.js', NOSPLIT, 'no-listing-door'));
    ok(r.hot && r.over === 1, `RED (the listing as the release lists, in a copy): the listed thread is born BARE over its cold copy (born over cold ${r.over})`);
    // a live cold copy whose LINE could not be read stays cold — never born bare. RED: the skip cut
    const skipLeg = async (tag, eng) => {
      const w = await world(tag, { archive: false, eng });
      await w.e.store.cold.ready(A, { owner: CD.ownerOf(w.rec()), linkedAt: T0 });
      await w.e.store.cold.land(A, [{ id: ids[0], title: 'An archived title', participants: 'userL', lastAt: T0 - 864e5 }]);
      await w.e.store.cold.settled(A);
      await w.e.store.adapters.update(() => { w.rec().archive = { next: 1, rows: 1 }; });
      await w.e.coldDoors.coldReady(w.rec());
      w.e.store.cold.lookupMany = async () => new Map();   // the line could not be read
      await w.e.pass(A, { force: true });
      return w.e.store.index.has(keyOf(ids[0]));
    };
    const sg = await skipLeg('skip');
    const NOSKIP = anchored(ENGSRC, "{ const id = String(c.id); if (split && split.skipped.has(id)) continue; const row = split && split.rows.get(id); if (row) coldOf().fill(rec, id, row); admitListed(rec, c, listedAt); }", "{ const id = String(c.id); const row = split && split.rows.get(id); if (row) coldOf().fill(rec, id, row); admitListed(rec, c, listedAt); }", 'the skip');
    const sr = await skipLeg('skip-red', MC.load('src/server/channels-engine.js', NOSKIP, 'no-skip'));
    ok(!sg && sr, `a listed thread whose cold line could not be read stays cold (hot: ${sg}); RED (the skip cut, in a copy): born bare (hot: ${sr})`);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  for (const s of servers) { try { s.close(); } catch { } }
  for (const e of stores) { try { await e.store.cold.stop(); } catch { } try { e.stop(); } catch { } try { e.store.close(); } catch { } }
}
legEnd();   // the last leg's cost, BEFORE the closing line (the gate reads the verdict from it)
report();
