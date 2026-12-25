#!/usr/bin/env node
// test-browser-driver-number.mjs — A NUMBER IS NO DRIVER (row B-5a6d, 主开发 r16284 and round 629, lane bl-design; the half of test-browser-driver-proof that asks this).
// The browser driver says «active» by the number in its session's file. A driver that was cut off leaves that file, and the machine gives its number to another program: a start was
// refused over it, a conversation's own start took it for its driver, and a Stop, the look before a start and a failed start ended that program.
// THE LAW: where the driver gave no answer of its own, only a driver of the process table with that number, that start and this session's name says that one runs there.
//   ⑪ a start goes on over such a number
//   ⑬ nor is it ended: by a Stop, by the look before a start, by a start that fails; an own driver that hangs is, and a table not read ends nothing
//   ⑭ a CONVERSATION's own start takes no such number either, nor does its failed record or a view: only a driver that answers, the process its record kept, or one the table has
//   RED beside each, by a changed copy of the one line it stands on.
// THE RIG: scripts/lib/driver-proof-world.mjs. Run: node scripts/test-browser-driver-number.mjs
import './scratch.mjs';   // FIRST: the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { checker } from './lib/check.mjs';
import { driverRig } from './lib/driver-proof-world.mjs';

const { ok, report } = checker();
const RIG = driverRig('driver-number', 'drvnum'), { K, ST, PATH_ENV, copyFile, at, sleep, set, lines, launched, verbs, stands, hold, endOne, rowOf, world, copyOf, stranger, short } = RIG;

// ── ⑪ ──
console.log('— ⑪ a number in the session\'s file, and no driver behind it');
const cutOff = async (Kmod, tag) => { const w = await world(Kmod, tag), other = stranger(); await sleep(30); w.socket(); set('stale', other); const r = await w.start(); w.end(); return { r, other, stands: stands(other) }; };
const G1 = await cutOff(K, 'cut-off'), g1 = await cutOff(copyOf('by-the-number', [['i && i.active && !i.silent && Number.isInteger(i.pid)', 'i && i.active && Number.isInteger(i.pid)']]), 'cut-off-red');
ok(G1.r.code === 'ready' && G1.r.pid === G1.r.launched && G1.stands, 'the driver itself gave no answer: nothing stands there, and the start brings up its own', { ...short(G1.r), other: G1.other });
ok(g1.r.code === 'driver_not_ours' && g1.r.err.holderPid === g1.other, 'RED, the number believed: VibeSpace\'s own start is refused, and a person is told to end a process that has nothing to do with it', short(g1.r));

// ── ⑬ ──
console.log('— ⑬ such a number is nobody\'s to end');
/** a start whose driver came up and gave no word; then (hangs) that driver goes on and answers nothing, or it is cut off and its number is, by now, a program's started since. And a person's Stop, or the next start */
const UNREAD = () => Object.assign([], { unread: true });   // a table not read, as the product's own reader says it
const after = async (Kmod, tag, act, { hangs = false, unread = false, another = false } = {}) => {
  let rows = []; const w = await world(Kmod, tag, { daemonTable: async () => { if (unread === 'thrown') throw new Error('a stand-in: not read'); return unread ? UNREAD() : rows; } });
  set('open', 'fail'); set('quiet', 1); const r = await w.start(), kept = w.rec().openUnresolved === true; let who = r.launched;
  if (hangs) { set('hung', 1); rows = [rowOf(who, w.sess, w.mine)]; }
  else { await endOne(who); who = stranger(); set('stale', who); if (another) rows = [rowOf(who, 'vs-bk-0000b6b6', w.mine)]; }
  set('open', null); let then = null; if (act === 'stop') { try { await w.kk.stop(w.p.id, { why: 'user' }); } catch { /* read below */ } } else then = await w.start();
  const rec = { ...w.rec() }; w.end(); return { formed: r.code === 'launch_failed' && kept, who, stands: stands(who), then: then && then.code, own: !!then && then.pid === then.launched, looks: rec.openUnresolved === true, said: rec.lastError || '' }; };
/** the table's row asked for its number, its start and its program, and not for WHOSE driver it is */
const ANOTHER = copyOf('anothers-too', [[' && [undefined, null, \'\', ns].includes((x.env || {}).AGENT_BROWSER_NAMESPACE)', '']]);
const NUMBER = ['if (a.silent && a.pid && !driverIn(', 'if (false && a.pid && !driverIn('], believed = copyOf('ends-the-number', [NUMBER]);
const N1 = await after(K, 'number-stop', 'stop'), n1 = await after(believed, 'number-stop-red', 'stop'), N2 = await after(K, 'number-start', 'start'), n2 = await after(believed, 'number-start-red', 'start');
ok([N1, n1, N2, n2].every((x) => x.formed) && N1.stands && !N1.looks && N2.stands && N2.then === 'ready' && N2.own && !n1.stands && !n2.stands, 'a program that has the number by now, started after the failed open: the Stop and the next start leave it, nothing stands there, and that start comes up (RED, the number believed: each of them ends it)', { stop: N1, start: N2, redStop: n1, redStart: n2 });
const N3 = await after(K, 'number-unread', 'stop', { unread: true }), n3 = await after(copyOf('unread-is-none', [['if (tableRead) a.active = false; else a.answered = false;', 'a.active = false;']]), 'number-unread-red', 'stop', { unread: true }), N7 = await after(K, 'number-thrown', 'stop', { unread: 'thrown' });
ok([N3, N7].every((x) => x.formed && x.stands && x.looks && x.said.includes(`its session names process ${x.who}, which may be another program's by now, and its driver gave no answer of its own, and the process table could not be read`) && !x.said.includes(`pid ${x.who}`)) && n3.formed && !n3.looks, 'the process table not read: nothing is ended, and the record says so, with the number and that it may be another program\'s, and keeps what the next Stop looks for (RED, not read taken for none: the record is clean over a driver nobody looked for)', { N3, N7, n3 });
const N4 = await after(K, 'hangs', 'stop', { hangs: true }), n4 = await after(copyOf('table-not-asked', [['!driverIn(rows0, a.pid, a.starttime, rec.ns)', '!driverIn([], a.pid, a.starttime, rec.ns)']]), 'hangs-red', 'stop', { hangs: true });
ok(N4.formed && n4.formed && !N4.stands && n4.stands, 'VibeSpace\'s own driver that hangs says the very same, and the table has it: ended by the Stop, as before (RED, the table not asked: it stays for good)', { N4, n4 });
const bare = async (Kmod, tag) => { const w = await world(Kmod, tag); let who = null; set('open', 'bare'); at.open = async () => { who = stranger(); set('stale', who); }; const r = await w.start(), rec = w.rec(); w.end(); return { code: r.code, stands: stands(who), left: (rec.openLeft || {}).what || null, looks: rec.openUnresolved === true }; };
const N5 = await bare(K, 'bare'), n5 = await bare(copyOf('ends-in-a-failure', [['a.pid && a.silent ? await tableOf(a) : null;', 'a.pid && a.silent ? null : null;'], [' || (a.silent && !row) || (!eph', ' || (!eph']]), 'bare-red');
ok(N5.code === 'launch_failed' && N5.stands && N5.left === null && !N5.looks && n5.code === 'launch_failed' && !n5.stands, 'a start that fails over such a number ends nothing either, and says that nothing stands there (RED: it ends the program)', { N5, n5 });
const mute = async (Kmod, tag, read = false) => { const n0 = launched().length, w = await world(Kmod, tag, { daemonTable: async () => (read ? launched(n0).filter((l) => stands(l.pid)).map((l) => rowOf(l.pid, w.sess, w.mine)) : UNREAD()) }); set('open', 'fail'); set('hung', 1); const r = await w.start(), rec = w.rec(); w.end(); return { code: r.code, stands: !!r.launched && stands(r.launched), left: (rec.openLeft || {}).what || null, looks: rec.openUnresolved === true && !!rec.socketDir }; };
const N6 = await mute(K, 'mute'), n6 = await mute(copyOf('unread-is-read', [['if (Array.isArray(rows) && !rows.unread) return { tableRead: true,', 'if (Array.isArray(rows)) return { tableRead: true,']]), 'mute-red');
ok(N6.code === 'launch_failed' && N6.stands && N6.left === 'silent' && N6.looks && n6.code === 'launch_failed' && n6.left === null && !n6.looks, 'its own driver gives no answer and the table is not read: left, and kept for the next Stop (RED, an unread table taken for an empty one: nothing is said to stand there)', { N6, n6 });

const N8 = await mute(K, 'mute-read', true), n8 = await mute(copyOf('no-row-counts', [['(t && !t.stands)) out =', 't) out =']]), 'mute-read-red', true);
ok(N8.code === 'launch_failed' && !N8.stands && N8.left === 'ended' && n8.code === 'launch_failed' && n8.stands && n8.left === null, 'its own driver gives no answer, and the table has it: the failed start ends it, as before (RED, its row not asked: it stays, and nothing is said to stand there)', { N8, n8 });
const N9 = await after(K, 'number-of-another', 'stop', { another: true }), n9 = await after(ANOTHER, 'number-of-another-red', 'stop', { another: true });
ok(N9.formed && n9.formed && N9.stands && !N9.looks && !n9.stands, 'the number is by now ANOTHER session\'s driver\'s: the Stop leaves it, and nothing of this profile stands there (RED, whose driver it is not asked: that Stop ends the other browser)', { N9, n9 });

// ── ⑭ ──
console.log('— ⑭ a conversation\'s own browser');
/** a conversation's own start over what stands in its session; then a person's Stop, on a clock that leaps (a Stop of a live record waits seconds for a driver to go by itself).
 *  `number`: the session's file names some program; `hangs`: a driver of its own that gives no answer; `older`: a driver that stood there first, with that launch file, and gives no
 *  word to the first question; `rowAs`: the row the table has of it. `before`: a first start went well, and since then its driver was cut off and its number given to a program («cut
 *  off»), or it hangs and its record reads failed («failed»). `meanwhile`: what comes about only once the open is asked: the session's file
 *  names some program («a number»), or the driver that open starts gives no answer («hangs»); `seen`: the table has what this start started */
const KEY = 'bk-0000a5a5', TALK = `vs-${KEY}`, PAIRS = [`AGENT_BROWSER_SESSION=${TALK}`, `AGENT_BROWSER_NAMESPACE=${TALK}`];
const talk = async (Kmod, tag, { number = false, hangs = false, older = null, rowAs = null, before = null, table = null, open = null, runsWith = null, stops = true, meanwhile = null, seen = false } = {}) => {
  let leaps = false, t = 0, rows = [], read = 'read'; const n0 = launched().length, mine = (l) => rowOf(l.pid, TALK, runsWith || w.mine);
  const w = await world(Kmod, tag, { now: () => Date.now() + (leaps ? (t += 1000) : t), daemonTable: async () => (read === 'unread' ? UNREAD() : rows.concat(runsWith || seen ? launched(n0).filter((l) => stands(l.pid)).map(mine) : [])) });
  const file = path.join(ST, `${TALK}.json`), ask = async () => { try { await w.kk.ensureEphemeral({ browserKey: KEY, sessionId: 's-1', envPairs: PAIRS, sessionName: 'Talk', variant: 'N' }); return null; } catch (e) { return e; } };
  const idOf = () => (w.kk._reg().profiles.find((x) => x.ephemeral) || {}).id, recOf = () => w.kk._reg().browsers[idOf()] || {}; let who = null, was = null; fs.rmSync(file, { force: true });
  if (before) { await ask(); const r = recOf(); who = r.pid;
    if (before === 'failed') { r.state = 'failed'; set('hung', 1); } else { await endOne(who); await sleep(30); /* another start: the start clock counts by 10 ms */ who = stranger(); r.pid = who; set('stale', who); } was = { pid: r.pid, starttime: r.starttime }; }
  if (number) { who = stranger(); set('stale', who); }
  if (hangs || older) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore', env: { PATH: PATH_ENV } }); c.unref(); who = c.pid; hold(who); fs.writeFileSync(file, JSON.stringify({ pid: who })); rows = [rowOf(who, TALK, older || w.mine)]; set(older ? 'quiet' : 'hung', 1); }
  if (rowAs) rows = [rowAs(rowOf(who, TALK, w.mine))];
  await sleep(30); set('open', open); set('runs-with', runsWith); if (table) read = table; if (meanwhile) at.open = async () => { if (meanwhile === 'hangs') set('hung', 1); else { who = stranger(); set('stale', who); } };
  const from = lines('calls.log').length, n1 = launched().length, err = await ask(), rec = { ...recOf() }, own = (launched(n1)[0] || {}).pid || null, opened = verbs(from).some((v) => v.split(' ')[0] === 'open');
  if (stops) { leaps = true; try { await w.kk.stop(idOf(), { why: 'user' }); } catch { /* read below: what stands */ } }
  w.end(); return { code: err ? err.code : rec.state, said: err ? err.message : '', who, own, pid: rec.pid || null, asItWas: !!was && rec.pid === was.pid && String(rec.starttime) === String(was.starttime), state: rec.state, opened, stands: who ? stands(who) : null, ownStands: own ? stands(own) : null }; };
const T1 = await talk(K, 'talk'), t1 = await talk(copyOf('talk-by-the-number', [['if (info && info.active && info.silent && Number.isInteger(info.pid)) {\n        const st =', 'if (false) {\n        const st =']]), 'talk-red', { number: true });
const T2 = await talk(K, 'talk-number', { number: true });
ok(T1.code === 'ready' && T1.pid === T1.own && T2.code === 'ready' && T2.opened && T2.pid === T2.own && T2.own !== null && T2.stands && T2.ownStands === false && t1.code === 'ready' && t1.pid === t1.who && !t1.stands, 'its session names a number that is some program\'s by now: a driver of its own is started, the record names that one, and a Stop ends it and leaves the program (RED, the number believed: the record takes the program, and the Stop ends it)', { T1, T2, t1 });
const T3 = await talk(K, 'talk-unread', { number: true, table: 'unread' }), t3 = await talk(copyOf('talk-unread-read', [['Array.isArray(t.v) && !t.v.unread ? t.v : null;', 'Array.isArray(t.v) ? t.v : null;']]), 'talk-unread-red', { number: true, table: 'unread', stops: false });
ok(T3.code === 'browser_not_answering' && !T3.opened && T3.pid === null && T3.stands && /could not be read, so whether it still runs is not known\. Nothing was started/.test(T3.said) && t3.code === 'ready' && t3.opened, 'the process table not read: refused by name, nothing opened, the number on no record, and a Stop ends nothing (RED, not read taken for none: a second driver is started over one that may live)', { T3, t3 });
const T4 = await talk(K, 'talk-hangs', { hangs: true, stops: false }), t4 = await talk(copyOf('talk-table-not-asked', [['if (!driverIn(rows, info.pid, st, ns)) info =', 'if (true) info =']]), 'talk-hangs-red', { hangs: true, stops: false });
ok(T4.code === 'ready' && T4.pid === T4.who && !T4.opened && t4.opened, 'its own driver that hangs says the very same, and the table has it: taken as before, nothing started over it (RED, the table not asked: it is opened over)', { T4, t4 });
const AFTER_OPEN = [['if (info && info.active && info.silent && F.startsReadable()) { const rows', 'if (false) { const rows']];
const T5 = await talk(K, 'talk-none-up', { number: true, open: 'none-up' }), t5 = await talk(copyOf('talk-same-number', AFTER_OPEN), 'talk-none-up-red', { number: true, open: 'none-up' });
ok(T5.code === 'launch_failed' && T5.pid === null && T5.stands && t5.code === 'ready' && t5.pid === t5.who && !t5.stands, 'the open says that all is well and brings no driver up: the same number is taken no more after it than before (RED: the record takes it, and the Stop ends the program)', { T5, t5 });
const T11 = await talk(K, 'talk-meanwhile', { meanwhile: 'a number', open: 'none-up' }), t11 = await talk(copyOf('talk-meanwhile-believed', AFTER_OPEN), 'talk-meanwhile-red', { meanwhile: 'a number', open: 'none-up' }), T12 = await talk(K, 'talk-meanwhile-unread', { meanwhile: 'a number', open: 'none-up', table: 'unread' });
ok([T11, T12].every((x) => x.code === 'launch_failed' && x.opened && x.pid === null && x.who && x.stands) && t11.code === 'ready' && t11.pid === t11.who && !t11.stands, 'nor is a number that stood nowhere before the open and is in the file after it, the table read or not (RED: the record takes it, and the Stop ends the program)', { T11, T12, t11 });
const SINCE = { meanwhile: 'hangs', seen: true, stops: false }, T13 = await talk(K, 'talk-hangs-since', SINCE), t13 = await talk(copyOf('talk-row-not-asked', [['if (!rows || !driverIn(rows, info.pid, await launchStart(info.pid), ns)) info =', 'if (true) info =']]), 'talk-hangs-since-red', SINCE);
ok(T13.code === 'ready' && T13.opened && T13.own !== null && T13.pid === T13.own && t13.code === 'launch_failed' && t13.pid === null, 'its own driver, that this very open started and that gives no answer since: the table has it, and the start goes on with it as before (RED, the table not asked: the start fails)', { T13, t13 });
const T6 = await talk(K, 'talk-fails', { open: 'fail', runsWith: copyFile }), t6 = await talk(copyOf('talk-keeps-it', [["out.ownFolder && !out.theirs && out.pid", "out.ownFolder && out.pid"]]), 'talk-fails-red', { open: 'fail', runsWith: copyFile });
ok(T6.code === 'launch_failed' && T6.own !== null && T6.pid === null && T6.ownStands === true && t6.code === 'launch_failed' && t6.pid === t6.own && t6.ownStands === true, 'its start fails over a driver of another data folder: left, on no record, and a person\'s Stop leaves it too (RED, its number kept: the record calls another VibeSpace\'s driver its own; that Stop asks whose it is and leaves it all the same: row B-3f56, test-browser-driver-stop)', { T6, t6 });
const T7 = await talk(K, 'talk-cut-off', { before: 'cut off' }), t7 = await talk(copyOf('talk-number-kept', [['prev.pid === info.pid && st != null && String(prev.starttime) === String(st);', 'prev.pid === info.pid;']]), 'talk-cut-off-red', { before: 'cut off' });
ok(T7.code === 'ready' && T7.own !== null && T7.pid === T7.own && T7.stands && t7.code === 'ready' && t7.pid === t7.who && !t7.stands, 'as it comes about: its driver was cut off, and the number its record kept is a program\'s by now, with another start: a new driver, and the program is left (RED, the record\'s number alone: the program is taken, and the Stop ends it)', { T7, t7 });
const T8 = await talk(K, 'talk-kept', { before: 'failed', stops: false }), t8 = await talk(copyOf('talk-not-kept', [['kept = !!prev && prev.pid === info.pid &&', 'kept = false && prev.pid === info.pid &&']]), 'talk-kept-red', { before: 'failed', stops: false });
ok(T8.code === 'ready' && T8.pid === T8.who && !T8.opened && t8.opened, 'the very process its record kept, by number and start, that gives no answer now: taken as before, with no row of it in the table (RED, the record not asked: it is opened over)', { T8, t8 });
const T9 = await talk(K, 'talk-put-back', { before: 'cut off', table: 'unread' }), t9 = await talk(copyOf('talk-not-put-back', [['if (prev) reg.browsers[profileId] = prev; else {', 'if (false) reg.browsers[profileId] = prev; else {']]), 'talk-put-back-red', { before: 'cut off', table: 'unread', stops: false });
ok(T9.code === 'browser_not_answering' && !T9.opened && T9.asItWas && T9.state === 'stopped' && T9.stands && t9.state === 'failed' && !t9.asItWas, 'the same with the process table not read: refused, and the record from before stands as it was (RED: it is lost, a failed one in its place)', { T9, t9 });
const AS = [['another start', (r) => ({ ...r, starttime: r.starttime + 1 }), copyOf('talk-any-start', [['&& (start == null || String(x.starttime) === String(start)) &&', '&&']])], ['another program', (r) => ({ ...r, argv: ['/usr/bin/sleep', 'agent-browser'] }), copyOf('talk-any-program', [["/agent-browser/.test(path.basename(String((x.argv || [])[0])))", 'true']])], ['another conversation\'s driver', (r) => ({ ...r, env: { ...r.env, AGENT_BROWSER_SESSION: 'vs-bk-0000b6b6', AGENT_BROWSER_NAMESPACE: 'vs-bk-0000b6b6' } }), ANOTHER]];
for (const [i, [what, rowAs, red]] of AS.entries()) { const x = await talk(K, `talk-row-${i}`, { number: true, rowAs }), r = await talk(red, `talk-row-${i}-red`, { number: true, rowAs, stops: false }); ok(x.code === 'ready' && x.pid === x.own && x.own !== null && x.stands && r.code === 'ready' && r.pid === r.who && !r.opened, `the table has that number with ${what}: no driver of this one (RED, not asked: it is taken for it)`, { x, r }); }
const T10 = await talk(K, 'talk-older', { older: copyFile, open: 'fail' }), t10 = await talk(copyOf('talk-older-taken', [['const { row, tableRead } = d || (eph && ownFolder) ?', 'const { row, tableRead } = d ?']]), 'talk-older-red', { older: copyFile, open: 'fail' });
ok(T10.code === 'launch_failed' && T10.pid === null && T10.stands && t10.code === 'launch_failed' && t10.pid === t10.who && !t10.stands, 'its start fails, and a driver of another data folder stood in its session before it: on no record, and a person\'s Stop leaves it (RED, whose it is not asked of an older one: the record names it, and that Stop ends it)', { T10, t10 });
{ const views = async (Kmod, tag) => { const w = await world(Kmod, tag); fs.rmSync(path.join(ST, `${TALK}.json`), { force: true }); set('stale', stranger()); const from = lines('calls.log').length, to = { ok: true, kind: 'ephemeral', ns: TALK, sessionName: TALK, envPairs: PAIRS }, port = await w.kk.streamPortFor(to), size = await w.kk.setViewportFor(to, { width: 800, height: 600 }); w.end(); return { port: port.code, size: size.code, asked: verbs(from).filter((v) => v !== 'session info') }; };
  const v = await views(K, 'views'), vr = await views(copyOf('views-by-the-number', [["if (!info || !info.active || info.silent) return { ok: false, port: null,", "if (!info || !info.active) return { ok: false, port: null,"], ["if (!info || !info.active || info.silent) return { ok: false, code: 'browser_stopped',", "if (!info || !info.active) return { ok: false, code: 'browser_stopped',"]]), 'views-red');
  ok(v.port === 'no-browser' && v.size === 'browser_stopped' && v.asked.length === 0 && ['stream', 'set'].every((x) => vr.asked.some((a) => a.split(' ')[0] === x)), 'a view of a conversation with no record asks such a session for nothing: neither its stream nor its page\'s size, which would start a driver that nobody records (RED: both are asked)', { v, vr }); }

await RIG.finish(ok, 22);
report();
