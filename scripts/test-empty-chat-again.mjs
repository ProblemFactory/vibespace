#!/usr/bin/env node
// test-empty-chat-again — A CHAT IN WHICH NOTHING WAS SAID YET, ENDED AND BROUGHT BACK (row B-853f, 主开发 r19376 / r19410, lane bl-tests-chrome): src/spawn/line.js startsAnew behind src/server/conversation-ops.js unsaidIn, on every road of a start; src/harnesses/claude-transport.js claudeSameIdArgs.
// Claude Code has its id seconds after its start and writes its file with the first message, so a resume of an empty chat finds nothing and ends (measured on 2.1.358): it is started under the same id. The real doors of the page, the real end and the real create over
// scripts/restart-carry-world.mjs; the look on the machine is a stand-in here that answers as scripts/test-empty-chat-look.mjs hears it do. No agent program runs. In-process.
//   ① every door that ends a run and starts it again · ② what makes it a resume as ever: a word, a file, a look that did not say; and what refuses it: a first run that is still there
//   ③ a hub that was started again: what the record keeps · ④ a start under its id that ended at once · ⑤ the words of the start, and where the look is asked
// Run: node scripts/test-empty-chat-again.mjs
import './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { say, cry, REPO, J, quiet, until, read, CWD, creator, flag, wsDoor, page, install, CID, RUN, frameOf, DOORS, same } from './restart-carry-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), at = (f) => require(path.join(REPO, f)), { ok, report } = checker({ log: say, err: cry });
const OPS = at('src/server/conversation-ops.js'), CT = at('src/harnesses/claude-transport.js'), CLAUDE = at('src/harnesses/index.js').get('claude'), RC = at('src/resume-continuity.js'), BOOT = at('src/server/boot-restore.js'), UX = at('src/server/unexpected-exit.js');
const END = at('src/writer-sweep.js').SWEEP_END;

/** this machine as the look before a start asks it: `found` = whom it names, `file` = what it says of the file, where it is asked for one (null: it says nothing) */
const machine = (box = {}) => new Proxy({ connectedDevice: () => ({}), deviceBounded: async () => { if (box.away) throw new Error('the agent of this machine does not answer'); return { runCmd: async (_sh, args) => { const asks = args[1].includes('echo "FILE:'), file = 'file' in box ? box.file : 'none'; (box.log ||= []).push(asks ? 'asked for a file' : 'as ever'); return { stdout: `${box.found || ''}\n${asks && file ? `FILE:${file}\n` : ''}${END}\n` }; } }; } }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && k !== 'then' ? () => null : undefined) });
const how = (x) => (!x || !x.session ? `nothing: ${x ? x.errs.join(' | ') : 'no frame'}` : flag(x, '--session-id') && !flag(x, '--resume') ? `anew ${flag(x, '--session-id')}` : flag(x, '--resume') ? `resume ${flag(x, '--resume')}` : 'a new one');
/** A CHAT THAT BEGINS HERE, whose id the hub reads off its program's lock; `then` = what comes to pass in it; then a page's door */
const life = async ({ door = 'a restart in place', then = null, box = {}, first = {}, ended = null } = {}) => {
  const active = new Map(), H = creator(active, undefined, { hosts: machine(box), ...(box.shell ? { execFileAsync: async () => box.shell } : {}) }), D = wsDoor(active), cid = CID(), O = DOORS[door], L = { cid, active, H, box };
  L.run = await H.create(frameOf(cid, { resume: undefined, resumeId: undefined, ...(O.first || {}), ...first })); if (!L.run.session) return L;
  Object.assign(L.run.session, { claudeSessionId: cid, backendSessionId: cid }); if (then) await quiet(() => then(L));
  L.press = async (name = door) => { const was = L.run, P = page(install, D, [{ status: 'live', webuiId: was.id, sessionId: cid, backendSessionId: cid, backend: 'claude', cwd: CWD, name: was.session.name, webuiMode: 'chat' }]); await DOORS[name].press(P, was, cid, D); await until(() => P.creates.length > 0 && !active.has(was.id)); L.frame = P.creates[0] || null; if (ended) await quiet(() => ended(L)); L.run = L.frame ? await H.create(L.frame) : null; return how(L.run); };
  L.came = await L.press(); return L;
};
const asks = (L) => { L.run.session._normalizer.processLive({ type: 'user', uuid: 'u-1', message: { role: 'user', content: 'hello' } }); }, word = (L) => { asks(L); L.run.session._normalizer.processLive({ type: 'assistant', uuid: 'a-1', message: { id: 'm-1', role: 'assistant', content: [{ type: 'text', text: 'hi' }] } }); };
const without = async (fn) => { const was = CLAUDE.spawn.sameIdArgs; CLAUDE.spawn.sameIdArgs = undefined; try { return await fn(); } finally { CLAUDE.spawn.sameIdArgs = was; } };

say('① every door that ends a run and starts it again');
const NAMES = Object.keys(DOORS), LIVED = await Promise.all(NAMES.map((door) => life({ door }))), REDS = await without(() => Promise.all(NAMES.map((door) => life({ door }))));   // (side by side: each has a hub and a page of its own)
for (const [i, door] of NAMES.entries()) {
  const L = LIVED[i], s = L.run && L.run.session, red = REDS[i];
  ok(L.came === `anew ${L.cid}` && s.claudeSessionId === L.cid && s._begunId === L.cid && s._unsaid === true, `${door}: an empty chat is started under its own id`, { came: L.came, frame: L.frame && { resume: L.frame.resume, id: L.frame.resumeId } });
  ok(red.came === `resume ${red.cid}`, '…RED (its program has no such start): the resume that finds nothing', red.came);
}
{
  const L = await life(), first = L.run, two = await L.press(), W = await life({ then: word }), words = (x, cid) => x.sp.args.map((a) => String(a).split(cid).join('<id>').replace(/\b(cw|sess)-\d+-\d+/g, '$1-<run>').replace(/^--session-id$/, '--resume'));
  ok(two === `anew ${L.cid}` && L.run !== first, 'still empty, and restarted once more: the same again', two);
  const a = words(L.run, L.cid), b = words(W.run, W.cid); ok(same(a, b) && a.includes('--resume'), '…and nothing else about the start is another than the resume\'s', { anew: a.filter((x, i) => x !== b[i]), resume: b.filter((x, i) => x !== a[i]) });
}

say('② what makes it a resume as ever');
{
  const kept = [], keeps = (L) => { L.first = L.run.id; OPS.provide({ keepStart: (s, facts, id) => { kept.push([id, facts]); } }); }, said = await life({ then: (L) => { keeps(L); word(L); word(L); } }), mine = kept.slice(); await life({ then: keeps });
  ok(said.came === `resume ${said.cid}` && same(mine, [[said.first, { unsaid: null }]]) && kept.length === 1, 'it was answered: it has a file, and its record says so at the first answer, once', { came: said.came, kept });
  const [early, late] = await Promise.all([life({ then: asks }), life({ then: asks, box: { file: 'there' } })]);
  ok(early.came === `anew ${early.cid}` && late.came === `resume ${late.cid}` && early.run.session._unsaid === true, 'a message was sent and nothing came back yet: its program may not have written it down, so the file alone says which it is (the hub draws that card itself, as it goes out)', { early: early.came, late: late.came });
  const box = { file: 'there' }, there = await life({ box }), next = [there.run.session._unsaid]; box.log = []; next.push(await there.press(), box.log);
  ok(there.came === `resume ${there.cid}` && same(next, [false, `resume ${there.cid}`, ['as ever']]), 'there is a file of it: something was said that this hub did not hear, and no start asks again', { came: there.came, next });
  await Promise.all([['could not be read there', { file: 'unread' }], ['was not said', { file: null }], ['could not be asked, for that machine did not answer', { away: true }]].map(async ([what, over]) => { const b = { ...over }, L = await life({ box: b }), kept = L.run.session._unsaid; Object.assign(b, { away: false, file: 'none' }); const later = await L.press(); ok(L.came === `resume ${L.cid}` && kept === true && later === `anew ${L.cid}`, `whether it has a file ${what}: nobody says that there is none, so it is the resume as ever; and the start after that asks again`, { came: L.came, kept, later }); }));
  const byShell = await life({ box: { away: true, shell: `FILE:none\n${END}\n` } }); ok(byShell.came === `anew ${byShell.cid}`, 'this computer without its own agent: a plain shell looks, for what it answers decides what is started', byShell.came);
  const still = { found: 'SWEPT:77\nREFUSED:77:still-there' }, L = await life({ box: still }); ok(/^nothing: .*77/.test(L.came) && L.active.size === 0, 'its first run was asked to end and is still there: nothing is started beside it, and the refusal names it', L.came); delete still.found; const after = how(await L.H.create(L.frame)); ok(after === `anew ${L.cid}`, '…and pressed again once that one is gone, it is started', after);
  for (const d of ['objects', 'refs']) fs.mkdirSync(path.join(CWD, '.git', d), { recursive: true }); fs.writeFileSync(path.join(CWD, '.git', 'HEAD'), 'ref: refs/heads/x\n');   // (that flag is refused outside a repository)
  const [tree, typed] = await Promise.all([life({ first: { worktree: true } }), life({ first: { extraArgs: '--worktree mine' } })]); fs.rmSync(path.join(CWD, '.git'), { recursive: true, force: true }); ok([tree, typed].every((x) => x.came === `resume ${x.cid}` && same(x.box.log, ['as ever'])), 'one in a git worktree of its own: its resume does not say which, and a start under its id would go to the person\'s own checkout (ticked in the form, or typed)', [tree.came, typed.came]);
}

{
  // the same behind the look on another machine: one function, handed that machine's answer, on the very list that each road of a ladder reads
  const LINE = at('src/spawn/line.js'), cid = CID(), SP = CLAUDE.spawn, far = (r, o = {}) => { const line = ['--resume', cid, '--model', 'm'], session = { backend: 'claude', _unsaid: true, ...o }; return quiet(() => [LINE.startsAnew({ id: 'sess-1-1', data: { resumeId: cid }, SP, session }, line, r), line[0], session._unsaid]); };
  const got = [await far({ file: 'none' }), await far({ file: 'there' }), await far({ file: 'unread' }), await far({}), await far(undefined)]; ok(same(got, [[true, '--session-id', true], [false, '--resume', false], [false, '--resume', true], [false, '--resume', true], [false, '--resume', true]]), 'no file, a file, not read, not said, no answer', got);
  for (const [f, line] of [['src/spawn/ssh.js', 'c.rargs'], ['src/spawn/dial.js', 'c.rargs'], ['src/spawn/local.js', 'spawnArgs']]) { const s = read(f), i = s.indexOf(`if (!sweepRefused) startsAnew(c, ${line}, r);`), ask = s.split('\n').filter((l) => l.includes('await sweepWriters(')); ok(i > s.indexOf('await sweepWriters(') && i > s.lastIndexOf('sweepRefused =', i) && i < s.search(/pre-resume (cleanup failed|sweep skipped)/) && s.split('startsAnew(').length === 2 && ask.length === 1 && ask[0].includes('empty: c.empty'), `${f}: asked with the look before the start, and turned behind it, only where it was admitted`); }
}

say('③ a hub that was started again');
{
  const forget = (L) => { OPS.noteRun(L.active, 'sess-0-1', { backend: 'claude', claudeSessionId: 'another', backendSessionId: 'another' }); }, notes = [], kept = (meta) => { const was = BOOT.keptRecordOf; BOOT.keptRecordOf = async (key) => { notes.push(key); return meta && { meta }; }; return () => { BOOT.keptRecordOf = was; }; };
  const ask = async (meta) => { const back = kept(meta); try { return await OPS.unsaidIn(new Map(), 'claude', 'c-1'); } finally { back(); } };
  ok(same([await ask({ unsaid: true }), await ask({ unsaid: 'resume' }), await ask({}), await ask(null)], [true, 'resume', false, false]) && notes[0] === 'claude:c-1', 'its kept record says it; one that does not, or none, says nothing', notes);
  const s = { backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', _permissionMode: 'default', _unsaid: true, createdAt: 5 }, facts = RC.keptRunFacts(s), run = RC.keptRunValues({ ...facts, backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', webuiSessionId: 'sess-1-5', createdAt: 5 }, { id: 'sess-1-5' }).run;
  ok(facts.unsaid === true && run && run.unsaid === true && RC.keptRunFacts({ ...s, _unsaid: false }).unsaid === undefined && RC.keptRunFacts({ ...s, _unsaid: 'resume' }).unsaid === 'resume', 'a run that ends hands it on to that record, and the record to the next start', { facts, run }); void forget;
  const back = { backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', _valuesNotKnown: true, _unsaid: true, createdAt: 5 }, bf = RC.keptRunFacts(back), br = RC.keptRunValues({ ...bf, backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', webuiSessionId: 'sess-1-5', createdAt: 5 }, { id: 'sess-1-5' }).run;
  ok(RC.runValuesOf(back).unsaid === true && bf.unsaid === true && !!br && br.unsaid === true && br.accountOnly === true && br.accountId === null, 'so does a window that went back into a program that ran already, of which nobody knows what it runs with', { bf, br });
  ok(OPS.runOf(new Map([['x', { ...s, _normalizer: { messages: [{ role: 'assistant', content: [] }] } }]]), 'x').unsaid === undefined && OPS.runOf(new Map([['x', { ...s, _normalizer: { messages: [{ role: 'system', content: [] }, { role: 'user', content: [] }] } }]]), 'x').unsaid === true, 'a list that holds an answer says more than the mark: a hub may have ended between the two');
}

say('④ a start under its id that ended at once');
{
  const now = 1e12, s = (more = {}) => ({ _unsaid: true, _resumeSpawn: true, _bornHere: true, createdAt: now - 3000, claudeSessionId: 'c-1', backend: 'claude', mode: 'chat', cwd: '/w', clients: new Map(), ...more }), of = (more, facts) => { const x = s(more); return [OPS.refusedAnew(x, { code: 1, signal: null, askedBy: null, ...facts }, now), x._unsaid]; };
  const no = [of({ _bornHere: false }), of({ _resumeSpawn: false }), of({ createdAt: now - 600000 }), of({ _normalizer: { messages: [{ role: 'assistant', content: [] }] } }), of({}, { code: 0 }), of({}, { code: null, signal: 'SIGTERM' }), of({}, { code: 143 }), of({}, { askedBy: 'a person' })];
  ok(same(of(), [true, 'resume']) && no.every((x) => same(x, [false, true])), 'by itself, with a failure, within moments: its program knows more of it than the look; not a resume, not a first start, not one that ran a while, was answered, ended well, or was ended', { yes: of(), no });
  const run = async (L, facts) => { const x = L.run, sess = x.session; facts.refusedAnew = OPS.refusedAnew(sess, facts); OPS.noteRun(L.active, x.id, sess); L.active.delete(x.id); return facts.refusedAnew; }, FAILED = { code: 1, signal: null, askedBy: null };
  const L = await life(), was = L.came, ref = await run(L, { ...FAILED }), second = how(L.run = await L.H.create(L.frame)), ref2 = await run(L, { ...FAILED }), third = how(L.run = await L.H.create(L.frame));
  ok(was === `anew ${L.cid}` && ref === true && second === `resume ${L.cid}` && ref2 === false && third === `anew ${L.cid}`, 'what comes next is the resume, once; where that ends too, the next one asks its machine again', { was, second, third });
  const got = [], page1 = { readyState: 1, send: (t) => got.push(JSON.parse(t)) }, items = []; UX.install({ userTodos: { add: (k, i) => { items.push(i); } }, activeSessions: new Map(), clients: () => [page1], log: { log() { } } });
  const one = UX.onExit(s(), 'sess-9', { code: 1, refusedAnew: true }, { midTurn: true }); UX.install({ activeSessions: new Map(), clients: () => [] }); const nobody = UX.resumeNow(s(), 'sess-9');
  ok(one.why === 'refused-anew' && got.length === 1 && got[0].type === 'unexpected-exit-respawn' && got[0].session.backendSessionId === 'c-1' && got[0].session.serverId === 'sess-9' && items.length === 0 && nobody === false, 'one page is asked to resume it, nobody presses, and For you has nothing to say', got);
  const SS = read('src/server/session-stdout.js'), i = SS.indexOf("facts.refusedAnew = require('./conversation-ops.js').refusedAnew(session, facts);"); ok(i > 0 && i < SS.indexOf('    noteRun(activeSessions, id, session);   // 主开发 r15027: what this run had, for the respawn') && SS.includes('!typedRun.is(session) && !session._unsaid) {'), 'the end asks it before the run is noted; and a resume of such a chat that found nothing shuts no door for ten minutes');
}

say('⑤ the words of the start');
{
  const id = 'ab5eed00-0000-4000-8000-000000000001', f = CT.claudeSameIdArgs, line = ['/w/chat-wrapper.js', 'b', 'm', '/opt/claude', '--resume', id, '--name', '--resume'];
  ok(same(f(line, id), [...line.slice(0, 4), '--session-id', ...line.slice(5)]) && line[4] === '--resume', 'the one pair alone is turned, in a list of its own', f(line, id));
  ok([f(line, 'ab5eed00-0000-4000-8000-000000000002'), f(line, 'x'), f([...line, '--fork-session'], id), f([...line, '--session-id=q'], id), f(null, id), f(['--name', 'x'], id)].every((x) => x === null), 'another id, one that is none, a fork, a start that names an id itself, no resume: left as it is');
  const BR = read('src/server/boot-restore.js'), WC = read('src/ws-create.js'), hears = (t) => t.split('.heard(id, session, op)').length - 1; ok(hears(BR) === 2 && hears(WC) === 1 && BR.split("{ type: 'msg', sessionId: id, ...op }").length - 1 === 2, 'every chat that this hub draws hears its first answer: one started here, and both that come back after a restart of the hub', [hears(BR), hears(WC)]);
}
void J;
report('test-empty-chat-again');
