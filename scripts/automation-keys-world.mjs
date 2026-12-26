// scripts/automation-keys-world.mjs — THE ENGINE OF THE AUTOMATION KEYS over a real vault and a real For-you store, for the suites of it
// (test-automation-keys, its parts test-automation-opened-rows and test-automation-key-resume, and test-automation-key-writes; lane bl-design). `keysWorld({ dir, now })`: every world in a folder of
// its own under `dir`, its clock begins at `now`. A helper, no suite: it asserts nothing and is in no tier.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ENG = require('../src/server/automation-engine.js'), VE = require('../src/server/vault-engine.js'), { UserTodoManager } = require('../src/user-todos.js');
export function keysWorld({ dir: TMP, now: NOW }) {
const CHEAP = { N: 1024, r: 8, p: 1 };
const PW = 'correct horse battery staple';
const mkWorld = async (tag, { timers, verbs = null, E = ENG } = {}) => {
  const dir = path.join(TMP, tag); fs.mkdirSync(dir, { recursive: true });
  const vault = VE.create({ dataDir: dir, kdf: CHEAP, log: { log() {}, warn() {}, error() {} }, idleTimer: false, register: false });
  await vault.setup(PW, {});
  let clock = NOW;
  const userTodos = new UserTodoManager({ dataDir: dir, expirySweepMs: 3600e3, now: () => clock });   // ONE clock: the card's 60 s is the store's too
  const renamed = [];
  const engine = E.create({ dataDir: dir, vault, userTodos, now: () => clock, timers, verbs: verbs || { 'conversations.rename': (args, ctx) => { renamed.push({ args, key: ctx.keyId, reach: ctx.reach({ conversationId: 'conv-1' }).ok }); return { ok: true, name: args.name }; } } });
  return { dir, vault, userTodos, engine, renamed, tick: (ms) => { clock += ms; }, now: () => clock };
};
const caller = (o = {}) => ({ conversationId: 'conv-1', sessionKey: 'claude:conv-1', name: 'Worker one', live: true, groups: [], ...o });
return { PW, CHEAP, mkWorld, caller };
}
