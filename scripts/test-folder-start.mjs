#!/usr/bin/env node
// test-folder-start — EVERY ROAD TO A CHAT MEETS THE DOOR OF ITS FOLDER (rows B-f1e6 / B-d4c0, 主开发 r18944, lane bl-tests-chrome): the REAL create (src/ws-create.js over scripts/live-run-world.mjs, nothing is spawned) with a stand-in for
// src/server/folder-door.js that writes down what it is asked and answers what a scene says. What the door decides is test-folder-opens'.
//   ① what each road says of itself: who pressed, whose answer counts, whose leave there is, what goes on, what the conversation's own word was
//   ② what becomes of the door's answer: a question and a refusal start nothing, «without» goes into the start and into its record
//   ③ the leave of a key and of a team, from the call to the door: at an opening, and at a resume by the line
import { anchored, scratchHome } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO } from './layout-dup-world.mjs';
import { runWorld, quiet } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), say = console.log.bind(console), cry = console.error.bind(console);
process.env.HOME = scratchHome('fstart-home'); delete process.env.CLAUDE_CONFIG_DIR; delete process.env.CODEX_HOME;   // the person's own folders are never read
const { ok, report } = checker({ log: say, err: cry }), M = mutantCopies('folder-start', REPO), W = runWorld('fstart'), { CWD } = W, load = (f) => require(path.join(REPO, f)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const DOOR = load('src/server/folder-door.js'), OPS = load('src/server/conversation-ops.js'), LINE = load('src/server/resume-line.js'), IR = load('src/server/inbox-reopen.js'), WC = 'src/ws-create.js', SRC = fs.readFileSync(path.join(REPO, WC), 'utf8');

const PLAIN = { how: null, word: null, deny: [], ask: [], permissions: {}, trust: null, dir: CWD, lines: [] }, OUT = { ...PLAIN, how: 'without', word: 'without', deny: ['Bash(rm:*)'], noDoc: null };
let heard = [], stood = [], verdict = PLAIN;
DOOR.install({ judge: async (s) => { heard.push(s); return verdict; }, refusal: (_asked, reqId) => ({ type: 'error', code: 'folder-asks', reqId }), stands: (id, _s, v) => stood.push([id, v.how]), saidOf: () => null });
let nth = 0; const CID = () => `f01de000-0000-4000-8000-${String(++nth).padStart(12, '0')}`;
/** one start: `ws` = what the hub's own side of the socket says of whoever asks */
async function start(frame, ws = {}, { active = new Map(), as = PLAIN, create } = {}) {
  heard = []; stood = []; verdict = as; const sent = [], H = W.creator(active, create);
  const sp = await quiet(() => H.handle({ readyState: 1, ...ws, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', reqId: 'r1', backend: 'claude', mode: 'chat', cwd: CWD, ...frame }));
  return { sp, active, s: heard[0] || null, asked: heard.length, stood, no: sent.find((m) => m.type === 'error') || null, made: sent.find((m) => m.type === 'created') || null };
}
const PAGE = { _personPage: true }, KEY = { _headless: true, _byKey: true }, back = (more = {}) => ({ resume: true, resumeId: CID(), ...more });
const FACTS = ['person', 'answer', 'may', 'byKey', 'ofTeam', 'again', 'goesOn', 'ran', 'tree', 'kept', 'chat'], NONE = { person: false, answer: null, may: false, byKey: false, ofTeam: false, again: false, goesOn: false, ran: false, tree: false, kept: null, chat: true };
const facts = (r) => (r.s ? Object.fromEntries(FACTS.map((k) => [k, r.s[k]])) : null), is = (r, more) => same(facts(r), { ...NONE, ...more });

say('① what each road says of itself');
{
  const all = async (create) => {
    const go = (frame, ws, more) => start(frame, ws, { create, ...more });
    return {
      'a page opens a chat': [await go({}, PAGE), { person: true }],
      '…and sends it again with the answer': [await go({ folderAnswer: 'without' }, PAGE), { person: true, answer: 'without' }],
      'an answer from a socket that no person\'s page holds is none': [await go({ folderAnswer: 'with' }), { person: true }],
      'nor is a word that is no answer': [await go({ folderAnswer: 'yes' }, PAGE), { person: true }],
      'a page resumes': [await go(back(), PAGE), { person: true, again: true }],
      'a page brings one back by itself behind an unexpected end': [await go(back({ byItself: true, folderAnswer: 'with' }), PAGE), { again: true, goesOn: true }],
      'a key opens one': [await go({}, KEY), { byKey: true }],
      'a key with leave, and an answer in its frame': [await go({ folderAnswer: 'with' }, { ...KEY, _mayFolder: true }), { byKey: true, may: true }],
      'a key resumes': [await go(back(), KEY), { byKey: true, again: true }],
      'a team opens one': [await go({}, { ...KEY, _ofTeam: true }), { byKey: true, ofTeam: true }],
      'a message opens one again': [await go(back(), { _headless: true }), { again: true, goesOn: true }],
      'a terminal': [await go({ mode: 'terminal' }, PAGE), { person: true, chat: false }],
    };
  };
  const wrong = (got) => Object.entries(got).filter(([, [r, want]]) => !is(r, want)).map(([n, [r, want]]) => [n, facts(r), want]), got = await all();
  ok(wrong(got).length === 0 && Object.values(got).every(([r]) => r.asked === 1), `${Object.keys(got).length} roads, each asked about once and by what it is: who pressed, whose answer counts, whose leave there is`, wrong(got));
  const red = async (from, to, tag) => wrong(await all(M.load(WC, anchored(SRC, from, to, tag), tag))).map(([n]) => n);
  const r1 = await red("answer: ws && ws._personPage === true && !unpressed && ['with'", "answer: ['with'", 'any-answer'), r2 = await red('person: !unpressed, answer', 'person: true, answer', 'all-pressed'), r3 = await red('goesOn: !!data.restartOf || (unpressed && again && !(ws && ws._byKey)),', 'goesOn: false,', 'nothing-goes-on');
  ok(r1.length === 3 && r2.length === 6 && r3.length === 2, 'RED: anybody\'s answer counts; everybody has pressed; a run that goes on is a new start', { r1, r2, r3 });
  // the conversation's own word: a restart of ours has it by the run it names; a fork of one that lives is asked by itself
  const id = CID(), one = await start({ resume: true, resumeId: id }, PAGE, { as: OUT }), [run, session] = [...one.active.entries()][0] || []; if (session) { session.claudeSessionId = session.claudeSessionId || id; }
  const forked = await start({ resume: true, resumeId: id, fork: true }, PAGE, { active: new Map(one.active) }); OPS.noteRun(one.active, run, session); one.active.delete(run);
  const again = await start({ resume: true, resumeId: id, restartOf: { run, states: [] } }, PAGE, { active: one.active });
  ok(!!session && session._openedMode.folder === 'without' && session._openedMode.apart === '' && is(again, { person: true, again: true, goesOn: true, kept: 'without' }), 'a chat that was opened without them says so to its own restart', { opened: session && session._openedMode, again: facts(again) });
  const id2 = CID(), with1 = await start({ resume: true, resumeId: id2 }, PAGE), [run2, s2] = [...with1.active.entries()][0] || []; OPS.noteRun(with1.active, run2, s2); with1.active.delete(run2); const again2 = await start({ resume: true, resumeId: id2, restartOf: { run: run2, states: [] } }, PAGE, { active: with1.active });
  ok(is(again2, { person: true, again: true, goesOn: true, ran: true }), '…and one that ran with them says that: whatever is answered since is not about it', facts(again2));
  ok(!!forked.s && forked.s.kept === null && forked.s.again === false, 'a fork of it is asked about by itself', facts(forked));
  const tree = await start({ worktree: true }, PAGE); ok(!!tree.s && tree.s.tree === true, 'one in a git worktree of its own says so', facts(tree));
  ok(/if \(door && !data\.heldSid && !data\.keeperSid\) \{/.test(SRC), 'the way back into a program that runs asks nobody: nothing starts there');
}

say('② what becomes of the door\'s answer');
{
  const q = await start({}, PAGE, { as: { asked: { folder: CWD } } }), n = await start({}, KEY, { as: { no: { code: 'folder-unread', message: 'x' } } });
  ok(q.no && q.no.code === 'folder-asks' && q.no.reqId === 'r1' && n.no && n.no.code === 'folder-unread' && [q, n].every((r) => !r.sp && !r.made && !r.active.size && !r.stood.length), 'a question, and a refusal, start nothing and leave nothing behind', [q.no, n.no]);
  const w = await start({}, PAGE, { as: { ...OUT, noDoc: 'CLAUDE.md' } }), p = await start({}, PAGE), args = (r) => (r.sp ? r.sp.args : []), rules = JSON.parse(args(w)[args(w).indexOf('--settings') + 1] || '{}').permissions || {}, at = [...w.active.values()][0];
  ok(args(w).includes('--setting-sources') && (rules.deny || []).includes('Bash(rm:*)') && w.made.folderWithout === true && at._openedMode.apart === 'CLAUDE.md' && same(w.stood.map((x) => x[1]), ['without']), '«without» goes into the start with the folder\'s rules, into its record, and to the page', { args: args(w), made: w.made });
  // THE PAGE THAT OPENS IT LATER hears it from the conversation's own record: the door's note of it is gone behind a restart of the hub (the stand-in has none)
  const said = (r) => DOOR.toPage([...r.active.keys()][0], [...r.active.values()][0]._openedMode), ONE = DOOR.installed(), later = [said(w), said(p)]; DOOR.install({ ...ONE, saidOf: () => ({ how: 'without', lines: [], folder: CWD }) }); later.push(said(w)); DOOR.install({ ...ONE, saidOf: () => ({ how: 'with', lines: [] }) }); later.push(said(p)); DOOR.install(ONE);
  ok(same(later, [{ folderWithout: true, folderBrings: { noDoc: 'CLAUDE.md' } }, {}, { folderWithout: true, folderBrings: { how: 'without', lines: [], folder: CWD } }, {}]) && /\.\.\.require\('\.\/server\/folder-door\.js'\)\.toPage\(data\.sessionId, session\._openedMode\),/.test(fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8')), 'a page that attaches is told that the chat runs without them, and which instructions are not read', later);
  // beside the person's own settings file, whose mode goes before the folder's
  const file = (name, body) => { const f = path.join(CWD, name); fs.writeFileSync(f, JSON.stringify(body)); return f; }, beside = async (f) => { const r = await start({ extraArgs: `--settings ${f}` }, PAGE, { as: { ...OUT, deny: [], permissions: { defaultMode: 'default' } } }), a = args(r); return [a[a.indexOf('--settings') + 1] === f, a.includes('--permission-mode') ? a[a.indexOf('--permission-mode') + 1] : '']; };
  const own = [await beside(file('plans.json', { permissions: { defaultMode: 'plan' } })), await beside(file('bare.json', { env: {} }))]; ok(same(own, [[true, ''], [true, 'default']]), 'the person\'s settings file stays, and the mode it picks; where it picks none, the folder\'s goes along', own);
  const idle = await start({}, PAGE, { as: { ...PLAIN, idle: true } }), io = [...idle.active.values()][0]; ok(idle.made.folderWithout === true && io._openedMode.apart === '' && !io._openedMode.folder && !args(idle).includes('--setting-sources') && DOOR.toPage([...idle.active.keys()][0], io._openedMode).folderWithout === true, 'a folder that the program\'s own list leaves out: started as ever, and the page and the record know that it runs without', { made: idle.made, opened: io._openedMode });
  ok(!args(p).includes('--setting-sources') && !p.made.folderWithout && same(p.stood.map((x) => x[1]), [null]), 'and every other start is as it was', p.made);
}

say('③ the leave of a key and of a team');
{
  const TABLES = { backends: ['claude'], chatBackends: ['claude'], byBackend: { claude: { models: [], modelFree: true, efforts: [], effortFree: true, permissionModes: ['plan'], permissionBuiltIn: 'default' } } }, AUTO = { kind: 'automation', key: 'ak1', keyName: 'k', subject: 'session:c0ffee', cid: 'c0ffee', sessionKey: 'claude:c0ffee' };
  const guard = { authorize: () => ({ ok: true, hold: 'h1' }), note() { }, release() { } };
  const opens = async (mayFolder) => { heard = []; verdict = PLAIN; const active = new Map(), H = W.creator(active), ops = OPS.forDeps({ handleCreate: (ws, d, att) => H.handle(ws, d, att), spendGuard: guard, activeSessions: active, getSessionKey: () => '', specTables: () => TABLES, WS_OPEN: 1 });
    await quiet(() => ops.openConversation({ cwd: CWD, backend: 'claude', mode: 'chat' }, AUTO, { mayFolder })); return heard.map((s) => [s.byKey, s.may]); };
  ok(same([await opens(true), await opens(false)], [[[true, true]], [[true, false]]]), 'an opening by a key: its leave is there where the key has it, and else not');
  const resumes = async (mayFolder) => { heard = []; verdict = PLAIN; const active = new Map(), H = W.creator(active), id = CID();
    const road = IR.create({ activeSessions: active, discover: async () => ({ cwd: CWD, name: 'Its work' }), keptOf: async () => null, log() { }, getOpenConversation: () => async (spec, _by, o) => H.handle(o.ws, spec, o.attachedSessions) });
    await quiet(() => LINE.startThrough(road)({ target: `claude:${id}`, payload: { cwd: CWD, actBy: 'automation:ak1', judged: { permission: 'default' }, byKey: true, mayFolder } })); return heard.map((s) => [s.byKey, s.may, s.again]); };
  ok(same([await resumes(true), await resumes(false)], [[[true, true, true]], [[true, false, true]]]), '…and at a resume, by the line and the hub\'s own reopening: without it, the chats of a key that has the leave would come back without their folder\'s settings');
}
report();
