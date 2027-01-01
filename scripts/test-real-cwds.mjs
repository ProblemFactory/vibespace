#!/usr/bin/env node
// test-real-cwds — row B-e5ba (主开发 r18901), lane hub-loop-stalls: WHERE A CONVERSATION'S FOLDER REALLY IS, ASKED BESIDE THE LOOP. The list of conversations asked it with a synchronous
// call, once a folder since the start: with a drive that hangs, the first list held the hub's one thread, or the list's one worker, once for each folder on it.
//   ① the reader (src/server/real-cwds.js): two reads out at a time however many folders; a folder that hangs holds back nobody else's answer; the list is told ONCE for forty
//     folders, not once a folder, and not at all where no folder is a link; one that failed is asked again later, never written down as «none», and is one line a minute in the
//     journal; a folder that fell out of what is kept comes back without a read
//   ② the row (src/sessions-assemble.js): no call on a disk, whatever the folder; it says that the real path is not known yet; a storage's folder is matched as written
//   ③ the page (src/task-membership.js keepRealCwds): nobody leaves a Task Group for the moment in which a hub that has just started does not know, and nobody stays in one by it
//     (that it DRAWS the real path when it comes a list later: scripts/test-sessions-sweep.mjs, the poll's road)
//   ④ the calls beside it: the catalog's programs and a launch, a pending editor's file (the decode of a folder's name: scripts/test-fs-canary-holds.mjs)
// The disk is in the leg's hand; ② has the release's own call as its RED CONTROL.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), ROOT = scratchDir('real-cwds'), J = JSON.stringify;
const alive = setInterval(() => { }, 1000);   // (a look that hangs in the leg's hand holds no process up, as a disk's would)
const turn = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
const RC = require(path.join(REPO, 'src/server/real-cwds.js')), A = require(path.join(REPO, 'src/sessions-assemble.js')), TM = require(path.join(REPO, 'src/task-membership.js'));

console.log('① THE READER');
/** the hub's file workers in the leg's hand: `hangs(p)` never answers, `links` = where a folder leads */
function world({ hangs = () => false, links = {}, fails = () => null, ...more } = {}) {
  const w = { said: [], out: 0, peak: 0, asked: [], told: 0, timers: [], clock: 1e6, held: [] };
  const reader = () => ({ call: (op, { path: p }, o) => { w.asked.push(p); w.o = o; w.out++; w.peak = Math.max(w.peak, w.out); return new Promise((res, rej) => { const end = () => { w.out--; const f = fails(p); if (f) rej(Object.assign(new Error('no'), { code: f })); else res({ path: links[p] || p }); }; if (hangs(p)) w.held.push(() => { w.out--; rej(Object.assign(new Error('storage not responding'), { safeFsTimeout: true })); }); else setImmediate(end); }); } });
  w.k = RC.create({ ...more, log: (m) => w.said.push(m), reader, onKnown: () => { w.told++; w.last = new Map(w.k.pairs()); }, now: () => w.clock, set: (fn, ms) => { const t = { fn, ms, off: false }; w.timers.push(t); return t; }, clear: (t) => { t.off = true; } });
  w.fire = () => { for (const t of w.timers.splice(0)) if (!t.off) t.fn(); }; return w;
}
const FOLDERS = Array.from({ length: 40 }, (_, i) => `/srv/work/p${i}`);
{
  const w = world({ links: { '/srv/work/p3': '/data/real/p3', '/srv/work/p20': '/data/real/p20' } }); const n = w.k.want(FOLDERS); w.k.want(FOLDERS); await turn(400); await w.k.settled();
  ok(n === 40 && w.asked.length === 40 && new Set(w.asked).size === 40 && w.peak === 2 && w.o.noInline === true, 'forty folders asked for twice: each is read once, two at a time, by the file workers alone', { asked: w.asked.length, peak: w.peak, o: w.o });
  ok(w.told === 1 && w.last.get('/srv/work/p3') === '/data/real/p3' && w.last.get('/srv/work/p20') === '/data/real/p20' && w.last.get('/srv/work/p0') === null && w.last.size === 40, 'the list is told once, not once a folder, with all of them', { told: w.told, known: w.last && w.last.size });
  ok(w.k.want(FOLDERS) === 0 && w.asked.length === 40 && w.k.real('/srv/work/p3') === '/data/real/p3' && w.k.real('/srv/work/p0') === null && w.k.real('/srv/work/none') === undefined, 'what is known is asked of no disk again: a path, «none», or not known');
}
{
  const w = world(); w.k.want(FOLDERS); await turn(400); await w.k.settled();
  ok(w.told === 0 && w.k.pairs().length === 40, 'no folder is a link: no row changes, so the list is not made anew', w.told);
}
{
  const w = world({ hangs: (p) => p === '/srv/work/p0', links: { '/srv/work/p5': '/data/real/p5' } }); w.k.want(FOLDERS); await turn(400);
  const before = w.told, known = w.k.pairs().length; w.fire();
  ok(known === 39 && before === 0 && w.told === 1 && w.last.get('/srv/work/p5') === '/data/real/p5' && w.k.real('/srv/work/p0') === undefined, 'one folder hangs: the others come through beside it, and three seconds behind the first link the list is told all the same, once', { known, before, told: w.told });
  for (const h of w.held.splice(0)) h(); await turn(20); const at = w.asked.length; w.k.want(['/srv/work/p0']); await turn(20); const soon = w.asked.length; w.clock += 1500; w.k.want(['/srv/work/p0']); await turn(20);
  ok(w.k.real('/srv/work/p0') === undefined && soon === at && w.asked.length === at + 1, 'its read ended without an answer: that is no «none»; a later list asks once more, behind a pause', { at, soon, now: w.asked.length });
}
{
  const w = world({ fails: () => 'ENOENT' }); w.k.want(['/srv/gone']); await turn(20); ok(w.k.real('/srv/gone') === null && w.told === 0, 'a folder that is gone has none: that is an answer');
  const real = path.join(ROOT, 'real'), link = path.join(ROOT, 'link'); fs.mkdirSync(real); fs.symlinkSync(real, link); const k = RC.create({}); k.want([link, real, 7, null, 'not/whole']); await k.settled(); await turn();
  ok(k.real(link) === fs.realpathSync(real) && k.pairs().length === 2, 'over a real disk: a link leads where it leads, and what is no whole path is not asked', k.pairs());
}

{
  const w = world({ mostKnown: 10, links: Object.fromEntries(FOLDERS.map((p) => [p, '/data/real' + p])) }); w.k.want(FOLDERS); await turn(400); await w.k.settled();
  const kept = w.k.pairs().length, lost = FOLDERS.filter((p) => w.k.real(p) === undefined), n = w.asked.length; w.k.want(lost.slice(0, 3));
  ok(kept === 10 && lost.length === 30 && lost.slice(0, 3).every((p) => w.k.real(p) === '/data/real' + p) && w.asked.length === n, 'more folders than are kept: one that fell out is known again when it is wanted, with no read', { kept, lost: lost.length });
}
{
  const w = world({ fails: () => 'EIO' }); w.k.want(FOLDERS); await turn(400); await w.k.settled(); const first = w.said.length; w.clock += 61e3; w.k.want(FOLDERS); await turn(400); await w.k.settled();
  ok(first === 1 && /\/srv\/work\/p0/.test(w.said[0]) && FOLDERS.every((p) => w.k.real(p) === undefined) && w.told === 0, 'forty folders on a drive that is away: one line in the journal, and none of them is written down as «none»', w.said);
}
{
  const w = world({ links: { '/srv/work/p3': '/data/real/p3' } }); const none = w.k.packed(); w.k.want(['/srv/work/p3', '/srv/work/p4']); await turn(20); const a = w.k.packed(), b = w.k.packed(), row = (cwd) => A.withSessionKey({ backend: 'claude', sessionId: 'x', cwd });
  A.setFacts({ reals: a }); const r = [row('/srv/work/p3'), row('/srv/work/p4'), row('/srv/work/p5')]; A.setFacts({ reals: none }); const back = row('/srv/work/p3'); A.setRealOf(null); A.takeUnread();
  ok(none.text === '' && a.text === b.text && a.id === b.id && a.id !== none.id && r[0].realCwd === '/data/real/p3' && !r[1].realCwd && !r[1].realCwdUnread && r[2].realCwdUnread === true && back.realCwdUnread === true, 'for the list\'s worker all of it is one text, made anew only when something landed; there it says the same', { a, r });
}

console.log('② THE ROW');
const SYNC = Object.keys(fs).filter((n) => /^[a-z]\w*Sync$/.test(n) && typeof fs[n] === 'function');
const onDisk = (fn) => { const was = {}, seen = []; for (const n of SYNC) { was[n] = fs[n]; fs[n] = Object.assign(function (...a) { seen.push(`${n} ${a[0]}`); return was[n].apply(fs, a); }, was[n]); } try { return { v: fn(), seen }; } finally { for (const n of SYNC) fs[n] = was[n]; } };
{
  const link = path.join(ROOT, 'link'), real = fs.realpathSync(path.join(ROOT, 'real')), S = (cwd, more = {}) => ({ backend: 'claude', sessionId: 's-' + cwd, cwd, ...more });
  A.setRealOf(null); A.takeUnread(); const a = onDisk(() => [A.withSessionKey(S(link)), A.withSessionKey(S(link)), A.withSessionKey(S('/srv/work/p1')), A.withSessionKey(S(link, { host: 'h-2' })), A.withSessionKey(S(null))]);
  ok(a.seen.length === 0 && a.v[0].realCwdUnread === true && !a.v[0].realCwd && a.v[3].realCwdUnread === undefined && a.v[4].realCwdUnread === undefined, 'nobody knows yet: no call on a disk, and the row says so; one of another machine, or without a folder, says nothing', { seen: a.seen, rows: a.v });
  ok(J(A.takeUnread().sort()) === J([link, '/srv/work/p1'].sort()) && A.takeUnread().length === 0, 'each such folder is handed on once');
  A.setFacts({ reals: [[link, real], ['/srv/work/p1', null], ['/srv/same', '/srv/same']] }); const b = onDisk(() => [link, '/srv/work/p1', '/srv/same'].map((c) => A.withSessionKey(S(c))));
  ok(b.seen.length === 0 && b.v[0].realCwd === real && !b.v[0].realCwdUnread && b.v.slice(1).every((r) => !('realCwd' in r) && !('realCwdUnread' in r)) && A.takeUnread().length === 0, 'known: the link\'s row has its real path, the others are as they always were', b);
  const SP = require(path.join(REPO, 'src/storage-path.js')), snap = SP.snapshot(); A.setRealOf(null); SP.setRoots([{ root: '/mnt/store', kind: 'storage' }, { root: '/mnt/net', kind: 'network' }]); const c = [A.withSessionKey(S('/mnt/store/x')), A.withSessionKey(S('/mnt/net/x'))], un = A.takeUnread(); SP.setRoots(snap.roots, snap);
  ok(!('realCwdUnread' in c[0]) && c[1].realCwdUnread === true && J(un) === J(['/mnt/net/x']), 'a storage\'s folder is matched as written and asked of nobody; a network drive\'s is asked beside the loop like any other', { c, un });
  const M = mutantCopies('real-cwds', REPO), src = fs.readFileSync(path.join(REPO, 'src/sessions-assemble.js'), 'utf8'), at = 'let r; try { r = _realOf(cwd); } catch { r = undefined; }';
  const old = M.load('src/sessions-assemble.js', anchored(src, at, "let r; try { r = require('fs').realpathSync(cwd); } catch { r = null; }", 'asks-here'), 'asks-here'), d = onDisk(() => [1, 2, 3].map((i) => old.withSessionKey(S(`/srv/work/q${i}`))));
  ok(d.seen.filter((x) => x.startsWith('realpathSync /srv/work/q')).length === 3, 'RED CONTROL (it asks where it stands, as the release did): a call on the disk for each folder', d.seen);
}

console.log('③ THE PAGE');
{
  const row = (o) => ({ sessionKey: 'claude:a', cwd: '/home/u/link', ...o }), rec = { path: '/data/real', recursive: true }, inGroup = (r) => TM.membershipCwds({ cwd: r.cwd, realCwd: r.realCwd, host: r.host }).some((c) => TM.insideFolder(c, rec));
  const before = [row({ realCwd: '/data/real/p' })], [r1] = TM.keepRealCwds([row({ realCwdUnread: true })], before), [r0] = [row({ realCwdUnread: true })];
  ok(inGroup(before[0]) && inGroup(r1) && !inGroup(r0), 'a hub that started a moment ago does not know the real path yet: the conversation stays in its group on an open page (RED without it: it leaves)', { r1, r0 });
  const [none] = TM.keepRealCwds([row({})], before), [moved] = TM.keepRealCwds([row({ cwd: '/home/u/other', realCwdUnread: true })], before), [other] = TM.keepRealCwds([row({ sessionKey: 'claude:b', realCwdUnread: true })], before), [knows] = TM.keepRealCwds([row({ realCwd: '/data/new' })], before);
  ok(!none.realCwd && !moved.realCwd && !other.realCwd && knows.realCwd === '/data/new', '«none», another folder, another conversation, and a hub that knows take nothing from the list before', { none, moved, other, knows });
  const list = [row({ realCwdUnread: true })]; ok(TM.keepRealCwds(list, null) === list && TM.keepRealCwds(list, []) === list && !list[0].realCwd, 'a page that was just opened has no list before: the conversation joins a moment later');
  ok(/this\._systemSessions = withoutGone\(keepRealCwds\(sessions, this\._systemSessions\)\);/.test(fs.readFileSync(path.join(REPO, 'src/lib/sidebar.js'), 'utf8')), 'the page\'s list goes through it');
}

console.log('④ THE OTHERS');
{
  const DS = fs.readFileSync(path.join(REPO, 'src/desktop-serve.js'), 'utf8'), WS = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
  const at = path.join(ROOT, 'bin'), there = path.join(at, 'there'), gone = path.join(at, 'gone'), hung = path.join(at, 'hung'); fs.mkdirSync(at); for (const f of [there, hung]) fs.writeFileSync(f, '#!/bin/sh\n', { mode: 0o755 });
  const realStat = fs.promises.stat; let out = 0, open; const wait = new Promise((r) => { open = r; }); fs.promises.stat = function (p, ...a) { if (String(p) !== hung) return realStat.call(this, p, ...a); out++; return wait.then(() => realStat.call(this, p, ...a)); };
  const rows = [there, gone, hung].map((exec) => ({ id: 'x.' + path.basename(exec), label: path.basename(exec), exec, args: [], category: 'utility' })), quiet = { log() { }, warn() { }, error() { }, info() { } };
  const ds = require(path.join(REPO, 'src/desktop-serve.js')).install({ dataDir: path.join(ROOT, 'ds'), env: () => ({ PATH: at, HOME: ROOT }), registryRows: rows, log: quiet, tickMs: 3600e3 });
  const seen = []; const was = fs.existsSync; fs.existsSync = (p) => { if (String(p).startsWith(at + '/')) seen.push(p); return was(p); };
  const one = await ds.list(), two = await ds.list(); const said = (l, n) => (l.registry.find((r) => r.id === 'x.' + n) || {}).available;
  ok(said(one, 'there') === true && said(one, 'gone') === false && said(one, 'hung') === true && said(two, 'hung') === true && seen.length === 0 && out === 1, 'the catalog: a program is there, or gone, by a look beside the loop; one whose folder hangs is listed as it reads, and one look is out for it however often the catalog is drawn', { there: said(one, 'there'), gone: said(one, 'gone'), hung: said(one, 'hung'), seen, out });
  const no = await ds.launch({ appId: 'x.hung' }).then(() => null, (e) => e), noGone = await ds.launch({ appId: 'x.gone' }).then(() => null, (e) => e), noDir = await ds.launch({ appId: 'x.there', cwd: path.join(at, 'nowhere') }).then(() => null, (e) => e); fs.existsSync = was;
  ok(!!no && no.code === 'exec-not-found' && /does not answer, nothing was started/.test(no.message) && !!noGone && !/does not answer/.test(noGone.message) && !!noDir && seen.length === 0, 'a launch of it is refused by name; one that is gone, and a folder that is not there, in their own words', { no: no && no.message, gone: noGone && noGone.message, dir: noDir && noDir.message });
  open(); await turn(20); fs.promises.stat = realStat; try { ds.shutdown(); } catch { /* it has nothing up */ }
  // five programs on a drive that is away: two looks are out, never one a program
  {
    let n = 0; const names = [1, 2, 3, 4, 5].map((i) => path.join(at, 'away', 'p' + i)); fs.promises.stat = function (p, ...a) { if (!String(p).startsWith(path.join(at, 'away'))) return realStat.call(this, p, ...a); n++; return new Promise(() => { }); };
    const d2 = require(path.join(REPO, 'src/desktop-serve.js')).install({ dataDir: path.join(ROOT, 'ds2'), env: () => ({ PATH: at, HOME: ROOT }), registryRows: names.map((exec, i) => ({ id: 'y.' + i, label: 'p' + i, exec, args: [], category: 'utility' })), log: quiet, tickMs: 3600e3 });
    const l = await d2.list(); fs.promises.stat = realStat; ok(n === 2 && l.registry.filter((r) => /^y\./.test(r.id) && r.available).length === 5, 'five programs on such a drive: two looks stand there, not five, and all are listed', n); try { d2.shutdown(); } catch { /* the same */ }
  }
  ok(!/existsSync\(pe\.filePath\)/.test(WS) && /browser-env-line\.js'\)\.look\(pe\.filePath, \(f\) => fs\.promises\.stat\(f\), \{ ms: 2000 \}\)\.then\(\(\) => settle\(true\), \(e\) => settle\(!\['ENOENT', 'ENOTDIR'\]\.includes\(e && e\.code\)\)\)/.test(WS) && !/fs\.existsSync\(x\)/.test(DS), 'an edit that waits for its editor: its file is looked for beside the loop too, and only «not there» settles it');
}
clearInterval(alive); report();
