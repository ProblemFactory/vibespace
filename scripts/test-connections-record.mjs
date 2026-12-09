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
// Made-up names only (standin, gate.example.test). Run: node scripts/test-connections-record.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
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
  const mk = (mod = CD) => mod.create({ activeSessions: SESS, getStore: () => store, getEngine: () => engine, getGrants: () => ({ rowsFor: (d, id) => (d === 'connection' && id === cid ? grantRows : []) }),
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

  console.log('③ THE ROUTES — who may use it, the record');
  const PAGE = { 'sec-fetch-site': 'same-origin', host: 'hub.example.test' }, BEARER = { ...PAGE, authorization: 'Bearer ' + ['vsst', 'standin0'].join('_') };
  const grants = GS.create({ memory: true });
  const LINES = [{ id: 'a1', at: 3, connection: cid, conversation: CA, job: null, verdict: 'used' }, { id: 'a2', at: 2, connection: cid, conversation: 'c0ffee00-0000-4000-8000-0000000000ff', job: null, verdict: 'not_granted' }, { id: 'a3', at: 1, connection: cid, conversation: CA, job: 'j-a', verdict: 'requested' }];
  const harness = (mod, on = true, jobsReady = true) => {
    const h = {};
    const app = { get: (p, f) => { h['GET ' + p] = f; }, post: (p, f) => { h['POST ' + p] = f; }, put: (p, f) => { h['PUT ' + p] = f; }, delete: (p, f) => { h['DELETE ' + p] = f; } };
    mod.registerConnectionRoutes(app, { store, serverSetting: (k) => (k === 'connections.cliLogins' ? on : undefined), getGrants: () => grants, getRecord: () => ({ read: async () => LINES }),
      activeSessions: SESS, getJobs: () => ({ ready: jobsReady, jobs: new Map([['j-a', { id: 'j-a', name: 'standin-job' }]]), labelOf: (j) => 'job ' + j.name }) });
    return async (key, headers, body = {}, params = {}, query = {}) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await h[key]({ headers, body, params, query }, res); return res; };
  };
  const call = harness(RT), callOff = harness(RT, false);
  const put = await call('PUT /api/connections/:id/grant', PAGE, { to: [{ kind: 'conversation', key: CA }], except: [] }, { id: cid });
  const putB = await call('PUT /api/connections/:id/grant', BEARER, { to: [{ kind: 'everyone' }], except: [] }, { id: cid });
  const putOff = await callOff('PUT /api/connections/:id/grant', PAGE, { to: [], except: [] }, { id: cid });
  const putNo = await call('PUT /api/connections/:id/grant', PAGE, { to: [], except: [] }, { id: 'cn-000000000000' });
  ok(put.statusCode === 200 && put.body.ok && J(put.body.who.to) === J([{ kind: 'conversation', key: CA }]) && J(grants.whoMayUse('connection', cid).to) === J([{ kind: 'conversation', key: CA }]) && putB.statusCode === 403 && putB.body.code === 'owner_only' && putOff.body.code === 'connections_off' && putNo.statusCode === 404 && putNo.body.code === 'no_such_connection',
    '③ WHO MAY USE IT: the person\'s page writes the ONE grant row through the grants store (it answers who now); a token caller is refused by name, the switch off refuses, no such connection by name', [put.statusCode, putB.body && putB.body.code, putOff.body && putOff.body.code, putNo.body && putNo.body.code]);
  const empty = await call('PUT /api/connections/:id/grant', PAGE, { to: [], except: [] }, { id: cid });
  ok(empty.body.ok && J(grants.whoMayUse('connection', cid)) === J({ to: [], except: [] }), '③ an empty «who» takes the row away: nobody', grants.whoMayUse('connection', cid));
  const g = await call('GET /api/connections/record', PAGE), gB = await call('GET /api/connections/record', BEARER);
  ok(g.statusCode === 200 && J(g.body.lines.map((l) => l.who)) === J(['standin-wa', null, 'job standin-job']) && !J(g.body).includes(PLANT) && gB.statusCode === 403 && gB.body.code === 'owner_only',
    '③ THE RECORD: newest first, each line with the name THIS hub holds now (a running conversation\'s, a listed job\'s label; none for one not running) — the person\'s page only', g.body.lines);
  const gHeld = await harness(RT, true, false)('GET /api/connections/record', PAGE);
  ok(gHeld.statusCode === 200 && J(gHeld.body.lines.map((l) => l.who)) === J(['standin-wa', null, null]), '③ while the jobs engine holds (not ready), a job line is drawn with no name — never a guess from a record the engine cannot vouch for', gHeld.body && gHeld.body.lines);
  const RTR = M.load('src/routes/connections.js', anchored(tsrc, "    const why = WO.ownerPageWhy(req);\n", "    const why = null;\n", 'the owner check'), 'ownerless');
  const redPut = await harness(RTR)('PUT /api/connections/:id/grant', BEARER, { to: [{ kind: 'everyone' }], except: [] }, { id: cid });
  ok(redPut.body && redPut.body.ok === true, 'RED CONTROL (a grant route with no owner check): a token caller opens the connection to every agent');

  console.log('④ THE PAGE — what a person sees and presses');
  const has = (s) => page.includes(s);
  ok(has("t('A run through VibeSpace’s command is handed only these names, with the values VibeSpace’s own environment holds for them on this machine — not the conversation’s.')")
    && has("t('{name} — held back since {when}: its value reads as a secret, so no run is handed it.'") && has("t('Take the name out of the declaration (Edit…), or change the value VibeSpace runs with; the note goes by itself at the next run whose value reads plain.')"),
    '④ r10802: the declaration\'s own surface says which names a run is handed and whose values; the held-back names drawn there (which name, why, since when — never the value) with what the person does');
  ok(has("t('No conversation may use it yet.')") && (page.match(/principalPicker\(/g) || []).length === 1 && /function whoDialog[\s\S]*principalPicker\(/.test(page) && has("t('Who may use it')") && !/[Ww]oken/.test(page),
    '④ r10857 (7): «who may use it» said in words on the row («No conversation may use it yet.»), the picker only behind «Choose…», nothing of waking');
  ok(has("t('With the Connections switch off, what is declared is shown here as it stands; nothing can be declared, changed or removed.')") && has("ctx.canAct ? t('Take the name out of the declaration (Edit…), or change the value VibeSpace runs with; the note goes by itself at the next run whose value reads plain.')") && has("t('Change the value VibeSpace runs with, or — once the Connections switch is on again — take the name out of the declaration (Edit…); the note goes by itself at the next run whose value reads plain.')") && /addBtn\.hidden = !on;/.test(page) && /if \(ctx\.canAct\) \{/.test(page) && /canAct: on,/.test(page),
    '④ the switch off: the list as it stands and its sentence; Declare, the row\'s presses and «Choose…» are not drawn; the held-back note names «Edit…» only after the switch is on again');
  ok(has("t('Runs through VibeSpace’s command')") && has("t('A direct run of the tool leaves no line here.')") && !/t\('Allow/.test(page) && has("btn(t('Sign-in…'), () => { try { app.openConnectionSignIn(r.id); } catch { } }"),
    '④ the record\'s title and its direct-run sentence; no «Allow»; «Sign-in…» opens U2\'s dialog (its four acts stay there)');
  const sch = read('src/lib/settings-schema.js'), sui = read('src/lib/settings-ui.js'), sf = read('src/lib/setup-flows.js');
  ok(/'connections\.cliLogins': \{[\s\S]{0,600}door: 'connections',/.test(sch) && /connections: \{ label: \(\) => t\('Connections…'\), when: \(app\) => typeof app\._openConnections === 'function'/.test(sui) && /_openConnections\(\) \{ return openConnectionsDialog\(this\); \}/.test(sf),
    '④ the entry: the switch row\'s door «Connections…» (settings-ui SETTINGS_DOORS) opens the dialog');
  const planted = page.replace("A run through VibeSpace’s command is handed only these names", "A run is handed some names");
  ok(!planted.includes("t('A run through VibeSpace’s command is handed only these names"), 'RED CONTROL (a planted page without the names sentence): the first pin above would name it');
} catch (e) {
  ok(false, 'the suite did not throw', e && e.stack);
}
report();
