#!/usr/bin/env node
// test-mount-s3-proxy-sign — B-b8a3 unit 1 (lane bl-storage): DOES AN S3 STORAGE WORK BEHIND A PROXY THAT REWRITES A SIGNED HEADER, with the
// program the product installs and with the two it installed before? A CDN proxy rewrites Accept-Encoding; a V4 signature that holds the
// header then no longer matches (SignatureDoesNotMatch). Permanent keys can fall back to V2 signatures, temporary ones (a session token)
// cannot. The owner put the program's move off for this risk; this row MEASURED it (2026-12-22, on the loopback alone), and the owner then chose
// v1.76.1: since that move the pin is the program measured there as «the vendor's current one», and v1.69.3 is BEFORE. NOT MEASURED: a real proxy —
// the stand-in applies the vendor's published rule to every request (its module's head says it, and the second rule our own record names).
// THE FENCE (test-mount-silent-stream's form):
//   · a host program: a BOX ROW only, on the coordinator's word — the lane that wrote it ran none
//   · THE PROGRAMS only through three names: VS_STEP0_RCLONE (the product's pin), VS_STEP0_RCLONE_BEFORE (BEFORE below) and VS_STEP0_RCLONE_OLD
//     (OLD below). Not handed = a counted skip by name; no lookup, no PATH, nothing fetched. A value that names no file, and a file whose
//     SHA-256 is not the one written here for that version, are refused by name and NEVER STARTED (red; 主开发 r15106); so is, after its own
//     version call, a program that states another version than the one its name is for
//   · NO MOUNT: the program's list, read, small write and stat commands, each its own short process ended by its handle at RUN_MS
//   · NO VENDOR: the one remote is the product's own S3 row pointed at the stand-in on 127.0.0.1, by environment names (keys never in an
//     argument); HOME and the config file are this run's; a dead loopback proxy takes any request past the loopback; each program's own
//     sockets are read by its number and start time, at every request the stand-in gets and every SAMPLE_MS
// THE STAND-IN (scripts/lib/s3-sign-standin.mjs) checks the signature with its own code; section ① proves it against the vendor's published
// signatures before any program is looked at. JUDGED: the controls, the cause of every refusal, the tokens, the sockets — and OLD: for a program
// of the vendor's older S3 library an answer behind a real proxy is on record (2026-07-04; the version is not named there): with the product's
// flag everything answered, temporary keys too; without it reads failed while lists and writes passed. A stand-in under which OLD does not
// repeat it is wrong about the world. SAID, NOT JUDGED: which cells
// of the pin and of BEFORE answer behind the rewriting proxy — that is the measure, printed beside what docs/mounts.md's table says (that
// table is written from this one alone). THE KINDS OF STORAGE, one table a program: permanent keys signed by
// V4, permanent keys by V2 (the product's fallback, its second signing question: the forms A2, B2, C2 and F2), temporary keys. The first command
// of each cell is the product's own signing question, a listing.
// Run: node scripts/test-mount-s3-proxy-sign.mjs   (with the three names; alone it proves the stand-in and skips the rest by name)
import './scratch.mjs';   // FIRST (B-ba47)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { deadPort, endRootedProcesses, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { AE, REWRITTEN, notTheProgram, remotesOf, s3StandIn, signProofLegs, startOf } from './lib/s3-sign-standin.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const BEFORE = 'v1.69.3';   // the pin until 2026-12-22, and the copy a paired machine keeps (the product's pin has one spelling, src/rclone-pin.js)
const OLD = 'v1.65.2';   // on the vendor's older S3 library (go.mod of v1.67.0 still names it); the pin before BEFORE
/** the SHA-256 of each program's bytes (linux-amd64, out of the vendor's zip) BY ITS VERSION, as the coordinator wrote them on 2026-12-22 after
 *  checking the zips of v1.76.1 and v1.65.2 against the vendor's published lists; v1.69.3's is that of the copy kept for the box rows. A pin moved
 *  on with no line here is refused: a program without a sum is never started */
const SUMS = { 'v1.76.1': '61cf690cecc327eb3d9cfa0fcb2555f1a068c580ab59ae2bbd87f15ddd9c2192', 'v1.69.3': '265fd2524a0ae73683a524761219e683959259a3beeb8a30f07c04372a78c241', 'v1.65.2': '7fe429c45156ea6f3bcddd6aae4a91feaed7875db8de5aba39152c11d8bf1555' };
const RUN_MS = 20000, SAMPLE_MS = 25, SWITCH = '--s3-sign-accept-encoding=false';   // SWITCH: the pin's own, which the product hands it since 2026-12-22 (src/mount-argv.js s3SignArgs)
const NOT = 'SignatureDoesNotMatch', PROBE_READS = /SignatureDoesNotMatch/i;   // the word the product's own probe looks for in the program's output (src/mounts.js)

// OUR exit belt, registered before the scratch root's own removal: every program by its handle, then anything rooted in the root
const held = new Set();
let ROOT = null;
const cleanup = () => { for (const c of held) { try { c.kill('SIGKILL'); } catch { } } if (ROOT) { try { endRootedProcesses(ROOT); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

console.log('① the stand-in proves itself, with no program');
signProofLegs(ok);

console.log('② the programs handed');
const PIN = require(path.join(REPO, 'src/mounts.js')).MountManager.RCLONE_PIN;
const PROGRAMS = [];
for (const [id, name, want] of [['pin', 'VS_STEP0_RCLONE', PIN], ['before', 'VS_STEP0_RCLONE_BEFORE', BEFORE], ['old', 'VS_STEP0_RCLONE_OLD', OLD]]) {
  const file = process.env[name] || '';
  if (!file) { console.log(`  ⊘ SKIP ${name} is not handed (the coordinator's word): the cells of rclone ${want} are not run`); continue; }
  const other = notTheProgram(file, SUMS[want]);
  if (other) { ok(false, `${name} is handed but names ${other} (its value not printed; rclone ${want} is meant) — refused by name, never started`); continue; }
  console.log(`  (${name}: its bytes are those written here for rclone ${want})`);
  PROGRAMS.push({ id, name, want, file });
}
if (!PROGRAMS.length) report();
const OPENSSL = (spawnSync('sh', ['-c', 'command -v openssl'], { encoding: 'utf8' }).stdout || '').trim();
if (!OPENSSL) { console.log('  ⊘ SKIP no openssl here to make the stand-in\'s certificate pair: no cell run'); report(); }

ROOT = scratchDir('mount-s3-proxy-sign');
const HOME = path.join(ROOT, 'home'), CONF = path.join(ROOT, 'rclone.conf'), KEY = path.join(ROOT, 'k.pem'), CERT = path.join(ROOT, 'c.pem'), LOCAL = path.join(ROOT, 'written.txt');
fs.mkdirSync(HOME); fs.writeFileSync(CONF, '', { mode: 0o600 });
const HELD = 'read behind a proxy\n', WRITTEN = 'written behind a proxy\n', NAME = 'a.txt';
fs.writeFileSync(LOCAL, WRITTEN);
const DEAD = await deadPort();
const ENV = { HOME, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', RCLONE_CONFIG: CONF, HTTPS_PROXY: `http://127.0.0.1:${DEAD}`, HTTP_PROXY: `http://127.0.0.1:${DEAD}`, AWS_EC2_METADATA_DISABLED: 'true' };
const made = spawnSync(OPENSSL, ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-keyout', KEY, '-out', CERT, '-days', '2', '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'], { stdio: 'ignore', timeout: 30000, env: ENV, cwd: ROOT });
if (made.status !== 0 || !fs.existsSync(CERT) || !fs.existsSync(KEY)) { ok(false, `openssl made no certificate pair for the stand-in (${made.error ? made.error.code : `exit ${made.status}`}): no cell run`); report(); }
const PAIR = { cert: fs.readFileSync(CERT), pem: fs.readFileSync(KEY) };

/** one run of a program: held by its handle, ended at RUN_MS, its sockets read while it lives */
const near = new Set(), far = new Set();
let live = null;   // the program running now: the stand-in's requests ask for its sockets at the moment a connection surely stands
const look = () => { if (!live) return; const x = remotesOf(live.pid, live.start); live.near += x.near.length; for (const a of x.near) near.add(`${live.pid} ${a}`); for (const a of x.far) far.add(a); };
const run = (file, args, env = {}) => new Promise((resolve) => {
  const child = spawn(file, args, { cwd: ROOT, env: { ...ENV, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  const own = live = { pid: child.pid, start: child.pid ? startOf(child.pid) : null, near: 0 }; held.add(child);
  const out = [], err = []; let cut = false, bad = null;
  child.stdout.on('data', (d) => out.push(d)); child.stderr.on('data', (d) => err.push(d));
  const sampler = setInterval(look, SAMPLE_MS), timer = setTimeout(() => { cut = true; child.kill('SIGKILL'); }, RUN_MS);
  child.on('error', (e) => { bad = String((e && (e.code || e.message)) || e); });
  child.on('close', (code) => { clearInterval(sampler); clearTimeout(timer); held.delete(child); live = null; resolve({ code: cut || bad ? null : code, cut, bad, near: own.near, out: Buffer.concat(out).toString(), err: Buffer.concat(err).toString() }); });
});
const lastLine = (t) => (t.split('\n').map((l) => l.trim()).filter(Boolean).pop() || '(nothing said)').slice(0, 300);

const MA = require(path.join(REPO, 'src/mount-argv.js')), S3_ROW = require(path.join(REPO, 'src/mount-providers/index.js')).rowOf('s3');
for (const p of PROGRAMS) {
  const v = await run(p.file, ['version']);
  p.version = (/^rclone (v\S+)/m.exec(v.out) || [])[1] || '(no version said)';
  ok(p.version === p.want, `${p.name} hands rclone ${p.version}, by its own version call — ${p.want} is the one this name is for${v.bad || v.cut ? ` (${v.bad || 'ended at its bound'})` : ''}`);
  // the product's own S3 flags for THIS program: its builder, asked with the flags this program says it has (as the hub asks), at a start that may
  // have the newer switch (src/mounts.js _bareStart); `older` = at one that may not: its cache folders were not read
  const help = (await run(p.file, ['help', 'flags'])).out;
  p.has = (n) => new RegExp(`(^|\\s)--${n.replace(/[-]/g, '\\-')}(\\s|=|$)`, 'm').test(help);
  p.flags = MA.rcloneMountArgs({ row: S3_ROW, remote: 'VS:', mountpoint: path.join(ROOT, 'never-mounted'), cacheDir: path.join(ROOT, 'never-cached'), s3: true, bare: true, hasFlag: (n) => p.has(n) || p.has(`s3-${n}`) }).filter((a) => a.startsWith('--s3-'));
  ok(p.flags.includes('--s3-use-accept-encoding-gzip=false'), `${p.version}: the product hands it its S3 flag (its help text was read; the cells named «the product's flags» are so)`, p.flags);
  p.older = p.flags.filter((a) => a !== SWITCH);
  ok(p.flags.includes(SWITCH) === p.has('s3-sign-accept-encoding') && p.has('s3-sign-accept-encoding') === (p.id === 'pin'), `${p.version}: ${p.id === 'pin' ? 'it knows the newer switch and the product hands it over' : 'it does not know the newer switch and is not handed it'}`, p.flags);
  console.log(`  (the product's S3 flags for ${p.version}: ${p.flags.join(' ') || 'none'}; it ${p.has('s3-sign-accept-encoding') ? 'has' : 'does not have'} --s3-sign-accept-encoding)`);
}
const READY = PROGRAMS.filter((p) => p.version === p.want);
if (!READY.length) report();

// ── THE CELLS ──
const OPS = ['list', 'read', 'write', 'stat'], KINDS = ['temporary', 'permanent'];
const newKeys = (kind) => ({ id: 'STANDIN' + crypto.randomBytes(5).toString('hex').toUpperCase(), key: crypto.randomBytes(20).toString('hex'), token: kind === 'temporary' ? crypto.randomBytes(24).toString('hex') : '' });
const COMMAND = {
  list: (at) => ['lsf', at, '--max-depth', '1'],                 // the product's own probe asks this one
  read: (at) => ['cat', `${at}/${NAME}`],
  write: (at) => ['copyto', LOCAL, `${at}/w.txt`],
  stat: (at) => ['lsjson', '--stat', `${at}/${NAME}`],
};
const did = {
  list: (r) => r.out.split('\n').includes(NAME), read: (r) => r.out === HELD, write: (r, S) => !!S.objects.get('w.txt') && S.objects.get('w.txt').body.toString() === WRITTEN,
  stat: (r) => { try { return JSON.parse(r.out).Size === HELD.length; } catch { return false; } },
};
const ALL = [];   // every command of every cell, for the socket reader's own judgment (⑦)
/** four commands of one program, one key kind, against a stand-in of its own → [{op, answered, refused, formed, recs, …}]. REFUSED = the
 *  storage refused a request AND the program ended by itself with an error: one that hung or never started is no refusal, it is NOT FORMED */
async function cell(p, kind, { flags = p.flags, proxy = {}, otherKey = false, v2 = false }) {
  const keys = newKeys(kind), S = s3StandIn({ keys: otherKey ? { ...keys, key: crypto.randomBytes(20).toString('hex') } : keys, objects: { [NAME]: HELD }, proxy, onRequest: look });
  await S.listen(PAIR);
  const env = {}, at = S3_ROW.rclone({ endpoint: `https://127.0.0.1:${S.port}`, bucket: 'shelf', prefix: '', accessKey: keys.id, secretKeyEnc: keys.key, sessionTokenEnc: keys.token || null }, env, (k) => `RCLONE_CONFIG_VS_${k}`, 'VS', { _dec: (x) => x });
  if (v2) env.RCLONE_CONFIG_VS_V2_AUTH = 'true';   // as the product asks for V2 (src/mounts.js)
  const out = [];
  for (const op of OPS) {
    const from = S.rec.length, r = await run(p.file, [...COMMAND[op](at), '--config', CONF, '--ca-cert', CERT, '--retries', '1', '--low-level-retries', '1', '--timeout', '10s', '--contimeout', '5s', ...flags], env);
    const recs = S.rec.slice(from), answered = r.code === 0 && did[op](r, S), no = recs.filter((x) => x.code !== 'ok');
    const refused = !answered && no.length > 0 && !r.cut && !r.bad && r.code !== 0;
    out.push({ op, kind, by: p.id, form: v2 ? 'V2' : 'V4', answered, refused, formed: recs.length > 0 && recs.every((x) => x.status !== 501) && (answered || refused), recs, no, r });
  }
  ALL.push(...out);
  await S.close();
  return out;
}
const asked = (x) => `${x.kind} (${x.method}, ${x.query ? 'with a query' : 'no query'}) by ${x.form || 'no signature'}, ${AE} ${x.sent === null ? 'not sent' : `«${x.sent}»`}${x.came !== x.sent ? ` → «${x.came}»` : ''}, ${x.aeSigned ? 'SIGNED' : 'not signed'}: ${x.code}`;
const brief = (rows) => rows.map((x) => `${x.kind} ${x.op}: ${x.answered ? 'answered' : x.refused ? 'refused' : 'NOT FORMED'}`).join(' · ');
const detail = (rows) => rows.filter((x) => !x.formed || !x.answered).map((x) => `${x.kind} ${x.op}: rc ${x.r.code}${x.r.cut ? ' (ended at its bound)' : ''} «${lastLine(x.r.err)}» ${x.recs.map(asked).join(' | ')}`).join(' ‖ ');
const formed = (rows, what) => ok(rows.every((x) => x.formed), `${what}: every command reached the stand-in, asked only what it speaks, and was answered or refused by it`, detail(rows));
const both = async (p, o) => [...await cell(p, KINDS[0], o), ...await cell(p, KINDS[1], o)];
const signs = (reqs) => ['list', 'head', 'get', 'put'].map((k) => { const xs = reqs.filter((r) => r.kind === k); return `${k}: ${xs.length ? [...new Set(xs.map((r) => `${r.sent === null ? 'no such header' : `«${r.sent}»`} ${r.aeSigned ? 'signed' : 'not signed'}`))].join(' and ') : 'never asked'}`; }).join(' · ');

// THE ORDER (主开发 r15052): each program's cells behind the rewriting proxy first, the PIN's own four commands with TEMPORARY keys before
// anything else, and every row printed as it is measured — a row cut by its bound has already said what decides the move. The controls follow
const V2_ROAD = (p, id, claim = null, flags = p.flags, of = 'the product\'s flags') => ({ p, id, what: `${of}, signed by V2 (its fallback)`, o: { v2: true, flags }, kinds: ['permanent'], claim });   // V2 for permanent keys alone, as the product
const FORMS = READY.flatMap((p) => (p.id !== 'pin'
  ? [{ p, id: p.id === 'before' ? 'C' : 'F', what: 'the product\'s flags', o: {}, claim: p.id === 'before' ? 'refused' : 'answered' }, V2_ROAD(p, p.id === 'before' ? 'C2' : 'F2', p.id === 'before' ? 'answered' : null), { p, id: p.id === 'before' ? 'D' : 'G', what: 'without the product\'s flag', o: { flags: [] }, claim: null }]
  : [{ p, id: 'A', what: 'the product\'s flags, its newer switch among them', o: {}, claim: 'answered' }, V2_ROAD(p, 'A2'), { p, id: 'B', what: 'the product\'s flags without that switch (a start whose cache folders were not read)', o: { flags: p.older }, claim: 'refused' }, V2_ROAD(p, 'B2', 'answered', p.older, 'without that switch'), { p, id: 'E', what: 'that switch set to true', o: { flags: [...p.older, '--s3-sign-accept-encoding=true'] }, claim: null }]))
  .map((f) => ({ kinds: KINDS, ...f }));
/** the last column: what docs/mounts.md's table says. Under permanent keys a refused row has two halves — V4 refused (B, C), then V2 signatures (B2, C2) */
const claimed = (f, kind, all) => (f.claim === null ? '(says nothing)' : ['B', 'C'].includes(f.id) && kind === 'permanent' ? `says V4 refused, then V2 signatures: its V4 half ${f.claim === all ? 'AGREES' : `DIFFERS, measured ${all}`}, its V2 half is ${f.id}2` : f.claim === all ? `says ${f.claim}: AGREES` : `says ${f.claim}: DIFFERS, measured ${all}`);
const say = (x) => (x.answered ? 'answered' : x.refused ? `REFUSED at its ${x.no[0].kind}` : 'NOT FORMED');
const HEAD = `  | form | program | flags | keys | ${OPS.join(' | ')} | the product's probe reads ${NOT} in the program's words | docs/mounts.md |`;
const line = (f, kind, cells) => {
  const all = cells.every((x) => x.answered) ? 'answered' : cells.every((x) => x.refused) ? 'refused' : 'mixed', list = cells[0];
  return `  | ${f.id} | ${f.p.version} | ${f.what} | ${kind} | ${cells.map(say).join(' | ')} | ${list.answered ? '(it answered)' : !list.refused ? '(not formed)' : PROBE_READS.test(list.r.err) ? 'yes' : 'NO'} | ${claimed(f, kind, all)} |`;
};
const every = [], behind = [], table = [];
for (const p of READY) {
  console.log(`③ rclone ${p.version} behind the proxy that rewrites Accept-Encoding (said, not judged)`);
  console.log(HEAD);
  for (const f of FORMS.filter((x) => x.p === p)) {
    f.rows = [];
    for (const kind of f.kinds) {
      const cells = await cell(p, kind, { ...f.o, proxy: { rewrite: true } });
      f.rows.push(...cells); behind.push(...cells); table.push(line(f, kind, cells));
      console.log(table[table.length - 1]);
      for (const x of [...new Set(cells.flatMap((c) => c.recs).map(asked))]) console.log(`      ${f.id} ${kind}: ${x}`);
      for (const x of cells.filter((c) => !c.answered)) console.log(`      ${f.id} ${kind} ${x.op}, the program's last words: «${lastLine(x.r.err)}»`);
    }
    formed(f.rows, `${f.id} rclone ${p.version}, ${f.what}`);
  }

  console.log(`④ rclone ${p.version}: the controls, the proxy passing every header`);
  const pass = await both(p, {}), reqs = pass.flatMap((x) => x.recs);
  every.push(...pass);
  formed(pass, `${p.version}, headers untouched`);
  ok(pass.every((x) => x.answered && x.no.length === 0), `${p.version} THE POSITIVE CONTROL: headers untouched, both key kinds, list, read, small write and stat all answer, no request refused`, detail(pass));
  const wrong = await both(p, { otherKey: true });
  ok(wrong.every((x) => !x.answered && x.recs.length > 0 && x.recs.every((r) => r.code === NOT)), `${p.version} RED: a stand-in holding another key refuses every command (${NOT})`, brief(wrong));
  console.log(`  (what it signs, by request: ${signs(reqs)}; a write's body goes as ${[...new Set(reqs.filter((r) => r.kind === 'put').map((r) => r.bodyForm))].join(' and ') || '(none)'})`);

  // V2: the same two controls
  p.two = await cell(p, 'permanent', { v2: true }); every.push(...p.two);
  formed(p.two, `${p.version}, headers untouched, signed by V2`);
  ok(p.two.every((x) => x.answered && x.no.length === 0), `${p.version} V2, THE POSITIVE CONTROL: headers untouched, list, read, small write and stat all answer, no request refused`, detail(p.two));
  const wrong2 = await cell(p, 'permanent', { v2: true, otherKey: true });
  ok(wrong2.every((x) => !x.answered && x.recs.length > 0 && x.recs.every((r) => r.code === NOT)), `${p.version} V2, RED: a stand-in holding another key refuses every command (${NOT})`, brief(wrong2));

  if (p.id === 'before') {   // the flag's own effect: read in v1.69.3's code it moves an object's GET alone, and behind the proxy no GET is reached when the list or the stat before it is refused — C and D then read the same
    const bare = await cell(p, 'temporary', { flags: [] });
    formed(bare, `${p.version}, headers untouched, without the product's flag`);
    console.log(`  (what it signs WITHOUT the product's flag: ${signs(bare.flatMap((x) => x.recs))})`);
  }

  const token = pass.filter((x) => x.kind === 'temporary').flatMap((x) => x.recs), dropped = await cell(p, 'temporary', { proxy: { dropToken: true } });
  ok(token.length > 0 && token.every((r) => r.tokenCame && r.tokenSigned), `${p.version} temporary keys: the session token reached the stand-in and was signed, in each of ${token.length} requests`);
  ok(reqs.filter((r) => !token.includes(r)).every((r) => !r.tokenCame), `${p.version} permanent keys: no session token was sent`);
  ok(dropped.every((x) => !x.answered && x.recs.length > 0 && x.recs.every((r) => r.code === 'InvalidToken')), `${p.version} RED: the token taken off on its way, every command is refused for it`, brief(dropped));
}

console.log('⑤ what the rewriting proxy did, judged');
const crossed = ALL.filter((x) => x.recs.some((r) => r.form !== x.form));
ok(crossed.length === 0, `every request of every cell was signed by the form its cell names (V4, or V2 where it says so)`, brief(crossed));
const reqs = behind.filter((x) => x.form === 'V4').flatMap((x) => x.recs), refusals = reqs.filter((r) => r.code !== 'ok'), passed = reqs.filter((r) => r.code === 'ok');
const byV2 = behind.filter((x) => x.form === 'V2'), untouched = (x) => READY.find((p) => p.id === x.by).two.find((y) => y.op === x.op);
ok(byV2.every((x) => x.answered === untouched(x).answered), `V2 behind the rewriting proxy reads as V2 with headers untouched, in each of ${byV2.length} commands (its signature holds no ${AE})`, detail(byV2));
ok(refusals.length > 0, `THE SCENE: ${refusals.length} of ${reqs.length} requests signed by V4 were refused behind the rewriting proxy — with none, the stand-in proves nothing`);
ok(refusals.every((r) => r.code === NOT && r.aeSigned && r.headerAlone === true), `every refusal is ${NOT}, of a request that signed ${AE}; with that one header put back the same signature is right`, refusals.filter((r) => !(r.code === NOT && r.aeSigned && r.headerAlone === true)).slice(0, 3));
if (passed.length) ok(passed.every((r) => !r.aeSigned), `RED: every request that passed the rewriting proxy (${passed.length}) had left the header out of its signature`, passed.filter((r) => r.aeSigned).slice(0, 3));
else console.log('  (NO request of the programs handed passed the rewriting proxy: the control «a passed request had not signed the header» has nothing to judge here; ① holds it with no program)');
const A = FORMS.find((f) => f.id === 'A'), B = FORMS.find((f) => f.id === 'B'), E = FORMS.find((f) => f.id === 'E');
if (A && B && E && A.rows.every((x) => x.answered)) ok(B.rows.some((x) => x.refused) && E.rows.some((x) => x.refused), `RED for A: without the switch, and with it set to true, the pin is refused — the switch is what A rests on`, `${brief(B.rows)} ‖ ${brief(E.rows)}`);
else if (A && B && E) console.log('  (A did not answer every command: its controls, the switch left out or set to true, have nothing to prove)');

const F = FORMS.find((f) => f.id === 'F'), G = FORMS.find((f) => f.id === 'G'), of = (f, ...ops) => f.rows.filter((x) => ops.includes(x.op));
if (F && G) {
  ok(of(F, 'list', 'read', 'write').every((x) => x.answered), `THE ANSWER KNOWN FROM OUTSIDE: ${OLD} with the product's flag lists, reads and writes behind the rewriting proxy, temporary keys too`, brief(F.rows));
  ok(of(G, 'read').every((x) => x.refused) && of(G, 'list', 'write').every((x) => x.answered), `THE ANSWER KNOWN FROM OUTSIDE: ${OLD} without the flag is refused at its reads alone, its lists and writes pass`, brief(G.rows));
}

console.log(`⑥ THE TABLE whole, as measured (the stand-in's proxy puts «${REWRITTEN}» on every request; no real proxy is measured)`);
console.log(HEAD);
for (const x of table) console.log(x);

console.log('⑦ no address past the loopback');
const sent = ALL.filter((x) => x.recs.length > 0), blind = sent.filter((x) => !x.r.near), came = (xs) => xs.filter((x) => x.recs.length > 0).length;
ok(sent.length > 0 && blind.length === 0, `the reader saw a loopback socket of its own in each of the ${sent.length} commands that sent a request (${near.size} in all) — it is blind in none`, blind.map((x) => `${x.kind} ${x.op}`));
// its RED: a planted remote line, in ①. The address is never printed (a line of ours names no machine's), its port alone; TCP alone is read: a name asked over UDP is not seen — the remote is an address, so none has to be
ok(far.size === 0, `no program had a TCP socket past the loopback (${far.size ? `${far.size}, to port ${[...new Set([...far].map((a) => parseInt(a.split(':').pop(), 16)))].join(', ')}` : 'none'})`);
ok(came(every) === READY.length * OPS.length * (KINDS.length + 1) && came(behind) === FORMS.reduce((n, f) => n + f.kinds.length, 0) * OPS.length, `every cell reached the stand-in: ${came(every)} commands with headers untouched, ${came(behind)} behind the rewriting proxy`);

report();
