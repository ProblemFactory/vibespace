#!/usr/bin/env node
// test-team-key — THE TEAM'S WORK RIDES THE TEAM'S KEY, AND THAT KEY NOTHING ELSE (src/team-key.js, src/server/team-facts.js; row B-5418 M3, M5, M6; 主开发 r16006 / r16113, lane bl-design).
// The real automation engine over a real vault, the real grants, and the real Task Group store: a team T, its lead's place, its key; the lead's own older key; a key for the whole
// instance in another conversation's hand. Each law stands beside a copy without the one line it rests on, and the copy does what the law forbids.
//   ① an opening: which key it rides, with none named and with each named; the key taken back; the store held; the team put away or gone
//   ② a worker: whose key acts on it, whom the team's key does not reach, and what a person's or an agent's hand on its membership changes
//   ③ brought back: what a person ended is not, nor an end nobody can tell
//   ④ the words that are the person's, and the key itself: changed, given and taken by the team's own door alone
//   ⑤ who leads is asked again behind the judging of the limits · ⑥ a refusal of a team files no card and no notice
// Run: node scripts/test-team-key.mjs
import { scratch, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { keysWorld, onDisk } from './automation-keys-world.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const PURE = 'src/team-key.js', FACTS = 'src/server/team-facts.js', EF = 'src/server/automation-engine.js', OPS = 'src/server/conversation-ops.js', PROPOSE = 'src/server/end-proposals.js';
const TK = require('../' + PURE), TF = require('../' + FACTS), ENG = require('../' + EF), A = require('../src/automation-keys.js'), CO = require('../' + OPS), TL = require('../src/team-line.js'), CLI = require('../data/bin/vibespace-api'), { TaskGroupManager } = require('../src/task-groups.js');
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const TMP = scratch('team-key'); fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const MK = mutantCopies('team-key', REPO), without = (file, from, to, name) => MK.load(file, anchored(text(file), from, to, name), name);
/** the engine over a copy of the pure half that lacks one line */
const overPure = (from, to, name) => overBoth([[from, to]], name);
/** …or several: a law that rests on two guards */
const overBoth = (pairs, name) => without(EF, "require('../team-key.js')", `require(${JSON.stringify(MK.write(PURE, pairs.reduce((t, [from, to]) => anchored(t, from, to, name), text(PURE)), name))})`, `${name}-engine`);
const { mkWorld, caller } = keysWorld({ dir: TMP, now: Date.UTC(2026, 11, 23, 9, 0) });
const LIMITS = { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] };
// what a team's key holds beside its limits: the line its person confirmed (src/team-line.js); here one folder whose settings say nothing
const LINE = { agent: 'claude', how: 'read', folder: '/tmp', mode: 'default', layer: null, off: null, layers: [], own: [] }, OF_TEAM = { limits: { ...LIMITS, permissionModes: undefined }, plan: [LINE] };
const LEAD = 'c-lead', BOSS = 'c-boss', key = (id) => `claude:${id}`;

let made = 0;
/** one team at work. `lead`: which keys its lead holds beside the team's · `E`, `F`, `P`: the engine, the facts and the pure half this world runs on */
async function world({ E = ENG, F = TF, mine = true, realpath = null } = {}) {
  const w = await mkWorld(`w${++made}`), tg = new TaskGroupManager({ dataDir: path.join(w.dir, 'tg'), homeDir: path.join(w.dir, 'home') });
  const T = tg.create({ title: 'Harbour works' }).id, M = tg.makeLeadPlace(T).id, G = tg.create({ title: 'Another group' }).id;
  tg.setLead(M, key(LEAD)); tg.bind(G, key(LEAD)); tg.bind(G, key(BOSS));
  const opens = [], did = [], notices = [];
  let n = 0;
  const act = (verb) => async (args, ctx) => {
    if (verb === 'list') return { ok: true };
    const id = args.target || (args.targets || [])[0] || ctx.caller.conversationId, cid = id.replace(/^claude:/, '').replace(/^s-/, ''), v = ctx.reach({ conversationId: cid, webuiId: `s-${cid}` });
    if (!v.ok) return { ok: false, code: v.code, why: v.why, noticeName: id }; did.push(`${verb} ${id}`); return { ok: true };
  };
  const verbs = Object.fromEntries(['rename', 'end', 'resume', 'archive', 'status', 'propose', 'list', 'bind', 'pin'].map((v) => [`conversations.${v}`, act(v)]));
  verbs['conversations.open'] = async (args, ctx) => { const id = `w-${++n}`; opens.push({ id, key: ctx.keyId, task: args.task || null }); if (args.task) { try { tg.bind(args.task, key(id)); } catch { /* a group that is not there any more */ } } return { ok: true, sessionId: `s-${id}`, claudeSessionId: id, sessionKey: key(id) }; };
  const engine = E.create({ dataDir: w.dir, vault: w.vault, userTodos: w.userTodos, now: w.now, verbs, log: () => { }, attention: { useFailed: (x) => notices.push(x.code) }, teams: F.over(() => tg), openFacts: { teamLine: async (rows, agent, folder) => TL.planVerdict(rows, { ...LINE, agent, folder }), ...(realpath ? { realpathAsync: realpath } : {}) } });
  const mint = (name, more = {}) => { const r = engine.mint({ name, scopes: TK.TEAM_VERBS.slice(), limits: LIMITS, ...(more.team ? OF_TEAM : {}), ...more }); if (!r.ok) throw new Error(`mint ${name}: ${r.why}`); w.tick(1000); return r.key.id; };
  const need = (r, what) => { if (!r.ok) throw new Error(`${what}: ${r.code} ${r.why}`); return r; };
  // the lead's own key first: it is the older of the two, and the pick knows ages alone
  const own = mine ? mint('The lead\'s own') : null; if (own) need(engine.grant(own, [`session:${LEAD}`]), 'the own key');
  const all = mint('For everything here'); need(engine.grant(all, [`session:${BOSS}`], { reach: 'instance' }), 'the instance key');
  const team = mint('The team\'s', { team: T }); need(engine.grant(team, [`group:${M}`], { door: 'team' }), 'the team\'s key'); tg.setTeamKey(M, team);
  const by = (id) => caller({ conversationId: id, sessionKey: key(id), name: id, groups: tg.memberIds({ sessionKey: key(id) }) });
  const names = new Map([[own, 'own'], [all, 'all'], [team, 'team']]);
  /** one call → 'ok <the key it rode>[ into T]' | the refusal's code */
  const use = async (verb, args = {}, want = null, who = LEAD) => { const r = await engine.use({ caller: by(who), verb: `conversations.${verb}`, args, want }); if (!r.ok) return Object.assign(new String(r.code), { why: r.why || '' }); const o = verb === 'open' ? opens[opens.length - 1] : null; return `ok ${names.get(r.keyId)}${o ? (o.task === T ? ' into T' : o.task ? ` into ${o.task === G ? 'G' : '?'}` : '') : ''}`; };
  const open = async (args = {}, want = null, who = LEAD) => String(await use('open', { cwd: '/tmp', name: 'a job', ...args }, want, who));
  const last = () => opens[opens.length - 1].id;
  return { w, tg, T, M, G, engine, own, all, team, use, open, opens, last, did, notices, by, mint, names };
}
const list = async (rows) => { const out = []; for (const r of rows) out.push(String(await r())); return out; };

console.log('① an opening');
{
  const x = await world(), { T, G, own, team, open } = x;
  const how = await list([() => open(), () => open({}, team), () => open({ task: T }), () => open({ task: T }, team), () => open({}, own), () => open({ task: G }), () => open({ task: G }, team), () => open({ task: T }, own)]);
  ok(same(how, ['say_which', 'ok team into T', 'ok team into T', 'ok team into T', 'ok own', 'ok own into G', 'team_key_only', 'team_key_only']),
    'a lead that holds a key of its own beside the team\'s: with nothing named it is asked which, by both names; the team\'s key opens into the team and nowhere else, and the team is opened into by it alone', how);
  const why = (await x.use('open', { cwd: '/tmp', name: 'a job' })).why;
  ok(why.includes(`--task ${T} --key ${team}`) && why.includes(`--key ${own}`), 'the question writes both ways out', why);
  const alone = await world({ mine: false }), a = await list([() => alone.open(), () => alone.open({ task: alone.G }), () => alone.use('rename', { name: 'Another name' })]);
  ok(same(a, ['ok team into T', 'team_key_only', 'team_key_only']) && !(alone.w.userTodos.snapshot().open || []).length, 'a lead that holds the team\'s key alone: an opening with nothing named is a worker of the team; another group, and the lead itself, are not that key\'s matter, and the person is not asked for some other key', { a, cards: (alone.w.userTodos.snapshot().open || []).length });
  const others = await list([() => open({}, team, BOSS), () => open({ task: T }, null, BOSS), () => open({ task: T }, x.all, BOSS), () => open({ task: x.M }, null, BOSS), () => open({}, null, BOSS)]);
  ok(same(others, ['team_key', 'team_key_only', 'team_key_only', 'team_by_person_only', 'ok all']), 'who does not lead uses the team\'s key for nothing, and opens nobody into the team or into the lead\'s place, the whole instance in its key\'s reach or not', others);
  const E1 = overPure("if (more.length) return no('say_which'", "if (false) return no('say_which'", 'never-asks'), E2 = without(EF, 'run = !teams || (want', 'run = teams || (want', 'the-pick-alone');
  const r1 = await (await world({ E: E1 })).open(), y = await world({ E: E2 }), r2 = await list([() => y.open(), () => y.open({ task: y.T })]);
  ok(r1 === 'ok team into T' && same(r2, ['ok own', 'ok own into T']), 'RED (never asked): the lead\'s own work becomes a worker of the team. RED (the pick alone, which knows ages): the older key opens the lead\'s workers, and they are workers of no team', { r1, r2 });
}
{
  const x = await world(), { T, M, engine, team, open, use } = x; await open({}, team); const worker = x.last();
  if (!engine.revoke(team).ok) throw new Error('the revoke');
  const gone = await list([() => open(), () => open({ task: T }), () => open({}, team), () => use('end', { target: worker }), () => use('status', { target: worker })]);
  const says = (await use('open', { cwd: '/tmp', name: 'a job' })).why, plain = (await use('open', { cwd: '/tmp', name: 'a job', task: T })).why;
  ok(says.includes(`Work of your own outside the team: add --key ${x.own}`) && !/--key/.test(plain), '…and an opening that names nothing is told the way its own work goes on; one into the team is not', { says, plain });
  ok(same(gone, ['team_no_key', 'team_no_key', 'key_revoked', 'team_no_key', 'not_granted']), 'the team\'s key taken back: its lead\'s openings and ends do not slide onto the older key', gone);
  const red = await world({ E: overPure('if (!k) return none(leads, more);', 'if (!k) return pass(rest);', 'slides') }); red.engine.revoke(red.team);
  ok(await red.open() === 'ok own', 'RED (no key of the team, so any): the opening rides the lead\'s own key');
  const next = x.mint('The team\'s, anew', { team: T }); engine.grant(next, [`group:${M}`], { door: 'team' }); x.names.set(next, 'next');
  const again = await list([() => use('end', { target: worker }), () => open({ task: T })]);
  ok(same(again, ['ok next', 'ok next into T']), 'the next key of the team has the workers the former one opened', again);
  const old = await world({ E: without(EF, 'new Map(db.keys.filter((k) => k.team).map(', 'new Map(db.keys.filter((k) => k.team && !k.revokedAt).map(', 'its-own-alone') }); await old.open({}, old.team); const w1 = old.last(); old.engine.revoke(old.team); const n2 = old.mint('Anew', { team: old.T }); old.engine.grant(n2, [`group:${old.M}`], { door: 'team' });
  ok(String(await old.use('end', { target: w1 }, n2)) === 'team_key_only', 'RED (a key has its own openings alone): after a renewal the workers are nobody\'s');
  const two = engine.mint({ name: 'A second one', scopes: TK.TEAM_VERBS.slice(), ...OF_TEAM, team: T });
  ok(!two.ok && two.code === 'bad_args' && /has a key/.test(two.why), 'a team has one key at a time', two);
}
{
  const held = (tg) => { const was = tg._state; tg._state = { version: 1, tasks: {} }; tg._unread = { file: 'task-groups.json', code: 'EIO', why: 'EIO', at: Date.now() }; return () => { tg._unread = null; tg._state = was; }; };
  const tried = async (o) => { const x = await world(o); await x.open({}, x.team); const worker = x.last(), n = x.opens.length, free = held(x.tg), r = await list([() => x.open(), () => x.open({}, x.team), () => x.use('end', { target: worker }), () => x.open({}, null, BOSS)]); free(); return { r, more: x.opens.length - n, after: await x.open({}, x.team) }; };
  const now = await tried(), red = await tried({ F: without(FACTS, 'if (unread) return { unread, leads', 'if (false) return { unread, leads', 'held-is-none') });
  ok(now.r.every((c) => c === 'TASK_GROUPS_UNREAD') && now.more === 0 && now.after === 'ok team into T', 'while the Task Groups cannot be read nobody opens and nobody is ended: who leads is not known', now);
  ok(red.r[0] === 'ok own', 'RED (not read is no team): the lead\'s bare opening rides its own key', red);
  // …and nobody whom it is no matter to: an opening by a key it names, a target no key of a team opened, for one that holds a key for that
  const beside = async (o) => { const x = await world(o); await x.open({}, x.team); const worker = x.last(), free = held(x.tg), end = (target, who) => () => x.use('end', { target }, null, who), r = await list([() => x.open({}, x.own), end('c-nobodys', BOSS), end(worker, BOSS), end('c-nobodys', 'c-stranger'), () => x.open({ task: x.G }, x.own)]); free(); return [...r, (x.w.userTodos.snapshot().open || []).length]; };
  const bn = await beside(), br = await beside({ E: overPure('on.some((t) => maybeWorker(t))', 'false', 'nobody-may-be-one') }), U = 'TASK_GROUPS_UNREAD';
  ok(same(bn, ['ok own', 'ok all', U, U, U, 0]) && same(br, ['ok own', 'ok all', 'ok all', U, U, 0]), '…and holds up nobody else: an opening by a named key of no team and the end of a conversation no team\'s key opened go on; a worker, a group, and who holds no key for it wait, and nobody is asked for one (RED: a target a team\'s key opened is ended while nobody knows whose worker it is)', { bn, br });
  // the key of a team that is long gone holds nobody up
  const past = async (o) => { const x = await world(o); if (!x.engine.revoke(x.team).ok) throw new Error('the revoke'); const free = held(x.tg), r = [await x.open({}, null, BOSS)]; free(); return r; }, pn = await past({}), pr = await past({ E: overPure('!all.some((k) => k.team && !k.revokedAt)', '!all.some((k) => k.team)', 'any-key-that-was') });
  ok(same(pn, ['ok all']) && same(pr, ['TASK_GROUPS_UNREAD']), 'where no team has a key any more, who asks for nothing of a team is not held up by the list (RED: a key that was revoked counts, and every opening of this VibeSpace waits)', { pn, pr });
  const rests = async (o) => { const x = await world(o); await x.open({}, x.team); const worker = x.last(); x.tg.update(x.T, { archived: true }); x.why = (await x.use('open', { cwd: '/tmp', name: 'a job' })).why; const put = await list([() => x.open({}, x.team), () => x.open(), () => x.use('end', { target: worker }), () => x.use('resume', { target: worker }), () => x.open({}, x.own)]); delete x.tg._state.tasks[x.T]; return Object.assign([...put, await x.open({}, x.team)], { why: x.why }); };
  const st = await rests(), stRed = await rests({ E: overPure('const st = teams.state(T);', "const st = 'stands';", 'never-rests') });
  ok(same(st, ['team_resting', 'say_which', 'team_resting', 'team_resting', 'ok own', 'team_gone']) && /put away/.test(st.why) && !/--task/.test(st.why) && /--key/.test(st.why), 'a team put away: its key opens, ends and brings back nobody, and its lead\'s own work goes on, which is the one way the question names then; a team that is not there any more: its key does nothing', st);
  ok(same(stRed, ['team_key', 'say_which', 'team_key', 'team_key', 'ok own', 'team_key']), 'RED (what the team is by now is not asked): refused still, for the right of a lead\'s place that is put away counts for nobody, but its lead is told that it leads no more, which is not so', stRed);
}

console.log('② a worker');
{
  const x = await world(), { T, tg, open, use, own, all, team } = x; await open({}, team); const worker = x.last(); await open({}, own); const mine = x.last(); await open({}, null, BOSS); const theirs = x.last();
  const acts = await list([() => use('rename', { target: worker, name: 'n' }), () => use('end', { target: worker }), () => use('end', { target: key(worker) }), () => use('end', { target: `s-${worker}` }), () => use('propose', { targets: [worker], why: 'done' }), () => use('end', { target: worker }, team)]);
  ok(acts.every((c) => c === 'ok team'), 'its lead acts on a worker with the team\'s key though it names none and its own key is older: by the conversation\'s id, its full name or its window', acts);
  const others = await list([() => use('end', { target: worker }, own), () => use('end', { target: worker }, null, BOSS), () => use('archive', { target: worker }, all, BOSS), () => use('status', { target: worker }, null, BOSS), () => use('end', { target: worker }, team, BOSS), () => use('propose', { targets: [worker], why: 'done' }, null, BOSS)]);
  ok(same(others, ['team_worker', 'team_worker', 'team_worker', 'ok all', 'team_key', 'team_worker']), 'no other key ends, archives or proposes to end it, one for the whole instance neither; that one may look at it', others);
  const why = (await use('end', { target: worker }, null, BOSS)).why;
  ok(why.includes(`"The team's" (${team})`) && why.includes('The person can') && !why.includes('Harbour works'), 'the refusal names the key and the open way, and a stranger to the team is not told its name', why);
  // what no lead does with a worker: the way out is the person's, and no other verb or key is named for it
  const never = [await use('bind', { target: worker, task: x.G }), await use('pin', { target: worker, member: 'm-1' }), await use('bind', { target: worker, task: x.G }, team)], stranger = await use('end', { target: worker }, null, 'c-nobody');
  ok(same(never.slice(0, 2).map(String), ['team_worker', 'team_worker']) && never.slice(0, 2).every((r) => /only the person can, from its card/.test(r.why) && !/--key|--task/.test(r.why)) && !String(never[2]).startsWith('ok') && String(stranger) === 'team_worker', 'moving a worker to another group and pinning it are the person\'s: said so, and no key is named that would not do it either', never.map((r) => [String(r), r.why]));
  const reach = await list([() => use('end', { target: mine }), () => use('end', { target: mine }, team), () => use('end', { target: theirs }, team), () => use('end', { target: LEAD }, team), () => use('rename', { name: 'n' }, team), () => use('end', { target: theirs })]);
  ok(same(reach, ['ok own', 'team_key_only', 'team_key_only', 'team_key_only', 'team_key_only', 'not_granted']), 'the team\'s key reaches nobody it did not open: not its lead\'s other conversations, not the lead itself; those ride the lead\'s own key', reach);
  const looks = await list([() => use('list', {}), () => use('list', {}, team), () => use('status', { target: worker }), () => use('status', { target: mine })]);
  ok(same(looks, ['ok own', 'ok team', 'ok team', 'ok own']), 'looking goes by each key\'s own reach', looks);
  const lists = async (want, who = LEAD) => { const r = await x.engine.use({ caller: x.by(who), verb: 'conversations.list', args: {}, want }); return r.ok ? r.result.beyondWhy || null : r.code; }, note = [await lists(own), await lists(team), await lists(null, BOSS)];
  x.tg.update(T, { archived: true }); note.push(await lists(own)); x.tg.update(T, { archived: false });
  ok(note[0] && note[0].includes(`--key ${team}`) && note.slice(1).every((n) => n === null), 'a lead that lists with its own key is told which key lists its workers; of a team put away it is not, for that key does nothing then', note);
  {
    const held = async (team) => { const sess = { claudeSessionId: worker, backendSessionId: worker, backend: 'claude', name: 'A worker', mode: 'chat' }, asked = { caller: x.by(BOSS), keyId: all, team, reach: () => TK.reachOfTeam({ key: { team, name: 'k' }, worker: { team: T, key: null } }) };
      const verbs = CO.automationVerbs({ activeSessions: new Map([[`s-${worker}`, sess]]), browsers: { rows: () => [{ id: 'br-1', name: 'Work', kind: 'named', holders: [{ sessionId: `s-${worker}`, turn: 'idle' }] }], stop: async () => ({ ok: true }) } }); const r = await verbs['browsers.stop']({ id: 'br-1' }, asked); return r.code; };
    ok(await held(null) === 'team_worker' && await held(T) !== 'team_worker', 'nor does another key stop the browser a worker holds: said by the same name');
  }
  // the reds: each guard out, by itself
  const run = async (o, f) => { const y = await world(o); await y.open({}, y.team); const w = y.last(); return f(y, w); };
  const r1 = await run({ E: overBoth([['if (T && !looks) {', 'if (false) {'], ['return !worker || self || LOOKS.includes(verb) ? null : workerNo(', 'return null && workerNo(']], 'a-worker-is-anybody') }, (y, w) => list([() => y.use('end', { target: w }, null, BOSS)]));
  const r2 = await run({ E: overPure('if (key.team) return worker && worker.team === key.team', 'if (false) return worker && worker.team === key.team', 'the-key-reaches-its-holder') }, (y) => list([() => y.use('end', { target: LEAD }, y.team)]));
  const r3 = await run({ E: overBoth([['if (T && !looks) {', 'if (false) {'], ['if (T && T === leads && theirs.every((x) => x === leads)) {', 'if (false) {']], 'the-older-key-first') }, (y, w) => list([() => y.use('end', { target: w })]));
  ok(same([r1, r2, r3], [['ok all'], ['ok team'], ['team_worker']]), 'RED, what each rests on taken out: the instance\'s key ends the worker; the team\'s key ends its own lead; the lead\'s older key is taken for its worker, and refused', { r1, r2, r3 });

  // by its window: the conversation in it is the worker
  const rw = await run({ E: without(EF, '(cid && say({ conversationId: cid, webuiId: wid })) || ', '', 'the-window-alone') }, (y, w) => list([() => y.use('end', { target: `s-${w}` }), () => y.use('end', { target: w })]));
  ok(same(rw, ['team_worker', 'ok team']), 'RED (a window is asked for itself, not for the conversation in it): its own lead is told that only the lead ends it', rw);

  // whose hand took it out
  const out = async (who, o) => run(o, async (y, w) => { y.tg.unbind(y.T, key(w), { by: who }); const a = await list([() => y.use('end', { target: w }), () => y.use('end', { target: w }, y.team), () => y.use('end', { target: w }, null, BOSS)]); y.tg.bind(y.T, key(w), { by: 'person' }); return [...a, String(await y.use('end', { target: w }))]; });
  const byPerson = await out('person'), byAgent = await out('agent'), red = await out('person', { E: without(EF, 'if (!team || teams.tookOut(team, t)) return null;', 'if (!team) return null;', 'a-hand-that-counts-for-nothing') });
  ok(same(byPerson, ['not_granted', 'team_key_only', 'ok all', 'ok team']), 'a person took it out of the team: it is no worker, so the team\'s key does not reach it and another key does; a person puts it back, and it is one again', byPerson);
  ok(same(byAgent, ['ok team', 'ok team', 'team_worker', 'ok team']), 'an agent took it out: it stays the worker its lead opened', byAgent);
  ok(red[1] === 'ok team' && red[2] === 'team_worker', 'RED (the mark is not asked): the key still ends what a person took out', red);
  // a worker that led the team, and leads no more
  const up = (o) => run(o, async (y, w) => { const is = () => y.engine.workerOf(key(w)); y.tg.unbind(y.T, key(w), { by: 'person' }); y.tg.setLead(y.M, key(w), { isWorker: is }); const at = is(); y.tg.setLead(y.M, key(LEAD)); return [at, is(), ...await list([() => y.use('end', { target: w }), () => y.use('end', { target: w }, y.team)])]; });
  const led = await up({}), ledRed = await up({ F: without(FACTS, " || (!!M && tk.leftBy(M, names) === 'person') || (!!lead && names.some((n) => !!n && (n === lead || n === conversationOf(lead))))", '', 'its-own-list-alone') });
  ok(same(led, [null, null, 'not_granted', 'team_key_only']), 'taken out of the team by the person and then named its lead: it is no worker while it leads, nor after, and the key does not reach it', led);
  ok(ledRed[0] !== null && ledRed[3] === 'ok team', 'RED (the team\'s own list is asked alone): naming it put it back there, so the lead that follows ends the one before', ledRed);
  const refused = await (async () => { try { tg.setLead(x.M, key(worker), { isWorker: (k) => x.engine.workerOf(k) === T }); return 'made'; } catch (e) { return e.code; } })();
  ok(refused === 'is_worker' && x.engine.workerOf(key(mine)) === null && x.engine.workerOf(key(LEAD)) === null, 'the store asks the same question before a worker is made the lead', refused);
}

console.log('③ brought back');
{
  const { ENDED_REASON, BY_ITSELF_REASON } = require('../src/delivery-wake.js'), RL = require('../src/resume-line.js'), row = RL.harnessRowOf(require('../src/backend-caps.js').capsOf('claude')), BASE = { goal: 'none', queue: 0, timerMark: null, mode: 'chat', cwd: '/tmp', hostId: null, kept: true, stoppedAt: 5 };
  const ends = {
    person: { ...BASE, stopReason: ENDED_REASON, endedBy: { kind: 'person' } }, agent: { ...BASE, stopReason: ENDED_REASON, endedBy: { kind: 'agent', actorId: 'automation:ak-1' } }, nobody: { ...BASE, stopReason: ENDED_REASON }, restart: { ...BASE },
    crashed: { ...BASE, stopReason: BY_ITSELF_REASON, byItself: { by: 'itself', at: 5, signal: 'SIGKILL' } }, left: { ...BASE, mode: 'terminal', stopReason: BY_ITSELF_REASON, byItself: { by: 'itself', at: 5, code: 0 } }, fell: { ...BASE, mode: 'terminal', stopReason: BY_ITSELF_REASON, byItself: { by: 'itself', at: 5, code: 1 } }, norecord: { ...BASE, kept: false }, unread: null,
  };
  const asked = async (Mod, team) => { const out = {}; for (const [name, facts] of Object.entries(ends)) {
    const verbs = Mod.automationVerbs({ activeSessions: new Map(), resumeLine: { submit: () => ({ ok: true, position: 1, count: 1 }) }, resumeFactsOf: async () => { if (facts === null) throw new Error('EIO'); return facts; }, isArchived: () => false, resumeRowOf: () => row, listedRow: async () => ({ answered: true, row: { cwd: '/tmp' } }), savedModeOf: () => null, deadOf: () => ({ conversationId: 'c-1', sessionKey: key('c-1'), name: 'A worker', groups: [] }) });
    const r = await verbs['conversations.resume']({ target: 'c-1' }, { keyId: 'ak-1', team, caller: caller(), reach: () => ({ ok: true, by: 'opener' }), reopenMode: async () => ({ ok: true, mode: 'default' }) }); out[name] = r.ok ? 'back' : r.code; } return out; };
  const byTeam = await asked(CO, 'T-1'), byOther = await asked(CO, null), red = await asked(without(OPS, 'const byPerson = (f) => (ctx.team ? require(', 'const byPerson = (f) => (false ? require(', 'whoever-ended-it'), 'T-1');
  const NO = 'ended_by_person';
  ok(['person', 'nobody', 'left', 'norecord', 'unread'].every((n) => byTeam[n] === NO) && ['agent', 'restart', 'crashed', 'fell'].every((n) => byTeam[n] !== NO) && byTeam.agent === 'back' && byTeam.crashed === 'back',
    'a team\'s key brings back what an agent ended, what fell over and what a restart stopped; what a person ended stays ended, and so does what nobody can tell: no record, one not read, a terminal whose program ended well', byTeam);
  ok(byOther.person !== NO && Object.values(red).every((c) => c !== NO), 'CONTROL: another key is not asked this. RED (not asked): the worker a person ended runs again', { byOther, red });
}

console.log('④ the person\'s words, and the key itself');
{
  const words = async (o) => { const x = await world(o); await x.open({}, x.team); const w = x.last(); return { x, w, r: await list([() => x.open({ effort: 'high' }, x.team), () => x.open({ permission: 'default' }, x.team), () => x.open({ permission: 'default' }, x.own), () => x.use('archive', { target: w, resolveAsks: true }), () => x.use('archive', { target: w, force: true }), () => x.use('archive', { target: w }), () => x.use('end', { target: w, force: true })]) }; };
  const { x, r } = await words(), red = (await words({ E: overPure('BY_PERSON.find((', '[].find((', 'any-word') })).r;
  ok(same(r, ['effort_by_person', 'permission_by_person', 'ok own', 'asks_by_person', 'force_not_yours', 'ok team', 'ok team']), 'an opening of the team names no effort and no permission mode, and an archive answers nobody\'s open question and ends nothing by force: each by its own word', r);
  ok(red.slice(0, 2).every((c) => c === 'ok team into T') && red[3] === 'ok team' && red[4] === 'ok team', 'RED (no word is looked at): each goes through', red);
  // the limits as they are told: no «none» where the line says the mode
  const out = await x.engine.use({ caller: x.by(LEAD), verb: 'conversations.open', args: { cwd: '/etc', name: 'a job' }, want: x.team }), mine = x.engine.keysFor(x.by(LEAD)), said = [out.limits, mine.find((k) => k.team).limits].map((l) => CLI.limitsWords(l)), others = CLI.limitsWords(mine.find((k) => !k.team).limits);
  ok(out.code === 'cwd_outside_roots' && said.every((s) => /permission modes as the person confirmed for each folder/.test(s)) && /permission modes default/.test(others), 'a refusal and the list of the keys tell the limits of a team\'s key without a list of permission modes, which it has not', { code: out.code, said, others });
  const doors = (y, door) => { const gid = JSON.parse(fs.readFileSync(onDisk(path.join(y.w.dir, A.STORE_FILE)), 'utf8')).grants.find((z) => z.keyId === y.team).id, seen = y.engine.list().keys.find((k) => k.id === y.team), o = { ...(door ? { door } : {}), base: seen.stamp }, ofGrant = () => ({ ...o, base: y.engine.list().keys.find((k) => k.id === y.team).grants.find((g) => g.id === gid).stamp }), code = (z) => (z.ok ? 'done' : z.code);
    return [code(y.engine.edit(y.team, { scopes: [...TK.TEAM_VERBS, 'conversations.bind'] }, o)), code(y.engine.edit(y.team, { limits: { ...LIMITS, modes: ['chat', 'terminal'] } }, o)), code(y.engine.grant(y.team, [`session:${BOSS}`], o)), code(y.engine.setReach(gid, 'instance', ofGrant())), code(y.engine.setExcept(gid, { except: [] }, o)), code(y.engine.setOnly(gid, true, ofGrant())), code(y.engine.ungrant(gid, o))]; };
  const plain = doors(x), other = doors(await world(), 'team'), loose = doors(await world({ E: without(EF, "if (k && k.team) return named('team_key'", "if (false) return named('team_key'", 'anybody-changes-it') }));
  ok(plain.length === 7 && plain.every((c) => c === 'team_key'), 'what a team\'s key may do and who holds it is changed by the team\'s door alone, whichever window asks', plain);
  ok(other.every((c) => c !== 'team_key') && other[0] === 'done' && loose[0] === 'done' && loose[2] === 'done', 'CONTROL: that door does. RED (not asked): the key\'s ordinary window widens it and gives it to somebody else', { other, loose });
  const give = (y) => { const z = y.engine.grant(y.all, [`group:${y.M}`]); return z.ok ? 'done' : z.code; }, z = await world();
  ok(give(z) === 'team_by_person_only' && z.engine.grant(z.all, [`group:${z.T}`]).ok === true, 'the lead\'s place takes no second key: that is given to the team\'s own group, or to who leads');
  const redGive = await world({ E: without(EF, "return facts.some((f) => f.group && f.group.lead) ?", 'return false ?', 'any-key-to-the-lead') });
  ok(give(redGive) === 'done' && z.engine.revoke(z.team).ok === true, 'RED (not asked): every later lead inherits it. And a person may take the team\'s key back in any window');
}

console.log('⑤ who leads, asked again');
{
  // the limits are judged over the folder's real path, which is awaited: the person names another lead in that moment
  const swap = async (E) => { let go = null, began = null; const at = new Promise((r) => { began = r; }), x = await world({ E, realpath: (p) => (go ? Promise.resolve(p) : new Promise((r) => { go = () => r(p); began(); })) }), n = x.opens.length, p = x.open({}, x.team); await at; x.tg.setLead(x.M, key('c-next')); go(); return { r: await p, more: x.opens.length - n }; };
  const now = await swap(ENG), red = await swap(without(EF, 'if (key.team) { const again = TK.runningFor(', 'if (false) { const again = TK.runningFor(', 'asked-once'));
  ok(same(now, { r: 'team_key', more: 0 }), 'another lead is named while the opening is being judged: nothing is opened', now);
  ok(red.r === 'ok team into T' && red.more === 1, 'RED (asked once, before): the former lead opens one more', red);
}

console.log('⑥ no card, no notice');
{
  const cards = (x) => (x.w.userTodos.snapshot().open || []).length, noise = async (E) => { const x = await world({ E }); await x.open({}, x.team); const w = x.last(); await list([() => x.open(), () => x.open({ task: x.T }, null, BOSS), () => x.open({}, x.team, BOSS), () => x.use('end', { target: w }, null, BOSS), () => x.open({ effort: 'high' }, x.team), () => x.open({ task: x.G }, x.team)]); return { notices: x.notices, cards: cards(x) }; };
  const now = await noise(ENG), red = await noise(without(EF, '!TK.TEAM_CODES.includes(r.code) && ', '', 'every-refusal-told'));
  ok(same(now, { notices: [], cards: 0 }), 'a refusal of a team files nothing for the person: no grant would cure it', now);
  ok(red.notices.length === 6, 'RED (told like any refusal): a notice for each', red);
  // who the store says leads, whose groups do not say so (they were read a moment apart): refused, never asked of the person
  const card = async (E, ask = (x) => ({ caller: { ...x.by(LEAD), groups: [] }, verb: 'conversations.open', args: { cwd: '/tmp', name: 'a job' }, want: x.team })) => { const x = await world({ E }); await x.open({}, x.team); const ac = new AbortController(), p = x.engine.use({ ...ask(x), signal: ac.signal }); let r = null; p.then((v) => { r = v; }); for (let i = 0; i < 4000 && !r && !cards(x); i++) await new Promise((z) => setTimeout(z, 1)); const n = cards(x); ac.abort(); await p; return { code: r.code, cards: n }; };
  const c = await card(ENG), cRed = await card(without(EF, "if (key.team && !verdict.ok && (verdict.code === 'not_granted'", "if (false && !verdict.ok && (verdict.code === 'not_granted'", 'a-first-use'));
  ok(same(c, { code: 'team_key', cards: 0 }) && cRed.cards === 1, 'nor is the person asked to let somebody use a team\'s key once (RED: the first-use card)', { c, cRed });
  // a conversation nobody gave a key, at a worker: no yes of the person would let it end one, so none is asked for
  const end = (x) => ({ caller: x.by('c-nobody'), verb: 'conversations.end', args: { target: x.last() }, want: x.all }), e = await card(ENG, end), eRed = await card(overPure('if (T && !looks) {', 'if (false) {', 'at-the-target-alone'), end);
  ok(same(e, { code: 'team_worker', cards: 0 }) && eRed.cards === 1, 'who holds no key and would end a worker is told whose it is, with no card (RED: said at the target alone, behind a card whose yes ends nobody)', { e, eRed });
  // …nor where its team has no key any more: whom it opened is its worker still
  const late = (x) => { if (!x.engine.revoke(x.team).ok) throw new Error('the revoke'); return end(x); }, g = await card(ENG, late), gRed = await card(overPure('&& !(on.length && !looks && all.some((k) => k.team))) return pass(all);', ') return pass(all);', 'no-key-no-team'), late);
  ok(same(g, { code: 'team_worker', cards: 0 }) && gRed.cards === 1, 'the same where the team\'s key has been revoked (RED: no live key, so no team is asked for, and the person is asked for a yes that ends nobody)', { g, gRed });
  // a proposal that names a worker beside another conversation
  const propose = async (Mod) => { const x = await world(), file = Mod.create({ userTodos: x.w.userTodos, deliver: () => { }, endConversation: async () => ({ ok: true }), listFacts: { list: async () => ({ conversations: ['c-a', 'c-w'].map((id) => ({ key: key(id), id: `s-${id}`, groups: [] })) }) } });
    const r = await file.propose({ targets: ['c-a', 'c-w'], why: 'done' }, { caller: x.by(BOSS), reach: (t) => TK.reachOfTeam({ key: { team: null, name: 'k' }, worker: t.conversationId === 'c-w' ? { team: x.T, key: null } : null, verb: 'conversations.propose' }) || { ok: true, by: 'instance' } }); return { code: r.code || 'filed', of: r.targets, says: /only the team's lead/.test(r.why || ''), cards: cards(x) }; };
  const pp = await propose(require('../' + PROPOSE)), ppRed = await propose(without(PROPOSE, "if (v && v.code === 'team_worker') {", 'if (false) {', 'like-any-out-of-reach'));
  ok(same(pp, { code: 'team_worker', of: ['c-w'], says: true, cards: 0 }) && ppRed.code === 'not_visible', 'a proposal that names a worker among others files nothing and says whose it is (RED: «outside what your key reaches»)', { pp, ppRed });
  const W = require('../src/routes/automation.js').WORDS;
  ok(TK.TEAM_CODES.every((k) => A.CODES[k] >= 403 && A.CODES[k] < 500 && typeof W[k] === 'string') && TK.TEAM_VERBS.every((v) => A.VERBS.includes(v)), 'every word a team refuses with has its status and its sentence, and every verb of the key is one of the table');
}
report();
