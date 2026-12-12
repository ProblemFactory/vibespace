#!/usr/bin/env node
// test-reach-model-reds — test-reach-model's costly RED CONTROL, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, 主开发 r11353; lane
// bl-tests-a, 2026-12-12): §4's CONTROL — without the hub rule (min = ∞) src/lib/utils.js reaches fewer booting suites — runs
// affectedSuites over every heavy suite with no memo and the reach of every booting suite: 4.9 of the fast file's 10.6 s in the
// never-lined section-clock probe fa38414eb (machine 2, run fa38414eb-20261211212519-box). It reads REPO, the counts, ok, the heavy
// suites and the reach context from the one world scripts/reach-model-world.mjs, as the fast file does.
// Run: node scripts/test-reach-model-reds.mjs
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';   // FIRST (B-ba47): handed a home outside every temp root, this suite runs on a temp home of its own before any of its code
import * as RM from './reach-model.mjs';
import { affectedSuites } from './ci.mjs';
import { REPO, pass, fail, ok, heavy, rc } from './reach-model-world.mjs';   // THE ONE WORLD of the suite and its heavy twin (B-7e49, 主开发 r11353)

console.log('\n§4 the hubs: its RED CONTROL (moved from test-reach-model) — without the hub rule a utils.js change reaches fewer suites');
{
  // RED CONTROL: without the hub rule (min = ∞) a utils.js change selects FEWER suites — the rule is what reaches every page
  const S = heavy;
  const withHub = affectedSuites({ range: 'x..y', suites: S, root: REPO, changed: ['src/lib/utils.js'] }).selected.length;
  const noHub = RM.attribution('src/lib/utils.js', { textOf: (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf-8'); } catch { return ''; } }, importersOf: () => [], hubs: new Map(), types: rc.registry.types, roots: rc.roots, sharedCls: rc.sharedCls });
  const booting = S.filter((s) => !s.always && rc.suite(s).boots && !rc.own(s, 'src/lib/utils.js'));
  const hitNoHub = booting.filter((s) => RM.reachVerdict(rc.suite(s), 'src/lib/utils.js', noHub).hit).length;
  const hitHub = booting.filter((s) => rc.verdict(s, 'src/lib/utils.js').hit).length;
  ok(hitNoHub < hitHub && withHub >= hitHub, `CONTROL: without the hub rule src/lib/utils.js reaches ${hitNoHub} booting suites, with it ${hitHub} (every browser suite) — removing the rule is RED`);
}

console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
