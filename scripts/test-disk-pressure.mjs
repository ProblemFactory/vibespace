#!/usr/bin/env node
// test-disk-pressure — B-0a39 «NO SILENT EVICTION» (主开发 r10351 (B), (C)): a pod's local disk outside its home is told to its person
// before its cluster ends the pod — PURE src/disk-pressure.js + ORCH src/server/disk-pressure-watch.js, in-process (the walk handed in;
// the real walk CHILD, src/server/disk-walk-child.js, started over a planted tree of this run's own). THE THREE LAWS, each with a RED copy:
//   ① WITH NO LIMIT HANDED THERE IS NO WALK AND NO ITEM — dormant: no timer armed, the walk never asked; RED: a copy without the guard
//   ② A FIGURE NOT READ IS SAID AS NOT READ — the log names the reason, the last reading and its time; the episode neither opens nor
//      closes on it; RED: a copy that takes a walk not read for a nought (the episode closes on it)
//   ③ THE WORDS NEVER SAY SAFE OR HOW MUCH IS LEFT — about X of the Y the cluster allows outside the home; a pod over its limit is ended
//      by its cluster with every conversation in it; RED: a copy whose words say what is left
// and: the episode on at 70 %, off below 60 % (two named constants); the cadence from the measure; the stamp (PID 1's start); the walk by
// change time on its own file system; the words in zh + ja; the chart's one entry and the server's wiring.
import './scratch.mjs';
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DP = require(path.join(ROOT, 'src/disk-pressure.js'));
const W = require(path.join(ROOT, 'src/server/disk-pressure-watch.js'));
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; } else { fail++; console.log('  ✗ ' + m + (d === undefined ? '' : `\n    ${JSON.stringify(d).slice(0, 600)}`)); } };
function editAnchor(text, from, to, file) {
  const n = String(text).split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}
const G = 2 ** 30;
const SCR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-diskp-'));
// a copy of the two modules (their relative layout kept), each edit anchored by name
const copyOf = (tag, edits = {}) => {
  const d = path.join(SCR, tag);
  for (const rel of ['src/disk-pressure.js', 'src/server/disk-pressure-watch.js']) {
    let t = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const [from, to] of edits[rel] || []) t = editAnchor(t, from, to, rel);
    fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), t);
  }
  return { DP: require(path.join(d, 'src/disk-pressure.js')), W: require(path.join(d, 'src/server/disk-pressure-watch.js')) };
};
// a stand-in of the For-you store's identity as the watch uses it: a filing with an itemKey IS that item (r10492 M1); `failAdds` refuses
// that many filings first (R4)
const todosStub = ({ failAdds = 0 } = {}) => { const items = [], statuses = []; let fails = failAdds; return { items, statuses,
  add: (k, it) => { if (fails > 0) { fails--; throw Object.assign(new Error('the list is held unread'), { code: 'todos-unread' }); } const same = it.itemKey && items.find((x) => x.k === k && x.itemKey === it.itemKey); if (same) { Object.assign(same, it, { status: 'open' }); return { id: same.id, existing: true }; } items.push({ k, ...it, sessionKey: k, id: 'i' + (items.length + 1), status: 'open' }); return { id: 'i' + items.length }; },
  get: (id) => items.find((x) => x.id === id) || null, itemsWithKeyPrefix: (pre) => items.filter((x) => typeof x.itemKey === 'string' && x.itemKey.startsWith(pre)).map((x) => ({ ...x })),
  redrawItem: (pred, w) => { const x = items.find((i) => i.status === 'open' && pred(i)); if (x) Object.assign(x, w); return { ok: !!x }; },
  setStatus: (id, s, by = 'user') => { const x = items.find((i) => i.id === id); if (x) { x.status = s; x.resolvedBy = by; } statuses.push([id, s]); } }; };
const logStub = () => { const lines = []; return { lines, warn: (s) => lines.push(String(s)) }; };

try {
  console.log('① no limit handed: no walk, no item (an install that is not a pod pays nothing and is told nothing)');
  {
    const lim = (v) => DP.limitOf({ VIBESPACE_DISK_LIMIT: v });
    ok(lim(String(20 * G)) === 20 * G && DP.limitOf({}) === null && [undefined, '', 'abc', '0', '-5', '1.5', '1e9', '1', String(G - 1)].every((v) => lim(v) === null) && lim(String(G)) === G && DP.LIMIT_FLOOR === G, 'the limit is the chart\'s own number of bytes, at least LIMIT_FLOOR (1 GiB, r10492) — anything else is no limit, never a guessed one');
    let asked = 0;
    const w0 = W.create({ env: {}, walk: () => { asked++; return Promise.resolve({ ok: true, bytes: 1, byTop: {}, ms: 1 }); }, startMs: () => 1 });
    w0.start(); await w0.tick();
    ok(asked === 0 && w0.state().limit === null && w0.state().walks === 0, 'LAW 1: with no limit handed the watch is DORMANT — started and ticked, it never walks', w0.state());
    const red = copyOf('law1', { 'src/server/disk-pressure-watch.js': [['  if (!limit) {   // LAW 1', '  if (false) {   // LAW 1']] });
    let redAsked = 0; const wr = red.W.create({ env: {}, walk: () => { redAsked++; return Promise.resolve({ ok: true, bytes: 1, byTop: {}, ms: 1 }); }, startMs: () => 1 });
    await wr.tick(); wr.stop();
    ok(redAsked === 1, 'RED (the dormant guard taken out, in a copy): an install with no limit walks its root all the same (the law above bites)');
  }

  console.log('② the episode: on at 70 %, off below 60 %, one item an episode; a figure not read is said as not read');
  {
    ok(DP.DISK_ON_PCT === 70 && DP.DISK_OFF_PCT === 60, 'the two named constants: on at 70 %, off below 60 % (a new default the owner is told of)');
    let st = { ...DP.DISK_START, ep: 'off' }, item = 'none', drawn = null, opens = 0, closes = 0;
    for (const p of [50, 69, 70, 85, 65, 60, 59.9, 75]) { const d = DP.diskNext(st, { walk: DP.walkKind(true, p), pct: p, item, mark: item === 'open' ? { pct: drawn, blind: false } : null }); st = d.state; if (d.act === 'file') { item = 'open'; opens++; drawn = p; } if (d.act === 'redraw') drawn = p; if (d.act === 'resolve') { item = 'none'; closes++; } }
    ok(opens === 2 && closes === 1 && st.ep === 'on' && item === 'open', 'the step: 69 % nothing, 70 % opens, 85/65/60 % hold, 59.9 % closes, 75 % opens the next episode', { st, item, opens, closes });
    ok(DP.walkKind(false, 50) === 'blind' && DP.walkKind(true, NaN) === 'blind' && ['on', 'off', 'unknown'].every((e) => DP.diskNext({ ...DP.DISK_START, ep: e }, { walk: 'blind', item: 'open' }).state.ep === e), 'a walk with no figure changes no episode');
    const todos = todosStub(), lg = logStub(), T0 = Date.UTC(2026, 11, 8, 20, 0, 0);
    const seq = [{ ok: true, bytes: 15 * G, byTop: { '/tmp': 12 * G, '/usr': 2 * G, '/var': 1 * G }, ms: 640 }, { ok: false, why: 'no answer in 120 s', ms: 120000 }, { ok: true, bytes: 11 * G, byTop: { '/tmp': 9 * G }, ms: 600 }];
    let t = T0;
    const wd = W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => todos, log: lg, walk: () => Promise.resolve(seq.shift()), startMs: () => T0 - 3600000, now: () => (t += 60000) });
    await wd.tick();
    const s1 = wd.state();
    await wd.tick();
    const s2 = wd.state(), notReadLine = lg.lines.find((l) => /was not read/.test(l)) || '', statusesAt2 = todos.statuses.length;
    await wd.tick();
    const s3 = wd.state(); wd.stop();
    ok(todos.items.length === 1 && todos.items[0].k === W.INBOX_KEY && todos.items[0].origin === 'server' && /^The disk outside the home: 75% used at 2026-12-08 20:01 UTC — about 15\.0 of the 20\.0 GB its cluster allows this instance$/.test(todos.items[0].text) && s1.ep === 'on',
      'at 75 % ONE item opens: about 15.0 of the 20.0 GB its cluster allows this instance', { text: todos.items[0] && todos.items[0].text, s1 });
    ok(/^\[disk\] the disk outside the home was not read \(no answer in 120 s\) — the last reading: about 15\.0 of 20\.0 GB at 2026-12-08T20:01:00\.000Z$/.test(notReadLine) && s2.last.used === 15 * G && s2.notRead.why === 'no answer in 120 s' && s2.ep === 'on' && statusesAt2 === 0 && !/\b0\.0 GB\b/.test(notReadLine),
      'LAW 2: a walk NOT READ is said with its reason, the last reading and its time — the figure kept, never a nought, the episode neither opened nor closed', { notReadLine, s2 });
    ok(s3.ep === 'off' && todos.statuses.length === 1 && todos.statuses[0][1] === 'done' && todos.items.length === 1, 'the next walk read at 55 %: the episode closes and its item resolves itself — one item for the whole episode', { s3, statuses: todos.statuses });
    const red = copyOf('law2', { 'src/server/disk-pressure-watch.js': [['      const read = !!(w && w.ok);', '      if (!w || !w.ok) w = { ok: true, bytes: 0, byTop: {}, ms: 0 };\n      const read = !!(w && w.ok);']] });
    const rt = todosStub(), rseq = [{ ok: true, bytes: 15 * G, byTop: {}, ms: 1 }, { ok: false, why: 'no answer', ms: 1 }];
    const wr = red.W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => rt, log: logStub(), walk: () => Promise.resolve(rseq.shift()), startMs: () => 1 });
    await wr.tick(); await wr.tick(); wr.stop();
    ok(rt.statuses.length === 1 && wr.state().last.used === 0, 'RED (a walk not read taken for a nought, in a copy): the episode closes on a figure nobody read (the law above bites)', wr.state());
    ok(/no reading yet/.test(DP.notReadLine({ why: 'x' })) && !/\b0\.0\b/.test(DP.notReadLine({ why: 'x' })), 'with no reading at all, «no reading yet» — never a nought');
  }

  console.log('③ the words: about X of the Y, never safe, never how much is left; the largest folders with a recipe; zh + ja');
  {
    const it = DP.diskItem({ at: 60000, pct: 95.2, used: 19 * G, limit: 20 * G, folders: [{ path: '/tmp', bytes: 15 * G }, { path: '/usr', bytes: 2 * G }, { path: '/var', bytes: 1 * G }, { path: '/root', bytes: 0.5 * G }, { path: '/srv', bytes: 0.1 * G }, { path: '/etc', bytes: 0.01 * G }] });
    const all = `${it.text}\n${it.detail}`, lines = it.detail.split('\n');
    const NEVER = /\bsafe\b|\bleft\b|remain|still free|free space|room for|until (?:the )?(?:limit|eviction)/i;
    ok(lines.includes('A pod over its limit is ended by its cluster, with every conversation in it.') && /about 19\.0 of the 20\.0 GB/.test(it.text) && lines.includes('- 15.0 GB · /tmp') && lines.includes('  temporary files of programs and conversations — what a running conversation or program still uses must stay') && lines.filter((l) => /^- /.test(l)).length === 5 && /VibeSpace removes nothing here/.test(it.detail),
      'the item: about X of the Y its cluster allows; a pod over its limit is ended with every conversation in it; the five largest folders, a recipe for each known one; nothing removed', lines);
    ok(!NEVER.test(all), 'LAW 3: the words never say safe or how much is left', all.match(NEVER));
    const red = copyOf('law3', { 'src/disk-pressure.js': [['  const top = (Array.isArray(folders) ? folders : [])', "  say(`${gb(limit - used)} GB left before the limit — safe for now.`, 'x');\n  const top = (Array.isArray(folders) ? folders : [])"]] });   // r10492: the item's own line (the blind item says the same sentence)
    const ri = red.DP.diskItem({ at: 60000, pct: 50, used: 10 * G, limit: 20 * G });
    ok(NEVER.test(`${ri.text}\n${ri.detail}`), 'RED (words that say what is left, in a copy): the census names them (the law above bites)');
    const dict = (m) => (m && m.default) || m, flat = (d) => (d && typeof d === 'object' && !Array.isArray(d) ? (d.strings || d) : {});
    const zh = flat(dict(require(path.join(ROOT, 'src/lib/i18n-zh.js')))), ja = flat(dict(require(path.join(ROOT, 'src/lib/i18n-ja.js'))));
    const keys = [it.i18n.text.key, ...it.i18n.detail.map((r) => r.key)].filter((k) => k);   // r10492: the line key too
    const miss = keys.filter((k) => !(k in zh) || !(k in ja));
    ok(keys.length >= 7 && miss.length === 0, 'every new line of the item has zh + ja', miss);
  }

  console.log('④ the cadence (the measure: a warm walk about 2 µs an entry) and the stamp (PID 1\'s start)');
  {
    const M = 60000;
    ok(DP.nextWaitMs({ used: 5 * G, limit: 20 * G, lastWalkMs: 650 }) === 15 * M && DP.nextWaitMs({ used: 10 * G, limit: 20 * G, lastWalkMs: 650 }) === 5 * M && DP.nextWaitMs({ used: 15 * G, limit: 20 * G, lastWalkMs: 20000 }) === 2000000 && DP.nextWaitMs({ used: null, limit: 20 * G }) === 15 * M && DP.CADENCE.firstMs === 3 * M && DP.WALK_TIMEOUT_MS === 120000,
      'every 15 min under half the limit, every 5 min at or above half, never sooner than 100 × the last walk (a 20 s walk waits 33 min); the first after 3 min; a walk bounded at 120 s');
    const stat = '1 (my (odd) init) S 0 1 1 0 -1 4194560 100 0 0 0 0 0 0 0 20 0 1 0 12345 104857600 100', procStat = 'cpu  1 2 3\nbtime 1700000000\nprocesses 9\n';
    const read = (f) => (f === '/proc/1/stat' ? stat : f === '/proc/stat' ? procStat : '');
    ok(W.containerStartMs(read) === 1700000000000 + 123450 && W.containerStartMs(() => { throw new Error('no proc'); }) === null && W.containerStartMs(() => 'garbage') === null, 'the stamp: PID 1\'s starttime (field 22, USER_HZ ticks, a name with parens read past) after btime; unread ⇒ null (no walk)');
  }

  console.log('⑤ the walk: by change time, on its own file system, in total and by top folder — its own child process');
  {
    const tree = path.join(SCR, 'root');
    const plant = (dir, n) => { fs.mkdirSync(dir, { recursive: true }); for (let i = 0; i < n; i++) fs.writeFileSync(path.join(dir, `f${i}`), 'x'.repeat(1500)); };
    plant(path.join(tree, 'usr', 'lib'), 20);   // the image's own: older than the stamp
    await new Promise((z) => setTimeout(z, 40));
    const since = Date.now();
    await new Promise((z) => setTimeout(z, 40));
    plant(path.join(tree, 'tmp', 'store', 'objects'), 30); plant(path.join(tree, 'var', 'cache'), 10);   // written after it
    const ch = spawnSync(process.execPath, [path.join(ROOT, 'src/server/disk-walk-child.js'), tree, String(since)], { encoding: 'utf8', timeout: 30000 });
    const w = (() => { try { return JSON.parse(ch.stdout); } catch { return null; } })() || { byTop: {} }, tops = Object.keys(w.byTop || {}).sort();
    ok(ch.status === 0 && w.entries === 30 + 10 + 5 && tops.join() === [path.join(tree, 'tmp'), path.join(tree, 'var')].join() && w.bytes > 0 && w.other === 0 && w.unread === 0 && w.seen === 20 + 2 + 30 + 10 + 5,
      'the walk child (<root> <since>) counts what was written since the stamp (40 files, the 5 folders made after it) and nothing of the older part; by top folder; one JSON line', { status: ch.status, ...w, byTop: tops, err: String(ch.stderr).slice(0, 200) });
    let threw = null; try { require(path.join(ROOT, 'src/server/disk-walk-child.js')); } catch (e) { threw = String((e && e.message) || e); }
    ok(/runs only as its own process/.test(String(threw)), 'the walk child throws when another process requires it (never the hub\'s)', threw);
    ok(W.walkRoot === undefined && /const WALKER = path\.join\(__dirname, 'disk-walk-child\.js'\);/.test(fs.readFileSync(path.join(ROOT, 'src/server/disk-pressure-watch.js'), 'utf8')), 'the watch holds no walk of its own: it starts the child by its path');
  }

  console.log('⑦ M1 THE EPISODE IS THE STORE\'s (主开发 r10492): every way the watch starts × what it finds in the store — the For-you store itself, over a scratch folder');
  {
    const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
    const LIM = String(20 * G), T0 = Date.UTC(2026, 11, 9, 4, 0, 0), stores = [];
    const storeAt = (tag) => { const d = path.join(SCR, 'store-' + tag); fs.mkdirSync(d, { recursive: true }); const s = new UserTodoManager({ dataDir: d, now: () => T0 }); stores.push(s); return s; };
    // ONE START: a new watch over the store (a fresh pod, a hub restart, a rebuilt pod, a changed or removed limit); `pcts` its walks
    const start = async (store, { limit = LIM, pcts = [], used = null, mod = W }) => {
      const seq = pcts.map((p) => (p === null ? { ok: false, why: 'no answer in 120 s', ms: 120000 } : { ok: true, bytes: used === null ? p / 100 * Number(limit) : used, byTop: { '/tmp': 1 * G }, ms: 600 }));
      let t = T0; const w = mod.create({ env: limit ? { VIBESPACE_DISK_LIMIT: limit } : {}, getUserTodos: () => store, log: logStub(), walk: () => Promise.resolve(seq.shift()), startMs: () => T0 - 3600000, now: () => (t += 60000) });
      for (let i = 0; i < pcts.length; i++) await w.tick();
      if (!limit) w.settle(); w.stop(); return w;
    };
    const disk = (store) => store._state.items.filter((i) => i.sessionKey === W.INBOX_KEY);
    const openOnes = (store) => disk(store).filter((i) => i.status === 'open');
    // FRESH POD × NOTHING: the episode opens ONE item, by its own key
    const s1 = storeAt('fresh'); await start(s1, { pcts: [75] });
    ok(openOnes(s1).length === 1 && openOnes(s1)[0].itemKey === DP.ITEM_KEY && /: 75% used/.test(openOnes(s1)[0].text), 'fresh pod × nothing: ONE item opens, filed by its own key', disk(s1).map((i) => [i.itemKey, i.status, i.text]));
    // HUB RESTART × AN OPEN ITEM, at a higher figure: no second item — the one item is adopted and its figure redrawn. RED: filed with no key
    const s2 = storeAt('restart'); await start(s2, { pcts: [72] }); await start(s2, { pcts: [78] });
    ok(disk(s2).length === 1 && openOnes(s2).length === 1 && /: 78% used/.test(openOnes(s2)[0].text), 'hub restart × an open item at 72 %, the next start reads 78 %: NO second item — the one item adopted, its figure redrawn', disk(s2).map((i) => [i.status, i.text]));
    const nokey = copyOf('nokey', { 'src/server/disk-pressure-watch.js': [["todos.add(INBOX_KEY, { itemKey: key, origin: 'server',", "todos.add(INBOX_KEY, { origin: 'server',"]] });
    const s2r = storeAt('restart-red'); await start(s2r, { pcts: [72], mod: nokey.W }); await start(s2r, { pcts: [78], mod: nokey.W });
    ok(openOnes(s2r).length === 2, 'RED (filed by its words, no key, in a copy): the restart files a SECOND item beside the first, which nothing resolves (the law above bites)', disk(s2r).map((i) => [i.status, i.text]));
    // REBUILT POD (the eviction itself, an update) × AN OPEN ITEM: the new layer reads 3 % — the first READ walk resolves it (a walk
    // not read before it resolves nothing). RED: a copy that looks nothing up at its start
    const s3 = storeAt('rebuilt'); await start(s3, { pcts: [75] });
    const w3 = W.create({ env: { VIBESPACE_DISK_LIMIT: LIM }, getUserTodos: () => s3, log: logStub(), walk: ((q) => () => Promise.resolve(q.shift()))([{ ok: false, why: 'no answer in 120 s', ms: 120000 }, { ok: true, bytes: 0.03 * 20 * G, byTop: {}, ms: 600 }]), startMs: () => T0, now: () => T0 + 1 });
    await w3.tick(); const afterBlind = openOnes(s3).length; await w3.tick(); w3.stop();
    ok(afterBlind === 1 && openOnes(s3).length === 0 && disk(s3)[0].status === 'done' && disk(s3)[0].resolvedBy === 'agent', 'rebuilt pod × an open item, the new layer at 3 %: a walk NOT read resolves nothing; the first READ walk resolves the item', { afterBlind, items: disk(s3).map((i) => [i.status, i.resolvedBy]) });
    const blindStart = copyOf('noadopt', { 'src/server/disk-pressure-watch.js': [["    const it = store === 'answers' ? found(DP.ITEM_KEY) : null;", '    const it = null;']] });
    const s3r = storeAt('rebuilt-red'); await start(s3r, { pcts: [75] }); await start(s3r, { pcts: [3], mod: blindStart.W });
    ok(openOnes(s3r).length === 1 && /: 75% used/.test(openOnes(s3r)[0].text), 'RED (no look at the store at the start, in a copy): the rebuilt pod at 3 % leaves «75 % used … resolves itself below 60 %» open for good (the law above bites)');
    // LIMIT CHANGED (a rebuilt pod with a raised limit) × AN OPEN ITEM: 15 GB of the new 40 GB is under the off line — resolved
    const s4 = storeAt('limit-changed'); await start(s4, { pcts: [75] }); await start(s4, { limit: String(40 * G), pcts: [0], used: 15 * G });
    ok(openOnes(s4).length === 0 && disk(s4)[0].status === 'done', 'limit changed × an open item: 15 GB of a raised 40 GB limit reads 37.5 % — the item resolves', disk(s4).map((i) => [i.status, i.text]));
    // LIMIT REMOVED × AN OPEN ITEM: the dormant watch resolves the leftover ONCE, in true words. RED: a dormant watch that looks at nothing
    const s5 = storeAt('limit-removed'); await start(s5, { pcts: [75] }); await start(s5, { limit: null });
    ok(openOnes(s5).length === 0 && disk(s5)[0].status === 'done' && disk(s5)[0].text === 'VibeSpace no longer watches the disk outside the home: no limit is handed to this instance', 'limit removed × an open item: the dormant watch walks nothing and resolves the leftover in true words', disk(s5).map((i) => [i.status, i.text]));
    const deaf = copyOf('dormant-deaf', { 'src/server/disk-pressure-watch.js': [['for (const key of [DP.ITEM_KEY]) if (endItem(found(key), DP.leftoverWords())) n++;', '']] });
    const s5r = storeAt('limit-removed-red'); await start(s5r, { pcts: [75] }); await start(s5r, { limit: null, mod: deaf.W });
    ok(openOnes(s5r).length === 1, 'RED (a dormant watch that resolves no leftover, in a copy): the item stays open, saying a figure nobody reads (the law above bites)');
    // LIMIT REMOVED × A DISMISSED ITEM: left as its person left it (not redrawn, not reopened) and marked ended by the watch, so no
    // later start takes it for a live episode
    const s5d = storeAt('limit-removed-dismissed'); await start(s5d, { pcts: [75] }); s5d.setStatus(disk(s5d)[0].id, 'dismissed', 'user'); await start(s5d, { limit: null });
    ok(openOnes(s5d).length === 0 && disk(s5d)[0].status === 'done' && disk(s5d)[0].resolvedBy === 'agent' && /: 75% used/.test(disk(s5d)[0].text), 'limit removed × a dismissed item: not reopened, not redrawn — marked ended by the watch', disk(s5d).map((i) => [i.status, i.resolvedBy, i.text]));
    // HUB RESTART × A DISMISSED ITEM, the figure still over the off line: the episode goes on and the item is NEVER opened again inside
    // it. RED: a start verdict blind to its person's hand
    const s6 = storeAt('dismissed'); await start(s6, { pcts: [75] }); s6.setStatus(disk(s6)[0].id, 'dismissed', 'user'); const w6 = await start(s6, { pcts: [80, 90] });
    ok(openOnes(s6).length === 0 && disk(s6)[0].status === 'dismissed' && w6.state().ep === 'on', 'hub restart × an item its person dismissed, the figure at 80 then 90 %: the episode goes on, the item is never opened again inside it', disk(s6).map((i) => [i.status, i.text]));
    const deafToPerson = copyOf('person-blind', { 'src/disk-pressure.js': [["    if (mark && mark.fact === fact && (cover === fact || thisCall)) cover = fact;", '    if (false) cover = fact;']] });
    const s6r = storeAt('dismissed-red'); await start(s6r, { pcts: [75] }); s6r.setStatus(disk(s6r)[0].id, 'dismissed', 'user'); await start(s6r, { pcts: [80], mod: deafToPerson.W });
    ok(openOnes(s6r).length === 1, 'RED (the start blind to its person\'s dismissal, in a copy): the dismissed item is opened again inside its own episode (the law above bites)');
    // REBUILT POD × A DISMISSED ITEM under the off line: its episode is over (ended by the watch); the next crossing opens it again
    const s7 = storeAt('dismissed-over'); await start(s7, { pcts: [75] }); s7.setStatus(disk(s7)[0].id, 'dismissed', 'user'); await start(s7, { pcts: [20] });
    const endedBy = disk(s7)[0].resolvedBy; await start(s7, { pcts: [76] });
    ok(endedBy === 'agent' && openOnes(s7).length === 1 && disk(s7).length === 1 && /: 76% used/.test(openOnes(s7)[0].text), 'rebuilt pod × a dismissed item under the off line: its episode ends; the next crossing is a new episode — the same one item opens again', { endedBy, items: disk(s7).map((i) => [i.status, i.text]) });
    for (const s of stores) s.stop();
  }

  console.log('⑧ R1 WHAT THE WALK COULD NOT READ IS SAID — the child over planted things (a link, a hard link, another file system, an unreadable folder, a name that is not UTF-8)');
  {
    const tree = path.join(SCR, 'planted'), out = path.join(SCR, 'outside');
    fs.mkdirSync(path.join(tree, 'var'), { recursive: true }); fs.mkdirSync(path.join(tree, 'root', 'cache'), { recursive: true }); fs.mkdirSync(path.join(tree, 'mnt', 'other'), { recursive: true }); fs.mkdirSync(out, { recursive: true });
    const since = Date.now() - 60000, kb = (n) => 'x'.repeat(n * 1024);
    fs.writeFileSync(path.join(out, 'big'), kb(512));   // a link's target, outside the tree: never counted through the link
    fs.writeFileSync(path.join(tree, 'var', 'a'), kb(64)); fs.linkSync(path.join(tree, 'var', 'a'), path.join(tree, 'var', 'b'));   // a hard link: counted once a NAME
    fs.symlinkSync(path.join(out, 'big'), path.join(tree, 'var', 'link'));
    fs.writeFileSync(path.join(tree, 'root', 'cache', 'pip'), kb(256)); fs.writeFileSync(path.join(tree, 'mnt', 'other', 'f'), kb(128));
    fs.writeFileSync(Buffer.concat([Buffer.from(path.join(tree, 'var') + '/'), Buffer.from([0x6f, 0xff, 0xfe])]), kb(8));   // a name that is not UTF-8
    const asRoot = typeof process.getuid === 'function' && process.getuid() === 0;
    fs.chmodSync(path.join(tree, 'root'), 0o000);
    let ch;
    try { ch = spawnSync(process.execPath, [path.join(ROOT, 'src/server/disk-walk-child.js'), tree, String(since), '--test-other-dev', path.join(tree, 'mnt', 'other')], { encoding: 'utf8', timeout: 30000 }); }
    finally { fs.chmodSync(path.join(tree, 'root'), 0o755); }
    const w = (() => { try { return JSON.parse(ch.stdout); } catch { return {}; } })(), varB = (w.byTop || {})[path.join(tree, 'var')] || 0;
    ok(!asRoot && w.unread >= 1 && Array.isArray(w.unreadTops) && w.unreadTops[0][0] === path.join(tree, 'root') && !JSON.stringify(w.byTop).includes('pip'), 'R1: a folder the walk cannot read is COUNTED and its top folder NAMED — never a nought', { unread: w.unread, unreadTops: w.unreadTops, asRoot });
    ok(varB >= 2 * 64 * 1024 + 8 * 1024 && varB < 512 * 1024 && w.other === 1 && !Object.keys(w.byTop || {}).some((k) => k.startsWith(path.join(tree, 'mnt', 'other'))), 'the walk\'s claims, planted: a link is its own entry (its 512 KB target outside never counted), a hard link once a name (64 KB twice), another file system met and never entered, a name that is not UTF-8 read (its 8 KB in)', { varB, other: w.other, byTop: w.byTop });
    const wn = W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => todosStub(), log: logStub(), walk: () => Promise.resolve({ ok: true, bytes: 15 * G, byTop: { '/tmp': 14 * G }, unread: 3, unreadTops: [['/root', 3]], ms: 600 }), startMs: () => 1 });
    const st = todosStub(); const wn2 = W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => st, log: logStub(), walk: () => Promise.resolve({ ok: true, bytes: 15 * G, byTop: { '/tmp': 14 * G }, unread: 3, unreadTops: [['/root', 3]], ms: 600 }), startMs: () => 1 });
    await wn2.tick(); wn2.stop(); wn.stop();
    ok(st.items.length === 1 && st.items[0].detail.split('\n').includes('3 folders could not be read (/root) — the figure leaves them out.') && wn2.state().last.unread === 3, 'R1: the item and the reading say the folders not read, named — the figure leaves them out', st.items[0] && st.items[0].detail);
    const mute = copyOf('unread-mute', { 'src/disk-pressure.js': [['  if (un) { const names', '  if (false) { const names']] });
    ok(!/could not be read/.test(mute.DP.diskItem({ at: 60000, pct: 75, used: 15 * G, limit: 20 * G, unread: { count: 3, tops: ['/root'] } }).detail), 'RED (the folders not read left out of the item, in a copy): the item reads as if all was counted (the law above bites)');
    ok(/when VibeSpace cannot read it, it is listed as not read/.test(DP.recipeOf('/root')), 'the recipe for /root says the hub\'s user may not read it, and what then');
  }

  console.log('⑨ R2 A PERSON IS TOLD WHEN THE FIGURE CANNOT BE READ — the wait after a blind walk, the item\'s time, ONE item of its own key, the reply bounded by its shape');
  {
    ok(DP.nextWaitMs({ used: 15 * G, limit: 20 * G, lastWalkMs: 120000, read: false }) === DP.CADENCE.notReadMs && DP.CADENCE.notReadMs === 15 * 60000, '(a) a walk that gave no figure waits the named 15 min — never 100 × a walk that read nothing (a 120 s timeout was 200 min)');
    const slow = copyOf('blind-wait', { 'src/disk-pressure.js': [['  if (read === false) return CADENCE.notReadMs;', '  if (false) return CADENCE.notReadMs;']] });
    ok(slow.DP.nextWaitMs({ used: 15 * G, limit: 20 * G, lastWalkMs: 120000, read: false }) === 12000000, 'RED (the blind wait by 100 × the walk, in a copy): 200 min after one timeout (the law above bites)');
    const blindW = (why = 'no answer in 120 s') => ({ ok: false, why, ms: 120000 }), readW = (g) => ({ ok: true, bytes: g * G, byTop: { '/tmp': g * G }, ms: 600 });
    const runWatch = async (st, seq, mod = W, after = null) => { const q = seq.slice(); const w = mod.W ? mod.W : mod; const wd = w.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => st, log: logStub(), walk: () => Promise.resolve(q.shift()), startMs: () => 1, now: ((t) => () => (t += 60000))(Date.UTC(2026, 11, 9, 4, 0, 0)) }); const seen = []; for (let i = 0; i < seq.length; i++) { await wd.tick(); seen.push(after ? after(st) : null); } wd.stop(); return { wd, seen }; };
    // (b) + M1 (r10552): inside an open episode a walk with no figure adds «The walks after it could not be read» — and the FIRST walk that
    // reads takes it away, whatever the figure did (15.0 → 15.2 GB, under the redraw step). RED: a copy that keeps only the step rule
    const epOf = (st) => st.items.find((i) => i.itemKey === DP.ITEM_KEY) || { detail: '' }, saysBlind = (st) => /The walks after it could not be read/.test(epOf(st).detail);
    const sb = todosStub(), rb = await runWatch(sb, [readW(15), blindW(), readW(15.2)], W, (st) => ({ blind: saysBlind(st), lines: epOf(st).detail.split('\n') }));
    ok(rb.seen[1].blind && rb.seen[1].lines.includes('The figure was read at 2026-12-09T04:01:00.000Z.') && rb.seen[1].lines.includes('The walks after it could not be read (no answer in 120 s).') && !rb.seen[2].blind && sb.items.length === 1, '(b) inside an open episode the item says its figure\'s time and that the walks after it were not read; M1: the first walk that READS takes the sentence away (a 1-point move, under the redraw step)', rb.seen.map((x) => x && x.blind));
    const stale = copyOf('blind-stays', { 'src/disk-pressure.js': [['mark.lastRead !== read ||', '(!read && mark.lastRead !== read) ||']] });
    const sbr = todosStub(), rbr = await runWatch(sbr, [readW(15), blindW(), readW(15.2)], stale, (st) => saysBlind(st));
    ok(rbr.seen[2] === true, 'RED (only the step rule, in a copy): after the walk that read, the item still says the walks after its figure could not be read (the law above bites)');
    // (c) ONE item of its own key for a blind watch with no episode — after NOT_READ_TELL blind walks in a row, never a second; resolved by
    // READ_RUN_RESOLVE walks in a row that read, never by one
    const unOf = (st) => st.items.filter((i) => i.itemKey === DP.ITEM_KEY), unSay = (st) => unOf(st).map((i) => i.status).join(','), firstLine = (st) => ((unOf(st)[0] || {}).detail || '').split('\n')[0];
    const sc = todosStub(), rc = await runWatch(sc, [blindW(), blindW(), blindW(), blindW(), readW(2), readW(2)], W, (st) => [unSay(st), firstLine(st)]);
    const un = unOf(sc);
    ok(JSON.stringify(rc.seen.map((x) => x[0])) === JSON.stringify(['', '', 'open', 'open', 'open', 'done']) && un.length === 1 && rc.seen[2][1] === '3 walks in a row gave no figure (no answer in 120 s).' && un[0].resolvedBy === 'agent', '(c) three blind walks in a row tell the person by THE ONE item (r10579: its words what is known now); a fourth files nothing more; ONE walk that reads does not end it (its words then the figure), TWO in a row do', rc.seen);
    // (c) IT DOES NOT FLAP: a cold layer that reads once in four — the item filed once, never resolved and filed anew
    const sf = todosStub(), rf = await runWatch(sf, [blindW(), blindW(), blindW(), readW(2), blindW(), blindW(), blindW(), readW(2), blindW()], W, unSay);
    ok(unOf(sf).length === 1 && rf.seen.slice(2).every((s) => s === 'open') && sf.statuses.length === 0, '(c) it does not flap: a walk that reads once in four leaves the one item open — never resolved, never filed anew', rf.seen);
    // ONE ITEM FOR ONE FACT: inside an open episode, blind walks file no blind item — the episode's item already says it
    const se = todosStub(); await runWatch(se, [readW(15), blindW(), blindW(), blindW(), blindW()]);
    ok(se.items.length === 1 && /^The disk outside the home cannot be read now — the last reading: 75% at /.test(se.items[0].text), 'ONE item: four blind walks inside an open episode — at the named run its VISIBLE line says the figure cannot be read now, the last reading with its time (r10603 law 2); nothing beside it', se.items.map((i) => i.text));
    const mute = copyOf('blind-mute', { 'src/disk-pressure.js': [["function factOf(ep, blindOn, run) { return run >= NOT_READ_TELL ? 'blind' : ep === 'on' ? 'figure' : blindOn ? 'blind' : null; }", "function factOf(ep, blindOn, run) { return ep === 'on' ? 'figure' : null; }"]] });
    const sr = todosStub(); await runWatch(sr, [blindW(), blindW(), blindW(), blindW()], mute);
    ok(sr.items.length === 0, 'RED (the blind fact not a call of its own, in a copy): four walks with no figure and nobody told (the law above bites)');
    // r10830 T1 — THE WATCH's OWN REFILE ROAD, over a store: not read three walks, then a read over the upper limit — ONE item, open, its
    // line the figure's (the blind item ENDED, the figure's filed in its place); and with the store refusing that end ONCE, the blind line
    // stands at that walk (never redrawn into the figure) and the next walk refiles. RED: the watch without its stop at a refused end
    const refuseOnce = (st) => { let armed = false; const s0 = st.setStatus; st.arm = () => { armed = true; }; st.setStatus = (id, s, by) => { if (armed) { armed = false; throw new Error('a made-up refusal of the store'); } return s0(id, s, by); }; return st; };
    const headOf = (st) => { const x = unOf(st)[0]; return (x && x.i18n && x.i18n.text && x.i18n.text.key) || ''; };
    const BLIND_HEAD = /cannot be read now|readings have been failing/, FIG_HEAD_RE = /used at \{at\}/;
    const rfl = todosStub(); await runWatch(rfl, [blindW(), blindW(), blindW(), readW(16)]);
    ok(unOf(rfl).length === 1 && unOf(rfl)[0].status === 'open' && FIG_HEAD_RE.test(headOf(rfl)) && /: 80% used at /.test(unOf(rfl)[0].text) && rfl.statuses.some(([, s]) => s === 'done'),
      'r10830 T1: the watch\'s own refile road — three walks not read, then a read over the upper limit: ONE item, open, the figure\'s line (the blind item ended, the figure\'s filed in its place)', { items: unOf(rfl).map((i) => [i.status, String(i.text).slice(0, 60)]), statuses: rfl.statuses });
    let k1 = 0; const rs = refuseOnce(todosStub());
    const rr = await runWatch(rs, [blindW(), blindW(), blindW(), readW(16), readW(16)], W, (st) => { if (++k1 === 3) st.arm(); return headOf(st); });
    ok(BLIND_HEAD.test(rr.seen[3] || '') && FIG_HEAD_RE.test(rr.seen[4] || '') && unOf(rs).length === 1 && unOf(rs)[0].status === 'open',
      'T1 with the store refusing that end once: the blind line stands at that walk (never redrawn into the figure), the next walk ends it and files the figure\'s', rr.seen);
    const noStop = copyOf('refile-no-stop', { 'src/server/disk-pressure-watch.js': [["if (!ended && r.d.act === 'refile') break; }", '}']] });
    let k2 = 0; const rs2 = refuseOnce(todosStub());
    const rr2 = await runWatch(rs2, [blindW(), blindW(), blindW(), readW(16), readW(16)], noStop, (st) => { if (++k2 === 3) st.arm(); return headOf(st); });
    ok(FIG_HEAD_RE.test(rr2.seen[3] || ''), 'RED (the watch without its stop at a refused end, in a copy): at that walk the blind item is redrawn into the figure\'s line, never ended (the law above bites)', rr2.seen);
    // r10830 T3 — AN OPEN ITEM WITH NO MARK (one an older tip drew): the fact its line says is not known — ended and filed anew, never redrawn
    const nm = DP.diskAct(DP.DISK_START, DP.MEM_START, { ok: true, used: 0.8 * 20 * G, limit: 20 * G, at: Date.UTC(2026, 11, 9, 5, 0, 0) }, { store: 'answers', item: 'open', mark: null });
    ok(nm.ops.map((o) => o.op).join() === 'end,file' && nm.ops[1].fact === 'figure', 'r10830 T3: an open item with no mark, a read over the line: ended, and the figure\'s filed — the law total', nm.ops.map((o) => [o.op, o.fact]));
    // (d) THE REPLY BOUNDED BY ITS SHAPE: 100 files written straight into the root — the largest 64 kept, the rest summed under one name
    const flat = path.join(SCR, 'flat'); fs.mkdirSync(flat, { recursive: true }); const since = Date.now() - 60000;
    for (let i = 0; i < 100; i++) fs.writeFileSync(path.join(flat, `f${String(i).padStart(3, '0')}`), 'x'.repeat(4096 * (1 + (i % 5))));
    const ch = spawnSync(process.execPath, [path.join(ROOT, 'src/server/disk-walk-child.js'), flat, String(since)], { encoding: 'utf8', timeout: 30000 });
    const fw = (() => { try { return JSON.parse(ch.stdout); } catch { return {}; } })(), keys = Object.keys(fw.byTop || {}), sum = keys.reduce((s, k) => s + fw.byTop[k], 0);
    ok(keys.length === 65 && keys.includes('(the other top-level entries)') && sum === fw.bytes && ch.stdout.length < 16384, '(d) the reply is bounded by its shape: the 64 largest top entries kept, the rest summed under one name — the total unchanged', { keys: keys.length, sum, bytes: fw.bytes, len: ch.stdout.length });
  }

  console.log('⑩ R3 the item\'s figure true when read · R4 a failed filing tried again · an item its person dismissed stays so inside its episode · ONE walk in flight');
  {
    const mk = (st, pcts, mod = W) => { const q = pcts.map((p) => ({ ok: true, bytes: p / 100 * 20 * G, byTop: {}, ms: 600 })); return mod.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => st, log: logStub(), walk: () => Promise.resolve(q.shift()), startMs: () => 1 }); };
    const s3 = todosStub(), w3 = mk(s3, [72, 78, 80]); await w3.tick(); await w3.tick(); const at78 = s3.items[0].text; await w3.tick(); w3.stop();
    ok(s3.items.length === 1 && /: 78% used/.test(at78) && /: 78% used/.test(s3.items[0].text), 'R3: the one item is redrawn when the figure moves 5 points (72 → 78 %), not for less (80 %)', s3.items.map((i) => i.text));
    const still = copyOf('no-redraw', { 'src/disk-pressure.js': [[" || (read && w.visible !== 'cannot' && moved)) act = 'redraw';", ") act = 'redraw';"]] });
    const s3r = todosStub(), w3r = mk(s3r, [72, 95], still.W); await w3r.tick(); await w3r.tick(); w3r.stop();
    ok(/: 72% used/.test(s3r.items[0].text), 'RED (the figure of the opening walk kept, in a copy): at 95 % the item still says «is 72 % used» (the law above bites)');
    const s4 = todosStub({ failAdds: 1 }), w4 = mk(s4, [75, 76]); await w4.tick(); const after1 = s4.items.length; await w4.tick(); w4.stop();
    ok(after1 === 0 && s4.items.length === 1 && s4.items[0].status === 'open', 'R4: a filing refused (the list held unread) is tried again at the next walk while the episode is on', { after1, n: s4.items.length });
    const once = copyOf('no-retry', { 'src/disk-pressure.js': [['return ok && fact ? { ...s, cover: fact } : s; }', 'return { ...s, cover: fact }; }']] });
    const s4r = todosStub({ failAdds: 1 }), w4r = mk(s4r, [75, 76, 77], once.W); for (let i = 0; i < 3; i++) await w4r.tick(); w4r.stop();
    ok(s4r.items.length === 0, 'RED (no second try, in a copy): one refused filing leaves the whole episode untold (the law above bites)');
    const s5 = todosStub(), w5 = mk(s5, [75, 85, 95]); await w5.tick(); s5.setStatus('i1', 'dismissed', 'user'); await w5.tick(); await w5.tick(); w5.stop();
    ok(s5.items.length === 1 && s5.items[0].status === 'dismissed' && /: 75% used/.test(s5.items[0].text), 'an item its person dismissed is never opened again (nor redrawn) inside its episode', s5.items.map((i) => [i.status, i.text]));
    let calls = 0, done; const gate = new Promise((z) => { done = z; });
    const w6 = W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => todosStub(), log: logStub(), walk: () => { calls++; return gate; }, startMs: () => 1 });
    const a = w6.tick(), b = w6.tick(); done({ ok: true, bytes: G, byTop: {}, ms: 1 }); await a; await b; w6.stop();
    ok(calls === 1 && a === b, 'ONE walk in flight: two ticks at once ask one walk and share its answer', { calls });
  }

  console.log('⑪ the child road: every way a walk gives no figure, and the niced-only retry');
  {
    const road = async (answers) => { const asked = []; const walk = W.makeChildWalk((cmd, argv) => { asked.push(argv); const a = answers.shift(); return a instanceof Error ? Promise.reject(a) : Promise.resolve(a); }); const r1 = await walk('/', 1); return { r1, asked, walk }; };
    const whys = [];
    for (const a of [{ timedOut: true }, { overflow: true }, { code: 0, stdout: 'garbage' }, { code: 0, stdout: '{"byTop":{}}' }, { started: false, error: 'ENOENT' }, { code: 2 }, new Error('the starter is gone')]) whys.push((await road([a])).r1.why);
    ok(JSON.stringify(whys) === JSON.stringify(['no answer in 120 s', 'its answer passed 262144 bytes', 'its answer did not read', 'its answer held no figure', 'not started (ENOENT)', 'exit 2', 'the starter is gone']), 'a timeout, a reply too large, garbage, a reply with no figure, a refused start, an exit and a rejected ask: each a walk NOT read, by its own words', whys);
    const ni = await road([{ code: 127 }, { code: 0, stdout: '{"bytes":5,"byTop":{}}' }, { code: 0, stdout: '{"bytes":6,"byTop":{}}' }]); const r2 = await ni.walk('/', 1);
    ok(ni.r1.ok === true && ni.r1.bytes === 5 && ni.asked[0].includes('ionice') && !ni.asked[1].includes('ionice') && !ni.asked[2].includes('ionice') && r2.bytes === 6 && ni.asked[1][0] === '-n' && ni.asked[1][1] === '19', 'no ionice on the machine (127): the same walk niced only, and every later walk too', ni.asked.map((a) => a.slice(0, 4).join(' ')));
  }

  console.log('⑫ the small ones: the recipes say only what is true everywhere; every word a person reads in zh and ja');
  {
    ok(/what a running conversation or program still uses must stay/.test(DP.recipeOf('/tmp')) && DP.recipeOf('/usr') === 'programs installed after the image was built' && DP.recipeOf('/var/tmp') === null, 'the recipes: the temp folder says what a running conversation or program uses must stay; the system folders claim no boot script; no branch that can never match');
    const dict = (m) => (m && m.default) || m, flat = (d) => (d && typeof d === 'object' && !Array.isArray(d) ? (d.strings || d) : {});
    const zh = flat(dict(require(path.join(ROOT, 'src/lib/i18n-zh.js')))), ja = flat(dict(require(path.join(ROOT, 'src/lib/i18n-ja.js'))));
    const its = [DP.diskItem({ pct: 75, used: 15 * G, limit: 20 * G, folders: ['/tmp', '/usr', '/var', '/root'].map((p) => ({ path: p, bytes: G })), at: 1, unread: { count: 2, tops: ['/root'] }, notRead: { why: 'x' } }), DP.unreadItem({ why: 'x', last: { used: G, limit: 20 * G, at: 1 } }), DP.unreadItem({ why: 'x', last: { used: G, limit: 20 * G, at: 1 }, read: true }), DP.unreadItem({ why: 'x' }), DP.leftoverWords()];
    its.push(DP.diskItem({ at: 60000, pct: 75, used: 15 * G, limit: 20 * G, folders: [{ path: DP.REST_TOP, bytes: G }], notRead: { why: 'exit 2' } }));
    const whys = ['no answer in 120 s', 'its answer passed 262144 bytes', 'not started (ENOENT)', 'ended by SIGKILL', 'exit 2', 'no answer', 'the starter gave no answer', 'ended with no exit code', 'its answer held no figure', 'its answer did not read', 'something else'];
    const nested = (r) => Object.values(r.params || {}).filter((v) => v && typeof v === 'object' && v.key).map((v) => v.key);
    const keys = [...new Set(its.flatMap((it) => [it.i18n.text.key, ...it.i18n.detail.flatMap((r) => [r.key, ...nested(r)])]).concat(['Storage'], whys.map((w) => DP.reasonWords(w).key)))];
    const miss = keys.filter((k) => !(k in zh) || !(k in ja));
    ok(keys.length >= 30 && miss.length === 0 && new Set(whys.map((w) => DP.reasonWords(w).key)).size === whys.length && DP.reasonWords('no answer in 120 s').params.s === 120, 'every word a person reads — the head «Storage», the line key, the sum row (r10552), the folders not read, the times, the blind item, the leftover, and each reason a walk gives no figure, its own key — has zh and ja', miss);
  }

  console.log('⑬ THE WALK (主开发 r10552, r10579, r10603): one pure walk; every state reached from every start, the laws judged on what is shown');
  {
    // r10603 THE PROOF — THE WALK HAS NO LENGTH. The whole walk is pure (DP.diskAct: the step, the words, the ops); the leg runs it over
    // a model of the For-you store's identity and KEEPS ITS OWN ACCOUNT of the history the laws speak of (the truth by construction —
    // never read back from the step). From every start it reaches every (step state, words' material, store, account) it can, under
    // every event, until a round reaches nothing new; the laws are judged on WHAT IS SHOWN: the stored item's visible line, its last
    // line, its status, who ended it and the fact it stood for then. A store held, a filing refused and an end refused ride ON the walk
    // they touch (a walk event's variant), so no pending flag widens the states. THE TWO UNBOUNDED VALUES: the step's onAt and blindAt (times)
    // — every event is one tick of the walk's own clock, and the key holds each only by its order against the item's end time (the step
    // compares nothing else: a later end is after it, a later turn-on or spell after the end). Bounds: run ≤ 3, readRun ≤ 2, the figures 20 / 65 / 80 %,
    // a cleared item leaves the model (the store keeps no trace of it). The limit changed between two starts: its own leg below (law 3).
    const N = DP.NOT_READ_TELL, R = DP.READ_RUN_RESOLVE, LIM = 20 * G, PCT = { under: 20, between: 65, over: 80 }, MIN = 60000;
    const WALKS = ['under', 'between', 'over', 'blind'], MODS = ['', 'held', 'failAdd', 'refuse'];
    const EVENTS = [...WALKS.flatMap((w) => MODS.map((m) => (m ? `${w}/${m}` : w))), 'end', 'clear', 'restart'];
    // r10684 THE JUDGE ON ITS OWN FEET — the LEG's OWN TABLE of what a shown line says (its headline key → the fact), never the product's
    // mark, cover or an op's label; the last lines by their words
    const FIG_HEAD = 'The disk outside the home: {pct}% used at {at} — about {used} of the {limit} GB its cluster allows this instance';
    const CANNOT_HEADS = ['The disk outside the home cannot be read now — the last reading: {pct}% at {at}', "The disk outside the home cannot be read now — how close this instance is to its cluster's limit is not known"];
    const FAILING_HEAD = 'The disk outside the home: its readings have been failing — the latest: {pct}% at {at}';
    const SAYS = Object.fromEntries([[FIG_HEAD, 'figure'], ...CANNOT_HEADS.map((k) => [k, 'blind']), [FAILING_HEAD, 'blind']]);
    const BLIND_LAST = 'VibeSpace removes nothing here. This item goes away once {n} walks in a row read the disk — sooner when a walk reads it while its figure is past the warning line (on at {on}%, off below {off}%), and an item about that figure takes its place.';
    const FIG_LAST = 'VibeSpace removes nothing here. This item resolves itself when the figure falls below {off}%.';
    const lastKey = (w) => { const rows = (w.i18n && w.i18n.detail) || []; return (rows[rows.length - 1] || {}).key; };
    const atW = (ms) => `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC`;   // the leg's own spelling of a minute
    const drawnOf = (w) => { const h = (w.i18n && w.i18n.text) || {}, pr = h.params || {}; return { head: h.key, pct: Number.isFinite(pr.pct) ? pr.pct : null, at: pr.at || null }; };
    const MARK75 = { fact: 'figure', visible: 'figure', call: 'figure', lastRead: true, pct: 75, used: 15 * G, limit: LIM, at: 0 };
    const SHOWN75 = { head: FIG_HEAD, pct: 75, atMs: 0, last: FIG_LAST, mark: MARK75, filedFor: 'figure', seen: false };   // an earlier life filed it for the figure, read at minute 0
    const START = {
      'a fresh pod': () => ({ item: null, acc: {} }),
      'a hub restart over an open item': () => ({ item: { status: 'open', by: null, ...SHOWN75 }, acc: { figureOver: true, lastRead: { pct: 75, at: 0 } } }),
      'a hub restart over an item its person dismissed': () => ({ item: { status: 'dismissed', by: 'user', ...SHOWN75, endedAt: 0 }, acc: { figureOver: true, lastRead: { pct: 75, at: 0 }, cover: { fact: 'figure', by: 'end', gone: false, lost: false } } }),
      'a store held at the start': () => ({ item: null, acc: {}, heldStart: true }),
    };
    const fresh = (s) => ({ clock: 0, state: DP.DISK_START, mem: DP.MEM_START, item: s.item, heldStart: !!s.heldStart,
      acc: { blindRun: 0, readRun: 0, blindSpell: false, figureOver: false, lastRead: null, cover: null, epUnknown: false, ...s.acc } });
    const clone = (n) => ({ clock: n.clock + 1, state: n.state, mem: n.mem, item: n.item && { ...n.item }, heldStart: n.heldStart, acc: { ...n.acc, lastRead: n.acc.lastRead && { ...n.acc.lastRead }, cover: n.acc.cover && { ...n.acc.cover } } });
    const cls = (pct) => (pct == null ? null : pct >= DP.DISK_ON_PCT ? 'o' : pct >= DP.DISK_OFF_PCT ? 'b' : 'u');
    // THE TIMES BY THEIR ORDER: each event is one minute of the walk's own clock; every time a node holds (the step's onAt and blindAt,
    // the words' last reading, the item's mark, its end, the figure it shows, the leg's last true reading) is keyed by its RANK among
    // them — the step and the laws compare times only with each other (≥, =) and every later event's time is later than all of them
    const keyOf = (n) => {
      const it = n.item, a = n.acc, ml = n.mem.last;
      const ranks = [...new Set([n.state.onAt, n.state.blindAt, ml && ml.at, it && it.mark && it.mark.at, it && it.endedAt, it && it.atMs, a.lastRead && a.lastRead.at].filter(Number.isFinite))].sort((x, y) => x - y);
      const rk = (v) => (Number.isFinite(v) ? ranks.indexOf(v) : null);
      return JSON.stringify([{ ...n.state, onAt: rk(n.state.onAt), blindAt: rk(n.state.blindAt) }, ml ? [cls((ml.used / ml.limit) * 100), rk(ml.at)] : null, !!n.mem.notRead,
        it && [it.status, it.by, it.head, it.pct, rk(it.atMs), it.last, it.filedFor, it.seen, !!it.walked, !!it.adopted, !!it.inClass, rk(it.endedAt), it.mark && [it.mark.fact, it.mark.visible, it.mark.call, it.mark.lastRead, cls(it.mark.pct), rk(it.mark.at)]],
        { ...a, lastRead: a.lastRead && [a.lastRead.pct, rk(a.lastRead.at)] }, n.heldStart]);
    };
    // one event on a copy of the node → { node, fails } — the laws judged after every walk the store answered, on what is SHOWN
    const step = (n0, ev, D = DP) => {
      const n = clone(n0), fails = [], a = n.acc, it = n.item, [e, mod] = ev.split('/'), T = n.clock * MIN;
      const calling = (f) => (f === 'figure' ? a.figureOver : a.blindSpell);   // the truth: does that fact call now
      const callsFor = (f) => calling(f) || (f === 'figure' && a.epUnknown);   // …or, in the named class, the next life takes the figure item as this episode's
      // the watch TAKES an item as its call when the fact its line says is THE fact calling (the blind run before the figure); in the
      // named class the next life cannot know that order — any calling fact its line says, or the figure, is taken
      const takes = (f) => calls() === f || (a.epUnknown && (f === 'figure' ? a.blindRun < N : calling(f)));   // (a figure item's episode carried: the blind run still comes first)
      const calls = () => (a.blindRun >= N ? 'blind' : a.figureOver ? 'figure' : a.blindSpell ? 'blind' : null);   // what calls for an item, by the leg's own truth
      const coverGone = () => { if (a.cover && !a.cover.gone && !calling(a.cover.fact)) a.cover.gone = true; };
      // the person ends or clears the item: it covers WHAT ITS LINE SAID (the leg's table) — a clear only when this life's watch saw it
      // (else the case named, not built: the store keeps no trace of a cleared item); an end made while the episode's end was never
      // shown by the store is the named class (lost)
      if (e === 'end') { if (it && it.status === 'open') { it.status = 'dismissed'; it.by = 'user'; it.endedAt = T; it.walked = false; it.adopted = false; const f = SAYS[it.head] || null; a.cover = { fact: f, by: 'end', gone: !calling(f), lost: f === 'figure' && a.epUnknown }; } return { node: n, fails }; }
      if (e === 'clear') {
        if (it) {
          // a clear covers the call when this life's watch had seen the item standing for it (an open one), or when its person's
          // end already covered this call (an ended one)
          const f = SAYS[it.head] || null, endCovers = !!(a.cover && a.cover.by === 'end' && a.cover.fact === f && (!a.cover.gone || a.cover.lost));
          const thisCall = it.status === 'open' ? it.seen : it.by === 'user' ? endCovers && (!!it.adopted || !!it.seen) : false;   // an ended one the watch never walked over in this life: the case named (no trace)
          a.cover = thisCall ? { fact: f, by: 'clear', gone: !calling(f), lost: a.epUnknown || !!it.inClass || !!(endCovers && a.cover.lost) } : (it.by === 'user' ? null : a.cover);   // inside the named class which call the watch took is not knowable: the clear is the class's own
          // NAMED, NOT BUILT: a clear the watch never saw takes with it the episode its item carried (the store keeps no trace): until a
          // read over or under a line the next walks read the episode from the figure alone (between the lines: off)
          if (!thisCall && !it.walked && f === 'figure' && a.figureOver) a.epUnknown = true;
          n.item = null;
        }
        return { node: n, fails };
      }
      if (e === 'restart') {
        n.state = DP.DISK_START; n.mem = DP.MEM_START; a.blindRun = 0; a.readRun = 0; a.blindSpell = false; n.heldStart = false;
        if (a.cover && a.cover.by === 'clear') a.cover = null;   // NAMED, NOT BUILT: the store keeps no trace of a cleared item
        // NAMED, NOT BUILT: the episode's end the store never SHOWED (read only by walks whose store was held, or its resolve or redraw
        // refused), then a restart — the store still shows an item standing for the figure: the next life cannot tell it from a live
        // episode (it keeps a person's dismissal of it, and judges between the lines by its fact). A blind spell never spans two lives.
        const showsFigure = !!(n.item && n.item.status !== 'done' && SAYS[n.item.head] === 'figure');
        if (a.figureOver !== showsFigure) a.epUnknown = true;   // and its twin: an episode on whose item the store never showed (held, refused) — the next life reads the episode from the figure alone
        if (a.cover && a.cover.gone && a.cover.fact === 'figure' && showsFigure && n.item.by === 'user') a.cover.lost = true;
        if (n.item) { n.item.seen = false; n.item.walked = false; n.item.adopted = false; n.item.inClass = false; }   // a new life has seen nothing yet
        coverGone();
        return { node: n, fails };
      }
      // a walk
      const read = e !== 'blind', held = mod === 'held' || n.heldStart; n.heldStart = false;
      a.blindRun = read ? 0 : Math.min(N, a.blindRun + 1); a.readRun = read ? Math.min(R, a.readRun + 1) : 0;
      if (!read && a.blindRun >= N) a.blindSpell = true; if (read && a.readRun >= R) a.blindSpell = false;
      if (e === 'over') a.figureOver = true; if (e === 'under') a.figureOver = false;
      if (e === 'over' || e === 'under') a.epUnknown = false;   // the step reads the episode from the figure itself, store or not
      if (read) a.lastRead = { pct: PCT[e], at: T };   // what the disk WAS at this walk — the leg's own truth
      coverGone();
      if (n.item && !callsFor(SAYS[n.item.head])) { n.item.seen = false; n.item.inClass = false; }   // the call its line says ended: what this life's watch saw of it is over
      const used = read ? (PCT[e] / 100) * LIM : null;
      const item = !it ? 'none' : it.status === 'open' ? 'open' : it.status === 'done' && it.by === 'agent' ? 'none' : 'ended';
      const view = held ? { store: 'held' } : { store: 'answers', item, mark: item !== 'none' ? it.mark : null, endedAt: item === 'ended' ? it.endedAt : null };
      const before = JSON.stringify(n.item), wasStatus = it && it.status, prev = it ? { ...it } : null;
      const r = D.diskAct(n.state, n.mem, read ? { ok: true, used, limit: LIM, at: T } : { ok: false, why: 'no answer in 120 s', at: T }, view);
      n.state = r.state; n.mem = { last: r.mem.last ? { used: r.mem.last.used, limit: r.mem.last.limit, at: r.mem.last.at, byTop: {}, unread: 0, unreadTops: [] } : null, notRead: r.mem.notRead ? { why: 'no answer in 120 s', at: 0 } : null };
      let refused = false, endRefused = false;
      for (const op of r.ops) {
        if (op.op === 'end') {
          if (mod === 'refuse') { refused = true; endRefused = true; continue; }
          if (n.item) { n.item.status = 'done'; n.item.by = 'agent'; }
          a.cover = null; n.state = D.diskEnded(n.state, true);
          continue;
        }
        if (op.op === 'file' && endRefused) continue;   // a refile's new item is filed only once the old one ENDED (the watch)
        if (mod === 'failAdd') { refused = true; n.state = D.diskFiled(n.state, false, op.fact); continue; }
        const dw = drawnOf(op.words), says = SAYS[dw.head] || null;
        // L5: A FIGURE SHOWN IS ONE THE LEG READ, WITH ITS TIME — the leg's own last true reading, or the figure this item showed before
        // (each checked when it was first shown); a figure without its time is a fault of its own
        let atMs = null;
        if (dw.pct !== null) {
          if (!dw.at) fails.push('L5 a shown figure carries its time');
          const src = [a.lastRead, prev && Number.isFinite(prev.atMs) && prev.pct !== null ? { pct: prev.pct, at: prev.atMs } : null].find((x) => x && Math.round(x.pct) === dw.pct && atW(x.at) === dw.at);
          if (!src) fails.push('L5 a figure shown is one the leg read, with its time'); else atMs = src.at;
        }
        const reopened = op.op === 'file' && !!(n.item && n.item.status !== 'open' && n.item.by === 'user');
        if ((reopened || (op.op === 'file' && !n.item && a.cover && a.cover.by === 'clear')) && a.cover && !a.cover.gone && !a.cover.lost && says === a.cover.fact) fails.push('L6 a person\'s end covers the line it was made on: an item opened again saying that fact');
        if (op.op === 'file') a.cover = reopened || !n.item || n.item.status === 'done' ? null : a.cover;   // the item is the watch's again
        const lk = lastKey(op.words);
        if (JUDGED) JUDGED.L4[a.epUnknown ? 1 : 0]++;
        if (!a.epUnknown && lk !== ((calls() || says) === 'blind' ? BLIND_LAST : FIG_LAST)) fails.push(`L4 the last line follows what calls (${calls() || 'nothing'})`);   // nothing calling: the item awaiting its resolve keeps its own fact's
        if (op.op === 'file') n.item = { status: 'open', by: null, head: dw.head, pct: dw.pct, atMs, last: lk, mark: op.words.facts.diskMark, filedFor: a.epUnknown ? says : calls(), seen: takes(says), inClass: a.epUnknown };   // in the named class the next life files by what it can know
        else if (n.item) Object.assign(n.item, { head: dw.head, pct: dw.pct, atMs, last: lk, mark: op.words.facts.diskMark }, takes(says) ? { seen: true, inClass: a.epUnknown } : {});   // a draw is the watch taking the item as its call only when its line says THE fact calling (r10830 T2b's draw covers nothing)
        n.state = D.diskFiled(n.state, true, op.covers === false ? null : op.fact);
      }
      if (held) { if (JSON.stringify(n.item) !== before || r.ops.length) fails.push('L7 nothing is touched while the store is held'); return { node: n, fails }; }
      if (n.item && n.item.status === 'open' && takes(SAYS[n.item.head])) { n.item.seen = true; n.item.inClass = a.epUnknown; }   // this life's watch saw it standing for THE fact calling (inside the named class: not knowably)
      if (n.item && n.item.by === 'user' && takes(SAYS[n.item.head])) { n.item.adopted = true; n.item.inClass = a.epUnknown; }   // …and took its person's end as that call's
      if (n.item) n.item.walked = true;   // a walk of this life the store answered found it standing
      const open = n.item && n.item.status === 'open' ? n.item : null;
      const kept = n.item && n.item.by === 'user' ? n.item : null;
      const exempt = (fact) => !!a.cover && a.cover.fact === fact && (!a.cover.gone || (a.cover.lost && (a.cover.by === 'clear' ? !n.item : !!kept && SAYS[kept.head] === fact)));
      // r10684 L9 — THE MUST's OWN LAW: an item's line says the fact the leg's own history says it was filed for, at every state
      if (JUDGED && n.item && n.item.status !== 'done') JUDGED.L9[a.epUnknown ? 1 : 0]++;
      if (n.item && n.item.status !== 'done' && !a.epUnknown && SAYS[n.item.head] !== n.item.filedFor) fails.push('L9 an item\'s line says the fact it was filed for, on every draw');
      if (!refused) {
        if (a.blindRun >= N && !exempt('blind') && !(open && CANNOT_HEADS.includes(open.head))) fails.push('P1 after the named run of walks that did not read, the line a person sees says the figure cannot be read now');
        if (e === 'over' && !exempt('figure') && !(open && SAYS[open.head] === 'figure')) fails.push('P2 over the line on a walk that read, an item saying the figure is open');
        if (read && open && CANNOT_HEADS.includes(open.head)) fails.push('L3 after a walk that read, no line says the figure cannot be read now');
        if (!read && open && open.head === FAILING_HEAD) fails.push('L10 the «failing» line is shown only after a walk that read');
        if (read && !a.figureOver && !a.blindSpell && !a.epUnknown && n.item && n.item.status !== 'done') fails.push('L8 a walk that read with nothing calling leaves no item standing (an open one resolved, one its person ended marked ended)');
      }
      const refiled = !!(prev && calls() && calls() !== SAYS[prev.head]) || a.epUnknown;   // r10830 T2a: by the leg's own truth — another fact calls than the one the shown line said (a refile, never a resolve); inside the named class not knowable
      if (!read && !refiled && wasStatus && wasStatus !== 'done' && n.item && n.item.status === 'done') fails.push('L2 never an item resolved on a walk that did not read');
      return { node: n, fails };
    };
    const CAP = 200000, LETTER = Object.fromEntries(EVENTS.map((e, i) => [e, String.fromCharCode(97 + i)]));
    const words = (s) => [...s].map((c) => EVENTS[c.charCodeAt(0) - 97]).join(' → ');
    let JUDGED = null;   // r10830 T2c: where the laws the named class may skip were judged, and where skipped
    const explore = (D = DP) => {
      JUDGED = { L4: [0, 0], L9: [0, 0] };
      const seen = new Set(), byLaw = new Map(); let rounds = 0, edges = 0, capped = false, frontier = [];
      for (const [name, mk] of Object.entries(START)) { const n = fresh(mk()); const k = keyOf(n); if (!seen.has(k)) { seen.add(k); frontier.push({ n, start: name, trace: '' }); } }
      while (frontier.length && !capped) {
        rounds++; const next = [];
        for (const { n, start, trace } of frontier) for (const e of EVENTS) {
          edges++; const { node, fails } = step(n, e, D), t = trace + LETTER[e];
          for (const f of fails) { const c = byLaw.get(f) || { traces: 0, first: `${start}: ${words(t)}` }; c.traces++; byLaw.set(f, c); }
          const k = keyOf(node); if (!seen.has(k)) { seen.add(k); next.push({ n: node, start, trace: t }); if (seen.size >= CAP) capped = true; }
        }
        frontier = next;
      }
      const judged = JUDGED; JUDGED = null;
      return { states: seen.size, rounds, edges, byLaw, capped, frontier: frontier.length, judged };
    };
    const runTrace = (start, events, D = DP) => { let n = fresh(START[start]()); const out = []; for (const e of events) { const r = step(n, e, D); out.push(...r.fails); n = r.node; } return out; };   // a named trace, through the same step
    const all = explore();
    console.log(`    the walk with no length: ${all.states} states reached from ${Object.keys(START).length} starts under ${EVENTS.length} events (${all.edges} steps judged), the last round reaching nothing new (${all.rounds} rounds) — its bound: ${CAP} states (it fails by name past it)`);
    ok(!all.capped, `the walk reached its fixpoint under the cap of ${CAP} states (${all.states} states, ${all.rounds} rounds, ${all.frontier} still to walk)`, { states: all.states, rounds: all.rounds, frontier: all.frontier });
    for (const [law, c] of all.byLaw) console.log(`    ✗ ${law} — ${c.traces} traces; the first: ${c.first}`);
    console.log(`    L4 judged at ${all.judged.L4[0]} draws, skipped at ${all.judged.L4[1]} inside the named class; L9 judged at ${all.judged.L9[0]} walks, skipped at ${all.judged.L9[1]}`);
    ok(all.judged.L4[0] > 0 && all.judged.L9[0] > 0, 'r10830 T2c: L4 and L9, which the named class may skip, were each judged somewhere (a law judged only where it cannot fail would be no reading)', all.judged);
    ok(all.byLaw.size === 0, `every state reached keeps every law — the positive first (P1 told, P2 open), then L2–L10 (${all.states} states)`, all.byLaw.size);
    // THE MUSTS AS NAMED TRACES, each green here and failing on its red copy (this tip's own code)
    const A = ['a fresh pod', ['blind', 'blind', 'blind', 'end', 'over']], B = ['a fresh pod', ['over', 'under', 'blind', 'blind', 'blind']];
    const M1 = ['a hub restart over an open item', ['blind', 'blind', 'blind']], M2 = ['a fresh pod', ['blind', 'blind', 'blind', 'over', 'blind', 'under', 'blind', 'blind', 'blind']];
    const MUST = ['a fresh pod', ['blind', 'blind', 'blind', 'under', 'end', 'blind', 'blind', 'blind']];   // r10684: the blind item, one read under (the spell not over), the person ends THAT line, three more not read
    ok([A, B, M1, M2, MUST].every((x) => runTrace(...x).length === 0), 'r10603 A (not read ×3, the person ends it, a read over the line: an item is open) and B (an episode over, then the walks cannot read: the line says so now), r10579 M1, M2, and r10684\'s must (not read ×3, a read under, the person ends the line shown, not read ×3) — each a named trace, green');
    const aRed = copyOf('a-red', { 'src/disk-pressure.js': [["    if (mark && mark.fact === fact && (cover === fact || thisCall)) cover = fact;", '    if (true) cover = fact;']] }).DP;
    ok(runTrace(...A, aRed).some((f) => f.startsWith('P2')), 'RED (this tip\'s A in a copy: a person\'s end covers every fact): the named trace fails P2 (the law above bites)', runTrace(...A, aRed));
    const bRed = copyOf('b-red', { 'src/disk-pressure.js': [["visible: f === 'blind' ? (read ? 'failing' : 'cannot') : 'figure'", "visible: f === 'blind' && !known ? 'cannot' : 'figure'"]] }).DP;
    ok(runTrace(...B, bRed).some((f) => f.startsWith('P1')) && runTrace(...M1, bRed).some((f) => f.startsWith('P1')), 'RED (B in a copy: the visible line keeps the old figure while the walks cannot read): the named traces fail P1 (the law above bites)', runTrace(...B, bRed));
    const mustRed = copyOf('must-red', { 'src/disk-pressure.js': [["visible: f === 'blind' ? (read ? 'failing' : 'cannot') : 'figure'", "visible: run >= NOT_READ_TELL || !(known || read) ? 'cannot' : 'figure'"]] }).DP;   // 999368798's rule: the line by the latest walk, not by the item's fact
    const mr = runTrace(...MUST, mustRed);
    ok(mr.some((f) => f.startsWith('L9')) && mr.some((f) => f.startsWith('P1')), 'RED (999368798 in a copy: the blind item redrawn as a plain figure line after one read): the must\'s trace fails L9 at that draw and P1 once the person ended it (the law above bites)', mr);
    // LAW 3 — A FIGURE SHOWN WAS MEASURED, with its own limit and time — over every reading a walk can hand in, under either limit, every
    // mark an item can carry (its own limit), every walk: what the words carry is this life's reading or the item's own mark, never a
    // share of one with the other limit; and the limit changed between two starts, then blind ×3: the last reading as it was measured
    const LIMS = [20 * G, 40 * G], readings = LIMS.flatMap((l) => [20, 65, 80].map((p) => ({ used: (p / 100) * l, limit: l, at: 7 * MIN })));
    let law3 = 0, law3bad = [];
    for (const lim of LIMS) for (const last of [null, ...readings]) for (const mk of [null, ...readings.map((x) => ({ ...MARK75, used: x.used, limit: x.limit, pct: (x.used / x.limit) * 100, at: 5 * MIN }))]) for (const wk of ['blind', 'under', 'over']) for (const st of [DP.DISK_START, { ...DP.DISK_START, ep: 'on' }, { ...DP.DISK_START, run: N - 1, blindOn: true }]) {
      const ans = wk === 'blind' ? { ok: false, why: 'x', at: 9 * MIN } : { ok: true, used: (PCT[wk] / 100) * lim, limit: lim, at: 9 * MIN };
      const r = DP.diskAct(st, { last, notRead: null }, ans, { store: 'answers', item: mk ? 'open' : 'none', mark: mk });
      // judged against what the LEG handed in (this walk's answer, the words' last reading, the item's mark) — never the product's memory:
      // the figure shown, its time, and the used and limit its detail names belong to ONE of them, as handed
      const handed = [ans.ok ? { used: ans.used, limit: ans.limit, at: ans.at } : null, last, mk].filter(Boolean), g1 = (b) => (b / G).toFixed(1);
      for (const op of r.ops) if (op.words) {
        law3++; const h = op.words.i18n.text.params || {}, det = op.words.detail || '';
        const src = Number.isFinite(h.pct) ? handed.find((x) => Math.round((x.used / x.limit) * 100) === h.pct && atW(x.at) === h.at) : null;
        const sizes = /about ([0-9.]+) of (?:the )?([0-9.]+) GB/.exec(`${op.words.text}\n${det}`);
        if (Number.isFinite(h.pct) && !(src && (!sizes || (sizes[1] === g1(src.used) && sizes[2] === g1(src.limit))))) law3bad.push({ lim, last, mk: mk && [mk.used, mk.limit], wk, shown: [h.pct, h.at, sizes && sizes.slice(1)] });
      }
    }
    // the limit changed between two starts: a new life under 40 GB, blind ×3 over the earlier start's item (15.0 of 20.0 GB) — its words
    // say the last reading as measured, never 15 GB of 40 or 75 % of 40 GB
    let lst = DP.DISK_START, lmem = DP.MEM_START, lw = null;
    for (let i = 0; i < N; i++) { const r = DP.diskAct(lst, lmem, { ok: false, why: 'x', at: 9 * MIN }, { store: 'answers', item: 'open', mark: MARK75 }); lst = r.state; lmem = r.mem; const wo = r.ops.find((o) => o.words); if (wo) lw = wo.words; }
    ok(law3 > 50 && law3bad.length === 0 && !!lw && /^The disk outside the home cannot be read now — the last reading: 75% at /.test(lw.text) && /about 15\.0 of 20\.0 GB/.test(lw.detail || ''), `law 3: ${law3} writings over every reading, mark and limit carry the figure as measured (its own limit); a start under a changed limit, blind ×3 over the earlier reading: «${lw && lw.text}»`, law3bad.slice(0, 3));
    // R1 ON THE WATCH: a store held at the start — the first read walk adopts nothing and resolves nothing; once it answers, the next does
    const held = todosStub(); held.items.push({ k: W.INBOX_KEY, sessionKey: W.INBOX_KEY, itemKey: DP.ITEM_KEY, id: 'old', status: 'open', text: 'The disk outside the home is 75% used — about 15.0 of the 20.0 GB its cluster allows this instance', detail: '' });
    let isHeld = true; held.isHeldUnread = () => isHeld;
    const q = [{ ok: true, bytes: 0.03 * 20 * G, byTop: {}, ms: 600 }, { ok: true, bytes: 0.03 * 20 * G, byTop: {}, ms: 600 }];
    const wh = W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => held, log: logStub(), walk: () => Promise.resolve(q.shift()), startMs: () => 1 });
    await wh.tick(); const whileHeld = [held.items[0].status, wh.state().ep]; isHeld = false; await wh.tick(); wh.stop();
    ok(whileHeld[0] === 'open' && whileHeld[1] === 'off' && held.items[0].status === 'done' && held.items[0].resolvedBy === 'agent', 'R1: a store held at the start — the first read walk (3 %) adopts and resolves nothing (the step only learns the episode is off); the first read walk against a store that answers resolves the leftover', { whileHeld, now: held.items[0].status });
    const dheld = todosStub(); dheld.items.push({ k: W.INBOX_KEY, sessionKey: W.INBOX_KEY, itemKey: DP.ITEM_KEY, id: 'old', status: 'open', text: 'x', detail: '' }); let dIsHeld = true; dheld.isHeldUnread = () => dIsHeld;
    const wd = W.create({ env: {}, getUserTodos: () => dheld, log: logStub() });
    const n0 = wd.settle(), held0 = dheld.items[0].status; dIsHeld = false; const n1 = wd.settle(); wd.stop();
    ok(n0 === 0 && held0 === 'open' && n1 === 1 && dheld.items[0].status === 'done', 'R1: a watch handed no limit waits for a store that answers before it resolves a leftover (it looks again later)', { n0, held0, n1 });
  }

  console.log('⑥ the chart hands the limit once, the server starts the watch beside its memory twin');
  {
    const chart = fs.readFileSync(path.join(ROOT, 'deploy/helm/vibespace-user/templates/main.yaml'), 'utf8'), server = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
    ok(/\{\{- if \$diskLimit \}\}[\s\S]{0,600}- name: VIBESPACE_DISK_LIMIT\n\s+valueFrom: \{ resourceFieldRef: \{ containerName: vibespace, resource: limits\.ephemeral-storage \} \}\n\s+\{\{- end \}\}/.test(chart) && chart.split('VIBESPACE_DISK_LIMIT').length === 2,
      'the chart renders VIBESPACE_DISK_LIMIT from the downward API, only when the release sets the limit');
    ok(/const diskPressure = require\('\.\/src\/server\/disk-pressure-watch\.js'\)\.create\(\{ getUserTodos: \(\) => userTodos, log: console \}\);[^\n]*\ndiskPressure\.start\(\);/.test(server), 'the server creates the watch and starts it (dormant with no limit handed)');
  }
} finally { fs.rmSync(SCR, { recursive: true, force: true }); }
console.log(`\n${fail ? '✗' : '✓'} test-disk-pressure: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
