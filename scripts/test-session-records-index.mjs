#!/usr/bin/env node
// WHO NEEDS A FACT OF EVERY CONVERSATION's RECORD ASKS MEMORY (B-54e3, the hub that stood still with its disk; 主开发 r15710, S2). Four askers
// (a fresh browser key, a resume's own key, the Codex readings' account, the groups' ended sweep) each listed data/session-meta/ and read
// every file of it on the hub's loop. They ask one index (src/server/session-records.js) over the texts the record door keeps, filled once
// after the start off the loop; until it is, and while a record does not read, its answer is «not known», never «none». The REAL door, the
// REAL askers, made-up conversations in scratch folders; every red a patched copy. (The Codex readings: their legs are in test-codex-pool.)
//   ① filled: the browser askers and the groups' reader answer right and make NO call on the folder — RED: the folder walked at each ask
//   ② kept equal by the door's own writes, a landed one or not, a delete, a rename — RED each: a row made once and kept · a write not
//     landed yet not seen · a record let go for its rename that stays, gone from the index (at once; or once its read is back) · one
//     deleted while that read is out still told · the first write lists the folder again · two records of one conversation told in the
//     disk's order. …and WHILE THE FILL IS OUT (its reads hold the old bytes): one rewritten, one deleted, one retired, one born — RED each
//   ③ NOT FILLED YET: the boot sweep removes nothing, then sweeps — RED · a resume waits for its own key — RED; past the bound it is
//     «not known», told by its own code and not kept (with no kept store too) — RED; many starts wait once — RED · the late door refuses by
//     name, then gives the conversation its own key — RED · a conversation of another machine is never «gone», nor judged after the fill on
//     what was read before its end — RED
//   ④ NEVER IS NOT «NOT YET» (主开发 r15944): a record that does not parse or is refused, a folder that does not list: not known by name,
//     asked again — and the new browser is KEPT as it always was, and told — RED each; a fork past either is told by its parent's profile.
//     ONE REFUSAL IS NOT «NEVER» (r15980): what was refused once and reads at the second look gives the conversation its own browser, at a
//     create and at the late door (sent away once) — RED each (the first refusal taken for the answer; no second look; no moment between)
//   ⑤ THE WIRING, and WHO STILL WALKS THE FOLDER: every product file that lists it, each with why — a new walk is red
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const KEEP = setInterval(() => { }, 1 << 30);   // the door's own timers never hold a process
const ROOT = scratch('session-records-index');
const at = (rel) => path.join(REPO, rel), text = (rel) => fs.readFileSync(at(rel), 'utf8');
const quiet = { log() { }, warn() { }, error() { }, info() { } };

// ── EVERY CALL ON THE RECORDS' FOLDER, counted while a scene acts. PLACED: reads off the loop held at a gate, a read or a list refused
const SEEN = { dir: null, sync: [], off: 0 }, GATED = new Map(), REFUSED = new Set();
const inFolder = (p) => typeof p === 'string' && SEEN.dir !== null && (p === SEEN.dir || path.dirname(p) === SEEN.dir);
const placed = (code) => Object.assign(new Error(`${code}: the suite's placed refusal`), { code });
for (const name of Object.keys(fs).filter((k) => k.endsWith('Sync') && typeof fs[k] === 'function')) {
  const real = fs[name];
  fs[name] = Object.assign(function (p, ...a) {
    if (inFolder(p)) SEEN.sync.push(name);
    if (name === 'readFileSync' && REFUSED.has(p)) throw placed('EIO');
    return real.call(this, p, ...a);
  }, real);
}
for (const name of ['readFile', 'readdir']) {
  const real = fs.promises[name];
  fs.promises[name] = async function (p, ...a) {
    if (inFolder(p)) SEEN.off++;
    const g = GATED.get(p) || GATED.get(path.dirname(String(p))); if (g && !g.after) await g.open;
    if (REFUSED.has(p)) throw placed('EIO');
    const out = await real.call(fs.promises, p, ...a);
    if (g && g.after) { g.held = true; await g.open; }
    return out;
  };
}
const gate = (p, after = false) => { const g = { after, held: false }; g.open = new Promise((r) => { g.release = () => { GATED.delete(p); r(); }; }); GATED.set(p, g); return g; };
const until = async (f, times = 4000) => { for (let i = 0; i < times && !f(); i++) await new Promise((r) => setTimeout(r, 5)); };   // a wait for a file read's end, never judged by its length
const counted = async (dir, act) => { SEEN.dir = dir; SEEN.sync = []; SEEN.off = 0; let r; try { r = await act(); } finally { SEEN.dir = null; } return { r, sync: SEEN.sync, off: SEEN.off }; };

// ── THE INDEX every module of this process asks (they require it at each ask): a red's copy stands in its place for one scene
const INDEX = 'src/server/session-records.js', DOOR = 'src/server/session-stdout.js', ENV = 'src/server/browser-env.js', KEY = 'src/server/browser-key.js', WIRING = 'src/server/channels-wiring.js';
const M = mutantCopies('session-records-index', REPO);
const red = (rel, from, to, tag) => M.load(rel, anchored(text(rel), from, to, tag), tag);
require(at(INDEX));
const SLOT = require.cache[require.resolve(at(INDEX))], REAL_INDEX = SLOT.exports;
const under = async (copy, act) => { SLOT.exports = copy; try { return await act(); } finally { SLOT.exports = REAL_INDEX; } };
const SHORT = red(INDEX, 'const READY_MS = 5000;', 'const READY_MS = 40;', 'short-bound');   // no red: the real index with a short bound, for the legs past it
const soon = (src) => anchored(src, 'const AGAIN_MS = 500;', 'const AGAIN_MS = 5;', 'soon'), SOON = M.load(INDEX, soon(text(INDEX)), 'soon'), soonRed = (from, to, tag) => M.load(INDEX, anchored(soon(text(INDEX)), from, to, tag), tag);   // no red: the real index whose second look comes 5 ms after the refusal; and a red over it
const FORK_CODE = 'fork_profile_unread', turns = async (n) => { for (let i = 0; i < n; i++) await Promise.resolve(); };
const REAL = { SS: require(at(DOOR)), BE: require(at(ENV)), BK: require(at(KEY)), CW: require(at(WIRING)) };
const NOTE = require(at('src/server/browser-kept-note.js')), SMV = require(at('src/server/session-meta-verdict.js'));
const SW = require(at('src/store-writer.js')).storeWriter();

// ── one hub over its own folder: records the hub before it left (their browser keys in no binding), its door, its askers
const C = (n) => `c0de0000-0000-4000-8000-00000000000${n}`, K = (n) => `bk-0000c0d${n}`;
const STRAY = K(9), T0 = 1700000000000;
let nth = 0;
const LEFT = [['a', { claudeSessionId: C(1), browserKey: K(1), accountId: 'acct-a' }], ['b', { claudeSessionId: C(2), backend: 'claude' }], ['c', { claudeSessionId: C(3), browserKey: K(3), host: 'made-up-machine' }]];
const PLAIN = LEFT.map(([who, { browserKey, ...rec }]) => [who, rec]);   // no browser key: a write through the door would bind it
const hubOf = ({ SS = REAL.SS, BE = REAL.BE, BK = REAL.BK, CW = REAL.CW, left = LEFT } = {}) => {
  const n = ++nth, dir = path.join(ROOT, 'hub-' + n), META = path.join(dir, 'session-meta'), BUF = path.join(dir, 'session-buffers'), home = path.join(dir, 'home'), active = new Map(), persisted = [];
  for (const d of [META, BUF, path.join(home, '.agent-browser'), path.join(dir, 'transcripts'), path.join(dir, 'browser-env')]) fs.mkdirSync(d, { recursive: true });
  const socks = {}; left.forEach(([who, rec], i) => { const s = socks[who] = `cw-${n}${i}-${T0 + n * 10 + i}`; fs.writeFileSync(path.join(META, s + '.json'), typeof rec === 'string' ? rec : JSON.stringify({ webuiSessionId: 'sess-' + s.slice(3), name: 'made-up', ...rec })); });
  for (const k of [K(1), STRAY]) { const f = path.join(dir, 'browser-env', k + '.json'); fs.writeFileSync(f, '{}'); fs.utimesSync(f, T0 / 1000, T0 / 1000); }
  const door = SS.create({ rootDir: dir, BUFFERS_DIR: BUF, META_DIR: META, activeSessions: active, engine: {}, getHosts: () => null });
  const be = BE.create({ dataDir: dir, homeDir: home, serverSetting: () => undefined, log: quiet, socketDirBase: path.join(dir, 'sock') });
  const keys = BK.create({ browserEnv: () => be, keeper: () => null, activeSessions: active, log: quiet, readMeta: (s) => ({ webuiSessionId: 'sess-late', claudeSessionId: s.claudeSessionId }), persistMeta: (s, patch) => persisted.push(patch) });
  const fate = CW.livenessReader({ metaDir: META, transcriptDirs: () => [path.join(dir, 'transcripts')], findTranscript: () => false });
  return { dir, META, active, door, be, socks, persisted, index: () => SLOT.exports.recordsOf(META), file: (who) => path.join(META, socks[who] + '.json'), rowOf: (id) => SLOT.exports.recordsOf(META).read().rows.find((r) => r.conversationId === id) || null,
    cfg: (k) => fs.existsSync(path.join(dir, 'browser-env', k + '.json')), fate: (c) => { const v = fate(c); return v.why || v.state; }, land: () => SW.flushSync(fs.readdirSync(META).map((f) => path.join(META, f))),
    late: async (c) => { const s = { claudeSessionId: c, cwd: dir, name: 'made-up' }; active.set('sess-late', s); const r = await keys.ensureBrowserKey(s, { sessionId: 'sess-late' }); active.delete('sess-late'); return r; } };
};

console.log('① filled once after the start, off the loop: each asker answers from memory');
{
  const askAll = async (h) => ({ named: await h.be.keyNamed(K(3)), free: await h.be.keyNamed(K(7)), prior: h.be.priorKeyFor(C(1)), none: h.be.priorKeyFor(C(2)), here: h.fate(C(2)), away: h.fate(C(3)), nobody: h.fate(C(8)), swept: (await h.be.sweep(new Set())).swept, kept: h.cfg(K(1)), stray: h.cfg(STRAY) });
  const right = (a) => a.named && !a.free && a.prior === K(1) && a.none === '' && a.here === 'gone' && a.away === 'remote' && a.nobody === 'unknown' && a.swept === 1 && a.kept && !a.stray;
  const h = hubOf(), f = await counted(h.META, () => h.index().whole());
  ok(f.r === true && f.sync.length === 0 && f.off === 1 + LEFT.length, `the fill: the folder's list and ${LEFT.length} records, all off the loop (${f.off} there, ${f.sync.length} synchronous)`, f);
  const again = await counted(h.META, () => h.index().whole()), a = await counted(h.META, async () => askAll(h));
  ok(right(a.r) && a.sync.length === 0 && a.off === 0 && again.off === 0, `the key is named, the resume gets its own, the sweep keeps the running conversation's file and takes the stray one, the member of this machine with no transcript is gone and the other machine's is not — ${a.sync.length} calls on the folder; a second fill reads nothing`, a);
  await under(red(INDEX, '  return doors.get(D) || {', '  return {', 'walks-the-folder'), async () => {
    const r = hubOf(); await r.index().whole();
    const w = await counted(r.META, async () => askAll(r)), lists = w.sync.filter((s) => s === 'readdirSync').length;
    ok(right(w.r) && lists >= 5 && w.sync.length >= 5 * (1 + LEFT.length), `RED (the release's walk at each ask): the same answers, the folder listed ${lists} times and ${w.sync.length - lists} records read on the loop`, w);
  });
}

console.log('② kept equal by the door\'s own writes');
{
  const scene = async (mods = {}, times = 200) => {   // `times`: how long a scene waits for what a red never brings
    const h = hubOf({ ...mods, left: PLAIN }); await h.index().whole();
    const rec = (who) => h.door.readSessionMeta(h.socks[who]), out = {};
    h.rowOf(C(1));
    h.door.writeSessionMeta(h.socks.a, { ...rec('a'), accountId: 'acct-b' }); out.owed = h.rowOf(C(1)).accountId;
    h.land(); h.door.writeSessionMeta(h.socks.a, { ...rec('a'), accountId: 'acct-c' }); h.land(); out.landed = h.rowOf(C(1)).accountId;
    const born = `cw-9${nth}-${T0}`, first = await counted(h.META, async () => h.door.writeSessionMeta(born, { webuiSessionId: 'sess-born', claudeSessionId: C(4) }));
    out.born = !!h.rowOf(C(4)); out.lists = first.sync.filter((s) => s === 'readdirSync').length;
    h.door.deleteSessionMeta(h.socks.b); out.deleted = h.rowOf(C(2)) === null;
    // a dead remote conversation's retire: its last write waits for the disk, its caller renames the file in the same turn
    h.door.writeSessionMeta(h.socks.c, { ...rec('c'), orphanedAt: 1 }, { sync: true }); fs.renameSync(h.file('c'), h.file('c') + '.orphan');
    h.door.writeSessionMeta(h.socks.a, { ...rec('a') }, { sync: true }); out.stays = h.rowOf(C(1)) !== null;   // …and one whose rename did not come: its file stands
    await until(() => !h.rowOf(C(3)));
    await until(() => h.door.keptMetaCensus().count === 2, times);   // …the folder was asked: the door HOLDS it again (it and the one born), the let-go text is dropped
    out.renamed = h.rowOf(C(3)) === null; out.stands = h.door.keptMetaCensus().count === 2 && h.rowOf(C(1)) !== null;
    // one deleted while the read after its last write is still out (a disk that stands)
    const g = gate(h.file('a')); h.door.writeSessionMeta(h.socks.a, { ...rec('a') }, { sync: true }); await new Promise((r) => setTimeout(r, 5));
    h.door.deleteSessionMeta(h.socks.a); out.goneNow = h.rowOf(C(1)) === null; g.release();
    return out;
  };
  const g = await scene();
  ok(g.owed === 'acct-b' && g.landed === 'acct-c' && g.born && g.deleted && g.renamed && g.stays && g.stands && g.goneNow, 'a change not on disk yet, a landed one, a conversation born, one deleted (one while its read is out), one renamed away, and one let go for a rename that did not come (told, and held by the door again once the folder is asked): the index says each', g);
  ok(g.lists === 0, 'a first write after the fill lists no folder (the fill\'s list is the door\'s)', g);
  const r1 = await under(red(INDEX, '      if (!e || e.text !== text) {', '      if (!e) {', 'row-made-once'), () => scene());
  ok(r1.owed === 'acct-a' && r1.landed === 'acct-a', `RED (a record's facts made once and kept): the old account is answered («${r1.landed}»)`, r1);
  const r2 = await scene({ SS: red(DOOR, '  texts: () => [...pendingMeta, ...[...keptMeta].filter(([fp]) => !pendingMeta.has(fp))],', '  texts: () => [...keptMeta],', 'owed-not-seen') });
  ok(r2.owed === 'acct-a' && r2.landed === 'acct-c', `RED (a write not on disk yet not seen): «${r2.owed}» until it lands`, r2);
  const r3 = await scene({ SS: red(DOOR, '    recordIndex.askAgain(sockName, fp, text);', '    //', 'let-go-and-gone') }, 30);
  ok(!r3.stays && r3.renamed, 'RED (a record let go is out of the index at once): its file stands, the index says «none»', r3);
  const r5 = await under(red(INDEX, 'Promise.resolve(readOff(sock)).catch(() => null).then(() => {', 'Promise.resolve().then(() => {', 'let-go-not-asked'), () => scene({}, 30));
  ok(r5.stays && !r5.stands, 'RED (let go, and the folder never asked): the record that stands is out of the index for good', r5);
  const r6 = await scene({ SS: red(DOOR, '  recordIndex.gone(fp); pendingMeta', '  pendingMeta', 'deleted-still-told') });
  ok(r6.goneNow === false && r6.deleted, 'RED (a delete that does not drop the let-go text): the deleted conversation is still told', r6);
  const r4 = await scene({ SS: red(DOOR, '  listed: (names) => { listedMetaDirs.add(META_DIR); for', '  listed: (names) => { for', 'listed-again') });
  ok(r4.lists === 1, `RED (the fill's list not handed to the door): the first write lists the folder again (${r4.lists})`, r4);
  // a conversation with two records (each resume makes its own), the older file read last: the newest is still told last
  const order = async () => {
    const h = hubOf({ left: [['old', { claudeSessionId: C(5), accountId: 'acct-old' }], ['new', { claudeSessionId: C(5), accountId: 'acct-new' }]] }), g5 = gate(h.file('old')), fill = h.index().whole();
    await until(() => h.rowOf(C(5))); const first = (h.rowOf(C(5)) || {}).accountId; g5.release(); await fill;
    return { first, told: h.index().read().rows.map((r) => r.accountId).join() };
  };
  const n = await order(), nr = await under(red(INDEX, '.filter(Boolean).sort(byAge);', '.filter(Boolean);', 'disk-order'), order);
  ok(n.first === 'acct-new' && n.told === 'acct-old,acct-new' && nr.told === 'acct-new,acct-old', 'two records of one conversation: the newest is told last whatever the disk\'s order — RED (told in the order they were read): the old account last', { n, nr });
  // WHILE THE FILL IS OUT: its reads hold the bytes of before, then the hub rewrites one record, ends one, retires one and starts one
  const amid = async (mods = {}, times = 200) => {
    const h = hubOf({ ...mods, left: PLAIN }), old = ['a', 'b', 'c'].map((w) => gate(h.file(w), true)), rec = (w) => ({ webuiSessionId: 'sess-' + h.socks[w].slice(3), name: 'made-up', ...Object.fromEntries(PLAIN)[w] });
    const fill = h.index().whole(); await until(() => old.every((x) => x.held));
    h.door.writeSessionMeta(h.socks.a, { ...rec('a'), accountId: 'acct-b' }); h.land();
    await h.door.deleteSessionMeta(h.socks.b); fs.writeFileSync(h.file('b'), '{}');   // its file's removal goes off the loop (主开发 r15711) and may still be on its way when the folder is listed: here it always is (13 of 320 by itself, on one core)
    h.door.writeSessionMeta(h.socks.c, { ...rec('c'), orphanedAt: 1 }, { sync: true }); fs.renameSync(h.file('c'), h.file('c') + '.orphan');
    h.door.writeSessionMeta(`cw-8${nth}-${T0}`, { webuiSessionId: 'sess-born', claudeSessionId: C(4) });
    old.forEach((x) => x.release()); await fill; await until(() => !h.rowOf(C(3)), times);
    const out = { rewritten: (h.rowOf(C(1)) || {}).accountId, deleted: h.rowOf(C(2)) === null, retired: h.rowOf(C(3)) === null, born: !!h.rowOf(C(4)), rows: h.index().read().rows.length };
    // a name let into «on the disk» by the list read before its delete, or by the first record's own list while its file goes: a record written under it later would wait its turn, not be there at once
    fs.rmSync(h.file('b')); h.door._metaTombstones.delete(h.socks.b); h.door.writeSessionMeta(h.socks.b, { webuiSessionId: 'sess-b2', claudeSessionId: C(7) }); out.there = fs.existsSync(h.file('b')); h.land();
    return out;
  };
  const LATE = "    if ((metaSeq.get(fp) || 0) === seq && !pendingMeta.has(fp)) return { m: metaVerdict(sockName, fp, read), seq };", ANY = '    return { m: metaVerdict(sockName, fp, read), seq };';
  const TOMB = " || _metaTombstones.has(path.basename(fp, '.json'))) return;\n  keptMeta.set(fp, text);", NOTOMB = ') return;\n  keptMeta.set(fp, text);';
  const m = await amid(), whole = (x) => x.rewritten === 'acct-b' && x.deleted && x.retired && x.born && x.rows === 2;
  ok(whole(m) && m.there, 'while the fill is out, its reads holding the bytes of before: one rewritten, one deleted, one retired, one born — the index has each as it is now, and a deleted name is not «on the disk»', m);
  const m1 = await amid({ SS: red(DOOR, LATE, ANY, 'late-read-kept') }, 30);
  ok(!whole(m1) && m1.rewritten === 'acct-a' && !m1.retired && m1.deleted, 'RED (a read of before put over what the hub wrote since): the old account, and the retired conversation told again', m1);
  const m2 = await amid({ SS: M.load(DOOR, anchored(anchored(text(DOOR), LATE, ANY, 'late'), TOMB, NOTOMB, 'tomb'), 'late-read-of-a-deleted') }, 30);
  ok(!m2.deleted, 'RED (…and a deleted conversation\'s mark not asked): it is told again', m2);
  const m3 = await amid({ SS: red(DOOR, "for (const n of names) if (!_metaTombstones.has(n.slice(0, -5))) knownMeta", 'for (const n of names) knownMeta', 'listed-deleted') });
  const m4 = await amid({ SS: red(DOOR, "if (f.endsWith('.json') && !_metaTombstones.has(f.slice(0, -5))) knownMeta", "if (f.endsWith('.json')) knownMeta", 'own-list-deleted') });
  ok(whole(m4) && !m4.there, 'RED (the door\'s own list, with one whose file is still on its way out): the same', m4);
  ok(whole(m3) && !m3.there, 'RED (the list\'s names taken with a deleted one): a record written under it later is not on the disk when its write returns', m3);
}

console.log('③ not filled yet is «not known», never «none»');
{
  const held = (mods) => { const h = hubOf(mods); h.gate = gate(h.META); return h; };   // its folder's reads stand until the gate opens
  const opens = async (h, p) => { setImmediate(() => h.gate.release()); return p; };
  // the boot sweep
  const sweep = async (h) => { const first = await h.be.sweep(new Set()), kept = h.cfg(K(1)) && h.cfg(STRAY); await opens(h, h.be.recordsRead()); const then = await h.be.sweep(new Set()); return { first: first.swept, why: first.why || null, kept, then: then.swept, own: h.cfg(K(1)), stray: h.cfg(STRAY) }; };
  const s = await sweep(held());
  ok(s.first === 0 && s.kept && /still being read/.test(String(s.why)) && s.then === 1 && s.own && !s.stray, 'the boot sweep: it removes nothing and says why; after the fill it takes the stray file and keeps the running conversation\'s', s);
  const sr = await under(red(INDEX, 'const said = !filled ? why : u.length', 'const said = u.length', 'known-too-soon'), () => sweep(held()));
  ok(sr.first === 2 && !sr.own, 'RED (known before it is filled): the running conversation\'s browser file is removed', sr);
  // a resume, waited for
  const resume = async (mods, c = C(1)) => { const h = held(mods); return opens(h, h.be.startKeyOrder({ resumeId: c })); };
  const w = await resume(), wn = await resume({}, C(2)), wr = await resume({ BE: red(ENV, '    const read = await recordsRead;\n', '    const read = null;\n', 'resume-does-not-wait') });
  ok(w.prior === K(1) && w.code === null && wn.prior === '' && wn.code === null, 'a resume while the records are read waits, and gets its conversation\'s own browser key; one whose conversation had none is told «none»', { w, wn });
  ok(wr.prior === '' && !!wr.code, 'RED (it does not wait): its own key is not found', wr);
  // …past the bound
  const past = async (mods = {}) => { const h = held(mods), o = await h.be.startKeyOrder({ resumeId: C(1) }), fresh = await h.be.startKeyOrder({}); await new Promise((r) => setTimeout(r, 5)); const l = await h.late(C(1)); h.gate.release(); return { o, fresh, late: l, notKept: !!l.key && NOTE.isNotKept(l.key), written: h.persisted.length }; };
  const p = await under(SHORT, () => past());
  ok(p.o.prior === '' && p.o.code === 'kept_records_unfinished' && p.o.kept === false && /records/.test(p.o.what) && p.fresh.code === null, 'past the bound a resume goes on «not known» (the code its new browser is told and not kept by: the records\', not the kept browsers\'), a fresh start goes on', p.o);
  const pr = await under(SHORT, () => past({ BE: red(ENV, '      if (o.code) { code = o.code; what = o.what; kept = o.done; }\n', '', 'past-is-none') }));
  ok(pr.o.prior === '' && pr.o.code === null, 'RED (past the bound taken as «it had none»): no code — a new browser would take the conversation\'s place', pr.o);
  // ONCE A FILL, counted from its start: the first start waits the bound, the next one, once that has passed, is answered at once (judged in turns of the loop's queue)
  const twice = async () => { const h = held(), R = h.index(), a = await R.ready(); await new Promise((r) => setTimeout(r, 20)); let next = null; R.ready().then((v) => { next = v; }); await turns(20); h.gate.release(); return { first: a.done, ended: a.ended, next: next && next.done }; };
  const t2 = await under(SHORT, twice), t2r = await under(M.load(INDEX, anchored(anchored(text(INDEX), 'const READY_MS = 5000;', 'const READY_MS = 40;', 'short'), 'left = Math.min(end, f.since + READY_MS) - performance.now();', 'left = end - performance.now();', 'each'), 'each-start-waits'), twice);
  ok(t2.first === false && t2.ended === false && t2.next === false && t2r.first === false && t2r.next === null, 'many starts pay the bound once, counted from the fill\'s own start — RED (each start its own full wait): the second one still waits', { t2, t2r });
  // the late door: a live conversation's first browser command, which cannot wait
  const late = async (mods = {}) => { const h = held(mods), during = await h.late(C(1)), written = h.persisted.length; await opens(h, h.index().whole()); const after = await h.late(C(1)); return { during: during.ok ? 'a new key' : during.why, after: after.key === K(1) ? 'its own' : after.why || 'a new key', written }; };
  const l = await late(), lr = await late({ BK: red(KEY, "    const recs = told ? told.recs : (!v.reuse && (e.wentAlong?.(v.conversationId) || (typeof e.recordOrder === 'function' && e.recordOrder(v.conversationId, { late: true })))) || { done: true };", '    const recs = { done: true };', 'late-door-asks-nothing') });
  ok(l.during === 'records_reading' && l.written === 0 && l.after === 'its own' && p.late.ok && p.notKept && p.written === 0, 'the late door: refused by name while the records are read, then the conversation\'s own key; past the bound a new key that is not kept (no kept store in this hub: the mark is the note module\'s) and written into no record', { l, past: p.late, notKept: p.notKept, written: p.written });
  const nm = await under(SHORT, () => past({ BK: red(KEY, "    if (notKeptNow) { try { require('./browser-kept-note.js').markNotKept(bk.key, order.code); }", '    if (false) { try { }', 'mark-by-the-store-only') }));
  ok(NOTE.notKeptCode(p.late.key) === 'kept_records_unfinished' && nm.late.ok && !nm.notKept, 'RED (the mark left to the kept store alone): with none the browser is started as a kept one', { code: NOTE.notKeptCode(p.late.key), nm: nm.notKept });
  ok(lr.during === 'a new key' && lr.written === 1, 'RED (it asks nothing): a new key over the conversation\'s own one, written into its record', lr);
  // the groups' reader: one record says this machine, a second one, not read yet, another machine
  const two = [['here', { claudeSessionId: C(5) }], ['there', { claudeSessionId: C(5), host: 'made-up-machine' }]];
  const owner = async (mods = {}) => { const h = held({ ...mods, left: two }); GATED.delete(h.META); const g2 = gate(h.file('there')); const fill = h.index().whole(); await until(() => h.rowOf(C(5))); const during = h.fate(C(5)); g2.release(); await fill; return { during, seen: !!h.rowOf(C(5)), after: h.fate(C(5)) }; };
  const ASKS = '    if (R.filling()) return null;\n', OWNER = '    return couldName(cid) ? null : metas.get(cid) || null;';
  const o = await owner(), or = await owner({ CW: M.load(WIRING, anchored(anchored(text(WIRING), ASKS, '', 'asks'), OWNER, '    return metas.get(cid) || null;', 'owner'), 'owner-from-half') });
  ok(o.seen && o.during === 'unknown' && or.during === 'gone', 'a member whose second record is not read yet: owner not known, never gone — RED (judged on the half that was read): gone', { o, or });
  const kept = await owner({ CW: red(WIRING, ASKS, '', 'half-read-kept') });
  const live = await under(red(INDEX, 'couldName: (id) => any || torn.some((t) => t.includes(String(id))) };', 'couldName: (id) => !filled || SMV.anyUnreadable() || SMV.namedByTorn(id) };', 'doubt-of-now'), () => owner({ CW: red(WIRING, ASKS, '', 'half-read-kept-2') }));
  ok(o.after === 'remote' && kept.after === 'unknown' && live.after === 'gone', 'asked again the moment the fill has ended it is the other machine\'s — RED (a read of during the fill kept for its five seconds): still not known; RED (…with the doubt asked of now): the older record alone, gone', { o, kept, live });
}

console.log('④ a record that does not read, a folder that does not list');
{
  // the hub's re-readers of a damaged record are helpers of their own; here only what the index says of it
  const TORN = `{"backend":"claude","claudeSessionId":"${C(6)}","browserKey":"${K(6)}","na`;
  // `refused`: the storage answers its read with an error (it may name ANY conversation); else it answers bytes that do not parse
  const scene = async ({ refused = false, ...mods } = {}) => {
    const t = hubOf({ ...mods, left: [...LEFT, ['torn', refused ? { claudeSessionId: C(6), browserKey: K(6) } : TORN]] }); if (refused) REFUSED.add(t.file('torn'));
    await t.index().whole();
    const r = t.index().read(), order = async (c) => { const o = await t.be.startKeyOrder({ resumeId: c }); return o.code ? `${o.code}${o.kept ? ' kept' : ' NOT KEPT'}` : null; };
    const out = { known: r.known, why: r.why, its: r.couldName(C(6)), others: r.couldName(C(8)), sweep: (await t.be.sweep(new Set())).swept, resume: await order(C(6)), other: await order(C(8)), own: (await t.be.startKeyOrder({ resumeId: C(1) })).prior, fork: t.be.recordOrder(C(6)).code || null };
    out.late = (await first(t, C(6))).join(', '); out.written = t.persisted.length;
    REFUSED.delete(t.file('torn')); SMV.clear(t.socks.torn); return out;
  };
  /** a live conversation's first browser command, asked again once the look it was sent away for is home (at most twice) → each answer */
  const first = async (h, c, between = () => { }, after = null) => {
    const told = [];
    for (let i = 0; i < 3; i++) {
      const l = await h.late(c); told.push(l.ok ? (l.key === K(1) || l.key === K(6) ? 'its own' : NOTE.isNotKept(l.key) ? 'not kept' : 'kept') : l.why);
      if (l.ok) break;
      between(h);
      await h.index().whole(); if (h.index().look) await h.index().look();
      if (after) await after(i);
    }
    return told;
  };
  const t = await under(SOON, () => scene()), tr = await under(red(INDEX, 'any || torn.some((t) => t.includes(String(id)))', 'any', 'damaged-is-none'), () => scene());
  ok(t.known === false && t.why.includes('.json could not be read') && t.its && !t.others && t.sweep === 0 && t.resume === 'record_unread kept' && t.other === null && t.own === K(1), 'a damaged record: the sweep removes nothing; the conversation its bytes name is «not known», another one\'s answer stands', t);
  ok(tr.resume === null, 'RED (a damaged record not asked): its conversation is told «none»', tr);
  const u = await under(SOON, () => scene({ refused: true })), ur = await under(red(INDEX, 'const any = !filled || SMV.anyUnreadable(),', 'const any = !filled,', 'refused-is-none'), () => scene({ refused: true }));
  ok(u.known === false && /EIO/.test(u.why) && u.its && u.others && u.sweep === 0 && u.other === 'record_unread kept' && u.own === K(1), 'a record whose read the storage refuses may be any conversation\'s: each one no store names is «not known», one that is named has its own key', u);
  ok(ur.known === false && ur.other === null, 'RED (a refused record not asked, a damaged one still): they are told «none»', ur);
  // NEVER is not NOT YET: the reading has ended — the new browser is the conversation's own, kept, and told
  const NOTYET = '    if (!now.ended) return {', forever = red(ENV, NOTYET, '    if (true) return {', 'never-taken-as-not-yet'), n = await under(SOON, () => scene({ BE: forever }));
  ok(t.late === 'kept' && t.written === 1 && u.late === 'records_reading, kept' && u.written === 1 && t.fork === 'record_unread' && n.resume === 'kept_records_unfinished NOT KEPT' && n.late === 'not kept' && n.written === 0, 'the record does not read once the reading has ended: the new browser is kept (written into its record) and told by its own code; a refused one at the late door after ONE «ask again», a damaged one at once — RED (taken as «not yet»): not kept, at each start of each hub', { t, u, n });
  // ONE REFUSAL IS NOT «NEVER» (r15980). A create, its folder's list refused for `ms` (null: at every look)
  const word = (o) => (o.prior ? (o.prior === K(1) || o.prior === K(6) ? 'its own' : o.prior) : `${o.code}${o.kept ? ' kept' : ' NOT KEPT'}`);
  const list = async (ms, mods = {}) => {
    const h = hubOf(mods); REFUSED.add(h.META); if (ms !== null) setTimeout(() => REFUSED.delete(h.META), ms);
    const r = h.index().ready(), o = await h.be.startKeyOrder({ resumeId: C(1) }), out = { first: await r, resume: word(o) };
    REFUSED.delete(h.META); await h.index().whole(); await h.index().whole(); return { ...out, then: h.be.priorKeyFor(C(1)) === K(1) };
  };
  const f = await list(100), fa = await under(red(INDEX, 'const AGAIN_MS = 500;', 'const AGAIN_MS = 0;', 'no-moment-between'), () => list(100)), fr = await under(red(INDEX, '        if (f.never) return { done: false,', '        if (!filled) return { done: false,', 'one-look'), () => list(100));
  ok(f.first.done && f.resume === 'its own', 'a create whose folder\'s list the storage refused for a moment: asked once more in the same wait, its own browser', f);
  ok(fa.resume === 'record_unread kept' && fa.then && fr.resume === 'record_unread kept' && fr.then, 'RED (the second look right behind the first; the first refusal taken for the end): a new browser kept, its own readable one ask later', { fa, fr });
  const g = await under(SOON, () => list(null)), gr = await under(M.load(INDEX, anchored(anchored(soon(text(INDEX)), 'const READY_MS = 5000;', 'const READY_MS = 60;', 'short'), 'f.never = looking ? left > 0 : again && short;', 'f.never = false;', 'never'), 'no-end'), () => list(null));
  ok(g.first.done === false && g.first.ended && g.first.why === 'the listing failed (EIO)' && g.resume === 'record_unread kept' && g.then, 'refused at both looks: an end too, said by its code — kept and told, and the next asker\'s fill reads it all', g);
  ok(gr.first.ended === false && gr.resume === 'kept_records_unfinished NOT KEPT', 'RED (a second refusal is no end): the whole wait at each start, and not kept as long as the folder does not list', gr);
  // …the late door, which cannot wait: the start's fill was refused; its first command begins the second look
  const door = async (back, mods = {}) => { const h = hubOf(mods); REFUSED.add(h.META); await h.index().whole(); const q = gate(h.META), told = await first(h, C(1), () => { if (back) REFUSED.delete(h.META); q.release(); }); REFUSED.delete(h.META); q.release(); return { told: told.join(', '), written: h.persisted.length }; };
  const d1 = await under(SOON, () => door(true)), d2 = await under(SOON, () => door(false)), SENT = '      if (over && (was.old || performance.now() - was.f.over < YOUNG_MS)) {';
  const dr = await under(soonRed(SENT, '      if (true) {', 'late-on-an-old-end'), () => door(true)), dn = await under(soonRed(SENT, '      if (false) {', 'late-for-good'), () => door(false));
  ok(d1.told === 'records_reading, its own' && d2.told === 'records_reading, kept' && d2.written === 1, 'the late door: «ask again», then the conversation\'s own browser; the list refused at the second look too: kept, and told', { d1, d2 });
  ok(dr.told === 'kept' && dn.told === 'records_reading, records_reading, records_reading', 'RED (an old short end taken for the answer): a new browser kept at once; RED (a look\'s end not remembered): sent away again and again', { dr, dn });
  // …and A LOOK GROWS OLD (r15995): asked again long after its refusal (these copies: 20 ms), one more is taken; that one is the answer, however late
  const YOUNG = 'const YOUNG_MS = 30000;', AGED = 'const YOUNG_MS = 20;', aged = (from, to, tag) => M.load(INDEX, anchored(anchored(soon(text(INDEX)), YOUNG, AGED, 'aged'), from, to, tag), tag);
  // (the storage is well again, and its next reading stands until the second command has its answer: home sooner, the door's own second look at the facts, behind its files, finds the browser — row B-f36a)
  const slowly = async (back) => {
    const h = hubOf(); let q = null; REFUSED.add(h.META); await h.index().whole();
    const told = await first(h, C(1), () => { if (q) q.release(); }, async (i) => { await new Promise((r) => setTimeout(r, 40)); if (back && i === 0) { REFUSED.delete(h.META); q = gate(h.META); } });
    REFUSED.delete(h.META); if (q) q.release(); return told.join(', ');
  };
  const AG = soonRed(YOUNG, AGED, 'a-look-grows-old'), s1 = await under(AG, () => slowly(true)), s2 = await under(AG, () => slowly(false));
  const sr = await under(aged(SENT, '      if (over) {', 'no-age'), () => slowly(true)), sn = await under(aged('old: over || (!!was && was.old) });', 'old: false });', 'slow-for-good'), () => slowly(false));
  ok(s1 === 'records_reading, records_reading, its own' && s2 === 'records_reading, records_reading, kept', 'the late door asked again long after the look it was sent away for was refused: one more look, its own browser; refused again: that is the answer of an agent that asks slowly, kept and told', { s1, s2 });
  ok(sr === 'records_reading, kept' && sn === 'records_reading, records_reading, records_reading', 'RED (a look of minutes ago taken for the answer): a new browser kept, the storage well; RED (the second old look not remembered as one): a slow agent sent away for good', { sr, sn });
  // …and a RECORD refused at the fill, readable before the resume: the mark of then is not the answer
  const once = async (late, mods = {}) => {
    const h = hubOf({ ...mods, left: [...LEFT, ['far', { claudeSessionId: C(6), browserKey: K(6) }]] }), file = h.file('far'); REFUSED.add(file); await h.index().whole();
    const marked = SMV.isMarked(h.socks.far); REFUSED.delete(file);
    const told = late ? (await first(h, C(6))).join(', ') : word(await h.be.startKeyOrder({ resumeId: C(6) }));
    SMV.clear(h.socks.far); return { marked, told };
  };
  const LOOK = '{ const look = await records().look(from); prior = priorKeyFor(id);', NOLOOK = '{ const look = { ended: true }; prior = priorKeyFor(id);';
  const c = await under(SOON, () => once(false)), cl = await under(SOON, () => once(true)), cr = await once(false, { BE: red(ENV, LOOK, NOLOOK, 'an-old-mark') }), clr = await under(soonRed('      if (filled && !refused().length) return { ended: true, waiting: false };', '      if (filled) return { ended: true, waiting: false };', 'late-on-an-old-mark'), () => once(true));
  ok(c.marked && c.told === 'its own' && cl.told === 'records_reading, its own', 'a record refused at the fill and readable before the resume: one more look, its own browser — the late door after one «ask again»', { c, cl });
  ok(cr.told === 'record_unread kept' && clr.told === 'kept', 'RED (the extra look taken out, at each door): a new browser kept on a mark of before', { cr, clr });
  // …and a second look that stands with its disk is «not yet»: not kept, past the bound
  const stands = async () => { const h = hubOf({ left: [...LEFT, ['far', { claudeSessionId: C(6), browserKey: K(6) }]] }), file = h.file('far'); REFUSED.add(file); await h.index().whole(); REFUSED.delete(file); const q = gate(file), told = word(await h.be.startKeyOrder({ resumeId: C(6) })); await new Promise((r) => setTimeout(r, 40)); const late = await h.late(C(6)); q.release(); await h.index().look(); SMV.clear(h.socks.far); return { told, late: late.ok && NOTE.isNotKept(late.key) }; };
  const st = await under(soonRed('const READY_MS = 5000;', 'const READY_MS = 60;', 'soon-and-short'), stands);
  const sc = await under(M.load(INDEX, anchored(anchored(soon(text(INDEX)), 'const READY_MS = 5000;', 'const READY_MS = 60;', 'short'), 'return { ended: await within(go(), from + READY_MS) };', 'await within(go(), from + READY_MS); return { ended: true };', 'clock'), 'the-clock-says-ended'), stands);
  ok(st.told === 'kept_records_unfinished NOT KEPT' && st.late, 'a second look the disk holds past the bound is «not yet»: neither door keeps the new browser', st);
  ok(sc.told === 'record_unread kept', 'RED (a wait that ran out taken for the look\'s end): a new browser kept while its record is still being read', sc);
}

console.log('⑤ the wiring, and who still walks the folder');
{
  const codeOf = (src) => src.split('\n').map((l) => (/^\s*(?:\*|\/\*)/.test(l) ? '' : l.replace(/(^|\s)\/\/.*$/, ''))), code = (rel) => codeOf(text(rel)).join('\n');
  const srv = code('server.js'), WC = code('src/ws-create.js');
  const starts = (s) => { const fill = s.indexOf("require('./src/server/session-records.js').recordsOf(META_DIR).whole();"); return fill > 0 && s.indexOf('restoreSessions(); hub.turn(') > 0 && fill > s.indexOf('restoreSessions(); hub.turn('); };
  ok(starts(srv) && !starts(anchored(srv, "require('./src/server/session-records.js').recordsOf(META_DIR).whole();", '', 'nobody starts it')), 'the hub starts the fill after its restore', null);
  const waits = (s) => /await browserEnvOf\(\)\?\.recordsRead\(\); await browserEnvOf\(\)\?\.sweep\(\(\) => new Set\(/.test(s);
  ok(waits(WC) && !waits(anchored(WC, 'await browserEnvOf()?.recordsRead(); ', '', 'the sweep that runs once, too soon')), 'the boot sweep, which runs once, waits for it — RED (a sweep that does not) is seen', null);
  ok(srv.includes("const META_DIR = path.join(__dirname, 'data', 'session-meta');") && srv.includes("const BUFFERS_DIR = path.join(__dirname, 'data', 'session-buffers');") && WC.includes("dataDir: require('path').dirname(BUFFERS_DIR),") && code(ENV).includes("recordsOf(path.join(dataDir, 'session-meta'))"), 'the askers name the door\'s own folder (another path would find no door and walk it)', null);
  // the create's own lines (its whole road needs a hub): a new key is told by its cause and kept or not by the order's word; a fork whose
  // parent no read record names is told — its behaviour is ④'s (`fork`) and the kept store's (scripts/test-browser-kept-sweep.mjs)
  const told = (s) => s.includes("if (keptOrder && keptOrder.code && keptOrder.kept) {") && s.includes("else if (keptOrder && keptOrder.code) {") && /if \(data\.fork && be0 && !forkParentKey && !priorHolder && !data\.browserProfileId && typeof be0\.recordOrder === 'function' && be0\.recordOrder\(data\.forkedFromId \|\| data\.resumeId\)\.code\) \{ console\.warn\([^\n]*noteStartCode\?\.\(bk\.key, 'fork_profile_unread'\)/.test(s);
  ok(told(WC) && !told(anchored(WC, `try { liveKeptStore()?.noteStartCode?.(bk.key, '${FORK_CODE}'); } catch { }`, '', 'a fork told in the journal alone')) && !told(anchored(WC, 'if (keptOrder && keptOrder.code && keptOrder.kept) {', 'if (false) {', 'never kept')), 'the create tells a fork whose parent\'s profile was not known, and keeps the new key of a resume whose record does not read — RED each (the journal alone; never kept) is seen', null);
  // WHO STILL LISTS THE FOLDER, each with why. A new one is red: ask the index
  const WALKS = {
    'src/reading-repair.js': 'the usage ledger\'s repair: which conversation a key carried, records and all, once a repair',
    'src/usage-history.js': 'the ledger\'s re-bake, once after an update (its three-minute walk reads the records off the loop)',
    'src/incident.js': 'a report a person presses for', 'src/server/home-rename.js': 'a start, before the door is made',
    'src/server/boot-restore.js': 'the names of the `.orphan` copies, once after a start',
    'src/server/session-stdout.js': 'the door itself (knownOnDisk): a first record written before the fill\'s list is in, on the loop, once a process',
    'src/server/migrations.js': 'the repair of the groups\' member lists (row B-34bd): the names listed once after an update, `.orphan` records too, which the index does not hold; each record is read off the loop',
  };
  const FOLDER = /\bMETA_DIR\b|\bmetaDir\b|['"]session-meta['"]/;
  // …the folder by its name, by a variable made of it, or handed to a function whose parameter is listed
  const lists = (src) => {
    if (!FOLDER.test(src) || !src.includes('readdirSync(')) return false;
    const lines = codeOf(src), flat = lines.join('\n'), vars = [...new Set(lines.flatMap((l) => [...l.matchAll(/\b(\w+)\s*=\s*path\.join\([^)]*(?:\bMETA_DIR\b|\bmetaDir\b|['"]session-meta['"])[^)]*\)/g)].map((m) => m[1])))];
    if (lines.some((l) => [...l.matchAll(/\breaddirSync\(((?:[^()]|\([^()]*\))*)\)/g)].some((m) => FOLDER.test(m[1]) || vars.some((v) => new RegExp(`^${v}\\b`).test(m[1]))))) return true;
    return [...flat.matchAll(/^function (\w+)\(([^()]*)\) \{\n([\s\S]*?)\n\}/gm)].some(([, name, params, body]) => params.split(',').map((x) => x.trim()).some((q, i) => /^\w+$/.test(q) && new RegExp(`\\breaddirSync\\(${q}\\b`).test(body)
      && [...flat.matchAll(new RegExp(`\\b${name}\\(([^()]*)\\)`, 'g'))].some((c) => FOLDER.test((c[1].split(',')[i] || '')))));
  };
  const found = ['server.js', ...['src'].flatMap((d) => fs.readdirSync(at(d), { recursive: true }).map((n) => `${d}/${n}`).filter((rel) => rel.endsWith('.js')))].filter((rel) => lists(text(rel))).sort(), want = Object.keys(WALKS).sort();
  ok(found.join() === want.join(), `${want.length} product files still list the folder, each named with its reason: ${want.join(', ')}`, { found, want });
  ok(lists(anchored(text(WIRING), '      const r = R.read();', '      const r = { rows: fs.readdirSync(metaDir) };', 'the walk planted back')) && lists("const dir = path.join(dataDir, 'session-meta');\nfor (const f of fs.readdirSync(dir)) use(f);\n") && lists("function names(dir, x) {\n  return fs.readdirSync(dir);\n}\nuse(names(META_DIR, 1));\n") && !lists("function names(dir, x) {\n  return fs.readdirSync(dir);\n}\nuse(names(OTHER, META_DIR));\n"), 'RED (a walk planted back, one through a variable, one through a function\'s parameter): each seen', null);
}

clearInterval(KEEP);
report();
