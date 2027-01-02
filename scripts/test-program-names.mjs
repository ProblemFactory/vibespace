#!/usr/bin/env node
// test-program-names.mjs — FAST (in-process, and two children: the agent's own snapshot and the scanner's text, over a scratch home; no real CLI): A CONVERSATION IS CALLED AS ITS PROGRAM CALLS IT (row B-333c; 主开发 r20078, the person's word: «codex 客户端里是给每个 session 起了名字的»).
//   ① Codex's own file of names and Claude's two title rows, read by one rule: the last naming holds, a broken line costs itself, an empty name is none; what only VibeSpace had handed over («Session 3», the first words) is nobody's
//   ② the same on this computer, over ssh and by a paired machine's agent; an older agent says nothing, and its rows are called by their first words as before; a helper keeps the name of its role; a file that did not change is not read again
//   ③ the ladder: the person's own name, one given at the start, the program's, the first words; a name that went along with a resume and that nobody gave stands in nobody's way, is handed to no program, and is no given one
//   ④ one that runs is called so everywhere in the hub, told once; the usage window calls each conversation as the list does
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk, textOf, nameOf, idOf } from './lib/codex-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), at = (f) => path.join(REPO, f), read = (f) => fs.readFileSync(at(f), 'utf8'), { ok, report } = checker(), J = JSON.stringify, HOME = scratchDir('program-names');
process.env.HOME = HOME; delete process.env.CODEX_HOME;   // BEFORE the product loads: its homes are this scratch one's
const D = require(at('src/discovery-facts.js')), N = require(at('src/session-name.js')), MC = mutantCopies('program-names', REPO), rule = (from, to, tag) => MC.load('src/discovery-facts.js', anchored(read('src/discovery-facts.js'), from, to, tag), tag);

console.log('① THE RULE');
const line = (id, thread_name, updated_at = '2027-01-01T00:00:00Z') => J({ id, thread_name, updated_at }), A = idOf(81), B = idOf(82), C = idOf(83), H = idOf(84), E = idOf(85), S3 = idOf(86);
{
  const text = [line(A, 'A first name'), '{"id":"', line(B, 'The tide tables'), '{"id": 3, "thread_name": "x"}', line(A, '  Repair \n the  lock  '), line(C, 'It had one'), line(C, ''), J({ id: E })].join('\n'), t = D.codexTitlesOf(text), got = [A, B, C, E].map((id) => (t.get(id.toLowerCase()) || {}).name);
  ok(J(got) === J(['Repair the lock', 'The tide tables', '', null]), 'Codex: the last line of an id holds, a broken one costs itself, an emptied name is none', got);
}
const custom = (v) => J({ type: 'custom-title', customTitle: v, sessionId: 's' }), ai = (v) => J({ type: 'ai-title', aiTitle: v, sessionId: 's' }), said = (v) => J({ type: 'system', subtype: 'session_title_changed', title: v }), FIRST = 'fix the sluice gate that sticks in winter, and tell me why it did', called = (rows, first = FIRST, X = D) => X.titleFromText(X.titleLinesOf(rows.join('\n')).join('\n'), { first });
const TITLES = [
  ['the last title that the program made', [ai('One'), ai('Two')], 'Two'], ['…of both kinds', [said('One'), ai('Two')], 'Two'], ['…and the other way round', [ai('One'), said('Two')], 'Two'],
  ['a name that a person gave it there goes before any that came later', [custom('Mine'), ai('One'), ai('Two'), ai('Three'), ai('Four')], 'Mine'], ['the last one of these', [custom('Mine'), custom('Mine, again')], 'Mine, again'],
  ['one that was taken away again', [custom('Mine'), ai('One'), custom('')], 'One'], ['«Session 3», which VibeSpace had handed over', [ai('One'), custom('Session 3')], 'One'], ['…and nothing else', [custom('Session 3')], null],
  ['the first words, handed over by a resume', [ai('One'), custom(FIRST)], 'One'], ['…cut to what a card shows', [ai('One'), custom(FIRST.slice(0, 50))], 'One'], ['a short name that also stands in the first words', [ai('One'), custom('sluice gate')], 'sluice gate'], ['a short name that they begin with', [ai('One'), custom('fix the sluice')], 'fix the sluice'],
  ['a line that is cut', [ai('One'), ai('Two').slice(0, 30)], 'One'], ['words that only quote such a row', [J({ type: 'user', message: { content: ai('Quoted') } })], null],
];
{
  const off = (X) => TITLES.filter(([, rows, want]) => called(rows, FIRST, X) !== want).map(([what]) => what), now = off(D), NM = MC.write('src/session-name.js', anchored(read('src/session-name.js'), "  return !!b && (a === b", "  return false && (a === b", 'any name'), 'any-name'), words = off(MC.load('src/discovery-facts.js', anchored(read('src/discovery-facts.js'), "require('./session-name.js')", `require(${J(NM)})`, 'its ladder'), 'its-ladder'));
  ok(!now.length, `Claude: ${TITLES.length} transcripts, each called as its program calls it`, now); ok(J(words) === J(['the first words, handed over by a resume', '…cut to what a card shows']), 'RED (any custom title is a person\'s): the first words are the name again', words);
  const blind = off(rule("if (d.type === 'custom-title') { if (given === undefined) given = titleWords(d.customTitle); } else if", 'if', 'no-custom')); ok(blind.length >= 4, 'RED (custom titles not read)', blind);
}

{
  // a name given in VibeSpace: Claude Code is started with it and writes it down as its own title. Taken away in VibeSpace, it is no title any more: the one that the program made is (row B-333c, src/server/called.js)
  const X = (rows, o = {}) => D.titlesFromText(D.titleLinesOf(rows.join('\n')).join('\n'), { first: FIRST, ...o }), got = [X([ai('One'), custom('My quay')]), X([ai('One')]), X([custom('My quay')]), X([ai('One'), custom('Session 3')])];
  ok(J(got) === J([{ title: 'My quay', own: 'One' }, { title: 'One', own: null }, { title: 'My quay', own: null }, { title: 'One', own: null }]), 'a transcript says both: the name that was given, and the title that the program made under it', got);
  const row = { name: FIRST, cliTitle: 'My quay', ownTitle: 'One' }, shows = [N.rowTitle(row, null), N.rowTitle(row, { namesGiven: ['My quay'] }), N.rowTitle({ ...row, ownTitle: undefined }, { namesGiven: ['My quay'] }), N.rowTitle(row, { namesGiven: ['Another'] }), N.rowTitle(row, { cliTitle: 'Two', namesGiven: ['My quay'] })];
  ok(J(shows) === J(['My quay', 'One', null, 'My quay', 'Two']), 'on the page: the person\'s own name is no title of its program\'s, whichever of the two says it', shows);
}

console.log('② THREE ROADS');
const day = path.join(HOME, '.codex/sessions/2027/01/02'), proj = path.join(HOME, '.claude/projects/-srv-harbour'), INDEX = path.join(HOME, '.codex', D.CODEX_INDEX); fs.mkdirSync(day, { recursive: true }); fs.mkdirSync(proj, { recursive: true });
const cwd = '/srv/harbour', first = (n) => `step ${n}: look at the parts`; for (const [i, id] of [A, B, C, S3].entries()) fs.writeFileSync(path.join(day, nameOf(id)), textOf(talk({ id, turns: 2, from: 3 * i + 1 })));
fs.writeFileSync(path.join(day, nameOf(H)), textOf(talk({ id: H, turns: 1, from: 40, meta: { source: { subagent: { thread_spawn: { parent_thread_id: A, depth: 1, agent_nickname: 'Plover', agent_role: null } } }, thread_source: 'subagent', parent_thread_id: A, agent_nickname: 'Plover' } })));
fs.writeFileSync(INDEX, [line(A, 'An old one'), line(B.toUpperCase(), 'The tide tables'), 'no json', line(A, 'Repair the lock'), line(C, first(7)), line(H, 'never for a helper'), line(S3, 'Session 12'), line(idOf(99), 'of none that is here')].join('\n') + '\n');
const CL = { a: '11111111-2222-4333-8444-0000000000a1', b: '11111111-2222-4333-8444-0000000000b2', c: '11111111-2222-4333-8444-0000000000c3' }, user = (text, sessionId) => J({ type: 'user', cwd, sessionId, message: { role: 'user', content: text } });
fs.writeFileSync(path.join(proj, `${CL.a}.jsonl`), [user(FIRST, CL.a), J({ type: 'assistant', pad: 'x'.repeat(400_000) }), ai('The sluice gate'), ai('The sluice gate in winter')].join('\n') + '\n');
fs.writeFileSync(path.join(proj, `${CL.b}.jsonl`), [user('and the other one', CL.b), custom('My gate'), ai('a'), ai('b'), ai('c'), ai('d')].join('\n') + '\n'); fs.writeFileSync(path.join(proj, `${CL.c}.jsonl`), [user('a third', CL.c), custom('a third')].join('\n') + '\n');
const WANT = { [A]: 'Repair the lock', [B]: 'The tide tables', [C]: null, [H]: null, [S3]: null, [CL.a]: 'The sluice gate in winter', [CL.b]: 'My gate', [CL.c]: null }, titled = (rows) => Object.fromEntries(Object.keys(WANT).map((id) => { const r = rows.find((x) => x.sessionId === id); return [id, r ? r.cliTitle || null : 'NO ROW']; })), FROM = { hostId: 'h1', hostName: 'Box', claimJsonls: () => new Map() };
const CS = require(at('src/codex-session-store.js')), SS = require(at('src/session-store.js')), subs = path.join(HOME, 'data/codex-subs');
const here = () => [...CS.assembleCodexThreads(CS.collectCodexThreadMetas({ titles: subs }), { activeSessions: new Map(), openThreadIds: new Set() }), ...Object.values(CL).map((id) => ({ sessionId: id, ...SS.extractSessionMeta(path.join(proj, `${id}.jsonl`)) }))], local = here();
ok(J(titled(local)) === J(WANT) && local.find((r) => r.sessionId === H).name === 'Plover' && local.find((r) => r.sessionId === A).name === first(1), 'on this computer', [titled(local), local.map((r) => r.name)]);
const snapOf = (entry) => JSON.parse(spawnSync(process.execPath, [entry, '--discovery-snapshot-child'], { env: { ...process.env, HOME }, encoding: 'utf8', timeout: 60000, maxBuffer: 64 * 1024 * 1024 }).stdout), snap = snapOf(at('src/agentd/agentd.js')), rowsBy = (s, X = D) => X.interpretDiscoveryLines(X.synthesizeDiscoveryLines(s), FROM), paired = rowsBy(snap);
ok(J(titled(paired)) === J(WANT) && paired.find((r) => r.sessionId === H).name === 'Plover' && Object.keys(snap.codexTitles).length === 5, 'by a paired machine\'s agent: the names of the listed ones, and of no other', [titled(paired), snap.codexTitles]);
const { codexTitles, ...older } = snap, old = rowsBy({ ...older, jsonls: older.jsonls.map((j) => ({ ...j, titleLines: [] })) }); ok(Object.values(titled(old)).every((v) => v === null) && old.find((r) => r.sessionId === A).name === first(1), 'an older agent says nothing of them: each row is there, called by its first words, never nameless', old.map((r) => [r.name, r.cliTitle]));
{
  const { HostManager } = require(at('src/hosts.js')), sh = async (H2, edit = (x) => x) => { const hm = new H2({ dataDir: scratchDir('program-names-hub') }); hm._state.hosts.push({ id: 'h1', name: 'Box', transport: 'ssh' }); hm._ssh = async (_h, script) => spawnSync('sh', ['-c', edit(script)], { env: { ...process.env, HOME }, encoding: 'utf8', timeout: 60000, maxBuffer: 64 * 1024 * 1024 }).stdout || ''; return hm.discoverSessions('h1', { ttlMs: 0 }); }, far = await sh(HostManager);
  ok(J(titled(far)) === J(WANT) && far.find((r) => r.sessionId === H).name === 'Plover', 'over ssh, by the text that is sent', titled(far));
  const without = await sh(HostManager, (s) => s.replace(/session_index\.jsonl/g, 'no_such_file.jsonl')); ok(without.filter((r) => r.backend === 'codex').length === 5 && without.every((r) => r.backend !== 'codex' || !r.cliTitle), 'a machine whose Codex keeps no such file: its rows as before', without.map((r) => r.cliTitle));
}
{
  const opens = [], open = fs.openSync; fs.openSync = (f, ...a) => { if (String(f).endsWith(D.CODEX_INDEX)) opens.push(f); return open(f, ...a); };
  try {
    here(); here(); const still = opens.length; fs.appendFileSync(INDEX, line(B, 'The tide tables of March') + '\n'); const then = titled(here())[B], once = opens.length;
    fs.mkdirSync(path.join(subs, 'cx-1'), { recursive: true }); fs.writeFileSync(path.join(subs, 'cx-1', D.CODEX_INDEX), [line(C, 'Named on another account', '2027-02-01T00:00:00Z'), line(A, 'Older there', '2026-01-01T00:00:00Z')].join('\n') + '\n'); const two = titled(here());
    ok(still === 0 && then === 'The tide tables of March' && once === 1 && two[C] === 'Named on another account' && two[A] === 'Repair the lock', 'a file that did not change is not read again; a new name is there with the next list; of two accounts\' files the newest naming holds', { still, then, once, two });
  } finally { fs.openSync = open; }
}

console.log('③ THE LADDER');
{
  const row = { sessionId: A, name: first(1), cliTitle: 'Repair the lock', cwd }, resumed = { ...row, nameExplicit: true, webuiName: first(1) }, numbered = { ...row, nameExplicit: true, webuiName: 'Session 4' }, given = { ...row, nameExplicit: true, webuiName: 'The lock' }, held = N.namedRow(row);
  const shows = [N.sessionDisplayName(row, ''), N.sessionDisplayName(row, 'Mine'), N.sessionDisplayName(resumed, ''), N.sessionDisplayName(numbered, ''), N.sessionDisplayName(given, ''), N.sessionDisplayName({ ...resumed, cliTitle: null }, ''), N.sessionDisplayName(N.namedRow(resumed), ''), N.nameOfConv(null, held)];
  ok(J(shows) === J(['Repair the lock', 'Mine', 'Repair the lock', 'Repair the lock', 'The lock', first(1), 'Repair the lock', 'Repair the lock']), 'the person\'s name, one given at a start, the program\'s, the first words; a name that a resume took along stands in nobody\'s way', shows);
  ok(held.name === 'Repair the lock' && held.firstWords === first(1) && N.namedRow({ name: 'x' }).name === 'x' && N.namedRow(null) === null, 'a row as the page holds it has that name, for whoever asks no ladder', held);
  const U = await import('../src/lib/utils.js'), finds = ['repair the', first(1).slice(0, 12).toLowerCase(), 'harbour', 'nothing of it'].map((f) => U.sessionMatchesFilter(held, f)); ok(J(finds) === J([true, true, true, false]), 'the list\'s filter finds it by that name and by the words it began with', finds);
  const g = [['Repair the lock', held, ''], [first(1), held, ''], ['Session 9', held, ''], ['Mine', held, 'Mine'], [first(1), held, first(1)], ['Another', held, ''], ['Another', null, ''], ['', held, '']].map((a) => N.wasGiven(...a)); ok(J(g) === J([false, false, false, true, true, true, true, false]), 'which of the names that go along with a start anybody gave', g);
  const wc = read('src/ws-create.js'), SAMPLES = [['typed in the form', { sessionName: 'The lock' }, {}, 'The lock'], ['a blank row, for which the form sends the folder\'s name', { sessionName: 'harbour', spawnOriginHint: { untouched: ['model', 'name'] } }, {}], ['the folder\'s name', { sessionName: 'harbour' }, {}], ['«Session 3», by any road', { sessionName: 'Session 3' }, {}], ['a resume, by the name of its row', { sessionName: first(1), nameGiven: false }, {}],
    ['a resume by the person\'s own name', { sessionName: 'Mine' }, {}, 'Mine'], ['a resume that names nothing, whose record held a made-up one', { sessionName: first(1) }, { kept: false }], ['…or a given one', { sessionName: 'The lock' }, { kept: true }, 'The lock'], ['another model, a restart of a run that nobody named', { sessionName: first(1) }, { carried: false }], ['…of one that somebody did', { sessionName: 'The lock' }, { carried: true }, 'The lock'], ['a fork of one that has a name', { sessionName: 'The lock (forked)' }, {}, 'The lock (forked)'], ['a fork of «Session 3»', { sessionName: 'Session 3 (forked 2)' }, {}], ['no name at all', {}, {}]];
  const on = [[{ given: true, asked: first(1) }, true], [{ given: true }, true], [{ given: false, asked: first(1) }, false], [{}, false]].map(([o, want]) => N.goesOnGiven('The lock', o) === want); on.push(!N.goesOnGiven(first(1), { given: true, asked: first(1) }), !N.goesOnGiven('Session 4', { given: true, asked: first(1) }), !N.goesOnGiven('harbour', { given: true, folder: cwd })); ok(on.every(Boolean), 'a restart that a hub asks by itself goes on under the name somebody gave its run, as a given one; not under one that an older release wrote down for it', on);
  const line2 = (A2, name) => { const c = new A2({ command: 'x', supportsName: true, env: {} }).buildSessionArgs({ cwd, mode: 'chat', sessionName: name, resumeId: null }); return J([c.args, (c.env || {}).CODEX_WEBUI_SESSION_NAME]); }, builds = [require(at('src/adapters/claude-code.js')).ClaudeCodeAdapter, require(at('src/adapters/codex.js')).CodexAdapter].map((A2) => SAMPLES.every(([, data, o, want]) => { const t = line2(A2, N.handedName({ cwd, ...data }, o)); return want ? t.includes(J(want).slice(1, -1)) : !(data.sessionName && t.includes(data.sessionName)) && !t.includes('--name'); }));
  const off = (X) => SAMPLES.filter(([, data, o, want]) => X.handedName({ cwd, ...data }, o) !== want).map(([what]) => what); ok(!off(N).length, `${SAMPLES.length} starts: a name that somebody gave is handed to the program, and no other`, off(N)); ok(builds.every(Boolean), 'and the lines that start Claude and Codex have that name, and never one of the made-up ones', builds);
  ok(/_nameExplicit: typeof data\.sessionName === 'string' && !!data\.sessionName\.trim\(\) && data\.nameGiven !== false,/.test(wc) && (wc.match(/handedName\(data, \{ kept: keptGiven, carried: carry \? carry\.nameExplicit : null \}\)/g) || []).length === 1 && /nameGiven: name && nameGiven === false \? false : undefined,/.test(read('src/lib/session-lifecycle.js')), 'each start of a window asks that, and a name that nobody gave is no given one', null);
}

console.log('④ EVERYWHERE ELSE');
{
  const given2 = () => ({ _cliTitle: 'Repair the lock', _nameExplicit: true });
  const told = [], metas = {}, brain = require(at('src/server/session-brain.js')).create({ engine: {}, activeSessions: new Map(), broadcastActiveSessions: () => told.push(1), getSessionMetaStore: () => ({ readSessionMeta: (k) => metas[k] || {}, writeSessionMeta: (k, m) => { metas[k] = m; } }) });
  const s = (name, explicit) => ({ name, _nameExplicit: explicit, sockName: name, backend: 'codex' }), a = s('Session 4', false), b = s(first(1), true), c = s('The lock', true), did = [a, b, c].map((x) => brain.noteTitle(x, 'Repair the lock', { first: first(1), tell: false })), again = [a, b, c].map((x) => brain.noteTitle(x, 'Repair the lock', { first: first(1) }));
  ok(J([a, b, c].map((x) => [x.name, x._nameExplicit, x._cliTitle])) === J([['Repair the lock', false, 'Repair the lock'], ['Repair the lock', false, 'Repair the lock'], ['The lock', true, 'Repair the lock']]) && did.every(Boolean) && !again.some(Boolean) && !told.length && metas['Session 4'].name === 'Repair the lock' && metas['The lock'].name === undefined, 'one that runs goes by its program\'s name in the whole hub, and is written down so; one whose name was given keeps it; nothing new, nothing told', { a, c, metas, told });
  const { newsOfName } = require(at('src/server/stdout/codex-events.js')), old2 = { name: 'Repair the lock', _cliTitle: 'Repair the lock', _nameExplicit: false }, fresh = { name: 'Session 5', _nameExplicit: false }, its = [newsOfName(old2, first(1)), newsOfName(old2, first(1)), newsOfName(old2, 'Renamed there'), newsOfName(old2, 'Renamed there'), newsOfName(fresh, 'A name'), newsOfName({ ...given2(), name: 'The lock' }, 'The lock')];
  ok(J(its) === J([false, false, true, false, true, false]), 'a wrapper that was started with a made-up name says it with each record, and takes no name back; another word than its last is a name of Codex\'s', its);
  const SW = require(at('src/sessions-sweep.js')), swept = await SW.sweepInThread({ order: ['codex'], others: { codex: [{ backend: 'codex', sessionId: A, backendSessionId: A, status: 'live', name: first(1), cliTitle: 'Repair the lock' }, { backend: 'codex', sessionId: B, backendSessionId: B, status: 'stopped', name: 'x', cliTitle: 'The tide tables' }] } }); ok(J(swept.titles) === J([['codex', A, 'Repair the lock', first(1), null]]), 'the sweep hands back those of the running ones alone', swept.titles);
  const src = read('src/lib/usage-window.js'), i = src.indexOf('export function calledAsListed('), calledAsListed = new Function('nameOfConv', `${src.slice(i, src.indexOf('\n}\n', i) + 2).replace('export ', '')}; return calledAsListed;`)(N.nameOfConv), groups = { session: [{ key: A, name: 'Session 4' }, { key: B }, { key: 'z', name: 'as it was' }, { team: {}, members: [{ key: C, name: null }] }] };
  calledAsListed({ sidebar: { _allSessions: [N.namedRow({ sessionId: A, name: first(1), cliTitle: 'Repair the lock' })], _wbRemoteHosts: new Map([['h1', { sessions: [N.namedRow({ sessionId: B, name: 'y', cliTitle: 'The tide tables' }), { sessionId: C, name: 'of its first words' }] }], ['h2', {}]]), getCustomName: () => '' } }, groups);
  ok(J(groups.session.map((r) => r.name || r.members[0].name)) === J(['Repair the lock', 'The tide tables', 'as it was', 'of its first words']), 'the usage window calls each conversation as the list does, one of another machine too; one that no list has keeps its name', groups.session);
}
report();
