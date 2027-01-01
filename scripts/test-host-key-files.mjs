#!/usr/bin/env node
// test-host-key-files — THE MACHINES' PRIVATE KEYS ON THE DISK (lane bl-accounts, 主开发 r15780; B-574d: the last writes of
// src/hosts.js on the hub's loop). A pasted key, an import's keys, VibeSpace's own key and the host-key pin files are written
// OFF the loop (src/ssh-key-files.js, src/host-keys.js landPinFile). Each law with its RED copy:
//   §1 CLOSED FROM ITS FIRST BYTE: the folder is its owner's alone before a file is made in it, the file is made new and closed
//      in one call — read at the moment it exists with no byte in it, under an umask that hides nothing
//   §2 a machine refused after its key landed leaves no file · §3 an import whose key k of N fails leaves the folder and the
//      list exactly as they were · §4 a STOP between the keys and the list, read as a restart reads it: the landing's note takes
//      the keys no record names, never one younger than a landing in flight, never one a record names
//   §5 a list that was LOST takes no key; a data folder that MOVED (its records spell the older path) loses none; the sweep's own guards;
//      one asked before the kept copies of a torn list are read takes nothing and asks again by itself
//   §6 a key never lands over a file a record names · §7 a removal: by the record, not by
//      the name; a machine an import brought back, and a storage row that logs in with the key, keep it
//   §8 VibeSpace's own key: two presses, one key; a private key without its public half is refused, never asked about; a maker ended leaves none
//   §9 a pin file: the last record's word, and a dial during an import meets its own key · §10 not one write on the loop
//   §11 a file from ANOTHER computer brings its keys · §12 the import route's order, its refusals · §13 a disk that stops answering holds no
//   act of a person · §14 the key's bytes are said nowhere
// Run: node scripts/test-host-key-files.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { scratchDir, anchored, landingWriter } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const SCR = scratchDir('host-key-files');
process.on('exit', () => { try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { /* gone */ } });
const HOME = path.join(SCR, 'home'); fs.mkdirSync(HOME); process.env.HOME = HOME;
const KF = require('../src/ssh-key-files.js'), HK = require('../src/host-keys.js');
const { HostManager } = require('../src/hosts.js');
const KSRC = read('src/ssh-key-files.js'), HSRC = read('src/hosts.js'), PSRC = read('src/routes/persistence.js');
const M = mutantCopies('host-key-files', REPO);

// every line the product says while this suite runs, and what it wrote, ran and answered with a key in hand (§14 reads them)
const SAID = [], SEEN = {};
for (const k of ['log', 'warn', 'error']) { const real = console[k]; console[k] = (...a) => { SAID.push(a.map((x) => (x && x.stack) || String(x)).join(' ')); real.apply(console, a); }; }

/** a private key's text, built here (its armor is never a literal); MARK rides every body */
const MARK = 'VsKeyBody' + crypto.randomBytes(6).toString('hex');
const ARMOR = (w) => `-----${w} RSA PRIV` + 'ATE KEY-----';
const keyText = (n) => `${ARMOR('BEGIN')}\n${MARK}${String(n).padStart(4, '0')}\n${ARMOR('END')}\n`;
const blob = (fill) => { const t = Buffer.from('ssh-ed25519'), b = Buffer.alloc(8 + t.length + 32, fill); b.writeUInt32BE(t.length, 0); t.copy(b, 4); b.writeUInt32BE(32, 4 + t.length); return b.toString('base64'); };
const pinOf = (key) => [{ type: 'ssh-ed25519', key, fp: HK.fingerprintOf(key) }];

const ls = (d) => { try { return fs.readdirSync(d).filter((n) => /\.(key|landing)$/.test(n)).sort(); } catch { return []; } };
const modeOf = (f) => (fs.statSync(f).mode & 0o777).toString(8);
const textOf = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
const tick = () => new Promise((r) => setImmediate(r));
const until = async (is, ms = 10000) => { for (const t0 = Date.now(); !is() && Date.now() - t0 < ms;) await new Promise((r) => setTimeout(r, 5)); return is(); };
/** a sweep, asked once the kept copies beside hosts.json are read: until then any machine may be named there, and a key that should go waits for the next sweep (§5's early ask) */
const swept = async (hm) => { if (!(await until(() => hm.copiesRead()))) ok(false, 'the kept copies beside hosts.json were read within ten seconds of the start (the sweep below is asked without them)'); return hm.sweepKeyFiles(); };
/** the landings' notes of a world, older than any landing in flight */
const age = (w) => { for (const f of ls(w.ssh)) if (f.endsWith('.landing')) { const t = new Date(Date.now() - KF.NOTE_YOUNG_MS - 1000); fs.utimesSync(path.join(w.ssh, f), t, t); } };
/** hosts.js over a changed key module and / or changed itself → its HostManager */
const hostsWith = (tag, { kf = null, hs = null }) => {
  let h = HSRC;
  if (kf) h = anchored(h, "const KF = require('./ssh-key-files.js');", `const KF = require(${JSON.stringify(M.write('src/ssh-key-files.js', kf(KSRC), tag + '-kf'))});`, tag + '-door');
  if (hs) h = hs(h);
  return M.load('src/hosts.js', h, tag).HostManager;
};
/** a machine's record, with its key file standing when `key` is given */
const rec = (dir, id, name, { key = null, file = `${id}.key`, ...more } = {}) => {
  let keyPath = null;
  if (key) { fs.mkdirSync(path.join(dir, 'ssh'), { recursive: true, mode: 0o700 }); keyPath = path.join(dir, 'ssh', file); fs.writeFileSync(keyPath, key, { mode: 0o600 }); }
  return { id, name, user: 'u', host: `${name}.example.test`, port: 22, keyPath, keySource: key ? 'imported' : 'default', ...more };
};
/** a hub's machines over a folder of its own. `hosts(dir)` = the list hosts.json holds at the start; a writer that lands at the call */
const world = (HM, tag, hosts = null) => {
  const dir = path.join(SCR, tag); fs.mkdirSync(dir, { recursive: true });
  if (hosts) fs.writeFileSync(path.join(dir, 'hosts.json'), JSON.stringify({ hosts: hosts(dir) }));
  return start(HM, dir);
};
const start = (HM, dir) => { const hm = new HM({ dataDir: dir }); hm._storeWriter = landingWriter(); hm._dropped = 0; hm._dropConnections = () => { hm._dropped++; };   // (counted: no ssh is started here)
  return { dir, ssh: path.join(dir, 'ssh'), hm, onDisk: () => JSON.parse(textOf(path.join(dir, 'hosts.json')) || '{"hosts":[]}').hosts }; };
/** a store writer that lands only when told: what a stop finds is what `land()` had not written yet */
const heldWriter = () => {
  let owed = null, waits = [];
  return {
    dirty: (file, o) => { owed = { file, o }; }, durable: () => (owed ? new Promise((r) => waits.push(r)) : Promise.resolve(true)),
    pending: () => !!owed, flushSync: () => ({ written: [], left: [] }), whyNotDurable: () => null, forget: () => { },
    land: () => { if (owed) fs.writeFileSync(owed.file, owed.o.produce()); owed = null; const w = waits; waits = []; for (const r of w) r(true); },
  };
};
/** a store writer of a disk that takes nothing */
const refusingWriter = () => ({ dirty() { }, durable: async () => false, pending: () => true, flushSync: () => ({ written: [], left: [] }), whyNotDurable: () => null, forget() { } });
/** every file the promises door opens: `before(p, flags, mode)` may wait or throw, `after(p, fh, flags)` sees the file before a byte is in it */
const onOpen = ({ before = null, after = null }) => {
  const o = fs.promises.open;
  fs.promises.open = async function (p, fl, mode) { if (before) await before(String(p), fl, mode); const fh = await o.call(fs.promises, p, fl, mode); if (after) after(String(p), fh, fl); return fh; };
  return () => { fs.promises.open = o; };
};
const thrownBy = async (fn) => { try { await fn(); return null; } catch (e) { return e; } };
const refuse = (code) => { throw Object.assign(new Error(`a placed ${code}`), { code }); };
const bundleOf = (dir, rows) => ({ hosts: rows.map(([id, name, , more = {}]) => ({ id, name, user: 'u', host: `${name}.example.test`, port: 22, keyPath: path.join(dir, 'ssh', `${id}.key`), keySource: 'imported', ...more })), keys: Object.fromEntries(rows.filter((r) => r[2]).map(([id, , key]) => [id, key])) });

console.log('§1 closed from its first byte: the folder first, then a new file made closed in one call');
{
  const firstByte = async (HM, tag) => {
    const w = world(HM, tag); fs.mkdirSync(w.ssh); fs.chmodSync(w.ssh, 0o755);   // a folder a copy left open
    const um = process.umask(0), seen = [];
    const back = onOpen({ after: (p, fh, fl) => { if (p.startsWith(w.ssh)) seen.push(`${p.endsWith('.key') ? 'key' : 'note'} ${fl} ${modeOf(p)} ${fs.statSync(p).size} in ${modeOf(w.ssh)}`); } });
    let id; try { id = await w.hm.addWithKey({ name: 'box', user: 'u', host: 'box.example.test', privateKey: keyText(1) }); } finally { back(); process.umask(um); }
    const r = w.hm.get(id);
    return { seen, bytes: textOf(r.keyPath) === keyText(1), source: r.keySource, own: path.dirname(r.keyPath) === w.ssh };
  };
  const t = await firstByte(HostManager, '1-tip');
  ok(t.seen.join(' · ') === 'note wx 600 0 in 700 · key wx 600 0 in 700' && t.bytes && t.own && t.source === 'imported',
    'at the moment the key\'s file exists with no byte in it, it is new (wx) and 0600 in a folder that is 0700 — under an umask that hides nothing, in a folder a copy had left open; then it holds the pasted key and the machine names it', t);
  const later = await firstByte(hostsWith('1-later', { kf: (s) => anchored(s, "  const fh = await fsp.open(file, 'wx', 0o600);", "  const fh = await fsp.open(file, 'wx', 0o666); setImmediate(() => { try { fs.chmodSync(file, 0o600); } catch { } });", '1-later') }), '1-later');
  const open = await firstByte(hostsWith('1-folder', { kf: (s) => anchored(s, '  try { await fsp.chmod(dir, 0o700); }', '  try { }', '1-folder') }), '1-folder');
  ok(later.seen.some((x) => x === 'key wx 666 0 in 700') && open.seen.some((x) => x === 'key wx 600 0 in 755'), 'RED: a file made and THEN closed is open at that moment (666), and a folder that is not closed first stands open around the key (755)', { later: later.seen, open: open.seen });
}

console.log('§2 a machine refused after its key landed leaves nothing');
{
  const refusedLate = async (HM, tag) => {
    const w = world(HM, tag); let once = false;
    const back = onOpen({ before: (p) => { if (p.endsWith('.key') && !once) { once = true; w.hm.add({ name: 'Box', user: 'u', host: 'first.example.test' }); } } });
    let e; try { e = await thrownBy(() => w.hm.addWithKey({ name: 'Box', user: 'u', host: 'second.example.test', privateKey: keyText(2) })); } finally { back(); }
    return { code: e && e.code, left: ls(w.ssh).length, machines: w.hm.list().map((h) => h.host).join() };
  };
  const t = await refusedLate(HostManager, '2-tip');
  ok(t.code === 'host-name-taken' && t.left === 0 && t.machines === 'first.example.test', 'its name was taken while its key was on its way to the disk: refused by name, the first machine stands, no key file and no note is left', t);
  const r = await refusedLate(hostsWith('2-red', { hs: (s) => anchored(s, 'catch (e) { await l.undo(); throw e; }', 'catch (e) { throw e; }', '2-red') }), '2-red');
  ok(r.code === 'host-name-taken' && r.left === 2, 'RED: a copy that takes nothing back leaves the key of a machine nobody has', r);
  const w = world(HostManager, '2-early'), e = await thrownBy(() => w.hm.addWithKey({ name: 'x', user: 'u', host: '-bad', privateKey: keyText(2) }));
  ok(!!e && !fs.existsSync(w.ssh), 'what can be refused before a file is made is (an address no ssh takes): the folder is not even there');
}

console.log('§3 an import: key k of N fails, every landed one goes, the list stands');
{
  const kOfN = async (HM, tag, where) => {
    const w = world(HM, tag, (d) => [rec(d, 'host-old', 'old', { key: keyText(30) })]);
    const listed = JSON.stringify(w.hm.list().map((h) => [h.id, h.keyPath])), disk = textOf(path.join(w.dir, 'hosts.json')); let n = 0;
    const b = bundleOf(w.dir, [['host-a', 'a', keyText(31)], ['host-b', 'b', keyText(32)], ['host-c', 'c', keyText(33)]]);
    const back = onOpen({ before: (p) => { if (where === 'open' && p.endsWith('.key') && ++n === 3) refuse('ENOSPC'); }, after: (p, fh) => { if (where === 'sync' && p.endsWith('.key') && ++n === 3) fh.sync = async () => refuse('EIO'); } });
    let e; try { e = await thrownBy(() => w.hm.landBundle(b)); } finally { back(); }
    return { code: e && `${e.code} ${e.errCode}`, left: ls(w.ssh), same: JSON.stringify(w.hm.list().map((h) => [h.id, h.keyPath])) === listed && textOf(path.join(w.dir, 'hosts.json')) === disk, old: textOf(path.join(w.ssh, 'host-old.key')) === keyText(30) };
  };
  const full = await kOfN(HostManager, '3-open', 'open'), cut = await kOfN(HostManager, '3-sync', 'sync');
  ok(full.code === 'key-not-written ENOSPC' && full.left.join() === 'host-old.key' && full.same && full.old && cut.code === 'key-not-written EIO' && cut.left.join() === 'host-old.key' && cut.same && cut.old,
    'the third of three keys is refused by the disk (no room; and a file made whose bytes were not taken): the first two are gone again with it and its note, the list and hosts.json are as they were, the standing machine keeps its key', { full, cut });
  const r = await kOfN(hostsWith('3-red', { kf: (s) => anchored(s, 'for (const f of made.splice(0)) if (!(await gone(f))) all = false;', 'made.splice(0);', '3-red') }), '3-red', 'open');
  ok(r.left.join() === 'host-a.key,host-b.key,host-old.key', 'RED: a copy that takes nothing back leaves two private keys no record names', r);
}

console.log('§4 a stop between the keys and the list, read as a restart reads it');
{
  const b = (dir) => bundleOf(dir, [['host-a', 'a', keyText(41)], ['host-old', 'old', keyText(42)]]);
  const stopped = async (HM, tag) => {
    const w0 = world(HM, tag, (d) => [rec(d, 'host-old', 'old', { key: keyText(40) })]);
    await w0.hm.landBundle(b(w0.dir));   // …and the hub stops here: nothing of it is on the list
    const w1 = start(HM, w0.dir), at = ls(w1.ssh).length, young = await swept(w1.hm), kept = ls(w1.ssh).length;
    age(w1);
    const w2 = start(HM, w0.dir), old = await swept(w2.hm);
    return { at, young, kept, old, left: ls(w2.ssh), list: w2.hm.list().map((h) => h.id).join(), key: textOf(w2.hm.get('host-old').keyPath) === keyText(40) };
  };
  const t = await stopped(HostManager, '4-tip');
  ok(t.at === 4 && t.young.gone === 0 && t.young.owed === 1 && t.kept === 4 && t.old.gone === 2 && t.old.owed === 0 && t.left.join() === 'host-old.key' && t.list === 'host-old' && t.key,
    'the restart reads the list as it was (one machine, its own key); a landing younger than ten minutes may be in flight and is left; then both keys no record names go, and their note; the machine\'s own key stays', t);
  const r = await stopped(hostsWith('4-red', { kf: (s) => anchored(s, "      await fresh(note, plan.map((p) => path.basename(p.file) + '\\n').join(''));\n", '', '4-red') }), '4-red');
  ok(r.old.gone < 2 && r.left.some((f) => f.includes('host-a')), 'RED: with no note before the first key, the key of a machine the list never knew stays for good', r);
  // the other side of the list: it is on the disk, the note is not gone yet
  const w0 = world(HostManager, '4-after', (d) => [rec(d, 'host-old', 'old', { key: keyText(40) })]);
  const l = await w0.hm.landBundle(b(w0.dir)), note = ls(w0.ssh).find((f) => f.endsWith('.landing')), noteText = textOf(path.join(w0.ssh, note));
  SEEN.note = noteText;
  await w0.hm.importBundle(b(w0.dir), l).after;
  fs.writeFileSync(path.join(w0.ssh, note), noteText, { mode: 0o600 }); age(w0);
  const w1 = start(HostManager, w0.dir), s = await swept(w1.hm), keys = w1.hm.list().map((h) => textOf(h.keyPath));
  ok(s.gone === 0 && s.owed === 0 && keys.length === 2 && keys[0] === keyText(41) && keys[1] === keyText(42) && ls(w1.ssh).every((f) => f.endsWith('.key')), 'stopped after the list landed: every key its record names stays, only the note goes', { s, left: ls(w1.ssh) });
  // …and hosts.json that does not reach the disk at all: the note stands until it does, and a stop before that leaves no key behind
  const owing = async (HM, tag) => {
    const w0 = world(HM, tag); w0.hm._storeWriter = refusingWriter();
    const id = await w0.hm.addWithKey({ name: 'late', user: 'u', host: 'late.example.test', privateKey: keyText(43) });
    await until(() => w0.hm._keySweepT || !ls(w0.ssh).some((f) => f.endsWith('.landing')));
    const note2 = ls(w0.ssh).filter((f) => f.endsWith('.landing')).length, asked = !!w0.hm._keySweepT; clearTimeout(w0.hm._keySweepT); w0.hm._keySweepT = null; age(w0);
    const cut = path.join(SCR, `${tag}-cut`); fs.cpSync(w0.dir, cut, { recursive: true, preserveTimestamps: true });   // the hub stops here…
    const w2 = start(HM, cut), stop = await swept(w2.hm);
    w0.hm._storeWriter = landingWriter(); w0.hm._save(); const on = await swept(w0.hm);   // …or runs on, and the list lands
    return { note: note2, asked, stop, stopLeft: ls(w2.ssh).length, on, left: ls(w0.ssh).length, key: textOf(w0.hm.get(id).keyPath) === keyText(43) };
  };
  const o = await owing(HostManager, '4-owed'), or = await owing(hostsWith('4-owed-red', { hs: (x) => anchored(x, 'if (on) await l.settle(); else { l.leave(); this._sweepKeysLater(); }', 'await l.settle();', '4-owed-red') }), '4-owed-red');
  ok(o.note === 1 && o.asked && o.stop.gone === 1 && o.stopLeft === 0 && o.on.gone === 0 && o.left === 1 && o.key, 'hosts.json is not on the disk after a landing: the note stands and a later pass is asked; a stop then leaves a key the next start takes, and the list landed after all keeps it (only the note goes)', o);
  ok(or.note === 0 && or.stop.gone === 0 && or.stop.strays === 1 && or.stopLeft === 1, 'RED: a note that goes before the list is on the disk leaves the key of a machine nobody has, for good', or);
}

console.log('§5 a list that was lost takes no key; what a person removed, or an import replaced, goes');
{
  const lost = async (HM, tag) => {
    const w0 = world(HM, tag, (d) => [rec(d, 'host-a', 'a', { key: keyText(51) }), rec(d, 'host-b', 'b', { key: keyText(52) })]);
    fs.unlinkSync(path.join(w0.dir, 'hosts.json'));
    const w = start(HM, w0.dir), s = await swept(w.hm);
    return { s, left: ls(w.ssh).join() };
  };
  const t = await lost(HostManager, '5-tip');
  ok(t.s.gone === 0 && t.s.strays === 2 && t.left === 'host-a.key,host-b.key', 'hosts.json is gone: the list knows neither machine, and both keys stay (counted, said once)', t);
  const r = await lost(hostsWith('5-red', { kf: (s) => anchored(s, 'if (at === undefined ? !removed(m[1]) :', 'if (at === undefined ? false :', '5-red') }), '5-red');
  ok(r.s.gone === 2 && r.left === '', 'RED: a sweep by the list\'s silence takes both keys for good', r);
  // a stop between the list and the key's own removal: the list on disk says it
  const w = world(HostManager, '5-removed', (d) => [rec(d, 'host-b', 'b', { key: keyText(54), file: 'k0123456789ab.host-b.key' }), rec(d, 'host-s', 's')]);
  for (const id of ['host-a', 'host-b', 'host-s', 'host-r']) fs.writeFileSync(path.join(w.ssh, `${id}.key`), keyText(55), { mode: 0o600 });
  fs.writeFileSync(path.join(w.ssh, 'id_ed25519'), 'own'); fs.writeFileSync(path.join(w.ssh, 'notes.key'), 'a person\'s file');
  w.hm._noteRemoved('host-a'); w.hm._noteRemoved('host-r'); w.hm._save();
  w.hm.keyNamedElsewhere = (f) => f.endsWith('/host-r.key');   // a storage row logs in with this one
  const s = await swept(w.hm);
  ok(s.gone === 3 && ls(w.ssh).join() === 'host-r.key,k0123456789ab.host-b.key,notes.key' && textOf(path.join(w.ssh, 'id_ed25519')) === 'own',
    'the key of a machine a person removed goes, and the one an import replaced, and that of a machine listed with none; one a storage row logs in with stays, and so does every file that is not a machine\'s key by its name', { s, left: ls(w.ssh) });

  // THE DATA FOLDER MOVED (round 533, a must): hosts.json and mounts.json hold whole paths, spelled as the folder was when they were written
  const MMF = require('../src/mounts.js').MountManager.prototype.namesKeyFile, byRow = (fn, keyPath) => (f) => fn.call({ unreadWords: () => null, tornCopy: () => null, _state: { mounts: [{ keyPath }] } }, f);
  const moved = async (HM, tag, { link = true, names = MMF } = {}) => {
    const w0 = world(HM, `${tag}-old`, (d) => [rec(d, 'host-a', 'a', { key: keyText(56) }), rec(d, 'host-b', 'b', { key: keyText(57), file: 'k0123456789ab.host-b.key' })]), now = path.join(SCR, `${tag}-new`);
    for (const id of ['host-r', 'host-q']) { fs.writeFileSync(path.join(w0.ssh, `${id}.key`), keyText(58), { mode: 0o600 }); w0.hm._noteRemoved(id); }
    w0.hm._save(); fs.renameSync(w0.dir, now); if (link) fs.symlinkSync(now, w0.dir);
    const w1 = start(HM, now); w1.hm.keyNamedElsewhere = byRow(names, path.join(w0.ssh, 'host-r.key'));   // a storage made from the removed machine host-r, by the older spelling
    const s1 = await swept(w1.hm);
    return { s: s1, left: ls(w1.ssh).join(), dial: textOf(w1.hm.get('host-a').keyPath) === keyText(56) && textOf(w1.hm.get('host-b').keyPath) === keyText(57) };
  };
  const KEPT3 = 'host-a.key,host-r.key,k0123456789ab.host-b.key', mv = await moved(HostManager, '5-moved'), bare = await moved(HostManager, '5-bare', { link: false });
  ok(mv.s.gone === 1 && mv.s.strays === 2 && mv.left === KEPT3 && mv.dial && bare.s.gone === 1 && bare.left === KEPT3,
    'the data folder moved, a link left behind or not: every listed machine keeps its key (a dial reads it through the link), counted; so does the storage of a removed machine; only the key nobody names goes', { mv, bare });
  const GROUND = 'at !== null && (path.dirname(at) !== this.dir || !there.has(path.basename(at)))', TIP = '(!!at && !!this.idOf(at) && !there.has(path.basename(at)))';
  const ground = (x) => anchored(x, GROUND, TIP, '5-ground'), spelled = (x) => anchored(x, 'KF.namesKey(h.keyPath, file)', 'h.keyPath === file', '5-spelled');
  const both = await moved(hostsWith('5-both-red', { kf: ground, hs: spelled }), '5-both-red'), one = await moved(hostsWith('5-one', { kf: ground }), '5-one'), two = await moved(hostsWith('5-two', { hs: spelled }), '5-two');
  ok(both.s.gone === 3 && !both.dial && one.left === KEPT3 && two.left === KEPT3, 'RED: a path compared letter by letter on both grounds takes the very keys the machines dial with; either ground alone keeps them', { both, one: one.left, two: two.left });
  const rowRed = await moved(HostManager, '5-row-red', { names: M.load('src/mounts.js', anchored(read('src/mounts.js'), 'path.basename(m.keyPath) === name', 'm.keyPath === file', '5-row-red'), '5-row-red').MountManager.prototype.namesKeyFile });
  ok(!rowRed.left.includes('host-r.key'), 'RED: a storage row compared letter by letter loses the key it logs in with', rowRed.left);

  // ASKED BEFORE THE KEPT COPIES OF A TORN LIST ARE READ: any machine may be named there, so nothing goes — and the hub asks again BY ITSELF (its own
  // clock, ten minutes, made short here), so an early ask leaves no key for good. Their first read is held; the folder is one no start has read
  const early = async (HM, tag) => {
    const w0 = world(HM, tag); await w0.hm.landBundle(bundleOf(w0.dir, [['host-a', 'a', keyText(50)]])); age(w0);
    const at = path.join(SCR, `${tag}-at`); fs.cpSync(w0.dir, at, { recursive: true, preserveTimestamps: true });   // the hub stopped there, before its list
    const real = fs.promises.readdir, wait = KF.NOTE_YOUNG_MS; let free = null, w = null; const held = new Promise((r) => { free = r; });
    fs.promises.readdir = async function (d, ...a) { if (String(d) === at) await held; return real.call(fs.promises, d, ...a); };
    try {
      w = start(HM, at); KF.NOTE_YOUNG_MS = -990;   // the next ask comes 10 ms on (the note is old by the module's own bound, which this does not move)
      const unread = !w.hm.copiesRead(), first = await w.hm.sweepKeyFiles(), again = !!w.hm._keySweepT, stood = ls(w.ssh).length;
      free(); const copies = await until(() => w.hm.copiesRead());
      if (again) await until(() => !ls(w.ssh).length);   // no one asks here: the hub's own next ask takes them
      return { unread, first, again, stood, copies, left: ls(w.ssh).length };
    } finally { free(); fs.promises.readdir = real; KF.NOTE_YOUNG_MS = wait; if (w) clearTimeout(w.hm._keySweepT); }
  };
  const e = await early(HostManager, '5-early'), er = await early(hostsWith('5-early-red', { hs: (x) => anchored(x, '      if (r.owed) this._sweepKeysLater();\n', '', '5-early-red') }), '5-early-red');
  ok(e.unread && e.first.gone === 0 && e.first.owed === 1 && e.stood === 2 && e.again && e.copies && e.left === 0, 'asked before the kept copies were read, a sweep takes nothing and asks again by itself: once they are read, the key of a machine nobody has goes, and its note, with no one asking', e);
  ok(er.unread && er.first.gone === 0 && er.stood === 2 && !er.again && er.copies && er.left === 2, 'RED: a sweep that asks for no later one after an early ask leaves that key for good', er);

  // THE SWEEP's OWN GUARDS: a list that is held, a landing in flight here, a kept copy of a torn list, a storage list that cannot tell
  const guard = async (HM, tag, how) => {
    const w = world(HM, tag, (d) => [rec(d, 'host-old', 'old', { key: keyText(59) })]), l = await w.hm.landBundle(bundleOf(w.dir, [['host-a', 'a', keyText(59)]])); age(w);
    const at = how === 'flight' ? w : start(HM, w.dir), hm = at.hm;   // `flight`: the landing is this very hub's; else a stop, and the next start
    if (how === 'held') Object.defineProperty(hm, '_unread', { get: () => ({ code: 'EIO', at: 0 }), configurable: true });
    if (how === 'copy') hm.namedByCopy = (id) => (id === 'host-a' ? { id } : null);
    if (how === 'tell') hm.keyNamedElsewhere = () => null;
    const s1 = await swept(hm), left = ls(at.ssh).length;
    delete hm._unread; delete hm.namedByCopy; hm.keyNamedElsewhere = () => false; if (how === 'flight') l.leave();
    const s2 = await swept(hm); clearTimeout(hm._keySweepT);
    return { gone: s1 && s1.gone, left, then: s2.gone, end: ls(at.ssh).join() };
  };
  const reds = {
    held: { hs: (x) => anchored(anchored(x, 'if (this._unread || !(await this.persisted())) {', 'if (false) {', '5-held-a'), '    if (this._unread) return null;\n    return typeof this.keyNamedElsewhere', '    return typeof this.keyNamedElsewhere', '5-held-b') },
    flight: { kf: (x) => anchored(x, 'held(file) { for (const l of this._landings) if (l.holds.has(file)) return true; return false; }', 'held(file) { return false; }', '5-flight') },
    copy: { kf: (x) => anchored(x, '      if (copied(KEY_NAME.exec(n)[1])) return false;\n', '', '5-copy') },
    tell: { kf: (x) => anchored(x, 'return this.named(file) === true;', 'return this.named(file) !== false;', '5-tell') },
  };
  const g = {}, gr = {};
  for (const how of Object.keys(reds)) { g[how] = await guard(HostManager, `5-g-${how}`, how); gr[how] = await guard(hostsWith(`5-r-${how}`, reds[how]), `5-r-${how}`, how); }
  ok(Object.values(g).every((x) => !x.gone && x.left === 3 && x.then === 1 && x.end === 'host-old.key') && g.held.gone === null, 'an old note is not acted on while hosts.json is held, while its landing is in flight here, while a kept copy of a torn list names the machine, or while the storage list cannot tell: the key AND its note stand, and once that is over they go', g);
  ok(gr.held.gone === 1 && gr.flight.gone === 1 && gr.copy.gone === 1 && gr.tell.left === 2 && gr.tell.then === 0 && gr.tell.end.includes('host-a'), 'RED: without each guard the key goes at once; and a note taken away on «cannot tell» leaves a key nobody names, for good', gr);
}

console.log('§6 a key never lands over a file a record names');
{
  const over = async (HM, tag, n) => {
    const w = world(HM, tag, (d) => [rec(d, 'host-a', 'a', { key: keyText(60) })]), W = heldWriter(), f0 = path.join(w.ssh, 'host-a.key'), ino = fs.statSync(f0).ino;
    w.hm._storeWriter = W;
    const b = bundleOf(w.dir, [['host-a', 'a', keyText(n)]]), l = await w.hm.landBundle(b), r = w.hm.importBundle(b, l);
    const f1 = w.hm.get('host-a').keyPath;
    for (let i = 0; i < 5; i++) await tick();
    const stop = textOf(w.onDisk()[0].keyPath);   // a stop here: the list on the disk is the old one
    W.land(); const a = await r.after;
    return { stop: stop === keyText(60), same: f1 === f0 && fs.statSync(f1).ino === ino, now: textOf(f1) === keyText(n), left: ls(w.ssh).length, on: a.on, listed: w.onDisk()[0].keyPath === f1, source: w.hm.get('host-a').keySource, dropped: w.hm._dropped };
  };
  const same = await over(HostManager, '6-same', 60), other = await over(HostManager, '6-other', 61);
  ok(same.stop && same.same && same.left === 1 && same.on && same.listed && same.dropped === 0, 'the bytes that stand there already: the very file is kept (a storage row may name it), nothing is written', same);
  ok(other.stop && !other.same && other.now && other.left === 1 && other.on && other.listed && other.source === 'imported' && other.dropped === 1, 'another key: it lands under a name of its own; until hosts.json carries it, the list on the disk still finds the old key whole; then the old one goes, and no connection opened with it rides on', other);
  const r = await over(hostsWith('6-red', { kf: (s) => anchored(anchored(s, "          if (is !== 'none') { l.holds.delete(at); at = null; }\n", '', '6-red-a'), "fsp.open(file, 'wx', 0o600)", "fsp.open(file, 'w', 0o600)", '6-red-b') }), '6-red', 61);
  ok(!r.stop, 'RED: written in place, a stop before the list leaves the old record on a key that is not its own', r);
  const ride = await over(hostsWith('6-ride', { hs: (s) => anchored(s, '(o.keyPath || null) !== (r.keyPath || null) || ', '', '6-ride') }), '6-ride', 61);
  ok(ride.dropped === 0, 'RED: a machine whose key alone changed keeps the connection it had, and its next dial names a file that is gone', ride);
}

console.log('§7 a removal goes by the record: a machine brought back and a storage row keep their key');
{
  const gone = async (HM, tag, { comeback = false, storage = false } = {}) => {
    const w = world(HM, tag, (d) => [rec(d, 'host-a', 'a', { key: keyText(70), hostKeys: pinOf(blob(7)) })]), W = heldWriter(), f = path.join(w.ssh, 'host-a.key'), pin = HK.pinFileOf(w.ssh, 'host-a');
    w.hm._storeWriter = W; if (storage) w.hm.keyNamedElsewhere = (x) => x === f;
    const b = { hosts: w.onDisk(), keys: { 'host-a': keyText(70) } }, p = w.hm.remove('host-a');
    if (comeback) { const l = await w.hm.landBundle(b); w.hm.importBundle(b, l); }
    const before = fs.existsSync(f) && fs.existsSync(pin);
    W.land(); const ended = await p; for (let i = 0; i < 40 && fs.existsSync(f) && !comeback && !storage; i++) await tick();
    return { before, ended, key: fs.existsSync(f), pin: fs.existsSync(pin) };
  };
  const away = await gone(HostManager, '7-away'), back = await gone(HostManager, '7-back', { comeback: true }), st = await gone(HostManager, '7-storage', { storage: true });
  ok(away.before && !away.key && !away.pin && back.before && back.ended === false && back.key && back.pin && st.key && !st.pin,
    'its key and its pin wait for the list, then go; a machine an import brought back meanwhile keeps both; a key a storage row logs in with stays', { away, back, st });
  const r = await gone(hostsWith('7-red', { kf: (s) => anchored(s, ' || this.named(file) !== false) return false;', ') return false;', '7-red') }), '7-red', { storage: true });
  ok(!r.key, 'RED: a removal that asks no record takes the key the storage logs in with', r);
  const MM = require('../src/mounts.js').MountManager.prototype.namesKeyFile, st0 = { mounts: [{ keyPath: '/d/ssh/host-a.key' }, null] };
  const ask = (o, f) => MM.call({ unreadWords: () => null, tornCopy: () => null, _state: st0, ...o }, f);
  ok(ask({}, '/d/ssh/host-a.key') === true && ask({}, '/moved/ssh/host-a.key') === true && ask({}, '/d/ssh/host-b.key') === false && ask({ unreadWords: () => 'held' }, '/d/ssh/host-b.key') === null && ask({ tornCopy: () => 'mounts.json.corrupt-1' }, '/d/ssh/host-b.key') === null,
    'the storage list names a key file by its row, whatever folder the row spells; held, or started empty over torn bytes, it answers that it cannot tell');
  const ER = read('src/server/exit-routes.js');
  ok(/hosts\.keyNamedElsewhere = \(file\) => \{[^\n]*M\.namesKeyFile\(file\) : null; \};/.test(ER) && /setTimeout\(\(\) => \{ try \{ hosts\.sweepKeyFiles\(\); \} catch \{\} \}, 60000\);/.test(ER) && /const id = await hosts\.addWithKey\(\{ \.\.\.b, replaces: old \? old\.id : null \}\);/.test(ER), 'the server asks the storage list before a key goes, looks for what a stop left a minute after a start, and adds a machine only once its key is on the disk');
}

console.log('§8 VibeSpace\'s own key: one maker, never a question');
{
  const bin = path.join(SCR, 'bin'); fs.mkdirSync(bin);
  // `pair`: the stand-in makes nothing until a second one runs beside it (five seconds at most) — the red's overlap is stated, not hoped for on a machine at load
  fs.writeFileSync(path.join(bin, 'ssh-keygen'), `#!/bin/sh\necho run >> "${bin}/runs"\necho "$*" >> "${bin}/args"\nn=0; while [ -e "${bin}/pair" ] && [ "$(wc -l < "${bin}/runs")" -lt 2 ] && [ $n -lt 50 ]; do n=$((n+1)); sleep 0.1; done\nf=""\nwhile [ $# -gt 0 ]; do [ "$1" = -f ] && f="$2"; shift; done\nif [ -e "$(dirname "$f")/stall" ]; then printf K > "$f"; : > "$f.made"; exec sleep 60; fi\nif [ -e "$f" ]; then printf 'Overwrite (y/n)? '; read a || exit 1; fi\nprintf K > "$f"; printf 'ssh-ed25519 AAAAmade vibespace\\n' > "$f.pub"\n`, { mode: 0o755 });
  const PATH0 = process.env.PATH; process.env.PATH = `${bin}:${PATH0}`;
  const runs = () => { const n = (textOf(path.join(bin, 'runs')) || '').split('\n').filter(Boolean).length; fs.rmSync(path.join(bin, 'runs'), { force: true }); return n; };
  try {
    const two = async (HM, tag, pair = false) => { if (pair) fs.writeFileSync(path.join(bin, 'pair'), ''); const w = world(HM, tag), v = await Promise.allSettled([w.hm.generateKey(), w.hm.generateKey()]); fs.rmSync(path.join(bin, 'pair'), { force: true }); return { runs: runs(), same: v.every((x) => x.status === 'fulfilled' && x.value.publicKey === 'ssh-ed25519 AAAAmade vibespace'), dir: modeOf(w.ssh), again: (await w.hm.generateKey()).exists === true && runs() === 0 }; };
    const t = await two(HostManager, '8-tip'), r = await two(hostsWith('8-red', { hs: (s) => anchored(s, '  generateKey() { return this._keyMaking || (this._keyMaking = this._makeKey().finally(() => { this._keyMaking = null; })); }', '  generateKey() { return this._makeKey(); }', '8-red') }), '8-red', true);
    ok(t.runs === 1 && t.same && t.dir === '700' && t.again && r.runs === 2, 'two presses at once make ONE key, both are given it, and a third press makes none; RED: without the one maker ssh-keygen runs twice over the same file', { t, r });
    const half = async (HM, tag) => { const w = world(HM, tag); fs.mkdirSync(w.ssh); fs.writeFileSync(path.join(w.ssh, 'id_ed25519'), 'THE PRIVATE HALF'); const e = await thrownBy(() => w.hm.generateKey()); return { code: (e && e.code) || (e && 'other'), runs: runs(), kept: textOf(path.join(w.ssh, 'id_ed25519')) === 'THE PRIVATE HALF' }; };
    const h = await half(HostManager, '8-half'), hr = await half(hostsWith('8-half-red', { hs: (s) => anchored(s, "    if (await fs.promises.lstat(priv).then(() => true, (e) => !(e && e.code === 'ENOENT')))", '    if (false)', '8-half-red') }), '8-half-red');
    ok(h.code === 'key-half' && h.runs === 0 && h.kept && hr.runs === 1 && hr.code === 'other' && hr.kept, 'a private key without its public half: refused by name before ssh-keygen is asked; RED: asked, it wants to know whether to overwrite — it meets the end of its input, never a wait', { h, hr });
    // ended at its bound with the private half made: that half goes with it (asked beside its red: the wait is one)
    const ended = async (HM, tag) => {
      for (const ms of [1000, 8000]) {   // (at load the stand-in may not have made its half inside the first)
        HM.KEYGEN_WAIT_MS = ms; const w = world(HM, `${tag}-${ms}`), priv = path.join(w.ssh, 'id_ed25519'); fs.mkdirSync(w.ssh); fs.writeFileSync(path.join(w.ssh, 'stall'), '');
        const e = await thrownBy(() => w.hm.generateKey()), half = fs.existsSync(priv), made = fs.existsSync(`${priv}.made`); fs.rmSync(path.join(w.ssh, 'stall')); HM.KEYGEN_WAIT_MS = 30000;
        if (!made && ms < 8000) continue;
        const next = await thrownBy(() => w.hm.generateKey()); return { said: !!e, made, half, next: next && (next.code || 'other') };
      }
    };
    const [en, er] = await Promise.all([ended(HostManager, '8-ended'), ended(hostsWith('8-ended-red', { hs: (s) => anchored(s, 'if (e.ended) await KF.dropHalf(priv); throw e;', 'throw e;', '8-ended-red') }), '8-ended-red')]); runs(); SEEN.args = textOf(path.join(bin, 'args'));
    ok(en.said && en.made && !en.half && en.next === null && er.made && er.half && er.next === 'key-half', 'the maker ended at its bound with only a private half made: that half goes, and the next press makes the key; RED: it stays, and every later press is refused', { en, er });
  } finally { process.env.PATH = PATH0; }
}

console.log('§9 a pin file says the last record\'s word, and a dial during an import meets its own key');
{
  const KA = blob(1), KB = blob(2), has = (f, k) => (textOf(f) || '').includes(k);
  const order = async (HM, tag, red = false) => {
    const w = world(HM, tag, (d) => [rec(d, 'host-a', 'a')]), f = HK.pinFileOf(w.ssh, 'host-a'), h = w.hm.get('host-a'); let first = true, go; const later = new Promise((r) => { go = r; });
    // the first write is held until the second one is ASKED (the tip: it waits its turn) or HAS ENDED (the red: it did not wait), never for a hoped-for time
    const back = onOpen({ before: async (p) => { if (p.startsWith(f) && first) { first = false; await later; } } });
    try { h.hostKeys = pinOf(KA); const a = w.hm._pinFile('host-a'); await until(() => !first); h.hostKeys = pinOf(KB); const b = w.hm._pinFile('host-a'); if (red) await b.catch(() => { }); go(); await Promise.allSettled([a, b]); } finally { back(); }
    return { a: has(f, KA), b: has(f, KB) };
  };
  const t = await order(HostManager, '9-tip'), r = await order(hostsWith('9-red', { hs: (s) => anchored(s, '(turns.get(id) || Promise.resolve()).then(run, run)', 'Promise.resolve().then(run)', '9-red') }), '9-red', true);
  ok(!t.a && t.b && r.a && !r.b, 'a slow write asked first and a quick one asked after it: the file ends on the last record\'s key; RED: without one turn at a time the older write lands last', { t, r });
  const during = async (HM, tag) => {
    const w = world(HM, tag, (d) => [rec(d, 'host-a', 'a', { hostKeys: pinOf(KA) })]), f = HK.pinFileOf(w.ssh, 'host-a'), b = { hosts: [{ ...w.onDisk()[0], hostKeys: pinOf(KB) }], keys: {} };
    const l0 = await w.hm.landBundle(b), before = [has(f, KA), has(f, KB)]; await l0.undo(); const undone = [has(f, KA), has(f, KB)];
    const l = await w.hm.landBundle(b), res = w.hm.importBundle(b, l), turn = [has(f, KA), has(f, KB)]; await res.after;
    return { before, undone, turn, after: [has(f, KA), has(f, KB)] };
  };
  const d = await during(HostManager, '9-dial'), dr = await during(hostsWith('9-dial-red', { hs: (s) => anchored(s, '|| { id }, coming));', '|| { id }));', '9-dial-red') }), '9-dial-red');
  ok(d.before.join() === 'true,true' && d.undone.join() === 'true,false' && d.turn[1] === true && d.after.join() === 'false,true', 'an import that brings another pinned key: before the list turns, the file holds both, so a dial of either record meets its own; the import given up, the old one alone; the list turned, the new one alone', d);
  ok(dr.turn[1] === false, 'RED: with the coming key left out, a dial right after the turn is told «the host key changed»', dr);
}

console.log('§10 in a running hub not one of these files is written on the loop');
{
  const syncs = async (HM, tag) => {
    const w = world(HM, tag, (d) => [rec(d, 'host-p', 'p')]), seen = [], KA = blob(3), names = ['writeFileSync', 'openSync', 'mkdirSync', 'renameSync', 'unlinkSync', 'rmSync', 'chmodSync', 'fsyncSync'], real = Object.fromEntries(names.map((n) => [n, fs[n]]));
    w.hm.hostKeyScan = async () => pinOf(KA);
    for (const n of names) fs[n] = function (p, ...a) { if (typeof p === 'string' && p.startsWith(w.ssh)) seen.push(n); return real[n].call(fs, p, ...a); };
    try {
      const id = await w.hm.addWithKey({ name: 'k', user: 'u', host: 'k.example.test', privateKey: keyText(100) });
      await w.hm.pinHostKeys('host-p', [HK.fingerprintOf(KA)]); await w.hm.unpinHostKeys('host-p');
      const b = JSON.parse(JSON.stringify(w.hm.exportBundle())); b.keys[id] = keyText(101); b.hosts[0].hostKeys = pinOf(KA);
      await w.hm.importBundle(b, await w.hm.landBundle(b)).after;
      await w.hm.remove(id); await swept(w.hm);
      return { seen, left: ls(w.ssh), pinned: fs.existsSync(HK.pinFileOf(w.ssh, 'host-p')) };
    } finally { for (const n of names) fs[n] = real[n]; }
  };
  const t = await syncs(HostManager, '10-tip'), r = await syncs(hostsWith('10-red', { hs: (s) => anchored(s, 'HK.landPinFile(this._sshDir, this._state.hosts.find((x) => x && x.id === id) || { id }, coming)', 'HK.writePinFile(this._sshDir, this._state.hosts.find((x) => x && x.id === id) || { id })', '10-red') }), '10-red');
  ok(t.seen.length === 0 && t.left.length === 0 && t.pinned, 'a key pasted, a key pinned and unpinned, an import with another key and another pin, a removal: no synchronous write, sync, rename or removal under data/ssh; every file is as its record says', t);
  ok(r.seen.length > 0, 'RED: the start\'s own writer asked by a press shows in the same count', r.seen);
}

console.log('§11 a file from another computer brings its keys');
{
  const moved = async (HM, tag) => {
    const w = world(HM, tag), b = bundleOf('/srv/my data', [['host-a', 'a', keyText(111)], ['host-b', 'b', null]]);
    const l = await w.hm.landBundle(b), r = w.hm.importBundle(b, l), h = w.hm._state.hosts.find((x) => x.id === 'host-a'); await r.after;
    return { here: !!(h && h.keyPath && textOf(h.keyPath) === keyText(111)), source: h && h.keySource, map: r.keyPaths && r.keyPaths.get('/srv/my data/ssh/host-a.key') === (h && h.keyPath), warnings: r.warnings };
  };
  const t = await moved(HostManager, '11-tip');
  ok(t.here && t.source === 'imported' && t.map, 'the machine\'s key lands in THIS data folder and its record names it here; the path it had there is answered for the storage rows that name it', t);
  const r = await moved(hostsWith('11-red', { hs: (s) => anchored(s, "typeof h.keyPath === 'string' && path.isAbsolute(h.keyPath) ? t : null", "typeof h.keyPath === 'string' && h.keyPath.startsWith(this._sshDir) ? t : null", '11-red') }), '11-red');
  ok(!r.here, 'RED: the release\'s question (is the path under THIS folder?) brings no key from another computer', r);
  // A MACHINE's OWN KEY NAMED BY AN OLDER PATH: an export carries its text, read in THIS folder and never by that path (r16304: a link left behind or none; an old disk may not answer);
  // a file that carries none (the release made it) leaves the machine the key it has here, and a storage row of the file follows to it
  const older = async (HM, tag, { link = true } = {}) => {
    const w0 = world(HM, `${tag}-old`, (d) => [rec(d, 'host-a', 'a', { key: keyText(115) })]), now = path.join(SCR, `${tag}-new`); fs.renameSync(w0.dir, now); if (link) fs.symlinkSync(now, w0.dir);
    const m = start(HM, now), real = fs.readFileSync, asked = []; fs.readFileSync = function (p, ...a) { if (String(p).endsWith('.key') && path.dirname(String(p)) !== m.ssh) asked.push(p); return real.call(fs, p, ...a); };
    let carried; try { carried = m.hm.exportBundle().keys['host-a'] === keyText(115); } finally { fs.readFileSync = real; }
    const b = bundleOf('/before', [['host-a', 'a', null]]), lm = await m.hm.landBundle(b); await m.hm.importBundle(b, lm).after;
    const w = world(HM, `${tag}-in`, (d) => [rec(d, 'host-a', 'a', { key: keyText(116), file: 'k0123456789ab.host-a.key' })]);
    const l = await w.hm.landBundle(b), r = w.hm.importBundle(b, l), here = w.hm.get('host-a').keyPath; await r.after;
    return { carried, asked: asked.length, label: m.hm.get('host-a').keySource, kept: textOf(here) === keyText(116), left: ls(w.ssh).length, follows: !!here && r.keyPaths.get('/before/ssh/host-a.key') === here };
  };
  const OWN = 'KF.keyMachine(h.keyPath) === h.id ? path.join(this._sshDir, path.basename(h.keyPath)) : ', od = await older(HostManager, '11-older'), odr = await older(hostsWith('11-older-red', { hs: (s) => anchored(anchored(s, OWN, '', '11-older-a'), ' || (standing && KF.keyMachine(h.keyPath) === rec.id))) {', ')) {', '11-older-b') }), '11-older-red');
  ok(od.carried && od.kept && od.left === 1, 'a machine whose record spells an older data folder is exported with its key; a file that names its key and carries none of its text leaves it the key it has here', od);
  ok(!odr.carried && !odr.kept && odr.left === 0, 'RED: compared by the folder, the export leaves its key out in silence, and that file takes the machine\'s only key away', odr);
  const ob = await older(HostManager, '11-bare', { link: false }), obr = await older(hostsWith('11-bare-red', { hs: (s) => anchored(s, OWN, 'KF.keyMachine(h.keyPath) === h.id ? h.keyPath : ', '11-bare') }), '11-bare-red', { link: false });
  ok(ob.carried && ob.asked === 0 && od.asked === 0 && !obr.carried && obr.asked === 1, 'moved with no link left behind, it is exported with its key too, and the older path is never asked; RED: read by the path the record spells, the key is left out in silence, and a disk that may be gone is asked on the loop', { ob, obr });
  const ofr = await older(hostsWith('11-follow-red', { hs: (s) => anchored(anchored(s, 'if (keyText || rec.keyPath !== h.keyPath) moved.push(', 'if (keyText) moved.push(', '11-follow'), ' || rec.keyPath === this._ownKeyOf(rec.id)', '', '11-label') }), '11-follow-red');
  ok(od.follows && od.label === 'imported' && ofr.kept && !ofr.follows && ofr.label === 'file', 'a storage row of that file which names the key by the older path follows to the file the machine has here, and the machine\'s row still says an imported key; RED: only the keys that came with text are followed, and the row says a key file of the server', { od, ofr });
  // a record whose id no hub makes is passed over by its name; its key never stops the machines beside it, and is no fault of the disk
  const odd = async (HM, tag) => {
    let said = []; const w = world(HM, tag), b = bundleOf('/srv/data', [['host-a', 'a', keyText(112)], ['../x', 'dots', keyText(113)], [['host-z'], 'list', keyText(114)]]), e = await thrownBy(async () => { const l = await w.hm.landBundle(b), a = w.hm.importBundle(b, l); await a.after; said = a.warnings; });
    return { code: e && e.code, listed: w.hm._state.hosts.map((h) => h.id).join(), left: ls(w.ssh).join(), said: ['dots', 'list'].every((n) => said.some((x) => x.startsWith(`${n}: skipped`))) };
  };
  const o = await odd(HostManager, '11-odd');
  const or = await odd(hostsWith('11-odd-red', { hs: (s) => anchored(s, "typeof rec.id !== 'string' || !/^host-[A-Za-z0-9_-]+$/.test(rec.id)", "!/^host-[A-Za-z0-9_-]+$/.test(String(rec.id || ''))", '11-odd-red') }), '11-odd-red');
  ok(o.code === null && o.listed === 'host-a' && o.left === 'host-a.key' && o.said, 'a record whose id no hub makes is passed over by its name; the machine beside it arrives with its key', o);
  ok(or.code === 'key-not-written' && or.listed === '', 'RED: an id read through its text alone stops every machine of the file, told as a disk that takes no key', or);
}

console.log('§12 the import route: the keys, then the list with its exit lists and storage rows in one turn');
{
  const seal = (obj, pass) => {
    const salt = crypto.randomBytes(16), key = crypto.scryptSync(String(pass), salt, 32), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
    const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
    return { manifest: Object.keys(obj), cipher: 'aes-256-gcm', kdf: 'scrypt', salt: salt.toString('base64'), iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') };
  };
  const importOf = async (P, tag, { fail = null, stop = false, unread = false, owed = false, only = false, more = {} } = {}) => {
    const w = world(HostManager, tag, (d) => [rec(d, 'host-old', 'old', { key: keyText(120) })]), order = [], turn = { stopped: false, applied: false };
    const bundle = bundleOf('/srv/there', [['host-a', 'a', keyText(121)], ['host-b', 'b', keyText(122)]]), mounts = { mounts: [{ name: 's', keyPath: '/srv/there/ssh/host-a.key' }, ...(only ? [] : [{ name: 't', keyPath: null }])], shares: [], ...more };
    if (unread) Object.defineProperty(w.hm, '_unread', { get: () => ({ code: 'EIO', at: 0 }), configurable: true }); if (owed) w.hm._storeWriter = refusingWriter();
    const save = w.hm._save.bind(w.hm); w.hm._save = () => { order.push(`list ${ls(w.ssh).filter((f) => f.endsWith('.key')).length}`); save(); };
    P.setup({ writer: landingWriter(), dataDir: w.dir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null, getHosts: () => w.hm, getAccounts: () => null, getUsageHistory: () => null, onSettingsWrite: () => { },
      getMounts: () => ({ importBundle: (b) => { order.push(`storage ${b.mounts.map((m) => m.name + (!m.keyPath ? '' : m.keyPath === w.hm._state.hosts.find((h) => h.name === 'a')?.keyPath ? ' here' : ' there')).join()}`); } }), getExitProxy: () => ({ importLists: () => { order.push('exit lists'); return { ok: true }; } }),
      getTasks: () => ({ importTurn: (go) => go(() => { }, turn) }) });
    const l = P.router.stack.findLast((x) => x.route && x.route.path === '/api/config/import' && x.route.methods.post);   // the module's one router keeps every setup's routes: this world's is the last
    const back = onOpen({ before: (p) => { if (!p.endsWith('.key')) return; if (stop) turn.stopped = true; if (fail && p.includes('host-b')) refuse(fail); } });
    let a; try {
      a = await new Promise((resolve) => {
        const res = { headersSent: false, code: 200, status(c) { res.code = c; return res; }, json(x) { res.headersSent = true; resolve({ status: res.code, body: x }); return res; }, set: () => res, setHeader() { }, cookie: () => res, on() { }, once() { } };
        l.route.stack[0].handle({ body: { file: { app: 'vibespace-config', sections: {}, sensitive: seal({ hosts: bundle, mounts }, 'a pass') }, sections: [], includeSensitive: ['hosts', 'mounts'], passphrase: 'a pass' }, query: {}, params: {}, headers: { host: '127.0.0.1:1', origin: 'http://127.0.0.1:1', 'sec-fetch-site': 'same-origin' }, socket: {} }, res, (e) => resolve({ threw: String((e && e.message) || e) }));
        if (stop) { const t0 = Date.now(); const look = () => (turn.stopped && ls(w.ssh).length <= w.hm._state.hosts.length) || Date.now() - t0 > 20000 ? setTimeout(() => resolve({ silent: true }), 20) : setTimeout(look, 5); look(); }
      });
    } finally { back(); }
    clearTimeout(w.hm._keySweepT); if (a.body) SEEN[tag] = JSON.stringify(a.body);
    return { status: a.status, silent: !!a.silent, applied: a.body && a.body.applied, held: (a.body && a.body.held) || null, owed: (a.body && a.body.notOnDisk) || null, order, machines: w.hm._state.hosts.map((h) => h.name).join(), left: ls(w.ssh) };
  };
  const P = require('../src/routes/persistence.js');
  const good = await importOf(P, '12-good');
  ok(good.status === 200 && good.applied.join() === 'hosts,mounts' && good.order.join(' · ') === 'list 3 · exit lists · storage s here,t' && good.machines === 'a,b' && good.left.length === 2 && good.left.every((f) => f.endsWith('.key')),
    'both keys are on the disk before the list turns; the exit lists and the storage row (its key path followed here) come in the same turn; answered once the list is on disk and the dropped machine\'s key is gone', good);
  const bad = await importOf(P, '12-bad', { fail: 'ENOSPC' });
  ok(bad.status === 200 && (bad.held || []).join() === 'hosts-keys-not-written,mounts-with-machines' && bad.applied.join() === 'mounts' && bad.order.join(' · ') === 'storage t' && bad.machines === 'old' && bad.left.join() === 'host-old.key',
    'the disk refuses the second key: the machines are named as not imported, the list and its key are as they were, no exit list moves; the storage that logs in with one of their keys waits with them, and is said; the other sections go on', bad);
  const unread = await importOf(P, '12-unread', { unread: true }), PS = M.load('src/routes/persistence.js', anchored(PSRC, 'return theOthers(sens, true);', 'return theOthers(sens);', '12-storage'), '12-storage'), alone = await importOf(PS, '12-storage', { fail: 'ENOSPC' });
  ok((unread.held || []).join() === 'hosts-unread,mounts-with-machines' && unread.order.join(' · ') === 'storage t' && alone.order.join(' · ') === 'storage s there,t', 'so it does when the machines list is held; RED: brought alone, that storage names a key file of another computer', { unread, alone });
  // every storage of the file waits with the machines, and nothing else of its section came: nothing of it is said to be imported (r16304)
  const none = await importOf(P, '12-none', { fail: 'ENOSPC', only: true }), shared = await importOf(P, '12-shared', { fail: 'ENOSPC', only: true, more: { shares: [{ id: 'sh-1' }] } });
  const nor = await importOf(M.load('src/routes/persistence.js', anchored(PSRC, ' && sens.mounts && !noneLeft) {', ' && sens.mounts) {', '12-none'), '12-none'), '12-none-red', { fail: 'ENOSPC', only: true });
  ok(none.applied.join() === '' && (none.held || []).join() === 'hosts-keys-not-written,mounts-with-machines' && none.order.join() === '' && shared.applied.join() === 'mounts' && nor.applied.join() === 'mounts' && (nor.held || []).join() === (none.held || []).join(),
    'with no storage left the file\'s storage is not said to be imported beside «was not imported either»; what else came of that section still is; RED: it is said both ways', { none, shared, nor });
  const owed = await importOf(P, '12-owed', { owed: true });
  ok(owed.status === 503 && (owed.owed || []).join() === 'hosts.json' && owed.machines === 'a,b' && owed.left.join().includes('host-old.key') && owed.left.some((f) => f.endsWith('.landing')), 'hosts.json does not reach the disk: the answer names it, and until it does the replaced machine\'s key and the note of the new ones stand', owed);
  const stopped = await importOf(P, '12-stop', { stop: true });
  const PR = M.load('src/routes/persistence.js', anchored(PSRC, '          if (turn.stopped) { keysOn?.undo?.(); return undefined; }   // r13320: answered at the exit\'s start — nothing applied after it\n', '', '12-red'), '12-red'), red = await importOf(PR, '12-red', { stop: true });
  ok(stopped.silent && stopped.machines === 'old' && stopped.left.join() === 'host-old.key' && stopped.order.length === 0 && red.machines === 'a,b', 'the hub began to stop while the keys landed: they go again and nothing is applied after its answer; RED: a copy that does not ask turns the list after it', { stopped, red });
}

console.log('§13 a disk that stops answering holds no act of a person');
{
  // `scene(ms)` runs with that bound until the held call was MET inside it: at load a landing may not have reached its key yet
  const metIn = async (scene) => { let r; for (const ms of [100, 1000, 5000]) { r = await scene(ms); if (r.met) break; } return r; };
  // the key's file is made after the act was answered: it goes when the disk answers
  const lateKey = (K, tag, red = false) => metIn(async (ms) => {
    const dir = path.join(SCR, `${tag}-${ms}`, 'ssh'), k = new K.KeyFiles({ dir, named: () => false, waitMs: ms }); let go, met = false, made = false; const hold = new Promise((r) => { go = r; }), key = (p) => p.startsWith(dir) && p.endsWith('.key');
    const back = onOpen({ before: async (p) => { if (key(p)) { met = true; await hold; } }, after: (p) => { if (key(p)) made = true; } });
    try { const e = await thrownBy(() => k.land([{ id: 'host-a', text: keyText(140) }])); go(); if (met) { await until(() => made); await until(() => ls(dir).length === 0, red ? 1000 : 10000); } return { met, code: e && `${e.code} ${e.errCode}`, left: ls(dir) }; } finally { back(); }
  });
  const copyOf = (tag, from, to) => M.load('src/ssh-key-files.js', anchored(KSRC, from, to, tag), tag);
  const lk = await lateKey(KF, '13-late'), lr = await lateKey(copyOf('13-late-red', 'if (late) running.then(undo, undo); else await undo();', 'await (undone = undone || takeBack());'), '13-late-red', true);   // the copy is THROUGH with taking back before the disk answers: side by side with the held call, a busy machine now and then removed the file after it was made
  ok(lk.code === 'key-not-written ETIMEDOUT' && lk.left.length === 0 && lr.left.length === 1 && lr.left[0].endsWith('.key'), 'a key whose file is made after the answer goes again, its note with it; RED: taken back at once, the file made later stays with no note to find it', { lk, lr });
  // …and a second press meanwhile never takes the file that is about to go for its own
  const second = (K, tag) => metIn(async (ms) => {
    const dir = path.join(SCR, `${tag}-${ms}`, 'ssh'), k = new K.KeyFiles({ dir, named: () => false, waitMs: ms }), key = [{ id: 'host-a', text: keyText(141), was: '/before/ssh/host-a.key' }]; let go, met = false; const hold = new Promise((r) => { go = r; });
    const back = onOpen({ after: (p, fh) => { if (p.startsWith(dir) && p.endsWith('.key') && !met) { const s0 = fh.sync; fh.sync = async function () { met = true; await hold; return s0.call(fh); }; } } });
    try {
      const e = await thrownBy(() => k.land(key)); if (!met) { go(); return { met }; }
      k._waitMs = 10000; const l = await k.land(key), f = l.paths.get('host-a'); go(); await until(() => k._landings.size <= 1);
      return { met, code: e && e.errCode, stands: textOf(f) === keyText(141) };
    } finally { back(); }
  });
  const s = await second(KF, '13-second'), sr = await second(copyOf('13-second-red', ' && !this._going.has(f) && !this.held(f)) at = f;', ' && !this._going.has(f)) at = f;'), '13-second-red');
  ok(s.code === 'ETIMEDOUT' && s.stands && sr.met && !sr.stands, 'pressed again while the first one\'s key is about to go: the second key stands under a name of its own; RED: it took the first one\'s file, and lost it', { s, sr });

  // an unlink that never answers: a refused machine is refused, an import is answered; what is owed goes when the disk answers, or at the next pass
  const act = async (HM, tag, what) => {
    const w = world(HM, tag, (d) => [rec(d, 'host-a', 'a', { key: keyText(142) })]), k = w.hm._keys(), u = fs.promises.unlink; let go, met = 0; const hold = new Promise((r) => { go = r; });
    fs.promises.unlink = async (f) => { if (/\.(key|landing)$/.test(String(f)) && String(f).startsWith(w.ssh)) { met++; await hold; } return u.call(fs.promises, f); };
    try {
      let p;   // the short bound is set once the keys have landed: it is the removals' own
      if (what === 'refused') { let once = false; const back = onOpen({ before: (f) => { if (f.endsWith('.key') && !once) { once = true; k._waitMs = 50; w.hm.add({ name: 'Box', user: 'u', host: 'first.example.test' }); } } }); p = w.hm.addWithKey({ name: 'Box', user: 'u', host: 'second.example.test', privateKey: keyText(143) }).finally(back); }
      else { const b = bundleOf(w.dir, [['host-a', 'a', keyText(144)]]), l = await w.hm.landBundle(b); k._waitMs = 50; p = w.hm.importBundle(b, l).after; }
      const said = await Promise.race([p.then((r) => `on ${r && r.on}`, (e) => e.code), new Promise((r) => setTimeout(r, HM === HostManager ? 10000 : 1000, 'held'))]), owed = !!w.hm._keySweepT;
      go(); await p.catch(() => { }); await until(() => ls(w.ssh).length === 1); clearTimeout(w.hm._keySweepT);
      return { said, met: met > 0, owed, left: ls(w.ssh).length };
    } finally { fs.promises.unlink = u; }
  };
  const refused = await act(HostManager, '13-refused', 'refused'), imported = await act(HostManager, '13-import', 'import');
  const HR = hostsWith('13-held', { kf: (x) => anchored(x, 'const within = (p, ms) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(r, ms, false); })]).finally(() => clearTimeout(t)); };', 'const within = (p) => p;', '13-held') }), rr = await act(HR, '13-refused-red', 'refused'), ir = await act(HR, '13-import-red', 'import');
  ok(refused.said === 'host-name-taken' && imported.said === 'on true' && [refused, imported].every((x) => x.met && x.owed && x.left === 1), 'a key or a note whose removal never answers: the press hears its refusal and the import its answer, a later pass is asked, and what was owed goes once the disk answers', { refused, imported });
  ok(rr.said === 'held' && ir.said === 'held', 'RED: awaited without a bound, both are held for as long as the disk is', { rr, ir });
}

console.log('§14 the key\'s bytes are said nowhere');
{
  const told = SAID.filter((l) => l.startsWith('[ssh-key]') || l.startsWith('[config-import]') || l.startsWith('[hosts]'));
  ok(told.length > 0 && told.some((l) => l.includes('ENOSPC')) && !SAID.some((l) => l.includes(MARK)), 'the hub said lines while the keys above were refused, removed and left — the refusal by its code, and no line of any kind held a byte of a key', { lines: told.length });
  ok(!!SEEN.note && /-t ed25519/.test(SEEN.args) && Object.keys(SEEN).filter((k) => k.startsWith('12-')).length >= 4 && !JSON.stringify(SEEN).includes(MARK), 'nor does the note a landing writes, an answer of the import, or an argument of the key maker', Object.keys(SEEN));
  const e = await thrownBy(() => { const back = onOpen({ before: () => refuse('EACCES') }); return new KF.KeyFiles({ dir: path.join(SCR, '14'), named: () => false }).land([{ id: 'host-a', text: keyText(150) }]).finally(back); });
  ok(!!e && e.code === 'key-not-written' && e.errCode === 'EACCES' && !e.message.includes(MARK) && !e.message.includes(SCR), 'the refusal a page is given holds the code alone: no byte, no path', { message: e && e.message });
  ok(!/child_process|console\.\w+\([^)]*\btext\b/.test(KSRC), 'the module that holds the bytes starts no program: they are no argument of one');
  const w = world(HostManager, '14-list'); const id = await w.hm.addWithKey({ name: 'l', user: 'u', host: 'l.example.test', privateKey: keyText(151) });
  ok(!JSON.stringify(w.hm.list()).includes(MARK) && !JSON.stringify(w.hm.get(id)).includes(MARK) && !textOf(path.join(w.dir, 'hosts.json')).includes(MARK), 'the machines list every page is sent, and hosts.json, name the file and hold none of it');
  const KEYERR = read('src/lib/sidebar-mounts.js'), APP = read('src/lib/app.js');
  ok(/'key-not-written': \(\) => tr\('This server could not save the key/.test(KEYERR) && /e\.code === 'key-half' \? new Error\(tr\(/.test(KEYERR) && /d\.held\.includes\('hosts-keys-not-written'\) \? t\('Your machines were not imported — this server could not save their private keys/.test(APP) && /d\.held\.includes\('mounts-with-machines'\) \? t\(/.test(APP), 'the page words each of the four refusals by its code, in the reader\'s language');
}

report();
