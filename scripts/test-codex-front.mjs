#!/usr/bin/env node
// WHICH CONVERSATION STANDS IN FRONT IN A CODEX TERMINAL, AND A TERMINAL AT REST IS ASKED NOTHING (row B-9a0f, step one; src/discovery-facts.js frontOf, src/codex-session-store.js armCodexWitness). Codex holds the lock and the file of every conversation it had open since its start, so two of them were
// a riddle for good, and one that nobody had spoken in was asked about every thirty seconds without an end. A lock is taken anew at each beginning and each bringing back: the newest one is in front. In-process: rows made by hand, stand-ins for a Codex that holds locks (this node under that name, ended by the
// end of its input), a clock moved by hand. No real Codex; what it does with its locks is measured (0.177.3).
//   ① the table   ② what the walk reads of a real process   ③ the first id: at rest nothing is asked, three bells   ④ the hook's call and the terminal's own word   ⑤ a paired machine's answer   ⑥ a Restart of a terminal in which nobody has spoken
import { anchored, scratchDir, scratchHome } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const MC = mutantCopies('codex-front', REPO); process.env.HOME = scratchHome('codex-front'); delete process.env.CODEX_HOME;
const DF_REL = 'src/discovery-facts.js', CS_REL = 'src/codex-session-store.js', DF = require('../src/discovery-facts.js'), CS = require('../src/codex-session-store.js'), DF_SRC = read(DF_REL), CS_SRC = read(CS_REL);
const id = (n) => `01a2bcf8-3175-73e3-b38d-${String(n).padStart(12, '0')}`, [X, Y, Z, H] = [1, 2, 3, 9].map(id), LOCKS = 'thread-writer-locks';

console.log('— ① the table');
const W = { pid: 100, start: 'l1000', boot: 'b' }, UP = [{ pid: 150, start: 'l1001' }, { pid: 100, start: 'l1000' }];
/** a row of the walk: conversation `t`, its lock taken at `at` (0: that program keeps none); `o` = what else is so */
const row = (t, at, o = {}) => ({ threadId: t, pid: 200, start: 'l1100', boot: 'b', chain: UP, kind: 'primary', path: `/s/${t}`, ...(at ? { lockAt: at, lockDir: '/h/locks' } : {}), ...o }), silent = (t, at, o = {}) => row(t, at, { kind: null, path: null, silent: true, ...o }), deep = { pid: 300, start: 'l1200', chain: [{ pid: 250, start: 'l1150' }, { pid: 200, start: 'l1100' }, ...UP] };
const says = (rows, by = DF) => { const v = by.ownThreadOf(W, rows); return v.threadId ? `own ${v.threadId.slice(-1)}` : v.waits ? `waits ${v.waits.slice(-1)}` : v.unread ? `unread ${v.unread.map((t) => t.slice(-1))}` : v.ambiguous ? `ambiguous ${v.ambiguous.map((t) => t.slice(-1)).sort()}` : 'none'; };
{
  const TABLE = [
    ['one that was spoken in', [row(X, 5000)], 'own 1'],
    ['nobody has spoken yet: its lock alone', [silent(X, 5000)], 'waits 1'],
    ['a second one begun and spoken in: the newer lock, whichever stands first', [row(X, 5000), row(Y, 9000)], 'own 2'],
    ['…the first one brought back in it: its lock is the newest again', [row(X, 12000), row(Y, 9000)], 'own 1'],
    ['a new one begun, and nobody has spoken in it: never the one before it', [row(X, 5000), silent(Y, 9000)], 'waits 2'],
    ['a lock so young that its file may still come, and be a helper\'s', [row(X, 5000), silent(Y, 9000, { young: true })], 'unread 2'],
    ['a helper\'s, newer than all: it never stands in front', [row(X, 5000), row(H, 9000, { kind: 'subagent' })], 'own 1'],
    ['a review\'s, the same', [row(X, 5000), row(H, 9000, { kind: 'review' })], 'own 1'],
    ['the head of the newest is not read yet', [row(X, 5000), row(Y, 9000, { kind: null })], 'unread 2'],
    ['…an older one\'s is not: that is no matter', [row(X, 5000, { kind: null }), row(Y, 9000)], 'own 2'],
    ['two of one moment (a disk that tells whole seconds)', [row(X, 9000), row(Y, 9000)], 'ambiguous 1,2'],
    ['a `codex exec` that the agent runs, below the window\'s program, with a newer lock', [row(X, 5000), row(Z, 9000, deep)], 'own 1'],
    ['…while the window\'s own program keeps none and has a file open', [row(X, 0), row(Z, 9000, deep)], 'ambiguous 1,3'],
    ['two programs side by side below one wrapper', [row(X, 5000), row(Y, 9000, { pid: 201 })], 'ambiguous 1,2'],
    ['a program that keeps no locks, one conversation', [row(X, 0)], 'own 1'],
    ['…and two: as before', [row(X, 0), row(Y, 0)], 'ambiguous 1,2'],
    ['another window\'s program', [row(X, 5000, { chain: [{ pid: 101, start: 'l1000' }] })], 'none'],
  ], got = TABLE.map(([, rows]) => says([...rows])), turned = TABLE.map(([, rows]) => says([...rows].reverse())), bad = TABLE.filter(([, , want], i) => got[i] !== want || turned[i] !== want).map(([what, , want], i) => ({ what, want }));
  ok(!bad.length, `${TABLE.length} cases of what one program holds, in either order: the newest lock is in front, a helper never, and where nobody has spoken that is said`, { bad, got, turned });
  const old = MC.load(DF_REL, anchored(DF_SRC, '  if (mine.some((h) => h.lockAt > 0)) return frontOf(w, mine);\n', '', 'the locks are not asked'), 'no-locks'), eager = MC.load(DF_REL, anchored(DF_SRC, '  if (first.silent ? first.young : first.kind == null)', '  if (!first.silent && first.kind == null)', 'a young lock is believed'), 'eager');
  ok(says(TABLE[2][1], old) === 'ambiguous 1,2' && says(TABLE[11][1], old) === 'ambiguous 1,3' && says(TABLE[5][1], eager) === 'waits 2', 'RED: without the locks a second conversation, or a program that the agent runs, is a riddle for good; a lock believed at once is taken for a new conversation while it may be a helper\'s', { two: says(TABLE[2][1], old), exec: says(TABLE[11][1], old), young: says(TABLE[5][1], eager) });
  const held = DF.ownThreadOf(W, [row(X, 5000), row(Y, 9000), row(Z, 9500, deep)]).held; ok(same([...held].sort(), [X, Y, Z]), 'beside the one in front: all that is held below this window, so that the folder-and-time road gives none of them to a neighbour', held);
}

console.log('— ② what the walk reads of a real process');
const TOP = fs.realpathSync(scratchDir('codex-front')), HOME = path.join(TOP, 'home'), SESS = path.join(HOME, 'sessions'), DAY = path.join(SESS, '2026', '12', '28'), LOCKDIR = path.join(HOME, LOCKS); for (const d of [DAY, LOCKDIR]) fs.mkdirSync(d, { recursive: true });
const bin = path.join(TOP, 'codex'); fs.symlinkSync(process.execPath, bin);
const lock = (t, at) => { const f = path.join(LOCKDIR, `${t}.lock`); fs.writeFileSync(f, ''); if (at) fs.utimesSync(f, new Date(at), new Date(at)); return f; };
const talk = (t, more = {}) => { const f = path.join(DAY, `rollout-2026-12-28T08-00-00-${t}.jsonl`); fs.writeFileSync(f, J({ type: 'session_meta', payload: { id: t, cwd: '/w', source: 'cli', ...more } }) + '\n'); return f; };
/** a stand-in for a Codex that has `files` open → { pid, end } */
const holds = async (...files) => { const fds = files.map((f) => fs.openSync(f, 'r+')), p = spawn(bin, ['-e', "process.stdin.on('end', () => process.exit(0)).resume(); console.log('up')"], { stdio: ['pipe', 'pipe', 'ignore', ...fds] }); fds.forEach((fd) => fs.closeSync(fd)); const gone = new Promise((r) => p.once('exit', r)); await new Promise((r) => p.stdout.once('data', r)); return { pid: p.pid, end: async () => { p.stdin.end(); await gone; } }; };
const walk = (pid) => (DF.listOpenCodexRolloutHolders({ sessionsDir: SESS }) || []).filter((r) => r.pid === pid);
if (process.platform === 'linux') {
  const T0 = Date.now() - 60000, p = await holds(lock(X, T0), talk(X), lock(Y, T0 + 9000), lock(H, T0 + 12000), talk(H, { thread_source: 'subagent', source: { subagent: { thread_spawn: { parent_thread_id: X, depth: 1 } } } }), path.join(LOCKDIR, `${X}.lock`)), rows = walk(p.pid).map((r) => (r.lockAt ? { ...r, lockAt: Math.round(r.lockAt) } : r)), by = Object.fromEntries(rows.map((r) => [r.threadId.slice(-1), r]));
  ok(rows.length === 3 && same([by[1].kind, by[1].lockAt, by[1].silent], ['primary', T0, undefined]) && same([by[2].kind, by[2].path, by[2].lockAt, by[2].silent, by[2].young], [null, null, T0 + 9000, true, undefined]) && same([by[9].kind, by[9].lockAt], ['subagent', T0 + 12000]) && rows.every((r) => r.lockDir === LOCKDIR),
    'a process that has three locks and two files open: one row a conversation, with the time of its lock and what its own head says; one that has no file stands as «nobody has spoken»', rows.map((r) => [r.threadId.slice(-1), r.kind, r.lockAt, r.silent || false]));
  const paths = DF.listOpenCodexRolloutPaths({ sessionsDir: SESS }).filter((f) => f.startsWith(DAY)); ok(paths.length === 2, 'who asks which conversation files are open hears of files alone, as before', paths.length);
  let young = {}; for (let i = 0; i < 40 && !young.young; i++) { fs.utimesSync(path.join(LOCKDIR, `${Y}.lock`), new Date(), new Date()); young = walk(p.pid).find((r) => r.threadId === Y) || {}; }   // (a busy machine takes longer for its walk than such a lock is young)
  // a home that is a link: the kernel names what is open by its real place; and one whose conversation files lie where this walk does not look
  fs.symlinkSync(HOME, path.join(TOP, 'alias')); const from = (home) => DF.listOpenCodexRolloutHolders({ sessionsDir: path.join(TOP, home, 'sessions') }).filter((r) => r.pid === p.pid).map((r) => [r.threadId.slice(-1), r.silent || false]).sort(), WAS = MC.load(DF_REL, anchored(DF_SRC, 'if (!seesFiles(l.dir)) continue;', '', 'any lock counts'), 'any-lock'), blind = WAS.listOpenCodexRolloutHolders({ sessionsDir: path.join(TOP, 'elsewhere', 'sessions') }).filter((r) => r.pid === p.pid);
  ok(same(from('alias'), [['1', false], ['2', true], ['9', false]]) && same(from('elsewhere'), []) && blind.length === 3 && blind.every((r) => r.silent), 'a home reached through a link: the same rows; one whose files this walk does not see: none, for «no file» would only mean «not seen» (RED, any lock counts: three conversations in which nobody ever spoke)', { alias: from('alias'), elsewhere: from('elsewhere'), blind: blind.length });
  fs.rmSync(path.join(LOCKDIR, `${X}.lock`)); const gone = walk(p.pid).find((r) => r.threadId === X);
  ok(young.young === true && gone && gone.lockAt === undefined && gone.kind === 'primary', 'a lock taken this moment is young; one whose name is gone is let go: its conversation\'s file alone says that it is open', { young: young.young, gone: gone && gone.lockAt });
  await p.end(); for (const f of fs.readdirSync(LOCKDIR)) fs.rmSync(path.join(LOCKDIR, f));
} else console.log('  (no process files on this system: the walk answers «not known», as before)');

console.log('— ③ the first id');
const turns = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
/** a clock moved by hand */
const clock = () => { const c = { t: 0, q: [], now: () => c.t, schedule: (fn, ms) => { c.q.push({ at: c.t + ms, fn }); return { unref() { } }; }, pass: async (ms) => { await turns(); const T = c.t + ms; for (;;) { c.q.sort((a, b) => a.at - b.at); const e = c.q[0]; if (!e || e.at > T) break; c.q.shift(); c.t = e.at; e.fn(); await turns(); } c.t = T; await turns(); } }; return c; };
/** one window that waits for its first id: `held` = what its program holds now (a list, or null: not known) · `tells`: its program has told its terminal a word · `since` = how the walk behind a bell answers · `dir` = the folder of its locks: its own, for windows of one folder share a watch */
let nth = 0;
const waits = (mod = CS, { held = [], noWatch = false, tells = true, since = null, dir: at = `/h${++nth}/locks` } = {}) => {
  const c = clock(), w = { c, s: { backend: 'codex', mode: 'terminal' }, held, looks: 0, got: [], doors: [], told: 0, logs: [], refuse: null }, act = w.act = new Map([['w1', w.s]]), look = async () => { w.looks++; const rows = await w.held; return rows && rows.map((r) => (r.lockDir ? { ...r, lockDir: at } : r)); };
  const watch = (dir, o, fn) => { const d = { dir, fn, closed: false, close: () => { d.closed = true; } }; w.doors.push(d); return d; };
  mod.armCodexWitness({ id: 'w1', session: w.s, activeSessions: act, wrapperOf: () => W, onAdopt: (t) => { if (t === w.refuse) return false; w.got.push(t); w.s.backendSessionId = t; return true; }, announce: () => { w.told++; }, holdersAsync: look, holdersSince: since ? (t) => since(t, look) : look, watch: noWatch ? null : watch, tells: () => tells, log: (l) => w.logs.push(l), schedule: c.schedule, now: c.now });
  w.event = async (name) => { for (const d of w.doors.filter((x) => !x.closed)) d.fn('rename', name); await w.c.pass(CS.SETTLE_MS); }; return w;
};
/** …at rest: nobody has spoken in X */
const atRest = async (mod = CS, o = {}) => { const w = waits(mod, { held: [silent(X, 5000)], ...o }); await w.c.pass(3000); return w; };
const HOUR = 3600e3;
{
  const w = waits(); await w.c.pass(2000); w.held = [silent(X, 5000)]; await w.c.pass(3000); const seen = w.looks, rest = CS.restsCodex(w.s); await w.c.pass(HOUR); const still = w.looks;
  ok(rest && seen === 3 && still === seen && !w.got.length && w.c.q.length === 0 && same(w.doors.map((d) => d.closed), [false]) && /^\/h\d+\/locks$/.test(w.doors[0].dir) && w.told === 1 && !w.logs.length, 'A TERMINAL AT REST: its program is there and nobody has spoken; the page is told so once, one folder is watched, and in an hour nothing is asked', { seen, still, doors: w.doors.length, told: w.told });
  const clocked = async (o) => { const x = waits(CS, o); await x.c.pass(2000); x.held = [silent(X, 5000)]; await x.c.pass(3000); const c0 = x.looks; await x.c.pass(HOUR); return [x.looks - c0 > 100, CS.restsCodex(x.s)]; }, mute = await clocked({ tells: false }), before = await clocked({ noWatch: true });
  ok(same([mute, before], [[true, true], [true, false]]), 'a program that has told its terminal no word, whose first message might ring nothing: it rests, and the clock goes on beside it; RED (nobody can ring: the release): more than a hundred looks in that hour', { mute, before });
  // the first message: a bell with a word. Its file comes some ms later
  const rung = CS.ringCodex(w.s); await turns(); const early = [w.got.length, CS.restsCodex(w.s), w.told]; w.held = [row(X, 5000)]; await w.c.pass(50); await rung;
  ok(same(early, [0, false, 2]) && same(w.got, [X]) && w.s._codexWitness === undefined && w.doors.every((d) => d.closed) && CS.ringCodex(w.s) === null && w.logs.filter((l) => /adopted/.test(l)).length === 1, 'SOMEBODY SPEAKS THERE: from that moment on nobody calls it unspoken; it is looked at at once and again 50 ms later; its file is there, and the window has its conversation; from then on nothing is watched and nothing asked', { early, got: w.got.length, looks: w.looks });
  const never = await atRest(), n0 = never.looks; CS.ringCodex(never.s); await never.c.pass(HOUR); const spent = never.looks - n0, shown = CS.restsCodex(never.s); never.held = [silent(X, 5000), silent(Y, 9000)]; await never.event(`${Y}.lock`); await never.c.pass(HOUR);
  ok(spent === 6 && shown === false && CS.restsCodex(never.s) && never.c.q.length === 0, 'its file never comes: six looks, then rest; and it is not called unspoken any more, for somebody spoke there; the next one begun in it is', { spent, shown, now: CS.restsCodex(never.s), due: never.c.q.length });
}
{
  // EACH LOOK BEHIND A BELL IS A WALK OF ITS OWN: the hub keeps a walk, and gives it to whoever asks for one «begun since»
  const keeps = () => { let kept = null; return (t, look) => { if (kept && kept.began >= t) return kept.p; kept = { began: performance.now(), p: look() }; return kept.p; }; }, comes = async (mod) => { const w = await atRest(mod, { since: keeps() }); mod.ringCodex(w.s); await turns(); w.held = [row(X, 5000)]; await w.c.pass(HOUR); return w.got; };
  const now = await comes(CS), red = await comes(MC.load(CS_REL, anchored(CS_SRC, 'holdersSince(at ?? steadyNow())', 'holdersSince(bell.at = bell.at || steadyNow())', 'one moment for all looks'), 'store-one-walk'));
  ok(same(now, [X]) && same(red, []), 'a walk that began before the file was there is asked once: the next look has one of its own (RED, all looks behind a bell ask for «since the bell»: each gets the same old walk, and the window never has its conversation)', { now, red });
  // THE WATCH STANDS BEFORE THE LAST LOOK: what happened between a look and the watch rang nobody
  const between = async (mod) => { const w = waits(mod, { held: [silent(X, 5000)] }); await w.c.pass(2000); w.held = [silent(X, 5000), row(Z, 9000)]; await w.c.pass(HOUR); return w.got; }, seen = await between(CS), missed = await between(MC.load(CS_REL, anchored(CS_SRC, '      due(BELL_MS[0]); return;\n    }', '    }', 'no look behind the watch'), 'store-late-watch'));
  ok(same(seen, [Z]) && same(missed, []), 'an older one is brought back in the moment before the folder is watched: the one look behind the watch finds it (RED, without that look: for good the window that nobody spoke in)', { seen, missed });
}
{
  const back = await atRest(); back.held = [silent(X, 5000), row(Z, 9000)]; await back.event(`${Z}.lock`);
  ok(same(back.got, [Z]), 'AN OLDER ONE IS BROUGHT BACK before a word was said: the folder of the locks rings, and the window is that one', back.got);
  const long = await atRest(); long.held = [silent(X, 5000), silent(Z, 9000, { young: true })]; await long.event(`${Z}.lock`); await long.c.pass(50); long.held = [silent(X, 5000), silent(Z, 9000)]; await long.c.pass(250); const calm = CS.restsCodex(long.s); long.held = [silent(X, 5000), row(Z, 9000)]; await long.c.pass(1000); ok(calm === false && same(long.got, [Z]), '…a long one, whose file is opened a second behind its lock: not called unspoken meanwhile, and found', { calm, got: long.got });
  const anew = await atRest(), n0 = anew.looks; anew.held = [silent(X, 5000), silent(Y, 9000, { young: true })]; await anew.event(`${Y}.lock`); anew.held = [silent(X, 5000), silent(Y, 9000)]; await anew.c.pass(HOUR); const n1 = anew.looks, told1 = anew.told; for (const n of [Z, H, id(7)]) for (const d of anew.doors) d.fn('rename', `${n}.lock`); await anew.c.pass(HOUR); const n2 = anew.looks; await anew.event('.coordination.lock'); const n3 = anew.looks; await anew.event(null); await anew.c.pass(HOUR);
  ok(CS.restsCodex(anew.s) && !anew.got.length && n1 - n0 === 5 && told1 === 3 && n2 - n1 === 1 && n3 === n2 && anew.looks - n3 === 2 && anew.told === told1 && same(anew.doors.map((d) => d.closed), [true, false]), 'a new one is begun and nobody speaks: five looks, and it rests again. Three locks of other programs in that folder at once: one look, and nothing is said to the page; the folder\'s own lock file is no bell; the folder itself went: it is watched anew', { begun: n1 - n0, others: n2 - n1, own: n3 - n2, went: anew.looks - n3, told: anew.told, doors: anew.doors.map((d) => d.closed) });
  anew.held = [silent(X, 5000), row(Y, 9000)]; await CS.ringCodex(anew.s); ok(same(anew.got, [Y]), '…and the first word there: the window is the new one', anew.got);
  // F1: whoever let a terminal rest, spoke, began a second one and spoke again, all between two looks
  const two = [row(X, 5000), row(Y, 9000)], late = waits(CS, { held: two }); await late.c.pass(2000); const DFold = MC.write(DF_REL, anchored(DF_SRC, '  if (mine.some((h) => h.lockAt > 0)) return frontOf(w, mine);\n', '', 'the locks are not asked'), 'no-locks-2'), old = waits(MC.load(CS_REL, anchored(CS_SRC, "const { ownThreadOf } = require('./discovery-facts');", `const { ownThreadOf } = require(${J(DFold)});`, 'the judge of before'), 'store-old'), { held: two }); await old.c.pass(HOUR);
  ok(same(late.got, [Y]) && !old.got.length && old.logs.filter((l) => /cannot be told/.test(l)).length === 1, 'TWO ARE OPEN AT THE FIRST LOOK: the one in front is the window\'s. RED (the locks not asked): in an hour it has none, and never will', { got: late.got, old: old.logs });
}
{
  // a look that was out as something rang says nothing any more
  const w = await atRest(), real = w.held; let free = null; w.held = new Promise((r) => { free = r; }); const first = CS.ringCodex(w.s); await turns(); w.held = [silent(X, 5000)]; const second = CS.ringCodex(w.s); await turns(); free(real); await turns(); w.held = [row(X, 5000)]; await w.c.pass(50); await first; await second;
  ok(same(w.got, [X]), 'two bells at once: the older look says nothing any more, the looks behind the newer bell go on to the end, and whoever waits for either has the answer', { got: w.got, looks: w.looks });
  // two windows whose programs keep their locks in one folder: one watch for both, and it stands till the last of them is gone
  const one = await atRest(CS, { dir: '/shared/locks' }), other = await atRest(CS, { dir: '/shared/locks' }), door = one.doors[0], q0 = [one.looks, other.looks]; other.held = [silent(X, 5000), row(Z, 9000)]; await one.event(`${Z}.lock`); await other.c.pass(0); const q1 = [one.looks, other.looks], open = door.closed; one.held = [row(X, 5000)]; await CS.ringCodex(one.s);
  ok(one.doors.length === 1 && other.doors.length === 0 && same(q1.map((x, i) => x - q0[i]), [1, 1]) && same(other.got, [Z]) && open === false && same(one.got, [X]) && door.closed, 'two windows in one folder share a watch: a change there is looked at for both; the watch stands till the last of them has its conversation', { q0, q1, other: other.got, one: one.got, open, closed: door.closed });
  // …and one walk: each would ask for one «begun since now», and get a walk of its own, one behind the other
  const together = async (mod) => { let kept = null, walks = 0; const since = (t, look) => { if (!kept || kept.began < t) { walks++; kept = { began: performance.now(), p: look() }; } return kept.p; }, dir = `/together${++nth}/locks`, all = []; for (let i = 0; i < 5; i++) all.push(await atRest(mod, { dir, since })); walks = 0; await all[0].event(`${Z}.lock`); for (const w of all) await w.c.pass(HOUR); return [walks, all.every((w) => mod.restsCodex(w.s))]; };
  const once = await together(CS), each = await together(MC.load(CS_REL, anchored(CS_SRC, 'if (!ringCodex(s, false, at))', 'if (!ringCodex(s, false))', 'each at its own moment'), 'store-each-walks')); ok(same(once, [1, true]) && each[0] > 1 && each[1], 'five windows at rest in one folder, and a lock of another program in it: one walk over the processes answers all five (RED, each asks at its own moment: one walk behind the other)', { once, each });
  const refused = await atRest(); refused.refuse = Y; refused.held = [silent(X, 5000), row(Y, 9000)]; await refused.event(`${Y}.lock`); await refused.c.pass(HOUR); const r0 = refused.got.length; refused.held = [silent(X, 5000), row(Y, 9000), row(Z, 12000)]; await CS.ringCodex(refused.s); ok(r0 === 0 && !CS.restsCodex(refused.s) && same(refused.got, [Z]), 'one that another window has is not taken; the next one is', refused.got);
  const unread = waits(CS, { held: null }); await unread.c.pass(HOUR); const closed = await atRest(); closed.act.clear(); await closed.event(`${Y}.lock`); const left = await atRest(); CS.leaveCodex(left.s); ok(!CS.restsCodex(unread.s) && unread.looks > 100 && [closed, left].every((x) => x.doors.length === 1 && x.doors[0].closed && CS.ringCodex(x.s) === null), 'processes that cannot be read: the clock goes on; a window that is closed lets the folder go, at its end or at the next event there', { looks: unread.looks, doors: [closed, left].map((x) => x.doors.map((d) => d.closed)) });
  const pick = (rows, t) => CS.pickStands(new Map([['P', {}], ['U', { backend: 'codex', mode: 'terminal', _codexWitness: 'waiting', _ownWrapper: W }]]), 'P', t, 0, async () => rows), stands = [await pick([row(X, 5000), row(Y, 9000)], X), await pick([row(X, 5000), row(Y, 9000)], id(7))]; ok(same(stands, [false, true]), 'a neighbour\'s road by folder and time is given none that this window\'s program has open, the ones behind the front neither', stands);
}

console.log('— ④ the hook\'s call and the terminal\'s own word');
const STATES = () => ['idle', 'blocked', 'working', 'done', 'error'];
{
  const SW = require('../src/server/window-standing.js'), quiet = { log() { }, warn() { }, error() { } }, engine = (mod = SW) => mod.create({ activeSessions: new Map(), buffersDir: TOP, ops: {}, patchMeta() { }, log: quiet }), call = { headers: {}, path: '/api/agent/prompt-context' };
  const asked = async (mod) => { const w = await atRest(); w.held = [row(X, 5000)]; let at = null; const req = { ...call }, E = engine(mod), took = E.heard(req, {}, () => { at = w.s.backendSessionId || 'no id'; }, w.s, 'w1'); for (let i = 0; i < 100 && took && !at; i++) await new Promise((r) => setTimeout(r, 5)); return [took, at, took && E.heard(req, {}, () => { }, w.s, 'w1'), E.answers(req, w.s)]; };
  const now = await asked(), red = await asked(MC.load('src/server/window-standing.js', anchored(read('src/server/window-standing.js'), 'if (!W.standsFor(s)) return heardFirst(req, res, route, s);', 'if (!W.standsFor(s)) return false;', 'nobody rings'), 'no-ring'));
  ok(same(now, [true, X, false, 'own']) && red[0] === false && red[1] === null, 'THE FIRST MESSAGE IS ANSWERED AS ITS CONVERSATION\'S: the call waits for one look, and the route finds the id (RED, nobody rings: answered as a window with none)', { now, red });
  const E = engine(), far = { backend: 'codex', mode: 'terminal', host: 'h1' }; CS.armCodexWitness({ id: 'w3', session: far, activeSessions: new Map([['w3', far]]), wrapperOf: () => null, ownAsync: async () => ({}), onAdopt: () => true, schedule: () => null, log() { } });
  const others = [{ backend: 'codex', mode: 'terminal', backendSessionId: X }, { backend: 'codex', mode: 'chat' }, far].map((s) => E.heard({ ...call }, {}, () => { }, s, 'w2')); ok(far._codexWitness === 'waiting' && same(others, [false, false, false]), 'a call of a window that has its id, of a chat, of a paired machine\'s terminal waits for nothing', others);
  const TS = require('../src/server/terminal-says.js'), WORD = (state) => `\x1b]7501;state=${state}:app=codex\x1b\\`, at = Date.now();
  const world = (told) => { const c = clock(), s = { backend: 'codex', mode: 'terminal', name: 'Harbour' }, w = { c, s, rung: 0 }; w.one = TS.create({ activeSessions: new Map([['w1', s]]), standing: () => ({ witnesses: () => [], programsSeen: async () => new Set() }), getUserTodos: () => null, sidecar: async () => ({ told }), rings: () => { w.rung++; }, now: c.now, later: c.schedule, drop() { }, log: quiet }); w.hear = w.one.ear('w1', s); return w; };
  const heard = STATES().map((state) => { const w = world([]), before = w.one.hasTold(w.s); w.hear(WORD(state)); const r = [w.rung > 0, before, w.one.hasTold(w.s)]; w.one.stop(); return r; }), kept = []; for (const state of STATES()) { const w = world([{ app: 'codex', id: '', state, kind: '', at }]); await w.c.pass(TS.HEARD_MS + 1); await w.one.settled(); kept.push([w.rung > 0, w.one.hasTold(w.s)]); w.one.stop(); }
  ok(same(heard, [[false, false, true], [false, false, true], [true, false, true], [true, false, true], [true, false, true]]) && same(kept.map((x) => x[0]), [false, false, true, true, true]) && kept[0][1] === true, 'the terminal says that it works, that a turn is over, or that its request was refused: somebody has spoken, and that rings, at once, and out of its record where nobody listened; that it rests, or asks something at its start, does not', { heard, kept });
}

console.log('— ⑤ a paired machine\'s answer');
{
  const birth = { pid: 100, start: 'l1000', boot: 'b' }, says5 = (rows) => { const v = DF.ownThreadAnswerOf(DF.ownCodexThread({ birth, procfs: true, listHolders: () => DF.holdersAnswerOf(JSON.parse(J(DF.holdersForJudge({ procfs: true, listHolders: () => rows })))).holders })); return [v.state, v.threadId || null]; };
  ok(same([says5([row(X, 5000), row(Y, 9000)]), says5([row(X, 5000), silent(Y, 9000)]), says5([silent(X, 5000, { young: true })]), says5([row(X, 0), row(Y, 0)])], [['own', Y], ['none', null], ['unread', null], ['ambiguous', null]]) && !/lockDir|\/h\/|\/s\//.test(J(DF.holdersForJudge({ procfs: true, listHolders: () => [row(X, 5000), silent(Y, 9000)] }))),
    'its agent judges by the same rule: the one in front, «none yet» where nobody has spoken, and no path leaves its walk');
}

console.log('— ⑥ a Restart of a terminal in which nobody has spoken');
{
  const P = require('../src/window-standing.js'), as = { permissionMode: 'default', model: 'm-1', accountId: 'cxs-1', taskId: 'T-1' }, base = { backend: 'codex', mode: 'terminal' }, of = (s) => P.startAsNow({ ...base, ...s });
  const noted = of({ _startAs: as }), older = of({ _pickedModel: 'm-2' }), none = [of({ mode: 'chat' }), of({ host: 'h1' }), of({ isTmuxView: true }), of({ backend: 'gemini' })], kept = P.standingBack(base, { startAs: as })._startAs;
  ok(noted && noted.permissionMode === 'default' && noted.accountId === 'cxs-1' && noted.taskId === 'T-1' && older && older.model === 'm-2' && same(none, [null, null, null, null]) && same(kept, as), 'how it was started is noted, and stands in its record over a start of the hub: the next one has its mode, its account and its Task Group; a chat, a paired machine\'s terminal and another program\'s have no such note', { noted, older, none, kept });
}
report();
