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
//   ⑤ the id: random at every make, whatever the title ends in, and short enough for every reader of its form (the table, read at the source)
//   ⑥ THE DELETE TAKES THE RIGHTS (主开发 r15860): after it no row names the group, at any door, and no code; another group's entries stand
//     byte for byte. The rows that are not simply shortened: a watch row with nobody left is kept with its mark for the channel engine, an
//     automation key's grant goes whole with its reach, a vault secret's «except» stays (it is under the vault's mark) and is written down
//   ⑦ CUT SHORT AT EVERY STEP: the folder as it stands before and after each write, opened again: the rows and codes that name the group only
//     shrink, and as long as the group stands it stays left out where it was left out. A removal the disk refuses, landing later, ends it
//     too; a group that is back under its id by then keeps what leaves it out
//   ⑧ REFUSED BY NAME: a store that cannot be read or written keeps the group (nothing moved, or the codes alone are left, or its archived
//     log, and a second delete ends it); a hub with no store deletes; the routes' answers (503 with its code; what the confirm asks, the
//     groups above and below among it); the codes' record names who
//   ⑨ EVERY OPEN LIST FOLLOWS: one message of the grants mirror a changed row, one signal a round for each window that waits for its own, and
//     a running conversation whose browser was closed is told
//   ⑩ THE CHANNEL ENGINE FOLLOWS: its index loses the group's watchers, their own filter, the open digest window and what was held for the
//     group's sessions, and nobody else's
//   ⑪ what the confirm and a refused delete say, the one question, and the counts
//   ⑫ WHAT COMES WHILE A DELETE IS ON ITS WAY: a second press, a grant, a conversation put into the group or moved to a new id, before its
//     first step and before its landing; a save the writer did not take
// RED: the id as it was made before (a tail only while the id still stands) — ③ turns red, and ⑤ gives one title two times one id; with
//   the rows left standing too, ① as on the release; ⑥ the rows left standing; ⑦ the «except» taken with the rest at the start, asked of
//   one write alone, and taken from a group that is back; ⑧ the reading before the delete taken out, a codes' list nobody handed over read as
//   an empty one, an answer with no word of a delete; ⑨ a store that does not say why; ⑩ no follower, and one that finishes every act that
//   is owed; ⑫ a delete that neither joins nor looks again, one that goes by what the group held at the press, the id as it was, and a save
//   taken as handed over
// Run: node scripts/test-task-group-id-once.mjs
import './scratch.mjs';
import * as acorn from 'acorn';   // ⑧: the page's own sayNotOnDisk, taken whole from src/lib/utils.js
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { auditOf } from './lib/trail-lines.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const M = mutantCopies('group-id-once', REPO), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const ROOT = scratchDir('groupidonce');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const TG = require(path.join(REPO, 'src/task-groups.js')), GS = require(path.join(REPO, 'src/server/grants-store.js')), GM = require(path.join(REPO, 'src/grant-model.js')), TOTP = require(path.join(REPO, 'src/totp.js'));
const VT = require(path.join(REPO, 'src/server/vault-totp.js')), WIRE = require(path.join(REPO, 'src/server/task-groups-wiring.js')), MU = require(path.join(REPO, 'src/may-use-model.js'));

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
const NO_CODES = { groupHolds: () => ({ ok: true, names: [] }) };   // a codes' list that is open and holds nothing for the group
/** a group store and its grants store over one folder */
function world({ T = TG } = {}) {
  const dir = path.join(ROOT, `d${++n}`); fs.mkdirSync(dir, { recursive: true });
  const grants = GS.create({ dataDir: dir }), tg = new T.TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'home'), grants });
  tg._syncTaskMd = () => { }; tg.setCodes(NO_CODES);   // the mirror into a folder is not what is judged
  return { dir, grants, tg };
}
/** what one conversation is to the grant doors, by the store's ONE reader */
const factsOf = (tg, args) => { const g = tg.grantGroupsOf(tg.groupsForSession(args)); return { sessionKeys: [args.sessionKey], conversationKeys: [args.sessionKey.slice(7)], groupIds: g.ids, inheritedGroupIds: g.inherited }; };
/** a delete, till it is done (what the group was given leaves the disk before the group does) → null, or what refused it */
const removed = (tg, id, more = {}) => new Promise((done) => { try { tg.remove(id, { ...more, answer: (e) => done(e || null) }); } catch (e) { done(e); } });
/** THE SCENE: a group given a right at each door, deleted, and made again under the same title on the same day */
async function again(opts = {}) {
  for (let tries = 0; tries < 3; tries++) {
    const w = world(opts), a = w.tg.create({ title: TITLE, sessions: [OLD] }).id, me = { kind: 'group', id: a };
    for (const [door, resource, more] of DOORS) { const r = w.grants.set(door, resource, { to: [{ ...me, ...more }] }); if (!r.ok) throw new Error(`NOT FORMED: ${door} takes a Task Group: ${r.code} ${r.error || ''}`); }
    const x = w.grants.set('browser-profile', 'pr-all', { to: [{ kind: 'everyone' }], except: [me] }); if (!x.ok) throw new Error(`NOT FORMED: a row leaves the group out: ${x.code}`);
    const codes = [{ id: 'tg-0123456789ab', entry: CODE, subject: `group:${a}`, at: 1, by: 'user', run: null }];
    const before = DOORS.filter(([door, resource]) => GM.admits(w.grants.rowsFor(door, resource), factsOf(w.tg, { sessionKey: OLD })).ok).length;
    const out0 = GM.admits(w.grants.rowsFor('browser-profile', 'pr-all'), factsOf(w.tg, { sessionKey: OLD })).code;
    if (before !== DOORS.length || out0 !== 'excepted') throw new Error(`NOT FORMED: the old group's member is admitted at each door, and left out where the group is (${before} of ${DOORS.length}, ${out0})`);
    await removed(w.tg, a); if (w.tg.list().some((t) => t.id === a)) throw new Error('NOT FORMED: the group is deleted');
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
  const x = await again(), said = { same: x.a === x.b, admitted: x.admitted, leftOut: x.leftOut, born: x.born.length, code: x.code };
  ok(x.admitted.length === 0, `① no row the deleted group was given admits a member of the new one (${DOORS.length} doors asked)`, said);
  ok(x.leftOut === null, '② a row that left the deleted group out does not leave the new one out', said);
  ok(x.born.length === 0, '③ a conversation started in the deleted group is no member of the new one', said);
  ok(x.code === false, '④ the codes\' own list gives a member of the new group no code', said);
}

console.log('⑤ the id: random at every make, and no reader finds it too long');
/** the id as it was made before row B-96a4: the day and the title, a tail only while the id still stands */
const MADE = ["    do id = ['T', ymd, ...(slug ? [slug] : []), crypto.randomBytes(4).toString('hex')].join('-'); while (this._state.tasks[id]);\n",
  "    id = `T-${ymd}-${slug || crypto.randomBytes(3).toString('hex')}`; while (this._state.tasks[id]) id = `T-${ymd}-${slug}-${crypto.randomBytes(2).toString('hex')}`;\n"];
const WAS = M.load('src/task-groups.js', anchored(read('src/task-groups.js'), MADE[0], MADE[1], 'the id as it was'), 'id-as-it-was');
/** `n` makes of one title on one day, the store empty at each (what a delete leaves) → the ids */
const makes = (T, title, times) => { const { tg } = world({ T }), out = []; for (let i = 0; i < times; i++) out.push(tg._genId(title)); return out; };
{
  const ids = makes(TG, TITLE, 40), hex = makes(TG, 'Build 3f9a1c07', 1)[0], cjk = makes(TG, '发布', 1)[0], long = makes(TG, 'a very long title of a group that never ends', 1)[0];
  ok(new Set(ids).size === ids.length && ids.every((i) => /^T-\d{6}-release-watch-[0-9a-f]{8}$/.test(i)), 'forty makes of one title on one day are forty ids, each the day, the title and eight random hex digits', ids.slice(0, 3));
  ok(/^T-\d{6}-build-3f9a1c07-[0-9a-f]{8}$/.test(hex) && /^T-\d{6}-[0-9a-f]{8}$/.test(cjk), 'a title that itself ends in eight hex digits still gets its own eight; a title with no letter of its own is the eight alone', { hex, cjk });
  const old = makes(WAS, TITLE, 2), y = await again({ T: WAS });
  ok(old[0] === old[1] && y.a === y.b && y.born.length === 1, 'RED (the id as it was made before): one title gives one id twice, and a conversation started in the deleted group is a member of the new one', { old, same: y.a === y.b, born: y.born });
  // the two halves of the cure, each alone, then neither: what ① found on the release
  const TAKES = 'this._takeRights(id, mine, by); return { ok: true };', STAND = M.load('src/task-groups.js', anchored(read('src/task-groups.js'), TAKES, 'return { ok: true };', 'the rows stay'), 'rows-stay'), one = await again({ T: STAND });
  const BOTH = M.load('src/task-groups.js', anchored(anchored(read('src/task-groups.js'), TAKES, 'return { ok: true };', 'the rows stay'), MADE[0], MADE[1], 'the id as it was'), 'as-it-was'), none = await again({ T: BOTH });
  ok(y.admitted.length === 0 && one.a !== one.b && one.admitted.length === 0, 'either half of the cure alone keeps the new group\'s member out at every door: the delete with an id that comes again, or the new id with rows that stay', { id: y.admitted, rows: one.admitted });
  ok(none.a === none.b && none.admitted.length === DOORS.length, `RED (neither half, as on the release): the new group\'s member is admitted at all ${DOORS.length} doors`, none.admitted);
  // every reader of the id's form, by the line it stands on: [file, the check as written, what it reads]
  const READERS = [
    ['src/task-groups.js', "/^[\\w-]{1,80}$/", (i) => i, 'the archive folder\'s name'], ['src/task-groups.js', "/^T-[\\w-]{1,60}$/", (i) => i, 'a group brought back from a file or a backup'],
    ['src/new-session-spec.js', "/^T-[\\w-]{1,60}$/", (i) => i, 'a new conversation\'s groups'], ['src/lib/fork-groups.js', "/^T-[\\w-]{1,60}$/", (i) => i, 'a fork\'s groups'],
    ['src/conversation-spec.js', "/^T-[A-Za-z0-9][A-Za-z0-9-]{0,95}$/", (i) => i, 'an open\'s --task'], ['src/conversation-spec.js', "/^(?:session:[A-Za-z0-9][A-Za-z0-9._-]{0,127}|group:T-[A-Za-z0-9][A-Za-z0-9-]{0,95}|external)$/", (i) => `group:${i}`, 'who opened it'],
    ['src/task-context.js', "/^T-[\\w.-]{1,100}$/", (i) => i, 'a Context row naming another group'], ['src/browser-profiles.js', "/^[A-Za-z0-9._:-]{1,120}$/", (i) => i, 'a browser profile\'s group'],
    ['src/grant-model.js', "/^[A-Za-z0-9._:-]{1,120}$/", (i) => i, 'a grant\'s group'], ['src/automation-keys.js', "/^[\\w.:-]{1,120}$/", (i) => i, 'a key\'s reach'],
    ['src/automation-keys.js', "/^(?:session:[\\w.:-]{1,200}|group:[\\w.:-]{1,120}|post:[\\w.:-]{1,120}|everyone:\\*|external)$/", (i) => `group:${i}`, 'a key\'s receiver'], ['src/totp.js', "/^(?:session:[\\w.:-]{1,200}|group:[\\w.:-]{1,120})$/", (i) => `group:${i}`, 'a two-step code\'s receiver'],
    ['src/window-reach.js', "/^[A-Za-z0-9._:-]{1,120}$/", (i) => i, 'a shared window\'s group'], ['src/ctx-sync.js', "/^[A-Za-z0-9/._+@,=-]+$/", (i) => `/h/.vibespace/ctx/${i}`, 'a paired machine\'s folder of the group\'s notes'],
  ];
  const bad = READERS.filter(([f, re, form]) => !read(f).includes(re) || !new RegExp(re.slice(1, -1)).test(form(long))).map(([f, , , what]) => `${f}: ${what}`);
  ok(long.length === 42 && bad.length === 0, `the longest id (42 characters) is read by each of the ${READERS.length} checks of its form, as they stand in the source`, { long, bad });
  const four = Array.from({ length: 4 }, () => long).join(' ').length, cut = /groups: \(\(mine\) => \[\.\.\.mine\.slice\(0, (\d+)\), \.\.\.\(mine\.length > \1 \? \[`\+\$\{mine\.length - \1\}`\] : \[\]\)\]\.join\(' '\)\)\(groupIdsOfAsk\(q\)\)/.exec(read('src/server/automation-engine.js'));
  ok(!!cut && cut[1] === '4' && four + ' +9999'.length <= 200, 'a key\'s question carries whole ids: as many as its field of 200 characters holds, and how many more there are', { cut: cut && cut[1], four });
}

// ── a hub's worth of rows: group A (deleted below) and group B side by side at every door ──
const HEX = (c) => c.repeat(64), B_SESSION = 'claude:conv-b', tick = () => new Promise((r) => setImmediate(r));
/** a store's file with rows for A and B, and the rows that are not simply shortened. `vault` is LOCKED: neither store needs a key.
 *  `handed: false` = the codes' list stands, and nobody gave it to the group store */
async function hub({ T = TG, G = GS, dir = null, handed = true } = {}) {
  const fresh = !dir; if (fresh) { dir = path.join(ROOT, `d${++n}`); fs.mkdirSync(dir, { recursive: true }); }
  const heard = [], audit = [], told = [], page = { readyState: 1, send: (m) => heard.push(JSON.parse(m)) };
  const vault = { state: () => 'locked', secretNames: () => [{ name: CODE }, { name: 'totp:bank' }], audit: (op, line) => audit.push({ op, ...line }), contentsChanged: (why) => told.push(why || 'codes') };
  const grants = G.create({ dataDir: dir, wss: { clients: new Set([page]) } });
  if (fresh) fs.writeFileSync(path.join(dir, 'vault-grants.json'), '{"v":1,"grants":[]}');
  const codes = VT.create({ dataDir: dir, vault }), tg = new T.TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'home'), grants });
  tg._syncTaskMd = () => { }; if (handed) tg.setCodes(codes);
  const w = { dir, grants, codes, tg, vault, heard, audit, told };
  if (!fresh) return w;
  const a = tg.create({ title: TITLE, sessions: [OLD] }).id, b = tg.create({ title: 'Second crew', sessions: [B_SESSION] }).id, A = { kind: 'group', id: a }, B = { kind: 'group', id: b };
  const mac = (door, c) => (door === 'vault-use' ? { mac: HEX(c) } : {});
  const rows = [
    ...DOORS.map(([door, resource, more]) => ({ door, resource, to: [{ ...A, ...more, ...mac(door, 'a') }, { ...B, ...more, ...mac(door, 'b') }] })),
    { door: 'group-visibility', resource: a, to: [{ ...A, level: 'visible' }] }, { door: 'group-visibility', resource: b, to: [{ ...B, level: 'visible' }], except: [A] },
    { door: 'channel-watch', resource: 'account:mail-2', to: [A] }, { door: 'exit', resource: 'host-2:use', to: [A] },
    { door: 'automation-key-use', resource: 'gr-only', to: [A], except: [{ kind: 'conversation', key: 'conv-x' }] }, { door: 'automation-key-reach', resource: 'gr-only', to: [B] },
    { door: 'browser-profile', resource: 'pr-all', to: [{ kind: 'everyone' }], except: [A, B] }, { door: 'exit', resource: 'host-3:run', to: [{ kind: 'everyone' }], except: [A] },
    { door: 'vault-use', resource: 'secrets:secret:def1234567#secret', to: [{ ...B, hosts: ['api.example.com'], mac: HEX('c') }], except: [A] },
  ];
  const put = grants.setMany(rows); if (!put.ok) throw new Error(`NOT FORMED: the rows of two groups: ${put.door} ${put.resource} ${put.code} ${put.error}`);
  const code = (i, entry, id) => ({ id: `tg-0123456789a${i}`, entry, subject: `group:${id}`, at: 1, by: 'user', run: null });
  fs.writeFileSync(path.join(dir, 'vault-grants.json'), JSON.stringify({ v: 1, grants: [code(1, CODE, a), code(2, CODE, b), code(3, 'totp:bank', a)] }));
  if (codes.groupHolds(a).names.join() !== 'mail,bank') throw new Error(`NOT FORMED: the codes of group A: ${JSON.stringify(codes.groupHolds(a))}`);
  if (await tg.persisted() !== true) throw new Error('NOT FORMED: the two groups are on disk');
  heard.length = audit.length = told.length = 0;
  return { ...w, a, b };
}
/** every row that names the group: 'door resource to|except' */
const namesIt = (grants, id) => GM.DOORS.flatMap((d) => grants.rowsOfDoor(d).flatMap((r) => ['to', 'except'].filter((s) => (r[s] || []).some((e) => e.kind === 'group' && e.id === id)).map((s) => `${d} ${r.resource} ${s}`)));
const rowOf = (grants, door, resource) => grants.rowsFor(door, resource)[0] || null;
const ofB = (grants, b) => JSON.stringify(GM.DOORS.map((d) => grants.rowsOfDoor(d).map((r) => [r.resource, (r.to || []).filter((e) => e.id === b), (r.except || []).filter((e) => e.id === b)]).filter(([res, x, y]) => res !== 'gr-only' && (x.length || y.length))));
const codeRows = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'vault-grants.json'), 'utf8')).grants.map((g) => g.subject);
/** the delete, awaited to its last step (the rows that leave the group out go once the removal is on disk) */
const settled = async (w) => { const landed = await w.tg.persisted(); for (let i = 0; i < 4; i++) await tick(); return landed; };
const gone = async (w, id = w.a) => { await removed(w.tg, id); return settled(w); };
const KEPT_X = 'vault-use secrets:secret:def1234567#secret except';

console.log('⑥ the delete takes what the group was allowed, and nobody else\'s');
{
  const w = await hub(), before = ofB(w.grants, w.b), at0 = Math.max(...rowOf(w.grants, 'channel-watch', 'account:mail-2').to.map((e) => Number(e.at) || 0)), was = namesIt(w.grants, w.a);
  if (!DOORS.every(([door, resource]) => was.includes(`${door} ${resource} to`))) throw new Error('NOT FORMED: the group is named at every door that takes one');
  const landed = await gone(w); w.grants.landNow(); const left = namesIt(w.grants, w.a), onDisk = JSON.stringify(JSON.parse(fs.readFileSync(path.join(w.dir, 'grants.json'), 'utf8')).rows).split(w.a).length - 1;   // (its rows: the lines of the book of decisions that ride in the file name the group)
  ok(landed === true && !w.tg.list().some((t) => t.id === w.a) && JSON.stringify(left) === JSON.stringify([KEPT_X]) && onDisk === 1, `after the delete no row names the group at any of the ${DOORS.length} doors, in memory or on disk; the one row left is the «except» under the vault's own mark`, { left, onDisk });
  ok(ofB(w.grants, w.b) === before && before.includes(HEX('b')) && before.includes(HEX('c')), 'the other group\'s entries stand byte for byte at every door, the vault\'s marks among them', { was: before.length, now: ofB(w.grants, w.b).length });
  ok(JSON.stringify(codeRows(w.dir)) === JSON.stringify([`group:${w.b}`]) && w.audit.map((x) => `${x.op} ${x.entry} ${x.why}`).join() === 'vault-totp-ungrant totp:mail group-deleted,vault-totp-ungrant totp:bank group-deleted', 'its two-step codes left the list with the vault LOCKED, one line of the vault\'s record each', { rows: codeRows(w.dir), audit: w.audit });
  const watch = rowOf(w.grants, 'channel-watch', 'account:mail-2');
  ok(!!watch && watch.to.length === 0 && watch.cleared > at0, 'a watch row with nobody left is kept, marked with an instant after its entries\': the channel engine reads there what to take off', watch);
  ok(!rowOf(w.grants, 'automation-key-use', 'gr-only') && !rowOf(w.grants, 'automation-key-reach', 'gr-only') && !rowOf(w.grants, 'exit', 'host-2:use') && !rowOf(w.grants, 'group-visibility', w.a) && rowOf(w.grants, 'automation-key-reach', 'gr-reach').to.length === 1,
    'an automation key\'s grant with nobody left goes whole, its reach with it; an empty row goes; the group\'s own visibility goes; a reach whose grant stands keeps the others');
  const lines = auditOf(w.grants).filter((l) => l.why === 'group-deleted'), kept = lines.filter((l) => l.op === 'kept');
  const changed = new Set(was.map((x) => x.split(' ').slice(0, 2).join(' '))); changed.delete(KEPT_X.slice(0, -7)); changed.add('automation-key-reach gr-only');
  ok(kept.length === 1 && kept[0].resource === 'secrets:secret:def1234567#secret' && new Set(lines.filter((l) => l.op !== 'kept').map((l) => `${l.door} ${l.resource}`)).size === changed.size, 'the grants record says every row that changed and the one that was kept, each with why', { kept, lines: lines.length, changed: changed.size });
  const r = await hub({ T: M.load('src/task-groups.js', anchored(read('src/task-groups.js'), 'this._takeRights(id, mine, by); return { ok: true };', 'return { ok: true };', 'the rows stay'), 'rows-stay-6') }); await gone(r);
  ok(DOORS.every(([door, resource]) => namesIt(r.grants, r.a).includes(`${door} ${resource} to`)) && codeRows(r.dir).length === 3, 'RED (a delete that takes no right): every row it was given still names it, and its codes', { left: namesIt(r.grants, r.a).length });
}

{
  // the row that shows a group to the others is under the group itself: `rightsOf` counts it nowhere, the delete drops it all the same
  const shown = async (T) => { const w = await hub({ T }), v = w.tg.create({ title: 'Only shown' }).id, put = w.grants.set('group-visibility', v, { to: [{ kind: 'group', id: v, level: 'visible' }] }), held = w.tg.rightsOf(v); if (!put.ok || !rowOf(w.grants, 'group-visibility', v) || held.to.length || held.except.length || held.codes.length) throw new Error(`NOT FORMED: a group with its visibility row alone: ${JSON.stringify({ put: put.ok, held })}`); await gone(w, v); return !rowOf(w.grants, 'group-visibility', v); };
  ok(await shown(TG), 'a group that was given nothing and is only shown to the others: its visibility row goes with it');
  ok(!await shown(M.load('src/task-groups.js', anchored(read('src/task-groups.js'), "const w = g ? g.dropGroup(String(id), 'to', ", "const w = g && mine.to.length ? g.dropGroup(String(id), 'to', ", 'only what is counted'), 'only-what-is-counted')), 'RED (a delete that drops only what it counts): the row that shows the deleted group stays');
}

console.log('⑦ cut short before and after every write, and opened again');
const SRC = read('src/task-groups.js');
/** the folder of a hub as it stands now, for a start of its own (a second store on the SAME folder makes this process's owed writes land) */
const copyOf = (w) => { const to = path.join(ROOT, `cut${++n}`); fs.mkdirSync(to); for (const f of ['task-groups.json', 'grants.json', 'vault-grants.json']) fs.copyFileSync(path.join(w.dir, f), path.join(to, f)); return to; };
/** one delete with the folder copied at each cut → what a hub started on each copy would hold of group A */
async function cuts(T) {
  const w = await hub({ T }), out = []; w.grants.landNow();   // (written off the loop: what the group was given is on the disk before the first cut)
  const snap = (what) => out.push({ what, to: copyOf(w) });
  const drop = (store, name) => { const real = store.dropGroup; store.dropGroup = (...args) => { snap(`before ${name(args)}`); const r = real(...args); snap(`after ${name(args)}`); return r; }; };
  drop(w.grants, (args) => `the rows (${args[1]})`); drop(w.codes, () => 'the codes');
  const record = w.tg._dropRecord.bind(w.tg); w.tg._dropRecord = (...args) => { const r = record(...args); snap('the removal asked, not on disk'); return r; };
  const over = removed(w.tg, w.a); snap('the rows and the codes taken, the rows not on disk'); await over; await w.tg.persisted(); for (let i = 0; i < 4; i++) await tick(); snap('the end');
  const views = [];
  for (const c of out) {
    const h = await hub({ dir: c.to }), stands = h.tg.list().some((t) => t.id === w.a), facts = factsOf(h.tg, { sessionKey: OLD });
    // what an id is allowed is what NAMES it, the group standing or not: a group brought back from a file has its old id
    views.push({ what: c.what, stands, admitted: DOORS.filter(([door, resource]) => GM.admits(h.grants.rowsFor(door, resource), facts).ok).length, may: [...namesIt(h.grants, w.a).filter((x) => x.endsWith(' to')), ...h.codes.groupHolds(w.a).names], out: GM.admits(h.grants.rowsFor('browser-profile', 'pr-all'), facts).code === 'excepted' });
  }
  return views;
}
/** the law over the cuts, in their order: a right that is gone never comes back, and a group that stands is still left out */
const breaks = (views) => views.flatMap((v, i) => [...(i && v.may.some((x) => !views[i - 1].may.includes(x)) ? [`${v.what}: a right came back`] : []), ...(v.stands && !v.out ? [`${v.what}: the group stands and is let in where it was left out`] : [])]);
{
  const v = await cuts(TG), first = v[0], last = v[v.length - 1], notYet = v.find((x) => x.what === 'the removal asked, not on disk');
  if (first.admitted !== DOORS.length || first.may.length < DOORS.length + 2 || !first.stands || !first.out) throw new Error(`NOT FORMED: before the first write the group holds every right: ${JSON.stringify(first)}`);
  ok(notYet.stands && notYet.may.length === 0 && notYet.admitted === 0 && notYet.out && !last.stands && last.may.length === 0 && v.length === 9 && breaks(v).length === 0, `${v.length} cuts: a right only goes, never comes; as long as the group stands it is left out where it was`, { breaks: breaks(v), views: v.map((x) => `${x.what}: ${x.stands ? 'stands' : 'gone'}, ${x.may.length} rights, ${x.out ? 'left out' : 'let in'}`) });
  const EARLY = M.load('src/task-groups.js', anchored(SRC, 'this._takeRights(id, mine, by); return { ok: true };', "this._takeRights(id, mine, by); if (mine.except.length) this._grants().dropGroup(String(id), 'except', 'user'); return { ok: true };", 'the except first'), 'except-first');
  const r = breaks(await cuts(EARLY));
  ok(r.length > 0 && r.every((x) => x.endsWith('is let in where it was left out')), 'RED (the «except» taken with the rest, before the group is gone from the disk): a stop there lets the group in where it was left out', r);
  const soon = (await cuts(M.load('src/task-groups.js', anchored(SRC, "if (!g || typeof g.landing !== 'function') {", 'if (true) {', 'the record at once'), 'record-at-once'))).find((x) => x.what === 'the removal asked, not on disk');
  ok(soon.may.length >= DOORS.length, 'RED (the record is taken away while the rows are still on the disk): a stop once that landed leaves them to the group that a backup brings back under its id', soon);
}
const asFolder = (f) => { fs.rmSync(f, { recursive: true, force: true }); fs.mkdirSync(f); fs.writeFileSync(path.join(f, 'x'), ''); };
/** the places that leave the group out, but the one under the vault's mark */
const leaves = (w) => namesIt(w.grants, w.a).filter((x) => x.endsWith(' except') && x !== KEPT_X).length;
/** the group store's file refuses the removal's write, then takes it */
async function late(T) {
  const w = await hub({ T }), file = path.join(w.dir, 'task-groups.json'), was = fs.readFileSync(file);
  asFolder(file); await removed(w.tg, w.a); const first = await w.tg.persisted(); for (let i = 0; i < 4; i++) await tick();
  const waits = leaves(w); fs.rmSync(file, { recursive: true }); fs.writeFileSync(file, was);
  require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([file]); for (let i = 0; i < 4; i++) await tick();
  return { first, waits, landed: !JSON.parse(fs.readFileSync(file, 'utf8')).tasks[w.a], after: leaves(w) };
}
/** the group is back under its id before the removal's write lands: the real import of a backup, or of the group's own file */
async function back(T, from = 'a backup') {
  const w = await hub({ T }), all = JSON.parse(JSON.stringify(w.tg.exportBundle())), file = path.join(w.dir, 'its-file.md');
  fs.writeFileSync(file, `---\nvibespace_task: ${w.a}\ntitle: "${TITLE}"\n---\n`); await removed(w.tg, w.a);
  if (w.tg.list().some((t) => t.id === w.a) || !JSON.parse(fs.readFileSync(path.join(w.dir, 'task-groups.json'), 'utf8')).tasks[w.a]) throw new Error('NOT FORMED: the group is deleted, and its removal is not on disk yet');
  if (from === 'a backup') w.tg.importBundle({ ...all, tasks: all.tasks.filter((t) => t.id === w.a) }, { log: () => { } }); else w.tg.importFromFile(file);
  await settled(w); return { stands: w.tg.list().some((t) => t.id === w.a), leaves: leaves(w), given: namesIt(w.grants, w.a).filter((x) => x.endsWith(' to')).length };
}
{
  const l = await late(TG), b = await back(TG), own = await back(TG, 'its own file');
  if (l.first !== false || !l.landed) throw new Error(`NOT FORMED: the removal is refused by the disk, then lands: ${JSON.stringify(l)}`);
  ok(l.waits === 3 && l.after === 0, 'a removal the disk refuses: the places that leave the group out keep it until the removal lands, and let go of it then', l);
  ok([b, own].every((x) => x.stands && x.leaves === 3 && x.given === 0), 'a group that is back under its id when the write lands (the import of a backup, or of its own file) keeps every place that leaves it out, and nothing it was given', { b, own });
  const RIDE = "require('./store-writer.js').ride(this._writer(), this._file, () => (by.as || ((fn) => fn()))(() => this._dropLeftOut(id, by)), { what: 'a deleted Task Group leaves the lists that left it out', timeoutMs: null });";
  const r = await late(M.load('src/task-groups.js', anchored(SRC, RIDE, 'this.persisted((ok) => { if (ok) this._dropLeftOut(id); });', 'one write asked'), 'one-write'));
  ok(r.landed && r.after === 3, 'RED (asked of the first write alone): the removal lands later and the places still name the group', r);
  const g = await back(M.load('src/task-groups.js', anchored(SRC, "if (this._state.tasks[id]) { console.warn(", "if (false) { console.warn(", 'not looked at'), 'not-looked-at'));
  ok(g.stands && g.leaves === 0, 'RED (nobody looks whether the group is back): it stands and is let in where it was left out', g);
}

console.log('⑧ refused by name: the group stays, and what moved is said');
const refusal = async (w) => { const e = await removed(w.tg, w.a); return e ? { code: e.code || 'threw', why: e.why || e.message, ...(e.cause ? { cause: e.cause } : {}) } : { code: 'deleted' }; };
const stays = (w) => w.tg.list().some((t) => t.id === w.a);
/** a hub over a folder in which one file cannot be read */
async function unread(file, spoil, opts = {}) { const first = await hub(); spoil(path.join(first.dir, file)); return { ...(await hub({ ...opts, dir: first.dir })), a: first.a, b: first.b }; }
{
  const g = await unread('grants.json', (f) => fs.writeFileSync(f, '{ not a document')), rg = await refusal(g);
  ok(rg.code === 'TASK_RIGHTS_KEPT' && rg.cause === 'store_unreadable' && /grants\.json/.test(rg.why) && stays(g) && codeRows(g.dir).length === 3 && fs.readFileSync(path.join(g.dir, 'grants.json'), 'utf8') === '{ not a document', 'the grants record cannot be read: the delete is refused by name, the group stays, its codes stay, the file is as it was', rg);
  const c = await unread('vault-grants.json', asFolder), was = namesIt(c.grants, c.a).length, rc = await refusal(c);
  ok(rc.code === 'TASK_RIGHTS_KEPT' && !!rc.why && stays(c) && was > DOORS.length && namesIt(c.grants, c.a).length === was, 'the codes\' list cannot be read: refused by name before a single row has moved', { rc, was, now: namesIt(c.grants, c.a).length });
  const w = await hub(), all = namesIt(w.grants, w.a).length; w.grants.landNow(); const kept = fs.readFileSync(path.join(w.dir, 'grants.json')); asFolder(path.join(w.dir, 'grants.json')); const rw = await refusal(w), mine = namesIt(w.grants, w.a).filter((x) => x.endsWith(' to')).length, there = stays(w), outs = leaves(w);
  fs.rmSync(path.join(w.dir, 'grants.json'), { recursive: true }); fs.writeFileSync(path.join(w.dir, 'grants.json'), kept); await gone(w);
  ok(all > DOORS.length && rw.code === 'TASK_RIGHTS_UNSAVED' && there && mine === 0 && outs === 3 && !stays(w) && codeRows(w.dir).length === 1, 'the grants record cannot be WRITTEN: what the group was allowed is taken away at once, the group stays, still left out where it was, and says so; a second delete ends it once the disk takes it', { rw, all, mine, there, outs });
  // …and where the list of the groups itself became unreadable while that was on its way: what it was allowed IS saved, so the refusal says what stops the delete (B-574d)
  const shut = async (T) => { const h = await hub(T ? { T } : {}), p = refusal(h); h.tg._unread = { file: 'task-groups.json', code: 'EIO', why: 'EIO', at: 1 }; const r = await p; h.tg._unread = null; h.grants.landNow(); return { ...r, stands: stays(h), left: namesIt(h.grants, h.a).filter((x) => x.endsWith(' to')).length }; };
  const sh = await shut(null), shRed = await shut(M.load('src/task-groups.js', anchored(SRC, "throw rightsError('TASK_RIGHTS_GONE', e.message, e.code);", "throw rightsError('TASK_RIGHTS_UNSAVED', e.message, e.code);", 'its own word'), 'its-own-word'));
  ok(sh.code === 'TASK_RIGHTS_GONE' && sh.cause === 'TASK_GROUPS_UNREAD' && sh.stands && sh.left === 0 && shRed.code === 'TASK_RIGHTS_UNSAVED', 'the list of the groups became unreadable while what the group was allowed went off the disk: the group stays, and the refusal names that list (RED: «not saved yet», which it is)', { sh, shRed });
  const o = await hub(), had = namesIt(o.grants, o.a).length; o.grants.owe('the boot step has not run'); const ro = await refusal(o); o.grants.settle();
  ok(ro.code === 'TASK_RIGHTS_KEPT' && ro.cause === 'store_owed' && stays(o) && namesIt(o.grants, o.a).length === had && codeRows(o.dir).length === 3, 'the grants record waits for its step at the start: refused by name, nothing moved', { ro, had });
  const y = await hub(), all0 = namesIt(y.grants, y.a).length; y.tg._archQ.set('a month', { gid: y.a, month: '2026-12', ids: new Set(), flying: [{ id: 'P-1' }] });
  let busy = null; try { y.tg._removeNow(y.a); } catch (e) { busy = e.code; }
  ok(busy === 'EVSARCHIVEBUSY' && stays(y) && namesIt(y.grants, y.a).length === all0 && codeRows(y.dir).length === 3, 'an append of its archived log is on its way: refused before a single row has moved («nothing was changed» stays true)', { busy, all0, now: namesIt(y.grants, y.a).length });
  const h = await hub(), rm = fs.rmSync; let rh; fs.rmSync = (f, ...x) => { if (String(f).endsWith(`${path.sep}${h.a}`)) throw Object.assign(new Error('the disk said no'), { code: 'EIO' }); return rm(f, ...x); };
  try { rh = await refusal(h); } finally { fs.rmSync = rm; }
  const mid = namesIt(h.grants, h.a).filter((x) => x.endsWith(' to')).length, held = leaves(h), stood = stays(h); await gone(h);
  ok(rh.code === 'TASK_ARCHIVE_KEPT' && rh.why === 'EIO' && stood && mid === 0 && held === 3 && !stays(h) && leaves(h) === 0, 'its archived log cannot be removed: the group stays, its rights gone and said so, still left out where it was; a second delete ends it', { rh, mid, held });
  const p = await hub(), real = p.codes.dropGroup; p.codes.dropGroup = () => ({ ok: false, code: 'failed', why: 'the list could not be written' });
  const rp = await refusal(p), midway = namesIt(p.grants, p.a).filter((x) => x.endsWith(' to')), leftOut = GM.admits(p.grants.rowsFor('browser-profile', 'pr-all'), factsOf(p.tg, { sessionKey: OLD })).code; p.codes.dropGroup = real;
  await gone(p);
  ok(rp.code === 'TASK_RIGHTS_PART' && rp.why === 'the list could not be written' && midway.length === 0 && leftOut === 'excepted' && !stays(p) && JSON.stringify(codeRows(p.dir)) === JSON.stringify([`group:${p.b}`]) && namesIt(p.grants, p.a).join() === KEPT_X,
    'the codes cannot be written: the group stays without its other rights, still left out where it was, and says so; a second delete ends it', { rp, midway, leftOut, codes: codeRows(p.dir) });
  const plain = path.join(ROOT, `d${++n}`); fs.mkdirSync(plain); const bare = new TG.TaskGroupManager({ dataDir: plain, homeDir: path.join(ROOT, 'home'), grants: null }); bare._syncTaskMd = () => { }; const id = bare.create({ title: TITLE }).id; bare.remove(id);
  const empty = await hub(), none = empty.tg.create({ title: 'Nothing given' }).id; await gone(empty, none);
  ok(!bare.list().length && !empty.tg.list().some((t) => t.id === none) && empty.heard.filter((m) => m.store === 'grants').length === 0, 'a hub with no store of rights deletes, and so does a group that was given nothing (no row moves)');
  const BLIND = M.load('src/task-groups.js', anchored(SRC, "const held = () => this.rightsOf(id), mine = held(); if (!mine.ok) throw rightsError('TASK_RIGHTS_KEPT', mine.error, mine.code);", "const held = () => this.rightsOf(id), mine = { to: [], except: [], codes: ['?'], ...held() };", 'no reading first'), 'no-reading-first');
  const b = await unread('vault-grants.json', asFolder, { T: BLIND }), rb = await refusal(b);
  ok(rb.code === 'TASK_RIGHTS_PART' && namesIt(b.grants, b.a).every((x) => x.endsWith(' except')), 'RED (nothing is read before the first write): the codes\' list cannot be read and the group has lost its other rights already', { rb, left: namesIt(b.grants, b.a) });
}
// 主开发 r15954: a codes' list nobody handed over is UNKNOWN, never an empty one — and the hub hands it over: its own lines, run
const WIRING = read('src/server/mounts-plugins-wiring.js'), FROM = "const vaultTotp = require('./vault-totp.js').create(", TILL = 'sessionStatusKey }) });\n', HAND = '{ const tk = getTasks && getTasks(); if (tk) tk.setCodes(vaultTotp); }\n';
const LINES = WIRING.slice(WIRING.indexOf(FROM), WIRING.indexOf(TILL, WIRING.indexOf(FROM)) + TILL.length);
if (!LINES.startsWith(FROM) || !LINES.endsWith(TILL) || !LINES.includes(HAND) || LINES.length > 2500) throw new Error(`NOT FORMED: the hub's lines that make the codes' list, give it to the group store and start the follower: ${LINES.length} characters`);
/** those lines over the folder of `w` (the hub's data folder), with what the wiring hands them */
function start(w, lines = LINES) {
  const root = path.join(ROOT, `r${++n}`), given = { path, rootDir: root, vault: w.vault, getTasks: () => w.tg, bcastAll: () => { }, mayUseDoors: null, activeSessions: new Map(), getSessionStatus: null, sessionStatusKey: () => '', console: { log() { }, warn() { } },
    require: (f) => (f === './grants-store.js' ? { store: () => w.grants } : require(path.join(REPO, 'src/server', f))) };
  fs.mkdirSync(root); fs.symlinkSync(w.dir, path.join(root, 'data')); new Function(...Object.keys(given), lines)(...Object.values(given));
}
{
  const w = await hub({ handed: false }), all = namesIt(w.grants, w.a).length, r = await refusal(w), q = await routesOf(w.tg)('GET /api/tasks/:id/rights', w.a), kept = stays(w) && namesIt(w.grants, w.a).length === all && codeRows(w.dir).length === 3;
  ok(r.code === 'TASK_RIGHTS_KEPT' && r.cause === 'codes_not_open' && /two-step codes/.test(r.why) && q.body.unknown === true && kept, 'the codes\' list was not handed to the group store: the confirm is told «unknown», the delete is refused by name, nothing has moved', { r, q: q.body, kept });
  const S = read('server.js'), CALL = "require('./src/server/mounts-plugins-wiring.js').create({", at = S.indexOf(CALL), call = at < 0 ? '' : S.slice(at, S.indexOf('\n});', at));
  ok(call.length > CALL.length && call.includes('getTasks: () => tasks'), 'the hub gives those lines its group store (with none they hand the list to nobody, and every delete is refused)', { found: at >= 0 });
  start(w); await gone(w);
  ok(!stays(w) && codeRows(w.dir).join() === `group:${w.b}` && namesIt(w.grants, w.a).join() === KEPT_X, 'after the hub\'s own lines at a start the same delete ends the group, its codes with it', { codes: codeRows(w.dir), left: namesIt(w.grants, w.a) });
  const NOT_HANDED = anchored(LINES, HAND, '', 'a start that does not hand it over'), m = await hub({ handed: false }); start(m, NOT_HANDED); const rm = await refusal(m);
  ok(rm.cause === 'codes_not_open' && stays(m) && codeRows(m.dir).length === 3, 'RED (a start that does not hand the list over): the delete is refused, the codes still stand', rm);
  const z = await hub({ handed: false, T: M.load('src/task-groups.js', anchored(SRC, "    if (g && !c) return { ok: false, code: 'codes_not_open', error: 'the list of the two-step codes is not open yet' };\n", '', 'not handed over is empty'), 'unset-is-empty') }); start(z, NOT_HANDED); await gone(z);
  ok(!stays(z) && codeRows(z.dir).length === 3, 'RED (and an unset list read as an empty one): the group is gone and the list still gives its codes', codeRows(z.dir));
}
/** the hub's routes on a stand-in app → ask(method, id) → {status, body} */
function routesOf(tg, wire = WIRE) {
  const routes = {}, on = (m) => (p, h) => { routes[`${m} ${p}`] = h; };
  wire.mountRoutes({ app: { get: on('GET'), post: on('POST'), patch: on('PATCH'), delete: on('DELETE'), put() { }, use() { } }, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: new Map(), sameToken: () => false, serverSetting: () => undefined, sessionStatusKey: () => '', spendGuard: null });
  return (key, id, headers = {}, ip = '') => new Promise((resolve) => { const out = { status: 200 }, res = { status(c) { out.status = c; return this; }, set() { return this; }, setHeader() { }, removeHeader() { }, getHeader() { return undefined; }, get() { return undefined; }, json(x) { out.body = x; resolve(out); return this; } }; routes[key]({ params: { id }, headers, ip, query: {}, body: {} }, res); });
}
{
  const w = await hub(), ask = routesOf(w.tg), said = await ask('GET /api/tasks/:id/rights', w.a), other = await ask('GET /api/tasks/:id/rights', 'T-000000-none');
  const want = { kinds: { channels: 2, browser: 2, vault: 3, keys: 3, connections: 1, exits: 2, windows: 1 }, leftOut: 4 };
  ok(JSON.stringify(said.body) === JSON.stringify(want) && !JSON.stringify(said.body).includes(w.a) && other.status === 404, 'the confirm\'s question: how many places of each kind the group was allowed, how many leave it out — counts, no name; no such group: 404', { said, other });
  const real = w.codes.dropGroup; w.codes.dropGroup = () => ({ ok: false, code: 'failed', why: 'the list could not be written' });
  const part = await ask('DELETE /api/tasks/:id', w.a); w.codes.dropGroup = real; w.audit.length = 0;
  const cookie = { cookie: `${require(path.join(REPO, 'src/signin-table.js')).TOKEN_COOKIE}=0a1b2c3d` }, done = await ask('DELETE /api/tasks/:id', w.a, cookie, '::ffff:192.0.2.7'), who = require(path.join(REPO, 'src/auth.js')).Auth.signInHandle({ headers: cookie });
  ok(/^[0-9a-f]{12}$/.test(who) && w.audit.length === 2 && w.audit.every((x) => x.who === who && x.ip === '192.0.2.7' && x.by === 'human'), 'the vault\'s record of the codes names the sign-in that pressed the delete, as the code\'s own ✕ does', w.audit);
  ok(part.status === 503 && part.body.code === 'TASK_RIGHTS_PART' && part.body.why === 'the list could not be written' && done.status === 200 && done.body.success === true, 'DELETE answers 503 with the refusal\'s code and why; the second press is a 200', { part, done });
  // the groups around it: what a parent group brings goes with the delete, and its child groups lose what came through it
  const f = await hub(), up = f.tg.create({ title: 'Above' }).id, low = f.tg.create({ title: 'Below' }).id, U = { kind: 'group', id: up }; f.tg.update(f.a, { parents: [up] }); f.tg.update(low, { parents: [f.a] });
  const put = f.grants.setMany([{ door: 'browser-profile', resource: 'pr-up', to: [U] }, { door: 'exit', resource: 'host-9:run', to: [{ ...U, only: true }] }, { door: 'browser-profile', resource: 'pr-not-up', to: [{ kind: 'everyone' }], except: [U] }]), around = await routesOf(f.tg)('GET /api/tasks/:id/rights', f.a);
  const solo = f.tg.create({ title: 'Alone' }).id, kid = f.tg.create({ title: 'Kid' }).id; f.tg.update(kid, { parents: [solo] }); const put2 = f.grants.set('exit', 'host-8:run', { to: [{ kind: 'group', id: solo, only: true }] }), alone = await routesOf(f.tg)('GET /api/tasks/:id/rights', solo);
  f.tg.update(f.a, { archived: true }); const shelved = await routesOf(f.tg)('GET /api/tasks/:id/rights', f.a); f.tg.update(low, { archived: true }); const lone = await routesOf(f.tg)('GET /api/tasks/:id/rights', f.a);
  if (!put.ok || !put2.ok) throw new Error(`NOT FORMED: rows of the groups around it: ${JSON.stringify([put, put2]).slice(0, 300)}`);
  ok(around.body.above === 1 && around.body.childGroups === 1 && around.body.leftOut === 5 && JSON.stringify(around.body.kinds) === JSON.stringify(want.kinds), 'a parent group\'s rows that reach its sessions and the places that leave a parent out are counted, its child groups too; «this group only» is not', around);
  ok(shelved.body.above === 1 && shelved.body.childGroups === 1 && !lone.body.above && lone.body.childGroups === 1 && [shelved, lone].every((x) => x.body.leftOut === 5), 'an ARCHIVED group stands on the road to its child groups: what its parents give is counted while a child group lives; what leaves out is counted for every child group, an archived one too (an archived group still leaves out)', { shelved, lone });
  const NOTOLD = M.load('src/task-groups.js', anchored(SRC, 'children: leaves ? under.length : gives ? kids : 0', 'children: kids', 'only living child groups'), 'only-living-children'), g0 = await hub({ T: NOTOLD }), low0 = g0.tg.create({ title: 'Below' }).id;
  g0.tg.update(low0, { parents: [g0.a] }); g0.tg.update(g0.a, { archived: true }); g0.tg.update(low0, { archived: true }); const bare0 = await routesOf(g0.tg)('GET /api/tasks/:id/rights', g0.a);
  ok(bare0.body.leftOut === 4 && !bare0.body.childGroups, 'RED (living child groups alone counted): the sessions of an archived child group are let in with no word of it', bare0);
  ok(JSON.stringify(alone.body) === '{"kinds":{"exits":1},"leftOut":0}', 'nothing of it reaches a child group: no word of child groups', alone);
  const u = await unread('grants.json', (f) => fs.writeFileSync(f, '{ not a document')), asku = routesOf(u.tg), q = await asku('GET /api/tasks/:id/rights', u.a), d = await asku('DELETE /api/tasks/:id', u.a);
  ok(q.status === 200 && q.body.unknown === true && !q.body.kinds && d.status === 503 && d.body.code === 'TASK_RIGHTS_KEPT' && d.body.cause === 'store_unreadable', 'a record that cannot be read: the confirm is told «unknown», never a count of nothing; the delete answers 503', { q, d });
}
{
  // the removal is not on disk when the press is answered: the answer says so, and the page says what a restart would do to a DELETE
  const U = read('src/lib/utils.js'), f = acorn.parse(U, { ecmaVersion: 'latest', sourceType: 'module' }).body.map((x) => x.declaration).find((x) => x && x.id && x.id.name === 'sayNotOnDisk');
  if (!f) throw new Error('NOT FORMED: the page\'s own sayNotOnDisk');
  const says = (body) => { const out = []; new Function('showToast', 't', `${U.slice(f.start, f.end)}\nreturn sayNotOnDisk;`)((x) => out.push(x), (x) => x)(body); return out; };
  const slow = async (wire) => {
    const w = await hub(), file = path.join(w.dir, 'task-groups.json'), was = fs.readFileSync(file); asFolder(file); const r = await routesOf(w.tg, wire)('DELETE /api/tasks/:id', w.a);
    fs.rmSync(file, { recursive: true }); fs.writeFileSync(file, was); const h = await hub({ dir: copyOf(w) }), then = { stands: h.tg.list().some((t) => t.id === w.a), given: namesIt(h.grants, w.a).filter((x) => x.endsWith(' to')).length };   // a restart now
    require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync([file]); return { status: r.status, body: r.body, says: says(r.body), then };
  };
  const s = await slow(WIRE), r = await slow(M.load('src/server/task-groups-wiring.js', anchored(read('src/server/task-groups-wiring.js'), "onDisk(res, { success: true }, { code: 'group-delete-not-on-disk' });", 'onDisk(res, { success: true });', 'no word of a delete'), 'no-delete-word'));
  ok(s.status === 200 && s.body.success === true && s.body.notOnDisk === true && s.body.code === 'group-delete-not-on-disk' && s.says.length === 1 && /^Deleted here/.test(s.says[0]) && /brings the group back, without what it was allowed\.$/.test(s.says[0]) && s.then.stands && s.then.given === 0 && read('src/lib/sidebar-tasks.js').includes('if (res.ok) sayNotOnDisk(data);'),
    'the disk does not take the removal: the answer names it, the page says «deleted here», and that a restart brings the group back without what it was allowed — as a restart does', s);
  ok(r.body.notOnDisk === true && r.says.length === 1 && !/brings the group back/.test(r.says[0]), 'RED (an answer with no word of a delete): the page says a restart loses it, and the group comes back', r);
}

console.log('⑨ every open list follows, with no reload');
/** what the open pages hear of one delete: the mirror's rows and the other signals */
async function signals(G) {
  const w = await hub({ G }), sent = [], channels = [], windows = [], ended = [], before = { ...w.grants.sync.data };
  WIRE.followGroupDeletes({ store: w.grants, vault: w.vault, bcast: (m) => sent.push(m), doors: () => ({ windows: { groupDeleted: (r) => windows.push(r.join()) }, channels: { groupDeleted: (r, g) => channels.push({ r, g }) } }), browserEnded: (l) => ended.push(l), log: (l) => sent.push({ type: `LOG ${l}` }) });
  await gone(w);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(w.grants.sync.data)])].filter((k) => JSON.stringify(before[k]) !== JSON.stringify(w.grants.sync.data[k])), ops = w.heard.filter((m) => m.type === 'state-sync' && m.store === 'grants');
  return { keys, untold: keys.filter((k) => !ops.some((o) => o.key === k)), sent: sent.map((m) => m.type).sort(), windows, ended: ended.length, channels, told: w.told, a: w.a };
}
{
  const s = await signals(GS);
  ok(s.keys.length > DOORS.length && s.untold.length === 0, `the grants mirror sends one message for every row that changed (${s.keys.length})`, s);
  // two rounds: what it was given, then the places that left it out (a machine among them)
  ok(s.sent.join() === 'hosts-updated,hosts-updated' && s.windows.join('|') === 'win-1' && s.ended === 2 && s.told.join() === 'codes,group-deleted' && s.channels.length === 1 && s.channels[0].g.join() === s.a && [...new Set(s.channels[0].r)].sort().join() === 'account:mail-1,account:mail-2,mail-1',
    'the machines\' list, the shared windows, the browsers, the Vault window and the channel engine are each told once a round, whatever the number of rows', s);
  // a running conversation whose browser went is told, at its next message; one that no longer runs is not
  const notes = [], live = new Map([['s1', { backend: 'claude' }]]); WIRE.tellBrowserEnded([{ sessionId: 's1', profileId: 'pr-1' }, { sessionId: 's2', profileId: 'pr-1' }, { sessionId: null, profileId: 'pr-1' }], { activeSessions: live, sessionStatus: () => ({ pushNotice: (k, x) => notes.push({ k, kind: x.kind }) }), sessionStatusKey: (x, id) => `${x.backend}:${id}` });
  ok(JSON.stringify(notes) === '[{"k":"claude:s1","kind":"browser-profile"}]', 'a running conversation whose browser the delete closed gets the notice a person\'s own ✕ gives; one that no longer runs gets none', notes);
  const ELSEWHERE = { connection: 'the Connections dialog reads the mirror', 'group-visibility': 'the group\'s own broadcast' };
  const known = [...Object.keys(WIRE.GROUP_DELETE_SIGNALS), ...Object.keys(ELSEWHERE), 'vault-job', 'sign-in-place'].sort();
  ok(JSON.stringify(known) === JSON.stringify([...GM.DOORS].sort()), 'every door of the model has its follower: a signal here, or another named with it, or it takes no group', known);
  const w = read('src/server/mounts-plugins-wiring.js');
  ok(w.includes('tk.setCodes(vaultTotp)') && w.includes("require('./task-groups-wiring.js').followGroupDeletes({ store: require('./grants-store.js').store(), vault,") && w.includes("browserEnded: (list) => require('./task-groups-wiring.js').tellBrowserEnded(list,") && read('src/server/browser-keeper.js').includes('offGrants = g0.onChange(({ door, resource, why }) => {'), 'the hub hands the group store its codes and starts the follower on its one grants store; the profiles\' keeper hears the same store');
  const MUTE = M.load('src/server/grants-store.js', anchored(read('src/server/grants-store.js'), ', ...(c.why ? { why: c.why, ...(c.group ? { group: c.group } : {}) } : {}) }', ' }', 'a change with no why'), 'no-why'), r = await signals(MUTE);
  ok(r.untold.length === 0 && r.sent.length === 0 && r.channels.length === 0 && r.windows.length === 0 && r.ended === 0, 'RED (the store does not say why a row changed): the mirror still speaks, and no other window hears of the delete', r);
}

console.log('⑩ the channel engine\'s own index follows');
/** two groups watch one account of the stand-in channel, with messages held for the sessions of both; group A is deleted */
async function channel(follow, ENG = require(path.join(REPO, 'src/server/channels-engine.js'))) {
  const { createChannelRegistry } = require(path.join(REPO, 'src/channels/index.js')), FAKE = require(path.join(REPO, 'src/channels/fake.js')), { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const dir = path.join(ROOT, `d${++n}`); fs.mkdirSync(dir, { recursive: true });
  const day = Math.floor(Date.now() / 864e5) * 864e5 + 6e4, t0 = Date.now(), now = () => day + (Date.now() - t0), grants = GS.forDir(dir), tg = new TG.TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'home'), grants }); tg._syncTaskMd = () => { }; tg.setCodes(NO_CODES);
  const a = tg.create({ title: TITLE, sessions: ['claude:agent-1'] }).id, b = tg.create({ title: 'Second crew', sessions: ['claude:agent-2'] }).id, registry = createChannelRegistry();
  const fake = FAKE.makeFakeAdapter({ kind: 'fake-poll', receive: 'poll', sendAs: ['user'], now }); registry.register({ ...fake, create: (rec, deps) => fake.create(rec, { ...deps, env: { VIBESPACE_CHANNELS_FAKE_CONVS: '1' } }) });   // one room more than its two
  const said = [], log = { log: (l) => said.push(String(l)), warn: (l) => said.push(String(l)), error: (l) => said.push(String(l)) };
  const eng = ENG.create({ dataDir: dir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry, grants, broadcast: () => { }, userTodos: new UserTodoManager({ dataDir: dir, now }), deliver: { deliverToConversation: async () => ({ ok: true, lane: 'message' }), stashFor: () => ({ stored: true }) }, now, log,
    liveSessions: () => ['agent-1', 'agent-2'].map((cid) => ({ cid, name: cid, groups: tg.groupsForSession({ sessionKey: `claude:${cid}` }).map((t) => t.id) })) });
  try {
    const ACC = 'fake-poll', CONV = 'fake-poll-ops', QUIET = 'fake-poll-announce', THIRD = 'fake-poll-room-1', P = (id) => ({ kind: 'group', id, name: id }), watch = (id) => ({ principal: P(id), delivery: 'wake', notify: 'digest', digestMinutes: 60, dailyWakeCap: 5 });
    await eng.pass(ACC, { force: true });
    const g1 = await eng.setGrain(ACC, { kind: 'account' }, { access: [a, b].map((id) => ({ principal: P(id), authority: 'draft' })), watchers: [watch(a), watch(b)] }), g2 = await eng.setGrain(ACC, { kind: 'conversation', convId: QUIET }, { watchers: [{ ...watch(a), mode: 'filtered', filter: { match: 'any', rules: [{ kind: 'keyword', value: 'signed' }] } }] });
    if (!g1.ok || !g2.ok) throw new Error(`NOT FORMED: two groups watch the account, one a conversation of it: ${JSON.stringify([g1, g2]).slice(0, 400)}`);
    // ANOTHER act a stop cut short: the second group watches a third conversation in the record, and the index has not got it yet
    if (!eng.store.index.entry(ACC, THIRD, { create: false })) throw new Error(`NOT FORMED: a third conversation of the stand-in: ${Object.keys(eng.store.index.snapshot().conversations).join()}`);
    const g3 = await eng.setGrain(ACC, { kind: 'conversation', convId: THIRD }, { watchers: [watch(b)] }), third = () => (eng.store.index.snapshot().conversations[`${ACC}/${THIRD}`].watchers || []).map((x) => x.principal.id).join(), took = third();
    await eng.store.index.update(() => { eng.store.index.entry(ACC, THIRD, { create: false }).watchers = []; }); const recorded = () => ((rowOf(grants, 'channel-watch', `conversation:${ACC}/${THIRD}`) || {}).to || []).some((e) => e.id === b), owed = () => recorded() && third() === '';
    if (!g3.ok || took !== b || !owed()) throw new Error(`NOT FORMED: an act of the second group is owed to the index: ${JSON.stringify({ g3, took, recorded: recorded(), third: third() }).slice(0, 400)}`);
    const got = await eng.messagesAsync(ACC, CONV, { limit: 3 }); await eng.onFresh(eng.adapterRecords().adapters.find((r) => r.id === ACC), CONV, (got.records || got).slice(-3), { origin: 'test' }); await eng.settleWakes();
    const view = () => { const ix = eng.store.index.snapshot(), ids = (l) => (l || []).map((x) => x.principal.id).sort().join(), held = (id) => (ix.conversations[`${ACC}/${CONV}`].pending || []).filter((x) => x && String(x.for).startsWith(`group:${id}`)).length; return { account: ids(ix.accountAssignments[ACC].watchers), quiet: ids(ix.conversations[`${ACC}/${QUIET}`].watchers), a: held(a), b: held(b), filters: Object.keys(ix.filters || {}).filter((x) => x.endsWith(`|group:${a}`)).length, windowsA: open(a), windowsB: open(b) }; };
    const open = (id) => eng.pendingWindows().filter((x) => String(x.principal).startsWith(`group:${id}`)).length;
    const before = view(); if (before.account !== [a, b].sort().join() || before.quiet !== a || !(before.a > 0) || !(before.b > 0) || before.filters !== 1 || !(before.windowsA > 0) || !(before.windowsB > 0)) throw new Error(`NOT FORMED: the index holds both groups' watchers, a filter of the first, and messages with an open digest window for the sessions of both: ${JSON.stringify(before)}`);
    let asked = 0; if (follow) WIRE.followGroupDeletes({ store: grants, doors: () => ({ channels: { groupDeleted: (r, g) => { asked++; eng.groupDeleted(r, g); } } }) });
    await gone({ tg, a }); await eng.settleWakes();
    const row = rowOf(grants, 'channel-watch', `conversation:${ACC}/${QUIET}`);
    return { a, b, before, after: view(), owed: owed(), third: `${ACC}/${THIRD}`, asked, cleared: !!row && row.to.length === 0 && row.cleared > 0, said: said.filter((l) => /Task Group/.test(l)) };
  } finally { eng.stop(); }
}
{
  const c = await channel(true);
  ok(c.after.account === c.b && c.after.quiet === '' && c.after.a === 0 && c.after.b === c.before.b && c.after.filters === 0 && c.after.windowsA === 0 && c.after.windowsB === c.before.windowsB && c.cleared && c.asked === 1 && c.said.length === 1 && c.said[0].includes('a Task Group\'s delete: '), 'the group\'s watchers left the account and the conversation with the filter of their own, what was held for its session and its open digest window are let go, the other group\'s stand; one line in the journal', c);
  ok(c.owed && !c.said[0].includes(c.third), 'another act that is owed to the index stays owed, and the line does not name it: it is no part of the delete', { owed: c.owed, said: c.said });
  const ALL = M.write('src/server/channels-access.js', anchored(read('src/server/channels-access.js'), '      if (only && !only.has(row.resource)) continue;\n', '', 'every owed act'), 'every-owed-act', { name: 'access-every-owed-act' });
  const e = await channel(true, M.load('src/server/channels-engine.js', anchored(read('src/server/channels-engine.js'), "require('./channels-access.js')", `require(${JSON.stringify(ALL)})`, 'over that file'), 'over-every-owed-act'));
  ok(e.owed === false && e.said.length === 1 && e.said[0].includes(e.third) && e.after.account === e.b, 'RED (a delete that finishes every act that is owed): the line of the delete names another group\'s watch', { owed: e.owed, said: e.said });
  const r = await channel(false);
  ok(r.after.account.includes(r.a) && r.after.quiet === r.a && r.after.a === r.before.a && r.after.filters === 1 && r.after.windowsA > 0, 'RED (no follower): the index still names the deleted group as a watcher and still holds messages for it', r);
}

console.log('⑪ what the confirm says');
{
  const W = await import(pathToFileURL(path.join(REPO, 'src/lib/task-delete-words.js')).href), zh = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-zh.js')).href)).default, ja = (await import(pathToFileURL(path.join(REPO, 'src/lib/i18n-ja.js')).href)).default;
  const first = 'Delete "Crew"? Sessions will not be deleted.', both = W.deleteLines('Crew', { kinds: { browser: 2, vault: 1 }, leftOut: 3 }), one = W.deleteLines('Crew', { kinds: {}, leftOut: 1 }), none = W.deleteLines('Crew', { kinds: {}, leftOut: 0 });
  ok(both.join('|') === `${first}|What this group was allowed goes with it: Browser 2 · Vault 1. A new group starts with nothing, also under the same name.|3 places keep its sessions out because of this group. They may be let in there again.` && one.join('|') === `${first}|One place keeps its sessions out because of this group. They may be let in there again.` && none.join('|') === first,
    'what goes by kind and number, how many places let its sessions in again; a group with nothing: the one sentence it always was', { both, one, none });
  const near = W.deleteLines('Crew', { kinds: {}, leftOut: 0, above: 2, childGroups: 1 });
  ok(near.join('|') === `${first}|What its parent groups are allowed may no longer reach its sessions.|The same goes for the sessions of its child groups.`, 'what comes to its sessions from its parent groups, and its child groups, each in one sentence', near);
  const ofTeam = W.deleteLines('Crew', { kinds: {}, leftOut: 0 }, { team: true }), said = []; await W.deleteAsker({ rightsOf: async () => ({ kinds: {}, leftOut: 0 }), sure: async (l) => { said.push(l.length); return false; }, remove: async () => { }, isTeam: (x) => !!x.led })({ id: 'T-1', title: 'Crew', led: { lead: null } }); await W.deleteAsker({ rightsOf: async () => ({ kinds: {}, leftOut: 0 }), sure: async (l) => { said.push(l.length); return false; }, remove: async () => { }, isTeam: (x) => !!x.led })({ id: 'T-2', title: 'Crew' });
  ok(ofTeam.join('|') === `${first}|Its name and what it used stay in the Usage window. The name can be taken away there.` && said.join() === '2,1' && /remove: \(id\) => this\._taskDelete\(id\), isTeam \}\)/.test(read('src/lib/sidebar-tasks.js')), 'of a team it says what stays of it, and where its name can be taken away; of an ordinary group nothing stays', { ofTeam, said });
  const blind = [null, { unknown: true, code: 'store_unreadable' }, { error: 'x' }].map((r) => W.deleteLines('Crew', r).join('|'));
  ok(blind.every((x) => x === `${first}|What this group was allowed goes with it. A place that leaves the group out may let its sessions in again.`), 'a hub that did not answer or cannot tell: said without a count, never «nothing»', blind);
  const kept = W.deleteRefusedText({ code: 'TASK_RIGHTS_KEPT', why: 'w' }), torn = W.deleteRefusedText({ code: 'TASK_RIGHTS_KEPT', why: 'w', cause: 'store_unreadable' }), log = W.deleteRefusedText({ code: 'TASK_ARCHIVE_KEPT', why: 'w' }), part = W.deleteRefusedText({ code: 'TASK_RIGHTS_PART', why: 'w' }), unsaved = W.deleteRefusedText({ code: 'TASK_RIGHTS_UNSAVED', why: 'w' }), taken = W.deleteRefusedText({ code: 'TASK_RIGHTS_GONE', why: 'w' });
  ok(/nothing has changed/.test(kept) && /Try again later/.test(kept) && /cannot be read\. Repair it, restart/.test(torn) && /Activity log could not be removed/.test(log) && [torn, log].every((x) => x.endsWith('(w)')) && /except its two-step codes/.test(part) && /was not deleted yet/.test(unsaved) && /not saved yet/.test(unsaved) && unsaved.endsWith('(w)') && /Task Groups cannot be read right now/.test(taken) && /has been taken back already/.test(taken) && !/not saved/.test(taken) && taken.endsWith('(w)') && kept.endsWith('(w)') && part.endsWith('(w)') && W.deleteRefusedText({ code: 'EVSARCHIVEBUSY' }) === null && W.deleteRefusedText(null) === null && W.deleteRefusedText({ code: 'toString' }) === null && Object.keys(TG.RIGHTS_REFUSALS).join() === 'TASK_RIGHTS_KEPT,TASK_RIGHTS_PART,TASK_RIGHTS_UNSAVED,TASK_RIGHTS_GONE,TASK_ARCHIVE_KEPT', 'each of the store\'s five refusals has its sentence, a record that cannot be read its own, every other one keeps its own words', { kept, torn, log, part });
  // the one question: one at a time, a silent hub is not waited for past its bound, and the next press asks anew while a delete still runs
  const asked = [], gone2 = []; let answer = null, end = null, silent = false;
  const ask = W.deleteAsker({ boundMs: 20, rightsOf: (id, signal) => (silent ? new Promise((r) => signal.addEventListener('abort', () => r(null))) : Promise.resolve({ kinds: {}, leftOut: 1 })), sure: (l) => new Promise((r) => { asked.push(l.length); answer = r; }), remove: (id) => { gone2.push(id); return new Promise((r) => { end = r; }); } });
  const until = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); if (!f()) throw new Error('NOT FORMED: the question was not asked'); };
  const p1 = ask({ id: 'g1', title: 'Crew' }); await until(() => answer); await ask({ id: 'g1', title: 'Crew' }); const twice = asked.length; answer(true); answer = null; await until(() => end);
  silent = true; const p2 = ask({ id: 'g2', title: 'Crew' }); await until(() => answer); answer(false); await p2; end(); await p1;
  ok(twice === 1 && asked.join() === '2,2' && gone2.join() === 'g1', 'the question stands once whatever the presses; while a delete still runs another group can be asked about; a hub that does not answer is said without a count; «no» deletes nothing', { twice, asked, gone: gone2 });
  const keys = [...read('src/lib/task-delete-words.js').matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]), lost = keys.filter((k) => !zh[k] || !ja[k]);
  ok(keys.length === 24 && lost.length === 0, `each of its ${keys.length} sentences and names stands in both dictionaries`, lost);
  const S = read('src/lib/sidebar-tasks.js'), D = read('src/lib/task-detail.js');
  ok(S.split('this._taskDelete(').length === 2 && S.includes('remove: (id) => this._taskDelete(id)') && !D.includes('_taskDelete(') && S.includes('this._askTaskDelete(t)') && D.includes('sidebar._askTaskDelete(task)'), 'a page deletes a group through the one question, from the card\'s menu and from its Details');
  const C = MU.groupRightsCount({ to: [{ door: 'channel-reach', resource: 'account:m' }, { door: 'channel-watch', resource: 'account:m#user' }, { door: 'channel-api', resource: 'm' }, { door: 'exit', resource: 'h:use' }, { door: 'exit', resource: 'h:run' }, { door: 'automation-key-use', resource: 'g' }, { door: 'automation-key-reach', resource: 'g' }, { door: 'channel-api', resource: 'mount:s3' }], codes: ['mail'] });
  ok(JSON.stringify(C) === '{"kinds":{"channels":1,"storage":1,"vault":1,"keys":1,"exits":1},"leftOut":0}', 'one place is counted once: an account\'s reach, notifications and API; a machine\'s two lists; a key\'s use and reach; a mounted storage is no channel', C);
}

console.log('⑫ what comes while a delete is on its way');
/** an append of the group's archived log is on its way: a delete waits for it, until land() */
const flying = (w, id = w.a) => { const q = { gid: id, month: '2026-12', ids: new Set(), flying: [{ id: 'P-1' }], flyingSince: Date.now() }; w.tg._archQ.set('a month', q); return () => { q.flying = null; w.tg._archiveWaitsCheck(); }; };
const MOVED = 'claude:conv-moved', LATE = 'claude:conv-late', LOOKS = "    this._refuseUnread('deleting a Task Group');\n    if (!this._state.tasks[id]) return;\n";
/** two pages press the same delete → what each is answered, and how often the grants record is asked for each half */
async function twice(T) {
  const w = await hub({ T }), ask = routesOf(w.tg), land = flying(w), answers = [], steps = [], real = w.grants.dropGroup; w.grants.dropGroup = (...x) => { steps.push(x[1]); return real(...x); };
  const both = [1, 2].map(() => ask('DELETE /api/tasks/:id', w.a).then((r) => answers.push(r.status))); for (let i = 0; i < 4; i++) await tick();
  const waits = !answers.length && !steps.length && stays(w); land(); await Promise.all(both); await settled(w);
  return { waits, answers, steps, codes: w.audit.length, after: (await ask('DELETE /api/tasks/:id', w.a)).status, left: namesIt(w.grants, w.a) };
}
/** two pages press the same delete, and the codes' list cannot be read any more when it runs → what each is answered */
async function twiceRefused(T) {
  const w = await hub({ T }), ask = routesOf(w.tg), land = flying(w), answers = []; for (let i = 0; i < 2; i++) ask('DELETE /api/tasks/:id', w.a).then((r) => answers.push(`${r.status} ${r.body.code}`));
  for (let i = 0; i < 4; i++) await tick(); if (answers.length) throw new Error('NOT FORMED: both presses wait for the archive\'s append');
  asFolder(path.join(w.dir, 'vault-grants.json')); land(); for (let i = 0; i < 8; i++) await tick(); return { answers, stands: stays(w) };
}
/** a group that holds nothing is deleted; while the delete waits it is given a machine and a code, left out of a profile, a conversation is put into it and another of its own moves to a new id */
async function meanwhile(T) {
  const w = await hub({ T }), c = w.tg.create({ title: 'Third crew', sessions: [LATE] }).id, C = { kind: 'group', id: c }, land = flying(w, c), file = path.join(w.dir, 'vault-grants.json'); let told = null;
  const over = removed(w.tg, c).then((e) => { told = e ? e.code || e.message : 'deleted'; });
  const put = w.grants.setMany([{ door: 'exit', resource: 'host-5:run', to: [C] }, { door: 'browser-profile', resource: 'pr-5', to: [{ kind: 'everyone' }], except: [C] }]), list = JSON.parse(fs.readFileSync(file, 'utf8'));
  list.grants.push({ id: 'tg-0123456789a9', entry: CODE, subject: `group:${c}`, at: 2, by: 'user', run: null }); fs.writeFileSync(file, JSON.stringify(list)); w.tg.bind(c, NEW); const moved = w.tg.rekeyConversation(LATE, MOVED).memberships;
  const all = [LATE, MOVED, NEW], into = () => all.filter((k) => factsOf(w.tg, { sessionKey: k }).groupIds.includes(c)), may = () => all.filter((k) => GM.admits(w.grants.rowsFor('exit', 'host-5:run'), factsOf(w.tg, { sessionKey: k })).ok);
  if (told !== null || !put.ok || moved !== 1 || into().length !== 2 || may().length !== 2 || w.codes.groupHolds(c).names.length !== 1) throw new Error(`NOT FORMED: a waiting delete, and what came meanwhile: ${JSON.stringify({ told, put: put.ok, moved, into: into(), may: may(), codes: w.codes.groupHolds(c) })}`);
  land(); await over; await settled(w); return { told, left: namesIt(w.grants, c), codes: w.codes.groupHolds(c).names, into: into(), may: may() };
}
/** between the removal and its landing: a dialog that was open gives the group a machine, a place leaves it out, a page puts a conversation into it, one of its own moves to a new id; then a new group under the same title */
async function between(T) {
  for (let tries = 0; tries < 3; tries++) {
    const w = await hub({ T }), A = { kind: 'group', id: w.a }; await removed(w.tg, w.a);
    const put = w.grants.setMany([{ door: 'exit', resource: 'host-5:run', to: [A] }, { door: 'browser-profile', resource: 'pr-5', to: [{ kind: 'everyone' }], except: [A] }]), moved = w.tg.rekeyConversation(OLD, MOVED).memberships; let bound = 'bound'; try { w.tg.bind(w.a, LATE); } catch (e) { bound = e.message; }
    if (!put.ok || !JSON.parse(fs.readFileSync(path.join(w.dir, 'task-groups.json'), 'utf8')).tasks[w.a]) throw new Error(`NOT FORMED: rows that name the group while its removal is not on disk: ${JSON.stringify(put).slice(0, 300)}`);
    await settled(w); const b = w.tg.create({ title: TITLE, sessions: [NEW] }).id; if (b.slice(0, 8) !== w.a.slice(0, 8)) continue;   // midnight between the two: once more
    return { bound, moved, left: namesIt(w.grants, w.a), may: [{ sessionKey: OLD }, { sessionKey: MOVED }, { sessionKey: LATE }, { sessionKey: BORN, initialGroupIds: [w.a] }, { sessionKey: NEW }].filter((x) => GM.admits(w.grants.rowsFor('exit', 'host-5:run'), factsOf(w.tg, x)).ok).map((x) => x.sessionKey) };
  }
  throw new Error('NOT FORMED: three midnights in a row');
}
/** the store's writer does not take the save of the removal (it throws) → what a start on this folder then holds of the group */
async function notTaken(T) {
  const w = await hub({ T }); w.tg._writerDep = { ...w.tg._writer(), dirty: () => { throw Object.assign(new Error('not taken'), { code: 'EVSNOTTAKEN' }); } }; await gone(w);
  const h = await hub({ dir: w.dir }); return { stands: h.tg.list().some((t) => t.id === w.a), leaves: leaves({ ...h, a: w.a }), given: namesIt(h.grants, w.a).filter((x) => x.endsWith(' to')).length, out: GM.admits(h.grants.rowsFor('browser-profile', 'pr-all'), factsOf(h.tg, { sessionKey: OLD })).code || null };
}
{
  const t = await twice(TG), m = await meanwhile(TG), b = await between(TG), s = await notTaken(TG);
  ok(t.waits && t.answers.join() === '200,200' && t.steps.join() === 'to,except' && t.codes === 2 && t.after === 404 && t.left.join() === KEPT_X, 'two pages press the same delete: one removal, each is answered once, each half is asked for once, each code is written down once; a press after it finds no group', t);
  const JOIN = '    if (waiting) { if (answer) waiting.push(answer); return { pending: true }; }\n', rt = await twice(M.load('src/task-groups.js', anchored(anchored(SRC, JOIN, '', 'a second press does not join'), LOOKS, LOOKS.split('\n')[0] + '\n', 'and nobody looks again'), 'twice'));
  ok(rt.waits && rt.steps.length > 2, 'RED (a second press that neither joins the first nor looks whether the group still stands): every half is asked for twice', rt);
  const tr = await twiceRefused(TG), one = await twiceRefused(M.load('src/task-groups.js', anchored(SRC, 'for (const ear of ears.splice(0))', 'for (const ear of err ? ears.splice(0, 1) : ears.splice(0))', 'the first press alone'), 'first-press-alone'));
  ok(tr.stands && tr.answers.join() === '503 TASK_RIGHTS_KEPT,503 TASK_RIGHTS_KEPT', 'the delete both wait for is refused: each press is answered with the refusal, the group stands', tr);
  ok(one.answers.length === 1, 'RED (a refusal said to the first press alone): the second page waits for ever', one);
  ok(m.told === 'deleted' && m.left.length === 0 && m.codes.length === 0 && m.into.length === 0 && m.may.length === 0, 'what the group was given, and where it was left out, while its delete waited goes with it; the conversation put into it and the one that moved to a new id are in no group and get nothing', m);
  const HELD = [['() => as(() => this._removeNow(id, by)), (err, v)', '((mine) => () => as(() => this._removeNow(id, { ...by, mine })))(this.rightsOf(id)), (err, v)'], ['const held = () => this.rightsOf(id), mine = held();', 'const held = () => by.mine || this.rightsOf(id), mine = held();']];
  const rm = await meanwhile(M.load('src/task-groups.js', HELD.reduce((x, [was, is]) => anchored(x, was, is, 'what it held at the press'), SRC), 'held-at-the-press'));
  ok(rm.codes.length === 1 && rm.left.join() === 'browser-profile pr-5 except', 'RED (a delete that goes by what the group held at the press): the code it was given meanwhile stands, and so does the place that left it out', rm);
  ok(b.bound === 'task not found' && b.moved === 0 && b.left.sort().join() === `exit host-5:run to,${KEPT_X}` && b.may.length === 0, 'a row that names the group after its removal admits nobody: not its old members, not one that was started in it, not a new group under its name; the place that left it out meanwhile lets go with the others; nobody can be put into it', b);
  const rb = await between(WAS);
  ok(rb.may.join() === `${BORN},${NEW}`, 'RED (the id as it was made before): the row admits the new group\'s member and the one that was started in the old group', rb);
  ok(s.stands && s.leaves === 3 && s.out === 'excepted' && s.given === 0, 'the writer did not take the removal: the group is back at the next start, and still left out where it was', s);
  const rs = await notTaken(M.load('src/task-groups.js', anchored(SRC, 'if ((!mine.ok || mine.except.length) && saved && saved.ok) require(', 'if (!mine.ok || mine.except.length) require(', 'a save taken as handed over'), 'taken-as-handed'));
  ok(rs.stands && rs.leaves === 0 && rs.out === null, 'RED (nobody asks whether the save was taken): the group is back at the next start and is let in where it was left out', rs);
}
report();
