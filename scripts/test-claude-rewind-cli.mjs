#!/usr/bin/env node
// test-claude-rewind-cli — row B-437e unit 2 (主开发 r15039 (2), lane card-door-in-chat): THE REAL CLAUDE PROGRAM REWOUND, INSIDE THE FENCE.
// «Rewind to here» was built on what the program's bytes say (scripts/fixtures/claude-cli/2.1.322-rewind-conversation.json and
// -rewind-files.json: nothing was run). This suite runs it: the legs of scripts/lib/claude-rewind-legs.mjs over the real program behind
// the real data/bin/chat-wrapper.js, six conversations one after another — three turns taken back to the second, a press while a turn
// runs, one edited scratch file put back, a planted outside address; what each leg says of a faulty program is seen first over a
// stand-in (scripts/test-claude-rewind-standin.mjs).
//   RUN ONCE SO FAR: 2.1.354, 2026-12-22, every leg green in 3 s — scripts/fixtures/claude-cli/2.1.354-rewind-run.json.
//   NOT RUN BY A LANE OR THE KIT: the coordinator orders its one run (scripts/ci.mjs door `cli-fence`; a row of scripts/scratch.mjs
//   REAL_CLI_ALLOW). What keeps every other run from it is VS_NO_REAL_CLI=1 ⇒ a counted SKIP by name, never a pass. Asked of the heavy
//   tier, a red is run a second time; started by hand, once.
//   THE FENCE: (a) nothing starts where a machine-wide place the program reads whatever HOME says is there (a red, by its path); (b) a HOME
//   and a temp folder of the scene's own under the scratch root, a made-up key built at runtime; (c) the program's environment is written
//   whole by the legs' module — nothing of this process's is handed on; (d) its one address is a loopback mock of POST /v1/messages, and
//   the proxy it is told of for every other address is this suite's own: it answers 403, opens nothing onward and keeps the name —
//   printed every run, and one scene with a planted outside address (https, as the vendor's is) shows whether the program's calls to the
//   messages API go through it at all (red if not); (e) its telemetry, updater and error reports are switched off by name; (f) the program
//   is ended while its wrapper still stands, by its scratch root, and judged gone at each scene's end.
//   WHAT THE FENCE DOES NOT SEE: a client of the program's that ignored the proxy variables, a name it looked up without asking the proxy,
//   and which files it opened (nothing here traces it; src/claude-oat-probe.js does, for its own measure, and read a clean 2.1.321 open
//   nothing under the person's home).
// THE RECORDING: each scene prints its facts when it ends; the run then prints one JSON between two marked lines — ids, paths and times
// replaced by names, the names of its red legs in it. A person puts a green one at scripts/fixtures/claude-cli/<version>-rewind-run.json;
// from then on both stand-ins are held against the newest one: test-rewind-dark-chrome's stub by its answer's fields, and
// scripts/fixtures/claude-rewind-cli.cjs difference by difference (test-claude-rewind-standin §3). One that names a red leg judges nothing.
// Run (the coordinator's word only): node scripts/test-claude-rewind-cli.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import { handedCliCandidates, handedCliNamed, fencedVerdict, fencedProgram } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { runLegs, recordingOf, startRefusals, LEG_COUNT } from './lib/claude-rewind-legs.mjs';
const { ok, report } = checker();

// THE FENCE's switch (the fenced suites' form): the lanes' switch skips by name; no hosted sanction is read here (test-ci-gate §2r)
const NO_REAL_CLI = process.env.VS_NO_REAL_CLI === '1';
const named = NO_REAL_CLI ? null : handedCliNamed('claude');
const usable = (c) => { try { const real = fs.realpathSync(c); if (fs.statSync(real).isFile() && fs.statSync(real).size > 10 * 1048576) return real; } catch { } return null; };
const program = fencedProgram({ off: NO_REAL_CLI, named, candidates: NO_REAL_CLI ? [] : handedCliCandidates('claude'), usable });
const fenced = fencedVerdict({ off: NO_REAL_CLI, named, found: program });

console.log('the real claude, rewound behind the real wrapper, against a local mock of the messages API (no vendor traffic)');
if (fenced.act === 'skip') console.log(`  ⊘ SKIP: ${fenced.why} — ${LEG_COUNT} checks not run (a counted skip, never a pass)`);
else if (fenced.act === 'red') ok(false, fenced.why.split(named).join('its named path'));
else if (startRefusals().length) ok(false, `nothing was started: ${startRefusals().join(' · ')}`);
else {
  const programSha256 = crypto.createHash('sha256').update(fs.readFileSync(program)).digest('hex');
  console.log(`  · THE PROGRAM: sha256 ${programSha256}`);
  const facts = await runLegs({ ok, program });
  const recording = recordingOf(facts, { programSha256 });
  console.log(`RECORDING BEGIN ${recording.cli}-rewind-run.json${recording.failed.length ? ` — OF A RED RUN (${recording.failed.length} leg(s)): read it, do not keep it` : ''}`);
  console.log(JSON.stringify(recording, null, 1));
  console.log('RECORDING END');
}
report();
