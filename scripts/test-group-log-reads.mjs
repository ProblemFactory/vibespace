#!/usr/bin/env node
// test-group-log-reads — row B-5ab4 unit 2c (lane lg-rewind, 主开发 r6567 (6) / r6615): THE GROUPS ENGINE NEVER READS A GROUP's WHOLE LOG.
// A group log is never trimmed. FAST, in-process: a real channel store on a scratch folder and the real groups engine, a stand-in
// group log of 12 000 records (≈ 5 MB) whose cleared records lie at its HEAD. THE LOOP PROBE IS READ AS COUNTS (r6365 (3)): the bytes
// of the log read synchronously and the whole-log reads asked — never a timing on a shared machine. Each leg with its red:
//   ① THE CLEAR of 12 records looks them up OFF THE LOOP (the store's one walk for the set): not one byte of the log read
//      synchronously, no whole-log read, the release's answer (red: the release's road — a clear past 8 ids reads the whole log on
//      the loop).
//   ② THE START's SET (clearedCopiesAsync, the search index's): the set the clear grew, by the walk — the whole-log read never asked
//      (red: the release's async road reads every record of the log, limit 1e7).
//   ③ C1 — A CLEARED RECORD's WORDS NEVER REACH AN AGENT WHILE THE SET IS PARTIAL: the judge's bounded read (here a store bound to
//      2 MiB) leaves the head's cleared records unfound — the stashed wake is KEPT, then ONE refill off the loop makes the set whole
//      and the same wake is redacted (red: a partial set judged as whole delivers the cleared words). C2 — ONE REFILL IN FLIGHT A
//      GROUP (red: a judge with no in-flight guard starts a walk per judge); a refill that FAILS is said once, nothing reads again
//      until the next judge, which asks again.
//   ④ C3 — THE WALK COMPARES THE LINE's OWN ID: a newer record whose bytes name the id (a quoted record inside it) is never taken
//      for it; an id only a message's words name finds nothing (red: a walk that takes a line by its bytes).
//   ⑨ THE CHAIN's LAST COMMIT (主开发 r7024): A CLEAR THAT LANDS DURING A REFILL — the refill a moved set abandoned asks ONE more; the
//      search index is handed the WHOLE set (both clears' marks) in the end (red: the refill that abandons and tells no one).
//   ⑥ A CLEAR WHOSE WALK FAILS clears nothing and is refused by name («unreadable»; the door's «failed») — never «not found» for a
//      record that is there (the deletion law's strict read, 主开发 r6783 / r6814); red: the read that finds none (every id «unknown»).
//   ⑦ 2c's CURE (主开发 r6878): THE START's SET — a cached PARTIAL set (the bounded twin's, on a healthy long log) is never handed to a
//      starting search worker as whole: the refill in flight awaited, the whole set answered (red: 2c as first lined — the partial
//      set, nothing named partial). ⑧ THE REFILL's LANDING hands the whole set to the search index (its notice, no keys) and a copy
//      of a partial set says so (red: a refill that tells no one); a refill that keeps failing is said ONCE (red: once a failure).
// Run: node scripts/test-group-log-reads.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('group-log-reads');
const CS = require(path.join(REPO, 'src/channel-store.js'));
const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
const G = require(path.join(REPO, 'src/channel-groups.js'));
const { makeRecord } = require(path.join(REPO, 'src/channel-record.js'));
const SSRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const ESRC = fs.readFileSync(path.join(REPO, 'src/server/groups-engine.js'), 'utf8');
const MB = mutantCopies('group-log-reads', REPO);
const quiet = { info() { }, log() { }, debug() { }, error() { }, warn() { } };
const ME = 'a11ce000-0000-4000-8000-00000000a001', OTHER = 'b0b00000-0000-4000-8000-00000000b002';
const ROSTER = [{ cid: ME, name: 'me', groups: ['tg'], reachability: null }, { cid: OTHER, name: 'other', groups: ['tg'], reachability: null }];
const N = 12000, CLEAR = 12, T0 = 2e12;
const nextTurn = () => new Promise((r) => setImmediate(r));
const textOf = (i) => `message ${i} wren${i}quill ${'x'.repeat(380)}`;
let seq = 0;
// THE SYNCHRONOUS READS OF ONE LOG (the loop's cost): every readFileSync of its path, every readSync of an fd openSync gave for it
function countSync(file) {
  const fds = new Set(); let bytes = 0;
  const o0 = fs.openSync, r0 = fs.readSync, f0 = fs.readFileSync;
  fs.openSync = function (p, ...a) { const fd = o0.call(this, p, ...a); if (String(p) === file) fds.add(fd); return fd; };
  fs.readSync = function (fd, buf, ...a) { const n = r0.call(this, fd, buf, ...a); if (fds.has(fd)) bytes += n; return n; };
  fs.readFileSync = function (p, ...a) { const b = f0.call(this, p, ...a); if (String(p) === file) bytes += Buffer.byteLength(b); return b; };
  return { done: () => { fs.openSync = o0; fs.readSync = r0; fs.readFileSync = f0; return bytes; } };
}
// ONE ENGINE over a store (its reads counted by name); `fail` = how many of the walks to refuse (a placed EIO)
function engineOver(st, { GEmod = GE, fail = 0, holdAt = 0, notice = false, wired = false, tailsBytes } = {}) {
  // r7390 (8): `calls.failRead` = a group id whose log the engine cannot read (THE PLANT: thrown to a strict reader as EIO, read
  // empty by a lenient one — as the store does); `wired`: the owed-wake door and a delivery that records each send
  // holdAt: the walk (1-based) held until `calls.release()` — a clear PLACED inside a refill's walk (r7024); notice: the search index's
  // own road at each notice — it reads the copies (clearedCopies → the bounded twin) as src/server/search-index.js noteCleared does
  let release = () => { }; const held = holdAt ? new Promise((res) => { release = res; }) : null;
  const calls = { walks: 0, walksDone: 0, bounded: 0, wholeSync: 0, wholeAsync: 0, tailAsync: 0, fail, release: () => release(), failRead: null, failedReads: 0 };
  const store = new Proxy(st, { get: (t, k) => (k === 'findRecordsAsync' ? async (...a) => { const nth = ++calls.walks; try { if (held && nth === holdAt) await held; if (calls.fail > 0) { calls.fail--; throw Object.assign(new Error('a placed EIO'), { code: 'EIO' }); } return await t.findRecordsAsync(...a); } finally { calls.walksDone++; } }
    : k === 'findRecordsBounded' ? (...a) => { calls.bounded++; return t.findRecordsBounded(...a); }
    : k === 'readTail' ? (a, b, o) => { if (o && o.limit >= 1e6) calls.wholeSync++; if (calls.failRead && b === calls.failRead) { calls.failedReads++; if (o && o.strict) throw Object.assign(new Error('a planted read failure'), { code: 'EIO' }); return []; } return t.readTail(a, b, o); }
    : k === 'readTailAsync' ? async (a, b, o) => { calls.tailAsync++; if (o && o.limit >= 1e6) calls.wholeAsync++; if (calls.failRead && b === calls.failRead) { calls.failedReads++; throw Object.assign(new Error('a planted read failure'), { code: 'EIO' }); } return t.readTailAsync(a, b, o); } : t[k]) });
  const box = { warmed: false, judge: null, warns: [], notes: [], copies: [], sends: [], owed: null, parked: [], fell: [], taken: [] };   // notes: the search index's notices (onCleared) — 2c's cure (r6878); copies: what each notice read (r7024)
  let t = T0 + N * 1000 + 1e6;
  const ge = GEmod.create({ store, tailsBytes, onWarmed: () => { box.warmed = true; }, deliver: { registerStashJudge: (f) => { box.judge = f; }, ...(wired ? { registerOwedWake: (p, h) => { box.owed = h; }, deliverToConversation: async (...a) => { box.sends.push(a); return { ok: true, lane: 'test' }; },
      // r7493 MUST 1: the owed wakes' park (the settle road reads it): parked entries, the ones taken, the ones fallen
      owedEntries: (member) => box.parked.filter((x) => x.member === member).map((x) => x.e), retryTake: (member, rode) => { box.taken.push(...rode); box.parked = box.parked.filter((x) => !rode.includes(x.e)); },
      fellOwed: (member, e, fall) => { box.fell.push(String(fall)); box.parked = box.parked.filter((x) => x.e !== e); } } : {}) }, broadcast() { }, now: () => (t += 1000), roster: () => ROSTER, groupSetting: () => 'none', onCleared: (gid, keys) => { box.notes.push([gid, (keys || []).length]); if (notice && box.ge) { const c = box.ge.clearedCopies(gid)[gid] || null; box.copies.push(c ? { keys: c.keys.length, partial: !!c.partial } : null); } }, log: { ...quiet, warn: (...a) => box.warns.push(a.join(' ')) } });
  box.ge = ge;
  return { ge, calls, box };
}
// A WORLD: a group, its stand-in log of N records (as post writes them), the head's CLEAR records cleared by the real engine
async function world({ CSmod = CS, GEmod = GE, n = N, wired = false, tailsBytes } = {}) {
  const dir = path.join(ROOT, `w${++seq}`, 'channels');
  const st = CSmod.createChannelStore({ dir, log: quiet });
  const gid = (await engineOver(st, { GEmod }).ge.create({ by: G.OWNER, name: 'long', members: [ME, OTHER], quiet: true, consent: () => ({ ok: true }) })).group.id;
  const recs = Array.from({ length: n }, (_, i) => makeRecord({ adapterId: 'groups', convId: gid, vendorId: `gm-${i}`, at: T0 + 1e6 + i * 1000, author: { id: ME, name: 'me', isSelf: false, isBot: false }, text: textOf(i), mentions: [], raw: { kind: 'message' } }));
  for (let i = 0; i < n; i += 2000) await st.appendRecords('groups', gid, recs.slice(i, i + 2000));
  const gdir = path.join(dir, 'msgs', 'groups'), file = path.join(gdir, fs.readdirSync(gdir).find((x) => x.endsWith('.ndjson')));
  return { dir, st, gid, file, ...engineOver(st, { GEmod, wired, tailsBytes }) };   // the log written behind the engine that made the group: a hub started over it (a group's newest records are kept in memory)
}
const ids = Array.from({ length: CLEAR }, (_, i) => `gm-${i}`);
const entryOf = (gid) => ({ text: `Another session posted in a group (${gid}):\n- [11-30T10:00Z] me: ${textOf(0)}\n- [11-30T10:01Z] me: a plain line that stays` });
const delivers = (j, e) => !(j && j.keep === true) && (j && typeof j.text === 'string' ? j.text : e.text).includes('wren0quill');

console.log('① the clear of 12 head records: looked up off the loop, by the walk — not one synchronous byte of the log');
const W = await world();
{
  const size = fs.statSync(W.file).size;
  const c = countSync(W.file);
  const r = await W.ge.clearMessages({ group: W.gid, ids, by: G.OWNER });
  const syncBytes = c.done();
  ok(r.ok === true && r.cleared.length === CLEAR && syncBytes <= 1 && W.calls.wholeSync === 0 && W.calls.walks === 1 && size > 4 * 1024 * 1024,
    `① a clear of ${CLEAR} records at the head of a ${(size / 1048576).toFixed(1)} MiB group log: all cleared, looked up by ONE walk off the loop — the lookup reads no byte synchronously (${syncBytes}: the replacement's append checks the log's last byte, the release's seal), no whole-log read`, { cleared: r.cleared.length, syncBytes, calls: W.calls });
  const ROAD = '    try { found = await originalsOfAsync(gid, want); }';
  const REL = "    try { const all = store.readTail(A, gid, { limit: 1e7 }); const byId = new Map(all.filter((x) => x && x.vendorId && !RC.isReplacement(x)).map((x) => [x.vendorId, x])); found = new Map(want.map((v) => [v, byId.get(v) || null])); }";
  const Wr = await world({ GEmod: MB.load('src/server/groups-engine.js', anchored(ESRC, ROAD, REL, 'the release\'s clear lookup (a whole read on the loop past 8 ids)'), 'release-clear') });
  const cr = countSync(Wr.file);
  const rr = await Wr.ge.clearMessages({ group: Wr.gid, ids, by: G.OWNER });
  const relBytes = cr.done();
  ok(relBytes >= fs.statSync(Wr.file).size - 4096 && Wr.calls.wholeSync === 1 && JSON.stringify(rr.cleared.slice().sort()) === JSON.stringify(r.cleared.slice().sort()),
    `RED CONTROL: the release's road reads the WHOLE log on the loop at that clear (${relBytes} bytes synchronously) — the same answer; the leg above is red on it`, { relBytes, whole: Wr.calls.wholeSync });
  Wr.st.close();
}

console.log('② the start\'s set (the search index\'s): by the walk, never every record in memory');
{
  const cached = W.ge.clearedCopies(W.gid, { cachedOnly: true })[W.gid];
  const E2 = engineOver(W.st);   // a hub start: a fresh engine over the same store, its cache empty
  const set = await E2.ge.clearedCopiesAsync();
  const got = set.groups[W.gid];
  ok(!!cached && !!got && set.partial.length === 0 && got.keys.length === CLEAR && JSON.stringify(got.witnesses.slice().sort()) === JSON.stringify(cached.witnesses.slice().sort()) && E2.calls.wholeAsync === 0 && E2.calls.walks === 1,
    `② at a start the set is read by ONE walk (${E2.calls.walks}), the whole-log read never asked (${E2.calls.wholeAsync}) — the ${CLEAR} cleared records' witnesses, the set the clear grew`, { calls: E2.calls, partial: set.partial });
  const ROAD = "    const m = typeof store.findRecordsAsync === 'function' ? await store.findRecordsAsync(A, gid, want) : new Map(want.map((v) => [v, store.findRecord(A, gid, v)]));";
  const REL = "    const raw = await store.readTailAsync(A, gid, { limit: 1e7, windowBytes: 64 * 1024 }); const m = new Map((raw.records || []).filter((x) => x && want.includes(String(x.vendorId))).map((x) => [String(x.vendorId), x]));";
  const E3 = engineOver(W.st, { GEmod: MB.load('src/server/groups-engine.js', anchored(ESRC, ROAD, REL, 'the release\'s async lookup (every record of the log read)'), 'release-async') });
  const s3 = await E3.ge.clearedCopiesAsync();
  ok(E3.calls.wholeAsync === 1 && !!s3.groups[W.gid] && s3.groups[W.gid].keys.length === CLEAR, 'RED CONTROL: the release\'s async road reads the whole log (limit 1e7) for the same set — the leg above is red on it', { calls: E3.calls });
}

console.log('③ C1: the judge withholds while its set is partial; C2: one refill a group, a failed one said once');
const SMALL = MB.load('src/channel-store.js', anchored(SSRC, 'const FIND_SYNC_BYTES = 64 * 1024 * 1024;', 'const FIND_SYNC_BYTES = 2 * 1024 * 1024;', 'a judge\'s bound of 2 MiB'), 'small-bound');
{
  const W3 = await world({ CSmod: SMALL });   // a store bound to 2 MiB: the head's cleared records lie past it
  await W3.ge.clearMessages({ group: W3.gid, ids, by: G.OWNER });   // the clear's own walk is not bounded
  const st = W3.st;
  const E = engineOver(st);   // a hub start: a fresh engine over the same store, its set not yet read
  const e = entryOf(W3.gid);
  const j1 = E.box.judge(e), j1b = E.box.judge(e);
  const walks1 = E.calls.walks;
  for (let i = 0; i < 20000 && E.calls.walksDone < 1; i++) await nextTurn();
  for (let i = 0; i < 50; i++) await nextTurn();
  const j2 = E.box.judge(e);
  ok(!!j1 && j1.keep === true && !!j1b && j1b.keep === true && walks1 === 1 && E.calls.bounded >= 1 && !!j2 && j2.keep !== true && typeof j2.text === 'string' && !j2.text.includes('wren0quill') && j2.text.includes('a plain line that stays'),
    `③ C1 + C2: while the bounded read leaves the head's cleared records unfound the stashed wake is KEPT (twice), ONE refill runs (${walks1}); once it lands the same wake is redacted — the cleared words gone, the plain line kept`, { j1, j2: j2 && j2.text && j2.text.slice(0, 160), calls: E.calls });
  const KEEP = '      if (c.partial) return { keep: true };\n';
  const Ered = engineOver(st, { GEmod: MB.load('src/server/groups-engine.js', anchored(ESRC, KEEP, '', 'a partial set judged as whole'), 'partial-as-whole') });
  const jr = Ered.box.judge(e);
  ok(delivers(jr, e), 'RED CONTROL (C1): a judge that takes a partial set as whole DELIVERS the cleared words to the agent — the leg above is red on it', jr);
  const GUARD = '    if (needleRefills.has(gid)) return;\n';
  const Eg = engineOver(st, { GEmod: MB.load('src/server/groups-engine.js', anchored(ESRC, GUARD, '', 'no refill guard'), 'no-guard') });
  Eg.box.judge(e); Eg.box.judge(e); Eg.box.judge(e);
  ok(Eg.calls.walks === 3, `RED CONTROL (C2): a judge with no in-flight guard starts a walk per judge (${Eg.calls.walks} for 3) — the one-refill leg is red on it`, Eg.calls);
  for (let i = 0; i < 20000 && Eg.calls.walksDone < Eg.calls.walks; i++) await nextTurn();
  // C2: a refill that FAILS is said once; nothing reads again until the next judge, which asks again
  const Ef = engineOver(st, { fail: 1 });
  const f1 = Ef.box.judge(e);
  for (let i = 0; i < 20000 && Ef.calls.walksDone < 1; i++) await nextTurn();
  for (let i = 0; i < 200; i++) await nextTurn();
  const quietWalks = Ef.calls.walks, saidOnce = Ef.box.warns.filter((w) => w.includes('could not be read off the loop')).length;
  const f2 = Ef.box.judge(e);
  for (let i = 0; i < 20000 && Ef.calls.walksDone < 2; i++) await nextTurn();
  for (let i = 0; i < 50; i++) await nextTurn();
  const f3 = Ef.box.judge(e);
  ok(!!f1 && f1.keep === true && quietWalks === 1 && saidOnce === 1 && !!f2 && f2.keep === true && Ef.calls.walks === 2 && !!f3 && f3.keep !== true && typeof f3.text === 'string' && !f3.text.includes('wren0quill'),
    `③ C2: a refill that FAILS is said once (${saidOnce}), and nothing reads again by itself (${quietWalks} walk over 200 turns) — the next judge keeps the wake and asks again; that refill lands and the wake is redacted`, { calls: Ef.calls, warns: Ef.box.warns.length });
  st.close();
}

console.log('④ C3: the walk compares the line\'s OWN id — a record quoting the id inside it is never taken for it');
{
  const st = W.st;
  const quoting = makeRecord({ adapterId: 'groups', convId: W.gid, vendorId: 'gm-quote', at: T0 + 9e9, author: { id: OTHER, name: 'other', isSelf: false, isBot: false }, text: 'see "vendorId":"gm-5" and "vendorId":"gm-none" above', mentions: [], raw: { kind: 'message', quoted: { vendorId: 'gm-5', text: 'the quoted one' }, also: { vendorId: 'gm-none' } } });
  await st.appendRecords('groups', W.gid, [quoting]);
  const a = await st.findRecordsAsync('groups', W.gid, ['gm-5', 'gm-none']), b = st.findRecordsBounded('groups', W.gid, ['gm-5', 'gm-none']);
  ok(!!a.get('gm-5') && a.get('gm-5').vendorId === 'gm-5' && a.get('gm-5').text === textOf(5) && a.get('gm-none') === null && !!b.records.get('gm-5') && b.records.get('gm-5').vendorId === 'gm-5' && b.records.get('gm-none') === null,
    '④ C3: a NEWER record whose bytes name «gm-5» (a quoted record inside it, the id in its words) is not taken for it — the walk parses the line, compares its own id and finds the real gm-5; an id only quoted finds nothing');
  const TAKE = '      if (v && want.has(v)) { out.set(v, patch(r)); want.delete(v); }\n';
  const BYBYTES = '      { const hit = vendorIdsIn(l).find((x) => want.has(x)); if (hit) { out.set(hit, patch(r)); want.delete(hit); } }\n';
  const RB = MB.load('src/channel-store.js', anchored(SSRC, TAKE, BYBYTES, 'a walk that takes a line by its bytes'), 'by-bytes');
  const sr = RB.createChannelStore({ dir: path.join(ROOT, 'by-bytes', 'channels'), log: quiet });
  await sr.appendRecords('groups', 'g-q', [makeRecord({ adapterId: 'groups', convId: 'g-q', vendorId: 'gm-5', at: T0, author: { id: ME, name: 'me', isSelf: false, isBot: false }, text: textOf(5), mentions: [], raw: { kind: 'message' } }), { ...quoting, convId: 'g-q' }]);
  const ra = await sr.findRecordsAsync('groups', 'g-q', ['gm-5']);
  ok(!!ra.get('gm-5') && ra.get('gm-5').vendorId === 'gm-quote', 'RED CONTROL (C3): a walk that takes a line because its bytes name the id returns the QUOTING record for gm-5 — the leg above is red on it', ra.get('gm-5') && ra.get('gm-5').vendorId);
  sr.close();
}
W.st.close();

console.log('⑤ a log cut short under the handle (r6700): the walks never parse the bytes a read did not return');
{
  const W5 = await world();
  const ghostLine = '\n{"vendorId":"ghost","at":1,"text":"a planted line"}\n';
  // every read of the group log answers HALF the bytes asked, the rest of its buffer planted with whole JSON lines — and, the readers
  // being COUNTED (r7700, the hand loops unit: a short count is asked again from it), a read at or past that cut answers 0: the log
  // cut short under the handle, as a real cut does
  const O0 = fs.promises.open, R0 = fs.readSync, fds = new Set();
  let cutAt = Infinity;
  const short = () => {
    cutAt = Infinity;
    fs.promises.open = async function (pth, ...x) { const fh = await O0.call(this, pth, ...x); if (String(pth) !== W5.file) return fh; return new Proxy(fh, { get(t, k) { if (k === 'read') return async (buf, off, len, pos) => { if (pos >= cutAt) return { bytesRead: 0, buffer: buf }; await t.read(buf, off, len, pos); const half = Math.floor(len / 2); cutAt = Math.min(cutAt, pos + half); Buffer.from(ghostLine.repeat(Math.ceil(len / ghostLine.length) + 1)).copy(buf, off + half, 0, len - half); return { bytesRead: half, buffer: buf }; }; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } }); };
    const oS = fs.openSync; fs.openSync = function (pth, ...x) { const fd = oS.call(this, pth, ...x); if (String(pth) === W5.file) fds.add(fd); return fd; };
    fs.readSync = function (fd, buf, off, len, pos) { if (fds.has(fd) && pos >= cutAt) return 0; const n = R0.call(this, fd, buf, off, len, pos); if (!fds.has(fd) || len <= 64) return n; const half = Math.floor(len / 2); cutAt = Math.min(cutAt, pos + half); Buffer.from(ghostLine.repeat(Math.ceil(len / ghostLine.length) + 1)).copy(buf, off + half, 0, len - half); return half; };
    return () => { fs.promises.open = O0; fs.readSync = R0; fs.openSync = oS; };
  };
  let undo = short(); let aerr = null, bnd = null;
  try { await W5.st.findRecordsAsync('groups', W5.gid, ['gm-0', 'ghost']); } catch (e) { aerr = e; }
  try { bnd = W5.st.findRecordsBounded('groups', W5.gid, ['gm-11990', 'ghost']); } finally { undo(); }
  ok(!!aerr && aerr.code === 'ECHANGED' && !!bnd && bnd.failed === true && bnd.records.get('ghost') === null,
    '⑤ a short read is never parsed: the awaited walk says the log changed (the start\'s set names the group partial, the clear is refused — ⑥); the bounded walk says its read failed (the judge withholds) — no planted line is ever taken for a record', { a: aerr && aerr.code, b: bnd && bnd.failed });
  const IGN = MB.load('src/channel-store.js', anchored(SSRC, "{ if (await readExact(fh, buf, 0, buf.length, start) !== buf.length) throw logChanged(); }   // r6700: a short read is never parsed — the walk says the log changed", 'await fh.read(buf, 0, buf.length, start);   // RED: the count not asked', 'a walk that ignores the read\'s own count'), 'ignore-count');
  W5.st.close();   // one store on the folder at a time
  const sr = IGN.createChannelStore({ dir: W5.dir, log: quiet });
  undo = short(); let got = null; try { got = await sr.findRecordsAsync('groups', W5.gid, ['ghost']); } catch { got = null; } finally { undo(); }
  ok(!!got && !!got.get('ghost'), 'RED CONTROL: a walk that ignores the read\'s own count takes a planted line for the record «ghost» — the leg above is red on it');
  try { sr.close(); } catch { }
}

console.log('⑥ a clear whose walk FAILS clears nothing and is refused by name — never «not found» for a record that is there');
{
  const RCS = require(path.join(REPO, 'src/server/record-clear.js'));
  const CATCH = "return { ok: false, code: 'unreadable', error: `the group's log could not be read (${(err && err.code) || 'error'}) — nothing was cleared` }; }";
  const OLD = 'found = new Map(want.map((v) => [v, null])); }';
  const failedClear = async (GEmod) => {
    const W6 = await world({ GEmod });
    const size0 = fs.statSync(W6.file).size, cleared0 = JSON.stringify((W6.st.groups.live().groups[W6.gid] || {}).cleared || {});
    W6.calls.fail = 1;   // the clear's one walk refused (a placed EIO)
    const r = await W6.ge.clearMessages({ group: W6.gid, ids: ['gm-20', 'gm-21'], by: G.OWNER });
    W6.calls.fail = 1;
    const door = await RCS.create({ getGroups: () => W6.ge, log: () => { } }).clearMany([{ kind: 'group-message', groupId: W6.gid, id: 'gm-22' }], { caller: { role: 'owner' } });
    const out = { r, door, sizeSame: fs.statSync(W6.file).size === size0, clearedSame: JSON.stringify((W6.st.groups.live().groups[W6.gid] || {}).cleared || {}) === cleared0 };
    W6.st.close();
    return out;
  };
  const f = await failedClear(GE);
  ok(f.r.ok === false && f.r.code === 'unreadable' && f.sizeSame && f.clearedSame && f.door.cleared === 0 && f.door.unknown.length === 0 && f.door.refused.length === 1 && f.door.refused[0].code === 'failed',
    '⑥ a clear whose walk fails: NOTHING cleared (no replacement appended, the cleared map as it was), refused by name («unreadable»; the door says «failed», never «not found» for a record that is there)', { r: f.r, door: f.door });
  const FOUNDNONE = MB.load('src/server/groups-engine.js', anchored(ESRC, CATCH, OLD, 'the read that fails finds none (unit 2c as first built)'), 'fails-finds-none');
  const fr = await failedClear(FOUNDNONE);
  ok(fr.r.ok === true && fr.r.unknown.length === 2 && fr.door.refused.length === 0 && fr.door.unknown.length === 1, 'RED CONTROL: a clear whose failed read finds none answers every id «unknown» — the person hears «not found» for a message that is stored — the leg above is red on it', { r: fr.r, door: fr.door });
}

console.log('⑦ 2c\'s cure (r6878): the start\'s set — a cached partial set is never handed over as whole');
{
  const startSet = async (GEmod) => {
    const W7 = await world({ CSmod: SMALL });   // a store bound to 2 MiB: the head's cleared records lie past it
    await W7.ge.clearMessages({ group: W7.gid, ids, by: G.OWNER });
    const E7 = engineOver(W7.st, { GEmod });   // a hub start: a fresh engine, its cache empty
    const pre = E7.ge.clearedCopies(W7.gid)[W7.gid] || {};   // a judge / a cache-only first op: the bounded read — PARTIAL, a refill started
    const r = await E7.ge.clearedCopiesAsync();   // a search worker starting before the refill lands
    const g = r.groups[W7.gid] || { keys: [] };
    W7.st.close();
    return { prePartial: !!pre.partial, preKeys: (pre.keys || []).length, keys: g.keys.length, named: r.partial.includes(W7.gid), copyPartial: !!g.partial };
  };
  const a = await startSet(GE);
  ok(a.prePartial && a.preKeys < CLEAR && ((a.keys === CLEAR && !a.copyPartial) || a.named), `⑦ the start's set after a judge left it partial (${a.preKeys} of ${CLEAR} keys, marked partial): the WHOLE set (${a.keys} keys) — or the group named partial; never the partial cache handed as whole`, a);
  const START = "      if (c && c.partial && needleRefills.has(id)) { try { await needleRefills.get(id); } catch { } c = heldNeedles.get(id); }\n      if (!needlesFresh(c, vids) || c.partial) {\n";
  const ar = await startSet(MB.load('src/server/groups-engine.js', anchored(ESRC, START, '      if (!needlesFresh(c, vids)) {\n', 'the start\'s set as 2c first lined it'), 'start-takes-partial'));
  ok(ar.keys < CLEAR && !ar.named, `RED CONTROL (2c as first lined): the start's set hands the cached partial set (${ar.keys} of ${CLEAR} keys) and names nothing partial — the leg above is red on it`, ar);
}

console.log('⑧ 2c\'s cure (r6878): the refill\'s landing hands the whole set to the search index; a failing refill is said once');
{
  const landing = async (GEmod, fail = 0) => {
    const W8 = await world({ CSmod: SMALL });
    await W8.ge.clearMessages({ group: W8.gid, ids, by: G.OWNER });
    const E8 = engineOver(W8.st, { GEmod, fail });
    const c1 = E8.ge.clearedCopies(W8.gid)[W8.gid] || {};   // what a clear's notice reads: a copy of the partial set — marked partial
    for (let i = 0; i < 20000 && E8.calls.walksDone < 1; i++) await nextTurn();
    for (let i = 0; i < 50; i++) await nextTurn();
    let c2 = E8.ge.clearedCopies(W8.gid)[W8.gid] || {};
    if (fail > 1) { for (let k = 1; k < fail; k++) { const n0 = E8.calls.walksDone; E8.ge.clearedCopies(W8.gid); for (let i = 0; i < 20000 && E8.calls.walksDone <= n0; i++) await nextTurn(); for (let i = 0; i < 50; i++) await nextTurn(); } c2 = E8.ge.clearedCopies(W8.gid)[W8.gid] || {}; }
    W8.st.close();
    return { c1Partial: !!c1.partial, c2Partial: !!c2.partial, c2Keys: (c2.keys || []).length, notes: E8.box.notes.filter((x) => x[0] === W8.gid), warns: E8.box.warns.filter((w) => /could not be read off the loop/.test(w)).length };
  };
  const l = await landing(GE);
  ok(l.c1Partial && !l.c2Partial && l.c2Keys === CLEAR && JSON.stringify(l.notes) === JSON.stringify([[l.notes[0] && l.notes[0][0], 0]]),
    `⑧ a copy of a partial set says partial (what a clear's notice hands the index); when the refill LANDS the search index is told once (its notice, no card keys) and the next copy is whole (${l.c2Keys} keys)`, l);
  const NOTELL = MB.load('src/server/groups-engine.js', anchored(ESRC, "        try { onCleared(gid, []); } catch (e) {", "        try { (() => { })(gid, []); } catch (e) {", 'a refill that tells no one'), 'refill-tells-no-one');
  const lr = await landing(NOTELL);
  ok(lr.notes.length === 0 && !lr.c2Partial, 'RED CONTROL (2c as first lined): a refill that lands tells no one — the search index keeps what it was handed (the leg above is red on it)', lr);
  const f2 = await landing(GE, 2);
  ok(f2.warns === 1 && f2.c2Partial, `⑧ a refill that keeps failing (two in a row) is said ONCE (${f2.warns}); the set stays partial, said so`, f2);
  const MANY = MB.load('src/server/groups-engine.js', anchored(ESRC, "        if (!refillSaid.has(gid)) { refillSaid.add(gid); log.warn && log.warn(", "        if (true) { log.warn && log.warn(", 'a failure said each time'), 'said-each-failure');
  const fm = await landing(MANY, 2);
  ok(fm.warns === 2, `RED CONTROL: a refill said at every failure says it twice (${fm.warns}) — the leg above is red on it`);
}

console.log('⑨ the chain\'s last commit (r7024): a clear that lands during a refill — one more refill, the whole set handed to the search in the end');
{
  const duringRefill = async (GEmod, { failHeld = false } = {}) => {
    const W9 = await world({ CSmod: SMALL });   // the head's 12 records cleared (their originals past the 2 MiB bound)
    await W9.ge.clearMessages({ group: W9.gid, ids, by: G.OWNER });
    W9.st.close();
    const st = SMALL.createChannelStore({ dir: W9.dir, log: quiet });
    // a hub start (the cache empty); walk 1 = clear A's own walk, walk 2 = the refill its notice starts — HELD until clear B has landed
    const E9 = engineOver(st, { GEmod, holdAt: 2, notice: true });
    await E9.ge.clearMessages({ group: W9.gid, ids: ['gm-100'], by: G.OWNER });   // A: the notice reads a PARTIAL set, the refill starts (held)
    for (let i = 0; i < 2000 && E9.calls.walks < 2; i++) await nextTurn();
    await E9.ge.clearMessages({ group: W9.gid, ids: ['gm-101'], by: G.OWNER });   // B, two quick presses: partial again; a refill is in flight
    const beforeLanding = E9.box.copies.slice();
    if (failHeld) E9.calls.fail = 1;   // r7092 (a): the held walk THROWS when released (a placed EIO) — with clear B already landed
    E9.calls.release();   // the first refill walks on — and finds the set moved
    for (let i = 0; i < 20000 && (E9.calls.walksDone < E9.calls.walks || E9.calls.walks < 3); i++) await nextTurn();
    for (let i = 0; i < 20000 && E9.calls.walksDone < E9.calls.walks; i++) await nextTurn();
    for (let i = 0; i < 100; i++) await nextTurn();
    const last = E9.box.copies[E9.box.copies.length - 1] || null, landing = E9.box.notes.filter((n) => n[1] === 0).length;
    const now = E9.ge.clearedCopies(W9.gid)[W9.gid] || {};
    st.close();
    return { beforeLanding, last, landing, walks: E9.calls.walks, nowKeys: (now.keys || []).length, nowPartial: !!now.partial };
  };
  const d = await duringRefill(GE);
  ok(d.beforeLanding.length === 2 && d.beforeLanding.every((c) => c && c.partial) && d.landing === 1 && !!d.last && d.last.partial === false && d.last.keys === CLEAR + 2,
    `⑨ two clears, the second while the first's refill walks: both notices said partial; the first refill found the set moved and ONE more refill ran (${d.walks} walks) — its landing told the index once, the WHOLE set (${d.last && d.last.keys} keys: the head's ${CLEAR} + A + B)`, d);
  const ABANDON = "        if (clearedVids(all()[gid]).length !== want.length) { again = true; return; }";
  const dr = await duringRefill(MB.load('src/server/groups-engine.js', anchored(ESRC, ABANDON, "        if (clearedVids(all()[gid]).length !== want.length) { return; }", 'the refill that abandons and asks for none'), 'abandons-tells-no-one'));
  ok(dr.landing === 0 && dr.nowPartial, `RED CONTROL (2c's cure as lined): the abandoned refill asks for none — no landing is told (${dr.landing}), the set stays partial and the search keeps it — the leg above is red on it`, dr);
  // ⑨b r7092 (a): THE REFILL THAT THROWS while a clear landed during its walk — the clear's own ask was dropped (a refill was in
  // flight); the failing walk asks ONE more for the set as it stands, so the whole set still lands (red: the catch that asks none)
  const f = await duringRefill(GE, { failHeld: true });
  ok(f.landing === 1 && !!f.last && f.last.partial === false && f.last.keys === CLEAR + 2 && !f.nowPartial,
    `⑨b a refill that THREW while clear B landed during its walk asks once more — the whole set lands (${f.walks} walks, ${f.last && f.last.keys} keys, told ${f.landing} time)`, f);
  const FAILMARK = "        try { if (clearedVids(all()[gid]).length !== want.length) again = true; } catch { again = false; }\n";
  const fr = await duringRefill(MB.load('src/server/groups-engine.js', anchored(ESRC, FAILMARK, '', 'the failing refill that asks for none'), 'fails-tells-no-one'), { failHeld: true });
  ok(fr.landing === 0 && fr.nowPartial, `RED CONTROL (the chain's last commit as lined): the refill that threw asks for none — no landing (${fr.landing}), the set stays partial — the leg above is red on it`, fr);
}

console.log('⑪ r7157 (the chain\'s look): a group log that could not be read is «not read», never «empty» — the read and the report');
{
  /** The log is taken away once the read of the engine's own start is over (`onWarmed`): it keeps the newest records in memory, and on a crowded machine it had them before the plant or behind it. Memory holds ONE
   *  group here, the last one that was asked for or made: another one made now, and the log is on the disk alone. `kept`: it stays in memory (its shipped bound) */
  const unread = async (GEmod, { kept = false } = {}) => {
    const W11 = await world({ GEmod, ...(kept ? {} : { tailsBytes: 1 }) });
    for (const by = performance.now() + 60000; !W11.box.warmed && performance.now() < by;) await new Promise((r) => setTimeout(r, 5));
    await W11.ge.create({ by: G.OWNER, name: 'beside', members: [ME, OTHER], quiet: true, consent: () => ({ ok: true }) });
    const n0 = W11.calls.tailAsync, before = await W11.ge.readPage({ by: G.OWNER, group: W11.gid, limit: 50 }), disk = W11.box.warmed && W11.calls.tailAsync > n0;
    fs.chmodSync(W11.file, 0o000);   // THE PLANT: the group's log made unreadable (its mode)
    let planted = false; try { fs.accessSync(W11.file, fs.constants.R_OK); } catch { planted = true; }
    const r = await W11.ge.readPage({ by: G.OWNER, group: W11.gid, limit: 50 });
    const rep = W11.ge.reportsForTurn(OTHER, {});
    fs.chmodSync(W11.file, 0o600);
    const after = await W11.ge.readPage({ by: G.OWNER, group: W11.gid, limit: 50 });
    W11.st.close();
    return { planted, disk, before: before.ok && before.records.length, ok: r.ok, code: r.code || null, error: r.error || '', records: (r.records || []).length, marked: (rep.marks || []).some((m) => m.groupId === W11.gid), waits: /group\(s\) whose messages could not be read just now/.test(rep.text || ''), after: after.ok && after.records.length };
  };
  const u = await unread(GE);
  ok(u.planted && u.disk && u.before === 50 && u.ok === false && u.code === 'page-unreadable' && !/no messages/i.test(u.error) && u.after === 50,
    `⑪ the group's read (the window's and the agent's) answers a log it could not read BY NAME — \`${u.code}\` «${u.error}» — never «no messages»; readable again, the same page (${u.after})`, u);
  ok(u.planted && u.marked === false && u.waits, `⑪ the turn's report over a log it could not read moves NO marker (the group is named as waiting) — the release read it as «nothing to say» and moved the marker past messages never delivered`, u);
  const uk = await unread(GE, { kept: true });
  ok(uk.planted && !uk.disk && uk.ok === true && uk.records === 50 && !uk.waits, '⑪ THE ORDER: the same scene with the log still in memory as it is taken away: memory answers the page, whole, and the report names no group as unread — why the scene above lets it leave first', uk);
  const LENIENT = "    const read = store.readTail(A, gid, { ...opts, strict: true, raw: false, limit });\n";   // r7390 (9): the folded read's two flags
  const LENIENT2 = "  async function readRaw(gid, o) { return typeof store.readTailAsync === 'function' ? store.readTailAsync(A, gid, o) :", RELEASE2 = "  async function readRaw(gid, o) { return true ? { records: store.readTail(A, gid, { limit: o.limit }), whole: true } :";   // …and the read off the loop: a log not read is an empty one
  const ur = await unread(MB.load('src/server/groups-engine.js', anchored(anchored(ESRC, LENIENT, "    const read = store.readTail(A, gid, { ...opts, limit });\n", 'the release\'s lenient group read'), LENIENT2, RELEASE2, 'the release\'s lenient group read, off the loop'), 'lenient-read'));
  ok(ur.ok === true && ur.records === 0 && ur.marked === true, `RED CONTROL (the release's lenient read): «${ur.records} messages», an OK answer — and the report MOVED the marker of a group it never read (${ur.marked})`, ur);
  // the page and the routes (no DOM here: the source, each with its own red above — the read's code is what they answer)
  const CW = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf8');
  ok(/if \(r\.error && r\.error\.code === 'page-unreadable'\) \{\n\s+list\.appendChild\(el\('div', 'chanwin-err', t\('The messages of this conversation could not be read just now — press Retry to read them again'\)\)\);/.test(CW) && /if \(x && x\.error\) \{ if \(x\.error\.code === 'page-unreadable' && pageFailSay\(\{ code: x\.error\.code, said: groupUnreadSaid \}\)\)/.test(CW),
    '⑪ the group window says the first page\'s own sentence with its Retry and the older page\'s (once until a page lands; scrolling again asks again from where it stood) — «No messages yet.» only for a log read and empty');
  const RT = fs.readFileSync(path.join(REPO, 'src/routes/channels.js'), 'utf8'), AR = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf8');
  ok(/if \(code === 'page-unreadable'\) return res\.status\(503\)/.test(RT) && /if \(code === 'page-unreadable'\) return res\.status\(503\)\.json\(msgRefusalAnswer\(r, code\)\)/.test(AR), '⑪ both group routes (the owner\'s window, the agent\'s read) answer it 503 by name');
}

console.log('⑫ r7390 (3)(4)(6)(7)(8): a group log NOT READ on every other road — the unread count asked once a change, the journal said again after a good read, the strip, the trailer, the wake, the owed frame, a pair\'s close');
{
  const scene = async (GEmod) => {
    const X = await world({ GEmod, n: 60, wired: true, tailsBytes: 1 });   // memory holds ONE group, the last one asked: the other's log is read
    const settled = async (from) => { for (let i = 0; i < 20000 && X.calls.failedReads <= from; i++) await nextTurn(); for (let i = 0; i < 20; i++) await nextTurn(); };   // the read off the loop has failed, and is said
    const out = { gid: X.gid };
    const said = () => X.box.warns.filter((w) => w.includes(X.gid) && /could not be read/.test(w)).length;
    // OTHER's marker moves past p1 (its report committed while the log reads); p2 is then new for it; a second group stays readable
    const p1 = await X.ge.post({ group: X.gid, from: ME, text: 'one for other' });
    const rep0 = X.ge.reportsForTurn(OTHER, {}); await X.ge.commitReports(OTHER, rep0.marks);
    const p2 = await X.ge.post({ group: X.gid, from: ME, text: 'two for other' });
    const g2 = (await X.ge.create({ by: G.OWNER, name: 'side', members: [ME, OTHER], quiet: true, consent: () => ({ ok: true }) })).group.id;
    await X.ge.post({ group: g2, from: ME, text: 'side news' });
    out.g2 = g2;
    X.calls.failRead = X.gid;   // THE PLANT
    const r0 = X.calls.failedReads;
    const lists = () => [0, 1, 2].map(() => { const e = X.ge.listFor(OTHER).find((x) => x.id === X.gid); return e ? e.unread : 'missing'; });
    out.unread = lists(); await settled(r0); out.unread.push(...lists()); await nextTurn();   // while it is read off the loop, and once that has failed
    out.listReads = X.calls.failedReads - r0;
    try { const pv = X.ge.reportsForTurn(OTHER, { preview: true }); out.strip = (pv.pending || []).map((x) => x.groupId); } catch (e) { out.strip = 'threw: ' + (e.code || e.message); }
    try { const rp = X.ge.reportsForTurn(OTHER, {}); out.trailer = (String(rp.text || '').match(/\(\d+ [^()]*group\(s\)[^()]*\)\s*$/) || [null])[0]; out.marks = (rp.marks || []).map((m) => m.groupId); } catch (e) { out.trailer = 'threw: ' + (e.code || e.message); out.marks = []; }
    const s0 = X.box.sends.length;
    let wk = null; try { wk = await X.ge.wake(X.gid, OTHER, p2.message, 'mention'); } catch (e) { wk = { ok: false, reason: 'threw: ' + (e.code || e.message) }; }
    out.wake = { ok: !!(wk && wk.ok), reason: (wk && wk.reason) || null, sent: X.box.sends.length - s0 };
    const frame = (at) => { try { return X.box.owed ? X.box.owed.render(OTHER, { meta: { gid: X.gid, at, fromAt: at, why: 'always', awaitAt: null, vids: [] }, senders: [ME] }) : 'no owed door'; } catch (e) { return 'threw: ' + (e.code || e.message); } };
    out.owedPast = frame(p1.message.at);    // the marker already PAST the record (owedPastMarker)
    out.owedBelow = frame(p2.message.at);   // the marker below it (owedWords' own read)
    // r7493 MUST 1: the SETTLE road — the marker moved past a parked owed wake while the log cannot be read: the entry stays, no fall
    X.box.parked.push({ member: OTHER, e: { meta: { gid: X.gid, at: p2.message.at, fromAt: p2.message.at, why: 'always', awaitAt: null, vids: [] }, senders: [ME] } });
    await X.ge.commitReports(OTHER, [{ groupId: X.gid, upTo: p2.message.at }]);
    out.settle = { parked: X.box.parked.length, fell: X.box.fell.slice(), taken: X.box.taken.length };
    out.saidFirst = said();
    X.calls.failRead = null; const good = await X.ge.readPage({ by: G.OWNER, group: X.gid, limit: 5 }); out.goodRead = !!(good && good.ok);
    X.calls.failRead = X.gid; await X.ge.readPage({ by: G.OWNER, group: X.gid, limit: 5 });
    out.saidAgain = said();
    // a PAIR's close over a log not read: the close lands; its words omit the count
    X.calls.failRead = null;
    const pr = await X.ge.sendToAgent({ from: ME, to: OTHER, text: 'hello', wake: false, create: true });
    const pg = (pr && pr.group && pr.group.id) || null;
    await X.ge.post({ group: g2, from: ME, text: 'more side news' });   // the pair's log leaves memory
    X.calls.failRead = pg;
    let ended = null; try { await X.ge.onConversationEnded(OTHER, { why: 'archived' }); ended = 'ok'; } catch (e) { ended = 'threw: ' + (e.code || e.message); }
    const closed = pg ? X.st.readTail('groups', pg, { limit: 20 }).find((r) => r && r.raw && r.raw.kind === 'closed') : null;
    out.pair = { pg: !!pg, ended, closed: !!closed, lost: closed ? closed.raw.lost : null, text: closed ? String(closed.text || '') : null };
    X.calls.failRead = null; X.st.close();
    return out;
  };
  const x = await scene(GE);
  const WAIT = /its group's messages could not be read just now — it waits and is asked again/;
  ok(x.unread.every((u) => u === null) && x.listReads === 1, `⑫ (3) the unread count of a group not read is «not counted» (${x.unread.join(', ')}) — and asked of the log ONCE for six lists (${x.listReads}), three while it is read and three after it failed, never once a list`, x);
  ok(Array.isArray(x.strip) && x.strip.includes(x.g2) && !x.strip.includes(x.gid), `⑫ the pending strip lists the readable group and NOTHING for the one not read (${JSON.stringify(x.strip)})`, x);
  ok(typeof x.trailer === 'string' && /^\(1 group\(s\) whose messages could not be read just now — "long" /.test(x.trailer) && /asked again on your next turn\)$/.test(x.trailer.trim()) && !/vibespace-msg read/.test(x.trailer) && !x.marks.includes(x.gid), `⑫ (7) the report's trailer says the group could not be read (${x.trailer}) — never «with new messages: read them»; no marker moves for it`, x);
  ok(x.wake.ok === false && x.wake.reason === 'the group\'s messages could not be read' && x.wake.sent === 0, `⑫ the wake over a log not read is NOT sent («${x.wake.reason}», ${x.wake.sent} sends)`, x);
  ok(x.owedPast && x.owedPast.held === true && WAIT.test(String(x.owedPast.wait)) && x.owedBelow && x.owedBelow.held === true && WAIT.test(String(x.owedBelow.wait)), `⑫ (6) the owed frame over a log not read is HELD on both branches — the marker past the record (owedPastMarker) as below it — never the silent end, never a fall`, x);
  ok(x.settle && x.settle.parked === 1 && x.settle.fell.length === 0 && x.settle.taken === 0, `⑫ r7493 MUST 1: the marker moved past a parked owed wake while the log cannot be read — the entry STAYS parked (${x.settle && x.settle.parked}), no fall said (${x.settle && x.settle.fell.length}), nothing taken`, x);
  ok(x.saidFirst === 1 && x.goodRead && x.saidAgain === 2, `⑫ (4) the journal says a group not read ONCE (${x.saidFirst}) — and AGAIN after it read well and failed again (${x.saidAgain})`, x);
  ok(x.pair.pg && x.pair.ended === 'ok' && x.pair.closed && x.pair.lost === 0 && !/not delivered/.test(x.pair.text), `⑫ a pair's close over a log not read LANDS (its closed record), and its words omit the count it could not read («${x.pair.text}»)`, x);
  // THE REDS, each its own copy
  const red = async (from, to, label) => scene(MB.load('src/server/groups-engine.js', Array.isArray(from) ? from.reduce((src, f, i) => anchored(src, f, to[i], label), ESRC) : anchored(ESRC, from, to, label), label.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)));
  const m3 = await red("    if (notCounted.get(g.id) === (Number(g.lastAt) || 0)) throw ", "    if (false) throw ", 'no not-counted memo');
  ok(m3.listReads >= 2, `RED CONTROL (no «not counted» memo): the log is asked AGAIN by the lists after it failed (${m3.listReads})`, m3);
  const m4 = await red("  const readWell = (gid) => { unreadableSaid.delete(gid); notCounted.delete(gid); };\n", "  const readWell = (gid) => { notCounted.delete(gid); };\n", 'said once for good');
  ok(m4.saidFirst === 1 && m4.saidAgain === 1, `RED CONTROL («said once» never lifted): the second outage is NOT said (${m4.saidAgain})`, m4);
  const m7 = await red("sayUnreadable(g.id, e); notRead.add(g.id); waiting.push(g); continue; }", "sayUnreadable(g.id, e); waiting.push(g); continue; }", 'trailer as new messages');
  ok(typeof m7.trailer === 'string' && /more group\(s\) with new messages — "long" .* vibespace-msg read <group>\)$/.test(m7.trailer.trim()), `RED CONTROL (the trailer not told): «${m7.trailer}» — a read that answers the refusal`, m7);
  const mp = await red("      try { log = fresh ? readLog(g.id) : shownLog(g); } catch (e) { sayUnreadable(g.id, e); unread = true; }", "      log = fresh ? readLog(g.id) : shownLog(g);", 'strip without its catch');
  ok(typeof mp.strip === 'string' && /^threw/.test(mp.strip), `RED CONTROL (the strip's read unguarded): one group not read takes the WHOLE strip (${mp.strip})`, mp);
  const mw = await red("    let logW; try { logW = readLog(gid); } catch (e) { sayUnreadable(gid, e); return { ok: false, reason: 'the group\\'s messages could not be read', refused: 'log-unread', ...(e && e.code === 'ELATE' ? { late: true, cardText: rec.text } : {}), ...early('log-unread') }; }", "    let logW; try { logW = readLog(gid); } catch (e) { logW = []; }", 'wake reads empty');
  ok(mw.wake.reason !== 'the group\'s messages could not be read', `RED CONTROL (the release: a log not read read as empty): the wake answers «${mw.wake.reason}» (${mw.wake.sent} sends) — never that the log could not be read`, mw);
  const ms = await red('if (end && end.held) return false; ', '', 'the settle road takes a held reply for a fall');
  ok(ms.settle && ms.settle.parked === 0 && ms.settle.fell.length === 1 && ms.settle.fell[0] === 'undefined', `RED CONTROL (the settle road before r7493): the parked wake FALLS for good with no reason («${ms.settle && ms.settle.fell[0]}»)`, ms);
  const m6 = await red("    try { j = sendersRide(g, m, e); } catch (err) { sayUnreadable(g.id, err); return { wait: 'its group\\'s messages could not be read just now — it waits and is asked again', held: true }; }", "    try { j = sendersRide(g, m, e); } catch (err) { return null; }", 'owed past read as carried');
  ok(m6.owedPast === null, `RED CONTROL (the marker-past branch read as carried): the owed frame ends SILENTLY (${JSON.stringify(m6.owedPast)})`, m6);
  const mo = await red(["    const read = store.readTail(A, gid, { ...opts, strict: true, raw: false, limit });\n", "  async function readRaw(gid, o) { return typeof store.readTailAsync === 'function' ? store.readTailAsync(A, gid, o) :"], ["    const read = store.readTail(A, gid, { ...opts, limit });\n", "  async function readRaw(gid, o) { return true ? { records: store.readTail(A, gid, { limit: o.limit }), whole: true } :"], 'the lenient folded read');
  ok(mo.owedBelow && !mo.owedBelow.held && typeof mo.owedBelow.fall === 'string', `RED CONTROL (the release's lenient read): the owed frame FALLS over a log it never read («${mo.owedBelow && mo.owedBelow.fall}»)`, mo);
  const ml = await red(["let lost = 0; if (waitsFor(g)) try { lost = readLog(g.id)", "; } catch (e) { sayUnreadable(g.id, e); lost = 0; }"], ["let lost = 0; if (waitsFor(g)) { lost = readLog(g.id)", "; }"], 'close count unguarded');
  ok(!(ml.pair.ended === 'ok' && ml.pair.closed), `RED CONTROL (the close's count unguarded): the conversation's end over a log not read is LOST (${ml.pair.ended}; closed record ${ml.pair.closed})`, ml);
}

{
  // r7390 (5) — the group window after a FAILED FIRST PAGE (no DOM here: read off the source; the coordinator's second walk pictures it)
  const CW5 = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf8'), CSS5 = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
  const pins5 = (src) => /list\.appendChild\(again\);\n\s+firstFailed = true;\n\s+if \(group\) \{ drawBar\(\); drawFootOnce\(\); \}[^\n]*\n\s+else knowGroup\(\);/.test(src)
    && /if \(firstFailed && g && !group\) \{ group = g; drawBar\(\); drawFootOnce\(\); \}/.test(src)
    && /if \(!group\) \{ if \(g\) group = g; return; \}\n\s+if \(firstFailed\) \{[\s\S]{0,700}?reread\(\);\n\s+return;\n\s+\}/.test(src)
    && /function drawFootOnce\(\) \{ const st = group && group\.archivedAt \? 'archived' : 'open'; if \(footState === st && foot\.firstChild\) return;/.test(src)
    && !/async function render\(\) \{[\s\S]*?markRead\(\);/.exec(src)[0].includes('drawFoot();')
    && /return;\n\s+\}\n\s+firstFailed = false;[^\n]*\n\s+if \(r\.error \|\| !group\) \{/.test(src) && !/firstFailed = false;\n\s+const r = await loadPage\(\{\}\);/.test(src)
    && /async function knowGroup\(\) \{\n\s+if \(groupAsked \|\| group\) return;\n\s+groupAsked = true;/.test(src);
  ok(pins5(CW5) && /^\.chanwin-retry \{[^}]*border-radius: 999px[^}]*\}/m.test(CSS5),
    '⑫ (5) the group window after a failed first page: ONE ask of the list route names the group (r7492); a broadcast never draws under «could not be read» (this group\'s messages ask the page again, one re-read at a time); the foot drawn ONCE for a state — what a person typed is kept (r7493 MUST 2); the failed state ends only at a landed page (r7493 (b)); the Retry has its own style');
  ok(!pins5(CW5.replace('    drawBar();\n    drawFootOnce();\n', '    drawBar();\n    drawFoot();\n')), 'RED CONTROL (MUST 2: a page that lands redraws the foot from nothing — the typed words gone): the pin above is RED');
  ok(!pins5(CW5.replace(/    const r = await loadPage\(\{\}\);\n/, '    firstFailed = false;\n    const r = await loadPage({});\n')), 'RED CONTROL ((b): the failed state ended before the page landed): the pin above is RED');
}

for (const r of copiesCensus(MB.files, MB.dir, REPO, { minCopies: 12, label: 'B-5ab4 unit 2c + its cure + the chain\'s last ' })) ok(r.pass, r.name, r.pass ? undefined : r.detail);
report();
