#!/usr/bin/env node
// test-usage-held-text — THE HUB HOLDS THE TEXT OF EACH USAGE READING, THE FILE IS ITS COPY (row B-574d U2a, 主开发 r16082 / r18249 / r18497, lane lg-store-writes).
// In-process over throwaway folders: the REAL writer (src/usage-cache-write.js), the folder's REAL reader (src/usage-cache-folder.js) and, as the other
// writer, the REAL status line tool (data/bin/vibespace-usage); the disk's refusals are placed.
//   ① the tool and the hub in order: its text is taken whole, byte for byte, and the hub writes nothing after it
//   ② the tool replaces the file with what it read BEFORE the hub's last word: the hub's word stands, the tool's own figure enters, the file has both —
//     at the look of the hub's next write, at a pass, and for everyone who looks at the file before either; a wall that was taken back stays gone.
//     RED: its text taken whole; a removal forgotten
//   ③ a disk that refuses: the reading is known, every reader is handed it, it is said once and written at the pass after; RED: nobody holds it
//   ④ a name leaves at the second pass without it; one that never landed stays; a folder that is gone, or another mounted in its place, takes nothing
//     and is not written; the same share mounted again (another device) is the same folder. The mounts are PLACED: a device number and the mount table
//   ⑤ torn bytes are kept aside and the held text goes in their place; a file that cannot be read is not written over
//   ⑥ the two window files
//   ⑦ PURE: what of a text enters (src/usage-other-writer.js)
//   ⑧ what a person is told while a disk refuses: the REAL routes (src/usage-routes.js) with a made-up machine: each press's answer, its journal line and
//     GET /api/usage say «not saved», the page has the words; a press looks at the file once a write. RED: a base read of its own
// Run: node scripts/test-usage-held-text.mjs
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { answered } from './lib/status-line-answer.mjs';

const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), ROOT = scratch('usage-held-text');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const W = require(path.join(REPO, 'src/usage-cache-write.js')), F = require(path.join(REPO, 'src/usage-cache-folder.js')), OW = require(path.join(REPO, 'src/usage-other-writer.js')), QM = require(path.join(REPO, 'src/quota-model.js'));
const TOOL = path.join(REPO, 'data/bin/vibespace-usage'), { ok, report } = checker();
const NOW_S = Math.floor(Date.now() / 1000), FIVE = NOW_S + 7200, WEEK = NOW_S + 4 * 86400, KEY = 'sub-aaaa1111', J = JSON.stringify;
const quiet = (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return fn(); } finally { [console.log, console.warn, console.error] = o; } };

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

let worlds = 0;
/** one folder with one account's reading, as the hub wrote it, and the folder's reader over it */
function world({ first = true, folder = true, share = null } = {}) {
  const dir = path.join(ROOT, `w${++worlds}`, 'usage-cache'), lines = [], file = path.join(dir, `${KEY}.json`);
  fs.mkdirSync(folder ? dir : path.dirname(dir), { recursive: true }); if (share) mount = { at: path.dirname(dir), ...share };
  const w = { dir, file, lines };
  w.write = (o, more = {}) => quiet(() => W.writeCacheObject({ cacheDir: dir, key: more.key || KEY, obj: { ...(W.baseOf(dir, more.key || KEY) || {}), ...o }, source: 'on-demand', backend: 'claude', ...more, ...(more.key ? { key: more.key } : {}) }));
  if (first) w.write({ fetchedAt: Date.now() - 90e3, orgUuid: 'org-made-up', fiveHour: { utilization: 0.2, resetsAt: FIVE }, sevenDay: { utilization: 0.3, resetsAt: WEEK }, scopedWeekly: [{ name: 'Made Up', utilization: 0.1, resetsAt: WEEK }], overage: { status: 'rejected', isUsingOverage: false } });
  w.text = () => fs.readFileSync(file, 'utf8'); w.onDisk = () => JSON.parse(w.text());
  w.reader = F.forDir(dir, { log: (l) => lines.push(l) });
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

// ── ① IN ORDER ──
{
  const w = world(), seen = []; await w.pass(); await run();
  const start = w.held(); ok(lane(start, 'plan:5h') === 20 && lane(start, 'model:made up') === 10 && !inUse(start), '① the folder\'s reader holds the account\'s reading', start);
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
const bothStand = (o) => inUse(o) && lane(o, 'plan:5h') === 44 && lane(o, 'plan:7d') === 30 && lane(o, 'model:made up') === 10 && o.orgUuid === 'org-made-up';
{
  const w = await race(); ok(!inUse(w.onDisk()) && lane(w.onDisk(), 'plan:5h') === 44, '② the scene: the file has the tool\'s figure and has lost the hub\'s word', w.onDisk());
  w.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.31, resetsAt: WEEK } }); await run();
  ok(inUse(w.onDisk()) && lane(w.onDisk(), 'plan:5h') === 44 && lane(w.onDisk(), 'plan:7d') === 31, '② the hub\'s next write, before any pass: its word stands, the tool\'s figure is in, the file has both', w.onDisk());
  const p = await race(); await p.pass();
  ok(bothStand(p.held()) && bothStand(p.onDisk()) && p.text() === p.heldText(), '② a pass finds it: the same, and the hub\'s word is written again', p.onDisk());
  const before = p.text(); await p.pass(); ok(p.text() === before, '② …once: the next pass writes nothing');
  const l = await race(), T0 = l.heldText(), F0 = l.text(), RR = require(path.join(REPO, 'src/run-reads.js')), looks = (x) => ({ file: W.readCacheJson(x.file), object: W.readCacheObject(x.dir, KEY), door: W.readReading(x.file, KEY), run: W.readReading(x.file, KEY, { via: RR }) });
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
  w.write({ fetchedAt: Date.now() - 5000, scopedWeekly: [{ name: 'Made Up', utilization: 1, resetsAt: WEEK }] }, { refused: ['model:made up'], stated: ['model:made up'] }); await run();
  const walled = lane(w.onDisk(), 'model:made up'), late = toolOver(w.text(), week(33));
  quiet(() => W.writeCacheObject({ cacheDir: w.dir, key: KEY, obj: { ...clear }, replace: true, source: 'wall-take-back', backend: 'claude' })); await run();
  const back = lane(w.onDisk(), 'model:made up'); real.writeFileSync(w.file, late); await w.pass();
  return { w, walled, back, after: lane(w.held(), 'model:made up'), file: lane(w.onDisk(), 'model:made up'), week: lane(w.held(), 'plan:7d') };
}
{
  const t = await takenBack(); ok(t.walled === 100 && t.back === 10 && t.after === 10 && t.file === 10 && t.week === 33, '② a wall that was taken back does not return with an older text; the week it stated enters', { ...t, w: undefined });
  const words = OW.wordsAfter; OW.wordsAfter = () => new Map();
  const sf = OW.enter; OW.enter = (h, x, o) => sf(h, x, { ...o, words: null });
  try { const r = await takenBack(); ok(r.back === 10 && r.after === 100, '② RED: with the hub\'s removals forgotten the wall is back', { ...r, w: undefined }); } finally { OW.wordsAfter = words; OW.enter = sf; }
}

// ── ③ A DISK THAT REFUSES ──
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
  const lone = path.join(ROOT, 'nobody-holds'); fs.mkdirSync(lone, { recursive: true }); disk.at = lone; disk.refuse = 'EROFS';
  const no = quiet(() => W.writeCacheObject({ cacheDir: lone, key: KEY, obj: { fetchedAt: Date.now(), sevenDay: { utilization: 0.1, resetsAt: WEEK } }, backend: 'claude' })); heals();
  ok(no.ok === false && no.writeFailed === true && no.code === 'EROFS', '③ RED: where nobody holds the folder\'s texts (a machine\'s agent) the write has failed, as ever', no);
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
  fs.mkdirSync(g.dir); await g.pass(); await g.pass(); const c = g.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.36, resetsAt: WEEK } }); await run();
  ok(lane(g.held(), 'plan:5h') === 100 && lane(g.held(), 'plan:7d') === 36 && g.reader.state().error === 'another-folder' && c.unsaved === 'EFOLDER' && fs.readdirSync(g.dir).length === 0, '④ another folder stands there: nothing leaves, and nothing is written into it', { state: g.reader.state(), unsaved: c.unsaved, there: fs.readdirSync(g.dir) });
  fs.rmSync(g.dir, { recursive: true }); fs.renameSync(away, g.dir); mount.dev = 72; mount.source = SHARE; await g.pass();
  ok(lane(g.onDisk(), 'plan:5h') === 100 && lane(g.onDisk(), 'plan:7d') === 36 && inUse(g.onDisk()) && g.reader.state().held === false && g.text() === g.heldText(), '④ the share is back, with its older text and another device number: it is the same folder; the wall and «overage in use» stand, and are written', { state: g.reader.state(), disk: g.onDisk() });
  await g.pass(); ok(g.reader.state().held === false && g.reader.unsaved().size === 0, '④ …and the pass after knows it by its new number', g.reader.state()); mount = null;
  // …and one that somebody took off its own disk: the next write makes it
  const m = world(); await m.pass(); await run(); fs.rmSync(m.dir, { recursive: true }); await m.pass(); const mid = m.reader.state().error, y = wall(m); await run(); await m.pass();
  ok(mid === 'folder-gone' && y.ok === true && !y.unsaved && lane(m.onDisk(), 'plan:5h') === 100 && lane(m.onDisk(), 'plan:7d') === 30 && m.reader.state().held === false, '④ a folder that was removed from its own disk is made by the next write, with all the hub holds of that account', { mid, unsaved: y.unsaved });
  const n = world({ first: false, folder: false }); n.write({ fetchedAt: Date.now(), sevenDay: { utilization: 0.2, resetsAt: WEEK } }); await run(); await n.pass();
  ok(lane(n.onDisk(), 'plan:7d') === 20 && lane(n.held(), 'plan:7d') === 20 && n.reader.state().held === false, '④ a first start, no folder yet: the first reading makes it', n.reader.state());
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
  heals(); await w.pass(); ok(JSON.parse(fs.readFileSync(f, 'utf8')).at === 2 && W.readSidecar(f, { fresh: true }).at === 2, '⑥ …and written at the pass after');
}

// ── ⑦ PURE ──
{
  const t0 = Date.now() - 60e3, held = { fetchedAt: t0, source: 'on-demand', sevenDay: { utilization: 0.5, resetsAt: WEEK, measuredAt: t0 }, scopedWeekly: [], spend: { made: 1 } }, now = Date.now();
  const say = (o, more = {}) => OW.enter(held, { ...held, ...o }, { now, ...more });
  ok(say({}).whole === true && say({ fetchedAt: now, sevenDay: { utilization: 0.6, resetsAt: WEEK, asOf: now } }).whole === true, '⑦ a text that says all the hub holds is taken as it is');
  const s = say({ spend: { made: 2 }, fetchedAt: now, sevenDay: { utilization: 0.6, resetsAt: WEEK, asOf: now } });
  ok(s.whole === false && J(s.missing) === J(['spend']) && s.obj.spend.made === 1 && s.obj.sevenDay.utilization === 0.6 && s.obj.fetchedAt === now, '⑦ a field the tool does not state is the hub\'s, whatever the text carries', s);
  const old = say({ fetchedAt: t0 - 5e6, sevenDay: { utilization: 0.1, resetsAt: WEEK, measuredAt: t0 - 5e6 } });
  ok(old.whole === false && old.took.length === 0 && OW.same(old.obj, held), '⑦ an older file laid there again changes nothing of what is held', old);
  const ahead = say({ spend: null, sevenDay: { utilization: 0.9, resetsAt: WEEK, asOf: now + 9e5 } }); ok(ahead.whole === false && ahead.obj.sevenDay.utilization === 0.5, '⑦ a stamp ahead of the clock is no word', ahead);
  const behind = say({ spend: { made: 3 }, fetchedAt: t0 - 1000, sevenDay: { utilization: 0.7, resetsAt: WEEK, asOf: t0 + 1000 } });
  ok(behind.obj.fetchedAt === t0 + 1 && behind.obj.source === 'on-demand', '⑦ a window that moved in a text with an older time moves the held time by one ms, its producer stays', behind.obj);
  const mark = { kind: '5h', change: 'removed', at: t0 + 10, key: KEY }, gone = { ...held, spend: { made: 4 }, fiveHourAbsent: t0 + 10, windowChangeUnsaid: mark }, h5 = { ...held, fiveHour: { utilization: 0.2, resetsAt: FIVE, measuredAt: t0 } };
  const first = OW.enter(h5, gone, { now }), again = OW.enter({ ...h5 }, gone, { now, said: { ...mark } });
  ok(!first.obj.fiveHour && first.obj.fiveHourAbsent === t0 + 10 && OW.same(first.obj.windowChangeUnsaid, mark) && !again.obj.windowChangeUnsaid, '⑦ «no five-hour limit» enters by its own time, and a change that was said is not said again', { first: first.obj, again: again.obj });
}

// ── ⑧ WHAT A PERSON IS TOLD ──
{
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
  const clear = await page(); refusing(w, 'EROFS');
  const a = { 'a machine\'s own sign-in': await press({ host: 'h1' }), 'an account held on it': await press({ host: 'h1', account: id }), 'an account of this hub': await press({ account: id }) };
  ok(Object.values(a).every((r) => r.success === true && r.unsaved === 'EROFS'), '⑧ each press on a disk that refuses is answered: read, and not saved, by its code', a);
  const line = lines.filter((l) => /⟳/.test(l)); ok(line.length === 1 && /5h 42 %.*— not saved yet \(EROFS\)$/.test(line[0]) && !line[0].includes(ROOT), '⑧ …and the press\'s journal line says it', line);
  const st = await page(); ok(clear.unsaved === null && st.unsaved && st.unsaved.count === 3 && st.unsaved.code === 'EROFS' && Date.now() - st.unsaved.since < 60e3 && st.held === false, '⑧ GET /api/usage says how many and since when', { clear, st });
  heals(); await said(lines, () => w.pass()); const back = await page(), h2 = await press({ host: 'h2' });
  ok(back.unsaved === null && h2.success === true && !('unsaved' in h2) && fs.existsSync(path.join(w.dir, 'host-h1.json')) && fs.existsSync(path.join(w.dir, `host-h1-${id}.json`)), '⑧ the disk is back: they are written, and the next press says nothing of it', { back, h2 });
  // what a press asks of the folder: a machine's own tool heard something newer (one write), and the press's own answer (another)
  const counts = async (host) => { const seen = {}, was = {}; for (const n of ['readFileSync', 'writeFileSync', 'renameSync', 'mkdirSync', 'statSync', 'existsSync', 'readdirSync']) { was[n] = fs[n]; fs[n] = function (p, ...x) { if (String(p).startsWith(w.dir)) seen[n] = (seen[n] || 0) + 1; return was[n].call(this, p, ...x); }; } try { await press({ host }); } finally { Object.assign(fs, was); } return seen; };
  const one = await counts('h3'); ok(J(one) === J({ readFileSync: 2, writeFileSync: 2, renameSync: 2 }), '⑧ a press on a machine whose own tool heard something newer: two writes, one look each, and the folder is not asked for', one);
  const base = W.baseOf; W.baseOf = (d, k) => W.readCacheObject(d, k); try { const two = await counts('h4'); ok(two.readFileSync === 3, '⑧ RED: with a base read of its own the press looks once more', two); } finally { W.baseOf = base; }
  // the page's words
  const { refreshUnsavedWords } = await import(path.join(REPO, 'src/lib/account-wall-words.js')), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), UM = text('src/lib/usage-meter.js'), MA = text('src/lib/manage-agents.js');
  const word = refreshUnsavedWords({ success: true, unsaved: 'EROFS' }, { name: 'Home' }), none = [{ success: true }, { error: 'x', unsaved: 'EROFS' }, { throttled: true }, null].map((r) => refreshUnsavedWords(r, { name: 'Home' }));
  ok(!!word && /not saved yet/.test(word.text) && word.type === 'error' && none.every((x) => x === null), '⑧ the page\'s words for such an answer, and none for any other', { word, none });
  const keys = [UM, text('src/lib/account-wall-words.js')].map((s) => /t\('([^']*not saved yet[^']*)'/.exec(s)?.[1]), dicts = await Promise.all(['zh', 'ja'].map(async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default)), holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
  ok(keys.every((k) => k && dicts.every((d) => typeof d[k] === 'string' && d[k] !== k && holes(d[k]) === holes(k))), '⑧ …in the page\'s other languages, with the same places to fill', keys);
  ok((UM.match(/refreshUnsavedWords\(/g) || []).length === 2 && (MA.match(/refreshUnsavedWords\(/g) || []).length === 3 && UM.includes('this._usageFolder && this._usageFolder.unsaved ?'), '⑧ PIN: the five presses say it, and the usage popup has its line');
}
heals(); Object.assign(fs, real, { statSync }); Object.assign(fs.promises, P);
report();
