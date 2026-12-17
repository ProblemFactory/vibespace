#!/usr/bin/env node
// B-60a0 U2 (主开发 r13004 (1) (2) (4), lane card-door-in-chat): THE ONE KILL ROAD of a jump's «kill» — src/jump-kill.js
// killWithDescendants, PURE over a STAND-IN identity module and a STAND-IN child handle (no process is started or signalled here):
//   K1 the order — the CLI's descendants listed FIRST, the CLI by its handle, then each listed one by identity
//   K2 THE FIRST BRANCH r13004 (4) names, RUN: the machine gives no process list ⇒ the CLI alone, and the answer says so
//   K3 THE SECOND BRANCH, RUN: a listed process found gone at its signal ⇒ not signalled (counted stale), never by its number
//   K4 never a group · K5 a list read in part is said · K6 nothing living ⇒ nothing done · K7 its words name no harness; SHARED
// Each law with its RED: a copy of the module (scripts/mutant-copy.mjs) with the one named edit, read by the same leg.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { noProcessPid } from './lib/no-process.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 700))); } };
function editAnchor(text, from, to, file) {
  const n = String(text).split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}
const FILE = 'src/jump-kill.js';
const SRC = fs.readFileSync(path.join(REPO, FILE), 'utf8');
const JK0 = require(path.join(REPO, FILE));
const M = mutantCopies('jump-kill', REPO);
const red = (from, to, tag) => M.load(FILE, editAnchor(SRC, from, to, FILE), tag);
const [P0, P1, P2] = [noProcessPid(0), noProcessPid(1), noProcessPid(2)];   // numbers no process can hold (the stand-ins never reach a real one)

/** the stand-ins: a child handle that records its own signal, an identity module that records every ask (and `raw`, a signal by a
 *  number, which only a red copy calls) — nothing reaches a real process */
function standIns({ hasProc = true, tree = [{ pid: P1, starttime: 11, bootId: 'b' }, { pid: P2, starttime: 12, bootId: 'b' }], gone = [], notOurs = [], unknown = [], cut = false, alive = true, throws = false } = {}) {
  const calls = [];
  const child = { pid: P0, exitCode: alive ? null : 0, signalCode: null, kill(sig) { calls.push(['handle', sig]); return true; } };
  const PI = {
    hasProc: () => hasProc,
    treeOf: (roots) => { calls.push(['tree', roots.slice()]); if (throws) throw new Error('the listing could not be read'); return Object.assign(tree.slice(), { cut }); },
    signalIdentity: (m, sig, opts) => { calls.push(['identity', m.pid, sig, !!(opts && opts.group)]); return gone.includes(m.pid) ? { ok: false, why: 'gone' } : notOurs.includes(m.pid) ? { ok: false, why: 'not-ours' } : unknown.includes(m.pid) ? { ok: false, why: 'unknown' } : { ok: true, target: m.pid }; },
    raw: (pid, sig) => { calls.push(['raw', pid, sig]); },
  };
  return { child, PI, calls };
}
const run = (mod, s) => mod.killWithDescendants(s.child, { PI: s.PI, log: () => { } });

try {
  console.log('K1 THE ORDER — listed first, the CLI by its handle, the listed ones by identity');
  {
    const s = standIns(), r = run(JK0, s);
    ok(JSON.stringify(s.calls) === JSON.stringify([['tree', [P0]], ['handle', 'SIGKILL'], ['identity', P1, 'SIGKILL', false], ['identity', P2, 'SIGKILL', false]]), 'K1 the tree read FIRST, then SIGKILL from the handle (no grace), then each listed process by its identity', s.calls);
    ok(r.killed === true && r.listed === 2 && r.ended === 2 && r.stale === 0 && r.refused === 0 && r.noList === false && r.cut === false, 'K1 the answer counts what it did', r);
    const x = standIns(); run(red('  let members = [];\n', "  try { child.kill('SIGKILL'); } catch { }\n  let members = [];\n", 'kill-before-list'), x);
    ok(x.calls[0] && x.calls[0][0] === 'handle', 'K1 RED: a copy that ends the CLI before its list reads the list too late (its descendants handed to another parent by then)', x.calls);
  }
  console.log('K2 NO PROCESS LIST (the first branch, RUN) — the CLI alone, said');
  {
    const s = standIns({ hasProc: false }), r = run(JK0, s);
    ok(JSON.stringify(s.calls) === JSON.stringify([['handle', 'SIGKILL']]) && r.noList === true && r.listed === 0 && r.killed === true, 'K2 a machine with no process list: only the CLI is ended, and the answer says so (noList)', { calls: s.calls, r });
    const n = standIns(), rn = JK0.killWithDescendants(n.child, { PI: null, log: () => { } });
    ok(rn.noList === true && rn.killed === true && JSON.stringify(n.calls) === JSON.stringify([['handle', 'SIGKILL']]), 'K2 no identity module at all: the same', { calls: n.calls, rn });
    const t = standIns({ throws: true }), rt = run(JK0, t);
    ok(rt.noList === true && rt.killed === true && !t.calls.some((c) => c[0] === 'identity'), 'K2 a list that could not be read: the CLI alone, said as no list', { calls: t.calls, rt });
    const x = standIns({ hasProc: false }), rx = run(red(") out.noList = true;\n  else {", ') { }\n  else {', 'no-list-unsaid'), x);
    ok(rx.noList === false, 'K2 RED: a copy that does not say it ends the CLI alone in silence', rx);
  }
  console.log('K3 A LISTED PROCESS FOUND GONE (the second branch, RUN) — judged at its signal, never signalled by its number');
  {
    const s = standIns({ gone: [P2], notOurs: [] }), r = run(JK0, s);
    ok(r.ended === 1 && r.stale === 1 && !s.calls.some((c) => c[0] === 'raw') && s.calls.filter((c) => c[0] === 'identity').length === 2, 'K3 the second listed process gone at its signal: asked through the identity (its start judged there), not signalled, counted stale', { calls: s.calls, r });
    const o = standIns({ notOurs: [P1] }), ro = run(JK0, o);
    ok(ro.refused === 1 && ro.ended === 1, 'K3 a process not ours to signal is counted apart (refused)', ro);
    // r13239 (6): UNKNOWN IS NEVER «GONE» — a listed process whose identity could not be read has its own count, and is never signalled
    const u = standIns({ unknown: [P2] }), ru = run(JK0, u);
    ok(ru.unknown === 1 && ru.stale === 0 && ru.ended === 1 && !u.calls.some((c) => c[0] === 'raw'), 'K3b a listed process whose identity could not be read: counted apart (unknown), never as gone, never signalled by its number', ru);
    const ux = standIns({ unknown: [P2] }), rux = run(red("    else if (r && (r.why === 'unknown' || r.why === 'unknown-identity')) out.unknown++;", "    else if (false) out.unknown++;", 'unknown-as-gone'), ux);
    ok(rux.stale === 1 && rux.unknown === 0, 'K3b RED: a copy without its own count says the unreadable one is no longer the process (gone)', rux);
    const x = standIns({ gone: [P2] });
    run(red("PI.signalIdentity(m, 'SIGKILL', { what: 'a process the CLI started', say: log })", "(PI.raw(m.pid, 'SIGKILL'), { ok: true })", 'by-number'), x);
    ok(x.calls.some((c) => c[0] === 'raw' && c[1] === P2), 'K3 RED: a copy that signals each listed process by its NUMBER signals the gone one (a number that could name another process by now)', x.calls);
  }
  console.log('K4 NEVER A GROUP · K5 A LIST READ IN PART · K6 NOTHING LIVING');
  {
    const s = standIns(); run(JK0, s);
    ok(s.calls.filter((c) => c[0] === 'identity').every((c) => c[3] === false), 'K4 every listed process is asked alone — never its group (a wrapper\'s CLI shares the wrapper\'s own group)', s.calls);
    const x = standIns(); run(red("{ what: 'a process the CLI started', say: log }", "{ what: 'a process the CLI started', say: log, group: true }", 'group'), x);
    ok(x.calls.some((c) => c[0] === 'identity' && c[3] === true), 'K4 RED: a copy that asks for the group is seen asking it', x.calls);
    const c = standIns({ cut: true }), rc = run(JK0, c);
    ok(rc.cut === true, 'K5 a list read only in part is said (cut): more of what the CLI started may be left', rc);
    const d = standIns({ alive: false }), rd = run(JK0, d);
    ok(d.calls.length === 0 && rd.killed === false && rd.listed === 0, 'K6 a CLI that has already ended: nothing listed, nothing signalled', { calls: d.calls, rd });
    const y = standIns({ alive: false }); run(red('  if (!child || child.exitCode !== null || child.signalCode !== null) return out;   // nothing living to end\n', '', 'no-living-guard'), y);
    ok(y.calls.length > 0, 'K6 RED: a copy without the guard lists and signals around a CLI that has already ended (its number no longer its own)', y.calls);
  }
  console.log('K7 ITS WORDS NAME NO HARNESS; SHARED; NO SIGNAL BY A NUMBER IN ITS TEXT');
  {
    const code = SRC.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    ok(!/antigravity|\bagy\b|claude|codex|opencode|shell/i.test(SRC), 'K7 the module names no harness (the one kill road of every wrapper: r13004 (1))');
    ok(!/require\(/.test(code), 'K7 SHARED: it requires nothing — the identity module is handed in (node builtins only)');
    ok(!code.includes(['process', '.kill('].join('')) && !/-\s*(child\.)?pid|-\s*root/.test(code), 'K7 no signal by a bare number and none to a group in its code: the handle, and the identity module');
  }
} catch (e) { fail++; console.error('  ✗ threw: ' + (e && e.stack || e)); }

for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: 'red copies: ' })) ok(c.pass === true, c.name, c.detail);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
