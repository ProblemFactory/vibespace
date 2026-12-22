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
// Each returns the answer it read (endLed: the leader's). SIGKILL where no signal is named.
// Test: scripts/test-pid-identity.mjs (every unsent end red by name; the control: a copy that keeps the answer to itself).
import { PI, endGroup, endChild, endId } from './ends-by-identity.mjs';

export function heldEnds(red) {
  if (typeof red !== 'function') throw new TypeError(`heldEnds(red): the suite's own check is a ${typeof red}, not a function (name, answer) — an unsent end would have nowhere to be said`);
  const unsent = (signal, whom, r) => { red(`END NOT SENT: ${signal} to ${whom} — ${r.why}`, r); return r; };
  const endKnown = (id, what, signal = 'SIGKILL') => { const r = endId(id, signal); return r.ok || r.why === 'gone' || r.why === 'pid-recycled' ? r : unsent(signal, `${what} (${id && id.pid})`, r); };
  return {
    endHeld(rec, what, signal = 'SIGKILL') { const r = endGroup(rec, signal); return r.ok ? r : unsent(signal, `the group of ${what}`, r); },
    endOwn(child, what, signal = 'SIGKILL') {
      if (!child) return unsent(signal, what, { ok: false, why: 'no handle' });
      const r = endChild(child, signal), over = child.exitCode !== null || child.signalCode !== null;
      return r.ok || over ? r : unsent(signal, `${what} (${child.pid}, its exit is not in)`, r);
    },
    endKnown,
    endLed(id, what, by = 'pgid') {
      const led = PI.judge(id).verdict === 'same' ? PI.membersOf({ [by]: Number(id.pid) }) : [];
      const r = endKnown(id, what);
      for (const m of led) if (m.pid !== Number(id.pid)) endKnown(m, `a process beside ${what}`);
      if (led.scan && led.scan.cut) process.stderr.write(`  endLed: the listing of what ${what} leads was CUT (a crowded machine) — what it did not name was not signalled\n`);
      return r;
    },
  };
}
