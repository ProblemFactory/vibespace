#!/usr/bin/env node
// THE MOVE A PERSON PRESSES — THE RECORD FIRST, AND THE JUDGE (row B-4373 step two, slice 1a; 主开发 r10991 / r10992 / r10995 / r11011).
// In-process, a scratch data folder, the release's own modules; the child is a stand-in (its own suite: test-agy-handover).
//   §1 THE RECORD OUTRANKS (r10995 (a)) — src/routes/sessions.js: heldAccountOf answers the holder record's account although the stopped
//      row (the OLD root's index, the kept record) names the old one; a 'moving' row refuses by name (conversation-moving) and so does a
//      record that cannot be read (holders_unread); boundElsewhereOf refuses the OLD account NAMING THE NEW, and refuses a move in flight
//      whatever account is stated; the list's rows (holderOver) name the new account, a live row keeps its own. RED CONTROL: the same
//      rows with no record answer the old account (tonight's road).
//   §2 THE JUDGE (src/server/conversation-move.js): a stopped conversation moves — the 'moving' row durable BEFORE the child, the child
//      told MOVE with both roots under the hub's agy-subs, the row 'held' on the target, the kept record asked to follow, «Now on …»;
//      refused BY NAME with nothing begun: running, a resume in flight, a side file with no identities,
//      a target signed out, the same account, a usage read of the source that does not end within the bound; a read that ends within it
//      lets the move go on; a child refusal with nothing under the target puts the row BACK on the source (said) and names the act; a
//      child cut partway or silent keeps the row MOVING (unfinished); a second press while moving refuses; a resume that began between
//      the first look and the row is caught after the row (back, «running»); recover() finishes a moving row forward.
//   §2b A CUT MOVE IS SETTLED BY THE NEXT PRESS, in this life (主开发 r11084): cut after the first rename ⇒ the press finishes it, «Now on»;
//      cut before any rename ⇒ the press puts it back, «It stays on»; a press while a move RUNS ⇒ «already in progress», nothing
//      started twice; a press naming another target than the row's ⇒ the row's own direction settled first, said. RED at 940e2abfe: a
//      second press on a cut move answered «already in progress» (nothing ran) and the move waited for the next start.
//   §2e r11244 A — THE LANDING RECORDS WHAT IT CARRIED: the ids the child answered it moved land in the row INSIDE the landing's one write
//      (the writes counted), the conversation's own id and doubles left out; a move that begins or goes back keeps the set as it stood;
//      a landing that carried none records the empty list, an answer that named none records no set; more than 200 is none, said.
//   §2f r11246 THE SECOND MOVE AT THE JUDGE: the row's set handed to CHECK and MOVE (held on the source), FINISH the moving row's; none
//      for a row without one; D1 through the REAL child (a FINISH the walk refuses beside an act says what stands, no «press again»); D7
//      a member's id answers its parent's row and a press on it is refused; D8 the members live (before the check, after it, after the
//      row, in settle) and «running» naming what runs; «settled first» only where FINISH settled it; stuck tells no one to remove a copy.
//   §2g r11322 THE FOLLOW: F1 through the REAL child (a walk refused before it learned the whole set keeps the row MOVING — no split);
//      F2 (the real child's unreadable record beside an act: finish-members; each new code's own sentence at CHECK; no «press again» in
//      FINISH's unknown cell for a code no press clears); F3 (c) the D7 tie in both orders of the rows.
//   §2h r11328 THE TRAIN UNIT: the moving row's checked (beginMove's one write; the seam refuses a member only the check found, while
//      moving and cut; settle tests it live; land drops it); a member's refusal names its parent (judge and seam, titled and untitled);
//      (a) index-busy vs the standing index-not-read, (c) index-absent's press, (d) no «not moved» beside «cut partway», 5 link — each in
//      its cell; (e) through the REAL child: a cut that moved nothing and a record gone bad since goes BACK; 8 the three wirings.
//   §3 THE READ DOOR (src/server/cli-usage-door.js): a person's read of an account a move names is refused by name (account-moving);
//      readingNow is null with no read in flight.
//   §4 slice 1b (主开发 r11393 (a)) THE STORAGE FACT (src/accounts.js homeStorage): ① the verdict is PURE (two device numbers handed in;
//      anything else NOT READ, never «other»); ② through the store with its file door a stand-in that plants the readings: no account of
//      the harness asks nothing; nothing standing is NOT READ; the list that starts a read answers at once; the landing pushes the list;
//      THE RULE (nothing asked inside the kept age; an old reading read again once); ③ a stat past its deadline is NOT READ; ④ the
//      nearest folder that stands, up (the child's devOf climbs the same); ⑤ THE ONE SENTENCE: one function, every door uses it.
//   §5 slice 1b (主开发 r11393 (2)) THE OWN-ROOT ROAD: both ways at the judge (the end own: the hub's home, no mark), the machine's login
//      signed out, other storage said in the one sentence, and through the REAL child into a stand-in home.
//   §6 r11633 slice 1b's follow: M1 a sign-in stat that never settles (the named refusal within the bound, no row), an error that is not
//      «absent»; A2 another machine's row; A3 the second check; A1 the own-road words and a home reached through a link (the REAL child);
//      A5 a relative, root or empty home for either end; A6 the production root, the road OUT of the home and the side file both ways
//      (the REAL child), the page's two copies of the fact; r11635 no second press for the own end's standing refusals; A4 the name.
//   §7 r11718 U2 THE PRESS ON AN IDLE LIVE CONVERSATION: ① L1's order (the row and the hold before the end, the person's own end with the
//      files kept, CHECK and MOVE after it on the kept identities, the one remover); ② each «no turn» fact refused, nothing begun; ③ the
//      reading AGAIN after the row (a turn begun, a CLI restarted, a throw); ④ a wrapper from before the units (today's words); ⑤–⑨ L3's
//      answers (not proven ⇒ not started; not moved ⇒ started where it stands; cut ⇒ stopped, said; a throw after the end); ⑩ what stands
//      as today; ⑪ the wirings the stand-ins replace. r12010 (the full round's follow): ⑭ F1 the side file of a CLI not proven gone kept,
//      the next press's gate waits on it; ⑮ F2 the target checked before the last reading; ⑯ F4 a person's Stop during a press wins (four
//      places); ⑰ F5 where it stands when the row cannot be written back; ⑱–⑳ F6 the reading again's branches, the own login and a pool
//      member, a hub restart mid-press (the real child); ㉑ F7 the census pin (no harness states both a wrapper end bound and a resume verb).
// Run: node scripts/test-conversation-move.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync, spawn } from 'node:child_process';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';   // r12010 F6: the red controls of the reading again's branches, the own login, the start's recovery
import { DatabaseSync } from 'node:sqlite';
import { scratchDir, deadPort, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in handle's process number no process can hold (the train form's meeting with test-planted-pid-census)

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CH = require(path.join(REPO, 'src/server/conversation-holders.js'));
const RS = require(path.join(REPO, 'src/routes/sessions.js'));
const CM = require(path.join(REPO, 'src/server/conversation-move.js'));
const { ok, report } = checker();
const ROOT = scratchDir('conv-move');
const quiet = { log: () => { }, warn: () => { }, error: () => { } };
const B = 'antigravity';
const S = 'agy-aaaaaaaaaaaa', T = 'agy-bbbbbbbbbbbb';
const U = 'agy-dddddddddddd';
const NAMES = { [S]: 'Work S', [T]: 'Home T', [U]: 'Third U' };
const accounts = { get: (id) => (NAMES[id] ? { id, name: NAMES[id], backend: B, type: 'subscription' } : null), held: () => null };
let k = 0;
const ID = () => `e${String(++k).padStart(7, '0')}-0000-4000-8000-000000000000`;
const dataOf = (tag) => { const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true }); return d; };
const stoppedRow = (id, acct) => ({ status: 'stopped', backend: B, backendSessionId: id, sessionId: id, accountId: acct });

console.log('§1 THE RECORD OUTRANKS the old root\'s index row and the kept record');
{
  const d = dataOf('seam');
  const A = ID();
  CH.configure({ dataDir: d, writer: null, log: quiet });
  const rows = [stoppedRow(A, S)];
  const before = RS.heldAccountOf(B, A, rows);
  ok(before && before.accountId === S, 'RED CONTROL: with no record the seam answers the account the stopped row names (the old one)', before);
  const H = CH.shared();
  ok((await H.beginMove(B, A, { from: S, to: T })).ok === true, 'a move begins (its row durable)');
  const moving = RS.heldAccountOf(B, A, rows);
  ok(moving && moving.code === 'conversation-moving' && typeof moving.refuse === 'string', 'while it moves, a resume stating no account is refused by name', moving);
  const stated = await RS.boundElsewhereOf(B, A, T, { rows, stopped: async () => [], accounts });
  ok(!!stated && stated.code === 'conversation-moving', 'while it moves, a resume STATING the target is refused too', stated);
  ok(await H.land(B, A) === true, 'the move lands (held on the target)');
  const after = RS.heldAccountOf(B, A, rows);
  ok(after && after.accountId === T, 'landed: the seam answers the NEW account though the stopped row still names the old', after);
  const now = await RS.heldAccountOfNow(B, A, { rows, stopped: async () => [{ backend: B, backendSessionId: A, accountId: S, status: 'stopped' }] });
  ok(now && now.accountId === T, 'heldAccountOfNow (the kept copies merged) answers the new account too', now);
  const old = await RS.boundElsewhereOf(B, A, S, { rows, stopped: async () => [], accounts });
  ok(!!old && old.accountId === T && /«Home T»/.test(String(old.message)), 'a resume stating the OLD account is refused NAMING THE NEW', old);
  const fine = await RS.boundElsewhereOf(B, A, T, { rows, stopped: async () => [], accounts });
  ok(fine === null, 'a resume stating the new account passes the seam', fine);
  const L = [stoppedRow(A, S), { ...stoppedRow(A, S), status: 'live', accountId: 'agy-cccccccccccc' }, stoppedRow(ID(), S)];
  RS.holderOver(L);
  ok(L[0].accountId === T && L[1].accountId === 'agy-cccccccccccc' && L[2].accountId === S, 'the list\'s rows: the moved one names the new account; a live row keeps its own; another conversation is untouched', L.map((r) => r.accountId));
}
{
  const d = dataOf('seam-unread');
  fs.writeFileSync(path.join(d, 'conversation-holders.json'), '{ not json');
  CH.configure({ dataDir: d, writer: null, log: quiet });
  const A = ID();
  const r = RS.heldAccountOf(B, A, [stoppedRow(A, S)]);
  ok(r && r.code === 'holders_unread', 'a record that cannot be read refuses by name — never read as «no move»', r);
  const L = [stoppedRow(A, S)]; RS.holderOver(L);
  ok(L[0].accountId === S, 'an unread record changes no list row (the seam refuses instead)', L[0]);
}

console.log('§2 THE JUDGE');
let SF0 = null; const door0 = () => SF0 || (SF0 = new (require(path.join(REPO, 'src/safe-fs.js')).SafeFs)({ poolSize: 1, name: 'conv-move-suite' }));   // r11633: ONE door for every judge here
const keptOf = async () => ({ meta: { webuiSessionId: 'sess-1-1796000000000' } });
function judge(tag, over = {}) {
  const d = dataOf('judge-' + tag);
  CH.configure({ dataDir: d, writer: null, log: quiet });
  const calls = { child: [], follow: [] };
  const side = path.join(d, 'session-buffers'); fs.mkdirSync(side, { recursive: true });
  fs.writeFileSync(path.join(side, 'sess-1-1796000000000.json'), JSON.stringify({ pid: 4242, pidStart: 'l100', pidBoot: 'b1', childPid: 4343, childStart: 'l101', childBoot: 'b1', sessionId: 'x' }));
  const J = CM.create({ dataDir: d, accounts, activeSessions: new Map(), log: quiet,
    // heldNow: the real seam over a stopped row naming S (the old root's index)
    heldNow: async (b, id) => RS.heldAccountOf(b, id, [stoppedRow(id, S)]), inFlight: () => false, keptOf, follow: async (key, to) => { calls.follow.push([key, to]); return true; },
    run: async (bin, args) => { calls.child.push(args); const r = over.child ? over.child(args) : { ok: true, moved: true, children: 0, mode: args[1] }; return r === null ? { started: true, timedOut: true, stdout: '' } : { started: true, code: 0, stdout: JSON.stringify(r) + '\n' }; },
    stat: over.stat || (async () => ({})), usageDoor: over.usageDoor || null, usageBoundMs: 120, safeFs: door0, ...over.opts });
  return { J, d, calls, H: CH.shared() };
}
{
  const { J, calls, H, d } = judge('happy');
  const A = ID();
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === true && r.from === S && r.to === T && r.said === 'Now on Home T.', 'a stopped conversation moves: «Now on Home T.»', r);
  const mv = calls.child.find((x) => x[1] === 'MOVE');
  const a = mv ? JSON.parse(mv[2]) : null;
  ok(calls.child.map((x) => x[1]).join(',') === 'CHECK,MOVE' && !!a && a.from.root === path.join(d, 'agy-subs', S) && a.to.root === path.join(d, 'agy-subs', T) && a.ids.cli.pid === 4343 && a.ids.wrapper.pid === 4242, 'the child is told MOVE, both roots under the hub\'s agy-subs, the last wrapper\'s and CLI\'s identities from its side file', a);
  const row = H.rowOf(B, A);
  ok(!!row && row.state === 'held' && row.holder === T && row.from === S, 'the holder record: held on the target', row);
  ok(JSON.stringify(calls.follow) === JSON.stringify([[`${B}:${A}`, T]]), 'the kept record is asked to follow (its own writer)', calls.follow);
  const again = await J.move({ backend: B, id: A, to: T });
  ok(again.ok === false && again.code === 'same-account', 'a second press to the same account: «It is already on Home T.» (the seam now names T)', again);
}
{
  const cases = [
    ['running', (o) => ({ ...o, opts: { activeSessions: new Map([['sess-9', { backend: B, backendSessionId: '%ID%' }]]) } })],
    ['in flight', (o) => ({ ...o, opts: { inFlight: () => true } })],
    ['target-signed-out', (o) => ({ ...o, stat: async () => { throw Object.assign(new Error('no'), { code: 'ENOENT' }); } })],
  ];
  for (const [what, mk] of cases) {
    const A = ID();
    const o = mk({});
    if (o.opts && o.opts.activeSessions) for (const s of o.opts.activeSessions.values()) s.backendSessionId = A;
    const { J, calls, H } = judge('refuse-' + what.replace(/\W+/g, '-'), o);
    const r = await J.move({ backend: B, id: A, to: T });
    const code = what === 'in flight' ? 'running' : what;
    ok(r.ok === false && r.code === code && Array.isArray(r.parts) && r.parts.length >= 1, `${what}: refused by name («${code}»)`, r);
    ok(calls.child.length === 0 && H.rowOf(B, A) === null, `${what}: nothing begun — no row, no child`, { child: calls.child.length, row: H.rowOf(B, A) });
  }
  {
    const A = ID();
    const { J, d, calls, H } = judge('unproven');
    fs.writeFileSync(path.join(d, 'session-buffers', 'sess-1-1796000000000.json'), JSON.stringify({ pid: 4242, childPid: 4343 }));
    const r = await J.move({ backend: B, id: A, to: T });
    ok(r.ok === false && r.code === 'side-file-unproven' && calls.child.length === 0 && H.rowOf(B, A) === null, 'a side file without the identities\' birth: refused by name, nothing begun', r);
  }
  {
    const A = ID();
    const { J } = judge('same');
    const r = await J.move({ backend: B, id: A, to: S });
    ok(r.ok === false && r.code === 'same-account', 'the account that holds it: «It is already on …»', r);
  }
}
{
  const A = ID();
  let resolve; const reading = new Promise((r) => { resolve = r; });
  let busy = true;
  const door = { readingNow: () => (busy ? reading : null) };
  setTimeout(() => { busy = false; resolve({ ok: true }); }, 30);
  const { J } = judge('read-ends', { usageDoor: door });
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === true, 'a usage read of the source that ends within the bound: the move waits for it, then goes on', r);
}
{
  const A = ID();
  const door = { readingNow: () => new Promise(() => { }) };
  const { J, calls, H } = judge('read-holds', { usageDoor: door });
  const t0 = Date.now();
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === false && r.code === 'usage-read-running' && /Work S/.test(r.said) && Date.now() - t0 >= 100, 'a read still running past the bound: refused by name, naming the source', { r, ms: Date.now() - t0 });
  ok(calls.child.length === 0 && H.rowOf(B, A) === null, 'nothing begun while the read ran — no child at all: the wait comes before the check (r11177 K9)', calls.child.map((x) => x[1]));
}
{
  const A = ID();
  const { J, H } = judge('child-side', { child: (args) => ({ ok: false, code: 'side-file', said: 'a file beside its database', mode: args[1], under: 'none' }) });
  const r = await J.move({ backend: B, id: A, to: T });
  const row = H.rowOf(B, A);
  ok(r.ok === false && r.code === 'side-file' && /Resume it on Work S and end it without sending anything, then move it\./.test(r.said) && /It stays on Work S\./.test(r.said), 'a side file: refused naming the one act that clears it, «It stays on Work S.»', r);
  ok(row === null, 'refused by the check BEFORE the row (r11128 M1): no row written', row);
}
const CHECKED = (args) => ({ ok: true, mode: 'CHECK', children: 0, under: 'none' });
for (const [what, child] of [['cut partway', (args) => (args[1] === 'CHECK' ? CHECKED(args) : { ok: false, code: 'io', said: 'the move stopped', step: 'move', mode: args[1], under: 'this' })], ['silent', (args) => (args[1] === 'CHECK' ? CHECKED(args) : null)]]) {
  const A = ID();
  const { J, H } = judge('child-' + what.replace(/\W+/g, '-'), { child });
  const r = await J.move({ backend: B, id: A, to: T });
  const row = H.rowOf(B, A);
  ok(r.ok === false && r.code === 'unfinished', `the child ${what}: «unfinished»`, r);
  ok(!!row && row.state === 'moving' && !!row.said, `the child ${what}: the row stays MOVING, said (resumes refused by name until it finishes)`, row);
  const second = await J.move({ backend: B, id: A, to: T });
  // r11177 K5: a refusal of FINISH under «this» says the cell's ONE sentence («… cannot be finished yet. Press Switch billing again later …»);
  // a silent FINISH says «unfinished» («… Press Switch billing again to finish it …»): each names the way out
  ok(second.ok === false && second.code === 'unfinished' && second.settled === true && /Press Switch billing again/.test(second.said) && !/Resume it on/.test(second.said) && H.rowOf(B, A).state === 'moving', `the child ${what}: a second press SETTLES (FINISH asked again — still cut, it says the way out), never «in progress» when nothing runs`, second);
}
{
  const A = ID();
  let n = 0;
  const { J, H, calls } = judge('race', { opts: { inFlight: () => (++n > 1) } });
  const r = await J.move({ backend: B, id: A, to: T });
  const row = H.rowOf(B, A);
  ok(r.ok === false && r.code === 'running' && calls.child.map((x) => x[1]).join(',') === 'CHECK', 'a resume that began between the first look and the row: refused after the row, no MOVE (only the check before the row ran)', r);
  ok(!!row && row.state === 'held' && row.holder === S, 'its row went back on the source', row);
}
{
  const A = ID();
  const { J, H, calls } = judge('recover', { child: (args) => (args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : { ok: true, moved: true, mode: args[1], under: 'this' }) });
  await J.move({ backend: B, id: A, to: T });
  ok(H.rowOf(B, A).state === 'moving', 'a cut move is left moving');
  const out = await J.recover();
  ok(Array.isArray(out) && out.length === 1 && out[0].state === 'held' && out[0].on === T && calls.child.map((x) => x[1]).join(',') === 'CHECK,MOVE,FINISH', 'the boot\'s recovery runs FINISH and lands it on the target', { out, modes: calls.child.map((x) => x[1]) });
  ok(H.rowOf(B, A).state === 'held' && H.rowOf(B, A).holder === T && calls.follow.length === 1, 'held on the target, the kept record asked to follow', { row: H.rowOf(B, A), follow: calls.follow });
}

console.log('§2b A CUT MOVE IS SETTLED BY THE NEXT PRESS (r11084)');
{
  const A = ID();
  const { J, H, calls } = judge('settle-forward', { child: (args) => (args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'the move stopped', step: 'move', mode: 'MOVE', under: 'this' } : args[1] === 'CHECK' ? CHECKED(args) : { ok: true, moved: true, mode: args[1], under: 'this' }) });
  const cut = await J.move({ backend: B, id: A, to: T });
  ok(cut.code === 'unfinished' && /Press Switch billing again to finish it/.test(cut.said) && !/next start/.test(cut.said), 'a cut move says the way out (press again), never «the next start» alone', cut);
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === true && r.settled === true && r.said === 'Now on Home T.' && calls.child.map((x) => x[1]).join(',') === 'CHECK,MOVE,FINISH', 'cut after the first rename, then the press: FINISH forward — «Now on Home T.»', { r, modes: calls.child.map((x) => x[1]) });
  ok(H.rowOf(B, A).state === 'held' && H.rowOf(B, A).holder === T && calls.follow.length === 1, 'held on the target, the kept record asked to follow', H.rowOf(B, A));
}
{
  const A = ID();
  const { J, H, calls } = judge('settle-back', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : args[1] === 'MOVE' ? null : { ok: false, code: 'not-started', said: 'nothing of it stands under the target', mode: 'FINISH', under: 'none' }) });
  await J.move({ backend: B, id: A, to: T });
  ok(H.rowOf(B, A).state === 'moving', 'a move whose child gave no answer is left moving');
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === false && r.code === 'settled-back' && r.said === 'The move that was cut is undone. It stays on Work S.' && calls.child.map((x) => x[1]).join(',') === 'CHECK,MOVE,FINISH', 'cut before any rename, then the press: back — «It stays on Work S.»', r);
  ok(H.rowOf(B, A).state === 'held' && H.rowOf(B, A).holder === S && calls.follow.length === 0, 'held on the source again, nothing followed', H.rowOf(B, A));
}
{
  const A = ID();
  let release = null; const gateOpen = new Promise((r) => { release = r; });
  const { J, calls } = judge('in-flight', { opts: { run: async (bin, args) => { calls.child.push(args); await gateOpen; return { started: true, code: 0, stdout: JSON.stringify({ ok: true, moved: args[1] !== 'CHECK', children: 0, mode: args[1], under: 'none' }) + '\n' }; } } });
  const first = J.move({ backend: B, id: A, to: T });
  for (let i = 0; i < 50 && calls.child.length === 0; i++) await new Promise((r) => setTimeout(r, 10));
  const second = await J.move({ backend: B, id: A, to: T });
  ok(second.ok === false && second.code === 'move-in-progress' && calls.child.length === 1, 'a press while a move of it RUNS: «A move of it is already in progress.», nothing started twice', { second, child: calls.child.length });
  release();
  const r1 = await first;
  ok(r1.ok === true && calls.child.map((x) => x[1]).join(',') === 'CHECK,MOVE', 'the running move ends as it would have (its check, then its move — nothing twice)', r1);
  const third = await J.move({ backend: B, id: A, to: S });
  ok(third.code !== 'move-in-progress', 'its mark is cleared when it ends (a later press is judged, never «in progress»)', third);
}
{
  const A = ID();
  const { J, H, calls } = judge('settle-other', { child: (args) => (args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : args[1] === 'CHECK' ? CHECKED(args) : { ok: true, moved: true, mode: args[1], under: 'this' }) });
  await J.move({ backend: B, id: A, to: T });
  const r = await J.move({ backend: B, id: A, to: U });
  const finCall = calls.child.find((x) => x[1] === 'FINISH');
  const fin = finCall ? JSON.parse(finCall[2]) : null;
  ok(r.ok === true && r.to === T && r.said === 'An unfinished move to Home T was settled first — press again to move it to Third U. Now on Home T.', 'a press naming another target: the row\'s own direction settled first, said', r);
  ok(!!fin && fin.to.account === T && fin.from.account === S && H.rowOf(B, A).holder === T, 'the FINISH ran by the row\'s direction (S → T), not the press\'s target', fin && { from: fin.from.account, to: fin.to.account });
}

console.log('§2c THE TABLE THROUGH THE JUDGE WITH THE REAL CHILD on scratch folders (r11128 M1–M4)');
const H8 = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const realRun = async (bin, args) => { const r = spawnSync(bin, args, { encoding: 'utf8', timeout: 30000, env: { PATH: process.env.PATH || '/usr/bin:/bin', LANG: 'C.UTF-8' } }); return { started: true, code: r.status, stdout: String(r.stdout || '') }; };
const INDEX_SQL = "CREATE TABLE IF NOT EXISTS `conversation_summaries` (`conversation_id` text,`title` text NOT NULL DEFAULT \"\",`preview` text NOT NULL DEFAULT \"\",`step_count` integer NOT NULL DEFAULT 0,`last_modified_time` datetime NOT NULL,`workspace_uris` text NOT NULL,`status` text NOT NULL DEFAULT \"\",`parent_conversation_id` text NOT NULL DEFAULT \"\",`nesting_depth` integer NOT NULL DEFAULT 0,`last_user_input_time` datetime NOT NULL,PRIMARY KEY (`conversation_id`))";
function realWorld(tag, { durable = null, accts = accounts, door = null, run = null, inFlight = () => false, home = null, holder = S, judgeMod = null, unlisted = false } = {}) {   // judgeMod: a patched copy of the judge (a red control)
  const d = dataOf('real-' + tag);
  const root = (acct) => path.join(d, 'agy-subs', acct);
  // slice 1b: `home` = a stand-in of the hub's home — the machine's own login's store ('subscription'), no mark (the own-root road)
  const store = (acct) => (acct === 'subscription' && home ? path.join(home, '.gemini', 'antigravity-cli') : path.join(root(acct), '.gemini', 'antigravity-cli'));
  for (const a of [S, T]) {
    for (const sub of ['conversations', 'brain']) fs.mkdirSync(path.join(store(a), sub), { recursive: true });
    fs.writeFileSync(path.join(root(a), H8.ACCOUNT_MARK), '');
    fs.writeFileSync(path.join(root(a), H8.TOKEN_REL), 'STAND-IN', { mode: 0o600 });
  }
  if (home) { for (const sub of ['conversations', 'brain']) fs.mkdirSync(path.join(store('subscription'), sub), { recursive: true }); fs.writeFileSync(path.join(home, H8.TOKEN_REL), 'STAND-IN', { mode: 0o600 }); }
  { const x = new DatabaseSync(path.join(store(S), 'conversation_summaries.db')); x.exec(INDEX_SQL); x.close(); }
  const conv = (id, { parent = '', depth = 0, subs = [], title = 'stand-in', at = S, agent = '' } = {}) => {   // r11633: `at` = the store it is written in; r15139: `agent` = a newer program's index, its column added
    const x = new DatabaseSync(path.join(store(at), 'conversations', id + '.db')); x.exec('CREATE TABLE stand_in (k TEXT)'); x.close();
    const sg = path.join(store(at), 'brain', id, '.system_generated');
    fs.mkdirSync(path.join(sg, 'logs'), { recursive: true });
    if (subs.length) { fs.mkdirSync(path.join(sg, 'subagents'), { recursive: true }); for (const c of subs) fs.writeFileSync(path.join(sg, 'subagents', c + '.json'), JSON.stringify({ conversationId: c })); }   // the vendor's record names its own id (kb: the Antigravity store; r11246 D4 reads it)
    const ix = new DatabaseSync(path.join(store(at), 'conversation_summaries.db')); ix.exec(INDEX_SQL);
    ix.prepare('INSERT OR REPLACE INTO conversation_summaries (conversation_id, title, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, last_user_input_time) VALUES (?,?,?,?,?,?,?)').run(id, title, '2026-12-10 01:00:00.000000000+00:00', '[]', parent, depth, '2026-12-10 01:00:00.000000000+00:00');
    if (agent) { ix.exec("ALTER TABLE conversation_summaries ADD COLUMN agent_name text NOT NULL DEFAULT ''"); ix.prepare('UPDATE conversation_summaries SET agent_name = ? WHERE conversation_id = ?').run(agent, id); }   // once a world
    ix.close();
  };
  CH.configure({ dataDir: d, writer: null, log: quiet, ...(durable ? { durable } : {}) });
  const calls = [];
  const J = (judgeMod || CM).create({ dataDir: d, accounts: accts, activeSessions: new Map(), log: quiet, heldNow: unlisted ? (b, id) => RS.heldAccountOfNow(b, id, { rows: [], stopped: async () => [], holders: (x) => require(path.join(REPO, 'src/agy-discover.js')).holdersOf(x, d) }) : async (b, id) => RS.heldAccountOf(b, id, [stoppedRow(id, holder)]), inFlight,   // unlisted: no row of the list names it, as the product's list leaves a «self» row out
    keptOf: async () => null, follow: async () => true, run: async (bin, args) => { calls.push(args[1]); return run ? run(bin, args) : realRun(bin, args); }, usageDoor: door, usageBoundMs: 2000, safeFs: door0, ...(home ? { homeDir: home } : {}) });
  const has = (acct, id) => ({ db: fs.existsSync(path.join(store(acct), 'conversations', id + '.db')), brain: fs.existsSync(path.join(store(acct), 'brain', id)) });
  const mv = (id, what) => fs.renameSync(path.join(store(S), what === 'db' ? 'conversations' : 'brain', what === 'db' ? id + '.db' : id), path.join(store(T), what === 'db' ? 'conversations' : 'brain', what === 'db' ? id + '.db' : id));
  return { d, J, H: CH.shared(), calls, store, has, conv, mv };
}
for (const [what, spoil] of [
  ['only a brain', (W, A) => fs.mkdirSync(path.join(W.store(T), 'brain', A))],
  ['only a database', (W, A) => { const x = new DatabaseSync(path.join(W.store(T), 'conversations', A + '.db')); x.exec('CREATE TABLE o (k TEXT)'); x.close(); }],
  ['both', (W, A) => { fs.mkdirSync(path.join(W.store(T), 'brain', A)); const x = new DatabaseSync(path.join(W.store(T), 'conversations', A + '.db')); x.exec('CREATE TABLE o (k TEXT)'); x.close(); }],
]) {
  const W = realWorld('holds-' + what.replace(/\W+/g, '-')); const A = ID(); W.conv(A); spoil(W, A);
  const before = JSON.stringify([W.has(S, A), W.has(T, A)]);
  const r = await W.J.move({ backend: B, id: A, to: T });
  ok(r.ok === false && r.code === 'target-holds' && r.said === 'Home T already holds files of this conversation. It stays on Work S.' && W.H.rowOf(B, A) === null && W.calls.join(',') === 'CHECK', `the target holds ${what}: refused by the check BEFORE the row — no row, the words say where it stands (RED at cf604531c: a false «cut», the row kept moving)`, { r, row: W.H.rowOf(B, A), calls: W.calls });
  const r2 = await W.J.move({ backend: B, id: A, to: T });
  ok(r2.code === 'target-holds' && JSON.stringify([W.has(S, A), W.has(T, A)]) === before && W.H.rowOf(B, A) === null, `the target holds ${what}: a second press is refused the same — NOTHING split (RED at cf604531c: its FINISH moved the database, the brain stayed)`, { r2, now: [W.has(S, A), W.has(T, A)] });
}
{
  const W = realWorld('cut-after'); const A = ID(); W.conv(A);
  await W.H.beginMove(B, A, { from: S, to: T }); W.mv(A, 'brain');
  const r = await W.J.move({ backend: B, id: A, to: T });
  const row = W.H.rowOf(B, A);
  ok(r.ok === true && r.said === 'Now on Home T.' && W.calls.join(',') === 'PLAN,FINISH' && W.has(T, A).db && W.has(T, A).brain && !W.has(S, A).db && !W.has(S, A).brain && row.state === 'held' && row.holder === T, 'a move cut after the first rename, then the press: the REAL FINISH goes forward — «Now on Home T.», whole under T', { r, row, T: W.has(T, A), S: W.has(S, A) });
}
{
  const W = realWorld('cut-before'); const A = ID(); W.conv(A);
  await W.H.beginMove(B, A, { from: S, to: T });
  const r = await W.J.move({ backend: B, id: A, to: T });
  const row = W.H.rowOf(B, A);
  ok(r.ok === false && r.code === 'settled-back' && r.said === 'The move that was cut is undone. It stays on Work S.' && W.calls.join(',') === 'PLAN' && W.has(S, A).db && W.has(S, A).brain && !W.has(T, A).db && !W.has(T, A).brain && row.state === 'held' && row.holder === S, 'a move cut before any rename, then the press: the REAL FINISH moves nothing — back, «It stays on Work S.»', { r, row });
}
{
  const W = realWorld('stuck'); const A = ID(), A1 = ID();
  W.conv(A, { subs: [A1] }); W.conv(A1, { parent: A, depth: 1 });
  await W.H.beginMove(B, A, { from: S, to: T });
  W.mv(A1, 'brain'); W.mv(A1, 'db');                       // an act of THIS move: the sub-agent over, whole
  fs.mkdirSync(path.join(W.store(T), 'brain', A));         // …and the parent's brain under both: two copies
  const before = JSON.stringify([W.has(S, A), W.has(T, A), W.has(S, A1), W.has(T, A1)]);
  const r = await W.J.move({ backend: B, id: A, to: T });
  ok(r.ok === false && r.code === 'stuck' && /Work S and Home T each hold part of this conversation as two copies, so nothing was moved/.test(r.said) && W.H.rowOf(B, A).state === 'moving', 'M4: a row no press can settle says what stands where (both accounts named, nothing moved), and stays moving', { r, row: W.H.rowOf(B, A) });
  const r2 = await W.J.move({ backend: B, id: A, to: T });
  ok(r2.code === 'stuck' && JSON.stringify([W.has(S, A), W.has(T, A), W.has(S, A1), W.has(T, A1)]) === before, 'M3: a second press is refused the same, NOTHING touched (no item moves past one that cannot follow)', { r2 });
  ok(W.J.runningWith(S) === false && W.J.runningWith(T) === false && !!W.J.removalFenceOf(S) && W.J.removalFenceOf(S).code === 'account-moving', 'M4: the stuck row holds no usage read (no move RUNS), and still holds the two accounts\' removal (files stand under them)', { fence: W.J.removalFenceOf(S) });
}

{
  // r11177 K3 + K5: the stuck world AND a journal beside the parent's database — the check refuses «side-file», and since a part THIS move
  // moved stands under the target, the row stays moving (never back on S with the sub-agent under T), said in ONE true sentence
  const W = realWorld('k3-stuck-journal'); const A = ID(), A1 = ID();
  W.conv(A, { subs: [A1] }); W.conv(A1, { parent: A, depth: 1 });
  await W.H.beginMove(B, A, { from: S, to: T });
  W.mv(A1, 'brain'); W.mv(A1, 'db');
  fs.mkdirSync(path.join(W.store(T), 'brain', A));
  fs.writeFileSync(path.join(W.store(S), 'conversations', A + '.db-journal'), 'hot');
  const r = await W.J.move({ backend: B, id: A, to: T });
  const row = W.H.rowOf(B, A);
  ok(r.ok === false && row && row.state === 'moving' && W.has(T, A1).db && r.said === 'A file beside its database is left from a run of its program, so the move that was cut cannot be finished. It stays unfinished while that file is there.', 'K3 / K5 / r11205 N3 / r11214 P2: a check refusal beside a part this move moved keeps the row MOVING, said in one TRUE sentence — what stands, and that the move stays unfinished while the file is there, never «remove it» (RED at 6943bf63f: the row went back on Work S with the sub-agent under Home T; at c309019c3: «press again later», a dead end; at bd4f29a52: «removed by hand»)', { r, row });
}

console.log('§2d THE ORDER AND THE FENCES (r11128: the row before the child, R1, R4, R6, R8, the person gate)');
{
  const events = [];
  const W = realWorld('durable-order', { durable: () => { events.push('durable'); return Promise.resolve(true); }, run: async (bin, args) => { events.push(args[1]); return realRun(bin, args); } });
  const A = ID(); W.conv(A);
  const r = await W.J.move({ backend: B, id: A, to: T });
  ok(r.ok === true && events.join(',').startsWith('CHECK,durable,MOVE'), 'THE ROW DURABLE BEFORE THE CHILD MOVES: CHECK, then the row on disk, then MOVE', events);
  const events2 = [];
  const W2 = realWorld('durable-no', { durable: () => { events2.push('durable'); return Promise.resolve(false); }, run: async (bin, args) => { events2.push(args[1]); return realRun(bin, args); } });
  const A2 = ID(); W2.conv(A2);
  const r2 = await W2.J.move({ backend: B, id: A2, to: T });
  ok(r2.code === 'not-durable' && events2.join(',') === 'CHECK,durable' && W2.H.rowOf(B, A2) === null && W2.has(S, A2).db, 'a row that did not land: no MOVE, and memory takes it back (R2) — nothing moved, no row', { r2, events2, row: W2.H.rowOf(B, A2) });
}
{
  let removed = false;
  const accts = { get: (id) => (id === T && removed ? null : accounts.get(id)), held: () => null };
  let pending = true;
  const door = { readingNow: (id) => (id === S && pending ? new Promise((res) => setTimeout(() => { removed = true; pending = false; res({ ok: true }); }, 30)) : null) };
  const W = realWorld('r4', { accts, door });
  const A = ID(); W.conv(A);
  const r = await W.J.move({ backend: B, id: A, to: T });
  ok(r.code === 'target-unknown' && W.calls.join(',') === 'CHECK' && W.H.rowOf(B, A).state === 'held' && W.H.rowOf(B, A).holder === S && W.has(S, A).db, 'R4: the target removed during the usage read\'s wait — read again after the row: refused by name, the row taken back, no MOVE', { r, calls: W.calls });
}
{
  // r11177 K2 (R2 at the going back): a back whose write does not land is said as it is — at apply() (a cut move with nothing under the
  // target) and at the target read again after the row; the row stays «moving», never «undone» / «It stays on»
  let n1 = 0;
  const W = realWorld('k2-apply-back', { durable: () => Promise.resolve(++n1 === 1) });
  const A = ID(); W.conv(A);
  await W.H.beginMove(B, A, { from: S, to: T });
  const r = await W.J.move({ backend: B, id: A, to: T });
  const row = W.H.rowOf(B, A);
  const WORDS_K2 = 'Nothing of it was moved, but the record of the move could not be written, so it cannot be resumed yet. Press Switch billing again to settle it.';
  ok(r.ok === false && r.code === 'unfinished' && r.said === WORDS_K2 && row && row.state === 'moving' && W.has(S, A).db, 'K2: a going back (FINISH: nothing under the target) whose write did not land — the row stays moving and is said so (RED at 6943bf63f: «The move that was cut is undone. It stays on Work S.»)', { r, row });
  let removed = false, pending = true, n2 = 0;
  const accts = { get: (id) => (id === T && removed ? null : accounts.get(id)), held: () => null };
  const door = { readingNow: (id) => (id === S && pending ? new Promise((res) => setTimeout(() => { removed = true; pending = false; res({ ok: true }); }, 30)) : null) };
  const W2 = realWorld('k2-r4-back', { accts, door, durable: () => Promise.resolve(++n2 === 1) });
  const A2 = ID(); W2.conv(A2);
  const r2 = await W2.J.move({ backend: B, id: A2, to: T });
  const row2 = W2.H.rowOf(B, A2);
  ok(r2.ok === false && r2.code === 'unfinished' && r2.said === WORDS_K2 && row2 && row2.state === 'moving' && W2.has(S, A2).db, 'K2: the target gone after the row, its back not landed — said as it is (RED at 6943bf63f: «… It stays on Work S.» over a moving row)', { r2, row2 });
}
{
  // r11205 N5: a going back that answers false because ANOTHER writer settled the row meanwhile (not a write that did not land) — said
  // as the row now is, never «the record could not be written»
  const W = realWorld('n5-settled'); const A = ID(); W.conv(A);
  await W.H.beginMove(B, A, { from: S, to: T });
  const realBack = W.H.back;
  W.H.back = async (...a) => { await W.H.land(B, A); return realBack.apply(W.H, a); };   // another writer lands it first
  let r = null; try { r = await W.J.move({ backend: B, id: A, to: T }); } finally { W.H.back = realBack; }
  ok(r && r.ok === false && r.code === 'settled-meanwhile' && r.said === 'Another press settled this move meanwhile: it is on Home T now.' && W.H.rowOf(B, A).state === 'held', 'N5: a going back that found the row settled by another writer says the row as it now is (RED at c309019c3: «… the record of the move could not be written …»)', r);
}
{
  // r11205 N7: K2's THIRD place — a resume raced the row, and the back's write did not land: said as it is
  let n3 = 0, raced = false;
  const W = realWorld('k2-raced-back', { durable: () => Promise.resolve(++n3 === 1), inFlight: () => raced });
  const A = ID(); W.conv(A);
  const realBegin = W.H.beginMove;
  W.H.beginMove = async (...a) => { const x = await realBegin.apply(W.H, a); raced = true; return x; };   // a resume begins right after the row
  let r = null; try { r = await W.J.move({ backend: B, id: A, to: T }); } finally { W.H.beginMove = realBegin; }
  const row = W.H.rowOf(B, A);
  ok(r && r.ok === false && r.code === 'unfinished' && r.said === 'Nothing of it was moved, but the record of the move could not be written, so it cannot be resumed yet. Press Switch billing again to settle it.' && row && row.state === 'moving' && W.has(S, A).db, 'K2 at its third place: a resume raced the row, the back not landed — said as it is, the row moving', { r, row });
}
{
  // r11205 N7: the start's recovery where the row cannot be read — logged «unread» (it still moves), never «gone»
  const W = realWorld('recover-unread'); const A = ID(); W.conv(A);
  await W.H.beginMove(B, A, { from: S, to: T });
  const realRow = W.H.rowOf;
  W.H.rowOf = () => { throw new Error('the record cannot be read'); };
  let out = null; try { out = await W.J.recover(); } finally { W.H.rowOf = realRow; }
  const mine = (out || []).find((x) => x.key === `${B}:${A}`);
  ok(!!mine && mine.state === 'unread' && W.H.rowOf(B, A).state === 'moving', 'the start\'s recovery: a row that cannot be read is «unread» and left moving — never «gone» (RED at c309019c3: «gone»)', out);
}
{
  // r11177 K9: the wait for a running usage read of the source comes FIRST, then the check (it reads the folder's index), then the row
  const events = [];
  let pending = true;
  const door = { readingNow: (id) => (id === S && pending ? new Promise((res) => setTimeout(() => { pending = false; events.push('read-ended'); res({ ok: true }); }, 30)) : null) };
  const W = realWorld('k9-order', { door, run: async (bin, args) => { events.push(args[1]); return realRun(bin, args); } });
  const A = ID(); W.conv(A);
  const r = await W.J.move({ backend: B, id: A, to: T });
  ok(r.ok === true && events.join(',') === 'read-ended,CHECK,MOVE', 'K9: the usage read of the source ends FIRST, then the check, then the move (RED at 6943bf63f: the check ran while the read could be writing the index)', events);
}
for (const [cause, acct] of [['target-pooled', { id: T, name: 'Home T', backend: B, type: 'pooled' }], ['target-other-kind', { id: T, name: 'Home T', backend: 'claude', type: 'subscription' }]]) {
  const accts = { get: (id) => (id === T ? acct : accounts.get(id)), held: () => null };
  const W = realWorld('r6-' + cause, { accts });
  const A = ID(); W.conv(A);
  const r = await W.J.move({ backend: B, id: A, to: T });
  ok(r.code === cause && W.calls.length === 0 && W.H.rowOf(B, A) === null, `R6: a target that can never take it is refused by its own cause («${cause}»), never «not signed in»`, r);
}
{
  const W = realWorld('sub-own'); const P = ID(), C = ID();
  W.conv(P, { subs: [C] }); W.conv(C, { parent: P, depth: 1 });
  const r = await W.J.move({ backend: B, id: C, to: T });
  ok(r.code === 'is-sub-agent' && /sub-agent of «stand-in»/.test(r.said) && W.H.rowOf(B, C) === null, 'R7: a sub-agent\'s own conversation is refused in words that name its parent, no row', r);
}
{
  const W = realWorld('sub-own-untitled'); const P = ID(), C = ID();
  W.conv(P, { subs: [C], title: '' }); W.conv(C, { parent: P, depth: 1 });
  const r = await W.J.move({ backend: B, id: C, to: T });
  ok(r.code === 'is-sub-agent' && /sub-agent of another conversation/.test(r.said) && !r.said.includes(P) && W.H.rowOf(B, C) === null, 'R7: a parent with no title is «another conversation» — its id is never in the words (test-channel-names: no title-or-id fallback toward a person)', r);
}
{
  // r15139: a workflow's worker (its row says «self» and names no parent) — refused in words that promise nothing: its parent's move does not find it
  const OLD = mutantCopies('conv-move-self', REPO).load('src/server/conversation-move.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/conversation-move.js'), 'utf8'), "(r.parent && r.parent.id ? 'is-sub-agent-untitled' : 'is-sub-agent-unnamed')", "'is-sub-agent-untitled'", 'one sentence for both'), 'one-sentence');
  const of = async (tag, judgeMod) => { const W = realWorld(tag, judgeMod ? { judgeMod } : {}), C = ID(); W.conv(C, { agent: 'self' }); const r = await W.J.move({ backend: B, id: C, to: T }); return { r, still: W.H.rowOf(B, C) === null && W.has(S, C).db && !W.has(T, C).db }; };
  const now = await of('sub-self'), old = await of('sub-self-red', OLD), SAID = 'This is a sub-agent of another conversation, and its folder\'s index does not say which one, so it is not moved by itself.';
  ok(now.r.code === 'is-sub-agent' && now.r.said.startsWith(SAID) && now.still, 'a sub-agent whose parent the index does not name: refused, no row, nothing moved, and the words name what is not known', now);
  ok(old.r.code === 'is-sub-agent' && /and it comes along/.test(old.r.said), 'RED: with one sentence for both the words promise that it comes along with its parent', old.r);
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  ok([zh, ja].every((d) => d.includes(JSON.stringify(SAID) + ':')), 'the sentence has its zh and ja entry');
  // THE SAME WORDS IN EVERY CELL: a row such a conversation left «moving» (a hub stopped before the first rename), settled by the press — said
  // from the CHECK's own chooser, never with «{parent}» left in it
  const BARE = mutantCopies('conv-move-bare', REPO).load('src/server/conversation-move.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/conversation-move.js'), 'utf8'), "    if (c === 'is-sub-agent' && !parentTitleOf(r)) return untitledOf(r);", '', 'the plain sentence in the other cells'), 'bare');
  const cutOf = async (tag, how, judgeMod, over = false) => {
    const W = realWorld(tag, judgeMod ? { judgeMod } : {}), P = ID(), C = ID();
    if (how !== 'self') W.conv(P, { subs: [C], title: how === 'titled' ? 'Parent study' : '' });
    W.conv(C, how === 'self' ? { agent: 'self' } : { parent: P, depth: 1 });
    await W.H.beginMove(B, C, { from: S, to: T }); if (over) W.mv(C, 'brain');
    const r = await W.J.move({ backend: B, id: C, to: T }), row = W.H.rowOf(B, C);
    return { r, row, at: { S: W.has(S, C), T: W.has(T, C) } };
  };
  for (const [how, want] of [['self', SAID], ['titled', 'This is a sub-agent of «Parent study»: move that conversation, and it comes along.'], ['untitled', 'This is a sub-agent of another conversation: move that conversation, and it comes along.']]) {
    const x = await cutOf('sub-cut-' + how, how);
    ok(x.r.code === 'is-sub-agent' && x.r.said === `${want} It stays on Work S.` && x.row.state === 'held' && x.row.holder === S && x.at.S.db && x.at.S.brain && !x.at.T.db && !x.at.T.brain, `a cut move of a sub-agent (${how}) with nothing under the target goes back, said in the check's own words`, x);
  }
  // …and as a person meets it: the list has NO row of a «self» conversation, its own files say the account it stands under (routes/sessions heldByFiles)
  const U = realWorld('sub-self-unlisted', { unlisted: true }), UC = ID(); U.conv(UC, { agent: 'self' });
  const ur = await U.J.move({ backend: B, id: UC, to: T });
  ok(ur.code === 'is-sub-agent' && ur.said === `${SAID} It stays on Work S.` && U.H.rowOf(B, UC) === null && U.has(S, UC).db, 'a «self» conversation no list row names, pressed from a window still open on it: the same sentence, never «which account holds it cannot be told»', ur);
  // …and one whose holder cannot be told: the seam refuses in a RESUME's words («nothing was started», «the one to resume it on»). A move keeps
  // the seam's code and says its own sentence (round 422); driven over two real copies, one under each account
  const twoOf = async (tag, judgeMod = null) => {
    const W = realWorld(tag, { unlisted: true, judgeMod }), C = ID(), db = path.join('conversations', C + '.db'); W.conv(C);
    fs.copyFileSync(path.join(W.store(S), db), path.join(W.store(T), db));
    const r = await W.J.move({ backend: B, id: C, to: T });
    return { r, asked: W.calls.length, still: W.H.rowOf(B, C) === null && W.has(S, C).brain && !W.has(T, C).brain };
  };
  const NOT_MOVED = 'Which account holds this conversation cannot be told, so it was not moved.';
  const two = await twoOf('two-copies');
  ok(two.r.ok === false && two.r.code === 'resume-two-holders' && two.r.said === NOT_MOVED && two.r.parts.length === 1 && two.r.parts[0].key === NOT_MOVED && two.asked === 0 && two.still && [zh, ja].every((x) => x.includes(JSON.stringify(NOT_MOVED) + ':')),
    'two accounts each hold a copy: a press of Switch billing is refused in the move\'s own sentence, its key to the page, no child asked, nothing moved', two);
  const twoRed = await twoOf('two-copies-red', mutantCopies('conv-move-seam-words', REPO).load('src/server/conversation-move.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/conversation-move.js'), 'utf8'),
    "return { ...refuse('source-unknown'), code: (!held.nobody && held.code) || 'source-unknown' };", "return { ok: false, code: held.code || 'source-unknown', said: held.refuse, parts: [{ key: held.refuse, params: {} }] };", 'the seam\'s words handed on'), 'seam-words'));
  ok(twoRed.r.code === 'resume-two-holders' && /to resume it on/.test(twoRed.r.said) && !/moved/.test(twoRed.r.said), 'RED: the seam\'s words handed on, a person who pressed a move reads of a resume, and not whether it moved', twoRed.r);
  const bare = await cutOf('sub-cut-red', 'self', BARE);
  ok(bare.r.said.includes('«{parent}»'), 'RED: chosen at the check alone, the settled row said the sentence with its place for the parent left open', bare.r);
  const held = await cutOf('sub-cut-over', 'untitled', null, true);
  ok(held.r.code === 'unfinished' && held.row.state === 'moving' && held.r.said === 'Its folder\'s index now names it a sub-agent of another conversation, so the move that was cut cannot be finished. Part of it stands on Home T; it stays unfinished.', '…and one whose part already stands under the target stays unfinished, said in that cell\'s own sentence', held);
  // the second check (it became a sub-agent between the check and the move): the same chooser
  const late = judge('sub-late', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : { ok: false, code: 'is-sub-agent', said: 'it is a sub-agent', parent: { id: ID(), title: 'Parent study' }, mode: args[1], under: 'none' }) });
  const LC = ID(), lr = await late.J.move({ backend: B, id: LC, to: T });
  ok(lr.code === 'is-sub-agent' && lr.said === 'This is a sub-agent of «Parent study»: move that conversation, and it comes along. It stays on Work S.' && late.H.rowOf(B, LC).holder === S, 'the move\'s own second check names the parent too', lr);
}
{
  let release = null; const gate = new Promise((res) => { release = res; });
  const W = realWorld('r1', { run: async (bin, args) => { if (args[1] === 'FINISH') await gate; return realRun(bin, args); } });
  const A = ID(); W.conv(A);
  await W.H.beginMove(B, A, { from: S, to: T }); W.mv(A, 'brain');
  const rec = W.J.recover();
  for (let i = 0; i < 100 && !W.calls.includes('FINISH'); i++) await new Promise((r) => setTimeout(r, 10));
  const p = await W.J.move({ backend: B, id: A, to: T });
  ok(p.code === 'move-in-progress' && W.calls.filter((x) => x === 'FINISH').length === 1, 'R1: a press while the start\'s recovery settles the row is «already in progress» — no second FINISH beside it', { p, calls: W.calls });
  release();
  const out = await rec;
  ok(out.length === 1 && out[0].state === 'held' && W.has(T, A).db, 'R1: the recovery lands it', out);
}
{
  const W = realWorld('fence'); const A = ID(); W.conv(A);
  await W.H.beginMove(B, A, { from: S, to: T });
  ok(W.J.removalFenceOf(S)?.code === 'account-moving' && W.J.removalFenceOf(T)?.code === 'account-moving' && W.J.removalFenceOf('agy-eeeeeeeeeeee') === null, 'the removal fence: both accounts a moving row names are held, another is not', [W.J.removalFenceOf(S), W.J.removalFenceOf(T)]);
  const d = dataOf('fence-unread'); fs.writeFileSync(path.join(d, 'conversation-holders.json'), '{ broken');
  CH.configure({ dataDir: d, writer: null, log: quiet });
  const accts = { get: (id) => (id === 'cl-0000000001' ? { id, name: 'A Claude login', backend: 'claude', type: 'subscription' } : accounts.get(id)), held: () => null };
  const J2 = CM.create({ dataDir: d, accounts: accts, activeSessions: new Map(), log: quiet });
  ok(J2.removalFenceOf(S)?.code === 'holders_unread' && J2.removalFenceOf('cl-0000000001') === null, 'R8: a record that cannot be read holds an account of a bound harness only — a Claude login is removed as before', [J2.removalFenceOf(S), J2.removalFenceOf('cl-0000000001')]);
}
{
  const V = require(path.join(REPO, 'src/routes/vault.js'));
  const hostPort = `127.0.0.1:${await deadPort()}`;   // §81: no fixed endpoint — a port nobody holds (the verdict reads only the headers)
  const page = { host: hostPort, origin: `http://${hostPort}`, 'sec-fetch-site': 'same-origin' };
  const asked = ['Bearer vsst_' + 'a'.repeat(24), 'Bearer jbt_' + 'b'.repeat(24), 'Bearer vsak_' + 'c'.repeat(24)].map((authorization) => V.personVerdict({ headers: { ...page, authorization } }));
  ok(asked.every((v) => v && v.ok === false) && V.personVerdict({ headers: page }).ok === true, 'the route\'s person gate: a conversation\'s own bearer, a job\'s, an automation key — each refused; the owner\'s page passes', asked);
  const src = fs.readFileSync(path.join(REPO, 'src/server/account-usage-routes.js'), 'utf8');
  const at = src.indexOf("app.post('/api/accounts/conversation-move'"), gateAt = src.indexOf('personVerdict(req)', at), moveAt = src.indexOf('.move(', at);
  ok(at > 0 && gateAt > at && gateAt < moveAt, 'the route asks the person gate before the move (its first act)', { at, gateAt, moveAt });
}

console.log('§2e r11244 A: THE LANDING RECORDS WHAT IT CARRIED (the ids the child moved, inside the landing\'s one write)');
/** the record's writes, counted: each direct write opens its temp beside the file (src/store-hold.js write) */
function countWrites(file) {
  const real = fs.openSync; let n = 0;
  fs.openSync = function (p, ...rest) { if (typeof p === 'string' && p.startsWith(file + '.') && p.endsWith('.tmp')) n++; return real.call(this, p, ...rest); };
  return { get n() { return n; }, stop() { fs.openSync = real; } };
}
const SC1 = ID(), SC2 = ID();
{
  const A = ID();
  const { J, H, d } = judge('set-land', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : { ok: true, moved: true, children: 2, ids: [SC1, SC2, A, 'not-an-id', SC1], mode: args[1], under: 'this' }) });
  const file = path.join(d, 'conversation-holders.json');
  const w = countWrites(file);
  const realLand = H.land; let landWrites = null;
  H.land = async (...a) => { const before = w.n; const r = await realLand.apply(H, a); landWrites = w.n - before; return r; };
  let r = null;
  try { r = await J.move({ backend: B, id: A, to: T }); } finally { w.stop(); H.land = realLand; }
  const row = H.rowOf(B, A);
  let disk = null; try { disk = JSON.parse(fs.readFileSync(file, 'utf8')).rows[`${B}:${A}`]; } catch { disk = null; }
  ok(r.ok === true && row.state === 'held' && JSON.stringify(row.set) === JSON.stringify([SC1, SC2]), 'the landing records the ids the child moved — the conversation\'s own id, a word that is no id and a double left out (RED at 5dce14a18: no set)', row);
  ok(landWrites === 1 && w.n === 2 && !!disk && disk.state === 'held' && JSON.stringify(disk.set) === JSON.stringify([SC1, SC2]), 'INSIDE ITS ONE WRITE: the landing wrote the record once (the press twice: the moving row, then the landing), and that one write holds the held state AND the set', { landWrites, writes: w.n, disk });
}
{
  const A = ID();
  let seen = null;
  const { J, H } = judge('set-back', { child: (args) => {
    const a = JSON.parse(args[2]);
    if (args[1] === 'CHECK') return CHECKED(args);
    if (a.from.account === S) return { ok: true, moved: true, children: 1, ids: [SC1], mode: args[1], under: 'this' };   // the first move lands, carrying its sub-agent
    seen = CH.shared().rowOf(B, A);   // the second move's row, while its MOVE runs
    return { ok: false, code: 'io', said: 'the move could not begin', step: 'move', mode: args[1], under: 'none' };
  } });
  const first = await J.move({ backend: B, id: A, to: T });
  const second = await J.move({ backend: B, id: A, to: S });
  const row = H.rowOf(B, A);
  ok(first.ok === true && !!seen && seen.state === 'moving' && seen.from === T && JSON.stringify(seen.set) === JSON.stringify([SC1]), 'a move that begins keeps the last landing\'s set while it runs (RED at 5dce14a18: none)', seen);
  ok(second.ok === false && row.state === 'held' && row.holder === T && JSON.stringify(row.set) === JSON.stringify([SC1]), 'a move that goes back keeps the set as it stood — what the last landing carried', { second, row });
}
{
  const A = ID();
  const { J, H } = judge('set-empty', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : { ok: true, moved: true, children: 0, ids: [], mode: args[1], under: 'this' }) });
  const r = await J.move({ backend: B, id: A, to: T });
  const row = H.rowOf(B, A);
  ok(r.ok === true && Array.isArray(row.set) && row.set.length === 0, 'a landing that carried no sub-agent records the EMPTY set — never «no set»', row);
  const A2 = ID();
  const j2 = judge('set-unnamed');
  const r2 = await j2.J.move({ backend: B, id: A2, to: T });
  ok(r2.ok === true && j2.H.rowOf(B, A2).set === null, 'an answer that names no ids records NO set — never «it carried none»', j2.H.rowOf(B, A2));
}
{
  const A = ID();
  const { J, H } = judge('set-finish', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'the move stopped', step: 'move', mode: 'MOVE', under: 'this' } : { ok: true, moved: true, children: 1, ids: [SC2], mode: 'FINISH', under: 'this' }) });
  await J.move({ backend: B, id: A, to: T });
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === true && r.settled === true && JSON.stringify(H.rowOf(B, A).set) === JSON.stringify([SC2]), 'a cut move FINISHED forward records the ids its FINISH answered', H.rowOf(B, A));
}
{
  const d = dataOf('set-bound'); const warns = [];
  const H = CH.create({ dataDir: d, writer: null, log: { ...quiet, warn: (s) => warns.push(String(s)) } });
  const A = ID();
  await H.beginMove(B, A, { from: S, to: T });
  const many = Array.from({ length: 201 }, (_, i) => `f${String(i).padStart(7, '0')}-0000-4000-8000-000000000000`);
  ok(await H.land(B, A, { set: many }) === true && H.rowOf(B, A).set === null && warns.some((s) => s.includes('more than 200')), 'more than 200 is not a set this record keeps: none recorded, and said (never cut short in silence)', { set: H.rowOf(B, A).set, warns });
}
{
  const W = realWorld('set-real'); const A = ID(), A1 = ID();
  W.conv(A, { subs: [A1] }); W.conv(A1, { parent: A, depth: 1 });
  const r = await W.J.move({ backend: B, id: A, to: T });
  const row = W.H.rowOf(B, A);
  ok(r.ok === true && row.state === 'held' && JSON.stringify(row.set) === JSON.stringify([A1]) && W.has(T, A1).db, 'with the REAL child: the landing records the sub-agent the move carried', { r, row });
}

console.log('§2f r11246 THE SECOND MOVE AT THE JUDGE: the set handed, a member\'s own id, the members live, FINISH saying what stands');
const argOf = (calls, mode, nth = 0) => { const x = calls.child.filter((c) => c[1] === mode)[nth]; return x ? JSON.parse(x[2]) : null; };
const carrying = (M) => (args) => (args[1] === 'CHECK' ? { ...CHECKED(args), ids: [M] } : { ok: true, moved: true, children: 1, ids: [M], mode: args[1], under: 'this' });
{
  const A = ID(), M = ID();
  const { J, H, calls } = judge('second-hand', { child: carrying(M) });
  await J.move({ backend: B, id: A, to: T });   // the first move lands carrying M
  const r = await J.move({ backend: B, id: A, to: S });
  const c1 = argOf(calls, 'CHECK', 0), c2 = argOf(calls, 'CHECK', 1), m2 = argOf(calls, 'MOVE', 1);
  ok(!!c1 && !('carried' in c1), 'a first move (no row) hands no set', c1);
  ok(r.ok === true && !!c2 && c2.from.account === T && JSON.stringify(c2.carried) === JSON.stringify([M]) && !!m2 && JSON.stringify(m2.carried) === JSON.stringify([M]), 'D2: the second move hands the row\'s set to CHECK and to MOVE — the row held on the source it moves from (RED at 42b8cf504: none handed)', { c2, m2 });
  ok(H.rowOf(B, A).holder === S && JSON.stringify(H.rowOf(B, A).set) === JSON.stringify([M]), 'its landing records the set again', H.rowOf(B, A));
}
{
  const A = ID(), M = ID(); let n = 0;
  const { J, H, calls } = judge('second-finish', { child: (args) => { if (args[1] === 'CHECK') return { ...CHECKED(args), ids: [M] }; if (args[1] === 'MOVE') return ++n === 1 ? { ok: true, moved: true, children: 1, ids: [M], mode: 'MOVE', under: 'this' } : { ok: false, code: 'io', said: 'the move stopped', step: 'move', mode: 'MOVE', under: 'this' }; return { ok: true, moved: true, children: 1, ids: [M], mode: 'FINISH', under: 'this' }; } });
  await J.move({ backend: B, id: A, to: T });
  const cut = await J.move({ backend: B, id: A, to: S });
  const fin = await J.move({ backend: B, id: A, to: S });
  const f = argOf(calls, 'FINISH', 0);
  ok(cut.code === 'unfinished' && fin.ok === true && !!f && f.from.account === T && f.to.account === S && JSON.stringify(f.carried) === JSON.stringify([M]), 'D2: a cut second move — its FINISH is handed the moving row\'s set (the last landing\'s, kept by beginMove) (RED at 42b8cf504: none)', { f, fin });
}
{
  const A = ID();
  const { J, calls } = judge('second-noset');   // the stand-in names no ids: the landing records no set
  await J.move({ backend: B, id: A, to: T });
  await J.move({ backend: B, id: A, to: S });
  const c2 = argOf(calls, 'CHECK', 1);
  ok(!!c2 && !('carried' in c2), 'a row that recorded no set hands none (the index alone)', c2);
}
{
  // D1 with the REAL child: the second move cut after its first act, then its FINISH refused by the walk — said as what stands
  const W = realWorld('second-d1'); const A = ID(), A1 = ID(), X = ID();
  W.conv(A, { subs: [A1] }); W.conv(A1, { parent: A, depth: 1 });
  const m1 = await W.J.move({ backend: B, id: A, to: T });   // lands on T carrying A1 (T has no index: the vendor's, never written)
  { const x = new DatabaseSync(path.join(W.store(T), 'conversations', X + '.db')); x.exec('CREATE TABLE s (k TEXT)'); x.close(); }
  fs.mkdirSync(path.join(W.store(T), 'brain', X), { recursive: true });
  fs.writeFileSync(path.join(W.store(T), 'brain', A, '.system_generated', 'subagents', X + '.json'), JSON.stringify({ conversationId: X }));   // named on T, neither indexed nor carried
  await W.H.beginMove(B, A, { from: T, to: S });
  W.mvBack = (id) => { fs.renameSync(path.join(W.store(T), 'brain', id), path.join(W.store(S), 'brain', id)); fs.renameSync(path.join(W.store(T), 'conversations', id + '.db'), path.join(W.store(S), 'conversations', id + '.db')); };
  W.mvBack(A1);   // the cut: its first act stands on S
  const r = await W.J.move({ backend: B, id: A, to: S });
  const row = W.H.rowOf(B, A);
  ok(m1.ok === true && r.ok === false && !!row && row.state === 'moving' && r.said === 'The move was cut partway, and its sub-agents cannot be moved whole now, so it cannot be finished. Part of it stands on Work S; it stays unfinished.', 'D1: a FINISH the walk refuses beside an act of this move says what stands and that it stays unfinished — never «press again» for a state no press clears; the row stays moving (RED at 42b8cf504: «… Press Switch billing again to finish it»)', { r, row });
}
{
  const A = ID(), M = ID();
  const { J, H, calls } = judge('second-member', { child: carrying(M) });
  await J.move({ backend: B, id: A, to: T });
  const row = H.rowOf(B, M), seam = RS.heldAccountOf(B, M, [stoppedRow(M, S)]);
  ok(!!row && row.memberOf === A && row.holder === T && !!seam && seam.accountId === T, 'D7: a member\'s id answers its parent\'s row — the resume seam says the parent\'s holder, never the old root\'s index (RED at 42b8cf504: the old account)', { row, seam });
  const before = calls.child.length;
  const p = await J.move({ backend: B, id: M, to: S });
  ok(p.ok === false && p.code === 'is-sub-agent' && p.said === 'This is a sub-agent of another conversation: move that conversation, and it comes along.' && calls.child.length === before, 'D7: a press naming a member\'s id is refused before anything — a sub-agent is never moved alone', p);
  await H.beginMove(B, A, { from: T, to: S });
  const moving = RS.heldAccountOf(B, M, [stoppedRow(M, S)]);
  ok(!!moving && moving.code === 'conversation-moving', 'D7: while its parent moves, a resume of the member is refused by name', moving);
}
{
  const A = ID(), M = ID(); const sessions = new Map();
  const { J, H, calls } = judge('second-live', { child: carrying(M), opts: { activeSessions: sessions } });
  await J.move({ backend: B, id: A, to: T });
  sessions.set('sess-m', { backend: B, backendSessionId: M });   // the member resumed as a conversation of its own
  const n0 = calls.child.length;
  const r = await J.move({ backend: B, id: A, to: S });
  ok(r.ok === false && r.code === 'member-running' && r.said === 'A sub-agent of it is running as a conversation of its own — stop it, then move it. It stays on Home T.' && calls.child.length === n0 && H.rowOf(B, A).holder === T, 'D8: a member of the row\'s set running — refused before the check, no child, the row unchanged (RED at 42b8cf504: moved under it)', r);
}
{
  const A = ID(), M = ID();
  const { J, H, calls } = judge('second-live-check', { child: carrying(M), opts: { activeSessions: new Map([['sess-m', { backend: B, backendSessionId: M }]]) } });
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === false && r.code === 'member-running' && calls.child.map((x) => x[1]).join(',') === 'CHECK' && H.rowOf(B, A) === null, 'D8: a member the CHECK found, running — refused before the row (only the check ran)', r);
  let asked = 0;
  const j2 = judge('second-live-row', { child: carrying(M), opts: { inFlight: (b, id) => id === M && ++asked > 1 } });
  const A2 = ID();
  const r2 = await j2.J.move({ backend: B, id: A2, to: T });
  ok(r2.ok === false && r2.code === 'member-running' && j2.calls.child.map((x) => x[1]).join(',') === 'CHECK' && j2.H.rowOf(B, A2).state === 'held' && j2.H.rowOf(B, A2).holder === S, 'D8: a member resumed between the check and the move — refused after the row, the row back on the source', { r2, row: j2.H.rowOf(B, A2) });
}
{
  const A = ID(), M = ID(); const sessions = new Map(); let n = 0;
  const { J, H, calls } = judge('second-live-settle', { opts: { activeSessions: sessions }, child: (args) => { if (args[1] === 'CHECK') return { ...CHECKED(args), ids: [M] }; if (args[1] === 'MOVE') return ++n === 1 ? { ok: true, moved: true, children: 1, ids: [M], mode: 'MOVE', under: 'this' } : { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' }; return { ok: true, moved: true, ids: [M], mode: 'FINISH', under: 'this' }; } });
  await J.move({ backend: B, id: A, to: T });
  await J.move({ backend: B, id: A, to: S });   // cut: moving, its set [M]
  sessions.set('sess-m', { backend: B, backendSessionId: M });
  const r = await J.move({ backend: B, id: A, to: S });
  ok(r.ok === false && r.code === 'member-running' && r.said === 'A sub-agent of it is running as a conversation of its own, so the move that was cut cannot be finished yet. Stop it, then press Switch billing again.' && !calls.child.some((x) => x[1] === 'FINISH') && H.rowOf(B, A).state === 'moving', 'D8: settle tests the moving row\'s members first — no FINISH under a live one, the row stays moving', r);
}
{
  const A = ID();
  const { J } = judge('second-alive', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : { ok: false, code: 'running', said: 'the conversation\'s program is still running', live: [4343], mode: 'MOVE', under: 'none' }) });
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === false && r.code === 'running' && r.said === 'The program of its last run is still alive, so it was not moved. Move it once that program has ended. It stays on Work S.', 'D8: the child\'s gate on a stopped row names what runs — its last program, never «stop it» (RED at 42b8cf504: «It is running — stop it, then move it.»)', r);
  const A2 = ID();
  const j2 = judge('second-finish-alive', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : { ok: false, code: 'running', said: 'alive', mode: 'FINISH', under: 'this' }) });
  await j2.J.move({ backend: B, id: A2, to: T });
  const r2 = await j2.J.move({ backend: B, id: A2, to: T });
  ok(r2.said === 'The program of its last run is still alive, so the move that was cut cannot be finished yet. Press Switch billing again once it has ended.', 'D8: the same in FINISH — no «stop it» where nothing offers a Stop (RED at 42b8cf504)', r2);
}
{
  const A = ID();
  const { J } = judge('second-first', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : null) });
  await J.move({ backend: B, id: A, to: T });
  const r = await J.move({ backend: B, id: A, to: U });
  ok(r.ok === false && r.code === 'unfinished' && !/settled first/.test(r.said), '«settled first» is said only where the FINISH landed or went back — never over a move still cut (RED at 42b8cf504)', r);
  const A2 = ID();
  const j2 = judge('second-stuck', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : { ok: false, code: 'two-copies', said: 'both', mode: 'FINISH', under: 'this' }) });
  await j2.J.move({ backend: B, id: A2, to: T });
  const r2 = await j2.J.move({ backend: B, id: A2, to: T });
  ok(r2.code === 'stuck' && r2.said === 'Work S and Home T each hold part of this conversation as two copies, so nothing was moved. VibeSpace moves neither copy; it stays unfinished while both stand.', 'stuck says what stands and that VibeSpace moves neither copy — it tells no one to remove a copy (RED at 42b8cf504: «until one copy is removed by hand»)', r2);
}

console.log('§2g r11322 THE FOLLOW: a walk that did not finish never sends the row back (F1); a state no press clears is never told «press again» (F2); the D7 tie (F3 c)');
{
  // F1 through the REAL child: a first move whose index child G no list names, cut after G moved; then the index cannot be opened
  const W = realWorld('f1-split'); const A = ID(), G = ID();
  W.conv(A); W.conv(G, { parent: A, depth: 1 });
  await W.H.beginMove(B, A, { from: S, to: T });
  W.mv(G, 'brain'); W.mv(G, 'db');   // the cut: G over whole
  const ix = path.join(W.store(S), 'conversation_summaries.db'); fs.unlinkSync(ix); fs.mkdirSync(ix);   // the index cannot be opened now
  const r = await W.J.move({ backend: B, id: A, to: T });
  const row = W.H.rowOf(B, A);
  ok(r.ok === false && !!row && row.state === 'moving' && W.has(T, G).db && W.has(S, A).db && r.said === 'Its folder\'s index cannot be read, so its sub-agents cannot be told. The move that was cut stays unfinished; until it is finished it cannot be resumed.', 'F1: a walk refused before it learned the whole set — the row STAYS MOVING (G under the target, A on the source), never back: no split (RED at 491168355: back on Work S with G under Home T); r11328 (a): an index that stands unreadable says no «press again»', { r, row });
}
{
  // F2 through the REAL child: a record of its sub-agents that is not a record, beside an act of the move — the exact finish-members sentence
  const W = realWorld('f2-record'); const A = ID(), A1 = ID();
  W.conv(A, { subs: [A1] }); W.conv(A1, { parent: A, depth: 1 });
  const m1 = await W.J.move({ backend: B, id: A, to: T });   // lands on T carrying A1
  fs.writeFileSync(path.join(W.store(T), 'brain', A, '.system_generated', 'subagents', A1 + '.json'), 'not a record');
  await W.H.beginMove(B, A, { from: T, to: S });
  fs.renameSync(path.join(W.store(T), 'brain', A1), path.join(W.store(S), 'brain', A1)); fs.renameSync(path.join(W.store(T), 'conversations', A1 + '.db'), path.join(W.store(S), 'conversations', A1 + '.db'));   // the cut's first act
  const r = await W.J.move({ backend: B, id: A, to: S });
  ok(m1.ok === true && r.ok === false && W.H.rowOf(B, A).state === 'moving' && r.said === 'The move was cut partway, and its sub-agents cannot be moved whole now, so it cannot be finished. Part of it stands on Work S; it stays unfinished.', 'F2: an unreadable record of its sub-agents beside an act of the move says what stands — never «press again later» (RED at 491168355: «… Press Switch billing again later …»)', r);
}
{
  // F2 at CHECK: each new code names its door in a sentence of its own, never only «The move did not happen»
  for (const [code, words] of [
    ['sub-agent-record-unread', 'A record of its sub-agents in its history cannot be read, so it cannot be moved whole. It stays on Work S.'],
    ['sub-agent-list-failed', 'The list of its sub-agents could not be read just now. Try again in a minute. It stays on Work S.'],   // r11328 (d): no «not moved»
  ]) {
    const A = ID();
    const { J } = judge('f2-check-' + code, { child: (args) => ({ ok: false, code, said: 'the list', mode: args[1], under: 'none' }) });
    const r = await J.move({ backend: B, id: A, to: T });
    ok(r.ok === false && r.code === code && r.said === words, `F2: CHECK refusing «${code}» says its own sentence (RED at 491168355: «The move did not happen.»)`, r);
  }
  // …and in FINISH where what stands is NOT known (F1's cell): a code no press clears says it stays unfinished — no «press again»
  const A = ID();
  const { J } = judge('f2-unknown', { child: (args) => (args[1] === 'CHECK' ? CHECKED(args) : args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : { ok: false, code: 'sub-agent-record-differs', said: 'differs', mode: 'FINISH', under: 'unknown' }) });
  await J.move({ backend: B, id: A, to: T });
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === false && r.said === 'Its history names a sub-agent whose own record gives another id, so it cannot be moved whole. The move that was cut stays unfinished; until it is finished it cannot be resumed.' && !/press/i.test(r.said), 'F2: in FINISH under «unknown» a code no press clears never says «press again» (RED at 491168355: «… Press Switch billing again to finish it …»)', r);
}
{
  // F3 (c): two rows name one member — the row whose move began LATER answers it (a regression to the first found would answer the older)
  // BOTH orders of the rows: a regression to the first found is red in one, to the last found in the other
  for (const laterFirst of [false, true]) {
    const H = CH.create({ dataDir: dataOf('f3-tie-' + laterFirst), writer: null, log: quiet });
    const A1 = ID(), A2 = ID(), M = ID();
    const earlier = async () => { await H.beginMove(B, A1, { from: S, to: T, now: 1000 }); await H.land(B, A1, { set: [M] }); };
    const later = async () => { await H.beginMove(B, A2, { from: S, to: U, now: 2000 }); await H.land(B, A2, { set: [M] }); };
    if (laterFirst) { await later(); await earlier(); } else { await earlier(); await later(); }
    const row = H.rowOf(B, M);
    ok(!!row && row.memberOf === A2 && row.holder === U, `F3 (c): a member two rows name answers the row whose move began LATER (its \`at\`) — the later row written ${laterFirst ? 'first' : 'second'}`, row);
  }
}

console.log('§2h r11328 THE TRAIN UNIT: the moving row names every member the check found; the seam and settle read them; the parent named; the words that stand; the wirings');
{
  // 1 + 2: a FIRST move — its member M only the CHECK found — the moving row names it, in beginMove's ONE write; the seam refuses M while
  // the move runs and while it stays cut; land drops it
  const A = ID(), M = ID(); let seen = null, n = 0;
  const { J, H, d } = judge('checked', { child: (args) => { if (args[1] === 'CHECK') return { ...CHECKED(args), ids: [M] }; seen = CH.shared().rowOf(B, A); return ++n === 1 ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : { ok: true, moved: true, ids: [M], mode: args[1], under: 'this' }; } });
  const file = path.join(d, 'conversation-holders.json');
  const w = countWrites(file);
  const cut = await J.move({ backend: B, id: A, to: T });
  w.stop();
  const seam = RS.heldAccountOf(B, M, [stoppedRow(M, S)]);
  ok(cut.code === 'unfinished' && !!seen && seen.state === 'moving' && JSON.stringify(seen.checked) === JSON.stringify([M]) && w.n === 2, '1: the moving row names the member the check found, written in beginMove\'s one write (the cut press writes twice: the row, then its said) (RED at f77cefb81: no checked)', { seen, writes: w.n });
  ok(!!seam && seam.code === 'conversation-moving', '2: the seam refuses that member while the move stays cut — never started under the move (RED at f77cefb81: no row named it)', seam);
  const fin = await J.move({ backend: B, id: A, to: T });
  ok(fin.ok === true && H.rowOf(B, A).checked === null && JSON.stringify(H.rowOf(B, A).set) === JSON.stringify([M]), '1: land drops checked and writes set from the answer', H.rowOf(B, A));
}
{
  // 3: settle's live test reads checked — a first move's member running as its own conversation holds the FINISH
  const A = ID(), M = ID(); const sessions = new Map(); let n = 0;
  const { J, H, calls } = judge('checked-live', { opts: { activeSessions: sessions }, child: (args) => { if (args[1] === 'CHECK') return { ...CHECKED(args), ids: [M] }; return ++n === 1 ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : { ok: true, moved: true, ids: [M], mode: args[1], under: 'this' }; } });
  await J.move({ backend: B, id: A, to: T });
  sessions.set('sess-m', { backend: B, backendSessionId: M });
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.code === 'member-running' && !calls.child.some((x) => x[1] === 'FINISH') && H.rowOf(B, A).state === 'moving', '3: settle tests a first move\'s member live (checked) — no FINISH under it (RED at f77cefb81: FINISH ran)', r);
}
{
  // 4: a member's refusal names its PARENT by the list's title — at the seam while the parent moves, and at the judge for the member's own press
  const A = ID(), M = ID();
  const { J, H } = judge('parent-named', { child: carrying(M), opts: { titleOf: (b, id) => (id === A ? 'Parent study' : '') } });
  await J.move({ backend: B, id: A, to: T });
  const p = await J.move({ backend: B, id: M, to: S });
  ok(p.code === 'is-sub-agent' && p.said === 'This is a sub-agent of «Parent study»: move that conversation, and it comes along.', '4: the press on a member names its parent by its title (RED at f77cefb81: «another conversation»)', p);
  await H.beginMove(B, A, { from: T, to: S });
  RS.sweepMerge([{ status: 'stopped', backend: B, backendSessionId: A, sessionId: A, name: 'Parent study', accountId: T }], []);
  const seam = RS.heldAccountOf(B, M, [stoppedRow(M, S)]);
  ok(!!seam && seam.code === 'conversation-moving' && seam.refuse === 'This is a sub-agent of «Parent study», whose move is not finished: press Switch billing on that conversation to finish it.' && !!seam.i18n && seam.i18n.params.parent === 'Parent study', '4: while the parent moves, the seam\'s words for its member name the parent as the one to press, its key and params for the page (RED at f77cefb81: «This conversation\'s move …»)', seam);
  RS.sweepMerge([{ status: 'stopped', backend: B, backendSessionId: A, sessionId: A, name: '', accountId: T }], []);
  const seam2 = RS.heldAccountOf(B, M, [stoppedRow(M, S)]);
  ok(!!seam2 && seam2.refuse === 'This is a sub-agent of another conversation whose move is not finished: press Switch billing on that conversation to finish it.' && !seam2.refuse.includes(A), '4: a parent with no title is «another conversation» — never its id', seam2);
  RS.sweepMerge([], []);
}
{
  // (a), (c), (d), 5: each code's own sentence where it stands — CHECK, FINISH «this» and FINISH «unknown»
  const at = async (code, mode, under) => { const A = ID(); const { J } = judge('words-' + code + '-' + mode + '-' + under, { child: (args) => (args[1] === 'CHECK' ? (mode === 'CHECK' ? { ok: false, code, said: 'x', mode: 'CHECK', under: 'none' } : CHECKED(args)) : args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : { ok: false, code, said: 'x', mode: 'FINISH', under }) }); const r = await J.move({ backend: B, id: A, to: T }); return mode === 'CHECK' ? r : J.move({ backend: B, id: A, to: T }); };
  const busy = await at('index-busy', 'CHECK');
  ok(busy.said === 'Its folder\'s index could not be read just now, so its sub-agents cannot be told. Try again in a minute. It stays on Work S.', '(a): index-busy at CHECK — the moment\'s failure and its door (RED at f77cefb81: «The move did not happen.»)', busy);
  const busyThis = await at('index-busy', 'FINISH', 'this');
  ok(busyThis.said === 'The move was cut partway and cannot be finished yet. Press Switch billing again later; until it is finished it cannot be resumed.', '(a): index-busy in FINISH «this» keeps «press again later» (the moment passes)', busyThis);
  const standUnknown = await at('index-not-read', 'FINISH', 'unknown');
  ok(standUnknown.said === 'Its folder\'s index cannot be read, so its sub-agents cannot be told. The move that was cut stays unfinished; until it is finished it cannot be resumed.' && !/press/i.test(standUnknown.said), '(a): the index that STANDS unreadable in FINISH «unknown» — no «press again» (RED at f77cefb81: «… Press Switch billing again to finish it …»)', standUnknown);
  const absent = await at('index-absent', 'CHECK');
  ok(absent.said === 'Work S has no index of its conversations yet, so its sub-agents cannot be told. Once it has one, press Switch billing again. It stays on Work S.', '(c): index-absent names the press that finishes it once that account has an index (RED at f77cefb81)', absent);
  const absentThis = await at('index-absent', 'FINISH', 'this');
  ok(absentThis.said === 'Work S has no index of its conversations yet, so the move that was cut cannot be finished now. Part of it stands on Home T; once Work S has one, press Switch billing again.', '(c): …and in FINISH «this»', absentThis);
  const failed = await at('sub-agent-list-failed', 'FINISH', 'unknown');
  ok(!failed.said.includes('not moved') && failed.said.startsWith('The list of its sub-agents could not be read just now. Try again in a minute. The move was cut partway.'), '(d): no «so it was not moved» beside «the move was cut partway» (RED at f77cefb81)', failed);
  const link = await at('link', 'CHECK');
  ok(link.said === 'A folder or file of this conversation is a link, so VibeSpace does not move it. It stays on Work S.', '5: a link names itself at CHECK (RED at f77cefb81: «The move did not happen.»)', link);
}
{
  // (e) through the REAL child: a cut that moved NOTHING and a record gone bad since — the row goes BACK and the conversation can be resumed
  const W = realWorld('e-back'); const A = ID(), A1 = ID();
  W.conv(A, { subs: [A1] }); W.conv(A1, { parent: A, depth: 1 });
  await W.H.beginMove(B, A, { from: S, to: T });   // the cut: nothing moved
  fs.writeFileSync(path.join(W.store(S), 'brain', A, '.system_generated', 'subagents', A1 + '.json'), 'not a record');   // gone bad since
  const r = await W.J.move({ backend: B, id: A, to: T });
  const row = W.H.rowOf(B, A), seam = RS.heldAccountOf(B, A, [stoppedRow(A, S)]);
  ok(r.ok === false && row.state === 'held' && row.holder === S && !!seam && seam.accountId === S && W.has(S, A).db && W.has(S, A1).db, '(e): the lists\' refusal after the whole set is known proves «none» — the row goes BACK on Work S and the conversation resumes there (RED at f77cefb81: the row kept moving, never resumable)', { r, row, seam });
}
{
  // 8: THE THREE WIRINGS, read in the source the hub runs (each one line; each leg red when its line is gone — the red control mutates them)
  const routes = fs.readFileSync(path.join(REPO, 'src/server/account-usage-routes.js'), 'utf8');
  const del = routes.indexOf("app.delete('/api/accounts/:id'"), fence = routes.indexOf('removalFenceOf(req.params.id)', del), firstAct = routes.indexOf('accounts.get(req.params.id)', del);
  ok(del > 0 && fence > del && fence < firstAct && /if \(f\) return res\.status\(409\)/.test(routes.slice(fence, firstAct)), '8 (i): DELETE /api/accounts/:id asks the removal fence FIRST and answers 409 by its words', { del, fence, firstAct });
  const wc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const fk = /const flightKey = \(h\) => `\$\{backend\}\|\$\{h \|\| ''\}\|\$\{data\.resumeId\}`;/.test(wc), rk = /function resumeInFlight\(backend, id, hostId = ''\) \{ return !!liveInFlight && liveInFlight\.has\(`\$\{backend\}\|\$\{hostId \|\| ''\}\|\$\{id\}`\); \}/.test(wc);
  ok(fk && rk, '8 (ii): the resume guard\'s flightKey and resumeInFlight\'s key are ONE shape — backend|host|id', { fk, rk });
  const mv = routes.indexOf("app.post('/api/accounts/conversation-move'"), bc = routes.indexOf("broadcastAll({ type: 'conversation-moved'", mv);
  const appJs = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8');
  ok(mv > 0 && bc > mv && /if \(msg\.type === 'conversation-moved'\) this\.sidebar\?\.refresh\?\.\(\)/.test(appJs), '8 (iii): the move route broadcasts conversation-moved and every page\'s handler reads its list again', { mv, bc });
}

console.log('§2i r11423 THE FOLLOW: R1 a row the release wrote tests its members live before FINISH (r11565: a check with NO reply moves nothing); R2 the words; R3 the member words\' road, back, the restart');
{
  // R1: a cut move in 2.369.442's shape (no checked members), its member M alive — FINISH's own check (PLAN) answers M first: nothing moves
  const A = ID(), M = ID(); const sessions = new Map([['sess-m', { backend: B, backendSessionId: M }]]);
  const { J, H, calls } = judge('r1-live', { opts: { activeSessions: sessions }, child: (args) => (args[1] === 'PLAN' ? { ok: true, mode: 'PLAN', ids: [M], under: 'this' } : { ok: true, moved: true, ids: [M], mode: args[1], under: 'this' }) });
  await H.beginMove(B, A, { from: S, to: T });   // the release's row: no checked
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.code === 'member-running' && calls.child.map((x) => x[1]).join(',') === 'PLAN' && H.rowOf(B, A).state === 'moving', 'R1: a moving row with no checked members — FINISH\'s own check answers its members first, the live one holds it: NO FINISH, the row stays moving (RED at eed3569cf: FINISH ran under a live member)', { r, modes: calls.child.map((x) => x[1]) });
  const A2 = ID();
  const j2 = judge('r1-refused', { child: (args) => (args[1] === 'PLAN' ? { ok: false, code: 'not-started', said: 'nothing stands', mode: 'PLAN', under: 'none' } : { ok: true, moved: true, mode: args[1], under: 'this' }) });
  await j2.H.beginMove(B, A2, { from: S, to: T });
  const r2 = await j2.J.move({ backend: B, id: A2, to: T });
  ok(r2.code === 'settled-back' && r2.said === 'The move that was cut is undone. It stays on Work S.' && j2.calls.child.map((x) => x[1]).join(',') === 'PLAN' && j2.H.rowOf(B, A2).holder === S, 'R1: PLAN\'s refusal is FINISH\'s own, placed by the table (here: nothing stood — back, said)', r2);
  // r11565 (the round's (1)): FINISH's own check gives NO reply — a timeout, a throw: the move stays as cut, said unfinished, FINISH never run
  for (const [what, child] of [
    ['a timeout', (args) => (args[1] === 'PLAN' ? null : { ok: true, moved: true, mode: args[1], under: 'this' })],
    ['a throw', (args) => { if (args[1] === 'PLAN') throw new Error('the check died'); return { ok: true, moved: true, mode: args[1], under: 'this' }; }],
  ]) {
    const A3 = ID();
    const j3 = judge('r1-silent-' + what.replace(/\W+/g, '-'), { child });
    await j3.H.beginMove(B, A3, { from: S, to: T });
    const r3 = await j3.J.move({ backend: B, id: A3, to: T });
    ok(r3.ok === false && r3.code === 'unfinished' && j3.calls.child.map((x) => x[1]).join(',') === 'PLAN' && j3.H.rowOf(B, A3).state === 'moving',
      `R1 (r11565): ${what} at FINISH's own check — the move stays as cut, said unfinished, FINISH never run (RED at eed3569cf: FINISH ran)`, { r3, modes: j3.calls.child.map((x) => x[1]), row: j3.H.rowOf(B, A3) });
  }
}
{
  // R2: (a) an ACCOUNT's store folder that is a link, at CHECK; (b) a link in FINISH's «unknown» cell; (c) the brain folder's standing error
  const at = async (ans, mode) => { const A = ID(); const { J } = judge('r2-' + ans.code + '-' + mode, { child: (args) => (args[1] === 'CHECK' ? (mode === 'CHECK' ? { ...ans, mode: 'CHECK' } : CHECKED(args)) : args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'this' } : args[1] === 'PLAN' ? { ok: true, mode: 'PLAN', ids: [], under: 'this' } : { ...ans, mode: 'FINISH' }) }); const r = await J.move({ backend: B, id: A, to: T }); return mode === 'CHECK' ? r : J.move({ backend: B, id: A, to: T }); };
  const a = await at({ ok: false, code: 'store-link', end: 'to', said: 'x', under: 'unknown' }, 'CHECK');
  ok(a.said === 'A folder of Home T\'s Antigravity files is a link, so VibeSpace does not move conversations to it. It stays on Work S.', 'R2 (a): a link on the TARGET account\'s store is said as that account\'s folder, never «of this conversation» (RED at eed3569cf)', a);
  const b = await at({ ok: false, code: 'link', said: 'x', under: 'unknown' }, 'FINISH');
  ok(b.said === 'A folder or file of it is a link, so the move that was cut cannot be finished. It stays unfinished.', 'R2 (b): a link in FINISH\'s «unknown» cell says FINISH\'s own sentence — never «does not move it» where part may have moved (RED at eed3569cf)', b);
  const c = await at({ ok: false, code: 'history-folder-blocked', said: 'x', under: 'none' }, 'CHECK');
  ok(c.said === 'A folder of its history cannot be read, so it cannot be moved whole. It stays on Work S.', 'R2 (c): a standing error on its history\'s folder is said so — never «a record of its sub-agents» (RED at eed3569cf)', c);
}
{
  // R2 (d) + R3: the member's words while its parent's move RUNS (no press) and while it is CUT (the press), through BOTH doors with their key
  const d = dataOf('r2d'); CH.configure({ dataDir: d, writer: null, log: quiet });
  const A = ID(), M = ID(); let release = null; const gateOpen = new Promise((res) => { release = res; });
  const J = CM.configure({ dataDir: d, accounts, activeSessions: new Map(), log: quiet, heldNow: async (b, id) => RS.heldAccountOf(b, id, [stoppedRow(id, S)]), inFlight: () => false, keptOf, follow: async () => true, stat: async () => ({}),
    run: async (bin, args) => { if (args[1] === 'MOVE') { await gateOpen; return { started: true, code: 0, stdout: JSON.stringify({ ok: true, moved: true, ids: [M], mode: 'MOVE', under: 'this' }) + '\n' }; } return { started: true, code: 0, stdout: JSON.stringify({ ok: true, mode: args[1], children: 1, ids: [M], under: 'none' }) + '\n' }; } });
  const side = path.join(d, 'session-buffers'); fs.mkdirSync(side, { recursive: true }); fs.writeFileSync(path.join(side, 'sess-1-1796000000000.json'), JSON.stringify({ pid: 4242, pidStart: 'l100', pidBoot: 'b1', childPid: 4343, childStart: 'l101', childBoot: 'b1', sessionId: 'x' }));
  RS.sweepMerge([{ status: 'stopped', backend: B, backendSessionId: A, sessionId: A, name: 'Parent study', accountId: S }], []);
  const moving = J.move({ backend: B, id: A, to: T });   // runs: held inside its MOVE
  for (let i = 0; i < 50 && !(CH.shared().rowOf(B, M)); i++) await new Promise((res) => setTimeout(res, 10));
  const running = RS.heldAccountOf(B, M, [stoppedRow(M, S)]);
  ok(!!running && running.refuse === 'This is a sub-agent of «Parent study», which is being moved to another account right now. It can be resumed once that move has ended.' && !/press/i.test(running.refuse), 'R2 (d): while the parent\'s move RUNS, the member\'s words tell no press (a press would only answer «in progress») (RED at eed3569cf)', running);
  release(); await moving;
  await CH.shared().beginMove(B, A, { from: T, to: S, checked: [M] });   // now a CUT move (nothing runs)
  const cut = await RS.boundElsewhereOf(B, M, S, { rows: [stoppedRow(M, S)], stopped: async () => [], accounts });
  ok(!!cut && cut.refuse === 'This is a sub-agent of «{parent}», whose move is not finished: press Switch billing on that conversation to finish it.' && cut.params && cut.params.parent === 'Parent study' && /«Parent study»/.test(cut.message), 'R3: the member\'s words reach the page through the STATED-account door with their key and params (ws-create builds the reader\'s sentence from them)', cut);
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8'), wc = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  ok(zh.includes(JSON.stringify(cut.refuse) + ':') && ja.includes(JSON.stringify(cut.refuse) + ':') && wc.includes("...(held.i18n ? { i18n: held.i18n } : {})"), 'R3: …and through the NO-account door (ws-create forwards the seam\'s i18n), so a zh or ja reader gets the sentence (both dictionaries carry its key)', null);
  RS.sweepMerge([], []); CM.configure({ dataDir: d, accounts, activeSessions: new Map(), log: quiet });
}
{
  // R3: back() drops the checked members; a moving row with them is read back from disk by a new record (a restart)
  const d = dataOf('r3-rows'); const H = CH.create({ dataDir: d, writer: null, log: quiet });
  const A = ID(), M = ID(), A2 = ID(), M2 = ID();
  await H.beginMove(B, A, { from: S, to: T, checked: [M] });
  await H.back(B, A, { said: 'refused' });
  let disk = null; try { disk = JSON.parse(fs.readFileSync(path.join(d, 'conversation-holders.json'), 'utf8')).rows[`${B}:${A}`]; } catch { disk = null; }
  ok(H.rowOf(B, A).checked === null && !!disk && !('checked' in disk) && H.rowOf(B, M) === null, 'R3: back() drops the checked members — in memory and on disk; the member no longer answers its parent\'s row', { row: H.rowOf(B, A), disk });
  await H.beginMove(B, A2, { from: S, to: T, checked: [M2] });
  const H2 = CH.create({ dataDir: d, writer: null, log: quiet });   // the hub started again: the record read from disk
  ok(JSON.stringify(H2.rowOf(B, A2).checked) === JSON.stringify([M2]) && H2.rowOf(B, M2) && H2.rowOf(B, M2).memberOf === A2, 'R3: a moving row with checked members, read back from disk after a restart, still names them (the seam refuses M2 there too)', H2.rowOf(B, A2));
}

console.log('§3 THE READ DOOR: no read of an account a move names starts');
{
  const DOOR = require(path.join(REPO, 'src/server/cli-usage-door.js'));
  const cache = path.join(ROOT, 'usage-cache'); fs.mkdirSync(cache, { recursive: true });
  const door = DOOR.createCliUsageDoor({ accounts, harnessOf: (id) => require(path.join(REPO, 'src/harnesses')).get(id), cliCmds: { check: async () => null }, cacheDir: cache,
    log: () => { }, movingOf: (id) => (id === S ? { key: `${B}:x`, from: S, to: T } : null) });
  const r = await door.read(S, { person: true });
  ok(!!r && r.ok === false && r.code === 'account-moving' && r.status === 409, 'a person\'s read of an account a move names is refused by name', r);
  ok(door.readingNow(S) === null && door.readingNow(T) === null, 'readingNow: null with no read in flight');
}

console.log('§4 slice 1b (主开发 r11393 (a)): THE STORAGE FACT — a pure verdict of two readings, read off the loop, kept, NOT READ its own state');
const homeWas4 = process.env.HOME;   // r11633 A7: put back whichever way the section ends
try {
  const { AccountManager, storageVerdictOf } = require(path.join(REPO, 'src/accounts.js'));
  const AGY = require(path.join(REPO, 'src/harnesses/antigravity.js'));
  // ① THE VERDICT IS PURE: two device numbers handed in (no second device needed); anything that is not a number is NOT READ
  ok(storageVerdictOf(5, 5) === 'same' && storageVerdictOf(5, 6) === 'other', '① the verdict: equal readings are one storage, two readings two storages');
  ok([[null, 5], [5, null], [undefined, 5], ['5', 5], [NaN, 5], [5, Infinity]].every(([a, b]) => storageVerdictOf(a, b) === 'unread'), '① a reading not had (null, none, a string, not finite) is NOT READ — never «other»');
  // ② the wiring: the store's file door is a stand-in that PLANTS the two readings by path and counts its asks
  const mk = (plant) => {
    const asks = [];
    const door = { call: async (op, pl) => {
      asks.push({ op, path: pl && pl.path });
      const r = op === 'stat' && pl && typeof pl.path === 'string' ? plant(pl.path) : undefined;
      if (r instanceof Error) throw r;
      if (r && typeof r === 'object') return r;
      throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    } };
    const data = path.join(ROOT, 'acc4-' + Math.random().toString(36).slice(2, 8)); fs.mkdirSync(data, { recursive: true });
    let pushes = 0;
    const am = new AccountManager({ dataDir: data, safeFs: () => door, onChange: () => { pushes++; } });
    return { am, asks, data, pushes: () => pushes };
  };
  // r11633 A7: the section's OWN scratch home, set before any account is built (the machine login's store is read under it), put back after
  const HOME4 = path.join(ROOT, 'home-s4'); fs.mkdirSync(HOME4, { recursive: true });
  process.env.HOME = HOME4;
  const machineStore = path.dirname(path.join(AGY.creds ? AGY.creds.sharedHome() : require('node:os').homedir(), AGY.TOKEN_REL));
  ok(machineStore.startsWith(HOME4 + path.sep), 'A7: the section reads its OWN scratch home, never the real one', machineStore);
  const storageAsks = (asks) => asks.filter((a) => a.op === 'stat' && (a.path.endsWith(path.sep + 'agy-subs') || a.path === machineStore)).length;
  // r11633 A7: each wait waits on its EFFECT (bounded 3 s), never a fixed time
  const waitFor = async (fn, ms = 3000) => { const t0 = Date.now(); for (;;) { const v = fn(); if (v) return v; if (Date.now() - t0 > ms) return v; await new Promise((r) => setTimeout(r, 15)); } };
  const landed = (w) => [...w.am._storage.values()].every((st) => st.read && !st.inflight) && !w.am._rowsSoon;   // the read landed and its push went
  {
    let plant = () => undefined;   // phase 0: nothing stands — every stat ENOENT up to the root
    const w = mk((p) => plant(p));
    ok(!('antigravity' in w.am.list().homeStorage) && storageAsks(w.asks) === 0, '② no Antigravity account: no fact asked, none said');
    const a = w.am.createHomeSubscription('antigravity', { name: 'N1' }); fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); w.am.finalizeHomeSubscription(a.id);
    await waitFor(() => landed(w));   // the account's own pushes went; its list's read landed, nothing standing
    ok(w.am.list().homeStorage.antigravity === 'unread' && storageAsks(w.asks) > 0, '② a reading that found nothing standing is NOT READ (never «other»)', w.am.list().homeStorage);
    plant = (p) => (p.endsWith(path.sep + 'agy-subs') ? { dev: 5 } : p === machineStore ? { dev: 6 } : undefined);
    for (const st of w.am._storage.values()) st.at = 0;   // the kept reading made old (its rule: a reading not had, after STORAGE_RETRY_MS)
    const pBefore = w.pushes();
    const first = w.am.list().homeStorage.antigravity;
    ok(first === 'unread', '② the list that starts the read answers from what is kept, at once (it never waits on the read)', first);
    await waitFor(() => w.am.list().homeStorage.antigravity === 'other' && landed(w));
    ok(w.am.list().homeStorage.antigravity === 'other', '② the read lands off the loop: the planted readings (5, 6) are «other»', w.am.list().homeStorage);
    ok(w.pushes() > pBefore, '② a landing that changes the word pushes the list (accounts-updated)', { before: pBefore, after: w.pushes() });
    const n1 = storageAsks(w.asks);
    w.am.list(); w.am.list();
    ok(storageAsks(w.asks) === n1 && [...w.am._storage.values()].every((st) => !st.inflight), '② THE RULE: a list inside the kept reading\'s age asks nothing again', { before: n1, after: storageAsks(w.asks) });
    for (const st of w.am._storage.values()) st.at = 0;   // the kept reading made old (STORAGE_MAX_AGE_MS)
    w.am.list(); await waitFor(() => storageAsks(w.asks) > n1 && landed(w));
    ok(storageAsks(w.asks) > n1, '② THE RULE: a list that finds the kept reading old starts ONE read again', { before: n1, after: storageAsks(w.asks) });
  }
  {
    // ③ NOT READ is its own state: a stat past its deadline (the door's own error) is never «other»
    const w = mk((p) => (p.endsWith(path.sep + 'agy-subs') ? { dev: 5 } : p === machineStore ? Object.assign(new Error('deadline'), { code: 'ETIMEDOUT' }) : undefined));
    const a = w.am.createHomeSubscription('antigravity', { name: 'N1' }); fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); w.am.finalizeHomeSubscription(a.id);
    w.am.list(); await waitFor(() => landed(w));
    ok(w.am.list().homeStorage.antigravity === 'unread', '③ a reading past its deadline is NOT READ — the menu offers the targets as before', w.am.list().homeStorage);
  }
  {
    // ④ the nearest folder that stands, up: a store folder not made yet is judged by its parent (the child's devOf climbs the same)
    const home = path.dirname(path.dirname(machineStore));
    const w = mk((p) => (p.endsWith(path.sep + 'agy-subs') ? { dev: 7 } : p === home ? { dev: 7 } : undefined));
    const a = w.am.createHomeSubscription('antigravity', { name: 'N1' }); fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); w.am.finalizeHomeSubscription(a.id);
    w.am.list(); await waitFor(() => w.am.list().homeStorage.antigravity !== 'unread' && landed(w));
    ok(w.am.list().homeStorage.antigravity === 'same', '④ the machine\'s store not made yet: its nearest folder that stands answers (one storage)', w.am.list().homeStorage);
  }
  {
    // r11633 A6 (i): THE REAL file door — its worker's stat answer carries the device (every leg above plants a door; with the field
    // dropped, production would read NOT READ for ever and stay green), and the keeper through it reads this scratch's ONE storage
    const { SafeFs } = require(path.join(REPO, 'src/safe-fs.js'));
    const sf = new SafeFs({ poolSize: 1, name: 's4-real' });
    let st = null; try { st = await sf.call('stat', { path: ROOT }, { timeoutMs: 5000 }); } catch (e) { st = { error: e && e.message }; }
    ok(!!st && Number.isFinite(st.dev) && st.dev === fs.statSync(ROOT).dev, 'A6 (i): the REAL door\'s stat answer carries the device (RED on 0650eca15: no dev field)', st && { dev: st.dev, error: st.error });
    const data = path.join(ROOT, 'acc4-real'); fs.mkdirSync(data, { recursive: true });
    const am = new AccountManager({ dataDir: data, safeFs: () => sf, onChange: () => { } });
    const a = am.createHomeSubscription('antigravity', { name: 'N1' }); fs.writeFileSync(path.join(a.dir, AGY.TOKEN_REL), 'LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(a.id);
    am.list();
    const v = await waitFor(() => { const x = am.list().homeStorage.antigravity; return x !== 'unread' ? x : null; }, 6000);
    const same = fs.statSync(data).dev === fs.statSync(HOME4).dev;
    ok(v === (same ? 'same' : 'other'), 'A6 (i): through the REAL door the keeper reads the scratch\'s storage as it stands (one device here: «same»)', { v, same });
  }
  process.env.HOME = homeWas4;
} catch (e) {
  process.env.HOME = homeWas4;
  // a store with no storage fact (the release before slice 1b: no storageVerdictOf, no homeStorage) fails HERE by name, and §5 still runs
  ok(false, '§4: the store gives no storage fact — ' + (e && e.message), String(e && e.stack || e).split('\n').slice(0, 2));
}

{
  // ⑤ THE ONE SENTENCE (r11393 (a): the same words wherever it is said): ONE function holds its literal t(); the switcher's line and the
  // held note say it through that function; every door that draws the held note hands it the storage word
  const LIB = path.join(REPO, 'src/lib');
  const SENT = "This machine's own login keeps its files on other storage than VibeSpace's accounts, so conversations are not moved between them here.";
  const files = fs.readdirSync(LIB).filter((f) => f.endsWith('.js') && !/^i18n-/.test(f)).map((f) => [f, fs.readFileSync(path.join(LIB, f), 'utf8')]);
  const sentenceCensus = (fl) => {
    const bad = [];
    const homes = fl.filter(([, t]) => t.includes(SENT)).map(([f]) => f);
    if (homes.length !== 1 || homes[0] !== 'resume-account-bar.js') bad.push(`the sentence's literal stands in ${JSON.stringify(homes)}, not in resume-account-bar.js alone`);
    const bar = (fl.find(([f]) => f === 'resume-account-bar.js') || [])[1] || '';
    if (!/export function apartStorageText\(\) \{\s*return t\("This machine's own login/.test(bar)) bad.push('apartStorageText is not the one function holding the literal t()');
    if (!/if \(apart\) \{[^}]*apartStorageText\(\)/.test(bar)) bad.push('the held note does not say it through apartStorageText');
    const life = (fl.find(([f]) => f === 'session-lifecycle.js') || [])[1] || '';
    if (!life.includes('items.push({ caption: apartStorageText() })')) bad.push("the switcher's line is not apartStorageText()");
    for (const [f, t] of fl) for (const m of t.matchAll(/heldAccountNote\(\{([^}]*)\}/g)) if (!/\bapart\b/.test(m[1]) && f !== 'resume-account-bar.js') bad.push(`${f}: a held note drawn without the storage word`);
    for (const m of bar.matchAll(/= heldAccountNote\(\{([^}]*)\}/g)) if (!/\bapart\b/.test(m[1])) bad.push('resume-account-bar.js: the bar\'s held note drawn without the storage word');
    return bad;
  };
  const bad = sentenceCensus(files);
  ok(bad.length === 0, '⑤ THE ONE SENTENCE: one function holds its literal; the switcher\'s line and every held note (Properties, the popover, the bar) say it through it', bad);
  // NEGATIVE CONTROLS: a door that draws the note without the word, and the sentence spelled a second time, are each red by name
  const cut = files.map(([f, t]) => [f, f === 'session-card.js' ? t.replace("heldAccountNote({ apart: app?._accounts?.homeStorage?.[s.backend || 'claude'] === 'other', ", 'heldAccountNote({ ') : t]);
  ok(sentenceCensus(cut).some((b) => /session-card\.js: a held note drawn without/.test(b)), 'NEGATIVE CONTROL: the popover\'s note drawn without the storage word is red by name', sentenceCensus(cut));
  const twice = files.map(([f, t]) => [f, f === 'session-lifecycle.js' ? t.replace('items.push({ caption: apartStorageText() })', `items.push({ caption: t(${JSON.stringify(SENT)}) })`) : t]);
  ok(sentenceCensus(twice).some((b) => /literal stands in/.test(b)) && sentenceCensus(twice).some((b) => /switcher's line is not/.test(b)), 'NEGATIVE CONTROL: the sentence spelled again in the switcher is red by name', sentenceCensus(twice));
}

console.log('§5 slice 1b (主开发 r11393 (2)): THE OWN-ROOT ROAD — the machine\'s own login moves too (its root the hub\'s home, no mark, `own`)');
{
  const HOME5 = path.join(ROOT, 'own-home'); fs.mkdirSync(HOME5, { recursive: true });
  const M = 'subscription';
  {
    // (a) a named account → the machine's own login: the child told with the TARGET own (its root the hub's home), the row held on it
    const { J, calls, H } = judge('own-to', { opts: { homeDir: HOME5 } });
    const A = ID();
    const r = await J.move({ backend: B, id: A, to: M });
    const mv = calls.child.find((x) => x[1] === 'MOVE'); const a = mv ? JSON.parse(mv[2]) : null;
    ok(r.ok === true && r.to === M && typeof r.said === 'string' && r.said.includes("this machine's login"), '(a) a named account\'s conversation moves to the machine\'s own login (RED on the release: refused machine-login)', r);
    ok(!!a && a.to.account === M && a.to.root === fs.realpathSync(HOME5) && a.to.own === true && a.from.own === false && a.from.root.endsWith(path.join('agy-subs', S)), '(a) the child is told the target is OWN: the hub\'s home, no mark asked', a && { from: a.from, to: a.to });
    const row = H.rowOf(B, A);
    ok(!!row && row.state === 'held' && row.holder === M && row.from === S, '(a) the holder record: held on the machine\'s own login', row);
  }
  {
    // (b) the machine's own login signed out (its sign-in file not standing — STAT'ed, never read): refused by name, nothing begun
    const stats = [];
    const { J, calls, H } = judge('own-signed-out', { opts: { homeDir: HOME5 }, stat: async (f) => { stats.push(f); throw Object.assign(new Error('no'), { code: 'ENOENT' }); } });
    const A = ID();
    const r = await J.move({ backend: B, id: A, to: M });
    ok(r.ok === false && r.code === 'target-signed-out' && calls.child.length === 0 && H.rowOf(B, A) === null && stats.some((f) => f === path.join(HOME5, H8.TOKEN_REL) || f === path.join(fs.realpathSync(HOME5), H8.TOKEN_REL)), '(b) the machine\'s own login signed out: «… is not signed in», its sign-in file only STAT\'ed, nothing begun', { r, stats });
  }
  {
    // (c) the machine's own login → a named account: the SOURCE own
    const { J, calls, H } = judge('own-from', { opts: { homeDir: HOME5, heldNow: async () => ({ accountId: M }) } });
    const A = ID();
    const r = await J.move({ backend: B, id: A, to: T });
    const mv = calls.child.find((x) => x[1] === 'MOVE'); const a = mv ? JSON.parse(mv[2]) : null;
    ok(r.ok === true && r.from === M && r.to === T && !!a && a.from.account === M && a.from.root === fs.realpathSync(HOME5) && a.from.own === true && a.to.own === false && H.rowOf(B, A).holder === T, '(c) a conversation on the machine\'s own login moves to a named account (the source OWN)', { r, from: a && a.from });
  }
  {
    // (d) other storage at the check: between the machine's login and a named account THE ONE SENTENCE; two named accounts the plain words
    const DS = { ok: false, code: 'different-storage', said: 'the two accounts\' stores are on different storage', mode: 'CHECK', under: 'none' };
    const j1 = judge('own-apart', { opts: { homeDir: HOME5 }, child: () => DS });
    const r1 = await j1.J.move({ backend: B, id: ID(), to: M });
    ok(r1.ok === false && r1.code === 'different-storage' && r1.said.startsWith("This machine's own login keeps its files on other storage than VibeSpace's accounts, so conversations are not moved between them here."), '(d) the machine\'s login and a named account apart: THE ONE SENTENCE (the switcher\'s line, the held note)', r1);
    const j2 = judge('named-apart', { child: () => DS });
    const r2 = await j2.J.move({ backend: B, id: ID(), to: T });
    ok(r2.ok === false && r2.code === 'different-storage' && r2.said.startsWith('The two accounts keep their files on different storage'), '(d) two named accounts apart keep the plain words', r2);
  }
  {
    // (e) THROUGH THE REAL CHILD (its own code path: `own`, no mark, a stand-in of the hub's home): the pair moves, nothing copied
    const W = realWorld('own-real', { home: path.join(ROOT, 'own-home-real') }); const A = ID(), A1 = ID();
    W.conv(A, { subs: [A1] }); W.conv(A1, { parent: A, depth: 1 });
    const r = await W.J.move({ backend: B, id: A, to: M });
    const row = W.H.rowOf(B, A);
    ok(r.ok === true && row.state === 'held' && row.holder === M && W.has(M, A).db && W.has(M, A).brain && W.has(M, A1).db && !W.has(S, A).db && !W.has(S, A).brain && !fs.existsSync(path.join(path.join(ROOT, 'own-home-real'), H8.ACCOUNT_MARK)),
      '(e) with the REAL child: the conversation and its sub-agent move into the machine\'s own login\'s store (no mark asked or laid there)', { r, row, to: W.has(M, A), sub: W.has(M, A1), left: W.has(S, A) });
  }
}

console.log('§6 r11633: slice 1b\'s follow — the sign-in stat bounded (M1); own words (A1); another machine (A2); the second check (A3); the name (A4); the home (A5, A6)');
{
  const HOME6 = path.join(ROOT, 'own-home-6'); fs.mkdirSync(HOME6, { recursive: true });
  const M = 'subscription';
  const APART6 = "This machine's own login keeps its files on other storage than VibeSpace's accounts, so conversations are not moved between them here.";
  const race = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r({ hung: true }), ms))]);
  // M1: a stat of the sign-in file that NEVER settles — the named refusal within the bound, nothing begun, no row
  for (const to of [M, T]) {
    const j = judge('m1-hang-' + (to === M ? 'own' : 'named'), { opts: { homeDir: HOME6, statBoundMs: 150 }, stat: () => new Promise(() => { }) });
    const A = ID(); const t0 = Date.now();
    const r = await race(j.J.move({ backend: B, id: A, to }), 4000);
    ok(!r.hung && r.ok === false && r.code === 'sign-in-unknown' && j.calls.child.length === 0 && j.H.rowOf(B, A) === null,   // the race above is the bound's judge
      `M1: a sign-in stat that never settles (${to === M ? "the machine's own login" : 'a named account'}) — refused by name within the bound, nothing begun, no row (RED at 77f1f04b4: the press waits for ever)`, { r, ms: Date.now() - t0 });
  }
  {
    const j = judge('m1-eacces', { opts: { homeDir: HOME6 }, stat: async () => { throw Object.assign(new Error('denied'), { code: 'EACCES' }); } });
    const r = await j.J.move({ backend: B, id: ID(), to: M });
    ok(r.ok === false && r.code === 'sign-in-unknown' && r.said.startsWith("Whether this machine's login is signed in could not be read just now") && j.calls.child.length === 0,
      'M1: an error that is not «absent» is its own refusal — never «not signed in», a guess (RED at 77f1f04b4: target-signed-out)', r);
    const j2 = judge('m1-absent', { opts: { homeDir: HOME6 }, stat: async () => { throw Object.assign(new Error('no'), { code: 'ENOENT' }); } });
    const r2 = await j2.J.move({ backend: B, id: ID(), to: M });
    ok(r2.ok === false && r2.code === 'target-signed-out', 'M1: «absent» alone is «not signed in»', r2);
  }
  // A2: a row another machine holds — refused by name at the judge (the route carries no machine); the seam's answer names it
  {
    const j = judge('a2-other-machine', { opts: { heldNow: async () => ({ accountId: S, host: 'h-paired-1' }) } });
    const A = ID(); const r = await j.J.move({ backend: B, id: A, to: T });
    ok(r.ok === false && r.code === 'other-machine' && r.said.startsWith('This conversation is held on another machine') && j.calls.child.length === 0 && j.H.rowOf(B, A) === null,
      'A2: a conversation another machine holds is refused by name, nothing begun (RED at 77f1f04b4: judged against this hub\'s home)', r);
    const A2 = ID(); const seam = RS.heldAccountOf(B, A2, [{ ...stoppedRow(A2, S), host: 'h-paired-1' }]);
    ok(!!seam && seam.accountId === S && seam.host === 'h-paired-1', 'A2: the seam\'s answer names the row\'s machine', seam);
  }
  // A3: other storage found at the SECOND check (MOVE, after the gate) says THE ONE SENTENCE where one end is the machine's login
  {
    const j = judge('a3-second', { opts: { homeDir: HOME6 }, child: (args) => (args[1] === 'CHECK' ? { ok: true, children: 0, mode: 'CHECK', under: 'none' } : { ok: false, code: 'different-storage', said: 'apart', mode: args[1], under: 'none' }) });
    const r = await j.J.move({ backend: B, id: ID(), to: M });
    ok(r.ok === false && typeof r.said === 'string' && r.said.startsWith(APART6), 'A3: the second check says the one sentence too (RED at 77f1f04b4: the plain two-accounts words)', r);
  }
  // A1: the child's own-road refusals each say their own sentence (never the bare «the move did not happen»)
  for (const [ans, to, words] of [
    [{ code: 'store-link', end: 'to' }, M, "This machine's own login keeps its Antigravity files behind a link"],
    [{ code: 'no-store' }, M, "This machine's own login holds no Antigravity conversations yet"],
    [{ code: 'no-root', end: 'to' }, M, "This machine's home folder is missing or is not a plain folder"],
    [{ code: 'no-root', end: 'to' }, T, 'The home folder of Home T is missing or is not a plain folder'],
  ]) {
    const j = judge(`a1-${ans.code}-${to === M ? 'own' : 'named'}`, { opts: { homeDir: HOME6 }, child: () => ({ ok: false, ...ans, said: 'refused', mode: 'CHECK', under: 'none' }) });
    const r = await j.J.move({ backend: B, id: ID(), to });
    ok(r.ok === false && r.code === ans.code && typeof r.said === 'string' && r.said.startsWith(words), `A1: ${ans.code} toward ${to === M ? "the machine's own login" : 'a named account'} says its own sentence (RED at 77f1f04b4: «The move did not happen.»)`, r);
  }
  {
    // A1: a home reached through a LINK — the child is handed its REAL folder (one realpath through the door), so such a machine moves at all
    const real = path.join(ROOT, 'home-real-6'), link = path.join(ROOT, 'home-link-6');
    fs.mkdirSync(real, { recursive: true }); fs.symlinkSync(real, link);
    const W = realWorld('own-link', { home: link }); const A = ID(); W.conv(A);
    const r = await W.J.move({ backend: B, id: A, to: M });
    ok(r.ok === true && fs.existsSync(path.join(real, '.gemini', 'antigravity-cli', 'conversations', A + '.db')) && !W.has(S, A).db,
      'A1: a home reached through a link moves, the child handed its real folder (RED at 77f1f04b4: no-root)', { r });
  }
  // A5: a home that cannot be named has its OWN word for the end it is — as the target and as the SOURCE
  for (const [what, home] of [['relative', 'rel/home'], ['the file system\'s root', '/']]) {
    const j = judge('a5-to-' + what.replace(/\W+/g, '-'), { opts: { homeDir: home } });
    const r = await j.J.move({ backend: B, id: ID(), to: M });
    ok(r.ok === false && r.code === 'home-unknown' && j.calls.child.length === 0, `A5: a home that is ${what}, as the target — home-unknown, nothing begun`, r);
    const jf = judge('a5-from-' + what.replace(/\W+/g, '-'), { opts: { homeDir: home, heldNow: async () => ({ accountId: M }) } });
    const rf = await jf.J.move({ backend: B, id: ID(), to: T });
    ok(rf.ok === false && rf.code === 'home-unknown' && jf.calls.child.length === 0, `A5: a home that is ${what}, as the SOURCE — its own word, never «target unknown» (RED at 77f1f04b4)`, rf);
  }
  {
    const HS = require(path.join(REPO, 'src/harnesses')), H0 = HS.get(B);
    const j = judge('a5-empty', { opts: { harnessOf: (id) => (id === B ? { ...H0, creds: { ...H0.creds, sharedHome: () => '' } } : HS.get(id)) } });
    const r = await j.J.move({ backend: B, id: ID(), to: M });
    ok(r.ok === false && r.code === 'home-unknown' && j.calls.child.length === 0, 'A5: an EMPTY home (the harness answers none) — home-unknown', r);
  }
  {
    // A6 (vi): the PRODUCTION root — no home handed: the harness's own (the hub's home), resolved to its real folder
    const j = judge('a6-prod-root');
    const r = await j.J.move({ backend: B, id: ID(), to: M });
    const mv = j.calls.child.find((x) => x[1] === 'MOVE'); const a = mv ? JSON.parse(mv[2]) : null;
    const home = require('node:os').homedir();
    ok(r.ok === true && !!a && a.to.own === true && a.to.root === fs.realpathSync(home), 'A6 (vi): no home handed — the child is told the hub\'s own home, its real folder, own', { r, to: a && a.to, home });
  }
  {
    // A6 (iv): the own road OUT of the home, through the REAL child
    const W = realWorld('own-out', { home: path.join(ROOT, 'own-home-out'), holder: M }); const A = ID();
    W.conv(A, { at: M });
    const r = await W.J.move({ backend: B, id: A, to: T });
    ok(r.ok === true && W.has(T, A).db && W.has(T, A).brain && !W.has(M, A).db && !W.has(M, A).brain, 'A6 (iv): with the REAL child, a conversation moves OUT of the machine\'s own login\'s store into a named account', { r, to: W.has(T, A), left: W.has(M, A) });
  }
  // A6 (v): a file beside the database refuses on the own road, BOTH directions, through the REAL child — nothing moved
  for (const [dir, holder, to] of [['into the home', S, M], ['out of the home', M, T]]) {
    const W = realWorld('own-side-' + dir.replace(/\W+/g, '-'), { home: path.join(ROOT, 'own-home-side-' + dir.replace(/\W+/g, '-')), holder }); const A = ID();
    W.conv(A, { at: holder });
    fs.writeFileSync(path.join(W.store(holder), 'conversations', A + '.db-wal'), '');
    const r = await W.J.move({ backend: B, id: A, to });
    ok(r.ok === false && r.code === 'side-file' && W.has(holder, A).db && !W.has(to, A).db, `A6 (v): a file beside its database refuses ${dir} (the REAL child), nothing moved`, r);
  }
  {
    // A6 (ii): the page keeps the fact from the push AND from the list's answer (GET) — and a copy cut from either is red by name
    const APPJS = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8');
    const keeps = (src) => ({ push: /msg\.type === 'accounts-updated'[\s\S]{0,700}?homeStorage: msg\.homeStorage \|\| \{\}/.test(src), list: /refreshAccounts\(\) \{[\s\S]{0,1000}?homeStorage: d\.homeStorage \|\| \{\}/.test(src) });
    const k = keeps(APPJS);
    ok(k.push && k.list, 'A6 (ii): the page keeps the storage fact from the push AND from the list\'s answer', k);
    const cutPush = keeps(APPJS.replace('homeStorage: msg.homeStorage || {}, ', '')), cutList = keeps(APPJS.replace('homeStorage: d.homeStorage || {}, ', ''));
    ok(!cutPush.push && cutPush.list && cutList.push && !cutList.list, 'NEGATIVE CONTROL: the push\'s copy cut, or the list\'s, is red by name', { cutPush, cutList });
  }
  // r11635: the own end's STANDING refusals offer NO second press — in FINISH's «this» cell and in its «unknown» cell
  for (const [ans, under] of [[{ code: 'store-link', end: 'to' }, 'this'], [{ code: 'no-store' }, 'this'], [{ code: 'no-root', end: 'to' }, 'unknown']]) {
    const j = judge(`own-stays-${ans.code}-${under}`, { opts: { homeDir: HOME6 }, child: (args) => (args[1] === 'FINISH' ? { ok: false, ...ans, said: 'refused', mode: 'FINISH', under } : { ok: true, moved: true, mode: args[1], under: 'this' }) });
    const A = ID();
    await j.H.beginMove(B, A, { from: S, to: M, checked: [] });
    const r = await j.J.move({ backend: B, id: A, to: M });
    ok(r.ok === false && typeof r.said === 'string' && !/again/i.test(r.said) && r.said.includes('stays unfinished') && j.H.rowOf(B, A).state === 'moving',
      `r11635: ${ans.code} at the machine's own end, FINISH's «${under}» cell — its own sentence and «stays unfinished», NO second press offered (RED at 77f1f04b4: «press again»)`, r);
  }
  {
    // A4: the machine login's NAME is translated where the page builds the judge's sentence; the server names it in English once
    const LIFE = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8'), JUDGE = fs.readFileSync(path.join(REPO, 'src/server/conversation-move.js'), 'utf8');
    const ZH = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), JA = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
    const key = "\"this machine's login\":";
    ok(LIFE.includes('const nameIn = (v) => (v === "this machine\'s login" ? t("this machine\'s login") : v);') && LIFE.includes('nameIn(v)') && JUDGE.includes("return 'this machine\\'s login';") && ZH.includes(key) && JA.includes(key),
      'A4: the page says the machine login\'s name in the person\'s language (its zh and ja entries); the judge names it once (RED at 77f1f04b4: English inside a zh / ja sentence)');
  }
}

console.log('§7 r11718 U2: THE PRESS ON AN IDLE LIVE CONVERSATION — L1\'s order, the doors held, the person\'s own end with the files kept, both proven gone, L3\'s answers');
{
  const WID = 'live-1-1797000000000';
  const LIVE_SIDE = { endsAfterChild: true, subsOpen: 0, pid: 4242, pidStart: 'l100', pidBoot: 'b1', childPid: 4343, childStart: 'l101', childBoot: 'b1', streaming: false, activePromptId: null, queue: [], sessionId: 'x' };
  // the judge over a LIVE session of this machine (a chat on its own dtach, on S) and its wrapper's side file; the person's own end is a
  // stand-in that does what the real one does to what this judge reads (the session leaves the list; the wrapper's last write: its CLI's
  // end; the files removed unless they are handed in — keepFiles); the remover a stand-in that records; the child a stand-in
  function liveJudge(tag, over = {}) {
    const d = dataOf('live-' + tag);
    CH.configure({ dataDir: d, writer: null, log: quiet });
    const H = CH.shared();
    const A = ID();
    const side = path.join(d, 'session-buffers'); fs.mkdirSync(side, { recursive: true });
    const sideFile = path.join(side, WID + '.json');
    const first = { ...LIVE_SIDE, ...(over.side || {}) };
    for (const k of Object.keys(first)) if (first[k] === undefined) delete first[k];
    fs.writeFileSync(sideFile, JSON.stringify(first));
    const sess = { backend: B, backendSessionId: A, mode: 'chat', socketPath: path.join(d, 'cw-1.sock'), _accountId: S, _isStreaming: false, ...(over.sess || {}) };   // the account where the hub keeps it on a live session
    const active = new Map([[WID, sess]]);
    const calls = { child: [], end: [], removed: [], order: [], holdAt2: undefined };
    let reads = 0;
    const J = (over.CM || CM).create({ dataDir: d, accounts, activeSessions: active, log: quiet, inFlight: () => false, keptOf: async () => null, follow: async () => true,
      heldNow: async () => { throw new Error('the live branch never asks the stopped seam'); },
      readJson: async (f) => {
        if (f === sideFile) { reads++; if (reads === 2) calls.holdAt2 = sess._moveHold ? { ...sess._moveHold } : null; if (over.readSide) { const v = over.readSide(reads); if (v !== undefined) return v; } }
        try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return e && e.code === 'ENOENT' ? undefined : null; }
      },
      run: async (bin, args) => { calls.child.push(args); calls.order.push('child:' + args[1]); const r = over.child ? over.child(args) : { ok: true, moved: true, children: 0, mode: args[1], ids: [] }; return r === null ? { started: true, timedOut: true, stdout: '' } : { started: true, code: 0, stdout: JSON.stringify(r) + '\n' }; },
      endLive: async (target, by, opts) => {
        const row = H.rowOf(B, target.backendSessionId);
        calls.end.push({ target, by, keepFiles: !!(opts && opts.keepFiles), rowAtEnd: row && row.state, holdAtEnd: sess._moveHold ? { ...sess._moveHold } : null });
        calls.order.push('end');
        // r12010 F4: the end road's mark (src/ws-handler.js: an end that meets a press's hold) — `stopJoins`: a person's Stop joined THIS
        // end; `joinedStop`: this end joined a person's Stop under way (that end, with no keepFiles, removed the files once all was gone)
        if ((over.stopJoins || over.joinedStop) && sess._moveHold) sess._moveHold.stopMet = true;
        active.delete(target.sessionId);
        const ans = over.endAnswer || { type: 'killed', sessionId: target.sessionId, resolvedId: target.sessionId, ok: true };
        if (ans.ok && over.joinedStop) fs.rmSync(sideFile, { force: true });
        else if (ans.ok) {
          const cur = JSON.parse(fs.readFileSync(sideFile, 'utf8'));
          fs.writeFileSync(sideFile, JSON.stringify({ ...cur, streaming: false, ...(over.keptSide || { cliEnd: { pid: 4343, code: null, signal: 'SIGTERM', at: Date.now() } }) }));
          if (!(opts && opts.keepFiles)) fs.rmSync(sideFile, { force: true });
        }
        opts.reply(ans);
      },
      removeFiles: async (wid) => { calls.removed.push(wid); calls.order.push('removed'); await new Promise((r) => setTimeout(r, 20)); /* off the loop, as the real remover (r15669 (4)): the judge waits for it, or ① meets the side file still there */ fs.rmSync(path.join(side, wid + '.json'), { force: true }); },
      stat: async () => ({}), usageDoor: null, usageBoundMs: 120, safeFs: door0, ...(over.opts || {}) });
    return { J, H, A, d, sess, active, calls, sideFile };
  }
  const press = (j, to = T) => j.J.move({ backend: B, id: j.A, to, by: { kind: 'human', personPage: true, actBy: 'human:local' } });
  {
    // ① THE PRESS, in L1's order: the row «moving» and the doors held BEFORE the end; the person's own end with the files KEPT; the check
    // and the move AFTER it, on the identities the kept side file names; the kept files removed through the one remover; the hold off
    const j = liveJudge('moved');
    const r = await press(j);
    const e = j.calls.end[0] || {};
    const mv = j.calls.child.find((x) => x[1] === 'MOVE'); const a = mv ? JSON.parse(mv[2]) : null;
    ok(r.ok === true && r.said === 'Now on Home T.' && r.restartOn === T && r.live === true && r.row === 'held',
      '① an idle live conversation moves: «Now on Home T.», and the answer names where the PAGE\'s tail starts it (restartOn = the target) — RED at 19e75d0bd (U1): «running», nothing moved', r);
    ok(e.rowAtEnd === 'moving' && !!e.holdAtEnd && e.holdAtEnd.to === T && e.keepFiles === true && e.target.sessionId === WID && e.target.backendSessionId === j.A && e.by && e.by.kind === 'human',
      '① the row is «moving» and the doors HELD before the end; the end is the person\'s own end (the press\'s person) with the wrapper\'s files KEPT', e);
    ok(j.calls.order.join(',') === 'end,child:CHECK,child:MOVE,removed' && !!a && a.ids.wrapper.pid === 4242 && a.ids.cli.pid === 4343 && a.ids.cli.start === 'l101',
      '① the check and the move come AFTER the end, on the identities of the KEPT side file; then the kept files go through the one remover', { order: j.calls.order, ids: a && a.ids });
    const row = j.H.rowOf(B, j.A);
    ok(!!row && row.state === 'held' && row.holder === T && !fs.existsSync(j.sideFile) && j.calls.removed.join() === WID && j.sess._moveHold === undefined,
      '① held on the target; the kept side file removed (by the judge, once); the hold taken off', { row, removed: j.calls.removed, hold: j.sess._moveHold });
  }
  {
    // ①b r15881 (8), (10): THE PRESS WAITS FOR ITS REMOVER, AND NOT FOR EVER. A remover that never answers (a disk that stands): the press is
    // answered at the bound, the journal says so once. RED COPIES beside it: the wait with no bound (no answer); no wait (① met the file)
    const MC1 = mutantCopies('conv-move-remover', REPO), JSRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-move.js'), 'utf8');
    const WAIT = 'const gone = await Promise.race([Promise.resolve(removeFiles(wid)).then(() => true), new Promise((r) => { late = setTimeout(r, filesGoneMs, false); })]);';
    const waits = (to, tag) => MC1.load('src/server/conversation-move.js', anchored(JSRC, WAIT, to, tag), tag);
    const stands = async (tag, M0) => {
      let asked = 0; const said = [], j = liveJudge(tag, { CM: M0, opts: { filesGoneMs: 100, removeFiles: () => { asked++; return new Promise(() => { }); }, log: { ...quiet, warn: (l) => said.push(String(l)) } } });
      let t = null; const r = await Promise.race([press(j), new Promise((res) => { t = setTimeout(res, M0 ? 1000 : 10000, 'no answer'); })]); clearTimeout(t);
      return { r, asked, said: said.filter((l) => l.includes('its kept files are not gone after 0.1 s')).length };
    };
    const b = await stands('remover-stands'), bx = await stands('remover-stands-red', waits('const gone = await Promise.resolve(removeFiles(wid)).then(() => true);', 'no-bound'));
    ok(b.r.ok === true && b.r.said === 'Now on Home T.' && b.r.restartOn === T && b.said === 1, '①b a remover that never answers: the press is answered at its bound («Now on Home T.», where the page starts it), said once in the journal', b);
    ok(bx.asked === 1 && bx.r === 'no answer', '①b RED (the wait with no bound): the press is never answered', bx);
    const ju = liveJudge('remover-unawaited', { CM: waits('removeFiles(wid); const gone = true;', 'not-awaited') }), ru = await press(ju);
    ok(ru.ok === true && fs.existsSync(ju.sideFile), '①b RED (the remover not waited for): the press is answered with the kept side file still there', ru.said);
  }
  {
    // ② L1: NO TURN — each fact of the reading refuses by name before anything: no row, no end, no child, no hold
    const cases = [['the hub\'s turn mark', { sess: { _isStreaming: true } }], ['a continue in flight', { sess: { _arFiring: true } }], ['the side file\'s turn', { side: { streaming: true } }],
      ['a prompt open', { side: { activePromptId: 'p-1' } }], ['a prompt queued', { side: { queue: [{ id: 'q1', preview: 'next' }] } }], ['a sub-agent its tail still follows', { side: { subsOpen: 1 } }]];
    for (const [what, o] of cases) {
      const j = liveJudge('turn-' + what.replace(/\W+/g, '-'), o);
      const r = await press(j);
      ok(r.ok === false && r.code === 'answering' && r.said === 'It is answering now — move it when its turn has ended.' && j.H.rowOf(B, j.A) === null && j.calls.end.length === 0 && j.calls.child.length === 0 && j.sess._moveHold === undefined,
        `② ${what}: «It is answering now — move it when its turn has ended.», nothing begun, nothing signalled (RED at 19e75d0bd: «running»)`, { r, end: j.calls.end.length });
    }
  }
  {
    // ③ L1: THE READING AGAIN after the row, with the doors already held — a turn that began between the two, or a CLI restarted: the row
    // back, refused by name, NOTHING signalled
    const j = liveJudge('again-turn', { readSide: (n) => (n === 2 ? { ...LIVE_SIDE, streaming: true, activePromptId: 'p-2' } : undefined) });
    const r = await press(j);
    const row = j.H.rowOf(B, j.A);
    ok(r.ok === false && r.code === 'answering' && row && row.state === 'held' && row.holder === S && j.calls.end.length === 0 && j.calls.child.length === 0 && !!j.calls.holdAt2 && j.calls.holdAt2.to === T && j.sess._moveHold === undefined,
      '③ a turn that began after the first reading: read AGAIN after the row (the doors held by then) — the row back on Work S, «answering», nothing signalled, the hold off (RED at 19e75d0bd)', { r, row, holdAt2: j.calls.holdAt2 });
    const j2 = liveJudge('again-ids', { readSide: (n) => (n === 2 ? { ...LIVE_SIDE, childPid: 5555, childStart: 'l999' } : undefined) });
    const r2 = await press(j2);
    ok(r2.ok === false && r2.code === 'running' && (j2.H.rowOf(B, j2.A) || {}).state === 'held' && j2.calls.end.length === 0,
      '③ its CLI restarted between the readings (another number and start): the row back, refused by name, nothing signalled', r2);
    const j3 = liveJudge('again-throws', { readSide: (n) => { if (n === 2) throw new Error('read broke'); return undefined; } });
    const t3 = await press(j3).then(() => 'no throw', (e2) => String(e2 && e2.message));
    ok(t3 === 'read broke' && (j3.H.rowOf(B, j3.A) || {}).state === 'held' && j3.calls.end.length === 0 && j3.sess._moveHold === undefined,
      '③ a throw before the end: the conversation still runs — its row goes back (no create refused for a row no move holds), the hold off, nothing signalled', { t3, row: j3.H.rowOf(B, j3.A) });
  }
  {
    // ④ r11718 (b): A WRAPPER FROM BEFORE THESE UNITS (no endsAfterChild; no subsOpen) is «not proven» — today's words, nothing begun
    for (const [what, side] of [['no endsAfterChild (before U1)', { endsAfterChild: undefined }], ['no subsOpen (before U2)', { subsOpen: undefined }], ['no CLI named', { childPid: undefined, childStart: undefined }]]) {
      const j = liveJudge('old-' + what.replace(/\W+/g, '-'), { side });
      const r = await press(j);
      ok(r.ok === false && r.code === 'running' && r.said === 'It is running — stop it, then move it.' && j.H.rowOf(B, j.A) === null && j.calls.end.length === 0,
        `④ a wrapper with ${what}: refused by name with today's words («stop it, then move it»), nothing begun`, r);
    }
  }
  {
    // ⑤ L3: NOT PROVEN GONE ⇒ NOT STARTED — the row back, it stays on {from}, the words say what to do. The end answered «not proven gone»:
    // its files stay with that end's own later look (never removed under a writer that may live); the end proved the wrapper gone but
    // the kept side file names no end of ITS CLI (or another one's): not proven either — r12010 F1: the side file is KEPT (the only record
    // that names that CLI: a later press reads it and its gate waits on it — ⑭); RED at 697dea69c: removed (its writer gone)
    const j = liveJudge('not-gone', { endAnswer: { type: 'killed', ok: false, reason: 'not-proven-gone', pids: [4242] } });
    const r = await press(j);
    const want = 'Its program could not be proven ended, so it was neither moved nor started again. It stays on Work S; resume it there once it has ended.';
    ok(r.ok === false && r.code === 'live-not-proven' && r.said === want && r.restartOn === null && (j.H.rowOf(B, j.A) || {}).state === 'held' && (j.H.rowOf(B, j.A) || {}).holder === S && j.calls.child.length === 0 && j.calls.removed.length === 0,
      '⑤ the end answered «not proven gone»: not moved, NOT started (restartOn none), on Work S, said what to do; its files left to that end\'s own look (RED at 19e75d0bd)', { r, removed: j.calls.removed });
    // 主开发 r11869 P1: an OLDER CLI of the same wrapper with the SAME number (its end written before this press's end began) proves nothing
    for (const [what, kept] of [['no CLI end', {}], ['another CLI\'s end', { cliEnd: { pid: 9999, code: 0, signal: null, at: 1 } }], ['an OLDER CLI\'s end with the SAME number (written before this end began — r11869 P1; RED at 8d56c9b38: read as proven, moved and started)', { cliEnd: { pid: 4343, code: 0, signal: null, at: Date.now() - 60000 } }]]) {
      const j2 = liveJudge('not-gone-' + what.replace(/\W+/g, '-'), { keptSide: kept });
      const r2 = await press(j2);
      ok(r2.ok === false && r2.code === 'live-not-proven' && r2.restartOn === null && (j2.H.rowOf(B, j2.A) || {}).state === 'held' && j2.calls.child.length === 0 && j2.calls.removed.length === 0 && fs.existsSync(j2.sideFile),
        `⑤ the wrapper proven gone but its kept side file names ${what}: not proven — not moved, NOT started; r12010 F1: the side file KEPT (the only record of a CLI not proven ended — RED at 697dea69c: removed)`, { r2, removed: j2.calls.removed });
    }
  }
  {
    // ⑥ L3: BOTH PROVEN GONE, NOT MOVED (the check after the end refuses) ⇒ the row back, and the page's tail starts it again WHERE IT STANDS
    const j = liveJudge('check-refuses', { child: (args) => (args[1] === 'CHECK' ? { ok: false, code: 'target-holds', under: 'other', said: 'the other account already holds files' } : { ok: true, moved: true }) });
    const r = await press(j);
    ok(r.ok === false && r.code === 'target-holds' && r.restartOn === S && r.said === 'Home T already holds files of this conversation. It stays on Work S.' && (j.H.rowOf(B, j.A) || {}).state === 'held' && (j.H.rowOf(B, j.A) || {}).holder === S
      && j.calls.order.join(',') === 'end,child:CHECK,removed',
      '⑥ the check after the end refuses: not moved, the cause and «It stays on Work S.», started again where it stands (restartOn = Work S); the kept files removed', { r, order: j.calls.order });
    // ⑦ the move CUT (no answer): the row stays «moving», NOT started (no create starts it while the row moves) — said, «It is stopped.»
    const j2 = liveJudge('move-cut', { child: (args) => (args[1] === 'MOVE' ? null : { ok: true, ids: [] }) });
    const r2 = await press(j2);
    ok(r2.ok === false && r2.code === 'unfinished' && r2.restartOn === null && (j2.H.rowOf(B, j2.A) || {}).state === 'moving' && /It is stopped\.$/.test(r2.said) && j2.calls.removed.join() === WID,
      '⑦ the move cut after the end: «moving», NOT started, «… It is stopped.»; the kept files removed (the row keeps the identities)', r2);
    // ⑧ the move refused with nothing under the target: back, started again where it stands
    const j3 = liveJudge('move-back', { child: (args) => (args[1] === 'MOVE' ? { ok: false, code: 'no-database', under: 'none', said: 'no database' } : { ok: true, ids: [] }) });
    const r3 = await press(j3);
    ok(r3.ok === false && r3.code === 'no-database' && r3.restartOn === S && (j3.H.rowOf(B, j3.A) || {}).state === 'held' && (j3.H.rowOf(B, j3.A) || {}).holder === S,
      '⑧ the move refused with nothing under the target: the row back, started again where it stands (restartOn = Work S)', r3);
    // ⑨ r12010 F5: a THROW after the end is ANSWERED — the cut row's own sentence with its code (the page says it in its language) and «It
    // is stopped.», nothing started, never the raw message; the hold off. The kept read itself broke, so its CLI was never proven gone:
    // F1 — the side file is KEPT (RED at 697dea69c: the throw reached the route, which answered its raw English message; the file removed)
    const j4 = liveJudge('throws-after', { readSide: (n) => { if (n === 3) throw new Error('kept read broke'); return undefined; } });
    const r4 = await press(j4).then((x) => x, (e4) => ({ threw: String(e4 && e4.message) }));
    ok(r4.ok === false && r4.code === 'unfinished' && r4.said === 'The move was cut partway. Press Switch billing again to finish it; until then it cannot be resumed. It is stopped.' && r4.restartOn === null && r4.live === true
      && !/kept read broke/.test(JSON.stringify(r4)) && (j4.H.rowOf(B, j4.A) || {}).state === 'moving' && j4.calls.removed.length === 0 && fs.existsSync(j4.sideFile) && j4.sess._moveHold === undefined,
      '⑨ r12010 F5: a throw after the end — answered by the cut row\'s sentence and «It is stopped.», NOT started, no raw message; the side file kept (its CLI never proven gone), the hold off', { r4, removed: j4.calls.removed });
  }
  {
    // ⑩ the rest of L1's order: a live conversation on ANOTHER machine, a terminal, a session ending, a harness that states no wrapper bound —
    // today's refusal, nothing begun; a cut row under a live conversation is not settled by a press
    // (an end under way at the first look is a person's Stop: its own words — ⑯, r12010 F4)
    for (const [what, o] of [['a terminal window', { sess: { mode: 'terminal' } }], ['no dtach socket', { sess: { socketPath: null } }],
      ['a harness that states no wrapper bound', { opts: { harnessOf: (id) => { const h = require(path.join(REPO, 'src/harnesses')).get(id); return h ? { ...h, wrapperEndBoundMs: 0 } : h; } } }]]) {
      const j = liveJudge('stands-' + what.replace(/\W+/g, '-'), o);
      const r = await press(j);
      ok(r.ok === false && r.code === 'running' && j.H.rowOf(B, j.A) === null && j.calls.end.length === 0, `⑩ ${what}: «running», nothing begun`, r);
    }
    // the press's person reaches the end: the route hands it (a person's own page)
    const ROUTES = fs.readFileSync(path.join(REPO, 'src/server/account-usage-routes.js'), 'utf8');
    ok(ROUTES.includes("J.move({ backend: b.backend, id: b.id, to: b.to, by: { kind: 'human', personPage: true, actBy: require('../device-audit.js').byOfReq(req) } })"),
      '⑩ the route hands the press\'s person to the judge (the end\'s actor)');
  }
  {
    // ⑪ THE WIRINGS the stand-ins above take the place of: the judge's own end is conversation-ops' endConversation with keepFiles, its
    // remover the one remover; the end body keeps the files when handed in (and its later look still removes them); the doors
    const JUDGE = fs.readFileSync(path.join(REPO, 'src/server/conversation-move.js'), 'utf8'), WH = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'), OPS = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf8');
    ok(JUDGE.includes("endLive = (target, by, opts) => require('./conversation-ops.js').endConversation(target, by, opts),") && JUDGE.includes("removeFiles = (wid) => require('./wrapper-files.js').removeWrapperFiles(path.join(dataDir, 'session-buffers'), wid),")
      && JUDGE.includes("{ reply: (m) => heard.push(m), keepFiles: true }") && JUDGE.includes('const own = S._accountId ? String(S._accountId) : MACHINE_LOGIN;'),
      '⑪ the judge\'s end is the person\'s own end (conversation-ops endConversation) with keepFiles; its remover the one remover (wrapper-files removeWrapperFiles)');
    ok(OPS.includes('endTree: endTree === true, keepFiles: keepFiles === true });') && WH.includes('if (!standing.length && !keepFiles) dropFiles();') && WH.includes('try { dropFiles(); } catch (e) { broke.push(e); }'),
      '⑪ the end body keeps the files when handed in (never at its own end), and an end not proven gone still removes them at its later look');
  }
  {
    // ⑫ L1 — THE DOORS, each by name. A person's send through THE ONE TYPING PATH (the page's Enter and steer, the For-you reply, Send again,
    // a comment, a dispatch, a group hand-over) is REFUSED by name while the hold stands, nothing written (driven for real); the hold off,
    // the same send is not refused for it
    const UI = require(path.join(REPO, 'src/server/user-input.js'));
    const written = [];
    const s = { backend: B, backendSessionId: 'x', mode: 'chat', pty: { write: (l) => written.push(l) }, socketPath: path.join(ROOT, 'no-such.sock'), _moveHold: { to: T, at: 1 } };
    const send = UI.createUserInputSender({ activeSessions: new Map([['w-hold', s]]), adapterRegistry: { get: () => null }, BUFFERS_DIR: path.join(ROOT, 'ui-buf'), broadcastToSession() { }, feedLive() { }, autoResume: null, reattachLocalPty() { }, ptyQuietSince: () => false, writeSessionInput: (x, l) => written.push(l), log() { } }).send;
    const r = send('w-hold', 'typed while it moves', { msgId: 'm-hold', origin: 'ws' });
    ok(r.ok === false && r.code === 'conversation_moving' && written.length === 0 && !!r.i18n && r.i18n.key === 'It is being moved to another account — this was not sent to it. Send it again once it runs there.',
      '⑫ a person\'s send while it moves: refused BY NAME at the one typing path, nothing written (RED at 19e75d0bd: written into a wrapper about to end)', { r, written: written.length });
    delete s._moveHold;
    let r2 = null; try { r2 = send('w-hold', 'typed after', { msgId: 'm-after', origin: 'ws' }); } catch (e) { r2 = { threw: String((e && e.message) || e) }; }   // past the hold its own road (this rig gives it no adapter): only «not the move's refusal» is asked
    ok(!!r2 && r2.code !== 'conversation_moving', '⑫ …the hold off: the same send is not refused for it', r2);
    // the ws door: every act of the ONE LIST that reaches the CLI is refused by name to the page that pressed, its handles echoed (the
    // page gives the words back, answers a model press, ends a queue row); a view, an attach, a resize, a rename and Stop pass
    const WH = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'), CV = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
    const held = (WH.match(/const MOVE_HELD = new Set\(\[([^\]]*)\]\)/) || [])[1] || '';
    const list = held.split(',').map((x) => x.trim().replace(/^'|'$/g, '')).filter(Boolean);
    ok(['chat-input', 'input', 'queue-op', 'set-model', 'set-effort', 'set-permission-mode', 'set-response-style', 'interrupt', 'rewind', 'rewind-files', 'rewind-files-put-back', 'set-goal', 'review-start', 'permission-response', 'auto-resume'].every((x) => list.includes(x))
      && !['attach', 'kill', 'resize', 'view-close', 'rename-session', 'history-ask'].some((x) => list.includes(x))
      && WH.includes('if (refusedMoving(data)) return;') && WH.includes("code: 'conversation-moving', scope: 'action', sessionId: id, msgId: data.msgId ?? null, reqId: data.reqId ?? null")
      && CV.includes("if (msg.code === 'conversation-moving') {") && CV.includes("if (msg.of === 'set-model') this._statusBar?.answerModel?.({ ok: false, answer: msg.reqId ?? null });"),
      '⑫ the ws door: the fifteen acts that reach the CLI refused by name (scoped to the press, its handles echoed; the page answers each), a view / attach / resize / rename / Stop pass', list);
    // a peer message and a wake: HELD as a running conversation's (cause «moving», its words where every cause is said) — driven in
    // test-peer-delivery; here its wiring
    const CD = fs.readFileSync(path.join(REPO, 'src/server/conversation-deliver.js'), 'utf8'), CG = fs.readFileSync(path.join(REPO, 'src/channel-groups.js'), 'utf8');
    ok(CD.includes('if (s._moveHold) continue;') && CD.includes("if (s._moveHold) return { cause: 'moving',") && /const LIVE_FALLS = Object\.freeze\(\[[^\]]*'moving'/.test(CG),
      '⑫ a peer message and a wake: no frame while it moves — held as a running conversation\'s (cause «moving», one of the live falls)');
  }
  {
    // ⑬ 主开发 r11869 P2 — THE WINDOW BEFORE THE HOLD. A line the hub wrote into the wrapper's input ONE TICK before the press (its stamp: the
    // last write, session._inputAt), which the wrapper publishes 300 ms later (its turn in the side file): the reading again waits until the
    // last write is inputSettleMs old, sees the turn, takes the row back and refuses by name — nothing signalled
    const j = liveJudge('handed-before', { opts: { inputSettleMs: 800 } });
    j.sess._inputAt = Date.now();
    const pub = setTimeout(() => { const cur = JSON.parse(fs.readFileSync(j.sideFile, 'utf8')); fs.writeFileSync(j.sideFile, JSON.stringify({ ...cur, streaming: true, activePromptId: 'p-handed' })); }, 300);
    const t0 = Date.now();
    const r = await press(j);
    clearTimeout(pub);
    const row = j.H.rowOf(B, j.A);
    ok(r.ok === false && r.code === 'answering' && !!row && row.state === 'held' && row.holder === S && j.calls.end.length === 0 && j.calls.child.length === 0 && Date.now() - t0 >= 700,
      '⑬ a line handed over one tick before the press, published by the wrapper 300 ms later: the reading again waits for it (the last write settled), sees the turn — the row back, «answering», nothing signalled (RED at 8d56c9b38: read at once, ended and moved)', { r, row, end: j.calls.end.length, ms: Date.now() - t0 });
    // a line written AFTER the doors were held (a door not held): refused by name, the row back, nothing signalled. r12010 F6 (7): the late
    // write is handed by a SEAM after the hold — the reading again's own read of the side file — never a timer a loaded box can move; the
    // stamp is read once more in the tick the end begins (F2). RED at 697dea69c: the stamp read only before that read — ended and moved
    let j2 = null;
    j2 = liveJudge('handed-after', { readSide: (n) => { if (n === 2 && j2 && j2.sess._moveHold) j2.sess._inputAt = Date.now() + 5; return undefined; } });
    const r2 = await press(j2);
    ok(r2.ok === false && r2.code === 'answering' && (j2.H.rowOf(B, j2.A) || {}).state === 'held' && j2.calls.end.length === 0 && j2.calls.child.length === 0,
      '⑬ a line written after the doors were held (handed at the reading again\'s own read, F6 7): refused by name, the row back, nothing signalled', r2);
    // THE STAMP: every write through the pty a conversation is wired with stamps its moment (the one place: setupSessionPty); a frozen
    // stand-in keeps its own write and nothing throws
    const SSm = require(path.join(REPO, 'src/server/session-stdout.js'));
    let stamped = null, frozenOk = null;
    try {
      const root = path.join(ROOT, 'stamp'); fs.mkdirSync(path.join(root, 'buffers'), { recursive: true }); fs.mkdirSync(path.join(root, 'meta'), { recursive: true });
      const active = new Map();
      const eng = SSm.create({ rootDir: root, BUFFERS_DIR: path.join(root, 'buffers'), META_DIR: path.join(root, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: active, engine: {}, checkClaudeGoalStatus: () => { },
        broadcastToSession: () => { }, broadcastActiveSessions: () => { }, noteModelSeen: () => { }, noteHarnessModels: () => { }, recordUsageAttribution: () => { }, daemonPtyShim: (x) => x, agentEnv: () => process.env, sbSeenFirst: () => { }, getDeviceMgr: () => null, getHosts: () => null,
        getUsageHistory: () => null, getTelemetry: () => null, getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null });
      const wrote = [];
      const duck = { pid: noProcessPid(0), onData() { }, onExit() { }, write(d) { wrote.push(d); }, resize() { }, kill() { } };
      const sess = { backend: B, mode: 'chat', clients: new Map(), buffer: '', socketPath: null };
      active.set('stamp-1', sess);
      eng.setupSessionPty(sess, 'stamp-1', duck, { cleanupOnExit: false });
      const before = Date.now(); sess.pty.write('{"type":"chat-input"}\n');
      stamped = { at: sess._inputAt, before, wrote: wrote.length };
      const frozen = Object.freeze({ pid: noProcessPid(1), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } });
      const s2 = { backend: B, mode: 'chat', clients: new Map(), buffer: '', socketPath: null };
      active.set('stamp-2', s2);
      eng.setupSessionPty(s2, 'stamp-2', frozen, { cleanupOnExit: false }); frozenOk = true;
    } catch (e) { stamped = stamped || { threw: String((e && e.message) || e) }; frozenOk = frozenOk || String((e && e.message) || e); }
    ok(!!stamped && stamped.wrote === 1 && Number.isFinite(stamped.at) && stamped.at >= stamped.before && frozenOk === true,
      '⑬ THE STAMP: a write through the pty setupSessionPty wires is stamped (session._inputAt) and still written; a frozen stand-in keeps its own write and nothing throws', { stamped, frozenOk });
  }
  // ── r12010: U2's FOLLOW (主开发's ruling of the full round: F1–F7) ──
  const PI = require(path.join(REPO, 'src/proc-identity.js')), HO = require(path.join(REPO, 'data/bin/agy-handover.js'));
  const bootNow = (() => { try { return String(PI.bootToken() || ''); } catch { return ''; } })();
  /** a real stand-in program (named by number, start and boot as a side file names one) → { proc, id } */
  const standIn = async () => {
    const proc = spawn('sleep', ['120'], { stdio: 'ignore' });
    let tok = null; for (let i = 0; i < 60 && !tok; i++) { let t = null; try { t = PI.startTokenOf(proc.pid); } catch { t = null; } tok = t && t.token ? String(t.token) : null; if (!tok) await new Promise((r) => setTimeout(r, 50)); }
    return { proc, id: { pid: proc.pid, start: tok || '', boot: bootNow } };
  };
  const endOf = (proc) => new Promise((r) => { if (proc.exitCode !== null || proc.signalCode) return r(); proc.once('exit', () => r()); try { proc.kill('SIGKILL'); } catch { r(); } });
  {
    // ⑭ r12010 F1 — THE JUDGE NEVER REMOVES THE ONLY RECORD OF A PROGRAM IT COULD NOT PROVE ENDED. A stand-in CLI (a real process the side file
    // names by number, start and boot) outlives its wrapper: the end proves the wrapper gone, the kept file names no end of that CLI — not
    // proven: nothing moved, nothing started, and the side file STANDS. The next press on the now stopped conversation (the stopped road:
    // idsOf → the kept record's side file) hands THAT CLI to the child's gate — here the child's own test of an identity (agy-handover
    // `alive`): refused by that identity while it lives, through once it has ended. RED at 697dea69c: the file removed — the next press hands
    // no identity and moves under a CLI that still lives
    const C = await standIn();
    try {
      const asks = [];
      const child = (args) => {   // CHECK answers; MOVE asks the child's OWN gate test of the identities it is handed
        const a = JSON.parse(args[2]);
        if (args[1] === 'CHECK') return { ok: true, ids: [], mode: 'CHECK' };
        const live = [a.ids && a.ids.wrapper, a.ids && a.ids.cli].filter((x) => x && HO.alive(x));
        asks.push({ cli: a.ids && a.ids.cli ? a.ids.cli.pid : null, live: live.map((x) => x.pid) });
        return live.length ? { ok: false, code: 'running', said: 'the conversation\'s program is still running', live: live.map((x) => x.pid), mode: args[1], under: 'none' } : { ok: true, moved: true, children: 0, mode: args[1], ids: [] };
      };
      const j = liveJudge('f1-kept', { side: { childPid: C.id.pid, childStart: C.id.start, childBoot: C.id.boot, pidBoot: 'b-gone' }, keptSide: {}, child,
        opts: { keptOf: async () => ({ meta: { webuiSessionId: WID } }), heldNow: async (b, id) => RS.heldAccountOf(b, id, [stoppedRow(id, S)]) } });
      const r1 = await press(j);
      const keptNow = fs.existsSync(j.sideFile) && j.calls.removed.length === 0 && j.calls.child.length === 0;
      const r2 = await press(j);
      const ask2 = asks[0] || null;
      await endOf(C.proc);
      const r3 = await press(j);
      ok(!!C.id.start && r1.ok === false && r1.code === 'live-not-proven' && r1.restartOn === null && keptNow,
        '⑭ F1: the wrapper proven gone, its CLI (a live stand-in) NOT — not moved, not started, and its side file STANDS (RED at 697dea69c: removed through the one remover)', { r1, removed: j.calls.removed, start: C.id.start });
      ok(r2.ok === false && r2.code === 'running' && r2.said === 'The program of its last run is still alive, so it was not moved. Move it once that program has ended. It stays on Work S.' && !!ask2 && ask2.cli === C.id.pid && ask2.live.includes(C.id.pid),
        '⑭ F1: the next press on the stopped conversation hands THAT CLI to the gate — refused by its identity while it lives (RED at 697dea69c: no identity handed, moved under it)', { r2, ask2 });
      ok(r3.ok === true && r3.said === 'Now on Home T.' && (j.H.rowOf(B, j.A) || {}).holder === T && asks.length === 2 && asks[1].live.length === 0,
        '⑭ F1: …and once that CLI has ended the same press goes through', { r3, asks });
    } finally { await endOf(C.proc); }
  }
  {
    // ⑮ r12010 F2 — NOTHING THAT CAN WAIT STANDS BETWEEN THE LAST READING AND THE END's FIRST ACT. The target's second check (a stat bounded at
    // 5 s on a slow mount) runs BEFORE the reading again; a line written into its input while the target is checked (its stamp), or a turn the
    // hub marks then, is seen at the last reading: refused by name, the row back, nothing signalled. RED at 697dea69c: the second check ran
    // after the reading — ended and moved over what landed meanwhile
    for (const [what, act] of [['a line written into its input', (s) => { s._inputAt = Date.now() + 5; }], ['a turn the hub marks', (s) => { s._isStreaming = true; }]]) {
      let n = 0, x = null;
      x = liveJudge('f2-' + what.replace(/\W+/g, '-'), { opts: { stat: async () => { n++; if (n === 2 && x) act(x.sess); return {}; } } });
      const r = await press(x);
      ok(r.ok === false && r.code === 'answering' && (x.H.rowOf(B, x.A) || {}).state === 'held' && (x.H.rowOf(B, x.A) || {}).holder === S && x.calls.end.length === 0 && x.calls.child.length === 0 && n === 2 && x.sess._moveHold === undefined,
        `⑮ F2: ${what} WHILE the target is checked again — seen at the last reading: refused by name, the row back, nothing signalled (RED at 697dea69c: ended and moved)`, { r, n, end: x.calls.end.length });
    }
  }
  {
    // ⑯ r12010 F4 — THE PERSON's LATEST WORD STANDS: a Stop pressed during a press wins. Never «It is running — stop it», never «could not be
    // proven ended» after a clean Stop, and NOTHING started by the press: (a) a Stop under way at the press's first look; (b) one that begins
    // before the reading again (while the target is checked); (c) one under way when the press's end comes — the press's end JOINS it (the end
    // road marks the hold; that end keeps no files); (d) one that joins the press's end after it began — the move goes on, the page's tail
    // starts nothing. The end road's mark itself: driven through the REAL ws kill in test-end-holder-window. RED at 697dea69c: (a) (b)
    // «running»; (c) «could not be proven ended»; (d) restartOn set — the page starts the conversation the person has just stopped
    const stopNow = (x) => { x.sess._endState = 'ending'; x.sess._ending = new Promise((res) => setTimeout(() => { x.active.delete(WID); x.sess._ending = null; x.sess._endState = null; res({ type: 'killed', ok: true }); }, 30)); };
    const STOPPED = 'It stays on Work S. It is stopped.';
    const ja = liveJudge('f4-first'); stopNow(ja);
    const ra = await press(ja);
    ok(ra.ok === false && ra.code === 'stopped' && ra.said === STOPPED && ra.restartOn === null && ja.H.rowOf(B, ja.A) === null && ja.calls.end.length === 0 && ja.calls.child.length === 0,
      '⑯ F4 (a): a person\'s Stop under way at the press\'s first look — its end waited for, then «It stays on Work S. It is stopped.»: nothing begun, nothing started (RED at 697dea69c: «It is running — stop it, then move it.»)', ra);
    let nb = 0, jb = null;
    jb = liveJudge('f4-before', { opts: { stat: async () => { nb++; if (nb === 2 && jb) stopNow(jb); return {}; } } });
    const rb = await press(jb);
    ok(rb.ok === false && rb.code === 'stopped' && rb.said === STOPPED && rb.restartOn === null && (jb.H.rowOf(B, jb.A) || {}).state === 'held' && (jb.H.rowOf(B, jb.A) || {}).holder === S && jb.calls.end.length === 0 && jb.calls.child.length === 0 && jb.sess._moveHold === undefined,
      '⑯ F4 (b): a Stop that begins before the reading again (while the target is checked): the row back, «… It is stopped.», nothing signalled by the press, nothing started (RED at 697dea69c: «running»)', rb);
    const jc = liveJudge('f4-joined', { joinedStop: true });
    const rc = await press(jc);
    ok(rc.ok === false && rc.code === 'stopped' && rc.said === STOPPED && rc.restartOn === null && (jc.H.rowOf(B, jc.A) || {}).state === 'held' && jc.calls.child.length === 0,
      '⑯ F4 (c): the press\'s end joined a person\'s Stop under way (that end kept no files): «It stays on Work S. It is stopped.», never «could not be proven ended»; nothing started (RED at 697dea69c)', rc);
    const jd = liveJudge('f4-after', { stopJoins: true });
    const rd = await press(jd);
    ok(rd.ok === true && rd.restartOn === null && rd.said === 'It is on Home T now, but it did not start again — resume it there.' && (jd.H.rowOf(B, jd.A) || {}).holder === T,
      '⑯ F4 (d): a Stop that joined the press\'s end after it began: moved, and NOT started — «It is on Home T now, but it did not start again — resume it there.» (RED at 697dea69c: restartOn Home T, the page starts it)', rd);
    const je = liveJudge('f4-after-back', { stopJoins: true, child: (args) => (args[1] === 'CHECK' ? { ok: false, code: 'target-holds', under: 'other', said: 'the other account already holds files' } : { ok: true, moved: true }) });
    const re = await press(je);
    ok(re.ok === false && re.restartOn === null && re.said === 'Home T already holds files of this conversation. It stays on Work S. It is stopped.',
      '⑯ F4 (d): …not moved after such a Stop: where it stays, and «It is stopped.» — nothing started (RED at 697dea69c: restartOn Work S)', re);
  }
  {
    // ⑰ r12010 F5 — EVERY ANSWER SAYS WHERE IT STANDS: a row that could not be written back says the conversation STILL RUNS before the end,
    // and that it is STOPPED after it (RED at 697dea69c: neither). (A throw after the end: ⑨.)
    const j = liveJudge('f5-before', { readSide: (n) => (n === 2 ? { ...LIVE_SIDE, streaming: true, activePromptId: 'p-5' } : undefined) });
    j.H.back = async () => false;
    const r = await press(j);
    ok(r.ok === false && r.code === 'unfinished' && r.said === 'Nothing of it was moved, but the record of the move could not be written, so it cannot be resumed yet. Press Switch billing again to settle it. It still runs on Work S.' && r.restartOn === null && j.calls.end.length === 0,
      '⑰ F5: before the end, the row not written back: «… It still runs on Work S.», nothing signalled', r);
    const j2 = liveJudge('f5-after', { child: (args) => (args[1] === 'CHECK' ? { ok: false, code: 'target-holds', under: 'other', said: 'the other account already holds files' } : { ok: true, moved: true }) });
    j2.H.back = async () => false;
    const r2 = await press(j2);
    ok(r2.ok === false && r2.code === 'unfinished' && r2.said === 'Nothing of it was moved, but the record of the move could not be written, so it cannot be resumed yet. Press Switch billing again to settle it. It is stopped.' && r2.restartOn === null && j2.calls.end.length === 1,
      '⑰ F5: after the end, the row not written back: «… It is stopped.», nothing started', r2);
  }
  // the red controls below: copies of the judge, each with ONE edit anchored by name
  const MSRC = fs.readFileSync(path.join(REPO, 'src/server/conversation-move.js'), 'utf8');
  const MC = mutantCopies('conv-move-follow', REPO);
  // each edit through anchored() (scripts/scratch.mjs: gone or twice throws by name); a control whose anchor is gone is ONE red row by name and
  // the product stands in (its legs then read red), so the suite stays whole on a product before this unit
  const copyOf = (from, to, tag) => { try { return MC.load('src/server/conversation-move.js', anchored(MSRC, from, to, tag), tag); } catch (e) { ok(false, `ANCHOR (src/server/conversation-move.js, ${tag}): ${String((e && e.message) || e).slice(0, 160)}`); return CM; } };
  {
    // r15289 (d): THE MOMENT THIS END WAS OVER rides the answer (the pool's engine asks for a person's end from there on), never its text: each
    // child of the move is made to take a minute here (the clock alone is moved), and the moment stands before both. RED: a copy that hands on the landing's
    const over = async (M0, tag) => {
      const clock = Date.now, began = clock(); let far = 0;
      const j = liveJudge(tag, { CM: M0, child: (args) => { far += 60e3; return { ok: true, moved: true, children: 0, mode: args[1], ids: [] }; } });
      Date.now = () => clock() + far;
      try { const r = await press(j); return { r, after: r.endedAt - began, text: JSON.stringify(r) }; } finally { Date.now = clock; }
    };
    const g = await over(CM, 'ended-at'), r = await over(copyOf("{ value: endedAt, enumerable: false }", "{ value: Date.now(), enumerable: false }", 'ended-at-landing'), 'ended-at-red');
    ok(g.r.ok === true && g.after >= 0 && g.after < 60e3 && !g.text.includes('endedAt'), 'the answer of a landed move hands on the moment its own end was over, before its files moved, and not in its text', { after: g.after, text: g.text });
    ok(r.r.ok === true && r.after >= 120e3, 'RED: a copy that hands on the moment of the landing: a person\'s end in between reads as older', { after: r.after });
  }
  {
    // ⑱ r12010 F6 (1) — THE READING AGAIN's OTHER BRANCHES, each driven by a seam at the target's second check (just before the reading): the
    // session GONE from the list (it ended meanwhile: a Stop's words, F4); REPLACED by another session of the conversation («running», the row
    // back); an END BEGUN between the readings (⑯ (b)); the TARGET CHANGED between its two checks (its own refusal, the row back) — nothing
    // signalled. REDs: at 697dea69c the gone one says «running»; a copy without the «replaced» check, and one without the target's second
    // check, end and move
    const seam = (tag, act, o = {}) => { let n = 0, x = null; x = liveJudge(tag, { ...o, opts: { ...(o.opts || {}), stat: async () => { n++; if (n === 2 && x) { const v = act(x); if (v) throw v; } return {}; } } }); return x; };
    const g = seam('again-gone', (x) => { x.active.delete(WID); });
    const rg = await press(g);
    ok(rg.code === 'stopped' && rg.said === 'It stays on Work S. It is stopped.' && rg.restartOn === null && (g.H.rowOf(B, g.A) || {}).state === 'held' && g.calls.end.length === 0,
      '⑱ F6 (1): the session GONE from the list between the readings (it ended meanwhile): the row back, «… It is stopped.», nothing signalled (RED at 697dea69c: «running»)', rg);
    const NO_REPLACED = copyOf("      if (still[1] !== S) return await backBefore('running', 'it was replaced before the move began');\n", '', 'no-replaced-check');
    const NO_TARGET2 = copyOf("      { const cause = await targetCauseOf(backend, target, h); if (cause) return await backBefore(cause, 'the target changed before the move began'); }\n", '', 'no-second-target-check');
    const replace = (x) => { const other = { ...x.sess }; delete other._moveHold; x.active.delete(WID); x.active.set('live-2-1797000000001', other); };
    const gone = () => Object.assign(new Error('no such file'), { code: 'ENOENT' });
    for (const [what, act, M0, red] of [['REPLACED by another session of it', replace, CM, false], ['REPLACED — RED: a copy without the «replaced» check', replace, NO_REPLACED, true],
      ['the TARGET signed out between its two checks', gone, CM, false], ['the target signed out — RED: a copy without the target\'s second check', gone, NO_TARGET2, true]]) {
      const x = seam('again-' + what.replace(/\W+/g, '-').slice(0, 40), act, { CM: M0 });
      const r = await press(x);
      const held = r.ok === false && (r.code === 'running' || (r.code === 'target-signed-out' && r.said === 'Home T is not signed in. It stays on Work S.')) && (x.H.rowOf(B, x.A) || {}).state === 'held' && x.calls.end.length === 0;
      ok(red ? !held && x.calls.end.length === 1 : held, `⑱ F6 (1): ${what}: ${red ? 'ended and moved' : 'refused by name, the row back, nothing signalled'}`, { r, end: x.calls.end.length });
    }
  }
  {
    // ⑲ r12010 F6 (5) — WHERE IT RUNS FROM, as the hub keeps it: a live conversation on THIS MACHINE's OWN LOGIN (no account on the session)
    // moves from it; one started through a member-bound pool (its account the MEMBER's id, the pool's mark beside it — src/ws-create.js) moves
    // from that member. REDs: a copy that names the account `String(S._accountId)` (the own login lost: refused), and one that reads
    // `S.accountId` (a field the hub never writes on a session: the member taken for the machine's login)
    const HOME7 = path.join(ROOT, 'own-home-7'); fs.mkdirSync(HOME7, { recursive: true });
    const OWN = 'const own = S._accountId ? String(S._accountId) : MACHINE_LOGIN;';
    const NO_OWN = copyOf(OWN, 'const own = String(S._accountId);', 'own-login-lost'), WRONG = copyOf(OWN, 'const own = S.accountId ? String(S.accountId) : MACHINE_LOGIN;', 'wrong-field');
    const from = async (tag, sess, M0) => { const x = liveJudge(tag, { sess, CM: M0, opts: { homeDir: HOME7 } }); const r = await press(x); const mv = x.calls.child.find((y) => y[1] === 'MOVE'); return { r, from: mv ? JSON.parse(mv[2]).from : null }; };
    const OWN_SESS = { _accountId: undefined }, MEMBER_SESS = { _accountId: S, _poolMark: { pool: 'pool-0123456789ab' }, _heldPoolMember: S };
    const o1 = await from('f6-own', OWN_SESS, CM), o1r = await from('f6-own-red', OWN_SESS, NO_OWN);
    ok(o1.r.ok === true && o1.r.said === 'Now on Home T.' && o1.r.from === 'subscription' && o1.r.restartOn === T && !!o1.from && o1.from.account === 'subscription' && o1.from.own === true,
      '⑲ F6 (5): a live conversation on THIS MACHINE\'s OWN LOGIN (no account on the session) moves from it — its root the machine\'s home', o1);
    ok(!(o1r.r.ok === true && !!o1r.from && o1r.from.account === 'subscription'), '⑲ F6 (5) RED: a copy that names the account String(S._accountId) — the own login lost', o1r);
    const o2 = await from('f6-member', MEMBER_SESS, CM), o2r = await from('f6-member-red', MEMBER_SESS, WRONG);
    ok(o2.r.ok === true && o2.r.said === 'Now on Home T.' && o2.r.from === S && !!o2.from && o2.from.account === S,
      '⑲ F6 (5): a conversation a member-bound pool started (its account the MEMBER\'s id, the pool\'s mark beside it) moves from that member', o2);
    ok(!(o2r.r.ok === true && !!o2r.from && o2r.from.account === S), '⑲ F6 (5) RED: a copy reading S.accountId — the member taken for the machine\'s login', o2r);
  }
  {
    // ⑳ r12010 F6 (6) — A HUB RESTART IN THE MIDDLE OF A PRESS: the start's recovery over a «moving» row the press wrote BEFORE its end —
    // hand-built, its identities those of a program STILL ALIVE (real stand-in processes, by number, start and boot), nothing moved —
    // through the REAL child (FINISH's own read-only check, PLAN, for a row naming no checked members: nothing of it under the target ⇒ not-started) and the judge's real table: the row back on its
    // source, the files where they were, nothing signalled (the stand-ins live on). RED: a copy whose table keeps a «not-started» FINISH «moving»
    const W1 = await standIn(), C1 = await standIn();
    try {
      const NOT_STARTED = "  ['FINISH', 'not-started', 'none', 'back', 'settled-back', 'a new move (nothing of the cut one stood)'],";
      const KEEPS = copyOf(NOT_STARTED, "  ['FINISH', 'not-started', 'none', 'moving', 'unfinished', 'a new move (nothing of the cut one stood)'],", 'not-started-kept-moving');
      const run1 = async (tag, judgeMod) => {
        const W = realWorld(tag, judgeMod ? { judgeMod } : {}); const A = ID(); W.conv(A);
        await W.H.beginMove(B, A, { from: S, to: T, wrapper: W1.id, cli: C1.id });   // the row a press writes before its end (no checked members: r11423 R1)
        const out = await W.J.recover();
        const mine = (out || []).find((x) => x.key === `${B}:${A}`) || null;
        return { mine, row: W.H.rowOf(B, A), at: W.has(S, A), there: W.has(T, A), calls: W.calls.slice() };
      };
      const o = await run1('restart-mid-press', null);
      const alive = HO.alive(W1.id) && HO.alive(C1.id);
      ok(!!W1.id.start && !!o.mine && o.mine.state === 'back' && !!o.row && o.row.state === 'held' && o.row.holder === S && o.at.db && o.at.brain && !o.there.db && !o.there.brain && o.calls.join() === 'PLAN' && alive,
        '⑳ F6 (6): a hub restart in the middle of a press — the start\'s recovery over its «moving» row (cut BEFORE the end, the program alive): a press\'s row names no checked members, so FINISH\'s own read-only check (the REAL child\'s PLAN) answers not-started, placed by FINISH\'s table: the row back on Work S, nothing moved, nothing signalled', { o, alive });
      const k = await run1('restart-mid-press-red', KEEPS);
      ok(!!k.row && k.row.state === 'moving', '⑳ F6 (6) RED: a copy whose table keeps a «not-started» FINISH «moving» — the row is not given back', k);
    } finally { await endOf(W1.proc); await endOf(C1.proc); }
  }
  {
    // ㉑ r12010 F7, rewritten by round 425 (M4) — A HARNESS THAT STATES BOTH a wrapper end bound (a live move's precondition) and a resume verb
    // (VibeSpace may continue it by itself) could be sent a message while a move holds its doors. So such a harness is named HERE, one by
    // one, and each door of a continue reads the hold: the one queue at the continue's turn (askQueued), the core right before its delivery
    // (notNow), the hub's one send (sendToSession). The first two are driven, each with its red, in test-bound-move-goes-on ④ and ⑬; the
    // third is a line of server.js, read here. A harness stating both that is not named is red: its own legs come first. (The hub's other
    // writers — the goal and setting syncs, the pool's model set — still do not read the hold.)
    const HELD_ROADS = ['antigravity'];
    const H0 = require(path.join(REPO, 'src/harnesses')), src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
    const census = (list) => list.filter((h) => h && Number(h.wrapperEndBoundMs) > 0 && !!h.resume).map((h) => h.id);   // the resume verb: the descriptor's `resume` (harnesses resumeVerb)
    const all = H0.list(), unnamed = (list) => census(list).filter((id) => !HELD_ROADS.includes(id));
    ok(census(all).join() === HELD_ROADS.join() && unnamed(all).length === 0, '㉑ F7: the harnesses that state BOTH a wrapper end bound (a live move\'s precondition) and a resume verb are the ones named here', { both: census(all), named: HELD_ROADS });
    const planted = { ...all.find((h) => h && h.id === 'antigravity'), id: 'planted-both', resume: { verb: 'continue' } };
    ok(unnamed([...all, planted]).join() === 'planted-both', '㉑ F7 RED: a planted harness stating both, named nowhere, is told by the census', unnamed([...all, planted]));
    const DOORS = [['the queue, at the continue\'s turn', 'src/server/usage-pool-engine.js', /function askQueued\(q, s, requeue\) \{/, "s._moveHold ? 'it is being moved to another account' : "],
      ['the core, right before its delivery', 'src/server/auto-resume.js', /const notNow = \(\(\) => \{/, "if (session._moveHold) return 'being-moved';"],
      ['the hub\'s one send', 'server.js', /sendToSession: \(id, s, text/, 'if (s._moveHold) return false; ']];
    const reads = (text, at, line) => { const m = at.exec(text); return !!m && text.slice(m.index, m.index + 3000).includes(line); };   // the hold's line stands inside that door, not somewhere in its file
    for (const [name, file, at, line] of DOORS) {
      const text = src(file);
      ok(reads(text, at, line) && !reads(text.replace(line, ''), at, line), `㉑ F7: ${name} reads the hold (RED: its line cut, the check says so)`, { file, found: at.test(text), holds: text.includes(line) });
    }
  }
  for (const r of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 5 })) ok(r.pass, r.name, r.detail);
}

report();
