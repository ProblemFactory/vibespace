#!/usr/bin/env node
// test-task-group-archived-out — AN ARCHIVED TASK GROUP STILL LEAVES ITS CONVERSATIONS OUT (row B-96a4, second unit; 主开发 r15860, lane bl-fleet).
// A person says «everyone but this group», at any door that takes one. The day the group is archived its conversations were let in, at every
// door, with no word: the one reader of a conversation's groups drops an archived group, and what is dropped can leave nobody out.
// THE LAW, one line a side. A group GIVES to a conversation when the group lives and a road up from a LIVING group of the conversation
// reaches it. It LEAVES OUT when a road up from ANY group of the conversation reaches it, archived ones too. (A group of the conversation is
// on its own road; a road runs through archived groups. So nobody is newly shut out: what a living group reached through an archived one, it
// still reaches.)
// FAST, in-process: the REAL group store and the REAL grants store over scratch folders, the model's one verdict.
//   ① a member of the group, the group left out: refused while it stands, refused once it is archived, at each door that takes a Task Group
//   ② the group above: a member of an archived group is still left out where its living parent is
//   ③ the archived group above: a member of a living group is still left out where its archived parent is
//   ④ an archived group gives nothing: what it was given admits nobody, at any door
//   ⑤ taken out of the archive: both as before
//   ⑥ every family of three groups: each set of parents, each set of archived ones, each set of groups the conversation is of, both sides of
//     the law against the two sentences above, written here a second time from the roads alone
//   ⑦ the three ways to be of a group (listed, started there, its folder) all leave out once it is archived
//   ⑧ a start changes nothing: the stores read again from the disk answer the same; and the DELETE of an archived group lets its conversations in,
//     as the delete of a living one does (主开发 r15860 (1)): that is the one road out beside «Except» and the membership
//   ⑨ what a group has no more as a group above it is taken away: only what nobody else gives it (row B-5418)
// Run: node scripts/test-task-group-archived-out.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratchDir('grouparchivedout');
const tick = () => new Promise((r) => setImmediate(r));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const TG = require(path.join(REPO, 'src/task-groups.js')), GS = require(path.join(REPO, 'src/server/grants-store.js')), GM = require(path.join(REPO, 'src/grant-model.js'));

/** every door of the model that takes a Task Group: two resources of its shape (the row that leaves the group out, the row it is given), and
 *  what an entry carries beside who */
const DOORS = [
  ['browser-profile', 'pr-out', 'pr-given', {}, 'open the browser profile'],
  ['automation-key-use', 'gr-out', 'gr-given', {}, 'use the automation key'],
  ['automation-key-reach', 'gr-out', 'gr-given', {}, 'be acted on by the automation key'],
  ['channel-reach', 'account:mail-1', 'account:mail-2', { level: 'visible', authority: 'send' }, 'read and send in the channel'],
  ['channel-watch', 'account:mail-1', 'account:mail-2', {}, 'be woken by the channel, billed'],
  ['channel-api', 'mail-1', 'mail-2', { tier: 'read' }, 'use the vendor\'s API'],
  ['exit', 'host-1:run', 'host-2:run', {}, 'run commands on the machine'],
  ['window', 'win-1', 'win-2', { origin: 'user' }, 'drive the shared window'],
  ['browser-login', 'https://example.com#*', 'https://example.org#*', {}, 'have the saved login filled'],
  ['vault-use', 'secrets:secret:abc1234567#secret', 'secrets:secret:def1234567#secret', { hosts: ['api.example.com'] }, 'use the secret with no card'],
  ['connection', 'cn-0123456789ab', 'cn-0123456789cd', {}, 'be served by the connection'],
];
const ME = 'claude:conv-member';

let n = 0;
/** THE SCENE: group P above group C, a conversation that is a member of C; at each door one row that admits the conversation by its own key
 *  and leaves group `out` out, and one that gives group C the same. */
function world(out) {
  const dir = path.join(ROOT, `d${++n}`); fs.mkdirSync(dir, { recursive: true });
  const grants = GS.create({ dataDir: dir }), tg = new TG.TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'home'), grants });
  tg._syncTaskMd = () => { };   // the mirror into a folder is not what is judged
  const P = tg.create({ title: 'All crews' }).id, C = tg.create({ title: 'Night crew', sessions: [ME], parents: [P] }).id;
  for (const [door, leaves, gives, more] of DOORS) {
    for (const [resource, row] of [[leaves, { to: [{ kind: 'conversation', key: ME, ...more }], except: [{ kind: 'group', id: out === 'P' ? P : C }] }], [gives, { to: [{ kind: 'group', id: C, ...more }] }]]) {
      const put = grants.set(door, resource, row); if (!put.ok) throw new Error(`NOT FORMED: ${door} ${resource} takes the row: ${put.code} ${put.error || ''}`);
    }
  }
  const w = { dir, tg, P, C, ...doorsOver(tg, grants) };
  if (w.leftOut() !== DOORS.length || w.letIn(true).length !== DOORS.length) throw new Error(`NOT FORMED: while the groups stand the conversation is left out at each door, and let in by what its group was given (${w.leftOut()}, ${w.letIn(true).length} of ${DOORS.length})`);
  return w;
}
/** what the conversation is to the doors, by the store's one reader → the doors that answer `code` ('ok' = let in) for its rows */
function doorsOver(tg, grants) {
  const facts = () => { const g = tg.grantGroupsOf(tg.memberIds({ sessionKey: ME })); return { conversationKeys: [ME], groupIds: g.ids, inheritedGroupIds: g.inherited }; };
  const asked = (given) => { const f = facts(); return DOORS.map(([door, leaves, gives]) => { const v = GM.admits(grants.rowsFor(door, given ? gives : leaves), f); return v.ok ? 'ok' : v.code; }); };
  const letIn = (given = false) => { const a = asked(given); return DOORS.filter((d, i) => a[i] === 'ok').map(([, , , , what]) => what); };
  const leftOut = () => asked(false).filter((c) => c === 'excepted').length;
  return { letIn, leftOut };
}
const known = [...DOORS.map(([d]) => d), 'group-visibility', 'vault-job', 'sign-in-place'].sort();   // the three that take no group's right: test-task-group-id-once says why
ok(JSON.stringify(known) === JSON.stringify([...GM.DOORS].sort()), 'the table names every door of the model', known);

for (const [no, out, archive, what] of [['①', 'C', 'C', 'its own group left out, and archived'], ['②', 'P', 'C', 'the group above left out, its own group archived'], ['③', 'P', 'P', 'the group above left out, and archived']]) {
  const w = world(out); w.tg.update(w[archive], { archived: true });
  if (!w.tg.list().find((t) => t.id === w[archive]).archived) throw new Error('NOT FORMED: the group is archived');
  const got = { letIn: w.letIn(), leftOut: w.leftOut() }, given = w.letIn(true);
  ok(got.letIn.length === 0 && got.leftOut === DOORS.length, `${no} ${what}: the conversation is left out at each of ${DOORS.length} doors, as while the group stood`, got);
  if (archive === 'C') ok(given.length === 0, `④ (${no}) what the archived group was given admits nobody, at any door`, given);
  else ok(given.length === DOORS.length, `④ (${no}) the living group under an archived one keeps what it was given itself`, given);
  w.tg.update(w[archive], { archived: false });
  ok(w.leftOut() === DOORS.length && w.letIn(true).length === DOORS.length, `⑤ (${no}) out of the archive again: left out, and given, as before`, { leftOut: w.leftOut(), given: w.letIn(true).length });
}

// ⑥ THE WHOLE SMALL WORLD. Three groups; `up` = the pairs (child, parent) that hold no circle: a child stands before its parent in the row
{
  const dir = path.join(ROOT, 'family'); fs.mkdirSync(dir, { recursive: true });
  const tg = new TG.TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'home'), grants: GS.create({ dataDir: dir }) }); tg._syncTaskMd = () => { };
  const PAIRS = [[0, 1], [0, 2], [1, 2]], bits = (m, k) => Array.from({ length: k }, (_, i) => !!(m & (1 << i)));
  const conv = (own) => `claude:conv-of-${own}`;
  const row = (to, except) => [{ door: 'exit', resource: 'host-1:run', to, except }];
  const wrong = [], seen = { asked: 0, gives: 0, only: 0, newlyShut: [] };
  for (let e = 0; e < 8; e++) {
    const up = PAIRS.filter((_, i) => bits(e, 3)[i]), ids = [];
    for (const g of [2, 1, 0]) ids[g] = tg.create({ title: `Family ${e} group ${g}`, parents: up.filter(([c]) => c === g).map(([, p]) => ids[p]), sessions: Array.from({ length: 8 }, (_, own) => own).filter((own) => own & (1 << g)).map(conv) }).id;
    /** the groups a road up from `from` reaches, `from` itself among them */
    const reach = (from) => { const got = new Set(from), road = [...from]; while (road.length) { const c = road.pop(); for (const [x, p] of up) if (x === c && !got.has(p)) { got.add(p); road.push(p); } } return got; };
    for (let a = 0; a < 8; a++) {
      const dead = bits(a, 3); for (const g of [0, 1, 2]) if (!!tg.get(ids[g]).archived !== dead[g]) tg.update(ids[g], { archived: dead[g] });
      for (let own = 0; own < 8; own++) {
        const mine = [0, 1, 2].filter((g) => own & (1 << g)), fromLiving = reach(mine.filter((g) => !dead[g])), fromAny = reach(mine);
        const got = tg.grantGroupsOf(tg.memberIds({ sessionKey: conv(own) })), f = { conversationKeys: [conv(own)], groupIds: got.ids, inheritedGroupIds: got.inherited };
        for (const g of [0, 1, 2]) {
          const gives = !dead[g] && fromLiving.has(g), leaves = fromAny.has(g);
          const said = { gives: GM.admits(row([{ kind: 'group', id: ids[g] }], []), f).ok, leaves: GM.admits(row([{ kind: 'everyone' }], [{ kind: 'group', id: ids[g] }]), f).code === 'excepted' };
          seen.asked++; if (gives) seen.gives++; if (leaves && !gives) seen.only++;
          if (gives && !said.gives) seen.newlyShut.push({ up, dead, mine, g });
          if (said.gives !== gives || said.leaves !== leaves) wrong.push({ up, dead, mine, g, want: { gives, leaves }, said });
        }
      }
    }
  }
  if (seen.asked !== 1536 || !seen.gives || !seen.only) throw new Error(`NOT FORMED: every family is asked, some groups give and some only leave out (${JSON.stringify(seen)})`);
  ok(wrong.length === 0, `⑥ ${seen.asked} asks over every family of three groups: who gives and who leaves out, as the law says (${seen.only} of them leave out and give nothing)`, wrong.slice(0, 6).concat(wrong.length > 6 ? [`and ${wrong.length - 6} more`] : []));
  ok(seen.newlyShut.length === 0, '⑥ nobody is newly shut out: what a living group of the conversation reaches still gives, through an archived one too', seen.newlyShut.slice(0, 6));
}

// ⑦ THREE WAYS TO BE OF A GROUP
{
  const dir = path.join(ROOT, 'ways'), work = path.join(dir, 'work'); fs.mkdirSync(work, { recursive: true });
  const tg = new TG.TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'home'), grants: GS.create({ dataDir: dir }) }); tg._syncTaskMd = () => { };
  const G = tg.create({ title: 'Day crew', sessions: [ME], folders: [work] }).id;
  const WAYS = [['listed there', { sessionKey: ME }], ['started there', { sessionKey: 'claude:conv-started', initialGroupIds: [G] }], ['working in its folder', { sessionKey: 'claude:conv-folder', cwd: work, realCwd: work }]];
  const asked = (args) => { const g = tg.grantGroupsOf(tg.memberIds(args)), v = GM.admits([{ door: 'exit', resource: 'host-1:run', to: [{ kind: 'everyone' }], except: [{ kind: 'group', id: G }] }], { conversationKeys: [args.sessionKey], groupIds: g.ids, inheritedGroupIds: g.inherited }); return v.ok ? 'let in' : v.code; }, leaves = (args) => asked(args) === 'excepted', STRANGER = { sessionKey: 'claude:conv-stranger', cwd: dir, realCwd: dir };
  const none = WAYS.filter(([, a]) => !leaves(a)).map(([w]) => w); if (none.length) throw new Error(`NOT FORMED: while the group stands each way makes a conversation of the group (${none.join(', ')})`);
  if (asked(STRANGER) !== 'let in') throw new Error('NOT FORMED: a conversation of no group is not left out');
  tg.update(G, { archived: true });
  ok(WAYS.every(([, a]) => leaves(a)), '⑦ archived, the group still leaves out who is listed there, who was started there and who works in its folder', WAYS.filter(([, a]) => !leaves(a)).map(([w]) => `let in: ${w}`));
  ok(asked(STRANGER) === 'let in', '⑦ …and nobody else: a conversation of no group is let in', asked(STRANGER));
  tg.unbind(G, ME);
  ok(asked({ sessionKey: ME }) === 'let in', '⑦ taken out of the archived group: let in', asked({ sessionKey: ME }));
}

// ⑧ A START, AND THE DELETE
{
  const w = world('C'); w.tg.update(w.C, { archived: true }); w.tg._writer().flushSync([w.tg._file]);
  const grants = GS.create({ dataDir: w.dir }), tg = new TG.TaskGroupManager({ dataDir: w.dir, homeDir: path.join(ROOT, 'home'), grants }); tg._syncTaskMd = () => { };
  const then = doorsOver(tg, grants), kept = tg.list().find((t) => t.id === w.C);
  if (!kept || !kept.archived) throw new Error('NOT FORMED: the archived group is on the disk, and is read again as archived');
  ok(then.leftOut() === DOORS.length && then.letIn(true).length === 0, '⑧ after a start: left out at each door, and nothing of what the group was given', { leftOut: then.leftOut(), given: then.letIn(true) });
  tg.setCodes({ groupHolds: () => ({ ok: true, names: [] }) });   // a codes' list that is open and holds nothing for the group
  await new Promise((done) => { try { tg.remove(w.C, { answer: done }); } catch (e) { done(e); } }); const landed = await tg.persisted(); for (let i = 0; i < 4; i++) await tick();
  if (landed !== true || tg.list().some((t) => t.id === w.C)) throw new Error('NOT FORMED: the archived group is deleted, on the disk too');
  ok(then.letIn().length === DOORS.length && then.letIn(true).length === 0, '⑧ the archived group is deleted: its conversation is let in where the group alone was left out, and has nothing of what the group was given', { letIn: then.letIn().length, given: then.letIn(true) });
  // what the question before a delete counts: an archived group's own rights reach no group under it
  const G = tg.create({ title: 'Given crew' }).id; tg.create({ title: 'Under it', parents: [G] }); const put = grants.set('exit', 'host-3:run', { to: [{ kind: 'group', id: G }], except: [] }); if (!put.ok) throw new Error(`NOT FORMED: the group is given something: ${put.code}`);
  const lives = tg.deleteFactsOf(G); tg.update(G, { archived: true }); const shelved = tg.deleteFactsOf(G);
  ok(lives.ok && lives.children === 1 && shelved.ok && shelved.children === 0 && shelved.to.length === 1, '⑧ the question before a delete: the child group loses what a living group was given, and nothing of an archived one\'s', { lives: lives.children, shelved: shelved.children });
}
// ⑨ WHAT A GROUP HAS NO MORE, as one above it is taken away (row B-5418: the count behind the one line the page says, src/task-groups.js reachOf, src/may-use-model.js reachLost)
{
  const MU = require(path.join(REPO, 'src/may-use-model.js')), MK = mutantCopies('grouparchivedout', REPO), dir = path.join(ROOT, 'above'); fs.mkdirSync(dir, { recursive: true });
  const grants = GS.create({ dataDir: dir }), tg = new TG.TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'home'), grants }); tg._syncTaskMd = () => { };
  const file = (name) => { const f = path.join(dir, name); fs.writeFileSync(f, 'x'); return f; }, f1 = file('one.md'), f2 = file('two.md'), row = (p) => ({ path: p, children: true });
  const G0 = tg.create({ title: 'Above' }).id, A = tg.create({ title: 'Harbour', objective: 'Say it plainly.', parents: [G0] }).id, B = tg.create({ title: 'Quay' }).id, C = tg.create({ title: 'Crew', parents: [A, B] }).id;
  tg.update(A, { ctx: [row(f1), row(f2)] }); tg.update(B, { ctx: [row(f2)] });
  const give = (door, res, ids, except = []) => { const r = grants.set(door, res, { to: ids.length ? ids.map((id) => ({ kind: 'group', id })) : [{ kind: 'everyone' }], except: except.map((id) => ({ kind: 'group', id })) }); if (!r.ok) throw new Error(`NOT FORMED: ${door} ${res}: ${r.code} ${r.error || ''}`); };
  give('exit', 'host-1:run', [A, B]); give('exit', 'host-2:run', [A]); give('exit', 'host-3:run', [A, C]); give('browser-profile', 'pr-top', [G0]); give('exit', 'host-4:run', [], [A]);
  const both = tg.reachOf(C); tg.update(C, { parents: [B] }); const one = tg.reachOf(C), lost = MU.reachLost(both, one); tg.update(C, { parents: [A, B] }); const again = MU.reachLost(one, tg.reachOf(C)); tg.update(A, { archived: true }); const away = tg.reachOf(C); tg.update(C, { parents: [B] }); const awayLost = MU.reachLost(away, tg.reachOf(C));
  const J = JSON.stringify, want = { rows: 1, rules: 1, kinds: { exits: 1, browser: 1 }, letIn: 1 }, eq = (x, y) => J(Object.entries(x.kinds || {}).sort()) === J(Object.entries(y.kinds || {}).sort()) && ['rows', 'rules', 'letIn'].every((k) => x[k] === y[k]);
  ok(eq(lost, want), '⑨ taken away, a group above takes along what it alone gave: its own rights and those of the group above it, its rules, one line of material; what the other group gives too, and what the group has by itself, stays and is not counted; and one place that left that group out may let its conversations in', { lost, want });
  ok(eq(again, { rows: 0, rules: 0, kinds: {}, letIn: 0 }), '⑨ put back, nothing is missing', again);
  ok(eq(awayLost, { rows: 0, rules: 0, kinds: { browser: 1 }, letIn: 1 }), '⑨ an archived one gives nothing itself: what goes with it is what came through it, and the place that left it out', awayLost);
  const RED = require(MK.write('src/may-use-model.js', anchored(anchored(fs.readFileSync(path.join(REPO, 'src/may-use-model.js'), 'utf8'), '.filter(([k]) => !b.has(k))', '', 'all-it-ever-gave'), '.filter((k) => !now.rows.has(k))', '', 'all-it-ever-gave'), 'all-it-ever-gave')).reachLost(both, one); ok(RED.rows === 2 && RED.kinds.exits === 3, '⑨ RED (what it still has is counted too): three machines are said to be lost, and two of them are not', RED);
}

report();
