#!/usr/bin/env node
// test-press-ends — row B-574d (c) (主开发 r19425 / r19493), lane lg-store-writes: A PERSON'S PRESS DOES NOT WAIT FOR A DRIVE THAT SAYS NOTHING. FAST, in process: the real store writer over a stand-in thread that
// holds a file's write till it is let go, the real watch of the drive, and the page's own words; no drive is away anywhere.
//   ① the rule (src/store-writer.js, `press: true`): a press ends with «not on the disk, still owed» as soon as the drive's watch says that it is silent, a wait without it keeps its bound; the change is counted as
//     not saved before the answer goes out and lands by itself later. A drive that answers shortens nothing; one look that is taken back a turn later ends nothing; a file elsewhere keeps its bound; a drive that
//     answers its looks and takes nothing for a minute counts as silent; the older of two presses ends first; a step that rides the landing still runs then, once. RED: the rule cut out, the turn cut out, the count cut out
//   ② the two together (src/server/data-drive.js): the press itself has the drive looked at; the page's answer says why (`drive: 'silent'`), an agent's request keeps its bound and hears nothing of it; a read is no
//     press; the hub's stop takes the count back where the last flush saved it
//   ③ who may ask for it and who keeps the whole wait: every file of the hub that waits for a landing, with its reason
//   ④ the page: one sentence for what is kept, one for what is not saved, and no word of memory where nothing is kept; another start of the hub over files that were owed says that they may be lost, once
// Run: node scripts/test-press-ends.mjs
import { anchored, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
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
  r.drive.quiet = false; const before = read(r.at('a.json')); r.S.unhold('a.json'); await until(() => r.heard[r.heard.length - 1] === 0, 3000);
  const out = { press, keeps, before, after: read(r.at('a.json')), heard: r.heard.slice(), late: r.w.notTaken() }; r.end(); return out;
};
{
  const g = await silentDrive(), f = (x) => ({ ok: x.ok, soon: x.ms < BOUND / 2, why: x.why && x.why.why, drive: x.why && x.why.drive === true, counted: x.counted });
  ok(J(f(g.press)) === J({ ok: false, soon: true, why: 'queued', drive: true, counted: 1 }), 'a press on a silent drive ends at once: not on the disk, still owed, the drive is why; and the file counts as not saved by then', g);
  ok(g.keeps.ok === false && g.keeps.ms >= BOUND - 20 && g.keeps.why.drive !== true, 'the same wait without `press` keeps its whole bound', g.keeps);
  ok(g.before === null && g.after === 'one' && J(g.heard) === J([1, 0]) && g.late === null, 'the change comes onto the disk when the drive takes it, and the count goes with it', g);
  const [cut, uncounted] = await Promise.all([silentDrive(writerCopy('no-rule', ['if (press) w = waitsAsPress(s, left);', ''])), silentDrive(writerCopy('no-count', ['if (s.toldHeld && (s.dirty || holder(s.file))) add(', 'if (false) add(']))]);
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

console.log('④ THE PAGE');
{
  const toasts = [], body = { appendChild() { } }, el = () => ({ className: '', style: {}, dataset: {}, children: [], isConnected: true, classList: { add() { }, remove() { }, toggle() { }, contains: () => false }, append() { }, appendChild() { }, setAttribute() { }, addEventListener() { }, remove() { }, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }) });
  const U = srcOf('src/lib/utils.js'), cut = (a, b) => { const i = U.indexOf(a), j = U.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`not in src/lib/utils.js: ${a}`); return U.slice(i, j); };
  // the page's own text, by its own lines: the words, the two funnels
  const code = [cut('export function driveAwayWords()', '/** row B-574d (c), 主开发 r19493: THE ONE SENTENCE'), cut('export function keptHereWords()', '/** row B-fa62: A PERSON'), cut('export function sayNotOnDisk(body) {', '/** WHO ASKS (row B-0577)')].join('\n').replace(/^export /gm, '');
  const F = new Function('t', 'showToast', `${code}\nreturn { silentWords, sayNotOnDisk, sayTodosNotSaved, keptHereWords, notSavedWords, standsHere };`)((s) => s, (words, o) => { toasts.push(words); const x = { ...el(), words, o }; stood.push(x); return x; }), stood = [], down = () => { for (const x of stood) x.isConnected = false; };
  const KEPT = F.keptHereWords(), NOT = F.notSavedWords(), say = (b) => { toasts.length = 0; const said = F.sayNotOnDisk(b); return [said, ...toasts]; }, e = (b) => F.silentWords({ error: 'x', drive: 'silent', ...b });
  ok(/^Done here, but not saved yet/.test(KEPT) && /^Not saved/.test(NOT) && J([e({ code: 'not_durable', kept: true }), e({ code: 'todos-not-on-disk' }), e({ notOnDisk: true, code: 'not-durable' }), e({ grantHalf: 'taken' })]) === J([KEPT, KEPT, KEPT, KEPT]), 'what is kept here has one sentence, whatever the door: a machine, the For-you list, an account, a right taken away', [e({ code: 'not_durable', kept: true })]);
  ok(J([e({ code: 'settings_not_written' }), e({ notOnDisk: true, notKept: true }), e({ grantHalf: 'given' }), e({ code: 'host-key-not-durable' })]) === J([NOT, NOT, NOT, NOT]), 'what was not made has the other one: a setting, a sign-in, a right given, a machine\'s key');
  ok(J([e({ grantHalf: 'both' }), e({ grantHalf: 'taken', grantKept: 'rule' }), e({ code: 'something_else' }), F.silentWords({ error: 'x', notOnDisk: true })]) === J([null, null, null, null]), 'a door that says more than that keeps its words, and so does every one where the drive is not why');
  ok(J(say({ notOnDisk: true, drive: 'silent' })) === J([true, KEPT]) && J(say({ notOnDisk: true, drive: 'silent' })) === J([true]), 'an act applied and not saved says it as a toast, and ten presses in a row say it once while it stands there', toasts);
  ok(say({ notOnDisk: true, notKept: true })[0] === false && /^Saved, but not on disk yet/.test(say({ notOnDisk: true })[1]) && /brings the group back/.test(say({ notOnDisk: true, code: 'group-delete-not-on-disk', drive: 'silent' })[1]), 'a sign-in that nothing keeps is not said to stay in memory; without the drive the words are as they were; a deleted group says what a restart brings back');
  ok(J(say({ notOnDisk: true, drive: 'silent', code: 'not-durable', error: KEPT })) === J([true]), 'an answer that carries the sentence as its error is not said twice', toasts);
  const api = { ok: false, code: 'api_not_recorded', notOnDisk: true, drive: 'silent', error: 'nothing ran; the card is still pending' };
  ok(F.silentWords(api) === null && J(say(api)) === J([false]) && F.standsHere(api) === null, 'an API card whose Approve ran nothing keeps its own words: neither «done here» nor «it stays in memory»', say(api));
  const mint = { success: true, id: 'a1', notOnDisk: true, code: 'not-durable', drive: 'silent', error: KEPT }, host = { success: true, id: 'h1', kept: true, code: 'not_durable', error: 'x' };
  down(); ok(J(say(mint)) === J([true, KEPT]) && J(F.standsHere(mint)) === J({ success: true, id: 'a1', notOnDisk: true, code: 'not-durable', drive: 'silent' }) && F.standsHere(host).id === 'h1' && F.standsHere({ ...mint, notKept: true }) === null && F.standsHere({ error: 'x', code: 'not_found' }) === null, 'an act that stands is no failure: its caller goes on with what it made, and the sentence is said beside it; a sign-in that nothing kept, and a refusal, stay failures', [say(mint), F.standsHere(host)]);
  ok(/without its sign-in/.test(say({ notOnDisk: true, kept: true, what: 'account-removed', code: 'not-durable', drive: 'silent', error: KEPT })[1]), 'a removed account says what a restart brings back: the row, not its sign-in');
  toasts.length = 0; F.sayTodosNotSaved({ code: 'todos-not-on-disk' }); ok(/^The change is made/.test(toasts[0]), 'the For-you list over a storage that is only slow: its own words', toasts);
}
{
  // the sign-in's line, by the page's own text on the leg's clock
  const U = srcOf('src/lib/utils.js'), i = U.indexOf('const DISK_KEEPS_IT = '), j = U.indexOf('/** Fetch JSON with silent error handling.', i); let timers = [], lines = [], view = { silent: false }, asks = 0;
  const whileItWaits = new Function('t', 'showToast', 'fetch', 'setTimeout', 'clearTimeout', `${U.slice(i, j)}\nreturn whileItWaits;`)((x) => x, (w) => { const l = { w, up: true, remove() { l.up = false; } }; lines.push(l); return l; }, async () => { asks++; return { json: async () => view }; }, (fn) => { const x = { fn }; timers.push(x); return x; }, (x) => { timers = timers.filter((y) => y !== x); });
  const turn = () => new Promise((r) => setImmediate(r)), due = async () => { for (const x of timers.splice(0)) x.fn(); await turn(); await turn(); }, open = () => { let end; const p = new Promise((r) => { end = r; }); return { p, end }; }, up = () => lines.filter((l) => l.up).length;
  const a = open(), b = open(); whileItWaits('/api/accounts/a1/relogin', { method: 'POST' }, a.p); whileItWaits('/api/accounts', { method: 'POST' }, b.p); await due(); const well = [up(), asks]; view = { silent: true }; await due(); const both = up(); a.end({}); await turn(); const one = up(); b.end({}); await turn();
  ok(J(well) === '[0,2]' && both === 1 && one === 1 && up() === 0 && !timers.length && /^Waiting for the drive/.test(lines[0].w), 'an act on an account that waits says what it waits for, once the hub says that the drive is silent: one line for all of them, gone with the last', { well, both, one, left: up(), timers: timers.length });
  whileItWaits('/api/accounts', { method: 'GET' }, open().p); whileItWaits('/api/accounts/x/finalize', { method: 'POST', byItself: true }, open().p); whileItWaits('/api/settings', { method: 'POST' }, open().p); ok(!timers.length, 'a read, what the page asks by itself, and every other door start no line');
}
{
  // the settings: a switch whose save the silent drive refused, by the real manager; and the rows' marks, by the window's own methods
  const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } }; let answer = null; const PATH = 'chat.showHookCards', fetch0 = globalThis.fetch;
  globalThis.fetch = async (u, o) => (o && o.method === 'POST' ? answer : { ok: true, status: 200, json: async () => ({}) });
  const { SettingsManager } = await import(pathToFileURL(path.join(REPO, 'src/lib/settings.js')).href), V = await import(pathToFileURL(path.join(REPO, 'src/lib/settings-view.js')).href), m = new SettingsManager(); await m.load();
  const press = async (v, a) => { answer = a; m.set(PATH, v); await until(() => ['failed', 'saved'].includes(m.saveStateOf(PATH)) && !m._dirty.has(PATH), 3000); return [m.saveStateOf(PATH), m.failDriveOf(PATH)]; }, no = (b) => ({ ok: false, status: 503, json: async () => b });
  const was = !!m.get(PATH), silent = await press(!was, no({ error: 'x', code: 'settings_not_written', drive: 'silent' })), slow = await press(!was, no({ error: 'x', code: 'settings_not_written' })), good = await press(!was, { ok: true, status: 200, json: async () => ({ success: true }) });
  globalThis.fetch = fetch0; delete globalThis.localStorage;
  ok(J([silent, slow, good]) === J([['failed', true], ['failed', false], ['saved', false]]) && /^Not saved: the drive/.test(V.saveMarkWords('failed', (x) => x, { away: true })) && /the server did not answer/.test(V.saveMarkWords('failed', (x) => x)), 'a switch that was not saved because of the silent drive is known as that, till its next save', [silent, slow, good]);
  const UI = srcOf('src/lib/settings-ui.js'), method = (name) => { const i = UI.indexOf(`\n  ${name}(`), j = UI.indexOf('\n  }\n', i); return UI.slice(i, j + 4).trim(); }, hears = [], state = { s: 'idle' };
  const C = new Function('t', 'saveMarkWords', 'inForceOf', 'budgetLimits', 'document', 'Event', `return class { ${method('_saveMark')}\n${method('_drawSaveMark')}\n${method('_refreshControl')}\n _drawFoot() { } _createControl() { return { kind: 'control' }; } }`)((x) => x, V.saveMarkWords, () => null, null, { createElement: () => ({ className: '', dataset: {}, textContent: '', hidden: false, isConnected: true, setAttribute() { } }) }, class { });
  const ui = new C(); ui.settings = { onSaveState: (fn) => { hears.push(fn); return () => { }; }, saveStateOf: () => state.s, failDriveOf: () => true, serverValue: () => null };
  const quietMark = ui._saveMark('a.switch', { quiet: true }), loud = ui._saveMark('a.number'), say = (s) => { state.s = s; for (const fn of hears) { fn('a.switch'); fn('a.number'); } return [quietMark.textContent, loud.textContent]; };
  const seen = [say('saving'), say('saved'), say('failed'), say('saved')];
  ok(hears.length === 1 && J(seen.map((x) => x[0])).startsWith('["","","Not saved: the drive') && seen[3][0] === '' && quietMark.hidden === true && seen[0][1] === 'Saving…', 'a switch\'s row has no word while all is well, and one when its change was not saved, also outside of the Settings window; a number\'s row says each step as before', seen);
  const kids = [{ kind: 'old' }, quietMark], wrap = { querySelector: () => quietMark, set innerHTML(v) { kids.length = 0; }, appendChild: (x) => kids.push(x) }; ui._refreshControl({ querySelector: () => wrap, dispatchEvent() { } }, 'a.switch', {});
  ok(kids.length === 2 && kids[0].kind === 'control' && kids[1] === quietMark, 'a Reset keeps the row\'s word', kids.length);
}
{
  const store = new Map(); globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  const strips = []; let strip = null; const node = (id) => ({ id, className: '', children: [], parentNode: null, classList: { toggle() { } }, setAttribute() { }, append(...x) { this.children.push(...x); }, remove() { strip = null; }, querySelector(q) { return this.children.find((c) => '.' + c.className === q) || (this[q] ||= { textContent: '', innerHTML: '' }); } });
  const wrap = { insertBefore(x) { strip = x; }, firstChild: null };
  globalThis.document = { getElementById: (id) => (id === 'main-wrapper' ? wrap : id === 'data-drive-strip' ? strip : null), createElement: () => node(''), documentElement: { lang: 'en' }, addEventListener() { } };
  const L = await import(pathToFileURL(path.join(REPO, 'src/lib/data-drive-line.js')).href), words = () => (strip ? strip.querySelector('.dds-text').textContent : null), owed = { files: 3, since: Date.UTC(2026, 11, 1, 12, 0, 0), why: 'no answer' };
  const said = (v) => { L.noteDataDrive(v); const w = words(); strips.push(w); return w; };
  const before = said({ away: null, unsaved: owed, back: null, run: 'one' }), same = said({ away: null, unsaved: null, back: null, run: 'one' }), clean = said({ away: null, unsaved: null, back: null, run: 'two' });
  ok(/^Some changes have not been saved since/.test(before) && same === null && clean === null, 'files that were saved before the hub went: its next start is no news', strips);
  said({ away: null, unsaved: owed, back: null, run: 'two' }); const lost = said({ away: null, unsaved: null, back: null, run: 'three' }), again = said({ away: { since: owed.since }, unsaved: null, back: null, run: 'three' });
  ok(/^VibeSpace restarted\. Files not saved when this page last heard from it: 3\. What was changed after .+ may be lost: look at it again\.$/.test(lost), 'files that were still owed when the hub went: the page says that they may be lost, and since when', lost);
  ok(/^The drive that holds VibeSpace's data has not answered since .+ may be lost/.test(again) && !store.has('vs-not-saved'), 'it stands behind whatever the new hub says, and the tab has nothing left to compare', again);
  strip = null; const L2 = await import(pathToFileURL(path.join(REPO, 'src/lib/data-drive-line.js')).href + '?the-page-loaded-anew'); L2.noteDataDrive({ away: null, unsaved: null, back: null, run: 'three' });
  ok(words() === lost, 'the page loads itself anew behind a new version: the line stands there still', words());
  store.set('vs-maybe-lost', J({ ...JSON.parse(store.get('vs-maybe-lost')), until: Date.now() - 1 })); strip = null; const L3 = await import(pathToFileURL(path.join(REPO, 'src/lib/data-drive-line.js')).href + '?ten-minutes-later'); L3.noteDataDrive({ away: null, unsaved: null, back: null, run: 'three' });
  ok(words() === null && !store.has('vs-maybe-lost'), 'ten minutes later it is gone', words());
  delete globalThis.document; delete globalThis.sessionStorage;
}
report();
