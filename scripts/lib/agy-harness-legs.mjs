// THE ONE TABLE OF test-agy-harness's LEGS (B-7e49, lane bl-vault, 主开发 r2347). The suite was split by the tier rule (a leg
// that starts a real child is heavy): the descriptor table and the in-process legs stay FAST in scripts/test-agy-harness.mjs
// (⑩ and ⑪ keep their short node children: the capture script 5 times, the wrapper's argv 6 times); the legs that drive the
// REAL data/bin/agy-wrapper.js through a chat over the fake agy run HEAVY in
// scripts/test-agy-harness-wrappers.mjs, moved verbatim. Each section is ONE row here: its heading's id, the file that runs it,
// the marks it prints (and `skippable`: the SKIP lines it may print in place of a mark). BOTH files judge themselves against
// this table at their end (judge): the run printed its own half, in the table's order, and no heading the table lacks; each
// section its marks (a declared SKIP stands in for one); the two sources hold disjoint halves of the headings, whole, and no
// other heading; the marks sum to the suite's 208 before the split (none lost). controls() plants each fault once (its RED).
export const FILES = Object.freeze({ fast: 'scripts/test-agy-harness.mjs', heavy: 'scripts/test-agy-harness-wrappers.mjs' });
export const TOTAL = 414;   // + r19070 (lane bl-accounts): ⑦c the exit wait with both pipes still open (1);   // + row B-4b24 (lane bl-accounts): ① the first prompt's flag in front of a bare «--» (1);   // + row B-4492 (lane bl-accounts): ⑤ a mode the person pressed over the instance's arguments, its two reds, the wrapper's own word not handed on (3);   // + an account that runs on this machine only (lane bl-ci): ⑨ the verdict on another machine + its red, the row's own field (3);   // + r15604 (lane hub-loop-stalls): ㉓ the steering message taken out before the wait ends + its red (2);   // + B-2063 unit 3 (lane bl-ci): ㊲ the newest record and the product held to it (7);   // + B-2063 A + C (lane bl-ci): ㉟ the named mode kept and told, the strict side (6), ㊱ the wrapper's word of it (5);   // + B-2063 unit 1 (lane bl-ci): ㉞ the probe's road (22);   // + B-2063's page unit (lane bl-ci): ①b +3 (the quoted lines, two reds), ③ +4 (the two new words over the wrapper + their red; a queued message rewritten into a command + its red), ㉝ the unpicked mode (4);   // + B-f3d9 (lane bl-accounts): ㉚ the usage fault (3, a section since W3), ㉛ W3 the closed table (11, + round 324 A1: 3) and ㉜ W4 the wait's facts (4);   // + B-60a0 U2 (lane card-door-in-chat, 191c6e5dc): ⑭'s census of peer_result emitters gained its red control (1);   // + r12010 F6 (4): ㉙ the queue drain's guard at the end + its own red (2);   // the idle-move chain's train form, r11718 U2 (lane bl-accounts): + ㉙ (7: a line after the wrapper's signal comes back + its control; r11870 C1 the tail wins over a signal + its control, C4 two inits; r11875 the side file at once + its control), ⑫ +2 (the side file says a sub works, then none) and ① +1 (r11870 C5: the confirmed record leaves the agent's info) — its own section was ㉓ on its old base;   // the idle-move chain's train form (lane bl-accounts, r11718 U1): + ㉘ (7: the wrapper ends only after its CLI; «confirmed» from the CLI's own init; a restart's new CLI naming another id + its control) and ① +2 (the wrapper's end bound; a replayed record is not believed) — its own section was ㉒ on its old base;   // r11401 (lane bl-tests-chrome): + ④d (a replaced process's late skip said once: 7, with its reds) and ④'s r11399 red (1); B-f3d9's last piece (r10886): + ㉗ (the steer notice's words + its red: 2); the tiny follow (r10468): ㉕ +4 (the foreign total + its red, the turn-open mark + its red); W2's follow (r10383): ㉓ −1 and ㉕ −1 (their pure pins to the fast half: ㉖ 3), ㉕ +4 (the reds of not-final and another-conversation, the transcript cell + its red); + ㉓ an old «not_written» record read (W2's line 4, 主开发 r10283: 1); + ㉕ (W2's order rule, r9903 / r10251: 11); − ㉓'s no-put-back red and ㉔'s four result cells + its epoch red (the order forms them no more: −6); + ㉔ W2's first commit (r10177: the four same-cause cells, today's put-back red, the two exit roads placed: 7); + ㉔'s two peer cells at the context door (B-ea39's train form, r10177: 2); + ㉔ (W1's second follow, r10015: 21); + ㉓ (B-f3d9 W1, 主开发 r9903: 10; its follow r9985: +7 — the put-back's three reds, the peer's one hand-back, a rejection caught, two reds — written and its ids, removed, stop, steered-over, ended-before-written, exit, the closed list; two reds); + ㉒ (B-2063, 主开发 r9724: 8 — the measured 1.5.25 start's row, card and silence; the line once; the unseen type's log line; two reds; its follow r9901: +9 — the task, the late adopt, the exit, the page half, five reds)
// (was 221: + ⑳ (B-882d, 3; its follow r7701 (5): +5 — the three exclusions, the last line and the exit before the result, each with its red) + ㉑ (B-882d's wider gap, 3: exit 3, SIGKILL, the release's red; its follow r9208 (1): +2 — the wrapper's own signal, its red)
export const LEGS = Object.freeze([
  { id: '①', file: 'fast', marks: 20 },   // row B-4b24: + the first prompt's flag in front of a bare «--» typed into the extra arguments   // r11870 C5: + the confirmed record leaves the agent's info   // r11718 U1: + the wrapper's end bound, a fact the harness states
  { id: '①b', file: 'fast', marks: 8 },   // B-2063: + the vendor's quoted lines, the eleven words' red, an unpinned word's red
  { id: '②', file: 'heavy', marks: 6 },
  { id: '③', file: 'heavy', marks: 7 },   // B-2063: + /settings and /plugin over the wrapper, their red (the release's eleven words); + a queued message rewritten into a command, its red
  { id: '④', file: 'heavy', marks: 11 },   // r11399: + the RED of a card read at the turn's end (the stand-in holds its line past it)
  { id: '④b', file: 'heavy', marks: 2 },
  { id: '④c', file: 'heavy', marks: 7 },
  { id: '④d', file: 'heavy', marks: 7 },   // r11401 (lane bl-tests-chrome): A SKIP THAT NEEDED APPROVAL IS ALWAYS SAID, ONCE — the switch's late skip, its red, a late error AND skip, the start's judgment + its red, a Stop + its control
  { id: '⑤', file: 'heavy', marks: 6 },   // row B-4492 (主开发 r17192): + a stricter mode the person pressed, two reds, the environment word
  { id: '⑥', file: 'heavy', marks: 9 },
  { id: '⑥b', file: 'heavy', marks: 7 },
  { id: '⑦', file: 'heavy', marks: 13 },
  { id: '⑦b', file: 'heavy', marks: 2 },
  { id: '⑦c', file: 'heavy', marks: 26 },
  { id: '⑧', file: 'heavy', marks: 4 },
  { id: '⑨', file: 'fast', marks: 19 },   // + the verdict on another machine, «Ship subscription logins» on or off, + its red; the row's `hereOnly`
  { id: '⑩', file: 'fast', marks: 10 },
  { id: '⑪', file: 'fast', marks: 6 },
  { id: '⑫', file: 'heavy', marks: 18, skippable: 1 },   // r11718 U2: + the side file's subsOpen while the sub works, and after   // B-0f7b's RED control needs the release b06f36e90 in the clone: a depth-1 checkout (the hosted runner's) SKIPs it by name
  { id: '⑬', file: 'heavy', marks: 9 },
  { id: '⑭', file: 'heavy', marks: 13 },   // B-60a0 U2: + the emitters census's red control (191c6e5dc moved the section, not the table: the follow's gate 3 read it red)
  { id: '⑮–⑲', file: 'heavy', marks: 27 },
  { id: '⑳', file: 'heavy', marks: 8 },   // B-882d (lane nl-mounts, 主开发 r7552): an exit after the vendor's error
  { id: '㉑', file: 'heavy', marks: 5 },   // B-882d's wider gap (lane bl-chat-c, 主开发 r9147 (3)): agy ends by itself — the pair in its last record; r9208 (1): its own signal, no pair
  { id: '㉒', file: 'heavy', marks: 17 },   // B-2063 (lane bl-windows, 主开发 r9720 / r9724; its follow r9901: +9): agy 1.5.25's start in a step of its own — the card, the line once
  { id: '㉓', file: 'heavy', marks: 18 },   // r15604: + the steering message taken out in the wait, + its red   // B-f3d9 W1 (lane bl-windows, 主开发 r9903): written and not written, by name — the one write, every other way out with its why; W2 (r10283): an old record read
  { id: '㉔', file: 'heavy', marks: 25 },   // B-f3d9 W1's second follow (主开发 r10015): the pair table (14 formed cells; 16 with B-ea39's train form — a peer's «result → stop» / «result → exit» at the context door) + two reds, the one setter, R1 + red, R4 + red
  { id: '㉕', file: 'heavy', marks: 18 },   // B-f3d9 W2 (lane bl-windows, 主开发 r9903 / r10251): a result's match by order — the echo «seen», usage given to no turn said, one id per frame, one record per error step
  { id: '㉖', file: 'fast', marks: 3 },   // B-f3d9 W2's follow (主开发 r10383 (5)): the twin's pure text pins — the closed list in one place, an old record read, the frame id's prefix
  { id: '㉗', file: 'fast', marks: 2 },   // B-f3d9's last piece (主开发 r10886): the wrapper's steer notice, true for whoever reads it — its words + the tip's words as its red
  { id: '㉘', file: 'heavy', marks: 7 },   // r11718 U1 (lane bl-accounts; ㉒ on its old base): the wrapper ends only after its CLI; «confirmed» from the CLI's own init
  { id: '㉙', file: 'heavy', marks: 9 },   // r11718 U2 (lane bl-accounts; ㉓ on its old base): once the wrapper ends nothing is written to its CLI; a line taken then comes back
  { id: '㉚', file: 'heavy', marks: 3 },   // B-f3d9 THE USAGE FAULT (lane bl-accounts, 主开发 r13999 (1), 8af566810 — written after ⓣ there, uncounted; a section since W3): a step's usage filed under what it counts + its red
  { id: '㉛', file: 'heavy', marks: 14 },   // B-f3d9 W3 (lane bl-accounts, 主开发 r9903 / r13999 (2)): a reply bubble's end at its DONE (+ the page) and at a stop, an unknown type one record a type a process, the checkpoint silent by name — six legs, five reds; round 324 A1 (r14040): the end once the output is read — two legs, one red
  { id: '㉜', file: 'heavy', marks: 4 },   // B-f3d9 W4 (lane bl-accounts, 主开发 r14068 / r14074): the wait's facts in the queue record (T, starts, working by the tail's verdict), said again as they change — two legs, two reds
  { id: '㉝', file: 'fast', marks: 4 },   // B-2063 (lane bl-ci): the unpicked mode's words + their red, what is sent + its red
  { id: '㉞', file: 'fast', marks: 22 },   // B-2063 unit 1 (lane bl-ci, 主开发 r15107): the probe's road — the newest record, the help, any version judged, the door (+ its two children), the fence, the printed record (no link, no person), a start compared as it is kept; nine reds
  { id: '㉟', file: 'fast', marks: 6 },   // B-2063 A + C (lane bl-ci, 主开发 r15107): the mode the CLI named in the chat's status and to the open windows, the settings row's strict side — three legs, three reds
  { id: '㊱', file: 'heavy', marks: 5 },   // B-2063 A (lane bl-ci, 主开发 r15107): the wrapper says it at the start, at a restart and none where none is named — three legs, two reds
  { id: '㊲', file: 'fast', marks: 7 }   // B-2063 unit 3 (lane bl-ci, 主开发 r15107): the newest record as it was printed, the flags, values and the refusal held to it — four legs, three reds
].map((l) => Object.freeze(l)));
const HEAD_RE = /^— (\S+) /;
/** counts each printed mark («  ✓ » / «  ✗ », the suite's ok()) under the last section heading printed («— <id> …») */
export function trackLegs(con = console) {
  const seen = [], marks = new Map(), skips = new Map();
  let cur = null;
  const wrap = (fn) => (...a) => {
    const s = typeof a[0] === 'string' ? a[0] : '';
    const h = HEAD_RE.exec(s);
    if (h) { cur = h[1]; seen.push(cur); if (!marks.has(cur)) marks.set(cur, 0); } else if (cur && /^ {2}[✓✗] /.test(s)) marks.set(cur, marks.get(cur) + 1);
    else if (cur && /^ {2}- SKIP /.test(s)) skips.set(cur, (skips.get(cur) || 0) + 1);
    return fn(...a);
  };
  con.log = wrap(con.log.bind(con));
  con.error = wrap(con.error.bind(con));
  return { seen, marks, skips };
}
const headingIn = (src, id) => String(src).includes(`console.log('— ${id} `);
const headingsOf = (src) => [...String(src).matchAll(/console\.log\('— (\S+) /g)].map((m) => m[1]);
const TABLE_CHECK = 'ⓣ';   // each file's own closing section: no row of the table
/** the rows a file asserts at its end: [name, holds, facts] */
export function judge(half, run, ownSrc, otherSrc, legs = LEGS, total = TOTAL) {
  const other = half === 'fast' ? 'heavy' : 'fast';
  const ids = legs.map((l) => l.id), byId = new Map(legs.map((l) => [l.id, l]));
  const mine = legs.filter((l) => l.file === half).map((l) => l.id), theirs = legs.filter((l) => l.file === other).map((l) => l.id);
  const sum = legs.reduce((s, l) => s + (Number.isInteger(l.marks) ? l.marks : NaN), 0);
  const tableOk = new Set(ids).size === ids.length && legs.every((l) => (l.file === 'fast' || l.file === 'heavy') && (l.skippable === undefined || (Number.isInteger(l.skippable) && l.skippable > 0))) && sum === total;
  const ran = run.seen.filter((id) => id !== TABLE_CHECK);
  const skipsOf = (id) => (run.skips && run.skips.get(id)) || 0;
  const off = mine.filter((id) => { const l = byId.get(id), k = skipsOf(id); return run.marks.get(id) + k !== l.marks || k > (l.skippable || 0); })
    .map((id) => `${id}: printed ${run.marks.has(id) ? run.marks.get(id) : 'none'}${skipsOf(id) ? ` + ${skipsOf(id)} skipped` : ''}, the table ${byId.get(id).marks}${byId.get(id).skippable ? ` (${byId.get(id).skippable} may be skipped)` : ''}`);
  const unknown = [...new Set([...headingsOf(ownSrc), ...headingsOf(otherSrc)])].filter((id) => id !== TABLE_CHECK && !byId.has(id));
  const srcBad = [...mine.filter((id) => !headingIn(ownSrc, id) || headingIn(otherSrc, id)).map((id) => `${id} (this half)`),
    ...theirs.filter((id) => !headingIn(otherSrc, id) || headingIn(ownSrc, id)).map((id) => `${id} (the twin's half)`), ...unknown.map((id) => `${id} (no row of the table)`)];
  return [
    [`THE ONE TABLE: ${ids.length} sections, ids unique, each in one file; its marks sum to ${total}, the suite's before the split (none lost)`, tableOk, { sum, ids }],
    [`this run printed its half (${mine.join(' ')}) in the table's order, and no other heading`, JSON.stringify(ran) === JSON.stringify(mine), ran],
    [`each section of this half printed the table's marks, a declared skip line standing in for one (${mine.length} sections)`, off.length === 0, off],
    ['the two sources hold disjoint halves of the headings, whole: this file every one of its own and none of the twin\'s, the twin every one of its own and none of this file\'s, and neither a heading the table lacks', srcBad.length === 0, srcBad],
  ];
}
/** each fault planted once: every one must turn its row red */
export function controls(half, run, ownSrc, otherSrc, legs = LEGS) {
  const mine = legs.filter((l) => l.file === half).map((l) => l.id), theirs = legs.filter((l) => l.file !== half).map((l) => l.id);
  const held = (rows, i) => rows[i][1];
  // a heading id the table LACKS, built from the table itself (B-882d: the plant was «⑳», until ⑳ became a row and the plant built nothing)
  let lacking = '㉑'; while (legs.some((l) => l.id === lacking) || lacking === TABLE_CHECK) lacking += 'ʹ';
  const lessOne = legs.map((l, i) => (i ? l : { ...l, marks: l.marks - 1 }));
  const lost = new Map([...run.marks].map(([k, v]) => [k, k === mine[0] ? v - 1 : v]));
  const planted = [
    ['a section\'s marks lowered in the table (the sum off by one)', !held(judge(half, run, ownSrc, otherSrc, lessOne), 0)],
    ['a run that printed one of the twin\'s sections', !held(judge(half, { seen: [...run.seen, theirs[0]], marks: run.marks, skips: run.skips }, ownSrc, otherSrc, legs), 1)],
    ['a section one mark short', !held(judge(half, { seen: run.seen, marks: lost, skips: run.skips }, ownSrc, otherSrc, legs), 2)],
    ['a mark printed as a skip line where the table declares none', !held(judge(half, { seen: run.seen, marks: lost, skips: new Map([...(run.skips || []), [mine[0], 1]]) }, ownSrc, otherSrc, legs), 2)],
    ['a table with an id twice', !held(judge(half, run, ownSrc, otherSrc, [...legs, { ...legs[0], marks: 0 }]), 0)],
    ['a table row whose skippable is no whole number above 0', !held(judge(half, run, ownSrc, otherSrc, legs.map((l, i) => (i ? l : { ...l, skippable: 0 }))), 0)],
    ['a table row naming no file', !held(judge(half, run, ownSrc, otherSrc, legs.map((l, i) => (i ? l : { ...l, file: 'neither' }))), 0)],
    ['a run that printed a heading the table lacks', !held(judge(half, { seen: [...run.seen.slice(0, 1), lacking, ...run.seen.slice(1)], marks: run.marks, skips: run.skips }, ownSrc, otherSrc, legs), 1)],
    ['a source holding a heading the table lacks', !held(judge(half, run, ownSrc, `${otherSrc}\nconsole.log('— ${lacking} new');`, legs), 3)],
    ['the twin holding one of this half\'s headings too (a section in both files)', !held(judge(half, run, ownSrc, `${otherSrc}\nconsole.log('— ${mine[0]} again');`, legs), 3)],
    ['this file missing one of its own headings (a section in neither file)', !held(judge(half, run, String(ownSrc).split(`console.log('— ${mine[0]} `).join("console.log('gone "), otherSrc, legs), 3)],
  ];
  const red = planted.filter(([, r]) => !r).map(([n]) => n);
  return [[`RED CONTROLS of the one table — each planted fault turns its row red: ${planted.map(([n]) => n).join('; ')}`, red.length === 0, red]];
}
