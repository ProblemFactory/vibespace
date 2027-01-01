#!/usr/bin/env node
// test-team-press — WHAT THE PERSON DOES WITH A TEAM (row B-5418, 主开发 r18278 / r18288, lane bl-design; src/server/team-press.js, its doors src/routes/teams.js).
// In this process, the product's own: the Task Group store on a disk of its own, the create (src/ws-create.js) with a stand-in program, the pass that settles a window's id (src/server/conversation-ops.js).
//   ① made with a conversation that runs, in one turn · ② made with a new one: whole once its window stands, gone where it never does · ③ a lead whose window ends before its first message leads nobody
//   ④ what was never made whole goes · ⑤ the limits are saved over the ones the page read · ⑥ who leads is changed over the one the page showed · ⑦ the doors are the person's · ⑧ how the hub is wired
// Run: node scripts/test-team-press.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J, tick } from './layout-dup-world.mjs';
import { runWorld, quiet } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const say = console.log.bind(console), cry = console.error.bind(console), { ok, report } = checker({ log: say, err: cry }), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('tpress-home');
delete process.env.CODEX_HOME; delete process.env.CLAUDE_CONFIG_DIR;
const PF = 'src/server/team-press.js', RF = 'src/routes/teams.js', OF = 'src/server/conversation-ops.js', CF = 'src/ws-create.js', WF = 'src/server/mounts-plugins-wiring.js';
const TP = at(PF), TR = at('src/team-record.js'), OPS = at(OF), LOCK = at('src/claude-lock-capture.js'), { TaskGroupManager } = at('src/task-groups.js'), { capsOf } = at('src/backend-caps.js'), H = at('src/harnesses/index.js');
const M = mutantCopies('team-press', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const W = runWorld('tpress'), ROOT = fs.realpathSync(scratchDir('tpress-proj')), codeOf = (r) => (r && r.ok ? 'done' : (r && r.code) || 'no answer');
const chat = (id, more = {}) => ({ backend: 'claude', mode: 'chat', claudeSessionId: id, backendSessionId: id, name: id, cwd: ROOT, clients: new Map(), createdAt: 1, ...more });

let made = 0;
/** ONE HUB: two chats that run, `c-one` and `c-two`. `P`, `O`, `C`: a changed copy of the press, the verbs, the create */
function hub({ P = TP, O = OPS, C = at(CF), now = Date.now, wider = undefined, tighten = undefined, picked = undefined, accountOf = undefined } = {}) {
  const dir = scratchDir(`tpress-${++made}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), active = new Map([['w-1', chat('c-one')], ['w-2', chat('c-two')]]), stub = () => { };
  const keyOf = (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : null; }, deps = { activeSessions: active, tasks: tg, WS_OPEN: 1, getSessionKey: keyOf, keepStart: stub, keepBegun: stub }, ops = O.opsOver(() => deps);
  const press = P.create({ tasks: () => tg, sessions: () => active, keyOf, copyWaits: LOCK.liveForkPending, program: (a) => ({ caps: capsOf(a), told: H.has(a) && !!H.get(a).inject }), bindWindow: (key, T) => ops.bindConversation({ sessionKey: key }, T, { kind: 'human', actBy: null }), now, wider, tighten, picked, accountOf, programs: () => H.chatHarnessIds(), lastWindow: (key) => { const i = key.indexOf(':'); return O.lastChatOf(active, key.slice(0, i), '', key.slice(i + 1)); } });
  const maker = W.creator(active, C);
  /** …and of the next start of VibeSpace, over the same store */
  const later = (P2 = P) => P2.create({ tasks: () => tg, sessions: () => active, keyOf, copyWaits: LOCK.liveForkPending, program: (a) => ({ caps: capsOf(a), told: true }), now: () => Date.now() + 1000 });
  const x = { dir, tg, active, ops, press, later, led: (T) => tg.ledOf(T), on: (T) => tg.get(T).sessions, groups: () => tg.list().map((t) => t.title),
    /** a page's create, by the real one → { answer, id, s }: the last thing the page heard, and the window */
    start: async (frame, person = true) => { OPS.provide({ teamPress: press, ...deps }); const sent = [], had = new Set(active.keys()); await quiet(() => maker.handle({ readyState: 1, _personPage: person, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', backend: 'claude', mode: 'chat', cwd: ROOT, reqId: 'r1', ...frame })); const id = [...active.keys()].find((k) => !had.has(k)) || null; return { answer: sent.find((m) => m.type === 'created' || m.type === 'error') || null, id, s: active.get(id) || null }; },
    /** its first message went out: the conversation has an id of its own */
    begins: async (id, cid) => { Object.assign(active.get(id), { claudeSessionId: cid, backendSessionId: cid, _begunId: cid }); await x.settle(); },
    /** the window ends, as every end does it */
    ends: async (id) => { await quiet(async () => { O.noteRun(active, id, active.get(id)); active.delete(id); }); await x.settle(); },
    settle: async () => { await quiet(async () => { ops.settleBirthGroups(); await tick(0); }); } };
  return x;
}
const go = (fn) => quiet(fn);

say('① made with a conversation that runs');
{
  const x = hub(), P = x.tg.create({ title: 'Everything' }).id, r = await go(() => x.press.make({ title: ' Harbour works ', objective: 'the harbour page', parents: [P], limits: { most: 3, agents: { codex: { on: false } } }, lead: 'claude:c-one' })), T = r.team, led = T && x.led(T);
  ok(r.ok && !r.notOnDisk && r.lead === 'claude:c-one' && led.lead === 'claude:c-one' && !led.making && same(x.on(T), ['claude:c-one']) && led.limits.most === 3 && led.limits.agents.codex.on === false, 'the group stands with its limits, its lead is on its list, and it is whole', { r, led });
  ok(x.tg.get(T).title === 'Harbour works' && x.tg.get(T).objective === 'the harbour page' && same(x.tg.get(T).parents, [P]), 'its name, what it is about and where it belongs are the group\'s own', x.tg.get(T));
  ok(JSON.parse(fs.readFileSync(path.join(x.dir, 'task-groups.json'), 'utf8')).tasks[T].led.lead === 'claude:c-one', 'the answer comes once it is on the disk');
  const n = x.groups().length, no = async (body) => codeOf(await go(() => x.press.make({ title: 'Another', ...body })));
  x.active.set('w-far', chat('c-far', { host: 'pi' })); x.active.set('w-copy', chat('c-one', { _forkRequested: true, _forkSourceId: 'c-one' })); x.active.set('w-sh', chat(null, { backend: 'shell', mode: 'terminal' })); x.active.set('w-cx', chat('c-cx', { backend: 'codex', mode: 'terminal' })); x.active.set('w-term', chat('c-term', { mode: 'terminal' }));
  const table = { 'no name': [await no({ title: '  ' }), 'title_missing'], 'a limit there is not': [await no({ limits: { turns: 5 } }), 'bad_args'], 'a parent that is not there': [await no({ parents: ['T-none'] }), 'unknown_parent'], 'a team as its parent': [await no({ parents: [T] }), 'team_no_parent'], 'a lead that does not run': [await no({ lead: 'claude:c-none' }), 'cannot_lead'],
    'one on another machine': [await no({ lead: 'claude:c-far' }), 'cannot_lead'], 'a shell': [await no({ lead: 'webui:w-sh' }), 'cannot_lead'], 'a copy that waits for its first message': [await no({ lead: 'webui:w-copy' }), 'cannot_lead'], 'Codex in a terminal': [await no({ lead: 'codex:c-cx' }), 'cannot_lead'], 'Claude in a terminal': [await no({ lead: 'claude:c-term' }), 'cannot_lead'], 'one that is of a team': [await no({ lead: 'claude:c-one' }), 'in_other_team'] };
  ok(Object.values(table).every(([g, w]) => g === w) && x.groups().length === n, 'each is refused by its own name, and no group is left behind', { odd: Object.fromEntries(Object.entries(table).filter(([, [g, w]]) => g !== w)), groups: x.groups() });
  // …words past the bound of a Task Group (r19123): refused by the store, and the page says by how much, in the person's language
  const { teamNo } = await import(`file://${path.join(REPO, 'src/lib/team-words.js')}`), name = await go(() => x.press.make({ title: 'n'.repeat(130) })), about = await go(() => x.press.make({ title: 'Another', objective: 'o'.repeat(20003) }));
  ok(!name.ok && name.code === 'too_long' && name.field === 'title' && about.code === 'too_long' && about.field === 'objective' && teamNo(name).startsWith('Too long by 10: at most 120 characters') && teamNo(about).startsWith('Too long by 3: at most 20000 characters') && x.groups().length === n, 'a name, or what the team is about, past its bound: refused, said by how much, and no group is left behind', { name, about, said: [teamNo(name), teamNo(about)] });
  const mute = await go(() => hub({ P: without(PF, ", ...(e.code === 'too_long' ? { field: e.field, max: e.max, chars: e.chars } : {})", '', 'the-bound-is-not-handed-on') }).press.make({ title: 'n'.repeat(130) }));
  ok(mute.code === 'too_long' && !/ 10:| 120 /.test(teamNo(mute)), 'RED (the bound is not handed on): the page cannot say by how much', { mute, said: teamNo(mute) });
  const who = await x.press.leaders(), by = Object.fromEntries((who.leaders || []).map((l) => [l.key, l.reason || 'may'])), here = Object.fromEntries((await x.press.leaders(T)).leaders.map((l) => [l.key, l.reason || 'may']));
  ok(by['claude:c-one'] === 'in_other_team' && by['claude:c-two'] === 'may' && by['claude:c-far'] === 'elsewhere' && by['codex:c-cx'] === 'in_terminal' && by['claude:c-term'] === 'in_terminal' && here['claude:c-one'] === 'may' && !('webui:w-sh' in by), 'the page draws the same: who may lead, and why another may not', { by, here });
  const loose = hub({ P: without(PF, "mode !== 'chat' ? 'in_terminal' : ", '', 'whoever-hears-leads') }); loose.active.set('w-term', chat('c-term', { mode: 'terminal' })); const led1 = await go(() => loose.press.make({ title: 'Harbour', lead: 'claude:c-term' })), put1 = await go(() => x.press.lead(T, { lead: 'claude:c-term', from: 'claude:c-one' }));
  ok(led1.ok && put1.code === 'cannot_lead' && put1.reason === 'in_terminal' && x.led(T).lead === 'claude:c-one', 'only a chat leads, a team that stands too: the mode of a terminal is changed by a key that the hub never hears of. RED (whoever takes a message may): its members are held to the mode it was started in', { led1, put1 });
  /** a chat that was started in that team and has no id yet: no list has it, its start owes it to the team */
  const owed = async (P) => { const h = hub({ P }), t = (await go(() => h.press.make({ title: 'Quay', lead: 'claude:c-one' }))).team, a = await h.start({ taskIds: [t] }), b = await go(() => h.press.make({ title: 'Pier', lead: `webui:${a.id}` })); return { on: h.on(t).length, code: codeOf(b), team: b.teamId === t, page: ((await h.press.leaders()).leaders.find((l) => l.sessionId === a.id) || {}).reason || 'may', there: codeOf(await go(() => h.press.lead(t, { lead: `webui:${a.id}`, from: 'claude:c-one' }))) }; };
  const o1 = await owed(TP), o2 = await owed(without(PF, 'return owed && !owed.ok ? owed : { ok: true, key: hit.key };', 'return { ok: true, key: hit.key };', 'what-a-start-owes-is-not-asked')); ok(o1.code === 'in_other_team' && o1.team && o1.page === 'in_other_team' && o1.there === 'done' && o2.code === 'done', 'one that was started in a team a moment ago is of that team before its first message: it leads no other, and may lead that one. RED (its start is not asked): it leads two', { o1, o2 });
  x.tg.isHeldUnread = () => true; x.tg.unreadRefusal = () => 'held'; ok(await no({}) === 'TASK_GROUPS_UNREAD' && (await x.press.leaders()).code === 'TASK_GROUPS_UNREAD', 'while the Task Groups are held unread nothing is made');
  const y = hub({ P: without(PF, 'if (who && !who.ok) return who;', '', 'the-lead-is-not-asked-for') }), red = await go(() => y.press.make({ title: 'Harbour', lead: 'claude:c-none' }).catch((e) => ({ code: e.message }))); ok(y.groups().length > 0 || red.ok || red.code !== 'cannot_lead', 'RED (who shall lead is not asked first): a team is made for one that does not run', { red, groups: y.groups() });
}

say('② made with a new conversation');
{
  const x = hub(), P = x.tg.create({ title: 'Everything' }).id, r = await go(() => x.press.make({ title: 'Harbour works', parents: [P] })), T = r.team;
  ok(r.ok && r.making === true && r.lead === null && x.led(T).making === true && x.led(T).lead === null, 'the group stands and says that it is being made', { r, led: x.led(T) });
  const refused = { 'a team that is not there': await x.start({ leads: 'T-none', taskIds: ['T-none'] }), 'one that this start is not in': await x.start({ leads: T }), 'a terminal': await x.start({ leads: T, taskIds: [T], mode: 'terminal' }), 'on another machine': await x.start({ leads: T, taskIds: [T], hostId: 'pi' }), 'an old conversation': await x.start({ leads: T, taskIds: [T], resume: true, resumeId: 'c-old' }), 'no person\'s page': await x.start({ leads: T, taskIds: [T] }, false) };
  const codes = Object.values(refused).map((v) => v.answer && v.answer.code);
  ok(same(codes, ['team_gone', 'team_gone', 'cannot_lead', 'cannot_lead', 'cannot_lead', 'cannot_lead']) && Object.values(refused).every((v) => !v.id && v.answer.type === 'error' && v.answer.reqId === 'r1' && v.answer.i18n.key === v.answer.message) && x.led(T).making === true, 'a start that cannot lead it is refused before anything runs, in words the page has', { codes });
  const a = await x.start({ leads: T, taskIds: [T, P] });
  ok(a.answer.type === 'created' && a.answer.leads === T && x.led(T).lead === `webui:${a.id}` && !x.led(T).making && same(x.on(T), [`webui:${a.id}`]), 'its window stands: it leads from that moment, by its window\'s name, and the team is whole', { answer: { type: a.answer.type, leads: a.answer.leads, message: a.answer.message }, led: x.led(T), on: x.on(T) });
  await x.begins(a.id, 'c-new');
  ok(x.led(T).lead === 'claude:c-new' && same(x.on(T), ['claude:c-new']) && x.on(P).includes('claude:c-new'), 'its first message goes out: the same place, by the conversation\'s own name, once, and the other group it was ticked into has it too', { led: x.led(T).lead, on: x.on(T), P: x.on(P) });
  const again = await x.start({ leads: T, taskIds: [T] }); ok(again.answer.code === 'lead_changed' && !again.id && x.led(T).lead === 'claude:c-new', 'a team that has its lead takes no second one by a start that does not say whom it follows', again.answer);
  const plain = await x.start({ taskIds: [P] }); ok(plain.answer.type === 'created' && !('leads' in plain.answer), 'every other start is as it was', plain.answer && plain.answer.type);
  const y = hub(), t2 = (await go(() => y.press.make({ title: 'Quay' }))).team, bad = await y.start({ leads: t2, taskIds: [t2], cwd: path.join(ROOT, 'none') }), left = y.led(t2).making, drop = await go(() => y.press.drop(t2));
  ok(bad.answer.type === 'error' && !bad.id && left === true && drop.ok && !y.groups().includes('Quay'), 'a start that is refused for its own reasons leaves the mark, and the page takes the group away', { bad: bad.answer, left, drop, groups: y.groups() });
  ok(codeOf(await go(() => x.press.drop(T))) === 'team_whole' && x.groups().includes('Harbour works') && codeOf(await go(() => x.press.drop(P))) === 'no_team', '…that door ends no team that is made, and no ordinary group');
  const z = hub({ P: without(PF, "return person && data.mode === 'chat'", "return data.mode === 'chat'", 'anybody-leads') }), t3 = (await go(() => z.press.make({ title: 'Quay' }))).team; await z.start({ leads: t3, taskIds: [t3] }, false);
  ok(z.led(t3).lead !== null, 'RED (whose start it is is not asked): one that no person pressed leads a team', z.led(t3));
  const v = hub({ C: without(CF, 'const led = OPS.leadBegins(data, id);', 'const led = null;', 'the-window-leads-nobody') }), t4 = (await go(() => v.press.make({ title: 'Quay' }))).team, b = await v.start({ leads: t4, taskIds: [t4] });
  ok(b.answer.type === 'created' && v.led(t4).making === true && v.led(t4).lead === null, 'RED (the window stands and nobody says that it leads): the conversation runs, and the team waits for its lead', v.led(t4));
}

say('②b a new conversation at the head of a team that is made');
{
  const held = [], x = hub({ tighten: (T) => held.push(T) }), T = (await go(() => x.press.make({ title: 'Harbour works', lead: 'claude:c-one' }))).team, start = (more) => x.start({ leads: T, taskIds: [T], ...more });
  const odd = [await start({ leadsFrom: null }), await start({ leadsFrom: 'claude:c-two' }), await start({ leadsFrom: 'claude:c-one', mode: 'terminal' }), await start({ leadsFrom: 'claude:c-one', taskIds: [] })];
  ok(same(odd.map((r) => r.answer && r.answer.code), ['lead_changed', 'lead_changed', 'cannot_lead', 'team_gone']) && odd.every((r) => !r.id && r.answer.i18n.key === r.answer.message) && x.led(T).lead === 'claude:c-one', 'over another lead than the page showed, as a terminal, or outside the team: nothing is started', odd.map((r) => r.answer));
  const a = await start({ leadsFrom: 'claude:c-one' }); ok(a.answer.type === 'created' && a.answer.leads === T && x.led(T).lead === `webui:${a.id}` && same(x.on(T), ['claude:c-one', `webui:${a.id}`]) && same(held, [T]), 'its window stands: it leads, the former one stays as a member, and the members are put under it', { led: x.led(T).lead, on: x.on(T), held });
  await x.begins(a.id, 'c-next'); const b = await start({ leadsFrom: `webui:${a.id}` }); ok(b.answer.type === 'created' && b.answer.leads === T && x.led(T).lead === `webui:${b.id}`, 'a page that still names the lead by its window means the same one', { answer: b.answer.code, led: x.led(T).lead });
  const y = hub(), t = (await go(() => y.press.make({ title: 'Quay', lead: 'claude:c-one' }))).team, ask = y.press.mayStart; y.press.mayStart = (...o) => { const v = ask(...o); y.tg.setTeamLead(t, 'claude:c-two'); return v; }; const late = await y.start({ leads: t, taskIds: [t], leadsFrom: 'claude:c-one' });
  ok(late.answer.type === 'created' && late.answer.leads === null && y.led(t).lead === 'claude:c-two' && y.on(t).includes(`webui:${late.id}`), 'another one was put there while it started: it runs as a member, leads nobody, and the page is told', { answer: late.answer.leads, led: y.led(t).lead });
  y.tg.update(t, { archived: true }); const away = await y.start({ leads: t, taskIds: [t], leadsFrom: 'claude:c-two' }); ok(away.answer.code === 'team_away' && away.answer.i18n.key === away.answer.message && !away.id, 'nobody is started for a team that is put away, and that is what is said', away.answer.code);
  const z = hub({ P: without(PF, "if (!team.making && (data.leadsFrom === undefined || !stillLeads(data.leadsFrom, team.lead))) return say('lead_changed', TAKEN);", '', 'the-start-is-not-asked-whom-it-follows') }), t2 = (await go(() => z.press.make({ title: 'Quay', lead: 'claude:c-one' }))).team, red = await z.start({ leads: t2, taskIds: [t2], leadsFrom: 'claude:c-two' });
  ok(red.answer.type === 'created' && !!red.id, 'RED (whom it follows is not asked before the start): a conversation is started that leads nobody', red.answer.type);
}

say('②c a lead in whose chat nothing was said yet is started anew (src/lib/folder-ask.js restartWithThem)');
{
  /** a team with a new lead, whose window ends; `cid`: the id that the hub had read off its program's lock; `then`: what becomes of the team meanwhile → what the second start came to */
  const anew = async (o = {}, { cid = null, then = null, ends = true, says = true } = {}) => {
    const x = hub(o), T = (await go(() => x.press.make({ title: 'Harbour works' }))).team, a = await x.start({ leads: T, taskIds: [T] }); if (cid) await x.begins(a.id, cid); else await x.settle(); if (ends) await x.ends(a.id); if (then) await go(() => then(x, T));
    const b = await x.start({ leads: T, taskIds: [T], leadsFrom: `webui:${a.id}`, ...(says ? { leadsAgain: true } : {}) }), led = x.led(T); return [b.answer.type === 'created' ? 'runs' : b.answer.code, 'leads' in b.answer ? b.answer.leads === T : null, !!led && led.lead === `webui:${b.id}`, !!led && !!b.id && x.on(T).includes(`webui:${b.id}`)];
  };
  const LEADS = ['runs', true, true, true], MEMBER = ['runs', false, false, true];
  const two = (x, T) => x.press.lead(T, { lead: 'claude:c-two', from: x.led(T).lead }), nobody = (x, T) => x.press.lead(T, { lead: null, from: x.led(T).lead }), nobodyAgain = async (x, T) => { await two(x, T); await nobody(x, T); };
  const its = [await anew(), await anew({}, { cid: 'c-empty' }), await anew({}, { cid: 'c-empty', ends: false })]; ok(its.every((r) => same(r, LEADS)), 'its window has ended for that start: it leads again, by the id it had or by its window\'s name, and also where its end is not through yet', its);
  const other = [await anew({}, { then: two }), await anew({}, { cid: 'c-empty', then: two }), await anew({}, { then: nobodyAgain }), await anew({}, { cid: 'c-empty', then: nobody })]; ok(other.every((r) => same(r, MEMBER)), 'another one was put there meanwhile, or nobody: it runs as a member, takes nobody\'s place, and the page is told', other);
  const away = await anew({}, { then: (x, T) => x.tg.update(T, { archived: true }) }), gone = await anew({}, { then: (x, T) => x.tg.remove(T, { answer: () => { } }) }); ok(same([away, gone].map((r) => r.slice(0, 3)), [['runs', false, false], ['runs', false, false]]), 'its team was put away or deleted meanwhile: the chat that was ended is started all the same', { away, gone });
  const plain = [await anew({}, { says: false }), await anew({}, { cid: 'c-empty', says: false })]; ok(plain.every((r) => r[0] === 'lead_changed'), 'a start that does not say so is asked whom it follows, as ever', plain);
  const JUDGED = without(PF, 'if (data.leadsAgain !== true) {', 'if (data) {', 'judged-behind-its-end'), r1 = [await anew({ P: JUDGED }), await anew({ P: JUDGED }, { cid: 'c-empty' })]; ok(r1.every((r) => r[0] === 'lead_changed' && !r[3]), 'RED (judged as any other start): the chat was ended, and nothing runs in its place', r1);
  const r2 = await anew({ P: without(PF, ' && !(again && ledTillNow(id, from, was))', '', 'its-place-is-lost') }, { cid: 'c-empty' }); ok(same(r2, MEMBER), 'RED (its own place is another\'s): the team has no lead that runs', r2);
  const r3 = await anew({ P: without(PF, 'was === null ? headed.get(id) === from : lastWindow(was) === from.slice(\'webui:\'.length)', 'true', 'whoever-leads') }, { cid: 'c-empty', then: two }); ok(same(r3, LEADS), 'RED (not asked who led it): it takes the place of the one that the person has put there', r3);
}

say('③ its window ends before its first message');
{
  const run = async (o = {}) => { const x = hub(o), T = (await go(() => x.press.make({ title: 'Harbour works' }))).team, a = await x.start({ leads: T, taskIds: [T] }); await x.settle(); x.active.delete(a.id); await x.settle(); return { lead: x.led(T) && x.led(T).lead, on: x.on(T) }; };
  const now = await run(), red = await run({ O: without(OF, " || (!(s.backendSessionId || s.claudeSessionId) && !!tasks.teamsWith?.(`webui:${id}`).length)", '', 'a-name-that-nobody-has') });
  ok(same(now, { lead: null, on: [] }), 'there is no such conversation and none will come of it: the team stands, and nobody leads it', now);
  ok(red.lead !== null && red.on.length === 1, 'RED (that name stays on the list): a window that is gone leads the team for good', red);
}

say('④ what was never made whole');
{
  const x = hub(), old = (await go(() => x.press.make({ title: 'Old' }))).team, whole = (await go(() => x.press.make({ title: 'Whole', lead: 'claude:c-one' }))).team, empty = (await go(() => x.press.make({ title: 'Nobody leads', lead: 'claude:c-two' }))).team; await go(() => x.press.lead(empty, { lead: null, from: 'claude:c-two' })); x.tg.create({ title: 'Ordinary' });
  const n = await go(() => x.press.clear()); ok(n === 0 && x.groups().length === 4, 'one that is being made now stays: its page is in the middle of it', x.groups());
  const later = hub({ now: () => Date.now() + TP.MAKING_MS + 1000 }); later.tg._state.tasks[old] = x.tg._state.tasks[old]; await go(() => later.press.make({ title: 'New' })); ok(!later.groups().includes('Old') && later.groups().includes('New'), 'an hour later it goes when another is made', later.groups());
  const next = x.later(), fresh = await go(() => next.make({ title: 'Fresh' })); x.tg._state.tasks[fresh.team].createdAt = Date.now() + 2000; const all = await go(() => next.clear({ all: true })), stays = x.groups().includes('Fresh'), blunt = without(PF, '(all ? at < began : now() - at > MAKING_MS)', '(all || now() - at > MAKING_MS)', 'a-start-takes-all'), swept = await go(() => x.later(blunt).clear({ all: true }));
  ok(stays && swept === 1, 'a team that a page makes in the first moments of a start, before the clearing: it stays. RED (all of them go): the person pressed Create, and it is taken away', { stays, swept });
  ok(all === 1 && same(x.groups().sort(), ['Nobody leads', 'Ordinary', 'Whole']) && x.led(whole).lead === 'claude:c-one', 'at a start of VibeSpace it goes at once; a team that nobody leads, one that is led and an ordinary group stay', { all, groups: x.groups() });
  const y = hub({ P: without(PF, 'return team.making === true && !team.lead &&', 'return !team.lead &&', 'the-mark-is-not-asked') }), t = (await go(() => y.press.make({ title: 'Nobody leads', lead: 'claude:c-one' }))).team; await go(() => y.press.lead(t, { lead: null, from: 'claude:c-one' })); await go(() => y.later().clear({ all: true }));
  ok(!y.groups().includes('Nobody leads'), 'RED (the mark is not asked for): a team whose lead was taken back is deleted by the next start', y.groups());
}

say('⑤ the limits');
{
  const x = hub(), T = (await go(() => x.press.make({ title: 'Harbour works', lead: 'claude:c-one' }))).team; x.tg.writeLed(T, 'words', (led) => ({ ...TR.withMember(led, 'claude:c-two', { for: 'the web page' }, 5), later: 'of a newer hub' }));
  const st = (await x.press.state(T)).team, one = await go(() => x.press.limits(T, { limits: { most: 9 }, base: st.stamp })), stale = await go(() => x.press.limits(T, { limits: { most: 2 }, base: st.stamp })), bare = await go(() => x.press.limits(T, { limits: { most: 2 } })), again = await go(() => x.press.limits(T, { limits: { most: 9 }, base: st.stamp }));
  ok(one.ok && x.led(T).limits.most === 9 && one.stamp !== st.stamp && (await x.press.state(T)).team.stamp === one.stamp, 'saved over what the page read, and the answer has the next stamp', { one });
  ok(stale.code === 'list_changed' && stale.limits.most === 9 && stale.stamp === one.stamp && bare.code === 'base_needed' && x.led(T).limits.most === 9, 'over anything else nothing is saved, and what stands is told', { stale, bare });
  ok(again.ok && again.stamp === one.stamp, 'the same save pressed twice is done, not refused', again);
  const raw = x.tg.get(T).led; ok(raw.later === 'of a newer hub' && raw.members.find((m) => m.key === 'claude:c-two').for === 'the web page' && raw.lead === 'claude:c-one', 'the rest of the record stays as it stands', raw);
  ok(codeOf(await go(() => x.press.limits(T, { limits: { most: 0 }, base: one.stamp }))) === 'bad_args' && codeOf(await go(() => x.press.limits('T-none', { limits: {}, base: '' }))) === 'no_team', 'a limit out of its bounds and a group that is no team are refused by name');
  const odd = await go(() => x.press.limits(T, { limits: { agents: { claude: { not: ['fine', 'two\nlines'] } } }, base: one.stamp })), named = await go(() => x.press.limits(T, { limits: { most: 9, agents: { claude: { not: ['vendor/some-model@2026-01+fast'] } } }, base: one.stamp }));
  ok(odd.code === 'bad_model' && odd.model === 'two\nlines' && named.ok && same(x.led(T).limits.agents.claude.not, ['vendor/some-model@2026-01+fast']), 'a model is taken by the name its menu has it by; one that no list can hold is refused by a name of its own, with which one it is', { odd, named }); await go(() => x.press.limits(T, { limits: { most: 9 }, base: named.stamp }));
  const agents = { claude: { by: 'only', only: [], not: ['haiku'] }, codex: { on: true } }, l = await go(() => x.press.limits(T, { limits: { most: 9, agents }, base: one.stamp })), f = TR.limitsFacts(l.limits);
  ok(l.ok && x.led(T).limits.agents.claude.by === 'only' && same(x.led(T).limits.agents.claude.not, ['haiku']) && f.some((a) => same(a, ['claude', 'not', 'haiku'])) && !f.some((a) => a[0] === 'codex'), 'a list that is not in force is kept beside the other, and a row that says nothing is no change', f);
  const y = hub({ P: without(PF, 'const v = STAMP.baseVerdict({ base, now: stands, gives: () => [\'limits\'] });', 'const v = { ok: true };', 'the-later-save-wins') }), t = (await go(() => y.press.make({ title: 'Quay', lead: 'claude:c-one' }))).team, s = (await y.press.state(t)).team.stamp; await go(() => y.press.limits(t, { limits: { most: 1 }, base: s })); await go(() => y.press.limits(t, { limits: { most: 40 }, base: s }));
  ok(y.led(t).limits.most === 40, 'RED (the stamp is not asked): what was set lower on one device is lifted by a page that never saw it', y.led(t).limits);
}

say('⑥ who leads');
{
  const x = hub(), T = (await go(() => x.press.make({ title: 'Harbour works', lead: 'claude:c-one' }))).team, set = (b) => go(() => x.press.lead(T, b));
  const none = await set({ lead: 'claude:c-two' }), odd = await set({}), other = await set({ lead: 'claude:c-two', from: 'claude:c-gone' }), far = await set({ lead: 'claude:c-none', from: 'claude:c-one' });
  ok(same([none.code, odd.code, other.code, far.code], ['base_needed', 'bad_args', 'lead_changed', 'cannot_lead']) && other.lead === 'claude:c-one' && x.led(T).lead === 'claude:c-one', 'without who led as it was read, over another one, or for one that cannot lead: nothing is changed, and who leads is told', { none, odd, other, far });
  const r = await set({ lead: 'claude:c-two', from: 'claude:c-one' }); ok(r.ok && r.was === 'claude:c-one' && x.led(T).lead === 'claude:c-two' && same(x.on(T), ['claude:c-one', 'claude:c-two']), 'the new one is on the list and leads, and the former one stays as a member', { r, on: x.on(T) });
  const st = (await x.press.state(T)).team; ok(same(st.members.map((m) => [m.key, m.lead, m.runs]), [['claude:c-one', false, true], ['claude:c-two', true, true]]) && st.taken === 1, 'its page says so', st);
  const nobody = await set({ lead: null, from: 'claude:c-two' }); ok(nobody.ok && x.led(T).lead === null && x.on(T).length === 2, 'nobody leads, and everybody stays', nobody);
  x.tg.update(T, { archived: true }); const away = await set({ lead: 'claude:c-one', from: null }); ok(away.code === 'team_away' && x.led(T).lead === null, 'a team that is put away gets no lead: it is brought back first', away);
  const y = hub({ P: without(PF, "if (from === undefined || !stillLeads(from, was))", 'if (false)', 'the-later-press-wins') }), t = (await go(() => y.press.make({ title: 'Quay', lead: 'claude:c-one' }))).team; await go(() => y.press.lead(t, { lead: null, from: 'claude:c-gone' }));
  ok(y.led(t).lead === null, 'RED (who led is not asked): a press on a page that shows another lead takes this one\'s place away', y.led(t).lead);
}

{
  const PAID = (a) => (a === 'claude' ? 'billed' : a === 'codex' ? 'subscription' : null), held = [], x = hub({ tighten: (T) => held.push(T), wider: async () => [{ key: 'claude:c-one' }] , picked: () => ['claude:c-one'], accountOf: async (a) => PAID(a) }), T = (await go(() => x.press.make({ title: 'Harbour works', lead: 'claude:c-one' }))).team; await go(() => x.press.lead(T, { lead: 'claude:c-two', from: 'claude:c-one' })); const one = held.length, st = (await x.press.state(T)).team;
  await go(() => x.press.limits(T, { limits: { alone: 'ask' }, base: st.stamp })); const two = held.length; await go(() => x.press.limits(T, { limits: { alone: 'lead' }, base: st.stamp }));
  ok(one === 1 && two === 2 && held.length === 2 && held.every((t) => t === T), 'another lead and other limits put the members under them at once; a save that is refused does not', held); ok(same(st.members.map((m) => [m.more === true, m.picked === true]), [[true, true], [false, false]]) && same(st.accounts, Object.fromEntries(H.chatHarnessIds().map((a) => [a, PAID(a)]))) && (await x.press.leaders()).agents.find((a) => a.id === 'claude').account === 'billed', 'the page is told who does more unasked than the lead may, whose mode the person picked by hand, and what kind of account the settings give each program', { members: st.members, accounts: st.accounts });
}

{
  const x = hub(), T = (await go(() => x.press.make({ title: 'Harbour works', lead: 'claude:c-one' }))).team, F = '/srv/other', IS = 'a'.repeat(32); x.tg.writeLed(T, 'a folder', (led) => TR.withSettings(TR.withFolder(led, F), { agent: 'claude', folder: F, is: IS }, 7));
  const st = (await go(() => x.press.state(T))).team; ok(same(st.folders, [F]) && same(st.seen, [{ agent: 'claude', folder: F, at: 7 }]), 'what the person allowed is on the page: the folders, and whose settings in which', { folders: st.folders, seen: st.seen });
  const one = await go(() => x.press.takeBack(T, { folder: F, agent: 'claude' })), mid = [x.led(T).folders, x.led(T).seen], two = await go(() => x.press.takeBack(T, { folder: F }));
  ok(one.ok && same(mid, [[F], []]) && two.ok && same([two.folders, two.seen], [[], []]) && !x.led(T).folders.length, '…and each is taken back by itself', { one, mid, two });
  ok(codeOf(await go(() => x.press.takeBack(T, {}))) === 'bad_args' && codeOf(await go(() => x.press.takeBack('T-none', { folder: F }))) === 'no_team', 'no folder, and no team');
}

say('⑦ the doors');
{
  const called = [], teams = Object.fromEntries(['make', 'leaders', 'places', 'cutPlace', 'state', 'uses', 'setUse', 'told', 'setTold', 'setRights', 'cutRight', 'limits', 'lead', 'drop', 'takeBack', 'answer', 'chart', 'answers', 'intro', 'setIntro'].map((n) => [n, (...a) => { called.push([n, ...a]); return n === 'drop' ? { ok: false, code: 'no_team', why: 'no such team' } : n === 'limits' ? { ok: false, code: 'list_changed', why: 'changed', stamp: 's' } : { ok: true, n }; }]));
  const mount = (R) => { const routes = {}; R.registerTeamRoutes(Object.fromEntries(['get', 'post', 'put', 'patch', 'delete'].map((m) => [m, (p, h) => { routes[`${m.toUpperCase()} ${p}`] = h; }])), { teams, asks: teams, said: () => said4, tasks: () => work4, labels: () => label4, values: () => value4, acts: () => acts4, went: () => went4, used: () => used4, pay: () => pay4, holds: () => ({ lift: async (...a) => { called.push(['hold', ...a]); return { ok: true }; } }) }); return routes; }, said4 = Object.fromEntries(['page', 'picture', 'among', 'write'].map((n) => [n, async (a) => { called.push([n, a.team]); return n === 'picture' ? { mediaType: 'image/png', data: 'QUJD' } : { ok: true }; }])), work4 = Object.fromEntries(['list', 'one', 'act'].map((n) => [n, async (...a) => { called.push([n, ...a]); return { ok: true }; }])), label4 = Object.fromEntries(['act', 'move'].map((n) => [n, async (...a) => { called.push([`label ${n}`, ...a]); return { ok: true, label: { id: 'l-aaaa', name: 'Web' } }; }])), value4 = Object.fromEntries(['set', 'setOne'].map((n) => [n, async (...a) => { called.push([`value ${n}`, ...a]); return { ok: true }; }])), acts4 = Object.fromEntries(['openByYou', 'takeInByYou'].map((n) => [n, async (...a) => { called.push([n, ...a]); return { ok: true }; }])), went4 = { ended: async (...a) => { called.push(['ended', ...a]); return { ok: true }; } }, used4 = { used: async (...a) => { called.push(['used', ...a]); return { ok: true }; } }, pay4 = { act: async (...a) => { called.push(['pay', ...a]); return { ok: true }; } }, routes = mount(at(RF));
  const PAGE = { host: 'hub.test', origin: 'http://hub.test', 'sec-fetch-site': 'same-origin' }, ask1 = (h, headers, body = { a: 1, answer: 'allow', on: false, hold: 'h-1', text: 'mend it', drop: true, lead: 'claude:a' }) => new Promise((done) => { let code = 200; const res = { set() { }, status: (c) => { code = c; return res; }, json: (o) => done({ code, o }), end: () => done({ code }) }; h({ headers, params: { id: 'T-1', askId: 'team-1', task: '7', label: 'Web' }, body, query: {}, method: 'POST' }, res); }), ask = async (rs, headers) => { const out = []; for (const n of Object.keys(rs)) out.push((await ask1(rs[n], headers)).code); return out; };
  const agent = await ask(routes, { ...PAGE, authorization: 'Bearer vsst_agent' }), job = await ask(routes, { ...PAGE, authorization: 'Bearer jbt_x' }), far = await ask(routes, { host: 'hub.test', origin: 'http://evil.test', 'sec-fetch-site': 'cross-site' });
  ok(Object.keys(routes).length === 39 && [agent, job, far].every((l) => l.every((c) => c === 403)) && !called.length, 'an agent\'s token, a job\'s and another site\'s page are refused at each of the thirty-nine, and nothing is asked of a team', { routes: Object.keys(routes), agent, job, far });
  /** the person's own page over plain http at a network address: its browser says neither header on a look */
  const LOOKS = ['GET /api/teams/leaders', 'GET /api/teams/places', 'GET /api/teams/:id', 'GET /api/teams/:id/said', 'GET /api/teams/:id/picture', 'GET /api/teams/:id/among', 'GET /api/teams/:id/answers', 'GET /api/teams/:id/chart', 'GET /api/teams/:id/tasks', 'GET /api/teams/:id/tasks/:task', 'GET /api/teams/:id/intro', 'GET /api/teams/:id/ended', 'GET /api/teams/:id/spent', 'GET /api/teams/:id/uses', 'GET /api/teams/:id/told'], bare = await ask(routes, { host: 'hub.test' }), foreign = await ask(routes, { host: 'hub.test', origin: 'http://evil.test' }), token = await ask(routes, { host: 'hub.test', authorization: 'Bearer vsst_agent' }), reached = called.map((c) => c[0]); called.length = 0;
  const strict = mount(without(RF, 'const v = lookVerdict(req);', 'const v = personVerdict(req);', 'a-look-is-a-press')), shut = await ask(strict, { host: 'hub.test' });
  ok(same(Object.keys(routes).map((k, i) => (bare[i] === 200) === LOOKS.includes(k)), Object.keys(routes).map(() => true)) && same(reached, ['leaders', 'places', 'state', 'page', 'picture', 'among', 'answers', 'chart', 'list', 'one', 'intro', 'ended', 'used', 'uses', 'told']) && [foreign, token].every((l) => l.every((c) => c === 403)) && shut.every((c) => c === 403), 'the fifteen looks are answered there, and what changes something is not; a token and another site are refused as ever. RED (a look is judged as a press): the person\'s own page never shows its team, and each page of a thing says that nobody can tell who has it', { bare, foreign, token, shut });
  const page = await ask(routes, PAGE); ok(same(page, [200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200, 409, 200, 200, 404]) && same(called.map((c) => c[0]), ['make', 'leaders', 'places', 'cutPlace', 'answer', 'hold', 'state', 'page', 'picture', 'among', 'write', 'answers', 'chart', 'list', 'one', 'act', 'act', 'label act', 'label act', 'label act', 'label move', 'value set', 'intro', 'setIntro', 'openByYou', 'takeInByYou', 'ended', 'pay', 'used', 'uses', 'setUse', 'told', 'setTold', 'setRights', 'cutRight', 'limits', 'lead', 'takeBack', 'drop']) && [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34].every((i) => called[i][1] === 'T-1') && same(called[15].slice(2, 4), ['you', 'new']) && called[15][4].text === 'mend it' && same(called[16].slice(2, 4), ['you', 'drop']) && called[16][4].ids === '7' && same([17, 18, 19, 20].map((i) => called[i].slice(2, 4)), [['you', 'new'], ['you', 'lead'], ['you', 'away'], ['you', { keys: [], to: null, make: false, why: '' }]]) && called[18][4].label === 'Web' && called[18][4].lead === 'claude:a' && same(called[4].slice(1), ['team-1', 'allow']) && same(called[5], ['hold', 'T-1', 'h-1', { by: 'person' }]), 'the person\'s page reaches each, and a refusal comes with its own number', { page, called: called.map((c) => c[0]) });
  // what the two presses over a member's rights hand on: all of what the page said, and nothing left out
  const passes = async (rs) => { called.length = 0; const save = { member: 'claude:a', rights: [{ act: 'end', over: ['claude:b'], pass: true }], base: 's-1' }, cut = { member: 'claude:a', act: 'end', by: 'claude:c' }; await ask1(rs['POST /api/teams/:id/rights'], PAGE, save); await ask1(rs['DELETE /api/teams/:id/rights'], PAGE, cut); const [a, b] = called.map((c) => c[2]); return [Object.keys(save).filter((k) => !same(a && a[k], save[k])), Object.keys(cut).filter((k) => !same(b && b[k], cut[k]))]; }, whole = await passes(routes), short = await passes(mount(without(RF, 'teams.cutRight(id, { member: b.member, act: b.act, by: b.by })', 'teams.cutRight(id, { member: b.member, act: b.act })', 'whose-it-was-is-not-said')));
  ok(same(whole, [[], []]), 'a save hands on the member, the rights and the stamp it was read by; a taking back the member, the right and who gave it', whole); ok(same(short, [[], ['by']]), 'RED (who gave it is not handed on)', short);
  const said = (await ask1(routes['POST /api/teams/:id/limits'], PAGE)).o; ok(said.ok === false && said.code === 'list_changed' && said.stamp === 's' && said.error === 'changed', '…with its code, its words and what stands', said);
  teams.state = () => { throw new TypeError('x'); }; const fault = await quiet(() => ask1(routes['GET /api/teams/:id'], PAGE)); ok(fault.code === 500 && fault.o.code === 'failed', 'a fault of the program is no answer about the team', fault);
  called.length = 0; const red = mount(without(RF, 'if (!v.ok) return res.status(403)', 'if (false) return res.status(403)', 'anybody')); await quiet(() => ask(red, { ...PAGE, authorization: 'Bearer vsst_agent' })); ok(called.some((c) => c[0] === 'lead'), 'RED (the person is not asked for): an agent says who leads', called.map((c) => c[0]));
}

say('⑧ the hub');
{
  const w = text(WF), first = w.indexOf('openedNamesNow.first(() => { const tk = getTasks(); if (tk && tk.oldTeamsStand() === false) automation.endOldTeams(); teamPress.clear({ all: true }); });');
  ok(first > 0 && w.includes("require('../routes/teams.js').registerTeamRoutes(app, { teams: teamPress, asks: teamAsks, holds: () => memberHolds, labels: () => teamActs.labels, values: () => teamActs.values, acts: () => teamActs, went: () => teamWent, used: () => teamUsed, pay: () => require('./team-pay.js').current() });") && /provide\(\{ teamPress \}\)/.test(w) && w.includes('bindWindow: (key, team) => OPS.bindConversation({ sessionKey: key }, team,'), 'it mounts the doors, gives the create its two questions, and clears what a stop cut short once the migrations have landed', { first });
  const press = w.slice(w.indexOf("require('./team-press.js').create(")), counts = press.slice(0, press.indexOf('wider: (id) =>')); ok(/talk: \(T, here\) => \{ const g = \(mayUseDoors \? mayUseDoors\(\) \|\| \{\} : \{\}\)\.talk; return g \? g\.talkIn\(T, here\) : null; \}/.test(counts), 'the chart of the page is handed the counts of the message groups', { found: counts.length });
  const c = text(CF), asked = c.indexOf('.leadsAsked(data, ws)'), stands = c.indexOf('activeSessions.set(id, session);\n'), led = c.indexOf('const led = OPS.leadBegins(data, id);'); ok(asked > 0 && stands > asked && led > stands && !/await|return/.test(c.slice(stands, led)), 'the create asks before anything runs, and says so the moment the window stands', { asked, stands, led });
}
report();
