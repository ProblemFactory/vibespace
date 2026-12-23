// scripts/lib/held-ends.mjs — A SUITE ENDS WHAT IT HOLDS, AND AN END THAT WAS NOT SENT IS A RED OF ITS OWN (B-a2fc, 主开发 r15612).
// scripts/lib/ends-by-identity.mjs signals nothing it cannot prove, and says so in its ANSWER: a suite that drops the answer leaves
// the process behind and reads green. This is the one place that reads it; eighteen suites carried their own copy of endHeld and four
// their own copy of endOwn (they come here when a unit next opens them).
//   const { endHeld, endOwn, endKnown, endLed } = heldEnds((name, answer) => ok(false, name, answer));
//     the suite hands ITS OWN check, in its own order of arguments; it is called only for an end that was not sent, so a green
//     run's count of checks is what it was
//   · endHeld(record, what, signal)   — a GROUP, by the record holdGroup gave in the spawn's own run (spawned detached)
//   · endOwn(child, what, signal)     — one child this suite spawned and still holds, by its handle; one whose exit is in needs no
//                                       end and is no red
//   · endKnown(identity, what, signal) — a process this suite did not spawn itself, by its number AND its start; one that is gone, or
//                                       whose number another process carries now, needs no end and is no red
//   · endLed(identity, what, by)      — a process this suite did not spawn itself AND what it leads: its group ('pgid') or its session
//                                       ('sid'). Listed only while the leader is still the recorded one (a number that came back may lead
//                                       another's), the leader ends FIRST, then each member by its own identity; a cut listing is said
//   · stopAgent(root, signal)         — a device agent this suite had started, by the birth record the agent itself wrote under that root
//                                       (<root>/state/agentd.birth), never by a number in its lock file; no record is a red. What was read
//                                       goes into `agents`, [[identity, what], …]: the list endRest takes at the suite's end
// Each returns the answer it read (endLed: the leader's). SIGKILL where no signal is named (stopAgent: SIGTERM).
//   · await endRest([[held, what], …]) — a scene's or a suite's END (r16009): each a child's handle or an identity; what still runs is said by
//                                       name, ended and read again → { ok, held, stood, left }, for one row of the suite's own check. LEFT
//                                       is what runs on OR could not be proved over: a birth with no start is never signalled, and never read as over
//   · an end not sent while the process is already LEAVING (its exit listeners run) sets the exit code too (r16241): the suite's count is printed by then
// armEnds(end) — the suite's synchronous end on EVERY road out: the last line, a throw, a stop from outside (SIGTERM, SIGINT, SIGHUP: 130)
// A SHELL STAND-IN WRITES ITS OWN BIRTH (B-a2fc, r16009): a number alone, written to a file, may be another process's by the time it is read.
//   `${shBirth('"$F"')}; exec sleep 60`   sh text: «<pid> <start>» appended to that file, before the exec that keeps both
//   (a NODE stand-in: scripts/lib/suite-births.mjs, `born(process.pid, what)`)
//   birthsIn(file)                        → [{ pid, starttime }], one a line (none: no such file). Where the machine gave no start the
//                                           line says «-», the start is null, and endKnown signals nothing and is red
//   loggedBirths(file)                    → the same from a stand-in's own log, one JSON object a line with its `pid` and `start`. A line that cannot
//                                           be read is a birth with no number: nobody is signalled for it, and the end that meets it is red
//   recordedBirths(file, { keeper: what, child: what })   → [[birth, what], …] from a record of the product's (r16427): the same law. A keeper writes
//                                           its record in place: read in that instant it is cut short, a red, and nobody is ended by it
// Test: scripts/test-pid-identity.mjs (every unsent end red by name; the control: a copy that keeps the answer to itself).
import fs from 'node:fs';
import path from 'node:path';
import { PI, agentBirth, endGroup, endChild, endId } from './ends-by-identity.mjs';

/** `into`: the file as a word of the shell text, quoted by the caller. No program is started, no argument of the text is touched */
export const shBirth = (into) => `{ read -r vsb < /proc/$$/stat && ( set -- \${vsb##*) }; echo "$$ \${20}" ) || echo "$$ -"; } >> ${into} 2>/dev/null`;
export function birthsIn(file) {
  let t = ''; try { t = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  return t.split('\n').slice(0, -1).map((l) => l.split(' ')).filter(([p]) => Number(p) > 1).map(([p, s]) => ({ pid: Number(p), starttime: Number(s) > 0 ? Number(s) : null }));   // what follows the last line end is not whole yet
}

/** 主开发 r16406: line by line. One line that did not parse used to empty the whole list, and a suite's last row then read green over what it left */
export function loggedBirths(file) {
  let t = ''; try { t = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  return t.split('\n').slice(0, -1).filter(Boolean).map((l) => {   // what follows the last line end is not whole yet
    try { const b = JSON.parse(l); if (b && Number.isInteger(b.pid)) return { pid: b.pid, starttime: b.starttime ?? b.start ?? null }; } catch { }
    return { pid: null, starttime: null, line: l.slice(0, 160) };
  });
}

/** 主开发 r16427: what a record of the product's names by number, start and boot (a keeper's own, a wrapper's side file). `who`: the prefix of its fields → what
 *  it is, {keeper: 'the keeper', child: 'its agent'} → [[birth, what], …]. No record: none. One that cannot be read is a birth with no number */
export function recordedBirths(file, who) {
  let m; try { m = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return e.code === 'ENOENT' ? [] : [[{ pid: null, starttime: null, record: true, line: `${path.basename(file)}: ${e.message}` }, 'what a record names']]; }
  return Object.entries(who).filter(([p]) => Number(m && m[`${p}Pid`]) > 1).map(([p, what]) => [PI.identityFromToken(Number(m[`${p}Pid`]), String(m[`${p}Start`] || ''), String(m[`${p}Boot`] || m.bootId || '')), what]);
}

/** An exit listener alone never runs when a signal ends the process, and the runner stops a suite by one: here a signal exits, and the exit
 *  runs `end` (B-a2fc, 主开发 r16241). `end` is synchronous; scratch.mjs removes its folders after every other exit listener */
export function armEnds(end) {
  process.on('exit', end);
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => process.exit(130));
}
let leaving = false;
process.prependListener('exit', () => { leaving = true; });

/** a child this process holds (its handle), or an identity (a birth): is it over, by what each can prove */
const isChild = (x) => typeof x.kill === 'function';
const unread = (x) => `${x.record ? 'a record' : 'a line of its log'} that cannot be read: «${x.line}»`;
const overOf = (x) => (isChild(x) ? !Number.isInteger(x.pid) || x.exitCode !== null || x.signalCode !== null : ['gone', 'pid-recycled', 'zombie'].includes(PI.judge(x).verdict));

export function heldEnds(red) {
  if (typeof red !== 'function') throw new TypeError(`heldEnds(red): the suite's own check is a ${typeof red}, not a function (name, answer) — an unsent end would have nowhere to be said`);
  const unsent = (signal, whom, r) => { if (leaving && !process.exitCode) process.exitCode = 1; red(`END NOT SENT: ${signal} to ${whom} — ${r.why}`, r); return r; };
  const endKnown = (id, what, signal = 'SIGKILL') => { const r = endId(id, signal); return r.ok || r.why === 'gone' || r.why === 'pid-recycled' ? r : unsent(signal, `${what} (${id && (id.line ? unread(id) : id.pid)})`, r); };
  const agents = [];
  return {
    agents,
    stopAgent(root, signal = 'SIGTERM') {
      const id = agentBirth(path.join(String(root), 'state')), what = `the agent under ${path.basename(String(root))}`;
      if (id) agents.push([id, what]);
      return endKnown(id, what, signal);
    },
    endHeld(rec, what, signal = 'SIGKILL') { const r = endGroup(rec, signal); return r.ok ? r : unsent(signal, `the group of ${what}`, r); },
    endOwn(child, what, signal = 'SIGKILL') {
      if (!child) return unsent(signal, what, { ok: false, why: 'no handle' });
      const r = endChild(child, signal), over = child.exitCode !== null || child.signalCode !== null;
      return r.ok || over ? r : unsent(signal, `${what} (${child.pid}, its exit is not in)`, r);
    },
    endKnown,
    async endRest(held, { ms = 3000 } = {}) {
      const all = held.filter(([x]) => x), stood = all.filter(([x]) => !overOf(x)), nameOf = ([x, what]) => x.line ? `${what}, ${unread(x)}` : `${what}, pid ${x.pid}${!isChild(x) && x.starttime == null ? ' (born with no start: not signalled)' : ''}`;
      if (stood.length) console.log(`  · still running at the end, ended there: ${stood.map(nameOf).join(' · ')}`);
      for (const [x] of stood) { if (isChild(x)) endChild(x); else endId(x); }
      let left = stood; const end = Date.now() + ms;
      while ((left = left.filter(([x]) => !overOf(x))).length && Date.now() < end) await new Promise((r) => setTimeout(r, 20));
      return { ok: left.length === 0, held: all.length, stood: stood.map(nameOf), left: left.map(nameOf) };
    },
    endLed(id, what, by = 'pgid') {
      const led = PI.judge(id).verdict === 'same' ? PI.membersOf({ [by]: Number(id.pid) }) : [];
      const r = endKnown(id, what);
      for (const m of led) if (m.pid !== Number(id.pid)) endKnown(m, `a process beside ${what}`);
      if (led.scan && led.scan.cut) process.stderr.write(`  endLed: the listing of what ${what} leads was CUT (a crowded machine) — what it did not name was not signalled\n`);
      return r;
    },
  };
}
