// scripts/lib/suite-births.mjs — WHAT A SUITE'S STAND-IN PROGRAMS START, EACH BY ITS OWN BIRTH, AND ITS END (row B-a2fc, 主开发 r16016;
// the form of record 4802, test-browser-keeper-launch, in one place).
// A stand-in program (a fake agent-browser, its daemon) starts processes no handle of the suite holds. The suite used to find them in the
// stand-in's own log, by NUMBER alone, and a leg that emptied that log forgot them. Here whoever starts one writes its birth, pid AND
// start, right after the start, into <root>/births.log, which nothing empties; at each leg's and each section's end what still runs is
// ended by that identity and read again. ONE THAT STAYS IS A RED BY ITS NAME; a birth with no start is NEVER signalled and is a red too,
// and so is a line that cannot be read (an append cut short with another behind it): it is passed over, the births around it count.
//   const BORN = suiteBirths(ROOT, ok);        ok(condition, name, detail): the suite's own check
//   `${BORN.src}` in a stand-in's text, first  born(pid, what) right after each spawn; signalBorn(pid, signal) → was it sent
//   BORN.end(pid, 'its browser', 'SIGTERM')    a process a leg ends itself, by the birth written under that number; not sent = a red
//   BORN.legEnd('the leg')                     silent while all is over → { stood, left, noStart }
//   BORN.sceneEnd('① the start')               a section's end, one check; { last: true } takes the suite's own children too, each with what it
//                                              started, read while it still runs (a display a hub opened in a session of its own). Where nothing
//                                              was started so far (a suite that skipped its whole body) there is no row, only a line
//   BORN.arm(cleanup)                          the same end on every other road out: a throw, an exit, SIGINT / SIGTERM / SIGHUP. There the
//                                              suite's own children (a hub) end with it, and the births are read again after them: a hub that
//                                              calls the stand-in while it ends leaves nobody. One that stays reddens the exit. A suite's
//                                              own cleanup runs after it, over what is left
// NOT SEEN: a program ended between its spawn and the line after it (its child wrote no birth; the scratch folder's own end names it); on
// the way out, a stand-in PROGRAM a hub starts while it ends, if its birth is written later than one wait of `lateMs` (400 ms) after the end;
// what a hub opened and wrote no birth of, where that hub was over before the last row (a tree is read under a child that still runs).
// THE SUITE ITSELF ENDED HARD (SIGKILL): no road here runs and nothing reads the births; what its stand-ins started stays for the gate's
// reaper, which goes by the scratch folder's name. A MACHINE WITH NO PROCESS FILE SYSTEM: no birth has a start in ticks, so each is a red
// and none is ended.
// Test: scripts/test-pid-identity-procs.mjs (a real stand-in: ended; another start, no start, an end not sent, one that stays).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { endId, idOf, graceOnRoad } from './ends-by-identity.mjs';
import { createHeld, endHeld, childrenOf, armSignalEnd } from './keeper-record-ends.mjs';

const PROC_IDENTITY = createRequire(import.meta.url).resolve('../../src/proc-identity.js');
/** one line → its birth. One that cannot be read is a birth with no start by the name of what stands in it: nobody is signalled for it, and
 *  the leg that meets it is red (主开发 r16325) */
const birthOf = (l) => { try { const b = JSON.parse(l); if (b && typeof b === 'object') return b; } catch { } return { pid: null, what: `a line of the births that cannot be read («${l.slice(0, 160)}»)` }; };
/** each append is a line end, one birth and a line end; what follows the last line end is not whole yet */
const wholeLines = (file) => { let t = ''; try { t = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; } return t.split('\n').slice(0, -1).filter(Boolean).map(birthOf); };

/** the part a stand-in program loads, written once into the suite's own folder: born writes a birth and signalBorn signals the LAST one
 *  written under that number, by the product's one verdict (src/proc-identity.js) — a number with no birth, or no start, is never signalled */
const programSrc = (file) => `const fs = require('fs'), PI = require(${JSON.stringify(PROC_IDENTITY)}), FILE = ${JSON.stringify(file)};
// each birth opens a line of its own: behind one cut short (a full disk) it would be the rest of that line, and lost with it
exports.born = (pid, what) => { fs.appendFileSync(FILE, '\\n' + JSON.stringify({ what, ...(PI.identityOf(pid) || { pid }) }) + '\\n'); };
exports.signalBorn = (pid, signal = 'SIGKILL') => {
  let t = ''; try { t = fs.readFileSync(FILE, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }   // no birth was written yet: nobody stands under that number
  const b = t.split('\\n').slice(0, -1).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((x) => x && x.pid === Number(pid)).pop();
  return !!b && b.starttime != null && PI.signalIdentity(b, signal).ok === true;
};
`;

export function suiteBirths(root, check, { lateMs = 400 } = {}) {
  if (typeof check !== 'function') throw new TypeError(`suiteBirths(root, check): the suite's own check is a ${typeof check}, not a function (condition, name, detail)`);
  const file = path.join(root, 'births.log'), mod = JSON.stringify(path.join(root, 'births.cjs'));
  fs.writeFileSync(path.join(root, 'births.cjs'), programSrc(file));
  const held = createHeld();
  let read = 0, legs = 0, noStart = [];
  const ever = new Set(), note = () => { for (const h of held.ids.values()) ever.add(`${h.pid} ${h.starttime}`); };   // every process held so far, each once: one that ended is listed again until it is reaped
  const add = (id, what, scene) => { held.add(id, what, scene); note(); };
  const nameOf = (id) => `${id.kind}, pid ${id.pid} (${id.from})`;
  /** the births written since the last read, held; and what runs under each, read while it lives */
  const hold = (scene) => {
    const all = wholeLines(file), fresh = all.slice(read), whole = fresh.filter((b) => b.starttime != null);
    noStart.push(...fresh.filter((b) => b.starttime == null).map((b) => ({ pid: b.pid, what: b.what })));
    for (const b of whole) add(b, b.what, scene);
    for (const b of whole) held.addTree({ pid: b.pid, starttime: b.starttime }, b.what, scene);   // after every birth: a child that has its own keeps its own name
    note(); read = all.length;
  };
  const endNow = (scene, { children = false } = {}) => {
    hold(scene);
    // each child WITH its tree, read before anyone is ended: what a hub started in a session of its own (a real display, 主开发 r16242) loses its one
    // tie to the run the moment the hub is over, and nothing names it after that
    if (children) for (const id of childrenOf(process.pid).map(idOf)) { add(id, 'a child of this suite that wrote no birth', scene); if (id) held.addTree(id, 'a child of this suite', scene); }
    note();
    const stood = held.standing(); endHeld(held); const left = held.standing();
    for (const pid of [...held.ids.keys()]) if (!left.some((x) => x.pid === pid)) held.ids.delete(pid);   // over: its number is nobody's here any more
    const r = { stood, left, noStart }; noStart = [];
    return r;
  };
  /** waits until a birth is written that was not read yet, `lateMs` at most (on a signal's road what its deadline leaves) → one was */
  const bornLate = () => { const until = Date.now() + graceOnRoad(lateMs), more = () => wholeLines(file).length > read; while (!more() && Date.now() < until) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); return more(); };
  const clean = (r) => r.left.length === 0 && r.noStart.length === 0;
  const said = (r) => ({ left: r.left.map(nameOf), noStart: r.noStart });
  const api = {
    file, src: `const { born, signalBorn } = require(${mod});`,   // loaded at the stand-in's FIRST line: where the folder is gone already it dies before it starts anything
    /** one process the suite starts itself, held like a birth: a leg's end takes it too. Handed with no start to read: said there by name */
    add(pid, what, scene = 'started by the suite') { const id = idOf(pid); if (id && id.starttime != null) add(id, what, scene); else noStart.push({ pid: Number(pid) || null, what }); },
    end(pid, what, signal = 'SIGKILL') {
      const b = wholeLines(file).filter((x) => x.pid === Number(pid)).pop();
      const r = !b ? { ok: false, why: 'no birth under that number' } : b.starttime == null ? { ok: false, why: 'its birth has no start' } : endId(b, signal);
      if (!r.ok) check(false, `END NOT SENT: ${signal} to ${what} (${pid}) — ${r.why}`, r);
      return r;
    },
    legEnd(leg) { legs++; const r = endNow(leg); if (!clean(r)) check(false, `the end of the leg «${leg}»: something it started runs on, or was born with no start`, said(r)); return r; },
    sceneEnd(scene, { last = false } = {}) {
      const r = endNow(scene, { children: last });
      if (!ever.size && !legs && clean(r)) { console.log(`  · the end of «${scene}»: nothing was started so far, so nothing is judged`); return r; }
      if (r.stood.length) console.log(`  · still running at the end of «${scene}», ended there by its identity: ${r.stood.map(nameOf).join(' · ')}`);
      check(clean(r), `the end of «${scene}»: nothing ${last ? 'this suite' : 'its stand-ins'} started runs on (${ever.size} held so far by pid and start, ${legs} legs ended)`, said(r));
      return r;
    },
    /** a road cut short: what the stand-ins started AND this suite's own children, then the births once more — a child that was ending may
     *  have called a stand-in meanwhile — until a reading finds nobody new. Where something was ended, ONE wait of `lateMs` at most comes
     *  before the last word: a stand-in program such a child started is in no tree and has yet to write its birth. Five readings at most.
     *  → { ok, line } */
    endAll() {
      let r = null, before = [], ended = false, waited = false; const bare = [];
      try {
        for (let i = 0; i < 5; i++) {
          r = endNow('a run cut short', { children: true }); bare.push(...r.noStart);
          ended = ended || r.stood.length > r.left.length;
          if (r.stood.every((x) => before.some((y) => y.pid === x.pid && y.starttime === x.starttime))) {   // nobody stood, or only what stayed the last time
            if (!ended || waited) break;
            waited = true; if (!bornLate()) break;
          }
          before = r.left;
        }
      } catch (e) { endHeld(held); return { ok: false, line: `the births could not be read (${e && e.message}); what was held before is ended` }; }
      return { ok: r.left.length === 0 && bare.length === 0, line: `${ever.size} held; still running: ${r.left.map(nameOf).join(' · ') || 'none'}${bare.length ? `; born with no start, not signalled: ${bare.map((b) => `${b.what}${b.pid ? `, pid ${b.pid}` : ''}`).join(' · ')}` : ''}` };
    },
    arm(cleanup = () => { }) {
      process.on('exit', () => {
        let r = { ok: false, line: 'the end itself threw' };
        try { r = api.endAll(); } finally { cleanup(); }
        if (r.ok) return;
        console.log(`  ✗ the end on the way out: ${r.line}`); if (!process.exitCode) process.exitCode = 1;   // the suite's count is printed by then: the exit says it
      });
      armSignalEnd(api.endAll);
    },
  };
  return api;
}
