#!/usr/bin/env node
// ONE ctx sync, any machine (CS separation, 2.277.0).
//
// The old split: ssh = bidirectional rsync with NO caps; dial = hashed sync
// with a SILENT ≤400-files/≤2MB cap. A 3MB context file reached every ssh
// host and silently never reached a dial device. This test drives the ONE
// implementation (src/ctx-sync.js) against an in-memory fake device and
// proves: newer-wins both directions, sha-equal skip (no echo ping-pong),
// traversal guard, capped skips are REPORTED not silent, and the ssh-only
// rsync fallback triggers exactly when the device link is down.
import { anchored } from './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const { syncGroupCtx, syncGroupCtxOverDevice, FILE_CAP, MAX_FILES, LEFT } = require('../src/ctx-sync.js');

let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

// In-memory fake device: rdir → Map(rel → {data, mt})
function fakeDevice(store) {
  return {
    async runCmd(cmd, args) {
      // answer the inventory probe from the store
      const lines = [];
      for (const [rel, f] of store) lines.push(`${f.mt}\t${sha(f.data)}\t./${rel}`);
      return { stdout: lines.join('\n'), code: 0 };
    },
    async fsMkdir() { },
    async fsWrite(p, buf) {
      const rel = p.split('/ctx-remote/')[1];
      store.set(rel, { data: Buffer.from(buf), mt: Math.floor(Date.now() / 1000) });
    },
    async fsReadRange(p, start, len) {
      const rel = p.split('/ctx-remote/')[1];
      const f = store.get(rel);
      if (!f) throw new Error('missing');
      return { size: f.data.length, data: f.data.slice(start, start + len), counted: true };   // r7308: as today's client answers (the file's size, the count read)
    },
    async fsStat(p) { const f = store.get(p.split('/ctx-remote/')[1]); if (!f) throw new Error(`ENOENT: no such file or directory, stat '${p}'`); return { stat: { size: f.data.length, mtimeMs: f.mt * 1000 + 250, isDir: false, link: false } }; },   // (an agent's word is its message alone)
  };
}
const mkHosts = (dev) => ({ async deviceBounded() { if (!dev) throw new Error('device offline'); return dev; } });

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-'));
const group = { id: 'g1', title: 'G', contextDir: dir };
const rdir = '/fake/ctx-remote';
const now = Math.floor(Date.now() / 1000);

// local: fresh file + one identical to remote + one older than remote
fs.writeFileSync(path.join(dir, 'new-local.md'), 'local fresh');
fs.writeFileSync(path.join(dir, 'same.md'), 'identical');
fs.writeFileSync(path.join(dir, 'stale.md'), 'old local body');
fs.utimesSync(path.join(dir, 'stale.md'), now - 3600, now - 3600);
fs.mkdirSync(path.join(dir, '.vibespace')); fs.writeFileSync(path.join(dir, '.vibespace', 'TASK.md'), 'generated');

const store = new Map();
store.set('same.md', { data: Buffer.from('identical'), mt: now - 9999 }); // same content, ancient mtime — must NOT ping-pong
store.set('stale.md', { data: Buffer.from('remote newer body'), mt: now }); // strictly newer → pull
store.set('remote-only/art.txt', { data: Buffer.from('artifact'), mt: now });
store.set('../evil.txt', { data: Buffer.from('escape'), mt: now + 100 }); // traversal attempt

const skips = [];
const r = await syncGroupCtxOverDevice({ hosts: mkHosts(fakeDevice(store)), hostId: 'h1', group, remoteDir: rdir, onSkip: (rel, why, size) => skips.push({ rel, why, size }) });
ok(gateOf(store.has('new-local.md')) && store.get('new-local.md').data.toString() === 'local fresh', 'push: fresh local file lands on the machine');
ok(store.get('same.md').mt === now - 9999, 'sha-equal file untouched despite mtime gap (no echo ping-pong)');
ok(fs.readFileSync(path.join(dir, 'stale.md'), 'utf8') === 'remote newer body', 'pull: strictly-newer remote wins locally');
ok(fs.readFileSync(path.join(dir, 'remote-only/art.txt'), 'utf8') === 'artifact', 'pull: remote-only artifact materializes (nested dir)');
ok(!fs.existsSync(path.join(path.dirname(dir), 'evil.txt')) && !fs.existsSync(path.join(dir, '..', 'evil.txt')) || !fs.existsSync(path.resolve(dir, '..', 'evil.txt')), 'traversal-guarded: ../evil.txt never written outside the dir');
ok(!store.has('.vibespace/TASK.md'), '.vibespace/ never pushed');
ok(r.pushed >= 1 && r.pulled >= 2, `counts reported (pushed=${r.pushed} pulled=${r.pulled})`);

// ── caps are HONEST: an oversized file is skipped AND reported ──
const big = path.join(dir, 'big.bin');
fs.writeFileSync(big, Buffer.alloc(FILE_CAP + 1024));
skips.length = 0;
await syncGroupCtxOverDevice({ hosts: mkHosts(fakeDevice(store)), hostId: 'h1', group, remoteDir: rdir, onSkip: (rel, why, size) => skips.push({ rel, why, size }) });
ok(!store.has('big.bin'), `an over-cap file (${Math.round(FILE_CAP / 1024 / 1024)}MB+) is not synced`);
ok(verdictOf(skips.some((s) => s.rel === 'big.bin' && s.why === 'size')), 'THE POINT: the skip is REPORTED, never silent (the old dial cap ate files invisibly)');
fs.rmSync(big);

// ── THE COPY NEVER LAYS AN OLDER FILE OVER A NEWER ONE (主开发 r19209) ──
// A folder here and one on a machine (a stand-in: its files, its clock, its list), over the real module; each rule beside a copy without it
{
  const CS = fs.readFileSync(new URL('../src/ctx-sync.js', import.meta.url), 'utf8'), M7 = mutantCopies('ctx-never-older', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')), J = JSON.stringify; let nth = 0;
  /** the module with some lines of it changed; with none: the product as another hub's life has it (what it remembers is its module's) */
  const life = (what, ...edits) => M7.load('src/ctx-sync.js', edits.reduce((s, [a, b]) => anchored(s, a, b, what), CS) + `\n// ${++nth}\n`, `life-${nth}`, edits.length ? undefined : { same: true });
  const pair = (Lib = life('as it is'), { ahead = 0, says = true } = {}) => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-pair-')), far = new Map(), dev = fakeDevice(far), hides = new Set(), w = { d, far, dev, hides, on: {}, inv: {}, skips: [], ends: () => fs.rmSync(d, { recursive: true, force: true }) }, clock = () => Math.floor(Date.now() / 1000) + ahead, relOf = (p) => p.split('/ctx-remote/')[1];
    w.here = (rel, text, agoS = 0) => { const p = path.join(d, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); const t = Date.now() / 1000 - agoS; fs.utimesSync(p, t, t); }; w.there = (rel, text, agoS = 0) => { far.set(rel, { data: Buffer.from(text), mt: clock() - agoS }); };
    w.has = (rel) => { try { return fs.readFileSync(path.join(d, rel), 'utf8').slice(0, 40); } catch { return null; } }; w.farHas = (rel) => (far.has(rel) ? far.get(rel).data.toString().slice(0, 40) : null);
    dev.runCmd = async () => { const out = (says ? `VS-NOW\t${clock()}\n` : '') + [...far].filter(([rel]) => !hides.has(rel)).map(([rel, f]) => `${f.mt}\t${sha(f.data)}\t./${rel}`).join('\n'); await w.on.listed?.(); return { stdout: out, code: 0, ...w.inv }; };
    const wr = dev.fsWrite, rd = dev.fsReadRange; dev.fsWrite = async (p, b, o) => { await wr(p, b, o); far.get(relOf(p)).mt = clock(); await w.on.written?.(relOf(p)); }; dev.fsReadRange = async (...a) => { const r = await rd(...a); await w.on.read?.(relOf(a[0])); return r; };
    w.sync = async (L = Lib) => { w.last = await L.syncGroupCtxOverDevice({ hosts: mkHosts(dev), hostId: 'h7', group: { id: 'g7', title: 'G7', contextDir: d }, remoteDir: rdir, onSkip: (rel, why) => w.skips.push(`${rel} ${why}`) }); return w; };
    w.left = () => w.last.left.map((x) => `${x.rel} ${x.why}`).sort().join(', '); return w;
  };
  /** one scene over the product and over a copy without its rule → [what it gave, what that one gave] */
  const both = async (scene, what, ...edits) => { const run = async (Lib) => { const w = pair(Lib); try { return await scene(w); } finally { w.ends(); } }; return [await run(life('as it is')), await run(life(what, ...edits))]; };

  // ① WHAT THE LIST HERE LACKS MAY STAND HERE: a folder that cannot be listed, a file that cannot be looked at, one that grew over the bound, a link
  const FREE = ["      leave(rel, !st ? 'unread-here'", "      if (rel) return true;\n      leave(rel, !st ? 'unread-here'"];
  const [a, aRed] = await both(async (w) => {
    const rl = fs.promises.readdir, st = fs.promises.stat, none = () => { throw Object.assign(new Error('the drive gave no answer'), { code: 'EIO' }); }, far = ['sub/note.md', 'one.md', 'grown.bin', 'link.md', 'only-there.md', 'new/there.md'];
    w.here('sub/note.md', 'mine, newer'); w.here('one.md', 'mine, newer'); w.here('grown.bin', Buffer.alloc(FILE_CAP + 10, 0x62)); const out = path.join(os.tmpdir(), `vs-ctx-outside-${process.pid}.md`); fs.writeFileSync(out, 'elsewhere'); fs.symlinkSync(out, path.join(w.d, 'link.md')); for (const rel of far) w.there(rel, 'theirs, older', 9000);
    fs.promises.readdir = async (p, ...x) => (String(p) === path.join(w.d, 'sub') ? none() : rl.call(fs.promises, p, ...x)); fs.promises.stat = async (p, ...x) => (String(p) === path.join(w.d, 'one.md') ? none() : st.call(fs.promises, p, ...x));
    try { await w.sync(); } finally { fs.promises.readdir = rl; fs.promises.stat = st; }
    const got = far.map((rel) => w.has(rel)?.slice(0, 13)); fs.rmSync(out, { force: true }); return { got, left: w.left() };
  }, 'nothing here is asked again', FREE);
  ok(J(a.got) === J(['mine, newer', 'mine, newer', 'bbbbbbbbbbbbb', 'elsewhere', 'theirs, older', 'theirs, older']) && a.left === 'grown.bin big-here, link.md link-here, one.md unread-here, sub/note.md unread-here', '① a folder that cannot be listed, a file that cannot be looked at, one over the bound, a link: each stays as it stands and is handed back by its name; what is really not here arrives ' + J(a));
  ok(aRed.got.slice(0, 4).every((x) => x === 'theirs, older'), 'RED (a name the list lacks is «not here», the release): all four are written over by an older copy ' + J(aRed));
  // ② …AND THERE: its list lacks a file it could not read, or ended early
  const ASK = ["    if (at === undefined || (at && !rm && !at.isDir))", '    if (false)'];
  const lacks = (inv) => async (w) => { w.here('note.md', 'mine, older', 9000); w.there('note.md', 'theirs, newer'); w.here('new.md', 'only here'); w.hides.add('note.md'); w.inv = inv; await w.sync(); return { note: w.farHas('note.md'), sent: w.farHas('new.md'), left: w.left(), failed: w.last.failed ? `${w.last.failed.code} ${w.last.failed.copyKind}` : '' }; };
  const [b, bRed] = await both(lacks({}), 'the place there is not asked', ASK), [b2, b2Red] = await both(lacks({ timedOut: true, code: 1 }), 'the place there is not asked', ASK);
  ok(J(b) === J({ note: 'theirs, newer', sent: 'only here', left: 'note.md unread-there', failed: '' }), '② its list lacks a file that stands there: ours is not laid over it, and it is named; one that is really not there goes ' + J(b)); ok(bRed.note === 'mine, older', 'RED (the release): an older one is laid over a newer one there ' + J(bRed));
  ok(J(b2) === J({ note: 'theirs, newer', sent: 'only here', left: '', failed: 'ctx_sync_list_cut timed out' }) && b2Red.note === 'mine, older', '…its list ended at its bound: nothing it lacks is written over, the pass says why; RED: a list cut short is taken for whole ' + J([b2, b2Red]));
  // ③ ONE THAT CHANGES WHILE IT IS ON ITS WAY. The copy's own time is when it was laid: behind the edit that was made meanwhile
  const STEP = ["const was = base.get(f.r); return was && was === rm.sha ? true : was && was === f.sha ? false : rm.mt <= f.mt + 1;", 'return rm.mt <= f.mt + 1;'];
  const [c, cRed] = await both(async (w) => { w.here('note.md', 'the first words', 60); w.on.written = () => { delete w.on.written; w.here('note.md', 'the words written meanwhile', 5); }; await w.sync(); await w.sync(); return [w.has('note.md'), w.farHas('note.md')]; }, 'the times alone', STEP);
  ok(J(c) === J(Array(2).fill('the words written meanwhile')), '③ saved here while its copy went there: the next pass takes the new words there ' + J(c)); ok(J(cRed) === J(Array(2).fill('the first words')), 'RED (the times alone, the release): the older copy comes back over them ' + J(cRed));
  const [c2, c2Red] = await both(async (w) => { w.there('note.md', 'the first words', 60); w.on.read = () => { delete w.on.read; w.there('note.md', 'the words written meanwhile', 5); }; await w.sync(); await w.sync(); return [w.has('note.md'), w.farHas('note.md')]; }, 'the times alone', STEP);
  ok(J(c2) === J(Array(2).fill('the words written meanwhile')) && J(c2Red) === J(Array(2).fill('the first words')), '…and saved there while its copy came here; RED: ours, the older, goes over it ' + J([c2, c2Red]));
  // ④ TWO CLOCKS: that machine's stands ten minutes ahead. A person saves here a minute behind the copy
  const later = async (w, L) => { w.here('note.md', 'the first words', 60); await w.sync(); w.here('note.md', 'saved a minute later', -60); await w.sync(L); return [w.has('note.md'), w.farHas('note.md')]; }, apart = async (Lib, L) => { const w = pair(Lib, { ahead: 600 }); try { return await later(w, L); } finally { w.ends(); } };
  const NOW = ['ahead = its > gotAt ? its - gotAt : its < sentAt ? its - sentAt : 0; continue;', 'continue;'], e = [await apart(life('as it is')), await apart(life('as it is'), life('as it is')), await apart(life('the times alone', STEP, NOW)), await apart(life('as it is'), life('its clock is not asked', NOW))];
  ok(J(e.slice(0, 2)) === J(Array(2).fill(Array(2).fill('saved a minute later'))), '④ that machine\'s clock ten minutes ahead: what is saved here behind the copy goes there, in the same life of the hub and behind a restart of it ' + J(e.slice(0, 2)));
  ok(J(e.slice(2)) === J(Array(2).fill(Array(2).fill('the first words'))), 'RED (the release; and a restarted hub that does not ask that clock): the older copy, dated ahead, comes back over it ' + J(e.slice(2)));
  // ⑤ ONE THAT CHANGES BETWEEN THE LISTS AND ITS TURN: neither side's new form is written over
  const [g, gRed] = await both(async (w) => { w.here('note.md', 'mine, older', 9000); w.there('note.md', 'theirs, newer', 60); w.on.read = () => { delete w.on.read; w.here('note.md', 'saved right now'); }; await w.sync(); return w.has('note.md'); }, 'landed unasked', ["  try { if (!await free()) { await fsp.unlink(tmp); return false; } await fsp.rename(tmp, file);", '  try { await fsp.rename(tmp, file);']);
  const [h, hRed] = await both(async (w) => { w.here('note.md', 'mine, newer', 60); w.there('note.md', 'theirs, older', 9000); w.on.listed = () => { delete w.on.listed; w.there('note.md', 'saved there right now'); }; await w.sync(); return w.farHas('note.md'); }, 'sent unasked', ['    if (at && rm && at.mt !== rm.raw) continue;', '    if (false) continue;']);
  ok(g === 'saved right now' && gRed === 'theirs, newer', '⑤ saved here while the other one is read: it stands; RED (nobody looks before the name changes hands) ' + J([g, gRed])); ok(h === 'saved there right now' && hRed === 'mine, newer', '…and saved there behind its list: it stands there; RED (the place is not asked) ' + J([h, hRed]));
  { const page = fs.readFileSync(new URL('../src/lib/task-detail.js', import.meta.url), 'utf8'), bare = LEFT.filter((k) => !new RegExp(`(?:'${k}'|\\b${k}): \\(\\) => t\\('`).test(page)); ok(LEFT.length === 7 && bare.length === 0, `each reason a file is left for has its words on the group's page ${J(bare)}`); }
  // ⑥ what cannot be read here is not older, what is over the bound there is said, and a file lands whole: under its own name at once, its mode kept
  { const w = pair(), rf = fs.promises.readFile; w.here('shut.md', 'mine', 9000); w.there('shut.md', 'theirs, newer'); w.here('big.md', 'mine, small', 9000); w.there('big.md', Buffer.alloc(FILE_CAP + 10, 0x63)); w.there('only-big.md', Buffer.alloc(FILE_CAP + 10, 0x63)); w.here('tool.sh', 'old', 9000); fs.chmodSync(path.join(w.d, 'tool.sh'), 0o750); w.there('tool.sh', 'new');
    const stray = path.join(w.d, '.vs-save-0123456789ab'), fresh = path.join(w.d, '.vs-save-ba9876543210'); fs.writeFileSync(stray, 'cut'); fs.utimesSync(stray, 1, 1); fs.writeFileSync(fresh, 'on its way'); w.there('.vs-save-aaaaaaaaaaaa', 'cut there');
    fs.promises.readFile = async (p, ...x) => { if (String(p) === path.join(w.d, 'shut.md')) throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); return rf.call(fs.promises, p, ...x); }; try { await w.sync(); } finally { fs.promises.readFile = rf; }
    ok(w.has('shut.md') === 'mine' && w.has('big.md') === 'mine, small' && w.has('only-big.md') === null && w.left() === 'big.md big-there, shut.md unread-here' && J(w.skips) === J(['big.md size-there', 'only-big.md size-far']), '⑥ one that cannot be read here, and one over the bound there: neither is taken for the older; each is named ' + J([w.left(), w.skips]));
    ok(w.has('tool.sh') === 'new' && (fs.statSync(path.join(w.d, 'tool.sh')).mode & 0o777) === 0o750 && !fs.existsSync(stray) && fs.existsSync(fresh) && w.has('.vs-save-aaaaaaaaaaaa') === null && w.farHas('.vs-save-ba9876543210') === null && fs.readdirSync(w.d).filter((n) => /^\.vs-save-/.test(n)).length === 1, '…a file lands whole and keeps its mode; what a killed hub left is taken away, one on its way is let be, and neither side\'s crosses over');
    fs.rmSync(path.join(w.d, 'shut.md')); w.far.delete('shut.md'); await w.sync(); ok(w.last.pushed === 0 && w.last.pulled === 0, '…and a second pass moves nothing ' + J(w.last)); w.ends(); }
}

// ── the old 2MB cap must be GONE: a 3MB file (the audit example) syncs ──
fs.writeFileSync(path.join(dir, 'audit-3mb.json'), Buffer.alloc(3 * 1024 * 1024, 0x61));
await syncGroupCtxOverDevice({ hosts: mkHosts(fakeDevice(store)), hostId: 'h1', group, remoteDir: rdir, onSkip: () => { } });
ok(gateOf(store.has('audit-3mb.json')) && store.get('audit-3mb.json').data.length === 3 * 1024 * 1024, 'a 3MB context file now reaches the machine (the file the old cap silently ate)');
ok(MAX_FILES >= 1000, 'file-count bound raised to ≥1000');

// ── transport policy: ssh falls back to rsync, dial surfaces the error ──
let threw = null;
try { await syncGroupCtx({ hosts: mkHosts(null), host: { id: 'd', transport: 'dial' }, group, remoteDir: rdir }); }
catch (e) { threw = e; }
ok(gateOf(threw) && verdictOf(/device offline/.test(threw.message)), 'dial with a dead link surfaces the device error (no bogus rsync)');
let rsyncTried = false;
const hostsSsh = {
  async deviceBounded() { throw new Error('device offline'); },
  async _ssh() { rsyncTried = true; throw new Error('stop here — rsync path entered'); },
  sshCmd() { return 'ssh'; }, dest() { return 'u@h'; },
};
try { await syncGroupCtx({ hosts: hostsSsh, host: { id: 's', transport: 'ssh' }, group, remoteDir: rdir }); } catch { }
ok(verdictOf(rsyncTried), 'ssh with a dead link degrades to the legacy rsync pair');
{
  // row B-907c: a machine that is not there has a code of its own, with what stopped the link where that is known; a refusal by name keeps its own
  const why = async (e) => { try { await syncGroupCtxOverDevice({ hosts: { async deviceBounded() { if (e) throw e; return null; } }, hostId: 'h9', group, remoteDir: rdir }); return 'nothing thrown'; } catch (x) { return `${x.code} ${x.copyKind || '-'}`; } };
  const [none, late, named] = [await why(null), await why(new Error('connect ETIMEDOUT 192.0.2.7:22')), await why(Object.assign(new Error('this machine does not let that in'), { code: 'op-not-allowed' }))];
  ok(none === 'device_offline -' && late === 'device_offline timed out' && named === 'op-not-allowed -', 'a machine that is not there: device_offline and what stopped the link; one that refuses by name keeps its own code');
}

{
  // 主开发 r18456: THE STORAGE OF THE FOLDER HERE GOES WHILE THE MACHINE IS BEING REACHED: its bare folder is neither read for the one it stands for nor filled with what that machine has; the next minute's round asks again
  const CSRC4 = fs.readFileSync(new URL('../src/ctx-sync.js', import.meta.url), 'utf8'), M5 = mutantCopies('ctx-away', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')), J5 = JSON.stringify;
  const goes = async (Lib, when) => {   // `when`: as its list is made · as its first file is read · before the second of the two rsync runs
    const d5 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-away-')), g5 = { id: 'g5', title: 'G5', contextDir: d5 }, far = new Map(['one.md', 'two.md'].map((n) => [n, { data: Buffer.from(`${n} of that machine`), mt: now }])), dev = fakeDevice(far), { runCmd, fsReadRange } = dev; let gone = false, said = 'no fault', runs = 0;
    dev.runCmd = async (...x) => { const o = await runCmd(...x); if (when === 'list') gone = true; return o; }; dev.fsReadRange = async (...x) => { const o = await fsReadRange(...x); if (when === 'file') gone = true; return o; };
    try { await Lib.syncGroupCtxOverDevice({ hosts: mkHosts(dev), hostId: 'h5', group: g5, remoteDir: rdir, away: () => gone }); } catch (e) { said = e.code; }
    const got = fs.readdirSync(d5).sort().join('+') || 'nothing'; fs.rmSync(d5, { recursive: true, force: true }); return `${said}, ${got}`;
  };
  const Lib5 = require('../src/ctx-sync.js'), a5 = [await goes(Lib5, 'list'), await goes(Lib5, 'file'), await goes(Lib5, 'never')];
  ok(J5(a5) === J5(['ctx_sync_storage_away, nothing', 'no fault, nothing', 'no fault, one.md+two.md']), 'the storage of the folder here goes while the machine is being reached, or between two files: nothing of that machine is written into its bare folder, and the first is said by a code of its own');
  const NoList = M5.load('src/ctx-sync.js', anchored(CSRC4, "  stillHere(away); await walk(local, ''); stillHere(away);", "  await walk(local, '');", 'ctx-away-list'), 'ctx-away-list'), NoFile = M5.load('src/ctx-sync.js', anchored(CSRC4, '      if (away()) break;\n', '', 'ctx-away-file'), 'ctx-away-file');
  const b5 = [await goes(NoList, 'list'), await goes(NoFile, 'file')];
  ok(J5(b5) === J5(['no fault, nothing', 'no fault, one.md+two.md']), 'CONTROLS (its list is not asked after: nothing says why; its files are not: both land in the bare folder)');
  // the legacy pair of rsync runs asks before each: with the storage gone neither begins (what its rsync speaks and its folder are asked there first)
  const rs = async (Lib) => { const seen = []; let e5 = null; try { await Lib.syncGroupCtxOverRsync({ hosts: { async _ssh() { seen.push('asked'); return seen.length === 1 ? 'VS-RSYNC-PLAIN' : ''; }, sshCmd: () => 'ssh', dest: () => 'u@h' }, host: { id: 's5' }, group: { id: 'g5', contextDir: dir }, remoteDir: '/home/u/.vibespace/ctx/g5', away: () => seen.length === 2 }); } catch (e) { e5 = e; } return e5 && e5.code; };
  ok((await rs(Lib5)) === 'ctx_sync_storage_away', 'the rsync pair does not begin either once that storage is gone');
}

// B-5278 (a): a file over LINE_FILE_MAX rides the agent's byte STREAM (fs-write-stream), never ONE control line (a 16 MiB file
// was ≈21 MiB of base64 in one line); an older agent — the client refuses the stream BEFORE anything is sent — keeps the one line
{
  const CS = require('../src/ctx-sync.js'), { LINE_FILE_MAX } = CS;
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-big-')), g2 = { id: 'g2', title: 'G2', contextDir: d2 };
  fs.writeFileSync(path.join(d2, 'big.md'), Buffer.alloc(LINE_FILE_MAX + 4096, 0x61)); fs.writeFileSync(path.join(d2, 'small.md'), 'small');
  const relOf = (p) => p.split('/ctx-remote/')[1];
  const streamDev = (st2, log) => {
    const dev = fakeDevice(st2), fw = dev.fsWrite;
    dev.fsWrite = async (p, buf, o) => { log.push({ road: 'line', rel: relOf(p), bytes: Buffer.byteLength(buf) }); return fw(p, buf, o); };
    dev.fsWriteStream = async (p, { source, size, overwrite, by } = {}) => {
      const parts = []; for await (const c of source) parts.push(Buffer.from(c)); const data = Buffer.concat(parts);
      if (data.length !== size) throw Object.assign(new Error('more or fewer bytes than announced'), { code: 'size_changed' });
      log.push({ road: 'stream', rel: relOf(p), bytes: size, overwrite: overwrite === true, by });
      st2.set(relOf(p), { data, mt: Math.floor(Date.now() / 1000) }); return { size, sha256: sha(data) };
    };
    return dev;
  };
  const oldDev = (st2, log) => { const dev = streamDev(st2, log); dev.fsWriteStream = async () => { throw Object.assign(new Error('daemon lacks fs-write-stream (capabilities gate) -- upgrade the agent on this machine'), { code: 'host_needs_daemon' }); }; return dev; };
  const run2 = async (Lib, mk) => { const st2 = new Map(), log = []; await Lib.syncGroupCtxOverDevice({ hosts: mkHosts(mk(st2, log)), hostId: 'h2', group: g2, remoteDir: rdir, onSkip: () => { } }); return { st2, log }; };
  const s = await run2(CS, streamDev), sb = s.log.find((x) => x.rel === 'big.md');
  ok(gateOf(sb) && sb.road === 'stream' && sb.bytes === LINE_FILE_MAX + 4096 && gateOf(sb.overwrite) && sb.by === 'system:ctx-sync' && s.st2.get('big.md').data.length === LINE_FILE_MAX + 4096 && verdictOf(s.log.some((x) => x.rel === 'small.md' && x.road === 'line')),
    `B-5278 (a): a file over ${LINE_FILE_MAX} bytes goes through the agent's byte stream (its size announced, overwrite, by system:ctx-sync) — never one control line; a small one keeps the line`);
  const o2 = await run2(CS, oldDev), ob = o2.log.find((x) => x.rel === 'big.md');
  ok(gateOf(ob) && ob.road === 'line' && verdictOf(o2.st2.has('big.md')), 'an OLDER agent (no fs-write-stream: refused before anything is sent) — the file goes as one line, as before; the sync never hangs on an op the agent lacks');
  const M = mutantCopies('ctx-sync', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'));
  const CSRC = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src', 'ctx-sync.js'), 'utf8');
  const noStream = M.load('src/ctx-sync.js', anchored(CSRC, "      if (buf.length > LINE_FILE_MAX && typeof dm.fsWriteStream === 'function') {", "      if (false) {   /* MUTANT: the release's one line */", 'ctx-no-stream'), 'ctx-no-stream');
  const x = await run2(noStream, streamDev), xb = x.log.find((y) => y.rel === 'big.md');
  ok(gateOf(xb) && xb.road === 'line', 'CONTROL (the stream road cut, in a copy): the big file rides ONE control line again (red)');
  fs.rmSync(d2, { recursive: true, force: true });
}

// r7522 (5) (unit D's cure round, lane card-door-in-chat — THE SHORT-READ LAW): a PULL lands a remote file only from a WHOLE read —
// a counted short read is skipped (the next pass reads it again); an OLDER agent's padded read stands only when the file did not shrink
// under it (the ONE rule, src/read-stood-whole.js): one that only GREW lands. RED CONTROL: the pull without those checks lands them
{
  const T = Buffer.from('a remote note, forty bytes long, or so!\n'), now2 = Math.floor(Date.now() / 1000);
  const pullOf = async (Lib, mode) => {
    const d3 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-pull-')), g3 = { id: 'g3', title: 'G3', contextDir: d3 };
    const dev = {
      async runCmd() { return { stdout: `${now2}\t${sha(T)}\t./note.md`, code: 0 }; },
      async fsMkdir() { }, async fsWrite() { },
      async fsReadRange() { return mode === 'short' ? { size: T.length, data: T.subarray(0, 10), counted: true } : mode === 'shrank' ? { size: T.length, data: Buffer.concat([T.subarray(0, T.length - 9), Buffer.alloc(9)]), counted: false } : { size: T.length, data: T, counted: false }; },
      async fsStat() { return { stat: { size: mode === 'shrank' ? T.length - 9 : T.length + 30, mtimeMs: Date.now() } }; },
    };
    try { await Lib.syncGroupCtxOverDevice({ hosts: mkHosts(dev), hostId: 'h3', group: g3, remoteDir: rdir, onSkip: () => { } }); const f = path.join(d3, 'note.md'); return fs.existsSync(f) ? fs.readFileSync(f) : null; }
    finally { fs.rmSync(d3, { recursive: true, force: true }); }
  };
  const CS3 = require('../src/ctx-sync.js');
  const s1 = await pullOf(CS3, 'short'), s2 = await pullOf(CS3, 'shrank'), s3 = await pullOf(CS3, 'grew');
  ok(s1 === null && s2 === null && !!s3 && s3.equals(T), 'r7522 (5) the pull: a counted SHORT read lands nothing, an older agent\'s padded read of a file that SHRANK lands nothing, one that only GREW lands whole');
  const CSRC3 = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src', 'ctx-sync.js'), 'utf8');
  const M3 = mutantCopies('ctx-sync-pull', path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'));
  const noChecks = M3.load('src/ctx-sync.js', anchored(anchored(CSRC3, "      if (typeof r.size === 'number' && r.data.length !== Math.min(r.size, FILE_CAP + 1)) continue;\n", '', 'r7522 the pull with no count check'),
    /      if \(!r\.counted\) \{[^\n]*\n/, '', 'r7522 the pull with no re-check'), 'ctx-pull-no-checks');
  const r1 = await pullOf(noChecks, 'short'), r2 = await pullOf(noChecks, 'shrank');
  ok(!!r1 && r1.length === 10 && !!r2 && r2.includes(0), 'r7522 RED CONTROL (the pull with no checks): ten bytes of forty land as the file, and an older agent\'s zeros land');
}

// row B-907c (主开发 r17076): A SHARED FOLDER THAT A MACHINE DOES NOT LET IN IS SAID — one lasting For-you notice a machine and group, over the
// real wiring (src/server/task-groups-wiring.js ctxSync), the real look at that machine's home, the real For-you store and, in ⑤, the real
// asker (src/server/hub-act-ask.js); the machine is words
{
  const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const TGW = 'src/server/task-groups-wiring.js', NOTE = 'src/server/shared-folder-notice.js', HOSTS = 'src/hosts.js', ASKER = 'src/server/hub-act-ask.js', M4 = mutantCopies('ctx-sync-notice', REPO);
  const { UserTodoManager } = require('../src/user-todos.js'), { HostManager } = require('../src/hosts.js'), N = require(`../${NOTE}`), P = require('../src/hub-act-policy.js'), J = JSON.stringify;
  // what that machine answers: the code, and the asker's own word for it (the device client's `ask`; its own allow list has none)
  const ANSWERS = { never: ['hub_act_denied', 'never'], denied: ['hub_act_denied', 'denied'], broken: ['hub_act_denied', 'error'], asks: ['ask_standing', 'standing'], own: ['op-not-allowed'], down: [] };
  const coded = (code, ask) => Object.assign(new Error(`that machine said ${code || 'nothing'}`), code ? { code } : {}, ask ? { ask } : {});
  const journal = [], quiet = async (f) => { const w = console.warn; console.warn = (...x) => { journal.push(x.join(' ')); }; try { return await f(); } finally { console.warn = w; } };
  const made = [], stores = [], storeOf = (d) => { const s = new UserTodoManager({ dataDir: d, expirySweepMs: 0 }); stores.push(s); return s; };
  const world = ({ Wiring = require(`../${TGW}`), Home = HostManager, at = null } = {}) => {
    const d = at || fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-notice-')), folder = path.join(d, 'folder'); if (!at) { made.push(d); fs.mkdirSync(folder); fs.writeFileSync(path.join(folder, 'plan.md'), 'the plan'); }
    const store = storeOf(d), h = { id: 'far', name: 'the far one', transport: 'dial' }, g = { id: 'T-1', title: 'Tax papers', contextDir: folder }, plainGroup = { id: 'T-0', title: 'No folder', contextDir: null };
    const w = { list: 'lets', acts: [], store, d, judge: null, held: null, two: false, disk: null }, open = new Map([['w1', { host: 'far', cwd: '/x' }]]);
    const act = async (payload) => {
      w.acts.push(payload.by);
      if (w.judge) { const r = await w.judge(payload); if (r && !r.ok) throw coded(r.code, r.ask); return; }
      if (w.list !== 'lets') throw coded(...ANSWERS[w.list]);
    };
    const dm = { status: () => ({ info: {} }), runCmd: async (cmd, args, o) => { await act({ op: 'run-cmd', cmd, args, by: o && o.by }); return { stdout: args[1] === 'echo "$HOME"' ? '/home/u\n' : '' }; }, fsStat: async (p) => { throw new Error(`ENOENT: no such file or directory, stat '${p}'`); }, fsMkdir: async (p, o) => act({ op: 'fs-op', action: 'mkdir', path: p, by: o && o.by }), fsWrite: async (p, b, o) => { await act({ op: 'fs-op', action: 'write', path: p, by: o && o.by }); if (w.disk) throw new Error(`${w.disk}, open '${p}'`); } };
    const hosts = { _homes: new Map(), get: () => { if (w.held === 'machines') throw coded('hosts-unread'); return h; }, deviceBounded: async () => dm, homeDir(x, o) { return Home.prototype.homeDir.call(this, x, o); } };
    const tasks = { isHeldUnread: () => w.held === 'groups', view: (id) => (id === 'T-0' ? plainGroup : g), notesNow: (id) => ({ dir: tasks.view(id).contextDir }), groupsForSession: () => { const l = w.held ? [] : w.two ? [plainGroup, g] : [g]; if (w.held === 'member') Object.defineProperty(l, 'unread', { value: true, enumerable: false }); return l; } };
    const every = globalThis.setInterval; let tick = null; globalThis.setInterval = (fn) => { tick = fn; return 0; };
    let api; try { api = Wiring.ctxSync({ tasks, hosts: () => hosts, activeSessions: open, integrationEnabled: () => w.on !== false, serverNotice: () => { }, sessionStatusKey: () => 'k', getUserTodos: () => store }); } finally { globalThis.setInterval = every; }
    /** one try of the copy, ended (one that is still on its way answers a second at once, so it is asked until its own act was seen; bounded) */
    w.try = () => quiet(async () => { const n = w.acts.length; for (let i = 0; i < 5000 && w.acts.length === n; i++) { await new Promise((r) => setImmediate(r)); await api.syncRemoteGroupCtx(h, g); } if (w.acts.length === n) throw new Error('the copy never reached that machine'); });
    /** one round of the 60 s timer, and the copy it asked for (none where no conversation is there, or who is there could not be read) */
    w.round = () => quiet(async () => { tick(); if (open.size && w.on !== false && !w.held) await w.try(); });
    /** a turn of a conversation there asks where its groups' folders stand on that machine (an agent's next turn: the injection's paths) */
    w.base = () => quiet(async () => { const of = api.remoteCtxBaseFor({ host: 'far', cwd: '/x' }, 'w1'); for (let i = 0; i < 50; i++) await new Promise((r) => setImmediate(r)); return of && of('T-1'); }); w.synced = () => api.ctxGroupsOf({ host: 'far', cwd: '/x' }, 'w1').map((x) => x.id).join(); w.folder = (on) => { g.contextDir = on ? folder : null; };
    w.leave = () => open.clear(); w.back = () => open.set('w1', { host: 'far', cwd: '/x' });
    w.items = () => store.itemsWithKeyPrefix(N.FOLDER_KEY); w.now = () => w.items().map((i) => i.status).join();
    w.rows = () => store.snapshot().open.map((i) => (i.itemKey ? 'ours' : i.action.type)).sort().join();
    return w;
  };
  const after = async (w, list) => { w.list = list; await w.try(); return w; }, never = (o) => after(world(o), 'never');
  // ① said once, in words that name both, and by its own key across a start
  const a = await never(); await a.try(); await a.round();
  const it = a.items()[0] || {}, words = N.wordsOf({ machine: 'the far one', group: 'Tax papers' });
  ok(a.now() === 'open' && it.sessionKey === 'machines' && it.origin === 'machines' && it.kind === 'notice' && it.text === 'The shared folder of Tax papers does not reach the far one' && it.detail === words.detail && it.detail.includes('Machines → the far one → Who can use it') && J(it.i18n) === J(words.i18n), 'B-907c: a machine that lets VibeSpace do nothing there by itself: ONE lasting notice names the group and the machine, and the place where a person changes it');
  ok(new Set(a.acts).size === 1 && a.acts[0] === 'system:ctx-sync', '…every look of that copy, the one at its home too, goes in the copy\'s own name');
  ok(journal.length === 1 && journal[0] === '[ctx-sync] group T-1 on machine far: hub_act_denied', '…the journal says it once, by the ids and the code: a refusal\'s own sentence, which may name the machine, is not printed');
  a.store.stop(); const a2 = await never({ at: a.d }), kept = a2.items().map((i) => i.id).join() === it.id && a2.now() === 'open';
  ok(kept, '…a hub started again reads it from the disk and finds it by its key: no second one');
  // …A FILE THAT DOES NOT GET THROUGH though the machine lets the copy in: its cause by a code and a closed kind, once a cause, never that machine's words
  const said = async (o = {}) => { const w = world(o), n = journal.length; for (const disk of ['ENOSPC: no space left on device', 'ENOSPC: no space left on device', 'EACCES: permission denied', null, 'EACCES: permission denied']) { w.disk = disk; await w.try(); } return journal.slice(n).map((l) => l.replace('[ctx-sync] group T-1 on machine far: ', '')); };
  const FULL = 'ctx_sync_push_failed (disk full)', SHUT = 'ctx_sync_push_failed (folder denied)', causes = await said();
  ok(J(causes) === J([FULL, SHUT, SHUT]), 'B-907c: the journal tells a full disk from a denied folder on that machine, each cause once, said again after a copy that got through; the path and the machine\'s own words are not printed');
  // ② gone by itself, and told again when it happens again
  await after(a2, 'lets'); const gone = a2.items()[0], was = `${gone.status} ${gone.resolvedBy}`; await after(a2, 'never');
  ok(was === 'done system' && a2.now() === 'open', '…gone by itself once a copy got through; refused again later, it is told again');
  // ③ a person who closed it is not told twice of one episode, nor one who cleared it off the list
  const c = await never(); c.store.setStatus(c.items()[0].id, 'done', 'user'); await c.try(); await c.round(); const closed = c.now(); await after(c, 'lets'); await after(c, 'never');
  ok(closed === 'done' && c.now() === 'open', '…closed by its person it stays closed while the same goes on, and is told anew once it had ended');
  c.store.setStatus(c.items()[0].id, 'done', 'user'); c.store.clearItems([c.items()[0].id]); await c.try(); await c.round();
  ok(!c.items().some((i) => i.status === 'open'), '…cleared off the list too');
  const wiped = (w) => { w.store.clearItems([w.items()[0].id]); return w.try().then(() => w.round()).then(() => w.items().length); }, o = await never(), one = `${await wiped(o)} ${o.now()}`; await after(o, 'lets'); const over = o.now(); await after(o, 'never');
  ok(one === '1 open' && over === 'done' && o.now().split(',').sort().join() === 'done,open', '…one whose content its person cleared while it stood was said: no second one while the same goes on; it ends as any other does, and what begins anew is told anew');
  // ④ no conversation of the group there: some rounds, never one; a round that could not read who is where counts for none
  const e = await never(); e.leave(); const seen = []; for (let i = 0; i < N.FOLDER_ROUNDS; i++) { await e.round(); seen.push(e.now()); }
  const b = await never(); b.leave(); await b.round(); await b.round(); b.back(); b.list = 'down'; await b.round(); b.leave(); await b.round(); await b.round(); const twice = b.now(); await b.round();
  ok(seen.join() === 'open,open,done' && twice === 'open' && b.now() === 'done', '…gone when the group has no conversation left there for three rounds of the timer in a row; one taken up again meanwhile, on a link that is down too, starts the count anew');
  const dark = {}; for (const held of ['groups', 'member', 'machines']) { const w = await never(); w.held = held; for (let i = 0; i < 2 * N.FOLDER_ROUNDS; i++) await w.round(); dark[held] = w.now(); }
  ok(J(dark) === J({ groups: 'open', member: 'open', machines: 'open' }), '…Task Groups, a membership or the machines not read yet: «no conversation there» is not known, and nothing ends');
  const off = await never(); off.on = false; for (let i = 0; i < N.FOLDER_ROUNDS; i++) await off.round();
  ok(off.now() === 'done', '…gone too when the person turned the integration off: nothing is copied then');
  // ⑤ only the list's own Never is said here. A link that fails, a judge that failed: nothing; that machine's own allow list, or a list that asks first: this one ends
  const heard = {}; for (const x of ['down', 'broken', 'denied', 'asks', 'own']) { const first = await after(world(), x), later = await after(await never(), x); heard[x] = `${first.now() || 'none'} ${later.now()}`; }
  ok(J(heard) === J({ down: 'none open', broken: 'none open', denied: 'none done', asks: 'none done', own: 'none done' }), 'B-907c: another answer of that machine files none of these; one that stands ends by an answer, never by a link that fails or a judge that failed');
  // …the asker itself: a machine that asks first has its one standing notice, with its words; its person closes that one, then sets the list to Never
  const ASK = require(`../${ASKER}`), asked = (w, Ask = ASK) => {
    const far = { id: 'far', name: 'the far one', exit: { hub: { mode: 'ask' } } }, asker = Ask.create({ hosts: { get: () => far }, userTodos: w.store, instanceKind: 'cluster', timers: { set: () => ({}), clear() { } } });
    w.judge = (payload) => asker.check('far', payload); w.set = (mode) => { far.exit.hub.mode = mode; asker.onPolicyChanged('far'); };
    /** a try that is held: its person closes the asker's notice, and the held act is refused by that */
    w.close = async () => { const p = w.try(); for (let i = 0; i < 5000 && !asker.list().length; i++) await new Promise((r) => setImmediate(r)); const on = w.rows(), [i] = w.store.snapshot().open; w.said = i.text; w.store.setStatus(i.id, 'done', 'user'); await p; return on; };
    return Object.assign(w, { asker });
  };
  const q = asked(world()), held = await q.close(), shut = q.rows(); await q.try(); const again = q.rows(); q.set('nobody'); await q.try(); const no = q.rows(); q.set('ask'); const p = q.try(); for (let i = 0; i < 5000 && !q.asker.list().length; i++) await new Promise((r) => setImmediate(r)); const both = q.rows(); q.set('everyone'); await p;
  ok(held === 'hub-act-standing' && shut === '' && again === '' && no === 'ours', '…the real asker: a list that asks first is told by the asker\'s one notice alone, also after its person closed it; the list set to Never is told by this one alone');
  ok(q.said === 'The shared folders of Task Groups do not reach the far one — its Hub automation asks first' && P.consequenceOf('system:ctx-sync', 'files') === 'other', '…and the asker\'s notice names the shared folders');
  ok(both === 'hub-act-standing,ours' && q.rows() === '', '…set from Never back to asking, the two stand side by side while the first question waits, and allowing it ends both');
  // ⑥ many groups on many machines: never refused by the limit of twenty meant for an agent that loops, and never in the way of a question
  const many = (n, Note = N) => { const s = storeOf(fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-notice-'))); made.push(path.dirname(s._file)); const box = Note.create({ getUserTodos: () => s, log: { } }); for (let i = 0; i < n; i++) box.refused(`far:T-${i}`, { machine: 'the far one', group: `group ${i}` }); return s; };
  const crowd = (s, Ask = ASK) => { const asker = Ask.create({ hosts: { get: () => ({ id: 'far', name: 'the far one' }) }, userTodos: s, instanceKind: 'cluster', timers: { set: () => ({}), clear() { } } }); for (const by of ['agent:claude:c1', 'system:ctx-sync']) asker.check('far', { op: 'run-cmd', cmd: 'ls', args: [], by }); return asker.list().length; };
  const full = many(25), notices = full.snapshot().open.length;
  ok(notices === 25 && crowd(full) === 2, '…twenty-five such notices all stand, and an agent\'s question and a background one are still put to the person');
  // …A GROUP WITH NO SHARED FOLDER: nothing is copied there, so a turn's look at that machine's home is nobody's, and nobody is told of folders
  const turn = async (on, o) => { const w = asked(world(o)); w.folder(on); const first = await w.base(), told = w.rows(), acts = w.acts.join(); w.set('everyone'); await w.base(); return J([first, acts, told, await w.base()]); };
  const bare = await turn(false), kept1 = await turn(true);
  ok(bare === J([null, '', '', null]), 'B-907c: a conversation whose Task Groups have no shared folder, on a machine that asks first: its turn asks nothing of that machine and nobody is told of a folder');
  const pair = asked(world()); pair.two = true; const looked = [pair.synced(), await pair.base(), pair.acts.join()]; pair.folder(false); const none = pair.synced(); pair.folder(true); pair.set('everyone'); await pair.base(); looked.push(none, await pair.base());
  ok(J(looked) === J(['T-1', null, 'system:ctx-sync', '', '/home/u/.vibespace/ctx/T-1']), '…a conversation of two Task Groups, one with a folder: that one is copied and looked for, the other never; with its folder taken away nothing is, and set again it is met by the next turn');
  const callers = [...read('src/agent-routes.js').matchAll(/(?<![.\w])remoteCtxBaseFor\(([^()]*)\)/g)].map((m) => m[1]);
  ok(callers.join(' | ') === 's, id | s, id | hit[0], hit[1]', '…and each of the three routes that ask for it hands the conversation\'s id with it: a conversation with no id is in no group');
  ok(kept1 === J([null, 'system:ctx-sync', 'hub-act-standing', '/home/u/.vibespace/ctx/T-1']), '…where one has a folder the look goes in the copy\'s name and is asked about; let through, the next turn names the copy there');
  // ⑦ RED COPIES
  const wire = (from, to, name) => M4.load(TGW, anchored(read(TGW), from, to, name), name), note = (from, to, name) => wire("require('./shared-folder-notice.js')", `require(${J(M4.write(NOTE, anchored(read(NOTE), from, to, name), name))})`, `${name}-wire`);
  const silent = await never({ Wiring: wire("&& e.ask === 'never') notLetIn.refused(", "&& e.ask === 'nobody') notLetIn.refused(", 'notice-silent') });
  ok(silent.items().length === 0, 'RED (the refusal not told): nothing is said, as before');
  const any = asked(world({ Wiring: wire(" && e.ask === 'never') notLetIn.refused(", ') notLetIn.refused(', 'notice-any-denied') })); await any.close();
  ok(any.rows() === 'ours', 'RED (any refusal of that code read as the list\'s Never): its person closes the asker\'s notice and is told a second time, that the machine lets nothing through');
  const deaf = await never({ Home: M4.load(HOSTS, anchored(read(HOSTS), "catch (err) { if (refused && (err?.code === 'op-not-allowed' || require('./device-acts.js').refusedByName(err))) refused(err); }\n    return null;", 'catch { }\n    return null;', 'home-deaf'), 'home-deaf').HostManager });
  ok(deaf.items().length === 0, 'RED (the look at the home swallows its refusal): a machine whose home was never read is never named');
  const plain = await never({ Wiring: wire("{ by: 'system:ctx-sync', refused:", '{ refused:', 'home-unnamed') });
  ok(plain.acts[0] === 'system:hosts', 'RED (the look at the home not named): it goes in the hub\'s general name, and that machine\'s list is asked about something else');
  const rash = await after(await never({ Wiring: wire("(refusedByName(e) && e.ask !== 'error')", 'refusedByName(e)', 'notice-ends-on-error') }), 'broken');
  ok(rash.now() === 'done', 'RED (a judge that failed read as an answer): the notice goes though nothing got through');
  const stays = await after(await never({ Wiring: wire('_ctxFailSaid.delete(key);\n      notLetIn.over(key);', '_ctxFailSaid.delete(key);', 'notice-stays') }), 'lets');
  ok(stays.now() === 'open', 'RED (a copy that got through not told): the notice stands though the folder is there');
  const CSF = 'src/ctx-sync.js', sync = (from, to, name) => wire("} = require('../ctx-sync');", `} = require(${J(M4.write(CSF, anchored(read(CSF), from, to, name), name))});`, `${name}-wire`);
  const swallowed = await said({ Wiring: sync("catch (e) { lost('ctx_sync_push_failed', e); }", 'catch { }', 'copy-swallowed') }), kindless = await said({ Wiring: wire(" (${e.copyKind})", '', 'copy-kindless') });
  ok(swallowed.length === 0, 'RED (a file that did not get through swallowed): a full disk on that machine is said nowhere');
  ok(J(kindless) === J(['ctx_sync_push_failed', 'ctx_sync_push_failed']), 'RED (the code with no kind): a full disk and a denied folder read the same, and the second is not said');
  const nags = await never({ Wiring: note('if (was && !endedOf(was) && (was.status !== \'open\' || was.clearedAt || was.text === w.text)) return;', '', 'notice-nags') }); nags.store.setStatus(nags.items()[0].id, 'done', 'user'); await nags.try();
  ok(nags.now() === 'open', 'RED (an episode not remembered): the notice its person closed is back a minute later');
  const back = await wiped(await never({ Wiring: note(' || was.clearedAt', '', 'notice-comes-back') }));
  ok(back > 1, 'RED (a cleared one read as never said): it is back within a minute, each time');
  const nosy = await turn(false, { Wiring: wire('if (ctxGroupsOf(session, id).length) hosts()', 'hosts()', 'base-of-no-folder') });
  ok(nosy.includes('hub-act-standing'), 'RED (the look made for any conversation there): its person is told that shared folders do not reach the machine, and there are none');
  const hasty = await never({ Wiring: note('FOLDER_ROUNDS = 3', 'FOLDER_ROUNDS = 1', 'notice-hasty') }); hasty.leave(); await hasty.round();
  ok(hasty.now() === 'done', 'RED (one round is enough): a conversation that is only being taken up again ends the notice');
  const blind = await never({ Wiring: wire('if (whole) notLetIn.round(seen);', 'notLetIn.round(seen);', 'notice-blind') }); blind.held = 'member'; for (let i = 0; i < N.FOLDER_ROUNDS; i++) await blind.round();
  ok(blind.now() === 'done', 'RED (a round that read nothing counted): a membership not read yet ends the notice');
  const few = many(25, M4.load(NOTE, anchored(read(NOTE), 'openCap: OPEN_CAP, ', '', 'notice-few'), 'notice-few')).snapshot().open.length, mute = crowd(many(25), M4.load(ASKER, anchored(read(ASKER), "sessionName: 'Machines', openCap: OPEN_CAP,\n          expiresAt", "sessionName: 'Machines',\n          expiresAt", 'asker-few'), 'asker-few'));
  ok(few === 20 && mute === 1, 'RED (the limit of twenty kept): five groups are never named, and an agent\'s question is refused unseen');
  for (const s of stores) if (s !== a.store) s.stop();
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
}

fs.rmSync(dir, { recursive: true, force: true });
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
