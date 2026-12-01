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
import { scratch } from './scratch.mjs';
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
put('env-' + verb + '.json', { PATH: process.env.PATH || null, HOME: process.env.HOME || null, XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME || null, VS_STANDIN_SHELF: process.env.VS_STANDIN_SHELF || null, secret: process.env.VS_STANDIN_TOKEN || null, hub: Object.keys(process.env).filter((k) => k.startsWith('VIBESPACE_')) });
if (verb === 'standin-state') { if (has('approved')) { process.stdout.write(JSON.stringify({ standin_holder: 'standin-holder', standin_ticket: 'standin-t1' })); process.exit(0); } process.exit(3); }
else if (verb === 'standin-pull') { put('pulled', '1'); process.exit(has('pull-fails') ? 1 : 0); }
else if (verb === 'standin-enter' || verb === 'standin-refresh') {
  process.on('SIGTERM', () => { put('got-term', '1'); process.exit(143); });
  const host = has('other-host') ? 'elsewhere.example.test' : ${J(HOST)};
  process.stderr.write('<b>stand-in</b> warming up\\n');
  process.stderr.write('vs-standin-gate: kindly confirm the stand-in at https://' + host + '/standin-confirm standinkey ${CODE}\\n');
  const tick = setInterval(() => { if (has('approve')) { clearInterval(tick); put('approved', '1'); process.exit(has('enter-fails') ? 1 : 0); } }, 30);
} else process.exit(2);
`, { mode: 0o755 });
const DECL = Object.freeze({
  label: 'Stand-in gate', command: 'vs-standin-gate',
  verbs: { status: ['standin-state', '--standin-object'], signIn: ['standin-enter', '--standin-quiet'], renew: ['standin-refresh', '--standin-hold'], afterSignIn: [['standin-pull']] },
  statusReading: { signedIn: { fields: ['standin_holder', 'standin_ticket'] }, signedOut: { exits: [3] }, account: 'standin_holder' },
  approvalLine: { before: 'vs-standin-gate: kindly confirm the stand-in at', codeWord: 'standinkey' },
  approvalHost: HOST, env: ['VS_STANDIN_SHELF'],
});
const SHELL_PATH = [BIN, path.dirname(process.execPath), '/usr/bin', '/bin'].join(':');
const FOUND = { kind: 'path', path: STANDIN, shellPath: SHELL_PATH, via: 'program' };
const ENV = { ...process.env, HOME: dirOf('home'), XDG_CONFIG_HOME: dirOf('xdg'), VS_STANDIN_SHELF: SHELF, VS_STANDIN_TOKEN: ['planted', 'secret', 'value'].join('-'), VIBESPACE_STANDIN_MARK: '1' };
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
function rig({ mod = CE, store, todos = fakeTodos(), ask = FOUND, on = true, boundMs } = {}) {
  const starts = [], runs = [];
  const E = mod.create({ store, userTodos: todos, serverSetting: (k) => (k === 'connections.cliLogins' ? on : undefined), env: ENV, log: quiet, graceMs: 300, ...(boundMs ? { boundMs } : {}),
    ask: async () => ask,
    starter: () => ({ run: (file, argv, o) => { runs.push({ file, argv, o }); return new Promise((res) => cp.execFile(file, argv, { env: o.env, timeout: o.timeoutMs, maxBuffer: o.maxBuffer }, (e, so, se) => res({ started: true, code: e ? (Number.isInteger(e.code) ? e.code : null) : 0, signal: (e && e.signal) || null, stdout: String(so || ''), stderr: String(se || ''), timedOut: !!(e && e.killed) }))); } }),
    childProcess: { spawn: (...a) => { const c = cp.spawn(...a); starts.push(a); CHILDREN.push(c); return c; } } });
  return { E, todos, starts, runs };
}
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
  ok(!!(e && e.HOME === ENV.HOME && e.XDG_CONFIG_HOME === ENV.XDG_CONFIG_HOME && e.VS_STANDIN_SHELF === SHELF && e.secret === null && e.hub.length === 0), '③ the child keeps HOME, the XDG names and the declared plain name BY NAME — no secret-shaped name, no VIBESPACE_ name of the hub', e);
  const c = card(R.todos);
  ok(!!(c && c.action.phase === 'needed' && c.status === 'open' && c.origin === 'login' && /signed out/.test(c.text)), '④ a reading that says signed out files the connection\'s ONE card', c && { phase: c.action.phase, text: c.text });
  const N = rig({ store, ask: { kind: 'none' } }); rm('env-standin-state.json');
  const rN = await N.E.read(id), sN = await N.E.signIn(id);
  ok(!!(!rN.ok && rN.code === 'tool_not_found' && !sN.ok && sN.code === 'tool_not_found' && N.runs.length === 0 && N.starts.length === 0 && !fs.existsSync(shelf('env-standin-state.json')) && /was not found by your login shell/.test((card(N.todos) || {}).text || '')), '① nothing found by the login shell: tool_not_found with the card, and NOTHING started (no run, no child)', { rN, sN, runs: N.runs.length, starts: N.starts.length });
  const bare = rig({ store, mod: mutant("      if (a && a.kind === 'none') return { refusal: 'tool_not_found',", "      if (a && a.kind === 'none') return { path: row.command, shellPath: null }; if (false) return { refusal: 'tool_not_found',", 'bare-word'), ask: { kind: 'none' } });
  await bare.E.signIn(id);
  ok(bare.starts.length === 1 && bare.starts[0][0] === 'vs-standin-gate', '① RED: a copy that starts the bare command word when the shell found nothing starts it (the leg above can fail)', bare.starts.map((s) => s[0]));
  await until(() => !bare.E.live(id) || bare.E.live(id).phase === 'ended', 3000);
  const direct = rig({ store, mod: mutant('    return Promise.resolve().then(() => starter().run(file, argv, opts));', '    return Promise.resolve().then(() => childProcess.spawn(file, argv, { env: opts.env, stdio: \'ignore\' }) && starter().run(file, argv, opts));', 'direct-read') });
  await direct.E.read(id);
  ok(direct.starts.length === 1, '② RED: a copy whose status read also starts its program directly is counted (the leg above can fail)', direct.starts.length);
  const unkept = rig({ store, mod: mutant('    const opts = { wholeEnv: true, env: serviceEnv(env, { egress: true, keep: keepOf(row),', '    const opts = { wholeEnv: true, env: serviceEnv(env, { egress: true, keep: [],', 'unkept') });
  await unkept.E.read(id); const eU = envSeen('standin-state');
  ok(!!(eU && eU.VS_STANDIN_SHELF === null && eU.XDG_CONFIG_HOME === null), '③ RED: a copy that keeps no name loses the declared plain name and the XDG names', eU); }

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
  ok(!!(!again.ok && again.code === 'sign_in_running' && R.starts.length === 1), '⑥ one child a connection: a second press while it waits is sign_in_running, nothing more started', { again, starts: R.starts.length });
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
{ const RB = rig({ store, boundMs: 400 });
  await RB.E.signIn(id);
  const ended = await until(() => RB.E.live(id) && RB.E.live(id).phase === 'ended', 5000);
  ok(!!(ended && /one-hour bound/.test(RB.E.live(id).why) && fs.existsSync(shelf('got-term'))), '⑥ VibeSpace\'s own bound ends the child by its handle and says so as the hub\'s (one hour; here a stand-in bound)', RB.E.live(id));
  rm('got-term');
  const RT = rig({ store, mod: mutant("    if (was && (was.child || was.phase === 'starting' || ALIVE.includes(was.phase))) return refused('sign_in_running'", "    if (false) return refused('sign_in_running'", 'two-children') });
  await RT.E.signIn(id); await until(() => RT.E.live(id) && RT.E.live(id).phase === 'waiting'); await RT.E.signIn(id);
  ok(RT.starts.length === 2, '⑥ RED: a copy without the held check starts a second child (the leg above can fail)', RT.starts.length); }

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
  ok(ro.every((r) => r.statusCode === 409 && r.body.code === 'connections_off') && !off.ok && off.code === 'connections_off', '⑦ the switch off (its default): every press is connections_off, and the engine itself starts nothing', ro.map((r) => r.body && r.body.code));
  const mut = M.load('src/routes/connections.js', edit(read('src/routes/connections.js'), '    const why = WO.ownerPageWhy(req);\n', '    const why = null;\n', 'src/routes/connections.js'), 'ownerless');
  const rm0 = await harness(mut, { engine: D.E }).call('POST /api/connections/:id/check', BEARER);
  ok(rm0.statusCode !== 403, '⑦ RED: with the verdict line out of a copy of the routes, the bearer reaches the engine (the leg above can fail)', rm0.statusCode); }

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
  ok((ENGINE0.match(NET) || []).length === 0 && (edit(ENGINE0, '  function end(id) {', '  function end(id) { fetch(\'https://\' + id);', 'src/server/connection-engine.js').match(NET) || []).length === 1, 'r6825 (ii): the engine fetches nothing from any address (RED: a planted fetch is counted)');
  const kills = (src) => ({ proc: (src.match(/\bprocess\.kill\(/g) || []).length, held: (src.match(/\bc\.kill\('SIG(?:TERM|KILL)'\)/g) || []).length });
  ok(J(kills(ENGINE0)) === J({ proc: 0, held: 2 }) && kills(edit(ENGINE0, '  function end(id) {', '  function end(id) { ' + ['process', 'kill(-1);'].join('.'), 'src/server/connection-engine.js')).proc === 1, 'r6825 (iii): the only signals are SIGTERM and SIGKILL to the HELD handle — no process.kill, no pid, no pattern (RED: a planted process.kill is counted)');
  const T = fakeTodos(); T.add('connections', { origin: 'login', kind: 'action', text: 'x', action: { type: CE.CARD_TYPE, connection: id, phase: 'waiting' } });
  rig({ store, todos: T });
  const it = T.items[0];
  ok(!!(it.status === 'open' && it.action.phase === 'notSeen' && /its end was not seen/.test(it.text)), 'r6825 (iii): after a restart, a card whose child was alive says its end was NOT SEEN (the orphan is never signalled: the new engine holds no handle of it)', { phase: it.action.phase, text: it.text }); }

for (const c of CHILDREN) { try { if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL'); } catch { } }
report();
