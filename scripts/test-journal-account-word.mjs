#!/usr/bin/env node
// B-ae8c THE JOURNAL'S WORD FOR AN ACCOUNT (主开发 r11965 / r11972 W1 / r12001, lane hub-loop-stalls): PURE src/account-pool-auto.js
// journalWordOf — the ONE spelling every journal line prints an account through where a name lookup stood (the pool engine,
// auto-resume and reading-repair require it from this pure module; nameKindOf and lagReasonJournal beside it). The journal is
// carried off the machine (src/opslog.js, the incident ring): personNameOf / rowWordOf / labelOf never printed a value holding an
// at-sign, and a key or a name printed raw in their place could. THE LAW: a row's id prints as itself; a name of the EMAIL kind, and
// any value holding an at-sign, prints as its KIND and never its value («email:…»); an org or acct kind keeps its code; nothing → «?».
//   ① a row's id, a pool's id, an acct and an org key: as themselves
//   ② an email-kind name (bare and with its harness prefix), a bare address, an acct key holding an at-sign: the kind, never the value
//   ③ nothing → «?» (as the lookup said)
//   ④ RED: a copy without the guard prints the address
//   ⑥ (主开发 r12001) ONE SPELLING: nameKindOf reads the kinds; the engine requires the three from the pure module and defines none
//   ⑤ (主开发 r11988 (1)) lagReasonJournal — a reading-lag reason names the account by the key it was handed, raw: the journal's twin
//      words that key as journalWordOf does (an email-kind key or an at-sign: its kind; a row's id: the reason unchanged); RED: a copy
//      that hands the reason back as it came prints the address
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
const F = 'src/account-pool-auto.js', ENGINE = 'src/server/usage-pool-engine.js';
const ADDR = ['person.one', 'example.org'].join('@'), ODD = ['odd', 'example.org'].join('@');
const leaks = (out) => out.includes('@') || out.includes('person.one') || out.includes('odd');

const E = require(path.join(REPO, F)), W = E.journalWordOf;   // the PURE module alone: no engine is required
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
  ok(n === 1, `the guard's line stands once in the pure module (${n})`);
  if (n === 1) {
    const M = mutantCopies('journal-account-word', REPO), R = M.load(F, src.replace(guard, ''), 'no-guard');
    const out = R.journalWordOf(`email:${ADDR}`);
    ok(leaks(out), 'RED (the guard gone): the email-kind name prints its address', out.replace('@', ' at '));
  }
}
console.log('⑤ A READING-LAG REASON — the journal\'s twin words its key as journalWordOf does');
{
  const RL = require(path.join(REPO, 'src/reading-lag.js'));
  const win = (d) => ({ sevenDay: { utilization: 0.5, resetsAt: d } }), T = 1797300000;
  const mailKey = `claude:email:${ADDR}`, rowKey = 'sub-0a1b2c3d4e5f';
  const dm = RL.decideReadingTarget({ key: mailKey, readingWindow: win(T), windows: { [mailKey]: win(T + 3 * 86400), 'sub-other': win(T) } });
  const dr = RL.decideReadingTarget({ key: rowKey, readingWindow: win(T), windows: { [rowKey]: win(T + 3 * 86400), 'sub-other': win(T) } });
  const tm = E.lagReasonJournal(dm.reason, mailKey), tr = E.lagReasonJournal(dr.reason, rowKey);
  ok(dm.action === 'refile' && leaks(String(dm.reason)), `the scene: reading-lag's own reason holds the email-kind key it was handed (${dm.action})`, String(dm.reason).replace('@', ' at '));
  ok(!leaks(tm) && tm.includes('email:…') && tm.includes('matches exactly one account'), `the twin says its kind and keeps the rest of the words (${tm})`, tm);
  ok(tr === dr.reason && tr.includes(rowKey), 'a row\'s id: the reason comes back unchanged', tr);
  ok(E.lagReasonJournal(null, mailKey) === '' && E.lagReasonJournal('no key here', null) === 'no key here', 'nothing, or no key: the words as they came');
  const fsrc = fs.readFileSync(path.join(REPO, F), 'utf8'), body = "  return w === k ? s : s.split(k).join(w);\n";
  const nb = fsrc.split(body).length - 1;
  ok(nb === 1, `the twin's line stands once in the pure module (${nb})`);
  if (nb === 1) {
    const M2 = mutantCopies('journal-lag-reason', REPO), R2 = M2.load(F, fsrc.replace(body, '  return s;\n'), 'reason-as-came');
    ok(leaks(R2.lagReasonJournal(dm.reason, mailKey)), 'RED (the reason handed back as it came): the address is in the journal\'s words');
  }
}
console.log('⑥ ONE SPELLING — nameKindOf\'s kinds, and the engine defines none of the four (it requires them from the pure module)');
{
  const kinds = [[`email:${ADDR}`, 'email'], [`claude:email:${ADDR}`, 'email'], ['org:0f1e2d3c', 'org'], ['codex:acct:sub-a', 'acct'], ['sub-a', null], ['', null], [null, null]];
  const got = kinds.map(([v]) => E.nameKindOf(v));
  ok(got.every((g, i) => g === kinds[i][1]), `email, org and acct kinds past a harness prefix; a row's id and nothing have none (${JSON.stringify(got)})`, got);
  const eng = fs.readFileSync(path.join(REPO, ENGINE), 'utf8');
  const defs = ['nameKindOf', 'journalWordOf', 'journalTextOf', 'lagReasonJournal'].filter((f) => new RegExp(`\\bfunction ${f}\\(|\\b(?:const|let|var) ${f}\\s*=`).test(eng));
  ok(defs.length === 0 && eng.includes("const { nameKindOf, journalWordOf, journalTextOf, lagReasonJournal } = require('../account-pool-auto.js');"), `the engine defines none of the four and requires them from the pure module (defined there: ${defs.join(', ') || 'none'})`, defs);
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
