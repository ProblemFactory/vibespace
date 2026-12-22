#!/usr/bin/env node
// test-rclone-pin — 主开发 r10320 / r10322 (lane nl-mounts): THE INSTALL ROAD OF THE MOUNT PROGRAM MADE SAFE AT THE PRESENT PIN.
// (§1) ONE SPELLING of the pin — src/rclone-pin.js; the hub's manager and a paired machine's install read it; a census over src/
//      fails a second spelling (RED: a copy with the paired machine's old line planted back). The container image's own copy is read beside it.
// (§2) THE DIGESTS — every zip the two installers may ask has the vendor's published SHA-256 carried in the one place; any other has
//      none (refused by name).
// (§3) THE HUB's OWN INSTALL (src/mounts.js installRclone) against stand-in tools on the PATH (curl copies a fixture, unzip writes
//      where it is told; nothing reaches the network): a matching digest → the new program moved in by ONE RENAME (a new inode; a
//      descriptor held on the old copy — a running daemon's image — still reads the old bytes; no fresh folder left); a mismatch →
//      the old copy kept, byte for byte and inode for inode, the why said; no digest → nothing fetched; a host that is not the
//      vendor's → refused. REDS (copies): the rename replaced by a copy INTO the file; the digest check cut.
// (§4) A PAIRED MACHINE's INSTALL (the one place's machineInstallScript), run for real by sh with a PATH of its own, on EACH of its
//      three branches (unzip, busybox, python3): a match → one rename, the old image intact; a mismatch → exit 117, the old copy kept.
//      RED per branch: the release's script (its text, kept below) writes INTO the program file (the same inode, the held image torn).
// (§5) THE ROW's ONE LINE: nothing when all is well; a failed upgrade of the hub's own copy → every rclone row says which program
//      runs and why; a later success clears it.
// 主开发 r10398 (the full round's follow): (1) §5 the line is the INSTALL's own — a person's press of «Install rclone» that lands clears
//      it after a failed self-heal, a press that fails says its reason (RED: an install that does not clear it); (2) §2 a kind with no row
//      maps to nothing (32-bit ARM to arm-v7), §3 the hub and §4 a paired machine's REAL road refuse it by name, nothing fetched (RED: the
//      release's amd64 fallback); (3) §4 no tool to check the digest: its own words and exit (RED: read as a mismatch); (4) §3/§4 a dead
//      install's fresh folder swept, a live one's kept (REDs: the sweep cut); a mismatch on the device road is not fetched again over ssh.
// 主开发 r15229 (2): THE NEW PROGRAM IS ASKED ITS VERSION WHERE IT WAS UNPACKED — §3 the hub's own, §4 a paired machine's: one that does not run
//      there (or says another version, or does not answer) never takes the old copy's place, and the person reads a sentence, never an exit
//      number (REDs: the question cut in a copy of each installer ⇒ the working copy is gone). 主开发 r15586 / r15599: the roads to a paired machine say the
//      script's own last word whole (the device's stream, the ssh run), wait its whole time, and say a bound met as such; each with its RED. 主开发 r15567: a machine's question is bounded where the
//      machine has `timeout` and reads the version it says (REDs: the bound cut, the comparison cut); a first install says «it was not installed», never
//      that an old copy is kept, on both roads; no secret of the hub's environment reaches the program it asks (RED: a copy that hands the planted value on).
// Run: node scripts/test-rclone-pin.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const PIN = require(path.join(REPO, 'src/rclone-pin.js'));
const MM = require(path.join(REPO, 'src/mounts.js')).MountManager;
const MC = mutantCopies('rclone-pin', REPO);
const ROOT = scratchDir('rclone-pin');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const WHICH = new Map();   // each tool looked up once: a scene's folder needs a dozen of them
const which = (b) => { if (!WHICH.has(b)) WHICH.set(b, (spawnSync('sh', ['-c', `command -v ${b}`], { encoding: 'utf8' }).stdout || '').trim() || null); return WHICH.get(b); };
const until = async (fn, ms = 5000) => { const t0 = Date.now(); while (!fn() && Date.now() - t0 < ms) await new Promise((r) => setTimeout(r, 20)); return fn(); };

// ── §1 ONE SPELLING ──
console.log('§1 ONE spelling of the pin (src/rclone-pin.js)');
const SPELL = /rclone-v\d+\.\d+\.\d+|downloads\.rclone\.org\/v\d|RCLONE_PIN\s*=\s*['"`]v\d/;
const codeLines = (text) => text.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => !/^\s*(\/\/|\*|\/\*)/.test(l));
function spellings(files) {
  const out = [];
  for (const [rel, text] of files) for (const [n, l] of codeLines(text)) if (SPELL.test(l)) out.push(`${rel}:${n}`);
  return out;
}
const srcFiles = [];
(function walk(dir) { for (const e of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) { const rel = path.join(dir, e.name); if (e.isDirectory()) walk(rel); else if (e.name.endsWith('.js') && rel !== path.join('src', 'rclone-pin.js')) srcFiles.push([rel, fs.readFileSync(path.join(REPO, rel), 'utf8')]); } })('src');
const found = spellings(srcFiles);
ok(found.length === 0 && srcFiles.length > 100, `§1 no file of src/ but the one place spells the pin or a download of it (${srcFiles.length} files read): ${found.join(' · ') || 'none'}`);
const MMSRC = fs.readFileSync(path.join(REPO, 'src/machine-mounts.js'), 'utf8');
const planted = anchored(MMSRC, "const RCLONE_PIN_MOD = require('./rclone-pin.js');\n", "const RCLONE_PIN_MOD = require('./rclone-pin.js');\nconst RCLONE_PIN = 'v1.69.3';\n", 'the paired machine\'s pin line');
ok(spellings([['src/machine-mounts.js (a copy)', planted]]).length === 1, '§1 RED: the paired machine\'s own pin line planted back in a copy ⇒ the census names it');
ok(MM.RCLONE_PIN === PIN.VERSION && /static RCLONE_PIN = RCLONE_PIN_MOD\.VERSION;/.test(fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8')) && /machineInstallScript\(/.test(MMSRC),
  `§1 the hub's manager reads the one place (${MM.RCLONE_PIN}) and a paired machine's install builds its script there`);
// the channel door's table of commands was READ in one version's source: a pin moved on without it would judge a new program's commands by an old list
const DOOR = require(path.join(REPO, 'src/channel-api.js')).RCLONE_VERSION;
ok(DOOR === PIN.VERSION, `§1 the channel door's table of commands is the pin's own version (${DOOR})`);
// the container image's own copy (r15207): a file that cannot require the one place, so it is read here — the version, both digests, asked before the program is unpacked
const imageHolds = (text) => {
  const runs = text.split(/\n(?=[A-Z]+ )/).filter((b) => b.startsWith('RUN ') && b.includes('downloads.rclone.org')), run = runs.length === 1 ? runs[0] : '';
  const at = /downloads\.rclone\.org\/(v[\d.]+)\/rclone-(v[\d.]+)-linux-\$\{arch\}\.zip" -o (\S+)/.exec(run), sum = (a) => (new RegExp(`\\b${a}\\) sha=([0-9a-f]{64}) ;;`).exec(run) || [])[1], check = run.indexOf('| sha256sum -c -'), out = run.indexOf('unzip ');
  return !!at && at[1] === PIN.VERSION && at[2] === PIN.VERSION && ['amd64', 'arm64'].every((a) => !!sum(a) && sum(a) === PIN.SUMS[PIN.zipName('linux', a)]) && run.includes(`echo "\${sha}  ${at[3]}" | sha256sum -c -`) && check > 0 && out > check;
};
const IMAGE = fs.readFileSync(path.join(REPO, 'deploy/docker/Dockerfile'), 'utf8'), digest = PIN.SUMS[PIN.zipName('linux', 'amd64')];
ok(imageHolds(IMAGE), `§1 the container image installs the pin's own version by the pin's own digests, checked before it is unpacked`);
ok(!imageHolds(anchored(IMAGE, digest, digest.replace(/^./, (c) => (c === '0' ? '1' : '0')), 'the image\'s digest')) && !imageHolds(IMAGE.split(`rclone-${PIN.VERSION}-linux`).join('rclone-v1.69.3-linux')) && !imageHolds(anchored(IMAGE, '    && echo "${sha}  /tmp/rc.zip" | sha256sum -c - \\\n', '', 'the image\'s check')), '§1 RED: a digest with one character moved, another version\'s zip, or no check at all is named');

// ── §2 THE DIGESTS ──
console.log('§2 the vendor\'s digests, one per zip the installers may ask');
const asked = [...new Set([
  ...['x64', 'arm64', 'arm'].map((a) => PIN.zipName('linux', PIN.hubArch(a))), ...['x64', 'arm64'].map((a) => PIN.zipName('osx', PIN.hubArch(a))),
  ...['x86_64', 'aarch64', 'arm64'].map((m) => PIN.zipName('linux', PIN.machineArch(m))), ...['x86_64', 'arm64'].map((m) => PIN.zipName('osx', PIN.machineArch(m))),
])];
ok(asked.length === 5 && asked.every((n) => /^[0-9a-f]{64}$/.test(PIN.sumOf(n) || '')), `§2 every zip the hub and a paired machine may ask carries a digest: ${asked.join(' · ')}`);
ok(Object.keys(PIN.SUMS).length === 5 && Object.keys(PIN.SUMS).every((n) => n.startsWith(`rclone-${PIN.VERSION}-`)) && PIN.SUMS_SOURCE === `https://downloads.rclone.org/${PIN.VERSION}/SHA256SUMS`,
  `§2 the five digests are the pin's own (${PIN.VERSION}), read from the vendor's ${PIN.SUMS_SOURCE}`);
ok(PIN.sumOf(`rclone-${PIN.VERSION}-windows-amd64.zip`) === null && PIN.sumOf('__proto__') === null && PIN.sumOf('toString') === null, '§2 a file without a digest has none: refused by name');
// 主开发 r10398 (2): A KIND WITH NO ROW MAPS TO NOTHING (refused by name before any fetch); the 32-bit ARM names take the arm-v7 row
ok(PIN.machineArch('armv7l') === 'arm-v7' && PIN.machineArch('armv8l') === 'arm-v7' && /^[0-9a-f]{64}$/.test(PIN.sumOf(PIN.zipName('linux', PIN.machineArch('armv7l'))) || ''),
  '§2 r10398: a 32-bit ARM machine (armv7l, armv8l) takes the arm-v7 zip the table carries');
const UNKNOWN_M = ['riscv64', 'i686', 'armv6l', 'ppc64le', '__proto__', ''], UNKNOWN_H = ['ia32', 'riscv64', 'ppc64', 's390x', 'toString', ''];
const named = (ks) => ks.map((k) => k || '(empty)').join(' · ');
ok(UNKNOWN_M.every((k) => PIN.machineArch(k) === null) && UNKNOWN_H.every((k) => PIN.hubArch(k) === null),
  `§2 r10398: a kind with no row maps to nothing — a paired machine's ${named(UNKNOWN_M)}; the hub's ${named(UNKNOWN_H)}`);
const PIN_SRC = fs.readFileSync(path.join(REPO, 'src/rclone-pin.js'), 'utf8');
const FALLBACK = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, "const machineArch = (unameM) => ownRow(MACHINE_ARCH, String(unameM || '').trim());", "const machineArch = (unameM) => ownRow(MACHINE_ARCH, String(unameM || '').trim()) || 'amd64';", 'the machine map'), 'fallback'));
ok(FALLBACK.machineArch('riscv64') === 'amd64' && !UNKNOWN_M.every((k) => FALLBACK.machineArch(k) === null), '§2 RED: the release\'s amd64 fallback (a copy) ⇒ an unknown machine takes the amd64 zip — the leg above sees it');
const FALLBACKH = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, "const hubArch = (nodeArch) => ownRow(HUB_ARCH, String(nodeArch || ''));", "const hubArch = (nodeArch) => ownRow(HUB_ARCH, String(nodeArch || '')) || 'amd64';", 'the hub map'), 'fallback-hub'));   // r10520 (4): the hub map's twin red
ok(FALLBACKH.hubArch('ia32') === 'amd64' && !UNKNOWN_H.every((k) => FALLBACKH.hubArch(k) === null), '§2 RED (r10520): the amd64 fallback put back in the HUB\'s map (a copy) ⇒ an unknown hub takes the amd64 zip — the leg above sees it');
// r10520 (3): THE MACHINE's FETCH IS BOUNDED UNDER THE SWEEP's AGE — no live install's fresh folder is old enough to be swept
const fetchBound = (P) => { const m = P.machineInstallScript({ home: '/h', url: PIN.urlOf(PIN.zipName('linux', 'amd64')), want: 'a'.repeat(64) }).match(/curl [^;]*--max-time (\d+)/); return m ? Number(m[1]) : null; };
const FB = fetchBound(PIN);
ok(FB === PIN.MACHINE_FETCH_MAX_S && FB * 1000 + 60e3 < PIN.STALE_STAGE_MS, `§2 r10520: a paired machine's fetch is bounded (--max-time ${FB} s), a minute and more under the sweep's ${PIN.STALE_STAGE_MIN} min`);
const UNBOUND = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, 'curl -fsSL --max-time ${MACHINE_FETCH_MAX_S} -o r.zip', 'curl -fsSL -o r.zip', 'the fetch bound'), 'unbound'));   // stale-pins: kept (the copy restores the unbounded fetch, as the RED)
ok(fetchBound(UNBOUND) === null, '§2 RED (r10520): the fetch unbounded (a copy) ⇒ the leg above sees it');

// ── the stand-in tools and the fixture zip ──
const NEW_PROGRAM = `#!/bin/sh\necho "rclone ${PIN.VERSION} (the new copy)"\n`, OLD_PROGRAM = '#!/bin/sh\necho "rclone v1.65.2 (the old copy)"\n';
// r15229 (2): a new program that cannot run here (as a build too new for the system says it), one that says another version, one that never answers
const CANNOT = '#!/bin/sh\necho "this program needs a newer system" >&2\nexit 1\n', OTHER = '#!/bin/sh\necho "rclone v9.9.9 (the new copy)"\n', SILENT = '#!/bin/sh\nexec sleep 20\n';
function storedZip(name, data) {   // one entry, stored (no compression) — enough for python's zipfile and any unzip
  const nameB = Buffer.from(name), crc = zlib.crc32(data) >>> 0;
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameB.length, 26);
  const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(0x0314, 4); central.writeUInt16LE(20, 6); central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameB.length, 28); central.writeUInt32LE((0o100755 << 16) >>> 0, 38);
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10); eocd.writeUInt32LE(central.length + nameB.length, 12); eocd.writeUInt32LE(local.length + nameB.length + data.length, 16);
  return Buffer.concat([local, nameB, Buffer.from(data), central, nameB, eocd]);
}
const ZIP = path.join(ROOT, 'fixture.zip'), LOG = path.join(ROOT, 'calls.log');
fs.writeFileSync(ZIP, storedZip(PIN.zipEntry('linux', 'amd64'), Buffer.from(NEW_PROGRAM)));
const ZIP_SUM = sha(fs.readFileSync(ZIP));
const tool = (dir, name, body) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), `#!/bin/sh\n${body}\n`, { mode: 0o755 }); };
const CURL = 'echo "curl $*" >> "$FAKE_LOG"; out=""; while [ $# -gt 0 ]; do case "$1" in -o) out="$2"; shift 2;; *) shift;; esac; done; cp "$FAKE_ZIP" "$out"';
// the stand-in unzip writes the program where it is told (Info-ZIP unlinks first — the window with no program; a busybox or python one
// writes INTO the file): what is judged is WHERE an install puts it, beside the program or into it
const UNZIP = 'echo "unzip $*" >> "$FAKE_LOG"; d=""; while [ $# -gt 0 ]; do case "$1" in -d) d="$2"; shift 2;; *) shift;; esac; done; mkdir -p "$d"; printf "%s" "$FAKE_NEW" > "$d/rclone"';
const FAKE_ENV = { FAKE_ZIP: ZIP, FAKE_LOG: LOG, FAKE_NEW: NEW_PROGRAM };
const calls = () => { try { return fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean); } catch { return []; } };

// ── §3 THE HUB's OWN INSTALL ──
console.log('§3 the hub\'s own install: beside, proven, one rename');
const HUBBIN = path.join(ROOT, 'fakebin-hub');
tool(HUBBIN, 'curl', CURL); tool(HUBBIN, 'unzip', UNZIP);
const DEAD = '.rclone-new-dead', LIVE = '.rclone-new-live';   // r10398 (4): a dead install's fresh folder (20 min old) and a live one's (now)
const plantStages = (dir) => { for (const d of [DEAD, LIVE]) fs.mkdirSync(path.join(dir, d), { recursive: true }); const old = new Date(Date.now() - 20 * 60e3); fs.utimesSync(path.join(dir, DEAD), old, old); };
/** the program's file held before an install (a descriptor on it, its inode) → what stands there after; at a FIRST install there is none to hold */
function holdOf(file) {
  const fd = fs.existsSync(file) ? fs.openSync(file, 'r') : null, ino0 = fd === null ? null : fs.fstatSync(fd).ino;
  return () => {
    const buf = Buffer.alloc(64), n = fd === null ? 0 : fs.readSync(fd, buf, 0, 64, 0); if (fd !== null) fs.closeSync(fd);
    const stands = fs.existsSync(file);
    return { now: stands ? fs.readFileSync(file, 'utf8') : '', held: buf.subarray(0, n).toString(), renamed: stands && fs.statSync(file).ino !== ino0 };
  };
}
async function hubInstall(MMc, tag, { want, url = null, arch, plant = false, program = NEW_PROGRAM, askMs = PIN.STAGE_ASK_MS, first = false, env = {} }) {
  const dataDir = path.join(ROOT, `hub-${tag}`), binDir = path.join(dataDir, 'bin'), bin = path.join(binDir, 'rclone');
  fs.mkdirSync(binDir, { recursive: true }); if (!first) fs.writeFileSync(bin, OLD_PROGRAM, { mode: 0o755 });
  if (plant) plantStages(binDir);
  const held = holdOf(bin);
  const mm = new MMc({ dataDir, broadcast: () => { } }); mm.rcloneAvailable = async () => true;
  const name = PIN.zipName(PIN.osOf(process.platform === 'darwin'), PIN.hubArch(process.arch));
  const pin = { ...PIN, STAGE_ASK_MS: askMs, sumOf: (n) => (n === name ? want : null), ...(url ? { urlOf: () => url } : {}), ...(arch !== undefined ? { hubArch: () => arch } : {}) };
  fs.writeFileSync(LOG, '');
  const env0 = { PATH: process.env.PATH, ...Object.fromEntries([...Object.keys(FAKE_ENV), ...Object.keys(env)].map((k) => [k, process.env[k]])) };
  Object.assign(process.env, FAKE_ENV, env, { FAKE_NEW: program, PATH: `${HUBBIN}${path.delimiter}${process.env.PATH}` });
  let err = null;
  try { await mm.installRclone({ pin }); } catch (e) { err = String((e && e.message) || e); }
  finally { for (const [k, v] of Object.entries(env0)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  return { err, ...held(), left: fs.readdirSync(binDir).filter((x) => x.startsWith('.rclone-new-')), calls: calls() };
}
const say = (r) => JSON.stringify({ err: r.err && r.err.slice(0, 90), now: r.now.includes('new') ? 'new' : 'old', held: r.held.includes('old') ? 'old' : 'new', renamed: r.renamed, left: r.left.length, calls: r.calls.map((c) => c.split(' ')[0]) });
const A3 = await hubInstall(MM, 'match', { want: ZIP_SUM });
ok(A3.err === null && A3.now === NEW_PROGRAM && A3.held === OLD_PROGRAM && A3.renamed && A3.left.length === 0 && A3.calls.length === 2,
  `§3 a matching digest: the new program moved in by ONE rename (a new inode), a descriptor held on the old copy still reads the old bytes, no fresh folder left — ${say(A3)}`);
const B3 = await hubInstall(MM, 'mismatch', { want: 'f'.repeat(64) });
ok(/did not match the vendor's published digest/.test(B3.err || '') && B3.now === OLD_PROGRAM && !B3.renamed && B3.left.length === 0 && B3.calls.length === 1,
  `§3 a MISMATCH: the old copy kept byte for byte and inode for inode, nothing unpacked, the why said — ${say(B3)}`);
const C3 = await hubInstall(MM, 'nodigest', { want: null });
ok(/no published digest is carried/.test(C3.err || '') && C3.calls.length === 0 && C3.now === OLD_PROGRAM, `§3 NO DIGEST carried: nothing fetched, the old copy kept — ${say(C3)}`);
const D3 = await hubInstall(MM, 'foreign', { want: ZIP_SUM, url: 'https://downloads.example.test/rclone.zip' });
ok(/is not the vendor's download host/.test(D3.err || '') && D3.calls.length === 0 && D3.now === OLD_PROGRAM, `§3 a URL that is not the vendor's host: refused before any fetch — ${say(D3)}`);
const E3 = await hubInstall(MM, 'unknown-kind', { want: ZIP_SUM, arch: null });
ok(/this machine's kind «.*» has no download of the pinned program — nothing fetched/.test(E3.err || '') && E3.calls.length === 0 && E3.now === OLD_PROGRAM && !E3.renamed,
  `§3 r10398: the hub on a kind with no row — refused by name, nothing fetched, the old copy untouched — ${say(E3)}`);
const F3 = await hubInstall(MM, 'stale', { want: ZIP_SUM, plant: true });
ok(F3.err === null && F3.now === NEW_PROGRAM && F3.left.join() === LIVE,
  `§3 r10398: a dead install's fresh folder (older than ${PIN.STALE_STAGE_MIN} min) is swept at the next install, a live one's left alone — left ${JSON.stringify(F3.left)}`);
const MOUNTS_SRC = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
const G3 = await hubInstall(MM, 'cannot-run', { want: ZIP_SUM, program: CANNOT }), G3b = await hubInstall(MM, 'other-version', { want: ZIP_SUM, program: OTHER }), G3c = await hubInstall(MM, 'silent', { want: ZIP_SUM, program: SILENT, askMs: 1000 });
ok([G3, G3b, G3c].every((r) => r.now === OLD_PROGRAM && !r.renamed && r.left.length === 0) && G3.err === 'the new program does not run on this machine (it said: this program needs a newer system) — the old copy is kept' && G3b.err === `the new program says it is v9.9.9, not ${PIN.VERSION} — the old copy is kept` && G3c.err === 'the new program did not answer within 1 seconds — the old copy is kept',   // stale-pins: kept (the sentence's end is chosen at run time: `kept`)
  `§3 r15229: a new program that does not run here, says another version or never answers — the old copy kept inode for inode, a plain sentence — ${say(G3)} · ${G3.err} · ${G3b.err} · ${G3c.err}`);
const NOASK = require(MC.write('src/mounts.js', anchored(MOUNTS_SRC, '      if (not) throw new Error(`${not} — ', '      if (false) throw new Error(`${not} — ', 'the staged question'), 'noask')).MountManager;
const RG3 = await hubInstall(NOASK, 'red-noask', { want: ZIP_SUM, program: CANNOT });
ok(RG3.now === CANNOT, `§3 RED: the question cut (a copy) ⇒ a program that cannot run here stands where the working copy stood — ${JSON.stringify({ err: RG3.err, renamed: RG3.renamed })}`);
// r15567 (a): A FIRST INSTALL keeps nothing, and says so — every refusal of the hub's own road
const FIRST3 = { cannot: await hubInstall(MM, 'first-cannot', { want: ZIP_SUM, program: CANNOT, first: true }), mismatch: await hubInstall(MM, 'first-mismatch', { want: 'f'.repeat(64), first: true }), nodigest: await hubInstall(MM, 'first-nodigest', { want: null, first: true }), kind: await hubInstall(MM, 'first-kind', { want: ZIP_SUM, arch: null, first: true }) };
ok(Object.values(FIRST3).every((r) => / it was not installed$/.test(r.err || '') && !/old copy/.test(r.err) && r.now === '' && r.left.length === 0) && [B3, C3, E3].every((r) => / the old copy is kept$/.test(r.err)),
  `§3 r15567: a FIRST install refused (does not run, a mismatch, no digest, an unknown kind) says «it was not installed», nothing stands; with an old copy each says it is kept — ${Object.values(FIRST3).map((r) => r.err).join(' · ')}`);
// r15567 (g): NO SECRET OF THE HUB reaches the program it asks. The program says so when it meets the planted value (joined there: its own text, in the
// scene's environment too, does not hold it)
const PLANT = ['VIBESPACE', 'PLANTED', 'TOK' + 'EN'].join('_'), PLANTED = ['planted', 'value', '7f3a'].join('-');
const TELLS = `#!/bin/sh\nA=planted\nif env | grep -q -e "$A-value-7f3a"; then echo "the hub's planted value reached me" >&2; exit 1; fi\necho "rclone ${PIN.VERSION} (the new copy)"\n`;
const S3 = await hubInstall(MM, 'env', { want: ZIP_SUM, program: TELLS, env: { [PLANT]: PLANTED } });
// the RED goes by the one door the starter reads (the request's added names; a name of a secret's shape is refused there): the value under a plain name
const HANDSON = require(MC.write('src/mounts.js', anchored(MOUNTS_SRC, "env: serviceEnv(process.env), envAdd: { PATH: process.env.PATH || '' } });\n    if (r && r.timedOut) return `the new program", `env: serviceEnv(process.env), envAdd: { PATH: process.env.PATH || '', HANDED_ON: process.env.${PLANT} || '' } });\n    if (r && r.timedOut) return \`the new program`, 'the staged program\'s environment'), 'handson')).MountManager;
const RS3 = await hubInstall(HANDSON, 'red-env', { want: ZIP_SUM, program: TELLS, env: { [PLANT]: PLANTED } });
ok(S3.err === null && S3.now === TELLS && /it said: the hub's planted value reached me/.test(RS3.err || ''), `§3 r15567: the value planted in the hub's environment under a secret's name does not reach the program it asks; RED (a copy that hands it on under a plain name) ⇒ it does, and the leg sees it — ${JSON.stringify({ err: S3.err, red: RS3.err })}`);
const INPLACE = require(MC.write('src/mounts.js', anchored(MOUNTS_SRC, "await fs.promises.rename(path.join(stage, 'rclone'), path.join(binDir, 'rclone'));", "await fs.promises.copyFile(path.join(stage, 'rclone'), path.join(binDir, 'rclone'));", 'the swap by rename'), 'inplace')).MountManager;
const RA3 = await hubInstall(INPLACE, 'red-inplace', { want: ZIP_SUM });
ok(!RA3.renamed && RA3.held === NEW_PROGRAM, `§3 RED: a copy INTO the program file (in a copy of the manager) ⇒ the same inode, the held image rewritten — ${say(RA3)}`);
const NOCHECK = require(MC.write('src/mounts.js', anchored(MOUNTS_SRC, 'if (got !== want) throw new Error(', 'if (false) throw new Error(', 'the digest check'), 'nocheck')).MountManager;
const RB3 = await hubInstall(NOCHECK, 'red-nocheck', { want: 'f'.repeat(64) });
ok(RB3.err === null && RB3.now === NEW_PROGRAM, `§3 RED: the digest check cut (a copy) ⇒ an unproven download installed — ${say(RB3)}`);
const NOSWEEP = require(MC.write('src/mounts.js', anchored(MOUNTS_SRC, 'if (st && st.isDirectory() && Date.now() - st.mtimeMs > pin.STALE_STAGE_MS) await fs.promises.rm(', 'if (false) await fs.promises.rm(', 'the sweep'), 'nosweep')).MountManager;
const RC3 = await hubInstall(NOSWEEP, 'red-nosweep', { want: ZIP_SUM, plant: true });
ok(RC3.left.includes(DEAD), `§3 RED: the sweep cut (a copy) ⇒ the dead install's folder stays — left ${JSON.stringify(RC3.left)}`);

// ── §4 A PAIRED MACHINE's INSTALL, each branch ──
console.log('§4 a paired machine\'s install, each branch (unzip, busybox, python3)');
// the release's script (2.369.438, src/machine-mounts.js _ensureRclone) — kept here as the RED: it writes INTO the program file
const releaseScript = ({ home, url }) => `set -e; mkdir -p "${home}/.vibespace/bin"; cd "$(mktemp -d)"; curl -fsSL -o r.zip '${url}'; `   // stale-pins: kept (the release's script, kept as the RED)
  + `if command -v unzip >/dev/null 2>&1; then unzip -oj r.zip 'rclone-*/rclone' -d "${home}/.vibespace/bin"; `   // stale-pins: kept (the release's script, kept as the RED)
  + `elif command -v busybox >/dev/null 2>&1 && busybox unzip -h >/dev/null 2>&1; then busybox unzip -o r.zip && cp rclone-*/rclone "${home}/.vibespace/bin/"; `   // stale-pins: kept (the release's script, kept as the RED)
  + `elif command -v python3 >/dev/null 2>&1; then python3 -c "import zipfile,glob,shutil,os,stat; z=zipfile.ZipFile('r.zip'); z.extractall(); src=glob.glob('rclone-*/rclone')[0]; dst=os.path.expanduser('${home}/.vibespace/bin/rclone'); shutil.copy(src,dst); os.chmod(dst,0o755)"; `   // stale-pins: kept (the release's script, kept as the RED)
  + `else echo 'need unzip (or busybox/python3) on this machine — e.g. apt install unzip' >&2; exit 9; fi; `   // stale-pins: kept (the release's script, kept as the RED)
  + `chmod 755 "${home}/.vibespace/bin/rclone"; "${home}/.vibespace/bin/rclone" version >/dev/null 2>&1 && echo OK`;
const BASE_TOOLS = ['mkdir', 'mktemp', 'rm', 'cut', 'chmod', 'mv', 'cp', 'cat', 'sha256sum', 'uname', 'sync', 'find', 'sleep', 'timeout'];   // each a file: `true` is not here (a shell answers its own word for it, and a link to that word names itself)
const SH = which('sh');   // the shell by its own path: the script's PATH is the scene's alone
const BUSYBOX = 'if [ "$1" = unzip ] && [ "$2" = -h ]; then exit 0; fi; if [ "$1" = unzip ]; then shift; d="."; while [ $# -gt 0 ]; do case "$1" in -d) d="$2"; shift 2;; *) shift;; esac; done; '
  + `mkdir -p "$d/rclone-${PIN.VERSION}-linux-amd64"; printf "%s" "$FAKE_NEW" > "$d/rclone-${PIN.VERSION}-linux-amd64/rclone"; exit 0; fi; exit 1`;
const BINS = new Map();   // a scene's folder of tools, made once
const machineBin = (branch) => { if (!BINS.has(branch)) BINS.set(branch, makeBin(branch)); return BINS.get(branch); };
function makeBin(branch) {
  const dir = path.join(ROOT, `fakebin-${branch}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const t of BASE_TOOLS) { if ((branch === 'notool' && t === 'sha256sum') || ((branch === 'busybox' || branch === 'grace') && t === 'timeout')) continue; const real = which(t); if (real && !fs.existsSync(path.join(dir, t))) fs.symlinkSync(real, path.join(dir, t)); }
  tool(dir, 'curl', CURL); tool(dir, 'true', 'exit 0');
  if (branch === 'grace') tool(dir, 'timeout', 'if [ "$1" = -k ]; then shift 2; fi; if [ "$2" = true ]; then exit 0; fi; exit 125');   // uutils coreutils 0.0.17 to 0.2.2: 125 of a program that ended in the grace of -k
  if (!['busybox', 'python3', 'nounpack'].includes(branch)) tool(dir, 'unzip', UNZIP);   // nounpack (r15599): nothing to unpack with   // notool (r10398 (3)): no sha256sum, shasum or python3 on its PATH
  if (branch === 'busybox') tool(dir, 'busybox', BUSYBOX);   // and no `timeout` (r15567 (b)): the question asked without a bound
  if (branch === 'python3') { const py = which('python3'); if (!py) return null; if (!fs.existsSync(path.join(dir, 'python3'))) fs.symlinkSync(py, path.join(dir, 'python3')); }
  return dir;
}
function machineRun(branch, tag, script, { plant = false, program = NEW_PROGRAM, first = false, later = false } = {}) {   // later: not waited for here — a promise of the answer, and of the `ms` it took
  const bin = machineBin(branch);
  if (!bin) return null;
  const home = path.join(ROOT, `home-${tag}`), dst = path.join(home, '.vibespace', 'bin', 'rclone');
  fs.mkdirSync(path.dirname(dst), { recursive: true }); if (!first) fs.writeFileSync(dst, OLD_PROGRAM, { mode: 0o755 });
  if (plant) plantStages(path.dirname(dst));
  const held = holdOf(dst);
  fs.writeFileSync(LOG, '');
  const opts = { encoding: 'utf8', timeout: 20000, cwd: ROOT, env: { PATH: bin, HOME: home, TMPDIR: path.join(ROOT, 'tmp'), ...FAKE_ENV, FAKE_NEW: program } };
  const answer = (r) => ({ status: r.status, out: (r.stdout || '').trim(), err: (r.stderr || '').trim().slice(0, 200), ...held(), left: fs.readdirSync(path.dirname(dst)).filter((x) => x.startsWith('.rclone-new-')), calls: calls() });
  if (!later) return answer(spawnSync(SH, ['-c', script(home)], opts));
  return new Promise((done) => {
    const t0 = Date.now(), child = spawn(SH, ['-c', script(home)], { ...opts, stdio: ['ignore', 'pipe', 'pipe'] }), said = { stdout: '', stderr: '' };
    for (const k of ['stdout', 'stderr']) child[k].on('data', (b) => { said[k] += b; });
    child.on('close', (status) => done({ ...answer({ status, ...said }), ms: Date.now() - t0 }));
  });
}
fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true });
const URL0 = PIN.urlOf(PIN.zipName('linux', 'amd64'));
const sayM = (r) => JSON.stringify({ status: r.status, out: r.out, err: r.err.slice(0, 80), now: r.now.includes('new') ? 'new' : 'old', held: r.held.includes('old') ? 'old' : 'new', renamed: r.renamed, left: r.left.length });
for (const branch of ['unzip', 'busybox', 'python3']) {
  const M = machineRun(branch, `${branch}-match`, (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }));
  if (!M) { console.log(`  ⊘ SKIP §4 the ${branch} branch: no ${branch} on this machine to run it (a counted skip, never a pass)`); continue; }
  ok(M.status === 0 && M.out === 'OK' && M.now === NEW_PROGRAM && M.renamed && M.held === OLD_PROGRAM && M.left.length === 0,
    `§4 ${branch}: a matching digest — the new program moved in by ONE rename, the held old image intact, its fresh folder removed — ${sayM(M)}`);
  const X = machineRun(branch, `${branch}-mismatch`, (home) => PIN.machineInstallScript({ home, url: URL0, want: 'f'.repeat(64) }));
  ok(X.status === PIN.MISMATCH_EXIT && /did not match the vendor's published digest/.test(X.err) && X.now === OLD_PROGRAM && !X.renamed && X.left.length === 0,
    `§4 ${branch}: a MISMATCH — exit ${PIN.MISMATCH_EXIT}, the why on stderr, the old copy kept and nothing left — ${sayM(X)}`);
  const R = machineRun(branch, `${branch}-release`, (home) => releaseScript({ home, url: URL0 }));
  ok(R.status === 0 && R.now === NEW_PROGRAM && !R.renamed && R.held === NEW_PROGRAM,
    `§4 ${branch}: RED — the release's script writes INTO the program file (the same inode; a held image rewritten) — ${sayM(R)}`);
}

// r10398 (3): NO TOOL TO CHECK THE DIGEST — refused by its OWN words and exit, before anything is fetched; RED (a copy without the
// check, the 9601d3c92 form): the empty digest read as a MISMATCH — a person reads tampering
const NT = machineRun('notool', 'notool', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }));
ok(NT.status === PIN.NO_TOOL_EXIT && /no tool on this machine to check the download's SHA-256/.test(NT.err) && NT.calls.length === 0 && NT.now === OLD_PROGRAM && !NT.renamed && NT.left.length === 0,
  `§4 r10398: a machine with no sha256sum, shasum or python3 — exit ${PIN.NO_TOOL_EXIT}, its own words, nothing fetched, the old copy kept — ${sayM(NT)} · calls ${NT.calls.length}`);
const NOTOOLCHECK = require(MC.write('src/rclone-pin.js', anchored(anchored(PIN_SRC, /    \+ `if ! command -v sha256sum [^\n]*\n/, '', 'the tool check'), /    \+ `if \[ -z "\$H" \][^\n]*\n/, '', 'the empty digest'), 'notoolcheck'));
const RNT = machineRun('notool', 'notool-red', (home) => NOTOOLCHECK.machineInstallScript({ home, url: URL0, want: ZIP_SUM }));
ok(RNT.status === PIN.MISMATCH_EXIT && /did not match the vendor's published digest \(got \)/.test(RNT.err), `§4 RED: the check cut (a copy) ⇒ «did not match» with an empty digest, the wrong reason — ${sayM(RNT)}`);
// r10398 (4): a dead install's fresh folder on the machine (older than STALE_STAGE_MIN) is swept at the next install, a live one's kept
const SW = machineRun('unzip', 'stale', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { plant: true });
ok(SW.status === 0 && SW.out === 'OK' && SW.left.join() === LIVE, `§4 r10398: a dead install's fresh folder swept on the machine, a live one's left — left ${JSON.stringify(SW.left)}`);
const NOSWEEPM = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, "find \"${bin}\" -maxdepth 1 -type d -name '.rclone-new-*' -mmin +${STALE_STAGE_MIN} -exec rm -rf {} + 2>/dev/null || true; ", '', 'the machine sweep'), 'nosweepm'));
const RSW = machineRun('unzip', 'stale-red', (home) => NOSWEEPM.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { plant: true });
ok(RSW.left.includes(DEAD), `§4 RED: the sweep cut (a copy) ⇒ the dead install's folder stays — left ${JSON.stringify(RSW.left)}`);

// r15229 (2): a new program that does not run on that machine — its own exit and sentence, the old copy where it was; RED (a copy of the script
// without the question): the new program in its place, «OK» never said, the working copy gone
const NR = machineRun('unzip', 'cannot-run', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: CANNOT });
ok(NR.status === PIN.NO_RUN_EXIT && NR.err === 'the new program does not run on this machine — the old copy is kept' && NR.out === '' && NR.now === OLD_PROGRAM && !NR.renamed && NR.left.length === 0,
  `§4 r15229: a new program that does not run on the machine — exit ${PIN.NO_RUN_EXIT}, its sentence, the old copy kept inode for inode — ${sayM(NR)}`);
const NOASKM = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, /    \+ `R=0; \$B x\/rclone version [^\n]*\n/, '', 'the machine question'), 'noaskm'));
const RNR = machineRun('unzip', 'cannot-run-red', (home) => NOASKM.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: CANNOT });
ok(RNR.now === CANNOT && RNR.out === '', `§4 RED: the question cut (a copy) ⇒ the working copy is gone and the install fails after it — ${sayM(RNR)}`);

// r15567 (c): THE VERSION IT SAYS is read too; RED (a copy that reads the exit alone): a program of another version takes the place
const OV = machineRun('unzip', 'other-version', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: OTHER });
const NOWORD = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, '0) [ "$P $V" = "rclone ${VERSION}" ] || N="does not say it is ${VERSION}";;', '0) ;;', 'the version it says'), 'noword'));
const ROV = machineRun('unzip', 'other-version-red', (home) => NOWORD.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: OTHER });
ok(OV.status === PIN.NO_RUN_EXIT && OV.err === `the new program does not say it is ${PIN.VERSION} — the old copy is kept` && OV.now === OLD_PROGRAM && !OV.renamed && OV.left.length === 0 && ROV.now === OTHER,   // stale-pins: kept (the sentence's end is chosen at run time: $K)
  `§4 r15567: a new program that says another version — exit ${PIN.NO_RUN_EXIT}, its sentence, the old copy kept; RED (the comparison cut, in a copy) ⇒ it takes the place — ${sayM(OV)} · ${OV.err}`);
// r15567 (b): THE QUESTION IS BOUNDED where the machine has `timeout` (the busybox branch above has none and installs); RED: the bound cut ⇒ the
// script waits as long as the program does
if (which('timeout')) {
  const SLOW = SILENT.replace('exec sleep 20', 'exec sleep 2');   // longer than the bound of 1 s; the two legs wait side by side
  const NOBOUND = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, 'then B="$W ${askS}"; break; fi; done;', 'then break; fi; done;', 'the bound of the question'), 'nobound'));
  const [HG, RHG] = await Promise.all([[PIN, 'hangs', SILENT], [NOBOUND, 'hangs-red', SLOW]].map(([P, tag, program]) => machineRun('unzip', tag, (home) => P.machineInstallScript({ home, url: URL0, want: ZIP_SUM, askMs: 1000 }), { program, later: true })));
  ok(HG.status === PIN.NO_RUN_EXIT && HG.err === 'the new program did not answer within 1 seconds — the old copy is kept' && HG.now === OLD_PROGRAM && !HG.renamed && HG.left.length === 0 && !/did not answer/.test(RHG.err) && RHG.ms >= 2000,
    `§4 r15567: a new program that hangs — ended at the bound, its sentence, the old copy kept; RED (the bound cut, in a copy) ⇒ the script waits the program out (${RHG.ms} ms, ${RHG.err}) — ${sayM(HG)}`);
  // a program ENDED by a signal (for memory, by a person) is not one that took too long: its own words. The shell may say «Terminated» before them
  const ENDED = '#!/bin/sh\nkill -TERM $$\nsleep 5\n', EN = machineRun('unzip', 'ended', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: ENDED }), ENB = machineRun('busybox', 'ended-nobound', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: ENDED });
  const NOENDED = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, '137|143) N="was ended before it answered";; ', '', 'the words of a signal'), 'noended'));
  const RENB = machineRun('busybox', 'ended-red', (home) => NOENDED.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: ENDED });
  ok([EN, ENB].every((r) => r.status === PIN.NO_RUN_EXIT && /(?:^|\n)the new program was ended before it answered — the old copy is kept$/.test(r.err) && r.now === OLD_PROGRAM && !r.renamed && r.left.length === 0) && /does not run on this machine/.test(RENB.err), `§4 r15586: a new program ended by a signal, with the bound and without one — «was ended before it answered», never «did not answer within»; RED (its words cut, in a copy) ⇒ ${RENB.err} — ${sayM(EN)} · ${EN.err} · ${ENB.err}`);
} else console.log('  ⊘ SKIP §4 the question\'s bound: no timeout on this machine (a counted skip, never a pass)');
// uutils coreutils 0.0.17 to 0.2.2 say 125 of a program that ended in the grace of -k (主开发 r15599): the same sentence; RED (124 alone, in a copy) ⇒ «does not run on this machine», untrue
const GR = machineRun('grace', 'grace', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }));
const ONLY124 = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, '124|125) N=', '124) N=', 'the time-out\'s numbers'), 'only124'));
const RGR = machineRun('grace', 'grace-red', (home) => ONLY124.machineInstallScript({ home, url: URL0, want: ZIP_SUM }));
ok(GR.status === PIN.NO_RUN_EXIT && GR.err === 'the new program did not answer within 60 seconds — the old copy is kept' && GR.now === OLD_PROGRAM && GR.left.length === 0 && /does not run on this machine/.test(RGR.err),
  `§4 r15586's follow: a \`timeout\` that says 125 of a program it ended — «did not answer within»; RED (a copy) ⇒ ${RGR.err} — ${sayM(GR)}`);
// r15567 (a): A FIRST INSTALL on a machine keeps nothing, and says so; RED (the old sentence, in a copy)
const FIRST4 = { cannot: machineRun('unzip', 'first-cannot', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: CANNOT, first: true }), mismatch: machineRun('unzip', 'first-mismatch', (home) => PIN.machineInstallScript({ home, url: URL0, want: 'f'.repeat(64) }), { first: true }), notool: machineRun('notool', 'first-notool', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { first: true }), lands: machineRun('unzip', 'first-lands', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { first: true }) };
const KEPTONLY = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, 'K="it was not installed"; if [ -e', 'K="the old copy is kept"; if [ -e', 'the first install\'s words'), 'keptonly'));
const RF4 = machineRun('unzip', 'first-red', (home) => KEPTONLY.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: CANNOT, first: true });
ok([FIRST4.cannot, FIRST4.mismatch, FIRST4.notool].every((r) => / it was not installed$/.test(r.err) && !/old copy/.test(r.err) && r.now === '' && r.left.length === 0) && FIRST4.lands.out === 'OK' && FIRST4.lands.now === NEW_PROGRAM && /the old copy is kept$/.test(RF4.err) && RF4.now === '',
  `§4 r15567: a FIRST install refused on a machine (does not run, a mismatch, no digest tool) says «it was not installed»; one that lands says OK; RED (a copy) ⇒ «the old copy is kept» where there is none — ${[FIRST4.cannot, FIRST4.mismatch, FIRST4.notool].map((r) => r.err).join(' · ')}`);

// r10398 (2)(4): THE PAIRED MACHINE's ROAD (src/machine-mounts.js _ensureRclone, the REAL one on a stand-in host): a kind with no row
// fetches NOTHING; a 32-bit ARM machine asks the arm-v7 zip; a mismatch seen on the device road is not fetched again over ssh
const { MachineMounts } = require(path.join(REPO, 'src/machine-mounts.js'));
async function machineRoad(kind, { device = null, transport = 'ssh', Mod = MachineMounts, home = '/h', ssh = { stdout: '', stderr: '' } } = {}) {
  const runs = [], waits = {};
  const self = { _remoteHome: async () => home, _hasBin: async () => false,
    _run: async (_h, cmd, args = [], o = {}) => { runs.push([cmd, ...args].join(' ')); if (cmd === 'uname') return { stdout: `${kind}\n` }; waits.ssh = o.sshMs; return ssh; },
    hosts: { get: () => ({ transport }), dataPlaneOn: () => !!device, deviceBounded: async () => ({ runStream: async (_c, args, { onData, timeoutMs }) => { waits.device = timeoutMs; const { out, ...end } = device.run ? device.run(args) : device; onData(Buffer.from(out)); return end; } }) } };
  let err = null;
  try { await Mod.prototype._ensureRclone.call(self, 'h1', 'linux', { force: true }); } catch (e) { err = e; }
  return { err: err && String(err.message || err), code: err && err.code, scripts: runs.filter((r) => r.startsWith('sh -c ')), runs, waits };
}
const UK = await machineRoad('riscv64');
ok(UK.code === 'rclone_install_host_failed' && /this machine's kind «riscv64» has no download of the pinned program — nothing fetched/.test(UK.err || '') && UK.scripts.length === 0,
  `§4 r10398: a paired machine of a kind with no row (riscv64) — refused by name, no install script run, nothing fetched — ${JSON.stringify({ err: (UK.err || '').slice(0, 90), scripts: UK.scripts.length })}`);
const A7 = await machineRoad('armv7l');
ok(A7.scripts.length === 1 && A7.scripts[0].includes(PIN.zipName('linux', 'arm-v7')) && A7.scripts[0].includes(PIN.SUMS[PIN.zipName('linux', 'arm-v7')]), `§4 r10398: a 32-bit ARM machine (armv7l) asks the arm-v7 zip with its digest`);
const MX = await machineRoad('x86_64', { device: { code: PIN.MISMATCH_EXIT, out: "the download did not match the vendor's published digest (got abc) — the old copy is kept" } });
ok(MX.code === 'rclone_install_host_failed' && /did not match/.test(MX.err || '') && MX.scripts.length === 0, `§4 r10398: a mismatch seen on the device road is final — no second fetch over ssh (${MX.scripts.length} ssh runs)`);
const NRS = 'the new program does not run on this machine — the old copy is kept';
const NX = await machineRoad('x86_64', { device: { code: PIN.NO_RUN_EXIT, out: `${NRS}\n` } }), ND = await machineRoad('x86_64', { device: { code: PIN.NO_RUN_EXIT, out: `${NRS}\n` }, transport: 'dial' });
ok(NX.code === 'rclone_install_host_failed' && ND.code === 'rclone_install_device_failed' && NX.scripts.length === 0 && [NX, ND].every((r) => (r.err || '').includes(NRS) && !/exit \d/.test(r.err || '')), `§4 r15229: a program that does not run there is final on the device road (${NX.scripts.length} ssh runs), and the person reads the sentence, never an exit number — ${ND.err}`);
const SAYS = [`the new program did not answer within 60 seconds — the old copy is kept`, `the new program does not say it is ${PIN.VERSION} — it was not installed`, 'the new program was ended before it answered — the old copy is kept'];
const SR = []; for (const s of SAYS) SR.push(await machineRoad('x86_64', { device: { code: PIN.NO_RUN_EXIT, out: `${s}\n` } }));
ok(SR.every((r, i) => r.scripts.length === 0 && (r.err || '').includes(SAYS[i]) && !/exit \d/.test(r.err)), `§4 r15567: the script's three other last words about the new program are final on the device road too, said plainly — ${SR.map((r) => r.err).join(' · ')}`);
// 主开发 r15599: NOTHING TO UNPACK WITH is the script's own last word too — said by the script itself, then handed over the device's stream: final, plain.
// RED (its row cut, in a copy): an ssh machine fetches it all again, a dial machine reads the number
const withPin = (text, tag) => require(MC.write('src/machine-mounts.js', anchored(MMSRC, "const RCLONE_PIN_MOD = require('./rclone-pin.js');", `const RCLONE_PIN_MOD = require(${JSON.stringify(MC.write('src/rclone-pin.js', text, `${tag}-pin`))});`, 'the one place'), tag)).MachineMounts;
const NU = machineRun('nounpack', 'nounpack', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }));
const NO119 = withPin(anchored(PIN_SRC, /  \[NEED_UNZIP_EXIT, [^\n]*\n/, '', 'the verdict of 119'), 'no119');
const both = async (o) => [await machineRoad('x86_64', o), await machineRoad('x86_64', { ...o, transport: 'dial' })];
const NUR = await both({ device: { code: NU.status, out: `${NU.err}\n` } }), RNU = await both({ device: { code: NU.status, out: `${NU.err}\n` }, Mod: NO119 });
ok(NU.status === PIN.NEED_UNZIP_EXIT && /^need unzip \(or busybox\/python3\) on this machine/.test(NU.err) && NU.now === OLD_PROGRAM && NU.left.length === 0 && NUR.every((r) => r.scripts.length === 0 && (r.err || '').includes(NU.err) && !/exit \d/.test(r.err)) && RNU[0].scripts.length === 1 && /exit 119/.test(RNU[1].err || ''),
  `§4 r15599: a machine with nothing to unpack with — exit ${NU.status}, final on the device road (${NUR[0].scripts.length} ssh runs), the sentence alone: ${NUR[1].err}; RED (its row cut, in a copy) ⇒ asked again (${RNU[0].scripts.length}), «${RNU[1].err}»`);
// OK is a line of its own: a failure whose words hold those two letters is a failure. RED (the letters anywhere, in a copy): taken as landed
const BOOK = 'curl: BOOK not found', bookRoad = { device: { code: 22, out: `${BOOK}\n` }, ssh: { code: 22, stdout: '', stderr: BOOK } };
const LOOSE = require(MC.write('src/machine-mounts.js', anchored(MMSRC, 'landed = (s) => /^OK$/m.test(s);', "landed = (s) => s.includes('OK');", 'the word that it landed'), 'loose')).MachineMounts;
const LB = await both(bookRoad), RLB = await both({ ...bookRoad, Mod: LOOSE });
ok(LB.every((r) => (r.err || '').endsWith(BOOK)) && LB[0].scripts.length === 1 && /exit 22: curl/.test(LB[1].err) && RLB.every((r) => r.err === null), `§4 r15599: «${BOOK}» with a non-zero exit is a refusal on both roads — ${LB.map((r) => r.err).join(' · ')}; RED («OK» anywhere, in a copy) ⇒ taken as installed`);
// a stream that ends with NO exit code: at the hub's bound, or its link lost — a dial machine's person reads what happened. RED (the bound's words cut)
const NC = [await machineRoad('x86_64', { device: { out: '', error: 'run-stream timed out', timedOut: true }, transport: 'dial' }), await machineRoad('x86_64', { device: { out: '', error: 'device link lost' }, transport: 'dial' })];
const NOLATE = require(MC.write('src/machine-mounts.js', anchored(MMSRC, 'r.timedOut ? `did not finish within ${RCLONE_PIN_MOD.MACHINE_INSTALL_MAX_MS / 1000} seconds` : ', '', 'the bound\'s words'), 'nolate')).MachineMounts;
const RNC = await machineRoad('x86_64', { device: { out: '', error: 'run-stream timed out', timedOut: true }, transport: 'dial', Mod: NOLATE });
ok(/: did not finish within 480 seconds$/.test(NC[0].err || '') && /: device link lost$/.test(NC[1].err || '') && /run-stream timed out/.test(RNC.err || ''), `§4 r15599: a stream with no exit code on a dial machine — ${NC.map((r) => r.err).join(' · ')}; RED (a copy) ⇒ ${RNC.err}`);
// over ssh the child ended at the hub's bound, nothing on its stderr: the same words (the REAL _run, a stand-in ssh that never answers). RED: the command's start
const SSHBIN = path.join(ROOT, 'fakebin-ssh'); tool(SSHBIN, 'ssh', 'exec sleep 20');
const lateRun = (Mod) => Mod.prototype._run.call({ hosts: { get: () => ({ id: 'h1', name: 'm9', transport: 'ssh' }), dataPlaneOn: () => false, sshArgs: () => ['m9'], sshEnv: () => ({ PATH: `${SSHBIN}:${process.env.PATH}` }) } }, 'h1', 'sh', ['-c', 'true'], { sshMs: 300 });
const NOLATESSH = require(MC.write('src/machine-mounts.js', anchored(MMSRC, '(stderr || late || err.message)', '(stderr || err.message)', 'the ssh bound\'s words'), 'nolatessh')).MachineMounts;
const [LR, RLR] = await Promise.all([lateRun(MachineMounts), lateRun(NOLATESSH)]);
ok(LR.stderr === 'did not finish within 0.3 seconds' && LR.ended === 'no-code' && LR.code !== 0 && /^Command failed: ssh /.test(RLR.stderr), `§4 r15599: an ssh run ended at the hub's bound with nothing said — «${LR.stderr}»; RED (a copy) ⇒ «${RLR.stderr.slice(0, 40)}…»`);
// the question asked again IN ITS PLACE fails: said, never silence. RED (the words cut, in a copy)
const THERE = `#!/bin/sh\ncase "$0" in x/rclone) echo "rclone ${PIN.VERSION} (the new copy)";; *) exit 1;; esac\n`;
const IP = machineRun('unzip', 'in-place', (home) => PIN.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: THERE });
const MUTE = require(MC.write('src/rclone-pin.js', anchored(PIN_SRC, 'echo "the new program is in its place and did not answer there" >&2; ', '', 'the last question\'s words'), 'mute'));
const RIP = machineRun('unzip', 'in-place-red', (home) => MUTE.machineInstallScript({ home, url: URL0, want: ZIP_SUM }), { program: THERE });
ok(IP.status === 1 && IP.err === 'the new program is in its place and did not answer there' && IP.out === '' && IP.now === THERE && IP.left.length === 0 && RIP.err === '' && RIP.status === 1, `§4 r15599: the program that answered beside its place and not in it — «${IP.err}»; RED (a copy) ⇒ no word`);
// r15586's follow: THE DEVICE's STREAM CARRIES stdout ALONE (src/agentd/agentd.js startStreamChild) — the script really run by sh, only its stdout handed
// on: the fixture's zip is no published one, so the machine says «did not match». REDS (copies): the script's stderr left on its own ⇒ a bare exit
// number, and an ssh machine asked a second time; the ssh road's words handed on as they came ⇒ the shell's own line before the sentence
const roadHome = path.join(ROOT, 'home-road'), roadProg = path.join(roadHome, '.vibespace', 'bin', 'rclone');
fs.mkdirSync(path.dirname(roadProg), { recursive: true }); fs.writeFileSync(roadProg, OLD_PROGRAM, { mode: 0o755 });
const ranOnce = new Map(), byStdout = { run: (args) => { if (ranOnce.has(args[1])) return ranOnce.get(args[1]); /* the same script on both transports: run once */ const r = spawnSync(SH, args, { encoding: 'utf8', timeout: 20000, cwd: ROOT, env: { PATH: machineBin('unzip'), HOME: roadHome, TMPDIR: path.join(ROOT, 'tmp'), ...FAKE_ENV } }); ranOnce.set(args[1], { code: r.status, out: r.stdout || '' }); return ranOnce.get(args[1]); } };
const APART = require(MC.write('src/machine-mounts.js', anchored(MMSRC, 'const script = `exec 2>&1; ${install}`,', 'const script = install,', 'the device road\'s one stream'), 'apart')).MachineMounts;
const road2 = async (Mod) => [await machineRoad('x86_64', { device: byStdout, home: roadHome, Mod }), await machineRoad('x86_64', { device: byStdout, home: roadHome, transport: 'dial', Mod })];
const DS = await road2(MachineMounts), RDS = await road2(APART);
ok(DS.every((r) => /the download did not match the vendor's published digest \(got [0-9a-f]{64}\) — the old copy is kept/.test(r.err || '') && !/exit \d/.test(r.err) && r.scripts.length === 0) && fs.readFileSync(roadProg, 'utf8') === OLD_PROGRAM && RDS[0].scripts.length === 1 && /exit 117/.test(RDS[1].err || '') && !/did not match/.test(RDS[1].err),   // stale-pins: kept (the sentence's end is chosen at run time: $K)
  `§4 r15586's follow: the script's own refusal reaches the person over the device's stream (its stdout alone) — ${DS[1].err}; RED (its stderr apart, in a copy) ⇒ «${RDS[1].err}», and an ssh machine asked again (${RDS[0].scripts.length})`);
const NOISE = { code: PIN.NO_RUN_EXIT, stdout: '', stderr: 'Terminated\nthe new program was ended before it answered — the old copy is kept\n' };
const RAW = require(MC.write('src/machine-mounts.js', anchored(MMSRC, 'detail: RCLONE_PIN_MOD.machineVerdict(fetch.code, out) || out.slice(0, 200)', 'detail: out.slice(0, 200)', 'the ssh road\'s words'), 'raw')).MachineMounts;   // stale-pins: kept (the copy restores the raw words, as the RED)
const SH1 = await machineRoad('x86_64', { ssh: NOISE }), RSH1 = await machineRoad('x86_64', { ssh: NOISE, Mod: RAW }), SHK = await machineRoad('x86_64', { ssh: { stdout: 'OK\n', stderr: '' } });
ok(/the new program was ended before it answered — the old copy is kept$/.test(SH1.err || '') && !/Terminated/.test(SH1.err) && /Terminated/.test(RSH1.err || '') && SHK.err === null, `§4 r15586's follow: over ssh too the person reads the script's sentence alone — ${SH1.err}; RED (a copy) ⇒ ${JSON.stringify(RSH1.err)}`);
const NOWAIT = require(MC.write('src/machine-mounts.js', anchored(anchored(MMSRC, 'timeoutMs: RCLONE_PIN_MOD.MACHINE_INSTALL_MAX_MS, ', '', 'the stream\'s wait'), ', { sshMs: RCLONE_PIN_MOD.MACHINE_INSTALL_MAX_MS }', '', 'the ssh run\'s wait'), 'nowait')).MachineMounts;
const RW = await machineRoad('x86_64', { device: { code: 1, out: '' }, Mod: NOWAIT });
ok(RW.waits.ssh === undefined && RW.waits.device === undefined && SH1.waits.ssh === PIN.MACHINE_INSTALL_MAX_MS && DS[0].waits.device === PIN.MACHINE_INSTALL_MAX_MS && PIN.MACHINE_INSTALL_MAX_MS > PIN.MACHINE_FETCH_MAX_S * 1000 + 2 * (PIN.STAGE_ASK_MS + 5000) && PIN.MACHINE_INSTALL_MAX_MS < PIN.STALE_STAGE_MS, `§4 r15586's follow: both roads wait the script's own whole time (${PIN.MACHINE_INSTALL_MAX_MS / 1000} s: its fetch, its two questions, its unpack), under the sweep's age; RED (both cut, in a copy) ⇒ the roads' own short bounds`);
const CX = await machineRoad('x86_64', { device: { code: 8, out: 'curl: (8) Weird server reply' } });
const SX = await machineRoad('x86_64', { device: { code: PIN.MISMATCH_EXIT, out: 'some other program ended with this number' } });
ok(CX.scripts.length === 1 && SX.scripts.length === 1, `§4 r10520: the script's own verdict only — a curl failure with ITS 8 (${CX.scripts.length} ssh run) and the script's number without its sentence (${SX.scripts.length}) fall back to ssh as before; the exit numbers ${PIN.MISMATCH_EXIT} / ${PIN.NO_TOOL_EXIT} / ${PIN.NEED_UNZIP_EXIT} are no tool's`);
const OX = await machineRoad('x86_64', { device: { code: 1, out: 'the stream broke' } });
ok(OX.scripts.length === 1, `§4 CONTROL: a device road that failed for another reason still falls back to ssh as the release did (${OX.scripts.length} ssh run) — the leg above can see a second fetch`);

// ── §5 THE ROW's ONE LINE ──
console.log('§5 the row\'s one line: only when the pin could not be installed');
const NOTED = path.join(ROOT, 'hub-note');
fs.mkdirSync(path.join(NOTED, 'bin'), { recursive: true });
fs.writeFileSync(path.join(NOTED, 'bin', 'rclone'), '#!/bin/sh\necho "rclone v1.65.2"\n', { mode: 0o755 });   // the hub's own copy, an older one
const mmN = new MM({ dataDir: NOTED, broadcast: () => { } });
mmN._state.mounts.push({ id: 'od', name: 'od', type: 'onedrive', desired: 'unmounted' }, { id: 'wd', name: 'wd', type: 'webdav', desired: 'unmounted' });
const progs = () => mmN.list().map((r) => r.program);
ok(progs().length === 2 && progs().every((p) => p === null), '§5 all well: no row carries a program line');
mmN._installRcloneWork = async () => { throw new Error('download failed: curl: (6) Could not resolve host'); };   // the install's work stood in; its line is the install's own (r10398 (1))
mmN.maybeUpgradePinnedRclone();
await until(() => mmN._pinNote);
const p5 = progs();
ok(p5.every((p) => p && p.runs === 'v1.65.2' && p.pin === PIN.VERSION && /Could not resolve host/.test(p.why || '')), `§5 the upgrade of the hub's own older copy failed: every rclone row says which program runs and why — ${JSON.stringify(p5[0])}`);
mmN._installRcloneWork = async () => ({ version: PIN.VERSION, path: path.join(NOTED, 'bin', 'rclone') });
mmN.maybeUpgradePinnedRclone();
await until(() => mmN._pinNote === null);
ok(progs().every((p) => p === null), '§5 a later install that lands clears the line');
{
  // 主开发 r15350: the hub's own copy that gives no version when asked is kept — and the journal says so, where the hub was silent
  const dir = path.join(ROOT, 'hub-mute'), said = [], warn = console.warn; let installs = 0;
  fs.mkdirSync(path.join(dir, 'bin'), { recursive: true }); fs.writeFileSync(path.join(dir, 'bin', 'rclone'), '#!/bin/sh\nexit 3\n', { mode: 0o755 });
  const mm = new MM({ dataDir: dir, broadcast: () => { } }); mm.installRclone = async () => { installs++; return { version: PIN.VERSION }; };
  console.warn = (l) => { said.push(String(l)); };
  try { mm.maybeUpgradePinnedRclone(); await until(() => said.some((l) => /data\/bin\/rclone/.test(l))); } finally { console.warn = warn; }
  ok(installs === 0 && said.filter((l) => /data\/bin\/rclone did not say its version \(it failed: 3\) — it is kept/.test(l)).length === 1, `§5 r15350: a copy of the hub's own that gives no version is kept, and the journal says so once — ${JSON.stringify(said)}`);
}
// 主开发 r10398 (1): THE LINE IS TRUE AFTER A PERSON's OWN PRESS — the self-heal fails, the page's «Install rclone» (its route calls
// installRclone) lands: the line is gone; a press that fails says its reason on the same line. RED (a copy whose install does not
// clear the line): the rows go on saying the pin could not be installed after the press landed
async function pressScene(MMc) {
  const dir = path.join(ROOT, `hub-press-${Math.random().toString(36).slice(2, 8)}`);
  fs.mkdirSync(path.join(dir, 'bin'), { recursive: true });
  const mm = new MMc({ dataDir: dir, broadcast: () => { } });
  mm._state.mounts.push({ id: 'od', name: 'od', type: 'onedrive', desired: 'unmounted' });
  mm.rcloneAvailable = async () => false;   // no program anywhere: the self-heal's «missing» road
  mm._installRcloneWork = async () => { throw new Error('download failed: curl: (6) Could not resolve host'); };
  mm.maybeUpgradePinnedRclone();
  await until(() => mm._pinNote);
  const before = mm.list()[0].program;
  mm._installRcloneWork = async () => { throw new Error('unzip failed: the stand-in said no'); };
  await mm.installRclone().catch(() => { });   // a press that fails (no program stands yet): its own reason on the line
  const failed = mm.list()[0].program;
  mm._installRcloneWork = async () => ({ version: PIN.VERSION, path: path.join(dir, 'bin', 'rclone') });
  await mm.installRclone();   // the press that lands: POST /api/mounts/rclone/install → installRclone()
  const after = mm.list()[0].program;
  return { before, after, failed };
}
const PS = await pressScene(MM);
ok(PS.before && PS.before.runs === null && /Could not resolve host/.test(PS.before.why || '') && PS.after === null,
  `§5 r10398: the self-heal failed («No mount program»), the person's press of «Install rclone» landed — the line is gone (${JSON.stringify(PS.before)} → ${JSON.stringify(PS.after)})`);
ok(PS.failed && PS.failed.runs === null && PS.failed.pin === PIN.VERSION && /unzip failed/.test(PS.failed.why || ''), `§5 r10398: a press that fails says its own reason on the same line — ${JSON.stringify(PS.failed)}`);
const NOCLEAR = require(MC.write('src/mounts.js', anchored(MOUNTS_SRC, 'this._pinLanded = true; this._pinSay(null); return r;', 'this._pinLanded = true; return r;', 'the install clears the line'), 'noclear')).MountManager;
const RPS = await pressScene(NOCLEAR);
ok(RPS.after !== null, `§5 RED: an install that does not clear the line (a copy) ⇒ «No mount program» after the press landed — ${JSON.stringify(RPS.after)}`);
// r10520 (1): ONE INSTALL IN FLIGHT — the press during the self-heal JOINS it (two installs never side by side); A FAILED INSTALL NEVER
// WRITES OVER A PROGRAM THAT STANDS (a press landed, then a later install fails: the line stays cleared). REDS (copies): the join cut;
// the guard cut — «No mount program» over a program that stands
const joinScene = async (MMc) => {
  const dir = path.join(ROOT, `hub-join-${Math.random().toString(36).slice(2, 8)}`); fs.mkdirSync(path.join(dir, 'bin'), { recursive: true });
  const mm = new MMc({ dataDir: dir, broadcast: () => { } }); mm._state.mounts.push({ id: 'od', name: 'od', type: 'onedrive', desired: 'unmounted' });
  let rel; const held = new Promise((res, rej) => { rel = rej; }); held.catch(() => { }); let works = 0;
  mm._installRcloneWork = async () => { works++; return held; };
  const healed = mm.installRclone({ runs: null }).catch((e) => e);   // the boot's self-heal, held in its fetch
  const pressed = mm.installRclone().catch((e) => e);   // a person's press meanwhile
  await new Promise((r) => setTimeout(r, 20));
  rel(new Error('download failed: curl: (28) Operation timed out'));
  const [a, b] = await Promise.all([healed, pressed]);
  return { works, same: a === b, line: mm.list()[0].program };
};
const standScene = async (MMc) => {
  const dir = path.join(ROOT, `hub-stand-${Math.random().toString(36).slice(2, 8)}`); fs.mkdirSync(path.join(dir, 'bin'), { recursive: true });
  const mm = new MMc({ dataDir: dir, broadcast: () => { } }); mm._state.mounts.push({ id: 'od', name: 'od', type: 'onedrive', desired: 'unmounted' });
  mm._installRcloneWork = async () => ({ version: PIN.VERSION, path: path.join(dir, 'bin', 'rclone') });
  await mm.installRclone();   // the press lands
  mm._installRcloneWork = async () => { throw new Error('download failed: no space left on the disk'); };
  await mm.installRclone({ runs: null }).catch(() => { });   // a later install of its own fails (the self-heal's run, a second press)
  return mm.list()[0].program;
};
const J = await joinScene(MM), S = await standScene(MM);
ok(J.works === 1 && J.same, `§5 r10520: a press during the self-heal JOINS it — one install, one outcome for both callers (works ${J.works}, the same answer ${J.same})`);
ok(S === null, `§5 r10520: a press landed, then a later install failed — the line stays cleared over the program that stands (${JSON.stringify(S)})`);
const NOJOIN = require(MC.write('src/mounts.js', anchored(MOUNTS_SRC, '    if (this._installing) return this._installing;\n', '', 'the join'), 'nojoin')).MountManager;
const NOSTAND = require(MC.write('src/mounts.js', anchored(MOUNTS_SRC, 'catch (e) { if (!this._pinLanded) this._pinSay(', 'catch (e) { this._pinSay(', 'the guard'), 'nostand')).MountManager;   // stale-pins: kept (the copy restores the unguarded write, as the RED)
const RJ = await joinScene(NOJOIN), RS = await standScene(NOSTAND);
ok(RJ.works === 2, `§5 RED: the join cut (a copy) ⇒ two installs side by side (works ${RJ.works})`);
ok(RS && RS.runs === null, `§5 RED: the guard cut (a copy) ⇒ «No mount program» written over the program that stands (${JSON.stringify(RS)})`);
const WORDS = ["Its mount program is VibeSpace's own older copy {runs}: the pinned {pin} could not be installed — {why}", 'No mount program: the pinned {pin} could not be installed — {why}',
  'VibeSpace tries to install it again at its next start.', 'Press «Install rclone» on this page, or restart VibeSpace to try again.'];   // r10398 (4): the next step
const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8'), page = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8');
ok(WORDS.every((w) => zh.includes(JSON.stringify(w)) && ja.includes(JSON.stringify(w)) && page.includes(w.replace("'", "\\'"))), '§5 the line\'s sentences (the reason, and r10398\'s next step) are the page\'s and stand in zh and ja');

report();
