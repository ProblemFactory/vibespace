#!/usr/bin/env node
// test-data-drive — row B-e5ba, cure 2, unit 3 (主开发 r18781), lane hub-loop-stalls: THE DRIVE THAT HOLDS VIBESPACE'S DATA DOES NOT ANSWER, AND THE PAGE SAYS IT.
//   ① the watch (src/server/data-drive.js): one look out at a time; said after twenty seconds without an answer, from the instant of the first look; told once; one answered look
//     ends it, with from when to when, and that goes some minutes later; a fault of the drive's is no answer; a machine that slept is no drive that was away
//     while it is away a page's question gets an answer in the drive's place, one that has begun, an agent's and one about another machine are left alone, and what a handler says too late
//     goes nowhere; the same question again takes no second thread. RED: the guard without its list of what stands there
//   ② the words (src/lib/data-drive-line.js): the two sentences, the day where it was not today, a network drive's own word in Chinese and Japanese
//   ③ the page's own files (src/server/page-files.js): from the disk while it answers, a new build seen at once; from memory while it does not, whole: the page, what it names, the fonts;
//     nobody waits twice; one look is out; a build that is under way, and a set past its bound, are not kept. The same where the drive says no at once, where a mount answers out of its
//     cache, and where it is only slow (the new build comes with the next page). RED: the three copies without those
//   ④ the static door serves them so (src/server/static-public.js), and asks nothing of the disk on the hub's thread; RED CONTROL: the release's door; and a question under the hub's own roads
//     (/api, /dav, /proxy) is no file: it comes to its route without a look at the disk
// The clocks are handed in, the disk is in the leg's hand; no leg waits for a real minute.
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { diskAnswered, untilFact } from './lib/disk-answers.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), ROOT = scratchDir('data-drive'), J = JSON.stringify;
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { p, open }; }, turn = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

console.log('① THE WATCH');
const DD = require(path.join(REPO, 'src/server/data-drive.js'));
/** a clock in the leg's hand: `go(ms)` fires what is due, in its order; `sleep(ms)`: the wall goes on and the steady clock stands */
const clocks = () => { const c = { wall: Date.UTC(2026, 11, 1, 12, 0, 0), steady: 1000, timers: [] }; return Object.assign(c, { set: (fn, ms) => { const t = { fn, at: c.steady + ms, off: false }; c.timers.push(t); return t; }, clear: (t) => { t.off = true; },
  go: async (ms) => { const to = c.steady + ms; for (;;) { const t = c.timers.filter((x) => !x.off && x.at <= to).sort((a, b) => a.at - b.at)[0]; if (!t) break; t.off = true; c.wall += t.at - c.steady; c.steady = t.at; t.fn(); await turn(); } c.wall += to - c.steady; c.steady = to; await turn(); }, sleep: (ms) => { c.wall += ms; } }); };
const NOT_THERE = () => Promise.reject(Object.assign(new Error('not there'), { code: 'ENOENT' }));
function watch({ verdict = async () => ({ state: 'local' }), writer = null, Mod = DD } = {}) {
  const c = clocks(), told = [], asks = []; let answer = NOT_THERE;
  const w = Mod.create({ dataDir: '/made-up/data', tell: (v) => told.push(JSON.parse(J(v))), verdict, writer, stat: (p) => { asks.push(p); return answer(p); }, now: () => c.wall, steady: () => c.steady, set: c.set, clear: c.clear, log: { warn() { } } });
  return { w, c, told, asks, from: (fn) => { answer = fn; } };
}
{
  const { w, c, told, asks, from } = watch(); w.start(); await turn(); await c.go(60e3);
  ok(asks.length === 7 && new Set(asks).size === 7 && told.length === 0 && J(w.view()) === J({ away: null, unsaved: null, back: null, net: false }), 'all is well: a look every ten seconds, each for a name nobody asked before, and nobody is told anything', { asks: asks.length, told });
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
  // WHAT IS NOT SAVED: the store writer's fact, heard when it moves, read when a page asks
  let fact = null, hear = null; const { w, c, told } = watch({ writer: { notTaken: () => fact, onNotTaken: (fn) => { hear = fn; return () => { hear = null; }; } } });
  const early = hear; w.start(); await turn(); await c.go(30e3); const quiet = told.length;
  fact = { files: 3, sinceMs: 77, why: 'no answer' }; hear(fact); fact = { files: 2, sinceMs: 77, why: 'refused', code: 'ENOSPC' }; hear(fact); const live = w.view(); fact = null; hear(null);
  ok(early === null && quiet === 0 && J(told.map((v) => v.unsaved)) === J([{ files: 3, since: 77, why: 'no answer' }, { files: 2, since: 77, why: 'refused', code: 'ENOSPC' }, null]) && J(live.unsaved) === J(told[1].unsaved) && told.every((v) => v.away === null), 'what the store writer says of the files that are not saved goes to the pages as it moves, beside the look: that drive answers', { told, live });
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
  app.get('/api/begun', async (req, res) => { res.write('one '); await g.p; res.end('two'); });
  app.post('/api/slow', async (req, res) => { await g.p; res.json({ late: 'post' }); });
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 }), port = srv.address().port;
  const get = (p, { method = 'GET', own = false } = {}) => new Promise((res, rej) => { const q = http.request({ host: '127.0.0.1', port, path: p, method, agent: own ? undefined : agent }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => res({ status: r.statusCode, body: b, late: r.headers['x-late'] || null })); }); q.on('error', rej); q.end(); });
  const seen = {}, note = (k, p) => { p.then((r) => { seen[k] = r; }, (e) => { seen[k] = { error: e.message }; }); return p; }, landed = () => new Promise((r) => setTimeout(r, 60));
  w.start(); await turn(); note('slow', get('/api/slow')); note('behind', get('/api/known')); note('agent', get('/api/agent/slow', { own: true })); note('begun', get('/api/begun', { own: true })); note('post', get('/api/slow', { method: 'POST', own: true })); note('host', get('/api/slow?host=h-1', { own: true })); note('named', get('/api/hosts/h-1/slow', { own: true })); note('file', get('/api/file-late', { own: true })); await landed();
  await c.go(9e3); await landed(); const well = Object.keys(seen);
  const d = gate(); from(() => d.p.then(NOT_THERE)); await c.go(1e3); await c.go(20e3); await landed();
  const s1 = seen.slow || {}, body = s1.body ? JSON.parse(s1.body) : {};
  ok(well.length === 0 && s1.status === 503 && body.code === 'storage_drive_away' && Number.isFinite(body.since) && /does not answer/.test(body.error) && !!seen.behind && seen.behind.status === 200, 'a page\'s question that waits for the drive holds its connection while nobody knows; the moment the drive is known to be away it is answered in its place, and the one behind it on that connection comes through', { well, slow: s1, behind: seen.behind });
  ok(!seen.agent && !seen.begun && !seen.post && !seen.host && !seen.named, 'left alone: an agent\'s, one whose answer has begun, one that changes something, and one about another machine', Object.keys(seen));
  const ran = runs; note('again', get('/api/slow')); await landed(); ok(!!seen.again && seen.again.status === 503 && runs === ran, 'the same question once more, its handler still at the drive: answered at the door, and no second one stands there', { again: seen.again, ran, runs });
  const t = get('/api/late'); note('second', t); await landed(); await c.go(2e3); await landed(); const early = !!seen.second; await c.go(1e3); await landed();
  ok(!early && !!seen.second && seen.second.status === 503, 'and one that is asked while it is away waits two and a half seconds, no longer', { early, second: seen.second });
  const n = get('/api/known'); const quick = await n; ok(quick.status === 200 && JSON.parse(quick.body).known === true, 'what the hub knows by heart is answered as ever', quick);
  from(NOT_THERE); g.open(); d.open(); await landed(); await landed();
  ok(late.filter((x) => x === 'said').length >= 2 && late.includes('ECONNABORTED') && !!seen.file && seen.file.status === 503 && crashed === null && seen.slow.late === null && !!seen.begun && seen.begun.body === 'one two' && !!seen.agent && seen.agent.status === 200 && !!seen.post && seen.post.status === 200, 'the drive is back: what the handlers say too late goes nowhere and breaks nothing, the others get their answer', { late, crashed: crashed && crashed.message, begun: seen.begun, agent: seen.agent, post: seen.post });
  const after = await get('/api/slow'); ok(after.status === 200 && JSON.parse(after.body).late === true && runs === ran + 1, '…and that connection serves on, to its handler again', { after, runs });
  w.stop(); agent.destroy(); srv.close();
}

{
  // ONE OF A KIND STANDS AT THE DRIVE: a page that is loaded again and again takes no thread more each time
  const reloads = async (Mod, { known = 31e3, gone = 0, wait = 4e3, answers = 0 } = {}) => {   // `gone`: the page is left after so long, without its answer · `answers`: its handler has one by itself, so much later
    const { w, c, from } = watch({ Mod }), g = gate(), codes = []; let stood = 0; w.start(); await turn(); from(() => g.p.then(NOT_THERE)); await c.go(known);
    for (let i = 0; i < 5; i++) { let left = null; const res = { headersSent: false, set() { }, once(ev, fn) { if (ev === 'close') left = fn; }, status(n) { codes.push(n); return res; }, json() { res.headersSent = true; return res; } }; w.guard({ method: 'GET', originalUrl: '/api/of-the-drive', query: {} }, res, () => { stood++; if (answers) c.set(() => res.json(), answers); }); await c.go(wait); if (gone && left) left(); }
    w.stop(); g.open(); await turn(); return { stood, codes: codes.join() };
  };
  const SRC1 = fs.readFileSync(path.join(REPO, 'src/server/data-drive.js'), 'utf8'), one = await reloads(DD), five = await reloads(mutantCopies('data-drive-guard', REPO).load('src/server/data-drive.js', anchored(SRC1, '    if (standing.has(url) && silent()) return void instead(res);\n', '', 'no list of what stands there'), 'no-list'));
  ok(one.stood === 1 && one.codes === '503,503,503,503,503', 'five loads while the drive is away: each question is answered, and one of its kind stands at the drive', one); ok(five.stood === 5, 'RED CONTROL: without that list each load leaves one more there', five);
  const EARLY = { known: 10e3, gone: 1, wait: 1e3 }, quick = await reloads(DD, EARLY), quickRed = await reloads(mutantCopies('data-drive-guard', REPO).load('src/server/data-drive.js', anchored(SRC1, 'if (!res.headersSent && (away || first)) later(', 'if (false) later(', 'who leaves is forgotten'), 'who-leaves'), EARLY);
  ok(quick.stood === 3 && quick.codes === '503,503', 'a person who reloads every second before anybody knows: from two and a half seconds on no load leaves one more there', quick); ok(quickRed.stood === 5, 'RED CONTROL: a page that left is forgotten, and its handler with it: one more each time', quickRed);
  const OWN = { gone: 1, wait: 1e3, answers: 2e3 }, own = await reloads(DD, OWN), ownRed = await reloads(mutantCopies('data-drive-guard', REPO).load('src/server/data-drive.js', anchored(SRC1, 'Math.max(0, answerMs - (steady() - row.at))', '0', 'who leaves counts at once'), 'at-once'), OWN);
  ok(own.stood === 5 && own.codes === '', 'a question that has its answer after two seconds (the list of conversations): the page that left before it takes it from nobody', own); ok(ownRed.codes.includes('503'), 'RED CONTROL: who leaves counts at once: the next page is refused what the hub knows', ownRed);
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
  const said = { gone: say({ away: { since: at(14, 3) }, unsaved: u({ why: 'no answer' }) }), no: say({ unsaved: u({ code: 'EROFS' }) }), full: say({ unsaved: u({ code: 'ENOSPC' }) }), quota: say({ unsaved: u({ code: 'EDQUOT' }) }), hangs: say({ unsaved: u({ why: 'no answer' }) }), lands: say({ back: { from: at(14, 3), to: at(14, 37) }, unsaved: u({ why: 'no answer' }) }), still: say({ back: { from: at(14, 3), to: at(14, 37) }, unsaved: u({ code: 'ENOSPC' }) }) };
  ok(said.gone === away + T && said.lands === back + T, 'while files are not saved, the drive\'s own sentence says how many, and that a restart comes too early; just back, until they have landed', said);
  ok(said.no === S1 + T && said.hangs === S1 + T && said.full === S2 + T && said.quota === S2 + T && said.still === S2 + T, 'a drive that answers and takes no change has its own sentence, a full one says what cures it', said);
  const nf = u({ code: 'ENOENT' }); ok(say({ unsaved: nf }) === null && say({ away: { since: at(14, 3) }, unsaved: nf }) === away && say({ back: { from: at(14, 3), to: at(14, 37) }, unsaved: nf }) === back, 'files whose folder was removed: that never ends while the hub runs, so nothing is said of a restart, and no line stands for it');
  ok(J([{ away: { since: 5 } }, { away: { since: 5 }, unsaved: null }, { away: null, back: { from: 5, to: 9 } }, { away: null }, null].map((v) => L.noteDataDrive(v))) === J([false, false, true, false, false]), 'the page is told once that the drive is back, and asks again then');
  const D = {}; for (const l of ['zh', 'ja']) D[l] = (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default;
  const K = ["The drive that holds VibeSpace's data has not answered since {time}. Conversations wait until it does; your changes are saved then.", 'The drive answers again. It was away from {from} to {to}.', "Some changes have not been saved since {time}: the drive that holds VibeSpace's data does not take them. They are saved when it does.", "Some changes have not been saved since {time}: the drive that holds VibeSpace's data is full. They are saved when there is room again."];
  ok(K.every((k) => /磁盘/.test(D.zh[k]) && /网盘/.test(D.zh[`network drive::${k}`]) && /ディスク/.test(D.ja[k]) && /ネットワークドライブ/.test(D.ja[`network drive::${k}`])), 'Chinese and Japanese have both, and call a network drive one only where it is one', K.map((k) => [D.zh[k], D.zh[`network drive::${k}`]]));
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
const raw = {}, disk = { away: null, out: 0, peak: 0, fault: '', cache: false };   // `fault`: it says no at once, by that code; `cache`: a name that is there is answered while the rest waits, as a mount does
for (const n of ['stat', 'readFile']) { raw[n] = fs.promises[n]; fs.promises[n] = async function (p, ...a) { if (disk.fault && String(p).startsWith(ROOT)) throw Object.assign(new Error('the drive\'s own'), { code: disk.fault }); if (!disk.away || !String(p).startsWith(ROOT) || (disk.cache && n === 'stat' && fs.existsSync(p))) return raw[n].call(this, p, ...a); disk.out++; disk.peak = Math.max(disk.peak, disk.out); try { await disk.away.p; } finally { disk.out--; } return raw[n].call(this, p, ...a); }; }
const goes = () => { disk.away = gate(); disk.peak = 0; }, comes = async () => { const g = disk.away; disk.away = null; g.open(); await diskAnswered(); };
const v = (html, name) => (new RegExp(`/${name.replace('.', '\\.')}\\?v=(\\d+)`).exec(html) || [])[1] || null;
{
  const { pub, put } = folder(), waits = [], pf = PF.create(pub, { boundMs: 40, later: (fn, ms) => { waits.push(ms); return setTimeout(fn, ms); } }); await pf.take();
  const a = await pf.page(); fs.utimesSync(path.join(pub, 'bundle.js'), 5e8, 5e8); put('bundle.js', 'the second build'); fs.utimesSync(path.join(pub, 'bundle.js'), 6e8, 6e8);
  const b = await pf.page(); await untilFact(() => pf.facts().bytes > 0, 'the set'); await diskAnswered();
  ok(!!v(a, 'bundle.js') && v(b, 'bundle.js') === String(6e8 * 1000) && a !== b && /src="\/not-built\.js"/.test(b) && !!v(b, 'xterm.css'), 'each asset wears its own stamp, a new build is seen by the next page, and a file that is not there is named as it stands', { a: v(a, 'bundle.js'), b: v(b, 'bundle.js') });
  goes(); waits.length = 0; const c = await pf.page(), first = waits.length, d = await pf.page(), second = waits.length - first;
  ok(c === b && d === b, 'the drive is away: the same page, with the stamps of the build that is kept', { c: v(c, 'bundle.js') });
  ok(first === 1 && second === 0 && pf.facts().late && disk.peak === 1, 'the first one waits for its look until the bound, the next one not at all, and one look is out', { first, second, peak: disk.peak, facts: pf.facts() });
  await comes(); put('bundle.js', 'the third build'); fs.utimesSync(path.join(pub, 'bundle.js'), 7e8, 7e8); ok(v(await pf.page(), 'bundle.js') === String(7e8 * 1000), 'it answers again: the disk\'s own is served, and the build of meanwhile seen');
}
{
  const { pub } = folder(), pf = PF.create(pub, { boundMs: 40 }); goes(); const none = await pf.page(); await comes(); ok(none === null, 'a drive that never answered since the start: nothing is kept, and the page says so by its absence, as before');
  const big = PF.create(pub, { boundMs: 40, mostBytes: 10, log: { warn() { } } }); await big.take(); ok(big.facts().kept === 0, 'a set past its bound is not kept', big.facts());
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
  const get = (p, headers = {}) => new Promise((resolve, reject) => { http.get({ host: '127.0.0.1', port: srv.address().port, path: p, headers }, (res) => { let t = ''; res.on('data', (x) => { t += x; }); res.on('end', () => resolve({ status: res.statusCode, text: t, etag: res.headers.etag, type: res.headers['content-type'], at: res.headers.location || null })); }).on('error', reject); });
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
for (const n of Object.keys(raw)) fs.promises[n] = raw[n];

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
}
clearInterval(up);
report();
