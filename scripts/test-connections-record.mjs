#!/usr/bin/env node
// test-connections-record — row B-2565 «Connections», unit U4 «the grant a person sets, and the record» (lane bl-windows, 主开发 r10857):
//   ① THE RECORD (src/server/connection-record.js, over a scratch folder and the REAL store writer): a line holds ids and a code ONLY —
//      no word of the command (a head handed in is dropped), no name; read back newest first, each line once (the queue and the file);
//      through the store writer's append door under its timed-sync name, its bound the ring's; async reads only
//      RED: a record whose line keeps what the caller handed in puts the command's word in the file · a reader that reads on the loop
//   ② THE DOOR's LINES (src/server/connection-door.js): a judged run → `used` or the refusal's code; a request → `requested`; a job →
//      its id and its owner conversation; list and status write none   RED: a door with no line at the run
//   ③ THE ROUTES (src/routes/connections.js): WHO MAY USE IT through the grants store's one writer (the person's own page; the switch
//      on; no such connection by name); THE RECORD with the names read live (a conversation running now, a job listed; else none)
//      RED: a grant route with no owner check
//   ④ THE PAGE (src/lib/connections-dialog.js, its source): the two sentences of r10802, «No conversation may use it yet.» said in words,
//      the switch off drawing no control, «who may use it» behind «Choose…» only, the record's title and its direct-run sentence, no
//      «Allow»; the Settings door   RED: a planted page without the names sentence
// THE FOLLOW (主开发 r10989): MUST 1 a grant save's refusal in the grants store's own words (④, the route's half in ③); MUST 2 the record
// answered per connection by ONE whole pass (①, ③); MUST 3 each read's three states (①, ③, ④); S1–S4 (②, ③, ④) — each with its red
// («today's» behaviour, run through the same predicate).
// THE SECOND FOLLOW (主开发 r11052): THE MUST (a failed start of the grants mirror is never «in»; no state stuck) — ④ pins + red, ⑥ the
// store itself (the real class) + red; THE CLASS — ⑤ every caller of the sync store's start a row; T1–T6 — ③ ④ legs/pins + reds.
// Made-up names only (standin, gate.example.test). Run: node scripts/test-connections-record.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';   // the FIRST import after node's own (test-architecture §113)
import { gitEnvFrom } from './git-env.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CM = require('../src/connection-model.js');
const CS = require('../src/server/connections-store.js');
const CD = require('../src/server/connection-door.js');
const CR = require('../src/server/connection-record.js');
const RT = require('../src/routes/connections.js');
const GS = require('../src/server/grants-store.js');
const ROOT = scratch('connections-record');
const M = mutantCopies('connections-record', REPO);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = JSON.stringify;
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const quiet = { warn: () => { }, log: () => { } };
function diskWriter() { return { dirty: (file, o) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, o.produce()); }, durable: () => Promise.resolve(true) }; }
const DECL = { label: 'Stand-in gate', command: 'vs-standin-gate', verbs: { status: ['standin-state'], signIn: ['standin-enter'] },
  statusReading: { signedIn: { fields: ['standin_holder'] }, signedOut: { exits: [3] } }, approvalHost: 'gate.example.test', env: [] };
const CA = 'c0ffee00-0000-4000-8000-0000000000a1', CB = 'c0ffee00-0000-4000-8000-0000000000b2';
const PLANT = 'planted-arg-91';
const rsrc = read('src/server/connection-record.js'), dsrc = read('src/server/connection-door.js'), tsrc = read('src/routes/connections.js'), page = read('src/lib/connections-dialog.js');

try {
  console.log('① THE RECORD — ids and a code, nothing else');
  const DIR = dirOf('rec'), frames = [];
  const rec = CR.connectionRecord({ dataDir: DIR, broadcast: (f) => frames.push(f) });
  const id0 = 'cn-0123456789ab';
  const n1 = rec.note({ connection: id0, conversation: CA, verdict: 'used', head: PLANT, argv: [PLANT] });
  const n2 = rec.note({ connection: id0, conversation: CB, verdict: 'not_granted' });
  const n3 = rec.note({ connection: id0, job: 'j-standin', conversation: CA, verdict: 'requested' });
  const bad = rec.note({ connection: id0, conversation: CA, verdict: 'maybe' }), badId = rec.note({ connection: 'not-an-id', conversation: CA, verdict: 'used' });
  const early = await rec.read({ limit: 10 });
  ok(n1 && n2 && n3 && !bad && !badId && early.length === 3 && J(early.map((l) => l.verdict)) === J(['requested', 'not_granted', 'used']) && frames.length === 3 && frames.every((f) => J(f) === J({ type: 'connection-record' })),
    '① three lines queued in order, read back NEWEST first before they land (the queue judged first); a verdict out of its closed list and a bad id write nothing; one dirty frame a line, no content', early.map((l) => l.verdict));
  ok(await rec.whenWritten(), '① the store writer\'s thread lands the queue');
  const onDisk = fs.readFileSync(rec.file, 'utf8'), late = await rec.read({ limit: 10 });
  const keysOk = onDisk.trim().split('\n').every((l) => J(Object.keys(JSON.parse(l))) === J(['id', 'at', 'connection', 'conversation', 'job', 'verdict']));
  ok(keysOk && !onDisk.includes(PLANT) && late.length === 3 && new Set(late.map((l) => l.id)).size === 3 && late[0].job === 'j-standin',
    '① on the file each line is {id, at, connection, conversation, job, verdict} — NO word of the command (a head and an argv handed in are dropped), no name; each read once after landing', onDisk.split('\n')[0]);
  ok(J((await rec.read({ connection: 'cn-ffffffffffff' }))) === '[]' && (await rec.read({ limit: 1 })).length === 1, '① a read by connection and a read bounded by its limit');
  const MR = M.load('src/server/connection-record.js', anchored(rsrc, "    const rec = { id: crypto.randomBytes(6).toString('hex'), ...line };", "    const rec = { id: crypto.randomBytes(6).toString('hex'), ...line, head: arguments[0].head };", 'the line is the model\'s only'), 'keeps-head');
  const DIR2 = dirOf('rec-red'), rr = MR.connectionRecord({ dataDir: DIR2 });
  rr.note({ connection: id0, conversation: CA, verdict: 'used', head: PLANT }); await rr.whenWritten();
  ok(fs.readFileSync(rr.file, 'utf8').includes(PLANT), 'RED CONTROL (a record whose line keeps what the caller handed in, not the model\'s line only): the command\'s word lies in the file at rest');
  const noLoop = (s) => !/\b(readSync|openSync|statSync|readFileSync)\(/.test(s);
  ok(/name: 'connection-audit\.write'/.test(rsrc) && /journal\(\{ file, bound: RECORD_MAX_BYTES,/.test(rsrc) && CR.RECORD_MAX_BYTES === 1024 * 1024 && noLoop(rsrc) && !noLoop(rsrc + '\nfs.readSync(fd, b, 0, 1, 0);'),
    '① written through the store writer\'s append door under its timed-sync name, the ring\'s bound 1 MiB a file; read with async calls only — a planted readSync is named');

  // r10989 MUST 2 — ONE whole pass answers every connection
  const DIRS = dirOf('rec-sum'), rs = CR.connectionRecord({ dataDir: DIRS });
  const QUIET = 'cn-00000000000a', BUSY = 'cn-00000000000b', NONE_ID = 'cn-00000000000c';
  rs.note({ connection: QUIET, conversation: CA, verdict: 'used' });
  for (let i = 0; i < 210; i++) rs.note({ connection: BUSY, conversation: CB, verdict: i % 2 ? 'used' : 'not_granted' });
  ok(await rs.whenWritten(), '① the 211 lines land through the store writer');
  const sm = await rs.summary({ ids: [QUIET, BUSY, NONE_ID], per: 5 });
  ok(sm.whole === true && !!sm.byId[QUIET].lastUsed && sm.byId[QUIET].lines.length === 1 && sm.byId[BUSY].lines.length === 5 && !!sm.byId[BUSY].lastUsed && J(sm.byId[NONE_ID]) === J({ lastUsed: null, lines: [] }),
    '① r10989 MUST 2: ONE whole pass — the quiet connection keeps its last use and its line under 210 newer lines of another; a connection with none is answered none only by a walk that read the whole ring', { whole: sm.whole, quiet: sm.byId[QUIET].lines.length, busy: sm.byId[BUSY].lines.length });
  const todayWin = (await rs.read({ limit: 200 })).filter((l) => l.connection === QUIET);
  ok(todayWin.length === 0, 'RED CONTROL (today\'s page: ONE window of the newest 200 lines across all connections): the quiet connection reads as never used', todayWin.length);
  const sb = await rs.summary({ ids: [BUSY], per: 5 });
  ok(sb.whole === false && sb.byId[BUSY].lines.length === 5 && !!sb.byId[BUSY].lastUsed, '① the walk ends early ONLY once every asked connection has its last use and its lines (one busy connection: early)', sb.whole);
  const DIRU = dirOf('rec-unread'); fs.mkdirSync(path.join(DIRU, CR.RECORD_FILE));
  let threw = null; try { await CR.connectionRecord({ dataDir: DIRU }).summary({ ids: [QUIET] }); } catch (e) { threw = e; }
  ok(!!threw, '① r10989 MUST 3: a record file that cannot be read (a folder in its place) THROWS — the route\'s 503 by name, never «none»', threw && threw.code);

  console.log('② THE DOOR\'s LINES');
  const DATA = dirOf('data');
  const store = CS.create({ dataDir: DATA, wss: { clients: new Set() }, writer: diskWriter(), log: quiet });
  const cid = (await store.declare(JSON.parse(J(DECL)))).row.id;
  const mkS = (id, c, extra = {}) => ({ agentToken: 'vsst_' + id, backend: 'claude', claudeSessionId: c, backendSessionId: c, cwd: ROOT, name: 'standin-' + id, ...extra });
  const SESS = new Map([['wa', mkS('wa', CA)], ['wb', mkS('wb', CB)]]);
  const JOBS = { jbt_a: { id: 'j-a', state: 'up', owner: { conversation: { id: CA } } } };
  const grantRows = [{ door: 'connection', resource: cid, to: [{ kind: 'conversation', key: CA }], except: [] }];
  const notes = [];
  const engine = { agentReport: async () => ({ ok: true, state: 'signed in', carded: true, waiting: false }) };
  const mk = (mod = CD, eng = engine) => mod.create({ activeSessions: SESS, getStore: () => store, getEngine: () => eng, getGrants: () => ({ heldRows: (d, id) => (d === 'connection' && id === cid ? grantRows : []) }),
    getJobs: () => ({ ready: true, jobByToken: (t) => JOBS[t] || null }), getRecord: () => ({ note: (l) => { notes.push(l); return true; } }), serverSetting: (k) => (k === 'connections.cliLogins' ? true : undefined), env: {}, log: quiet });
  const D = mk(), as = (tok, d = D) => d.callerOf({ headers: { authorization: 'Bearer ' + tok } });
  const A = as('vsst_wa'), B = as('vsst_wb'), JA = as('jbt_a');
  D.list(A); D.status(cid, A);
  const afterReads = notes.length;
  D.run(cid, A); D.run(cid, B); await D.request(cid, A); D.run(cid, JA);
  ok(afterReads === 0 && J(notes.map((l) => l.verdict)) === J(['used', 'not_granted', 'requested', 'used']) && notes.every((l) => J(Object.keys(l).sort()) === J(['connection', 'conversation', 'job', 'verdict'])) && notes[1].conversation === CB && notes[3].job === 'j-a' && notes[3].conversation === CA,
    '② a judged run writes `used` or the refusal\'s code, a request `requested`, a job its id with its owner conversation; list and status write none; a line holds ids and the code only', notes);
  const MD = M.load('src/server/connection-door.js', anchored(dsrc, "    run(id, c) { const a = runAnswer(id, c); noteOf(a.ok ? 'used' : a.code, id, c); return a; },", "    run(id, c) { return runAnswer(id, c); },", 'the run\'s line'), 'no-line');
  notes.length = 0; mk(MD).run(cid, A);
  ok(notes.length === 0, 'RED CONTROL (a door with no line at the run): a run leaves no trace in the record');

  // r10989 S2 — a judged request whose engine answers a code outside the verdict table leaves its line
  const ODD = { agentReport: async () => ({ ok: false, code: 'planted_engine_code' }) };
  notes.length = 0; const DO = mk(CD, ODD); await DO.request(cid, as('vsst_wa', DO));
  ok(notes.length === 1 && notes[0].verdict === 'unavailable', '② r10989 S2: a judged request whose engine answers a code outside the verdict table leaves its line, kept as «unavailable»', notes);
  const MDS = M.load('src/server/connection-door.js', anchored(dsrc, "    const v = CM.VERDICTS.includes(verdict) ? verdict : 'unavailable';", "    const v = verdict;", 'the table'), 'odd-code');
  notes.length = 0; const DR = mk(MDS, ODD); await DR.request(cid, as('vsst_wa', DR));
  ok(notes.length === 1 && notes[0].verdict === 'planted_engine_code' && CM.useLine({ at: 1, connection: cid, conversation: CA, verdict: 'planted_engine_code' }) === null, 'RED CONTROL (today\'s door: the code handed on as it came): the record\'s model drops that line — a judged request leaves no trace', notes);

  console.log('③ THE ROUTES — who may use it, the record');
  const PAGE = { 'sec-fetch-site': 'same-origin', host: 'hub.example.test' }, BEARER = { ...PAGE, authorization: 'Bearer ' + ['vsst', 'standin0'].join('_') };
  const grants = GS.create({ memory: true });
  const LINES = [{ id: 'a1', at: 3, connection: cid, conversation: CA, job: null, verdict: 'used' }, { id: 'a2', at: 2, connection: cid, conversation: 'c0ffee00-0000-4000-8000-0000000000ff', job: null, verdict: 'not_granted' }, { id: 'a3', at: 1, connection: cid, conversation: CA, job: 'j-a', verdict: 'requested' }];
  const SUM = { whole: true, byId: { [cid]: { lastUsed: LINES[0], lines: LINES } } };
  const harness = (mod, { on = true, jobsReady = true, rec = { summary: async () => SUM }, gr = grants, st = store } = {}) => {
    const h = {};
    const app = { get: (p, f) => { h['GET ' + p] = f; }, post: (p, f) => { h['POST ' + p] = f; }, put: (p, f) => { h['PUT ' + p] = f; }, delete: (p, f) => { h['DELETE ' + p] = f; } };
    mod.registerConnectionRoutes(app, { store: st, serverSetting: (k) => (k === 'connections.cliLogins' ? on : undefined), getGrants: () => gr, getRecord: () => rec,
      activeSessions: SESS, getJobs: () => ({ ready: jobsReady, jobs: new Map([['j-a', { id: 'j-a', name: 'standin-job' }]]), labelOf: (j) => 'job ' + j.name }) });
    return async (key, headers, body = {}, params = {}, query = {}) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await h[key]({ method: key.split(' ')[0], headers, body, params, query }, res); return res; };
  };
  const call = harness(RT), callOff = harness(RT, { on: false });
  const put = await call('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'conversation', key: CA }], except: [], base: '' }, { id: cid });
  const putB = await call('PUT /api/connections/:id/grant', BEARER, { to: [{ kind: 'everyone' }], except: [] }, { id: cid });
  const putOff = await callOff('PUT /api/connections/:id/grant', PAGE, { to: [], except: [] }, { id: cid });
  const putNo = await call('PUT /api/connections/:id/grant', PAGE, { to: [], except: [] }, { id: 'cn-000000000000' });
  ok(put.statusCode === 200 && put.body.ok && J(put.body.who.to) === J([{ kind: 'conversation', key: CA }]) && J(grants.whoMayUse('connection', cid).to) === J([{ kind: 'conversation', key: CA }]) && putB.statusCode === 403 && putB.body.code === 'owner_only' && putOff.body.code === 'connections_off' && putNo.statusCode === 404 && putNo.body.code === 'no_such_connection',
    '③ WHO MAY USE IT: the person\'s page writes the ONE grant row through the grants store (it answers who now); a token caller is refused by name, the switch off refuses, no such connection by name', [put.statusCode, putB.body && putB.body.code, putOff.body && putOff.body.code, putNo.body && putNo.body.code]);
  const empty = await call('PUT /api/connections/:id/grant', PAGE, { to: [], except: [] }, { id: cid });
  ok(empty.body.ok && J(grants.whoMayUse('connection', cid)) === J({ to: [], except: [] }), '③ an empty «who» takes the row away: nobody', grants.whoMayUse('connection', cid));
  // r10989 S3 — the connections store held: the grant says that hold by name
  const HELD_STORE = { list: () => ({ connections: [], unread: 'the planted hold of the declared connections' }), get: () => null };
  const pHeld = await harness(RT, { st: HELD_STORE })('PUT /api/connections/:id/grant', PAGE, { to: [], except: [] }, { id: cid });
  const RTS = M.load('src/routes/connections.js', anchored(tsrc, "    if (held) return { ok: false, code: 'store_unreadable', error: held };", "    if (false) return { ok: false, code: 'store_unreadable', error: held };", 'the hold first'), 'no-hold');
  const pHeldRed = await harness(RTS, { st: HELD_STORE })('PUT /api/connections/:id/grant', PAGE, { to: [], except: [] }, { id: cid });
  ok(pHeld.statusCode === 503 && pHeld.body.code === 'store_unreadable' && /planted hold/.test(pHeld.body.error), '③ r10989 S3: with the connections store held, the grant answers that hold BY NAME (503 store_unreadable) — never «no such connection»', pHeld.body);
  ok(!!pHeldRed.body && pHeldRed.body.code === 'no_such_connection', 'RED CONTROL (a route with no hold check first): the page would say «no longer declared» of a connection that is', pHeldRed.body);
  // r10989 MUST 1 (the route's half) + MUST 3 (the list says whether who-may-use-what was read)
  const HELD_GRANTS = { set: () => ({ ok: false, code: 'store_unreadable', error: 'grants.json could not be read (planted)' }), whoMayUse: () => null, health: () => ({ readable: false }) };
  const pG = await harness(RT, { gr: HELD_GRANTS })('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'everyone' }], except: [], base: '' }, { id: cid });
  const RTG = M.load('src/routes/connections.js', anchored(tsrc, "    return r && r.code === 'store_unreadable' ? { ...r, code: 'grants_unreadable' } : r;", "    return r;", 'its own name'), 'grants-same-name');
  const pGRed = await harness(RTG, { gr: HELD_GRANTS })('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'everyone' }], except: [], base: '' }, { id: cid });
  const lG = await harness(RT, { gr: HELD_GRANTS })('GET /api/connections', PAGE), lOk = await call('GET /api/connections', PAGE);
  ok(pG.statusCode === 503 && pG.body.code === 'grants_unreadable' && lG.body.grantsRead === false && lOk.body.grantsRead === true,
    '③ r10989 MUST 1 / MUST 3: the GRANTS store held answers under its own name (grants_unreadable — the connections store\'s hold is store_unreadable); the list says whether who-may-use-what was read', [pG.body, lG.body && lG.body.grantsRead, lOk.body && lOk.body.grantsRead]);
  ok(!!pGRed.body && pGRed.body.code === 'store_unreadable', 'RED CONTROL (a route that hands the grants store\'s refusal on unchanged): the two stores\' holds could not be told apart', pGRed.body);
  // r10989 MUST 2 — the record answered per connection, names read live
  const g = await call('GET /api/connections/record', PAGE), gB = await call('GET /api/connections/record', BEARER);
  const gc = g.body && g.body.connections && g.body.connections[cid];
  ok(g.statusCode === 200 && !!gc && J(gc.lines.map((l) => l.who)) === J(['standin-wa', null, 'job standin-job']) && !!gc.lastUsed && gc.lastUsed.who === 'standin-wa' && !J(g.body).includes(PLANT) && gB.statusCode === 403 && gB.body.code === 'owner_only',
    '③ THE RECORD (r10989 MUST 2): ONE answer for every declared connection — its newest «used» line and newest lines, each with the name THIS hub holds now (a running conversation\'s, a listed job\'s label; none for one not running) — the person\'s page only', g.body);
  { const pers = [], REC = { summary: async (o) => { pers.push(o.per); return SUM; } }, HTTP = { host: PAGE.host, origin: `http://${PAGE.host}` }, one = harness(RT, { rec: REC });   // row B-fa62: the page's road; how many lines is asked in the body
    const gP = await one('POST /api/connections/record/read', HTTP, { per: 5 }), gG = await one('GET /api/connections/record', PAGE, {}, {}, { per: '7' }), gN = await one('GET /api/connections/record', { host: PAGE.host });
    ok(gP.statusCode === 200 && J(gP.body) === J(g.body) && gG.statusCode === 200 && gN.statusCode === 403 && J(pers) === J([5, 7]), '③ over plain http the page has the same record by POST (its GET names no page: 403); each road takes how many lines from where it is asked', [gP.statusCode, gN.statusCode, pers]); }
  const gHeld = await harness(RT, { jobsReady: false })('GET /api/connections/record', PAGE);
  ok(gHeld.statusCode === 200 && J(gHeld.body.connections[cid].lines.map((l) => l.who)) === J(['standin-wa', null, null]), '③ while the jobs engine holds (not ready), a job line is drawn with no name — never a guess from a record the engine cannot vouch for', gHeld.body);
  const gBad = await harness(RT, { rec: { summary: async () => { throw Object.assign(new Error('planted'), { code: 'EISDIR' }); } } })('GET /api/connections/record', PAGE);
  const gNone = await harness(RT, { rec: null })('GET /api/connections/record', PAGE);
  ok(gBad.statusCode === 503 && gBad.body.code === 'unavailable' && !gBad.body.connections && gNone.statusCode === 503 && gNone.body.code === 'unavailable',
    '③ r10989 MUST 3: a record the hub could not read answers 503 «unavailable» BY NAME — never an empty record; a hub with no record kept: the same', [gBad.statusCode, gNone.statusCode]);
  // r11052 T2 — a throw PAST the grant's landing (its read-back) answers saved, never «not written»
  const GR_RB = { set: () => ({ ok: true, changed: true }), whoMayUse: () => { throw new Error('planted read-back'); }, health: () => ({ readable: true }) };
  const pRB = await harness(RT, { gr: GR_RB })('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'everyone' }], except: [], base: '' }, { id: cid });
  const RTB = M.load('src/routes/connections.js', anchored(tsrc, "      try { return { ok: true, who: grants.whoMayUse('connection', id), changed: !!r.changed }; }\n      catch (e) { return { ok: true, who: null, changed: !!r.changed, readBack: false, error: `saved; who may use it now could not be read back (${(e && e.message) || e})` }; }\n", "      return { ok: true, who: grants.whoMayUse('connection', id), changed: !!r.changed };\n", 'the read-back apart'), 'readback-throws');
  const pRBRed = await harness(RTB, { gr: GR_RB })('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'everyone' }], except: [], base: '' }, { id: cid });
  ok(pRB.statusCode === 200 && pRB.body.ok === true && pRB.body.readBack === false && /could not be read back/.test(pRB.body.error || ''), '③ r11052 T2: a throw PAST the grant\'s landing answers SAVED, and what could not be read back — never «not written»', pRB.body);
  ok(pRBRed.statusCode === 500 && !!pRBRed.body && pRBRed.body.code === 'not_written', 'RED CONTROL (a route where every throw is «not written»): a saved grant would be said not saved', pRBRed.body);
  const RTR = M.load('src/routes/connections.js', anchored(tsrc, "    const why = WO.ownerPageWhy(req);\n", "    const why = null;\n", 'the owner check'), 'ownerless');
  const redPut = await harness(RTR)('PUT /api/connections/:id/grant', BEARER, { to: [{ kind: 'everyone' }], except: [], base: '' }, { id: cid });
  ok(!!redPut.body && redPut.body.ok === true, 'RED CONTROL (a grant route with no owner check): a token caller opens the connection to every agent');

  console.log('④ THE PAGE — what a person sees and presses (each pin a predicate a planted page runs too, r10989 S5)');
  const DM = await import(pathToFileURL(path.join(REPO, 'src/lib/connections-dialog-model.js')).href);
  const has = (s, src = page) => src.includes(s);
  const PIN_NAMES = (src) => has("t('A run through VibeSpace’s command is handed only these names, with the values VibeSpace’s own environment holds for them on this machine — not the conversation’s.')", src)
    && has("t('{name} — held back since {when}: its value reads as a secret, so no run is handed it.'", src) && has("t('Take the name out of the declaration (Edit…), or change the value VibeSpace runs with; the note goes by itself at the next run whose value reads plain.')", src);
  ok(PIN_NAMES(page), '④ r10802: the declaration\'s own surface says which names a run is handed and whose values; the held-back names drawn there (which name, why, since when — never the value) with what the person does');
  ok(!PIN_NAMES(page.replace('A run through VibeSpace’s command is handed only these names', 'A run is handed some names')), 'RED CONTROL (a planted page without the names sentence): the same pin, run over it, names it');
  ok(has("t('No conversation may use it yet.')") && (page.match(/principalPicker\(/g) || []).length === 1 && /function whoDialog[\s\S]*principalPicker\(/.test(page) && has("t('Who may use it')") && !/[Ww]oken/.test(page),
    '④ r10857 (7): «who may use it» said in words on the row («No conversation may use it yet.»), the picker only behind «Choose…», nothing of waking');
  ok(has("t('With the Connections switch off, what is declared is shown here as it stands; nothing can be declared, changed or removed.')") && /addBtn\.hidden = !on;/.test(page) && /if \(ctx\.canAct\) \{/.test(page) && /canAct: on,/.test(page)
    && has("ctx.canAct ? t('Take the name out of the declaration (Edit…), or change the value VibeSpace runs with; the note goes by itself at the next run whose value reads plain.')") && has("t('Change the value VibeSpace runs with, or — once the Connections switch is on again — take the name out of the declaration (Edit…); the note goes by itself at the next run whose value reads plain.')"),
    '④ the switch off: the list as it stands and its sentence; Declare, the row\'s presses and «Choose…» are not drawn; the held-back note names «Edit…» only after the switch is on again');
  ok(has("t('Runs through VibeSpace’s command')") && has("t('A direct run of the tool leaves no line here.')") && !/t\('Allow/.test(page) && has("btn(t('Sign-in…'), () => { try { app.openConnectionSignIn(r.id); } catch { } }"),
    '④ the record\'s title and its direct-run sentence; no «Allow»; «Sign-in…» opens U2\'s dialog (its four acts stay there)');
  // r10989 MUST 1 — a grant save's refusal in the grants store's own words
  const GRANT_WORDS = { not_saved: 'Not saved: nothing changed. Press Save again.', grants_unread: 'Who may use what could not be read: nothing was saved.', connections_unread: 'The declared connections could not be read: nothing was saved.',
    off: 'The Connections switch was turned off meanwhile: nothing was saved.', gone: 'This connection is no longer declared: nothing was saved.', list_changed: 'The list changed meanwhile: open «Choose…» again.', unavailable: 'Who may use what cannot be written right now: nothing was saved.',
    only_group: 'This Save would let in the child groups of a Task Group marked «only this group»: nothing was saved. Open «Choose…» again and say it with that group’s switch.' };
  const PIN_GRANT = (src) => Object.entries(GRANT_WORDS).every(([k, w]) => has(`case '${k}': return t('${w}');`, src)) && /function whoDialog[\s\S]*refusal\.textContent = grantRefusalWords\(a\);/.test(src) && !/function whoDialog[\s\S]*refusal\.textContent = refusalWords\(a\);[\s\S]*function formDialog/.test(src);
  const KINDS = { not_written: 'not_saved', grants_unreadable: 'grants_unread', store_unreadable: 'connections_unread', connections_off: 'off', no_such_connection: 'gone', except_unnamed: 'list_changed', only_unnamed: 'only_group', unavailable: 'unavailable', planted_code: 'server' };   // r11092 W6: «only this group» by its code, in the page's own words
  ok(Object.entries(KINDS).every(([c, k]) => DM.grantRefusalKind({ code: c }) === k) && DM.grantRefusalKind(null) === 'server' && PIN_GRANT(page) && has("default: return (a && (a.error || a.why)) || t('That did not go through.');"),
    '④ r10989 MUST 1: a grant save\'s refusal is said in the GRANTS store\'s own words (not written ⇒ nothing changed, press Save again; its hold ⇒ nothing was saved; the connections store\'s hold by its own words); a code no kind knows is said as the server said it', Object.keys(KINDS).map((c) => DM.grantRefusalKind({ code: c })));
  { const by = (half) => DM.grantRefusalKind({ code: 'not_written', ...(half ? { grantHalf: half } : {}) }); ok(JSON.stringify([by('given'), by('taken'), by('both'), by()]) === JSON.stringify(['not_saved', 'server', 'server', 'not_saved']), 'B-574d: not on the disk — «nothing changed» is said where nothing did; where a half of it stands, the answer\'s own words say which', [by('given'), by('taken'), by('both'), by()]); }
  ok(!PIN_GRANT(page.replace('refusal.textContent = grantRefusalWords(a);', 'refusal.textContent = refusalWords(a);')), 'RED CONTROL (today\'s page: the grant\'s refusal read through the connections store\'s table — «not written» drawn as «writes it again by itself»): the same pin names it');
  // r10989 MUST 2 / MUST 3 — the record's three states
  const NOT_NONE = (f) => f({ ok: false, code: 'unavailable', error: 'the record could not be read right now' }, cid) !== 'none' && f(null, cid) !== 'none';
  const realRec = (ans, id) => DM.rowRecord(DM.recordState(ans), id).kind;
  const todayRec = (ans, id) => { const ls = ans && ans.ok && Array.isArray(ans.lines) ? ans.lines : []; return ls.filter((l) => l.connection === id).length ? 'some' : 'none'; };
  ok(NOT_NONE(realRec) && realRec({ ok: true, connections: { [cid]: { lastUsed: null, lines: [] } } }, cid) === 'none' && realRec({ ok: true, connections: { [cid]: { lastUsed: LINES[0], lines: LINES } } }, cid) === 'some' && realRec({ ok: true, connections: {} }, cid) === 'notyet' && DM.rowRecord(DM.recordState({ ok: false, error: 'planted' }), cid).why === 'planted',
    '④ r10989 MUST 2 / MUST 3: a record not read (its 503, a failed fetch) is NOT READ with its why — never none; none only where the answer read THIS connection whole; a row the answer does not name is NOT READ YET (r11052 T5: never «could not be read»)');
  ok(!NOT_NONE(todayRec), 'RED CONTROL (today\'s page: a 503 read as an empty window): the record not read is drawn as «no run»');
  // r10989 MUST 3 — who may use it: three states
  const NOT_NOBODY = (f) => f('loading', { to: [{ kind: 'everyone' }] }) !== 'nobody' && f('loading', null) !== 'nobody' && f('failed', null) !== 'nobody';
  const realWho = (m, s) => DM.whoState(m, s).kind, todayWho = (m, s) => (!s || !Array.isArray(s.to) || !s.to.length ? 'nobody' : 'some');
  ok(NOT_NOBODY(realWho) && realWho('in', null) === 'nobody' && realWho('in', { to: [{ kind: 'everyone' }] }) === 'some' && realWho('failed', { to: [{ kind: 'everyone' }] }) === 'unread',
    '④ r10989 MUST 3: before the grants mirror is in, or where its start failed (or the hub says its grants store is held), «who may use it» is NOT READ — never «No conversation may use it yet.»');
  ok(!NOT_NOBODY(todayWho), 'RED CONTROL (today\'s page: the mirror not yet in read as nobody)');
  const PIN_STATES = (src) => has("import { recordState, rowRecord, whoState, grantRefusalKind, lastWakeWords } from './connections-dialog-model.js';", src) && has('const rec = rowRecord(ctx.record, r.id);', src)
    && has("record: recordState(rec), grants: r.grantsRead === false || held ? 'failed' : mirror", src) && has("t('The record could not be read right now.')", src) && has("t('Who may use it could not be read.')", src) && has("t('Who may use it is not read yet.')", src)
    && has("if (ctx.canAct && (ws.kind === 'nobody' || ws.kind === 'some')) who.append(btn(t('Choose…')", src) && !has("t('No line yet.')", src) && (src.match(/t\('No run through VibeSpace’s command yet\.'\)/g) || []).length === 1;
  ok(PIN_STATES(page), '④ the page draws each read in its three states from the model; «Choose…» only where who-may-use-it was read; r10989 P1: «none» said ONCE a row');
  ok(!PIN_STATES(page.replace("record: recordState(rec), grants: r.grantsRead === false || held ? 'failed' : mirror", "record: recordState(rec), grants: 'in'")), 'RED CONTROL (a page that takes the mirror as in before it is): the same pin names it');
  // r10989 S1 / S4 / P2
  const PIN_REDRAW = (src) => has('if (!live || my !== gen) return;', src) && /askT = setTimeout\(\(\) => \{ askT = null; refresh\(\); \}, Math\.max\(0, lastAt \+ 1000 - Date\.now\(\)\)\)/.test(src) && has('const onAny = () => { ask(); };', src) && has("const onMsg = (m) => { if (m && m.type === 'connection-record') ask(); };", src) && has('refresh: ask,', src) && has("app?.settings?.on?.('connections.cliLogins', onSwitch)", src) && has("app?.settings?.off?.('connections.cliLogins', onSwitch)", src);
  ok(PIN_REDRAW(page), '④ r10989 S1 / S4 + r11052 T6: the newest draw wins; ONE refresh a second at most, whatever asked (a mirror change, the record\'s frame, the switch, a press); the switch going off redraws the open dialog (its listener ends with it)');
  // r11052 THE MUST — the grants mirror's start: its ANSWER read, asked again at every refresh
  const PIN_MIRROR = (src) => has("mirror = okIn === true ? 'in' : 'failed';", src) && has("if (mirror !== 'in') await askGrants();", src) && !/ss\.init\('grants'\)\.then\(\(\) =>/.test(src);
  ok(PIN_MIRROR(page) && DM.whoState('failed', { to: [{ kind: 'everyone' }] }).kind === 'unread', '④ r11052 THE MUST: the grants mirror\'s start is READ by its answer (false ⇒ failed: «Who may use it could not be read.», no «Choose…», so no empty pick and no Save that replaces a standing grant) and asked again at every refresh');
  ok(!PIN_MIRROR(page.replace("mirror = okIn === true ? 'in' : 'failed';", "mirror = 'in';")), 'RED CONTROL (this dialog at f79e25028: any answer taken as «in»): the same pin names it');
  // r11052 T3 — ONE failure, ONE place: the dialog's own line while it stands; a toast only once it is closed
  const PIN_ONE_PLACE = (src) => has('if (!open) showToast(refusal.textContent', src) && has('if (!open) showToast(said.textContent', src) && has('if (!(a && a.ok) && !ctx.open()) showToast(text', src)
    && !/showToast\(refusal\.textContent, \{ type: 'error' \}\); return false;/.test(src.replace('if (!open) showToast(refusal.textContent', ''));
  ok(PIN_ONE_PLACE(page), '④ r11052 T3: a refused save is said in its dialog\'s (or its row\'s) own line — a toast only once the dialog was closed before the answer came');
  ok(!PIN_ONE_PLACE(page.replace('if (!open) showToast(refusal.textContent', 'showToast(refusal.textContent')), 'RED CONTROL (the who dialog at f79e25028: its line AND a toast at once): the same pin names it');
  // r11052 T4 — the page that flips the switch draws from what it set
  ok(has('const onSwitch = (v) => { switchSeen = v === true; ask(); };') && has('const on = switchSeen === null ? r.on === true : switchSeen;'), '④ r11052 T4: the page that flips the switch draws from what it set — never the hub\'s echo of the old value');
  ok(has("if (rec.kind === 'notyet') recEl.append(el('div', 'bnew-hint connection-record-notyet', t('Not read yet')));"), '④ r11052 T5: a row declared between the two reads of one refresh says «Not read yet», not red');
  ok(has("if (!subscribed && live) { subscribed = true;"), '④ r11092 W4: the grants listener is laid ONLY while the dialog stands (a close during the load leaves none)');
  ok(has("const onRead = (name) => { if (name === 'grants') ask(); };") && has('offRead = ss?.onRead?.(onRead) || null;') && has('try { offRead?.(); } catch { }'), '④ r11092 W5: the grants store\'s being READ asks one refresh (an empty store tells no key); its listener leaves with the dialog');
  ok(!PIN_REDRAW(page.replace('if (!live || my !== gen) return;', 'if (!live) return;')), 'RED CONTROL (today\'s refresh: no sequence): the same pin names it');
  ok(/\.connection-field-said, \.connection-form-said, \.connection-who-refusal, \.connection-record-unread, \.connection-who-unread \{ color: var\(--red\); \}/.test(read('public/style.css')), '④ r10989 P2: a refused field\'s words — and every refusal the dialog says — read as a refusal (the theme\'s own error colour)');
  const sch = read('src/lib/settings-schema.js'), sui = read('src/lib/settings-ui.js'), sf = read('src/lib/setup-flows.js');
  ok(/'connections\.cliLogins': \{[\s\S]{0,600}door: 'connections',/.test(sch) && /connections: \{ label: \(\) => t\('Connections…'\), when: \(app\) => typeof app\._openConnections === 'function'/.test(sui) && /_openConnections\(\) \{ return openConnectionsDialog\(this\); \}/.test(sf),
    '④ the entry: the switch row\'s door «Connections…» (settings-ui SETTINGS_DOORS) opens the dialog');

  console.log('⑤ THE SYNC STORE\'s START — every caller a row (主开发 r11052: an answer that decides a «none» sentence or what a Save sends is READ)');
  // the store answers its start with false and NEVER rejects: a caller that takes ANY answer as «read» says «none» (or sends an empty
  // pick) of a store it never read. Each caller is a row — «reads» (its pin: the answer read), «trigger» (the mirror only asks a
  // refresh; the file never reads the mirror's data — checked), «layout» (no «none» sentence and no pick: its why). A caller on no row
  // is red; a row with no caller is dead.
  // r11092 W3: EVERY start over src, whatever its receiver is named (the boot's own `_stateSync`, a planted `x`) — a store's name or a
  // constant as its one argument
  const LIBS = execFileSync('git', ['ls-files', '--', 'src'], { cwd: REPO, encoding: 'utf8', env: gitEnvFrom(process.env) }).split('\n').filter((f) => /\.(?:c?js|mjs)$/.test(f) && fs.existsSync(path.join(REPO, f)));
  const START_RE = /\.init\??\.?\(\s*(?:'([\w-]+)'|"([\w-]+)"|([A-Z_][A-Z0-9_]*))\s*\)/g;
  const startsOf = (files) => { const by = new Map(); for (const [f, src] of files) for (const m of src.matchAll(START_RE)) { const k = `${f} ${m[1] || m[2] || m[3]}`; by.set(k, (by.get(k) || 0) + 1); } return by; };
  const START_ROWS = {
    'src/lib/connections-dialog.js grants': { kind: 'reads', n: 1, pin: "mirror = okIn === true ? 'in' : 'failed';", why: 'the dialog: false ⇒ «could not be read», no «Choose…»; asked again at every refresh (U4\'s second follow)' },
    'src/lib/connections-dialog.js connections': { kind: 'trigger', n: 1, why: 'the list is GET /api/connections (its hold said by name); the mirror only asks a refresh' },
    'src/lib/connection-sign-in.js connections': { kind: 'reads', n: 1, pin: "read = (await ss?.init?.('connections')) === true;", why: 'U2\'s open: «no longer declared» only of a store that was read; a failed read says so (U4\'s second follow)' },
    'src/lib/may-use-section.js grants': { kind: 'trigger', n: 1, why: 'the section is GET /api/may-use (the hub judges each door); the mirror only asks a repaint' },
    'src/lib/new-session-form.js grants': { kind: 'trigger', n: 1, why: 'the form re-reads its own GETs (reread); no pick is built from the mirror' },
    'src/lib/team-places.js grants': { kind: 'trigger', n: 1, why: 'who has a thing through a team is GET /api/teams/places, what could not be read said there; the mirror only asks for it again' },
    'src/lib/team-uses.js grants': { kind: 'trigger', n: 1, why: 'the list is GET /api/teams/:id/uses (the hub judges each door), what could not be read said there; the mirror only asks for it again' },
    'src/lib/frontends-dialog.js frontends': { kind: 'trigger', n: 1, why: 'the list is POST /api/frontends/read; the mirror only asks a refresh' },
    'src/lib/browser-peer-links.js peer-link-copies': { kind: 'trigger', n: 1, why: 'the list is GET /api/browser/peer-links (its unread said); the mirror only asks a refresh' },
    'src/lib/doc-window-ui.js drafts': { kind: 'reads', n: 1, pin: "if (!sync || !(await sync.init('drafts')) || signal.aborted) return;", why: 'the Doc window leaves the browser\'s old copy alone on false' },
    'src/lib/feedback-sheet.js STORE': { kind: 'reads', n: 1, pin: 'if (ok === false) loading = null;', why: 'a failed first load is asked again at the next open; «No reports yet» is unread while held' },
    'src/lib/utils.js drafts': { kind: 'boot', n: 1, why: 'the page\'s boot starts the drafts mirror and IGNORES the answer; since row B-96af a failed start is held as a hold is (the composer\'s placeholder says it; a typed draft is joined, never written over) and asked again on its steps' },
    'src/lib/utils.js uploads': { kind: 'boot', n: 1, why: 'the page\'s boot starts the uploads mirror and IGNORES the answer; since row B-96af a failed start is held as a hold is (the list\'s note says it; Clear History refused by name) and asked again on its steps' },
    'src/lib/stage-manager.js stage': { kind: 'layout', n: 2, why: 'the Stage\'s own geometry (hero, slot, grid): no «none» sentence and no pick a Save sends — a false start draws the default stage, and a set is only the person\'s own move' },
  };
  const startVerdict = (files) => {
    const by = startsOf(files), bad = [];
    for (const [k, n] of by) { const row = START_ROWS[k]; if (!row) bad.push(`${k}: a caller of the store's start on NO row — read its answer, or say why a false cannot make it say «none» or send a pick`); else if (row.n !== n) bad.push(`${k}: ${n} call(s), the row says ${row.n}`); }
    for (const k of Object.keys(START_ROWS)) if (!by.has(k)) bad.push(`${k}: a row with no caller (dead)`);
    for (const [k, row] of Object.entries(START_ROWS)) {
      const [f, store] = k.split(' '); const src = (files.find(([x]) => x === f) || [])[1] || '';
      if (row.kind === 'reads' && !src.includes(row.pin)) bad.push(`${k}: «reads», but its pin is gone: ${row.pin}`);
      if (row.kind === 'trigger' && new RegExp(`\\.(?:get|getAll)\\??\\.?\\(\\s*'${store}'`).test(src)) bad.push(`${k}: «trigger», but the file reads the mirror's data — its answer decides then`);
    }
    return { by, bad };
  };
  const TREE = LIBS.map((f) => [f, read(f)]);
  const SV = startVerdict(TREE);
  ok(SV.bad.length === 0 && SV.by.size === Object.keys(START_ROWS).length, `⑤ every caller of the sync store's start is a row (${[...SV.by.values()].reduce((a, b) => a + b, 0)} calls in ${SV.by.size} rows: ${Object.values(START_ROWS).filter((r) => r.kind === 'reads').length} read the answer, ${Object.values(START_ROWS).filter((r) => r.kind === 'trigger').length} only ask a refresh, ${Object.values(START_ROWS).filter((r) => r.kind === 'layout').length} layout, ${Object.values(START_ROWS).filter((r) => r.kind === 'boot').length} the boot\'s own — every start over src)`, SV.bad);
  const PLANTED = [...TREE, ['src/lib/planted-who.js', "const x = getStateSync();\nx.init('grants').then(() => { mirror = 'in'; });\n"]];
  ok(startVerdict(PLANTED).bad.some((x) => x.startsWith('src/lib/planted-who.js grants: a caller of the store\'s start on NO row')), 'RED CONTROL (a planted caller under ANOTHER name, taking any answer as read): on no row, named (r11092 W3)');
  const PLANTED_OUT = [...TREE, ['src/server/planted-start.js', "const s = page.sync;\ns.init('stage');\n"]];
  ok(startVerdict(PLANTED_OUT).bad.some((x) => x.startsWith('src/server/planted-start.js stage: a caller of the store\'s start on NO row')), 'RED CONTROL (a start outside src/lib): named');
  const TRIG = TREE.map(([f, s]) => (f === 'src/lib/may-use-section.js' ? [f, s + "\nconst planted = sync.get('grants', 'k');\n"] : [f, s]));
  ok(startVerdict(TRIG).bad.some((x) => x.startsWith('src/lib/may-use-section.js grants: «trigger», but the file reads the mirror')), 'RED CONTROL (a «trigger» row whose file starts reading the mirror\'s data): named');
  const TODAY_DLG = TREE.map(([f, s]) => (f === 'src/lib/connections-dialog.js' ? [f, s.replace("mirror = okIn === true ? 'in' : 'failed';", "mirror = 'in';")] : [f, s]));
  ok(startVerdict(TODAY_DLG).bad.some((x) => x.startsWith('src/lib/connections-dialog.js grants: «reads», but its pin is gone')), 'RED CONTROL (this dialog at f79e25028: any answer taken as «in»): its row names it');

  console.log('⑥ THE STORE\'s START IS NEVER STUCK (src/lib/utils.js StateSync, the real class in a fake world — r11052)');
  const utilsSrc = read('src/lib/utils.js');
  const c0 = utilsSrc.indexOf('class StateSync {'), c1 = utilsSrc.indexOf('\nlet _stateSync = null;');
  const CLASS = c0 > 0 && c1 > c0 ? utilsSrc.slice(c0, c1) : '';
  const { arrivalVerdict } = require('../src/sync-arrival.js');
  const syncWith = (cls, plan) => {
    let n = 0; const globals = []; let gateOpen = null; const gateP = new Promise((r) => { gateOpen = r; });   // r11221 K7: a re-ask whose answer waits
    const fetchFake = async () => {
      const step = plan[Math.min(n, plan.length - 1)]; n++;
      if (step === 'throw') throw new Error('planted: no answer');
      if (step === 'held') return { ok: false, json: async () => ({ held: true, code: 'store_unreadable', putbacks: [] }) };
      if (step === 'snapThenThrow') { for (const h of globals) h({ type: 'state-snapshot', store: 'grants', data: { k: 'y' }, version: 5 }); throw new Error('planted: no answer, a snapshot in meanwhile'); }
      if (step === 'gate') { await gateP; return { ok: true, json: async () => ({ data: { k: 'v' }, version: 3 }) }; }
      if (step === 'opThenOld') { for (const h of globals) h({ type: 'state-sync', store: 'grants', op: 'set', key: 'late', value: 'newer', version: 9 }); return { ok: true, json: async () => ({ data: { k: 'v' }, version: 3 }) }; }
      return { ok: true, json: async () => ({ data: { k: 'v' }, version: 3 }) };
    };
    const sentMsgs = [];
    const ws = { onGlobal: (h) => globals.push(h), onStateChange: () => { }, send: (m) => { sentMsgs.push(m); } };
    const StateSyncCls = new Function('fetch', 'arrivalVerdict', 'setTimeout', 'clearTimeout', cls + '\nreturn StateSync;')(fetchFake, arrivalVerdict, () => 0, () => { });   // row B-96af: the re-ask's step clock held still here (its legs: test-sync-failed-start)
    return { sync: new StateSyncCls(ws), fetches: () => n, push: (m) => { for (const h of globals) h(m); }, sent: () => sentMsgs, release: () => gateOpen() };
  };
  const A1 = syncWith(CLASS, ['throw', 'ok']);
  const a1 = await A1.sync.init('grants'), a2 = await A1.sync.init('grants');
  ok(!!CLASS && a1 === false && a2 === true && A1.fetches() === 2 && A1.sync.get('grants', 'k') === 'v', '⑥ NO STATE IS STUCK: a start that got no answer answers false — and the next caller\'s init asks it again: read now', { a1, a2, fetches: A1.fetches() });
  const B1 = syncWith(CLASS, ['held', 'ok']);
  const b1 = await B1.sync.init('grants'), b2 = await B1.sync.init('grants');
  ok(b1 === false && b2 === false && B1.fetches() === 1, '⑥ a HELD store is not asked again by a caller — it waits for the hub\'s own lift (its snapshot)', { b1, b2, fetches: B1.fetches() });
  B1.push({ type: 'state-snapshot', store: 'grants', data: { k: 'w' }, version: 4 });
  const b3 = await B1.sync.init('grants');
  ok(b3 === true && B1.sync.get('grants', 'k') === 'w' && B1.fetches() === 1, '⑥ …once the lift\'s snapshot lands, the next init answers READ (no fetch)', { b3 });
  const C1 = syncWith(CLASS, ['throw']);
  await C1.sync.init('grants'); C1.push({ type: 'state-snapshot', store: 'grants', data: { k: 'x' }, version: 2 });
  const c3 = await C1.sync.init('grants');
  ok(c3 === true && C1.sync.get('grants', 'k') === 'x' && C1.fetches() === 1, '⑥ a resync\'s snapshot after a failed start marks it read: the next init answers true without a fetch', { c3 });
  const OLD_CLASS = CLASS.replace("    if (had && had.failed && (!had.unread || had.unread.failed) && typeof had.reload === 'function') { had.failed = false; had.again = true; had.loaded = had.reload(); }   // row B-96af: a failed start's unread mark is its own (never a hold's)\n", '');
  const R1 = syncWith(OLD_CLASS, ['throw', 'ok']);
  const r1 = await R1.sync.init('grants'), r2 = await R1.sync.init('grants');
  ok(OLD_CLASS !== CLASS && r1 === false && r2 === false, 'RED CONTROL (a store with no re-ask — the page at f79e25028): a failed start is held for the life of the page; every later init answers false', { r1, r2 });
  // r11092 W1 — a start asked again arrives through the snapshot's door
  const W1_LINE = CLASS.split('\n').find((l) => l.startsWith('        if (again) { const late = '));
  const J2_FIRST = CLASS.split('\n').find((l) => l.startsWith('        if (s.typedWhileUnread || s.changedWhileUnread) { this._applySnapshot('));   // r11162 J2's road for a set made while the first read was out
  const W1_TIP = W1_LINE && J2_FIRST ? CLASS.replace(W1_LINE + '\n', '').replace(J2_FIRST + '\n', '') : CLASS;   // the class at 3b4958d29: the answer written straight over the data (neither the re-ask's door nor J2's)
  const w1Run = async (cls) => {
    const W = syncWith(cls, ['throw', 'ok']); const told = [];
    const firstLoad = W.sync.init('grants'); W.sync.set('grants', 'mine', 'own');   // the page's own set, made while the first start is out — r11162 J2: KEPT as while unread, never sent over a value the page has not read
    await firstLoad; W.sync.on('grants', '*', (v, k) => told.push(k));
    const again = await W.sync.init('grants');
    return { again, mine: W.sync.get('grants', 'mine'), k: W.sync.get('grants', 'k'), told, sentSets: W.sent().filter((m) => m && m.type === 'state-set').length };
  };
  const w1 = await w1Run(CLASS), w1Red = await w1Run(W1_TIP);
  ok(!!W1_LINE && !!J2_FIRST && w1.again === true && w1.k === 'v' && w1.told.includes('k') && w1.sentSets === 0, '⑥ r11092 W1: a start asked again arrives through the snapshot\'s door — a listener is told what changed; the page\'s own set made while the first start was out was never sent (r11162 J2), a structured unit the read answers', w1);
  ok(!w1Red.told.includes('k'), 'RED CONTROL (the class at 3b4958d29: the answer written straight over the data): nobody is told', w1Red);
  const w1b = syncWith(CLASS, ['throw', 'opThenOld']);
  await w1b.sync.init('grants'); const w1bA = await w1b.sync.init('grants');
  ok(w1bA === true && w1b.sync.get('grants', 'late') === 'newer' && w1b.sync.get('grants', 'k') === 'v', '⑥ r11092 W1: an op that landed while the second read was out (version 9) stands over the older answer (version 3) — the newer wins', { late: w1b.sync.get('grants', 'late') });
  // r11221 K7 — W1's other half: an own PENDING set (made AFTER a read: a whole state landed while the re-ask was out) survives that re-ask's answer
  const EPOCH_LINE = CLASS.split('\n').find((l) => l.startsWith('        if ((s.snapEpoch || 0) !== epoch) {'));
  const K7_TIP = W1_TIP && EPOCH_LINE ? W1_TIP.replace(EPOCH_LINE + '\n', '') : null;   // a class that writes a late answer straight over the data
  const k7Run = async (cls) => {
    const W = syncWith(cls, ['throw', 'gate']);
    await W.sync.init('grants');                                   // the first start fails
    const again = W.sync.init('grants');                           // asked again: its answer waits
    W.push({ type: 'state-snapshot', store: 'grants', data: { k: 'x' }, version: 2 });   // a whole state lands meanwhile (a resync): READ
    W.sync.set('grants', 'mine', 'own');                           // the page's own set AFTER that read: out, no ack — PENDING
    W.release(); const a = await again;
    return { a, mine: W.sync.get('grants', 'mine'), sentSets: W.sent().filter((m) => m && m.type === 'state-set').length };
  };
  const k7 = await k7Run(CLASS), k7Red = K7_TIP ? await k7Run(K7_TIP) : null;
  ok(!!EPOCH_LINE && k7.a === true && k7.mine === 'own' && k7.sentSets === 1, '⑥ r11221 K7: an own set made AFTER a read is sent and PENDING when the re-ask\'s answer lands — it keeps its value', k7);
  ok(!!k7Red && k7Red.mine !== 'own', 'RED CONTROL (a class that writes a late answer straight over the data): the own pending set is lost', k7Red);
  // r11092 W2 — a failed start while a snapshot landed is READ
  const W2_TIP = CLASS.replace("      } catch { s.reading = false; s.readingOps = null; if ((s.snapEpoch || 0) !== epoch) return true; s.failed = true; this._markFailed(storeName); return false; }", "      } catch { s.reading = false; s.readingOps = null; s.failed = true; this._markFailed(storeName); return false; }");   // row B-96af: the catch marks a failed start
  const w2Run = async (cls) => { const W = syncWith(cls, ['snapThenThrow']); return { a: await W.sync.init('grants'), k: W.sync.get('grants', 'k') }; };
  const w2 = await w2Run(CLASS), w2Red = await w2Run(W2_TIP);
  ok(W2_TIP !== CLASS && w2.a === true && w2.k === 'y', '⑥ r11092 W2: a start that got no answer while a snapshot landed answers READ (true), never «failed»', w2);
  ok(w2Red.a === false, 'RED CONTROL (the catch that marks «failed» whatever arrived): a store that IS read answers false', w2Red);
  // r11092 W5 — a store that becomes read is told (an EMPTY store tells no key)
  const W5_TIP = CLASS.replace("    if (becameRead) this._tellRead(storeName);   // r11092 W5: an EMPTY store's lift or resync tells no key — its being read is told\n", '');
  const w5Run = async (cls) => { const W = syncWith(cls, ['throw']); const read = []; if (typeof W.sync.onRead === 'function') W.sync.onRead((n) => read.push(n)); await W.sync.init('grants'); W.push({ type: 'state-snapshot', store: 'grants', data: {}, version: 1 }); return read; };
  const w5 = await w5Run(CLASS), w5Red = await w5Run(W5_TIP);
  ok(W5_TIP !== CLASS && J(w5) === J(['grants']), '⑥ r11092 W5: an EMPTY store\'s snapshot after a failed start tells no key — its being READ is told (onRead), so an open dialog asks one refresh', w5);
  ok(J(w5Red) === '[]', 'RED CONTROL (a class that tells no read): the open dialog keeps «could not be read» for a store that is read', w5Red);
} catch (e) {
  ok(false, 'the suite did not throw', e && e.stack);
}
report();
