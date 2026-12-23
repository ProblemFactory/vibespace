#!/usr/bin/env node
// test-browser-driver-proof.mjs — A START OPENS NOTHING IN A DRIVER THAT IS NOT PROVEN VIBESPACE'S OWN (row B-5a6d, 主开发 r16284, lane bl-design).
// The browser driver joins whatever answers in its session's folder, and that folder is named by the profile's id: a driver a person started under that name,
// or one that a copy of the data folder started, answers a start of ours. The release opened in it, and its record named it: a Stop then ended it.
// THE RIG: the real keeper, its real runtime and a stand-in driver whose daemons are real `sleep`s, each with the environment it was started with. The driver is ONE
// function: it answers in this process (a node start for every question made this suite too slow for the fast tier), and ③ asks it as a program, by the product's own
// child. What a process runs with is read from /proc of this run's own daemons alone, here; ③ reads it by the real child too.
//   ① a person's own driver, no launch file: refused by name before anything is opened, and left running; the row and the agent are told
//   ② a driver of a COPY of this data folder: refused as another VibeSpace's; which folder is told to the person alone
//   ③ VibeSpace's own older driver, its record no longer live: proven by its launch file, joined as before
//   ④ …or by the identity the record kept: its number AND its start, and never over a launch file of another folder
//   ⑤ one that came there while the start was on its way, or gave no word before it: refused after the open, which is said; the record never names it
//   ⑥ its process ended since: the row names it no more, and the next start comes up
//   ⑦ what it runs with could not be read: refused, not taken; the next start reads it again
//   ⑧ a start that fails ends no driver of another data folder, though it stands in the folder and is younger than the open
//   ⑨ the common start: one look, nothing asked, nothing read
//   ⑩ the words, in three languages, and the status
//   ⑪ a session that says «active» by a number alone (its driver was cut off, and the number is another process's by now): nothing answers there, the start goes on
//   ⑬ …nor is such a number ended: by a Stop, by the look before a start, by a start that fails; an own driver that hangs is, and a table not read ends nothing
//   ⑫ this life's own launch; this data folder reached by another path; the open's moment not read: VibeSpace's own is joined
//   RED beside each, by a changed copy of the one line it stands on.
// Run: node scripts/test-browser-driver-proof.mjs
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { createHeld, endHeld } from './lib/keeper-record-ends.mjs';

const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname;
const K = require('../src/server/browser-keeper.js'), LIMITS = require('../src/keeper-limits.js'), HMKE = require('../src/server/hub-mark-env.js'), HM = require('../src/browser-human.js'), BF = require('../src/browser-facts.js');
const PM = await import('../src/lib/browser-panel-model.js');
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(20); } return pred(); };

// ── the scratch world ──
const ROOT = scratch('drvproof'); fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'h'), BIN = path.join(ROOT, 'bin'), ST = path.join(ROOT, 'st');
for (const d of [path.join(HOME, '.agent-browser'), BIN, ST]) fs.mkdirSync(d, { recursive: true });
const PATH_ENV = `${BIN}:${path.dirname(process.execPath)}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;
// THE STAND-IN DRIVER. `session info` starts nothing; `open` joins the daemon its state names, else starts one that inherits this call's environment. By file:
// `open` = «fail» (after its daemon started) | «bare» (none started); `comes` = a number: that daemon stands there once an open is asked, never before; `runs-with` = the launch file its new
// daemon carries; `quiet` = the next question gets no word; `hung` = its daemon runs and gives no answer for itself; `stale` = a number the session's file still names, no driver behind it. (The
// real one says «active» in both, and `runtime` null)
function driver(require, E, args) {
  const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
  const st = E.FAKE_AB_STATE, ns = E.AGENT_BROWSER_NAMESPACE || 'default', sess = E.AGENT_BROWSER_SESSION || ns;
  const runDir = (E.AGENT_BROWSER_SOCKET_DIR || (E.XDG_RUNTIME_DIR ? E.XDG_RUNTIME_DIR + '/agent-browser' : E.HOME + '/.agent-browser')) + '/namespaces/' + ns + '/run', f = path.join(st, sess + '.json');
  const said = (n) => { try { return fs.readFileSync(path.join(st, n), 'utf8').trim(); } catch { return ''; } };
  const now = () => { try { const { pid } = JSON.parse(fs.readFileSync(f, 'utf8')); return /^[ZX]/.test(fs.readFileSync('/proc/' + pid + '/stat', 'latin1').split(') ').pop()) ? null : pid; } catch { return null; } };
  const out = (o, rc = 0) => ({ text: typeof o === 'string' ? o : JSON.stringify(o), rc });
  const stands = (pid) => { fs.writeFileSync(f, JSON.stringify({ pid })); fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(path.join(runDir, sess + '.sock'), ''); };
  const [a, b] = args;
  fs.appendFileSync(path.join(st, 'calls.log'), JSON.stringify({ verb: [a, b].filter(Boolean).join(' '), sess }) + '\n');
  if (a === '--version') return out('agent-browser 0.38.1');
  if (a === 'session' && b === 'info') {
    if (said('quiet')) { fs.unlinkSync(path.join(st, 'quiet')); return out({ success: false, error: 'a stand-in: no word' }, 1); }
    const pid = now(), stale = pid ? null : Number(said('stale')) || null;
    return out({ success: true, data: { active: !!(pid || stale), pid: pid || stale, namespace: ns, session: sess, socketDir: runDir, runtime: pid && !said('hung') ? { responding: true } : null } });
  }
  if (a === 'open') {
    if (Number(said('comes'))) stands(Number(said('comes')));
    if (!now() && said('open') !== 'bare') { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { ...E, ...(said('runs-with') ? { AGENT_BROWSER_CONFIG: said('runs-with') } : {}) } }); c.unref(); stands(c.pid); fs.appendFileSync(path.join(st, 'launches.log'), c.pid + '\n'); }
    return said('open') ? out({ success: false, error: 'a stand-in: Chrome exited before its DevTools answered' }, 1) : out({ success: true, data: { ok: true } });
  }
  return a === 'close' ? out({ success: true, data: { closed: true } }) : out({ success: false, error: 'a stand-in: no such verb' }, 1);
}
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}\nconst r = (${driver})(require, process.env, process.argv.slice(2));\nprocess.stdout.write(r.text + '\\n'); process.exit(r.rc);\n`, { mode: 0o755 });
let atOpen = null;   // what happens on the machine while an open is on its way
/** …asked in this process: the runner the product's own runtime is handed. A `close` ends that session's daemon, as the driver's does */
const asked = (_bin, args, o, cb) => { (async () => { if (args[0] === 'open' && atOpen) await atOpen();
  if (args[0] === 'close') { let s = null; try { s = JSON.parse(fs.readFileSync(path.join(ST, `${o.env.AGENT_BROWSER_SESSION}.json`), 'utf8')); } catch { /* none */ } if (s && stands(s.pid)) await endOne(s.pid); }
  return driver(require, o.env, args); })().then((r) => cb(r.rc ? Object.assign(new Error(`a stand-in: ${r.rc}`), { code: r.rc }) : null, r.text + '\n', ''), (e) => cb(e, '', String(e && e.message))); };
const set = (n, v) => { if (v == null) { try { fs.unlinkSync(path.join(ST, n)); } catch { /* none */ } } else fs.writeFileSync(path.join(ST, n), String(v)); };
const lines = (n) => { try { return fs.readFileSync(path.join(ST, n), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const verbs = (from) => lines('calls.log').slice(from).map((l) => JSON.parse(l).verb).filter((v) => v !== '--version');
const statOf = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' '); } catch { return null; } };
const startOf = (pid) => { const s = statOf(pid); return s ? s[19] : null; };
const stands = (pid) => { const s = statOf(pid); return !!s && !/^[ZX]/.test(s[0]); };
// what this run started, HELD by its number and start, ended by both at the end and by nothing else
const held = createHeld();
const hold = (pid) => { const id = Number.isInteger(pid) ? held.proc.idOf(pid) : null; if (id) held.add(id, 'a stand-in daemon', 'this run'); };
const endOne = async (pid) => { const its = createHeld(); its.add(its.proc.idOf(pid), 'that driver', 'this run'); await endHeld(its); return until(() => !stands(pid)); };

// WHAT A PROCESS RUNS WITH, read here for this run's own daemons (the product reads it in one child: ③ goes by that one); every read is counted
let reads = 0, blind = false;
const readHere = async (_cmd, args) => { reads++; if (blind) return { stdout: '', timedOut: true };
  return { stdout: JSON.stringify({ rows: String(args[args.length - 1]).split(',').map((x) => { const [pid, start] = x.split(':'); if (startOf(pid) !== start) return [Number(pid), start, null];
    const e = fs.readFileSync(`/proc/${pid}/environ`, 'latin1').split('\0').find((v) => v.startsWith('AGENT_BROWSER_CONFIG=')); return [Number(pid), start, e ? e.slice(21) : '']; }) }) }; };
HMKE.setRunImpl(readHere);

const log = { log() { }, warn() { }, error() { } };
const dataOf = (tag) => path.join(ROOT, 'data-' + tag);
/** a keeper over a data folder of its own, one profile in it, and what one start of it does */
async function world(Kmod, tag, extra = {}) {
  for (const n of ['open', 'comes', 'runs-with', 'quiet', 'stale', 'hung']) set(n, null); atOpen = null;
  fs.mkdirSync(dataOf(tag), { recursive: true });
  const kk = Kmod.create({ dataDir: dataOf(tag), homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => true, getTelemetry: () => ({ record: () => { } }),
    liveKeys: () => new Set(['bk-0000a5a5']), limits: { ...LIMITS, CONCURRENT_CAP: 9 }, log, now: () => Date.now(), tickMs: 3600e3, install: false, daemonTable: async () => [] /* no look at the machine's own table */,
    runtime: BF.createBrowserRuntime({ env: { PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST }, execFileImpl: asked }), ...extra });
  await kk._facts.probeVersion();
  const p = kk.createProfile({ label: 'Work' }, { owner: { kind: 'instance', id: null } }), sess = `vs-${p.id}`, runDir = `${HOME}/.agent-browser/namespaces/${sess}/run`;
  const w = { kk, p, sess, mine: path.join(dataOf(tag), 'browser-env', `machine-${p.id}.json`), rec: () => (kk._reg().browsers || {})[p.id] || {}, page: () => (kk.list().browsers || {})[p.id] || {},
    socket: () => { fs.mkdirSync(runDir, { recursive: true }); fs.writeFileSync(path.join(runDir, `${sess}.sock`), ''); },
    /** a driver that stands in this profile's session, started by this suite with that launch file (none: a person's own); `later`: it answers once an open is asked */
    driver: async (file = null, { later = false } = {}) => { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { PATH: PATH_ENV, ...(file ? { AGENT_BROWSER_CONFIG: file } : {}) } }); c.unref(); hold(c.pid);
      if (later) set('comes', c.pid); else { w.socket(); fs.writeFileSync(path.join(ST, `${sess}.json`), JSON.stringify({ pid: c.pid })); }
      await sleep(30);   // older than the open by more than one tick of the start clock (10 ms)
      return c.pid; },
    start: async () => { const from = lines('calls.log').length, n0 = lines('launches.log').length, r0 = reads; let st = null, err = null; try { st = await kk.start(p.id); } catch (e) { err = e; }
      for (const l of lines('launches.log').slice(n0)) hold(Number(l));
      return { code: err ? err.code : st.state, err, opened: verbs(from).some((v) => v.split(' ')[0] === 'open'), asked: verbs(from).filter((v) => v === 'session info').length, reads: reads - r0, launched: Number(lines('launches.log').slice(n0)[0]) || null, pid: w.rec().pid || null }; },
    end: () => kk.shutdown() };
  return w;
}
const MC = mutantCopies('driver-proof', REPO), SRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
const copyOf = (tag, edits) => MC.load('src/server/browser-keeper.js', edits.reduce((t, [from, to]) => anchored(t, from, to, `test-browser-driver-proof ${tag}`), SRC), tag);
const LOOK = ['if (stood && !stood.ours) throw notOurs(stood);', '/* RED: what answers there already is not judged */'], AFTER = ['if (!w.ours && (openAtN != null || w.sure)) throw notOurs({ pid: info.pid,', 'if (false) throw notOurs({ pid: info.pid,'];
const FILE = ["    if (here === true) return { ours: true, folder: null };\n", '    /* RED: the launch file is no proof */\n'];
const release = copyOf('release', [LOOK, AFTER]);   // both looks out: the release's start
const COPY = path.join(ROOT, 'the-copy', 'data'), copyFile = path.join(COPY, 'browser-env', 'machine-of-the-copy.json');
/** some program of this machine: no driver, and it names no launch file */
const stranger = () => { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { PATH: PATH_ENV } }); c.unref(); hold(c.pid); return c.pid; };
const short = (r) => ({ code: r.code, opened: r.opened, pid: r.pid, reads: r.reads });

// ── ① ──
console.log('— ① a driver a person started under that name');
const alone = async (Kmod, tag, file, { stops = Kmod !== K } = {}) => {   // stops: a red's Stop, whose end of that driver is read
  const w = await world(Kmod, tag), pid = await w.driver(file === 'copy' ? copyFile : file || null), r = await w.start(), page = w.page(), rec = { ...w.rec() };
  let stop = null; if (stops) { try { await w.kk.stop(w.p.id, { why: 'user' }); } catch { /* read below */ } stop = await until(() => !stands(pid), 3000); } const out = { w, pid, r, page, rec, stop, stands: stands(pid) }; if (Kmod !== K) w.end(); return out; };
const A1 = await alone(K, 'person'), a1 = await alone(release, 'person-red');
ok(A1.r.code === 'driver_not_ours' && A1.r.err.holderPid === A1.pid && A1.r.err.why === 'unproven' && !A1.r.opened && A1.stands, 'refused by its name and its process number before anything is opened, and that driver is left running', { ...short(A1.r), stands: A1.stands });
ok(a1.r.code === 'ready' && a1.r.opened && a1.r.pid === a1.pid && a1.stop === true, 'RED, the release: it opens in it, the record names it as its own, and the person\'s Stop ends the stranger', { ...short(a1.r), ended: a1.stop });
ok(A1.rec.state === 'failed' && A1.rec.pid === null && !A1.rec.openUnresolved && A1.page.openLeft.what === 'stranger' && A1.page.openLeft.pid === A1.pid && A1.rec.lastError === A1.r.err.message.replace(` (pid ${A1.pid})`, '') && A1.r.err.message.includes(`(pid ${A1.pid})`) && /cannot prove it started.*Nothing was opened\. /.test(A1.r.err.message) && A1.r.err.opened === undefined, 'the record says failed and names no driver of its own; the row has the process to end, an agent reads its number in the error, and never in the record\'s sentence, which is read long after', { state: A1.rec.state, left: A1.page.openLeft, said: A1.rec.lastError });

// ── ② ──
console.log('— ② a driver of a copy of this data folder');
const A2 = await alone(K, 'copy', 'copy'), agentSees = (kk, id) => { const v = (((kk.statusFor('bk-0000a5a5') || {}).leases || []).find((l) => l.profileId === id) || {}).browser || null; return v; };
ok(A2.r.code === 'driver_not_ours' && A2.r.err.why === 'elsewhere' && !A2.r.opened && A2.stands && (A2.page.openLeft || {}).folder === COPY && /another VibeSpace folder/.test(A2.r.err.message) && !A2.r.err.message.includes(COPY), 'refused as another VibeSpace folder\'s, and left running; the row names that folder, the error an agent reads does not', { ...short(A2.r), left: A2.page.openLeft, said: A2.r.err && A2.r.err.message });
const anyFile = await alone(copyOf('any-file', [['    if (here === true) return { ours: true', '    if (file) return { ours: true']]), 'copy-red', 'copy', { stops: false });
ok(anyFile.r.code === 'ready' && anyFile.r.pid === anyFile.pid, 'RED, any launch file taken for a proof: the start opens in the other VibeSpace\'s browser', short(anyFile.r));
const byHand = path.join(ROOT, 'by-hand', 'mine.json'), A5 = await alone(K, 'by-hand', byHand), a5 = await alone(copyOf('any-other', [['elsewhere: here === false && !!folder', 'elsewhere: here === false && !!file']]), 'by-hand-red', byHand, { stops: false });
A5.w.end();
ok(A5.r.code === 'driver_not_ours' && A5.r.err.why === 'unproven' && !A5.r.opened && A5.stands && A5.page.openLeft.folder === undefined && /cannot prove it started/.test(A5.r.err.message) && a5.r.err.why === 'elsewhere', 'a launch file of a person\'s own, in no VibeSpace folder: refused as not proven (RED, any file that is not ours: a person is sent to a VibeSpace that does not exist)', { ...short(A5.r), why: A5.r.err && A5.r.err.why, red: a5.r.err && a5.r.err.why });
{ const views = (Kmod, tag) => { const D = dataOf(tag), id = 'bp-0000a5a5', key = 'bk-0000a5a5'; fs.mkdirSync(D, { recursive: true });   // the agent's view of such a record, by the call it makes
    const rows = { version: 1, profiles: [{ id, label: 'Work', provider: 'chromium', dir: path.join(D, 'p'), createdAt: 1, owner: { kind: 'instance', id: null } }], browsers: { [id]: { profileId: id, ns: `vs-${id}`, pid: null, starttime: null, state: 'failed', endedAt: 1, lastError: 'was not started', openLeft: { what: 'stranger', kind: 'named', pid: process.pid, starttime: startOf(process.pid), folder: COPY, at: 1 } } }, leases: [{ profileId: id, browserKey: key, sessionId: 's', attachedAt: 1, lastUsedAt: 1 }] };
    fs.writeFileSync(path.join(D, 'browser-profiles.json'), JSON.stringify(rows));
    const kk = Kmod.create({ dataDir: D, homeDir: HOME, env: () => ({ PATH: PATH_ENV, HOME, FAKE_AB_STATE: ST }), broadcast: () => { }, serverSetting: () => undefined, serverNotice: () => true, getTelemetry: () => ({ record: () => { } }), liveKeys: () => new Set([key]), limits: LIMITS, log, now: () => Date.now(), tickMs: 3600e3, install: false });
    const page = (kk.list().browsers || {})[id] || {}, agent = agentSees(kk, id); kk.shutdown(); return { page: (page.openLeft || {}).folder || null, agent: agent ? JSON.stringify(agent).includes(COPY) : 'no lease' }; };
  const v = views(K, 'view'), vr = views(copyOf('told', [['    if (rest.openLeft && rest.openLeft.folder) rest.openLeft', '    if (false) rest.openLeft']]), 'view-red');
  ok(v.page === COPY && v.agent === false && vr.agent === true, 'the other folder\'s place reaches the page and no agent (RED: an agent is handed it)', { v, vr }); }

// ── ③ ──
console.log('— ③ VibeSpace\'s own older driver, its record no longer live');
const own = async (Kmod, tag, real = false) => { const w = await world(Kmod, tag, real ? { runtime: undefined } : {}), pid = await w.driver(w.mine); if (real) HMKE.setRunImpl(null); let r; try { r = await w.start(); } finally { HMKE.setRunImpl(readHere); } w.end(); return { r, pid }; };
const A3 = await own(K, 'own', true), a3 = await own(copyOf('no-file', [FILE]), 'own-red');
ok(A3.r.code === 'ready' && A3.r.pid === A3.pid && A3.r.launched === null, 'its launch file is this data folder\'s: it is joined, as before (the driver asked and the process read by the product\'s own children)', short(A3.r));
ok(a3.r.code === 'driver_not_ours', 'RED, the launch file no proof (its age alone would say the same): VibeSpace refuses its own older driver', short(a3.r));

// ── ④ ──
console.log('— ④ by the identity its record kept');
const kept = async (tag, { file = null, start = null, foreign = false, Kmod = K } = {}) => { const w = await world(Kmod, tag), pid = await w.driver(file); w.kk._reg().browsers[w.p.id] = { profileId: w.p.id, ns: w.sess, pid, starttime: start || Number(startOf(pid)), socketDir: null, state: 'stopped', ...(foreign ? { foreign: 'path' } : {}) }; const r = await w.start(); w.end(); return { r, pid }; };
const B1 = await kept('kept'), B2 = await kept('kept-other-start', { start: 7 }), B3 = await kept('kept-copied', { file: copyFile }), B4 = await kept('kept-foreign', { foreign: true });
ok(B1.r.code === 'ready' && B1.r.pid === B1.pid, 'a driver that carries no launch file, and is the very process the record kept: joined', short(B1.r));
ok([B2, B3, B4].every((x) => x.r.code === 'driver_not_ours' && !x.r.opened) && B3.r.err.why === 'elsewhere', 'the same number with another start; a record copied with the folder, whose driver runs with the ORIGINAL\'s file; a record not proven this VibeSpace\'s: refused', [B2, B3, B4].map((x) => short(x.r)));
const noId = await kept('kept-red', { Kmod: copyOf('no-identity', [['    if (here === null && prevRec', '    if (false && prevRec']]) }), first = await kept('kept-red2', { file: copyFile, Kmod: copyOf('identity-first', [['    if (here === null && prevRec', '    if (prevRec']]) });
ok(noId.r.code === 'driver_not_ours' && first.r.code === 'ready' && first.r.pid === first.pid, 'RED, the identity no proof: the record\'s own driver is refused; RED, the identity over the launch file: a copied record takes the original\'s driver', { noId: short(noId.r), first: short(first.r) });

// ── ⑤ ──
console.log('— ⑤ one that came there while the start was on its way');
const meanwhile = async (Kmod, tag, file = null, { quiet = false } = {}) => { const w = await world(Kmod, tag), pid = await w.driver(file === 'mine' ? w.mine : file, { later: !quiet }); if (quiet) set('quiet', 1); const r = await w.start(), rec = { ...w.rec() }; w.end(); return { r, pid, rec, stands: stands(pid) }; };
const C1 = await meanwhile(K, 'meanwhile'), c1 = await meanwhile(copyOf('looked-once', [AFTER]), 'meanwhile-red'), C2 = await meanwhile(K, 'meanwhile-own', 'mine'), C3 = await meanwhile(K, 'quiet', copyFile, { quiet: true });
ok(C1.r.code === 'driver_not_ours' && C1.r.opened && C1.rec.pid === null && C1.rec.state === 'failed' && C1.stands && C1.rec.openLeft.pid === C1.pid, 'the open went into it: the start is refused then, the record never names it, and it is left', { ...short(C1.r), rec: C1.rec.pid });
ok(c1.r.code === 'ready' && c1.r.pid === c1.pid && C2.r.code === 'ready' && C2.r.pid === C2.pid, 'RED, looked at once, before the open: the record takes it; VibeSpace\'s own that answers late is joined', { red: short(c1.r), own: short(C2.r) });
ok(C3.r.code === 'driver_not_ours' && C3.r.opened && C3.r.err.why === 'elsewhere' && C3.stands && C3.rec.pid === null, 'one that stood there and gave no word to the first question is judged after the open all the same', short(C3.r));
ok([C1, C3].every((x) => x.r.err.opened === true && x.rec.openLeft.opened === true && /found only after this start had sent that one's browser to an empty page/.test(x.r.err.message) && !/Nothing was opened/.test(x.r.err.message + x.rec.lastError)), '…and there the refusal says what is true: that browser was sent to an empty page', [C1, C3].map((x) => x.r.err.message));

// ── ⑥ ──
console.log('— ⑥ its process ended since');
const D1 = { before: A1.w.page().openLeft }; await endOne(A1.pid); D1.after = A1.w.page().openLeft; D1.kept = A1.w.rec().openLeft; set('comes', null); D1.r = await A1.w.start(); D1.left = A1.w.page().openLeft || null; A1.w.end(); await endOne(A2.pid); D1.copy = A2.w.page().openLeft; A2.w.end();
const d1 = await (async () => { const w = await world(copyOf('names-it-still', [['...strangerNow(rec), held: heldViewOf(', 'held: heldViewOf(']]), 'gone-red'), pid = await w.driver(null), r = await w.start(); await endOne(pid); const left = w.page().openLeft || {}; w.end(); return { code: r.code, pid, left }; })();
ok(D1.before.pid === A1.pid && D1.after.gone === true && [D1.after, D1.copy].every((x) => x.gone === true && ['pid', 'starttime', 'folder'].every((k) => x[k] === undefined)) && D1.kept.pid === A1.pid, 'the row names a process that stands, or none: it says that it is gone; the record itself still has the number', { before: D1.before, after: D1.after, copy: D1.copy });
ok(d1.code === 'driver_not_ours' && d1.left.pid === d1.pid && d1.left.gone === undefined, 'RED, a row that reads the record as it was written: it still tells a person to end a number that is nobody\'s, or somebody else\'s by now', d1);
ok(D1.r.code === 'ready' && D1.r.pid === D1.r.launched && D1.left === null, '…and the next start opens a browser of its own; the row has nothing left to say', short(D1.r));

// ── ⑦ ──
console.log('— ⑦ what it runs with could not be read');
const unread = async (Kmod, tag) => { const w = await world(Kmod, tag), pid = await w.driver(w.mine); blind = true; let r1; try { r1 = await w.start(); } finally { blind = false; } const r2 = await w.start(); w.end(); return { r1, r2, pid }; };
const E1 = await unread(K, 'unread'), e1 = await unread(copyOf('read-once', [['file = row ? row.cfg : null; if (file != null) pathReads.envs.set(k, file);', 'file = row ? row.cfg : null; pathReads.envs.set(k, file == null ? "" : file);']]), 'unread-red');
ok(E1.r1.code === 'driver_not_ours' && !E1.r1.opened && E1.r2.code === 'ready' && E1.r2.pid === E1.pid && E1.r2.reads === 1, 'not read is no proof: refused; the next start reads it again, finds this data folder\'s file and joins it', [short(E1.r1), short(E1.r2)]);
ok(e1.r1.code === 'driver_not_ours' && e1.r2.code === 'driver_not_ours', 'RED, the failed read kept as an answer: VibeSpace\'s own driver is refused for good', [short(e1.r1), short(e1.r2)]);

// ── ⑧ ──
console.log('— ⑧ a start that fails, over a driver of another data folder started in the same second');
const fails = async (Kmod, tag, file = null) => { let table = []; const w = await world(Kmod, tag, { daemonTable: async () => table.concat(lines('launches.log').slice(n0).map((l) => ({ pid: Number(l), ppid: 1, starttime: Number(startOf(Number(l))), startedAt: Date.now(), argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_SESSION: w.sess, AGENT_BROWSER_NAMESPACE: w.sess, AGENT_BROWSER_CONFIG: file || w.mine } }))) }), n0 = lines('launches.log').length;
  set('open', 'fail'); set('runs-with', file); const r = await w.start(), gone = Kmod === K && file ? !stands(r.launched) : await until(() => !stands(r.launched), 3000), rec = { ...w.rec() }; w.end(); return { r, gone, left: rec.openLeft || null }; };
const F1 = await fails(K, 'fails-copy', copyFile), F2 = await fails(K, 'fails-own'), f1 = await fails(copyOf('ends-it', [['const theirs = (!!file && hubFactsOf().configHere(file) !== true) ||', 'const theirs =']]), 'fails-red', copyFile);
ok(F1.r.code === 'launch_failed' && F1.r.launched && !F1.gone && F1.left.what === 'found', 'it stands in this start\'s folder and is younger than its open, and runs with another data folder\'s file: left, and said as found', { gone: F1.gone, left: F1.left });
ok(F2.r.code === 'launch_failed' && F2.gone && F2.left.what === 'ended' && f1.gone === true, 'the start\'s own is ended as before; RED, that file not asked: the other VibeSpace\'s driver is ended', { own: F2.left, red: f1.left });

// ── ⑨ ──
console.log('— ⑨ the common start');
{ const w = await world(K, 'common'), r = await w.start(); w.end();
  const w2 = await world(copyOf('asks-always', [["if (look && look.e && (look.e.code === 'ENOENT' || look.e.code === 'ENOTDIR')) return null;", '/* RED: the driver is asked at every start */']]), 'common-red'), r2 = await w2.start(); w2.end();
  ok(r.code === 'ready' && r.pid === r.launched && r.reads === 0 && r2.asked === r.asked + 1, 'no socket in that session\'s folder: the driver is not asked one question more than before, and no process is read (RED: one ask more at every start)', { ...short(r), asked: r.asked, red: r2.asked }); }

// ── ⑪ ──
console.log('— ⑪ a number in the session\'s file, and no driver behind it');
const cutOff = async (Kmod, tag) => { const w = await world(Kmod, tag), other = stranger(); await sleep(30); w.socket(); set('stale', other); const r = await w.start(); w.end(); return { r, other, stands: stands(other) }; };
const G1 = await cutOff(K, 'cut-off'), g1 = await cutOff(copyOf('by-the-number', [['i && i.active && !i.silent && Number.isInteger(i.pid)', 'i && i.active && Number.isInteger(i.pid)']]), 'cut-off-red');
ok(G1.r.code === 'ready' && G1.r.pid === G1.r.launched && G1.stands, 'the driver itself gave no answer: nothing stands there, and the start brings up its own', { ...short(G1.r), other: G1.other });
ok(g1.r.code === 'driver_not_ours' && g1.r.err.holderPid === g1.other, 'RED, the number believed: VibeSpace\'s own start is refused, and a person is told to end a process that has nothing to do with it', short(g1.r));

// ── ⑬ ──
console.log('— ⑬ such a number is nobody\'s to end');
/** a start whose driver came up and gave no word; then (hangs) that driver goes on and answers nothing, or it is cut off and its number is, by now, a program's started since. And a person's Stop, or the next start */
const after = async (Kmod, tag, act, { hangs = false, unread = false } = {}) => {
  let rows = []; const w = await world(Kmod, tag, { daemonTable: async () => { if (unread) throw new Error('a stand-in: not read'); return rows; } });
  set('open', 'fail'); set('quiet', 1); const r = await w.start(), kept = w.rec().openUnresolved === true; let who = r.launched;
  if (hangs) { set('hung', 1); rows = [{ pid: who, ppid: 1, starttime: Number(startOf(who)), startedAt: Date.now(), argv: ['agent-browser'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_SESSION: w.sess, AGENT_BROWSER_NAMESPACE: w.sess, AGENT_BROWSER_CONFIG: w.mine } }]; }
  else { await endOne(who); who = stranger(); set('stale', who); }
  set('open', null); let then = null; if (act === 'stop') { try { await w.kk.stop(w.p.id, { why: 'user' }); } catch { /* read below */ } } else then = await w.start();
  const rec = { ...w.rec() }; w.end(); return { formed: r.code === 'launch_failed' && kept, stands: stands(who), then: then && then.code, own: !!then && then.pid === then.launched, looks: rec.openUnresolved === true, said: rec.lastError || '' }; };
const NUMBER = ['if (a.silent && a.pid && !rows0.some(', 'if (false && a.pid && !rows0.some('], believed = copyOf('ends-the-number', [NUMBER]);
const N1 = await after(K, 'number-stop', 'stop'), n1 = await after(believed, 'number-stop-red', 'stop'), N2 = await after(K, 'number-start', 'start'), n2 = await after(believed, 'number-start-red', 'start');
ok([N1, n1, N2, n2].every((x) => x.formed) && N1.stands && !N1.looks && N2.stands && N2.then === 'ready' && N2.own && !n1.stands && !n2.stands, 'a program that has the number by now, started after the failed open: the Stop and the next start leave it, nothing stands there, and that start comes up (RED, the number believed: each of them ends it)', { stop: N1, start: N2, redStop: n1, redStart: n2 });
const N3 = await after(K, 'number-unread', 'stop', { unread: true }), n3 = await after(copyOf('unread-is-none', [['if (tableRead) a.active = false; else a.answered = false;', 'a.active = false;']]), 'number-unread-red', 'stop', { unread: true });
ok(N3.formed && n3.formed && N3.stands && N3.looks && /the process table could not be read/.test(N3.said) && !n3.looks, 'the process table not read: nothing is ended, and the record says so and keeps what the next Stop looks for (RED, not read taken for none: the record is clean over a driver nobody looked for)', { N3, n3 });
const N4 = await after(K, 'hangs', 'stop', { hangs: true }), n4 = await after(copyOf('table-not-asked', [['!rows0.some((x) => x && x.pid === a.pid', '![].some((x) => x && x.pid === a.pid']]), 'hangs-red', 'stop', { hangs: true });
ok(N4.formed && n4.formed && !N4.stands && n4.stands, 'VibeSpace\'s own driver that hangs says the very same, and the table has it: ended by the Stop, as before (RED, the table not asked: it stays for good)', { N4, n4 });
const bare = async (Kmod, tag) => { const w = await world(Kmod, tag); let who = null; set('open', 'bare'); atOpen = async () => { who = stranger(); set('stale', who); }; const r = await w.start(), left = w.rec().openLeft || {}; w.end(); return { code: r.code, stands: stands(who), left: left.what }; };
const N5 = await bare(K, 'bare'), n5 = await bare(copyOf('ends-in-a-failure', [[' || (a.silent && !row);', ';']]), 'bare-red');
ok(N5.code === 'launch_failed' && N5.stands && n5.code === 'launch_failed' && !n5.stands, 'a start that fails over such a number ends nothing either (RED: it ends the program)', { N5, n5 });

// ── ⑫ ──
console.log('— ⑫ VibeSpace\'s own, by what else says so');
const again = async (Kmod, tag) => { const w = await world(Kmod, tag), r1 = await w.start(); w.kk._reg().browsers[w.p.id] = { profileId: w.p.id, ns: w.sess, pid: null, starttime: null, socketDir: null, state: 'stopped' }; blind = true; let r2; try { r2 = await w.start(); } finally { blind = false; } w.end(); return { r1, r2 }; };
const H1 = await again(K, 'own-hand'), h1 = await again(copyOf('no-hand', [['    { const h = handStarts.get(profileId); if (same(h, h && h.start)) return', '    { const h = null; if (same(h, h && h.start)) return']]), 'own-hand-red');
ok(H1.r1.code === 'ready' && H1.r2.code === 'ready' && H1.r2.pid === H1.r1.pid && H1.r2.launched === null && H1.r2.reads === 0 && h1.r2.code === 'driver_not_ours', 'what this life started it knows by its own hand, and reads no process for it (RED: it is refused where the process cannot be read)', [short(H1.r1), short(H1.r2), short(h1.r2)]);
const linked = async (Kmod, tag) => { fs.mkdirSync(path.join(dataOf(tag), 'browser-env'), { recursive: true });   // as from the second life of a data folder on: its real path is read once, at the start
  const w = await world(Kmod, tag), link = path.join(ROOT, `link-${tag}`); fs.symlinkSync(dataOf(tag), link); const pid = await w.driver(path.join(link, 'browser-env', path.basename(w.mine))), r = await w.start(); w.end(); return { r, pid }; };
const H2 = await linked(K, 'linked'), h2 = await linked(copyOf('by-the-words', [['    if (file && facts.configHere(file) === null) await readConfigDir(file, { again: true });\n', '\n']]), 'linked-red');
ok(H2.r.code === 'ready' && H2.r.pid === H2.pid && h2.r.code === 'driver_not_ours', 'a launch file of this data folder by another path to it is its own (RED, the folder never read: refused)', [short(H2.r), short(h2.r)]);
const noMoment = async (Kmod, tag, file = null) => { const w = await world(Kmod, tag, { uptimeRead: async () => { throw new Error('a stand-in: not read'); } }); set('runs-with', file); blind = !file; let r; try { r = await w.start(); } finally { blind = false; } w.end(); return r; };
const H3 = await noMoment(K, 'no-moment'), h3 = await noMoment(copyOf('older-for-sure', [['if (!w.ours && (openAtN != null || w.sure)) throw', 'if (!w.ours) throw']]), 'no-moment-red'), H4 = await noMoment(K, 'no-moment-copy', copyFile);
ok(H3.code === 'ready' && H3.pid === H3.launched && h3.code === 'driver_not_ours' && H4.code === 'driver_not_ours' && H4.err.why === 'elsewhere', 'the open\'s own moment not read: the driver it started may be its own and is taken, unless it surely runs with another data folder\'s file (RED: a start refuses the driver it has just started)', [short(H3), short(h3), short(H4)]);

// ── ⑩ ──
console.log('— ⑩ the words and the status');
{ const { default: zh } = await import('../src/lib/i18n-zh.js'), { default: ja } = await import('../src/lib/i18n-ja.js'), tOf = (d) => (s, v = {}) => String((d && d[s]) || s).replace(/\{(\w+)\}/g, (m, k) => (v[k] === undefined ? m : String(v[k]))), T = [null, zh, ja].map(tOf);
  const row = (ol) => T.map((t) => (PM.stateLines({}, { openLeft: ol, w: { t } }).find((l) => l.key === 'open-left') || {}).text || ''), toast = (why) => T.map((t) => HM.humanRefusalText('driver_not_ours', { label: 'Work', pid: 4000777, why }, t));
  const one = row({ what: 'stranger', kind: 'named', pid: 4000777 }), two = row({ what: 'stranger', kind: 'named', pid: 4000777, folder: '/srv/other/data' }), gone = row({ what: 'stranger', kind: 'named', gone: true }), t1 = toast('unproven'), t2 = toast('elsewhere');
  ok([one, two, t1, t2].every((x) => new Set(x).size === 3 && x.every((s) => s.includes('4000777') && !/\{\w+\}/.test(s))) && two.every((s) => s.includes('/srv/other/data')) && [t1, t2].every((x) => x.every((s) => s.includes('Work'))) && new Set(gone).size === 3 && gone.every((s) => s && !/\d{4}/.test(s)), 'the row and the message name the process, the row the other folder too, in English, Chinese and Japanese; one that is gone is named no more', { one, two, gone, t1, t2 });
  const page = (ol) => T.map((t) => (PM.stateLines({}, { openLeft: ol, w: { t } }).find((l) => l.key === 'open-left-page') || {}).text || null), told = page({ what: 'stranger', kind: 'named', pid: 4000777, opened: true }), late = T.map((t) => HM.humanRefusalText('driver_not_ours', { label: 'Work', pid: 4000777, why: 'unproven', opened: true }, t));
  ok(told.every(Boolean) && new Set(told).size === 3 && late.every((s, i) => s === `${t1[i]} ${told[i]}`) && [page({ what: 'stranger', kind: 'named', pid: 4000777 }), page({ what: 'stranger', kind: 'named', gone: true, opened: true })].every((x) => x.every((s) => s === null)), 'where the empty page had gone to that browser the row and the message say so, in the three languages, and nowhere else', { told, late });
  const routes = fs.readFileSync(path.join(REPO, 'src/routes/browser.js'), 'utf8'), live = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8'), { RESTART_HUMAN_CODES, restartRefusalWords } = await import('../src/lib/browser-build-model.js');
  ok(/\n  driver_not_ours: 409,/.test(routes) && RESTART_HUMAN_CODES.includes('driver_not_ours') && T.every((t, i) => restartRefusalWords({ code: 'driver_not_ours', holderPid: 4000777, why: 'elsewhere' }, { label: 'Work', human: HM.humanRefusalText }, t) === t2[i]) && !HM.LAUNCH_CODES.includes('driver_not_ours') && /humanRefusalText\(code, \{[^}]*why: r && r\.why, opened: /.test(live) && /\? \{ opened: true \} : \{\}\),/.test(routes), 'the page is answered 409; Restart and Browse yourself say it in the device\'s language'); }

HMKE.setRunImpl(null);
for (const c of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 20 })) ok(c.pass, c.name, c.detail);
for (const l of lines('launches.log')) hold(Number(l));
await endHeld(held);
try { require('../src/server/child-starter.js').childStarter().closePipe(); } catch { /* none was started */ }
fs.rmSync(ROOT, { recursive: true, force: true });
report();
