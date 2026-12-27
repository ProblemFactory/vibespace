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
//   ⑥ ONE FRAME AT A TIME for one member of one group: two posts behind one read (red: both messages twice, by two turns); one whose wake did not
//     go; an owed wake and a post beside the member's own turn, confirmed or never; a reply that is awaited, handed by whatever is composed meanwhile,
//     and what its row says in each case;
//     what a wake finds changed behind its wait: its mode, the member gone, the group archived
//     …a wake that passed the one it stood behind, an unconfirmed answer's own end, a member that stopped meanwhile, who is told «it does not reach
//     them», a member of two groups of which one log is late, a disk that failed a moment ago, a report that is given back before anybody
//     read it, a wake whose hour comes while a turn or another wake holds it (red, each)
//   ⑦ a wake whose log is late, by who asked: a person's press, a jump, a stopped member, an awaited reply; the words of each, that no pace held it; one that waits for a
//     clock and one that waits for its account, in either order
//   ⑧ the due wakes of a sweep do not stand behind one another; a page has its bound, is read once and asks again who may have it; «whole» is said of
//     a log that has nothing older (red: the newest 2,000 of 2,040 taken for all); a read that failed is not done again on the loop, and off it once a post; the landings of a
//     start are told together
//   ⑨ the memory itself: how many reads at a time, what lands under a read, what it lets go and in which order
// Run: node scripts/test-group-log-kept.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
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
const SPEND_GUARD = require(path.join(REPO, 'src/server/spend-guard.js'));
const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });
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
/** a fact awaited under a counted ceiling (about thirty seconds); one that does not come is red by its own name */
async function until(pred, what) { for (let i = 0; i < 30_000; i++) { const v = pred(); if (v) return v; await new Promise((r) => { if (i < 2000) setImmediate(r); else setTimeout(r, 1); }); } throw new Error('NOT FORMED: ' + what); }
const leg = async (name, fn) => { console.log(name); const alive = setInterval(() => { }, 1000); try { await fn(); } catch (e) { ok(false, `${name}: the scene did not form`, String((e && e.stack) || e).slice(0, 700)); } finally { clearInterval(alive); } };   // `alive`: the engine's own bounds are unref'd, a hub listens beside them
/** the hold of the account whose place the guards here name is lifted */
const lifted = async (R) => { SPEND_GUARD.noteGateFree(['picture-next'], R.c.now, ['look:made-up']); await new Promise((r) => setTimeout(r, 3)); await R.settle(); };
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; };
/** every read of the groups' logs, by its road. `hold` = a promise a read off the loop waits for before it answers: the one that stands when it BEGINS, however long the disk takes (`of`: this group's reads alone; a function = a promise for each of them); `back` = how many the disk has answered.
 *  `rest` = WHAT WAS ASKED OF THE DISK HAS ANSWERED, reads and writes, and what follows had its turn (it may ask for more). Never a count of turns in its place: on a loaded machine eighty of them
 *  are over before one read is. A read that the scene holds is past its disk: nothing waits for it here */
function reads(R) {
  const w = { here: 0, off: 0, back: 0, hold: null, of: null }, { readTail, readTailAsync, appendRecords, groups } = R.store, { update } = groups; let asked = 0, out = 0;
  const disk = async (ask) => { asked++; out++; try { return await ask(); } finally { out--; } };
  R.store.readTail = (...a) => { w.here++; return readTail(...a); };
  R.store.readTailAsync = async (...a) => { w.off++; const h = w.of && w.of !== a[1] ? null : typeof w.hold === 'function' ? w.hold() : w.hold, r = await disk(() => readTailAsync(...a)); w.back++; if (h) await h; return r; };
  R.store.appendRecords = (...a) => disk(() => appendRecords(...a)); groups.update = (...a) => disk(() => update(...a));
  w.raw = readTail; w.zero = () => { w.here = 0; w.off = 0; w.back = 0; };
  w.rest = async (what) => { for (let n = -1; n !== asked;) { n = asked; await until(() => out === 0, what); await turns(20); } };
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
  const page = async (eng, by) => { const out = []; for (const gid of Object.keys(R.store.groups.live().groups)) { const r = await eng.readPage({ by, group: gid, limit: 200 }); out.push(JSON.stringify(r.ok ? r.records : r)); } return out.join('\n'); }, asked = () => w.here + w.off;
  const wrong = [], did = [];
  /** the page of every group, as the engine that wrote says it and as one that has just started reads it from the files */
  const same = async (door) => { const n = asked(), mine = await page(R.eng, G.OWNER); if (asked() !== n) wrong.push(door + ' (memory did not answer)'); const fresh = await page(GE.create({ store: R.store, deliver: null, broadcast() { }, now: () => R.c.now, roster, groupSetting: () => 'none', log: quiet }), G.OWNER); if (asked() === n) throw new Error('NOT FORMED: the other engine read no file'); if (mine !== fresh) wrong.push(door); did.push(door); };
  const post = async (from, text) => { await next(); return (await R.eng.post({ group: g, from, text })).message; };
  const one = await post(A, 'the word one'), two = await post(B, 'the word two'); await same('a post');
  await next(); await R.eng.rename({ by: A, group: g, name: 'renamed' }); await same('a rename');
  await R.eng.clearMessages({ group: g, ids: [one.vendorId], by: G.OWNER }); await same('a clear');
  const three = await post(A, 'the word three'); await R.eng.takeBack({ by: A, to: g, ids: [three.vendorId] }); await same('a take-back');
  await next(); await R.eng.leave({ by: C, group: g }); await same('a member leaves');
  await next(); await R.eng.invite({ by: A, group: g, members: [C], quiet: true }); await same('an invite');
  await next(); await R.eng.kick({ by: A, group: g, member: C }); await same('a member is removed');
  await next(); await R.eng.invite({ by: A, group: g, members: [C], quiet: true });
  await next(); R.eng.conversationMoved(B, B2); await until(() => G.memberOf(R.eng.get(g), B2), 'beta goes on under another id'); await same('a changed id');
  await next(); const pair = (await R.eng.sendToAgent({ from: A, to: C, text: 'hello', wake: false })).group.id; await same('a pair is made');
  await next(); await R.eng.onConversationEnded(C, { why: 'archived' }); await same('a member ends');
  await post(A, 'the word four'); await same('a post after all of it');
  await next(); await R.eng.archive({ by: A, group: g }); await same('an archive');
  ok(wrong.length === 0 && did.length === 12 && !!pair && !!two, `after ${did.join(', ')}: the same records, and memory answered each time`, wrong);
  R.close();
});

await leg('③ a line is told in the step that moves the newest time; a refused one leaves nothing', async () => {
  const scene = async (tag, mod = null) => {
    const R = rig(tag, mod ? { GE: mod } : {}), w = reads(R), g = await R.group('lane', A, [B]), append = R.store.appendRecords, was = R.eng.get(g).lastAt, seen = [];
    const look = () => { const moved = R.eng.get(g).lastAt !== was, has = R.eng.reportsForTurn(B, {}).text.includes('the new word'); seen.push(moved === has ? (moved ? 'both' : 'neither') : moved ? 'the time alone' : 'the line alone'); };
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
    const says = (await R.eng.readPage({ by: G.OWNER, group: g })).records.length, holds = R.store.readTail(LOG, g, { limit: 50 }).length; R.close();
    return { no, says, holds };
  };
  const f = await refused('refused'), fx = await refused('refused-kept', red(ENGINE, 'a refused line keeps the group', [' if (!kept) tails.forget(g.id); }', ' }']));
  ok(f.no && f.says === f.holds, 'a line that the disk took and then refused: the group is read from its file again', f);
  ok(fx.no && fx.says === fx.holds - 1, 'RED CONTROL (the group kept in memory): its readers miss a line that the file holds', fx);
  // …and the replacement a clear writes, refused the same way: memory shows what the file does
  const cleared = async (tag, mod = null) => {
    const R = rig(tag, mod ? { GE: mod } : {}), g = await R.group('lane', A, [B]), append = R.store.appendRecords, m = (await R.eng.post({ group: g, from: A, text: 'a word to clear' })).message; let no = false;
    R.store.appendRecords = async (...a) => { await append(...a); throw Object.assign(new Error('EIO'), { code: 'EIO', written: true }); };
    try { await R.eng.clearMessages({ group: g, ids: [m.vendorId], by: G.OWNER }); } catch { no = true; }
    R.store.appendRecords = append; const w = reads(R); await R.eng.readPage({ by: G.OWNER, group: g }); const again = w.off; R.close(); return { no, again };
  };
  const cl = await cleared('refused-clear'), clX = await cleared('refused-clear-kept', red(ENGINE, 'a refused clear keeps the group', ['catch (e) { tails.forget(gid); throw e; }   // the log FIRST', 'catch (e) { throw e; }   // the log FIRST']));
  ok(cl.no && cl.again === 1 && clX.no && clX.again === 0, 'a clear whose line the disk took and then refused: the group is read from its file again — RED CONTROL (it is kept): memory goes on as if that line were not there', { cl, clX });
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
  // the landing is TOLD: nobody asks again, the list and the strips are sent by it; several logs that land one behind another are one telling. The scene ends by that landing, and where `lists` are awaited, by them
  const landing = async (tag, n, lists, mod = GE) => {
    const R = rig(tag), gids = []; for (let i = 0; i < n; i++) { const g = await R.group('lane ' + i, A, [B]); R.c.now += 1000; await R.eng.post({ group: g, from: A, text: 'a word' }); gids.push(g); }
    const side = await R.group('side', A, [C]), w = reads(R), said = []; let over = false, strips = 0, then = null;   // `then`: what is counted in the step that tells it (this engine keeps ONE group's log, the hub's keeps them all)
    const eng = mod.create({ store: R.store, deliver: null, broadcast: (m) => { if (m.type === 'channel-groups-updated') { said.push(m); then = eng.listFor(B).filter((x) => gids.includes(x.id)).map((x) => x.unread).join(); } }, onPending: () => { strips++; }, now: () => R.c.now, roster: () => Object.entries(NAMES).map(([cid, name]) => ({ cid, name, groups: ['tg1'], reachability: null })), groupSetting: () => 'none', log: { info() { }, warn() { }, log() { } }, tailsBytes: 1, onWarmed: () => { over = true; } });
    eng.listFor(B); await until(() => over, 'the start\'s own counting is over'); const wait = eng.logsReady([side]); if (wait) await wait; await turns();
    await R.store.groups.update((gr) => { for (const g of gids) G.memberOf(gr.groups[g], B).reportedUpTo = Number(gr.groups[g].lastAt) - 1; });
    const doors = []; w.hold = () => { doors.push(gate()); return doors.at(-1).p; }; w.zero(); said.length = 0; strips = 0; then = null;
    const unread = () => eng.listFor(B).filter((x) => gids.includes(x.id)).map((x) => x.unread).join(), cold2 = unread(); await until(() => w.back === n, 'the disk has answered each read of the list'); await turns(80); const early = said.length;
    w.hold = null; for (const d of doors) { d.open(); await turns(); }   // one behind another, as a disk answers
    await w.rest('the logs have landed'); await until(() => said.length >= lists, `${lists} list(s) sent by the landing`);
    const out = { cold: cold2, early, told: said.length, names: said.flatMap((m) => m.changed).length, strips, off: w.off, now: then, asked: n === 1 ? unread() : null }; R.close(); return out;
  };
  const la = await landing('landing', 1, 1), laX = await landing('landing-cut', 1, 0, red(ENGINE, 'the landing is not told', ['if (read.length && !groupsPaused()) announce(read);', '']));
  ok(la.cold === '' && la.told === 1 && la.strips >= 1 && la.now === '1' && laX.told === 0 && laX.asked === '1', 'the log has landed: the list is sent and the strips are drawn, by the landing itself — RED CONTROL (it is not told): nothing is sent, and who asks meets the count', { la, laX });
  const SOON = ['const LANDED_TELL_MS = 1000,', 'const LANDED_TELL_MS = 6e5,'];   // both copies: a slow machine never ends the wait of the first for the others
  const l3 = await landing('landing-three', 3, 1, red(ENGINE, 'told together, however slow the machine', SOON)), l3X = await landing('landing-three-cut', 3, 3, red(ENGINE, 'each landing told apart', SOON, ['if (!asking.size || landedLogs.size >= LANDED_TELL_MAX) tellLanded();', 'if (true) tellLanded();']));
  ok(l3.told === 1 && l3.names === 3 && l3.now === '1,1,1' && l3X.told >= 3, 'three logs that land one behind another: one list is sent, with the three — RED CONTROL (each apart): a list each', { l3, l3X });
  ok([la, laX, l3, l3X].every((x) => x.early === 0), 'RED CONTROL of the scene (it ends by a count of turns, as it did): the reads are held for as long as eighty turns take, and at their end nothing was sent in any of the four', { la, laX, l3, l3X });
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
  const WAKE = ['ahead = flight.ahead, reads = logsReady([gid], logWaitMs, since);\n', 'ahead = flight.ahead, reads = null;\n'];
  // a wake asked for by hand, its group's log not in memory and slow to come
  const wake = async (tag, mod = null) => {
    const S = await cold(tag, mod ? { GE: mod } : {}), h = gate(), posts = S.R.posts.length; S.w.hold = h.p;
    const p = S.R.eng.wake(S.g, B, S.first, 'mention'); await until(() => S.w.off + S.w.here > 0, 'the wake asks for the log'); await turns(20); const held = S.R.posts.length - posts, here = S.w.here;
    h.open(); const r = await p; S.R.close();
    return { ok: r.ok, held, here, words: (S.R.posts[S.R.posts.length - 1] || {}).text || '' };
  };
  const wk = await wake('wake'), wkX = await wake('wake-cut', red(ENGINE, 'a wake does not wait', WAKE));
  ok(wk.ok && wk.held === 0 && wk.here === 0 && wk.words.includes('the first word'), 'a wake waits for the log and hands its words over', { ...wk, words: undefined });
  ok(wkX.here === 1, 'RED CONTROL (it does not wait): the log is read on the loop', { ...wkX, words: undefined });
  // …and one whose log does not come back within the wait: an @beta, its words behind a log that hangs
  const lateWake = async (tag, mod = null) => {
    const S = await cold(tag, { engine: { tailsBytes: 1, tailsLateMs: 1, logWaitMs: 40 }, ...(mod ? { GE: mod } : {}) }), slow = gate(); S.w.hold = slow.p; S.R.c.now += 1000;
    const r = await S.R.say(S.g, A, '@beta a word for you'), no = (r.refused || [])[0] || {}, rep = S.R.eng.reportsForTurn(B, {}), t0 = performance.now(), again = S.R.eng.logsReady([S.g]); if (again) await again; const waited = again ? performance.now() - t0 : 0;
    const out = { ok: r.ok, no, owed: S.R.owed(B).length, posts: S.R.posts.length, here: S.w.here, off: S.w.off, marks: rep.marks.filter((m) => m.groupId === S.g).length, says: /could not be read just now/.test(rep.text), waited };
    slow.open(); S.w.hold = null; await S.w.rest('the log has come'); await S.R.advanceTo(S.R.c.now + 31_000); await S.w.rest('what the wake wrote stands');
    S.R.close(); return { ...out, went: S.R.posts.length - out.posts, words: (S.R.posts[S.R.posts.length - 1] || {}).text || '', still: S.R.owed(B).length };
  };
  const no = await lateWake('wake-late'), noX = await lateWake('wake-late-cut', red(ENGINE, 'a late wake is let go', ['if (r.late && !jump) return owedLate(', 'if (false) return owedLate('])), noY = await lateWake('wake-late-twice', red(ENGINE, 'waited for twice', [' && tails.age(gid) < logWaitMs)', ')'], ['(gid) => logWaitMs - tails.age(gid)', '() => logWaitMs']));
  ok(no.ok && no.no.parked === true && no.no.refused === 'log-late' && no.no.reason === 'held — sent in about 30 s (the group\'s messages could not be read in time)' && no.owed === 1 && no.posts === 0, 'a log that does not come back within the wait: the wake is owed, and its sender is told so', { ...no, words: undefined });
  ok(no.went === 1 && no.still === 0 && no.words.includes('a word for you') && no.words.includes('(VibeSpace held this wake because the group\'s messages could not be read in time)'), 'the log has come: the wake goes with its words and says why it was held', no);
  ok(noX.ok && noX.owed === 0 && noX.went === 0 && !noX.no.parked, 'RED CONTROL (it is not owed): nobody is woken for it, then or later', { ...noX, words: undefined });
  ok(no.waited === 0 && noY.waited >= 35, 'nobody waits a second time for a read that was waited for already — RED CONTROL (its age not asked): the next one waits the whole bound of 40 ms again', { waited: no.waited, red: noY.waited });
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
  const po = [await posted('posted', red(ENGINE, 'a post waits as long as it takes', LONG)), await posted('posted-cut', red(ENGINE, 'a post does not wait', LONG, ['      if (reads) await reads;\n      announce([res.group.id], [came, rec].filter(Boolean));', '      announce([res.group.id], [came, rec].filter(Boolean));']))];
  ok(po[0] === false && po[1] === true, 'a post is told once its group\'s log is read — RED CONTROL (it does not wait): it is told before', po);
});

await leg('⑤ a hand-over into a running turn', async () => {
  const SH = require(path.join(REPO, 'src/server/stash-handover.js')), JM = require(path.join(REPO, 'src/job-model.js'));
  const scene = async (tag, mod = SH) => {
    const S = await cold(tag), typed = [], h = gate(); S.R.sessions.get('w-beta')._isStreaming = true;
    const view = mod.create({ activeSessions: S.R.sessions, getDeliver: () => S.R.deliver, getJobs: () => null, getGroups: () => S.R.eng, broadcastSessions() { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log() { }, warn() { } }, now: () => S.R.c.now, dataDir: S.R.dataDir,
      getSendUserInput: () => (_wid, text) => { typed.push(text); return { ok: true, msgId: 'm' }; }, getSpendGuard: () => ({ authorize: () => ({ ok: true, identity: { key: 'k', name: 'k' } }), note() { } }), groupHandedWaitMs: 1, schedule: (fn, ms) => setTimeout(fn, ms) });
    S.w.hold = h.p; const p = view.handOverGroups('w-beta', { pressed: PRESS }); await until(() => S.w.off + S.w.here > 0, 'the hand-over asks for the log'); await turns(40); const before = typed.length; h.open(); S.w.hold = null; const r = await p; S.R.close();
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
    h.open(); if (hang) await S.w.rest('the log has come, after the turn began'); else await until(moved, 'the report is committed behind the answer');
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

/** `lane` with alpha, beta and gamma, a plain word in it that beta was not handed, and its log out of memory: a read of it waits for `open` */
async function held(tag, { mod = null, engine = {}, more = {} } = {}) {
  const R = rig(tag, { engine: { ...ONE.engine, ...engine }, ...(mod ? { GE: mod } : {}), ...more }), g = await R.group('lane', A, [B, C]), side = await R.group('side', A, [C]);
  await R.turn(B); R.c.now += 1000; const plain = (await R.eng.post({ group: g, from: A, text: 'a plain word' })).message; R.c.now += 1000; await R.eng.post({ group: side, from: A, text: 'a word elsewhere' });
  const w = reads(R), h = gate(), append = R.store.appendRecords, S = { R, g, side, w, plain, lines: 0, open: () => { h.open(); w.hold = null; } }; w.hold = h.p;
  R.store.appendRecords = async (...a) => { const r = await append(...a); S.lines++; return r; };
  S.stand = async (n) => { await until(() => S.lines === n, 'the lines stand'); await w.rest('their groups are written, and each post asks for the log'); };
  S.quiet = async (what) => { await w.rest(what); await R.settle(); await w.rest(what); };   // …and the wakes that were looked at meanwhile have ended
  S.of = (cid) => R.posts.filter((p) => p.cid === cid).map((p) => p.text);
  return S;
}

/** which of the scenes' orders a frame carries */
const has = (t) => ['the first order', 'the second order', 'an order', 'the reply'].filter((x) => t.includes(x)).join('+');
await leg('⑥ one frame at a time for one member of one group', async () => {
  // two posts, each naming beta, behind one read
  const two = async (tag, mod = null, more = {}, { answer = null, jump = null, beside = false } = {}) => {   // beside: the first frame's post ends once a second one is out as well
    const S = await held(tag, { mod, more }); let sent = 0; if (answer || beside) S.R.deliver.deliverToConversation = async (cid, text) => { S.R.posts.push({ cid, text }); sent++; if (beside) await until(() => sent === 2, 'a second frame is out beside the first'); return answer || { ok: true, lane: 'peer' }; };
    const p = [S.R.say(S.g, A, '@beta the first order'), S.R.say(S.g, C, '@beta the second order', jump ? { jump, jumpFor: B } : {})];
    await S.stand(2); const early = S.R.posts.length; S.open(); const r = await Promise.all(p);
    const out = { early, posts: S.of(B).map(has).join(' / '), told: r.map((x) => (x.woke[0] ? x.woke[0].rides || 'woke' : x.queued[0] ? 'queued' : (x.refused[0] || {}).refused)).join(), jump: r[1].jump || null, slot: S.R.eng.pacerFor(C)(B) === true, wait: S.R.eng.reportsForTurn(B, {}).text }; S.R.close(); return out;
  };
  const WIRE = [': y.at === null)), turns =', ': false)), turns ='], NOCHAIN = red(ENGINE, 'nobody asks for another wake', ['f = { ahead: flightsOf(g, member), handed', 'f = { ahead: [], handed'], WIRE);
  const a = await two('two'), ax = await two('two-cut', NOCHAIN, {}, { beside: true });
  ok(a.early === 0 && a.posts === 'the first order+the second order' && a.told === 'woke,wake' && a.slot && a.wait === '', 'two posts that name one member, behind one read: one frame with both, the second sender hears that its message is on its way, no turn is started for it and its place in the pace goes back', a);
  ok(ax.posts === 'the first order+the second order / the first order+the second order', 'RED CONTROL (each composes for itself): the member gets both messages twice, by two turns', ax);
  let n = 0; const b = await two('two-refused', null, { refuse: { has: () => (n += 1) === 1 } });
  ok(b.posts === 'the first order+the second order' && b.told.endsWith(',woke') && !b.told.startsWith('w'), 'the first wake is refused by the spend gate: the one behind it finds nothing on its way and goes itself, with both', b);
  // …the same with a member in a turn: the first frame waits in its queue, and the second message with it
  const QUEUED = { answer: { ok: true, queued: true, since: 5 } }, q = await two('two-queued', null, {}, QUEUED), qx = await two('two-queued-cut', red(ENGINE, 'a rider is listed as queued', ['if (r.ok && r.queued && !r.rides) queued.push(', 'if (r.ok && r.queued) queued.push(']), {}, QUEUED);
  ok(q.posts === 'the first order+the second order' && q.told === 'queued,wake' && qx.told === 'queued,queued', 'the frame waits behind a running turn: the second sender hears that its message is on its way with another one — RED CONTROL (listed as a wake of its own): it hears of a turn that is billed for it', { q, qx: qx.told });
  const j = await two('two-jump', null, {}, { ...QUEUED, jump: 'now' });
  ok(j.posts === 'the first order+the second order' && j.told === 'queued,wake' && j.jump && j.jump.outcome === 'refused' && j.jump.code === 'on-its-way', 'a jump whose message is on its way with another one used no level, and says so by name', j);
  // the frame before it is still on the wire when its time behind it is over
  const wire = async (tag, landed, mod = null) => {
    const S = await held(tag, { engine: { wakeBehindMs: 30 }, mod }), slow = gate(); let sent = 0;
    S.R.deliver.deliverToConversation = async (cid, text) => { sent++; if (sent > 1) { S.R.posts.push({ cid, text }); return { ok: true, lane: 'peer' }; } await slow.p; if (landed) S.R.posts.push({ cid, text }); return landed ? { ok: true, lane: 'peer' } : { ok: false, reason: 'its machine did not answer' }; };
    const p1 = S.R.say(S.g, A, '@beta the first order'), p2 = S.R.say(S.g, C, '@beta the second order'); await S.stand(2); S.open();
    const r2 = await p2, out = { sent, told: (r2.woke[0] || {}).rides || 'woke', kept: S.R.owed(B).length }; slow.open(); const r1 = await p1; out.first = r1.woke.length === 1; await S.quiet('the kept wake was looked at'); out.still = S.R.owed(B).length;
    await S.R.advanceTo(S.R.c.now + 65_000); out.posts = S.of(B).map(has).join(' / '); S.R.close(); return out;
  };
  const wl = await wire('wire', true), wf = await wire('wire-failed', false), wx = await wire('wire-cut', true, red(ENGINE, 'a frame on the wire is not asked for', WIRE));
  ok(wl.sent === 1 && wl.told === 'wake' && wl.kept === 1 && wl.first && wl.still === 0 && wl.posts === 'the first order+the second order', 'the frame before it is still on the wire past that time: the wake is kept behind it, and ends unsent when that one has landed', wl);
  ok(wf.sent === 1 && wf.kept === 1 && !wf.first && wf.posts === 'the first order+the second order', '…and goes, with both messages, when that one did not land', wf);
  ok(wx.sent === 2 && wx.posts === 'the first order+the second order / the first order+the second order', 'RED CONTROL (it is not asked for): both messages go out a second time beside it', wx);
  // …and never comes back: it is waited for once, by whoever comes first behind it. Counted are the timers that the engine's own `behind` sets, by their caller and never by their length:
  // the store writer beside it paces itself by timers as short, and a loaded machine brings them into any stretch
  const once = async (tag, mod = null) => {
    const S = await held(tag, { engine: { wakeBehindMs: 37.5 }, mod }), slow = gate(), waits = [], was = globalThis.setTimeout; let sent = 0; S.open();
    S.R.deliver.deliverToConversation = async (cid, text) => { sent++; if (sent === 1) await slow.p; S.R.posts.push({ cid, text }); return { ok: true, lane: 'peer' }; };
    const p1 = S.R.say(S.g, A, '@beta the first order'); await until(() => sent === 1, 'the first frame is on the wire'); globalThis.setTimeout = (f, ms, ...a) => { if (/\bat behind \(/.test(new Error().stack)) waits.push(ms); return was(f, ms, ...a); };
    try {
      S.R.c.now += 31_000; await S.R.say(S.g, C, '@beta the second order'); const first = waits.length; globalThis.setTimeout(() => { }, 12.5); S.R.c.now += 31_000;   // (that timer is somebody else's: not counted)
      await S.R.say(S.g, A, '@beta an order'); const more = waits.length - first; await S.R.say(S.g, A, '@beta the reply'); const kept = S.R.owed(B).length; await S.R.advanceTo(S.R.c.now + 31_000);
      return { more, kept, left: S.R.owed(B).length, posts: S.of(B).map(has).join(' / ') };
    } finally { globalThis.setTimeout = was; slow.open(); await p1; S.R.close(); }
  };
  const on = await once('once'), onX = await once('once-cut', red(ENGINE, 'each waits the whole time anew', ['const waitFor = (f) => (f.out === null ? wakeBehindMs : Math.max(0, wakeBehindMs - (performance.now() - f.out)));', 'const waitFor = (f) => wakeBehindMs;']));
  ok(on.more === 0 && on.kept === 1 && on.left === 0 && on.posts === 'the first order+the second order / an order / the reply', 'a frame that never comes back holds up one wake behind it, for its time: the next one goes at once, and so does one that the pace held', on);
  ok(onX.more === 1 && onX.left === 1 && onX.posts === 'the first order+the second order / an order', 'RED CONTROL (its time asked anew each time): every wake behind it waits, and the one that the pace held does not go', onX);
  // a wake that stood behind it is passed by a later one, whose time behind it is over first: its message went with that one, by no turn of the member's own
  const passed = async (tag, mod = null) => {
    const S = await held(tag, { engine: { wakeBehindMs: 30_000.5 }, mod }), slow = gate(), was = globalThis.setTimeout; let sent = 0, stood = 0, late = null; S.open();
    S.R.deliver.deliverToConversation = async (cid, text) => { sent++; if (sent === 1) await slow.p; S.R.posts.push({ cid, text }); return { ok: true, lane: 'peer' }; };
    const p1 = S.R.say(S.g, A, '@beta the first order'); await until(() => sent === 1, 'the first frame is on the wire');
    globalThis.setTimeout = (f, ms, ...a) => { if (!(ms > 20_000 && ms <= 30_000.5) || Number.isInteger(ms)) return was(f, ms, ...a); stood++; if (stood === 1) { late = f; return was(() => { }, 0); } return was(f, 0); };
    try {
      const p2 = S.R.say(S.g, C, '@beta the second order'); await until(() => stood === 1, 'the second wake stands behind the first'); S.R.c.now += 31_000; const r3 = await S.R.say(S.g, A, '@beta an order'); late(); const r2 = await p2;
      return `${(r3.woke[0] || {}).rides || 'woke'} ${(r2.woke[0] || {}).rides || 'woke'} ${S.of(B).map(has).join(' / ')}`;
    } finally { globalThis.setTimeout = was; slow.open(); await p1; S.R.close(); }
  };
  const ps = await passed('passed'), NOLANDING = red(ENGINE, 'nobody knows whose frame moved the mark', ['if (f.went && f.landed && G.memberOf(', 'if (false && G.memberOf(']), psX = await passed('passed-cut', NOLANDING);
  ok(ps === 'woke wake the first order+the second order+an order' && psX === 'woke turn the first order+the second order+an order', 'a later wake takes the words of the one that still stood in line: its sender hears of another wake — RED CONTROL (what landed is not remembered): of a turn of the member\'s own that never was', { ps, psX });
  // …and one who asks once that wake is over (two posts behind one read end in either order); what a turn of the member's own read is said to be that
  const over = async (tag, mod = null) => {
    const S = await held(tag, { mod }); S.open(); await S.R.say(S.g, A, '@beta the first order'); const w = await S.R.eng.wake(S.g, B, S.plain, 'mention'); S.R.c.now += 1000; const m = (await S.R.eng.post({ group: S.g, from: A, text: 'the reply' })).message; await S.R.turn(B);
    const t = await S.R.eng.wake(S.g, B, m, 'mention'), out = `${w.rides} ${t.rides} ${S.of(B).length}`; S.R.close(); return out;
  };
  const ov = await over('over'), ovX = await over('over-cut', NOLANDING);
  ok(ov === 'wake turn 1' && ovX === 'turn turn 1', 'the wake that took the message is over when the next one asks: its sender hears of a wake, and of a turn where a turn read it — RED CONTROL (what landed is not remembered): of a turn both times', { ov, ovX });
  // …for as long as it is a member: the copies hand their list out, nothing else shows it
  const gone = async (tag, wire, ...edits) => {
    const S = await held(tag, { mod: red(ENGINE, `what landed, shown (${tag})`, ['const landings = new Map();', 'const landings = globalThis.vsLandings = new Map();'], ...edits) }), kept = globalThis.vsLandings, slow = gate(); let out = false; S.open();
    if (wire) S.R.deliver.deliverToConversation = async (cid, text) => { out = true; await slow.p; S.R.posts.push({ cid, text }); return { ok: true, lane: 'peer' }; };
    const p = S.R.say(S.g, A, '@beta the first order'); await (wire ? until(() => out, 'the frame is on the wire') : p); const had = kept.size; await S.R.eng.leave({ by: B, group: S.g }); slow.open(); await p; S.R.close(); return `${had} ${kept.size}`;
  };
  const go = [await gone('gone', false), await gone('gone-wire', true)], goX = [await gone('gone-cut', false, ["for (const id of idsOf(rg.group, target)) landings.delete(rg.group.id + '|' + id);", '']), await gone('gone-wire-cut', true, ['f.landed && G.memberOf(getGroup(g.id), nowOf(g.id, member, f.landed.upTo))', 'f.landed'])]; delete globalThis.vsLandings;
  ok(go.join() === '1 0,0 0' && goX.join() === '1 1,0 1', 'a member that leaves takes that memory with it, also where a wake of it lands behind it — RED CONTROLS (not asked at the leaving; not asked at the landing): it stays for good', { go, goX });
  // a frame that was dropped from the member's queue is on no way
  const dropped = async (tag, mod = null) => {
    const S = await held(tag, { mod }); S.open(); S.R.deliver.deliverToConversation = async () => QUEUED.answer; const m = (await S.R.say(S.g, A, '@beta an order')).message;
    await S.R.store.groups.update((gr) => { for (const x of G.memberOf(gr.groups[S.g], B).queued) x.state = 'dropped'; }); const r = await S.R.eng.wake(S.g, B, m, 'mention'); S.R.close(); return r.ok ? r.rides || 'woke' : 'no';
  };
  const dr = [await dropped('dropped'), await dropped('dropped-cut', red(ENGINE, 'a dropped frame counts as on its way', ["return q.state === 'dropped' ? null : { rides: 'wake', queued: true", "return { rides: 'wake', queued: true"]))];
  ok(dr[0] === 'no' && dr[1] === 'wake', 'a wake for a message whose frame was dropped is not said to be on its way — RED CONTROL (it is)', dr);
  // the member's own turn starts while the post waits for the same read
  const own = async (tag, { confirm, mod = null, press = false }) => {
    const S = await held(tag, { mod }), t = S.R.eng.logsReady(B).then(() => S.R.eng.reportsForTurn(B, {})), p = S.R.say(S.g, press ? G.OWNER : A, '@beta an order', press ? { pressed: PRESS } : {});
    await S.stand(1); S.open(); const rep = await t, r = await p, kept = S.R.owed(B).length, slot = S.R.eng.pacerFor(press ? G.OWNER : A)(B) === true; await S.w.rest('the wake is kept');
    if (confirm) await S.R.eng.commitReports(B, rep.marks);
    const after = S.R.owed(B).length; await S.R.advanceTo(S.R.c.now + 15 * 60_000);
    const out = { turn: has(rep.text), told: (r.woke[0] || {}).rides || 'woke', kept, slot, after, posts: S.of(B).map(has).join(' / '), words: S.of(B).join('\n').includes('nothing confirmed it') }; S.R.close(); return out;
  };
  const NOTURN = ['    const out = unanswered(g, member, at);\n', '    const out = null;\n'];
  const c = await own('own', { confirm: true }), cx = await own('own-cut', { confirm: true, mod: red(ENGINE, 'the turn\'s own report is not asked', NOTURN) });
  ok(c.turn === 'an order' && c.told === 'turn' && c.kept === 1 && c.slot && c.after === 0 && c.posts === '', 'the member\'s own turn starts while a post waits: its report has the message, the post says so and starts nothing, then or later', c);
  ok(cx.turn === 'an order' && cx.posts === 'an order', 'RED CONTROL (that report is not asked for): the same message starts a turn of its own', cx);
  const d = await own('own-never', { confirm: false });
  ok(d.told === 'turn' && d.kept === 1 && d.after === 1 && d.posts === 'an order' && d.words, '…and that turn never says that it read the report: the wake goes behind it, and says why', d);
  const pr = await own('own-press', { confirm: false, press: true }), prX = await own('own-press-cut', { confirm: false, press: true, mod: red(ENGINE, 'a press is kept behind a turn', ['if (!r.unsure || jump || (!own && pressedByOwner(rec, pressed)) || keepBehind(', 'if (!r.unsure || jump || keepBehind(']) });
  ok(pr.turn === 'an order' && pr.told === 'turn' && pr.kept === 0 && pr.posts === '' && prX.kept === 1 && prX.posts === 'an order', 'a person\'s own press meets such a turn: it is told so and nothing is kept — RED CONTROL (kept): a turn that nobody pressed for starts minutes later', { pr, prX });
  // …by the clock: the answer may come for five minutes, and the wake is asked again then, whatever ends of turns there were meanwhile
  const DELIV = 'src/server/conversation-deliver.js', ends = async (tag, more = {}) => {
    const S = await held(tag, more), t = S.R.eng.logsReady(B).then(() => S.R.eng.reportsForTurn(B, {})), p = S.R.say(S.g, A, '@beta an order'); await S.stand(1); S.open(); await t; await p;
    const from = S.R.c.now, end = async (ms) => { await S.R.advanceTo(from + ms); await S.R.deliver.noteTurnEnd(S.R.sessions.get('w-beta')); await S.R.settle(); }; let at = null; S.R.answers.push(() => { at = S.R.c.now - from; return { ok: true, phase: 'written' }; });
    await end(60_000); await end(130_000); const tries = S.R.owed(B).map((e) => e.attempts.length).join(); await S.R.advanceTo(from + 20 * 60_000); S.R.close(); return `${tries} ${at}`;
  };
  const en = await ends('ends'), enX = await ends('ends-cut', { more: { DELIVER: red(DELIV, 'a wait is a try', ['else if (w.wait && w.forMs > 0) ', 'else if (false) ']) } });
  ok(en === '1 300000' && /^[2-9] \d+$/.test(enX) && Number(enX.split(' ')[1]) > 500_000, 'nothing confirms that turn, and two turns end meanwhile: the wake goes when the five minutes are over, to the instant, and none of the looks was a try — RED CONTROL (each counts as one): the steps grow over it and it goes minutes later', { en, enX });
  // …the member stops between that report and its confirm: nothing can be kept for it
  const stops = async (tag, mod = null) => {
    let gone = false; const S = await held(tag, { mod, more: { peerOf: (cid) => (gone && cid === B ? null : { name: cid, socketPath: '/dev/null' }) } });
    const t = S.R.eng.logsReady(B).then(() => { S.R.eng.reportsForTurn(B, {}); gone = true; S.R.sessions.delete('w-beta'); }), p = S.R.say(S.g, A, '@beta an order'); await S.stand(1); S.open(); await t; const r = await p, no = r.refused[0] || {};
    const out = `${(r.woke[0] || {}).rides || ''}|${no.owed === true ? 'its resume is owed' : no.reason || ''}|${S.R.owed(B).length}|${S.R.deliver.endedEntries(B).length}`; S.R.close(); return out;
  };
  const st = await stops('stops'), stX = await stops('stops-cut', red(ENGINE, 'the park\'s answer is not read', [' || keepBehind(gid, member, rec, own ?', ' || true || keepBehind(gid, member, rec, own ?']));
  ok(st === '|its resume is owed|0|1' && stX === 'turn||0|0', 'the member stops before it confirms: the sender hears what is true of a conversation that does not run, and its resume is owed as for any wake that names it alone — RED CONTROL (the park\'s answer not read): that the message is on its way, and nothing follows', { st, stX });
  // …that report is given back (it did not fit; the hand-over whose turn was to bring it was refused): the wake behind it is looked at then. One the pace holds keeps the pace's instant
  const back = async (tag, { start = false, paced = false, ...more } = {}) => {
    const S = await held(tag, more), R = S.R; if (paced) { S.open(); await R.say(S.g, A, '@beta the first order'); R.c.now += 1000; }
    const t = start || paced ? null : R.eng.logsReady(B).then(() => R.eng.reportsForTurn(B, {})), was = S.lines, p = R.say(S.g, A, '@beta an order'); await S.stand(was + 1); const starts = start ? R.eng.reportStarts(B) : null; S.open(); const rep = paced ? (await p, R.eng.reportsForTurn(B, {})) : await t; await p;
    const kept = R.owed(B).length, from = R.c.now, due = kept ? R.owed(B)[0].nextAt - from : null; let at = null; await R.advanceTo(from + (paced ? 5000 : 40_000)); R.answers.push(() => { at = R.c.now - from; return { ok: true, phase: 'written' }; });
    if (start) starts({ ok: false, reason: 'refused' }); else R.eng.reportsNotSent(B, rep.marks); const stays = paced && R.owed(B)[0].nextAt - from === due; await R.advanceTo(from + 20 * 60_000); R.close(); return paced ? `${kept} ${stays}` : `${kept} ${at}`;
  };
  const gb = [await back('back'), await back('back-start', { start: true })], gbX = await back('back-cut', { mod: red(ENGINE, 'nobody looks at what stood behind it', ["if (deliver && typeof deliver.waitOver === 'function') for", 'if (false) for']) });
  ok(gb.join() === '1 40000,1 40000' && gbX === '1 300000', 'that report is given back, or the hand-over that was to start its turn is refused: the wake kept behind it goes then — RED CONTROL (nobody looks): at the end of the five minutes', { gb, gbX });
  const gp = await back('back-paced', { paced: true }), gpX = await back('back-paced-cut', { paced: true, more: { DELIVER: red(DELIV, 'every wake is looked at', ['(e) => waitNamed.has(e) && !aside(e)', '(e) => !aside(e)']) } });
  ok(gp === '1 true' && gpX === '1 false', 'a report is given back while the pace holds a wake of that member: that one keeps the pace\'s instant — RED CONTROL (every one is looked at): it is asked again inside its window, and each such look counts against it', { gp, gpX });
  // AT ITS HOUR A WAKE GOES (the owner's rule), whatever turn of the member's own was handed its words minutes before; a frame that is out at that instant is waited for, for it may bring them
  const hour = async (tag, { wire = false, mod = null, DELIVER = null } = {}) => {
    const R = rig(tag, { ...(mod ? { GE: mod } : {}), ...(DELIVER ? { DELIVER } : {}) }), g = await R.group('lane', A, [B, C]), h = gate(), HOUR = 5100 + 60 * 60_000; await R.at(100); await R.say(g, A, '@beta the first order'); await R.at(5100); await R.say(g, A, '@beta the second order');
    R.deliver.registerWakePacer((who) => Object.assign(() => ({ reason: 'r', rule: 'the rule', retryInMs: 9 * 60_000 }), { refund() { }, force: (m) => R.eng.pacerFor(who).force(m) }));
    await R.at(HOUR - (wire ? 1000 : 180_000)); let at = null, p = null; const goes = () => { at = R.c.now - T0 - HOUR; return { ok: true, phase: 'written' }; };
    if (wire) { const out = gate(); R.answers.push(async () => { out.open(); await h.p; return { ok: true, phase: 'written' }; }); p = R.say(g, C, '@beta an order'); await out.p; } else R.eng.reportsForTurn(B, {});
    R.answers.push(goes); await R.at(HOUR + 10); const kept = R.owed(B).length; h.open(); if (p) await p; await R.settle(); await R.at(HOUR + 20 * 60_000); const out = `${kept} ${at} ${R.deliver.stashEntries(A).length}`; R.close(); return out;
  };
  const ho = await hour('hour'), hoX = await hour('hour-cut', { mod: red(ENGINE, 'an unconfirmed turn holds it past its hour', ['const held = hour ? null : unanswered(', 'const held = unanswered(']) });
  ok(ho === '0 0 0' && /^1 1\d{5} 0$/.test(hoX), 'a wake the pace has held for an hour, and three minutes before it the member\'s own turn was handed its words, unconfirmed: it goes at its hour — RED CONTROL (that turn holds it): two minutes past it', { ho, hoX });
  const hw = await hour('hour-wire', { wire: true }), hwX = await hour('hour-wire-cut', { wire: true, DELIVER: red(DELIV, 'no wait at its hour', ['else if (w.wait && w.forMs > 0) {', 'else if (w.wait && w.forMs > 0 && clock.now() < owedEnd(e)) {']) });
  ok(hw === '1 null 0' && hwX === '0 null 1', 'at its hour another wake of that member is on the wire: it is waited for, and ends this one with its words — RED CONTROL (no wait at its hour): it falls, and its sender is told «NOT sent» of words that arrive', { hw, hwX });
  // an owed wake whose time comes on the read that the member's own turn waits for
  const due = async (tag, mod = null) => {
    const R = rig(tag, { ...ONE, ...(mod ? { GE: mod } : {}) }), g = await R.group('lane', A, [B]), side = await R.group('side', A, [C]);
    await R.at(100); await R.say(g, A, '@beta the first order'); await R.at(5100); await R.say(g, A, '@beta the second order'); await R.eng.post({ group: side, from: A, text: 'a word elsewhere' });
    const w = reads(R), h = gate(), was = R.posts.length; w.hold = h.p; const t = R.eng.logsReady(B).then(() => R.eng.reportsForTurn(B, {})), clock = R.at(35_000); await until(() => R.deliver.retryInFlightCount() > 0, 'the owed wake waits for the log'); await w.rest('both wait behind one read');
    h.open(); w.hold = null; const rep = await t; await clock; const beside = R.posts.length - was; await R.eng.commitReports(B, rep.marks); await R.at(20 * 60_000);
    const out = { turn: has(rep.text), beside, later: R.posts.length - was, still: R.owed(B).length }; R.close(); return out;
  };
  const e = await due('due'), ex = await due('due-cut', red(ENGINE, 'an owed wake does not ask the turn', ["    const held = hour ? null : unanswered(g, cid, Number(at)); if (held) return { wait: 'it was handed these messages, and nothing confirmed it yet', forMs: held.forMs };", '    ']));
  ok(e.turn === 'the second order' && e.beside === 0 && e.later === 0 && e.still === 0, 'an owed wake comes due while the member\'s own turn starts: the report has its words, and the wake ends unsent', e);
  ok(ex.turn === 'the second order' && ex.beside === 1, 'RED CONTROL (the report on its way is not asked for): the wake goes for words the turn was handed', ex);
  // a reply that is awaited is posted, and the asker's own turn starts before its asker's wake is come to
  const reply = async (tag, mod = null) => {
    const R = rig(tag, mod ? { GE: mod } : {}), g = await R.group('lane', A, [B, C]), slow = gate(); let taken = false;
    await R.eng.setNotify({ by: B, group: g, notify: 'mention' }); await R.eng.setNotify({ by: C, group: g, notify: 'always' }); R.c.now += 1000;
    const q = (await R.eng.post({ group: g, from: B, text: 'what do you say?', awaitReply: true })).message, was = R.posts.length; R.c.now += 60_000;
    R.answers.push(async () => { taken = true; await slow.p; return { ok: true, phase: 'written' }; }); const p = R.eng.post({ group: g, from: A, text: 'the reply' }); await until(() => taken, 'another member is being woken first');
    const rep = R.eng.reportsForTurn(B, {}); await R.eng.commitReports(B, rep.marks); slow.open(); await p;
    const out = { turn: has(rep.text), posts: R.posts.slice(was).filter((x) => x.cid === B).length, later: has(R.eng.reportsForTurn(B, {}).text), state: G.awaitState(q, R.store.groups.live().groups[g].awaits[q.vendorId], R.c.now).state }; R.close(); return out;
  };
  const f = await reply('reply'), fx = await reply('reply-cut', red(ENGINE, 'a reply on its way is not known', ['    for (const a of answering) if (a.gid === g.id && G.memberNow(g, a.by, a.to) === member) spans.push([a.from, a.to]);\n', '']));
  ok(f.turn === 'the reply' && f.posts === 0 && f.state === 'answered', 'an awaited reply is posted, and the asker\'s own turn starts before its wake: that turn hands the reply', f);
  ok(fx.turn === '' && fx.posts === 0 && fx.later === '', 'RED CONTROL (the report does not know of it): the mark moves past the reply, and nobody ever hands it', fx);
  // a reply that beta asked to be woken by, posted while the log is read: what stands before its wake, and what beta's row says
  const asks = async (tag, more) => {
    const S = await held(tag, more); S.open(); const q = (await S.R.eng.post({ group: S.g, from: B, text: 'what do you say?', awaitReply: true })).message; S.R.c.now += 1000; await S.R.eng.post({ group: S.side, from: A, text: 'again elsewhere' });
    const h = gate(), n = S.lines + 1; S.w.hold = h.p;
    return Object.assign(S, { land: async () => { await S.stand(n); h.open(); S.w.hold = null; }, row: () => { const st = G.awaitState(q, S.R.store.groups.live().groups[S.g].awaits[q.vendorId], S.R.c.now); return st.state + (st.fell ? ' ' + st.fell : ''); } });
  };
  // …beta's own turn, which starts with the reply in its report
  const askedTurn = async (tag, { confirm = false, press = false, text = 'the reply', jump = null, then = null, mod = null } = {}) => {
    const S = await asks(tag, { mod }), t = S.R.eng.logsReady(B).then(() => S.R.eng.reportsForTurn(B, {})), p = S.R.say(S.g, press ? G.OWNER : A, text, press ? { pressed: PRESS } : jump ? { jump, jumpFor: B } : {});
    await S.land(); const rep = await t; await p; const out = { turn: has(rep.text), kept: S.R.owed(B).length, first: S.row() }; if (confirm) await S.R.eng.commitReports(B, rep.marks); if (then) await then(S);
    await S.R.advanceTo(S.R.c.now + 15 * 60_000); await S.quiet('the asker\'s row is written'); Object.assign(out, { posts: S.of(B).map(has).join(' / '), last: S.row() }); S.R.close(); return Object.values(out).join('|');
  };
  const at1 = await askedTurn('asked', { confirm: true }), at2 = await askedTurn('asked-never');
  ok(at1 === 'the reply|1|answered||answered' && at2 === 'the reply|1|answered|the reply|woke', 'an awaited reply that the asker\'s own turn has: its wake is kept and ends with the confirm; never confirmed, it goes and its row says «woke»', { at1, at2 });
  const ap = await askedTurn('asked-press', { press: true }), apX = await askedTurn('asked-press-cut', { press: true, mod: red(ENGINE, 'an awaited reply is a press', ['(!own && pressedByOwner(rec, pressed))', 'pressedByOwner(rec, pressed)']) });
  ok(ap === 'the reply|1|answered|the reply|woke' && apX === 'the reply|0|answered||answered', 'the reply is a person\'s own press: the wake is what the asker asked for, and is kept as any other — RED CONTROL (as a press): nobody is woken, and nobody is told', { ap, apX });
  const named = { text: '@beta the reply' }, an = await askedTurn('asked-named', named), anP = await askedTurn('asked-named-press', { ...named, press: true }), anX = await askedTurn('asked-named-cut', { ...named, press: true, mod: red(ENGINE, 'the mention knows of no question', ['const own = vid ? { awaitAt, vid } : awaitOf(gid, member, rec);', 'const own = vid ? { awaitAt, vid } : null;']) });
  ok(an === 'the reply|1|answered|the reply|woke' && anP === an && anX === 'the reply|0|answered||answered', 'a reply that names its asker: the one wake that is kept is the awaited one, also behind a person\'s press — RED CONTROL (the mention\'s alone): the press is not kept and nobody is woken', { an, anP, anX });
  const aj = await askedTurn('asked-jump', { ...named, jump: 'gap' }), ajX = await askedTurn('asked-jump-cut', { ...named, jump: 'gap', mod: red(ENGINE, 'a jump is kept', ['if (!r.unsure || jump || (!own', 'if (!r.unsure || (!own']) });
  ok(aj === 'the reply|0|answered||answered' && ajX.startsWith('the reply|1|'), 'such a reply sent as a jump is never kept as a plain wake — RED CONTROL (it is)', { aj, ajX });
  // …a newer message's wake after that turn has read the reply: its frame does not hold it
  const newer = { confirm: true, then: async (S) => { S.R.c.now += 31_000; await S.R.say(S.g, C, '@beta the second order'); } }, aw = await askedTurn('asked-newer', newer), awX = await askedTurn('asked-newer-cut', { ...newer, mod: red(ENGINE, 'a frame holds whatever is before its end', ['landed.some((x) => at > x.from && at <= x.upTo', 'landed.some((x) => at <= x.upTo']) });
  ok(aw === 'the reply|1|answered|the second order|answered' && awX === 'the reply|1|answered|the second order|woke', 'the asker\'s own turn has read the reply, and a wake for a newer message lands: the row stays «answered» — RED CONTROL (the frame\'s end alone is asked): it says «woke»', { aw, awX });
  const muted = { then: (S) => S.R.eng.setNotify({ by: B, group: S.g, notify: 'mute' }) }, am = await askedTurn('asked-mute', muted), amX = await askedTurn('asked-mute-cut', { ...muted, mod: red(ENGINE, 'a fall without its time', ['held: outcome, heldAt: Number.isFinite(a.heldAt) ? a.heldAt : now() })', 'held: outcome })']) });
  ok(am === 'the reply|1|answered||held mode-changed' && amX === 'the reply|1|answered||answered', 'such a wake falls: the row says why — RED CONTROL (its time not written): it says «answered»', { am, amX });
  // …another wake, still on the wire
  const askedWire = async (tag, landed, mod = null, { text = 'the reply', crowd = null } = {}) => {
    const S = await asks(tag, { engine: { wakeBehindMs: 30 }, mod }), slow = gate(); let sent = 0, others = 0;
    S.R.deliver.deliverToConversation = async (cid, t) => { if (cid !== B) { others++; await crowd.p; return { ok: true, lane: 'peer' }; } sent++; if (sent === 1) await slow.p; if (sent === 1 && !landed) return { ok: false, reason: 'its machine did not answer' }; S.R.posts.push({ cid, text: t }); return sent === 1 && landed === 'queued' ? QUEUED.answer : { ok: true, lane: 'peer' }; };
    const p1 = S.R.eng.wake(S.g, B, S.plain, 'mention'), p2 = S.R.say(S.g, A, text); await S.land(); await (crowd ? until(() => others === 1, 'the next member is being woken') : p2); const out = { sent, kept: S.R.owed(B).length, first: S.row() }; slow.open(); await p1; await S.w.rest('the asker\'s row is written'); if (crowd) { crowd.open(); await p2; } out.then = S.row();
    await S.R.advanceTo(S.R.c.now + 65_000); await S.quiet('the asker\'s row is written'); const all = S.of(B).join('\n'); Object.assign(out, { posts: S.of(B).map(has).join(' / '), last: S.row(), says: [all.includes('another wake was on its way to you with these messages'), all.includes('nothing confirmed it')].join() }); S.R.close(); return Object.values(out).join('|');
  };
  const UNTOLD = red(ENGINE, 'nobody says that a wake landed', ['    wokeWith(gid, g, who);\n', '']);
  const w1 = await askedWire('asked-wire', true), w1X = await askedWire('asked-wire-cut', true, UNTOLD), w1Y = await askedWire('asked-wire-lost', true, red(ENGINE, 'the newest wake alone is known', ['if (left.length) flights.set(k, left); else flights.delete(k);', 'flights.delete(k);']));
  ok(w1 === '1|1|answered|woke|the reply|woke|false,false' && w1X === '1|1|answered|answered|the reply|answered|false,false' && w1Y === w1X, 'the wake before it lands with the reply: the asker\'s row says «woke» — RED CONTROLS (not told; the wake before it forgotten once the one behind it is over): it says that nobody was woken', { w1, w1X, w1Y });
  const busy = () => ({ text: '@beta @gamma the reply', crowd: gate() }), w3 = await askedWire('asked-wire-crowd', true, null, busy()), w3X = await askedWire('asked-wire-crowd-cut', true, red(ENGINE, 'a reply being posted is not asked', ['    for (const a of answering) if (a.gid === gid && nowOf(gid, a.by, a.to) === who && held(a.to, a.vid)) vids.push(a.vid);', '    //']), busy());
  ok(w3 === '1|1|awaiting|woke|the reply|woke|false,false' && w3X === '1|1|awaiting|answered|the reply|answered|false,false', '…also while the reply\'s post still wakes another member — RED CONTROL (such a reply not asked for): it says that nobody was woken', { w3, w3X });
  const w4 = await askedWire('asked-wire-queued', 'queued'), w4X = await askedWire('asked-wire-queued-cut', 'queued', red(ENGINE, 'a queued frame has landed', ['if (r && r.ok && !r.queued) flight.landed', 'if (r && r.ok) flight.landed']));
  ok(w4 === '1|1|answered|answered|the reply|answered|false,false' && w4X === '1|1|answered|woke|the reply|woke|false,false', 'that frame waits in the queue of a running turn: nobody is said to be woken — RED CONTROL (as one that landed)', { w4, w4X });
  // a reply that the pace holds, and another member's wake that brings it
  const askedPaced = async (tag, mod = null) => {
    const S = await held(tag, { mod }); S.open(); await S.R.say(S.g, A, '@beta the first order'); S.R.c.now += 1000; const q = (await S.R.eng.post({ group: S.g, from: B, text: 'what do you say?', awaitReply: true })).message, row = () => { const st = G.awaitState(q, S.R.store.groups.live().groups[S.g].awaits[q.vendorId], S.R.c.now); return st.state + (st.paced ? ' paced' : ''); };
    S.R.c.now += 1000; await S.R.say(S.g, A, 'the reply'); const out = [row(), S.R.owed(B).length]; S.R.c.now += 1000; await S.R.say(S.g, C, '@beta the second order'); await S.quiet('the asker\'s row is written'); out.push(row(), S.R.owed(B).length, S.of(B).map(has).join(' / ')); S.R.close(); return out.join('|');
  };
  const pc = await askedPaced('asked-paced'), pcX = await askedPaced('asked-paced-cut', UNTOLD);
  ok(pc === 'held paced|1|woke|0|the first order / the second order+the reply' && pcX === 'held paced|1|answered|0|the first order / the second order+the reply', 'a reply that the pace holds goes with another member\'s wake: the row says «woke» — RED CONTROL (not told): it says that nobody was woken', { pc, pcX });
  const w2 = await askedWire('asked-wire-failed', false), w2X = await askedWire('asked-wire-failed-cut', false, red(ENGINE, 'one cause for both', ["const keptFor = rides === 'turn' ? 'unconfirmed' : 'on-the-wire';", "const keptFor = 'unconfirmed';"]));
  ok(w2 === '1|1|answered|answered|the reply|woke|true,false' && w2X.endsWith('|false,true'), 'that one never landed: the kept wake goes and names what held it — RED CONTROL (one cause for both): it says that a turn was handed the words', { w2, w2X });
  // what a wake finds behind its wait
  const moved = async (tag, change, mod = null, why = 'always') => {
    const S = await held(tag, { mod }); await S.R.eng.setNotify({ by: B, group: S.g, notify: 'always' });
    const p = S.R.eng.wake(S.g, B, S.plain, why, why === 'await' ? S.plain.at - 1 : null); await until(() => S.w.off > 0, 'the wake waits'); await turns(20); await change(S); S.open(); const r = await p; const out = { ok: r.ok, reason: r.reason || null, code: r.refused || null, posts: S.of(B).length }; S.R.close(); return out;
  };
  const MODE = (S) => S.R.eng.setNotify({ by: B, group: S.g, notify: 'next-turn' }), GONE = (S) => S.R.eng.leave({ by: B, group: S.g }), SHUT = (S) => S.R.eng.archive({ by: A, group: S.g });
  const mv = [await moved('moved-mode', MODE), await moved('moved-gone', GONE), await moved('moved-shut', SHUT)];
  ok(mv.every((x) => !x.ok && x.posts === 0) && mv[0].reason === 'its notify mode is next-turn now, so it no longer asks for a wake' && mv[1].reason === 'it is no longer in that group' && mv[2].reason === 'that group is archived now' && mv.map((x) => x.code).join() === 'mode-changed,left,archived' && mv.every((x) => G.AWAIT_FELL.includes(x.code)), 'the member\'s mode, its place in the group and the group itself are asked anew behind the wait: no turn, and the reason', mv);
  const NOFELL = red(ENGINE, 'nothing asked behind the wait', ['    const fell = wakeFell(g, member, rec, asked, why);\n', '    const fell = null;\n']), mx = [await moved('moved-mode-cut', MODE, NOFELL), await moved('moved-shut-cut', SHUT, NOFELL)];
  ok(mx.every((x) => x.ok && x.posts === 1), 'RED CONTROL (nothing is asked again): the turn is started all the same', mx);
  const QUIET = (S) => S.R.eng.setNotify({ by: B, group: S.g, notify: 'mute' }), ma = [await moved('moved-await', MODE, null, 'await'), await moved('moved-await-mute', QUIET, null, 'await'), await moved('moved-await-cut', MODE, red(ENGINE, 'an awaited reply falls with the mode', ['(asked && !awaited && !v.wake', '(asked && !v.wake']), 'await')];
  ok(ma[0].ok && ma[0].posts === 1 && !ma[1].ok && ma[1].code === 'mode-changed' && !ma[2].ok, 'a reply that the member asked to be woken by goes whatever its mode, until it mutes the group — RED CONTROL (as any other wake): it falls with the mode', ma);
});

await leg('⑦ a wake whose log is late, by who asked for it', async () => {
  // its member left, muted the group or asks for less while the wake stands behind the one before it: does its next turn get the message?
  const fell = async (tag, change, mod = null) => { const Q = await held(tag, { mod }); await Q.R.eng.setNotify({ by: B, group: Q.g, notify: 'always' }); Q.open(); const slow = gate(); let out = false, asked = false;
    Q.R.deliver.deliverToConversation = async (cid, text) => { out = true; await slow.p; Q.R.posts.push({ cid, text }); return { ok: true, lane: 'peer' }; };
    const p1 = Q.R.say(Q.g, A, 'the first order'); await until(() => out, 'the first frame is on the wire'); const p = Q.R.eng.post({ group: Q.g, from: C, text: 'an order', mayWake: () => { asked = true; return true; } }); await until(() => asked, 'the second wake is asked for'); await Q.w.rest('it stands behind the first');
    await change(Q); slow.open(); await p1; const r = await p, x = r.refused[0] || {}; Q.R.close(); return { r, is: `${x.refused} ${x.never === true ? 'never' : 'next turn'}` };
  };
  const to = (notify) => (Q) => Q.R.eng.setNotify({ by: B, group: Q.g, notify }), fs4 = [await fell('fell-left', (Q) => Q.R.eng.leave({ by: B, group: Q.g })), await fell('fell-mute', to('mute')), await fell('fell-mention', to('mention')), await fell('fell-next', to('next-turn'))];
  const fx = await fell('fell-cut', to('mute'), red(ENGINE, 'nobody asks for the next turn', ['...(r.parked || stillGets(gid, m, rec) ? {} : { never: true })', '...{}']));
  ok(fs4.map((x) => x.is).join() === 'left never,mode-changed never,mode-changed never,mode-changed next turn' && fx.is === 'mode-changed next turn', 'a refused wake says whether the next turn brings the message: not to one that left, that muted the group, or that hears only its name now — RED CONTROL (not asked): the sender hears «next turn» of a member that never gets it', { is: fs4.map((x) => x.is), fx: fx.is });
  const echo = (await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href)).wakeEchoText, eM = echo(fs4[1].r), eN = echo(fs4[3].r), row = AR.msgSendAnswer({ ...fs4[1].r, group: { id: 'g-1', name: 'lane' } }).refused[0];
  ok(eM.includes('1 wake(s) not sent (not billed — the message does not reach them)') && !eM.includes('they get it next turn') && eN.includes('1 wake(s) not sent (not billed — they get it next turn)') && row.never === true, 'the page and an agent\'s answer say it apart', { eM, eN, row });
  const LATE = { tailsLateMs: 1, logWaitMs: 40 }, orderTo = (S, from, x = {}) => S.R.eng.post({ group: S.g, from, text: '@beta an order', mayWake: S.R.eng.pacerFor(from), ...x });
  const press = async (tag, pressed, mod = null) => { const S = await held(tag, { engine: LATE, mod }), r = await orderTo(S, G.OWNER, { pressed }), out = { no: r.refused[0] || {}, owed: S.R.owed(B).length }; S.open(); await S.w.rest('the log has come'); await S.R.advanceTo(S.R.c.now + 31_000); out.posts = S.of(B).length; S.R.close(); return out; };
  const a = await press('press', PRESS), ax = await press('press-cut', PRESS, red(ENGINE, 'a press is parked', ['const owed = pressedByOwner(rec, pressed) ? null : parkPaced(', 'const owed = parkPaced(']));
  ok(a.no.refused === 'log-unread' && !a.no.parked && a.owed === 0 && a.posts === 0, 'a person\'s own press is refused by name when the log does not come: it is never sent later as a turn that nobody pressed for', a);
  ok(ax.no.parked === true && ax.posts === 1, 'RED CONTROL (it is kept like any other): it goes half a minute later', ax);
  // the owner without a press (sign-in off): kept, and what the owner reads of its fall names the log
  const S = await held('unpressed', { engine: LATE }), u = await orderTo(S, G.OWNER); S.open(); await S.w.rest('the log has come'); await S.R.eng.setNotify({ by: B, group: S.g, notify: 'mute' }); await S.R.advanceTo(S.R.c.now + 31_000);
  const item = (S.R.todos.snapshot().open || [])[0] || {}; S.R.close();
  ok(u.refused[0].parked === true && /1 waited because the group's messages could not be read in time\.\nEach message stays in its group\./.test(item.detail) && !/paced/.test(item.detail), 'with sign-in off the owner\'s wake is kept; it fell, and the item says that the messages could not be read in time, nothing of a pace', { no: u.refused[0], detail: item.detail });
  // a jump, a stopped member, an awaited reply
  const J = await held('jump', { engine: LATE }), j = await J.R.eng.wake(J.g, B, J.plain, 'mention', null, { jump: 'steer' }); const jo = { jump: j.jump, parked: !!j.parked, owed: J.R.owed(B).length }; J.open(); J.R.close();
  ok(j.ok === false && jo.jump.outcome === 'refused' && jo.jump.code === 'log-unread' && !jo.parked && jo.owed === 0, 'a jump is refused by name, never kept as a plain wake', jo);
  const Z = await held('stopped', { engine: LATE, more: { peerOf: (cid) => (cid === B ? null : { name: cid, socketPath: '/dev/null' }) } }); Z.R.sessions.delete('w-beta'); const z = await orderTo(Z, A), zo = { no: z.refused[0] || {}, paced: Z.R.owed(B).length, ended: Z.R.deliver.endedEntries(B).length }; Z.open(); Z.R.close();
  ok(zo.no.owed === true && zo.paced === 0 && zo.ended === 1, 'a member that is not running: its resume is owed, as for any wake that names it alone', zo);
  const W = await held('awaited', { engine: LATE }), q = (await W.R.eng.post({ group: W.g, from: B, text: 'what do you say?', awaitReply: true })).message; W.R.c.now += 1000; await W.R.eng.post({ group: W.side, from: A, text: 'again elsewhere' });
  await W.R.eng.post({ group: W.g, from: A, text: 'the reply', mayWake: W.R.eng.pacerFor(A) }); const rowOf = () => W.R.store.groups.live().groups[W.g].awaits[q.vendorId], st = G.awaitState(q, rowOf(), W.R.c.now); W.open(); await W.w.rest('the log has come'); await W.R.advanceTo(W.R.c.now + 31_000); const st2 = G.awaitState(q, rowOf(), W.R.c.now), frame = W.of(B).join('\n'); W.R.close();
  ok(st.state === 'held' && st.late === true && !st.paced && st2.state === 'woke' && frame.includes('the reply'), 'an awaited reply waits for the log: its asker is told so, and is woken with it once the log is read', { st, st2 });
  // two of them in one frame: no word of a pace
  const D = await held('frame', { engine: LATE }), g2 = D.side; await D.R.eng.invite({ by: A, group: g2, members: [B], quiet: true }); D.R.c.now += 1000; await D.R.eng.post({ group: D.g, from: A, text: 'a plain word more' });
  D.w.zero(); const h2 = gate(); D.w.hold = h2.p; const far = await D.R.group('far', A, [C]); await D.R.eng.post({ group: far, from: A, text: 'a third' }); await D.R.say(D.g, A, '@beta an order'); await D.R.say(g2, C, '@beta an order there'); const both = D.R.owed(B).length; D.open(); h2.open(); D.w.hold = null; await D.w.rest('the logs have come'); await D.R.advanceTo(D.R.c.now + 62_000); const text = D.of(B).join('\n'); D.R.close();
  ok(both === 2 && text.includes('an order there') && !/wake pace/.test(text), 'the frame that carries such wakes says that VibeSpace held them, and no word of a pace', { both, text: text.slice(0, 500) });
  // one that the pace held, and one that waits for the log, meet in one entry
  const joins = async (tag, mod = null) => {
    const S = await held(tag, { engine: LATE, mod }), word = () => S.R.owed(B).map((e) => e.meta.keptFor || 'its pace').join(); S.open(); await S.R.say(S.g, A, '@beta the first order'); S.R.c.now += 1000; await S.R.say(S.g, A, '@beta the second order'); const was = word();
    await S.R.eng.post({ group: S.side, from: A, text: 'again elsewhere' }); const h3 = gate(); S.w.hold = h3.p; S.R.c.now += 1000; await S.R.say(S.g, C, '@beta an order'); const then = word(); h3.open(); S.w.hold = null; await S.w.rest('the log has come'); await S.R.advanceTo(S.R.c.now + 62_000); const all = S.of(B); S.R.close();
    return { was, then, frames: all.length, lead: ((all[1] || '').match(/\(VibeSpace held this wake[^)]*\)/) || [''])[0], both: ['the second order', 'an order'].every((x) => (all[1] || '').includes(x)) };
  };
  const jn = await joins('two-causes'), jnX = await joins('two-causes-cut', red(ENGINE, 'the last one speaks for both', ["keptFor: a.keptFor === b.keptFor ? b.keptFor : 'several'", 'keptFor: b.keptFor']));
  ok(jn.was === 'its pace' && jn.then === 'several' && jn.frames === 2 && jn.both && jn.lead === '(VibeSpace held this wake)' && jnX.then === 'log-late' && /in time\)$/.test(jnX.lead), 'a wake that its pace held and one that waits for the log are one frame, which names neither cause — RED CONTROL (the last one speaks for both): it blames the log for both', { jn, jnX });
  // …and one that waits for its log joins one that waits for its account: no clock asks for that one, so nobody is told «sent in about 1 s»
  const OUT = { authorize: () => Object.defineProperty({ ok: false, why: 'picture-next', detail: 'another turn is out' }, 'places', { value: ['look:made-up'] }), note() { }, release() { } };
  const lifts = async (tag, mod = null) => {
    const S = await held(tag, { engine: LATE, mod, more: { guard: OUT } }); S.open(); await S.R.say(S.g, A, '@beta the first order'); const q = (await S.R.eng.post({ group: S.g, from: B, text: 'what do you say?', awaitReply: true })).message;
    const away = async () => { S.R.c.now += 1000; await S.R.eng.post({ group: S.side, from: A, text: 'again elsewhere' }); const h = gate(); S.w.hold = h.p; S.R.c.now += 1000; return () => { h.open(); S.w.hold = null; }; };
    let back = await away(); const x = (await S.R.say(S.g, C, '@beta an order')).refused[0] || {}; back(); await S.w.rest('the log has come'); back = await away(); await S.R.eng.post({ group: S.g, from: A, text: 'the reply', mayWake: S.R.eng.pacerFor(A) }); const st = G.awaitState(q, S.R.store.groups.live().groups[S.g].awaits[q.vendorId], S.R.c.now); back();
    const out = { said: [x.refused, x.parked === true, 'retryInMs' in x], reason: String(x.reason), owed: S.R.owed(B).map((e) => e.meta.keptFor).join(), asker: [st.state, !!st.account, !!st.late].join() }; await S.w.rest('the log has come'); S.R.close(); return out;
  };
  const li = await lifts('two-waits'), liX = await lifts('two-waits-cut', red(ENGINE, 'the late one is said by its own clock', ['joined = owed.waitsLift === true', 'joined = false']));
  ok(li.said.join() === 'spend,true,false' && /one at a time on one account.*sent by itself once that is over/.test(li.reason) && li.owed === 'several' && li.asker === 'held,true,false', 'a wake whose log comes late while another one of that member waits for its account joins that one: its sender and the asker of a reply are told what that one waits for, and no time', li);
  ok(liX.said[0] === 'log-late' && /about 1 s/.test(liX.reason) && liX.asker === 'held,false,true', 'RED CONTROL (said by its own clock): «sent in about 1 s», of a wake that no clock asks for', liX);
  // …and the other order: the wake with a clock is there first, kept five minutes behind a turn that nobody confirmed, and one that its account refuses joins it: asked in a second, the two wait for that lift together
  const second = async (tag, DELIVER = null) => {
    let busy = false; const S = await held(tag, { more: { ...(DELIVER ? { DELIVER } : {}), guard: { ...OUT, authorize: () => (busy ? OUT.authorize() : { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: 'h' }) } } }), R = S.R;
    const t = R.eng.logsReady(B).then(() => R.eng.reportsForTurn(B, {})), p = R.say(S.g, A, '@beta an order'); await S.stand(1); S.open(); await t; await p; const from = R.c.now; await R.advanceTo(from + 60_000);
    busy = true; const x = (await R.say(S.g, C, '@beta the second order')).refused[0] || {}; await R.advanceTo(from + 70_000); let at = null; R.answers.push(() => { at = R.c.now - from; return { ok: true, phase: 'written' }; });
    busy = false; await lifted(R); await R.advanceTo(from + 20 * 60_000); const out = [x.refused, 'retryAt' in x, /sent by itself once that is over/.test(x.reason), at, S.of(B).map(has).join(' / ')].join('|'); R.close(); return out;
  };
  const se = await second('clock-first'), seX = await second('clock-first-cut', red('src/server/conversation-deliver.js', 'a lift brings no instant forward', ['if (!lift || !same.waitsLift) {', 'if (!lift) {']));
  ok(se === 'spend|false|true|70000|the second order+an order' && seX.includes('|300000|'), 'a wake kept five minutes behind an unconfirmed turn is joined by one that its account refuses: both go at that lift, as its sender was told — RED CONTROL (its clock stands): the lift passes them by, and they go at the five minutes', { se, seX });
  // the words on the page and in an agent's answer
  const CW = await import(pathToFileURL(path.join(REPO, 'src/lib/channel-words.js')).href), said = CW.wakeEchoText({ woke: [{ member: B, rides: 'wake' }], refused: [{ parked: true, refused: 'log-late' }], queued: [], later: [] }), line = (st3) => CW.awaitLineText(st3, { t: (k) => k });
  ok(said.includes('1 on its way already with another message — no turn started for it') && said.includes('sent once the group\'s messages can be read') && !/pace|billed|woke/.test(said), 'the page after a post: what is on its way with another message is no billed turn, and what waits for a log is not held by the pace', said);
  ok(line({ state: 'held', late: true }) === 'Reply held — sent once the group\'s messages can be read' && line({ state: 'held', fell: 'log-unread' }) === 'Reply waiting — the group\'s messages could not be read' && G.awaitState({ raw: { await: { until: 9 } } }, { heldAt: 1, held: 'log-unread' }, 2).fell === 'log-unread', 'an awaited reply says the same, on its own line');
  const ans = AR.msgSendAnswer({ group: { id: 'g-1', name: 'lane' }, woke: [{ member: B, name: 'beta', intoTurn: true, rides: 'turn' }, { member: C, name: 'gamma' }], refused: [], later: [] });
  ok(ans.woke.join() === 'gamma' && ans.intoTurn.length === 0 && ans.riding.join() === 'beta', 'an agent\'s answer names apart whom no turn was started for', ans);
});

await leg('⑧ a sweep, a page, a whole log, a read that failed', async () => {
  // beta's and gamma's owed wakes come due together; the log of beta's group hangs
  const sweep = async (tag, mod = null) => {
    const R = rig(tag, { ...ONE, ...(mod ? { DELIVER: mod } : {}) }), gb = await R.group('of beta', A, [B]), gc = await R.group('of gamma', A, [C]);
    await R.at(100); await R.say(gb, A, '@beta one'); await R.say(gc, A, '@gamma one'); await R.at(5100); await R.say(gb, A, '@beta two'); await R.say(gc, A, '@gamma two');
    const w = reads(R), h = gate(), was = R.posts.length; w.hold = h.p; w.of = gb; const clock = R.at(35_000); await until(() => w.off > 0, 'the log of beta\'s group is asked for'); if (mod) await w.rest('nothing but that log is waited for'); else await until(() => R.posts.length > was, 'gamma is woken beside it');
    const beside = R.posts.slice(was).map((p) => NAMES[p.cid]).join(), here = w.here; h.open(); w.hold = null; await clock; const all = R.posts.slice(was).map((p) => NAMES[p.cid]).join(), left = R.owed(B).length + R.owed(C).length; R.close(); return { beside, all, here, left };
  };
  const DEL = 'src/server/conversation-deliver.js', a = await sweep('sweep'), ax = await sweep('sweep-cut', red(DEL, 'one behind another', ['      const { reads } = owedReads(cid);\n      if (reads) {\n        readsFirst', '      const reads = null;\n      if (reads) {\n        readsFirst']));
  ok(a.beside === 'gamma' && a.all === 'gamma,beta' && a.here === 0 && a.left === 0, 'two owed wakes come due and the log of one group hangs: the other one goes, and this one behind its own read', a);
  ok(ax.beside === '' && ax.all === 'beta,gamma', 'RED CONTROL (one behind another): nobody is woken until that log has come', ax);
  // beta alone, in two groups: the wake of one is due, the other's (its log was late) comes ten seconds later, and that log hangs once more
  const both = async (tag, mod = null) => {
    let t = 0; const R = rig(tag, { engine: { tailsBytes: 1, tailsClock: () => t }, ...(mod ? { DELIVER: mod } : {}) }), g1 = await R.group('first of beta', A, [B]), g2 = await R.group('second of beta', C, [B]), w = reads(R), h0 = gate(), h = gate();
    await R.at(100); await R.say(g1, A, '@beta one'); await R.at(5100); await R.say(g1, A, '@beta the first order'); w.of = g2; w.hold = h0.p; await R.at(10_100); R.eng.logsReady([g2]); await until(() => w.off > 0, 'its log is asked for'); t = 1e6; await R.say(g2, C, '@beta the second order');
    h0.open(); await w.rest('the log has come'); await R.eng.post({ group: g1, from: A, text: 'a plain word' }); w.zero(); const was = R.posts.length, kept = R.owed(B).length; w.hold = h.p; const said = () => R.posts.slice(was).map((p) => ['the first order', 'the second order'].filter((x) => p.text.includes(x)).join('+')).join(' / ');
    const clock = R.at(35_000); await until(() => w.off > 0, 'the slow log is asked for'); if (mod) await w.rest('nothing but that log is waited for'); else await until(() => R.posts.length > was, 'the wake that is due goes'); const beside = said(); h.open(); w.hold = null; await clock; await R.at(120_000); const out = `${kept}|${beside}|${said()}|${R.owed(B).length}`; R.close(); return out;
  };
  const bo = await both('both'), boX = await both('both-cut', red(DEL, 'every log is waited for', ['if (r && (aside(e) || (some && !due(e)))) later.add(e); else if (r) reads.push(r);', 'if (r) reads.push(r);']));
  ok(bo === '2|the first order|the first order / the second order|0' && boX.startsWith('2||'), 'a member of two groups: the wake that is due waits for its own group\'s log alone, and the other one goes at its own time — RED CONTROL (every log is waited for): it stands behind the slow one', { bo, boX });
  // …and the other's waits for its account, its old instant long past, when the first one's time comes: nothing here can use its log, so nobody waits for it, and at its lift nobody reads it on the loop
  const setAside = async (tag, mod = null) => {
    let busy = false; const R = rig(tag, { ...ONE, guard: { authorize: () => (busy ? Object.defineProperty({ ok: false, why: 'picture-next', detail: 'another turn is out' }, 'places', { value: ['look:made-up'] }) : { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: 'h' }), note() { }, release() { } }, ...(mod ? { DELIVER: mod } : {}) });
    const g1 = await R.group('first of beta', A, [B]), g2 = await R.group('second of beta', C, [B]), w = reads(R), h = gate(); await R.at(100); await R.say(g1, A, '@beta one'); await R.at(5100); await R.say(g1, A, '@beta the first order'); busy = true; await R.say(g2, C, '@beta the second order'); busy = false;
    await R.eng.post({ group: g1, from: A, text: 'a plain word' }); w.zero(); const was = R.posts.length, kept = R.owed(B).filter((e) => e.waitsLift).length; w.of = g2; w.hold = h.p; const said = () => R.posts.slice(was).map((p) => ['the first order', 'the second order'].filter((x) => p.text.includes(x)).join('+')).join(' / ');
    const clock = R.at(35_000); await until(() => w.off > 0, 'the slow log is asked for'); if (mod) await w.rest('nothing but that log is waited for'); else await until(() => R.posts.length > was, 'the wake that is due goes'); const beside = said(); h.open(); w.hold = null; await clock; await w.rest('the log has come');
    await R.at(70_000); await lifted(R); await R.at(71_000); const out = `${kept}|${beside}|${said()}|${w.here}`; R.close(); return out;
  };
  const sa = await setAside('set-aside'), saX = await setAside('set-aside-cut', red(DEL, 'due by its old instant', ['if (r && (aside(e) || (some && !due(e)))) later.add(e);', 'if (r && some && !(Number(e.nextAt) <= clock.now())) later.add(e);']));
  ok(sa === '1|the first order|the first order / the second order|0' && saX.startsWith('1||'), 'a member of two groups, one wake of it set aside for its account: the other one does not wait for that one\'s slow log — RED CONTROL (due by its old instant): it stands behind it', { sa, saX });
  // a page
  const S = await held('page', { engine: { pageWaitMs: 30 } }), ask = (x = {}) => S.R.eng.readPage({ by: B, group: S.g, limit: 50, ...x });
  const p1 = await ask(), p2 = await ask(), off = S.w.off; S.open(); await S.w.rest('the log has come'); const p3 = await ask(); S.R.close();
  ok(p1.code === 'page-unreadable' && p2.code === 'page-unreadable' && off === 1 && p3.ok && p3.records.some((r) => r.text === 'a plain word'), 'a page whose log does not come back in time is refused by name; who asks again waits for the same read; once the disk answers it is there', { p1: p1.code, p2: p2.code, off, p3: p3.ok });
  const left = async (tag, mod = null) => { const Q = await held(tag, { mod }), p = Q.R.eng.readPage({ by: B, group: Q.g, limit: 50 }); await until(() => Q.w.off > 0, 'the page is being read'); await Q.R.eng.leave({ by: B, group: Q.g }); Q.open(); const r = await p; Q.R.close(); return r.ok ? 'read' : r.code; };
  const lf = await left('page-left'), lfX = await left('page-left-cut', red(ENGINE, 'a page asks once who may have it', ['const rg = resolveGroup(group.id, by, { archived: true }); if (!rg.ok) return rg;   // …and it may have left', 'const rg = { group: getGroup(group.id) };   // …and it may have left']));
  ok(lf === 'not-found' && lfX === 'read', 'a member that left while its page was read gets none — RED CONTROL (asked once): it reads on', { lf, lfX });
  // 2,040 records, over the store as it is: memory holds the newest 2,000 of them. Each line is 340 bytes: eleven windows of 64 KB reach the start of the file, ten hold fewer than two thousand lines
  const long = async (tag, mod = null) => {
    const R0 = rig(tag), g = await R0.group('long', A, [B]), from = R0.store.groups.live().groups[g].lastAt, N = 2040;
    const recs = Array.from({ length: N }, (_, i) => makeRecord({ adapterId: LOG, convId: g, vendorId: `gm-${i}`, at: from + 1 + i, author: { id: A, name: 'alpha', isSelf: false, isBot: false }, text: `message ${i}`, mentions: [], raw: { kind: 'message' } }));
    for (const x of recs) x.text += ' ' + 'x'.repeat(339 - JSON.stringify(x).length - 1);
    await R0.store.appendRecords(LOG, g, recs); await R0.store.groups.update((gr) => { gr.groups[g].lastAt = from + N; }); R0.close();
    const R = rig(tag + '-next', { dir: R0.dataDir, shared: { now: from + N + 60_000, timers: [] }, ...(mod ? { GE: mod } : {}) }), all = R.store.readTail(LOG, g, { limit: 9000 }).length, w = reads(R), wait = R.eng.logsReady([g]); if (wait) await wait;
    let n = 0, before = null, warm = w.off; for (let i = 0; i < 40; i++) { const r = await R.eng.readPage({ by: G.OWNER, group: g, limit: 200, before }); if (!r.ok || !r.records.length) break; n += r.records.length; before = r.records[0].at; }
    R.close(); return { all, paged: n, first: before === from + 1 || before < from + 1, more: w.off - warm, here: w.here };
  };
  const lo = await long('long'), loX = await long('long-cut', red(ENGINE, 'whole by the store\'s word', ['whole: !!r.whole && r.records.length < o.limit }', 'whole: !!r.whole }']));
  ok(lo.all > 2040 && lo.paged === lo.all && lo.first && lo.more > 0 && lo.here === 0, 'a log of a little more than two thousand records is paged back to its first one: what memory does not hold is read off the loop', lo);
  ok(loX.paged < loX.all && loX.more === 0, 'RED CONTROL (the store\'s «whole» taken as it is): memory takes its two thousand for all there is, and the oldest are gone for every reader', loX);
  // the disk refuses the read
  const failed = async (tag, mod = null) => { const Q = await held(tag, { mod }); Q.open(); Q.R.store.readTailAsync = async () => { throw Object.assign(new Error('EIO'), { code: 'EIO' }); }; const r = await Q.R.eng.wake(Q.g, B, Q.plain, 'mention'), here = Q.w.here; Q.R.close(); return { ok: r.ok, refused: r.refused || null, here }; };
  const fa = await failed('failed'), faX = await failed('failed-cut', red(ENGINE, 'read again on the loop', ['    const no = tails.failed(gid); if (no) throw no;', '    ']));
  ok(!fa.ok && fa.refused === 'log-unread' && fa.here === 0 && faX.here > 0, 'a log that could not be read off the loop: the wake is refused by name — RED CONTROL (its failure is not remembered): the same file is read again, on the loop', { fa, faX });
  // …and who can wait is not held to that failure: a wake has the log read anew, or waits for the read that a strip began. A turn's start, which has no time, is not held up by it
  const anew = async (tag, strip, mod = null) => {
    const Q = await held(tag, { mod, engine: { tailsClock: () => 0 } }), real = Q.R.store.readTailAsync, h = gate(); Q.open(); Q.R.store.readTailAsync = async () => { throw Object.assign(new Error('EIO'), { code: 'EIO' }); };
    const no = await Q.R.eng.wake(Q.g, B, Q.plain, 'mention'); Q.R.store.readTailAsync = async (...a) => { await h.p; return real(...a); }; Q.R.c.now += 1000; const turn = Q.R.eng.logsReady(B) === null, word = strip ? (await Q.R.eng.post({ group: Q.g, from: A, text: 'the reply' })).message : Q.plain;
    if (strip) Q.R.eng.reportsForTurn(B, { preview: true }); const p = Q.R.eng.wake(Q.g, B, word, 'mention'); await turns(20); h.open(); const r = await p, out = { no: no.refused, turn, ok: r.ok, words: Q.of(B).join().includes(strip ? 'the reply' : 'a plain word'), here: Q.w.here }; Q.R.close(); return out;
  };
  const an = [await anew('anew', false), await anew('anew-strip', true)], anX = [await anew('anew-cut', false, red(ENGINE, 'a wake is held to it', ['tails.failed(gid, since)', 'tails.failed(gid)'])), await anew('anew-strip-cut', true, red(ENGINE, 'the failure stands beside the new read', ['(tails.reading(gid) || !tails.failed(gid, since))', '!tails.failed(gid)']))];
  ok(an.every((x) => x.no === 'log-unread' && x.turn && x.ok && x.words && x.here === 0) && anX.every((x) => !x.ok), 'the disk failed a moment ago and answers now: the next wake has the log read anew, or waits for the read under way, and goes — RED CONTROLS (held to that failure): nobody is woken', { an, anX });
  // …once a post: a disk that fails after seconds is not asked anew for each member it wakes
  const apiece = async (tag, mod = null) => {
    const Q = await held(tag, { mod }); let n = 0; Q.open(); Q.R.store.readTailAsync = async () => { n++; throw Object.assign(new Error('EIO'), { code: 'EIO' }); }; await Q.R.eng.wake(Q.g, B, Q.plain, 'mention'); const before = n;
    const r = await Q.R.eng.post({ group: Q.g, from: A, text: 'a word for all', wake: true }); Q.R.close(); return `${before} ${r.refused.map((x) => x.refused).join()} ${n - before}`;
  };
  const pi = await apiece('one-read-a-post'), piX = await apiece('one-read-a-post-cut', red(ENGINE, 'a read for each', ['reads = logsReady([gid], logWaitMs, since);', 'reads = logsReady([gid], logWaitMs, Infinity);']));
  ok(pi === '1 log-unread,log-unread 1' && piX === '1 log-unread,log-unread 2', 'the disk still fails when a post wakes two members: its log is asked for anew once, and what came of it stands for both — RED CONTROL (a read for each): twenty members would keep a post for twenty of them', { pi, piX });
});

await leg('⑨ the memory itself', async () => {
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
  const told = (mod) => { const s = shelf(mod, { bytes: three }); s.t.land('a', [rec(1, KB)], true); s.t.land('g', [rec(1, KB)], true); s.t.tell('g', rec(2, KB)); const at = s.ids('a'); s.t.tell('g', rec(3, KB)); return { at, then: s.ids('a'), bytes: s.t.stats().bytes <= three }; };
  const tl = told(GT), tlX = told(mut('a line told past the bound', ['total += w; e.version = ++version;\n    fit(gid);', 'total += w; e.version = ++version;']));
  ok(tl.at === '1' && tl.then === null && tl.bytes && tlX.then === '1', 'a line that is told takes memory past its bound: another group goes — RED CONTROL (not asked there): memory grows with each line', { tl, tlX });
  const over = (mod) => { const s = shelf(mod, { bytes: 1 }); s.t.land('a', [rec(1)], true); s.t.land('g', [rec(1)], true); s.t.hold(['g'])(); return [s.ids('a'), s.ids('g')].join('|'); };
  const ov = over(GT), ovX = over(mut('the last one goes too', ['spare ?? [...kept.keys()].pop()', 'spare']));
  ok(ov === '|1' && ovX === '|', 'a wait has ended and memory is past its bound: the group asked last stays — RED CONTROL (nothing stays): each ask reads its log again', { ov, ovX });
  { const s = shelf(); s.t.land('g', [rec(1), rec(2), rec(3)], true); for (let i = 4; i < 300; i++) s.t.tell('g', rec(i)); const e = s.t.get('g'); ok(!!e && e.recs.length >= 3 && e.recs.length < 280 && e.recs[e.recs.length - 1].at === 299 && !e.whole, `a group that is written on and on keeps its newest (${e && e.recs.length} of 299), and knows it is not the whole log`); }
});

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 24, label: 'B-574d the kept logs ' })) ok(r.pass, r.name, r.pass ? undefined : r.detail);
report();
