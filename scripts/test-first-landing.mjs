#!/usr/bin/env node
// test-first-landing — THE FIRST LANDING after a «not there» start (lane lg-store-writes, 主开发 r3616 / r3691): a store whose read at
// its start answered «not there» lands its FIRST write as an EXCLUSIVE create, so a file that appeared since (a network folder that
// answered «not there» once, a file put back during the boot) is NEVER written over: the store goes HELD «appeared», is read again off
// the loop, and the lift ADOPTS the file. FAST, in process, stand-ins only: scratch folders of made-up rows, a stand-in writer thread
// (scripts/fixtures/store-stand-writer.cjs) for the stores on the store writer; the link refused by a PLACED error.
//   H. the family's helper (src/store-read-hold.js): firstLanding() once; landFirst(): appeared ⇒ held, nothing written, adopted at the
//      lift; no file ⇒ the link lands it; a filesystem that refuses links ⇒ one check then the rename, and THE WINDOW OF ONE CHECK, placed.
//      A TORN file kept aside stands at its name still: the write after the lift goes over it (row B-574d).
//   T. task-groups.json: a fresh store writes its file AT ONCE at its start — a start read that answered «not there» while the file
//      is there meets it at that very save (held «appeared», told once, adopted at the lift); when the boot writes nothing (the
//      conversation list held), a person's act is the first write and its answer says «not kept» (landingAnswerOf); its red.
//   (accounts.json's first landing follows in its own unit, once accounts.json is on the store writer — line 928, B-574d unit 1 (a))
// Run: node scripts/test-first-landing.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const HOLD = require(path.join(REPO, 'src/store-read-hold.js'));
const SR = require(path.join(REPO, 'src/store-read.js'));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { ok, report } = checker();
const ROOT = scratch('first-landing');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const quiet = { log() { }, warn() { }, error() { } };
const hush = (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = l; console.warn = w; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a wait ON THE FACT the leg judges, its expiry a NAMED harness line (r4340 law 1; 主开发 r5718: never a clock) */
const waitFor = async (pred, ms, what) => { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what} — it never came`); await sleep(10); } };
// 主开发 r5135 law 1: a red copy's planted site marks itself when the product reaches it; a plant never read is a NAMED SKIP
const PLANTS = new Map();
globalThis.__flPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); return undefined; };
const SAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const lives = [];
const mkW = (o = {}) => { const W = SW.create({ log: quiet, workerPath: SAND.path, durableMs: 1500, ...o }); lives.push(W); return W; };
let dn = 0;
const dirOf = (n) => { const d = path.join(ROOT, `${n}-${++dn}`); fs.mkdirSync(d, { recursive: true }); return d; };
const mkHold = (file, lifts) => HOLD.create({ file, valid: (v) => !!v && typeof v === 'object', aside: (m) => `${file}.corrupt-${m}`, words: () => 'held', code: 'test_unread', log: () => { }, onLift: (v) => lifts.push(v) });
const startOf = (file) => { let read; try { read = { text: fs.readFileSync(file, 'utf8') }; } catch (error) { read = { error }; } return SR.storeAnswer(read, { valid: (v) => !!v && typeof v === 'object' }); };

console.log('H. the family\'s helper: the first landing after a «not there» start');
{
  const d = dirOf('h1'), F = path.join(d, 'list.json'), lifts = [];
  const h = mkHold(F, lifts);
  const st = h.start(startOf(F));
  const a = h.firstLanding(), b = h.firstLanding();
  ok(st === 'missing' && a.exclusive === true && Object.keys(b).length === 0, 'H1 a «not there» start owes ONE exclusive first landing: {exclusive: true} once, then {}', { st, a, b });
  h.stop();
}
{
  const d = dirOf('h2'), F = path.join(d, 'list.json'), lifts = [];
  const h = mkHold(F, lifts);
  h.start(startOf(F));   // «not there»
  const theirs = JSON.stringify({ rows: ['put back by hand'] }); fs.writeFileSync(F, theirs);   // the file appears before the first write
  const T = F + '.tmp'; fs.writeFileSync(T, JSON.stringify({ rows: [] }));
  const landed = h.landFirst(T);
  const heldNow = h.held(), words = h.words();
  ok(landed === false && fs.readFileSync(F, 'utf8') === theirs && !fs.existsSync(T) && !!heldNow && heldNow.code === 'appeared' && /found after VibeSpace started/.test(words || ''),
    'H2 the file APPEARED before the first landing: landFirst refuses (false), the file\'s bytes untouched, the temp removed, HELD «appeared» with its words', { landed, held: heldNow, words });
  const lifted = await h.again();
  const T2 = F + '.tmp'; fs.writeFileSync(T2, JSON.stringify({ rows: ['put back by hand', 'a later change'] }));
  const landed2 = h.landFirst(T2);
  ok(lifted === true && lifts.length === 1 && !!lifts[0] && lifts[0].rows[0] === 'put back by hand' && landed2 === true && JSON.parse(fs.readFileSync(F, 'utf8')).rows.length === 2,
    'H2 the read again LIFTS by adopting the file (onLift with its rows); the next write lands by the ordinary rename', { lifted, lifts, landed2 });
  h.stop();
}
{
  const d = dirOf('h3'), F = path.join(d, 'list.json'), lifts = [];
  const h = mkHold(F, lifts);
  h.start(startOf(F));
  const T = F + '.tmp'; fs.writeFileSync(T, JSON.stringify({ rows: ['first'] }));
  const landed = h.landFirst(T);
  const tempGone = !fs.existsSync(T), ino = fs.statSync(F).ino, first = JSON.parse(fs.readFileSync(F, 'utf8')).rows[0];
  const T2 = F + '.tmp'; fs.writeFileSync(T2, JSON.stringify({ rows: ['second'] }));
  const landed2 = h.landFirst(T2);
  ok(landed === true && tempGone && first === 'first' && landed2 === true && JSON.parse(fs.readFileSync(F, 'utf8')).rows[0] === 'second' && fs.statSync(F).ino !== ino && !h.held(),
    'H3 no file there: the link lands the first write (its temp removed: never a second name), the next one renames as before', { landed, landed2 });
  h.stop();
}
{
  // H4 — a filesystem that refuses links (a PLACED EPERM on fs.linkSync): ONE existence check, then the rename
  const realLink = fs.linkSync, realExists = fs.existsSync;
  const d = dirOf('h4'), F = path.join(d, 'list.json'), lifts = [];
  fs.linkSync = function () { throw Object.assign(new Error('EPERM: operation not permitted, link (placed)'), { code: 'EPERM' }); };
  let a1, a2, theirsKept, winOver;
  try {
    const h = mkHold(F, lifts); h.start(startOf(F));
    const T = F + '.tmp'; fs.writeFileSync(T, JSON.stringify({ rows: ['ours'] }));
    a1 = h.landFirst(T); h.stop();
    // the file there before: refused by the one check
    const d2 = dirOf('h4b'), F2 = path.join(d2, 'list.json');
    const h2 = mkHold(F2, []); h2.start(startOf(F2));
    fs.writeFileSync(F2, '{"rows":["theirs"]}');
    const T2 = F2 + '.tmp'; fs.writeFileSync(T2, '{"rows":[]}');
    a2 = h2.landFirst(T2); theirsKept = fs.readFileSync(F2, 'utf8') === '{"rows":["theirs"]}' && !!h2.held() && h2.held().code === 'appeared'; h2.stop();
    // THE WINDOW OF ONE CHECK, PLACED: the file appears right after the check answered «not there» — the rename writes over it
    const d3 = dirOf('h4c'), F3 = path.join(d3, 'list.json');
    const h3 = mkHold(F3, []); h3.start(startOf(F3));
    const T3 = F3 + '.tmp'; fs.writeFileSync(T3, '{"rows":[]}');
    fs.existsSync = function (p) { const r = realExists.call(this, p); if (path.resolve(String(p)) === path.resolve(F3)) { fs.existsSync = realExists; fs.writeFileSync(F3, '{"rows":["in the window"]}'); } return r; };
    h3.landFirst(T3); winOver = fs.readFileSync(F3, 'utf8') === '{"rows":[]}'; h3.stop();
  } finally { fs.linkSync = realLink; fs.existsSync = realExists; }
  ok(a1 === true && JSON.parse(fs.readFileSync(F, 'utf8')).rows[0] === 'ours' && a2 === false && theirsKept === true, 'H4 a filesystem that refuses links: one existence check, then the rename — a file there before the check is refused and held «appeared»', { a1, a2, theirsKept });
  ok(winOver === true, 'H4 THE WINDOW OF ONE CHECK, placed in its window: a file that appears between the check and the rename IS written over (said in the line and the kb; links close it)', { winOver });
}

{
  // H5 — A TORN FILE KEPT ASIDE IS NO FILE GONE: its bytes stand at its name, and the store's next write goes over them
  const torn = async (H) => {
    const d = dirOf('h5'), F = path.join(d, 'list.json'), W = mkW(), lifts = []; fs.writeFileSync(F, '{"rows":["cut of');
    const h = H.create({ file: F, valid: (v) => !!v && typeof v === 'object', aside: (m) => `${F}.corrupt-${m}`, words: () => 'held', code: 'test_unread', log: () => { }, onLift: (v) => lifts.push(v) });
    const write = async (row) => { W.dirty(F, { name: 'h5.write', ...h.firstLanding(), produce: () => JSON.stringify({ rows: [row] }), onWritten: (good, e) => { if (!good && e && e.code === 'EEXIST') h.appeared(); } }); const landed = await W.durable(F); let on = null; try { on = JSON.parse(fs.readFileSync(F, 'utf8')).rows[0]; } catch { on = 'the torn bytes'; } return `${landed} ${on} ${(h.held() || {}).code || 'not held'}`; };
    const start = h.start(startOf(F)), lifted = await h.again(), copies = fs.readdirSync(d).filter((n) => n.includes('.corrupt-')).length, one = await write('first');
    if (h.held()) await h.again();   // (the ladder's next read)
    const two = await write('second'); h.stop();
    return { start, lifted, copies, lifts: lifts[0], one, two };
  };
  const t = await torn(HOLD);
  ok(t.start === 'held' && t.lifted === true && t.copies === 1 && t.lifts === null && t.one === 'true first not held' && t.two === 'true second not held', 'H5 a torn file, kept aside: the store starts empty, and its first write and the next one land over the torn bytes, whose copy stays', t);
  const src = fs.readFileSync(path.join(REPO, 'src/store-read-hold.js'), 'utf8'), x = await torn(mutantCopies('first-landing-torn', REPO).load('src/store-read-hold.js', anchored(src, "missing: a.state === 'missing' && !a.setAside }", "missing: a.state === 'missing' }", 'torn counted as gone'), 'torn-as-gone'));
  ok(x.lifted === true && x.one === 'false the torn bytes appeared' && x.two === 'false the torn bytes appeared', 'H5 RED CONTROL (torn counted as gone): every write is refused by the torn file itself, and the store never writes again', x);
}

console.log('T. task-groups.json — its start\'s own save (a fresh store writes its file at once) and a person\'s act that met the file');
const TGM = require(path.join(REPO, 'src/task-groups.js'));
const mkTG = (TG, d, W, notices, { listHeld = false } = {}) => hush(() => new TG.TaskGroupManager({ dataDir: d, homeDir: path.join(d, 'home'), onChange() { },
  readUserState: () => { if (listHeld) throw Object.assign(new Error('the conversation list is held (placed)'), { code: 'store_unread' }); return {}; },
  getSetting: () => undefined, isPathShadowed: () => null, writer: W, unreadNotice: { say: (w) => { notices.push(w); return notices.length; }, lift() { } } }));
const seedTG = async () => { const sd = dirOf('t-seed'), Ws = mkW(), sn = []; const seed = mkTG(TGM, sd, Ws, sn); hush(() => seed.create({ title: 'Seed group' })); await new Promise((r) => seed.persisted(() => r())); return fs.readFileSync(path.join(sd, 'task-groups.json'), 'utf8'); };
/** T1's world: the file IS there, the start's read answers «not there» once (a PLACED ENOENT: a network folder that answered so) */
const tgFalseAbsent = async (TG) => {
  const theirs = await seedTG();
  const d = dirOf('t1'), F = path.join(d, 'task-groups.json'), W = mkW(), notices = [];
  fs.writeFileSync(F, theirs);
  const real = fs.readFileSync; let placed = 0;
  fs.readFileSync = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === path.resolve(F) && placed < 1) { placed++; throw Object.assign(new Error('ENOENT: no such file (placed)'), { code: 'ENOENT' }); } return real.call(this, p, ...a); };
  let tm; try { tm = mkTG(TG, d, W, notices); } finally { fs.readFileSync = real; }
  // the boot's own save is the judged write: wait until the writer holds nothing of the file (written, or refused as «appeared»)
  await waitFor(() => !W.pending(F) && !W.stats().some((x) => x.file === F && x.inflight), 5000, 'the boot save of task-groups.json to land or to meet the file');
  return { tm, F, theirs, after: fs.readFileSync(F, 'utf8'), notices, placed };
};
{
  const w = await tgFalseAbsent(TGM);
  const u = w.tm.unreadState();
  let refused = null; try { hush(() => w.tm.create({ title: 'New group' })); } catch (e) { refused = e && e.code; }
  ok(w.placed === 1 && w.after === w.theirs && !!u && u.code === 'appeared' && refused === 'TASK_GROUPS_UNREAD' && w.notices.length === 1 && /found after VibeSpace started/.test(w.notices[0].text || ''),
    'T1 the start read «not there» while the file IS there: its own boot save (the exclusive first landing) meets it — HELD «appeared», the file untouched, told ONCE in For you, a person\'s new group refused by name', { placed: w.placed, same: w.after === w.theirs, held: u, refused, notices: w.notices.map((n) => n.text) });
  const lifted = await w.tm.readAgain();
  const titles = (w.tm.list() || []).map((t) => t.title).sort();
  ok(lifted === true && titles.join() === 'Seed group' && !w.tm.isHeldUnread(), 'T1 the read again ADOPTS the file: its group', { lifted, titles });
}
{
  // T2 — the boot wrote nothing (the conversation list held: the one-time groups migration waits), so a PERSON's act is the first write
  const theirs = await seedTG();
  const d = dirOf('t2'), F = path.join(d, 'task-groups.json'), W = mkW(), notices = [];
  const tm = mkTG(TGM, d, W, notices, { listHeld: true });
  const wroteAtBoot = fs.existsSync(F);
  fs.writeFileSync(F, theirs);   // the file appears
  hush(() => tm.create({ title: 'New group' }));
  const saved = await new Promise((r) => tm.persisted((v) => r(v)));
  const answer = TGM.landingAnswerOf(tm, saved, { success: true });
  ok(wroteAtBoot === false && saved === false && answer.status === 503 && answer.body.code === 'TASK_GROUPS_UNREAD' && answer.body.notKept === true && /not kept/.test(answer.body.error || '') && fs.readFileSync(F, 'utf8') === theirs,
    'T2 a person\'s new group was the first write and met the file: its answer 503 TASK_GROUPS_UNREAD «this change was not kept» (landingAnswerOf, the routes\' one answer), the file untouched', { wroteAtBoot, saved, answer });
}
{
  const M = mutantCopies('first-landing-tg', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/task-groups.js'), 'utf8');
  const cut = "urgent: !boot, ...this._firstLanding(), produce:";
  let TGx = null; try { TGx = M.load('src/task-groups.js', anchored(src, cut, 'urgent: !boot, _plant: globalThis.__flPlant && globalThis.__flPlant(\'T\'), produce:', 'no first landing'), 'no-first-landing'); } catch (e) { console.log('    the red copy was not built: ' + (e && e.message)); }   // stale-pins: kept (the red copy plants the release's form on purpose)
  PLANTS.clear();
  const w = TGx ? await tgFalseAbsent(TGx) : null;
  const titles = w ? Object.values((JSON.parse(w.after).tasks) || {}).map((t) => t.title) : null;
  const inForce = !!w && w.placed === 1 && (PLANTS.get('T') || 0) > 0;
  if (inForce) ok(!!w && Array.isArray(titles) && !titles.includes('Seed group'), 'RED CONTROL (the release\'s form, no first landing): the boot\'s own save writes the EMPTY store over the file the read missed — its group is gone', { titles });
  else console.log(`  ⊘ SKIP: RED CONTROL (the release's form, no first landing) — NOT JUDGED: its plant was not read in the window (the placed read ${w ? w.placed : 'none'}, the copy's save ${PLANTS.get('T') || 0} time(s); 主开发 r5135 law 1)`);
}

{
  // T3 — 主开发 r5778 MUST 2 (A WRITE THAT WILL NOT HAPPEN IS NEVER ANSWERED «KEPT»): «appeared», then a read again that answers ENOENT
  // (the folder flapped: the hold's code becomes ENOENT), then the read again that lifts it, then a PERSON's act — ON DISK. The mark
  // «the writer holds an appeared mark of the file» is the store's OWN fact (src/store-read-hold.js landingMark), never the hold's
  // last code. Should 2 rides it: the notice said for «appeared» gives way to the new kind's words
  const t3 = async (TG) => {
    const w = await tgFalseAbsent(TG);
    const rp = fs.promises.readFile; let placedR = 0;
    fs.promises.readFile = function (p, ...a) { if (typeof p === 'string' && path.resolve(p) === path.resolve(w.F) && placedR < 1) { placedR++; return Promise.reject(Object.assign(new Error('ENOENT: no such file (placed)'), { code: 'ENOENT' })); } return rp.call(this, p, ...a); };
    let r1; try { r1 = await w.tm.readAgain(); } finally { fs.promises.readFile = rp; }
    const code1 = (w.tm.unreadState() || {}).code, n1 = w.notices.length, text1 = String((w.notices[n1 - 1] || {}).text || '');
    const r2 = await w.tm.readAgain();
    hush(() => w.tm.create({ title: 'After the lift' }));
    const saved = await new Promise((r) => w.tm.persisted((v) => r(v)));
    const answer = TG.landingAnswerOf(w.tm, saved, { success: true });
    let onDisk = null; try { onDisk = Object.values((JSON.parse(fs.readFileSync(w.F, 'utf8')).tasks) || {}).map((t) => t.title).sort(); } catch { }
    return { placedR, r1, code1, n1, text1, r2, saved, answer, onDisk };
  };
  const r = await t3(TGM);
  ok(r.placedR === 1 && r.r1 === false && r.code1 === 'ENOENT' && r.r2 === true && r.saved === true && r.answer.status === 200 && !r.answer.body.notOnDisk && Array.isArray(r.onDisk) && r.onDisk.join() === 'After the lift,Seed group',
    'T3 MUST 2: «appeared», a read again answering ENOENT (the hold\'s code changed), the lift — then a person\'s new group is ON DISK, answered 200 with no «kept, the writer retries»: the writer\'s mark cleared by the store\'s own fact', r);
  ok(r.n1 === 2 && /could not be read \(ENOENT\)/.test(r.text1) && !/found after VibeSpace started/.test(r.text1), 'T3 should 2: the hold that changed its kind says its new words (the «appeared … reads it again by itself» notice given way)', { n1: r.n1, text1: r.text1 });
  // RED: the release's lift (it tested the hold's LAST code: «appeared» ⇒ clear the mark) planted back — its site marking itself
  const M = mutantCopies('first-landing-must2', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/task-groups.js'), 'utf8');
  const cut = "      this._mark.lifted();   // r5778 MUST 2:";
  let TGx = null; try { TGx = M.load('src/task-groups.js', anchored(src, cut, "      globalThis.__flPlant && globalThis.__flPlant('M'); if (appearedOf(was)) this._mark.lifted();   // the release's form:", 'the release lift'), 'release-lift'); } catch (e) { console.log('    the red copy was not built: ' + ((e && e.message) || e)); }
  PLANTS.clear();
  const x = TGx ? await t3(TGx) : null;
  const inForce = !!x && x.placedR === 1 && (PLANTS.get('M') || 0) > 0;
  if (inForce) ok(x.saved === false && x.answer.status === 200 && x.answer.body.notOnDisk === true && Array.isArray(x.onDisk) && !x.onDisk.includes('After the lift'), 'T3 RED CONTROL (the release\'s lift: the mark cleared only when the hold\'s last code is «appeared»): the person\'s act answered 200 «kept, the writer retries» and never written', { saved: x.saved, answer: x.answer, onDisk: x.onDisk });
  else console.log(`  ⊘ SKIP: T3 RED CONTROL (the release's lift) — NOT JUDGED: its plant was not read in the window (the placed read ${x ? x.placedR : 'none'}, the copy's lift ${PLANTS.get('M') || 0} time(s); 主开发 r5135 law 1)`);
}
for (const W of lives) { try { W.stop(); } catch { } }
report();
