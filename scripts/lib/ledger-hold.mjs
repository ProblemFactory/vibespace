// ledger-hold.mjs — a REAL spend guard whose ledger's LANDING a leg places (B-574d, 主开发 r15568 (1)): the producers' legs of
// test-spend-held-lift, test-conversation-ops and test-spend-paths ask it exactly as the hub's producers do. No clock, no load, no
// second process: `useUp()` lets every booked turn go while the next write is kept back, `land()` lets that write land (the writer's own
// synchronous flush), `refuse()` makes the disk refuse it. The guard made last is the one the process's waits listen to — a hub has one; a
// suite makes one a scene, so a new one ENDS the one before (`end()`): a guard left with a refused write tries it again a second later, and
// that failure ended the wait of the next scene (its first run on a loaded machine).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const quiet = { log() { }, warn() { }, error() { }, info() { } };
let before = null;   // the hold made last
/** a scene's world is over and its folder (`dataDir`) goes: what its own guard still owes the ledger there lands first, the write on its way
 *  too, and is owed no more. Every guard of the process that was handed no writer of its own shares ONE; its ledger write fails once the
 *  folder is gone, is tried again, and each failure ends EVERY wait for a landing (src/server/spend-guard.js whenLedgerLands), the next scene's too */
export function endLedgerOf(dataDir) {
  const shared = require(path.join(REPO, 'src/store-writer.js')).storeWriter(), files = ['spend-budget.json', 'spend-budget.born.json'].map((n) => path.join(dataDir, n));
  for (const f of files) shared.flushSync([f], { waitedBy: 'a scene that ends' });   // one after the other: the ledger's landing asks for its marker's
  for (const f of files) shared.forget(f);
}
export function ledgerHold(dir, { Guard = require(path.join(REPO, 'src/server/spend-guard.js')), cap = 1000, deps = {} } = {}) {
  if (before) before.end();
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'spend-budget.json'), marker = path.join(dir, 'spend-budget.born.json');
  let code = null, kept = null;
  const disk = Object.create(fs);
  disk.openSync = (p, f, m) => { if (code && String(f) !== 'r' && path.dirname(String(p)) === dir) throw Object.assign(new Error('placed'), { code }); return fs.openSync(p, f, m); };
  const real = require(path.join(REPO, 'src/store-writer.js')).create({ log: quiet, fs: disk, workerPath: 'no-thread-here' });
  const writer = { dirty: (f, o) => { if (kept && f === file) kept.set(f, o); else real.dirty(f, o); }, flushSync: (files, o) => (kept ? undefined : real.flushSync(files, o)) };
  const logs = [];
  const guard = Guard.create({ dataDir: dir, writer, serverSetting: (k) => (/^spend\.unattendedPer/.test(k) ? cap : undefined), log: (...a) => logs.push(a.join(' ')), schedule: () => null, unschedule: () => { }, lockSchedule: () => null, lockUnschedule: () => { }, ...deps });
  // a start books no turn (主开发 r16329): the scene begins once a first turn was asked for and its write has landed
  Guard.noteGateWait('ledger-unwritten'); guard.flush();
  const free = () => guard.snapshot().ledgerSlots.free;
  const H = {
    guard, logs, free, dir,
    /** every booked turn let go (another account's), the write that would book more kept back → how many went */
    useUp() { kept = kept || new Map(); let n = 0; while (free() > 0 && n < 99) { guard.authorize({ reason: 'job-notification', session: null, identity: { key: 'made-up-other', name: 'Other' } }); n++; } return n; },
    /** the write kept back lands now; the lift's listeners run after this call returns (a microtask) */
    land() { code = null; const k = kept; kept = null; for (const [f, o] of k || []) real.dirty(f, o); real.flushSync([file, marker], { waitedBy: 'a leg' }); },
    /** from now on a write is kept back again, with nothing used up: there is room, and the next landing is as far off as a slow storage makes it */
    keep() { kept = kept || new Map(); },
    /** the write kept back is refused by the disk with this code (the writer tries again at its own pace, or at land()) */
    refuse(c = 'ENOSPC') { code = c; const k = kept; kept = null; for (const [f, o] of k || []) real.dirty(f, o); real.flushSync([file], { waitedBy: 'a leg' }); },
    /** the scene is over: nothing of this guard is written, tried again or said from now on */
    end() { kept = new Map(); code = null; try { guard.stop(); } catch { } try { real.stop(); } catch { } if (before === H) before = null; },
    onDisk: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } },
  };
  before = H;
  return H;
}
