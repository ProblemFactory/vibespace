#!/usr/bin/env node
// test-connection-door — row B-2565 «Connections», unit U3 «the agent's own run» (lane bl-windows, 主开发 r10733) and its ONE FOLLOW
// (主开发 r10800, the names r10799 / r10802): THE AGENT's DOOR (src/server/connection-door.js) and ITS COMMAND
// (data/bin/vibespace-connection). The door runs over the REAL store (a scratch data folder), the REAL engine (its status read answered
// by a stand-in starter: no tool runs for a reading) and a For-you stand-in; the CLI runs as a real child against a loopback STAND-IN
// HUB this suite serves (its /run and /request answered by the REAL door), and the command it starts is a stand-in this suite writes
// (it says what it saw and exits as asked, never past its own deadline). Made-up names only (gate.example.test, standin).
// Each law of r10733 has its leg and its red copy:
//   ① THE GRANT FAILS CLOSED — the switch off, the store not read, the grants not read, no row, a removed grant: NO RUN, by name with
//      what to do; the CLI starts nothing on a refusal, an answer past its bound, a hub it cannot reach, or an answer that is not the
//      door's own shape (r10800 R1)   RED: no grant check · a CLI that runs on a refusal · a CLI that runs on any 2xx
//   ② WHAT IS SAID IS TRUE — the manual's ONE sentence (a plain command also works where the tool is in reach); «only through» nowhere
//   ③ THE ASK CARRIES THE CONNECTION's ID AND NOTHING OF THE COMMAND — no request, journal line or card holds a word of it   RED: a CLI
//      that sends its command line
//   ④ THE DOOR — under the agent prefix; DECLARED FIELDS ONLY; a job acts as its owner, no wider; B's list leaves out what only A was
//      granted; ONE answer for a paired machine before the store is read (R8)   RED: the row served whole · a job judged wider · the
//      paired check after the store
//   ⑤ THE WAITERS — a failed run on a «signed out» reading waits (a request from it keeps it one waiter); bounded at 64; the archive
//      takes it out   RED: no archive · no bound
//   ⑤b r11422 (A1/B1) — A CALLER THE READING REFUSED WAITS TOO: a run refused approval_needed (after the grant) and a request met by
//      «signed out» each make ONE waiter, the one card stands, the words are true; a caller with no grant is told only that and is no
//      waiter   RED: the door without the note · a door that reads the reading before the grant · the request that does not wait
//   ⑥ THE CARD SAYS ONLY WHAT IS KNOWN (R3–R6) — after a failed run a card only where the reading SAYS signed out; the request's card
//      names the conversation; no redraw where it says the same; never brought back right after the person closed it; «carded» only
//      where a card stands   RED: a card on «unknown» · no name · a redraw each time · no quiet bound · carded from the phase
//   ⑦ THE CHILD's WORLD — the agent's own env + the declared plain names, nothing else of the hub's   RED: the hub's env handed whole
//   ⑧ NOTHING PRIVATE — every LINK in the unit's files is on a made-up .example.test host (the leg reads links only, not words)
//   THE NAMES (r10799 / r10802): the hub's own names refused at the write; THE ONE RULE carried by every run — a cloud tool's profile
//   name reaches the status read (R2); a value the shapes module masks is NEVER handed — the run refused by name, the row told which
//   name and why once, never the value   RED: a model without the hub's prefixes · this tip's keep road (the read throws) · a door
//   with no value judge
//   and the run's own: approval_needed only on a reading that SAYS signed out, the exit code and EVERY signal's own number (R7), a
//   report the hub does not answer keeps the exit code, a SIGTERM passed through, the terminal read without opening stdin (R10), the
//   hold on `run` alone (R9)   RED: unknown blocks · a report's expiry exits · the old signal table
// Run: node scripts/test-connection-door.mjs
import fs from 'node:fs';
import os from 'node:os';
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
const CM = require('../src/connection-model.js');
const CS = require('../src/server/connections-store.js');
const CE = require('../src/server/connection-engine.js');
const CD = require('../src/server/connection-door.js');
const TR = require('../src/agent-tool-rules.js');
const ROOT = scratch('connection-door');
const M = mutantCopies('connection-door', REPO);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = JSON.stringify;
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let v = false; try { v = f(); } catch { } if (v) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };

// ── THE SET-UP (named): two declared stand-in connections, three conversations (one on a paired machine), four jobs ──
const HOST = 'gate.example.test', PLANT = 'planted-arg-91', ACCOUNT = 'person@gate.example.test';
const DECL = { label: 'Stand-in gate', command: 'vs-standin-gate', verbs: { status: ['standin-state'], signIn: ['standin-enter'] },
  statusReading: { signedIn: { fields: ['standin_holder'] }, signedOut: { exits: [3] }, account: 'standin_holder' }, approvalHost: HOST, env: ['STANDIN_PROFILE'] };
const DECL2 = { ...DECL, label: 'Stand-in cloud', env: ['AWS_PROFILE', 'STANDIN_DB_URL'] };
const CA = 'c0ffee00-0000-4000-8000-0000000000a1', CB = 'c0ffee00-0000-4000-8000-0000000000b2', CR = 'c0ffee00-0000-4000-8000-0000000000c3', CGONE = 'c0ffee00-0000-4000-8000-0000000000d4';
const mkS = (id, cid, extra = {}) => ({ agentToken: 'vsst_' + id, backend: 'claude', claudeSessionId: cid, backendSessionId: cid, cwd: ROOT, name: 'standin-' + id, ...extra });
const SESS = new Map([['wa', mkS('wa', CA)], ['wb', mkS('wb', CB)], ['wr', mkS('wr', CR, { host: 'h-paired' })]]);
// a URL that carries a credential, and the piece that must never be printed — built at run time (no credential shape in the tree)
const PASS_PIECE = ['Qw7', 'x9Lm2', 'Rt4z'].join('');
const DB_URL_HELD = ['postgres://standin:', PASS_PIECE, '@db.example.test/standin'].join(''), DB_URL_PLAIN = 'postgres://db.example.test/standin';
const HUBENV = { HOME: '/hub-home', STANDIN_PROFILE: 'standin-profile-a', VS_HUB_ONLY: 'hub-only-value', AWS_PROFILE: 'standin-cloud-profile', STANDIN_DB_URL: DB_URL_PLAIN };
const JOBS = { jbt_a: { id: 'j-a', state: 'up', owner: { conversation: { id: CA } } }, jbt_b: { id: 'j-b', state: 'up', owner: { conversation: { id: CB } } },
  jbt_gone: { id: 'j-g', state: 'up', owner: { conversation: { id: CGONE } } }, jbt_done: { id: 'j-d', state: 'done', owner: { conversation: { id: CA } } } };
const LOGS = [];
const quiet = { warn: (s) => LOGS.push(String(s)), log: (s) => LOGS.push(String(s)) };
function diskWriter() { return { dirty: (file, o) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, o.produce()); }, durable: () => Promise.resolve(true) }; }
let nowT = 1e9;
function fakeTodos() {
  const items = []; let n = 0;
  const clone = (o) => JSON.parse(J(o));
  const T = { items, redraws: 0,
    add: (key, o) => { const it = { id: 'ut' + (++n), sessionKey: key, status: 'open', ...clone(o) }; items.push(it); return it; },
    redrawItem: (pred, o) => { const it = items.find((i) => i.status === 'open' && pred(i)); if (!it) return { ok: false }; T.redraws++; Object.assign(it, clone({ text: o.text, detail: o.detail, i18n: o.i18n, action: o.action })); return { ok: true }; },
    idsWhere: (pred) => items.filter(pred).map((i) => i.id), get: (id) => items.find((i) => i.id === id) || null,
    setStatus: (id, st, by) => { const it = items.find((i) => i.id === id); if (it) { it.status = st; it.resolvedBy = by; it.resolvedAt = nowT; } return { ok: !!it }; },
    whenRead: (fn) => fn() };
  return T;
}
const SIGNED_IN = { code: 0, stdout: J({ standin_holder: ACCOUNT }) }, SIGNED_OUT = { code: 3, stdout: '' }, UNKNOWN = { code: 9, stdout: '' };
let STATE = SIGNED_IN, ON = true;
const reads = [];
const DATA = dirOf('data');
const store = CS.create({ dataDir: DATA, wss: { clients: new Set() }, writer: diskWriter(), log: quiet, now: () => nowT });
const cid0 = (await store.declare(JSON.parse(J(DECL)))).row.id;
const cid1 = (await store.declare(JSON.parse(J(DECL2)))).row.id;
const setting = (k) => (k === 'connections.cliLogins' ? ON : undefined);
const mkEngine = (mod = CE, todos = fakeTodos()) => ({ todos, E: mod.create({ store, userTodos: todos, serverSetting: setting, env: HUBENV, log: quiet, now: () => nowT,
  ask: async () => ({ kind: 'path', path: '/standin/vs-standin-gate', shellPath: '/usr/bin:/bin' }),
  starter: () => ({ run: async (file, argv, opts) => { reads.push({ argv: argv.join(' '), env: (opts && opts.env) || {} }); return { started: true, ...STATE }; } }) }) });
let ENG = mkEngine();
const GRANT = new Map();
const grants = { rowsFor: (door, id) => (door === 'connection' ? (GRANT.get(id) || []) : []) };
const grantTo = (cid, ...cids) => GRANT.set(cid, [{ door: 'connection', resource: cid, to: cids.map((key) => ({ kind: 'conversation', key })), except: [] }]);
const mkDoor = (mod = CD, extra = {}) => mod.create({ activeSessions: SESS, getStore: () => store, getEngine: () => ENG.E, getGrants: () => grants,
  getJobs: () => ({ ready: true, jobByToken: (t) => JOBS[t] || null }), serverSetting: setting, env: HUBENV, log: quiet, ...extra });
const D = mkDoor();
const as = (tok, d = D) => d.callerOf({ headers: { authorization: 'Bearer ' + tok } });
const A = as('vsst_wa'), B = as('vsst_wb'), RMT = as('vsst_wr');
const tick = () => { nowT += 61e3; };   // past the engine's one-agent-reading-a-minute bound
const readNow = async (s, id = cid0) => { STATE = s; tick(); await ENG.E.read(id, 'person', { fresh: true }); };
const dsrc = read('src/server/connection-door.js'), esrc = read('src/server/connection-engine.js'), ssrc = read('src/server/connections-store.js'), msrc = read('src/connection-model.js');
const CLI = path.join(REPO, 'data/bin/vibespace-connection'), clisrc = read('data/bin/vibespace-connection');
const cardsOf = (todos, id = cid0) => todos.items.filter((i) => i.status === 'open' && i.action && i.action.connection === id);

// ── THE STAND-IN HUB (loopback): records every request; its answer per route is set by each leg (a promise is awaited) ──
const HUB = { seen: [], answer: () => ({ status: 404, body: { error: 'no route' } }) };
const server = http.createServer((req, res) => {
  let body = ''; req.on('data', (d) => { body += d; });
  req.on('end', () => {
    HUB.seen.push({ method: req.method, url: req.url, body, auth: String(req.headers.authorization || '') });
    Promise.resolve(HUB.answer(req.method, req.url)).then((a) => {
      if (a === 'hang') return;   // never answers (the CLI's bound decides)
      res.writeHead(a.status, { 'Content-Type': a.raw !== undefined ? 'text/html' : 'application/json' }); res.end(a.raw !== undefined ? a.raw : J(a.body));
    });
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const API = `http://127.0.0.1:${server.address().port}`;
const closedPort = await new Promise((r) => { const s = http.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
// the command the CLI starts: it says what it saw (argv + env names) and exits as asked — `wait-term` waits for a SIGTERM, `self-usr2`
// ends by its own SIGUSR2 — through the product's identity end (src/proc-identity.js signalIdentity: the kill law, no bare pid);
// it never stands past its own deadline (r10800 R10: a child of a child must not stand after a red)
const SHELF = dirOf('shelf'), RUNNER = path.join(dirOf('bin'), 'vs-standin-run');
fs.writeFileSync(RUNNER, `const fs = require('fs'), path = require('path');
setTimeout(() => process.exit(99), 15000).unref();
const tag = process.argv[2], code = Number((process.argv.find((a) => a.startsWith('code=')) || 'code=0').slice(5));
const put = (n, v) => fs.writeFileSync(path.join(${J(SHELF)}, n), JSON.stringify(v));
put('ran-' + tag + '.json', { argv: process.argv.slice(2), own: process.env.VS_AGENT_OWN || null, profile: process.env.STANDIN_PROFILE || null, hubOnly: process.env.VS_HUB_ONLY || null, home: process.env.HOME || null, db: process.env.STANDIN_DB_URL || null });
if (process.argv.includes('wait-term')) { process.on('SIGTERM', () => { put('term-' + tag + '.json', true); process.exit(143); }); setInterval(() => {}, 50); }
else if (process.argv.includes('self-usr2')) { const PI = require(${J(path.join(REPO, 'src/proc-identity.js'))}); PI.signalIdentity(PI.identityOf(process.pid), 'SIGUSR2'); }
else process.exit(code);
`);
const ran = (tag) => { try { return JSON.parse(fs.readFileSync(path.join(SHELF, 'ran-' + tag + '.json'), 'utf8')); } catch { return null; } };
/** the CLI (or a red copy of it) as a real child → { code, signal, out, err } */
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
const asAnswer = (v) => ({ status: v.ok ? 200 : (CD.STATUS[v.code] || 409), body: v });
const realRun = (m, u) => { const k = /\/connection\/([^/]+)\/run$/.exec(u); return m === 'POST' && k ? asAnswer(D.run(decodeURIComponent(k[1]), A)) : null; };
const realRequest = async (m, u) => { const k = /\/connection\/([^/]+)\/request$/.exec(u); return m === 'POST' && k ? asAnswer(await D.request(decodeURIComponent(k[1]), A)) : null; };

try {
  console.log('① THE GRANT FAILS CLOSED — the door');
  grantTo(cid0, CA); grantTo(cid1, CA);
  ON = false; const off = D.run(cid0, A); ON = true;
  const held = mkDoor(CD, { getStore: () => ({ readable: () => false, get: (i) => store.get(i), list: () => store.list() }) }).run(cid0, A);
  const gu = mkDoor(CD, { getGrants: () => ({ rowsFor: () => [{ door: 'connection', resource: '*', to: null, unreadable: true }] }) }).run(cid0, A);
  const nb = D.run(cid0, B), noSuch = D.run('cn-000000000000', A), yes = D.run(cid0, A);
  const refusals = [off, held, gu, nb, noSuch];
  ok(off.code === 'connections_off' && held.code === 'store_unreadable' && gu.code === 'grants_unreadable' && nb.code === 'not_granted' && noSuch.code === 'no_such_connection' && refusals.every((r) => r.ok === false && typeof r.hint === 'string' && r.hint.length > 10) && yes.ok === true,
    '① the switch off, the store not read, the grants not read, a conversation not chosen, no such connection: each refused BY NAME with what to do; the chosen one passes', refusals.map((r) => r.code));
  GRANT.set(cid0, []); const removed = D.run(cid0, A); grantTo(cid0, CA);
  ok(removed.code === 'not_granted' && D.run(cid0, A).ok === true, '① the verdict at EACH call: a grant removed between two asks refuses the second — nothing is kept', removed);
  const MD1 = M.load('src/server/connection-door.js', anchored(dsrc, "    if (!v.ok) return no('not_granted', ", "    if (false) return no('not_granted', ", 'the grant check'), 'no-grant-check');
  ok(mkDoor(MD1).run(cid0, B).ok === true, 'RED CONTROL (the door with no grant check): a conversation the person never chose is answered — the grant would decide nothing');

  console.log('① THE GRANT FAILS CLOSED — the command (r10800 R1: no verdict, no run, by its own reading)');
  HUB.answer = (m, u) => (/\/run$/.test(u) ? 'hang' : { status: 404, body: {} });
  const hang = await runCli(['--call-timeout', '1', ...runArgs('hang')]);
  HUB.answer = (m, u) => (/\/run$/.test(u) ? { status: 403, body: { ok: false, code: 'not_granted', error: 'the connection is not open to this conversation', hint: CD.WAY.not_granted } } : { status: 404, body: {} });
  const refused = await runCli(runArgs('refused'));
  const down = await runCli(runArgs('down'), { api: `http://127.0.0.1:${closedPort}` });
  ok(hang.code === 124 && /nothing was run/.test(hang.err) && !ran('hang') && refused.code === 1 && /refused \[not_granted\]/.test(refused.err) && /→ the user chooses/.test(refused.err) && !ran('refused') && down.code === 3 && /nothing was run/.test(down.err) && !ran('down'),
    '① the command starts NOTHING without a verdict: an answer past its bound (124), a refusal by name with what to do (1), a hub it cannot reach (3)', { hang: [hang.code, hang.err.slice(0, 160)], refused: [refused.code, refused.err.slice(0, 160)], down: [down.code, down.err.slice(0, 160)] });
  HUB.answer = (m, u) => (/\/run$/.test(u) ? { status: 200, body: {} } : { status: 404, body: {} });
  const empty = await runCli(runArgs('not-shape'));
  HUB.answer = (m, u) => (/\/run$/.test(u) ? { status: 200, raw: '<html>a page in front of the hub</html>' } : { status: 404, body: {} });
  const page = await runCli(runArgs('not-shape-page'));
  ok(empty.code === 3 && page.code === 3 && /not VibeSpace's verdict/.test(empty.err + page.err) && !ran('not-shape') && !ran('not-shape-page'),
    '① R1: a 200 whose body is not the door\'s own shape (an empty body, an HTML page) is «not answered» — nothing starts (exit 3)', { empty: [empty.code, empty.err.slice(0, 160)], page: [page.code, page.err.slice(0, 160)] });
  const redCliR1 = M.write('data/bin/vibespace-connection', anchored(clisrc, "    if (res.ok && data && data.ok === true) return { ok: true, status: res.status, data };", "    if (res.ok) return { ok: true, status: res.status, data: data || {} };", 'the door\'s shape'), 'any-2xx-runs');
  HUB.answer = (m, u) => (/\/run$/.test(u) ? { status: 200, body: {} } : { status: 404, body: {} });
  await runCli(runArgs('red-not-shape'), { cli: redCliR1 });
  ok(!!ran('red-not-shape'), 'RED CONTROL (a CLI that runs on any 2xx): an empty 200 starts the command with no verdict');
  const runAsk = "    const r = await ask('POST', '/api/agent/connection/' + enc(id) + '/run');\n    if (!r.ok) refusedExit(r);\n";
  const redCli1 = M.write('data/bin/vibespace-connection', anchored(clisrc, runAsk, "    const r = await ask('POST', '/api/agent/connection/' + enc(id) + '/run');\n", 'the run refusal'), 'run-on-refusal');
  HUB.answer = (m, u) => (/\/run$/.test(u) ? { status: 403, body: { ok: false, code: 'not_granted', error: 'not open', hint: CD.WAY.not_granted } } : { status: 404, body: {} });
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
  ok(/values are VibeSpace's own/.test(manual) && /value_held_back/.test(manual) && !/waits for the approval/.test(manual + clisrc),
    '② r10802 / R6: the manual says which names are handed and whose values, and what a held-back value\'s refusal means; nothing says a conversation «waits for the approval» while nothing wakes it');

  console.log('③ THE ASK CARRIES THE CONNECTION\'s ID AND NOTHING OF THE COMMAND');
  HUB.seen.length = 0;
  HUB.answer = (m, u) => realRun(m, u) || { status: 200, body: { ok: true, state: 'unknown', carded: false, waiting: false } };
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

  console.log('④ THE DOOR — the agent prefix, declared fields only, a job as its owner, the paired machine');
  await readNow(SIGNED_IN);
  const st4 = D.status(cid0, A);
  ok(st4.ok === true && J(Object.keys(st4.connection).sort()) === J(['asOf', 'expiresAt', 'id', 'label', 'state']) && st4.connection.state === 'signed in' && !J(st4).includes(ACCOUNT) && !J(D.list(A)).includes(ACCOUNT),
    '④ status and list answer the DECLARED fields only (id, label, state, expiry, as of) — never the reading\'s account, never the raw answer', st4);
  const MD4 = M.load('src/server/connection-door.js', anchored(dsrc, "  const fieldsOf = (row) => {", "  const fieldsOf = (row) => row; const fieldsOf0 = (row) => {", 'the declared fields'), 'row-whole');
  ok(J(mkDoor(MD4).status(cid0, A)).includes(ACCOUNT), 'RED CONTROL (the row served whole): the person\'s account read from the tool reaches the agent');
  const lA = D.list(A), lB = D.list(B);
  ok(lA.ok === true && lA.connections.some((x) => x.id === cid0) && lB.ok === true && !lB.connections.some((x) => x.id === cid0 || x.id === cid1),
    '④ R10: B\'s list leaves out what only A was granted (each row judged now)', { A: lA.connections.map((x) => x.id), B: lB.connections.map((x) => x.id) });
  const jA = D.run(cid0, as('jbt_a')), jB = D.run(cid0, as('jbt_b')), jGone = as('jbt_gone'), jDone = as('jbt_done');
  ok(jA.ok === true && jB.code === 'not_granted' && jGone.code === 'owner_not_running' && jDone.code === 'job_not_running',
    '④ a running job acts AS its owner conversation, no wider (A\'s job passes, B\'s is refused); a job whose conversation is not running and a finished job are refused by name', { jA: jA.code, jB: jB.code, jGone: jGone.code, jDone: jDone.code });
  const MDJ = M.load('src/server/connection-door.js', anchored(dsrc, "    for (const [id, s] of activeSessions) if (addressableId(s) === cid) return { s, id, job: { id: String(job.id) } };", "    for (const [id, s] of activeSessions) if (true) return { s, id, job: { id: String(job.id) } };", 'the job\'s owner'), 'job-wider');
  const dJ = mkDoor(MDJ);
  ok(dJ.run(cid0, as('jbt_b', dJ)).ok === true, 'RED CONTROL (a job judged wider than its owner — by the first live conversation): B\'s job is answered with A\'s grant');
  const heldStore = mkDoor(CD, { getStore: () => ({ readable: () => false, get: (i) => store.get(i), list: () => store.list() }) });
  const pR = [D.run(cid0, RMT).code, D.run('cn-000000000000', RMT).code, D.status('cn-0000000000ff', RMT).code, D.list(RMT).code, heldStore.run(cid0, RMT).code];
  ok(pR.every((c) => c === 'connection_hub_only'), '④ R8: a conversation on a paired machine gets ONE answer before the store is read, whatever the id (a real one, an unknown one, the list, an unread store)', pR);
  const MD8 = M.load('src/server/connection-door.js', anchored(dsrc, "    if (c.s && c.s.host) return no('connection_hub_only', HUB_ONLY);   // r10800 R8: ONE answer for a paired machine, before the store is read, whatever the id\n", "", 'the paired check first'), 'paired-after-store');
  ok(mkDoor(MD8).run('cn-000000000000', RMT).code === 'no_such_connection', 'RED CONTROL (the paired check after the store): an unknown id answers no_such_connection — whether an id exists would leak');
  const door = read('src/door.js'), paths = [...dsrc.matchAll(/app\.(?:get|post)\('([^']+)'/g)].map((m) => m[1]), boot = JSON.parse(read('scripts/fixtures/boot-sentinel-gets.json'));
  ok(door.includes("if (p.startsWith('/api/agent/')) return next();") && paths.length === 5 && paths.every((p) => p.startsWith('/api/agent/connection')) && ['/api/agent/connection', '/api/agent/connection/:id'].every((p) => boot.smoke.includes(p)),
    '④ every route of the door stands under the auth layer\'s agent prefix (judged by its own bearer) and each GET is in the boot census', paths);

  console.log('⑤ THE WAITERS');
  ENG = mkEngine();
  await readNow(SIGNED_OUT); tick();
  const f5 = await D.failed(cid0, A); tick();
  const q5 = await D.request(cid0, A);
  const onDisk = () => (JSON.parse(fs.readFileSync(path.join(DATA, 'connections.json'), 'utf8')).connections.find((r) => r.id === cid0) || {}).waiters || [];
  ok(f5.ok === true && f5.waiting === true && J(store.get(cid0).waiters) === J([CA]) && J(onDisk()) === J([CA]) && q5.ok === true && store.get(cid0).waiters.length === 1,
    '⑤ a failed run on a reading that SAYS signed out is noted among the waiters (in the row, on the file through the store\'s writer); a request from the same conversation keeps it ONE waiter', { f5, q5, waiters: store.get(cid0).waiters });
  for (let i = 0; i < 70; i++) store.noteWaiter(cid0, 'c0ffee00-0000-4000-8000-' + String(i).padStart(12, '0'));
  const w5 = store.get(cid0).waiters;
  ok(w5.length === 64 && !w5.includes(CA) && w5[63].endsWith('000000000069'), '⑤ bounded: 64 at most, the oldest leaving first', w5.length);
  const MSB = M.load('src/server/connections-store.js', anchored(ssrc, "      while (r.waiters.length > CM.LIMITS.waiters) r.waiters.shift();\n", "", 'the bound'), 'no-bound');
  const sB = MSB.create({ dataDir: dirOf('data-redb'), wss: { clients: new Set() }, writer: diskWriter(), log: quiet });
  const idB = (await sB.declare(JSON.parse(J(DECL)))).row.id; for (let i = 0; i < 70; i++) sB.noteWaiter(idB, 'c0ffee00-0000-4000-8000-' + String(i).padStart(12, '0'));
  ok(sB.get(idB).waiters.length === 70, 'RED CONTROL (no bound): the waiters grow past 64');
  store.noteArchived(['claude:' + w5[63], w5[62]]);
  const w5b = store.get(cid0).waiters;
  ok(w5b.length === 62 && !w5b.includes(w5[63]) && !w5b.includes(w5[62]) && J(onDisk()) === J(w5b), '⑤ an archived conversation leaves (the sidebar\'s list: `<backend>:<id>` and a bare id), on the file too', w5b.length);
  const MS5 = M.load('src/server/connections-store.js', anchored(ssrc, "      if (!gone.size || !hold.writable('a waiting conversation')) return 0;\n", "      return 0;\n", 'the archive'), 'no-archive');
  const s5 = MS5.create({ dataDir: dirOf('data-red5'), wss: { clients: new Set() }, writer: diskWriter(), log: quiet });
  const id5 = (await s5.declare(JSON.parse(J(DECL)))).row.id; s5.noteWaiter(id5, CA); s5.noteArchived(['claude:' + CA]);
  ok(s5.get(id5).waiters.includes(CA), 'RED CONTROL (no archive): an archived conversation keeps waiting for ever');

  console.log('⑤b r11422 (A1) — A CALLER THE READING REFUSED WAITS TOO: only a caller the grant admits, once, and the person told');
  {
    const kept5 = [...store.get(cid0).waiters];
    const clear = async () => { for (const c of [...store.get(cid0).waiters]) await store.takeWaiter(cid0, c); };
    await clear(); ENG = mkEngine(); grantTo(cid0, CA);
    await readNow(SIGNED_OUT);
    const runs = []; for (let i = 0; i < 10; i++) runs.push(D.run(cid0, A));
    ok(runs.every((r) => r.code === 'approval_needed' && r.waiting === true && /waits for the sign-in/.test(r.hint || '')) && J(store.get(cid0).waiters) === J([CA]) && cardsOf(ENG.todos).length === 1,
      '⑤b a run the READING refuses (approval_needed, the grant admitted it first) makes the caller a waiter — ONCE for ten refusals — tells it so, and the connection\'s ONE card stands', { first: runs[0], waiters: store.get(cid0).waiters, cards: cardsOf(ENG.todos).length });
    const MDw = M.load('src/server/connection-door.js', anchored(dsrc, "noted = engine && typeof engine.noteRefused === 'function' ? engine.noteRefused(v.row.id, { conversation: conversationOf(c) }) : null;", 'noted = null;', 'the note'), 'no-note');
    await clear(); const rr = mkDoor(MDw).run(cid0, A);
    ok(rr.code === 'approval_needed' && store.get(cid0).waiters.length === 0, 'RED CONTROL (the door without the note): a caller the reading refuses waits for nothing — after the approval nobody wakes it', { rr, waiters: store.get(cid0).waiters });
    const nb = D.run(cid0, B);
    const toldOnly = (a) => a.code === 'not_granted' && a.waiting === undefined && a.hint === CD.WAY.not_granted && !/wait/.test(`${a.error} ${a.hint}`);
    ok(toldOnly(nb) && !store.get(cid0).waiters.includes(CB), '⑤b a caller the grant does NOT admit, met by a reading «signed out», is refused not_granted, TOLD ONLY THAT (no word of waiting) and is no waiter (the grant is judged first: connection-door.js runAnswer)', { nb, waiters: store.get(cid0).waiters });
    const MDo = M.load('src/server/connection-door.js', anchored(dsrc, '  function runAnswer(id, c) {\n    const v = judge(id, c);', "  function runAnswer(id, c) {\n    { const r0 = getStore().get(String(id)); if (r0 && r0.lastReading && r0.lastReading.signedIn === false) { const n0 = getEngine().noteRefused(r0.id, { conversation: conversationOf(c) }); return no('approval_needed', 'its last reading says it is signed out', n0 && n0.waiting ? { waiting: true, hint: WAITS } : {}); } }\n    const v = judge(id, c);", 'the grant first'), 'reading-before-grant');
    const nbo = mkDoor(MDo).run(cid0, B);
    ok(store.get(cid0).waiters.includes(CB) && !toldOnly(nbo), 'RED CONTROL (a door that reads the reading before it judges the grant): the conversation the grant does not admit is told it waits and becomes a waiter — a turn for a caller nobody granted', { nbo });
    await clear(); grantTo(cid0, CA, CB); tick();
    const q = await D.request(cid0, B);
    ok(q.ok === true && q.waiting === true && J(store.get(cid0).waiters) === J([CB]) && cardsOf(ENG.todos).length === 1, '⑤b a REQUEST met by a reading «signed out» makes the caller a waiter too (the engine\'s one writer, once) and redraws the ONE card', { q, waiters: store.get(cid0).waiters });
    const MEq = M.load('src/server/connection-engine.js', anchored(esrc, "const waiting = (kind === 'failed' || kind === 'request') && state === false", "const waiting = kind === 'failed' && state === false", 'the request waits'), 'request-waits-not');
    await clear(); ENG = mkEngine(MEq); tick(); await D.request(cid0, B);
    ok(!store.get(cid0).waiters.includes(CB), 'RED CONTROL (the request that does not wait): a conversation that asked the person while the reading said signed out is never woken');
    const stale = /nothing wakes (it|them)|waits for nobody\)|adds nobody to any list/, told = [clisrc, dsrc, manual, ...kbConn].join('\n');
    ok(/this conversation waits for the sign-in: it is woken once the person approves it if it runs on this VibeSpace then, else at a later status check/.test(clisrc) && /now waits for the sign-in: it is woken once the person approves it if it runs on this VibeSpace then, else at a later status check/.test(dsrc)
      && /this conversation then waits for the sign-in/.test(manual) && /this conversation also waits for the sign-in/.test(manual) && !stale.test(told),
      '⑤b (B1) the words to the agent are true since U5 — the CLI\'s after a failed run or a request, the door\'s after a refusal, the manual\'s after a failure and a request: it waits, and is woken at the person\'s approval if it runs on this VibeSpace then, else at a later status check; «nothing wakes it», «waits for nobody)» and «adds nobody to any list» are said nowhere (CLI, door, manual, kb)');
    ok(stale.test(told + '\nthis conversation is then noted for the connection, but nothing wakes it when the sign-in is renewed'), 'RED CONTROL (the manual\'s old sentence planted back): the check above names it');
    // r11483 (4): NOT NOTED — the writer answers false (a store held, a landing refused): the old hint, no word of waiting
    await clear(); grantTo(cid0, CA); ENG = mkEngine(); await readNow(SIGNED_OUT); tick();
    const nw0 = store.noteWaiter, oldHint = (a) => a.code === 'approval_needed' && a.waiting === undefined && a.hint === CD.WAY.approval_needed && !/wait/.test(`${a.error} ${a.hint}`);
    let nn = null; store.noteWaiter = () => false; try { nn = D.run(cid0, A); } finally { store.noteWaiter = nw0; }
    ok(!!nn && oldHint(nn) && store.get(cid0).waiters.length === 0, '⑤b r11483 (4) NOT NOTED (the writer answers false): the refusal keeps its old hint, with no word of waiting — and nobody waits', nn);
    const MDw2 = M.load('src/server/connection-door.js', anchored(dsrc, 'noted && noted.waiting ? { waiting: true, hint: WAITS } : {}', '{ waiting: true, hint: WAITS }', 'waits only when noted'), 'waits-unnoted');
    let nr = null; store.noteWaiter = () => false; try { nr = mkDoor(MDw2).run(cid0, A); } finally { store.noteWaiter = nw0; }
    ok(!!nr && !oldHint(nr) && /waits for the sign-in/.test(nr.hint || ''), 'RED CONTROL (a door that says it waits whatever the writer answered): a conversation on no list is told it will be woken', nr);
    // r11483 (3): the CLI after a request — a request that made no wait never reads as the end of an earlier wait
    const reqSays = async (body, cli = CLI) => { HUB.answer = (m, u) => (/\/request$/.test(u) ? { status: 200, body: { ok: true, ...body } } : { status: 404, body: {} }); return (await runCli(['request', cid0], { cli })).out; };
    const reqOk = (a, b, c) => /this request starts no wait \(a wait this conversation already has stands\)/.test(a) && /it reads signed in, so this conversation waits for nothing/.test(b) && /this conversation waits for the sign-in/.test(c) && !/waits for nobody/.test(a + b + c);
    const q1 = await reqSays({ state: 'unknown', carded: true, waiting: false }), q2 = await reqSays({ state: 'signed in', carded: false, waiting: false }), q3 = await reqSays({ state: 'signed out', carded: true, waiting: true });
    ok(reqOk(q1, q2, q3), '⑤b r11483 (3) after a request the CLI says what is true for a conversation that may already wait: «starts no wait (a wait … already has stands)» where it cannot tell, «signed in … waits for nothing», the waiting words where it waits', [q1, q2, q3]);
    const redCliQ = M.write('data/bin/vibespace-connection', anchored(clisrc, ": r.data.state === 'signed in' ? '; it reads signed in, so this conversation waits for nothing' : '; this request starts no wait (a wait this conversation already has stands)'));", ": '; this command waits for nobody'));", 'the request\'s no-wait words'), 'request-waits-for-nobody');
    ok(!reqOk(await reqSays({ state: 'unknown', carded: true, waiting: false }, redCliQ), q2, q3), 'RED CONTROL (the old words): «this command waits for nobody» is printed to a conversation that may already wait');
    // r11483 (1)-(3): the manual names the card's two no-card cases and the bound; the door's and the CLI's words name the third road
    const THIRD = 'a wake refused then (by the spend guard, or with no way in) reaches it at its next turn';
    const toldAll = (man, cs, ds) => cs.includes(THIRD) && ds.includes(THIRD) && man.includes('reaches it at its next turn') && /none is\s+filed when they closed that card in the last ten minutes, or while their own sign-in is running/.test(man) && /the oldest leaves\s+the list and is not told/.test(man);
    ok(toldAll(manual, clisrc, dsrc), '⑤b r11483 (1)-(3) the manual says when no card is filed (closed in the last ten minutes; the person\'s own sign-in running) and that past 64 the oldest leaves untold; the door\'s and the CLI\'s words name the third road (a wake refused at the approval reaches it at its next turn)');
    ok(!toldAll(manual.replace(/the oldest leaves\s+the list and is not told/, ''), clisrc, dsrc) && !toldAll(manual, clisrc.split(THIRD).join(''), dsrc), 'RED CONTROL (a manual without the bound; a CLI without the third road): the check above names each');
    await clear(); for (const c of kept5) store.noteWaiter(cid0, c); grantTo(cid0, CA); ENG = mkEngine();
  }

  console.log('⑥ THE CARD SAYS ONLY WHAT IS KNOWN (r10800 R3–R6)');
  // R3: a failed run on «unknown» files no card; the agent is told the reading
  ENG = mkEngine(); await readNow(UNKNOWN); tick();
  const fU = await D.failed(cid0, A);
  ok(fU.ok === true && fU.state === 'unknown' && fU.carded === false && fU.waiting === false && cardsOf(ENG.todos).length === 0,
    '⑥ R3: after a failed run on a reading that cannot tell, NO card — a failed command need not be the tool; the agent is told the reading', fU);
  const ME3 = M.load('src/server/connection-engine.js', anchored(esrc, ": state === false ? 'needed' : null;", ": state !== true ? 'needed' : null;", 'a card only where it says signed out'), 'card-on-unknown');
  ENG = mkEngine(ME3); await readNow(UNKNOWN); tick(); await D.failed(cid0, A);
  ok(cardsOf(ENG.todos).length === 1, 'RED CONTROL (a card on «unknown»): the person reads «signed out» of a tool that may be signed in');
  // signed out: failed twice and a request → ONE card; no redraw where it says the same (R5); the request's card names who asks (R4)
  ENG = mkEngine(); await readNow(SIGNED_OUT); tick();
  await D.failed(cid0, A); tick(); await D.failed(cid0, A); tick();
  const r0 = ENG.todos.redraws;
  const q6 = await D.request(cid0, A); tick(); await D.request(cid0, A);
  const open6 = cardsOf(ENG.todos);
  ok(open6.length === 1 && open6[0].action.type === CE.CARD_TYPE && open6[0].action.phase === 'askedOut' && /standin-wa/.test(open6[0].text) && r0 === 0 && ENG.todos.redraws === 1 && q6.carded === true,
    '⑥ two failed runs and two requests on «signed out»: ONE card; the failed runs redraw nothing (the card says the same — R5); the request redraws it ONCE, naming the conversation that asks (R4)', { phases: open6.map((i) => i.action.phase), text: open6[0] && open6[0].text, redraws: [r0, ENG.todos.redraws] });
  const ME5 = M.load('src/server/connection-engine.js', anchored(esrc, "        if (it && it.action && ((it.action.phase === phase && it.text === filing.text && it.detail === filing.detail) || (phase === 'needed' && it.action.phase === 'askedOut'))) return true;   // R5: it says the same (a request's «signed out» card already says what «needed» says)\n", "", 'the same words'), 'redraw-each');
  ENG = mkEngine(ME5); await readNow(SIGNED_OUT); tick(); await D.failed(cid0, A); tick(); await D.failed(cid0, A);
  ok(ENG.todos.redraws >= 2, 'RED CONTROL (a redraw each time): every report saves and broadcasts a card that did not change', ENG.todos.redraws);
  const MD6 = M.load('src/server/connection-door.js', anchored(dsrc, "      const r = await engine.agentReport(v.row.id, { kind: 'request', conversation: conversationOf(c), conversationName: conversationNameOf(c) });", "      const r = await engine.agentReport(v.row.id, { kind: 'request' });", 'who asks'), 'no-name');
  ENG = mkEngine(); await readNow(SIGNED_IN); tick(); await mkDoor(MD6).request(cid0, A);
  ok(cardsOf(ENG.todos).length === 1 && !/standin-wa/.test(cardsOf(ENG.todos)[0].text), 'RED CONTROL (no name handed): the card cannot say who asks');
  // R5: the person closes the card — an agent's ask does not bring it back inside the bound; a changed reading ends the bound
  ENG = mkEngine(); await readNow(SIGNED_IN); tick();
  const a6 = await D.request(cid0, A), card6 = cardsOf(ENG.todos)[0];
  ok(a6.carded === true && !!card6 && card6.action.phase === 'asked' && /asks you to renew the sign-in/.test(card6.text) && /standin-wa/.test(card6.text), '⑥ R4: a request while it reads signed in — ««standin-wa» asks you to renew», never «signed out»', card6 && card6.text);
  ENG.todos.setStatus(card6.id, 'done', 'user'); tick();
  const b6 = await D.request(cid0, A);
  ok(b6.carded === false && cardsOf(ENG.todos).length === 0, '⑥ R5 + R6: the person closed it — the next request inside the bound files none, and says so (carded false: no card stands)', b6);
  STATE = SIGNED_OUT; tick();   // the agent's own ask reads it (no person's press in between)
  const c6 = await D.request(cid0, A);
  ok(c6.carded === true && cardsOf(ENG.todos).length === 1 && cardsOf(ENG.todos)[0].action.phase === 'askedOut' && /signed out/.test(cardsOf(ENG.todos)[0].text), '⑥ R5: a changed reading ends the bound — the «signed out» card is filed, naming who asks', cardsOf(ENG.todos).map((i) => i.action.phase));
  const MEQ = M.load('src/server/connection-engine.js', anchored(esrc, "      if (agent && closedLately(row.id, phase)) return false;   // R5: the person closed it a moment ago\n", "", 'the quiet bound'), 'no-quiet');
  ENG = mkEngine(MEQ); await readNow(SIGNED_IN); tick(); await D.request(cid0, A); ENG.todos.setStatus(cardsOf(ENG.todos)[0].id, 'done', 'user'); tick(); await D.request(cid0, A);
  ok(cardsOf(ENG.todos).length === 1, 'RED CONTROL (no quiet bound): the card the person just closed comes straight back');
  const MER6 = M.load('src/server/connection-engine.js', anchored(esrc, "carded: !!openItemOf(row.id), waiting };", "carded: !!phase, waiting };", 'carded where a card stands'), 'carded-from-phase');
  ENG = mkEngine(MER6); await readNow(SIGNED_IN); tick(); await D.request(cid0, A); ENG.todos.setStatus(cardsOf(ENG.todos)[0].id, 'done', 'user'); tick();
  ok((await D.request(cid0, A)).carded === true, 'RED CONTROL (carded from the phase): the agent is told «the user has a card» where none stands');
  ENG = mkEngine(); await readNow(SIGNED_IN); tick();
  HUB.answer = async (m, u) => (await realRequest(m, u)) || { status: 404, body: {} };
  const rq1 = await runCli(['request', cid0]); ENG.todos.setStatus(cardsOf(ENG.todos)[0].id, 'done', 'user'); tick();
  const rq2 = await runCli(['request', cid0]);
  ok(rq1.code === 0 && /has one card/.test(rq1.out) && rq2.code === 0 && /no card stands/.test(rq2.out), '⑥ R6: the command says «the user has one card» only where one stands', [rq1.out.trim(), rq2.out.trim()]);

  console.log('⑦ THE CHILD\'s WORLD');
  ENG = mkEngine(); await readNow(SIGNED_IN);
  const r7 = D.run(cid0, A);
  ok(r7.ok === true && J(r7.env) === J({ STANDIN_PROFILE: 'standin-profile-a' }), '⑦ the hub hands only the DECLARED plain names (their values as it holds them) — no HOME, no other name of the hub\'s', r7.env);
  HUB.answer = (m, u) => realRun(m, u) || { status: 200, body: { ok: true, state: 'signed in', carded: false, waiting: false } };
  await runCli(runArgs('world'));
  const w7 = ran('world');
  ok(!!w7 && w7.own === 'agent-own-value' && w7.profile === 'standin-profile-a' && w7.hubOnly === null && w7.home !== '/hub-home', '⑦ the command sees the agent\'s own environment and the declared name — nothing else of the hub\'s', w7);
  const MD7 = M.load('src/server/connection-door.js', anchored(dsrc, "    const { values } = CM.declaredValues(row, env);", "    const values = { ...env };", 'the declared names'), 'hub-env-whole');
  ok(J(mkDoor(MD7).run(cid0, A).env || {}).includes('hub-only-value'), 'RED CONTROL (the hub\'s env handed whole): a name only the hub holds reaches the agent\'s command');
  ok(SPAWN_ROWS.some((r) => r[0] === 'data/bin/vibespace-connection' && r[1] === 'cmd[0]' && r[2] === 'upstream' && r[3] === 1), '⑦ the CLI\'s child is a row of the spawn census (upstream: the agent\'s own env + the declared names)');

  console.log('THE NAMES (r10799 / r10800 R2 / r10802)');
  const vHub = ['VIBESPACE_STANDIN_MARK', 'VS_STANDIN_X', 'vs_standin_lower'].map((n) => CM.validateDeclaration({ ...JSON.parse(J(DECL)), env: [n] }));
  const vOk = CM.validateDeclaration({ ...JSON.parse(J(DECL)), env: ['KUBECONFIG', 'HOME', 'AWS_PROFILE', 'GNUPGHOME'] });
  ok(vHub.every((v) => !v.ok && v.code === 'bad_declaration' && v.field === 'env' && /VibeSpace's own names/.test(v.why)) && vOk.ok === true,
    'THE WRITE: the hub\'s own names (VIBESPACE_, VS_ — any case) are refused by name; a path, a config folder or a cloud profile name the tool needs is not (no wall)', vHub.map((v) => v.why));
  const CMR = M.load('src/connection-model.js', anchored(msrc, "  if (ENV_HUB_PREFIXES.some((x) => u.startsWith(x))) return", "  if (false) return", 'the hub\'s own names'), 'no-hub-prefixes');
  ok(CMR.validateDeclaration({ ...JSON.parse(J(DECL)), env: ['VIBESPACE_STANDIN_MARK'] }).ok === true, 'RED CONTROL (a model without the hub\'s prefixes): a hub name is declared and would be handed');
  // R2: the ONE rule is carried by every run — a cloud tool's profile name reaches the status read
  ENG = mkEngine(); reads.length = 0; STATE = SIGNED_IN; tick();
  const r2 = await ENG.E.read(cid1, 'person', { fresh: true });
  ok(r2.ok === true && reads.length === 1 && reads[0].env.AWS_PROFILE === 'standin-cloud-profile' && reads[0].env.STANDIN_DB_URL === DB_URL_PLAIN && !('VS_HUB_ONLY' in reads[0].env),
    'R2: a declared cloud profile name is carried by the status read (the ONE rule asked by the write and every run); nothing else of the hub\'s', { ok: r2.ok, env: reads[0] && Object.keys(reads[0].env) });
  const MER2 = M.load('src/server/connection-engine.js', anchored(esrc, "  const keepOf = () => XDG_KEEP.filter((n) => Object.prototype.hasOwnProperty.call(env, n));", "  const keepOf = (row) => [...XDG_KEEP, ...(row.env || [])].filter((n) => Object.prototype.hasOwnProperty.call(env, n));", 'the keep road'), 'keep-road');
  const E2 = mkEngine(MER2).E; let threw2 = null; tick();
  try { await E2.read(cid1, 'person', { fresh: true }); } catch (e) { threw2 = e; }
  ok(!!threw2 && /secret's shape/.test(String(threw2.message)), 'RED CONTROL (this tip\'s keep road): the status read throws on the cloud profile name the write accepted', threw2 && String(threw2.message).slice(0, 120));
  // the hand-out: a value the shapes module masks is NEVER handed; the row says which name and why, once; never the value
  ENG = mkEngine(); STATE = SIGNED_IN; tick(); await ENG.E.read(cid1, 'person', { fresh: true });
  HUBENV.STANDIN_DB_URL = DB_URL_HELD; LOGS.length = 0;
  const h1 = D.run(cid1, A), row1 = store.get(cid1), at1 = row1.heldBack[0] && row1.heldBack[0].at;
  nowT += 5000; const h2 = D.run(cid1, A), row2 = store.get(cid1);
  const where = [J(h1), J(h2), J(row2), J(CM.publicRow(row2)), fs.readFileSync(path.join(DATA, 'connections.json'), 'utf8'), LOGS.join('\n')].join('\n');
  ok(h1.ok === false && h1.code === 'value_held_back' && !h1.env && /STANDIN_DB_URL/.test(h1.error) && /change the connection/.test(h1.hint) && J(row1.heldBack.map((h) => [h.name, h.why])) === J([['STANDIN_DB_URL', 'value_reads_as_secret']]) && h2.code === 'value_held_back' && row2.heldBack[0].at === at1 && !where.includes(PASS_PIECE),
    'THE HAND-OUT: a value that reads as a secret is never handed — the run refused BY NAME (ask the user to change the declaration); the row says which name and why, ONCE (a second run rewrites nothing); the value is in no answer, row, file or journal line', { h1: h1.code, held: row2.heldBack });
  HUBENV.STANDIN_DB_URL = DB_URL_HELD;
  HUB.answer = (m, u) => realRun(m, u) || { status: 404, body: {} };
  const hc = await runCli(['run', cid1, '--', process.execPath, RUNNER, 'held']);
  ok(hc.code === 1 && /refused \[value_held_back\]/.test(hc.err) && !ran('held') && !(hc.err + hc.out).includes(PASS_PIECE), 'THE HAND-OUT: the command starts nothing and prints the name, never the value', [hc.code, hc.err.slice(0, 200)]);
  const MDH = M.load('src/server/connection-door.js', anchored(dsrc, "    const held = Object.keys(values).filter((n) => masked(values[n]));", "    const held = [];", 'the value judge'), 'no-value-judge');
  ok(J(mkDoor(MDH).run(cid1, A).env || {}).includes(PASS_PIECE), 'RED CONTROL (a door with no value judge): the value VibeSpace holds reaches the agent\'s command');
  HUBENV.STANDIN_DB_URL = DB_URL_PLAIN;
  const h3 = D.run(cid1, A);
  ok(h3.ok === true && h3.env.STANDIN_DB_URL === DB_URL_PLAIN && h3.env.AWS_PROFILE === 'standin-cloud-profile' && store.get(cid1).heldBack.length === 0, 'THE HAND-OUT: once the value no longer reads as a secret it is handed and the row\'s note goes', { ok: h3.ok, held: store.get(cid1).heldBack });
  HUBENV.STANDIN_DB_URL = DB_URL_HELD; D.run(cid1, A); const before = store.get(cid1).heldBack.length;
  await store.edit(cid1, { label: 'Stand-in cloud, edited' });
  ok(before === 1 && store.get(cid1).heldBack.length === 0, 'THE HAND-OUT: an edit of the declaration clears what was held back (r10802)', { before, after: store.get(cid1).heldBack });
  HUBENV.STANDIN_DB_URL = DB_URL_PLAIN;
  const rv = CM.validateDeclaration({ ...JSON.parse(J(DECL)), heldBack: [{ name: 'STANDIN_PROFILE', why: 'value_reads_as_secret' }] });
  ok(!rv.ok && rv.code === 'runtime_fact' && rv.field === 'heldBack', 'THE HAND-OUT: the held-back fact is never taken from a request (a runtime fact)', rv);

  console.log('⑧ NOTHING PRIVATE (the leg reads LINKS only — never a word that is not a link)');
  const unit = { 'src/server/connection-door.js': dsrc, 'data/bin/vibespace-connection': clisrc, 'docs/agent/connection-manual.md': manual, 'scripts/test-connection-door.mjs': read('scripts/test-connection-door.mjs') };
  const hostsOf = (t) => [...t.matchAll(/https?:\/\/([^/\s'"`)<>]+)/g)].map((m) => m[1]).filter((h) => !/^127\.0\.0\.1\b|^\$\{/.test(h));   // the suite's own loopback stand-in hub is no host of the world
  const bad8 = Object.entries(unit).flatMap(([f, t]) => hostsOf(t).filter((h) => !h.endsWith('.example.test')).map((h) => f + ': ' + h));
  ok(bad8.length === 0, '⑧ every link in the unit\'s files is on a made-up host (.example.test) — links only', bad8);
  ok(hostsOf('see ' + 'https:' + '//gate.real-vendor.com/x').some((h) => !h.endsWith('.example.test')), 'RED CONTROL (a planted real-looking host): the check names it');

  console.log('the run\'s own: approval_needed, the exit code, every signal, an unanswered report, the hold on run');
  await readNow(SIGNED_OUT); const an = D.run(cid0, A);
  await readNow(UNKNOWN); const un = D.run(cid0, A);
  ok(an.code === 'approval_needed' && an.waiting === true && /waits for the sign-in/.test(an.hint || '') && un.ok === true, 'approval_needed ONLY when the reading SAYS signed out (the caller then waits, r11422); «unknown» never blocks', { an: an.code, un: un.ok });
  const MD9 = M.load('src/server/connection-door.js', anchored(dsrc, "    if (v.row.lastReading && v.row.lastReading.signedIn === false) {", "    if (v.row.lastReading && v.row.lastReading.signedIn !== true) {", 'unknown never blocks'), 'unknown-blocks');
  ok(mkDoor(MD9).run(cid0, A).code === 'approval_needed', 'RED CONTROL (unknown blocks): a tool whose reading cannot tell is refused although it may be signed in');
  await readNow(SIGNED_IN);
  HUB.answer = (m, u) => realRun(m, u) || (/\/failed$/.test(u) ? 'hang' : { status: 404, body: {} });
  const r9 = await runCli(['--call-timeout', '1', ...runArgs('exit7', 'code=7')]);
  ok(r9.code === 7 && /did not answer its report/.test(r9.err), 'the command\'s exit code passes through (7), and a report the hub does not answer is said — the exit code stands', [r9.code, r9.err.slice(0, 200)]);
  const redCli9 = M.write('data/bin/vibespace-connection', anchored(clisrc, ", onExpiry: 'throw' });", " });", 'the report\'s expiry'), 'report-expiry-exits');
  const r9r = await runCli(['--call-timeout', '1', ...runArgs('exit7-red', 'code=7')], { cli: redCli9 });
  ok(r9r.code === 124, 'RED CONTROL (a report whose expiry exits): the command\'s own exit code 7 is lost to 124', r9r.code);
  HUB.answer = (m, u) => realRun(m, u) || { status: 200, body: { ok: true, state: 'signed in', carded: false, waiting: false } };
  const USR2 = 128 + os.constants.signals.SIGUSR2;
  const r7s = await runCli(runArgs('usr2', 'self-usr2'));
  ok(r7s.code === USR2, `R7: a command ended by SIGUSR2 leaves 128 + its own number (${USR2}) — every signal, as the manual says`, r7s.code);
  const redCli7 = M.write('data/bin/vibespace-connection', anchored(clisrc, "128 + ((signal && require('node:os').constants.signals[signal]) || 1)", "128 + ({ SIGHUP: 1, SIGINT: 2, SIGQUIT: 3, SIGKILL: 9, SIGTERM: 15 }[signal] || 1)", 'the signal\'s number'), 'signal-table');
  ok((await runCli(runArgs('usr2-red', 'self-usr2'), { cli: redCli7 })).code === 129, 'RED CONTROL (the five-signal table): SIGUSR2 comes out as 129');
  let cli10 = null;
  const r10p = runCli(runArgs('term', 'wait-term'), { onStart: (c) => { cli10 = c; } });
  await until(() => !!ran('term'));
  cli10.kill('SIGTERM');
  const r10 = await r10p;
  ok(r10.code === 143 && fs.existsSync(path.join(SHELF, 'term-term.json')), 'a SIGTERM to the command passes to its child, whose own exit (143) is the command\'s', r10.code);
  const touchesStdin = (t) => /process\.stdin\b/.test(t.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'));
  ok(!touchesStdin(clisrc) && /require\('node:tty'\)\.isatty\(0\)/.test(clisrc) && touchesStdin(clisrc + '\nconst t = process.stdin.isTTY;'), 'R10: the CLI reads the terminal without opening its own input (isatty of fd 0) — a planted process.stdin is named');
  const rowR = TR.AGENT_TOOL_RULES.find((r) => r.tool === 'vibespace-connection');
  ok(!!rowR && J([...rowR.verbs].sort()) === J(['help', 'list', 'request', 'status']) && !!rowR.held && typeof rowR.held.run === 'string' && !('vibespace-connection' in TR.HELD_TOOLS),
    'R9: the hold is on `run` alone — list, status and request are pre-approved reads and an ask', rowR && { verbs: rowR.verbs, held: Object.keys(rowR.held || {}) });
} catch (e) {
  ok(false, 'the suite did not throw', e && e.stack);
} finally {
  server.close();
}
report();
