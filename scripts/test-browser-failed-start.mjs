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
//   LAW 3: the row's clause READ THROUGH THE KEEPER's OWN ROWS (list() for a named profile, ephemerals() for a conversation's own) by
//          the panel's one reader (browser-trace-view.js openLeftLineOf) — RED: a row without the field (主开发 r10204, the must); the
//          words per case and kind in en, zh and ja are the fast suite's (test-browser-panel-model);
//   LAW 4: a silent driver: the failure is answered within the bound and said once — RED: the ask not raced.
// 主开发 r10204 (the follow): the start's moment UNREAD (nothing asked, nothing ended, nothing kept: the Stop ends nothing it cannot
// prove), a clock that DISAGREES (an uptime earlier than the hub's own start), the moment in WHOLE ticks, the two NOT-ACTIVE sites (a
// named start's, a conversation's launched road), a record that never pairs a pid with another moment's start — each with its red.
// 主开发 r10382 (the second follow — NOTHING IS SAID THAT WAS NOT READ): the named row's leg gets its red; «another folder» only when a
// folder was compared and the ended row's browser said as the journal says (PURE, the keeper's openLeftFor); a process table that
// ANSWERS with no row for the driver process (its browser NOT FOUND) and one that never answers (NOT READ), on the journal and the row;
// law 2's inheritance when the second start's moment is unread — each with its red. (The page leg of the redraw: takeover-queue-ui ⑧.)
// 主开发 r15352 (THE LATE BROWSER): the start after such a failure ends that daemon first, by the same proof, and only then launches; a start that is
// refused keeps the folder and the moment for the Stop; a Stop that found nothing left takes the row's clause away; and once that daemon is gone
// its folder and moment leave the record too (`settled`) — each with its red.
// 主开发 r15357 (b): a start pressed while the profile's stop is on its way waits for it, on this computer as on a paired machine — with its red.
// FENCES: every folder under this run's scratch root; what it started (the stand-in's daemons) is ended by identity at the end.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf, checker } from './lib/check.mjs';
import { createHeld, endHeld, socketPlaces } from './lib/keeper-record-ends.mjs';

const require = createRequire(import.meta.url);
const K = require('../src/server/browser-keeper.js');
const ATL = require('../src/server/browser-attach-launch.js');
const LIMITS = require('../src/keeper-limits.js');
const BE = require('../src/server/browser-env.js');
const BF = require('../src/browser-facts.js');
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
// fails) or «ok»; `info` = «answer» (default), «refuse» (an answer that is not one: exit 1), «slow» (it answers after a while) or
// «inactive-once» (the first ask after an open answers active:false — the not-active sites); `daemon` = «fresh» (an open never reuses
// a running daemon: a second start's own, 主开发 r10204 (12)); `version` = what it answers to --version (0.38.1 by default: too old for the
// attach road).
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
const daemon = () => { let s = read(); if (s && alive(s.pid) && mode('daemon') !== 'fresh') return s; const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid }; write(s); fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(runDir + '/' + sess + '.sock', ''); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, sess, pid: c.pid, runDir }) + '\\n'); return s; };
if (a === '--version') { console.log('agent-browser ' + (mode('version') || '0.38.1')); process.exit(0); }
if (a === 'session' && b === 'info') {
  const m = mode('info');
  if (m === 'inactive-once' && fs.existsSync(path.join(st, 'opened'))) { fs.unlinkSync(path.join(st, 'opened')); const s0 = read(); out({ success: true, data: { active: false, pid: s0 && alive(s0.pid) ? s0.pid : null, namespace: ns, session: sess, socketDir: runDir } }); process.exit(0); }
  if (m === 'refuse') { out({ success: false, error: 'fake: the session did not answer' }); process.exit(1); }
  if (m === 'slow') { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(mode('slow-ms')) || 800); fs.writeFileSync(path.join(st, 'slow-answered'), String(Date.now())); }
  const s = read(), act = !!(s && alive(s.pid));
  out({ success: true, data: { active: act, pid: act ? s.pid : null, namespace: ns, session: sess, socketDir: runDir } }); process.exit(0);
}
if (a === 'open') { daemon(); if (mode('info') === 'inactive-once') fs.writeFileSync(path.join(st, 'opened'), '1'); if (mode('open') === 'fail-after-daemon') { out({ success: false, error: 'fake agent-browser: Chrome exited before its DevTools answered' }); process.exit(1); } out({ success: true, data: { ok: true } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { out({ success: false, error: 'fake: no DevTools here' }); process.exit(1); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const setMode = (n, v) => { if (v == null) { try { fs.unlinkSync(path.join(ST, n)); } catch { } } else fs.writeFileSync(path.join(ST, n), String(v)); };
const callsNow = () => { try { return fs.readFileSync(path.join(ST, 'calls.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const launches = () => { try { return fs.readFileSync(path.join(ST, 'launches.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const startOf = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
// 主开发 r13907 (record 4357's law): the suite's ONE named bound for a process's end. A process this suite ended is read gone by
// this wait, a fact — never by one alive() read at once: a child of the suite's own that was killed stands as a ZOMBIE that
// kill(pid, 0) still sees until node reaps it (pick 6's hosted first try read «ended» and «alive» together that way)
const GONE_MS = 3000;
const waitGone = (pid) => until(() => !alive(pid), GONE_MS);
const stands = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return !/^[ZX]/.test(t.slice(t.lastIndexOf(')') + 2)); } catch { return false; } };   // …and read STANDING by its state: a killed child not yet reaped does not stand
// what this run started, HELD by its own identity (pid + start) — ended at the end by that identity (B-1279's shared end), nothing else
const held = createHeld();
const hold = (pid) => { const id = Number.isInteger(pid) ? held.proc.idOf(pid) : null; if (id) held.add(id, 'a stand-in daemon', 'this run'); };
const endOwn = () => { for (const l of launches()) hold(l.pid); return endHeld(held); };

const lines = [];
const log = { log: (...a) => lines.push(a.join(' ')), warn: (...a) => lines.push('WARN ' + a.join(' ')), error: (...a) => lines.push('ERROR ' + a.join(' ')) };
const KEY = 'bk-0000d62d';
const TV = await import('../src/lib/browser-trace-view.js');   // the panel's ONE reader of the clause (both rows)
const rowLine = (row) => { try { const l = TV.openLeftLineOf(row); return l ? l.text : null; } catch (e) { return 'threw ' + String(e && e.message); } };
const mk = (Kmod, tag, extra = {}) => {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  return Kmod.create({ ...extra, dataDir: D, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => true,
    getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set([KEY]), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, now: () => Date.now(), tickMs: extra.tickMs || 3600e3, install: false });
};
/** row B-5a6d: an older driver of VibeSpace's OWN, started outside its opens: the launch file it runs with is of this keeper's data folder (one without it is not proven, and a start refuses: test-browser-driver-proof) */
const olderOwn = (tag) => { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { ...process.env, AGENT_BROWSER_CONFIG: path.join(ROOT, 'data-' + tag, 'browser-env', 'earlier.json') } }); c.unref(); hold(c.pid); return c; };
const start = async (kk, id) => { try { return { st: await kk.start(id), thrown: null }; } catch (e) { return { st: null, thrown: { code: (e && e.code) || null, message: String((e && e.message) || e) } }; } };
const fresh = () => { for (const n of ['open', 'info', 'slow-ms', 'daemon', 'opened', 'version']) setMode(n, null); for (const n of fs.readdirSync(ST)) if (n.endsWith('.json')) { try { fs.unlinkSync(path.join(ST, n)); } catch { } } };
const recOf = (kk, id) => (kk._reg().browsers || {})[id] || null;
const journalOf = (id) => lines.filter((l) => l.includes(id) && /a failed start —/.test(l));   // B-ae8c: the journal names a profile by its id (never its label); each scene's id is its own (4 random bytes)

// the keeper's source, for its copies (the reds)
const kSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
const MC = mutantCopies('failed-start', REPO);
const copyOf = (tag, edits) => { let t = kSrc; for (const [from, to, what, n] of edits) t = n ? anchored(t, from, to, what, { count: n }) : anchored(t, from, to, what); return MC.load('src/server/browser-keeper.js', t, tag); };
// 主开发 r15745: the sweep's own law, taken out where a red shows what a folder with no moment would let a Stop end
const LAW = 'if ((cfg || noMoment || bare) && here !== true) {', BY_FOLDER = [LAW, 'if (cfg && here !== true) {   /* RED: the folder alone is taken for a proof */', 'what proves a driver of that folder'];
const NAMED_CALL = "        await failedOpen(rec, { ns, dir: p.dir, runDir: runDirN, openAt: openAtN, prev: prevRec, subject: `${profileId}` });   // 主开发 r9685 (row B-d62d): inside this start's lock\n        if (lr)";

// ── (a) a NAMED start: proven and ended ──
console.log('— (a) a named start whose open fails after its daemon started: that daemon is proven and ended');
const namedFail = async (Kmod, tag, extra = {}) => {
  fresh(); setMode('open', 'fail-after-daemon');
  const kk = mk(Kmod, tag, extra); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Failed ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r = await start(kk, p.id);
  const l = launches().slice(n0).find((x) => x.ns === `vs-${p.id}`) || launches().slice(n0)[0] || null; if (l) hold(l.pid);
  const gone = l ? await waitGone(l.pid) : null;
  const rec = recOf(kk, p.id);
  let row = null; try { row = rowLine((kk.list().browsers || {})[p.id]); } catch (e) { row = 'threw ' + String(e && e.message); }   // what the named row draws (list(), the panel's own read)
  const out = { thrown: r.thrown, daemon: l && l.pid, gone, openLeft: rec && rec.openLeft, lastError: rec && rec.lastError, journal: journalOf(p.id), row };
  kk.shutdown();
  return out;
};
const A = await namedFail(K, 'a');
ok(gateOf(A.thrown && A.thrown.code === 'launch_failed') && gateOf(A.daemon) && A.gone === true && A.openLeft && A.openLeft.what === 'ended' && A.openLeft.kind === 'named' && verdictOf(/^the browser did not start: fake agent-browser: Chrome exited/.test(String(A.lastError))),
  '(a) a NAMED start: the daemon its own open started is proven (answered, active, its run folder, born at or after the open) and ended by identity; the driver\'s own sentence stays first, the row\'s clause says it ended', A);
ok(/was ended/.test(String(A.row)), 'LAW 3 (主开发 r10204): the NAMED row\'s clause read through the keeper\'s own list() by the panel\'s one reader — «ended»', A.row);
ok(A.journal.length === 1 && /the driver process its own open started was ended/.test(A.journal[0]), 'LAW 4: said ONCE in the journal', A.journal);
const namedNoClause = await namedFail(copyOf('named-row-no-clause', [["    { const ol = openLeftFor(out, { eph, runDir, at: now() }); if (ol) rec.openLeft = ol; }\n", "    { const ol = openLeftFor(out, { eph, runDir, at: now() }); if (ol && eph) rec.openLeft = ol; }   /* RED: the named row gets no clause */\n", 'the named row\'s clause']]), 'rna');
ok(namedNoClause.gone === true && namedNoClause.row == null, 'RED (主开发 r10382 (7): the named row without its clause) — the daemon is ended, but the named row says nothing of it; the named LAW 3 leg is red on it', namedNoClause);
const relA = await namedFail(copyOf('release-a', [[NAMED_CALL, "        if (lr)", 'the named start\'s cleanup']]), 'ra');
ok(relA.gone === false, 'RED (the release: no cleanup after a failed open) — the daemon its open started STANDS; the (a) leg is red on it', relA);

// ── (b) a CONVERSATION's own start: proven and ended ──
console.log('— (b) a conversation\'s own start whose open fails after its daemon started');
const ephFail = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon');
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const be = BE.create({ dataDir: path.join(ROOT, 'env-' + tag), homeDir: HOME, serverSetting: () => undefined, log });
  const env = await be.envFor({ browserKey: KEY, cwd: HOME });
  const n0 = launches().length;
  let thrown = null; try { await kk.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-d62d-' + tag, envPairs: env.pairs, sessionName: 'd62d ' + tag, variant: env.variant }); } catch (e) { thrown = { code: e && e.code, message: String(e && e.message) }; }
  const l = launches().slice(n0)[0] || null; if (l) hold(l.pid);
  const gone = l ? await waitGone(l.pid) : null;
  const rec = Object.values(kk._reg().browsers || {}).find((x) => x && x.state === 'failed') || null;
  const row = rowLine(kk.ephemeralFor(KEY));   // what the conversation's own row draws (the keeper's ephemerals() row)
  const out = { thrown, daemon: l && l.pid, gone, openLeft: rec && rec.openLeft, row, stamp: rec ? rec.webmcpOff ?? null : 'no failed record' };
  kk.shutdown();
  return out;
};
const Bx = await ephFail(K, 'b');
ok(gateOf(Bx.thrown) && gateOf(Bx.daemon) && Bx.gone === true && verdictOf(!!Bx.openLeft && Bx.openLeft.what === 'ended' && Bx.openLeft.kind === 'conversation'), '(b) a CONVERSATION\'s own start: the daemon its own open started is proven and ended; its row says so', Bx);
ok(/was ended/.test(String(Bx.row)), 'LAW 3 (主开发 r10204, THE MUST): the CONVERSATION\'s own row carries the clause — read through the keeper\'s ephemerals() row by the panel\'s one reader, «ended»', Bx.row);
const noField = await ephFail(copyOf('row-no-clause', [["        openLeft: b && b.state === 'failed' && b.openLeft && typeof b.openLeft === 'object' ? { ...b.openLeft } : null,", '        openLeft: null,   /* RED: the row without the clause */', 'the conversation row\'s clause']]), 'rbf');
ok(noField.gone === true && noField.row == null, 'RED (the conversation\'s row without the field — the unit as lined) — the daemon is ended, but the row says nothing of it; the LAW 3 leg is red on it', noField);
const relB = await ephFail(copyOf('release-b', [["          await failedOpen(rec, { eph: true, ns: null, extraEnv: env0, runDir: runDirE, openAt: openAtE, prev, subject: `ephemeral ${profileId}` });   // 主开发 r9685 (row B-d62d): inside this start's lock\n", '', 'the conversation start\'s cleanup']]), 'rb');
ok(relB.gone === false, 'RED (the release) — the conversation\'s daemon STANDS; the (b) leg is red on it', relB);
// row B-4112 (主开发 r15036): the launch's WebMCP stamp goes with the process it was written for — a start that failed has none
ok(gateOf(Bx.thrown) && verdictOf(Bx.stamp === null), 'B-4112: a failed start\'s record keeps no WebMCP stamp — a process it may name is not proven this start\'s, and the pair laid on it would start its browser again', { stamp: Bx.stamp });
ok(gateOf(relB.thrown) && relB.stamp === true, 'B-4112 RED (the copy with no cleanup after a failed open, above): the failed record still says its browser was launched with the pair — the leg above is red on it', { stamp: relB.stamp });

// ── (c) + (e) the daemon does not answer: nothing ended, the fields kept; the person's next Stop ends it ──
console.log('— (c) a daemon that does not answer: nothing ended, the record keeps its run folder and the open\'s moment; (e) the next Stop ends it');
const driverRow = (d, sess, tag, { theirs = false, ns = sess, own = false } = {}) => ({ pid: d.pid, ppid: 1, starttime: Number(startOf(d.pid)), startedAt: Date.now(), argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_SESSION: sess, AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_CONFIG: path.join(ROOT, theirs ? 'data-the-original' : 'data-' + tag, 'browser-env', own ? `machine-${sess.slice(3)}.json` : 'machine.json') } });   // its launch config is this data folder's, or (`theirs`) that of the folder this one was copied from; own: the profile's own file, as the keeper's launch names it; ns: a conversation's session in that profile's folder
const silent = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse'); let table = null;
  const kk = mk(Kmod, tag, { daemonTable: async () => table || BF.daemonRows() }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Silent ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r = await start(kk, p.id);
  const l = launches().slice(n0)[0] || null; if (l) hold(l.pid);
  await sleep(300);
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, daemon: l && l.pid, aliveAfter: l ? alive(l.pid) : null, runDir: l && l.runDir, kept: { socketDir: rec.socketDir || null, starttime: rec.starttime == null ? null : String(rec.starttime), unresolved: !!rec.openUnresolved, pid: rec.pid || null }, daemonStart: l ? startOf(l.pid) : null, openLeft: rec.openLeft };
  setMode('info', null); if (l) table = [driverRow(l, l.sess, tag, { own: true })];   // it answers now, and is read as what a driver of this start is: with the launch file the start handed it (row B-3f56: one that names none is left)
  let stopErr = null; try { await kk.stop(p.id, { why: 'user' }); } catch (e) { stopErr = String(e && e.message); }
  out.goneAfterStop = l ? await waitGone(l.pid) : null; out.stopErr = stopErr;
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
const before = async (Kmod, tag, { gone = false } = {}) => {   // gone: its red reads the older daemon's END, by the wait
  fresh();
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Before ' + tag }, { owner: { kind: 'instance', id: null } });
  // the older daemon: started by the stand-in's own open (it succeeds), its record then forgotten by a second keeper over the same name
  setMode('open', 'ok');
  const n0 = launches().length;
  const c0 = olderOwn(tag);
  const sess = `vs-${p.id}`, runDir = `${HOME}/.agent-browser/namespaces/${sess}/run`;
  fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(`${runDir}/${sess}.sock`, '');
  fs.writeFileSync(path.join(ST, `${sess}.${sess}.json`), JSON.stringify({ pid: c0.pid }));
  await sleep(1100);   // a whole tick of the start clock between that daemon's start and the open
  setMode('open', 'fail-after-daemon');
  const r = await start(kk, p.id);
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, older: c0.pid, aliveAfter: gone ? !(await waitGone(c0.pid)) : alive(c0.pid), launched: launches().length - n0, openLeft: rec.openLeft, journal: journalOf(p.id) };
  kk.shutdown();
  return out;
};
const D = await before(K, 'd');
ok(D.thrown === 'launch_failed' && D.launched === 0 && D.aliveAfter === true && verdictOf(!!D.openLeft && D.openLeft.what === 'found') && /not proven this start's .* left as found/.test(D.journal.join(' ')),
  '(d) a daemon born BEFORE the open, in that folder: not proven this start\'s — left running, said as found', D);
const noStart = await before(copyOf('no-start-check', [["O.namespaceVerdict([a], { runDir, recStart: openAt, tableRead: true })", "O.namespaceVerdict([a], { runDir, recStart: null, tableRead: true })   /* RED: no start check */", 'the start check']]), 'rd', { gone: true });
ok(noStart.aliveAfter === false, 'RED (a copy without the start check) — the older daemon is ENDED as this start\'s; the (d) leg is red on it', noStart);

// ── LAW 1: the proof's window is closed by the start's own lock ──
console.log('— LAW 1: a second start pressed during the cleanup never has its daemon ended');
const law1 = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'slow'); setMode('slow-ms', 1200);   // well under the ask's own bound of two seconds (the stand-in starts and answers in it, on a loaded machine too), and long enough for the red's second start to open meanwhile (row B-5a6d: it asks one question more before it opens)
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Lock ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length, c0 = callsNow().length;
  const first = start(kk, p.id);
  // 主开发 r10204 (11): wait on the FACT — the first start's own cleanup is asking (a «session info» after its «open»), never a fixed sleep
  const asking = await until(() => { const cs = callsNow().slice(c0); const o = cs.findIndex((c) => String(c.verb).split(' ')[0] === 'open' /* the stand-in logs «open <url>» */); return o >= 0 && cs.slice(o + 1).some((c) => c.verb === 'session info'); }, 8000, 10);
  // (12): the second start's open gets a daemon of its OWN (the stand-in spawns afresh) — the red then shows the failed start's proof
  // ending the second start's own daemon, never a daemon the two share
  setMode('open', 'ok'); setMode('info', null); setMode('daemon', 'fresh');
  const second = await start(kk, p.id);
  const pid2 = second.thrown ? null : ((recOf(kk, p.id) || {}).pid || null);   // the daemon the second start runs on, if it ran
  await first;
  for (const l of launches().slice(n0)) hold(l.pid);
  // 主开发 r13907: the two ENDS this leg judges (the first start's daemon in LAW 1, the second start's in its red) are read by the
  // suite's wait under GONE_MS, a fact — never alive() once after a fixed 1200 ms
  const ls = launches().slice(n0), firstGone = ls[0] ? await waitGone(ls[0].pid) : null;
  const out = { asking, second: second.thrown ? second.thrown.code : 'started', pid2, secondAlive: pid2 ? !(await waitGone(pid2)) : null, launches: ls.map((x, i) => ({ pid: x.pid, alive: i === 0 ? !firstGone : alive(x.pid) })) };
  kk.shutdown();
  return out;
};
const L1 = await law1(K, 'l1');
ok(gateOf(L1.asking) && L1.second === 'launch_failed' && verdictOf(L1.launches[0] && L1.launches[0].alive === false), 'LAW 1: the cleanup runs INSIDE the start\'s own lock — a second start pressed during it waits for that start and shares its answer (it never opens beside it), and the failed start\'s own daemon is ended', L1);
const outLock = await law1(copyOf('outside-lock', [[NAMED_CALL, "        failedOpen(rec, { ns, dir: p.dir, runDir: runDirN, openAt: openAtN, prev: prevRec, subject: `${profileId}` });   /* RED: the cleanup outside the lock */\n        if (lr)", 'the named start\'s cleanup in the lock']]), 'rl1');
ok(outLock.asking === true && outLock.second === 'started' && !!outLock.pid2 && outLock.pid2 !== (outLock.launches[0] || {}).pid && outLock.secondAlive === false, 'RED (the cleanup outside the start\'s lock) — the second start runs beside it on a daemon of ITS OWN, and that daemon is ended by the failed start\'s proof; the LAW 1 leg is red on it', outLock);

// ── LAW 2: a kept start never moves forward over a daemon not yet resolved ──
console.log('— LAW 2: two failed starts in a row: the record keeps the FIRST open\'s moment, and the Stop ends that daemon');
// r15352: a start looks for the silent driver in the PROCESS TABLE before it launches (a socket file with no process behind it is no driver), so
// a scene whose driver is silent across two starts names it there, as the real driver stands in it; the stand-in's `sleep` does not by itself
const law2 = async (Kmod, tag, { hubEnded = false } = {}) => {   // hubEnded: the start between the two was cut by the hub's own end, whose next start writes «stopped» (r15352: the mark rides that record too)
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  let table = [];
  const kk = mk(Kmod, tag, { daemonTable: async () => table }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Twice ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r1 = await start(kk, p.id);
  const first = launches().slice(n0)[0] || null; if (first) { hold(first.pid); table = [driverRow(first, `vs-${p.id}`, tag)]; }
  const kept1 = (recOf(kk, p.id) || {}).starttime;
  if (hubEnded) (recOf(kk, p.id) || {}).state = 'stopped';
  await sleep(1100);   // a whole tick of the start clock before the second open
  const r2 = await start(kk, p.id);
  const kept2 = (recOf(kk, p.id) || {}).starttime;
  setMode('info', null);   // the first daemon answers only now
  try { await kk.stop(p.id, { why: 'user' }); } catch { }
  const out = { r1: r1.thrown && r1.thrown.code, r2: r2.thrown && r2.thrown.code, daemon: first && first.pid, kept1: kept1 == null ? null : String(kept1), kept2: kept2 == null ? null : String(kept2), goneAfterStop: first ? await waitGone(first.pid) : null };
  kk.shutdown();
  return out;
};
const L2 = await law2(K, 'l2');
ok(L2.r1 === 'launch_failed' && L2.r2 === 'launch_failed' && L2.kept1 != null && L2.kept2 === L2.kept1 && verdictOf(L2.goneAfterStop === true), 'LAW 2: two failures in a row, the first daemon silent: the record keeps the FIRST open\'s moment (never moved forward over a daemon not resolved), and the person\'s Stop ends that daemon once it answers', L2);
const over = await law2(copyOf('moment-over', [["      rec.starttime = bare ? null : earlier != null && (openAt == null || earlier < openAt) ? earlier : openAt;\n", "      rec.starttime = openAt;   /* RED: the moment overwritten */\n", 'the earlier moment']]), 'rl2');
ok(over.goneAfterStop === false, 'RED (the moment overwritten) — the daemon is older than its record: no Stop proves it, it stands; the LAW 2 leg is red on it', over);
const L2h = await law2(K, 'l2h', { hubEnded: true });
ok(L2h.kept1 != null && L2h.kept2 === L2h.kept1 && verdictOf(L2h.goneAfterStop === true), 'LAW 2, r15352: the same where VibeSpace itself ended between the two (the record reads «stopped» and carries the mark): the FIRST open\'s moment is kept, and the Stop ends that daemon', L2h);
const byState = await law2(copyOf('moment-by-state', [["const earlier = prev && prev.openUnresolved", "const earlier = prev && prev.state === 'failed' && prev.openUnresolved", 'the mark, not the state']]), 'rl2h', { hubEnded: true });   // stale-pins: kept — the red's planted form is the line r15352 replaced
ok(byState.goneAfterStop === false, 'RED (the earlier moment read off a «failed» record alone) — it is lost over the hub\'s end, and no Stop proves the daemon', byState);

// ── LAW 3's words per case and kind, in en, zh and ja: the fast suite test-browser-panel-model (主开发 r10204 (14)); the rows above ──

// ── LAW 4: the failure's answer is bounded ──
console.log('— LAW 4: a driver that answers late: the failed start is answered within its bound');
const law4 = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'slow'); setMode('slow-ms', 3500);
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Late ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  try { fs.unlinkSync(path.join(ST, 'slow-answered')); } catch { /* none */ }
  const r = await start(kk, p.id);
  const answeredFirst = !fs.existsSync(path.join(ST, 'slow-answered'));   // the failure answered BEFORE the driver's late answer came
  for (const l of launches().slice(n0)) hold(l.pid);
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, answeredFirst, openLeft: rec.openLeft, journal: journalOf(p.id) };
  await until(() => fs.existsSync(path.join(ST, 'slow-answered')), 8000);   // the late ask's own child, done
  kk.shutdown();
  return out;
};
const L4 = await law4(K, 'l4');
ok(L4.thrown === 'launch_failed' && L4.answeredFirst && verdictOf(!!L4.openLeft && L4.openLeft.what === 'silent' && L4.journal.length === 1), 'LAW 4: a driver whose answer comes late — the failure is answered at its own bound, BEFORE that answer comes (never waits for it; a late answer is never acted on), said once', L4);
const noRace = await law4(copyOf('ask-not-raced', [['      const a = await Promise.race([ask, late]).finally(() => clearTimeout(timer));', '      const a = await ask; clearTimeout(timer);   /* RED: the ask not raced */', 'the ask\'s race']]), 'rl4');
ok(noRace.answeredFirst === false, 'RED (the ask not raced against its bound — 主开发 r10204 (9)) — the failure waits for the driver\'s late answer; the LAW 4 leg is red on it', noRace);

// ── 主开发 r10204 (13): THE NOT-ACTIVE SITES — the open answers, the daemon then does not report itself active ──
console.log('— (13) the not-active sites: a named start\'s, a conversation\'s launched road');
const namedInactive = async (Kmod, tag) => {
  fresh(); setMode('open', 'ok'); setMode('info', 'inactive-once');
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Inactive ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r = await start(kk, p.id);
  const l = launches().slice(n0)[0] || null; if (l) hold(l.pid);
  const gone = l ? await waitGone(l.pid) : null;
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, daemon: l && l.pid, gone, openLeft: rec.openLeft, lastError: rec.lastError };
  kk.shutdown();
  return out;
};
const NI = await namedInactive(K, 'ni');
ok(NI.thrown === 'launch_failed' && gateOf(NI.daemon) && NI.gone === true && verdictOf(!!NI.openLeft && NI.openLeft.what === 'ended' && NI.openLeft.kind === 'named'), '(13) a NAMED start whose daemon does not report itself active after its open: the daemon its open started is proven and ended there too', NI);
const relNI = await namedInactive(copyOf('release-named-inactive', [["        await failedOpen(rec, { ns, dir: p.dir, runDir: runDirN, openAt: openAtN, prev: prevRec, subject: `${profileId}` });   // 主开发 r9685 (row B-d62d): inside this start's lock\n        rec.state = 'failed'; rec.endedAt = now(); rec.lastError = 'the daemon did not report itself active after open';\n", "        rec.state = 'failed'; rec.endedAt = now(); rec.lastError = 'the daemon did not report itself active after open';\n", 'the named not-active site\'s cleanup']]), 'rni');
ok(relNI.gone === false, 'RED (the release at the named not-active site) — the daemon STANDS; the (13) named leg is red on it', relNI);
const ephInactive = async (Kmod, tag) => {
  fresh(); setMode('open', 'ok'); setMode('info', 'inactive-once');
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const be = BE.create({ dataDir: path.join(ROOT, 'env-' + tag), homeDir: HOME, serverSetting: () => undefined, log });
  const env = await be.envFor({ browserKey: KEY, cwd: HOME });
  const n0 = launches().length;
  let thrown = null; try { await kk.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-d62d-' + tag, envPairs: env.pairs, sessionName: 'd62d ' + tag, variant: env.variant }); } catch (e) { thrown = { code: e && e.code, message: String(e && e.message) }; }
  const l = launches().slice(n0)[0] || null; if (l) hold(l.pid);
  const gone = l ? await waitGone(l.pid) : null;
  const out = { thrown, daemon: l && l.pid, gone, row: rowLine(kk.ephemeralFor(KEY)) };
  kk.shutdown();
  return out;
};
const EI = await ephInactive(K, 'ei');
ok(gateOf(EI.thrown) && gateOf(EI.daemon) && EI.gone === true && verdictOf(/was ended/.test(String(EI.row))), '(13) a CONVERSATION\'s launched road whose daemon does not report itself active: proven and ended; its row says so', EI);
const relEI = await ephInactive(copyOf('release-eph-inactive', [["        if (!adopted) await failedOpen(rec, { eph: true, ns: null, extraEnv: env0, runDir: runDirE, openAt: openAtE, prev, subject: `ephemeral ${profileId}` });   // 主开发 r9685 (row B-d62d): the launched road only\n", '', 'the conversation\'s not-active cleanup']]), 'rei');
ok(relEI.gone === false, 'RED (the release on the conversation\'s launched road) — the daemon STANDS; the (13) conversation leg is red on it', relEI);

// ── 主开发 r10204 (4): a record never pairs a pid with another moment's start ──
console.log('— (4) the named not-active site, its daemon born before the open: kept for the Stop with NO pid');
const pairLeg = async (Kmod, tag) => {
  fresh();
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Pair ' + tag }, { owner: { kind: 'instance', id: null } });
  const c0 = olderOwn(tag);
  const sess = `vs-${p.id}`, runDir = `${HOME}/.agent-browser/namespaces/${sess}/run`;
  fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(`${runDir}/${sess}.sock`, '');
  fs.writeFileSync(path.join(ST, `${sess}.${sess}.json`), JSON.stringify({ pid: c0.pid }));
  await sleep(1100);   // a second of wall clock between that daemon's start and the open (its start then reads before the open's moment)
  setMode('open', 'ok'); setMode('info', 'inactive-once');
  const r = await start(kk, p.id);
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, older: c0.pid, olderStart: startOf(c0.pid), aliveAfter: alive(c0.pid), pid: rec.pid == null ? null : rec.pid, starttime: rec.starttime == null ? null : String(rec.starttime), unresolved: !!rec.openUnresolved, openLeft: rec.openLeft };
  kk.shutdown();
  return out;
};
const PR = await pairLeg(K, 'pr');
ok(PR.thrown === 'launch_failed' && PR.aliveAfter === true && PR.unresolved && verdictOf(!!PR.openLeft && PR.openLeft.what === 'found') && PR.pid == null && PR.starttime != null && PR.starttime !== PR.olderStart,
  '(4) at the named not-active site, a daemon born BEFORE the open is left as found and the record keeps the open\'s moment for the Stop — naming NO pid (a number is never paired with another moment\'s start)', PR);
const paired = await pairLeg(copyOf('pid-paired', [['      rec.pid = null;\n      rec.openUnresolved = true;', '      rec.openUnresolved = true;   /* RED: the pid kept beside the moment */', 'the pid cleared']]), 'rpr');
ok(paired.pid === paired.older && paired.starttime !== paired.olderStart, 'RED (the pid kept) — the record pairs the older daemon\'s number with the open\'s moment; the (4) leg is red on it', paired);

// ── 主开发 r10204 (5): the open's moment NOT READ — nothing asked, nothing ended, nothing kept: the Stop ends nothing it cannot prove ──
console.log('— (5) the start\'s moment unread: never proven, nothing kept, the next Stop ends nothing of it');
const unreadLeg = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  const kk = mk(Kmod, tag, { uptimeRead: async () => { throw new Error('the uptime file could not be read (a stand-in)'); } }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Unread ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r = await start(kk, p.id);
  const l = launches().slice(n0)[0] || null; if (l) hold(l.pid);
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, daemon: l && l.pid, aliveAfterStart: l ? alive(l.pid) : null, kept: { socketDir: rec.socketDir || null, unresolved: !!rec.openUnresolved }, openLeft: rec.openLeft, journal: journalOf(p.id) };
  setMode('info', null);   // it answers now
  try { await kk.stop(p.id, { why: 'user' }); } catch { }
  out.aliveAfterStop = l ? !(await waitGone(l.pid)) : null;
  kk.shutdown();
  return out;
};
const UR = await unreadLeg(K, 'ur');
ok(UR.thrown === 'launch_failed' && UR.aliveAfterStart === true && UR.kept.socketDir == null && !UR.kept.unresolved && verdictOf(!!UR.openLeft && UR.openLeft.what === 'unread') && UR.journal.length === 1 && /nothing kept for the Stop/.test(UR.journal[0]) && UR.aliveAfterStop === true,
  '(5) the start\'s moment NOT READ: nothing asked, nothing ended, NOTHING kept for the Stop (no run folder, no moment), the row says it was left; the next Stop ends nothing it cannot prove — the daemon still runs', UR);
const unreadKeeps = await unreadLeg(copyOf('unread-keeps', [["    if (openAt == null) out = { what: 'unread' };\n    else {", "    if (false) out = { what: 'unread' };   /* RED: asked with no moment */\n    else {", 'the unread shortcut'], ['    if (!eph && openAt != null && (out.what', '    if (!eph && (out.what', 'the kept moment\'s guard'], BY_FOLDER]), 'rur');
ok(unreadKeeps.kept.socketDir != null && unreadKeeps.aliveAfterStop === false, 'RED (a folder kept with no moment — the unit as lined) — the next Stop proves the daemon with no birth bound and ENDS it; the (5) leg is red on it', unreadKeeps);

// ── 主开发 r10204 (6): ONE CLOCK — an uptime that reads earlier than this hub's own start is not a moment ──
console.log('— (6) the two clocks disagree (an uptime earlier than the hub\'s own start): never proven');
const clockLeg = async (Kmod, tag, { gone = false } = {}) => {   // gone: its red reads the older daemon's END, by the wait
  fresh();
  const kk = mk(Kmod, tag, { uptimeRead: async () => '1.00 1.00\n' }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Clock ' + tag }, { owner: { kind: 'instance', id: null } });
  const c0 = olderOwn(tag);
  const sess = `vs-${p.id}`, runDir = `${HOME}/.agent-browser/namespaces/${sess}/run`;
  fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(`${runDir}/${sess}.sock`, '');
  fs.writeFileSync(path.join(ST, `${sess}.${sess}.json`), JSON.stringify({ pid: c0.pid }));
  setMode('open', 'fail-after-daemon');
  const r = await start(kk, p.id);
  const rec = recOf(kk, p.id) || {};
  const out = { thrown: r.thrown && r.thrown.code, older: c0.pid, aliveAfter: gone ? !(await waitGone(c0.pid)) : alive(c0.pid), openLeft: rec.openLeft, said: lines.filter((x) => /the two clocks disagree/.test(x)).length };
  kk.shutdown();
  return out;
};
const CL = await clockLeg(K, 'cl');
ok(CL.thrown === 'launch_failed' && CL.aliveAfter === true && verdictOf(!!CL.openLeft && CL.openLeft.what === 'unread') && CL.said >= 1, '(6) an uptime that reads EARLIER than this hub\'s own start (an overlay, not the kernel\'s clock): no moment — the daemon in the run folder is never proven by it, and the disagreement is said', CL);
const noGuard = await clockLeg(copyOf('no-clock-guard', [['    if (ticks < own) {', '    if (false) {   /* RED: no clock guard */', 'the clock guard']])   /* r10382 (6): the guard after its own-start read */, 'rcl', { gone: true });
ok(noGuard.aliveAfter === false, 'RED (no clock guard) — the tiny moment proves the daemon born long before the open and ENDS it; the (6) leg is red on it', noGuard);

// ── 主开发 r10204 (3): the moment in WHOLE ticks — never a float floored one tick low ──
// PURE, through the keeper module's own reader (openMoment reads through it): small uptimes are where a float floored reads one tick low
// (at a machine's real uptime the product of the float rounds back to the whole tick, so a scene there cannot show the defect)
console.log('— (3) the open\'s moment in whole ticks');
{
  const W3 = { '4.35 1.00\n': 435, '0.29 0.00\n': 29, '1.15 0.00\n': 115, '12345.6 0.00\n': 1234560, '350735.47 234388.90\n': 35073547 };
  const got = Object.fromEntries(Object.keys(W3).map((k) => [k.trim(), K.uptimeTicksOf(k)]));
  ok(Object.entries(W3).every(([k, v]) => K.uptimeTicksOf(k) === v) && K.uptimeTicksOf('') === null && K.uptimeTicksOf('abc') === null, '(3) the open\'s moment in WHOLE ticks: /proc/uptime\'s seconds and hundredths read as integers (4.35 → 435, 0.29 → 29, 1.15 → 115), never a float floored', got);
  const floored = copyOf('float-floor', [["  const t = Number(m[1]) * 100 + Number(m[2].padEnd(2, '0'));", "  const t = Math.floor(Number(m[1] + '.' + m[2]) * 100);   /* RED: a float floored */", 'the whole ticks']]);
  const fgot = Object.fromEntries(Object.keys(W3).map((k) => [k.trim(), floored.uptimeTicksOf(k)]));
  ok(Object.entries(W3).some(([k, v]) => floored.uptimeTicksOf(k) === v - 1), 'RED (a float floored) — a moment reads one tick low (4.35 s → 434); the (3) leg is red on it', fgot);
}

// ── 主开发 r10382: NOTHING IS SAID THAT WAS NOT READ ──
// (2) and (4), PURE through the keeper module's own openLeftFor (failedOpen writes the row's clause through it): «another folder» only
// when a folder WAS compared; an ended driver process whose browser was not read, not found or not ended in time says so on the row
console.log('— r10382 (2) and (4): the row clause says only what was read');
{
  const OL = (out, o) => K.openLeftFor(out, { at: 1, ...o });
  const RD = '/run/x/namespaces/vs-bp-1/run';
  const cases = {
    otherCompared: OL({ what: 'found', ownFolder: false }, { runDir: RD }), noFolder: OL({ what: 'found', ownFolder: false }, { runDir: null }), own: OL({ what: 'found', ownFolder: true }, { runDir: RD }),
    endedRead: OL({ what: 'ended', chromeUnread: false, chromeNotFound: false, chromeLeft: 0 }, {}), endedUnread: OL({ what: 'ended', chromeUnread: true }, {}), endedNotFound: OL({ what: 'ended', chromeNotFound: true }, {}), endedLeft: OL({ what: 'ended', chromeLeft: 2 }, {}),
    none: OL({ what: 'none' }, {}), conv: OL({ what: 'silent' }, { eph: true }),
  };
  ok(cases.otherCompared.other === true && !cases.otherCompared.folderUnknown && cases.noFolder.folderUnknown === true && !cases.noFolder.other && !cases.own.other && !cases.own.folderUnknown
    && !cases.endedRead.browserLeft && cases.endedUnread.browserLeft === true && cases.endedNotFound.browserLeft === true && cases.endedLeft.browserLeft === true
    && cases.none === null && cases.conv.kind === 'conversation' && cases.otherCompared.kind === 'named',
    'r10382 (2) and (4): «another folder» only when this start\'s folder was KNOWN and compared (else the folder is said unknown); an ended driver process whose browser was not read, not found or not ended in time carries that onto the row; nothing for «none»', cases);
  const oldShape = copyOf('folder-not-compared', [["  if (out.what === 'found' && !out.ownFolder) { if (runDir) ol.other = true; else ol.folderUnknown = true; }", "  if (out.what === 'found' && !out.ownFolder) ol.other = true;   /* RED: «another folder» with no folder compared */", 'the folder compared']]);
  const r2 = oldShape.openLeftFor({ what: 'found', ownFolder: false }, { runDir: null, at: 1 });
  ok(r2.other === true, 'RED (the follow as lined: «another folder» said with no folder compared) — the (2) leg is red on it', r2);
}

// (3) + (4) THE SCENE: the process table ANSWERS but holds no row for the proven driver process — its browser NOT FOUND, never taken as none,
// in the journal and on the row; and (8)'s table that does not answer within the bound — NOT READ, on the row too
console.log('— r10382 (3) and (4): an answered table with no row for the driver process; a table that never answers');
const NF = await namedFail(K, 'nf', { daemonTable: async () => [] });
ok(gateOf(NF.daemon) && NF.gone === true && verdictOf(!!NF.openLeft && NF.openLeft.what === 'ended' && NF.openLeft.browserLeft === true) && NF.journal.length === 1 && /its Chrome was NOT FOUND/.test(NF.journal[0]) && /may still be standing$/.test(String(NF.row)),
  'r10382 (3): the table ANSWERED with no row for the proven driver process — it is ended, its browser said NOT FOUND in the journal (never taken as none) and, (4), on the named row', NF);
const nfNone = await namedFail(copyOf('not-found-as-none', [["chromeNotFound: tableRead && !row, chromeLeft };", "chromeNotFound: false, chromeLeft };   /* RED: an answered table with no row taken as none */", 'the not-found browser']]), 'rnf', { daemonTable: async () => [] });
ok(nfNone.journal.length === 1 && !/NOT FOUND/.test(nfNone.journal[0]) && /was ended$/.test(String(nfNone.row)), 'RED (the follow as lined: the answered table\'s missing row taken as none) — the journal and the row say only «ended»; the (3) leg is red on it', nfNone);
// a hub's own server holds its loop while a bound runs out, and the bound's timer is unref'd as a hub's timers are; this suite holds
// nothing else at this wait, so it stands in for the server (without it the loop empties and node ends the suite with the await unsettled)
const holdLoop = setInterval(() => { }, 1000);
const NR = await namedFail(K, 'nr', { daemonTable: () => new Promise(() => { }) }).finally(() => clearInterval(holdLoop));   // never answers: read within what is left of the bound, then NOT READ
ok(gateOf(NR.daemon) && NR.gone === true && NR.journal.length === 1 && /its Chrome was NOT READ/.test(NR.journal[0]) && /may still be standing$/.test(String(NR.row)),
  'r10204 (8) + r10382 (4): a table that does not answer within the bound — the driver process ended, its browser said NOT READ in the journal and on the named row', NR);
const endedOnly = await namedFail(copyOf('row-says-less', [["  if (out.what === 'ended' && (out.chromeUnread || out.chromeNotFound || out.chromeLeft)) ol.browserLeft = true;\n", '', 'the row\'s browser clause']]), 'rro', { daemonTable: async () => [] });
ok(/was ended$/.test(String(endedOnly.row)) && /NOT FOUND/.test(String(endedOnly.journal[0])), 'RED (the rows say less than the journal — the follow as lined) — the journal names the browser, the row says only «ended»; the (4) leg is red on it', endedOnly);

// (6) LAW 2's INHERITANCE when THIS start's moment is unread: the earlier failed start's kept folder and moment are carried, not lost
console.log('— r10382 (6): a second failed start whose moment is unread keeps the first one\'s folder and moment for the Stop');
const uptimeOnce = () => { let reads = 0; return async () => { reads++; if (reads >= 2) throw new Error('the uptime file could not be read (a stand-in, the second start)'); return fs.readFileSync('/proc/uptime', 'utf8'); }; };   // the first start's moment is read, the second's is not
const inherit = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  let table = [];
  const kk = mk(Kmod, tag, { daemonTable: async () => table, uptimeRead: uptimeOnce() });
  await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Inherit ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r1 = await start(kk, p.id);
  const first = launches().slice(n0)[0] || null; if (first) { hold(first.pid); table = [driverRow(first, `vs-${p.id}`, tag)]; }
  const kept1 = (recOf(kk, p.id) || {}).starttime;
  const r2 = await start(kk, p.id);
  for (const l of launches().slice(n0)) hold(l.pid);
  const rec2 = recOf(kk, p.id) || {};
  const out = { r1: r1.thrown && r1.thrown.code, r2: r2.thrown && r2.thrown.code, daemon: first && first.pid, kept1: kept1 == null ? null : String(kept1), kept2: rec2.starttime == null ? null : String(rec2.starttime), unresolved: !!rec2.openUnresolved, pid2: rec2.pid == null ? null : rec2.pid, what2: rec2.openLeft && rec2.openLeft.what };
  setMode('info', null);   // the first daemon answers only now
  try { await kk.stop(p.id, { why: 'user' }); } catch { }
  out.goneAfterStop = first ? await waitGone(first.pid) : null;
  kk.shutdown();
  return out;
};
const IH = await inherit(K, 'ih');
ok(IH.r1 === 'launch_failed' && IH.r2 === 'launch_failed' && IH.what2 === 'unread' && IH.kept1 != null && IH.kept2 === IH.kept1 && IH.unresolved && IH.pid2 == null && verdictOf(IH.goneAfterStop === true),
  'r10382 (6): the second start\'s moment UNREAD — it keeps nothing of its own, yet the first failed start\'s run folder and moment are carried as they are (no pid): the person\'s Stop ends that daemon once it answers', IH);
const lost = await inherit(copyOf('inheritance-lost', [["    if (!eph && openAt == null && prev && prev.openUnresolved", "    if (false && !eph && openAt == null && prev && prev.openUnresolved", 'the inheritance']]), 'rih');
ok(lost.goneAfterStop === false, 'RED (the follow as lined: the inheritance lost when this start\'s moment is unread) — no Stop reaches the first daemon, it stands; the (6) leg is red on it', lost);

// ── 主开发 r15352: THE LATE BROWSER. An open we stopped waiting for can still bring its browser up; the next start met it holding the folder and was
// refused, on a new record that had forgotten where to look, so no press ended it ──
console.log('— r15352: the next start ends what the failed one left, then launches; one that is refused keeps its folder and moment for the Stop');
const lockFolder = (dir) => {   // a browser VibeSpace did not start holds the profile's folder
  const c = spawn(process.execPath, ['-e', 'setInterval(() => { }, 1e6)', '--', `--user-data-dir=${dir}`], { detached: true, stdio: 'ignore' }); c.unref(); hold(c.pid);
  fs.mkdirSync(dir, { recursive: true }); fs.symlinkSync(`${os.hostname()}-${c.pid}`, path.join(dir, 'SingletonLock'));
};
const next = async (Kmod, tag, { locked = false, shared = false, talkEnds = false, theirs = false, ends = false, many = false } = {}) => {   // talkEnds, ends: its red reads the conversation's daemon's END, or the first one's, by the wait
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  let table = [];
  const kk = mk(Kmod, tag, { daemonTable: async () => table }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Next ' + tag }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`, dir = kk.profile(p.id).dir; if (shared) kk.profile(p.id).sharing = 'instance';
  const n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null; if (first) hold(first.pid);
  const moment = String((recOf(kk, p.id) || {}).starttime);
  if (first) table = [driverRow(first, sess, tag, { theirs })];
  // a conversation's own session in the same folder, born after that open: a start never ends it
  const talk = 'vs-bk-0000feed', tk = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); tk.unref(); hold(tk.pid);
  if (first) { fs.writeFileSync(path.join(ST, `${sess}.${talk}.json`), JSON.stringify({ pid: tk.pid })); fs.writeFileSync(path.join(first.runDir, `${talk}.sock`), ''); }
  setMode('open', 'ok');
  if (locked) lockFolder(dir);   // that driver still does not answer, and a browser VibeSpace did not start holds the folder: the start is refused
  if (!locked || theirs) setMode('info', null);   // it answers now
  const readdir = fs.promises.readdir; if (many) fs.promises.readdir = async (d, ...a) => { const l = await readdir.call(fs.promises, d, ...a); return first && String(d) === first.runDir ? [...Array.from({ length: 64 }, (_, i) => `vs-bk-${String(i).padStart(8, '0')}.sock`), ...l] : l; };   // 64 conversations' sockets, read before its own
  const r2 = await start(kk, p.id), rec = { ...(recOf(kk, p.id) || {}) }, second = launches().slice(n0)[1] || null; if (second) hold(second.pid);
  fs.promises.readdir = readdir;
  const row = () => rowLine((kk.list().browsers || {})[p.id]);
  const out = { r1: r1.thrown && r1.thrown.code, r2: r2.thrown ? r2.thrown.code : r2.st.state, first: first && first.pid, gone: first ? (locked && !ends ? !alive(first.pid) : await waitGone(first.pid)) : null, second: second && second.pid, pid: rec.pid || null, same: String(rec.starttime) === moment, unresolved: !!rec.openUnresolved, row: row(), talkStands: talkEnds ? !(await waitGone(tk.pid)) : alive(tk.pid) };
  if (locked) { setMode('info', null); try { await kk.stop(p.id, { why: 'user' }); } catch { /* read below */ } out.goneAfterStop = first ? (theirs ? !alive(first.pid) : await waitGone(first.pid)) : null; out.rowAfterStop = row(); if (shared) out.talkAfterStop = alive(tk.pid); if (theirs) { out.said = String((recOf(kk, p.id) || {}).lastError || ''); out.toast = TV.stopToastOf({ browser: (kk.list().browsers || {})[p.id] }, 'Theirs').text; } }
  kk.shutdown();
  return out;
};
const NX = await next(K, 'nx'), nxRed = await next(copyOf('late-not-ended', [['      if (rec.openUnresolved) {\n', '      if (false) {   /* RED: the start does not look */\n', 'the look before a launch']]), 'rnx');
ok(NX.r1 === 'launch_failed' && gateOf(NX.first) && NX.gone === true && NX.r2 === 'ready' && !!NX.second && NX.pid === NX.second && !NX.unresolved && NX.row === null, 'r15352: the start after a failed one whose daemon answers by now ends it first, by its folder and moment, and then launches: a daemon of its own runs (the open came after the end, or it had joined the old one)', NX);
ok(NX.talkStands === true, '…and a conversation\'s own session in the same folder, born after that open, is left running: a start ends that one driver alone', NX);
const wide = await next(copyOf('late-sweeps-all', [['...(why === LATE_OPEN ? [] : socks.filter((n) => n !== rec.ns))', '...socks.filter((n) => n !== rec.ns)', 'that one driver alone']]), 'rwd', { talkEnds: true });
ok(wide.gone === true && wide.talkStands === false, 'RED (the start sweeps the whole folder, as the Stop does): the conversation\'s session is ended by a start', wide);
ok(nxRed.gone === false && nxRed.second === null && nxRed.pid === nxRed.first, 'RED (the start does not look): it is launched into the daemon the failed start had left', nxRed);
const LK = await next(K, 'lk', { locked: true });
ok(LK.r2 === 'profile_locked' && gateOf(LK.first) && LK.gone === false && LK.unresolved && LK.same && /the next Stop or start ends it once it answers/.test(String(LK.row)) && LK.goneAfterStop === true, 'r15352: a start that is refused while that daemon still does not answer keeps its folder and its moment, and the row its clause: the Stop after it ends that daemon', LK);
ok(LK.rowAfterStop === null, '…and once nothing of it stands the row says no more that the next Stop ends it', LK);
const lkRed = await next(copyOf('late-forgotten', [['      if (prevRec && prevRec.openUnresolved) {', '      if (false) {   /* RED: the new record starts empty */', 'the facts carried on']]), 'rlk', { locked: true });
ok(lkRed.r2 === 'profile_locked' && !lkRed.unresolved && lkRed.goneAfterStop === false, 'RED (the refused start\'s record starts empty): no Stop finds the daemon any more, it stands', lkRed);
const rowRed = await next(copyOf('clause-stays', [['    if (!out.left.some((x) => x.session === rec.ns)) forgetOpen(rec);\n', '', 'the clause after a Stop']]), 'rcs', { locked: true });
ok(rowRed.goneAfterStop === true && /the next Stop or start ends it/.test(String(rowRed.rowAfterStop)), 'RED (the clause left as it was): the daemon is gone, and the row still promises that the next Stop ends it', rowRed);

// a SHARED profile (every conversation reaches it through VibeSpace): its folder is never swept, by a Stop or a start, but for that one driver
const SH = await next(K, 'sh', { shared: true }), SHs = await next(K, 'shs', { shared: true, locked: true });
ok(SH.gone === true && SH.r2 === 'ready' && !!SH.second && SH.talkStands === true && SHs.r2 === 'profile_locked' && SHs.goneAfterStop === true && SHs.talkAfterStop === true && SHs.rowAfterStop === null, 'r15352: a shared profile the same: the next start, or the Stop, ends that one driver, and nothing else of its folder', { SH, SHs });
const never = copyOf('shared-never', [['      if (rec.openUnresolved) {\n', '      if (rec.openUnresolved && !isMediated(p)) {\n', 'a shared profile\'s start'], ['late && isMediated(p0) ? LATE_OPEN : why', 'why', 'a shared profile\'s Stop']]);
const shRed = await next(never, 'rsh', { shared: true }), shsRed = await next(never, 'rshs', { shared: true, locked: true });
ok(shRed.gone === false && shsRed.goneAfterStop === false, 'RED (a shared profile left out): neither the start nor the Stop ends it, whatever the row promises', { shRed, shsRed });

// ── 主开发 r15371: WHOSE DRIVER IT IS. A data folder copied beside its living original names the same socket folder (it goes by the profile's id): a driver
// that answers there and is young enough can be the original's. Its launch config says so ──
const TH = await next(K, 'th', { locked: true, theirs: true }), thRed = await next(copyOf('another-ones-driver', [[LAW, 'if (false) {   /* RED: whose it is is not looked at */', 'whose driver it is']]), 'rth', { locked: true, theirs: true, ends: true });
ok(gateOf(TH.first) && TH.gone === false && TH.r2 === 'profile_locked' && TH.unresolved && TH.same && lines.some((l) => /its launch config is not of this data folder, so it is not proven ours, left \(kept for the next Stop or start\)/.test(l)), 'r15371: a driver that answers in that folder and carries another data folder\'s launch config: the start ends nothing, keeps its mark and is refused at the lock by name', TH);
ok(TH.goneAfterStop === false && /NOT stopped — a daemon of this profile still stands: pid \d+ .*its launch config is not of this data folder, so it is not proven ours, left/.test(TH.said) && !lines.some((l) => /another VibeSpace started it/.test(l)), '…and a person\'s Stop leaves it too, and says what is known of it: no more', TH);   // stale-pins: kept — the absence of the words r15396 took out
ok(TH.toast === `Theirs — Something still runs on this profile (process ${TH.first}) and was not ended, because it seems to have been started from another VibeSpace folder (${path.join(ROOT, 'data-the-original')}) — stop it in that VibeSpace, or end it by hand if that one is gone, then press Stop again`, 'r15769: …and the person is told so, with the folder and the one act', TH.toast);
ok(gateOf(thRed.first) && thRed.gone === true, 'RED (whose it is is not looked at): the start ends the other VibeSpace\'s driver', thRed);
// its own session is named first: 64 other sockets in the folder never cut it
const MY = await next(K, 'my', { many: true }), myRed = await next(copyOf('cut-before-its-own', [[".map((n) => n.slice(0, -5)).filter(Boolean); names = [", ".map((n) => n.slice(0, -5)).filter(Boolean).slice(0, 64); names = [", 'its own session first']]), 'rmy', { many: true });
ok(gateOf(MY.first) && MY.gone === true && MY.r2 === 'ready' && !!MY.second, 'r15371: that driver\'s socket beside 64 others: it is found and ended, and the start opens its own', MY);
ok(gateOf(myRed.first) && myRed.gone === false && myRed.second === null && !myRed.unresolved, 'RED (the first 64 taken before): it is not seen, its mark goes, and the start is launched into it', myRed);

// the driver of the first failure ended, and THIS open fails too: the record keeps this open's moment, not the older one's
console.log('— r15371: two failures with the first one\'s driver ended between them; a Stop pressed on a shared profile while its start fails');
const NO_WORD = { ok: false, active: false, pid: null, raw: { code: 1, error: 'a stand-in: no answer', killed: false } };
const older = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon');
  let first = null, answers = false; const rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } });
  const kk = mk(Kmod, tag, { daemonTable: async () => [], runtime: Object.assign(Object.create(rt0), { info: async (...a) => (answers && first && alive(first.pid) ? rt0.info(...a) : NO_WORD) }) }); await kk._facts.probeVersion();   // only the first one's driver ever answers, and only at the second start
  const p = kk.createProfile({ label: 'Older ' + tag }, { owner: { kind: 'instance', id: null } }), n0 = launches().length, r1 = await start(kk, p.id);
  first = launches().slice(n0)[0] || null; if (first) hold(first.pid);
  const m1 = Number((recOf(kk, p.id) || {}).starttime); answers = true;
  const r2 = await start(kk, p.id), second = launches().slice(n0)[1] || null; if (second) hold(second.pid);
  const rec = recOf(kk, p.id) || {}, out = { r1: r1.thrown && r1.thrown.code, r2: r2.thrown && r2.thrown.code, gone: first ? await waitGone(first.pid) : null, m1, m2: Number(rec.starttime), born: second ? Number(startOf(second.pid)) : null, unresolved: !!rec.openUnresolved };
  kk.shutdown(); return out;
};
const OD = await older(K, 'od'), odRed = await older(copyOf('the-older-moment', [['        if (!rec.openUnresolved && prevRec) forgetOpen(prevRec);', '', 'the older record\'s mark']]), 'rod');
ok(OD.r1 === 'launch_failed' && OD.r2 === 'launch_failed' && OD.gone === true && OD.unresolved && OD.m1 > 0 && OD.m2 > OD.m1 && OD.m2 <= OD.born, 'r15371: a second failure after the first one\'s driver was ended keeps the moment of its own open', OD);
ok(odRed.gone === true && odRed.unresolved && odRed.m2 === odRed.m1, 'RED (the older mark left): it keeps the moment of an open whose driver is gone, and a later Stop proves by it what this open never started', odRed);
// the first failure is OVER by the next start (nothing of its driver stands): the folder and the moment carried for it go with its mark. A start whose
// own moment is unread then keeps nothing, as its journal line says, and one refused at the folder's lock keeps nothing either
const settled = async (Kmod, tag, { locked = false, ends = false } = {}) => {   // ends: its red reads the second one's END, by the wait
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  const kk = mk(Kmod, tag, { daemonTable: async () => [], uptimeRead: uptimeOnce() }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Settled ' + tag }, { owner: { kind: 'instance', id: null } }), its = createHeld(), n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null;
  if (first) { hold(first.pid); its.add(its.proc.idOf(first.pid), 'the first driver', 'this run'); }
  const marked = !!(recOf(kk, p.id) || {}).openUnresolved; await endHeld(its); const over = first ? await waitGone(first.pid) : null;
  if (locked) lockFolder(kk.profile(p.id).dir);
  const r2 = await start(kk, p.id), second = launches().slice(n0)[1] || null; if (second) hold(second.pid);
  const rec = recOf(kk, p.id) || {}, out = { r1: r1.thrown && r1.thrown.code, marked, over, r2: r2.thrown && r2.thrown.code, second: second && second.pid, folder: rec.socketDir || null, moment: rec.starttime == null ? null : String(rec.starttime), unresolved: !!rec.openUnresolved };
  setMode('info', null); try { await kk.stop(p.id, { why: 'user' }); } catch { /* read below */ }   // the second one answers now
  out.stands = second ? (ends ? !(await waitGone(second.pid)) : alive(second.pid)) : null; kk.shutdown(); return out;
};
const STAY = copyOf('the-moment-stays', [['        if (!rec.openUnresolved) { rec.socketDir = null; rec.starttime = null; }', '        /* RED: the folder and the moment stay */', 'the folder and the moment, at the look']]);
const ST2 = await settled(K, 'st'), stRed = await settled(STAY, 'rst', { ends: true });
ok(ST2.r1 === 'launch_failed' && ST2.marked && ST2.over === true && ST2.r2 === 'launch_failed' && gateOf(ST2.second) && ST2.folder === null && ST2.moment === null && !ST2.unresolved && verdictOf(ST2.stands === true), 'r15352: a second failure whose moment is unread, after the first one\'s driver was gone: nothing is kept for the Stop, and the Stop ends nothing it cannot prove', ST2);
ok(stRed.marked && stRed.over === true && !stRed.unresolved && stRed.moment !== null && stRed.stands === false, 'RED (the folder and the moment stay on the record): a Stop proves by an open that is over what this one never proved, and ends it', stRed);
const SL = await settled(K, 'sl', { locked: true }), slRed = await settled(STAY, 'rsl', { locked: true });
ok(SL.marked && SL.over === true && SL.r2 === 'profile_locked' && SL.second === null && SL.folder === null && SL.moment === null && !SL.unresolved, 'r15352: …and a start that is then refused at the folder\'s lock keeps no folder and no moment of an open that is over', SL);
ok(slRed.marked && slRed.over === true && slRed.r2 === 'profile_locked' && slRed.folder !== null && slRed.moment !== null && !slRed.unresolved, 'RED (they stay): the refused start\'s record names a folder and a moment with no mark for them', slRed);
// while the second open is being judged the record still holds all three (a hub that ends meanwhile has kept them); when that open left nothing, none
const meanwhile = async (Kmod, tag, { says = false } = {}) => {   // says: the second open says yes, and its driver then does not say it runs (one ask more, the start's own)
  fresh(); setMode('open', 'fail-after-daemon');
  let table = [], asks = 0, during = null, three = () => null; const rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } });
  const kk = mk(Kmod, tag, { daemonTable: async () => table, runtime: Object.assign(Object.create(rt0), { cdpUrl: async () => ({ ok: false, url: null }), info: async () => { asks++; if (asks < (says ? 5 : 4)) return NO_WORD; during = three(); return { ok: true, active: false, pid: null, socketDir: null, raw: { code: 0, killed: false } }; } }) }); await kk._facts.probeVersion();   // no word to the first failure's ask, to the look, and to the question before the second open (row B-5a6d); by the second failure's nothing runs
  const p = kk.createProfile({ label: 'Meanwhile ' + tag }, { owner: { kind: 'instance', id: null } });
  three = () => { const r = recOf(kk, p.id) || {}; return { folder: r.socketDir || null, moment: r.starttime == null ? null : String(r.starttime), mark: !!r.openUnresolved }; };
  const n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null; if (first) { hold(first.pid); table = [driverRow(first, `vs-${p.id}`, tag)]; }
  if (says) setMode('open', 'ok');
  const kept = three(), r2 = await start(kk, p.id), out = { r1: r1.thrown && r1.thrown.code, r2: r2.thrown && r2.thrown.code, asks, kept, during, after: three(), row: rowLine((kk.list().browsers || {})[p.id]) };
  kk.shutdown(); return out;
};
const NOTHING = JSON.stringify({ folder: null, moment: null, mark: false }), whole = (t) => !!t && !!t.folder && t.moment !== null && t.mark === true;
const MW = await meanwhile(K, 'mw'), mwRed = await meanwhile(copyOf('gone-too-early', [["        const lr = lockRefusalAfterLaunch(p, prevRec);\n        await failedOpen(rec, { ns, dir: p.dir, runDir: runDirN,", "        const lr = lockRefusalAfterLaunch(p, prevRec); forgetOpen(rec); rec.socketDir = null; rec.starttime = null;   /* RED: before its end is known */\n        await failedOpen(rec, { ns, dir: p.dir, runDir: runDirN,", 'what is carried, while the open is judged']]), 'rmw');
const mwStay = await meanwhile(copyOf('stays-after-nothing', [['    if (!eph && rec.openUnresolved) { forgetOpen(rec); rec.socketDir = null; rec.starttime = null; }', '    /* RED: what is carried is never taken away */', 'what is carried, when nothing is left']]), 'rms');
ok(MW.r1 === 'launch_failed' && MW.r2 === 'launch_failed' && MW.asks === 4 && whole(MW.kept) && JSON.stringify(MW.during) === JSON.stringify(MW.kept), 'r15352: while a second failure is being judged, the record still holds the folder, the moment and the mark of the first', MW);
ok(JSON.stringify(MW.after) === NOTHING && MW.row === null, '…and once nothing of that driver runs it holds none of the three, and its row promises nothing', MW);
const MS = await meanwhile(K, 'ms', { says: true }), msRed = await meanwhile(copyOf('gone-with-a-yes', [['      if (info.active || !rec.openUnresolved) { forgetOpen(rec);', '      { forgetOpen(rec);   /* RED: the open said yes, and that is taken for a browser that runs */', 'what is carried, when the driver does not say it runs']]), 'rmy2', { says: true });
ok(MS.r1 === 'launch_failed' && MS.r2 === 'launch_failed' && MS.asks === 5 && whole(MS.kept) && JSON.stringify(MS.during) === JSON.stringify(MS.kept) && JSON.stringify(MS.after) === NOTHING && MS.row === null, 'r15352: …the same where the second open says yes and its driver then does not say it runs: all three stay while that is judged, and none once nothing of it runs', MS);
ok(msRed.asks === 5 && whole(msRed.kept) && JSON.stringify(msRed.during) === NOTHING, 'RED (the yes is taken for a browser that runs): a hub that ended there would have kept nothing', msRed);
ok(mwRed.asks === 4 && whole(mwRed.kept) && JSON.stringify(mwRed.during) === NOTHING, 'RED (they go before that end is known): a hub that ended there would have kept nothing', mwRed);
ok(mwStay.asks === 4 && whole(mwStay.kept) && whole(mwStay.after) && mwStay.row !== null, 'RED (they are never taken away): the row still promises that the next Stop ends what is gone', mwStay);
// …and on the road where VibeSpace opens Chrome itself, on a display of its own: the first start's display did not come up, so the driver opened it
// and failed, silent; the second one's Chrome is gone at its birth. The record keeps the folder, the moment and the mark together: a folder with no
// moment would let the Stop prove whatever answers there, a session older than that open included
const atBirth = async (Kmod, tag) => {
  fresh(); setMode('version', '0.38.2'); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  let table = [], ups = 0; const gone = 2 ** 22 + 1 /* above the kernel's highest number: no process of this machine can ever stand there */, was = { exe: ATL.chromeExecutable, spawn: ATL.spawnChrome }, base = socketPlaces().attachSocketBase || path.join(ROOT, 's') /* the run's own short one: a start's folder carries the VibeSpace's id (row B-3f56) */; fs.mkdirSync(base, { recursive: true });
  const displaySessions = { facts: async () => ({ bins: new Proxy({}, { get: (_, name) => `/usr/bin/${String(name)}` }) }) /* a stand-in's word: this machine has whatever program is asked for; nothing here starts one */, launchDisplay: async () => (ups++ ? { id: 'da-' + tag, state: 'ready', display: ':91' } : { id: null, state: 'failed', lastError: 'a stand-in: it did not come up' }), stop: async () => null, liveRecords: () => [] };
  try {
    ATL.chromeExecutable = () => path.join(BIN, 'a-stand-in'); ATL.spawnChrome = async () => ({ ok: true, pid: gone, port: 9, wsPath: '/devtools/browser/planted', child: { kill() { } } });   // nothing is started: a number no process has
    const kk = mk(Kmod, tag, { daemonTable: async () => table, displaySessions, attachSocketBase: base }); await kk._facts.probeVersion();
    const p = kk.createProfile({ label: 'Birth ' + tag }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`, talk = 'vs-bk-0000feed', tk = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); tk.unref(); hold(tk.pid);
    await sleep(50);   // that session is older than the open, by more than a tick of the start clock
    const n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null; if (first) { hold(first.pid); table = [driverRow(first, sess, tag)]; }
    const kept1 = { ...(recOf(kk, p.id) || {}) };
    if (first) { fs.writeFileSync(path.join(ST, `${sess}.${talk}.json`), JSON.stringify({ pid: tk.pid })); fs.writeFileSync(path.join(first.runDir, `${talk}.sock`), ''); }
    const r2 = await start(kk, p.id), rec = { ...(recOf(kk, p.id) || {}) }, bornT = startOf(tk.pid);   // read while it stands: the Stop of the red ends it
    setMode('info', null); try { await kk.stop(p.id, { why: 'user' }); } catch { /* read below */ }
    const out = { r1: r1.thrown && r1.thrown.code, road1: kept1.launch, marked: !!kept1.openUnresolved, r2: r2.thrown && r2.thrown.code, road2: rec.launch, ups, folder: !!rec.socketDir && rec.socketDir === kept1.socketDir, moment: rec.starttime == null ? null : String(rec.starttime), same: rec.starttime != null && String(rec.starttime) === String(kept1.starttime), unresolved: !!rec.openUnresolved, pid: rec.pid || null, older: bornT !== null && Number(bornT) < Number(kept1.starttime), gone: first ? await waitGone(first.pid) : null };
    out.talkStands = Kmod === K ? stands(tk.pid) : !(await waitGone(tk.pid)); kk.shutdown(); return out;
  } finally { ATL.chromeExecutable = was.exe; ATL.spawnChrome = was.spawn; }
};
const BI2 = await atBirth(K, 'bi'), biRed = await atBirth(copyOf('taken-before-it-is-known', [["    if (born == null && F.startsReadable()) {", "    forgetOpen(rec); rec.starttime = born;   /* RED: the record takes it first */\n    if (born == null && F.startsReadable()) {", 'the start read before the record takes it'], BY_FOLDER]), 'rbi');
ok(BI2.r1 === 'launch_failed' && BI2.road1 === 'driver' && BI2.marked && BI2.r2 === 'launch_failed' && BI2.road2 === 'attach' && BI2.folder && BI2.same && BI2.unresolved && BI2.pid === null && BI2.gone === true, 'r15352: a start whose own Chrome is gone at its birth leaves the folder, the moment and the mark of the earlier one together: the Stop after it ends that driver', BI2);
ok(BI2.older && BI2.talkStands === true, '…and a session of that folder that is older than the open is left running by that Stop', BI2);
ok(biRed.r2 === 'launch_failed' && biRed.road2 === 'attach' && biRed.folder && biRed.moment === null && biRed.older && biRed.talkStands === false, 'RED (the record takes that Chrome before it is known to stand): a folder with no moment, and the Stop ends the session that is older than the open', biRed);
// 主开发 r15745, the second order: VibeSpace itself ends while the second open is judged, its record written meanwhile (another change of the registry
// did it). The next life reads all three off the disk, and a person's Stop ends the first one's driver by them, and nothing older than that open
const registryOf = (tag) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data-' + tag, 'browser-profiles.json'), 'utf8')); } catch { return {}; } };
const besideIt = (sess, talk = 'vs-bk-0000feed', file = null) => {   // a conversation's session in the same folder; `file`: the launch file it runs with
  const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', ...(file ? { env: { ...process.env, AGENT_BROWSER_CONFIG: file } } : {}) }); c.unref(); hold(c.pid);
  return { pid: c.pid, start: startOf(c.pid), answers: (dir) => { fs.writeFileSync(path.join(ST, `${sess}.${talk}.json`), JSON.stringify({ pid: c.pid })); fs.writeFileSync(path.join(dir, `${talk}.sock`), ''); } };
};
const hubEnds = async (Kmod, tag, { ends = false } = {}) => {   // ends: its red reads the older session's END, by the wait
  fresh(); setMode('open', 'fail-after-daemon');
  let table = [], asks = 0, go = null; const cut = new Promise((r) => { go = r; }), rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } });
  const kk = mk(Kmod, tag, { daemonTable: async () => table, runtime: Object.assign(Object.create(rt0), { info: async () => { asks++; if (asks >= 4) await cut; return NO_WORD; } }) }); await kk._facts.probeVersion();   // the second failure's ask is still out when the hub ends (the third is the question before its open, row B-5a6d)
  const p = kk.createProfile({ label: 'Cut ' + tag }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`, talk = besideIt(sess); await sleep(50);   // that session is older than the first open, by more than a tick of the start clock
  const n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null; if (first) { hold(first.pid); table = [driverRow(first, sess, tag)]; talk.answers(first.runDir); }
  const going = start(kk, p.id), formed = await until(() => asks === 4), other = kk.createProfile({ label: 'Another ' + tag }, { owner: { kind: 'instance', id: null } });
  try { require('../src/store-writer.js').storeWriter().flushSync(); } catch { /* read below */ }   // on the disk in this turn: no clock runs beside the second failure's ask
  const written = (registryOf(tag).profiles || []).some((x) => x && x.id === other.id), d = (registryOf(tag).browsers || {})[p.id] || {};
  const k2 = mk(Kmod, tag, { daemonTable: async () => table }); k2.list();   // the next life, over the same data folder: its registry read here, in the turn that read the file
  const out = { r1: r1.thrown && r1.thrown.code, formed, written, state: d.state, folder: !!first && d.socketDir === first.runDir, moment: d.starttime == null ? null : String(d.starttime), mark: !!d.openUnresolved, older: !!first && talk.start !== null && Number(talk.start) < Number(startOf(first.pid)) };
  await k2._facts.probeVersion(); await k2.boot();
  const at = recOf(k2, p.id) || {}; out.boot = { state: at.state, whole: !!at.socketDir && at.starttime != null && !!at.openUnresolved };
  try { await k2.stop(p.id, { why: 'user' }); } catch { /* read below */ }
  out.gone = first ? (Kmod === K || ends ? await waitGone(first.pid) : !alive(first.pid)) : null; out.talkStands = ends ? !(await waitGone(talk.pid)) : stands(talk.pid); out.said = String((recOf(k2, p.id) || {}).lastError || '');
  k2.shutdown(); go(); await going; kk.shutdown(); return out;
};
const MOMENT_LOST = ['      // browser that answers takes its place below, in one step; a failure decides in failedOpen, in one step (it reads the earlier open off `prev`)\n', '      rec.starttime = null;   /* RED: the moment goes before that end is known, the folder stays */\n', 'the three together, on the disk'];
const CUT = await hubEnds(K, 'cut'), cutRed = await hubEnds(copyOf('ends-by-the-folder', [MOMENT_LOST, BY_FOLDER]), 'rcut', { ends: true });
ok(CUT.r1 === 'launch_failed' && CUT.formed && CUT.written && CUT.state === 'starting' && CUT.folder && CUT.moment !== null && CUT.mark && CUT.boot.state === 'stopped' && CUT.boot.whole && CUT.gone === true, 'r15745: VibeSpace ends while a second open is judged, its record written meanwhile: folder, moment and mark stand together on the disk and after the restart, and a person\'s Stop ends the first one\'s driver by them', CUT);
ok(CUT.older && CUT.talkStands === true, '…and a session of that folder that is older than that open is left running by that Stop', CUT);
ok(cutRed.formed && cutRed.written && cutRed.folder && cutRed.moment === null && cutRed.older && cutRed.talkStands === false, 'RED (the folder on the disk with no moment, and the folder alone taken for a proof): the Stop after the restart ends the session that is older than the open', cutRed);
// 主开发 r15769: THE RECORD AN OLDER VERSION LEFT (up to .454): a start that failed, its folder with no moment and no mark of an open. It is no trap: what this data
// folder's own launch file started is ended by a person's Stop, or the driver alone by the next start; what nothing proves is left, and the person is
// told what was not ended, why, and the one act that makes Stop work. The process named is that one or none: its number is read with its start
const registryOnDisk = (tag) => { try { require('../src/store-writer.js').storeWriter().flushSync(); } catch { /* read below */ } return registryOf(tag); };
const onDisk = (tag, fn) => { try { require('../src/store-writer.js').storeWriter().flushSync(); } catch { /* read below */ } const f = path.join(ROOT, 'data-' + tag, 'browser-profiles.json'), j = JSON.parse(fs.readFileSync(f, 'utf8')); fn(j.browsers); fs.writeFileSync(f, JSON.stringify(j)); };
const olderRecord = async (Kmod, tag, { starts = false, fails = false, more = null, both = false, shared = false } = {}) => {   // shared: every conversation reaches that profile through VibeSpace; starts: the next start, no press; fails: that start fails too, its driver still silent; more: the number read again, at a load ('load'), at a tick too ('tick'), after the act it names ('over'), and after a start that fails over that record ('start'); both: a copy that runs the two slow scenes of a cut start too
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  let table = []; const has = (x) => mk(Kmod, tag, { daemonTable: async () => table, ...x });
  const kk = has(); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Older ' + tag }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`, bk = 'vs-bk-0000cafe', talk = besideIt(sess), lease = besideIt(sess, bk); if (shared) kk.profile(p.id).sharing = 'instance';
  const n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null;
  if (first) { hold(first.pid); talk.answers(first.runDir); lease.answers(first.runDir); table = [driverRow(first, sess, tag, { own: true }), driverRow(lease, bk, tag, { ns: sess })]; }   // `talk` stands in no table: nothing read of it says who started it
  kk.shutdown(); onDisk(tag, (b) => { const r = b[p.id]; r.state = 'failed'; r.starttime = null; delete r.openUnresolved; delete r.openLeft; });
  setMode('info', null);
  const k2 = has(); await k2._facts.probeVersion(); await k2.boot();
  const at = recOf(k2, p.id) || {}, over = (pid) => (Kmod === K ? waitGone(pid) : !stands(pid)), out = { r1: r1.thrown && r1.thrown.code, first: first && first.pid, talk: talk.pid, state: at.state, folder: !!first && at.socketDir === first.runDir, moment: at.starttime == null ? null : String(at.starttime) };
  if (fails) {   // the first one's driver is silent once more: nothing of it is known to be over
    setMode('info', 'refuse'); const r2 = await start(k2, p.id), rec = recOf(k2, p.id) || {}; setMode('info', null);
    Object.assign(out, { r2: r2.thrown && r2.thrown.code, second: launches().length - n0 - 1, folder2: !!first && rec.socketDir === first.runDir, moment2: rec.starttime == null ? null : String(rec.starttime), marked2: !!rec.openUnresolved });
  }
  if (starts) {
    setMode('open', 'ok'); const r2 = await start(k2, p.id), second = launches().slice(n0)[1] || null; if (second) hold(second.pid);
    Object.assign(out, { r2: r2.thrown ? r2.thrown.code : r2.st.state, pid: (recOf(k2, p.id) || {}).pid || null, gone: first ? await over(first.pid) : null, second: second && second.pid, leaseStands: stands(lease.pid), talkStands: stands(talk.pid) }); k2.shutdown(); return out;
  }
  const told = (k) => { const b = (k.list().browsers || {})[p.id] || {}; return { state: b.state, by: b.standingBy || null, toast: TV.stopToastOf({ browser: b }, 'Older').text, said: String(b.lastError || ''), offered: !!b.standing }; };   // as the page reads it
  const press = async (k) => { try { await k.stop(p.id, { why: 'user' }); } catch { /* read below */ } return told(k); };
  out.told = await press(k2); out.gone = first ? await over(first.pid) : null; out.leaseGone = shared ? !stands(lease.pid) : await over(lease.pid); out.talkStands = stands(talk.pid); out.said = String((recOf(k2, p.id) || {}).lastError || '');
  if (Kmod !== K && !more) out.again = await press(k2);
  k2.shutdown();
  if (more) {
    let whole = null; const again = (fn) => onDisk(tag, (b) => { if (whole) b[p.id] = structuredClone(whole); else whole = structuredClone(b[p.id]); fn(b[p.id]); });   // each life below begins at the record that Stop wrote
    if (Kmod === K || more === 'hand') {   // r16149 (a): a Stop that no person pressed comes over that row
      again(() => { }); const kh = has(), rows = table, hand = async () => { try { await kh.stop(p.id, { why: 'manager' }); } catch { /* read below */ } return told(kh); }; await kh._facts.probeVersion();
      out.hand = await hand(); setMode('info', 'refuse'); table = [driverRow(talk, 'vs-bk-0000feed', tag, { ns: sess })]; out.handSilent = await hand(); setMode('info', null); table = rows; kh.shutdown();   // …and once more, its process silent this time: the table alone says that it stands
      if (more === 'hand') return out;
    }
    if (Kmod === K || more === 'same') {   // …a start in the very life of a refused Stop, which comes up; its browser is stopped by no person, and the start after that one fails
      again(() => { }); const ks = has(); await ks._facts.probeVersion(); const before = await press(ks); setMode('open', 'ok'); const r8 = await start(ks, p.id), up = { ...(recOf(ks, p.id) || {}) };
      try { await ks.stop(p.id, { why: 'manager' }); } catch { /* read below */ } setMode('open', 'fail-after-daemon'); const r9 = await start(ks, p.id);
      out.same = { before: before.toast, r: r8.thrown ? r8.thrown.code : r8.st.state, aside: 'standingWas' in up, then: r9.thrown && r9.thrown.code, ...told(ks) }; ks.shutdown();
      if (more === 'same') return out;
    }
    if (Kmod === K || more === 'blind') {   // …and a press on a machine that reads no process's start
      again(() => { }); const kb = has(), was = { procStart: BF.procStart, startsReadable: BF.startsReadable }; await kb._facts.probeVersion();
      BF.procStart = () => null; BF.startsReadable = () => false; try { out.blind = await press(kb); } finally { Object.assign(BF, was); } kb.shutdown();
      if (more === 'blind') return out;
    }
    again((r) => { if (r.standingBy) r.standingBy.procs = r.standingBy.procs.map((x) => ({ ...x, starttime: '1' })); });   // that number is another process by now
    const k3 = has(); await k3._facts.probeVersion(); out.other = told(k3); k3.shutdown();
    if (Kmod === K) {   // a machine that reads no starts: the number says nothing over a start of VibeSpace, and that process stands
      again((r) => { if (r.standingBy) r.standingBy.procs = r.standingBy.procs.map((x) => ({ ...x, starttime: null })); });
      const k6 = has(); await k6._facts.probeVersion(); out.noStart = told(k6); out.noStartAgain = await press(k6); k6.shutdown();
    }
    if (more === 'load') return out;
    if (Kmod === K || more === 'start') {   // the next start is made over the record that Stop wrote, and fails; what it names stands still
      const root = first ? first.runDir.split('/namespaces/')[0] : null, startsOver = async (fn) => { again(fn); const k7 = has(); await k7._facts.probeVersion(); const r7 = await start(k7, p.id), rec = recOf(k7, p.id) || {}, over = { r: r7.thrown && r7.thrown.code, ...told(k7), folder: !!first && rec.socketDir === first.runDir && rec.socketRoot === root }; const next = await press(k7); k7.shutdown(); return { over, next }; };
      ({ over: out.failedOver, next: out.failedNext } = await startsOver((r) => { r.socketRoot = root; }));   // the root that folder stands under goes on with it
      out.noName = await startsOver((r) => { r.socketRoot = root; if (r.standingBy) r.standingBy.procs = r.standingBy.procs.map((x) => ({ ...x, starttime: null })); });   // no name is left at that load, and nobody has asked who stands there
      const outlived = (r) => { r.socketRoot = root; delete r.standingBy; r.standing = true; r.standingText = `its browser pid ${talk.pid} survived SIGKILL`; r.standingOf = { kind: 'browser', pid: talk.pid, starttime: talk.start }; r.lastError = r.standingText; };   // the clause of a Stop whose browser outlived it: no name for the sentence
      out.survivor = await startsOver(outlived);
      const out1 = () => { let go = null, asked = false; const cut = new Promise((r) => { go = r; }), rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } }); return { go, asked: () => asked, runtime: Object.assign(Object.create(rt0), { info: async (...a) => { asked = true; await cut; return rt0.info(...a); } }) }; };   // a start whose driver is asked and has not answered yet
      { again((r) => { outlived(r); r.socketDir = null; }); const h = out1(), k = has({ runtime: h.runtime }); await k._facts.probeVersion();   // …a Stop pressed while that start is out: no folder names anything, and that browser stands
        const going = start(k, p.id), formed = await until(() => h.asked()); k.createProfile({ label: 'Aside ' + tag }, { owner: { kind: 'instance', id: null } }); const d1 = { ...((registryOnDisk(tag).browsers || {})[p.id] || {}) }, pressed = press(k); h.go(); await going; out.meanwhile = { formed, ...(await pressed) }; k.shutdown();
        const rows = table; table = []; const from = async (over, act) => { onDisk(tag, (b) => { b[p.id] = { ...structuredClone(d1), ...over }; }); const k9 = has(); await k9._facts.probeVersion(); const thrown = await act(k9), o = { ...told(k9), thrown }; k9.shutdown(); return o; };   // …and that start cut there, its record read by each road that comes to it
        out.wrote = { state: d1.state, aside: !!d1.standingWas }; out.early = await from({}, async (k9) => { await press(k9); });   // a Stop pressed before the next life has read it
        out.marked = await from({ endAtBoot: { why: 'closed at the update', by: 'this scene' } }, (k9) => k9.boot());   // an update's mark ends it
        out.wordless = await from({ state: 'stopped' }, async (k9) => { const r9 = await start(k9, p.id); return r9.thrown && r9.thrown.code; });   // it is over and nobody said it: the next start fails too
        if (Kmod === K || both) { const drv = besideIt(sess, 'vs-bk-0000d00d', path.join(ROOT, 'data-' + tag, 'browser-env', `machine-${p.id}.json`)); let onIt = false; out.byItself = await from({}, async (k9) => { k9.list(); const r9 = recOf(k9, p.id) || {}; onIt = r9.state === 'starting' && !!r9.standingWas; Object.assign(r9, { pid: drv.pid, starttime: drv.start }); await k9.stop(p.id, { why: 'manager' }); }); out.byItself.formed = onIt; out.byItself.gone = await over(drv.pid); }   // a Stop that no person pressed, that start's driver on its record
        if (Kmod === K || both) { again((r) => { outlived(r); r.socketDir = null; }); const h9 = out1(), k9 = has({ runtime: h9.runtime }); await k9._facts.probeVersion();   // …and the next life reads its records while a start of its own is out
          const out9 = start(k9, p.id), asked9 = await until(() => h9.asked()), booting = k9.boot(), read9 = await until(() => { const r9 = recOf(k9, p.id) || {}; return r9.state !== 'starting' && /while VibeSpace was down/.test(String(r9.lastError)); });   // the next life's own words, never that start's: its ask gives up by itself
          h9.go(); await out9; await booting; out.bootOver = { formed: asked9 && read9, ...told(k9) }; k9.shutdown(); }
        out.cameUp = await from({ state: 'ready' }, (k9) => k9.boot()); table = rows; }   // it had come up, and a write in between had kept the field: its browser is gone by now
      { again(() => { }); const h = out1(), k = has({ runtime: h.runtime }); await k._facts.probeVersion();   // …and VibeSpace itself ends while that start is out: its next life reads the record that start had made
        const going = start(k, p.id), formed = await until(() => h.asked()); k.createProfile({ label: 'Beside ' + tag }, { owner: { kind: 'instance', id: null } });
        const d = (registryOnDisk(tag).browsers || {})[p.id] || {}, rows = table; table = []; const k8 = has(); await k8._facts.probeVersion(); await k8.boot(); out.cut = { formed, wrote: d.state, ...told(k8), folder: !!first && (recOf(k8, p.id) || {}).socketDir === first.runDir, aside: 'standingWas' in (recOf(k8, p.id) || {}) }; out.cutNext = await press(k8); k8.shutdown(); table = rows;
        h.go(); await going; k.shutdown(); }
      if (more === 'start') return out;
    }
    table = [];   // nothing else of that folder is in the table: only what a row names can keep the tick going
    again(() => { }); const k4 = has(); await k4._facts.probeVersion(); await k4.boot(); out.kept = told(k4); out.armed = k4._tickArmed(); await k4.tick(); await k4.tick(); out.goesOn = k4._tickArmed(); k4.shutdown();
    again((r) => { delete r.standing; delete r.standingBy; r.lastError = null; }); const k5 = has(); await k5._facts.probeVersion(); await k5.boot(); await k5.tick();   // a life in which no Stop was refused yet
    out.quiet = !k5._tickArmed(); await press(k5); out.pressed = k5._tickArmed();
    if (Kmod === K || more === 'over') {
      const byHand = async (pid) => { const its = createHeld(); its.add(its.proc.idOf(pid), 'that session', 'this run'); await endHeld(its); await waitGone(pid); };
      const came = besideIt(sess, 'vs-bk-0000beef'); if (first) came.answers(first.runDir);   // another one, which nothing proves either, stands in that folder by now
      await byHand(talk.pid);   // the act the sentence names
      await k5.tick(); out.came = came.pid; out.ended = told(k5); out.over = !k5._tickArmed(); out.cameStands = stands(came.pid);
      if (Kmod === K) { out.next = await press(k5); await byHand(came.pid); await k5.tick(); out.after = await press(k5); }
    }
    k5.shutdown();
  }
  return out;
};
const OL = await olderRecord(K, 'ol', { more: 'tick' }), OLs = await olderRecord(K, 'ols', { starts: true }), OLf = await olderRecord(K, 'olf', { fails: true });
const noWay = await olderRecord(copyOf('no-way-on', [[LAW, 'if (noMoment || (cfg && here !== true)) {   /* RED: with no moment nothing is a proof */', 'the launch file as the proof']]), 'rnw');
const byFolderOnly = await olderRecord(copyOf('older-by-the-folder', [BY_FOLDER]), 'rob');
const noWord = await olderRecord(copyOf('no-word', [["if (say.length) { rec.standingBy = {", "if (false) { rec.standingBy = {   /* RED: the fact is not kept */", 'the fact behind the sentence']]), 'rnf');
const oldNumber = await olderRecord(copyOf('number-not-read-again', [["    if (procs.length === was.length) return;", "    return;   /* RED: the number is not read again */", 'the number read with its start']]), 'ron', { more: 'load' });
const byItself = await olderRecord(copyOf('stopped-by-itself', [["    dirty = true; rec.standingBy = { ...by, procs };\n", "    dirty = true; rec.standingBy = { ...by, procs }; if (!procs.length) { delete rec.standingBy; delete rec.standing; rec.state = 'stopped'; }   /* RED: the last name gone is taken for nothing stands */\n", 'a name goes, nothing else']]), 'rsi', { more: 'over' });
const wayGone = await olderRecord(copyOf('a-start-takes-it-away', [['catch (e) { if (stillNamed(reg.browsers[profileId])) commit(); throw e; }', 'catch (e) { throw e;   /* RED: the failed start\'s record says nothing of it */ }', 'what a Stop named goes on with the next record']]), 'rsa', { more: 'start' });
const onlyNamed = await olderRecord(copyOf('goes-on-only-with-a-name', [['rec.standingBy = was.standingBy; standingNow(rec, { load });', 'rec.standingBy = was.standingBy; standingNow(rec, { load }); if (!rec.standingBy.procs.length) { delete rec.standing; delete rec.standingBy; return true; }   /* RED: with no name left nothing goes on */', 'that it stands goes on, name or none']]), 'rso', { more: 'start' });
const notFromTheFirst = await olderRecord(copyOf('kept-aside-in-memory-only', [['      if (prevRec && prevRec.standing && isLocalRec(rec)) rec.standingWas = {', '      if (prevRec && prevRec.standing && isLocalRec(rec)) Object.defineProperty(rec, \'standingWas\', { value: null, writable: true, configurable: true, enumerable: false });   /* RED: never written to the disk */\n      if (prevRec && prevRec.standing && isLocalRec(rec)) rec.standingWas = {', 'what a Stop left, on the disk with the new record']]), 'rsd', { more: 'start' });
const overIt = await olderRecord(copyOf('stopped-over-a-survivor', [["else if (rec.standing && why === 'user' && !subjectGone(rec.standingOf)) rec.state = 'failed'; return; }", "return;   /* RED: the clause stays, the row says stopped */ }", 'a browser that outlived its Stop stands']]), 'rso2', { more: 'start' });
const leftAside = await olderRecord(copyOf('a-cut-start-says-nothing', [['startCut(rec); commit(); }', 'commit(); }   /* RED: the press takes it for a start that is out */', 'a Stop before the next life has read it'], ["'a browser closed at the update');\n    startCut(rec);\n", "'a browser closed at the update');\n", 'under an update\'s mark'], ['      else if (prevRec && prevRec.standingWas && isLocalRec(rec)) rec.standingWas = prevRec.standingWas;', '      /* RED: only what a Stop left goes on */', 'over a record that says nothing of it'], ["if (rec.state !== 'starting') delete rec.standingWas;", '/* RED: it stays on a start that came up */', 'a start that came up leaves it behind']]), 'rss', { more: 'start' });
const tooEarly = await olderRecord(copyOf('told-over-too-early', [['function startCut(rec) { if (rec.standingWas && !starting.has(rec.profileId)) {', 'function startCut(rec) { if (rec.standingWas) {   /* RED: a start that is out is told over */', 'never while a start of it is out'], ["if (why === 'user' && rec.state === 'starting' && rec.standingWas", "if (rec.state === 'starting' && rec.standingWas   /* RED: whoever asks it */", 'a person\'s Stop alone']]), 'rte', { more: 'start', both: true });
const noTick = await olderRecord(copyOf('names-keep-no-tick', [["const standingNamed = () => Object.values(reg.browsers).some((r) => ((r && r.standingBy && r.standingBy.procs) || []).length > 0);", "const standingNamed = () => false;", 'the tick goes on while a row names one']]), 'rnt', { more: 'tick' });
const notStarted = await olderRecord(copyOf('tick-not-started', [[" startTimer(); }\n      else if (unread && ", " }\n      else if (unread && ", 'the tick starts with the sentence']]), 'rns', { more: 'tick' });
const laterMoment = await olderRecord(copyOf('a-later-moment', [['rec.starttime = bare ? null : earlier != null', 'rec.starttime = earlier != null', 'a record with no moment stays one']]), 'rlm', { fails: true });   // stale-pins: kept — the red's planted form is the line r15769 replaced
const noMark = await olderRecord(copyOf('an-older-record-unmarked', [["isEph(x))) { rec.openUnresolved = true; dirty = true; }", "isEph(x))) { /* RED: an older record is not marked */ }", 'an older record is an open nobody saw the end of']]), 'rom', { starts: true });
const byHand = await olderRecord(copyOf('a-hand-takes-the-words', [["    if (rec.standing && rec.state === 'failed') {   // r16149 (a)", "    if (why === 'user') {   /* RED: only a person's press names what stands */   // r16149 (a)", 'the sentence stays while the row stands']]), 'rha', { more: 'hand' });
const onlyAnswers = await olderRecord(copyOf('silent-is-named-no-more', [["      if (!say.length && why !== 'user' && by) { rec.standingBy = by; standingNow(rec); }", '      /* RED: only what answers is named */', 'what does not answer this time keeps its name']]), 'rhs', { more: 'hand' });
const saidAgain = await olderRecord(copyOf('a-start-that-came-up-keeps-it', [['if (r0 && r0.standingWas) { delete r0.standingWas; commit(); }', '/* RED: it stays on the record of the start that came up */', 'a start that came up leaves it behind, in the same life']]), 'rsl', { more: 'same' });
const blindMute = await olderRecord(copyOf('no-start-no-name', [['(d.starttime != null || !F.startsReadable())', '(d.starttime != null) /* RED: also where no start can be read */', 'a machine that reads no starts']]), 'rbl', { more: 'blind' });
const OLh = await olderRecord(K, 'olh', { shared: true }), olhRed = await olderRecord(never, 'rolh', { shared: true });
const OLT = `Older — Something still runs on this profile (process ${OL.talk}) and was not ended, because VibeSpace cannot prove that it started it — end it on the machine VibeSpace runs on (a VibeSpace terminal window there will do), then press Stop again`, AGAIN = 'Older — This browser is not marked as stopped yet — press Stop again, and VibeSpace checks whether anything still runs on this profile';
const asksAgain = (o) => o.state === 'failed' && !!o.by && o.by.procs.length === 0 && o.toast === AGAIN && /NOT stopped yet: /.test(o.said) && !o.said.includes(String(OL.talk));
ok(OL.r1 === 'launch_failed' && OL.state === 'failed' && OL.folder && OL.moment === null && OL.gone === true && OL.leaseGone === true && OL.talkStands === true && /this record keeps no moment of its own open, and nothing read of that process says that VibeSpace started it: not proven, left/.test(OL.said), 'r15769: a record of an older version, its folder with no moment: a person\'s Stop ends what this data folder\'s own launch file started there (the driver, and a conversation\'s session), and leaves the process that nothing proves, named', OL);
ok(OL.told.state === 'failed' && !!OL.told.by && OL.told.by.what === 'unproven' && OL.told.by.procs.map((x) => x.pid).join() === String(OL.talk) && OL.told.toast === OLT, '…the refusal tells the person in one sentence what was not ended, why, and the one act', OL.told);
ok(OL.said.includes(`pid ${OL.talk} (`) && asksAgain(OL.other), '…a number that is another process by the next start of VibeSpace is named no more, in the row\'s words nor in the English an agent reads: the row asks for the press that looks again', OL.other);
ok(asksAgain(OL.noStart) && OL.noStartAgain.state === 'failed' && !!OL.noStartAgain.by && OL.noStartAgain.by.procs.map((x) => x.pid).join() === String(OL.talk), '…where a machine reads no starts the number goes at that start too, and the row does not say stopped over the process, which stands: the next press names it again', { noStart: OL.noStart, again: OL.noStartAgain });
const sentence = (o, talk = OL.talk) => o.state === 'failed' && o.offered && !!o.by && o.by.procs.map((x) => x.pid).join() === String(talk) && o.toast === OLT.replace(String(OL.talk), String(talk));
ok(sentence(OL.hand) && sentence(OL.handSilent), 'r16149 (a): a Stop that no person pressed comes over that row: it stands, so it says the same sentence and keeps its Stop, whether the process answers that Stop or not', { hand: OL.hand, silent: OL.handSilent });
ok(OL.same.before === OLT && OL.same.r === 'ready' && !OL.same.aside && OL.same.then === 'launch_failed' && OL.same.by === null && !OL.same.offered, '…a start that comes up in the very life of the refused Stop leaves what it said behind: a later start that fails does not say it again', OL.same);
ok(sentence(OL.blind) && OL.blind.by.procs[0].starttime === null, '…and a machine that reads no process\'s start names the process all the same, by its number alone', OL.blind);
ok(OLh.r1 === 'launch_failed' && OLh.folder && OLh.moment === null && OLh.gone === true && OLh.leaseGone === false && OLh.talkStands === true && OLh.told.by === null, 'r16149 (d): such a record of a SHARED profile: a person\'s Stop ends the one driver by its launch file, and no conversation\'s session beside it', OLh);
ok(OL.failedOver.r === 'launch_failed' && OL.failedOver.state === 'failed' && !!OL.failedOver.by && OL.failedOver.by.procs.map((x) => x.pid).join() === String(OL.talk) && OL.failedOver.toast === OLT && OL.failedOver.folder && OL.failedNext.state === 'failed' && OL.failedNext.toast === OLT, '…and a start that fails over that record takes no way on away: its row says the same sentence, and its Stop finds the same process', { over: OL.failedOver, next: OL.failedNext });
ok(OL.noName.over.r === 'launch_failed' && OL.noName.over.state === 'failed' && !!OL.noName.over.by && OL.noName.over.by.procs.length === 0 && OL.noName.over.toast === AGAIN && OL.noName.over.offered && OL.noName.over.folder && OL.noName.next.state === 'failed' && OL.noName.next.toast === OLT, '…also where no name was left on it: the row still asks for the press that looks again, and that press names the process, which stands', OL.noName);
ok(OL.survivor.over.r === 'launch_failed' && OL.survivor.over.offered && OL.survivor.over.by === null && OL.survivor.over.said.endsWith(`; its browser pid ${OL.talk} survived SIGKILL`) && OL.survivor.next.state === 'failed', '…and the clause of a browser that outlived its Stop goes on with the new record while that process stands, and the row keeps its Stop', OL.survivor);
ok(OL.meanwhile.formed && OL.meanwhile.state === 'failed' && OL.meanwhile.offered && OL.meanwhile.said.endsWith(`; its browser pid ${OL.talk} survived SIGKILL`), '…also under a Stop pressed while that start is out: the row does not say stopped over a browser that stands', OL.meanwhile);
ok(OL.cut.formed && OL.cut.wrote === 'starting' && OL.cut.state === 'failed' && OL.cut.offered && !!OL.cut.by && OL.cut.by.procs.map((x) => x.pid).join() === String(OL.talk) && OL.cut.toast === OLT && OL.cut.folder && !OL.cut.aside && OL.cutNext.state === 'failed' && OL.cutNext.toast === OLT, '…and when VibeSpace itself ends while that start is out: its next life says the same sentence, and the Stop finds the same process', { cut: OL.cut, next: OL.cutNext });
const CLAUSE = `its browser pid ${OL.talk} survived SIGKILL`, saysIt = (o) => o.state === 'failed' && o.offered && o.said.endsWith(CLAUSE), CLAUSE1 = `its browser pid ${leftAside.talk} survived SIGKILL`;
ok(OL.wrote.state === 'starting' && OL.wrote.aside && saysIt(OL.early), '…a Stop pressed in that next life before it has read the record: not said to be stopped over a browser that stands', { wrote: OL.wrote, early: OL.early });
ok(saysIt(OL.marked) && /ended at the update/.test(OL.marked.said), '…nor where an update\'s mark ends that record', OL.marked);
ok(OL.wordless.thrown === 'launch_failed' && saysIt(OL.wordless), '…and where that record was over with no word of it, the next start that fails says it', OL.wordless);
ok(OL.cameUp.state === 'stopped' && !OL.cameUp.offered && !OL.cameUp.said.includes(CLAUSE), '…but a start that had come up leaves it behind, whatever the disk kept: its row says stopped once its browser is gone', OL.cameUp);
ok(OL.bootOver.formed && saysIt(OL.bootOver), '…a start pressed before that next life has read its records, and still out when it reads them, says it at its own end', OL.bootOver);
ok(OL.byItself.formed && OL.byItself.gone === true && OL.byItself.state === 'stopped', '…and a Stop that no person pressed ends the driver on that record, as on any that runs', OL.byItself);
ok(!!OL.kept.by && OL.kept.toast === OLT && OL.armed === true && OL.goesOn === true, '…the same process is still named after a start of VibeSpace, and the tick goes on while a row names one', { kept: OL.kept, armed: OL.armed, goesOn: OL.goesOn });
ok(OL.quiet === true && OL.pressed === true, '…a Stop that names one starts the tick, where nothing else had it going', { quiet: OL.quiet, pressed: OL.pressed });
ok(asksAgain(OL.ended) && OL.over === true && OL.cameStands === true, '…once that process has ended the row names it no more, the tick rests, and nothing says stopped: another one had come into that folder, and nobody had asked it', { ended: OL.ended, over: OL.over, came: OL.came });
ok(OL.next.state === 'failed' && !!OL.next.by && OL.next.by.procs.map((x) => x.pid).join() === String(OL.came) && OL.after.state === 'stopped' && OL.after.by === null && OL.after.toast === 'Stopped Older' && !/NOT stopped/.test(OL.after.said), '…and the press is the way on: it names the one that came, and once that one has ended too it says stopped', { next: OL.next, after: OL.after });
ok(OLf.r2 === 'launch_failed' && OLf.second === 0 && OLf.folder2 && OLf.moment2 === null && OLf.marked2 && OLf.gone === true && OLf.leaseGone === true && OLf.talkStands === true, 'r15769: over such a record a start that fails too, its driver silent once more, carries the folder on as it was, with no moment: the Stop after it ends that driver by its launch file', OLf);
ok(OLs.r2 === 'ready' && OLs.gone === true && !!OLs.second && OLs.leaseStands === true && OLs.talkStands === true, 'r15769: over such a record the next start ends that one driver by its launch file and opens its own, and ends nothing else in the folder', OLs);
ok(noWay.gone === false && noWay.told.state === 'failed' && noWay.again.state === 'failed', 'RED (no moment, no proof at all): the driver VibeSpace started stands, press after press', noWay);
ok(byFolderOnly.gone === true && byFolderOnly.talkStands === false, 'RED (the folder alone taken for a proof): the process that nothing proves is ended', byFolderOnly);
ok(noWord.told.state === 'failed' && noWord.told.by === null && !/cannot prove/.test(noWord.told.toast), 'RED (the fact not kept): the person is told that it is not stopped, and neither why nor what to do', noWord.told);
ok(byHand.told.toast === OLT.replace(String(OL.talk), String(byHand.talk)) && byHand.hand.state === 'failed' && byHand.hand.offered && byHand.hand.by === null && byHand.handSilent.by === null, 'RED (only a person\'s press names what stands): after a Stop by another hand the row has its Stop and no sentence', { hand: byHand.hand, silent: byHand.handSilent });
ok(sentence(onlyAnswers.hand, onlyAnswers.talk) && onlyAnswers.handSilent.state === 'failed' && onlyAnswers.handSilent.by === null, 'RED (only what answers is named): the process stands, silent, and the row has lost its name', onlyAnswers.handSilent);
ok(saidAgain.same.r === 'ready' && saidAgain.same.aside && saidAgain.same.then === 'launch_failed' && saidAgain.same.offered && !!saidAgain.same.by, 'RED (it stays on the start that came up): the next failure says of a former life\'s Stop what nobody asked since', saidAgain.same);
ok(blindMute.blind.state === 'failed' && blindMute.blind.by === null, 'RED (no name where no start is read): the person is told that it is not stopped, and neither why nor what to do', blindMute.blind);
ok(olhRed.r1 === 'launch_failed' && olhRed.gone === false, 'RED (a shared profile left out): no Stop ends that driver', olhRed);
ok(!!oldNumber.other.by && oldNumber.other.toast.includes(`(process ${oldNumber.talk})`), 'RED (the number not read again): the person is asked to end a process that is another one by now', oldNumber.other);
ok(byItself.ended.state === 'stopped' && byItself.cameStands === true, 'RED (the last name gone is taken for nothing stands): the row says stopped over a process that stands', { ended: byItself.ended, came: byItself.came });
ok(wayGone.failedOver.r === 'launch_failed' && wayGone.failedOver.state === 'failed' && wayGone.failedOver.by === null && wayGone.failedNext.by === null && !wayGone.survivor.over.offered && !wayGone.survivor.over.said.includes('survived SIGKILL'), 'RED (the failed start\'s record says nothing of it): the sentence and the Stop are gone while the process stands, and a Stop asked all the same looks nowhere', { over: wayGone.failedOver, next: wayGone.failedNext, survivor: wayGone.survivor });
ok(onlyNamed.failedOver.by !== null && onlyNamed.noName.over.state === 'failed' && onlyNamed.noName.over.by === null && onlyNamed.noName.next.by === null, 'RED (with no name left nothing goes on): the failed start\'s row has no Stop while the process stands', onlyNamed.noName);
ok(notFromTheFirst.failedOver.by !== null && notFromTheFirst.cut.formed && notFromTheFirst.cut.wrote === 'starting' && notFromTheFirst.cut.by === null && !notFromTheFirst.cut.offered, 'RED (kept aside in memory only): VibeSpace ends while that start is out, and its next life says nothing of the process, which stands', notFromTheFirst.cut);
ok(overIt.survivor.over.offered && overIt.meanwhile.formed && overIt.meanwhile.state === 'stopped', 'RED (the row says stopped over it): the Stop pressed while that start is out takes the sentence away, and the browser stands', overIt.meanwhile);
ok(leftAside.wrote.state === 'starting' && leftAside.wrote.aside && leftAside.early.state === 'stopped' && !leftAside.early.offered, 'RED (a cut start not told from one that is out): the Stop says stopped, and the browser stands', leftAside.early);
ok(leftAside.marked.state === 'stopped' && !leftAside.marked.offered, 'RED (the update\'s mark says nothing of it): the same', leftAside.marked);
ok(leftAside.wordless.thrown === 'launch_failed' && leftAside.wordless.state === 'failed' && !leftAside.wordless.offered, 'RED (only what a Stop left goes on): the next failed start\'s row has no Stop', leftAside.wordless);
ok(leftAside.cameUp.state === 'failed' && leftAside.cameUp.offered && leftAside.cameUp.said.endsWith(CLAUSE1), 'RED (it stays on a start that came up): the row says of a browser that ran since what a Stop said before it', leftAside.cameUp);
ok(tooEarly.bootOver.formed && !tooEarly.bootOver.said.includes('survived SIGKILL'), 'RED (told over while that start is out): the start that fails writes over the words, and the row does not say what stands', tooEarly.bootOver);
ok(tooEarly.byItself.formed && tooEarly.byItself.gone === false, 'RED (told over by every Stop): the driver stands after a Stop that no person pressed', tooEarly.byItself);
ok(noMark.r2 === 'ready' && noMark.gone === false && noMark.second === null && noMark.pid === noMark.first, 'RED (an older record not marked): the next start does not look for that driver, and is launched into it', noMark);
ok(noTick.kept.by !== null && noTick.armed === false && noTick.goesOn === false, 'RED (what a row names keeps no tick): after a start of VibeSpace nothing reads that number again', { armed: noTick.armed, goesOn: noTick.goesOn });
ok(notStarted.quiet === true && notStarted.pressed === false, 'RED (the Stop starts no tick): the same after a press', { quiet: notStarted.quiet, pressed: notStarted.pressed });
ok(laterMoment.r2 === 'launch_failed' && laterMoment.moment2 !== null && laterMoment.gone === false && /it was born before this record/.test(laterMoment.said), 'RED (the failed start writes its own moment over it): the driver is older than its record, and no Stop ends it', laterMoment);
// r16149 (b): THE DOOR IS NAMED AT THE ACT. The sweep looks once more before its first signal; where a hold has reached the record by then nothing is
// signalled, and nothing is noted: the journal said of a browser that ended later which door had acted on it last, and named an act that was not done
const SLG = require('../src/server/signal-ledger.js');
const lastLook = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  let table = []; const kk = mk(Kmod, tag, { daemonTable: async () => table }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Look ' + tag }, { owner: { kind: 'instance', id: null } }), n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null;
  if (first) { hold(first.pid); table = [driverRow(first, `vs-${p.id}`, tag)]; } setMode('info', null);
  const rec = recOf(kk, p.id) || {}, door = () => (kk._doorOf(p.id) || {}).name || null, press = async () => { try { await kk.stop(p.id, { why: 'user' }); } catch { /* read below */ } }, was = { alive: BF.pidAlive, note: SLG.noteSignal }, out = { r1: r1.thrown && r1.thrown.code, before: door(), landed: false, atSignal: null };
  BF.pidAlive = (pid) => { if (first && pid === first.pid && !out.landed) { out.landed = true; rec.held = { why: 'a scene\'s hold', whose: 'another', at: Date.now() }; } return was.alive(pid); };   // the hold lands as that last look begins
  try { await press(); } finally { BF.pidAlive = was.alive; }
  out.after = door(); out.stands = !!first && stands(first.pid); delete rec.held;
  SLG.noteSignal = (pid, ...a) => { if (first && pid === first.pid && out.atSignal === null) out.atSignal = door(); return was.note(pid, ...a); };   // the hold lifted: the same press acts, and what is noted by its first signal is read there
  try { await press(); } finally { SLG.noteSignal = was.note; }
  out.gone = first ? await waitGone(first.pid) : null; kk.shutdown(); return out;
};
const LAST = await lastLook(K, 'lk'), lastRed = await lastLook(copyOf('named-before-the-look', [['first: () => noteDoor(', 'first: /* RED: noted as the sweep comes to it */ noteDoor(', 'the door named at the act']]), 'rlk');
ok(LAST.r1 === 'launch_failed' && LAST.landed && LAST.stands && LAST.after === LAST.before && /^the stop \(user\): its namespace's session /.test(String(LAST.atSignal)) && LAST.gone === true, 'r16149 (b): a hold lands as a Stop looks once more: nothing is signalled and no act is noted; once it is lifted the same press ends that driver, its door noted before the signal', LAST);
ok(lastRed.landed && lastRed.stands && lastRed.after !== lastRed.before && /its namespace's session/.test(String(lastRed.after)), 'RED (noted before the look): the note names an act that was not done', lastRed);
// …and WHOSE IT IS by every answer its launch file can give: another path to this data folder (ours), a path that cannot be read (left, and read again at
// the next press), another VibeSpace's (left, and told as that also where it is left for its age: its browser had run long before this record's open)
const whose = async (Kmod, tag, { road, twice = false }) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  const D = path.join(ROOT, 'data-' + tag), by = path.join(ROOT, 'by-' + tag), stranger = path.join(ROOT, 'data-the-original'); fs.mkdirSync(path.join(D, 'browser-env'), { recursive: true });
  const named = road === 'old' ? stranger : by; if (road !== 'old') fs.symlinkSync(road === 'loop' ? by : D, by);   // loop: a link to itself, which no read resolves
  let table = []; const kk = mk(Kmod, tag, { daemonTable: async () => table }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Whose ' + tag }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`, talk = besideIt(sess); await sleep(50);   // that one is older than the open below
  const n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null, d = road === 'old' ? talk : first; if (first) hold(first.pid);
  if (first) { if (road === 'old') talk.answers(first.runDir); const row = driverRow(d, road === 'old' ? 'vs-bk-0000feed' : sess, tag, { ns: sess }); row.env.AGENT_BROWSER_CONFIG = path.join(named, 'browser-env', 'machine.json'); table = [row]; }
  setMode('info', null);
  const press = async () => { try { await kk.stop(p.id, { why: 'user' }); } catch { /* read below */ } const b = (kk.list().browsers || {})[p.id] || {}; return { state: b.state, by: b.standingBy || null, said: String(b.lastError || '') }; };
  const out = { r1: r1.thrown && r1.thrown.code, pid: d && d.pid, named, ...(await press()) }; out.gone = d ? (Kmod === K && road === 'alias' ? await waitGone(d.pid) : !stands(d.pid)) : null;
  if (twice) { fs.unlinkSync(by); fs.symlinkSync(D, by); out.next = await press(); out.goneNext = d ? (Kmod === K ? await waitGone(d.pid) : !stands(d.pid)) : null; }   // that path can be read by now, and it is this data folder
  kk.shutdown(); return out;
};
const THERE = (o) => o.gone === false && o.state === 'failed' && !!o.by && o.by.what === 'elsewhere' && o.by.folder === o.named && o.by.procs.map((x) => x.pid).join() === String(o.pid);
const WA = await whose(K, 'wa', { road: 'alias' }), WL = await whose(K, 'wl', { road: 'loop', twice: true }), WO = await whose(K, 'wo', { road: 'old' });
ok(WA.r1 === 'launch_failed' && WA.gone === true && WA.by === null && !/NOT stopped/.test(WA.said), 'r15769: a driver whose launch file is named by another path to this data folder is this VibeSpace\'s: the Stop reads that path, and ends it', WA);
ok(WL.r1 === 'launch_failed' && THERE(WL) && /its launch config lies in a folder that could not be read: not proven, left/.test(WL.said), '…by a path that could not be read it is left, and told by the folder it names, never as one to end', WL);
ok(WL.goneNext === true && WL.next.state === 'stopped' && WL.next.by === null, '…and the next press reads that path again: it is this data folder by then, and the driver is ended', WL.next);
ok(WO.r1 === 'launch_failed' && THERE(WO) && /it was born before this record: not proven, left/.test(WO.said), '…another VibeSpace\'s browser that had run long before this record\'s open is told as that, never as one to end', WO);
const waRed = await whose(copyOf('another-path-not-read', [['dirsRead.add(dir); const at = Date.now(); await readConfigDir(cfg, { again: true }); readFor += Date.now() - at; }', '}   /* RED: that path is not read */', 'another path read before it is judged']]), 'rwa', { road: 'alias' });
const wlRed = await whose(copyOf('unread-is-no-folder', [['folder = file && here !== true ?', 'folder = file && here === false ?', 'the folder a path names, read or not']]), 'rwl', { road: 'loop' });
const wnRed = await whose(copyOf('read-once-for-good', [['await readConfigDir(cfg, { again: true });', 'await readConfigDir(cfg);', 'read again at a press']]), 'rwn', { road: 'loop', twice: true });
const woRed = await whose(copyOf('the-left-unread', [['const { folder } = d.unproven ? await fileOf(d) : {};', 'const { folder } = {};', 'whose file a process left for its age runs with']]), 'rwo', { road: 'old' });
ok(waRed.gone === false && waRed.state === 'failed', 'RED (that path not read): this VibeSpace\'s own driver stands after the Stop', waRed);
ok(wlRed.gone === false && !!wlRed.by && wlRed.by.what === 'unproven', 'RED (a path not read says nothing of its folder): the person is asked to end what may be another VibeSpace\'s living browser', wlRed);
ok(THERE(wnRed) && wnRed.goneNext === false, 'RED (read once for the whole life of the hub): the next press leaves it too', wnRed);
ok(woRed.gone === false && !!woRed.by && woRed.by.what === 'unproven', 'RED (the file of what is left for its age not read): the person is asked to end another VibeSpace\'s living browser', woRed);
// …and A PATH THAT DOES NOT ANSWER COSTS ONE READ: its folder is asked no second time while the first read is out, however often a person presses, and a
// press begins no further read once one read's bound has passed. Three sessions of that folder, each with a launch file in another one
const unanswered = async (Kmod, tag, { presses = 3, answers = false } = {}) => {   // answers: they answer after those presses, too late for them, and one more press is made
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  const D = path.join(ROOT, 'data-' + tag, 'browser-env'); fs.mkdirSync(D, { recursive: true });
  let table = []; const kk = mk(Kmod, tag, { daemonTable: async () => table, pathReadMs: 200 }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Unread ' + tag }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`;
  const n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null, two = ['vs-bk-0000aaaa', 'vs-bk-0000bbbb'].map((s) => ({ s, ...besideIt(sess, s) }));
  const at = (i) => path.join(ROOT, `far-${tag}-${i}`, 'browser-env');
  if (first) { hold(first.pid); table = [driverRow(first, sess, tag), ...two.map((x) => { x.answers(first.runDir); return driverRow(x, x.s, tag, { ns: sess }); })]; table.forEach((r, i) => { r.env.AGENT_BROWSER_CONFIG = path.join(at(i), 'machine.json'); }); }
  setMode('info', null);
  const asked = [], waits = [], was = fs.promises.realpath, out = { r1: r1.thrown && r1.thrown.code, reads: [] };
  const beat = setInterval(() => { }, 100);   // the reads held here are no work of this process, and the keeper's own bound does not hold it open: this does, until the scene ends
  fs.promises.realpath = (d, ...a) => { if (!String(d).includes(`far-${tag}-`)) return was(d, ...a); asked.push(String(d)); return new Promise((res) => { waits.push(() => res(fs.realpathSync(D))); }); };
  try {
    for (let i = 0; i < presses; i++) { try { await kk.stop(p.id, { why: 'user' }); } catch { /* read below */ } out.reads.push(asked.length); }
    out.most = Math.max(0, ...[0, 1, 2].map((i) => asked.filter((d) => d === at(i)).length)); out.stood = !!first && stands(first.pid);
    if (answers) {   // each is another path to this data folder
      for (const w of waits) w(); await sleep(0); const n = asked.length;
      try { await kk.stop(p.id, { why: 'user' }); } catch { /* read below */ } out.more = asked.length - n; out.state = (recOf(kk, p.id) || {}).state;
      out.gone = first ? (Kmod === K ? await waitGone(first.pid) && await waitGone(two[0].pid) && await waitGone(two[1].pid) : !stands(first.pid)) : null;
    }
  } finally { fs.promises.realpath = was; for (const w of waits) w(); clearInterval(beat); }
  kk.shutdown(); return out;
};
const UN = await unanswered(K, 'un', { answers: true }), unTwice = await unanswered(copyOf('read-while-unanswered', [['if (q && q.late && !q.got) return false;', 'if (q && q.late && !q.got) q = null;   /* RED: asked again while the first read is out */', 'one read of a folder at a time']]), 'rut'), unAll = await unanswered(copyOf('reads-with-no-end', [['|| readFor >= PATH_READ_MS) return;', '/* RED: the reads of a press have no end */) return;', 'the end of a press\'s reads']]), 'rua', { presses: 1 });
const unDropped = await unanswered(copyOf('late-answer-dropped', [['if (q && q.late && !q.got) return false;', 'if (q && q.got) { dirReads.delete(d); q = null; } if (q && q.late) return false;   /* RED: an answer that came late is dropped */', 'an answer that came late is kept']]), 'rud', { answers: true });
ok(UN.r1 === 'launch_failed' && UN.reads.join() === '1,2,3' && UN.most === 1 && UN.stood === true, 'r15769: three launch files whose folders do not answer: a press begins one read and waits for that one, and no folder is read twice while its read is out', UN);
ok(UN.gone === true && UN.state === 'stopped' && UN.more === 0, '…and once they have answered, too late for those presses, the next press takes the answers and asks nothing: they are other paths to this data folder, and all three are ended', UN);
ok(unDropped.gone === false && unDropped.more > 0, 'RED (an answer that came late is dropped): a folder that is always slow is asked anew at every press, and its driver stands', unDropped);
ok(unTwice.most > 1, 'RED (asked again while the first read is out): each press keeps one more thread of the hub', unTwice);
ok(unAll.reads.join() === '3', 'RED (the reads of a press have no end): one press waits for every one of them', unAll);
// …and the place such a record came from: the open says yes, its driver answers, and is gone before its start is read (or it says at once that nothing runs)
const goneNow = async (n0, follow = false) => {   // the driver of that open is ended, as one that went by itself; follow: another stands in its place by the next ask
  const l = launches()[n0], its = createHeld(); hold(l.pid); its.add(its.proc.idOf(l.pid), 'its driver', 'this run'); await endHeld(its); await waitGone(l.pid);
  let after = null; if (follow) { after = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); after.unref(); hold(after.pid); fs.writeFileSync(path.join(ST, `${l.ns}.${l.sess}.json`), JSON.stringify({ pid: after.pid })); }
  return { ...l, after };
};
const goneFirst = async (Kmod, tag, { quiet = false, ends = false, follow = false } = {}) => {
  fresh(); setMode('open', 'ok');
  let first = null; const n0 = launches().length, rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } });
  const kk = mk(Kmod, tag, { daemonTable: async () => [], runtime: Object.assign(Object.create(rt0), { cdpUrl: async () => ({ ok: false, url: null }), info: async (...a) => {
    if (first || launches().length === n0) return rt0.info(...a);
    first = await goneNow(n0, follow); talk.answers(first.runDir);   // it answered, and is gone
    return { ok: true, active: !quiet, pid: quiet ? null : first.pid, socketDir: first.runDir, raw: { code: 0, killed: false } };
  } }) }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Gone first ' + tag }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`, talk = besideIt(sess); await sleep(50);
  const r = await start(kk, p.id), rec = { ...(recOf(kk, p.id) || {}) }, after = first && first.after;
  try { await kk.stop(p.id, { why: 'user' }); } catch { /* read below */ }
  const out = { r: r.thrown && r.thrown.code, said: String(rec.lastError || ''), driver: !!first, left: rec.openLeft && rec.openLeft.what, afterGone: after ? (Kmod === K ? await waitGone(after.pid) : !stands(after.pid)) : null, stopSaid: String((recOf(kk, p.id) || {}).lastError || ''), folder: rec.socketDir || null, moment: rec.starttime == null ? null : String(rec.starttime), talkStands: ends ? !(await waitGone(talk.pid)) : stands(talk.pid) };
  kk.shutdown(); return out;
};
const goneFirstOwn = async (Kmod, tag) => {   // the same on a conversation's own browser: no Stop sweeps its folder, and its record keeps none without a moment either
  fresh(); setMode('open', 'ok');
  let first = null; const n0 = launches().length, rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } });
  const kk = mk(Kmod, tag, { runtime: Object.assign(Object.create(rt0), { info: async (...a) => {
    if (first || launches().length === n0) return rt0.info(...a);
    first = await goneNow(n0);
    return { ok: true, active: true, pid: first.pid, socketDir: first.runDir, raw: { code: 0, killed: false } };
  } }) }); await kk._facts.probeVersion();
  const env = await BE.create({ dataDir: path.join(ROOT, 'env-' + tag), homeDir: HOME, serverSetting: () => undefined, log }).envFor({ browserKey: KEY, cwd: HOME });
  let thrown = null; try { await kk.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-d62d-' + tag, envPairs: env.pairs, sessionName: 'd62d ' + tag, variant: env.variant }); } catch (e) { thrown = e && e.code; }
  const rec = Object.values(kk._reg().browsers || {}).find((x) => x && x.state === 'failed') || {}, out = { thrown, driver: !!first, said: String(rec.lastError || ''), folder: rec.socketDir || null, moment: rec.starttime == null ? null : String(rec.starttime) };
  kk.shutdown(); return out;
};
const UNREAD = "      if (info.pid && born == null && F.startsReadable()) { await failedOpen(rec, { ns, dir: p.dir, runDir: runDirN, openAt: openAtN, prev: prevRec, subject: `${profileId}` }); rec.state = 'failed'; rec.endedAt = now(); rec.lastError = unrecordedLaunch(info.pid); commit(); throw namedError('launch_failed', rec.lastError); }";
const byFolder = copyOf('a-folder-with-no-moment', [['rec.socketDir = born == null && F.startsReadable() ? null : info.socketDir;', 'rec.socketDir = info.socketDir;   /* RED: the folder of a driver whose start was never read */', 'the folder with its moment'], ['rec.socketDir = rec.starttime == null && F.startsReadable() ? null /* r15745: never without its moment */ : info.socketDir;', 'rec.socketDir = info.socketDir;', 'the same on a conversation\'s own'], BY_FOLDER]);   // stale-pins: kept — the red's planted form is the line r15745 replaced
const GF = await goneFirst(K, 'gf'), GQ = await goneFirst(K, 'gq', { quiet: true }), gfRed = await goneFirst(copyOf('taken-unread', [[UNREAD, UNREAD.replace('if (info.pid', 'forgetOpen(rec); rec.socketDir = info.socketDir; if (info.pid').replace(/ await failedOpen\(.*?\}\);/, ''), 'the record before the start is read'], BY_FOLDER]), 'rgf', { ends: true }), gqRed = await goneFirst(byFolder, 'rgq', { quiet: true, ends: true });
ok(GF.r === 'launch_failed' && GF.driver && /was gone right after its launch/.test(GF.said) && GF.folder === null && GF.moment === null && GF.talkStands === true, 'r15745: a driver gone between its answer and the reading of its start leaves no folder on the record, and the Stop ends nothing by it', GF);
ok(GQ.r === 'launch_failed' && GQ.driver && /did not report itself active/.test(GQ.said) && GQ.folder === null && GQ.moment === null && GQ.talkStands === true, '…the same where the open says yes and the driver then says that nothing runs', GQ);
ok(gqRed.driver && gqRed.folder !== null && gqRed.moment === null && gqRed.talkStands === false, 'RED (the folder stays with no moment, and is taken for a proof): the Stop ends a conversation\'s session this start never made', gqRed);
ok(gfRed.driver && gfRed.folder !== null && gfRed.moment === null && gfRed.talkStands === false, 'RED (the release\'s form of the other one: the record takes what was not read): the same', gfRed);
// what stands in that driver's place by then was born under this open: the failure judges it by the open's own moment, as any failed open's
const GN = await goneFirst(K, 'gn', { follow: true }), gnRed = await goneFirst(copyOf('unread-not-judged', [[UNREAD, UNREAD.replace(/ await failedOpen\(.*?\}\);/, ' /* RED: nothing is judged */'), 'the judgement of an unread start']]), 'rgn', { follow: true });
ok(GN.r === 'launch_failed' && GN.driver && GN.left === 'ended' && GN.afterGone === true && GN.folder === null && GN.talkStands === true, 'r15745: another driver process stands in its place by then, born under this open: that failure ends it by its folder and its moment, and no session beside it', GN);
ok(gnRed.r === 'launch_failed' && gnRed.driver && gnRed.afterGone === false && gnRed.folder === null && !/still stands/.test(gnRed.stopSaid), 'RED (nothing is judged): it stands, and the Stop after it, with no folder on the record, neither ends nor names it', gnRed);
const GE = await goneFirstOwn(K, 'ge'), geRed = await goneFirstOwn(byFolder, 'rge');
ok(GE.thrown === 'launch_failed' && GE.driver && /was gone right after its launch/.test(GE.said) && GE.folder === null && GE.moment === null, 'r15745: a conversation\'s own browser the same: no folder without its moment', GE);
ok(geRed.thrown === 'launch_failed' && geRed.driver && geRed.folder !== null && geRed.moment === null, 'RED (the release): its failed record keeps the folder and no moment', geRed);
// a Stop pressed while the start of a shared profile is failing: the driver that failure leaves is ended by that Stop
const pressed = async (Kmod, tag, { site = null } = {}) => {   // site: the open said yes, and its driver was gone before its start was read ('unread'), or said that nothing runs ('quiet'); another stands in its place
  fresh(); setMode('open', site ? 'ok' : 'fail-after-daemon');
  let asks = 0, go = null, first = null; const press = new Promise((r) => { go = r; }), rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } });
  const kk = mk(Kmod, tag, { daemonTable: async () => [], runtime: Object.assign(Object.create(rt0), { info: async (...a) => {
    if (site && !first) { if (launches().length === n0) return rt0.info(...a); first = await goneNow(n0, true); return { ok: true, active: site === 'unread', pid: site === 'unread' ? first.pid : null, socketDir: first.runDir, raw: { code: 0, killed: false } }; }
    if (asks++ > 0) return rt0.info(...a); await press; return NO_WORD; }, cdpUrl: async () => ({ ok: false, url: null }), closeAll: async () => ({ ok: true, code: 0, stdout: '', stderr: '' }) }) }); await kk._facts.probeVersion();   // the failed start's own ask waits for the press, and has no answer; the Stop's has
  const p = kk.createProfile({ label: 'Pressed ' + tag }, { owner: { kind: 'instance', id: null } }); kk.profile(p.id).sharing = 'instance';
  const n0 = launches().length, going = start(kk, p.id), formed = await until(() => asks === 1), state = (recOf(kk, p.id) || {}).state, stop = kk.stop(p.id, { why: 'user' }); for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); go();   // the Stop is on its way, over a record that still reads «starting»
  const r = await going; await stop; const l = site ? first && first.after : launches().slice(n0)[0] || null; if (l) hold(l.pid);
  const out = { formed: formed && !!l, state, r: r.thrown && r.thrown.code, gone: l ? await waitGone(l.pid) : null, unresolved: !!(recOf(kk, p.id) || {}).openUnresolved }; kk.shutdown(); return out;
};
const PS = await pressed(K, 'ps'), psRed = await pressed(copyOf('a-live-stop-of-a-shared-one', [['rec.openUnresolved && isMediated(p) ? LATE_OPEN : why', 'why', 'the Stop pressed meanwhile']]), 'rps');
ok(PS.formed && PS.state === 'starting' && PS.r === 'launch_failed' && PS.gone === true && !PS.unresolved, 'r15371: a Stop pressed on a shared profile while its start fails: the driver which that start left is ended by it', PS);
ok(psRed.formed && psRed.gone === false && psRed.unresolved, 'RED (its folder never looked at): that driver stands after the Stop', psRed);

const PU = await pressed(K, 'pu', { site: 'unread' }), PQ = await pressed(K, 'pq', { site: 'quiet' }), early = copyOf('failed-before-it-is-judged', [[UNREAD, UNREAD.replace('{ await', "{ rec.state = 'failed'; await"), 'an unread start, its state'], ["      if (!info.active) {\n        await failedOpen(", "      if (!info.active) { rec.state = 'failed';   /* RED: the record reads failed while it is judged */\n        await failedOpen(", 'one that says nothing runs, its state']]), puRed = await pressed(early, 'rpu', { site: 'unread' }), pqRed = await pressed(early, 'rpq', { site: 'quiet' });
ok([PU, PQ].every((x) => x.formed && x.state === 'starting' && x.r === 'launch_failed' && x.gone === true && !x.unresolved), 'r15745: a Stop pressed while a start is judged whose driver was gone before its start was read, or said that nothing runs: it waits for that judgement, and ends the driver that stands in its place', { PU, PQ });
ok([puRed, pqRed].every((x) => x.formed && x.state === 'failed' && x.gone === false && x.unresolved), 'RED (the record reads «failed» before the judgement is over): the Stop does nothing, and that driver stands', { puRed, pqRed });

// ── 主开发 r15357 (b): A START BESIDE THE PROFILE's OWN STOP. The record reads ready until that stop is through: a start sent beside it was handed the very
// browser the stop then ended, and read ready over nothing ──
console.log('— r15357: a start pressed while the profile\'s stop is on its way waits for it, and opens a browser of its own');
const beside = async (Kmod, tag, { removed = false } = {}) => {   // removed: a Delete, whose removal comes with the end of its own stop
  fresh(); setMode('open', 'ok');
  let open = null, asked = 0; const gate = new Promise((r) => { open = r; }), its = createHeld(), order = [];
  const rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } });
  const kk = mk(Kmod, tag, { runtime: Object.assign(Object.create(rt0), { closeAll: async () => { asked++; await gate; await endHeld(its); return { ok: true, code: 0, stdout: '', stderr: '' }; } }) });   // the driver's close, held until the start was pressed: it ends that one driver
  await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Beside ' + tag }, { owner: { kind: 'instance', id: null } }), n0 = launches().length, r1 = await start(kk, p.id), first = launches().slice(n0)[0] || null;
  if (first) { hold(first.pid); its.add(its.proc.idOf(first.pid), 'the first driver', 'this run'); }
  let left = null; const stop = kk.stop(p.id, { why: 'user' }).then(() => { order.push('stop'); if (removed) { try { kk.removeProfile(p.id); left = 'removed'; } catch (e) { left = e && e.code; } } }), closing = await until(() => asked === 1);
  let joined = null; const twice = kk.stop(p.id, { why: 'user' }).then((v) => { joined = v.state; }); await until(() => joined, 400); const atOnce = joined;   // a second Stop, before the first is through
  const again = start(kk, p.id).then((v) => { order.push('start'); return v; }); await until(() => order.length > 0, 400);   // time for a start that does not wait to answer: what is judged is the order
  open(); await stop; await twice; const r2 = await again, second = launches().slice(n0)[1] || null; if (second) hold(second.pid);
  const rec = recOf(kk, p.id) || {}, out = { formed: !!first && !!r1.st && r1.st.state === 'ready' && closing, left, atOnce, joined, opened: !!second, order: order.join(), r2: r2.thrown ? r2.thrown.code : r2.st.state, state: rec.state, own: !!second && rec.pid === second.pid && alive(second.pid), firstGone: first ? await waitGone(first.pid) : null };
  kk.shutdown(); return out;
};
const BS2 = await beside(K, 'bs'), bsRed = await beside(copyOf('a-start-beside-its-stop', [['    while (stopsNow.has(profileId)) await stopsNow.get(profileId);', '', 'the wait for the stop in flight']]), 'rbs');
ok(BS2.formed && BS2.order === 'stop,start' && BS2.r2 === 'ready' && BS2.state === 'ready' && BS2.own && BS2.firstGone === true, 'r15357 (b): a start pressed while the stop of its profile is on its way waits for it: the old browser is gone, and the row is ready over one of its own', BS2);
ok(bsRed.formed && bsRed.order === 'start,stop' && bsRed.r2 === 'ready' && bsRed.state === 'stopped' && !bsRed.own && bsRed.firstGone === true, 'RED (that wait taken out): «ready» is answered of the browser that is being closed, and nothing runs', bsRed);
// a second Stop beside it is answered at once, as before: the wait for the first one's answer (主开发 r15851) is a paired machine's alone, whose ask can be refused
const bsWaits = await beside(copyOf('a-second-stop-waits', [["why !== 'manager' && !isLocalRec(rec) && stopsIn.has(profileId)", "why !== 'manager' && stopsIn.has(profileId)", 'whose stop is waited for']]), 'rbs2');
ok(BS2.atOnce === 'ready' && bsWaits.formed && bsWaits.atOnce === null && !!bsWaits.joined, 'a second Stop on this computer is answered while the first is on its way (RED: it waits for the first)', { BS2, bsWaits });
// …and it waits for whoever pressed that stop, too: a Delete judges and removes the profile at the end of its own stop
const BD = await beside(K, 'bd', { removed: true }), bdRed = await beside(copyOf('the-start-goes-first', [['setImmediate(done, broke); }; };', 'done(broke); }; };', 'who goes on first']]), 'rbd', { removed: true });
ok(BD.formed && BD.left === 'removed' && BD.r2 === 'not-found' && !BD.opened, 'r15357 (b): a start that waited for the stop of a Delete finds the profile removed, and opens nothing', BD);
ok(bdRed.formed && bdRed.left === 'removed' && bdRed.r2 !== 'not-found', 'RED (the start goes on before the Delete does): it is under way for a profile that the Delete then removes', bdRed);
// a conversation's own browser: its next command comes while the stop is on its way — «does it run» is read after that stop, so its kept folder's gate is asked
const verb = async (Kmod, tag) => {
  fresh(); let gates = 0, open = null, asked = 0; const gate = new Promise((r) => { open = r; }), its = createHeld(), kept = path.join(ROOT, 'kept-' + tag), rt0 = BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST } });
  const kk = mk(Kmod, tag, { daemonTable: async () => [], kept: { startGate: async () => { gates++; return { kept: true }; }, dirOf: () => kept, get: () => null, has: () => false, brief: () => null, noteStart: () => { }, noteStop: () => { }, noteTabs: () => { }, latestOf: () => null },
    runtime: Object.assign(Object.create(rt0), { closeAll: async () => { asked++; await gate; await endHeld(its); return { ok: true, code: 0, stdout: '', stderr: '' }; } }) }); await kk._facts.probeVersion();
  const env = await BE.create({ dataDir: path.join(ROOT, 'env-' + tag), homeDir: HOME, serverSetting: () => undefined, log }).envFor({ browserKey: KEY, cwd: HOME }); fs.mkdirSync(kept, { recursive: true });
  const pairs = [...env.pairs.filter((s) => !/^AGENT_BROWSER_(PROFILE|CONFIG)=/.test(s)), `AGENT_BROWSER_PROFILE=${kept}`];   // its browser runs in its conversation's own kept folder
  const run = async () => { try { return { id: (await kk.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-' + tag, envPairs: pairs, sessionName: tag, variant: env.variant })).profile.id }; } catch (e) { return { code: (e && e.code) || String(e) }; } };
  const n0 = launches().length, a = await run(), first = launches().slice(n0)[0] || null; if (first) { hold(first.pid); its.add(its.proc.idOf(first.pid), 'the first driver', 'this run'); }
  if (!a.id) { kk.shutdown(); return { formed: false, a }; }
  gates = 0;
  const stop = kk.stop(a.id, { why: 'turn-idle' }), closing = await until(() => asked === 1), b = run(); await until(() => gates > 0, 400);   // time for one that does not wait to ask
  const early = gates; open(); await stop; const r = await b, second = launches().slice(n0)[1] || null; if (second) hold(second.pid);
  const out = { formed: !!first && closing, early, gates, r: r.code || 'ready', opened: !!second }; kk.shutdown(); return out;
};
const VB = await verb(K, 'vb'), vbRed = await verb(copyOf('judged-before-the-stop', [['    while (p && stopsNow.has(p.id)) { await stopsNow.get(p.id); p = find(); }', '', 'the wait before «does it run»']]), 'rvb');
ok(VB.formed && VB.early === 0 && VB.gates === 1 && VB.r === 'ready' && VB.opened, 'r15357 (b): a command that comes while the stop of its own browser is on its way: what runs is read after that stop, and the start asks its kept folder\'s gate', VB);
ok(vbRed.formed && vbRed.gates === 0 && vbRed.opened, 'RED (read before): the browser that is being closed is taken for one that runs, and a new one is opened with no gate asked', vbRed);

for (const r of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 64, label: 'B-d62d ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
endOwn();
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
