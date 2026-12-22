#!/usr/bin/env node
// test-claude-rewind-standin — row B-437e unit 2 (主开发 r15039 (2), lane card-door-in-chat): THE REWIND LEGS PROVEN APART FROM THE FENCED RUN.
// scripts/test-claude-rewind-cli.mjs runs the real Claude program, by the coordinator's word; its legs must be able to say yes and no
// before that. Here the same legs (scripts/lib/claude-rewind-legs.mjs) run over a stand-in (scripts/fixtures/claude-rewind-cli.cjs) behind the
// REAL data/bin/chat-wrapper.js, with the REAL adapter's requests, the REAL plan and the REAL normalizer:
//   §1 every leg is green over the stand-in, and as many legs ran as the fenced suite says it skips (LEG_COUNT)
//   §2 each fault planted in the stand-in ($STAND_IN_BREAK) is told by the judge of its own leg, in that leg's words; the fence's leg by a
//      program that never reached the mock, an ask that was not refused, a program that outlives its scene; no press over a page that
//      lacks the newest message; what refuses the run before it starts
//   §3 the recording: no id, path or time of the machine is left in it; THE STAND-IN BESIDE THE REAL PROGRAM — its own recording against the
//      newest kept one of a green real run, difference by difference (each kind of difference planted once, told by its place); a stub's
//      answer judged by the same recording (a field renamed, left out or added is red)
//   §4 the fenced suite: with the lanes' switch it runs nothing, and says how many checks it did not run
// The one fact about the vendor's program here is that kept recording. Run: node scripts/test-claude-rewind-standin.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import * as L from './lib/claude-rewind-legs.mjs';
import { knownRun, judgeStandIn, rewoundAnswer, differences, kindsIn, NOT_WRITTEN } from './lib/claude-rewind-answer.mjs';
const { ok, report, counts } = checker();
const S = JSON.stringify;

const dir = scratchDir('crw-program'), program = L.standInProgram(dir);
process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } });

console.log('§1 every leg over the stand-in');
const facts = await L.runLegs({ ok, program });
const six = [facts.R, facts.N, facts.T, facts.F, facts.O];
const ran = counts.pass + counts.fail;
ok(ran === L.LEG_COUNT, `the legs ran ${ran} checks, the number the fenced suite says it skips (${L.LEG_COUNT})`);
ok(facts.failed.length === 0 && L.judgeFence(six, { quiet: true }) === null, 'the stand-in asked for nothing off the loopback in any of the five scenes');

console.log('§2 each fault, told by its own leg');
{
  const broken = (fault) => ({ env: { STAND_IN_BREAK: fault } });
  /** [the fault, its scene, that leg's judge, what its words must say, the judges of the same scene that must stay green] */
  const FAULTS = [
    ['keeps-turns', L.rewindScene, L.judgeNext, /holds the asks \["T1","T2","T3","T4"\]/, [(f) => L.judgeAnswer(f.press)]],
    ['prefill-renamed', L.rewindScene, (f) => L.judgeAnswer(f.press), /the answer has no prefillText/, [L.judgeNext, L.judgeRow]],
    ['no-row', L.rewindScene, L.judgeRow, /gained no last-prompt row/, [L.judgeNext, (f) => L.judgeAnswer(f.press)]],
    ['no-row', L.rewindScene, L.judgePage, /the page draws /, []],
    ['cuts-a-running-turn', L.runningScene, L.judgeRunning, /the press during the turn was done/, []],
    ['stays-busy', L.runningScene, L.judgeAfterTurn, /the same press after the turn was not done, 5 time\(s\)/, [L.judgeRunning]],
    ['dry-run-writes', L.filesScene, L.judgeDryRun, /the dry run changed the file/, []],
    ['press-writes-nothing', L.filesScene, L.judgePress, /after the press the file holds "AFTER/, [L.judgeDryRun]],
    ['files-always-on', (p, o) => L.filesScene(p, { switched: false, ...o }), L.judgeSwitchOff, /without the switch the dry run answered/, []],
  ];
  const seen = new Map();   // one scene a fault
  for (const [fault, scene, judge, words, green] of FAULTS) {
    if (!seen.has(fault)) seen.set(fault, await scene(program, broken(fault)));
    const f = seen.get(fault), said = judge(f), also = green.map((g) => g(f)).filter((x) => x !== null);
    ok(!f.formed && typeof said === 'string' && words.test(said) && also.length === 0, `RED «${fault}»: its leg says it, the legs beside it stay green`, { said, also, formed: f.formed, log: f.log });
  }
  const out = await L.rewindScene(program, broken('asks-outside'));
  ok(L.judgeFence([out]) === null && /asked for .*vs-stand-in-outside\.invalid/.test(String(L.judgeFence([out], { quiet: true }))), 'RED «asks-outside»: a request off the loopback is refused at the proxy and kept by its name', out.fence);
  const deaf = await L.outsideScene(program, { env: L.NO_PROXY_NAMES });
  ok(/was never asked for the planted outside name/.test(String(L.judgeOutside(deaf))), 'RED: a program that does not go through the proxy — the planted outside call is not caught, and the leg says that the fence proves nothing', deaf.fence);
  const f = facts.R.fence, but = (x) => String(L.judgeFence([{ ...facts.R, fence: { ...f, ...x } }]));
  ok(/^the program never reached the mock: rewind/.test(but({ main: 0 })) && /^1 request\(s\) came to the proxy, 0 refused/.test(but({ asked: ['CONNECT x'], refused: 0 })) && /^which process the program was is not known/.test(but({ stands: null })) && /^no fence facts/.test(String(L.judgeFence([{ label: 'x', fence: null }]))) && L.judgeFence([]) !== null,
    'RED: a scene whose program never reached the mock, an ask the proxy did not refuse, a program that was never known, a scene with no facts, no scene at all — each told by the fence\'s leg');
  const kept = await L.rewindScene(program, { ...broken('outlives'), press: false }), left = await L.rewindScene(program, { ...broken('outlives'), press: false, wrapperFirst: true });
  ok(!kept.formed && kept.fence.stands === false && !left.formed && /^the program still stood after its scene's end/.test(String(L.judgeFence([left]))), 'a program that ends neither with its input nor at a SIGTERM is gone at the scene\'s end (RED: its wrapper ended first, it still stands and the fence\'s leg says so; ended here by its number and its start)', { kept: kept.fence, left: left.fence });
  const ids = facts.R.stamps, upTo = facts.R.rows.slice(0, facts.R.rows.findIndex((r) => r.uuid === ids.T3)), whole = facts.N.rows, all = facts.N.stamps;
  ok(ids.T3 !== undefined && upTo.length > 0 && /does not hold the newest message yet/.test(String(L.planOver(L.pageOf(upTo), ids.T2, ids.T3).why)) && /does not hold the message to go back to/.test(String(L.planOver([], ids.T2, ids.T3).why)),
    'no press is made over a page the newest message has not reached (its transcript is written a little later), nor over one without the message to go back to');
  const four = whole.filter((r) => r.type === 'user' && !(r.uuid === all.T2 || r.uuid === all.T3)).pop(), over = L.planOver(L.pageOf(whole), all.T2, four && four.uuid);
  ok(!!over.plan && over.plan.lastSeenUuid === four.uuid && over.plan.targetId === all.T2, 'over a page that holds it, the plan names it as the last seen', over);
  ok(L.startRefusals({ exists: (p) => p === '/proc/self/stat' }).length === 0 && L.startRefusals({ exists: () => true }).some((w) => w.startsWith('/etc/claude-code is on this machine')) && L.startRefusals({ exists: () => false }).some((w) => w.includes('no /proc')),
    'nothing is started where a machine-wide place the program reads is there, or where a process could not be told from another (a clean machine: no refusal)', L.startRefusals({ exists: () => true }));
  const unknown = spawnSync(program, [], { env: { PATH: process.env.PATH, HOME: dir, STAND_IN_BREAK: 'nosuch' }, encoding: 'utf8', timeout: 30000, input: '' });
  ok(unknown.status === 64 && /no such fault «nosuch»/.test(unknown.stderr), 'a fault the stand-in does not know ends it at its start, by name (a red leg is never green by a misspelt fault)', { status: unknown.status, err: unknown.stderr });
}

console.log('§3 the recording, and a stand-in judged against it');
{
  const rec = L.recordingOf(facts, { programSha256: 'x' }), text = S(rec);
  const reply = rec.rewind.reply || {}, dry = rec.files.dryRun || {}, bare = rec.filesWithoutTheSwitch.dryRun || {};
  ok(!!facts.R.version && rec.cli === facts.R.version && reply.targetMessageUuid === '<message 2>' && reply.precedingAssistantUuid === '<the reply before message 2>' && !!rec.rewind.row && rec.rewind.row.type === 'last-prompt' && S(dry.filesChanged) === '["<the edited file>"]'
    && bare.error === 'File rewinding is not enabled.' && rec.outsideCaught === true && rec.failed.length === 0 && rec.scenes.length === 6 && rec.scenes.slice(0, 5).every((x) => x.transcript.includes('user') && x.turns.length > 0) && rec.cameToTheProxy.some((x) => x.includes(L.OUTSIDE_HOST)), 'the recording keeps the answers, the row and the words, under names', rec);
  const left = (t) => [/[0-9a-f]{8}-[0-9a-f]{4}-/, /\/tmp\//, /\d{4}-\d\d-\d\dT\d\d:/, /127\.0\.0\.1/].filter((re) => re.test(t)).map(String);
  ok(left(text).length === 0 && left(S({ a: facts.R.press, b: facts.F.file })).length >= 2, 'no id, scratch path, time or address of the machine is left in it (RED: the facts it was made of hold them)', { left: left(text) });
  const kept = path.join(dir, 'recordings'); fs.mkdirSync(kept);
  const today = knownRun(), beside = differences(rec, today);
  ok(beside.length === 0, `the stand-in does as the real program did in ${today.from}: the answer, its row, the requests after it, the refusal, the files, the turns, the stream and the transcript of five scenes`, beside);
  const kindsOfReal = (today.run ? today.run.scenes : []).flatMap((x) => kindsIn(x.transcript)), kindsOfMine = rec.scenes.flatMap((x) => kindsIn(x.transcript));
  ok(NOT_WRITTEN.every((k) => kindsOfReal.includes(k) && !kindsOfMine.includes(k)), 'the transcript kinds the stand-in does not write are named, each of them one the real program wrote', NOT_WRITTEN.filter((k) => !kindsOfReal.includes(k) || kindsOfMine.includes(k)));
  /** [what is bent in the stand-in's recording, the one line that must tell it] */
  const files = (r) => r.scenes.find((x) => x.scene === 'files'), rewind = (r) => r.scenes.find((x) => x.scene === 'rewind'), BENT = [
    [(r) => { delete r.rewind.reply.lastKeptUuids; }, /^the answer: /], [(r) => { r.rewind.row.lastPrompt = 'MARK-T2 the second ask'; }, /^its row: /], [(r) => { r.rewind.nextRequest.marks = ['T1', 'T2', 'T4']; }, /^the next request: /],
    [(r) => { r.withoutAPress.nextRequest.replies.pop(); }, /^the request without a press: /], [(r) => { r.whileRunning.reason = 'expired'; }, /^while a turn runs: /], [(r) => { r.afterTheTurn.reply.firstRemovedUuids.pop(); }, /^after the turn: /],
    [(r) => { r.files.dryRun.insertions = 2; }, /^the files: /], [(r) => { r.filesWithoutTheSwitch.dryRun = { error: 'File rewinding is not enabled.' }; }, /^the files without the switch: /], [(r) => { r.cameToTheProxy.push('CONNECT x:443'); }, /^asked of the proxy: /],
    [(r) => { files(r).turns[0].words = 'done'; }, /^files, its turns: /], [(r) => { files(r).stream = files(r).stream.replace('system/session_state_changed · control_request', 'control_request'); }, /^files, its stream: /],
    [(r) => { files(r).transcript = files(r).transcript.replace(' · last-prompt', ''); }, /^files, its transcript: /], [(r) => { rewind(r).transcript = rewind(r).transcript.replace(/ · last-prompt$/, ''); }, /^rewind, its transcript: /], [(r) => { rewind(r).transcript += ' · last-prompt · assistant'; }, /^rewind, its transcript: /],
  ];
  const told = BENT.map(([bend, line]) => { const r = structuredClone(rec); bend(r); const d = differences(r, today); return d.length === 1 && line.test(d[0]) ? null : `${line}: ${S(d).slice(0, 300)}`; }).filter(Boolean);
  ok(told.length === 0, `RED: each of ${BENT.length} differences planted in the stand-in's recording is told once, by its place (a transcript that stops one row short, or goes on, among them)`, told);
  ok(S(differences(rec, { from: 'no recorded run', run: null })) === '["no recorded run: nothing to hold it against"]', 'with no recording kept, the comparison says so and is not green');
  for (const [v, r, failed] of [['2.1.9', { old: 1 }, []], ['2.1.322', { ...rec.rewind.reply, resolution: 'x' }, []], ['2.1.400', { red: 1 }, ['a red leg']], ['2.1.401', { unsaid: 1 }]]) fs.writeFileSync(path.join(kept, `${v}-rewind-run.json`), S({ failed, rewind: { reply: r } }));
  const known = knownRun(kept), good = rewoundAnswer('u', 'w'), { prefillText, ...without } = good, none = path.join(dir, 'none'); fs.mkdirSync(none);
  ok(known.from === '2.1.322-rewind-run.json' && judgeStandIn(good, known) === null && judgeStandIn(good, today) === null && today.fields.length >= 4, 'the stub of test-rewind-dark-chrome answers the recorded fields, by the newest recording with no red leg (2.1.322 after 2.1.9; 2.1.400 names one, 2.1.401 says nothing of its legs) and by the one kept today', { known: known.from, today: today.fields });
  const said = rewoundAnswer('b', 'w', [{ uuid: 'a', person: true }, { uuid: 'x', person: false }, { uuid: 'b', person: true }, { uuid: 'y', person: false }]);
  ok(said.precedingAssistantUuid === 'x' && S([said.removedUserMessageUuids, said.firstRemovedUuids, said.lastKeptUuids]) === '[["b"],["b","y"],["a","x"]]' && good.precedingAssistantUuid === null && S(good.lastKeptUuids) === '[]', 'that stub\'s answer names what goes and what stays of its own conversation; before a first message nothing stays', { said, good });
  ok([{ ...without, prefill: 'w' }, without, { ...good, more: 1 }].every((a) => judgeStandIn(a, known) !== null) && /^no recorded run names no field/.test(String(judgeStandIn(good, knownRun(none)))), 'RED: a field renamed, left out or added, or no recording at all, is told');
}

console.log('§4 the fenced suite under the lanes\' switch');
{
  const r = spawnSync(process.execPath, [path.join(L.REPO, 'scripts/test-claude-rewind-cli.mjs')], { env: { ...process.env, VS_NO_REAL_CLI: '1' }, encoding: 'utf8', timeout: 60000 });
  ok(r.status === 0 && r.stdout.includes(`⊘ SKIP: VS_NO_REAL_CLI=1 — the real program is not run here — ${L.LEG_COUNT} checks not run (a counted skip, never a pass)`) && !/✓|✗|RECORDING/.test(r.stdout + r.stderr), 'it runs no program, prints no check and says how many it did not run', { status: r.status, out: r.stdout.slice(-400), err: r.stderr.slice(-300) });
}
report();
