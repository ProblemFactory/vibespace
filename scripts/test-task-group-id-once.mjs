#!/usr/bin/env node
// test-task-group-id-once — A DELETED TASK GROUP'S RIGHTS END WITH IT (row B-96a4, lane bl-fleet; 主开发 r15843).
// A group's id was the date and its title; a group deleted and made again under one title on one day got the SAME id, and with it every right
// the old one held: each row of the grants store that names it, the codes' own list, and the conversations that were STARTED in the old one.
// FAST, in-process: the REAL group store and the REAL grants store over scratch folders, the REAL readers of who may use what.
//   ① one title, one day: deleted, made again. A conversation put into the new group is admitted by no row the old one was given, at any
//     door that takes a Task Group (the table is the model's own list of doors; a door left out of it is named here, with why)
//   ② a row that leaves the old group out does not leave the new one out
//   ③ a conversation started in the old group is no member of the new one
//   ④ the codes' own list (data/vault-grants.json) gives the new group no code
// Run: node scripts/test-task-group-id-once.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratchDir('groupidonce');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const TG = require(path.join(REPO, 'src/task-groups.js')), GS = require(path.join(REPO, 'src/server/grants-store.js')), GM = require(path.join(REPO, 'src/grant-model.js')), TOTP = require(path.join(REPO, 'src/totp.js'));

/** every door of the model that takes a Task Group: a resource of its shape, and what its entry carries beside the group */
const DOORS = [
  ['browser-profile', 'pr-1', {}, 'open the browser profile'],
  ['automation-key-use', 'gr-use', {}, 'use the automation key'],
  ['automation-key-reach', 'gr-reach', {}, 'be acted on by the automation key'],
  ['channel-reach', 'account:mail-1', { level: 'visible', authority: 'send' }, 'read and send in the channel'],
  ['channel-watch', 'account:mail-1', {}, 'be woken by the channel, billed'],
  ['channel-api', 'mail-1', { tier: 'read' }, 'use the vendor\'s API'],
  ['exit', 'host-1:run', {}, 'run commands on the machine'],
  ['window', 'win-1', { origin: 'user' }, 'drive the shared window'],
  ['browser-login', 'https://example.com#*', {}, 'have the saved login filled'],
  ['vault-use', 'secrets:secret:abc1234567#secret', { hosts: ['api.example.com'] }, 'use the secret with no card'],
  ['connection', 'cn-0123456789ab', {}, 'be served by the connection'],
];
const NO_GROUP = { 'group-visibility': 'keyed by the group itself: the delete drops its row', 'vault-job': 'its reader matches conversations alone', 'sign-in-place': 'its reader matches conversations alone' };
const TITLE = 'Release watch', OLD = 'claude:conv-old', NEW = 'claude:conv-new', BORN = 'claude:conv-born', CODE = 'totp:mail';

let n = 0;
/** a group store and its grants store over one folder */
function world({ T = TG } = {}) {
  const dir = path.join(ROOT, `d${++n}`); fs.mkdirSync(dir, { recursive: true });
  const grants = GS.create({ dataDir: dir }), tg = new T.TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'home'), grants });
  tg._syncTaskMd = () => { };   // the mirror into a folder is not what is judged
  return { dir, grants, tg };
}
/** what one conversation is to the grant doors, by the store's ONE reader */
const factsOf = (tg, args) => { const g = tg.grantGroupsOf(tg.groupsForSession(args)); return { sessionKeys: [args.sessionKey], conversationKeys: [args.sessionKey.slice(7)], groupIds: g.ids, inheritedGroupIds: g.inherited }; };
/** THE SCENE: a group given a right at each door, deleted, and made again under the same title on the same day */
function again(opts = {}) {
  for (let tries = 0; tries < 3; tries++) {
    const w = world(opts), a = w.tg.create({ title: TITLE, sessions: [OLD] }).id, me = { kind: 'group', id: a };
    for (const [door, resource, more] of DOORS) { const r = w.grants.set(door, resource, { to: [{ ...me, ...more }] }); if (!r.ok) throw new Error(`NOT FORMED: ${door} takes a Task Group: ${r.code} ${r.error || ''}`); }
    const x = w.grants.set('browser-profile', 'pr-all', { to: [{ kind: 'everyone' }], except: [me] }); if (!x.ok) throw new Error(`NOT FORMED: a row leaves the group out: ${x.code}`);
    const codes = [{ id: 'tg-0123456789ab', entry: CODE, subject: `group:${a}`, at: 1, by: 'user', run: null }];
    const before = DOORS.filter(([door, resource]) => GM.admits(w.grants.rowsFor(door, resource), factsOf(w.tg, { sessionKey: OLD })).ok).length;
    const out0 = GM.admits(w.grants.rowsFor('browser-profile', 'pr-all'), factsOf(w.tg, { sessionKey: OLD })).code;
    if (before !== DOORS.length || out0 !== 'excepted') throw new Error(`NOT FORMED: the old group's member is admitted at each door, and left out where the group is (${before} of ${DOORS.length}, ${out0})`);
    w.tg.remove(a); if (w.tg.list().some((t) => t.id === a)) throw new Error('NOT FORMED: the group is deleted');
    const b = w.tg.create({ title: TITLE, sessions: [NEW] }).id;
    if (a.slice(0, 8) !== b.slice(0, 8)) continue;   // midnight between the two: once more
    const facts = factsOf(w.tg, { sessionKey: NEW });
    if (!facts.groupIds.includes(b)) throw new Error('NOT FORMED: the new conversation is a member of the new group');
    return { ...w, a, b, facts,
      admitted: DOORS.filter(([door, resource]) => GM.admits(w.grants.rowsFor(door, resource), facts).ok).map(([, , , what]) => what),
      leftOut: GM.admits(w.grants.rowsFor('browser-profile', 'pr-all'), facts).code || null,
      born: w.tg.groupsForSession({ sessionKey: BORN, initialGroupIds: [a] }).map((t) => t.id),
      code: TOTP.useVerdict({ grants: codes.map(TOTP.grantOf), entry: CODE, vaultState: 'unlocked', caller: { conversationId: 'conv-new', groups: facts.groupIds, run: 'r' } }).ok };
  }
  throw new Error('NOT FORMED: three midnights in a row');
}

console.log('① ② ③ ④ one title, one day: deleted, and made again');
{
  const known = [...DOORS.map(([d]) => d), ...Object.keys(NO_GROUP)].sort();
  ok(JSON.stringify(known) === JSON.stringify([...GM.DOORS].sort()), 'the table names every door of the model: the ones that take a Task Group, and the others with why', known);
  const x = again(), said = { same: x.a === x.b, admitted: x.admitted, leftOut: x.leftOut, born: x.born.length, code: x.code };
  ok(x.admitted.length === 0, `① no row the deleted group was given admits a member of the new one (${DOORS.length} doors asked)`, said);
  ok(x.leftOut === null, '② a row that left the deleted group out does not leave the new one out', said);
  ok(x.born.length === 0, '③ a conversation started in the deleted group is no member of the new one', said);
  ok(x.code === false, '④ the codes\' own list gives a member of the new group no code', said);
}
report();
