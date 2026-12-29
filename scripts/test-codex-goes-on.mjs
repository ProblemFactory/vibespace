#!/usr/bin/env node
// A CODEX TERMINAL THAT GOES ON WITH ANOTHER CONVERSATION (row B-9a0f, step two): the law of row B-0848 over what the locks of its own program say. The hub is the one of scripts/test-window-goes-on.mjs (scripts/lib/goes-on-world.mjs: the real Task Group store, ops and hook routes); what a Codex holds is made up
// here as rows of the walk (src/discovery-facts.js listOpenCodexRolloutHolders), and the real asker, its bells and the real rule stand over them (src/server/codex-here.js, frontAnswer). No program is started, no file of anybody is read, and the clock moves by hand:
//   ① the table: what is in front, and how it came there · ② a new one at the command, before anybody has spoken · ③ each bell alone · ④ a branch, an older one brought back, and the way home · ⑤ a helper, a program inside, a version without locks · ⑥ a start of the hub ·
//   ⑦ what a person left the one before out of · ⑧ a Restart of one nobody has spoken in · ⑨ who else asks: a start elsewhere, the readers of Claude's own record · ⑩ at rest nothing is asked
// The front itself, read of a real process, and the first conversation of a terminal: scripts/test-codex-front.mjs; the account pool's restart beside such a terminal: scripts/test-pool-restart-beside-a-fork.mjs ㉖. Beside a rule, a copy of the product without it, red for it.
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { quietly, idOf, told, hubAgain, worldsIn, NOT_CARRIED } from './lib/goes-on-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = scratch('codex-goes-on'), { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const W = require('../src/window-standing.js'), SW = require('../src/server/window-standing.js'), DF = require('../src/discovery-facts.js'), CH = require('../src/server/codex-here.js'), CS = require('../src/codex-session-store.js'), GS = require('../src/server/grants-store.js'), { capsOf } = require('../src/backend-caps.js');
const STAND = 'src/server/window-standing.js', RULE = 'src/window-standing.js', HERE = 'src/server/codex-here.js', FACTS = 'src/discovery-facts.js', MC = mutantCopies('codex-goes-on', REPO), cutOf = (f, a, b, tag) => MC.load(f, anchored(read(f), a, b, tag), tag);
const { world } = worldsIn(ROOT), MIN = 60000; let made = 0;
/** an id as Codex makes it: its first twelve digits are the moment it was made */
const v7 = (ms) => { const h = Math.round(ms).toString(16).padStart(12, '0'); return `${h.slice(0, 8)}-${h.slice(8)}-7000-8000-${String(++made).padStart(12, '0')}`; };

console.log('— ① THE TABLE');
{
  const T = 1_800_000_000_000, root = { pid: 100, start: 'l1000', boot: 'b' }, up = [{ pid: 100, start: 'l1000' }], row = (t, at, o = {}) => ({ threadId: t, pid: 200, start: 'l1100', boot: 'b', chain: up, kind: 'primary', path: `/s/${t}`, lockAt: at, lockDir: '/h/locks', ...o }), silent = { silent: true, path: null, kind: null };
  const [A, B, OLD] = [v7(T), v7(T + 60000), v7(T - 9e8)], say = (rows, by = DF) => { const a = by.frontAnswer(root, rows, { at: T + 99000 }); return a.state !== 'own' ? a.state : [a.cid === A ? 'A' : a.cid === B ? 'B' : 'old', a.made, a.answered ? 'spoken' : 'silent', a.parent ? 'branch' : '', a.spoke.length].join(' ').replace('  ', ' '); };
  const TABLE = [
    ['its first conversation', [row(A, T + 3)], 'A now spoken 1'],
    ['another begun, nobody has spoken there', [row(A, T + 3), row(B, T + 60002, silent)], 'B now silent 1'],
    ['…and somebody has', [row(A, T + 3), row(B, T + 60002)], 'B now spoken 2'],
    ['a branch of it: its own head says so', [row(A, T + 3), row(B, T + 60002, { from: A })], 'B now spoken branch 2'],
    ['an older one brought back', [row(A, T + 3), row(OLD, T + 60002)], 'old before spoken 2'],
    ['the first one brought back', [row(A, T + 90000), row(B, T + 60002)], 'A before spoken 2'],
    ['the two moments lie two seconds apart: begun there', [row(B, T + 62000)], 'B now spoken 1'], ['…and a little more: brought back', [row(B, T + 62001)], 'B before spoken 1'],
    ['a lock so young that it may be a helper\'s', [row(A, T + 3), row(B, T + 60002, { ...silent, young: true })], 'unread'],
    ['a helper\'s: never in front, nor among what the terminal has open', [row(A, T + 3), row(B, T + 60002, { kind: 'subagent' })], 'A now spoken 1'], ['a `codex exec` that the agent runs: it has its own', [row(A, T + 3), row(B, T + 60002, { pid: 300, start: 'l1300', chain: [{ pid: 200, start: 'l1100' }, ...up] })], 'A now spoken 1'],
    ['two taken in one moment: nothing says which, however often it is asked', [row(A, T + 60001), row(B, T + 60002)], 'no-front'],
    ['a version that keeps no locks, one conversation', [row(A, 0)], 'no-front'], ['…and two', [row(A, 0), row(B, 0)], 'no-front'],
    ['no program, or it holds nothing', [], 'none'], ['the walk was not read', null, 'unread'],
  ], got = TABLE.map(([, rows]) => say(rows)), bad = TABLE.filter(([, , want], i) => got[i] !== want).map(([what, , want], i) => ({ what, want }));
  const other = DF.frontAnswer(root, [row('aaaaaaaa-0000-4000-8000-000000000001', T)], { at: T });
  ok(!bad.length && other.made === null && other.bornAt === null, `${TABLE.length} cases: which conversation is in front, whether it was begun there at that moment or brought back, whether somebody has spoken in it, and what nobody can tell; an id that carries no time tells no beginning`, { bad, got, other });
  const h = (o) => W.beganHere({ held: false, head: { parent: null, at: T, answered: true }, moment: T + 30000, was: A, born: T, heardAt: T - 5, ...o }), loose = cutOf(RULE, "return made !== 'before' && moment > 0", 'return moment > 0', 'loose-minute');
  ok(same([h({ made: 'now' }), h({ made: 'before' }), h({}), h({ made: 'before', head: { parent: A, at: T, answered: true } }), h({ made: 'now', head: { parent: A, at: T, answered: true } }), h({ held: true, made: 'now' })], [{ own: 'clear' }, { not: 'older' }, { own: 'clear' }, { not: 'branch' }, { own: 'branch' }, { not: 'held' }])
    && same(loose.beganHere({ held: false, head: { parent: null, at: T, answered: true }, moment: T + 30000, was: A, made: 'before' }), { own: 'clear' }), 'one that was made elsewhere half a minute ago and brought back here is no conversation of this window (RED, by the law\'s own minute alone: it is taken as one)', [h({ made: 'before' })]);
}

/** A CODEX IN THE WINDOW `s` OF `w`: the rows of what it holds, and the folder of its locks */
function codexOf(w, s, A) {
  const at = () => w.clk.now(), rows = [], c = { rows, bell: true };
  const row = (t, o = {}) => ({ threadId: t, pid: s.program, start: `l${s.program}00`, boot: 'b', chain: [{ pid: s.wrapper, start: `l${s.wrapper}00` }], kind: 'primary', path: `/s/${t}`, lockAt: at(), lockDir: w.dir, made: at(), ...o }), silent = { silent: true, path: null, kind: null };
  const rang = (t) => { if (c.bell) for (const door of w.doors) door('change', `${t}.lock`); };
  const takes = (t, o) => { const i = rows.findIndex((r) => r.threadId === t); if (i >= 0) rows.splice(i, 1); rows.push(row(t, o)); rang(t); return t; };
  /** a new one by its command; nobody has spoken there */ c.begins = () => takes(v7(at() - 2), silent);
  /** somebody speaks: the file is there */ c.speaks = (t) => { Object.assign(rows.find((r) => r.threadId === t), { silent: undefined, path: `/s/${t}`, kind: 'primary' }); return t; };
  /** an older one, or one it holds, is brought back */ c.back = (t) => takes(t);
  c.branch = (from) => takes(v7(at() - 2), { from }); c.helper = () => { const t = v7(at() - 2); takes(t, silent); w.clk.later(() => Object.assign(rows.find((r) => r.threadId === t), { silent: undefined, path: `/s/${t}`, kind: 'subagent' }), 60); return t; };
  takes(A, { lockAt: s.createdAt + 3 }); return c;
}
/** the asker of a world: the real one, over the rows of every Codex in it */
const asker = (w, { by = CH, watch = true, waits = (s) => s._nextWaits === true, readable = () => true, birth = true, tells = () => true } = {}) => (clk) => by.create({ tells, sidecar: async (id) => { const s = w.active.get(id); return s ? { pid: s.wrapper, ...(birth ? { pidStart: `l${s.wrapper}00`, pidBoot: 'b' } : {}) } : null; }, readable, waitsWord: waits, now: clk.now, steady: clk.now, later: clk.later, drop: clk.drop, log: { warn() { } },
  holdersSince: async () => { w.looks.push(clk.now()); return w.lockless ? w.codex.flatMap((c) => c.rows).filter((r) => r.path).map((r) => ({ ...r, lockAt: 0, lockDir: undefined })) : w.codex.flatMap((c) => c.rows).map((r) => ({ ...r, ...(r.silent && clk.now() - r.lockAt < 250 ? { young: true } : {}) })); },
  watch: (dir, _o, cb) => { if (!watch) return { close() { } }; const f = (ev, name) => cb(ev, name); w.doors.add(f); return { close() { w.doors.delete(f); } }; } });
/** a Codex terminal started into two groups; its first conversation known, heard, spoken to a minute ago */
async function terminal(tag, { on = {}, HUBS = SW, outs = {}, follow = true, win = {}, calls = true, up = true } = {}) {
  const parts = { doors: new Set(), looks: [], codex: [], told: 0, dir: `/${tag}/locks`, active: null }; let w = null, s = null;
  const list = () => { parts.told++; if (w) { w.ops.settleBirthGroups(); w.ops.settlePicks(); } }, notes = [];
  w = Object.assign(world(tag, { HUBS, locks: (clk) => { const lazy = { doors: parts.doors, looks: parts.looks, codex: parts.codex, dir: parts.dir, get active() { return w ? w.active : new Map(); }, get lockless() { return parts.lockless; } }; return asker(lazy, on)(clk); }, outs: { broadcast: list, notice: (key) => { notes.push(key); return 1; }, ...outs } }), { doors: parts.doors, looks: parts.looks, codex: parts.codex, dir: parts.dir });
  const A = v7(w.clk.now() - 60000); s = w.open('sess-1', { backend: 'codex', runs: A, gave: { name: 'The pier' }, ...win }); const c = codexOf(w, s, A); if (up) parts.codex.push(c); await quietly(async () => { if (follow) { SW.current().follows('sess-1', s); await w.clk.pass(1500); } if (calls) { await w.prompt('sess-1', A); await w.clk.pass(MIN); await w.prompt('sess-1', A); } });
  const t = { w, s, A, c, notes, parts, up: () => { parts.codex.push(c); }, pass: (ms) => quietly(() => w.clk.pass(ms)), prompt: (x, o) => quietly(async () => { const p = w.prompt('sess-1', x, o); await w.clk.pass(5); return told(await p); }), stands: () => [idOf(s) === A ? 'A' : idOf(s) ? 'own' : 'nobody', W.standsAt(s) || (s._nextWaits ? 'waits' : null)], word: () => CS.ringCodex(s) }; return t;
}

console.log('— ② A NEW ONE, AT THE COMMAND');
{
  const run = async (tag, o) => { const t = await terminal(tag, o), first = t.w.listed(t.A), Y = t.c.begins(); await t.pass(2000); const at = [...t.stands(), t.s.claudeSessionId, idOf(t.s) === Y, CS.restsCodex(t.s), (t.s._letGoThreads || []).includes(t.A), t.w.listed(Y).length], rec = t.w.records.get(t.s.sockName); t.c.speaks(Y); const p = await t.prompt(Y); return { t, Y, first, at, kept: [rec.claudeSessionId, rec.backendSessionId === Y, rec.nextWaits], heard: p, has: t.w.listed(Y), left: t.w.listed(t.A), rests: CS.restsCodex(t.s), named: t.w.saved(Y)[1] }; };
  const r = await run('new'); ok(same(r.at, ['own', 'waits', null, true, true, true, 0]) && same(r.kept, [null, true, true]), 'a new conversation begun in it is the window\'s at the command, before anybody has spoken: the one before is let go, the id stands in Codex\'s own field alone, it is in no Task Group yet, and it is known that there is nothing to bring back', { at: r.at, kept: r.kept });
  ok(same(r.first, ['Harbour', 'Lighthouse']) && same(r.heard, ['Harbour', 'Lighthouse']) && same(r.has, ['Harbour', 'Lighthouse']) && same(r.left, ['Harbour', 'Lighthouse']) && r.rests === false && r.named === 'The pier', 'at its first message it has the groups its window was started in, is told of them anew, and has the name its start gave; the one before keeps its own', { heard: r.heard, has: r.has, left: r.left, named: r.named });
  const h = await terminal('by-hand'); h.w.tg.bind(h.w.gid.Quay, `codex:${h.A}`); const Y3 = h.c.begins(); await h.pass(2000); h.c.speaks(Y3); const words = await quietly(async () => { const p = h.w.prompt('sess-1', Y3); await h.w.clk.pass(5); return p; }), listing = (k) => h.w.tg.listing(k);
  ok(words.includes(NOT_CARRIED) && same(W.wentOn(h.s, listing), { was: h.A, hand: ['Quay'] }), 'a group that the one before was put in by hand is not the next one\'s: its agent is told so at its first message, and the window says it', { told: words.includes(NOT_CARRIED), hand: W.wentOn(h.s, listing) });
  const old = await run('new-red', { HUBS: cutOf(STAND, "const W = require('../window-standing.js');", "const W = { ...require('../window-standing.js'), byLocks: () => false, standsFor: require('../window-standing.js').byRecord };", 'not-followed') });
  ok(same(old.at.slice(0, 2), ['A', null]) && !old.has.length && !old.heard.length, 'RED, as before this step: the window goes on as the conversation before, and the next one is in no group and hears of none', { at: old.at, has: old.has, heard: old.heard });
}

console.log('— ③ EACH BELL ALONE');
{
  const folder = async (tag, o) => { const t = await terminal(tag, { calls: false, ...o }), Y = t.c.begins(); await t.pass(2000); return [t.stands(), idOf(t.s) === Y]; }, OWN = [['own', 'waits'], true];
  const a = await folder('by-folder'), deaf = await folder('by-folder-red', { on: { watch: false } }); ok(same(a, OWN) && same(deaf[0], ['A', null]), 'the folder of the locks alone tells of it, with no hook and no word of the terminal (RED: not watched, nothing is heard of it)', { a, deaf });
  const hook = async (tag, o) => { const t = await terminal(tag, { on: { watch: false }, ...o }), Y = t.c.begins(); t.c.speaks(Y); await t.pass(1000); const before = t.stands()[0], heard = await t.prompt(Y); return [before, t.stands(), heard, t.w.listed(Y)]; };
  const b = await hook('by-hook'); ok(same(b, ['A', ['own', null], ['Harbour', 'Lighthouse'], ['Harbour', 'Lighthouse']]), 'the hook\'s call alone, at the first message: the locks are looked at inside that call, and it is answered as the next conversation\'s own', b);
  const word = async (tag, o) => { const t = await terminal(tag, { calls: false, ...o }), Y = t.c.begins(); await t.pass(2000); const before = t.stands(); t.word(); await t.pass(300); t.c.speaks(Y); await t.pass(3000); return [t.stands(), idOf(t.s) === Y && same(before, ['own', 'waits']), t.w.listed(Y)]; };
  const d = await word('by-word'), once = await word('by-word-red', { on: { by: cutOf(HERE, 'if (told && word && !a.cannot && a.answered !== true) told = false;', '', 'word-once') } }); ok(same(d, [['own', null], true, ['Harbour', 'Lighthouse']]) && same(once[2], []), 'the first message of the next one, with no hook: the terminal\'s own word that it works is the bell, and its file, which comes behind that word, says that somebody has spoken, so its groups are paid (RED: looked at once, it waits for a first word for good)', { d, once });
  const late = async (tag) => { const t = await terminal(tag, { calls: false, up: false }); await t.pass(3 * MIN); const n = t.w.looks.length; await t.pass(10 * MIN); const quiet = t.w.looks.length === n; t.up(); const Y = t.c.begins(); await t.pass(2000); const deaf = t.stands()[0]; t.word(); await t.pass(300); t.c.speaks(Y); await t.pass(3000); return [quiet, deaf, idOf(t.s) === Y, t.w.doors.size]; };
  const l = await late('late'); ok(same(l, [true, 'A', true, 1]), 'a program that is up only minutes after its terminal: the looks end, nothing is asked meanwhile, and its first word brings the look that finds the folder of its locks', l);
}

{
  // nothing rings at the first message: no hook, and a program that has told its terminal no word; the file is written, and the folder of the locks is as it was
  const mute = async (tag, by = CH) => { const t = await terminal(tag, { calls: false, on: { tells: () => false, by } }), Y = t.c.begins(); await t.pass(3 * MIN); const waits = [CS.restsCodex(t.s), t.w.listed(Y).length]; t.c.speaks(Y); await t.pass(40000); return [waits, CS.restsCodex(t.s), t.w.listed(Y)]; };
  const m = await mute('mute'), red = await mute('mute-red', cutOf(HERE, '&& waitsWord(s) && !tells(s)) after(SLOW_MS);', '&& false) after(SLOW_MS);', 'no-slow-look')), late = await mute('mute-late', cutOf(HERE, 'if (f) f.rests(); };', '};', 'asked-too-early')); ok(same(m, [[true, 0], false, ['Harbour', 'Lighthouse']]) && [red, late].every((x) => x[1] === true && !x[2].length), 'a first message that rings nothing at all: its file is looked for every half a minute, so what was written there is known, has its groups, and a Restart brings it back (RED twice, no such look, and one that is asked for only as the look that heard of it ends, before the window is that one\'s: for hours of work it counts as a conversation nobody has spoken in)', { m, red, late });
}

console.log('— ④ A BRANCH, AN OLDER ONE, AND THE WAY HOME');
{
  const t = await terminal('branch'); await t.pass(1000); const B = t.c.branch(t.A); await t.pass(2000); ok(t.stands()[0] === 'own' && idOf(t.s) === B && t.s._forkSourceId === t.A, 'a branch of the one before is the window\'s own, with its source', [t.stands(), t.s._forkSourceId === t.A]);
  const o = await terminal('older'), OLD = v7(o.w.clk.now() - 9e8); o.c.back(OLD); await o.pass(2000); const at = [...o.stands(), W.nobodyOf(o.s)?.why, W.nobodyOf(o.s)?.named === OLD], heard = await o.prompt(OLD); o.c.back(o.A); await o.pass(2000); const home = o.stands();
  ok(same(at, ['nobody', 'went-on', 'older', true]) && !heard.length && same(home, ['A', null]) && same(o.w.listed(OLD), []), 'an older one brought back is not the window\'s: it is nobody, its calls hear nothing of the window\'s and it is put in no group; with the first one brought back it is that one\'s again', { at, heard, home });
  const calm = async (tag, HUBS) => { const z = await terminal(tag, HUBS ? { HUBS } : {}); z.c.back(v7(z.w.clk.now() - 9e8)); await z.pass(70000); const n = z.parts.told; for (let i = 0; i < 10; i++) { z.c.helper(); await z.pass(3000); } return [W.nobodyOf(z.s).why, z.parts.told - n]; }, once = await calm('calm'), often = await calm('calm-red', cutOf(STAND, "(a.state === 'own' && forGood(s, a.cid)) || ", '', 'judged-again'));
  ok(same(once, ['older', 0]) && often[1] >= 10, 'judged once: ten more locks in that folder, by its helpers or by another terminal, and nothing is written, said or told again (RED: at each of them)', { once, often });
  const young = async (tag, HUBS) => { const y = await terminal(tag, HUBS ? { HUBS } : {}), Z = v7(y.w.clk.now() - 30000); y.c.back(Z); await y.pass(2000); return y.stands()[0]; };
  const n = await young('young'), red = await young('young-red', cutOf(STAND, 'heardAt: k.heardAt, made: f.made });', 'heardAt: k.heardAt });', 'made-unsaid')); ok(n === 'nobody' && red === 'own', 'one that was made elsewhere half a minute ago is as old as any (RED: its making not handed on, it is taken for one begun here)', { n, red });
  const other = await terminal('branch-other'), X = v7(other.w.clk.now() - 9e8); other.c.branch(X); await other.pass(2000); ok(same([other.stands()[0], W.nobodyOf(other.s)?.why], ['nobody', 'older']), 'a branch of a conversation this window never held is not its own', other.stands());
  const q = await terminal('twice'), Y1 = q.c.begins(); await q.pass(1500); const Y2 = q.c.begins(); await q.pass(1500); q.c.speaks(Y2); const p = await q.prompt(Y2); ok(idOf(q.s) === Y2 && same(p, ['Harbour', 'Lighthouse']) && !q.w.listed(Y1).length && q.w.saved(Y1).every((v) => v === null), 'two begun one after the other: the one nobody spoke in is left empty, in no group and under no name, and the second has all that the window gives', { heard: p, one: q.w.saved(Y1) });
  q.c.back(Y1); q.c.speaks(Y1); await q.pass(1500); ok(q.stands()[0] === 'nobody' && W.nobodyOf(q.s).why === 'held', '…and that one brought back later is one the window has let go: nobody\'s', [q.stands(), W.nobodyOf(q.s)]);
}

console.log('— ⑤ A HELPER, A PROGRAM INSIDE, A VERSION WITHOUT LOCKS');
{
  const t = await terminal('helper'); for (let i = 0; i < 12; i++) { t.c.helper(); await t.pass(400); } await t.pass(2000); const n = t.w.looks.length; ok(same(t.stands(), ['A', null]), 'twelve helpers, each with a lock of its own that has no file in its first moments: the window stays as it is', t.stands());
  const eager = await terminal('helper-looks'), from = eager.w.looks.length; for (let i = 0; i < 40; i++) { eager.c.helper(); await eager.pass(100); } await eager.pass(3000); const looks = eager.w.looks.length - from; ok(looks >= 3 && looks <= 14, `forty helpers in four seconds are ${looks} looks, not forty`, { looks, n });
  const inside = await terminal('inside'), C = v7(inside.w.clk.now()), chain = [{ pid: 90001, start: '9000100', file: 'c1' }, ...inside.s.chain]; inside.s._groupSeenAt = null; inside.s._groupSnap = null; const got = await inside.prompt(C, { chain }), at = [inside.stands(), SW.current().inDoubt(inside.s)]; await inside.pass(2000);
  ok(!got.length && same(at[0], ['A', null]) && same([inside.stands(), SW.current().inDoubt(inside.s)], [['A', null], false]) && same(await inside.prompt(inside.A), ['Harbour', 'Lighthouse']), 'a `codex exec` that the agent runs calls with the window\'s token and names its own conversation: it is told nothing of the window\'s, and what waits is still there for the window\'s own next call', { got, at });
  const old = await terminal('lockless', { on: {}, follow: false }); old.parts.lockless = true; SW.current().follows('sess-1', old.s); const Y = old.c.begins(); old.c.speaks(Y); await old.pass(5000); const names = await old.prompt(Y), is = await quietly(async () => { const p = SW.current().askNow('sess-1', old.s, { patient: true }); await old.w.clk.pass(50); return p; });
  ok(same(old.stands(), ['A', null]) && is === 'own' && !SW.current().inDoubt(old.s), 'a version that keeps no locks: nobody can tell, the window keeps the conversation it shows as before, and whoever asks before a restart is not held up by it', { stands: old.stands(), is, names });
  const mute = await terminal('no-birth', { on: { birth: false } }); mute.c.begins(); await mute.pass(3000); ok(same(mute.stands(), ['A', null]), 'nor of a terminal whose wrapper noted no birth', mute.stands());
}

console.log('— ⑥ A START OF THE HUB');
{
  const run = async (tag, HUBS) => { const t = await terminal(tag, HUBS ? { HUBS } : {}); t.c.bell = false; const Y = t.c.begins(); t.c.speaks(Y); await t.pass(3000); const s = hubAgain(t.w, 'sess-1'); t.c.bell = true; const p = quietly(async () => { const r = SW.current().askAll(); await t.w.clk.pass(3000); return r; }); const sum = await p; return { s, Y, t, sum, is: [idOf(s) === Y, W.standsAt(s) || null], has: t.w.listed(Y), saysNo: t.notes }; };
  const r = await run('hub'), red = await run('hub-red', cutOf(STAND, '(isHere(s) || W.byLocks(s)) && stands(id, s)', 'isHere(s) && stands(id, s)', 'hub-codex-unasked'));
  ok(same(r.is, [true, null]) && same(r.has, ['Harbour', 'Lighthouse']) && r.sum.went === 1 && !r.saysNo.length && red.is[0] === false, 'a conversation begun and spoken in while no hub listened is the window\'s at the next start, with its groups (RED, not asked: it goes on as the one before)', { is: r.is, has: r.has, sum: r.sum, red: red.is });
  const s = r.s; const Y2 = r.t.c.begins(); await r.t.pass(2000); ok(idOf(s) === Y2, '…and its bells stand from that start on', idOf(s) === Y2);
  const o = await terminal('hub-older'); o.c.bell = false; const OLD = v7(o.w.clk.now() - 9e8); o.c.back(OLD); const s2 = hubAgain(o.w, 'sess-1'); await quietly(async () => { const p = SW.current().askAll(); await o.w.clk.pass(3000); await p; }); ok(idOf(s2) === null && W.nobodyOf(s2).why === 'older' && o.notes.includes('windows-went-on'), 'an older one brought back meanwhile: the window is nobody, and its person is told', [W.nobodyOf(s2), o.notes]);
}

console.log('— ⑦ WHAT A PERSON LEFT THE ONE BEFORE OUT OF');
{
  const asked = [], run = async (tag, answer) => { asked.length = 0; const along = Object.assign((id, left, x, here, on) => { asked.push([left, x, here, on]); return answer; }, {}), t = await terminal(tag, { outs: { along, leaves: () => true } }), Y = t.c.begins(); await t.pass(3000); return { t, Y, asked: asked.filter(([, x]) => x === Y).slice(0, 1).map(([left, , here, on]) => [left.includes(t.A), here, on]), stands: t.stands(), why: (t.s._outOwed || []).map((o) => [o.id === Y, o.why]) }; };
  const yes = await run('out', true), no = await run('out-locked', 'vault_locked'); ok(same(yes.asked, [[true, 'codex', '']]) && yes.stands[0] === 'own' && no.stands[0] === 'nobody' && same(no.why, [[true, 'locked']]) && !yes.why.length, 'it is written for the next one before that answers anywhere, under the name of its own program; where it cannot be written the window is nobody until it is', { yes: yes.asked, stands: [yes.stands, no.stands], why: no.why });
}

console.log('— ⑧ A RESTART OF ONE NOBODY HAS SPOKEN IN');
{
  const t = await terminal('restart'), Y = t.c.begins(); await t.pass(2000); const as = W.startAsNow({ ...t.s, _startAs: { model: 'm' } }), red = cutOf(RULE, 'const own = n || s._nextWaits === true ? null : heldIdOf(s)', 'const own = n ? null : heldIdOf(s)', 'after-the-empty-one').startAsNow({ ...t.s, _birthBind: null, _startAs: { model: 'm' } });
  ok(CS.restsCodex(t.s) && as.after === `codex:${t.A}` && same(as.ran, [Y]) && W.startAsNow({ ...t.s, _birthBind: null, _startAs: { model: 'm' } }).after === `codex:${t.A}` && red.after === `codex:${Y}`, 'the new one comes after the last conversation that somebody spoke in, whose Task Groups it follows, and is left out with the empty one (RED: after the empty one, which was in no group)', { as, red });
  // ASKED BEFORE ANYTHING ENDS: a Restart ends the program first, and a Codex terminal is not begun where what the one before was left out of cannot be saved
  const asks = async (tag, could, o = {}) => { const z = await terminal(tag, { outs: { leaves: () => true, could, ...o } }); z.c.back(v7(z.w.clk.now() - 9e8)); await z.pass(2000); return SW.current().anewHeld('sess-1', z.s); }, seen = [];
  const shut = await asks('held-locked', (ran, instead) => { seen.push([ran.length, instead]); return 'vault_locked'; }), free = await asks('held-free', () => true), none = await asks('held-none', () => 'vault_locked', { leaves: () => false }), full = await asks('held-full', () => 'too_many'), blind = await asks('held-unread', () => 'store_owed');
  ok(/Unlock the vault/.test(shut.key) && /nothing was ended/.test(shut.key) && same(seen, [[3, 'webui:sess-1']]) && free === null && none === null && /list of who is left out there is full/.test(full.key) && /cannot read right now/.test(blind.key), 'a Restart that would be refused behind the end of its program is known before: why is said, and nothing ends; one that is left out of nothing is asked for nothing', { shut, seen, free, none, full, blind });
  const conv = (key) => ({ kind: 'conversation', key }), store = (fill, shutBy = null) => { const g = GS.create({ memory: true }); g.markedBy('vault-use', () => ({ ok: false, code: shutBy || 'x' }), () => shutBy); fill(g); return g; }, PROFILE = ['browser-profile', 'bp-00000001'], VAULT = { door: 'vault-use', resource: 'secrets:secret:made-up#secret', to: [{ kind: 'conversation', key: 'conv-9', mac: 'b'.repeat(64) }], except: [conv('conv-a')] };
  const open = store((g) => g.set(...PROFILE, { to: [{ kind: 'everyone' }], except: [conv('conv-a')] })), waits = store((g) => { g.set(...PROFILE, { to: [{ kind: 'everyone' }], except: [conv('conv-a')] }); g.owe('its boot step'); }), locked = store((g) => g.setMany([VAULT]), 'vault_locked'), unlocked = store((g) => g.setMany([VAULT])), before = J(open.rowsFor(...PROFILE)), could = [open, waits, locked, unlocked].map((g) => g.leftOutCould(['conv-a'])), told0 = [locked.leaveOutAlong(['conv-a'], 'webui:n', 'x', { window: true, whole: true }).code, open.leftOutCould(['conv-b'])];
  ok(same(could, [true, 'store_owed', 'vault_locked', true]) && same(told0, ['vault_locked', true]) && J(open.rowsFor(...PROFILE)) === before, 'the store of the permissions says beforehand what its write would say, a locked vault, a store that is not read yet, and writes nothing for it', { could, told0 });
  ok(!CS.restsCodex({ backend: 'claude', mode: 'terminal', _nextWaits: true }) && !CS.restsCodex({ backend: 'codex', mode: 'terminal', host: 'm1', _nextWaits: true }) && !CS.restsCodex({ ...t.s, _nextWaits: false }), 'that is said of a Codex terminal of this computer alone, and only till somebody has spoken');
}

console.log('— ⑨ WHO ELSE ASKS');
{
  const t = await terminal('elsewhere'), Y = t.c.begins(); await t.pass(2000); const all = t.w.active, may = W.windowMayRun(all, t.A), said = may && W.refusedBy(may, t.A, 'Ash'), old = cutOf(RULE, ' || by((s) => holdsOpen(s, id)) : null;', ' : null;', 'let-go-is-gone').windowMayRun(all, t.A);
  ok(may && may[0] === 'sess-1' && said.code === 'resume-in-terminal' && said.message.includes('is open in the terminal') && old === null && W.windowMayRun(all, Y) === null && W.windowMayRun(all, t.A, { but: 'sess-1' }) === null, 'the one before stays open in that program till it ends, so a start of it elsewhere, and a pool that would end another run of it, meet this terminal first (RED: it counts as gone)', { said: said && said.message, old });
  const o = await terminal('elsewhere-nobody'), OLD = v7(o.w.clk.now() - 9e8); o.c.back(OLD); await o.pass(2000); const m = W.refusedBy(W.windowMayRun(o.w.active, OLD), OLD, 'Birch'); ok(m.message.includes('runs in the terminal') && W.refusedBy(W.windowMayRun(o.w.active, o.A), o.A, 'Ash').message.includes('is open in the terminal'), 'one that it has in front runs there, one that it only holds is open there: each in its own words', m.message);
  const h = await terminal('elsewhere-home'), OLD2 = v7(h.w.clk.now() - 9e8); h.c.back(OLD2); await h.pass(2000); h.c.back(h.A); await h.pass(2000); const holds = W.windowMayRun(h.w.active, OLD2), unknown = cutOf('src/window-reach.js', ', ...(s._codexOpen || [])', '', 'only-what-it-let-go').holdsOpen(h.s, OLD2);
  ok(h.stands()[0] === 'A' && holds && holds[0] === 'sess-1' && W.refusedBy(holds, OLD2, 'Birch').message.includes('is open in the terminal') && unknown === false && !W.holdsOpen(h.s, h.A), 'an older one brought back in it and left again is open there as well, though the window never went by it (RED, by what it has let go alone: a start of it, or an end of another run of it, meets nobody)', { holds: holds && holds[0], unknown });
  const claude = { backend: 'claude', mode: 'terminal', claudeSessionId: Y, _letGoThreads: [t.A] }; ok(W.windowMayRun(new Map([['w', claude]]), t.A) === null, 'a Claude lets go of the one before: nothing of that holds there');
  ok(W.byLocks(t.s) && !W.byRecord(t.s) && !W.standsFor({ ...t.s, host: 'm1', _agentdSession: true }) && !W.standsFor({ ...t.s, mode: 'chat' }) && capsOf('codex').terminalRecord === undefined && capsOf('claude').terminalRecord === true, 'followed is a Codex terminal of this computer, not a paired machine\'s and no chat; what reads Claude\'s own record is not asked of it');
  const by = { 'src/spawn/local.js': 'capsOf(backend).terminalRecord', 'src/server/terminal-cards.js': 'capsOf(s.backend).terminalRecord === true', 'src/lib/terminal-cards.js': 'capsOf(backend).terminalRecord !== true', 'src/server/terminal-says.js': 'const here = (s) => W.byRecord(s) && !s.host', 'src/ws-create.js': 'WINDOWS.byRecord(session) && !session._begunNot' }, off = Object.entries(by).filter(([f, x]) => !read(f).includes(x)).map(([f]) => f);
  ok(!off.length, 'the sweep before a start, the Cards of a terminal, what its record says and the first id after a Restart go by that record, and not by whether a window is followed', off);
  ok(W.listsBack('codex', ['-c', 'a=b', 'resume', '--last']) && !W.listsBack('codex', ['--', 'resume']) && !W.listsBack('claude', ['resume']) && W.madeByCodex(Y) && !W.madeByCodex('aaaaaaaa-0000-4000-8000-000000000001'), 'a start line that lets Codex pick from its own list is known as one');
}

{
  // THE LIST: what an open terminal here has open beside the one it shows runs in VibeSpace, and stands in the list with its own row
  const meta = (threadId) => ({ threadId, cwd: '/w', updatedAt: 1, name: threadId.slice(-3) }), rowsOf = (t, ids, by = CS) => { const holders = t.c.rows.filter((r) => r.path).map((r) => ({ ...r })); for (const s of t.w.active.values()) s._ownWrapper = { pid: s.wrapper, start: `l${s.wrapper}00`, boot: 'b' };
    return by.assembleCodexThreads({ metas: ids.map(meta), mergedThreadIds: [] }, { activeSessions: t.w.active, openThreadIds: new Set([...holders.map((h) => h.threadId), 'elsewhere']), owned: by.ownedThreads(t.w.active, holders) }).map((r) => [r.sessionId === t.A ? 'A' : r.sessionId === 'elsewhere' ? 'x' : 'O', r.status]).sort(); };
  const t = await terminal('list'), O = v7(t.w.clk.now() - 9e8); t.c.back(O); await t.pass(3000); const WAS = 'src/codex-session-store.js', got = rowsOf(t, [t.A, O, 'elsewhere']), hidden = rowsOf(t, [t.A, O, 'elsewhere'], cutOf(WAS, '|| (s._nobody && !nobodys)', '', 'its-row-gone')), outside = rowsOf(t, [t.A, O, 'elsewhere'], cutOf(WAS, ' && !inTerminals.has(meta.threadId)', '', 'runs-outside'));
  ok(same(got, [['A', 'stopped'], ['O', 'stopped'], ['x', 'external']]) && !hidden.some(([w]) => w === 'O') && same(outside, [['A', 'external'], ['O', 'external'], ['x', 'external']]), 'an older one brought back, and the one the terminal went on from: each has its row, and none counts as run outside VibeSpace, as one of another program does (RED twice: the older one is found nowhere, for it passes for the first one of a terminal that waits; and both are said to run elsewhere)', { got, hidden, outside });
  const n = await terminal('list-new'), Y = n.c.begins(); await n.pass(2000); n.c.speaks(Y); await n.prompt(Y); ok(same(rowsOf(n, [n.A, Y]), [['A', 'stopped'], ['O', 'live']]), '…and after a new one: the window\'s own is live, the one before is not external', rowsOf(n, [n.A, Y]));
}

console.log('— ⑩ AT REST NOTHING IS ASKED');
{
  const t = await terminal('rest'); const n = t.w.looks.length; for (let i = 0; i < 20; i++) { await t.pass(MIN); await t.prompt(t.A); } t.word(); await t.pass(MIN); ok(t.w.looks.length === n, 'twenty minutes with a message in each: no look at all, for each call names the conversation the window holds, and the folder is watched', { looks: t.w.looks.length - n });
  const Y = t.c.begins(); await t.pass(2000); const m = t.w.looks.length; await t.pass(30 * MIN); ok(idOf(t.s) === Y && t.w.looks.length === m && t.w.doors.size === 1, 'nor for half an hour in a conversation nobody has spoken in; one watch stands', { looks: t.w.looks.length - m, doors: t.w.doors.size });
  await quietly(async () => { SW.current().ended('sess-1', t.s); t.w.active.delete('sess-1'); }); ok(t.w.doors.size === 0 && CS.ringCodex(t.s) === null, 'with its window closed the watch and the bell are gone', t.w.doors.size);
}
report();
