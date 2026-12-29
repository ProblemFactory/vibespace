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
import { anchored, scratch } from './scratch.mjs';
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
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-pair-')), far = new Map(), dev = fakeDevice(far), hides = new Set(), w = { d, far, dev, hides, lib: Lib, dirs: new Set(), room: null, on: {}, inv: {}, skips: [], ends: () => fs.rmSync(d, { recursive: true, force: true }) }, clock = () => Math.floor(Date.now() / 1000) + ahead, relOf = (p) => p.split('/ctx-remote/')[1];
    w.here = (rel, text, agoS = 0) => { const p = path.join(d, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); const t = Date.now() / 1000 - agoS; fs.utimesSync(p, t, t); }; w.there = (rel, text, agoS = 0) => { far.set(rel, { data: Buffer.from(text), mt: clock() - agoS }); };
    w.has = (rel) => { try { return fs.readFileSync(path.join(d, rel), 'utf8').slice(0, 40); } catch { return null; } }; w.farHas = (rel) => (far.has(rel) ? far.get(rel).data.toString().slice(0, 40) : null);
    dev.runCmd = async (cmd, args, o) => { if (cmd === 'rm') { if (w.on.rm) return w.on.rm(relOf(args[args.length - 1])); far.delete(relOf(args[args.length - 1])); return { stdout: '', code: 0 }; } w.asked = o; const out = (says ? `VS-NOW\t${clock()}\n` : '') + [...far].filter(([rel]) => !hides.has(rel)).map(([rel, f]) => `${f.mt}\t${sha(f.data)}\t./${rel}`).join('\n'); await w.on.listed?.(); return { stdout: out, code: 0, ...w.inv }; };
    const wr = dev.fsWrite, rd = dev.fsReadRange; dev.fsWrite = async (p, b, o) => { await w.on.write?.(relOf(p)); if (w.room != null) { if (w.tells && o.save) throw new Error(`${path.posix.basename(p)}: that machine has no room for the new bytes — the file is as it was`); far.set(relOf(p), { data: Buffer.from(b.subarray(0, w.room)), mt: clock() }); throw new Error('ENOSPC: no space left on device, write'); } await wr(p, b, o); far.get(relOf(p)).mt = clock(); await w.on.written?.(relOf(p)); }; dev.fsReadRange = async (...a) => { const r = await rd(...a); await w.on.read?.(relOf(a[0])); return r; };
    const at = dev.fsStat; dev.fsStat = async (p) => { await w.on.stat?.(relOf(p)); return w.dirs.has(relOf(p)) ? { stat: { size: 1, mtimeMs: 1000, isDir: true, link: false } } : at(p).then((r) => ({ stat: { ...r.stat, mode: w.mode } })); };   // (`dirs`: a folder stands there; `room`: a full disk there cuts what is written, unless it is asked for the room first and `tells`)
    w.sync = async (L = Lib) => { w.last = await L.syncGroupCtxOverDevice({ hosts: mkHosts(dev), hostId: 'h7', group: { id: 'g7', title: 'G7', contextDir: d }, remoteDir: rdir, names: { here: 'the desk', there: 'harbour' }, onSkip: (rel, why) => w.skips.push(`${rel} ${why}`) }); return w; };
    w.left = () => w.last.left.map((x) => `${x.rel} ${x.why}`).sort().join(', '); w.met = async (rel, text, agoS = 9000) => { w.here(rel, text, agoS); w.there(rel, text, agoS); await w.sync(); }; return w;   // (`met`: both had this)
  };
  /** one scene over the product and over a copy without its rule → [what it gave, what that one gave] */
  const both = async (scene, what, ...edits) => { const run = async (...e) => { const w = pair(life(...e)); w.again = () => life(...e); try { return await scene(w); } finally { w.ends(); } }; return [await run('as it is'), await run(what, ...edits)]; };   // (`again`: another life of the hub, of the same make)

  const kept = (w) => fs.readdirSync(w.d).filter((n) => n.includes('(kept ')).sort(), farKept = (w) => [...w.far.keys()].filter((n) => n.includes('(kept ')).sort(), text = (w, n) => fs.readFileSync(path.join(w.d, n), 'utf8');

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
  const ASK = ["      if (at === undefined || (at && !rm))", '      if (false)'];
  const lacks = (inv) => async (w) => { w.here('note.md', 'mine, older', 9000); w.there('note.md', 'theirs, newer'); w.here('new.md', 'only here'); w.hides.add('note.md'); w.inv = inv; await w.sync(); return { note: w.farHas('note.md'), sent: w.farHas('new.md'), left: w.left(), failed: w.last.failed ? `${w.last.failed.code} ${w.last.failed.copyKind}` : '' }; };
  const [b, bRed] = await both(lacks({}), 'the place there is not asked', ASK), [b2, b2Red] = await both(lacks({ timedOut: true, code: 1 }), 'the place there is not asked', ASK);
  ok(J(b) === J({ note: 'theirs, newer', sent: 'only here', left: 'note.md unread-there', failed: '' }), '② its list lacks a file that stands there: ours is not laid over it, and it is named; one that is really not there goes ' + J(b)); ok(bRed.note === 'mine, older', 'RED (the release): an older one is laid over a newer one there ' + J(bRed));
  ok(J(b2) === J({ note: 'theirs, newer', sent: 'only here', left: '', failed: 'ctx_sync_list_cut timed out' }) && b2Red.note === 'mine, older', '…its list ended at its bound: nothing it lacks is written over, the pass says why; RED: a list cut short is taken for whole ' + J([b2, b2Red]));
  // ③ ONE THAT CHANGES WHILE IT IS ON ITS WAY. The copy's own time is when it was laid: behind the edit that was made meanwhile
  const STEP = [/    const was = base\.get\(f\.r\); if \(was && was === rm\.sha\)[^]*?return rm\.mt <= f\.mt \+ 1;/, '    return rm.mt <= f.mt + 1;'];
  const [c, cRed] = await both(async (w) => { w.here('note.md', 'the first words', 60); w.on.written = () => { delete w.on.written; w.here('note.md', 'the words written meanwhile', 5); }; await w.sync(); await w.sync(); return [w.has('note.md'), w.farHas('note.md')]; }, 'the times alone', STEP);
  ok(J(c) === J(Array(2).fill('the words written meanwhile')), '③ saved here while its copy went there: the next pass takes the new words there ' + J(c)); ok(J(cRed) === J(Array(2).fill('the first words')), 'RED (the times alone, the release): the older copy comes back over them ' + J(cRed));
  const [c2, c2Red] = await both(async (w) => { w.there('note.md', 'the first words', 60); w.on.read = () => { delete w.on.read; w.there('note.md', 'the words written meanwhile', 5); }; await w.sync(); await w.sync(); return [w.has('note.md'), w.farHas('note.md')]; }, 'the times alone', STEP);
  ok(J(c2) === J(Array(2).fill('the words written meanwhile')) && J(c2Red) === J(Array(2).fill('the first words')), '…and saved there while its copy came here; RED: ours, the older, goes over it ' + J([c2, c2Red]));
  // ④ TWO CLOCKS: that machine's stands ten minutes ahead. A person saves here a minute behind the copy
  const later = async (w, L) => { w.here('note.md', 'the first words', 60); await w.sync(); w.here('note.md', 'saved a minute later', -60); if (L) fs.rmSync(path.join(w.d, '.vibespace'), { recursive: true }); /* (nothing is known of the pair any more: the clocks alone) */ await w.sync(L); return [w.has('note.md'), w.farHas('note.md')]; }, apart = async (Lib, L) => { const w = pair(Lib, { ahead: 600 }); try { return await later(w, L); } finally { w.ends(); } };
  const NOW = ['ahead = its > gotAt ? its - gotAt : its < sentAt ? its - sentAt : 0; continue;', 'continue;'], e = [await apart(life('as it is')), await apart(life('as it is'), life('as it is')), await apart(life('the times alone', STEP, NOW)), await apart(life('as it is'), life('its clock is not asked', NOW))];
  ok(J(e.slice(0, 2)) === J(Array(2).fill(Array(2).fill('saved a minute later'))), '④ that machine\'s clock ten minutes ahead: what is saved here behind the copy goes there, in the same life of the hub and behind a restart of it ' + J(e.slice(0, 2)));
  ok(J(e.slice(2)) === J(Array(2).fill(Array(2).fill('the first words'))), 'RED (the release; and a restarted hub that does not ask that clock): the older copy, dated ahead, comes back over it ' + J(e.slice(2)));
  // ⑤ ONE THAT CHANGES BETWEEN THE LISTS AND ITS TURN: neither side's new form is written over
  const [g, gRed] = await both(async (w) => { await w.met('note.md', 'mine, older'); w.there('note.md', 'theirs, newer', 60); w.on.read = () => { delete w.on.read; w.here('note.md', 'saved right now'); }; await w.sync(); return w.has('note.md'); }, 'landed unasked', ['    if (!await free()) { await fsp.unlink(tmp); return false; }\n', '']);
  const [h, hRed] = await both(async (w) => { await w.met('note.md', 'theirs, older'); w.here('note.md', 'mine, newer', 60); w.on.listed = () => { delete w.on.listed; w.there('note.md', 'saved there right now'); }; await w.sync(); return w.farHas('note.md'); }, 'sent unasked', ['      if (at && rm && at.mt !== rm.raw) continue;', '      if (false) continue;']);
  ok(g === 'saved right now' && gRed === 'theirs, newer', '⑤ saved here while the other one is read: it stands; RED (nobody looks before the name changes hands) ' + J([g, gRed])); ok(h === 'saved there right now' && hRed === 'mine, newer', '…and saved there behind its list: it stands there; RED (the place is not asked) ' + J([h, hRed]));
  { const page = fs.readFileSync(new URL('../src/lib/task-detail.js', import.meta.url), 'utf8'), bare = LEFT.filter((k) => !new RegExp(`(?:'${k}'|\\b${k}): \\(\\) => t\\('`).test(page)); ok(LEFT.length === 12 && bare.length === 0, `each reason a file is left for has its words on the group's page ${J(bare)}`); }
  // ⑥ what cannot be read here is not older, what is over the bound there is said, and a file lands whole: under its own name at once, its mode kept
  const HOUR = '.vs-ctx-0123456789ab', FRESH = '.vs-ctx-ba9876543210', SAVE = '.vs-save-0123456789ab';
  const shut = async (w) => {
    await w.met('tool.sh', 'old'); fs.chmodSync(path.join(w.d, 'tool.sh'), 0o750); const rf = fs.promises.readFile, old = (n) => { fs.writeFileSync(path.join(w.d, n), 'cut'); fs.utimesSync(path.join(w.d, n), 1, 1); }; w.here('shut.md', 'mine', 9000); w.there('shut.md', 'theirs, newer'); w.here('big.md', 'mine, small', 9000); w.there('big.md', Buffer.alloc(FILE_CAP + 10, 0x63)); w.there('only-big.md', Buffer.alloc(FILE_CAP + 10, 0x63)); w.there('tool.sh', 'new');
    old(HOUR); old(`${HOUR}.part`); old(SAVE); fs.writeFileSync(path.join(w.d, FRESH), 'on its way'); w.there('.vs-save-aaaaaaaaaaaa', 'cut there'); w.there('.vs-ctx-aaaaaaaaaaaa', 'cut there');
    fs.promises.readFile = async (p, ...x) => { if (String(p) === path.join(w.d, 'shut.md') ) throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); return rf.call(fs.promises, p, ...x); }; try { await w.sync(); } finally { fs.promises.readFile = rf; }
    const got = { here: [w.has('shut.md'), w.has('big.md'), w.has('only-big.md')], left: w.left(), skips: w.skips.slice(), tool: [w.has('tool.sh'), (fs.statSync(path.join(w.d, 'tool.sh')).mode & 0o777).toString(8)], temps: fs.readdirSync(w.d).filter((n) => n.startsWith('.vs-')).sort().join(), crossed: [...w.far.keys()].filter((n) => n.startsWith('.vs-')).length };
    fs.rmSync(path.join(w.d, 'shut.md'), { force: true }); w.far.delete('shut.md'); await w.sync(); return { ...got, then: [w.last.pushed, w.last.pulled] };
  };
  const [s6, s6Red] = await both(shut, 'what cannot be read here is the older', ["if (!f.sha) { if (rm && f.sha === undefined) leave(f.r, 'unread-here'); continue; }", 'if (!f.sha) { if (rm) toPull.add(f.r); continue; }'], ["if (was) leave(rel, 'big-there'); continue; }", 'continue; }']);
  ok(J(s6.here) === J(['mine', 'mine, small', null]) && s6.left === 'big.md big-there, shut.md unread-here' && J(s6.skips) === J(['big.md size-there', 'only-big.md size-far']), '⑥ one that cannot be read here, and one over the bound there: neither is taken for the older; each is named ' + J([s6.left, s6.skips]));
  ok(s6Red.here[0] === 'theirs, newer' && s6Red.left === '', 'RED (what cannot be read here is the older one; nothing said of the bound): it is written over unread, and nobody is told of the other ' + J([s6Red.here, s6Red.left]));
  ok(J(s6.tool) === J(['new', '750']) && s6.temps === [FRESH, SAVE].sort().join() && s6.crossed === 2 && J(s6.then) === J([0, 0]), '…a file lands whole and keeps its mode; what a killed hub left of this copy\'s own goes after an hour, one on its way stays, a save\'s that was cut short is never touched, and none crosses over; a second pass moves nothing ' + J([s6.tool, s6.temps, s6.then]));
  const swept = await life('a save\'s goes too', ["  if (OWN_TEMP.test(e.name))", '  if (STAGED.test(e.name))']), sw = pair(swept); await shut(sw); ok(!fs.existsSync(path.join(sw.d, SAVE)), 'RED (every such name swept): the one whole text of a save that was cut short is taken away'); sw.ends();
  // ⑦ A WRITE THERE THAT ENDS HALF WAY, OR WHOSE ANSWER IS LOST: what stands there is this copy's own, dated now, and never newer than what a person saved here
  const OWN = ['if (!s) return false; if (rm.sha === s.sha) return true;', 'return false;'], KEPT7 = 'what a person saved here';
  const half = (room, { first = false, again = null, tells = false } = {}) => async (w) => {
    if (!first) { w.here('note.md', 'what stood on both', 60); await w.sync(); } w.here('note.md', KEPT7, 5); Object.assign(w, { room, tells }); await w.sync(); const cut = w.farHas('note.md'), why = w.last.failed && w.last.failed.copyKind;
    if (again) w.here('note.md', again, 3); w.room = null; await w.sync(); return [cut, why, w.has('note.md'), w.farHas('note.md')];
  };
  const halves = [[half(6), 'what a', KEPT7], [half(0), '', KEPT7], [half(6, { first: true }), 'what a', KEPT7], [half(6, { again: 'saved once more' }), 'what a', 'saved once more']], h7 = []; for (const [scene, cut, text] of halves) { const [x, red] = await both(scene, 'a cut one is somebody\'s words', OWN); h7.push(J(x) === J([cut, 'disk full', text, text]) && J(red) === J([cut, 'disk full', cut, cut]) ? '' : J([x, red])); }
  ok(h7.every((x) => x === ''), '⑦ a full disk there cuts the file, to its begin or to nothing, one that was new there too, and it is saved here once more meanwhile: what stands here goes there at the next pass; RED (it is taken for somebody\'s newer words, the release): the cut one comes back over what was saved ' + h7.join(' '));
  const [t7, t7Red] = await both(half(6, { tells: true }), 'sent without the word', ['{ by: BY, save: true, ...LET }', '{ by: BY, ...LET }']), [, t7Dumb] = await both(half(6, { tells: true }), 'its words are not known', ['|has no room for the new bytes', '']);
  ok(t7[0] === 'what stood on both' && t7Red[0] === 'what a' && t7[1] === 'disk full' && t7Dumb[1] !== 'disk full', '…an agent that asks for the room first leaves the file there as it was; RED (sent without that word): it is cut; and its own words for that are known for a full disk ' + J([t7, t7Red, t7Dumb]));
  const [n7, n7Red] = await both(async (w) => { w.here('note.md', 'the first words', 60); w.on.written = () => { delete w.on.written; w.here('note.md', 'saved here meanwhile', 5); throw new Error('device link closed'); }; await w.sync(); await w.sync(); return [w.has('note.md'), w.farHas('note.md')]; }, 'a landed one is somebody\'s words', OWN);
  ok(J(n7) === J(Array(2).fill('saved here meanwhile')) && J(n7Red) === J(Array(2).fill('the first words')), '…one that landed there and whose answer was lost: what was saved here meanwhile goes there; RED: the older one comes back over it ' + J([n7, n7Red]));
  { const w = pair(), n = 9 * 1024 * 1024; for (const rel of ['a.bin', 'b.bin']) w.here(rel, Buffer.alloc(n, rel), 5); w.room = 5; await w.sync(); const cut = [...w.far.values()].map((f) => f.data.length); w.room = null; await w.sync(); ok(J(cut) === J([5, 5]) && J([...w.far.values()].map((f) => f.data.length)) === J([n, n]) && w.last.pulled === 0, '…two whose bytes together are more than this copy remembers: both go there again, whole'); w.ends(); }
  // ⑧ PAST THE THOUSANDTH FILE: the list here ends, and the ones beyond it are compared one by one
  const beyond = async (w) => {
    const rl = fs.promises.readdir, by = (a, b) => (a.name < b.name ? -1 : 1), out = []; fs.promises.readdir = async (p, ...x) => { const l = await rl.call(fs.promises, p, ...x); return String(p) === w.d ? l.sort(by) : l; };
    for (const rel of [...Array.from({ length: MAX_FILES }, (_, i) => `n${i}.md`), 'zz.md']) { w.here(rel, 'the same', 60); w.there(rel, 'the same', 60); }
    try {
      await w.sync(); out.push(w.left()); w.there('zz.md', 'changed there', 30); await w.sync(); out.push(w.left(), w.has('zz.md'));
      w.here('zz.md', 'changed here'); await w.sync(); out.push(w.left()); w.there('zz.md', 'changed there too'); await w.sync(); out.push(w.left(), !!w.last.left[0]?.differs, w.has('zz.md'), w.farHas('zz.md')); return out;
    } finally { fs.promises.readdir = rl; }
  };
  const [o8, o8Red] = await both(beyond, 'nothing is compared', ['      if (!lf && overCount) {', '      if (false) {']);
  ok(J(o8) === J(['', '', 'changed there', '', 'zz.md count', true, 'changed here', 'changed there too']), '⑧ one file more than the bound, the same on both sides: nothing is said of it; one that changes there arrives; one that is not the same any more on either side is named, and neither is written over ' + J(o8));
  ok(o8Red[0] === 'zz.md unread-here' && o8Red[2] === 'the same', 'RED (not compared): a file that is the same is named, and a change there never arrives ' + J(o8Red.slice(0, 3)));
  // ⑨ THE OTHER ROAD WAS TAKEN MEANWHILE: what this one remembers of the pair is forgotten (here its rsync is on no path, so it ends where it would begin)
  const NORS = { async _ssh() { return 'VS-RSYNC-PLAIN'; }, sshEnv: () => ({ PATH: '/nowhere' }), sshCmd: () => 'ssh', dest: () => 'u@h' };
  const over9 = (again) => async (w) => { w.here('note.md', 'A', 60); await w.sync(); const e = await w.lib.syncGroupCtxOverRsync({ hosts: NORS, host: { id: 'h7' }, group: { id: 'g7', contextDir: w.d }, remoteDir: rdir }).then(() => null, (x) => x); w.there('note.md', 'B', 30); w.here('note.md', 'A'); await w.sync(again ? life('as it is') : undefined); return [e && e.code, w.has('note.md'), w.farHas('note.md')]; }, [r9, r9Red] = await both(over9(false), 'the pair is remembered', ['await forget(host.id, folder, remoteDir)', 'await stepOf(host.id, folder, remoteDir)']), [a9, a9Red] = await both(over9(true), 'the folder remembers it', [' if (n) await keepStep(m, hostId, local, remoteDir);', '']);
  ok(J(r9) === J(['ctx_sync_push_failed', 'A', 'A']) && J(r9Red) === J(['ctx_sync_push_failed', 'B', 'B']), '⑨ the rsync pair laid B there, and a person put A back here: A stands; RED (the pair remembered): «this side has not moved», and B comes over it ' + J([r9, r9Red]));
  ok(J(a9) === J(r9) && J(a9Red) === J(r9Red), '…and where the hub began anew behind it; RED (forgotten by this life alone, not in the folder\'s record): the same ' + J([a9, a9Red]));
  // ⑩ WHAT LANDS HERE, over a file that is not simply this account's own
  const real = Object.fromEntries(['lstat', 'open', 'access', 'chown', 'writeFile'].map((k) => [k, fs.promises[k]])), lands = async (w, plan = {}) => {
    const file = path.join(w.d, 't.md'), chowns = []; await w.met('t.md', 'old'); w.there('t.md', 'new words from there'); plan.before?.(file); const ino = fs.statSync(file).ino, as = (o) => { fs.promises.lstat = async (p, ...x) => { const st = await real.lstat.call(fs.promises, p, ...x); if (String(p) === file) for (const [k, n] of Object.entries(o)) st[k] += n; return st; }; };
    if (plan.as) as(plan.as); if (plan.noNew) fs.promises.open = async (p, ...x) => { if (/\.vs-ctx-/.test(String(p))) throw Object.assign(new Error(plan.noNew), { code: plan.noNew }); return real.open.call(fs.promises, p, ...x); };
    if (plan.noWrite) fs.promises.access = async () => { throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); }; fs.promises.chown = async (p, u, g) => { chowns.push([/\.vs-ctx-[0-9a-f]{12}$/.test(String(p)), u - process.getuid(), g - fs.statSync(file).gid].join()); if (plan.noChown) throw Object.assign(new Error('EPERM'), { code: 'EPERM' }); };
    if (plan.full) fs.promises.writeFile = async (p, b, ...x) => { if (String(p) !== file) return real.writeFile.call(fs.promises, p, b, ...x); fs.writeFileSync(file, b.subarray(0, 3)); throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); };
    try { await w.sync(); } finally { Object.assign(fs.promises, real); }
    const got = [w.has('t.md'), fs.statSync(file).ino === ino ? 'in place' : 'a new one', w.last.failed ? w.last.failed.copyKind : '', chowns.join(' '), fs.readdirSync(w.d).filter((n) => n !== '.vibespace').length, w.left()]; if (plan.then) got.push(...await plan.then(w)); return got;
  };
  const NEW = 'new words from there', ALONE = ["  if (was && !(was.nlink === 1 && (typeof process.getuid !== 'function' || was.uid === process.getuid()))) return overIt(file, data, free);\n", ''], shows = async (plan, ...edits) => both((w) => lands(w, plan), 'landed like any other', ...edits);
  if (typeof process.getuid !== 'function') console.log('  SKIP ⑩ what lands over another account\'s file: no accounts on this system');
  else {
    const other = path.join(os.tmpdir(), `vs-ctx-second-${process.pid}.md`), second = (file) => { fs.rmSync(other, { force: true }); fs.linkSync(file, other); }, readOther = () => [fs.readFileSync(other, 'utf8')];
    const [l1, l1Red] = await shows({ before: second, then: readOther }, ALONE), [l2, l2Red] = await shows({ as: { uid: 1 } }, ALONE); fs.rmSync(other, { force: true });
    ok(J(l1) === J([NEW, 'in place', '', '', 1, '', NEW]) && J(l2) === J([NEW, 'in place', '', '', 1, '']) && l1Red[6] === 'old' && l2Red[1] === 'a new one', '⑩ a file with a second name, and one of another account: written in place, so both names have it and it stays theirs; RED: a new one takes the name ' + J([l1, l2, l1Red, l2Red]));
    const [l3, l3Red] = await shows(process.getuid() === 0 ? { noWrite: true } : { before: (file) => fs.chmodSync(file, 0o444) }, [/      if \(was && !await fsp\.access\([^\n]*\n/, '']);
    ok(J(l3) === J(['old', 'in place', '', '', 1, 't.md shut-here']) && l3Red[0] === NEW, '…one that is read-only here stands, and is named; RED (nobody asks): it is replaced ' + J([l3, l3Red]));
    const l4 = []; for (const noNew of ['EACCES', 'EPERM', 'EROFS', 'EBUSY', 'ENOSPC']) l4.push(await shows({ noNew }, ["new Set(['EACCES', 'EPERM', 'EROFS', 'EBUSY'])", 'new Set()']));
    ok(l4.slice(0, 4).every(([x, red]) => J(x) === J([NEW, 'in place', '', '', 1, '']) && red[0] === 'old') && J(l4[4][0]) === J(['old', 'in place', 'disk full', '', 1, '']), '…a folder that takes no new file: in place, as before; a full disk: the old one stands whole; RED: it never arrives ' + J(l4));
    const [l5, l5Red] = await shows({ as: { gid: 1 } }, ['    if (was && (await fsp.lstat(tmp)).gid !== was.gid) await fsp.chown(tmp, was.uid, was.gid);\n', '']), [l6] = await shows({ as: { gid: 1 }, noChown: true });
    ok(J(l5) === J([NEW, 'a new one', '', 'true,0,1', 1, '']) && l5Red[3] === '' && J(l6) === J([NEW, 'in place', '', 'true,0,1', 1, '']), '…a file that a group shares keeps its group, and is written in place where this account may not give it; RED: its group is this account\'s ' + J([l5, l5Red, l6]));
    const [l7, l7Red] = await shows({ as: { uid: 1 }, full: true, then: async (w) => { await w.sync(); return [w.has('t.md'), w.farHas('t.md')]; } }, [' e.begun = hashOf(now);', ' { }']);
    ok(J(l7) === J(['new', 'in place', 'disk full', '', 1, '', NEW, NEW]) && J(l7Red.slice(6)) === J(['new', 'new']), '…a full disk HERE cuts one that is written in place: the next pass brings it whole; RED: the cut one goes over the good one there ' + J([l7, l7Red]));
  }
  // ⑪ A LINK THAT IS GONE SAYS NOTHING OF A FILE; that machine's own word of its disk does
  const says = (words) => async (w) => { w.here('note.md', 'mine', 5); w.on.stat = () => { throw new Error(words); }; await w.sync(); return [w.left(), w.last.failed ? `${w.last.failed.code} ${w.last.failed.copyKind}` : '']; }, DEAD = ['if (!its) throw e; return', 'if (!its) return undefined; return'];
  const [u1, u1Red] = await both(says('fs-op timeout'), 'no answer is a word of the file', DEAD), [u2] = await both(says("EACCES: permission denied, stat '/x'"), 'no answer is a word of the file', DEAD);
  ok(J(u1) === J(['', 'ctx_sync_push_failed timed out']) && u1Red[0] === 'note.md unread-there' && J(u2) === J(['note.md unread-there', '']), '⑪ no answer in its time: a failure of the pass, and no file is named; that machine\'s own refusal names it; RED: every file of a machine that is away would be named ' + J([u1, u1Red, u2]));
  // ⑫ A FOLDER WHERE THE OTHER SIDE HAS A FILE
  const [f12, f12Red] = await both(async (w) => { fs.mkdirSync(path.join(w.d, 'x.md')); w.there('x.md', 'a file there'); w.here('y.md', 'a file here'); w.dirs.add('y.md'); await w.sync(); return [w.left(), w.last.left.every((x) => x.differs), w.last.failed ? w.last.failed.code : '']; }, 'a folder is a free place', ['      if (st === null) return true;', '      if (st === null || st.isDirectory()) return true;'], ["      if (at && at.isDir) { leave(f.r, 'folder-there'); continue; }\n", '']);
  ok(J(f12) === J(['x.md folder-here, y.md folder-there', true, '']) && f12Red[0] !== f12[0] && f12Red[2] === 'ctx_sync_pull_failed', '⑫ a folder here where a file stands there, and the other way: each is named; RED: the journal alone has a failure ' + J([f12, f12Red]));
  // ⑬ ITS LIST ENDED IN THE MIDDLE OF A NAME
  const [t13, t13Red] = await both(async (w) => { const s = Math.floor(Date.now() / 1000); w.here('no', 'mine, newer', 60); w.there('no', 'theirs, older', 9000); w.inv = { stdout: `VS-NOW\t${s}\n${s}\t${sha('the text of note.md')}\t./no`, timedOut: true, code: 1 }; await w.sync(); return [w.has('no'), w.last.cut, w.asked.waitMs > w.asked.timeoutMs]; }, 'its last line is whole', [' if (cut) lines.pop();', '']);
  ok(J(t13) === J(['mine, newer', true, true]) && t13Red[0] === 'theirs, older', '⑬ a list that ended in the middle of a name says nothing of the file that the begin of it names, and this side waits long enough for it to come home; RED: that one is written over by an older one ' + J([t13, t13Red]));
  // ── BOTH WERE CHANGED: NOBODY'S WORDS ARE THROWN AWAY (主开发 r19231) ──
  const FORM = (whose, ext = '.md') => new RegExp(`^note \\(kept from ${whose} \\d{4}-\\d\\d-\\d\\d \\d\\d\\.\\d\\d( \\d+)?\\)${ext.replace('.', '\\.')}$`);
  const met = (w) => w.met('note.md', 'one', 90);
  const [p1, p1Red] = await both(async (w) => { await met(w); w.there('note.md', 'theirs', 30); w.here('note.md', 'ours, later', 10); await w.sync(); const first = kept(w), after = w.last.beside; await w.sync(); await w.sync(); return { first, says: first.map((n) => text(w, n)), after, at: [w.has('note.md'), w.farHas('note.md')], there: farKept(w), still: w.last.pushed + w.last.pulled + w.last.kept }; }, 'the earlier one is thrown away', ['    both.add(f.r); return', '    return']);
  ok(p1.first.length === 1 && FORM('harbour').test(p1.first[0]) && p1.says[0] === 'theirs' && J(p1.after) === J(p1.first) && J(p1.at) === J(['ours, later', 'ours, later']) && p1.there.length === 0 && p1.still === 0, '⑭ changed on both sides, ours the later: it stands at the name on both, theirs lies beside it on this computer under a name that says whose it was and when; and then nothing moves any more ' + J(p1));
  ok(p1Red.first.length === 0 && J(p1Red.at) === J(['ours, later', 'ours, later']), 'RED (the later one wins, and that is all): their words are nowhere ' + J(p1Red));
  const run = async (scene, Lib = life('as it is')) => { const w = pair(Lib); try { return await scene(w); } finally { w.ends(); } };
  const p2 = await run(async (w) => { await met(w); w.here('note.md', 'ours', 30); w.there('note.md', 'theirs, later', 5); await w.sync(); return { k: kept(w), says: kept(w).map((n) => text(w, n)), at: w.has('note.md') }; });
  ok(p2.k.length === 1 && FORM('the desk').test(p2.k[0]) && p2.says[0] === 'ours' && p2.at === 'theirs, later', '…theirs the later: ours is kept, by this computer\'s name ' + J(p2));
  // one side alone moved: no copy, also behind a restart of the hub, for what both had is kept in the folder; and where that is not known both may have been changed
  const restart = (gone, Lib) => run(async (w) => { await met(w); w.there('note.md', 'theirs, later', 5); if (gone) fs.rmSync(path.join(w.d, '.vibespace'), { recursive: true }); await w.sync(Lib || life('as it is')); return [w.has('note.md'), kept(w).length, [...w.far.keys()].some((n) => n.startsWith('.vibespace'))]; });
  const [r1, r2] = [await restart(false), await restart(true)]; ok(J(r1) === J(['theirs, later', 0, false]) && J(r2) === J(['theirs, later', 1, false]), '…only one side was changed, and the hub began anew meanwhile: no copy (it knows from the folder what both had); that record gone, the earlier one is kept, for nobody can say ' + J([r1, r2]));
  const r3 = await restart(false, life('the record is not read', ['if (o.v === 1 && o.there === remoteDir) {', 'if (false) {'])); ok(r3[1] === 1, 'RED (the folder\'s record is not read): a copy at each start of the hub ' + J(r3));
  // the same words are kept once, an empty one never, and two that are written by turns fill nothing: five, then both stay as they are and the row says it
  const same = await run(async (w) => { await met(w); for (const ours of ['ours a', 'ours b', 'ours c']) { w.there('note.md', 'theirs again', 30); w.here('note.md', ours, 10); await w.sync(); } w.there('note.md', '', 30); w.here('note.md', 'ours d', 10); await w.sync(); return kept(w).length; });
  const turns = await run(async (w) => { await met(w); const n = []; let read = 0; w.on.read = () => { read++; }; for (let i = 0; i < 8; i++) { w.there('note.md', `theirs ${i}`, 30); w.here('note.md', `ours ${i}`, 10); await w.sync(); n.push(kept(w).length); } return { n, left: w.left(), at: [w.has('note.md'), w.farHas('note.md')], read }; });
  ok(same === 1, '…the same words three times over are kept once, and an empty file holds none ' + same); ok(J(turns) === J({ n: [1, 2, 3, 4, 5, 5, 5, 5], left: 'note.md kept-most', at: ['ours 7', 'theirs 7'], read: 5 }), '…two that are written by turns: five are kept, then neither goes over the other, it is named, and is not read for nothing ' + J(turns));
  { const KB = require('../src/kept-beside.js'), long = 'x'.repeat(240) + '.md', put = []; for (const [p, from] of [['a/note.md', null], ['a/Makefile', 'har(b)our/\u202e x'], ['a/' + long, 'h'.repeat(90)], ['a/v.a-very-long-ending-of-a-file', null]]) await KB.beside(path.join(os.tmpdir(), 'vs-none-there', p), async (to) => { put.push([path.basename(to), KB.isKept(to), KB.isKept(to, path.join(os.tmpdir(), 'vs-none-there', p)), KB.isKept(to, path.join(os.tmpdir(), 'vs-none-there', 'a/other.md')), Buffer.byteLength(path.basename(to)) <= 255]); return to; }, { from });
    ok(/^note \(kept here \d{4}-\d\d-\d\d \d\d\.\d\d\)\.md$/.test(put[0][0]) && /^Makefile \(kept from har b our x \d{4}-\d\d-\d\d \d\d\.\d\d\)$/.test(put[1][0]) && put.every((x) => x[1] && x[2] && !x[3] && x[4]), '…the name, one rule for every road (src/kept-beside.js): its own ending, no letter a disk or the form would trip over, short enough, and known again as a version of that very file ' + J(put.map((x) => [x[0].length, ...x.slice(1)])));
    const glob = new RegExp(`^${KB.PATTERN.replace(/[()./]/g, '\\$&').replace(/\*/g, '[^/]*')}$`), taken = []; await KB.beside(path.join(os.tmpdir(), 'vs-none-there', 'note.md'), async (to) => { taken.push(path.basename(to)); return taken.length > 1 ? to : null; }, { from: 'harbour' });
    ok(put.every((x) => glob.test(x[0])) && taken.every((n) => glob.test(n)) && !['note.md', 'what we kept 2026-12-29.md', 'a (kept) b.md'].some((n) => glob.test(n)) && / 2\)\.md$/.test(taken[1]), '…the rsync road\'s pattern knows the same names and no other; a name that is taken meanwhile gives way to the next one ' + J(taken)); }
  // ── THE ROUND BEHIND IT (主开发 r19260) ──
  // ⑮ A START OF THE HUB while that machine is still full: what went is in the folder's record, its bytes are in the file here
  const over = (room) => async (w) => { w.here('note.md', KEPT7, 5); w.room = room; await w.sync(); await w.sync(w.again()); w.room = null; await w.sync(w.again()); return [w.has('note.md'), w.farHas('note.md')]; }, ov = []; for (const room of [0, 6]) ov.push(await both(over(room), 'the record does not know it', ['of Object.entries(o.sent || {})) if', 'of []) if']));
  ok(ov.every(([x, red]) => J(x) === J([KEPT7, KEPT7]) && J(red) !== J(x)), '⑮ the hub begins anew twice while that machine is full: the empty or cut file there is still this copy\'s own, and what stands here goes there once there is room; RED (the record says nothing of it): it is taken for somebody\'s ' + J(ov));
  // ⑯ …BUT «OUR OWN» HAS A TIME: a file that somebody empties or cuts down an hour later is theirs
  const later16 = (text) => async (w) => { await w.met('log.md', 'v0'); w.here('log.md', 'first line, second line', 5); w.on.written = () => { delete w.on.written; throw new Error('device link closed'); }; await w.sync(); w.there('log.md', text, -3600); await w.sync(); return [w.has('log.md'), w.farHas('log.md'), kept(w).length]; }, ow = []; for (const text of ['', 'first line']) ow.push([text, ...await both(later16(text), 'its time is not asked', ['if (rm.mt < s.at - 2 || rm.mt > s.end) return false; ', ''])]);
  ok(ow.every(([text, x, red]) => J(x) === J([text, text, 1]) && J(red.slice(0, 2)) === J(Array(2).fill('first line, second line'))), '⑯ emptied, or cut down to its first line, an hour behind a push whose answer was lost: it stays as somebody made it, and the longer text lies beside it; RED (its time not asked): the older text is laid over it ' + J(ow));
  // ⑰ A LIST THAT ENDED AT ITS BOUND, on a machine that has a second road
  const twoRoads = async (transport, inv, ...edits) => { const Lib = life('a cut list is enough', ...edits), w = pair(Lib); w.here('a.md', 'ours'); w.inv = inv; let ssh = 0, r = null; const hosts = { ...mkHosts(w.dev), async _ssh() { ssh++; throw new Error('stop here: the second road is entered'); }, sshCmd: () => 'ssh', dest: () => 'u@h' }; try { r = await Lib.syncGroupCtx({ hosts, host: { id: 'h7', transport }, group: { id: 'g7', contextDir: w.d }, remoteDir: rdir }); } catch { /* that road ends where it begins */ } const got = [ssh, !!r && r.cut, w.farHas('a.md')]; w.ends(); return got; };
  const TIMED = { timedOut: true, code: 1 }, k17 = [await twoRoads('ssh', TIMED), await twoRoads('ssh', { truncated: true }), await twoRoads('dial', TIMED), await twoRoads('ssh', TIMED, ['  if (consent && (inv?.timedOut || inv?.truncated)) throw ', '  if (false) throw '])];
  ok(J(k17) === J([[1, false, null], [1, false, null], [0, true, 'ours'], [0, true, 'ours']]), '⑰ a machine reached by SSH whose list ended at its bound: the rsync road is taken, before anything is written; a paired one keeps the part it gave; RED: the SSH one keeps a part too, and what is beyond it never goes ' + J(k17));
  // ⑲ THE TWO ROADS BY TURNS (a stand-in for the rsync pair that ends clean; the copy itself is made here, newer wins, times kept, kept names let be). The clock goes on by a minute each time
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ctx-bin-')), realNow = Date.now, RS = { ...NORS, sshEnv: () => ({ PATH: bin }) }; fs.writeFileSync(path.join(bin, 'rsync'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const rsyncs = async (w, only = null, lie = null) => {   // (`only`: it ended half way, behind these names; `lie`: the versions beside a file that the row names)
    w.via = await w.lib.syncGroupCtxOverRsync({ hosts: RS, host: { id: 'h7' }, group: { id: 'g7', contextDir: w.d }, remoteDir: rdir, ...(lie ? { kept: lie } : {}) });
    for (const rel of new Set([...w.far.keys(), ...fs.readdirSync(w.d)])) { if (rel === '.vibespace' || rel.includes('(kept ') || (only && !only.includes(rel))) continue; const p = path.join(w.d, rel), f = w.far.get(rel), mt = fs.existsSync(p) ? Math.floor(fs.statSync(p).mtimeMs / 1000) : -1; if (f && f.mt > mt) { fs.writeFileSync(p, f.data); fs.utimesSync(p, f.mt, f.mt); } else if (!f || mt > f.mt) w.far.set(rel, { data: fs.readFileSync(p), mt }); }
    return w.via;
  };
  const clocked = (scene) => async (w) => { let on = 0; w.goOn = (s) => { on += s * 1000; }; Date.now = () => realNow() + on; try { return await scene(w); } finally { Date.now = realNow; } };
  const turnsOf = (side) => clocked(async (w) => { const put = (text) => (side === 'here' ? w.here('log.md', text) : w.there('log.md', text)); await w.met('log.md', 'text 0', 60); let last = ''; for (let i = 1; i <= 7; i++) { w.goOn(20); put(`${i}, by the pair`); w.goOn(20); await rsyncs(w); w.goOn(20); put(last = `${i}, behind it`); await w.sync(); } return [kept(w).length, w.has('log.md') === last, w.farHas('log.md') === last]; });
  const k19 = []; for (const side of ['here', 'there']) k19.push(await both(turnsOf(side), 'when it began is not noted', ['  step.since = at; if', '  if']));
  ok(k19.every(([x, red]) => J(x) === J([0, true, true]) && red[0] === 5 && !(red[1] && red[2])), '⑲ one side alone writes, and the two roads take turns seven times: no version is kept, and the last words stand on both sides; RED (when the pair began is not noted): five are kept, then the file no longer goes ' + J(k19));
  const since2 = await run(clocked(async (w) => { await met(w); w.goOn(30); await rsyncs(w); w.goOn(10); w.there('note.md', 'theirs'); w.goOn(10); w.here('note.md', 'ours, later'); await w.sync(); return [kept(w).map((n) => text(w, n)).join(), w.has('note.md'), J(w.via)]; }));
  ok(J(since2) === J(['theirs', 'ours, later', '{"via":"rsync","left":[]}']), '…both changed behind the pair: the earlier one is kept; and that road says nothing of what lies beside a file ' + J(since2));
  const [z19, z19Red] = await both(clocked(async (w) => { await met(w); w.goOn(30); await rsyncs(w); w.goOn(10); w.here('note.md', 'an older draft', 75); await w.sync(); return [w.farHas('note.md'), kept(w).map((n) => text(w, n)).join()]; }), 'dated before it, so nobody moved', ['if (h !== t) return h; }', 'return h !== t ? h : rm.mt <= f.mt + 1; }']);
  ok(J(z19) === J(['an older draft', 'one']) && J(z19Red) === J(['an older draft', '']), '…a file put in place with an old date, so neither is dated behind the pair and the two differ: the one that gives way is kept; RED (the dates alone): it is nowhere ' + J([z19, z19Red]));
  // …and what was sent is forgotten with the rest
  const [s19, s19Red] = await both(clocked(async (w) => { w.here('note.md', 'v1', 5); w.on.written = () => { delete w.on.written; throw new Error('device link closed'); }; await w.sync(); w.goOn(30); await rsyncs(w); w.goOn(10); w.here('note.md', 'v2'); w.goOn(10); w.there('note.md', 'v1'); await w.sync(); return [w.has('note.md'), kept(w).map((n) => text(w, n)).join()]; }), 'what was sent is not forgotten', ['  for (const rel of [...m.sent.keys()]) arrived(m, rel);\n', '']);
  ok(J(s19) === J(['v1', 'v2']) && s19Red[0] === 'v2', '…somebody there goes back to the text that was sent before the pair ran: it is theirs, and the later one; RED (what was sent goes on being known): it is written over ' + J([s19, s19Red]));
  // ㉒ THE LAW (主开发 r19288): THE COPY REMOVES NOBODY'S FILE. A folder that was lost here or there, filled again by either road, whole, half way, with a question that got no answer, or over a start of the hub
  const here18 = (w) => Object.fromEntries(fs.readdirSync(w.d).filter((n) => n !== '.vibespace').sort().map((n) => [n, text(w, n)])), far18 = (w) => Object.fromEntries([...w.far].map(([n, f]) => [n, f.data.toString()]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  const lose = (side, road, how) => clocked(async (w) => {
    for (const n of ['a.md', 'TODO']) { w.here(n, `the text of ${n}`, 60); w.there(n, `the text of ${n}`, 60); } await met(w); w.there('note.md', 'theirs', 30); w.here('note.md', 'ours, later', 10); await w.sync(); await w.sync();
    const was = { here: here18(w), there: far18(w) }, other = side === 'there' ? 'here' : 'there', taken = [], ul = fs.promises.unlink, rec = path.join(w.d, '.vibespace', 'in-step-h7-ctx-remote.json'), known = fs.readFileSync(rec); let L;
    if (side === 'there') w.far.clear(); else for (const n of Object.keys(was.here)) fs.rmSync(path.join(w.d, n));
    fs.promises.unlink = async (p) => { if (!/\.vs-ctx-/.test(String(p))) taken.push(String(p)); return ul.call(fs.promises, p); }; w.on.rm = (rel) => { taken.push(rel); w.far.delete(rel); return { stdout: '', code: 0 }; };
    try {
      const fails = (rel) => { if (how !== 'whole' && rel !== 'note.md') throw new Error('fs-op timeout'); }; w.goOn(30);
      if (road === 'rsync') await rsyncs(w, how === 'whole' ? null : ['note.md']); else { Object.assign(w.on, { write: fails, read: fails, stat: how === 'unasked' ? fails : undefined }); await w.sync(); Object.assign(w.on, { write: undefined, read: undefined, stat: undefined }); }
      if (how === 'start') { fs.writeFileSync(rec, known); L = life('as it is'); }   // (it ended before the pass wrote what it knew)
      for (let i = 0; i < 3; i++) { w.goOn(30); await w.sync(L); }
    } finally { fs.promises.unlink = ul; }
    const now = { here: here18(w), there: far18(w) }; return [J(now[other]) === J(was[other]), Object.entries(was.there).every(([n, t]) => now[side][n] === t), taken.length, farKept(w).length];
  });
  const law = []; for (const side of ['there', 'here']) for (const [road, how] of [['link', 'whole'], ['link', 'half'], ['link', 'unasked'], ['link', 'start'], ['rsync', 'whole'], ['rsync', 'half'], ['rsync', 'start']]) law.push([`${side} ${road} ${how}`, await run(lose(side, road, how))]);
  ok(law.length === 14 && law.every(([, x]) => J(x) === J([true, true, 0, 0])), '㉒ a folder lost on one side: what stands on the other stands, word for word, the version kept beside a file too; the lost one is filled again; and nobody\'s file is taken away ' + J(law.filter(([, x]) => J(x) !== J([true, true, 0, 0]))));
  const lawRed = [await run(lose('there', 'link', 'whole'), life('a deletion there is made here', [' if (at === null) base.delete(f.r);', ' if (at === null && base.get(f.r) === f.sha) { await fsp.unlink(f.p); continue; }'])), await run(lose('here', 'link', 'whole'), life('a deletion here is made there', [' if (!was) base.delete(rel);', " if (!was && base.get(rel) === rm.sha) { await dm.runCmd('rm', ['-f', '--', `${remoteDir}/${rel}`]); continue; }"]))];
  ok(lawRed.every((x) => x[0] === false && x[2] > 0), 'RED (what is gone on one side is taken from the other, as a mirror does): the folder that stood is emptied too ' + J(lawRed));
  // …the version kept beside a file lies on this computer alone: neither side's goes to the other, and one that a person deletes is deleted, whichever road is taken
  const NAMED = 'note (kept from harbour 2026-12-29 01.21).md', alone = (w) => [w.has(NAMED) !== null, w.far.has(NAMED)];
  const [c22, c22Red] = [await run(async (w) => { await met(w); w.there(NAMED, 'one there'); await w.sync(); const a = alone(w); w.far.delete(NAMED); w.here(NAMED, 'one here'); await w.sync(); return [a, alone(w)]; }), await run(async (w) => { await met(w); w.there(NAMED, 'one there'); await w.sync(); const a = alone(w); fs.rmSync(path.join(w.d, NAMED)); w.far.delete(NAMED); w.here(NAMED, 'one here'); await w.sync(); return [a, alone(w)]; }, life('it is a file like any other', [' && !KB.isKept(rel)) remote.set(', ') remote.set('], [' if (KB.isKept(e.name)) { keptHere.set(r, { p }); continue; }', '']))];
  ok(J(c22) === J([[false, true], [true, false]]) && J(c22Red) === J([[true, true], [true, true]]), '…neither road carries such a name, in either direction; RED: both do ' + J([c22, c22Red]));
  const g22 = await run(clocked(async (w) => { await met(w); w.there('note.md', 'theirs', 30); w.here('note.md', 'ours, later', 10); await w.sync(); await w.sync(); const [n] = kept(w), still = await rsyncs(w, null, [n, 'gone.md']); fs.rmSync(path.join(w.d, n)); for (let i = 0; i < 2; i++) { w.goOn(30); await rsyncs(w, null, [n]); w.goOn(30); await w.sync(); } return [J(still.gone), J(w.via.gone) === J([n]), J(w.last.beside), kept(w).length + farKept(w).length]; }));
  ok(J(g22) === J(['["gone.md"]', true, '[]', 0]), '…a deleted one stays deleted by both roads: the link names what lies there, the rsync road what it did not find of the ones it was asked for ' + J(g22));
  const [a22, a22Red] = await both(async (w) => { await met(w); let n = 0; const r = await w.lib.syncGroupCtxOverRsync({ hosts: RS, host: { id: 'h7' }, group: { id: 'g7', contextDir: w.d }, remoteDir: rdir, kept: ['one.md', 'two.md'], away: () => ++n > 3 }); return J(r.gone || null); }, 'its storage is not asked after', ['  if (away()) gone = [];', ''], ['for (const n of kept || []) { if (away()) break; ', 'for (const n of kept || []) { ']);
  ok(a22 === 'null' && a22Red === '["one.md","two.md"]', '…and nothing of a folder whose storage went meanwhile; RED: its bare folder has none of them ' + J([a22, a22Red]));
  // ㉓ missing on one side, and put back there from a backup in the form both once had: somebody's, so the text that gives way is kept
  const backup = (side) => clocked(async (w) => {
    await met(w); const [here, there] = side === 'there' ? ['changed here', null] : [null, 'changed there']; w.goOn(10); if (here) { w.here('note.md', here); w.far.delete('note.md'); } else { w.there('note.md', there); fs.rmSync(path.join(w.d, 'note.md')); }
    const no = () => { throw new Error('fs-op timeout'); }; Object.assign(w.on, { write: no, read: no }); await w.sync(); Object.assign(w.on, { write: undefined, read: undefined });
    w.goOn(60); if (here) w.there('note.md', 'one'); else w.here('note.md', 'one'); await w.sync(); return [w.has('note.md'), kept(w).map((n) => text(w, n)).join()];
  }), k23 = []; for (const side of ['there', 'here']) k23.push(await both(backup(side), 'what both had goes on', [' if (at === null) base.delete(f.r);', ''], [' if (!was) base.delete(rel);', '']));
  ok(J(k23.map(([x]) => x)) === J([['one', 'changed here'], ['one', 'changed there']]) && k23.every(([, red]) => red[1] === ''), '㉓ the older form put back where the file was missing: it stands, and the other text lies beside it; RED (what both had goes on): it is written over as one that has not moved ' + J(k23));
  fs.rmSync(bin, { recursive: true, force: true });
  // ⑳ ONE THAT IS THE EXACT BEGIN OF THE LATER ONE: nothing of it is lost
  const k20 = []; for (const [ours, theirs, end] of [['one, two', 'one, two, three', 'one, two, three'], ['one, two, three', 'one, two', 'one, two, three']]) k20.push(await both(async (w) => { await met(w); w.there('note.md', theirs, ours.length > theirs.length ? 30 : 5); w.here('note.md', ours, ours.length > theirs.length ? 5 : 30); await w.sync(); return [w.has('note.md') === end, w.farHas('note.md') === end, kept(w).length]; }, 'the begin is a version', ['=> size <= whole.length && hashOf(', '=> size < 0 && hashOf(']));
  ok(k20.every(([x, red]) => J(x) === J([true, true, 0]) && red[2] === 1), '⑳ the earlier text is the exact begin of the later one, on either side: no version is kept; RED: one is ' + J(k20));
  // ㉑ smaller ones, each with its red
  const p21 = []; for (const side of ['ours', 'theirs']) p21.push(await run(async (w) => { await met(w); fs.chmodSync(path.join(w.d, 'note.md'), 0o600); w.mode = 0o100600; w.there('note.md', 'theirs', side === 'ours' ? 5 : 30); w.here('note.md', 'ours', side === 'ours' ? 30 : 5); await w.sync(); return kept(w).map((n) => (fs.statSync(path.join(w.d, n)).mode & 0o777).toString(8)).join(); }));
  ok(J(p21) === J(['600', '600']), '㉑ a version of a file that its owner alone may read is kept as such, ours and theirs ' + J(p21));
  // one that may not be written there, or finds no room there: nothing was written, so nothing is noted, and the record in the folder is not written once a minute
  const REC = (w) => fs.readFileSync(path.join(w.d, '.vibespace', 'in-step-h7-ctx-remote.json'), 'utf8'), NOTE = [' if (shut || moved || /has no room for the new bytes|the part was removed/.test(said)) arrived(step, f.r);', ''], refusedBy = (words) => clocked(async (w) => { await met(w); w.here('note.md', 'ours', 5); w.on.write = () => { throw new Error(words); }; await w.sync(); const one = REC(w); w.goOn(60); await w.sync(); return [w.left(), w.last.failed.copyKind, J(w.last.missed), REC(w) === one]; });
  const [s21, s21Red] = await both(refusedBy("EACCES: permission denied, open '/x'"), 'it is noted', NOTE), [n21, n21Red] = await both(refusedBy('note.md: that machine has no room for the new bytes — the file is as it was'), 'it is noted', NOTE), [v21, v21Red] = await both(refusedBy('the device could not write the file (ENOSPC: no space left on device, write) — the part was removed'), 'a part is noted', ['|the part was removed', '']);
  ok(J(s21) === J(['note.md shut-there', 'folder denied', '["note.md"]', true]) && J(n21) === J(['', 'disk full', '["note.md"]', true]) && J(v21) === J(n21) && !s21Red[3] && !n21Red[3] && !v21Red[3], '…one that may not be written there is named; it leaves no note, nor does one that finds no room, by the line or as a stream; RED (noted): the folder\'s record is written anew at every pass ' + J([s21, n21, v21, s21Red, n21Red, v21Red]));
  const shutHere = (oursLater) => async (w) => { await met(w); w.there('note.md', 'theirs', oursLater ? 30 : 10); w.here('note.md', 'ours', oursLater ? 10 : 30); const op = fs.promises.open; fs.promises.open = async (p, ...x) => { if (/\.vs-ctx-/.test(String(p))) throw Object.assign(new Error('EACCES'), { code: 'EACCES' }); return op.call(fs.promises, p, ...x); }; try { await w.sync(); } finally { fs.promises.open = op; } return [w.left(), w.last.failed.copyKind, w.farHas('note.md'), w.has('note.md')]; }, [h21, h21Red] = await both(shutHere(true), 'whose refusal is not asked', ['shut = !!went && [', 'shut = [']), [, h21Mute] = await both(shutHere(true), 'nothing is said', ["if ([DENIED, READ_ONLY].includes(kindOf(e))) leave(rel, 'shut-here'); throw e;", 'throw e;']), [h21Pull] = await both(shutHere(false), 'nothing is said', ["if ([DENIED, READ_ONLY].includes(kindOf(e))) leave(rel, 'shut-here'); throw e;", 'throw e;']);
  ok(J(h21) === J(['note.md shut-here', 'folder denied', 'theirs', 'ours']) && J(h21Pull) === J(h21) && h21Red[0] === 'note.md shut-here, note.md shut-there' && h21Mute[0] === '', '…a folder HERE that takes no new file is named as that, on either road, and both texts stand until one can be kept; RED: «may not be written there», or nothing ' + J([h21, h21Pull, h21Red, h21Mute]));
  // a kept one that a person deleted is not laid again while that machine refuses ours
  const refuses = (oursLater) => async (w) => {
    await met(w); w.there('note.md', 'theirs', oursLater ? 30 : 10); w.here('note.md', 'ours', oursLater ? 10 : 30); const op = fs.promises.open; let k = 0;
    if (oursLater) w.on.write = () => { throw new Error("EACCES: permission denied, open '/x'"); }; else fs.promises.open = async (p, ...x) => { if (/\.vs-ctx-/.test(String(p)) && ++k % 2 === 0) throw Object.assign(new Error('ENOSPC'), { code: 'ENOSPC' }); return op.call(fs.promises, p, ...x); };   // (here: the kept one finds room, and the file itself does not)
    try { await w.sync(); const n = kept(w).length; for (const q of kept(w)) fs.rmSync(path.join(w.d, q)); await w.sync(); return [n, kept(w).length]; } finally { fs.promises.open = op; }
  };
  const q21 = []; for (const oursLater of [true, false]) q21.push(await both(refuses(oursLater), 'it has not given way', ['        base.set(f.r, rm.sha);   // its words', '        // its words'], ['      if (lf && both.has(rel) && !begins) base.set(rel, lf.sha);', '      ']));
  ok(q21.every(([x, red]) => J(x) === J([1, 0]) && J(red) === J([1, 1])), '…a kept version that a person deleted stays deleted though that side takes no text of the other; RED: it is laid again a minute later ' + J(q21));
  // five lie there already: the exact begin still goes, and a file that is not one is read once
  const five = async (w) => { await met(w); for (let i = 0; i < 5; i++) { w.there('note.md', `theirs ${i}`, 30); w.here('note.md', `ours ${i}`, 10); await w.sync(); } };
  const [b21, b21Red] = await both(async (w) => { await five(w); w.here('note.md', 'a log', 30); w.there('note.md', 'a log, and more', 5); await w.sync(); return [w.has('note.md'), w.left(), kept(w).length]; }, 'five are five', ["if (may === 'full' && step.full.get(rel) === texts) {", "if (may === 'full') {"]);
  ok(J(b21) === J(['a log, and more', '', 5]) && J(b21Red) === J(['a log', 'note.md kept-most', 5]), '…with five beside it, a text that is the exact begin of theirs gives way all the same; RED (counted first): the log stops ' + J([b21, b21Red]));
  const [r21, r21Red] = await both(async (w) => { await five(w); w.here('note.md', 'mine', 30); w.there('note.md', 'not mine', 5); let n = 0; w.on.read = () => { n++; }; for (let i = 0; i < 3; i++) await w.sync(); return [n, w.left()]; }, 'read each time', ['step.full.get(rel) === texts', 'false']);
  ok(J(r21) === J([1, 'note.md kept-most']) && r21Red[0] === 3, '…and one that is not is read once, not at every pass; RED ' + J([r21, r21Red]));
}

// ── FROM WHAT A COPY LEFT ALONE TO THE GROUP'S ROW, over the real wiring, the real copy and the real store (the page's words: test-task-detail-chrome) ──
{
  const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), TGW = 'src/server/task-groups-wiring.js', M8 = mutantCopies('ctx-left-road', REPO), J = JSON.stringify, { TaskGroupManager } = require('../src/task-groups.js'), src = fs.readFileSync(path.join(REPO, TGW), 'utf8');
  let roads = 0; const road = async (what, ...edits) => {
    const Wiring = edits.length ? M8.load(TGW, edits.reduce((s, [a, b]) => anchored(s, a, b, what), src), `road-${what}`) : require(`../${TGW}`), home = scratch(`copy-road-${++roads}`), folder = path.join(home, 'notes'), data = path.join(home, 'data'), told = [], lines = []; fs.mkdirSync(folder, { recursive: true }); fs.mkdirSync(data);
    const store = new TaskGroupManager({ dataDir: data, homeDir: home, onChange: (c) => told.push(...((c && c.ids) || [])) }), g = store.create({ title: 'Two machines', ctx: [{ path: folder, tell: 'names', tags: ['notes'] }] }), h = { id: 'far', name: 'the far one', transport: 'dial' }, w = { inv: {}, on: true };
    const names = [...Array.from({ length: 9 }, (_, i) => `d${i}.md`), 'shut.md'], differ = () => { for (const n of names) fs.writeFileSync(path.join(folder, n), 'x'); };
    const stat = async (p) => { const n = path.posix.basename(p); if (/^d\d/.test(n)) return { stat: { size: 1, mtimeMs: 1000, isDir: true, link: false } }; throw new Error(n === 'shut.md' ? `EACCES: permission denied, stat '${p}'` : `ENOENT: no such file or directory, stat '${p}'`); };
    const dm = { runCmd: async () => ({ stdout: `VS-NOW\t${Math.floor(Date.now() / 1000)}\n${w.more || ''}`, code: 0, ...w.inv }), fsStat: async (p) => { if (w.dead) throw new Error('fs-op timeout'); return w.stat?.(p) || stat(p); }, fsMkdir: async () => { }, fsWrite: async () => { }, fsReadRange: async () => ({ size: 6, data: Buffer.from('theirs'), counted: true }) }, hosts = { homeDir: async () => '/far', deviceBounded: async () => dm, get: () => h };
    const every = globalThis.setInterval, warn = console.warn; let tick = null, api; globalThis.setInterval = (fn) => { tick = fn; return 0; }; try { api = Wiring.ctxSync({ tasks: store, hosts: () => hosts, activeSessions: new Map(), integrationEnabled: () => w.on, serverNotice: () => { }, sessionStatusKey: () => 'k' }); } finally { globalThis.setInterval = every; }
    const said = () => store.view(g.id).notesLeft, { noteLeft, noteKept } = store; let pages = 0; const heard = (f) => (...x) => { const n = told.length, r = f.apply(store, x); pages += told.slice(n).filter((id) => id === g.id).length; return r; }; store.noteLeft = heard(noteLeft); store.noteKept = heard(noteKept);   // (`pages`: how often the pages are told of the group, by these alone)
    const copy = async () => { pages = 0; console.warn = (...x) => { if (String(x[0]).startsWith('[ctx-sync]')) lines.push(x.join(' ').replace(g.id, '<group>')); }; try { await api.syncRemoteGroupCtx(h, { ...store.view(g.id), contextDir: folder }); } finally { console.warn = warn; } return pages; };
    const out = {}; differ(); out.first = [await copy(), said()]; out.again = [await copy(), said().length]; w.inv = { timedOut: true, code: 1 }; await copy(); out.cut = said().map((x) => x.what).join(); w.inv = {};
    for (const n of names) fs.rmSync(path.join(folder, n)); out.clean = [await copy(), said()]; const KEPT = 'plan (kept from harbour 2026-12-29 01.21).md', lies = () => store.view(g.id).notesKept, put = () => fs.writeFileSync(path.join(folder, KEPT), 'x'); put(); out.kept = [await copy(), lies(), await copy()]; fs.rmSync(path.join(folder, KEPT)); out.kept.push(await copy(), lies()); put(); await copy();
    const bin = path.join(home, 'bin'); fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, 'rsync'), '#!/bin/sh\nexit 0\n', { mode: 0o755 }); Object.assign(hosts, { deviceBounded: async () => { throw new Error('device offline'); }, _ssh: async () => 'VS-RSYNC-PLAIN', sshEnv: () => ({ PATH: bin }), sshCmd: () => 'ssh', dest: () => 'u@h' }); h.transport = 'ssh';
    await copy(); out.rsync = [lies().n]; fs.rmSync(path.join(folder, KEPT)); await copy(); out.rsync.push(lies().n); h.transport = 'dial'; put();
    // two machines of one group, each on its own road, at the same minute: the one by rsync began before anything was named, and ends behind the other
    let open, began; const gate = new Promise((r) => { open = r; }), on = new Promise((r) => { began = r; }); Object.assign(hosts, { deviceBounded: async (id) => { if (id === 'near') throw new Error('device offline'); return dm; }, _ssh: async () => { began(); await gate; return 'VS-RSYNC-PLAIN'; } });
    const near = api.syncRemoteGroupCtx({ id: 'near', name: 'the near one', transport: 'ssh' }, { ...store.view(g.id), contextDir: folder }); await on; await copy(); const by = lies().n; open(); await near; out.two = [by, lies().n];
    differ(); await copy(); const stood = said().length; out.lie = [lies().n]; tick(); out.lie.push(lies().n); fs.rmSync(path.join(folder, KEPT)); out.nobody = [stood, said().length]; await copy(); out.lie.push(lies().n); w.dead = true; await copy(); out.dead = said().length; w.dead = false; await copy(); w.on = false; tick(); out.off = [said().length]; out.lines = lines.slice();
    const t = Math.floor(Date.now() / 1000), theirs = Buffer.from('theirs');   // (both behind the rsync pair above, so both were changed)
    fs.writeFileSync(path.join(folder, 'both.md'), 'ours, later'); w.more = `${t}\t${sha(theirs)}\t./both.md\n`; w.stat = (p) => (p.endsWith('/both.md') ? { stat: { size: 6, mtimeMs: t * 1000, isDir: false, link: false } } : null); await copy(); out.names = fs.readdirSync(folder).filter((n) => n.startsWith('both (')).map((n) => n.replace(/\d{4}-\d\d-\d\d \d\d\.\d\d/, 'WHEN')); return out;
  };
  const a = await road('as it is'), LINE = '[ctx-sync] group <group> on machine far: ', NAMES = '9 folder-there, 1 unread-there';
  ok(J(a.first) === J([1, [{ host: 'far', what: 'differ', n: 9, files: Array.from({ length: 8 }, (_, i) => ({ rel: `d${i}.md`, why: 'folder-there' })) }, { host: 'far', what: 'unread', n: 1, files: [{ rel: 'shut.md', why: 'unread-there' }] }]]) && J(a.again) === J([0, 2]), 'what a copy left alone stands on the group: eight names and the number of those that are not the same, those that nobody could compare apart; the pages are told once ' + J(a.first));
  ok(a.cut === 'differ,unread,cut' && J(a.clean) === J([1, []]) && J(a.nobody) === J([2, 0]) && J(a.off) === J([0]), '…with one word more where that machine\'s list ended early; gone after a pass that left nothing, when no conversation is there any more, and when the integration is switched off ' + J([a.cut, a.clean, a.nobody, a.off]));
  ok(a.lines[0] === `${LINE}left as they are on both sides: ${NAMES}` && a.lines.includes(`${LINE}no file is left as it is any more`) && a.lines.filter((l) => l.endsWith(NAMES)).length === 2 && !/d\d\.md|shut/.test(a.lines.join()), '…the journal has the numbers, once, and no name ' + J(a.lines));
  ok(J(a.kept) === J([1, { n: 1, files: ['plan (kept from harbour 2026-12-29 01.21).md'] }, 0, 1, { n: 0, files: [] }]) && J(a.lie) === J([1, 1, 0]) && J(a.names) === J(['both (kept from the far one WHEN).md']), 'an earlier version that lies beside its file is named there until a copy finds it gone, also while nobody works there, and the pages are told once; it has the machine\'s own name ' + J([a.kept, a.lie, a.names]));
  const blind = await road('nobody-looks', [' kept: tasks.keptOf?.(g.id),', '']); ok(J(a.rsync) === J([1, 0]) && J(blind.rsync) === J([1, 1]), '…a machine that goes by rsync alone: the line goes once a person deleted the file; RED (that road is not told which to look for): it stays ' + J([a.rsync, blind.rsync]));
  const CSF = 'src/ctx-sync.js', whole = M8.write(CSF, anchored(fs.readFileSync(path.join(REPO, CSF), 'utf8'), '...(gone.length ? { gone } : {})', 'beside: (kept || []).filter((n) => !gone.includes(n))', 'the whole list'), 'whole-list'), blinks = await road('it-blinks', ["} = require('../ctx-sync');", `} = require(${J(whole)});`]);
  ok(J(a.two) === J([1, 1]) && J(blinks.two) === J([1, 0]), '…one machine by the link and one by rsync at the same minute: the line stands; RED (the rsync road hands back a whole list, as it was when it began): it goes, each minute ' + J([a.two, blinks.two]));
  const drops = await road('what-stood-goes', [', !!r.cut, r.missed);', ', !!r.cut);']); ok(a.dead === 2 && drops.dead === 0, 'a link that drops in the middle of a pass: what the row said of the files it did not get to stands; RED: it goes, and the machine is away ' + J([a.dead, drops.dead]));
  // an agent on another machine reads the folder's copy there, and is not told of a file that lies on this computer alone
  const tell = (Store) => {
    const home = scratch(`copy-road-${++roads}`), folder = path.join(home, 'notes'), KEPT = 'plan (kept from harbour 2026-12-29 01.21).md'; fs.mkdirSync(folder, { recursive: true }); for (const n of ['plan.md', KEPT]) fs.writeFileSync(path.join(folder, n), 'x');
    const store = new Store({ dataDir: home, homeDir: home, onChange: () => { } }), g = store.create({ title: 'Told', ctx: [{ path: folder, tell: 'names', tags: ['notes'] }] }), sig = (names) => names.map((n) => `${n}:1:1`).join('|');
    return [null, '/far/ctx'].map((ctxBase) => [store.contextIndexOf(g.id, ctxBase), store.renderContext(g.id, { ctxBase }), store.renderContextDiff(g.id, store.snapshotForDiff(g.id), { oldSig: sig(['old.md']), newSig: sig(['plan.md', KEPT]), ctxBase })].map((x) => { const t = JSON.stringify(x); return `${t.includes('plan.md')} ${t.includes(KEPT)}`; }));
  };
  const all = [tell(TaskGroupManager), tell(M8.load('src/task-groups.js', [['return shown && x && shown !== x.abs && w.files.some(', 'return false && w.files.some('], ["if (ctxBase && notesAbs && ap.startsWith(notesAbs + '/') && isKept(ap)) return;", '']].reduce((t, [a, b]) => anchored(t, a, b, 'told of all'), fs.readFileSync(path.join(REPO, 'src/task-groups.js'), 'utf8')), 'told-of-all').TaskGroupManager)], BOTH = Array(3).fill('true true');
  ok(J(all[0]) === J([BOTH, Array(3).fill('true false')]) && J(all[1]) === J([BOTH, BOTH]), 'an agent on another machine is not told of a version that is kept on this computer alone, in its first message, its later ones or the whole list; one here is; RED: it is told a path where nothing stands ' + J(all));
  const mute = await road('nobody-tells', ['        tasks.noteLeft?.(g.id, h.id, r.left, !!r.cut, r.missed);\n', '']), stays = await road('nobody-ends', ['      if (whole) tasks.leftOnly?.(seen);\n', '']), offStays = await road('off-stays', ['{ tasks.leftOnly?.(new Set()); return notLetIn.round(new Set()); }', 'return notLetIn.round(new Set());']);
  ok(J(mute.first[1]) === '[]' && J(stays.nobody) === J([2, 2]) && J(offStays.off) === J([2]), 'RED (the store not told; nothing ends it; the switch does not): the row says nothing at all, or goes on saying it ' + J([mute.first, stays.nobody, offStays.off]));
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
    const got = fs.readdirSync(d5).filter((n) => n !== '.vibespace').sort().join('+') || 'nothing'; fs.rmSync(d5, { recursive: true, force: true }); return `${said}, ${got}`;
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
  const noChecks = M3.load('src/ctx-sync.js', anchored(anchored(CSRC3, "    if (typeof r.size === 'number' && r.data.length !== Math.min(r.size, FILE_CAP + 1)) return null;\n", '', 'r7522 the pull with no count check'),
    /    if \(!r\.counted\) \{[^\n]*\n/, '', 'r7522 the pull with no re-check'), 'ctx-pull-no-checks');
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
  const swallowed = await said({ Wiring: sync("      lost('ctx_sync_push_failed', e, f.r);\n", '', 'copy-swallowed') }), kindless = await said({ Wiring: wire(" (${e.copyKind})", '', 'copy-kindless') });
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
