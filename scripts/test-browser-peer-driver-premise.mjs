#!/usr/bin/env node
// THE MEASUREMENT SUITE's PREMISE, FAST (row B-98ea commit 2's cure, 主开发 r7358). scripts/test-browser-peer-driver.mjs (heavy, the REAL
// driver) stands on what the keeper hands it before its first real command; box row 2033 fell in 1.4 s on a field of the keeper's record
// that does not exist (envPairs) — a premise no run had witnessed. This suite builds the SAME keeper over a FAKE agent-browser and reads
// the SAME premise through the SAME function (scripts/lib/peer-driver-premise.mjs keeperLaunch): the launch's reply, the record's fields
// the heavy suite uses, the pairs — so a wrong field name is red at the gate, never on a box row.
//   ① the launch answers ready; the record carries a loopback cdpUrl and its launch road
//   ② the agent's side is the DOOR's answer: its session, its namespace, the record's cdp url, the keeper's config — a driver call with
//      them reaches THAT browser; the WebMCP pair (row B-4112): both speakers name it; without it a session BORN with it keeps one launch
//      view (box row 3787), and RED: one born without it changes the view at each change of speaker (box row 3754)
//   ③ the heavy suite reads its premise through this one function (a source pin), never a field of the record
//   RED: the release's read (a field of the record) finds no pairs on the same record — box row 2033's red, here at the gate
//   ④ (r7505, box row 2078): the rows the heavy suite drives — each argv led by its verb and admitted by the table, driven through
//      the fake driver with the heavy suite's own reply and detail builders; RED: the release's first row and its stand-in's crash
// Run: node scripts/test-browser-peer-driver-premise.mjs
import { scratch, deadPort } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { keeperLaunch, RUN_ROWS, FLAG_ROWS, READ_ROWS, NOT_READING, readRowsOf, driverReply, refusedRow, rowDetail, premiseLines } from './lib/peer-driver-premise.mjs';
import { agentDoorEnv } from './lib/agent-door-env.mjs';
import { endIds } from './lib/ends-by-identity.mjs';   // THE KILL LAW: a stand-in's browser is ended by its identity (pid + start time), read again at the signal
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const Kk = require(path.join(REPO, 'src/server/browser-keeper.js'));
const Ff = require(path.join(REPO, 'src/browser-facts.js'));
const S = require(path.join(REPO, 'src/browser-stream.js'));
const PV = require(path.join(REPO, 'src/browser-peer-verbs.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string' || !n) throw new TypeError('ok(condition, name): the name is a non-empty string — a swapped leg is a crash, never a green'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1200) : '')); } };
const ROOT = scratch('peer-driver-premise');
fs.rmSync(ROOT, { recursive: true, force: true });
const KD = path.join(ROOT, 'data'), KH = path.join(ROOT, 'home'), KXD = path.join(ROOT, 'run'), BIN = path.join(ROOT, 'bin'), ST = path.join(ROOT, 'ab-state');
for (const d of [KD, KH, KXD, BIN, ST]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
// deadPort is scratch.mjs's — 主开发 r13959: the helper's pick (scratch.mjs: the band, claimed for this process's life)
const DEAD_CDP = await deadPort();   // the fake's cdp url: a port the kernel just released, never a fixed one (§81)
// THE FAKE agent-browser (test-browser-handles' own, trimmed to the verbs a launch and one driver call use)
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const PI = require(${JSON.stringify(path.join(REPO, 'src/proc-identity.js'))});   // its child's identity recorded at its birth: ended by it, never by a bare pid
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const [a, b] = process.argv.slice(2).filter((x) => x !== '--pin-tab');
// each call's launch view, kept — own: the switch the call names itself; webmcp: the one the real driver counts, which for a call that names
// none is the one its session's daemon was BORN with (agent-browser 0.38.2 handle_launch; box row 3787). A call whose counted view is another
// than the last one's starts the session's connection anew (box row 3754)
if (a !== '--version') {
  const session = process.env.AGENT_BROWSER_SESSION || null, own = process.env.AGENT_BROWSER_NO_WEBMCP ?? null, bf = path.join(st, 'born-' + ns + '-' + session + '.json');
  if (a !== 'session' && !fs.existsSync(bf)) fs.writeFileSync(bf, JSON.stringify(own));
  const born = fs.existsSync(bf) ? JSON.parse(fs.readFileSync(bf, 'utf8')) : null;
  fs.appendFileSync(path.join(st, 'views.log'), JSON.stringify({ ns, session, verb: [a, b].filter(Boolean).join(' '), own, webmcp: own ?? born }) + '\\n');
}
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid, id: PI.identityOf(c.pid) }; writeState(s); } out({ success: true, data: { url: process.argv[3] || 'about:blank' } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && s.id) { try { closed = PI.signalIdentity(s.id, 'SIGKILL').ok ? 1 : 0; } catch { } } try { fs.unlinkSync(f); } catch { } for (const n of fs.readdirSync(st)) if (n.startsWith('born-' + ns + '-')) fs.unlinkSync(path.join(st, n)); out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
if (${JSON.stringify(Object.keys(PV.ROWS))}.includes(a)) { out({ success: true, data: {} }); process.exit(0); }   // a row of the peer table: answered as the real driver answers a command (success, data)
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
// THE SAME KEEPER the heavy suite builds (its own folders; the driver found on its PATH — here the fake)
const kenv = { PATH: BIN + ':' + process.env.PATH, HOME: KH, XDG_RUNTIME_DIR: KXD, FAKE_AB_STATE: ST };
const quiet = { log() { }, warn() { }, error() { } };
const KEY = 'bk-0000be99';
const kk = Kk.create({ dataDir: KD, homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => new Set([KEY]),
  runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: quiet, install: false, tickMs: 3600e3 });
const prof = kk.createProfile({ label: 'Peer premise' }, { owner: { kind: 'instance', id: null } });
const fake = (args, env) => new Promise((res) => execFile(path.join(BIN, 'agent-browser'), args, { env: { ...kenv, ...env }, encoding: 'utf8', timeout: 15000 }, (err, out) => { let j = null; try { j = JSON.parse(String(out || '').trim().split('\n').filter(Boolean).pop()); } catch { } res({ err, j }); }));
const drive = (args, env) => new Promise((res) => execFile(path.join(BIN, 'agent-browser'), args, { env: { ...kenv, ...env }, encoding: 'utf8', timeout: 15000 }, (err, out, er) => res(driverReply(err, out, er))));   // the heavy suite's own reply builder
try {
  const L = await keeperLaunch({ kk, profileId: prof.id, browserKey: KEY, base: kenv, home: KH });
  console.log('① the launch and the record');
  ok(!!L.v && L.v.state === 'ready', 'the keeper launches the scratch profile over the driver — its reply says ready', L.why || L.v);
  const rec = L.rec;
  ok(!!rec && /^wss?:\/\/127\.0\.0\.1:\d+\//.test(String(rec.cdpUrl || '')) && typeof rec.launch === 'string', 'its record carries what the measurement suite reads: a loopback cdpUrl and its launch road (its socketDir is read on the attach road only)', rec ? { cdpUrl: rec.cdpUrl, launch: rec.launch, socketDir: rec.socketDir } : L.why);
  console.log('② the agent\'s side — the door\'s answer, laid by the CLI\'s rule');
  const env = L.penv || {};
  ok(!!L.penv && !!rec && env.AGENT_BROWSER_CDP === rec.cdpUrl && !!env.AGENT_BROWSER_NAMESPACE && !!env.AGENT_BROWSER_SESSION && typeof L.penv.AGENT_BROWSER_CONFIG === 'string' && L.penv.AGENT_BROWSER_JSON === '1',
    'the door answers its session, its namespace, the record\'s own cdp url and the keeper\'s config; the JSON switch is the suite\'s', L.penv || L.why);
  const got = L.penv ? await fake(['get', 'cdp-url'], L.penv) : null;
  ok(!!got && !!got.j && got.j.success === true && !!got.j.data && !!rec && got.j.data.cdpUrl === rec.cdpUrl, 'a driver call with those pairs reaches THAT browser: the driver answers the record\'s own cdp url under the pairs\' namespace', got && got.j);
  // 主开发 r15556 (1): NOT PASSED BY TWO BARE SIDES — the record is stamped, the agent's side carries the pair, and the calls of the two
  // speakers of ONE session, turn about, name one launch view
  const SESSION = `vs-${KEY}`, NS = env.AGENT_BROWSER_NAMESPACE || '', viewsLog = path.join(ST, 'views.log');
  const viewsFrom = (session, n) => fs.readFileSync(viewsLog, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((c) => c.session === session && c.ns === NS).slice(n);
  /** four calls on ONE session, the hub's and the agent's turn about (the agent's first with `agentFirst`) → { own, views, breaks }: what each call names itself, what the driver counts, and how often it counts another view than the call before */
  const turnAbout = async (agentEnv, { session = SESSION, agentFirst = false } = {}) => {
    const n = viewsFrom(session, 0).length, hub = () => kk._runtime.exec(NS, ['tab', 'list', '--json'], { session, extraEnv: { AGENT_BROWSER_CDP: rec.cdpUrl } }), agent = () => fake(['get', 'title'], { ...agentEnv, AGENT_BROWSER_SESSION: session });
    for (let i = 0; i < 2; i++) for (const call of agentFirst ? [agent, hub] : [hub, agent]) await call();
    const got4 = viewsFrom(session, n), views = got4.map((c) => c.webmcp);
    return { own: got4.map((c) => c.own), views, breaks: views.filter((v, i) => i > 0 && v !== views[i - 1]).length };
  };
  const t1 = L.penv ? await turnAbout(L.penv) : null;
  ok(!!t1 && !!rec && rec.webmcpOff === true && L.penv.AGENT_BROWSER_NO_WEBMCP === '1' && env.AGENT_BROWSER_SESSION === SESSION && t1.own.length === 4 && t1.own.every((v) => v === '1') && t1.breaks === 0, 'row B-4112: the browser was launched with the WebMCP pair, the agent\'s side carries it, and four calls turn about (the hub\'s and the agent\'s, one session) each name it themselves: ONE launch view', { stamp: rec && (rec.webmcpOff ?? null), agent: env.AGENT_BROWSER_NO_WEBMCP ?? null, session: env.AGENT_BROWSER_SESSION, t1, why: L.why });
  // WHAT THE PAIR'S ABSENCE CHANGES (主开发 r15792): nothing on a session already born with it — a leg that waits for a drop there waits in vain,
  // as test-browser-live ⑨'s first control did (box row 3787) — and every change of speaker on one born without it (row 3754)
  const bareDoor = await agentDoorEnv({ kk: Object.create(kk, { webmcpPairsForAnswer: { value: () => [] } }), profileId: prof.id, browserKey: KEY, base: kenv, home: KH });
  const bareSide = !!bareDoor.env && !('AGENT_BROWSER_NO_WEBMCP' in bareDoor.env);
  const t2 = bareSide ? await turnAbout(bareDoor.env) : null;
  ok(!!t2 && t2.own.join() === '1,,1,' && t2.views.every((v) => v === '1') && t2.breaks === 0, 'box row 3787: a door that answers no pair, on the session already born with it — the agent\'s two calls name nothing and count as the pair the daemon was born with: still ONE launch view', { t2, why: bareDoor.why });
  const t3 = bareSide ? await turnAbout(bareDoor.env, { session: 'vs-bk-0000be97', agentFirst: true }) : null;
  ok(!!t3 && t3.own.join() === ',1,,1' && t3.views.join() === ',1,,1' && t3.breaks === 3, 'RED (box row 3754): the same bare side on a session its OWN call started — the four calls change the launch view three times, and the real driver attaches anew each time', { t3, why: bareDoor.why });
  console.log('③ one premise, read by the heavy suite');
  const heavy = fs.readFileSync(path.join(REPO, 'scripts/test-browser-peer-driver.mjs'), 'utf8');
  ok(heavy.includes("import { keeperLaunch, RUN_ROWS, FLAG_ROWS, READ_ROWS, driverReply, refusedRow, rowDetail, premiseLines } from './lib/peer-driver-premise.mjs';") && heavy.includes('keeperLaunch({ kk, profileId: prof.id, browserKey: KEY, base: kenv, home: KH })') && heavy.includes("rec.webmcpOff === true && penv.AGENT_BROWSER_NO_WEBMCP === '1'") && !heavy.includes('envPairs'), 'scripts/test-browser-peer-driver.mjs reads its premise through this ONE function — never a field of the record');
  // ④ (主开发 r7505 — box row 2078 fell in 1.3 s on ①'s FIRST ROW: its argv was the address alone, the peer table refused it, and the
  // suite's own refusal stand-in had no `err` when its detail was built): THE ROWS the heavy suite drives, judged HERE, fast
  console.log('④ the rows the heavy suite drives — the same table, the same builders, over the fake driver');
  const ORIG = 'http://shop.example.test:8080', ROWS4 = RUN_ROWS(ORIG);
  const notLed = ROWS4.filter(([name, argv]) => argv[0] !== name.split(' ')[0]).map(([name, argv]) => `${name} ← ${argv.join(' ')}`);
  const P0 = premiseLines({ L, rows: ROWS4, PV });
  ok(notLed.length === 0 && P0.refused.length === 0, `every row's argv begins with its verb and the table admits it (${ROWS4.length} rows) — the premise the heavy suite prints before it drives them`, { notLed, refused: P0.refused, lines: P0.lines });
  const crashed = [];
  for (const [name, argv] of ROWS4) { const v = PV.peerVerdict(argv); const r = v.ok ? await drive(argv, L.penv || {}) : refusedRow(v); try { const d = rowDetail(v, r); if (typeof d.err !== 'string') crashed.push(`${name}: no err`); } catch (e) { crashed.push(`${name}: ${e.name}`); } if (v.ok && !r.ok) crashed.push(`${name}: the driver answered ${JSON.stringify(r.json)}`); }
  ok(crashed.length === 0, 'each row driven through the fake driver with the heavy suite\'s own reply and detail builders: every reply answers ok and every detail builds (a refused row too)', crashed);
  const relRows = ROWS4.map((x, i) => (i === 0 ? [x[0], x[1].slice(1), x[2]] : x)), relV = PV.peerVerdict(relRows[0][1]);
  let relThrew = null; try { const r = { ok: false }; void ({ verdict: relV, answer: r.json, err: r.err.slice(0, 200) }); } catch (e) { relThrew = e.name; }
  let nowThrew = null; try { rowDetail(relV, refusedRow(relV)); } catch (e) { nowThrew = e.name; }
  ok(!relV.ok && relThrew === 'TypeError' && premiseLines({ L, rows: relRows, PV }).refused.length === 1 && nowThrew === null, 'RED (box row 2078 — the release\'s first row): the address alone is refused by the table, and the release\'s detail of its stand-in throws a TypeError; the premise line names it and the builders hold', { relV, relThrew, nowThrew });
  ok(heavy.includes('const RUN = RUN_ROWS(ORIGIN);') && heavy.includes('premiseLines({ L, rows: RUN_ROWS(ORIGIN), PV })') && heavy.includes('refusedRow(v)') && heavy.includes('rowDetail(v, r)') && heavy.includes('resolve(driverReply(err, out, er))') && !heavy.includes('r.err.slice(0, 200)'), 'the heavy suite drives THESE rows with THESE builders and prints its premises before its first command (source pins)');
  // 主开发 r7818 (3): THE CENSUS AT THE GATE — every verb and sub the table admits has its driven row (RUN_ROWS, or the two dialog
  // cases the heavy suite drives by name), every flag the table carries its driven flag row (FLAG_ROWS), every reading row its
  // filled-field measure (READ_ROWS): a row added to the table later is red HERE, not at the next box row
  const tableRows = Object.entries(PV.ROWS).flatMap(([verb, row]) => (row.sub ? Object.keys(row.sub).map((s) => `${verb} ${s}`) : [verb]));
  const runNames = new Set(ROWS4.map(([, argv]) => { const v = PV.peerVerdict(argv); return v.ok ? (v.sub ? `${v.verb} ${v.sub}` : v.verb) : ''; }));
  // row B-98ea unit 2d C4a: «screenshot» is never the DRIVER's verb for a linked asker (the owning door takes the picture on the holder's
  // scoped road) — the heavy suite names it so in its own case census
  const byName = { 'dialog accept': "ab(['dialog', 'accept'])", 'dialog dismiss': "ab(['dialog', 'dismiss'])", screenshot: "&& x !== 'screenshot');" };
  const unmeasured = tableRows.filter((r) => !runNames.has(r) && !(byName[r] && heavy.includes(byName[r])));
  ok(tableRows.length >= 32 && unmeasured.length === 0, `every verb and sub the table admits (${tableRows.length}) has its case on the real driver (RUN_ROWS, or the dialog cases and the picture row by name)`, unmeasured);
  const tableFlags = Object.entries(PV.ROWS).flatMap(([verb, row]) => [row, ...Object.values(row.sub || {})].flatMap((r) => Object.keys(r.flags || {}).map((f) => `${verb} ${f}`)));
  const flagNames = new Set(FLAG_ROWS.map(([, argv]) => `${argv[0]} ${argv[1]}`));
  const undriven = tableFlags.filter((f) => !flagNames.has(f));
  ok(tableFlags.length === 5 && undriven.length === 0 && FLAG_ROWS.every(([, argv]) => PV.peerVerdict(argv).ok) && heavy.includes('for (const [name, argv, kind] of FLAG_ROWS)'), `every flag the table carries (${tableFlags.length}) is driven by its own fact in the heavy suite (FLAG_ROWS), each admitted as written`, undriven);
  // 主开发 r8057 (5): THE READING ROWS ARE DERIVED from the table (readRowsOf) — every row is measured on the filled fields or named in
  // NOT_READING with why it reads no text of the page; a name there the table lacks, a measured form the table refuses, or a row
  // whose words cannot be built is red here
  const RR = readRowsOf(PV.ROWS, NOT_READING);
  const measured = new Set(READ_ROWS.map(([, argv]) => { const v = PV.peerVerdict(argv); return v.ok ? (v.sub ? `${v.verb} ${v.sub}` : v.verb) : ''; }));
  const unread = tableRows.filter((r) => !measured.has(r) && !Object.prototype.hasOwnProperty.call(NOT_READING, r));
  const deadNames = Object.keys(NOT_READING).filter((n) => !tableRows.includes(n));
  const refusedReads = READ_ROWS.filter(([, argv]) => !PV.peerVerdict(argv).ok).map(([n]) => n);
  ok(unread.length === 0 && deadNames.length === 0 && refusedReads.length === 0 && RR.unbuilt.length === 0 && JSON.stringify(RR.rows) === JSON.stringify(READ_ROWS) && measured.size >= 7 && heavy.includes('for (const [name, argv] of READ_ROWS)'),
    `every row the table admits (${tableRows.length}) is MEASURED on a filled field — ${measured.size} reading rows in ${READ_ROWS.length} forms (${[...measured].join(', ')}) — or named with why it reads no text of the page (${Object.keys(NOT_READING).length}); no name there the table lacks; every measured form admitted as written`, { unread, deadNames, refusedReads, unbuilt: RR.unbuilt });
  // RED: a reading row the table gains later under a name no prefix knew («find») — the release's census stayed green with it
  // unmeasured (its rows by the prefix get / read / snapshot, its typed list); the derived set measures it on every field
  const GROWN = { ...PV.ROWS, find: { args: ['sel'] } };
  const grownRows = Object.entries(GROWN).flatMap(([verb, row]) => (row.sub ? Object.keys(row.sub).map((x) => `${verb} ${x}`) : [verb]));
  const RELEASE_MEASURED = new Set(['get text', 'get html', 'get attr', 'read', 'snapshot', 'get title', 'get url']);   // the release's typed READ_ROWS, by row
  const releaseGreen = grownRows.filter((r) => /^(?:get|read|snapshot)\b/.test(r) && r !== 'get count').every((r) => RELEASE_MEASURED.has(r));
  const derivedFind = readRowsOf(GROWN, NOT_READING).rows.filter(([n]) => /^find /.test(n)).map(([n]) => n);
  ok(releaseGreen && derivedFind.length === 3, `RED (a reading row «find» the table gains later): the release's census stays green with it unmeasured; the derived set measures it (${derivedFind.join(', ')})`, { releaseGreen, derivedFind });
  const releasePenv = rec && Array.isArray(rec.envPairs) ? S.pairsToEnv(rec.envPairs) : null;
  ok(!!rec && releasePenv === null, 'RED (box row 2033 — the release\'s read): a field of the record holds no pairs — the heavy suite fell there in 1.4 s; here it is red at the gate', rec ? Object.keys(rec) : null);
} catch (e) { ok(false, 'the run did not throw', String((e && e.stack) || e).slice(0, 800)); }
finally {
  // the fake's browser stand-ins (a `sleep` each, this suite's own children through its fake) end here, whatever happened
  try { kk.shutdown(); } catch { }
  const ids = (() => { try { return fs.readdirSync(ST).filter((x) => x.endsWith('.json')).map((n) => { try { return JSON.parse(fs.readFileSync(path.join(ST, n), 'utf8')).id || null; } catch { return null; } }).filter(Boolean); } catch { return []; } })();
  endIds(ids, 'SIGKILL');   // each by its pid AND its start time, read again at the signal (a recycled pid is never signalled)
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
