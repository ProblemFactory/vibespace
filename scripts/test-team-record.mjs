#!/usr/bin/env node
// test-team-record — A TEAM IS ONE TASK GROUP WITH ITS OWN RECORD, AND WHO LEADS IT IS THE PERSON'S WORD (row B-5418, 主开发 r18278, lane bl-design; src/team-record.js, src/task-groups.js «A TEAM»).
//   ① what cannot be read allows less, never more: the limits, a row an agent program, a row of a right
//   ② the limits of a form are taken as they were said, or refused by the name of what is wrong
//   ③ whoever left the group's list leads no more, by whichever road it left; coming back gives nothing back
//   ④ no other agent acts on a team: each of an agent's roads beside an ordinary group, where the same act goes through; and no body, file or bundle of an agent writes a record
//   ⑤ the record follows a conversation whose id changed, in every list of rows it has
//   ⑥ a new team is one write; a conversation is of one team alone; nothing stands under a team
//   ⑥b a team that is put away holds nobody, and comes back only where nobody of it is of another one by then; what is said of a new member lands with its place
//   ⑥c a chat that was cleared: the place goes along with its window, in one write; the old conversation stays, and takes none of the places while it does not run
//   ⑥d «not for this one», and «it shares nothing»: what the record says of a member, how it reaches that one's lists beside the team and the groups above it, and what cannot be read keeps everything
//   ⑥e the rows of who may do what to whom: one a member, right and giver; giving adds, taking takes; a form saves what stands from the lead's place alone; whoever leaves has none and gave none; they have an end
//   ⑦ the teams of 2.369.462 get their record once: who led where the key still stood, and nobody where the person took it back
// Run: node scripts/test-team-record.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-team-record-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const RECORD = 'src/team-record.js', STORE = 'src/task-groups.js', WIRING = 'src/server/task-groups-wiring.js', MIGS = 'src/server/migrations.js';
const TR = require('../' + RECORD), { TaskGroupManager } = require('../' + STORE), TGW = require('../' + WIRING);
const MK = mutantCopies('team-record', REPO), without = (file, anchor, to, name) => MK.load(file, anchored(text(file), anchor, to, name), name);
/** the store over a copy of the record's rules */
const storeOver = (anchor, to, name) => { const f = MK.write(RECORD, anchored(text(RECORD), anchor, to, name), name); return MK.load(STORE, anchored(text(STORE), "require('./team-record.js')", `require(${JSON.stringify(f)})`, name), name).TaskGroupManager; };
const LEAD = 'claude:c-lead', ONE = 'claude:c-one', TWO = 'codex:c-two';
const said = (fn) => { try { fn(); return 'done'; } catch (e) { return e.code || e.message; } };
const quiet = (fn) => { const cl = console.log, cw = console.warn; console.log = console.warn = () => { }; try { return fn(); } finally { console.log = cl; console.warn = cw; } };

let made = 0;
const keyOf = (s, id) => (s.claudeSessionId ? `${s.backend}:${s.claudeSessionId}` : `webui:${id}`);
/** one store under the real Task Group routes: a team T with its lead and one member, and an ordinary group G with the same two */
function world({ TG = TaskGroupManager, WIRE = TGW, more = {} } = {}) {
  const dataDir = path.join(ROOT, `w${++made}`); fs.mkdirSync(dataDir, { recursive: true });
  const tg = new TG({ dataDir, homeDir: path.join(ROOT, 'home'), ...more }), routes = {};
  const app = Object.fromEntries(['get', 'post', 'patch', 'delete'].map((m) => [m, (p, h) => { routes[`${m.toUpperCase()} ${p}`] = h; }])); Object.assign(app, { put() { }, use() { } });
  WIRE.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}), flush: async () => true }, activeSessions: new Map(), sameToken: (a, b) => a === b, serverSetting: () => undefined, sessionStatusKey: keyOf, spendGuard: null });
  /** a request on a route, as a person's page or as an agent (`bearer`) → the code of the answer and its refusal. An answer ENDS, as Express's does: the import of a file gives its turn on at that end */
  const press = (route, { id, body = {}, bearer = false }) => new Promise((resolve, reject) => {
    let code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => { resolve(`${code} ${(o && o.code) || '-'}`); res.end(); return res; }, end: () => res, setHeader: () => res }, h = routes[route]; if (!h) { reject(new Error('no route ' + route)); return; }
    try { const r = h({ headers: bearer ? { authorization: 'Bearer vsst_other' } : {}, query: {}, params: { id }, body, get: () => undefined }, res); if (r && typeof r.catch === 'function') r.catch(reject); } catch (e) { reject(e); }
  });
  const T = tg.createTeam({ title: 'Harbour works' }).id, G = tg.create({ title: 'An ordinary group' }).id;
  for (const id of [T, G]) { tg.bind(id, ONE); if (id === T) tg.setTeamLead(T, LEAD); else tg.bind(G, LEAD); }
  return { tg, T, G, press, dataDir, lead: () => tg.ledOf(T).lead, raw: (id = T) => tg._state.tasks[id] };
}

// ── ① what cannot be read ─────────────────────────────────────────────────────────────────────────────────────────────
{
  const L = (rec, raw, agent = 'claude') => { const l = rec.limitsOf(raw), a = rec.agentLimits(l, agent); return [l.most, l.alone, a.on, a.by, a.not.length, a.only.length, a.effort, a.accounts]; };
  const ALL = [5, 'lead', true, 'not', 0, 0, null, 'default'], FORM = { most: 8, alone: 'ask', agents: { claude: { by: 'not', not: ['fable'], only: ['sonnet'], effort: 'high', accounts: 'billed' } } };
  /** [what lies there, the limits as it was written, what holds] */
  const TORN = [
    ['nothing said: all of it, five members', undefined, ALL],
    ['a form that was filled in', FORM, [8, 'ask', true, 'not', 1, 1, 'high', 'billed']],
    ['the limits are a word', 'all', [0, 'lead', true, 'not', 0, 0, null, 'default']],
    ['how many is a word', { most: 'ten' }, [0, 'lead', true, 'not', 0, 0, null, 'default']],
    ['more than there may be', { most: 51 }, [0, 'lead', true, 'not', 0, 0, null, 'default']],
    ['how far a member goes is no word of ours', { alone: 'everything' }, [5, 'ask', true, 'not', 0, 0, null, 'default']],
    ['the table of the programs is a list', { agents: ['claude'] }, [0, 'lead', true, 'not', 0, 0, null, 'default']],
    ['the row of a program is a word', { agents: { claude: 'yes' } }, [5, 'lead', false, 'only', 0, 0, 'medium', 'subscription']],
    ['on is a word', { agents: { claude: { on: 'yes' } } }, [5, 'lead', false, 'not', 0, 0, null, 'default']],
    ['the list of what is left out is a word', { agents: { claude: { not: 'fable' } } }, [5, 'lead', false, 'not', 0, 0, null, 'default']],
    ['the list that is not in force is a word', { agents: { claude: { not: ['fable'], only: 7 } } }, [5, 'lead', true, 'not', 1, 0, null, 'default']],
    ['which list is in force is no word of ours', { agents: { claude: { by: 'some', not: ['fable'], only: ['sonnet'] } } }, [5, 'lead', true, 'only', 1, 1, null, 'default']],
    ['effort and accounts are no words of ours', { agents: { claude: { effort: 'max', accounts: 'any' } } }, [5, 'lead', true, 'not', 0, 0, 'medium', 'subscription']],
  ];
  const wrong = (rec) => TORN.filter(([, raw, due]) => !same(L(rec, raw), due)).map(([n]) => n);
  const wide = without(RECORD, 'torn ? 0 : l.most === undefined ? MOST.usual : wholeMost(l.most) ? l.most : 0', 'wholeMost(l.most) ? l.most : MOST.usual', 'a-torn-number-is-the-usual-one'), open = without(RECORD, "(r.on === undefined || r.on === true) && (r[by] === undefined || listOk(r[by]))", 'r.on !== false', 'a-torn-list-leaves-nothing-out');
  ok(!wrong(TR).length && same(wrong(wide), ['the limits are a word', 'how many is a word', 'more than there may be', 'the table of the programs is a list']) && same(wrong(open), ['on is a word', 'the list of what is left out is a word']), '① limits that cannot be read allow less than the usual, each field by itself (red: a copy that takes the usual number, and one that passes over a torn list)', { own: wrong(TR), wide: wrong(wide), open: wrong(open) });
  ok(same(L(TR, { agents: { codex: { on: false } } }), ALL) && same(L(TR, { agents: { claude: {} } }, 'a-later-one'), ALL) && same(L(TR, {}, 'constructor'), ALL), '① a program with no row may be used, one that VibeSpace learns later too, and a word every object has is no row');
  const W = world(), row = { to: ONE, act: 'end', over: 'team', by: LEAD };
  const held = [row, { ...row, act: 'delete' }, { ...row, over: 'all' }, { ...row, to: 7 }, { ...row, by: undefined }, { ...row, over: [TWO, 7] }, 'a word', null]; W.raw().led = { ...W.raw().led, manage: held };
  ok(same(W.tg.ledOf(W.T).manage.map((r) => r.over), ['team', [TWO]]), '① a row of a right that cannot be read gives nothing, and the others stand', W.tg.ledOf(W.T).manage);
  W.raw().led = 'a word';
  ok(same([W.tg.ledOf(W.T).lead, W.tg.ledOf(W.T).limits.most, W.tg.ledOf(W.G)], [null, 0, null]), '① a record that is no record is a team that nobody leads and nobody more is opened in, never an ordinary group');
}

// ── ② the limits of a form ────────────────────────────────────────────────────────────────────────────────────────────
{
  const BAD = [['no table', 7, 'most, alone and agents'], ['a limit nobody has', { turns: 5 }, 'turns'], ['0 members', { most: 0 }, 'most'], ['2.5 members', { most: 2.5 }, 'most'], ['alone', { alone: 'all' }, 'alone'], ['agents', { agents: [] }, 'agents'], ['a program with a slash', { agents: { 'a/b': {} } }, 'a/b'],
    ['on', { agents: { codex: { on: 1 } } }, 'codex: on'], ['by', { agents: { codex: { by: 'all' } } }, 'codex: by'], ['not', { agents: { codex: { not: 'x' } } }, 'codex: not'], ['only', { agents: { codex: { only: [''] } } }, 'codex: ""', 'bad_model'], ['effort', { agents: { codex: { effort: 'max' } } }, 'codex: effort'], ['accounts', { agents: { codex: { accounts: 'acc-1' } } }, 'codex: accounts'], ['a row with more', { agents: { codex: { mode: 'x' } } }, 'mode']];
  const wrong = (rec) => BAD.filter(([, raw, names, code = 'bad_args']) => { const r = rec.limitsPlan(raw); return r.ok || r.code !== code || !r.why.includes(names); }).map(([n]) => n);
  const lax = without(RECORD, "if (raw.most !== undefined && !wholeMost(raw.most)) return no(`most is a whole number from ${MOST.least} to ${MOST.most}`);", '', 'the-number-is-set-right-in-silence');
  ok(!wrong(TR).length && same(wrong(lax), ['0 members', '2.5 members']), '② a limit that is not of its form is refused by its name, never set right in silence (red: a copy that asks nothing of the number)', { own: wrong(TR), lax: wrong(lax) });
  const both = TR.limitsPlan({ most: 3, agents: { claude: { by: 'only', not: ['fable'], only: ['opus', 'opus'] } } });
  ok(both.ok && same(both.limits.agents.claude, { on: true, by: 'only', not: ['fable'], only: ['opus'], effort: null, accounts: 'default' }) && same(TR.limitsOf(JSON.parse(JSON.stringify(both.limits))), both.limits), '② each of the two lists of models keeps its entries while the other is in force, and what was taken reads the same from the disk');
}

// ── ③ the lead and the list ───────────────────────────────────────────────────────────────────────────────────────────
{
  const ROADS = [
    ['a person takes it out', (w) => w.tg.unbind(w.T, LEAD, { by: 'person' })],
    ['the members are written whole without it', (w) => w.tg.update(w.T, { sessions: [ONE] })],
    ['it is archived', (w) => w.tg.unbindKeys([LEAD], { by: 'archive' })],
    ['a backup without it is brought in', (w) => quiet(() => w.tg.importBundle({ tasks: [{ id: w.T, title: 'Harbour works', sessions: [ONE] }] }))],
  ];
  const walk = (TG) => ROADS.map(([n, go]) => { const w = world({ TG }); go(w); const after = w.lead(); w.tg.bind(w.T, LEAD, { by: 'person' }); return [n, after, w.lead(), w.tg.ledOf(w.T) !== null]; });
  const stays = storeOver('if (raw.lead !== undefined && raw.lead !== null && !(keyOk(raw.lead) && onList(sessions, raw.lead))) next = { ...next, lead: null };', '', 'the-record-keeps-a-lead-who-left'), own = walk(TaskGroupManager), red = walk(stays);
  ok(own.every(([, a, b, team]) => a === null && b === null && team), '③ whoever left the list leads no more, by each of the four roads; put back on it, it is a member and leads nobody; the team stands', own);
  ok(red.every(([, a, b]) => a === null && b === LEAD), '③ red: a copy whose record keeps the name of a lead who left gives the lead back with the next add', red);
  const w = world(), r = w.tg.setTeamLead(w.T, ONE);
  ok(same(r, { lead: ONE, was: LEAD }) && w.lead() === ONE && w.raw().sessions.includes(LEAD), '③ another lead: the former one stays as a member', { r, on: w.raw().sessions });
  w.tg.setTeamLead(w.T, null); ok(w.lead() === null && w.raw().sessions.includes(ONE), '③ nobody leads: whoever led stays as a member');
  /** → [who leads, is the archived one on the list] at each step */
  const archived = (TG) => {
    const runs = new Set([LEAD]), x = world({ TG, more: { isLiveKey: (k) => runs.has(k) } }), out = [], look = () => out.push([x.lead(), x.raw().sessions.includes(LEAD)]); x.tg.noteArchived([]); look();
    x.tg.noteArchived([LEAD]); look(); x.tg.setTeamLead(x.T, LEAD); x.tg.noteArchived([LEAD, TWO]); look(); x.tg.noteArchived([TWO]); x.tg.noteArchived([TWO, LEAD]); look(); runs.clear(); x.tg.noteArchived([TWO, LEAD]); look(); return out;
  };
  const own2 = archived(TaskGroupManager), red2 = archived(without(STORE, ' else if (fresh.has(k)) as(put, () => this._leadsNoMore(k));', '', 'leads-until-it-ends').TaskGroupManager);
  ok(same(own2, [[LEAD, true], [null, true], [LEAD, true], [null, true], [null, false]]), '③ a lead that is archived while it runs leads no more from then on, and is a member until it ends; the person may put it back in the lead, and no later write of the archive list takes that away', own2);
  ok(same(red2[1], [LEAD, true]) && same(red2[4], [null, false]), '③ red: a copy that waits for its end lets it lead on, though the person was told that nobody does', red2);
}

// ── ④ no other agent, and no body ─────────────────────────────────────────────────────────────────────────────────────
{
  const N = '403 led_by_person_only', by = { bearer: true };
  const ACTS = [
    ['is changed', (w, id) => w.press('PATCH /api/tasks/:id', { id, body: { objective: 'x' }, ...by })],
    ['its members are written whole', (w, id) => w.press('PATCH /api/tasks/:id', { id, body: { sessions: [TWO] }, ...by })],
    ['is put away', (w, id) => w.press('PATCH /api/tasks/:id', { id, body: { archived: true }, ...by })],
    ['gets a member', (w, id) => w.press('POST /api/tasks/:id/bind', { id, body: { sessionKey: TWO }, ...by })],
    ['loses one', (w, id) => w.press('POST /api/tasks/:id/unbind', { id, body: { sessionKey: ONE }, ...by })],
    ['is told something in its log', (w, id) => w.press('POST /api/tasks/:id/progress', { id, body: { note: 'x' }, ...by })],
    ['is written over from a file', (w, id) => { const f = path.join(w.dataDir, 'over.md'); fs.writeFileSync(f, `---\nvibespace_task: ${id}\ntitle: From a file\n---\n\n## Objective\nother rules\n`); return w.press('POST /api/tasks/import', { body: { path: f }, ...by }); }],
    ['is deleted', (w, id) => w.press('DELETE /api/tasks/:id', { id, ...by })],
  ];
  const run = async (o = {}) => { const out = []; for (const [n, go] of ACTS) { const w = world(o), was = JSON.stringify(w.raw()), a = await go(w, w.T); out.push([n, a, JSON.stringify(w.raw()) === was, await go(w, w.G)]); } return out; };
  const own = await run(), red = await run({ TG: without(STORE, "_notByAgent(t) { if (TR.isTeam(t)) throw this._teamNo('led_by_person_only', t.id); }", '_notByAgent() { }', 'an-agent-acts-on-a-team').TaskGroupManager });
  ok(own.every(([, a, still, g]) => a === N && still && g === '200 -'), '④ each road of another agent is refused by name and leaves the team as it was, while an ordinary group takes the same act', own);
  ok(red.every(([, a, still]) => a === '200 -' && !still), '④ red: a copy without the guard lets each of them through', red);
  const w = world(), led = { lead: ONE, members: [] };
  w.tg.update(w.T, { led }); const G2 = w.tg.create({ title: 'With a record in its body', led }).id;
  const file = path.join(w.dataDir, 'a-team.md'); fs.writeFileSync(file, `---\nvibespace_task: ${w.T}\ntitle: From a file\n---\n\n# From a file\n`); quiet(() => w.tg.importFromFile(file));
  ok(w.lead() === LEAD && w.tg.ledOf(G2) === null && w.raw().title === 'From a file', '④ a body of a page writes no record, and a file of a group leaves the team\'s as it stands', { lead: w.lead(), title: w.raw().title });
  const bundle = { tasks: [{ id: w.T, title: 'A', sessions: [ONE], led }, { id: 'T-261227-another-one', title: 'B', sessions: [TWO], led: { lead: TWO, limits: { most: 3 }, folders: ['/srv/data'], seen: [{ agent: 'claude', folder: '/srv/data', is: 'x', at: 1 }] } }] };
  quiet(() => w.tg.importBundle(bundle, { bearer: true }));
  ok(w.lead() === LEAD && w.tg.ledOf('T-261227-another-one') === null, '④ a bundle of an agent leaves a team that stands as it is, and makes none');
  quiet(() => w.tg.importBundle(bundle));
  const B = w.tg.ledOf('T-261227-another-one');
  ok(w.lead() === ONE && B.lead === TWO && B.limits.most === 3 && !B.folders.length && !B.seen.length, '④ a backup that a person brings in brings its teams, with nobody\'s word on a folder of this machine', { lead: w.lead(), B });
}

// ── ④b who writes a member list ───────────────────────────────────────────────────────────────────────────────────────
{
  /** the store's own methods that write `sessions`, each with what it may do to a team's list */
  const WRITERS = { _migrateGroups: 'the groups of an older release: no team stood then', create: 'a new group, and a new team by the person\'s door', update: 'no agent of another conversation, and nobody who is of another team', bind: 'the same two', unbindKeys: 'takes out alone: the archive\'s road, and it says «person»', repairMemberNames: 'renames who is on a list written before the marks, and takes out',
    dropEarly: 'takes out alone: the window it was picked by shows an older conversation, which nobody picked', _importMembers: 'a backup that a person brings in', importBundle: 'the same, and it leaves out who is of another team here', placeMovesOn: 'a cleared chat: the window\'s new conversation beside the old one, unless it is of another team', rekeyConversation: 'the same conversation under its new id', importFromFile: 'a file names no members: the list goes on as it stands' };
  const lines = text(STORE).split('\n'), found = new Set(), HEAD = /^ {2}(?:async |static )?([A-Za-z_]\w*)\(.*\{\s*(?:\/\/.*)?$/;
  lines.forEach((l, i) => { if (/^\s*(?:\/\/|\*|\/\*)/.test(l) || !/\bsessions = |\bsessions: (?!new Set|\[\.\.\.\()/.test(l) || /\b(?:const|let) sessions = /.test(l)) return; for (let k = i; k >= 0; k--) { const m = HEAD.exec(lines[k]); if (m) { found.add(m[1]); return; } } found.add(`line ${i + 1}`); });
  ok(same([...found].sort(), Object.keys(WRITERS).sort()), '④b who writes a group\'s members in the store: each is known by name, with what it may do to a team; a new one is red until it has its word', { unknown: [...found].filter((k) => !(k in WRITERS)), gone: Object.keys(WRITERS).filter((k) => !found.has(k)) });
}

// ── ⑤ the names ───────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const NEW = 'claude:c-lead-2', tell = (tg, T) => { const r = tg._state.tasks[T].led; return JSON.stringify(r).split(`"${LEAD}"`).length - 1; };
  const go = (TG) => {
    const w = world({ TG });
    w.tg.writeLed(w.T, 'a trial', (l) => ({ ...TR.withMember(TR.withMember(l, ONE, { for: 'reads the plans', by: LEAD }, 5), LEAD, { for: 'led once' }, 3), manage: [{ to: LEAD, act: 'end', over: [ONE, LEAD], by: LEAD }], notFor: [{ key: ONE, door: 'connection', resource: 'cn-000000000001', by: LEAD, at: 1 }, { key: LEAD, door: 'connection', resource: 'cn-2', by: null, at: 1 }] }));
    const before = tell(w.tg, w.T); w.tg.rekeyConversation(LEAD, NEW); const got = { before, after: tell(w.tg, w.T), lead: w.lead(), row: w.tg.ledOf(w.T).manage[0], one: w.tg.ledOf(w.T).members.find((m) => m.key === ONE) };
    w.tg.rekeyConversation(ONE, 'claude:c-one-9'); return { ...got, over: (w.tg.ledOf(w.T).manage[0] || {}).over || [] };   // the lead's own name stands in no list of whom a right is over: the member's does
  };
  const own = go(TaskGroupManager), red = go(storeOver("manage: ['to', 'by', 'over']", "manage: ['to', 'by']", 'a-list-of-names-forgotten'));
  ok(own.before === 7 && own.after === 0 && own.lead === NEW && same(own.row.over, [ONE]) && same(own.over, ['claude:c-one-9']) && own.one.by === NEW && own.one.for === 'reads the plans' && red.after === 0 && !same(red.over, own.over), '⑤ a conversation whose id changed is named anew in every place of the record, and leads on (red: a copy that forgets one list)', { own, red: red.over });
  const two = TR.renamed({ lead: null, members: [{ key: 'webui:sess-1', for: 'the web page', by: LEAD, at: 9 }, { key: ONE, for: 'long ago', mode: 'plan', at: 2 }] }, 'webui:sess-1', ONE);
  ok(two.members.length === 1 && two.members[0].for === 'the web page' && two.members[0].mode === 'plan' && two.members[0].by === LEAD, '⑤ two rows of one member become one: the later word, and what the earlier one alone says', two.members);
  const lists = Object.keys(TR.read({ members: [], manage: [], notFor: [], follows: [], labels: [{ id: 'l-aaaa', name: 'Web' }], values: [{ at: 'team', k: 'effort', place: 'you', v: 'low' }], pays: [{ to: 'team', most: 5, till: 'never' }] })).filter((f) => ['members', 'manage', 'notFor', 'follows', 'labels', 'values', 'pays'].includes(f));
  ok(same(Object.keys(TR.NAMED).sort(), lists.sort()) && TR.renamed({ lead: LEAD }, ONE, TWO).lead === LEAD, '⑤ each list of rows the record is read with has its names listed');
  const w = world(), had = w.raw().led; w.tg.rekeyConversation('claude:c-nobody', 'claude:c-nobody-2'); ok(w.raw().led === had, '⑤ an id that no row names changes nothing');
  const past = { ...had, members: Array.from({ length: TR.ROWS_MAX + 3 }, (_, i) => ({ key: i === 1 ? ONE : `claude:gone-${i}`, at: i })) }, cut = TR.kept(past, w.raw().sessions).members;
  ok(cut.length === TR.ROWS_MAX && cut.some((m) => m.key === ONE) && !cut.some((m) => ['claude:gone-0', 'claude:gone-2', 'claude:gone-3'].includes(m.key)), '⑤ past the end of the rows the oldest of those who left go, and never a member\'s', cut.length);
}

// ── ⑥ a new team ──────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const w = world(), P = w.tg.create({ title: 'Works' }).id, told = []; w.tg._onChange = (c) => told.push(c);
  const lim = TR.limitsPlan({ most: 2 }).limits, N = w.tg.createTeam({ title: 'New', objective: 'The harbour', parents: [P] }, { limits: lim }).id, a = w.tg.ledOf(N);
  ok(told.length === 1 && a.making === true && a.lead === null && a.limits.most === 2 && same(w.raw(N).parents, [P]), '⑥ a new team is told of once: under its group, with its limits, nobody leading, and marked as being made', a);
  const F = 'webui:sess-new'; w.tg.setTeamLead(N, F);
  ok(!w.tg.ledOf(N).making && w.tg.ledOf(N).lead === F && w.raw(N).sessions.includes(F), '⑥ the mark goes with the write that names the lead, which may have no id of its own yet', w.tg.ledOf(N));
  w.tg.rekeyConversation(F, TWO); ok(w.tg.ledOf(N).lead === TWO, '⑥ …and it leads on by its own name');
  const acts = (tg, T) => [said(() => tg.setTeamLead(T, TWO)), said(() => tg.bind(T, TWO)), said(() => tg.update(T, { sessions: [LEAD, TWO] })), said(() => tg.setTeamLead(w.G, ONE)), said(() => tg.update(w.G, { parents: [T] })), said(() => tg.create({ title: 'x', parents: [T] }))];
  const before = JSON.stringify(w.raw());
  ok(same(acts(w.tg, w.T), ['in_other_team', 'in_other_team', 'in_other_team', 'no_team', 'team_no_parent', 'team_no_parent']) && JSON.stringify(w.raw()) === before, '⑥ a conversation of another team neither leads nor joins this one, an ordinary group has no lead, and nothing is put under a team', acts(w.tg, w.T));
  const shut = without(STORE, "if (other) throw this._teamNo('in_other_team', other); } }", '} }', 'a-conversation-of-two-teams').TaskGroupManager, x = world({ TG: shut }), y = x.tg.createTeam({ title: 'Y' }).id; x.tg.setTeamLead(y, ONE);
  ok(x.lead() === LEAD && x.tg.teamsWith(ONE).length === 2, '⑥ red: a copy without that question has a member of one team lead another');
  x.raw(x.G).parents = [x.T]; quiet(() => x.tg._healParents()); ok(!(x.raw(x.G).parents || []).length, '⑥ a hand on the file that puts a group under a team is healed as any other wrong parent');
}

// ── ⑥b a team that is put away ─────────────────────────────────────────────────────────────────────────────────────────
{
  /** T put away; meanwhile ONE is of another team, N */
  const away = (TG = TaskGroupManager) => { const w = world({ TG }); w.tg.update(w.T, { archived: true }); const N = w.tg.createTeam({ title: 'Second' }).id, of = w.tg.teamsWith(LEAD).length, joined = said(() => w.tg.setTeamLead(N, ONE)); return { w, N, of, joined }; };
  const back = (w, more = {}) => { try { w.tg.update(w.T, { archived: false, ...more }); return 'done'; } catch (e) { return [e.code, e.members]; } };
  const a = away(), was = JSON.stringify(a.w.raw()), no1 = back(a.w), still = JSON.stringify(a.w.raw()) === was, page = await a.w.press('PATCH /api/tasks/:id', { id: a.w.T, body: { archived: false } });
  ok(a.of === 0 && a.joined === 'done' && same(no1, ['members_elsewhere', [{ key: ONE, teamId: a.N, team: 'Second' }]]) && still && page === '409 members_elsewhere', '⑥b a team that is put away holds nobody: who was in it may lead another one; brought back meanwhile it stays away, and says who is where', { of: a.of, joined: a.joined, no1, page });
  a.w.tg.unbind(a.N, ONE); const there = back(a.w); ok(there === 'done' && a.w.lead() === LEAD && a.w.raw().sessions.includes(ONE), '⑥b nobody of it elsewhere any more: it comes back as it was, with its lead', there);
  const b = away(); ok(back(b.w, { sessions: [LEAD] }) === 'done' && same(b.w.raw().sessions, [LEAD]), '⑥b brought back and without that one, in one act');
  const holds = away(without(STORE, 'TR.isTeam(t) && !t.archived && Array.isArray(t.sessions)', 'TR.isTeam(t) && Array.isArray(t.sessions)', 'a-put-away-team-holds').TaskGroupManager);
  const lax = away(without(STORE, "if (members.length) throw Object.assign(this._teamNo('members_elsewhere', t.id), { members }); }", '}', 'nobody-asks-at-the-bringing-back').TaskGroupManager);
  ok(holds.joined === 'in_other_team' && back(lax.w) === 'done' && lax.w.tg.teamsWith(ONE).length === 2, '⑥b red: a copy whose put-away team holds on to its people, and one that asks nothing at the bringing back and has one conversation in two teams', { joined: holds.joined, two: lax.w.tg.teamsWith(ONE) });
  const w = world(), log = []; w.tg.importBundle({ tasks: [{ id: 'T-261227-a-backup', title: 'B', sessions: [ONE, TWO], led: { lead: ONE } }] }, { log: (m) => log.push(m) });
  ok(same(w.raw('T-261227-a-backup').sessions, [TWO]) && w.tg.ledOf('T-261227-a-backup').lead === null && w.raw().sessions.includes(ONE) && log.some((l) => /of another team here/.test(l)), '⑥b a backup\'s team comes without whoever is of a team here, and that is said', { on: w.raw('T-261227-a-backup').sessions, log });
  // a new member and what it is for, in one write
  const SAYS = { for: 'reads the plans', by: LEAD, mode: 'default' }, told = [], put = (TG) => { const x = world({ TG }); told.length = 0; x.tg._onChange = (c) => told.push(c); x.tg.bind(x.T, TWO, { by: 'start', since: Date.now(), says: SAYS }); const m = x.tg.ledOf(x.T).members.find((r) => r.key === TWO); return m ? [m.for, m.by, m.mode, m.modeAt > 0, told.length] : ['nothing', told.length]; };
  const own = put(), red = put(without(STORE, "const come = TR.isTeam(t) && back ? this._comeIn(t, t.led, [key]) : t.led, now1 = Date.now(), led = TR.isTeam(t) && says ? TR.withPicks(TR.withMember(come, key, says, now1), key, says.picks, says.by, now1) : come, meant = led === come ? null : TEAM_TRAIL.meantBy(come, led, id);", 'const led = t.led, meant = null;', 'the-words-stay-behind').TaskGroupManager);
  ok(same(own, ['reads the plans', LEAD, 'default', true, 1]) && same(red, ['nothing', 1]), '⑥b what is said of a new member lands with its place, told of once (red: a copy that leaves the words behind)', { own, red });
  const g = world(); g.tg.bind(g.G, TWO, { by: 'start', since: Date.now(), says: SAYS }); ok(g.raw(g.G).led === undefined, '⑥b in an ordinary group nothing is said of anybody');
}

// ── ⑥c a chat that was cleared ────────────────────────────────────────────────────────────────────────────────────────
{
  const NEW = 'claude:c-lead-2', set = (w) => w.tg.writeLed(w.T, 'a trial', (l) => ({ ...TR.withMember(TR.withMember(l, ONE, { for: 'reads the plans', by: LEAD }, 5), LEAD, { for: 'keeps the whole' }, 3), manage: [{ to: LEAD, act: 'end', over: [ONE], by: null }, { to: ONE, act: 'words', over: 'team', by: LEAD }] }));
  const go = (TG) => { const w = world({ TG }); set(w); const told = []; w.tg._onChange = (c) => told.push(c); const ids = w.tg.placeMovesOn(LEAD, NEW), L = w.tg.ledOf(w.T); return { w, told: told.length, ids: ids.length, lead: L.lead, on: w.raw().sessions, L, takes: (runs) => TR.takesPlace(w.raw().led, w.raw().sessions, (k) => runs.includes(k)) }; };
  const own = go(), rowOf = (k) => own.L.members.find((m) => m.key === k) || {};
  ok(own.lead === NEW && own.told === 1 && own.ids === 1 && same([...own.on].sort(), [LEAD, NEW, ONE].sort()) && rowOf(NEW).for === 'keeps the whole' && rowOf(ONE).by === NEW && same(own.L.manage.map((r) => [r.to, r.over, r.by]), [[NEW, [ONE], null], [ONE, 'team', NEW]]), '⑥c the lead\'s chat was cleared: the conversation its window goes on as leads, with the words, the rights and what hangs on them, in one write', own.L);
  ok(rowOf(LEAD).goneOn === NEW && same(own.takes([]), [ONE]) && same(own.takes([LEAD]), [ONE, LEAD].sort((a, b) => own.on.indexOf(a) - own.on.indexOf(b))), '⑥c the old one stays as an ordinary member, which takes a place only while it runs', { row: rowOf(LEAD), at: own.takes([LEAD]) });
  const once = JSON.stringify(own.L); own.w.tg.placeMovesOn(LEAD, NEW); ok(JSON.stringify({ ...own.w.tg.ledOf(own.w.T), members: own.w.tg.ledOf(own.w.T).members.map((m) => ({ ...m, at: 0 })) }) === JSON.stringify({ ...JSON.parse(once), members: JSON.parse(once).members.map((m) => ({ ...m, at: 0 })) }), '⑥c told of it twice it is the same', own.w.tg.ledOf(own.w.T));
  own.w.tg.placeMovesOn(NEW, 'claude:c-lead-3'); const three = own.w.tg.ledOf(own.w.T); ok(three.lead === 'claude:c-lead-3' && same(TR.takesPlace(own.w.raw().led, own.w.raw().sessions), [ONE]), '⑥c cleared again: the third one leads, and the two before it take no place', three.members);
  const m = world(); set(m); m.tg.placeMovesOn(ONE, 'claude:c-one-2'); const M = m.tg.ledOf(m.T); ok(M.lead === LEAD && M.members.find((r) => r.key === 'claude:c-one-2').for === 'reads the plans' && same(M.manage.map((r) => [r.to, r.over]), [[LEAD, ['claude:c-one-2']], ['claude:c-one-2', 'team']]), '⑥c a member\'s chat the same: its words, the rights it has and the ones over it', M);
  // …where nothing moves
  const o = world(), N = o.tg.createTeam({ title: 'Second' }).id, log = []; o.tg.setTeamLead(N, TWO); const was = JSON.stringify([o.raw(), o.raw(N)]), none = [o.tg.placeMovesOn(LEAD, TWO, { log: (l) => log.push(l) }), o.tg.placeMovesOn('claude:c-nobody', NEW), o.tg.placeMovesOn(LEAD, LEAD)];
  ok(none.every((ids) => !ids.length) && JSON.stringify([o.raw(), o.raw(N)]) === was && log.length === 1, '⑥c whoever is of another team by its own keeps to that, and it is said; a chat of no team, and one that goes on as itself, move nothing', { none, log });
  // what of its shares has not gone along yet stands in a row a clear: opened again and cleared once more, the old one owes two, each to whom it is owed
  const TWO2 = 'claude:c-one-2', THREE = 'claude:c-one-3', FOUR = 'claude:c-one-4', debts = (x) => x.tg.sharesOwed().map((d) => [d.from, d.to, d.owed]), twice = (TG) => { const x = world({ TG }); set(x); x.tg.placeMovesOn(ONE, TWO2); const first = debts(x); x.tg.sharesFollowed(x.T, { from: ONE, to: TWO2 }, 'vault'); x.tg.placeMovesOn(ONE, THREE); return { x, first, now: debts(x) }; };
  const d = twice(), dr = twice(storeOver('rows(follows, followRow).map((d) => (sameConversation(d.to, here) ? { ...d, to } : d))', 'rows(renamed(raw, here, to).follows, followRow)', 'a-debt-by-the-new-name'));
  ok(same(d.first, [[ONE, TWO2, 'all']]) && same(d.now, [[ONE, TWO2, 'vault'], [ONE, THREE, 'all']]), '⑥c a chat that is opened again and cleared once more: what the first clear owes is owed to the first one still', d.now); ok(!same(dr.now, d.now), '⑥c RED (the debt gets the new name with the rest): what waits in the vault is asked of the wrong one', dr.now);
  d.x.tg.placeMovesOn(TWO2, FOUR); const on = debts(d.x); d.x.tg.rekeyConversation(FOUR, 'claude:c-one-5'); const renamed1 = debts(d.x); for (const [from, to] of renamed1) d.x.tg.sharesFollowed(d.x.T, { from, to });
  ok(same(on, [[ONE, FOUR, 'vault'], [ONE, THREE, 'all'], [TWO2, FOUR, 'all']]) && same(renamed1.map((r) => r[1]), ['claude:c-one-5', THREE, 'claude:c-one-5']) && !debts(d.x).length && d.x.raw().led.follows === undefined, '⑥c what was owed to one that is cleared itself goes on to the next one, and follows an id that changes; paid, nothing of it stays', { on, renamed1 });
  const back = world(); set(back); back.tg.placeMovesOn(ONE, TWO2); back.tg.placeMovesOn(TWO2, ONE); ok(same(debts(back), [[TWO2, ONE, 'all']]), '⑥c a place that comes back to the old one: nothing is owed to itself', debts(back));
  // a start of the hub asks for every window again, for the one that was cleared first too
  const s = twice().x, held = JSON.stringify(s.tg.ledOf(s.T)), asks = s.tg.placeMovesOn(ONE, TWO2, { clearedAt: Date.now() - 60000 }), stands = JSON.stringify(s.tg.ledOf(s.T)) === held, red2 = s.tg.placeMovesOn(ONE, TWO2); ok(!asks.length && stands && red2.length === 1, '⑥c the place went on from the old one since: the earlier window, asked again at a start, takes nothing back. RED (asked without when that one was cleared): it goes over again', { asks, red2 });
  // whose shares go with who leaves
  const led = { follows: [{ from: ONE, to: TWO2, owed: 'vault' }, { from: LEAD, to: NEW, owed: 'all' }] }, leaves = (...k) => ['exit', 'vault-use'].map((door) => TR.sharesLeft(led, k, door).sort());
  ok(same([leaves(ONE), leaves(TWO2), leaves(ONE, TWO2), leaves(LEAD), leaves(NEW), leaves(TWO)], [[[ONE], []], [[TWO2], [ONE, TWO2]], [[ONE, TWO2], [ONE, TWO2]], [[], []], [[NEW, LEAD].sort(), [NEW, LEAD].sort()], [[TWO], [TWO]]]), '⑥c who leaves takes along what is owed to it by the name it had before; the old one alone takes nothing of what is owed to one that stays', [leaves(ONE), leaves(TWO2), leaves(LEAD), leaves(NEW)]);
  const g = world(); g.tg.placeMovesOn(LEAD, NEW); ok(same(g.raw(g.G).sessions.filter((k) => k === NEW), []), '⑥c in an ordinary group no place goes along: that is its own rule');
  const alone = go(storeOver("const next = withTold(withMember(kept.length ? { ...along, notFor: [...along.notFor, ...kept] } : along, from, { for: had ? had.for : '', goneOn: to }, at), from, had && had.told, at), due", 'const next = along, due', 'the-old-one-is-not-marked')), left = go(without(STORE, 't.led = TR.movedOn(t.led, from, to, Date.now());', '', 'the-place-stays-behind').TaskGroupManager);
  ok(same(alone.takes([]).length, 2) && left.lead === LEAD, '⑥c red: a copy that does not mark the old one loses a place to it for good; one that moves nothing leaves the team to a conversation nobody sees', { takes: alone.takes([]), lead: left.lead });
}

// ── ⑥d not for this one ───────────────────────────────────────────────────────────────────────────────────────────────
{
  const GM = require('../src/grant-model.js'), LINK = { door: 'connection', resource: 'cn-000000000001' }, SITE = { door: 'browser-login', resource: 'https://shop.example.test#alice' }, QUIET = { shares: false }, NEW = 'claude:c-one-2';
  const put = (w, key, what, by = null) => w.tg.writeLed(w.T, 'a trial', (l) => TR.withNot(l, key, what, { by, at: 5 })), rowsOf = (w) => w.tg.ledOf(w.T).notFor.map((r) => [r.key, r.shares === false ? 'shares' : r.all ? 'all' : r.resource, r.by]);
  /** the lists of one asker, as a door gets them */
  const lists = (w, key) => { const g = w.tg.grantGroupsOf(w.tg.memberIds({ sessionKey: key })); return { own: g.ids, above: g.inherited }; }, opens = (l, things, id) => { const v = GM.admits([{ door: 'connection', resource: 'cn-000000000001', to: [{ kind: 'group', id }], except: [] }], { conversationKeys: ['c-one'], groupIds: l.own, inheritedGroupIds: l.above }, things); return v.ok ? 'in' : v.kept ? 'kept' : v.code; };
  const w = world(), P = w.tg.create({ title: 'Works' }).id; w.tg.update(w.T, { parents: [P] }); w.tg.unbind(w.G, ONE);
  ok(put(w, ONE, LINK) && !put(w, ONE, LINK) && put(w, TWO, LINK, ONE) && !put(w, TWO, LINK, LEAD) && put(w, TWO, LINK) && put(w, ONE, QUIET) && same(rowsOf(w), [[ONE, 'cn-000000000001', null], [TWO, 'cn-000000000001', null], [ONE, 'shares', null]]), '⑥d one row a member and thing; said again by the lead over a member\'s word it is the lead\'s, and no member writes over another\'s', rowsOf(w));
  const one = lists(w, ONE), lead = lists(w, LEAD); ok(same(one, { own: [w.T, `${w.T}#not:connection:cn-000000000001`], above: [P, `${P}#not:connection:cn-000000000001`] }) && same([...lead.own].sort(), [w.T, w.G].sort()) && same(lead.above, [P]), '⑥d it stands beside the team in that member\'s own lists, and beside the group above that it reaches by the team alone; whoever leads has none', { one, lead });
  ok(same([opens(one, null, w.T), opens(one, null, P), opens(one, [SITE], w.T), opens(lead, null, w.T)], ['kept', 'kept', 'in', 'in']), '⑥d a row that names the team, or the group above, does not let that member have the thing; every other thing stands');
  w.tg.bind(P, ONE); const both = lists(w, ONE); ok(opens(both, null, P) === 'in' && opens(both, null, w.T) === 'kept', '⑥d a member that is of the group above by itself has what that group has', both); w.tg.unbind(P, ONE);
  const early = [w.T]; ok(same(w.tg.grantGroupsOf(early, ONE).ids, one.own) && same(w.tg.grantGroupsOf(early).ids, [w.T]) && same(w.tg.grantGroupsOf(one.own, LEAD).ids, [w.T]), '⑥d a list written down with a request before the word was said has it as soon as it is judged for that one, and another\'s list has it not', w.tg.grantGroupsOf(early, ONE));
  const told = []; w.tg._onChange = (c) => told.push(c); w.tg.writeLed(w.T, 'a trial', (l) => TR.withoutNot(l, ONE, LINK)); ok(told.length === 1 && same(lists(w, ONE).own, [w.T]) && same(rowsOf(w), [[TWO, 'cn-000000000001', null], [ONE, 'shares', null]]), '⑥d taken back it is gone, with nothing else of that member, and the doors hear of it as of any other change of a team', { told: told.length, rows: rowsOf(w) }); w.tg._onChange = null;
  ok(TR.mayShare(w.raw().led, LEAD) && !TR.mayShare(w.raw().led, ONE) && TR.mayShare(w.raw().led, TWO), '⑥d «it shares nothing» is said of one, and keeps no thing from it');
  // who leads, who is cleared, who left
  put(w, ONE, LINK); w.tg.setTeamLead(w.T, ONE); ok(same(rowsOf(w), [[TWO, 'cn-000000000001', null]]) && same(lists(w, ONE).own, [w.T]), '⑥d whoever leads from now on is kept from nothing, and nothing of it comes back when another leads', rowsOf(w));
  const c = world(); put(c, ONE, LINK, LEAD); put(c, ONE, QUIET); c.tg.placeMovesOn(ONE, NEW); const cleared = rowsOf(c); c.tg.placeMovesOn(ONE, NEW);
  ok(same(cleared, [[NEW, 'cn-000000000001', LEAD], [NEW, 'shares', null], [ONE, 'cn-000000000001', LEAD], [ONE, 'shares', null]]) && same(rowsOf(c), cleared), '⑥d a member\'s chat was cleared: it holds for the conversation the window goes on as, and for the old one, each once, told of it twice too', rowsOf(c));
  const two = TR.renamed({ lead: null, notFor: [{ key: 'webui:sess-1', ...LINK, by: LEAD, at: 1 }, { key: ONE, ...LINK, by: null, at: 2 }] }, 'webui:sess-1', ONE).notFor; ok(two.length === 1 && two[0].by === null, '⑥d two rows of one member and thing become one, the lead\'s', two);
  const many = Array.from({ length: TR.NOTS_MAX }, (_, i) => ({ key: i % 2 ? ONE : 'claude:gone', door: 'connection', resource: `cn-${i}`, by: null, at: 1 })), full = { lead: LEAD, notFor: many };
  ok(TR.notsFull(full) && TR.withNot(full, ONE, SITE) === full && TR.kept(full, [LEAD, ONE]).notFor.length === TR.NOTS_MAX / 2 && TR.kept({ ...full, notFor: many.slice(1) }, [LEAD, ONE]).notFor.length === TR.NOTS_MAX - 1, '⑥d a full list takes no more, for none may go in silence; what was said of those who left goes then, and not before');
  // what cannot be read
  const torn = [['the list is a word', 'no'], ['a row with no thing', [{ key: ONE }]], ['a thing with half a name', [{ key: ONE, door: 'connection' }]], ['«shares» is a word', [{ key: ONE, shares: 'no' }]]], holds = (raw, k = ONE) => { const x = world(); x.raw().led = { ...x.raw().led, notFor: raw }; return `${opens(lists(x, k), null, x.T)} ${TR.mayShare(x.raw().led, k)}`; };
  ok(torn.every(([, raw]) => holds(raw) === 'kept false') && torn.every(([, raw]) => holds(raw, LEAD).startsWith('in')) && holds([{ key: 7, ...LINK }]) === 'in true' && holds(null) === 'in true', '⑥d a word that cannot be read keeps everything of the team\'s from that member until it is read; a row that names nobody says nothing', torn.map(([n, raw]) => [n, holds(raw)]));
  // …red
  const seen = (TG) => { const x = world({ TG }), Q = x.tg.create({ title: 'Works' }).id; x.tg.update(x.T, { parents: [Q] }); x.tg.unbind(x.G, ONE); put(x, ONE, LINK); const l = lists(x, ONE); return [opens(l, null, x.T), opens(l, null, Q), opens({ own: x.tg.grantGroupsOf([x.T], ONE).ids, above: [] }, null, x.T)]; };
  const reds = { none: seen(without(STORE, '...this._keptMarks(mine, [a.sessionKey, ...(a.alsoKeys || [])]), ', '', 'the-list-says-nothing').TaskGroupManager), above: seen(without(STORE, "inherited.push(...kept.filter((x) => x.id === team).map((x) => markNot(up, x.thing)));", '{ }', 'the-group-above-is-forgotten').TaskGroupManager), late: seen(without(STORE, 'who ? splitGroups(this._keptMarks(plain, [String(who)])).not : handed.not', 'handed.not', 'a-list-of-that-day').TaskGroupManager) };
  ok(same(seen(TaskGroupManager), ['kept', 'kept', 'kept']) && same(reds.none, ['in', 'in', 'kept']) && same(reds.above, ['kept', 'in', 'kept']) && same(reds.late, ['kept', 'kept', 'in']), '⑥d red: a copy whose lists do not say it, one that forgets the group above (the thing is had by that road), and one that judges a list as it was written down', reds);
  // a thing that has another name from now on (a window that is started again): what is kept is kept by the new one
  const mv = world(), notsOf = () => mv.tg.ledOf(mv.T).notFor.map((r) => [r.key, r.door, r.resource, r.by]); mv.tg.writeLed(mv.T, 'a trial', (l) => ({ ...l, notFor: [{ key: ONE, door: 'window', resource: 'win-1', by: null, at: 1 }, { key: ONE, door: 'window', resource: 'win-2', by: LEAD, at: 2 }, { key: ONE, door: 'connection', resource: 'win-1', by: null, at: 3 }, { key: ONE, shares: false, by: null, at: 4 }] }));
  const moved1 = mv.tg.thingMovesOn('window', 'win-1', 'win-2'), again1 = mv.tg.thingMovesOn('window', 'win-1', 'win-2'); ok(moved1 === 1 && again1 === 0 && same(notsOf(), [[ONE, 'window', 'win-2', null], [ONE, 'connection', 'win-1', null], [ONE, undefined, undefined, null]]), '⑥d a window that is started again: what is kept from a member by its old number is kept by the new one, once, and the lead\'s word stays; another door\'s thing of that name is not it', notsOf());
}

// ── ⑥e who may do what to whom ────────────────────────────────────────────────────────────────────────────────────────
{
  const C = 'claude:c-three', row = (over, more = {}) => ({ to: ONE, act: 'end', over, by: null, ...more }), at0 = { lead: LEAD, later: 'of a newer hub' }, laid = (raw, ...rows) => rows.reduce((l, r) => TR.withManage(l, r, 7), raw), is = (raw) => raw.manage.map((r) => [r.to, r.act, r.over, r.by, r.pass]);
  const one = laid(at0, row([TWO])), more = laid(one, row(['own', C]), row([C, 'own', TWO], { pass: true })), all = laid(more, row('team', { pass: true })), again = laid(more, row(['claude:c-three', TWO]));
  ok(same(is(one), [[ONE, 'end', [TWO], null, false]]) && same(is(more), [[ONE, 'end', [TWO, 'own', C], null, true]]) && same(is(all), [[ONE, 'end', 'team', null, true]]) && again === more && laid(all, row([TWO])) === all && one.later === at0.later && at0.manage === undefined, '⑥e said again it adds to what stands there: another name, «may be passed on», the whole team; what stands already writes nothing', { more: is(more), all: is(all) });
  // «may be passed on» is one word for the whole row
  const no = { on: laid(one, row([C], { pass: true })), off: laid(more, row('team')), less: laid(more, row([C])), free: laid(at0, row([], { act: 'open' }), row([], { act: 'open', pass: true })) }, wide = without(RECORD, '  if (passClash(raw, row)) return raw;\n', '', 'what-goes-on-grows'), grown = wide.withManage(one, row([C], { pass: true }), 7);
  ok(no.on === one && no.off === more && no.less === more && no.free.manage[0].pass === true && TR.passClash(one, row([C], { pass: true })).pass === false && TR.passClash(one, row([C, TWO], { pass: true })) === null && TR.passClash(one, row([C], { by: LEAD, pass: true })) === null && same(is(grown), [[ONE, 'end', [TWO, C], null, true]]), '⑥e over one with it and over another without it is not written, for neither was said of both (red: a copy that writes it, and the first one may be passed on by nobody\'s word)', { on: is(no.on), off: is(no.off), red: is(grown) });
  const mixed = laid(more, row([TWO], { by: LEAD }), row([], { act: 'open' }), row([C], { act: 'open' }), row([TWO], { to: C }));
  ok(mixed.manage.length === 4 && same(mixed.manage.filter((r) => r.act === 'open').map((r) => r.over.length <= 1), [true]) && laid(at0, row('all')) === at0 && laid(at0, row([TWO], { act: 'delete' })) === at0 && laid(at0, row([TWO], { by: undefined })) === at0, '⑥e a row of its own for another giver, another right, another member; one that says nothing readable is not written', is(mixed));
  // taken back: whose, over whom, and only that it goes on
  const mine = (k) => k === null, cut = (raw, o) => TR.withoutManage(raw, { to: ONE, act: 'end', ...o }, 9), some = cut(mixed, { mine, from: [TWO, 'own'] }), keeps = cut(mixed, { mine, pass: true });
  ok(same(is(cut(mixed, { mine })).map((r) => [r[0], r[1], r[3]]), [[ONE, 'end', LEAD], [ONE, 'open', null], [C, 'end', null]]) && same(is(some)[0], [ONE, 'end', [C], null, true]) && some.manage.length === 4 && cut(mixed, { mine, from: [TWO, 'own', C] }).manage.length === 3 && same(is(keeps)[0], [ONE, 'end', [TWO, 'own', C], null, false]), '⑥e taken back whole, over some of them, over all of them, and only that it may be passed on; every other row stands', { some: is(some), keeps: is(keeps) });
  ok(cut(mixed, { mine, from: [LEAD] }) === mixed && cut(mixed, { act: 'words' }) === mixed && cut(cut(mixed, { mine, pass: true }), { mine, pass: true }).manage[0].pass === false && cut(all, { mine, from: [TWO] }) === all, '⑥e what it has not is not taken, and the whole team is no list of names');
  // the person's form
  const form = TR.withRights(mixed, ONE, [{ act: 'set', over: [TWO], pass: true }, { act: 'report', over: [], pass: false }], 11);
  ok(same(is(form).map((r) => [r[0], r[1], r[3]]), [[ONE, 'end', LEAD], [C, 'end', null], [ONE, 'set', null], [ONE, 'report', null]]) && is(TR.withRights(form, ONE, [], 12)).length === 2, '⑥e saved from the form: the rows from the lead\'s place are the ones it says, what another member gave stays, and so does everybody else\'s', is(form));
  const F = (rows) => TR.rightsFacts(rows).map((f) => f.join(' ')).sort(); ok(same(F([{ act: 'end', over: [C, TWO], pass: true }]), F([{ act: 'end', over: [TWO, C], pass: true }])) && !same(F([{ act: 'end', over: [C], pass: true }]), F([{ act: 'end', over: [C], pass: false }])) && !same(F([{ act: 'end', over: 'team', pass: false }]), F([{ act: 'end', over: [], pass: false }])), '⑥e two forms that say the same are the same facts, in whatever order; «may be passed on» and the whole team are facts of their own');
  // who leaves, and who comes back
  const go = (TG) => { const w = world({ TG }); w.tg.bind(w.T, TWO); w.tg.bind(w.T, C); w.tg.writeLed(w.T, 'a trial', (l) => laid(l, row([TWO], { pass: true }), row(['own', C], { to: TWO, act: 'words', by: ONE }), row([ONE, C], { to: TWO, act: 'set' }), row([ONE], { to: C, act: 'set' }))); w.tg.unbind(w.T, ONE); w.tg.bind(w.T, ONE); return is(w.raw().led).map((r) => [r[0], r[1], r[2]]); };
  const own = go(TaskGroupManager), red = go(storeOver('!raw.manage.every(stays)', 'false', 'the-rows-of-who-left-stay')); ok(same(own, [[TWO, 'set', [C]]]) && red.some((r) => r[0] === ONE), '⑥e whoever leaves the team has no right in it, gave none, and nobody has one over it by its name; coming back gives nothing back (red: a copy that leaves those rows)', { own, red });
  const named = go(storeOver('manageWithout(next.manage, (k) => !here.has(conversationOf(k) || k))', 'next.manage', 'a-name-that-left-stays')); ok(named.filter((r) => r[1] === 'set').length === 2 && named.some((r) => r[2].includes(ONE)), '⑥e red: a copy that leaves its name in the rows of others: put back into the team, it is under them again', named);
  // whoever comes to lead is named by no row, and one that is put away while it runs manages nobody from then on
  const base = laid(at0, row([TWO, C]), row([C], { to: TWO }), row('team', { to: C, act: 'words', by: TWO })), led = TR.withLead(base, C), away = TR.managesNoMore(base, TWO); ok(same(is(led).map((r) => [r[0], r[2]]), [[ONE, [TWO]]]) && same(is(away).map((r) => r[0]), [ONE]) && TR.managesNoMore(base, 'claude:c-none') === base && base.manage.length === 3, '⑥e nobody acts on whoever leads, so no row names it from then on; and one that is put away while its program runs has no right and gave none', { led: is(led), away: is(away) });
  { const by = (TG) => { const w = world({ TG }); w.tg.bind(w.T, TWO, { by: 'start', since: Date.now(), says: { for: 'x', by: ONE } }); w.tg.unbind(w.T, TWO); w.tg.bind(w.T, TWO); return (w.raw().led.members.find((r) => r.key === TWO) || {}).by; }; ok(by(TaskGroupManager) === null, '⑥e whoever was taken out and is put back by the person is none that somebody opened itself', by(TaskGroupManager)); }
  // their end
  const many = { lead: LEAD, manage: Array.from({ length: TR.MANAGE_MAX }, (_, i) => ({ to: `claude:m-${i}`, act: 'end', over: [TWO], by: null, pass: false, at: 1 })) }, was = { ...row([C]), to: 'claude:m-3' };
  ok(!TR.manageRoom(many, [row([TWO])]) && laid(many, row([TWO])) === many && TR.manageRoom(many, [was]) && laid(many, was).manage[3].over.length === 2 && TR.manageRoom({ ...many, manage: many.manage.slice(2) }, [row([TWO]), row([TWO], { act: 'set' })]) && !TR.manageRoom({ ...many, manage: many.manage.slice(1) }, [row([TWO]), row([TWO], { act: 'set' })]), '⑥e a full list takes no new row, and says so before it is asked; one that stands there is added to all the same');
}

// ── ⑦ the teams of 2.369.462 ──────────────────────────────────────────────────────────────────────────────────────────
{
  const group = (id, sessions, more = {}) => ({ id, title: id, kind: 'task', archived: false, attention: null, objective: '', backlog: [], progress: [], sessions, ctx: [], colorSeq: 1, createdAt: 1, updatedAt: 1, contentUpdatedAt: 1, ...more });
  const place = (id, of, key, sessions, more = {}) => group(id, sessions, { objective: 'words for the lead', team: { of, key, ...more } });
  const T = { stands: 'T-261226-stands', taken: 'T-261226-taken', half: 'T-261226-half', plain: 'T-261226-plain', under: 'T-261226-under' };
  const store = () => ({ version: 1, tasks: Object.fromEntries([group(T.stands, [LEAD, ONE, TWO]), place('T-261226-m1', T.stands, 'ak-1', [LEAD]), group(T.taken, [ONE]), place('T-261226-m2', T.taken, 'ak-2', [ONE]), group(T.half, ['claude:c-half']), place('T-261226-m3', T.half, null, [], { making: true }), group(T.plain, [ONE]), place('T-261226-m4', 'T-261226-is-gone', 'ak-4', [LEAD]), group(T.under, [TWO], { parents: [T.stands, T.plain] })].map((t) => [t.id, t])) });
  const keys = { keys: [{ id: 'ak-1', team: T.stands, limits: { cwdRoots: ['/srv/web'], agents: ['claude'], models: ['default', 'sonnet'], accounts: ['subscription'], running: 3 } }, { id: 'ak-2', team: T.taken, revokedAt: 7, limits: { cwdRoots: ['/srv/web'] } }, { id: 'ak-x', limits: {} }],
    opened: [{ keyId: 'ak-1', conversationId: 'c-one', at: 5, asker: 'c-lead' }, { keyId: 'ak-x', conversationId: 'c-two', at: 6, asker: 'c-lead' }, { keyId: 'ak-1', conversationId: 'c-left', at: 4, asker: 'c-lead' }] };
  let n = 0;
  /** one instance with that store on its disk; `live`: the hub's store over it, else the file alone → its migration, run */
  const instance = ({ live = true, keysText = JSON.stringify(keys), MIG = require('../' + MIGS) } = {}) => {
    const root = path.join(ROOT, `m${++n}`), data = path.join(root, 'data'), f = path.join(data, 'task-groups.json'); fs.mkdirSync(data, { recursive: true });
    fs.writeFileSync(f, JSON.stringify(store())); if (keysText !== null) fs.writeFileSync(path.join(data, 'automation-keys.json'), keysText);
    const tg = live ? quiet(() => new TaskGroupManager({ dataDir: data, homeDir: path.join(ROOT, 'home') })) : null;
    const run = () => quiet(() => { try { return MIG.create({ rootDir: root, serverNotice() { }, tasks: tg }).MIGRATIONS.find((m) => m.id === '2026-12-team-record').run(); } catch (e) { return { threw: e.code || e.message }; } });
    return { run, all: () => (live ? tg._state.tasks : JSON.parse(fs.readFileSync(f, 'utf8')).tasks), aside: path.join(data, 'archive', 'ready-made-teams.json'), tg };
  };
  const DUE = { lead: LEAD, most: 3, claude: { on: true, by: 'only', not: [], only: ['sonnet'], effort: null, accounts: 'subscription' }, codex: false, folders: ['/srv/web'], members: [[ONE, LEAD]] };
  const told = (all) => { const t = all[T.stands], r = TR.read(t.led, t.sessions); return { lead: r.lead, most: r.limits.most, claude: TR.agentLimits(r.limits, 'claude'), codex: TR.agentLimits(r.limits, 'codex').on, folders: r.folders, members: r.members.map((m) => [m.key, m.by]) }; };
  for (const live of [true, false]) {
    const w = instance({ live }), owed = live && w.tg.oldTeamsStand(), rep = w.run(), all = w.all(), road = live ? 'through the hub\'s store' : 'in the file alone';
    ok(same([rep.teams, rep.gone], [2, 4]) && same(told(all), DUE), `⑦ ${road}: a team whose key stood has its lead, whom that key opened, its folder, and limits no wider than the key's`, { rep, told: told(all) });
    ok(TR.read(all[T.taken].led, all[T.taken].sessions).lead === null && !TR.isTeam(all[T.half]) && !TR.isTeam(all[T.plain]) && same(all[T.plain], store().tasks[T.plain]), `⑦ ${road}: where the person took the key back nobody leads; a team never made whole is an ordinary group, and an ordinary one is not touched`);
    const aside = JSON.parse(fs.readFileSync(w.aside, 'utf8'));
    ok(!Object.values(all).some((t) => t.team) && same(Object.keys(aside), ['T-261226-m1', 'T-261226-m2', 'T-261226-m3', 'T-261226-m4']) && aside['T-261226-m1'][0].objective === 'words for the lead', `⑦ ${road}: the hidden groups are gone and set aside whole`, Object.keys(aside));
    const under = all[T.under], notes = (under.progress || []).map((p) => p.note); ok(same(rep.unlinked, [T.under]) && same(under.parents, [T.plain]) && (!live || (notes.length === 1 && /which is a team now/.test(notes[0]) && notes[0].includes(T.stands))), `⑦ ${road}: a group that stood under one of them does so no more, for nothing stands under a team; its other parent stays${live ? ', and its own log says it' : ''}`, { unlinked: rep.unlinked, parents: under.parents, notes });
    if (live) ok(owed === true && w.tg.oldTeamsStand() === false, '⑦ before that run such a team stands here, so its key is still needed; behind it none does', { owed, now: w.tg.oldTeamsStand() });
    ok(same(w.run(), { teams: 0, gone: 0, via: live ? 'store' : 'file' }) && same(told(w.all()), DUE), `⑦ ${road}: run again it finds nothing to do`);
  }
  const torn = instance({ keysText: '{"keys": [' }), was = JSON.stringify(torn.all()), r = torn.run();
  ok(r.threw === 'migration-input-unread' && JSON.stringify(torn.all()) === was && !fs.existsSync(torn.aside), '⑦ keys that cannot be read are not «there was no key»: nothing moves, nothing is set aside, and the next start tries again', r);
  const none = instance({ keysText: null }); none.run(); ok(TR.read(none.all()[T.stands].led, none.all()[T.stands].sessions).lead === null, '⑦ no list of keys at all: nobody leads');
  const f = MK.write(RECORD, anchored(text(RECORD), 'k.id === m.team.key && k.team === T.id && !k.revokedAt', 'k.id === m.team.key && k.team === T.id', 'a-key-taken-back'), 'a-key-taken-back'), store2 = MK.load(STORE, anchored(text(STORE), "require('./team-record.js')", `require(${JSON.stringify(f)})`, 'a-key-taken-back'), 'a-key-taken-back').TaskGroupManager;
  const red = quiet(() => new store2({ dataDir: path.join(ROOT, 'm-red'), homeDir: path.join(ROOT, 'home') })); red._state = store(); red.oldTeams({ keys });
  ok(red.ledOf(T.taken).lead === ONE, '⑦ red: a copy that does not ask whether the key was taken back makes a lead of whoever held it');
}
report();
