#!/usr/bin/env node
// test-program-land — B-574d (lane bl-accounts, 主开发 r15537): A PLUGIN'S DOWNLOADED PROGRAMS LAND OFF THE HUB's LOOP, by one road
// (src/plugins/program-land.js), driven through the REAL install verbs of frp and tailscale. Nothing reaches the network: `fetch` is a
// stand-in that hands small archives packed here by tar; the programs in them are texts (and one copy of this machine's sh, to run). WHAT PROVES an
// archive is scripts/test-program-proof.mjs's; here frp's own version comes with its sum, the road's own calls with a proof that says yes.
// (§1) TWO PRESSES TOGETHER, frp: one download, both get its answer; the program whole and executable, nothing else left in the folder, not
//      even what an install of an earlier version left. RED (a copy whose verb does not join): two downloads.
// (§2) TWO HUBS OF ONE HOME at once (two loads of the module): each unpacks in a folder of its own, both land. RED (one folder's name for
//      all, a copy): one of them fails.
// (§3) A PROGRAM THAT RUNS is replaced: the new bytes stand under the name, the running one keeps its own. RED (copied over it in place,
//      as before): refused by the system, the old one stays.
// (§4) BOTH PROGRAMS OR NEITHER, tailscale's two: an archive that lacks the second replaces nothing. RED (each put in place as it is met):
//      the first new, the second old.
// (§5) A DOWNLOAD THAT BREAKS, one cut short, a proven archive tar cannot read: refused in its own words, the program that stands untouched, no
//      folder left; the next press starts anew (nobody joins a failed one).
// (§6) WHAT A STOP LEFT BEHIND goes at a later install, a young folder (another hub's install) stays. REDS: the sweep cut; its age cut.
//      And at the hub's START (主开发 r15759), by both plugins' own start verb: the stage, an earlier version's archive and folder, a port
//      file's temp; everything else stays, and so does all of it while it is young. REDS: no look; an unpacked folder asked by its archive's time.
// (§7) tailscale's own install = scripts/test-program-proof.mjs (a maker of its own: keys, index, signatures).
// (§8) A PUBLISHED PORT's OWN FILE (frp): frpc reads every proxies/*.toml whenever any port reloads it; the file is written beside, then
//      renamed. RED (written in place). PIN: both roads of a publish.
// Run: node scripts/test-program-land.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const REL = 'src/plugins/program-land.js', FREL = 'src/plugins/frp.js', TREL = 'src/plugins/tailscale.js';
const SRC = fs.readFileSync(path.join(REPO, REL), 'utf8'), FSRC = fs.readFileSync(path.join(REPO, FREL), 'utf8'), TSRC = fs.readFileSync(path.join(REPO, TREL), 'utf8');
const PL = require(path.join(REPO, REL)), FRP = require(path.join(REPO, FREL)), TS = require(path.join(REPO, TREL)), PIN = require(path.join(REPO, 'src/plugins/frp-pin.js'));
const M = mutantCopies('program-land', REPO), T = scratchDir('program-land');
const red = (from, to, why, tag) => M.load(REL, anchored(SRC, from, to, why), tag);

let nth = 0;
const fresh = (tag) => { const d = path.join(T, `${++nth}-${tag}`); fs.mkdirSync(d, { recursive: true }); return d; };
/** a plugin's host, as src/plugins.js hands it: its folder, its record */
const hostOf = (tag, id) => { const rec = {}, dir = fresh(tag), seen = { saves: 0, told: 0 }; return { id, dir, dataDir: fresh(tag + '-data'), opts: {}, vault: null, seen, record: rec, settings: () => ({}), setting: () => undefined, settingsHeld: () => false, writeSettings() { }, probeProto: async () => 'http', peek: () => rec, rec: () => rec, save() { seen.saves++; }, notify() { seen.told++; } }; };
/** an archive with ONE folder: `files` = name → text or bytes */
const pack = (folder, files) => { const d = fresh('pack'), out = path.join(d, 'a.tgz'); fs.mkdirSync(path.join(d, folder)); for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(d, folder, n), b); execFileSync('tar', ['-czf', out, '-C', d, folder]); return fs.readFileSync(out); };
const untar = async (tgz, into) => execFileSync('tar', ['-xzf', tgz, '-C', into], { stdio: 'ignore' });
const bodyOf = (bytes) => new Response(bytes).body;
const text = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return `(${e.code})`; } };
const ls = (d) => fs.readdirSync(d).sort().join(' ');
const said = (p) => p.then((v) => ({ v }), (e) => ({ err: `${(e && e.code) || ''} ${(e && e.message) || e}`.trim() }));
/** `fetch` for the time of `fn`: `answer(url)` → bytes, a Response, or a promise of one; every ask noted with whether it carries an end */
const withFetch = async (answer, fn) => { const was = globalThis.fetch, asks = []; globalThis.fetch = async (u, o) => { asks.push({ url: String(u), end: !!(o && o.signal instanceof AbortSignal) }); const a = await answer(String(u), asks.length); return a instanceof Response ? a : new Response(a); }; try { return { r: await fn(asks), asks }; } finally { globalThis.fetch = was; } };
const YES = { hash: 'sha256', holds: () => true };   // the road's own calls: these archives are the suite's (what a proof is worth = test-program-proof)
/** frp's archives here are an OPERATOR's version, 9.9.9, its sum beside it (src/plugins/frp-pin.js): `bytes` = the archive that is meant */
const FRP_FOLDER = PIN.wanted({ platform: process.platform, arch: process.arch, version: '9.9.9', sum: '0'.repeat(64) }).folder;
const meant = (bytes) => { process.env.VIBESPACE_FRP_VERSION = '9.9.9'; process.env.VIBESPACE_FRP_SHA256 = crypto.createHash('sha256').update(bytes).digest('hex'); return bytes; };

console.log('§1 two presses together (frp)');
const pressTwice = async (plugin, tag) => {
  const whole = meant(pack(FRP_FOLDER, { frpc: 'NEW FRPC', LICENSE: 'x' })), h = hostOf(tag, 'frp'), v = plugin.create(h), bin = path.join(h.dir, 'bin', 'frpc'); let go; const gate = new Promise((r) => { go = r; });
  const { r, asks } = await withFetch(async () => {
    fs.writeFileSync(path.join(h.dir, 'frp.tgz'), 'half'); fs.mkdirSync(path.join(h.dir, FRP_FOLDER), { recursive: true });   // what a failed install of an earlier version left
    await gate; return whole;
  }, async (seen) => { const both = [said(v.install()), said(v.install())]; while (!seen.length) await new Promise((x) => setImmediate(x)); await new Promise((x) => setImmediate(x)); go(); return Promise.all(both); });
  return { asks: asks.length, end: asks.every((a) => a.end), same: !!(r[0].v && r[0].v.installed) && r[0].v === r[1].v, bin: text(bin), mode: fs.existsSync(bin) ? (fs.statSync(bin).mode & 0o777).toString(8) : null, left: ls(h.dir), at: h.record.installedAt > 0, saves: h.seen.saves, errs: r.map((x) => x.err || '').join('|') };
};
{
  const p = await pressTwice(FRP, 'press');
  ok(p.asks === 1 && p.end && p.same && p.bin === 'NEW FRPC' && p.mode === '755' && p.left === 'bin' && p.at && p.saves === 1, '§1 one download for both presses, one answer; frpc whole, executable, the folder holds bin/ alone', p);
  const FR = M.load(FREL, anchored(FSRC, 'async install() { return inst.install(); }', 'async install() { return installing(); }', 'the verb joins'), 'no-join');
  const q = await pressTwice(FR, 'press-red');
  ok(q.asks === 2, `§1 RED: a verb that does not join downloads ${q.asks} times`, q);
}

console.log('§2 two hubs of one home at once');
const twoHubs = async (A, B, tag) => {
  const dir = fresh(tag), bytes = pack('p_1', { prog: 'NEW' }); let n = 0, go; const both = new Promise((r) => { go = r; });
  const unpack = async (tgz, into) => { if (++n === 2) go(); await Promise.race([both, new Promise((r) => setTimeout(r, 500))]); return untar(tgz, into); };   // both hold their archive before either unpacks
  const one = (X) => said(X.landPrograms({ name: 'P', dir, body: bodyOf(bytes), archive: 'a.tgz', folder: 'p_1', programs: ['prog'], unpack, proof: YES }));
  const r = await Promise.all([one(A), one(B)]);
  return { errs: r.map((x) => x.err || 'landed'), prog: text(path.join(dir, 'bin', 'prog')), left: ls(dir) };
};
{
  const PL2 = M.load(REL, SRC + '\n// the second hub\'s own load of it\n', 'second-hub');
  const a = await twoHubs(PL, PL2, 'hubs');
  ok(a.errs.join() === 'landed,landed' && a.prog === 'NEW' && a.left === 'bin', '§2 both installs land, each from its own folder, nothing left', a);
  const R = red('const stage = await fsp.mkdtemp(path.join(dir, STAGE));', "const stage = path.join(dir, STAGE + 'one'); await fsp.mkdir(stage, { recursive: true });", 'the stage is the install\'s own', 'one-stage');
  const b = await twoHubs(R, M.load(REL, anchored(SRC, 'const stage = await fsp.mkdtemp(path.join(dir, STAGE));', "const stage = path.join(dir, STAGE + 'one'); await fsp.mkdir(stage, { recursive: true });", 'the stage is the install\'s own') + '\n// the second\n', 'one-stage-2'), 'hubs-red');
  ok(b.errs.filter((x) => x !== 'landed').length >= 1, '§2 RED: one folder\'s name for all — an install meets the other\'s archive', b);
}

console.log('§3 a program that runs');
const overRunning = async (X, tag) => {
  const dir = fresh(tag), bin = path.join(dir, 'bin', 'prog'); fs.mkdirSync(path.dirname(bin)); fs.copyFileSync(fs.realpathSync('/bin/sh'), bin); fs.chmodSync(bin, 0o755);
  const old = fs.statSync(bin), ch = spawn(bin, ['-c', 'echo up; read x; echo "$x"'], { stdio: ['pipe', 'pipe', 'ignore'] }); let out = ''; ch.stdout.on('data', (d) => { out += d; });
  const ended = new Promise((r) => { ch.once('close', (code) => r(code)); ch.once('error', () => r('no start')); });
  while (!out.includes('up') && ch.exitCode === null) await new Promise((r) => setTimeout(r, 5));
  const r = await said(X.landPrograms({ name: 'P', dir, body: bodyOf(pack('p_2', { prog: 'NEW' })), archive: 'a.tgz', folder: 'p_2', programs: ['prog'], unpack: untar, proof: YES }));
  const now = fs.statSync(bin), whole = now.size === old.size; ch.stdin.end('still here\n'); const code = await ended;
  return { err: r.err || null, now: whole ? 'the old program' : text(bin), code, answered: out.includes('still here'), left: ls(dir) };
};
{
  const a = await overRunning(PL, 'running');
  ok(a.err === null && a.now === 'NEW' && a.code === 0 && a.answered && a.left === 'bin', '§3 the new program stands under the name, the running one goes on and answers', a);
  const b = await overRunning(red('await fsp.rename(path.join(out, folder, p), path.join(bin, p));', 'await fsp.copyFile(path.join(out, folder, p), path.join(bin, p));', 'put in place by one rename', 'copied-over'), 'running-red');
  ok(/ETXTBSY/.test(b.err || '') && b.now === 'the old program', '§3 RED: a copy over the running program is refused by the system, the old one stays', b);
}

console.log('§4 both programs or neither');
const halfArchive = async (X, tag) => {
  const dir = fresh(tag); fs.mkdirSync(path.join(dir, 'bin')); for (const p of ['tailscale', 'tailscaled']) fs.writeFileSync(path.join(dir, 'bin', p), 'OLD');
  const r = await said(X.landPrograms({ name: 'P', dir, body: bodyOf(pack('tailscale_9_x', { tailscale: 'NEW' })), archive: 'a.tgz', folder: 'tailscale_9_x', programs: ['tailscale', 'tailscaled'], unpack: untar, proof: YES }));
  return { err: r.err || null, pair: ['tailscale', 'tailscaled'].map((p) => text(path.join(dir, 'bin', p))).join(), left: ls(dir) };
};
{
  const a = await halfArchive(PL, 'half');
  ok(a.err === 'unexpected tarball layout' && a.pair === 'OLD,OLD' && a.left === 'bin', '§4 an archive without the second program replaces neither, said', a);
  const R = M.load(REL, anchored(anchored(SRC, "if ((await Promise.all(programs.map(there))).includes(false)) throw", 'if (false) throw', 'every program looked for first'), "    for (const p of programs) {\n      const f = path.join(out, folder, p); await fsp.chmod(f, 0o755);", "    for (const p of programs) {\n      const f = path.join(out, folder, p); await fsp.chmod(f, 0o755); await fsp.rename(f, path.join(bin, p)); continue;", 'put in place only after all are ready'), 'one-by-one');
  const b = await halfArchive(R, 'half-red');
  ok(b.pair === 'NEW,OLD', '§4 RED: each put in place as it is met — one new, one old', b);
}

console.log('§5 a download that breaks, one cut short, an archive tar cannot read');
{
  const h = hostOf('broken', 'frp'), v = FRP.create(h), bin = path.join(h.dir, 'bin', 'frpc'); fs.mkdirSync(path.dirname(bin)); fs.writeFileSync(bin, 'OLD');
  const whole = pack(FRP_FOLDER, { frpc: 'NEW FRPC' }), noTar = Buffer.from('not an archive at all'), row = (x) => ({ err: x.err || null, bin: text(bin), left: ls(h.dir), at: h.record.installedAt > 0 });
  const broken = () => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(whole.subarray(0, 40))); }, pull() { return Promise.reject(new Error('the line went')); } }));
  const { r, asks } = await withFetch(async (url, n) => [broken(), whole.subarray(0, whole.length >> 1), noTar, whole][n - 1], async () => { const out = []; for (const m of [whole, whole, noTar, whole]) { meant(m); out.push(row(await said(v.install()))); } return out; });
  ok(/the line went/.test(r[0].err || '') && r[0].bin === 'OLD' && r[0].left === 'bin' && !r[0].at, '§5 a download that breaks: its own words, the old program stands, nothing left', r[0]);
  ok(/^program_unproven /.test(r[1].err || '') && r[1].bin === 'OLD' && r[1].left === 'bin' && !r[1].at, '§5 an archive cut short is not the one that was meant: refused before it is unpacked, the old program stands, nothing left', r[1]);
  ok(r[2].err === `could not unpack ${FRP_FOLDER}` && r[2].bin === 'OLD' && r[2].left === 'bin' && !r[2].at, '§5 the very bytes that were meant, and tar cannot read them: said, the old program stands, nothing left', r[2]);
  ok(asks.length === 4 && r[3].err === null && r[3].bin === 'NEW FRPC' && r[3].at, '§5 the next press starts anew and lands', { asks: asks.length, last: r[3] });
}

console.log('§6 what a stop left behind');
const swept = async (X, tag) => {
  const dir = fresh(tag), old = path.join(dir, PL.STAGE + 'old'), young = path.join(dir, PL.STAGE + 'young'); for (const d of [old, young]) { fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'a.tgz'), 'half'); }
  const was = new Date(Date.now() - 2 * PL.INSTALL_MS - 60000); fs.utimesSync(old, was, was);
  const r = await said(X.landPrograms({ name: 'P', dir, body: bodyOf(pack('p_3', { prog: 'NEW' })), archive: 'a.tgz', folder: 'p_3', programs: ['prog'], unpack: untar, proof: YES }));
  return { err: r.err || null, left: ls(dir) };
};
{
  const a = await swept(PL, 'swept');
  ok(a.err === null && a.left === `${PL.STAGE}young bin`, '§6 the folder older than any install goes, the young one stays', a);
  const b = await swept(red('  await sweepStages(dir);\n', '', 'the install looks for what was left', 'no-sweep'), 'swept-red');
  ok(b.left === `${PL.STAGE}old ${PL.STAGE}young bin`, '§6 RED: no look — it stays for good', b);
  const c = await swept(red('if ((await fsp.lstat(p))[by] < now - 2 * INSTALL_MS) await fsp.rm(', 'await fsp.rm(', 'a young folder is another\'s', 'no-age'), 'swept-red2');
  ok(c.left === 'bin', '§6 RED: no age — another hub\'s running install loses its folder', c);
}

/** 主开发 r15759: the hub's START looks too — a program that landed may never be fetched again. `hours` later, by the plugin's real start verb */
const LEFT = {
  frp: { goes: ['.install-Ab12Cd/', 'frp.tgz', 'frp_0.61.0_linux_amd64/', 'proxies/web.toml.4711-0a1b2c3d.part'], stays: ['bin/', 'frpc.toml', 'frpc.log', 'proxies/', 'proxies/web.toml', 'frp_notes.txt'] },
  tailscale: { goes: ['.install-Ab12Cd/', 'tailscale_1.80.2_amd64.tgz', 'tailscale_1.80.2_amd64/'], stays: ['bin/', 'state/', 'tailscaled.log', 'tailscale_notes.txt'] },
};
/** `go()`, then all it asked of the disk waited for (each ask follows the one before it): the start itself waits for none of it, and no clock is guessed here */
const settled = async (go) => {
  const P = fs.promises, was = {}; let out = 0;
  for (const k of ['readdir', 'lstat', 'rm']) { was[k] = P[k]; P[k] = function (...a) { out++; return was[k].apply(this, a).finally(() => { out--; }); }; }
  try { go(); for (let quiet = 0; quiet < 3; quiet = out ? 0 : quiet + 1) await new Promise((r) => setTimeout(r, 1)); } finally { Object.assign(P, was); }
};
const atStart = async (X, tag, id, hours) => {
  const h = hostOf(tag, id), all = [...LEFT[id].stays, ...LEFT[id].goes], there = () => all.filter((n) => fs.existsSync(path.join(h.dir, n)));
  fs.mkdirSync(path.join(h.dir, 'proxies'), { recursive: true });
  for (const n of all) { const p = path.join(h.dir, n); if (n.endsWith('/')) { fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(path.join(p, 'x'), 'half'); } else fs.writeFileSync(p, 'half'); }
  for (const n of LEFT[id].goes.filter((x) => /_[a-z0-9]+\/$/.test(x))) fs.utimesSync(path.join(h.dir, n), 1, 1);   // an unpacked folder carries its archive's time: years old at its birth
  const v = X.create(h), was = Date.now;
  await settled(() => { Date.now = () => was() + hours * 3600000; try { v.bootReplay(); } finally { Date.now = was; } });
  return { goes: LEFT[id].goes.filter((n) => there().includes(n)).join(' '), stays: LEFT[id].stays.filter((n) => !there().includes(n)).join(' ') };
};
for (const [id, X, rel] of [['frp', FRP, FREL], ['tailscale', TS, TREL]]) {
  const a = await atStart(X, 'start', id, 2);
  ok(a.goes === '' && a.stays === '', `§6 ${id}: at the hub's start what a stop left goes (the stage, an earlier version's archive and folder${id === 'frp' ? ', a port file\'s temp' : ''}), and nothing else`, a);
  const b = await atStart(X, 'start-young', id, 0);
  ok(b.goes === LEFT[id].goes.join(' ') && b.stays === '', `§6 ${id}: …all of it younger than an install may last stays: another hub of this home is at work, and an unpacked folder that LOOKS years old is asked by its entry's own time`, b);
  const c = await atStart(M.load(rel, anchored(id === 'frp' ? FSRC : TSRC, '        inst.sweep();', '        ', 'the start looks for what was left'), `${id}-no-look`), 'start-red', id, 2);
  ok(c.goes === LEFT[id].goes.join(' '), `§6 ${id} RED: no look at the start — it stays for good`, c);
}
{
  const dir = fresh('unpacking'), f = path.join(dir, 'tailscale_1.80.2_amd64'); fs.mkdirSync(f); fs.utimesSync(f, 1, 1);
  const R = red("(n) => older.test(n), 'ctimeMs', now)", "(n) => older.test(n), 'mtimeMs', now)", 'an unpacked folder is asked by its entry', 'by-mtime');
  await PL.sweepLeft(dir, { older: /^tailscale_/ }); const kept = ls(dir); await R.sweepLeft(dir, { older: /^tailscale_/ });
  ok(kept === 'tailscale_1.80.2_amd64' && ls(dir) === '', '§6 RED: asked by the time the archive gave it, a folder an older hub unpacks at this moment goes from under it', { kept, now: ls(dir) });
}
console.log('§8 a port\'s own file, whole or not there (frp)');
/** `file` written over a standing one by X's putWhole, the folder looked at just before the name changes hands */
const wholeOf = async (X, tag, { refuse = false } = {}) => {
  const dir = fresh(tag), file = path.join(dir, 'port.toml'); fs.writeFileSync(file, 'OLD PORT');
  const rn = fs.promises.rename, wf = fs.promises.writeFile, seen = { inPlace: 0, at: null };
  fs.promises.writeFile = async function (p) { if (String(p) === file) seen.inPlace++; return wf.apply(this, arguments); };
  fs.promises.rename = async function () { seen.at = fs.readdirSync(dir).filter((n) => n.endsWith('.toml')).map((n) => `${n} ${text(path.join(dir, n))}`).join(' · '); if (refuse) throw Object.assign(new Error('the suite: no room'), { code: 'ENOSPC' }); return rn.apply(this, arguments); };
  try { const r = await said(X.putWhole(file, 'NEW PORT')); return { ...seen, err: r.err || null, now: text(file), mode: (fs.statSync(file).mode & 0o777).toString(8), left: ls(dir) }; } finally { fs.promises.rename = rn; fs.promises.writeFile = wf; }
};
{
  const a = await wholeOf(PL, 'port');
  ok(a.inPlace === 0 && a.at === 'port.toml OLD PORT' && a.err === null && a.now === 'NEW PORT' && a.mode === '600' && a.left === 'port.toml', '§8 until the rename the relay client\'s folder holds the old file whole and no other *.toml; then the new one, for its owner alone', a);
  const b = await wholeOf(PL, 'port-refused', { refuse: true });
  ok(b.err === 'ENOSPC the suite: no room' && b.now === 'OLD PORT' && b.left === 'port.toml', '§8 a write that fails is said, the old file stands, nothing left beside it', b);
  const c = await wholeOf(red("renameSyncedAsync(`${file}.${process.pid}-${crypto.randomBytes(4).toString('hex')}.part`, file, text, { mode, where: WHERE, say });", 'fsp.writeFile(file, text, { mode });', 'written beside, then renamed', 'in-place'), 'port-red');
  ok(c.inPlace === 1, '§8 RED: written in place — an empty file under the name first', c);
  const both = (FSRC.match(/^ *await putWhole\(file, toml\);/gm) || []).length;
  ok(both === 2 && !/writeFile(?:Sync)?\(file, toml/.test(FSRC), `§8 PIN: both roads of a published port (a name, a port number) write it so (${both})`);
}

for (const r of copiesCensus(M.files, M.dir, REPO, { minCopies: 12, label: 'mutant-copy (program-land): ' })) ok(!!r.pass, r.name, r.detail);
report();
