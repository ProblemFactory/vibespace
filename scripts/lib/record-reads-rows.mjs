// scripts/lib/record-reads-rows.mjs — THE ROWS OF THE MEASURED CENSUS, RUN AND JUDGED (B-54e3, 主开发 r15970 (3); test-record-reads and
// test-look-reads; the world is record-reads-world.mjs, the numbers record-reads-table.json).
//
//   · A ROW = one step of the hub (a record that reaches it, a look before a turn nobody typed) on a hub of its own with one conversation:
//     what it costs depends on no other row.
//   · THE TABLE = what each step was measured to ask of a disk on the loop: the files read and written, how often, in its own run, in what it
//     left running, and in the timers it armed, each brought to its time once; the doors it acted through; those timers by name, and what they
//     arm in their turn. THE TABLE IS THE RUN, BOTH WAYS: a place, a count, a door or a timer the table has not is red, and so is one it has
//     too many (a room left open is a room for the read to come back). `stamps` (the fields a step left on the conversation) are told alone.
//   · A ROW THAT MEASURED OTHERWISE PRINTS ITS LINE («TABLE …»; a row no longer measured prints it with null): the table is written from a
//     run's log by record-reads-paste.mjs, never typed, and the red says so (HOW).
//   · EVERY TIMER THAT IS ARMED IN THESE WORLDS comes to its time in some row (one that armed it, or a row of the timers that stand), or is a
//     line of UNFIRED with why; EVERY NAME of the hub's wiring that the world has not is a line of MISSING with why (test-reads-askers).
import fs from 'node:fs';
import path from 'node:path';
import { REPO, FAR, makeHub, quietly, quiet, settle, converse, measure, endHub, stood, armed, writerCame } from './record-reads-world.mjs';

const TABLE = path.join(REPO, 'scripts/lib/record-reads-table.json');
/** what one who does not know this suite does with its red */
export const HOW = 'if your change is meant to move them, keep this run\'s log and run: node scripts/lib/record-reads-paste.mjs <the log> — it writes them into scripts/lib/record-reads-table.json; commit that file with your change, and say in one sentence what moved and why. If it is not, a line of your change reads a disk on the hub\'s loop: the rows above say which file, the ASKED lines below by which road';
export const tableOf = (part) => JSON.parse(fs.readFileSync(TABLE, 'utf8'))[part] || {};
const SLOW_ROW_MS = 300;   // told, never judged
const PHASES = [['run', 'in its run'], ['after', 'in what it left running'], ['later', 'in the timers it armed']];
const LISTS = [['doors', 'a door it had not', 'a door it takes no more'], ['owes', 'a timer it had not', 'a timer it arms no more'], ['then', 'a timer behind its timers it had not', 'a timer behind its timers no more']];

/** a timer a step arms that is not brought to its time there: name → why */
export const NOT_FIRED = Object.freeze({});
/** a timer armed in these worlds that comes to its time in no row: name → why */
export const UNFIRED = Object.freeze({
  'a beat of 60 s, _handToWriter [user-todos]': 'holds the process while a write of the list is owed at a stop, and does nothing',
  'a timer of 1 s, enter [window-standing]': 'the bound of a wait, taken off by the answer it waits for: which conversation a window goes on with; one that is nobody\'s still by then is told to the pages, by the list that every change of it sends',
  'a timer of 1.3 s, startSubagentWatcher [claude-stream-json]': 'a later try of a chain whose first is brought: the same search for a helper\'s transcript, a second later',
  'a timer of 10 s, (a callback) [run-reads]': 'the bound of a wait, taken off by the answer it waits for: a round\'s reads off the loop; the round goes on without what did not answer',
  'a timer of 10 s, (a callback) [session-stdout]': 'the bound of a wait, taken off by the answer it waits for: the read before a patch of the conversation\'s record; the patch is dropped, and asked again by its own tries',
  'a timer of 10 s, (a callback) [subagent-transcript]': 'the bound of a wait, taken off by the answer it waits for: a search for a helper\'s transcript',
  'a timer of 10 s, (a callback) [usage-estimator]': 'the bound of a wait, taken off by the answer it waits for: one call of the read of an account\'s past readings; past it that read has failed, and is asked anew',
  'a timer of 10 s, (a callback) [usage-history]': 'the bound of a wait, taken off by the answer it waits for: the ledger\'s first load',
  'a timer of 10 s, append [usage-ledger-dedup]': 'the word of a slow disk, taken off when the append ends: one line in the journal, and it reads nothing',
  'a timer of 10 s, schedule [spend-guard]': 'the bound of a wait, taken off by the answer it waits for: the spend record\'s own write, which a continue is held for; past it the person is told',
  'a timer of 10.05 s, maybePoolAutoSwitchForPool [usage-pool-engine]': 'the pool\'s pass asked again once its ten seconds are over: what a pass reads is the list\'s own table (test-pool-pass-reads)',
  'a timer of 2 s, (a callback) [usage-cache-folder]': 'the bound of a wait, taken off by the answer it waits for: a look of the readings\' folder; it is told as held',
  'a timer of 2.5 s, left [usage-pool-engine]': 'the pace between two continues offered: it lets the next one ask, whose gate has its rows',
  'a timer of 30 s, (a callback) [store-writer]': 'the bound of a wait, taken off by the answer it waits for: a write that is asked to be on the disk; the asker is told that it is not yet',
  'a timer of 30 s, (a callback) [usage-pool-engine]': 'the bound of a wait, taken off by the answer it waits for: a move of a pool\'s link, for which a continue nobody pressed is held; past it that continue is looked at again, and nothing is spent',
  'a timer of 30 s, _primePairs [usage-estimator]': 'the watch over the first sweep of what the past readings cost, taken off when their files are read: one line in the journal, or the sweep is dropped and asked anew; it reads nothing',
  'a timer of 5 s, (a callback) [usage-cache-folder]': 'the bound of a wait, taken off by the answer it waits for: one file of the readings\' folder; past it the folder\'s reply lands without that file',
  'a timer of 502 s, look [usage-pool-engine]': 'a later try of a chain whose first is brought: a restart that was kept back is asked once more, ten minutes on, where no stop was heard before; it reads the conversation\'s link, and then asks what the row «a conversation is started again on another member» measures',
  'a timer of 570 s, armResetHoldTimer [usage-pool-engine]': 'a later try of a chain whose first is brought: the end of a reset credit\'s hold, ten minutes on: the hold is let go, and the pool\'s next pass is the list\'s',
  'a timer of 6 s, (a callback) [accounts]': 'the bound of a wait, taken off by the answer it waits for: the members\' sign-ins read for a person\'s press',
  'a timer of 60 s, (a callback) [store-writer]': 'the bound of a wait, taken off by the answer it waits for: a write that is asked to be on the disk; the asker is told that it is not yet',
  'a timer of 60 s, watchTaken [store-writer]': 'the look at what the drive has not taken, a minute behind a write that goes out: it reads the writer\'s own memory, no file, and is not armed again while nothing waits',
  'a timer of 60 s, _walkWait [usage-history]': 'the bound of a wait, taken off by the answer it waits for: one call of the usage walk on a disk; past it the walk says once that it waits',
  'a timer of 600 ms, (a callback) [input-road]': 'a later try of a chain whose first is brought: the second look at a continue nobody said was read; it opens the bridge anew, a terminal this world has not',
  'a timer of 600 ms, schedule [claude-stream-json]': 'a later try of a chain whose first is brought: the same look for the command\'s own record',
  'a timer of 600 s, (a callback) [usage-history]': 'the bound of a wait, taken off by the answer it waits for: the ledger folded by a worker, which is stopped',
});
/** a name the hub's wiring asks for and the world has not: name → why */
export const MISSING = Object.freeze({});
/** a list against what was found, both ways: found and not listed, listed and not found */
export const against = (found, listed) => ({ unlisted: [...found].filter((x) => !Object.hasOwn(listed, x)).sort(), stale: Object.keys(listed).filter((x) => !new Set(found).has(x)).sort() });
export const nameOf = (n) => n.replace(/ \(\d+\)$/, '');

const NOTHING = { calls: 0, reads: {}, writes: {} };
/** what a measured step has that the table's row has not, or has more of → words, none = nothing rose */
export function risen(now, was) {
  const out = [];
  if (now.threw) out.push(`it threw: ${now.threw}`);
  if (now.watchFailed) out.push(`the watch failed: ${now.watchFailed}`);
  if (!was) return [...out, 'the table has no row of it'];
  for (const [ph, word] of PHASES) {
    const n = now[ph] || NOTHING, t = was[ph] || {};
    if (n.calls > (t.calls || 0)) out.push(`${n.calls} calls ${word} (${t.calls || 0})`);
    for (const k of ['reads', 'writes']) for (const [p, x] of Object.entries(n[k])) { const y = (t[k] || {})[p] || 0; if (x > y) out.push(`${k} ${p} ×${x} ${word} (×${y})`); }
  }
  for (const [k, word] of LISTS) for (const d of now[k] || []) if (!(was[k] || []).includes(d)) out.push(`${word}: ${d}`);
  return out;
}
/** …and what it has less of: as red as a rise (the table stands higher than the run) */
export function fallen(now, was) {
  const out = [];
  if (!was) return out;
  for (const [ph, word] of PHASES) {
    const n = now[ph] || NOTHING, t = was[ph] || {};
    if (n.calls < (t.calls || 0)) out.push(`${n.calls} calls ${word}, were ${t.calls}`);
    for (const k of ['reads', 'writes']) for (const [p, y] of Object.entries(t[k] || {})) { const x = n[k][p] || 0; if (x < y) out.push(`${k} ${p} ×${x} ${word}, was ×${y}`); }
  }
  for (const [k, , word] of LISTS) for (const d of was[k] || []) if (!(now[k] || []).includes(d)) out.push(`${word}: ${d}`);
  return out;
}
/** a row against the table's line of it, both ways: words, none = the table is the run */
export const differs = (now, was) => [...risen(now, was), ...fallen(now, was).map((x) => `fell, the table stands higher: ${x}`)];
/** …and the fields it left on the conversation, told alone */
const moved = (now, was) => (was && JSON.stringify(now.stamps) !== JSON.stringify(was.stamps || []) ? `stamps: ${now.stamps.join(', ') || 'none'} (were ${(was.stamps || []).join(', ') || 'none'})` : null);
/** the table's form of a measured step: nothing said of what it did not do */
export function rowOf(m) {
  const ph = (p) => ({ ...(p.calls ? { calls: p.calls } : {}), ...(Object.keys(p.reads).length ? { reads: p.reads } : {}), ...(Object.keys(p.writes).length ? { writes: p.writes } : {}) });
  const o = { run: ph(m.run), after: ph(m.after), later: ph(m.later), doors: m.doors, owes: m.owes, then: m.then, stamps: m.stamps };
  for (const k of Object.keys(o)) if (!(Array.isArray(o[k]) ? o[k].length : Object.keys(o[k]).length)) delete o[k];
  return o;
}
const told = (m) => `${m.run.calls} calls on the loop${m.after.calls ? ` + ${m.after.calls} after it` : ''}${m.later.calls ? ` + ${m.later.calls} in its timers` : ''}, ${m.doors.length} door${m.doors.length === 1 ? '' : 's'}`;

/** a line of the program as the hub's stream reader takes it */
const lineOf = (o) => (typeof o === 'string' ? o : JSON.stringify(o)) + '\n';
export const say = (c, o) => c.say(lineOf(o));
export const feed = (c, o) => c.w.feedDevice(FAR, { sid: c.s.keeperSid, raw: [typeof o === 'string' ? o : JSON.stringify(o)] });

/** what the hub's own code leaves unheard in this process is a red of the suite, never its end. A fault of the suite's own top level comes here too, and
 *  then its last line is never reached: the process is left red from the first word on (its own exit says otherwise only where it gets there) */
export function hearAll(check) { for (const ev of ['unhandledRejection', 'uncaughtException']) process.on(ev, (e) => { process.exitCode = 1; check(false, `the hub's code left an error unheard (${ev})`, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); }); }
/** the kinds of handle that stand beside a step that is over, read and found to be no work: another kind is red until it is read */
const STANDS = new Set([]);

/** THE ROWS. `groups` = [{ name, hub, conv, before(c) → lines, via (say | feed), rows: [{ name, hub, conv, before(c), line(c) | step(c), attached }] }]
 *  `check(ok, words, detail)` = the suite's own; `kindOf(line)` = the kind of record a line is, for the table's own «what the rows reached».
 *  → { got: Map key → measured, reached } ; a row that fails never ends the rest */
export async function runRows({ part, groups, check, kindOf = null }) {
  const table = tableOf(part), got = new Map(), reached = new Set(), missing = new Set(), fed = new Set(), told0 = [], slow = []; let unended = 0;
  for (const g of groups) {
    console.log(`\n${g.name}`);
    for (const r of g.rows) {
      const key = `${g.name} · ${r.name}`;
      if (got.has(key)) { check(false, `two rows are called «${key}»`); continue; }
      let w = null, m = null, l = null, failed = null;
      const t0 = process.hrtime.bigint();
      try {
        w = await makeHub({ ...(g.hub || {}), ...(r.hub || {}) });
        const via = r.via || g.via || say, c = await converse(w, { ...(g.conv || {}), ...(r.conv || {}) });
        if (r.attached !== false) { quietly(() => c.attach()); await settle(w); }
        for (const b of (r.before || g.before || (() => []))(c)) { await quiet(async () => (typeof b === 'function' ? b(c) : via(c, b))); await settle(w); }
        l = r.line ? r.line(c) : null;
        m = await measure(w, c.s, () => (r.step ? r.step(c) : via(c, l)), { keep: (n) => Object.hasOwn(NOT_FIRED, nameOf(n)) });
      } catch (e) { failed = String((e && e.stack) || e).split('\n').slice(0, 4).join(' | '); }
      if (w) { for (const k of w.missing) missing.add(k); endHub(w); }
      const took = Number(process.hrtime.bigint() - t0) / 1e6; if (took > SLOW_ROW_MS) slow.push(`${key} ${Math.round(took)} ms${w && w.waits.size ? ` (waits for a held timer: ${[...w.waits].join(', ')})` : ''}`);
      if (!m) { got.set(key, null); check(false, `${key}: the step could not be measured`, failed); if (/was not over in/.test(failed) && ++unended === 3) throw new Error('three steps that were not over: the rest is not measured'); continue; }
      got.set(key, m); for (const n of m.reached) reached.add(n);
      if (l && kindOf) fed.add(`${w.backend}: ${kindOf(l)}`);   // by the program whose stream it is: the same word of another one is another record
      if (r.tell) console.log(`    (it said: ${String(JSON.stringify(m.answer)).slice(0, 300)})`);
      const was = table[key], not = differs(m, was), other = moved(m, was);
      check(not.length === 0, `${r.name}: ${told(m)}`, not);
      if (other) console.log(`    (${other})`);
      if (not.length || other) told0.push([key, rowOf(m), m.asked, not.length > 0]);
    }
  }
  if (slow.length) console.log(`\n    (rows over ${SLOW_ROW_MS} ms: ${slow.join(' · ')})`);
  const kinds = [...stood].sort();
  check(kinds.every((k) => STANDS.has(k)), `every kind of handle that stood when a step was over is a known one (${kinds.join(', ') || 'none stood'})`, kinds.filter((k) => !STANDS.has(k)));
  check(writerCame() > 0, `the store writer's own timer came inside the steps (${writerCame()} times): what a landed write sets going is in the numbers`);
  // the names, a line of the table too: the kinds of record fed, the engine's names reached, the names not here, every timer armed. The quick suite
  // (test-reads-askers) holds them against the hub's text, and MISSING, NOT_FIRED and UNFIRED against them, both ways
  const lost = against(missing, MISSING).unlisted;
  check(lost.length === 0, `every name the hub's wiring asked for is in this world, or a line of MISSING with why (${missing.size} not in it)`, lost);
  const names = { ...(kindOf ? { fed: [...fed].sort() } : {}), reached: [...reached].sort(), missing: [...missing].sort(), armed: [...armed].sort() }, had = tableOf('names')[part], same = JSON.stringify(names) === JSON.stringify(had);
  check(same, "what the rows reached is what the table says of it: the kinds of record fed, the engine's names, the names not in the world, the timers armed", had ? Object.keys(names).filter((k) => JSON.stringify(names[k]) !== JSON.stringify(had[k])) : 'the table has no line of it');
  const gone = Object.keys(table).filter((k) => !got.has(k)), rows = told0.filter(([, , , red]) => red).length + gone.length;
  check(rows === 0 && same, `the table is this run (${Object.keys(table).length} rows)`, `${rows} row${rows === 1 ? '' : 's'}${same ? '' : ' and the line of the names'} of it ${rows + (same ? 0 : 1) === 1 ? 'is' : 'are'} not: ${HOW}`);
  if (!same) console.log(`TABLE ${JSON.stringify(['names', part, names])}`);
  for (const [key, row] of told0) console.log(`TABLE ${JSON.stringify([part, key, row])}`);
  for (const [key, , asked] of told0) for (const [place, by] of Object.entries(asked || {})) console.log(`ASKED ${key} | ${place} | ${Object.entries(by).map(([c, n]) => `×${n} ${c}`).join(' ; ')}`);
  for (const k of gone) console.log(`TABLE ${JSON.stringify([part, k, null])}`);
  check(gone.length === 0, `every row of the table (${Object.keys(table).length}) is still measured`, gone);
  return { got, reached };
}

/** what a place is a picture of: the three kinds a look is said to stand on, or OTHER */
export function pictureOf(place) {
  if (/^data\/pool-links(?:\/|$)/.test(place)) return 'a pool link';
  if (/^data\/usage-cache(?:\/|$)/.test(place)) return 'a usage reading';
  if (/^data\/(?:subs|codex-subs|agy-subs)(?:\/<[a-z]+>(?:\/|$)|$)/.test(place)) return 'a sign-in file';
  return null;
}
