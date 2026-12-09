#!/usr/bin/env node
// test-connection-door — row B-2565 «Connections», unit U3 «the agent's own run» (lane bl-windows, 主开发 r10733): THE AGENT's DOOR
// (src/server/connection-door.js) and ITS COMMAND (data/bin/vibespace-connection). The door runs over the REAL store (a scratch data
// folder), the REAL engine (its status read answered by a stand-in starter: no tool runs for a reading) and a For-you stand-in; the
// CLI runs as a real child against a loopback STAND-IN HUB this suite serves (its /run answered by the REAL door's verdict), and the
// command it starts is a stand-in this suite writes (it says what it saw and exits as asked). Made-up names only (gate.example.test).
// Each law of r10733 has its leg and its red copy:
//   ① THE GRANT FAILS CLOSED — the switch off, the store not read, the grants not read, no row, a removed grant: NO RUN, by name with
//      what to do; the CLI starts nothing on a refusal, an answer past its bound or a hub it cannot reach   RED: no grant check · a CLI
//      that runs on a refusal
//   ② WHAT IS SAID IS TRUE — the manual's ONE sentence (a plain command also works where the tool is in reach); «only through» nowhere
//   ③ THE ASK CARRIES THE CONNECTION's ID AND NOTHING OF THE COMMAND — no request, journal line or card holds a word of it   RED: a CLI
//      that sends its command line
//   ④ THE DOOR — under the agent prefix; DECLARED FIELDS ONLY (the reading's account never leaves); a job acts as its owner, no wider
//      RED: the row served whole
//   ⑤ THE WAITERS — a failed run waits, a request does not; bounded; the person's archive takes it out; on the file   RED: no archive
//   ⑥ THE CARD IS ONE — reports and requests redraw the one card   RED: a card filed at every report
//   ⑦ THE CHILD's WORLD — the agent's own env + the declared plain names, nothing else of the hub's   RED: the hub's env handed whole
//   ⑧ NOTHING PRIVATE — every link in the unit's files is on a made-up .example.test host
//   and the run's own: approval_needed only on a reading that SAYS signed out (unknown never blocks), connection_hub_only, the exit
//   code and a signal passed through, an unanswered report keeping the command's exit code   RED: unknown blocks · a report's expiry
//   exits
// Run: node scripts/test-connection-door.mjs
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { ROWS as SPAWN_ROWS } from './spawn-env-census.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CS = require('../src/server/connections-store.js');
const CE = require('../src/server/connection-engine.js');
const CD = require('../src/server/connection-door.js');
const ROOT = scratch('connection-door');
const M = mutantCopies('connection-door', REPO);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = JSON.stringify;
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let v = false; try { v = f(); } catch { } if (v) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };

// ── THE SET-UP (named): one declared stand-in connection, three conversations (one on a paired machine), four jobs ──
const HOST = 'gate.example.test', PLANT = 'planted-arg-91', ACCOUNT = 'person@gate.example.test';
const DECL = { label: 'Stand-in gate', command: 'vs-standin-gate', verbs: { status: ['standin-state'], signIn: ['standin-enter'] },
  statusReading: { signedIn: { fields: ['standin_holder'] }, signedOut: { exits: [3] }, account: 'standin_holder' }, approvalHost: HOST, env: ['VS_STANDIN_PROFILE'] };
const CA = 'c0ffee00-0000-4000-8000-0000000000a1', CB = 'c0ffee00-0000-4000-8000-0000000000b2', CR = 'c0ffee00-0000-4000-8000-0000000000c3', CGONE = 'c0ffee00-0000-4000-8000-0000000000d4';
const mkS = (id, cid, extra = {}) => ({ agentToken: 'vsst_' + id, backend: 'claude', claudeSessionId: cid, backendSessionId: cid, cwd: ROOT, name: id, ...extra });
const SESS = new Map([['wa', mkS('wa', CA)], ['wb', mkS('wb', CB)], ['wr', mkS('wr', CR, { host: 'h-paired' })]]);
const HUBENV = { HOME: '/hub-home', VS_STANDIN_PROFILE: 'standin-profile-a', VS_HUB_ONLY: 'hub-only-value' };
const JOBS = { jbt_a: { id: 'j-a', state: 'up', owner: { conversation: { id: CA } } }, jbt_b: { id: 'j-b', state: 'up', owner: { conversation: { id: CB } } },
  jbt_gone: { id: 'j-g', state: 'up', owner: { conversation: { id: CGONE } } }, jbt_done: { id: 'j-d', state: 'done', owner: { conversation: { id: CA } } } };
const LOGS = [];
const quiet = { warn: (s) => LOGS.push(String(s)), log: (s) => LOGS.push(String(s)) };
function diskWriter() { return { dirty: (file, o) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, o.produce()); }, durable: () => Promise.resolve(true) }; }
function fakeTodos() {
  const items = []; let n = 0;
  const clone = (o) => JSON.parse(J(o));
  return { items,
    add: (key, o) => { const it = { id: 'ut' + (++n), sessionKey: key, status: 'open', ...clone(o) }; items.push(it); return it; },
    redrawItem: (pred, o) => { const it = items.find((i) => i.status === 'open' && pred(i)); if (!it) return { ok: false }; Object.assign(it, clone({ text: o.text, detail: o.detail, i18n: o.i18n, action: o.action })); return { ok: true }; },
    idsWhere: (pred) => items.filter(pred).map((i) => i.id), get: (id) => items.find((i) => i.id === id) || null,
    setStatus: (id, st, by) => { const it = items.find((i) => i.id === id); if (it) { it.status = st; it.resolvedBy = by; } return { ok: !!it }; },
    whenRead: (fn) => fn() };
}
const SIGNED_IN = { code: 0, stdout: J({ standin_holder: ACCOUNT }) }, SIGNED_OUT = { code: 3, stdout: '' }, UNKNOWN = { code: 9, stdout: '' };
let STATE = SIGNED_IN, ON = true, nowT = 1e9;
const reads = [];
const DATA = dirOf('data');
const store = CS.create({ dataDir: DATA, wss: { clients: new Set() }, writer: diskWriter(), log: quiet });
const cid0 = (await store.declare(JSON.parse(J(DECL)))).row.id;
const setting = (k) => (k === 'connections.cliLogins' ? ON : undefined);
const mkEngine = (mod = CE, todos = fakeTodos()) => ({ todos, E: mod.create({ store, userTodos: todos, serverSetting: setting, env: HUBENV, log: quiet, now: () => nowT,
  ask: async () => ({ kind: 'path', path: '/standin/vs-standin-gate', shellPath: '/usr/bin:/bin' }),
  starter: () => ({ run: async (file, argv) => { reads.push(argv.join(' ')); return { started: true, ...STATE }; } }) }) });
let ENG = mkEngine();
const GRANT = new Map();
const grants = { rowsFor: (door, id) => (door === 'connection' ? (GRANT.get(id) || []) : []) };
const grantTo = (...cids) => GRANT.set(cid0, [{ door: 'connection', resource: cid0, to: cids.map((key) => ({ kind: 'conversation', key })), except: [] }]);
const mkDoor = (mod = CD, extra = {}) => mod.create({ activeSessions: SESS, getStore: () => store, getEngine: () => ENG.E, getGrants: () => grants,
  getJobs: () => ({ ready: true, jobByToken: (t) => JOBS[t] || null }), serverSetting: setting, env: HUBENV, log: quiet, ...extra });
const D = mkDoor();
const as = (tok, d = D) => d.callerOf({ headers: { authorization: 'Bearer ' + tok } });
const A = as('vsst_wa'), B = as('vsst_wb'), RMT = as('vsst_wr');
const tick = () => { nowT += 61e3; };   // past the engine's one-agent-reading-a-minute bound
const readNow = async (s) => { STATE = s; tick(); await ENG.E.read(cid0, 'person', { fresh: true }); };
const dsrc = read('src/server/connection-door.js'), esrc = read('src/server/connection-engine.js'), ssrc = read('src/server/connections-store.js'), CLI = path.join(REPO, 'data/bin/vibespace-connection'), clisrc = read('data/bin/vibespace-connection');

// ── THE STAND-IN HUB (loopback): records every request; its answer per route is set by each leg ──
const HUB = { seen: [], answer: () => ({ status: 404, body: { error: 'no route' } }) };
const server = http.createServer((req, res) => {
  let body = ''; req.on('data', (d) => { body += d; });
  req.on('end', () => {
    HUB.seen.push({ method: req.method, url: req.url, body, auth: String(req.headers.authorization || '') });
    const a = HUB.answer(req.method, req.url);
    if (a === 'hang') return;   // never answers (the CLI's bound decides)
    res.writeHead(a.status, { 'Content-Type': 'application/json' }); res.end(J(a.body));
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const API = `http://127.0.0.1:${server.address().port}`;
const closedPort = await new Promise((r) => { const s = http.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
// the command the CLI starts: it says what it saw (argv + three env names) and exits as asked; `wait-term` waits for a SIGTERM
const SHELF = dirOf('shelf'), RUNNER = path.join(dirOf('bin'), 'vs-standin-run');
fs.writeFileSync(RUNNER, `const fs = require('fs'), path = require('path');
const tag = process.argv[2], code = Number((process.argv.find((a) => a.startsWith('code=')) || 'code=0').slice(5));
const put = (n, v) => fs.writeFileSync(path.join(${J(SHELF)}, n), JSON.stringify(v));
put('ran-' + tag + '.json', { argv: process.argv.slice(2), own: process.env.VS_AGENT_OWN || null, profile: process.env.VS_STANDIN_PROFILE || null, hubOnly: process.env.VS_HUB_ONLY || null, home: process.env.HOME || null });
if (process.argv.includes('wait-term')) { process.on('SIGTERM', () => { put('term-' + tag + '.json', true); process.exit(143); }); setInterval(() => {}, 50); }
else process.exit(code);
`);
const ran = (tag) => { try { return JSON.parse(fs.readFileSync(path.join(SHELF, 'ran-' + tag + '.json'), 'utf8')); } catch { return null; } };
/** the CLI (or a red copy of it) as a real child → { code, signal, out, err, child } */
function runCli(args, { cli = CLI, api = API, env = {}, onStart = null } = {}) {
  return new Promise((resolve) => {
    const child = cp.spawn(process.execPath, [cli, ...args], { env: { PATH: process.env.PATH, HOME: dirOf('agent-home'), VIBESPACE_API: api, VIBESPACE_SESSION_TOKEN: 'vsst_wa', VS_AGENT_OWN: 'agent-own-value', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { err += d; });
    if (onStart) onStart(child);
    const t = setTimeout(() => { try { child.kill('SIGKILL'); } catch { } }, 20000);
    child.on('close', (code, signal) => { clearTimeout(t); resolve({ code, signal, out, err }); });
  });
}
const runArgs = (tag, ...more) => ['run', cid0, '--', process.execPath, RUNNER, tag, ...more];
const realRun = (m, u) => (m === 'POST' && /\/run$/.test(u) ? (() => { const v = D.run(cid0, A); return { status: v.ok ? 200 : (CD.STATUS[v.code] || 409), body: v }; })() : null);

try {
  console.log('① THE GRANT FAILS CLOSED — the door');
  grantTo(CA);
  ON = false; const off = D.run(cid0, A); ON = true;
  const held = mkDoor(CD, { getStore: () => ({ readable: () => false, get: (i) => store.get(i), list: () => store.list() }) }).run(cid0, A);
  const gu = mkDoor(CD, { getGrants: () => ({ rowsFor: () => [{ door: 'connection', resource: '*', to: null, unreadable: true }] }) }).run(cid0, A);
  const nb = D.run(cid0, B), noSuch = D.run('cn-000000000000', A), yes = D.run(cid0, A);
  const refusals = [off, held, gu, nb, noSuch];
  ok(off.code === 'connections_off' && held.code === 'store_unreadable' && gu.code === 'grants_unreadable' && nb.code === 'not_granted' && noSuch.code === 'no_such_connection' && refusals.every((r) => r.ok === false && typeof r.hint === 'string' && r.hint.length > 10) && yes.ok === true,
    '① the switch off, the store not read, the grants not read, a conversation not chosen, no such connection: each refused BY NAME with what to do; the chosen one passes', refusals.map((r) => r.code));
  GRANT.set(cid0, []); const removed = D.run(cid0, A); grantTo(CA);
  ok(removed.code === 'not_granted' && D.run(cid0, A).ok === true, '① the verdict at EACH call: a grant removed between two asks refuses the second — nothing is kept', removed);
  const MD1 = M.load('src/server/connection-door.js', anchored(dsrc, "    if (!v.ok) return no('not_granted', ", "    if (false) return no('not_granted', ", 'the grant check'), 'no-grant-check');
  ok(mkDoor(MD1).run(cid0, B).ok === true, 'RED CONTROL (the door with no grant check): a conversation the person never chose is answered — the grant would decide nothing');

  console.log('① THE GRANT FAILS CLOSED — the command');
  HUB.answer = (m, u) => (/\/run$/.test(u) ? 'hang' : { status: 404, body: {} });
  const hang = await runCli(['--call-timeout', '1', ...runArgs('hang')]);
  HUB.answer = (m, u) => (/\/run$/.test(u) ? { status: 403, body: { ok: false, code: 'not_granted', error: 'the connection is not open to this conversation', hint: CD.WAY.not_granted } } : { status: 404, body: {} });
  const refused = await runCli(runArgs('refused'));
  const down = await runCli(runArgs('down'), { api: `http://127.0.0.1:${closedPort}` });
  ok(hang.code === 124 && /nothing was run/.test(hang.err) && !ran('hang') && refused.code === 1 && /refused \[not_granted\]/.test(refused.err) && /→ the user chooses/.test(refused.err) && !ran('refused') && down.code === 3 && /nothing was run/.test(down.err) && !ran('down'),
    '① the command starts NOTHING without a verdict: an answer past its bound (124), a refusal by name with what to do (1), a hub it cannot reach (3)', { hang: [hang.code, hang.err.slice(0, 160)], refused: [refused.code, refused.err.slice(0, 160)], down: [down.code, down.err.slice(0, 160)] });
  const runAsk = "    const r = await ask('POST', '/api/agent/connection/' + enc(id) + '/run');\n    if (!r.ok) refusedExit(r);\n";
  const redCli1 = M.write('data/bin/vibespace-connection', anchored(clisrc, runAsk, "    const r = await ask('POST', '/api/agent/connection/' + enc(id) + '/run');\n", 'the run refusal'), 'run-on-refusal');
  await runCli(runArgs('red-refused'), { cli: redCli1 });
  ok(!!ran('red-refused'), 'RED CONTROL (a command that runs on a refusal): the hub said not_granted and the command ran anyway');

  console.log('② WHAT IS SAID IS TRUE');
  const manual = read('docs/agent/connection-manual.md');
  const SENTENCE = 'A plain command that starts the tool by itself works wherever the tool and its sign-in are in reach: the user\'s choice decides only which conversations THIS command serves.';
  // the Connections sections of the two kb files (the row's own words; the files' other rows speak of other doors)
  const sectionOf = (text, head, next) => { const a = text.indexOf(head); if (a < 0) return ''; const b = text.indexOf(next, a + head.length); return text.slice(a, b < 0 ? undefined : b); };
  const kbApi = read('docs/kb-api.md'), kbFs = read('docs/kb-file-structure.md');
  const kbConn = [sectionOf(kbApi, '## Connections (row B-2565', '\n## '), ...['### src/connection-model.js', '### src/server/connection-engine.js', '### src/server/connection-door.js'].map((h) => sectionOf(kbFs, h, '\n### '))];
  ok(kbConn.every((s) => s.length > 200), '② the four Connections sections of the kb files are found (kb-api\'s, the U1 / U2 / U3 essays)', kbConn.map((s) => s.length));
  const said = [manual, clisrc, dsrc, ...kbConn].join('\n');
  ok(manual.includes(SENTENCE) && /the choice decides only what THIS command does/.test(clisrc) && !/only through/i.test(said),
    '② the manual says the ONE sentence (a plain command also works where the tool is in reach; the choice decides whom THIS command serves); «only through» is said nowhere');
  ok(/only through/i.test(said + '\nan agent reaches the tool only through this command'), 'RED CONTROL (a planted «only through» sentence): the check above would name it');

  console.log('③ THE ASK CARRIES THE CONNECTION\'s ID AND NOTHING OF THE COMMAND');
  HUB.seen.length = 0;
  HUB.answer = (m, u) => realRun(m, u) || { status: 200, body: { ok: true, state: 'unknown', carded: true, waiting: true } };
  const r3 = await runCli(runArgs('carry', 'code=7', PLANT));
  const sent3 = HUB.seen.map((x) => x.url + ' ' + x.body).join('\n');
  ok(r3.code === 7 && !!ran('carry') && HUB.seen.length === 2 && HUB.seen.every((x) => x.body === '{}' || x.body === '') && !sent3.includes(PLANT) && !sent3.includes('vs-standin-run') && HUB.seen.every((x) => x.url.startsWith('/api/agent/connection/' + cid0 + '/')),
    '③ the command\'s words never leave the CLI: two asks (the run, the report after exit 7), each the connection\'s id and an empty body', HUB.seen.map((x) => x.method + ' ' + x.url + ' ' + x.body));
  const redCli3 = M.write('data/bin/vibespace-connection', anchored(clisrc, "body: '{}'", "body: JSON.stringify({ argv: process.argv.slice(2) })", 'the empty body'), 'command-in-body');
  HUB.seen.length = 0;
  await runCli(runArgs('red-carry', PLANT), { cli: redCli3 });
  ok(HUB.seen.some((x) => x.body.includes(PLANT)), 'RED CONTROL (a CLI that sends its command line): the planted word reaches the hub');
  // the door's routes read neither a body nor a query (a planted command, another conversation's id: no effect, nowhere kept)
  const routes = {};
  mkDoor(CD, { app: { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; } } });
  const call = async (method, p, tok, params = {}) => { let out = null, code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => { out = o; return res; } };
    await routes[method + ' ' + p]({ headers: { authorization: 'Bearer ' + tok }, params, query: { conversation: CA, id: cid0 }, body: { argv: [PLANT], conversation: CA, id: cid0 } }, res); return { code, out }; };
  LOGS.length = 0; await readNow(UNKNOWN); tick();
  const viaB = await call('POST', '/api/agent/connection/:id/run', 'vsst_wb', { id: cid0 }), failB = await call('POST', '/api/agent/connection/:id/failed', 'vsst_wa', { id: cid0 });
  const kept3 = [J(ENG.todos.items), LOGS.join('\n'), fs.readFileSync(path.join(DATA, 'connections.json'), 'utf8')].join('\n');
  ok(viaB.code === 403 && viaB.out.code === 'not_granted' && failB.code === 200 && !kept3.includes(PLANT), '③ the routes judge the bearer and the path only: B naming A in its body is still B (refused); a body\'s command is in no card, no journal line, no file', { viaB: viaB.out && viaB.out.code });

  console.log('④ THE DOOR — the agent prefix, declared fields only, a job as its owner');
  await readNow(SIGNED_IN);
  const st4 = D.status(cid0, A);
  ok(st4.ok === true && J(Object.keys(st4.connection).sort()) === J(['asOf', 'expiresAt', 'id', 'label', 'state']) && st4.connection.state === 'signed in' && !J(st4).includes(ACCOUNT) && !J(D.list(A)).includes(ACCOUNT),
    '④ status and list answer the DECLARED fields only (id, label, state, expiry, as of) — never the reading\'s account, never the raw answer', st4);
  const MD4 = M.load('src/server/connection-door.js', anchored(dsrc, "  const fieldsOf = (row) => {", "  const fieldsOf = (row) => row; const fieldsOf0 = (row) => {", 'the declared fields'), 'row-whole');
  ok(J(mkDoor(MD4).status(cid0, A)).includes(ACCOUNT), 'RED CONTROL (the row served whole): the person\'s account read from the tool reaches the agent');
  const jA = D.run(cid0, as('jbt_a')), jB = D.run(cid0, as('jbt_b')), jGone = as('jbt_gone'), jDone = as('jbt_done');
  ok(jA.ok === true && jB.code === 'not_granted' && jGone.code === 'owner_not_running' && jDone.code === 'job_not_running' && D.run(cid0, RMT).code === 'connection_hub_only',
    '④ a running job acts AS its owner conversation, no wider (A\'s job passes, B\'s is refused); a job whose conversation is not running and a finished job are refused by name; a conversation on a paired machine: connection_hub_only', { jA: jA.code, jB: jB.code, jGone: jGone.code, jDone: jDone.code });
  const door = read('src/door.js'), paths = [...dsrc.matchAll(/app\.(?:get|post)\('([^']+)'/g)].map((m) => m[1]), boot = JSON.parse(read('scripts/fixtures/boot-sentinel-gets.json'));
  ok(door.includes("if (p.startsWith('/api/agent/')) return next();") && paths.length === 5 && paths.every((p) => p.startsWith('/api/agent/connection')) && ['/api/agent/connection', '/api/agent/connection/:id'].every((p) => boot.smoke.includes(p)),
    '④ every route of the door stands under the auth layer\'s agent prefix (judged by its own bearer) and each GET is in the boot census', paths);

  console.log('⑤ THE WAITERS');
  await readNow(UNKNOWN); tick();
  const f5 = await D.failed(cid0, A); tick();
  const q5 = await D.request(cid0, A);
  const onDisk = () => (JSON.parse(fs.readFileSync(path.join(DATA, 'connections.json'), 'utf8')).connections.find((r) => r.id === cid0) || {}).waiters || [];
  ok(f5.ok === true && f5.waiting === true && J(store.get(cid0).waiters) === J([CA]) && J(onDisk()) === J([CA]) && q5.ok === true && store.get(cid0).waiters.length === 1,
    '⑤ a failed run\'s conversation WAITS (in the row, on the file through the store\'s writer); a request waits for nobody', { f5, q5, waiters: store.get(cid0).waiters });
  for (let i = 0; i < 70; i++) store.noteWaiter(cid0, 'c0ffee00-0000-4000-8000-' + String(i).padStart(12, '0'));
  const w5 = store.get(cid0).waiters;
  ok(w5.length === 64 && !w5.includes(CA) && w5[63].endsWith('000000000069'), '⑤ bounded: 64 at most, the oldest leaving first', w5.length);
  store.noteArchived(['claude:' + w5[63], w5[62]]);
  const w5b = store.get(cid0).waiters;
  ok(w5b.length === 62 && !w5b.includes(w5[63]) && !w5b.includes(w5[62]) && J(onDisk()) === J(w5b), '⑤ an archived conversation leaves (the sidebar\'s list: `<backend>:<id>` and a bare id), on the file too', w5b.length);
  const MS5 = M.load('src/server/connections-store.js', anchored(ssrc, "      if (!gone.size || !hold.writable('a waiting conversation')) return 0;\n", "      return 0;\n", 'the archive'), 'no-archive');
  const s5 = MS5.create({ dataDir: dirOf('data-red5'), wss: { clients: new Set() }, writer: diskWriter(), log: quiet });
  const id5 = (await s5.declare(JSON.parse(J(DECL)))).row.id; s5.noteWaiter(id5, CA); s5.noteArchived(['claude:' + CA]);
  ok(s5.get(id5).waiters.includes(CA), 'RED CONTROL (no archive): an archived conversation keeps waiting for ever');

  console.log('⑥ THE CARD IS ONE');
  ENG = mkEngine(); await readNow(UNKNOWN); tick(); await D.failed(cid0, A); tick(); await D.request(cid0, A); tick(); await D.failed(cid0, A);
  const open6 = ENG.todos.items.filter((i) => i.status === 'open' && i.action && i.action.connection === cid0);
  ok(open6.length === 1 && open6[0].action.type === CE.CARD_TYPE && /a run of the tool ended with an error|asks you to renew/.test(open6[0].text), '⑥ two failed runs and a request: ONE card for the connection, redrawn in place (the engine\'s own card road)', ENG.todos.items.map((i) => [i.status, i.action && i.action.phase]));
  const ME6 = M.load('src/server/connection-engine.js', anchored(esrc, "      if (open) userTodos.redrawItem((i) => i.id === open, filing);\n      else userTodos.add(", "      userTodos.add(", 'the one card'), 'card-each-time');
  ENG = mkEngine(ME6); await readNow(UNKNOWN); tick(); await D.failed(cid0, A); tick(); await D.failed(cid0, A);
  ok(ENG.todos.items.filter((i) => i.status === 'open' && i.action && i.action.connection === cid0).length >= 2, 'RED CONTROL (a card filed at every report): the person\'s tray fills with copies of one connection');
  ENG = mkEngine();
  await readNow(SIGNED_IN); tick();
  const asked = await D.request(cid0, A), card6 = ENG.todos.items.find((i) => i.status === 'open' && i.action && i.action.connection === cid0);
  ok(asked.carded === true && asked.state === 'signed in' && !!card6 && card6.action.phase === 'asked' && /asks you to renew the sign-in/.test(card6.text), '⑥ the card\'s words are true: a request while it reads signed in is «a conversation asks you to renew», never «signed out»', card6 && card6.text);

  console.log('⑦ THE CHILD\'s WORLD');
  const r7 = D.run(cid0, A);
  ok(r7.ok === true && J(r7.env) === J({ VS_STANDIN_PROFILE: 'standin-profile-a' }), '⑦ the hub hands only the DECLARED plain names (their values as it holds them) — no HOME, no other name of the hub\'s', r7.env);
  HUB.answer = (m, u) => realRun(m, u) || { status: 200, body: { ok: true } };
  await runCli(runArgs('world'));
  const w7 = ran('world');
  ok(!!w7 && w7.own === 'agent-own-value' && w7.profile === 'standin-profile-a' && w7.hubOnly === null && w7.home !== '/hub-home', '⑦ the command sees the agent\'s own environment and the declared name — nothing else of the hub\'s', w7);
  const MD7 = M.load('src/server/connection-door.js', anchored(dsrc, "  const namesOf = (row) => {", "  const namesOf = (row) => ({ ...env }); const namesOf0 = (row) => {", 'the declared names'), 'hub-env-whole');
  ok(J(mkDoor(MD7).run(cid0, A).env).includes('hub-only-value'), 'RED CONTROL (the hub\'s env handed whole): a name only the hub holds reaches the agent\'s command');
  ok(SPAWN_ROWS.some((r) => r[0] === 'data/bin/vibespace-connection' && r[1] === 'cmd[0]' && r[2] === 'upstream' && r[3] === 1), '⑦ the CLI\'s child is a row of the spawn census (upstream: the agent\'s own env + the declared names)');

  console.log('⑧ NOTHING PRIVATE');
  const unit = { 'src/server/connection-door.js': dsrc, 'data/bin/vibespace-connection': clisrc, 'docs/agent/connection-manual.md': manual, 'scripts/test-connection-door.mjs': read('scripts/test-connection-door.mjs') };
  const hostsOf = (t) => [...t.matchAll(/https?:\/\/([^/\s'"`)<>]+)/g)].map((m) => m[1]).filter((h) => !/^127\.0\.0\.1\b|^\$\{/.test(h));   // the suite's own loopback stand-in hub is no host of the world
  const bad8 = Object.entries(unit).flatMap(([f, t]) => hostsOf(t).filter((h) => !h.endsWith('.example.test')).map((h) => f + ': ' + h));
  ok(bad8.length === 0, '⑧ every link in the unit\'s files is on a made-up host (.example.test)', bad8);
  ok(hostsOf('see ' + 'https:' + '//gate.real-vendor.com/x').some((h) => !h.endsWith('.example.test')), 'RED CONTROL (a planted real-looking host): the check names it');

  console.log('the run\'s own: approval_needed, the exit code, a signal, an unanswered report');
  await readNow(SIGNED_OUT); const an = D.run(cid0, A);
  await readNow(UNKNOWN); const un = D.run(cid0, A);
  ok(an.code === 'approval_needed' && /request/.test(an.hint) && un.ok === true, 'approval_needed ONLY when the reading SAYS signed out; «unknown» never blocks', { an: an.code, un: un.ok });
  const MD9 = M.load('src/server/connection-door.js', anchored(dsrc, "v.row.lastReading.signedIn === false) return no('approval_needed'", "v.row.lastReading.signedIn !== true) return no('approval_needed'", 'unknown never blocks'), 'unknown-blocks');
  ok(mkDoor(MD9).run(cid0, A).code === 'approval_needed', 'RED CONTROL (unknown blocks): a tool whose reading cannot tell is refused although it may be signed in');
  await readNow(SIGNED_IN);
  HUB.answer = (m, u) => realRun(m, u) || (/\/failed$/.test(u) ? 'hang' : { status: 404, body: {} });
  const r9 = await runCli(['--call-timeout', '1', ...runArgs('exit7', 'code=7')]);
  ok(r9.code === 7 && /did not answer its report/.test(r9.err), 'the command\'s exit code passes through (7), and a report the hub does not answer is said — the exit code stands', [r9.code, r9.err.slice(0, 200)]);
  const redCli9 = M.write('data/bin/vibespace-connection', anchored(clisrc, ", onExpiry: 'throw' });", " });", 'the report\'s expiry'), 'report-expiry-exits');
  const r9r = await runCli(['--call-timeout', '1', ...runArgs('exit7-red', 'code=7')], { cli: redCli9 });
  ok(r9r.code === 124, 'RED CONTROL (a report whose expiry exits): the command\'s own exit code 7 is lost to 124', r9r.code);
  HUB.answer = (m, u) => realRun(m, u) || { status: 200, body: { ok: true, state: 'signed in', carded: false } };
  let cli10 = null;
  const r10p = runCli(runArgs('term', 'wait-term'), { onStart: (c) => { cli10 = c; } });
  await until(() => !!ran('term'));
  cli10.kill('SIGTERM');
  const r10 = await r10p;
  ok(r10.code === 143 && fs.existsSync(path.join(SHELF, 'term-term.json')), 'a SIGTERM to the command passes to its child, whose own exit (143) is the command\'s', r10.code);
} catch (e) {
  ok(false, 'the suite did not throw', e && e.stack);
} finally {
  server.close();
}
report();
