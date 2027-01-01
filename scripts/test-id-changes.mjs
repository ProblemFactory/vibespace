#!/usr/bin/env node
// A CHANGE OF A CONVERSATION'S ID IS FOLLOWED BY EVERYONE, ALSO BEHIND A HOLD AND A START (row B-f2a0, 主开发 r17366 / r17367). A resume may bring a conversation back under another id, and
// five stores keep something by it: the Task Groups, the message groups, the grants, the status record, For you. One whose file could not be read at that moment followed at its lift, by what the
// hub had in memory, or never; a hub that ended first had forgotten the change: a person's «taken out» mark and an «everyone but this one» grant let the conversation in again.
// Now every change stands in one small list (src/id-changes.js, src/server/id-changes-store.js), and each store has in its own file the number of the last one it followed.
//   ① the rules of the list: the number is a time made increasing, the bound, what a store still owes
//   ② the list on disk: its file, its own hold, a store that follows meanwhile, a step that throws
//   ③ the five stores, held at the change, and a hub that ends before they read: the next start follows; with the reds, a store at a time
//   ④ X to Y to X in one hold; followed twice; X opened again during the hold
//   ⑤ the message groups' one door, a grant whose write the disk refuses, a fork that waits, the wiring's lines
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { linesIn } from './lib/trail-lines.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (f) => path.join(ROOT, f), text = (f) => fs.readFileSync(at(f), 'utf8');
const { ok, report } = checker(), WD = armWatchdog({ capMs: 60e3 }), part = (t) => { console.log(t); WD.section(t.slice(0, 1)); };
const base = scratch('id-changes'); fs.rmSync(base, { recursive: true, force: true }); fs.mkdirSync(base, { recursive: true }); process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch { } });
const RULES = 'src/id-changes.js', LIST = 'src/server/id-changes-store.js', TG = 'src/task-groups.js', SS = 'src/session-status.js', TD = 'src/user-todos.js', GS = 'src/server/grants-store.js', GE = 'src/server/groups-engine.js', CS = 'src/channel-store.js', TW = 'src/server/task-groups-wiring.js';
const R = require(at(RULES)), GM = require(at('src/grant-model.js')), { leftIndex } = require(at('src/task-membership.js')), J = JSON.stringify;
const MC = mutantCopies('id-changes', ROOT);
const cut = (f, tag, ...pairs) => MC.load(f, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), text(f)), tag);
/** a copy of the list's file that asks a copy of its rules */
const listOver = (tag, ...pairs) => cut(LIST, `${tag}-list`, ["require('../id-changes.js')", `require(${J(MC.write(RULES, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), text(RULES)), tag))})`]);
const X = 'aaaaaaaa-1111-4000-8000-000000000001', Y = 'bbbbbbbb-2222-4000-8000-000000000002', C = 'cccccccc-3333-4000-8000-000000000003', Z = 'dddddddd-4444-4000-8000-000000000004';
const nameOf = (id) => ({ [X]: 'X', [Y]: 'Y', [C]: 'C', [Z]: 'Z' }[String(id).replace(/^claude:/, '')] || String(id));

part('① the rules of the list');
{
  const c = (from, to, at, more = {}) => ({ from, to, at, program: 'claude', ...more }), put = (list, facts, named) => { const r = R.withChange(list, facts, named); return r ? r.list : list; }, ns = (l) => l.changes.map((x) => x.n);
  const none = R.listOf(null), one = put(none, c(X, Y, 1000));
  ok(J(ns(one)) === '[1000]' && one.changes[0].at === 1000 && J(R.keysOf(one.changes[0])) === J([`claude:${X}`, `claude:${Y}`]) && R.keysOf({ ...one.changes[0], program: null }) === null, 'a change takes its time as its number, and is read back in the two forms the stores name a conversation by', one.changes);
  const same = put(put(one, c(Y, Z, 1000)), c(Z, X, 990));
  ok(J(ns(same)) === '[1000,1001,1002]' && same.changes[2].at === 990, 'two in one millisecond, and one by a clock that went back: each gets a number of its own, in their order, and keeps its time', same.changes);
  const above = R.withChange(one, c(Y, Z, 1500), 9000).change.n, held = R.withChange(one, c(Y, Z, 9500)).change.n;
  ok(above === 9001 && held === 9500, 'the next number is above the highest that any store has named, and, since it is a time, above what a store that cannot be asked may have followed', { above, held });
  ok(R.withChange(none, c(X, X, 5)) === null && R.withChange(none, c('', Y, 5)) === null && R.withChange(none, { from: X, to: Y }) === null && R.withChange(none, c(X, Y, 5, { program: 'no such: form' })).change.program === null, 'no change: one id, an empty one, no time; a program of another form is not known');
  const owes = (list, followed, o) => { const r = R.owedBy(list, followed, o); return `${r.from}: ${r.changes.map((x) => x.n).join()}${r.behind ? ' behind' : ''}`; };
  const three = put(put(one, c(Y, Z, 2000)), c(Z, X, 3000));
  ok(owes(three, 1000) === '1000: 2000,3000' && owes(three, 3000) === '3000: ' && owes(three, 0) === '0: 1000,2000,3000' && owes(three, 1000, { upTo: 2000 }) === '1000: 2000', 'a store follows what stands behind its number, in order, and no further than asked', [owes(three, 1000), owes(three, 0)]);
  ok(owes(three, undefined, { born: 3000 }) === '3000: ' && owes(three, undefined, { born: 2000 }) === '2000: 3000' && owes(three, 'x', { born: 3000 }) === '3000: ', 'a store with no number stands at the end of the list as this start found it: nothing of before, and all that comes after', owes(three, undefined, { born: 3000 }));
  const keptAt = (own, kept) => owes(three, own, { born: 3000, kept });
  ok(keptAt(undefined, 1000) === '1000: 2000,3000' && keptAt(undefined, 0) === '0: 1000,2000,3000' && keptAt(1000, 2000) === '1000: 2000,3000' && keptAt(2000, 1000) === '2000: 3000', 'what the list keeps of a store counts where that has no number, the begin of the list too; a file with a number stands by its own', [keptAt(undefined, 1000), keptAt(undefined, 0), keptAt(1000, 2000), keptAt(2000, 1000)]);
  ok(owes(three, 9000) === '9000: ', 'a number above the list\'s last one is «followed»', owes(three, 9000));
  let many = none; for (let i = 0; i < R.CHANGES_MAX + 3; i++) many = put(many, c(X, Y, 100 + i));
  ok(many.changes.length === R.CHANGES_MAX && many.gone === 102 && many.changes[0].n === 103 && owes(many, 101).endsWith(' behind') && !owes(many, 102).endsWith(' behind') && !owes(many, undefined, { born: 602 }).endsWith(' behind') && owes(many, undefined, { born: 50 }).endsWith(' behind') && ns(put(many, c(X, Y, 1))).at(-1) === 603, 'the list keeps the newest, says up to which number it has let go, and knows a store that was behind that', { gone: many.gone, first: many.changes[0].n });
  const odd = R.listOf({ changes: [{ n: 5, from: X, to: Y, at: 5, program: 'claude' }, { n: 6, of: 'a later version' }, null], gone: 4 });
  ok(J(ns(odd)) === '[5]' && odd.odd.length === 2 && odd.gone === 4 && R.endOf(odd) === 5 && R.endOf({ changes: [], gone: 4 }) === 4, 'an entry this version cannot read is followed by nobody and kept', odd);
  ok(J(R.placesOf({ waits: { 'a store': 7, another: 'x', 'a third': -1, 'a fourth': 0, 'a fifth': { at: 5 } } })) === '{"a store":7,"a fourth":0}' && J([R.placesOf(null), R.placesOf({ waits: [3] }), R.placesOf({ waits: { 'a store': null } })]) === '[{},{},{}]', 'who is remembered is a name with the number it stands at, and nothing else is taken for one');
  // row B-4e07: what the run's note says of who pays, there and back; of a damaged one what can be read, and nothing where that is nothing
  const noted = (x) => { const c = R.changeOf({ n: 1, from: X, to: Y, at: 1, noted: x }), again = c && R.changeOf(JSON.parse(J(c))); return J(again && again.noted) === J(c.noted) ? J(c.noted) || 'none' : 'another one'; }, WORDS = { at: 5, wall: true, since: true, off: 'sub-b2' };
  ok(J([WORDS, { at: 5 }, { off: 'sub-b2' }, { ...WORDS, account: 7 }, { at: 5.5, wall: true, since: 1, off: 'no id' }, { at: '5', off: { id: 'sub-b2' }, since: true }, 'sub-b2', null].map(noted)) === J([J(WORDS), '{"at":5}', '{"off":"sub-b2"}', J(WORDS), 'none', '{"since":true}', 'none', 'none']), 'what a change says of the account that waits goes through the file as it was; a word of it that cannot be read is left out, and takes none of the others with it', null);
  const waits = R.changeOf({ n: 1, from: X, to: Y, at: 1, forks: [{ name: 'webui:w-f', owes: ['g1', 7, ''] }, { name: '' }, null], forkWaits: true });
  ok(J(waits.forks) === '[{"name":"webui:w-f","owes":["g1"]}]' && waits.forkWaits === true, 'the forks that waited at the change stand with it', waits);
  const on = (done, i = 0) => { const r = R.onward(three, three.changes[i], new Set(done)); return r && nameOf(r.to); };
  ok(on([]) === 'Y' && on([2000]) === 'Z' && on([3000]) === 'Y' && on([2000, 3000]) === null && on([3000], 1) === 'X' && three.changes[0].to === Y, 'one followed late goes where the conversation stands by the later ones that were followed already, and nowhere where that is where it began', [on([]), on([2000]), on([3000]), on([2000, 3000]), on([3000], 1)]);
}

/** the writer's own place: what a store handed it is written now */
const WRITER = require(at('src/store-writer.js')).storeWriter();
const quiet = (fn) => { const keep = ['log', 'warn'].map((k) => [k, console[k]]), back = () => { for (const [k, f] of keep) console[k] = f; }; let r; for (const [k] of keep) console[k] = () => { }; try { r = fn(); } catch (e) { back(); throw e; } if (r && typeof r.then === 'function') return r.finally(back); back(); return r; };
const FILES = { 'the Task Groups': 'task-groups.json', 'the status record': 'session-status.json', 'For you': 'user-todos.json', 'the message groups': 'channels/groups.json', 'the grants': 'grants.json', 'the list': 'id-changes.json' }, KEEPERS = Object.keys(FILES).slice(0, 5);
const fileOf = (dir, who) => path.join(dir, FILES[who]);
/** its file cannot be read: a folder stands in its place, until `reads` */
const holds = (dir, who) => { const f = fileOf(dir, who); if (fs.existsSync(f)) fs.renameSync(f, `${f}.kept`); fs.mkdirSync(f); fs.writeFileSync(path.join(f, 'x'), 'x'); };
const reads = (dir, who) => { const f = fileOf(dir, who); fs.rmSync(f, { recursive: true }); if (fs.existsSync(`${f}.kept`)) fs.renameSync(`${f}.kept`, f); };
const onDisk = (dir, who) => { try { return JSON.parse(fs.readFileSync(fileOf(dir, who), 'utf8')); } catch (e) { return e.code || 'torn'; } };
const until = async (fact) => { for (const end = Date.now() + 5000; !fact() && Date.now() < end;) await new Promise((r) => setTimeout(r, 5)); };
const NEVER = { firstMs: 3600e3, maxMs: 3600e3 };
/** the files as an older version wrote them: no number */
const strip = (dir, whom = KEEPERS) => { for (const k of whom) { const d = onDisk(dir, k); delete d.followed; fs.writeFileSync(fileOf(dir, k), J(d)); } };
/** the disk takes no write of this file on either road of the writer (its thread's, the loop's own at a flush): a folder stands where each temp goes, until `takes` */
const temps = (dir, who) => ['', '-w'].map((end) => `${fileOf(dir, who)}.tmp-${process.pid}${end}`), refuses = (dir, who) => temps(dir, who).forEach((f) => fs.mkdirSync(f)), takes = (dir, who) => temps(dir, who).forEach((f) => fs.rmdirSync(f));
/** the hub ended with a write owed: the next start has the files as the disk has them (a folder of its own: this process's writer still holds what the first one owes) */
const killed = (dir) => { const next = `${dir}-next`; fs.cpSync(dir, next, { recursive: true, filter: (f) => !f.includes('.tmp-') }); return next; };
/** the journal's word for grants gone by a new id whose write the disk refused */
const OWED = 'go by a conversation\'s new id in memory and are not on disk yet';
/** a copy of the list that remembers only whose file was not read yet */
const BY_READ = (tag) => cut(LIST, tag, ['if (!numbered(k) && !(k.store in waits))', 'if (k.file === undefined && !(k.store in waits))']);

part('② the list on disk');
{
  const IDS = require(at(LIST)), dirOf = (tag) => { const d = path.join(base, tag); fs.mkdirSync(d, { recursive: true }); return d; };
  const listAt = (dir, mod = IDS, lines = []) => Object.assign(mod.create({ dataDir: dir, log: (l) => lines.push(l) }), { lines, flush: () => WRITER.flushSync([fileOf(dir, 'the list')]) });
  const d1 = dirOf('list-disk'), a = listAt(d1), ch = a.add({ from: X, to: Y, at: 1000, program: 'claude', forks: [], forkWaits: false }); a.flush(); a.stop();
  const f = fileOf(d1, 'the list'), b = listAt(d1);
  ok(ch.n === 1000 && (fs.statSync(f).mode & 0o777) === 0o600 && J(onDisk(d1, 'the list').changes) === J([ch]) && b.born() === 1000 && J(b._list().changes) === J([ch]), 'a change is written at once, for this user alone, and the next start reads it', onDisk(d1, 'the list'));
  // a store of the simplest kind: what it moved, in order, in a document of its own
  const store = (list, doc = {}, name = 'a store', some = () => 1, opts = {}) => { const s = { doc, went: [], asked: 0 }; s.k = list.keeper(name, () => { s.asked++; s.last = s.follow(); }, opts); s.follow = (o) => s.k.follow(doc, (c) => { s.went.push(`${nameOf(c.from)}${nameOf(c.to)}`); return some(c); }, o); return s; };
  const s1 = store(b, { followed: 0 }), first = s1.follow(), again = s1.follow();
  ok(s1.went.join() === 'XY' && s1.doc.followed === 1000 && first.save && !again.save && b.lines.some((l) => l.includes('a store follows now what changed before this start')), 'a store behind it follows once, its number goes along, and the journal says that it came late', { first, again, lines: b.lines });
  const s2 = store(b), s2first = s2.follow();
  ok(s2.went.length === 0 && s2.doc.followed === 1000 && !s2first.save, 'one with no number stands at the end of it: nothing of before is moved', s2.doc);
  // whoever has gone past a change writes its number, also where nothing moved (an older version keeps that number, and gives the earlier id things of its own)
  const d5 = dirOf('list-no-write'), l5 = listAt(d5), s5 = store(l5, { followed: 0 }, 'a store', (c) => (c.from === X ? 0 : 1)), saves = [s5.follow().save];
  l5.add({ from: X, to: Y, at: 100, program: 'claude' }); saves.push(s5.follow().save, s5.doc.followed); l5.add({ from: Y, to: Z, at: 200, program: 'claude' }); saves.push(s5.follow().save, s5.doc.followed); l5.flush(); l5.stop();
  const l6 = listAt(d5), s6 = store(l6, { followed: 100 }, 'a store', () => 0), s7 = store(l6, { followed: 200 }, 'another'); const g6 = s6.follow(); saves.push(g6.save, s6.doc.followed, s6.follow().save, s7.follow().save);
  ok(J(saves) === '[false,true,100,true,200,true,200,false,false]' && !l6.lines.some((l) => l.includes('follows now')), 'a change asks each store for a write, for the number alone too; what a start goes through is written once, and is said only where something moved', { saves, g6, lines: l6.lines });
  // one whose file loses its number to an older version (`loses`): where it stands is remembered here at every change, until what it followed is on the disk
  const losing = (tag, opts) => { const d = dirOf(tag), l = listAt(d), s = store(l, { followed: 40 }, 'a store', () => 1, opts), w = () => { if (WRITER.pending(fileOf(d, 'the list'))) l.flush(); return J(onDisk(d, 'the list').waits); }; s.follow(); l.add({ from: X, to: Y, at: 100, program: 'claude' }); s.follow(); const first = w(); s.k.landed(s.doc); const on = w(); l.add({ from: Y, to: Z, at: 200, program: 'claude' }); const next = w(); s.follow(); const then = w(); s.k.landed(s.doc, 100); const early = w(); s.k.landed(s.doc); const last = w(); l.stop(); return [first, on, next, then, early, last].map((x) => (x ? x.replace(/"/g, '') : 'nobody')).join(' '); };
  const lo = [losing('list-loses', { loses: true }), losing('list-keeps')];
  ok(lo[0] === '{a store:40} nobody {a store:100} {a store:100} {a store:100} nobody' && lo[1] === 'nobody nobody nobody nobody nobody nobody', 'a store whose file an older version writes without the number is remembered by the one its file has, at each change, till what it followed is on the disk, and a write of before that one does not end it; one whose file keeps the number is not', lo);
  // …and what the list's own file remembers of one whose file had a number counts no more once the list reads
  const remembered = async (tag, mod = IDS) => {
    const d = dirOf(tag); fs.writeFileSync(fileOf(d, 'the list'), J({ v: 1, changes: [{ n: 1000, from: X, to: Y, at: 1000, program: 'claude' }, { n: 2000, from: Y, to: Z, at: 2000, program: 'claude' }], waits: { 'a store': 500, 'one that loses it': 900, another: 1000 } })); holds(d, 'the list');
    const l = listAt(d, mod), s = store(l, { followed: 2000 }), t = store(l, { followed: 1000 }, 'one that loses it', () => 1, { loses: true }), u = store(l, {}, 'another'), three = [s, t, u]; for (const x of three) x.follow();
    reads(d, 'the list'); await l._again(); l.add({ from: Z, to: C, at: 3000, program: 'claude' }); l.flush(); l.stop(); return `${J(onDisk(d, 'the list').waits).replace(/"/g, '')} ${three.map((x) => x.went.join() || 'none').join(' ')}`;
  };
  const re = [await remembered('list-remembers'), await remembered('red-list-remembers', cut(LIST, 'red-list-remembers', ['for (const k of keepers) byItsFile(k, waits);', '']))];
  ok(re[0] === '{one that loses it:1000,another:1000} none YZ YZ' && re[1].startsWith('{a store:500,one that loses it:900,'), 'the list reads again, and one it remembered whose file has a number is remembered by that one, or not at all (RED: an older one comes back, from which the next start would follow once that file has lost its own)', re);
  const RED1 = listOver('red-begin', ['numberOf(followed) ?? kept ?? born', 'numberOf(followed) ?? 0']), r1 = store(listAt(d1, RED1)); r1.follow();
  ok(r1.went.join() === 'XY', 'RED (no number read as the begin of the list): what stands under the earlier id by now goes to the conversation that left it', r1.went);
  // (b): the store's write landed and the list's did not: the next change must not get the number that store has
  const next = (mod, tag = 'real') => { const l = listAt(dirOf(`list-lost-${tag}`), mod), s = store(l, { followed: 5000 }); s.follow(); const n = l.add({ from: Y, to: Z, at: 4000, program: 'claude' }); s.follow(); return `${n.n} ${s.went.join()}`; };
  const RED2 = listOver('red-count', ['Math.max(numberOf(Math.floor(at)) || 1, endOf(list) + 1, named + 1)', 'Math.max(numberOf(Math.floor(at)) || 1, endOf(list) + 1)']);
  const ahead = [next(IDS), next(RED2, 'red')];
  ok(ahead[0] === '5001 YZ' && ahead[1] === '4000 ', 'a store ahead of the list has followed what it names, and the next change is above that (RED, by the list\'s own end alone: the change is taken for followed, and that store never moves)', ahead);
  const count = (mod, tag = 'real') => { const l = listAt(dirOf(`list-held-store-${tag}`), mod), n = l.add({ from: Y, to: Z, at: 9000, program: 'claude' }), s = store(l, { followed: 7 }); s.follow(); return s.went.join() || `none, by ${n.n}`; };
  const RED3 = listOver('red-by-count', ['Math.max(numberOf(Math.floor(at)) || 1, endOf(list) + 1, named + 1)', 'endOf(list) + 1']);
  const unasked = [count(IDS), count(RED3, 'red')];
  ok(unasked[0] === 'YZ' && unasked[1] === 'none, by 1', 'and one that could not be asked its number, since it was held, follows a later change all the same (RED, a count: it is taken for followed)', unasked);
  // the bound
  const d3 = dirOf('list-bound'), full = listAt(d3); for (let i = 0; i < R.CHANGES_MAX + 2; i++) full.add({ from: X, to: Y, at: 100 + i, program: 'claude' }); full.flush(); full.stop();
  const fl = listAt(d3), s3 = store(fl, { followed: 50 }); s3.follow(); s3.follow();
  ok(s3.went.length === R.CHANGES_MAX && fl.lines.filter((l) => l.includes('too_many_changes')).length === 1 && onDisk(d3, 'the list').gone === 101, 'a store behind the bound follows what stands there, and the journal says so by a code, once', { went: s3.went.length, lines: fl.lines.map((l) => l.slice(0, 160)) });
  // what this version cannot read is kept
  const d4 = dirOf('list-odd'); fs.writeFileSync(fileOf(d4, 'the list'), J({ v: 1, changes: [{ n: 3, kind: 'of a later version' }] })); const od = listAt(d4); od.add({ from: X, to: Y, at: 10, program: 'claude' }); od.flush();
  ok(onDisk(d4, 'the list').changes.length === 2 && od.lines.some((l) => l.includes('a form this version does not know')), 'an entry of a later version stands in the file still', onDisk(d4, 'the list'));
  // a step that throws
  const th = listAt(dirOf('list-throws')), doc = { followed: 0 }, went = [], k = th.keeper('a store', () => { }), c1 = th.add({ from: X, to: Y, at: 10, program: 'claude' }), c2 = th.add({ from: Y, to: Z, at: 20, program: 'claude' });
  k.follow(doc, (c) => { if (c.from === X) throw Object.assign(new Error('planted'), { code: 'EPLANTED' }); went.push(nameOf(c.to)); return 1; });
  ok(went.join() === 'Z' && doc.followed === 20 && J(th.went(c1, 'a store')) === '{"failed":"EPLANTED"}' && th.went(c2, 'a store') === 1 && th.went(c2, 'another') === undefined && th.lines.some((l) => l.includes('did not follow it (EPLANTED)')), 'a step that throws is said and passed: the store reads, and the next change is followed', th.lines);
  // THE LIST ITSELF HELD, at a start: what stands in it is not known, and a new change comes
  const late = async (tag, mod, lift = true) => {
    const d = dirOf(tag), l0 = listAt(d); l0.add({ from: X, to: Y, at: 1000, program: 'claude' }); l0.flush(); l0.stop(); holds(d, 'the list');
    const l = listAt(d, mod), s = store(l, { followed: 500 }), t = store(l), told = []; l.whenRead(() => told.push(s.went.join())); s.follow(); t.follow(); const during = `${s.went.join() || 'none'} at ${s.doc.followed}`, now = l.add({ from: Y, to: Z, at: Date.now() + 5, program: 'claude' }); s.follow(); s.follow(); t.follow();
    const mid = `${s.went.join()} at ${s.doc.followed}`, midT = t.doc.followed === undefined; reads(d, 'the list'); if (lift) await l._again(); l.flush();
    const r = { during, mid, now: s.went.join(), end: s.doc.followed === now.n, asked: s.asked, saves: !!(t.last && t.last.save), noNumber: `${t.went.join()} ${midT}`, told: told.join(' | '), lasts: l.lasts(), disk: (onDisk(d, 'the list').changes || []).length }; l.stop(); return r;
  };
  const L = await late('list-held', IDS), RED4 = cut(LIST, 'red-number-moves', ['if (hold.held()) done.add(c.n); else { doc.followed = c.n; done.delete(c.n); save = true; }', 'doc.followed = c.n;']), L4 = await late('red-list-held', RED4);
  ok(L.during === 'none at 500' && L.mid === 'YZ at 500' && L.now === 'YZ,XZ' && L.end && L.asked === 1 && L.saves && L.noNumber === 'YZ true' && L.told === 'YZ,XZ' && L.lasts && L.disk === 2, 'the list could not be read at the start, and an id changed before it read: the store follows that one, its number waits, and at the read it follows the older one too, to where that conversation stands by now, and that is written: what it wrote meanwhile has the earlier number; whoever goes by a store\'s word is told once, behind it', L);
  ok(L4.now === 'YZ', 'RED (the number moves on meanwhile): the older change is passed over for good', L4);
  // …and what one document of a store has followed in that time, another one of it has not
  const two = (tag, mod) => { const d = dirOf(tag); fs.writeFileSync(fileOf(d, 'the list'), J({ v: 1, changes: [] })); holds(d, 'the list'); const l = listAt(d, mod), k = l.keeper('a store'), w = []; l.add({ from: X, to: Y, at: Date.now() + 5, program: 'claude' }); for (const doc of [{ followed: 1, id: 'a' }, { followed: 1, id: 'b' }]) k.follow(doc, () => { w.push(doc.id); return 1; }); l.stop(); return w.join(); };
  const docs = [two('list-two-docs', IDS), two('red-two-docs', cut(LIST, 'red-two-docs', ['passed.get(doc) || passed.set(doc, new Set()).get(doc)', 'passed.get(me) || passed.set(me, new Set()).get(me)']))];
  ok(docs[0] === 'a,b' && docs[1] === 'a', 'each document of a store follows for itself also while the list cannot be read (RED, counted by the store: the second is left behind)', docs);
  // a file that was not there at the start and is, at the first write
  const d8 = dirOf('list-appears'), l8 = listAt(d8), s8 = store(l8, { followed: 0 }); s8.follow(); fs.writeFileSync(fileOf(d8, 'the list'), J({ v: 1, changes: [{ n: 50, from: C, to: X, at: 50, program: 'claude' }] }));
  l8.add({ from: X, to: Y, at: 100, program: 'claude' }); s8.follow(); quiet(() => l8.flush()); await until(() => !l8.lasts()); const metHeld = !l8.lasts(); await l8._again(); l8.flush(); const joinedOnDisk = (onDisk(d8, 'the list').changes || []).map((c) => c.n).join(); l8.stop();
  // …and what a store landed in that time stands in its file with the number it had then
  const landedIn = async (tag, mod = IDS) => { const d = dirOf(tag), l = listAt(d, mod), s = store(l, { followed: 40 }, 'a store', () => 0, { loses: true }), put = (n) => { l.add({ from: X, to: Y, at: n, program: 'claude' }); s.follow(); };
    s.follow(); fs.writeFileSync(fileOf(d, 'the list'), J({ v: 1, changes: [] })); put(100); quiet(() => l.flush()); await until(() => !l.lasts()); const held = !l.lasts(); s.k.landed(s.doc); await l._again(); put(200); l.flush(); l.stop(); return `${held ? 'held, ' : ''}${J(onDisk(d, 'the list').waits).replace(/"/g, '')}`; };
  const li = await landedIn('landed-held'), liRed = await landedIn('red-landed-held', cut(LIST, 'red-landed-held', ['me.file = n; if (hold.held() || !(store in waits)) return;', 'if (hold.held()) return; me.file = n; if (!(store in waits)) return;']));
  ok(li === 'held, {a store:100}' && liRed === 'held, {a store:40}', 'what a store wrote while the list could not be read is remembered by the number it has (RED, not heard then: by the number it had before)', { li, liRed });
  ok(metHeld && s8.went.join() === 'XY' && joinedOnDisk === '50,100' && l8.lines.filter((l) => l.includes('list_appeared')).length === 1, 'a list that was not there at the start and is there at the first write is not written over: its changes join, whoever has gone on by then does not follow them, and the journal says so by a code (the limit)', { metHeld, went: s8.went, joinedOnDisk, lines: l8.lines });
}

/** what is owed for these files is written; twice, for what one of them says as it lands may be owed by another (the list remembers the grants until then) */
const landAll = (files) => { for (let i = 0; i < 2; i++) WRITER.flushSync(files.filter((f) => WRITER.pending(f))); };
// ── the hub: the five real stores under the real hook, over one folder ──
const keysIn = (l) => [...new Set((l || []).map(nameOf))].sort().join('');
const EV = ['browser-profile', 'bp-0000f2a0'], BUT = ['exit', 'h9:use'];
function hub(dir, { mods = {}, held = false } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const M = (f) => mods[f] || require(at(f)), lines = [], log = (l) => lines.push(String(l)), runs = new Map();
  return quiet(() => {
    const list = M(LIST).create({ dataDir: dir, log }), grants = M(GS).create({ dataDir: dir, log, idChanges: list });
    const tasks = new (M(TG).TaskGroupManager)({ dataDir: dir, homeDir: path.join(dir, 'home'), idChanges: list, onChange() { }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: NEVER });
    const status = new (M(SS).SessionStatusManager)({ dataDir: dir, idChanges: list }), todos = new (M(TD).UserTodoManager)({ dataDir: dir, expirySweepMs: 0, unreadRetry: NEVER, idChanges: list });
    const said = { info() { }, log() { }, warn: log }, store = M(CS).createChannelStore({ dir: path.join(dir, 'channels'), log: said, ...(held ? { heldRetry: { firstMs: 5, maxMs: 10 } } : {}) });
    const eng = M(GE).create({ store, broadcast() { }, roster: () => [...runs.values()].map((s) => ({ cid: s.claudeSessionId, name: s.name, groups: ['tg1'], reachability: null })), log: said, idChanges: list });
    const run = (cid, name = cid) => { const s = { backend: 'claude', claudeSessionId: cid, backendSessionId: cid, name, mode: 'chat' }; runs.set(`w-${name}`, s); return s; };
    const change = (from, to, over = {}) => { const s = [...runs.values()].find((r) => r.claudeSessionId === from) || run(from); s.claudeSessionId = s.backendSessionId = to;
      return quiet(() => M(TW).followIdChange({ session: s, oldId: from, newId: to, copy: true }, { activeSessions: runs, grants, tasks, sessionStatus: status, userTodos: todos, changes: list, messageGroups: (a, b) => eng.conversationMoved(a, b), keyOf: (_s, id) => `claude:${id}`, log, ...over })); };
    const files = () => Object.values(FILES).map((f) => path.join(dir, f));
    return { dir, list, grants, tasks, status, todos, store, eng, runs, run, change, lines,
      settled: () => store.groups.update(() => store.groups.unchanged).catch(() => { }), land: () => quiet(() => landAll(files())),
      /** the hub ends: what is owed is written, nothing of it goes on */
      end: async () => { await store.groups.update(() => store.groups.unchanged).catch(() => { }); quiet(() => { landAll(files()); list.stop(); todos.stop(); status._hold.stop(); store.close(); }); } };
  });
}
/** what X has: a member of one Task Group and taken out of another by a person, a status, a notice, a place in a message group, a grant and an «everyone but X» */
async function made(tag) {
  const dir = path.join(base, tag), h = hub(dir), [kX, kC] = [X, C].map((id) => `claude:${id}`);
  h.run(X, 'alpha'); h.run(C, 'gamma');
  quiet(() => { h.tasks.create({ title: 'In it', sessions: [kX, kC] }); const g = h.tasks.create({ title: 'Out of it', sessions: [kX, kC] }).id; h.tasks.unbind(g, kX); h.status.setByAgent(kX, { state: 'working', reason: 'its work' }); h.todos.add(kX, { text: 'its notice', origin: 'agent' }); });
  await h.eng.create({ by: X, name: 'one group', members: [C], quiet: true });
  h.grants.setMany([{ door: EV[0], resource: EV[1], to: [{ kind: 'conversation', key: X }] }, { door: BUT[0], resource: BUT[1], to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: X }] }], 'user');
  await h.end(); return dir;
}
/** whose each of them is now, one letter a store: X, Y, or both; the grants: who is let in by the one, and who by the other */
const whose = {
  'the Task Groups': (h) => { const t = Object.values(h.tasks._state.tasks), of = (title) => t.find((g) => g.title === title) || {}; return `in ${keysIn((of('In it').sessions || []).filter((k) => !k.endsWith(C)))}, out ${keysIn([...leftIndex(of('Out of it').left).keys()])}`; },
  'the status record': (h) => keysIn(Object.keys(h.status._state.statuses).filter((k) => (h.status._state.statuses[k] || {}).reason === 'its work')),
  'For you': (h) => keysIn(h.todos._state.items.filter((i) => i.text === 'its notice').map((i) => i.sessionKey)),
  'the message groups': (h) => keysIn(Object.values(h.store.groups.live().groups).flatMap((g) => g.members.map((m) => m.member)).filter((id) => id !== C)),
  'the grants': (h) => { const may = ([d, r], id) => GM.admits(h.grants.rowsFor(d, r), { conversationKeys: [id] }).ok; return `one ${[X, Y].filter((id) => may(EV, id)).map(nameOf).join('')}, but ${[X, Y].filter((id) => !may(BUT, id)).map(nameOf).join('')}`; },
};
/** (a mark of who was taken out goes on with the conversation and keeps the id it had: both stay out) */
const ALL = (id) => ({ 'the Task Groups': `in ${id}, out ${id === 'Y' ? 'XY' : id}`, 'the status record': id, 'For you': id, 'the message groups': id, 'the grants': `one ${id}, but ${id}` });
const all = (h) => Object.fromEntries(KEEPERS.map((k) => [k, whose[k](h)]));

part('③ held at the change, and the hub ends before they read');
{
  /** X goes on as Y while `held` cannot be read; the hub ends; then all of them read, and a hub starts */
  const scene = async (tag, held, { mods = {}, second = mods, first = () => { }, between = () => { } } = {}) => {
    const dir = await made(tag); first(dir); for (const k of held) holds(dir, k);
    const one = hub(dir, { mods }); one.run(X, 'alpha'); one.run(C, 'gamma'); await one.settled(); one.change(X, Y); await one.settled(); const then = all(one), said = one.lines.filter((l) => l.includes(' copy: ')); await one.end(); const left = onDisk(dir, 'the list'), numbers = () => Object.fromEntries(KEEPERS.map((k) => [k, onDisk(dir, k).followed])), mid = numbers();
    for (const k of held) reads(dir, k); between(dir);
    const two = hub(dir, { mods: second }); await two.settled(); const now = all(two); await two.end(); const disk = numbers(); return { mid, then, now, said, late: two.lines.filter((l) => l.includes('follows now what changed before this start')), disk, dir, left };
  };
  const none = await scene('none-held', []);
  ok(J(none.then) === J(ALL('Y')) && J(none.now) === J(ALL('Y')) && none.said.length === 1 && !none.said[0].includes('not moved') && none.late.length === 0, 'all of them read: everything goes along at the change, said in one line, and a start finds nothing to do', none);
  ok(KEEPERS.every((k) => none.disk[k] === none.disk[KEEPERS[0]] && Number.isSafeInteger(none.disk[k])), 'and each has the number of that change in its own file', none.disk);
  const five = await scene('all-held', KEEPERS);
  ok(J(five.now) === J(ALL('Y')) && five.late.length === 5 && ['Task Groups (TASK_GROUPS_UNREAD, moves when it reads)', 'message groups (held, move when they read)', 'grants (store_unreadable)', 'status (held, moves when it reads)', 'To-do (todos-unread, moves when it reads)'].every((w) => five.said[0].includes(w)), 'none of the five could be read at the change, the journal says so by name, and the hub ends: the next start has all of it under the new id', { now: five.now, said: five.said, late: five.late });
  for (const k of KEEPERS) {
    const r = await scene(`one-held-${KEEPERS.indexOf(k)}`, [k]), rest = KEEPERS.filter((o) => o !== k);
    ok(rest.every((o) => r.then[o] === ALL('Y')[o]) && r.now[k] === ALL('Y')[k] && r.late.length === 1 && r.late[0].includes(k), `${k} held: the four others go at the change, this one at the next start`, { then: r.then, now: r.now, late: r.late });
  }
  // RED: the one place of each, taken out of its store
  const PLACES = { 'the Task Groups': [TG, 'const went = !!this._ids && this._followIds().save;', 'const went = false;'], 'the status record': [SS, 'if (this._ids && !this._hold.held()) this.followIds();   // where', '   // where'], 'For you': [TD, 'if (this._ids) this.followIds({ upTo: this._idChanges.born() });', ''], 'the message groups': [GE, 'if (ids) store.groups.first((gr, upTo) => {', 'if (ids) ((...x) => x)((gr, upTo) => {'], 'the grants': [GS, 'if (ids && !unreadable) followAndSay();   // before', '   // before'] };
  for (const k of KEEPERS) {
    const [f, a, b] = PLACES[k], r = await scene(`red-place-${KEEPERS.indexOf(k)}`, [k], { second: { [f]: cut(f, `red-place-${KEEPERS.indexOf(k)}`, [a, b]) } });
    ok(r.now[k] === ALL('X')[k], `RED (${k} not asked where its file becomes its memory): it has the earlier id for good`, r.now);
  }
  // an older version wrote the files anew: no number, and what they have under the earlier id may be of whoever has it by now
  const older = async (tag, second = {}) => { const was = {}; return scene(tag, [], { second, first: (dir) => { for (const k of KEEPERS) was[k] = onDisk(dir, k); }, between: (dir) => { for (const k of KEEPERS) fs.writeFileSync(fileOf(dir, k), J(was[k])); strip(dir); } }); };
  const fresh = await older('no-number'), begin = await older('red-no-number', { [LIST]: listOver('red-no-number', ['numberOf(followed) ?? kept ?? born', 'numberOf(followed) ?? 0']) });
  ok(J(fresh.then) === J(ALL('Y')) && J(fresh.now) === J(ALL('X')) && fresh.late.length === 0 && J(begin.now) === J(ALL('Y')), 'stores that read, and have no number: nothing of before is followed (RED, from the begin of the list: what whoever has the earlier id by now got goes to the other one)', { now: fresh.now, red: begin.now });
  // THE FIRST LIFE OF THIS VERSION, and a store cannot be read in all of it: no number, and nobody could tell that it stood before the change
  const firstLife = await scene('first-life', KEEPERS, { first: strip }), waiting = firstLife.left, forgets = await scene('red-first-life', KEEPERS, { first: strip, mods: { [LIST]: cut(LIST, 'red-first-life', ['for (const k of keepers) if (!numbered(k) && !(k.store in waits)) waits[k.store] = Number.isInteger(k.file) ? k.file : born;', '']) } });
  ok(J(firstLife.now) === J(ALL('Y')) && firstLife.late.length === 5 && J(Object.keys(waiting.waits).sort()) === J([...KEEPERS].sort()) && KEEPERS.every((k) => waiting.waits[k] === 0 && firstLife.disk[k] === waiting.changes[0].n), 'the first hub of this version could read none of the five while an id changed, and ended: the list keeps where each stood, and the next start follows', { now: firstLife.now, waits: waiting.waits, disk: firstLife.disk });
  ok(J(forgets.now) === J(ALL('X')), 'RED (that is not kept): the change is before the end of the list, and nobody follows it any more', forgets.now);
  // …and could read all of them, but nothing it wrote landed: the files stand as before, with no number (the grants are remembered in the list till their write lands: their half is in ⑤)
  const FOUR = KEEPERS.filter((k) => k !== 'the grants'), unlanded = (tag, mods) => { const was = {}; return scene(tag, [], { mods, first: (dir) => { strip(dir); for (const k of FOUR) was[k] = fs.readFileSync(fileOf(dir, k)); }, between: (dir) => { for (const k of FOUR) fs.writeFileSync(fileOf(dir, k), was[k]); } }); };
  const ul = await unlanded('first-life-read'), ulRed = await unlanded('red-first-life-read', { [LIST]: BY_READ('red-first-life-read') });
  ok(J(ul.then) === J(ALL('Y')) && J(ul.now) === J(ALL('Y')) && ul.late.length === 4 && FOUR.every((k) => ulRed.now[k] === ALL('X')[k]), 'the first hub of this version read them all, an id changed, and it was killed before their writes landed: the next start follows (RED, remembered only for whose file was not read: the change is behind the end of the list, and nobody follows it)', { now: ul.now, late: ul.late, red: ulRed.now });
  // …and once the grants have it on the disk, nobody is remembered for them: an older version writes that file without a number, with what it gave the earlier id
  const olderGrants = async (tag, mods = {}) => { const { dir } = await scene(tag, ['the grants'], { first: strip, mods }), d = onDisk(dir, 'the grants'); delete d.followed; d.rows.find((r) => r.resource === EV[1]).to[0].key = X; fs.writeFileSync(fileOf(dir, 'the grants'), J(d)); const h = hub(dir, { mods }), now = whose['the grants'](h); await h.end(); return now; };
  const og = await olderGrants('grants-older'), ogRed = await olderGrants('red-grants-older', { [GS]: cut(GS, 'red-grants-older', ['if (ids) ids.landed(place, f.number);', '']) });
  ok(og === 'one X, but Y' && ogRed === 'one Y, but Y', 'the grants followed at the second start and wrote it; an older version then gave the earlier id, opened again, a grant: that stays its own (RED, remembered still: it goes to the conversation that left)', { og, ogRed });
  // AN OLDER VERSION IN BETWEEN keeps the number of the other four: it has to be on the disk also where the change moved nothing there. The grants write it too: one law for all (r17515)
  const Z2 = '99999999-9999-4000-8000-000000000009', SAME = ['the status record', 'For you', 'the message groups', 'the grants'];
  const untouched = async (tag, mods = {}) => {
    const dir = await made(tag), h = hub(dir, { mods }); h.run(Z, 'delta'); h.change(Z, Z2); await h.settled(); await h.end(); const n = onDisk(dir, 'the list').changes.at(-1).n, have = SAME.filter((k) => onDisk(dir, k).followed === n);
    const d = onDisk(dir, 'the status record'); d.statuses[`claude:${Z}`] = { ...Object.values(d.statuses)[0], reason: 'of an older version' }; fs.writeFileSync(fileOf(dir, 'the status record'), J(d));
    const two = hub(dir, { mods }), whoseIs = keysIn(Object.keys(two.status._state.statuses).filter((k) => two.status._state.statuses[k].reason === 'of an older version')); await two.end(); return { have: have.length, whoseIs };
  };
  const ut = await untouched('older-between'), utRed = await untouched('red-older-between', { [LIST]: cut(LIST, 'red-older-between', ['done.delete(c.n); save = true; }', 'if (done.delete(c.n)) save = true; }']) });
  ok(ut.have === 4 && ut.whoseIs === 'Z' && utRed.have === 0 && utRed.whoseIs !== 'Z', 'a change that moves nothing in a store writes its number all the same: what an older version gives the earlier id after it stays that one\'s (RED, a number alone not written: it goes along at the next start)', { ut, utRed });
  // …and also where there is nothing in it any more: its file has the number of when there was
  const IN = { 'the Task Groups': ['tasks', {}], 'the status record': ['statuses', {}], 'For you': ['items', []], 'the message groups': ['groups', {}], 'the grants': ['rows', []] }, emptied = (dir) => { for (const k of KEEPERS) { const d = onDisk(dir, k); d[IN[k][0]] = IN[k][1]; fs.writeFileSync(fileOf(dir, k), J(d)); } };
  const behind = async (tag, held, mods = {}) => { const r = await scene(tag, held, { first: emptied, mods }), n = r.left.changes[0].n; return `${KEEPERS.filter((k) => r.mid[k] !== n).length} then, ${KEEPERS.filter((k) => r.disk[k] !== n).join() || 'none'}`; };
  const em = [await behind('emptied', []), await behind('emptied-held', KEEPERS)], emRed = [await behind('red-emptied', [], { [SS]: cut(SS, 'red-emptied', ['if (r.save) this._save();', 'if (r.save && Object.keys(this._state.statuses).length) this._save();']) }), await behind('red-emptied-held', KEEPERS, { [TG]: cut(TG, 'red-emptied-held', ['const went = !!this._ids && this._followIds().save;', 'const went = !!this._ids && this._followIds().save && Object.keys(this._state.tasks).length > 0;']) })];
  ok(em[0] === '0 then, none' && em[1] === '5 then, none' && emRed[0].startsWith('1 then') && emRed[1] === '5 then, the Task Groups', 'a store with nothing in it any more has the number of the change in its file too, at the change and behind a hold (RED, not written where there is nothing: an older version would keep the earlier number, and what it gives the earlier id would follow)', { em, emRed });
  const third = hub(firstLife.dir); await third.settled(); const own = all(third); await third.end();
  ok(J(own) === J(ALL('Y')) && onDisk(firstLife.dir, 'the list').waits === undefined, 'and with a number in each file nobody is remembered in the list any more', onDisk(firstLife.dir, 'the list').waits);
  // THE LIST ITSELF NOT READ AT A START, the five of them read, each with a change to follow: at the list's own lift each is asked again
  const listLift = async (tag, mods = {}) => {
    const dir = await made(tag); for (const k of KEEPERS) holds(dir, k); const one = hub(dir); one.run(X, 'alpha'); one.run(C, 'gamma'); one.change(X, Y); await one.end(); for (const k of KEEPERS) reads(dir, k); holds(dir, 'the list');
    const h = hub(dir, { mods }); await h.settled(); const then = all(h); reads(dir, 'the list'); await quiet(() => h.list._again()); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); const now = all(h); await h.end(); return { then, now };   // (no write of the message groups is asked for here: it would follow by itself)
  };
  const ll = await listLift('list-lifts');
  ok(J(ll.then) === J(ALL('X')) && J(ll.now) === J(ALL('Y')), 'the list could not be read at the start and the five could: once it reads each of them follows what it owes', ll);
  const AGAIN = { 'the Task Groups': [TG, '{ if (!this._unread) { this.followIds(); this._notify(); } }', '{ }'], 'the status record': [SS, "'the status record', () => { if (!this._hold.held()) this.followIds(); }", "'the status record', () => { }"], 'For you': [TD, "'For you', () => { if (!this._unread) this.followIds(); }", "'For you', () => { }"], 'the message groups': [GE, "() => { if (!groupsPaused()) followIds(); }) : null;", '() => { }) : null;'], 'the grants': [GS, "'the grants', followAndSay,", "'the grants', () => { },"] };
  for (const k of KEEPERS) { const [f, a, b] = AGAIN[k], r = await listLift(`red-again-${KEEPERS.indexOf(k)}`, { [f]: cut(f, `red-again-${KEEPERS.indexOf(k)}`, [a, b]) }); ok(r.now[k] === ALL('X')[k] && KEEPERS.every((o) => o === k || r.now[o] === ALL('Y')[o]), `RED (${k} does nothing when the list reads): it alone stays behind`, r.now); }
  // THE GRANTS write their number at each change, also where no row names the conversation, and as the list reads. First: they followed while the list could not be read, and what was written meanwhile has the
  // earlier number
  const GIVEN = 'bp-0000f2a1', WHERE_MOVED = (tag) => cut(GS, tag, ['else if (r.save) hand();', 'else if (told.length) hand();']), through = async (tag, mods = {}) => {
    const dir = await made(tag); fs.writeFileSync(fileOf(dir, 'the list'), J({ v: 1, changes: [] })); holds(dir, 'the list'); const h = hub(dir, { mods }); h.run(X, 'alpha'); h.run(C, 'gamma'); h.change(X, Y); h.run(X, 'opened again'); h.grants.set(EV[0], GIVEN, { to: [{ kind: 'conversation', key: X }] }, 'user'); h.land(); const held = !h.list.lasts();
    reads(dir, 'the list'); await quiet(() => h.list._again()); await h.end(); const two = hub(dir, { mods }), who = `${held ? 'held, ' : ''}${nameOf(two.grants.rowsFor(EV[0], GIVEN)[0].to[0].key)}, ${whose['the grants'](two)}`; await two.end(); return who;
  };
  const tr = await through('list-held-given'), trRed = await through('red-list-held-given', { [GS]: WHERE_MOVED('red-list-held-given') });
  ok(tr === `held, X, ${ALL('Y')['the grants']}` && trRed === `held, Y, ${ALL('Y')['the grants']}`, 'an id changes while the list cannot be read, the earlier id is opened again and given a grant, the list reads, the hub ends: at the next start that grant stays its own (RED, written only where a row moves: their file has the earlier number, and it goes to the conversation that left)', { tr, trRed });
  // …then: no grant named X at the change; at the next start the list cannot be read, and X, opened again, is given one and left out by another; the list reads in that life, or in the next one
  const GIVES = [{ door: EV[0], resource: EV[1], to: [{ kind: 'conversation', key: X }] }, { door: BUT[0], resource: BUT[1], to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: X }] }], later = async (tag, reread, mods = {}) => {
    const dir = await made(tag), d = onDisk(dir, 'the grants'); d.rows = []; fs.writeFileSync(fileOf(dir, 'the grants'), J(d)); const one = hub(dir, { mods }); one.run(X, 'alpha'); one.change(X, Y); await one.end(); const was = onDisk(dir, 'the grants').followed === onDisk(dir, 'the list').changes[0].n ? 'its number' : 'none'; holds(dir, 'the list');
    const two = hub(dir, { mods }); two.run(X, 'opened again'); two.grants.setMany(GIVES, 'user'); two.land(); const held = !two.list.lasts(); if (reread) { reads(dir, 'the list'); await quiet(() => two.list._again()); } const then = whose['the grants'](two); await two.end();
    if (!reread) reads(dir, 'the list'); const three = hub(dir, { mods }), now = whose['the grants'](three); await three.end(); return `${was}, ${held ? 'held' : 'read'}: ${then}; ${now}`;
  };
  const la = [await later('given-later', true), await later('given-later-held', false)], laRed = [await later('red-given-later', true, { [GS]: WHERE_MOVED('red-given-later') }), await later('red-given-later-held', false, { [GS]: WHERE_MOVED('red-given-later-held') })], ofX = ALL('X')['the grants'], ofY = ALL('Y')['the grants'];
  ok(la.every((x) => x === `its number, held: ${ofX}; ${ofX}`) && laRed[0] === `none, held: ${ofY}; ${ofY}` && laRed[1] === `none, held: ${ofX}; ${ofY}`, 'a change that moves no grant is written all the same: what X is given, and left out of, after it stays its own, also where that was written while the list could not be read (RED, written only where a row moves: it goes to the conversation that left, and «everyone but» lets X in)', { la, laRed });
  // …a copy of that file from before, put back by hand, has the number it had then: it follows
  const copyBack = async (tag, mods = {}) => {
    const dir = await made(tag), f = fileOf(dir, 'the grants'), copy = fs.readFileSync(f), one = hub(dir, { mods }); for (const [d, r] of [EV, BUT]) one.grants.remove(d, r, 'user'); one.run(X, 'alpha'); one.change(X, Y); await one.end();
    fs.writeFileSync(f, copy); const two = hub(dir, { mods }), who = whose['the grants'](two); await two.end(); return who;
  };
  const cb = [await copyBack('copy-back'), await copyBack('red-copy-back', { [LIST]: listOver('red-copy-back', ['numberOf(followed) ?? kept ?? born', 'Math.max(numberOf(followed) ?? 0, kept ?? born)']) })];
  ok(cb[0] === ofY && cb[1] === ofX, 'the grants\' file as it was before the change is put back: its rows follow (RED, a file behind the end of the list taken for one that stands there: they name the earlier id, and «everyone but X» lets Y in)', cb);
  // …and a move that the disk refused is owed, and goes with the number once the list reads and the disk takes it: else X's own grant, written beside the earlier number, would follow at the next start
  const refusedHeld = async (tag, { mods = {}, still = false } = {}) => {
    const dir = await made(tag); fs.writeFileSync(fileOf(dir, 'the list'), J({ v: 1, changes: [] })); holds(dir, 'the list'); const h = hub(dir, { mods }); h.run(X, 'alpha'); h.run(C, 'gamma'); h.grants.set(EV[0], 'bp-0000f2a2', { to: [{ kind: 'conversation', key: C }] }, 'user'); h.change(X, Y); h.grants.set(EV[0], GIVEN, { to: [{ kind: 'conversation', key: X }] }, 'user'); h.land();
    refuses(dir, 'the grants'); h.change(C, Z); h.land(); if (!still) takes(dir, 'the grants'); reads(dir, 'the list'); await quiet(() => h.list._again()); await h.end(); const said = h.lines.some((l) => l.includes(OWED)), next = killed(dir); if (still) takes(dir, 'the grants');
    const two = hub(next, { mods }), who = [GIVEN, 'bp-0000f2a2'].map((r) => nameOf(two.grants.rowsFor(EV[0], r)[0].to[0].key)).join(); await two.end(); return `${said ? 'said, ' : ''}${who}`;
  };
  const rh = [await refusedHeld('refused-held'), await refusedHeld('refused-held-still', { still: true })], rhRed = await refusedHeld('red-refused-held-still', { still: true, mods: { [GS]: cut(GS, 'red-refused-held-still', ['if (moves > movesSaid) log(', 'if (false) log(']) } });
  ok(J(rh) === J(['said, X,Z', 'said, Y,Z']) && rhRed === 'Y,Z', 'the disk refused a move while the list could not be read, and takes it once the list reads: what X was given meanwhile stays its own at the next start; where it refuses still and the hub ends, that start follows once more and X\'s own grant goes along (the limit), and the journal has said so (RED: said by nobody)', { rh, rhRed });
  // the list held too, and then the hub ends: what the held one kept is lost, and the journal said it
  const both = await scene('list-held-too', ['the list', 'the Task Groups']);
  ok(both.said[0].includes('the list of changed ids (held:') && both.then['the grants'] === ALL('Y')['the grants'] && both.now['the Task Groups'] === ALL('X')['the Task Groups'] && both.now['the grants'] === ALL('Y')['the grants'], 'the list itself could not be read at the change: who reads goes along, who is held does not once the hub has ended, and the journal said so at the change (the limit)', both);
}
/** a fork of X that waits for its first message, and whose start owes it the group «In it» */
const groupIn = (dir) => { const f = fileOf(dir, 'the Task Groups'); return Object.values(JSON.parse(fs.readFileSync(fs.existsSync(`${f}.kept`) ? `${f}.kept` : f, 'utf8')).tasks).find((t) => t.title === 'In it').id; };
const forkIn = (h, dir) => { const gid = groupIn(dir); h.runs.set('w-fork', { backend: 'claude', claudeSessionId: X, backendSessionId: X, _forkRequested: true, name: 'a fork', mode: 'chat', _birthBind: { groupId: gid, groupIds: [gid] } }); };
{ // the lift, in one life
  const lifted = async (tag, { mods = {}, meanwhile = () => { }, moves = [[X, Y]], fork = false } = {}) => {
    const dir = await made(tag); for (const k of KEEPERS) if (k !== 'the grants') holds(dir, k);
    const h = hub(dir, { mods, held: true }); h.run(X, 'alpha'); h.run(C, 'gamma'); if (fork) forkIn(h, dir); for (const m of moves) { if (typeof m === 'function') m(h); else h.change(...m); } meanwhile(h); const then = all(h);
    for (const k of KEEPERS) if (k !== 'the grants') reads(dir, k);
    await quiet(async () => { await h.tasks.readAgain(); await h.todos.readAgain(); await h.status._hold.again(); }); await until(() => !h.store.heldOf(['groups.json']).length); await h.settled(); await h.settled();
    const r = { then, now: all(h), said: h.lines.filter((l) => l.includes('read again, moved')).map((l) => l.replace(/^.*: once /, '')), h, dir }; return r;
  };
  const l = await lifted('lift'); l.h.land(); const disk = KEEPERS.map((k) => onDisk(l.dir, k).followed); await l.h.end();
  ok(l.then['the Task Groups'] === 'in , out ' && J(l.now) === J(ALL('Y')) && new Set(disk).size === 1, 'held at the change and read again in the same life: each goes along at its lift, and the number is on disk with it', { now: l.now, disk });
  // …and nothing waits on the loop for it: the write of the Task Groups is the writer's own, in its time
  const onLoop = async (tag, mods) => { const keep = WRITER.flushSync, f = []; WRITER.flushSync = (files) => { f.push(...(files || [])); return keep.call(WRITER, files); }; try { const r = await lifted(tag, { mods, moves: [() => { f.length = 0; }, [X, Y]] }); const n = f.filter((x) => x === fileOf(r.dir, 'the Task Groups')).length; await r.h.end(); return n; } finally { WRITER.flushSync = keep; } };
  const held1 = await onLoop('lift-off-loop'), held2 = await onLoop('red-lift-on-loop', { [TG]: cut(TG, 'red-lift-on-loop', ['} else if (went && existed) this._save();', '} else if (went && existed) this._save({ boot: true });']) });
  ok(held1 === 0 && held2 === 1, 'the lift of the Task Groups writes nothing on the loop (RED, as at a start\'s one-time change: the loop waits for the disk)', { held1, held2 });
  ok(l.said.length === 3 && l.said.some((s) => s.startsWith('the Task Groups read again, moved 1 group memberships, 1 mark')) && l.said.some((s) => s === 'the To-do list read again, moved 1 To-do items') && l.said.some((s) => s.startsWith('the message groups read again, moved 1 message group')), 'the journal says at each lift what went', l.said);

  // a fork of it that waited for its first message, and whose window ended before they read, is no conversation: its name stays in no list
  const ended = async (tag, mods = {}) => { const r = await lifted(tag, { mods, fork: true, moves: [[X, Y], (h) => h.runs.delete('w-fork')] }), l = r.h.tasks._state.tasks[groupIn(r.dir)].sessions.map(nameOf).sort().join(); await r.h.end(); return l; };
  const fe = await ended('fork-ended'), feRed = await ended('red-fork-ended', { [TW]: cut(TW, 'red-fork-ended', ['tasks.whenWhole(endedForks);', '']) });
  ok(fe === 'C,Y' && feRed === 'C,Y,webui:w-fork', 'a fork whose window ended while the Task Groups could not be read stands in none of them at the lift (RED: a member that no conversation will ever be)', { fe, feRed });
  // …and one of another machine that is back under a new window id by then is not ended: it stands there by the name it has now
  const back = async (tag, mods = {}) => { const r = await lifted(tag, { mods, fork: true, moves: [[X, Y], (h) => { const s = h.runs.get('w-fork'); h.runs.delete('w-fork'); h.runs.set('w-fork2', s); require(at(TW)).readoptedIn(h.tasks)('w-fork', 'w-fork2'); }] }), l = r.h.tasks._state.tasks[groupIn(r.dir)].sessions.map(nameOf).sort().join(); await r.h.end(); return l; };
  const fb = await back('fork-back'), fbRed = await back('red-fork-back', { [TW]: cut(TW, 'red-fork-back', ["{ first: 'end' }", '{ first: true }']) });
  ok(fb === 'C,Y,webui:w-fork2' && fbRed === 'C,Y', 'a fork whose window is back under another window id stands in its group by that one at the lift (RED, looked for before it has its new name: it is in none)', { fb, fbRed });
  // two changes behind one hold: the journal counts the groups of the second one too, though the rows have the first id still
  const counted = async (tag, mods = {}) => { const r = await lifted(tag, { mods, moves: [[X, Y], [Y, Z]] }), l = `${r.now['the message groups']}: ${r.said.filter((s) => s.startsWith('the message groups')).map((s) => (/moved \d+/.exec(s) || ['not said'])[0]).join()}`; await r.h.end(); return l; };
  const ct = await counted('lift-two'), ctRed = await counted('red-lift-two', { [GE]: cut(GE, 'red-lift-two', ['(of.has(c.to) ? of.add(c.from) : of)', 'of']) });
  ok(ct === 'Z: moved 1,moved 1' && ctRed === 'Z: moved 1,moved 0', 'two changes while the message groups could not be read: both are said with the groups that go (RED, counted by the id of that change alone: the second says none)', { ct, ctRed });

  part('④ to and fro, twice, and the earlier id opened again');
  const fro = await lifted('to-and-fro', { moves: [[X, Y], [Y, X]] }), atX = fro.now; await fro.h.end();
  ok(J(atX) === J({ ...ALL('X'), 'the Task Groups': 'in X, out XY' }), 'X to Y to X while they are held: in their order, everything is X\'s again', atX);
  // For you: a step that files something waits in the same queue as the change, and what it files is of whoever had that id by then
  const files = (words, id) => (h) => { h.todos.whenRead(() => { quiet(() => h.todos.add(`claude:${id}`, { text: words, origin: 'agent' })); }); }, whoseItem = (r, words) => keysIn(r.h.todos._state.items.filter((i) => i.text === words).map((i) => i.sessionKey));
  const queue = async (tag, moves, mods = {}) => { const r = await lifted(tag, { moves, mods }), out = ['its notice', 'before', 'between'].map((w) => whoseItem(r, w)).join(' '); await r.h.end(); return out; };
  const around = [files('before', X), [X, Y], files('between', X)], q = await queue('queue', around), qRed = await queue('red-queue', around, { [TD]: cut(TD, 'red-queue', ['this.followIds({ upTo: this._idChanges.born() })', 'this.followIds()']) });
  ok(q === 'Y Y X' && qRed === 'Y X X', 'For you: what a step filed before the change goes along, what one files behind it under that id is not its (RED, all changes followed as the file reads: the first is left behind)', { q, qRed });
  const on = [[X, Y], files('between', Y), [Y, Z]], q2 = await queue('queue-on', on), q2Red = await queue('red-queue-on', on, { [TW]: cut(TW, 'red-queue-on', ['userTodos.followIds({ upTo: c.n })', 'userTodos.followIds()']) });
  ok(q2 === 'Z  Z' && q2Red === 'Z  Y', 'and each change stands at its own place in it (RED, the first of them follows the second too)', { q2, q2Red });
  // followed twice
  const twice = async (tag, mods = {}) => {
    const dir = await made(tag), one = hub(dir, { mods }), kX = `claude:${X}`; one.run(X, 'alpha'); one.run(C, 'gamma'); one.change(X, Y); await one.settled();
    one.run(X, 'opened again'); quiet(() => { one.status.setByAgent(kX, { state: 'working', reason: 'of the new one' }); one.todos.add(kX, { text: 'of the new one', origin: 'agent' }); one.tasks.create({ title: 'Given since', sessions: [kX] }); }); one.grants.set(EV[0], 'bp-0000f2a1', { to: [{ kind: 'conversation', key: X }] }, 'user'); await one.eng.create({ by: X, name: 'since', members: [C], quiet: true });
    const since = (h) => [keysIn(Object.values(h.tasks._state.tasks).find((g) => g.title === 'Given since').sessions), keysIn(Object.keys(h.status._state.statuses).filter((k) => h.status._state.statuses[k].reason === 'of the new one')), keysIn(h.todos._state.items.filter((i) => i.text === 'of the new one').map((i) => i.sessionKey)), nameOf(h.grants.rowsFor(EV[0], 'bp-0000f2a1')[0].to[0].key), keysIn(Object.values(h.store.groups.live().groups).find((g) => g.name === 'since').members.map((m) => m.member))].join(' ');
    quiet(() => { for (const s of [one.tasks, one.status, one.todos, one.grants]) s.followIds(); }); const before = since(one); await one.end(); const two = hub(dir, { mods }); await two.settled(); const after = since(two); await two.end(); return { before, after };
  };
  const tw = await twice('twice'), twRed = await twice('red-twice', { [LIST]: cut(LIST, 'red-twice', ['doc.followed = c.n; done.delete(c.n); save = true;', 'done.delete(c.n);']) });
  ok(tw.before === 'X X X X CX' && tw.after === tw.before, 'followed again in the same life and at the next start: nothing moves, and what the earlier id has got since is its own', tw);
  ok(twRed.before.startsWith('Y Y Y Y') && twRed.after === 'Y Y Y Y CY', 'RED (a number that does not go along with the move): what is X\'s by now goes to Y', twRed);
  // r17367: the verdict of the change is the one that counts
  const open = await lifted('opened-in-the-hold', { meanwhile: (h) => { h.run(X, 'opened again'); h.grants.set(EV[0], 'bp-0000f2a1', { to: [{ kind: 'conversation', key: X }] }, 'user'); } }), got = open.now, own = nameOf(open.h.grants.rowsFor(EV[0], 'bp-0000f2a1')[0].to[0].key); const inv = await open.h.eng.create({ by: X, name: 'since', members: [C], quiet: true }), sinceOf = keysIn(((open.h.store.groups.live().groups[(inv.group || {}).id] || {}).members || []).map((m) => m.member)); await open.h.end();
  const again = await lifted('red-asked-again', { meanwhile: (h) => { h.run(X, 'opened again'); }, mods: { [GE]: cut(GE, 'red-asked-again', ['ids.follow(gr, (c) => goesOn(gr, c.from, c.to), {', 'ids.follow(gr, (c) => (live().some((s) => s.cid === c.from) ? 0 : goesOn(gr, c.from, c.to)), {']) } }), askedAgain = again.now['the message groups']; await again.h.end();
  ok(J(got) === J(ALL('Y')) && own === 'X' && sinceOf === 'CX', 'X is opened again while the files cannot be read: at the lift Y has the groups and all the rest, and X has what it was given since', { got, own, sinceOf });
  ok(askedAgain === 'X', 'RED (asked again at the lift whether the earlier id lives): the groups stay with whoever opened it since', askedAgain);
}

part('⑤ one door, a refused write, a fork that waits, the wiring');
{
  // the message groups: a writer that comes first, before the engine has asked for anything of its own
  const door = async (tag, mods) => { const dir = await made(tag); holds(dir, 'the message groups'); const one = hub(dir); one.run(X, 'alpha'); one.run(C, 'gamma'); one.change(X, Y); await one.end(); reads(dir, 'the message groups');
    const two = hub(dir, { mods }), seen = []; await (two.store.groups.beside || two.store.groups.update)((gr) => { seen.push(keysIn(Object.values(gr.groups).flatMap((g) => g.members.map((m) => m.member)))); return two.store.groups.unchanged; }); await two.end(); return seen.join(); };
  const noAsk = cut(GE, 'red-no-ask', ['if (ids) { if (groupsPaused()) followAtRead(); else followIds(); }', '']);
  const d = await door('door', { [GE]: noAsk }), dRed = await door('red-door', { [GE]: noAsk, [CS]: cut(CS, 'red-door', ['    groups: { update: groupsUpdate,', '    groups: { beside: (fn) => Promise.resolve(fn(gr)), update: groupsUpdate,']) });
  ok(d === 'CY' && dRed === 'CX', 'any write of the message groups follows first, also where nobody asked for that (RED, a writer beside the door: it writes over rows that name the earlier id)', { d, dRed });
  // …and the move is on the disk also where that writer's own body throws
  const throwing = async (tag, mods) => { const dir = await made(tag); holds(dir, 'the message groups'); const one = hub(dir); one.run(X, 'alpha'); one.run(C, 'gamma'); one.change(X, Y); await one.end(); reads(dir, 'the message groups');
    const two = hub(dir, { mods }), said = await two.store.groups.update(() => { throw Object.assign(new Error('planted'), { code: 'EPLANTED' }); }).then(() => 'taken', (e) => e.code); await two.end(); const d = onDisk(dir, 'the message groups'); return `${said}, ${keysIn(Object.values(d.groups).flatMap((g) => g.members.map((m) => m.member)))}, ${d.followed === onDisk(dir, 'the list').changes[0].n ? 'its number' : 'none'}`; };
  const tb = await throwing('door-throws', { [GE]: noAsk }), tbRed = await throwing('red-door-throws', { [GE]: noAsk, [CS]: cut(CS, 'red-door-throws', ['if (grFirst && grFirst(gr, upTo)) oweGroups(); return fn(gr); })', 'const went = !!grFirst && grFirst(gr, upTo), r = fn(gr); if (went) oweGroups(); return r; })']) });
  ok(tb === 'EPLANTED, CY, its number' && tbRed === 'EPLANTED, CX, none', 'a body that throws behind the move: the refusal is its own, and the move and its number are on the disk (RED, owed only once the body has answered: they stay in memory, and the next start has the earlier id)', { tb, tbRed });
  const owes = (t) => t.split('owe(groupsFile').length - 1, src = text(CS), body = src.slice(src.indexOf('  function groupsUpdate(fn) {'), src.indexOf('  function groupsSnapshot() {'));
  ok(owes(src) === 1 && owes(body) === 1 && body.indexOf('grFirst(gr, upTo)') < body.indexOf('return fn(gr)'), 'and there is one place that writes them, the door, where the step stands first', { all: owes(src), inTheDoor: owes(body) });
  // a body that was asked for BEFORE the change and waits behind another one: it is of before it, and what it writes goes along
  const queued = async (tag, mods = {}) => {
    const dir = await made(tag), h = hub(dir, { mods }), door = h.store.groups.update; h.run(X, 'alpha'); h.run(C, 'gamma'); await h.settled();
    let open; const gate = new Promise((r) => { open = r; }); let asked = 0; h.store.groups.update = (fn) => { asked++; return door(fn); };
    const line = door(async () => { await gate; return h.store.groups.unchanged; }), made2 = h.eng.create({ by: C, name: 'asked before', members: [X], quiet: true }); await until(() => asked > 0); const before = asked;
    h.change(X, Y); const after = h.eng.create({ by: C, name: 'asked after', members: [Y], quiet: true }); open(); const rs = [await line, await made2, await after]; await h.settled();
    const of = (name) => keysIn((Object.values(h.store.groups.live().groups).find((g) => g.name === name) || { members: [] }).members.map((m) => m.member)), r = { before, first: of('one group'), waited: of('asked before'), later: of('asked after'), number: h.store.groups.live().followed === h.list._list().changes.at(-1).n, ok: rs.slice(1).every((x) => x && x.ok !== false) }; await h.end(); return r;
  };
  const qd = await queued('queued'), qdRed = await queued('red-queued', { [GE]: cut(GE, 'red-queued', ['goesOn(gr, c.from, c.to), { upTo })', 'goesOn(gr, c.from, c.to))']) });
  ok(qd.before === 1 && qd.ok && qd.first === 'CY' && qd.waited === 'CY' && qd.later === 'CY' && qd.number, 'a group made with X was asked for before the change and waited behind another write: it is made first, and Y has it, as every other one', qd);
  ok(qdRed.waited === 'CX' && qdRed.first === 'CY', 'RED (every write follows all there is by the time its turn comes): that group is made with an id that nobody has any more', qdRed);
  // the grants: where they have no file, and nothing to put in one, a change makes none (the boot reads from that whether the store was deleted); one that has rows, or a file, has its number
  const noFile = async (tag, mods = {}) => { const dir = await made(tag), f = fileOf(dir, 'the grants'); fs.rmSync(f); const h = hub(dir, { mods }); h.run(X, 'alpha'); h.change(X, Y); h.land(); const none = !fs.existsSync(f); h.grants.set(EV[0], EV[1], { to: [{ kind: 'conversation', key: C }] }, 'user'); h.land(); h.run(Z, 'delta'); h.change(Z, '99999999-9999-4000-8000-000000000009'); h.land(); const n = onDisk(dir, 'the grants').followed === h.list._list().changes.at(-1).n; await h.end(); return { none, n }; };
  const nf = await noFile('grants-no-file'), nfRed = await noFile('red-grants-no-file', { [GS]: cut(GS, 'red-grants-no-file', ['if (r.save && !rows.size && !api.onDisk()) ids.landed(place); else if (r.save) hand();', 'if (r.save) hand();'], ['if (absent && !wanted && !rows.size', 'if (false && !rows.size']) });
  ok(nf.none && nf.n && !nfRed.none, 'an id change makes no file of the grants where there is none and nothing to put in it, and one that is there has the number of each change (RED: an empty one is made, and a store that was deleted looks like one that never held anything)', { nf, nfRed });
  // …and that is a store that has followed: an older version makes the file, with a grant for whoever opened the earlier id again, and the next start leaves it there
  const madeLater = async (tag, mods = {}) => { const dir = await made(tag), f = fileOf(dir, 'the grants'), was = onDisk(dir, 'the grants'); fs.rmSync(f); const one = hub(dir, { mods }); one.run(X, 'alpha'); one.change(X, Y); one.land(); const none = !fs.existsSync(f); await one.end(); delete was.followed; fs.writeFileSync(f, J(was)); const two = hub(dir, { mods }), now = whose['the grants'](two); await two.end(); return `${none ? 'no file' : 'a file'}, then ${now}`; };
  const ml = await madeLater('grants-made-later'), mlRed = await madeLater('red-grants-made-later', { [GS]: cut(GS, 'red-grants-made-later', ['if (r.save && !rows.size && !api.onDisk()) ids.landed(place);', 'if (r.save && !rows.size && !api.onDisk()) { }']) });
  ok(ml === 'no file, then one X, but X' && mlRed === 'no file, then one Y, but Y', 'an id changes while there is no file of the grants, and an older version then makes one, with grants of whoever has the earlier id by now: they stay that one\'s (RED, the store remembered as one that has not followed yet: they go to the conversation that left)', { ml, mlRed });
  // …and a step of theirs that throws: the journal names them
  const throws = async (tag, more = []) => { const dir = await made(tag), copy = MC.write(GS, [["const m = moveAll(c.from, c.to, 'id-change', c.forkWaits), owes = owedGoesOn(c.from, c.to);", "throw Object.assign(new Error('planted'), { code: 'EPLANTED' });"], ...more].reduce((t, [a, b]) => anchored(t, a, b, tag), text(GS)), tag), h = hub(dir, { mods: { [GS]: require(copy), [TW]: cut(TW, `${tag}-hook`, ["require('./grants-store.js').followConversation(", `require(${J(copy)}).followConversation(`]) } }); h.run(X, 'alpha'); h.change(X, Y); const said = h.lines.filter((l) => l.includes(' copy: ')); await h.end(); return said.join(); };
  const thr = await throws('grants-throw'), thrRed = await throws('red-grants-throw', [['went && went.failed ? {', 'false ? {']]);
  ok(thr.includes('not moved: grants (EPLANTED)') && !thrRed.includes('grants (EPLANTED)'), 'the grants\' own step throws: the line of the change says that they did not go (RED, the write\'s word alone: it says that all went)', { thr, thrRed });
  // …and the store that is owed the start's own step: the lists carried in name the ids of before
  const CARRIED = [{ door: EV[0], resource: EV[1], to: [{ kind: 'conversation', key: X }] }, { door: BUT[0], resource: BUT[1], to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: X }] }];
  /** `ends`: the hub ends before that step ran at all; `fails`: it ran and carried nothing in; the next start's step does */
  const owed = async (tag, { mods = {}, ends = false, fails = false } = {}) => {
    const dir = await made(tag); fs.rmSync(fileOf(dir, 'the grants')); let h = hub(dir, { mods }); h.grants.owe('the step of a start'); h.run(X, 'alpha'); h.change(X, Y); const said = h.lines.some((l) => l.includes('grants (store_owed)'));
    if (fails) h.grants.settle(); if (ends || fails) { await h.end(); h = hub(dir, { mods }); h.grants.owe('the step of a start'); }
    h.grants.settle(); h.grants.seed(CARRIED); const now = whose['the grants'](h); await h.end(); return `${said ? 'said, ' : ''}${now}, ${Number.isSafeInteger(onDisk(dir, 'the grants').followed) ? 'numbered' : 'no number'}`;
  };
  const OW = `said, ${ALL('Y')['the grants']}, numbered`, ow = [await owed('grants-owed'), await owed('grants-owed-ends', { ends: true }), await owed('grants-owed-fails', { fails: true })], owRed = await owed('red-grants-owed', { mods: { [GS]: cut(GS, 'red-grants-owed', ['const since = ids ? ids.all() : {', 'const since = false ? ids.all() : {']) } });
  ok(ow.every((x) => x === OW) && owRed === `said, ${ALL('X')['the grants']}, numbered`, 'the grants wait for the step their start owes them and an id changes: what that step carries in goes by the id of now, in that life, after the hub ended before it, and after it failed once (RED, carried in as it stands: the earlier id has it for good)', { ow, owRed });
  // …the changes that are not known then are not guessed: the journal says by a code that there were others
  const short = async (tag, list, { mods = {}, held = false } = {}) => { const dir = await made(tag); fs.rmSync(fileOf(dir, 'the grants')); fs.writeFileSync(fileOf(dir, 'the list'), J({ v: 1, changes: [{ n: 9, from: X, to: Y, at: 9, program: 'claude' }], ...list })); if (held) holds(dir, 'the list'); const h = hub(dir, { mods }); h.grants.owe('the step of a start'); h.grants.settle(); h.grants.seed(CARRIED); const r = `${h.lines.filter((l) => l.includes('carried in go by')).map((l) => l.split(' — ').at(-1)).join() || 'nothing said'}, ${whose['the grants'](h)}`; await h.end(); return r; };
  const sh = [await short('carried', {}), await short('carried-bound', { gone: 5 }), await short('carried-held', {}, { held: true })], shRed = await short('red-carried-held', {}, { held: true, mods: { [GS]: cut(GS, 'red-carried-held', ['if (fresh.length && since.short) log(', 'if (false) log(']) } });
  ok(sh[0] === `nothing said, ${ALL('Y')['the grants']}` && sh[1] === `too_many_changes, ${ALL('Y')['the grants']}` && sh[2] === `id_changes_unread, ${ALL('X')['the grants']}` && shRed.startsWith('nothing said'), 'what is carried in goes by the changes that are known, and where those are not all there were, for the bound or since the list cannot be read, the journal says so by a code (the limit; RED: nobody says it)', { sh, shRed });
  // …and as it settles they have followed: what the earlier id, opened again, is given from then on is its own
  const settles = async (tag, mods = {}) => { const dir = await made(tag); fs.rmSync(fileOf(dir, 'the grants')); const h = hub(dir, { mods }); h.grants.owe('the step of a start'); h.run(X, 'alpha'); h.change(X, Y); h.grants.settle(); h.grants.set(EV[0], EV[1], { to: [{ kind: 'conversation', key: X }] }, 'user'); h.run(Z, 'delta'); h.change(Z, C); const who = nameOf(h.grants.rowsFor(EV[0], EV[1])[0].to[0].key); await h.end(); return who; };
  const st = await settles('grants-settle'), stRed = await settles('red-grants-settle', { [GS]: cut(GS, 'red-grants-settle', ['owed = null; if (ids) followAndSay();', 'owed = null;']) });
  ok(st === 'X' && stRed === 'Y', 'once that step is due they have followed: a grant given to whoever opened the earlier id since stays there (RED, not asked then: it goes along at the next change)', { st, stRed });
  // the grants: a write that the disk refuses
  const refused = async (tag) => { const dir = await made(tag), h = hub(dir); h.run(X, 'alpha'); h.run(C, 'gamma'); refuses(dir, 'the grants'); h.change(X, Y); const inMemory = whose['the grants'](h); h.land(); const was = onDisk(dir, 'the grants').rows.some((r) => J(r).includes(X)), said = h.lines.filter((l) => /grants/.test(l));
    const give = () => h.grants.set(EV[0], 'bp-0000f2a1', { to: [{ kind: 'conversation', key: C }] }, 'user').ok, given = give(), had = h.grants.rowsFor(EV[0], 'bp-0000f2a1').length; h.land(); const still = whose['the grants'](h), gone = h.grants.rowsFor(EV[0], 'bp-0000f2a1').length; takes(dir, 'the grants'); const good = give(); h.land(); const disk = onDisk(dir, 'the grants'); const audit = linesIn(h.grants).filter((l) => l.act === 'renamed').length; await h.end();
    return { inMemory, was, still, given, had, gone, good, left: J(disk.rows).includes(X), followed: Number.isSafeInteger(disk.followed), audit, said }; };
  const g = await refused('grants-refused');
  ok(g.inMemory === ALL('Y')['the grants'] && g.was && g.said.some((l) => l.includes(OWED)), 'the disk refuses the write of the move: the grants are right in memory at once, and the journal says that they are not on disk', g);
  ok(g.given && g.had === 1 && g.gone === 0 && g.still === ALL('Y')['the grants'] && g.good && !g.left && g.followed && g.audit === 1, 'a grant given meanwhile that is refused too is taken back, itself alone, and the next write that lands takes the move along with its number; the book of decisions has one line of the change, whatever the grants\' disk says', g);
  // …and the change of a conversation that has no grant says nothing of grants: it is said once that they wait, not at each write that fails
  const W2 = '88888888-8888-4000-8000-000000000008', others = async (tag, mods = {}) => {
    const dir = await made(tag), h = hub(dir, { mods }), told = (l) => /grants \(|\[grants\]/.test(l);
    h.run(X, 'alpha'); h.run(Z, 'delta'); refuses(dir, 'the grants'); h.change(X, Y); h.land(); const n = h.lines.length, first = h.lines.some((l) => l.includes(OWED)); h.change(Z, W2); h.land(); const said = h.lines.slice(n).filter(told).length;
    takes(dir, 'the grants'); h.change(W2, Z); h.land(); const disk = J(onDisk(dir, 'the grants').rows).includes(X) ? 'X' : 'Y'; await h.end(); return `${first ? 'the first said' : 'nothing said'}, then ${said ? 'again' : 'nothing'}; ${disk} on the disk`;
  };
  const oth = await others('grants-others'), othRed = await others('red-grants-others', { [GS]: cut(GS, 'red-grants-others', ['if (moves > movesSaid) log(', 'if (moves) log(']) });
  ok(oth === 'the first said, then nothing; Y on the disk' && othRed === 'the first said, then again; Y on the disk', 'the disk refused that move: the change of a conversation that has no grant says nothing of grants, and once the disk takes them it is there (RED, said at every write that fails)', { oth, othRed });
  const startSays = async (tag, mods = {}) => { const dir = await made(tag), one = hub(dir); one.run(X, 'alpha'); refuses(dir, 'the grants'); one.change(X, Y); await one.end(); const next = killed(dir); takes(dir, 'the grants'); refuses(next, 'the grants'); const two = hub(next, { mods }); two.land(); const said = two.lines.filter((l) => l.includes(OWED)).length; takes(next, 'the grants'); await two.end(); return said; };
  const ss = [await startSays('grants-start-says'), await startSays('red-grants-start-says', { [GS]: cut(GS, 'red-grants-start-says', ['if (moves > movesSaid) log(', 'if (false) log(']) })];
  ok(J(ss) === '[1,0]', 'a start that follows it, and whose write the disk refuses too, says so (RED: nobody does)', ss);
  const refusedEnd = async (tag, mods = {}, numbered = false) => { const dir = await made(tag); if (!numbered) strip(dir, ['the grants']); const h = hub(dir, { mods }); h.run(X, 'alpha'); refuses(dir, 'the grants'); h.change(X, Y); await h.end(); const next = killed(dir); takes(dir, 'the grants'); const was = J(onDisk(next, 'the grants').rows).includes(X); if (numbered) strip(next, ['the grants']); const two = hub(next, { mods }), now = whose['the grants'](two); await two.end(); return { was, now }; }, again = await refusedEnd('grants-refused-end'), againRed = await refusedEnd('red-grants-refused-end', { [LIST]: BY_READ('red-grants-refused-end') });
  ok(again.was && again.now === ALL('Y')['the grants'] && againRed.now === ALL('X')['the grants'], 'and where the hub ends before that, the next start follows, also where their file has no number yet: the first start of this version (RED, remembered only for whose file was not read: the grant stays with the earlier id, and «everyone but» lets the conversation in)', { again, againRed });
  const lost = await refusedEnd('grants-refused-older', {}, true), lostRed = await refusedEnd('red-grants-refused-older', { [GS]: cut(GS, 'red-grants-refused-older', ['followAndSay, { loses: true }) : null;', 'followAndSay) : null;']) }, true);
  ok(lost.was && lost.now === ALL('Y')['the grants'] && lostRed.now === ALL('X')['the grants'], 'and where their file had a number and an older version writes it anew without one before that next start (RED, not remembered at the change: the file stands at the end of the list, behind it)', { lost, lostRed });
  // a fork that has not sent its first message, at a change that the Task Groups hear of at the next start
  const fork = async (tag, mods = {}) => { const dir = await made(tag); holds(dir, 'the Task Groups'); const one = hub(dir); one.run(X, 'alpha'); one.run(C, 'gamma'); const gid = groupIn(dir); forkIn(one, dir); one.change(X, Y); await one.end(); reads(dir, 'the Task Groups'); const two = hub(dir, { mods }), l = two.tasks._state.tasks[gid].sessions.map(nameOf).sort().join(); await two.end(); return l; };
  const fk = await fork('fork'), fkRed = await fork('red-fork', { [TG]: cut(TG, 'red-fork', ['{ at: c.at, waiting: c.forks, save: false }', '{ at: c.at, save: false }']) });
  ok(fk === 'C,Y,webui:w-fork' && fkRed === 'C,Y', 'a fork of it that waited for its first message stays in the group its start owes it, by its own name, as at the change itself (RED: it is in none)', { fk, fkRed });
  // the wiring
  const srv = text('server.js'), at0 = srv.indexOf("require('./src/server/id-changes-store.js').install("), wsrc = text(TW), first = ["require('./src/server/grants-store.js').install(", "require('./src/server/task-groups-wiring.js').createStore(", 'new SessionStatusManager(', 'new UserTodoManager(', "require('./src/server/channels-wiring.js').create(", "require('./src/server/connections-store.js').create(", 'setupPersistence({ dataDir'].map((w) => srv.indexOf(w));
  ok(at0 > 0 && first.every((i) => i > at0) && srv.includes("wss, idChanges, log:") && srv.includes("grants, log: console, idChanges })") && srv.split("dataDir: path.join(__dirname, 'data'), idChanges,").length === 4 && wsrc.includes("idChanges: require('./id-changes-store.js').installed(),") && wsrc.includes("changes: require('./id-changes-store.js').installed(),") && text('src/server/channels-wiring.js').includes("idChanges: require('./id-changes-store.js').installed(),"), 'the hub makes the list before each store that follows it, and hands it to all seven and to the hook (the five of this suite; who waits for a sign-in: test-went-on-doors; what a person saved: test-saved-follows)', first);
}
for (const r of copiesCensus(MC.files, MC.dir, ROOT, { minCopies: 60, label: 'id-changes ' })) ok(r.pass, r.name, r.detail);
report();
