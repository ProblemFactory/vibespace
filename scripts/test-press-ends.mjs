#!/usr/bin/env node
// test-press-ends — row B-574d (c) (主开发 r19425 / r19493), lane lg-store-writes: A PERSON'S PRESS DOES NOT WAIT FOR A DRIVE THAT SAYS NOTHING. FAST, in process: the real store writer over a stand-in thread that
// holds a file's write till it is let go, the real watch of the drive, and the page's own words; no drive is away anywhere.
//   ① the rule (src/store-writer.js, `press: true`): a press ends with «not on the disk, still owed» as soon as the drive's watch says that it is silent, a wait without it keeps its bound; the change is counted as
//     not saved before the answer goes out and lands by itself later. A drive that answers shortens nothing; one look that is taken back a turn later ends nothing; a file elsewhere keeps its bound; a drive that
//     answers its looks and takes nothing for a minute counts as silent; the older of two presses ends first; a step that rides the landing still runs then, once. RED: the rule cut out, the turn cut out, the count cut out
//   ② the two together (src/server/data-drive.js): the press itself has the drive looked at; the page's answer says why (`drive: 'silent'`), an agent's request keeps its bound and hears nothing of it; a read is no
//     press; the hub's stop takes the count back where the last flush saved it
//   ③ who may ask for it and who keeps the whole wait: every file of the hub that waits for a landing, with its reason
//   ④ a door that takes its change back waits for the time of two looks. (What the page makes of these answers: scripts/test-press-answers.mjs)
// Run: node scripts/test-press-ends.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), J = JSON.stringify;
const { ok, report } = checker(), ROOT = scratchDir('press-ends'), M = mutantCopies('press-ends', REPO), quiet = { log() { }, warn() { }, error() { } };
const SW = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; for (;;) { if (fn()) return true; if (Date.now() > end) return false; await new Promise((r) => setTimeout(r, 5)); } };
const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const srcOf = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), WRITER = 'src/store-writer.js';
const writerCopy = (tag, ...edits) => M.load(WRITER, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), srcOf(WRITER)), tag);

console.log('① THE RULE');
let n = 0;
/** a writer over held writes; `drive.quiet`: what the watch says. BOUND: what a wait without the rule keeps to, many times what the rule takes */
const BOUND = 700, rig = (Mod = SW, { takenMs = { after: 60000, every: 20 } } = {}) => {
  const dir = path.join(ROOT, `w${++n}`); fs.mkdirSync(dir);
  const S = STAND.make(path.join(dir, 'ctl')), heard = [], drive = { dir, quiet: false, looks: 0, silent: () => drive.quiet, look: () => { drive.looks++; } };
  const w = Mod.create({ log: quiet, workerPath: S.path, takenMs, pressMs: { look: 20, every: 10, ask: 40 } });
  w.onNotTaken((f) => heard.push(f ? f.files : 0)); w.onDrive(drive);
  const at = (f) => path.join(dir, f), put = (f, text) => w.dirty(at(f), { name: f, produce: () => text, debounceMs: 0 });
  return { w, S, at, put, drive, heard, end: () => { try { w.stop(); } catch { /* over */ } } };
};
/** one press, or one wait → { ok, ms, why, counted: files told as not saved when it was answered } */
const wait = (r, f, o = {}) => new Promise((done) => { const t = Date.now(); r.w.durable(r.at(f), { timeoutMs: BOUND, ...o, answer: (v) => done({ ok: v, ms: Date.now() - t, why: r.w.whyNotDurable(r.at(f)), counted: (r.w.notTaken(r.drive.dir) || { files: 0 }).files }) }); });
const silentDrive = async (Mod) => {
  const r = rig(Mod); r.S.holdUntil('a.json'); r.put('a.json', 'one'); await until(() => r.S.applied('a.json').length); r.drive.quiet = true;
  const [press, keeps] = await Promise.all([wait(r, 'a.json', { press: true }), wait(r, 'a.json')]);
  r.drive.quiet = false; const before = read(r.at('a.json')); r.S.unhold('a.json'); await until(() => !r.w.pending(r.at('a.json')) && !r.heard[r.heard.length - 1], 3000);
  const out = { press, keeps, before, after: read(r.at('a.json')), heard: r.heard.slice(), late: r.w.notTaken() }; r.end(); return out;
};
{
  const g = await silentDrive(), f = (x) => ({ ok: x.ok, soon: x.ms < BOUND / 2, why: x.why && x.why.why, drive: x.why && x.why.drive === true, counted: x.counted });
  ok(J(f(g.press)) === J({ ok: false, soon: true, why: 'queued', drive: true, counted: 1 }), 'a press on a silent drive ends at once: not on the disk, still owed, the drive is why; and the file counts as not saved by then', g);
  ok(g.keeps.ok === false && g.keeps.ms >= BOUND - 20 && g.keeps.why.drive !== true, 'the same wait without `press` keeps its whole bound', g.keeps);
  ok(g.before === null && g.after === 'one' && J(g.heard) === J([1, 0]) && g.late === null, 'the change comes onto the disk when the drive takes it, and the count goes with it', g);
  const [cut, uncounted] = await Promise.all([silentDrive(writerCopy('no-rule', ['if (press) w = waitsAsPress(s, left, press);', ''])), silentDrive(writerCopy('no-count', ['if (inSight(s)) add(', 'if (false) add('], ['.filter((s) => inSight(s) && its(s.file)', '.filter((s) => false && its(s.file)']))]);
  ok(cut.press.ms >= BOUND - 20, 'RED: the rule cut out: the press hangs to its bound', cut.press);
  ok(uncounted.press.ok === false && uncounted.press.counted === 0, 'RED: the count cut out: a person is told that it is kept, and no page says that it is not saved', uncounted.press);
}
{
  const r = rig(); r.S.holdUntil('slow.json'); r.put('slow.json', 'x'); const p = wait(r, 'slow.json', { press: true }); await until(() => r.drive.looks >= 2); r.S.unhold('slow.json'); const g = await p; r.end();
  ok(g.ok === true && r.drive.looks >= 2 && !r.heard.length, 'a drive that is slow and answers: the press has it looked at, waits, and hears «on the disk»', { g, looks: r.drive.looks, heard: r.heard });
}
{
  // the hub's own thread was held: the watch says «silent», and its answer lies there unread till the loop turns
  const HELD = 400, once = async (Mod) => { const r = rig(Mod), t0 = Date.now(); let lies = true; r.drive.silent = () => { if (Date.now() - t0 < 60) return false; if (lies) setImmediate(() => { lies = false; }); return lies; }; r.S.holdUntil('b.json'); r.put('b.json', 'x'); const p = wait(r, 'b.json', { press: true, timeoutMs: HELD }); const g = await p; r.S.unhold('b.json'); r.end(); return g; };
  const [g, red] = await Promise.all([once(), once(writerCopy('no-turn', ['if (ends.length && !sure) {', 'if (false) {']))]);
  ok(g.ok === false && g.ms >= HELD - 20 && g.why.drive !== true, 'a silence that is taken back one turn of the loop later ends nothing', g);
  ok(red.ms < HELD && red.why.drive === true, 'RED: without that turn the drive is blamed for the hub\'s own hold', red);
}
{
  const r = rig(); r.drive.quiet = true; r.drive.dir = path.join(r.drive.dir, 'elsewhere'); r.S.holdUntil('c.json'); r.put('c.json', 'x'); const g = await wait(r, 'c.json', { press: true, timeoutMs: 300 }); r.S.unhold('c.json'); r.end();
  ok(g.ms >= 280 && g.why.drive !== true, 'a file that does not lie in that drive\'s folder: nobody can say it of its drive, the bound stands', g);
}
{
  const r = rig(SW, { takenMs: { after: 150, every: 20 } }); r.S.holdUntil('d.json'); r.put('d.json', 'x'); await until(() => r.S.applied('d.json').length); const g = await wait(r, 'd.json', { press: true }); r.S.unhold('d.json'); r.end();
  ok(g.ok === false && g.ms < BOUND / 2 && g.why.drive === true, 'a drive that answers its looks and has taken nothing for as long as a write is given: the same as silent', g);
}
{
  const r = rig(), order = []; r.S.holdUntil('e.json'); r.put('e.json', '1'); r.drive.quiet = true; let ran = 0;
  const one = wait(r, 'e.json', { press: true }).then((g) => { order.push('one'); return g; }); r.put('e.json', '2'); const two = wait(r, 'e.json', { press: true }).then((g) => { order.push('two'); return g; });
  const step = new Promise((done) => r.w.afterLanding(r.at('e.json'), () => { ran++; }, { timeoutMs: BOUND, press: true, answer: (landed) => done({ landed, ran }) }));
  const all = new Promise((done) => r.w.whenDurable([r.at('e.json'), r.at('never.json')], { timeoutMs: BOUND, press: true }, (v) => done(v)));
  const g = await Promise.all([one, two, step, all]); r.drive.quiet = false; r.S.unhold('e.json'); await until(() => ran > 0); await until(() => !r.w.pending(r.at('e.json')));
  ok(order.join() === 'one,two' && g[0].ok === false && g[1].ok === false && g[3] === false, 'two presses on one file end in the order they came, and so does a wait over several files', { order, g });
  ok(J(g[2]) === J({ landed: false, ran: 0 }) && ran === 1 && read(r.at('e.json')) === '2', 'a step that rides the landing does not run at the early answer; it runs at the landing, once', { g: g[2], ran }); r.end();
}

{
  const r = rig(); r.S.holdUntil('g.json'); r.put('g.json', 'x'); r.drive.quiet = true; await wait(r, 'g.json', { press: true }); const before = r.w.notTaken(); r.w.beginExit(); r.S.unhold('g.json'); r.w.exitFlush(); const after = r.w.notTaken();
  ok(before && before.files === 1 && after === null && read(r.at('g.json')) === 'x', 'the stop\'s last flush gets it onto the disk after all: it is counted no more in that very turn, for no look comes behind it', { before, after }); r.end();
}

{
  // WHAT A PERSON WAS TOLD IS KEPT COUNTS FROM THEN ON, however its wait ended: the write failed, the bound passed, the stop's last pass could not write it. Not one that nobody pressed, nor a door that takes its change back
  const told = async (Mod) => {
    const r = rig(Mod), bad = ['nobody', 'taken-back', 'failed'], out = []; for (const f of bad) r.S.failOn(`${f}.json`, true);
    for (const [f, o] of [['nobody', {}], ['taken-back', { press: 2 }], ['failed', { press: true }]]) { r.put(`${f}.json`, 'x'); out.push(await wait(r, `${f}.json`, o)); }
    r.S.holdUntil('late.json'); r.put('late.json', 'x'); out.push(await wait(r, 'late.json', { press: true, timeoutMs: 60 }));
    for (const f of bad) r.S.failOn(`${f}.json`, false); r.S.unhold('late.json'); await until(() => r.heard[r.heard.length - 1] === 0 && !r.w.pending(r.at('failed.json')), 5000); const o = { said: out.map((x) => `${x.ok} ${x.counted}`).join(), last: r.heard[r.heard.length - 1], after: r.w.notTaken(), on: read(r.at('failed.json')) }; r.end(); return o;
  };
  const [g, red] = await Promise.all([told(), told(writerCopy('not-in-sight', ['if (presses.delete(w) && !ok && keptInSight(w)) takenSoon();', 'presses.delete(w);']))]);
  ok(J(g) === J({ said: 'false 0,false 0,false 1,false 2', last: 0, after: null, on: 'x' }), 'a press whose write failed, and one that passed its bound: every page counts them from that answer on, no minute first, till they lie on the disk', g);
  ok(red.said === 'false 0,false 0,false 0,false 0', 'RED: only the silence keeps it in sight: a full disk, a restart inside the minute, and nobody hears that it is lost', red);
  const r = rig(); fs.writeFileSync(r.at('no-folder'), ''); r.put('no-folder/m.json', 'x'); r.w.beginExit(); const last = wait(r, 'no-folder/m.json', { press: true }); r.w.exitFlush(); const end = await last; r.end();
  ok(end.ok === false && end.counted === 1, 'and one that the stop\'s own last pass could not write is counted in that very turn, for no look comes behind it', end);
}

console.log('② THE WATCH AND THE DOORS');
{
  const DD = require(path.join(REPO, 'src/server/data-drive.js')), express = require('express'), r = rig(), dir = r.drive.dir; r.w.onDrive(null);
  let away = null, looks = 0; const told = [];
  const app = express(), drive = DD.create({ app, dataDir: dir, writer: r.w, tell: (v) => told.push(v), log: quiet, answerMs: 60, everyMs: 1 << 30, table: async () => { throw new Error('no table'); }, stat: () => { looks++; return away ? away.p : Promise.reject(Object.assign(new Error('not there'), { code: 'ENOENT' })); } });
  app.use('/api', DD.actWord);
  const DOOR = 500, act = (req, res) => { r.put('f.json', String(looks)); r.w.durable(r.at('f.json'), { timeoutMs: DOOR, ...SW.pageWait(res), answer: (v) => res.json({ ok: true, ...(v ? {} : { notOnDisk: true }) }) }); };
  app.post('/api/thing', act); app.post('/api/agent/thing', act); app.get('/api/thing', (req, res) => res.json({ notOnDisk: true }));
  app.post('/api/other', (req, res) => res.json({ ok: true })); app.post('/api/refused', (req, res) => res.status(503).json({ error: 'x', code: 'settings_not_written' }));
  const server = http.createServer(app); await new Promise((d) => server.listen(0, '127.0.0.1', d));
  const ask = async (p, method = 'POST') => { const t = Date.now(), a = await fetch(`http://127.0.0.1:${server.address().port}${p}`, { method }); return { ms: Date.now() - t, body: await a.json() }; };
  drive.start(); await until(() => looks === 1); const well = await ask('/api/thing'), quietView = (await ask('/api/data-drive', 'GET')).body;
  let open = null; away = { p: new Promise((_, no) => { open = () => no(Object.assign(new Error('not there'), { code: 'ENOENT' })); }) };   // no look is due for hours: the press itself has to ask
  r.S.holdUntil('f.json'); const n0 = looks, press = await ask('/api/thing'), asked = looks - n0, agent = await ask('/api/agent/thing'), get = await ask('/api/thing', 'GET'), other = await ask('/api/other'), refused = await ask('/api/refused'), view = (await ask('/api/data-drive', 'GET')).body;
  ok(J(well.body) === J({ ok: true }) && quietView.silent === false && typeof quietView.run === 'string', 'all is well: the act is on the disk and its answer says nothing more', { well, quietView });
  ok(J(press.body) === J({ ok: true, notOnDisk: true, drive: 'silent' }) && press.ms < DOOR && asked === 1, 'the drive falls silent: the press has it looked at (one look, however long), ends before its bound, and its answer says why', { press, asked });
  ok(J(agent.body) === J({ ok: true, notOnDisk: true }) && agent.ms >= DOOR - 20, 'an agent\'s request keeps the whole bound, and its answer is as it was', agent);
  ok(J(get.body) === J({ notOnDisk: true }) && J(other.body) === J({ ok: true }) && refused.body.drive === 'silent', 'a read, and an act that is on the disk, are left alone; a refusal because of the disk has its reason too', { get, other, refused });
  ok(view.silent === true && view.unsaved.files === 1 && told.some((v) => v.unsaved && v.unsaved.files === 1), 'every page is told that a file is not saved, well before the twenty seconds', { view, told });
  const m = told.length; drive.atStop(); const owed = told.length; r.S.unhold('f.json'); await until(() => !r.w.pending(r.at('f.json')));
  ok(owed === m, 'the hub\'s stop over a file that is still owed says nothing', { m, owed }); open(); await until(() => told[told.length - 1].unsaved === null, 3000);
  ok(told[told.length - 1].unsaved === null && told[told.length - 1].run === view.run && read(r.at('f.json')) !== null, 'the file is on the disk: told, by the same start of the hub', told[told.length - 1]);
  drive.stop(); server.close(); r.end();
  // the stop: the last flush gets it onto the disk after all, in the very turn in which the hub ends
  let left = { files: 2, sinceMs: 5, why: 'no answer' }, hears = null; const at = [], it = DD.create({ dataDir: dir, tell: (v) => at.push(v.unsaved), log: quiet, stat: () => new Promise(() => { }), writer: { notTaken: () => left, onNotTaken: (fn) => { hears = fn; return () => { }; } } });
  it.start(); hears(); left = null; it.atStop(); it.atStop(); it.stop();
  ok(at.length === 2 && at[0].files === 2 && at[1] === null, 'a stop whose last flush saved what was owed says so before the hub is gone, once', at);
  let owes = null; const late = [], end = DD.create({ dataDir: dir, tell: (v) => late.push(v.unsaved), log: quiet, stat: () => new Promise(() => { }), writer: { notTaken: () => owes, onNotTaken: () => () => { } } });
  end.start(); end.atStop(); const none = late.length; owes = { files: 1, sinceMs: 5, why: 'refused' }; end.atStop(); end.atStop(); end.stop();
  ok(none === 0 && late.length === 1 && late[0].files === 1, 'and one whose last pass left what a person had just been told is kept says that, once: the page knows at the next start what may be lost', late);
  // …and the word leaves the process, which ends in the same turn: a hub of its own process with real sockets, the pages' socket, the word to them and the last step of the stop all in the text of server.js
  const S0 = srcOf('server.js'), pick = (a, b) => { const i = S0.indexOf(a), j = S0.indexOf(b, i); return i < 0 || j < 0 ? '' : S0.slice(i, j); }, SOCKET = pick('const wss = new WebSocketServer({', '\n'), WORD = pick('tell: (view) => { const m', ' });   // row B-e5ba'), LAST = ((a) => { const i = S0.lastIndexOf(a), j = S0.indexOf('require(', i); return i < 0 || j < 0 ? '' : S0.slice(i, j); })('try { dataDrive.atStop(); } catch {} process.exit(') /* (the stop's own line: a crash has the same words above it) */, wsAt = require.resolve('ws'), PAGES = 5;
  const lastWord = async (tag, socket) => {
    const file = path.join(ROOT, `${tag}.cjs`); fs.writeFileSync(file, `const { WebSocketServer } = require(${J(wsAt)}), http = require('http'), WS_OPEN = 1;\n${socket}\nlet left = { files: 2, sinceMs: 5, why: 'no answer' }, hears = null;\nconst dataDrive = require(${J(path.join(REPO, 'src/server/data-drive.js'))}).create({ dataDir: __dirname, log: { warn() { } }, stat: () => new Promise(() => { }), writer: { notTaken: () => left, onNotTaken: (fn) => { hears = fn; return () => { }; } }, ${WORD} });
const server = http.createServer(); server.on('upgrade', (q, s, h) => wss.handleUpgrade(q, s, h, (c) => { c.on('message', () => { left = null; ${LAST}0); }); if (wss.clients.size === ${PAGES}) { dataDrive.start(); hears(); } })); server.listen(0, '127.0.0.1', () => process.stdout.write(String(server.address().port) + '\\n'));\n`);
    const hub = spawn(process.execPath, [file], { stdio: ['ignore', 'pipe', 'inherit'], env: process.env }), WebSocket = require('ws');
    try {
      const port = await new Promise((done, no) => { hub.stdout.once('data', (d) => done(Number(d))); hub.once('exit', (c) => no(new Error(`the hub of this leg ended at its start (${c})`))); });
      const heard = Array.from({ length: PAGES }, () => []), pages = heard.map((h) => { const c = new WebSocket(`ws://127.0.0.1:${port}`); c.on('error', () => { }); c.on('message', (m) => h.push(JSON.parse(String(m)).unsaved)); c.gone = new Promise((d) => c.once('close', d)); return c; });
      await until(() => heard.every((h) => h.length)); const owed = heard.every((h) => h.length === 1 && h[0].files === 2); pages[0].send('stop'); await Promise.all(pages.map((c) => c.gone)); return { owed, last: heard.map((h) => (h.length === 2 && h[1] === null ? 'saved' : 'nothing')).join() };
    } finally { hub.kill('SIGKILL'); }
  };
  const out = await lastWord('the-last-word', SOCKET), lost = await lastWord('the-last-word-red', anchored(SOCKET, '{ noServer: true }', '{ noServer: true, perMessageDeflate: { threshold: 0 } }', 'a socket that packs'));
  ok(!!(SOCKET && WORD && LAST) && !LAST.includes('\n') && out.owed && out.last === Array(PAGES).fill('saved').join(), 'and every open page has it although the process ends in the very turn: the bytes were handed to the system as they were said', out);
  ok(lost.owed && lost.last.includes('nothing'), 'RED: a socket that packs its messages first hands them on later than that: the last word is lost with the process', lost);
}

console.log('③ WHO ASKS FOR IT, AND WHO KEEPS THE WHOLE WAIT');
{
  // [file, why its waits without `press` keep their bound]: every file of the hub that waits for a landing. PRESS: the files that hand a press on, or make one
  const { PRESS, KEEPS } = await import('./fixtures/press-waits.mjs');
  const CALL = /\.(?:durable|whenDurable|afterLanding|persisted|whenLanded|keptAnswer)\(|\bride\(W|\.ride\(|\bh(?:old)?\.after\(|Hold\.after\(|answerAfter\(/, PRESSED = /\bpress\b|pageWait\(|replyWait\(/, files = [];
  const walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) { if (p !== 'src/lib') walk(p); } else if (/\.js$/.test(e.name) && p !== WRITER) files.push(p); } }; walk('src');
  const lines = (t) => t.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)), waits = new Map(files.map((f) => [f, lines(srcOf(f))]).map(([f, ls]) => [f, { all: ls.filter((l) => CALL.test(l)).length, press: ls.filter((l) => CALL.test(l) && PRESSED.test(l)).length }]).filter(([, c]) => c.all));
  const bad = (P, K, W = waits) => { const b = []; for (const [f, c] of W) { const p = P[f] || 0; if (c.press !== p) b.push(`${f}: ${c.press} of its waits name a press, the table says ${p}`); if (c.all > c.press && !K[f]) b.push(`UNNAMED: ${f} waits for a landing with no press and no reason (${c.all - c.press})`); } for (const f of [...Object.keys(P), ...Object.keys(K)]) if (!W.has(f)) b.push(`GONE: ${f} waits for no landing any more`); for (const [f, why] of Object.entries(K)) if (String(why).length < 20) b.push(`${f}: no reason`); return b; };
  const found = bad(PRESS, KEEPS);
  ok(waits.size > 60 && !found.length, `the ${waits.size} files that wait for a landing: ${Object.keys(PRESS).length} hand a press on, ${Object.keys(KEEPS).length} keep a whole wait, each with its reason`, found);
  const planted = new Map([...waits, ['src/server/a-new-door.js', { all: 1, press: 0 }]]);
  ok(bad(PRESS, KEEPS, planted).some((b) => b.startsWith('UNNAMED: src/server/a-new-door.js')) && bad({ ...PRESS, 'src/jobs.js': 0 }, KEEPS).some((b) => b.startsWith('src/jobs.js:')), 'CONTROL: a new wait with no name, and a press taken away, are red by the file\'s name', bad(PRESS, KEEPS, planted));
}

console.log('④ THE DOOR THAT TAKES A CHANGE BACK');
{
  // it waits for the time of two looks: by the watch's own word, and in the writer
  const DD = require(path.join(REPO, 'src/server/data-drive.js')); let clock = 0, d = null; const it = DD.create({ dataDir: ROOT, log: quiet, answerMs: 60, steady: () => clock, stat: () => new Promise(() => { }), writer: { notTaken: () => null, onNotTaken: () => () => { }, onDrive: (x) => { d = x; return () => { }; } } });
  it.start(); await new Promise((r) => setImmediate(r)); clock = 70; const one = [d.silent(), d.silent(2)]; clock = 130; const two = d.silent(2); it.stop();
  const r = rig(); let looks = 1; r.drive.silent = (n = 1) => n <= looks; r.S.holdUntil('a.json'); r.S.holdUntil('b.json'); r.put('a.json', 'x'); r.put('b.json', 'x'); let end2 = null; const second = wait(r, 'b.json', { press: 2, timeoutMs: 5000 }).then((x) => { end2 = x; return x; }), first = await wait(r, 'a.json', { press: true, timeoutMs: 5000 }), waits = end2 === null; looks = 2; const after = await second; r.S.unhold('a.json'); r.S.unhold('b.json'); r.end();
  ok(J(one) === '[true,false]' && two === true && first.why.drive === true && waits && after.why.drive === true, 'a drive that answers its look late ends a press that is kept, and not yet one that is taken back: that one waits for the time of a second look', { one, two, first, waits, after });
  const P = srcOf('src/routes/persistence.js'); ok((P.match(/\{ press: 2 \}\);/g) || []).length === 2 && !/writeSettings\([^\n]*press: true/.test(P) && srcOf('server.js').split('try { dataDrive.atStop(); } catch {} process.exit(').length === 3, 'so do the two doors of the settings; and the pages hear the last word of a hub that stops and of one that crashed');
}
report();
