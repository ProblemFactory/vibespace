#!/usr/bin/env node
// test-mount-store-writes — B-574d «mounts-and-forwards» (主开发 r4751 / r4758 / r4796, lane nl-mounts). FIVE HUB STORES NO LONGER
// WRITE BY THEIR OWN UNSYNCED TEMP + RENAME: after a power loss such a file could come back empty or torn, the next start held it,
// kept its bytes aside and started EMPTY — the person's storage list, the paired machines' mounts, the plugins' on-switches, the port
// forwards with their public names, «Publish this VibeSpace». THE RATE RULE (r4758 / r4796): a save no person pressed (a dial-in, a
// sweep, a landing, a restart, the start) never waits on the data folder on the hub's loop and never writes what is already there; a
// person's own act lands before it answers.
// FAST, in-process: each store's REAL code over a scratch data folder; the faults are PLACED (a refused sync of the store's own temp;
// a stand-in writer thread that refuses a write) — never a mount, never a child, nothing fetched.
//   W  three stores on THE STORE WRITER (mounts.json, machine-mounts.json, port-forwards.json), a real writer on a stand-in thread:
//      W1 a person's act (a storage added, a pull mount removed, a forward removed, a MACHINE REMOVED — r5036) is ON DISK when it
//         answers — mounts.json and machine-mounts.json AWAIT their landing (B-574d S-mounts, the loop never held: §S), port-forwards.json
//         its own flushSync. RED: the answer made before the landing (mounts.json) / the act's save without its landing (the others)
//      W2 mounts.json: a person's act whose landing FAILS throws not-durable with law F's one sentence, the old file stands, the writer
//         said it, and the change lands once the storage answers; a save no person pressed under the same refusal throws NOTHING (a
//         sweep, a timer, a promise never meet a throw). REDS: the throw taken out; the `now` gate taken out
//      W3 mounts.json and machine-mounts.json keep 0600 through the writer. RED: the writer asked without the mode
//      W4 a landing that FAILED, then an UNCHANGED state (its save asks nothing): the owed write is still written once the storage
//         answers. RED: a producer that answers «nothing to write» for bytes it already handed (the failed ones)
//      W5 a person's DISCONNECT is done first (detached) and its record lands after; a landing that fails answers what is true —
//         detached, notOnDisk (the route's answer, the page says it) — and the record lands once the storage answers. RED: the
//         cure's own first shape (the landing asked before the detach, thrown)
//      W6 r5036, a machine's REMOVAL: ONE landing a removal, AWAITED (B-574d family (4) S-ports, lane bl-windows, r12119: no synchronous
//         flush — the loop never held; one write of the file), NOTHING written for a machine with no forward while nothing is owed (an
//         owed write is landed by a person's act, as every Ports press); EVERY call of the store's unpair in src/ and server.js: the two
//         person roads pass now, the lift's passes none
//      W7 r5156, the same for machine-mounts.json: a machine removed (all its mount records) is ON DISK when the call returns, ONE
//         landing a removal; none for a machine with no record while nothing is owed, ONE when a write is owed; every call of the mounts
//         store's unpair names its side. RED: the writer's road
//      W8 r5156 (S1): a machine's removal hands BOTH stores ONE bound (the writer's flushDeadline): a bound already spent lands neither at
//         the return (each left owed, landed later on the writer) — never one bound a store. RED: the bound not handed down
//      W9 r5225: the bound STARTS at the removal's first landing: a teardown that outlasts the bound (on the writer's own clock, a push's
//         remote unmount on an offline machine: off the loop) never spends it; the bound was taken after it (witnessed); each file is on
//         disk at the return or owed only by the bound's own end (B-3dbd, the two landings share ONE bound — r13735: the end is the
//         WRITER's answer to that landing's own ask, «queued» at the bound, or no ask once the bound was spent; never the clock of the
//         return), and on disk later; the caller hands an EMPTY bound. RED: the bound taken before the awaited teardown — neither file
//         at the return. PLACED (B-3dbd): a writer with a 200 ms bound, each file's write held 60 % of it (the two past the bound: at
//         least one owed by its end, whatever the load); its RED CONTROL is the old form («both on disk at the return»), red there;
//         r13735's RED for the fact: a ports landing that gives up while its bound has time — «OWED WITH THE BOUND UNSPENT»
//   R  THE RATE LEGS — each event repeated N times over a recording writer writes zero or one time. RED each: its gate taken out
//      R1 port-forwards.json: N dial-ins of a machine with no forward and of one whose forward is live
//      R2 port-forwards.json: N heal sweeps of a forward that starts while its republish fails (each sweep one 5-min retry)
//      R3 port-forwards.json: N restarts of a published service (the jobs engine's forward, same label, then its publish, same address)
//      R4 machine-mounts.json: N landings of a pull alone on its folder write none; on a folder it shares with an older-stamped pull, one
//      R5 mounts.json: N connects of a mount already mounted (the watchdog's adopt) write none
//      R6 port-forwards.json, THE CALLER NAMES THE SIDE (r4827): a writer whose store is OWED (pending) while N restarts of a service
//         forward and publish the same address (the jobs engine's calls: no `now`) — the synchronous landing is NEVER asked, nothing
//         written. RED: the cure's tip shape (publish landing «now» whoever calls, the gate stepping aside while a write is owed)
//   D  two stores on the SYNCED REPLACE (src/fd-close.js renameSynced: plugins.json, instance-url.json), each through its real act:
//      D1 a sync that FAILS (EIO placed at the fsync of its temp) reaches its caller, the old file stands; RED: the release's body
//      D2 a file system with no sync at all: writes of TWO instances land, «does not do a sync» said ONCE a run (not once an
//         instance); the release says nothing (its body asks no sync — D1's red shows it asks none)
//      D3 plugins.json keeps 0600; RED: the door asked without the mode
//   THE READERS (r4758: the three that need «written = on disk now»):
//      M  machine-mounts.json's one-time ingest keeps its synced replace and its read-back: a failed sync keeps the legacy store and
//         marks the ingest OWED (the next start runs it again). REDS: the release's ingest; the mark taken out
//      L  plugins.json's loud migration write THROWS a failed sync (run again at the next start); RED: the release's body
//      K  the relay's sealing: a plugin's quiet save is on disk when it returns (the clear value gone from the file); RED: deferred
//   S  B-574d S-mounts (lane nl-mounts, 主开发 r12116 / r12117 / r12120): A PERSON's ACT AWAITS ITS LANDING — each scene on its own
//      REAL writer, the store's next write HELD on the stand-in thread until released (a fact placed, never the machine's load):
//      S1 mounts.json, a storage added on the ROUTE's road (add, then replySaved): held — the loop turns (a timer fires), nothing
//         broadcast, nothing answered; released — on disk, then the broadcast, then the answer, once each (today's order). THE BOUND
//         (today's: the writer's sync bound) — today's miss words (400, «Saved, but not on disk yet …»), the broadcast at the later
//         landing, once. R3: two adds while held, then THE HUB's STOP — each answered once INSIDE the exit's flush (no later turn)
//      S2 mounts.json, an EDIT of a connected storage: held — the loop turns, the edit has not answered, its reconnect (the step after
//         the landing) has not run; released — answered, reconnected ONCE. The bound: today's not-durable throw, never reconnected
//      S3 machine-mounts.json, a PULL mount added: held — the loop turns, the pull is NOT brought up, by its press or by another road
//         (the sweep's, a heal's: each enters _up); released — brought up ONCE; removed meanwhile — never brought up (mount_removed).
//         RED: _up without the landing's guard — another road brings it up before its record landed
//      S4 machine-mounts.json, a mount REMOVED: held — the loop turns, not answered, not broadcast; released — answered, broadcast
//         once. The bound: answered as the release (nothing thrown), on disk later. The stop: the exit's flush lands it
//      (the old wait planted back — the REDS of the loop held for the bound — run in the heavy twin: real-writer stall scenes)
// Run: node scripts/test-mount-store-writes.mjs
//   W2, W4 and W5 (three acts whose landing the real writer refuses: each waits its retry) moved VERBATIM to the heavy twin
//      scripts/test-mount-store-writes-refused.mjs (B-7e49, lane bl-tests-a, 主开发 r6109); §T pins that the twin holds them.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
process.umask(0o022);   // a mode's red reads 0644: the mode asked, never the runner's own mask
for (const k of Object.keys(process.env)) if (/^VIBESPACE_(S3|CEPHFS)_/.test(k)) delete process.env[k];   // the boot's env import of storage reads none
const DIRS = [];
let dirN = 0;
process.on('exit', () => { for (const d of DIRS) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* gone */ } } });
/** a fresh scratch folder per world (the same name answers the same folder for the whole run: numbered) */
const dirOf = (name) => { const d = scratchDir(`msw-${name}-${++dirN}`); DIRS.push(d); return d; };
const MADE = [];   // the managers with a timer of their own (cleared at the end)
process.env.VIBESPACE_MOUNT_BASE = dirOf('mount-base');   // a storage's folder (a Disconnect's empty-folder sweep) under the scratch root, never the home
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
/** a copy of a product module with its anchored edits (each anchor must stand in the source exactly once — else it throws by name) */
const copyOf = (rel, edits, name) => { let code = srcOf(rel); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const bytes = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const temps = (dir, base) => fs.readdirSync(dir).filter((n) => n.startsWith(base + '.') && n.includes('tmp'));
const modeOf = (f) => { try { return fs.statSync(f).mode & 0o777; } catch { return null; } };
const tick = (ms = 2) => new Promise((r) => setTimeout(r, ms));
const N = 5;

/** THE PLACED SYNC: the fsync of a descriptor opened on the store's OWN temp (`<file>.tmp`) answers `code` (null: lets it through);
 *  every such sync asked is counted */
function placeSync(file, code) {
  const o = fs.openSync, s = fs.fsyncSync, fds = new Set(), asked = [];
  fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.startsWith(file + '.') && p.includes('tmp')) fds.add(fd); return fd; };
  fs.fsyncSync = function (fd, ...a) { if (fds.has(fd)) { asked.push(fd); if (code) throw Object.assign(new Error(`a placed ${code} at the sync`), { code }); } return s.call(this, fd, ...a); };
  return { asked, restore: () => { fs.openSync = o; fs.fsyncSync = s; } };
}
/** console.warn (the modules' «no sync» and «not written» sink) captured around an act that may wait */
async function warnsOf(fn) { const w0 = console.warn, out = []; console.warn = (...a) => out.push(a.join(' ')); try { return { r: await fn(), out }; } finally { console.warn = w0; } }

// made-up values built at runtime (no secret-shaped literal in the tree)
const KEY_ID = ['made', 'up', 'key', 'id'].join('-'), KEY_SECRET = ['made', 'up', 'key', 'value', 'for', 'the', 'suite'].join('-');
const NOT_DURABLE = "Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.";
const s3 = (n) => ({ type: 's3', name: `made-up-${n}`, endpoint: 'https://storage.example.test', bucket: `made-up-bucket-${n}`, accessKey: KEY_ID, secretKey: KEY_SECRET });
const pull = (n, d, extra = {}) => ({ id: `mm-made${n}`, dir: 'pull', hostId: 'host-made', remotePath: `/srv/made${n}`, mountpoint: path.join(d, `mnt${n}`), createdAt: n, ...extra });
const fwd = (n, extra = {}) => ({ id: `pf-made${n}`, hostId: `host-made${n}`, remotePort: 8000 + n, label: `made-up ${n}`, error: null, ...extra });
const HOSTS = () => ({ held: () => false, get: () => { throw new Error('no such machine'); }, findByDeviceId: () => null, list: () => [] });
const PLUGIN = (id, create) => ({ id, label: `Made-up ${id}`, description: 'a made-up plugin of this suite', provides: [], create: create || (() => ({ install: async () => ({}), start: () => ({}), stop: () => ({}), status: () => ({}) })) });

const MO = 'src/mounts.js', MM = 'src/machine-mounts.js', PF = 'src/port-forward.js', PL = 'src/plugins.js', IU = 'src/server/instance-url.js';
const mountsWorld = (M, W) => { const d = dirOf('mounts'); const m = new M.MountManager({ dataDir: d, broadcast: () => { }, storeWriter: W }); return { d, file: path.join(d, 'mounts.json'), m }; };
const machineWorld = (M, W, recs) => {
  const d = dirOf('machine'), file = path.join(d, 'machine-mounts.json'), lines = [];
  fs.writeFileSync(file, JSON.stringify({ mounts: recs(d) }, null, 2));
  const m = new M.MachineMounts({ dataDir: d, hosts: HOSTS(), mountTokens: { mint: () => null }, log: (l) => lines.push(String(l)), storeWriter: W });
  m._recheckPairs = async () => m._held;   // the pair check after a removal reads real folders (a child's realpath): not this suite's
  MADE.push(m);
  return { d, file, m, lines };
};
const portsWorld = (M, W, rows) => {
  const d = dirOf('ports'), file = path.join(d, 'port-forwards.json'), lines = [];
  fs.writeFileSync(file, JSON.stringify({ forwards: rows }, null, 2));
  const pf = new M.PortForwardManager({ hosts: { list: () => [] }, dataDir: d, plugins: null, broadcast: () => { }, log: (l) => lines.push(String(l)), getJobs: () => null, storeWriter: W });
  MADE.push(pf);
  return { d, file, pf, lines };
};
/** a RECORDING writer: every write ASKED (dirty) by its file's base name; a flush lands the bytes in this turn */
function recorder({ owed = false } = {}) {
  const r = { asked: [], stores: new Map(), flushes: 0 };
  Object.assign(r, {
    dirty: (file, o) => { r.asked.push(path.basename(file)); r.stores.set(file, o); if (o && typeof o.produce === 'function') o.produce({ sync: true }); },   // the writer takes the bytes (its landing modelled: the store learns the bytes it handed)
    pending: () => owed, durable: async () => true, whyNotDurable: () => null,   // owed: the store has a write owed (a slow or failing data folder)
    flushSync: (names) => { r.flushes++; for (const f of names || [...r.stores.keys()]) { const o = r.stores.get(f); if (o) fs.writeFileSync(f, o.produce({ sync: true })); } return { written: [], left: [] }; },
  });
  return r;
}

// THE REAL WRITER on a stand-in thread (scripts/fixtures/store-stand-writer.cjs: the real writeJob; `failOn` refuses a file's writes)
const SW = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(dirOf('stand'));
const SAID = [];
const sink = (...a) => SAID.push(a.map(String).join(' '));
const RW = SW.create({ log: { log: sink, info: sink, warn: sink, error: sink }, workerPath: STAND.path });
/** wait for a file's owed write to land on the real writer (a refused one is retried after its backoff): a few asks, one bound */
async function landed(file) { let ok1 = false; for (let i = 0; i < 4 && !ok1; i++) ok1 = await RW.durable(file, { timeoutMs: 15000 }) === true; return ok1; }

try {
  console.log('W1 a PERSON\'s act on a writer store is on disk when it answers (mounts.json / machine-mounts.json: awaited, B-574d S-mounts; port-forwards.json: its own flushSync)');
  const W_ACTS = [
    { base: 'mounts.json', rel: MO, world: (M) => mountsWorld(M, RW), act: (w) => { w.m.add(s3(1)); return new Promise((res, rej) => w.m.whenSaved(null, (e) => (e ? rej(e) : res()))); }, landed: (doc) => !!doc && doc.includes('made-up-bucket-1'),   // B-574d S-mounts: the route's answer road (whenSaved)
      red: 'the answer made before the landing', edits: [["    W.durable(this._file, { timeoutMs: this._bound(), answer: (ok) => toAnswer(ok) });", "    toAnswer(true);"]] },
    { base: 'machine-mounts.json', rel: MM, world: (M) => machineWorld(M, RW, (d) => [pull(1, d), pull(2, d)]), act: (w) => w.m.unmount('mm-made1', { now: true }), landed: (doc) => !!doc && !doc.includes('"mm-made1"'),   // the route's call (server.js passes now)
      edits: [["    this._save({ now, why: 'a mount removed' }); if (now) landed = await this._landed(); this._notify();", "    this._save({ now, why: 'a mount removed' }); this._notify();"]] },   // B-574d S-mounts: its landing not awaited — stale-pins: kept (the red's old text, compiled back in as the control)
    { base: 'port-forwards.json', rel: PF, world: (M) => portsWorld(M, RW, [fwd(1), fwd(2)]), act: (w) => w.pf.unforward('pf-made1', { now: true }), landed: (doc) => !!doc && !doc.includes('"pf-made1"'),   // the Ports route's call (server.js passes now)
      edits: [["    this._persist({ now });\n    if (now) await this._landing(now);   // S-ports: the answer after the landing (a second press, its row gone, waits for the same one)\n", "    this._persist({ now });\n"]] },   // B-574d family (4) S-ports (lane bl-windows, r12119): the door AWAITS its landing — its red: the landing not awaited
    { base: 'port-forwards.json (a machine removed)', rel: PF, world: (M) => portsWorld(M, RW, [fwd(1), fwd(2)]), act: (w) => w.pf.onMachineUnpaired('host-made1', { now: true }), landed: (doc) => !!doc && !doc.includes('"pf-made1"') && doc.includes('"pf-made2"'),   // r5036: removeHost / unpairDialDevice pass now
      edits: [["    return this._landing(now).then(() => { back(); after(); });   // S-ports: the person's removal awaits its landing\n", "    back(); after(); return;\n"]] },   // the RED: the writer's road (S-ports, r12119: the removal's landing not awaited — it returns at once, owed)
  ];
  for (const R of W_ACTS) {
    const scene = async (M) => { const w = R.world(M); let threw = null; try { await R.act(w); } catch (e) { threw = (e && e.message) || String(e); } const atReturn = R.landed(bytes(w.file)); const lands = await landed(w.file); return { atReturn, threw, later: lands && R.landed(bytes(w.file)), mode: (modeOf(w.file) || 0).toString(8) }; };
    const t = await scene(require(path.join(REPO, R.rel)));
    ok(t.atReturn === true && !t.threw && t.later === true, `W1 ${R.base} (${R.rel}): the person's act is on disk when it answers`, t);
    let red = null, why = null;
    try { red = await scene(copyOf(R.rel, R.edits, `w1-${R.base}-no-now`)); } catch (e) { why = e.message; }
    ok(!!red && red.atReturn === false && red.later === true, `W1 RED CONTROL ${R.base}: ${R.red || 'the act\'s save without its landing'} — NOT on disk at its answer (owed to the writer's next turn), it lands later`, red || why);
  }

  console.log('W3 mounts.json and machine-mounts.json keep 0600 through the writer');
  for (const [rel, base, mk, act, edit] of [[MO, 'mounts.json', (M) => mountsWorld(M, RW), (w) => w.m.add(s3(1)), ["    W.dirty(this._file, { name: 'mounts.write', mode: 0o600, produce: () => {", "    W.dirty(this._file, { name: 'mounts.write', produce: () => {"]],
    [MM, 'machine-mounts.json', (M) => machineWorld(M, RW, (d) => [pull(1, d), pull(2, d)]), (w) => w.m.unmount('mm-made1', { now: true }), ["      W.dirty(this._file, { name: 'machine-mounts.write', mode: 0o600, produce: () => {", "      W.dirty(this._file, { name: 'machine-mounts.write', produce: () => {"]]]) {
    const scene = async (M) => { const w = mk(M); await act(w); await landed(w.file); return modeOf(w.file); };
    const mode = await scene(require(path.join(REPO, rel)));
    ok(mode === 0o600, `W3 ${base}: written by the store writer with its mode — 0600 (credentials, tokens)`, { mode: mode && mode.toString(8) });
    let red = null, why = null;
    try { red = await scene(copyOf(rel, [edit], `w3-${base}-no-mode`)); } catch (e) { why = e.message; }
    ok(red !== null && (red & 0o077) !== 0, `W3 RED CONTROL ${base}: the writer asked without the mode leaves the file readable by others`, { mode: red !== null ? red.toString(8) : why });
  }

  console.log('W6 r5036 / S-ports: a machine\'s REMOVAL by a person — ONE landing awaited a removal (never the loop held), none written for a machine with no forward (nothing owed)');
  {
    const w = portsWorld(require(path.join(REPO, PF)), RW, [fwd(1), fwd(2), fwd(3, { hostId: 'host-made1' })]);
    const writesOf = () => ((RW.stats().find((r) => r.file === w.file) || {}).writes || 0);
    let flushes = 0, landings = 0; const f0 = RW.flushSync, d0 = RW.durable; RW.flushSync = function (...a) { flushes++; return f0.apply(this, a); }; RW.durable = function (...a) { landings++; return d0.apply(this, a); };
    let one = null, none = null;
    try {
      await w.pf.onMachineUnpaired('host-made1', { now: true });   // B-574d family (4) S-ports (lane bl-windows, r12119): its callers AWAIT it
      const doc = bytes(w.file) || '';
      one = { flushes, landings, writes: writesOf(), gone: !doc.includes('"pf-made1"') && !doc.includes('"pf-made3"'), kept: doc.includes('"pf-made2"') };
      flushes = 0; landings = 0; const w0 = writesOf();
      await w.pf.onMachineUnpaired('host-made9', { now: true });   // a machine with no forward: nothing changed, nothing owed
      none = { flushes, writes: writesOf() - w0 };
    } finally { RW.flushSync = f0; RW.durable = d0; }
    ok(one.flushes === 0 && one.landings === 1 && one.writes === 1 && one.gone && one.kept, 'W6 a machine removed by a person: ONE landing AWAITED (no synchronous flush: the loop never held), one write of the file, its two forwards gone from the file when the removal resolves', one);
    ok(none.flushes === 0 && none.writes === 0, 'W6 a machine removed that has no forward, nothing owed: nothing written, nothing held (its landing answers at once)', none);
    // EVERY call of the store's unpair: the port-forward manager is handed around as `portForwards` (server.js, its routes); its own
    // lift calls `this.onMachineUnpaired` — a new road of either shape is counted here and must name its side
    const calls = [], walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = d + '/' + e.name; if (e.isDirectory()) walk(r); else if (r.endsWith('.js')) srcOf(r).split('\n').forEach((l, i) => { if (/\bportForwards\??\.onMachineUnpaired\(/.test(l)) calls.push([r, l.trim()]); }); } };
    walk('src'); srcOf('server.js').split('\n').forEach((l) => { if (/\bportForwards\??\.onMachineUnpaired\(/.test(l)) calls.push(['server.js', l.trim()]); });
    const own = srcOf(PF).split('\n').filter((l) => /\bthis\.onMachineUnpaired\(/.test(l)).map((l) => l.trim());
    ok(calls.length === 2 && calls.every(([, l]) => /, \{ now: true(, bound: removalBound)? \}\)/.test(l)) && calls.some(([f]) => f === 'src/server/exit-routes.js') && calls.some(([f]) => f === 'src/server/dial-pairing.js')
      && own.length === 1 && own[0].includes('try { this.onMachineUnpaired(h); }'),
      `W6 every call of the store's unpair names its side: the two person roads (removeHost, unpairDialDevice) pass now, the lift's passes none (${calls.length} calls, ${own.length} of its own)`, { calls, own });
    // B-574d family (4) S-ports follow (主开发 r12169): the two person roads AWAIT the removal (their next steps — the token's drop, the record's
    // removal — follow its landing); and EVERY caller of setPathMount awaits it (a person's press answers after its landing) — its two
    // routes today; a new caller that does not await is red here by name
    ok(calls.length === 2 && calls.every(([, l]) => /\bawait portForwards\??\.onMachineUnpaired\(/.test(l)), 'W6 S-ports: both person roads AWAIT the store\'s unpair', calls);
    const pm = [], walkPM = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = d + '/' + e.name; if (e.isDirectory()) walkPM(r); else if (r.endsWith('.js')) srcOf(r).split('\n').forEach((l) => { if (/\.setPathMount\(/.test(l)) pm.push([r, l.trim()]); }); } };
    walkPM('src'); srcOf('server.js').split('\n').forEach((l) => { if (/\.setPathMount\(/.test(l)) pm.push(['server.js', l.trim()]); });
    const awaitsPM = (l) => /\bawait\s+[\w.?]*\.setPathMount\(/.test(l);
    ok(pm.length === 2 && pm.every(([f, l]) => f === 'server.js' && awaitsPM(l)), `W6 S-ports: every caller of setPathMount awaits it (${pm.length} call(s): the path mount's two routes)`, pm);
    ok(!awaitsPM("  try { res.json(portForwards.setPathMount(String(req.params.id), null, { now: true })); }") && awaitsPM("  try { res.json(await portForwards.setPathMount(String(req.params.id), null, { now: true })); }"), 'W6 RED CONTROL (S-ports): a caller that does not await (the route as it stood before S-ports) is caught; the awaited one passes');
  }
  console.log('W7 r5156: a machine\'s REMOVAL lands machine-mounts.json too — on disk at the return (awaited: B-574d S-mounts), one write, its caller passes now');
  {
    const recs = (d) => [pull(1, d), pull(2, d), pull(3, d, { hostId: 'host-other' })];
    // S5: every shape of a call of the MOUNTS store's unpair — by its usual names (machineMounts, getMachineMounts(), mm), optional or not,
    // and the store calling its own; a call split over lines is read by its first line (its receiver and its opening parenthesis)
    // (a destructured or renamed handle would not be counted: this census catches mistakes, never a deliberate hiding)
    const MM_CALL = /(\bmachineMounts|getMachineMounts\(\)|\bmm|\bthis)\??\.onMachineUnpaired\??\.?\(/;
    const scene = async (M) => {
      const w = machineWorld(M, RW, recs);
      const writesOf = () => ((RW.stats().find((r) => r.file === w.file) || {}).writes || 0);
      // B-574d S-mounts: the removal AWAITS its landing (no synchronous flush is asked any more) — judged by the writes and the bytes
      let flushes = 0; const f0 = RW.flushSync; RW.flushSync = function (...a) { flushes++; return f0.apply(this, a); };
      let one = null, none = null, owedNone = null;
      try {
        const p = w.m.onMachineUnpaired('host-made', { now: true }); await p;
        const doc = bytes(w.file) || '';
        one = { flushes, writes: writesOf(), gone: !doc.includes('"mm-made1"') && !doc.includes('"mm-made2"'), kept: doc.includes('"mm-made3"') };
        flushes = 0; const w0 = writesOf();
        await w.m.onMachineUnpaired('host-none', { now: true });   // a machine with no record: nothing changed, nothing owed
        none = { flushes, writes: writesOf() - w0 };
        // S9: a write OWED (a change riding the writer, not landed yet), then a machine with no record removed: its landing lands the owed write
        w.m._state.mounts[0].label = 'made-up owed change'; w.m._save(); flushes = 0; const w1 = writesOf();
        await w.m.onMachineUnpaired('host-none', { now: true });
        owedNone = { flushes, writes: writesOf() - w1, onDisk: (bytes(w.file) || '').includes('made-up owed change') };
      } finally { RW.flushSync = f0; }
      const later = await landed(w.file), docLater = bytes(w.file) || '';
      return { one, none, owedNone, later, goneLater: !docLater.includes('"mm-made1"') && !docLater.includes('"mm-made2"') };
    };
    const t = await scene(require(path.join(REPO, MM)));
    ok(t.one.flushes === 0 && t.one.writes === 1 && t.one.gone && t.one.kept, 'W7 machine-mounts.json: a machine removed by a person — its two mount records gone from the file when the call returns (the other machine\'s kept), ONE write, AWAITED (no synchronous flush: B-574d S-mounts)', t.one);
    ok(t.none.flushes === 0 && t.none.writes === 0, 'W7 a machine removed that has no mount record, nothing owed: nothing written', t.none);
    ok(!!t.owedNone && t.owedNone.flushes === 0 && t.owedNone.writes === 1 && t.owedNone.onDisk, 'W7 a machine removed that has no mount record while a write IS owed: its awaited landing lands the owed write (a person\'s act lands what is owed)', t.owedNone);
    let red = null, why = null;
    try { red = await scene(copyOf(MM, [["    if (now) { this._save({ now: true, why: 'a machine removed' }); await this._landed({ bound }); }", "    "]], 'w7-writer-road')); } catch (e) { why = e.message; }
    ok(!!red && red.one.gone === false && red.one.flushes === 0 && red.later === true && red.goneLater === true, 'W7 RED CONTROL (the writer\'s road: the removal\'s landing cut): its records are NOT on disk when the call returns (owed), they land later', red || why);
    const calls = [], walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = d + '/' + e.name; if (e.isDirectory()) walk(r); else if (r.endsWith('.js')) srcOf(r).split('\n').forEach((l) => { if (MM_CALL.test(l)) calls.push([r, l.trim()]); }); } };
    walk('src'); srcOf('server.js').split('\n').forEach((l) => { if (MM_CALL.test(l)) calls.push(['server.js', l.trim()]); });
    const own = calls.filter(([f]) => f === 'src/port-forward.js');   // the forwards store's own lift (its law is W6's)
    const mine = calls.filter(([f]) => f !== 'src/port-forward.js');
    ok(mine.length === 1 && mine[0][0] === 'src/server/dial-pairing.js' && /, \{ now: true, bound: removalBound \}\)/.test(mine[0][1]) && own.length === 1, `W7 every call of the mounts store's unpair names its side: its one caller (unpairDialDevice, a person's removal) passes now (${calls.length} call(s))`, calls);
  }
  console.log('W8 r5156 (S1): a machine\'s removal hands both stores ONE bound — a bound already spent lands neither at the return');
  {
    const scene = async (MMm, PFm) => {
      const mw = machineWorld(MMm, RW, (d) => [pull(1, d), pull(2, d)]), pw = portsWorld(PFm, RW, [fwd(1, { hostId: 'host-made' }), fwd(2)]);
      const spent = RW.flushDeadline(-1);   // the removal's one bound, already spent (a stalled storage that took it all)
      const bound = { deadline: spent };
      await mw.m.onMachineUnpaired('host-made', { now: true, bound });
      await pw.pf.onMachineUnpaired('host-made', { now: true, bound });   // S-ports (r12119): awaited — what is left of the one bound
      const atReturn = { mounts: !(bytes(mw.file) || '').includes('"mm-made1"'), forwards: !(bytes(pw.file) || '').includes('"pf-made1"') };
      const later = { mounts: await landed(mw.file), forwards: await landed(pw.file) };
      return { atReturn, later, landedLater: !(bytes(mw.file) || '').includes('"mm-made1"') && !(bytes(pw.file) || '').includes('"pf-made1"') };
    };
    const t = await scene(require(path.join(REPO, MM)), require(path.join(REPO, PF)));
    ok(t.atReturn.mounts === false && t.atReturn.forwards === false && t.later.mounts === true && t.later.forwards === true && t.landedLater,
      'W8 a removal whose ONE bound is already spent: neither store is waited for at the return (each left owed), both land later on the writer — the bound is shared, never one a store', t);
    let red = null, why = null;
    try { red = await scene(copyOf(MM, [["this._save({ now: true, why: 'a machine removed' }); await this._landed({ bound }); }", "this._save({ now: true, why: 'a machine removed' }); await this._landed(); }"]], 'w8-own-bound'), require(path.join(REPO, PF))); } catch (e) { why = e.message; }   // stale-pins: kept — the release-shaped text, compiled back in as the red control
    ok(!!red && red.atReturn.mounts === true && red.atReturn.forwards === false, 'W8 RED CONTROL (the bound not handed down to machine-mounts.json): it takes a bound of its own — landed at the return while the shared one was spent', red || why);
  }
  console.log('W9 r5225: the removal\'s one bound starts at its FIRST landing — a slow awaited teardown never spends it');
  {
    const G = 3000, B = Math.round(G / 3), SLOW = B + 200;   // a writer with a small bound (a third of its grace): a teardown of SLOW ms outlasts it
    // B-3dbd (主开发 r5969): the bound is SHARED by the two landings, so what it cannot cover is left owed BY ITS END — the leg once
    // judged «both files on disk at the return», which holds only while the first landing's write is quick (red once on the second
    // test machine's load, UTC zone: the first landing took the bound, the second was owed — the law, not a fault). Each file is now
    // judged on the FACT: on disk at the return, or left owed by the bound's end — and it lands later.
    // 主开发 r13735: «the bound's end» is THE WRITER'S OWN ANSWER, never the clock of the return. The leg once read it as «the landing
    // returned at or past the deadline less 1 ms» on the writer's clock — red three times on loaded machines with the law kept: a landing
    // ends on durable()'s timer, a Node timer counted from the loop's CACHED time of the turn that armed it, so a long turn on a loaded
    // machine ends it on time by the loop's clock and a few ms early by the writer's. Now each landing's OWN ASK of the writer is
    // recorded with the writer's answer: false with its timer's word («queued» — the bound ran out with the write still held) is the
    // bound's end; NO ask with the deadline already set is the bound spent before that landing began (the product's own check read
    // the same monotonic clock past the deadline before it returned — no timer between). Anything else is owed WITH THE BOUND UNSPENT.
    // `slow` = the awaited teardown (0: none); `hold` = a stall PLACED in a file's write on the stand-in thread (its witness: applied);
    // `PFm` = the ports module (a copy for the fact's red)
    const scene = async (MMm, tag, { slow = SLOW, hold = null, grace = G, PFm = require(path.join(REPO, PF)) } = {}) => {
      const W9w = SW.create({ log: { log: sink, info: sink, warn: sink, error: sink }, workerPath: STAND.path, graceMs: grace });
      try {
        const mw = machineWorld(MMm, W9w, (d) => [pull(1, d), pull(2, d)]), pw = portsWorld(PFm, W9w, [fwd(1, { hostId: 'host-made' }), fwd(2)]);
        let endAt = null;   // the writer's own clock when the slow teardown ended (the witness that it ran, and when)
        if (slow) mw.m._live.set('mm-made1', { teardown: () => new Promise((res) => setTimeout(() => { endAt = W9w._now(); res(); }, slow)) });   // a teardown waiting OFF the loop
        if (hold) for (const [b, ms] of Object.entries(hold)) { STAND.clearApplied(b); STAND.hold(b, ms); }   // placed AFTER both worlds stand: only the removal's landings meet it
        // each landing's own ask of the writer (both worlds hold THIS writer object) and the writer's answer, its word read AT the answer
        const asks = [], durable0 = W9w.durable;
        W9w.durable = (f, o) => {
          const a = { file: path.basename(f), ok: null, why: null }; asks.push(a);
          const p = durable0(f, o);
          Promise.resolve(p).then((ok) => { a.ok = ok; a.why = ok ? null : ((W9w.whyNotDurable(f) || {}).why || null); }, () => { a.ok = false; });
          return p;
        };
        const bound = {};
        let mountsRet = null, forwardsRet = null;
        try {
          await mw.m.onMachineUnpaired('host-made', { now: true, bound });
          mountsRet = W9w._now();
          await pw.pf.onMachineUnpaired('host-made', { now: true, bound });   // S-ports (r12119): awaited — at its landing or the bound's end
          forwardsRet = W9w._now();
        } finally { W9w.durable = durable0; }
        const atReturn = { mounts: !(bytes(mw.file) || '').includes('"mm-made1"'), forwards: !(bytes(pw.file) || '').includes('"pf-made1"') };
        const later = { mounts: await W9w.durable(mw.file, { timeoutMs: 15000 }), forwards: await W9w.durable(pw.file, { timeoutMs: 15000 }) };
        // how a file NOT on disk at the return was left owed: 'bound' — its landing asked and the writer answered false at the bound
        // («queued», its timer's own word); 'spent' — its landing asked nothing (the bound spent before it: the product's «nothing waited»)
        // and it returned at or past the deadline on the writer's own clock; null — OWED WITH THE BOUND UNSPENT
        const owedBy = (base, ret) => {
          const mine = asks.filter((x) => x.file === base);
          if (mine.length) return mine.every((x) => x.ok === false && x.why === 'queued') ? 'bound' : null;
          return bound.deadline != null && ret != null && ret >= bound.deadline ? 'spent' : null;
        };
        const owed = { mounts: atReturn.mounts ? null : owedBy('machine-mounts.json', mountsRet), forwards: atReturn.forwards ? null : owedBy('port-forwards.json', forwardsRet) };
        return { tag, endAt, deadline: bound.deadline, takenAfter: endAt != null && bound.deadline != null && bound.deadline >= endAt + B, atReturn, later, owed, asks,
          applied: hold ? Object.fromEntries(Object.keys(hold).map((b) => [b, STAND.applied(b)])) : null };
      } finally { try { W9w.stop(); } catch { } if (hold) for (const b of Object.keys(hold)) STAND.unhold(b); }
    };
    // each file on the fact: on disk at the return, or left owed by the bound's own end — and on disk later either way
    const byFact = (t) => ['mounts', 'forwards'].every((f) => (t.atReturn[f] === true || t.owed[f] != null) && t.later[f] === true);
    const said = (t) => ['mounts', 'forwards'].map((f) => `${f === 'mounts' ? 'machine-mounts.json' : 'port-forwards.json'} ${t.atReturn[f] ? 'on disk at the return' : t.owed[f] === 'bound' ? 'owed by the bound\'s end (its ask answered «queued» at the bound)' : t.owed[f] === 'spent' ? 'owed by the bound\'s end (spent before its landing: nothing waited)' : 'OWED WITH THE BOUND UNSPENT'}`).join(', ');
    const EAGER = ["    if (!hostId) return [];\n", "    if (!hostId) return [];\n    if (now && bound && bound.deadline == null) bound.deadline = this._writer().flushDeadline();   // RED: the bound taken BEFORE the awaited teardown\n"];   // B-dfaf's cure round (law 9): its head answers the machine sides now
    let red = null, why = null;
    const [g, rr] = await Promise.all([scene(require(path.join(REPO, MM)), 'lazy'), (async () => { try { red = await scene(copyOf(MM, [EAGER], 'w9-eager-bound'), 'eager'); } catch (e) { why = e.message; } return red; })()]);
    ok(g.endAt != null && g.takenAfter && byFact(g),
      `W9 a teardown of ${SLOW} ms (the bound ${B} ms, off the loop): the bound was taken AFTER it (witnessed on the writer's own clock); each file is on disk when the removal returns or is owed only by the bound's own end, and lands later (${said(g)})`, g);
    ok(!!rr && rr.endAt != null && rr.atReturn.mounts === false && rr.atReturn.forwards === false && rr.later.mounts === true && rr.later.forwards === true,
      'W9 RED CONTROL (the bound taken before the awaited teardown): the slow teardown spends it — neither file is on disk at the return (both left owed, landed later)', rr || why);
    // B-3dbd: the SPEED the old judgement waited on, PLACED (never load): a writer with a small bound (its grace 600 ms: the bound 200 ms),
    // each file's write held 60 % of it — the two holds together OUTLAST the bound, so at least one landing is cut by its end whatever the
    // machine's load (a fact of the placement, not of its speed): on a quiet machine, the red the second test machine's load once made
    const PG = 600, PB = Math.round(PG / 3), H = Math.round(PB * 0.6);
    const pl = await scene(require(path.join(REPO, MM)), 'placed', { slow: 0, grace: PG, hold: { 'machine-mounts.json': H, 'port-forwards.json': H } });
    const inForce = ['machine-mounts.json', 'port-forwards.json'].every((b) => (pl.applied[b] || []).includes('hold'));
    const owedOne = ['mounts', 'forwards'].some((f) => pl.atReturn[f] === false);
    ok(inForce && owedOne && byFact(pl),
      `W9 PLACED (B-3dbd): each file's write held ${H} ms on the stand-in thread (applied: ${JSON.stringify(pl.applied)}), the two together past the ${PB} ms bound — ${said(pl)}; both on disk later: the bound shared by the two landings, what it cannot cover owed by its end`, pl);
    ok(inForce && owedOne,
      'W9 RED CONTROL, the old form (B-3dbd): «BOTH files on disk when the removal returns» is RED under that placed stall on a quiet machine — it waited on the landings\' speed, not on a fact', { atReturn: pl.atReturn, applied: pl.applied });
    // r13735 RED, formed at will, for the FACT the legs above judge: a copy of the ports' landing that gives up AT ONCE while its bound
    // has time (its «spent» check made unconditional) — no ask, its return far before the deadline (a writer with a long bound, its
    // grace ten times the leg's) — red by name as «OWED WITH THE BOUND UNSPENT»
    const NOWAIT = ['if (!(timeoutMs > 0)) return Promise.resolve(false); }', 'return Promise.resolve(false); }'];
    let nw = null, nwWhy = null;
    try { nw = await scene(require(path.join(REPO, MM)), 'no-wait', { slow: 0, grace: G * 10, PFm: copyOf(PF, [NOWAIT], 'w9-no-wait') }); } catch (e) { nwWhy = e.message; }
    ok(!!nw && nw.atReturn.forwards === false && nw.owed.forwards === null && !nw.asks.some((x) => x.file === 'port-forwards.json') && !byFact(nw),
      `W9 RED CONTROL (r13735, the fact): a ports landing that gives up while its bound has time — ${nw ? said(nw) : 'not formed'} ⇒ RED`, nw || nwWhy);
    ok(srcOf('src/server/dial-pairing.js').includes('  const removalBound = {};\n'), 'W9 the caller (unpairDialDevice) hands an EMPTY bound: the first landing starts it');
  }
  // ── S: B-574d S-mounts (lane nl-mounts, 主开发 r12116 / r12117 / r12120) — A PERSON's ACT AWAITS ITS LANDING, THE LOOP TURNS MEANWHILE ──
  // Each scene on its OWN real writer (the stand-in thread; the store's next write HELD until released — placed, never the machine's
  // load; its sync bound 200 ms: graceMs 600, a third), so the stop's scene ends only its own writer.
  console.log('S B-574d S-mounts: a person\'s act AWAITS its landing — the loop turns meanwhile; its step and its answer come after it, once');
  {
    const quietLog = { log() { }, info() { }, warn() { }, error() { } };
    const heldW = () => SW.create({ log: quietLog, workerPath: STAND.path, durableMs: 60000, graceMs: 600 });
    const until = async (fn, what, ms = 8000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) throw new Error(`S waited ${ms} ms for ${what}`); await tick(5); } };
    const resOf = () => { const r = { n: 0, code: 200, body: null, headersSent: false, status(c) { r.code = c; return r; }, json(b) { r.n++; r.body = b; r.headersSent = true; return r; }, setHeader() { } }; return r; };
    const inflight = (W, f) => W.stats().some((x) => x.file === f && x.inflight);
    const settledOn = (W, f) => !W.stats().some((x) => x.file === f && (x.inflight || x.dirty));
    const nOf = (ev, k) => ev.filter((e) => e === k).length;
    /** a storage list on writer W with one storage whose save has LANDED (the setup's own write is never the held one) */
    const mountsAt = async (M, W, tag, ev) => {
      const d = dirOf(tag), file = path.join(d, 'mounts.json');
      const m = new M.MountManager({ dataDir: d, broadcast: (x) => { if (x && x.type === 'mounts-updated') ev.push('broadcast'); }, storeWriter: W });
      MADE.push(m);
      m.add(s3(0)); await W.durable(file, { timeoutMs: 15000 }); await until(() => settledOn(W, file) && nOf(ev, 'broadcast') === 1, 'the setup landed');
      ev.length = 0; STAND.clearApplied('mounts.json');
      return { m, file };
    };
    const MOm = require(path.join(REPO, MO)), MMm = require(path.join(REPO, MM));

    // S1 mounts.json — the route's road (POST /api/mounts: add, then replySaved)
    const s1 = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        STAND.holdUntil('mounts.json');
        let fired = false; setTimeout(() => { fired = true; ev.push('timer'); }, 0);
        const res = resOf(), id = m.add(s3(1)); m.replySaved(res, () => { ev.push('answer'); return { success: true, id }; });
        await until(() => inflight(W, file) && fired && STAND.applied('mounts.json').includes('hold'), 'the held write (its hold applied) and the timer');
        const whileHeld = { fired, answered: res.n, broadcasts: nOf(ev, 'broadcast'), onDisk: (bytes(file) || '').includes('made-up-bucket-1'), applied: STAND.applied('mounts.json') };
        STAND.unhold('mounts.json');
        await until(() => res.n > 0, 'the answer'); await tick(20);
        return { whileHeld, answered: res.n, code: res.code, body: res.body, id, onDisk: (bytes(file) || '').includes('made-up-bucket-1'), order: ev.join(','), broadcasts: nOf(ev, 'broadcast') };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const t1 = await s1(MOm, 's1');
    ok(t1.whileHeld.fired && t1.whileHeld.answered === 0 && t1.whileHeld.broadcasts === 0 && !t1.whileHeld.onDisk && t1.whileHeld.applied.includes('hold')
      && t1.answered === 1 && t1.code === 200 && !!t1.body && t1.body.success === true && t1.body.id === t1.id && t1.onDisk && t1.order === 'timer,broadcast,answer' && t1.broadcasts === 1,
      'S1 mounts.json, a storage added on the route\'s road: its write HELD — the loop turns (a timer fires), nothing broadcast, nothing answered; released — on disk, THEN the broadcast, THEN the answer (today\'s order), once each', t1);

    const s1b = async (M, tag) => {   // the bound
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        STAND.holdUntil('mounts.json');
        const res = resOf(), id = m.add(s3(1)); m.replySaved(res, () => ({ success: true, id }));
        await until(() => res.n > 0, 'the answer at the bound');
        const atBound = { answered: res.n, code: res.code, body: res.body, broadcasts: nOf(ev, 'broadcast'), onDisk: (bytes(file) || '').includes('made-up-bucket-1'), applied: STAND.applied('mounts.json') };
        STAND.unhold('mounts.json');
        await until(() => nOf(ev, 'broadcast') > 0 && (bytes(file) || '').includes('made-up-bucket-1'), 'its later landing'); await tick(20);
        return { atBound, answered: res.n, broadcasts: nOf(ev, 'broadcast'), onDisk: (bytes(file) || '').includes('made-up-bucket-1') };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const t1b = await s1b(MOm, 's1b');
    ok(t1b.atBound.answered === 1 && t1b.atBound.code === 400 && !!t1b.atBound.body && t1b.atBound.body.error === NOT_DURABLE && t1b.atBound.broadcasts === 0 && !t1b.atBound.onDisk && t1b.atBound.applied.includes('hold')
      && t1b.answered === 1 && t1b.broadcasts === 1 && t1b.onDisk,
      'S1 THE BOUND (today\'s: the writer\'s sync bound, 200 ms here) still held: answered with today\'s miss (400, «Saved, but not on disk yet …»), nothing broadcast; released — it lands, its broadcast runs ONCE at that landing, the person is never answered twice', t1b);

    const s1c = async (M, tag) => {   // R3: pressed TWICE while held, then the hub's stop while held
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        STAND.holdUntil('mounts.json');
        const r1 = resOf(), id1 = m.add(s3(1)); m.replySaved(r1, () => ({ success: true, id: id1 }));
        await until(() => inflight(W, file) && STAND.applied('mounts.json').includes('hold'), 'the held write (its hold applied)');
        const r2 = resOf(), id2 = m.add(s3(2)); m.replySaved(r2, () => ({ success: true, id: id2 }));
        await tick(20);
        const before = { n1: r1.n, n2: r2.n, broadcasts: nOf(ev, 'broadcast') };
        W.beginExit(); STAND.unhold('mounts.json'); W.exitFlush();
        const inFlush = { n1: r1.n, n2: r2.n, b1: r1.body, b2: r2.body, broadcasts: nOf(ev, 'broadcast') };   // read in the SAME run as exitFlush: no turn between
        const doc = bytes(file) || '';
        return { before, inFlush, id1, id2, onDisk: doc.includes('made-up-bucket-1') && doc.includes('made-up-bucket-2') };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const t1c = await s1c(MOm, 's1c');
    ok(t1c.before.n1 === 0 && t1c.before.n2 === 0 && t1c.before.broadcasts === 0 && t1c.inFlush.n1 === 1 && t1c.inFlush.n2 === 1 && !!t1c.inFlush.b1 && t1c.inFlush.b1.id === t1c.id1 && !!t1c.inFlush.b2 && t1c.inFlush.b2.id === t1c.id2
      && t1c.id1 !== t1c.id2 && t1c.inFlush.broadcasts === 2 && t1c.onDisk,
      'S1 R3: two storages added while the write is held, then THE HUB\'s STOP (beginExit, released, exitFlush): both rows on disk by the exit\'s flush and EACH press answered once INSIDE it — in the same run, before any later turn (a reply from a promise\'s then is never sent there) — each broadcast once', t1c);

    // S2 mounts.json — an EDIT of a connected storage: the reconnect is the step after the landing
    const s2 = async (M, tag, { bound = false } = {}) => {
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        const id = m._state.mounts[0].id; m._state.mounts[0].desired = 'mounted'; m.isMounted = () => false;   // connected by the person: its edit reconnects it after the edit
        const remounts = []; m.mount = async (x) => { remounts.push(x); return true; };
        STAND.holdUntil('mounts.json');
        let fired = false; setTimeout(() => { fired = true; }, 0);
        let done = false, err = null; const p = m.update(id, { name: 'made-up-renamed' }).then(() => { done = true; }, (e) => { err = e; });
        if (bound) {
          await p;
          const atBound = { err: err ? { code: err.code, sentence: err.message === NOT_DURABLE } : null, remounts: remounts.length, onDisk: (bytes(file) || '').includes('made-up-renamed') };
          STAND.unhold('mounts.json'); await W.durable(file, { timeoutMs: 15000 }); await tick(20);
          return { atBound, remountsLater: remounts.length, onDiskLater: (bytes(file) || '').includes('made-up-renamed') };
        }
        await until(() => inflight(W, file) && fired && STAND.applied('mounts.json').includes('hold'), 'the held write (its hold applied) and the timer');
        const whileHeld = { fired, done, err: err && err.message, remounts: remounts.length };
        STAND.unhold('mounts.json'); await p;
        return { whileHeld, done, err: err && err.message, remounts: remounts.length, onDisk: (bytes(file) || '').includes('made-up-renamed') };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const t2 = await s2(MOm, 's2');
    ok(t2.whileHeld.fired && !t2.whileHeld.done && !t2.whileHeld.err && t2.whileHeld.remounts === 0 && t2.done && !t2.err && t2.remounts === 1 && t2.onDisk,
      'S2 mounts.json, an edit of a connected storage: held — the loop turns, the edit has not answered, its reconnect (the step after the landing) has not run; released — answered, reconnected ONCE', t2);
    const t2b = await s2(MOm, 's2b', { bound: true });
    ok(!!t2b.atBound.err && t2b.atBound.err.code === 'not-durable' && t2b.atBound.err.sentence && t2b.atBound.remounts === 0 && !t2b.atBound.onDisk && t2b.remountsLater === 0 && t2b.onDiskLater,
      'S2 the bound: the edit throws today\'s not-durable with its one sentence and is NOT reconnected (as at the release); the edit lands later on the writer', t2b);

    // S3 machine-mounts.json — a PULL added: its up is the step after the landing (and no other road brings it up before)
    const s3scene = async (MX, tag, { removeMeanwhile = false } = {}) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, (d) => [pull(1, d)]);
        w.m.hosts = { ...HOSTS(), get: () => ({ id: 'host-made', name: 'made' }) };
        w.m._realpath = async (p) => p; w.m._resolveReals = async () => [];   // the folder's real path answered (a child's realpath: not this suite's)
        const ups = []; w.m._liveConflict = (rec) => { ups.push(rec.id); throw Object.assign(new Error('the suite ends the up here'), { code: 'suite-up' }); };   // past every check of _up: the mount itself starts here
        STAND.clearApplied('machine-mounts.json'); STAND.holdUntil('machine-mounts.json');
        let fired = false; setTimeout(() => { fired = true; }, 0);
        let done = false, err = null; const p = w.m._mountPullInner('host-made', { remotePath: '/srv/made9', mountpoint: path.join(w.d, 'mnt9'), now: true }).then(() => { done = true; }, (e) => { err = e; });
        await until(() => inflight(W, w.file) && fired && STAND.applied('machine-mounts.json').includes('hold'), 'the held write (its hold applied) and the timer');
        const rec = w.m._state.mounts.find((x) => x.remotePath === '/srv/made9');
        // PLACED: ANOTHER road meanwhile (the 90 s sweep's, a dial-in's heal, a hung remount's — each enters _up): entered directly
        try { await w.m._up(rec); } catch { /* the red copy's up meets the suite's end of it */ }
        if (removeMeanwhile) await w.m.unmount(rec.id);   // the same record removed from another page meanwhile (memory, the writer's road)
        const whileHeld = { fired, done, err: err && err.code, ups: ups.length, applied: STAND.applied('machine-mounts.json') };
        STAND.unhold('machine-mounts.json'); await p;
        return { whileHeld, ups: ups.slice(), id: rec && rec.id, err: err && err.code, onDisk: (bytes(w.file) || '').includes('/srv/made9') };
      } finally { STAND.unhold('machine-mounts.json'); try { W.stop(); } catch { } }
    };
    const t3 = await s3scene(MMm, 's3');
    ok(t3.whileHeld.fired && !t3.whileHeld.done && !t3.whileHeld.err && t3.whileHeld.ups === 0 && t3.whileHeld.applied.includes('hold') && t3.ups.length === 1 && t3.ups[0] === t3.id && t3.err === 'suite-up' && t3.onDisk,
      'S3 machine-mounts.json, a pull added: held — the loop turns, the pull is NOT brought up (by its press, or by another road entering _up meanwhile); released — on disk, brought up ONCE (the step after the landing)', t3);
    const t3r = await s3scene(MMm, 's3r', { removeMeanwhile: true });
    ok(t3r.whileHeld.ups === 0 && t3r.ups.length === 0 && t3r.err === 'mount_removed',
      'S3 R2: the pull removed meanwhile (another page) — never brought up, its press answers by name (mount_removed)', t3r);
    let t3x = null, y3x = null;
    try { t3x = await s3scene(copyOf(MM, [[" || this._landingOwed?.has(rec.id)) return;   // up or being made", ") return;   // up or being made"]], 's3-no-guard'), 's3x'); } catch (e) { y3x = e.message; }
    ok(!!t3x && t3x.whileHeld.applied.includes('hold') && t3x.whileHeld.ups >= 1,
      'S3 RED CONTROL (_up without the landing\'s guard): another road brings the pull up while its record is not on disk yet', t3x || y3x);

    // S4 machine-mounts.json — a mount REMOVED (server.js passes now): answered and broadcast after the landing
    const s4 = async (MX, tag, { stop = false, bound = false } = {}) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, (d) => [pull(1, d), pull(2, d)]);
        let notes = 0; const n0 = w.m._notify.bind(w.m); w.m._notify = () => { notes++; n0(); };
        STAND.clearApplied('machine-mounts.json'); STAND.holdUntil('machine-mounts.json');
        let fired = false; setTimeout(() => { fired = true; }, 0);
        let done = false, err = null; const p = w.m.unmount('mm-made1', { now: true }).then(() => { done = true; }, (e) => { err = e; });
        const gone = () => !(bytes(w.file) || '').includes('"mm-made1"');
        if (bound) { await p; const atBound = { done, err: err && err.message, notes, onDisk: gone() }; STAND.unhold('machine-mounts.json'); await W.durable(w.file, { timeoutMs: 15000 }); return { atBound, onDiskLater: gone() }; }
        await until(() => inflight(W, w.file) && fired && STAND.applied('machine-mounts.json').includes('hold'), 'the held write (its hold applied) and the timer');
        const whileHeld = { fired, done, notes, onDisk: gone(), applied: STAND.applied('machine-mounts.json') };
        if (stop) { W.beginExit(); STAND.unhold('machine-mounts.json'); W.exitFlush(); return { whileHeld, inFlush: { onDisk: gone() } }; }
        STAND.unhold('machine-mounts.json'); await p;
        return { whileHeld, done, err: err && err.message, notes, onDisk: gone() };
      } finally { STAND.unhold('machine-mounts.json'); try { W.stop(); } catch { } }
    };
    const t4 = await s4(MMm, 's4');
    ok(t4.whileHeld.fired && !t4.whileHeld.done && t4.whileHeld.notes === 0 && !t4.whileHeld.onDisk && t4.whileHeld.applied.includes('hold') && t4.done && !t4.err && t4.notes === 1 && t4.onDisk,
      'S4 machine-mounts.json, a mount removed by a person: held — the loop turns, not answered, not broadcast; released — on disk, answered, broadcast ONCE', t4);
    const t4b = await s4(MMm, 's4b', { bound: true });
    ok(t4b.atBound.done && !t4b.atBound.err && t4b.atBound.notes === 1 && !t4b.atBound.onDisk && t4b.onDiskLater,
      'S4 the bound: answered as at the release (nothing thrown: a mount\'s change never failed its act on the file), broadcast once; on disk later', t4b);
    const t4s = await s4(MMm, 's4s', { stop: true });
    ok(t4s.whileHeld.notes === 0 && !t4s.whileHeld.onDisk && t4s.inFlush.onDisk,
      'S4 THE HUB\'s STOP while held (beginExit, released, exitFlush): the exit\'s flush lands the removal (the route\'s reply is server.js\'s, made after the await: not sent at a stop — said in the line)', t4s);
    // S5 (主开发 r12289 MUST) mounts.json — THE rclone.conf IMPORT: the records its loop added LAND FIRST; on a true landing each is mounted,
    // then the answer (mounts.importedAnswer, the route's one call). The bound: today's not-on-disk words and NOTHING mounted
    const RC = (n) => ({ name: `made-up-rc${n}`, type: 'webdav', params: { url: `https://dav.example.test/rc${n}` } });
    const s5 = async (M, tag, { bound = false } = {}) => {
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        const mounted = []; m.mount = async (id) => { mounted.push(id); return true; };   // the mount itself (a daemon) is not this suite's: its CALL is the step
        STAND.holdUntil('mounts.json');
        let fired = false; setTimeout(() => { fired = true; }, 0);
        const added = [1, 2].map((n) => ({ name: RC(n).name, id: m.addFromRcloneRemote(RC(n), { mode: 'rw' }) }));
        const res = resOf(); m.importedAnswer(res, added, { mount: true });
        if (bound) {
          await until(() => res.n > 0, 'the answer at the bound');
          const atBound = { answered: res.n, code: res.code, body: res.body, mounted: mounted.length, onDisk: (bytes(file) || '').includes('made-up-rc1') };
          STAND.unhold('mounts.json'); await W.durable(file, { timeoutMs: 15000 }); await tick(20);
          return { atBound, answered: res.n, mountedLater: mounted.length, onDiskLater: (bytes(file) || '').includes('made-up-rc2') };
        }
        await until(() => inflight(W, file) && fired && STAND.applied('mounts.json').includes('hold'), 'the held write (its hold applied) and the timer');
        const whileHeld = { fired, answered: res.n, mounted: mounted.length };
        STAND.unhold('mounts.json');
        await until(() => res.n > 0, 'the answer after the landing'); await tick(20);
        return { whileHeld, answered: res.n, code: res.code, body: res.body, mounted: mounted.slice(), ids: added.map((a) => a.id), onDisk: ['made-up-rc1', 'made-up-rc2'].every((x) => (bytes(file) || '').includes(x)) };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const t5 = await s5(MOm, 's5');
    ok(t5.whileHeld.fired && t5.whileHeld.answered === 0 && t5.whileHeld.mounted === 0 && t5.answered === 1 && t5.code === 200 && !!t5.body && t5.body.success === true && Array.isArray(t5.body.added) && t5.body.added.length === 2
      && t5.mounted.length === 2 && t5.mounted[0] === t5.ids[0] && t5.mounted[1] === t5.ids[1] && t5.onDisk,
      'S5 (r12289 MUST) the rclone.conf import: its two records\' write HELD — the loop turns, nothing mounted, nothing answered; released — both on disk, EACH mounted once, then the answer once', t5);
    const t5b = await s5(MOm, 's5b', { bound: true });
    ok(t5b.atBound.answered === 1 && t5b.atBound.code === 400 && !!t5b.atBound.body && t5b.atBound.body.error === NOT_DURABLE && t5b.atBound.mounted === 0 && !t5b.atBound.onDisk && t5b.answered === 1 && t5b.mountedLater === 0 && t5b.onDiskLater,
      'S5 the bound: today\'s not-on-disk words (400), NOTHING mounted — the records land later on the writer and stay unmounted (the person imports again or connects them)', t5b);
    let t5x = null, y5x = null;
    try { t5x = await s5(copyOf(MO, [["  importedAnswer(res, added, { mount = true } = {}) {\n", "  importedAnswer(res, added, { mount = true } = {}) {\n    if (mount) for (const a of added) this.mount(a.id); res.json({ success: true, added }); return;\n"]], 's5-before-landing'), 's5x'); } catch (e) { y5x = e.message; }   // stale-pins: kept — the lined tip's road (mounted and answered at once), compiled back in as the red control
    ok(!!t5x && (t5x.whileHeld.mounted === 2 || t5x.whileHeld.answered === 1),
      'S5 RED CONTROL (the lined tip\'s road: mounted and answered with no landing awaited): while the write is held the storages are mounted and the person told «imported»', t5x || y5x);

    // (主开发 r12293) THE HUB's STOP while the import's write is held: the exit's flush lands it and the import is answered INSIDE that flush
    // with its added list — and NOTHING is mounted (the writer's own word that its exit began)
    const s5s = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        const mounted = []; m.mount = async (id) => { mounted.push(id); return true; };
        STAND.holdUntil('mounts.json');
        const added = [1, 2].map((n) => ({ name: RC(n).name, id: m.addFromRcloneRemote(RC(n), { mode: 'rw' }) }));
        const res = resOf(); m.importedAnswer(res, added, { mount: true });
        await until(() => inflight(W, file) && STAND.applied('mounts.json').includes('hold'), 'the held write (its hold applied)');
        W.beginExit(); STAND.unhold('mounts.json'); W.exitFlush();
        const inFlush = { answered: res.n, body: res.body, mounted: mounted.length };   // read in the SAME run as exitFlush
        await tick(20);
        return { inFlush, mountedLater: mounted.length, onDisk: ['made-up-rc1', 'made-up-rc2'].every((x) => (bytes(file) || '').includes(x)) };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const t5s = await s5s(MOm, 's5s');
    ok(t5s.inFlush.answered === 1 && !!t5s.inFlush.body && t5s.inFlush.body.success === true && Array.isArray(t5s.inFlush.body.added) && t5s.inFlush.body.added.length === 2 && t5s.inFlush.mounted === 0 && t5s.mountedLater === 0 && t5s.onDisk,
      'S5 (r12293) THE HUB\'s STOP while the import\'s write is held: both records land in the exit\'s flush, the import is answered INSIDE it with its added list, and NOTHING is mounted (mount() never called)', t5s);
    let t5sx = null, y5sx = null;
    try { t5sx = await s5s(copyOf(MO, [["      if (!mount || stopping()) return res.json({ success: true, added: present() });", "      if (!mount) return res.json({ success: true, added: present() });"], ["{ if (stopping()) break; if (!here(a)) continue; try {", "{ if (!here(a)) continue; try {"]], 's5-mounts-at-stop'), 's5sx'); } catch (e) { y5sx = e.message; }
    ok(!!t5sx && t5sx.inFlush.mounted >= 1 && t5sx.inFlush.answered === 0,
      'S5 RED CONTROL (the stop not read): inside the exit\'s flush a mount BEGINS (mount() called) and the import is not answered', t5sx || y5sx);

    // S6 (r12289 S1) machine-mounts.json — WHILE a machine's removal runs (its landing held), a pull for that machine is refused by name
    const s6 = async (MX, tag) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, (d) => [pull(1, d)]);
        w.m.hosts = { ...HOSTS(), get: () => ({ id: 'host-made', name: 'made' }) };
        w.m._realpath = async (p) => p; w.m._resolveReals = async () => [];
        w.m._liveConflict = () => { throw Object.assign(new Error('the suite ends the up here'), { code: 'suite-up' }); };
        STAND.clearApplied('machine-mounts.json'); STAND.holdUntil('machine-mounts.json');
        let done = false; const rm = w.m.onMachineUnpaired('host-made', { now: true, bound: {} }).then(() => { done = true; });
        await until(() => inflight(W, w.file) && STAND.applied('machine-mounts.json').includes('hold'), 'the removal\'s held landing');
        let err = null; try { await w.m._mountPullInner('host-made', { remotePath: '/srv/made8', mountpoint: path.join(w.d, 'mnt8'), now: false }); } catch (e) { err = (e && e.code) || String(e); }   // another page's pull meanwhile
        const recsWhile = w.m._state.mounts.filter((x) => x.hostId === 'host-made').map((x) => x.id), doneWhile = done;
        STAND.unhold('machine-mounts.json'); await rm;
        return { err, recsWhile, doneWhile, recsAfter: w.m._state.mounts.filter((x) => x.hostId === 'host-made').map((x) => x.id), removing: !!(w.m._removingHosts && w.m._removingHosts.size) };
      } finally { STAND.unhold('machine-mounts.json'); try { W.stop(); } catch { } }
    };
    const t6 = await s6(MMm, 's6');
    ok(t6.err === 'machine_being_removed' && t6.recsWhile.length === 0 && t6.doneWhile === false && t6.recsAfter.length === 0 && t6.removing === false,
      'S6 (r12289 S1) a pull for a machine pressed WHILE its removal awaits its landing: refused by name (machine_being_removed), no record added; the removal ends with none of that machine\'s records, its mark gone', t6);
    const GUARD = "    if (this._removingHosts?.has(hostId)) throw MW.refusal('machine_being_removed');   // B-574d S-mounts follow";
    let t6x = null, y6x = null;
    const RECG = "      if (this._removingHosts?.has(hostId)) throw MW.refusal('machine_being_removed');   // (r12289 S1)", MMSRC = srcOf(MM);
    try {
      if (MMSRC.split(GUARD).length !== 3 || MMSRC.split(RECG).length !== 2) throw new Error('S6 control: the guard stands twice at the entries and once where the record is made — not so in src/machine-mounts.js');
      t6x = await s6(asModule(MM, MMSRC.split(GUARD).join('    //').split(RECG).join('      //')), 's6x');   // the three guards taken out (the lined tip's machine-mounts)
    } catch (e) { y6x = e.message; }
    ok(!!t6x && t6x.err !== 'machine_being_removed' && t6x.recsWhile.length === 1,
      'S6 RED CONTROL (no guard, the lined tip): the pull pressed during the removal adds a record the removal\'s list never held — it outlives its machine', t6x || y6x);

    // S7 (r12289 S2) mounts.json — an EDIT whose storage was removed (another page) while its landing waited: said by name, nothing reconnected
    const s7 = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        const id = m._state.mounts[0].id; m._state.mounts[0].desired = 'mounted'; m.isMounted = () => false;
        const remounts = []; m.mount = async (x) => { remounts.push(x); return true; };
        STAND.holdUntil('mounts.json');
        let done = false, err = null; const p = m.update(id, { name: 'made-up-renamed' }).then(() => { done = true; }, (e) => { err = e; });
        await until(() => inflight(W, file) && STAND.applied('mounts.json').includes('hold'), 'the held write (its hold applied)');
        m._state.mounts = m._state.mounts.filter((x) => x.id !== id);   // PLACED: another page's removal meanwhile — its memory half (remove()'s own roads are its own legs')
        STAND.unhold('mounts.json'); await p;
        return { done, err: err ? { code: err.code, words: err.message } : null, remounts: remounts.length };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const REMOVED_WORDS = 'this storage was removed (from another page) while the change was being saved — nothing more was done to it';
    const t7 = await s7(MOm, 's7');
    ok(!t7.done && !!t7.err && t7.err.code === 'storage_removed_meanwhile' && t7.err.words === REMOVED_WORDS && t7.remounts === 0,
      'S7 (r12289 S2) an edit whose storage was removed while its save landed: answered by NAME (storage_removed_meanwhile, its words in the three languages), never «saved»; nothing reconnected', t7);
    let t7x = null, y7x = null;
    try { t7x = await s7(copyOf(MO, [["    if (!this._state.mounts.some((x) => x.id === id)) throw MW.refusal('storage_removed_meanwhile');", "    if (!this._state.mounts.some((x) => x.id === id)) return m.id;"]], 's7-quiet'), 's7x'); } catch (e) { y7x = e.message; }   // stale-pins: kept — the lined tip's line, compiled back in as the red control
    ok(!!t7x && t7x.done === true && t7x.err === null,
      'S7 RED CONTROL (the lined tip\'s line: return quietly): the edit answers as done for a storage that is gone', t7x || y7x);

    // ── THE SECOND FOLLOW (主开发 r12394): M1, M2, M3 and the five shoulds — each scene with its red ──────────────────────────────────
    const MPWm = require(path.join(REPO, 'src/server/mounts-plugins-wiring.js')), MWm = require(path.join(REPO, 'src/mount-error-words.js'));
    const WIRE = 'src/server/mounts-plugins-wiring.js';
    const ROUTE = "app.post('/api/mounts/rclone-conf/import', async (req, res) => {\n  try { rcloneConfImport(mounts, req.body || {}, res); }\n  catch (e) { res.status(400).json(require('../mount-error-words.js').errorBody(e)); }\n});\n";
    const routeCall = (WM, m, body) => { const res = resOf(); try { WM.rcloneConfImport(m, body, res); } catch (e) { res.status(400).json(MWm.errorBody(e)); } return res; };   // the route's own two lines (ROUTE, pinned in S3)
    const CONF = (...ns) => ns.map((n) => `[made-up-rc${n}]\ntype = webdav\nurl = https://dav.example.test/rc${n}\n`).join('\n');
    const EARLY = "    if (!added.length) return res.json({ success: true, added });   // (r12394 M1) nothing added: nothing to land\n";
    const ONCE = ["{ if (stopping()) break; if (!here(a)) continue; try {", "{ if (!here(a)) continue; try {"];
    const NOW_HERE = ["const here = (a) => this._state.mounts.some((x) => x.id === a.id), present = () => added.filter(here);", "const here = () => true, present = () => added;"];
    const SWALLOW = ["catch (e) { if (e && e.code === 'storage_unread') throw e; /* skip dupes/invalid, continue */ }", "catch (e) { /* skip dupes/invalid, continue */ }"];   // stale-pins: kept — b5ecaeffb's swallow, compiled back in as M1's red

    // M1 (a) THE REAL ROUTE with the storage list HELD: the hold's own words (storage_unread), nothing added — never «saved … in memory»
    const m1held = async (MX, WM, tag) => {
      const W = heldW();
      try {
        const d = dirOf(tag); fs.mkdirSync(path.join(d, 'mounts.json'));   // the list's file is a folder: its read fails — the list HELD
        const m = new MX.MountManager({ dataDir: d, broadcast: () => { }, storeWriter: W }); MADE.push(m);
        const held = !!m.unreadWords();
        const res = routeCall(WM, m, { text: CONF(1, 2), mount: true });
        await until(() => res.n > 0, 'the import\'s answer', 3000);
        return { held, code: res.code, body: res.body, records: m._state.mounts.length };
      } finally { try { W.stop(); } catch { } }
    };
    const a1 = await m1held(MOm, MPWm, 'm1-held');
    ok(a1.held && a1.code === 400 && !!a1.body && a1.body.code === 'storage_unread' && /could not be read/.test(a1.body.error) && a1.body.error !== NOT_DURABLE && a1.records === 0,
      'M1 (r12394) the REAL import route with the storage list HELD: answered in the HOLD\'s own words (storage_unread — nothing was changed), nothing added; never «saved, not on disk yet … in memory»', a1);
    let a1x = null, z1x = null;
    try { a1x = await m1held(copyOf(MO, [[EARLY, '']], 'm1-rides'), copyOf(WIRE, [SWALLOW], 'm1-swallow'), 'm1-held-x'); } catch (e) { z1x = e.message; }
    ok(!!a1x && a1x.code === 400 && !!a1x.body && a1x.body.error === NOT_DURABLE,
      'M1 RED CONTROL (b5ecaeffb: the hold swallowed with the dupes, the empty import riding the landing): the person reads «Saved, but not on disk yet … it stays in memory» for nothing kept', a1x || z1x);
    // M1 (b) an import that ADDED NOTHING (its one remote a duplicate) while an UNRELATED write is held: answered at once, empty
    const m1none = async (MX, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(MX, W, tag, ev);
        STAND.holdUntil('mounts.json');
        m._state.mounts[0].mode = 'ro'; m._save({ now: true, why: 'an unrelated change' });   // owed and held: not this import's
        await until(() => inflight(W, file) && STAND.applied('mounts.json').includes('hold'), 'the unrelated write held');
        const res = routeCall(MPWm, m, { text: `[${m._state.mounts[0].name}]\ntype = webdav\nurl = https://dav.example.test/dup\n`, mount: true });
        const atOnce = { n: res.n, code: res.code, body: res.body };
        STAND.unhold('mounts.json'); await until(() => res.n > 0, 'the answer', 3000);
        return { atOnce, n: res.n };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const b1 = await m1none(MOm, 'm1-none');
    ok(b1.atOnce.n === 1 && b1.atOnce.code === 200 && !!b1.atOnce.body && b1.atOnce.body.success === true && Array.isArray(b1.atOnce.body.added) && b1.atOnce.body.added.length === 0 && b1.n === 1,
      'M1 (r12394) an import that added NOTHING while an unrelated write is held: answered AT ONCE with its empty list — it never rides the landing', b1);
    let b1x = null, z1b = null;
    try { b1x = await m1none(copyOf(MO, [[EARLY, '']], 'm1-none-rides'), 'm1-none-x'); } catch (e) { z1b = e.message; }
    ok(!!b1x && b1x.atOnce.n === 0,
      'M1 RED CONTROL (b5ecaeffb: the empty import rides the landing): not answered while an unrelated write is held (at its bound: the not-on-disk words)', b1x || z1b);

    // S1 (r12394) THE HUB's SIGNAL while the first storage mounts — its settle window, no exit mark yet: nothing more is mounted, answered
    const s1f = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        const mounted = []; m.mount = async (id) => { mounted.push(id); if (mounted.length === 1) W.noteSignal(); return true; };
        STAND.holdUntil('mounts.json');
        const added = [1, 2].map((n) => ({ name: RC(n).name, id: m.addFromRcloneRemote(RC(n), { mode: 'rw' }) }));
        const res = resOf(); m.importedAnswer(res, added, { mount: true });
        await until(() => inflight(W, file) && STAND.applied('mounts.json').includes('hold'), 'the held write');
        STAND.unhold('mounts.json');
        await until(() => res.n > 0, 'the answer'); await tick(20);
        return { mounted: mounted.slice(), ids: added.map((a) => a.id), answered: res.n, body: res.body, signalSaid: W.exitStartedAt() != null };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const c1 = await s1f(MOm, 's1f');
    ok(c1.signalSaid && c1.mounted.length === 1 && c1.mounted[0] === c1.ids[0] && c1.answered === 1 && !!c1.body && c1.body.success === true && c1.body.added.length === 2,
      'S1 (r12394) the signal noted while the first storage mounts (the writer\'s exitStartedAt is set by noteSignal itself): the loop reads it before the NEXT mount — nothing more mounted, the answer made with the added list', c1);
    let c1x = null, z1c = null;
    try { c1x = await s1f(copyOf(MO, [ONCE], 's1f-once'), 's1f-x'); } catch (e) { z1c = e.message; }
    ok(!!c1x && c1x.mounted.length === 2,
      'S1 RED CONTROL (b5ecaeffb: the stop read once, before the loop): the second storage is mounted after the signal', c1x || z1c);

    // S2 (r12394) a storage removed by another page while the import's landing waited: neither mounted nor counted
    const s2f = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, file } = await mountsAt(M, W, tag, ev);
        const mounted = []; m.mount = async (id) => { mounted.push(id); return true; };
        STAND.holdUntil('mounts.json');
        const added = [1, 2].map((n) => ({ name: RC(n).name, id: m.addFromRcloneRemote(RC(n), { mode: 'rw' }) }));
        const res = resOf(); m.importedAnswer(res, added, { mount: true });
        await until(() => inflight(W, file) && STAND.applied('mounts.json').includes('hold'), 'the held write');
        m._state.mounts = m._state.mounts.filter((x) => x.id !== added[1].id);   // PLACED: another page's removal meanwhile — its memory half
        STAND.unhold('mounts.json'); await until(() => res.n > 0, 'the answer'); await tick(20);
        return { mounted: mounted.slice(), ids: added.map((a) => a.id), body: res.body };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const d2 = await s2f(MOm, 's2f');
    ok(d2.mounted.length === 1 && d2.mounted[0] === d2.ids[0] && !!d2.body && d2.body.added.length === 1 && d2.body.added[0].id === d2.ids[0],
      'S2 (r12394) a storage removed (another page) while the import\'s landing waited: not mounted, not counted — the answer names the one that stands', d2);
    let d2x = null, z2d = null;
    try { d2x = await s2f(copyOf(MO, [NOW_HERE], 's2f-all'), 's2f-x'); } catch (e) { z2d = e.message; }
    ok(!!d2x && d2x.body && d2x.body.added.length === 2,
      'S2 RED CONTROL (b5ecaeffb: the added list as the loop made it): the removed storage is counted «imported»', d2x || z2d);

    // S3 (r12394) THE ROUTE PINNED: the route's two lines call the one function the legs above drive; that function answers through
    // importedAnswer, ONCE, and the wiring holds no other importedAnswer call (a route turned back to mount and answer in its own loop is red)
    { const WS = srcOf(WIRE), at = WS.indexOf('\nfunction rcloneConfImport(mounts, body, res) {\n'), end = at >= 0 ? WS.indexOf('\n}\n', at) : -1, fn = end > at ? WS.slice(at, end) : '';
      const pinned = (ws, f) => ws.split(ROUTE).length === 2 && f.split('mounts.importedAnswer(res, added, { mount: doMount });').length === 2 && ws.split('importedAnswer(').length === 2 && /\nmodule\.exports = \{[^}]*\brcloneConfImport\b[^}]*\};/.test(ws);   // pick 4: the exports line names rcloneConfImport wherever the merge put it
      ok(pinned(WS, fn), 'S3 (r12394) the import route is PINNED: its try calls rcloneConfImport (the legs\' road) and its catch answers errorBody; the function answers through importedAnswer once; no other importedAnswer call in the wiring');
      const back = WS.replace(ROUTE, "app.post('/api/mounts/rclone-conf/import', async (req, res) => {\n  try { const ids = rcloneConfImport(mounts, req.body || {}, { json() { } }); for (const id of ids || []) await mounts.mount(id); res.json({ success: true }); }\n  catch (e) { res.status(400).json(require('../mount-error-words.js').errorBody(e)); }\n});\n");
      ok(back !== WS && !pinned(back, fn), 'S3 RED CONTROL: a route turned back to mount and answer in its own loop is no longer the pinned route'); }

    // S4 (r12394) THE PULL's RECORD-TIME GUARD: the removal begins AFTER the pull passed its entry — refused where its record is made,
    // no record, and NO stray map entry (its real path is kept only after the guards)
    const s4pull = async (MX, tag) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, (d) => [pull(1, d)]);
        w.m.hosts = { ...HOSTS(), get: () => ({ id: 'host-made', name: 'made' }) };
        let open = null; const gate = new Promise((r) => { open = r; });
        w.m._realpath = async (p) => { await gate; return p; }; w.m._resolveReals = async () => [];
        w.m._liveConflict = () => { throw Object.assign(new Error('the suite ends the up here'), { code: 'suite-up' }); };
        let err = null; const pp = w.m._mountPullInner('host-made', { remotePath: '/srv/made8', mountpoint: path.join(w.d, 'mnt8'), now: false }).then(() => { }, (e) => { err = (e && e.code) || String(e); });
        await tick(5);   // ENTERED (no removal yet): it waits on its folder's real path
        STAND.clearApplied('machine-mounts.json'); STAND.holdUntil('machine-mounts.json');
        const rm = w.m.onMachineUnpaired('host-made', { now: true, bound: {} });
        await until(() => inflight(W, w.file) && STAND.applied('machine-mounts.json').includes('hold'), 'the removal\'s held landing');
        open(); await pp;
        const recsWhile = w.m._state.mounts.filter((x) => x.hostId === 'host-made').map((x) => x.id);
        const strays = [...w.m._realMp.keys()].filter((k) => !w.m._state.mounts.some((x) => x.id === k)).length;
        STAND.unhold('machine-mounts.json'); await rm;
        return { err, recsWhile, strays };
      } finally { STAND.unhold('machine-mounts.json'); try { W.stop(); } catch { } }
    };
    const e4 = await s4pull(MMm, 's4pull');
    ok(e4.err === 'machine_being_removed' && e4.recsWhile.length === 0 && e4.strays === 0,
      'S4 (r12394) a pull that passed its entry BEFORE the machine\'s removal began: refused where its record is made (machine_being_removed), no record, no stray map entry', e4);
    const RECG2 = "      if (this._removingHosts?.has(hostId)) throw MW.refusal('machine_being_removed');   // (r12289 S1)";
    let e4x = null, z4x = null;
    try { const t = srcOf(MM); if (t.split(RECG2).length !== 2) throw new Error('S4 control: the pull\'s record guard is not in src/machine-mounts.js once'); e4x = await s4pull(asModule(MM, t.split(RECG2).join('      //')), 's4pull-x'); } catch (e) { z4x = e.message; }
    ok(!!e4x && e4x.err !== 'machine_being_removed' && e4x.recsWhile.length === 1,
      'S4 RED CONTROL (the pull\'s record guard alone taken out; its entry guard stays): the pull adds a record the removal\'s list never held', e4x || z4x);
    const MAPSET = "      if (askedReal) this._realMp.set(rec.id, askedReal);   // r6 (read 5 #1): only a REAL answer is kept — no answer is asked again (never the path as written); (r12394) after the guards: a refused pull leaves no entry\n";
    let e4y = null, z4y = null;
    try { e4y = await s4pull(copyOf(MM, [[MAPSET, ''], ["      rec = { id: 'mm-' + require('crypto').randomBytes(4).toString('hex'), dir: 'pull', hostId, remotePath, mountpoint: mp, createdAt: Date.now() };\n", "      rec = { id: 'mm-' + require('crypto').randomBytes(4).toString('hex'), dir: 'pull', hostId, remotePath, mountpoint: mp, createdAt: Date.now() };\n      if (askedReal) this._realMp.set(rec.id, askedReal);\n"]], 's4pull-map'), 's4pull-y'); } catch (e) { z4y = e.message; }
    ok(!!e4y && e4y.err === 'machine_being_removed' && e4y.strays === 1,
      'S4 RED CONTROL (b5ecaeffb\'s order: the real path kept BEFORE the guards): the refused pull leaves a stray map entry', e4y || z4y);

    // THE PUSH's WORLD: every machine act a stand-in (its runs recorded); the hook runs at the mount's own rung (the mount MADE on the machine)
    const pushWorld = (MX, W, { onRung = null } = {}) => {
      const w = machineWorld(MX, W, () => []);
      const runs = [], revoked = [], unfwd = []; let doorClosed = 0, gone = false;
      const notFound = () => Object.assign(new Error('host not found'), { code: 'host_not_found' });
      const setGone = () => { gone = true; };
      w.m.hosts = { ...HOSTS(), get: () => { if (gone) throw notFound(); return { id: 'host-made', name: 'made', transport: 'dial' }; }, deviceBounded: async () => { if (gone) throw notFound(); return { reverseUnforward: async (p) => { unfwd.push(p); } }; } };
      w.m._pushFolderChecks = async () => { };
      w.m._davBase = async () => ({ base: 'http://127.0.0.1:9', tunnelPort: 4242, door: { setTokenId() { }, close: async () => { doorClosed++; } } });
      w.m.mountTokens = { readRoot: async (p) => ({ real: p }), mint: () => ({ raw: ['made', 'up', 'pass'].join('-'), rec: { id: 'tok-made' } }), revoke: (id) => { revoked.push(id); } };   // r12434: a stand-in carries the reader
      w.m.detectOS = async () => 'linux'; w.m._remoteHome = async () => '/home/made'; w.m._ensureRclone = async () => 'rclone';
      w.m._run = async (h, cmd, args) => { if (gone) throw notFound(); const line = [cmd, ...(args || [])].join(' '); runs.push(line); if (onRung && /IFS= read -r VS_PASS/.test(line)) await onRung(w, setGone); return { code: 0, stdout: '', stderr: '' }; };
      return { w, runs, revoked, unfwd, doors: () => doorClosed, setGone, mp: '/home/made/vibespace-remote/' + path.basename(w.d) };
    };
    const pushRefused = async (MX, tag, { boundMs = null, awaitRemoval = false } = {}) => {
      const W = heldW(), was = MX.MachineMounts.ACTS_WAIT_MS;
      if (boundMs != null) MX.MachineMounts.ACTS_WAIT_MS = boundMs;
      try {
        const order = []; let rm = null;
        const P = pushWorld(MX, W, { onRung: async (w, setGone) => {
          rm = w.m.onMachineUnpaired('host-made', { now: true, bound: {} }).then(() => { order.push('removal answered'); setGone(); });   // the removal begins AFTER the push's entry; its caller removes the host once it answers
          if (awaitRemoval) await rm; else await Promise.race([rm, tick(300)]);
        } });
        let err = null; await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).then(() => order.push('push answered'), (e) => { err = e; order.push('push refused'); });
        await rm;
        return { err: err && { code: err.code, words: err.message, params: err.params }, order, unmountRan: P.runs.some((l) => l.includes('fusermount -u') && l.endsWith(' ' + P.mp)), revoked: P.revoked.slice(), doors: P.doors(), unfwd: P.unfwd.slice(), recs: P.w.m._state.mounts.length, mp: P.mp, said: P.w.lines.some((l) => /still runs after/.test(l)) };
      } finally { MX.MachineMounts.ACTS_WAIT_MS = was; try { W.stop(); } catch { } }
    };
    // M2 (i) + (ii): the removal begins while the push runs on the machine; the removal WAITS for it; the push, refused at its record, UNDOES
    // its own machine side (the unmount run there, the pass, the tunnel port, the door) — then «no mount is added» is true
    const f2 = await pushRefused(MMm, 'm2');
    ok(!!f2.err && f2.err.code === 'machine_being_removed' && f2.order.join() === 'push refused,removal answered' && f2.unmountRan && f2.revoked.includes('tok-made') && f2.doors >= 1 && f2.unfwd.includes(4242) && f2.recs === 0,
      'M2 (r12394 (i)+(ii)) a push whose machine-side mount is MADE when the machine\'s removal begins: the removal waits for it; refused at its record, it unmounts on the machine, revokes its pass, releases its tunnel port and closes its door — then «no mount is added», true', f2);
    const UNDO = "      if (refused) { undone = true; throw await this._undoUnrecordedPush(rec, door, refused); } }";
    let f2x = null, z2x = null;
    try { f2x = await pushRefused(copyOf(MM, [[UNDO, '      if (refused) throw refused; }']], 'm2-no-undo'), 'm2-x'); } catch (e) { z2x = e.message; }
    ok(!!f2x && f2x.err && f2x.err.code === 'machine_being_removed' && !f2x.unmountRan,
      'M2 RED CONTROL (b5ecaeffb: the refusal thrown with no undo): «no mount is added» while the mount made on the machine stands (never unmounted there)', f2x || z2x);
    const WAITS = "    if (!(await this._actsSettled(hostId))) this.log(";
    let f2y = null, z2y = null;
    try { f2y = await pushRefused(copyOf(MM, [[WAITS, "    if (false) this.log("]], 'm2-no-wait'), 'm2-y'); } catch (e) { z2y = e.message; }
    ok(!!f2y && f2y.order[0] === 'removal answered' && !f2y.unmountRan,
      'M2 RED CONTROL (ii) (the removal does not wait for the acts in flight): it answers while the push still runs; the machine is gone when the push reaches its record — its mount can no longer be taken off', f2y || z2y);
    // M2 (iii) PAST THE BOUND: the removal goes on (said once); the push meets a machine no longer listed — its undo cannot reach the machine:
    // the words say truly that a mount may remain, and where (push_may_remain, three languages); its pass, door and record: none stand
    const g2 = await pushRefused(MMm, 'm2-bound', { boundMs: 80, awaitRemoval: true });
    ok(!!g2.err && g2.err.code === 'push_may_remain' && !!g2.err.params && g2.err.params.mountpoint === g2.mp && g2.err.words.includes(g2.mp) && g2.err.words === MWm.wordsFor('push_may_remain', { mountpoint: g2.mp })
      && g2.order.join() === 'removal answered,push refused' && g2.said && !g2.unmountRan && g2.revoked.includes('tok-made') && g2.doors >= 1 && g2.recs === 0,
      'M2 (r12394 (iii)) past the removal\'s bound: the removal goes on (its line said once); the push, refused at its record by a machine no longer listed, says that its mount MAY REMAIN on that machine and where — its pass revoked, its door closed, no record', g2);
    let g2x = null, z2g = null;
    try { g2x = await pushRefused(copyOf(MM, [[UNDO, '      if (refused) throw refused; }']], 'm2-bound-x'), 'm2-bound-x', { boundMs: 80, awaitRemoval: true }); } catch (e) { z2g = e.message; }
    ok(!!g2x && g2x.err && g2x.err.code !== 'push_may_remain' && !/may remain/.test(g2x.err.words),
      'M2 RED CONTROL (iii) (b5ecaeffb): the same push is refused with the machine\'s «not found» words — nothing says a mount may remain on it', g2x || z2g);

    // M3 (r12394) — READ AT b5ecaeffb: machine-mounts' _landed ANSWERS FALSE at its bound and never throws («nothing thrown, as the release»),
    // so a push whose landing misses is answered as pushed, its record owed. THE CURE BY CONSTRUCTION: after the record is made the failure
    // road takes nothing back. Scenes: a writer that never answers inside the bound; and a throw PLANTED after the record (any later throw)
    const m3 = async (MX, tag, { plant = false } = {}) => {
      const W = heldW();
      try {
        const P = pushWorld(MX, W);
        if (plant) { const n0 = P.w.m._notify.bind(P.w.m); let thrown = false; P.w.m._notify = () => { if (!thrown && P.w.m._state.mounts.length) { thrown = true; throw Object.assign(new Error('a planted throw after the record'), { code: 'planted' }); } n0(); }; }
        STAND.clearApplied('machine-mounts.json'); STAND.holdUntil('machine-mounts.json');
        let r = null, err = null; await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro', now: true }).then((x) => { r = x; }, (e) => { err = e; });
        const at = { answered: !!r, notOnDisk: !!(r && r.notOnDisk === true), err: err && (err.code || err.message), recs: P.w.m._state.mounts.length, revoked: P.revoked.length, doors: P.doors(), unfwd: P.unfwd.length, held: STAND.applied('machine-mounts.json').includes('hold') };
        STAND.unhold('machine-mounts.json'); await W.durable(P.w.file, { timeoutMs: 15000 });
        return { at, onDiskLater: (bytes(P.w.file) || '').includes('"dir": "push"') };
      } finally { STAND.unhold('machine-mounts.json'); try { W.stop(); } catch { } }
    };
    const h3 = await m3(MMm, 'm3');
    ok(h3.at.held && h3.at.answered && h3.at.notOnDisk && h3.at.err === null && h3.at.recs === 1 && h3.at.revoked === 0 && h3.at.doors === 0 && h3.at.unfwd === 0 && h3.onDiskLater,
      'M3 (r12394) a push whose landing the writer never answers inside its bound: answered as pushed WITH the not-on-disk word (notOnDisk, r12412 (c): the page\'s api() says the release\'s sentence) — machine-mounts\' landing answers false, never throws — its record, pass, door and tunnel ALIVE; on disk later', h3);
    const h3p = await m3(MMm, 'm3-plant', { plant: true });
    ok(h3p.at.err === 'planted' && h3p.at.recs === 1 && h3p.at.revoked === 0 && h3p.at.doors === 0 && h3p.at.unfwd === 0 && h3p.onDiskLater,
      'M3 (r12394, by construction) a throw AFTER the push\'s record is made takes nothing back: the record lives with its pass, door and tunnel; on disk later', h3p);
    // (主开发 r12412 (c)) A LANDING THAT ANSWERED FALSE IS SAID, never a silent «done»: the pull's and the Unmount's answers carry notOnDisk
    // (src/lib/utils.js sayNotOnDisk: the page's api() says the release's own sentence, zh / ja beside it); a landed one carries none
    const nod = async (MX, tag) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, () => []);
        w.m.hosts = { ...HOSTS(), get: () => ({ id: 'host-made', name: 'made' }) };
        w.m._realpath = async (p) => p; w.m._resolveReals = async () => []; w.m._up = async () => { };   // the mount itself is not this leg's: its ANSWER is
        const held = async (fn) => { STAND.clearApplied('machine-mounts.json'); STAND.holdUntil('machine-mounts.json'); try { const x = await fn(); return { x, held: STAND.applied('machine-mounts.json').includes('hold') }; } finally { STAND.unhold('machine-mounts.json'); await W.durable(w.file, { timeoutMs: 15000 }); } };
        const p1 = await held(() => w.m._mountPullInner('host-made', { remotePath: '/srv/made9', mountpoint: path.join(w.d, 'mnt9'), now: true }));
        const u1 = await held(() => w.m.unmount(p1.x.id, { now: true }));
        const p2 = await w.m._mountPullInner('host-made', { remotePath: '/srv/made10', mountpoint: path.join(w.d, 'mnt10'), now: true });   // its landing answered true
        return { pullMiss: { held: p1.held, notOnDisk: p1.x.notOnDisk === true }, unmountMiss: { held: u1.held, notOnDisk: u1.x.notOnDisk === true, ok: u1.x.ok === true }, pullLanded: { notOnDisk: p2.notOnDisk === true, has: 'notOnDisk' in p2 } };
      } finally { STAND.unhold('machine-mounts.json'); try { W.stop(); } catch { } }
    };
    const n3 = await nod(MMm, 'nod');
    ok(n3.pullMiss.held && n3.pullMiss.notOnDisk && n3.unmountMiss.held && n3.unmountMiss.ok && n3.unmountMiss.notOnDisk && !n3.pullLanded.has,
      'r12412 (c): a pull and an Unmount whose landing the writer did not answer inside its bound are answered WITH the not-on-disk word (notOnDisk); a pull that landed carries none', n3);
    let n3x = null, z3n = null;
    try { n3x = await nod(copyOf(MM, [["    return { ...rec, live: this._live.has(rec.id), ...(landed === false ? { notOnDisk: true } : {}) };\n", "    return { ...rec, live: this._live.has(rec.id) };\n"]], 'nod-silent'), 'nod-x'); } catch (e) { z3n = e.message; }   // stale-pins: kept — b5ecaeffb's silent answer, compiled back in as the red
    ok(!!n3x && n3x.pullMiss.held && !n3x.pullMiss.notOnDisk,
      'r12412 (c) RED CONTROL (b5ecaeffb\'s pull answer): a landing that answered false is answered as done, with no word', n3x || z3n);

    // (主开发 r12412 (d)) ONE ACT IN FLIGHT a machine, a folder and a direction: a second press while the first still runs is told so by
    // name and STARTS NOTHING (another folder is its own act); the press's deadline says the act GOES ON and what the person will see
    const RUNNING = "    if (this._actRunning(key)) throw MW.refusal('push_running');";
    const dPush = async (MX, tag) => {
      const W = heldW();
      try {
        let open = null; const gate = new Promise((r) => { open = r; });
        const P = pushWorld(MX, W, { onRung: async () => { await gate; } });
        let mints = 0; const mint0 = P.w.m.mountTokens.mint; P.w.m.mountTokens.mint = (...a) => { mints++; return mint0(...a); };
        const first = P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).then(() => 'pushed', (e) => e.code);
        await until(() => P.runs.some((l) => /IFS= read -r VS_PASS/.test(l)), 'the first push at its rung');
        const secondP = P.w.m.mountPush('host-made', { folder: P.w.d + '/', mode: 'ro' }).then(() => 'pushed', (e) => e.code);   // the SAME folder, another spelling
        const second = await Promise.race([secondP, tick(40).then(() => 'still running')]);
        const other = P.w.m.mountPush('host-made', { folder: path.join(P.w.d, 'other'), mode: 'ro' }).then(() => 'pushed', (e) => e.code);   // another folder: its own act
        await until(() => mints >= (second === 'still running' ? 3 : 2), 'every started act at its mint');
        const mintsWhile = mints;
        open(); const f1 = await first, o = await other; await secondP;
        const again = await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).then(() => 'pushed', (e) => e.code);   // the first ENDED: a press starts anew
        return { second, mintsWhile, first: f1, other: o, again };
      } finally { try { W.stop(); } catch { } }
    };
    const k1 = await dPush(MMm, 'one-act');
    ok(k1.second === 'push_running' && k1.mintsWhile === 2 && k1.first === 'pushed' && k1.other === 'pushed' && k1.again === 'pushed',
      'r12412 (d) a second push of the SAME folder to the same machine while the first still runs: refused by name (push_running), nothing started (no pass minted); another folder is its own act; once the first ended a press starts anew', k1);
    let k1x = null, z1k = null;
    try { k1x = await dPush(copyOf(MM, [[RUNNING, '']], 'one-act-x'), 'one-act-x'); } catch (e) { z1k = e.message; }
    ok(!!k1x && k1x.second === 'still running' && k1x.mintsWhile === 3,
      'r12412 (d) RED CONTROL (no key held): the second press of the same folder starts a second act — a second pass minted, a second mount on its way', k1x || z1k);
    const dDeadline = async (MX, tag) => {
      const W = heldW(), was = MX.MachineMounts.PRESS_DEADLINE_MS, keep = setInterval(() => { }, 1000);   // the loop held by the scene (the deadline's timer is unref'd, as the hub's other handles hold it there)
      MX.MachineMounts.PRESS_DEADLINE_MS = 60;
      try {
        let open = null; const gate = new Promise((r) => { open = r; });
        const P = pushWorld(MX, W, { onRung: async () => { await gate; } });
        let err = null; await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).catch((e) => { err = e; });
        const recsAtAnswer = P.w.m._state.mounts.length;
        const pressAgain = await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).then(() => 'pushed', (e) => e.code);
        open(); await until(() => P.w.m._state.mounts.length >= 1, 'the act that went on, recorded');
        return { code: err && err.code, words: err && err.message, recsAtAnswer, pressAgain, recsLater: P.w.m._state.mounts.length };
      } finally { clearInterval(keep); MX.MachineMounts.PRESS_DEADLINE_MS = was; try { W.stop(); } catch { } }
    };
    const k2 = await dDeadline(MMm, 'deadline');
    ok(k2.code === 'push_goes_on' && k2.words === MWm.wordsFor('push_goes_on', { s: 0 }) && /goes on by itself/.test(k2.words) && !/retry/.test(k2.words) && k2.recsAtAnswer === 0 && k2.pressAgain === 'push_running' && k2.recsLater === 1,
      'r12412 (d) the press\'s deadline: answered that the push GOES ON and what the person will see (its row if it mounts, nothing if it fails) — never «retry»; a press meanwhile is refused (push_running); the act ends and its row appears', k2);
    let k2x = null, z2k = null;
    try { k2x = await dDeadline(copyOf(MM, [["label === 'push mount' ? 'push_goes_on' : 'pull_goes_on'", "label === 'push mount' ? 'push_mount_timed_out' : 'pull_mount_timed_out'"], [RUNNING, '']], 'deadline-x'), 'deadline-x'); } catch (e) { z2k = e.message; }   // stale-pins: kept — the release's codes, compiled back in as the red
    ok(!!k2x && k2x.code === 'push_mount_timed_out' && /retry/.test(k2x.words) && k2x.pressAgain !== 'push_running',
      'r12412 (d) RED CONTROL (the release): «timed out … wake the machine and retry» while the act runs on — and the retry starts a second act', k2x || z2k);
    const dPull = async (MX, tag) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, () => []);
        w.m.hosts = { ...HOSTS(), get: () => ({ id: 'host-made', name: 'made' }) };
        let open = null; const gate = new Promise((r) => { open = r; });
        w.m._realpath = async (p) => { await gate; return p; }; w.m._resolveReals = async () => []; w.m._up = async () => { };
        const first = w.m.mountPull('host-made', { remotePath: '/srv/made11', mountpoint: path.join(w.d, 'mnt11') }).then(() => 'added', (e) => e.code);
        await tick(5);
        const secondP = w.m.mountPull('host-made', { remotePath: '/srv/made11/', mountpoint: path.join(w.d, 'mnt11') }).then(() => 'added', (e) => e.code);
        const second = await Promise.race([secondP, tick(40).then(() => 'still running')]);
        open(); const f1 = await first; await secondP;
        return { second, first: f1, recs: w.m._state.mounts.length };
      } finally { try { W.stop(); } catch { } }
    };
    const k3 = await dPull(MMm, 'one-pull');
    ok(k3.second === 'pull_running' && k3.first === 'added' && k3.recs === 1,
      'r12412 (d) a second pull of the same remote folder while the first is still being added: refused by name (pull_running), nothing started', k3);
    let k3x = null, z3k = null;
    try { k3x = await dPull(copyOf(MM, [["    if (this._actRunning(key)) throw MW.refusal('pull_running');", '']], 'one-pull-x'), 'one-pull-x'); } catch (e) { z3k = e.message; }
    ok(!!k3x && k3x.second === 'still running',
      'r12412 (d) RED CONTROL (no key held): the second pull runs beside the first', k3x || z3k);
    // (主开发 r12418 (a)) A FAILURE AFTER THE PRESS WAS ANSWERED REACHES THE PERSON: told ONCE through the server's notice road (server-notice:
    // what was being done, the failure's own words); a success needs nothing more than its row
    const dLate = async (MX, tag, { fail = true } = {}) => {
      const W = heldW(), was = MX.MachineMounts.PRESS_DEADLINE_MS, keep = setInterval(() => { }, 1000);   // the loop held by the scene (the deadline's timer is unref'd, as the hub's other handles hold it there)
      MX.MachineMounts.PRESS_DEADLINE_MS = 60;
      try {
        let open = null; const gate = new Promise((r) => { open = r; });
        const P = pushWorld(MX, W, { onRung: async () => { await gate; if (fail) throw new Error('a made-up rung failure on the machine'); } });
        const notices = []; P.w.m.broadcast = (m) => { if (m && m.type === 'server-notice') notices.push(m); };
        let err = null; await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).catch((e) => { err = e; });
        const atAnswer = { code: err && err.code, notices: notices.length };
        open(); await until(() => !P.w.m._actRunning(MX.MachineMounts.actKey('push', 'host-made', P.w.d)), 'the act that went on, ended'); await tick(10);
        return { atAnswer, notices: notices.map((n) => ({ level: n.level, text: n.text, key: n.i18n && n.i18n.key, folder: n.i18n && n.i18n.params && n.i18n.params.folder })), recs: P.w.m._state.mounts.length, revoked: P.revoked.length };
      } finally { clearInterval(keep); MX.MachineMounts.PRESS_DEADLINE_MS = was; try { W.stop(); } catch { } }
    };
    const k4 = await dLate(MMm, 'late-fail'), k4ok = await dLate(MMm, 'late-ok', { fail: false });
    ok(k4.atAnswer.code === 'push_goes_on' && k4.atAnswer.notices === 0 && k4.notices.length === 1 && k4.notices[0].level === 2 && k4.notices[0].key === MWm.WORDS.push_failed_late
      && /has failed — nothing was added: .*a made-up rung failure on the machine/.test(k4.notices[0].text) && !!k4.notices[0].folder && k4.notices[0].text.startsWith(`the push of ${k4.notices[0].folder.quote} to made, still running`) && k4.recs === 0 && k4.revoked === 1
      && k4ok.atAnswer.code === 'push_goes_on' && k4ok.notices.length === 0 && k4ok.recs === 1,
      'r12418 (a) a push whose press was answered «it goes on» and which then FAILS: told ONCE through the server\'s notice road (what was being done, the failure\'s own words), nothing added; one that then succeeds: no notice, its row', { k4, k4ok });
    let k4x = null, z4k = null;
    try { k4x = await dLate(copyOf(MM, [["      if (!act.answered || act.recordId) return;\n", "      return;\n"]], 'late-silent'), 'late-silent'); } catch (e) { z4k = e.message; }
    ok(!!k4x && k4x.atAnswer.code === 'push_goes_on' && k4x.notices.length === 0 && k4x.recs === 0,
      'r12418 (a) RED CONTROL (the late end told to nobody): the push fails after its press was answered and the person waits for a row that never comes', k4x || z4k);
    const dLatePull = async (MX, tag) => {
      const W = heldW(), was = MX.MachineMounts.PRESS_DEADLINE_MS, keep = setInterval(() => { }, 1000);   // the loop held by the scene (the deadline's timer is unref'd, as the hub's other handles hold it there)
      MX.MachineMounts.PRESS_DEADLINE_MS = 60;
      try {
        const w = machineWorld(MX, W, () => []);
        w.m.hosts = { ...HOSTS(), get: () => ({ id: 'host-made', name: 'made' }) };
        let open = null; const gate = new Promise((r) => { open = r; });
        w.m._realpath = async () => { await gate; throw new Error('a made-up folder that never answered'); }; w.m._resolveReals = async () => []; w.m._up = async () => { };
        const notices = []; w.m.broadcast = (m) => { if (m && m.type === 'server-notice') notices.push(m); };
        let err = null; await w.m.mountPull('host-made', { remotePath: '/srv/made12', mountpoint: path.join(w.d, 'mnt12') }).catch((e) => { err = e; });
        const atAnswer = { code: err && err.code, notices: notices.length };
        open(); await until(() => !w.m._actRunning(MX.MachineMounts.actKey('pull', 'host-made', '/srv/made12')), 'the pull that went on, ended'); await tick(10);
        return { atAnswer, notices: notices.map((n) => ({ key: n.i18n && n.i18n.key, text: n.text })), recs: w.m._state.mounts.length };
      } finally { clearInterval(keep); MX.MachineMounts.PRESS_DEADLINE_MS = was; try { W.stop(); } catch { } }
    };
    const k5 = await dLatePull(MMm, 'late-pull');
    ok(k5.atAnswer.code === 'pull_goes_on' && k5.atAnswer.notices === 0 && k5.notices.length === 1 && k5.notices[0].key === MWm.WORDS.pull_failed_late && /a made-up folder that never answered/.test(k5.notices[0].text) && k5.recs === 0,
      'r12418 (a) a pull whose press was answered «it goes on» and which then fails BEFORE its record: told ONCE through the notice road, nothing added', k5);
    // (主开发 r12428) A FOLDER LINK's ROOT IS READ OFF THE HUB's LOOP: the pass's mint never reads the folder itself — the root is read
    // first (readRoot: the blocked-path door, then ONE bounded starter child); a folder that does not answer is refused by name
    const WD = 'src/webdav.js', WDm = require(path.join(REPO, WD)), DOORm = require(path.join(REPO, 'src/mount-door.js'));
    const rootScene = async (MT, tag, { reader = null, ms = 60, guard = 40, blockedAt = null, target = null } = {}) => {
      const d = dirOf(tag), dir = path.join(d, 'share'); fs.mkdirSync(dir, { recursive: true });
      const t = new MT.MountTokens({ dataDir: d, log: () => { } }), was = [MT.MountTokens.ROOT_READ_MS, MT.MountTokens.ROOT_READ_GUARD_MS];
      MT.MountTokens.ROOT_READ_MS = ms; MT.MountTokens.ROOT_READ_GUARD_MS = guard;
      let asked = 0; if (reader) t._rootRead = (...a) => { asked++; return reader(...a); };
      if (blockedAt) DOORm.register({ pathBlocked: (p) => (String(p).startsWith(blockedAt) ? blockedAt : false) });
      const keep = setInterval(() => { }, 1000);   // the loop held by the scene (readRoot's belt is unref'd: the hub's other handles hold it there)
      try {
        let fired = false; setTimeout(() => { fired = true; }, 0);
        let r = null, err = null; await t.readRoot(target !== null ? target : dir).then((x) => { r = x; }, (e) => { err = e; });
        return { t, dir, r, err: err && { code: err.code, words: err.message }, fired, asked, tokens: t.list().length };
      } finally { clearInterval(keep); [MT.MountTokens.ROOT_READ_MS, MT.MountTokens.ROOT_READ_GUARD_MS] = was; if (blockedAt) DOORm.register(null); }
    };
    const rt1 = await rootScene(WDm, 'root-never', { reader: () => new Promise(() => { }) });
    ok(!!rt1.err && rt1.err.code === 'folder_hung' && rt1.err.words === MWm.wordsFor('folder_hung', { path: rt1.dir }) && rt1.fired && rt1.tokens === 0,
      'r12428 a folder link\'s root whose read NEVER returns: refused by name (folder_hung) at its bound — the loop turned meanwhile, nothing minted', rt1.err);
    // (r12434 (1)) its INPUT checked before the child; a read that throws or a starter that cannot say is never «not responding»
    const rtIn = await Promise.all([42, '', 'relative/x', '/made/up\u0000nul'].map((bad) => rootScene(WDm, 'root-input', { reader: async () => ({ code: 0, stdout: '/x\n' }), target: bad }).then((x) => ({ words: x.err && x.err.words, asked: x.asked }))));
    const rtThrow = await rootScene(WDm, 'root-throw', { reader: () => { throw new Error('a made-up start that failed'); } }), rtUnknown = await rootScene(WDm, 'root-unknown', { reader: async () => ({ unknown: true }) });
    ok(rtIn.every((x) => x.words === 'root must be an absolute path' && x.asked === 0) && !!rtThrow.err && rtThrow.err.code !== 'folder_hung' && /could not be read: a made-up start that failed/.test(rtThrow.err.words) && !!rtUnknown.err && rtUnknown.err.code !== 'folder_hung' && /program starter did not answer/.test(rtUnknown.err.words),   // stale-pins: kept — the words now come from the code's row (root_unread_unknown, r12770 (c)), said at run time as before
      'r12434 (1) a root that is not a string, empty, relative or holding a NUL is refused by its own words BEFORE any child; a read whose start throws, or a starter that answers «unknown», says so — never «not responding»', { rtIn, thr: rtThrow.err, unk: rtUnknown.err });
    const rt2 = await rootScene(WDm, 'root-real', { ms: 6000, guard: 5000 });
    const made = rt2.r ? rt2.t.mint({ name: 'a made-up link', root: rt2.dir, mode: 'ro', real: rt2.r.real }) : null;
    const rt2miss = await rootScene(WDm, 'root-miss', { ms: 6000, guard: 5000, target: path.join(dirOf('root-miss-x'), 'not-there') });
    const fileAt = path.join(dirOf('root-file'), 'a-file'); fs.writeFileSync(fileAt, 'x');
    const rt2file = await rootScene(WDm, 'root-file2', { ms: 6000, guard: 5000, target: fileAt });
    ok(!!rt2.r && rt2.r.real === fs.realpathSync(rt2.dir) && !!made && made.rec.root === rt2.r.real && !!rt2miss.err && rt2miss.err.words === 'root does not exist' && !!rt2file.err && rt2file.err.words === 'root must be a directory',
      'r12428 the REAL starter child reads a folder\'s real path (minted with it); a folder not there and a file answer the release\'s own words', { rt2: rt2.r, miss: rt2miss.err, file: rt2file.err });
    const BLOCKED_AT = path.join(dirOf('root-blocked-at'), 'storage');
    const rt3 = await rootScene(WDm, 'root-blocked', { reader: async () => ({ code: 0, stdout: '/x\n' }), blockedAt: BLOCKED_AT, target: path.join(BLOCKED_AT, 'shared') });
    ok(!!rt3.err && rt3.err.code === 'storage-blocked' && rt3.asked === 0,
      'r12428 a root under a storage the liveness sweep blocked: the door\'s own refusal (storage-blocked), no read asked', rt3);
    let rt4 = null; { const d = dirOf('root-none'), t = new WDm.MountTokens({ dataDir: d, log: () => { } }); try { t.mint({ name: 'x', root: d, mode: 'ro' }); rt4 = 'minted'; } catch (e) { rt4 = { words: e.message, tokens: t.list().length }; } }
    ok(!!rt4 && typeof rt4 === 'object' && /made only from its root as read first/.test(rt4.words) && rt4.tokens === 0,
      'r12428 a mint handed no root as read first is refused by its words — nothing made (no act reads the folder itself)', rt4);
    // the count of SYNCHRONOUS reads of the folder while a link is made — the cure's road: none; RED: the release's mint
    const syncReads = async (MT, tag, { release = false } = {}) => {
      const d = dirOf(tag), dir = path.join(d, 'share'); fs.mkdirSync(dir, { recursive: true });
      const realDir = fs.realpathSync(dir);   // the stand-in's answer, read BEFORE the count: its own read is not the product's
      const t = new MT.MountTokens({ dataDir: d, log: () => { } }); t._rootRead = async () => ({ code: 0, stdout: realDir + '\n' });
      const names = ['realpathSync', 'statSync', 'lstatSync', 'existsSync', 'accessSync', 'readdirSync'], saved = {}, hits = [];
      for (const n of names) { saved[n] = fs[n]; fs[n] = function (p, ...a) { if (typeof p === 'string' && p.startsWith(dir)) hits.push(n); return saved[n].call(this, p, ...a); }; }
      try { if (release) t.mint({ name: 'x', root: dir, mode: 'ro' }); else { const { real } = await t.readRoot(dir); t.mint({ name: 'x', root: dir, mode: 'ro', real }); } }
      finally { for (const n of names) fs[n] = saved[n]; }
      return { hits, tokens: t.list().length };
    };
    const rt5 = await syncReads(WDm, 'root-sync');
    ok(rt5.hits.length === 0 && rt5.tokens === 1, 'r12428 a link made by the cure\'s road: NO synchronous read of its folder on the loop', rt5);
    const NEWCHK = "    if (typeof real !== 'string' || !path.isAbsolute(real)) throw new Error('a folder link is made only from its root as read first (readRoot) — nothing was made');\n";
    let rt5x = null, zrt5 = null;
    try { rt5x = await syncReads(copyOf(WD, [[NEWCHK, "    try { real = fs.realpathSync(root); } catch { throw new Error('root does not exist'); }\n    if (!fs.statSync(real).isDirectory()) throw new Error('root must be a directory');\n"]], 'mint-release'), 'root-sync-x', { release: true }); } catch (e) { zrt5 = e.message; }   // stale-pins: kept — the release's two reads, compiled back in as the red
    ok(!!rt5x && rt5x.hits.length >= 2 && rt5x.tokens === 1, 'r12428 RED CONTROL (the release\'s mint): the folder read SYNCHRONOUSLY on the loop (realpathSync, statSync) at every link — a hung folder holds the hub', rt5x || zrt5);
    // the push: its root read first — a folder that does not answer refuses the push before anything is opened (no door, no tunnel, no pass)
    { const W = heldW();
      try {
        const P = pushWorld(MMm, W); let bases = 0; const b0 = P.w.m._davBase; P.w.m._davBase = (...a) => { bases++; return b0(...a); };
        P.w.m.mountTokens.readRoot = async (p) => { throw MWm.refusal('folder_hung', { path: p }); };
        let err = null; await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).catch((e) => { err = e; });
        ok(!!err && err.code === 'folder_hung' && bases === 0 && P.revoked.length === 0 && P.w.m._state.mounts.length === 0,
          'r12428 a push whose folder does not answer its root\'s read: refused by name (folder_hung) BEFORE anything is opened — no door, no tunnel, no pass', { code: err && err.code, bases });
      } finally { try { W.stop(); } catch { } } }
    // 主开发 r12696 M-R: THE RE-MOUNT FOLLOWS THE DEADLINE UNIT's LAW — a second press refused before anything starts, an act that goes on
    // never said stopped. (3) a re-mount whose push answers «it goes on» AFTER its undo is said as that; a Share meanwhile is refused by the
    // key the re-mount's act holds; the act ends and its row appears. RED: the release of the deadline unit (every error after the undo
    // wrapped as «re-mount stopped … share again»)
    const dRemount = async (MX, tag) => {
      const W = heldW(), was = MX.MachineMounts.PRESS_DEADLINE_MS, keep = setInterval(() => { }, 1000);   // the loop held by the scene
      try {
        let stall = false, open = null; const gate = new Promise((r) => { open = r; });
        const P = pushWorld(MX, W, { onRung: async () => { if (stall) await gate; } }); P.w.m._online = () => true;   // its machine on line (a re-mount asks)
        await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' });   // the row a re-mount re-makes
        const id = P.w.m._state.mounts[0] && P.w.m._state.mounts[0].id;
        MX.MachineMounts.PRESS_DEADLINE_MS = 60; stall = true;
        let err = null; await P.w.m.remount(id, { now: true }).catch((e) => { err = e; });
        const share = await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).then(() => 'pushed', (e) => e.code);
        const recsAtAnswer = P.w.m._state.mounts.length;
        open(); await until(() => P.w.m._state.mounts.length >= 1, 'the re-mount that went on, recorded');
        return { code: err && err.code, words: err && err.message, share, recsAtAnswer, recsLater: P.w.m._state.mounts.length };
      } finally { clearInterval(keep); MX.MachineMounts.PRESS_DEADLINE_MS = was; try { W.stop(); } catch { } }
    };
    const rm1 = await dRemount(MMm, 'remount-goes-on');
    ok(rm1.code === 'push_remount_goes_on' && rm1.words === MWm.wordsFor('push_remount_goes_on', { s: 0 }) && /goes on by itself/.test(rm1.words) && !/stopped/.test(rm1.words) && rm1.share === 'push_remount_running' && rm1.recsAtAnswer === 0 && rm1.recsLater === 1,
      'r12696 M-R (3): a re-mount whose push answers «it goes on» after its undo is said as THAT (the old mount removed, the new one running, its row if it mounts) — never «stopped»; a Share meanwhile is refused by the key its act holds («a re-mount of this folder … is still running», r12770 (e)); the act ends and its row appears', rm1);
    let rm1x = null, zrm1 = null;
    try { rm1x = await dRemount(copyOf(MM, [["        if (e && e.code === 'push_goes_on') throw MW.refusal('push_remount_goes_on', { s: (e.params && e.params.s) || Math.round(MachineMounts.PRESS_DEADLINE_MS / 1000), ...left });\n", '']], 'remount-stopped'), 'remount-stopped'); } catch (e) { zrm1 = e.message; }
    ok(!!rm1x && rm1x.code === 'push_remount_lost' && /stopped/.test(rm1x.words) && rm1x.share === 'push_remount_running',
      'r12696 M-R (3) RED CONTROL (every error after the undo wrapped): «re-mount stopped … share the folder onto the machine again» while the act runs on — and the Share it offers is refused', rm1x || zrm1);
    // (1) / (2): a push of that machine and folder IN FLIGHT (its key held) refuses the re-mount BEFORE anything is undone — the row, its pass and
    // the machine's mount as they are. RED: the key asked only by the push, after the undo
    const dRemountHeld = async (MX, tag) => {
      const W = heldW();
      try {
        const P = pushWorld(MX, W); P.w.m._online = () => true;   // its machine on line (a re-mount asks)
        await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' });
        const id = P.w.m._state.mounts[0].id, revoked0 = P.revoked.length, runs0 = P.runs.length;
        let free = null; P.w.m._actHold(MX.MachineMounts.actKey('push', 'host-made', path.resolve(P.w.d)), new Promise((r) => { free = r; }));   // a push of that folder in flight: its key held
        const rm = await P.w.m.remount(id, { now: true }).then(() => 'remounted', (e) => e.code);
        const out = { rm, rowKept: P.w.m._state.mounts.some((m) => m.id === id), revoked: P.revoked.length - revoked0, runs: P.runs.length - runs0 };
        free(); return out;
      } finally { try { W.stop(); } catch { } }
    };
    const rm2 = await dRemountHeld(MMm, 'remount-held');
    ok(rm2.rm === 'push_running' && rm2.rowKept && rm2.revoked === 0 && rm2.runs === 0,
      'r12696 M-R (1): a re-mount while a push of that machine and folder is in flight is refused (push_running) BEFORE anything is undone — its row, its pass and the machine\'s mount stay as they are', rm2);
    let rm2x = null, zrm2 = null;
    try { rm2x = await dRemountHeld(copyOf(MM, [["      if (this._actRunning(rkey)) throw MW.refusal('push_running');", '']], 'remount-late-key'), 'remount-late-key'); } catch (e) { zrm2 = e.message; }
    ok(!!rm2x && (!rm2x.rowKept || rm2x.revoked > 0),
      'r12696 M-R (1) RED CONTROL (the key asked after the undo): the row, its pass and the machine\'s mount are removed before anything refuses', rm2x || zrm2);
    // (4) THE PULL's re-mount: a pull of that machine and remote folder in flight refuses it (pull_running) BEFORE its row is torn down
    const dPullRemountHeld = async (MX, tag) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, () => []);
        w.m.hosts = { ...HOSTS(), get: () => ({ id: 'host-made', name: 'made' }) };
        w.m._realpath = async (p) => p; w.m._resolveReals = async () => []; w.m._up = async () => { }; w.m._online = () => true;   // its machine on line (a re-mount asks)
        await w.m.mountPull('host-made', { remotePath: '/srv/made13', mountpoint: path.join(w.d, 'mnt13') });
        const rec = w.m._state.mounts.find((m) => m.dir === 'pull'); let ups = 0; const u0 = w.m._upAsked.bind(w.m); w.m._upAsked = (r) => { ups++; return u0(r); };
        let free = null; w.m._actHold(MX.MachineMounts.actKey('pull', 'host-made', '/srv/made13'), new Promise((r) => { free = r; }));
        const rm = await w.m.remount(rec.id, { now: true }).then(() => 'remounted', (e) => e.code);
        free(); return { rm, ups, rowKept: w.m._state.mounts.some((m) => m.id === rec.id) };
      } finally { try { W.stop(); } catch { } }
    };
    const rm3 = await dPullRemountHeld(MMm, 'pull-remount-held');
    ok(rm3.rm === 'pull_running' && rm3.ups === 0 && rm3.rowKept,
      'r12696 M-R (4): the PULL\'s re-mount while a pull of that machine and remote folder is in flight is refused (pull_running) before its row is torn down — nothing mounted again beside it', rm3);
    let rm3x = null, zrm3 = null;
    try { rm3x = await dPullRemountHeld(copyOf(MM, [["    if (this._actRunning(pkey)) throw MW.refusal('pull_running');\n", '']], 'pull-remount-unkeyed'), 'pull-remount-unkeyed'); } catch (e) { zrm3 = e.message; }
    ok(!!rm3x && rm3x.rm !== 'pull_running' && rm3x.ups === 1,
      'r12696 M-R (4) RED CONTROL (no key on the pull\'s re-mount): it mounts that row again beside the pull in flight', rm3x || zrm3);
    // 主开发 r12770 (a) THE LEG NOBODY HAD + (e): the re-mount's HOLD proved — its undo held, a Share of that folder pressed meanwhile is refused
    // by name «a re-mount of this folder … is still running» (push_remount_running), nothing started beside it. RED: the hold at the re-mount's
    // line cut — the Share starts a push while the undo runs
    const dHoldUndo = async (MX, tag) => {
      const W = heldW();
      try {
        const P = pushWorld(MX, W); P.w.m._online = () => true;
        await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' });
        const id = P.w.m._state.mounts[0].id; let open = null; const gate = new Promise((r) => { open = r; });
        const u0 = P.w.m.unmount.bind(P.w.m); P.w.m.unmount = async (...a) => { await gate; return u0(...a); };   // the re-mount's undo, held
        const rm = P.w.m.remount(id, { now: true }).then(() => 'remounted', (e) => e.code);
        await tick(10);
        const share = await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).then(() => 'pushed', (e) => e.code);
        open(); const after = await rm;
        return { share, after, words: share === 'push_remount_running' ? MWm.wordsFor('push_remount_running', {}) : null };
      } finally { try { W.stop(); } catch { } }
    };
    const hu = await dHoldUndo(MMm, 'hold-undo');
    ok(hu.share === 'push_remount_running' && /a re-mount of this folder on this machine is still running/.test(hu.words) && hu.after === 'remounted',
      'r12770 (a) / (e): a Share pressed while a re-mount\'s undo of that folder runs is refused «a re-mount of this folder … is still running» (never «a push»), nothing started beside it; the re-mount then ends', hu);
    let hux = null, zhu = null;
    try { hux = await dHoldUndo(copyOf(MM, [["      this._actHold(rkey, p, 'remount');", '']], 'hold-undo-cut'), 'hold-undo-cut'); } catch (e) { zhu = e.message; }
    ok(!!hux && hux.share !== 'push_remount_running' && hux.share !== 'push_running',
      'r12770 (a) RED CONTROL (the hold at the re-mount\'s line cut): a Share starts a push of that folder while the re-mount\'s undo runs', hux || zhu);
    // the PULL side the same: its mount held, a pull of that remote folder meanwhile is refused pull_remount_running
    const dHoldPull = async (MX, tag) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, () => []);
        w.m.hosts = { ...HOSTS(), get: () => ({ id: 'host-made', name: 'made' }) };
        w.m._realpath = async (p) => p; w.m._resolveReals = async () => []; w.m._up = async () => { }; w.m._online = () => true;
        await w.m.mountPull('host-made', { remotePath: '/srv/made14', mountpoint: path.join(w.d, 'mnt14') });
        const rec = w.m._state.mounts.find((m) => m.dir === 'pull'); let open = null; const gate = new Promise((r) => { open = r; });
        const u0 = w.m._upAsked.bind(w.m); w.m._upAsked = async (r) => { await gate; return u0(r); };   // the re-mount's mount, held
        const rm = w.m.remount(rec.id, { now: true }).then(() => 'remounted', (e) => e.code);
        await tick(10);
        const pullP = w.m.mountPull('host-made', { remotePath: '/srv/made14', mountpoint: path.join(w.d, 'mnt14') }).then(() => 'added', (e) => e.code);
        const pull = await Promise.race([pullP, tick(60).then(() => 'still running')]);   // the red's pull would wait on the held mount itself
        open(); await pullP; return { pull, after: await rm };
      } finally { try { W.stop(); } catch { } }
    };
    const hp = await dHoldPull(MMm, 'hold-pull');
    ok(hp.pull === 'pull_remount_running' && hp.after === 'remounted',
      'r12770 (a) / (e): a pull pressed while that pull row\'s re-mount runs is refused «a re-mount of this folder from this machine is still running»; the re-mount then ends', hp);
    let hpx = null, zhp = null;
    try { hpx = await dHoldPull(copyOf(MM, [["    this._actHold(pkey, pp, 'remount');", '']], 'hold-pull-cut'), 'hold-pull-cut'); } catch (e) { zhp = e.message; }
    ok(!!hpx && hpx.pull !== 'pull_remount_running',
      'r12770 (a) RED CONTROL (the pull re-mount\'s hold cut): a pull of that folder runs beside the re-mount', hpx || zhp);
    // (d): on a re-mount whose undo left something on the machine (a drive), BOTH the goes-on and the lost answers carry it (undoSide /
    // undoDrive) and the page says the old drive's fate with the words, as its success toast does
    const V = await import(pathToFileURL(path.join(REPO, 'src/lib/mount-page-verdicts.js')).href);
    const dFate = async (MX, tag, { fail = false } = {}) => {
      const W = heldW(), was = MX.MachineMounts.PRESS_DEADLINE_MS, keep = setInterval(() => { }, 1000);
      try {
        let stall = false, open = null; const gate = new Promise((r) => { open = r; });
        const P = pushWorld(MX, W, { onRung: async () => { if (stall) { if (fail) throw new Error('a made-up rung failure on the machine'); await gate; } } }); P.w.m._online = () => true;
        await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' });
        const id = P.w.m._state.mounts[0].id;
        const u0 = P.w.m.unmount.bind(P.w.m); P.w.m.unmount = async (...a) => ({ ...(await u0(...a)), machineSide: 'drive-left', drive: 'Z:' });   // the undo left drive Z: mapped
        MX.MachineMounts.PRESS_DEADLINE_MS = fail ? 20000 : 60; stall = true;   // the lost case fails at once (its deadline far), the goes-on case at 60 ms
        let err = null; await P.w.m.remount(id, { now: true }).catch((e) => { err = e; });
        open(); await tick(20);
        const body = err ? MWm.errorBody(err) : null;
        const shown = err ? V.remountRefusalText({ message: err.message, body }, { t: (x, p) => String(x).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? p[k] : m)) }) : '';
        return { code: err && err.code, side: body && body.params && body.params.undoSide, drive: body && body.params && body.params.undoDrive, shown };
      } finally { clearInterval(keep); MX.MachineMounts.PRESS_DEADLINE_MS = was; try { W.stop(); } catch { } }
    };
    const fg = await dFate(MMm, 'fate-goes-on'), fl = await dFate(MMm, 'fate-lost', { fail: true });
    ok(fg.code === 'push_remount_goes_on' && fg.side === 'drive-left' && fg.drive === 'Z:' && /Removing drive Z: on that machine failed/.test(fg.shown) && /goes on by itself/.test(fg.shown)
      && fl.code === 'push_remount_lost' && fl.side === 'drive-left' && fl.drive === 'Z:' && /Removing drive Z: on that machine failed/.test(fl.shown),
      'r12770 (d): a re-mount whose undo left drive Z: mapped — its goes-on AND its lost answers carry what the undo left (undoSide / undoDrive), and the page says the old drive\'s fate with the words, as its success does', { fg, fl });
    // 主开发 r12823: (d)'s RED — the two throws without what the undo left: neither answer names the drive, the page says nothing of its fate
    let fgx = null, flx = null, zfate = null;
    try {
      const MMnoLeft = copyOf(MM, [["        const left = undo && undo.machineSide ? { undoSide: undo.machineSide, ...(undo.drive ? { undoDrive: undo.drive } : {}) } : {};", '        const left = {};']], 'fate-unsaid');
      fgx = await dFate(MMnoLeft, 'fate-goes-on-x'); flx = await dFate(MMnoLeft, 'fate-lost-x', { fail: true });
    } catch (e) { zfate = e.message; }
    ok(!!fgx && !!flx && fgx.code === 'push_remount_goes_on' && flx.code === 'push_remount_lost' && !fgx.side && !flx.side && !/Removing drive Z:/.test(fgx.shown) && !/Removing drive Z:/.test(flx.shown),
      'r12823 (d) RED CONTROL (the two throws without what the undo left): the goes-on and the lost answers name no drive, and the page says nothing of the old drive\'s fate', fgx ? { fgx, flx } : zfate);
    // 主开发 r12823: NO KIND OUTLIVES ITS ACT — after a re-mount that THROWS (its push failed after the undo) and after a push that throws, the
    // folder's key and its kind are gone (nothing left in either map), and a press of that folder then runs. RED: the hold freed only when
    // its act ends well (a throwing act keeps the folder refused «a re-mount … still running» for good); the kind's own line cut (a kind left)
    const dKindGone = async (MX, tag) => {
      const W = heldW(), keep = setInterval(() => { }, 1000);
      try {
        let fail = false;
        const P = pushWorld(MX, W, { onRung: async () => { if (fail) throw new Error('a made-up rung failure on the machine'); } }); P.w.m._online = () => true;
        await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' });
        const id = P.w.m._state.mounts[0].id, key = MX.MachineMounts.actKey('push', 'host-made', path.resolve(P.w.d));
        const left = () => ({ kind: P.w.m._actKindOf(key), held: !!(P.w.m._pressActs && P.w.m._pressActs.has(key)), kindKept: !!(P.w.m._pressKinds && P.w.m._pressKinds.has(key)) });
        fail = true;
        const rm = await P.w.m.remount(id, { now: true }).then(() => 'remounted', (e) => e.code || 'threw'); await tick(5);
        const afterRm = left();
        const push = await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).then(() => 'pushed', (e) => e.code || 'threw'); await tick(5);
        const afterPush = left();
        fail = false;
        const again = await P.w.m.mountPush('host-made', { folder: P.w.d, mode: 'ro' }).then(() => 'pushed', (e) => e.code || 'threw'); await tick(5);
        return { rm, afterRm, push, afterPush, again, afterAgain: left() };
      } finally { clearInterval(keep); try { W.stop(); } catch { } }
    };
    const none = (x) => !!x && x.kind === null && !x.held && !x.kindKept;
    const kg = await dKindGone(MMm, 'kind-gone');
    ok(kg.rm === 'push_remount_lost' && none(kg.afterRm) && !['push_running', 'push_remount_running', 'pushed'].includes(kg.push) && none(kg.afterPush) && kg.again === 'pushed' && none(kg.afterAgain),
      'r12823: no entry and no kind outlives its act — after a re-mount that throws and after a push that throws, that folder\'s key and its kind are gone, and a push of it then runs', kg);
    let kgx = null, zkg = null;
    try { kgx = await dKindGone(copyOf(MM, [['    Promise.resolve(p).then(() => { }, () => { }).then(() => { if (all.get(key) === p) { all.delete(key); kinds.delete(key); } });', '    Promise.resolve(p).then(() => { if (all.get(key) === p) { all.delete(key); kinds.delete(key); } }, () => { });']], 'kind-kept-on-throw'), 'kind-kept-on-throw'); } catch (e) { zkg = e.message; }
    ok(!!kgx && kgx.afterRm.kind === 'remount' && kgx.push === 'push_remount_running',
      'r12823 RED CONTROL (the hold freed only when its act ends well): after a re-mount that throws, its folder stays held «a re-mount … still running» — the next push is refused', kgx || zkg);
    let kgk = null, zkgk = null;
    try { kgk = await dKindGone(copyOf(MM, [['all.delete(key); kinds.delete(key);', 'all.delete(key);']], 'kind-left'), 'kind-left'); } catch (e) { zkgk = e.message; }
    ok(!!kgk && kgk.afterRm.kindKept && !kgk.afterRm.held,
      'r12823 RED CONTROL (the kind\'s own line cut): the key is freed but its kind outlives the act', kgk || zkgk);
    // (f) THE STAND-IN RULE HELD BY A CENSUS: every suite's stand-in root reader (`_rootRead =`) that answers timedOut calls the hooks
    // (onLateExit / onLost) — else that folder stays refused for the life of its tokens. 主开发 r12823: the call is looked for INSIDE THE SAME
    // CUT as its stand-in (its scene: from its line to the end of the block that holds it — the first later line indented less), never
    // anywhere in its file (one scene's call let another's miss pass). CONTROLS: a planted one that never calls them is named; a planted
    // file whose FIRST scene calls them and whose second never does is named too (a file-wide match passes it — shown). The planted texts
    // are built in pieces, so this suite's own words are never read as a stand-in
    { const SI = '_root' + 'Read =', TO = /timedOut:\s*true/, HOOK = /\.onLateExit\(\)|\.onLost\(\)/;
      const sceneOf = (t, i) => {
        const ls = t.lastIndexOf('\n', i) + 1, ind = t.slice(ls).match(/^ */)[0].length;
        let end = t.indexOf('\n', i);
        while (end >= 0) { const nx = t.indexOf('\n', end + 1), line = t.slice(end + 1, nx < 0 ? t.length : nx); if (line.trim() && line.match(/^ */)[0].length < ind) break; end = nx; }
        return t.slice(i, end < 0 ? t.length : end);
      };
      const standIns = (t) => { const out = []; for (let i = t.indexOf(SI); i >= 0; i = t.indexOf(SI, i + 1)) out.push(i); return out; };
      const offenders = (files) => files.filter(([, t]) => standIns(t).some((i) => TO.test(t.slice(i, i + 600).split(/;\n/)[0]) && !HOOK.test(sceneOf(t, i)))).map(([f]) => f);
      const fileWide = (files) => files.filter(([, t]) => standIns(t).some((i) => TO.test(t.slice(i, i + 600).split(/;\n/)[0])) && !HOOK.test(t)).map(([f]) => f);
      const files = fs.readdirSync(path.join(REPO, 'scripts')).filter((f) => f.endsWith('.mjs')).map((f) => [f, fs.readFileSync(path.join(REPO, 'scripts', f), 'utf8')]);
      const one = [['planted.mjs', 't.' + SI + ' async () => ({ timedOut: true, code: null });\n']];
      const two = [['planted-two.mjs', [
        'const a = async () => {',
        '  t.' + SI + ' (p, ms, h) => { setTimeout(() => h.onLateExit(), 5); return Promise.resolve({ timedOut: true, code: null }); };',
        "  await t.readRoot('/made/a');",
        '};',
        'const b = async () => {',
        '  t.' + SI + ' async () => ({ timedOut: true, code: null });',
        "  await t.readRoot('/made/b');",
        '};', ''].join('\n')]];
      const bad = offenders(files), answering = files.filter(([, t]) => t.includes(SI)).length, scenes = files.reduce((n, [, t]) => n + standIns(t).filter((i) => TO.test(t.slice(i, i + 600).split(/;\n/)[0])).length, 0);
      ok(bad.length === 0 && offenders(one).length === 1 && offenders(two).length === 1 && fileWide(two).length === 0 && answering >= 1 && scenes >= 1,
        `r12770 (f) / r12823: every suite's stand-in root reader that answers timed out calls the hooks it is handed (onLateExit / onLost) INSIDE ITS OWN SCENE — ${answering} file(s) hold stand-in readers, ${scenes} answering timed out; CONTROLS: a planted one that never calls them is named, and so is a planted file whose first scene calls them and whose second does not (a file-wide match passes it)`, { bad, one: offenders(one), two: offenders(two), twoFileWide: fileWide(two) }); }
    // s2 / s3: a late failure whose own words say the mount MAY REMAIN is never also told «nothing was added»; the journal line names the
    // machine by its id and the failure by its code — no folder path, no message where no code stands
    { const W = heldW();
      try {
        const P = pushWorld(MMm, W), notices = [], logs = []; P.w.m.broadcast = (m) => { if (m && m.type === 'server-notice') notices.push(m); }; P.w.m.log = (l) => logs.push(String(l));
        const act = { recordId: null, answered: true };
        await P.w.m._lateTold(act, 'push', 'host-made', P.w.d, Promise.reject(MWm.refusal('push_may_remain', { mountpoint: '/home/made/vibespace-remote/x' }))).catch(() => { });
        await P.w.m._lateTold({ recordId: null, answered: true }, 'push', 'host-made', P.w.d, Promise.reject(new Error('a made-up failure with words only'))).catch(() => { });
        await tick(5);
        const [n1, n2] = notices;
        ok(!!n1 && n1.i18n && n1.i18n.key === MWm.WORDS.push_failed_late_remains && !/nothing was added/.test(n1.text) && /has failed: /.test(n1.text) && !!n2 && n2.i18n.key === MWm.WORDS.push_failed_late && /nothing was added/.test(n2.text)
          && logs.length === 2 && logs.every((l) => l.includes('host-made') && !l.includes(P.w.d)) && logs[0].includes('push_may_remain') && !logs[1].includes('a made-up failure with words only'),
          'r12696 s2 / s3: a late failure whose words say the mount MAY REMAIN is told without «nothing was added»; the journal line names the machine by its id and the failure by its code — no folder path, no message where no code stands', { n1: n1 && n1.text, n2: n2 && n2.text, logs });
      } finally { try { W.stop(); } catch { } } }
    // s4: a read whose child could not be started (or a folder the hub cannot enter) says «could not be read», never «does not exist»
    // (主开发 r12823, NAMED, no code: root_unread's detail is still the start's own error text, as the release put it — it goes to a code when
    // that line is next touched)
    { const d = dirOf('root-unstarted'), t = new WDm.MountTokens({ dataDir: d, log: () => { } });
      const said = async (answer, sub) => { t._rootRead = async () => answer; try { await t.readRoot(path.join(d, sub), { ms: 50 }); return 'read'; } catch (e) { return (e.code ? e.code + '|' : '') + e.message; } };   // r12770 (c): its code with its words   // a folder each: one read in flight a folder (s5)
      const w1 = await said({ code: null, started: false, error: new Error('spawn sh ENOENT') }, 'u1'), w2 = await said({ code: 1, stdout: '' }, 'u2'), w3 = await said({ code: 3, stdout: '' }, 'u3');
      ok(/^root_unread\|root could not be read: spawn sh ENOENT/.test(w1) && w2 === 'root_unread|root could not be read: its read ended with code 1' && w3 === 'root does not exist' && !!MWm.WORDS.root_unread && !!MWm.WORDS.root_unread_unknown,
        'r12696 s4: a root read whose child could not be started, or that the hub cannot enter, says it COULD NOT BE READ — «does not exist» only for its own «not there» answer', { w1, w2, w3 }); }
    // s5: ONE ROOT READ IN FLIGHT A FOLDER — a press while that folder's read has not ended answers folder_hung at once and starts no second
    // child; another folder reads; once the first read ended a new one starts. RED: no in-flight read asked (a child a press)
    const oneRead = async (WX) => {
      const d = dirOf('root-one-read'), A = path.join(d, 'a'), Bf = path.join(d, 'b'), t = new WX.MountTokens({ dataDir: d, log: () => { } });
      let n = 0, letA = null; const heldA = new Promise((r) => { letA = r; });
      t._rootRead = (p) => { n++; return p === A && n === 1 ? heldA : Promise.resolve({ code: 0, stdout: p + '\n' }); };
      const first = t.readRoot(A, { ms: 50 }).then((r) => r.real, (e) => e.code || e.message);
      const secondP = t.readRoot(A, { ms: 50 }).then((r) => r.real, (e) => e.code || e.message);   // r12770: a second ask while that read is in flight
      await tick(5); const nAt = n, other = await t.readRoot(Bf, { ms: 50 }).then((r) => r.real, (e) => e.code || e.message);
      letA({ code: 0, stdout: A + '\n' }); const f = await first, second = await secondP; await tick(5);
      const third = await t.readRoot(A, { ms: 50 }).then((r) => r.real, (e) => e.code || e.message);
      return { second, nAt, other, first: f, third, n };
    };
    const one5 = await oneRead(WDm);
    ok(one5.second === one5.first && one5.nAt === 1 && one5.other === path.join(path.dirname(one5.first), 'b') && one5.third === one5.first && one5.n === 3,
      'r12696 s5 / r12770 THE LAW: a second ask of a folder\'s root while its read is in flight JOINS that read and takes its answer — ONE child, both answered; another folder reads; once it ended, a new read starts', one5);
    let one5x = null, zone5 = null;
    try { one5x = await oneRead(copyOf(WD, [["    if (e && e.timedOut) throw MWR.refusal('folder_hung', { path: root });", "    if (e) throw MWR.refusal('folder_hung', { path: root });"]], 'root-read-refused')); } catch (e) { zone5 = e.message; }   // stale-pins: kept — b67f2fce7's refusal, compiled back in as the red
    ok(!!one5x && one5x.second === 'folder_hung' && one5x.nAt === 1,
      'r12770 RED CONTROL (b67f2fce7: a read in flight refuses): the second HEALTHY ask is told the folder does not respond — untrue — and on a re-mount after its undo', one5x || zone5);
    // …and a read that TIMED OUT (its child killed but not yet gone, D-state) keeps that folder's next read refused until the starter says the
    // child ended at last (onLateExit) — one stuck child a folder at most. RED: freed at the timed-out answer (a stuck child a press, past its kill)
    const stuckRead = async (WX, hook = 'late') => {   // r12823: the starter's word may also be its LOSS (onLost)
      const d = dirOf('root-stuck-read-' + hook), A = path.join(d, 'a'), t = new WX.MountTokens({ dataDir: d, log: () => { } });
      let n = 0, hooks = null;
      t._rootRead = (p, ms, h) => { n++; if (n === 1) { hooks = h; return Promise.resolve({ started: true, timedOut: true, code: null, stdout: '' }); } return Promise.resolve({ code: 0, stdout: p + '\n' }); };
      const first = await t.readRoot(A, { ms: 50 }).then(() => 'read', (e) => e.code || e.message); await tick(5);
      const second = await t.readRoot(A, { ms: 50 }).then(() => 'read', (e) => e.code || e.message); const nAt = n;
      if (hooks) { if (hook === 'lost') hooks.onLost(); else hooks.onLateExit(); } await tick(5);
      const third = await t.readRoot(A, { ms: 50 }).then((r) => r.real, (e) => e.code || e.message);
      return { first, second, nAt, third, n, A };
    };
    const stuck = await stuckRead(WDm);
    ok(stuck.first === 'folder_hung' && stuck.second === 'folder_hung' && stuck.nAt === 1 && stuck.third === stuck.A && stuck.n === 2,
      'r12696 s5: a root read that TIMED OUT keeps its folder\'s next read refused (folder_hung, no second child) until the starter says its child ended at last — one stuck child a folder at most', stuck);
    let stuckx = null, zstuck = null;
    try { stuckx = await stuckRead(copyOf(WD, [["      mine.run.then((a) => { if (a && a.timedOut) mine.timedOut = true; else freeRead(); }, () => freeRead());\n", "      mine.run.then(() => freeRead(), () => freeRead());\n"]], 'root-stuck-freed')); } catch (e) { zstuck = e.message; }
    ok(!!stuckx && stuckx.second !== 'folder_hung' && stuckx.nAt === 2,
      'r12696 s5 RED CONTROL (freed at the timed-out answer): a press after a read that timed out starts another child while the first may still be stuck', stuckx || zstuck);
    // 主开发 r12823: the LOST hook frees a timed-out entry as the late exit does (the starter lost its child: no word will come). RED: its free cut
    const lostR = await stuckRead(WDm, 'lost');
    ok(lostR.first === 'folder_hung' && lostR.second === 'folder_hung' && lostR.nAt === 1 && lostR.third === lostR.A && lostR.n === 2,
      'r12823: a root read that timed out is freed by the starter\'s LOSS (onLost) as by its late exit — its folder refused until then, then a read starts', lostR);
    let lostx = null, zlost = null;
    try { lostx = await stuckRead(copyOf(WD, [['      const hooks = { onLateExit: () => freeRead(), onLost: () => freeRead() };', '      const hooks = { onLateExit: () => freeRead(), onLost: () => { } };']], 'root-lost-kept'), 'lost'); } catch (e) { zlost = e.message; }
    ok(!!lostx && lostx.third === 'folder_hung' && lostx.n === 1,
      'r12823 RED CONTROL (the loss frees nothing): after the starter lost a timed-out read\'s child, that folder stays refused for the life of its tokens', lostx || zlost);
    // 主开发 r12823: TWO ASKERS JOINED on a read that REJECTS (the start threw) and on one that answers UNKNOWN — the same code to both, the
    // entry freed once (none left in the map, the next ask starts ONE new child and reads). REDs: the rejection's free cut (the next ask
    // joins the dead read, told root_unread again, no child); an unknown answer taken for a timed-out one (the folder refused as hung)
    const joinedEnd = async (WX, end) => {
      const d = dirOf('root-joined-' + end), A = path.join(d, 'a'), t = new WX.MountTokens({ dataDir: d, log: () => { } });
      let n = 0, finish = null; const held = new Promise((res, rej) => { finish = end === 'rejects' ? () => rej(new Error('a made-up start failure')) : () => res({ unknown: true }); });
      t._rootRead = (p) => { n++; return n === 1 ? held : Promise.resolve({ code: 0, stdout: p + '\n' }); };
      const said = (x) => x.then((r) => r.real, (e) => (e.code || '') + '|' + e.message);
      const one = said(t.readRoot(A, { ms: 50 })), two = said(t.readRoot(A, { ms: 50 }));
      await tick(5); const nAt = n; finish();
      const [a1, a2] = await Promise.all([one, two]); await tick(5);
      const kept = !!(t._rootReading && t._rootReading.has(A));
      const third = await said(t.readRoot(A, { ms: 50 }));
      return { a1, a2, nAt, kept, third, n, A };
    };
    const jr = await joinedEnd(WDm, 'rejects'), ju = await joinedEnd(WDm, 'unknown');
    ok(jr.a1 === 'root_unread|root could not be read: a made-up start failure' && jr.a2 === jr.a1 && jr.nAt === 1 && !jr.kept && jr.third === jr.A && jr.n === 2
      && /^root_unread_unknown\|/.test(ju.a1) && ju.a2 === ju.a1 && ju.nAt === 1 && !ju.kept && ju.third === ju.A && ju.n === 2,
      'r12823: two askers joined on a root read that REJECTS, and on one that answers UNKNOWN, are told the same code; the entry is freed once — the next ask starts one new child and reads', { jr, ju });
    let jrx = null, zjr = null, jux = null, zju = null;
    try { jrx = await joinedEnd(copyOf(WD, [["      mine.run.then((a) => { if (a && a.timedOut) mine.timedOut = true; else freeRead(); }, () => freeRead());\n", "      mine.run.then((a) => { if (a && a.timedOut) mine.timedOut = true; else freeRead(); }, () => { });\n"]], 'root-reject-kept'), 'rejects'); } catch (e) { zjr = e.message; }
    ok(!!jrx && jrx.kept && /^root_unread\|/.test(jrx.third) && jrx.n === 1,
      'r12823 RED CONTROL (the rejection frees nothing): the folder\'s next ask joins the dead read — told «could not be read» again, no child started', jrx || zjr);
    try { jux = await joinedEnd(copyOf(WD, [["      mine.run.then((a) => { if (a && a.timedOut) mine.timedOut = true; else freeRead(); }, () => freeRead());\n", "      mine.run.then((a) => { if (a && (a.timedOut || a.unknown)) mine.timedOut = true; else freeRead(); }, () => freeRead());\n"]], 'root-unknown-hung'), 'unknown'); } catch (e) { zju = e.message; }
    ok(!!jux && jux.kept && /^folder_hung\|/.test(jux.third) && jux.n === 1,
      'r12823 RED CONTROL (an unknown answer taken for a timed-out one): the folder is then refused as not responding, though nothing hung', jux || zju);
    // 主开发 r12823: THE NAMED LIMIT KEPT TRUE (readRoot's r12771 comment) — no product caller hands readRoot a bound of its own (a joiner with a
    // shorter bound would mark a healthy read timed out). Every «.readRoot(» call in server.js and src/ passes the root alone. CONTROL: a
    // planted call with its own bound is named. NAMED LIMIT of this pin: a call reached under another name (a destructured readRoot) is not seen
    { const prod = ['server.js']; const walk = (dd) => { for (const e of fs.readdirSync(path.join(REPO, dd), { withFileTypes: true })) { const r = dd + '/' + e.name; if (e.isDirectory()) walk(r); else if (/\.(c|m)?js$/.test(r)) prod.push(r); } }; walk('src');
      const callsOf = (t) => [...t.matchAll(/\.readRoot\(([^)]*)\)/g)].map((m) => m[1]);
      const all = prod.flatMap((f) => callsOf(srcOf(f)).map((a) => `${f} readRoot(${a})`)), bounded = all.filter((c) => /readRoot\([^)]*,/.test(c));
      const planted = callsOf('    const { real } = await mountTokens.readRoot(root, { ms: 60000 });').filter((a) => a.includes(','));
      ok(all.length >= 2 && bounded.length === 0 && planted.length === 1,
        `r12823: no product caller hands readRoot a bound of its own — ${all.length} call(s), each the root alone (the named limit of the joiner kept true); CONTROL: a planted call with its own bound is named`, { all, bounded }); }
    // THE SHARE ROUTE (POST /api/mount-tokens) pinned: its root read first, then the mint with it
    ok(srcOf('src/server/mounts-plugins-wiring.js').includes("app.post('/api/mount-tokens', async (req, res) => {\n  try {\n    const { name, root, mode } = req.body || {};\n    const { real } = await mountTokens.readRoot(root);")
      && srcOf('src/server/mounts-plugins-wiring.js').includes("const { raw, rec } = mountTokens.mint({ name, root, mode, real });"),
      'r12428 the share route reads its root first (readRoot) and mints with it — the route\'s two lines');
    let h3x = null, z3x = null;
    try { h3x = await m3(copyOf(MM, [["      if (made) { this._notify(); throw e; }\n", '']], 'm3-kills'), 'm3-x', { plant: true }); } catch (e) { z3x = e.message; }
    ok(!!h3x && h3x.at.recs === 1 && h3x.at.revoked === 1 && h3x.at.doors === 1,
      'M3 RED CONTROL (b5ecaeffb\'s catch: no word that the record was made): the same throw revokes the pass and closes the door of a record that lives and lands — a dead mount', h3x || z3x);

    // ITEM SIX (主开发 r12289 / r12293 / r12393, lane nl-mounts) — THE RESEED's CURSOR REMOVAL OFF THE HUB's LOOP: a Gmail storage whose scope an
    // edit changed drops its sync worker's cursor ON THE WRITER's THREAD (removeAfter, the unlink HELD here on the stand-in thread), awaited
    // before any reconnect under the writer's sync bound; a Connect meanwhile JOINS that wait; past the bound: line (5)'s words, once
    const CUR = '.vibespace-gmail-state.json', SIXW = "saved — this mail storage’s old sync point is not removed yet (its folder is slow to answer), so it stays disconnected; press Connect once that folder answers";
    const sixWorld = async (M, W, tag, ev) => {
      const { m, file } = await mountsAt(M, W, tag, ev);
      const mail = path.join(path.dirname(file), 'mail'); fs.mkdirSync(mail, { recursive: true });
      const SF = path.join(mail, CUR); fs.writeFileSync(SF, JSON.stringify({ historyId: '100' }));
      m._state.mounts.push({ id: 'gm-made', type: 'gmail', name: 'made-up-mail', mode: 'ro', desired: 'mounted', customPath: mail, syncCount: 200, labelIds: '', query: '', groupBy: 'none' });
      m.isMounted = () => false; m._connectHeld = () => false;
      const connects = []; m._mountInner = async (id) => { connects.push({ id, cursorStood: fs.existsSync(SF) }); return true; };   // the worker's start: is the OLD cursor still there?
      return { m, file, SF, connects };
    };
    // (a) released inside the bound: the loop turns, nothing answered or reconnected while held; then removed, answered once, reconnected once
    const sixSoon = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(M, W, tag, ev);
        m._bound = () => 5000;   // released INSIDE the bound: a bound far from the hold's length, so a loaded machine never reads it as past
        STAND.clearApplied(CUR); STAND.holdUntil(CUR);
        let fired = false; setTimeout(() => { fired = true; }, 0);
        let done = false, err = null; const p = m.update('gm-made', { query: 'in:anywhere' }).then(() => { done = true; }, (e) => { err = e; });
        const atCall = fs.existsSync(SF);   // the edit's synchronous run: nothing removed on the loop
        await until(() => STAND.applied(CUR).includes('hold') && fired, 'the cursor\'s unlink held (its hold applied) and the timer');
        const whileHeld = { fired, done, connects: connects.length, cursorStands: fs.existsSync(SF) };
        STAND.unhold(CUR); await p; await tick(20);
        return { atCall, whileHeld, done, err: err && err.code, connects: connects.slice(), cursorGone: !fs.existsSync(SF) };
      } finally { STAND.unhold(CUR); try { W.stop(); } catch { } }
    };
    const x6 = await sixSoon(MOm, 'six-soon');
    ok(x6.atCall && x6.whileHeld.fired && !x6.whileHeld.done && x6.whileHeld.connects === 0 && x6.whileHeld.cursorStands && x6.done && x6.err === null && x6.connects.length === 1 && x6.connects[0].cursorStood === false && x6.cursorGone,
      'ITEM SIX (a) a Gmail edit that changes its scope: the old cursor is removed on the WRITER\'s THREAD — held there, the loop turns, the edit neither answered nor reconnected; released, the cursor is gone, then ONE reconnect (its worker never sees the old cursor) and the answer', x6);
    const RESEED_NOW = "if (said === 'reseed' && row.syncStateFile) { reseeded = true; this._cursorOwe(m.id, path.join(this.pathOf(m), row.syncStateFile)); }";
    let x6r = null, y6r = null;
    try { const MR = copyOf(MO, [[RESEED_NOW, "if (said === 'reseed' && row.syncStateFile) { const sf = path.join(this.pathOf(m), row.syncStateFile); try { require('./store-writer.js').storeWriter().forget(sf); } catch { } try { fs.rmSync(sf, { force: true }); } catch { } }"]], 'six-rmsync');   // stale-pins: kept — the release's line, compiled back in as the red
      const W = heldW(), ev = []; try { const { m, SF } = await sixWorld(MR, W, 'six-rmsync', ev); const p = m.update('gm-made', { query: 'in:anywhere' }); x6r = { atCall: fs.existsSync(SF) }; await p; } finally { try { W.stop(); } catch { } } } catch (e) { y6r = e.message; }
    ok(!!x6r && x6r.atCall === false,
      'ITEM SIX RED CONTROL (the release\'s fs.rmSync planted back): the cursor is gone inside the edit\'s SYNCHRONOUS run — removed on the hub\'s loop (a slow mail folder would hold every page)', x6r || y6r);
    // (b) PAST THE BOUND: line (5)'s words, never reconnected; a Connect then: the same words at once; the removal lands by itself; a Connect after it connects
    const sixBound = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(M, W, tag, ev);
        STAND.clearApplied(CUR); STAND.holdUntil(CUR);
        let done = false, err = null; await m.update('gm-made', { query: 'in:anywhere' }).then(() => { done = true; }, (e) => { err = e; });
        const atBound = { done, err: err && err.code, words: err && err.message, connects: connects.length, cursorStands: fs.existsSync(SF), held: STAND.applied(CUR).includes('hold') };
        let late = null; await m.mount('gm-made').then(() => { late = 'connected'; }, (e) => { late = e.code; });
        const connectsLate = connects.length;
        STAND.unhold(CUR); await until(() => !(m._cursorOwed && m._cursorOwed.has('gm-made')), 'the removal landing by itself');
        await m.mount('gm-made');
        return { atBound, late, connectsLate, cursorGone: !fs.existsSync(SF), after: connects.slice() };
      } finally { STAND.unhold(CUR); try { W.stop(); } catch { } }
    };
    const b6 = await sixBound(MOm, 'six-bound');
    ok(b6.atBound.held && !b6.atBound.done && b6.atBound.err === 'sync_point_not_removed' && b6.atBound.words === SIXW && b6.atBound.connects === 0 && b6.atBound.cursorStands
      && b6.late === 'sync_point_not_removed' && b6.connectsLate === 0 && b6.cursorGone && b6.after.length === 1 && b6.after[0].cursorStood === false,
      'ITEM SIX (b) past the writer\'s bound: the edit is answered by NAME (sync_point_not_removed — saved, its old sync point not removed yet, it stays disconnected), never reconnected; a Connect then is told the same at once; the removal lands by itself; a Connect after it connects (no old cursor)', b6);
    let b6x = null, y6b = null;
    try { b6x = await sixBound(copyOf(MO, [["    const cursor = reseeded && wasMounted ? await this._cursorWait(id) : { gone: true };", "    const cursor = { gone: true }; if (reseeded) this._cursorWait(id);"]], 'six-nowait'), 'six-nowait'); } catch (e) { y6b = e.message; }
    ok(!!b6x && b6x.atBound.done === true && b6x.atBound.err === null && b6x.atBound.connects === 0,
      'ITEM SIX RED CONTROL (the edit not waiting for the removal): past the bound the edit is answered as done — the person never told it stays disconnected', b6x || y6b);
    // (c) r12393 THE CHOICE: a Connect pressed WHILE the removal is pending (inside the bound) JOINS the same wait, then connects — once
    const sixJoin = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(M, W, tag, ev);
        m._bound = () => 5000;   // released INSIDE the bound: a bound far from the hold's length, so a loaded machine never reads it as past
        STAND.clearApplied(CUR); STAND.holdUntil(CUR);
        const p = m.update('gm-made', { query: 'in:anywhere' }).catch(() => { });
        await until(() => STAND.applied(CUR).includes('hold'), 'the cursor\'s unlink held');
        let joined = null; const c = m.mount('gm-made').then(() => { joined = 'connected'; }, (e) => { joined = e.code; });
        await tick(10);
        const whileHeld = { joined, connects: connects.length, cursorStands: fs.existsSync(SF) };
        STAND.unhold(CUR); await c; await p; await tick(20);
        return { whileHeld, joined, connects: connects.slice() };
      } finally { STAND.unhold(CUR); try { W.stop(); } catch { } }
    };
    const j6 = await sixJoin(MOm, 'six-join');
    ok(j6.whileHeld.joined === null && j6.whileHeld.connects === 0 && j6.whileHeld.cursorStands && j6.joined === 'connected' && j6.connects.length === 1 && j6.connects[0].cursorStood === false,
      'ITEM SIX (c, r12393) a Connect pressed while the old cursor\'s removal is pending: it WAITS (the same wait), then connects — ONE start, after the cursor is gone', j6);
    let j6x = null, y6j = null;
    try { j6x = await sixJoin(copyOf(MO, [["    if (this._cursorOwed?.has(id)) { const cw = await this._cursorWait(id); if (!cw.gone) throw MW.refusal('sync_point_not_removed'); }", "    "]], 'six-nojoin'), 'six-nojoin'); } catch (e) { y6j = e.message; }
    ok(!!j6x && j6x.whileHeld.connects >= 1 && j6x.connects[0].cursorStood === true,
      'ITEM SIX RED CONTROL (a Connect that does not wait): the worker starts while the OLD cursor still stands — the new scope read from the old point', j6x || y6j);
    // 主开发 r12934 (a): GONE IS TRUE AND NOTHING ELSE — a writer whose answer's removed is a WORD (not true) has not removed the cursor: the
    // edit is told sync_point_not_removed, nothing reconnects, the storage stays owed. RED: the answer read by its truthiness (the word = gone)
    const sixWord = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(M, W, tag, ev);
        m._storeWriter = { ...W, removeAfter: async () => ({ removed: 'yes', why: null }) };   // the same writer, its removal answered by a word
        const err = await m.update('gm-made', { query: 'in:anywhere' }).then(() => null, (e) => e.code || e.message);
        await tick(5);
        return { err, connects: connects.length, owed: !!(m._cursorOwed && m._cursorOwed.has('gm-made')), cursorStands: fs.existsSync(SF) };
      } finally { try { W.stop(); } catch { } }
    };
    const w6 = await sixWord(MOm, 'six-word');
    ok(w6.err === 'sync_point_not_removed' && w6.connects === 0 && w6.owed && w6.cursorStands,
      'r12934 (a): a removal answered with removed as a WORD (not true) is not gone — the edit is told sync_point_not_removed, nothing reconnects, the storage stays owed', w6);
    let w6x = null, y6w = null;
    try { w6x = await sixWord(copyOf(MO, [["    const goneOf = (r) => !!r && (r.removed === true || r.why === 'absent');", "    const goneOf = (r) => !!(r && (r.removed || r.why === 'absent'));"]], 'six-truthy'), 'six-truthy'); } catch (e) { y6w = e.message; }
    ok(!!w6x && w6x.err === null && w6x.connects === 1,
      'r12934 (a) RED CONTROL (the answer read by its truthiness): the word counts as removed — the worker starts while the old cursor stands', w6x || y6w);
    // 主开发 r12934 (c): THE WAIT IS ALWAYS BOUNDED — a writer that states no bound (no flushDeadline: the store's _bound answers nothing)
    // still ends the cursor wait at the writer's own default sync bound (a third of the stop's grace; a 1 s grace here ⇒ 333 ms): the Save is
    // answered sync_point_not_removed while the unlink stays held. RED: no bound when the store's answers nothing — the Save never answers
    const sixNoBound = async (M, tag) => {
      const W = heldW(), ev = [], was = process.env.VIBESPACE_STOP_GRACE_S, keep = setInterval(() => { }, 1000);   // the loop held: the red's unbounded wait has no timer of its own (the writer's thread holds nothing)
      try {
        const { m, connects } = await sixWorld(M, W, tag, ev);
        process.env.VIBESPACE_STOP_GRACE_S = '1';
        m._bound = () => undefined;   // the store's bound answers nothing (its own landing then waits the writer's durable default: it lands at once)
        STAND.clearApplied(CUR); STAND.holdUntil(CUR);
        const p = m.update('gm-made', { query: 'in:anywhere' }).then(() => 'answered', (e) => e.code || e.message);
        await until(() => STAND.applied(CUR).includes('hold'), 'the cursor\'s unlink held');
        const said = await Promise.race([p, tick(1500).then(() => 'still waiting')]);
        STAND.unhold(CUR); await p;
        return { said, connects: connects.length };
      } finally { clearInterval(keep); if (was === undefined) delete process.env.VIBESPACE_STOP_GRACE_S; else process.env.VIBESPACE_STOP_GRACE_S = was; STAND.unhold(CUR); try { W.stop(); } catch { } }
    };
    const n6 = await sixNoBound(MOm, 'six-nobound');
    ok(n6.said === 'sync_point_not_removed' && n6.connects === 0,
      'r12934 (c): the cursor wait is ALWAYS bounded — a writer stating no bound ends it at the writer\'s own default sync bound; the Save is answered sync_point_not_removed, nothing reconnects', n6);
    let n6x = null, y6n = null;
    try { n6x = await sixNoBound(copyOf(MO, [["    const ms = this._cursorBound();\n", "    const ms = this._bound();\n"], ["    const bounded = Promise.race([run,", "    const bounded = ms == null ? run : Promise.race([run,"]], 'six-unbounded'), 'six-unbounded'); } catch (e) { y6n = e.message; }
    ok(!!n6x && n6x.said === 'still waiting',
      'r12934 (c) RED CONTROL (no bound when the store\'s answers nothing): the person\'s Save never answers while the folder hangs', n6x || y6n);
    // ── ITEM SIX's FOLLOW (主开发 r13011) ─────────────────────────────────────────────────────────────────────────────────────────────
    // (1) M2 ON EVERY ROAD: the edit's record HELD on the writer (mounts.json rides the answer lane), another page's Connect hands the
    // removal meanwhile — the cursor still stands until that record lands (`after` names mounts.json); then it goes, and no worker starts
    // from it. RED: the removal handed without `after` — it runs on the whole-writes lane while the record is still held
    const sixLandFirst = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(M, W, tag, ev);
        m._bound = () => 5000;
        STAND.clearApplied('mounts.json'); STAND.holdUntil('mounts.json');
        const p = m.update('gm-made', { query: 'in:anywhere' }).then(() => 'answered', (e) => e.code || e.message);
        await until(() => STAND.applied('mounts.json').includes('hold'), 'the edit\'s record held');
        const c = m.mount('gm-made').then(() => 'connected', (e) => e.code || e.message);   // another page's Connect: it hands the removal now
        await tick(80);
        const whileHeld = { cursorStands: fs.existsSync(SF), connects: connects.length };
        STAND.unhold('mounts.json');
        const [edit, conn] = await Promise.all([p, c]); await tick(20);
        return { whileHeld, edit, conn, cursorGone: !fs.existsSync(SF), starts: connects.map((x) => x.cursorStood) };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const lf = await sixLandFirst(MOm, 'six-land-first');
    ok(lf.whileHeld.cursorStands && lf.whileHeld.connects === 0 && lf.edit === 'answered' && lf.conn === 'connected' && lf.cursorGone && lf.starts.length >= 1 && lf.starts.every((x) => x === false),
      'r13011 (1): with the edit\'s record held, another page\'s Connect hands the removal — the cursor stands until that record lands, then goes; no worker starts from it', lf);
    let lfx = null, zlf = null;
    try { lfx = await sixLandFirst(copyOf(MO, [['Promise.resolve(W.removeAfter(e.file, { after: [this._file] }))', 'Promise.resolve(W.removeAfter(e.file))']], 'six-no-after'), 'six-no-after'); } catch (e) { zlf = e.message; }   // stale-pins: kept — 2c3910dd6's removal without its after, compiled back in as the red
    ok(!!lfx && lfx.whileHeld.cursorStands === false,
      'r13011 (1) RED CONTROL (the removal handed without its after): the cursor is removed while the edit\'s record is still held — before it is on disk', lfx || zlf);
    // (2) THE PERSON's WORD READ AGAIN: the edit waits on a held removal, another page presses Disconnect meanwhile — once the removal lands
    // the edit answers saved and does NOT reconnect (the Disconnect stands). RED: the reconnect on the word read before the waits
    const sixDisconnect = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(M, W, tag, ev);
        m._bound = () => 5000;
        STAND.clearApplied(CUR); STAND.holdUntil(CUR);
        const p = m.update('gm-made', { query: 'in:anywhere' }).then(() => 'answered', (e) => e.code || e.message);
        await until(() => STAND.applied(CUR).includes('hold'), 'the cursor\'s unlink held');
        await m.unmount('gm-made');   // another page's Disconnect during the wait
        STAND.unhold(CUR);
        const edit = await p; await tick(20);
        return { edit, connects: connects.length, desired: (m._state.mounts.find((x) => x.id === 'gm-made') || {}).desired, cursorGone: !fs.existsSync(SF) };
      } finally { STAND.unhold(CUR); try { W.stop(); } catch { } }
    };
    const dc = await sixDisconnect(MOm, 'six-disconnect');
    ok(dc.edit === 'answered' && dc.connects === 0 && dc.desired === 'unmounted' && dc.cursorGone,
      'r13011 (2): a Disconnect pressed during the edit\'s wait stands — the edit answers saved and reconnects nothing', dc);
    let dcx = null, zdc = null;
    try { dcx = await sixDisconnect(copyOf(MO, [['    if (wasMounted && (this._word?.get(id) || 0) === word0) {', '    if (wasMounted) {']], 'six-stale-word'), 'six-stale-word'); } catch (e) { zdc = e.message; }   // stale-pins: kept — 2c3910dd6's reconnect on the word read before the waits, compiled back in as the red
    ok(!!dcx && dcx.connects === 1,
      'r13011 (2) RED CONTROL (the reconnect on the word read before the waits): the edit connects the storage against the person\'s Disconnect', dcx || zdc);
    // (3) NO WAIT WHERE NOTHING RECONNECTS: a storage NOT connected (not mounted, not wanted mounted) — the edit answers saved while its
    // removal is still held; the owed mark stays for the connect's own gate. RED: the edit waits as before (past the bound, the sentence)
    const sixIdle = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(M, W, tag, ev);
        m._bound = () => 300;
        m._state.mounts.find((x) => x.id === 'gm-made').desired = 'unmounted';
        STAND.clearApplied(CUR); STAND.holdUntil(CUR);
        const edit = await m.update('gm-made', { query: 'in:anywhere' }).then(() => 'answered', (e) => e.code || e.message);
        const atAnswer = { owed: !!(m._cursorOwed && m._cursorOwed.has('gm-made')), cursorStands: fs.existsSync(SF) };
        STAND.unhold(CUR); await until(() => !(m._cursorOwed && m._cursorOwed.has('gm-made')), 'the removal landing by itself');
        return { edit, atAnswer, connects: connects.length, cursorGone: !fs.existsSync(SF) };
      } finally { STAND.unhold(CUR); try { W.stop(); } catch { } }
    };
    const id6 = await sixIdle(MOm, 'six-idle');
    ok(id6.edit === 'answered' && id6.atAnswer.owed && id6.atAnswer.cursorStands && id6.connects === 0 && id6.cursorGone,
      'r13011 (3): a reseeding edit of a storage that is not connected answers saved at once — its removal goes on by itself, the owed mark kept for a connect', id6);
    let idx = null, zid = null;
    try { idx = await sixIdle(copyOf(MO, [['    const cursor = reseeded && wasMounted ? await this._cursorWait(id) : { gone: true };', '    const cursor = reseeded ? await this._cursorWait(id) : { gone: true };']], 'six-idle-waits'), 'six-idle-waits'); } catch (e) { zid = e.message; }   // stale-pins: kept — 2c3910dd6's wait where nothing reconnects, compiled back in as the red
    ok(!!idx && idx.edit === 'sync_point_not_removed',
      'r13011 (3) RED CONTROL (the edit waits though nothing reconnects): a storage never connected is told it «stays disconnected» past the bound', idx || zid);
    // (5) M6: a removal REFUSED (the storage failing the unlink) — the edit is told the sentence, the storage stays owed; the next Connect
    // hands it AGAIN, the file goes and it connects (once, never from the old cursor). RED: a refused removal kept as the folder's answer
    const sixRefused = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(M, W, tag, ev);
        m._bound = () => 5000;
        STAND.failOn(CUR, true);
        const edit = await m.update('gm-made', { query: 'in:anywhere' }).then(() => 'answered', (e) => e.code || e.message);
        const owed = !!(m._cursorOwed && m._cursorOwed.has('gm-made')), stood = fs.existsSync(SF);
        STAND.failOn(CUR, false);
        const conn = await m.mount('gm-made').then(() => 'connected', (e) => e.code || e.message); await tick(20);
        return { edit, owed, stood, conn, starts: connects.map((x) => x.cursorStood), owedAfter: !!(m._cursorOwed && m._cursorOwed.has('gm-made')), cursorGone: !fs.existsSync(SF) };
      } finally { STAND.failOn(CUR, false); try { W.stop(); } catch { } }
    };
    const rf = await sixRefused(MOm, 'six-refused');
    ok(rf.edit === 'sync_point_not_removed' && rf.owed && rf.stood && rf.conn === 'connected' && rf.starts.length === 1 && rf.starts[0] === false && !rf.owedAfter && rf.cursorGone,
      'r13011 (5) M6: a refused removal leaves the storage owed; the next Connect hands it again, the file goes, and it connects once — never from the old cursor', rf);
    let rfx = null, zrf = null;
    try { rfx = await sixRefused(copyOf(MO, [['if (goneOf(r)) this._cursorOwed.delete(id); else e.run = null; });', 'if (goneOf(r)) this._cursorOwed.delete(id); });']], 'six-refusal-kept'), 'six-refusal-kept'); } catch (e) { zrf = e.message; }
    ok(!!rfx && rfx.conn === 'sync_point_not_removed' && rfx.starts.length === 0,
      'r13011 (5) RED CONTROL (a refused removal kept as the answer): every later Connect is refused though the storage could remove the file now', rfx || zrf);
    // (5) remove() DROPS THE OWED ENTRY, the removal's late answer IGNORED: the record removed while its removal is held — the entry goes
    // with it; an entry planted under that id meanwhile is untouched by the first removal's late answer. RED: the identity check cut
    const sixRemoved = async (M, tag) => {
      const W = heldW(), ev = [];
      try {
        const { m } = await sixWorld(M, W, tag, ev);
        m._bound = () => 5000;
        STAND.clearApplied(CUR); STAND.holdUntil(CUR);
        const p = m.update('gm-made', { query: 'in:anywhere' }).then(() => 'answered', (e) => e.code || e.message);
        await until(() => STAND.applied(CUR).includes('hold'), 'the cursor\'s unlink held');
        await m.remove('gm-made');
        const dropped = !(m._cursorOwed && m._cursorOwed.has('gm-made'));
        const planted = { file: '/made/up/cursor', run: null, wait: null }; m._cursorOwed.set('gm-made', planted);
        STAND.unhold(CUR);
        const edit = await p; await tick(20);
        const kept = m._cursorOwed.get('gm-made') === planted; m._cursorOwed.delete('gm-made');
        return { edit, dropped, kept };
      } finally { STAND.unhold(CUR); try { W.stop(); } catch { } }
    };
    const rm6 = await sixRemoved(MOm, 'six-removed');
    ok(rm6.edit === 'storage_removed_meanwhile' && rm6.dropped && rm6.kept,
      'r13011 (5): remove() drops the owed entry with its record, and the removal\'s late answer touches nothing it does not own (the edit is told storage_removed_meanwhile)', rm6);
    let rm6x = null, zrm6 = null;
    try { rm6x = await sixRemoved(copyOf(MO, [['run.then((r) => { if (this._cursorOwed?.get(id) !== e) return; if (goneOf(r))', 'run.then((r) => { if (goneOf(r))']], 'six-no-identity'), 'six-no-identity'); } catch (e) { zrm6 = e.message; }
    ok(!!rm6x && rm6x.kept === false,
      'r13011 (5) RED CONTROL (the identity check cut): a removal\'s late answer deletes an entry that is not its own', rm6x || zrm6);
    // (5) A SECOND RESEED DURING THE WAIT: the first removal held, a second scope edit replaces the owed entry — both edits answer saved,
    // the cursor goes, nothing owed stays, and no worker starts from the old cursor (the first answer ignored by identity, held by the red above)
    { const W = heldW(), ev = [];
      try {
        const { m, SF, connects } = await sixWorld(MOm, W, 'six-twice', ev);
        m._bound = () => 5000;
        STAND.clearApplied(CUR); STAND.holdUntil(CUR);
        const p1 = m.update('gm-made', { query: 'in:anywhere' }).then(() => 'answered', (e) => e.code || e.message);
        await until(() => STAND.applied(CUR).includes('hold'), 'the cursor\'s unlink held');
        const p2 = m.update('gm-made', { query: 'in:inbox' }).then(() => 'answered', (e) => e.code || e.message);
        await tick(20); const heldConnects = connects.length;
        STAND.unhold(CUR);
        const [a1, a2] = await Promise.all([p1, p2]); await tick(20);
        const tw = { a1, a2, heldConnects, starts: connects.map((x) => x.cursorStood), owed: !!(m._cursorOwed && m._cursorOwed.has('gm-made')), cursorGone: !fs.existsSync(SF) };
        ok(tw.a1 === 'answered' && tw.a2 === 'answered' && tw.heldConnects === 0 && tw.starts.length >= 1 && tw.starts.every((x) => x === false) && !tw.owed && tw.cursorGone,
          'r13011 (5): a second reseed during the wait — both edits answer saved, the cursor goes, nothing stays owed, and no worker starts from the old cursor', tw);
      } finally { STAND.unhold(CUR); try { W.stop(); } catch { } } }
    // (4) THE DIALOG ON THAT CODE (pinned in the page's text; a page drives it in no fast suite): both Edit-dialog saves read
    // sync_point_not_removed as SAVED — the dialog closes, the list is drawn again, its sentence in the page's error toast
    { const SM = srcOf('src/lib/sidebar-mounts.js');
      const n1 = SM.split("catch (e2) { if (e2.code !== 'sync_point_not_removed') { err.textContent = e2.message || 'Failed'; return; } said = e2.message; }").length - 1;
      const n2 = SM.split("if (said) showToast(said, { type: 'error' });").length - 1;
      ok(n1 === 2 && n2 === 2, 'r13011 (4): both Edit-dialog saves close as saved on sync_point_not_removed and show its sentence as the page\'s error toast (no new control, no new sentence)', { n1, n2 }); }
    // ── ITEM SIX's SECOND FOLLOW (主开发 r13062): A STOPPED PASS SAVES NOTHING ──────────────────────────────────────────────────────────────
    // The REAL mail worker (src/gmail-sync.js) over a stand-in mail service: its pass HELD in its history read; meanwhile the reseed as the
    // edit does it — the worker stopped (the edit's unmount), the cursor forgotten in the writer and removed on its thread; then the held
    // read answers (a new history id) and the pass reaches its save. It saves NOTHING: the cursor is gone after, and stays gone.
    // RED: the guard cut — the stopped pass hands the old scope's cursor to the writer, and the file is back after its removal
    const stoppedPass = async (GX, tag) => {
      const W = heldW(), keep = setInterval(() => { }, 1000);   // the loop held: the writer's thread holds nothing
      try {
        const dir = dirOf(tag), fp = path.join(dir, '.vibespace-gmail-state.json');
        fs.writeFileSync(fp, JSON.stringify({ historyId: '100', email: 'made@example.test' }));   // the old scope's cursor
        const gs = new GX.GmailSync({ presets: () => [], onProgress: () => { }, storeWriter: W });
        let letGo = null; const held = new Promise((r) => { letGo = r; }); const asked = [];
        gs._api = async (w, q) => { const at = String(q).split('?')[0]; asked.push(at); if (at === '/history') return held; if (at === '/profile') return { emailAddress: 'made@example.test', historyId: '100' }; return {}; };
        const w = gs.start({ id: 'gm-pass', dir, token: JSON.stringify({ access_token: 'made-up' }), labelIds: '', query: '', syncCount: 200 });
        await until(() => asked.includes('/history'), 'the pass held in its history read');
        gs.stop('gm-pass');   // the edit's unmount stops the worker…
        W.forget(fp); const removal = await W.removeAfter(fp);   // …then the reseed forgets the cursor and removes it on the writer's thread
        const goneAtRemoval = !fs.existsSync(fp);
        letGo({ history: [], historyId: '200' });   // the held read answers: the pass goes on to its save
        await until(() => w.state !== 'syncing', 'the held pass ended');
        await tick(60);
        const goneAfter = !fs.existsSync(fp); await tick(60);
        return { removal, goneAtRemoval, goneAfter, stillGone: !fs.existsSync(fp), back: fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : null };
      } finally { clearInterval(keep); try { W.stop(); } catch { } }
    };
    const GSm = require(path.join(REPO, 'src/gmail-sync.js'));
    const sp = await stoppedPass(GSm, 'stopped-pass');
    ok(!!sp.removal && sp.removal.removed === true && sp.goneAtRemoval && sp.goneAfter && sp.stillGone,
      'r13062: a mail pass held across a reseed and a stop saves NOTHING when it goes on — the cursor removed at the reseed is gone after, and stays gone', sp);
    let spx = null, zsp = null;
    try { spx = await stoppedPass(copyOf('src/gmail-sync.js', [['    if (w.stopped) return Promise.resolve(false);\n', '']], 'stopped-pass-saves'), 'stopped-pass-saves'); } catch (e) { zsp = e.message; }
    ok(!!spx && spx.goneAtRemoval && !spx.goneAfter && /"historyId":"200"/.test(spx.back || ''),
      'r13062 RED CONTROL (the guard cut): the stopped pass hands its cursor to the writer after the forget — the file is back after its removal, and its worker would start from it', spx || zsp);
  }
} finally { /* the real writer stops at the end */ }

console.log('R THE RATE LEGS — each event repeated N times writes zero or one time (a recording writer counts every write asked)');
{
  // R1 port-forwards.json: N dial-ins
  const r1 = async (M) => {
    const rec = recorder(), w = portsWorld(M, rec, [fwd(1, { hostId: 'host-live' })]);
    w.pf._live.set('pf-made1', { rec: { localPort: 47991 }, sockets: new Set(), server: { close() { } } });   // its forward is live
    for (let i = 0; i < N; i++) { await w.pf.onMachineLinked('host-none'); await w.pf.onMachineLinked('host-live'); }
    return rec.asked.length;
  };
  const a1 = await r1(require(path.join(REPO, PF)));
  ok(a1 === 0, `R1 port-forwards.json: ${N} dial-ins of a machine with no forward and ${N} of one whose forward is live write NOTHING (the bytes on disk are the bytes)`, { asked: a1 });
  let x1 = null, y1 = null; try { x1 = await r1(copyOf(PF, [["      if (json === this._asked && !(now && W.pending(this.file))) return;   // r4827: unchanged — nothing asked (a person's act still lands what is owed)\n", ""]], 'r1-no-gate')); } catch (e) { y1 = e.message; }
  ok(x1 === 2 * N, 'R1 RED CONTROL (the gate taken out): every dial-in writes the list again', { asked: x1, why: y1 });

  // R2 port-forwards.json: N heal sweeps of a forward that starts while its republish fails
  const r2 = async (M) => {
    const rec = recorder(), w = portsWorld(M, rec, [fwd(1)]);
    w.pf._start = async () => { }; w.pf._probeForward = () => { }; w.pf._republish = async () => false;   // it starts; the relay does not take it
    for (let i = 0; i < N; i++) { w.pf._healRetryAt.clear(); await w.pf._healSweep(); }   // each sweep: one 5-min retry come due
    return rec.asked.length;
  };
  const a2 = await r2(require(path.join(REPO, PF)));
  ok(a2 <= 1, `R2 port-forwards.json: ${N} heal sweeps of a forward whose republish keeps failing write at most once`, { asked: a2 });
  let x2 = null, y2 = null; try { x2 = await r2(copyOf(PF, [["      if (json === this._asked && !(now && W.pending(this.file))) return;   // r4827: unchanged — nothing asked (a person's act still lands what is owed)\n", ""]], 'r2-no-gate')); } catch (e) { y2 = e.message; }
  ok(x2 === N, 'R2 RED CONTROL (the gate taken out): every sweep writes the list again', { asked: x2, why: y2 });

  // R3 port-forwards.json: N restarts of a published service
  const r3 = async (M) => {
    const rec = recorder(), owner = 'job-made1', id = 'pf-__local__-47001';
    const w = portsWorld(M, rec, [{ id, hostId: '__local__', remotePort: 47001, label: 'service: made-up', ownerJob: owner, error: null }]);
    w.pf._start = async () => { }; w.pf._probeForward = () => { }; w.pf._decideProto = async () => ({ proto: 'http', why: 'override' });
    w.pf._live.set(id, { rec: { localPort: 47999 }, sockets: new Set(), server: { close() { } } });
    w.pf.plugins = { frpPublish: async () => ({ url: 'https://made-up.example.test', name: 'made-up', proto: 'http', subdomain: 'made-up' }), frpUnpublish: async () => { } };
    for (let i = 0; i < N; i++) { await w.pf.forward('__local__', 47001, { label: 'service: made-up', owner }); await w.pf.publish(id); }
    return rec.asked.length;
  };
  const a3 = await r3(require(path.join(REPO, PF)));
  ok(a3 <= 1, `R3 port-forwards.json: ${N} restarts of a published service (its forward with the same label, its publish of the same address) write at most once`, { asked: a3 });
  let x3 = null, y3 = null; try { x3 = await r3(copyOf(PF, [["      if (json === this._asked && !(now && W.pending(this.file))) return;   // r4827: unchanged — nothing asked (a person's act still lands what is owed)\n", ""], ["    else if (label && rec.label !== label) { rec.label = label; this._persist({ now }); }   // B-574d (r4796 (b)): a service's restart names the same label — nothing to write", "    else if (label) { rec.label = label; this._persist({ now: true }); }"]], 'r3-no-gates')); } catch (e) { y3 = e.message; }
  ok(x3 === 2 * N, 'R3 RED CONTROL (the gates taken out): every restart writes the list twice', { asked: x3, why: y3 });

  // R4 machine-mounts.json: N landings of a pull
  const r4 = async (M) => {
    const ra = recorder(), wa = machineWorld(M, ra, (d) => [pull(1, d)]);
    for (let i = 0; i < N; i++) { wa.m._stampLanding(wa.m._state.mounts[0]); await tick(); }
    const rb = recorder(), wb = machineWorld(M, rb, (d) => [pull(1, d, { mountpoint: path.join(d, 'shared') }), pull(2, d, { mountpoint: path.join(d, 'shared'), lastLiveAt: 1 })]);
    for (let i = 0; i < N; i++) { wb.m._stampLanding(wb.m._state.mounts[0]); await tick(); }
    return { alone: ra.asked.length, shared: rb.asked.length, stamped: Number(wa.m._state.mounts[0].lastLiveAt) > 1 };
  };
  const a4 = await r4(require(path.join(REPO, MM)));
  ok(a4.alone === 0 && a4.shared === 1 && a4.stamped, `R4 machine-mounts.json: ${N} landings of a pull alone on its folder write NOTHING (its stamp kept in memory); on a folder it shares with an older-stamped pull, ONE (the rank it moves)`, a4);
  let x4 = null, y4 = null; try { x4 = await r4(copyOf(MM, [["  _stampLanding(rec) { const prev = Number(rec.lastLiveAt) || 0; rec.lastLiveAt = Date.now(); if (this._stampRanks(rec, prev)) this._save(); }", "  _stampLanding(rec) { rec.lastLiveAt = Date.now(); this._save(); }"]], 'r4-every-landing')); } catch (e) { y4 = e.message; }
  ok(!!x4 && x4.alone === N && x4.shared === N, 'R4 RED CONTROL (the release\'s stamp: saved at every landing): every landing writes the list', x4 || y4);

  // R5 mounts.json: N connects of a mount already mounted
  const r5 = async (M) => {
    const rec = recorder(), w = mountsWorld(M, rec);
    const id = w.m.add(s3(1)); w.m._state.mounts.find((x) => x.id === id).desired = 'mounted'; w.m._save({ now: true, why: 'the suite' });
    const n0 = rec.asked.length;
    w.m.isMounted = () => true;   // its daemon answers: the watchdog's connect adopts it
    for (let i = 0; i < N; i++) await w.m.mount(id);
    return rec.asked.length - n0;
  };
  const a5 = await r5(require(path.join(REPO, MO)));
  ok(a5 === 0, `R5 mounts.json: ${N} connects of a mount already mounted (the watchdog's adopt) write NOTHING`, { asked: a5 });
  let x5 = null, y5 = null; try { x5 = await r5(copyOf(MO, [["    if (json === this._asked && !(now && W.pending(this._file))) return true;   // r4827: unchanged — nothing asked (a person's act still lands what is owed)\n", ""]], 'r5-no-gate')); } catch (e) { y5 = e.message; }
  ok(x5 === N, 'R5 RED CONTROL (the gate taken out): every connect writes the list again', { asked: x5, why: y5 });

  // R6 port-forwards.json: the caller names the side — a store with a write OWED while N restarts publish the same address
  const r6 = async (M) => {
    const rec = recorder({ owed: true }), owner = 'job-made6', id = 'pf-__local__-47006';
    let landings = 0; const d0 = rec.durable; rec.durable = (...a) => { landings++; return d0(...a); };   // S-ports (r12119): a person's act AWAITS its landing — the jobs engine's ask none
    const w = portsWorld(M, rec, [{ id, hostId: '__local__', remotePort: 47006, label: 'service: made-up', ownerJob: owner, error: null, publicUrl: 'https://made-up.example.test', publicName: 'made-up', publicProto: 'http', publicSub: 'made-up', publicPort: null }]);
    w.pf._start = async () => { }; w.pf._probeForward = () => { }; w.pf._decideProto = async () => ({ proto: 'http', why: 'override' });
    w.pf._live.set(id, { rec: { localPort: 47998 }, sockets: new Set(), server: { close() { } } });
    w.pf.plugins = { frpPublish: async () => ({ url: 'https://made-up.example.test', name: 'made-up', proto: 'http', subdomain: 'made-up' }), frpUnpublish: async () => { } };
    const f0 = rec.flushes;   // the list made on the folder: its own «made again» landing is not a restart's
    for (let i = 0; i < N; i++) { await w.pf.forward('__local__', 47006, { label: 'service: made-up', owner }); await w.pf.publish(id); }   // the jobs engine's calls: no `now`
    return { flushes: rec.flushes - f0, landings, asked: rec.asked.length };
  };
  const a6 = await r6(require(path.join(REPO, PF)));
  ok(a6.flushes === 0 && a6.landings === 0 && a6.asked === 0, `R6 port-forwards.json: a store whose write is OWED while ${N} restarts of a service forward and publish the same address — no landing is ever asked (none awaited, none held), nothing written`, a6);
  let x6 = null, y6 = null; try { x6 = await r6(copyOf(PF, [["      if (json === this._asked && !(now && W.pending(this.file))) return;   // r4827: unchanged — nothing asked (a person's act still lands what is owed)\n", "      if (json === this._asked && !W.pending(this.file)) return;\n"], ["    this._persist({ now }); if (now) await this._landing(now); this._emit();   // S-ports: the answer after the landing\n", "    this._persist({ now: true }); await this._landing(true); this._emit();\n"]], 'r6-tip-shape')); } catch (e) { y6 = e.message; }   // stale-pins: kept — the release-shaped text, compiled back in as the red control
  ok(!!x6 && x6.landings === N, 'R6 RED CONTROL (the cure\'s tip shape: publish lands «now» whoever calls, the gate steps aside while a write is owed): every restart waits on a landing', x6 || y6);
}

// ── D: the two stores on the synced replace, each through its real act ──────────────────────────────────────────────────────
const LETTER = ['', 'a', 'b', 'c', 'd'];
const RELAY = { relayStatus: () => ({ configured: true }), frpPublish: async (name, port, o) => ({ url: `https://${o.preferSub}.example.test`, proto: 'http', subdomain: o.preferSub }), frpUnpublish: async () => { }, setSelfDialSub: () => { } };
const DOOR = [
  { rel: PL, base: 'plugins.json',
    world: (M) => { const d = dirOf('plugins'), lines = []; const pm = new M.PluginManager({ dataDir: d, plugins: [1, 2, 3, 4].map((n) => PLUGIN(`made-up-${LETTER[n]}`)) }); return { d, file: path.join(d, 'plugins.json'), pm, lines }; },
    act: (w, n) => w.pm.setEnabled(`made-up-${LETTER[n]}`, true),
    landed: (doc, n) => !!doc && doc.includes(`"made-up-${LETTER[n]}"`),
    failed: (t) => t.said.some((l) => /^\[plugins\] plugins\.json not written \(EIO\)/.test(l)),
    tip: "      require('./fd-close.js').renameSynced(this._file + '.tmp', this._file, JSON.stringify(this._state, null, 2), { mode: 0o600, where: 'plugins.json', say: (w) => { if (!noSyncSaid) { noSyncSaid = true; console.warn(`[plugins] ${w}`); } } });\n    } catch (e) { if (loud) throw e; console.warn(`[plugins] plugins.json not written (${(e && e.code) || 'error'}) — the old file stands on disk`); }",
    rel0: "      const tmp = this._file + '.tmp';\n      fs.writeFileSync(tmp, JSON.stringify(this._state, null, 2), { mode: 0o600 });\n      fs.renameSync(tmp, this._file);\n    } catch (e) { if (loud) throw e; }" },   // stale-pins: kept — the release's body, compiled back in as the red control
  { rel: IU, base: 'instance-url.json',
    world: (M) => { const d = dirOf('publish'), lines = []; const iu = M.create({ dataDir: d, plugins: RELAY, port: 1, log: (l) => lines.push(String(l)) }); return { d, file: path.join(d, 'instance-url.json'), iu, lines }; },
    act: (w, n) => w.iu.publish({ sub: `made-up-sub${n}` }),
    landed: (doc, n) => !!doc && doc.includes(`made-up-sub${n}`),
    failed: (t) => t.w.lines.some((l) => /^\[instance-url\] persist failed: .*EIO/.test(l)),
    tip: "  require('../fd-close.js').renameSynced(file + '.tmp', file, JSON.stringify(obj, null, 2), { where: 'instance-url.json', say: (w) => { if (!noSyncSaid) { noSyncSaid = true; console.warn(`[instance-url] ${w}`); } } });",
    rel0: "  fs.writeFileSync(file + '.tmp', JSON.stringify(obj, null, 2));\n  fs.renameSync(file + '.tmp', file);" },   // stale-pins: kept — the release's body, compiled back in as the red control
];
async function doorScene(R, M, code) {
  const w = R.world(M);
  await R.act(w, 1);
  const old = bytes(w.file), p = placeSync(w.file, code);
  let threw = null, said = [];
  try { const x = await warnsOf(async () => { try { return await R.act(w, 2); } catch (e) { threw = e; return null; } }); said = x.out; } finally { p.restore(); }
  return { w, threw, old, now: bytes(w.file), asked: p.asked.length, temps: temps(w.d, R.base), said };
}
console.log('D1 the synced replace: a sync that FAILS reaches its caller; the old file stands');
for (const R of DOOR) {
  const t = await doorScene(R, require(path.join(REPO, R.rel)), 'EIO');
  const facts = { asked: t.asked, threw: t.threw && t.threw.code, oldKept: t.now === t.old, temps: t.temps, failedSaid: R.failed(t) };
  ok(!!t.old && !R.landed(t.old, 2) && t.asked >= 1 && t.now === t.old && t.temps.length === 0 && R.failed(t),
    `D1 ${R.base} (${R.rel}): a sync of its own temp asked; the placed EIO fails the write to its caller (its own words), the OLD file stands byte for byte, no temp left`, facts);
  let red = null, why = null;
  try { red = await doorScene(R, copyOf(R.rel, [[R.tip, R.rel0]], `d1-${R.base}-release`), 'EIO'); } catch (e) { why = e.message; }
  const rf = red && { asked: red.asked, newTookName: R.landed(red.now, 2), failedSaid: R.failed(red) };
  ok(!!red && red.asked === 0 && rf.newTookName && !rf.failedSaid, `D1 RED CONTROL ${R.base}: the release's body asks no sync — under the same placed EIO the NEW bytes take the name and the caller hears nothing`, rf || why);
}
console.log('D2 a file system with no sync at all: the writes land, said ONCE a run (two instances)');
for (const R of DOOR) {
  const M = require(path.join(REPO, R.rel));
  const wa = R.world(M), wb = R.world(M);
  await R.act(wa, 1); await R.act(wb, 1);
  const pa = placeSync(wa.file, 'EINVAL'), pb = placeSync(wb.file, 'EINVAL');
  let a, b;
  try { a = await warnsOf(() => R.act(wa, 2)); b = await warnsOf(() => R.act(wb, 3)); } finally { pb.restore(); pa.restore(); }
  const lines = [...a.out, ...b.out, ...wa.lines, ...wb.lines].filter((l) => l.includes(`${R.base}: its file system does not do a sync (EINVAL)`));
  const facts = { asked: pa.asked.length + pb.asked.length, lines, landed: [R.landed(bytes(wa.file), 2), R.landed(bytes(wb.file), 3)], temps: [...temps(wa.d, R.base), ...temps(wb.d, R.base)] };
  ok(facts.asked >= 2 && lines.length === 1 && !lines[0].includes(wa.d) && !lines[0].includes(wb.d) && facts.landed.every(Boolean) && facts.temps.length === 0,
    `D2 ${R.base}: writes of TWO instances on a file system that does no sync (EINVAL) land; «does not do a sync» is said ONCE a run, with the store's name and the code (no path)`, facts);
}
console.log('D3 plugins.json keeps 0600');
{
  const R = DOOR[0];
  const mode = await (async () => { const w = R.world(require(path.join(REPO, PL))); await R.act(w, 1); return modeOf(w.file); })();
  ok(mode === 0o600, 'D3 plugins.json: written through the door with its mode — 0600', { mode: mode && mode.toString(8) });
  let red = null, why = null;
  try { const w = R.world(copyOf(PL, [[R.tip, "      require('./fd-close.js').renameSynced(this._file + '.tmp', this._file, JSON.stringify(this._state, null, 2), { where: 'plugins.json', say: (w) => { if (!noSyncSaid) { noSyncSaid = true; console.warn(`[plugins] ${w}`); } } });\n    } catch (e) { if (loud) throw e; console.warn(`[plugins] plugins.json not written (${(e && e.code) || 'error'}) — the old file stands on disk`); }"]], 'd3-no-mode')); await R.act(w, 1); red = modeOf(w.file); } catch (e) { why = e.message; }
  ok(red !== null && (red & 0o077) !== 0, 'D3 RED CONTROL: the door asked without the mode leaves the file readable by others', { mode: red !== null ? red.toString(8) : why });
}

console.log('M machine-mounts.json\'s one-time ingest: a failed sync keeps the legacy store and marks the ingest owed');
{
  const boot = (M) => {
    const d = dirOf('migrate'), lines = [], file = path.join(d, 'machine-mounts.json'), legacy = path.join(d, 'host-mounts.json');
    fs.writeFileSync(legacy, JSON.stringify({ mounts: [{ id: 'hm-made1', hostId: 'host-made', folder: '/srv/made', mountpoint: path.join(d, 'mnt'), mode: 'ro', os: 'linux', method: 'rclone-webdav', tokenId: 'tk-made', tunnelPort: 40001, mountedAt: 1 }] }));
    const p = placeSync(file, 'EIO'), rec = recorder();
    let m = null, threw = null;
    try { m = new M.MachineMounts({ dataDir: d, hosts: HOSTS(), mountTokens: { mint: () => null }, log: (l) => lines.push(String(l)), storeWriter: rec }); } catch (e) { threw = e.message; } finally { p.restore(); }
    if (m) MADE.push(m);
    return { asked: p.asked.length, threw, store: bytes(file), legacyKept: fs.existsSync(legacy), migrated: fs.existsSync(legacy + '.migrated'), temps: temps(d, 'machine-mounts.json'), owed: !!(m && m._state.legacyOwed), failedSaid: lines.some((l) => l.startsWith('migration save FAILED') && l.includes('EIO')) };
  };
  const t = boot(require(path.join(REPO, MM)));
  ok(t.asked === 1 && !t.threw && t.store === null && t.legacyKept && !t.migrated && t.temps.length === 0 && t.failedSaid && t.owed,
    'M the ingest\'s save under a placed EIO: a sync asked, the save FAILED and said, no machine-mounts.json and no temp, the legacy store NOT renamed .migrated, the ingest marked OWED (the next start runs it again)', t);
  let r1 = null, y1 = null; try { r1 = boot(copyOf(MM, [["      require('./fd-close.js').renameSynced(this._file + '.tmp', this._file, json, { mode: 0o600, where: 'machine-mounts.json', say: (w) => { if (!noSyncSaid) { noSyncSaid = true; this.log(w); } } });", "      const t = this._file + '.tmp';\n      fs.writeFileSync(t, json, { mode: 0o600 });\n      fs.renameSync(t, this._file);"]], 'm-release-ingest')); } catch (e) { y1 = e.message; }
  ok(!!r1 && r1.asked === 0 && !!r1.store && r1.store.includes('hm-made1') && r1.migrated && !r1.legacyKept,
    'M RED CONTROL: the release\'s ingest asks no sync — the store takes its name unsynced and the legacy store is renamed away beside it', r1 || y1);
  let r2 = null, y2 = null; try { r2 = boot(copyOf(MM, [["this._state.legacyOwed = true; this.log(", "this.log("]], 'm-no-owed-mark')); } catch (e) { y2 = e.message; }
  ok(!!r2 && r2.owed === false, 'M RED CONTROL (the mark taken out): a failed ingest is not owed — a later save of the merged list leaves the legacy store behind for good', r2 || y2);
}

console.log('L plugins.json\'s loud road (the one-time rename migration): a failed sync is THROWN, the old record stands');
{
  const R = DOOR[0];
  const loud = async (M) => {
    const d = dirOf('plugins-loud'), file = path.join(d, 'plugins.json');
    fs.writeFileSync(file, JSON.stringify({ plugins: { 'made-up-old': { enabled: true } } }, null, 2));
    const pm = new M.PluginManager({ dataDir: d, plugins: [PLUGIN('made-up-a')] });
    const old = bytes(file), p = placeSync(file, 'EIO');
    let threw = null; try { pm.renamePlugin('made-up-old', 'made-up-a'); } catch (e) { threw = e; } finally { p.restore(); }
    return { old, now: bytes(file), threw: threw && threw.code, asked: p.asked.length, temps: temps(d, 'plugins.json') };
  };
  const t = await loud(require(path.join(REPO, PL)));
  ok(t.asked === 1 && t.threw === 'EIO' && t.now === t.old && t.now.includes('"made-up-old"') && t.temps.length === 0,
    'L plugins.json (renamePlugin, the migration\'s write): the placed EIO is THROWN to the migration (run again at the next start), the old record stands byte for byte, no temp left', t);
  let red = null, why = null;
  try { red = await loud(copyOf(PL, [[R.tip, R.rel0]], 'l-release')); } catch (e) { why = e.message; }
  ok(!!red && red.asked === 0 && !red.threw && !!red.now && red.now.includes('"made-up-a"'), 'L RED CONTROL: the release\'s body asks no sync — the migration «succeeds» and the moved record takes the name unsynced', red || why);
}

console.log('K the relay\'s sealing: a plugin\'s quiet save is on disk when it returns');
{
  const R = DOOR[0];
  const seal = (M) => {
    const d = dirOf('plugins-seal'), file = path.join(d, 'plugins.json');
    let H = null;
    const pm = new M.PluginManager({ dataDir: d, plugins: [PLUGIN('made-up-k', (h) => { H = h; return { install: async () => ({}), start: () => ({}), stop: () => ({}), status: () => ({}) }; })] });
    H.rec().clearValue = 'made-up-clear'; H.save();   // the clear value written
    delete H.rec().clearValue; H.rec().sealedMark = true; H.save();   // sealed: the clear value dropped — the sealing then says «sealed»
    const atReturn = bytes(file);
    return { pm, atReturn: atReturn === null ? null : { clear: atReturn.includes('made-up-clear'), sealed: atReturn.includes('sealedMark') } };
  };
  const t = seal(require(path.join(REPO, PL)));
  ok(!!t.atReturn && !t.atReturn.clear && t.atReturn.sealed, 'K plugins.json: the sealing\'s quiet save is ON DISK when h.save() returns — the clear value is gone from the file before the sealing says sealed', t.atReturn);
  let red = null, why = null;
  try { red = seal(copyOf(PL, [[R.tip, "      { const bytes = JSON.stringify(this._state, null, 2); setImmediate(() => require('./fd-close.js').renameSynced(this._file + '.tmp', this._file, bytes, { mode: 0o600, where: 'plugins.json' })); }\n    } catch (e) { if (loud) throw e; console.warn(`[plugins] plugins.json not written (${(e && e.code) || 'error'}) — the old file stands on disk`); }"]], 'k-deferred')); } catch (e) { why = e.message; }
  ok(!!red && !(red.atReturn && !red.atReturn.clear && red.atReturn.sealed), 'K RED CONTROL (the save deferred a turn): at the return the file does not hold the sealed record yet', red ? red.atReturn : why);
  await tick(20);   // the red's deferred writes land in their own folder before the run ends
}

// ── §T THE TWIN HOLDS W2, W4 AND W5 (B-7e49, lane bl-tests-a, 主开发 r6109: a leg cannot fall between the two files) ──────
// W2, W4 and W5 (three acts on mounts.json whose landing the real writer refuses) moved VERBATIM to the heavy twin
// scripts/test-mount-store-writes-refused.mjs: each waits for the REAL writer's retry after the refusal (store-pace's 1 s floor, a
// module constant), 8.1 of this file's 10.5 s in the profile 1c0186721. This file runs none of them (each line below is here once: in this list).
// ── C: THE CALL-SITE CENSUS (B-574d S-mounts follow, 主开发 r12289 «the class hunt») ─────────────────────────────────────────────
// Every call of an act of the two stores that SAVES — under every name the hub reaches a manager by (server.js's own names, the wirings'
// deps getMounts / getMachineMounts, the managers' own `this`) — is a row with its landing road. A call site with no row (a new door, or a
// caller the unit never read — the rclone.conf import was one) is red by name; a row whose call moved or went is red by name. The page's
// code (src/lib) reaches the stores only through these routes.
console.log('C the call-site census: every call of a saving act of the two stores has its row and its landing road');
{
  const ACTS_M = ['add', 'addChild', 'addFromRcloneRemote', 'convert', 'remove', 'update', 'mintShare', 'mintShareFromMount', 'mintCephShare', 'revokeShare', 'applyDriveToken', 'setMyStorageConfig', 'importBundle', 'unmount'];
  const ACTS_MM = ['mountPush', 'mountPull', 'unmount', 'onMachineUnpaired', 'remount', '_pushAct'];   // r12696: the push's act under its key (mountPush and the re-mount both reach it)
  const callRe = (recv, acts) => new RegExp(String.raw`${recv}\??\.(${acts.join('|')})\??\.?\(`, 'g');
  const PATS = [[callRe(String.raw`(?:\bmounts|\bgetMounts\??\.?\(\)\??)`, ACTS_M), null], [callRe(String.raw`(?:\bmachineMounts|\bgetMachineMounts\??\.?\(\)\??)`, ACTS_MM), null],
    [callRe(String.raw`\bthis`, ACTS_M), 'src/mounts.js'], [callRe(String.raw`\bthis`, ACTS_MM), 'src/machine-mounts.js']];
  const R = 'replySaved: the route answers on the writer\'s road once mounts.json landed', AW = 'the act awaits its landing (_landed); the route answers after it';
  const ROWS = [   // [file, the text of the call's line (its most specific row), calls, the landing road]
    ['server.js', 'await machineMounts.mountPull(', 1, 'the pull awaits its landing (now), its up after it; the reply after the await (r12127: as built)'],
    ['server.js', 'await machineMounts.mountPush(', 1, 'the push awaits its landing (now); the reply after the await'],
    ['server.js', 'await machineMounts.unmount(String(req.params.id), { now: true })', 1, 'the removal awaits its landing (now); the reply after the await'],
    ['server.js', 'await machineMounts.remount(String(req.params.id), { now: true })', 1, 'mount again: its undo and its push each await their landing (now)'],
    ['src/routes/persistence.js', 'getMounts?.()?.importBundle?.(sens.mounts)', 1, 'the config import: mounts.json joins afterAll on the writer\'s answer road'],
    ['src/server/dial-pairing.js', 'await machineMounts.onMachineUnpaired(', 1, 'a machine\'s removal awaits its ONE landing, its bound shared with port-forwards.json'],
    ['src/server/mounts-plugins-wiring.js', 'const id = mounts.add(req.body || {}); mounts.replySaved(', 1, R],
    ['src/server/mounts-plugins-wiring.js', 'const id = mounts.add({', 3, 'the link import\'s three kinds: ' + R],
    ['src/server/mounts-plugins-wiring.js', 'await mounts.mintCephShare(req.params.id, req.body || {}); mounts.replySaved(', 1, R],
    ['src/server/mounts-plugins-wiring.js', 'const id = mounts.addFromRcloneRemote(r, { mode });', 1, 'the rclone.conf import (r12289 MUST): importedAnswer — landed first, then mounted, then answered'],
    ['src/server/mounts-plugins-wiring.js', 'await mounts.applyDriveToken(req.params.id, req.body?.token, req.body?.client);', 1, AW],
    ['src/server/mounts-plugins-wiring.js', 'await mounts.mintShareFromMount(req.params.id,', 1, R],
    ['src/server/mounts-plugins-wiring.js', 'await mounts.revokeShare(req.params.id); mounts.replySaved(', 1, R],
    ['src/server/mounts-plugins-wiring.js', 'await mounts.unmount(req.params.id, { press: true })', 1, 'the Disconnect press awaits its landing after its detach; notOnDisk when it missed'],
    ['src/server/mounts-plugins-wiring.js', 'await mounts.update(req.params.id, req.body || {});', 1, AW],
    ['src/server/mounts-plugins-wiring.js', 'const id = mounts.addChild(req.params.id, req.body || {}); mounts.replySaved(', 1, R],
    ['src/server/mounts-plugins-wiring.js', 'await mounts.convert(req.params.id,', 1, R],
    ['src/server/mounts-plugins-wiring.js', 'await mounts.remove(req.params.id); mounts.replySaved(', 1, R],
    ['src/mounts.js', "const id = this.add({ type: 's3', origin: 'my-storage'", 1, 'the boot\'s env import: rides the writer (no person waits)'],
    ['src/mounts.js', 'try { this.unmount(old.id); } catch {}', 1, 'the boot\'s cephfs replacement: its unmount road rides the writer'],
    ['src/mounts.js', 'const id = this.add({', 1, 'the boot\'s cephfs replacement: rides the writer (no person waits; named, r12289)'],
    ['src/mounts.js', 'return this.add({', 1, 'addFromRcloneRemote: its route\'s importedAnswer'],
    ['src/mounts.js', 'try { this.setMyStorageConfig(bundle.myStorage); } catch {}', 1, 'importBundle: the import\'s one landing'],
    ['src/mounts.js', 'const nid = this.add(m);', 1, 'importBundle: the import\'s one landing'],
    ['src/mounts.js', 'try { this.addChild(parent.id, m); } catch {}', 1, 'importBundle: the import\'s one landing'],
    ['src/mounts.js', 'if (this.isMounted(m)) await this.unmount(id);', 3, 'convert / remove / edit detach first: the unmount road rides the writer; the act\'s own save lands after'],
    ['src/mounts.js', 'try { await this.unmount(c.id); await this.mount(c.id); } catch {}', 1, 'an edit\'s bounce of a credential\'s children: after the edit\'s landing'],
    ['src/mounts.js', 'await Promise.resolve(this.unmount(id, { internal: true }))', 1, 'an internal teardown: rides the writer'],
    ['src/mounts.js', 'await this.unmount(m.id, { internal: true });', 2, 'internal teardowns (a hang, a zombie): ride the writer'],
    ['src/mounts.js', 'try { await this.unmount(m.id); await this.mount(m.id); } catch {}', 1, 'a Drive sign-in\'s bounce: after its landing'],
    ['src/mounts.js', 'return this.mintShare({', 1, 'mintShareFromMount: its route\'s replySaved'],
    ['src/machine-mounts.js', 'try { undo = await this.unmount(id, { now }); }', 1, 'mount again\'s undo: awaits its landing (now)'],
    ['src/machine-mounts.js', 'await this._pushAct(hostId, {', 1, 'mount again\'s push (r12696: the act under the key the re-mount holds): awaits its landing (now)'],
    ['src/machine-mounts.js', 'return this._pushAct(hostId, opts, key, folderAbs);', 1, 'the push (r12696): its key asked, then its act, which awaits its landing (now) — the route\'s own row above'],
    ['src/machine-mounts.js', 'try { const r = await this.unmount(rec.id);', 1, 'a machine\'s removal: each record\'s unmount rides the writer, its ONE landing after them'],
  ];
  const filesOf = () => { const out = ['server.js']; const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = d + '/' + e.name; if (e.isDirectory()) { if (r !== 'src/lib') walk(r); } else if (/\.(c|m)?js$/.test(r)) out.push(r); } }; walk('src'); return out; };
  // (r12394 S5) WIDENED: a manager held under ANOTHER NAME in a file (`const M0 = getMounts?.()` — src/routes/persistence.js's form) is a receiver
  // there too. NAMED LIMITS, not seen: a destructured act (`const { update } = mounts`), a manager handed on as an argument under a new name,
  // data/bin (its CLIs reach the stores only through these routes); and a row proves its call exists and its count — not that it awaits
  const ALIAS = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(getMounts|getMachineMounts)\??\.?\(\)/g;
  const aliasPats = (t) => { const out = []; ALIAS.lastIndex = 0; let a; while ((a = ALIAS.exec(t))) out.push([callRe(String.raw`\b${a[1].replace(/\$/g, '\\$')}`, a[2] === 'getMounts' ? ACTS_M : ACTS_MM), null]); return out; };
  const callsOf = (texts) => { const out = []; for (const [f, t] of texts) { const pats = [...PATS, ...aliasPats(t)]; t.split('\n').forEach((l, i) => { const s = l.trim(); if (/^(\/\/|\*)/.test(s)) return; for (const [re, only] of pats) { if (only && only !== f) continue; re.lastIndex = 0; let m; while ((m = re.exec(l))) out.push({ f, line: i + 1, act: m[1], text: s }); } }); } return out; };
  const judge = (calls) => {
    const bad = [], n = new Map();
    for (const c of calls) { const r = ROWS.filter((x) => x[0] === c.f && c.text.includes(x[1])).sort((a, b) => b[1].length - a[1].length)[0]; if (!r) { bad.push(`UNNAMED: ${c.f}:${c.line} ${c.act}() — ${c.text.slice(0, 110)}`); continue; } n.set(r, (n.get(r) || 0) + 1); }
    for (const r of ROWS) if ((n.get(r) || 0) !== r[2]) bad.push(`${r[0]}: the row «${r[1]}» names ${r[2]} call(s), the tree holds ${n.get(r) || 0}`);
    return bad;
  };
  const texts = new Map(filesOf().map((f) => [f, srcOf(f)]));
  const calls = callsOf(texts), bad = judge(calls);
  ok(bad.length === 0 && calls.length === ROWS.reduce((a, r) => a + r[2], 0) && ROWS.every((r) => typeof r[3] === 'string' && r[3].length > 10),
    `C every call of a saving act of mounts.json and machine-mounts.json (${calls.length} calls in ${new Set(calls.map((c) => c.f)).size} files, ${ROWS.length} rows) names its landing road`, bad);
  { const planted = new Map(texts); planted.set('src/server/mounts-plugins-wiring.js', texts.get('src/server/mounts-plugins-wiring.js') + '\n  try { await mounts.update(req.params.id, {}); res.json({}); } catch { }\n');
    ok(judge(callsOf(planted)).some((b) => /^UNNAMED: src\/server\/mounts-plugins-wiring\.js:\d+ update\(\)/.test(b)), 'C RED CONTROL: a call site with no row (a planted route calling update) is red by name — UNNAMED'); }
  { const aliased = new Map(texts); aliased.set('src/routes/persistence.js', texts.get('src/routes/persistence.js') + '\n  const M9 = getMounts?.(); if (M9) await M9.update("made-up", {});\n');   // (r12394 S5)
    ok(judge(callsOf(aliased)).some((b) => /^UNNAMED: src\/routes\/persistence\.js:\d+ update\(\)/.test(b)), 'C RED CONTROL (r12394 S5): a call through a manager held under another name (const M9 = getMounts?.()) is seen — UNNAMED'); }
  { const gone = new Map(texts); gone.set('src/server/mounts-plugins-wiring.js', texts.get('src/server/mounts-plugins-wiring.js').replace('const id = mounts.addFromRcloneRemote(r, { mode });', 'const id = null;'));
    ok(judge(callsOf(gone)).some((b) => /addFromRcloneRemote\(r, \{ mode \}\);» names 1 call\(s\), the tree holds 0/.test(b)), 'C RED CONTROL: a row whose call went (the rclone.conf import\'s add taken out) is red by name'); }
}

console.log('§T the heavy twin holds W2, W4 and W5');
{
  const twinRel = 'scripts/test-mount-store-writes-refused.mjs';
  const twin = fs.existsSync(path.join(REPO, twinRel)) ? fs.readFileSync(path.join(REPO, twinRel), 'utf8') : '';
  const here = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8');
  const MOVED = ["'w2-every-save-waits'", "'W2 RED CONTROL (the answer taken off the landing)", "ok(!!red && red.written === false, 'W4 RED CONTROL", "ok(!!red && (red.threw === 'not-durable' || !red.detached), 'W5 RED CONTROL"];
  const holds = (t) => MOVED.every((h) => t.split(h).length === 2);
  ok(holds(twin) && MOVED.every((h) => here.split(h).length === 2), '§T the heavy twin holds W2, W4 and W5 — W2\'s two RED CONTROLS, W4\'s RED CONTROL, W5\'s RED CONTROL — and this file runs none of them',
    MOVED.map((h) => `${twin.split(h).length - 1} in the twin, ${here.split(h).length - 1} here: ${h.slice(0, 50)}`).join(' | '));
  ok(/\{ name: 'test-mount-store-writes-refused', tier: 'heavy',/.test(srcOf('scripts/ci.mjs')), '§T the twin is a HEAVY row of the tier');
  const planted = twin.replace(MOVED[2], '');   // RED CONTROL, judged on its witness (r5135 law 1): the plant is in force only if it took the line out
  if (planted === twin) ok(false, '§T RED CONTROL: its plant took W4\'s RED CONTROL out of the twin', 'the plant was not in force — the twin holds no such line; nothing judged');
  else ok(!holds(planted), 'RED CONTROL — a twin without W4\'s RED CONTROL is no longer the moved W4: §T goes red');
}

for (const x of MADE) { try { clearInterval(x._sweep); clearInterval(x._watch); } catch { /* none */ } }
try { RW.stop(); } catch { /* stopped */ }
report();
