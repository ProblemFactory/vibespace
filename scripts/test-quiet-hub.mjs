#!/usr/bin/env node
// WITH NOBODY PRESSING ANYTHING, A DATA FOLDER THAT DOES NOT ANSWER HOLDS NO PAGE (row B-e5ba, 主开发 r18763 / r18781; lane hub-loop-stalls). Heavy, a real hub in
// a worktree of its own (scripts/hub-boot.mjs), about a minute alone.
//
// The hub's own thread draws every page. A call it makes there on its data folder holds all of them for as long as the drive with that folder does not answer.
// Reading by name cannot prove that no clock of the hub makes one (a call asked of an object by a common name is not seen): so the hub is started, given one of
// everything that works by itself (a pool of accounts with a conversation in the middle of a long turn, the made-up linked accounts, a background job, a terminal,
// a Task Group, the automatic usage check, a page that looks on), and left alone. scripts/lib/quiet-hub-watch.cjs, loaded before its first line, writes down each
// synchronous call of the main thread on that folder: its asker, its file, and which clock or timer it came from.
//   ① THE LIST: twenty real seconds, then the hub's clocks moved on, by minutes, twice by an hour, once by a day: each clock has run. EVERY CALL IS ONE OF THE TABLE's
//     (scripts/fixtures/quiet-hub-calls.json: its asker by file and function, the clocks it comes from, a reason and the day it was written), judged by its asker and
//     its clock and never by a count: a busy machine reddens nothing. A name of the table that was not met is red, for an old name lets the call come back unseen;
//     one that a run may miss says so (`rare`, with why).
//   ② NOT BLIND: two calls planted in the hub's own tree, one on a clock of five seconds, one on a clock of an hour, are both on the list by their names.
//   ③ THE THREADS, and their law (主开发 r18912): WHOEVER ASKS A FILE BY A CLOCK HAS ONE LOOK OUT. A bound ends the wait, never the call. The folder goes away (each call beside the loop on it is taken and does not answer) and an hour passes, the bounds of its askers with it. How
//     many of the hub's thirty-two threads stand there is said, by asker. One that asks the same file again while its last call is out takes a thread more each
//     time: it is red, or in the table's second list with its reason and how many it may be after that hour. The hub's own thread is watched on: a road that only a silent folder opens is judged by ①'s table.
// Run: node scripts/test-quiet-hub.mjs
import './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { quietHub, sleep } from './lib/quiet-hub-world.mjs';   // the scene: a hub with one of everything at work
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker({ whole: true }), J = JSON.stringify;
const { calls: TABLE, again: AGAIN } = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/quiet-hub-calls.json'), 'utf8'));

const { hub, ask, answers, end } = await quietHub({ ok, report });

// ── ① left alone ──
// what a start owes in its first two minutes is a start's: its waits of more than 15 s come with the clock, the shorter ones (the look for sessions left on other machines,
// at 8 s; a first round of the pools that waits for what is being read) by the real one, those that the jump began too
await ask({ do: 'jump', ms: 120e3 }); await sleep(17000); await ask({ do: 'jump', ms: 30e3 }); await sleep(3000);
await ask({ do: 'arm', on: true, fresh: true });
await sleep(20000);
for (const ms of [60e3, 60e3, 3660e3, 60e3, 60e3, 3660e3, 60e3, 24 * 3600e3, 60e3]) { await ask({ do: 'jump', ms }); await sleep(ms > 100e3 ? 4000 : 1500); }
const seen = await ask({ do: 'read' }); await ask({ do: 'arm', on: false });
const planted = seen.calls.filter((c) => /planted-here/.test(c.key)), real = seen.calls.filter((c) => !/planted-here/.test(c.key)).sort((a, b) => (a.key < b.key ? -1 : 1));
console.log(`\n  ${real.length} calls on the data folder by ${seen.clocks.length} clocks and what they started, nobody pressing anything:`);
/** what started a call, as the table says it: no line, and no length of a timer's wait (some are drawn by lot) */
const begun = (w) => w.replace(/:\d+$/, '').replace(/^a timer of [\d.]+ m?s/, 'a timer');
/** the calls that the table does not hold, or not from there */
const strangers = (list) => list.flatMap((c) => { const row = TABLE[c.key], by = [...new Set(c.by.map(begun))].filter((b) => !(row && row.by.includes(b))); return by.length ? [`${c.key} — ${row ? 'in the table, but not ' : ''}by ${by.join('; ')} — ${c.files.join(', ')} — ${c.at}`] : []; });
const tell = (list) => { for (const c of list) console.log(`    ${strangers([c]).length ? '✗' : '·'} ${c.key} (line ${c.line}, ${c.n} times): ${c.files.join(', ')} | by ${c.by.join('; ')} | ${c.at}`); };
tell(real); const missed = Object.keys(TABLE).filter((k) => !real.some((c) => c.key === k)), slept = seen.clocks.filter((c) => c.stood && !c.ran).map((c) => c.words);
if (missed.length) console.log(`  of the table, not met this time: ${missed.map((k) => `${k}${TABLE[k].rare ? ` (${TABLE[k].rare})` : ''}`).join('; ')}`);
if (seen.own.length) console.log(`  beside them, files of the install itself on the loop: ${seen.own.map((c) => `${c.key} (${c.files.join(', ')})`).join('; ')}`);
ok(hub.child.exitCode === null && answers() > 10, 'the hub and its conversation worked all the while', { answers: answers(), log: hub.log().slice(-1500) });
ok(strangers(real).length === 0, '① every call that the hub makes by itself on its data folder, on its own thread, is one of the table\'s', strangers(real));
ok(missed.every((k) => TABLE[k].rare), '① …and each name of the table is a call it still makes', missed.filter((k) => !TABLE[k].rare));
ok(seen.clocks.length > 20 && slept.length === 0, `① each of the ${seen.clocks.length} clocks that stood there has run`, slept);
ok([...Object.values(TABLE), ...Object.values(AGAIN)].every((r) => r && (r.by || r.most > 2) && typeof r.why === 'string' && r.why.length > 20 && /^\d{4}-\d{2}-\d{2}$/.test(r.since)) && Object.values(TABLE).every((r) => Array.isArray(r.by) && r.by.length > 0), '① each name of the table has its reason, its day and its clocks');
ok(['plantedOften › readdirSync', 'plantedHourly › existsSync'].every((k) => planted.some((c) => c.key.endsWith(k))), '② the two planted calls are on the list, the one of five seconds and the one of an hour', planted);

// ── ③ the drive with the folder goes away, for an hour ──
await ask({ do: 'arm', on: true, fresh: true }); await ask({ do: 'away', on: true });
for (let i = 0; i < 320; i++) { await ask({ do: 'jump', ms: i < 120 ? 5000 : 15000 }); await sleep(100); }   // ten minutes in steps of five seconds, then fifty in steps of fifteen: a clock of five minutes shows itself too
await sleep(500);
const gone = await ask({ do: 'read' }), by = new Map(); for (const h of gone.held) by.set(h.key, [...(by.get(h.key) || []), h]);
console.log(`\n  the drive away for an hour: ${gone.held.length} calls stand there, of the hub's 32 threads:`);
for (const [k, hs] of [...by].sort((a, b) => b[1].length - a[1].length)) console.log(`    ${hs.length} × ${k}: ${[...new Set(hs.flatMap((h) => h.files))].slice(0, 4).join(', ')} | by ${[...new Set(hs.map((h) => h.by))].slice(0, 3).join('; ')} | ${hs[0].at}`);
const twice = [...by].map(([k, hs]) => [k, Math.max(...[...new Set(hs.map((h) => J(h.files)))].map((f) => hs.filter((h) => J(h.files) === f).length))]).filter(([, n]) => n > 2), quiet = gone.calls.filter((c) => !/planted-here/.test(c.key));
console.log(`  on the hub's own thread in that time: ${quiet.length ? '' : 'nothing'}`); tell(quiet);
ok(gone.held.length > 0, '③ the scene is real: calls stand in the folder that is away'); const more = twice.reduce((a, [k, n]) => a + (AGAIN[k] ? n - 1 : 0), 0);
ok(gone.held.length - more <= 24 && gone.held.length <= 28, `③ ${gone.held.length} calls stand there after an hour, ${more} of them a listed look asked again: the hub has threads left`, gone.held.length);   // (19 at 2.369.464, one a clock: a new clock with its one look adds one, and that is lawful)
ok(twice.every(([k, n]) => AGAIN[k] && n <= AGAIN[k].most), '③ WHOEVER ASKS A FILE BY A CLOCK HAS ONE LOOK OUT: nobody asks the same file again and again while the last call is out, but for the table\'s second list, each no more than its row says', twice.filter(([k, n]) => !AGAIN[k] || n > AGAIN[k].most).map(([k, n]) => `${k}: ${n} times the same`));
ok(strangers(quiet).length === 0, '③ …and the hub\'s own thread asks that folder nothing that ① did not name', strangers(quiet));
await ask({ do: 'arm', on: false }); await ask({ do: 'away', on: false }); await sleep(1500);
ok(hub.child.exitCode === null && (await fetch(hub.url('/api/home')).then((r) => r.ok, () => false)), '③ …and when it answers again, so does the hub', hub.log().slice(-1500));
end();
report();
