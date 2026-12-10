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
//      refused BY NAME with nothing begun: running, a resume in flight, a side file with no identities, the machine's own login (1b),
//      a target signed out, the same account, a usage read of the source that does not end within the bound; a read that ends within it
//      lets the move go on; a child refusal with nothing under the target puts the row BACK on the source (said) and names the act; a
//      child cut partway or silent keeps the row MOVING (unfinished); a second press while moving refuses; a resume that began between
//      the first look and the row is caught after the row (back, «running»); recover() finishes a moving row forward.
//   §2b A CUT MOVE IS SETTLED BY THE NEXT PRESS, in this life (主开发 r11084): cut after the first rename ⇒ the press finishes it, «Now on»;
//      cut before any rename ⇒ the press puts it back, «It stays on»; a press while a move RUNS ⇒ «already in progress», nothing
//      started twice; a press naming another target than the row's ⇒ the row's own direction settled first, said. RED at 940e2abfe: a
//      second press on a cut move answered «already in progress» (nothing ran) and the move waited for the next start.
//   §3 THE READ DOOR (src/server/cli-usage-door.js): a person's read of an account a move names is refused by name (account-moving);
//      readingNow is null with no read in flight.
// Run: node scripts/test-conversation-move.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';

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
    stat: over.stat || (async () => ({})), usageDoor: over.usageDoor || null, usageBoundMs: 120, ...over.opts });
  return { J, d, calls, H: CH.shared() };
}
{
  const { J, calls, H, d } = judge('happy');
  const A = ID();
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === true && r.from === S && r.to === T && r.said === 'Now on Home T.', 'a stopped conversation moves: «Now on Home T.»', r);
  const a = calls.child[0] ? JSON.parse(calls.child[0][2]) : null;
  ok(!!a && calls.child[0][1] === 'MOVE' && a.from.root === path.join(d, 'agy-subs', S) && a.to.root === path.join(d, 'agy-subs', T) && a.ids.cli.pid === 4343 && a.ids.wrapper.pid === 4242, 'the child is told MOVE, both roots under the hub\'s agy-subs, the last wrapper\'s and CLI\'s identities from its side file', a);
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
    ['machine-login', (o) => ({ ...o, opts: { heldNow: async () => ({ accountId: 'subscription' }) } })],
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
  ok(calls.child.length === 0 && H.rowOf(B, A) === null, 'nothing begun while the read ran', { child: calls.child.length });
}
{
  const A = ID();
  const { J, H } = judge('child-side', { child: () => ({ ok: false, code: 'side-file', said: 'a file beside its database', mode: 'MOVE', under: 'unknown' }) });
  const r = await J.move({ backend: B, id: A, to: T });
  const row = H.rowOf(B, A);
  ok(r.ok === false && r.code === 'side-file' && /Resume it on Work S and end it without sending anything, then move it\./.test(r.said) && /It stays on Work S\./.test(r.said), 'a side file: refused naming the one act that clears it, «It stays on Work S.»', r);
  ok(!!row && row.state === 'held' && row.holder === S && /side-file/.test(String(row.said)), 'the row is BACK on the source, said', row);
}
for (const [what, child] of [['cut partway', () => ({ ok: false, code: 'io', said: 'the move stopped', step: 'move', mode: 'MOVE', under: 'none' })], ['silent', () => null]]) {
  const A = ID();
  const { J, H } = judge('child-' + what.replace(/\W+/g, '-'), { child });
  const r = await J.move({ backend: B, id: A, to: T });
  const row = H.rowOf(B, A);
  ok(r.ok === false && r.code === 'unfinished', `the child ${what}: «unfinished»`, r);
  ok(!!row && row.state === 'moving' && !!row.said, `the child ${what}: the row stays MOVING, said (resumes refused by name until it finishes)`, row);
  const second = await J.move({ backend: B, id: A, to: T });
  ok(second.ok === false && second.code === 'unfinished' && second.settled === true && /Press Switch billing again to finish it/.test(second.said) && H.rowOf(B, A).state === 'moving', `the child ${what}: a second press SETTLES (FINISH asked again — still cut, it says the way out), never «in progress» when nothing runs`, second);
}
{
  const A = ID();
  let n = 0;
  const { J, H, calls } = judge('race', { opts: { inFlight: () => (++n > 1) } });
  const r = await J.move({ backend: B, id: A, to: T });
  const row = H.rowOf(B, A);
  ok(r.ok === false && r.code === 'running' && calls.child.length === 0, 'a resume that began between the first look and the row: refused after the row, no child', r);
  ok(!!row && row.state === 'held' && row.holder === S, 'its row went back on the source', row);
}
{
  const A = ID();
  const { J, H, calls } = judge('recover', { child: (args) => (args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'none' } : { ok: true, moved: true, mode: args[1] }) });
  await J.move({ backend: B, id: A, to: T });
  ok(H.rowOf(B, A).state === 'moving', 'a cut move is left moving');
  const out = await J.recover();
  ok(Array.isArray(out) && out.length === 1 && out[0].state === 'held' && out[0].on === T && calls.child[1][1] === 'FINISH', 'the boot\'s recovery runs FINISH and lands it on the target', { out, modes: calls.child.map((x) => x[1]) });
  ok(H.rowOf(B, A).state === 'held' && H.rowOf(B, A).holder === T && calls.follow.length === 1, 'held on the target, the kept record asked to follow', { row: H.rowOf(B, A), follow: calls.follow });
}

console.log('§2b A CUT MOVE IS SETTLED BY THE NEXT PRESS (r11084)');
{
  const A = ID();
  const { J, H, calls } = judge('settle-forward', { child: (args) => (args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'the move stopped', step: 'move', mode: 'MOVE', under: 'none' } : { ok: true, moved: true, mode: args[1] }) });
  const cut = await J.move({ backend: B, id: A, to: T });
  ok(cut.code === 'unfinished' && /Press Switch billing again to finish it/.test(cut.said) && !/next start/.test(cut.said), 'a cut move says the way out (press again), never «the next start» alone', cut);
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === true && r.settled === true && r.said === 'Now on Home T.' && calls.child.map((x) => x[1]).join(',') === 'MOVE,FINISH', 'cut after the first rename, then the press: FINISH forward — «Now on Home T.»', { r, modes: calls.child.map((x) => x[1]) });
  ok(H.rowOf(B, A).state === 'held' && H.rowOf(B, A).holder === T && calls.follow.length === 1, 'held on the target, the kept record asked to follow', H.rowOf(B, A));
}
{
  const A = ID();
  const { J, H, calls } = judge('settle-back', { child: (args) => (args[1] === 'MOVE' ? null : { ok: false, code: 'not-started', said: 'nothing of it stands under the target', mode: 'FINISH', under: 'none' }) });
  await J.move({ backend: B, id: A, to: T });
  ok(H.rowOf(B, A).state === 'moving', 'a move whose child gave no answer is left moving');
  const r = await J.move({ backend: B, id: A, to: T });
  ok(r.ok === false && r.code === 'settled-back' && r.said === 'The move that was cut is undone. It stays on Work S.' && calls.child.map((x) => x[1]).join(',') === 'MOVE,FINISH', 'cut before any rename, then the press: back — «It stays on Work S.»', r);
  ok(H.rowOf(B, A).state === 'held' && H.rowOf(B, A).holder === S && calls.follow.length === 0, 'held on the source again, nothing followed', H.rowOf(B, A));
}
{
  const A = ID();
  let release = null; const gateOpen = new Promise((r) => { release = r; });
  const { J, calls } = judge('in-flight', { opts: { run: async (bin, args) => { calls.child.push(args); await gateOpen; return { started: true, code: 0, stdout: JSON.stringify({ ok: true, moved: true, children: 0, mode: args[1] }) + '\n' }; } } });
  const first = J.move({ backend: B, id: A, to: T });
  for (let i = 0; i < 50 && calls.child.length === 0; i++) await new Promise((r) => setTimeout(r, 10));
  const second = await J.move({ backend: B, id: A, to: T });
  ok(second.ok === false && second.code === 'move-in-progress' && calls.child.length === 1, 'a press while a move of it RUNS: «A move of it is already in progress.», nothing started twice', { second, child: calls.child.length });
  release();
  const r1 = await first;
  ok(r1.ok === true && calls.child.length === 1, 'the running move ends as it would have', r1);
  const third = await J.move({ backend: B, id: A, to: S });
  ok(third.code !== 'move-in-progress', 'its mark is cleared when it ends (a later press is judged, never «in progress»)', third);
}
{
  const A = ID();
  const { J, H, calls } = judge('settle-other', { child: (args) => (args[1] === 'MOVE' ? { ok: false, code: 'io', said: 'cut', step: 'move', mode: 'MOVE', under: 'some' } : { ok: true, moved: true, mode: args[1] }) });
  await J.move({ backend: B, id: A, to: T });
  const r = await J.move({ backend: B, id: A, to: U });
  const fin = calls.child[1] ? JSON.parse(calls.child[1][2]) : null;
  ok(r.ok === true && r.to === T && r.said === 'An unfinished move to Home T was settled first — press again to move it to Third U. Now on Home T.', 'a press naming another target: the row\'s own direction settled first, said', r);
  ok(!!fin && calls.child[1][1] === 'FINISH' && fin.to.account === T && fin.from.account === S && H.rowOf(B, A).holder === T, 'the FINISH ran by the row\'s direction (S → T), not the press\'s target', fin && { from: fin.from.account, to: fin.to.account });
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

report();
