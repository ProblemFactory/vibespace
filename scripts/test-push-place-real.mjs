#!/usr/bin/env node
// test-push-place-real — A FILE SAVED INTO A FOLDER MOUNTED ON ANOTHER MACHINE WHILE ITS LINK WAS AWAY COMES IN, BYTE FOR BYTE, ONCE THE FOLDER IS MOUNTED THERE AGAIN
// (主开发 r19005 / r19047, row B-b8a3; the unit is lane bl-storage's: src/push-place.js, src/machine-mounts.js, src/webdav.js). The quick suites hold the law over a stand-in for
// the mount program (test-push-place, -acts, -kept, -link); what they take for granted of the program itself was READ in its published text and never seen. This row sees it:
//   ① a folder is mounted by the product's own road: a file saved there comes in here
//   ② the link shut, two files saved there, the program killed, the link back, mounted again by the person's press: both come in byte for byte; the pass is a fresh one and the old
//     one is dead, the place, the port and the program's own cache folder are the same ones; the mount serves on
//   ③ the same, and the file was changed HERE meanwhile: the one from there comes in and the one that was here lies beside it, byte for byte both; the row counts it.
//     DAILY WORK, the link up: changed here, opened there, saved there on top of it: no copy; changed here again and saved there by somebody who never opened it: that one is kept
//     THE SAME LENGTH (主开发 r19271 / r19284): a file saved there and then changed here to another text of the same length is read new there within a few lives of its listings, and saved there on top of
//     that it leaves no copy: the mount names its server's kind as one whose time the program believes. RED, over the stand-in alone (box row 4558 saw it with the program): the kind «other», of which it
//     believes nothing but the size (fs/fingerprint.go): its own old copy is what is read there, and the one from here is kept beside it
//   ④ the pass stands in no command line, in no environment, in no word the hub handed that machine, in no log and in no file there but its own closed one
//   ⑤ a mount point that is somebody else's mount already: it stands behind the refused first mount, and still serves; the same where a mount of this very program stands there, of another
//     folder. Each twice: asked of the table before the start, and, the table's first answer held back, seen behind a start that the program ended WELL over it (主开发 r19271)
//     AND A SECOND FOLDER WHOSE NAME THE FIRST ONE'S BEGINS («X», «X (2)»), read-only (r19316): both stand by the hub's own look, over that machine's own table; it keeps no cache folder at all; it is
//     mounted again; the first one goes on
//   ⑥ the end: nothing waits, so the place goes with the mount, and nothing of this run stands in the machine's table of mounts
// THE FENCE (read at its blob before the box row is ordered; the form of test-mount-cache-folder):
//   · a host program AND a real FUSE mount: a BOX ROW only, on the coordinator's word: never a lane's list, never the kit, never the hosted runner
//   · THE PROGRAM only through VS_STEP0_RCLONE (the product's pin). Not handed ⇒ the scenes run over the stand-in below and the real half is a counted skip by name; no lookup, no PATH,
//     nothing fetched. A value that names no file, or a file whose SHA-256 is not the one written here for the pin, is refused by name and NEVER STARTED (red)
//   · EVERY MOUNT lies under this run's scratch root, made by the product's own scripts or by the one line of ⑤; on every way out what of them still stands is taken down lazily FIRST, by
//     its path under that root as the kernel's own table names it, before anything in that root is looked at or removed; one that stood at the end is said LOUDLY (red)
//   · THIS PROCESS IS THE HUB: it serves the mount's own files. So it never touches a path under a mount point itself (its loop would wait for itself): a child does, with an end of its own
//   · NO VENDOR, NO NETWORK: the one remote is this process's own /dav behind the mount's own door on 127.0.0.1; a dead loopback proxy takes any request past the loopback
//   · EVERY PROGRAM is known by its number and start time, read again before its signal; at the end whatever is rooted in the scratch root is ended by root, the children that touch a
//     mount among them (their home lies there too)
//   · the machine is a home of its own under the scratch root (scripts/lib/push-machine.mjs), its fusermount, mount, umount, curl and sleep are this machine's
// THE STAND-IN PROGRAM (STANDS_IN below) does what the suite needs of the real one: a daemon that watches its folder, keeps what it could not upload with its record under a name made of its
// settings, takes that up at its next start, reads anew a file that is opened there and has another length, or another time where it believes one (no kernel stands in front of it: `opens` names that file), and ends well and at once over a folder
// that is mounted, while its second process gives up a moment later and says why in its log alone. It proves the SCENES, on every run, in front of the real half: a red there is the suite's, never the program's.
// Run: node scripts/test-push-place-real.mjs   (with VS_STEP0_RCLONE: the box row)
import { anchored, deadPort, endRootedProcesses } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { checker } from './lib/check.mjs';
import { untilFact } from './lib/disk-answers.mjs';
import { notTheProgram } from './lib/s3-sign-standin.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { REPO, ROOT, PP, machine, heard, tool } from './lib/push-machine.mjs';
import { idOf, endIds } from './lib/ends-by-identity.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { ok, report } = checker(), J = JSON.stringify;
const PIN = require(path.join(REPO, 'src/mounts.js')).MountManager.RCLONE_PIN;
/** the SHA-256 of the pin's bytes (linux-amd64), the one test-mount-cache-folder holds: a pin moved on with no line here is refused */
const SUMS = { 'v1.76.1': '61cf690cecc327eb3d9cfa0fcb2555f1a068c580ab59ae2bbd87f15ddd9c2192' };
const UP_MS = 90000, ASK_MS = 25000, KEPT = / \(kept here \d{4}-\d\d-\d\d \d\d\.\d\d( \d+)?\)/, SYS = '/usr/local/bin:/usr/bin:/bin';
const ASKERS = path.join(ROOT, 'askers'); fs.mkdirSync(ASKERS);   // the home of the children that touch a mount: one that stands in it for good is ended with the root
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex'), DEAD = await deadPort();

// ── what stands under this run's root, by the kernel's own table; the belt, in FRONT of the scratch root's own removal (that one walks, and a walk into a mount this process serves never ends) ──
const standing = () => { let t = ''; try { t = fs.readFileSync('/proc/self/mountinfo', 'utf8'); } catch { } return t.split('\n').map((l) => (l.split(' ')[4] || '').replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)))).filter((p) => p.startsWith(`${ROOT}/`)); };
const takeDown = () => { const was = standing(); for (const p of was.reverse()) for (const [cmd, ...args] of [['fusermount3', '-uz', p], ['fusermount', '-uz', p]]) if (standing().includes(p)) spawnSync(cmd, args, { env: { PATH: SYS }, timeout: 10000, stdio: 'ignore' }); return was; };
const belt = () => { takeDown(); try { endRootedProcesses(ROOT); } catch { } };
process.prependListener('exit', belt);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.prependListener(sig, () => { belt(); process.exit(143); });

// ── a child that touches a mount in this process's place → { code, out }; `null` for its code: it did not end in time ──
const child = (script, args, { input = null } = {}) => new Promise((res) => {
  const c = spawn('sh', ['-c', script, 'sh', ...args], { env: { PATH: SYS, HOME: ASKERS }, stdio: ['pipe', 'pipe', 'ignore'] }), out = []; const t = setTimeout(() => { c.kill('SIGKILL'); res({ code: null, out: Buffer.concat(out) }); }, ASK_MS);
  c.stdout.on('data', (d) => out.push(d)); c.stdin.on('error', () => { }); c.stdin.end(input ?? ''); c.on('error', () => { clearTimeout(t); res({ code: 127, out: Buffer.alloc(0) }); }); c.on('close', (code) => { clearTimeout(t); res({ code, out: Buffer.concat(out) }); });
});
/** a wait that a red leg says, and no end of the whole half */
const within = (fact, what, mostMs = 30000) => untilFact(fact, what, { mostMs, step: () => new Promise((r) => setTimeout(r, 50)) }).then(() => true, (e) => String(e.message));
const saveThere = async (mp, name, bytes) => (await child('ls "$1" >/dev/null; cat > "$1/$2"', [mp, name], { input: bytes })).code;
const readThere = async (mp, name) => { const r = await child('cat "$1/$2"', [mp, name]); return r.code === 0 ? sha(r.out) : `ended ${r.code}`; };

// ── the stand-in program: see the head ──
const STANDS_IN = `#!${process.execPath}
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execFileSync } = require('child_process');
const a = process.argv.slice(2), HOME = process.env.HOME, TABLE = path.join(HOME, 'table'), hash = (s) => require('crypto').createHash('sha256').update(s).digest('hex');
if (a[0] === 'version') { console.log('rclone v0.0.0-stand-in'); process.exit(0); }
if (a[0] === 'help') { console.log('      --webdav-bearer-token-command SpaceSepList   Command to run to get a bearer token'); process.exit(0); }
const daemon = a[0] === 'serve', [, remote, mp] = a, entry = path.join(TABLE, hash(mp)), url = process.env.RCLONE_CONFIG_VSDAV_URL, cmd = process.env.RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND;
const ours = remote === 'vsdav:', name = ours ? 'vsdav{' + hash(url + '|' + cmd).slice(0, 5) + '}' : remote, cache = a[a.indexOf('--cache-dir') + 1], data = path.join(cache, 'vfs', name), meta = path.join(cache, 'vfsMeta', name);
const OFF = a[a.indexOf('--vfs-cache-mode') + 1] === 'off', makes = () => { if (!OFF) for (const d of [data, meta]) fs.mkdirSync(d, { recursive: true }); };
if (a[0] === 'gives-up') { setTimeout(() => { makes(); fs.appendFileSync(a[a.indexOf('--log-file') + 1] || '/dev/null', 'directory already mounted (stand-in)\\n'); process.exit(0); }, 400); return; }
if (!daemon) {
  fs.mkdirSync(TABLE, { recursive: true }); if (fs.existsSync(entry)) { spawn(process.execPath, [__filename, 'gives-up', ...a.slice(1)], { detached: true, stdio: 'ignore' }).unref(); process.exit(0); }
  fs.writeFileSync(entry, name + ': on ' + mp + ' type fuse.rclone (rw,nosuid,nodev)\\n'); spawn(process.execPath, [__filename, 'serve', ...a.slice(1)], { detached: true, stdio: 'ignore' }).unref(); process.exit(0);
}
if (OFF) { setInterval(() => { if (!fs.existsSync(entry)) process.exit(0); }, 100); return; }   // (read-only: it keeps nothing; what a person reads there is the real one's to show)
makes(); const word = (f, dirty) => fs.writeFileSync(path.join(meta, f), JSON.stringify({ Dirty: dirty }, null, '\\t')), waits = new Set(fs.readdirSync(meta).filter((f) => /"Dirty": true/.test(fs.readFileSync(path.join(meta, f), 'utf8')))), known = new Map(), seen = (f) => { const s = fs.statSync(path.join(mp, f)); return s.mtimeMs + '.' + s.size; };
for (const f of fs.readdirSync(mp)) known.set(f, seen(f));
let out = false; const put = (f) => new Promise((res) => { const body = fs.readFileSync(path.join(data, f)), [c, ...rest] = cmd.split(' '), pass = execFileSync(c, rest).toString().trim();
  const q = http.request(url + '/' + encodeURIComponent(f), { method: 'PUT', headers: { Authorization: 'Bearer ' + pass, 'Content-Length': body.length } }, (r) => { r.resume(); r.on('end', () => res(r.statusCode < 300)); }); q.on('error', () => res(false)); q.end(body); });
const get = (f, method = 'GET') => new Promise((res) => { const [c, ...rest] = cmd.split(' '), pass = execFileSync(c, rest).toString().trim(), q = http.request(url + '/' + encodeURIComponent(f), { method, headers: { Authorization: 'Bearer ' + pass, ...(method === 'GET' ? { Range: 'bytes=0-134217727' } : {}) } }, (r) => { const b = []; r.on('data', (d) => b.push(d)); r.on('error', () => res(null)); r.on('end', () => res(r.statusCode < 300 ? { size: Number(r.headers['content-length']), time: r.headers['last-modified'], body: Buffer.concat(b) } : null)); }); q.on('error', () => res(null)); q.end(); });
const TIME = process.env.RCLONE_CONFIG_VSDAV_VENDOR === 'rclone', marks = new Map(), markOf = (h) => h.size + (TIME ? ',' + h.time : ''), last = new Map(), opens = () => { try { return fs.readFileSync(path.join(HOME, 'opens'), 'utf8'); } catch { return ''; } };
setInterval(async () => { if (!fs.existsSync(entry)) process.exit(0); if (!ours || out) return; out = true;
  for (const f of fs.readdirSync(mp)) { const is = seen(f), was = last.get(f); last.set(f, is); if (known.get(f) !== is && was === is) { known.set(f, is); fs.copyFileSync(path.join(mp, f), path.join(data, f)); word(f, true); waits.add(f); } }   // (one that is still being written is not taken yet)
  for (const f of [...waits]) if (await put(f)) { const h = await get(f, 'HEAD'); if (h) marks.set(f, markOf(h)); waits.delete(f); word(f, false); }
  const f = opens(); if (f && known.has(f) && !waits.has(f) && known.get(f) === seen(f)) { const h = await get(f, 'HEAD'); if (h && (marks.has(f) ? marks.get(f) !== markOf(h) : h.size !== fs.statSync(path.join(mp, f)).size)) { const b = await get(f); if (b && known.get(f) === seen(f)) { fs.writeFileSync(path.join(mp, f), b.body); known.set(f, seen(f)); marks.set(f, markOf(b)); } } }
  out = false; }, 100);
`;

/** one half: the scenes over `real` (the program's file) or over the stand-in */
const half = async (title, real) => {
  console.log(`\n══ ${title} ══`); const tag = real ? 'real' : 'standin', say = (l) => console.log(`  (${l})`);
  /** a machine with the program on it, its link in this suite's hand (`shut`), and a folder of this hub's for it */
  const world = async (n, C = null) => {
    const k = machine({ dir: `${tag}-${n}-`, ...(C ? { C } : {}) }), bin = path.join(k.home, '.vibespace', 'bin'), tools = path.join(k.home, 'tools'); k.dir = path.join(ROOT, `${tag}-${n}-folder`); fs.mkdirSync(k.dir); k.shut = false;
    if (real) tool(bin, 'rclone', `export HTTPS_PROXY=http://127.0.0.1:${DEAD} HTTP_PROXY=http://127.0.0.1:${DEAD}; exec '${real}' "$@"`); else fs.writeFileSync(path.join(bin, 'rclone'), STANDS_IN, { mode: 0o755 });
    for (const t of ['curl', 'sleep', ...(real ? ['mount', 'umount', 'fusermount', 'fusermount3'] : [])]) tool(tools, t, `PATH=${SYS}; export PATH; exec ${t} "$@"`);
    if (!real) { tool(tools, 'mount', 'echo "/dev/root on / type ext4 (rw)"; cat "$HOME"/table/* 2>/dev/null; exit 0'); for (const t of ['umount', 'fusermount', 'fusermount3']) tool(tools, t, 'case "$1" in -u*) shift ;; esac; f="$HOME/table/$(printf %s "$1" | sha256sum | cut -d" " -f1)"; [ -e "$f" ] && rm -f "$f"'); }
    // the tunnel: a port of this machine that leads to the mount's own door; shut, every connection of it ends at once, as over a link that is gone
    const dm = await k.mm.hosts.deviceBounded('h1'), ports = new Map(); dm.reverseUnforward = async (p) => { const s = ports.get(p); ports.delete(p); if (s) { s.close(); for (const c of s.live) c.destroy(); } };
    dm.reverseForward = async ({ port = 0, connectLocal }) => { const old = ports.get(port); if (old) { old.to = connectLocal; return { port }; } const s = net.createServer((c) => { c.on('error', () => { }); if (k.shut) { c.destroy(); return; } const up = s.to(); s.live.add(c); up.on('error', () => c.destroy()); c.on('close', () => { s.live.delete(c); up.destroy(); }); up.on('close', () => c.destroy()); c.pipe(up).pipe(c); }); s.to = connectLocal; s.live = new Set(); await new Promise((r, no) => { s.once('error', no); s.listen(port, '127.0.0.1', r); }); ports.set(s.address().port, s); return { port: s.address().port }; };
    k.link = (up) => { k.shut = !up; k.online = up; if (!up) for (const s of ports.values()) for (const c of s.live) c.destroy(); }; k.closes = async () => { for (const p of [...ports.keys()]) await dm.reverseUnforward(p); };
    k.at = (name) => path.join(k.dir, name); k.here = (name) => { try { return sha(fs.readFileSync(k.at(name))); } catch { return null; } };
    k.table = async () => (await child(real ? 'mount' : 'cat "$1"/table/* 2>/dev/null; exit 0', [k.home])).out.toString().split('\n').filter((l) => l.includes(` on ${k.home}/`));
    /** the programs that run over a place there, by number and start time */
    k.programs = (place) => fs.readdirSync('/proc').filter((d) => /^\d+$/.test(d)).map((pid) => { try { const w = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); return w.includes(`${place}/cache`) ? { pid: Number(pid), id: idOf(pid) } : null; } catch { return null; } }).filter(Boolean);
    k.dirty = (r) => { const at = path.join(r.place, 'cache', 'vfsMeta'); let n = 0; const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/"Dirty": *true/.test(fs.readFileSync(p, 'utf8'))) n++; } }; try { walk(at); } catch { } return n; };
    /** the folders the program made for its settings: one, for as long as those are the same */
    k.folders = (r) => { try { return fs.readdirSync(path.join(r.place, 'cache', 'vfs')); } catch { return []; } };
    k.kill = async (r) => { const all = k.programs(r.place); endIds(all.map((x) => x.id)); await untilFact(() => !k.programs(r.place).length, 'the end of the killed program'); return all.length; };
    return k;
  };
  const comes = (k, name, want) => untilFact(() => k.here(name) === want, `${name} from there`, { mostMs: UP_MS, step: () => new Promise((r) => setTimeout(r, 50)) }).then(() => true, (e) => String(e.message));
  const text = (s) => Buffer.from(s, 'utf8'), k = await world('one'), leaks = [];
  /** ④ is asked while each program runs: where its pass stands */
  const looks = (r) => {
    const raw = k.minted, holds = (s) => raw.some((x) => s.includes(x)), at = [];
    for (const { pid } of k.programs(r.place)) for (const f of ['cmdline', 'environ']) { let s = null; try { s = fs.readFileSync(`/proc/${pid}/${f}`, 'latin1'); } catch { } if (s === null) at.push(`${f} of ${pid} could not be read`); else if (holds(s)) at.push(`the ${f} of its program`); }
    // (its program runs: a record may go between the list and the read)
    const there = (read, none) => { try { return read(); } catch (e) { if (e.code === 'ENOENT') return none; throw e; } };
    const mounts = [r.mountpoint], walk = (d) => { if (mounts.includes(d)) return; for (const e of there(() => fs.readdirSync(d, { withFileTypes: true }), [])) { const p = path.join(d, e.name); if (mounts.includes(p)) continue; if (e.isDirectory()) walk(p); else if (e.isFile() && p !== path.join(r.place, 'pass') && holds(there(() => fs.readFileSync(p, 'latin1'), ''))) at.push(path.relative(k.home, p)); } }; walk(k.home);
    if (k.words.some(holds)) at.push('a word the hub handed that machine'); if (heard.some(holds)) at.push('a line of the hub'); return at;
  };
  try {
    console.log('① MOUNTED, AND A FILE COMES IN');
    const first = await k.push({ folder: k.dir }).then((r) => r, (e) => ({ failed: String(e && e.message || e) })), r = k.rec();
    ok(!first.failed && !!r && !!r.place && r.method === 'rclone-webdav' && k.programs(r.place).length > 0 && (await k.table()).some((l) => l.startsWith('vsdav') && l.includes(` on ${r.mountpoint} `)), 'the product\'s own road mounts the folder there: its program runs over its own place, and that machine\'s table names it as ours', { first, table: await k.table() });
    if (first.failed) return;
    const a = text('saved with the link up\n'); const wrote = await saveThere(r.mountpoint, 'a.txt', a), came = await comes(k, 'a.txt', sha(a)); ok(wrote === 0 && came === true, 'a file saved there comes in here', { wrote, came }); leaks.push(looks(r));

    console.log('② THE LINK SHUT, THE PROGRAM KILLED, MOUNTED AGAIN');
    const still = await within(() => k.dirty(r) === 0, 'nothing waiting');   // the program asks once more for a file that it brought, and one cut off in that is one that failed
    await k.sweep(); const notes = text(`# notes\n${'a line of it, wörter und 文字\n'.repeat(900)}`), pic = crypto.randomBytes(700001), was = { pass: r.tokenId, raw: k.passes.get(r.tokenId), port: r.tunnelPort, place: r.place, folders: k.folders(r) };
    await child('ls "$1" >/dev/null', [r.mountpoint]); k.link(false); const saved = [await saveThere(r.mountpoint, 'notes.md', notes), await saveThere(r.mountpoint, 'pic.bin', pic)];
    await untilFact(() => k.dirty(r) >= 2, 'both files waiting there', { mostMs: 30000, step: () => new Promise((x) => setTimeout(x, 50)) }).catch(() => { }); const waiting = k.dirty(r), before = [k.here('notes.md'), k.here('pic.bin')], killed = await k.kill(r);
    ok(still === true && saved.join() === '0,0' && waiting === 2 && before.every((x) => x === null) && killed > 0, 'the scene: with the link away the program took both files and says that they wait; none came in; it was killed', { still, saved, waiting, before, killed });
    k.link(true); const asked = await k.mm.notUploaded(r.id), names = (k.rec().held || []).map(([n]) => n).sort(); ok(asked.files === 2 && asked.sure && J(names) === J(['notes.md', 'pic.bin']), 'the hub\'s own question reads the program\'s records: two wait, each by its name', { asked, names });
    const again = await k.again(r.id), up = [await comes(k, 'notes.md', sha(notes)), await comes(k, 'pic.bin', sha(pic))];
    ok(up.every((x) => x === true) && again.takenUp === 2, 'mounted again, both come in byte for byte, and the press says how many it takes up', { again, up });
    const now = k.rec(); ok(now.id === r.id && now.tokenId !== was.pass && k.passes.size === 1 && !k.tokens.resolve(was.raw) && now.tunnelPort === was.port && now.place === was.place && J(k.folders(now)) === J(was.folders) && was.folders.length === 1, 'a fresh pass, the old one dead; the same place, the same port, and the program opened the very folder it had', { was: { ...was, raw: undefined }, now: { port: now.tunnelPort, folders: k.folders(now) } });
    const b = text('saved behind it\n'), later = [await saveThere(now.mountpoint, 'b.txt', b), await comes(k, 'b.txt', sha(b)), await readThere(now.mountpoint, 'pic.bin') === sha(pic)]; ok(J(later) === J([0, true, true]), 'the mount serves on: a later file comes in, and what came in is read there', later); leaks.push(looks(now));

    console.log('③ CHANGED HERE MEANWHILE');
    await untilFact(() => k.dirty(now) === 0, 'nothing waiting', { mostMs: 30000 }).catch(() => { }); await k.sweep(); const there = text('three words from the road\n'), mine = text(`two days of work here\n${'and more of it\n'.repeat(50)}`);
    await child('ls "$1" >/dev/null', [now.mountpoint]); k.link(false); const s3 = await saveThere(now.mountpoint, 'notes.md', there); await untilFact(() => k.dirty(now) >= 1, 'the file waiting there', { mostMs: 30000, step: () => new Promise((x) => setTimeout(x, 50)) }).catch(() => { }); const w3 = k.dirty(now), k3 = await k.kill(now);
    await new Promise((x) => setTimeout(x, 20)); fs.writeFileSync(k.at('notes.md'), mine); k.link(true); const again3 = await k.again(now.id), in3 = await comes(k, 'notes.md', sha(there)), kept = fs.readdirSync(k.dir).filter((n) => KEPT.test(n));
    ok(s3 === 0 && w3 === 1 && k3 > 0, 'the scene: one file waited there as the program was killed', { s3, w3, k3 });
    ok(in3 === true && kept.length === 1 && k.here(kept[0]) === sha(mine) && k.row().kept === 1, 'the one from there comes in, the one that was changed here lies beside it whole, and the row counts it', { in3, kept, again3, row: k.row() }); leaks.push(looks(k.rec()));

    console.log('③ DAILY WORK, THE LINK UP');
    const copies = () => fs.readdirSync(k.dir).filter((n) => KEPT.test(n)), v1 = text('b, changed here to another length\n'), v2 = text('b, changed here, and gone on with there\n'), v3 = text('b, changed here once more\n'), v4 = text('b, written there by somebody who did not look\n'), calm = await within(() => k.dirty(k.rec()) === 0, 'nothing waiting');
    await k.sweep(); fs.writeFileSync(k.at('b.txt'), v1); if (!real) fs.writeFileSync(path.join(k.home, 'opens'), 'b.txt'); let got = null; const point3 = k.rec().mountpoint;
    const read = await untilFact(() => got === sha(v1), 'the version from here, opened there', { mostMs: UP_MS, step: async () => { await new Promise((x) => setTimeout(x, 300)); got = await readThere(point3, 'b.txt'); } }).then(() => true, (e) => String(e.message)); fs.rmSync(path.join(k.home, 'opens'), { force: true });
    const w4 = [await saveThere(point3, 'b.txt', v2), await comes(k, 'b.txt', sha(v2))]; ok(calm === true && read === true && J(w4) === J([0, true]) && copies().length === 1, 'changed here, opened there, saved there on top of it: it comes in, and nothing is put aside', { calm, read, w4, copies: copies() });
    const calm2 = await within(() => k.dirty(k.rec()) === 0, 'nothing waiting'); await k.sweep(); fs.writeFileSync(k.at('b.txt'), v3); const w5b = [await saveThere(point3, 'b.txt', v4), await comes(k, 'b.txt', sha(v4))], two = copies().filter((n) => n.startsWith('b '));
    ok(calm2 === true && J(w5b) === J([0, true]) && two.length === 1 && k.here(two[0]) === sha(v3) && k.row().kept === 2, 'changed here, and saved there by somebody who never opened it: that one comes in, and the one from here lies beside it', { calm2, w5b, copies: copies(), row: k.row() });

    console.log('③ A CHANGE HERE THAT KEEPS THE LENGTH');
    /** a file saved there and brought in, changed here to the same length, opened there till it is read new or `most` ms are over, then saved there on top of what was read */
    const sameLength = async (w, point, most) => {
      const s0 = text('one and the same\n'), s1 = text('one or the other\n'), s2 = text('gone on with, there, from what was read\n'), was = w.row().kept || 0, saved = [await saveThere(point, 'same.txt', s0), await comes(w, 'same.txt', sha(s0))], calm = await within(() => w.dirty(w.rec()) === 0, 'nothing waiting');
      await new Promise((x) => setTimeout(x, 1100)); await w.sweep(); fs.writeFileSync(w.at('same.txt'), s1); if (!real) fs.writeFileSync(path.join(w.home, 'opens'), 'same.txt'); let last = null; const t0 = Date.now();   // (a listing's time is told to the second)
      while (last !== sha(s1) && Date.now() - t0 < most) { await new Promise((x) => setTimeout(x, 300)); last = await readThere(point, 'same.txt'); }
      const after = Math.round((Date.now() - t0) / 100) / 10; fs.rmSync(path.join(w.home, 'opens'), { force: true }); const top = [await saveThere(point, 'same.txt', s2), await comes(w, 'same.txt', sha(s2))], kept = fs.readdirSync(w.dir).filter((n) => KEPT.test(n) && n.startsWith('same '));
      return { good: s0.length === s1.length && calm === true && J([saved, top]) === J([[0, true], [0, true]]), read: last === sha(s1) ? 'the one from here' : last === sha(s0) ? 'the one that was saved there' : last, after, kept: kept.map((n) => w.here(n) === sha(s1)), more: (w.row().kept || 0) - was };
    };
    const same7 = await sameLength(k, point3, UP_MS); say(`a file saved there and then changed here to the same length is read there, ${same7.after} s behind the change, as ${same7.read}`);
    ok(same7.good && same7.read === 'the one from here' && same7.kept.length === 0 && same7.more === 0, 'a file saved there and then changed here to the same length is read new there; saved there on top of it, nothing is put aside', same7);
    if (!real) { const MM = fs.readFileSync(path.join(REPO, 'src/machine-mounts.js'), 'utf8'), other = await world('kind', mutantCopies('push-place-real', REPO).load('src/machine-mounts.js', anchored(MM, 'VENDOR=rclone RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND=', 'VENDOR=other RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND=', 'the kind other'), 'kind-other').MachineMounts);
      await other.push({ folder: other.dir }); const red = await sameLength(other, other.rec().mountpoint, 1500); await other.end(other.rec().id); await other.closes(); ok(red.good && red.read === 'the one that was saved there' && J(red.kept) === '[true]' && red.more === 1, 'RED (the kind «other»): its own old copy is what is read there; saved there on top of that, the one from here is not lost, it lies beside it', red); }

    console.log('④ THE PASS');
    ok(leaks.length === 3 && leaks.every((x) => x.length === 0), 'over three starts of the program its pass stands in no command line, no environment, no word handed to that machine, no log and no file there but its own', leaks);
    const mode = fs.statSync(path.join(r.place, 'pass')).mode & 0o777; ok(mode === 0o600 && fs.readFileSync(path.join(r.place, 'pass'), 'utf8').trim() === k.passes.get(k.rec().tokenId), 'that one is closed to others and holds the pass of the last start alone', mode.toString(8));

    console.log('⑤ A MOUNT POINT THAT IS TAKEN');
    const o = await world('two'), other = path.join(ROOT, `${tag}-other`), point = path.join(o.home, 'mine'); for (const d of [other, point, path.join(o.home, 'own-cache')]) fs.mkdirSync(d); const c = text('a file of theirs\n'); fs.writeFileSync(path.join(real ? other : point, 'c.txt'), c);
    const theirs = await child('HOME="$3"; export HOME; cd / && exec "$4" mount ":local:$1" "$2" --daemon --cache-dir "$3/own-cache" --log-file "$3/own.log"', [other, point, o.home, path.join(o.home, '.vibespace', 'bin', 'rclone')]);
    const stood = (await o.table()).filter((l) => l.includes(` on ${point} `)); ok(theirs.code === 0 && stood.length === 1 && !stood[0].startsWith('vsdav') && await readThere(point, 'c.txt') === sha(c), 'the scene: somebody else\'s mount stands there and serves', { code: theirs.code, stood });
    /** a first mount there, twice: as it is, and with the table's word before the start held back, so that the program does start over what stands there */
    const tries = async (w, opts) => { const all = []; for (const late of [false, true]) { w.says = late ? (a) => (a[1] === PP.TAKEN ? 'free\n' : null) : null; all.push(await w.push(opts).then((x) => ({ ended: 'mounted', x }), (e) => ({ ended: 'refused', code: (e && e.code) || null, words: String(e && e.message || e).slice(0, 300) }))); } w.says = null; return all; };
    const refused = ([a, b]) => a.ended === 'refused' && a.code === 'push_point_taken' && b.ended === 'refused' && b.code === null && /^\[rclone-webdav\] rclone mount failed: /.test(b.words), told = ([, b]) => (b.words || b.ended).replace(/\n/g, ' ');
    const over = await tries(o, { folder: o.dir, mountpoint: point }), after = (await o.table()).filter((l) => l.includes(` on ${point} `)), places = path.join(o.home, '.vibespace/push'), stay = fs.existsSync(places) ? fs.readdirSync(places) : [];
    say(`the program, started over somebody else's mount: ${told(over)}`);
    ok(refused(over) && J(after) === J(stood) && await readThere(point, 'c.txt') === sha(c) && !o.rec() && stay.length === 0 && o.passes.size === 0, 'a first mount at their point is refused by name before a start, and behind one that ended well; theirs stands and serves, and nothing of ours is left', { over, after, stay });
    const now5 = k.rec(), second = path.join(ROOT, `${tag}-second`); fs.mkdirSync(second); const t0 = await k.table();
    const same = await tries(k, { folder: second, mountpoint: now5.mountpoint }), t1 = await k.table();
    say(`the program, started over a mount of its own kind: ${told(same)}`);
    const d = text('behind the second one\n'), w5 = await saveThere(now5.mountpoint, 'd.txt', d), into = await untilFact(() => (k.here('d.txt') === sha(d) ? 'the first folder' : fs.existsSync(path.join(second, 'd.txt')) ? 'the second folder' : null), 'd.txt', { mostMs: UP_MS, step: () => new Promise((x) => setTimeout(x, 50)) }).catch((e) => e.message);
    ok(refused(same) && J(t1) === J(t0) && w5 === 0 && into === 'the first folder' && k.programs(now5.place).length > 0 && k.mm._state.mounts.length === 1 && k.passes.size === 1, 'the same for another folder over a mount of ours: the one that stood there goes on as it was, what is saved there comes into its folder, and no record of the second is made', { same, before: t0, after: t1, w5, into, mounts: k.mm._state.mounts.length });

    const n2 = path.join(ROOT, `${path.basename(k.dir)} (2)`), e = text('read there, never written\n'); fs.mkdirSync(n2); fs.writeFileSync(path.join(n2, 'e.txt'), e); const ro = await k.push({ folder: n2, mode: 'ro' }).then(() => k.mm._state.mounts.at(-1), (x) => ({ failed: String((x && x.message) || x) }));
    const both = async () => { await k.sweep(); return k.mm.list().map((x) => x.remoteMounted !== false).join(); }, looks5 = [ro.failed || (await both())]; if (!ro.failed) { const again5 = await k.again(ro.id); looks5.push(again5.refused || (await both())); }
    const kept5 = !ro.failed && fs.existsSync(path.join(ro.place, 'cache', 'vfs')), read5 = !ro.failed && real ? await readThere(ro.mountpoint, 'e.txt') === sha(e) : !ro.failed, line5 = (await k.table()).map((l) => l.replace(ROOT, '…'));
    ok(ro.mountpoint === `${now5.mountpoint} (2)` && J(looks5) === J(['true,true', 'true,true']) && !kept5 && read5 && k.programs(now5.place).length > 0, 'a second folder, «X (2)» beside «X», read-only: it is mounted and mounted again, each time both stand by that machine\'s own table; it keeps no cache folder, and what lies here is read there', { looks5, kept5, read5, line5 });

    console.log('⑥ THE END');
    const ids = k.mm._state.mounts.map((x) => ({ id: x.id, place: x.place })).reverse(); await untilFact(() => ids.every((x) => k.dirty(x) === 0), 'nothing waiting', { mostMs: 30000 }).catch(() => { }); const ends = []; for (const x of ids) ends.push(await k.end(x.id).then(() => 'ended', (e) => String(e && e.message || e)));
    await untilFact(() => ids.every((x) => !k.programs(x.place).length), 'the end of its programs').catch(() => { }); const left = { ends, places: ids.map((x) => fs.existsSync(x.place)), table: await k.table() };
    ok(ends.every((x) => x === 'ended') && left.places.every((x) => !x) && left.table.length === 0, 'an Unmount with nothing waiting: the program ends, its place goes, and that machine\'s table has none of ours', left);
    await child(real ? 'fusermount3 -u "$1" || fusermount -u "$1"' : 'rm -f "$2"/table/*', [point, o.home]); await o.closes();
  } catch (e) { ok(false, `the scenes of this half ran to their end: ${String((e && e.stack) || e).slice(0, 900)}`); }
  finally { const stood = takeDown(); ok(stood.length === 0, 'no mount of this half still stands under the run\'s root', stood); try { endRootedProcesses(ROOT); } catch { } await k.closes().catch(() => { }); }
};

await half('THE SCENES PROVE THEMSELVES, OVER A STAND-IN FOR THE PROGRAM', null);
const file = process.env.VS_STEP0_RCLONE || '';
if (!file) console.log(`\n  ⊘ SKIP VS_STEP0_RCLONE is not handed (the coordinator's word): the scenes over rclone ${PIN} and a real mount are not run`);
else {
  const no = !SUMS[PIN] ? `a pin (${PIN}) that has no digest written here` : notTheProgram(file, SUMS[PIN]);
  if (no) ok(false, `VS_STEP0_RCLONE is handed but names ${no} (its value not printed; rclone ${PIN} is meant): refused by name, never started`);
  else if (!fs.existsSync('/dev/fuse')) ok(false, 'this machine has no /dev/fuse: the row has nothing to mount with');
  else await half(`THE SAME OVER rclone ${PIN} AND A REAL MOUNT`, path.resolve(file));
}
report();
