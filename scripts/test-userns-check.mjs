#!/usr/bin/env node
// ROW B-51c6 (lane bl-jobs; 主开发 r6683): THE ONE-POD CHECK SCRIPT (deploy/helm/vibespace-user/userns-check.mjs) — PURE over
// stand-in probes: nothing here runs for real (no sudo, no unshare, no browser, no request, no record file). Each law with its RED
// (an anchored mutant copy of the script, or a mutant of its text judged by the same law):
//   §1 the maps: the node's own, the pod's own, the edge «0 0 65536» (RED: the pod's map judged without its outside id)
//   §2 the mount table by kind: the operations log's own mount apart from «My storage» (RED: every ceph mount counted as storage)
//   §3 the verdicts on whole stand-in pods — before (the switch off), after (on) against the record; each fault NOT as expected;
//      a function the release lacks «does not apply here», and one the record had applies again after (RED: the access test by its count)
//   §4 the run: «before» writes ONE file, the record, and only with the node's map; «after» writes nothing (RED: the map's guard dropped)
//   §5 the one exception: each browser command gets its own temp folder as profile AND home, removed even on a throw; --no-browser
//      runs neither; the real probe removes only a folder of its own (RED: the removal out of the finally)
//   §6 the commands it runs: exactly the list's, each an argument list, bounded; the access loop only tests (RED: a write in the loop)
//   §7 the text laws: one write call, one temp folder, one request (the loopback's sign-in page), one runner, no vendor program,
//      no detail of a real cluster, no module load (RED for each: a mutant of the text)
//   §8 the page names it as the first step, and «after» after the switch (RED: the order swapped)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { createRequire } from 'node:module';
import { harnessNames } from './harness-fences.mjs';
import * as C from '../deploy/helm/vibespace-user/userns-check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const REL = 'deploy/helm/vibespace-user/userns-check.mjs';
const SRC = fs.readFileSync(path.join(ROOT, REL), 'utf8');
const PAGE = fs.readFileSync(path.join(ROOT, 'deploy/README.md'), 'utf8');
const MC = mutantCopies('userns-check', ROOT);
const mutantOf = async (src, tag) => import(pathToFileURL(MC.write(REL, src, tag)).href);
const V = C.VERDICT;
// THE VENDOR PROGRAMS, read off the REAL harness registry (src/harnesses) — never a hand list: a harness added joins the law by itself
const VENDOR = createRequire(import.meta.url)('../src/harnesses/index.js').list().map(harnessNames).filter((h) => h.program).flatMap((h) => h.keys);
const VENDOR_RE = new RegExp(`\\b(?:${VENDOR.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'i');

// ── the stand-in pod ────────────────────────────────────────────────────────────────────────────────────────────────────────
const HOME = '/home/u';
const OFFMAP = '         0          0 4294967295\n';
const ONMAP = '         0    1179648      65536\n';
const CAPS = 'CapEff:\t000001ffffffffff\nCapBnd:\t000001ffffffffff\n';
const ROW = { root: 'overlay / overlay rw 0 0', pts: 'devpts /dev/pts devpts rw 0 0', rclone: 'remote: /home/u/mnt/r fuse.rclone rw 0 0', portal: 'portal /home/u/run/doc fuse.portal rw 0 0', gvfs: 'gvfsd-fuse /home/u/run/gvfs fuse.gvfsd-fuse rw 0 0', storage: 'cephmon:/ /home/u/storage ceph rw 0 0', opslog: 'cephmon:/ops /var/opslog ceph rw 0 0' };
const table = (...names) => names.map((n) => ROW[n]).join('\n') + '\n';
const BASE = table('root', 'pts', 'rclone', 'portal', 'gvfs');
const ALL = table('root', 'pts', 'rclone', 'portal', 'gvfs', 'storage', 'opslog');
const TUN = { '/sys/class/net/tailscale0/operstate': 'unknown\n', '/sys/class/net/tailscale0/carrier': '1\n' };
function pod({ on = false, faults = {}, env = {}, exists = [], mounts = BASE, files = {}, browserThrows = false } = {}) {
  const calls = [], temps = [], removed = [];
  const f = (k, d) => (k in faults ? faults[k] : d);
  const map = f('map', on ? ONMAP : OFFMAP);
  const read = { '/proc/self/uid_map': map, '/proc/self/gid_map': f('gidMap', map), '/proc/self/mounts': mounts, ...files };
  const answer = (cmd, args) => {
    const k = [cmd, ...args].join(' ');
    if (k.startsWith('stat -c %u:%g ')) return { status: 0, stdout: f('owner', '1000:1000') + '\n' };
    if (k === 'stat -c %u:%a ' + C.APP_HELPER) return { status: 0, stdout: '0:755\n' };
    if (k.startsWith('stat -c %u ')) return { status: 0, stdout: f('maskOwner', on ? '65534' : '0') + '\n' };
    if (k === 'sudo -n id -u') return { status: 0, stdout: f('rootId', '0') + '\n' };
    if (k === 'sudo -n cat /proc/self/uid_map') return { status: 0, stdout: f('rootMap', map) };
    if (k === 'sudo -n sh -c ' + C.ACCESS_LOOP) return { status: 0, stdout: C.ACCESS_FILES.map((p) => `${f('writable', null) === p ? 'WRITABLE' : 'not writable'} ${p}`).join('\n') + '\n' };
    if (k === 'sudo -n grep -E ^Cap(Eff|Bnd) /proc/self/status') return { status: 0, stdout: f('caps', CAPS) };
    if (k === 'unshare ' + C.NESTED.join(' ')) return f('nested', on) ? { status: 0, stdout: '', stderr: '' } : { status: 1, stdout: '', stderr: 'unshare: mount /proc failed: Operation not permitted\n' };
    if (cmd === C.CHROMIUM_WRAPPER || cmd === C.CHROMIUM_BINARY) {
      if (browserThrows) throw new Error('the stand-in browser threw');
      return cmd === C.CHROMIUM_BINARY && !f('ownSandbox', on) ? { status: 1, stdout: '', stderr: 'noise\n[1:1:FATAL] No usable sandbox!\n' } : { status: 0, stdout: '<html><head></head><body></body></html>\n' };
    }
    return { status: 127, stdout: '', stderr: 'no stand-in for ' + k };
  };
  const probe = {
    home: HOME, env,
    read: (p) => read[p] ?? '',
    readlink: (p) => (p === '/proc/self/fd/0' ? f('tty', '/dev/pts/3') : null),
    exists: (p) => [C.CHROMIUM_WRAPPER, C.CHROMIUM_BINARY, ...exists].includes(p),
    run: (cmd, args, opts) => { calls.push({ cmd, args: [...args], opts }); return answer(cmd, args); },
    login: async (url) => { calls.push({ cmd: 'fetch', args: [url] }); return f('login', 200); },
    mkTemp: () => { const d = `/tmp/${C.TEMP_PREFIX}${temps.length}`; temps.push(d); return d; },
    rmTemp: (d) => { removed.push(d); },
  };
  return { probe, calls, temps, removed };
}
const FULL = { env: { VIBESPACE_CEPHFS_MONS: 'cephmon', VIBESPACE_OPSLOG_CEPHFS_MONS: 'cephmon', VIBESPACE_APP_SYSTEM: '1' }, exists: [C.APP_HELPER, '/dev/net/tun', '/sys/class/net/tailscale0'], mounts: ALL, files: TUN };
const factsOf = async (o, opt) => C.gather(pod(o).probe, opt);
const rowOf = (rows, name) => rows.find((r) => r.name.startsWith(name)) || { verdict: 'MISSING', reply: '' };
const bads = (rows) => rows.filter((r) => r.verdict === V.bad).map((r) => r.name);
const nas = (rows) => rows.filter((r) => r.verdict === V.na).map((r) => r.name.split(' ')[0] + ' ' + r.name.split(' ').slice(1, 4).join(' '));

// ── §1 the maps ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§1 the maps');
{
  const h = C.parseMap(OFFMAP), p = C.parseMap(ONMAP), edge = C.parseMap('0 0 65536\n');
  ok(h.host === true && h.first === C.HOST_MAP, 'the node\'s own map, padded as the kernel prints it, reads as the node\'s', h);
  ok(p.host === false && p.root === 1179648 && p.range === 65536 && C.podMap(p) === true, 'the pod\'s own map: its inside 0 is an outside id of its own over 65536 ids', p);
  ok(C.podMap(edge) === false && C.podMap(h) === false && C.podMap(C.parseMap('')) === false, 'the edge «0 0 65536» (the inside 0 IS the node\'s 0), the node\'s map and an unreadable one are NOT the pod\'s');
  ok(C.podMap(C.parseMap('0 1179648 4294967295')) === false, 'a range other than the pod\'s 65536 is not the pod\'s map');
  const red = await mutantOf(anchored(SRC, 'Number.isInteger(p.root) && p.root >= POD_RANGE && ', '', 'the pod\'s map judged without its outside id'), 'red-map');
  ok(red.podMap(red.parseMap('0 0 65536\n')) === true, 'RED: judged without its outside id, the edge «0 0 65536» passes as the pod\'s map (the law above bites)');
}

// ── §2 the mount table by kind ─────────────────────────────────────────────────────────────────────────────────────────────
console.log('§2 the mount table by kind');
{
  const m = C.mountsByKind(ALL);
  ok(m.rclone === 1 && m.portal === 1 && m.gvfs === 1 && m.storage === 1 && m.opslog === true, 'each kind counted by its type field; the operations log\'s ceph mount apart from «My storage»', m);
  const moved = C.mountsByKind(table('storage'), { opslogDir: '/home/u/storage' });
  ok(moved.storage === 0 && moved.opslog === true, 'the operations log\'s folder is the one the release names', moved);
  ok(C.mountsByKind('').rclone === 0 && C.mountsByKind('garbage').storage === 0 && C.mountsByKind(table('root', 'pts')).opslog === false, 'an empty or odd table counts nothing');
  const red = await mutantOf(anchored(SRC, 'ceph.filter((f) => f[1] !== opslogDir).length', 'ceph.length', 'every ceph mount counted as storage'), 'red-ceph');
  ok(red.mountsByKind(ALL).storage === 2, 'RED: with every ceph mount counted, the operations log\'s own mount passes as «My storage» (the law above bites)');
}

// ── §3 the verdicts ────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§3 the verdicts');
{
  const off = await factsOf({});
  const record = { at: 'then', facts: off };
  const b0 = C.verdicts(off, 'before');
  ok(b0.length === 19 && bads(b0).length === 0, `before, the switch off: every line as expected or not applying (${b0.length} lines)`, bads(b0));
  ok(JSON.stringify(nas(b0)) === JSON.stringify(['(a)6 the app system\'s', '(a)6 «My storage» on', '(a)6 the operations log\'s', '(a)9 the tun device']), 'a release with none of the app system, CephFS, the operations log or tun: those four lines «does not apply here»', nas(b0));
  ok(rowOf(b0, '(a)13').verdict === V.ok && /^exit 1 — unshare: mount \/proc failed/.test(rowOf(b0, '(a)13').reply), 'before: the nested sandbox fails, as the list says (the cause in row B-7024), its word in the reply', rowOf(b0, '(a)13'));
  const onBefore = C.verdicts(await factsOf({ on: true }), 'before');
  ok(rowOf(onBefore, '(b)1 the pod\'s uid map').verdict === V.bad, '«before» run with the switch already on: the uid map line is NOT as expected', rowOf(onBefore, '(b)1'));
  const a0 = C.verdicts(await factsOf({ on: true }), 'after', record);
  ok(a0.length === 19 && bads(a0).length === 0 && nas(a0).length === 4, 'after, the switch on, against the record: every line as expected or not applying', bads(a0));
  const FAULTS = [
    ['the node\'s map although switched on', { map: OFFMAP }, ['(b)1 the pod\'s uid map', '(b)1 the pod\'s gid map']],
    ['the edge «0 0 65536»', { map: '0 0 65536\n' }, ['(b)1 the pod\'s uid map', '(b)1 the pod\'s gid map']],
    ['a gid map of the node', { gidMap: OFFMAP }, ['(b)1 the pod\'s gid map']],
    ['root mapped otherwise', { rootMap: OFFMAP }, ['(b)2']],
    ['a masked file owned by 0', { maskOwner: '0' }, ['(b)3']],
    ['core_pattern WRITABLE', { writable: '/proc/sys/kernel/core_pattern' }, ['(b)4']],
    ['the capability sets changed', { caps: 'CapEff:\t0000000000000000\nCapBnd:\t000001ffffffffff\n' }, ['(b)5']],
    ['the volume\'s owners changed', { owner: '65534:65534' }, ['(a)4']],
    ['no sign-in page', { login: 'no answer' }, ['(a)1']],
    ['a sign-in reply other than the recorded one', { login: 302 }, ['(a)1']],
    ['a server error on the sign-in page', { login: 503 }, ['(a)1']],
    ['root not reached', { rootId: '' }, ['(a)5']],
    ['not a terminal', { tty: null }, ['(a)8']],
    ['the nested sandbox still failing', { nested: false }, ['(a)13']],
  ];
  for (const [what, faults, want] of FAULTS) {
    const rows = C.verdicts(await factsOf({ on: true, faults }), 'after', record), got = bads(rows);
    ok(got.length === want.length && want.every((w) => got.some((g) => g.startsWith(w))), `after with ${what}: exactly ${want.join(' + ')} NOT as expected`, got);
  }
  { // r6847: another provider's sign-in answers a REDIRECT on the loopback — expected before (below 500, recorded), compared after
    const red302 = await factsOf({ faults: { login: 302 } });
    ok(rowOf(C.verdicts(red302, 'before'), '(a)1').verdict === V.ok && rowOf(C.verdicts(await factsOf({ faults: { login: 503 } }), 'before'), '(a)1').verdict === V.bad && rowOf(C.verdicts(await factsOf({ faults: { login: 'no answer' } }), 'before'), '(a)1').verdict === V.bad,
      '(a)1 before: a redirect (another provider\'s sign-in) is as expected; a server error or no answer is not');
    ok(rowOf(C.verdicts(await factsOf({ on: true, faults: { login: 302 } }), 'after', { facts: red302 }), '(a)1').verdict === V.ok, '(a)1 after: the same reply as recorded is as expected');
  }
  const noMounts = C.verdicts(await factsOf({ on: true, mounts: table('root', 'pts') }), 'after', record);
  ok(JSON.stringify(bads(noMounts).map((n) => n.split(' (')[0])) === JSON.stringify(['(a)6 the folder mounts', '(a)6 the files service and the document portal']) && /add one in Storage → Mounts/.test(rowOf(noMounts, '(a)6 the folder').reply) && /open a desktop app/.test(rowOf(noMounts, '(a)6 the files').reply), 'no folder mount, no desktop app: both lines NOT as expected, each reply saying what to do first', bads(noMounts));
  const fullOff = await factsOf(FULL);
  const bf = C.verdicts(fullOff, 'before');
  ok(bads(bf).length === 0 && nas(bf).length === 0, 'a release with every function, switch off: no line «does not apply here», none NOT as expected', { bad: bads(bf), na: nas(bf) });
  const refused = C.verdicts(await factsOf({ on: true }), 'after', { facts: fullOff });
  const four = ['(a)6 the app system\'s', '(a)6 «My storage»', '(a)6 the operations log\'s', '(a)9 the tun device'];
  ok(four.every((w) => rowOf(refused, w).verdict === V.bad) && bads(refused).length === 4, 'after, the pod\'s own variables and devices gone: the four apply THROUGH THE RECORD and are NOT as expected', bads(refused));
  ok(['(a)6 «My storage»', '(a)6 the operations log\'s', '(a)9 the tun device'].every((w) => /refused ⇒ the switch stays OFF for every release with/.test(rowOf(refused, w).reply)), 'each refused kernel mount or device says the switch stays OFF for every such release', four.map((w) => rowOf(refused, w).reply));
  const own = C.verdicts(await factsOf({ on: true, faults: { ownSandbox: false } }), 'after', { facts: await factsOf({ faults: { ownSandbox: true } }) });
  ok(rowOf(own, '(a)7 the headless browser in its own').verdict === V.bad && /No usable sandbox/.test(rowOf(own, '(a)7 the headless browser in its own').reply), 'the browser\'s own sandbox working before and not after: NOT as expected, Chrome\'s own word in the reply');
  ok(rowOf(a0, '(a)7 the headless browser in its own').verdict === V.ok && /^no page \(exit 1\) — \[1:1:FATAL\] No usable sandbox!$/.test(rowOf(b0, '(a)7 the headless browser in its own').reply), 'its own sandbox failing both times is written down, not a fault', rowOf(b0, '(a)7 the headless browser in its own').reply);
  const red = await mutantOf(anchored(SRC, "named && acc.every((l) => l.startsWith('not writable '))", 'named', 'the access test judged by its count'), 'red-access');
  const redRows = red.verdicts(await factsOf({ on: true, faults: { writable: '/proc/sysrq-trigger' } }), 'after', record);
  ok(rowOf(redRows, '(b)4').verdict === red.VERDICT.ok, 'RED: judged by its count alone, a WRITABLE line passes the access test (the law above bites)');
}

// ── §4 the run ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§4 the run');
const runOf = async (M, argv, podOpts, { record = null } = {}) => {
  const p = pod(podOpts), lines = [], writes = [];
  const code = await M.main(argv, { probe: p.probe, log: (l) => lines.push(l), write: (f, s) => writes.push([f, s]), read: (f) => { if (record === null) throw new Error('ENOENT ' + f); return record; }, now: () => 'the time' });
  return { code, lines, writes, calls: p.calls, temps: p.temps, removed: p.removed };
}
{
  const b = await runOf(C, ['before'], {});
  ok(b.code === 0 && b.writes.length === 1 && b.writes[0][0] === path.join(HOME, C.RECORD_NAME), '«before» with the switch off writes ONE file — the record in the user\'s home', b.writes.map((w) => w[0]));
  const rec = JSON.parse(b.writes[0][1]);
  ok(rec.at === 'the time' && C.parseMap(rec.facts.uidMap).host === true && Array.isArray(rec.facts.access), 'the record carries the facts read, with their time');
  ok(b.lines.length === 19 + 2 && b.lines.slice(0, 19).every((l) => /^\([ab]\)\d+ .+ · .+ · (as expected|NOT as expected|does not apply here)$/.test(l)), 'ONE LINE A CHECK: the list\'s number and name · the reply · the verdict; then the record line and the person\'s steps', b.lines.slice(0, 3));
  ok(/^recorded: \/home\/u\/\.vibespace-userns-check\.json — the only file this check writes$/.test(b.lines[19]) && b.lines[20] === C.PERSON_STEPS, 'it says where it recorded, then ends with what it cannot do');
  ok(/a real conversation that survives a restart/.test(C.PERSON_STEPS) && /a real update in place/.test(C.PERSON_STEPS) && /own sandbox/.test(C.PERSON_STEPS), 'the two things it cannot do — a real conversation (with the agent CLI\'s own sandbox) and a real update — are said at its end');
  const bOn = await runOf(C, ['before'], { on: true });
  ok(bOn.code === 1 && bOn.writes.length === 0 && bOn.lines.some((l) => /^NOT recorded: the uid map is not the node's own/.test(l)), '«before» with the switch already on records NOTHING and says why', bOn.lines.slice(-3));
  const a = await runOf(C, ['after'], { on: true }, { record: b.writes[0][1] });
  ok(a.code === 0 && a.writes.length === 0 && a.lines.length === 19 + 1, '«after» compares and writes nothing', { code: a.code, writes: a.writes.length, n: a.lines.length });
  const aw = await runOf(C, ['after'], { on: true, faults: { writable: '/proc/sys/vm/drop_caches' } }, { record: b.writes[0][1] });
  ok(aw.code === 1 && aw.writes.length === 0 && aw.lines.some((l) => /^STOP — a file the masks hid is WRITABLE/.test(l)), 'a WRITABLE line after the switch: exit 1 and a STOP line naming the way back');
  const ah = await runOf(C, ['after'], { on: false }, { record: b.writes[0][1] });
  ok(ah.code === 1 && ah.lines.some((l) => /platform's user-namespace feature is off, and \(a\) proves nothing/.test(l)), '«after» on the node\'s map: says the platform\'s feature is off and (a) proves nothing');
  const none = await runOf(C, ['after'], { on: true });
  ok(none.code === 2 && none.writes.length === 0 && none.calls.length === 0 && /run «before» first/.test(none.lines[0]), '«after» with no record: exit 2, nothing read, nothing written');
  for (const argv of [[], ['now'], ['before', '--yes'], ['after', 'before']]) {
    const u = await runOf(C, argv, {});
    ok(u.code === 2 && u.calls.length === 0 && u.writes.length === 0 && u.lines[0] === C.USAGE, `a wrong call ${JSON.stringify(argv)}: the usage, exit 2, nothing run`);
  }
  const red = await mutantOf(anchored(SRC, 'if (host) { write(file', 'if (true) { write(file', 'the map\'s guard dropped'), 'red-guard');
  const rb = await runOf(red, ['before'], { on: true });
  ok(rb.writes.length === 1, 'RED: without the map\'s guard, «before» with the switch on overwrites the record (the law above bites)');
}

// ── §5 the one exception ───────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§5 the one exception: the browser\'s throwaway profile');
{
  const p = pod({ on: true });
  await C.gather(p.probe);
  const bc = p.calls.filter((c) => c.cmd === C.CHROMIUM_WRAPPER || c.cmd === C.CHROMIUM_BINARY);
  ok(p.temps.length === 2 && JSON.stringify(p.removed) === JSON.stringify(p.temps) && bc.length === 2, 'two browser commands, two temp folders, both removed', { temps: p.temps, removed: p.removed });
  ok(bc.every((c, i) => c.args.includes(`--user-data-dir=${p.temps[i]}`) && c.opts.env.HOME === p.temps[i] && c.opts.env.XDG_CONFIG_HOME.startsWith(p.temps[i] + '/') && c.opts.env.XDG_CACHE_HOME.startsWith(p.temps[i] + '/')), 'each one\'s profile AND home AND caches are its own temp folder — nothing lands in the user\'s home');
  ok(bc[0].cmd === C.CHROMIUM_WRAPPER && bc[0].args.includes('--no-sandbox') && bc[1].cmd === C.CHROMIUM_BINARY && !bc[1].args.includes('--no-sandbox'), 'the list\'s two commands: the wrapper with --no-sandbox; the program itself without it (the wrapper adds it through /etc/chromium.d)');
  const t = pod({ on: true, browserThrows: true });
  let threw = false; try { await C.gather(t.probe); } catch { threw = true; }
  ok(threw && t.temps.length === 1 && JSON.stringify(t.removed) === JSON.stringify(t.temps), 'a browser command that throws: its temp folder is removed all the same', { temps: t.temps, removed: t.removed });
  const n = await runOf(C, ['before', '--no-browser'], {});
  ok(n.temps.length === 0 && !n.calls.some((c) => /chrom/.test(c.cmd)) && n.lines.includes('(a)7 the two headless-browser commands were not run (--no-browser)'), '--no-browser: no temp folder, no browser, and it says so');
  const absent = pod({}); absent.probe.exists = () => false;
  ok(C.browserReply(absent.probe, C.CHROMIUM_BINARY, true) === `absent (${C.CHROMIUM_BINARY})` && absent.temps.length === 0, 'no browser program: «absent», no temp folder made');
  ok(C.isOwnTemp('/tmp/vs-userns-check-a1B2c3', '/tmp') === true, 'the real probe removes a folder right under the temp root by its prefix');
  for (const d of ['/tmp', '/tmp/vs-userns-check-', '/tmp/x/vs-userns-check-a', '/home/u', '/tmp/vs-userns-check-a/../../home/u', '/tmp/other-a', '', null]) ok(C.isOwnTemp(d, '/tmp') === false, `…and nothing else: ${JSON.stringify(d)}`);
  ok(/rmTemp: \(dir\) => \{ if \(isOwnTemp\(dir, tmp\)\) fs\.rmSync\(dir, \{ recursive: true, force: true \}\); \}/.test(SRC), 'the real probe\'s ONE removal stands behind that test');
  const red = await mutantOf(anchored(SRC, '} finally { probe.rmTemp(dir); }', '} finally { }', 'the removal out of the finally'), 'red-finally');
  const r = pod({ on: true }); await red.gather(r.probe);
  ok(r.temps.length === 2 && r.removed.length === 0, 'RED: with the removal out of the finally, the temp folders stay (the law above bites)');
}

// ── §6 the commands ────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§6 the commands it runs');
const loopLaw = (loop) => !/[<>|`&]|\$\(/.test(loop) && /\btest -w "\$f"/.test(loop) && (loop.match(/\b(echo|test|printf|tee|dd|cat|cp|sh|bash|sysctl|mount)\b/g) || []).every((w) => w === 'echo' || w === 'test');
{
  const p = pod({ ...FULL, faults: {}, on: true });
  await C.gather(p.probe);
  const tmpOf = (a) => a.map((x) => x.replace(/\/tmp\/vs-userns-check-\d+/, '<tmp>'));
  const got = p.calls.map((c) => [c.cmd, ...tmpOf(c.args)].join(' '));
  const want = ['fetch http://127.0.0.1:3456/login', 'stat -c %u:%g /home/u', 'stat -c %u:%g /home/u/.vibespace', 'stat -c %u:%g /home/u/vibespace', 'sudo -n id -u',
    `stat -c %u:%a ${C.APP_HELPER}`, `unshare ${C.NESTED.join(' ')}`, 'sudo -n cat /proc/self/uid_map', 'stat -c %u /proc/sysrq-trigger', 'stat -c %u /proc/kcore', 'stat -c %u /proc/sys/kernel/core_pattern',
    `sudo -n sh -c ${C.ACCESS_LOOP}`, 'sudo -n grep -E ^Cap(Eff|Bnd) /proc/self/status',
    '/usr/bin/chromium --headless=new --no-sandbox --user-data-dir=<tmp> --dump-dom about:blank', '/usr/lib/chromium/chromium --headless=new --user-data-dir=<tmp> --dump-dom about:blank'];
  ok(JSON.stringify(got) === JSON.stringify(want), `exactly the list's commands, in order (${got.length}) — the app system only looked at, never entered (entering it writes into it)`, got);
  ok(p.calls.filter((c) => c.cmd !== 'fetch').every((c) => Number.isInteger(c.opts.timeout) && c.opts.timeout > 0 && c.opts.timeout <= 20000), 'every command bounded (5 s; the browser 20 s)');
  ok(p.calls.filter((c) => c.cmd === 'sudo').every((c) => ['id', 'cat', 'sh', 'grep'].includes(c.args[1])), 'root runs only id, cat, grep and the access loop');
  ok(JSON.stringify(C.ACCESS_LOOP.split(' ').filter((w) => w.startsWith('/')).map((w) => w.replace(/;$/, ''))) === JSON.stringify(C.ACCESS_FILES) && loopLaw(C.ACCESS_LOOP), 'the access loop only TESTS (test -w) and echoes — no redirect, no pipe, no writer', C.ACCESS_LOOP);
  ok(JSON.stringify(C.ACCESS_FILES) === JSON.stringify(['/proc/sysrq-trigger', '/proc/sys/kernel/core_pattern', '/proc/sys/vm/drop_caches', '/proc/sys/kernel/modprobe']) && JSON.stringify(C.OWNER_FILES) === JSON.stringify(['/proc/sysrq-trigger', '/proc/kcore', '/proc/sys/kernel/core_pattern']), 'the files are the list\'s (b)3 and (b)4, as written');
  ok(C.LOGIN_URL === 'http://127.0.0.1:3456/login', 'the one request is the loopback\'s sign-in page');
  const red = anchored(C.ACCESS_LOOP, 'echo "WRITABLE $f";', 'echo "WRITABLE $f"; echo 1 > "$f";', 'a write in the loop');
  ok(loopLaw(red) === false, 'RED: a write in the loop breaks the loop\'s law (the law above bites)');
}

// ── §7 the text laws ───────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§7 the text laws');
const LAW = { write: 'one write call, one temp folder, one removal', door: 'no other door to the files or the network', req: 'one request: the loopback\'s sign-in page', runner: 'one runner, an argument list, no shell of its own', vendor: 'no vendor program', cluster: 'no detail of a real cluster', module: 'no module load' };
function lawsOf(src) {
  const bad = [];
  const writers = [...src.matchAll(/\bfs\.(\w+)\(/g)].map((m) => m[1]).filter((n) => !/^(readFileSync|readlinkSync|existsSync|realpathSync)$/.test(n));
  if (writers.sort().join(',') !== 'mkdtempSync,rmSync,writeFileSync') bad.push(LAW.write);
  if (/['"]node:(fs\/promises|http|https|net|dgram|tls|dns)['"]|\brequire\(/.test(src)) bad.push(LAW.door);
  if ((src.match(/\bfetch\(/g) || []).length !== 1 || (src.match(/\b[a-z][a-z0-9+.-]*:\/\/[^\s'"`]+/g) || []).some((u) => u !== C.LOGIN_URL)) bad.push(LAW.req);
  if ((src.match(/\b(spawnSync|spawn|execSync|exec|execFileSync|execFile|fork)\(/g) || []).join() !== 'spawnSync(' || /shell:\s*true/.test(src)) bad.push(LAW.runner);
  if (VENDOR_RE.test(src)) bad.push(LAW.vendor);
  if ((src.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) || []).some((ip) => ip !== '127.0.0.1') || /\b[\w-]+\.(svc|cluster\.local|internal|corp|lan)\b/i.test(src)) bad.push(LAW.cluster);
  if ((src.match(/modprobe|insmod/g) || []).length !== (src.match(/\/proc\/sys\/kernel\/modprobe/g) || []).length) bad.push(LAW.module);
  return bad;
}
{
  ok(lawsOf(SRC).length === 0, 'the script keeps every text law', lawsOf(SRC));
  ok(VENDOR.length >= 4 && VENDOR.every((k) => typeof k === 'string' && k.length >= 3), `the vendor law knows the registry's agent programs and ids (${VENDOR.length})`, VENDOR);
  const at = 'const isMain = ';
  // each mutant line is BUILT here, so this suite's own text names no writer, no address, no vendor program and no runner call
  const w = (...parts) => parts.join('');
  const MUT = [
    [LAW.write, w('fs.append', 'FileSync(', "'/tmp/x', '');\n")],
    [LAW.door, w('import net from ', "'node:", "net';\n")],
    [LAW.req, w('await fet', "ch('http", '://', "example.com/');\n")],
    [LAW.runner, w('exec', 'Sync(', "'true');\n")],
    [LAW.vendor, w('const v = ', "'cla", "ude';\n")],
    [LAW.cluster, w('const mon = ', "'", ['10', '1', '2', '3'].join('.'), "';\n")],
    [LAW.module, w('const m = ', "'mod", "probe';\n")],
  ];
  for (const [law, line] of MUT) ok(lawsOf(anchored(SRC, at, line + at, law)).includes(law), `RED: «${law}» — a mutant line breaks it`);
}

// ── §8 the page ────────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§8 the page names it as the first step');
const pageLaw = (page) => {
  const start = page.indexOf('## The instance\'s pod in its own user namespace'), end = page.indexOf('\n## ', start + 5);
  const sec = start < 0 ? '' : page.slice(start, end < 0 ? undefined : end);
  const bi = sec.indexOf('userns-check.mjs before'), on = sec.indexOf('--set userNamespace.enabled=true'), ai = sec.indexOf('userns-check.mjs after');
  return bi > 0 && on > bi && ai > on && sec.lastIndexOf('userns-check.mjs before') < on;
};
{
  ok(pageLaw(PAGE), 'deploy/README.md: «before» first, then the switch, then «after»');
  const swapped = anchored(anchored(PAGE, 'userns-check.mjs before', 'userns-check.mjs BEFORE-MOVED', '«before» taken from its place'), '--set userNamespace.enabled=true', '--set userNamespace.enabled=true (then userns-check.mjs before)', '«before» put after the switch');
  ok(pageLaw(swapped) === false, 'RED: the page with «before» after the switch breaks the page\'s law (the law above bites)');
}
report();
