#!/usr/bin/env node
// test-record-store.mjs — FAST (in-process over scratch files, two worker threads): THE FOLDER IN WHICH THE RECORDS OF CONVERSATIONS LIE (src/record-store.js, src/record-worker.js; row B-333c).
//   ① one record in force a conversation: made anew it is another file, and the one before goes; found by whose it is
//   ② one hub a folder; what a broken making or a process that ended left is nobody's, and what was made of a running window's own files goes; an index that is no database any more
//   ③ the ceiling: those used longest ago go, down to a gap; one that is too large is none
//   ④ dropped: no file, and no word of it anywhere in the folder; by the digest of whose it is too
import { scratchDir, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { talk } from './lib/acp-talk.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify, DIR = scratchDir('record-store'); process.env.HOME = path.join(DIR, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
const STORE = require(path.join(REPO, 'src/record-store.js')), F = require(path.join(REPO, 'src/record-form.js')), ST = require(path.join(REPO, 'src/server/own-lines-store.js')), { AcpRecordReader } = require(path.join(REPO, 'src/acp-message-manager.js')), { DatabaseSync } = require('node:sqlite');
const MC = mutantCopies('record-store', REPO), copy = (from, to, tag) => MC.load('src/record-store.js', anchored(fs.readFileSync(path.join(REPO, 'src/record-store.js'), 'utf8'), from, to, tag), tag);
const open = (f, { held = false } = {}) => { const db = new DatabaseSync(f); try { db.exec(`PRAGMA busy_timeout = 0; ${held ? 'PRAGMA locking_mode = EXCLUSIVE; ' : ''}PRAGMA journal_mode = WAL; PRAGMA secure_delete = ON`); } catch (e) { db.close(); throw e; } return db; }, newReader = (sid) => new AcpRecordReader(sid);
const files = (dir, out = []) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) files(f, out); else out.push(f); } return out; }, records = (dir) => files(dir).map((f) => path.basename(f)).filter((x) => !x.startsWith('index.')).sort();
let nth = 0;
/** a data folder with some conversations, and a folder for their records */
function world() {
  const root = path.join(DIR, `w${++nth}`), data = path.join(root, 'data'), buffersDir = path.join(data, 'session-buffers'), dir = path.join(root, 'db'); fs.mkdirSync(buffersDir, { recursive: true });
  const say = (conv, turns, seed = 3, who = 'm') => fs.writeFileSync(path.join(buffersDir, `w-${conv}.buf`), talk(seed, turns, who).map((r) => J(r) + '\n').join(''));
  /** its window ends, and its lines are kept */
  const over = new Set(), ends = async (conv) => { fs.writeFileSync(path.join(buffersDir, `w-${conv}.json`), J({ pid: 1, mode: 'chat', backend: 'opencode', sessionId: conv, cwd: '/w', sessionName: '' })); await ST.keepWindow(buffersDir, `w-${conv}`); over.add(conv); };
  return { root, dir, say, ends, whose: (conv, mark = 'a') => ({ program: 'opencode', conv, mark, newReader, where: { dataDir: data, buffersDir, program: 'opencode', conv, window: over.has(conv) ? null : `w-${conv}` } }) };
}

console.log('① ONE IN FORCE');
{
  const w = world(), S = STORE.create({ open, dir: w.dir }); w.say('a', 20); w.say('b', 8, 4); const a = await S.make(w.whose('a')), b = await S.make(w.whose('b')), one = records(w.dir); w.say('a', 24); const more = await S.make(w.whose('a')), same = records(w.dir), anew = await S.make(w.whose('a', 'z')), two = records(w.dir).filter((x) => x.endsWith('.db'));
  ok(a.how === 'whole' && b.how === 'whole' && more.how === 'on' && J(one.filter((x) => x.endsWith('.db'))) === J(same.filter((x) => x.endsWith('.db'))) && anew.made === 3 && two.length === 2 && two.some((x) => x === path.basename(F.fileOf(anew.stem, 3))) && !two.some((x) => x === path.basename(F.fileOf(anew.stem, 1))), 'a conversation has one record; what comes later is laid into it; made anew it has the next number of the folder, which no other has, and the one before is gone', { one, two });
  const f = S.find({ program: 'opencode', conv: 'a' }), db = open(f.file); ok(f.made === 3 && db.prepare('SELECT COUNT(*) AS n FROM card').get().n === anew.cards && S.find({ program: 'opencode', conv: 'nobody' }) === null && S.find({ program: 'gemini', conv: 'a' }) === null, 'found by whose it is; another program\'s of the same name is another one', f); db.close();
  ok(files(w.dir).every((x) => (fs.statSync(x).mode & 0o077) === 0) && (fs.statSync(w.dir).mode & 0o077) === 0 && S.sizes().n === 2 && S.sizes().bytes > 20000, 'readable by its person alone; what they take is known', S.sizes());
  const none = await S.make(w.whose('silent')); ok(none.no === 'no-numbers' && S.sizes().n === 2 && !S.find({ program: 'opencode', conv: 'silent' }), 'one of which nothing was said has none', none); S.close();
}

console.log('② ONE HUB A FOLDER');
{
  const w = world(), th = (n) => { const t = new Worker(path.join(REPO, 'src/record-worker.js')); let id = 0; return { ask: (m) => new Promise((res, rej) => { const k = ++id, on = (r) => { if (r.id !== k) return; t.off('message', on); res(r); }; t.on('message', on); t.once('error', rej); t.postMessage({ id: k, ...m }); }), end: () => t.terminate(), n }; };
  w.say('a', 12); w.say('r', 12, 9); await w.ends('a'); const { newReader: _, ...ask } = w.whose('a'), { newReader: _2, ...runs } = w.whose('r'), one = th(1), early = await one.ask({ op: 'make', ...ask }), o1 = await one.ask({ op: 'open', dir: w.dir }), m1 = await one.ask({ op: 'make', ...ask }), r1 = await one.ask({ op: 'make', ...runs }), two = th(2), o2 = await two.ask({ op: 'open', dir: w.dir }), m2 = await two.ask({ op: 'make', ...ask });
  ok(early.ok === false && early.code === 'ENOTOPEN' && o1.ok && !o1.no && m1.how === 'whole' && o2.ok && o2.no === 'held' && m2.ok === false, 'a second hub finds the folder held, and keeps no records', { early, o1, m1, o2, m2 });
  await one.end(); const o3 = await two.ask({ op: 'open', dir: w.dir }), m3 = await two.ask({ op: 'make', ...ask }), f3 = await two.ask({ op: 'find', program: 'opencode', conv: 'a' }), files3 = records(w.dir).filter((x) => x.endsWith('.db')), f4 = await two.ask({ op: 'find', program: 'opencode', conv: 'r' }); ok(o3.ok && !o3.no && o3.n === 1 && m3.how === 'none' && m3.made === 1 && f3.found.made === 1, 'once the first is gone it has the folder, with what stands there', { o3, m3, f3 });
  ok(r1.raw === true && m1.raw === false && f4.found === null && files3.length === 1, '…but what was made of the files of a window that ran: nothing had been taken out of those yet, and whoever would have made it anew at its end may be gone', { r1, f4, files3 }); await two.end();
}
{
  const w = world(); w.say('a', 12); w.say('b', 12, 5); await w.ends('a'); await w.ends('b'); let S = STORE.create({ open, dir: w.dir }); const a = await S.make(w.whose('a')), b = await S.make(w.whose('b')); S.close(); const left = path.join(w.dir, F.fileOf(a.stem, 2)), lone = path.join(w.dir, F.fileOf('0'.repeat(32), 1)); for (const f of [left, `${left}-wal`, lone]) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, 'half'); }
  fs.rmSync(path.join(w.dir, F.fileOf(b.stem, b.made))); S = STORE.create({ open, dir: w.dir }); const here = records(w.dir).filter((x) => x.endsWith('.db')); ok(J(here) === J([path.basename(F.fileOf(a.stem, 1))]) && !fs.existsSync(`${left}-wal`) && S.sizes().n === 1, 'what no index names goes as the folder is opened, and a record whose file is gone is none', { here, n: S.sizes().n }); S.close();
  for (const x of ['-wal', '-shm']) fs.rmSync(path.join(w.dir, 'index.db' + x), { force: true }); fs.writeFileSync(path.join(w.dir, 'index.db'), 'this is no database at all, it is a text of some length that stands where one was'); S = STORE.create({ open, dir: w.dir }); const again = await S.make(w.whose('a')); ok(again.how === 'whole' && again.made === 2 && S.sizes().n === 1, 'an index that is no database any more: an empty one, and the records are made anew, under numbers that none of the files had', again); S.close();
}

console.log('③ THE CEILING');
{
  const run = async (C) => { const w = world(), names = ['a', 'b', 'c', 'd', 'e', 'f']; for (const n of names) w.say(n, 14); const probe = C.create({ open, dir: path.join(w.root, 'probe') }), one = (await probe.make(w.whose('a'))).bytes; probe.close(); const S = C.create({ open, dir: w.dir, most: Math.floor(one * 5.2), down: Math.floor(one * 3.2) }); for (const n of names.slice(0, 5)) await S.make(w.whose(n)); S.find({ program: 'opencode', conv: 'a' }); const last = await S.make(w.whose('f')), stands = names.filter((n) => S.find({ program: 'opencode', conv: n })); const n = records(w.dir).filter((x) => x.endsWith('.db')).length, b = await S.make(w.whose('b')); S.close(); return { stands: stands.join(''), went: (last.went || []).length, n, b: b.made }; };
  const g = await run(STORE), OLDEST = await run(copy("ORDER BY idle = 0, used').all(stem)", "ORDER BY stem').all(stem)", 'in any order')); ok(g.b === 7, 'one that had to make room and is made again has a number that none had: whoever still reads the old file under its name is told', g.b); ok(g.stands === 'aef' && g.went === 3 && g.n === 3, 'past it those used longest ago go, until there is room again; one that was opened a moment ago stays, and the one just made', g); ok(OLDEST.stands !== 'aef', 'RED (in any order): one that is in use goes', OLDEST);
  const w = world(); w.say('big', 120); const S = STORE.create({ open, dir: w.dir, most: 200000 }), big = await S.make(w.whose('big')); ok(big.no === 'too-large' && !records(w.dir).length && S.sizes().n === 0, 'one that would take more than a quarter of it is none, and leaves nothing', big); S.close();
}

{
  // a disk that is nearly full: none is begun, and those used longest ago make room for whoever shares it
  const run = async (C) => { const w = world(), names = ['a', 'b', 'c', 'd']; for (const n of names) w.say(n, 14); let owed = 0; const S = C.create({ open, dir: w.dir, lacks: () => owed - 1e5 * (4 - S.sizes().n) }); for (const n of names.slice(0, 3)) { owed = -1e9; await S.make(w.whose(n)); } owed = 250000; const d = await S.make(w.whose('d')), two = names.filter((n) => S.find({ program: 'opencode', conv: n })); owed = 1e9; const none = await S.make(w.whose('a')), left = S.sizes().n; S.close(); return { d: [d.how, (d.went || []).length], two, none: [none.no, none.went.length], left }; };
  const g = await run(STORE), FULL = await run(copy('lacks() > 0 ? clear(stem, () => lacks() <= 0, hung) : []', '[]', 'nobody makes room')).catch((e) => String(e && e.message).slice(0, 80)), small = STORE.lacksOf(DIR), none = STORE.lacksOf(path.join(DIR, 'no', 'such'));
  ok(J(g) === J({ d: ['whole', 2], two: ['c', 'd'], none: ['no-room', 2], left: 0 }) && J(FULL) !== J(g) && Number.isFinite(small) && none === -Infinity, 'on a disk that is nearly full those used longest ago go until there is room again; where that is not enough none is made. RED (nobody makes room): those that nobody has opened for long keep it from whoever speaks now', { g, red: FULL, small });
}

console.log('④ DROPPED');
{
  const w = world(), WORD = 'quartzfinch', S = STORE.create({ open, dir: w.dir }); w.say('a', 10, 6, WORD); w.say('b', 10, 7); fs.appendFileSync(path.join(w.root, 'data/session-buffers/w-a.buf'), J({ ts: '2027-01-01T00:00:00.000Z', type: 'acp', kind: 'user', msgId: 'q', content: [{ type: 'text', text: `a ${WORD} sings` }], n: 'abcdefgh.90000' }) + '\n');
  await S.make(w.whose('a')); await S.make(w.whose('b')); const holds = () => files(w.dir).filter((f) => fs.readFileSync(f).includes(WORD)).length, before = holds(), n = S.drop([{ program: 'opencode', conv: 'a' }, { program: 'opencode', conv: 'nobody' }]), after = holds(); ok(before > 0 && n === 1 && after === 0 && !S.find({ program: 'opencode', conv: 'a' }) && !!S.find({ program: 'opencode', conv: 'b' }), 'its word stood in the folder and stands there no more; the one beside it stays', { before, n, after });
  await S.make({ ...w.whose('a'), who: 'digest-a' }); const its = S.whose(), k = S.dropWho(['digest-a', 'digest-x']); ok(J(its) === '["digest-a"]' && k.length === 1 && k[0].made > 0 && !S.find({ program: 'opencode', conv: 'a' }) && holds() === 0, 'one that was deleted while this folder was not open is found by its digest, for nothing here names a conversation', { its, k }); S.close();
  // whose it is stands in the index too, with the conversation's name, for the list: it goes from the index's log as well, at once and while the folder is open
  const named = async (C) => { const x = world(), T = C.create({ open, dir: x.dir }); x.say('a', 10, 6); x.say('b', 10, 7); for (const c of ['a', 'b']) await T.make({ ...x.whose(c), who: `digest-${c}`, whose: { conv: c, name: c === 'a' ? WORD : 'marblewren' } }); const at = (word) => files(x.dir).filter((f) => fs.readFileSync(f).includes(word)).map((f) => path.basename(f)), was = at(WORD); T.dropWho(['digest-a']); const left = at(WORD), other = at('marblewren'); T.close(); return { was, left, other }; };
  const good = await named(STORE), LOG = await named(copy("if (was) db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();", '', 'its-log-stays')); ok(good.was.length > 0 && !good.left.length && good.other.length > 0 && LOG.left.join() === 'index.db-wal', 'nor does its name stand in the index, or in the log beside it. RED (the log is left as it is): there it does', { good, red: LOG });
}
report();
