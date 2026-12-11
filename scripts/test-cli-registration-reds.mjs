#!/usr/bin/env node
// test-cli-registration-reds — test-cli-registration's costly RED CONTROL, MOVED VERBATIM TO THE HEAVY TIER (B-7e49, 主开发 r11308;
// lane bl-tests-a, 2026-12-11): ④'s MUTANT — test-architecture §94's spawn-env census over a copy of src/server/cli-registration.js
// whose draft child has no env (it would inherit the hub's whole env, secrets included) is RED, naming the site. It took 4.9 of the
// fast file's 10.8 s in the never-lined section-clock probe fa38414eb (machine 2, run fa38414eb-20261211213051-box, load 4); the
// fast file keeps the census leg itself (the real tree: the draft child a serviceEnv builder site, nothing red). This file is
// test-cli-registration.mjs's own lines: its scratch and node imports, REPO, the checker and read() as there, and inside ④ the
// three lines the red reads (the door's text, the census, its site reader) before the red itself.
// Run: node scripts/test-cli-registration-reds.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

console.log('④ the wiring — test-architecture §94 on the draft child: its RED CONTROL (moved from test-cli-registration)');
{
  const cr = read('src/server/cli-registration.js');
  const SC = await import('./spawn-env-census.mjs');
  const site = (patch) => { const s = SC.scan(REPO, patch ? { patch } : {}); const j = SC.judge(s); return { row: j.table.find((x) => x.site.startsWith('src/server/cli-registration.js:')), red: j.red.filter((x) => x.includes('src/server/cli-registration.js')) }; };
  const mut = site({ 'src/server/cli-registration.js': cr.replace('{ env: serviceEnv(process.env), timeout', '{ timeout') });
  ok('…MUTANT: the same child with no env (it would inherit the hub\'s whole env, secrets included) ⇒ §94 RED, naming the site', gateOf(cr.includes('{ env: serviceEnv(process.env), timeout')) && mut.red.length === 1 && verdictOf(/UNLISTED raw/.test(mut.red[0])), mut);
}

console.log(fail ? `\n✗ (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
