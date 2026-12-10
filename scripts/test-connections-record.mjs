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
// Made-up names only (standin, gate.example.test). Run: node scripts/test-connections-record.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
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
  const mk = (mod = CD, eng = engine) => mod.create({ activeSessions: SESS, getStore: () => store, getEngine: () => eng, getGrants: () => ({ rowsFor: (d, id) => (d === 'connection' && id === cid ? grantRows : []) }),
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
    return async (key, headers, body = {}, params = {}, query = {}) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await h[key]({ headers, body, params, query }, res); return res; };
  };
  const call = harness(RT), callOff = harness(RT, { on: false });
  const put = await call('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'conversation', key: CA }], except: [] }, { id: cid });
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
  const pG = await harness(RT, { gr: HELD_GRANTS })('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'everyone' }], except: [] }, { id: cid });
  const RTG = M.load('src/routes/connections.js', anchored(tsrc, "    return r && r.code === 'store_unreadable' ? { ...r, code: 'grants_unreadable' } : r;", "    return r;", 'its own name'), 'grants-same-name');
  const pGRed = await harness(RTG, { gr: HELD_GRANTS })('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'everyone' }], except: [] }, { id: cid });
  const lG = await harness(RT, { gr: HELD_GRANTS })('GET /api/connections', PAGE), lOk = await call('GET /api/connections', PAGE);
  ok(pG.statusCode === 503 && pG.body.code === 'grants_unreadable' && lG.body.grantsRead === false && lOk.body.grantsRead === true,
    '③ r10989 MUST 1 / MUST 3: the GRANTS store held answers under its own name (grants_unreadable — the connections store\'s hold is store_unreadable); the list says whether who-may-use-what was read', [pG.body, lG.body && lG.body.grantsRead, lOk.body && lOk.body.grantsRead]);
  ok(!!pGRed.body && pGRed.body.code === 'store_unreadable', 'RED CONTROL (a route that hands the grants store\'s refusal on unchanged): the two stores\' holds could not be told apart', pGRed.body);
  // r10989 MUST 2 — the record answered per connection, names read live
  const g = await call('GET /api/connections/record', PAGE), gB = await call('GET /api/connections/record', BEARER);
  const gc = g.body && g.body.connections && g.body.connections[cid];
  ok(g.statusCode === 200 && !!gc && J(gc.lines.map((l) => l.who)) === J(['standin-wa', null, 'job standin-job']) && !!gc.lastUsed && gc.lastUsed.who === 'standin-wa' && !J(g.body).includes(PLANT) && gB.statusCode === 403 && gB.body.code === 'owner_only',
    '③ THE RECORD (r10989 MUST 2): ONE answer for every declared connection — its newest «used» line and newest lines, each with the name THIS hub holds now (a running conversation\'s, a listed job\'s label; none for one not running) — the person\'s page only', g.body);
  const gHeld = await harness(RT, { jobsReady: false })('GET /api/connections/record', PAGE);
  ok(gHeld.statusCode === 200 && J(gHeld.body.connections[cid].lines.map((l) => l.who)) === J(['standin-wa', null, null]), '③ while the jobs engine holds (not ready), a job line is drawn with no name — never a guess from a record the engine cannot vouch for', gHeld.body);
  const gBad = await harness(RT, { rec: { summary: async () => { throw Object.assign(new Error('planted'), { code: 'EISDIR' }); } } })('GET /api/connections/record', PAGE);
  const gNone = await harness(RT, { rec: null })('GET /api/connections/record', PAGE);
  ok(gBad.statusCode === 503 && gBad.body.code === 'unavailable' && !gBad.body.connections && gNone.statusCode === 503 && gNone.body.code === 'unavailable',
    '③ r10989 MUST 3: a record the hub could not read answers 503 «unavailable» BY NAME — never an empty record; a hub with no record kept: the same', [gBad.statusCode, gNone.statusCode]);
  const RTR = M.load('src/routes/connections.js', anchored(tsrc, "    const why = WO.ownerPageWhy(req);\n", "    const why = null;\n", 'the owner check'), 'ownerless');
  const redPut = await harness(RTR)('PUT /api/connections/:id/grant', BEARER, { to: [{ kind: 'everyone' }], except: [] }, { id: cid });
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
    off: 'The Connections switch was turned off meanwhile: nothing was saved.', gone: 'This connection is no longer declared: nothing was saved.', list_changed: 'The list changed meanwhile: open «Choose…» again.', unavailable: 'Who may use what cannot be written right now: nothing was saved.' };
  const PIN_GRANT = (src) => Object.entries(GRANT_WORDS).every(([k, w]) => has(`case '${k}': return t('${w}');`, src)) && /function whoDialog[\s\S]*refusal\.textContent = grantRefusalWords\(a\);/.test(src) && !/function whoDialog[\s\S]*refusal\.textContent = refusalWords\(a\);[\s\S]*function formDialog/.test(src);
  const KINDS = { not_written: 'not_saved', grants_unreadable: 'grants_unread', store_unreadable: 'connections_unread', connections_off: 'off', no_such_connection: 'gone', except_unnamed: 'list_changed', only_unnamed: 'list_changed', unavailable: 'unavailable', planted_code: 'server' };
  ok(Object.entries(KINDS).every(([c, k]) => DM.grantRefusalKind({ code: c }) === k) && DM.grantRefusalKind(null) === 'server' && PIN_GRANT(page) && has("default: return (a && (a.error || a.why)) || t('That did not go through.');"),
    '④ r10989 MUST 1: a grant save\'s refusal is said in the GRANTS store\'s own words (not written ⇒ nothing changed, press Save again; its hold ⇒ nothing was saved; the connections store\'s hold by its own words); a code no kind knows is said as the server said it', Object.keys(KINDS).map((c) => DM.grantRefusalKind({ code: c })));
  ok(!PIN_GRANT(page.replace('refusal.textContent = grantRefusalWords(a);', 'refusal.textContent = refusalWords(a);')), 'RED CONTROL (today\'s page: the grant\'s refusal read through the connections store\'s table — «not written» drawn as «writes it again by itself»): the same pin names it');
  // r10989 MUST 2 / MUST 3 — the record's three states
  const NOT_NONE = (f) => f({ ok: false, code: 'unavailable', error: 'the record could not be read right now' }, cid) !== 'none' && f(null, cid) !== 'none';
  const realRec = (ans, id) => DM.rowRecord(DM.recordState(ans), id).kind;
  const todayRec = (ans, id) => { const ls = ans && ans.ok && Array.isArray(ans.lines) ? ans.lines : []; return ls.filter((l) => l.connection === id).length ? 'some' : 'none'; };
  ok(NOT_NONE(realRec) && realRec({ ok: true, connections: { [cid]: { lastUsed: null, lines: [] } } }, cid) === 'none' && realRec({ ok: true, connections: { [cid]: { lastUsed: LINES[0], lines: LINES } } }, cid) === 'some' && realRec({ ok: true, connections: {} }, cid) === 'unread' && DM.rowRecord(DM.recordState({ ok: false, error: 'planted' }), cid).why === 'planted',
    '④ r10989 MUST 2 / MUST 3: a record not read (its 503, a failed fetch) is NOT READ with its why — never none; none only where the answer read THIS connection whole; a row the answer does not name is not read');
  ok(!NOT_NONE(todayRec), 'RED CONTROL (today\'s page: a 503 read as an empty window): the record not read is drawn as «no run»');
  // r10989 MUST 3 — who may use it: three states
  const NOT_NOBODY = (f) => f('loading', { to: [{ kind: 'everyone' }] }) !== 'nobody' && f('loading', null) !== 'nobody' && f('failed', null) !== 'nobody';
  const realWho = (m, s) => DM.whoState(m, s).kind, todayWho = (m, s) => (!s || !Array.isArray(s.to) || !s.to.length ? 'nobody' : 'some');
  ok(NOT_NOBODY(realWho) && realWho('in', null) === 'nobody' && realWho('in', { to: [{ kind: 'everyone' }] }) === 'some' && realWho('failed', { to: [{ kind: 'everyone' }] }) === 'unread',
    '④ r10989 MUST 3: before the grants mirror is in, or where its start failed (or the hub says its grants store is held), «who may use it» is NOT READ — never «No conversation may use it yet.»');
  ok(!NOT_NOBODY(todayWho), 'RED CONTROL (today\'s page: the mirror not yet in read as nobody)');
  const PIN_STATES = (src) => has("import { recordState, rowRecord, whoState, grantRefusalKind } from './connections-dialog-model.js';", src) && has('const rec = rowRecord(ctx.record, r.id);', src)
    && has("record: recordState(rec), grants: r.grantsRead === false ? 'failed' : mirror", src) && has("t('The record could not be read right now.')", src) && has("t('Who may use it could not be read.')", src) && has("t('Who may use it is not read yet.')", src)
    && has("if (ctx.canAct && (ws.kind === 'nobody' || ws.kind === 'some')) who.append(btn(t('Choose…')", src) && !has("t('No line yet.')", src) && (src.match(/t\('No run through VibeSpace’s command yet\.'\)/g) || []).length === 1;
  ok(PIN_STATES(page), '④ the page draws each read in its three states from the model; «Choose…» only where who-may-use-it was read; r10989 P1: «none» said ONCE a row');
  ok(!PIN_STATES(page.replace("record: recordState(rec), grants: r.grantsRead === false ? 'failed' : mirror", "record: recordState(rec), grants: 'in'")), 'RED CONTROL (a page that takes the mirror as in before it is): the same pin names it');
  // r10989 S1 / S4 / P2
  const PIN_REDRAW = (src) => has('if (!live || my !== gen) return;', src) && /frameT = setTimeout\(\(\) => \{ frameT = null; refresh\(\); \}, 1000\)/.test(src) && has("app?.settings?.on?.('connections.cliLogins', onSwitch)", src) && has("app?.settings?.off?.('connections.cliLogins', onSwitch)", src);
  ok(PIN_REDRAW(page), '④ r10989 S1 / S4: the newest draw wins; the record\'s frames coalesce to ONE re-read a second; the switch going off redraws the open dialog (its listener ends with it)');
  ok(!PIN_REDRAW(page.replace('if (!live || my !== gen) return;', 'if (!live) return;')), 'RED CONTROL (today\'s refresh: no sequence): the same pin names it');
  ok(/\.connection-field-said, \.connection-form-said, \.connection-who-refusal, \.connection-record-unread, \.connection-who-unread \{ color: var\(--red\); \}/.test(read('public/style.css')), '④ r10989 P2: a refused field\'s words — and every refusal the dialog says — read as a refusal (the theme\'s own error colour)');
  const sch = read('src/lib/settings-schema.js'), sui = read('src/lib/settings-ui.js'), sf = read('src/lib/setup-flows.js');
  ok(/'connections\.cliLogins': \{[\s\S]{0,600}door: 'connections',/.test(sch) && /connections: \{ label: \(\) => t\('Connections…'\), when: \(app\) => typeof app\._openConnections === 'function'/.test(sui) && /_openConnections\(\) \{ return openConnectionsDialog\(this\); \}/.test(sf),
    '④ the entry: the switch row\'s door «Connections…» (settings-ui SETTINGS_DOORS) opens the dialog');
} catch (e) {
  ok(false, 'the suite did not throw', e && e.stack);
}
report();
