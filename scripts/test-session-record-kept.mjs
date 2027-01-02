#!/usr/bin/env node
// A CONVERSATION's RECORD IS READ FROM THE DISK ONCE (B-54e3, the hub that stood still with its disk; 主开发 r15710, S1): the one door of
// data/session-meta/<sock>.json (src/server/session-stdout.js) keeps in memory the text the disk is known to have, so «read, change one
// field, write» makes no synchronous call on that folder — each was a hold of the whole hub while the storage stalled. The REAL door over
// scratch folders and made-up conversations, driven by the hub's REAL writers of one field; every red a patched copy of the door.
//   ① a restart: a record the hub before left is read once, off the loop; five real writers then make NO call on the folder and their
//     changes are all on disk — RED: the kept copy not asked (each writer reads again) · RED: a landed write not kept (an OLDER copy is
//     answered: a rename is lost) · RED: the off-loop door reads again
//   ② a new conversation: one look before its first write (the record, the folder's list), none after — RED; the same where the folder was missing — RED
//   ③ a deleted record is answered by nobody: in the turn it is asked, once it is gone, and after a removal the storage refused — RED each; the memory figure falls with it
//   ④ a `sync` write (its caller renames the file next): the record is «not there» after the rename — RED: it is answered from memory
//   ⑤ a record that could not be read, or is torn, is never kept; it is from its lift on (a read here, or its helper's) — RED each
//   ⑥ a reader that changes what it was handed changes no other reader's — RED: one object for all
//   ⑦ a storage that answers no read: a patch of a kept record lands at once — RED; another live conversation's record is refused and
//     never tried again — RED each; an owed change is written from memory, at a stop and at its own pace before one — RED each
//   ⑧ WHO ELSE WRITES THESE FILES: every product file that names the folder, and every change made there on a path this suite can see —
//     a new one is red. IT WALKS server.js, src/ and data/bin. IT SEES a path by META_DIR, metaDir, the folder's quoted name, or a name
//     given from a join with one of them, to the end of that name's block. IT DOES NOT SEE a path handed in as an argument, one built in
//     another way, or a script outside those roots (scripts/, deploy/, install.sh)
//   ⑨ writes that cross (主开发 r15936): the first of two lands while the second waits — RED (the order swapped); a write that fails over
//     an older kept text — RED; a lift with changes waiting — RED; a read off the loop begun before an owed change was written — RED; a
//     `sync` write whose answer comes after its caller's rename — RED; one that fails: the pending copy answers, its next try is kept — RED
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const KEEP = setInterval(() => { }, 1 << 30);   // the door's own timers never hold a process
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFact = async (pred, what, ms = 15000) => { const end = Date.now() + ms; let v = await pred(); while (!v && Date.now() < end) { await sleep(10); v = await pred(); } if (!v) console.log(`  · HARNESS: ${what} did not come within ${ms} ms`); return !!v; };
const ROOT = scratch('session-record-kept');

// ── EVERY CALL ON THE RECORDS' FOLDER, counted while a scene acts: each synchronous one by name, each read off the loop. PLACED: a
//    record whose reads are refused (EIO), one whose off-loop reads never answer (a stalled storage), one whose removal is refused
const SEEN = { dir: null, sync: [], off: 0 }, REFUSED = new Set(), STALLED = new Set(), KEPT_BY_DISK = new Set(), LATE = new Map();   // LATE: the file's next read off the loop answers when the scene says
const inFolder = (p) => typeof p === 'string' && SEEN.dir !== null && (p === SEEN.dir || path.dirname(p) === SEEN.dir);
const placed = (code) => Object.assign(new Error(`${code}: the suite's placed refusal`), { code });
for (const name of Object.keys(fs).filter((k) => k.endsWith('Sync') && typeof fs[k] === 'function')) {
  const real = fs[name];
  fs[name] = Object.assign(function (p, ...a) {
    if (inFolder(p)) SEEN.sync.push(name);
    if (name === 'readFileSync' && REFUSED.has(p)) throw placed('EIO');
    if (name === 'unlinkSync' && KEPT_BY_DISK.has(p)) throw placed('EBUSY');
    return real.call(this, p, ...a);
  }, real);
}
const realRead = fs.promises.readFile;
fs.promises.readFile = function (p, ...a) {
  if (inFolder(p)) SEEN.off++;
  if (LATE.has(p)) { const answer = LATE.get(p); LATE.delete(p); return answer; }
  if (STALLED.has(p)) return new Promise(() => { });
  if (REFUSED.has(p)) return Promise.reject(placed('EIO'));
  return realRead.call(fs.promises, p, ...a);
};
const counted = async (h, act) => { SEEN.dir = h.META; SEEN.sync = []; SEEN.off = 0; try { await act(); } finally { SEEN.dir = null; } return { sync: SEEN.sync, off: SEEN.off }; };
const reads = (c) => c.sync.filter((n) => n === 'readFileSync' || n === 'readdirSync').length;

const DOOR = 'src/server/session-stdout.js', M = mutantCopies('session-record-kept', REPO), doorSrc = fs.readFileSync(path.join(REPO, DOOR), 'utf8');
const REAL = require(path.join(REPO, DOOR));
const red = (from, to, tag) => M.load(DOOR, anchored(doorSrc, from, to, tag), tag);
const SMV = require(path.join(REPO, 'src/server/session-meta-verdict.js')), HOLD = require(path.join(REPO, 'src/store-read-hold.js'));
const SW = require(path.join(REPO, 'src/store-writer.js')).storeWriter();
// (B-574d, row 5) the delete goes off the loop, through the store writer's removal door: the placed refusal stands there too
const realRemoveAfter = SW.removeAfter; SW.removeAfter = (f, ...a) => (KEPT_BY_DISK.has(f) ? Promise.resolve({ removed: false, why: 'EBUSY' }) : realRemoveAfter.call(SW, f, ...a));

/** a scene in which the store writer's word on `file` waits for the scene: the write is on disk, its answer not told yet */
const answersHeld = (file) => { const real = SW.dirty, told = []; SW.dirty = (f, o) => real(f, f === file && o && o.onWritten ? { ...o, onWritten: (...a) => { told.push(() => o.onWritten(...a)); } } : o); return { told, back() { SW.dirty = real; } }; };
/** `file` made a folder: a rename over it fails, whoever runs this suite */
const blocked = (file) => { fs.rmSync(file, { force: true }); fs.mkdirSync(file); return () => fs.rmdirSync(file); };
/** one hub over its own folder. `left`: a record as the hub before it left it on disk */
let nth = 0;
const RECORD = (id) => ({ webuiSessionId: id, name: 'as it was', cwd: '/made/up/folder', accountId: 'acct-made-up', groups: ['g-made-up'] });
const hubOf = (mod, { clock = null, notices = null } = {}) => {
  const n = ++nth, dir = path.join(ROOT, 'hub-' + n), META = path.join(dir, 'session-meta'), BUF = path.join(dir, 'session-buffers'), active = new Map();
  fs.mkdirSync(META, { recursive: true }); fs.mkdirSync(BUF, { recursive: true });
  const SS = mod.create({ rootDir: dir, BUFFERS_DIR: BUF, META_DIR: META, activeSessions: active, engine: {}, getHosts: () => null, ...(clock ? { patchClock: clock } : {}), ...(notices ? { serverNotice: (key) => { notices.push(key); return 1; } } : {}) });
  const sock = `cw-${n}-kept`, id = `sess-${n}-kept`, file = path.join(META, sock + '.json');
  return { SS, META, active, sock, id, file,
    left: (over = {}) => fs.writeFileSync(file, JSON.stringify({ ...RECORD(id), ...over })),
    live: () => { const s = { sockName: sock, name: 'as it was', cwd: '/made/up/folder', backend: 'claude', mode: 'chat', createdAt: 1 }; active.set(id, s); return s; },
    onDisk: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } },
    land: () => SW.flushSync([file]) };
};

// ── THE HUB's REAL WRITERS OF ONE FIELD («read the record, change a field, write it»), each let land before the next
const OPS = require(path.join(REPO, 'src/server/conversation-ops.js')), ASK = require(path.join(REPO, 'src/server/model-ask.js'));
const PIN = require(path.join(REPO, 'src/pool-pin-record.js')), TOUCH = require(path.join(REPO, 'src/server/channel-touches.js'));
const writersOver = async (h) => {
  const s = h.live(), { readSessionMeta, writeSessionMeta } = h.SS;
  const witness = TOUCH.create({ sessions: () => h.active, metaStore: () => h.SS, persistDelayMs: 0 });
  const WRITERS = [
    ['a rename', () => { OPS.renameSession({ activeSessions: h.active, setCustomName() { }, readSessionMeta, writeSessionMeta, broadcastActiveSessions() { }, getSessionKey: () => 'claude:' + h.id }, { webuiId: h.id, name: 'renamed' }); }],
    ['the model its program runs', () => { ASK.noteCliModel(s, 'made-up-model-2', { readSessionMeta, writeSessionMeta }); }],
    ['the pool\'s member', () => { PIN.writeBack({ readSessionMeta, writeSessionMeta }, h.sock)({ member: 'acct-made-up-b' }); }],
    ['a channel an agent read', async () => { const before = h.SS.metaSeqOf(h.sock); witness.recordMany(h.id, [{ op: 'read', adapterId: 'made-up-adapter', convId: 'made-up-conv', title: 'a made-up conversation' }], { cause: 'agent' }); await waitFact(() => h.SS.metaSeqOf(h.sock) > before, 'the channel witness\'s write'); }],
    ['a patch', async () => { await h.SS.patchSessionMeta(h.sock, { apiKeySource: 'made-up' }); }],
  ];
  const rows = [];
  for (const [what, act] of WRITERS) { const c = await counted(h, act); h.land(); rows.push({ what, calls: c.sync, off: c.off, landed: h.SS.owedMeta(h.sock) === undefined }); }
  return rows;
};
const allThere = (d) => !!(d && d.name === 'renamed' && d.cliModel === 'made-up-model-2' && d.poolPin && d.poolPin.member === 'acct-made-up-b' && Array.isArray(d.channelTouches) && d.channelTouches.length === 1 && d.apiKeySource === 'made-up'
  && d.accountId === 'acct-made-up' && Array.isArray(d.groups) && d.groups[0] === 'g-made-up');
const said = (rows) => rows.map((r) => `${r.what} ${r.calls.length}`).join(' · ');

console.log('① a restart: the record the hub before left is read once, off the loop — then five real writers make no call on its folder');
{
  const h = hubOf(REAL); h.left();
  const first = await counted(h, async () => { h.first = await h.SS.readSessionMetaOff(h.sock); });
  ok(first.off === 1 && first.sync.length === 0 && h.first.m.name === 'as it was', `its one read: off the loop (${first.off} read there, ${first.sync.length} synchronous call)`, first);
  const again = await counted(h, async () => { h.again = await h.SS.readSessionMetaOff(h.sock); });
  ok(again.off === 0 && again.sync.length === 0 && h.again.m.name === 'as it was', 'the off-loop door asked again: no read', again);
  const rows = await writersOver(h);
  ok(rows.every((r) => r.calls.length === 0 && r.off === 0 && r.landed), `each writer's synchronous calls on the folder: ${said(rows)}; each write landed`, rows);
  ok(allThere(h.onDisk()), 'the record on disk holds all five changes and what no writer named (its account, its groups)', h.onDisk());

  const r1 = hubOf(red('  if (keptMeta.has(fp)) return JSON.parse(keptMeta.get(fp));   // r15710: the disk is asked', '  // (the release: every read asks the disk)   // the disk is asked', 'kept-not-asked')); r1.left();
  await r1.SS.readSessionMetaOff(r1.sock);
  const rowsR1 = await writersOver(r1);
  ok(rowsR1.slice(0, 4).every((r) => r.calls.includes('readFileSync')), `RED (the kept copy not asked): ${said(rowsR1)} — each of the four reads the file on the loop again`, rowsR1);

  const r2 = hubOf(red('  if (ok && !leavingMeta.has(fp)) keepMeta(fp, t);   // r15710: it landed', '  // (a landed write not kept)', 'landing-not-kept')); r2.left();
  await r2.SS.readSessionMetaOff(r2.sock); await writersOver(r2);
  const d2 = r2.onDisk();
  ok(!!d2 && d2.name === 'as it was' && d2.apiKeySource === 'made-up', `RED (a landed write not kept): the next writer builds on the OLDER copy — the rename is lost (on disk «${d2 && d2.name}»)`, d2);

  const r3 = hubOf(red('    if (keptMeta.has(fp)) return { m: JSON.parse(keptMeta.get(fp)), seq };   // r15710', '', 'off-loop-reads-again')); r3.left();
  await r3.SS.readSessionMetaOff(r3.sock);
  const c3 = await counted(r3, () => r3.SS.readSessionMetaOff(r3.sock));
  ok(c3.off === 1, `RED (the off-loop door): ${c3.off} read again of a record in memory`, c3);
}

console.log('② a new conversation: one look before its first write, none after');
{
  const scene = async (mod, gone = false) => {
    const h = hubOf(mod); if (gone) { await sleep(50); fs.rmSync(h.META, { recursive: true, force: true }); }   // the hub's start made the folder; gone since
    const missing = !fs.existsSync(h.META);
    const first = await counted(h, () => { h.SS.writeSessionMeta(h.sock, RECORD(h.id)); });
    const next = await counted(h, () => { PIN.writeBack(h.SS, h.sock)({ member: 'acct-made-up-b' }); });
    h.land();
    return { missing, first: reads(first), next: next.sync.length, disk: h.onDisk() };
  };
  const g = await scene(REAL), r = await scene(red('knownMeta.add(fp); pendingMeta.delete(fp); keepMeta(fp, text);', 'knownMeta.add(fp); pendingMeta.delete(fp);', 'first-not-kept'));
  ok(g.first === 2 && g.next === 0 && !!g.disk && g.disk.name === 'as it was' && !!g.disk.poolPin, `its first write: ${g.first} looks (the record, the folder's list); the change after it: ${g.next} synchronous calls`, g);
  ok(r.next === 1, `RED (the first record not kept): the change after it reads the file on the loop (${r.next})`, r);
  // (B-574d, row 5) its folder was missing: the store writer's thread made it, and nobody renames that record
  const f = await scene(REAL, true), rF = await scene(red('if (!noFolder) leavingMeta.add(fp);', 'leavingMeta.add(fp);', 'made-folder-not-kept'), true);
  ok(f.missing && f.next === 0 && !!f.disk && f.disk.name === 'as it was' && !!f.disk.poolPin, `a first write that met no folder: on disk, in memory too — the change after it makes ${f.next} synchronous calls`, f);
  ok(rF.missing && !!rF.disk && rF.next === 1, `RED (taken for a \`sync\` write, whose caller renames the file): the change after it reads the file on the loop (${rF.next})`, rF);
}

console.log('③ a deleted record is answered by nobody; the memory figure falls with it');
{
  const scene = async (mod, stuck) => {
    const h = hubOf(mod); h.left(); h.SS.readSessionMeta(h.sock);
    const held = h.SS.keptMetaCensus(), chars = fs.readFileSync(h.file, 'utf8').length;
    if (stuck) KEPT_BY_DISK.add(h.file);
    const going = h.SS.deleteSessionMeta(h.sock), asked = h.SS.readSessionMeta(h.sock).name || null;   // off the loop: asked here, «not there» from this turn on
    await going;
    const during = h.SS.readSessionMeta(h.sock).name || null;   // (refused: the disk still has it)
    if (stuck) { KEPT_BY_DISK.delete(h.file); fs.unlinkSync(h.file); }
    return { held: held.count, bytes: held.bytes, chars, asked, during, after: h.SS.readSessionMeta(h.sock).name || null, left: h.SS.keptMetaCensus().count, onDisk: fs.existsSync(h.file) };
  };
  const g = await scene(REAL, false), s = await scene(REAL, true);
  ok(g.held === 1 && g.bytes === g.chars && g.asked === null && g.after === null && g.left === 0 && !g.onDisk, `one record in memory, ${g.bytes} characters (its file's ${g.chars}); deleted: ${g.left} in memory, «not there» to a reader`, g);
  ok(s.asked === null && s.during === 'as it was' && s.after === null && s.left === 0, 'a removal the storage refused: read from the disk while it stands there, never kept — gone from the disk, gone to a reader', s);
  const r1 = await scene(red('pendingMeta.delete(fp); keptMeta.delete(fp); knownMeta.delete(fp);', 'pendingMeta.delete(fp); knownMeta.delete(fp);', 'delete-keeps'), false);
  ok(r1.after === 'as it was' && !r1.onDisk, `RED (the delete leaves it in memory): the removed record is answered («${r1.after}»)`, r1);
  const r2 = await scene(red(" || _metaTombstones.has(path.basename(fp, '.json'))) return;", ') return;', 'deleted-kept-again'), true);
  ok(r2.after === 'as it was' && !r2.onDisk, `RED (a deleted record kept at its next read): answered after its file is gone («${r2.after}»)`, r2);
}

console.log('④ a `sync` write: its caller renames the file next — the record is not here to answer');
{
  const scene = (mod) => {
    const h = hubOf(mod); h.left(); h.SS.readSessionMeta(h.sock);
    h.SS.writeSessionMeta(h.sock, { ...h.SS.readSessionMeta(h.sock), orphanedAt: 1 }, { sync: true });
    fs.renameSync(h.file, h.file + '.orphan');
    let orphan = null; try { orphan = JSON.parse(fs.readFileSync(h.file + '.orphan', 'utf8')); } catch { }
    return { answer: h.SS.readSessionMeta(h.sock).name || null, orphan: orphan && orphan.orphanedAt };
  };
  const g = scene(REAL), r = scene(red("knownMeta.add(fp); keptMeta.delete(fp);   // r15710: its caller renames", "knownMeta.add(fp);   // its caller renames", 'sync-kept'));
  ok(g.orphan === 1 && g.answer === null, 'the retire of a dead remote conversation (the write, the rename): its record is on disk as the orphan and «not there» to a reader', g);
  ok(r.orphan === 1 && r.answer === 'as it was', `RED (kept over the rename): the renamed record is still answered («${r.answer}»)`, r);
}

console.log('⑤ a record that could not be read, or is torn, is never kept — from its lift on it is');
{
  const scene = async (mod, byHelper) => {
    const h = hubOf(mod); h.left(); REFUSED.add(h.file);
    const unread = SMV.isUnread(h.SS.readSessionMeta(h.sock)), held = h.SS.keptMetaCensus().count;
    REFUSED.delete(h.file);
    if (byHelper) await waitFact(() => HOLD.readAgainOf(h.sock + '.json'), 'the helper\'s read again'); else h.SS.readSessionMeta(h.sock);
    const marked = SMV.isMarked(h.sock);   // (the lift came: what is counted next is a read of a whole record)
    let got = null; const next = await counted(h, () => { got = h.SS.readSessionMeta(h.sock); });
    return { unread, held, marked, name: got.name, next: next.sync.length };
  };
  const g = await scene(REAL, false), gH = await scene(REAL, true);
  ok(g.unread && g.held === 0 && !g.marked && g.name === 'as it was' && g.next === 0, `a refused read: unread, ${g.held} in memory; read here again it lifts, and the next reader makes ${g.next} calls`, g);
  ok(gH.unread && gH.held === 0 && !gH.marked && gH.name === 'as it was' && gH.next === 0, `lifted by its helper's read off the loop: the next reader makes ${gH.next} calls`, gH);
  const r = await scene(red('  keepMeta(fp, text);\n  if (value && value.webuiSessionId)', '  if (value && value.webuiSessionId)', 'lift-not-kept'), false);
  const rH = await scene(red('liftMeta(sockName, value, value ? JSON.stringify(value) : undefined); } });', 'liftMeta(sockName, value); } });', 'helper-lift-not-kept'), true);
  ok(!r.marked && !rH.marked && r.next === 1 && rH.next === 1, `RED (a lift not kept, here and by the helper): lifted, and the next reader reads the file on the loop (${r.next}, ${rH.next})`, { r, rH });
  const t = hubOf(REAL); fs.writeFileSync(t.file, JSON.stringify(RECORD(t.id)).slice(0, 40));
  const torn = t.SS.readSessionMeta(t.sock);
  ok(SMV.isUnread(torn) && t.SS.keptMetaCensus().count === 0, 'torn bytes: unread, none in memory');
}

console.log('⑥ a reader that changes what it was handed changes no other reader\'s');
{
  const scene = async (mod) => {
    const h = hubOf(mod); h.left();
    h.SS.readSessionMeta(h.sock);   // (kept from here on)
    const mine = h.SS.readSessionMeta(h.sock); mine.name = 'a reader\'s own change'; mine.groups.push('g-a-reader');
    const next = h.SS.readSessionMeta(h.sock), off = (await h.SS.readSessionMetaOff(h.sock)).m;
    return { next: next.name, groups: next.groups.length, off: off.name };
  };
  const g = await scene(REAL);
  ok(g.next === 'as it was' && g.groups === 1 && g.off === 'as it was', 'each reader its own copy, on both doors', g);
  const r = await scene(red('  if (keptMeta.has(fp)) return JSON.parse(keptMeta.get(fp));   // r15710: the disk is asked', '  if (keptMeta.has(fp)) { const o = (readSessionMeta.one = readSessionMeta.one || new Map()); if (!o.has(fp)) o.set(fp, JSON.parse(keptMeta.get(fp))); return o.get(fp); }   // the disk is asked', 'one-object'));
  ok(r.next === 'a reader\'s own change' && r.groups === 2, `RED (one object for all): the next reader is handed «${r.next}»`, r);
}

console.log('⑦ a storage that answers no read: a patch, a refusal, a stop');
{
  const CLOCK = { linkMs: 300, againMs: [600000], tellAgainMs: 600000 }, CLOCK_TRY = { linkMs: 300, againMs: [20], tellAgainMs: 600000 };
  const patched = async (mod) => {
    const h = hubOf(mod, { clock: CLOCK }); h.left(); h.live(); h.SS.readSessionMeta(h.sock); STALLED.add(h.file);
    const answer = await h.SS.patchSessionMeta(h.sock, { autoResume: false }, { owner: h.id });
    h.land(); return { answer, disk: (h.onDisk() || {}).autoResume };
  };
  const g = await patched(REAL), r = await patched(red('if (kept !== undefined) {   // r15710: the record is in memory', 'if (false) {   // the record is in memory', 'patch-reads'));
  ok(g.answer === true && g.disk === false, 'automatic continue OFF while no read answers: written at once from memory, on disk', g);
  ok(r.answer === false, `RED (a patch reads the file): it answers ${r.answer} at its bound`, r);

  // another live conversation owns the record: refused, never written, and never tried again (nobody is told that it is «not saved yet»)
  const refused = async (mod) => {
    const notices = [], h = hubOf(mod, { clock: CLOCK_TRY, notices }), other = 'sess-another-kept';
    h.left({ webuiSessionId: other }); h.live(); h.active.set(other, { sockName: h.sock, name: 'the other' }); h.SS.readSessionMeta(h.sock);
    const answer = await h.SS.patchSessionMeta(h.sock, { autoResume: false }, { owner: h.id });
    h.land(); return { notices, answer, disk: (h.onDisk() || {}).autoResume };
  };
  const o = await refused(REAL);
  const rW = await refused(red('if (Object.keys(m).length && mine(m)) return', 'if (Object.keys(m).length) return', 'another-s-record'));
  const rT = await refused(red("    if (tok) tok.never = true;   // (r3749: nobody's or another's — never lands by trying again)", '', 'tried-again'));
  await waitFact(() => rT.notices.length > 0, 'the red\'s word at its tries\' end');
  ok(o.answer === false && o.disk === undefined && o.notices.length === 0, 'another live conversation\'s record: refused, unchanged, no try of its own', o);
  ok(rW.answer === true && rW.disk === false, `RED (the owner not asked): the other's record is written over (${rW.disk})`, rW);
  ok(rT.notices.length === 1, `RED (tried again): a change that can never land is tried, and the person told it is «not saved yet» (${rT.notices.length})`, rT);

  // a change owed since before the record was in memory: the stop writes it with no read
  const stop = async (mod) => {
    const h = hubOf(mod, { clock: CLOCK }); h.left(); h.live(); STALLED.add(h.file);
    const dropped = await h.SS.patchSessionMeta(h.sock, { autoResume: false }, { owner: h.id });
    h.SS.readSessionMeta(h.sock);   // a reader of the hub, answered
    const c = await counted(h, () => { h.land(); });
    return { dropped, reads: reads(c), disk: (h.onDisk() || {}).autoResume };
  };
  const s = await stop(REAL), rS = await stop(red('  else if (keptMeta.has(fp)) base = JSON.parse(keptMeta.get(fp));   // r15710', '  // (not from memory)   //', 'stop-reads'));
  ok(s.dropped === false && s.reads === 0 && s.disk === false, `an owed OFF at the stop's flush: written from memory (${s.reads} reads)`, s);
  ok(rS.dropped === false && rS.reads === 1, `RED (the stop reads the record): ${rS.reads} synchronous read in the flush`, rS);

  // …and with no stop: the owed change lands at the writer's own pace, once any reader has brought the record into memory
  const paced = async (mod, ms) => {
    const h = hubOf(mod, { clock: CLOCK }); h.left(); h.live(); STALLED.add(h.file);
    const dropped = await h.SS.patchSessionMeta(h.sock, { autoResume: false }, { owner: h.id });
    h.SS.readSessionMeta(h.sock);
    const off = () => (h.onDisk() || {}).autoResume === false, end = Date.now() + ms;
    while (!off() && Date.now() < end) await sleep(20);
    return { dropped, landed: off(), name: (h.onDisk() || {}).name };
  };
  const pc = await paced(REAL, 15000), rP = await paced(red('  else if (keptMeta.has(fp)) base = JSON.parse(keptMeta.get(fp));   // r15710', '  // (not from memory)   //', 'paced-waits-for-the-stop'), 700);
  ok(pc.dropped === false && pc.landed && pc.name === 'as it was', 'an owed OFF before any stop: written from memory at the writer\'s own pace, nothing else of the record changed', pc);
  ok(rP.dropped === false && !rP.landed, 'RED (not from memory): it waits for the stop', rP);

  // «IS IT STILL ON ITS WAY» (`waits`, row B-8656: a browser that goes along waits for a slow disk, and stays where the disk refuses): a write that is queued, a read that is not answered, a write that failed
  const heldBack = (file) => { const { dirty, durable } = SW, owed = []; SW.dirty = (f, o) => (f === file ? void owed.push(o) : dirty(f, o)); SW.durable = (f, ...a) => (f === file ? new Promise(() => { }) : durable(f, ...a)); return () => { SW.dirty = dirty; SW.durable = durable; SW.dirty(file, owed.pop()); }; };
  const STEP = { browserWent: [{ key: 'bk-00000001', from: 'made-up-a', to: 'made-up-b', at: 5 }] }, onTheWay = async (mod) => {
    const q1 = hubOf(mod, { clock: CLOCK }), word = (h) => h.SS.patchSessionMeta.waits(h.sock), step = (h) => h.SS.patchSessionMeta(h.sock, STEP, { owner: h.id, durable: true }), out = {};
    q1.left(); q1.live(); q1.SS.readSessionMeta(q1.sock); out.before = word(q1); const go = heldBack(q1.file); out.queued = [await step(q1), word(q1)]; go(); q1.land(); out.landed = [word(q1), ((q1.onDisk() || {}).browserWent || []).length];
    const r1 = hubOf(mod, { clock: CLOCK }); r1.left(); r1.live(); STALLED.add(r1.file); out.unread = [await step(r1), word(r1)]; r1.SS.readSessionMeta(r1.sock); out.read = word(r1);
    const f1 = hubOf(mod, { clock: CLOCK }); f1.left(); f1.live(); f1.SS.readSessionMeta(f1.sock); const free = blocked(f1.file), ok1 = await step(f1); out.said = await waitFact(() => (SW.whyNotDurable(f1.file) || {}).why === 'failed', 'the disk\'s refusal'); out.refused = [ok1, word(f1)]; free(); f1.land(); return out;
  };
  const w1 = await onTheWay(REAL), rN = await onTheWay(red("return !(why && why.why === 'failed');", 'return true;', 'refused-is-slow')), rU = await onTheWay(red('  if (!pendingMeta.has(fp)) return stalledMeta.has(fp) && !keptMeta.has(fp);', '  if (!pendingMeta.has(fp)) return stalledMeta.has(fp);', 'read-long-ago'));
  ok(w1.before === false && w1.queued.join() === 'false,true' && w1.landed.join() === 'false,1' && w1.unread.join() === 'false,true' && w1.read === false && w1.said && w1.refused.join() === 'false,false', 'a change of the record that its bound gave up on: still on its way while its write is queued and while its read is not answered, over as it lands, and no longer where the disk refused it', w1);
  ok(rN.said && rN.refused[1] === true && rU.landed[0] === true, 'RED (a refusal is taken for a slow disk; a read that was over long ago counts): whoever waits for it waits for good', { rN, rU });
}

console.log('⑧ WHO ELSE WRITES THESE FILES — every product file that names the folder, and every change it makes there');
{
  // a file that names the folder → what it does there. A NEW file is red: does it change a live record behind the door?
  const NAMES_IT = {
    'server.js': 'hands the folder to its readers and to the door',
    'src/server/session-stdout.js': 'THE DOOR — the one writer',
    'src/server/boot-restore.js': 'renames a record it just wrote `sync`; the `.stopped` / `.orphan` copies are its own',
    'src/server/home-rename.js': 'rewrites the records at a start, before the door is made',
    'src/incident.js': 'copies records out, for a report',
    'src/accounts.js': 'looks whether a record is there', 'src/first-open.js': 'looks whether the folder is empty, at the start of a hub that has no record of who may open it', 'src/pool-pin-record.js': 'a record\'s time', 'src/reading-repair.js': 'reads',
    'src/usage-history.js': 'reads', 'src/usage-routes.js': 'reads', 'src/weekly-lanes-unfold.js': 'reads', 'src/server/migrations.js': 'reads, for the repair of the groups\' member lists',
    'src/server/browser-bindings.js': 'reads, in a child', 'src/server/browser-env.js': 'reads', 'src/server/channels-wiring.js': 'reads',
    'src/server/conversation-delete-wiring.js': 'a person deletes a conversation: removes the records of its ends, and one of a window that is no more', 'src/server/conversation-where.js': 'reads, for whose a window is',
    'src/server/chat-attachments.js': 'reads', 'src/server/handed-sweep.js': 'reads', 'src/server/mounts-plugins-wiring.js': 'hands the folder to a reader',
    'src/server/dial-holds.js': 'reads a listed window\'s record and the `.orphan` copies; removes a plain shell\'s `.orphan` once its held program\'s end is paid (a CLI\'s stays for its Resume)',
    'src/lib/sidebar-rail.js': 'a word', 'src/session-schema.js': 'a word', 'src/timed-sync.js': 'a word', 'src/vault.js': 'a word',
  };
  // each change made on a path of the folder: [file, how it begins, how many (null: any), why]
  const CHANGES = [
    ['src/server/session-stdout.js', "dirty(fp, { name: 'session-meta.write'", 5, 'the store writer: metaWritten keeps what landed (a start\'s first record among them, landed before the start)'],
    ['src/server/session-stdout.js', 'renameSynced(tmp, fp, text', 1, 'a first record: kept beside it'],
    ['src/server/session-stdout.js', 'forget(fp', 2, 'the delete; a first record that no road could land'], ['src/server/session-stdout.js', 'removeOffLoop(fp', 1, 'the delete'], ['src/server/session-stdout.js', 'unlink(fp', 1, 'an ended conversation\'s kept tail, a week old: another folder, the same name'],
    ['src/server/boot-restore.js', "renameSync(op, op + '.orphan'", 1, 'a dead remote conversation: right after its `sync` write (④)'],
    ['src/server/boot-restore.js', 'keepCopy(', null, 'the `.stopped` copy'], ['src/server/boot-restore.js', "dirty(file, { name: 'kept-copy.write'", 1, 'the `.stopped` copy'],
    ['src/server/boot-restore.js', 'forget(file', null, 'the `.stopped` copy'], ['src/server/boot-restore.js', 'unlink(file, ', 1, 'the `.stopped` copy'],
    ['src/server/boot-restore.js', 'unlink(path.join(META_DIR, f)', 2, 'a `.stopped` and an `.orphan` of a listing'], ['src/server/boot-restore.js', 'unlinkSync(path.join(META_DIR, f)', 1, 'an `.orphan` of a listing'],
    ['src/server/dial-holds.js', 'unlink(path.join(metaDir, f)', 1, 'a plain shell\'s `.orphan`, its held program\'s end on a paired machine paid'],
    ['src/server/conversation-delete-wiring.js', 'rm(path.join(metaDir, x)', 1, 'a deleted conversation\'s `.stopped` or `.orphan`, or the record of a window that lives no more, asked of the live set in the same turn'],
    ['src/incident.js', 'copyFileSync(src, dest', 1, 'out of the folder'],
  ];
  const FOLDER = /\bMETA_DIR\b|\bmetaDir\b|['"/]session-meta['"/]/, CHANGE = /\b(?:rename|renameSync|unlink|unlinkSync|rm|rmSync|writeFile|writeFileSync|copyFile|copyFileSync|appendFile|appendFileSync|truncate|truncateSync|open|openSync|link|linkSync|symlink|symlinkSync|renameSynced|writeJsonAtomic|writeJsonAtomicSync|dirty|keepCopy|forget|removeOffLoop)\(([^()]*(?:\([^()]*\))?[^()]*)/g;
  const codeOf = (text) => text.split('\n').map((l) => (/^\s*(?:\*|\/\*)/.test(l) ? '' : l.replace(/(^|\s)\/\/.*$/, '')));
  // one file's changes on a path of the folder (null: its code does not name it) — asked once a text
  const ofText = new Map();
  const changesOf = (text) => {
    if (ofText.has(text)) return ofText.get(text);
    let out = null;
    const code = FOLDER.test(text) ? codeOf(text) : [];
    if (code.some((l) => FOLDER.test(l))) {
      const paths = [...new Set(code.flatMap((l) => [...l.matchAll(/\b(\w+)\s*=\s*path\.join\((?:this\.)?(?:META_DIR|metaDir)\b/g)].map((m) => m[1])))].map((p) => new RegExp(`\\b${p}\\b`));
      // …and a name given from a join with the folder's quoted name, or from a join with such a name: to the end of its block (the first line further out)
      const named = [], depth = (l) => l.search(/\S/), here = (n, i) => named.some((x) => x.name === n && i >= x.from && i < x.to);
      code.forEach((l, i) => {
        const given = [...l.matchAll(/\b(\w+)\s*=\s*path\.join\((?:[^()]|\([^()]*\))*['"]session-meta['"]/g), ...[...l.matchAll(/\b(\w+)\s*=\s*path\.join\((\w+)\b/g)].filter((m) => here(m[2], i))];
        if (!given.length) return;
        let to = i + 1; while (to < code.length && (depth(code[to]) < 0 || depth(code[to]) >= depth(l))) to++;
        for (const m of given) named.push({ name: m[1], re: new RegExp(`\\b${m[1]}\\b`), from: i, to });
      });
      out = [];
      code.forEach((l, i) => { for (const m of l.matchAll(CHANGE)) { if (/^open/.test(m[0]) && /['"]r['"]/.test(m[1])) continue; if (FOLDER.test(m[1]) || paths.some((p) => p.test(m[1])) || named.some((x) => i >= x.from && i < x.to && x.re.test(m[1]))) out.push({ text: m[0], line: i + 1 }); } });
    }
    ofText.set(text, out); return out;
  };
  const census = (texts) => {
    const names = [], changes = [];
    for (const [rel, text] of texts) { const own = changesOf(text); if (own) { names.push(rel); for (const c of own) changes.push({ rel, ...c }); } }
    const count = CHANGES.map(() => 0), fresh = [];
    for (const c of changes) { const k = CHANGES.findIndex(([rel, head]) => rel === c.rel && c.text.startsWith(head)); if (k < 0) fresh.push(`${c.rel}:${c.line} ${c.text.slice(0, 100)}`); else count[k]++; }
    return { newFiles: names.filter((n) => !NAMES_IT[n]), goneFiles: Object.keys(NAMES_IT).filter((n) => !names.includes(n)), fresh, moved: CHANGES.filter(([, , n], k) => (n === null ? count[k] === 0 : count[k] !== n)).map(([rel, head, n]) => `${rel} «${head}» expected ${n === null ? 'some' : n}, found ${count[CHANGES.findIndex((c) => c[0] === rel && c[1] === head)]}`), changes: changes.length };
  };
  const FILES = ['server.js', ...['src', 'data/bin'].flatMap((d) => fs.readdirSync(path.join(REPO, d), { recursive: true }).map((n) => `${d}/${n}`).filter((rel) => (d === 'src' ? rel.endsWith('.js') : fs.statSync(path.join(REPO, rel)).isFile())))];   // data/bin: the programs beside the hub (the wrappers, the hooks' door, an agent's commands)
  const texts = new Map(FILES.map((rel) => [rel, fs.readFileSync(path.join(REPO, rel), 'utf8')]));
  const c = census(texts);
  ok(c.newFiles.length === 0 && c.goneFiles.length === 0, `${Object.keys(NAMES_IT).length} product files name the folder, each with what it does there${c.newFiles.length ? ` — NEW: ${c.newFiles.join(', ')}` : ''}${c.goneFiles.length ? ` — NO LONGER: ${c.goneFiles.join(', ')}` : ''}; none is a program beside the hub`, c);
  ok(c.fresh.length === 0 && c.moved.length === 0, `${c.changes} changes on a path of it, each named${c.fresh.length ? ` — NEW: ${c.fresh.join(' | ')}` : ''}${c.moved.length ? ` — MOVED: ${c.moved.join(' | ')}` : ''}`, c);
  const plant = (rel, line) => census(new Map([...texts, [rel, `${texts.get(rel) || ''}\n${line}\n`]]));
  const p1 = plant('src/usage-history.js', "    fs.writeFileSync(path.join(this.metaDir, fn), '{}');"), p2 = plant('src/a-new-reader.js', "const dir = path.join(dataDir, 'session-meta');");
  ok(p1.fresh.length === 1 && p1.fresh[0].startsWith('src/usage-history.js') && p2.newFiles.join() === 'src/a-new-reader.js', `RED (a second writer, a new file, planted): ${p1.fresh.join(' | ')} · ${p2.newFiles.join(', ')}`, { p1: p1.fresh, p2: p2.newFiles });
  // a file on the list that gives the folder a name of its own: a write on that name, and on a name given from it; the same name in another function is another folder's
  const RR = 'src/reading-repair.js', named = "  const dir = path.join(dataDir, 'session-meta');\n", inside = census(new Map([...texts, [RR, anchored(texts.get(RR), named, `${named}  fs.writeFileSync(path.join(dir, 'a.json'), '{}');\n  const one = path.join(dir, 'b.json');\n  fs.unlinkSync(one);\n`, 'a write on the folder\'s own name')]]));
  const elsewhere = plant(RR, "function another(root) {\n  const dir = path.join(root, 'another-folder');\n  fs.writeFileSync(path.join(dir, 'a.json'), '{}');\n}");
  ok(inside.fresh.length === 2 && inside.fresh.every((x) => x.startsWith(RR)) && elsewhere.fresh.length === 0, `RED (a file on the list writes by a name it gave the folder, planted): ${inside.fresh.join(' | ')}; the same name for another folder is none`, { inside: inside.fresh, elsewhere: elsewhere.fresh });

  // the two that touch a live record outside the door: one before it is made, one right after its `sync` write
  const srv = codeOf(texts.get('server.js')).join('\n'), before = srv.indexOf('.migrateHomeRename('), made = srv.indexOf("require('./src/server/session-stdout.js').create(");
  const callers = FILES.filter((rel) => texts.get(rel).includes('migrateHomeRename(') && codeOf(texts.get(rel)).some((l) => /\bmigrateHomeRename\(\{ dataDir: /.test(l)));
  ok(before > 0 && made > before && callers.join() === 'server.js', 'the home rename\'s rewrite: one caller, server.js, before the door is made', { before, made, callers });
  const syncs = FILES.filter((rel) => texts.get(rel).includes('writeSessionMeta(')).flatMap((rel) => codeOf(texts.get(rel)).flatMap((l, i, all) => (/\bwriteSessionMeta\(.*\bsync: true\b/.test(l) ? [{ rel, next: all.slice(i + 1, i + 3).join(' ') }] : [])));
  ok(syncs.length === 1 && syncs[0].rel === 'src/server/boot-restore.js' && /renameSync\(op, op \+ '\.orphan'\)/.test(syncs[0].next), 'one caller of a `sync` write, and its rename on the next lines', syncs);
}

console.log('⑨ writes that cross: the newest text is the one answered, and an older one never comes back');
{
  const CLOCK = { linkMs: 300, againMs: [600000], tellAgainMs: 600000 }, pinned = (h) => PIN.writeBack(h.SS, h.sock)({ member: 'acct-made-up-b' });
  // two writes: the first is on disk and told while the second waits
  const two = (mod) => {
    const h = hubOf(mod); h.left(); const rec = h.SS.readSessionMeta(h.sock), a = answersHeld(h.file);
    try { h.SS.writeSessionMeta(h.sock, { ...rec, name: 'the first' }); h.land(); } finally { a.back(); }
    h.SS.writeSessionMeta(h.sock, { ...h.SS.readSessionMeta(h.sock), name: 'the second' });
    const told = a.told.length; for (const tell of a.told) tell();
    const waits = (h.SS.owedMeta(h.sock) || {}).name, read = h.SS.readSessionMeta(h.sock).name;
    pinned(h); h.land();   // the next writer of one field builds on what it is handed
    return { told, waits, read, disk: (h.onDisk() || {}).name };
  };
  const t = two(REAL), rT = two(red('  if (owed !== undefined) return owed;\n  if (keptMeta.has(fp)) return JSON.parse(keptMeta.get(fp));   // r15710: the disk', '  if (keptMeta.has(fp)) return JSON.parse(keptMeta.get(fp));\n  if (owed !== undefined) return owed;   // the disk', 'kept-before-owed'));
  ok(t.told === 1 && t.waits === 'the second' && t.read === 'the second' && t.disk === 'the second', 'the first of two writes lands while the second waits: a reader, and the next writer, get the second', t);
  ok(rT.told === 1 && rT.read === 'the first' && rT.disk === 'the first', `RED (what is kept asked before what waits): the next writer writes «${rT.disk}» over the second`, rT);

  // a write that fails while an older text is kept
  const fails = async (mod) => {
    const h = hubOf(mod); h.left(); const rec = h.SS.readSessionMeta(h.sock), older = h.SS.keptMetaCensus().bytes, free = blocked(h.file);
    h.SS.writeSessionMeta(h.sock, { ...rec, name: 'renamed over a disk that refuses' }); h.land();
    const read = h.SS.readSessionMeta(h.sock).name, kept = h.SS.keptMetaCensus().bytes;
    free(); h.land();
    let next = null; const c = await counted(h, () => { next = h.SS.readSessionMeta(h.sock).name; });
    return { read, olderKept: kept === older, disk: (h.onDisk() || {}).name || null, next, calls: c.sync.length };
  };
  const f = await fails(REAL), rF = await fails(red('if (ok && newest) pendingMeta.delete(fp);', 'if (newest) pendingMeta.delete(fp);', 'failed-forgotten'));
  ok(f.olderKept && f.read === 'renamed over a disk that refuses' && f.disk === f.read && f.next === f.read && f.calls === 0, 'a write the disk refuses: the change is answered from what waits, the older text stands behind it; its next try lands and is kept', f);
  ok(rF.read === 'as it was' && rF.disk === null, `RED (a failed write forgotten): the older text is answered («${rF.read}»), the change is lost`, rF);

  // a record that could not be read, a change made meanwhile, its lift
  const lifts = async (mod) => {
    const h = hubOf(mod); h.left(); REFUSED.add(h.file);
    h.SS.writeSessionMeta(h.sock, { ...h.SS.readSessionMeta(h.sock), name: 'renamed while unread' });
    const waited = SMV.isMarked(h.sock) && h.SS.owedMeta(h.sock) === undefined;
    REFUSED.delete(h.file); const at = h.SS.readSessionMeta(h.sock).name;
    let next = null; const c = await counted(h, () => { next = h.SS.readSessionMeta(h.sock); });
    h.land(); const d = h.onDisk() || {};
    return { waited, at, next: next.name, account: next.accountId, calls: c.sync.length, disk: d.name, diskAccount: d.accountId };
  };
  const l = await lifts(REAL), rL = await lifts(red('  if (w && Object.keys(w).length) writeSessionMeta(sockName, { ...merged }', '  if (false) writeSessionMeta(sockName, { ...merged }', 'lift-drops-what-waited'));
  ok(l.waited && l.at === 'renamed while unread' && l.next === l.at && l.account === 'acct-made-up' && l.calls === 0 && l.disk === l.at && l.diskAccount === 'acct-made-up', `a lift with a change waiting: the next reader gets the merged record with ${l.calls} calls, and so does the disk`, l);
  ok(rL.waited && rL.next === 'as it was', `RED (what waited is not written over the kept text): the next reader gets «${rL.next}»`, rL);

  // a read off the loop begun first; an owed change made from memory and on disk; then the read's older answer
  const crossed = async (mod) => {
    const h = hubOf(mod, { clock: CLOCK }); h.left(); h.live();
    const older = fs.readFileSync(h.file, 'utf8'); let answer = null; LATE.set(h.file, new Promise((r) => { answer = () => r(older); }));
    const probe = h.SS.readSessionMetaOff(h.sock); STALLED.add(h.file);
    const dropped = await h.SS.patchSessionMeta(h.sock, { autoResume: false }, { owner: h.id });
    h.SS.readSessionMeta(h.sock); h.land(); const landed = (h.onDisk() || {}).autoResume;
    answer(); const got = (await probe).m.autoResume, next = h.SS.readSessionMeta(h.sock).autoResume;
    pinned(h); h.land();
    return { dropped, landed, got, next, disk: (h.onDisk() || {}).autoResume };
  };
  const x = await crossed(REAL), rX = await crossed(red('  metaSeq.set(fp, (metaSeq.get(fp) || 0) + 1);   // r15936: a text made HERE', '  // (a text made here is not counted)   //', 'merged-not-counted'));
  ok(x.dropped === false && x.landed === false && x.got === false && x.next === false && x.disk === false, 'a read off the loop that began before an owed OFF was written and answers after it: the OFF stands, in memory and on disk', x);
  ok(rX.landed === false && rX.next === undefined && rX.disk === undefined, 'RED (the merged text not counted as a write): the older text comes back, and the next writer puts it over the OFF', rX);

  // a `sync` write on disk whose answer comes after its caller's rename
  const leaves = (mod) => {
    const h = hubOf(mod); h.left(); const rec = h.SS.readSessionMeta(h.sock), a = answersHeld(h.file);
    try { h.SS.writeSessionMeta(h.sock, { ...rec, orphanedAt: 1 }, { sync: true }); } finally { a.back(); }
    fs.renameSync(h.file, h.file + '.orphan');
    const told = a.told.length, during = h.SS.readSessionMeta(h.sock).orphanedAt; for (const tell of a.told) tell();
    return { told, during, after: h.SS.readSessionMeta(h.sock).name || null, kept: h.SS.keptMetaCensus().count };
  };
  const v = leaves(REAL), rV = leaves(red('  if (ok && !leavingMeta.has(fp)) keepMeta(fp, t);', '  if (ok) keepMeta(fp, t);', 'leaving-kept'));
  ok(v.told === 1 && v.during === 1 && v.after === null && v.kept === 0, 'a `sync` write told after its caller renamed the file: the record is «not there», none in memory', v);
  ok(rV.told === 1 && rV.after === 'as it was' && rV.kept === 1, `RED (its landing kept): a name that is gone is answered for the hub's life («${rV.after}»)`, rV);

  // a `sync` write the disk refuses: what waits answers; its next try lands as a file of its own, and is kept
  const refusedSync = async (mod) => {
    const h = hubOf(mod); h.left(); const rec = h.SS.readSessionMeta(h.sock), free = blocked(h.file);
    h.SS.writeSessionMeta(h.sock, { ...rec, orphanedAt: 1 }, { sync: true });
    let during = null, next = null; const c1 = await counted(h, () => { during = h.SS.readSessionMeta(h.sock).orphanedAt; });
    free(); h.land();
    const c2 = await counted(h, () => { next = h.SS.readSessionMeta(h.sock).orphanedAt; });
    return { during, c1: c1.sync.length, disk: (h.onDisk() || {}).orphanedAt, next, c2: c2.sync.length };
  };
  const q = await refusedSync(REAL), rQ = await refusedSync(red('  if (newest) leavingMeta.delete(fp);', '  if (ok && newest) leavingMeta.delete(fp);', 'mark-outlives-its-write'));
  ok(q.during === 1 && q.c1 === 0 && q.disk === 1 && q.next === 1 && q.c2 === 0, 'a `sync` write the disk refuses: what waits is answered with no call; its next try lands and is kept', q);
  ok(rQ.disk === 1 && rQ.c2 === 1, `RED (the mark outlives its write): the next try's record is not kept, read again (${rQ.c2})`, rQ);
}

clearInterval(KEEP);
report();
