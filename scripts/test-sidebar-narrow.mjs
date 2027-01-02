#!/usr/bin/env node
// test-sidebar-narrow — THE LIST OF TASK GROUPS UNDER A SEARCH OR A FILTER (the owner's question of 2027-01-02, src/lib/sidebar-narrow.js). In this process, the product's own sidebar: its filters, its verdict of each row, both boards, the team's block; over a small document (scripts/lib/page-dom.mjs).
// Stood in for: a conversation's card, the lazy building of them, the hub.
//   ① without one nothing is another · ② a block without a match is not drawn, and one line says how many · ③ of a team some match · ④ its own name matches · ⑤ a filter of agents · ⑥ a lead that is really gone · ⑦ the numbers at a head, and whoever waits · ⑧ a jump, a fold, a drag · ⑨ the phone, the flat list, the folders · ⑩ red copies
// Run: node scripts/test-sidebar-narrow.mjs
import { anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { installPageDom } from './lib/page-dom.mjs';
import { checker } from './lib/check.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const REPO = path.resolve(new URL('..', import.meta.url).pathname), J = JSON.stringify, same = (a, b) => J(a) === J(b), { ok, report } = checker(), dom = installPageDom();
globalThis.localStorage = globalThis.sessionStorage = (() => { const at = new Map(); return { getItem: (k) => (at.has(k) ? at.get(k) : null), setItem: (k, v) => { at.set(k, String(v)); }, removeItem: (k) => { at.delete(k); } }; })();
const text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), href = (f) => pathToFileURL(path.isAbsolute(f) ? f : path.join(REPO, f)).href, MK = mutantCopies('sidebar-narrow', REPO), turn = () => new Promise((r) => setTimeout(r, 0));
const { Sidebar } = await import(href('src/lib/sidebar.js')), { installSidebarState } = await import(href('src/lib/sidebar-state.js')), N = await import(href('src/lib/sidebar-narrow.js'));
/** a red copy of one file of the sidebar, laid over a sidebar of its own */
const INSTALLS = { 'src/lib/sidebar-narrow.js': 'installSidebarNarrow', 'src/lib/sidebar-team.js': 'installSidebarTeam', 'src/lib/sidebar-tasks.js': 'installSidebarTasks' };
const red = async (f, from, to, name) => { const M = await import(href(MK.write(f, anchored(text(f), from, to, name), name, { esm: true }))); class Side extends Sidebar { } M[INSTALLS[f]](Side); return Side; };

// ── a list of its own ──
let now = Date.now(); const row = (id, name, more = {}) => ({ sessionKey: `claude:${id}`, sessionId: id, backend: 'claude', backendSessionId: id, name, status: 'stopped', cwd: '/w', startedAt: now -= 60e3, ...more }), team = (id, title, lead, members, more = {}) => ({ id, title, createdAt: now -= 1e3, sessions: [lead, ...members].filter(Boolean).map((x) => `claude:${x}`), led: { lead: lead ? `claude:${lead}` : null, limits: {}, members: members.map((m) => ({ key: `claude:${m}`, for: '' })) }, ...more }), group = (id, title, sessions, more = {}) => ({ id, title, createdAt: now -= 1e3, sessions: sessions.map((x) => `claude:${x}`), ...more });
const ROWS = () => [row('a1', 'Always-On quay'), row('a2', 'prices'), row('s1', 'homework'), row('l1', 'Captain'), row('m1', 'always-on sails'), row('m2', 'ropes'), row('m3', 'anchors'), row('l2', 'Night'), row('k1', 'lamps'), row('l3', 'Cook'), row('c1', 'soup'), row('u1', 'always-on loose'), row('u2', 'loose')];
const TASKS = () => [group('G1', 'Harbour', ['a1', 'a2']), group('G2', 'School', ['s1']), group('G3', 'Empty', []), team('T1', 'Fleet', 'l1', ['m1', 'm2', 'm3']), team('T2', 'Always-On crew', 'l2', ['k1']), team('T3', 'Galley', 'l3', ['c1'], { parents: ['G1'] })];
/** the sidebar as its constructor leaves it, without what reaches for a window or the hub */
function side({ Side = Sidebar, rows = ROWS(), tasks = TASKS(), search = '', tab = 'tasks', phone = false, archived = [], waits = [], ...more } = {}) {
  document.body.innerHTML = `<div id="sb"><input id="session-filter"><div class="sidebar-section"><div id="list"></div></div></div>`; const x = Object.create(Side.prototype), el = document.getElementById('sb'), listEl = document.getElementById('list'); document.getElementById('session-filter').value = search; const bound = [];
  Object.assign(x, { el, listEl, app: { getWaitingSessionKeys: () => new Set(waits.map((k) => `claude:${k}`)), openTeam() { }, openTaskDetail() { }, sessionAsks: null, teamTalks: null, showNewSessionDialog() { } }, _allSessions: rows, _webuiSessions: [], _tasks: tasks, _activeTab: tab, _boardView: 'groups', _backendFilter: new Set(), _hostFilter: new Set(), _agentKindFilter: 'primary', _stoppedOnly: false, _statusFilter: new Set(['live', 'tmux', 'external', 'stopped']), _activeView: null, _expandedFolders: new Set(), _collapsedFolders: new Set(), _archivedIds: new Set(archived.map((k) => `claude:${k}`)), _archivedFolders: new Set(), _starredIds: new Set(), _customNames: {}, _sessionStatuses: {}, _mobileMode: phone, _orders: [], bound,
    _buildSessionCard: (s) => { const c = document.createElement('div'); c.className = 'session-item-card'; c._row = s; c._sessionId = s.sessionId; c.innerHTML = '<div class="session-card-row"><div class="session-card-lines"><div class="session-card-main"><span class="session-card-name"></span></div></div></div>'; c.querySelector('.session-card-name').textContent = s.name; return c; },
    _observeFolder: (g, box, items) => { box._lazyItems = items; for (const s of items) box.appendChild(x._buildSessionCard(s)); }, _setupLazyFolders() { }, _renderQuickTabs() { }, _renderAgentKindQuickTabs() { }, _renderStoppedQuickTab() { }, _ensureHostsData() { }, _wbHealHostSelections() { }, _renderServiceHintRows() { }, _keepFolds() { }, _nowHeard() { }, _taskBind: (id, s) => { bound.push([id, s.sessionKey || s]); }, _taskAddFolder: (id, f) => { bound.push([id, f]); }, _rowsNow() { }, ...more }); x._render(); return x;
}
const words = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null), names = (e) => [...e.querySelectorAll('.session-item-card')].filter((c) => c._row && !c.hidden).map((c) => c._row.sessionId), titleOf = (g) => { const p = g.querySelector('.folder-path'); return p.childNodes[0].textContent.trim(); };
/** what stands there: each block by its name with who is drawn in it, and the line at the end */
const shows = (x) => ({ blocks: [...x.listEl.querySelectorAll('.folder-group')].map((g) => [titleOf(g), names(g)]), foot: words(x.listEl.querySelector('.list-narrow-foot')) }), block = (x, id) => [...x.listEl.querySelectorAll('.team-block')].find((b) => b._teamOf === id) || null, fold = (x, id) => words(block(x, id)?.querySelector('.team-fold')), press = (e) => e.dispatchEvent(new Event('click', { bubbles: true }));
const type = (x, v) => { document.getElementById('session-filter').value = v; x._render(); };

console.log('① without a search nothing is another');
{
  const x = side(), s = shows(x); ok(same(s, { blocks: [['Harbour', ['l3', 'a1', 'a2']], ['School', ['s1']], ['Empty', []], ['Fleet', ['l1']], ['Always-On crew', ['l2']], ['Untagged', ['u1', 'u2']]], foot: null }) && words(x.listEl).includes('No sessions in this task') && fold(x, 'T1') === 'Members: 3', 'every group and team stands there, one that is really empty says so, and no line at the end', s);
  ok(same([{}, { kindFilter: 'primary', statusOn: [1, 2, 3, 4] }, { kindFilter: '', tasksTab: true, statusOn: [] }, { term: 'a', tasksTab: true }, { backendFilter: ['codex'], tasksTab: true }, { kindFilter: 'subagent', tasksTab: true }, { statusOn: [1], stoppedOnly: false }, { statusOn: [1], tasksTab: true }, { term: 'a', hostFilter: ['h'], tasksTab: true }].map((c) => { const n = N.narrowsOf({ statusOn: [1, 2, 3, 4], ...c }); return n ? N.clearWord(n) : null; }), [null, null, null, 'Clear search', 'Clear filters', 'Clear filters', 'Clear filters', null, 'Clear search and filters']), 'what narrows a list: a search, a filter of agents, machines or kinds, and on the other lists one of states; the main conversations alone is how it always stands. The press is called by what it clears');
}

console.log('② a block without a match is not drawn');
{
  const x = side({ search: 'Always-On' }), s = shows(x); ok(same(s.blocks, [['Harbour', ['a1']], ['Fleet', ['m1']], ['Always-On crew', ['l2']], ['Untagged', ['u1']]]) && !block(x, 'T3'), 'a group in which nobody matches, a team, also one inside a group that is drawn, and an empty group are gone; who matches is where it was', s);
  ok(s.foot === '2 more Task Groups have no matching conversations Clear search' && !/No sessions in this task|not in this list/.test(words(x.listEl)), 'one line says how many, and no block says something that is not so', s.foot);
  press(x.listEl.querySelector('.list-narrow-foot button')); ok(document.getElementById('session-filter').value === '' && shows(x).blocks.length === 6 && shows(x).foot === null, 'the press beside it clears the search, and everything is there again');
  const none = side({ search: 'zzz' }), all = shows(none); ok(same(all, { blocks: [], foot: 'No matching conversations Clear search' }) && none.listEl.querySelectorAll('.narrow-drop').length === 5, 'where nobody matches at all, that line stands there alone, and counts no others: no empty page', all);
  const bare = side({ search: 'zzz', tasks: [] }); ok(shows(bare).foot === 'No matching conversations Clear search', 'and with no group to count it says just that', shows(bare));
  ok(same([[group('a', 'A', [])], [group('a', 'A', []), group('b', 'B', [])], [team('a', 'A', 'x', [])], [team('a', 'A', 'x', []), team('b', 'B', 'y', [])], []].map(N.hiddenWord), ['1 more Task Group has no matching conversations', '2 more Task Groups have no matching conversations', '1 more team has no matching conversations', '2 more teams have no matching conversations', 'No matching conversations']), 'one and several, groups and teams, by their names');
}

console.log('③ of a team some match');
{
  const x = side({ search: 'Always-On' }), b = block(x, 'T1'); ok(words(b.querySelector('.session-card-name')) === 'Team: Fleet' && fold(x, 'T1') === 'Members: 3 · matching: 1' && same(names(b), ['m1']) && !b.querySelector('.team-name') && b.querySelector('.team-fold').getAttribute('aria-expanded') === 'true' && !x._expandedFolders.size, 'its lead does not match: the name of the team once, how many of how many, and those below it, unfolded; how the list stands without a search is not touched', words(b));
  press(b.querySelector('.team-fold')); const shut = names(block(x, 'T1')); press(block(x, 'T1').querySelector('.team-fold')); const open = names(block(x, 'T1')); press(block(x, 'T1').querySelector('.team-fold')); type(x, 'always'); const later = names(block(x, 'T1')); ok(same([shut, open, later], [[], ['m1'], ['m1']]) && !x._expandedFolders.size, 'the press folds them and unfolds them, and it holds while this search stands', [shut, open, later]);
  type(x, 'captain'); const l = block(x, 'T1'); ok(words(l.querySelector('.session-card-name')) === 'Captain' && fold(x, 'T1') === 'Members: 3 · matching: 0' && same(names(l), ['l1']) && words(l).includes('Team: Fleet'), 'the lead alone matches: its card, and that none of its members does', words(l)); press(l.querySelector('.team-fold')); ok(words(block(x, 'T1').querySelector('.empty-hint')) === 'No matches', 'unfolded, it says that none matches');
}

console.log('④ its own name matches');
{
  const x = side({ search: 'always-on crew' }); ok(same(shows(x).blocks, [['Always-On crew', ['l2']]]) && fold(x, 'T2') === 'Members: 1' && words(block(x, 'T2').querySelector('.session-card-name')) === 'Night', 'a team whose name is looked for is drawn whole, as ever, folded as it was', shows(x));
  type(x, 'school'); const g = shows(x).blocks; type(x, 'empty'); const e = shows(x).blocks, said = words(x.listEl).includes('No sessions in this task'); type(x, 'harbour'); const h = shows(x).blocks; type(x, 'galley'); const inside = shows(x).blocks; ok(same([g, e, h, inside], [[['School', ['s1']]], [['Empty', []]], [['Harbour', ['l3', 'a1', 'a2']]], [['Harbour', ['l3']]]]) && said, 'a group whose name is looked for: everybody of it, its teams too, and one that is really empty says so; a team inside a group: that team, in the group\'s block', [g, e, h, inside]);
}

console.log('⑤ a filter of agents');
{
  const rows = ROWS(); for (const id of ['m2', 's1']) rows.find((r) => r.sessionId === id).backend = 'codex'; const x = side({ rows, _backendFilter: new Set(['codex']) }), s = shows(x); ok(same(s, { blocks: [['School', ['s1']], ['Fleet', ['m2']]], foot: '3 more Task Groups and teams have no matching conversations Clear filters' }) && fold(x, 'T1') === 'Members: 3 · matching: 1', 'a filter narrows the blocks as a search does, and the press is called after it', s);
  type(x, 'fleet'); const both = shows(x); ok(same(both.blocks, [['Fleet', []]]) && words(block(x, 'T1').querySelector('.session-card-name')) === 'Team: Fleet' && fold(x, 'T1') === 'Members: 3 · matching: 1' && both.foot.endsWith('Clear search and filters'), 'a name that is looked for under a filter: its team is drawn, and the filter holds for who is in it', both);
  press(x.listEl.querySelector('.list-narrow-foot button')); ok(!x._backendFilter.size && shows(x).blocks.length === 6 && localStorage.getItem('backendFilter') === '[]', 'the press clears both, and the browser keeps that');
}

console.log('⑥ a lead that is really gone');
{
  const no = (more) => { const x = side(more), b = block(x, 'T1'); return [...b.querySelectorAll('.team-nolead .session-card-name, .team-nolead .session-card-sub')].map(words).concat([...b.querySelectorAll('.team-nolead .team-go')].map(words).filter((w) => w !== 'Chart')); }, without = ROWS().filter((r) => r.sessionId !== 'l1'), T = TASKS(), helper = ROWS(); Object.assign(helper.find((r) => r.sessionId === 'l1'), { agentKind: 'subagent' });
  const gone = no({ rows: without }), put = no({ archived: ['l1'] }), sub = no({ rows: helper }), none = no({ tasks: T.map((g) => (g.id === 'T1' ? { ...g, led: { ...g.led, lead: null } } : g)) }), early = no({ rows: [] }); ok(gone[0] === 'The lead’s conversation was not found' && gone.includes('It was deleted, or the machine it is on cannot be reached.') && gone.includes('Choose a lead…') && put[0] === 'The lead is archived' && put.includes('Unarchive') && put.includes('Choose a lead…') && sub[0] === 'The lead is not shown in this list' && sub.includes('Show all kinds') && none[0] === 'This team has no lead' && none.includes('Choose a lead…') && early[0] === 'Loading…', 'with nothing that narrows the list, a lead without a card says why, and what can be done: not found, archived, a helper of another one; nobody leads; the list is still being read', { gone, put, sub, none, early });
  ok(no({ rows: without, search: 'ropes' })[0] === 'Team: Fleet', 'under a search it says nothing of that');
}

console.log('⑦ the numbers at a head, and whoever waits');
{
  const rows = ROWS(); for (const id of ['m1', 'm2', 'a1', 'a2']) Object.assign(rows.find((r) => r.sessionId === id), { status: 'live', webuiId: `w-${id}` }); const hub = ['m1', 'm2', 'a1', 'a2'].map((id) => ({ id: `w-${id}`, mode: 'chat', turn: ['m2', 'a2'].includes(id) ? 'waiting' : 'running' })), x = side({ rows, waits: ['m2', 'a2'], _webuiSessions: hub }), head = (id) => words([...x.listEl.querySelectorAll('.folder-group')].find((g) => titleOf(g) === id)?.querySelector('.folder-say')), line = () => [...block(x, 'T1').querySelectorAll('.team-busy, .badge-team-waits')].map(words);
  const whole = [head('Harbour'), head('Fleet'), line()]; type(x, 'always-on'); const part = [head('Harbour'), head('Fleet'), line()]; ok(/1 wait/.test(whole[0]) && /1 wait/.test(whole[1]) && whole[2].some((w) => /waiting for you/.test(w)) && !/wait/.test(part.flat(2).join()) && /1\/1 active/.test(part[0]) && /1\/1 active/.test(part[1]) && same(part[2], ['1 active']), 'under a search every number at a head is of those that are drawn under it, and one that waits and does not match does not turn up', { whole, part });
  ok(x.anyTaskAttention() === true && x._needsNow().size === 2, 'and nothing of its reminders is less for it: the mark of the tab and who needs the person ask everybody', [x.anyTaskAttention(), x._needsNow().size]);
}

console.log('⑧ a jump, and a drag');
{
  const x = side({ search: 'always-on' }); press(block(x, 'T1').querySelector('.team-fold')); x.highlightSession('m1'); const card = [...x.listEl.querySelectorAll('.session-item-card')].find((c) => c._sessionId === 'm1'); ok(!!card && card.classList.contains('highlighted'), 'a jump to one that matches unfolds its team and marks its card, folded by hand or not');
  const data = { 'application/x-session-key': 'claude:u1' }, ev = (type_, to, more = {}) => { const e = new Event(type_, { bubbles: true }); Object.assign(e, { dataTransfer: { types: Object.keys(data), getData: (k) => data[k] || '' }, relatedTarget: null, ...more }); to.dispatchEvent(e); return e; }, drops = () => [...x.listEl.querySelectorAll('.narrow-drop')], open = () => x.listEl.classList.contains('drops-open'), was = open();
  ev('dragenter', card); const held = open(), school = drops().find((d) => words(d) === 'School'); ev('dragover', school); const marked = school.classList.contains('drop-target'); ev('drop', school); ok(!was && held && same(drops().map(words), ['School', 'Empty']) && marked && same(x.bound, [['G2', 'claude:u1']]) && !open(), 'while something is held that a group takes, the groups without a match stand below the line, and take it; then they are gone again', { was, held, drops: drops().map(words), bound: x.bound });
  ev('dragenter', card); ev('dragleave', card); const away = open(); ev('dragover', card); ok(!away && open(), 'a browser that does not say where the hand went to: the next move over the list opens them again'); ev('dragleave', x.listEl); ok(!open() && /\.narrow-drops \{ display: none; \}/.test(text('public/style.css')) && /\.drops-open \.narrow-drops \{ display: block; \}/.test(text('public/style.css')), 'it leaves the list: gone as well'); data['text/plain'] = 'x'; delete data['application/x-session-key']; ev('dragenter', card); ok(!open(), 'of a text that is held nothing opens');
}

console.log('⑨ the phone, the flat list, the folders');
{
  const x = side({ search: 'Always-On', phone: true }), cards = () => [...x.listEl.querySelectorAll('.mobile-folder-card .mobile-folder-path')].map(words); ok(same(cards(), ['Harbour', 'Fleet', 'Always-On crew', 'Untagged']) && shows(x).foot === '2 more Task Groups have no matching conversations Clear search', 'a phone\'s list of groups by the same rule', [cards(), shows(x).foot]);
  press([...x.listEl.querySelectorAll('.mobile-folder-card')][1]); const inside = [names(x.listEl), fold(x, 'T1')]; x._mobileDrilldown = null; x._render(); press([...x.listEl.querySelectorAll('.mobile-folder-card')][0]); ok(same(inside, [['m1'], 'Members: 3 · matching: 1']) && same(names(x.listEl), ['a1']), 'and inside one: who matches, and no team without a match', [inside, names(x.listEl)]);
  const flat = side({ search: 'zzz', _boardView: 'tasks' }); ok(shows(flat).foot === 'No matching conversations Clear search' && !/No sessions yet/.test(words(flat.listEl)), 'the flat list with no match says that, and not that there is nothing yet', words(flat.listEl));
  const f = side({ search: 'zzz', tab: 'folders', _hostsData: { hosts: [] } }), said = words(f.listEl); ok((said.match(/No matches/g) || []).length === 3 && !/No running sessions|Nothing stopped|No older sessions/.test(said) && shows(f).foot === 'Clear search', 'the list by folders: its three parts say «no matches», and the press is there', said);
  const g = side({ tab: 'folders', _activeView: 'live', _hostsData: { hosts: [] } }); ok(shows(g).foot === 'No matching conversations Clear filters', 'and where a filter alone leaves nobody', words(g.listEl)); press(g.listEl.querySelector('.list-narrow-foot button')); ok(g._activeView === null && names(g.listEl).length === 5, 'its press brings them back (the five newest of a folder, as ever)');
}

console.log('⑩ red copies');
{
  const F = 'src/lib/sidebar-narrow.js', K = 'src/lib/sidebar-team.js', B = 'src/lib/sidebar-tasks.js', look = async (f, from, to, name, more = {}) => { const x = side({ Side: await red(f, from, to, name), search: 'Always-On', ...more }); return { ...shows(x), t1: [words(block(x, 'T1')?.querySelector('.session-card-name')), fold(x, 'T1')], all: words(x.listEl) }; };
  const all = await look(F, 'shown: !n || whole || !!(b.teams.length || b.own.length || older.length)', 'shown: true', 'every block'); ok(all.blocks.some(([t]) => t === 'School') && /No sessions in this task/.test(all.all), 'RED (every block is drawn, as it was): a group says that it has no conversations', all.blocks);
  const teams = await look(F, 'b.teams = b.teams.filter((f) => f.whole || f.all.length); ', '', 'every team'); ok(teams.blocks[0][0] === 'Harbour' && /Team: Galley/.test(teams.all), 'RED (every team of a group is drawn): one without a match stands there'); const mute = await look(B, 'if (hidden.length || (this._narrow && none)) this._narrowFoot(hidden, { none });\n  };\n\n  // ── Mobile', '\n  };\n\n  // ── Mobile', 'silent'); ok(mute.foot === null, 'RED (nothing says that there are more): they are gone in silence');
  const lost = await look(K, 'name.textContent = called ? called : part ? tr(\'Team: {team}\', { team: team.title }) :', 'name.textContent = called ? called :', 'the lead is lost', { search: 'ropes' }).catch((e) => ({ t1: [String(e.message)] })); ok(lost.t1[0] !== 'Team: Fleet', 'RED (a search says of a lead that it is gone)', lost.t1);
  const named = await look(F, "named: (g) => !!n.term && String((g && g.title) || '').toLowerCase().includes(n.term)", 'named: () => false', 'by nobody'), crew = named.blocks.some(([t]) => t === 'Always-On crew'); ok(!crew, 'RED (a name does not count): the team that is looked for is not there', named.blocks);
  const rows = ROWS(); Object.assign(rows.find((r) => r.sessionId === 'a2'), { status: 'live', webuiId: 'w-a2' }); const half = side({ Side: await red(B, 'if (drawn && !m.s) continue; ', '', 'half and half'), rows, search: 'Always-On', waits: ['a2'], _webuiSessions: [{ id: 'w-a2', mode: 'chat', turn: 'waiting' }] }), say = words(half.listEl.querySelector('.folder-say')); ok(/1 wait/.test(say), 'RED (the marks count who is not drawn): one waits, and nobody sees who', say);
}
await turn(); report(); process.exit(process.exitCode || 0);
