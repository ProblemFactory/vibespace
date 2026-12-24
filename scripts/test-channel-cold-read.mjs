#!/usr/bin/env node
// test-channel-cold-read — 主开发 r7780 (lane bl-vault's account-wide keep pass, its ask of 12-02): A COLD READ OF A CONVERSATION's
// STORED PAGE — readTailAsync / readTailSettled with { cold: true } (src/channel-store.js):
//   (i) off the loop from its first byte — a FileHandle, never a synchronous call, no synchronous fall at a miss;
//   (ii) every cache and count of the store as it found them — the place cache (500 conversations by recency: the poll's hot places),
//        the dedup sets, the kept page counts; nothing kept for the conversation it read;
//   (iii) the store's strict rule: a log that cannot be read throws (never empty); a log replaced under BOTH reads is «not read»
//        (ECHANGED), never a page of a file that went; no log yet (ENOENT) is empty;
//   (iv) the records the keep judges: the kinds re-judged as every reader does (asSystemRecord, asDraftRecord), NO place patch
//        (placesOf never asked: a thread's place moves no file).
//   ① a thousand conversations read cold after the poll's hot state was made: every hot conversation's next ordinary read reads
//      NOTHING of its side file on the loop (its place stands in the cache), every dedup set answers its duplicate without reading its
//      log; a conversation read only cold has nothing kept (its next ordinary read reads its side file, its first append its log);
//      RED (a cold read through the patches — the release's road): the hot places pushed out, their side files read on the loop again
//   ② a planted miss (a conversation the place cache does not hold, its side file holding a place): the cold read reads NOTHING
//      synchronously, hands the records unpatched, a system notice stored before `kind` judged a notice; RED (the same road): the side
//      file read on the loop, the place patched in
//   ③ the strict rule: no log yet is empty; an unreadable log throws; a log replaced under both reads answers «not read» by name;
//      RED (the settled read answering the second read's page as it is): a page of a file that went
// Run: node scripts/test-channel-cold-read.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, scratch } from './scratch.mjs';   // FIRST after node's own (§113)
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratch('channel-cold-read');
fs.mkdirSync(ROOT, { recursive: true });   // scratch() names the folder; the suite makes it
const S = require(path.join(REPO, 'src/channel-store.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const SRC = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
const MB = mutantCopies('channel-cold-read', REPO);
const T = Date.parse('2026-12-01T12:00:00Z');
const quiet = { info() { }, log() { }, debug() { }, error() { }, warn() { } };
const A = 'acct-a', N = 1000;
const open = (dir, Smod = S) => { const w = SW.create({ log: quiet }); return { dir, w, st: Smod.createChannelStore({ dir, log: quiet, now: () => T, writer: w }) }; };
const shut = (o) => { try { o.st.close(); } catch { } try { o.w.stop(); } catch { } };
const conv = (i) => `c${String(i).padStart(4, '0')}`;
const rec = (c, k, extra = {}) => ({ vendorId: `${c}-m${k}`, at: T - (10 - k) * 60e3, text: `message ${k} of ${c}`, author: { id: 'p1', name: 'P' }, ...extra });
// THE SYNCHRONOUS READS OF A SET OF FILES (the loop's cost): every readFileSync of their paths (or of a descriptor openSync gave for
// one), every readSync of such a descriptor
function countSync(files) {
  const set = new Set([...files].map((f) => path.resolve(f))), fds = new Set(); let bytes = 0;
  const o0 = fs.openSync, r0 = fs.readSync, f0 = fs.readFileSync;
  fs.openSync = function (p, ...a) { const fd = o0.call(this, p, ...a); if (set.has(path.resolve(String(p)))) fds.add(fd); return fd; };
  fs.readSync = function (fd, buf, ...a) { const n = r0.call(this, fd, buf, ...a); if (fds.has(fd)) bytes += n; return n; };
  fs.readFileSync = function (p, ...a) { const b = f0.call(this, p, ...a); if (typeof p === 'number' ? fds.has(p) : set.has(path.resolve(String(p)))) bytes += Buffer.byteLength(b); return b; };
  return { done: () => { fs.openSync = o0; fs.readSync = r0; fs.readFileSync = f0; return bytes; } };
}
let runs = 0;
const copyWorld = (tag) => { const dir = path.join(ROOT, `${tag}-${++runs}`); fs.cpSync(WORLD, dir, { recursive: true }); return dir; };

// THE WORLD: a thousand conversations of two messages each, every one with a PLACE on disk (the door's own widening: a vendor copy of
// its first message naming a thread), and one more holding a system notice stored before `kind` existed
const WORLD = path.join(ROOT, 'world');
{
  const o = open(WORLD);
  for (let i = 0; i < N; i++) { const c = conv(i); await o.st.appendRecords(A, c, [rec(c, 1), rec(c, 2)]); await o.st.appendRecords(A, c, [rec(c, 1, { threadKey: `t-${c}` })]); }
  await o.st.appendRecords(A, 'notice', [rec('notice', 1), { vendorId: 'notice-sys', at: T, text: 'someone  joined', author: {}, raw: { msg_type: 'system' } }]);
  const planted = Array.from({ length: N }, (_, i) => fs.existsSync(o.st.sidePath(A, conv(i)))).filter(Boolean).length;
  shut(o);
  ok(planted === N, `PLANT (its witness): ${N} conversations written, each with its place on disk (the door's widening: ${planted} side files)`);
}

console.log('① a thousand conversations read cold: the store\'s caches and counts as it found them; nothing kept for a conversation read cold');
const hotRun = async (Smod) => {
  const o = open(copyWorld('hot'), Smod);
  // THE POLL's HOT STATE: the place cache filled by the ordinary reads of 500 conversations (its bound, the newest the hottest), five of
  // them with a dedup set (an append of a new message), one with a kept page count (a page read)
  for (let i = 0; i < 500; i++) o.st.readTail(A, conv(i), { limit: 5 });
  for (let i = 495; i < 500; i++) await o.st.appendRecords(A, conv(i), [rec(conv(i), 3)]);
  await o.st.readPageAsync(A, conv(499), { limit: 5 });
  // THE COLD READS: every one of the thousand
  let pages = 0;
  for (let i = 0; i < N; i++) { const p = await o.st.readTailSettled(A, conv(i), { limit: 50, cold: true }); if (p && Array.isArray(p.records) && p.records.length >= 2) pages++; }
  // the hot state as it was: every hot conversation's next ordinary read reads NOTHING of its side file on the loop, every dedup set
  // answers its duplicate without reading its log
  const cs = countSync(Array.from({ length: 500 }, (_, i) => o.st.sidePath(A, conv(i))));
  for (let i = 0; i < 500; i++) o.st.readTail(A, conv(i), { limit: 5 });
  const hotSide = cs.done();
  const cl = countSync(Array.from({ length: 5 }, (_, k) => o.st.logPath(A, conv(495 + k))));
  const dups = []; for (let k = 0; k < 5; k++) dups.push((await o.st.appendRecords(A, conv(495 + k), [rec(conv(495 + k), 3)])).duplicates);
  const hotLog = cl.done();
  // …and NOTHING KEPT for a conversation read only cold: its next ordinary read reads its side file, its first append reads its log
  const c7 = conv(700), ck = countSync([o.st.sidePath(A, c7), o.st.logPath(A, c7)]);
  o.st.readTail(A, c7, { limit: 5 }); await o.st.appendRecords(A, c7, [rec(c7, 2)]);
  const coldKept = ck.done();
  shut(o);
  return { pages, hotSide, hotLog, dups: dups.join(), coldKept };
};
const h = await hotRun(S);
ok(h.pages === N && h.hotSide === 0 && h.hotLog === 0 && h.dups === '1,1,1,1,1', `① after cold reads of ${h.pages} conversations, the place cache stands as the poll left it (the 500 hot conversations' next reads read ${h.hotSide} bytes of their side files on the loop) and so do the dedup sets (five duplicates answered, ${h.hotLog} bytes of their logs read)`, h);
ok(h.coldKept > 0, `① …and nothing was kept for a conversation read only cold: its next ordinary read and its first append read its side file and its log (${h.coldKept} bytes) — no place, no set built by the cold read`, h);
// the return line the dedup build's `raw` shares (the re-stand on this tip, 主开发 r7797): its cold branch cut for the red
const COLD = "    return { records: raw ? out.slice(-want) : cold ? coldRecords(out.slice(-want)) : patchedAfter(adapterId, convId, out.slice(-want), pl), whole: end <= 0, bytes, behind, ...(pl && pl.unread ? { sidesUnread: pl.unread } : {}), ...(stale ? { stale: true } : {}) };\n";
const WARM = MB.load('src/channel-store.js', anchored(SRC, COLD, "    return { records: raw ? out.slice(-want) : patched(adapterId, convId, out.slice(-want)), whole: end <= 0, ...(stale ? { stale: true } : {}) };\n", 'a cold read through the patches'), 'cold-patched');
const hr = await hotRun(WARM);
ok(hr.hotSide > 0, `RED CONTROL (a cold read through the patches — the release's road): the thousand reads push the poll's hot places out of the cache — their next reads read ${hr.hotSide} bytes of their side files on the loop`, hr);

console.log('② a planted miss: the cold read reads nothing on the loop, hands the records unpatched, a system notice judged a notice');
const missRun = async (Smod) => {
  const o = open(copyWorld('miss'), Smod);
  const c = conv(7), cs = countSync([o.st.logPath(A, c), o.st.sidePath(A, c)]);
  const page = await o.st.readTailSettled(A, c, { limit: 50, cold: true });
  const sync = cs.done();
  const ordinary = o.st.readTail(A, c, { limit: 50 });   // the ordinary read of the same page: the place patched in
  const notice = await o.st.readTailSettled(A, 'notice', { limit: 50, cold: true });
  shut(o);
  const m1 = page.records.find((r) => r.vendorId === `${c}-m1`), o1 = ordinary.find((r) => r.vendorId === `${c}-m1`), sys = notice.records.find((r) => r.vendorId === 'notice-sys');
  return { sync, n: page.records.length, coldPlace: m1 ? m1.threadKey || null : 'missing', ordinaryPlace: o1 ? o1.threadKey || null : 'missing', sysKind: sys ? sys.kind || null : 'missing' };
};
const m = await missRun(S);
ok(m.sync === 0 && m.n === 2 && m.coldPlace === null && m.ordinaryPlace === `t-${conv(7)}` && m.sysKind === 'system', `② a planted miss: the cold read reads ${m.sync} bytes on the loop (its log and its side file), hands its ${m.n} records with NO place patched in (the ordinary read: «${m.ordinaryPlace}»), and a notice stored before \`kind\` judged a notice («${m.sysKind}»)`, m);
const mr = await missRun(WARM);
ok(mr.sync > 0 && mr.coldPlace === `t-${conv(7)}`, `RED CONTROL (the same road through the patches): the miss reads the side file on the loop (${mr.sync} bytes) and patches the place in («${mr.coldPlace}»)`, mr);

console.log('③ the store\'s strict rule: no log yet is empty; an unreadable log throws; a log replaced under both reads is «not read»');
{
  const o = open(copyWorld('strict'));
  const none = await o.st.readTailSettled(A, 'never-written', { limit: 5, cold: true });
  const lf = o.st.logPath(A, conv(3));
  fs.chmodSync(lf, 0o000);   // THE PLANT: the log made unreadable (its mode), put back after
  let threw = null; try { await o.st.readTailSettled(A, conv(3), { limit: 5, cold: true }); } catch (e) { threw = (e && e.code) || String(e); } finally { fs.chmodSync(lf, 0o600); }
  shut(o);
  ok(none.records.length === 0 && none.whole === true && threw === 'EACCES', `③ no log yet reads empty (${none.records.length}, whole); an unreadable log THROWS (${threw}) — never an empty page`, { none, threw });
}
const replacedRun = async (Smod) => {
  const o = open(copyWorld('replaced'), Smod), lf = path.resolve(o.st.logPath(A, conv(5)));
  const O0 = fs.promises.open; let swaps = 0;
  // THE PLANT: after each handle's first read, a copy of the log is renamed over its name (another file stands: a rewrite under the read)
  fs.promises.open = async function (p, ...x) {
    const fh = await O0.call(this, p, ...x);
    if (path.resolve(String(p)) !== lf) return fh;
    let first = true;
    return new Proxy(fh, { get(t, k) {
      if (k === 'read') return async (...a) => { const r = await t.read(...a); if (first) { first = false; fs.copyFileSync(lf, lf + '.swap'); fs.renameSync(lf + '.swap', lf); swaps++; } return r; };
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    } });
  };
  let res = null, threw = null;
  try { res = await o.st.readTailSettled(A, conv(5), { limit: 5, cold: true }); } catch (e) { threw = (e && e.code) || String(e); } finally { fs.promises.open = O0; }
  shut(o);
  return { swaps, threw, stale: !!(res && res.stale), n: res && Array.isArray(res.records) ? res.records.length : null };
};
const rp = await replacedRun(S);
ok(rp.swaps === 2 && rp.threw === 'ECHANGED', `③ a log replaced under BOTH reads (${rp.swaps} renames): the cold read answers «not read» by name (${rp.threw}) — never a page of a file that went`, rp);
const STALE = "    if (again.stale && opts.cold) throw logChanged();   // r7780 (iii): a COLD read is never a page of a file replaced under both reads — «not read», by name\n";
const rpr = await replacedRun(MB.load('src/channel-store.js', anchored(SRC, STALE, '', 'the settled read answering its second page as it is'), 'cold-stale'));
ok(rpr.threw === null && rpr.stale === true && rpr.n === 2, `RED CONTROL (the settled read answering the second read's page as it is): a page of a file that went is handed (${rpr.n} records, stale)`, rpr);

for (const r of copiesCensus(MB.files, MB.dir, REPO, { minCopies: 2, label: 'the cold read ' })) ok(r.pass, r.name, r.pass ? undefined : r.detail);
report();
