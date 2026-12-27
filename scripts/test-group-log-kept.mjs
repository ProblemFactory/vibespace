#!/usr/bin/env node
// test-group-log-kept — row B-574d (主开发 r17942): THE NEWEST MESSAGES OF EACH AGENT GROUP ARE KEPT IN MEMORY (src/group-tails.js), and what
// memory does not hold is read off the loop. FAST, in-process: the real groups engine, channel store and deliverer over a scratch folder
// (scripts/lib/paced-wake-rig.mjs). Every read of a group's log is counted by its road: ON the loop (the store's readTail) or off it.
//   ① one post into a group with thirty running members, a look of each one's strip behind it: how much of the log was read on the loop
//     (red: the reader of before, a look apiece)
//   ② memory answers what the file would, behind every door that writes a group's log or changes how it reads
//   ③ a line is told to memory in the very step that moves the group's newest time, never before and never after; one that the disk refused
//     leaves nothing behind (red: told before its write; told a step later; a refused line's group kept)
//   ④ the strip and the unread counts of a group memory does not hold: «not counted yet», read off the loop, told at the landing
//   ⑤ who must not go by that waits: a wake, a wake owed since the pace held it, the end of a conversation, a hand-over, a turn's start, an agent's
//     answer, a post (red, each without its wait). A log that does not come back: the wake is owed and goes once the log is read (red: it is lost), a
//     report names the group; it is never read a second time beside itself, nor waited for twice (red). An archive lifted under the wait is no end (red)
//   ⑥ the memory itself: how many reads at a time, what lands under a read, what it lets go and in which order
// Run: node scripts/test-group-log-kept.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { pacedRig } from './lib/paced-wake-rig.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const G = require(path.join(REPO, 'src/channel-groups.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
const GT = require(path.join(REPO, 'src/group-tails.js'));
const AR = require(path.join(REPO, 'src/agent-routes.js'));
const { makeRecord } = require(path.join(REPO, 'src/channel-record.js'));
const ROOT = scratch('group-log-kept');
fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('group-log-kept', REPO), srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const red = (rel, tag, ...edits) => M.load(rel, edits.reduce((src, [was, is]) => anchored(src, was, is, `${rel}: ${tag}`), srcOf(rel)), tag);
const ENGINE = 'src/server/groups-engine.js';
const T0 = 1_790_000_000_000, LOG = G.GROUP_ADAPTER_ID;
const cidOf = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [A, B, C, B2] = [1, 2, 3, 4].map(cidOf), NAMES = { [A]: 'alpha', [B]: 'beta', [C]: 'gamma' };
const rig = pacedRig({ ROOT, T0, NAMES });
const CROWD = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [cidOf(100 + i), `m${i}`])), crowdRig = pacedRig({ ROOT, T0, NAMES: CROWD });
const turns = async (n = 5) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
/** a fact awaited under a counted ceiling; one that does not come is red by its own name */
async function until(pred, what) { for (let i = 0; i < 8000; i++) { const v = pred(); if (v) return v; await new Promise((r) => { if (i < 2000) setImmediate(r); else setTimeout(r, 1); }); } throw new Error('NOT FORMED: ' + what); }
const leg = async (name, fn) => { console.log(name); const alive = setInterval(() => { }, 1000); try { await fn(); } catch (e) { ok(false, `${name}: the scene did not form`, String((e && e.stack) || e).slice(0, 700)); } finally { clearInterval(alive); } };   // `alive`: the engine's own bounds are unref'd, a hub listens beside them
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
/** every read of the groups' logs, by its road. `hold` = a promise a read off the loop waits for before it answers: the one that stands when it BEGINS, however long the disk takes */
function reads(R) {
  const w = { here: 0, off: 0, hold: null }, { readTail, readTailAsync } = R.store;
  R.store.readTail = (...a) => { w.here++; return readTail(...a); };
  R.store.readTailAsync = async (...a) => { w.off++; const h = w.hold, r = await readTailAsync(...a); if (h) await h; return r; };
  w.raw = readTail; w.zero = () => { w.here = 0; w.off = 0; };
  return w;
}
/** the bytes of the logs under `dir` read on the loop, whoever reads them */
function onLoop(dir) {
  const { openSync, readSync } = fs, fds = new Set(), at = path.join(dir, 'channels', 'msgs') + path.sep, seen = { bytes: 0, opens: 0 };
  fs.openSync = function (p, ...a) { const fd = openSync.call(this, p, ...a); fds.delete(fd); if (String(p).startsWith(at)) { fds.add(fd); seen.opens++; } return fd; };
  fs.readSync = function (fd, ...a) { const n = readSync.call(this, fd, ...a); if (fds.has(fd)) seen.bytes += n; return n; };
  return () => { Object.assign(fs, { openSync, readSync }); return seen; };
}
const ONE = { engine: { tailsBytes: 1 } };   // the engine keeps ONE group's log, the last asked
/** a group of alpha and beta, a word in it, and another group asked since: memory does not hold the first one's log any more */
async function cold(tag, o = {}) {
  const R = rig(tag, { ...ONE, ...o }), g = await R.group('lane', A, [B]), side = await R.group('side', A, [C]), w = reads(R);
  R.c.now += 1000; const first = (await R.eng.post({ group: g, from: A, text: 'the first word' })).message;
  const away = async () => { R.c.now += 1000; await R.eng.post({ group: side, from: A, text: 'a word elsewhere' }); w.zero(); };
  await away();
  return { R, g, side, w, first, away };
}

await leg('① one post into a group with thirty running members', async () => {
  const [by, ...rest] = Object.keys(CROWD), N = 2400;
  const scene = async (tag, mod = null) => {
    const R0 = crowdRig(tag), gid = await R0.group('many', by, rest), from = R0.store.groups.live().groups[gid].lastAt;
    const recs = Array.from({ length: N }, (_, i) => makeRecord({ adapterId: LOG, convId: gid, vendorId: `gm-${i}`, at: from + 1 + i, author: { id: by, name: CROWD[by], isSelf: false, isBot: false }, text: `message ${i} ${'x'.repeat(380)}`, mentions: [], raw: { kind: 'message' } }));
    for (let i = 0; i < N; i += 800) await R0.store.appendRecords(LOG, gid, recs.slice(i, i + 800));
    await R0.store.groups.update((gr) => { const g = gr.groups[gid]; g.lastAt = from + N; for (const m of g.members) m.reportedUpTo = from + N - 3; });
    R0.close();
    const R = crowdRig(tag + '-next', { dir: R0.dataDir, shared: { now: from + N + 60_000, timers: [] }, ...(mod ? { GE: mod } : {}) });   // a hub started over that log
    const strips = () => rest.map((cid) => R.eng.reportsForTurn(cid, { preview: true }).pending.length);
    const wait = R.eng.logsReady([gid]); if (wait) await wait; await turns();
    const before = strips(), stop = onLoop(R0.dataDir), r = await R.eng.post({ group: gid, from: by, text: 'one more' }), after = strips(), got = stop();
    R.close();
    return { ok: r.ok, before: [...new Set(before)].join(), after: [...new Set(after)].join(), ...got };
  };
  const now2 = await scene('many');
  // the reader of before: whoever asks reads the log's tail, on the loop
  const old = await scene('many-before', red(ENGINE, 'no memory', ["    const e = tails.get(gid, Math.min(want, needOf(gid)));\n", '    const e = null;\n'], ["    if (!asking.has(g.id)) {\n", '    return readLog(g.id);\n    if (!asking.has(g.id)) {\n']));
  ok(now2.ok && now2.before === '3' && now2.after === '4' && now2.bytes <= 4, `a post, and the strips of its ${rest.length} running members: each counts one more, and ${now2.bytes} byte(s) of the log were read on the loop (the append's own look at the last byte)`, now2);
  ok(old.ok && old.after === '4' && old.opens >= rest.length && old.bytes > 20e6, `RED CONTROL (no memory): the same post reads the log ${old.opens} times on the loop, ${(old.bytes / 1048576).toFixed(0)} MB`, old);
});

await leg('② memory answers what the file would, behind every door', async () => {
  const R = rig('same'), w = reads(R), g = await R.group('lane', A, [B, C]), next = async () => { R.c.now += 1000; };
  const roster = () => Object.entries(NAMES).map(([cid, name]) => ({ cid, name, groups: ['tg1'], reachability: null })), quiet = { info() { }, warn() { }, log() { } };
  const page = (eng, by) => Object.keys(R.store.groups.live().groups).map((gid) => { const r = eng.read({ by, group: gid, limit: 200 }); return JSON.stringify(r.ok ? r.records : r); }).join('\n');
  const wrong = [], did = [];
  /** the page of every group, as the engine that wrote says it and as one that has just started reads it from the files */
  const same = (door) => { const n = w.here, mine = page(R.eng, G.OWNER); if (w.here !== n) wrong.push(door + ' (memory did not answer)'); const fresh = page(GE.create({ store: R.store, deliver: null, broadcast() { }, now: () => R.c.now, roster, groupSetting: () => 'none', log: quiet }), G.OWNER); if (w.here === n) throw new Error('NOT FORMED: the other engine read no file'); if (mine !== fresh) wrong.push(door); did.push(door); };
  const post = async (from, text) => { await next(); return (await R.eng.post({ group: g, from, text })).message; };
  const one = await post(A, 'the word one'), two = await post(B, 'the word two'); same('a post');
  await next(); await R.eng.rename({ by: A, group: g, name: 'renamed' }); same('a rename');
  await R.eng.clearMessages({ group: g, ids: [one.vendorId], by: G.OWNER }); same('a clear');
  const three = await post(A, 'the word three'); await R.eng.takeBack({ by: A, to: g, ids: [three.vendorId] }); same('a take-back');
  await next(); await R.eng.leave({ by: C, group: g }); same('a member leaves');
  await next(); await R.eng.invite({ by: A, group: g, members: [C], quiet: true }); same('an invite');
  await next(); await R.eng.kick({ by: A, group: g, member: C }); same('a member is removed');
  await next(); await R.eng.invite({ by: A, group: g, members: [C], quiet: true });
  await next(); R.eng.conversationMoved(B, B2); await until(() => G.memberOf(R.eng.get(g), B2), 'beta goes on under another id'); same('a changed id');
  await next(); const pair = (await R.eng.sendToAgent({ from: A, to: C, text: 'hello', wake: false })).group.id; same('a pair is made');
  await next(); await R.eng.onConversationEnded(C, { why: 'archived' }); same('a member ends');
  await post(A, 'the word four'); same('a post after all of it');
  await next(); await R.eng.archive({ by: A, group: g }); same('an archive');
  ok(wrong.length === 0 && did.length === 12 && !!pair && !!two, `after ${did.join(', ')}: the same records, and memory answered each time`, wrong);
  R.close();
});

await leg('③ a line is told in the step that moves the newest time; a refused one leaves nothing', async () => {
  const scene = async (tag, mod = null) => {
    const R = rig(tag, mod ? { GE: mod } : {}), w = reads(R), g = await R.group('lane', A, [B]), append = R.store.appendRecords, was = R.eng.get(g).lastAt, seen = [];
    const look = () => { const moved = R.eng.get(g).lastAt !== was, has = R.eng.read({ by: G.OWNER, group: g }).records.some((r) => r.text === 'the new word'); seen.push(moved === has ? (moved ? 'both' : 'neither') : moved ? 'the time alone' : 'the line alone'); };
    // the line is on the disk and the engine has not heard it; then a look at every step behind that answer
    R.store.appendRecords = async (...a) => { const r = await append(...a); look(); let p = Promise.resolve(); for (let i = 0; i < 40; i++) p = p.then(look); return r; };
    R.c.now += 1000; await R.eng.post({ group: g, from: A, text: 'the new word' });
    const out = [...new Set(seen)].join(), here = w.here; R.close(); return { out, here };
  };
  const TELL = "    if (kept) tails.tell(g.id, rec);\n";
  const a = await scene('step'), early = await scene('step-early', red(ENGINE, 'told before its write', ["    let kept = false;\n", "    let kept = false; tails.tell(g.id, rec);\n"])), late = await scene('step-late', red(ENGINE, 'told a step later', [TELL, "    if (kept) Promise.resolve().then(() => tails.tell(g.id, rec));\n"]));
  ok(a.out === 'neither,both' && a.here === 0, 'a look at every step of a post: the time and the line move together', a);
  ok(early.out.includes('the line alone') && late.out.includes('the time alone'), 'RED CONTROLS: told before its write, a look shows a line that is not the group\'s yet; told a step later, one meets a time whose line is missing', { early, late });
  // the disk takes the line whole and then says no (its close threw): what the file holds is not what the engine was told
  const refused = async (tag, mod = null) => {
    const R = rig(tag, mod ? { GE: mod } : {}), g = await R.group('lane', A, [B]), append = R.store.appendRecords; let no = null;
    R.store.appendRecords = async (...a) => { await append(...a); throw Object.assign(new Error('EIO'), { code: 'EIO', written: true }); };
    R.c.now += 1000; try { const r = await R.eng.post({ group: g, from: A, text: 'the refused word' }); no = r.ok === false; } catch { no = true; }
    R.store.appendRecords = append;
    const says = R.eng.read({ by: G.OWNER, group: g }).records.length, holds = R.store.readTail(LOG, g, { limit: 50 }).length; R.close();
    return { no, says, holds };
  };
  const f = await refused('refused'), fx = await refused('refused-kept', red(ENGINE, 'a refused line keeps the group', [' if (!kept) tails.forget(g.id); }', ' }']));
  ok(f.no && f.says === f.holds, 'a line that the disk took and then refused: the group is read from its file again', f);
  ok(fx.no && fx.says === fx.holds - 1, 'RED CONTROL (the group kept in memory): its readers miss a line that the file holds', fx);
});

await leg('④ «not counted yet», read off the loop, told at the landing', async () => {
  const { R, g, w } = await cold('strip'), said = [];
  const eng = GE.create({ store: R.store, deliver: null, broadcast: (m) => { if (m.type === 'channel-groups-updated') said.push(m); }, now: () => R.c.now, roster: () => Object.entries(NAMES).map(([cid, name]) => ({ cid, name, groups: ['tg1'], reachability: null })), groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } }, onWarmed: () => { warmed = true; } });
  let warmed = false; await until(() => warmed, 'the start\'s own counting is over');
  const count = () => eng.listFor(B).find((x) => x.id === g).unread, strip = () => eng.reportsForTurn(B, { preview: true });
  const all = { counted: count(), strip: strip().pending.length };
  ok(all.counted === 1 && all.strip === 1, 'the start counted beta\'s one waiting word', all);
  R.close();
  // memory lets the group go and beta's mark moves back: the count and the strip are asked anew
  const Z = await cold('strip-cold'), h = gate(), told = []; Z.w.hold = h.p;
  const eng2 = Z.R.eng, count2 = () => eng2.listFor(B).find((x) => x.id === Z.g).unread, strip2 = () => eng2.reportsForTurn(B, { preview: true });
  await Z.R.store.groups.update((gr) => { G.memberOf(gr.groups[Z.g], B).reportedUpTo = Z.first.at - 1; });
  const first = { count: count2(), strip: strip2().pending.length, again: count2(), here: Z.w.here, off: Z.w.off };
  h.open(); Z.w.hold = null; await until(() => count2() !== null, 'the count is made'); told.push(count2(), strip2().pending.length);
  ok(first.count === null && first.again === null && first.strip === 0 && first.here === 0 && first.off === 1, 'a group that memory does not hold: the count is «not counted yet», the strip names nothing of it, ONE read is under way and none on the loop', first);
  ok(told.join() === '1,1' && Z.w.here === 0 && Z.w.off === 1, 'the read has landed: both are counted, from that one read', { told, here: Z.w.here, off: Z.w.off });
  Z.R.close();
  // a message is cleared, and its group's log has left memory when the strip is drawn again
  const cleared = async (tag, mod = null) => {
    const S = await cold(tag, mod ? { GE: mod } : {}), strip3 = () => S.R.eng.reportsForTurn(B, { preview: true }).pending.map((p) => p.text).join('|'), h3 = gate();
    await S.R.eng.logsReady([S.g]); const was = strip3(); await S.R.eng.clearMessages({ group: S.g, ids: [S.first.vendorId], by: G.OWNER }); await S.away();
    S.w.hold = h3.p; const under = strip3(), off = S.w.off; h3.open(); S.R.close(); return { was, under, off };
  };
  const cl = await cleared('strip-clear'), clX = await cleared('strip-clear-cut', red(ENGINE, 'a strip keeps the cleared words', ['      for (const m of g.members) forgetStrip(gid, m.member);', '     ']));
  ok(cl.was === 'the first word' && cl.off === 1 && !cl.under.includes('the first word'), 'a message is cleared: a strip drawn while the log is read does not show its words', cl);
  ok(clX.under.includes('the first word'), 'RED CONTROL (the strip keeps its part): the cleared words are shown until the log is read', clX);
});

await leg('⑤ who must not go by «not counted yet» waits', async () => {
  const WAKE = ['    const reads = logsReady([gid]);\n', '    const reads = null;\n'];
  // a wake asked for by hand, its group's log not in memory and slow to come
  const wake = async (tag, mod = null) => {
    const S = await cold(tag, mod ? { GE: mod } : {}), h = gate(), posts = S.R.posts.length; S.w.hold = h.p;
    const p = S.R.eng.wake(S.g, B, S.first, 'mention'); await turns(20); const held = S.R.posts.length - posts, here = S.w.here;
    h.open(); const r = await p; S.R.close();
    return { ok: r.ok, held, here, words: (S.R.posts[S.R.posts.length - 1] || {}).text || '' };
  };
  const wk = await wake('wake'), wkX = await wake('wake-cut', red(ENGINE, 'a wake does not wait', WAKE));
  ok(wk.ok && wk.held === 0 && wk.here === 0 && wk.words.includes('the first word'), 'a wake waits for the log and hands its words over', { ...wk, words: undefined });
  ok(wkX.here === 1, 'RED CONTROL (it does not wait): the log is read on the loop', { ...wkX, words: undefined });
  // …and one whose log does not come back within the wait: an @beta, its words behind a log that hangs
  const lateWake = async (tag, mod = null) => {
    const S = await cold(tag, { engine: { tailsBytes: 1, tailsLateMs: 1, logWaitMs: 40 }, ...(mod ? { GE: mod } : {}) }), slow = gate(); S.w.hold = slow.p; S.R.c.now += 1000;
    const r = await S.R.say(S.g, A, '@beta a word for you'), no = (r.refused || [])[0] || {}, rep = S.R.eng.reportsForTurn(B, {}), again = S.R.eng.logsReady([S.g]);
    const out = { ok: r.ok, no, owed: S.R.owed(B).length, posts: S.R.posts.length, here: S.w.here, off: S.w.off, marks: rep.marks.filter((m) => m.groupId === S.g).length, says: /could not be read just now/.test(rep.text), again: again === null };
    slow.open(); S.w.hold = null; await turns(20); await S.R.advanceTo(S.R.c.now + 31_000); await turns(20);
    S.R.close(); return { ...out, went: S.R.posts.length - out.posts, words: (S.R.posts[S.R.posts.length - 1] || {}).text || '', still: S.R.owed(B).length };
  };
  const no = await lateWake('wake-late'), noX = await lateWake('wake-late-cut', red(ENGINE, 'a late wake is let go', ['return r.late && !jump ? ', 'return false ? '])), noY = await lateWake('wake-late-twice', red(ENGINE, 'waited for twice', [' && tails.age(gid) < logWaitMs)', ')']));
  ok(no.ok && no.no.parked === true && no.no.reason === 'held — sent in about 30 s (the group\'s messages could not be read in time)' && no.owed === 1 && no.posts === 0, 'a log that does not come back within the wait: the wake is owed, and its sender is told so', { ...no, words: undefined });
  ok(no.went === 1 && no.still === 0 && no.words.includes('a word for you') && no.words.includes('(VibeSpace held this wake because the group\'s messages could not be read in time)'), 'the log has come: the wake goes with its words and says why it was held', no);
  ok(noX.ok && noX.owed === 0 && noX.went === 0 && !noX.no.parked, 'RED CONTROL (it is not owed): nobody is woken for it, then or later', { ...noX, words: undefined });
  ok(no.again && !noY.again, 'nobody waits a second time for a read that was waited for already — RED CONTROL (its age not asked): the next one waits the whole bound again', { again: no.again, red: noY.again });
  const S = await cold('report-late', { engine: { tailsBytes: 1, tailsLateMs: 1, logWaitMs: 40 } }), never = gate(); S.w.hold = never.p; await S.R.eng.logsReady([S.g]); const rep = S.R.eng.reportsForTurn(B, {});
  ok(S.w.here === 0 && S.w.off === 1 && !rep.marks.some((m) => m.groupId === S.g) && /could not be read just now/.test(rep.text), 'a report over such a log names the group and moves no mark, and nobody reads it a second time beside the read that hangs', { here: S.w.here, off: S.w.off, marks: rep.marks });
  never.open(); S.R.close();
  // a second wake inside the minute, owed: the log has left memory when its time comes
  const owed = async (tag, mod = null) => {
    const R = rig(tag, { ...ONE, ...(mod ? { GE: mod } : {}) }), g = await R.group('lane', A, [B]), side = await R.group('side', A, [C]);
    await R.at(100); await R.say(g, A, '@beta one'); await R.at(5100); await R.say(g, A, '@beta two'); await R.eng.post({ group: side, from: A, text: 'a word elsewhere' });
    const w = reads(R), was = { posts: R.posts.length, owed: R.owed(B).length }; await R.at(5100 + 60_000); await until(() => R.posts.length > was.posts, 'the owed wake went');
    R.close(); return { ...was, here: w.here, off: w.off, words: R.posts[R.posts.length - 1].text };
  };
  const ow = await owed('owed'), owX = await owed('owed-cut', red(ENGINE, 'an owed wake does not wait', ['ready: (cid, e) => logsReady([e && e.meta && e.meta.gid]), ', '']));
  ok(ow.posts === 1 && ow.owed === 1 && ow.words.includes('@beta two') && ow.here === 0 && ow.off >= 1, 'a wake owed since the pace held it waits for the log and goes with its words', { ...ow, words: undefined });
  ok(owX.here > 0, 'RED CONTROL (it does not wait): the log is read on the loop', { ...owX, words: undefined });
  // the end of a conversation counts what its pair will not deliver
  const ended = async (tag, mod = null) => {
    const R = rig(tag, { ...ONE, ...(mod ? { GE: mod } : {}) }), side = await R.group('side', A, [C]), pair = (await R.eng.sendToAgent({ from: A, to: B, text: 'hello', wake: false })).group.id;
    await R.eng.post({ group: side, from: A, text: 'a word elsewhere' }); const w = reads(R); await R.eng.onConversationEnded(B, { why: 'archived' });
    const here = w.here, end = w.raw(LOG, pair, { limit: 9 }).find((r) => r.raw && r.raw.kind === 'closed'); R.close(); return { here, lost: end && end.raw.lost };
  };
  const en = await ended('ended'), enX = await ended('ended-cut', red(ENGINE, 'an end does not wait', ['const reads = endReads(cid); if (reads) await reads;', 'const reads = null;']));
  ok(en.here === 0 && en.lost === 1, 'the end of a conversation waits for its pair\'s log and says how many words were not delivered', en);
  ok(enX.here > 0, 'RED CONTROL (it does not wait): the log is read on the loop', enX);
  // the message that wakes is cleared while the wake waits
  const wiped = async (tag, mod = null) => {
    const S = await cold(tag, mod ? { GE: mod } : {}), h = gate(); S.w.hold = h.p; const p = S.R.eng.wake(S.g, B, S.first, 'mention'); await until(() => S.w.off === 1, 'the wake waits'); await turns(20); S.w.hold = null;
    await S.R.eng.clearMessages({ group: S.g, ids: [S.first.vendorId], by: G.OWNER }); h.open(); const r = await p, card = (S.R.cards[S.R.cards.length - 1] || {}).text; S.R.close(); return { ok: r.ok, card };
  };
  const wi = await wiped('wiped'), wiX = await wiped('wiped-cut', red(ENGINE, 'the message as it was before the wait', ['G.recordsNow(g, RC.foldClears([rec], g.cleared))', 'G.recordsNow(g, [rec])']));
  ok(wi.ok && typeof wi.card === 'string' && !wi.card.includes('the first word') && String(wiX.card).includes('the first word'), 'a message cleared while its wake waited: the card does not show its words — RED CONTROL (the message as it was): it does', { wi, wiX });
  // the archive that ends it is lifted while the sweep waits for its pair's log
  const swept = async (tag, lifted, mod = null) => {
    const is = { [B]: 'archived' }, R = rig(tag, { engine: { ...ONE.engine, liveness: (cid) => ({ state: is[cid] || 'running' }) }, ...(mod ? { GE: mod } : {}) }), side = await R.group('side', A, [C]), pair = (await R.eng.sendToAgent({ from: A, to: B, text: 'hello', wake: false })).group.id;
    await R.eng.post({ group: side, from: A, text: 'a word elsewhere' }); const w = reads(R), h = gate(); w.hold = h.p; const p = R.eng.sweepEnded(); await until(() => w.off > 0, 'the sweep waits for the log'); await turns(20);
    if (lifted) is[B] = 'running'; h.open(); w.hold = null; const r = await p, end = w.raw(LOG, pair, { limit: 9 }).find((x) => x.raw && x.raw.kind === 'closed'); R.close(); return { closed: r.closed.length, lost: end ? end.raw.lost : null, here: w.here };
  };
  const sw = [await swept('swept', false), await swept('swept-lifted', true), await swept('swept-cut', true, red(ENGINE, 'the sweep judges, then waits', ['const reads = act.end ? endReads(act.cid) : null;', 'const reads = null;']))];
  ok(sw[0].closed === 1 && sw[0].lost === 1 && sw[0].here === 0 && sw[1].closed === 0 && sw[1].lost === null, 'a sweep waits for the logs before the verdict that acts: an archive lifted meanwhile ends nothing', sw);
  ok(sw[2].closed === 1, 'RED CONTROL (judged first, waited for behind it): the pair is closed all the same', sw[2]);
  // a post waits for the read it began beside its line, so what is told of it can be counted
  const LONG = ['POST_LOG_WAIT_MS = 2000;', 'POST_LOG_WAIT_MS = 6e5;'];   // both copies: a slow machine never ends the wait this leg looks into
  const posted = async (tag, mod) => {
    const S = await cold(tag, { engine: { tailsBytes: 1, logWaitMs: 6e5 }, GE: mod }), h = gate(), { update } = S.R.store.groups; S.w.hold = h.p; let done = false, over = false;
    S.R.store.groups.update = async (...a) => { try { return await update(...a); } finally { over = true; } };
    const p = S.R.eng.post({ group: S.g, from: A, text: 'one more' }).then(() => { done = true; });
    // behind that write a post has the wait and the telling left: nothing of a disk
    await until(() => over, 'its line stands and its group is written'); await turns(20); const early = done; h.open(); await p; S.R.close(); return early;
  };
  const po = [await posted('posted', red(ENGINE, 'a post waits as long as it takes', LONG)), await posted('posted-cut', red(ENGINE, 'a post does not wait', LONG, ['    if (reads) await reads;\n    announce([res.group.id], [rec]);', '    announce([res.group.id], [rec]);']))];
  ok(po[0] === false && po[1] === true, 'a post is told once its group\'s log is read — RED CONTROL (it does not wait): it is told before', po);
});

await leg('⑤ a hand-over into a running turn', async () => {
  const SH = require(path.join(REPO, 'src/server/stash-handover.js')), JM = require(path.join(REPO, 'src/job-model.js')), PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
  const scene = async (tag, mod = SH) => {
    const S = await cold(tag), typed = [], h = gate(); S.R.sessions.get('w-beta')._isStreaming = true;
    const view = mod.create({ activeSessions: S.R.sessions, getDeliver: () => S.R.deliver, getJobs: () => null, getGroups: () => S.R.eng, broadcastSessions() { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => S.R.c.now, dataDir: S.R.dataDir,
      getSendUserInput: () => (_wid, text) => { typed.push(text); return { ok: true, msgId: 'm' }; }, getSpendGuard: () => ({ authorize: () => ({ ok: true, identity: { key: 'k', name: 'k' } }), note() { } }), groupHandedWaitMs: 1, schedule: (fn, ms) => setTimeout(fn, ms) });
    S.w.hold = h.p; const p = view.handOverGroups('w-beta', { pressed: PRESS }); await turns(40); const before = typed.length; h.open(); S.w.hold = null; const r = await p; S.R.close();
    return { code: r.code || null, before, here: S.w.here, words: (typed[0] || '').includes('the first word') };
  };
  const a = await scene('handed'), x = await scene('handed-cut', red('src/server/stash-handover.js', 'a hand-over does not wait', ["const reads = typeof ge.logsReady === 'function' ? ge.logsReady(cid) : null;", 'const reads = null;']));
  ok(a.code === 'unconfirmed' && a.before === 0 && a.here === 0 && a.words, 'a hand-over waits for the log and writes its words into the turn', a);
  ok(x.here > 0, 'RED CONTROL (it does not wait): the log is read on the loop', x);
});

await leg('⑤ a turn\'s start and an agent\'s answer', async () => {
  const scene = async (tag, mod = AR, { hang = false } = {}) => {
    const S = await cold(tag, hang ? { engine: { tailsBytes: 1, tailsLateMs: 1 } } : {}), routes = {}, h = gate(); if (hang) S.w.hold = h.p;
    const app = { get: (p, f) => { routes['GET ' + p] = f; }, post: (p, f) => { routes['POST ' + p] = f; }, put() { }, delete() { }, use() { } };
    Object.assign(S.R.sessions.get('w-beta'), { agentToken: 'vsst_' + tag, cwd: '/tmp', _toolsIntroSeen: true, _mgrIntroSeen: true, _userInputAt: Date.now() });
    mod.setupAgentRoutes({ app, activeSessions: S.R.sessions, tasks: { groupsForSession: () => [], renderContext: () => '', snapshotForDiff: () => ({}), contextDirSignature: () => '', contextSignature: () => '', contentAtOf: () => 0, _persistRescueLine: () => '', backlogNudgeFor: () => '' },
      sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId,
      serverSetting: (k) => (k === 'agents.perTurnToolReminder' ? false : undefined), integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getGroups: () => S.R.eng });
    const ask = (p) => new Promise((resolve) => { const res = { headersSent: false, json(o) { res.headersSent = true; resolve(o); return res; }, status() { return res; } }; Promise.resolve(routes['GET ' + p]({ headers: { authorization: 'Bearer vsst_' + tag }, query: {} }, res)).catch((e) => resolve({ threw: String(e && e.message) })); });
    const list = hang ? null : await ask('/api/agent/msg/groups'), listed = { here: S.w.here, off: S.w.off }; if (!hang) await S.away();
    const turn = String((await ask('/api/agent/prompt-context')).context || ''), here = S.w.here, moved = () => Number(G.memberOf(S.R.eng.get(S.g), B).reportedUpTo) >= S.first.at;
    h.open(); for (let i = 0; i < 400 && !moved(); i++) await turns(1);   // the report is committed behind the answer
    const out = { list, listed, turn, here, moved: moved() }; S.R.close(); return out;
  };
  const AROUTES = 'src/agent-routes.js', t = await scene('turn'), x = await scene('turn-cut', red(AROUTES, 'the prompt hook does not wait', ['    if (readGroupLogs(req, res, promptContextRoute)) return;\n', '']));
  ok(t.turn.includes('the first word') && t.here === 0 && t.moved, 'a turn\'s start waits for the log: its report has the word, and the mark moves', { here: t.here, moved: t.moved, turn: t.turn.slice(0, 200) });
  ok(x.here > 0, 'RED CONTROL (it does not wait): the log is read on the loop', x.here);
  const row = t.list && (t.list.groups || []).find((r) => r.name === 'lane');
  ok(!!row && row.unread === 1 && /^1 message waiting/.test(String(t.list.waiting)) && t.listed.here === 0 && t.listed.off >= 1, 'an agent that asks for its groups hears how many words wait, from a log read off the loop', { row, waiting: t.list && t.list.waiting, listed: t.listed });
  const lx = await scene('answer-cut', red(AROUTES, 'an answer does not wait', ['ge.logsReady(cid, WAITING_LOGS_MS) : null;', 'null : null;']));
  ok(!lx.list.waiting, 'RED CONTROL (the answer does not wait): it says nothing of the word that waits', lx.list);
  const late = await scene('turn-late', red(AROUTES, 'the hook\'s bound, short', ['const GROUP_LOGS_MS = 2400;', 'const GROUP_LOGS_MS = 40;']), { hang: true });
  ok(late.here === 0 && !late.moved && /1 group\(s\) whose messages could not be read just now — "lane"/.test(late.turn), 'the log does not come back inside the hook\'s time: the turn starts, its report names the group as not read, the mark stays', { here: late.here, moved: late.moved, turn: late.turn.slice(0, 300) });
});

await leg('⑥ the memory itself', async () => {
  const rec = (at, text = 'w') => ({ vendorId: 'v' + at, at, text }), KB = 'x'.repeat(200);
  const shelf = (mod = GT, o = {}) => { const asked = [], doors = []; const t = mod.create({ needOf: () => 3, read: (gid) => { asked.push(gid); return new Promise((resolve, reject) => { doors.push({ gid, land: (recs = [rec(1)], whole = true) => resolve({ records: recs, whole }), fail: () => reject(Object.assign(new Error('EIO'), { code: 'EIO' })) }); }); }, ...o }); return { t, asked, doors, ids: (gid, n = 1) => { const e = t.get(gid, n); return e ? e.recs.map((r) => r.at).join() : null; } }; };
  const mut = (tag, ...edits) => red('src/group-tails.js', tag, ...edits);
  const lanes = async (mod) => { const s = shelf(mod, { lateMs: 1e6 }); for (let i = 0; i < 10; i++) s.t.load('g' + i); const line = s.asked.length; s.t.load('urgent', { urgent: true }); const past = s.asked.slice(line).join(); for (let i = 0; i < 11; i++) { s.doors[i].land(); await turns(2); } return { line, past, all: s.asked.length, kept: s.t.stats().groups }; };
  const l = await lanes(GT), lx = await lanes(mut('no lanes', ['while (busy < lanes && line.length)', 'while (line.length)']));
  ok(l.line === 4 && l.past === 'urgent' && l.all === 11 && l.kept === 11 && lx.line === 10, 'ten logs that nobody waits for are read four at a time, one that somebody waits for at once — RED CONTROL (no lanes): all ten at once', { l, lx });
  { const s = shelf(GT, { lateMs: 5 }); for (let i = 0; i < 5; i++) s.t.load('g' + i); const four = s.asked.length; await until(() => s.asked.length === 5 && s.t.late('g0'), 'a lane is given up'); ok(four === 4 && !s.t.late('g9'), 'a read that hangs gives its lane up and is called late'); for (const d of s.doors) d.land(); await turns(); }
  const under = async (mod) => { const s = shelf(mod); const p = s.t.load('g', { urgent: true }); s.t.tell('g', rec(2)); s.t.tell('g', rec(3)); s.doors[0].land([rec(1), rec(2)]); await p; return s.ids('g'); };
  ok(await under(GT) === '1,2,3' && await under(mut('not told', ['        for (const x of l.told) put(r.records, x);\n', ''])) === '1,2', 'lines that land while a log is read are in it once, read or not — RED CONTROL (not told): the one behind the read is missing');
  const spoilt = async (mod) => { const s = shelf(mod); const p = s.t.load('g', { urgent: true }); s.t.forget('g'); s.doors[0].land([rec(1)]); await turns(); if (s.doors[1]) s.doors[1].land([rec(1), rec(2)]); await p; return s.ids('g'); };
  ok(await spoilt(GT) === '1,2' && await spoilt(mut('not read again', ['        if (l.again) continue;\n', ''])) === '1', 'a line refused under a read: the log is read again — RED CONTROL (it is not): what was read beside the refusal is kept');
  { const s = shelf(); const p = s.t.load('g', { urgent: true }).then(() => 'kept', (e) => e.code); s.doors[0].fail(); ok(await p === 'EIO' && s.ids('g') === null && s.t.stats().reading === 0, 'a log that cannot be read is said to whoever waits, and nothing is kept'); }
  const three = GT.weightOf(rec(1, KB)) * 3, room = async (mod) => {
    const s = shelf(mod, { bytes: three, running: () => new Set(['old-running']) }), put = (gid) => s.t.land(gid, [rec(1, KB)], true), has = () => ['old-running', 'b', 'c', 'd', 'e'].filter((gid) => s.ids(gid)).join();
    put('old-running'); put('b'); put('c'); s.ids('b'); put('d'); const one = ['old-running', 'b', 'c', 'd'].filter((gid) => s.t.stats() && s.ids(gid)).join();
    const free = s.t.hold(['b', 'd']); put('e'); const two = has(); free(); return { one, two, bytes: s.t.stats().bytes <= three };
  };
  const rm = await room(GT), rx = await room(mut('who runs is not asked', ['on.has(gid) === last', 'last'])), rh = await room(mut('who is waited for is let go', [' && !held.has(gid)', '']));
  ok(rm.one === 'old-running,b,d' && rm.two === 'b,d,e' && rm.bytes, 'past its bound it lets the longest unasked go, one with a running member after the others, one that is waited for never', rm);
  ok(rx.one !== rm.one && rh.two !== rm.two, 'RED CONTROLS (who runs is not asked; who waits is not): another one goes', { rx, rh });
  const over = (mod) => { const s = shelf(mod, { bytes: 1 }); s.t.land('a', [rec(1)], true); s.t.land('g', [rec(1)], true); s.t.hold(['g'])(); return [s.ids('a'), s.ids('g')].join('|'); };
  const ov = over(GT), ovX = over(mut('the last one goes too', ['spare ?? [...kept.keys()].pop()', 'spare']));
  ok(ov === '|1' && ovX === '|', 'a wait has ended and memory is past its bound: the group asked last stays — RED CONTROL (nothing stays): each ask reads its log again', { ov, ovX });
  { const s = shelf(); s.t.land('g', [rec(1), rec(2), rec(3)], true); for (let i = 4; i < 300; i++) s.t.tell('g', rec(i)); const e = s.t.get('g'); ok(!!e && e.recs.length >= 3 && e.recs.length < 280 && e.recs[e.recs.length - 1].at === 299 && !e.whole, `a group that is written on and on keeps its newest (${e && e.recs.length} of 299), and knows it is not the whole log`); }
});

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 12, label: 'B-574d the kept logs ' })) ok(r.pass, r.name, r.pass ? undefined : r.detail);
report();
