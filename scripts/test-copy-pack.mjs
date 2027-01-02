#!/usr/bin/env node
// ROW B-333c: A COPY OF A PAIRED MACHINE'S CONVERSATION THAT NOBODY OPENS LIES PACKED, AND NEVER GOES (src/copy-pack.js). Its program clears its own file after thirty days, and the copy here went after as
// many: then nobody had that conversation. Here: the daily sweep packs it, a folder down, and whoever opens it finds it as it was, whether its machine answers, is away, or has the file no more.
// No CLI, no machine, no network: scripts/lib/copy-stands-world.mjs.
import './scratch.mjs';   // FIRST (§113): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { CHECKOUT, REPO, read, COPIES, HOSTS, CWD, copyOf, newId, turns, claude, machine, server, drawn, run, start, farClaude, farCodex, put } from './lib/copy-stands-world.mjs';
const { ok, report } = checker(), require = createRequire(import.meta.url), hub = start(), PACK_JS = 'src/copy-pack.js', PACK = require(path.join(REPO, PACK_JS)), D = require(path.join(REPO, 'src/server/deleted-list.js'));
const DAY = 86400000, ago = (days) => new Date(Date.now() - days * DAY), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const back = (m) => { m.away = false; m.hm._hostDownUntil?.clear(); }, goes = (m) => { m.away = true; m.hm._hostDownUntil?.clear(); };
/** the hub with one edit in the module that packs */
const hubWith = (from, to, name) => { const at = path.join(REPO, PACK_JS), own = require.cache[at].exports; require.cache[at].exports = copyOf(PACK_JS, from, to, name); try { return copyOf(HOSTS, "const PACK = require('./copy-pack.js');", "const PACK = require('./copy-pack.js') ;", name).HostManager; } finally { require.cache[at].exports = own; } };
const dirOf = (m) => path.join(COPIES, m.id), at = (m, c) => path.join(dirOf(m), `${c}.jsonl`), inFolder = (d, c) => { try { return fs.readdirSync(d).filter((n) => n.startsWith(c)).map((n) => n.slice(c.length)); } catch { return []; } };
const names = (m, c) => [...inFolder(dirOf(m), c), ...inFolder(path.join(dirOf(m), 'packed'), c).map((n) => `packed/${n}`)].sort().join(' '), PLAIN = '.jsonl .jsonl.meta', PACKED = 'packed/.jsonl.gz packed/.jsonl.meta';
const opened = (days, bytes = days) => (f) => fs.utimesSync(f, ago(days), ago(bytes));
/** a conversation there, looked at once: its copy is here, `days` unopened */
async function kept(m, { n = 2, days = 31, bytes = days, pad = '' } = {}) { const c = newId(); claude(c, turns(c, 1, n, pad)); await m.look(c); const r = `${at(m, c)}.meta`; fs.writeFileSync(r, J({ ...JSON.parse(fs.readFileSync(r, 'utf8')), landedAt: +ago(bytes) })); opened(days, bytes)(at(m, c)); return c; }

console.log('— ① the sweep: which one is packed, and which stays as it is');
{
  const scene = async (HM) => {
    const m = machine(hub, HM), long = await kept(m, { pad: 'the same words again '.repeat(400) }), text = fs.readFileSync(at(m, long)), daily = await kept(m, { days: 2, bytes: 90 }), young = await kept(m, { days: 29 }), still = await kept(m), X = newId();
    const meta = JSON.parse(fs.readFileSync(`${at(m, still)}.meta`, 'utf8')); fs.writeFileSync(`${at(m, still)}.meta`, J({ ...meta, stands: 'waits' }));   // (another file stood there, and did not land: src/copy-stands.js)
    put(farCodex, `rollout-2026-12-22T09-00-00-${X}.jsonl`, `${J({ timestamp: '2026-12-22T09:00:00.000Z', type: 'session_meta', payload: { id: X, session_id: X, cwd: CWD } })}\n`); await m.look(X, 'codex'); const cx = path.join(dirOf(m), 'codex', `${X}.jsonl`); opened(90)(cx);
    const helper = path.join(dirOf(m), 'agent-a1.jsonl'), lone = path.join(dirOf(m), `${newId()}.jsonl.meta`); for (const f of [helper, lone]) { fs.writeFileSync(f, '{}'); opened(31)(f); }
    for (const c of [long, daily, young, still]) opened(31)(`${at(m, c)}.meta`); opened(31)(at(m, long));   // (read here just now: a disk counts that as a use)
    const was = fs.statSync(at(m, long)), record = fs.readFileSync(`${at(m, long)}.meta`, 'utf8'); await m.hm.sweepJsonlCache(); const gz = PACK.packedName(at(m, long)), s = fs.existsSync(gz) ? fs.statSync(gz) : null;
    return { long: names(m, long), daily: names(m, daily), young: names(m, young), still: names(m, still), codex: fs.existsSync(cx), rest: [helper, lone].map((f) => fs.existsSync(f)), whole: !!s && zlib.gunzipSync(fs.readFileSync(gz)).equals(text), record: !!s && fs.readFileSync(path.join(path.dirname(gz), `${long}.jsonl.meta`), 'utf8') === record, less: !!s && s.size * 8 < text.length, time: !!s && Math.floor(s.mtimeMs) === Math.floor(was.mtimeMs), m, c: long };
  };
  const { m, c, ...g } = await scene();
  ok(g.long === PACKED && g.whole && g.less && g.time && g.record, 'one that nobody opened for thirty days: packed, word for word, in less than an eighth of the room, of the same time, its record beside it', g);
  ok(g.daily === PLAIN && g.young === PLAIN, 'one that was opened two days ago, though nothing came for ninety, and one of twenty-nine days: as they are', g);
  ok(g.still === PLAIN && g.codex, 'one that stands still because another file is there, and a Codex one: as they are', g);
  ok(!g.rest[0] && !g.rest[1], 'a helper\'s old file and a record with no copy go, as before', g.rest);
  const byBytes = await scene(hubWith('Math.max(s.atimeMs, s.mtimeMs)', 's.mtimeMs', 'by its bytes')); ok(byBytes.daily === PACKED, `RED (by the day its bytes came): one that was opened two days ago is packed: ${byBytes.daily}`, byBytes.daily);
  const gone = await scene(copyOf(HOSTS, "|| !require('./server/conversation-record.js').keepsCopies()) return true;", '|| true) return true;', 'removed as before').HostManager); ok(!/jsonl(?!\.meta)/.test(gone.long), `RED (removed, as before): nobody has it any more: «${gone.long}»`, gone.long);
  const metaGoes = await scene(copyOf(HOSTS, 'if (copy !== name && names.includes(copy)) return false; ', '', 'its record by its own age').HostManager); ok(metaGoes.young === '.jsonl', `RED (the record by its own age): a copy that stays loses it, and would be fetched whole again: ${metaGoes.young}`, metaGoes.young);
  // a person goes back to the VibeSpace of before: its sweep removes, by no name, whatever lies in the machine's own folder and is thirty days old
  const before = (dir) => { for (const n of fs.readdirSync(dir)) { const f = path.join(dir, n); try { if (fs.statSync(f).mtimeMs < Date.now() - 30 * DAY) fs.unlinkSync(f); } catch { /* a folder */ } } };
  opened(31)(path.join(dirOf(m), 'packed')); before(dirOf(m)); ok(names(m, c) === PACKED, 'an older VibeSpace sweeps that folder: the packed one stands', names(m, c));
  const beside = await scene(hubWith("path.join(folderOf(path.dirname(copy)), path.basename(copy))", 'copy', 'packed in its place')); before(dirOf(beside.m)); ok(beside.long.includes('.jsonl.gz') && names(beside.m, beside.c) === '', `RED (packed in its place: «${beside.long}»): an older VibeSpace removes the last there is`, names(beside.m, beside.c));
}
{
  const REC = require(path.join(REPO, 'src/server/conversation-record.js')), m = machine(hub), a = await kept(m), b = await kept(m); await m.hm.sweepJsonlCache(); const packed = names(m, a), c = await kept(m); opened(31)(`${at(m, c)}.meta`);
  REC.install({ keepsCopies: () => false }); try { await m.hm.sweepJsonlCache(); } finally { REC.install(null); }
  ok(packed === PACKED && !/\.jsonl( |$)/.test(names(m, c)) && names(m, b) === packed, 'where the person wants no copies kept: one goes after thirty days, as before, and what is kept already stays', { packed, c: names(m, c), b: names(m, b) });
}

console.log('— ② it is opened: as it was, whatever its machine says');
{
  const scene = async (HM, how) => {
    const m = machine(hub, HM), srv = server(hub, m), p = srv.page(), c = await kept(m, { n: 3 }), came = Math.floor(fs.statSync(at(m, c)).mtimeMs), ino = m.looks; let whole = 0; await m.hm.sweepJsonlCache(); const packed = names(m, c);
    if (how === 'away') goes(m); if (how === 'gone') m.gone = true; if (how === 'more') fs.appendFileSync(path.join(farClaude, `${c}.jsonl`), turns(c, 4, 4));
    const land = m.hm._landCacheWhole; if (land) m.hm._landCacheWhole = function (...a) { whole++; return land.apply(this, a); };
    const a = await p.open('a', c), then = names(m, c), s = fs.existsSync(at(m, c)) ? fs.statSync(at(m, c)) : null; m.gone = false; back(m);
    return { packed, drawn: drawn(a.messages), old: a.oldCopy ? `${a.oldCopy.why} ${a.oldCopy.of === came}` : 'fresh', then, used: !!s && Date.now() - PACK.usedAt(s) < 60000, came: !!s && Math.floor(s.mtimeMs) === came, looks: m.looks - ino, whole };
  };
  const WANT = { same: ['fresh', 3], away: ['silent true', 3], gone: ['gone true', 3], more: ['fresh', 4] }, g = {};
  for (const [how, [old, n]] of Object.entries(WANT)) { g[how] = await scene(undefined, how); ok(g[how].packed === PACKED && g[how].drawn === run(1, n) && g[how].old === old && g[how].then === PLAIN && g[how].used && (how === 'more' || g[how].came) && g[how].whole === 0, `${{ same: 'its machine answers, nothing newer', away: 'its machine is away', gone: 'its program has the file no more', more: 'something came since' }[how]}: ${g[how].drawn}, ${g[how].old}; it stands plain again, used today, and was not fetched whole`, g[how]); }
  const blind = copyOf(HOSTS, [['await this._copyReady(id, slot);\n    const h', 'const h'], ['lost = await this._copyReady(id, slot);', 'lost = null;']], null, 'never unpacked').HostManager, r = { away: await scene(blind, 'away'), gone: await scene(blind, 'gone') };
  ok(r.away.drawn === '' && r.gone.drawn === '', 'RED (never laid out): its machine away, or the file gone there: nothing is drawn', r);
  const alone = await scene(hubWith("await layRecord(recordOf(below(copy)), recordOf(copy)); await lay(copy,", 'await lay(copy,', 'without its record'), 'same'); ok(alone.whole === 1, `RED (laid out without its record): the machine's file is fetched whole for nothing (${alone.whole})`, alone);
  // two windows at once: one act, and each has all of it
  const m = machine(hub), srv = server(hub, m), c = await kept(m, { n: 3 }); await m.hm.sweepJsonlCache(); goes(m); const two = await Promise.all([srv.page().open('x', c), srv.page().open('y', c)]); ok(two.every((a) => drawn(a.messages) === run(1, 3)) && names(m, c) === PLAIN, 'two windows that open it at once: both have all of it', two.map((a) => drawn(a.messages)));
  back(m); const d = await kept(m, { n: 2, days: 5, bytes: 40 }); await PACK.ready(at(m, d)); const s = fs.statSync(at(m, d)); ok(Date.now() - s.atimeMs < 60000 && Date.now() - s.mtimeMs > 39 * DAY, 'an opening is a use, and the day its bytes came stands', { a: s.atimeMs, m: s.mtimeMs });
}

console.log('— ③ broken off in the middle, and what is not as it was packed');
{
  const m = machine(hub), c = await kept(m, { n: 3 }), text = fs.readFileSync(at(m, c)), gz = PACK.packedName(at(m, c)), old = new Date(Date.now() - process.uptime() * 1000 - 60000), folder = path.dirname(gz), cut = zlib.gzipSync(text.subarray(0, 90)); fs.mkdirSync(folder, { recursive: true });
  for (const f of [`${gz}.end-tmp`, `${at(m, c)}.end-tmp`, path.join(folder, `${c}.jsonl.meta.end-tmp`)]) { fs.writeFileSync(f, text.subarray(0, 50)); fs.utimesSync(f, old, old); } fs.writeFileSync(gz, cut); fs.writeFileSync(path.join(folder, `${c}.jsonl.meta`), '{}'); fs.writeFileSync(path.join(folder, `${newId()}.jsonl.meta`), '{}'); opened(3)(at(m, c));
  await m.hm.sweepJsonlCache(); ok(names(m, c) === PLAIN && fs.readFileSync(at(m, c)).equals(text) && !fs.readdirSync(folder).length, 'both stand, and what a stopped hub left beside them: the plain one is the truth, all else goes, and a record with nothing beside it', { names: names(m, c), folder: fs.readdirSync(folder) });
  const PART = ['zlib.createGzip())', "new (require('stream').Transform)({ transform(b, e, go) { go(null, zlib.gzipSync(b.subarray(0, 100))); } }))"], lies = async (P) => { const d = await kept(m), r = await P.pack(at(m, d)).then((x) => String(x), (e) => e.code || e.message); return { said: `${r}: ${names(m, d)}`, d }; };
  const short = await lies(copyOf(PACK_JS, ...PART, 'packed in part')); ok(short.said === `ECOPYPROOF: .jsonl .jsonl.meta packed/.jsonl.meta`, `what was packed is not all of it: the plain one stands (${short.said})`, short);
  const trusts = await lies(copyOf(PACK_JS, [PART, ['if (n !== was.size) throw', 'if (false) throw']], null, 'never counted')); ok(trusts.said === `true: ${PACKED}` && zlib.gunzipSync(fs.readFileSync(PACK.packedName(at(m, trusts.d)))).length === 100, 'RED (never counted): the plain one goes, and a hundred bytes are left', trusts);
  const grows = async (P) => { const d = await kept(m), F = fs.promises, { rename, stat } = F; let n = 0; const grow = () => fs.appendFileSync(at(m, d), 'a line that came meanwhile\n'); F.stat = async (f, ...a) => { if (f === at(m, d) && ++n === 2) grow(); return stat(f, ...a); }; F.rename = async (...a) => { if (n < 2 && a[1].endsWith('.gz')) grow(); return rename(...a); }; try { await P.pack(at(m, d)); } finally { Object.assign(F, { rename, stat }); } return names(m, d); };
  const grown = await grows(PACK), over = await grows(copyOf(PACK_JS, 'return !gone() && same(await look(copy), was);', 'return true;', 'not looked again')); ok(grown === PLAIN && over === PACKED, `one that grew meanwhile stays as it is: ${grown}; RED (not looked again): what came is lost: ${over}`, { grown, over });
  // one that cannot be laid out stays, its machine is asked as if none were here, and where that gives nothing the window says why
  const shut = async (how) => {
    const k = await kept(m, { n: 2 }); await m.hm.sweepJsonlCache(); goes(m); const F = fs.promises, { open } = F; if (how === 'broken') fs.truncateSync(PACK.packedName(at(m, k)), 30); else F.open = async (f, ...a) => { if (String(f).endsWith('.end-tmp')) throw Object.assign(new Error('no space left on device'), { code: 'ENOSPC', syscall: 'open' }); return open(f, ...a); };
    let none = null; try { none = await server(hub, m).page().open('k', k); } finally { F.open = open; } const then = names(m, k); back(m); const whole = await server(hub, m).page().open('k', k); return `${drawn(none.messages)}${none.historyNotLoaded ? (none.historyNotLoadedInfo || {}).readerCause : 'loaded'} · ${then.includes('packed/.jsonl.gz')} · ${drawn(whole.messages)}`;
  };
  const full = await shut('full'), broken = await shut('broken'); ok(full === `unwritten · true · ${run(1, 2)}` && broken === `unreadable · true · ${run(1, 2)}`, `this computer's disk is full: «${full}»; it is broken on the disk: «${broken}». It stays, and the conversation is there as soon as its machine answers`, { full, broken });
}

console.log('— ④ a person deletes the conversation: no name of it is left, also of one that is being packed just then, or that an older VibeSpace left here');
{
  const scene = async (HM, P = PACK) => {
    const m = machine(hub, HM), c = await kept(m, { pad: 'x'.repeat(3000) }), d = await kept(m); await m.hm.sweepJsonlCache(); const before = [names(m, c), names(m, d)]; await PACK.ready(at(m, d)); opened(31)(at(m, d));
    // the deletion has listed what there is, and then the packed one gets its name
    const F = fs.promises, { rename, readdir } = F; let drops = null, listed = null, named = null; const isListed = new Promise((r) => { listed = r; }), isNamed = new Promise((r) => { named = r; });
    F.readdir = async (dir, ...a) => { const l = await readdir(dir, ...a); if (drops && dir === path.join(dirOf(m), 'packed')) { listed(); await isNamed; } return l; };
    F.rename = async (from, to) => { if (!to.endsWith('.gz')) return rename(from, to); F.rename = rename; drops = m.hm.dropConversation([c, d]); await Promise.race([isListed, sleep(150)]); await rename(from, to); named(); };
    await P.pack(at(m, d)).catch(() => { }); Object.assign(F, { rename }); await drops; Object.assign(F, { readdir }); return { before, c: names(m, c), d: names(m, d) };
  };
  const g = await scene(); ok(g.before.every((x) => x === PACKED) && g.c === '' && g.d === '', 'the packed one, and the one that is being packed: nothing of them is left', g);
  const red = copyOf(HOSTS, 'await PACK.quiet((f) => named(path.basename(f))); ', '', 'not waited for').HostManager, r = await scene(red); ok(r.c === '' && /packed\/\.jsonl\.gz/.test(r.d), `RED (not waited for): of the one that was being packed there is left: ${r.d}`, r);
  const was = { goneLately: D.goneLately, goneSince: D.goneSince }; try {
    const m = machine(hub), c = await kept(m), d = await kept(m), e = await kept(m); D.goneLately = (id) => id === e; await m.hm.sweepJsonlCache(); const packed = [names(m, c), names(m, d)], not = names(m, e);
    const gone = new Map([[c, Date.now() - 10 * DAY], [d, Date.now() - 50 * DAY]]); D.goneSince = (id, p, t) => gone.has(id) && gone.get(id) > t; goes(m); const shown = await server(hub, m).page().open('o', c); back(m); await m.hm.sweepJsonlCache();
    ok(not === PLAIN && packed.every((x) => x === PACKED) && drawn(shown.messages) === '' && names(m, c) === '' && names(m, d) === PACKED, 'one that was deleted a moment ago is not packed; one that an older VibeSpace deleted, which knew nothing of that folder, is not laid out and goes; one that somebody opened again behind its deletion stays', { not, packed, shown: drawn(shown.messages), c: names(m, c), d: names(m, d) });
  } finally { Object.assign(D, was); }
}

console.log('— ⑤ its machine names it no more: its row stays in the list while its copy is here, and the window says what that machine answered');
{
  const KEPT = require(path.join(REPO, 'src/far-kept.js')), scene = async (HM) => {
    const m = machine(hub, HM), a = await kept(m, { days: 1 }), b = await kept(m, { days: 31 }), none = newId(), X = newId(); m.ssh = true; const ssh = m.hm._ssh; m.hm._ssh = async (h, cmd, o) => { const r = await ssh(h, cmd, o); return /LOCK/.test(cmd) ? String(r) : r; }; claude(none, turns(none, 1, 1));   // (one there that nobody opened here)
    put(farCodex, `rollout-2026-12-22T09-00-00-${X}.jsonl`, `${J({ timestamp: '2026-12-22T09:00:00.000Z', type: 'session_meta', payload: { id: X, session_id: X, cwd: CWD, originator: 'codex', cli_version: '0.153.0' } })}\n${J({ timestamp: '2026-12-22T09:00:01.000Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'VS-U1 go on' }] } })}\n`); await m.look(X, 'codex');
    const mine = new Map([[a, 'a'], [b, 'b'], [none, 'never opened'], [X, 'codex']]), said = async () => { const rows = await m.hm.discoverSessions(m.id, { ttlMs: 0 }), all = await m.hm.withKept(m.id, rows), of = (l) => l.filter((r) => mine.has(KEPT.idOf(r))).map((r) => `${mine.get(KEPT.idOf(r))}${r.ownCopy ? ', to be read' : ''}`).sort().join(' · '); return { there: of(rows), shown: of(all), row: all.find((r) => KEPT.idOf(r) === b) }; };
    const first = await said(); for (const c of [a, b, none]) fs.rmSync(path.join(farClaude, `${c}.jsonl`)); fs.rmSync(path.join(farCodex, `rollout-2026-12-22T09-00-00-${X}.jsonl`)); const gone = await said(); await m.hm.sweepJsonlCache(); const packed = names(m, b), again = await said();
    m.hm._copySeen?.clear();   // (the hub was started again since)
    const before = Date.now(), w = await server(hub, m).page().open('g', b), later = await said(), copies = m.hm.dataDir; m.hm.dataDir = path.join(copies, 'no-such'); fs.mkdirSync(path.join(copies, 'no-such', 'remote-jsonl'), { recursive: true }); fs.writeFileSync(path.join(copies, 'no-such', 'remote-jsonl', m.id), ''); const shut = await said(); m.hm.dataDir = copies; fs.rmSync(path.join(copies, 'no-such'), { recursive: true });
    await m.hm.dropConversation([b]); const dropped = await said(); claude(a, turns(a, 1, 2)); const back1 = await said(); return { first, gone, packed, again, later, shut, dropped, back: back1, w: `${drawn(w.messages)} ${w.oldCopy && w.oldCopy.why}`, old: !!w.oldCopy && w.oldCopy.at < before - 30 * DAY };
  };
  const g = await scene(), TWO = 'a, to be read · b, to be read'; ok(g.first.there === 'a · b · codex · never opened' && g.first.shown === g.first.there, 'while its files stand there the list is that machine\'s', g.first);
  ok(g.gone.there === '' && g.gone.shown === TWO && g.gone.row.status === 'remote-stopped' && g.gone.row.cwd === CWD, `its program has cleared them: ${g.gone.shown}; of one that nobody opened here, and of a Codex one, nothing is held`, g.gone);
  ok(g.packed === PACKED && g.again.shown === TWO, 'its copy lies packed by then: its row stands', g.again);
  ok(g.w === `${run(1, 2)} gone` && g.old && g.later.shown === TWO, 'the window is drawn from the copy, and says that it was not found there, and from when it is', { w: g.w, old: g.old });
  ok(g.shut.shown === '' && g.dropped.shown === 'a, to be read', 'a folder that gives no answer shows none of them and lets none go; one that a person deletes goes from the list', { shut: g.shut, dropped: g.dropped });
  ok(g.back.shown === 'a' && g.back.there === 'a', 'its file stands there again: the row is that machine\'s', g.back);
  // …AND A PRESS ON IT READS: its card, by each thing a press may be set to do, and Enter in the palette
  {
    if (!fs.existsSync(path.join(CHECKOUT, 'src/lib/build-version.js'))) fs.writeFileSync(path.join(REPO, 'src/lib/build-version.js'), "export const BUILD_VERSION = 'stand-in';\n");
    const PACER = 'src/lib/resume-pacer.js', LINE = "  if (s.ownCopy === true) return app.viewSession(s.sessionId, s.cwd, name, { ...opts, hostId: s.host || undefined });\n", FIELD = '        ownCopy: s.ownCopy === true || undefined,', redFile = path.join(REPO, 'src/lib/resume-pacer-red.js'); fs.writeFileSync(redFile, anchored(read(PACER), LINE, '', 'Enter resumes it'));
    const RP = await import(pathToFileURL(path.join(REPO, PACER)).href), RED = await import(pathToFileURL(redFile).href), AM = await import(pathToFileURL(path.join(REPO, 'src/lib/agent-meta.js')).href);
    const piece = (file, head, end, how = (x) => x) => { const src = how(read(file)), i = src.indexOf(head), j = src.indexOf(end, i); if (i < 0 || j < 0) throw new Error(`${file}: not in the source: ${head}`); return src.slice(i, j + end.length); };
    const there = new Function(`${piece('src/lib/window-standing-view.js', 'export const statusThere = ', ');\n').replace('export ', '')} return statusThere;`)(), cardBy = (how) => new Function('statusThere', `return ({${piece('src/lib/sidebar-workbench.js', '    _remoteToCardSession(s) {', '\n    },\n', how)}})._remoteToCardSession;`)(there);
    const optsOf = new Function('wayBackOf', `${piece('src/lib/session-card.js', 'function agentOptsOf(s) {', '\n}\n')} return agentOptsOf;`)(RP.wayBackOf), PRESS = piece('src/lib/session-card.js', "  const clickBehavior = settings?.get('sessionCard.clickBehavior')", '\n    }\n  }\n').replace('const clickBehavior', 'const card = { style: {} }, clickBehavior');
    const make = new Function('windowOf', 'windowRowOf', 'enterRow', 'app', 's', 'agentOpts', 'settings', 'customName', 'ownName', 'expandedCardId', 'onExpandToggle', 'tr', `${PRESS}\nreturn card;`), did = (act) => { const out = [], note = (what) => (id, cwd, name, o) => { out.push(`${what} ${id === g.gone.row.sessionId ? 'it' : id} on ${o.hostId === g.gone.row.host ? 'its machine' : o.hostId}`); }; act({ viewSession: note('reads'), resumeSession: note('resumes'), sidebar: { _allSessions: [] } }); return out.join(); };
    const press = (card) => ['focus', 'flash', 'goto'].map((does) => did((app) => make(RP.windowOf, RP.windowRowOf, RP.enterRow, app, card, optsOf(card), { get: () => does }, '', 'a name', null, () => { }, (x) => x).onclick({ target: { closest: () => null } }))), row = g.gone.row, card = cardBy().call({}, row), plain = cardBy((x) => anchored(x, FIELD, '', 'the mark lost on its way')).call({}, row), lists = { ...row, backendSessionId: row.sessionId, status: there(row) };
    const READS = 'reads it on its machine', RESUMES = 'resumes it on its machine', got = { card: press(card), red: press(plain), enter: did((app) => RP.enterRow(app, lists, 'a name')), redEnter: did((app) => RED.enterRow(app, lists, 'a name')), fork: [AM.forkCannotBeMade(card, null), AM.forkCannotBeMade(plain, null)], own: did((app) => RP.enterRow(app, { ...lists, ownCopy: undefined }, 'a name')) };
    ok(card.status === 'stopped' && got.card.every((x) => x === READS) && got.fork[0] === true, 'a press on its card reads it, whatever a press is set to do, and it has no Fork', got);
    ok(got.red.every((x) => x === RESUMES) && got.fork[1] === false, `RED (the mark lost on its way to the card): a press starts its program there, which does not find it: ${got.red[0]}`, got);
    ok(got.enter === READS && got.own === RESUMES && got.redEnter === RESUMES, `Enter in the palette reads it, and goes on with any other that is stopped there; RED (not asked): ${got.redEnter}`, got);
  }
  const red = await scene(copyOf(HOSTS, '...(kept.length ? { kept } : {})', '', 'not held').HostManager); ok(red.gone.shown === '' && red.w.endsWith('gone'), 'RED (not held): the card goes with the file there, and the full search alone finds it', red.gone);
  const claims = await scene(copyOf(HOSTS, 'said.replaced || said.gone)) seenNow(', 'said.replaced)) seenNow(', 'looked at now').HostManager); ok(!claims.old, 'RED (a look that found no file taken for one that read it): the copy is called one of today', claims.w);
  const rows = Array.from({ length: 1200 }, (_, i) => ({ sessionId: `c${i}`, mtime: i, pid: 7, stale: true, status: 'remote-running' })), h = KEPT.held({ sessions: [...rows, { sessionId: 'h', agentKind: 'subagent' }] }, [], { clears: () => true }); ok(h.length === KEPT.MOST && h[0].sessionId === 'c1199' && !('pid' in h[0]) && !('stale' in h[0]) && h[0].status === 'remote-stopped' && !h.some((r) => r.sessionId === 'h'), 'the newest thousand, each as one that does not run; a helper\'s is none of them', h[0]);
}
report('copy-pack');
