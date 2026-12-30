#!/usr/bin/env node
// test-data-drive — row B-e5ba, cure 2, unit 3 (主开发 r18781), lane hub-loop-stalls: THE DRIVE THAT HOLDS VIBESPACE'S DATA DOES NOT ANSWER, AND THE PAGE SAYS IT.
//   ① the watch (src/server/data-drive.js): one look out at a time; said after twenty seconds without an answer, from the instant of the first look; told once; one answered look
//     ends it, with from when to when, and that goes some minutes later; a fault of the drive's is no answer; a machine that slept is no drive that was away
//     while it is away a page's question gets an answer in the drive's place, one that has begun, an agent's and one about another machine are left alone, and what a handler says too late
//     goes nowhere; the same question again takes no second thread. RED: the guard without its list of what stands there
//     a hub that was held itself blames no drive; a question that has a bound and words of its own, and is not about that drive (a file on another one, a sign-in's landing, a vendor's
//     search), gets its own answer after four seconds; a handler that ends in an error too late closes nobody's connection; each with its red copy
//   ② the words (src/lib/data-drive-line.js): the two sentences, the day where it was not today, a network drive's own word in Chinese and Japanese
//   ③ the page's own files (src/server/page-files.js): from the disk while it answers, a new build seen at once; from memory while it does not, whole: the page, what it names, the fonts;
//     nobody waits twice; one look is out; a build that is under way, and a set past its bound, are not kept. The same where the drive says no at once, where a mount answers out of its
//     cache, and where it is only slow (the new build comes with the next page). RED: the three copies without those
//   ④ the static door serves them so (src/server/static-public.js), and asks nothing of the disk on the hub's thread; RED CONTROL: the release's door; and a question under the hub's own roads
//     (/api, /dav, /proxy) is no file: it comes to its route without a look at the disk
//   ⑦ what the end of a page's connection asks for is read as the connection begins (src/ws-handler.js). RED: the line outside the connection, where a join of two changes had laid it
// The clocks are handed in, the disk is in the leg's hand; no leg waits for a real minute.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { diskAnswered, untilFact } from './lib/disk-answers.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), ROOT = scratchDir('data-drive'), J = JSON.stringify;
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; }, turn = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

console.log('① THE WATCH');
const DD = require(path.join(REPO, 'src/server/data-drive.js'));
/** a clock in the leg's hand: `go(ms)` fires what is due, in its order; `sleep(ms)`: the wall goes on and the steady clock stands */
const clocks = () => { const c = { wall: Date.UTC(2026, 11, 1, 12, 0, 0), steady: 1000, timers: [] }; return Object.assign(c, { set: (fn, ms) => { const t = { fn, at: c.steady + ms, off: false }; c.timers.push(t); return t; }, clear: (t) => { t.off = true; },
  go: async (ms) => { const to = c.steady + ms; for (;;) { const t = c.timers.filter((x) => !x.off && x.at <= to).sort((a, b) => a.at - b.at)[0]; if (!t) break; t.off = true; c.wall += t.at - c.steady; c.steady = t.at; t.fn(); await turn(); } c.wall += to - c.steady; c.steady = to; await turn(); }, sleep: (ms) => { c.wall += ms; } }); };
const NOT_THERE = () => Promise.reject(Object.assign(new Error('not there'), { code: 'ENOENT' }));
function watch({ verdict = async () => ({ state: 'local' }), writer = null, Mod = DD, table = async () => { throw new Error('no such table'); } } = {}) {
  const c = clocks(), told = [], asks = []; let answer = NOT_THERE;
  const w = Mod.create({ dataDir: '/made-up/data', tell: (v) => told.push(JSON.parse(J(v))), verdict, writer, stat: (p) => { asks.push(p); return answer(p); }, table, land: async (p) => p, now: () => c.wall, steady: () => c.steady, set: c.set, clear: c.clear, log: { warn() { } } });
  return { w, c, told, asks, from: (fn) => { answer = fn; } };
}
{
  const { w, c, told, asks, from } = watch(); w.start(); await turn(); await c.go(60e3);
  ok(asks.length === 7 && new Set(asks).size === 7 && told.length === 0 && J({ ...w.view(), run: typeof w.view().run }) === J({ away: null, unsaved: null, waiting: null, back: null, net: false, run: 'string' }), 'all is well: a look every ten seconds, each for a name nobody asked before, and nobody is told anything', { asks: asks.length, told });
  const g = gate(); let sent = 0; from(() => { sent++; return g.p.then(NOT_THERE); }); await c.go(10e3); const since = c.wall; await c.go(19e3); const early = told.length; await c.go(1e3);
  ok(early === 0 && told.length === 1 && told[0].away.since === since && sent === 1, 'a look without an answer: after twenty seconds the pages are told, from the instant it was sent', { early, told, since });
  await c.go(30 * 60e3); ok(sent === 1 && told.length === 1, 'half an hour on: still that one look, and nobody was told a second time', { sent, told: told.length });
  from(NOT_THERE); g.open(); await turn(); const to = c.wall;
  ok(told.length === 2 && told[1].away === null && told[1].back.from === since && told[1].back.to === to, 'its answer ends it: from when to when, told once', told);
  await c.go(DD.BACK_SHOWN_MS); ok(told.length === 3 && told[2].back === null, 'some minutes later that goes too', told.length); w.stop();
}
{
  const { w, c, told, from } = watch(); w.start(); await turn(); from(() => Promise.reject(Object.assign(new Error('x'), { code: 'EIO' }))); await c.go(35e3); const away = J(w.view()); from(NOT_THERE); await c.go(10e3);
  ok(JSON.parse(away).away !== null && told.length === 2 && w.view().back !== null, 'looks that come back with the drive\'s own fault are no answer: away, until one is answered', { away, told: told.length }); w.stop();
}
{
  const { w, c, told, from } = watch(); w.start(); await turn(); const g = gate(); from(() => g.p.then(NOT_THERE)); await c.go(10e3); c.sleep(3 * 3600e3); await c.go(5e3); g.open(); await turn();
  ok(told.length === 0, 'a machine that slept for hours over a look: no drive was away, nobody is told', told); w.stop();
}
{
  const nets = []; for (const v of [{ state: 'remote', kind: 'network' }, { state: 'remote', kind: 'user-space', view: null }, { state: 'remote', kind: 'user-space', view: 'fuse.bindfs' }, { state: 'local' }]) { const { w } = watch({ verdict: async () => v }); w.start(); await turn(10); nets.push(w.view().net); w.stop(); }
  ok(J(nets) === J([true, true, false, false]), 'a network drive, and one that a program serves, by their name; a view over this machine\'s own disk, and that disk, are a disk', nets);
}

{
  // THE HUB ITSELF STOOD STILL for twenty-five seconds, and the drive had answered: a timer that is due runs before that answer is read
  const SRC0 = fs.readFileSync(path.join(REPO, 'src/server/data-drive.js'), 'utf8'), MH = mutantCopies('data-drive-held', REPO), copy = (tag, from, to) => MH.load('src/server/data-drive.js', anchored(SRC0, from, to, tag), tag);
  const due = (c) => { for (const t of c.timers.filter((x) => !x.off && x.at <= c.steady)) { t.off = true; t.fn(); } }, still = (c) => { c.wall += 25e3; c.steady += 25e3; };
  const held = async (Mod) => { const { w, c, told, from } = watch({ Mod }), g = gate(); w.start(); await turn(); from(() => g.p.then(NOT_THERE)); await c.go(10e3); still(c); due(c); g.open(); await turn(); await c.go(100); w.stop(); return told.length; };
  const h = await held(DD), hRed = await held(copy('no-turn-more', '    if (!sure) { say = later(() => isAway(true), 0); return; }', '    void 0;'));
  ok(h === 0, 'a hub that stood still over a look reads the answer that lies there before it says anything: no drive was away', h); ok(hRed === 2, 'RED CONTROL: said at once: «away», and a moment later «it answers again»', hRed);
  // …and at a start: the first look is asked for, and the start's own work goes on for as long before it is sent
  const starts = async (Mod) => { const { w, c, told, from } = watch({ Mod }), g = gate(); from(() => g.p.then(NOT_THERE)); w.start(); still(c); await turn(); await c.go(100); const n = told.length; g.open(); await turn(); w.stop(); return n; };
  const s = await starts(DD), sRed = await starts(copy('from-the-asking', 'if (first && first.unsent) { first = { at: now(), steady: steady() }; say = later(isAway, sayAfterMs); }', 'if (first && first.unsent) { first.unsent = false; say = later(isAway, sayAfterMs - (steady() - first.steady)); }'));
  ok(s === 0 && sRed === 1, 'a look counts from the instant it was sent (RED: from the instant it was asked for: a drive that has had no question yet is away)', { s, sRed });
}
{
  // WHAT IS NOT SAVED: the store writer's fact, heard when it moves, read when a page asks
  let fact = null, hear = null, asked = null; const { w, c, told } = watch({ writer: { notTaken: (under) => { asked = under; return fact; }, onNotTaken: (fn) => { hear = fn; return () => { hear = null; }; } } });
  const early = hear; w.start(); await turn(); await c.go(30e3); const quiet = told.length;
  fact = { files: 3, sinceMs: 77, why: 'no answer' }; hear(fact); fact = { files: 2, sinceMs: 77, why: 'refused', code: 'ENOSPC' }; hear(fact); const live = w.view(); fact = null; hear(null);
  ok(early === null && quiet === 0 && J(told.map((v) => v.unsaved)) === J([{ files: 3, since: 77, why: 'no answer' }, { files: 2, since: 77, why: 'refused', code: 'ENOSPC' }, null]) && J(live.unsaved) === J(told[1].unsaved) && told.every((v) => v.away === null) && asked === '/made-up/data', 'what the store writer says of the files that are not saved, asked of the data folder\'s alone, goes to the pages as it moves, beside the look: that drive answers', { told, live, asked });
  w.stop(); ok(hear === null, '…and a watch that has ended hears it no more');
}
{
  // A PAGE'S QUESTION, over a real server: the handler waits for the drive like any that reads a file there
  const express = require('express'), { w, c, from } = watch(), app = express(), g = gate(), late = []; let crashed = null, runs = 0;
  app.use((req, res, next) => w.guard(req, res, next));
  app.get('/api/known', (req, res) => res.json({ known: true }));
  app.get('/api/agent/slow', async (req, res) => { await g.p; res.json({ late: 'agent' }); });
  app.get(['/api/late', '/api/hosts/h-1/slow'], async (req, res) => { await g.p; res.json({ late: 'far' }); });
  app.get('/api/slow', async (req, res) => { runs++; await g.p; try { res.set('X-Late', '1'); res.status(200).json({ late: true }); late.push('said'); } catch (e) { crashed = e; } });
  app.get('/api/file-late', async (req, res) => { await g.p; res.sendFile('/made-up/none', (e) => late.push(e ? e.code : 'sent')); });
  app.get('/api/zip-late', async (req, res) => { res.set('Content-Type', 'application/zip'); res.set('Content-Disposition', 'attachment; filename="made.zip"'); await g.p; res.end('late'); });
  app.get('/api/begun', async (req, res) => { res.write('one '); await g.p; res.end('two'); });
  app.post('/api/slow', async (req, res) => { await g.p; res.json({ late: 'post' }); });
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 }), port = srv.address().port;
  const get = (p, { method = 'GET', own = false } = {}) => new Promise((res, rej) => { const q = http.request({ host: '127.0.0.1', port, path: p, method, agent: own ? undefined : agent }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => res({ status: r.statusCode, body: b, late: r.headers['x-late'] || null, as: `${r.headers['content-type'] || ''} ${r.headers['content-disposition'] || ''}` })); }); q.on('error', rej); q.end(); });
  // (`landed`: the loopback's own time, for what must NOT have come; what must come is waited for: `here`)
  const seen = {}, note = (k, p) => { p.then((r) => { seen[k] = r; }, (e) => { seen[k] = { error: e.message }; }); return p; }, landed = () => new Promise((r) => setTimeout(r, 60)), here = (...ks) => untilFact(() => ks.every((k) => seen[k]), `the answers to ${ks.join(', ')}`);
  w.start(); await turn(); note('slow', get('/api/slow')); note('behind', get('/api/known')); note('agent', get('/api/agent/slow', { own: true })); note('begun', get('/api/begun', { own: true })); note('post', get('/api/slow', { method: 'POST', own: true })); note('host', get('/api/slow?host=h-1', { own: true })); note('named', get('/api/hosts/h-1/slow', { own: true })); note('file', get('/api/file-late', { own: true })); note('zip', get('/api/zip-late', { own: true })); await landed();
  await c.go(9e3); await landed(); const well = Object.keys(seen);
  const d = gate(); from(() => d.p.then(NOT_THERE)); await c.go(1e3); await c.go(20e3); await here('slow', 'behind', 'file', 'zip'); await landed();
  const s1 = seen.slow || {}, body = s1.body ? JSON.parse(s1.body) : {};
  ok(well.length === 0 && s1.status === 503 && body.code === 'storage_drive_away' && Number.isFinite(body.since) && /does not answer/.test(body.error) && !!seen.behind && seen.behind.status === 200, 'a page\'s question that waits for the drive holds its connection while nobody knows; the moment the drive is known to be away it is answered in its place, and the one behind it on that connection comes through', { well, slow: s1, behind: seen.behind });
  ok(!seen.agent && !seen.begun && !seen.post && !seen.host && !seen.named, 'left alone: an agent\'s, one whose answer has begun, one that changes something, and one about another machine', Object.keys(seen));
  ok(seen.zip.status === 503 && /^application\/json/.test(seen.zip.as) && !/attachment/.test(seen.zip.as) && JSON.parse(seen.zip.body).code === 'storage_drive_away', 'the word goes out as itself, not under the name and the type its handler had set for a file', seen.zip);
  const ran = runs; note('again', get('/api/slow')); await here('again'); ok(!!seen.again && seen.again.status === 503 && runs === ran, 'the same question once more, its handler still at the drive: answered at the door, and no second one stands there', { again: seen.again, ran, runs });
  const t = get('/api/late'); note('second', t); await landed(); await c.go(2e3); await landed(); const early = !!seen.second; await c.go(1e3); await here('second');
  ok(!early && !!seen.second && seen.second.status === 503, 'and one that is asked while it is away waits two and a half seconds, no longer', { early, second: seen.second });
  const n = get('/api/known'); const quick = await n; ok(quick.status === 200 && JSON.parse(quick.body).known === true, 'what the hub knows by heart is answered as ever', quick);
  from(NOT_THERE); g.open(); d.open(); await here('begun', 'agent', 'post'); await untilFact(() => late.filter((x) => x === 'said').length >= 2 && late.includes('ECONNABORTED'), 'what the handlers say too late');
  ok(late.filter((x) => x === 'said').length >= 2 && late.includes('ECONNABORTED') && !!seen.file && seen.file.status === 503 && crashed === null && seen.slow.late === null && !!seen.begun && seen.begun.body === 'one two' && !!seen.agent && seen.agent.status === 200 && !!seen.post && seen.post.status === 200, 'the drive is back: what the handlers say too late goes nowhere and breaks nothing, the others get their answer', { late, crashed: crashed && crashed.message, begun: seen.begun, agent: seen.agent, post: seen.post });
  const after = await get('/api/slow'); ok(after.status === 200 && JSON.parse(after.body).late === true && runs === ran + 1, '…and that connection serves on, to its handler again', { after, runs });
  w.stop(); agent.destroy(); srv.close();
}

{
  // WHAT WAITS FOR IT IN MEMORY (src/server/drive-gate.js) is told of this drive alone
  const says = (drives, at = { at: '/made-up/data' }) => J(DD.create({ dataDir: '/made-up/data', gate: { driveOf: () => at, facts: () => ({ waiting: 9, since: 1, drives }), on: () => () => { } } }).view().waiting), D1 = { at: '/made-up/data', waiting: 4, since: 7 }, D2 = { at: '/srv/mail', waiting: 5, since: 1 };
  ok(says([D2, D1]) === J({ calls: 4, since: 7 }) && says([D2]) === 'null' && says([D2], null) === 'null', 'the calls that wait for the data folder\'s drive are told, never those of another one', [says([D2, D1]), says([D2])]);
  // the gate tells its begin and its end; how many it has become in between, the ten-second look tells, where that is another number (主开发 r19569)
  const counts = async (Mod) => {
    let row = { at: '/made-up/data', waiting: 0, since: null }, hears = null; const c = clocks(), said = [], w = Mod.create({ dataDir: '/made-up/data', tell: (v) => said.push(v.waiting ? v.waiting.calls : 0), gate: { driveOf: () => ({ at: row.at }), facts: () => ({ drives: [row] }), on: (fn) => { hears = fn; return () => { }; } }, stat: () => new Promise(() => { }), table: NOT_THERE, land: async (p) => p, now: () => c.wall, steady: () => c.steady, set: c.set, clear: c.clear, log: { warn() { } } });
    w.start(); await turn(); await c.go(25e3); const away = said.splice(0).join(); row = { ...row, waiting: 1, since: 7 }; hears(); row = { ...row, waiting: 30 }; await c.go(30e3); w.stop(); return `${away} | ${said.join()}`;
  };
  const DDS = fs.readFileSync(path.join(REPO, 'src/server/data-drive.js'), 'utf8'), told = await counts(DD), once = await counts(mutantCopies('data-drive-count', REPO).load('src/server/data-drive.js', anchored(DDS, 'if (away && ((line() || {}).calls || 0) !== calls) told(); ', '', 'told at its begin alone'), 'told-at-its-begin'));
  ok(told === '0 | 1,30' && once === '0 | 1', 'one waits as the page is told, thirty a while later: the page is told so at the next look, and not again while the number stands. RED: it says one for as long as the drive is away', { told, once });
}
{
  // A HANDLER THAT ENDS IN AN ERROR, too late: express closes the connection of an answer that has begun, and by then the browser asks for something else on it
  const rides = async (Mod) => {
    const express = require('express'), { w, c, from } = watch({ Mod }), app = express(), g = gate(), d = gate(); app.set('env', 'test'); app.use((req, res, next) => w.guard(req, res, next));
    app.get('/api/fails-late', async (req, res, next) => { await g.p; next(new Error('of this leg')); }); app.get('/api/behind', async (req, res) => { res.write('one '); await g.p; await turn(); res.end('two'); });
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
    const get = (p, begun = null) => new Promise((res) => { const q = http.get({ host: '127.0.0.1', port: srv.address().port, path: p, agent }, (r) => { let b = ''; r.on('data', (x) => { b += x; if (begun) begun(); }); r.on('end', () => res(`${r.statusCode} ${b.slice(0, 7)}`)); r.on('error', (e) => res(e.code)); }); q.on('error', (e) => res(e.code)); });
    try { w.start(); await turn(); from(() => d.p.then(NOT_THERE)); await c.go(10e3); await c.go(21e3); let first = null; get('/api/fails-late').then((x) => { first = x; }); for (let i = 0; i < 400 && !first; i++) { await new Promise((r) => setTimeout(r, 5)); await c.go(500); }
      const on = gate(), behind = get('/api/behind', () => on.open()); await on.p; g.open(); return `${String(first).slice(0, 3)}, ${await behind}`; } finally { d.open(); w.stop(); agent.destroy(); srv.close(); }
  };
  const SRC2 = fs.readFileSync(path.join(REPO, 'src/server/data-drive.js'), 'utf8'), r = await rides(DD), rRed = await rides(mutantCopies('data-drive-rides', REPO).load('src/server/data-drive.js', anchored(SRC2, "if (req) res.once('finish',", "if (false) res.once('finish',", 'the socket stays its own'), 'socket-stays'));
  ok(r === '503, 200 one two', 'a handler that fails once its page has the word closes nothing: what the browser asked behind it on that connection comes whole', r); ok(rRed === '503, ECONNRESET', 'RED CONTROL: its connection is closed under the next answer', rRed);
}
{
  // LEFT ALONE: a question that has a bound and words of its own and is not about that drive has its own answer, here after four seconds, while the drive is away
  const TABLE = async () => '21 1 8:1 / / rw - ext4 /dev/made-up rw\n36 21 0:40 / /made-up/data rw - nfs4 far:/data rw\n';
  const four = async (urls, { Mod = DD, table = TABLE } = {}) => {
    const { w, c, from } = watch({ Mod, table }), g = gate(), got = []; w.start(); await turn(); await c.go(10e3); from(() => g.p.then(NOT_THERE)); await c.go(31e3);
    urls.forEach((url, i) => { const res = { headersSent: false, set() { }, removeHeader() { }, once() { }, status(n) { got[i] = n; return res; }, json() { res.headersSent = true; return res; } }; w.guard({ method: 'GET', originalUrl: url, query: Object.fromEntries(new URL('http://x' + url).searchParams) }, res, () => c.set(() => { if (!res.headersSent) { res.headersSent = true; got[i] = 200; } }, 4e3)); });
    await c.go(5e3); w.stop(); g.open(); await turn(); return got.join();
  };
  const ALONE = ['/api/files?path=/srv/big', '/api/file/stat?path=/srv/big&du=1', '/api/file/excel?path=/srv/a.xlsx', '/api/file/raw?path=/srv/a.png', '/api/download?path=/srv/a.iso', '/api/download-zip?path=/srv/big', '/api/archive/list?path=/srv/a.tar.gz', '/api/dir-complete?path=/srv/b&bases=["/srv"]', '/api/home-folders', '/api/files', '/api/files?path=/made-up/data-of-mine',
    '/api/channels/oauth/cb/made?code=1', '/api/channels/search/full?q=a', '/api/apps/search?q=a', '/api/browser/builds/available?lists=older', '/api/machine-mounts/m-1/not-uploaded'];
  const ITS = ['/api/sessions', '/api/files?path=/made-up/data', '/api/files?path=/made-up/data/notes', '/api/files?path=/srv/../made-up/data/x', '/api/archive/list?path=/made-up/data/a.tar', '/api/dir-complete?path=b&bases=["/made-up/data/x"]', '/api/filesystems?path=/srv/big', '/api/channels/oauth/status', '/api/machine-mounts'], all = (n, k) => Array(n).fill(k).join();
  const SRC3 = fs.readFileSync(path.join(REPO, 'src/server/data-drive.js'), 'utf8'), cut = mutantCopies('data-drive-alone', REPO).load('src/server/data-drive.js', anchored(anchored(SRC3, 'ELSEWHERE.test(url) || ', '', 'every road of somebody else'), '!row.paths || row.paths.some(onIt);', 'true;', 'every path'), 'cuts-all');
  const a = await four(ALONE), its = await four(ITS), aRed = await four(ALONE, { Mod: cut });
  ok(a === all(ALONE.length, 200), 'a listing, a folder\'s size, a workbook, a download, an archive on another drive, the home\'s folders, a sign-in\'s landing, a vendor\'s search, what a machine has not uploaded yet: each has its own answer after four seconds', a);
  ok(its === all(ITS.length, 503), '…and a path on the data folder\'s own mount, by whichever name, waits no longer than any other question of the page', its);
  ok(aRed === all(ALONE.length, 503), 'RED CONTROL: with that taken out every one of them is told that the drive with the data does not answer', aRed);
  const none = await four(['/api/files?path=/srv/big', '/api/files?path=/made-up/x'], { table: async () => { throw new Error('no such table'); } }); ok(none === '200,503', 'no table of mounts (macOS): what lies in the folder VibeSpace is installed in is taken to be on that drive', none);
}
{
  // ONE OF A KIND STANDS AT THE DRIVE: a page that is loaded again and again takes no thread more each time
  const reloads = async (Mod, { known = 31e3, gone = 0, wait = 4e3, answers = 0 } = {}) => {   // `gone`: the page is left after so long, without its answer · `answers`: its handler has one by itself, so much later
    const { w, c, from } = watch({ Mod }), g = gate(), codes = []; let stood = 0; w.start(); await turn(); from(() => g.p.then(NOT_THERE)); await c.go(known);
    for (let i = 0; i < 5; i++) { let left = null; const res = { headersSent: false, set() { }, once(ev, fn) { if (ev === 'close') left = fn; }, status(n) { codes.push(n); return res; }, json() { res.headersSent = true; return res; } }; w.guard({ method: 'GET', originalUrl: '/api/of-the-drive', query: {} }, res, () => { stood++; if (answers) c.set(() => res.json(), answers); }); await c.go(wait); if (gone && left) left(); }
    w.stop(); g.open(); await turn(); return { stood, codes: codes.join() };
  };
  const SRC1 = fs.readFileSync(path.join(REPO, 'src/server/data-drive.js'), 'utf8'), one = await reloads(DD), five = await reloads(mutantCopies('data-drive-guard', REPO).load('src/server/data-drive.js', anchored(SRC1, '    if (standing.has(ask) && silent()) return void instead(res);\n', '', 'no list of what stands there'), 'no-list'));
  ok(one.stood === 1 && one.codes === '503,503,503,503,503', 'five loads while the drive is away: each question is answered, and one of its kind stands at the drive', one); ok(five.stood === 5, 'RED CONTROL: without that list each load leaves one more there', five);
  const EARLY = { known: 10e3, gone: 1, wait: 1e3 }, quick = await reloads(DD, EARLY), quickRed = await reloads(mutantCopies('data-drive-guard', REPO).load('src/server/data-drive.js', anchored(SRC1, 'if (!res.headersSent && (away || first) && itsOwn(row)) later(', 'if (false) later(', 'who leaves is forgotten'), 'who-leaves'), EARLY);
  ok(quick.stood === 3 && quick.codes === '503,503', 'a person who reloads every second before anybody knows: from two and a half seconds on no load leaves one more there', quick); ok(quickRed.stood === 5, 'RED CONTROL: a page that left is forgotten, and its handler with it: one more each time', quickRed);
  const OWN = { gone: 1, wait: 1e3, answers: 2e3 }, own = await reloads(DD, OWN), ownRed = await reloads(mutantCopies('data-drive-guard', REPO).load('src/server/data-drive.js', anchored(SRC1, 'Math.max(0, answerMs - (steady() - row.at))', '0', 'who leaves counts at once'), 'at-once'), OWN);
  ok(own.stood === 5 && own.codes === '', 'a question that has its answer after two seconds (the list of conversations): the page that left before it takes it from nobody', own); ok(ownRed.codes.includes('503'), 'RED CONTROL: who leaves counts at once: the next page is refused what the hub knows', ownRed);
}
{
  // A PERSON'S READ BY POST (row B-fa62) is a question of the page like any other; what it asks for is a part of what stands there, and a POST that is no such read changes something and is let through
  const reads = async (Mod) => {
    const { w, c, from } = watch({ Mod }), g = gate(), codes = [], stood = []; w.start(); await turn(); from(() => g.p.then(NOT_THERE)); await c.go(31e3);
    const asks = [['/api/automation/keys/read'], ['/api/automation/keys/read'], ['/api/may-use/read', { key: 'claude:a' }], ['/api/may-use/read', { key: 'claude:b' }], ['/api/may-use/read', { key: 'claude:a' }], ['/api/channels/made/up/read', {}], ['/api/automation/keys', {}]];
    for (const [i, [url, body]] of asks.entries()) { codes[i] = 0; const res = { headersSent: false, set() { }, removeHeader() { }, once() { }, status(n) { codes[i] = n; return res; }, json() { res.headersSent = true; return res; } }; w.guard({ method: 'POST', originalUrl: url, query: {}, body }, res, () => stood.push(i)); await c.go(4e3); }
    w.stop(); g.open(); await turn(); return `${codes.join()} | ${stood.join()}`;
  };
  const SRC4 = fs.readFileSync(path.join(REPO, 'src/server/data-drive.js'), 'utf8'), MP = mutantCopies('data-drive-posts', REPO), LIST = /^const READ_BY_POST = (\/.*\/);$/m;
  const p = await reads(DD), never = await reads(MP.load('src/server/data-drive.js', anchored(SRC4, "req.method === 'POST' && READ_BY_POST.test(url.split('?')[0])", 'false', 'the page asks by GET alone'), 'get-alone')), blind = await reads(MP.load('src/server/data-drive.js', anchored(SRC4, 'JSON.stringify(req.body ?? null)', "''", 'what it asks for is not looked at'), 'by-address'));
  ok(p === '503,503,503,503,503,0,0 | 0,2,3,5,6', 'five reads by POST while the drive is away: each is answered, one of each kind stands there; a conversation marked as read and a key that is made go to their routes', p);
  ok(never === '0,0,0,0,0,0,0 | 0,1,2,3,4,5,6', 'RED CONTROL: with GET alone each of them waits for the drive and holds its connection', never); ok(blind === '503,503,503,503,503,0,0 | 0,2,5,6', 'RED CONTROL: by the address alone the question about the one conversation is refused for the other\'s', blind);
  const mine = LIST.exec(SRC4), pages = LIST.exec(fs.readFileSync(path.join(REPO, 'src/lib/shared-gets.js'), 'utf8')); ok(!!mine && !!pages && mine[1] === pages[1], 'which they are is the page\'s own closed list, word for word', { mine: mine && mine[1], pages: pages && pages[1] });
}

console.log('② THE WORDS');
{
  const L = await import(path.join(REPO, 'src/lib/data-drive-line.js')), I = await import(path.join(REPO, 'src/lib/i18n.js')), PT = await import(path.join(REPO, 'src/lib/page-time.js'));
  const now = new Date(2026, 11, 1, 15, 0).getTime(), at = (h, m, day = 1) => new Date(2026, 11, day, h, m).getTime(), hm = (h, m) => PT.clockOf(at(h, m));   // the page's own clock
  const away = L.driveWords({ away: { since: at(14, 3) } }, now), back = L.driveWords({ away: null, back: { from: at(14, 3), to: at(14, 37) } }, now);
  ok(away === `The drive that holds VibeSpace's data has not answered since ${hm(14, 3)}. Conversations wait until it does; your changes are saved then.` && back === `The drive answers again. It was away from ${hm(14, 3)} to ${hm(14, 37)}.`, 'the two sentences, in the person\'s own clock', { away, back });
  ok(L.driveWords(null) === null && L.driveWords({ away: null, back: null, net: true }) === null, 'nothing to say: no line');
  const old = L.driveWords({ away: { since: at(23, 50, 0) } }, now); ok(/Nov 30/.test(old) && old.includes(PT.stampAt(at(23, 50, 0), { words: true, now })), 'since yesterday: with the day', old);
  const u = (o) => ({ files: 3, since: at(14, 5), why: 'refused', ...o }), T = ' Files not saved yet: 3. Do not restart VibeSpace before they are.', say = (v) => L.driveWords({ away: null, back: null, ...v }, now);
  const S1 = `Some changes have not been saved since ${hm(14, 5)}: the drive that holds VibeSpace's data does not take them. They are saved when it does.`, S2 = `Some changes have not been saved since ${hm(14, 5)}: the drive that holds VibeSpace's data is full. They are saved when there is room again.`;
  const said = { gone: say({ away: { since: at(14, 3) }, unsaved: u({ why: 'no answer' }) }), no: say({ unsaved: u({ code: 'EROFS' }) }), full: say({ unsaved: u({ code: 'ENOSPC' }) }), quota: say({ unsaved: u({ code: 'EDQUOT' }) }), owner: say({ unsaved: u({ code: 'EACCES' }) }), hangs: say({ unsaved: u({ why: 'no answer' }) }), lands: say({ back: { from: at(14, 3), to: at(14, 37) }, unsaved: u({ why: 'no answer' }) }), still: say({ back: { from: at(14, 3), to: at(14, 37) }, unsaved: u({ code: 'ENOSPC' }) }) };
  ok(said.gone === away + T && said.lands === back + T, 'while files are not saved, the drive\'s own sentence says how many, and that a restart comes too early; just back, until they have landed', said);
  ok(said.no === S1 + T && said.hangs === S1 + T && said.full === S2 + T && said.quota === S2 + T && said.still === S2 + T, 'a drive that answers and takes no change has its own sentence, a full one says what cures it', said);
  const S3 = `Some changes have not been saved since ${hm(14, 5)}: VibeSpace is not allowed to write to its own data folder. They are saved when it is.`; ok(said.owner === S3 + T, 'a file that VibeSpace may not write is no word of the drive', said.owner);
  const w = say({ away: { since: at(14, 3) }, waiting: { calls: 26, since: at(14, 4) } }); ok(w === away + ' Reads and writes waiting for it: 26.', 'and how many reads and writes wait for it in memory', w);
  const nf = u({ code: 'ENOENT' }); ok(say({ unsaved: nf }) === null && say({ away: { since: at(14, 3) }, unsaved: nf }) === away && say({ back: { from: at(14, 3), to: at(14, 37) }, unsaved: nf }) === back, 'files whose folder was removed: that never ends while the hub runs, so nothing is said of a restart, and no line stands for it');
  ok(J([{ away: { since: 5 } }, { away: { since: 5 }, unsaved: null }, { away: null, back: { from: 5, to: 9 } }, { away: null }, null].map((v) => L.noteDataDrive(v))) === J([false, false, true, false, false]), 'the page is told once that the drive is back, and asks again then');
  // an answer that was on its way while a frame came is older than the frame; of two answers the one to the later ask counts
  const late = []; for (const say of [(v) => L.noteDataDrive(v), (v) => L.refreshDataDrive(async () => v)]) { L.noteDataDrive(null); let come; const first = L.refreshDataDrive(() => new Promise((r) => { come = r; })); await say({ away: { since: 5 }, unsaved: { files: 2, since: 5, why: 'no answer' } }); const said = L.driveSaysUnsaved(); come({ away: null, unsaved: null }); await first; late.push(said && L.driveSaysUnsaved() && L.noteDataDrive({ away: null })); }
  ok(J(late) === '[true,true]', 'an answer to the page\'s first question that comes behind a newer word changes nothing: the drive is still away', late);
  const CL = mutantCopies('data-drive-line', REPO), LR = await import(pathToFileURL(CL.write('src/lib/data-drive-line.js', anchored(fs.readFileSync(path.join(REPO, 'src/lib/data-drive-line.js'), 'utf8'), 'was !== frames || n < taken', 'false', 'whatever comes last'), 'last-wins', { esm: true })).href);
  let come; const first = LR.refreshDataDrive(() => new Promise((r) => { come = r; })); LR.noteDataDrive({ away: { since: 5 } }); come({ away: null }); await first; ok(LR.noteDataDrive({ away: null }) === false, 'RED CONTROL: whatever comes last is believed: the line is gone while the drive is away');
  // ONE OF THE TWO STANDING LINES SPEAKS of files that are not saved: the drive's, with the cause and how many; the strip of single stores keeps what is its own
  const SH = await import(path.join(REPO, 'src/lib/store-held.js')), strip = () => SH.unsavedSaidHere().map((x) => x.file).join(); SH.noteStoreUnsaved({ file: 'layouts.json', code: 'ENOSPC', since: 5 }); SH.noteStoreUnsaved({ file: 'layout-history', code: 'ENOSPC', since: 5, lost: 2 });
  const alone = strip(); L.noteDataDrive({ away: null, unsaved: { files: 3, since: 5, why: 'refused', code: 'ENOSPC' } }); const beside = strip(); L.noteDataDrive(null); const again = strip(); SH.noteStoreSaved('layouts.json'); SH.noteStoreSaved('layout-history');
  ok(alone === 'layouts.json,layout-history' && beside === 'layout-history' && again === alone, 'a full drive is said by its own line; the strip names what the storage refused where that line says nothing, and in any case the rollback points that are lost', { alone, beside, again });
  const D = {}; for (const l of ['zh', 'ja']) D[l] = (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default;
  const K = ["The drive that holds VibeSpace's data has not answered since {time}. Conversations wait until it does; your changes are saved then.", 'The drive answers again. It was away from {from} to {to}.', "Some changes have not been saved since {time}: the drive that holds VibeSpace's data does not take them. They are saved when it does.", "Some changes have not been saved since {time}: the drive that holds VibeSpace's data is full. They are saved when there is room again."];
  ok(K.every((k) => /磁盘/.test(D.zh[k]) && /网盘/.test(D.zh[`network drive::${k}`]) && /ディスク/.test(D.ja[k]) && /ネットワークドライブ/.test(D.ja[`network drive::${k}`])), 'Chinese and Japanese have both, and call a network drive one only where it is one', K.map((k) => [D.zh[k], D.zh[`network drive::${k}`]]));
  const W = "The drive that holds VibeSpace's data does not answer. Try again when it does.", O = 'Some changes have not been saved since {time}: VibeSpace is not allowed to write to its own data folder. They are saved when it is.';
  ok(/磁盘/.test(D.zh[W]) && /ディスク|ドライブ/.test(D.ja[W]) && /权限/.test(D.zh[O]) && /権限/.test(D.ja[O]) && [D.zh[O], D.ja[O]].every((x) => x.includes('{time}')), 'the word that stands in the place of an answer, and the one of a file that may not be written, in both', [D.zh[W], D.ja[W], D.zh[O], D.ja[O]]);
  ok(typeof I.tc === 'function' && ['zh', 'ja'].every((l) => /\{n\}/.test(D[l]['Files not saved yet: {n}. Do not restart VibeSpace before they are.'])), 'the page\'s own words, and the number of files in both');
}

console.log('③ THE PAGE\'S OWN FILES');
const up = setInterval(() => { }, 1000);   // (the keeper's own timer holds no process up; a hub has others)
const PF = require(path.join(REPO, 'src/server/page-files.js'));
let folders = 0;
function folder() {
  const pub = path.join(ROOT, 'p' + (++folders), 'public'), put = (rel, text) => { const p = path.join(pub, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); };
  put('index.html', '<link rel="stylesheet" href="/xterm.css"><link rel="stylesheet" href="/fonts.css"><script src="/bundle.js"></script><script src="/not-built.js"></script>'); put('fonts.css', '@font-face{src:url(/fonts/Made-400-latin.woff2)}'); put('fonts/Made-400-latin.woff2', 'font-bytes'); put('bundle.js', 'the first build'); put('brand/made.svg', '<svg/>');
  put('../node_modules/@xterm/xterm/css/xterm.css', '.xterm{}'); return { pub, put };
}
// THE DISK off the loop: every call under a folder of these legs waits while `away`
const raw = {}, disk = { away: null, out: 0, peak: 0, fault: '', cache: false, during: null };   // `fault`: it says no at once, by that code; `cache`: a name that is there is answered while the rest waits, as a mount does
for (const n of ['stat', 'readFile']) { raw[n] = fs.promises[n]; fs.promises[n] = async function (p, ...a) { if (disk.fault && String(p).startsWith(ROOT)) throw Object.assign(new Error('the drive\'s own'), { code: disk.fault }); if (!disk.away || !String(p).startsWith(ROOT) || (disk.cache && n === 'stat' && fs.existsSync(p))) { const said = await raw[n].call(this, p, ...a); if (disk.during) disk.during(n, p); return said; } disk.out++; disk.peak = Math.max(disk.peak, disk.out); try { await disk.away.p; } finally { disk.out--; } return raw[n].call(this, p, ...a); }; }
const cbStat = fs.stat; fs.stat = function (p, ...a) { if (!disk.away || !String(p).startsWith(ROOT)) return cbStat.call(this, p, ...a); disk.away.p.then(() => cbStat.call(this, p, ...a)); };   // (the static door asks so)
const goes = () => { disk.away = gate(); disk.peak = 0; }, comes = async () => { const g = disk.away; disk.away = null; g.open(); await diskAnswered(); };
const v = (html, name) => (new RegExp(`/${name.replace('.', '\\.')}\\?v=(\\d+)`).exec(html) || [])[1] || null;
{
  const { pub, put } = folder(), waits = [], pf = PF.create(pub, { later: (fn) => { waits.push(fn); return fn; }, clear() { } }); await pf.take();   // the bound lies in the leg's hand: it passes where the leg says so
  const a = await pf.page(); fs.utimesSync(path.join(pub, 'bundle.js'), 5e8, 5e8); put('bundle.js', 'the second build'); fs.utimesSync(path.join(pub, 'bundle.js'), 6e8, 6e8);
  const b = await pf.page(); await pf.take();   // (the set that this page asked for)
  ok(!!v(a, 'bundle.js') && v(b, 'bundle.js') === String(6e8 * 1000) && a !== b && /src="\/not-built\.js"/.test(b) && !!v(b, 'xterm.css'), 'each asset wears its own stamp, a new build is seen by the next page, and a file that is not there is named as it stands', { a: v(a, 'bundle.js'), b: v(b, 'bundle.js') });
  goes(); waits.length = 0; const asked = pf.page(); await turn(); const first = waits.length; waits.forEach((passes) => passes()); const c = await asked, d = await pf.page(), second = waits.length - first;
  ok(c === b && d === b, 'the drive is away: the same page, with the stamps of the build that is kept', { c: v(c, 'bundle.js') });
  ok(first === 1 && second === 0 && pf.facts().late && disk.peak === 1, 'the first one waits for its look until the bound, the next one not at all, and one look is out', { first, second, peak: disk.peak, facts: pf.facts() });
  await comes(); put('bundle.js', 'the third build'); fs.utimesSync(path.join(pub, 'bundle.js'), 7e8, 7e8); ok(v(await pf.page(), 'bundle.js') === String(7e8 * 1000), 'it answers again: the disk\'s own is served, and the build of meanwhile seen');
}
{
  // NOTHING IS KEPT YET (the first moments after a start) and the drive takes its time: the page comes late and whole. RED: a bound there too, and what the browser got was the raw file
  const early = async (Mod) => { const { pub } = folder(), pf = Mod.create(pub, { later: (fn) => { process.nextTick(fn); return null; }, clear() { } }); goes(); let said; const p = pf.page().then((x) => { said = x; }); await turn(20); const waits = said === undefined; await comes(); await p; return `${waits ? 'waits' : 'answered'}, ${said ? (v(said, 'bundle.js') ? 'whole' : 'raw') : 'nothing'}`; };
  const e = await early(PF), eRed = await early(mutantCopies('data-drive-early', REPO).load('src/server/page-files.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/page-files.js'), 'utf8'), "await (set ? within('page', readPage) : look('page', readPage))", "await within('page', readPage)", 'a bound with nothing kept'), 'bound-with-nothing'));
  ok(e === 'waits, whole' && eRed === 'answered, nothing', 'a page asked for before any set is kept waits for the drive and comes with its stamps (RED: a bound there leaves the raw file)', { e, eRed });
  const { pub } = folder(), big = PF.create(pub, { boundMs: 40, mostBytes: 10, log: { warn() { } } }); await big.take(); ok(big.facts().kept === 0, 'a set past its bound is not kept', big.facts());
}

{
  // A BUILD THAT IS UNDER WAY while the set is read: a file that moves under its own read, and one that moves behind it, before the last one is read
  const SRC2 = fs.readFileSync(path.join(REPO, 'src/server/page-files.js'), 'utf8'), MB = mutantCopies('data-drive-build', REPO), copy = (tag, a) => MB.load('src/server/page-files.js', anchored(SRC2, a, '', tag), tag);
  const built = async (Mod, when) => { const { pub, put } = folder(), pf = Mod.create(pub, { log: { warn() { } } }); disk.during = (n, p) => { if (n === when[0] && String(p).endsWith(when[1])) { disk.during = null; put('bundle.js', 'the next build, half of it'); fs.utimesSync(path.join(pub, 'bundle.js'), 9e8, 9e8); } }; try { await pf.take(); } finally { disk.during = null; } return pf.facts().kept; };
  const UNDER = ['readFile', 'bundle.js'], BEHIND = ['stat', 'made.svg'], u1 = await built(PF, UNDER), b1 = await built(PF, BEHIND), whole = await built(PF, ['stat', 'no such file']);
  const u2 = await built(MB.load('src/server/page-files.js', anchored(anchored(SRC2, '      if (after.mtimeMs !== before.mtimeMs || after.size !== before.size || body.length !== after.size) return false;\n', '', 'its own read'), '    for (const [name, f] of files) if (stampOf(await fs.promises.stat(at(name))) !== f.stamp) return null;', '    void 0;', 'the second look'), 'no-look'), UNDER), b2 = await built(copy('one-look', '    for (const [name, f] of files) if (stampOf(await fs.promises.stat(at(name))) !== f.stamp) return null;'), BEHIND);
  ok(u1 === 0 && b1 === 0 && whole === 6, 'a set is one build or it is not kept: a file that moves while it is read, and one that moves before the last file is read', { u1, b1, whole }); ok(u2 === 6 && b2 === 6, 'RED CONTROL: without those looks each is kept, two builds in one', { u2, b2 });
}

{
  // THE DRIVE SAYS NO AT ONCE (a mount whose program died), A MOUNT THAT ANSWERS OUT OF ITS CACHE, A DRIVE THAT IS ONLY SLOW: the kept build, and the new one with the next page
  const SRC3 = fs.readFileSync(path.join(REPO, 'src/server/page-files.js'), 'utf8'), MC = mutantCopies('data-drive-files', REPO), copy = (tag, ...pairs) => MC.load('src/server/page-files.js', pairs.reduce((s, [a, b]) => anchored(s, a, b, tag), SRC3), tag);
  const door = (pf, name = 'fonts.css') => new Promise((r) => { pf.serve({ method: 'GET', path: '/' + name, query: {} }, { set() { }, send: (b) => r(String(b)) }, () => r('the disk')); });
  const no = async (Mod) => { const { pub } = folder(), pf = Mod.create(pub, { boundMs: 40, log: { warn() { } } }); await pf.take(); disk.fault = 'ENOTCONN'; try { return { page: !!v(await pf.page(), 'bundle.js'), file: await door(pf) }; } finally { disk.fault = ''; } };
  const a = await no(PF), aRed = await no(copy('fault-as-an-answer', ["catch (e) { if (!isFault(e)) return null; }", 'catch (e) { return null; }'], ['(e) => !isFault(e)))', '() => true))']));
  ok(a.page && /@font-face/.test(a.file), 'a drive that says no at once: the page and its files come from memory all the same', a); ok(!aRed.page && aRed.file === 'the disk', 'RED CONTROL: a no taken for an answer: no page, and its files are asked of the dead drive', aRed);
  const cached = async (Mod) => { const { pub } = folder(), pf = Mod.create(pub, { boundMs: 40 }); await pf.take(); goes(); disk.cache = true; try { return await door(pf); } finally { disk.cache = false; await comes(); } };
  const c = await cached(PF), cRed = await cached(copy('a-known-name', ['at(`.is-the-drive-there-${process.pid}-${++n}`)', "at('index.html')"]));
  ok(/@font-face/.test(c), 'a mount that still answers for the names it knows is asked for one it does not: the file comes from memory', c); ok(cRed === 'the disk', 'RED CONTROL: asked for the page\'s own name, its cache answers, and the file is waited for at the drive', cRed);
  const slow = async (Mod) => { const { pub, put } = folder(), pf = Mod.create(pub, { later: (fn) => { process.nextTick(fn); return null; }, clear() { } }); await pf.take(); put('bundle.js', 'the next build'); fs.utimesSync(path.join(pub, 'bundle.js'), 8e8, 8e8); const seen = []; for (let i = 0; i < 2; i++) { seen.push(v(await pf.page(), 'bundle.js') === String(8e8 * 1000)); await diskAnswered(); await turn(); await diskAnswered(); } return seen.join(); };
  const s = await slow(PF), sRed = await slow(copy('taken-by-who-waited', ['.stamp !== v)) take();\n    return { html, stamps };', '.stamp !== v)) { /* nobody */ }\n    return { html, stamps };']));
  ok(s === 'false,true', 'a drive that is only slow: the page that came too early is the kept one, the next has the new build', s); ok(sRed === 'false,false', 'RED CONTROL: a look that came too late takes nothing: the old build until the hub starts anew', sRed);
}

console.log('④ THE STATIC DOOR');
{
  const { pub } = folder(), express = require('express'), SP = require(path.join(REPO, 'src/server/static-public.js')), app = express(); app.use(SP.create(pub)); app.use((req, res) => res.status(404).end('none'));
  const srv = await new Promise((r) => { const s = http.createServer(app).listen(0, '127.0.0.1', () => r(s)); });
  const get = (p, headers = {}) => new Promise((resolve, reject) => { http.get({ host: '127.0.0.1', port: srv.address().port, path: p, headers }, (res) => { let t = ''; res.on('data', (x) => { t += x; }); res.on('end', () => resolve({ status: res.statusCode, text: t, etag: res.headers.etag, type: res.headers['content-type'], keep: res.headers['cache-control'], modified: res.headers['last-modified'], at: res.headers.location || null })); }).on('error', reject); });
  try {
    await PF.of(pub).take(); const own = String(Math.floor(fs.statSync(path.join(pub, 'bundle.js')).mtimeMs)), ASKS = [`/bundle.js?v=${own}`, '/fonts.css', '/fonts/Made-400-latin.woff2', '/brand/made.svg'];
    const well = []; for (const p of ASKS) well.push(await get(p));
    const was = fs.statSync, loop = []; fs.statSync = Object.assign(function (p, ...a) { if (String(p).startsWith(pub)) loop.push(path.basename(String(p))); return was.call(this, p, ...a); }, was);
    let stale, away = [], again, xterm; try { stale = await get('/bundle.js?v=1'); goes(); for (const p of ASKS) away.push(await get(p)); again = await get(ASKS[0], { 'If-None-Match': away[0].etag }); xterm = await get('/xterm.css'); } finally { fs.statSync = was; if (disk.away) await comes(); }
    ok(well.every((r) => r.status === 200) && J(away) === J(well), 'while the drive is away the page\'s own files come from memory, byte for byte and under the same headers', { well, away });
    ok(again.status === 304 && xterm.status === 200 && xterm.text === '.xterm{}', 'a browser that has them is told so; the terminal\'s style comes as well', { again: again.status, xterm });
    ok(stale.status === 302 && stale.at === `/bundle.js?v=${own}` && loop.length === 0, 'an older build\'s address goes to the file\'s own, and nothing was asked on the hub\'s thread', { stale, loop });
    // THE HUB'S OWN ROADS ARE NO FILES: with the drive away a question under /api (/dav, /proxy) comes to its route at once. RED: the door as it stood, which looked for a file of that name first
    const door = async (Mod) => {
      const looked = [], stat = fs.stat; fs.stat = function (p, ...a) { if (!String(p).startsWith(pub)) return stat.call(this, p, ...a); looked.push(path.relative(pub, String(p))); };   // (no answer, as the drive gives none)
      const mw = Mod.create(pub), came = []; try { for (const p of ['/api/sessions', '/dav/a/b.txt', '/proxy/x', '/apis.js']) mw({ method: 'GET', path: p, url: p, originalUrl: p, query: {}, headers: {} }, { setHeader() { }, getHeader() { }, on() { }, set() { } }, () => came.push(p)); await new Promise((r) => setTimeout(r, 20)); } finally { fs.stat = stat; }
      return { came: came.join(), looked: looked.join() };
    };
    const SRC4 = fs.readFileSync(path.join(REPO, 'src/server/static-public.js'), 'utf8'), roads = await door(SP), roadsRed = await door(mutantCopies('data-drive-roads', REPO).load('src/server/static-public.js', anchored(SRC4, ' || ROADS_RE.test(req.path)', '', 'roads'), 'roads'));
    ok(roads.came === '/api/sessions,/dav/a/b.txt,/proxy/x' && roads.looked === 'apis.js', 'a question under the hub\'s own roads is never looked for among the page\'s files; a file\'s name still is', roads);
    ok(roadsRed.came === '' && roadsRed.looked === 'api/sessions,dav/a/b.txt,proxy/x,apis.js', 'RED CONTROL: the door that looks first: not one of the questions comes to its route', roadsRed);
    const seen = []; fs.statSync = Object.assign(function (p, ...a) { if (String(p).startsWith(pub)) seen.push(path.basename(String(p))); return was.call(this, p, ...a); }, was); try { SP.ownStamp(pub, { method: 'GET', path: '/bundle.js', query: { v: '1' } }); } finally { fs.statSync = was; }
    ok(seen.length === 1, 'RED CONTROL: the stamp asked as the release\'s door did stands on the thread, and is counted', seen);
  } finally { srv.close(); }
}
for (const n of Object.keys(raw)) fs.promises[n] = raw[n]; fs.stat = cbStat;

console.log('⑤ A WINDOW THAT IS OPENED');
{
  // its conversation has no transcript in the home: the copies of other machines' lie on the data's drive, and their folder is asked beside the hub's thread
  const ID = '5ca1ab1e-0000-4000-8000-00000000d00d', asks = async (SS) => {
    const was = { s: fs.readdirSync, d: fs.promises.readdir, a: fs.promises.access }, seen = { loop: 0, beside: 0, copy: '' }, far = (p) => /remote-jsonl$/.test(String(p));
    fs.readdirSync = function (p, ...x) { if (far(p)) { seen.loop++; return []; } return was.s.call(this, p, ...x); }; fs.promises.readdir = async function (p, ...x) { if (far(p)) { seen.beside++; return ['h-1']; } return was.d.call(this, p, ...x); };
    fs.promises.access = async function (p, ...x) { if (/remote-jsonl/.test(String(p))) { seen.copy = path.basename(path.dirname(String(p))) + '/' + path.basename(String(p)); return undefined; } return was.a.call(this, p, ...x); };
    try { await SS.warmSessionJsonlAsync(ID, path.join(ROOT, 'nowhere')); } finally { fs.readdirSync = was.s; fs.promises.readdir = was.d; fs.promises.access = was.a; } return seen;
  };
  const a = await asks(require(path.join(REPO, 'src/session-store.js'))), b = await asks(mutantCopies('data-drive-copies', REPO).load('src/session-store.js', anchored(fs.readFileSync(path.join(REPO, 'src/session-store.js'), 'utf8'), '{ copies: false }) || await copyOf(claudeSessionId);', '{ copies: true });', 'the copies on the thread'), 'on-the-thread'));
  ok(a.loop === 0 && a.beside === 1 && a.copy === `h-1/${ID}.jsonl`, 'the copies\' folder is asked beside the thread, and a copy is found there', a); ok(b.loop === 1 && b.beside === 0, 'RED CONTROL: as it stood, on the thread', b);
  // …and that folder gives no answer: «no answer yet» is not «no copy», and whoever then reads the conversation on the thread does not ask it there
  const silent = async (SS, id) => {
    const was = { s: fs.readdirSync, d: fs.promises.readdir, t: globalThis.setTimeout }, g = gate(), far = (p) => /remote-jsonl$/.test(String(p)); let loop = 0; const says = (l) => `${l.notLoaded ? 'not loaded' : 'empty'}${l.storageHung ? ', its storage' : ''}`;
    fs.readdirSync = function (p, ...x) { if (far(p)) { loop++; return []; } return was.s.call(this, p, ...x); }; fs.promises.readdir = async function (p, ...x) { if (far(p)) { await g.p; return []; } return was.d.call(this, p, ...x); };
    globalThis.setTimeout = (fn, ms, ...x) => was.t(fn, ms === 2000 ? 1 : ms, ...x);   // (the look's bound)
    try { await SS.warmSessionJsonlAsync(id, path.join(ROOT, 'nowhere')); const first = `${says(SS.parseSessionJsonl(id, path.join(ROOT, 'nowhere')))} ${loop}`; g.open(); await turn(20); return `${first} | ${says(SS.parseSessionJsonl(id, path.join(ROOT, 'nowhere')))}`; } finally { g.open(); fs.readdirSync = was.s; fs.promises.readdir = was.d; globalThis.setTimeout = was.t; }
  };
  const SS1 = fs.readFileSync(path.join(REPO, 'src/session-store.js'), 'utf8'), c = await silent(require(path.join(REPO, 'src/session-store.js')), ID.replace('d00d', 'd00e')), d = await silent(mutantCopies('data-drive-late', REPO).load('src/session-store.js', anchored(SS1, 'const late = copiesLate > 0,', 'const late = false,', 'no answer is no copy'), 'late-is-none'), ID.replace('d00d', 'd00f'));
  ok(c === 'not loaded, its storage 0 | empty', 'a folder of copies that gives no answer: the conversation is not loaded, its storage is named, and the thread never asks it; once it has answered, there is none', c); ok(d === 'empty 1 | empty', 'RED CONTROL: taken for «no copy»: asked on the thread, and an empty conversation', d);
}

console.log('⑥ THE DOORS A PAGE ASKS FOR ONCE');
{
  // whether there are apps here, and a desktop: asked at the page's load. The drive's word is no answer: their own pauses run, and the drive's return asks them again (the socket never dropped)
  const APP = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8'), LAUNCH = fs.readFileSync(path.join(REPO, 'src/lib/desktop-app-launcher.js'), 'utf8'), cutOf = (src, re, what) => { const m = re.exec(src); if (!m) throw new Error(`ANCHOR: ${what}`); return m[1]; };
  const doors = async ({ app = APP, launch = LAUNCH } = {}) => {
    let away = true; const pauses = [], button = { style: { display: 'none' } }, AWAY = { error: 'said', code: 'storage_drive_away' }, answers = { '/api/vnc/status': { available: true }, '/api/desktop/apps': { availability: { backend: 'made-up' } } }, asked = [];
    const fetchJson = async (url) => { asked.push(url); return away ? AWAY : answers[url] || null; }, later = (fn, ms) => { pauses.push(ms); }, page = new Function('fetchJson', 'document', 'setTimeout', `return { ${cutOf(app, /(\n  _probeVncAvailability\(attempt = 0\) \{[\s\S]*?\n  \}\n)/, 'the desktop\'s probe')} };`)(fetchJson, { getElementById: () => button }, later);
    page.settings = { get: () => undefined }; page._desktopAppsAvailable = false;
    new Function('fetchJson', 'app', 'setTimeout', cutOf(launch, /(\n  const probe = \(attempt = 0\) => \{[\s\S]*?\n  \};\n  probe\(\);\n  app\._probeDesktopApps = [^\n]*\n)/, 'the apps\' probe'))(fetchJson, page, later); page._probeVncAvailability(); await turn();
    const state = () => `desktop ${page._vncAvailable ? 'shown' : 'hidden'}, apps ${page._desktopAppsAvailable ? 'shown' : page._desktopAppsKnown ? 'none here' : 'not known'}`, during = `${state()}, ${pauses.filter((ms) => ms === 3000).length} asked again later`;
    away = false; new Function('fetchJson', 'refreshStoreHolds', 'refreshHeldLists', 'refreshDataDrive', cutOf(app, /this\._askAgain = \(\) => \{([\s\S]*?)\n    \};/, 'what a page asks again')).call(page, fetchJson, () => { }, async () => { }, () => { }); await turn();
    return { during, back: `${state()}${button.style.display === '' ? '' : ', no button'}` };
  };
  const at = await doors(), CODE = " || d.code === 'storage_drive_away'", asAnswer = await doors({ app: anchored(APP, CODE, '', 'the word as an answer'), launch: anchored(anchored(LAUNCH, CODE, '', 'the word as an answer'), "if (m && m.code === 'storage_drive_away') throw new Error('probe failed'); ", '', 'nor that of the machines') });
  ok(at.during === 'desktop hidden, apps not known, 2 asked again later' && at.back === 'desktop shown, apps shown', 'a page loaded while the drive is away does not take its word for «no»; when the drive is back both doors are there', at);
  ok(asAnswer.during === 'desktop hidden, apps none here, 0 asked again later', 'RED CONTROL: the word read as an answer: «no apps here», and nobody asks again', asAnswer);
  const forgot = await doors({ app: anchored(anchored(APP, '      if (!this._vncAvailable) this._probeVncAvailability();   // the doors', '      // the doors', 'the desktop is not asked again'), '      try { this._probeDesktopApps?.(); } catch { }\n', '', 'nor the apps') });
  ok(forgot.back === 'desktop hidden, apps not known, no button', 'RED CONTROL: two that are not among what a page asks again: gone until the next load', forgot);
  ok(/if \(noteDataDrive\(msg\)\) this\._askAgain\?\.\(\);/.test(APP), 'the drive\'s return is what asks again');
}

console.log('⑦ WHAT THE END OF A PAGE\'S CONNECTION ASKS FOR IS READ AT ITS BEGIN');
{
  // a page is reloaded while the drive with VibeSpace is away: the old page's connection ends, and a part of the program read for the first time then holds the hub until the drive is back
  const WH = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8'), named = (t) => [...new Set([...t.matchAll(/require\('([^']+)'\)/g)].map((m) => m[1]))], AT = "  wss.on('connection', (ws, req) => {\n", END = "    ws.on('close', () => {\n";
  const late = (t) => { const [a, b, c] = [t.indexOf(AT), t.indexOf("    ws.on('message', async (raw) => {\n"), t.indexOf(END)]; if (!(a > 0 && b > a && c > b)) return ['the begin and the end of a connection were not found']; const known = new Set([...named(t.slice(a, b)), ...named(t.split('\n').filter((l) => /^const /.test(l)).join('\n'))]); return named(t.slice(c, t.indexOf('\n    });\n', c))).filter((m) => !known.has(m)); };
  const LINE = (/^ {4}try \{ require\('\.\/server\/claude-signin\.js'\);.*\n/m.exec(WH) || [''])[0], before = anchored(anchored(WH, LINE, '', 'the line goes'), AT, LINE + AT, 'read as the hub starts its door');
  ok(late(WH).length === 0 && named(WH.slice(WH.indexOf(END))).length > 0, 'each part its end asks for was read as it began, or as the hub started', late(WH));
  ok(J(late(before)) === J(['./server/claude-signin.js', './server/interactive-door.js']), 'RED CONTROL: the same line outside the connection, where it stood after a join of two changes (主开发 r19338): two parts are read at its end', late(before));
}
clearInterval(up);
report();
