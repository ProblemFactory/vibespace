#!/usr/bin/env node
// test-usage-landing — A USAGE READING REACHES THE DISK ON THE STORE WRITER'S THREAD, NEVER ON THE HUB'S LOOP (row B-574d U2b, 主开发 r16082 / r18249, lane lg-store-writes).
// In-process over throwaway folders: the REAL writer of the readings (src/usage-cache-write.js), the folder's REAL reader (src/usage-cache-folder.js) and the REAL store
// writer (src/store-writer.js) over the stand-in of its thread, which runs the thread's own writeJob; a write is held, lifted or refused by the file's name, never by a
// clock. The other writer is the REAL status line tool (data/bin/vibespace-usage). What the hub holds, and what of another's text enters: test-usage-held-text.
//   ① no call on the folder is made on the loop: a reading, a limit that is met, a window file, a repair's replace, a base asked (RED: with no writer each makes some)
//   ② a disk that hangs holds nothing: the hub goes by the newest text, a hundred readings behind the one on its way are one write
//   ③ the status line writes while a text is on its way: both stand, held and on the disk (RED: no look before the rename: the tool's figure is lost); also
//      a text that says all that the hub holds and more (RED), and one whose word reaches the loop behind its landing, waited for there by another store's flush (RED)
//   ④ a text of the hub's own is never taken for another's: a pass that reads the older one that has just landed, a wall taken back meanwhile, a pass that read the file
//      before a landing and ends after it (RED: the older text is back), a round that had read it ahead of its decision (RED: it decides on the older figure); while a limit is
//      only in the writer's hands, that round decides on the limit by the one read it has (RED: a second one, of the same older text)
//   ⑤ a disk that refuses, or that does not answer: said once, shown as not saved yet, saved when it can; who told a person «read» hears which
//   ⑥ a file that cannot be read is not written over: its account is not known until a pass reads it, or a person has set it aside; torn bytes are kept aside; a stop tries
//      once more where the last read had failed
//   ⑦ a file nobody had read is the base of the hub's first reading; the folder removed while the hub runs is made again
//   ⑧ the same readings by a machine's road (the file read, merged and replaced in one step) and by the hub's leave the same bytes
// Run: node scripts/test-usage-landing.mjs
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { toolOver } from './lib/status-line-answer.mjs';
import { until } from './lib/held-grants.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), ROOT = scratch('usage-landing');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const W = require(path.join(REPO, 'src/usage-cache-write.js')), F = require(path.join(REPO, 'src/usage-cache-folder.js')), SW = require(path.join(REPO, 'src/store-writer.js')), QM = require(path.join(REPO, 'src/quota-model.js'));
const RL = require(path.join(REPO, 'src/reading-lag.js')), WS = require(path.join(REPO, 'src/window-stamp.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
const { ok, report } = checker(), OPEN = setInterval(() => { }, 1 << 30);   // (a landing that is waited for holds no process open; the suite ends by its report)
const M = mutantCopies('usage-landing', REPO), J = JSON.stringify, quietLog = { log() { }, warn() { }, error() { } };
const NOW_S = Math.floor(Date.now() / 1000), FIVE = NOW_S + 7200, WEEK = NOW_S + 4 * 86400, KEY = 'sub-aaaa1111', NAME = `${KEY}.json`;
const quiet = (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return fn(); } finally { [console.log, console.warn, console.error] = o; } };
const lane = (o, l) => { const x = QM.lanesOfReading(o).find((r) => r.lane === l); return x ? Math.round(x.usedPct) : null; }, inUse = (o) => !!(o && o.overage && o.overage.isUsingOverage);
const five = (p) => ({ five_hour: { used_percentage: p, resets_at: FIVE } }), turn = () => new Promise((r) => setImmediate(r));

// ── THE CALLS ON THE LOOP: every synchronous call of this thread on a path under `counted.at` ──
const counted = { at: null, calls: [] };
for (const n of ['readFileSync', 'writeFileSync', 'renameSync', 'mkdirSync', 'readdirSync', 'statSync', 'lstatSync', 'existsSync', 'openSync', 'unlinkSync', 'copyFileSync', 'accessSync']) {
  const f0 = fs[n]; fs[n] = function (p, ...a) { if (counted.at && String(p).startsWith(counted.at)) counted.calls.push(n); return f0.call(this, p, ...a); };
}
const callsOf = (dir, fn) => { counted.at = dir; counted.calls = []; try { quiet(fn); return counted.calls.slice(); } finally { counted.at = null; } };

let worlds = 0; const made = [];
const FIRST = () => ({ fetchedAt: Date.now() - 90e3, orgUuid: 'org-made-up', fiveHour: { utilization: 0.2, resetsAt: FIVE }, sevenDay: { utilization: 0.3, resetsAt: WEEK }, scopedWeekly: [{ name: 'Made Up', utilization: 0.1, resetsAt: WEEK }], overage: { status: 'allowed', isUsingOverage: false } });
/** one folder, its reader and the store writer that lands it, the thread in the suite's hand · `lands: false`: no writer, each write on its own look at the file */
function world({ lands = true, first = true, folder = true, by = F, more = {} } = {}) {
  const home = path.join(ROOT, `w${++worlds}`), dir = path.join(home, 'usage-cache'), file = path.join(dir, NAME), lines = [];
  fs.mkdirSync(folder ? dir : home, { recursive: true });
  if (first) quiet(() => W.writeCacheObject({ cacheDir: dir, key: KEY, obj: FIRST(), source: 'on-demand', backend: 'claude' }));
  // the writer's own waits are not what is looked at here: no gap between two writes of one file, and its clock is the suite's, so the pause behind a refused write is over at `hurry`
  let ahead = 0; const S = STAND.make(path.join(home, 'stand')), sw = lands ? SW.create({ log: quietLog, workerPath: S.path, pace: { floorMs: 1 }, now: () => Number(process.hrtime.bigint()) / 1e6 + ahead }) : null;
  const w = { dir, file, lines, S, sw, reader: by.forDir(dir, { log: (l) => lines.push(l), writer: sw, ...more }) };
  w.write = (o, x = {}) => quiet(() => { const obj = { ...(W.baseOf(dir, KEY) || {}), fetchedAt: Date.now(), ...o }; delete obj.limits; return W.writeCacheObject({ cacheDir: dir, key: KEY, obj, source: 'on-demand', backend: 'claude', ...x }); });
  w.disk = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } }; w.held = () => { const k = w.reader.kept(NAME); return typeof k.text === 'string' ? JSON.parse(k.text) : k; };
  w.pass = async () => { await w.reader.refresh(); await turn(); await turn(); };
  w.hurry = (n = NAME) => { ahead += 5000; sw.durable(path.join(dir, n)).catch(() => { }); };
  w.hang = (n = NAME) => { S.clearApplied(n); S.holdUntil(n); }; w.inHand = (n = NAME) => until(() => S.applied(n).includes('hold'), 'the write to reach the thread'); w.lift = (n = NAME) => S.unhold(n);
  w.over = () => until(() => !w.reader.notLanded().length, 'every text to be on the disk'); w.same = () => J(w.held()) === J(w.disk());
  w.swap = (text) => { fs.writeFileSync(file + '.by-another', text); fs.renameSync(file + '.by-another', file); };   // as the tool replaces it
  made.push(w); return w;
}

console.log('① no call on the folder is made on the loop');
{
  const acts = (w) => ({
    reading: callsOf(w.dir, () => w.write({ fiveHour: { utilization: 0.25, resetsAt: FIVE } })),
    met: callsOf(w.dir, () => w.write({ scopedWeekly: [{ name: 'Made Up', utilization: 1, resetsAt: WEEK }] }, { refused: ['model:made-up'], stated: ['model:made-up'] })),
    window: callsOf(w.dir, () => { WS.writeWindowStamp(w.dir, KEY, { sevenDay: WEEK, scoped: {}, at: Date.now() }, 'login'); W.writeSidecar(w.dir, RL.apiWindowSidecarName(KEY), { sevenDay: WEEK, scoped: {}, at: 1 }); }),
    asked: callsOf(w.dir, () => { W.baseOf(w.dir, KEY); W.readSidecar(path.join(w.dir, RL.apiWindowSidecarName(KEY)), { fresh: true }); try { W.readSidecar(path.join(w.dir, RL.apiWindowSidecarName('sub-bbbb2222'))); } catch { } }),
    repair: callsOf(w.dir, () => W.writeCacheObject({ cacheDir: w.dir, key: KEY, obj: W.baseOf(w.dir, KEY), replace: true, source: 'repair', backend: 'claude' })),
  });
  const w = world(), s = acts(w), none = Object.values(s).every((x) => !x.length); await w.over();
  ok(none, '① a reading, a limit that is met, the two window files, a base asked, a repair\'s replace: not one call', s);
  ok(w.same() && lane(w.disk(), 'plan:5h') === 25 && lane(w.disk(), 'model:made-up') === 100 && J(JSON.parse(fs.readFileSync(path.join(w.dir, RL.apiWindowSidecarName(KEY)), 'utf8'))) === J({ sevenDay: WEEK, scoped: {}, at: 1 }), '① …and all of it is on the disk', w.disk());
  const r = acts(world({ lands: false })); ok(['reading', 'met', 'window', 'repair'].every((k) => r[k].length > 0), '① RED (no writer: each lands in its own step): each of them calls the disk', r);
}

console.log('② a disk that hangs holds nothing');
{
  const w = world(); w.hang(); w.write({ fiveHour: { utilization: 0.21, resetsAt: FIVE } }); await w.inHand();
  const n0 = w.sw.stats().find((s) => s.file === w.file)?.writes ?? 0;
  for (let i = 0; i < 100; i++) w.write({ fiveHour: { utilization: 0.22 + i / 1000, resetsAt: FIVE } });
  w.write({ overage: { status: 'allowed', isUsingOverage: true } }); await turn();
  const read = W.readReading(w.file, KEY);
  ok(inUse(w.held()) && inUse(read) && lane(read, 'plan:5h') === 32 && !inUse(w.disk()) && lane(w.disk(), 'plan:5h') === 20, '② while the first write hangs every reader goes by the newest text, the file by the oldest', { held: w.held(), disk: w.disk() });
  w.lift(); await w.over(); const n = (w.sw.stats().find((s) => s.file === w.file)?.writes ?? 0) - n0;
  ok(w.same() && n === 2, '② a hundred and one readings behind it are one write', { n });
}

console.log('③ the status line writes while a text is on its way');
/** the hub says «paid overage in use»; while that text is on its way the REAL tool replaces the file with what it had read and its own figure */
async function crossed(by = F) {
  const w = world({ by }), late = toolOver(ROOT, KEY, fs.readFileSync(w.file, 'utf8'), five(44));
  w.hang(); w.write({ overage: { status: 'allowed', isUsingOverage: true } }); await w.inHand(); w.swap(late); w.lift(); await w.over(); await turn();
  return w;
}
{
  const w = await crossed(), both = (o) => inUse(o) && lane(o, 'plan:5h') === 44 && lane(o, 'plan:7d') === 30 && o.orgUuid === 'org-made-up';
  ok(both(w.held()) && both(w.disk()) && w.same(), '③ the hub\'s word and the tool\'s figure both stand, held and on the disk, before any pass', { held: w.held(), disk: w.disk() });
  const t = fs.readFileSync(w.file, 'utf8'); await w.pass(); await w.over(); ok(fs.readFileSync(w.file, 'utf8') === t, '③ …once: the next pass writes nothing');
  const blind = M.load('src/usage-cache-folder.js', anchored(fs.readFileSync(path.join(REPO, 'src/usage-cache-folder.js'), 'utf8'), '...(isReading(n) ? { look:', '...(false ? { look:', 'no-look'), 'no-look');
  const r = await crossed(blind); await r.pass(); ok(inUse(r.held()) && lane(r.held(), 'plan:5h') === 20 && lane(r.disk(), 'plan:5h') === 20, '③ RED (no look before the rename): what the tool wrote is gone, and nobody has heard of it', r.held());
}
{
  const src = fs.readFileSync(path.join(REPO, 'src/usage-cache-folder.js'), 'utf8'), copy = (from, to, tag) => M.load('src/usage-cache-folder.js', anchored(src, from, to, tag), tag), heard = async (w, there = null) => { if (there) await until(there, 'the text that was found to be held'); for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 5)); await w.over(); return w; };   // `there`: what a leg waits for; a red copy, where it never comes, looks after the same turns
  /** the hub's reading on its way is the older one in all it says: the terminal has rendered since, and read more */
  const ahead = async (by = F) => { const w = world({ by }); w.hang(); w.write({ fiveHour: { utilization: 0.9, resetsAt: FIVE } }); await w.inHand(); w.swap(toolOver(ROOT, KEY, fs.readFileSync(w.file, 'utf8'), five(100))); w.lift(); await w.over(); return heard(w); };
  const a = await ahead(), x = await ahead(copy('const obj = r.whole ? t : r.obj;', 'const obj = r.obj; if (!obj) return;', 'whole-dropped'));
  ok(lane(a.held(), 'plan:5h') === 100 && a.same(), '③ a text that says all the hub holds, and more: it is held, and back on the disk', { held: lane(a.held(), 'plan:5h'), disk: lane(a.disk(), 'plan:5h') }); ok(lane(x.held(), 'plan:5h') === 90 && lane(x.disk(), 'plan:5h') === 90, '③ RED (nothing is missing in it, so nothing is taken): the full account reads 90 %, on the disk too', x.held());
  /** another store's synchronous flush waits for the thread: the landing is heard by the shared cells, the text found behind it */
  const cells = async (by = F) => {
    const w = world({ by }), late = toolOver(ROOT, KEY, fs.readFileSync(w.file, 'utf8'), five(44)), other = path.join(path.dirname(w.dir), 'another-store.json'); w.hang(); w.write({ overage: { status: 'allowed', isUsingOverage: true } }); await w.inHand(); w.swap(late);
    w.sw.dirty(other, { name: 'made-up', debounceMs: 60000, produce: () => '{}' }); w.lift(); w.sw.flushSync([other]); w.first = w.reader.notLanded().length; return heard(w, by === F ? () => lane(w.held(), 'plan:5h') === 44 : null);
  };
  const c = await cells(), y = await cells(copy('wentOver(n, f.text); if (!h || !t) return;', 'if (!owing.has(n) || !h || !t) return;', 'found-behind'));
  ok(c.first === 0 && inUse(c.held()) && lane(c.held(), 'plan:5h') === 44 && c.same(), '③ …found by a write whose landing was heard before it: both stand all the same', { first: c.first, held: c.held() }); ok(y.first === 0 && lane(y.held(), 'plan:5h') === 20, '③ RED (nobody waits for that text any more): the tool\'s figure is gone', y.held());
}

{
  // a person's press that a harness's own program answers (Antigravity's command): what it says of the disk is said once the reading has landed, or was refused; an automatic read waits for nobody
  const DOOR = 'src/server/cli-usage-door.js', AGY = require(path.join(REPO, 'src/harnesses/antigravity.js')), answer = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/antigravity-usage-1.4.3.json'), 'utf8')).envelope;
  const press = async (mod, refuse) => { const w = world(), id = 'agy-0000000c', file = `${id}.json`; if (refuse) w.S.failOn(file, true);
    const door = mod.createCliUsageDoor({ accounts: { get: (a) => ({ id: a, backend: 'antigravity' }), resolveForSpawn: async () => ({ localEnv: { HOME: ROOT } }) }, harnessOf: () => AGY, cacheDir: w.dir, cliCmds: { check: async () => '/made-up/agy' }, agentEnv: () => ({}), log() { }, movingOf: () => false,
      countWriter: () => ({ dirty() { }, durable: async () => true }), spawnImpl: () => { const c = new EventEmitter(); c.stdout = new EventEmitter(); c.stderr = new EventEmitter(); c.stdin = { end() { } }; c.kill = () => { }; setImmediate(() => { c.stdout.emit('data', J(answer) + '\n'); c.emit('close', 0, null); }); return c; } });
    const r = await door.read(id, { person: true }); if (refuse) { w.S.failOn(file, false); w.hurry(file); await w.over(); } return { ok: r.ok, unsaved: r.unsaved || null, disk: fs.existsSync(path.join(w.dir, file)) }; };
  const real = require(path.join(REPO, DOOR)), no = await press(real, true), yes = await press(real, false), at = await press(M.load(DOOR, anchored(fs.readFileSync(path.join(REPO, DOOR), 'utf8'), "return caller === 'person' ? landed(p) : p;", 'return p;', 'answered at once'), 'answered-at-once'), true);
  ok(no.ok === true && no.unsaved === 'EIO' && yes.ok === true && yes.unsaved === null && yes.disk === true, '③ a person\'s press says whether its reading is on the disk: refused, with the disk\'s code; landed, nothing', { no, yes }); ok(at.unsaved === null, '③ RED (answered at once): a plain «read», and the refusal comes a moment later to nobody', at);
}

console.log('④ a text of the hub\'s own is never taken for another\'s');
{
  // the older text lands, the pass reads it, and the newer one (the wall taken back) is still held by the thread
  const scene = async (by) => {
    const w = world({ by }), clear = w.held(); w.hang();
    w.write({ scopedWeekly: [{ name: 'Made Up', utilization: 1, resetsAt: WEEK }] }, { refused: ['model:made-up'], stated: ['model:made-up'] }); await w.inHand();
    quiet(() => W.writeCacheObject({ cacheDir: w.dir, key: KEY, obj: { ...clear }, replace: true, source: 'wall-take-back', backend: 'claude' }));
    const ino = fs.statSync(w.file).ino; w.S.unhold(NAME); for (const end = Date.now() + 20e3; fs.statSync(w.file).ino === ino;) { if (Date.now() > end) throw new Error('FIXTURE: the store writer\'s thread never put the file in place'); /* this thread stands still till it is there: the hub has not heard of it */ } w.S.holdUntil(NAME);
    await w.pass(); const seen = lane(w.held(), 'model:made-up'), file = lane(w.disk(), 'model:made-up');
    w.lift(); await w.over(); return { seen, file, after: lane(w.disk(), 'model:made-up'), same: w.same() };
  };
  const s = await scene(F); ok(J(s) === J({ seen: 10, file: 100, after: 10, same: true }), '④ a pass that finds the wall the hub has taken back since: it stays gone, and goes from the disk', s);
  // the wall is on the disk; a pass reads it there, the text without it lands, and only then does the pass end
  const slow = async (by) => {
    let gate = null, open = null, reads = 0; const fsp = { ...fs.promises, readFile: async (...a) => { const text = await fs.promises.readFile(...a); reads++; if (gate) await gate; return text; } };
    const w = world({ by, more: { fsp } }), clear = w.held(); w.write({ scopedWeekly: [{ name: 'Made Up', utilization: 1, resetsAt: WEEK }] }, { refused: ['model:made-up'], stated: ['model:made-up'] }); await w.over(); const met = lane(w.disk(), 'model:made-up');
    w.hang(); quiet(() => W.writeCacheObject({ cacheDir: w.dir, key: KEY, obj: { ...clear }, replace: true, source: 'wall-take-back', backend: 'claude' })); await w.inHand();
    gate = new Promise((r) => { open = r; }); const n = reads, pass = w.reader.refresh(); await until(() => reads > n, 'the pass to read the file'); w.lift(); await w.over(); open(); gate = null; await pass; await turn(); await w.over();
    return { met, held: lane(w.held(), 'model:made-up'), disk: lane(w.disk(), 'model:made-up') };
  };
  const g = await slow(F), r = await slow(M.load('src/usage-cache-folder.js', anchored(fs.readFileSync(path.join(REPO, 'src/usage-cache-folder.js'), 'utf8'), 'if (past.get(n)?.has(found)) {', 'if (false) {', 'landed-meanwhile'), 'landed-meanwhile'));
  ok(J(g) === J({ met: 100, held: 10, disk: 10 }), '④ …also a pass that had read the wall before the landing, and ends after it', g); ok(r.met === 100 && r.held === 100, '④ RED (such a pass is believed): the wall is back in what the hub holds', r);
  // a round of the hub reads its files ahead of its decision (src/run-reads.js): it read this one while a limit was in the writer's hands, and its other file does not come yet; the limit lands, and then the round decides
  const RR = require(path.join(REPO, 'src/run-reads.js')), round = async (by, { lands = true } = {}) => {
    const w = world({ by }); const measuredAt = Date.now() - 60e3; w.write({ fiveHour: { utilization: 0.2, resetsAt: FIVE, measuredAt }, sevenDay: { utilization: 0.3, resetsAt: WEEK, measuredAt }, scopedWeekly: [{ name: 'Made Up', utilization: 0.1, resetsAt: WEEK, measuredAt }] }); await w.over(); RR.watch(w.dir, { flat: true }); const other = path.join(w.dir, 'sub-bbbb2222.json'); fs.copyFileSync(w.file, other);
    let open; const gate = new Promise((r) => { open = r; }); let read = 0;
    const fsp = { ...fs.promises, readFile: async (p, ...a) => { if (String(p) === other) await gate; const text = await fs.promises.readFile(p, ...a); if (String(p) === w.file) read++; return text; } };
    if (lands) { w.hang(); w.write({ fiveHour: { utilization: 1, resetsAt: FIVE } }); await w.inHand(); } const decided = RR.lane('a round of the suite', { fsp, log() { } }).ahead(() => lane(W.readCacheJson(w.file, { via: RR }), 'plan:5h'), { texts: [w.file, other] });
    await until(() => read > 0, 'the round to read the file'); if (lands) { w.lift(); await w.over(); } else { w.hang(); w.write({ fiveHour: { utilization: 1, resetsAt: FIVE } }); await w.inHand(); } const disk = lane(w.disk(), 'plan:5h'); open();
    const saw = (await decided).value; if (!lands) { w.lift(); await w.over(); } return lands ? { disk, saw } : { disk, saw, read };
  };
  const a = await round(F), b = await round(M.load('src/usage-cache-folder.js', anchored(fs.readFileSync(path.join(REPO, 'src/usage-cache-folder.js'), 'utf8'), '      another(n);   // what read the file before this landing', '      // what read the file before this landing', 'told-nobody'), 'told-nobody'));
  ok(J(a) === J({ disk: 100, saw: 100 }), '④ a round that had read the file before a limit landed in it asks it again, and decides on the limit', a); ok(J(b) === J({ disk: 100, saw: 20 }), '④ RED (a landing tells nobody): the round decides on the figure from before', b);
  const c = await round(F, { lands: false }), d = await round(M.load('src/usage-cache-folder.js', anchored(fs.readFileSync(path.join(REPO, 'src/usage-cache-folder.js'), 'utf8'), 'const at = fileOf(n); another(n, false);', 'const at = fileOf(n); another(n);', 'torn-at-the-hand-over'), 'torn-at-the-hand-over'), { lands: false });
  ok(J(c) === J({ disk: 20, saw: 100, read: 1 }), '④ a limit is handed over while a round has read the file: the round decides on the limit by that one read, the disk still showing the older text', c); ok(J(d) === J({ disk: 20, saw: 100, read: 2 }), '④ RED (torn at the hand-over too): the same decision, and the same older text read a second time', d);
}

console.log('⑤ a disk that refuses, or does not answer');
{
  const w = world(); w.S.failOn(NAME, true); w.write({ fiveHour: { utilization: 0.4, resetsAt: FIVE } });
  const told = await w.reader.saved(NAME), again = w.write({ fiveHour: { utilization: 0.41, resetsAt: FIVE } });
  w.hurry(); await until(() => w.S.applied(NAME).length > 1, 'a second refusal');
  ok(told === 'EIO' && again.ok && again.unsaved === 'EIO' && lane(w.held(), 'plan:5h') === 41 && J([...w.reader.unsaved().values()].map((u) => u.code)) === J(['EIO']) && w.reader.state().unsaved.count === 1 && w.lines.filter((l) => /not saved \(EIO\)/.test(l)).length === 1,
    '⑤ refused: the hub goes by the reading, says its code to who told a person «read», and says it once in the journal', { told, again: again.unsaved, lines: w.lines });
  w.S.failOn(NAME, false); w.hurry(); await w.over(); ok(w.same() && w.reader.unsaved().size === 0 && w.lines.filter((l) => /: saved$/.test(l)).length === 1 && await w.reader.saved(NAME) === null, '⑤ …and it is saved as soon as the disk takes it, said once', w.lines);
  const h = world({ more: { lateMs: 40 } }); h.hang(); h.write({ fiveHour: { utilization: 0.5, resetsAt: FIVE } }); const at0 = h.reader.unsaved().size; await h.inHand();
  const slow = await h.reader.saved(NAME, { ms: 60 }); ok(at0 === 0 && slow === 'not-replying' && h.reader.unsaved().get(NAME)?.code === 'not-replying', '⑤ a disk that does not answer: not saved yet, after a while', { at0, slow });
  h.lift(); ok(await h.reader.saved(NAME) === null && h.reader.unsaved().size === 0 && h.same(), '⑤ …and who waits hears that it is saved');
}

console.log('⑥ a file that cannot be read, and torn bytes');
{
  const w = world(), text = fs.readFileSync(w.file, 'utf8'); w.hang(); w.write({ overage: { status: 'allowed', isUsingOverage: true } }); await w.inHand();
  fs.unlinkSync(w.file); fs.mkdirSync(w.file); w.lift(); await until(() => w.reader.kept(NAME).unread, 'the landing to find a file that cannot be read');   // (a folder in its place: every read of it fails)
  const r = w.write({ fiveHour: { utilization: 0.6, resetsAt: FIVE } });
  ok(w.reader.kept(NAME).unread === 'EISDIR' && r.ok === false && r.unread === true && fs.statSync(w.file).isDirectory() && quiet(() => W.readReading(w.file, KEY)) === W.UNREAD_READING, '⑥ nothing goes over it, its account is not known, the next reading waits', { r, kept: w.reader.kept(NAME) });
  fs.rmdirSync(w.file); fs.writeFileSync(w.file, text); await w.pass(); quiet(() => W.readReading(w.file, KEY)); w.hurry(); await w.over();
  ok(inUse(w.held()) && lane(w.held(), 'plan:5h') === 60 && w.same(), '⑥ …and once a pass reads it, what was held and what waited are on the disk', w.held());
  const t = world(); t.hang(); t.write({ overage: { status: 'allowed', isUsingOverage: true } }); await t.inHand(); t.swap('{"torn": 1'); t.lift(); await t.over();
  const aside = fs.readdirSync(t.dir).filter((n) => n.startsWith(`${NAME}.corrupt-`)); ok(inUse(t.disk()) && t.same() && aside.length === 1 && fs.readFileSync(path.join(t.dir, aside[0]), 'utf8') === '{"torn": 1', '⑥ torn bytes met on the way: kept aside, the held text in their place', aside);
}

{
  const blocked = async (by = F) => { const w = world({ by }), text = fs.readFileSync(w.file, 'utf8'); w.hang(); w.write({ overage: { status: 'allowed', isUsingOverage: true } }); await w.inHand(); fs.unlinkSync(w.file); fs.mkdirSync(w.file); w.lift(); await until(() => w.reader.kept(NAME).unread, 'the landing to find a file that cannot be read'); return { w, text }; };
  const a = (await blocked()).w, press = quiet(() => W.setAsideReading({ cacheDir: a.dir, key: KEY, backend: 'claude' })), next = a.write({ fiveHour: { utilization: 0.61, resetsAt: FIVE } }); a.hurry(); await a.over();
  ok(press.ok && press.state === 'pass' && next.ok && !a.reader.kept(NAME).unread && inUse(a.disk()) && lane(a.disk(), 'plan:5h') === 61 && a.same(), '⑥ a person sets that file aside: the account is known again at once; what the hub had heard and could not write lands with the next reading', { press, next, disk: a.disk() });
  const x = (await blocked(M.load('src/usage-cache-folder.js', anchored(fs.readFileSync(path.join(REPO, 'src/usage-cache-folder.js'), 'utf8'), '      if (base) {   // a person', '      if (false) {   // a person', 'start-alone'), 'start-alone'))).w; quiet(() => W.setAsideReading({ cacheDir: x.dir, key: KEY, backend: 'claude' })); x.hurry(); await x.over();
  ok(!inUse(x.disk()) && !inUse(x.held()), '⑥ RED (the start stands alone): «paid overage in use» is in no file, and nobody holds it', x.disk());
  const { w, text } = await blocked(); fs.rmdirSync(w.file); fs.writeFileSync(w.file, text); quiet(() => { w.sw.beginExit(); w.sw.exitFlush({ only: 'rank0' }); w.sw.exitFlush({}); });
  ok(inUse(w.disk()) && w.reader.notLanded().length === 0, '⑥ …and a stop tries once more: the file reads again, what was held is on the disk', { disk: w.disk(), left: w.reader.notLanded() });
}

console.log('⑦ a file nobody had read, and a folder that goes');
{
  const w = world({ first: false }), before = quiet(() => { const o = FIRST(); o.overage = { status: 'allowed', isUsingOverage: true }; const d = path.join(ROOT, 'elsewhere'); fs.mkdirSync(d); W.writeCacheObject({ cacheDir: d, key: KEY, obj: o, source: 'on-demand', backend: 'claude' }); return fs.readFileSync(path.join(d, NAME), 'utf8'); });
  w.hang(); w.write({ fiveHour: { utilization: 0.7, resetsAt: FIVE } }); await w.inHand(); w.swap(before); w.lift(); await w.over(); await turn();
  ok(inUse(w.held()) && lane(w.held(), 'plan:5h') === 70 && lane(w.held(), 'plan:7d') === 30 && w.same(), '⑦ a file that came while the first reading was on its way is its base, whole', w.held());
  const g = world(); await g.pass(); fs.rmSync(g.dir, { recursive: true }); g.write({ fiveHour: { utilization: 0.8, resetsAt: FIVE } }); await g.over();
  ok(lane(g.disk(), 'plan:5h') === 80 && g.same(), '⑦ the folder is removed while the hub runs: made again, the reading is in it', g.disk());
  const n = world({ first: false, folder: false }); n.write(FIRST()); await n.over(); ok(lane(n.disk(), 'plan:5h') === 20, '⑦ a hub with no folder yet makes it with its first reading', n.disk());
}

console.log('⑧ a machine\'s road and the hub\'s leave the same bytes');
{
  const hub = world(), box = path.join(ROOT, 'machine'); fs.mkdirSync(box); fs.copyFileSync(hub.file, path.join(box, NAME));
  let seed = 41, differ = null; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const t0 = Date.now() - 60e3;
  for (let i = 0; i < 120 && !differ; i++) {
    const at = t0 + i * 400, kind = rnd(6), p = rnd(101) / 100;
    const [o, x] = kind === 0 ? [{ fiveHour: { utilization: p, resetsAt: FIVE } }, {}] : kind === 1 ? [{ sevenDay: { utilization: p, resetsAt: WEEK } }, {}] : kind === 2 ? [{ scopedWeekly: [{ name: 'Made Up', utilization: 1, resetsAt: WEEK }] }, { refused: ['model:made-up'], stated: ['model:made-up'] }]
      : kind === 3 ? [{ overage: { status: 'allowed', isUsingOverage: rnd(2) === 1 } }, {}] : kind === 4 ? [{ scopedWeekly: [] }, { authoritativeScopes: ['model'] }] : [{}, { replace: true }];
    for (const dir of [hub.dir, box]) quiet(() => { const obj = { ...(W.baseOf(dir, KEY) || {}), fetchedAt: at, ...o }; delete obj.limits; W.writeCacheObject({ cacheDir: dir, key: KEY, obj, measuredAt: at, source: 'on-demand', backend: 'claude', ...x }); });
    if (rnd(5) === 0) await turn();
    if (hub.reader.kept(NAME).text !== fs.readFileSync(path.join(box, NAME), 'utf8')) differ = { i, kind, hub: hub.held(), box: JSON.parse(fs.readFileSync(path.join(box, NAME), 'utf8')) };
  }
  await hub.over(); ok(differ === null && fs.readFileSync(hub.file, 'utf8') === fs.readFileSync(path.join(box, NAME), 'utf8'), '⑧ 120 readings of six kinds, seeded: after each one the hub holds what the machine\'s file says, and its own file says it in the end', differ);
}

for (const w of made) { try { for (const n of [NAME, RL.apiWindowSidecarName(KEY)]) w.S.unhold(n); if (w.sw) w.sw.stop(); } catch { } }
clearInterval(OPEN);
report();
