#!/usr/bin/env node
// test-module-guard — THE LOADER GUARD (主开发 r13128 unit two, lane hub-loop-stalls; src/module-guard.js; round 306, r13692). A first load
// at a full table (EMFILE / ENFILE) gives back the guard's one reserve handle, tries ONCE more and takes the reserve again; where it cannot
// be taken again the guard says so ONCE by its code and tries again at the next guarded load; a load that still fails goes on as today.
// Every leg is a PREDICATE over a module (the real one, or a red copy with ONE named edit): the real module passes it, its copy fails it.
//   ① in-process over a stand-in loader and stand-in fs: the retry (the reserve given back BEFORE it, taken again after it), its journal line
//      (the code, a count, the base name of the module being loaded — never the path of an open inside its body), ENFILE alike, a load that
//      still fails thrown as today, marked, never tried twice by an outer load, the reserve taken again after it; a frozen error thrown as
//      itself; a fault that is not a full table untouched; the unarmed state said once and re-armed at the next guarded load; THE TAKE IS
//      IDEMPOTENT (a load inside the second try takes the reserve: one handle after, never two); a worker left alone; uninstall.
//      RED COPIES: the retry out; the reserve kept through the retry; the outer mark out; the unarmed line said at every failed take; the
//      take after a failed second try out; the take at an unarmed load out; the unchecked take; the name from the failed open's path; the
//      mark set with no catch.
//   ② REAL: a child node at a full table (its own limit, `ulimit -n`), a timer that first-loads a module WHOSE BODY first-loads another:
//      alive, both loaded, the guard armed with EXACTLY ONE handle on the null device after the rescue, the journal lines; RED: the copy
//      without the retry ENDS (EMFILE); the copy with the unchecked take, given room, ends with two handles. A scene another thread of the
//      child spoiled is asked again, three times at most, each lost ask printed (主开发 r15178).
//   ③ THE INSTRUMENTS (r13692 (2)): a hold made inside a guarded load names the LOAD'S CALLER in the hold reading (src/loop-hold.js), the
//      slow-call reading (src/server/loop-blame.js callerOf) and the boot trace's site (src/server/boot-trace.js); RED: each reader's
//      copy without the guard among its skipped files names src/module-guard.js.
//   ④ THE PIN: server.js's lines ONE and TWO are runtime-boot and the guard, exactly; RED: the guard below another load, and a load on
//      line two with an indent.
import './scratch.mjs';   // FIRST (§113): the re-home before any code of this suite
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const REL = 'src/module-guard.js';
const SRC = fs.readFileSync(path.join(REPO, REL), 'utf8');
const MG = require(path.join(REPO, REL));
const M = mutantCopies('module-guard', REPO);
const { ok, report } = checker();
const ROOT = scratch('module-guard');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
/** a leg over the real module and over a red copy: the real one passes, the copy fails */
const pair = (leg, red, words) => {
  const good = leg(MG), bad = leg(red);
  ok(good.pass, `${words} — ${good.said}`);
  ok(!bad.pass, `RED (${red.__red}): the same leg reads the copy red — ${bad.said}`);
};
const redCopy = (from, to, what, tag) => { const G = M.load(REL, anchored(SRC, from, to, what), tag); G.__red = what; return G; };

// ── ① in-process ──
console.log('① the guard over a stand-in loader and a stand-in fs');
const full = (code, file) => Object.assign(new Error(`${code}: too many open files, open '${file}'`), { code, path: file, syscall: 'open' });
/** a stand-in fs: numbers from 100; `fullNext` makes the next openSync meet a full table */
const standFs = () => { const open = new Set(); let n = 100; const f = { open, closed: [], fullNext: 0,
  openSync: () => { if (f.fullNext > 0) { f.fullNext--; throw full('EMFILE', '/dev/null'); } const fd = n++; open.add(fd); return fd; },
  closeSync: (fd) => { open.delete(fd); f.closed.push(fd); } }; return f; };
/** a stand-in loader: `plan` is a list of outcomes for successive calls ('ok' | an Error | a function run as the body); each call notes
 *  the reserve's state then */
const standModule = (plan, fsx) => { const calls = []; const Mod = { _load(request) { calls.push({ request, open: [...fsx.open] }); const p = plan.shift(); if (p instanceof Error) throw p; if (typeof p === 'function') p(Mod); return { loaded: request }; } }; return { Mod, calls }; };
const runOne = (G, code, failedPath = '/srv/hub/src/server/late-step.js') => {
  const fsx = standFs(), log = [];
  const { Mod, calls } = standModule([full(code, failedPath), 'ok'], fsx);
  const g = G.install({ Module: Mod, fs: fsx, log: (s) => log.push(s), isMain: true });
  const reserve0 = [...fsx.open];
  let out = null, threw = null; try { out = Mod._load('./late-step.js', null, false); } catch (e) { threw = e; }
  return { g, fsx, log, calls, reserve0, out, threw, state: g.state() };
};
const legRetry = (G) => { const r = runOne(G, 'EMFILE'); return { pass: r.reserve0.length === 1 && !!r.out && r.out.loaded === './late-step.js' && r.threw === null && r.calls.length === 2, said: `the reserve held from the install (${r.reserve0.length}), the load tried once more and returned (${r.calls.length} calls, ${r.threw ? 'thrown ' + r.threw.code : 'not thrown'})` }; };
const legGiven = (G) => { const r = runOne(G, 'EMFILE'); const at = r.calls[1] && r.calls[1].open; return { pass: !!at && at.length === 0 && r.state.armed === true && r.fsx.open.size === 1 && r.state.count === 1, said: `open at the second try ${JSON.stringify(at)}; after it armed ${r.state.armed}, ${r.fsx.open.size} open, count ${r.state.count}` }; };
const legLine = (G) => { const r = runOne(G, 'EMFILE'); return { pass: r.log.length === 1 && r.log[0] === '[module-guard] EMFILE · 1 · late-step.js', said: `«${r.log[0]}»` }; };
// r13692 (3): the table met INSIDE the body — the failed open's path is the file the body opened (a name a person can give)
const legName = (G) => { const r = runOne(G, 'EMFILE', '/srv/hub/data/kept/a-name-a-person-gave.txt'); return { pass: r.log.length === 1 && r.log[0] === '[module-guard] EMFILE · 1 · late-step.js', said: `«${r.log[0]}»` }; };
{
  ok(legRetry(MG).pass && legGiven(MG).pass && legLine(MG).pass, `① a first load at a full table: ${legRetry(MG).said}; ${legGiven(MG).said}; its journal line ${legLine(MG).said}`);
  const e = runOne(MG, 'ENFILE');
  ok(!!e.out && e.log[0] === '[module-guard] ENFILE · 1 · late-step.js' && e.state.armed, `① the machine's full table (ENFILE) alike: «${e.log[0]}»`);
}
const legStill = (G) => {
  const fsx = standFs(), log = [];
  const { Mod, calls } = standModule([full('EMFILE', '/x/a.js'), full('EMFILE', '/x/a.js')], fsx);
  const g = G.install({ Module: Mod, fs: fsx, log: (s) => log.push(s), isMain: true });
  let threw = null; try { Mod._load('./a.js', null, false); } catch (x) { threw = x; }
  return { pass: !!threw && threw.code === 'EMFILE' && threw.moduleGuard === true && calls.length === 2 && g.state().armed === true && fsx.open.size === 1 && log.length === 0, said: `thrown ${threw && threw.code}, marked ${threw && threw.moduleGuard}, ${calls.length} calls, armed after it ${g.state().armed} (${fsx.open.size} open), ${log.length} journal lines` };
};
const legNested = (G) => {
  const fsy = standFs(); let inner = 0;
  const Mod2 = { _load(request) { if (request === 'outer') return Mod2._load('inner'); inner++; throw full('EMFILE', '/x/inner.js'); } };
  G.install({ Module: Mod2, fs: fsy, log: () => {}, isMain: true });
  let t2 = null; try { Mod2._load('outer'); } catch (x) { t2 = x; }
  return { pass: !!t2 && t2.code === 'EMFILE' && inner === 2, said: `the inner load ran ${inner} times (2 = never tried again by the outer load; 4 = tried again)` };
};
// r13724 (3): the name holds no control character and no line break — a request's every other character made '_', then 80
const legClean = (G) => {
  const fsx = standFs(), log = [];
  const { Mod } = standModule([full('EMFILE', '/x/y.js'), 'ok'], fsx);
  G.install({ Module: Mod, fs: fsx, log: (s) => log.push(s), isMain: true });
  Mod._load('./late\nstep\u0007 x.js', null, false);
  return { pass: log.length === 1 && log[0] === '[module-guard] EMFILE · 1 · late_step__x.js', said: JSON.stringify(log[0]) };
};
ok(legClean(MG).pass, `① the journal line's name holds no control character and no line break: ${legClean(MG).said}`);
// r13692 (4): a frozen error takes no mark — the error itself is thrown, never a TypeError in its place
const legFrozen = (G) => {
  const fsx = standFs(); const F1 = Object.freeze(full('EMFILE', '/x/f.js')), F2 = Object.freeze(full('EMFILE', '/x/f.js'));
  const { Mod, calls } = standModule([F1, F2], fsx);
  const g = G.install({ Module: Mod, fs: fsx, log: () => {}, isMain: true });
  let threw = null; try { Mod._load('./f.js', null, false); } catch (x) { threw = x; }
  return { pass: threw === F2 && calls.length === 2 && g.state().armed === true, said: `thrown ${threw === F2 ? 'the second try\'s own error' : (threw && (threw.name + ' ' + (threw.code || ''))) || 'nothing'}, ${calls.length} calls, armed ${g.state().armed}` };
};
{
  ok(legStill(MG).pass, `① a load that STILL fails goes on as today: ${legStill(MG).said}`);
  ok(legNested(MG).pass, `① a nested load's marked failure is never tried again by the outer load: ${legNested(MG).said}`);
  ok(legFrozen(MG).pass, `① a frozen error (no mark can be set) is thrown as itself: ${legFrozen(MG).said}`);
}
{
  const fsx = standFs(), log = [];
  const nf = Object.assign(new Error("Cannot find module './gone.js'"), { code: 'MODULE_NOT_FOUND' });
  const { Mod, calls } = standModule([nf], fsx);
  const g = MG.install({ Module: Mod, fs: fsx, log: (s) => log.push(s), isMain: true });
  let threw = null; try { Mod._load('./gone.js', null, false); } catch (x) { threw = x; }
  ok(threw === nf && calls.length === 1 && g.state().count === 0 && fsx.open.size === 1 && log.length === 0, `① a fault that is not a full table (MODULE_NOT_FOUND) is untouched: thrown as it was, no retry, the reserve kept`);
}
const unarmedRun = (G) => {
  const fsx = standFs(), log = [];
  const { Mod, calls } = standModule([full('EMFILE', '/x/b.js'), 'ok', 'ok', 'ok', full('EMFILE', '/x/c.js'), 'ok'], fsx);
  const g = G.install({ Module: Mod, fs: fsx, log: (s) => log.push(s), isMain: true });
  fsx.fullNext = 2;   // the reserve cannot be taken again after the retry, nor at the next load's try
  Mod._load('./b.js', null, false);
  const s1 = g.state();
  Mod._load('./d.js', null, false);
  const s2 = g.state(), said = log.filter((l) => /unarmed/.test(l));
  Mod._load('./e.js', null, false);
  const s3 = g.state();
  let out = null; try { out = Mod._load('./c.js', null, false); } catch { out = null; }
  return { s1, s2, s3, said, out, count: g.state().count, calls };
};
const legUnarmedOnce = (G) => { const u = unarmedRun(G); return { pass: u.s1.armed === false && u.s2.armed === false && u.said.length === 1 && /^\[module-guard\] unarmed: EMFILE — /.test(u.said[0]), said: `unarmed over two tries, said ${u.said.length} time(s) — «${u.said[0]}»` }; };
const legRearmed = (G) => { const u = unarmedRun(G); return { pass: u.s3.armed === true && !!u.out && u.count === 2 && u.calls.length === 6, said: `the next guarded load takes it again (armed ${u.s3.armed}); the next full table tried once more (count ${u.count})` }; };
{
  ok(legUnarmedOnce(MG).pass, `① where the reserve cannot be taken again: ${legUnarmedOnce(MG).said}`);
  ok(legRearmed(MG).pass, `① …${legRearmed(MG).said}`);
}
// THE TAKE IS IDEMPOTENT (r13692, round 306's must): the second try runs the body, whose own first load comes back through the guard and
// takes the reserve; the take after the second try must answer at once — where there is room an unchecked take opens a SECOND handle
const legIdem = (G) => {
  const fsx = standFs();
  const { Mod } = standModule([full('EMFILE', '/x/outer.js'), (Mod) => Mod._load('./dep.js'), 'ok'], fsx);
  const g = G.install({ Module: Mod, fs: fsx, log: () => {}, isMain: true });
  let threw = null; try { Mod._load('./outer.js', null, false); } catch (x) { threw = x; }
  return { pass: threw === null && g.state().armed === true && fsx.open.size === 1, said: `after the rescue of a module whose body loads another: armed ${g.state().armed}, ${fsx.open.size} handle(s) open (one = the reserve alone)` };
};
ok(legIdem(MG).pass, `① THE TAKE IS IDEMPOTENT: ${legIdem(MG).said}`);
{
  const fsx = standFs(); const Mod = { _load: () => 'x' }; const before = Mod._load;
  const g = MG.install({ Module: Mod, fs: fsx, isMain: false });
  ok(g === null && Mod._load === before && fsx.open.size === 0, '① a worker thread keeps its own road: no guard, no reserve, the loader untouched');
  const fs2 = standFs(); const Mod2 = { _load: () => 'y' }; const b2 = Mod2._load;
  const g2 = MG.install({ Module: Mod2, fs: fs2, isMain: true }); const again = MG.install({ Module: Mod2, fs: fs2, isMain: true });
  g2.uninstall();
  ok(again === null && Mod2._load === b2 && fs2.open.size === 0, '① a second install is refused (one guard), and uninstall gives the loader and the reserve back');
}
// the RED COPIES of the module, each over the leg that must read it
const RETRY = "      if (!e || typeof e !== 'object' || !FULL.has(e.code) || e.moduleGuard || reserve == null) throw e;\n";
const GIVE = '      give(); const n = ++count;\n';
const AFTER = '      catch (e2) { mark(e2); take(); throw e2; }\n';
const AT_LOAD = '    if (reserve == null) take();   // unarmed: each guarded load tries to take the reserve again\n';
const IDEM = '    if (reserve != null) return true;   // IDEMPOTENT (r13692): a load inside the second try took it already\n';
const ONCE = 'if (!unarmedSaid) { unarmedSaid = true; log(';
const NAME = "      log(`[module-guard] ${e.code} · ${n} · ${path.basename(String(request)).replace(/[^A-Za-z0-9._@-]/g, '_').slice(0, 80)}`);";
const MARK = '  try { e.moduleGuard = true; } catch (m) { return false; }\n';
const noRetry = redCopy(RETRY, '      throw e;\n', 'the guard without its retry', 'no-retry');
pair(legRetry, noRetry, '① the retry');
pair(legGiven, redCopy(GIVE, '      const n = ++count;\n', 'the guard that keeps its reserve through the retry', 'no-give'), '① the reserve given back before the retry and taken after it');
pair(legNested, redCopy(AFTER, '      catch (e2) { take(); throw e2; }\n', 'the outer mark out', 'no-mark'), '① a nested failure never tried again');
pair(legStill, redCopy(AFTER, '      catch (e2) { mark(e2); throw e2; }\n', 'no take after a failed second try', 'no-take-after'), '① the reserve taken again after a load that still fails');
pair(legUnarmedOnce, redCopy(ONCE, 'if (!unarmedSaid) { log(', 'the unarmed line said at every failed take', 'said-always'), '① unarmed said once');
pair(legRearmed, redCopy(AT_LOAD, '', 'no take at an unarmed load', 'no-take-at-load'), '① re-armed at the next guarded load');
const unchecked = redCopy(IDEM, '', 'the unchecked take', 'unchecked-take');
pair(legIdem, unchecked, '① the idempotent take (room: one handle)');
pair(legName, redCopy(NAME, '      log(`[module-guard] ${e.code} · ${n} · ${path.basename(String(e.path || request))}`);', 'the name from the failed open\'s path', 'name-from-path'), '① the journal names the module being loaded, never the path the body opened');
pair(legClean, redCopy(NAME, '      log(`[module-guard] ${e.code} · ${n} · ${path.basename(String(request)).slice(0, 80)}`);', 'the name with its control characters kept', 'name-raw'), '① the journal line holds no control character and no line break (r13724 (3))');
pair(legFrozen, redCopy(MARK, '  e.moduleGuard = true;\n', 'the mark set with no catch', 'mark-throws'), '① a frozen error thrown as itself');

// ── ② REAL: a child node at a full table ──
console.log('② a child node at a full table (its own limit): a timer first-loads a module whose body first-loads another');
const TARGET = path.join(ROOT, 'late-target.js'), DEP = path.join(ROOT, 'late-dep.js'), FILLER = path.join(ROOT, 'filler.txt');
fs.writeFileSync(TARGET, "const d = require('./late-dep.js');\nmodule.exports = { here: 'late-target', dep: d.here };\n");
fs.writeFileSync(DEP, "if (globalThis.giveRoom) globalThis.giveRoom();\nmodule.exports = { here: 'late-dep' };\n");
fs.writeFileSync(FILLER, 'x\n');
const CHILD = path.join(ROOT, 'child.cjs');
// the filler handles are on a file of their own (never the null device), so the count of null-device handles is the guard's alone
fs.writeFileSync(CHILD, `'use strict';
const G = require(process.argv[2]); const fs = require('fs');
const lines = []; const g = G.install({ log: (s) => lines.push(s) });
const held = [], fill = () => { for (;;) { try { held.push(fs.openSync(process.argv[4], 'r')); } catch (e) { if (e.code === 'EMFILE' || e.code === 'ENFILE') break; throw e; } } };
fill();
// THE ROOM (主开发 r15107): with «room» asked, the inner module's body — run inside its own second try, before the take that follows it —
// closes eight filler handles, so BOTH takes after the rescue find a slot whatever the runtime opens meanwhile
if (process.argv[5] === 'room') globalThis.giveRoom = () => { for (const fd of held.splice(0, 8)) fs.closeSync(fd); };
setTimeout(() => {
  fill();   // FORMED BY CONSTRUCTION (主开发 r14603): a slot freed since the first fill (the runtime's own, under load) is taken again — the table is full AT the load
  const m = require(process.argv[3]); const filled = held.length; const state = g && g.state();
  for (const fd of held.splice(0)) fs.closeSync(fd);
  let nulls = 0; for (const n of fs.readdirSync('/proc/self/fd')) { let to = ''; try { to = fs.readlinkSync('/proc/self/fd/' + n); } catch { to = ''; } if (to === '/dev/null') nulls++; }
  process.stdout.write(JSON.stringify({ alive: true, loaded: m && m.here, dep: m && m.dep, held: filled, state, lines, nulls }) + '\\n'); process.exit(0);
}, 20);
`);
const child = (guardPath, room = '') => {
  const r = spawnSync('/bin/sh', ['-c', 'ulimit -n 64 && exec "$0" "$@"', process.execPath, CHILD, guardPath, TARGET, FILLER, room], { encoding: 'utf8', timeout: 20000 });
  let out = null; try { out = JSON.parse(String(r.stdout || '').trim().split('\n').pop()); } catch { out = null; }
  return { code: r.status, signal: r.signal, out, err: String(r.stderr || '') };
};
const legChild = (c) => ({ pass: c.code === 0 && !!c.out && c.out.loaded === 'late-target' && c.out.dep === 'late-dep' && c.out.held > 0 && !!c.out.state && c.out.state.armed === true && c.out.nulls === 1,
  said: `exit ${c.code}, ${c.out ? `${c.out.held} handles filled, loaded ${c.out.loaded} + ${c.out.dep}, armed ${c.out.state && c.out.state.armed}, ${c.out.nulls} handle(s) on the null device` : 'no answer'}` });
// THE SCENE IS FORMED (主开发 r14603, r15107, r15178) when the child's journal says the rescue of BOTH modules and no «unarmed» line. Another
// thread of the child may open a file between the reserve given back and the second try — the limit the guard's own head states; then the
// child ends, or stays unarmed, with nothing broken (read so once in a gate on a loaded machine; the thread is not known). So an unformed
// ask is asked again, ASKS at most, each one printed with its end; none formed is a red by name. A guard that never rescues is unformed every
// time (the copy without the retry, below). WHAT THIS WOULD HIDE: a guard that rescues only now and then — its lost asks are printed, not red
const ASKS = 3;
const lineOf = (x, n) => (x.out && x.out.lines.find((l) => new RegExp(`^\\[module-guard\\] EMFILE · \\d+ · ${n.replace('.', '\\.')}$`).test(l))) || null;
const isFormed = (x) => !!lineOf(x, 'late-target.js') && !!lineOf(x, 'late-dep.js') && !x.out.lines.some((l) => l.startsWith('[module-guard] unarmed'));
const emfileOf = (x) => (x.err.match(/Error: EMFILE[^\n]*/) || [''])[0].replace(/'[^']*\//, "'…/");
const asked = (what, ask) => {
  const lost = [];
  for (;;) {
    const c = ask();
    if (isFormed(c)) return { ...c, formed: true, lost };
    lost.push(c); console.log(`  · ${what}: ask ${lost.length} of ${ASKS} not formed — ${legChild(c).said}${c.out ? ` ${JSON.stringify(c.out.lines)}` : `, «${emfileOf(c)}»`}`);
    if (lost.length === ASKS) return { ...c, formed: false, lost };
  }
};
const formedOr = (x, held, name) => ok(x.formed && held, x.formed ? name : `NOT FORMED in ${ASKS} asks: ${name}`, x.out ? x.out.lines : x.err.slice(-400));
{
  const good = { code: 0, out: { loaded: 'late-target', dep: 'late-dep', held: 1, state: { armed: true }, nulls: 1, lines: ['[module-guard] EMFILE · 1 · late-target.js', '[module-guard] EMFILE · 2 · late-dep.js'] }, err: '' };
  const ended = { code: 1, out: null, err: "Error: EMFILE: too many open files, open '/x/late-dep.js'" }, unarmed = { ...good, out: { ...good.out, lines: [...good.out.lines, '[module-guard] unarmed: EMFILE — …'] } };
  const over = (list) => { let n = 0; const r = asked('(a stand-in child)', () => list[n++]); return `${r.formed} ${r.lost.length} lost, ${n} asked`; };
  const reads = [over([good]), over([ended, unarmed, good]), over([ended, ended, ended, good])];
  ok(JSON.stringify(reads) === JSON.stringify(['true 0 lost, 1 asked', 'true 2 lost, 3 asked', 'false 3 lost, 3 asked']), `② the scene is asked until it is formed, ${ASKS} times at most — ${reads.join(' · ')}`, reads);
  const c = asked('the guard', () => child(path.join(REPO, REL)));
  formedOr(c, legChild(c).pass, `② the guard: the child ALIVE at a full table, both modules loaded in the timer, THE RESERVE ALONE after the rescue — ${legChild(c).said}`);
  formedOr(c, true, `② …its journal lines «${lineOf(c, 'late-target.js')}» and «${lineOf(c, 'late-dep.js')}»`);
  const noRetry = M.write(REL, anchored(SRC, RETRY, '      throw e;\n', 'the guard without its retry (a child)'), 'no-retry-child');
  const red = asked('(RED) the copy without the retry', () => child(noRetry));
  ok(!red.formed && red.lost.length === ASKS && red.lost.every((x) => x.code !== 0 && /EMFILE: too many open files/.test(x.err)), `RED (the copy without the retry): the same child ENDS at the timer's first load, every one of ${ASKS} asks — exit ${red.lost.map((x) => x.code).join(', ')}, «${emfileOf(red)}»`, red.err.slice(-300));
  // THE IDEMPOTENT TAKE in a real child, and its red MADE CERTAIN BY CONSTRUCTION (主开发 r15107). At a table still full the red copy had
  // THREE ends: the inner take opens the one free slot and the outer one fails (unarmed); both open (a second handle); or, by a slot the
  // runtime held for a moment, the inner fails and the outer opens — armed with ONE handle, the cure's own picture (read red so on a
  // loaded machine). With the room above both takes open: the module itself ends with the reserve alone, the unchecked copy always with
  // TWO handles on the null device
  const unchecked = M.write(REL, anchored(SRC, IDEM, '', 'the unchecked take (a child)'), 'unchecked-take-child');
  const roomy = asked('the guard with room after the rescue', () => child(path.join(REPO, REL), 'room')), un = asked('(RED) the unchecked take', () => child(unchecked, 'room'));
  formedOr(roomy, legChild(roomy).pass, `② with room for a second handle after the rescue the guard still holds THE RESERVE ALONE — ${legChild(roomy).said}`);
  formedOr(un, un.code === 0 && !!un.out && !!un.out.state && un.out.state.armed === true && un.out.nulls === 2, `RED (the unchecked take): the same child, its rescue formed, ends with a SECOND handle — ${legChild(un).said}`);
}

// ── ③ THE INSTRUMENTS: a hold inside a guarded load names the load's caller ──
console.log('③ the instruments pass the guard: a hold inside a guarded load names the load\'s caller');
const HUB = path.join(ROOT, 'hub');
fs.mkdirSync(path.join(HUB, 'src'), { recursive: true });
fs.writeFileSync(path.join(HUB, 'src', 'module-guard.js'), SRC);   // the guard's own text, in a hub of the suite's own
fs.writeFileSync(path.join(HUB, 'src', 'hold-caller.js'), "'use strict';\nmodule.exports = function holdCaller() { return require('./hold-body.js'); };\n");
// the body reads the frames ABOVE itself (the loader's, the guard's, the caller's) — what a sample taken in the loader's own work reads
fs.writeFileSync(path.join(HUB, 'src', 'hold-body.js'), `'use strict';
const prep = Error.prepareStackTrace, lim = Error.stackTraceLimit; let cs = [], text = '';
try { Error.stackTraceLimit = 40; Error.prepareStackTrace = (_, c) => c; const o = {}; Error.captureStackTrace(o); cs = o.stack; Error.prepareStackTrace = prep; text = new Error().stack; }
finally { Error.prepareStackTrace = prep; Error.stackTraceLimit = lim; }
const raw = cs.slice(1).map((c) => ({ fn: c.getFunctionName() || '', file: String(c.getFileName() || ''), line: c.getLineNumber() || 0, encl: 0, evalish: !!(c.isEval && c.isEval()) }));
const lines = String(text).split('\\n');
module.exports = { raw, stack: ['Error', ...lines.slice(2)].join('\\n') };
`);
let seen = null;
{
  const HG = require(path.join(HUB, 'src', 'module-guard.js'));
  const g = HG.install({ log: () => {} });
  try { seen = require(path.join(HUB, 'src', 'hold-caller.js'))(); } finally { if (g) g.uninstall(); }
}
const LH_REL = 'src/loop-hold.js', LB_REL = 'src/server/loop-blame.js', BT_REL = 'src/server/boot-trace.js';
const LH_SRC = fs.readFileSync(path.join(REPO, LH_REL), 'utf8'), LB_SRC = fs.readFileSync(path.join(REPO, LB_REL), 'utf8'), BT_SRC = fs.readFileSync(path.join(REPO, BT_REL), 'utf8');
const LH_LIST = "const INSTRUMENT_FILES = Object.freeze(['src/server/loop-blame.js', 'src/server/sync-fs-witness.js', 'src/run-reads.js', 'src/module-guard.js']);\n";
const LB_SKIP = "    if (m[1].endsWith(path.sep + path.join('src', 'module-guard.js'))) continue;";
const BT_SKIP = "!f.includes('boot-trace.js') && !f.includes('run-reads.js') && !f.endsWith(GUARD_TAIL)";
const BT_FOLD = "!u.endsWith('boot-trace.js') && !u.endsWith(GUARD_TAIL)) k = ix(";
const holdOf = (LH) => { const fr = LH.instrumentTrim(seen.raw, HUB).map((x) => LH.frameOf(x, HUB)); const rf = LH.repoFrame(fr); return rf ? `${rf.file}:${rf.line}` : '(no frame of ours)'; };
const callerOfLB = (LB) => LB.callerOf(seen.stack, HUB) || '(none)';
{
  const LH = require(path.join(REPO, LH_REL)), LB = require(path.join(REPO, LB_REL));
  const h = holdOf(LH), c = callerOfLB(LB);
  ok(!!seen && /^src\/hold-caller\.js:\d+$/.test(h), `③ the hold reading names the load's caller, never the guard — «${h}»`, seen && seen.raw.slice(0, 12).map((x) => `${x.file}:${x.line}`));
  const LHred = M.load(LH_REL, anchored(LH_SRC, LH_LIST, LH_LIST.replace(", 'src/module-guard.js'", ''), 'the hold reading without the guard among its instrument files'), 'lh-no-guard');
  ok(/^src\/module-guard\.js:\d+$/.test(holdOf(LHred)), `RED (the hold reading without the guard among its instrument files): it names «${holdOf(LHred)}»`);
  ok(/^src\/hold-caller\.js:\d+ holdCaller$/.test(c), `③ the slow-call reading names the load's caller — «${c}»`, seen && seen.stack.split('\n').slice(0, 12));
  const LBred = M.load(LB_REL, anchored(LB_SRC, LB_SKIP, '    if (false) continue;', 'the slow-call reading without the guard among its skipped files'), 'lb-no-guard');
  ok(/^src\/module-guard\.js:\d+/.test(callerOfLB(LBred)), `RED (the slow-call reading without the guard skipped): it names «${callerOfLB(LBred)}»`);
  // r13724 (2): THE SKIP IS EXACT — by the path's end (the folder and the file); a file whose NAME only ends so is a caller like any other
  const near = (LBx) => LBx.callerOf(`Error\n    at near (${HUB}/src/server/x-module-guard.js:3:1)\n    at holdCaller (${HUB}/src/hold-caller.js:2:5)`, HUB) || '(none)';
  ok(near(LB) === 'src/server/x-module-guard.js:3 near', `③ the skip is exact: a file whose name only ends in module-guard.js is a caller — «${near(LB)}»`);
  const LBloose = M.load(LB_REL, anchored(LB_SRC, LB_SKIP, "    if (l.includes('module-guard.js')) continue;", 'the skip by a bare substring of the name'), 'lb-loose');
  ok(near(LBloose) !== 'src/server/x-module-guard.js:3 near', `RED (the skip by a bare substring of the name): it passes that caller too — «${near(LBloose)}»`);
}
// the boot trace's site: its root is the tree's own, so the REAL guard stands under a load made here; the body makes one wrapped call
const BODY2 = path.join(ROOT, 'boot-body.js');
fs.writeFileSync(BODY2, "'use strict';\nrequire('fs').statSync(__filename);\nmodule.exports = 1;\n");
const siteOf = (BT) => {
  const ops = []; const undo = BT.wrapSync({ ops, now: () => 0 });
  const g = MG.install({ log: () => {} });
  try { require(BODY2); } finally { if (g) g.uninstall(); undo(); delete require.cache[BODY2]; }
  const op = ops.find((o) => o.op === 'fs.statSync' && String(o.site).includes('boot-body.js'));
  return op ? String(op.site).split(' /')[0] : '(no op)';
};
{
  const BT = require(path.join(REPO, BT_REL));
  const s = siteOf(BT);
  ok(s !== '(no op)' && !/\(src\/module-guard\.js:\d+/.test(s), `③ the boot trace's site of a call made inside a guarded load is the load's caller — «${s}»`);
  const BTred = M.load(BT_REL, anchored(BT_SRC, BT_SKIP, BT_SKIP.replace(' && !f.endsWith(GUARD_TAIL)', ''), 'the boot trace without the guard among its skipped files'), 'bt-no-guard');
  const r = siteOf(BTred);
  ok(/\(src\/module-guard\.js:\d+/.test(r), `RED (the boot trace without the guard skipped): its site is «${r}»`);
}

// r13724 (1): THE BOOT TRACE's CPU SAMPLER folds a sample to its first frame under the tree — a hand-built profile (a runtime leaf,
// the guard's frame, a caller) through a stand-in session: the fold names the caller; its red the fold without the skip
const foldOf = (BTx) => {
  const PROF = { nodes: [
    { id: 1, callFrame: { functionName: '(root)', url: '', lineNumber: -1 }, children: [2] },
    { id: 2, callFrame: { functionName: 'bootStep', url: 'file://' + path.join(REPO, 'server.js'), lineNumber: 41 }, children: [3] },
    { id: 3, callFrame: { functionName: 'guardedLoad', url: 'file://' + path.join(REPO, REL), lineNumber: 57 }, children: [4] },
    { id: 4, callFrame: { functionName: 'compileFunction', url: 'node:internal/modules/cjs/loader', lineNumber: 9 }, children: [] }],
    startTime: 0, samples: [4, 4, 4], timeDeltas: [1000, 1000, 1000] };
  const stand = { post(m, q, cb) { cb(null, m === 'Profiler.stop' ? { profile: PROF } : {}); }, disconnect() { } };
  const s = BTx.cpuSampler({ now: () => 0, session: stand });
  s.drain(false);
  const top = s.sitesIn({ at: -1e15, ms: 2e15 }, 3);
  s.stop();
  return top.map((x) => x.what).join(' | ') || '(none)';
};
{
  const BT = require(path.join(REPO, BT_REL));
  const f = foldOf(BT);
  ok(f === 'cpu bootStep (server.js:42)', `③ the boot trace's CPU sampler folds a sample in the loader under the guard to the load's caller — «${f}»`);
  const BTfold = M.load(BT_REL, anchored(BT_SRC, BT_FOLD, BT_FOLD.replace(' && !u.endsWith(GUARD_TAIL)', ''), 'the fold without the guard skipped'), 'bt-fold-no-guard');
  ok(/guardedLoad \(src\/module-guard\.js:58\)/.test(foldOf(BTfold)), `RED (the fold without the guard skipped): it folds to «${foldOf(BTfold)}»`);
}

// ── ④ THE PIN ──
console.log('④ the pin: server.js\'s lines one and two are runtime-boot and the guard, exactly');
const BOOT = "require('./src/server/runtime-boot.js').boot({ rootDir: __dirname });";
const GUARD = "require('./src/module-guard.js').install();";
const pin = (text) => { const L = text.split('\n'); return L[0].startsWith(BOOT) && L[1].startsWith(GUARD); };
const SV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
ok(pin(SV), `④ server.js: line one runtime-boot, line two the guard — ${JSON.stringify(SV.split('\n').slice(0, 2).map((l) => l.slice(0, l.indexOf(')') + 1)))}`);
{
  const gl = SV.split('\n')[1];
  const moved = anchored(anchored(SV, gl + '\n', '', 'the guard line out'), "const express = require('express');\n", "const express = require('express');\n" + gl + '\n', 'the guard below express');
  ok(!pin(moved), `RED (a copy with the guard below another load): the pin reads it red — ${JSON.stringify(moved.split('\n').slice(0, 2).map((l) => l.slice(0, 60)))}`);
  const above = anchored(SV, gl + '\n', "  require('./src/server/late-step.js');\n" + gl + '\n', 'a load with an indent above the guard');
  ok(!pin(above), `RED (a copy with an indented load on line two, the guard on line three): the pin reads it red — ${JSON.stringify(above.split('\n').slice(0, 3).map((l) => l.slice(0, 60)))}`);
}

report();
