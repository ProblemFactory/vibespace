#!/usr/bin/env node
// test-mount-store-writes' W2, W4 AND W5, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, lane bl-tests-a, 主开发 r6109): three acts on
// mounts.json whose landing the real store writer REFUSES (its stand-in thread's failOn) — W2 a person's act throws not-durable and a
// save no person pressed never throws; W4 an unchanged state after a failed landing is still written once the storage answers; W5 a
// person's Disconnect is done first and its record lands after (B-574d S-mounts, lane nl-mounts, 主开发 r12117: the person's act AWAITS
// its landing — W2 and W4 read its answer on the route's road, whenSaved; W5's red plants the old wait before the detach; §SX below: THE
// REDS of test-mount-store-writes' §S, the old wait planted back — real-writer stall scenes, heavy by the tier rule). Each waits for the REAL writer's own retry after the refusal (its
// floor is store-pace's RETRY_FLOOR_MS, 1 s, a module constant), once per scene and per red control: 8.1 of the fast file's 10.5 s
// in the never-lined profile 1c0186721 (machine 2). Everything below is test-mount-store-writes.mjs's own text, in its order, but
// this head, the try's frame and the three blocks' neighbours: the prelude (lines 57 to 142) is copied whole. The fast file pins
// that this one holds the moved blocks (§T there).
// Run: node scripts/test-mount-store-writes-refused.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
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
  console.log('W2 mounts.json: a person\'s act whose landing FAILS is answered not-durable (at once, as the release); a save no person pressed never throws');
  {
    const answerOf = (m) => new Promise((r) => m.whenSaved(null, r));   // B-574d S-mounts: the person's answer rides the landing (the route's road): null, or today's not-durable Error
    const scene = async (M) => {
      const w = mountsWorld(M, RW);
      w.m.add(s3(1)); await landed(w.file);
      const old = bytes(w.file), s0 = SAID.length;
      STAND.failOn('mounts.json', true);
      let threw = null, sweepThrew = null;
      try {
        try { w.m.add(s3(2)); threw = await answerOf(w.m); } catch (e) { threw = e; }
        try { w.m._state.mounts[0].desired = 'mounted'; w.m._save(); } catch (e) { sweepThrew = e; }   // the watchdog's road: a save no person pressed
      } finally { STAND.failOn('mounts.json', false); }
      const kept = bytes(w.file) === old, said = SAID.slice(s0).some((l) => l.includes('mounts.write not written'));
      const lands = await landed(w.file), doc = bytes(w.file) || '';
      return { threw: threw ? { code: threw.code, sentence: threw.message === NOT_DURABLE } : null, sweepThrew: sweepThrew ? sweepThrew.code || sweepThrew.message : null, kept, said, later: lands && doc.includes('made-up-bucket-2') && doc.includes('"desired": "mounted"') };
    };
    const t = await scene(require(path.join(REPO, MO)));
    ok(!!t.threw && t.threw.code === 'not-durable' && t.threw.sentence && !t.sweepThrew && t.kept && t.said && t.later === true,
      'W2 mounts.json: the refused landing of a person\'s act is answered not-durable with law F\'s one sentence, the old file stands, the writer said it, a save no person pressed under the same refusal throws nothing, and both land once the storage answers', t);
    let r1 = null, y1 = null;
    try { r1 = await scene(copyOf(MO, [["    W.durable(this._file, { timeoutMs: this._bound(), answer: (ok) => toAnswer(ok) });", "    toAnswer(true);"]], 'w2-no-landing')); } catch (e) { y1 = e.message; }
    ok(!!r1 && r1.threw === null, 'W2 RED CONTROL (the answer taken off the landing): the person\'s act answers as if saved while nothing is on disk', r1 || y1);
    let r2 = null, y2 = null;
    try { r2 = await scene(copyOf(MO, [["    if (now) this._nowWhy = why;", "    { const r = W.flushSync([this._file], { waitedBy: `mounts.json: ${why}` }); if ((r.left || []).some((x) => x && x.file === this._file)) throw this._notDurable(why); }\n    if (now) this._nowWhy = why;"]], 'w2-every-save-waits')); } catch (e) { y2 = e.message; }
    ok(!!r2 && !!r2.sweepThrew, 'W2 RED CONTROL (the old wait planted back for EVERY save): the sweep\'s save waits on the storage and throws into its road', r2 || y2);
  }

  console.log('W4 a FAILED landing, then an UNCHANGED state: the owed write is still written once the storage answers');
  {
    const scene = async (M) => {
      const w = mountsWorld(M, RW);
      w.m.add(s3(1)); await landed(w.file);
      STAND.failOn('mounts.json', true);
      let threw = null; try { w.m.add(s3(2)); const e = await new Promise((r) => w.m.whenSaved(null, r)); threw = e && e.code; } catch (e) { threw = e && e.code; } finally { STAND.failOn('mounts.json', false); }
      w.m._save();   // nothing changed since the failed landing: asks nothing
      const lands = await landed(w.file), doc = bytes(w.file) || '';
      return { threw, lands, written: doc.includes('made-up-bucket-2') };
    };
    const t = await scene(require(path.join(REPO, MO)));
    ok(t.threw === 'not-durable' && t.lands === true && t.written === true, 'W4 mounts.json: the person\'s act whose landing failed, followed by an unchanged state (its save asks nothing), is still WRITTEN once the storage answers (the writer keeps it owed)', t);
    let red = null, why = null;
    try { red = await scene(copyOf(MO, [["      const j = JSON.stringify(this._state, null, 2); this._asked = j; return j;\n", "      const j = JSON.stringify(this._state, null, 2); if (j === this._asked) return null; this._asked = j; return j;\n"]], 'w4-null-when-handed')); } catch (e) { why = e.message; }
    ok(!!red && red.written === false, 'W4 RED CONTROL (a producer that answers «nothing to write» for bytes it already handed): the failed change is never written', red || why);
  }

  console.log('W5 a person\'s DISCONNECT is done first; its record lands after; a failed landing answers detached + notOnDisk');
  {
    const GM = { id: 'mnt-gm1', name: 'made-up mail', type: 'gmail', origin: 'manual', mode: 'rw', customPath: null, expiresAt: null, desired: 'mounted', createdAt: 1, email: 'made-up@example.test' };
    const scene = async (M) => {
      const d = dirOf('disconnect'), file = path.join(d, 'mounts.json');
      fs.writeFileSync(file, JSON.stringify({ mounts: [GM], shares: [] }, null, 2));
      const m = new M.MountManager({ dataDir: d, broadcast: () => { }, storeWriter: RW });
      const stops = []; m.gmail.stop = (id) => { stops.push(id); };   // its row's own unmount: the sync worker stopped (in-process)
      STAND.failOn('mounts.json', true);
      let ok1 = null, threw = null;
      try { ok1 = await m.unmount(GM.id, { press: true }); } catch (e) { threw = (e && e.code) || String(e); } finally { STAND.failOn('mounts.json', false); }
      const disk0 = JSON.parse(bytes(file) || '{}'), nd = !!(m.unmountNotOnDisk && m.unmountNotOnDisk(GM.id));
      const lands = await landed(file), disk1 = JSON.parse(bytes(file) || '{}');
      const desiredOf = (j) => ((j.mounts || []).find((x) => x.id === GM.id) || {}).desired || null;
      return { ok: ok1, threw, detached: stops.includes(GM.id), memory: m._state.mounts.find((x) => x.id === GM.id).desired, notOnDisk: nd, diskAtAnswer: desiredOf(disk0), lands, diskLater: desiredOf(disk1) };
    };
    const t = await scene(require(path.join(REPO, MO)));
    const route = srcOf('src/server/mounts-plugins-wiring.js').includes("res.json({ success: ok, ...(mounts.unmountNotOnDisk?.(req.params.id) ? { notOnDisk: true } : {}) });");
    ok(t.ok === true && !t.threw && t.detached && t.memory === 'unmounted' && t.notOnDisk && t.diskAtAnswer === 'mounted' && t.lands === true && t.diskLater === 'unmounted' && route,
      'W5 a Disconnect whose landing fails: DETACHED first, answered with notOnDisk (the route says it — the page\'s sayNotOnDisk), the old record still on disk at the answer, the new one landed once the storage answers', { ...t, route });
    let red = null, why = null;
    try { red = await scene(copyOf(MO, [["      this._save();   // B-574d (r4827): the Disconnect's record rides the writer — the act is DONE first; a person's press lands it after its detach (unmount)", "      this._save({ now: true, why: 'a Disconnect' }); { const r = this._writer().flushSync([this._file]); if ((r.left || []).some((x) => x && x.file === this._file)) throw this._notDurable('a Disconnect'); }"], ["    road = road.then((ok) => { this._save({ now: true, why: 'a Disconnect' }); return this._landing().then((on) => { if (!on) (this._unmountNotOnDisk = this._unmountNotOnDisk || new Set()).add(id); return ok; }); });", "   "]], 'w5-landing-first')); } catch (e) { why = e.message; }   // stale-pins: kept — the release-shaped text, compiled back in as the red control
    ok(!!red && (red.threw === 'not-durable' || !red.detached), 'W5 RED CONTROL (the landing asked before the detach, as at dd2e53e79): the press throws «not on disk» while the mount was never detached', red || why);
  }
  // ── SX: THE REDS of test-mount-store-writes' §S (B-574d S-mounts, lane nl-mounts, 主开发 r12116 / r12117): the release's wait planted
  // back in a copy holds the loop's turn for the writer's whole bound while the store's write is HELD (a fact placed on the stand-in
  // thread, never the machine's load): the press's own call returns only at the bound, the person answered INSIDE it, a timer armed
  // before it not fired. Its product twin (same scene): the call returns at once, nothing answered in it. Each copy says it was read.
  console.log('SX the old wait planted back (a copy): the press\'s call holds the loop\'s turn for the writer\'s bound — the REDS of §S');
  {
    const quietLog = { log() { }, info() { }, warn() { }, error() { } };
    const heldW = () => SW.create({ log: quietLog, workerPath: STAND.path, durableMs: 60000, graceMs: 600 });   // its sync bound 200 ms
    const resOf = () => { const r = { n: 0, code: 200, body: null, headersSent: false, status(c) { r.code = c; return r; }, json(b) { r.n++; r.body = b; r.headersSent = true; return r; }, setHeader() { } }; return r; };
    const PLANT = {}; globalThis.__plantRead = (n) => { PLANT[n] = (PLANT[n] || 0) + 1; };
    const MARK = (n) => ` globalThis.__plantRead && globalThis.__plantRead(${JSON.stringify(n)});`;
    const sxMounts = async (M, tag) => {
      const W = heldW();
      try {
        const d = dirOf(tag), file = path.join(d, 'mounts.json');
        const m = new M.MountManager({ dataDir: d, broadcast: () => { }, storeWriter: W }); MADE.push(m);
        m.add(s3(0)); await W.durable(file, { timeoutMs: 15000 }); await tick(20);
        STAND.clearApplied('mounts.json'); STAND.holdUntil('mounts.json');
        let fired = false; setTimeout(() => { fired = true; }, 0);
        const bound = W.flushDeadline() - W.flushDeadline(0), t0 = W._now(), res = resOf();
        let inCall = null; try { const id = m.add(s3(1)); m.replySaved(res, () => ({ success: true, id })); } catch (e) { inCall = (e && e.code) || String(e); }
        const heldMs = W._now() - t0, firedAtReturn = fired, answeredInCall = inCall || (res.n ? res.code : null);
        for (let i = 0; i < 1600 && !STAND.applied('mounts.json').includes('hold'); i++) await tick(5);   // the scene FORMED (its hold applied on the thread) before it is released — the product's call returns at once (pattern trap 2)
        STAND.unhold('mounts.json'); await W.durable(file, { timeoutMs: 15000 }); await tick(20);
        return { bound, heldMs, firedAtReturn, answeredInCall, applied: STAND.applied('mounts.json') };
      } finally { STAND.unhold('mounts.json'); try { W.stop(); } catch { } }
    };
    const sxMachine = async (MX, tag) => {
      const W = heldW();
      try {
        const w = machineWorld(MX, W, (d) => [pull(1, d), pull(2, d)]);
        STAND.clearApplied('machine-mounts.json'); STAND.holdUntil('machine-mounts.json');
        let fired = false; setTimeout(() => { fired = true; }, 0);
        const bound = W.flushDeadline() - W.flushDeadline(0), t0 = W._now();
        const p = w.m.unmount('mm-made1', { now: true });   // a pull not live: nothing awaited before its save — the call runs to it in this turn
        const heldMs = W._now() - t0, firedAtReturn = fired;
        for (let i = 0; i < 1600 && !STAND.applied('machine-mounts.json').includes('hold'); i++) await tick(5);   // the scene FORMED before it is released (pattern trap 2)
        STAND.unhold('machine-mounts.json'); await p.catch(() => { }); await W.durable(w.file, { timeoutMs: 15000 });
        return { bound, heldMs, firedAtReturn, applied: STAND.applied('machine-mounts.json') };
      } finally { STAND.unhold('machine-mounts.json'); try { W.stop(); } catch { } }
    };
    const g1 = await sxMounts(require(path.join(REPO, MO)), 'sx-mounts');
    ok(g1.applied.includes('hold') && g1.answeredInCall === null, 'SX mounts.json, the product: a storage added while its write is held — the call returns with nothing answered in it (the answer waits on the landing)', g1);
    let r1 = null, y1 = null;
    try { r1 = await sxMounts(copyOf(MO, [["    if (now) this._nowWhy = why;", "    if (now) { this._nowWhy = why;" + MARK('mounts') + " const r = W.flushSync([this._file], { waitedBy: `mounts.json: ${why}` }); if ((r.left || []).some((x) => x && x.file === this._file)) throw this._notDurable(why); }"]], 'sx-mounts-old-wait'), 'sx-mounts-red'); } catch (e) { y1 = e.message; }
    ok(!!r1 && (PLANT.mounts || 0) > 0 && r1.applied.includes('hold') && r1.answeredInCall === 'not-durable' && r1.firedAtReturn === false && r1.heldMs >= r1.bound - 2,
      'SX RED CONTROL mounts.json (the release\'s flushSync planted back in _save): the add\'s call holds the loop\'s turn for the writer\'s bound — answered «not on disk» INSIDE the call, the timer armed before it not fired', r1 || y1);
    const g2 = await sxMachine(require(path.join(REPO, MM)), 'sx-machine');
    ok(g2.applied.includes('hold'), 'SX machine-mounts.json, the product\'s scene FORMS (a mount removed while its write is held — its loop turns are §S4\'s): the control below runs this scene on a copy', g2);
    let r2 = null, y2 = null;
    try { r2 = await sxMachine(copyOf(MM, [["      if (boot) W.flushSync([this._file], { waitedBy: `machine-mounts.json: ${why}` });", "      if (boot || now) {" + MARK('machine') + " W.flushSync([this._file], { waitedBy: `machine-mounts.json: ${why}` }); }"]], 'sx-machine-old-wait'), 'sx-machine-red'); } catch (e) { y2 = e.message; }
    ok(!!r2 && (PLANT.machine || 0) > 0 && r2.applied.includes('hold') && r2.firedAtReturn === false && r2.heldMs >= r2.bound - 2,
      'SX RED CONTROL machine-mounts.json (the release\'s flushSync planted back for a person\'s act): the removal\'s call holds the loop\'s turn for the writer\'s bound', r2 || y2);
  }
} finally { /* the real writer stops at the end */ }

for (const x of MADE) { try { clearInterval(x._sweep); clearInterval(x._watch); } catch { /* none */ } }
try { RW.stop(); } catch { /* stopped */ }
report();
