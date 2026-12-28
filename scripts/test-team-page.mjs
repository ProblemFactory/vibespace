#!/usr/bin/env node
// test-team-page — A TEAM ON THE PAGE, WHAT CAN BE JUDGED WITHOUT ONE (row B-5418, 主开发 r18278 / r18288, lane bl-design; src/lib/team-model.js, team-words.js, sidebar-team.js, team-window.js).
//   ① where a team is drawn: inside the first group above it that is at work, else as a block of its own; one that is being made nowhere
//   ② what a member does now, and what its team's line says of all of them
//   ③ the limits as a form holds them: what the page sends the hub takes, and says the same; the two lists of models each keep their entries
//   ④ a choice in a list of models means to the hub what it says on the page
//   ⑤ what still misses before a team can be made · ⑥ every answer of the hub's doors has its sentence, in each language
//   ⑦ before a lead is archived, or taken out by hand, its team is named; a yes never undoes what another page did meanwhile · ⑧ who of a team is on the list, and which of them leads · ⑨ every press of the team's window does something
//   ⑩ what the lead's card says of the members follows them, with no redraw of the list · ⑪ the form's press: an answer that is late lets another form be, a start that is refused leaves what was entered
//   ⑮ (主开发 r18598) who stands in a block, once and in the order that ▶ starts them; a team under a filter; the limits as the window closes; what is said where nothing may be opened; a chat that leads a new team from its own card
//   ⑫ looked at as a team and turned back, a form has its machine again · ⑬ of one team alone · ⑭ a tick that the hub refused goes back
//   ⑮ what a member may use, on its page (src/lib/team-uses.js): which press stands beside a thing, that it is sent once, what is said and read again
//   ⑯ CLOSED, AS IT SHIPS (主开发 r18771): nobody makes a team, on the hub nor by any door of the page; without a team everything is as in 2.369.463, and a team that stands is whole
//   ⑰ what a member may do to the others (src/lib/team-managing.js): its chips, and a form that sends back what it read
// Run: node scripts/test-team-page.mjs   (the page itself, with its windows: test-team-page-chrome)
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { dictEntries } from './i18n-extract.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), href = (f) => pathToFileURL(f).href;
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), MK = mutantCopies('team-page', REPO);
const MODEL = 'src/lib/team-model.js', WORDS = 'src/lib/team-words.js', SIDE = 'src/lib/sidebar-team.js', WINDOW = 'src/lib/team-window.js', FORM = 'src/lib/new-session-team.js';
const without = async (f, from, to, name) => import(href(MK.write(f, anchored(text(f), from, to, name), name, { esm: true })));
/** a module of the page over this suite's own answers, words and questions (`globalThis.__page`), `pairs` changed in it besides */
const stand = async (f, line, name, ...pairs) => import(href(MK.write(f, pairs.reduce((s, [from, to]) => anchored(s, from, to, name), anchored(text(f), line, 'const { fetchJson, showToast, showConfirmDialog } = globalThis.__page, escHtml = String;', name)), name, { esm: true })));
const turn = () => new Promise((done) => setImmediate(done));
globalThis.__page = { fetchJson: (...a) => globalThis.__page.hub(...a), showToast: (...a) => globalThis.__page.say(...a), showConfirmDialog: (...a) => globalThis.__page.question(...a) };
const TM = await import(href(path.join(REPO, MODEL))), TW = await import(href(path.join(REPO, WORDS))), TS = await import(href(path.join(REPO, SIDE)));
const TR = require('../src/team-record.js'), TO = require('../src/team-opening.js'), PRESS = require('../src/server/team-press.js'), STAMP = require('../src/list-stamp.js');

const led = (more = {}) => ({ lead: 'claude:l', limits: TR.limitsOf({}), members: [], ...more });
console.log('① where a team is drawn');
{
  const list = [{ id: 'g1' }, { id: 't1', led: led(), parents: ['g1'] }, { id: 'g2', archived: true }, { id: 't2', led: led(), parents: ['g2'] }, { id: 't3', led: led(), parents: ['g2', 'g1'] }, { id: 't4', led: led() }, { id: 't5', led: led({ lead: null, making: true }), parents: ['g1'] }, { id: 't6', led: led(), archived: true, parents: ['g1'] }, { id: 't7', led: led(), parents: ['g-elsewhere'] }];
  const at = (M) => { const r = M.blocksOf(list); return { blocks: r.blocks.map((g) => g.id), inside: [...r.inside].map(([k, v]) => [k, v.map((g) => g.id)]) }; }, want = { blocks: ['g1', 'g2', 't2', 't4', 't6', 't7'], inside: [['g1', ['t1', 't3']]] };
  ok(same(at(TM), want), 'in the block of the first group above it that is at work, else by itself; what is put away and what is being made stand as such', at(TM));
  ok(same(TM.parentsFor(list).map((g) => g.id), ['g1']), 'a new team may belong to a group that is at work, never to a team', TM.parentsFor(list).map((g) => g.id));
  const R1 = await without(MODEL, 'if (isMaking(g)) continue;', '', 'draws-what-is-being-made'), R2 = await without(MODEL, 'return up && !up.archived && !isTeam(up);', 'return !!up;', 'inside-what-is-put-away');
  ok(at(R1).inside[0][1].includes('t5'), 'RED (a team that is being made is drawn): it stands there without a lead', at(R1)); ok(at(R2).inside.some(([k]) => k === 'g2'), 'RED (inside whatever is above it): it is drawn in a group that is put away, where nobody looks', at(R2));
}

console.log('② what a member does');
{
  const table = (M) => [{ runs: true, turn: 'running' }, { runs: true, turn: 'waiting' }, { runs: true, turn: 'idle' }, { runs: true }, { runs: true, turn: 'idle', state: 'needs-input' }, { runs: true, turn: 'running', asks: 1 }, { runs: false, asks: 2 }, { runs: false, state: 'needs-input' }, { runs: false, turn: 'running' }, {}].map((x) => M.doesNow(x));
  const want = ['works', 'waits', 'rests', 'rests', 'waits', 'waits', 'waits', null, null, null]; ok(same(table(TM), want), 'it works while its turn runs, it waits where it asked the person, a question in For you stands without it, and what it declared ends with it', table(TM));
  ok(same(TM.lineOf(table(TM)), { n: 10, busy: 1, waits: 4 }), 'the line counts them all, the ones at work and the ones that wait', TM.lineOf(table(TM)));
  const R = await without(MODEL, "if (asks > 0) return 'waits'; if (!runs) return null;", "if (asks > 0) return 'waits';", 'a-state-outlives-its-run'); ok(R.doesNow({ runs: false, state: 'needs-input' }) === 'waits', 'RED (an end is not asked for): one that is stopped waits for ever');
  // a terminal's turn is followed by nobody, and the hub's list says «idle» of it whatever it does
  const term = (M) => [{ mode: 'terminal', turn: 'idle' }, { mode: 'terminal', turn: 'idle', state: 'working' }, { mode: 'terminal', turn: 'idle', state: 'done' }, { mode: 'terminal', turn: 'idle', state: 'blocked' }, { mode: 'chat', turn: 'idle', state: 'working' }, { mode: 'chat', turn: 'running' }, { mode: 'chat' }, null].map((w) => M.doesNow({ runs: true, turn: M.turnOf(w), state: w && w.state }));
  const R2 = await without(MODEL, "(!w ? '' : w.mode === 'chat' ? w.turn || 'idle' : null)", "((w && w.turn) || 'idle')", 'a-terminal-is-idle'), R3 = await without(MODEL, "(!w ? '' : w.mode", "(!w ? null : w.mode", 'what-is-not-known-is-a-terminal');
  ok(same(term(TM), ['runs', 'works', 'runs', 'waits', 'rests', 'works', 'rests', 'on']) && term(R2)[0] === 'rests' && term(R2)[1] === 'rests' && term(R3)[7] === 'runs', 'of one in a terminal it says what that one declared, and else that it runs, never that it has nothing to do; one that is not on the list yet runs, and nobody calls it a terminal. RED (the list\'s «idle» is taken for its word): it has, in the middle of its work. RED (what is not known is a terminal): so says the page of a chat that has just begun', { now: term(TM), red: term(R2), new: term(R3) });
  ok(/rests: \(\) => t\('has nothing to do'\), runs: \(\) => t\('runs in a terminal'\), on: \(\) => t\('Running'\) \}/.test(text(WINDOW)) && text(WINDOW).includes('turn: turnOf(') && text(SIDE).includes('turn: turnOf('), 'its page has a word for that, and both places ask the same');
  // where one stands: the page's list is a moment older than what the hub says that it runs
  { const rows = [[{ status: 'live', webuiMode: 'chat' }, { mode: 'chat' }], [{ status: 'live' }, null], [{ status: 'live', webuiMode: 'terminal' }, { mode: 'terminal' }], [{ status: 'live', runsIn: 'w-2' }, null], [{ status: 'tmux' }, null], [{ status: 'external' }, null], [{ status: 'stopped' }, null]], at = (M) => rows.map(([s, w]) => M.placeNow(s, w)), want = ['live', 'stopped', 'terminal', 'terminal', 'terminal', 'terminal', 'stopped'];
    const RP = await without(MODEL, " || (s.status === 'live' && !w && !s.runsIn)", '', 'an-old-list-is-now'); ok(same(at(TM), want) && at(RP)[1] === 'terminal', 'one that the list has as this hub\'s own and the hub runs no more has just ended. RED (the list alone is asked): it is said to run in a terminal', { now: at(TM), red: at(RP)[1] }); }
  // who stopped is on no list until a poll brings it, and no message of the hub says so: the page hears each new list. (Driven by presses: test-team-page-chrome, «stopped, its row offers to bring it back»)
  { const hears = (w, s) => { const m = s.slice(s.indexOf('\n  _mergeAndRender() {'), s.indexOf('this._sessionDigest', s.indexOf('\n  _mergeAndRender() {'))); return /unhear = sidebar\.hearList\(look\);/.test(w) && /offGlobal\(heard\); unhear\(\);/.test(w) && m.indexOf('this._merge();') > 0 && m.indexOf('of this._listHears || []') > m.indexOf('this._merge();'); }, S = text('src/lib/sidebar.js');
    ok(hears(text(WINDOW), S) && !hears(text(WINDOW), anchored(S, 'for (const fn of this._listHears || [])', 'for (const fn of [])', 'a list that tells nobody')) && !hears(anchored(text(WINDOW), 'sidebar.hearList(look)', '() => {}', 'a page that does not ask'), S), 'its page looks again behind each new list, and stops with its window; RED: a list that tells nobody, and a page that does not ask'); }
}

console.log('③ the limits, as a form holds them');
{
  const AG = ['claude', 'codex'], hub = (form) => { const p = TR.limitsPlan(JSON.parse(J(TM.limitsFrom(form)))); return p.ok ? p.limits : p.code; }, given = TR.limitsOf({ most: 9, alone: 'ask', agents: { claude: { by: 'only', only: ['opus'], not: ['haiku'], effort: 'high' }, codex: { on: false }, 'a-later-one': { accounts: 'billed' } } });
  ok(same(TR.limitsFacts(hub(TM.formOf(null, AG))), TR.limitsFacts(TR.limitsOf({}))) && same(TM.limitsFrom(TM.formOf(null, AG)).agents, {}), 'a form nobody touched says the usual, and no program has a row of its own', hub(TM.formOf(null, AG)));
  ok(same(TR.limitsFacts(hub(TM.formOf(given, AG))), TR.limitsFacts(given)), '…what stands comes back as it stood, a program this page does not show among it', { got: hub(TM.formOf(given, AG)), given });
  const f = TM.formOf(given, AG); f.agents.claude.by = 'not'; const back = hub(f); ok(same([back.agents.claude.by, back.agents.claude.not, back.agents.claude.only], ['not', ['haiku'], ['opus']]), 'the two lists each keep their entries, whichever is in force', back.agents.claude);
  f.agents.claude.not.push('sonnet'); ok(!given.agents.claude.not.includes('sonnet'), 'a form is a copy: what is pressed there changes nothing that was read');
  ok(same([' 7 ', '0', '1', '50', '51', '', '2.5', 'ten', '-3', '1e1'].map(TM.mostFrom), [7, null, 1, 50, null, null, null, null, null, null]), 'a number of members is a whole one in its bounds', [' 7 ', '0', '1', '50', '51', '', '2.5', 'ten', '-3', '1e1'].map(TM.mostFrom));
  ok(same(TM.sumOf(TM.formOf(given, AG), AG), { most: 9, alone: 'ask', off: ['codex'], models: [{ agent: 'claude', by: 'only', list: ['opus'] }] }), 'a closed fold says what differs from the usual', TM.sumOf(TM.formOf(given, AG), AG));
  const R = await without(MODEL, 'const l = limitsOf(limits || {});', 'const l = limits;', 'the-form-is-what-was-read'), g2 = R.formOf(given, AG); let wrote = false; try { g2.agents.claude.only.push('sonnet'); wrote = given.agents.claude.only.includes('sonnet'); } catch { wrote = true; }
  ok(wrote, 'RED (no copy): a press in the form reaches into what the hub said, or cannot be made at all');
}

console.log('④ a choice in a list of models');
{
  const MENU = [{ id: 'default', label: 'Default' }, { id: 'opus', label: 'Opus' }, { id: 'claude-opus-5-5', label: 'Opus 5.5' }, { id: 'sonnet', label: 'Sonnet' }, { id: 'house-model', label: 'House' }], all = TM.modelChoices(MENU), rows = MENU.map((m) => ({ id: m.id }));
  ok(same(all, [{ value: 'opus', label: 'Opus' }, { value: 'sonnet', label: 'Sonnet' }, { value: 'house-model', label: 'House' }]), 'a family once, by its one word, and by itself what belongs to none', all);
  ok(same(TM.modelChoices(MENU, ['opus']).map((c) => c.value), ['sonnet', 'house-model']), 'what stands in the list is not offered again');
  const asks = (by, list, model) => { const r = TO.opening({ limits: TR.limitsOf({ agents: { claude: { by, [by]: list } } }), agent: 'claude', model, rows }); return r.ok ? 'may' : r.code; }, table = all.flatMap((c) => [[c.value, asks('not', [c.value], c.value === 'opus' ? 'claude-opus-5-5' : c.value), asks('only', [c.value], c.value === 'opus' ? 'claude-opus-5-5' : c.value), asks('only', [c.value], c.value === 'sonnet' ? 'opus' : 'sonnet')]]);
  ok(table.every(([, not, only, other]) => not !== 'may' && only === 'may' && other !== 'may'), 'left out, the hub opens none of it; allowed alone, it opens that and nothing else; a family names its newer ones too', table);
  ok(TM.modelName(MENU, 'opus') === 'Opus' && TM.modelName(MENU, 'claude-opus-5-5') === 'Opus 5.5' && TM.modelName(MENU, 'gone-model') === 'gone-model', 'an entry is called as the menu calls it, a family by its word, and one the menu has no more by its own name', [TM.modelName(MENU, 'opus'), TM.modelName(MENU, 'claude-opus-5-5')]);
}

console.log('⑤ what still misses');
{
  const agents = [{ id: 'claude' }, { id: 'opencode', reason: 'no_messages' }], at = (o, M = TM) => { const r = M.missing({ title: 'Harbour', agent: 'claude', agents, ...o }); return r ? `${r.row}:${r.why}` : null; };
  const got = [at({}), at({ title: '  ' }), at({ most: '60' }), at({ agent: 'opencode' }), at({ agent: 'opencode', lead: 'claude:c' }), at({ agent: 'opencode', agents: null }), at({ title: '', agent: 'opencode' })];
  ok(same(got, [null, 'name:name', 'team-limits:most', 'backend:no_messages', null, null, 'name:name']), 'a name, a number, a program that can lead; one that runs already is no question of a program; what the hub did not answer yet holds nobody up', got);
}

console.log('⑥ what the page says');
{
  const press = text('src/server/team-press.js') + text('src/server/team-gives.js') + text('src/server/team-manage.js'), codes = [...new Set([...press.matchAll(/\b(?:no|cannot)\((?:err\.code \|\| )?'([a-zA-Z_]+)'/g)].map((m) => m[1]).concat(Object.keys(TR.REFUSALS), 'list_changed', 'lead_changed', 'unknown_parent'))];
  // the page sends no such thing, or the sentence of another door says it: what is torn or not said, a fault, and an agent's own refusals
  const OTHER = { bad_args: 'the page sends whole answers', failed: 'a fault: its own words', team_member: 'an automation key', team_open: 'an automation key', led_by_person_only: 'an agent', ...Object.fromEntries(['left_out', 'other_group', 'by_lead', 'no_sharing', 'yours_alone', 'kept_from', 'no_right', 'what_missing', 'what_unclear', 'no_such_right', 'over_missing', 'over_whole', 'pass_differs'].map((c) => [c, 'an agent that lets another one use or do a thing, or takes it back'])), over_leads: 'the form of the rights, with a name', over_gone: 'the form of the rights, with a name', on_lead: 'the form of the rights, and an agent' }, wordless = codes.filter((c) => !TW.knowsNo(c) && !(c in OTHER));
  ok(codes.length > 10 && wordless.length === 0 && Object.keys(OTHER).every((c) => codes.includes(c) && !TW.knowsNo(c)), `every refusal of the person's doors has its sentence here (${codes.length} codes)`, wordless);
  ok(Object.keys(PRESS.CANNOT_LEAD).every((r) => TW.cannotLead({ reason: r }) !== '') && TW.cannotLead({ reason: 'in_other_team', team: 'Quay' }).includes('Quay') && TW.cannotLead({}) === '' && TW.cannotLead(null) === '', 'why a conversation cannot lead: each of the hub\'s reasons', Object.keys(PRESS.CANNOT_LEAD));
  ok(TW.teamNo({ code: 'nobody_knows', error: 'the hub\'s own words' }).includes('the hub\'s own words') && TW.teamNo(null).length > 10 && !TW.knowsNo('constructor') && TW.teamNo({ code: 'constructor' }).length > 0, 'a code this page does not know is said in the hub\'s words, and no answer is said as such', TW.teamNo(null));
  ok(codes.includes(STAMP.LIST_CHANGED) && TW.knowsNo(STAMP.LIST_CHANGED), 'the limits that were changed elsewhere meanwhile are one of them');
  const keys = [...new Set([MODEL, WORDS, SIDE, WINDOW, FORM, 'src/lib/team-limits.js', 'src/lib/team-uses.js', 'src/lib/team-places.js', 'src/lib/team-managing.js'].flatMap((f) => [...text(f).matchAll(/\b(?:t|tr)\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1].replace(/\\'/g, '\'')).concat([...text(f).matchAll(/\btc\('([^']+)', '((?:[^'\\]|\\.)+)'/g)].map((m) => `${m[1]}::${m[2]}`))))];
  for (const d of ['zh', 'ja']) { const has = new Set(dictEntries(text(`src/lib/i18n-${d}.js`)).map((e) => e.key)), none = keys.filter((k) => !has.has(k)); ok(keys.length > 80 && none.length === 0, `each of the page's ${keys.length} sentences about a team stands in ${d}`, none); }
}

/** the list's half of it, over a stand-in for the rest of the sidebar */
const sideOf = (M, { tasks, sessions, gone = [] }) => { class Side { } M.installSidebarTeam(Side); return Object.assign(new Side(), { _tasks: tasks, _allSessions: sessions, isArchived: (r) => gone.includes(typeof r === 'object' ? r.sessionKey : r), _memberKey: (s) => s.sessionKey, _getSessionStateKey: (k) => k, _sortSessions: (l) => l.sort((a, b) => (a.n || 0) - (b.n || 0)), _membersOf: (g, rows) => new Map((g.sessions || []).map((k) => [k, { s: rows.find((r) => r.sessionKey === k) || null }])) }); };
console.log('⑦ before a lead is archived');
{
  const sessions = ['a', 'b', 'c', 'd'].map((x) => ({ sessionKey: `claude:${x}` })), [a, b, c, d] = sessions, tasks = [{ id: 'T1', title: 'Harbour', led: led({ lead: 'claude:a' }), sessions: ['claude:a', 'claude:b'] }, { id: 'T2', title: 'Quay', archived: true, led: led({ lead: 'claude:c' }), sessions: ['claude:c'] }, { id: 'G', title: 'Everything', sessions: ['claude:d'] }, { id: 'T3', title: 'Pier', led: led({ lead: null }), sessions: ['claude:b'] }];
  const x = sideOf(TS, { tasks, sessions }), named = (rows, o = x) => o._teamsLedBy(rows).map((g) => g.title), ran = []; for (const r of [b, c, d]) x._archiveAsks([r], () => ran.push(r.sessionKey));
  ok(same(named([a]), ['Harbour']) && same(named(['claude:a']), ['Harbour']) && same(named([b, c, d]), []) && same(named([d, a, b]), ['Harbour']), 'the team that loses its lead by it is named, by the row or by its key; a member, the lead of a team that is put away and any other conversation name none', [named([a]), named([b, c, d])]);
  ok(same(ran, ['claude:b', 'claude:c', 'claude:d']) && same(named([a], sideOf(TS, { tasks, sessions, gone: ['claude:a'] })), []), 'whoever leads nobody is archived at once, and one that is archived already is brought back without a question', ran);
  ok(x._leadAwayWords(x._teamsLedBy([a])).length === 1 && x._leadAwayWords(x._teamsLedBy([a]))[0].includes('Harbour'), 'the question says which team, and that it is without a lead from then on', x._leadAwayWords(x._teamsLedBy([a])));
  const doors = text('src/lib/sidebar-state.js'), DOORS = ['toggleArchive', 'archiveProject', 'archiveSessions'];
  ok(DOORS.every((n) => new RegExp(`proto\\.${n} = function\\([^\\n]{0,60}\\{[^\\n]{0,240}this\\._archiveAsks`).test(doors)) && text('src/lib/sidebar-workbench.js').includes('lost = this._teamsLedBy?.(archList)'), 'every door that archives asks it: a card, a project, a folder\'s many, the marks of the manage mode');
  const adds = ['src/lib/sidebar-state.js', 'src/lib/sidebar-workbench.js'].flatMap((f) => text(f).split('\n').filter((l) => /_archivedIds\.add\(/.test(l)).map(() => f)); ok(adds.length === 5, 'and no other line of the page archives one: a new one has to ask too', adds);
}

console.log('⑦ …or taken out of its team by hand, and a yes that comes late');
{
  const ASKS = "import { showConfirmDialog, showToast } from './utils.js';", tasksOf = (await import(href(path.join(REPO, 'src/lib/sidebar-tasks.js')))).installSidebarTasks, sessions = ['a', 'b'].map((x) => ({ sessionKey: `claude:${x}` })), tasks = [{ id: 'T1', title: 'Harbour', led: led({ lead: 'claude:a' }), sessions: ['claude:a', 'claude:b'] }, { id: 'G', title: 'Everything', sessions: ['claude:a'] }];
  const out = async (install, side, id, s, answer) => {
    class Side { } install(Side); side.installSidebarTeam(Side); const sent = [], asked = []; globalThis.__page.question = async (q) => { asked.push(q); return answer; };
    const x = Object.assign(new Side(), { _tasks: tasks, isArchived: () => false, _memberKey: (r) => r.sessionKey, _getSessionStateKey: (r) => (typeof r === 'object' ? r.sessionKey : r), _taskApi: async (m, url) => { sent.push(url); return { ok: true }; } }), p = x._taskUnbind(id, s), atOnce = sent.length; return { r: await p, sent: sent.length, atOnce, asked: asked.map((q) => q.message.join(' ')) };
  };
  const side = await stand(SIDE, ASKS, 'asks-a-stand-in'), no = await out(tasksOf, side, 'T1', sessions[0], false), yes = await out(tasksOf, side, 'T1', sessions[0], true), member = await out(tasksOf, side, 'T1', sessions[1], false), elsewhere = await out(tasksOf, side, 'G', sessions[0], false);
  ok(no.r === false && no.sent === 0 && no.asked.length === 1 && no.asked[0].includes('Harbour') && yes.sent === 1 && yes.r.ok, 'the lead of a team is taken out of it after a yes that names the team, and a No leaves it there and says so to the tick that was pressed', { no, yes });
  ok(member.atOnce === 1 && member.asked.length === 0 && elsewhere.atOnce === 1 && elsewhere.asked.length === 0, 'a member goes at once, and so does the lead out of any other group', { member, elsewhere });
  const R = await without('src/lib/sidebar-tasks.js', 'return asks ? asks.then((yes) => (yes ? go() : false)) : go();', 'return go();', 'takes-the-lead-out-unasked'), red = await out(R.installSidebarTasks, side, 'T1', sessions[0], false); ok(red.sent === 1, 'RED (the question is not waited for): a No takes the lead out all the same', red);

  const STATE = 'src/lib/sidebar-state.js', late = async (M) => { class Side { } M.installSidebarState(Side); const gone = new Set(); let go = null; const x = Object.assign(new Side(), { isArchived: (k) => gone.has(k), _toggleArchive: (k) => (gone.has(k) ? gone.delete(k) : gone.add(k)), _archiveAsks: (rows, then) => { go = then; } }); x.toggleArchive('claude:a'); const before = gone.size; gone.add('claude:a'); go(); return { before, gone: [...gone] }; };
  const was = await late(await import(href(path.join(REPO, STATE)))), R2 = await late(await without(STATE, 'if (!this.isArchived(sessionOrKey)) this._toggleArchive(sessionOrKey);', 'this._toggleArchive(sessionOrKey);', 'a-yes-turns-it-round'));
  ok(was.before === 0 && same(was.gone, ['claude:a']), 'a yes archives, also where another page archived it while the question stood', was); ok(R2.gone.length === 0, 'RED (the yes turns round whatever stands by then): it brings the conversation back', R2);
}

console.log('⑧ who of a team is on the list');
{
  const sessions = ['a', 'b', 'c'].map((x) => ({ sessionKey: `claude:${x}` })), team = { id: 'T', led: led({ lead: 'claude:b' }), sessions: ['claude:a', 'claude:b', 'claude:away'] }, x = sideOf(TS, { tasks: [team], sessions }), f = x._teamFaces(team, sessions), g = x._teamFaces({ ...team, led: led({ lead: 'claude:away' }) }, sessions);
  ok(f.lead === sessions[1] && same(f.members.map((s) => s.sessionKey), ['claude:a']) && f.all.length === 2, 'its lead, wherever it stands on the list, and the others', { lead: f.lead, members: f.members });
  ok(g.lead === null && g.members.length === 2 && g.names.includes('claude:away'), 'a lead that is not on this list makes nobody else the lead, and is counted as one that is drawn', g.names);
}

console.log('⑨ every press of the team\'s window');
{
  const src = text(WINDOW), drawn = new Set([...src.matchAll(/press\('([a-z]+)'/g)].map((m) => m[1]).concat([...src.matchAll(/data-act="([a-z]+)"/g)].map((m) => m[1]))), body = src.slice(src.indexOf('async function act('), src.indexOf("root.addEventListener('click'")), does = (a) => body.includes(`name === '${a}'`) || new RegExp(`COMMAND = \\{[^}]*\\b${a}: '`).test(src);
  const idle = [...drawn].filter((a) => !does(a)); ok(drawn.size >= 10 && idle.length === 0, `each of the ${drawn.size} buttons it draws is answered`, idle);
  const cards = text('src/lib/session-card.js'), used = [...src.matchAll(/'(session\.[a-zA-Z]+)'/g)].map((m) => m[1]); ok(used.length >= 5 && used.every((id) => cards.includes(`id: '${id}'`)), 'and does with a member what its card does, by the card\'s own commands', used);
}

/** as little of a page as these modules touch */
const thing = (cls = '') => ({ className: cls, textContent: '', dataset: {}, kids: [], up: null, value: '', options: [], on: new Set(), classList: null, setAttribute() { }, addEventListener() { }, dispatchEvent() { return true; }, append(...k) { k.forEach((x) => this.appendChild(x)); }, appendChild(k) { this.kids.push(k); k.up = this; return k; }, after(k) { const all = this.up.kids; all.splice(all.indexOf(this) + 1, 0, k); k.up = this.up; }, remove() { this.up.kids = this.up.kids.filter((k) => k !== this); } });
const element = (cls) => { const e = thing(cls); e.classList = { add: (c) => e.on.add(c), remove: (c) => e.on.delete(c), contains: (c) => e.on.has(c) }; return e; };
const under = (e, cls) => e.kids.flatMap((k) => [...(k.className.includes(cls) ? [k] : []), ...under(k, cls)]);

console.log('⑩ what the lead\'s card says follows its members');
{
  const card = (M) => {
    const rows = ['l', 'a', 'b'].map((x) => ({ sessionKey: `claude:${x}`, status: 'live', webuiId: `w-${x}`, sessionId: x })), at = { turn: {}, asks: {} }, main = element(), lines = element(), lead = Object.assign(element('card'), { querySelector: (s) => (s.includes('main') ? main : lines) }); globalThis.document = { createElement: () => element() };
    class Side { } M.installSidebarTeam(Side); const x = Object.assign(new Side(), { _expandedFolders: new Set(), _webuiSessions: [], app: { sessionAsks: { count: (s) => at.asks[s.sessionId] || 0 } }, getSessionStatus: () => null, _buildSessionCard: () => lead }), turns = (o) => { x._webuiSessions = rows.map((r) => ({ id: r.webuiId, mode: 'chat', turn: o[r.sessionId] || 'idle' })); };
    turns({}); const el = x._teamBlock({ team: { id: 'T', title: 'Harbour', led: led() }, lead: rows[0], members: rows.slice(1) }); x.listEl = { querySelectorAll: () => [el] };
    const says = () => ({ fold: under(lines, 'team-fold')[0].textContent, waits: under(lines, 'badge-team-waits').map((c) => c.dataset.tip) }), saw = [says()]; if (main.kids.length || under(lines, 'badge-team-lead').length !== 1) saw.push('a mark stands beside the name, or the lead has none');
    turns({ a: 'running' }); x._teamsNow(); saw.push(says()); at.asks.b = 1; x._teamsNow(); saw.push(says()); at.asks.a = 1; x._teamsNow(); saw.push(says()); at.asks = {}; turns({}); x._teamsNow(); saw.push(says()); return saw;
  };
  const saw = card(TS), quiet = { fold: 'Members: 2', waits: [] }; ok(same(saw[0], quiet) && same(saw[1], { fold: 'Members: 2, at work: 1', waits: [] }) && saw[2].waits.length === 1 && saw[2].waits[0].includes('1') && saw[3].waits.length === 1 && saw[3].waits[0].includes('2') && same(saw[4], quiet), 'a turn that begins, a question that is left and one that is answered are said on it without a new list, one mark however many wait', saw);
  const R = card(await without(SIDE, 'el._teamNow?.(); };', '{ } };', 'the-card-says-what-was')); ok(R.every((s) => same(s, quiet)), 'RED (the card is written once): it goes on saying that nobody works and nobody waits', R);
  ok(text('src/lib/sidebar.js').includes("if (msg.type === 'active-sessions') this._teamsNow?.();") && text('src/lib/user-todos-panel.js').includes('app.sidebar?._teamsNow?.()'), 'both of its sources ask for it: the hub\'s list of what runs, and the For you items');
}

const HUB = "import { escHtml, fetchJson, showToast } from './utils.js';";
/** the form, as far as its team half goes, over a hub that answers when this suite says so */
const formOn = (M, groups = []) => {
  const el = Object.fromEntries(['dialog-new-session', 'input-session-name', 'input-host', 'input-account', 'input-cwd', 'input-backend'].map((id) => [id, element()])), dlg = el['dialog-new-session'], log = { said: [], asked: [], opened: [], starts: [], forms: [], kinds: [] }; el['input-backend'].options = [{ value: 'claude' }]; el['input-backend'].value = 'claude';
  globalThis.document = { getElementById: (id) => el[id] || null }; globalThis.__page.say = (words, o = {}) => log.said.push({ words, press: o.action ? o.action.label : null, run: o.action && o.action.run });
  globalThis.__page.hub = (url, o = {}) => new Promise((answer) => log.asked.push({ what: `${o.method || 'GET'} ${url}`, body: o.body ? JSON.parse(o.body) : null, answer }));
  class App { } M.installNewSessionTeam(App);
  const app = Object.assign(new App(), { _nsTurn: 0, _nsKept: null, sidebar: { _teamsOpen: true, _taskBoardOrder: () => groups, _taskById: (id) => groups.find((g) => g.id === id) || null }, _nsTaskIds() { return [...this._ns.taskIds]; }, _nsSetGroups(ids) { this._ns.taskIds = ids; }, _nsPaintFoot() { }, _nsPaintTeam() { }, _nsCwdState() { }, openTeam: (id) => log.opened.push(id), showNewSessionDialog: (o) => log.forms.push(o), _nsKind: (k) => { log.kinds.push(k); el['input-backend'].value = 'claude'; }, createSession: (o) => log.starts.push(o) });
  const shut = (keep = false) => { app._nsKept = keep ? { at: 1 } : null; app._nsTurn++; dlg.classList.add('hidden'); }; app.hideDialogs = () => shut();
  return { app, el, log, shut, isOpen: () => !dlg.classList.contains('hidden'), again: () => { app._nsTurn++; dlg.classList.remove('hidden'); }, begin: (title, { lead = null, team = true } = {}) => { app._nsTurn++; dlg.classList.remove('hidden'); el['input-session-name'].value = title; app._ns = { taskIds: [], folder: null, team: team ? { about: '', lead, form: TM.formOf(null, ['claude']), who: null } : null }; } };
};
const FM = await stand(FORM, HUB, 'the-form-as-it-is'), said = (x) => x.log.said.map((s) => s.words), posts = (x) => x.log.asked.filter((a) => a.what === 'POST /api/teams');
console.log('⑪ the form\'s press');
{
  const late = async (M, other) => { const x = formOn(M); x.begin('Harbour', { lead: 'claude:l' }); x.app._nsTeamPress(); if (other) { x.shut(); x.begin('Quay'); } x.log.asked[0].answer({ ok: true, team: 'T1', lead: 'claude:l' }); await turn(); return x; };
  const own = await late(FM, false), x = await late(FM, true); ok(!own.isOpen() && same(own.log.opened, ['T1']) && own.log.said.length === 0, 'the team is made: its form closes and its own page opens', own.log);
  ok(x.isOpen() && x.log.opened.length === 0 && said(x).length === 1 && said(x)[0].includes('Harbour') && !!x.log.said[0].press, 'the answer comes after another form was begun: that one stands, and it is said which team was made, with a press to it', x.log);
  const R = await late(await stand(FORM, HUB, 'closes-whatever-stands', ['mine = this._ns === ns; if (mine && shut)', 'mine = true; if (mine && shut)'], ['&& turn === (this._nsTurn || 0)) { this.hideDialogs()', ') { this.hideDialogs()']), true); ok(!R.isOpen(), 'RED (whichever form stands is taken for its own): the late answer closes what the person writes now', R.log);
  const two = (M) => { const y = formOn(M); y.begin('Harbour'); y.app._nsTeamStart({ name: 'Harbour' }); y.shut(); y.begin('Quay'); y.app._nsTeamStart({ name: 'Quay' }); return posts(y).map((p) => p.body.title); };
  ok(same(two(FM), ['Harbour', 'Quay']), 'a form begun while another\'s team is still being made is pressed as any other', two(FM));
  const R2 = two(await stand(FORM, HUB, 'one-press-for-all-forms', ['(ns.teamBusy && (lead || ns.teamBusy === press))', 'App.prototype.pressed'], ['ns.teamBusy = press;', 'App.prototype.pressed = true;'])); ok(same(R2, ['Harbour']), 'RED (one press for every form): the second form\'s Create does nothing, and nobody says so', R2);
  const z = formOn(FM); z.begin('Harbour'); z.app._nsTeamStart({ name: 'Harbour' }); z.app._nsTeamStart({ name: 'Harbour' }); const once = posts(z).length; z.shut(true); z.again(); z.app._nsTeamStart({ name: 'Harbour' }); const [first, second] = posts(z); first.answer({ ok: true, team: 'T1', making: true }); await turn(); second.answer({ ok: true, team: 'T2', making: true }); await turn();
  ok(once === 1 && z.log.asked.some((a) => a.what === 'DELETE /api/teams/T1') && z.log.starts.length === 1 && z.log.starts[0].leads === 'T2', 'pressed twice it is one; closed meanwhile, opened again as it was and pressed anew, the first team goes and the second has the lead', { once, asked: z.log.asked.map((a) => a.what), starts: z.log.starts.map((s) => s.leads) });

  // the very same form, closed and opened again, while the hub has not answered
  const reopened = async (M) => { const y = formOn(M); y.begin('Harbour', { lead: 'claude:l' }); y.app._nsTeamPress(); y.shut(true); y.again(); y.app._nsTeamPress(); const twice = { sent: posts(y).length, said: said(y).length }; posts(y)[0].answer({ ok: true, team: 'T1', lead: 'claude:l' }); await turn(); return { twice, open: y.isOpen(), pages: y.log.opened, said: said(y) }; };
  const o1 = await reopened(FM), o2 = await reopened(await stand(FORM, HUB, 'the-first-answer-ends-it', ['mine && !shut && turn === (this._nsTurn || 0)', 'mine && !shut'])), o3 = await reopened(await stand(FORM, HUB, 'a-press-that-says-nothing', ["if (team && ns.teamBusy !== press) showToast(t('This team is being made already')); return null;", 'return null;']));
  ok(same(o1.twice, { sent: 1, said: 1 }) && o1.open && o1.pages.length === 0 && o1.said.length === 2 && o1.said[1].includes('Harbour'), 'opened again and pressed again it is one team: the press hears that it is being made, and once it is made that is said, over a form that stands', o1);
  ok(!o2.open && same(o3.twice, { sent: 1, said: 0 }), 'RED (the answer goes by the form alone): it closes what was opened again. RED (that press says nothing): the person waits for something that never comes', { o2, o3 });
  // …and closed before a team with a new lead is made: nothing is started, and that is news where the form was kept
  const closed = async (M, keep, more = () => { }) => { const y = formOn(M); y.begin('Harbour'); y.app._nsPress = `form ${y.app._nsTurn}`; const p = y.app._nsTeamStart({ name: 'Harbour' }); y.shut(keep); more(y); posts(y)[0].answer({ ok: true, team: 'T1', making: true }); await p; return { starts: y.log.starts.length, gone: y.log.asked.some((a) => a.what === 'DELETE /api/teams/T1'), said: said(y) }; };
  const c1 = await closed(FM, true), c2 = await closed(FM, false), c3 = await closed(FM, true, (y) => { y.again(); y.app._nsPress = `form ${y.app._nsTurn}`; }), c4 = await closed(await stand(FORM, HUB, 'dropped-without-a-word', ["if (this._nsKept && this._nsPress === press) showToast(t('Nothing was started — the form was closed before the team was made'), { type: 'error' }); return null;", 'return null;']), true);
  ok([c1, c2, c3].every((c) => c.starts === 0 && c.gone) && c1.said.length === 1 && c1.said[0].includes('Nothing was started') && !c2.said.length && !c3.said.length && !c4.said.length, 'closed by a press beside it, it is said that nothing was started; not after a Cancel, nor where Create was pressed again since. RED: the team is dropped without a word', { c1, c2, c3, c4 });

  const refused = async (M, other) => { const y = formOn(M); y.begin('Harbour'); const p = y.app._nsTeamStart({ name: 'Harbour' }); posts(y)[0].answer({ ok: true, team: 'T1', making: true }); await p; y.app.hideDialogs(); if (other) y.begin('Quay'); y.log.starts[0].onCreateEnd('refused', {}); return { kept: !!y.app._nsKept, gone: y.log.asked.some((a) => a.what === 'DELETE /api/teams/T1'), said: y.log.said, open: y.isOpen() }; };
  const back = await refused(FM, false), busy = await refused(FM, true); ok(back.kept && back.gone && back.said.length === 1 && back.said[0].words.includes('Harbour') && back.said[0].words.includes('What you entered was kept.') && !!back.said[0].press, 'its lead is refused: the team goes, what was entered stands for the next press, and both are said', back);
  ok(!busy.kept && busy.open && busy.said.length === 1 && busy.said[0].words.includes('Harbour') && !busy.said[0].words.includes('kept') && !busy.said[0].press, 'with another form begun since, that one is let be, and only what became of the team is said', busy);
  const R3 = await refused(await stand(FORM, HUB, 'a-refusal-without-a-word', ["this._nsLeadRefused(ns, t('The team “{team}” was not made: its lead could not be started.', { team: title })); return; }", 'return; }']), false); ok(R3.gone && !R3.kept && R3.said.length === 0, 'RED (the refusal is the start\'s alone): what was entered is gone, and nobody says that there is no team', R3);
  const led2 = { id: 'T1', title: 'Harbour', led: led({ lead: 'claude:now' }) }, w = formOn(FM, [led2]); w.begin('Master', { team: false }); w.app._ns.leads = { id: 'T1', title: 'Harbour', from: 'claude:l' }; const send = w.app._nsLeadSend(); w.shut(); send.onCreateEnd('refused', {}); ok(send.leads === 'T1' && send.leadsFrom === 'claude:l' && !!w.app._nsKept && said(w).length === 1 && said(w)[0].includes('Harbour') && said(w)[0].includes('as it was'), 'the same for a new lead of a team that stands: that team is as it was', { said: said(w), kept: w.app._nsKept });
  w.log.said[0].run(); led2.archived = true; w.log.said[0].run(); ok(same(w.log.forms, [{ taskIds: ['T1'], leads: { id: 'T1', title: 'Harbour', from: 'claude:now' } }, {}]), 'its press opens the form over whoever leads by then, for another one may have taken the place meanwhile: a start over the former one is refused each time. The team is put away: an ordinary form', w.log.forms);
  // …and that kept form is asked for by a door that names no team
  const plain = async (M) => { const y = formOn(M, [{ id: 'g' }, led2]); y.begin('Master', { team: false }); Object.assign(y.app._ns, { taskIds: ['T1', 'g'], leads: { id: 'T1', title: 'Harbour', from: 'claude:l' } }); y.shut(true); y.again(); y.app._nsLeadOut(); return { leads: y.app._nsLeads(), groups: y.app._ns.taskIds, sends: y.app._nsLeadSend(), name: y.el['input-session-name'].value }; };
  const p1 = await plain(FM), p2 = await plain(await stand(FORM, HUB, 'once-a-lead-always-one', ['if (!l) return; this._ns.leads = null; ', 'if (!l) return; '])); ok(same(p1, { leads: null, groups: ['g'], sends: {}, name: 'Master' }) && p2.sends.leads === 'T1', 'a form that was kept for a new lead, asked for as an ordinary one: it leads nobody and is not of that team, and what was entered stands. RED (what it was for stays): the next plain conversation takes the lead\'s place', { p1, p2: p2.sends.leads });
  // …or held a login shell, which leads nobody and is led by nobody
  const shell = async (M, how) => { const y = formOn(M, [{ id: 'g' }, led2]); y.begin('', { team: false }); y.el['input-backend'].value = 'shell'; if (how === 'team') y.app._nsTeamFor(['g']); else y.app._nsLeadIn({ id: 'T1', title: 'Harbour', from: null }); return [y.log.kinds, y.el['input-backend'].value]; };
  const s1 = [await shell(FM, 'team'), await shell(FM, 'lead')], s2 = await shell(await stand(FORM, HUB, 'a-shell-leads', ["this._nsAgentOn(); this._nsWhat('team');", "this._nsWhat('team');"]), 'team'); ok(same(s1, [[['chat'], 'claude'], [['chat'], 'claude']]) && s2[1] === 'shell', 'a kept form that was to open a login shell turns to an agent program first, for a team and for a lead. RED: Create opens the shell', { s1, s2 });
}

console.log('⑮ who stands in the block of a group, once and in one order');
{
  const TASKS = 'src/lib/sidebar-tasks.js', rows = { a: 1, b: 2, c: 3, d: 5, e: 4 }, sessions = Object.keys(rows).map((k) => ({ sessionKey: `claude:${k}`, sessionId: k, n: rows[k] })), names = (l) => l.map((s) => s.sessionId).join('');
  const G = { id: 'G', title: 'Everything', sessions: ['claude:c', 'claude:a', 'claude:b'] }, T = { id: 'T', title: 'Harbour', parents: ['G'], led: led({ lead: 'claude:a' }), sessions: ['claude:a', 'claude:d', 'claude:e'] };
  const block = (M) => { const r = sideOf(M, { tasks: [G, T], sessions })._blockOf(G, [T], sessions); return [names(r.teams[0].all), names(r.own), names(r.all)]; };
  ok(same(block(TS), ['aed', 'bc', 'aedbc']), 'a conversation that was of the group and leads a team in it is drawn as that team\'s lead and nowhere else; the block is handed on in the order it is drawn, so ▶ begins with the card on top', block(TS));
  const twice = block(await without(SIDE, 'return there.size ? rows.filter((s) => !there.has(s)) : rows;', 'return rows;', 'drawn-in-both')), stored = block(await without(SIDE, 'this._sortSessions(own); return { teams: faces', 'return { teams: faces', 'as-the-group-was-filled')); ok(twice[1] === 'abc' && stored[1] === 'cb', 'RED (the group\'s own list as it is): it stands there twice. RED (not in the order it is drawn): ▶ begins with whoever was put in first', { twice, stored });
  const S = text(TASKS), waits = async (M) => { class Side { } M.installSidebarTasks(Side); TS.installSidebarTeam(Side); const x = Object.assign(new Side(), { _membersOf: (g) => new Map(g.sessions.map((k) => [k, { s: null }])), _sessionStatuses: {}, app: { getWaitingSessionKeys: () => new Set(['claude:a', 'claude:d']) } }); return x._attentionOf([G, T], sessions).waiting; };
  const once = await waits(await import(href(path.join(REPO, TASKS)))), both = await waits(await without(TASKS, 'if (seen.has(name)) continue; ', '', 'counted-in-each')); ok(once === 2 && both === 3, 'who waits is counted by the conversation. RED (by the list): one that waits is two', { once, both });
  ok((S.match(/all: taskSessions \} = this\._blockOf\(/g) || []).length === 2 && S.includes('pressResumeGroup(this.app, taskSessions, {') && S.includes('taskSessions = isTeam(task) ? [] : this._besideTeams(taskSessions, teams);'), 'both boards ask it, ▶ is handed the block as it is drawn, and so is a group that is opened on the phone');
}

console.log('⑮ a team under a filter, and a lead whose card cannot be drawn');
{
  const sessions = ['l', 'a', 'b'].map((k) => ({ sessionKey: `claude:${k}`, sessionId: k, status: 'live', webuiId: `w-${k}`, name: k })), team = { id: 'T', title: 'Harbour', led: led({ members: [] }), sessions: sessions.map((s) => s.sessionKey) };
  const draw = (M, shown, { broken = false } = {}) => {
    const lines = element(), lead = Object.assign(element('card'), { querySelector: () => lines }); globalThis.document = { createElement: () => { const e = element(); e.querySelector = () => under(e, 'session-card-lines')[0] || null; return e; }, activeElement: null };
    const x = Object.assign(sideOf(M, { tasks: [team], sessions }), { _expandedFolders: new Set(['team:T']), _webuiSessions: [], app: {}, getSessionStatus: () => null, _buildSessionCard: () => { if (broken) throw new TypeError('x'); return lead; } }), f = x._teamFaces(team, shown); const el = x._teamBlock(f); return { fold: under(el, 'team-fold').concat(under(lines, 'team-fold'))[0].textContent, hint: under(el, 'empty-hint').map((e) => e.textContent), name: under(el, 'session-card-name').map((e) => e.textContent) };
  };
  const whole = draw(TS, sessions), part = draw(TS, sessions.slice(0, 1)); ok(whole.fold === 'Members: 2' && !whole.hint.length && part.fold === 'Members: 2 · hidden by the filter: 2' && part.hint.length === 1 && part.hint[0].includes('hidden by the filter'), 'a filter hides its members: its line counts them all the same and says so, and never that there are none', { whole, part });
  const GONE = "&& !this.isArchived(s)) : [], names", away = (M) => { const g = sideOf(M, { tasks: [team], sessions, gone: ['claude:b'] }); return g._teamFaces(team, sessions.filter((s) => s.name !== 'b')).hidden.map((s) => s.name); }, put = away(TS), red0 = away(await without(SIDE, GONE, ') : [], names', 'put-away-is-filtered')); ok(same(put, []) && same(red0, ['b']), 'one that is archived is not «hidden by the filter», though the list leaves it out. RED: its lead\'s card says so for good', { put, red0 });
  const blind = draw(await without(SIDE, 'const line = this._teamLine([...members, ...hidden])', 'const line = this._teamLine(members)', 'who-is-hidden-is-nobody'), sessions.slice(0, 1)); ok(blind.fold.startsWith('No members yet'), 'RED (only who is drawn counts): a team at work has no members yet', blind);
  const broken = draw(TS, sessions.slice(0, 1), { broken: true }); ok(same(broken.name, ['l']), 'a lead whose card cannot be drawn is a name on a line, and the list goes on', broken);
}

console.log('⑮ the limits, as the window closes');
{
  /** the page's own `save`, cut out of the window and run over this suite's answers */
  const saving = async (src) => {
    const i = src.indexOf('    async function save() {'), body = src.slice(i, src.indexOf('\n    function follow() {', i)), sent = [], log = [], env = { mostFrom: TM.mostFrom, ed: { most: () => '5', set: () => log.push('drawn') }, showToast: (w) => log.push(`said ${w}`), mostWords: () => 'a number', busy: false, again: false, same: (a, b) => same(a, b), form: { v: 1 }, stands: () => ({ v: 0 }), id: 'T', stamp: 's0', facts: {}, limitsFrom: (f) => ({ ...f }), teamNo: (r) => r.code, closed: false, read: () => log.push('read'),
      ask: (id, tail, b) => new Promise((answer) => sent.push({ ...b, answer })) };
    const save = new Function('env', `with (env) { ${body}\n return save; }`)(env); save(); env.form.v = 2; save(); env.closed = true; sent[0].answer({ ok: true, limits: {}, stamp: 's1' }); await turn(); if (sent[1]) sent[1].answer({ ok: false, code: 'list_changed', limits: {}, stamp: 's2' }); await turn(); return { sent: sent.map((s) => [s.limits.v, s.base]), log };
  };
  const W = text(WINDOW), now = await saving(W), red = await saving(anchored(W, "base: stamp });\n          if (r && r.limits)", "base: stamp }); if (closed) return;\n          if (r && r.limits)", 'a closed window owes nothing'));
  ok(same(now, { sent: [[1, 's0'], [2, 's1']], log: ['said list_changed'] }), 'a second change is made while the first is on its way, and the window is closed: the second is still sent, over what the first left, and its refusal is said; nothing is drawn or read any more', now);
  ok(same(red, { sent: [[1, 's0']], log: [] }), 'RED (the end of the window ends the save): the second change is never sent, and nobody says so', red);
}

console.log('⑮ where the settings give an account that bills by use');
{
  const LF = 'src/lib/team-limits.js', LM = await import(href(path.join(REPO, LF))), line = (M, kinds, change = () => { }) => { const f = TM.formOf(null, ['claude', 'codex']); change(f); return M.limitsLine(f, ['claude', 'codex'], () => [], (a) => kinds[a]).includes('no account allowed yet for'); };
  const K = { claude: 'billed', codex: 'subscription' }, t = [line(LM, K), line(LM, { claude: null, codex: 'subscription' }), line(LM, { claude: 'subscription', codex: 'subscription' }), line(LM, {}), line(LM, K, (f) => { f.agents.claude.accounts = 'billed'; }), line(LM, K, (f) => { f.agents.claude.on = false; })];
  ok(same(t, [true, true, false, false, false, false]), 'the closed fold says for which program the lead can open nobody yet: its account bills by use, or nobody can say; not where the person allowed that, left the program out, or the page has not heard yet', t);
  for (const kind of ['subscription', 'billed', null]) for (const accounts of ['default', 'subscription', 'billed']) { const hub = TO.accountFits({ accounts }, 'claude', { named: false, type: kind }).ok, page = !line(LM, { claude: kind, codex: 'subscription' }, (f) => { f.agents.claude.accounts = accounts; }); if (accounts !== 'subscription' && hub !== page) ok(false, 'the page says the same as the hub does', { kind, accounts, hub, page }); }
  ok(!line(LM, { claude: 'unread', codex: 'subscription' }) && TO.accountFits({ accounts: 'default' }, 'claude', { named: false, type: 'unread' }).code === 'account_unread', 'a sign-in that could not be read just now is no reason to offer the accounts that bill by use');
  const src = text(LF); ok(src.includes('data-bill=') && /if \(d\.bill\) \{ f\.agents\[d\.bill\]\.accounts = 'billed';/.test(src), 'and beside the box stands the press that allows it');
}

console.log('⑮ a chat that leads a new team, from its own card');
{
  const G = [{ id: 'g' }], from = async (row, M = FM) => { const y = formOn(M, G); y.begin('', { team: false }); y.app._nsRender = () => { }; y.app._nsTeamFor(['g'], 'claude:x'); const named = y.app._ns.team.lead; y.log.asked.find((a) => a.what === 'GET /api/teams/leaders').answer({ ok: true, leaders: row ? [{ key: 'claude:x', name: 'Pilot', ...row }] : [], agents: [] }); await turn(); return { named, then: y.app._ns.team.lead, said: said(y), groups: y.app._ns.taskIds }; };
  const may = await from({}), not = await from({ reason: 'in_terminal' }), red = await from({ reason: 'in_terminal' }, await stand(FORM, HUB, 'whoever-was-named-leads', ['if (l && cannotLead(l)) {', 'if (false) {']));
  ok(same(may, { named: 'claude:x', then: 'claude:x', said: [], groups: ['g'] }) && not.then === null && not.said.length === 1 && not.said[0].includes('terminal') && red.then === 'claude:x', 'the form of a new team opens with it as the lead, in its group; one that cannot lead is said with the reason, and the form stands. RED (not looked at): the person hears it only at Create', { may, not, red });
  const x = sideOf(TS, { tasks: [{ id: 'T', led: led(), sessions: ['claude:a'] }, { id: 'P', archived: true, led: led(), sessions: ['claude:b'] }, { id: 'g', sessions: ['claude:c'] }], sessions: [] }); x._getSessionTasks = (s) => x._tasks.filter((g) => g.sessions.includes(s.sessionKey)); ok(same(['a', 'b', 'c'].map((k) => x._inTeam({ sessionKey: `claude:${k}` })), [true, false, false]) && /id: 'session\.leadTeam'[\s\S]{0,400}!c\.state\._inTeam\?\.\(c\.s\)/.test(text('src/lib/session-card.js')), 'whoever is of a team at work is offered none: a conversation is of one team alone');
}

console.log('⑮ what is said when a conversation joins a team');
{
  const M = await stand(SIDE, "import { showConfirmDialog, showToast } from './utils.js';", 'its-toasts'), had = globalThis.__page.say, team = { id: 'T', title: 'Harbour', led: led() };
  const by = async (g, answer) => { const toasts = []; globalThis.__page.say = (words) => toasts.push(words); const x = sideOf(M, { tasks: [g], sessions: [] }); x._taskById = (id) => x._tasks.find((t) => t.id === id); x._saysJoined(g.id, Promise.resolve(answer)); await turn(); return toasts; };
  const said = [await by(team, { ok: true }), await by({ ...team, led: led({ lead: null }) }, { ok: true }), await by(team, null), await by({ id: 'G', title: 'Work' }, { ok: true })]; globalThis.__page.say = had;
  ok(said[0].length === 1 && said[0][0].includes('Harbour') && said[0][0].includes('that you picked for it by hand stands') && said[1].length === 1 && !said[1][0].includes('directs it') && said[2].length === 0 && said[3].length === 0, 'once it is in: that its lead directs it and what it is held to, and that a mode picked by hand stands; of a team that nobody leads only that it is of it; nothing where the hub said no, and nothing of an ordinary group', said);
}

console.log('⑮ the accounts change while a page stands, and the words where nothing is left');
{
  /** the page's own `look` and `heard`, cut out of the window; the clock is a list → what it did after two words of the accounts, and after a word of the sessions */
  const hearing = (src) => {
    const i = src.indexOf('  const look = () => {'), body = src.slice(i, src.indexOf('  app.ws.onGlobal(heard);', i)), log = [], due = [], env = { timer: null, closed: false, stale: false, was: 'x', seen: () => 'x', read: () => log.push('read'), draw: () => log.push('drawn'), setTimeout: (fn) => { due.push(fn); return 1; }, LIST_MS: 0, touches: () => false, metaChanged: () => false, id: 'T' };
    const heard = new Function('env', `with (env) { ${body}\n return heard; }`)(env), pass = () => { for (const fn of due.splice(0)) fn(); return log.splice(0).join(); }; heard({ type: 'accounts-updated' }); heard({ type: 'accounts-updated' }); const told = pass(); heard({ type: 'active-sessions' }); return [told, pass()];
  };
  const W = text(WINDOW), now = hearing(W), red = hearing(anchored(W, "else if (msg.type === 'accounts-updated') { stale = true; look(); } ", '', 'accounts are none of its words'));
  ok(same(now, ['read,drawn', 'drawn']) && same(red, ['', 'drawn']), 'another account is the one that the settings give: the team\'s page asks the hub again, once, and what stands beside the box is true again. RED (not heard): it says of the old one that it bills by use', { now, red });
  ok(text('src/lib/app.js').includes('if (this._nsTeam?.()) this._nsLoadLeaders?.();   // row B-5418'), 'the open form of a new team, and a kept one that is shown again, ask it with their own accounts');
  const D = text('src/lib/task-detail.js'), i = D.indexOf('[{ caption: (sidebar._tasks || [])'), says = (tasks, src = D) => new Function('sidebar', 'task', 'isTeam', 't', `return ${src.slice(i, src.indexOf('}]', i) + 2)}[0].caption;`)({ _tasks: tasks }, { id: 'g' }, (g) => !!g.led, (w) => w);
  const alone = says([{ id: 'g' }, { id: 'T', led: {} }]), others = says([{ id: 'g' }, { id: 'p' }]), wrong = says([{ id: 'g' }, { id: 'T', led: {} }], anchored(D, '.some((g) => g.id !== task.id && !isTeam(g))', '.length > 1', 'a team counts as a group'));
  ok(alone === 'No other Task Group yet' && others === wrong && others === 'Every other Task Group is already a parent', 'a group beside which only teams stand has no other to lie under, and is told that. RED (a team counts): «already a parent», of a team that can be none', { alone, others, wrong });
}

console.log('⑫ there and back');
{
  const G = [{ id: 'g1' }, { id: 'g2' }, { id: 'T', led: led() }], trip = (M, folder) => {
    const x = formOn(M, G), at = (id) => x.el[id].value; x.begin('Pilot', { team: false }); x.el['input-host'].options = [{ value: '' }, { value: 'm2' }]; x.el['input-host'].value = 'm2'; x.el['input-account'].options = [{ value: '' }, { value: 'a1' }]; x.el['input-account'].value = 'a1'; x.el['input-cwd'].value = '/srv/quay'; x.app._ns.folder = folder; x.app._ns.taskIds = ['g2'];
    x.el['input-host'].dispatchEvent = () => { x.el['input-account'].value = ''; return true; }; x.app._nsWhat('team'); const there = { host: at('input-host'), folder: x.app._ns.folder }; x.el['input-cwd'].value = '/home/other'; x.app._nsWhat('conv'); return { there, back: [at('input-host'), at('input-account'), at('input-cwd'), x.app._ns.folder && x.app._ns.folder.value], groups: x.app._ns.taskIds };
  }, typed = { value: '/srv/quay', origin: 'typed', from: null }, r = trip(FM, typed);
  ok(same(r.there, { host: '', folder: null }) && same(r.back, ['m2', 'a1', '/srv/quay', '/srv/quay']) && same(r.groups, ['g2']), 'looked at as a team, a form is on this machine without the other one\'s folder; turned back, it has its machine, its account and its folder again', r);
  const f = trip(FM, { value: '/srv/quay', origin: 'derived-group', from: 'g2' }); ok(f.back[0] === 'm2' && f.back[3] === null, 'a folder that its group gave is read of the group again', f);
  const R = trip(await stand(FORM, HUB, 'no-way-back', ['ns.team = null; this._nsHostBack(); ', 'ns.team = null; ']), typed); ok(R.back[0] === '', 'RED (nothing is put away): the conversation would be started on this machine, and nobody chose that', R);
  const x = formOn(FM, G); x.begin('Pilot', { team: false }); x.app._ns.taskIds = ['g1']; x.app._nsTeamFor(['g2']); const conv = [!!x.app._ns.team, x.app._ns.taskIds]; x.app._nsSetGroups(['g1']); x.app._nsTeamFor(['g2']); ok(same(conv, [true, ['g2']]) && same(x.app._ns.taskIds, ['g2']), 'asked for from a group\'s menu, a form that was kept turns to a team of that group, whatever it held', { conv, now: x.app._ns.taskIds });
  ok(text('src/lib/app.js').includes('if (leads) this._nsLeadIn?.(leads); else { this._nsLeadOut?.(); if (team) this._nsTeamFor?.(taskIds || [taskId], lead); } return; }'), 'and that is what the door of a kept form does');
}

console.log('⑭ a tick that did not hold');
{
  const PI = 'src/lib/person-input.js', after = async (M, on, r) => { const box = { checked: on }; await M.tickBack(box, r); return box.checked; }, table = async (M) => Promise.all([[true, null], [false, null], [false, false], [true, { ok: true }], [false, { ok: true }], [true, undefined], [true, Promise.resolve(null)]].map(([on, r]) => after(M, on, r)));
  const now = await table(await import(href(path.join(REPO, PI)))), red = await table(await without(PI, 'if (r === false || r === null)', 'if (r === false)', 'a-refusal-keeps-its-tick'));
  ok(same(now, [false, true, true, true, false, true, false]) && red[0] === true, 'the hub refused the one team or the other: the box says again how it stands; done, it stays as it was pressed. RED (a refusal is not asked for): ticked, and it is of no such team', { now, red });
  ok(text('src/lib/sidebar-tasks.js').includes('tickBack(cb, onToggleFn(t, cb.checked, pop));') && text('src/lib/session-props.js').includes('tickBack(cb, cb.checked ? sidebar._taskBind(gid, s) : sidebar._taskUnbind(gid, s));') && text('src/lib/session-card.js').includes('(task, checked) => (checked ? state._taskBind(task.id, sessionRef) : state._taskUnbind(task.id, sessionRef))'), 'both lists of groups with ticks ask it, and the card hands on what its press answered');
}

console.log('⑬ of one team alone');
{
  const teams = new Set(['T1', 'T2', 'T3']), at = (M, ...a) => M.oneTeam(a[0], a[1], (id) => teams.has(id), a[2]), table = (M) => [at(M, ['g', 'T1', 'T2'], 'T2'), at(M, ['T1', 'g'], 'g'), at(M, ['T1', 'g'], 'T1'), at(M, ['g', 'T1'], 'T2'), at(M, ['T1', 'T2'], 'T2', 'T1'), at(M, ['T2'], 'T2', 'T1')];
  const want = [{ ids: ['g', 'T2'], out: 'T1' }, { ids: ['T1', 'g'], out: null }, { ids: ['T1', 'g'], out: null }, { ids: ['g', 'T1'], out: null }, { ids: ['T1'], out: 'T2' }, { ids: ['T2'], out: null }]; ok(same(table(TM), want), 'a second team takes the first one\'s place in the form, a group beside it stays, and the team that the conversation is to lead gives way to none', table(TM));
  const x = formOn(FM, [{ id: 'g' }, { id: 'T1', led: led() }, { id: 'T2', led: led() }]); x.begin('Master', { team: false }); x.app._ns.taskIds = ['T2', 'g']; ok(same(x.app._nsWithTeam('T1'), ['T1', 'g']), 'a kept form that shall lead a team leaves the other one', x.app._nsWithTeam('T1'));
  const R = await without(MODEL, 'out = ids.filter((id) => id !== stays && teamIs(id));', 'out = [];', 'two-teams-at-once'); ok(same(at(R, ['g', 'T1', 'T2'], 'T2').ids, ['g', 'T1', 'T2']), 'RED (nobody looks): the form sends two, and the hub refuses the start', at(R, ['g', 'T1', 'T2'], 'T2'));
  ok(text('src/lib/new-session-form.js').includes("oneTeam(toggleGroup(this._nsTaskIds(), b.dataset.tg), b.dataset.tg,"), 'the list of groups asks it at each press');
}

console.log('⑮ what a member may use, on its page');
{
  const UF = 'src/lib/team-uses.js', LINE = "import { escHtml, fetchJson, showToast, getStateSync } from './utils.js';", HAVE = 'const { fetchJson, showToast, showConfirmDialog } = globalThis.__page, escHtml = String;', OVER = [HAVE, 'const { fetchJson, showToast, getStateSync, escHtml } = globalThis.__page;'], SOON = ['const LATER_MS = 300;', 'const LATER_MS = 0;'];
  Object.assign(globalThis.__page, { escHtml: (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), getStateSync: () => globalThis.__page.sync || null }); const U = await stand(UF, LINE, 'what-it-may-use', OVER, SOON), F = (...from) => from.map((b) => (typeof b === 'string' ? { by: b } : b));
  const thing = (from, more = {}) => ({ what: 'browser-profile:bp-1', name: 'Shop', from, ...more }), LEADS = { by: 'member', key: 'claude:l', name: 'Pilot' }, table = (M) => [[thing(F(LEADS))], [thing(F('group'))], [thing(F('user', LEADS))], [thing(F('everyone', 'group'))], [thing(F('lead')), { leads: true }], [thing(F('group')), { leads: true }], [thing(F('user', 'lead')), { leads: true }], [thing([], { own: true })], [thing(F('user'), { rule: true })], [thing(F('group'), { rule: true })], [thing([])]].map((a) => M.cutOf(...a));
  ok(same(table(U), ['cut', 'keep', 'props', 'props', 'cut', 'props', 'cut', null, 'props', null, null]), 'the press beside a thing: a share is cut, and so is what the lead has as the lead, also where it has it by its name besides; what the team\'s group gives is kept from this one, what the person gave is changed where it was given; what it stored itself, and a rule that nobody gave it by name, have none', table(U));
  const R = await stand(UF, LINE, 'a-group-is-cut', OVER, ["if (by.has('group')) return leads ? 'props' : 'keep'; return 'cut';", "return 'cut';"]); ok(table(R)[1] === 'cut', 'RED (a Task Group\'s is taken like a share): its press takes back what nobody shared', table(R));
  ok(same(['browser-profile:bp-1', 'exit:host-1:run', 'exit:host-1:use', 'channel-api:mail', 'odd'].map((what) => U.thingWords({ what, name: 'Box' })).map((w) => w.includes('Box')), [true, true, true, true, true]) && new Set(['exit:host-1:run', 'exit:host-1:use', 'channel-reach:account:mail', 'channel-api:mail'].map((what) => U.thingWords({ what, name: 'Box' }))).size === 4, 'two things of one name are told apart by what they are of it', ['exit:host-1:run', 'exit:host-1:use', 'channel-reach:account:mail', 'channel-api:mail'].map((what) => U.thingWords({ what, name: 'Box' })));

  /** one team's panel over a hub that answers when this suite says so */
  const panel = (M) => {
    const log = { asked: [], drawn: [], props: [], said: [], off: 0 }, on = []; globalThis.__page.sync = { init() { }, on: (s, k, fn) => on.push(fn), off: () => { log.off++; } }; globalThis.__page.say = (words) => log.said.push(words); globalThis.__page.hub = (url, o = {}) => new Promise((answer) => log.asked.push({ url, body: o.body ? JSON.parse(o.body) : null, answer }));
    const x = M.usesOf('T 1', { drawn: (anew) => log.drawn.push(!!anew), props: (key) => log.props.push(key), press: (name, words) => `<button data-act="${name}">${words}</button>`, leadOf: () => 'claude:l' }), el = (key, what, checked) => ({ checked, closest: (s) => (s === '[data-key]' ? { dataset: { key } } : s === '.team-w-use' ? { dataset: { of: key } } : what ? { dataset: { what } } : null) }); return { x, log, el, change: () => on.forEach((fn) => fn()) };
  };
  const A = { key: 'claude:a', name: 'Cook' }, page = (things, more = {}) => ({ ok: true, things, kept: [], shares: true, unknown: [], gave: [], ...more }), acts = (h) => [...h.matchAll(/data-act="([a-z-]+)"/g)].map((m) => m[1]), later = () => new Promise((done) => setTimeout(done, 5));
  const p = panel(U), shut = [p.x.html(A), p.x.button(A).includes('aria-expanded="false"')]; p.x.act('uses', p.el(A.key)); const wait = p.x.html(A); p.log.asked[0].answer(page([thing(F(LEADS), { name: '<b>Shop</b>' }), thing(F('group'), { what: 'exit:h:run', name: 'Box', alone: true })], { kept: [{ what: 'browser-profile:bp-2', by: 'its lead', key: null }], unknown: [{ door: 'vault-use', code: 'vault_locked' }] })); await turn(); const h = p.x.html(A);
  ok(same(shut, ['', true]) && p.log.asked[0].url === '/api/teams/T%201/uses?member=claude%3Aa' && wait.includes('role="status"') && same(acts(h), ['use-cut', 'use-keep', 'use-let', 'use-shares']) && h.includes('checked') && !h.includes('<b>') && h.includes('role="note"') && h.split('it cannot let others use it').length === 2 && p.x.html({ key: 'claude:b' }) === '', 'behind its press: what it may use, each with its press, what is kept from it, what nobody can say now, and whether it shares, and which of them goes no further; a name is a word and no markup; the others stay shut', { shut, asked: p.log.asked[0].url, acts: acts(h) });
  const first = p.x.act('use-cut', p.el(A.key, 'browser-profile:bp-1')); p.x.act('use-cut', p.el(A.key, 'browser-profile:bp-1')); const sent = p.log.asked.slice(1).map((a) => [a.url, a.body]); p.log.asked[1].answer({ ok: true, thing: 'Shop', still: F('user') }); await turn(); await turn();
  ok(same(sent, [['/api/teams/T%201/uses', { member: 'claude:a', act: 'cut', what: 'browser-profile:bp-1' }]]) && p.log.said.length === 1 && p.log.said[0].includes('Shop') && p.log.asked.length === 3 && p.log.asked[2].body === null, 'a press is sent once however often it is pressed; that it may still use the thing is said, and the list is read again', { sent, said: p.log.said }); p.log.asked[2].answer(page([])); await first;
  const box = p.x.act('use-shares', p.el(A.key, null, false)); const b1 = p.log.asked[3].body; p.log.asked[3].answer({ ok: false, code: 'list_full' }); await turn(); await turn(); p.log.asked[4].answer(page([])); await box; p.x.act('use-props', p.el(A.key, 'x:1')); ok(same(b1, { member: 'claude:a', act: 'shares_nothing' }) && p.log.said.length === 2 && p.log.said[1] === TW.teamNo({ code: 'list_full' }) && p.log.drawn.at(-2) === true && same(p.log.props, [A.key]), 'the tick is sent as it stands; a refusal is said in the page\'s words and the box drawn anew; what is changed elsewhere opens there', { b1, said: p.log.said, drawn: p.log.drawn });
  // a list that is late is not the one that is drawn; what others change is read again, once for many; one that is gone, and a window that is closed, ask nothing
  p.change(); p.change(); await later(); const n1 = p.log.asked.length; p.change(); await later(); const n2 = p.log.asked.length; p.log.asked[n2 - 1].answer(page([thing(F(LEADS), { name: 'New' })])); await turn(); p.log.asked[n1 - 1].answer(page([thing(F(LEADS), { name: 'Old' })])); await turn(); const late = p.x.html(A);
  ok(n1 === 6 && n2 === 7 && late.includes('New') && !late.includes('Old'), 'another page\'s change is read again, two at once as one; an answer that is overtaken is dropped', { n1, n2 });
  p.x.only(['claude:b']); const none = p.x.html(A); p.change(); await later(); const n3 = p.log.asked.length; p.x.act('uses', p.el(A.key)); p.x.drop(); p.change(); await later(); ok(none === '' && n3 === 7 && p.log.asked.length === 8 && p.log.off === 1, 'one that is of the team no more has no list, and a closed window hears nothing', { n3, asked: p.log.asked.length, off: p.log.off });
  const w = text(WINDOW); ok(w.includes('${uses.html(m)}</li>`') && w.includes('${uses.html(lead)}</div>`') && w.includes("name.startsWith('use-')) return uses.act(name, el);") && w.includes('uses.drop();'), 'the team\'s window draws it under each member and under the lead, hands it every press, and lets it go when it closes');
}

console.log('⑯ closed, as it ships (主开发 r18771)');
{
  const RECORD = 'src/team-record.js', PF = 'src/server/team-press.js', WF = 'src/server/task-groups-wiring.js', KNOB = 'VIBESPACE_TEAMS_OPEN', { TaskGroupManager } = require('../src/task-groups.js'), WIRE = require('../' + WF);
  const cjs = (f, from, to, name) => MK.load(f, anchored(text(f), from, to, name), name), quiet = async (fn) => { const cl = console.log, cw = console.warn; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = cl; console.warn = cw; } };
  /** `fn` in the environment that this hub was started with */
  const under = async (value, fn) => { const had = process.env[KNOB]; if (value === undefined) delete process.env[KNOB]; else process.env[KNOB] = value; try { return await quiet(fn); } finally { if (had === undefined) delete process.env[KNOB]; else process.env[KNOB] = had; } };
  /** ONE HUB over the real store and the real routes: a team is asked for → what the press answers, what stands after it, and what the page reads. `led`: a team stands there already, and its limits are set */
  let made = 0; const hub = async ({ P = PRESS, W = WIRE, led: has = false } = {}) => {
    const dir = scratchDir(`team-closed-${++made}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), routes = {}, app = Object.fromEntries(['get', 'post', 'patch', 'delete', 'put'].map((m) => [m, (p, h) => { routes[`${m} ${p}`] = h; }])); app.use = () => { };
    W.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({ epoch: 1, seq: 2 }), flush: async () => true }, activeSessions: new Map(), sameToken: () => false, serverSetting: () => undefined, sessionStatusKey: () => null, spendGuard: null });
    tg.create({ title: 'An ordinary group' }); const T = has ? tg.createTeam({ title: 'Harbour' }).id : null, press = P.create({ tasks: () => tg, sessions: () => new Map(), keyOf: () => null, program: () => ({ caps: { peerDelivery: 'cli-inbox' }, told: true }) }), r = await press.make({ title: 'Quay' });
    let page = null; routes['get /api/tasks']({ headers: {}, query: {} }, { json: (o) => { page = JSON.parse(J(o)); } }); const st = T && (await press.state(T)).team, set = T && (await press.limits(T, { limits: { most: 3 }, base: st.stamp }));
    return { made: r.ok ? 'made' : r.code, groups: page.tasks.map((t) => t.title).sort(), says: Object.keys(page), open: page.teamsOpen, ...(T ? { set: set.ok === true && tg.ledOf(T).limits.most } : {}) };
  };
  const ships = await under(undefined, () => hub()), other = ['0', '', 'true', 'yes'].map((v) => TR.teamsOpen({ [KNOB]: v })), open = await under('1', () => hub());
  ok(same(ships, { made: 'teams_not_open', groups: ['An ordinary group'], says: ['tasks', 'epoch', 'seq'] }) && TR.teamsOpen({}) === false && other.every((v) => v === false), 'the hub makes no team and says so by name, no group is left behind, and its list of groups is answered as in 2.369.463: not a word about teams', { ships, other });
  ok(same(open, { made: 'made', groups: ['An ordinary group', 'Quay'], says: ['tasks', 'epoch', 'seq', 'teamsOpen'], open: true }), 'with the knob of the suites it is made, and the page is told', open);
  const R2 = await under(undefined, () => hub({ P: cjs(PF, "if (!open()) return no('teams_not_open',", "if (false) return no('teams_not_open',", 'the-hub-does-not-ask') })), R3 = cjs(RECORD, 'const OPEN = false;', 'const OPEN = true;', 'it-ships-open').teamsOpen({}), R4 = await under(undefined, () => hub({ W: cjs(WF, "(require('../team-record.js').teamsOpen(process.env) ? { teamsOpen: true } : {})", '{ teamsOpen: true }', 'the-page-is-told-open') }));
  ok(R2.made === 'made' && R3 === true && R4.open === true, 'RED (the hub does not ask): a page of its own makes one. RED (the one word): it ships open. RED (the page is told whatever holds): its doors are drawn', { R2, R3, R4 });
  const stands = await under(undefined, () => hub({ led: true })); ok(same([stands.made, stands.set, stands.groups], ['teams_not_open', 3, ['An ordinary group', 'Harbour']]), 'a team that stands is whole: the list has it, and its limits are set', stands);

  // ── THE PAGE ──
  const TASKS = text('src/lib/sidebar-tasks.js'), CARD = text('src/lib/session-card.js'), cut = (src, head) => { const i = src.indexOf(head); if (i < 0) throw new Error('not there: ' + head); return src.slice(i, src.indexOf('\n  };\n', i) + 5); };
  /** what the page makes of the hub's answer: its own reader of the list, over this answer → may a team be made here */
  const DELTA = require('../src/task-delta.js'), reads = async (answer, src = TASKS) => { const proto = {}; new Function('proto', 'fetch', 'fetchVerdict', 'listVerdict', 'showToast', 'tr', cut(src, 'proto._fetchTasks = '))(proto, async () => ({ ok: true, json: async () => answer }), DELTA.fetchVerdict, DELTA.listVerdict, () => { }, String); const x = Object.assign(Object.create(proto), { _afterTasksChange() { }, _onTasksDelta() { } }); await x._fetchTasks(); return x._tasksLoaded === true ? x._teamsOpen : 'not read'; };
  const LIST = { tasks: [], epoch: 1, seq: 2 }, told = [await reads(LIST), await reads({ ...LIST, teamsOpen: true }), await reads({ ...LIST, teamsOpen: 'yes' }), await reads({ ...LIST, teamsOpen: true }, anchored(TASKS, 'this._teamsOpen = data.teamsOpen === true;', '', 'the word is not read'))];
  ok(same(told, [false, true, false, null]), 'the page takes it from the list of groups, and what is not said is no. RED (not read): it never opens', told);
  /** the menu of a group and the row of a card's menu */
  const menu = (open, g = { id: 'g' }, src = TASKS) => { const proto = {}; let got = null; new Function('proto', 'tr', 'isTeam', 'showContextMenu', cut(src, 'proto._showTaskContextMenu = '))(proto, String, TM.isTeam, (x, y, items) => { got = items.map((m) => (m.separator ? '—' : m.label)); }); Object.assign(Object.create(proto), { _taskById: () => g, _teamsOpen: open })._showTaskContextMenu(0, 0, g.id); return got; };
  const card = (open, src = CARD) => { const i = src.indexOf("id: 'session.leadTeam'"), at = src.indexOf('when: ', i) + 6; return new Function(`return ${src.slice(at, src.indexOf(',\n    run: ', at))}`)()({ s: { status: 'live', webuiId: 'w', webuiMode: 'chat' }, state: { _teamsOpen: open, _inTeam: () => false } }); };
  const AS_463 = ['Details…', 'Backlog & activity…', 'New session in this task…', 'Rename', 'Archive', 'Convert to task', 'Linked folders', '—', 'Delete Task Group'], NEW = 'New team in this Task Group…';
  ok(same(menu(false), AS_463) && same(menu(undefined), AS_463) && card(false) === false && card(undefined) === false, 'the menu of a group is the one of 2.369.463, line by line, and a chat\'s card does not offer to lead a team; before the hub has said anything too', { menu: menu(false), card: card(false) });
  ok(same(menu(true).filter((l) => l !== NEW), AS_463) && menu(true).includes(NEW) && card(true) === true && menu(false, { id: 'T', led: led() }).includes('Open the team'), 'open, each has its one line more; the menu of a team that stands is whole either way', { menu: menu(true), team: menu(false, { id: 'T', led: led() }) });
  ok(menu(false, undefined, anchored(TASKS, 't.archived || !this._teamsOpen ?', 't.archived ?', 'a group offers one')).includes(NEW) && card(false, anchored(CARD, '!!c.state._teamsOpen && ', '', 'a card offers one')) === true, 'RED (not asked): the group\'s menu and the card\'s offer a team that the hub refuses');
  /** THE FORM: is the switch drawn, and what is the form after each door that asks for a team: the switch itself, a group's menu, a chat's card, over a form that was kept */
  const form = async (open, M = FM, more = {}) => {
    const x = formOn(M, [{ id: 'g' }]), on = new Set(), toggles = (e, into) => { e.classList = { ...e.classList, toggle: (c, v) => (v ? into.add(c) : into.delete(c)) }; return e; }; x.app.sidebar._teamsOpen = open; delete x.app._nsPaintTeam; globalThis.document.querySelector = () => null;
    toggles(x.el['dialog-new-session'], new Set()).querySelector = () => null; x.el['ns-what'] = Object.assign(toggles({}, on), { querySelectorAll: () => [] }); x.el['row-team'] = { firstChild: {} }; x.el['ns-team-limits'] = {}; x.begin('Pilot', { team: false }); Object.assign(x.app._ns, more); x.app._nsPaintTeam(); const drawn = !on.has('hidden');
    x.app._nsPaintTeam = () => { }; x.app._nsRender = () => { }; const is = () => [!!x.app._ns.team, x.app._ns.taskIds.length], ways = []; x.app._nsWhat('team'); ways.push(is()); x.app._nsWhat('conv'); x.app._nsTeamFor(['g']); ways.push(is()); x.app._nsWhat('conv'); x.app._nsTeamFor(['g'], 'claude:x'); ways.push(is()); return { drawn, ways, asked: x.log.asked.length };
  };
  const shut = await form(false), wide = await form(true), R5 = await form(false, await stand(FORM, HUB, 'the-switch-stands', ["shell || !!leads || !this.sidebar?._teamsOpen);", 'shell || !!leads);'])), R6 = await form(false, await stand(FORM, HUB, 'any-door-turns-it', [" || (what === 'team' && !this.sidebar?._teamsOpen)) return;", ') return;']));
  ok(same(shut, { drawn: false, ways: [[false, 0], [false, 0], [false, 0]], asked: 0 }) && wide.drawn && wide.ways.every(([team]) => team) && /<span class="ns-seg ns-what hidden" id="ns-what"/.test(text('public/index.html')), 'the form of a new session has no switch, from its first moment on, and whatever door asks for a team it stays a conversation\'s and asks the hub nothing; open, it turns', { shut, wide });
  ok(R5.drawn === true && R6.ways.some(([team]) => team), 'RED (the switch is drawn), RED (the doors behind it turn the form): the person fills in a team that the hub refuses', { R5, R6 });
  ok(/\.ns-what\.hidden[^{}]*\{ display: none; \}/.test(text('public/style.css')), 'and it leaves no hole: put away, it has no place');
  const plain = [{ id: 'g1' }, { id: 'g2', archived: true }, { id: 'g3', parents: ['g1'] }], drawn = TM.blocksOf(plain); ok(same(drawn.blocks.map((g) => g.id), ['g1', 'g2', 'g3']) && ![...drawn.inside.values()].some((l) => l.length), 'a list without a team is drawn as it was: each group a block of its own, in the same order', drawn.blocks);
}

console.log('⑰ what a member may do to the others');
{
  const GF = 'src/lib/team-managing.js', LINE = "import { createModalShell, escHtml, fetchJson, showToast } from './utils.js';", HAVE = 'const { fetchJson, showToast, showConfirmDialog } = globalThis.__page, escHtml = String;', MINE = [HAVE, 'const { fetchJson, showToast, escHtml, createModalShell } = globalThis.__page;'], M = await stand(GF, LINE, 'what-it-may-do', MINE);
  const A = 'claude:a', B = 'claude:b', C = 'claude:c', HERE = [A, B, C], row = (act, over, pass = false) => ({ act, over, pass }), facts = (rows) => TR.rightsFacts(rows.map((r) => ({ over: [], ...r }))).map((f) => f.join(' ')).sort(), back = (m, rows, here = HERE) => m.rightsFrom(m.formOfRights(rows, here));
  const FORMS = [[], [row('end', 'team', true)], [row('end', ['own'])], [row('end', [A, C], true)], [row('end', ['own', B])], [row('open', []), row('report', [], true)], TR.TO_GIVE.map((act) => row(act, TR.TO_NOBODY.includes(act) ? [] : 'team'))];
  ok(FORMS.every((rows) => same(facts(back(M, rows)), facts(rows))), 'a form that nobody touched sends back what it read: the whole team, those it opens, by name, both, and what is done to nobody', FORMS.map((rows) => [facts(rows), facts(back(M, rows))]).filter(([a, b]) => !same(a, b)));
  const form = M.formOfRights([row('end', ['own', B])], HERE); ok(form.end.k === 'pick' && form.end.own === true && same(form.end.ids, [B]) && M.formOfRights([row('end', ['own'])], HERE).end.k === 'own' && M.formOfRights([row('end', ['own'])], HERE).end.own === true && form.set.k === '' && same(Object.keys(form), [...TR.TO_GIVE]), '«those it opens» beside names is kept where it stands, and every right that can be given has its line', form);
  ok(same(back(M, [row('end', [B, 'claude:gone'])]), [row('end', [B])]) && same(back(M, [row('end', ['claude:gone'])]), []), 'somebody who left is in no list of it, and a list with nobody in it gives nothing', back(M, [row('end', ['claude:gone'])]));
  const R1 = await stand(GF, LINE, 'own-goes-with-the-save', MINE, ["[...(v.own ? [OWN] : []), ...v.ids]", 'v.ids']); ok(!same(facts(back(R1, FORMS[4])), facts(FORMS[4])), 'RED (those it opens are dropped beside names): a save of another right takes them away', back(R1, FORMS[4]));
  // changed elsewhere meanwhile: what the person changed stays, with what stands beside it; the rest is as it stands
  const at = (rows, here = HERE) => M.formOfRights(rows, here), READ = [row('end', [A]), row('set', 'team'), row('report', [])], NOW = [row('end', [A, 'claude:new']), row('words', [B])], WIDER = [...HERE, 'claude:new'], hand = at(READ); hand.set = { ...hand.set, k: 'pick', ids: [B, C] }; hand.counts = { ...hand.counts, k: 'team' };
  const again = (m) => { const g = m.formAgain(hand, at(READ), at(NOW, WIDER), WIDER); return { rows: m.rightsFrom(g.form), beside: g.beside }; }, g1 = again(M), left = M.formAgain(hand, at(READ), at(READ, [A, B]), [A, B]);
  ok(same(facts(g1.rows), facts([row('end', [A, 'claude:new']), row('set', [B, C]), row('words', [B]), row('counts', 'team')])) && same(Object.keys(g1.beside).sort(), ['counts', 'set']) && g1.beside.set === null && same(M.rightsFrom(left.form).find((r) => r.act === 'set').over, [B]) && same(M.rightsFrom(left.form).find((r) => r.act === 'end').over, [A]), 'a save that was overtaken: what was ticked here stays, with what stands beside it; whoever came since is on the lists and in the rows that name them; whoever left is on none', { g1, left: M.rightsFrom(left.form) });
  const R2 = await stand(GF, LINE, 'the-hand-is-lost', MINE, ['if (one(act, mine[act]) === one(act, was[act])) return', 'if (mine) return']); ok(!again(R2).rows.some((r) => r.act === 'counts'), 'RED (what stands is drawn over the hand): what the person had just ticked is gone, without a word', again(R2).rows);
  // the chips
  const nameOf = (k) => ({ [A]: 'Cook', [B]: '<b>Prices</b>' }[k] || k), chips = (m, rights) => [...m.rightChips({ rights }, nameOf).matchAll(/<span class="team-w-(?:chip|none)">([\s\S]*?)<\/span>/g)].map((x) => x[1]), rights = { rows: [row('end', 'team', true), row('report', []), row('set', ['own', A])], by: [{ act: 'words', by: B, over: [A], pass: false }] };
  const drawn = chips(M, rights), names = TR.TO_GIVE.map((act) => M.rightName(act)); ok(drawn.length === 4 && drawn[0].includes('the whole team') && drawn[0].endsWith('may pass it on') && drawn[1] === M.rightName('report') && drawn[2].includes('those it opens') && drawn[2].includes('Cook') && !drawn[2].includes('pass') && drawn[3].includes('from “&#60;b&#62;Prices') && !M.rightChips({ rights }, nameOf).includes('<b>'), 'a chip a right, in words that need no pointer over it: over whom, that it may be passed on, and from which member it is; a name is never markup', drawn);
  ok(new Set(names).size === names.length && names.every((n, i) => n !== TR.TO_GIVE[i]) && chips(M, { rows: [], by: [] }).length === 1 && chips(M, undefined).length === 1, 'each right has a name of its own, and who manages nobody is said to', { names, none: chips(M, undefined) });
  ok(M.speaksFirst({ rights }) && M.speaksFirst({ rights: { rows: [], by: [{ act: 'report', by: A }] } }) && !M.speaksFirst({ rights: { rows: [row('end', 'team')], by: [] } }) && !M.speaksFirst({}), 'who speaks to the person first: by the lead\'s word or by a member\'s', rights);
  ok(M.managesSome({ rights }) && M.managesSome({ rights: { rows: [], by: [{ act: 'open', by: A }] } }) && !M.managesSome({ rights: { rows: [row('report', []), row('words', 'team'), row('give', 'team')], by: [] } }) && !M.managesSome({}) && /\(lead && speaksFirst\(m\)\)/.test(text(WINDOW)) && /some\.length \? t\('The lead is stopped\. Until it runs again, only who has a right to it/.test(text(WINDOW)) && text(WINDOW).indexOf("['swap', 'lead', 'rights'].includes(name) && task()?.archived") < text(WINDOW).indexOf("if (name === 'rights') {"), 'while the lead is stopped the page names who may still open, direct and end; while nobody leads nobody speaks first; the rights of an archived team are not opened');
  const w = text(WINDOW), says = [...text(GF).matchAll(/^ {2}([a-z_]+): \((?:r, nameOf)?\) => t\(/gm)].map((m) => m[1]), hub = ['list_changed', 'over_leads', 'over_gone', 'nothing_to_take', 'list_full', 'on_lead', 'no_member', 'no_team', 'TASK_GROUPS_UNREAD']; ok(hub.every((c) => says.includes(c) || TW.knowsNo(c)) && ['list_changed', 'nothing_to_take', 'list_full'].every((c) => says.includes(c)), 'what the hub refuses a save for has its sentence, and where the words of the limits or of the things would be wrong, one of its own', { says });
  ok(w.includes('${rightChips(m, called)}') && w.includes("press('rights', t('Change its rights…'))") && w.includes('askRights({ teamId: id, member: m,') && w.includes("put(f('first'),"), 'the team\'s window draws the chips under each member, opens the form, and says who speaks first');
}
report();
