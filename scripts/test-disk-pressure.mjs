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
    ok(todos.items.length === 1 && todos.items[0].k === W.INBOX_KEY && todos.items[0].origin === 'server' && /^The disk outside the home is 75% used — about 15\.0 of the 20\.0 GB its cluster allows this instance$/.test(todos.items[0].text) && s1.ep === 'on',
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
    const it = DP.diskItem({ pct: 95.2, used: 19 * G, limit: 20 * G, folders: [{ path: '/tmp', bytes: 15 * G }, { path: '/usr', bytes: 2 * G }, { path: '/var', bytes: 1 * G }, { path: '/root', bytes: 0.5 * G }, { path: '/srv', bytes: 0.1 * G }, { path: '/etc', bytes: 0.01 * G }] });
    const all = `${it.text}\n${it.detail}`, lines = it.detail.split('\n');
    const NEVER = /\bsafe\b|\bleft\b|remain|still free|free space|room for|until (?:the )?(?:limit|eviction)/i;
    ok(lines.includes('A pod over its limit is ended by its cluster, with every conversation in it.') && /about 19\.0 of the 20\.0 GB/.test(it.text) && lines.includes('- 15.0 GB · /tmp') && lines.includes('  temporary files of programs and conversations — what a running conversation or program still uses must stay') && lines.filter((l) => /^- /.test(l)).length === 5 && /VibeSpace removes nothing here/.test(it.detail),
      'the item: about X of the Y its cluster allows; a pod over its limit is ended with every conversation in it; the five largest folders, a recipe for each known one; nothing removed', lines);
    ok(!NEVER.test(all), 'LAW 3: the words never say safe or how much is left', all.match(NEVER));
    const red = copyOf('law3', { 'src/disk-pressure.js': [['  const top = (Array.isArray(folders) ? folders : [])', "  say(`${gb(limit - used)} GB left before the limit — safe for now.`, 'x');\n  const top = (Array.isArray(folders) ? folders : [])"]] });   // r10492: the item's own line (the blind item says the same sentence)
    const ri = red.DP.diskItem({ pct: 50, used: 10 * G, limit: 20 * G });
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
    ok(openOnes(s1).length === 1 && openOnes(s1)[0].itemKey === DP.ITEM_KEY && /is 75% used/.test(openOnes(s1)[0].text), 'fresh pod × nothing: ONE item opens, filed by its own key', disk(s1).map((i) => [i.itemKey, i.status, i.text]));
    // HUB RESTART × AN OPEN ITEM, at a higher figure: no second item — the one item is adopted and its figure redrawn. RED: filed with no key
    const s2 = storeAt('restart'); await start(s2, { pcts: [72] }); await start(s2, { pcts: [78] });
    ok(disk(s2).length === 1 && openOnes(s2).length === 1 && /is 78% used/.test(openOnes(s2)[0].text), 'hub restart × an open item at 72 %, the next start reads 78 %: NO second item — the one item adopted, its figure redrawn', disk(s2).map((i) => [i.status, i.text]));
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
    ok(openOnes(s3r).length === 1 && /is 75% used/.test(openOnes(s3r)[0].text), 'RED (no look at the store at the start, in a copy): the rebuilt pod at 3 % leaves «75 % used … resolves itself below 60 %» open for good (the law above bites)');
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
    ok(openOnes(s5d).length === 0 && disk(s5d)[0].status === 'done' && disk(s5d)[0].resolvedBy === 'agent' && /is 75% used/.test(disk(s5d)[0].text), 'limit removed × a dismissed item: not reopened, not redrawn — marked ended by the watch', disk(s5d).map((i) => [i.status, i.resolvedBy, i.text]));
    // HUB RESTART × A DISMISSED ITEM, the figure still over the off line: the episode goes on and the item is NEVER opened again inside
    // it. RED: a start verdict blind to its person's hand
    const s6 = storeAt('dismissed'); await start(s6, { pcts: [75] }); s6.setStatus(disk(s6)[0].id, 'dismissed', 'user'); const w6 = await start(s6, { pcts: [80, 90] });
    ok(openOnes(s6).length === 0 && disk(s6)[0].status === 'dismissed' && w6.state().ep === 'on', 'hub restart × an item its person dismissed, the figure at 80 then 90 %: the episode goes on, the item is never opened again inside it', disk(s6).map((i) => [i.status, i.text]));
    const deafToPerson = copyOf('person-blind', { 'src/disk-pressure.js': [["  } else if (item === 'ended') seen = true;", '  } else if (false) seen = true;']] });
    const s6r = storeAt('dismissed-red'); await start(s6r, { pcts: [75] }); s6r.setStatus(disk(s6r)[0].id, 'dismissed', 'user'); await start(s6r, { pcts: [80], mod: deafToPerson.W });
    ok(openOnes(s6r).length === 1, 'RED (the start blind to its person\'s dismissal, in a copy): the dismissed item is opened again inside its own episode (the law above bites)');
    // REBUILT POD × A DISMISSED ITEM under the off line: its episode is over (ended by the watch); the next crossing opens it again
    const s7 = storeAt('dismissed-over'); await start(s7, { pcts: [75] }); s7.setStatus(disk(s7)[0].id, 'dismissed', 'user'); await start(s7, { pcts: [20] });
    const endedBy = disk(s7)[0].resolvedBy; await start(s7, { pcts: [76] });
    ok(endedBy === 'agent' && openOnes(s7).length === 1 && disk(s7).length === 1 && /is 76% used/.test(openOnes(s7)[0].text), 'rebuilt pod × a dismissed item under the off line: its episode ends; the next crossing is a new episode — the same one item opens again', { endedBy, items: disk(s7).map((i) => [i.status, i.text]) });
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
    ok(!/could not be read/.test(mute.DP.diskItem({ pct: 75, used: 15 * G, limit: 20 * G, unread: { count: 3, tops: ['/root'] } }).detail), 'RED (the folders not read left out of the item, in a copy): the item reads as if all was counted (the law above bites)');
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
    const stale = copyOf('blind-stays', { 'src/disk-pressure.js': [['    if (!mark || mark.blind !== !read || (read && moved)) act = \'redraw\';', '    if (!mark || (!read && mark.blind !== true) || (read && moved)) act = \'redraw\';']] });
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
    ok(se.items.length === 1 && saysBlind(se), 'ONE item: four blind walks inside an open episode — the one item says the walks were not read; nothing beside it', se.items.map((i) => i.itemKey));
    const mute = copyOf('blind-mute', { 'src/disk-pressure.js': [["  const calls = ep === 'on' || blindOn;", "  const calls = ep === 'on';"]] });
    const sr = todosStub(); await runWatch(sr, [blindW(), blindW(), blindW(), blindW()], mute);
    ok(sr.items.length === 0, 'RED (the blind fact not a call of its own, in a copy): four walks with no figure and nobody told (the law above bites)');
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
    ok(s3.items.length === 1 && /is 78% used/.test(at78) && /is 78% used/.test(s3.items[0].text), 'R3: the one item is redrawn when the figure moves 5 points (72 → 78 %), not for less (80 %)', s3.items.map((i) => i.text));
    const still = copyOf('no-redraw', { 'src/disk-pressure.js': [['    if (!mark || mark.blind !== !read || (read && moved)) act = \'redraw\';', '    if (!mark || mark.blind !== !read) act = \'redraw\';']] });
    const s3r = todosStub(), w3r = mk(s3r, [72, 95], still.W); await w3r.tick(); await w3r.tick(); w3r.stop();
    ok(/is 72% used/.test(s3r.items[0].text), 'RED (the figure of the opening walk kept, in a copy): at 95 % the item still says «is 72 % used» (the law above bites)');
    const s4 = todosStub({ failAdds: 1 }), w4 = mk(s4, [75, 76]); await w4.tick(); const after1 = s4.items.length; await w4.tick(); w4.stop();
    ok(after1 === 0 && s4.items.length === 1 && s4.items[0].status === 'open', 'R4: a filing refused (the list held unread) is tried again at the next walk while the episode is on', { after1, n: s4.items.length });
    const once = copyOf('no-retry', { 'src/disk-pressure.js': [['function diskFiled(state, ok) { return { ...DISK_START, ...(state || {}), seen: !!ok }; }', 'function diskFiled(state, ok) { return { ...DISK_START, ...(state || {}), seen: true }; }']] });
    const s4r = todosStub({ failAdds: 1 }), w4r = mk(s4r, [75, 76, 77], once.W); for (let i = 0; i < 3; i++) await w4r.tick(); w4r.stop();
    ok(s4r.items.length === 0, 'RED (no second try, in a copy): one refused filing leaves the whole episode untold (the law above bites)');
    const s5 = todosStub(), w5 = mk(s5, [75, 85, 95]); await w5.tick(); s5.setStatus('i1', 'dismissed', 'user'); await w5.tick(); await w5.tick(); w5.stop();
    ok(s5.items.length === 1 && s5.items[0].status === 'dismissed' && /is 75% used/.test(s5.items[0].text), 'an item its person dismissed is never opened again (nor redrawn) inside its episode', s5.items.map((i) => [i.status, i.text]));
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
    const its = [DP.diskItem({ pct: 75, used: 15 * G, limit: 20 * G, folders: ['/tmp', '/usr', '/var', '/root'].map((p) => ({ path: p, bytes: G })), at: 1, unread: { count: 2, tops: ['/root'] }, notRead: { why: 'x' } }), DP.unreadItem({ why: 'x', last: { used: G, limit: 20 * G, at: 1 } }), DP.unreadItem({ why: 'x' }), DP.leftoverWords()];
    its.push(DP.diskItem({ pct: 75, used: 15 * G, limit: 20 * G, folders: [{ path: DP.REST_TOP, bytes: G }], notRead: { why: 'exit 2' } }));
    const whys = ['no answer in 120 s', 'its answer passed 262144 bytes', 'not started (ENOENT)', 'ended by SIGKILL', 'exit 2', 'no answer', 'the starter gave no answer', 'ended with no exit code', 'its answer held no figure', 'its answer did not read', 'something else'];
    const nested = (r) => Object.values(r.params || {}).filter((v) => v && typeof v === 'object' && v.key).map((v) => v.key);
    const keys = [...new Set(its.flatMap((it) => [it.i18n.text.key, ...it.i18n.detail.flatMap((r) => [r.key, ...nested(r)])]).concat(['Storage'], whys.map((w) => DP.reasonWords(w).key)))];
    const miss = keys.filter((k) => !(k in zh) || !(k in ja));
    ok(keys.length >= 30 && miss.length === 0 && new Set(whys.map((w) => DP.reasonWords(w).key)).size === whys.length && DP.reasonWords('no answer in 120 s').params.s === 120, 'every word a person reads — the head «Storage», the line key, the sum row (r10552), the folders not read, the times, the blind item, the leftover, and each reason a walk gives no figure, its own key — has zh and ja', miss);
  }

  console.log('⑬ THE STEP (主开发 r10552, r10579): one state value; sequences of events from every start, each trace against the laws');
  {
    // r10579: THE LEG WALKS SEQUENCES, NOT ROWS — from every start, every sequence of events up to a named length, through the real
    // watch's own road (its `step`, the step function and the mapping to the store), each trace judged against the laws after every
    // event; the POSITIVE laws first. A stand-in store with the For-you store's identity (a re-file reopens; a cleared item leaves no
    // match; a filing can be refused; the store can be held unread for a walk)
    const LIM = 20 * G, PCT = { under: 20, between: 65, over: 80 }, EVENTS = ['under', 'between', 'over', 'blind', 'end', 'clear', 'fail', 'restart', 'hold'];
    const modelStore = () => { const items = []; const S = { items, failNext: false, held: false,
      isHeldUnread: () => S.held,
      add: (k, it) => { if (S.failNext) { S.failNext = false; throw new Error('refused'); } const same = items.find((x) => x.itemKey === it.itemKey && !x.clearedAt); if (same) { Object.assign(same, it, { status: 'open', resolvedBy: null }); return { id: same.id }; } const id = 'i' + (items.length + 1); items.push({ ...it, sessionKey: k, id, status: 'open', createdAt: items.length + 1 }); return { id }; },
      get: (id) => items.find((x) => x.id === id) || null, itemsWithKeyPrefix: (pre) => items.filter((x) => String(x.itemKey).startsWith(pre)).map((x) => ({ ...x })),
      redrawItem: (pred, w) => { const x = items.find((i) => i.status === 'open' && pred(i)); if (x) Object.assign(x, { text: w.text, detail: w.detail }); return { ok: !!x }; },
      setStatus: (id, s, by = 'user') => { const x = items.find((i) => i.id === id); if (x) { x.status = s; x.resolvedBy = by; } } }; return S; };
    const STARTS = {
      'a fresh pod': () => [],
      'a hub restart over an open item': () => [{ itemKey: DP.ITEM_KEY, sessionKey: W.INBOX_KEY, id: 'old', status: 'open', createdAt: 0, text: 'x', detail: '', facts: { diskMark: { pct: 75, at: 1, blind: false } } }],
      'a hub restart over an item its person dismissed': () => [{ itemKey: DP.ITEM_KEY, sessionKey: W.INBOX_KEY, id: 'old', status: 'dismissed', resolvedBy: 'user', createdAt: 0, text: 'x', detail: '' }],
      'a store held at the start': () => null,
    };
    const run = (startName, events, mod = { W, DP }) => {
      const store = modelStore(), seed = STARTS[startName](); if (seed) store.items.push(...seed); else store.held = true;
      const mk = () => mod.W.create({ env: { VIBESPACE_DISK_LIMIT: String(LIM) }, getUserTodos: () => store, log: { warn() {} }, walk: () => Promise.resolve(null), startMs: () => 1, now: ((t) => () => (t += 60000))(0) });
      // ended: whose hand ended the item inside its call — 'dismissed' (it stays the person's until the watch ends the call: done by the
      // watch) or 'cleared' (no trace in the store: in this life until the call ends; a restart forgets it — named, not built)
      let w = mk(), blindRun = 0, ended = seed && seed[0] && seed[0].status === 'dismissed' ? 'dismissed' : null, heldNext = !seed;
      const fails = [];
      const mine = () => store.items.filter((x) => x.itemKey === DP.ITEM_KEY && !x.clearedAt), openOnes = () => mine().filter((x) => x.status === 'open');
      for (const [n, e] of events.entries()) {
        if (e === 'end') { const o = openOnes()[0]; if (o) { store.setStatus(o.id, 'dismissed', 'user'); ended = 'dismissed'; } continue; }
        // a clear claims THIS call only when the item was this call's (open, or ended by its person) and this life's watch had seen it;
        // a clear in a life that never walked since its start is the case named, not built (the store keeps no trace of a cleared item)
        if (e === 'clear') { const o = mine()[0]; if (o) { const thisCall = o.status === 'open' || (o.status === 'dismissed' && o.resolvedBy === 'user'); o.clearedAt = 1; ended = thisCall && w.state().seen ? 'cleared' : null; } continue; }
        if (e === 'fail') { store.failNext = true; continue; }
        if (e === 'restart') { w.stop(); w = mk(); blindRun = 0; if (ended === 'cleared') ended = null; continue; }
        if (e === 'hold') { heldNext = true; continue; }
        store.held = heldNext; heldNext = false;
        const before = JSON.stringify(store.items), wasOpen = openOnes().map((x) => x.id);
        let refused = false; const add0 = store.add; store.add = (k, it) => { try { return add0(k, it); } catch (err) { refused = true; throw err; } };
        const read = e !== 'blind';
        w.step(read ? { ok: true, bytes: PCT[e] / 100 * LIM, byTop: {}, ms: 1 } : { ok: false, why: 'no answer in 120 s', ms: 1 });
        store.add = add0;
        const answers = !store.held; store.held = false;
        blindRun = read ? 0 : blindRun + 1;
        if (ended === 'dismissed' && !mine().some((x) => x.status === 'dismissed')) ended = null;   // the watch ended the call (done by it)
        if (ended === 'cleared' && answers && w.state().seen === false) ended = null;   // the call ended in this life
        const personEnded = !!ended;
        const open = openOnes(), mark = open[0] && open[0].facts && open[0].facts.diskMark;
        const law = (name, ok) => { if (!ok) fails.push(`${name} — at event ${n + 1} (${e})`); };
        if (!answers) { law('L6 nothing touched while the store is held', JSON.stringify(store.items) === before); continue; }
        law('P1 after the named run of walks that did not read, something a person can see says the figure cannot be read', !(blindRun >= DP.NOT_READ_TELL) || personEnded || refused || (open.length === 1 && mark && mark.blind === true));
        law('P2 over the line on a walk that read, an item is open', e !== 'over' || personEnded || refused || open.length === 1);
        law('L1 never two open items', open.length <= 1);
        law('L2 never an item resolved on a walk that did not read', read || wasOpen.every((id) => openOnes().some((x) => x.id === id)));
        law('L3 never the not-read words after a walk that read', !read || refused || !open.length || !mark || mark.blind === false);
        law('L4 an item its person ended is not opened again inside its call', !personEnded || !open.length);
      }
      w.stop();
      return fails;
    };
    // every sequence up to the named length from every start
    const LEN = 4; let traces = 0; const bad = [];
    const seqs = (n) => (n === 0 ? [[]] : seqs(n - 1).flatMap((s) => EVENTS.map((e) => [...s, e])));
    const allSeqs = [1, 2, 3, 4].flatMap((n) => seqs(n));
    const byLaw = new Map();   // every law that failed: how many traces, and the first one whole
    for (const start of Object.keys(STARTS)) for (const s of allSeqs) { traces++; const f = run(start, s); if (f.length) bad.push(1); for (const x of f) { const k = x.split(' — ')[0], c = byLaw.get(k) || { traces: 0, first: { start, trace: s.join(' → '), at: x } }; c.traces++; byLaw.set(k, c); } }
    console.log(`    the walk of sequences: ${traces} traces (${Object.keys(STARTS).length} starts × every sequence of up to ${LEN} of ${EVENTS.length} events), each judged after every event`);
    ok(bad.length === 0, `every trace from every start keeps every law — the positive laws first (P1 told, P2 open), then L1–L6 (${traces} traces)`, [...byLaw.entries()].map(([law, c]) => ({ law, ...c })));
    // THE TWO MUSTS OF THE ROUND, AS NAMED TRACES, and their red copies
    const M1 = ['a hub restart over an open item', ['blind', 'blind', 'blind']], M2 = ['a fresh pod', ['blind', 'blind', 'blind', 'over', 'blind', 'under', 'blind', 'blind', 'blind']];
    ok(run(...M1).length === 0 && run(...M2).length === 0, 'M1 (r10579): a restart with the earlier start\'s item open, then three blind walks — the item says the figure cannot be read; M2: blind ×3, over, blind, under, blind ×3 — the last spell is told too');
    const m1Red = copyOf('m1-red', { 'src/disk-pressure.js': [["  const calls = ep === 'on' || blindOn;", "  const calls = ep === 'on' || (blindOn && item === 'none');"], ['    else if (item === \'open\' && mark && mark.blind !== true) act = \'redraw\';', '']] });
    ok(run(...M1, m1Red).some((f) => f.startsWith('P1')), 'RED (this tip\'s M1 in a copy: blindness told only when no item stands): the named trace fails P1 (the law above bites)', run(...M1, m1Red));
    const m2Red = copyOf('m2-red', { 'src/disk-pressure.js': [["  const calls = ep === 'on' || blindOn;", "  const calls = ep === 'on';"]] });
    ok(run(...M2, m2Red).some((f) => f.startsWith('P1')), 'RED (this tip\'s M2 in a copy: blindness not a call of its own once an episode has passed): the named trace fails P1 (the law above bites)', run(...M2, m2Red));
    // R1 ON THE WATCH: a store held at the start — the first read walk adopts nothing and resolves nothing; once it answers, the next does
    const held = todosStub(); held.items.push({ k: W.INBOX_KEY, sessionKey: W.INBOX_KEY, itemKey: DP.ITEM_KEY, id: 'old', status: 'open', text: 'The disk outside the home is 75% used — about 15.0 of the 20.0 GB its cluster allows this instance', detail: '' });
    let isHeld = true; held.isHeldUnread = () => isHeld;
    const q = [{ ok: true, bytes: 0.03 * 20 * G, byTop: {}, ms: 600 }, { ok: true, bytes: 0.03 * 20 * G, byTop: {}, ms: 600 }];
    const wh = W.create({ env: { VIBESPACE_DISK_LIMIT: String(20 * G) }, getUserTodos: () => held, log: logStub(), walk: () => Promise.resolve(q.shift()), startMs: () => 1 });
    await wh.tick(); const whileHeld = [held.items[0].status, wh.state().ep]; isHeld = false; await wh.tick(); wh.stop();
    ok(whileHeld[0] === 'open' && whileHeld[1] === 'unknown' && held.items[0].status === 'done' && held.items[0].resolvedBy === 'agent', 'R1: a store held at the start — the first read walk (3 %) adopts and resolves nothing; the first read walk against a store that answers resolves the leftover', { whileHeld, now: held.items[0].status });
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
