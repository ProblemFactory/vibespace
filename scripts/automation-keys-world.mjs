// scripts/automation-keys-world.mjs — THE ENGINE OF THE AUTOMATION KEYS over a real vault and a real For-you store, for the suites of it
// (test-automation-keys, its parts test-automation-opened-rows and test-automation-key-resume, and test-automation-key-writes, test-automation-key-places, test-team-key and test-team-worker-mode; lane bl-design). `keysWorld({ dir, now })`: every world in a folder of
// its own under `dir`, its clock begins at `now`. A helper, no suite: it asserts nothing and is in no tier.
// The engine's two files are written by the store writer's thread (row B-574d): `onDisk(file)` hands a file's path back with what is owed of it written, for a scene that reads or places its bytes;
// `disk(name)` is a writer of the suite's own, its thread held and refused at the list of the keys by the suite (scripts/fixtures/store-stand-writer.cjs), never by a clock.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ENG = require('../src/server/automation-engine.js'), VE = require('../src/server/vault-engine.js'), { UserTodoManager } = require('../src/user-todos.js');
const SW = require('../src/store-writer.js'), STAND = require('./fixtures/store-stand-writer.cjs'), A = require('../src/automation-keys.js');
/** `file`, with all that an engine of this process owes it on the disk → its path */
export const onDisk = (file, W = SW.storeWriter()) => { const { left } = W.pending(file) ? W.flushSync([file], { waitedBy: 'a suite that reads the file' }) : { left: [] }; if (left.length) throw new Error(`the harness: what is owed to ${path.basename(file)} did not land (${left[0].why})`); return file; };
/** the writer `W`, each hand-over of `file` heard first (what the engine asks of it: at once, or within how long) */
export const handed = (file, hear, W = SW.storeWriter()) => Object.create(W, { dirty: { value: (f, o) => { if (f === file) hear(o); return W.dirty(f, o); } } });
/** a wait on the fact a leg judges; its end is a named line of the harness, no verdict */
export const until = async (fact, what, ms = 8000) => { for (const t0 = Date.now(); !fact();) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what}: it never came`); await new Promise((r) => setTimeout(r, 5)); } };
export function keysWorld({ dir: TMP, now: NOW }) {
const CHEAP = { N: 1024, r: 8, p: 1 };
const PW = 'correct horse battery staple';
const mkWorld = async (tag, { timers, verbs = null, E = ENG, ...more } = {}) => {
  const dir = path.join(TMP, tag); fs.mkdirSync(dir, { recursive: true });
  const vault = VE.create({ dataDir: dir, kdf: CHEAP, log: { log() {}, warn() {}, error() {} }, idleTimer: false, register: false });
  await vault.setup(PW, {});
  let clock = NOW;
  const userTodos = new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3, now: () => clock });   // ONE clock: the card's 60 s is the store's too
  const renamed = [];
  const engine = E.create({ dataDir: dir, vault, userTodos, now: () => clock, timers, ...more, verbs: verbs || { 'conversations.rename': (args, ctx) => { renamed.push({ args, key: ctx.keyId, reach: ctx.reach({ conversationId: 'conv-1' }).ok }); return { ok: true, name: args.name }; } } });
  return { dir, vault, userTodos, engine, renamed, tick: (ms) => { clock += ms; }, now: () => clock };
};
/** a disk the suite holds: `W`, the writer to hand an engine; the list's next write kept in the thread's hands till `lift`, or refused while `fails(true)`; `end()` when the scene is over */
const disk = (tag, { bound = 6000 } = {}) => {
  const S = STAND.make(path.join(TMP, 'stand-' + tag)), F = A.STORE_FILE, W = SW.create({ log: { log() {}, warn() {}, error() {} }, workerPath: S.path, durableMs: bound }), tried = (what) => S.applied(F).filter((x) => x === what).length;
  return { S, W, tried, hang: () => { S.clearApplied(F); S.holdUntil(F); }, hangs: () => until(() => tried('hold') > 0, 'the list to reach the thread'), lift: () => S.unhold(F),
    fails: (on) => { S.clearApplied(F); S.failOn(F, on); }, failed: (n = 1) => until(() => tried('fail') >= n, 'the write of the list to fail'), end: () => { S.unhold(F); S.failOn(F, false); W.stop(); } };
};
const caller = (o = {}) => ({ conversationId: 'conv-1', sessionKey: 'claude:conv-1', name: 'Worker one', live: true, groups: [], ...o });
return { PW, CHEAP, mkWorld, disk, caller };
}
