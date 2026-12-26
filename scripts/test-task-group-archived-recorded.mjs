#!/usr/bin/env node
// test-task-group-archived-recorded — AN ARCHIVED TASK GROUP IN A LIST THAT WAS WRITTEN DOWN EARLIER, AND ONE STILL BEING READ (row B-96a4,
// second unit; 主开发 r15950, r15955; lane bl-fleet). test-task-group-archived-doors asks each door for a conversation that runs: its groups
// are read at the ask. Here the groups were taken earlier and kept: a stopped conversation's draft, a word waiting for its next turn, a call
// of a vendor's API waiting for a person, a call allowed for good, a question on a card, the groups picked for a new conversation. THE LAW:
// each recorded OWN group is decided by the store at the judgment (living, archived, gone), and the road above it is walked again then.
// FAST, in-process: the real group store and grants store, the real engines. No port, no program, no vendor.
//   ① one archived group whose folder is not read yet: a row that leaves out THAT group, or one above it, is refused as not known yet; every
//     other row is judged as if it were not there; the living answer has no word of it; the read decides it and is heard; a door that waits
//     for a first read waits for this one. A folder that never answers holds back only who works where it could lead, on a storage mount or
//     behind one whose door is shut too, and in a group of many such rows. A list written down with that word is decided anew for its
//     conversation, also when the group lives again. The folders a row could mean, kept to who asks: over every table of three rows
//   ② a file whose group id holds the model's sign is HELD by name: nothing is written over it, the notice names the id, the file put right reads
//   ③ the two doors that take a group from outside refuse such an id by name, and the rest of that import goes on
//   ④ the store's one answer over a recorded list: living, archived, gone, a road above it that a parent left, a read that throws
//   ⑤ the six recorded shapes, each by its own engine: recorded and archived after, recorded and taken out of the archive after; what the
//     engines do and say while one group is still being read, or a running conversation's groups are: an «always allow» stays while the row
//     that waits would keep it, and ends when that row is lowered; a card's refusal says whether another press can know more; a refusal by
//     another cause keeps its own word, no page and no agent is handed a mark; an answer on a card writes no archived group into a key's reach;
//     a word that waits for a conversation that runs is kept until the read lands; one of an archived group is not told that a proposal is there
//   ⑥ a list over its bound is kept as «not known», never cut to one that lets in
//   ⑦ the hub hands each of these engines that one reader
//   ⑧ the page: the New Session form's two lists of the picked groups are the store's, over every family of three groups; the sentence under a
//     grant that leaves a conversation out names the archived group and where it is lifted, in the three languages; the picker's two names
//   ⑨ the way back: a list written down here, judged by two older models: the mark is a group they do not know
// Run: node scripts/test-task-group-archived-recorded.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';
import { onDisk } from './automation-keys-world.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker({ whole: true });
const ROOT = scratchDir('grouparchivedkept');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const src = (f) => require(path.join(REPO, 'src', f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sub = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const TG = src('task-groups.js'), GS = src('server/grants-store.js'), GM = src('grant-model.js');
const quiet = { log() { }, info() { }, warn() { }, error() { } };
const M = mutantCopies('archived-kept', REPO);
let n = 0;
const store = (dir = sub(`s${++n}`), more = {}, T = TG) => { const tg = new T.TaskGroupManager({ dataDir: dir, homeDir: sub('home'), grants: GS.create({ memory: true }), ...more }); tg._syncTaskMd = () => { }; tg.setCodes({ groupHolds: () => ({ ok: true, names: [] }) }); return tg; };   // the mirror into a folder is not what is judged; nobody was given a two-step code
const g = (id) => ({ kind: 'group', id }), everyone = { kind: 'everyone' };
const ask = (row, at, key = 'claude:conv-x') => { const v = GM.admits([{ door: 'exit', resource: 'host-1:run', to: [], except: [], ...row }], { conversationKeys: [key], groupIds: at.ids, inheritedGroupIds: at.inherited }); return v.ok ? 'in' : v.code; };

// ── ① STILL BEING READ ───────────────────────────────────────────────────────
const settle = async (tg) => { for (let k = 0; k < 12; k++) { await tg._mfacts.settled(); await new Promise((r) => setImmediate(() => setImmediate(r))); if (!tg._mfacts.busy() && !tg._mmTimer) break; } };
/** the scene: `work` is the folder of group Read, whose parent is Up; the conversation works in a link to it, so only a read of the disk says
 *  that it is of the group. Both archived; Other is archived too, and has no folder: nothing that is read could make the conversation its own */
const scene = async (T) => {
  const base = sub(`read${++n}`), work = path.join(base, 'work'), link = path.join(base, 'link'); fs.mkdirSync(work); fs.symlinkSync(work, link);
  let heard = 0; fs.mkdirSync(path.join(base, 'data')); const tg = store(path.join(base, 'data'), { onChange: () => { heard++; } }, T);
  const Up = tg.create({ title: 'Up' }).id, Read = tg.create({ title: 'Read', folders: [work], parents: [Up] }).id, Other = tg.create({ title: 'Other', parents: [] }).id;
  for (const id of [Up, Read, Other]) tg.update(id, { archived: true });
  const args = { sessionKey: 'claude:conv-x', cwd: link }, now = () => tg.grantGroupsOf(tg.memberIds(args));
  return { tg, Up, Read, Other, args, now, heard: () => heard };
};
{
  const s = await scene();
  const was = s.heard(), first = s.now(), living = s.tg.groupsForSession(s.args), list = s.tg.memberIds(s.args);
  if (!GM.stillReading(first.ids)) throw new Error(`NOT FORMED: at the first ask the group's folder is not read yet (${JSON.stringify(first)})`);
  const said = { read: ask({ to: [everyone], except: [g(s.Read)] }, first), above: ask({ to: [everyone], except: [g(s.Up)] }, first), other: ask({ to: [everyone], except: [g(s.Other)] }, first), none: ask({ to: [everyone] }, first), given: ask({ to: [g(s.Read)] }, first) };
  ok(said.read === 'groups_unreadable' && said.above === 'groups_unreadable', '① a row that leaves out the group still being read, or the group above it, is refused as not known yet', said);
  ok(said.other === 'in' && said.none === 'in' && said.given === 'not_granted', '① a row that leaves out another group, and one that leaves out none, are judged as if it were not there; it gives nothing', said);
  ok(living.length === 0 && !living.unread && !list.unread && GM.stillReading([...list]), '① the living answer has no word of it: nobody waits for an archived group\'s folder', { living: living.length, unread: [living.unread, list.unread] });
  ok(s.tg.grantGroupsOf(first.ids, 'conv-x').again === true && s.tg.grantGroupsOf(first.ids).again === undefined, '① the store says whether the next ask can know more: for the conversation it was asked about, never for nobody named');
  await settle(s.tg);
  const after = s.now(), then = { read: ask({ to: [everyone], except: [g(s.Read)] }, after), above: ask({ to: [everyone], except: [g(s.Up)] }, after), other: ask({ to: [everyone], except: [g(s.Other)] }, after) };
  ok(!GM.stillReading(after.ids) && then.read === 'excepted' && then.above === 'excepted' && then.other === 'in' && s.heard() > was, '① the folder read: the store says so to whoever waited; the conversation is of the group, and left out through it and through the group above', { after, then, heard: s.heard() - was });
  const beside = { sessionKey: 'claude:conv-y', cwd: ROOT }, outside = () => ask({ to: [everyone], except: [g(s.Read)] }, s.tg.grantGroupsOf(s.tg.memberIds(beside)), 'claude:conv-y'), out1 = outside(); await settle(s.tg); const out2 = outside();
  ok(out1 === 'groups_unreadable' && out2 === 'in', '① a conversation of another folder: not known until its own folder is read (it may be a link), then let in', { out1, out2 });
  const BLIND = M.load('src/task-groups.js', anchored(text('src/task-groups.js'), 'const reading = this._archivedReading(a, out);', 'const reading = [];', 'the reading mark is not made'), 'no-reading-mark'), b = await scene(BLIND), at0 = b.now();
  ok(ask({ to: [everyone], except: [g(b.Read)] }, at0) === 'in', '① RED (no mark while the folder is read): the conversation is let in where its archived group is left out, for as long as the read takes', at0);
}

{
  // …a door that waits for a first read waits for this one too; and the list written down before the read is decided anew
  const s = await scene(), kept = s.now(), wait = s.tg.membershipRead(s.args); const waited = !!wait; await wait; const answer = ask({ to: [everyone], except: [g(s.Read)] }, s.now()); await settle(s.tg);
  const by = (who) => { const at = s.tg.grantGroupsOf(kept.ids, who); return { ids: at.ids, inherited: at.inherited, read: ask({ to: [everyone], except: [g(s.Read)] }, at), other: ask({ to: [everyone], except: [g(s.Other)] }, at) }; };
  ok(waited && answer === 'excepted', '① a door that waits for the first read of a folder waits for an archived group\'s too, and its first answer is the decided one', { waited, answer });
  const mine = by('conv-x'), named = by('claude:conv-x'), nobody = by(null), stranger = by('conv-z');
  ok(mine.read === 'excepted' && named.read === 'excepted' && mine.ids.every((x) => !GM.stillReading([x])), '① the list written down while the folder was read, judged for its conversation now: left out, no word of a read', { mine, named });
  ok(nobody.read === 'groups_unreadable' && stranger.read === 'groups_unreadable' && nobody.other === 'in', '① …for nobody named, or a conversation the store was never asked about: not known, never a guess; another row is judged as ever', { nobody, stranger });
  s.tg.update(s.Read, { archived: false }); const lives = by('conv-x'); s.tg.update(s.Read, { archived: true });
  ok(lives.ids.join() === s.Read && lives.read === 'excepted', '① …the group out of the archive since: the conversation is of it, as a list taken now says', lives);
  const away = { sessionKey: 'claude:conv-w', cwd: sub('elsewhere') }, first = s.tg.memberIds(away); if (!GM.stillReading(first)) throw new Error('NOT FORMED: the folder of the other conversation is not read yet');
  await settle(s.tg); const gone = s.tg.grantGroupsOf(first, 'conv-w');
  ok(gone.ids.length === 0 && gone.inherited.length === 0, '① …a conversation the read found outside: the group is gone from its list', gone);
  const DEAF = M.load('src/task-groups.js', anchored(text('src/task-groups.js'), 'const archived = rowsOnly ? [] : this._archivedReading(args);', 'const archived = [];', 'the wait does not know the archived ones'), 'no-archived-wait'), d = await scene(DEAF);
  ok(d.tg.membershipRead(d.args) === null, '① RED (the wait asks the living groups alone): nobody waits, and the first command of a conversation is refused as not known yet');
  const DULL = M.load('src/task-groups.js', anchored(text('src/task-groups.js'), 'const waited = this._readingNow(held(handed.reading), who);', 'const waited = { living: [], out: [], reading: held(handed.reading) };', 'a recorded word is never decided anew'), 'no-second-ask'), r = await scene(DULL), was = r.now(); await settle(r.tg);
  ok(ask({ to: [everyone], except: [g(r.Read)] }, r.tg.grantGroupsOf(was.ids, 'conv-x')) === 'groups_unreadable', '① RED (as it was written down): not known for good, long after the read');
}
{
  // A FOLDER THAT NEVER ANSWERS. The archived group finds conversations in `crew`, a folder named by its last part: it could be home's, or the one in the notes' folder
  const SP = src('storage-path.js'), stalled = { call: (op, p) => (op === 'realpath' ? Promise.resolve({ path: p.path }) : new Promise(() => { })) };
  const far = async (T, onStorage = false, more = []) => {
    const base = sub(`far${++n}`), notes = path.join(base, 'notes'), inside = path.join(notes, 'crew', 'x'), home = path.join(ROOT, 'home', 'crew'), outside = path.join(base, 'elsewhere'); for (const d of [inside, home, outside, path.join(base, 'data')]) fs.mkdirSync(d, { recursive: true });
    if (onStorage) SP.setRoots([notes, path.join(ROOT, 'home'), base].map((root) => ({ root, kind: 'storage', name: 'placed' })));   // every folder the row could mean
    try {
      const tg = store(path.join(base, 'data'), { mirrorFs: () => stalled }, T), Far = tg.create({ title: 'Far', ctx: [{ path: notes, tags: ['notes'] }, ...['crew', ...more].map((p) => ({ path: p, tags: ['discover'] }))] }).id, Other = tg.create({ title: 'Other', folders: [path.join(base, 'other')] }).id;
      for (const id of [Far, Other]) tg.update(id, { archived: true });
      const at = async (cwd) => { const a = { sessionKey: `claude:conv-${path.basename(cwd)}`, cwd, ...(onStorage ? { realCwd: cwd } : {}) }; tg.memberIds(a); for (let k = 0; k < 6; k++) await new Promise((r) => setImmediate(r)); const now = tg.grantGroupsOf(tg.memberIds(a)); return { ids: now.ids, far: ask({ to: [everyone], except: [g(Far)] }, now), other: ask({ to: [everyone], except: [g(Other)] }, now), given: ask({ to: [everyone] }, now), waits: !!tg.membershipRead(a) }; };
      return { inside: await at(inside), home: await at(home), outside: await at(outside) };
    } finally { if (onStorage) SP.setRoots([]); }
  };
  const a = await far(), b = await far(undefined, true), could = (x) => x.far === 'groups_unreadable' && x.other === 'in' && x.given === 'in';
  ok(could(a.inside) && could(a.home), '① a folder that never answers: whoever works where it could lead is refused, by the row that leaves out that group alone', a);
  ok(a.outside.far === 'in' && a.outside.other === 'in' && a.outside.ids.length === 0 && !a.outside.waits, '① …and nobody else, for as long as it does not answer: a conversation of another folder is let in, and waits for nothing', a.outside);
  ok(could(b.inside) && b.outside.far === 'in', '① the same for a folder on a storage mount that does not answer: not known, never let in as «not of it»', b);
  const WIDE = M.load('src/task-groups.js', anchored(text('src/task-groups.js'), 'const may = own ? [cwd] : this._unreadFolders(g.t, cwds, this._doubtRes(g.t)) || [cwd];', 'const may = own || this._readingRows(g.t, this._doubtRes(g.t)).length ? [cwd] : [];', 'one folder unread counts for every conversation'), 'unbounded-mark'), w = await far(WIDE);
  ok(w.outside.far === 'groups_unreadable', '① RED (one unread folder counts for everybody): a conversation that has nothing to do with the group is shut out, for good', w.outside);
  // each such row can lead into any folder an earlier one could mean: thirty of them could mean a thousand million, and only the asker's count
  const thirty = Array.from({ length: 30 }, (_, i) => `part${i}`), m = await far(undefined, false, thirty);
  ok(could(m.inside) && could(m.home) && m.outside.far === 'in' && m.outside.other === 'in', '① a group of thirty-one such rows: still only who works where one could lead', m);
  // …and rows that lead back out (`../x`), after sixteen that each could stand in any folder before it
  const back = await far(undefined, false, [...thirty.slice(0, 16), ...Array.from({ length: 4 }, (_, i) => `../up${i}`)]);
  ok(could(back.inside) && could(back.home) && back.outside.far === 'in' && back.outside.other === 'in', '① …and one whose last rows lead back out of those folders: the same', back);
}
{
  // A MOUNT WHOSE DOOR IS SHUT: nothing behind it is read, and the living answer passes over it. `gang` could be home's, or the one in the notes' folder on it
  const DOOR = src('mount-door.js'), shut = async (T) => {
    const base = sub(`shut${++n}`), notes = path.join(base, 'notes'), inside = path.join(notes, 'gang', 'x'), outside = path.join(base, 'elsewhere'), home = path.join(ROOT, 'home', 'gang', 'y'); for (const d of [inside, outside, home, path.join(base, 'data')]) fs.mkdirSync(d, { recursive: true });
    const tg = store(path.join(base, 'data'), {}, T), Far = tg.create({ title: 'Far', ctx: [{ path: notes, tags: ['notes'] }, { path: 'gang', tags: ['discover'] }] }).id;
    // two whose folder no shut door has a say in: `gang` in the open folder just before it (the first row alone is behind the mount), and the folder the mount hangs on
    const open = path.join(base, 'open'), inOpen = path.join(open, 'gang', 'z'); fs.mkdirSync(inOpen, { recursive: true });
    const Near = tg.create({ title: 'Near', ctx: [{ path: path.join(notes, 'deep'), tags: ['notes'] }, { path: open, tags: ['notes'] }, { path: 'gang', tags: ['discover'] }] }).id, Hung = tg.create({ title: 'Hung', ctx: [{ path: base, tags: ['notes'] }, { path: 'notes', tags: ['discover'] }] }).id;
    const Else = tg.create({ title: 'Else', folders: [path.join(base, 'other')] }).id;
    DOOR.register({ pathBlocked: (p) => (p === notes || p.startsWith(notes + path.sep) ? notes : false) });
    try {
      for (const id of [Far, Near, Hung]) tg.update(id, { archived: true });
      const asked = (cwd) => ({ sessionKey: `claude:conv-${path.basename(cwd)}`, cwd }), listOf = async (cwd) => { tg.memberIds(asked(cwd)); await settle(tg); return tg.memberIds(asked(cwd)); }, but = (ids, who, id = Far) => ask({ to: [everyone], except: [g(id)] }, tg.grantGroupsOf(ids, who), `claude:${who}`);
      const kept = await listOf(inside), archived = but(kept, 'conv-x'), beside = but(await listOf(outside), 'conv-elsewhere'), there = but(await listOf(home), 'conv-y'), near = but(await listOf(inOpen), 'conv-z', Near), hung = but(kept, 'conv-x', Hung);
      tg.update(Far, { archived: false }); const today = tg.memberIds(asked(inside));   // …and a list taken now, the group living (主开发 r16057)
      return { archived, beside, there, near, hung, lives: but(kept, 'conv-x'), living: tg.groupsForSession(asked(inside)).length, today: but(today, 'conv-x'), whole: !today.unread, away: but(await listOf(outside), 'conv-elsewhere'), rest: but(today, 'conv-x', Else) };
    } finally { DOOR.register(null); }
  };
  const TGS = text('src/task-groups.js'), a = await shut();
  ok(a.archived === 'groups_unreadable' && a.beside === 'in', '① a mount whose door is shut: a conversation that works behind it is not known for the group that could find it there, one beside it is let in', a);
  ok(a.there === 'groups_unreadable', '① …and one that works in the folder of that name at home: the row means that one only if the mount has none, so nothing it holds ends on a guess', a);
  ok(a.near === 'excepted' && a.hung === 'excepted', '① …left out, as a thing that is known, where the shut door has no say: the row found its folder in the open one just before it; the row is the very folder the mount hangs on', a);
  const WIDE = await shut(M.load('src/task-groups.js', anchored(TGS, 'this._memberUnderInclude(list, wide, true);', 'this._memberUnderInclude(list, wide);', 'a shut first row has a say in every row'), 'first-has-a-say'));
  ok(WIDE.near === 'groups_unreadable', '① RED (a shut row above has a say in every row): a certain member is «not known yet», for as long as the mount is down', WIDE);
  const HANGS = await shut(M.load('src/task-groups.js', anchored(TGS, "k !== 'blocked' ? k : DOOR.blocked(a) === a ? 'dir' : 'reading'", "k !== 'blocked' ? k : 'reading'", 'the folder a mount hangs on is behind it'), 'hangs-on'));
  ok(HANGS.hung === 'groups_unreadable', '① RED (the folder the mount hangs on taken for one behind it): the same', HANGS);
  ok(a.lives === 'groups_unreadable' && a.living === 0, '① …the group out of the archive while the door is shut: the list written down stays not known; the living answer finds nobody there, as it always did', a);
  ok(a.today === 'groups_unreadable' && a.whole, '① …and so is a list taken now: a living group behind that door is «still being read» by its name, whatever the living answer says of the list as a whole', a);
  ok(a.away === 'in' && a.rest === 'in', '① …for whoever works where it could lead, and for the rows that leave THAT group out; nobody and nothing else is held back', a);
  const PASS = await shut(M.load('src/task-groups.js', anchored(TGS, 'this._unreadFolders(g.t, cwds, this._doubtRes(g.t))', 'this._unreadFolders(g.t, cwds, this._memberRes(g.t))', 'a shut door is a no'), 'shut-is-no'));
  ok(PASS.archived === 'in', '① RED (a shut door read as «not there»): the conversation is let in where its group is left out', PASS);
  const GUESS = await shut(M.load('src/task-groups.js', anchored(TGS, '|| !this._sureOf(t, a)', '', 'what stands in for the shut mount is taken for the row\'s folder'), 'guess'));
  ok(GUESS.there === 'excepted', '① RED (the answer beside a shut door taken as sure): «it is of that group», which ends what the conversation holds', GUESS);
  const FORGET = await shut(M.load('src/task-groups.js', anchored(TGS, '...this.livingMarks(args, gs), ...this.archivedMarks(args)', '...this.archivedMarks(args)', 'a living group is asked by its living answer alone'), 'lives-is-no'));
  ok(FORGET.archived === 'groups_unreadable' && FORGET.lives === 'in' && FORGET.today === 'in', '① RED (a living group asked by its living answer alone): out of the archive it stops leaving out, in the list written down and in one taken now', FORGET);
}
{
  // THE FOLDERS A RELATIVE ROW COULD MEAN, asked for one folder: every folder it could mean, listed by the rule alone (a base is home, any rooted row, or
  // what an earlier row could leave behind: its folder, or its parent when it is a file), and kept to those the folder rule finds the asker in
  const TC = src('task-context.js'), TM = src('task-membership.js'), home = '/h/me', PATHS = ['/', '/n', '/n/a/b', 'a', 'a/b', 'b/./c', '..', '../a', '../../b', 'a/../..'], ASKED = ['/n/a/b/c', '/h/me/a', '/h/x', '/n/a', '/n/b/c/d', '/h', '/'], rowsOf = (paths) => paths.map((p) => ({ path: p, tags: ['discover'] }));
  const holds = (f, at) => TM.insideFolder(at, { path: f, recursive: true }), sorted = (l) => JSON.stringify([...(l || [])].sort());
  const whole = (paths) => { const out = {}, left = new Set([home, ...paths.filter((p) => p[0] === '/')]); paths.forEach((p, i) => { const own = p[0] === '/' ? [p] : [...new Set([...left].map((b) => path.posix.normalize(`${b}/${p}`)))]; if (p[0] !== '/') out[i] = own; for (const c of own) { left.add(c); left.add(path.posix.dirname(c)); } }); return out; };
  const tables = PATHS.flatMap((a) => [[a], ...PATHS.flatMap((b) => [[a, b], ...PATHS.map((c) => [a, b, c])])]), wanted = tables.map(whole);
  const wrongOf = (N) => { const wrong = []; tables.forEach((t, k) => { for (const at of ASKED) { const near = N.relativeCandidates(rowsOf(t), { home, near: [at] }); for (const i of Object.keys(wanted[k])) if (sorted(near[i]) !== sorted(wanted[k][i].filter((f) => holds(f, at)))) wrong.push([t, i, at]); } }); return wrong; };
  const wrong = wrongOf(TC); ok(tables.length === 1110 && wrong.length === 0, `① the folders a row could mean that hold the one who asks: the ones of the whole list, over ${tables.length} tables and ${ASKED.length} folders`, wrong.slice(0, 5));
  const TCS = text('src/task-context.js'), cut = (from, to, why, tag) => wrongOf(M.load('src/task-context.js', anchored(TCS, from, to, why), tag)).length;
  const reds = { file: cut('[ups, ups + 1].some(', '[ups].some(', 'an earlier row is always a folder', 'no-file'), climb: cut('s.ups + n - s.own.length', 's.ups', 'the parts a later row takes away are forgotten', 'no-climb'), root: cut('return (i) => asked.map((_, k) => k + 1)', 'return (i) => [0, ...asked.map((_, k) => k + 1)]', 'the top folder holds everybody', 'root-holds') };
  ok(Object.values(reds).every((n) => n > 0), '① RED (an earlier row never a file; a later «..» forgotten; the top folder taken for one that holds somebody): each is another answer', reds);
  const forty = rowsOf(Array.from({ length: 40 }, (_, i) => `p${i}`)), one = TC.relativeCandidates(forty, { home, near: ['/h/me/p7/x'] }), two = TC.relativeCandidates(forty, { home, near: ['/h/me/p7/x', '/h/me/p9'] }); let e = null; try { TC.relativeCandidates(forty, { home }); } catch (x) { e = x; }
  ok(sorted(one[7]) === '["/h/me/p7"]' && Object.values(one).flat().length === 1 && Object.values(two).flat().length === 2 && !!e, '① forty such rows: one folder for the one who asks, each asker its own; nobody named is an error, never «no folder»', { one: one[7], two: [two[7], two[9]], error: e && e.message });
  // what a table costs, counted: the last of twelve rows ends as the asked folder does, and nothing leads there, so every road is walked
  const twelve = rowsOf([...Array.from({ length: 4 }, (_, i) => [`p${i}`, `q${i}`, `../r${i}`]).flat().slice(0, 11), 'last']), asks = (source, tag) => { const N = M.load('src/task-context.js', anchored(source, 'known.set(key, yes);', 'known.set(key, yes); module.exports.asks = (module.exports.asks || 0) + 1;', 'the questions are counted'), tag), got = N.relativeCandidates(twelve, { home, near: ['/n/last/z'] }); return { asks: N.asks, found: got[11].length }; };
  const once = asks(TCS, 'counted'), every = asks(anchored(TCS, 'if (known.has(key)) return known.get(key);', '', 'an answer is not kept'), 'uncounted');
  ok(once.found === 0 && once.asks <= 12 * 2 * 11 && every.found === 0 && every.asks > 1000, '① twelve such rows: each question is answered once; RED (no answer kept): the roads double at every row', { once, every });
}

// ── ② HELD AT THE LOAD ───────────────────────────────────────────────────────
{
  const dir = sub('held'), first = store(dir), A = first.create({ title: 'Kept' }).id, file = first._file; first._writer().flushSync([file]);
  if (!fs.existsSync(file)) throw new Error('NOT FORMED: the group store wrote its file');
  const signed = GM.markOut(A), doc = JSON.parse(fs.readFileSync(file, 'utf8')); doc.tasks[signed] = { ...doc.tasks[A], id: signed }; delete doc.tasks[A];
  const bytes = JSON.stringify(doc); fs.writeFileSync(file, bytes);
  const notes = [], lifted = [], warn = console.warn; console.warn = () => { };
  try {
    const tg = store(dir, { unreadNotice: { say: (w) => { notes.push(w); return notes.length; }, lift: (h) => lifted.push(h) }, unreadRetry: { firstMs: 3600e3, maxMs: 3600e3 } });
    await new Promise((r) => setImmediate(() => setImmediate(r)));
    let refused = null; try { tg.create({ title: 'New' }); } catch (e) { refused = e; }
    ok(tg.isHeldUnread() === true && tg.unreadState().damaged === true && refused && fs.readFileSync(file, 'utf8') === bytes, '② a file whose group id holds the model\'s sign is held: a change is refused by name and nothing is written over it', { held: tg.isHeldUnread(), refused: refused && refused.message });
    const note = JSON.stringify(notes[0] || null);
    ok(notes.length === 1 && note.includes(signed) && /cannot use/.test(note) && /both places/.test(note), '② its notice names the id and says what to do', notes);
    doc.tasks[A] = { ...doc.tasks[signed], id: A }; delete doc.tasks[signed]; fs.writeFileSync(file, JSON.stringify(doc)); await tg.readAgain();
    ok(tg.isHeldUnread() === false && !!tg.get(A) && lifted.length === 1, '② the file put right by hand is read again, and the notice is taken back', { held: tg.isHeldUnread(), lifted });
  } finally { console.warn = warn; }
}

// ── ③ THE TWO DOORS THAT TAKE A GROUP FROM OUTSIDE ───────────────────────────
{
  const from = store(), Good = from.create({ title: 'Good one' }).id, bad = GM.markOut('T-261222-bad-0a1b2c3d');
  const into = store(), rec = (id) => ({ id, title: `Group ${id}`, objective: '', sessions: [] });
  into.importBundle({ tasks: [rec(bad), rec(Good)] }, { log: () => { } });
  ok(!!into.get(Good) && into.list().length === 1 && into.notImported().join() === bad, '③ a bundle with such a group: that one is not taken and named, the rest is imported', { groups: into.list().map((t) => t.id), named: into.notImported() });
  ok(ask({ to: [everyone], except: [g('T-261222-bad-0a1b2c3d')] }, into.grantGroupsOf([Good])) === 'in', '③ …and nobody is left out by it');
  const file = path.join(sub('files'), 'TASK.md'); fs.writeFileSync(file, `---\nvibespace_task: ${bad}\ntitle: "Bad"\n---\n\n## Objective\n\nnone\n`);
  let e = null; try { into.importFromFile(file); } catch (x) { e = x; }
  ok(!!e && e.message.includes(bad) && into.list().length === 1, '③ a group from a file with such an id is refused by its name', { said: e && e.message });
  fs.writeFileSync(file, `---\nvibespace_task: T-261222-fine-0a1b2c3d\ntitle: "Fine"\n---\n\n## Objective\n\nnone\n`);
  ok(into.importFromFile(file) && !!into.get('T-261222-fine-0a1b2c3d'), '③ …and one with an id of the usual form is taken');
  const ROUTE = text('src/routes/persistence.js'), NEW = text('src/lib/task-delete-words.js') + text('src/lib/app.js');
  ok(/groupsNotImported: groupsLeft\.slice\(0, 20\), groupsNotImportedCount: groupsLeft\.length/.test(ROUTE) && NEW.includes('groupsNotImported'), '③ the import\'s answer names them and the page reads that answer');
}

// ── ④ THE STORE'S ONE ANSWER OVER A RECORDED LIST ────────────────────────────
{
  const tg = store(), P = tg.create({ title: 'Up' }).id, C = tg.create({ title: 'Low', parents: [P] }).id, D = tg.create({ title: 'Beside' }).id, X = tg.create({ title: 'Gone' }).id;
  const read = (ids) => tg.grantGroupsOf(ids), kept = [C, D, X], out = GM.markOut;
  const living = GM.groupsAsNow(read, kept); tg.update(C, { archived: true }); tg.remove(X); const shut = GM.groupsAsNow(read, kept, [P]), again = GM.groupsAsNow(read, [out(C), D, out(X)], [out(P)]);
  tg.update(C, { archived: false }); const back = GM.groupsAsNow(read, [out(C), D], [out(P), out(D)]); tg.update(C, { parents: [] }); const cutOff = GM.groupsAsNow(read, [C], [P]);
  const is = (x, ids, inherited) => JSON.stringify(x) === JSON.stringify({ ids, inherited, unreadable: false });
  ok(is(living, kept, [P]), '④ recorded living groups that still live: as recorded, and the road above walked again', living);
  ok(is(shut, [D, out(C)], [out(P)]) && is(again, [D, out(C)], [out(P)]), '④ archived since: marked, and its road with it; deleted since: gone, whatever was written down', { shut, again });
  ok(is(back, [D, C], [P]), '④ taken out of the archive since: living again; a mark written beside it on the road above never comes back as a membership', back);
  ok(is(cutOff, [C], []), '④ a parent taken away since gives nothing and leaves out nothing, though it was written down', cutOff);
  const thrown = GM.groupsAsNow(() => { throw new Error('held'); }, [C], [P]);
  ok(thrown.unreadable === true && thrown.inherited.length === 0, '④ a read that throws: not known, never «in no group»', thrown);
}

// ── ⑤ THE SIX RECORDED SHAPES ────────────────────────────────────────────────
const grants = GS.install(GS.create({ memory: true })), tasks = store(sub('groups'), { grants });
const Up = tasks.create({ title: 'All crews' }).id, Low = tasks.create({ title: 'Night crew', sessions: ['claude:conv-me'], parents: [Up] }).id, now = (ids, who) => tasks.grantGroupsOf(ids, who);
const FEED = 'fake-poll', ROOM = 'fake-poll-ops', PROFILE = 'bp-0000a001', STATUS = 'conversations.status', ends = [];
let gate = null;
const channelsOf = async (E = src('server/channels-engine.js'), more = { groupsNow: now }) => {
  const c = E.create({ dataDir: sub(`channels${++n}`), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() { }, log: quiet, grants, serverSetting: () => undefined, channelsHeldRetry: { firstMs: 5, maxMs: 10 },
    userTodos: { add: () => ({ id: 't' }), get: () => null, setStatus() { } }, deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() { }, registerStashGate(fn) { gate = fn; return () => { }; } }, liveSessions: () => [], lineageOf: (ids) => now(ids).inherited, ...more });
  ends.push(() => c.stop()); await c.pass(FEED, { force: true }); await c.refresh(FEED, ROOM); await c.pass(FEED, { force: true }); return c;
};
const vault = { state: () => 'unlocked', onLock() { }, contentsChanged() { }, secretPut: () => ({ ok: true }), secretGet: () => ({ ok: true, value: Buffer.from('kept') }), secretDrop: () => ({ ok: true }), secretNames: () => [] };
const LIMITS = { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] };
const automationOf = (more = { groupsNow: now }) => src('server/automation-engine.js').create({ dataDir: sub(`keys${++n}`), vault, grants, ...more, verbs: { [STATUS]: () => ({ ok: true, state: 'idle' }) } });
const keeper = src('server/browser-keeper.js').create({ dataDir: sub('browser'), homeDir: sub('home'), env: () => ({ PATH: '/nonexistent', HOME: sub('home') }), log: quiet, tickMs: 3600e3, install: false, grants, groupsNow: now, groupLineageOf: (ids) => now(ids).inherited });
ends.push(() => keeper.shutdown()); keeper.createProfile({ label: 'Team browser' }, { id: PROFILE });
const API = text('src/server/channel-api.js');
/** a line of channel-api.js, as it stands there: how a proposal's record, and an «always allow» one, becomes the list that is judged */
const lineOf = (head) => { const at = API.indexOf(head); if (at < 0 || API.indexOf(head, at + 1) >= 0) throw new Error(`NOT FORMED: «${head}» stands once in channel-api.js`); return API.slice(at, API.indexOf('\n', at)); };
const RECORDS = new Function('require', `${lineOf('const markOf = (r) =>')}\n${lineOf('const judgedCtx = (pr) =>')}\n${lineOf('const shapeCtx = (s) =>')}\nreturn { judgedCtx, shapeCtx };`)(createRequire(path.join(REPO, 'src/server/channel-api.js')));
/** what says of a word that waits whose words it carries: channels-outbound.js's own function, as it stands there (no engine hands it out) */
const OUTBOX = text('src/server/channels-outbound.js'), ABOUT = (() => { const head = 'const stashAbout = (', at = OUTBOX.indexOf(head); if (at < 0 || OUTBOX.indexOf(head, at + 1) >= 0) throw new Error('NOT FORMED: a waiting word is described at one place in channels-outbound.js'); return OUTBOX.slice(at, OUTBOX.indexOf('\n  };', at) + 5); })();
const boundOf = (name) => { const v = Number((new RegExp(`const ${name} = (\\d+);`).exec(OUTBOX) || [])[1]); if (!(v > 0)) throw new Error(`NOT FORMED: ${name} is read in channels-outbound.js`); return v; };
const aboutBy = (code, own, above) => new Function('GROUPS_KEPT_MAX', 'STASH_ABOUT_KEYS_MAX', 'groupsOfSession', 'inheritedOfSession', 'require', `${code}\nreturn stashAbout;`)(boundOf('GROUPS_KEPT_MAX'), boundOf('STASH_ABOUT_KEYS_MAX'), own, above, createRequire(path.join(REPO, 'src/server/channels-outbound.js'))), aboutOf = aboutBy(ABOUT, () => [], () => []);
const channels = await channelsOf(), theGate = gate;   // each engine made after it hands its own
/** THE LISTS AS THEY ARE WRITTEN DOWN at the moment a thing is filed: the conversation's groups, as the hub reads them then */
const taken = () => now(tasks.memberIds({ sessionKey: 'claude:conv-me' }));
const put = (door, resource, row) => { const was = grants.rowsFor(door, resource)[0], r = grants.set(door, resource, { to: [], except: [], ...row, removeExcept: was ? was.except : [] }); if (!r.ok) throw new Error(`NOT FORMED: the row of ${door}: ${r.code} ${r.error || ''}`); };
const withField = (row, more) => ({ ...row, to: row.to.map((e) => ({ ...e, ...more })) });
let draft = 0;
/** each shape: `form(row)` = the grant · `file(at)` = the thing is written down with the list `at` → what the judgment is asked with · `judge` → let in, or not */
const SHAPES = {
  'a proposal': {
    form: (row) => put('channel-reach', `account:${FEED}`, withField(row, { authority: 'send' })), letIn: (row) => put('channel-reach', `account:${FEED}`, withField({ to: [everyone] }, { authority: 'send' })),
    file: async (at, c = channels) => { const p = await c.propose({ kind: 'agent', id: 'conv-me', name: 'Me', groups: at.ids, inheritedGroups: at.inherited, msgLevelFor: () => 'none' }, FEED, ROOM, { text: `draft ${++draft}`, why: 'x' }); if (!p.ok) throw new Error(`NOT FORMED: the proposal is filed: ${p.code} ${p.error || ''}`); return p.proposal.id; },
    judge: (id, c = channels) => c.outboxView({ ids: [id] }).proposals.length === 1,
  },
  'a word waiting for the next turn': {
    form: (row) => put('channel-reach', `account:${FEED}`, withField(row, { authority: 'send' })),
    file: (at) => ({ source: 'channel', text: 'x', about: aboutOf({ keys: [`${FEED}/${ROOM}`], groups: at.ids, inherited: at.inherited }) }),
    judge: (entry) => gate('conv-me', entry) === null,   // the gate has nothing to say about a word that is let in
  },
  'an API proposal': {
    form: (row) => put('channel-api', 'mail-1', withField(row, { tier: 'write-ask' })), file: (at) => RECORDS.judgedCtx({ kind: 'agent', id: 'conv-me', name: 'Me', groups: at.ids, inheritedGroups: at.inherited }),
    judge: (ctx, c = channels) => c.apiTierFor(ctx, 'mail-1').tier === 'write-ask',
  },
  'an API call allowed for good': {
    form: (row) => put('channel-api', 'mail-1', withField(row, { tier: 'write-ask' })), file: (at) => RECORDS.shapeCtx({ principal: 'agent:conv-me', groups: at.ids, inheritedGroups: at.inherited }),
    judge: (ctx, c = channels) => c.apiTierFor(ctx, 'mail-1').tier === 'write-ask',
  },
  'the groups picked for a new conversation': {
    form: (row) => put('browser-profile', PROFILE, row), file: (at) => GM.splitGroups(at.ids).living.concat(GM.splitGroups(at.ids).out), judge: (picks) => keeper.mayAttachAtCreate(PROFILE, { taskIds: picks }).ok === true,
  },
};
const ROWS = [['everyone but the group', { to: [everyone], except: [g(Low)] }, [false, false, false]], ['everyone but the group above', { to: [everyone], except: [g(Up)] }, [false, false, false]], ['given to the group', { to: [g(Low)] }, [true, false, true]], ['given to the group above', { to: [g(Up)] }, [true, false, true]]];
const shelve = (yes) => tasks.update(Low, { archived: yes });
for (const [name, s] of Object.entries(SHAPES)) {
  const wrong = [];
  for (const [words, row, [stands, shut, back]] of ROWS) {
    // a proposal is filed only by who may: the grant that stood at the filing is «all agents», the row under test comes after it
    const file = async () => { if (s.letIn) s.letIn(); return s.file(taken()); };
    shelve(false); const a = await file(); s.form(row); const got = [await s.judge(a)]; shelve(true); got.push(await s.judge(a));
    if (s.letIn) s.letIn(); const b = await s.file(taken()); s.form(row); shelve(false); got.push(await s.judge(b));
    if (JSON.stringify(got) !== JSON.stringify([stands, shut, back])) wrong.push(`${words}: living ${got[0]}, archived after ${got[1]}, recorded while archived and living now ${got[2]}; it is ${stands}, ${shut}, ${back}`);
  }
  ok(wrong.length === 0, `⑤ ${name}: judged by its groups as they are at the judgment, not as they were written down`, wrong);
}
{
  // the groups above could not be read as the word was filed (null, not «none»): it is filed without them, and the judgment walks them again
  const W = SHAPES['a word waiting for the next turn'], file = (code) => { try { return { source: 'channel', text: 'x', about: aboutBy(code, () => [Low], () => null)({ keys: [`${FEED}/${ROOM}`], cid: 'conv-me' }) }; } catch (e) { return { threw: e.message }; } };
  shelve(false); const word = file(ABOUT), THREW = file(anchored(ABOUT, ' : null) || [];', ' : null);', 'what could not be read is taken for a list')), judged = (row) => { W.form(row); return !!word.about && theGate('conv-me', word) === null; };
  const got = { all: judged({ to: [everyone] }), but: judged({ to: [everyone], except: [g(Up)] }) };
  ok(!!word.about && word.about.groups.join() === Low && !('inherited' in word.about) && got.all === true && got.but === false, '⑤ a word filed while the groups above could not be read: it is kept with its own group, let in by «all agents» and left out by «everyone but the group above»', { word, got });
  ok(/null/.test(THREW.threw || ''), '⑤ RED (what could not be read is taken for a list): filing it throws, and the word is lost', THREW);
}
/** the sixth: a call of an automation key waits on its card while the group is archived (or taken out), and the person gives the key in the window */
const cardOf = async (more, recorded, after, row) => {
  const eng = automationOf(more), list = path.join(ROOT, `keys${n}`, 'automation-keys.json'), k = eng.mint({ name: 'Key', scopes: [STATUS], limits: LIMITS, by: 'user' }); if (!k.ok) throw new Error(`NOT FORMED: the key is made: ${k.code}`);
  shelve(recorded); const at = taken(), stop = new AbortController(), call = eng.use({ caller: { conversationId: 'conv-me', sessionKey: 'claude:conv-me', name: 'Me', live: true, groups: at.ids, inherited: at.inherited }, verb: STATUS, args: { target: 'conv-me' }, want: k.key.id, signal: stop.signal });
  await new Promise((r) => setImmediate(r)); shelve(after);
  const a = eng.grant(k.key.id, row.to, { by: 'user', ...(row.except ? { except: row.except } : {}) }); if (!a.ok) throw new Error(`NOT FORMED: the key is given: ${a.code} ${a.why || a.error || ''}`);
  onDisk(list);   // (a call let go by its card runs once the disk has that grant: here it has)
  await new Promise((r) => setImmediate(r)); stop.abort(); const v = await call; return v.ok ? 'ran' : v.code;
};
{
  const give = { to: [`group:${Low}`] }, giveUp = { to: [`group:${Up}`] }, but = { to: ['everyone:*'], except: [g(Low)] };
  const got = { stands: await cardOf({ groupsNow: now }, false, false, give), shut: await cardOf({ groupsNow: now }, false, true, give), shutUp: await cardOf({ groupsNow: now }, false, true, giveUp), back: await cardOf({ groupsNow: now }, true, false, give), but: await cardOf({ groupsNow: now }, false, true, but) };
  if (got.stands !== 'ran') throw new Error(`NOT FORMED: a key given to the group while its card waits lets the call run (${got.stands})`);
  ok(got.shut === 'caller_gone' && got.shutUp === 'caller_gone', '⑤ a question on a card: its group archived while it waits, the key given to that group, or to the one above, does not answer it; the card waits on', got);
  ok(got.back === 'ran' && got.but === 'caller_gone', '⑤ …asked while the group was archived and taken out since: what the group is given answers it; «everyone but the group» never does', got);
  const red = await cardOf({}, false, true, give);
  ok(red === 'ran', '⑤ RED (the list as recorded): the call runs by a grant to a group that is archived', { red });
}
{
  // the red control of the four others: an engine that is handed no reader of the groups judges the list as it was written down
  const blind = await channelsOf(undefined, { groupsNow: null, lineageOf: null }), wrong = [], ROW = { to: [g(Low)] };
  for (const name of ['a proposal', 'an API proposal', 'an API call allowed for good']) { const s = SHAPES[name]; shelve(false); if (s.letIn) s.letIn(); const x = await s.file(taken(), blind); s.form(ROW); shelve(true); if (!(await s.judge(x, blind))) wrong.push(name); }
  const w = SHAPES['a word waiting for the next turn']; shelve(false); const e = w.file(taken(), blind); w.form(ROW); shelve(true); if (!w.judge(e)) wrong.push('a word waiting for the next turn');
  ok(wrong.length === 0, '⑤ RED (the lists as recorded): each of the four lets in by what an archived group was given', wrong);
}

/** WHILE ONE GROUP IS STILL BEING READ: `waiting` = the conversation's own groups with `Low` archived and its folder unread */
{
  shelve(true); const Plain = tasks.create({ title: 'Plain crew' }).id, waiting = { ids: [Plain, GM.markReading(Low)], inherited: [GM.markReading(Up)] }, WAIT = { to: [{ ...everyone, tier: 'write-ask' }], except: [g(Low)] };
  const CAPI = src('server/channel-api.js'), writer = { dirty(file, o) { if (o && o.onWritten) { o.produce(); o.onWritten(true); } }, durable: async () => true, flushSync: () => ({ written: [], left: [] }), pending: () => false, owed: () => null, forget() { } };   // nothing here is judged by the disk
  /** the API engine over the real grants and groups; its record holds one «always allow» of the conversation, written while its group lived */
  const ROW = { label: 'Mail', hosts: ['api.mail.test'], docs: [], readByPost: [], sensitive: [] }, credential = (id) => (id === 'mail-1' ? { id, kind: 'fake-poll', label: 'Mail', source: 'channels', api: ROW, bearer: async () => 'not-a-key', scopes: () => null, gate: () => null, charge() { }, rateLimited() { } } : null);
  const apiOf = async (Mod, at, c = channels, more = {}) => {
    const dir = sub(`api${++n}`), file = path.join(dir, 'channels', 'api-proposals.json'); fs.mkdirSync(path.dirname(file));
    fs.writeFileSync(file, JSON.stringify({ proposals: {}, shapes: [{ id: 'shape-1', cred: 'mail-1', principal: 'agent:conv-me', groups: at.ids, inheritedGroups: at.inherited, at: 1, ...more }] }));
    const engine = { apiAccounts: () => [{ id: 'mail-1', kind: 'fake-poll', label: 'Mail' }], apiCredential: credential, apiGrants: () => c.apiGrants(), apiTierFor: (who, cred) => c.apiTierFor(who, cred), setApiGrants: (...x) => c.setApiGrants(...x) };
    const api = Mod.create({ dataDir: dir, engine, writer, log: quiet, fetchFn: async () => { throw new Error('no vendor'); } }); ends.push(() => api.close());
    return { api, shapes: () => (api.ownerView().creds.find((c) => c.id === 'mail-1') || { shapes: [] }).shapes };
  };
  const tiers = async (x, tier = 'write-ask') => { const r = await x.api.setTiers('mail-1', [{ principal: everyone, tier, allWrite: tier === 'write-ask' }], { by: 'user', except: [g(Low)] }); if (!r.ok) throw new Error(`NOT FORMED: the access is saved: ${r.code} ${r.error || ''}`); return x.shapes(); };
  put('channel-api', 'mail-1', WAIT); const real = await apiOf(CAPI, waiting), before = real.shapes(); if (before.length !== 1) throw new Error(`NOT FORMED: the record's «always allow» is read (${JSON.stringify(before)})`);
  ok(JSON.stringify([before[0].groups, before[0].inheritedGroups || []]) === JSON.stringify([[Plain], []]), '⑤ the page is handed the living groups of an «always allow», and no mark', before);
  const after = await tiers(real), dead = await tiers(await apiOf(CAPI, { ids: [GM.markOut(Low)], inherited: [] }));
  ok(after.length === 1 && dead.length === 0, '⑤ the access is saved while the group is still being read: the «always allow» stays; one of a conversation that IS left out ends', { after, dead });
  const HASTY = M.load('src/server/channel-api.js', anchored(API, 'if (KEEP.includes(t.tier) || (!heldNow && waitsOn(t) && KEEP.includes(t.waits))) return true;', 'if (KEEP.includes(t.tier)) return true;', 'an unknown ends a standing approval'), 'hasty'), hasty = await tiers(await apiOf(HASTY, waiting));
  ok(hasty.length === 0, '⑤ RED (ended on what is not known): the «always allow» is gone before the folder was read', hasty);
  // the row is lowered meanwhile: what waits on the folder would no longer hold it, whatever the folder says
  put('channel-api', 'mail-1', WAIT); const lowered = await tiers(await apiOf(CAPI, waiting), 'read'); put('channel-api', 'mail-1', WAIT);
  const LAX = M.load('src/server/channel-api.js', anchored(API, '(!heldNow && waitsOn(t) && KEEP.includes(t.waits))', '(!heldNow && waitsOn(t))', 'whatever waits keeps it'), 'lax'), kept = await tiers(await apiOf(LAX, waiting), 'read');
  ok(lowered.length === 0 && kept.length === 1, '⑤ the access lowered to Read while the group is still being read: the «always allow» ends; RED (any row that waits keeps it): it stands under a list that allows Read', { lowered, kept });
  const me = { kind: 'agent', id: 'conv-me', name: 'Me', groups: waiting.ids, inheritedGroups: waiting.inherited }, codeOf = async (cred) => (await real.api.call(me, { cred, method: 'GET', path: '/x' })).code;
  put('channel-api', 'mail-1', WAIT); const waits = [await codeOf('mail-1'), await codeOf('mail-none')]; put('channel-api', 'mail-1', { to: [{ kind: 'conversation', key: 'claude:conv-else', tier: 'read' }] }); const none = [await codeOf('mail-1'), await codeOf('mail-none')];
  ok(waits.join() === 'groups_unreadable,groups_unreadable' && none.join() === 'api_not_granted,api_not_granted', '⑤ a call with no access: «not known yet», for any credential, while a row waits on that folder; «not granted» where no row leaves the group out', { waits, none });

  // its own call says the same: under a row that would hold it the «always allow» stays, under one lowered to Read it ends
  const ownCall = async (row) => { const x = await apiOf(CAPI, waiting); put('channel-api', 'mail-1', row); await x.api.call(me, { cred: 'mail-1', method: 'GET', path: '/x' }); return x.shapes().length; };
  const stays = await ownCall(WAIT), ends_ = await ownCall({ to: [{ ...everyone, tier: 'read' }], except: [g(Low)] });
  ok(stays === 1 && ends_ === 0, '⑤ the conversation\'s own call while its group is still being read: the «always allow» stays under a row that would hold it, and ends under one lowered to Read', { stays, ends: ends_ });

  // THE CARD: filed while all agents held the access, pressed once the group is left out and still being read
  const OPEN_ROW = { to: [{ ...everyone, tier: 'write-ask' }] }, pressed = async (c) => {
    put('channel-api', 'mail-1', OPEN_ROW); const x = await apiOf(CAPI, { ids: [], inherited: [] }, c), f = await x.api.call(me, { cred: 'mail-1', method: 'POST', path: '/v1/items' }); if (f.code !== 'api_pending' || !f.proposal) throw new Error(`NOT FORMED: the write is filed on a card (${f.code} ${f.error || ''})`);
    put('channel-api', 'mail-1', WAIT); const a = await x.api.approve(f.proposal.id, { digest: f.proposal.digest }), card = x.api.ownerView().proposals.find((p) => p.id === f.proposal.id); return { code: a.code, status: card && card.status, again: /decide it again/.test(a.error || ''), reject: /reject it and let the agent ask again/.test(a.error || '') };
  };
  const ENGINE = text('src/server/channels-engine.js'), knows = { groupsNow: (ids, who) => Object.defineProperty({ ...now(ids, who) }, 'again', { value: true }) };   // a store that kept what the conversation was asked with (① says when)
  const filed = await pressed(channels), asked = await pressed(await channelsOf(undefined, knows)), MUTE = M.load('src/server/channels-engine.js', anchored(ENGINE, "reading: live || j.again === true ? 'now' : 'filed'", "reading: live ? 'now' : 'filed'", 'only a running conversation can be known later'), 'mute'), mute = await pressed(await channelsOf(MUTE, knows));
  ok(filed.code === 'groups_unknown_filed' && filed.reject && filed.status === 'pending' && asked.code === 'groups_unreadable' && asked.again && asked.status === 'pending', '⑤ a card pressed while the group is still being read: «decide it again» where another press can know more, «reject it» where the hub kept nothing of the conversation; it stays in both', { filed, asked });
  ok(mute.reject === true, '⑤ RED (only a running conversation is asked anew): the person is told to reject a card the next press could have decided', mute);

  // a RUNNING conversation whose own list could not be read at this ask
  const runs = { groupsNow: now, liveSessions: () => [{ cid: 'conv-me', webuiId: 'w-me', groups: [], inherited: [], groupsUnread: true }] };
  const unreadOf = async (E) => { const c = await channelsOf(E, runs), card = await pressed(c); put('channel-api', 'mail-1', WAIT); return { shapes: (await tiers(await apiOf(CAPI, waiting, c))).length, card: card.status, again: card.again }; };
  const SAID = '{ ...r, unknown: true, ...(live && (live.groupsUnreadable === true || live.inherited === null) ? { unread: true } : {}) }', live = await unreadOf(), GONE = M.load('src/server/channels-engine.js', anchored(ENGINE, SAID, '{ ...r, unknown: true }', 'an unread list says nothing of itself'), 'silent'), silent = await unreadOf(GONE);
  ok(live.shapes === 1 && live.card === 'pending' && live.again, '⑤ a running conversation whose groups could not be read at this ask: its «always allow» and its card stay, and the refusal says to decide again', live);
  ok(silent.shapes === 0 && silent.card !== 'pending', '⑤ RED (the unread list is not said): the «always allow» ends and the card is used up on what is not known', silent);
  // …its own call is told the same, for any credential; and «not granted» where no row waits on its groups
  const toldOf = async (Mod) => { const x = await apiOf(Mod, { ids: [], inherited: [] }, await channelsOf(undefined, runs)), code = async (cred) => (await x.api.call({ ...me, groups: [], inheritedGroups: [] }, { cred, method: 'GET', path: '/x' })).code; put('channel-api', 'mail-1', WAIT); const waits_ = [await code('mail-1'), await code('mail-none')].join(), list = x.api.creds({ ...me, groups: [], inheritedGroups: [] }); put('channel-api', 'mail-1', { to: [{ kind: 'conversation', key: 'claude:conv-else', tier: 'read' }] }); return { list: [list.creds.length, /could not be read just now/.test(list.groupsHeld || '')].join(), waits: waits_, none: [await code('mail-1'), await code('mail-none')].join() }; };
  const told = await toldOf(CAPI), hushed = await toldOf(M.load('src/server/channel-api.js', anchored(API, 'if (!own.reading && !own.unread) return false;', 'if (!own.reading) return false;', 'an unread list is not said to its own call'), 'hushed'));
  ok(told.waits === 'groups_unreadable,groups_unreadable' && told.none === 'api_not_granted,api_not_granted', '⑤ …its own call: «not known yet» for any credential while a row waits on its groups, «not granted» where none does', told);
  const curt = await toldOf(M.load('src/server/channel-api.js', anchored(API, ": tierNow(ctx, '').unread ? {", ': false ? {', 'the list is short and says nothing'), 'curt'));
  ok(told.list === '0,true' && curt.list === '0,false', '⑤ …and the list of its credentials says why it is short; RED (said for an archived group\'s folder alone): an empty list, and no word', { told: told.list, curt: curt.list });
  ok(hushed.waits === 'api_not_granted,api_not_granted', '⑤ RED (only an archived group\'s folder is waited for): a call is told «not granted» of groups nobody read', hushed);
  // …and one whose groups read well NOW, over an «always allow» written down while they did not: judged by what is read, so an access it is not of ends it
  const Else = tasks.create({ title: 'Another crew' }).id, knownNow = { groupsNow: now, liveSessions: () => [{ cid: 'conv-me', webuiId: 'w-me', groups: [Plain], inherited: [] }] };
  const markedOf = async (E, to, but = []) => { const x = await apiOf(CAPI, { ids: [], inherited: [] }, await channelsOf(E, knownNow), { groupsUnreadable: true }); put('channel-api', 'mail-1', { to: [{ ...to, tier: 'write-ask' }], except: but }); const r = await x.api.setTiers('mail-1', [{ principal: to, tier: 'write-ask', allWrite: true }], { by: 'user', except: but }); if (!r.ok) throw new Error(`NOT FORMED: the access is saved: ${r.code} ${r.error || ''}`); return x.shapes().length; };
  const read = { mine: await markedOf(undefined, g(Plain)), other: await markedOf(undefined, g(Else)), but: await markedOf(undefined, everyone, [g(Else)]), out: await markedOf(undefined, everyone, [g(Plain)]) };
  const OLD = M.load('src/server/channels-engine.js', anchored(ENGINE, "groupsUnreadable: live.groupsUnreadable === true || require('./groups-hold.js').held() }", '...(live.groupsUnreadable === true ? { groupsUnreadable: true } : {}) }', 'the word written down stands beside a list that is read'), 'stale-word'), old = await markedOf(OLD, everyone, [g(Else)]);
  ok(read.mine === 1 && read.but === 1 && read.other === 0 && read.out === 0, '⑤ a running conversation whose groups are read, its «always allow» written down while they were not: it stays by a row of its group and by «all but another group», and ends by a row of another and by «all but its own»', read);
  ok(old === 0, '⑤ RED (the word written down kept beside the list that is read): «all but another group» ends it, though the conversation has that access', { old });

  // a word waiting: held back as not known only where the refusal waits on the folder
  const word = SHAPES['a word waiting for the next turn'], says = (v) => (v === null ? 'let in' : v.keep ? 'kept' : v.text ? 'held back' : 'dropped'), said = (row, door = theGate, at = waiting) => { word.form(row); return says(door('conv-me', word.file(at))); };
  const got = { waits: said({ to: [everyone], except: [g(Low)] }), refused: said({ to: [{ kind: 'conversation', key: 'claude:conv-else' }] }), open: said({ to: [everyone] }) };
  ok(got.waits === 'kept' && got.refused === 'dropped' && got.open === 'let in', '⑤ a word waiting for the next turn: kept as it is, its words with it, by the row that leaves the group out; refused by another cause it goes as ever', got);
  // …so where the room is given to the group being read, a living one (an archived one gives nothing, however its folder reads), and so a receipt: its own line, «you no longer have access», would be untrue and take the place of the word
  const asReceipt = (door = theGate) => { word.form({ to: [everyone], except: [g(Low)] }); const v = door('conv-me', { ...word.file(waiting), source: 'channel-receipt', ref: 'p-1' }); return v === null ? 'let in' : v.keep ? 'kept' : v.text ? 'said' : 'dropped'; };
  const Open = tasks.create({ title: 'Open crew' }).id, open_ = { ids: [Plain, GM.markReading(Open)], inherited: [] }, given = (door) => said({ to: [g(Open)] }, door, open_), shelved = (door) => said({ to: [g(Low)] }, door);
  const more = { given: given(theGate), receipt: asReceipt(), shelved: shelved(theGate) };
  ok(more.given === 'kept' && more.receipt === 'kept', '⑤ …kept as well where the room is given to the group being read, and a receipt too', more);
  const GIVES = 'gives: (id) => CG.groupsGiven().has(id) && livesNow(id)'; await channelsOf(M.load('src/server/channels-engine.js', anchored(engineSource(REPO), GIVES, 'gives: (id) => CG.groupsGiven().has(id)', 'whether the group lives is not asked'), 'shelved-gives'));
  const AWAKE = shelved(gate); ok(more.shelved === 'dropped' && AWAKE === 'kept', '⑤ …given to an ARCHIVED group whose folder is still being read: nothing of it can let the word in, so it goes; RED (whether the group lives is not asked): kept for a read that opens nothing', { shelved: more.shelved, AWAKE });
  const ENDS = 'if (!sees && (toCome || !ends || ends.some((end) => seesAll({ ...ctx, groups: end.own, inheritedGroups: end.above })))) return', WAS = 'if (!sees && !receipt && (toCome || (ctx.groupsUnreadable !== true && [groups, inheritedGroups].some(GM.stillReading) && seesAll({ ...ctx, groups: GM.settledOf(groups), inheritedGroups: GM.settledOf(inheritedGroups) })))) return';
  await channelsOf(M.load('src/server/channels-engine.js', anchored(engineSource(REPO), ENDS, WAS, 'only what a row leaves out is asked, a receipt not at all'), 'left-out-alone')); const LESS = { given: given(gate), receipt: asReceipt(gate) };
  ok(LESS.given === 'dropped' && LESS.receipt === 'said', '⑤ RED (only what a row leaves out is asked, and a receipt never kept, as it was): the word goes, and the receipt is told as «no longer has access»', LESS);
  const NOT_KEPT = M.load('src/server/channels-engine.js', anchored(engineSource(REPO), ENDS, 'if (false) return', 'what waits is not kept'), 'not-kept'); await channelsOf(NOT_KEPT); const TOLD = said({ to: [everyone], except: [g(Low)] }, gate);
  ok(TOLD === 'dropped', '⑤ RED (what waits is not kept): the word goes before the folder was read', TOLD);
  // …of one that RUNS: it hears the read land, so its word, a receipt too, is kept as it was written and judged again at the next read; the read of its whole
  // list as well, while a store that is held is no read on its way
  const BUT = { to: [everyone], except: [g(Low)] }, READ_IN = [Plain], READ_OUT = [Plain, GM.markOut(Low)], receipt = { ...word.file(waiting), source: 'channel-receipt', ref: 'p-none' };
  const runsWith = async (E) => {
    let own = waiting; await channelsOf(E, { groupsNow: now, liveSessions: () => [{ cid: 'conv-me', webuiId: 'w-me', groups: own.ids, inherited: own.inherited, ...(own === waiting ? { groupsReading: true } : {}), ...(own.whole ? { groupsUnread: true } : {}) }] }); const mine = gate, e = word.file(waiting);
    const at = (row, x = e) => { word.form(row); return says(mine('conv-me', x)); }, out = { waits: at(BUT), receipt: at(BUT, receipt), refused: at({ to: [{ kind: 'conversation', key: 'claude:conv-else' }] }), open: at({ to: [everyone] }) };
    own = { ids: READ_IN, inherited: [] }; out.free = at(BUT); own = { ids: READ_OUT, inherited: [GM.markOut(Up)] }; out.member = at(BUT);
    own = { ids: READ_IN, inherited: [], whole: true }; out.whole = at(BUT); const HOLD = src('server/groups-hold.js'); HOLD.setHeld(() => true); try { out.held = at(BUT); } finally { HOLD.setHeld(null); } return out;
  };
  const run = await runsWith(), LOSES = await runsWith(NOT_KEPT);
  ok(run.waits === 'kept' && run.receipt === 'kept' && run.free === 'let in' && run.member === 'dropped', '⑤ …of a conversation that runs: the word and a receipt are kept (the queue changes nothing of what is kept: test-peer-delivery); the folder read, the word comes in, or goes where the conversation is of the group', run);
  ok(run.refused === 'dropped' && run.open === 'let in', '⑤ …refused by another cause, or let in, it is not kept', run);
  ok(run.whole === 'kept' && run.held === 'held back', '⑤ …kept as well while the list of its groups is read as a whole; a store that is held is said as held back', run);
  ok(LOSES.waits === 'dropped' && LOSES.whole === 'held back' && LOSES.free === 'let in', '⑤ RED (what waits is not kept): its words are gone, or taken out for good as «held back», though the next read would have let them in', LOSES);

  // WHO WROTE A PROPOSAL IS NOBODY'S TO KNOW: a conversation that sees nothing of it is told «not yours» by one of its living group, and «no such proposal» by one of an archived
  const strangerTo = async (E, shut) => {
    shelve(shut); const at = taken(), c = await channelsOf(E, { groupsNow: now, liveSessions: () => [{ cid: 'conv-me', webuiId: 'w-me', groups: at.ids, inherited: at.inherited }] }), s = SHAPES['a proposal']; s.letIn(); const id = await s.file(at, c); s.form({ to: [{ kind: 'conversation', key: 'claude:conv-me' }] });
    const a = await c.withdrawProposal({ proposalId: id, by: { kind: 'agent', id: 'conv-mate', name: 'Mate', groups: at.ids, inheritedGroups: at.inherited, msgLevelFor: () => 'none' } }); shelve(true); return a.code;
  };
  const RAW = M.load('src/server/channels-engine.js', anchored(engineSource(REPO), 'GM.sharesGroup(groupsOfSession(d.id), ctx.groups)', 'groupsOfSession(d.id).some((x) => (ctx.groups || []).includes(x))', 'the two lists as they are'), 'raw-siblings'), siblings = [await strangerTo(undefined, false), await strangerTo(undefined, true), await strangerTo(RAW, true)];
  ok(siblings.join() === 'not-yours,not-found,not-yours', '⑤ a proposal of a conversation of the same group: «not yours» while the group lives, «no such proposal» once it is archived; RED (the two lists as they are): an archived group still says that it is there', siblings);

  // the card of a proposal names living groups alone
  SHAPES['a proposal'].letIn(); const pid = await SHAPES['a proposal'].file({ ids: [Plain, GM.markOut(Low)], inherited: [GM.markOut(Up)] }), card = channels.outboxView({ ids: [pid] }).proposals[0];
  ok(!!card && JSON.stringify([card.drafterGroups, card.drafterInherited || []]) === JSON.stringify([[Plain], []]), '⑤ the card of a proposal names the living groups, and no mark', card && { drafterGroups: card.drafterGroups, drafterInherited: card.drafterInherited });
}
{
  // THE ANSWER ON A CARD: «its Task Groups» are the ones that live when the person answers
  const todos = [], answered = async (more, shut) => {
    const userTodos = { add: (key, x) => { const it = { id: `t${todos.length + 1}`, status: 'open', ...x }; todos.push(it); return it; }, get: (id) => todos.find((x) => x.id === id) || null, setStatus() { }, onStatus() { }, list: () => todos };
    const eng = automationOf({ ...more, userTodos }), k = eng.mint({ name: 'Key', scopes: [STATUS], limits: LIMITS, by: 'user' }); if (!k.ok) throw new Error(`NOT FORMED: the key is made: ${k.code}`);
    shelve(false); const at = taken(), stop = new AbortController(), call = eng.use({ caller: { conversationId: 'conv-me', sessionKey: 'claude:conv-me', name: 'Me', live: true, groups: at.ids, inherited: at.inherited }, verb: STATUS, args: { target: 'conv-me' }, want: k.key.id, signal: stop.signal });
    await new Promise((r) => setImmediate(r)); const it = todos[todos.length - 1]; if (!it || !it.action || !it.action.askId) throw new Error('NOT FORMED: the question stands on a card');
    shelve(shut); const a = await eng.answer(it.action.askId, { answer: 'always', reach: 'groups' }); stop.abort(); await call; const g0 = eng.list().keys.find((x) => x.id === k.key.id).grants[0];
    return { code: a.ok ? 'ok' : a.code, groups: JSON.stringify((g0 && g0.reach) || null).includes(Low) };
  };
  const lives = await answered({ groupsNow: now }, false), shut = await answered({ groupsNow: now }, true), red = await answered({}, true);
  if (lives.code !== 'ok' || !lives.groups) throw new Error(`NOT FORMED: an answer «its Task Groups» writes the living group into the key's reach (${JSON.stringify(lives)})`);
  ok(shut.code !== 'ok' && !shut.groups, '⑤ the group archived while the card waited: it is not written into the key\'s reach, where it would come alive with the group', shut);
  ok(red.groups, '⑤ RED (the card\'s list as recorded): the archived group stands in the key\'s reach', red);
}

// ── ⑥ OVER THE BOUND ─────────────────────────────────────────────────────────
{
  const KEPT = boundOf('GROUPS_KEPT_MAX');
  shelve(false); const many = Array.from({ length: KEPT }, (_, i) => tasks.create({ title: `Crew ${i}`, sessions: ['claude:conv-many'] }).id), last = tasks.create({ title: 'The last crew', sessions: ['claude:conv-many'] }).id;
  const at = now(tasks.memberIds({ sessionKey: 'claude:conv-many' })); if (at.ids.length !== KEPT + 1 || at.ids[KEPT] !== last || many.length !== KEPT) throw new Error('NOT FORMED: the conversation is of one group more than are kept, the one that is left out the last');
  await channelsOf(); const entry = (ids) => ({ source: 'channel', text: 'x', about: aboutOf({ keys: [`${FEED}/${ROOM}`], groups: ids, inherited: [] }) });
  put('channel-reach', `account:${FEED}`, { to: [{ ...everyone, authority: 'send' }], except: [g(last)] });
  const over = gate('conv-many', entry(at.ids)), under = gate('conv-many', entry(at.ids.slice(0, KEPT)));
  ok(under === null && !!over && over.keep !== true && !!over.text, '⑥ a conversation of more groups than are kept: what waits for it is held back as not known, never let in by the cut that lost the group', { over, under });
}

// ── ⑦ THE HUB HANDS THE READER ───────────────────────────────────────────────
{
  const S = text('server.js'), W = text('src/server/mounts-plugins-wiring.js'), C = text('src/server/channels-wiring.js');
  const hands = { channels: /\n\s*groupsNow: \(ids, who\) => tasks\.grantGroupsOf\(ids, who\), userTodos,/.test(S) && /createEngine\(\{[^\n]*\bgroupsNow,/.test(C), 'the automation keys': /automation-engine\.js'\)\.create\(\{[^\n]*groupsNow: \(ids, who\) => \{[^\n]*return tk\.grantGroupsOf\(ids, who\); \}/.test(W), 'the browser keeper': /\n\s*groupsNow: \(ids\) => \{ const tasks = [^\n]*return tasks\.grantGroupsOf\(ids\); \}/.test(W) };
  ok(Object.values(hands).every(Boolean), '⑦ the hub hands the channels, the automation keys and the browser keeper the store\'s one reader', hands);
}

// ── ⑧ THE PAGE ───────────────────────────────────────────────────────────────
{
  const url = (x) => pathToFileURL(path.isAbsolute(x) ? x : path.join(REPO, x)).href, F = await import(url('src/lib/new-session-model.js')), FSRC = text('src/lib/new-session-model.js');
  const ONE = await import(url(M.write('src/lib/new-session-model.js', anchored(FSRC, '  if (mark) walk(start.filter((x) => byId.has(x) && shelved(x)), mark);\n', '', 'the second walk'), 'one-walk')));
  const tg = store(), PAIRS = [[0, 1], [0, 2], [1, 2]], bit = (m, i) => !!(m & (1 << i)), wrong = [], red = []; let asked = 0;
  for (let e = 0; e < 8; e++) {
    const up = PAIRS.filter((_, i) => bit(e, i)), ids = []; for (const k of [2, 1, 0]) ids[k] = tg.create({ title: `Family ${e} group ${k}`, parents: up.filter(([c]) => c === k).map(([, p]) => ids[p]) }).id;
    for (let a = 0; a < 8; a++) {
      for (const k of [0, 1, 2]) if (!!tg.get(ids[k]).archived !== bit(a, k)) tg.update(ids[k], { archived: bit(a, k) });
      const page = tg.list();
      for (let own = 0; own < 8; own++) {
        const picked = ids.filter((_, k) => bit(own, k)), want = tg.grantGroupsOf(picked), set = (l) => [...l].sort().join(' '), same = (N) => set(N.liveGroupIds(picked, page, GM.markOut)) === set(want.ids) && set(N.lineageOf(picked, page, GM.markOut)) === set(want.inherited);
        asked++; if (!same(F)) wrong.push({ up, archived: a, own, want, form: [F.liveGroupIds(picked, page, GM.markOut), F.lineageOf(picked, page, GM.markOut)] }); if (!same(ONE)) red.push(own);
      }
    }
  }
  ok(asked === 512 && wrong.length === 0, `⑧ the form's two lists of the picked groups are the store's, over ${asked} asks`, wrong.slice(0, 4));
  ok(red.length > 0, '⑧ RED (the road of the living picks alone): what only an archived pick reaches is not said, and the form draws as given what the hub refuses', { red: red.length });
  ok(/return \[liveGroupIds\(picked, tasks, GM\.markOut\), lineageOf\(picked, tasks, GM\.markOut\)\];/.test(text('src/lib/new-session-form.js')), '⑧ the form asks both lists with the model\'s mark');
  const R = text('src/lib/may-use-rows.js'), at = R.indexOf('export function leftOutWords('), body = R.slice(at + 'export '.length, R.indexOf('\n}\n', at) + 3); if (at < 0) throw new Error('NOT FORMED: the sentence stands in may-use-rows.js');
  const words = async (lang) => { const L = lang ? (await import(url(`src/lib/i18n-${lang}.js`))).default : {}; return new Function('t', `${body}\nreturn leftOutWords;`)((k, p = {}) => String(L[k] || (lang ? `? ${k}` : k)).replace(/\{(\w+)\}/g, (m, x) => (p[x] === undefined ? m : String(p[x])))); };
  const name = { exceptName: (p) => `<${p.id}>`, archivedName: (id) => (id === Low ? 'Night crew' : null) }, en = await words(''), zh = await words('zh'), ja = await words('ja');
  const said = [en, zh, ja].map((w) => w({ kind: 'group', id: Low }, name));
  ok(/archived Task Group “Night crew”.*still leaves out.*Except.*stands at the end of the Task Groups list, marked archived/.test(said[0]) && said[1].includes('Night crew') && said[1].includes('标着「已归档」') && said[2].includes('Night crew') && said[2].includes('「アーカイブ済み」の印付き'), '⑧ the sentence names the archived group, says that it still leaves out, where it is lifted and where the group is found', said);
  ok(en({ kind: 'group', id: Up }, name) === `left out — Except: <${Up}>` && /this conversation/.test(en(null, name)), '⑧ …a living group and the conversation itself keep the words they had');
  const D = await import(url('src/lib/task-delete-words.js')), from = [{ sidebar: { _tasks: [{ id: Low, title: 'Night crew', archived: true }, { id: Up, title: 'All crews' }] } }, { archived: [{ subject: `group:${Low}`, name: 'Night crew' }] }].map((x) => D.goneGroupWords(x));
  ok(from.every((w) => w.archivedGroup(Low) === 'Night crew (archived)' && w.archivedGroup('T-261222-none') === null && w.deletedGroup === 'a deleted Task Group') && from[0].archivedGroup(Up) === null, '⑧ a grant that still names an archived group draws it by its name, any other gone one as deleted', from.map((w) => [w.archivedGroup(Low), w.archivedGroup(Up)]));
  // …and the two models that make the picker's rows of such a grant: the archived group stands there by its name, so its ✕ can be found
  const PM = await import(url('src/lib/principal-picker-model.js')), BW = await import(url('src/lib/browser-who-model.js')), NONE = 'T-261222-none', bar = { to: [{ kind: 'everyone' }], except: [Low, NONE].map((id) => ({ kind: 'group', id })) };
  const drawn = (words) => PM.rowToPick(bar, [], words).extra.map((x) => [x.id, x.name, x.hint].join('|')), kept = BW.pickerRows({ use: { mode: 'all', who: [], except: [{ kind: 'task', id: Low, title: 'Night crew', archived: true }, { kind: 'task', id: Up, title: 'All crews' }, { kind: 'task', id: NONE }] } }).exceptExtra.map((x) => [x.name, x.hint].join('|'));
  ok(JSON.stringify(drawn(from[0])) === JSON.stringify([`${Low}|Night crew (archived)|`, `${NONE}|${NONE}|a deleted Task Group`]) && drawn({ deletedGroup: 'a deleted Task Group' })[0] === `${Low}|${Low}|a deleted Task Group`, '⑧ the picker\'s row of an archived group carries its name (control: without the name\'s reader it is drawn as a deleted one)', drawn(from[0]));
  ok(JSON.stringify(kept) === JSON.stringify(['Night crew (archived)|', 'All crews|', 'a deleted Task Group|not in the list now']), '⑧ …and in the browser\'s sharing dialog: archived, living, deleted, each in its own words', kept);
}

// ── ⑨ THE WAY BACK ───────────────────────────────────────────────────────────
{
  // a list written down here and judged by a release from before the mark: it is the name of a group that release does not know. So it gives nothing, as
  // before, and «everyone but the group» lets the conversation in, as that release does for every archived group. Nothing is refused that it used to give
  const BASES = ['scripts/fixtures/grants-read-lookup/base/src/grant-model.js.frozen', 'scripts/fixtures/grain-act-durable/release-a3f329c05/src/grant-model.js.frozen'];
  shelve(true); const at = taken(), Plain = tasks.create({ title: 'Plain crew back' }).id, row = (to, except = []) => [{ door: 'exit', resource: 'host-1:run', to, except }], facts = (ids, inherited) => ({ conversationKeys: ['claude:conv-me'], groupIds: ids, inheritedGroupIds: inherited });
  if (!at.ids.some(GM.holdsMark) || !at.inherited.some(GM.holdsMark)) throw new Error(`NOT FORMED: the list holds the marks of the archived group and the one above (${JSON.stringify(at)})`);
  const judged = (N) => { const x = facts([Plain, ...at.ids], at.inherited), v = (to, except) => { const a = N.admits(row(to, except), x); return a.ok ? 'in' : a.code; }; return { given: v([g(Low)]), above: v([g(Up)]), plain: v([g(Plain)]), all: v([everyone]), but: v([everyone], [g(Low)]), butUp: v([everyone], [g(Up)]) }; };
  const here = judged(GM), backs = BASES.map((f, i) => judged(M.load('src/grant-model.js', text(f), `release-${i}`)));
  ok(here.but === 'excepted' && here.butUp === 'excepted' && here.given === 'not_granted' && here.plain === 'in', '⑨ here: the archived group gives nothing and leaves out', here);
  ok(backs.every((b) => JSON.stringify(b) === JSON.stringify({ given: 'not_granted', above: 'not_granted', plain: 'in', all: 'in', but: 'in', butUp: 'in' })), `⑨ the same list in ${BASES.length} releases from before the mark: it gives nothing by the mark, its living group gives as ever, and the row that leaves the archived group out lets in, as those releases do`, backs);
}

for (const end of ends) { try { await end(); } catch (e) { ok(false, 'each engine ends', String(e && e.message)); } }
report();
