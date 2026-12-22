#!/usr/bin/env node
// test-claude-rewind-cli — row B-437e unit 2 (主开发 r15039 (2), lane card-door-in-chat): THE REAL CLAUDE PROGRAM REWOUND, INSIDE THE FENCE.
// «Rewind to here» was built on what the program's bytes say (scripts/fixtures/claude-cli/2.1.322-rewind-conversation.json and
// -rewind-files.json: nothing was run). This suite runs it once: the legs of scripts/lib/claude-rewind-legs.mjs over the real program
// behind the real data/bin/chat-wrapper.js — three turns taken back to the second, a press while a turn runs, one edited scratch file put
// back — each leg with its red, every one of them seen green and red over a stand-in first (scripts/test-claude-rewind-standin.mjs).
//   NOT RUN BY A LANE OR THE KIT: the coordinator orders its one run (scripts/ci.mjs door `cli-fence`; a row of scripts/scratch.mjs
//   REAL_CLI_ALLOW). VS_NO_REAL_CLI=1 ⇒ a counted SKIP by name, never a pass.
//   THE FENCE: (a) a HOME of the leg's own under the scratch root, nobody's sign-in in it, a made-up key built at runtime; (b) the program's
//   environment is written whole by the legs' module — nothing of this process's is handed on; (c) its one address is a loopback mock of
//   POST /v1/messages; every other address is behind a proxy of this suite's own that answers 403 and keeps the name — printed every run,
//   judged «each was refused», and one run with a planted outside address shows whether the program goes through it at all (red if not);
//   (d) its telemetry, updater and error reports are switched off by name; (e) it is ended by its wrapper's handle, then by the scratch root.
//   What the fence cannot see: a request that ignored the proxy variables (nothing here watches the program's own sockets).
// THE RECORDING: the run prints one JSON between two marked lines — ids, paths and times replaced by names. A person puts it at
// scripts/fixtures/claude-cli/<version>-rewind-run.json; from then on test-rewind-dark-chrome's stand-in is judged against it.
// Run (the coordinator's word only): node scripts/test-claude-rewind-cli.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';
import { handedCliCandidates, handedCliNamed, fencedVerdict, fencedProgram } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { runLegs, recordingOf, LEG_COUNT } from './lib/claude-rewind-legs.mjs';
const { ok, report } = checker();

// THE FENCE (the two fenced suites' form): the lanes' switch skips by name; no hosted sanction is read here (test-ci-gate §2r)
const NO_REAL_CLI = process.env.VS_NO_REAL_CLI === '1';
const named = NO_REAL_CLI ? null : handedCliNamed('claude');
const usable = (c) => { try { const real = fs.realpathSync(c); if (fs.statSync(real).isFile() && fs.statSync(real).size > 10 * 1048576) return real; } catch { } return null; };
const program = fencedProgram({ off: NO_REAL_CLI, named, candidates: NO_REAL_CLI ? [] : handedCliCandidates('claude'), usable });
const fenced = fencedVerdict({ off: NO_REAL_CLI, named, found: program });

console.log('the real claude, rewound behind the real wrapper, against a local mock of the messages API (no vendor traffic)');
if (fenced.act === 'skip') console.log(`  ⊘ SKIP: ${fenced.why} — ${LEG_COUNT} checks not run (a counted skip, never a pass)`);
else if (fenced.act === 'red') ok(false, fenced.why);
else {
  const programSha256 = crypto.createHash('sha256').update(fs.readFileSync(program)).digest('hex');
  console.log(`  · THE PROGRAM: sha256 ${programSha256}`);
  const facts = await runLegs({ ok, program });
  const recording = recordingOf(facts, { programSha256 });
  console.log(`RECORDING BEGIN ${recording.cli}-rewind-run.json`);
  console.log(JSON.stringify(recording, null, 1));
  console.log('RECORDING END');
}
report();
