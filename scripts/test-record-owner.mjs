#!/usr/bin/env node
// test-record-owner.mjs — FAST (in-process, a made-up clock and a made-up thread; one real thread over scratch files): WHO KEEPS THE RECORDS OF CONVERSATIONS (src/server/conversation-record.js; row B-333c).
//   ① over the real thread: made, found, gone with its conversation
//   ② whose turn it is: who waits for one goes in front, two askings are one, a conversation that speaks all the time is not read all the time
//   ③ a thread that dies, or does not answer; no place, or another hub that holds it: its asker is told, and nothing else is held up
//   ④ a deleted conversation has none, whenever it was deleted · ⑤ where they lie
//   ⑦ the hub's own wiring: a window ends, and what was a secret in its lines is not in the record, whatever the hub's list of windows says at that moment
//   ⑥ what is still owed of it comes first; a run that is kept makes it anew; a making that fails again rests; a record that made room is let go
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk } from './lib/acp-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir('record-owner'); process.env.HOME = path.join(DIR, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
const REL = 'src/server/conversation-record.js', R = require(path.join(REPO, REL)), MC = mutantCopies('record-owner', REPO), copy = (from, to, tag) => MC.load(REL, anchored(fs.readFileSync(path.join(REPO, REL), 'utf8'), from, to, tag), tag), turns = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
/** a clock that moves when it is told to */
const clockOf = () => { let now = 1e6; const ts = []; return { now: () => now, set: (fn, ms) => { const t = { at: now + ms, fn }; ts.push(t); return t; }, clear: (t) => { const i = ts.indexOf(t); if (i >= 0) ts.splice(i, 1); }, async go(ms) { const to = now + ms; for (;;) { ts.sort((a, b) => a.at - b.at); if (!ts[0] || ts[0].at > to) break; const t = ts.shift(); now = t.at; t.fn(); await turns(); } now = to; await turns(); } }; };
/** a thread that is told what to answer: `by(m)` → its answer, null: it says nothing */
const threadOf = (by, log = [], digests = []) => { const made = []; return { made, log, start: (f, o) => { const on = {}; const w = { on: (k, f) => { on[k] = f; }, unref() { }, terminate() { w.ended = true; on.exit?.(1); }, postMessage: (m) => { if (m.op === 'whose') { Promise.resolve().then(() => { if (!w.ended) on.message({ id: m.id, ok: true, digests }); }); return; } log.push(m); Promise.resolve(by(m, w)).then((a) => { if (a && !w.ended) on.message({ id: m.id, ok: true, ...a }); }); }, die: (e) => { w.ended = true; on.error(e); }, says: (x) => { if (!w.ended) on.message(x); } }; made.push(w); return w; } }; };
const world = (by, { C = R, gone = new Set(), digests = [], place = () => ({ dir: '/x' }), ...o } = {}) => { const clock = clockOf(), lines = [], T = threadOf(by, [], digests), own = C.create({ dataDir: '/d', buffersDir: '/d/b', place, isGone: (id) => gone.has(id), log: (l) => lines.push(l), start: T.start, clock, ...o }); return { clock, lines, T, own, gone, acts: () => T.log.filter((m) => m.op !== 'open' && m.op !== 'drop-who').map((m) => (m.op === 'drop' ? `-${m.whose.map((w) => w.conv)}` : m.conv)).join(' ') }; }, who = (conv, o = {}) => ({ program: 'opencode', conv, ...o });

console.log('① OVER THE REAL THREAD');
{
  const data = path.join(DIR, 'data'), buffersDir = path.join(data, 'session-buffers'); fs.mkdirSync(buffersDir, { recursive: true }); const T = talk(3, 14); fs.writeFileSync(path.join(buffersDir, 'sess-1-1.buf'), T.map((r) => J(r) + '\n').join(''));
  const gone = new Set(), lines = [], own = R.create({ dataDir: data, buffersDir, place: () => ({ dir: path.join(DIR, 'db') }), isGone: (id) => gone.has(id), log: (l) => lines.push(l) }), a = await own.make(who('ses', { window: 'sess-1-1' })), f = await own.find(who('ses')), z = await own.sizes(), b = await own.make(who('ses', { window: () => 'sess-1-1' })), silent = await own.make(who('none'));
  ok(a.how === 'whole' && a.cards > 20 && f.made === 1 && fs.existsSync(f.file) && z.n === 1 && z.bytes > 10000 && b.how !== 'whole' && silent.no === 'nothing-said', 'a conversation has its record, and it is found; one that said nothing has none', { a, f, z, b, silent });
  const d = await own.drop([who('ses')]), g = await own.find(who('ses')); ok(d.n === 1 && g === null && !fs.existsSync(f.file) && !lines.length, 'with its conversation it goes', { d, g, lines }); await own.stop();
  // a deletion in the middle of a making: that thread is ended, and the next one holds the folder
  fs.writeFileSync(path.join(buffersDir, 'sess-1-2.buf'), talk(5, 900).map((r) => J(r) + '\n').join('')); const two = R.create({ dataDir: data, buffersDir, place: () => ({ dir: path.join(DIR, 'db') }), isGone: () => false, log: () => { } }), p = two.make(who('big', { window: 'sess-1-2' })); const stem = require(path.join(REPO, 'src/record-form.js')).stemOf(who('big')), its = path.join(DIR, 'db', stem.slice(0, 2)); for (let i = 0; i < 4000 && !(fs.existsSync(its) && fs.readdirSync(its).some((x) => x.startsWith(stem))); i++) await new Promise((r) => setTimeout(r, 2)); const e = await two.drop([who('big')]), q = await p, back = await two.make(who('big', { window: 'sess-1-2' })); await two.stop();
  ok(!e.no && q.no === 'dropped' && back.how === 'whole' && back.cards > 1000, 'a deletion ends a making that runs; the next one holds the folder again and makes what is asked', { e, q, back });
}

console.log('② WHOSE TURN IT IS');
{
  let free = null; const w = world((m) => (m.op === 'open' ? { n: 0, bytes: 0 } : new Promise((r) => { free = () => r({ made: 1, how: 'on' }); }))), done = []; const ask = (c, front) => w.own.make(who(c), { front }).then((r) => done.push(`${c}:${r.how}`));
  ask('a', false); await turns(); ask('b', false); ask('c', false); ask('d', true); ask('b', true); ask('c', false); for (let i = 0; i < 5; i++) { await turns(); free(); } await turns(); ok(w.acts() === 'a b d c' && done.length === 6, 'who waits for one goes in front of what is made behind their back; one that is asked for twice is made once, and both hear', { acts: w.acts(), done });
}
{
  const run = async (C) => { const w = world((m) => (m.op === 'open' ? {} : { made: 1, how: 'on' }), { C }); w.own.spoke(who('a')); w.own.spoke(who('a')); await w.clock.go(1000); const early = w.acts(); await w.clock.go(600); const one = w.acts(); for (let i = 0; i < 20; i++) { w.own.spoke(who('a')); await w.clock.go(1000); } return { early, one, n: w.acts().split(' ').length }; };
  const g = await run(R), EACH = await run(copy('Math.max(settleMs, nextMs - (clock.now() - (last.get(k) || -Infinity)))', 'settleMs', 'at each turn')); ok(g.early === '' && g.one === 'a' && g.n === 3 && EACH.n > 8, 'a moment behind a turn\'s end, and of one that speaks each second once in ten. RED (at each turn): all the time', { g, red: EACH });
}

console.log('③ WHAT DOES NOT ANSWER');
{
  let mode = 'ok'; const w = world((m, t) => { if (m.op === 'open') return {}; if (mode === 'dies') { t.die(Object.assign(new Error('x'), { code: 'ERR_WORKER_OUT_OF_MEMORY' })); return null; } return mode === 'silent' ? null : { made: 1, how: 'on' }; });
  const a = await w.own.make(who('a')); mode = 'dies'; const p = w.own.make(who('b')), q = w.own.make(who('c')); mode = 'dies'; const b = await p; mode = 'ok'; const c = await q; ok(a.how === 'on' && b.failed && b.no === 'gone' && c.how === 'on' && w.T.made.length === 2 && w.lines.length > 0, 'a thread that dies: its asker is told, and the next one is served by a new thread', { a, b, c, lines: w.lines });
  mode = 'silent'; let late = null; w.own.make(who('d')).then((r) => { late = r; }); await turns(); const still = late; await w.clock.go(121000); mode = 'ok'; const e = await w.own.make(who('e')); ok(still === null && late && late.no === 'late' && w.T.made.at(-2).ended && e.how === 'on', 'one that says nothing is given up after two minutes, and its thread with it', { late, e });
  // …and one that reads a long file says that it moves
  let ends = null, id = 0, th = null; const f = world((m, t) => (m.op === 'open' ? {} : new Promise((r) => { id = m.id; th = t; ends = () => r({ made: 1, how: 'whole' }); }))); let got = null; f.own.make(who('long')).then((r) => { got = r; }); await turns(); for (let i = 0; i < 4; i++) { await f.clock.go(100000); th.says({ id, moves: true }); } const on = got; ends(); await turns(); ok(on === null && got && got.how === 'whole' && f.T.made.length === 1, 'one that says each part it has read is waited for, however long the file is', { on, got });
}
{
  let dir = null; const w = world((m) => (m.op === 'open' ? {} : { made: 1, how: 'on' }), { place: () => (dir ? { dir } : { why: 'every folder lands on a network mount' }) }), a = await w.own.make(who('a')), b = await w.own.make(who('b')); dir = '/x'; const c = await w.own.make(who('a')); await w.clock.go(60001); const d = await w.own.make(who('a'));
  ok(a.no === 'place' && b.no === 'place' && w.lines.length === 1 && /network mount/.test(w.lines[0]) && c.no === 'place' && d.how === 'on', 'no place for them: said once, and asked again a minute later', { a, c, d, lines: w.lines });
  let held = true; const h = world((m) => (m.op === 'open' ? (held ? { no: 'held' } : {}) : { made: 1, how: 'on' })), x = await h.own.make(who('a')); held = false; await h.clock.go(60001); const y = await h.own.make(who('a')); ok(x.no === 'held' && y.how === 'on' && h.lines.length === 1 && h.T.log[0].op === 'open', 'another hub holds them: none here, until it is gone', { x, y, lines: h.lines });
}

console.log('④ A DELETED CONVERSATION');
{
  const run = async (C) => { const gone = new Set(['x']); let free = null; const w = world((m) => (m.op === 'open' ? {} : m.op === 'drop' ? { n: 1 } : new Promise((r) => { free = () => r({ made: 1, how: 'whole' }); })), { C, gone }), a = await w.own.make(who('x')); const p = w.own.make(who('y')); await turns(); gone.add('y'); free(); const b = await p; return { a, b, acts: w.acts() }; };
  const g = await run(R), LEFT = await run(copy("if (isGone(w.conv, w.program)) { await ask({ op: 'drop'", "if (false) { await ask({ op: 'drop'", 'made is made')); ok(g.a.no === 'deleted' && g.b.no === 'deleted' && g.acts === 'y -y', 'one that is deleted already is not made; one that is deleted while its record is made has none behind it', g); ok(LEFT.acts === 'y', 'RED (made is made): its words stand in the folder', LEFT);
  const w = world((m) => (m.op === 'open' ? {} : m.op === 'drop' ? { n: 1 } : { made: 1, how: 'on' })); w.own.spoke(who('a')); await w.own.drop([who('a')]); await w.clock.go(20000); ok(w.acts() === '-a', 'and what was to be made of it a moment later is not', w.acts());
}

console.log('⑤ WHERE THEY LIE');
{
  const mi = (...ms) => ms.map(([at, fs1], i) => `${30 + i} 1 0:${i} / ${at} rw - ${fs1} x rw`).join('\n') + '\n', no = { lstat: () => null, readlink: () => '', facts: () => ({ exists: false }) }, P = (mountinfo, dataDir = '/w/data') => R.placeOf({ dataDir, home: '/home/u', uid: 7, mountinfo, ...no });
  const local = P(mi(['/', 'ext4'])), net = P(mi(['/', 'ext4'], ['/home', 'nfs4'])), none = P(mi(['/', 'ext4'], ['/home', 'nfs4'], ['/var/tmp', 'nfs4'])), other = P(mi(['/', 'ext4']), '/w2/data');
  ok(local.dir === '/home/u/.vibespace/local/db' && net.dir === '/var/tmp/vibespace-7/db' && !none.dir && /mount/.test(none.why) && local.of === '/w/data' && other.of === '/w2/data', 'on the machine\'s own disk alone; none where there is none', { local, net, none, other });
  ok(R.keepsOf('opencode') === true && R.keepsOf('claude') === false && R.keepsOf('nobody') === false, 'the programs whose lines are ours have records, and no other yet', [R.keepsOf('opencode'), R.keepsOf('claude')]);
  // two data folders on one machine: each has a folder of its own there, by where it really is
  const data = path.join(DIR, 'data'), alias = path.join(DIR, 'data-by-another-name'), two = path.join(DIR, 'data-2'), base = path.join(DIR, 'db-of-all'); fs.symlinkSync(data, alias); fs.mkdirSync(two, { recursive: true });
  const open = async (of) => { const own = R.create({ dataDir: of, buffersDir: path.join(of, 'session-buffers'), place: () => ({ dir: base, of }), isGone: () => false, log: () => { } }); const z = await own.sizes(); await own.stop(); return z.dir; }, dirs = [await open(data), await open(alias), await open(two)];
  ok(dirs[0] === dirs[1] && dirs[2] !== dirs[0] && dirs.every((d) => /\/db-of-all\/[0-9a-f]{16}$/.test(d)), 'each data folder\'s records lie by themselves, by where that folder really is', dirs);
}

console.log('⑥ WHAT IS OWED, WHAT IS KEPT, WHAT FAILS');
{
  // a window of it that is no more, whose lines are not kept yet: nobody is shown a record without them, and nobody else waits for that
  let keeps = null; const run = async (C) => { const w = world((m) => (m.op === 'open' ? {} : { made: 1, how: 'on' }), { C, settle: (x) => (x.conv === 'a' ? new Promise((r, no) => { keeps = { r, no }; }) : null) }), out = {}; w.own.make(who('a', { window: null })).then((r) => { out.a = r; }); const b = await w.own.make(who('b', { window: null })); await turns(); const still = w.acts(); keeps.r(); await turns(); const first = out.a, acts = w.acts(); w.own.make(who('a', { window: null })).then((r) => { out.c = r; }); await turns(); keeps.no(Object.assign(new Error('full'), { code: 'ENOSPC' })); await turns(); return { still, first, acts, c: out.c, all: w.acts(), b: b.how, lines: w.lines }; };
  const g = await run(R); ok(g.still === 'b' && g.first && g.first.how === 'on' && g.acts === 'b a' && g.c && g.c.no === 'owed' && g.all === 'b a' && g.lines.length === 1 && /ENOSPC/.test(g.lines[0]), 'what is still owed of a conversation is kept first, and the next one does not wait for that; where it cannot be kept there is no record', g);
  let asked = 0; const v = world((m) => (m.op === 'open' ? {} : { made: 1, how: 'on' }), { settle: async () => { asked++; } }); for (let i = 0; i < 3; i++) await v.own.make(who('a', { window: 'sess-1' })); const n1 = asked; await v.own.make(who('a', { window: 'sess-2' })); ok(n1 === 1 && asked === 2, 'of one that runs it is asked once a window, not at each turn', { n1, asked });
}
{
  // a run was kept: the record that stands is made of it, and where there is none nothing begins; beside one that waits for an answer it is that one's making
  const w = world((m) => (m.op === 'open' ? {} : { made: 1, how: 'whole' }), { windowOf: (x) => (x.conv === 'b' ? 'sess-9' : null) }); await w.own.kept(who('a')); await w.own.kept(who('b')); const z = w.own.make(who('z')), p = w.own.kept(who('c')), q = w.own.make(who('c', { window: null })); await z; await p; await q; const ms = w.T.log.filter((m) => m.op === 'make').map((m) => [m.conv, m.only, m.where.window]);
  ok(J(ms) === J([['a', true, null], ['b', true, 'sess-9'], ['z', false, null], ['c', false, null]]) && w.T.log.every((m) => m.op !== 'make' || (typeof m.who === 'string' && m.who.length === 32 && m.makes === 'acp')), 'a run that is kept makes the record anew where one stands; with the window that runs the conversation by now; and never in the way of somebody who opens it', ms);
}
{
  // the window that was kept is over, also while the hub's list has it still; and where no clean record comes of that making, the one that stands goes
  const run = async (C, gives, o = {}) => { const w = world((m, t) => { if (m.op === 'open') return {}; if (m.op === 'drop') return { n: 1 }; const a = gives(m); if (a === 'dies') { t.die(Object.assign(new Error('x'), { code: 'ERR_WORKER_OUT_OF_MEMORY' })); return null; } return a; }, { C, windowOf: (x, over = () => false) => (over('sess-9') ? null : 'sess-9'), ...o }); await w.own.kept(who('a', { window: 'sess-9' })); return { acts: w.acts(), with: w.T.log.filter((m) => m.op === 'make').map((m) => m.where.window) }; };
  const made = (m) => ({ made: 1, how: 'whole', raw: !!m.where.window }), g = await run(R, made), STILL = await run(copy('windowOf(w, (x) => ended.has(x))) || null; return id && ended.has(id) ? null : id; };', 'windowOf(w)) || null; return id; };', 'as the list says'), made);
  ok(J(g) === J({ acts: 'a', with: [null] }) && J(STILL.with) === J(['sess-9']), 'a window that was kept is over, though it stands in the hub\'s list for a moment more. RED (as the list says): its record is made of what it said, in clear', { g, red: STILL });
  const none = await run(R, () => ({ no: 'none', made: 0 })), large = await run(R, () => ({ no: 'too-large' })), dies = await run(R, () => 'dies'), owed = await run(R, made, { settle: async () => { throw Object.assign(new Error('x'), { code: 'ENOSPC' }); } }), LEFT = await run(copy('if (w.kept && !windowNow(w) &&', 'if (false &&', 'what stands stands'), () => ({ no: 'too-large' }));
  ok(none.acts === 'a' && large.acts === 'a -a' && dies.acts === 'a -a' && owed.acts === '-a' && LEFT.acts === 'a', 'where that making gives none, the record that stands is taken away; where there is none, nothing is. RED (what stands stands): what was taken out of the lines is still in it', { none, large, dies, owed, red: LEFT });
  // …but one whose lines were kept and that says something later runs on
  const w = world((m) => (m.op === 'open' ? {} : { made: 1, how: 'on' }), { windowOf: (x, over = () => false) => (over('sess-9') ? null : 'sess-9') }); await w.own.kept(who('a', { window: 'sess-9' })); w.own.spoke(who('a', { window: 'sess-9' })); await w.clock.go(11000); w.own.spoke(who('a', { window: 'sess-9' })); await w.clock.go(11000); const its = w.T.log.filter((m) => m.op === 'make').map((m) => m.where.window); ok(J(its) === J([null, null, 'sess-9']), 'a word that comes a moment behind its end is none of a window that runs; one that comes later is', its);
}
{
  // somebody opens its history while its own asking stands in the line: that one was not asked what is owed, for its window ran
  const run = async (C) => { let free = null, asked = []; const w = world((m) => (m.op === 'open' ? {} : m.conv === 'z' ? new Promise((r) => { free = () => r({ made: 1, how: 'on' }); }) : { made: 1, how: 'on' }), { C, settle: async (x) => { asked.push(x.window || null); } }); await w.own.make(who('b', { window: 's1' })); w.own.make(who('z', { window: null })); await turns(); asked = []; const p = w.own.make(who('b', { window: 's1' }), { front: false }), q = w.own.make(who('b', { window: null })); await turns(); free(); await p; await q; return asked; };
  const g = await run(R), ONCE = await run(copy("done: [...was.done, done] }); if (was.act === 'make') owedOf(k, was).then(next); }", 'done: [...was.done, done] }); }', 'asked once')); ok(J(g) === '[null]' && J(ONCE) === '[]', 'an asking that joins one that waits, and knows of no window that runs, asks what is owed. RED (asked once): what the window said last is missing, and nobody says so', { g, red: ONCE });
}
{
  // a window that ended on a full disk: each turn of the next one would read all of it again
  const run = async (C) => { let n = 0; const w = world((m) => (m.op === 'open' ? {} : { made: 1, how: 'on' }), { C, settle: async () => { n++; throw Object.assign(new Error('x'), { code: 'ENOSPC' }); } }), got = []; for (let i = 0; i < 6; i++) got.push((await w.own.make(who('a', { window: 's1' }), { front: false })).no); return { n, got: got.join() }; };
  const g = await run(R), EACH = await run(copy("out = { no: 'owed', failed: true }; rest(k); last.set(k, clock.now()); }", "out = { no: 'owed', failed: true }; }", 'at each turn')); ok(g.n === 2 && g.got === 'owed,owed,rests,rests,rests,rests' && EACH.n === 6, 'what cannot be kept is not tried again at each turn\'s end. RED (at each turn): all of it is read each time', { g, red: EACH });
}
{
  // it fails, and fails again
  let bad = true; const run = async (C) => { bad = true; const w = world((m, t) => { if (m.op === 'open') return {}; if (bad && m.conv === 'a') { t.die(Object.assign(new Error('x'), { code: 'ERR_WORKER_OUT_OF_MEMORY' })); return null; } return { made: 1, how: 'on' }; }, { C }), got = []; for (let i = 0; i < 6; i++) got.push((await w.own.make(who('a'))).no); bad = false; await w.clock.go(5 * 60000 + 1); const back = await w.own.make(who('a')); return { got: got.join(), acts: w.acts().split(' ').length, back: back.how }; };
  const g = await run(R), EACH = await run(copy("else if ((rests.get(k) || { until: 0 }).until > clock.now()) out = { no: 'rests' };", '', 'at each asking')); ok(g.got === 'gone,gone,rests,rests,rests,rests' && g.acts === 3 && g.back === 'on' && EACH.acts === 7, 'a making that fails twice is not begun at each opening again, but after a while. RED (at each asking): the whole of it each time', { g, red: EACH });
}
{
  // it was used longest ago and made room for another: the answerer lets its file go, and an older view of it is told
  const w = world((m) => (m.op === 'open' ? {} : m.op === 'make' ? (m.conv === 'a' ? { made: 1, how: 'whole' } : { made: 2, how: 'whole', went: [{ stem: require(path.join(REPO, 'src/record-form.js')).stemOf(who('a')), made: 1 }] }) : { rows: [] })); await w.own.make(who('a')); const one = await w.own.tell(who('a'), 1, 'tail', {}); await w.own.make(who('b')); const two = await w.own.tell(who('a'), 1, 'tail', {}); await turns(); ok(!!one && two === null && w.T.log.some((m) => m.op === 'let-go' && /\.1\.db$/.test(m.file)), 'one that had to make room is read no more, and its file is let go', { one, two });
  // …and one that was deleted while the folder was not open goes as it is opened
  const d = world((m) => (m.op === 'open' ? {} : m.op === 'drop-who' ? { n: 1 } : { made: 1, how: 'on' }), { digests: ['x1', 'x2'], digestGone: (x) => x === 'x2' }); await d.own.make(who('a')); ok(J(d.T.log.filter((m) => m.op === 'drop-who').map((m) => m.digests)) === '[["x2"]]', 'the records of conversations that were deleted meanwhile go as their folder is opened', d.T.log.map((m) => m.op));
  // a program's own file: the folder it lies in is part of whose record it is, for a copied conversation may go on in two; a deletion takes both, by the digest of its id; where its storage does not answer nothing is asked
  const DG = require(path.join(REPO, 'src/server/deleted-list.js')).digestOf('a'), own2 = world((m) => (m.op === 'open' ? {} : m.op === 'drop' ? { n: 0 } : m.op === 'drop-who' ? { n: 2, went: [] } : { made: 1, how: 'on' })), F1 = (folder, files = ['/h/a.jsonl']) => ({ program: 'claude', conv: 'a', folder, files: () => files, inputs: () => ({ sent: [], hideEmptyHooks: true }) }); const p1 = own2.own.make(F1('-w-one')), p2 = own2.own.make(F1('-w-two')); await p1; await p2; const hung = await own2.own.make(F1('-w-one', [])); own2.own.spoke(F1('-w-one')); const gone = await own2.own.drop([{ program: 'claude', conv: 'a' }]); await own2.clock.go(20000); const log = own2.T.log, its = log.filter((m) => m.op === 'make');
  ok(its.length === 2 && J(its.map((m) => m.folder)) === '["-w-one","-w-two"]' && its.every((m) => J(m.where.files) === '["/h/a.jsonl"]' && m.where.inputs.hideEmptyHooks === true && !m.where.dataDir) && hung.no === 'storage' && gone.n === 2 && J(log.filter((m) => m.op === 'drop-who').map((m) => m.digests)) === J([[DG]]), 'of a program with a file of its own: a record for each folder it stands in, what the hub knows handed with each making, and a deletion takes all of them', { its: its.map((m) => [m.folder, m.where]), hung, gone });
  // …nor long for one of another's: that one gives way, and is made behind it, and its asker hears of that
  { let slow = true; const g = world((m) => (m.op === 'open' ? {} : m.op === 'drop' ? { n: 1 } : m.op === 'drop-who' ? { n: 0, went: [] } : slow ? null : { made: 1, how: 'whole' })), p = g.own.make(who('long')); await turns(); const one = g.own.drop([who('x')]); await turns(); await g.clock.go(1900); const waits = g.acts(); slow = false; await g.clock.go(200); const e = await Promise.race([one, turns(40).then(() => null)]), r = await p; ok(waits === 'long' && e && e.n === 1 && r.how === 'whole' && g.acts() === 'long -x long' && g.T.made.length === 2, 'a deletion waits two seconds for what is being made of another conversation, and no longer: that one comes again behind it', { waits, e, r, acts: g.acts() }); }
  // …but one deletion behind the other would keep it from ever being made: the third time it is let through
  const often = async (C) => { let free = null; const g = world((m) => (m.op === 'open' ? {} : m.op === 'drop' ? { n: 1 } : m.op === 'drop-who' ? { n: 0, went: [] } : new Promise((yes) => { free = () => yes({ made: 1, how: 'whole' }); })), { C }), p = g.own.make(who('long')), done = []; await turns(); for (const x of ['a', 'b', 'c']) { g.own.drop([who(x)]).then((d) => done.push(`${x}${d.n}`)); await turns(); await g.clock.go(2500); await turns(); } const acts = g.acts(), before = done.join(); free(); const r = await p; await turns(); return { acts, before, r: r.how, done: done.join() }; };
  { const g = await often(R), EACH = await often(copy('(own || (its1.gave || 0) < GIVES)', 'true', 'each time')); ok(g.acts === 'long -a long -b long' && g.before === 'a1,b1' && g.r === 'whole' && g.done === 'a1,b1,c1' && EACH.acts === 'long -a long -b long -c long', 'a long making that gave way twice is let through, and the deletion behind it waits. RED (each time): it never comes home', { g, red: EACH }); }
  // a deletion does not wait for a making of that very conversation
  let hangs = true; const h = world((m) => (m.op === 'open' ? {} : m.op === 'drop' ? { n: 1 } : m.op === 'drop-who' ? { n: 0, went: [] } : hangs ? null : { made: 1, how: 'on' })), p = h.own.make(who('a')); await turns(); const drop = await h.own.drop([who('a')]), a = await p; ok(drop.n === 1 && a.no === 'dropped' && h.T.made.length === 2, 'a deletion ends the making of that conversation and takes its record away', { drop, a });
}
console.log('⑦ THE HUB\'S OWN WIRING');
{
  const ST = require(path.join(REPO, 'src/server/own-lines-store.js')), { DatabaseSync } = require('node:sqlite'), HOT = ['sk-', 'ant-'].join('') + 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4', root = path.join(DIR, 'hub'), dataDir = path.join(root, 'data'), buffersDir = path.join(dataDir, 'session-buffers'); fs.mkdirSync(buffersDir, { recursive: true });
  const T = talk(9, 6), last = T.length, its = [...T, { ts: '2027-01-03T00:00:00.000Z', type: 'acp', kind: 'user', msgId: 'hot', content: [{ type: 'text', text: `the key is ${HOT} and that is all` }] }, { ts: '2027-01-03T00:00:01.000Z', type: 'acp', kind: 'prompt_end', promptId: 'h', stopReason: 'end_turn' }].map((r, i) => (i < last ? r : { ...r, n: `${T[0].n.split('.')[0]}.${i + 1}` }));
  fs.writeFileSync(path.join(buffersDir, 'sess-7-1.buf'), its.map((r) => J(r) + '\n').join('')); fs.writeFileSync(path.join(buffersDir, 'sess-7-1.json'), J({ pid: 1, mode: 'chat', backend: 'opencode', sessionId: 'ses7', cwd: '/w', sessionName: '' }));
  const session = { backend: 'opencode', mode: 'chat', backendSessionId: 'ses7' }, live = new Map([['sess-7-1', session]]), lines = [], own = R.begin({ rootDir: root, dataDir, buffersDir, activeSessions: live, throwaway: true, log: (l) => lines.push(l) }), w = who('ses7'), has = async () => { const f = await own.find(w); if (!f) return null; const db = new DatabaseSync(f.file, { readOnly: true }); try { return db.prepare('SELECT body FROM card').all().some((r) => String(r.body).includes(HOT)); } finally { db.close(); } };
  const a = await own.make(w), hot = await has(), k = await ST.keepWindow(buffersDir, 'sess-7-1'); for (let i = 0; i < 400 && (own._state().busy || own._state().waits); i++) await new Promise((r) => setTimeout(r, 10)); const after = await has(), still = live.size; await own.stop(); ST.listen(null); R.install(null);
  ok(a.raw === true && hot === true && k.kept && after === false && still === 1 && !lines.length, 'the window\'s lines are kept while the hub still has it in its list: the record is made anew of what was kept, and the secret is not in it', { a, hot, k, after, lines });
}
report();
