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
// fails) or «ok»; `info` = «answer» (default), «refuse» (an answer that is not one: exit 1), «slow» (it answers after a while) or
// «inactive-once» (the first ask after an open answers active:false — the not-active sites); `daemon` = «fresh» (an open never reuses
// a running daemon: a second start's own, 主开发 r10204 (12)).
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
if (a === '--version') { console.log('agent-browser 0.38.1'); process.exit(0); }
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
    getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set([KEY]), limits: { ...LIMITS, CONCURRENT_CAP: 4 }, log, now: () => Date.now(), tickMs: 3600e3, install: false });
};
const start = async (kk, id) => { try { return { st: await kk.start(id), thrown: null }; } catch (e) { return { st: null, thrown: { code: (e && e.code) || null, message: String((e && e.message) || e) } }; } };
const fresh = () => { for (const n of ['open', 'info', 'slow-ms', 'daemon', 'opened']) setMode(n, null); for (const n of fs.readdirSync(ST)) if (n.endsWith('.json')) { try { fs.unlinkSync(path.join(ST, n)); } catch { } } };
const recOf = (kk, id) => (kk._reg().browsers || {})[id] || null;
const journalOf = (id) => lines.filter((l) => l.includes(id) && /a failed start —/.test(l));   // B-ae8c: the journal names a profile by its id (never its label); each scene's id is its own (4 random bytes)

// the keeper's source, for its copies (the reds)
const kSrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
const MC = mutantCopies('failed-start', REPO);
const copyOf = (tag, edits) => { let t = kSrc; for (const [from, to, what, n] of edits) t = n ? anchored(t, from, to, what, { count: n }) : anchored(t, from, to, what); return MC.load('src/server/browser-keeper.js', t, tag); };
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
  const env = be.envFor({ browserKey: KEY, cwd: HOME });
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
  const c0 = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c0.unref(); hold(c0.pid);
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
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'slow'); setMode('slow-ms', 900);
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
  const out = { r1: r1.thrown && r1.thrown.code, r2: r2.thrown && r2.thrown.code, daemon: first && first.pid, kept1: kept1 == null ? null : String(kept1), kept2: kept2 == null ? null : String(kept2), goneAfterStop: first ? await waitGone(first.pid) : null };
  kk.shutdown();
  return out;
};
const L2 = await law2(K, 'l2');
ok(L2.r1 === 'launch_failed' && L2.r2 === 'launch_failed' && L2.kept1 != null && L2.kept2 === L2.kept1 && verdictOf(L2.goneAfterStop === true), 'LAW 2: two failures in a row, the first daemon silent: the record keeps the FIRST open\'s moment (never moved forward over a daemon not resolved), and the person\'s Stop ends that daemon once it answers', L2);
const over = await law2(copyOf('moment-over', [["      rec.starttime = earlier != null && (openAt == null || earlier < openAt) ? earlier : openAt;\n", "      rec.starttime = openAt;   /* RED: the moment overwritten */\n", 'the earlier moment']]), 'rl2');
ok(over.goneAfterStop === false, 'RED (the moment overwritten) — the daemon is older than its record: no Stop proves it, it stands; the LAW 2 leg is red on it', over);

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
const relNI = await namedInactive(copyOf('release-named-inactive', [["        await failedOpen(rec, { ns, dir: p.dir, runDir: runDirN, openAt: openAtN, prev: prevRec, subject: `${profileId}` });   // 主开发 r9685 (row B-d62d): inside this start's lock\n        commit();\n        throw namedError('launch_failed', rec.lastError);", "        commit();\n        throw namedError('launch_failed', rec.lastError);", 'the named not-active site\'s cleanup']]), 'rni');
ok(relNI.gone === false, 'RED (the release at the named not-active site) — the daemon STANDS; the (13) named leg is red on it', relNI);
const ephInactive = async (Kmod, tag) => {
  fresh(); setMode('open', 'ok'); setMode('info', 'inactive-once');
  const kk = mk(Kmod, tag); await kk._facts.probeVersion();
  const be = BE.create({ dataDir: path.join(ROOT, 'env-' + tag), homeDir: HOME, serverSetting: () => undefined, log });
  const env = be.envFor({ browserKey: KEY, cwd: HOME });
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
  const c0 = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c0.unref(); hold(c0.pid);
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
const unreadKeeps = await unreadLeg(copyOf('unread-keeps', [["    if (openAt == null) out = { what: 'unread' };\n    else {", "    if (false) out = { what: 'unread' };   /* RED: asked with no moment */\n    else {", 'the unread shortcut'], ['    if (!eph && openAt != null && (out.what', '    if (!eph && (out.what', 'the kept moment\'s guard']]), 'rur');
ok(unreadKeeps.kept.socketDir != null && unreadKeeps.aliveAfterStop === false, 'RED (a folder kept with no moment — the unit as lined) — the next Stop proves the daemon with no birth bound and ENDS it; the (5) leg is red on it', unreadKeeps);

// ── 主开发 r10204 (6): ONE CLOCK — an uptime that reads earlier than this hub's own start is not a moment ──
console.log('— (6) the two clocks disagree (an uptime earlier than the hub\'s own start): never proven');
const clockLeg = async (Kmod, tag, { gone = false } = {}) => {   // gone: its red reads the older daemon's END, by the wait
  fresh();
  const kk = mk(Kmod, tag, { uptimeRead: async () => '1.00 1.00\n' }); await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Clock ' + tag }, { owner: { kind: 'instance', id: null } });
  const c0 = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c0.unref(); hold(c0.pid);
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
const inherit = async (Kmod, tag) => {
  fresh(); setMode('open', 'fail-after-daemon'); setMode('info', 'refuse');
  let reads = 0;
  const kk = mk(Kmod, tag, { uptimeRead: async () => { reads++; if (reads >= 2) throw new Error('the uptime file could not be read (a stand-in, the second start)'); return fs.readFileSync('/proc/uptime', 'utf8'); } });
  await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Inherit ' + tag }, { owner: { kind: 'instance', id: null } });
  const n0 = launches().length;
  const r1 = await start(kk, p.id);
  const first = launches().slice(n0)[0] || null; if (first) hold(first.pid);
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
const lost = await inherit(copyOf('inheritance-lost', [["    if (!eph && openAt == null && prev && prev.state === 'failed'", "    if (false && !eph && openAt == null && prev && prev.state === 'failed'", 'the inheritance']]), 'rih');
ok(lost.goneAfterStop === false, 'RED (the follow as lined: the inheritance lost when this start\'s moment is unread) — no Stop reaches the first daemon, it stands; the (6) leg is red on it', lost);

for (const r of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 19, label: 'B-d62d ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
endOwn();
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
