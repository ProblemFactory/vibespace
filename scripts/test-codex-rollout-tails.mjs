#!/usr/bin/env node
// THE FRESHEST CODEX ROLLOUTS' LAST LIMITS ARE READ OFF THE HUB'S LOOP (B-54e3, the hub that stood still with its disk; 主开发 r15710, H2).
// The usage answer walked the rollouts' day folders on the loop, asked every file's date and read 24 tails, at most once in 30 s. One reader
// does it off the loop now (src/server/codex-rollout-tails.js); the answer takes the rows of the last read that ended. The REAL reader and the
// REAL GET /api/usage over made-up rollouts in scratch folders; every red a patched copy. (Under WHICH account a rollout's reading is filed:
// test-codex-pool's rollout legs.)
//   ① WHAT IS READ: the 24 freshest of the last 14 days' folders, each one's last limits, a long file by its tail — RED: today's folder only;
//     a long file by its head; no such folder told as a read that failed
//   ② NOTHING ON THE LOOP: no synchronous call on the sessions folder, by the reader or by the usage answer — RED: the walk made there
//   ③ A HOME THAT DOES NOT ANSWER: the ask ends at its bound with the last rows, the next ask waits for nothing, one read is out whatever
//     asks, a few calls at a time; said once however many reads need longer than the bound, and once when one ends inside it — RED: a read an
//     ask; a line a read; every date asked at once
//   ④ A FILE THAT DID NOT CHANGE is not read again — RED; one that could not be read, or whose last line is half written, is asked again
//     — RED: kept as a file with no limits; a sessions folder that does not list leaves the rows as they were, said once — RED: taken for
//     «no rollouts»
//   ⑤ THE USAGE ANSWER: it waits for the read inside the bound, keeps the last numbers past it, and takes a read that ended later in at the next
//     ask — RED; a reading the account's file has already asks the disk for nothing — RED; an account marked «its file could not be read»
//     loses the mark at the folder's next read of it, and not while a refused reading waits for the file — RED
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const KEEP = setInterval(() => { }, 1 << 30);   // the usage module's own timers never hold a process
const ROOT = scratch('codex-rollout-tails');
process.env.CODEX_HOME = path.join(ROOT, 'codex-home');   // never the machine's own
const at = (rel) => path.join(REPO, rel), text = (rel) => fs.readFileSync(at(rel), 'utf8');
const TAILS = 'src/server/codex-rollout-tails.js', ROUTES = 'src/usage-routes.js';
const M = mutantCopies('codex-rollout-tails', REPO);
const red = (rel, from, to, tag) => M.load(rel, anchored(text(rel), from, to, tag), tag);
const normalize = require(at('src/harnesses/index.js')).get('codex').quota.normalize;
const T = require(at(TAILS));

// ── EVERY SYNCHRONOUS CALL ON ONE FOLDER, counted while a scene acts
const SEEN = { dir: null, sync: [] };
for (const name of Object.keys(fs).filter((k) => k.endsWith('Sync') && typeof fs[k] === 'function')) {
  const real = fs[name];
  fs[name] = Object.assign(function (p, ...a) { if (SEEN.dir && typeof p === 'string' && (p === SEEN.dir || p.startsWith(SEEN.dir + path.sep))) SEEN.sync.push(`${name} ${path.basename(p)}`); return real.call(this, p, ...a); }, real);
}
const counted = async (dir, act) => { SEEN.dir = dir; SEEN.sync = []; let r; try { r = await act(); } finally { SEEN.dir = null; } return { r, sync: SEEN.sync }; };

// ── fs.promises as the reader is handed it: each call counted, how many are out at once, a call held at a gate or refused by its path
const REAL_P = { ...fs.promises };
const disk = () => {
  const d = { calls: { readdir: 0, stat: 0, open: 0 }, now: 0, most: 0, gate: null, refuse: new Set() };
  const wrap = (name) => async (p, ...a) => {
    d.calls[name]++; d.now++; d.most = Math.max(d.most, d.now);
    try { if (d.gate) await d.gate.open; if (d.refuse.has(p) || d.refuse.has(`${name} ${p}`)) throw Object.assign(new Error('EIO: the suite\'s placed refusal'), { code: 'EIO' }); return await REAL_P[name].call(fs.promises, p, ...a); }
    finally { d.now--; }
  };
  d.fsp = { readdir: wrap('readdir'), stat: wrap('stat'), open: wrap('open') };
  d.hold = () => { const g = {}; g.open = new Promise((r) => { g.release = () => { d.gate = null; r(); }; }); d.gate = g; return g; };
  return d;
};

// ── made-up rollouts
const NOW = Date.now(), DAY = 86400000;
const dayDir = (root, ago) => { const d = new Date(NOW - ago * DAY); return path.join(root, String(d.getFullYear()), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')); };
const thread = (n) => `0193a1b2-c3d4-4e5f-8a9b-${String(n).padStart(12, '0')}`;
const limitLine = (pct, when = NOW) => JSON.stringify({ timestamp: new Date(when).toISOString(), type: 'event_msg', payload: { type: 'token_count', rate_limits: { primary: { used_percent: pct, window_minutes: 10080, resets_at: Math.floor(NOW / 1000) + 3 * 86400 }, secondary: null } } }) + '\n';
const talk = (bytes) => (JSON.stringify({ type: 'response_item', payload: { text: 'made up '.repeat(120) } }) + '\n').repeat(Math.ceil(bytes / 1000));
/** a rollout of thread `n` in `dir`; `age` = how old its file's date is, in seconds */
const roll = (dir, n, body, age = 0) => { fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, `rollout-2026-12-20T00-00-00-${thread(n)}.jsonl`); fs.writeFileSync(f, body); fs.utimesSync(f, NOW / 1000 - age, NOW / 1000 - age); return f; };
const pct = (row) => (row && row.snapshot ? Math.round(row.snapshot.sevenDay?.usedPercent) : null);
let nth = 0;
const folder = () => { const d = path.join(ROOT, 'sessions-' + (++nth)); fs.mkdirSync(d, { recursive: true }); return d; };
const readerOf = (dir, more = {}, mod = T) => { const said = [], d = disk(); const r = mod.create({ dir, normalize, waitMs: 60000, fsp: d.fsp, log: (m) => said.push(m), ...more }); return { r, d, said, rows: () => r.rows(), at: (f) => r.rows().find((x) => x.path === f) }; };
const until = async (f) => { for (let i = 0; i < 4000 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); };   // a wait for a read's end, never judged by its length

console.log('① what is read');
{
  const dir = folder(), want = [];
  for (let n = 1; n <= 20; n++) want.push(roll(dayDir(dir, 0), n, limitLine(n), n * 60));
  for (let n = 21; n <= 27; n++) want.push(roll(dayDir(dir, 1), n, limitLine(n), n * 60));
  const old = roll(dayDir(dir, 20), 40, limitLine(40), 1);                                  // the freshest file of all, in a folder of 20 days ago
  const odd = roll(path.join(dir, 'by-hand', 'x'), 41, limitLine(41), 30);                  // a layout with no dates is walked
  fs.writeFileSync(path.join(dayDir(dir, 0), 'rollout-notes.txt'), limitLine(42));
  const x = readerOf(dir), first = await x.r.fresh(), got = x.rows().map((r) => r.path);
  const right = [odd, ...want].slice(0, T.MOST);
  ok(first === true && got.length === T.MOST && JSON.stringify(got) === JSON.stringify(right) && !got.includes(old), `the ${T.MOST} freshest rollouts of the last 14 days' folders, the freshest first; one in an older folder and a file that is no rollout are not among them`, got.map((f) => path.basename(f)));
  ok(x.rows().every((r) => pct(r) === (r.path === odd ? 41 : want.indexOf(r.path) + 1) && r.snapshot.source === 'codex-rollout'), 'each with the limits its last line states, said to come from a rollout', x.rows().map(pct));
  const today = red(TAILS, 'const cutoff = new Date(Date.now() - DAYS * 86400000);', 'const cutoff = new Date(Date.now());', 'today-only'), y = readerOf(dir, {}, today);
  await y.r.fresh();
  ok(!y.rows().some((r) => want.indexOf(r.path) >= 20), 'RED (a walk that keeps today\'s folder only): yesterday\'s rollouts are not read', y.rows().length);

  const long = folder(), a = roll(dayDir(long, 0), 1, limitLine(5, NOW - 9e6) + talk(200000) + limitLine(63) + talk(20000)), b = roll(dayDir(long, 0), 2, limitLine(7) + talk(200000)), c = roll(dayDir(long, 0), 3, talk(500));
  const z = readerOf(long); await z.r.fresh();
  ok(pct(z.at(a)) === 63 && z.at(b).snapshot === null && z.at(c).snapshot === null && fs.statSync(a).size > 3 * T.TAIL, 'a long rollout answers by its tail: its last limits, or none stated there', z.rows().map(pct));
  const head = readerOf(long, {}, red(TAILS, 'readWhole(fh, buf, 0, TAIL, st.size - TAIL)', 'readWhole(fh, buf, 0, TAIL, 0)', 'the-head')); await head.r.fresh();
  ok(!!head.at(a) && pct(head.at(a)) !== 63, 'RED (a long rollout read by its head): its last limits are not seen', head.rows().map(pct));
  const none = readerOf(path.join(ROOT, 'no-such-folder')), loud = readerOf(path.join(ROOT, 'no-such-folder'), {}, red(TAILS, "if (current === dir && !(e && e.code === 'ENOENT')) throw e; ", 'if (current === dir) throw e; ', 'none-is-a-failure'));
  ok(await none.r.fresh() === true && none.rows().length === 0 && none.said.length === 0, 'no sessions folder: no rows, and nothing said');
  await loud.r.fresh(); ok(loud.said.length === 1 && /not read \(ENOENT\)/.test(loud.said[0]), 'RED (no such folder taken for a read that failed): a machine with no Codex is told so', loud.said);
}

console.log('② nothing on the loop');
{
  const dir = folder(); for (let n = 1; n <= 6; n++) roll(dayDir(dir, n % 2), n, talk(90000) + limitLine(n), n);
  const run = async (mod) => { const r = mod.create({ dir, normalize, waitMs: 60000, log() { } }); return counted(dir, async () => { await r.fresh(); return r.rows().length; }); };
  const g = await run(T), b = await run(red(TAILS, 'entries = await fsp.readdir(current, { withFileTypes: true });', 'entries = fs.readdirSync(current, { withFileTypes: true });', 'on-the-loop'));
  ok(g.r === 6 && g.sync.length === 0, `the reader reads ${g.r} rollouts with ${g.sync.length} synchronous calls on their folder`, g.sync);
  ok(b.r === 6 && b.sync.length > 0, `RED (the walk made on the loop): the same rows, ${b.sync.length} synchronous calls`, b.sync);
}

console.log('③ a home that does not answer');
{
  const scene = async (mod) => {
    const dir = folder(), f = roll(dayDir(dir, 0), 1, limitLine(10)); for (let n = 2; n <= 12; n++) roll(dayDir(dir, 0), n, limitLine(10 + n), n);
    const x = readerOf(dir, { everyMs: 0, waitMs: 40 }, mod), o = {};
    // asked until a read ended inside the short bound (a slow machine may need another). Each try waits a little: an ask made while a read is out answers at once, so without it one slow read has every try
    const asked = async (done) => { for (let i = 0; i < 400; i++) { if (done(await x.r.fresh())) return true; await new Promise((r) => setTimeout(r, 10)); } return false; };
    o.first = await asked((inTime) => inTime);
    o.free = x.d.most; x.said.length = 0;
    roll(dayDir(dir, 0), 1, limitLine(88), -5); const g = x.d.hold(), was = x.d.calls.readdir;   // a newer date: the file changed
    o.held = await x.r.fresh(); o.kept = pct(x.at(f));
    await new Promise((r) => setTimeout(r, 10));   // the bound and the wall clock are cut to whole milliseconds apart: well past it now
    const soon = (p) => Promise.race([p, new Promise((r) => setImmediate(() => r('waited')))]);   // an answer that waits for nothing is there before the loop's next turn
    o.again = [await soon(x.r.fresh()), await soon(x.r.fresh()), await soon(x.r.fresh())]; o.lists = x.d.calls.readdir - was; o.saidLate = x.said.length;
    g.release(); await until(() => pct(x.at(f)) === 88); o.then = pct(x.at(f)); await until(() => x.d.now === 0); await new Promise((r) => setTimeout(r, 10));   // that read ended, late
    for (let i = 0; i < 2; i++) { const h = x.d.hold(); await x.r.fresh(); h.release(); await until(() => x.d.now === 0); await new Promise((r) => setTimeout(r, 10)); }   // two more that need longer than the bound, each ending
    o.slow = [...x.said]; await asked(() => x.said.length > o.slow.length);   // …and one that ends inside it
    o.said = [...x.said]; o.most = x.d.most;
    return o;
  };
  const g = await scene(T);
  ok(g.first === true && g.held === false && g.kept === 10, 'the ask ends at its bound, the rows are the last read\'s', g);
  ok(g.again.every((v) => v === false) && g.lists === 1, 'while that read is out the next asks wait for nothing and start no other', { again: g.again, lists: g.lists });
  ok(g.then === 88 && g.saidLate === 1 && g.slow.length === 1 && g.said.length === 2 && /did not answer within/.test(g.said[0]) && /answer again/.test(g.said[1]), 'three reads longer than the bound: said once; one that ends inside it: said once more; what a late one read stands', { slow: g.slow, said: g.said });
  ok(g.free >= 1 && g.most <= T.AT_ONCE, `at most ${T.AT_ONCE} calls are out at once (${g.most})`);
  const many = await scene(red(TAILS, 'const AT_ONCE = 4;', 'const AT_ONCE = 40;', 'all-at-once')), lines = await scene(red(TAILS, 'if (said) return; said = true;', 'said = true;', 'a-line-an-ask'));
  ok(many.most > T.AT_ONCE, `RED (every date asked at once): ${many.most} calls out`, many.most);
  ok(lines.slow.length > 1, `RED (said whatever was said before): ${lines.slow.length} lines of one slow home`, lines.slow);
  const b = await scene(red(TAILS, '    if (!out) {\n', '    if (true) {\n', 'a-read-an-ask'));
  ok(b.lists > 1, `RED (a read an ask): ${b.lists} reads out on a home that does not answer`, b);
}

console.log('④ a file that did not change');
{
  const scene = async (mod) => {
    const dir = folder(), fs3 = [1, 2, 3].map((n) => roll(dayDir(dir, 0), n, limitLine(20 + n), n)), x = readerOf(dir, { everyMs: 0 }, mod), o = {};
    await x.r.fresh(); o.first = x.d.calls.open; await x.r.fresh(); o.second = x.d.calls.open - o.first;
    fs.appendFileSync(fs3[1], limitLine(77)); await x.r.fresh(); o.third = x.d.calls.open - o.first - o.second; o.now = fs3.map((f) => pct(x.at(f)));
    return o;
  };
  const g = await scene(T), b = await scene(red(TAILS, 'let row = was && was.mtimeMs === f.mtimeMs && was.size === f.size ? was : null;', 'let row = null;', 'reads-all'));
  ok(g.first === 3 && g.second === 0 && g.third === 1 && JSON.stringify(g.now) === '[21,77,23]', 'three files read, then none, then the one that grew', g);
  ok(b.second === 3 && JSON.stringify(b.now) === '[21,77,23]', 'RED (every tail read at every ask): the same readings, every file opened again', b);

  const dir = folder(), a = roll(dayDir(dir, 0), 1, limitLine(31), 1), c = roll(dayDir(dir, 0), 2, limitLine(32), 2), half = roll(dayDir(dir, 0), 3, limitLine(33) + limitLine(34).slice(0, -5), 3);
  const x = readerOf(dir, { everyMs: 0 }); x.d.refuse.add(a); await x.r.fresh();
  const one = [x.at(a), pct(x.at(c)), x.at(half)];
  x.d.refuse.delete(a); fs.writeFileSync(half, limitLine(33) + limitLine(34)); await x.r.fresh();
  ok(!one[0] && one[1] === 32 && !one[2] && pct(x.at(a)) === 31 && pct(x.at(half)) === 34, 'one that was refused, and one whose last line was half written: no row that time, the others stand, the next read has both', { one, then: x.rows().map(pct) });

  const shut = async (mod) => {
    const d = folder(), f = roll(dayDir(d, 0), 1, limitLine(35)), y = readerOf(d, { everyMs: 0 }, mod), o = {};
    y.d.refuse.add(`open ${f}`); await y.r.fresh(); o.shut = y.rows().length; y.d.refuse.clear(); await y.r.fresh(); o.then = pct(y.at(f)); return o;
  };
  const s1 = await shut(T), s2 = await shut(red(TAILS, 'catch { continue; } }   // not read,', 'catch { row = { ...f, snapshot: null }; } }   // not read,', 'keeps-the-unread'));
  ok(s1.shut === 0 && s1.then === 35, 'one whose bytes were refused: no row that time, its reading at the next ask though its date did not move', s1);
  ok(s2.then === null, 'RED (a file not read kept as one with no limits): its reading never comes, for its date does not move', s2);

  const refused = async (mod) => {
    const d = folder(); roll(dayDir(d, 0), 1, limitLine(61)); const y = readerOf(d, { everyMs: 0 }, mod), o = {};
    await y.r.fresh(); y.d.refuse.add(d); await y.r.fresh(); await y.r.fresh(); o.rows = y.rows().map(pct); o.said = [...y.said];
    y.d.refuse.delete(d); roll(dayDir(d, 0), 2, limitLine(62), 5); await y.r.fresh(); o.then = y.rows().map(pct); return o;
  };
  const r1 = await refused(T), r2 = await refused(red(TAILS, "if (current === dir && !(e && e.code === 'ENOENT')) throw e; ", '', 'none-for-unread'));
  ok(JSON.stringify(r1.rows) === '[61]' && r1.said.length === 1 && /not read \(EIO\)/.test(r1.said[0]) && JSON.stringify(r1.then) === '[61,62]', 'a sessions folder that does not list, twice: the rows stay, said once; the next read has the new rollout too', r1);
  ok(r2.rows.length === 0 && r2.said.length === 0, 'RED (a folder not listed taken for «no rollouts»): the readings are gone, and nothing says it', r2);
}

console.log('⑤ the usage answer');
{
  const { AccountManager } = require(at('src/accounts.js'));
  const SLOT = require.cache[require.resolve(at(TAILS))], REAL = SLOT.exports;
  const SHORT = red(TAILS, 'const WAIT_MS = 2000;', 'const WAIT_MS = 40;', 'short-bound'), OFTEN = red(TAILS, 'const EVERY_MS = 30000;', 'const EVERY_MS = 0;', 'at-every-ask');   // no reds: the reader itself, with a short bound, and asked again at once
  const hubOf = (tails, routes = require(at(ROUTES))) => {
    const root = path.join(ROOT, 'hub-' + (++nth)), dir = path.join(root, 'codex-sessions'), data = path.join(root, 'data'), cache = path.join(data, 'usage-cache'), on = {}, said = [];
    for (const d of [dir, cache, path.join(data, 'session-buffers'), path.join(data, 'session-meta')]) fs.mkdirSync(d, { recursive: true });
    let reader = null;
    const app = { get: (p, h) => { on['GET ' + p] = h; }, post() { }, put() { }, delete() { }, use() { }, locals: {} };
    const quietly = (act) => { const was = [console.log, console.warn]; console.log = console.warn = (m) => said.push(String(m)); try { return act(); } finally { [console.log, console.warn] = was; } };
    SLOT.exports = { ...tails, create: (o) => (reader = tails.create(o)) };
    try {
      quietly(() => routes.setupUsage({ app, accounts: new AccountManager({ dataDir: data }), hosts: null, usageHistory: { scan() { }, warm() { } }, activeSessions: new Map(), serverSetting: () => undefined, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
        USAGE_CACHE_FILE: path.join(data, 'usage-cache.json'), USAGE_CACHE_DIR: cache, CODEX_SESSIONS_DIR: dir, META_DIR: path.join(data, 'session-meta'), AVAILABLE_MODELS: [], BUFFERS_DIR: path.join(data, 'session-buffers'), apiDerivedWindow: () => null, establishedWindows: () => null }));
    } finally { SLOT.exports = REAL; }
    const ask = async () => { const res = { body: null, json(x) { this.body = x; return this; }, status() { return this; } }; await on['GET /api/usage']({ query: {}, headers: {} }, res); const g = res.body && res.body.codexAccounts && res.body.codexAccounts.__global_codex__; return g ? Math.round(g.sevenDay?.usedPercent) : null; };
    return { dir, cache, ask, said, reader };
  };
  // the module asks fs.promises itself here: a listing of one hub's sessions folder held at a gate
  const HELD = new Map(), realList = fs.promises.readdir;
  fs.promises.readdir = async function (p, ...a) { const g = HELD.get(p); if (g) await g.open; return realList.call(fs.promises, p, ...a); };
  const hold = (p) => { const g = {}; g.open = new Promise((r) => { g.release = () => { HELD.delete(p); r(); }; }); HELD.set(p, g); return g; };

  const h = hubOf(REAL); roll(dayDir(h.dir, 0), 1, talk(90000) + limitLine(47)); const a = await counted(h.dir, h.ask);
  ok(a.r === 47 && a.sync.length === 0, `the first answer has the rollout's reading (${a.r} %), with ${a.sync.length} synchronous calls on the sessions folder`, a.sync);

  const scene = async (routes) => {
    const s = hubOf(SHORT, routes); roll(dayDir(s.dir, 0), 1, limitLine(52)); const g = hold(s.dir), o = {};
    o.out = await s.ask(); g.release();
    await until(() => s.reader.rows().length > 0); o.read = s.reader.rows().length; o.after = await s.ask();
    return o;
  };
  const g = await scene(), b = await scene(red(ROUTES, ' && _codexTailsUsed === recentFiles) return', ') return', 'the-clock-alone'));
  ok(g.out === null && g.read === 1 && g.after === 52, 'a home that does not answer: the answer goes out without its reading; once the read ended the next answer has it', g);
  ok(b.out === null && b.read === 1 && b.after === null, 'RED (the kept summary judged by its age alone): the reading is not shown though it is there', b);

  const writes = async (routes) => {
    const s = hubOf(OFTEN, routes), file = path.join(s.cache, '__global_codex__.json'), r = roll(dayDir(s.dir, 0), 1, limitLine(47, NOW - 60000)), o = {};
    o.first = await s.ask(); o.wrote = fs.existsSync(file);
    const again = await counted(file, s.ask); o.again = again.r; o.sync = again.sync;
    fs.appendFileSync(r, limitLine(48, NOW)); o.grew = await s.ask(); o.file = JSON.parse(fs.readFileSync(file, 'utf8')).fetchedAt === NOW;
    return o;
  };
  const w = await writes(), wr = await writes(red(ROUTES, /^ {4}if \(\(seededAt\[key\] \|\| 0\) >= [^\n]*\n/m, '', 'asks-the-file'));
  ok(w.first === 47 && w.wrote && w.again === 47 && w.sync.length === 0 && w.grew === 48 && w.file, 'a reading the account\'s file has already is asked of the disk by nobody; a newer one is written', w);
  ok(wr.again === 47 && wr.sync.length > 0, `RED (the file asked at every summary): ${wr.sync.length} synchronous calls on the account's file`, wr.sync);
  fs.promises.readdir = realList;

  // the mark «its reading file could not be read» of an account in no pool: nobody else asks its file (src/usage-cache-folder.js endMarks)
  const W = require(at('src/usage-cache-write.js')), FOLDER = 'src/usage-cache-folder.js', KEY = 'cxs-0123abcd';
  const marks = async (F) => {
    let d, f, r; const place = (text) => { if (r) r.stop(); d = path.join(ROOT, 'cache-' + (++nth)); f = path.join(d, W.cacheFileName(KEY)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(f, text); r = F.create(d, { log() { } }); };
    const o = {}, quietly = async (act) => { const was = console.warn; console.warn = () => { }; try { return await act(); } finally { console.warn = was; } };
    place(JSON.stringify({ fetchedAt: NOW, sevenDay: { usedPercent: 12 } }));
    const mark = () => W.readReading(f, KEY, { via: { readText() { throw Object.assign(new Error('EIO: the suite\'s placed refusal'), { code: 'EIO' }); } } }), past = () => new Promise((z) => setTimeout(z, 5));
    await quietly(async () => {
      mark(); o.marked = !!W.readingUnread(KEY); await past(); await r.refresh(); o.read = !W.readingUnread(KEY);
      place('{"fetchedAt":'); mark(); await past(); await r.refresh(); o.torn = !!W.readingUnread(KEY);
      fs.unlinkSync(f); await past(); await r.refresh(); o.gone = !!W.readingUnread(KEY);
      fs.writeFileSync(f, JSON.stringify({ fetchedAt: NOW })); await past(); await r.refresh(); o.back = !W.readingUnread(KEY);
      fs.unlinkSync(f); fs.mkdirSync(f); W.writeCacheObject({ cacheDir: d, key: KEY, obj: normalize({ primary: { used_percent: 20, window_minutes: 10080, resets_at: Math.floor(NOW / 1000) + 3 * 86400 }, secondary: null }, NOW + 1), source: 'codex-rollout', backend: 'codex' });   // a file that does not read: the write is refused, its reading waits
      fs.rmdirSync(f); fs.writeFileSync(f, JSON.stringify({ fetchedAt: NOW })); await past(); await r.refresh(); o.owed = (W.readingUnread(KEY) || {}).owed || 0;
    });
    r.stop(); W.readReading(f, KEY);   // the mark never outlives its scene
    return o;
  };
  const m = await marks(require(at(FOLDER))), mr = await marks(red(FOLDER, '    endMarks(at);\n', '', 'nobody-asks'));
  ok(m.marked && m.read, 'an account marked «its file could not be read»: the folder\'s next read, which has the file whole, ends the mark', m);
  ok(m.torn && m.gone && m.back, 'torn bytes of an account the hub holds nothing of (what it holds it goes by: test-usage-held-text ⑤) and a file that is not there end nothing; the file whole again does', m);
  ok(mr.marked && !mr.read, 'RED (the folder\'s read ends no mark): the warning stays on an account in no pool, though its file reads', mr);
  const mw = await marks(red(FOLDER, 'if (u && !u.owed && u.at < at', 'if (u && u.at < at', 'writes-too'));
  ok(m.owed === 1, 'a reading refused before waits for the file: the folder\'s read ends nothing and writes nothing (its replay does)', m);
  ok(mw.read && mw.owed === 0, 'RED (…whatever waits): the folder\'s read wrote the waiting reading on the loop', mw);
}

clearInterval(KEEP);
report();
