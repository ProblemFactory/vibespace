#!/usr/bin/env node
// RCLONE «OBSCURE» OFF ARGV (lane mount-password-off-argv, B-d752 — credential class). A storage mount's PASS-type
// credential (WebDAV / SFTP) is handed to rclone in its reversible "obscured" form. src/mounts.js used to produce it
// by shelling out `rclone obscure <plain>` — the password rode the child's ARGV, readable in /proc/<pid>/cmdline by
// every local user, on a SYNC exec that blocked the hub's loop. src/rclone-obscure.js now computes rclone's PUBLIC
// algorithm IN-PROCESS (AES-256-CTR under rclone's fixed key, a random 16-byte IV prefixed, base64url). THE LAW: a
// secret never rides argv; a public algorithm is computed in-process.
//   §1 PURE: reveal(obscure(p)) === p for a table; our reveal decrypts KNOWN rclone-produced samples; two obscurings
//      of one password differ (random IV) yet both reveal; a too-short token throws; the token is base64url.
//   §2 REAL BINARY (SKIP by name without rclone): `rclone reveal <ours>` === p, and reveal(`rclone obscure -` p) === p
//      for the table — equivalence proven by REVEAL (the IV differs, never by bytes); the rclone version printed.
//   §3 THE MANAGER WIRING: the real MountManager builds a webdav + sftp mount's rclone env — RCLONE_CONFIG_VS_PASS
//      reveals to the plaintext, is NOT the plaintext; no env value carries the cleartext; _obscure returns a string.
//   §4 CMDLINE CONTROL + MUTANT: building a PASS mount's rclone env invokes NO `rclone obscure` child (a runtime fake
//      rclone records its own /proc/self/cmdline). The pre-fix MUTANT (the sync `rclone obscure <plain>` restored)
//      puts the plaintext on that cmdline ⇒ RED.
//   §5 ONE PASS-PHRASE, ONE FORM (主开发 r15248 B (1)): the start value is made once for a pass-phrase at a connect, kept sealed beside it and
//      used at every later one — the program names its cache folder by this form among its settings; a changed pass-phrase gets another.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const ROOT = scratch('rclone-obscure');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const { obscure, reveal, newStart, startOf } = require(path.join(REPO, 'src/rclone-obscure.js'));

const TABLE = { empty: '', ascii: 'hunter2', specials: 'p@ss w0rd! "q" $V `t`', unicode: '密码🔐Ünïcøde-Ω',
  oneKB: Array.from({ length: 1024 }, (_, i) => String.fromCharCode(33 + (i % 94))).join('') };
// KNOWN tokens the REAL rclone produced (v1.60.1; rclone's obscure key is unchanged since v1.39) — our reveal must decrypt them.
const RCLONE_SAMPLES = [
  ['hunter2', '6nhs6YhzVX1GmSvacGLCc0lr8FzLrHs'],
  ['', 'dpSU2n2fP2ZjNQ0_FaSrVg'],
  ['密码🔐Ω', 'oi0cCeGEXz4qKVKV5-PMtxjvzWrlJygglun6eg'],
  ['a b c!$x', 'CzrItzHfWyrmDL05ZjuWAuiYLopeIKQd'],
];

// ── §1 PURE ───────────────────────────────────────────────────────────────────
{
  const badRt = Object.entries(TABLE).filter(([, p]) => reveal(obscure(p)) !== p).map(([n]) => n);
  ok(!badRt.length, `§1 reveal(obscure(p)) === p for every sample (${Object.keys(TABLE).length}: ${Object.keys(TABLE).join(', ')})`, badRt.join(', '));
  const badS = RCLONE_SAMPLES.filter(([p, t]) => reveal(t) !== p).map(([p]) => JSON.stringify(p));
  ok(!badS.length, `§1 our reveal decrypts ${RCLONE_SAMPLES.length} KNOWN rclone-produced samples (the real binary's obscure output)`, badS.join(', '));
  ok(obscure('x') !== obscure('x') && reveal(obscure('x')) === 'x', '§1 two obscurings of one password differ (a random IV prefix) yet both reveal');
  const tok = obscure('a longer sample value');
  ok(!/[+/=]/.test(tok), '§1 the token is base64url — no +, /, or = padding', tok);
  let threw = false; try { reveal('AAA'); } catch { threw = true; }
  ok(verdictOf(threw), '§1 a token too short to hold a 16-byte IV throws (never a silent empty reveal)');
}

// ── §2 REAL BINARY (SKIP by name without rclone) ──────────────────────────────
{
  let ver = null;
  try { ver = execFileSync('rclone', ['version'], { encoding: 'utf8', timeout: 10000 }).split('\n')[0]; } catch { }
  if (!ver) console.log('  SKIP §2 the real-binary leg — rclone is not on PATH');
  else {
    console.log(`  · §2 measured against ${ver}`);
    const rc = (a, inp) => execFileSync('rclone', a, { input: inp !== undefined ? Buffer.from(inp, 'utf8') : undefined, encoding: 'utf8', timeout: 10000 }).replace(/\n$/, '');
    const badR = Object.entries(TABLE).filter(([, p]) => rc(['reveal', '--', obscure(p)]) !== p).map(([n]) => n);
    ok(!badR.length, `§2 the real rclone reveals OUR obscure to the plaintext for every sample (${Object.keys(TABLE).length})`, badR.join(', '));
    const badO = Object.entries(TABLE).filter(([, p]) => reveal(rc(['obscure', '-'], p)) !== p).map(([n]) => n);
    ok(!badO.length, '§2 our reveal decrypts the real rclone\'s obscure for every sample (equivalence proven by REVEAL — the IV differs, never by bytes)', badO.join(', '));
  }
}

// ── §3 THE MANAGER WIRING (the real MountManager over webdav + sftp) ──────────
{
  const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
  const dd = path.join(ROOT, 'mgr'); fs.mkdirSync(dd, { recursive: true });
  const mm = new MountManager({ dataDir: dd });
  const SECRET = 'S3cr3t-' + Math.random().toString(36).slice(2);
  const passOf = (rec) => mm._rcloneFor(mm._get(mm.add(rec))).env.RCLONE_CONFIG_VS_PASS;
  const dav = passOf({ type: 'webdav', name: 'dav', url: 'https://dav.example/', vendor: 'nextcloud', user: 'u', pass: SECRET });
  const sftp = passOf({ type: 'sftp', name: 'sftp', sshHost: 'h', sshUser: 'u', sshPort: '22', pass: SECRET });
  ok(gateOf(dav) && reveal(dav) === SECRET && dav !== SECRET, '§3 webdav: RCLONE_CONFIG_VS_PASS is the obscured form (reveals to the secret, is not the plaintext)', JSON.stringify(dav));
  ok(gateOf(sftp) && reveal(sftp) === SECRET && sftp !== SECRET, '§3 sftp: RCLONE_CONFIG_VS_PASS is the obscured form (reveals to the secret, is not the plaintext)', JSON.stringify(sftp));
  ok(typeof mm._obscure('z') === 'string', '§3 _obscure returns a string synchronously (no exec, no Promise — nothing blocks the loop)');
  const env = mm._rcloneFor(mm._get(mm.add({ type: 'webdav', name: 'dav2', url: 'https://d/', user: 'u', pass: SECRET }))).env;
  const leak = Object.entries(env).filter(([, v]) => String(v).includes(SECRET)).map(([k]) => k);
  ok(!leak.length, '§3 no value in the built rclone env carries the plaintext secret (only its obscured form)', JSON.stringify(leak));
}

// ── §4 THE CMDLINE CONTROL + THE ARGV MUTANT ──────────────────────────────────
{
  const MC = mutantCopies('rclone-obscure', REPO);
  const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
  const cap = path.join(ROOT, 'cmdline-cap');
  // a runtime fake rclone: on ANY call it appends its own /proc/self/cmdline (exactly what another local user reads
  // from /proc/<pid>/cmdline) to $VS_CMDLINE_CAP, then prints a token so the caller does not error.
  const FAKE = '#!/bin/sh\ncat /proc/$$/cmdline >> "$VS_CMDLINE_CAP" 2>/dev/null; printf \'\\n\' >> "$VS_CMDLINE_CAP" 2>/dev/null; printf FAKE_TOKEN\n';  // /proc/$$ = THIS fake process (what another local user reads), not cat\'s
  const SENT = 'PLAINTEXT-SENTINEL-' + Math.random().toString(36).slice(2);
  const runPass = (MM, tag) => {
    const dd = path.join(ROOT, 'cap-' + tag); fs.mkdirSync(path.join(dd, 'bin'), { recursive: true });
    fs.writeFileSync(path.join(dd, 'bin', 'rclone'), FAKE, { mode: 0o755 }); fs.chmodSync(path.join(dd, 'bin', 'rclone'), 0o755);
    const mm = new MM({ dataDir: dd });
    const id = mm.add({ type: 'webdav', name: 'c', url: 'https://d/', user: 'u', pass: SENT });
    const saved = process.env.VS_CMDLINE_CAP; process.env.VS_CMDLINE_CAP = cap;
    try { mm._rcloneFor(mm._get(id)); } catch { /* a mutant's token is junk; the capture already happened */ }
    finally { if (saved === undefined) delete process.env.VS_CMDLINE_CAP; else process.env.VS_CMDLINE_CAP = saved; }
  };
  // FIXED tree: building the PASS mount's rclone env invokes NO `rclone obscure` child → the cap holds no obscure call
  fs.writeFileSync(cap, '');
  runPass(MountManager, 'fixed');
  const capFixed = fs.readFileSync(cap, 'utf8');
  ok(!capFixed.includes(SENT) && !capFixed.includes('obscure'),
    '§4 CMDLINE CONTROL: building a PASS mount\'s rclone env invokes no `rclone obscure` child — no /proc cmdline carries the plaintext', JSON.stringify(capFixed.slice(0, 120)));
  // the MUTANT: the pre-fix _obscure (the sync `rclone obscure <plain>` child) restored ⇒ the fake runs ⇒ its /proc cmdline carries the plaintext
  const src = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
  const NEW = '    return rcloneObscure(String(plain), this._passStart(rec, plain));';
  const OLD = "    return require('child_process').execFileSync(this.rcloneBin(), ['obscure', String(plain)], { encoding: 'utf-8', timeout: 5000 }).trim();";   // B-323e: src/mounts.js imports no execFileSync any more (it starts no synchronous child) — the plant brings its own
  ok(src.split(NEW).length === 2, '§4 the mutant anchor exists once (the in-process _obscure body)');
  const MUT = MC.load('src/mounts.js', editAnchor(src, NEW, OLD, "src/mounts.js"), 'argv-mutant').MountManager;
  fs.writeFileSync(cap, '');
  runPass(MUT, 'mutant');
  const capMut = fs.readFileSync(cap, 'utf8');
  ok(gateOf(capMut.includes(SENT)) && verdictOf(capMut.includes('obscure')),
    '§4 MUTANT: the pre-fix `rclone obscure <plain>` child puts the plaintext on its /proc cmdline ⇒ RED (the control catches it)', `sentinel on a cmdline: ${capMut.includes(SENT)}`);
}

// ── §5 ONE PASS-PHRASE, ONE FORM ──────────────────────────────────────────────
{
  const kept = newStart('one'), iv = startOf(kept, 'one'), torn = kept.slice(0, 40), moved = kept.slice(0, -2) + (kept.endsWith('AA') ? 'BB' : 'AA');
  ok(Buffer.isBuffer(iv) && iv.length === 16 && obscure('one', iv) === obscure('one', iv) && reveal(obscure('one', iv)) === 'one', '§5 with its kept start a pass-phrase has ONE form, and it reveals to it');
  ok(newStart('one') !== kept && !startOf(newStart('one'), 'one').equals(iv), '§5 the start is random: made again for the same pass-phrase it is another one (nothing of it can be worked out from the pass-phrase)');
  ok(startOf(kept, 'two') === null && [null, undefined, '', torn, moved, 'x'.repeat(64)].every((x) => startOf(x, 'one') === null), '§5 it is that pass-phrase\'s alone: another pass-phrase, nothing kept, a torn or a changed one ⇒ none');
  ok(obscure('one', Buffer.alloc(3)) !== obscure('one', Buffer.alloc(3)), '§5 a start of another length is no start: a new random one');

  // THE MANAGER: a connect of the real one, stopped where it builds the program's environment
  const connects = async (MM, tag) => {
    const dd = path.join(ROOT, 'steady-' + tag); fs.mkdirSync(dd, { recursive: true });
    const mgr = () => { const x = new MM({ dataDir: dd }); x._adoptable = async () => 0; x._ensureMountpointDir = async () => null; x._rcloneFlagsReady = async () => true; x.isMounted = () => false; return x; };
    const formAt = async (x, id) => { const real = x._rcloneFor; let env = null; x._rcloneFor = function (m) { ({ env } = real.call(this, m)); throw new Error('stopped here'); }; await x._mountInner(id).catch((e) => { if (e.message !== 'stopped here') throw e; }); x._rcloneFor = real; return env.RCLONE_CONFIG_VS_PASS; };
    return { dd, mgr, formAt };
  };
  const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
  const A = 'First-' + Math.random().toString(36).slice(2), B = 'Second-' + Math.random().toString(36).slice(2);
  const { dd, mgr, formAt } = await connects(MountManager, 'now'), mm = mgr();
  const dav = mm.add({ type: 'webdav', name: 'steady', url: 'https://d/', user: 'u', pass: A }), sf = mm.add({ type: 'sftp', name: 'steady-s', sshHost: 'h', sshUser: 'u', pass: A });
  const sub = mm.addChild(sf, { name: 'steady-sub', sshPath: '/data' });
  const before = mm._get(dav).passStart, d1 = await formAt(mm, dav), d2 = await formAt(mm, dav), s1 = await formAt(mm, sf), s2 = await formAt(mm, sf);
  ok(before === undefined && d1 === d2 && s1 === s2 && d1 !== s1 && reveal(d1) === A && reveal(s1) === A, '§5 two connects of one WebDAV storage hand the program the SAME form, two of an SFTP one too; two storages with one pass-phrase have two forms', JSON.stringify([d1 === d2, s1 === s2, d1 !== s1]));
  ok(mm._rcloneFor(mm._get(dav)).env.RCLONE_CONFIG_VS_PASS === d1, '§5 …and so do the checks beside the mount');
  const c1 = await formAt(mm, sub);
  ok(c1 === s1 && !mm._get(sub).passStart, '§5 a folder of that storage takes its parent\'s form, and keeps none of its own', String(c1 === s1));
  await mm._landing();
  const text = fs.readFileSync(path.join(dd, 'mounts.json'), 'utf8'), rec = JSON.parse(text).mounts.find((x) => x.id === dav), start = startOf(mm._dec(rec.passStart.sealed), A);
  ok(Object.keys(rec.passStart).join() === 'sealed' && !!start && ![A, d1, start.toString('base64url'), start.toString('hex'), start.toString('base64')].some((x) => text.includes(x)), '§5 on the disk the start is sealed: neither the pass-phrase, the form nor the start is in the store\'s text', Object.keys(rec.passStart).join());
  ok(![mm.list(), mm.config(dav), mm.exportBundle()].some((x) => JSON.stringify(x).includes('passStart')) && !mm.vaultRows().some((r) => /start/i.test(r.field)), '§5 no answer of the list, the edit page, the export or the vault\'s window names it');
  const again = mgr(), d3 = await formAt(again, dav);
  ok(d3 === d1, '§5 the hub started anew: the same form still');
  await again.update(dav, { pass: B });
  const d4 = await formAt(again, dav), d5 = await formAt(again, dav), ivOf = (f) => Buffer.from(f, 'base64url').subarray(0, 16).toString('hex');
  ok(reveal(d4) === B && d4 === d5 && ivOf(d4) !== ivOf(d1), '§5 a changed pass-phrase gets another start at its first connect, and keeps it', JSON.stringify([reveal(d4) === B, d4 === d5, ivOf(d4) !== ivOf(d1)]));
  again._get(dav).passStart = { sealed: 'not.a.seal' };
  const d6 = await formAt(again, dav), d7 = await formAt(again, dav);
  ok(reveal(d6) === B && d6 === d7 && d6 !== d5, '§5 a kept start that cannot be opened is none: another is made and kept');
  // RED: the connect without its first step — a new form each time, a new cache folder each time (the release until this unit)
  const src = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
  const OLDMM = mutantCopies('rclone-obscure-steady', REPO).load('src/mounts.js', editAnchor(src, '    this._keepPassStart(m);\n', '', 'src/mounts.js'), 'no-kept-start').MountManager;
  const R = await connects(OLDMM, 'red'), rm = R.mgr(), rid = rm.add({ type: 'webdav', name: 'steady', url: 'https://d/', user: 'u', pass: A });
  const r1 = await R.formAt(rm, rid), r2 = await R.formAt(rm, rid);
  ok(r1 !== r2 && reveal(r1) === A && reveal(r2) === A, '§5 RED (a copy whose connect does not keep the start): two connects of one storage hand the program two forms');
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
