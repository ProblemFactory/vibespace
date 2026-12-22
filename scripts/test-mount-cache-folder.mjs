#!/usr/bin/env node
// test-mount-cache-folder — lane bl-storage (主开发 r15229): DOES A FILE THAT WAITED TO BE UPLOADED GO UP AFTER THE STORAGE IS CONNECTED AGAIN WITH
// ANOTHER SIGN-IN? The mount program keeps what it has not uploaded in a cache folder, and takes it up again at its next start ONLY from the
// folder of that start's own name. The name holds a cut of a hash over every setting given by flag or environment (the vendor's text at both
// versions: fs/newfs.go «Overridden», vfs/vfscache/cache.go), and the product hands the whole remote by environment, the sign-in with it. So,
// as read: another sign-in is another folder, and what waited is left behind with no word. This row MEASURES it, on the loopback alone.
// NOT MEASURED: a mount (the program's own serve verb stands for it: the same cache, the same start), a real provider, a big cache.
// THE FENCE (test-mount-s3-proxy-sign's form):
//   · a host program: a BOX ROW only, on the coordinator's word — the lane that wrote it ran none
//   · THE PROGRAMS only through two names: VS_STEP0_RCLONE (the product's pin) and VS_STEP0_RCLONE_BEFORE (BEFORE below). Not handed = a counted
//     skip by name; no lookup, no PATH, nothing fetched. A value that names no file, and a file whose SHA-256 is not the one written here for
//     that version, are refused by name and NEVER STARTED (red); so is, after its own version call, one that states another version
//   · NO MOUNT: `serve webdav` on 127.0.0.1, a port of the system's choice, over a storage of the suite's own on 127.0.0.1; one program at a
//     time, ended by its handle; its cache folder, its home and its config file are this run's
//   · NO VENDOR: every remote is the product's own row pointed at a stand-in, by environment names (a sign-in never in an argument). ⑤ alone names
//     two real kinds (OneDrive, Google Drive) with made-up tokens: it reads the folder's name from the program's own first words, which come
//     before any request, and ends the program there; a dead loopback proxy takes any request past the loopback
//   · each program's own sockets are read by its number and start time, at every request a stand-in gets and every SAMPLE_MS
// JUDGED: the stand-ins, that the scene stood (the program took the file, its upload was refused, it waits), THE CONTROL (the same sign-in: it goes
// up from the same folder), that every start worked (a later file went up through it), the sockets. SAID, NOT JUDGED: what became of the waiting
// file under each other start — that is the measure, printed beside what the vendor's text reads.
// ONE START ASKS WHAT A CARRIED FILE DOES TO A NEWER ONE: the storage holds another file of that name by then (read: the waiting one is laid over it).
// THE LAST TWO STARTS OF EACH TABLE are the two cures weighed (r15236): the old folder renamed to the new start's name, no program running; and the
// whole remote handed by a config file, where the vendor's text gives the name no hash at all. A cache folder of the storage's OWN is no cure by
// itself: every start here has one (as the product's have), and the name that moves stands inside it.
// THE STAND-INS and the folder's name as the vendor's text computes it are scripts/lib/cache-folder-standin.mjs, proved with no program here (①)
// and in the fast suite test-s3-sign-standin, which the test machines run before any program is handed.
// Run: node scripts/test-mount-cache-folder.mjs   (with the two names; alone it proves the stand-ins and skips the rest by name)
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { deadPort, endRootedProcesses, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { KINDS, P, cacheFolderLegs, folderAsRead, foldersIn, hashOf, heldIn, plain, rowOf, settingsOf, word } from './lib/cache-folder-standin.mjs';
import { notTheProgram, remotesOf, signProofLegs, startOf } from './lib/s3-sign-standin.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const BEFORE = 'v1.69.3';   // the pin until 2026-12-22 (measured here on that day as the pin, v1.76.1 beside it); the pin has one spelling, src/rclone-pin.js
/** the SHA-256 of each program's bytes (linux-amd64) BY ITS VERSION, the ones test-mount-s3-proxy-sign holds: a pin moved on with no line here is refused */
const SUMS = { 'v1.76.1': '61cf690cecc327eb3d9cfa0fcb2555f1a068c580ab59ae2bbd87f15ddd9c2192', 'v1.69.3': '265fd2524a0ae73683a524761219e683959259a3beeb8a30f07c04372a78c241' };
const RUN_MS = 20000, START_MS = 20000, UP_MS = 20000, HOLD_MS = 8000, END_MS = 10000, SAMPLE_MS = 100, WRITE_BACK = '300ms', SWITCH = '--s3-sign-accept-encoding=false';   // SWITCH: the pin's own, which the product hands it since 2026-12-22 (src/mount-argv.js s3SignArgs)
const WAIT = 'waited.txt', WAIT_TEXT = 'saved while the storage took no write\n', LATER = 'later.txt', LATER_TEXT = 'saved after the storage was connected again\n', NEWER_TEXT = 'a newer one, saved on the storage from somewhere else meanwhile\n';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** true as soon as `fn` is, false when `ms` have passed without it */
const until = async (fn, ms) => { const end = process.hrtime.bigint() + BigInt(ms) * 1000000n; for (;;) { if (fn()) return true; if (process.hrtime.bigint() > end) return false; await sleep(50); } };

// OUR exit belt, registered before the scratch root's own removal: every program by its handle, then anything rooted in the root
const held = new Set();
let ROOT = null;
const cleanup = () => { for (const c of held) { try { c.kill('SIGKILL'); } catch { } } if (ROOT) { try { endRootedProcesses(ROOT); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

console.log('① the stand-ins prove themselves, with no program');
signProofLegs(ok);
await cacheFolderLegs(ok, scratchDir('mount-cache-folder-legs'));

console.log('② the programs handed');
const PIN = require(path.join(REPO, 'src/mounts.js')).MountManager.RCLONE_PIN;
const PROGRAMS = [];
for (const [id, name, want] of [['before', 'VS_STEP0_RCLONE_BEFORE', BEFORE], ['pin', 'VS_STEP0_RCLONE', PIN]]) {
  const file = process.env[name] || '';
  if (!file) { console.log(`  ⊘ SKIP ${name} is not handed (the coordinator's word): the starts of rclone ${want} are not run`); continue; }
  const other = notTheProgram(file, SUMS[want]);
  if (other) { ok(false, `${name} is handed but names ${other} (its value not printed; rclone ${want} is meant) — refused by name, never started`); continue; }
  console.log(`  (${name}: its bytes are those written here for rclone ${want})`);
  PROGRAMS.push({ id, name, want, file });
}
if (!PROGRAMS.length) report();
const OPENSSL = (spawnSync('sh', ['-c', 'command -v openssl'], { encoding: 'utf8' }).stdout || '').trim();

ROOT = scratchDir('mount-cache-folder');
const HOME = path.join(ROOT, 'home'), CONF = path.join(ROOT, 'rclone.conf'), KEY = path.join(ROOT, 'k.pem'), CERT = path.join(ROOT, 'c.pem');
fs.mkdirSync(HOME); fs.writeFileSync(CONF, '', { mode: 0o600 });
const DEAD = await deadPort();
const ENV = { HOME, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', RCLONE_CONFIG: CONF, HTTPS_PROXY: `http://127.0.0.1:${DEAD}`, HTTP_PROXY: `http://127.0.0.1:${DEAD}`, AWS_EC2_METADATA_DISABLED: 'true' };
const made = OPENSSL ? spawnSync(OPENSSL, ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', KEY, '-out', CERT, '-days', '2', '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'], { stdio: 'ignore', timeout: 30000, env: ENV, cwd: ROOT }) : { status: null };
const PAIR = made.status === 0 && fs.existsSync(CERT) && fs.existsSync(KEY) ? { cert: fs.readFileSync(CERT), pem: fs.readFileSync(KEY) } : null;
if (!PAIR) console.log('  ⊘ SKIP no openssl here to make the S3 stand-in\'s certificate pair: the S3 starts are not run');

// ── A PROGRAM HELD: its sockets read while it lives, ended by its handle ──
const far = new Set(), ALL = [];
let live = null;   // one program at a time
const look = () => { if (!live) return; const x = remotesOf(live.child.pid, live.start); live.near += x.near.length; for (const a of x.far) far.add(a); };
const lastLine = (t) => (String(t).split('\n').map((l) => l.trim()).filter(Boolean).pop() || '(nothing said)').slice(0, 300);
/** a program started and held → { child, out, err, code, bad, cut, near, ended: Promise } */
function hold(file, args, env) {
  const child = spawn(file, args, { cwd: ROOT, env: { ...ENV, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  const h = { child, start: child.pid ? startOf(child.pid) : null, near: 0, out: '', err: '', code: null, bad: null, cut: false, gone: false };
  held.add(child); live = h;
  child.stdout.on('data', (d) => { h.out += d; }); child.stderr.on('data', (d) => { h.err += d; });
  const sampler = setInterval(look, SAMPLE_MS);
  child.on('error', (e) => { h.bad = String((e && (e.code || e.name)) || 'error'); });
  h.ended = new Promise((r) => child.on('close', (code) => { clearInterval(sampler); held.delete(child); if (live === h) live = null; h.code = code; h.gone = true; r(); }));
  return h;
}
async function end(h) {
  if (!h.gone) { h.child.kill('SIGTERM'); await Promise.race([h.ended, sleep(END_MS)]); }
  if (!h.gone) { h.cut = true; h.child.kill('SIGKILL'); await h.ended; }
}
/** one short run, ended at RUN_MS */
async function run(file, args, env = {}) { const h = hold(file, args, env); await Promise.race([h.ended, sleep(RUN_MS)]); if (!h.gone) { h.cut = true; h.child.kill('SIGKILL'); await h.ended; } return h; }

const MA = require(path.join(REPO, 'src/mount-argv.js'));
for (const p of PROGRAMS) {
  const v = await run(p.file, ['version']);
  p.version = (/^rclone (v\S+)/m.exec(v.out) || [])[1] || '(no version said)';
  ok(p.version === p.want, `${p.name} hands rclone ${p.version}, by its own version call — ${p.want} is the one this name is for${v.bad || v.cut ? ` (${v.bad || 'ended at its bound'})` : ''}`);
  const help = (await run(p.file, ['help', 'flags'])).out;
  p.has = (n) => new RegExp(`(^|\\s)--${n.replace(/[-]/g, '\\-')}(\\s|=|$)`, 'm').test(help);
  // the product's own S3 flags for THIS program: its builder, asked with the flags this program says it has (as the hub asks), at a start that may
  // have the newer switch (src/mounts.js _bareStart)
  const s3 = MA.rcloneMountArgs({ row: rowOf('s3'), remote: 'VS:', mountpoint: path.join(ROOT, 'never-mounted'), cacheDir: path.join(ROOT, 'never-cached'), s3: true, bare: true, hasFlag: (n) => p.has(n) || p.has(`s3-${n}`) }).filter((a) => a.startsWith('--s3-'));
  p.flags = { s3, webdav: [] };
  ok(s3.includes('--s3-use-accept-encoding-gzip=false'), `${p.version}: the product hands it its S3 flag (its help text was read)`, s3);
}
const READY = PROGRAMS.filter((p) => p.version === p.want);
if (!READY.length) report();

// ── THE SCENE ──
/** the program serving that storage under that sign-in with that cache folder, ready when it says its address; `byFile` = the remote's settings,
 *  its flags among them, in a config file of this start's own (0600, in the run's root), none by environment or argument */
async function serve(p, K, S, signIn, flags, dir, byFile = false) {
  const { at, env } = K.remote(S, signIn);
  let conf = CONF;
  if (byFile) {
    conf = `${dir}.conf`;
    fs.writeFileSync(conf, `[VS]\ntype = ${env.RCLONE_CONFIG_VS_TYPE}\n${[...settingsOf(env, flags, K.id)].map(([k, v]) => `${k} = ${v}\n`).join('')}`, { mode: 0o600 });
  }
  const h = hold(p.file, ['serve', 'webdav', at, '--addr', '127.0.0.1:0', '--config', conf, '--cache-dir', dir, '--vfs-cache-mode', 'full', '--vfs-fast-fingerprint', '--vfs-write-back', WRITE_BACK,
    '--retries', '1', '--low-level-retries', '1', '--timeout', '10s', '--contimeout', '5s', '-v', ...(K.tls ? ['--ca-cert', CERT] : []), ...(byFile ? [] : flags)], byFile ? { RCLONE_CONFIG: conf } : env);
  h.port = null; h.asRead = byFile ? 'VS' : folderAsRead(env, flags, K.id);
  await until(() => { const m = /Server started on \[?http:\/\/127\.0\.0\.1:(\d+)/.exec(h.err); if (m) h.port = Number(m[1]); return !!h.port || h.gone; }, START_MS);
  ALL.push(h);
  return h;
}
/** a file written through it, as a person's save goes through the folder → the status */
async function save(h, name, text) {
  if (!h.port) return 'it never said its address';
  try { const r = await fetch(`http://127.0.0.1:${h.port}/${name}`, { method: 'PUT', body: text, signal: AbortSignal.timeout(RUN_MS) }); await r.arrayBuffer(); return r.status; } catch (e) { return `no answer (${(e && (e.code || e.name)) || 'error'})`; }
}
let folders = 0;
const newDir = () => path.join(ROOT, `cache-${++folders}`);
/** THE FILE THAT WAITS: a storage that takes no write, a file saved through the program, its upload refused, the program ended */
async function waiting(p, K) {
  const S = K.open({ onRequest: look }), signIn = K.signIn(), dir = newDir();
  await S.listen(K.tls ? PAIR : undefined);
  S.accept(signIn); S.takes = false;
  const h = await serve(p, K, S, signIn, p.flags[K.id], dir), status = await save(h, WAIT, WAIT_TEXT);
  const seen = () => { const f = foldersIn(dir); return f.length === 1 ? heldIn(dir, f[0], K.sub, WAIT) : { body: null, dirty: null }; };
  await until(() => h.gone || (S.puts.some((x) => x.name === WAIT) && seen().dirty === true), UP_MS);
  await end(h);
  const list = foldersIn(dir), W = { p, K, S, signIn, dir, folder: list[0], asRead: h.asRead, stands: list.length === 1 && seen().dirty === true && seen().body === WAIT_TEXT };
  ok(W.stands && status === 201 && S.puts.length > 0 && S.puts.every((x) => !x.taken) && S.text(WAIT) === null && S.odd.length === 0, `${p.version}, ${K.what}: THE SCENE — a file saved through the program (${status}), its upload refused ${S.puts.length} time(s), the program ended: the file waits in one cache folder and the storage has none of it`, { list, held: list.length ? heldIn(dir, list[0], K.sub, WAIT) : null, odd: S.odd, said: lastLine(h.err), bad: h.bad });
  return W;
}
/** ONE START AFTER IT, on a copy of that cache folder: the storage takes writes again and knows `signIn`; `carry` = the old folder renamed first;
 *  `newer` = the storage holds another, newer file under the waiting one's name; `byFile` = the settings by a config file (the plain name) */
async function start(p, W, { signIn = W.signIn, flags = p.flags[W.K.id], carry = false, newer = false, byFile = false } = {}) {
  const { K, S } = W, dir = newDir();
  fs.cpSync(W.dir, dir, { recursive: true, preserveTimestamps: true });
  const name = byFile ? 'VS' : folderAsRead(K.remote(S, signIn).env, flags, K.id);
  if (carry) for (const k of ['vfs', 'vfsMeta']) fs.renameSync(path.join(dir, k, W.folder), path.join(dir, k, name));
  S.accept(signIn); S.clear(); S.takes = true; if (newer) S.give(WAIT, NEWER_TEXT);
  const h = await serve(p, K, S, signIn, flags, dir, byFile), status = await save(h, LATER, LATER_TEXT);
  await until(() => h.gone || S.text(LATER) !== null, UP_MS);
  const works = status === 201 && S.text(LATER) === LATER_TEXT;
  if (works) await until(() => h.gone || S.text(WAIT) === WAIT_TEXT, HOLD_MS);
  await end(h);
  const list = foldersIn(dir), old = heldIn(dir, W.folder, K.sub, WAIT), up = S.text(WAIT);
  return { p, W, works, status, name, list, went: up === WAIT_TEXT, newer, other: up !== null && up !== WAIT_TEXT && !(newer && up === NEWER_TEXT), old, odd: [...S.odd], h, asRead: list.includes(name) && (!carry || list.length === 1) };   // carried: the name was put there by the suite, so only «the program made no other» says it is the one
}

console.log('③ the file that waited, start by start (each on its own copy of the same cache folder)');
const HEAD = '  | program | storage | the start after it | the waiting file | cache folders then | in the old one | the vendor\'s text reads |';
const table = [];
const tell = (r, what, reads) => {
  const fate = r.other ? 'went up with OTHER bytes' : r.went ? `WENT UP${r.newer ? ', OVER THE NEWER ONE' : ''}` : `did NOT go up${r.newer ? ', the newer one stands' : ''}`, left = r.list.includes(r.W.folder) ? (r.old.dirty === true ? `it still waits there${r.old.body === WAIT_TEXT ? ', whole' : ', its bytes changed'}` : r.old.dirty === false ? 'its record, clean' : 'nothing of it') : '(no such folder)';
  const said = r.went === reads.up && r.list.length === reads.folders ? 'AGREES' : 'DIFFERS';
  const line = `  | ${r.p.version} | ${r.W.K.what} | ${what} | ${r.works ? fate : 'NOT FORMED'} | ${r.list.length} | ${left} | ${reads.up ? 'it goes up' : 'it stays'}, ${reads.folders} folder(s): ${r.works ? said : '(not formed)'} |`;
  table.push(line); console.log(line);
  ok(r.works && !r.other && r.odd.length === 0, `${r.p.version}, ${r.W.K.what}, ${what}: this start works — a file saved after it went up`, { status: r.status, odd: r.odd, said: lastLine(r.h.err), bad: r.h.bad });
  if (!r.asRead) console.log(`      the folder's name is NOT the one computed from the vendor's text: ${r.name} among ${r.list.join(' ')}`);
  return r;
};
const UP = { up: true, folders: 1 }, LEFT = { up: false, folders: 2 };
const older = {}, every = [];   // older: the folders the program before the pin wrote, taken up by the pin's at the end (an update of the product)
console.log(HEAD);
for (const p of READY) {
  for (const K of KINDS.filter((k) => !k.tls || PAIR)) {
    const W = await waiting(p, K);
    if (!W.stands) { console.log(`  (${p.version}, ${K.what}: the scene did not stand — its starts are not run)`); await W.S.close(); continue; }
    const go = async (q, what, reads, o) => { const r = tell(await start(q, W, o), what, reads); every.push(r); return r; };
    const same = await go(p, 'the same sign-in (THE CONTROL)', UP, {});
    ok(same.went && same.list.length === 1 && same.list[0] === W.folder, `${p.version}, ${K.what}: THE CONTROL — under the same sign-in the file goes up, from the same folder`, { list: same.list, old: same.old });
    await go(p, 'the same sign-in, the file changed on the storage meanwhile', UP, { newer: true });
    const other = K.signIn();
    await go(p, 'another sign-in', LEFT, { signIn: other });
    if (K.again) await go(p, 'the same password, scrambled again (every start of the product until it kept one form, r15248)', LEFT, { signIn: K.again(W.signIn) });
    if (K.id === 's3' && p.flags.s3.includes(SWITCH)) await go(p, `the same sign-in, without ${SWITCH}`, LEFT, { flags: p.flags.s3.filter((a) => a !== SWITCH) });
    await go(p, 'another sign-in, the old folder renamed first (the cure\'s first step)', UP, { signIn: other, carry: true });
    await go(p, 'another sign-in handed by a config file, the old folder renamed to the plain name first', UP, { signIn: other, carry: true, byFile: true });
    if (p.id === 'before') older[K.id] = W; else await W.S.close();
  }
}
const NOW = READY.find((p) => p.id === 'pin');
for (const W of Object.values(older)) {
  if (NOW) {   // an update of the product, its two roads (src/mounts.js _bareStart): signed as before where the folders were not read; else with the switch, the folder renamed first
    const as = W.p.flags[W.K.id], moved = NOW.flags[W.K.id].join() !== as.join();
    every.push(tell(await start(NOW, W, { flags: as }), `the same sign-in, the folder written by ${W.p.version}${moved ? ', signed as that one did' : ''}`, UP));
    if (moved) every.push(tell(await start(NOW, W, { carry: true }), `the same sign-in, the folder written by ${W.p.version} renamed first, ${SWITCH} given`, UP));
  }
  await W.S.close();
}

console.log('④ the folder\'s name, computed before the start from what is handed to the program');
{
  const wrong = every.filter((r) => r.works && !r.asRead);
  console.log(`  (${every.filter((r) => r.asRead).length} of ${every.length} starts made exactly the folder computed${wrong.length ? `; not so: ${wrong.map((r) => `${r.p.version} ${r.W.K.id}`).join(', ')}` : ''} — a cure that renames before the start rests on it)`);
}

console.log('⑤ OneDrive and Google Drive: the name alone, from the program\'s first words (made-up tokens, ended before any request is answered)');
for (const p of READY) for (const [kind, record] of [['onedrive', { driveId: 'made-up', driveType: 'personal' }], ['drive', { clientId: 'made-up', clientSecretEnc: 'made-up' }]]) {
  const names = [];
  for (let i = 0; i < 2; i++) {
    const env = {}, tokenEnc = JSON.stringify({ access_token: word(16), token_type: 'Bearer', refresh_token: word(16), expiry: '2099-01-01T00:00:00Z' });
    const at = rowOf(kind).rclone({ ...record, tokenEnc }, env, P, 'VS', plain);
    const h = hold(p.file, ['lsf', at, '-vv', '--config', CONF, '--retries', '1', '--low-level-retries', '1', '--timeout', '5s', '--contimeout', '2s'], env);
    let said = null;
    await until(() => { const m = /adding "\{([A-Za-z0-9_-]+)\}" suffix to name/.exec(h.err); if (m) said = m[1]; return !!said || h.gone; }, RUN_MS);
    await end(h);
    names.push({ said, asRead: hashOf(settingsOf(env, [], kind)) });
  }
  ok(names.every((n) => !!n.said), `${p.version}, ${kind}: the program says the name of its folder at both starts`);
  console.log(`      ${p.version} ${kind}: two tokens, ${names[0].said === names[1].said ? 'ONE name' : 'TWO names'}${names.every((n) => n.said === n.asRead) ? ', each the one computed' : ' — NOT the ones computed'} (the vendor's text reads: two names)`);
}

console.log('⑥ THE TABLE whole, as measured');
console.log(HEAD);
for (const x of table) console.log(x);

console.log('⑦ no address past the loopback');
const blind = ALL.filter((h) => h.port && !h.near);
ok(ALL.length > 0 && blind.length === 0, `the reader saw a loopback socket of its own in each of the ${ALL.length} programs that served — it is blind in none`, blind.length);
// the address is never printed (a line of ours names no machine's), its port alone; TCP alone is read
ok(far.size === 0, `no program had a TCP socket past the loopback (${far.size ? `${far.size}, to port ${[...new Set([...far].map((a) => parseInt(a.split(':').pop(), 16)))].join(', ')}` : 'none'})`);
const cut = ALL.filter((h) => h.cut).length;
console.log(`  (${ALL.length} programs served, ${cut} of them ended by SIGKILL after ${END_MS / 1000} s)`);

report();
