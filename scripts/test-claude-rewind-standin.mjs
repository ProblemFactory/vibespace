#!/usr/bin/env node
// test-claude-rewind-standin — row B-437e unit 2 (主开发 r15039 (2), lane card-door-in-chat): THE REWIND LEGS PROVEN BEFORE THE ONE FENCED RUN.
// scripts/test-claude-rewind-cli.mjs runs the real Claude program once, by the coordinator's word; its legs must be able to say yes and no
// before that. Here the same legs (scripts/lib/claude-rewind-legs.mjs) run over a stand-in (scripts/fixtures/claude-rewind-cli.cjs) behind the
// REAL data/bin/chat-wrapper.js, with the REAL adapter's requests, the REAL plan and the REAL normalizer:
//   §1 every leg is green over the stand-in, and as many legs ran as the fenced suite says it skips (LEG_COUNT)
//   §2 each fault planted in the stand-in ($STAND_IN_BREAK) is told by the judge of its own leg, in that leg's words
//   §3 the recording: no id, path or time of the machine is left in it; a stand-in's answer is judged against it (a field renamed, left out
//      or added is red); until a run is recorded, against the capture read off the program's bytes
//   §4 the fenced suite: with the lanes' switch it runs nothing, and says how many checks it did not run
// Nothing here is a fact about the vendor's program. Run: node scripts/test-claude-rewind-standin.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import * as L from './lib/claude-rewind-legs.mjs';
import { knownAnswer, judgeStandIn, rewoundAnswer } from './lib/claude-rewind-answer.mjs';
const { ok, report, counts } = checker();
const S = JSON.stringify;

const dir = scratchDir('crw-program'), program = L.standInProgram(dir);
process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } });

console.log('§1 every leg over the stand-in');
const facts = await L.runLegs({ ok, program });
const ran = counts.pass + counts.fail;
ok(ran === L.LEG_COUNT, `the legs ran ${ran} checks, the number the fenced suite says it skips (${L.LEG_COUNT})`);
ok(L.judgeFence([facts.R, facts.N, facts.T, facts.F, facts.O], { quiet: true }) === null, 'the stand-in asked for nothing off the loopback in any of the five scenes');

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
    ['dry-run-writes', L.filesScene, L.judgeDryRun, /the dry run changed the file/, []],
    ['press-writes-nothing', L.filesScene, L.judgePress, /after the press the file holds "AFTER/, [L.judgeDryRun]],
    ['files-always-on', (p, o) => L.filesScene(p, { switched: false, ...o }), L.judgeSwitchOff, /without the switch the dry run answered/, []],
  ];
  const seen = new Map();   // one scene a fault
  for (const [fault, scene, judge, words, green] of FAULTS) {
    if (!seen.has(fault)) seen.set(fault, await scene(program, broken(fault)));
    const f = seen.get(fault), said = judge(f), also = green.map((g) => g(f)).filter((x) => x !== null);
    ok(!f.formed && typeof said === 'string' && words.test(said) && also.length === 0, `RED «${fault}»: its leg says it, the legs beside it stay green`, { said, also, formed: f.formed, err: f.err });
  }
  const out = await L.rewindScene(program, broken('asks-outside'));
  ok(L.judgeFence([out]) === null && /asked for .*vs-stand-in-outside\.invalid/.test(String(L.judgeFence([out], { quiet: true }))), 'RED «asks-outside»: a request off the loopback is refused at the proxy and kept by its name', out.fence);
  const deaf = await L.outsideScene(program, { env: { HTTP_PROXY: '', http_proxy: '', HTTPS_PROXY: '', https_proxy: '' } });
  ok(/was never asked for the planted outside name/.test(String(L.judgeOutside(deaf))), 'RED: a program that does not go through the proxy — the planted outside call is not caught, and the leg says that the fence proves nothing', deaf);
  const unknown = spawnSync(program, [], { env: { PATH: process.env.PATH, HOME: dir, STAND_IN_BREAK: 'nosuch' }, encoding: 'utf8', timeout: 30000, input: '' });
  ok(unknown.status === 64 && /no such fault «nosuch»/.test(unknown.stderr), 'a fault the stand-in does not know ends it at its start, by name (a red leg is never green by a misspelt fault)', { status: unknown.status, err: unknown.stderr });
}

console.log('§3 the recording, and a stand-in judged against it');
{
  const rec = L.recordingOf(facts, { programSha256: 'x' }), text = S(rec);
  ok(rec.cli === facts.R.version && rec.rewind.reply.targetMessageUuid === '<message 2>' && rec.rewind.reply.precedingAssistantUuid === '<the reply before message 2>' && rec.rewind.row.type === 'last-prompt' && S(rec.files.dryRun.filesChanged) === '["<the edited file>"]'
    && rec.filesWithoutTheSwitch.dryRun.error === 'File rewinding is not enabled.' && rec.outsideCaught === true, 'the recording keeps the answers, the row and the words, under names', rec);
  const left = (t) => [/[0-9a-f]{8}-[0-9a-f]{4}-/, /\/tmp\//, /\d{4}-\d\d-\d\dT\d\d:/, /127\.0\.0\.1/].filter((re) => re.test(t)).map(String);
  ok(left(text).length === 0 && left(S({ a: facts.R.press, b: facts.F.file })).length >= 2, 'no id, scratch path, time or address of the machine is left in it (RED: the facts it was made of hold them)', { left: left(text) });
  const kept = path.join(dir, 'recordings'); fs.mkdirSync(kept);
  const byBytes = knownAnswer();
  for (const [v, reply] of [['2.1.9', { old: 1 }], ['2.1.322', rec.rewind.reply]]) fs.writeFileSync(path.join(kept, `${v}-rewind-run.json`), S({ rewind: { reply } }));
  const known = knownAnswer(kept), good = rewoundAnswer('u', 'w'), { prefillText, ...without } = good;
  ok(known.from === '2.1.322-rewind-run.json' && judgeStandIn(good, known) === null && judgeStandIn(good, byBytes) === null && byBytes.fields.length >= 4, 'the stand-in of test-rewind-dark-chrome answers the recorded fields, by the newest recording (2.1.322 after 2.1.9) and by what is known today', { known, byBytes });
  ok([{ ...without, prefill: 'w' }, without, { ...good, more: 1 }].every((a) => judgeStandIn(a, known) !== null) && judgeStandIn(good, { from: 'x', fields: [] }) !== null, 'RED: a field renamed, left out or added, or a recording that names no field, is told');
}

console.log('§4 the fenced suite under the lanes\' switch');
{
  const r = spawnSync(process.execPath, [path.join(L.REPO, 'scripts/test-claude-rewind-cli.mjs')], { env: { ...process.env, VS_NO_REAL_CLI: '1' }, encoding: 'utf8', timeout: 60000 });
  ok(r.status === 0 && r.stdout.includes(`⊘ SKIP: VS_NO_REAL_CLI=1 — the real program is not run here — ${L.LEG_COUNT} checks not run (a counted skip, never a pass)`) && !/✓|✗|RECORDING/.test(r.stdout + r.stderr), 'it runs no program, prints no check and says how many it did not run', { status: r.status, out: r.stdout.slice(-400), err: r.stderr.slice(-300) });
}
report();
