#!/usr/bin/env node
// B-ae8c THE JOURNAL'S WORD FOR AN ACCOUNT (主开发 r11965 / r11972 W1, lane hub-loop-stalls): src/server/usage-pool-engine.js
// journalWordOf — the ONE helper every journal line of the pool engine prints through where a name lookup stood. The journal is
// carried off the machine (src/opslog.js, the incident ring): personNameOf / rowWordOf / labelOf never printed a value holding an
// at-sign, and a key or a name printed raw in their place could. THE LAW: a row's id prints as itself; a name of the EMAIL kind, and
// any value holding an at-sign, prints as its KIND and never its value («email:…»); an org or acct kind keeps its code; nothing → «?».
//   ① a row's id, a pool's id, an acct and an org key: as themselves
//   ② an email-kind name (bare and with its harness prefix), a bare address, an acct key holding an at-sign: the kind, never the value
//   ③ nothing → «?» (as the lookup said)
//   ④ RED: a copy without the guard prints the address
// Every address here is built at run time (no address literal in the tree).
// Run: node scripts/test-journal-account-word.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';   // FIRST after node's own (B-ba47; r1857: the pick's import-order rule)
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 600) : '')); } };
const F = 'src/server/usage-pool-engine.js';
const ADDR = ['person.one', 'example.org'].join('@'), ODD = ['odd', 'example.org'].join('@');
const leaks = (out) => out.includes('@') || out.includes('person.one') || out.includes('odd');

const E = require(path.join(REPO, F)), W = E.journalWordOf;
console.log('① A ROW\'S ID, A POOL\'S ID, AN ACCT AND AN ORG KEY — as themselves');
{
  const same = ['sub-a', 'pool-0123456789ab', 'acct:sub-a', 'org:0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0', 'pv-claude-x'];
  const out = same.map((v) => W(v));
  ok(out.every((o, i) => o === same[i]), `each prints as itself (${out.join(', ')})`, out);
}
console.log('② AN EMAIL-KIND NAME, A BARE ADDRESS, AN AT-SIGN IN ANOTHER KIND — the kind, never the value');
{
  const asked = [`email:${ADDR}`, `claude:email:${ADDR}`, ADDR, `acct:${ODD}`];
  const out = asked.map((v) => W(v));
  ok(out[0] === 'email:…' && out[1] === 'email:…' && out[2] === 'email:…' && out[3] === 'acct:…' && out.every((o) => !leaks(o)),
    `the kind alone (${out.join(', ')}) — no at-sign, no part of the address`, out);
}
console.log('③ NOTHING — «?», as the lookup said');
ok(W(null) === '?' && W(undefined) === '?' && W('') === '?', 'null, undefined and the empty string print «?»', [W(null), W(undefined), W('')]);
console.log('④ RED — a copy without the guard prints the address');
{
  const src = fs.readFileSync(path.join(REPO, F), 'utf8'), guard = "  if (k === 'email' || s.includes('@')) return `${k || 'email'}:…`;\n";
  const n = src.split(guard).length - 1;
  ok(n === 1, `the guard's line stands once in the engine (${n})`);
  if (n === 1) {
    const M = mutantCopies('journal-account-word', REPO), R = M.load(F, src.replace(guard, ''), 'no-guard');
    const out = R.journalWordOf(`email:${ADDR}`);
    ok(leaks(out), 'RED (the guard gone): the email-kind name prints its address', out.replace('@', ' at '));
  }
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
