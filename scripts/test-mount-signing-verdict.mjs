#!/usr/bin/env node
// test-mount-signing-verdict — the follow of B-b8a3 (lane bl-storage, 主开发 r15060): HOW AN S3 STORAGE's REQUESTS ARE SIGNED is one place's
// word, and the VERDICT behind it (V4 as it is, or V2 for a storage behind a proxy that rewrites a signed header) is ONE PROGRAM's. It was
// asked once and kept for good: a storage judged fine under rclone 1.65.2 was never asked again under 1.69.3, whose S3 library signs
// otherwise — so it failed with neither the fallback nor the sentence; and three of the six roads that run the program on such a storage
// forgot the flag, the V2 cell or both. In process: the real MountManager over its real S3 row, THE STARTER a stand-in that answers by a
// plan and records every ask (its argv, the V2 cell of its env). No program is started, no mount, no socket.
//   ① one place: every road's argv and env by the kind of storage — the start's question, the daemon, the access check, the read check, the
//      root probe, the agents' direct door — RED copies with one road's word cut
//   ② the verdict, the version that gave it and the address it was given at: asked at the mount's own start when the version or the address
//      differs or none is kept, never otherwise; two starts side by side ask once
//   ③ what does NOT change a kept verdict: no reply, a run past its bound, a refused access, other words, both forms refused, no version
//   ④ temporary keys (a child's: its parent's; a raw record's parameter) — the sentence, not a mounted folder whose files fail; V2 never tried
//   ⑤ a refused SIGNATURE is no denial: the access check under another program's verdict, the root probe — and IS one where this program's
//      own start had both forms refused at that address (round 408: an imported share whose key was changed), after a restart of the hub too
//   ⑥ the program's newer switch (the header left out of the signature: temporary keys pass such a proxy): given at a storage's first start and where
//      its cache folders were read, kept from then on; not read, at either of the two asks ⇒ the question AND the daemon stay in the last start's
//      form, said once; a verdict is one FORM's as it is one program's — RED copies of each word
// Run: node scripts/test-mount-signing-verdict.mjs
import './scratch.mjs';   // FIRST (B-ba47)
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const ROOT = scratchDir('mount-signing-verdict');
process.env.VIBESPACE_MOUNT_BASE = path.join(ROOT, 'mnt');   // before the first manager: no record's folder is under a home
const MOUNTS = require(path.join(REPO, 'src/mounts.js')), CARRY = require(path.join(REPO, 'src/vfs-cache-carry.js')), CS = require(path.join(REPO, 'src/server/child-starter.js'));
const MSRC = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
const MC = mutantCopies('mount-signing-verdict', REPO);
const FLAG = '--s3-use-accept-encoding-gzip=false', BARE = '--s3-sign-accept-encoding=false', V2 = 'RCLONE_CONFIG_VS_V2_AUTH';
const OLD = 'v1.65.2', NOW = 'v1.69.3';
const NOT = { code: 1, stderr: 'Failed to lsf: operation error S3: ListObjectsV2, https response error StatusCode: 403, api error SignatureDoesNotMatch: the signature we calculated does not match' };
const NOT_OLD = { code: 1, stderr: 'Failed to lsf: SignatureDoesNotMatch: the signature we calculated does not match\n\tstatus code: 403, request id: R1' };
const NO_ACCESS = { code: 1, stderr: 'Failed to lsf: AccessDenied: Access Denied\n\tstatus code: 403, request id: R1' };
const FINE = { code: 0, stdout: 'a.txt\n' };
const BUSY = { code: 1, stderr: 'Failed to lsf: operation error S3: ListObjects, https response error StatusCode: 503, api error SlowDown: Please reduce your request rate.' };
const NO_V2 = { code: 1, stderr: 'Failed to lsf: operation error S3: ListObjects, https response error StatusCode: 400, api error InvalidRequest: The authorization mechanism you have provided is not supported. Please use AWS4-HMAC-SHA256.' };

/** THE STARTER's stand-in: `plan.v4` / `plan.v2` answer a listing by the V2 cell of its env, `plan.version` the program's own word, `plan.bare` a V4
 *  listing that carries the newer switch, `plan.names` the storage's cache folders on this machine's disk (null: no answer; a function: by the
 *  number of the ask); every ask that reaches the storage is kept in `asks` ({what, v2, argv}) */
const plan = { version: NOW, v4: FINE, v2: FINE, help: '--use-accept-encoding-gzip --rc-addr' };
let asks = [], versions = 0, looks = 0;
const answer = (a) => (a === null ? { unknown: true, why: 'no reply (a plan of this suite)' } : a === 'late' ? { started: true, timedOut: true, code: null, stdout: '', stderr: 'NOTICE: Config file not found - using defaults\n' } : { started: true, timedOut: false, code: 0, stdout: '', stderr: '', ...a });
CS.setChildStarter({
  stats: () => ({}),
  run: async (cmd, args, o = {}) => {
    if (cmd === 'test') return { started: true, code: 1 };   // whether the drive with the hub's data answers (src/mounts.js _dataAnswers): no ask of the storage
    if (args[0] === 'version') { versions++; return answer(plan.version === null ? null : { stdout: `rclone ${plan.version}\n- os/version: made up\n` }); }
    if (args[0] === 'help' || args[1] === '--help') return answer({ stdout: plan.help });
    if (String(args[0]).endsWith('vfs-cache-child.js')) {   // r15248 B: the names of the storage's cache folders on this machine's disk, asked where a start signs another way: no ask of the storage
      const n = ++looks, names = typeof plan.names === 'function' ? plan.names(n) : plan.names;
      const gone = !fs.existsSync(args[2]) && JSON.parse(o.input || '{}').fresh !== true;   // as the real child: a folder that is not there is not read, but where the storage never had one
      return answer(names === null ? null : { stdout: JSON.stringify(gone ? { error: 'ENOENT-dir' } : { names: names || [] }) });
    }
    const v2 = !!(o.env && o.env[V2] === 'true');
    asks.push({ what: o.detach ? 'daemon' : args[0], v2, argv: args });
    if (o.detach) return { started: false, error: 'the daemon is not started here (a plan of this suite)' };
    return answer(args[0] === 'cat' ? { stdout: 'x' } : v2 ? plan.v2 : plan.bare && args.includes(BARE) ? plan.bare : plan.v4);
  },
});
const quiet = console.warn; console.warn = () => { };   // the start's own line «the rclone daemon could not be started», once a leg

let nth = 0;
/** a real manager over a data folder of its own; its seams are the roads past the signing: the folder, the walk, the cache's place, the socket */
const world = (M = MOUNTS, dir = null) => {   // dir: the folder of a manager before it (a restart of the hub)
  const D = dir || path.join(ROOT, `d${++nth}`); fs.mkdirSync(D, { recursive: true });
  const mm = new M.MountManager({ dataDir: D });
  Object.assign(mm, { _getSetting: () => undefined, isMounted: () => false, _daemonAlive: async () => false, _adoptable: async () => 0, _connectHeld: () => false, _ensureMountpointDir: async () => null, _rcSocketReady: () => null, _placeCache: async (m) => { m.cacheDir = path.join(D, 'cache'); fs.mkdirSync(m.cacheDir, { recursive: true }); return m.cacheDir; }, _cwdAsk: async () => null });
  return mm;
};
const s3 = (mm, more = {}) => mm._get(mm.add({ type: 's3', name: `s${++nth}`, endpoint: 'https://s3.example.invalid', bucket: 'shelf', accessKey: 'MADE-UP', secretKey: 'made-up', ...more }));
const start = async (mm, m) => { asks = []; const r = await mm.mount(m.id); return { r, flag: asks.length > 0 && asks.every((x) => x.argv.includes(FLAG)), asks: asks.map((x) => `${x.what}${x.v2 ? ' V2' : ''}`).join(', '), words: String(mm._errors.get(m.id) || '') }; };
const kept = (m) => `${m.v2Auth}/${m.v2By}`;
/** the agents' direct door, its spawn a stand-in that keeps what it was handed */
const direct = async (mm, m, argv) => {
  let got = null;
  const spawnImpl = (_bin, a, o) => { got = { argv: a, v2: o.env[V2] === 'true' }; const c = new EventEmitter(); c.stdout = new EventEmitter(); c.stderr = new EventEmitter(); c.stdout.destroy = c.stderr.destroy = () => { }; setImmediate(() => { c.emit('exit', 0, null); c.emit('close', 0, null); }); return c; };
  const r = await mm.runDirect(m.id, argv, { cwd: ROOT, spawnImpl });
  return { ...got, ok: r.ok, code: r.code };
};

console.log('① one place signs for every road');
/** every road over one record: {road: 'flag' | 'V2' | 'flag V2' | '—'} */
const roadsOf = async (M, make) => {
  Object.assign(plan, { version: NOW, v4: FINE, v2: FINE });
  const mm = world(M), m = make(mm), word = (x) => (x ? [x.argv.includes(FLAG) && 'flag', x.v2 && 'V2'].filter(Boolean).join(' ') || '—' : 'NOT ASKED'), out = {};
  asks = []; await mm._probeBackendAccess(m); out.access = word(asks[0]);
  asks = []; await mm._probeBackendRead(m); out.list = word(asks[0]); out.read = word(asks[1]);
  asks = []; await mm._probeRootDenied(m); out.root = word(asks[0]);
  if (!m.parentId) out.direct = word(await direct(mm, m, ['lsf', 'VS:shelf', '--max-depth', '1']));   // before the start: a start judges the record again
  asks = []; await mm.mount(m.id); out.daemon = word(asks.find((x) => x.what === 'daemon'));
  return out;
};
const V2_REC = (over = {}) => (mm) => Object.assign(s3(mm), { v2Auth: true, v2By: NOW, ...over });
const say = (o) => JSON.stringify(o), all = (o, want) => Object.values(o).every((v) => v === want) && Object.keys(o).length >= 5;
const child = (mm) => { const p = s3(mm); return Object.assign(mm._get(mm.addChild(p.id, { name: `c${++nth}`, bucket: 'other' })), { v2Auth: true, v2By: NOW }); };
const raw = (mm) => Object.assign(mm._get(mm.add({ type: 'rclone', name: `r${++nth}`, rcloneType: 's3', params: { provider: 'Other', endpoint: 'https://s3.example.invalid' } })), { v2Auth: true, v2By: NOW });
const dav = (mm) => mm._get(mm.add({ type: 'webdav', name: `w${++nth}`, url: 'https://dav.example.invalid/', bearerToken: 'made-up' }));
const rV2 = await roadsOf(MOUNTS, V2_REC()), rV4 = await roadsOf(MOUNTS, V2_REC({ v2Auth: false })), rKid = await roadsOf(MOUNTS, child), rRaw = await roadsOf(MOUNTS, raw), rDav = await roadsOf(MOUNTS, dav);
ok(all(rV2, 'flag V2') && 'direct' in rV2, 'a storage judged V2: all six roads carry the flag and the V2 cell', say(rV2));
ok(all(rV4, 'flag') && 'direct' in rV4, 'a storage judged fine: all six roads carry the flag, none the V2 cell', say(rV4));
ok(all(rKid, 'flag V2') && !('direct' in rKid), 'a folder under a storage (its backend is its parent\'s): the same, by its own verdict', say(rKid));
ok(all(rRaw, 'flag V2') && 'direct' in rRaw, 'a custom rclone storage of the s3 kind: the same', say(rRaw));
ok(all(rDav, '—'), 'a WebDAV storage: neither, on every road', say(rDav));
{
  // a verdict of V2 given at ANOTHER address (edited since, no start yet): no road carries it there — a raw storage's root probe runs BEFORE
  // the start's question, so it asked the new server by the old one's V2
  const FAR = { v2At: '0123456789ab' }, far = async (M) => ({ row: await roadsOf(M, V2_REC(FAR)), raw: await roadsOf(M, (mm) => Object.assign(raw(mm), FAR)) }), f = await far(MOUNTS);
  ok(Object.values(f).every((o) => all(o, 'flag') && 'direct' in o), 'judged V2 at another address: all six roads carry the flag, none the V2 cell', say(f));
  const CARRY = await far(MC.load('src/mounts.js', anchored(MSRC, 'if (m.v2Auth && isS3(x, m) && verdictHere(m, env)) env.', 'if (m.v2Auth && isS3(x, m)) env.', 'a verdict of another address carried'), 'carry'));
  ok(Object.values(CARRY).every((o) => o.root === 'flag V2' && o.access === 'flag V2' && o.direct === 'flag V2' && o.daemon === 'flag'), 'RED: without the address\'s word every road but the start itself signs for the old address', say(CARRY));
}
{
  const mm = world(), m = V2_REC()(mm), d = await direct(mm, m, ['copy', 'VS:shelf/a', './a', '--transfers', '1']);
  ok(d.ok === true && JSON.stringify(d.argv) === JSON.stringify(['copy', FLAG, 'VS:shelf/a', './a', '--transfers', '1']), 'the direct door writes the flag FIRST after the command word, the agent\'s own words after it as they were given', d);
  plan.help = '--rc-addr'; const old = await roadsOf(MOUNTS, V2_REC()); plan.help = '--use-accept-encoding-gzip --rc-addr';
  ok(all(old, 'V2'), 'a program that does not know the flag is never handed it, on any road', say(old));
}
{
  // THE DAEMON's argv is the release's, byte for byte (read at 1d1de9cff, src/mount-argv.js): the flag's one spelling moved, its place did not
  const LINE = (remote, more = '') => `mount ${remote} <MP> --vfs-cache-mode full --cache-dir <CACHE> --vfs-cache-max-size 10G --vfs-cache-max-age 168h --vfs-cache-poll-interval 1m --vfs-write-back 5s --buffer-size 16M --timeout 60s --contimeout 15s --low-level-retries 10 --retries 3 --dir-cache-time 30s --log-level NOTICE --vfs-fast-fingerprint --vfs-read-ahead 128M ${FLAG}${more}`;
  Object.assign(plan, { version: NOW, v4: FINE, v2: FINE, help: '--use-accept-encoding-gzip --rc-addr --vfs-fast-fingerprint --vfs-read-ahead' });
  const mm = world(), a = V2_REC()(mm), c = mm._get(mm.addChild(a.id, { name: `c${++nth}`, bucket: 'other', prefix: 'sub', mode: 'ro' })), got = [];
  for (const m of [a, c]) { await start(mm, m); const d = asks.find((x) => x.what === 'daemon'); got.push((d ? d.argv : ['NOT STARTED']).map((x) => (x === mm.pathOf(m) ? '<MP>' : x === path.join(mm.dataDir, 'cache') ? '<CACHE>' : x)).join(' ')); }
  plan.help = '--use-accept-encoding-gzip --rc-addr';
  ok(got[0] === LINE('VS:shelf') && got[1] === LINE('VS:other/sub', ' --read-only'), 'the daemon\'s argv is the release\'s byte for byte: a storage, and a read-only folder under it', got);
}
const CUT = [['the direct door', 'argv = [argv[0], ...signingOf(this, m, env), ...argv.slice(1)];', '', 'direct'],
  ['the root probe', "'--low-level-retries', '1', ...signingOf(this, m, env)], env, 20000)", "'--low-level-retries', '1'], env, 20000)", 'root'],   // stale-pins: kept — the release's form, planted in the red copy
  ['the read check', '{ sign = signingOf(this, m, env); return', '{ return', 'read'],
  ['the access check', "'--low-level-retries', '1', ...signingOf(this, m, env)], env, timeoutMs)).then(", "'--low-level-retries', '1'], env, timeoutMs)).then(", 'access']];
for (const [what, a, b, road] of CUT) {
  const r = await roadsOf(MC.load('src/mounts.js', anchored(MSRC, a, b, `${what} unsigned`), `cut-${road}`), V2_REC());
  ok(r[road] === '—' && !all(r, 'flag V2'), `RED: ${what} without its word is read unsigned here`, say(r));
}
{
  const lits = (MSRC.match(/--s3-use-accept-encoding-gzip/g) || []).length - (MSRC.match(/its daemon got `--s3-use-accept-encoding-gzip=false`/g) || []).length;
  const sites = MSRC.split('\n').filter((l) => /_rcloneProbeRun\(\[|const probe = \(extraEnv\)/.test(l)), unsigned = sites.filter((l, i) => !/sign(?:ingOf\(|Flags\()|\.\.\.sign\]/.test(l) && !/const probe = /.test(l));
  ok(lits === 0 && !/--s3-sign-accept-encoding/.test(MSRC) && sites.length === 5 && unsigned.length === 0 && (MSRC.match(/\.RCLONE_CONFIG_VS_V2_AUTH = /g) || []).length === 1, 'the census: src/mounts.js spells the flag nowhere, writes the V2 cell in one place, and each of its five runs over a storage takes its signing from there', { lits, sites: sites.length, unsigned });
}

console.log('② the verdict is kept with the version of the program that gave it');
/** one storage started twice: {first, second, kept} */
const twice = async (M, had, p) => {
  Object.assign(plan, { version: NOW, v4: FINE, v2: FINE }, p);
  const mm = world(M), m = Object.assign(s3(mm, p.token ? { sessionToken: 'made-up-t' } : {}), had), a = await start(mm, m), k1 = kept(m), b = await start(mm, m);
  return { first: a.asks, k1, second: b.asks, k2: kept(m), words: a.words, r: a.r, flag: a.flag };
};
const NONE = await twice(MOUNTS, {}, {});
ok(NONE.first === 'lsf, daemon' && NONE.k1 === `false/${NOW}` && NONE.second === 'daemon', 'none kept: one listing at its first start, the verdict kept with the version; the next start asks nothing', NONE);
const SAME = await twice(MOUNTS, { v2Auth: true, v2By: NOW }, {});
ok(SAME.first === 'daemon V2' && SAME.k2 === `true/${NOW}`, 'the same version: nothing asked, the daemon on the kept verdict', SAME);
const MOVED = await twice(MOUNTS, { v2Auth: false, v2By: OLD }, { v4: NOT, v2: FINE });
ok(MOVED.first === 'lsf, lsf V2, daemon V2' && MOVED.flag && MOVED.k1 === `true/${NOW}` && MOVED.second === 'daemon V2', 'judged fine by the version before, refused by this one: asked again (both questions with the flag, as the daemon), V2 answers, the daemon starts on V2; once', MOVED);
const STILL = await twice(MOUNTS, { v2Auth: true, v2By: OLD }, {});
ok(STILL.first === 'lsf V2, daemon V2' && STILL.k1 === `true/${NOW}` && STILL.second === 'daemon V2', 'judged V2 by the version before, V2 still answers: ONE question, by V2, and it stays there (a listing that passes by V4 proves no other request)', STILL);
const V4FIRST = await twice(MC.load('src/mounts.js', anchored(MSRC, 'let v2err = had === true && !temporary ? await byV2() : undefined;', 'let v2err;', 'V4 asked first'), 'v4first'), { v2Auth: true, v2By: OLD }, {});
ok(V4FIRST.first === 'lsf, daemon' && V4FIRST.k1 === `false/${NOW}`, 'RED: with V4 asked first, one listing takes the storage off the V2 that serves it', V4FIRST);
const BACK = await twice(MOUNTS, { v2Auth: true, v2By: OLD }, { v2: NOT }), GONE = await twice(MOUNTS, { v2Auth: true, v2By: OLD }, { v2: NO_V2 });
ok([BACK, GONE].every((x) => x.first === 'lsf V2, lsf, daemon' && x.k1 === `false/${NOW}` && x.second === 'daemon'), 'judged V2 by the version before, V2\'s signature refused now (or V2 «not supported» there) and V4 fine: back to V4', { BACK, GONE });
const HOLDS = await twice(MOUNTS, { v2Auth: true, v2By: OLD }, { v2: BUSY });
ok(HOLDS.first === 'lsf V2, daemon V2' && HOLDS.k2 === `true/${OLD}` && HOLDS.second === HOLDS.first, 'V2 answered by a busy server (503) while V4 would list: V4 is not asked, V2 stays, the next start asks again', HOLDS);
const ANYWORD = await twice(MC.load('src/mounts.js', anchored(MSRC, "V2_REFUSED.test(v2err || '') ? await probe({})", '(v2err && !/^(no answer|failed)$/.test(v2err)) ? await probe({})', 'any word of V2 asks V4'), 'anyword'), { v2Auth: true, v2By: OLD }, { v2: BUSY });   // stale-pins: kept — the form before round 408, planted in the red copy
ok(ANYWORD.first === 'lsf V2, lsf, daemon' && ANYWORD.k1 === `false/${NOW}`, 'RED: with V4 asked after any word of V2, one busy answer takes the storage off V2', ANYWORD);
const REL = await twice(MOUNTS, { v2Auth: false }, { v4: NOT, v2: FINE });
ok(REL.first === 'lsf, lsf V2, daemon V2' && REL.k1 === `true/${NOW}`, 'a verdict kept with no version (a record of the releases before): asked once', REL);
const FOREVER = MC.load('src/mounts.js', anchored(MSRC, 'if (s3 && (had === undefined || (by && by !== m.v2By))) {', 'if (s3 && had === undefined) {', 'the verdict kept for good'), 'forever');
const FR = await twice(FOREVER, { v2Auth: false, v2By: OLD }, { v4: NOT, v2: FINE });
ok(FR.first === 'daemon' && FR.k1 === `false/${OLD}`, 'RED: the release\'s form asks nothing after the program changed — its daemon starts on a signature this program\'s storage refuses', FR);
{
  Object.assign(plan, { version: OLD, v4: FINE, v2: FINE }); versions = 0;
  const mm = world(), a = s3(mm), b = s3(mm);
  await start(mm, a); await start(mm, b); const n1 = versions, k = [kept(a), kept(b)];
  plan.version = NOW; mm._rcloneFlagsGen = (mm._rcloneFlagsGen || 0) + 1;   // what an install does (src/mounts.js _installRcloneWork)
  const after = await start(mm, a);
  ok(n1 === 1 && k.every((x) => x === `false/${OLD}`) && after.asks === 'lsf, daemon' && kept(a) === `false/${NOW}` && versions === 2, 'the version is read once for the process and again after an install: two storages one read, then the new version\'s own', { n1, k, after: after.asks, now: kept(a), versions });
}

{
  // THE ADDRESS (主开发 r15068): a person's edit through the real update(), nothing connected meanwhile; then the storage's next start
  const EDIT = { endpoint: 'https://s3-b.example.invalid' }, REFUSED = { v4: NOT, v2: FINE };
  const make = { row: (mm) => { const m = s3(mm); return [m, m]; }, kid: (mm) => { const p = s3(mm); return [mm._get(mm.addChild(p.id, { name: `c${++nth}`, bucket: 'other' })), p]; }, raw: (mm) => { const m = mm._get(mm.add({ type: 'rclone', name: `r${++nth}`, rcloneType: 's3', remotePath: 'shelf', params: { provider: 'Other', endpoint: 'https://made:up@s3.example.invalid', region: 'one' } })); return [m, m]; } };
  const moved = async (M, kind, patch, first, then) => {
    Object.assign(plan, { version: NOW, v4: FINE, v2: FINE }, first);
    const mm = world(M), [m, edited] = make[kind](mm); await start(mm, m); const k1 = kept(m), at1 = String(m.v2At);
    Object.assign(plan, { v4: FINE, v2: FINE }, then); m.desired = edited.desired = 'unmounted'; await mm.update(edited.id, patch);
    const b = await start(mm, m), c = await start(mm, m);
    return { k1, at1, asked: b.asks, k2: kept(m), at2: String(m.v2At), again: c.asks };
  };
  const E = { row: await moved(MOUNTS, 'row', EDIT, {}, REFUSED), kid: await moved(MOUNTS, 'kid', EDIT, {}, REFUSED), raw: await moved(MOUNTS, 'raw', { params: { region: 'two' } }, {}, REFUSED) };
  ok(Object.values(E).every((x) => x.k1 === `false/${NOW}` && x.asked === 'lsf, lsf V2, daemon V2' && x.k2 === `true/${NOW}` && x.again === 'daemon V2' && x.at1 !== x.at2 && [x.at1, x.at2].every((d) => /^[0-9a-f]{12}$/.test(d))), 'another server address under the same program (a storage\'s; its parent\'s, for a folder; a raw storage\'s region): asked again at the next start, once; what is kept of the address is a short digest', E);
  const LOST = await moved(MOUNTS, 'row', EDIT, REFUSED, { v4: null });
  ok(LOST.k1 === `true/${NOW}` && LOST.asked === 'lsf, daemon' && LOST.k2 === 'undefined/undefined' && LOST.again === 'lsf, daemon', 'the new address with no reply: the old address\'s verdict is not kept for it — the start goes on as a storage never asked, the next one asks', LOST);
  const SAMEAT = { bucket: await moved(MOUNTS, 'row', { bucket: 'other-shelf' }, {}, REFUSED), signin: await moved(MOUNTS, 'raw', { params: { endpoint: 'https://made:up-2@s3.example.invalid' } }, {}, REFUSED) };
  ok(Object.values(SAMEAT).every((x) => x.asked === 'daemon' && x.at1 === x.at2 && x.k2 === `false/${NOW}`), 'another bucket, or another password inside a raw storage\'s address: the same address, nothing asked', SAMEAT);
  const STAYS = MC.load('src/mounts.js', anchored(MSRC, 'if (s3 && m.v2At && m.v2At !== at) { delete m.v2Auth; delete m.v2By; delete m.v2At; }', '', 'the old address\'s verdict kept'), 'address');
  const SR = await moved(STAYS, 'row', EDIT, {}, REFUSED);
  ok(SR.asked === 'daemon' && SR.k2 === `false/${NOW}`, 'RED: without that line the new address runs on the old one\'s verdict, unasked', SR);
}
{
  Object.assign(plan, { version: NOW, v4: FINE, v2: FINE }); asks = [];
  const mm = world(), m = s3(mm); await Promise.all([mm.mount(m.id), mm.mount(m.id)]);
  ok(asks.map((x) => x.what).join(', ') === 'lsf, daemon' && kept(m) === `false/${NOW}`, 'two starts of one storage side by side: one question, one daemon', asks.map((x) => x.what));
}

console.log('③ what leaves a kept verdict as it is');
const OTHER = { code: 3, stderr: 'Failed to lsf: directory not found' };
/** [what, the plan, the questions asked of a storage kept «fine», of one kept V2 (V2 first; V4 only where V2's own signature is refused)] */
for (const [what, p, fine, onV2] of [['no reply', { v4: null, v2: null }, 'lsf', 'lsf V2'], ['a run past its bound', { v4: 'late', v2: 'late' }, 'lsf', 'lsf V2'],
  ['a refused access', { v4: NO_ACCESS, v2: NO_ACCESS }, 'lsf', 'lsf V2'], ['other words', { v4: OTHER, v2: OTHER }, 'lsf', 'lsf V2'],
  ['both forms refused (a wrong secret key)', { v4: NOT, v2: NOT }, 'lsf, lsf V2', 'lsf V2, lsf'], ['V4 refused, V2\'s own question with no reply', { v4: NOT, v2: null }, 'lsf, lsf V2', 'lsf V2']]) {
  for (const had of [false, true]) {
    const t = await twice(MOUNTS, { v2Auth: had, v2By: OLD }, p), want = had ? `${onV2}, daemon V2` : `${fine}, daemon`;
    ok(t.k2 === `${had}/${OLD}` && t.first === want && t.second === want, `${what}: the verdict «${had ? 'V2' : 'fine'}» of ${OLD} stands, the start goes on with it, the next start asks again (${want})`, t);
  }
}
const DENY1 = await twice(MOUNTS, {}, { v4: NO_ACCESS }), DENY2 = await twice(MOUNTS, {}, { v4: NOT, v2: NO_ACCESS });
ok(DENY1.first === 'lsf' && DENY1.k1 === 'undefined/undefined' && DENY1.r === false && /AccessDenied/.test(DENY1.words), 'a refused access with NO verdict kept ends the start as before: its own words, nothing kept', DENY1);
ok(DENY2.first === 'lsf, lsf V2' && DENY2.k1 === 'undefined/undefined' && DENY2.r === false && DENY2.words === DENY1.words, 'the same refusal said by V2, once V4\'s signature was refused: the same end, not a mounted folder whose files fail', DENY2);
const DEAF = await twice(MC.load('src/mounts.js', anchored(MSRC, 'if (noAccess(v4err) || noAccess(v2err)) {', 'if (noAccess(v4err)) {', 'V2\'s refused access unheard'), 'deaf'), {}, { v4: NOT, v2: NO_ACCESS });
ok(DEAF.first === 'lsf, lsf V2, daemon', 'RED: without V2\'s word the daemon starts on a storage its keys cannot open', DEAF);
const NOVER = await twice(MOUNTS, { v2Auth: true, v2By: OLD }, { version: null }), NOVER1 = await twice(MOUNTS, {}, { version: null });
ok(NOVER.first === 'daemon V2' && NOVER.k2 === `true/${OLD}`, 'the version not read: a kept verdict is not asked about', NOVER);
ok(NOVER1.first === 'lsf, daemon' && NOVER1.k1 === 'false/undefined', 'the version not read and none kept: asked as before, the verdict kept with no version (so a later start asks)', NOVER1);

console.log('④ temporary keys');
const STS = await twice(MOUNTS, { v2Auth: false, v2By: OLD }, { token: true, v4: NOT });
ok(STS.first === 'lsf' && STS.r === false && /temporary-credential \(STS\)/.test(STS.words) && STS.k2 === `false/${OLD}`, 'refused under this version: no daemon, no V2 question, the existing sentence on the row, the kept verdict as it was', STS);
const STSV2 = await twice(MOUNTS, { v2Auth: true, v2By: OLD }, { token: true, v4: NOT });
ok(STSV2.first === 'lsf' && STSV2.r === false && /temporary-credential \(STS\)/.test(STSV2.words) && STSV2.k2 === `true/${OLD}`, 'a storage kept V2 whose keys are temporary ones now: V2 is not asked first either', STSV2);
{
  const token = { token: true, v4: NOT, v2: FINE };
  const a = await twice(MC.load('src/mounts.js', anchored(MSRC, 'if (temporary) {', 'if (false) {', 'temporary keys fall back to V2'), 'sts-back'), { v2Auth: false, v2By: OLD }, token);
  const b = await twice(MC.load('src/mounts.js', anchored(MSRC, 'had === true && !temporary ? await byV2()', 'had === true ? await byV2()', 'temporary keys asked by V2 first'), 'sts-first'), { v2Auth: true, v2By: OLD }, token);
  ok(a.first === 'lsf, lsf V2, daemon V2' && b.first === 'lsf V2, daemon V2', 'RED: without either word about temporary keys, V2 is asked with a token it cannot carry and the folder is mounted on it', { a, b });
}
{
  Object.assign(plan, { version: NOW, v4: NOT, v2: FINE });
  const mm = world(), p = s3(mm, { sessionToken: 'made-up-t' }), c = mm._get(mm.addChild(p.id, { name: `c${++nth}`, bucket: 'other' })), t = await start(mm, c);
  const r = mm._get(mm.add({ type: 'rclone', name: `r${++nth}`, rcloneType: 's3', remotePath: 'shelf', params: { provider: 'Other', endpoint: 'https://s3.example.invalid', session_token: 'made-up-t' } })), u = await start(mm, r);
  ok([t, u].every((x) => x.asks === 'lsf' && /temporary-credential \(STS\)/.test(x.words)), 'a folder under such a storage (its parent\'s token) and a raw storage (its parameter): the same sentence, V2 not tried', { t, u });
}

console.log('⑤ a refused signature is no denial');
const access = async (M, had, v4) => { Object.assign(plan, { version: NOW, v4, v2: v4 }); const mm = world(M), m = Object.assign(s3(mm), had), k = kept(m), said = await mm._probeBackendAccess(m); return `${said}${kept(m) === k ? '' : ' AND THE VERDICT MOVED'}`; };
const A = { by: await access(MOUNTS, { v2Auth: false, v2By: NOW }, NOT), other: await access(MOUNTS, { v2Auth: false, v2By: OLD }, NOT), none: await access(MOUNTS, { v2Auth: false }, NOT), acc: await access(MOUNTS, { v2Auth: false, v2By: OLD }, NO_ACCESS) };
ok(A.by === 'denied' && A.acc === 'denied', 'the access check: a signature refused under THIS program\'s verdict, or a refused access under any, is «denied» as before', A);
ok(A.other === 'unknown' && A.none === 'unknown', 'a signature refused under another program\'s verdict is no proof: a storage kept mounted by the old program is not said to be revoked; the check never writes a verdict', A);
{
  const mm = world(), m = s3(mm); Object.assign(plan, { version: NOW, v4: FINE, v2: FINE }); await start(mm, m); Object.assign(plan, { v4: NOT, v2: NOT });
  const at = String(m.v2At), here = await mm._probeBackendAccess(m); m.v2At = '0123456789ab'; const far = await mm._probeBackendAccess(m);
  ok(/^[0-9a-f]{12}$/.test(at) && kept(m) === `false/${NOW}` && here === 'denied' && far === 'unknown', 'judged by a start of this program: «denied» at the address the verdict was given at, «unknown» at another', { at, here, far });
}
{
  // BOTH FORMS REFUSED AT A START (round 408): an imported share whose key was changed at its server gets no verdict — and read «connected»
  // for good, with no word. The start's own finding is kept on the record, by program and address; a restart of the hub adopts with no start
  const SHARE = 'connected but access denied — the share may have been revoked or its credentials changed', both = { v4: NOT, v2: NOT };
  const share = async (M, p, had = {}) => {
    Object.assign(plan, { version: NOW, v4: FINE, v2: FINE }, p);
    const mm = world(M), m = Object.assign(s3(mm, { origin: 'imported' }), had), a = await start(mm, m); Object.assign(plan, both);
    return { mm, m, asked: a.asks, no: String(m.v2No), says: String(await mm._accessErrorFor(m, mm.pathOf(m), 'ok')) };
  };
  const show = ({ asked, no, says }) => ({ asked, no, says });
  const S = await share(MOUNTS, both);
  ok(S.asked === 'lsf, lsf V2, daemon' && kept(S.m) === 'undefined/undefined' && /^v1\.69\.3 [0-9a-f]{12}$/.test(S.no) && S.says === SHARE, 'an imported share refused by V4 and by V2 at its start: no verdict kept, the check says «denied», the row the share\'s own words', show(S));
  const again = world(MOUNTS, S.mm.dataDir), m2 = again._get(S.m.id), said2 = String(await again._accessErrorFor(m2, again.pathOf(m2), 'ok'));
  ok(m2 !== S.m && m2.v2No === S.no && said2 === SHARE, 'the hub started again over the same records, the share adopted with no start: the same words', { no: m2.v2No, said2 });
  const K = { fine: await share(MOUNTS, both, { v2Auth: false, v2By: OLD }), v2: await share(MOUNTS, both, { v2Auth: true, v2By: OLD }) };
  ok(K.fine.says === SHARE && K.v2.says === SHARE && kept(K.fine.m) === `false/${OLD}` && kept(K.v2.m) === `true/${OLD}`, 'the same under a verdict of the program before: the verdict stands, the words are said', { fine: show(K.fine), v2: show(K.v2) });
  const Q = { none: await share(MOUNTS, { v4: NOT, v2: null }), late: await share(MOUNTS, { v4: NOT, v2: 'late' }), v4: await share(MOUNTS, { v4: null }) };
  ok(Object.values(Q).every((x) => x.no === 'undefined' && x.says === 'undefined'), 'a question with no reply, or one ended at its bound whatever it had written, is no refusal: nothing kept, the row left as it is', { none: show(Q.none), late: show(Q.late), v4: show(Q.v4) });
  // V2's OWN ANSWER MUST BE A REFUSAL (主开发 r15114): a busy server's 503 is a word too, and it judged nothing — nor does a storage's own name
  const REFUSES = 'else if (prog && (V2_REFUSED.test(said) || ACCESS_DENIED.test(said))) m.v2No', NAMED = { bucket: 'forbidden' }, busyAt = { v4: NOT, v2: { code: 1, stderr: `Failed to create file system for "VS:forbidden": ${BUSY.stderr}\nERROR : VS:forbidden: ${BUSY.stderr}` } };
  const B = { busy: await share(MOUNTS, { v4: NOT, v2: BUSY }), named: await share(MOUNTS, busyAt, NAMED) }, W = { form: await share(MOUNTS, { v4: NOT, v2: NO_V2 }), access: await share(MOUNTS, { v4: NOT, v2: NO_ACCESS }, { v2Auth: false, v2By: OLD }) };
  ok(Object.values(B).every((x) => x.asked === 'lsf, lsf V2, daemon' && x.no === 'undefined' && x.says === 'undefined'), 'V4\'s signature refused and V2 answered by a busy server (503), its bucket named «forbidden» or not: no mark, the check stays «unknown», the row left as it is', { busy: show(B.busy), named: show(B.named) });
  ok(Object.values(W).every((x) => x.no === S.no && x.says === SHARE), 'V2 not supported there, or its access refused (under a verdict of the program before): a refusal, kept and said', { form: show(W.form), access: show(W.access) });
  const WORDY = await share(MC.load('src/mounts.js', anchored(MSRC, REFUSES, 'else if (prog && !/^(no answer|failed)$/.test(v2err)) m.v2No', 'any word of V2 is a refusal'), 'wordy'), { v4: NOT, v2: BUSY });   // stale-pins: kept — the first form's line, planted in the red copy
  const BYNAME = await share(MC.load('src/mounts.js', anchored(MSRC, REFUSES, 'else if (prog && (V2_REFUSED.test(v2err) || ACCESS_DENIED.test(v2err))) m.v2No', 'the storage\'s name read as its word'), 'byname'), busyAt, NAMED);
  ok([WORDY, BYNAME].every((x) => x.no !== 'undefined' && x.says === SHARE), 'RED: by any word of V2, or with the storage\'s name read as its word, a storage V2 never judged is said to be refused', { wordy: show(WORDY), byname: show(BYNAME) });
  const old = await S.mm._accessErrorFor(Object.assign(S.m, { v2No: S.no.replace(NOW, OLD) }), S.mm.pathOf(S.m), 'ok'), far = await S.mm._accessErrorFor(Object.assign(S.m, { v2No: `${NOW} 0123456789ab` }), S.mm.pathOf(S.m), 'ok');
  ok(old === undefined && far === undefined, 'refused both ways by another program, or at another address: no proof here', { old, far });
  Object.assign(plan, { v4: null, v2: null }); await start(S.mm, S.m); const dropped = String(S.m.v2No);
  Object.assign(plan, { v4: FINE, v2: FINE }); await start(K.fine.mm, K.fine.m);
  ok(dropped === 'undefined' && kept(K.fine.m) === `false/${NOW}` && K.fine.m.v2No === undefined, 'a start at another address drops it, an answered question clears it', { dropped, k: kept(K.fine.m), no: K.fine.m.v2No });
  const MUTE = await share(MC.load('src/mounts.js', anchored(MSRC, ' || m.v2No === refusedBoth(v, signedAt(env))', '', 'both forms refused, unheard by the check'), 'mute'), both);
  ok(MUTE.no === S.no && MUTE.says === 'undefined', 'RED: without the check\'s half the row reads «connected» with no word, for good', show(MUTE));
}
const LOOSE = MC.load('src/mounts.js', anchored(MSRC, "if (SIGN_REFUSED.test(said) && isS3(this, m)) return this._rcloneVersion().then((p) => progAs(p, bareNow(m) && this._rcloneHasFlag(SIGN_BARE))).then((v) => (v && ((v === m.v2By && verdictHere(m, env)) || m.v2No === refusedBoth(v, signedAt(env))) ? 'denied' : 'unknown'));", '', 'the access check reads a signature as a denial'), 'loose');
ok(await access(LOOSE, { v2Auth: false, v2By: OLD }, NOT) === 'denied', 'RED: the release\'s form says «denied» there');
const rootOf = async (M, v4) => { Object.assign(plan, { version: NOW, v4, v2: v4 }); const mm = world(M); return mm._probeRootDenied(raw(mm)); };
const RT = { sign: await rootOf(MOUNTS, NOT), signOld: await rootOf(MOUNTS, NOT_OLD), acc: await rootOf(MOUNTS, NO_ACCESS) };
ok(RT.sign === false && RT.signOld === false && RT.acc === true, 'the root probe: a refused signature (the older library\'s «status code: 403» too) does not turn a storage into a key-only row; a refused access does', RT);
const ROOT403 = MC.load('src/mounts.js', anchored(MSRC, "r.code !== 0 && !SIGN_REFUSED.test(String(r.stderr || '')) && /AccessDenied", 'r.code !== 0 && /AccessDenied', 'the root probe reads any 403'), 'root403');   // stale-pins: kept — the release's form, planted in the red copy
ok(await rootOf(ROOT403, NOT_OLD) === true, 'RED: the release\'s form reads the older library\'s signature refusal as «cannot open the root»');

console.log('⑥ the program\'s newer switch: the header left out of the signature');
{
  const NEWER = 'v1.76.1', KNOWS = '--use-accept-encoding-gzip --s3-sign-accept-encoding --rc-addr', PROXY = { version: NEWER, v4: NOT, bare: FINE, v2: FINE, help: KNOWS, names: [] };   // a storage behind a proxy that rewrites the header, as measured (docs/mounts.md)
  const words = (xs) => xs.map((x) => `${x.what}${x.v2 ? ' V2' : ''}${x.argv.includes(FLAG) && x.argv.includes(BARE) ? ' both' : x.argv.includes(BARE) ? ' THE SWITCH ALONE' : x.argv.includes(FLAG) ? '' : ' NO FLAG'}`).join(', ');
  const go = async (mm, m, p = {}) => { Object.assign(plan, PROXY, p); looks = 0; await start(mm, m); return `${words(asks)} · ${looks} look(s)`; };
  /** the other four roads over a record as it stands now */
  const rest = async (mm, m) => { asks = []; await mm._probeBackendAccess(m); await mm._probeBackendRead(m); await mm._probeRootDenied(m); const three = words(asks); if (m.parentId) return three; const d = await direct(mm, m, ['lsf', 'VS:shelf']); return `${three}, ${words([{ what: 'direct', ...d }])}`; };
  const up = (m) => { m.cacheNote.next.up = true; };   // what a start that comes up writes (_startSettled); no program is started here
  const said = [], hear = console.warn; console.warn = (l) => { said.push(String(l)); };
  Object.assign(plan, PROXY);
  try {
    const mm = world(), t = s3(mm, { sessionToken: 'made-up-t' }), kid = mm._get(mm.addChild(t.id, { name: `c${++nth}`, bucket: 'other' })), T = [await rest(mm, t), await go(mm, t), await go(mm, kid), await rest(mm, t), await rest(mm, kid)];
    ok(T[0] === 'lsf both, lsf both, cat both, lsf both, direct both' && /^lsf both, daemon both · /.test(T[1]) && T[2] === T[1] && t.v2Auth === false && kid.v2Auth === false && T[3] === T[0] && T[4] === 'lsf both, lsf both, cat both, lsf both', 'temporary keys behind such a proxy, and a folder under them: the question, the daemon and every other road carry the switch — served by V4, a daemon started where the row said a sentence', T);
    const davRow = dav(mm), D = await go(mm, davRow);
    ok(/^daemon NO FLAG · 0 look/.test(D), 'a WebDAV storage under the same program: no switch, its cache folders not asked for it', D);
    up(t); const again = await go(mm, t, { names: null });
    ok(again === 'daemon both · 1 look(s)' && !said.some((l) => l.includes(t.id) && /signs its requests/.test(l)), 'given once and come up: it stays given at the next start, whatever is read (the one look, unanswered here, is for the folder that start made)', again);

    const o = s3(mm), O = [await go(mm, o, { names: null }), await rest(mm, o), await go(mm, o, { names: null })], lines = said.filter((l) => l.includes(o.id) && /were not read — this start signs its requests as the last one did/.test(l));
    ok(/^lsf, lsf V2, daemon V2 · /.test(O[0]) && O[1] === 'lsf V2, lsf V2, cat V2, lsf V2, direct V2' && /^daemon V2 · /.test(O[2]) && lines.length === 1, 'the cache folders not read: the question AND the daemon stay in the last start\'s form (permanent keys: V2 serves them), the other roads with them, said once by its id', { O, lines });
    const back = await go(mm, o); ok(/^lsf V2 both, daemon V2 both · /.test(back) && (await rest(mm, o)) === 'lsf V2 both, lsf V2 both, cat V2 both, lsf V2 both, direct V2 both', '…read at the next start: the switch is given, the question asked once in that form, and what V2 serves stays on V2', back);
    const sts = s3(mm, { sessionToken: 'made-up-t' }), first = await go(mm, sts, { names: null });
    ok(first === 'lsf · 1 look(s)' && /temporary-credential \(STS\)/.test(String(mm._errors.get(sts.id))) && /^lsf both, daemon both · /.test(await go(mm, sts)), 'temporary keys and the folders not read: signed as before, so refused behind such a proxy with its sentence, no daemon started; the next connect reads and is served', first);
    // THE VERDICT IS ONE FORM's (主开发 r15350's cure): fine with the switch says nothing of the same program without it
    const formed = async (M) => { const x = world(M), h = s3(x), a = await go(x, h), k = kept(h), b = await go(x, h, { names: null }); return { a, k, b, k2: kept(h) }; };   // its first start never came up, the next one may not have the switch
    const F = await formed(MOUNTS), ONE = await formed(MC.load('src/mounts.js', anchored(MSRC, '(prog && bare ? `${prog} bare` : prog)', 'prog', 'one verdict for both forms'), 'oneform'));
    ok(/^lsf both, daemon both · /.test(F.a) && F.k === `false/${NEWER} bare` && /^lsf, lsf V2, daemon V2 · /.test(F.b) && F.k2 === `true/${NEWER}`, 'judged fine WITH the switch, then a start without it: asked again in that form, and V2 serves it', F);
    ok(/^daemon · /.test(ONE.b), 'RED: with one verdict for both forms the daemon starts on a signature such a proxy refuses, and nobody asked', ONE);
    const slow = s3(mm), L = await go(mm, slow, { names: (n) => (n === 2 ? null : []) });
    ok(/^lsf both, lsf, lsf V2, daemon V2 · /.test(L) && kept(slow) === `true/${NEWER}`, 'the second ask, at the rename, not answered: the start is made again without the switch — its question in that form too', L);
    Object.assign(plan, PROXY, { bare: NOT }); const refused = await mm._probeBackendAccess(t);
    ok(refused === 'denied', 'the access check under a verdict of the form it signs in: a refused signature is «denied»', refused);
    const odd = s3(mm); await go(mm, odd); odd.cacheNote = { salt: 's', name: 'VS{odd}', of: null, sure: false };
    const N = await go(mm, odd, { names: ['VS{odd}'] }), N2 = await go(mm, odd, { names: [] });
    ok(!/both/.test(N) && said.some((l) => l.includes(odd.id) && /is not known for certain/.test(l)) && /daemon( V2)? both/.test(N2), 'a last start whose folder is not known for certain: its form stays while a folder stands; none stands: given', { N, N2 });
    // 主开发 r15372 (f), (c), (e)
    const folders = async (M) => {
      const x = world(M), m = s3(x), told = (re) => said.some((l) => l.includes(m.id) && re.test(l)), out = {}; await go(x, m);
      const { env, remote } = x._rcloneFor(m), older = CARRY.folderName(env, [FLAG]), whose = CARRY.whoseOf(env, remote, 's'), last = (of, names) => { m.v2Auth = false; m.cacheNote = { salt: 's', name: 'VS{lasts}', of, sure: true }; return go(x, m, { names }); };
      out.other = await last('another storage', ['VS{lasts}']); out.otherBeside = await last('another storage', ['VS{lasts}', older]);
      out.beside = await last(whose, [older]); out.said = told(/a start without the new switch opens stands there/); out.gone = await last(whose, []); out.bare = !!(m.cacheNote.next && m.cacheNote.next.bare);
      return { ...out, whose: !!whose };
    };
    const A = await folders(MOUNTS), withIt = (s) => /daemon( V2)? both/.test(s), without = (s) => /daemon( V2)? ·/.test(s);
    ok(A.whose && withIt(A.other) && without(A.otherBeside), 'the last start\'s folder stands and held a storage known to be another one: the switch is given, nothing of this one waits there — but not where the folder the older form opens stands too', A);
    ok(without(A.beside) && A.said && withIt(A.gone) && A.bare, 'the last start\'s folder is gone and the one the older form opens stands: the older form is kept, said by its reason; neither stands: given', A);
    const SAME = await folders(MC.load('src/mounts.js', anchored(MSRC, 'other: known && by.of !== of }', 'other: false }', 'another storage read as not known'), 'other')), PAST = await folders(MC.load('src/mounts.js', anchored(anchored(MSRC, 'now, names, older });', 'now, names });', 'the older form\'s folder not asked for'), 'older: first ? older : null });', 'older: null });', 'nor at the rename'), 'past'));   // stale-pins: kept — the form before round 444's cure, planted in the red copy
    ok(without(SAME.other) && withIt(PAST.beside), 'RED ×2: another storage\'s folder keeps this one from the switch; the older form\'s folder, never asked for, is left behind', { SAME, PAST });
    const handed = async (M) => { const x = world(M), m = s3(x), argv = x._mountArgv; x._mountArgv = function (...a) { return argv.apply(this, a).filter((y) => y !== BARE); }; const w = await go(x, m), n = m.cacheNote.next; return { w, bare: n.bare === true, name: n.name === CARRY.folderName(x._rcloneFor(m).env, [FLAG]) }; };   // an argv that does not hold the switch after all
    const H = await handed(MOUNTS), HR = await handed(MC.load('src/mounts.js', anchored(MSRC, 'const bare = args.some((a) => String(a).startsWith(`--${SIGN_BARE}=`));', 'const bare = this._rcloneHasFlag(SIGN_BARE);', 'the note by what was meant'), 'meant'));
    ok(/daemon · /.test(H.w) && !H.bare && H.name && HR.bare && HR.name, 'the note says how the start signed by what its argv held; RED: by what was meant, it names the older form\'s folder and calls it the newer one\'s', { H, HR });
    const lone = world(), older = s3(lone); Object.assign(plan, PROXY, { help: '--use-accept-encoding-gzip --rc-addr' }); await start(lone, older);
    ok(asks.length > 0 && asks.every((x) => !x.argv.includes(BARE)), 'a program that does not know the switch is never handed it', words(asks));

    const YES = "if (v === 'yes' || v === 'none') return true;", blind = anchored(MSRC, YES, 'return true;', 'folders not read taken for empty');
    const BLIND = MC.load('src/mounts.js', anchored(blind, "if (kept && first) { m.cacheNote = note; this._save(); return 'again'; }", '', 'the switch not taken back at the rename'), 'blind'), b1 = world(BLIND), B1 = await go(b1, s3(b1), { names: null });
    ok(/^lsf both, daemon both · /.test(B1), 'RED: not read taken for «empty», the switch is given over folders nobody looked at', B1);
    const NEVER = MC.load('src/mounts.js', anchored(MSRC, 'this._cacheNames(this._cacheDirOf(m), { fresh })', 'this._cacheNames(this._cacheDirOf(m))', 'a storage never started asked as any other'), 'never'), b3 = world(NEVER), n3 = s3(b3, { sessionToken: 'made-up-t' }), B3 = [await go(b3, n3), await go(b3, n3)];   // stale-pins: kept — the form before round 441's cure, planted in the red copy
    ok(B3.every((x) => x === 'lsf · 1 look(s)') && n3.cacheDir === undefined, 'RED: a brand-new storage\'s missing folder read as «not read» — no connect ever makes it, and temporary keys never connect', B3);
    const APART = MC.load('src/mounts.js', anchored(MSRC, '...signFlags(this, m, bare)], { ...env, ...extraEnv }, 20000)', '...signFlags(this, m)], { ...env, ...extraEnv }, 20000)', 'the question asked in another form than the daemon\'s'), 'apart'), b2 = world(APART), B2 = await go(b2, s3(b2), { names: null });   // stale-pins: kept — the form before the switch, planted in the red copy
    ok(/^lsf both, daemon · /.test(B2), 'RED: the question asked with the switch, the daemon started without it — judged fine by a form it does not sign in', B2);
  } finally { console.warn = hear; Object.assign(plan, { version: NOW, v4: FINE, v2: FINE, bare: null, names: [], help: '--use-accept-encoding-gzip --rc-addr' }); }
}

console.warn = quiet;
report();
