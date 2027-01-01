#!/usr/bin/env node
// test-team-at-once — HOW MANY OF A TEAM ARE AT WORK AT THE SAME TIME, AND A LINE FOR THE REST (src/team-at-once.js, src/server/team-at-once.js, the gate's `team-busy`).
//   ① who counts where, and who of a line goes · ② the gate: every reason of a turn nobody typed is refused by that name, a person's press goes, whoever works goes on
//   ③ the line: one begins as one is done, in the order they came, never more than were set; a turn that the person typed counts; a call that nobody takes; a turn too short to be seen; something else that holds the next one
//   ④ what changes it: another number, none any more, another label, who leaves, a team that cannot be read · ⑤ the words that wait go in, each once, in order, over the real gate, ladder and groups; also behind a start of the hub
//   ⑥ who may set it, and what is told of it
// FAST, in process: the real store of the Task Groups, the real gate, the real line; clocks of its own.
// Run: node scripts/test-team-at-once.mjs
import { anchored, scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { MIN, C, SG, hub, clock, sleep } from './lib/urgent-packets-world.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok: said, report } = checker(), ok = (is, name, more) => said(!!is, name, more), J = JSON.stringify, same = (a, b) => J(a) === J(b), tick = () => new Promise((r) => setImmediate(r)), nap = (ms) => new Promise((r) => { setTimeout(r, ms); });
const PF = 'src/team-at-once.js', KF = 'src/server/team-at-once.js', GF = 'src/server/spend-guard.js', AF = 'src/spend-authorizer.js', VF = 'src/team-values.js';
const P = require('../' + PF), L = require('../' + KF), SA = require('../' + AF), VAL = require('../' + VF), TREE = require('../src/team-tree.js'), LAB = require('../src/team-labels.js'), VS = require('../src/server/team-values.js'), { TaskGroupManager } = require('../src/task-groups.js'), { sameConversation } = require('../src/task-membership.js');
const M = mutantCopies('team-at-once', REPO), cut = (file, name, ...cuts) => M.load(file, cuts.reduce((t, [a, b]) => anchored(t, a, b, name), text(file)), name);
const red = async (name, make, run, want) => { let got; const copy = await make(); try { got = await run(copy); } catch (e) { got = `it throws: ${e && e.message}`; } ok(!same(got, want), `RED (${name}): the leg sees it`, got); };
const hush = async (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => { }; try { return await f(); } finally { console.log = l; console.warn = w; } };
const scene = async (name, f) => { console.log(name); try { await hush(f); } catch (e) { ok(false, 'the scene runs to its end', e && e.stack && e.stack.split('\n').slice(0, 3).join(' | ')); } };
const LEAD = 'claude:c-lead', A = 'claude:c-a', B = 'codex:c-b', D = 'claude:c-d', E = 'claude:c-e', ALL = [LEAD, A, B, D, E];

// ① the tree alone
const treeWith = (many, lids = {}) => LAB.treeOf({ lead: LEAD, members: Object.entries(lids).map(([key, lid]) => ({ key, lid })), labels: [{ id: 'web', name: 'Web', up: null }, { id: 'look', name: 'Look', up: 'web' }], values: Object.entries(many).map(([at, v]) => ({ at: at === 'team' ? 'team' : `label:${at}`, k: 'many', place: 'you', v, by: null, set: 1 })) }, ALL, sameConversation);
await scene('① who counts where, and who of a line goes', async () => {
  const goes = (Q) => { const q = (tree, works, line) => { const r = Q.whoGoes(tree, { works, line }); return [...r.goes].map((k) => k.slice(-1)).join(''); }; return [
    q(treeWith({ team: 2 }), [LEAD], [A, B, D]), q(treeWith({ team: 2 }), [LEAD, E], [A, B]), q(treeWith({ web: 1 }, { [A]: 'web', [B]: 'look' }), [B], [A, D, E]), q(treeWith({ web: 1, team: 3 }, { [A]: 'web', [B]: 'look', [D]: 'web' }), [LEAD], [A, B, E, D]), q(treeWith({ team: 'none' }), [LEAD, E], [A, B, D]), q(treeWith({ team: 0 }), [], [A]), q(treeWith({ look: 1, web: 5 }, { [A]: 'look', [B]: 'look' }), [], [A, B]), q(treeWith({}), ALL, [A]), q(treeWith({ web: 5, team: 1 }, { [A]: 'web' }), [LEAD], [A])]; };
  const want = ['a', '', 'de', 'ae', 'abd', '', 'a', 'a', ''], got = goes(P); ok(same(got, want), 'each layer counts all in it and below it, whoever leads there too; the first come goes first, and one whose label is full is passed over by another that has room; «no limit» is none, 0 is nobody', got);
  await red('a label counts nothing below it', () => cut(PF, 'flat', ['for (const id of TREE.pathOf(tree, standsIn(tree, key))) used', 'for (const id of [standsIn(tree, key) || TREE.TOP]) used']), goes, want);
  await red('only the nearest layer binds', () => cut(PF, 'nearest', [".filter((x) => x.n !== null);", ".filter((x) => x.n !== null).slice(0, 1);"]), goes, want);
  ok(P.bounds({ values: [{ k: 'many' }] }) && !P.bounds({ values: [{ k: 'mode' }] }) && !P.bounds({}) && !P.bounds(null) && VAL.rows([{ at: 'team', k: 'many', place: 'you', v: 'a few' }])[0].v === 1, 'a team without such a word is not looked at any further; a word that cannot be read counts as one at a time');
});

let made = 0; const ends = [];
/** a team in the real store, its line, the real gate; `runs`: who works now · `say(k)`: words come for one, kept and asked again at the lift of its place, as every keeper does it → what the gate said */
async function world({ KP = L, GD = SG, dir = scratchDir(`at-once-${++made}`), o = {} } = {}) {
  const clk = { t: 1000 }, runs = new Set(), x = { dir, clk, runs, most: 0, began: [], kept: new Map(), lifts: [], lined: 0 }, tg = new TaskGroupManager({ dataDir: dir, onChange: () => { x.keeper?.moved(); } }); let T = tg.teams()[0];
  if (!T) { T = tg.createTeam({ title: 'Harbour' }).id; for (const k of ALL) tg.bind(T, k, { by: 'person' }); tg.setTeamLead(T, LEAD); } const sessions = new Map(ALL.map((k) => [`w-${k}`, { key: k, _webuiId: `w-${k}` }]));
  const keeper = KP.create({ tasks: () => tg, sessions: () => sessions, keyOf: (s) => s.key, turnOf: (s) => (runs.has(s.key) ? 'running' : 'idle'), steady: () => clk.t, lookMs: 15, callMs: 400, gateFree: (places) => { x.lifts.push(...places); GD.noteGateFree(['team-busy'], Date.now(), places); }, onLine: () => { x.lined++; }, ...o });
  const guard = GD.create({ dataDir: dir, log: () => { }, schedule: () => null, unschedule: () => { }, onHoldOf: () => null, holdStands: () => false, teamLine: () => keeper, serverSetting: (k) => (/PerDay|perDay|Day/.test(k) ? 500 : /our/.test(k) ? 400 : undefined) }), cid = (k) => k.slice(k.indexOf(':') + 1);
  const ask = (k, reason = 'peer-message', more = {}) => guard.authorize({ reason, cid: cid(k), identity: { key: 'acct', name: 'Work' }, ...more });
  const begins = (k, v) => { if (x.slow) { x.slow.push([k, v]); return; } guard.note({ reason: 'peer-message', hold: v.hold, identity: v.identity }); runs.add(k); x.most = Math.max(x.most, runs.size); x.began.push(k.slice(-1)); keeper.moved(); };
  const say = (k) => { const v = ask(k); if (v.ok) begins(k, v); else if (SA.hasLift(v)) { x.kept.set(k, v.places); GD.noteGateWait(v.why, v.places); } return v; };
  const off = GD.onGateFree((e) => { for (const [k, places] of [...x.kept]) if (e.whys.includes('team-busy') && SA.liftCovers(e.places, places)) { if (x.deaf) continue; x.kept.delete(k); say(k); } });
  Object.assign(x, { tg, T, keeper, guard, sessions, ask, say, done: async (...ks) => { for (const k of ks) runs.delete(k); keeper.moved(); await nap(12); }, set: (many, at = 'team') => tg.writeLed(T, 'x', (led) => VAL.withValue(led, { at, k: 'many', place: 'you', v: many, by: null, set: 1 }, sameConversation)), stop: () => { off(); keeper.stop(); try { guard.stop(); } catch { } } });
  ends.push(x.stop); await tg.persisted(); for (let i = 0; i < 400; i++) { const v = ask(E); if (v.ok) { guard.release({ hold: v.hold }); break; } await nap(5); } return x;
}
await scene('② the gate', async () => {
  const w = await world(), all = Object.keys(SA.SPEND_REASONS), word = (r, k = A, o = {}) => { const v = w.ask(r === undefined ? A : k, r, { hold: false, ...o }); return v.ok ? 'goes' : v.why; }; const before = all.map((r) => word(r)); w.set(2); w.runs.add(LEAD); w.runs.add(B);
  const is = Object.fromEntries(all.map((r) => [r, word(r)])), typed = all.filter((r) => SA.isAttended(r)), not = all.filter((r) => !SA.isAttended(r)); ok(before.every((x) => x === 'goes') && not.length > 10 && not.every((r) => is[r] === 'team-busy') && typed.every((r) => is[r] === 'goes'), `two of two are at work: each of the ${not.length} reasons of a turn nobody typed waits by that name, each of the ${typed.length} presses goes; without a number all of them went`, is);
  ok(word('pool-restart', A, { byHand: true }) === 'goes' && word('peer-message', B) === 'goes' && w.guard.authorize({ reason: 'peer-message', cid: 'somebody-else', identity: { key: 'acct' }, hold: false }).ok, 'a reason that a clock has too goes where a person pressed; what comes for one whose turn runs goes into that; nobody outside the team is asked');
  const v = w.ask(A, 'peer-message', { hold: false }); ok(/^2 of its team are at work, and 2 at once is what was set there/.test(v.detail) && same([...v.places], [`busy:${A}`]) && SA.hasLift(v) && !/acct|Work/.test(v.detail) && v.retryAfter === 0, 'the refusal says how many of how many, and whose place it waits for', v.detail);
  const batch = w.guard.authorizeBatch({ reason: 'auto-resume', items: [{ cid: 'c-b', identity: { key: 'acct' } }, { cid: 'c-a', identity: { key: 'acct' } }] }); ok(batch.ok === false && batch.why === 'team-busy' && batch.groups[0].places[0] === `busy:${A}`, 'a batch that nobody pressed waits with the one of them that has no room', batch.why);
  const AT = cut(AF, 'press-too', ['  if (teamBusy && !isAttended(reason)) return', '  if (teamBusy) return']), want = [true]; await red('the person waits too', () => AT, (Q) => [Q.authorizeUnattendedSpend({ reason: typed[0], identity: { key: 'a' }, state: SA.emptyBudget(), teamBusy: { n: 1, works: 1, where: 'its team', ahead: 0 } }).ok], want);
});

/** two at once, and five who have something to do, one with two things → who began, in order, and how many worked at the most */
const line = async (KP, GD = SG) => { const w = await world({ KP, GD }); w.set(2); for (const k of [D, A, LEAD, B, E]) w.say(k); const first = w.began.join(''); await w.done(A); const second = w.began.join(''); await w.done(D); await w.done(LEAD); await w.done(B, E); const out = [first, second, w.began.join(''), w.most, w.keeper.lineOf(w.T).length]; w.stop(); return out; };
await scene('③ the line', async () => {
  const want = ['da', 'dad', 'dadbe', 2, 0], got = await line(L); ok(same(got, want), 'five have something to do and two may work: the next one begins as one is done, in the order they came, and never three at once', got);
  await red('a start that was just let go does not count', () => cut(KF, 'not-out', ['if (t) out.set(t.key,', 'if (0) out.set(t.key,']), async (K) => { const w = await world({ KP: K }); w.set(1); w.slow = []; w.say(A); w.say(B); const n = w.slow.length; w.stop(); return n; }, 1);
  const s = await world(); s.set(1); s.slow = []; s.say(A); s.say(B); ok(s.slow.length === 1 && s.kept.has(B), 'one that was let go counts before its turn is seen to run'); s.guard.release({ hold: s.slow[0][1].hold }); await nap(15); ok(s.slow.length === 2 && s.slow[1][0] === B, '…and where it came to nothing its room is the next one\'s', s.slow.map((x) => x[0])); s.stop();
  await red('whoever comes now goes before whoever waits', () => cut(KF, 'no-line', ['line: l.includes(t.key) ? l : [...l, t.key]', 'line: [t.key]']), async (K) => { const w = await world({ KP: K }); w.set(1); w.say(A); w.say(B); w.deaf = true; await w.done(A); const v = w.ask(D, 'peer-message', { hold: false }); w.stop(); return v.ok; }, false);
  const q = await world(); q.set(1); q.say(A); q.say(B); q.deaf = true; await q.done(A); const late = q.ask(D, 'peer-message', { hold: false }); ok(!late.ok && /with 1 before it/.test(late.detail), 'room came free and the next one is called: whoever comes at that moment waits behind it', late.detail || late);
  const calls = q.lifts.length; q.clk.t += 300; await nap(25); q.say(D); q.deaf = false; q.clk.t += 200; await nap(40); ok(q.lifts.slice(calls).includes(`busy:${D}`) && q.began.join('') === 'ad', 'a call that nobody takes is over after its minute, and the one behind it goes', [q.lifts, q.began]); q.stop();
  const p = await world(); p.set(1); p.runs.add(LEAD); p.runs.add(E); p.say(A); await p.done(E); ok(p.kept.has(A), 'the person typed to two where one may work: both go on, and a turn nobody typed waits until fewer than one is at work'); await p.done(LEAD); ok(same(p.began, ['a']), '…and begins then', p.began); p.stop();
  const t = await world(); t.set(1); t.slow = []; t.say(A); t.say(B); t.guard.note({ reason: 'peer-message', hold: t.slow[0][1].hold, identity: t.slow[0][1].identity }); await nap(20); const waits = t.slow.length; t.keeper.ended(t.sessions.get(`w-${A}`)); await nap(15); ok(waits === 1 && t.slow.length === 2, 'a turn so short that nobody saw it run is over as its end is told', [waits, t.slow.length]); t.stop();
  const z = await world(); z.set(1); z.say(A); z.say(B); z.say(D); const ask0 = z.guard.authorize; z.kept.delete(B); await z.done(A); const v = ask0({ reason: 'peer-message', cid: 'c-b', identity: null }); await nap(15); ok(v.ok === false && v.why !== 'team-busy' && same(z.began, ['a', 'd']), 'the next one is held by something else by then: its room goes to the one behind it at once', [v.why, z.began]); z.stop();
});

await scene('④ what changes it', async () => {
  const w = await world(), ID = 'l-00112233', WEB = LAB.placeOf(ID); w.tg.writeLed(w.T, 'x', (led) => ({ ...led, labels: [{ id: ID, name: 'Web', up: null, by: null, at: 1 }], members: [{ key: A, lid: ID, at: 1 }, { key: B, lid: ID, at: 1 }] })); w.set(1, WEB); w.say(A); w.say(B); w.say(D);
  ok(same(w.began, ['a', 'd']) && w.keeper.lineOf(w.T).join() === B && /the label "Web" are at work/.test(w.ask(B, 'peer-message', { hold: false }).detail), 'a number at a label binds those who stand there, and nobody else', [w.began, w.keeper.lineOf(w.T)]);
  w.set(2, WEB); await nap(15); ok(same(w.began, ['a', 'd', 'b']), 'a larger number lets the next one begin at once', w.began); w.stop();
  const x = await world(); x.set(1); x.say(A); x.say(B); x.say(D); x.set(null); await nap(15); ok(same(x.began, ['a', 'b', 'd']) && !x.keeper.lineOf(x.T).length, 'the number is taken back: all who wait go', x.began); x.stop();
  const y = await world(); y.set(1); y.say(A); y.say(B); y.say(D); y.tg.unbind(y.T, B, { by: 'person' }); await nap(20); ok(same(y.began, ['a', 'b']), 'whoever is taken out of the team waits for nobody there any more', y.began); const real = y.tg.isHeldUnread.bind(y.tg); y.tg.isHeldUnread = () => true; await y.done(A); const dark = y.began.length; y.tg.isHeldUnread = real; y.keeper.moved(); await nap(40); ok(dark === 2 && same(y.began, ['a', 'b', 'd']), 'while the Task Groups cannot be read nobody is called; as they are read the line goes on', [dark, y.began]); y.stop();
});

/** …over the one world of what is kept for a conversation (the real gate, ladder, groups, jobs) */
async function team(name, { at = clock(6, 9), n = 1, over = new Map(), ...o } = {}) {
  // (the line is there before anything that was kept asks for it, as in the hub: src/server/mounts-plugins-wiring.js)
  C.t = at; let H = null, tg = null; const posts = (c) => H.posts.filter((p) => p.to === c).length, run = (c) => posts(c) > (over.get(c) || 0), keeper = L.install(L.create({ tasks: () => tg, sessions: () => (H ? H.sessions : []), keyOf: (s) => (s.claudeSessionId ? 'claude:' + s.claudeSessionId : null), turnOf: (s) => (run(s.claudeSessionId) ? 'running' : 'idle'), steady: () => C.t, lookMs: 50 }));
  H = await hub(name, { convs: 4, ...o }); const d = path.join(H.dir, 'team'), lead = 'claude:c0ffee00-0000-4000-8000-0000000000aa'; fs.mkdirSync(d, { recursive: true }); tg = new TaskGroupManager({ dataDir: d, writer: H.writer }); let T = tg.teams()[0];
  if (!T) { T = tg.createTeam({ title: 'Harbour' }).id; tg.setTeamLead(T, lead); for (const c of H.cids) tg.bind(T, 'claude:' + c, { by: 'person' }); tg.writeLed(T, 'x', (led) => VAL.withValue(led, { at: 'team', k: 'many', place: 'you', v: n, by: null, set: 1 }, sameConversation)); }
  const quiet = async () => { for (let i = 0; i < 4; i++) { keeper.moved(); await sleep(3); await H.quiet(); await H.to(C.t + 1000); } }; return Object.assign(H, { T, tg, keeper, over, run, settles: quiet, ends: async (c) => { over.set(c, posts(c)); await quiet(); }, text: (c) => H.posts.filter((p) => p.to === c).map((p) => p.text).join('\n') });
}
await scene('⑤ what waits goes in', async () => {
  let H = await team('line'); const [a, b, c, d] = H.cids, peer = (to, t) => H.groups.sendToAgent({ from: d, to, text: t, wake: true }); const r1 = await peer(a, 'count the ships'); await H.settles(); const r2 = await peer(b, 'count the boats'), again = await peer(b, 'and the ropes'); const r3 = await peer(c, 'count the nets'); await H.settles();
  const why = ((r2.refused || [])[0] || {}).reason || J(r2); ok((r1.woke || []).length === 1 && /^as many of its team are at work as may be at the same time: kept/.test(why) && H.run(a) && !H.run(b) && !H.run(c), 'one may work: a message wakes the first, and whoever writes to the next ones reads that they wait for their turn and that the words are kept', [why, H.posts.map((p) => H.cids.indexOf(p.to))]);
  await H.to(C.t + 20 * MIN); const meanwhile = H.posts.length; await H.ends(a); const two = H.posts.map((p) => H.cids.indexOf(p.to)); ok(meanwhile === 1 && same(two, [0, 1]) && ['count the boats', 'and the ropes'].every((t) => H.text(b).split(t).length === 2), 'past every clock of theirs nobody begins; as the first is done the next one does, with all that came for it, each once, in one turn', [meanwhile, two, H.text(b).slice(0, 300)]);
  const over = H.over, dir = H.dir; H.keeper.stop(); H.dies(); C.t += MIN; H = await team('line', { dir, at: C.t, over: new Map([[a, 0], [b, 0]]) }); await H.settles(); ok(same(H.posts.map((p) => H.cids.indexOf(p.to)), [2]) && /count the nets/.test(H.text(c)), 'a start of the hub meanwhile: nobody works any more, and the one that waited begins, once', [H.posts.map((p) => H.cids.indexOf(p.to)), H.text(c).slice(0, 200)]); H.keeper.stop(); H.dies(); L.install(null);
});

await scene('⑥ who may set it, and what is told of it', async () => {
  const tree = LAB.treeOf({ lead: LEAD, members: [{ key: A, lid: 'web' }, { key: B, lid: 'look' }], labels: [{ id: 'web', name: 'Web', up: null, lead: A }, { id: 'look', name: 'Look', up: 'web', lead: B }], values: [{ at: 'label:web', k: 'many', place: 'team', v: 3, by: LEAD, set: 1 }] }, ALL, sameConversation), set = (by, at, v) => { const r = VAL.plan(tree, by, { at, k: 'many', v, now: 2 }); return r.ok ? 'set' : r.code; };
  ok(same([set(LEAD, 'team', 5), set('you', 'team', 'none'), set(A, 'label:look', 2), set(A, 'label:look', 4), set(A, 'label:look', 'none'), set(A, 'label:web', 2), set(D, 'team', 2), set('you', 'label:web', 9), set(LEAD, 'team', -1), set(LEAD, 'team', 2.5), set(LEAD, 'team', '3')], ['set', 'set', 'set', 'beyond', 'beyond', 'no_right', 'no_right', 'set', 'bad_args', 'bad_args', 'bad_args']), 'whoever leads shares out what it was given, a label\'s own number is the word of whoever leads above it, and nobody but the person goes beyond', [set(A, 'label:look', 4), set(A, 'label:web', 2)]);
  const w = await world(), V = VS.create({ tasks: () => w.tg }), r = await V.set(w.T, 'you', { values: { many: 3 } }), n = await V.set(w.T, 'you', { values: { many: 'none' } }); ok(r.ok && same(V.shownAt(w.T).team, [['many', 'no limit']]) && n.said[0].holds === 'none' && VAL.valueSaid('many', 3) === '3', 'it is shown at the layer it was set at', [V.shownAt(w.T), n]); w.stop();
  const PRESS = text('src/server/team-press.js'), CLI = text('data/bin/vibespace-team'); ok(/KNOWS = Object\.freeze\(\[[^\]]*'many'/.test(PRESS) && /many: 'text'/.test(CLI) && /many: 'text'/.test(text('src/routes/team-agent.js')), 'the page hears that the hub knows it, and a conversation that leads may say it');
});
for (const f of ends) { try { f(); } catch { } }
report('test-team-at-once');
process.exit(process.exitCode || 0);
