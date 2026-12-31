#!/usr/bin/env node
// A CODEX TERMINAL ON A PAIRED MACHINE THAT GOES ON WITH ANOTHER CONVERSATION (row B-9a0f, step three): the law of row B-0848 over what that machine's own agent answers of the locks its program holds.
// The hub is the one of scripts/test-window-goes-on.mjs (scripts/lib/goes-on-world.mjs: the real Task Group store, ops and hook routes) with the real asker (src/server/codex-here.js) and the real road to a paired machine (src/server/claude-there.js `once`). The machine has a clock of its own; its agent
// judges as the real one does (src/discovery-facts.js holdersForJudge, the one walk, codexAnswerFor), only its child process and its link are made up. What a Codex holds is rows of the walk. No program is started, no file of anybody is read, and the clocks move by hand:
//   ① a new one at the command · ② each bell alone, and what a look costs · ③ the two clocks · ④ an older one, a branch, and the way home · ⑤ a link that drops in the middle, and the way back to a program the machine held · ⑥ a start of the hub ·
//   ⑦ an agent that is older, and its update; a window from before the machine held its programs · ⑧ a helper, a program inside · ⑨ who else asks: a start elsewhere, a Restart, the lists
// The same terminal on this computer: scripts/test-codex-goes-on.mjs. The agent's own half: scripts/test-codex-front.mjs ⑤b, scripts/test-agentd-watch-guard.mjs §4b; the real agent: scripts/test-sysinfo-op.mjs, scripts/test-agentd-session.mjs. Beside a rule, a copy of the product without it, red for it.
// Run: node scripts/test-codex-goes-on-there.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { quietly, idOf, told, hubAgain, worldsIn } from './lib/goes-on-world.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = scratch('codex-goes-on-there'), { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const W = require('../src/window-standing.js'), WR = require('../src/window-reach.js'), SW = require('../src/server/window-standing.js'), DF = require('../src/discovery-facts.js'), CH = require('../src/server/codex-here.js'), CS = require('../src/codex-session-store.js');
const STAND = 'src/server/window-standing.js', HERE = 'src/server/codex-here.js', FACTS = 'src/discovery-facts.js', REACH = 'src/window-reach.js', STORE = 'src/codex-session-store.js', MC = mutantCopies('codex-goes-on-there', REPO), cutOf = (f, a, b, tag) => MC.load(f, anchored(read(f), a, b, tag), tag);
const { world } = worldsIn(ROOT), MIN = 60000, BOTH = ['Harbour', 'Lighthouse']; let made = 0;
/** an id as Codex makes it: its first twelve digits are the moment it was made, by the clock of the machine it runs on */
const v7 = (ms) => { const h = Math.round(ms).toString(16).padStart(12, '0'); return `${h.slice(0, 8)}-${h.slice(8)}-7000-8000-${String(++made).padStart(12, '0')}`; };

/** THE AGENT OF THAT MACHINE, and the Codex programs there. `skew`: how far its clock is ahead · `old`: it does not know the word · `by`: a changed copy of its rule · `deaf`: no watch can be had there */
function agent({ skew = 0, old = false, by = DF, deaf = false, walkMs = 20 } = {}) {
  const a = { w: null, linked: true, old, hello: null, asked: [], walks: 0, recs: new Map(), held: new Map(), out: new Set(), doors: new Map(), rings: 0, codex: [], silent: false }, now = () => a.w.clk.now() + skew, lost = () => Object.assign(new Error('device link lost'), { code: 'link_lost' });
  /** its link dies: what was asked and not answered ends with it, and so do its records of its terminals and its watches */
  a.cut = () => { a.linked = false; for (const [id, r] of a.recs) a.held.set(id, r); a.recs.clear(); a.doors.clear(); for (const no of [...a.out]) no(lost()); a.out.clear(); };
  /** the next one stands, with a hello of its own; its terminal is back on its program: an attach, which that program is not below. The mark of its holder names it */
  a.back = (id) => quietly(async () => { a.linked = true; a.hello = null; const s = a.w.active.get(id); a.recs.set(id, { kept: 'hold-1', openedAt: null, root: { pid: s.program, start: `l${s.program}00` } }); a.w.ops.askedThere.programBack(id, s); SW.current().isBack(id, s); });
  a.rows = () => a.codex.flatMap((c) => c.rows).map((r) => ({ ...r, ...(r.silent && now() - r.lockAt < 250 ? { young: true } : {}) }));
  const walk = by.ownWalkKeeper({ now, runChild: (cb) => { a.walks++; const line = J(by.holdersForJudge({ procfs: true, now, listHolders: a.rows })); a.w.clk.later(() => cb(null, line), walkMs); } });
  const dm = { helloInfo: () => (a.hello = a.hello || { platform: 'linux', capabilities: a.old ? ['codex-own-thread'] : ['codex-own-thread', 'codex-front'] }), codexOwnThread: (id, { front = false, age = 0 } = {}) => new Promise((yes, no) => {
    a.asked.push({ front, age }); if (!a.linked) { no(lost()); return; } a.out.add(no); if (a.silent) return;
    by.codexAnswerFor(a.recs.get(id) || null, { front: front && !a.old, after: now() - age, walk, rootOf: async (r) => ({ birth: r.root }), watched: (dir) => { const at = a.doors.get(dir); if (at) return at; if (!deaf) a.doors.set(dir, now()); return 0; } }).then((v) => { if (a.out.delete(no)) yes(JSON.parse(J(v))); }, no); }) };
  /** a folder of locks changed there: one push, 100 ms behind the first */
  let due = false; a.changed = () => { if (!a.linked || !a.doors.size || due) return; due = true; a.w.clk.later(() => { due = false; if (!a.linked) return; a.rings++; SW.current().locksMoved('m1'); }, 100); };
  a.now = now; a.far = { skew, deviceOf: (h) => (h === 'm1' && a.linked ? dm : null) }; return a;
}
/** A CODEX IN THE WINDOW `s` there: the rows of what it holds, each moment by that machine's clock */
function codexOf(m, s, A) {
  const rows = [], c = { rows, bell: true }, at = m.now, row = (t, o = {}) => ({ threadId: t, pid: s.program, start: `l${s.program}00`, boot: 'b', chain: [{ pid: s.wrapper, start: `l${s.wrapper}00` }], kind: 'primary', path: `/s/${t}`, lockAt: at(), lockDir: '/m1/locks', ...o }), silent = { silent: true, path: null, kind: null };
  const takes = (t, o) => { const i = rows.findIndex((r) => r.threadId === t); if (i >= 0) rows.splice(i, 1); rows.push(row(t, o)); if (c.bell) m.changed(); return t; };
  c.begins = () => takes(v7(at() - 2), silent); c.back = (t) => takes(t); c.branch = (from) => takes(v7(at() - 2), { from }); c.older = () => v7(at() - 9e8);
  c.speaks = (t) => { Object.assign(rows.find((r) => r.threadId === t), { silent: undefined, path: `/s/${t}`, kind: 'primary' }); return t; }; c.writes = (t) => { rows.find((r) => r.threadId === t).wroteAt = at(); };
  c.helper = (late = 60, of = null) => { const t = v7(at() - 2); takes(t, silent); if (of) m.w.clk.later(() => c.writes(of), 20); m.w.clk.later(() => Object.assign(rows.find((r) => r.threadId === t), { silent: undefined, path: `/s/${t}`, kind: 'subagent', wroteAt: at() }), late); return t; };
  takes(A, { lockAt: s.createdAt + (at() - m.w.clk.now()) + 3 }); m.codex.push(c); return c;
}
/** a Codex terminal on that machine, started into two groups; its first conversation known, heard, spoken to a minute ago */
async function terminal(tag, { on = {}, HUBS = SW, by = CH, win = {}, calls = true, deafHub = false, outs = {}, mark = true } = {}) {
  const m = agent(on), notes = [], kept = []; let w = null; const list = () => { if (w) { w.ops.settleBirthGroups(); w.ops.settlePicks(); } };
  // the asker as the hub makes it, but for its clock; what would read this computer (its process files, its wrappers' records, its folders) throws: nothing of the hub's own machine is asked for a terminal of another
  const no = (what) => () => { throw new Error(`this computer's ${what} asked for a terminal of another machine`); };
  const locks = (clk) => by.create({ sidecar: no('record'), holdersSince: no('walk'), readable: no('process files'), watch: no('folder'), waitsWord: (s) => s._nextWaits === true, tells: () => true, now: clk.now, steady: clk.now, later: clk.later, drop: clk.drop, log: { log() { }, warn: (l) => notes.push(['warn', l]), error() { } },
    askThere: (...x) => w.ops.askedThere.once(...x), helloAt: (h) => w.ops.askedThere.helloAt(h), keep: (id, s, p) => { kept.push(p); w.records.set(s.sockName, { ...(w.records.get(s.sockName) || {}), ...p }); } });
  w = world(tag, { far: m.far, HUBS, locks, outs: { broadcast: list, notice: (key, _t, o) => { notes.push([key, (o.i18n.params || {}).names || null]); return 1; }, ...outs } }); m.w = w; if (deafHub) { const cur = SW.current(); SW.install({ ...cur, locksMoved() { } }); }
  const A = v7(m.now() - MIN), s = w.open('sess-1', { backend: 'codex', runs: A, gave: { name: 'The pier' }, host: 'm1', ...win }), c = codexOf(m, s, A); m.recs.set('sess-1', { root: { pid: s.wrapper, start: `l${s.wrapper}00` }, openedAt: s.createdAt + (on.skew || 0) - 500 });
  await quietly(async () => { if (mark) SW.current().follows('sess-1', s); await w.clk.pass(1500); if (calls) { await w.prompt('sess-1', A); await w.clk.pass(MIN); await w.prompt('sess-1', A); } });
  const t = { w, m, s, A, c, notes, kept, now: () => w.active.get('sess-1'), pass: (ms) => quietly(() => w.clk.pass(ms)), prompt: (x, o) => quietly(async () => { const p = w.prompt('sess-1', x, o); await w.clk.pass(900); return told(await p); }), word: () => CS.ringCodex(t.now()) };
  t.stands = () => { const x = t.now(); return [idOf(x) === A ? 'A' : idOf(x) ? 'own' : 'nobody', W.standsAt(x) || (x._nextWaits ? 'waits' : null)]; }; t.fronts = () => m.asked.filter((q) => q.front).length; return t;
}
const AS_BEFORE = (tag) => { const reach = MC.write(REACH, anchored(read(REACH), "(!s.host || (s._agentdSession === true && s._frontThere === true))", '!s.host', tag), tag), rule = MC.write('src/window-standing.js', anchored(read('src/window-standing.js'), "require('./window-reach.js')", `require(${J(reach)})`, tag), tag), here = MC.write(HERE, anchored(read(HERE), "require('../window-reach.js')", `require(${J(reach)})`, tag), tag);
  return { HUBS: MC.load(STAND, anchored(read(STAND), "require('../window-standing.js');\nconst SIDES", `require(${J(rule)});\nconst SIDES`, tag), tag), by: require(here) }; };

console.log('— ① A NEW ONE, AT THE COMMAND');
{
  const run = async (tag, o) => { const t = await terminal(tag, o), first = t.w.listed(t.A), Y = t.c.begins(); await t.pass(1000); const at = [...t.stands(), t.s.claudeSessionId, idOf(t.s) === Y, CS.restsCodex(t.s), (t.s._letGoThreads || []).includes(t.A), t.w.listed(Y).length], rec = t.w.records.get(t.s.sockName); t.c.speaks(Y); const heard = await t.prompt(Y); return { t, Y, first, at, rec: [rec.backendSessionId === Y, rec.nextWaits, rec.frontThere], heard, has: t.w.listed(Y), left: t.w.listed(t.A), name: t.s.name, rests: CS.restsCodex(t.s) }; };
  const r = await run('new'); ok(same(r.at, ['own', 'waits', null, true, true, true, 0]) && same(r.rec, [true, true, true]), 'within a second of the command the new conversation is the window\'s, before anybody has spoken in it: the one before is let go, it is in no Task Group yet, and there is nothing to bring back; the record says so, and that this window is followed', { at: r.at, rec: r.rec });
  ok(same([r.first, r.heard, r.has, r.left], [BOTH, BOTH, BOTH, BOTH]) && r.rests === false && r.name === 'The pier', 'at its first message it has the groups its window was started in, is told of them, and has the name its start gave; the one before keeps its own', { heard: r.heard, has: r.has, left: r.left, name: r.name });
  const old = await run('new-red', AS_BEFORE('this-computer-alone')); ok(same(old.at.slice(0, 2), ['A', null]) && !old.has.length && !old.heard.length, 'RED, as before this step (this computer\'s terminals alone): the window goes on as the conversation before, and the next one is in no group and hears of none', { at: old.at, has: old.has });
  ok(!r.t.notes.some(([k]) => k === 'warn'), 'nothing of this computer is read for it: no process, no record of a wrapper, no folder', r.t.notes);
}

console.log('— ② EACH BELL ALONE, AND WHAT A LOOK COSTS');
{
  const folder = async (tag, o) => { const t = await terminal(tag, { calls: false, ...o }), Y = t.c.begins(); await t.pass(2000); return [t.stands()[0], idOf(t.s) === Y]; };
  const a = await folder('by-folder'), deaf = await folder('by-folder-red', { deafHub: true }), noDoor = await folder('by-folder-none', { on: { deaf: true } }); ok(same(a, ['own', true]) && deaf[0] === 'A' && noDoor[0] === 'A', 'the machine\'s word that the folder of the locks changed tells of it alone, with no hook and no word of the terminal (RED: not heard, or no watch to be had there: nothing tells)', { a, deaf, noDoor });
  // THE WATCH THAT THE FIRST QUESTION MADE: what changed between that look and the watch rang nobody
  const gap = async (tag, by) => { const t = await terminal(tag, { calls: false, mark: false, by }); t.c.bell = false; const go = quietly(async () => { SW.current().follows('sess-1', t.s); await t.w.clk.pass(10); }); await go; const Y = t.c.begins(); t.c.bell = true; await t.pass(3000); return idOf(t.s) === Y; };
  ok(await gap('behind-the-watch') === true && await gap('behind-the-watch-red', cutOf(HERE, 'const due = !a.told && !f.asked; f.asked = !a.told; return due; }', 'return false; }', 'no-second-look')) === false, 'one look more behind the watch that the first question made there: a conversation begun just before it stood is found (RED: it is not)');
  const hook = async (tag) => { const t = await terminal(tag, { on: { deaf: true } }), Y = t.c.begins(); t.c.speaks(Y); await t.pass(1000); const before = t.stands()[0], heard = await t.prompt(Y); return [before, t.stands()[0], heard, t.w.listed(Y)]; };
  const b = await hook('by-hook'); ok(same(b, ['A', 'own', BOTH, BOTH]), 'the hook\'s call alone: that machine is asked inside the call, and it is answered as the next conversation\'s own', b);
  const word = async (tag) => { const t = await terminal(tag, { calls: false, on: { deaf: true } }), Y = t.c.begins(); t.c.speaks(Y); t.word(); await t.pass(1000); return [t.stands()[0], idOf(t.s) === Y]; }, d = await word('by-word'); ok(same(d, ['own', true]), 'where no watch can be had there, the terminal\'s own word that it works', d);
  const t = await terminal('cost'), n0 = t.m.walks; for (let i = 0; i < 40; i++) { t.c.helper(); await t.pass(100); } await t.pass(5000); const many = t.m.walks - n0, rest = t.m.walks, asks = t.m.asked.length; await t.pass(30 * MIN);
  ok(many >= 1 && many <= 5 && t.stands()[0] === 'A' && t.m.walks === rest && t.m.asked.length === asks, `forty helpers in four seconds are ${many} looks there; at rest nothing is asked in half an hour`, { many, later: t.m.walks - rest });
  // TWO TERMINALS OF ONE MACHINE hear of one change, and one walk answers both; and a look from before the bell answers nobody
  const two = await terminal('two'), s2 = two.w.open('sess-2', { backend: 'codex', runs: v7(two.m.now() - MIN), host: 'm1' }); codexOf(two.m, s2, idOf(s2)); two.m.recs.set('sess-2', { root: { pid: s2.wrapper, start: `l${s2.wrapper}00` }, openedAt: 1 }); await quietly(async () => { SW.current().follows('sess-2', s2); await two.w.clk.pass(5000); }); const n = two.m.walks, Y = two.c.begins(); await two.pass(180);
  ok(two.m.walks - n >= 1 && two.m.walks - n <= 2 && (await two.pass(2000), idOf(two.s) === Y) && s2._frontThere === true, 'two terminals there, one change: one look for both, or a second one where the first had begun already', { walks: two.m.walks - n });
  const ends = async (tag, HUBS) => { const z = await terminal(tag, HUBS ? { HUBS } : {}), old = z.s; SW.current().ended('sess-1', old, { mayReturn: true }); const from = z.m.asked.length; z.c.begins(); await z.pass(5000); return z.m.asked.length - from; }; ok(await ends('let-go-of') === 0 && await ends('let-go-of-red', cutOf(STAND, 'if (!mayReturn || W.byLocks(s)) {', 'if (!mayReturn) {', 'kept-for-its-return')) > 0, 'a window that this hub lets go, and may list again as another object, is asked about no more (RED: its looks go on for good beside the new one\'s)');
  const ages = two.m.asked.filter((q) => q.front).map((q) => q.age); ok(ages.length > 2 && ages.every((x) => x >= 0 && x < 2500), 'each question says how old a look may be, a length of time and no moment', ages);
}

console.log('— ③ THE TWO CLOCKS');
{
  const CLOCKS = [0, 3 * MIN, -3 * MIN, 9 * 3600000], run = async (tag, skew, o = {}) => { const got = []; for (const what of ['begins', 'branch', 'older']) { const t = await terminal(`${tag}-${what}`, { on: { skew }, ...o }), x = what === 'older' ? t.c.back(t.c.older()) : what === 'branch' ? t.c.branch(t.A) : t.c.begins(); await t.pass(2500); got.push(idOf(t.s) === x ? 'own' : t.stands()[0] === 'nobody' ? W.nobodyOf(t.s).why : t.stands()[0]); } return got; };
  const all = []; for (const [i, skew] of CLOCKS.entries()) all.push(await run(`clock-${i}`, skew)); const RAW = cutOf(STAND, 'const here = (t) => (Number(t) > 0 ? t - k.lead : 0), read', 'const here = (t) => (Number(t) > 0 ? t : 0), read', 'its-clock-as-ours'), raw = await run('clock-red', -3 * MIN, { HUBS: RAW });
  ok(all.every((x) => same(x, ['own', 'own', 'older'])) && raw[1] !== 'own', 'a new one and a branch are the window\'s own, an older one brought back is not, whatever that machine\'s clock says (the same, three minutes ahead, three behind, nine hours ahead) (RED, its clock taken for this one\'s, behind: a branch made there just now is not)', { all, raw });
}

console.log('— ④ AN OLDER ONE, AND THE WAY HOME');
{
  const t = await terminal('older'), OLD = t.c.back(t.c.older()); await t.pass(2000); const at = [...t.stands(), W.nobodyOf(t.s).why, W.nobodyOf(t.s).named === OLD], heard = await t.prompt(OLD), shown = W.standingShown(t.s, t.w.clk.now()); t.c.back(t.A); await t.pass(3000); const home = t.stands();
  ok(same(at, ['nobody', 'went-on', 'older', true]) && !heard.length && shown.is === 'other' && same(home, ['A', null]) && !t.w.listed(OLD).length && !t.notes.length, 'an older one brought back leaves the window nobody, its calls hear nothing of the window\'s, and the page is told which one runs there; with the first one brought back it is that one\'s again. No notice: whoever did it sat before it', { at, home, notes: t.notes });
  const b = await terminal('branch'), B = b.c.branch(b.A); await b.pass(2000); ok(idOf(b.s) === B && b.s._forkSourceId === b.A, 'a branch of the one before is the window\'s own, with its source', b.stands());
}

console.log('— ⑤ A LINK THAT DROPS IN THE MIDDLE');
{
  const drop = async (tag, what, { away = 40000, ...o } = {}) => { const t = await terminal(tag, o), x = what === 'older' ? t.c.older() : null; if (x) t.c.back(x); const Y = x || t.c.begins(); await t.pass(30); t.m.cut(); await t.pass(away); const mid = t.stands(), asked = t.m.asked.length; await t.pass(5 * MIN); const quiet = t.m.asked.length === asked; await t.m.back('sess-1'); await t.pass(3000); return { t, Y, mid, quiet, end: t.stands(), own: idOf(t.s) === Y }; };
  const n = await drop('drop-new', 'new'); ok(same(n.mid, ['A', null]) && n.quiet && same(n.end, ['own', 'waits']) && n.own && !n.t.notes.length, 'the link drops behind the command, before the hub has looked: the window stays what it was, nobody is asked over a link that is not there, and once the terminal is back on its program the window follows', { mid: n.mid, end: n.end });
  const gone = await drop('drop-new-red', 'new', { on: { by: cutOf(FACTS, "if (!rec || (rec.kept && !front))", 'if (!rec || rec.kept)', 'a-way-back-not-told') } }); ok(gone.end[0] === 'A', 'RED (that machine does not tell of a program it held): from the first lost link on nothing is noticed any more', gone.end);
  const o = await drop('drop-older', 'older'); ok(same(o.end, ['nobody', 'went-on']) && o.t.notes.length === 1 && o.t.notes[0][0].startsWith('windows-went-on-sess-1') && o.t.notes[0][1] === 'The pier', 'an older one that was brought back meanwhile: the window is nobody, and that is said once, by the name it had', { end: o.end, notes: o.t.notes });
  // …AND FROM THEN ON as before it: the next going-on is noticed by the bell of the new link, and is no news to whoever does it
  o.t.c.back(o.t.A); await o.t.pass(3000); const Z = o.t.c.begins(); await o.t.pass(3000); const older = o.t.c.back(o.t.c.older()); await o.t.pass(3000); ok(W.nobodyOf(o.t.s) && W.nobodyOf(o.t.s).named === older && (o.t.s._letGoThreads || []).includes(Z) && o.t.notes.length === 1, 'behind the way back the bell rings over the new link: the way home, a new one and an older one are followed as before, and none of them makes a notice', { stands: o.t.stands(), notes: o.t.notes });
  // THE LINK DROPS OVER THE QUESTION ITSELF: a call named another conversation, and its machine has not said which one runs
  const d = await terminal('drop-asked', { on: { deaf: true } }), Y = d.c.begins(); d.c.speaks(Y); d.m.silent = true; const heard = await quietly(async () => { const p = d.w.prompt('sess-1', Y); await d.w.clk.pass(300); d.m.cut(); d.m.silent = false; await d.w.clk.pass(1000); return told(await p); }), mid = [d.stands()[0], SW.current().inDoubt(d.s)]; await d.pass(10 * MIN); const long = SW.current().inDoubt(d.s); await d.m.back('sess-1'); await d.pass(8000);
  ok(!heard.length && same(mid, ['A', true]) && long === true && idOf(d.s) === Y && !SW.current().inDoubt(d.s), 'it drops while that machine is being asked: the call is told nothing, nothing is decided, and nothing is handed into the window for as long as the link is away; back, the window follows', { heard, mid, long, end: d.stands() });
  // …AND WHILE IT IS NOBODY
  const h = await terminal('drop-nobody'); h.c.back(h.c.older()); await h.pass(2000); h.m.cut(); h.c.back(h.A); await h.pass(3 * MIN); const still = h.stands(); await h.m.back('sess-1'); await h.pass(4000); ok(same(still, ['nobody', 'went-on']) && same(h.stands(), ['A', null]), 'it drops while the window is nobody, and the first conversation is brought back meanwhile: the bar stays, and the way home is noticed once the link is back', { still, end: h.stands() });
}

console.log('— ⑥ A START OF THE HUB');
{
  const again = async (t, { forget = false } = {}) => { if (forget) { const r = t.w.records.get(t.s.sockName); delete r.frontThere; } t.m.cut(); const s = hubAgain(t.w, 'sess-1'); if (forget) { s._frontThere = false; Object.assign(s, W.standingBack(s, t.w.records.get(s.sockName))); } await t.pass(3000); const up = t.stands(); await t.m.back('sess-1'); await t.pass(4000); return [up, t.stands()]; };
  const n = await terminal('hub-nobody'), OLD = n.c.back(n.c.older()); await n.pass(2000); const r = await again(n), who = W.nobodyOf(n.now()); ok(same(r, [['nobody', 'went-on'], ['nobody', 'went-on']]) && who.named === OLD, 'a window that is nobody comes back as that, before any link stands, and stays it as its machine is asked', r);
  const f = await terminal('hub-forgot'); f.c.back(f.c.older()); await f.pass(2000); await again(f, { forget: true }); ok(W.nobodyOf(f.now()) === null && f.now()._frontThere !== undefined, 'RED (the mark is not in the record): it comes back as a window «before its first conversation», which would take the older one for its own', f.stands());
  const w = await terminal('hub-went-on'); w.m.cut(); const s = hubAgain(w.w, 'sess-1'), Y = w.c.begins(); w.c.speaks(Y); await w.pass(2000); const before = w.stands()[0]; await w.m.back('sess-1'); await w.pass(4000); ok(before === 'A' && idOf(s) === Y && w.w.listed(Y).length === 2, 'a new one begun while the hub was away is the window\'s once its terminal is back', [before, w.stands()]);
}

console.log('— ⑦ AN AGENT THAT IS OLDER, AND A WINDOW FROM BEFORE');
{
  const t = await terminal('older-agent', { on: { old: true } }), n = t.m.asked.length, Y = t.c.begins(); t.c.speaks(Y); await t.pass(3000); const heard = await t.prompt(Y); await t.pass(10 * MIN);
  ok(n === 0 && t.m.asked.length === 0 && same(t.stands(), ['A', null]) && same(heard, []) && !WR.byLocks(t.s) && !t.kept.length && WR.windowNames(t.s, 'sess-1').includes('webui:sess-1'), 'an agent that does not know the word is never asked, and the window is what it was before this step, to its page, its calls and its name', { asked: t.m.asked.length, stands: t.stands(), heard });
  t.m.cut(); t.m.old = false; await t.m.back('sess-1'); await t.pass(3000); ok(idOf(t.s) === Y && t.w.records.get(t.s.sockName).frontThere === true, 'once that agent was updated its terminals are followed from their way back on', t.stands());
  // A WINDOW WHOSE CONVERSATION WAS LET GO AS ITS PROGRAM ENDED (boot-restore letGoThread: before that machine held its programs): that one is open nowhere, and the window's own name stands
  const L = v7(Date.now() - 9e8), was = await terminal('let-go-by-an-end', { mark: false }); was.s._letGoThreads = [L]; was.s._letGoAt = 5; await quietly(async () => { SW.current().follows('sess-1', was.s); SW.current().isBack('sess-1', was.s); await was.w.clk.pass(3000); }); const loose = cutOf(REACH, " && (s._frontThere === true || !(Array.isArray(s._letGoThreads) && s._letGoThreads.length))", '', 'any-window');
  ok(!was.m.asked.length && !WR.byLocks(was.s) && !WR.holdsOpen(was.s, L) && WR.windowNames(was.s, 'sess-1').length === 1 && loose.locksThere(was.s) === true && loose.holdsOpen({ ...was.s, _frontThere: true }, L) === true, 'a window that has let a conversation go because its program ENDED is left as it is: that one is open nowhere, and the name of the window answers as before (RED: followed all the same, a start of that conversation is refused as open here)', was.stands());
  const br = read('src/server/boot-restore.js'); ok(br.includes("if (threadId && require('../window-reach.js').byLocks(s)) return false;") && br.includes("else require('./window-standing.js').current().isBack(id, s, { opened: true });"), 'a new program that a machine opens in a window that is followed takes no conversation from it by its command alone: that machine is asked');
}

console.log('— ⑧ A HELPER, AND A PROGRAM INSIDE');
{
  const late = async (tag, on = {}) => { const t = await terminal(tag, { on }); t.c.helper(3000, t.A); await t.pass(2500); const mid = t.stands()[0]; await t.pass(30000); const Y = t.c.begins(); await t.pass(2500); return [mid, t.s._letGoThreads.length, idOf(t.s) === Y]; };
  const h = await late('helper-late'), red = await late('helper-late-red', { by: cutOf(FACTS, "...(Number(h.wroteAt) > 0 ? { wroteAt: Number(h.wroteAt) } : {}), ", '', 'when-it-was-written-stays') }); ok(same(h, ['A', 1, true]) && red[0] === 'own', 'a helper whose file comes three seconds behind its lock, begun in a turn: the window never leaves its conversation, and a new one behind it is taken as ever (RED, that machine does not say that the other one was written meanwhile: the window is the helper\'s till then)', { h, red });
  const bare = await terminal('helper-bare'); bare.c.helper(3000); await bare.pass(2500); const mid = bare.stands()[0]; await bare.pass(30000); ok(mid === 'own' && same(bare.stands(), ['A', null]) && !(bare.s._letGoThreads || []).length, 'one that nothing tells apart: once its file says whose it is, the window has its own conversation again', [mid, bare.stands()]);
  const x = await terminal('inside'), C = v7(x.m.now()), heard = await x.prompt(C); await x.pass(8000); ok(!heard.length && same(x.stands(), ['A', null]) && !SW.current().inDoubt(x.s), 'a `codex exec` that the agent runs there calls with a conversation of its own: it is told nothing of the window\'s, and the window stays', x.stands());
}

console.log('— ⑨ WHO ELSE ASKS');
{
  const t = await terminal('else'), Y = t.c.begins(); await t.pass(2000); t.c.speaks(Y); await t.prompt(Y); const { active } = t.w, there = W.windowMayRun(active, t.A, { on: 'm1' }), here = W.windowMayRun(active, t.A, { on: null }), no = there && W.refusedBy(there, t.A, 'The pier');
  ok(there && there[0] === 'sess-1' && no.code === 'resume-in-terminal' && here === null, 'a start of the conversation before, on that machine, is refused by name: that terminal has it open still; a copy of it on this computer is another matter', { there: !!there, here, code: no && no.code });
  const metas = { metas: [{ threadId: t.A, name: 'x' }], mergedThreadIds: [] }, listed = (by) => by.assembleCodexThreads(metas, { activeSessions: active, openThreadIds: new Set([t.A]) })[0].status, wide = cutOf(STORE, 'if (W.byLocks(s) && !s.host) {', 'if (W.byLocks(s)) {', 'any-machine'); ok(listed(CS) === 'external' && listed(wide) === 'stopped', 'this computer\'s own list knows nothing of that terminal: a program here that has a conversation of the same id is one of its own (RED: it passes for that terminal\'s)', [listed(CS), listed(wide)]);
  // THAT MACHINE'S LIST ON THE PAGE
  const V = await import('../src/lib/window-standing-view.js'), rows = [{ webuiId: 'sess-1', host: 'm1', backend: 'codex', backendSessionId: Y, letGo: t.s._letGoThreads, wentOn: { was: t.A, hand: [] }, opens: WR.opensThere(t.s) }], card = (id, host = 'm1', o = {}) => ({ sessionId: id, host, status: 'remote-running', ...o }), set = V.opensBehind(rows);
  ok(same(rows[0].opens, [t.A]) && same([card(t.A), card(Y), card(t.A, 'm2'), card(t.A, 'm1', { status: 'remote-stopped' })].map((c) => V.statusThere(c, set)), ['stopped', 'external', 'external', 'stopped']) && V.statusThere(card(t.A), undefined) === 'external', 'its card says «stopped», as here, and not «outside VibeSpace»; the same id on another machine is that one\'s', rows[0].opens);
  const said = V.rowWords({ backend: 'codex', backendSessionId: t.A, host: 'm1', status: V.statusThere(card(t.A), set) }, rows); ok(said && said.kind === 'left', '…with the line that its terminal went on', said);
  const lists = [read('server.js'), read('src/routes/sessions.js')].every((x) => /opens: require\('[^']*window-reach\.js'\)\.opensThere\(s\)/.test(x)), digest = new Function(`return (${(read('src/lib/sidebar.js').match(/^ {2}opens: \{ digest: (.+?) \}, /m) || [])[1]})`)(); ok(lists && digest([t.A]) !== digest(undefined), 'both of the hub\'s lists say it, and the cards are drawn anew by it');
  // A RESTART OF ONE NOBODY HAS SPOKEN IN
  const r = await terminal('restart'), Z = r.c.begins(); await r.pass(2000); const as = W.startAsNow(r.s), is = await quietly(async () => { const p = SW.current().askNow('sess-1', r.s); await r.w.clk.pass(900); return p; }); ok(idOf(r.s) === Z && CS.restsCodex(r.s) && is === 'own' && as && as.after === `codex:${r.A}` && SW.current().anewHeld('sess-1', r.s) === null, 'a Restart of one in which nobody has spoken begins a new one, after the last that somebody spoke in; the hub is asked before anything ends', { is, after: as && as.after });
  const view = read('src/lib/window-standing-view.js'); ok(view.includes("(capsOf(s.backend).threadLocks === true ? await this.askStanding(webuiId, { anew: true }) : {})"), '…from the page too, for a terminal of any machine');
}

console.log('— ⑩ THE WIRING');
{
  const ad = read('src/agentd/agentd.js'), cl = read('src/agentd/client.js'), ho = read('src/hosts.js'), sv = read('server.js'), st = read(STAND);
  ok(ad.includes("mux.control({ op: 'codex-locks-moved' })") && cl.includes("if (m.op === 'codex-locks-moved') { this._onCodexLocks?.(); return; }") && ho.includes('dm.onCodexLocks?.(() => { try { this.onCodexLocks?.(id); } catch { } });') && sv.includes("hosts.onCodexLocks = (hostId) => { require('./src/server/window-standing.js').current().locksMoved(hostId); };"), 'the machine\'s bell goes its whole way: the agent\'s push, the client\'s own branch for it, the hosts, the law');
  ok(st.includes('askThere: (...a) => ops.askedThere.once(...a), helloAt: (host) => ops.askedThere.helloAt(host), keep: (id, s, patch) => keepMeta(id, s, patch)'), 'the hub hands its asker the one road to a paired machine, and its own record');
  ok(typeof require('../src/claude-lock-rule.js').rootOf === 'function' && ad.includes('rootOf: (r) => LR.rootOf(r, { mark: (name) => LR.markRoot(name,') && ad.includes('watched: (dir) => (mux._dead ? 0 : bell().on(dir))'), 'the agent looks a way back up by the holder\'s mark, as for Claude, and arms no watch for a link that is gone');
  const asks = async (caps) => { const out = [], { DeviceManager } = require('../src/agentd/client.js'); await DeviceManager.prototype.codexOwnThread.call({ connect: async () => ({ info: { capabilities: caps } }), _request: async (m) => { out.push(m); return {}; } }, 'w', { front: true, age: 12.4 }); return out[0]; };
  const [neu, alt] = [await asks(['codex-own-thread', 'codex-front']), await asks(['codex-own-thread'])]; ok(neu.front === true && neu.age === 12 && !('front' in alt) && !('age' in alt), 'the client sends the question to an agent that says it knows it, and to an older one only what that one knew', { neu, alt });
}

report();
