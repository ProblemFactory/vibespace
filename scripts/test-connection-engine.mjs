#!/usr/bin/env node
// test-connection-engine — row B-2565 «Connections», unit U2 (lane bl-tests-chrome, 主开发 r6815 / r6825): THE SIGN-IN AND THE
// RENEWAL WITH ITS CARD (src/server/connection-engine.js, the owner's three presses in src/routes/connections.js). Every leg runs the
// product's engine over the REAL store (a scratch data folder, a writer that writes what the store produces), a For-you stand-in that
// records what is filed, and a STAND-IN TOOL: a node script THIS suite writes into its scratch folder — invented words only
// (vs-standin-gate, standin-…), its host under .example.test. No real tool runs. Each law's leg has its red copy:
//   ① THE CLI LOCATION LAW — the run's PATH is the login shell's answer; nothing found = tool_not_found, the card, NO start
//   ② NEVER THE LOOP's — a status read rides the hub's starter (a whole env built by the lawful builder), never a direct start
//   ③ THE ENV — HOME, the XDG names and the declared plain names kept by name; no secret-shaped name and no VIBESPACE_ name of the hub
//   ④ THE APPROVAL CARD — the declared line read while the child waits: the link only on a passing verdict, the code as text; the
//      approval → one reading → the after-sign-in commands → «Signed in», the card closed
//   ⑤ APPROVED IS THE CHILD's OWN EXIT 0, then one reading (r6825 (c)) — a status that reads signed in never approves an exit 1
//   ⑥ one child a connection; «Stop» and VibeSpace's own bound end it by its handle
//   ⑦ THE DOORS — a bearer at each sign-in route is refused by name; the switch off starts nothing
//   ⑧ THE LAWS (r6825 (i)–(iii)) — the planted code is in no file of the data folder, no journal line and no For-you item; the engine
//      fetches nothing; it signals nothing but the handle it holds, and a restart says «not seen»
import fs from 'node:fs';
import path from 'node:path';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CS = require('../src/server/connections-store.js');
const CE = require('../src/server/connection-engine.js');
const CR = require('../src/routes/connections.js');
const ROOT = scratch('connection-engine');
const M = mutantCopies('connection-engine', REPO);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const J = JSON.stringify;
const dirOf = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
function edit(text, from, to, file) {
  const n = String(text).split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${J(from).slice(0, 90)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let v = false; try { v = f(); } catch { } if (v) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };

// ── THE STAND-IN TOOL (invented words; it reads and writes only its own shelf) ──
const HOST = 'gate.example.test', CODE = 'STANDIN-PLANTED-7Q';
const BIN = dirOf('bin'), SHELF = dirOf('shelf');
const STANDIN = path.join(BIN, 'vs-standin-gate');
fs.writeFileSync(STANDIN, `#!${process.execPath}
const fs = require('fs'), path = require('path');
const SHELF = ${J(SHELF)}, verb = process.argv[2];
const put = (n, v) => fs.writeFileSync(path.join(SHELF, n), typeof v === 'string' ? v : JSON.stringify(v));
const has = (n) => fs.existsSync(path.join(SHELF, n));
put('env-' + verb + '.json', { cwd: process.cwd(), PATH: process.env.PATH || null, HOME: process.env.HOME || null, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME || null, STANDIN_SHELF: process.env.STANDIN_SHELF || null, secret: process.env.VS_STANDIN_TOKEN || null, hub: Object.keys(process.env).filter((k) => k.startsWith('VIBESPACE_')) });
if (verb === 'standin-state') { if (has('state-fails')) process.exit(9); if (has('state-hold')) { const t0 = Date.now(); while (!has('state-release') && Date.now() - t0 < 10000) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } } if (has('approved')) { process.stdout.write(JSON.stringify({ standin_holder: 'standin-holder', standin_ticket: 'standin-t1' })); process.exit(0); } process.exit(3); }
else if (verb === 'standin-pull') { if (has('pull-hold')) { const t0 = Date.now(); while (!has('pull-release') && Date.now() - t0 < 10000) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } } put('pulled', '1'); process.exit(has('pull-fails') ? 1 : 0); }
else if (verb === 'standin-pull2') { put('pulled2', '1'); process.exit(0); }
else if (verb === 'standin-enter' || verb === 'standin-refresh') {
  process.on('SIGTERM', () => { put('got-term', '1'); process.exit(143); });
  const host = has('other-host') ? 'elsewhere.example.test' : ${J(HOST)};
  process.stderr.write('<b>stand-in</b> warming up\\n');
  if (has('burst')) process.stderr.write(Array.from({ length: 200 }, (_, i) => 'standin-burst ' + i).join('\\n') + '\\n');
  process.stderr.write('vs-standin-gate: kindly confirm the stand-in at https://' + host + '/standin-confirm standinkey ${CODE}\\n');
  const tick = setInterval(() => { if (has('approve')) { clearInterval(tick); if (!has('approve-unmarked')) put('approved', '1'); process.exit(has('enter-fails') ? 1 : 0); } }, 30);
} else process.exit(2);
`, { mode: 0o755 });
const DECL = Object.freeze({
  label: 'Stand-in gate', command: 'vs-standin-gate',
  verbs: { status: ['standin-state', '--standin-object'], signIn: ['standin-enter', '--standin-quiet'], renew: ['standin-refresh', '--standin-hold'], afterSignIn: [['standin-pull']] },
  statusReading: { signedIn: { fields: ['standin_holder', 'standin_ticket'] }, signedOut: { exits: [3] }, account: 'standin_holder' },
  approvalLine: { before: 'vs-standin-gate: kindly confirm the stand-in at', codeWord: 'standinkey' },
  approvalHost: HOST, env: ['STANDIN_SHELF'],
});
const SHELL_PATH = [BIN, path.dirname(process.execPath), '/usr/bin', '/bin'].join(':');
const FOUND = { kind: 'path', path: STANDIN, shellPath: SHELL_PATH, via: 'program' };
const ENV = { ...process.env, HOME: dirOf('home'), XDG_CONFIG_HOME: dirOf('xdg'), STANDIN_SHELF: SHELF, VS_STANDIN_TOKEN: ['planted', 'secret', 'value'].join('-'), VIBESPACE_STANDIN_MARK: '1' };
const shelf = (n) => path.join(SHELF, n);
const touch = (n) => fs.writeFileSync(shelf(n), '1');
const rm = (...ns) => { for (const n of ns) fs.rmSync(shelf(n), { force: true }); };
const envSeen = (verb) => { try { return JSON.parse(fs.readFileSync(shelf(`env-${verb}.json`), 'utf8')); } catch { return null; } };

const LOGS = [];
const quiet = { warn: (s) => LOGS.push(String(s)), log: (s) => LOGS.push(String(s)) };
function diskWriter() { return { dirty: (file, o) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, o.produce()); }, durable: () => Promise.resolve(true) }; }
function fakeWss() { return { clients: new Set() }; }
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
const CHILDREN = [];
function rig({ mod = CE, store, todos = fakeTodos(), ask = FOUND, on = true, boundMs, timers } = {}) {
  const starts = [], runs = [], shows = [], kids = [], ends = [];
  const counted = { get: (i) => store.get(i), noteReading: (i, r) => store.noteReading(i, r), showLive: (i, p) => { shows.push(i); return store.showLive(i, p); }, readable: () => (typeof store.readable === 'function' ? store.readable() : true), keptIds: () => (typeof store.keptIds === 'function' ? store.keptIds() : []), onLifted: (fn) => (typeof store.onLifted === 'function' ? store.onLifted(fn) : undefined) };
  const E = mod.create({ store: counted, userTodos: todos, ...(timers ? { timers } : {}), serverSetting: (k) => (k === 'connections.cliLogins' ? on : undefined), env: ENV, log: quiet, graceMs: 300, ...(boundMs ? { boundMs } : {}),
    ask: typeof ask === 'function' ? ask : async () => ask,
    starter: () => ({ run: (file, argv, o) => { runs.push({ file, argv, o }); return new Promise((res) => cp.execFile(file, argv, { env: o.env, timeout: o.timeoutMs, maxBuffer: o.maxBuffer }, (e, so, se) => { ends.push(argv[0]); res({ started: true, code: e ? (Number.isInteger(e.code) ? e.code : null) : 0, signal: (e && e.signal) || null, stdout: String(so || ''), stderr: String(se || ''), timedOut: !!(e && e.killed) }); })); } }),
    childProcess: { spawn: (...a) => { const c = cp.spawn(...a); starts.push(a); CHILDREN.push(c); kids.push(c); return c; } } });
  return { E, todos, starts, runs, shows, kids, ends };
}
const endKids = async (R0) => { for (const c of R0.kids) { try { if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); } catch { } } await until(() => R0.kids.every((c) => c.exitCode !== null || c.signalCode !== null), 3000); };
const DATA = dirOf('data');
const store = CS.create({ dataDir: DATA, wss: fakeWss(), writer: diskWriter(), log: quiet });
const id = (await store.declare(JSON.parse(J(DECL)))).row.id;
const ENGINE0 = read('src/server/connection-engine.js');
const mutant = (from, to, tag) => M.load('src/server/connection-engine.js', edit(ENGINE0, from, to, 'src/server/connection-engine.js'), tag);
const card = (todos) => [...todos.items].reverse().find((i) => i.action && i.action.type === CE.CARD_TYPE && i.action.connection === id) || null;   // the newest: a closed card is never reopened here

// ── ① THE CLI LOCATION LAW · ② NEVER THE LOOP's · ③ THE ENV ──
console.log('① the login shell finds the command · ② a status read rides the starter · ③ the env, by name');
{ const R = rig({ store });
  const r = await R.E.read(id), e = envSeen('standin-state');
  ok(!!(r.ok && r.reading.signedIn === false && R.runs.length === 1 && R.starts.length === 0 && R.runs[0].o.wholeEnv === true && R.runs[0].file === STANDIN), '② a status read is ONE captured run through the hub\'s starter (a whole env), never a direct start; the declared signed-out exit reads signed out', { r, runs: R.runs.length, starts: R.starts.length });
  ok(!!(e && e.PATH === SHELL_PATH), '① the run\'s PATH is the login shell\'s answer', e && e.PATH);
  ok(!!(e && e.HOME === ENV.HOME && e.XDG_CONFIG_HOME === ENV.XDG_CONFIG_HOME && e.STANDIN_SHELF === SHELF && e.secret === null && e.hub.length === 0), '③ the child keeps HOME, the XDG names and the declared plain name BY NAME — no secret-shaped name, no VIBESPACE_ name of the hub', e);
  const c = card(R.todos);
  ok(!!(c && c.action.phase === 'needed' && c.status === 'open' && c.origin === 'login' && /signed out/.test(c.text)), '④ a reading that says signed out files the connection\'s ONE card', c && { phase: c.action.phase, text: c.text });
  const N = rig({ store, ask: { kind: 'none' } }); rm('env-standin-state.json');
  const rN = await N.E.read(id), sN = await N.E.signIn(id);
  ok(!!(!rN.ok && rN.code === 'tool_not_found' && !sN.ok && sN.code === 'tool_not_found' && N.runs.length === 0 && N.starts.length === 0 && !fs.existsSync(shelf('env-standin-state.json')) && /was not found by your login shell/.test((card(N.todos) || {}).text || '')), '① nothing found by the login shell: tool_not_found with the card, and NOTHING started (no run, no child)', { rN, sN, runs: N.runs.length, starts: N.starts.length });
  // r7388 F2: the tool not found is the sign-in dialog's STATE — kept in the live part (memory only), its reason by code, the command;
  // an edit drops it (the command may have been corrected)
  const nl = N.E.live(id);
  ok(!!(nl && nl.phase === 'not-found' && nl.whyCode === 'tool_not_found' && nl.whyParams && nl.whyParams.command === store.get(id).command && !nl.link && !nl.code && N.starts.length === 0),
    'r7388 F2: the tool not found is the dialog\'s state — phase «not-found», its reason by code and the command, in memory; nothing started', nl);
  N.E.afterEdit(id, store.get(id));
  ok(N.E.live(id) === null, 'r7388 F2: an edit drops the «not found» state (the person may have corrected the command)', N.E.live(id));
  const bare = rig({ store, mod: mutant("      if (a && a.kind === 'none') return { refusal: 'tool_not_found',", "      if (a && a.kind === 'none') return { path: row.command, shellPath: null }; if (false) return { refusal: 'tool_not_found',", 'bare-word'), ask: { kind: 'none' } });
  await bare.E.signIn(id);
  ok(bare.starts.length === 1 && bare.starts[0][0] === 'vs-standin-gate', '① RED: a copy that starts the bare command word when the shell found nothing starts it (the leg above can fail)', bare.starts.map((s) => s[0]));
  await until(() => !bare.E.live(id) || bare.E.live(id).phase === 'ended', 3000);
  const direct = rig({ store, mod: mutant('    return Promise.resolve().then(() => starter().run(file, argv, opts));', '    return Promise.resolve().then(() => childProcess.spawn(file, argv, { env: opts.env, stdio: \'ignore\' }) && starter().run(file, argv, opts));', 'direct-read') });
  await direct.E.read(id);
  ok(direct.starts.length === 1, '② RED: a copy whose status read also starts its program directly is counted (the leg above can fail)', direct.starts.length);
  const unkept = rig({ store, mod: mutant('serviceEnv(env, { egress: true, keep: keepOf(row), add: addOf(row, shellPath) })', 'serviceEnv(env, { egress: true, keep: [], add: shellPath ? { PATH: shellPath } : {} })', 'unkept') });
  await unkept.E.read(id); const eU = envSeen('standin-state');
  ok(!!(eU && eU.STANDIN_SHELF === null && eU.XDG_CONFIG_HOME === null), '③ RED: a copy that keeps no name loses the declared plain name and the XDG names', eU); }

// ── ④ THE APPROVAL CARD · ⑤ APPROVED IS THE EXIT · ⑥ ONE CHILD, THE STOP, THE BOUND ──
console.log('④ the approval card · ⑤ approved is the child\'s own exit 0 · ⑥ one child a connection');
const R = rig({ store });
{ rm('approve', 'approved', 'pulled', 'other-host', 'enter-fails', 'got-term');
  const s1 = await R.E.signIn(id);
  const waited = await until(() => { const l = R.E.live(id); return l && l.phase === 'waiting' && l.link && l.code; });
  const l = R.E.live(id), c = card(R.todos);
  ok(!!(s1.ok && s1.verb === 'signIn' && waited && l.link === `https://${HOST}/standin-confirm` && l.code === CODE && l.refusal === null), '④ the declared line, read while the child waits: the link (its address passed the verdict) and the code — the verb the sign-in, the reading having said signed out', { s1, l });
  ok(!!(l.lines.includes('<b>stand-in</b> warming up') && c && c.action.phase === 'waiting' && !/[<>]/.test(c.text)), '④ the tool\'s lines are kept AS IT SAID THEM (shown as text by the dialog); the card says «waiting for your approval» in the hub\'s words', { lines: l.lines, text: c && c.text });
  const again = await R.E.signIn(id);
  ok(!!(again.ok && again.joined === true && R.starts.length === 1 && (card(R.todos) || {}).action.phase === 'joined'), '⑥ one child a connection: a second press while it waits JOINS it (U5, r11266 (b): said on the card), nothing more started', { again, starts: R.starts.length });
  touch('approve');
  const done = await until(() => R.E.live(id) && R.E.live(id).phase === 'signed-in');
  const c2 = card(R.todos), row = store.get(id);
  ok(!!(done && fs.existsSync(shelf('pulled')) && c2 && c2.status === 'done' && c2.resolvedBy === 'signed-in' && row.lastReading && row.lastReading.signedIn === true && R.runs.some((x) => x.argv[0] === 'standin-pull')), '④ the approval: the child\'s exit 0 → one reading that says signed in → the after-sign-in command → «Signed in», the card closed', { phase: R.E.live(id) && R.E.live(id).phase, card: c2 && [c2.status, c2.resolvedBy] }); }
{ rm('approve', 'approved', 'got-term'); touch('other-host');
  const s2 = await R.E.signIn(id);
  await until(() => { const l = R.E.live(id); return l && l.phase === 'waiting' && l.code; });
  const l = R.E.live(id);
  ok(!!(s2.ok && s2.verb === 'renew' && l.link === null && l.code === CODE && l.refusal === 'another_host' && l.lines.some((x) => x.includes('elsewhere.example.test'))), '④ an address on another host: NO link (refused by name), the code as text, the line shown as the tool said it — the verb the renewal (the reading said signed in)', { s2, l });
  const st = R.E.stop(id);
  const stopped = await until(() => R.E.live(id) && R.E.live(id).phase === 'ended');
  ok(!!(st.ok && stopped && fs.existsSync(shelf('got-term')) && /stopped by you/.test(R.E.live(id).why) && !fs.existsSync(shelf('approved'))), '⑥ «Stop this sign-in»: the held child gets SIGTERM by its handle and the card says it was stopped by you', R.E.live(id));
  const RL = rig({ store, mod: mutant('if (a.link) { l.link = a.link; l.code = a.code;', 'if (a.address) { l.link = a.address; l.code = a.code;', 'link-unjudged') });
  rm('got-term'); await RL.E.signIn(id);
  await until(() => { const x = RL.E.live(id); return x && x.phase === 'waiting' && x.code; });
  ok(String((RL.E.live(id) || {}).link).includes('elsewhere.example.test'), '④ RED: a copy that takes the address before its verdict shows a link on another host (the leg above can fail)', RL.E.live(id));
  RL.E.stop(id); await until(() => RL.E.live(id).phase === 'ended'); rm('other-host', 'got-term'); }
{ rm('approve', 'approved'); touch('enter-fails');
  await R.E.signIn(id);
  await until(() => R.E.live(id) && R.E.live(id).phase === 'waiting');
  touch('approve');
  await until(() => R.E.live(id) && R.E.live(id).phase === 'ended');
  const l = R.E.live(id);
  ok(!!(l.phase === 'ended' && l.exitCode === 1 && /exit 1/.test(l.why) && fs.existsSync(shelf('approved')) && card(R.todos).action.phase === 'ended'), '⑤ APPROVED IS THE CHILD\'s OWN EXIT 0: a sign-in that exits 1 is «ended (exit 1)» though the status now reads signed in — never «Signed in»', l);
  rm('approve', 'approved');
  const RA = rig({ store, mod: mutant('    if (l.exitCode === 0 && !l.stopped && !l.bounded) {', '    if (!l.stopped && !l.bounded) {', 'any-end-approves') });
  await RA.E.signIn(id); await until(() => RA.E.live(id) && RA.E.live(id).phase === 'waiting'); touch('approve');
  await until(() => RA.E.live(id) && ['signed-in', 'ended'].includes(RA.E.live(id).phase));
  ok((RA.E.live(id) || {}).phase === 'signed-in', '⑤ RED: a copy where any end with a signed-in reading approves says «Signed in» after an exit 1 (the leg above can fail)', RA.E.live(id));
  rm('enter-fails', 'approve', 'approved', 'pulled'); }
{ // r6944 MUST 3: the bound's leg waits for a FACT — the stand-in's first line, printed after its SIGTERM handler is set — and only
  // then fires the bound VibeSpace armed (injected timers: the one-hour callback itself, no 400 ms race with node's start)
  const T = { armed: [], set: (f, ms) => { const h = { f, ms, cleared: false }; T.armed.push(h); return h; }, clear: (h) => { if (h) h.cleared = true; } };
  const RB = rig({ store, timers: T });
  rm('got-term'); await RB.E.signIn(id);
  const lined = await until(() => RB.E.live(id) && RB.E.live(id).lines.length >= 1);
  const bound = T.armed.find((h) => h.ms === CE.SIGN_IN_BOUND_MS && !h.cleared);
  if (bound) bound.f();
  const ended = await until(() => RB.E.live(id) && RB.E.live(id).phase === 'ended', 5000);
  ok(!!(lined && bound && ended && RB.E.live(id).whyCode === 'bound' && /one-hour bound/.test(RB.E.live(id).why) && fs.existsSync(shelf('got-term'))), '⑥ VibeSpace\'s own ONE-HOUR bound (armed at the start, fired here after the stand-in\'s first line) ends the child by its handle and says so as the hub\'s', { lined, bound: !!bound, live: RB.E.live(id) });
  rm('got-term');
  const RT = rig({ store, mod: mutant("    if (was && (was.child || was.phase === 'starting' || ALIVE.includes(was.phase))) { was.joined", "    if (false) { was.joined", 'two-children') });
  await RT.E.signIn(id); await until(() => RT.E.live(id) && RT.E.live(id).phase === 'waiting'); await RT.E.signIn(id);
  ok(RT.starts.length === 2, '⑥ RED: a copy without the held check starts a second child (the leg above can fail)', RT.starts.length);
  await endKids(RT); rm('got-term'); }

// ── ⑦ THE DOORS ──
console.log('⑦ the doors: the person\'s own page only; the switch off starts nothing');
function harness(routesModule, { on = true, engine }) {
  const handlers = {};
  const app = { get: (p, h) => { handlers['GET ' + p] = h; }, post: (p, h) => { handlers['POST ' + p] = h; }, put: (p, h) => { handlers['PUT ' + p] = h; }, delete: (p, h) => { handlers['DELETE ' + p] = h; } };
  routesModule.registerConnectionRoutes(app, { store, engine, serverSetting: (k) => (k === 'connections.cliLogins' ? on : undefined) });
  const call = async (key, headers) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await handlers[key]({ headers, body: {}, params: { id } }, res); return res; };
  return { call, handlers };
}
{ const PAGE = { 'sec-fetch-site': 'same-origin', host: 'hub.example.test' };
  const BEARER = { ...PAGE, authorization: 'Bearer ' + ['vsst', 'standin0'].join('_') };
  const D = rig({ store });
  const H = harness(CR, { engine: D.E });
  const KEYS = ['POST /api/connections/:id/check', 'POST /api/connections/:id/sign-in', 'POST /api/connections/:id/sign-in/stop'];
  const rb = []; for (const k of KEYS) rb.push(await H.call(k, BEARER));
  ok(rb.every((r) => r.statusCode === 403 && r.body.code === 'owner_only') && D.runs.length === 0 && D.starts.length === 0, '⑦ a bearer at each sign-in route is refused BY NAME (owner_only) and nothing runs', rb.map((r) => [r.statusCode, r.body && r.body.code]));
  const Hoff = harness(CR, { on: false, engine: D.E });
  const ro = []; for (const k of KEYS) ro.push(await Hoff.call(k, PAGE));
  const off = await rig({ store, on: false }).E.signIn(id);
  // r6944: «Stop this sign-in» passes while off (it only ends what the hub holds) — with nothing running it says so by name
  ok(ro[0].statusCode === 409 && ro[0].body.code === 'connections_off' && ro[1].statusCode === 409 && ro[1].body.code === 'connections_off' && ro[2].statusCode === 409 && ro[2].body.code === 'no_sign_in' && !off.ok && off.code === 'connections_off', '⑦ the switch off (its default): a check and a sign-in are connections_off and the engine itself starts nothing; Stop passes and, with nothing running, says no_sign_in', ro.map((r) => r.body && r.body.code));
  const mut = M.load('src/routes/connections.js', edit(read('src/routes/connections.js'), '    const why = WO.ownerPageWhy(req);\n', '    const why = null;\n', 'src/routes/connections.js'), 'ownerless');
  const rm0 = await harness(mut, { engine: D.E }).call('POST /api/connections/:id/check', BEARER);
  ok(rm0.statusCode !== 403, '⑦ RED: with the verdict line out of a copy of the routes, the bearer reaches the engine (the leg above can fail)', rm0.statusCode); }

// ── ⑨ U2's ROUND (主开发 r6944): an edit and a remove end what runs · approved needs the reading · a wait sees what landed ──
console.log('⑨ r6944: an edit / a remove ends what runs · approved is never the exit alone · a wait sees what landed meanwhile · the smalls');
{ const PAGE9 = { 'sec-fetch-site': 'same-origin', host: 'hub.example.test' };
  const route = (engine, { on = true, routes = CR, st = store } = {}) => {
    const handlers = {};
    const app = { get: (q, h) => { handlers['GET ' + q] = h; }, post: (q, h) => { handlers['POST ' + q] = h; }, put: (q, h) => { handlers['PUT ' + q] = h; }, delete: (q, h) => { handlers['DELETE ' + q] = h; } };
    routes.registerConnectionRoutes(app, { store: st, engine, serverSetting: (k) => (k === 'connections.cliLogins' ? on : undefined) });
    return async (key, cid, body = {}) => { const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; await handlers[key]({ headers: PAGE9, body, params: { id: cid } }, res); return res; };
  };
  const declare = async (label, o = {}, st = store) => (await st.declare({ ...JSON.parse(J(DECL)), label, ...o })).row.id;
  const clean = () => rm('approve', 'approved', 'got-term', 'pulled', 'pulled2', 'approve-unmarked', 'state-fails', 'state-hold', 'state-release', 'pull-fails', 'pull-hold', 'pull-release', 'enter-fails', 'other-host', 'burst');
  const waits = (R0, cid) => until(() => R0.E.live(cid) && R0.E.live(cid).phase === 'waiting');
  const over = (R0, cid) => until(() => R0.E.live(cid) && ['ended', 'signed-in'].includes(R0.E.live(cid).phase));
  const exists = (n) => fs.existsSync(shelf(n));
  const statusRuns = (R0) => R0.runs.filter((x) => x.argv[0] === 'standin-state').length;

  // MUST 1 — AN EDIT ENDS WHAT RUNS (a label alone does not)
  clean();
  const idE = await declare('Stand-in edit');
  const RE = rig({ store }), callE = route(RE.E);
  await RE.E.signIn(idE); await waits(RE, idE); await until(() => RE.E.live(idE).lines.length >= 1);   // a FACT: its SIGTERM handler stands (it prints after setting it)
  const lab = await callE('PUT /api/connections/:id', idE, { label: 'Stand-in edit, renamed' });
  const labKept = RE.E.live(idE).phase === 'waiting' && RE.E.live(idE).whyCode === null;
  const ed = await callE('PUT /api/connections/:id', idE, { verbs: { ...DECL.verbs, renew: ['standin-refresh', '--standin-other'] } });
  const saidAtOnce = RE.E.live(idE).whyCode === 'edited';
  const endedE = await until(() => RE.E.live(idE) && RE.E.live(idE).phase === 'ended');
  ok(!!(lab.statusCode === 200 && labKept && ed.statusCode === 200 && saidAtOnce && endedE && exists('got-term') && RE.E.live(idE).whyCode === 'edited'), 'r6944 MUST 1: an edit of a verb ends the running sign-in by its handle, said «the connection was changed»; an edit of the label alone does not', { lab: lab.statusCode, labKept, ed: ed.statusCode, live: RE.E.live(idE) });
  { clean(); const idE2 = await declare('Stand-in edit red');
    const REm = rig({ store, mod: mutant("    if (!CM.readingKept(was, now0)) { l.stopped = true; setWhy(l, 'edited'); endEntry(l); }", '    if (false) { }', 'edit-ends-nothing') });
    await REm.E.signIn(idE2); await waits(REm, idE2);
    await route(REm.E)('PUT /api/connections/:id', idE2, { verbs: { ...DECL.verbs, renew: ['standin-refresh', '--standin-other'] } });
    ok(REm.E.live(idE2).whyCode === null && REm.kids.every((c) => !c.killed), 'MUST 1 RED: a copy whose edit ends nothing leaves the child running (the leg above can fail)', REm.E.live(idE2));
    await endKids(REm); }

  // MUST 1 — A REMOVE ENDS WHAT RUNS, then the grants, then the row; a remove the store refuses leaves no stale part in the mirror
  clean();
  const idR = await declare('Stand-in remove');
  const RR = rig({ store }), callR = route(RR.E);
  await RR.E.signIn(idR); await until(() => RR.E.live(idR) && RR.E.live(idR).phase === 'waiting' && RR.E.live(idR).code);
  const del = await callR('DELETE /api/connections/:id', idR);
  const killedAtOnce = RR.kids.length === 1 && RR.kids[0].killed === true;
  const termedR = await until(() => exists('got-term'));
  ok(!!(del.statusCode === 200 && killedAtOnce && termedR && RR.E.live(idR) === null && !store.get(idR)), 'r6944 MUST 1: a remove ends the running sign-in by its handle, drops the engine\'s entry, then the row goes', { del: del.statusCode, killedAtOnce, live: RR.E.live(idR) });
  { clean(); const idR2 = await declare('Stand-in remove red');
    const RRm = rig({ store, mod: mutant('    if (l.child) endEntry(l);\n    live.delete(String(id)); show(String(id));', '    live.delete(String(id)); show(String(id));', 'remove-ends-nothing') });
    await RRm.E.signIn(idR2); await waits(RRm, idR2);
    await route(RRm.E)('DELETE /api/connections/:id', idR2);
    ok(RRm.kids.length === 1 && RRm.kids[0].killed === false, 'MUST 1 RED: a copy whose remove ends nothing leaves the removed connection\'s child running (the leg above can fail)');
    await endKids(RRm); }
  // r7075 THE LAW: «nothing of a row is ended, closed, dropped or filed because the row is gone or changed until the store itself says so;
  // and a store that could not be read says nothing about any row»
  { clean(); const stF = CS.create({ dataDir: dirOf('data-refused'), wss: fakeWss(), grants: { remove: () => ({ ok: false, code: 'store_unreadable', error: 'held' }) }, writer: diskWriter(), log: quiet });
    const idF = await declare('Stand-in refused remove', {}, stF);
    const RF = rig({ store: stF });
    await RF.E.signIn(idF); await until(() => RF.E.live(idF) && RF.E.live(idF).code);
    const cardF = RF.todos.items.find((i) => i.action && i.action.connection === idF);
    const dF = await route(RF.E, { st: stF })('DELETE /api/connections/:id', idF);
    const part = stF.sync.data[idF] && stF.sync.data[idF].signIn;
    ok(!!(dF.statusCode === 503 && dF.body.code === 'grants_not_removed' && stF.get(idF) && cardF && cardF.status === 'open' && RF.kids.every((c) => !c.killed) && RF.E.live(idF).phase === 'waiting' && part && part.code === CODE), 'r7075 THE LAW (a): a remove the store REFUSES ends, closes and drops NOTHING — the row stands, its card stays open, its sign-in keeps waiting with its link and code', { status: dF.statusCode, card: cardF && cardF.status, live: RF.E.live(idF) && RF.E.live(idF).phase });
    clean(); const idF2 = await declare('Stand-in refused remove red', {}, stF);
    const RFm = rig({ store: stF, mod: mutant('    if (!storeReads() || store.get(id)) return false;', '    if (false) return false;', 'acts-before-the-store') });
    await RFm.E.signIn(idF2); await until(() => RFm.E.live(idF2) && RFm.E.live(idF2).code);
    await route(RFm.E, { st: stF })('DELETE /api/connections/:id', idF2);
    ok(RFm.kids.some((c) => c.killed) && !RFm.todos.items.some((i) => i.status === 'open' && i.action && i.action.connection === idF2), 'THE LAW RED: a copy that acts without the store\'s word ends the sign-in and closes the card of a row that stands (the leg above can fail)');
    await endKids(RFm); await endKids(RF); rm('got-term'); }
  { // (c) THE RESTART: an unread store says nothing — no card is closed as gone; a row the store keeps unread is no gone row
    const torn = dirOf('data-torn'); fs.writeFileSync(path.join(torn, 'connections.json'), '{ "connections": [ torn');
    const stT = CS.create({ dataDir: torn, wss: fakeWss(), writer: diskWriter(), log: quiet });
    const someId = 'cn-' + '1'.repeat(12), TT = fakeTodos();
    TT.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: someId, phase: 'needed' } });
    rig({ store: stT, todos: TT });
    ok(stT.readable() === false && TT.items[0].status === 'open', 'r7075 THE LAW (c): at a restart over a store that could NOT be read, no card is closed as «gone» — its row may stand on disk', { readable: stT.readable(), card: TT.items[0].status });
    const TTm = fakeTodos(); TTm.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: someId, phase: 'needed' } });
    rig({ store: stT, todos: TTm, mod: mutant("      if (!storeReads()) { skippedPass = true; return; }   // r7075: an unread store says nothing about any row — no card is closed as «gone»\n", '', 'unread-closes') });
    ok(TTm.items[0].status === 'done', 'THE LAW RED: a copy without the store\'s word closes every card at an unread start (the leg above can fail)');
    const keptDir = dirOf('data-kept'), keptId = 'cn-' + '2'.repeat(12);
    fs.writeFileSync(path.join(keptDir, 'connections.json'), JSON.stringify({ v: 1, connections: [{ id: keptId, label: 'a row from a later release', command: 'vs-standin-gate', verbs: { status: ['standin-state'], signIn: ['standin-enter'], laterKind: true } }] }));
    const stK = CS.create({ dataDir: keptDir, wss: fakeWss(), writer: diskWriter(), log: quiet });
    const TK = fakeTodos(); TK.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: keptId, phase: 'ended' } });
    rig({ store: stK, todos: TK });
    ok(stK.readable() === true && stK.keptIds().includes(keptId) && !stK.get(keptId) && TK.items[0].status === 'open', 'r7075 THE LAW (c): a row on disk the store keeps unread (here a later release\'s row) is no gone row — its card stays open', { kept: stK.keptIds(), card: TK.items[0].status });
    const TKm = fakeTodos(); TKm.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: keptId, phase: 'ended' } });
    rig({ store: stK, todos: TKm, mod: mutant("        if (it && keptUnread.has(it.action.connection)) continue;   // r7075: a row on disk the store keeps unread is no gone row\n", '', 'kept-closed') });
    ok(TKm.items[0].status === 'done', 'THE LAW RED: a copy that forgets the kept rows closes a standing row\'s card (the leg above can fail)');
    // r7123 — A REMOVE OF A ROW THE STORE KEEPS UNREAD CLOSES NOTHING (the restart's answer for that row, at the remove too)
    const TK2 = fakeTodos(); TK2.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: keptId, phase: 'ended' } });
    const RK2 = rig({ store: stK, todos: TK2 });
    const dK = await route(RK2.E, { st: stK })('DELETE /api/connections/:id', keptId);
    ok(dK.statusCode === 404 && TK2.items[0].status === 'open', 'r7123: a remove of an id the store keeps unread closes nothing — its card stays open (the same answer the restart gives it)', { status: dK.statusCode, card: TK2.items[0].status });
    const TK3 = fakeTodos(); TK3.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: keptId, phase: 'ended' } });
    const RK3 = rig({ store: stK, todos: TK3, mod: mutant("    if (typeof store.keptIds === 'function' && store.keptIds().includes(id)) return false;   // r7123: a row on disk the store keeps unread is no gone row — the restart's answer, here too\n", '', 'kept-removed') });
    await route(RK3.E, { st: stK })('DELETE /api/connections/:id', keptId);
    ok(TK3.items[0].status === 'done', 'r7123 RED: a copy without the kept-id line closes the card of a row the store keeps unread (the leg above can fail)'); }
  { // r7123 — «AN UNREAD STORE SAYS NOTHING — AND WHEN IT READS, IT IS ASKED»: the start's skipped pass runs at the store's lift
    const HOLD = require('../src/store-read-hold.js');
    const liftCase = async (tag, mod) => {
      const dir = dirOf('data-lift-' + tag), file = path.join(dir, 'connections.json');
      fs.writeFileSync(file, '{ "connections": [ torn');
      const before = new Set(HOLD.holds().map((h) => h.key));
      const st = CS.create({ dataDir: dir, wss: fakeWss(), writer: diskWriter(), log: quiet });
      const key = (HOLD.holds().find((h) => !before.has(h.key)) || {}).key;
      const T0 = fakeTodos(); T0.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: 'cn-' + '4'.repeat(12), phase: 'waiting' } });
      rig({ store: st, todos: T0, ...(mod ? { mod } : {}) });
      const openAtStart = T0.items[0].status === 'open' && st.readable() === false;
      fs.writeFileSync(file, JSON.stringify({ v: 1, connections: [] }));   // the file reads again — empty: the card's row is gone
      if (key) await HOLD.readAgainOf({ key });
      await until(() => st.readable() === true, 3000); await new Promise((r) => setImmediate(r));
      return { openAtStart, key: !!key, readable: st.readable(), card: T0.items[0].status, by: T0.items[0].resolvedBy };
    };
    const L1 = await liftCase('real');
    ok(L1.openAtStart && L1.key && L1.readable && L1.card === 'done' && L1.by === 'gone', 'r7123 THE LAW\'s OTHER HALF: a torn start closes nothing; when the hold LIFTS (here empty) the skipped pass runs once — the card of a row now gone is closed', L1);
    const L2 = await liftCase('red', mutant("  if (typeof store.onLifted === 'function') store.onLifted(() => {", "  if (false) store.onLifted(() => {", 'no-lift-hook'));
    ok(L2.readable && L2.card === 'open', 'r7123 RED: a copy without the lift\'s registration leaves the gone row\'s card open for the hub\'s whole life (the leg above can fail)', L2); }

  // THE HOLE — a remove that lands while the login shell answers: the press starts nothing, files no card; the bound and Stop hold the entry
  clean();
  const idW = await declare('Stand-in window');
  let release; const gate = new Promise((r) => { release = r; });
  const RW = rig({ store, ask: () => gate.then(() => FOUND) }), callW = route(RW.E);
  const pending = RW.E.signIn(idW);
  await until(() => RW.E.live(idW) && RW.E.live(idW).phase === 'starting');
  const delW = await callW('DELETE /api/connections/:id', idW);
  release(); const sW = await pending;
  ok(!!(delW.statusCode === 200 && !sW.ok && sW.code === 'connection_changed' && RW.starts.length === 0 && !RW.todos.items.some((i) => i.action && i.action.connection === idW)), 'r6944 THE HOLE: a remove that lands while the login shell answers — the press starts NOTHING and files no card for the gone row', { delW: delW.statusCode, sW, starts: RW.starts.length });
  { clean(); const idW2 = await declare('Stand-in window red');
    let rel2; const gate2 = new Promise((r) => { rel2 = r; });
    const RWm = rig({ store, ask: () => gate2.then(() => FOUND), mod: mutant('    if (!still(row.id, l)) {   // r6944: a remove or an edit landed', '    if (false) {   // r6944: a remove or an edit landed', 'no-recheck') });
    const p2 = RWm.E.signIn(idW2);
    await until(() => RWm.E.live(idW2) && RWm.E.live(idW2).phase === 'starting');
    await route(RWm.E)('DELETE /api/connections/:id', idW2);
    rel2(); await p2;
    ok(RWm.starts.length === 1 && RWm.E.stop(idW2).code === 'no_sign_in', 'THE HOLE RED: a copy without the re-check starts a child for the removed connection — and nothing can Stop it (the leg above can fail)', { starts: RWm.starts.length });
    await endKids(RWm); }

  // MUST 2 — APPROVED IS NEVER THE TOOL's WORD ALONE: exit 0 then a reading that says signed out, or fails
  clean(); touch('approve-unmarked');
  const R2 = rig({ store });
  await R2.E.signIn(id); await waits(R2, id); touch('approve'); await over(R2, id);
  const out1 = R2.E.live(id);
  clean(); touch('approve-unmarked'); touch('state-fails');
  await R2.E.signIn(id); await waits(R2, id); touch('approve'); await over(R2, id);
  const out2 = R2.E.live(id);
  ok(!!(out1.phase === 'ended' && out1.exitCode === 0 && out1.whyCode === 'reading_signed_out' && out2.phase === 'ended' && out2.exitCode === 0 && out2.whyCode === 'reading_unknown' && !exists('pulled')), 'r6944 MUST 2: an exit 0 followed by a reading that says signed out — or one that cannot tell — is never «Signed in»; each says the reading\'s own reason, and no after-sign-in command runs', { out1, out2 });
  { clean(); touch('approve-unmarked'); touch('state-fails');
    const R2m = rig({ store, mod: mutant('      if (r && r.ok && r.reading && r.reading.signedIn === true) {', '      if (true) {', 'exit-alone-approves') });
    await R2m.E.signIn(id); await waits(R2m, id); touch('approve'); await over(R2m, id);
    ok((R2m.E.live(id) || {}).phase === 'signed-in', 'MUST 2 RED: a copy that approves on the exit alone says «Signed in» though the reading cannot tell (the leg above can fail)', R2m.E.live(id)); }

  // MUST 2 — an after-sign-in command that fails STOPS the rest, and each result is said
  clean(); touch('pull-fails');
  const id2 = await declare('Stand-in two steps', { verbs: { ...DECL.verbs, afterSignIn: [['standin-pull'], ['standin-pull2']] } });
  const R3 = rig({ store });
  await R3.E.signIn(id2); await waits(R3, id2); touch('approve'); await over(R3, id2);
  const o3 = R3.E.live(id2);
  ok(!!(o3.phase === 'ended' && o3.whyCode === 'after_failed' && o3.whyParams.step === 1 && o3.whyParams.total === 2 && o3.after.length === 1 && o3.after[0].exitCode === 1 && exists('pulled') && !exists('pulled2')), 'r6944 MUST 2: an after-sign-in command that fails stops the rest — the second never runs — and its step and exit are said', o3);
  { clean(); touch('pull-fails');
    const R3m = rig({ store, mod: mutant('          if (a.exitCode !== 0) break;   // a failure stops the rest', '', 'no-stop') });
    await R3m.E.signIn(id2); await waits(R3m, id2); touch('approve'); await over(R3m, id2);
    ok(exists('pulled2'), 'MUST 2 RED: a copy without the stop runs the second command after the first failed (the leg above can fail)'); }

  // SMALL — the reading after the exit is a FRESH one: a Check now that began before the exit is never counted as it
  clean(); touch('state-hold');
  const R4 = rig({ store });
  await R4.E.signIn(id); await waits(R4, id);
  const b4 = statusRuns(R4); const early = R4.E.read(id);
  await until(() => statusRuns(R4) === b4 + 1);
  touch('approve'); await until(() => R4.E.live(id) && R4.E.live(id).phase === 'reading');
  touch('state-release'); await early; await over(R4, id);
  ok(statusRuns(R4) - b4 === 2, 'r6944: the reading after the exit is a FRESH one — a Check now that began before the exit is never counted as it (two status runs)', statusRuns(R4) - b4);
  { clean(); touch('state-hold');
    const R4m = rig({ store, mod: mutant('    if (reads.has(row.id) && !fresh) return reads.get(row.id);', '    if (reads.has(row.id)) return reads.get(row.id);', 'joins-early') });
    await R4m.E.signIn(id); await waits(R4m, id);
    const b4m = statusRuns(R4m); const e4 = R4m.E.read(id);
    await until(() => statusRuns(R4m) === b4m + 1);
    touch('approve'); await until(() => R4m.E.live(id) && R4m.E.live(id).phase === 'reading');
    touch('state-release'); await e4; await over(R4m, id);
    ok(statusRuns(R4m) - b4m === 1, 'RED: a copy whose end-of-sign-in reading joins the one in flight runs ONE status read (the leg above can fail)', statusRuns(R4m) - b4m); }

  // SMALL — «Stop this sign-in» passes while the switch is off (it only ends what the hub holds); the child starts in its HOME
  clean(); rm('env-standin-enter.json', 'env-standin-refresh.json');
  const R5 = rig({ store });
  await R5.E.signIn(id); await waits(R5, id); await until(() => R5.E.live(id).lines.length >= 1);   // its env file is written before its first line
  const seen = envSeen(R5.E.live(id).verb === 'renew' ? 'standin-refresh' : 'standin-enter');
  const st5 = await route(R5.E, { on: false })('POST /api/connections/:id/sign-in/stop', id);
  const termed5 = await until(() => exists('got-term'));
  ok(!!(st5.statusCode === 200 && st5.body.stopping === true && termed5), 'r6944: «Stop this sign-in» passes while the switch is off — it only ends what the hub holds', st5.body);
  ok(!!(seen && seen.cwd === ENV.HOME), 'the sign-in child runs in the HOME it is given, never in the hub\'s own folder', seen && seen.cwd);
  { clean(); const R5m = rig({ store }); await R5m.E.signIn(id); await waits(R5m, id);
    const offM = M.load('src/routes/connections.js', edit(read('src/routes/connections.js'), 'act((req) => engine.stop(req.params.id), { evenOff: true })', 'act((req) => engine.stop(req.params.id))', 'src/routes/connections.js'), 'stop-gated');
    const r5 = await route(R5m.E, { on: false, routes: offM })('POST /api/connections/:id/sign-in/stop', id);
    ok(r5.statusCode === 409 && r5.body.code === 'connections_off', 'RED: a copy whose Stop rides the switch refuses it while off (the leg above can fail)', r5.body);
    R5m.E.stop(id); await over(R5m, id); }

  // SMALL — ONE mirror broadcast a tick for a tool that prints fast
  clean(); touch('burst');
  const R7 = rig({ store });
  await R7.E.signIn(id); await until(() => R7.E.live(id) && R7.E.live(id).code);
  const n7 = R7.shows.filter((x) => x === id).length;
  ok(n7 <= 12 && R7.E.live(id).lines.length === 8, `r6944: ONE mirror broadcast a tick — 200 lines in one burst make ${n7} broadcasts, never one a line`, n7);
  R7.E.stop(id); await over(R7, id);
  { clean(); touch('burst');
    const R7m = rig({ store, mod: mutant('      showSoon();\n    };', '      show(row.id);\n    };', 'show-per-line') });
    await R7m.E.signIn(id); await until(() => R7m.E.live(id) && R7m.E.live(id).code);
    ok(R7m.shows.filter((x) => x === id).length >= 200, 'RED: a copy that shows on every line broadcasts 200 times or more (the leg above can fail)', R7m.shows.length);
    R7m.E.stop(id); await over(R7m, id); }

  // r7006 MUST 1 — A REMOVE CLOSES EVERY OPEN CARD OF THE ROW (by the tray's own road, before the row goes); the restart's closer
  // closes a gone row's card in EVERY phase
  clean();
  const idC = await declare('Stand-in card on remove');
  const RC = rig({ store }), callC = route(RC.E);
  await RC.E.read(idC);   // a declared signed-out exit: the «needed» card
  const cardC = RC.todos.items.find((i) => i.action && i.action.connection === idC);
  const delC = await callC('DELETE /api/connections/:id', idC);
  ok(!!(cardC && cardC.action.phase === 'needed' && delC.statusCode === 200 && cardC.status === 'done' && cardC.resolvedBy === 'gone' && !RC.todos.items.some((i) => i.status === 'open' && i.action && i.action.connection === idC)), 'r7006 MUST 1: a remove CLOSES the row\'s open card (here «signed out — sign in») by the tray\'s own road before the row goes — no card left open and false', cardC && { status: cardC.status, by: cardC.resolvedBy });
  { clean(); const idC2 = await declare('Stand-in card on remove red');
    const RCm = rig({ store, mod: mutant("    cardsClosed(id, RESOLVED_GONE);   // r7006: every open card of the row — the store has said it is gone\n", '', 'card-left-open') });
    await RCm.E.read(idC2); await route(RCm.E)('DELETE /api/connections/:id', idC2);
    ok(RCm.todos.items.some((i) => i.status === 'open' && i.action && i.action.connection === idC2), 'MUST 1 RED: a copy whose remove closes no card leaves «signed out — sign in» open for a gone row (the leg above can fail)'); }
  { const gone = 'cn-' + '0'.repeat(11) + '9', T9 = fakeTodos();
    T9.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: gone, phase: 'ended' } });
    T9.add('connections', { origin: 'login', kind: 'action', text: 'y', action: { type: CE.CARD_TYPE, connection: gone, phase: 'needed' } });
    rig({ store, todos: T9 });
    ok(T9.items.every((i) => i.status === 'done' && i.resolvedBy === 'gone'), 'r7006 MUST 1: at a restart, a gone row\'s card is closed in EVERY phase («ended», «needed»), not only a living one', T9.items.map((i) => [i.action.phase, i.status]));
    const T9m = fakeTodos(); T9m.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: gone, phase: 'ended' } });
    rig({ store, todos: T9m, mod: mutant("userTodos.idsWhere((i) => i.status === 'open' && i.action && i.action.type === CARD_TYPE)) {", "userTodos.idsWhere((i) => i.status === 'open' && i.action && i.action.type === CARD_TYPE && ALIVE.includes(i.action.phase))) {", 'living-only') });
    ok(T9m.items[0].status === 'open', 'MUST 1 RED: the old closer (living phases only) leaves a gone row\'s «ended» card open (the leg above can fail)'); }

  // r7006 MUST 2 — A REMOVE DURING THE READING AFTER THE EXIT: nothing more runs and no card is filed for the gone row
  clean(); touch('state-hold');
  const idQ = await declare('Stand-in remove in the reading');
  const RQ = rig({ store }), callQ = route(RQ.E);
  await RQ.E.signIn(idQ); await waits(RQ, idQ); touch('approve');
  await until(() => RQ.E.live(idQ) && RQ.E.live(idQ).phase === 'reading' && statusRuns(RQ) >= 1);
  await callQ('DELETE /api/connections/:id', idQ);
  touch('state-release'); await until(() => RQ.ends.includes('standin-state'));
  await new Promise((r) => setImmediate(r));
  ok(!exists('pulled') && !RQ.todos.items.some((i) => i.status === 'open' && i.action && i.action.connection === idQ) && RQ.E.live(idQ) === null, 'r7006 MUST 2: a remove that lands DURING the reading after the exit — no after-sign-in command runs and no card is filed for the gone row', { pulled: exists('pulled'), open: RQ.todos.items.filter((i) => i.status === 'open' && i.action && i.action.connection === idQ).map((i) => i.action.phase) });
  { clean(); touch('state-hold');
    const idQ2 = await declare('Stand-in remove in the reading red');
    const RQm = rig({ store, mod: mutant("      const r = await read(id, 'sign-in-end', { fresh: true });   // exit 0 AND THEN a reading that began after it\n      if (!still(id, l)) return resumedGone(id, l);\n", "      const r = await read(id, 'sign-in-end', { fresh: true });   // exit 0 AND THEN a reading that began after it\n", 'reading-unchecked') });
    await RQm.E.signIn(idQ2); await waits(RQm, idQ2); touch('approve');
    await until(() => RQm.E.live(idQ2) && RQm.E.live(idQ2).phase === 'reading' && statusRuns(RQm) >= 1);
    await route(RQm.E)('DELETE /api/connections/:id', idQ2);
    touch('state-release'); await until(() => RQm.todos.items.some((i) => i.status === 'open' && i.action && i.action.connection === idQ2), 3000);
    ok(RQm.todos.items.some((i) => i.status === 'open' && i.action && i.action.connection === idQ2), 'MUST 2 RED: a copy without the re-check after the reading files an «ended» card for the gone row (the leg above can fail)'); }

  // r7006 MUST 2 — A REMOVE DURING STEP ONE OF TWO AFTER-SIGN-IN COMMANDS: step two never runs, no card for the gone row
  clean(); touch('pull-hold');
  const idS = await declare('Stand-in remove in step one', { verbs: { ...DECL.verbs, afterSignIn: [['standin-pull'], ['standin-pull2']] } });
  const RS = rig({ store }), callS = route(RS.E);
  await RS.E.signIn(idS); await waits(RS, idS); touch('approve');
  await until(() => RS.runs.some((x) => x.argv[0] === 'standin-pull'));
  await callS('DELETE /api/connections/:id', idS);
  touch('pull-release'); await until(() => RS.ends.includes('standin-pull'));
  await new Promise((r) => setImmediate(r));
  ok(!exists('pulled2') && !RS.runs.some((x) => x.argv[0] === 'standin-pull2') && !RS.todos.items.some((i) => i.status === 'open' && i.action && i.action.connection === idS), 'r7006 MUST 2: a remove during step one of two after-sign-in commands — step two never runs and no card is filed for the gone row', { pulled2: exists('pulled2') });
  { clean(); touch('pull-hold');
    const idS2 = await declare('Stand-in remove in step one red', { verbs: { ...DECL.verbs, afterSignIn: [['standin-pull'], ['standin-pull2']] } });
    const SRC = anchored(anchored(ENGINE0, "          const at = await locate(row);\n          if (!still(id, l)) return resumedGone(id, l);\n", "          const at = await locate(row);\n", 'steps-unchecked (before the run)'), "          if (!still(id, l)) return resumedGone(id, l);\n          l.after.push(a); show(id);", "          l.after.push(a); show(id);", 'steps-unchecked (after the run)');
    const RSm = rig({ store, mod: M.load('src/server/connection-engine.js', SRC, 'steps-unchecked') });
    await RSm.E.signIn(idS2); await waits(RSm, idS2); touch('approve');
    await until(() => RSm.runs.some((x) => x.argv[0] === 'standin-pull'));
    await route(RSm.E)('DELETE /api/connections/:id', idS2);
    touch('pull-release'); await until(() => exists('pulled2'), 3000);
    ok(SRC !== ENGINE0 && exists('pulled2'), 'MUST 2 RED: a copy without the re-checks in the steps runs step two of a removed connection (the leg above can fail)'); }

  // r7006 SMALL — an edit the store REFUSES leaves the child running and says nothing changed
  clean();
  const idV = await declare('Stand-in refused edit');
  const RV = rig({ store }), callV = route(RV.E);
  await RV.E.signIn(idV); await waits(RV, idV);
  const bad = await callV('PUT /api/connections/:id', idV, { verbs: { ...DECL.verbs, renew: [] } });
  ok(bad.statusCode === 400 && bad.body.code === 'bad_declaration' && RV.E.live(idV).phase === 'waiting' && RV.E.live(idV).whyCode === null && RV.kids.every((c) => !c.killed), 'r7006: an edit the store REFUSES never ends the child nor says «the connection was changed» — the sign-in is judged on the row as the store left it', { status: bad.statusCode, live: RV.E.live(idV) });
  { const RVm = rig({ store, mod: mutant("    if (!CM.readingKept(was, now0)) { l.stopped = true; setWhy(l, 'edited'); endEntry(l); }", "    if (true) { l.stopped = true; setWhy(l, 'edited'); endEntry(l); }", 'edit-unjudged') });
    clean(); const idV2 = await declare('Stand-in refused edit red');
    await RVm.E.signIn(idV2); await waits(RVm, idV2);
    await route(RVm.E)('PUT /api/connections/:id', idV2, { verbs: { ...DECL.verbs, renew: [] } });
    ok(RVm.E.live(idV2).whyCode === 'edited', 'RED: a copy that ends the child on any edit says «changed» after a refused one (the leg above can fail)', RVm.E.live(idV2));
    await endKids(RVm); }
  RV.E.stop(idV); await over(RV, idV);

  // SMALLS in the dialog (its source): «Renew…» by the engine's rule, each after-result drawn, the reason by its code, text only
  const DLG = read('src/lib/connection-sign-in.js');
  const dialogOk = (t) => /const renews = !!\(row\.verbs && row\.verbs\.renew\) && !\(row\.lastReading && row\.lastReading\.signedIn === false\);/.test(t) && /afterList\.textContent = s && Array\.isArray\(s\.after\) \? s\.after\.map\(afterWords\)/.test(t) && /case 'reading_signed_out':/.test(t) && /case 'after_failed':/.test(t) && /: t\('after the sign-in, command \{step\}: \{reason\}', \{ step: a\.step, reason: stepReason\(a\) \}\)/.test(t) && !/innerHTML|insertAdjacentHTML|outerHTML/.test(t);
  ok(dialogOk(DLG) && !dialogOk(edit(DLG, '    said.textContent = s && Array.isArray(s.lines)', '    said.innerHTML = s && Array.isArray(s.lines)', 'src/lib/connection-sign-in.js'))
    && !dialogOk(edit(DLG, 'const renews = !!(row.verbs && row.verbs.renew) && ', 'const renews = ', 'src/lib/connection-sign-in.js')) && !dialogOk(edit(DLG, '    afterList.textContent = s && Array.isArray(s.after) ? s.after.map(afterWords).join', '    afterList.textContent = \'\' && [].join', 'src/lib/connection-sign-in.js')), 'r6944 smalls: the dialog says «Renew…» only where a renew verb is declared (the engine\'s rule), draws each after-sign-in result, words the ended reason by its code in the page\'s language, and writes the tool\'s words as text only (RED: an innerHTML planted is found)');
  // r7170: ONE act, ONE word — the card's «renew» and the dialog's button agree in English, Chinese and Japanese (the button has its own
  // key: the vault window's «Renew…» keeps its own word); a refused press is said by its CODE from the page's own table, in its language
  { const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
    const valOf = (txt, key) => { const h = `\n  "${key}": "`, i = txt.indexOf(h); if (i < 0) return null; const s = i + h.length; return txt.slice(s, txt.indexOf('"', s)); };
    const CARD = '{label}: the sign-in ended — renew again', BTN = 'Renew the sign-in…';
    const words = { zh: [valOf(ZH, CARD), valOf(ZH, BTN)], ja: [valOf(JA, CARD), valOf(JA, BTN)] };
    ok(DLG.includes("t('Renew the sign-in…')") && !DLG.includes("t('Renew…')") && /renew/.test(CARD) && /^Renew/.test(BTN) && words.zh.every((v) => /续期/.test(v || '')) && words.ja.every((v) => /更新/.test(v || '')),
      'r7170: ONE act, ONE word — the card\'s «renew» and the dialog\'s button agree in English, Chinese (续期) and Japanese (更新); the button has its own key', words);
    const CODES = ['connections_off', 'no_such_connection', 'connection_changed', 'sign_in_running', 'no_sign_in', 'tool_not_found', 'shell_unanswered', 'not_started', 'not_written'];
    const rows = [...DLG.matchAll(/^  (\w+): \(\) => t\('([^']+)'\),$/gm)].map((m) => [m[1], m[2]]);
    const worded = CODES.every((c) => rows.some(([k, s]) => k === c && !!valOf(ZH, s) && !!valOf(JA, s)));
    const toastOk = (t) => t.includes("if (!r || !r.ok) showToast(refusalWords(r), { type: 'error', ...(r && r.code === 'connections_off' ? { action: stepAside(settingsDoor(app, 'connections.cliLogins')) } : {}) });") && !t.includes('showToast((r && r.error)');
    ok(worded && toastOk(DLG) && !toastOk(edit(DLG, "if (!r || !r.ok) showToast(refusalWords(r), { type: 'error',", "if (!r || !r.ok) showToast((r && r.error) || t('VibeSpace could not do that now.'), { type: 'error',", 'src/lib/connection-sign-in.js')),
      'r7170: a refused press is said by its CODE in the page\'s language — every code the three presses are answered with has its sentence in zh and ja, never the hub\'s raw words; the switch off carries its «Open in Settings…» door (RED: a copy that shows `error` raw)', rows); }
  // r7388: the walk's finds in the dialog (its source; the drawn boxes are test-connection-sign-in-chrome's)
  { const pinsOk = (t) => t.includes("if (!running && s && s.phase === 'not-found') acts.appendChild(btn(t('Check now'), () => press('check')));\n    else if (!running) {")
      && /if \(s\.phase === 'not-found'\) return s\.whyCode === 'shell_unanswered' \? t\('Your login shell did not answer\.'\) : t\('«\{command\}» was not found by your login shell\.'/.test(t)
      && t.includes("saidHead.style.display = 'none'; vendor.style.display = 'none'; afterList.textContent = ''; acts.replaceChildren(); return; }")
      && t.includes("const stepAside = (d) => (d ? { ...d, run: () => { try { shell.close(); } catch { } d.run(); } } : null);");
    ok(pinsOk(DLG) && !pinsOk(edit(DLG, "if (!running && s && s.phase === 'not-found') acts.appendChild(btn(t('Check now'), () => press('check')));\n    else if (!running) {", 'if (!running) {', 'src/lib/connection-sign-in.js'))
      && !pinsOk(edit(DLG, "saidHead.style.display = 'none'; vendor.style.display = 'none'; afterList.textContent = '';", "saidHead.style.display = 'none';", 'src/lib/connection-sign-in.js')),
      'r7388 F2 / F3 / F5: the tool not found says its state and offers only «Check now»; a removed row hides the vendor\'s line and the after list; the toast\'s door steps the sheet aside (RED: a copy that offers «Renew» to a tool never found; one that leaves the vendor\'s line)');
    const FA = require(path.join(REPO, 'src/foryou-actions.js'));
    const ends = (FA.ROW_OF['connection-sign-in'] || {}).endWords || {};
    const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
    const has = (txt, k) => txt.includes(`\n  "${k}": `);
    ok(JSON.stringify(Object.keys(ends).sort()) === JSON.stringify(['gone', 'signed-in']) && Object.values(ends).every((w) => has(ZH, w) && has(JA, w)) && ENGINE0.includes("const RESOLVED_SIGNED_IN = 'signed-in';") && ENGINE0.includes("const RESOLVED_GONE = 'gone';"),
      'r7388 F4: the card\'s two ends (signed in; the connection removed) carry their own words in zh and ja — the tray never says a raw «gone»', ends); }
  clean(); }

// ── ⑧ THE LAWS ──
console.log('⑧ the laws: memory only · no fetch · only the held handle is signalled; a restart says «not seen»');
{ const files = []; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else files.push(p); } }; walk(DATA);
  const inFiles = files.filter((f) => { const t = fs.readFileSync(f, 'utf8'); return t.includes(CODE) || t.includes('standin-confirm'); });
  const inLogs = LOGS.filter((x) => x.includes(CODE) || x.includes('standin-confirm')), inItems = R.todos.items.filter((i) => J(i).includes(CODE) || J(i).includes('standin-confirm'));
  ok(files.length > 0 && inFiles.length === 0 && inLogs.length === 0 && inItems.length === 0, `r6825 (i): the planted code is in no file of the data folder (${files.length} read), no journal line and no For-you item — nor the approval address`, { inFiles, inLogs, inItems: inItems.map((i) => i.id) });
  const leaky = rig({ store, mod: mutant('const filing = { action: { type: CARD_TYPE, connection: row.id, phase },', 'const filing = { action: { type: CARD_TYPE, connection: row.id, phase, code: (live.get(row.id) || {}).code || null },', 'code-in-card') });
  rm('approve', 'approved'); await leaky.E.signIn(id); await until(() => leaky.E.live(id) && leaky.E.live(id).code);
  leaky.E.stop(id); await until(() => leaky.E.live(id).phase === 'ended'); rm('got-term');   // its end re-words the card: the copy's action then carries the code
  ok(leaky.todos.items.some((i) => J(i).includes(CODE)), '(i) RED: a copy that puts the code into the card\'s action is found by the search (the leg above can fail)');
  const NET = /\bfetch\(|\bhttps?\.(?:get|request)\(|\bnet\.connect\(|require\('(?:https?|net|undici)'\)/g;
  ok((ENGINE0.match(NET) || []).length === 0 && (edit(ENGINE0, '  function endEntry(l) {', '  function endEntry(l) { fetch(\'https://\' + l);', 'src/server/connection-engine.js').match(NET) || []).length === 1, 'r6825 (ii): the engine fetches nothing from any address (RED: a planted fetch is counted)');
  const kills = (src) => ({ proc: (src.match(/\bprocess\.kill\(/g) || []).length, held: (src.match(/\bc\.kill\('SIG(?:TERM|KILL)'\)/g) || []).length });
  ok(J(kills(ENGINE0)) === J({ proc: 0, held: 2 }) && kills(edit(ENGINE0, '  function endEntry(l) {', '  function endEntry(l) { ' + ['process', 'kill(-1);'].join('.'), 'src/server/connection-engine.js')).proc === 1, 'r6825 (iii): the only signals are SIGTERM and SIGKILL to the HELD handle — no process.kill, no pid, no pattern (RED: a planted process.kill is counted)');
  const T = fakeTodos(); T.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: id, phase: 'waiting' } });
  rig({ store, todos: T });
  const it = T.items[0];
  ok(!!(it.status === 'open' && it.action.phase === 'notSeen' && /its end was not seen/.test(it.text)), 'r6825 (iii): after a restart, a card whose child was alive says its end was NOT SEEN (the orphan is never signalled: the new engine holds no handle of it)', { phase: it.action.phase, text: it.text }); }

// ── ⑩ THE REAL-RUN SUITE's FAST TWIN (主开发 r7403 (2)) — test-connection-sign-in-chrome's premises, read here from the same module ──
console.log('⑩ the real-run suite\'s fast twin: its declaration, its tool\'s two lines, the dialog\'s elements and words');
{ const FX = await import(new URL('./fixtures/connection-standin.mjs', import.meta.url).href);
  const CMx = require(path.join(REPO, 'src/connection-model.js'));
  const v = CMx.validateDeclaration(FX.decl('Standin tool', 'vs-standin-cli')), m = CMx.validateDeclaration(FX.decl('Missing tool', 'vs-standin-missing'));
  const a = v.ok ? CMx.approvalOf(FX.FORM_LINE, v.row) : null, b = v.ok ? CMx.approvalOf(FX.LONG_LINE, v.row) : 'no row';
  ok(!!(v.ok && m.ok && a && a.link === FX.LINK && a.code === FX.CODE && b === null),
    '⑩ the real run\'s premises: both declarations validate; its FORM line gives the link and the code; its LONG line gives neither (the tool\'s words are then the only road)', { v: v.ok || v, m: m.ok || m, a, b });
  const DLGx = read('src/lib/connection-sign-in.js'), ZHx = read('src/lib/i18n-zh.js'), NL = read('src/lib/need-line.js');
  const said = (k, w) => (k === 'settings' ? NL.includes(`t('${w}')`) : DLGx.includes(`t('${w}')`));
  const missing = [...FX.CLASSES.filter((c) => !DLGx.includes(c)).map((c) => `class ${c}`),
    ...Object.entries(FX.WORDS.en).filter(([k, w]) => !said(k, w) || !ZHx.includes(`\n  "${w}": "${FX.WORDS.zh[k]}"`)).map(([k, w]) => `word ${k} «${w}»`)];
  ok(missing.length === 0, '⑩ the dialog has every element the real run reads, and every word it presses is the product\'s own key with the Chinese row the run presses in zh', missing); }

for (const c of CHILDREN) { try { if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); } catch { } }
report();
