#!/usr/bin/env node
// test-usage-held-text — THE HUB HOLDS THE TEXT OF EACH USAGE READING, THE FILE IS ITS COPY (row B-574d U2a, 主开发 r16082 / r18249 / r18497, lane lg-store-writes).
// In-process over throwaway folders: the REAL writer (src/usage-cache-write.js), the folder's REAL reader (src/usage-cache-folder.js) and, as the other
// writer, the REAL status line tool (data/bin/vibespace-usage); the disk's refusals are placed.
//   ① the tool and the hub in order: its text is taken whole, byte for byte, and the hub writes nothing after it
//   ② the tool replaces the file with what it read BEFORE the hub's last word: the hub's word stands, the tool's own figure enters, the file has both —
//     at the look of the hub's next write, at a pass, and for everyone who looks at the file before either; a wall that was taken back stays gone.
//     RED: its text taken whole; a removal forgotten. The spend guard asked at that moment refuses the turn (RED: it goes)
//   ②ʰ a second hub on the same folder: the vendor's word on paid overage that it heard is this hub's at its next look and stays in the file, whatever the
//     status line wrote there last (RED: taken for the status line's, it is written over and lost to both)
//   ②ᶜ the hub wrote while its clock ran fast: the figures of a terminal enter at once, a full window and an empty one (RED: refused till the clock is there)
//   ③ a disk that refuses: the reading is known, every reader is handed it, it is said once and written at the pass after; what the tool writes there meanwhile
//     is seen at once; a repair it refused is not done; RED: nobody holds it; the held text answers without a look
//   ④ a name leaves at the second pass without it; one that never landed stays; a folder that is gone, or another mounted in its place, takes nothing
//     and is not written; the same share mounted again (another device) is the same folder. The mounts are PLACED: a device number and the mount table.
//     A file nobody had read when the hub made its first reading is the base (RED: taken for the tool's event); a file whose read does not come back
//     takes nothing from a write of the hub (RED)
//   ⑤ torn bytes are kept aside and the held text goes in their place; a file that cannot be read is not written over
//   ⑥ the two window files
//   ⑦ PURE: what of a text enters (src/usage-other-writer.js)
//   ⑧ what a person is told while a disk refuses: the REAL routes (src/usage-routes.js) with a made-up machine: each press's answer, its journal line and
//     GET /api/usage say «not saved», the page has the words; a press looks at the file once a write. RED: a base read of its own
// Run: node scripts/test-usage-held-text.mjs
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { answered } from './lib/status-line-answer.mjs';
import './lib/ledger-asked.mjs';   // ②ᵐ: a guard that has been asked once, its ledger's write landed

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), ROOT = scratch('usage-held-text');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const W = require(path.join(REPO, 'src/usage-cache-write.js')), F = require(path.join(REPO, 'src/usage-cache-folder.js')), OW = require(path.join(REPO, 'src/usage-other-writer.js')), QM = require(path.join(REPO, 'src/quota-model.js'));
const TOOL = path.join(REPO, 'data/bin/vibespace-usage'), { ok, report } = checker();
const NOW_S = Math.floor(Date.now() / 1000), FIVE = NOW_S + 7200, WEEK = NOW_S + 4 * 86400, KEY = 'sub-aaaa1111', J = JSON.stringify;
const M = mutantCopies('usage-held-text', REPO), quiet = (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return fn(); } finally { [console.log, console.warn, console.error] = o; } };

// ── THE DISK, IN A LEG'S HAND ──
const disk = { refuse: null };   // the code every write under `at` is refused with
const real = { writeFileSync: fs.writeFileSync, renameSync: fs.renameSync };
for (const n of Object.keys(real)) fs[n] = function (p, ...a) { if (disk.refuse && String(p).startsWith(disk.at)) throw Object.assign(new Error('a placed refusal'), { code: disk.refuse }); return real[n].call(this, p, ...a); };
// what is mounted at a folder: { dev, source } for every path under it, the folder's own disk where nothing is placed
let mount = null; const statSync = fs.statSync, P = { stat: fs.promises.stat, readFile: fs.promises.readFile }, under = (p) => !!mount && String(p).startsWith(mount.at);
const placed = (st) => new Proxy(st, { get: (t, k) => (k === 'dev' ? mount.dev : typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
fs.statSync = function (p, ...a) { const st = statSync.call(this, p, ...a); return under(p) ? placed(st) : st; };
fs.promises.stat = async function (p, ...a) { const st = await P.stat.call(this, p, ...a); return under(p) ? placed(st) : st; };
fs.promises.readFile = async function (p, ...a) { if (mount && String(p) === '/proc/self/mountinfo') return `1 0 0:1 / / rw - ext4 /dev/made-up rw\n2 1 0:2 / ${fs.realpathSync(mount.at)} rw - nfs4 ${mount.source} rw\n`; return P.readFile.call(this, p, ...a); };
const refusing = (w, code) => { disk.at = w.dir; disk.refuse = code; };
const heals = () => { disk.refuse = null; };

const FIRST = () => ({ fetchedAt: Date.now() - 90e3, orgUuid: 'org-made-up', fiveHour: { utilization: 0.2, resetsAt: FIVE }, sevenDay: { utilization: 0.3, resetsAt: WEEK }, scopedWeekly: [{ name: 'Made Up', utilization: 0.1, resetsAt: WEEK }], overage: { status: 'rejected', isUsingOverage: false } });
let worlds = 0;
/** one folder with one account's reading, as the hub wrote it, and the folder's reader over it */
function world({ first = true, folder = true, share = null, by = F, more = {} } = {}) {
  const dir = path.join(ROOT, `w${++worlds}`, 'usage-cache'), lines = [], file = path.join(dir, `${KEY}.json`);
  fs.mkdirSync(folder ? dir : path.dirname(dir), { recursive: true }); if (share) mount = { at: path.dirname(dir), ...share };
  const w = { dir, file, lines };
  w.write = (o, more = {}) => quiet(() => { const obj = { ...(W.baseOf(dir, KEY) || {}), ...o }; delete obj.limits; return W.writeCacheObject({ cacheDir: dir, key: KEY, obj, source: 'on-demand', backend: 'claude', ...more }); });   // as each producer: it spreads its base, and the typed limits are built anew from its figures
  if (first) w.write(FIRST());
  w.text = () => fs.readFileSync(file, 'utf8'); w.onDisk = () => JSON.parse(w.text());
  w.reader = by.forDir(dir, { log: (l) => lines.push(l), ...more });
  w.pass = async () => { await w.reader.refresh(); for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); };
  w.held = () => { const k = w.reader.kept(`${KEY}.json`); return typeof k.text === 'string' ? JSON.parse(k.text) : k; };
  w.heldText = () => w.reader.kept(`${KEY}.json`).text;
  return w;
}
const run = () => new Promise((r) => setTimeout(r, 1));   // a new run of the loop: no look is left of the one before
/** what the REAL tool leaves for a file that holds `text`, rendering `rl` right after an answer: run on a folder of its own */
let tools = 0;
function toolOver(text, rl) {
  const dir = path.join(ROOT, `tool${++tools}`), f = path.join(dir, `${KEY}.json`), link = path.join(dir, 'link'); fs.mkdirSync(dir, { recursive: true });
  real.writeFileSync(f, text); const old = new Date(Date.now() - 3600e3); fs.utimesSync(f, old, old); fs.symlinkSync(path.join(dir, KEY), link);
  const p = spawnSync(process.execPath, [TOOL], { input: J(answered(dir, { session_id: 'conv-made', rate_limits: rl })), encoding: 'utf8', env: { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, VIBESPACE_USAGE_CACHE: dir, VIBESPACE_ACCOUNT_LINK: link, HOME: dir }, timeout: 15000 });
  const out = fs.readFileSync(f, 'utf8'); if (out === text) throw new Error('the tool wrote nothing: ' + (p.stderr || p.status));
  return out;
}
const five = (p) => ({ five_hour: { used_percentage: p, resets_at: FIVE } }), week = (p) => ({ seven_day: { used_percentage: p, resets_at: WEEK } });
const lane = (o, l) => { const x = QM.lanesOfReading(o).find((r) => r.lane === l); return x ? Math.round(x.usedPct) : null; };
const inUse = (o) => !!(o && o.overage && o.overage.isUsingOverage);
/** what each who looks at an account's file goes by */
const RR = require(path.join(REPO, 'src/run-reads.js')), RP = require(path.join(REPO, 'src/reading-repair.js')), looks = (x) => ({ file: W.readCacheJson(x.file), object: W.readCacheObject(x.dir, KEY), door: W.readReading(x.file, KEY), run: W.readReading(x.file, KEY, { via: RR }) });

// ── ① IN ORDER ──
{
  const w = world(), seen = []; await w.pass(); await run();
  const start = w.held(); ok(lane(start, 'plan:5h') === 20 && lane(start, 'model:made-up') === 10 && !inUse(start), '① the folder\'s reader holds the account\'s reading', start);
  let p = 21;
  for (const rl of [{ ...five(p), ...week(31) }, five(p + 1), week(32), { ...five(p + 2), ...week(33) }]) {
    const t = toolOver(w.text(), rl); real.writeFileSync(w.file, t); await w.pass(); await run();
    seen.push({ whole: w.heldText() === t, untouched: w.text() === t, five: lane(w.held(), 'plan:5h'), week: lane(w.held(), 'plan:7d') });
    if (seen.length === 2) { w.write({ fetchedAt: Date.now(), overage: { status: 'allowed', isUsingOverage: true } }); await run(); }   // the hub speaks between two renders
  }
  ok(seen.every((s) => s.whole && s.untouched), '① four renders of the real tool, a write of the hub between them: each text is taken whole, byte for byte, and no write of the hub follows', seen);
  ok(J(seen.map((s) => [s.five, s.week])) === J([[21, 31], [22, 31], [22, 32], [23, 33]]) && inUse(w.held()), '① …and what it stated is what is held, beside the hub\'s own word', { seen, held: w.held() });
}

// ── ② THE TOOL READ THE FILE BEFORE THE HUB'S LAST WORD ──
/** the tool reads, the hub says «paid overage in use», the tool replaces the file with what it read */
async function race() {
  const w = world(); await w.pass(); await run();
  const late = toolOver(w.text(), five(44));
  w.write({ fetchedAt: Date.now(), overage: { status: 'allowed', isUsingOverage: true } }); await run();
  real.writeFileSync(w.file, late); await run();
  return w;
}
const bothStand = (o) => inUse(o) && lane(o, 'plan:5h') === 44 && lane(o, 'plan:7d') === 30 && lane(o, 'model:made-up') === 10 && o.orgUuid === 'org-made-up';
{
  const w = await race(); ok(!inUse(w.onDisk()) && lane(w.onDisk(), 'plan:5h') === 44, '② the scene: the file has the tool\'s figure and has lost the hub\'s word', w.onDisk());
  w.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.31, resetsAt: WEEK } }); await run();
  ok(inUse(w.onDisk()) && lane(w.onDisk(), 'plan:5h') === 44 && lane(w.onDisk(), 'plan:7d') === 31, '② the hub\'s next write, before any pass: its word stands, the tool\'s figure is in, the file has both', w.onDisk());
  const p = await race(); await p.pass();
  ok(bothStand(p.held()) && bothStand(p.onDisk()) && p.text() === p.heldText(), '② a pass finds it: the same, and the hub\'s word is written again', p.onDisk());
  const before = p.text(); await p.pass(); ok(p.text() === before, '② …once: the next pass writes nothing');
  const l = await race(), T0 = l.heldText(), F0 = l.text();
  const all = looks(l); ok(Object.values(all).every(bothStand) && l.text() === F0 && l.heldText() === T0, '② whoever looks at the file before any write or pass is told the same, and the look changes nothing', all);
  fs.unlinkSync(l.file); const none = looks(l); real.writeFileSync(l.file, '{"torn": 1'); const torn = looks(l);
  ok([none, torn].every((x) => Object.values(x).every((o) => inUse(o) && lane(o, 'plan:5h') === 20)) && W.readingUnread(KEY) === null, '② …a file that is gone or torn takes nothing from a look, and marks nobody', { none: none.door, torn: torn.door });
  const enter = OW.enter; OW.enter = () => ({ whole: true });
  try { const q = await race(); ok(Object.values(looks(q)).every((o) => !inUse(o)), '② RED: …and every look misses it'); const r = await race(); await r.pass(); ok(!inUse(r.held()), '② RED: with the other writer\'s text taken whole «paid overage in use» is lost', r.held()); } finally { OW.enter = enter; }
}
/** a wall, read by the tool, taken back by the hub; then the tool replaces the file */
async function takenBack() {
  const w = world({ first: false }); w.write({ fetchedAt: Date.now() - 60e3, sevenDay: { utilization: 0.3, resetsAt: WEEK }, scopedWeekly: [{ name: 'Made Up', utilization: 0.1, resetsAt: WEEK }], overage: { status: 'rejected', isUsingOverage: false } }); await w.pass(); await run();
  const clear = w.held();
  w.write({ fetchedAt: Date.now() - 5000, scopedWeekly: [{ name: 'Made Up', utilization: 1, resetsAt: WEEK }] }, { refused: ['model:made-up'], stated: ['model:made-up'] }); await run();
  const walled = lane(w.onDisk(), 'model:made-up'), late = toolOver(w.text(), week(33));
  quiet(() => W.writeCacheObject({ cacheDir: w.dir, key: KEY, obj: { ...clear }, replace: true, source: 'wall-take-back', backend: 'claude' })); await run();
  const back = lane(w.onDisk(), 'model:made-up'); real.writeFileSync(w.file, late); await w.pass();
  return { w, walled, back, after: lane(w.held(), 'model:made-up'), file: lane(w.onDisk(), 'model:made-up'), week: lane(w.held(), 'plan:7d') };
}
{
  const t = await takenBack(); ok(t.walled === 100 && t.back === 10 && t.after === 10 && t.file === 10 && t.week === 33, '② a wall that was taken back does not return with an older text; the week it stated enters', { ...t, w: undefined });
  const words = OW.wordsAfter; OW.wordsAfter = () => new Map();
  const sf = OW.enter; OW.enter = (h, x, o) => sf(h, x, { ...o, words: null });
  try { const r = await takenBack(); ok(r.back === 10 && r.after === 100, '② RED: with the hub\'s removals forgotten the wall is back', { ...r, w: undefined }); } finally { OW.wordsAfter = words; OW.enter = sf; }
}

// ── ②ᵐ THE MONEY'S OWN DOOR ──
const CAP = require(path.join(REPO, 'src/rate-limit-capture.js')), GUARD = require(path.join(REPO, 'src/server/spend-guard.js')), [O_SRC, F_SRC] = ['src/usage-other-writer.js', 'src/usage-cache-folder.js'].map((f) => fs.readFileSync(path.join(REPO, f), 'utf8'));
/** a limit report of the vendor, as a chat's program hands it on; `week`: it states the week's figure */
const report1 = (inUseNow, { week: w7 = null } = {}) => CAP.parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day', resetsAt: WEEK, overageStatus: 'allowed', isUsingOverage: inUseNow, ...(w7 != null ? { utilization: w7, unifiedWindows: { seven_day: { utilization: w7, resetsAt: WEEK } } } : {}) } });
const heard = (hub, w, ev, more = {}) => quiet(() => hub.captureRateLimitEvent({ cacheDir: w.dir, key: KEY, identityIds: [KEY], ev, ...more }));
let guards = 0;
/** may a turn that nobody typed go on this account? asked of the REAL spend guard, which reads the account's file through the reading's own door */
const mayGo = (w, door = W) => { const dataDir = path.join(ROOT, `guard${++guards}`); fs.mkdirSync(dataDir); const g = quiet(() => GUARD.create({ dataDir, serverSetting: () => undefined, identityOf: () => ({ key: KEY, name: 'Made Up' }), readCacheFor: () => door.readReading(w.file, KEY), getUserTodos: () => null, log: () => { } })); const v = quiet(() => g.authorize({ reason: 'auto-resume', session: { id: KEY } })); return v.ok ? 'goes' : v.why; };
const swapped = async (changed, fn) => { const was = { ...OW }; Object.assign(OW, changed); try { return await fn(); } finally { Object.assign(OW, was); } };
{
  /** the hub hears «paid overage in use»; a status line that had read the file before lays its text over it */
  const late = async () => { const w = world({ first: false }); w.write({ ...FIRST(), overage: undefined }); heard(CAP, w, report1(false)); await w.pass(); await run(); const free = mayGo(w), t = toolOver(w.text(), five(44)); heard(CAP, w, report1(true)); await run(); const told = mayGo(w); real.writeFileSync(w.file, t); const at = mayGo(w); await w.pass(); return { free, told, at, after: mayGo(w) }; };
  const s = await late(); ok(J(s) === J({ free: 'goes', told: 'overage-in-use', at: 'overage-in-use', after: 'overage-in-use' }), '②ᵐ a turn nobody typed is refused while paid overage is in use, also in the moment after a late status line took that word from the file', s);
  const r = await swapped({ enter: () => ({ whole: true }) }, late); ok(r.told === 'overage-in-use' && r.at === 'goes' && r.after === 'goes', '②ᵐ RED (its text taken whole): the turn goes, on paid overage', r);
}

// ── ②ʰ A SECOND HUB ON THE SAME FOLDER ──
/** another hub's process: its own copies of what knows and keeps the readings, over the same files. A module that asks for another one only as it works
 *  (rate-limit-capture.js for the write path) is handed the copies too, for the time of the call: else the report would be this hub's own */
function anotherHub() {
  const files = ['usage-cache-write', 'usage-cache-folder', 'usage-other-writer', 'rate-limit-capture', 'run-reads'].map((n) => require.resolve(path.join(REPO, `src/${n}.js`))), own = files.map((f) => require.cache[f]);
  const stand = (set) => files.forEach((f, i) => { if (set[i]) require.cache[f] = set[i]; else delete require.cache[f]; });
  stand([]); let made, its; try { made = files.map((f) => require(f)); its = files.map((f) => require.cache[f]); } finally { stand(own); }
  const [write, folder, , cap] = made, as = (fn) => (...a) => { stand(its); try { return fn(...a); } finally { stand(own); } };
  return { write, folder, cap: { captureRateLimitEvent: as(cap.captureRateLimitEvent) } };
}
{
  const theirs = (w, hub) => { const r = hub.folder.forDir(w.dir, { log: () => { } }); return { held: () => JSON.parse(r.kept(`${KEY}.json`).text), pass: async () => { await r.refresh(); for (let i = 0; i < 4; i++) await new Promise((z) => setImmediate(z)); } }; }, uses = (o) => !!(o && o.overage && o.overage.inUse);
  /** this hub holds «not in use»; the other one's chat hears «in use» · `last`: who wrote the file before, and whether the report states a week */
  const scene = async (last) => {
    const w = world({ first: false }); w.write({ ...FIRST(), overage: undefined }); heard(CAP, w, report1(false, { week: 0.31 }), { producer: 'ev:conv-here', now: Date.now() - 30e3 }); if (last === 'status line') real.writeFileSync(w.file, toolOver(w.text(), five(41))); await w.pass(); await run();
    const hub = anotherHub(), b = theirs(w, hub); await b.pass(); const same0 = J(b.held()) === J(w.held()) && !uses(w.held());
    heard(hub.cap, w, report1(true, last === 'status line' ? {} : { week: 0.32 }), { producer: 'ev:conv-there' }); await run();
    const look = uses(W.readReading(w.file, KEY)); await w.pass(); const turn = mayGo(w), here = uses(w.held()), file = uses(w.onDisk()), t = w.text();
    await b.pass(); await w.pass(); await b.pass(); await w.pass();
    return { same0, look, turn, here, file, there: uses(b.held()), quiet: w.text() === t };
  };
  const good = J({ same0: true, look: true, turn: 'overage-in-use', here: true, file: true, there: true, quiet: true });
  const a = await scene('hub'), s = await scene('status line');
  ok(J(a) === good, '②ʰ the other hub\'s chat heard «paid overage in use»: this hub knows it at its next look at the file; from its next pass on, thirty seconds at the most, no turn goes that nobody typed; the file keeps it, and further passes of both write nothing', a);
  ok(J(s) === good, '②ʰ …also on a file that a status line wrote last, whose name the report leaves on it', s);
  const WIDE = [O_SRC, '  return its(text.fiveHour) || its(text.sevenDay)', "  return text.source === 'passive' || !same(text.fiveHourAbsentWitnesses, held.fiveHourAbsentWitnesses) || its(text.fiveHour) || its(text.sevenDay)", 'the-two-wide-signs'];
  const old = M.load('src/usage-other-writer.js', anchored(anchored(...WIDE), '  const at = pos(isObj(text.overage) && text.overage.asOf);\n', '  const at = 0;\n', 'no-newer-overage'), 'second-hub-unknown');
  const ra = await swapped({ enter: old.enter }, () => scene('hub')), rs = await swapped({ enter: old.enter }, () => scene('status line'));
  ok([ra, rs].every((x) => x.same0 && !x.look && x.turn === 'goes' && !x.here && !x.file), '②ʰ RED (its report taken for the status line\'s): an unattended turn goes on paid overage, and the vendor\'s word is written over', { ra, rs });
  // one sign-in in two rows, the twin's row last written by a terminal: a report on the other row (a model's cap) reaches the twin too, with a field that no other hub has
  const twin = async () => {
    const w = world(); real.writeFileSync(w.file, toolOver(w.text(), five(41))); await w.pass(); await run(); const hub = anotherHub(), b = theirs(w, hub); await b.pass(); const was = w.text(), texts = [];
    quiet(() => hub.cap.captureRateLimitEvent({ cacheDir: w.dir, key: 'sub-other-row', identityIds: ['sub-other-row', KEY], ev: CAP.parseRateLimitEvent({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: 'seven_day_opus', utilization: 0.6, resetsAt: WEEK } }) })); await run(); const told = w.text() !== was;
    for (let i = 0; i < 3; i++) { await w.pass(); texts.push(w.text()); await b.pass(); texts.push(w.text()); }
    return { told, moves: texts.slice(1).filter((x, k) => x !== texts[k]).length, last: texts[4] === texts[3] && texts[5] === texts[4], alike: J(b.held()) === J(w.held()) };
  };
  const tw = await twin(), wide = M.load('src/usage-other-writer.js', anchored(...WIDE), 'the-two-wide-signs'), tx = await swapped({ enter: wide.enter }, twin);
  ok(tw.told && tw.last && tw.moves === 0 && tw.alike, '②ʰ two hubs, one sign-in in two rows: a report on the one reaches the other row, and no pass of either writes it again', tw);
  ok(tx.told && !tx.last === true || tx.moves > 0, '②ʰ RED (the name of the last writer and the witness rows are signs of the status line): the two write over each other', tx);
}

// ── ②ᶜ THE CLOCK RAN FAST WHEN THE HUB WROTE, AND WAS SET RIGHT ──
{
  const scene = async (had, says) => {
    const w = world({ first: false }), ahead = Date.now() + 50 * 60e3; w.write({ ...FIRST(), fetchedAt: ahead, fiveHour: { utilization: had / 100, resetsAt: FIVE } }, had === 100 ? { refused: ['plan:5h'], stated: ['plan:5h'] } : {}); await w.pass(); await run();
    const before = lane(w.held(), 'plan:5h'); real.writeFileSync(w.file, toolOver(w.text(), five(says))); await run(); const look = lane(W.readReading(w.file, KEY), 'plan:5h'); await w.pass(); const one = [lane(w.held(), 'plan:5h'), lane(w.onDisk(), 'plan:5h')]; await w.pass();
    return { before, look, one, two: [lane(w.held(), 'plan:5h'), lane(w.onDisk(), 'plan:5h')], word: inUse(w.held()) };
  };
  const room = await scene(100, 3), full = await scene(40, 100);
  ok(J(room) === J({ before: 100, look: 3, one: [3, 3], two: [3, 3], word: false }), '②ᶜ held full by a stamp 50 minutes ahead, the terminal says 3 %: the account has room, at once and after two passes', room);
  ok(J(full) === J({ before: 40, look: 100, one: [100, 100], two: [100, 100], word: false }), '②ᶜ held at 40 %, the terminal says full: it is full', full);
  const old = M.load('src/usage-other-writer.js', anchored(O_SRC, '(pos(v) > now ? 0 : pos(v))', 'pos(v)', 'ahead-counts'), 'ahead-counts');
  const r3 = await swapped({ enter: old.enter }, () => scene(100, 3)); ok(r3.look === 100 && J(r3.two) === J([100, 100]), '②ᶜ RED (the same, the other way): the account that has room again reads full', r3);
  const r = await swapped({ enter: old.enter }, () => scene(40, 100)); ok(r.look === 40 && J(r.two) === J([40, 40]), '②ᶜ RED (a stamp ahead of the clock counts): the spent account reads 40 %, and the terminal\'s figure is written over', r);
}

// ── ②ʳ A REPAIR WHILE A PASS IS OUT, AND WHAT THE HUB WRITES BEHIND IT ──
{
  const T = Date.now() - 60e3, scene = async (by) => {
    let gate = null, open = null, reads = 0; const fsp = { ...fs.promises, readFile: async (...a) => { const text = await fs.promises.readFile(...a); reads++; if (gate) await gate; return text; } };
    const w = world({ first: false, by, more: { fsp } }), foreign = { ...FIRST(), fetchedAt: T, fiveHour: { utilization: 0.95, resetsAt: FIVE } }; w.write(foreign, { measuredAt: T }); await w.pass(); await run();
    gate = new Promise((r) => { open = r; }); const n = reads, pass = w.reader.refresh(); for (let i = 0; i < 200 && reads === n; i++) await run();   // it has read the other account's figures
    w.write({ ...FIRST(), fetchedAt: T - 40e3 }, { replace: true, measuredAt: T - 40e3 }); w.write({ fiveHour: { utilization: 0.24, resetsAt: FIVE }, fetchedAt: T - 30e3 }, { measuredAt: T - 30e3 }); open(); gate = null; await pass; await run(); return lane(w.held(), 'plan:5h');
  };
  const g = await scene(F), r = await scene(M.load('src/usage-cache-folder.js', anchored(F_SRC, 'if (own) own.set(n, { text: t, replace: standsOutright(n) }); return t', 'if (own) own.set(n, { text: t, replace: false }); return t', 'a-look-forgets-the-repair'), 'a-look-forgets-the-repair'));
  ok(g === 24, '②ʳ the account\'s own reading, written behind the repair, stands over what the pass had read', g); ok(r === 95, '②ʳ RED (the look of that write forgets the repair): the other account\'s figures are back', r);
}

// ── ③ A DISK THAT REFUSES ──
{
  const gone = async (by) => { const w = world({ by }); await w.pass(); fs.unlinkSync(w.file); await w.pass(); refusing(w, 'EROFS'); const r = w.write({ fiveHour: { utilization: 0.47, resetsAt: FIVE } }); await w.pass(); const held = w.reader.kept(`${KEY}.json`).text ? lane(w.held(), 'plan:5h') : null; heals(); await w.pass(); await run(); return { unsaved: r.unsaved, held, disk: fs.existsSync(w.file) ? lane(w.onDisk(), 'plan:5h') : null }; };
  const g = await gone(F), r = await gone(M.load('src/usage-cache-folder.js', anchored(F_SRC, 'noteWords(n, text, was, replace); missed.delete(n);', 'noteWords(n, text, was, replace);', 'gone-counted-on'), 'gone-counted-on'));
  ok(J(g) === J({ unsaved: 'EROFS', held: 47, disk: 47 }), '③ a file that is gone, and a reading in between that the disk refuses: it counts as gone from there on, and the reading is written', g); ok(r.held === null && r.disk === null, '③ RED (counted on from before): the account\'s reading is dropped', r);
  const w = world(); refusing(w, 'EROFS'); const h = heard(CAP, w, report1(false, { week: 0.5 })); heals(); ok(h.ok === true && h.unsaved === 'EROFS', '③ who hands a limit report on hears that it is not on the disk', h);
}
{
  const w = world(); await w.pass(); await run(); const was = w.text(); refusing(w, 'EROFS');
  const a = w.write({ fetchedAt: Date.now(), fiveHour: { utilization: 1, resetsAt: FIVE } }, { refused: ['plan:5h'], stated: ['plan:5h'] }); await run();
  ok(a.ok === true && a.unsaved === 'EROFS' && w.text() === was, '③ a limit that is met on a disk that refuses: known, and «not saved» by its code; the file is as it was', { ok: a.ok, unsaved: a.unsaved });
  const readers = { file: W.readCacheObject(w.dir, KEY), door: W.readReading(w.file, KEY), via: W.readCacheJson(w.file, { via: w.reader.via }), shown: W.shownReading(w.reader.kept(`${KEY}.json`), KEY), base: W.baseOf(w.dir, KEY) }; await run();
  ok(Object.values(readers).every((r) => lane(r, 'plan:5h') === 100), '③ …every reader is handed it, one that asks the file among them', Object.fromEntries(Object.entries(readers).map(([k, r]) => [k, lane(r, 'plan:5h')])));
  await w.pass(); w.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.35, resetsAt: WEEK } }); await run(); await w.pass();
  ok(lane(w.held(), 'plan:5h') === 100 && lane(w.held(), 'plan:7d') === 35 && w.text() === was && w.reader.unsaved().get(`${KEY}.json`).code === 'EROFS', '③ two passes and a report later it stands, and the report stands on it', w.held());
  heals(); await w.pass();
  ok(w.text() === w.heldText() && lane(w.onDisk(), 'plan:5h') === 100 && lane(w.onDisk(), 'plan:7d') === 35 && w.reader.unsaved().size === 0, '③ the disk is back: the pass after writes it', w.onDisk());
  const said = w.lines.filter((l) => /not saved/.test(l)), saved = w.lines.filter((l) => / saved$/.test(l) && !/not saved/.test(l));
  ok(said.length === 1 && /\(EROFS\)/.test(said[0]) && saved.length === 1 && !w.lines.some((l) => l.includes(ROOT)), '③ said once, and once when it is over, never with a path', w.lines);
  // …and another writer meanwhile
  const x = world(); await x.pass(); await run(); refusing(x, 'ENOSPC'); x.write({ fetchedAt: Date.now(), overage: { status: 'allowed', isUsingOverage: true } }); await run();
  real.writeFileSync(x.file, toolOver(x.text(), five(47))); heals(); await x.pass();
  ok(inUse(x.onDisk()) && lane(x.onDisk(), 'plan:5h') === 47 && x.text() === x.heldText(), '③ the tool wrote while the hub could not: both are in the file', x.onDisk());
  // …and is asked for before any write or pass of the hub
  const y = world(); await y.pass(); await run(); refusing(y, 'ENOSPC'); y.write({ fetchedAt: Date.now(), overage: { status: 'allowed', isUsingOverage: true } }); await run();
  real.writeFileSync(y.file, toolOver(y.text(), five(100))); const F1 = y.text(), seen = looks(y), waits = y.reader.unsaved().size;
  ok(Object.values(seen).every((o) => inUse(o) && lane(o, 'plan:5h') === 100) && y.text() === F1 && waits === 1, '③ a limit the tool wrote there meanwhile is seen by the first who looks, beside the hub\'s own word; the look writes nothing', seen.door);
  const holder = y.reader.holder; y.reader.holder = (n) => { const h = holder(n); return { ...h, told: () => h.ahead() }; };
  ok(Object.values(looks(y)).every((o) => lane(o, 'plan:5h') === 20), '③ RED: where the held text answers without a look at the file, nobody sees that limit before the next pass'); y.reader.holder = holder; heals(); await y.pass();
  // …and a one-shot's repair
  const z = world(); await z.pass(); await run(); const fix = () => quiet(() => RP._writeCacheAtomic(z.dir, KEY, { fetchedAt: Date.now(), source: 'repair', sevenDay: { utilization: 0.11, resetsAt: WEEK } })); refusing(z, 'EROFS');
  let threw = null; try { fix(); } catch (e) { threw = e; } await run(); const knows = lane(z.held(), 'plan:7d'), file0 = lane(z.onDisk(), 'plan:7d'); heals();
  ok(!!threw && threw.code === 'EROFS' && knows === 11 && file0 === 30 && fix() === true && lane(z.onDisk(), 'plan:7d') === 11, '③ a repair the disk refused is not done: the hub goes by it, and its one-shot is told, so that it is made again', { threw: threw && threw.code, knows, file0 });
  const lone = path.join(ROOT, 'nobody-holds'); fs.mkdirSync(lone, { recursive: true }); disk.at = lone; disk.refuse = 'EROFS';
  const no = quiet(() => W.writeCacheObject({ cacheDir: lone, key: KEY, obj: { fetchedAt: Date.now(), sevenDay: { utilization: 0.1, resetsAt: WEEK } }, backend: 'claude' })); heals();
  ok(no.ok === false && no.writeFailed === true && no.code === 'EROFS', '③ RED: where nobody holds the folder\'s texts (a machine\'s agent) the write has failed, as ever', no);
}

// …and one that is refused for good holds no other
{
  const N = 'sub-bbbb2222', scene = async (by) => {
    const w = world({ by }); await w.pass(); await run(); refusing(w, 'EROFS');
    w.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.4, resetsAt: WEEK } }); await run(); quiet(() => W.writeCacheObject({ cacheDir: w.dir, key: N, obj: { fetchedAt: Date.now(), sevenDay: { utilization: 0.6, resetsAt: WEEK } }, source: 'on-demand', backend: 'claude' })); await run();
    disk.at = w.file;   // the first in line is refused for good, the other no more
    const there = []; for (let i = 0; i < 2; i++) { await w.pass(); there.push(fs.existsSync(path.join(w.dir, `${N}.json`))); }
    heals(); return there;
  };
  const s = await scene(F); ok(J(s) === J([false, true]), '③ two texts wait and the first one\'s file is refused for good: the other lands at the second pass', s);
  const red = await scene(M.load('src/usage-cache-folder.js', anchored(anchored(fs.readFileSync(path.join(REPO, 'src/usage-cache-folder.js'), 'utf8'), 'if (o) { owing.delete(n); owing.set(n, o); } return; }', 'return; }', 'keeps-its-place'), 'owing.delete(n); owing.set(n, { text, disk:', 'owing.set(n, { text, disk:', 'keeps-its-place-2'), 'keeps-its-place')); ok(J(red) === J([false, false]), '③ RED (it keeps its place in the line): the other waits behind it', red);
}

// ── ④ WHAT GOES, AND WHAT DOES NOT ──
{
  const w = world(), N = 'sub-bbbb2222'; await w.pass(); await run(); refusing(w, 'EIO');
  const a = quiet(() => W.writeCacheObject({ cacheDir: w.dir, key: N, obj: { fetchedAt: Date.now(), sevenDay: { utilization: 0.6, resetsAt: WEEK } }, source: 'on-demand', backend: 'claude' })); await run();
  for (let i = 0; i < 3; i++) await w.pass();
  ok(a.unsaved === 'EIO' && W.listCacheDir(w.dir).includes(`${N}.json`) && lane(W.readCacheObject(w.dir, N), 'plan:7d') === 60, '④ a new account\'s first reading that never landed stands, and is in the folder\'s list', W.listCacheDir(w.dir));
  heals(); await w.pass(); ok(fs.existsSync(path.join(w.dir, `${N}.json`)) && W.listCacheDir(w.dir).filter((n) => n === `${N}.json`).length === 1, '④ …until its file is made');
  fs.unlinkSync(w.file); await w.pass(); const one = w.held(); await w.pass(); const two = w.held();
  ok(lane(one, 'plan:5h') === 20 && two.none === true, '④ a file somebody removed: it stands for one pass and is gone at the second', { one, two });

  // a data folder on a share: the share goes, an empty folder of the disk below stands at its path, the share comes back under another device number
  const SHARE = 'made-up-server:/export', g = world({ share: { dev: 71, source: SHARE } }); await g.pass(); await run(); const away = `${g.dir}-away`; fs.renameSync(g.dir, away);
  mount.dev = 9; mount.source = '/dev/below';
  await g.pass(); await g.pass(); await g.pass(); const st = g.reader.state();
  ok(lane(g.held(), 'plan:5h') === 20 && st.held === true && st.error === 'folder-gone', '④ the share is gone for three passes: nothing leaves, and the state says the readings grow older', st);
  const wall = (x) => x.write({ fetchedAt: Date.now(), fiveHour: { utilization: 1, resetsAt: FIVE }, overage: { status: 'allowed', isUsingOverage: true } }, { refused: ['plan:5h'], stated: ['plan:5h'] });
  const b = wall(g); await run();
  ok(b.unsaved === 'ENOENT' && !fs.existsSync(g.dir), '④ …a write does not make a folder below it: held, not saved', { unsaved: b.unsaved });
  fs.mkdirSync(g.dir); real.writeFileSync(path.join(g.dir, 'sub-cccc3333.json'), '{"fetchedAt": 1}'); await g.pass(); await g.pass(); let no = null; try { W.readCacheJson(path.join(g.dir, 'sub-cccc3333.json')); } catch (e) { no = e && e.code; }
  ok(no === 'EFOLDER', '④ …a file of that other folder is no reading of an account the hub knows nothing of: it is told by its code, never as «no reading»', no); fs.unlinkSync(path.join(g.dir, 'sub-cccc3333.json')); const c = g.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.36, resetsAt: WEEK } }); await run();
  ok(lane(g.held(), 'plan:5h') === 100 && lane(g.held(), 'plan:7d') === 36 && g.reader.state().error === 'another-folder' && c.unsaved === 'EFOLDER' && fs.readdirSync(g.dir).length === 0, '④ another folder stands there: nothing leaves, and nothing is written into it', { state: g.reader.state(), unsaved: c.unsaved, there: fs.readdirSync(g.dir) });
  fs.rmSync(g.dir, { recursive: true }); fs.renameSync(away, g.dir); mount.dev = 72; mount.source = SHARE; await g.pass();
  ok(lane(g.onDisk(), 'plan:5h') === 100 && lane(g.onDisk(), 'plan:7d') === 36 && inUse(g.onDisk()) && g.reader.state().held === false && g.text() === g.heldText(), '④ the share is back, with its older text and another device number: it is the same folder; the wall and «overage in use» stand, and are written', { state: g.reader.state(), disk: g.onDisk() });
  await g.pass(); ok(g.reader.state().held === false && g.reader.unsaved().size === 0, '④ …and the pass after knows it by its new number', g.reader.state()); mount = null;
  // …and one that somebody took off its own disk: the next write makes it
  const m = world(); await m.pass(); await run(); fs.rmSync(m.dir, { recursive: true }); await m.pass(); const mid = m.reader.state().error, y = wall(m); await run(); await m.pass();
  ok(mid === 'folder-gone' && y.ok === true && !y.unsaved && lane(m.onDisk(), 'plan:5h') === 100 && lane(m.onDisk(), 'plan:7d') === 30 && m.reader.state().held === false, '④ a folder that was removed from its own disk is made by the next write, with all the hub holds of that account', { mid, unsaved: y.unsaved });
  const n = world({ first: false, folder: false }); n.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.2, resetsAt: WEEK } }); await run(); await n.pass();
  ok(lane(n.onDisk(), 'plan:7d') === 20 && lane(n.held(), 'plan:7d') === 20 && n.reader.state().held === false, '④ a first start, no folder yet: the first reading makes it', n.reader.state());
  // the folder was not there at the start and its place took no write; then it is there, with what the hub had written in the life before
  const before = world(); before.write({ fetchedAt: Date.now() - 80e3, overage: { status: 'allowed', isUsingOverage: true } }); const old = before.text();
  const late = async () => {
    const x = world({ first: false, folder: false }); refusing(x, 'EACCES'); const r = x.write({ fetchedAt: Date.now(), fiveHour: { utilization: 1, resetsAt: FIVE } }, { refused: ['plan:5h'], stated: ['plan:5h'] }); await run(); const alone = x.held();
    heals(); fs.mkdirSync(x.dir); real.writeFileSync(x.file, old); const met = looks(x), was = x.text() === old; await x.pass(); return { r, alone, met, was, held: x.held(), disk: x.onDisk() };
  };
  const all = (o) => inUse(o) && lane(o, 'plan:5h') === 100 && lane(o, 'plan:7d') === 30 && lane(o, 'model:made-up') === 10 && o.orgUuid === 'org-made-up' && QM.lanesOfReading(o).find((q) => q.lane === 'plan:5h').refusedAt > 0;
  const la = await late(); ok(la.r.unsaved === 'EACCES' && lane(la.alone, 'plan:5h') === 100 && lane(la.alone, 'plan:7d') === null && all(la.held) && all(la.disk) && Object.values(la.met).every(all) && la.was, '④ a file nobody had read when the hub made its first reading of that account is the base, whole: «overage in use», the week, the cap and the identity stand, the limit that waited is laid over them', la);
  const base = OW.onBase; OW.onBase = (b, s) => OW.enter(s, b, { now: Date.now(), waits: true }).obj; try { const r = await late(); ok(lane(r.held, 'plan:5h') === 100 && !inUse(r.held), '④ RED: that file taken for an event of the tool: «overage in use» is lost', r.held); } finally { OW.onBase = base; }
  // one file whose read does not come back, and a write of the hub while the other files are read
  const plain = fs.promises.readFile;
  const stuck = async (by) => {
    const x = world({ by, more: { callMs: 20 } }), two = path.join(x.dir, 'sub-bbbb2222.json'); real.writeFileSync(two, x.text()); await x.pass(); await run();
    let back = null, go = null, later = false; fs.promises.readFile = function (p, ...a) { if (String(p) === x.file) return new Promise((r) => { back = r; }); if (String(p) === two && later) return new Promise((r) => { go = () => r(plain.call(this, p, ...a)); }); return plain.call(this, p, ...a); };
    try {
      await x.pass(); later = true; const p = x.reader.refresh(); for (let i = 0; i < 200 && !go; i++) await run();   // its read stays out; the second file is read now, in a pass that has passed over the first
      x.write({ fetchedAt: Date.now(), overage: { status: 'allowed', isUsingOverage: true } }); const wrote = inUse(x.onDisk()); go(); await p; const held = x.held(), asks = W.readReading(x.file, KEY); await run();
      return { wrote, held: inUse(held), asks: inUse(asks) };
    } finally { fs.promises.readFile = plain; if (back) back(x.text()); }
  };
  const alive = setInterval(() => { }, 20);   // a read that never comes back holds no process: nothing else would, while its bound (unref'd) runs
  // …and one with a text that waits for the disk: the retry does not ask it on the loop
  const hung = async (by) => {
    const x = world({ by, more: { callMs: 20 } }); await x.pass(); await run(); refusing(x, 'EROFS'); x.write({ fetchedAt: Date.now(), overage: { status: 'allowed', isUsingOverage: true } }); await run(); heals();
    let back = null, asked = 0; const sync = fs.readFileSync; fs.promises.readFile = function (p, ...a) { return String(p) === x.file && !back ? new Promise((r) => { back = r; }) : plain.call(this, p, ...a); };
    try { fs.readFileSync = function (p, ...a) { if (String(p) === x.file) asked++; return sync.call(this, p, ...a); }; await x.pass(); await x.pass(); } finally { fs.readFileSync = sync; }
    const waits = x.reader.unsaved().size, before = inUse(x.onDisk()); back(x.text()); fs.promises.readFile = plain; await run(); await x.pass(); return { asked, waits, before, after: inUse(x.onDisk()) };
  };
  const hu = await hung(F); ok(hu.asked === 0 && hu.waits === 1 && !hu.before && hu.after, '④ a text that waits, in a file whose read does not come back: no pass asks that file on the loop; it is written at the pass that read it', hu);
  const hr = await hung(M.load('src/usage-cache-folder.js', anchored(F_SRC, 'if (owing.has(n) && !out.has(n)) {', 'if (owing.has(n)) {', 'the retry asks whatever is out'), 'asks-hung')); ok(hr.asked > 0, '④ RED: a retry that does not look whether the read is out asks it there', hr);
  const soon = async (by) => { const x = world({ by, share: { dev: 81, source: SHARE } }); for (let i = 0; i < 3; i++) await run(); mount.dev = 82; await x.pass(); const s = x.reader.state(); mount = null; return s.error; };
  const so = await soon(F), sr = await soon(M.load('src/usage-cache-folder.js', anchored(F_SRC, 'identity().then((id) => { if (read.id === undefined) read.id = id; });', '', 'the folder is not asked who it is'), 'who-later'));
  ok(so === null && sr === 'another-folder', '④ the share mounted again before the first pass is the same folder; RED: not asked at the start, it is another one until a restart', { so, sr });
  const st1 = await stuck(F); ok(st1.wrote && st1.held && st1.asks, '④ a file whose read does not come back: what the hub writes there during a later pass stands behind it', st1);
  const st2 = await stuck(M.load('src/usage-cache-folder.js', anchored(F_SRC, 'if (older.has(n)) { texts.set(n, textOf(n)); continue; }', 'if (older.has(n)) continue;', 'the pass lays what it had taken before the write'), 'older'));
  ok(st2.wrote && !st2.held, '④ RED: with the pass laying what it had taken before that write, the hub\'s word is undone in what every page is shown', st2);   // (who asks the file finds the hub's own text there, and believes it)
  clearInterval(alive);
}

// ── ⑤ TORN, AND NOT TO BE READ ──
{
  const copies = (w) => fs.readdirSync(w.dir).filter((n) => /\.corrupt-/.test(n));
  const w = world(); await w.pass(); await run(); const was = w.text(); real.writeFileSync(w.file, '{"fetchedAt": 12');
  await w.pass(); ok(w.text() === was && copies(w).length === 1 && fs.readFileSync(path.join(w.dir, copies(w)[0]), 'utf8') === '{"fetchedAt": 12' && w.heldText() === was, '⑤ torn bytes met by a pass: kept aside, and the held text stands in their place', copies(w));
  real.writeFileSync(w.file, '{"torn": 2'); const a = w.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.4, resetsAt: WEEK } }); await run();
  ok(a.ok === true && lane(w.onDisk(), 'plan:7d') === 40 && lane(w.onDisk(), 'plan:5h') === 20 && !w.onDisk().startedAgain && copies(w).length === 2, '⑤ …met by a write: the same, nothing is started again', w.onDisk());
  const n = world({ first: false }); real.writeFileSync(n.file, '{"torn": 3'); const s = n.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.5, resetsAt: WEEK } });
  ok(s.ok === true && !!n.onDisk().startedAgain && copies(n).length === 1, '⑤ of an account the hub holds nothing of, the file is started again, as before', n.onDisk());
  const u = world(); await u.pass(); await run(); fs.unlinkSync(u.file); fs.mkdirSync(u.file); const r = u.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.9, resetsAt: WEEK } });
  ok(r.ok === false && r.unread === true && fs.statSync(u.file).isDirectory() && W.readingUnread(KEY) !== null, '⑤ a file that cannot be read is not written over, and its account is not known', r);
  fs.rmdirSync(u.file); await run(); quiet(() => W.readReading(u.file, KEY)); await u.pass();
  ok(lane(u.onDisk(), 'plan:7d') === 90 && lane(u.onDisk(), 'plan:5h') === 20 && W.readingUnread(KEY) === null, '⑤ …the file can be written again: the reading that waited is in it, with all that was held', u.onDisk());
  // …and when it reads again, with what the tool left there from before the hub's last word, it is judged like any other text
  const v = await race(), late = v.text(); fs.unlinkSync(v.file); fs.mkdirSync(v.file); await v.pass(); await v.pass(); const dark = v.held();
  fs.rmdirSync(v.file); real.writeFileSync(v.file, late); await v.pass();
  ok(dark.unread === 'EISDIR' && bothStand(v.held()) && v.text() === v.heldText(), '⑤ …while it cannot be read nobody is shown what is held; when it reads again the hub\'s word stands beside the tool\'s figure', { dark, disk: v.onDisk() });
}

// ── ⑥ THE TWO WINDOW FILES ──
{
  const w = world(), side = `.apiwin-${KEY}`, f = path.join(w.dir, side); await w.pass(); W.writeSidecar(w.dir, side, { at: 1 }); refusing(w, 'EROFS');
  const yes = W.writeSidecar(w.dir, side, { at: 2 }), other = W.writeSidecar(w.dir, '.slot-made-up', { at: 1 });
  ok(yes === true && W.readSidecar(f).at === 2 && W.readSidecar(f, { fresh: true }).at === 2 && JSON.parse(fs.readFileSync(f, 'utf8')).at === 1 && other === false, '⑥ a window file the disk refused is held, for one that asks the disk as well; another small file is not', { yes, other });
  ok(w.reader.unsaved().size === 0 && w.reader.state().unsaved === null, '⑥ …and it is not counted among the readings a person is told of', w.reader.state());
  heals(); await w.pass(); ok(JSON.parse(fs.readFileSync(f, 'utf8')).at === 2 && W.readSidecar(f, { fresh: true }).at === 2, '⑥ …and written at the pass after');
}

// ── ⑦ PURE ──
{
  const t0 = Date.now() - 60e3, held = { fetchedAt: t0, source: 'on-demand', sevenDay: { utilization: 0.5, resetsAt: WEEK, measuredAt: t0 }, scopedWeekly: [], spend: { made: 1 } }, now = Date.now();
  const TOOL = { source: 'passive', sevenDay: { utilization: 0.5, resetsAt: WEEK, asOf: t0 } }, say = (o, more = {}) => OW.enter(held, { ...held, ...TOOL, ...o }, { now, ...more });   // TOOL: the window it dates by `asOf` alone, here with the held figure
  ok(say({}).whole === true && say({ fetchedAt: now, sevenDay: { utilization: 0.6, resetsAt: WEEK, asOf: now } }).whole === true, '⑦ a text that says all the hub holds is taken as it is');
  const s = say({ spend: { made: 2 }, fetchedAt: now, sevenDay: { utilization: 0.6, resetsAt: WEEK, asOf: now } });
  ok(s.whole === false && J(s.missing) === J(['spend']) && s.obj.spend.made === 1 && s.obj.sevenDay.utilization === 0.6 && s.obj.fetchedAt === now, '⑦ a field the tool does not state is the hub\'s, whatever the text carries', s);
  // a window taken over bears the hub's date beside the tool's own: a person is shown what the pages showed with the tool's alone, the same words and the same age (主开发 r18722)
  const QM = require(path.join(REPO, 'src/quota-model.js')), US = await import(path.join(REPO, 'src/lib/usage-source.js')), WW = await import(path.join(REPO, 'src/lib/account-wall-words.js')), H = 3600e3, tell = (k, p = {}) => k.replace(/\{(\w+)\}/g, (m, x) => String(p[x] ?? m));
  const toolsAlone = (b) => { const { measuredAt, ...rest } = b; return b.asOf ? rest : b; }, before = (o) => ({ ...o, fiveHour: toolsAlone(o.fiveHour), sevenDay: toolsAlone(o.sevenDay), scopedWeekly: o.scopedWeekly.map(toolsAlone) });
  /** what the popup, the roster and the account card make of a reading: each window's figure, its reset's state, its age beside the freshest one's, the cap's ring */
  const shown = (o) => { const lanes = QM.lanesOfReading(o), freshest = Math.max(...lanes.map((l) => l.at)), view = (b) => { const { display: { readAt, ...d }, reading, unconfirmed } = US.bucketView(QM, b, null, now, { readAt: o.fetchedAt }); return { d, pct: reading.utilization, unconfirmed }; };
    return { lanes, undated: QM.undatedLanes(o), ages: lanes.map((l) => WW.staleLaneAge(l.at, freshest, now, { t: tell })), five: view(o.fiveHour), week: view(o.sevenDay), cap: view(o.scopedWeekly[0]), ring: (({ state, label, words, pct, eff, readAt }) => ({ state, label, words, pct, eff, readAt }))(US.capRing(QM, o, null, now, { pair: () => ({ estPct: null, darkPct: null }), t: tell })) }; };
  const oldBase = { ...held, fetchedAt: now - 30 * H, fiveHour: { utilization: 0.1, resetsAt: FIVE, measuredAt: now - 30 * H }, sevenDay: { utilization: 0.5, resetsAt: WEEK, measuredAt: now - 30 * H } };
  const taken = OW.enter(oldBase, { ...oldBase, source: 'passive', spend: { made: 2 }, fetchedAt: now - 1e3, fiveHour: { utilization: 1, resetsAt: FIVE, asOf: now - 1e3 }, sevenDay: { utilization: 0.6, resetsAt: WEEK, asOf: now - 26 * H }, scopedWeekly: [{ name: 'Made Up', utilization: 0.3, status: 'allowed', resetsAt: WEEK, asOf: now - 5 * H }] }, { now }).obj, was = before(taken);
  ok(taken.fiveHour.measuredAt === taken.fiveHour.asOf && taken.scopedWeekly[0].measuredAt === taken.scopedWeekly[0].asOf && !was.sevenDay.measuredAt && was.sevenDay.asOf === now - 26 * H, '⑦ the windows that are taken over bear both dates, the same instant', { taken, was });
  ok(J(shown(taken)) === J(shown(was)) && shown(taken).ages.filter(Boolean).length === 2, '⑦ …and a person is shown the same: each window\'s figure, its reset, its age', { now: shown(taken), before: shown(was) });
  const old = say({ fetchedAt: t0 - 5e6, sevenDay: { utilization: 0.1, resetsAt: WEEK, asOf: t0 - 5e6 } });
  ok(old.whole === false && old.took.length === 0 && OW.same(old.obj, held), '⑦ an older text of the tool\'s changes nothing of what is held', old);
  const hand = { ...held, spend: { made: 5 }, sevenDay: { utilization: 0.1, resetsAt: WEEK, measuredAt: t0 - 5e6 } }, its = [{ sevenDay: { utilization: 0.1, resetsAt: WEEK, asOf: t0 + 1 } }, { heldFiveHour: { u: 0.1, at: now, by: 'statusline' } }];
  ok(OW.enter(held, hand, { now }).whole === true && its.every((o) => OW.enter(held, { ...hand, ...o }, { now }).whole === false) && OW.enter(held, hand, { now, waits: true }).whole === false && ['ev:one', 'sl:one'].every((x) => OW.enter(held, { ...hand, source: 'passive', fiveHourAbsentWitnesses: { [x]: { at: now } } }, { now }).whole === true), '⑦ another hand\'s text is believed whole; one the tool left is known by the window it dates itself, or by the five-hour figure it kept beside; neither the name of the last writer nor a witness row is a sign of it, for a second hub leaves both; where the hub\'s own text still waits for the disk each is judged');
  const ahead = say({ sevenDay: { utilization: 0.9, resetsAt: WEEK, asOf: now + 9e5 } }); ok(ahead.whole === false && ahead.obj.sevenDay.utilization === 0.5, '⑦ a stamp ahead of the clock is no word', ahead);
  const behind = say({ spend: { made: 3 }, fetchedAt: t0 - 1000, sevenDay: { utilization: 0.7, resetsAt: WEEK, asOf: t0 + 1000 } });
  ok(behind.obj.fetchedAt === t0 + 1 && behind.obj.source === 'on-demand', '⑦ a window that moved in a text with an older time moves the held time by one ms, its producer stays', behind.obj);
  const over = (at, inUseNow) => ({ overage: { status: 'allowed', inUse: inUseNow, asOf: at } }), paid = { ...held, ...over(t0, false) }, later = OW.enter(paid, { ...paid, ...TOOL, spend: { made: 9 }, ...over(t0 + 5, true) }, { now });
  ok(later.obj.overage.inUse === true && later.obj.spend.made === 1 && later.obj.fetchedAt === t0 && OW.enter(paid, { ...paid, ...TOOL, ...over(t0 - 5, true) }, { now }).obj.overage.inUse === false && OW.enter(paid, { ...paid, ...TOOL, ...over(now + 9e5, true) }, { now }).obj.overage.inUse === false, '⑦ paid overage stated later than the held one enters, alone; an older one does not, nor one ahead of the clock', later);
  const words = OW.wordsAfter(null, paid, held, now), back = (at) => { const text = { ...paid, ...TOOL, ...over(at, true) }, r = OW.enter(held, text, { now, words }); return r.whole ? text : r.obj; };
  ok(!back(t0).overage && back(t0 + 5).overage.inUse === true, '⑦ …taken away with a reading that was not the account\'s, it does not return; stated anew, it does', { words: [...words] });
  // …and a window: with a take-back or a repair it ends with the figure that goes, with a full reading that no longer lists it with that reading
  const capped = { ...held, scopedWeekly: [{ name: 'Made Up', utilization: 1, resetsAt: WEEK, measuredAt: t0 }] }, since = (o) => OW.wordsAfter(null, capped, { ...held, fetchedAt: t0 + 2e4 }, now, o).get('model:made-up') - t0;
  ok(since({ replace: true }) === 0 && since({}) === 2e4, '⑦ a cap that was taken back is gone since its figure, one that a full reading no longer lists since that reading: what a terminal had heard in between stays out', [since({ replace: true }), since({})]);
  const w2 = { measuredAt: now + 9e5, resetsAt: WEEK }, alone = OW.onBase({ ...held, sevenDay: { utilization: 1, ...w2 }, scopedWeekly: [{ name: 'Made Up', utilization: 1, ...w2 }] }, { fetchedAt: now, source: 'on-demand', fiveHour: { utilization: 0.2, resetsAt: FIVE, measuredAt: now } }, { now });
  ok(alone.sevenDay.utilization === 1 && alone.scopedWeekly.length === 1 && alone.scopedWeekly[0].utilization === 1 && alone.fiveHour.utilization === 0.2, '⑦ a file nobody had read, its full week and a full cap dated ahead of the clock: the waiting reading says neither, both stay', alone);
  const both = OW.onBase({ ...held, sevenDay: { utilization: 0.3, resetsAt: WEEK, measuredAt: t0 } }, { fetchedAt: now + 9e5, source: 'on-demand', sevenDay: { utilization: 0.6, ...w2 } }, { now }); ok(both.sevenDay.utilization === 0.6, '⑦ …where both say one, the hub\'s, dated ahead, counts as of now', both);
  // a file nobody had read, of a harness whose figures carry no time of their own (Codex), and «no five-hour limit» against a figure
  const win = (kind, p, at) => ({ kind, minutes: kind === '5h' ? 300 : 10080, usedPct: p, resetsAt: kind === '5h' ? FIVE : WEEK, measuredAt: at }), cx = (at, w5, w7, caps = []) => ({ fetchedAt: at, source: 'codex-live', ...(w5 != null ? { fiveHour: { usedPercent: w5, resetsAt: FIVE } } : {}), ...(w7 != null ? { sevenDay: { usedPercent: w7, resetsAt: WEEK } } : {}), limits: [{ limitId: 'codex', scope: 'plan', windows: [...(w5 != null ? [win('5h', w5, at)] : []), ...(w7 != null ? [win('7d', w7, at)] : [])], flags: {}, source: 'codex-live', fetchedAt: at }, ...caps] });
  const cap = { limitId: 'made-up-cap', name: 'Made Up', scope: 'model', windows: [win('5h', 100, t0)], flags: {}, source: 'codex-live', fetchedAt: t0 }, laid = OW.onBase(cx(t0, 10, 40, [cap]), cx(now, 30, null)), of = (id) => laid.limits.find((l) => l.limitId === id), pct = (l) => J(((l && l.windows) || []).map((x) => [x.kind, x.usedPct]).sort());
  ok(laid.fiveHour.usedPercent === 30 && laid.sevenDay.usedPercent === 40 && pct(of('codex')) === J([['5h', 30], ['7d', 40]]) && pct(of('made-up-cap')) === J([['5h', 100]]) && laid.fetchedAt === now, '⑦ over a Codex file that nobody had read: the later figure of a window, and every limit the waiting reading does not name stays, a spent cap among them', laid);
  const off = (a, f) => OW.onBase({ ...held, fiveHourAbsent: a }, { fetchedAt: now, source: 'on-demand', fiveHour: { utilization: 0.2, resetsAt: FIVE, measuredAt: f } }), o1 = off(t0 + 20, t0 + 10), o2 = off(t0 + 10, t0 + 20);
  ok(!o1.fiveHour && o1.fiveHourAbsent === t0 + 20 && o2.fiveHour.utilization === 0.2 && !('fiveHourAbsent' in o2), '⑦ «no five-hour limit» in that file and a five-hour figure: the later of the two', { o1, o2 });
  const bare = { fetchedAt: t0, source: 'passive', sevenDay: { utilization: 0.5, resetsAt: WEEK }, scopedWeekly: [] }; ok(OW.missingIn(bare, { ...bare }).length === 0, '⑦ a window without a time of its own is no window that was taken back', OW.missingIn(bare, { ...bare }));
  const mark = { kind: '5h', change: 'removed', at: t0 + 10, key: KEY }, gone = { ...held, spend: { made: 4 }, fiveHourAbsent: t0 + 10, windowChangeUnsaid: mark }, h5 = { ...held, fiveHour: { utilization: 0.2, resetsAt: FIVE, measuredAt: t0 } };
  const first = OW.enter(h5, gone, { now }), again = OW.enter({ ...h5 }, gone, { now, said: { ...mark } });
  ok(!first.obj.fiveHour && first.obj.fiveHourAbsent === t0 + 10 && OW.same(first.obj.windowChangeUnsaid, mark) && !again.obj.windowChangeUnsaid, '⑦ «no five-hour limit» enters by its own time, and a change that was said is not said again', { first: first.obj, again: again.obj });
}

// ── ⑧ WHAT A PERSON IS TOLD ──
{
  const text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const w = world({ first: false }), data = path.dirname(w.dir), am = new (require(path.join(REPO, 'src/accounts.js')).AccountManager)({ dataDir: data }), id = am.createSubscription({ name: 'acct-made-up' }).id, at = {}, lines = [];
  const app = { locals: {}, put() { }, delete() { }, use() { }, get: (p, ...h) => { at['GET ' + p] = h.pop(); }, post: (p, ...h) => { at['POST ' + p] = h.pop(); } };
  const usage = (p) => ({ status: 200, body: J({ five_hour: { utilization: p, resets_at: new Date(FIVE * 1000).toISOString() }, seven_day: { utilization: 30, resets_at: new Date(WEEK * 1000).toISOString() } }) });
  const heard = { fetchedAt: Date.now() - 5000, fiveHour: { utilization: 0.4, resetsAt: FIVE }, sevenDay: { utilization: 0.3, resetsAt: WEEK } };   // what the made-up machine's own tool left there
  const hosts = { list: () => ['h1', 'h2', 'h3', 'h4'].map((h) => ({ id: h, name: h })), get: (h) => ({ id: h, name: `machine ${h}` }), device: async (h) => ({ quotaRefresh: async () => ({ usage: usage(41), ...(h === 'h1' ? {} : { passive: { __global__: heard } }) }) }) };
  const said = (l, on) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = (...a) => l.push(a.join(' ')); return Promise.resolve().then(on).finally(() => { [console.log, console.warn, console.error] = o; }); };
  const timer = globalThis.setInterval; globalThis.setInterval = () => ({ unref() { }, ref() { } });   // no pass runs by itself here
  try {
    await said(lines, () => require(path.join(REPO, 'src/usage-routes.js')).setupUsage({ app, accounts: am, hosts, usageHistory: null, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      USAGE_CACHE_FILE: path.join(data, 'usage-cache.json'), USAGE_CACHE_DIR: w.dir, CODEX_SESSIONS_DIR: path.join(data, 'codex'), META_DIR: path.join(data, 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(data, 'buffers'), CLAUDE_CMD: '/bin/false', onMemberReadingFresh: () => ({}),
      probeUsageForAccountKey: async (key) => { const o = { fetchedAt: Date.now(), fiveHour: { utilization: 0.42, resetsAt: FIVE }, sevenDay: { utilization: 0.3, resetsAt: WEEK } }; W.writeCacheObject({ cacheDir: w.dir, key, obj: o, source: 'on-demand', backend: 'claude' }); return { parsed: o, target: key, identityVerified: true, sessionId: 'made-up' }; } }));
  } finally { globalThis.setInterval = timer; }
  const ask = (road, body) => said(lines, () => new Promise((r) => { const res = { status() { return res; }, set() { return res; }, setHeader() { }, json(b) { r(b); return res; } }; at[road]({ headers: {}, params: {}, query: {}, body, ip: '127.0.0.1', socket: {} }, res); }));
  const press = (body) => ask('POST /api/usage/refresh', body), page = async () => (await ask('GET /api/usage')).usageFolder;
  const clear = await page(), began = Date.now(); refusing(w, 'EROFS');
  const a = { 'a machine\'s own sign-in': await press({ host: 'h1' }), 'an account held on it': await press({ host: 'h1', account: id }), 'an account of this hub': await press({ account: id }) };
  ok(Object.values(a).every((r) => r.success === true && r.unsaved === 'EROFS'), '⑧ each press on a disk that refuses is answered: read, and not saved, by its code', a);
  const line = lines.filter((l) => /⟳/.test(l)); ok(line.length === 1 && /5h 42 %.*— not saved yet \(EROFS\)$/.test(line[0]) && !line[0].includes(ROOT), '⑧ …and the press\'s journal line says it', line);
  const st = await page(); ok(clear.unsaved === null && st.unsaved && st.unsaved.count === 3 && st.unsaved.code === 'EROFS' && st.unsaved.since >= began && st.unsaved.since <= Date.now() && st.held === false, '⑧ GET /api/usage says how many and since when', { clear, st });
  heals(); await said(lines, () => w.pass()); const back = await page(), h2 = await press({ host: 'h2' });
  ok(back.unsaved === null && h2.success === true && !('unsaved' in h2) && fs.existsSync(path.join(w.dir, 'host-h1.json')) && fs.existsSync(path.join(w.dir, `host-h1-${id}.json`)), '⑧ the disk is back: they are written, and the next press says nothing of it', { back, h2 });
  // what a press asks of the folder: a machine's own tool heard something newer (one write), and the press's own answer (another)
  const counts = async (host) => { const seen = {}, was = {}; for (const n of ['readFileSync', 'writeFileSync', 'renameSync', 'mkdirSync', 'statSync', 'existsSync', 'readdirSync']) { was[n] = fs[n]; fs[n] = function (p, ...x) { if (String(p).startsWith(w.dir)) seen[n] = (seen[n] || 0) + 1; return was[n].call(this, p, ...x); }; } try { await press({ host }); } finally { Object.assign(fs, was); } return seen; };
  const one = await counts('h3'); ok(J(one) === J({ readFileSync: 2, writeFileSync: 2, renameSync: 2 }), '⑧ a press on a machine whose own tool heard something newer: two writes, one look each, and the folder is not asked for', one);
  const base = W.baseOf; W.baseOf = (d, k) => W.readCacheObject(d, k); try { const two = await counts('h4'); ok(two.readFileSync === 3, '⑧ RED: with a base read of its own the press looks once more', two); } finally { W.baseOf = base; }
  // the two presses that a harness's own program answers: Antigravity's command, and a Codex conversation's
  const AGY = require(path.join(REPO, 'src/harnesses/antigravity.js')), answer = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/antigravity-usage-1.4.3.json'), 'utf8')).envelope;
  const door = require(path.join(REPO, 'src/server/cli-usage-door.js')).createCliUsageDoor({ accounts: { get: (a) => ({ id: a, backend: 'antigravity' }), resolveForSpawn: async () => ({ localEnv: { HOME: ROOT } }) }, harnessOf: () => AGY, cacheDir: w.dir, cliCmds: { check: async () => '/made-up/agy' }, agentEnv: () => ({}), log() { }, movingOf: () => false,
    countWriter: () => ({ dirty() { }, durable: async () => true }), spawnImpl: () => { const c = new EventEmitter(); c.stdout = new EventEmitter(); c.stderr = new EventEmitter(); c.stdin = { end() { } }; c.kill = () => { }; setImmediate(() => { c.stdout.emit('data', J(answer) + '\n'); c.emit('close', 0, null); }); return c; } });
  refusing(w, 'EROFS'); const g1 = await door.read('agy-0000000a', { person: true }); heals(); const g2 = await door.read('agy-0000000b', { person: true });
  ok(g1.ok === true && g1.unsaved === 'EROFS' && g2.ok === true && !('unsaved' in g2), '⑧ Antigravity\'s Re-check on a disk that refuses says it too, and nothing where it was written', { g1, g2 }); await said(lines, () => w.pass());
  ok(text('src/server/usage-pool-engine.js').includes('const no = usageFolder.unsaved().get(usageWrite.cacheFileName(k));') && text('src/server/usage-pool-engine.js').includes('return { ok: true, ...(no ? { unsaved: no.code } : {}), key: k,'), '⑧ PIN: a Codex press answers with the folder\'s word');
  // the page's words
  const { refreshUnsavedWords } = await import(path.join(REPO, 'src/lib/account-wall-words.js')), UM = text('src/lib/usage-meter.js'), MA = text('src/lib/manage-agents.js');
  const word = refreshUnsavedWords({ success: true, unsaved: 'EROFS' }, { name: 'Home' }), same = refreshUnsavedWords({ ok: true, unsaved: 'EROFS' }, { name: 'Home' }), none = [{ success: true }, { ok: false, unsaved: 'EROFS' }, { error: 'x', unsaved: 'EROFS' }, { throttled: true }, null].map((r) => refreshUnsavedWords(r, { name: 'Home' }));
  ok(!!word && /not saved yet/.test(word.text) && word.type === 'error' && J(same) === J(word) && none.every((x) => x === null), '⑧ the page\'s words for such an answer, and none for any other', { word, none });
  const keys = [UM, text('src/lib/account-wall-words.js')].map((s) => /t\('([^']*not saved yet[^']*)'/.exec(s)?.[1]), dicts = await Promise.all(['zh', 'ja'].map(async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default)), holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
  ok(keys.every((k) => k && dicts.every((d) => typeof d[k] === 'string' && d[k] !== k && holes(d[k]) === holes(k))), '⑧ …in the page\'s other languages, with the same places to fill', keys);
  ok((UM.match(/refreshUnsavedWords\(/g) || []).length === 3 && (MA.match(/refreshUnsavedWords\(/g) || []).length === 4 && MA.includes('else if (unsaved) notSaved.push(unsaved.text);') && !/unreported\.push\(unsaved/.test(MA) && UM.includes('this._usageFolder && this._usageFolder.unsaved ?'), '⑧ PIN: the seven presses say it, a refresh of all never among those that failed, and the usage popup has its line');
}
heals(); Object.assign(fs, real, { statSync }); Object.assign(fs.promises, P);
report();
