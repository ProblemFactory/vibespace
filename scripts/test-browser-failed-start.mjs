#!/usr/bin/env node
// 主开发 r9685 / r9745 (row B-d62d, lane bl-vault) — A FAILED BROWSER START ENDS ONLY THE DAEMON ITS OWN OPEN STARTED.
// The REAL keeper over a stand-in driver whose open starts a daemon (a real detached `sleep`, its socket file in the very run folder
// the real driver names: <root>/namespaces/<ns>/run/<session>.sock) and then FAILS. «session info» is launch-free here as on the real
// driver (the fact, read on the box: row 2784). Legs, each with its red (a keeper copy):
//   (a) a NAMED start: the daemon its own open started is proven (answered, active, its run folder, born at or after the open) and
//       ended by identity; the row says so after the driver's own sentence — RED: the release (it stands);
//   (b) a CONVERSATION's own start: the same — RED: the release;
//   (c) the daemon does not answer: nothing is ended; the named record keeps its run folder and the open's moment — RED: a copy that
//       keeps nothing;
//   (d) a daemon in that folder born BEFORE the open: not proven, left, said as found — RED: a copy without the start check;
//   (e) the person's next Stop ends the kept daemon through B-346d's sweep (the fields of (c));
//   LAW 1: a second start pressed during the cleanup never has its daemon ended — RED: the cleanup outside the start's lock;
//   LAW 2: two failures in a row, the first daemon silent: the record keeps the FIRST open's moment and the Stop ends it — RED: the
//          moment overwritten;
//   LAW 3: the row's words per case and kind, no number — the panel model's own line;
//   LAW 4: a silent driver: the failure is answered within the bound and said once.
// FENCES: every folder under this run's scratch root; what it started (the stand-in's daemons) is ended by identity at the end.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf, checker } from './lib/check.mjs';
import { createHeld, endHeld } from './lib/keeper-record-ends.mjs';

const require = createRequire(import.meta.url);
const K = require('../src/server/browser-keeper.js');
const LIMITS = require('../src/keeper-limits.js');
const BE = require('../src/server/browser-env.js');
const REPO = new URL('..', import.meta.url).pathname;
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 8000, step = 25) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(step); } return pred(); };

// ── the scratch world ──
const ROOT = scratch('failstart');
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'h'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const ST = path.join(ROOT, 'st'); fs.mkdirSync(ST, { recursive: true });
const PATH_ENV = `${BIN}:${path.dirname(process.execPath)}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;

// THE STAND-IN DRIVER. Its root is the real driver's measured precedence (AGENT_BROWSER_SOCKET_DIR, else $XDG_RUNTIME_DIR/agent-browser,
// else $HOME/.agent-browser). Switches by file under its state folder: `open` = «fail-after-daemon» (the daemon starts, then the open
// fails) or «ok»; `info` = «answer» (default), «refuse» (an answer that is not one: exit 1) or «slow» (it answers after a while).
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const E = process.env, st = E.FAKE_AB_STATE, ns = E.AGENT_BROWSER_NAMESPACE || 'default', sess = E.AGENT_BROWSER_SESSION || ns;
const root = E.AGENT_BROWSER_SOCKET_DIR || (E.XDG_RUNTIME_DIR ? E.XDG_RUNTIME_DIR + '/agent-browser' : (E.HOME || '') + '/.agent-browser');
const runDir = root + '/namespaces/' + ns + '/run';
const f = path.join(st, ns + '.' + sess + '.json');
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const write = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const mode = (n) => { try { return fs.readFileSync(path.join(st, n), 'utf8').trim(); } catch { return ''; } };
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
const [a, b] = process.argv.slice(2);
fs.appendFileSync(path.join(st, 'calls.log'), JSON.stringify({ verb: [a, b].filter(Boolean).join(' '), ns, sess }) + '\\n');
const daemon = () => { let s = read(); if (s && alive(s.pid)) return s; const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid }; write(s); fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(runDir + '/' + sess + '.sock', ''); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, sess, pid: c.pid, runDir }) + '\\n'); return s; };
if (a === '--version') { console.log('agent-browser 0.38.1'); process.exit(0); }
if (a === 'session' && b === 'info') {
  const m = mode('info');
  if (m === 'refuse') { out({ success: false, error: 'fake: the session did not answer' }); process.exit(1); }
  if (m === 'slow') { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(mode('slow-ms')) || 800); fs.writeFileSync(path.join(st, 'slow-answered'), String(Date.now())); }
  const s = read(), act = !!(s && alive(s.pid));
  out({ success: true, data: { active: act, pid: act ? s.pid : null, namespace: ns, session: sess, socketDir: runDir } }); process.exit(0);
}
if (a === 'open') { daemon(); if (mode('open') === 'fail-after-daemon') { out({ success: false, error: 'fake agent-browser: Chrome exited before its DevTools answered' }); process.exit(1); } out({ success: true, data: { ok: true } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { out({ success: false, error: 'fake: no DevTools here' }); process.exit(1); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const setMode = (n, v) => { if (v == null) { try { fs.unlinkSync(path.join(ST, n)); } catch { } } else fs.writeFileSync(path.join(ST, n), String(v)); };
const launches = () => { try { return fs.readFileSync(path.join(ST, 'launches.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const startOf = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const waitGone = (pid, ms = 3000) => until(() => !alive(pid), ms);
// what this run started, HELD by its own identity (pid + start) — ended at the end by that identity (B-1279's shared end), nothing else
const held = createHeld();
const hold = (pid) => { const id = Number.isInteger(pid) ? held.proc.idOf(pid) : null; if (id) held.add(id, 'a stand-in daemon', 'this run'); };
const endOwn = () => { for (const l of launches()) hold(l.pid); return endHeld(held); };

const lines = [];
const log = { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push('WARN ' + a.join(' ')), error: (...a) => lines.push('ERROR ' + a.join(' ')) };
const KEY = 'bk-0000d62d';
const mk = (Kmod, tag) => {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  return Kmod.create({ dataDir: D, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => true,
    getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set([KEY]), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, now: () => Date.now(), tickMs: 3600e3, install: false });
};
const start = async (kk, id) => { try { return { st: await kk.start(id), thrown: null }; } catch (e) { return { st: null, thrown: { code: (e && e.code) || null, message: String((e && e.message) || e) } }; } };
const fresh = () => { for (const n of ['open', 'info', 'slow-ms']) setMode(n, null); for (const n of fs.readdirSync(ST)) if (n.endsWith('.json')) { try { fs.unlinkSync(path.join(ST, n)); } catch { } } };
const recOf = (kk, id) => (kk._reg().browsers || {})[id] || null;
const journalOf = (label) => lines.filter((l) => l.includes(label) && /a failed start —/.test(l));

// the keeper's source, for its copies (the reds)
const kSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
const MC = mutantCopies('failed-start', REPO);
const copyOf = (tag, edits) => { let t = kSrc; for (const [from, to, what, n] of edits) t = n ? anchored(t, from, to, what, { count: n }) : anchored(t, from, to, what); return MC.load('src/server/browser-keeper.js', t, tag); };
const NAMED_CALL = "        await failedOpen(rec, { ns, dir: p.dir, runDir: runDirN, openAt: openAtN, prev: prevRec, label: `${profileId} \"${p.label}\"` });   // 主开发 r9685 (row B-d62d): inside this start's lock\n        if (lr)";

// ── (a) a NAMED start: proven and ended ──
console.log('— (a) a named start whose open fails after its daemon started: that daemon is proven and ended');
const namedFail = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon');
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Failed ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r = await start(kk, p.id);
  const l = launches().slice(n0).find((x) => x.ns === `vs-${p.id}`) || launches().slice(n0)[0] || null; if (l) hold(l.pid);
  const gone = l ? await waitGone(l.pid, 3000) : null;
  const rec = recOf(kk, p.id);
  const out = { thrown: r.thrown, daemon: l && l.pid, gone, openLeft: rec && rec.openLeft, lastError: rec && rec.lastError, journal: journalOf(`"Failed ${tag}"`) };
  kk.shutdown();
  return out;
};
const A = await namedFail(K, 'a');
ok(gateOf(A.thrown && A.thrown.code === 'launch_failed') && gateOf(A.daemon) && A.gone === true && A.openLeft && A.openLeft.what === 'ended' && A.openLeft.kind === 'named' && verdictOf(/^the browser did not start: fake agent-browser: Chrome exited/.test(String(A.lastError))),
  '(a) a NAMED start: the daemon its own open started is proven (answered, active, its run folder, born at or after the open) and ended by identity; the driver\'s own sentence stays first, the row\'s clause says it ended', A);
ok(A.journal.length === 1 && /the driver process its own open started was ended/.test(A.journal[0]), 'LAW 4: said ONCE in the journal', A.journal);
const relA = await namedFail(copyOf('release-a', [[NAMED_CALL, "        if (lr)", 'the named start\'s cleanup']]), 'ra');
ok(relA.gone === false, 'RED (the release: no cleanup after a failed open) — the daemon its open started STANDS; the (a) leg is red on it', relA);

// ── (b) a CONVERSATION's own start: proven and ended ──
console.log('— (b) a conversation\'s own start whose open fails after its daemon started');
const ephFail = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon');
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const be = BE.create({ dataDir: path.join(ROOT, 'env-' + tag), homeDir: HOME, serverSetting: () => undefined, log });
  const env = be.envFor({ browserKey: KEY, cwd: HOME });
  const n0 = launches().length;
  let thrown = null; try { await kk.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-d62d-' + tag, envPairs: env.pairs, sessionName: 'd62d ' + tag, variant: env.variant }); } catch (e) { thrown = { code: e && e.code, message: String(e && e.message) }; }
  const l = launches().slice(n0)[0] || null; if (l) hold(l.pid);
  const gone = l ? await waitGone(l.pid, 3000) : null;
  const rec = Object.values(kk._reg().browsers || {}).find((x) => x && x.state === 'failed') || null;
  const out = { thrown, daemon: l && l.pid, gone, openLeft: rec && rec.openLeft };
  kk.shutdown();
  return out;
};
const Bx = await ephFail(K, 'b');
ok(gateOf(Bx.thrown) && gateOf(Bx.daemon) && Bx.gone === true && verdictOf(!!Bx.openLeft && Bx.openLeft.what === 'ended' && Bx.openLeft.kind === 'conversation'), '(b) a CONVERSATION\'s own start: the daemon its own open started is proven and ended; its row says so', Bx);
const relB = await ephFail(copyOf('release-b', [["          await failedOpen(rec, { eph: true, ns: null, extraEnv: env0, runDir: runDirE, openAt: openAtE, prev, label: `ephemeral ${profileId} \"${p.label}\"` });   // 主开发 r9685 (row B-d62d): inside this start's lock\n", '', 'the conversation start\'s cleanup']]), 'rb');
ok(relB.gone === false, 'RED (the release) — the conversation\'s daemon STANDS; the (b) leg is red on it', relB);

// ── (c) + (e) the daemon does not answer: nothing ended, the fields kept; the person's next Stop ends it ──
console.log('— (c) a daemon that does not answer: nothing ended, the record keeps its run folder and the open\'s moment; (e) the next Stop ends it');
const silent = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Silent ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r = await start(kk, p.id);
  const l = launches().slice(n0)[0] || null; if (l) hold(l.pid);
  await sleep(300);
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, daemon: l && l.pid, aliveAfter: l ? alive(l.pid) : null, runDir: l && l.runDir, kept: { socketDir: rec.socketDir || null, starttime: rec.starttime == null ? null : String(rec.starttime), unresolved: !!rec.openUnresolved, pid: rec.pid || null }, daemonStart: l ? startOf(l.pid) : null, openLeft: rec.openLeft };
  setMode('info', null);   // it answers now
  let stopErr = null; try { await kk.stop(p.id, { why: 'user' }); } catch (e) { stopErr = String(e && e.message); }
  out.goneAfterStop = l ? await waitGone(l.pid, 3000) : null; out.stopErr = stopErr;
  kk.shutdown();
  return out;
};
const C = await silent(K, 'c');
ok(C.thrown === 'launch_failed' && C.aliveAfter === true && C.kept.socketDir === C.runDir && C.kept.unresolved && C.kept.pid == null && C.kept.starttime != null && C.daemonStart != null && Number(C.kept.starttime) <= Number(C.daemonStart) && verdictOf(!!C.openLeft && C.openLeft.what === 'silent'),
  '(c) a daemon that does not answer: NOTHING ended (not answered is not dead); the named record keeps its run folder and the open\'s moment (at or before the daemon\'s own start), and names no pid', C);
ok(C.goneAfterStop === true, '(e) the person\'s next Stop ends it through B-346d\'s sweep, by those kept fields', C);
const keepNothing = await silent(copyOf('keep-nothing', [["      rec.socketDir = runDir || rec.socketDir || null;\n", '', 'the kept run folder']]), 'rc');
ok(keepNothing.goneAfterStop === false, 'RED (a copy that keeps nothing) — no Stop reaches the daemon; the (c)/(e) legs are red on it', keepNothing);

// ── (d) a daemon born BEFORE the open: left, said as found ──
console.log('— (d) a daemon in that folder born before the open: not proven, left, said');
const before = async (Kmod, tag) => {
  fresh();
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Before ' + tag }, { owner: { kind: 'instance', id: null } });
  // the older daemon: started by the stand-in's own open (it succeeds), its record then forgotten by a second keeper over the same name
  setMode('open', 'ok');
  const n0 = launches().length;
  const c0 = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c0.unref(); hold(c0.pid);
  const sess = `vs-${p.id}`, runDir = `${HOME}/.agent-browser/namespaces/${sess}/run`;
  fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(`${runDir}/${sess}.sock`, '');
  fs.writeFileSync(path.join(ST, `${sess}.${sess}.json`), JSON.stringify({ pid: c0.pid }));
  await sleep(1100);   // a whole tick of the start clock between that daemon's start and the open
  setMode('open', 'fail-after-daemon');
  const r = await start(kk, p.id);
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, older: c0.pid, aliveAfter: alive(c0.pid), launched: launches().length - n0, openLeft: rec.openLeft, journal: journalOf(`"Before ${tag}"`) };
  kk.shutdown();
  return out;
};
const D = await before(K, 'd');
ok(D.thrown === 'launch_failed' && D.launched === 0 && D.aliveAfter === true && verdictOf(!!D.openLeft && D.openLeft.what === 'found') && /not proven this start's .* left as found/.test(D.journal.join(' ')),
  '(d) a daemon born BEFORE the open, in that folder: not proven this start\'s — left running, said as found', D);
const noStart = await before(copyOf('no-start-check', [["O.namespaceVerdict([a], { runDir, recStart: openAt, tableRead: true })", "O.namespaceVerdict([a], { runDir, recStart: null, tableRead: true })   /* RED: no start check */", 'the start check']]), 'rd');
ok(noStart.aliveAfter === false, 'RED (a copy without the start check) — the older daemon is ENDED as this start\'s; the (d) leg is red on it', noStart);

// ── LAW 1: the proof's window is closed by the start's own lock ──
console.log('— LAW 1: a second start pressed during the cleanup never has its daemon ended');
const law1 = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'slow'); setMode('slow-ms', 900);
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Lock ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const first = start(kk, p.id);
  await sleep(250);   // the first start's cleanup is asking now
  setMode('open', 'ok'); setMode('info', null);
  const second = await start(kk, p.id);
  const pid2 = second.thrown ? null : ((recOf(kk, p.id) || {}).pid || null);   // the daemon the second start runs on, if it ran
  await first;
  await sleep(1200);   // anything the first start still does, done
  for (const l of launches().slice(n0)) hold(l.pid);
  const out = { second: second.thrown ? second.thrown.code : 'started', pid2, secondAlive: pid2 ? alive(pid2) : null, launches: launches().slice(n0).map((x) => ({ pid: x.pid, alive: alive(x.pid) })) };
  kk.shutdown();
  return out;
};
const L1 = await law1(K, 'l1');
ok(L1.second === 'launch_failed' && verdictOf(L1.launches[0] && L1.launches[0].alive === false), 'LAW 1: the cleanup runs INSIDE the start\'s own lock — a second start pressed during it waits for that start and shares its answer (it never opens beside it), and the failed start\'s own daemon is ended', L1);
const outLock = await law1(copyOf('outside-lock', [[NAMED_CALL, "        failedOpen(rec, { ns, dir: p.dir, runDir: runDirN, openAt: openAtN, prev: prevRec, label: `${profileId} \"${p.label}\"` });   /* RED: the cleanup outside the lock */\n        if (lr)", 'the named start\'s cleanup in the lock']]), 'rl1');
ok(outLock.second === 'started' && outLock.secondAlive === false, 'RED (the cleanup outside the start\'s lock) — the second start runs beside it and ITS daemon is ended by the failed start\'s proof; the LAW 1 leg is red on it', outLock);

// ── LAW 2: a kept start never moves forward over a daemon not yet resolved ──
console.log('— LAW 2: two failed starts in a row: the record keeps the FIRST open\'s moment, and the Stop ends that daemon');
const law2 = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Twice ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r1 = await start(kk, p.id);
  const first = launches().slice(n0)[0] || null; if (first) hold(first.pid);
  const kept1 = (recOf(kk, p.id) || {}).starttime;
  await sleep(1100);   // a whole tick of the start clock before the second open
  const r2 = await start(kk, p.id);
  const kept2 = (recOf(kk, p.id) || {}).starttime;
  setMode('info', null);   // the first daemon answers only now
  try { await kk.stop(p.id, { why: 'user' }); } catch { }
  const out = { r1: r1.thrown && r1.thrown.code, r2: r2.thrown && r2.thrown.code, daemon: first && first.pid, kept1: kept1 == null ? null : String(kept1), kept2: kept2 == null ? null : String(kept2), goneAfterStop: first ? await waitGone(first.pid, 3000) : null };
  kk.shutdown();
  return out;
};
const L2 = await law2(K, 'l2');
ok(L2.r1 === 'launch_failed' && L2.r2 === 'launch_failed' && L2.kept1 != null && L2.kept2 === L2.kept1 && verdictOf(L2.goneAfterStop === true), 'LAW 2: two failures in a row, the first daemon silent: the record keeps the FIRST open\'s moment (never moved forward over a daemon not resolved), and the person\'s Stop ends that daemon once it answers', L2);
const over = await law2(copyOf('moment-over', [["      rec.starttime = earlier != null && (openAt == null || earlier < openAt) ? earlier : openAt;\n", "      rec.starttime = openAt;   /* RED: the moment overwritten */\n", 'the earlier moment']]), 'rl2');
ok(over.goneAfterStop === false, 'RED (the moment overwritten) — the daemon is older than its record: no Stop proves it, it stands; the LAW 2 leg is red on it', over);

// ── LAW 3: the row's words per case and kind (the panel model's own line), no number ──
console.log('— LAW 3: the row\'s clause for each case and each kind');
{
  const PM = await import('../src/lib/browser-panel-model.js');
  const w = { t: (s) => s };
  const line = (openLeft) => (PM.stateLines({}, { openLeft, w }).find((l) => l.key === 'open-left') || {}).text || '';
  const cases = { endedN: line({ what: 'ended', kind: 'named' }), silentN: line({ what: 'silent', kind: 'named' }), silentC: line({ what: 'silent', kind: 'conversation' }), foundN: line({ what: 'found', kind: 'named' }), none: line(null) };
  ok(/was ended/.test(cases.endedN) && /the next Stop ends it once it answers/.test(cases.silentN) && /ends by itself when idle, or this conversation's next start takes it over/.test(cases.silentC) && /not opened by this start — left as found/.test(cases.foundN) && cases.none === '' && verdictOf(!Object.values(cases).some((x) => /\d{2,}/.test(x))),
    'LAW 3: the row says what is true for each case and kind — ended; not answered (named: the next Stop ends it; a conversation\'s own: it ends by itself when idle, or the next start takes it over); found and left — and names no number', cases);
}

// ── LAW 4: the failure's answer is bounded ──
console.log('— LAW 4: a driver that answers late: the failed start is answered within its bound');
{
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'slow'); setMode('slow-ms', 3500);
  const kk = mk(K, 'l4'); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Late l4' }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  try { fs.unlinkSync(path.join(ST, 'slow-answered')); } catch { /* none */ }
  const r = await start(kk, p.id);
  const answeredFirst = !fs.existsSync(path.join(ST, 'slow-answered'));   // the failure answered BEFORE the driver's late answer came
  for (const l of launches().slice(n0)) hold(l.pid);
  const rec = recOf(kk, p.id) || {};
  ok(r.thrown && r.thrown.code === 'launch_failed' && answeredFirst && verdictOf(!!rec.openLeft && rec.openLeft.what === 'silent' && journalOf('"Late l4"').length === 1), 'LAW 4: a driver whose answer comes late — the failure is answered at its own bound, BEFORE that answer comes (never waits for it; a late answer is never acted on), said once', { answeredFirst, openLeft: rec.openLeft, journal: journalOf('"Late l4"') });
  await until(() => fs.existsSync(path.join(ST, 'slow-answered')), 8000);   // the late ask's own child, done
  kk.shutdown();
}

for (const r of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 6, label: 'B-d62d ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
endOwn();
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
