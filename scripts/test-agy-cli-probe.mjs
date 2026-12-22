#!/usr/bin/env node
// THE REAL agy, OFFLINE (lane antigravity-harness; its road since B-2063 unit 1, lane bl-ci, 主开发 r15107): the installed
// Antigravity CLI against the measured record (scripts/fixtures/antigravity-cli-<version>.json) — `--version`, `--help`, and the
// unauthenticated headless start (the OAuth URL on stderr; killed the moment it shows, never left to its 60 s wait).
// THE FENCE: every run is inside `bwrap --unshare-net` (loopback only) with a scratch HOME and NO D-Bus session bus, so no connection of
// its own leaves the box and no keyring is touched; nothing is signed in and no prompt reaches anyone. What it does not cover: a unix
// socket kept outside /tmp and /run/user (the system bus) is still there. Heavy: it runs a real program.
// WHO RUNS IT: a row of scripts/scratch.mjs REAL_CLI_ALLOW and `handed: 'cli-fence'` in scripts/ci.mjs — one box row on the
//   coordinator's word, never a lane's or the kit's. The program is the one the run NAMES (the handed VS_AGY_BIN), else the first
//   usable one the handed env holds. VS_NO_REAL_CLI=1 ⇒ a counted SKIP by name; named and not there (or no sandbox to run it in) ⇒ RED;
//   not named and none found ⇒ a counted SKIP. The fence covers /tmp and /run/user with empty folders: a program kept there is not
//   usable, and a named one is said so.
// ANY VERSION IS JUDGED (the rule CHANGED here: «the fixture is per version» skipped the whole suite on every version after 1.4.3 —
//   the CLI updates itself within days). A version with a record of its own is measured against it, any other against the NEWEST
//   record, and one line says «agy X, measured against Y». So a red here can come with no byte of the tree moved: the program did.
// THE RECORD: `node scripts/test-agy-cli-probe.mjs --record` runs the same starts in the same fence and prints them to stdout as a
//   record of that version (scripts/lib/agy-cli-record.mjs, PURE): version, help, the refusal on a pipe, and what `-p /help` answers.
//   The sign-in link is printed without its query, no person's or machine's name or folder is (hiddenOf), and nothing at all is printed
//   while a piece of the link or such a folder is left. Every other word goes to stderr. Exit 0 printed · 2 not run (the reason said) · 3 not printed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';
import { createRequire } from 'node:module';
import { scratchDir, handedCliCandidates, handedCliNamed, fencedProgram, fencedVerdict } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { statedVersion, planFor, recordFile, helpOf, missingFlags, newFlags, cutLinks, hiddenOf, startOf, recordOf, printedRecord } from './lib/agy-cli-record.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const FIXTURES = path.join(REPO, 'scripts/fixtures');
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 500) : '')); } };
const which = (c) => { const r = spawnSync('sh', ['-c', `command -v ${c}`], { encoding: 'utf8' }); return (r.stdout || '').trim() || null; };
// THE PROGRAM (scripts/scratch.mjs, the fenced suites' form): under the switch the accessor is not even asked
const NO_REAL_CLI = process.env.VS_NO_REAL_CLI === '1';
const agyCands = NO_REAL_CLI ? [] : handedCliCandidates('agy');
const agyNamed = NO_REAL_CLI ? null : handedCliNamed('agy');
const covered = (p) => /^\/(?:tmp|run\/user)\//.test(p);   // the fence's own empty folders hide it
const realOf = (p) => { try { return fs.realpathSync(p); } catch { return null; } };
const usableAgy = (c) => { const real = realOf(c); try { const st = fs.statSync(real); return st.isFile() && (st.mode & 0o111) !== 0 && st.size > 10 * 1048576 && !covered(real) ? real : null; } catch { return null; } };   // the program is one file of some 200 MB; a stand-in or a launcher is not it
const agy = fencedProgram({ off: NO_REAL_CLI, named: agyNamed, candidates: agyCands, usable: usableAgy });
const fenced = fencedVerdict({ off: NO_REAL_CLI, named: agyNamed, found: agy });
const sandboxed = fenced.act === 'run' && !!which('bwrap') && spawnSync('bwrap', ['--unshare-net', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', 'true']).status === 0;
const H = scratchDir('agy-probe');
process.on('exit', () => { try { fs.rmSync(H, { recursive: true, force: true }); } catch { } });
const boxed = (args) => ['--unshare-net', '--die-with-parent', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--tmpfs', '/run/user', '--bind', H, H,
  'env', '-i', `HOME=${H}`, 'PATH=/usr/bin:/bin', 'TERM=dumb', `DBUS_SESSION_BUS_ADDRESS=unix:path=${H}/no-bus`, agy, ...args];
const run = (args) => spawnSync('bwrap', boxed(args), { cwd: H, encoding: 'utf8', timeout: 30000 });   // its folder is the scratch home too: never the caller's own
const me = (() => { try { return os.userInfo(); } catch { return {}; } })();   // a user id with no name entry has none
const HIDE = hiddenOf({ scratch: H, program: agy, homes: [me.homedir, process.env.HOME], machine: os.hostname(), user: me.username });
const helpText = () => { const r = run(['--help']); return `${r.stderr || ''}\n${r.stdout || ''}`; };   // 1.4.3 prints it on stderr
/** a start's end, once: its pipes closed, or 2 s after its exit — a child of its own may hold them past it */
const atEnd = (c, done) => { let left = null; c.on('close', (code, sig) => { clearTimeout(left); done(code, sig); }); c.on('exit', (code, sig) => { left = setTimeout(() => done(code, sig), 2000); }); };
/** spawnSync's twin that keeps THIS process's event loop running — an in-process listener must be able to accept a
 *  dial while agy runs (spawnSync blocked it: a dial sat in the backlog and was never counted). */
const runAsync = (cmd, args, { timeoutMs = 30000 } = {}) => new Promise((resolve) => {
  const c = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  c.stdout.on('data', (d) => { stdout += d; }); c.stderr.on('data', (d) => { stderr += d; });
  c.stdin.end();
  const to = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, timeoutMs);
  atEnd(c, (status) => { clearTimeout(to); resolve({ status, stdout, stderr }); });
});
/** one unauthenticated start with its stdin a pipe: ended by itself, killed the moment the OAuth line shows (never its 60 s wait), or
 *  killed after 20 s → { argv, err, out, ms, ended }. `end` closes the pipe at once. */
const pipeStart = (argv, { end = false } = {}) => new Promise((resolve) => {
  const c = spawn('bwrap', boxed(argv), { cwd: H, stdio: ['pipe', 'pipe', 'pipe'] });
  let err = '', out = '', killed = null;
  const t0 = Date.now();
  const kill = (word) => { killed = killed || word; try { c.kill('SIGKILL'); } catch { } };
  c.stdout.on('data', (d) => { out += d; });
  c.stderr.on('data', (d) => { err += d; if (/accounts\.google\.com\/\S*\?/.test(err)) kill('killed at the sign-in link'); });
  c.stdin.on('error', () => { });
  if (end) c.stdin.end();
  const to = setTimeout(() => kill('killed after 20 s'), 20000);
  atEnd(c, (code, sig) => { clearTimeout(to); resolve({ argv, err, out, ms: Date.now() - t0, ended: killed || (sig ? `signal ${sig}` : `exit ${code}`) }); });
});
const STREAM = ['--input-format', 'stream-json', '--output-format', 'stream-json'];
// WHAT THIS RUN DOES: the program's own verdict, then the sandbox's
const NO_BOX = 'no network-less sandbox here (bwrap --unshare-net) — agy is never run with a network';
let why = fenced.act === 'skip' ? fenced.why : null, red = fenced.act === 'red' ? fenced.why : null;
if (red && covered(realOf(agyNamed) || agyNamed)) red += ' — it is kept under /tmp or /run/user, which the fence covers: keep it elsewhere';
if (fenced.act === 'run' && !sandboxed) { if (agyNamed) red = `the run NAMES its program and there is ${NO_BOX}`; else why = NO_BOX; }

if (process.argv.includes('--record')) {
  const stop = (code, said) => { console.error(`[agy record] ${said}`); process.exit(code); };
  if (why || red) stop(2, `not run: ${why || red}`);
  const version = statedVersion(run(['--version']).stdout);
  if (!version) stop(2, 'not run: the program states no version number (--version)');
  const help = helpText(), stream = await pipeStart(STREAM), slash = await pipeStart(['-p', '/help'], { end: true });
  const printed = printedRecord(recordOf({ version, measuredAt: new Date().toISOString().slice(0, 10), help, stream, slash, hide: HIDE }), [help, stream.err, stream.out, slash.err, slash.out].join('\n'), HIDE);
  if (!printed.text) stop(3, printed.refused);
  await new Promise((r) => process.stdout.write(printed.text, r));
  stop(0, `agy ${version}: printed; it lands as scripts/fixtures/${recordFile(version)}`);
}

if (fenced.act === 'run' && !why && !red && covered(REPO)) red = 'this checkout is kept under /tmp or /run/user, which the fence covers: the wrapper and the capture script would not be there';
console.log('— the installed agy against the measured record (offline)');
if (why) console.log(`  - SKIP: ${why}`);
else if (red) ok(red, false);
else {
  const ver = statedVersion(run(['--version']).stdout), plan = planFor(fs.readdirSync(FIXTURES), ver);
  ok(`--version states a version number offline (${ver}), and a record stands to judge it by`, plan.act === 'run', plan.why);
  if (plan.act === 'run') await probe(ver, plan);
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass}${why ? ', the probe SKIPPED' : ''})`);
process.exit(fail ? 1 : 0);

async function probe(ver, plan) {
  const FX = JSON.parse(fs.readFileSync(path.join(FIXTURES, recordFile(plan.against)), 'utf8'));
  console.log(`  · ${plan.line}`);
  const { flags } = helpOf(helpText()), missing = missingFlags(FX, flags), more = newFlags(FX, flags);
  ok(`--help still lists every flag the ${plan.against} record (and the descriptor) relies on`, missing.length === 0, missing);
  if (more.length) console.log(`  · flags the ${plan.against} record lacks (no fault): ${more.join(', ')}`);
  for (const f of ['--input-format', '--output-format', '--conversation', '--model', '--effort', '--mode', '--dangerously-skip-permissions']) ok(`  …${f}`, verdictOf(f in flags));
  const r = await pipeStart(STREAM), kept = startOf(r, HIDE);   // compared as a record keeps it
  const want = FX.unauthenticated.streamPipe;
  ok('an unauthenticated stream start on a PIPE (how the wrapper runs it) refuses at once with the recorded words', kept.stderr[0] === want.stderr[0] && gateOf(/authentication required/i.test(r.err)) && r.ms < 15000, { err: cutLinks(r.err).slice(0, 300), ms: r.ms, ended: r.ended });
  const evs = r.out.trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } });
  ok('…its stdout is ONE result event, status ERROR, the recorded error (no init, no turn)', evs.length === 1 && gateOf(evs[0]) && evs[0].event === 'result' && evs[0].result.status === 'ERROR' && kept.stdout.result.error === want.stdout.result.error, cutLinks(r.out).slice(0, 300));
  // THE WRAPPER ON THE REAL agy: the shipped data/bin/agy-wrapper.js runs the real binary (inside the same sandbox)
  // and turns its refusal into the auth-required notice by name, ending the session — never a silent hang
  const W = path.join(REPO, 'data/bin/agy-wrapper.js');
  const wr = await new Promise((resolve) => {
    const c = spawn('bwrap', ['--unshare-net', '--die-with-parent', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--tmpfs', '/run/user', '--bind', H, H,
      'env', '-i', `HOME=${H}`, 'PATH=/usr/bin:/bin', `DBUS_SESSION_BUS_ADDRESS=unix:path=${H}/no-bus`, `AGY_WEBUI_CWD=${H}`, process.execPath, W, path.join(H, 'w.buf'), path.join(H, 'w.json'), agy], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    const t0 = Date.now();
    c.stdout.on('data', (d) => { out += d; });
    c.stdin.write(JSON.stringify({ type: 'chat-input', text: 'hello', msgId: 'p1' }) + '\n');
    const to = setTimeout(() => { try { c.kill('SIGKILL'); } catch { } }, 30000);
    atEnd(c, (code) => { clearTimeout(to); resolve({ code, out, ms: Date.now() - t0 }); });
  });
  const recs = wr.out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const auth = recs.find((x) => x.kind === 'notice' && x.noticeKind === 'auth-required');
  const v = recs.find((x) => x.kind === 'agent_version');
  ok('the wrapper on the REAL agy: the refusal becomes the auth-required notice by name, the session ends (exit 1)', !!auth && wr.code === 1 && wr.ms < 25000, { code: wr.code, ms: wr.ms, kinds: recs.map((x) => x.kind) });
  ok('…and it recorded the version the program itself states (the version law, on the real binary)', gateOf(v) && v.version === ver, { recorded: v, stated: ver });

  // COMMIT 2's MEASUREMENT AS A LEG: a named account's spawn env (HOME = a seeded root, the bus `disabled:`) on the real
  // agy reads THE ROOT's login file and dials NO bus — even with a listening `bus` under XDG_RUNTIME_DIR, which without
  // `disabled:` made agy autolaunch dbus-launch (measured). strace sees every connect / openat / execve.
  const AG = require(path.join(REPO, 'src/harnesses/antigravity.js'));
  const machine = path.join(H, 'machine'), root = path.join(H, 'acct-root'), run2 = path.join(H, 'xdg');
  fs.mkdirSync(machine, { recursive: true }); fs.mkdirSync(run2, { recursive: true });
  AG.seedHomeRoot(root, machine);
  const env2 = AG.creds.spawnEnv(root);
  const strace = which('strace');
  if (!strace) console.log('  - SKIP the account-env leg: no strace here');
  else {
    let dialed = 0;
    const srv = net.createServer((c) => { dialed++; c.destroy(); });
    await new Promise((r) => srv.listen(path.join(run2, 'bus'), r));
    const trace = path.join(H, 'acct.strace');
    const ar = await runAsync('bwrap', ['--unshare-net', '--die-with-parent', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--tmpfs', '/run/user', '--bind', H, H,
      'env', '-i', `HOME=${env2.HOME}`, 'PATH=/usr/bin:/bin', `DBUS_SESSION_BUS_ADDRESS=${env2.DBUS_SESSION_BUS_ADDRESS}`, `XDG_RUNTIME_DIR=${run2}`,
      strace, '-f', '-qq', '-e', 'trace=connect,openat,execve', '-o', trace, agy, '-p', 'hello', '--output-format', 'stream-json']);
    await new Promise((r) => srv.close(r));
    const tr = fs.existsSync(trace) ? fs.readFileSync(trace, 'utf8') : '';
    const tokenOpened = tr.includes(path.join(root, AG.TOKEN_REL));
    const busDials = tr.split('\n').filter((l) => /connect\(/.test(l) && /(run\/user|\/bus"|xdg\/bus)/.test(l));
    const launched = /execve\([^)]*dbus-launch/.test(tr);
    ok('the ACCOUNT env on the real agy reads the ROOT\'s login file (antigravity-oauth-token under the root)', verdictOf(tokenOpened), tr.split('\n').filter((l) => /oauth-token/.test(l)).slice(0, 3));
    ok('…dials NO bus (no connect to a bus path, the planted XDG bus untouched) and autolaunches nothing (no dbus-launch)', busDials.length === 0 && dialed === 0 && !launched, { busDials: busDials.slice(0, 3), dialed, launched });
    ok('…and answers the measured refusal (not signed in), exit 1', ar.status === 1 && verdictOf(/authentication required/i.test(ar.stderr || '')), { status: ar.status, err: cutLinks(ar.stderr || '').slice(0, 200) });
    // RED CONTROL: a fresh root with the bus ADDRESS pointing at a planted socket (no `disabled:`): agy dials it
    // (measured: the keyring lookup), so the detector can see a dial when there is one. Both legs run agy ASYNC — a
    // spawnSync blocks this process's event loop, a dial then waits in the listener's backlog uncounted (it did).
    const root2 = path.join(H, 'acct-root-2'); AG.seedHomeRoot(root2, machine);
    let dialed2 = 0;
    const srv2 = net.createServer((c) => { dialed2++; c.destroy(); });
    await new Promise((r) => srv2.listen(path.join(run2, 'bus2'), r));
    await runAsync('bwrap', ['--unshare-net', '--die-with-parent', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--tmpfs', '/run/user', '--bind', H, H,
      'env', '-i', `HOME=${root2}`, 'PATH=/usr/bin:/bin', `DBUS_SESSION_BUS_ADDRESS=unix:path=${path.join(run2, 'bus2')}`, agy, '-p', 'hello', '--output-format', 'stream-json']);
    await new Promise((r) => srv2.close(r));
    ok('RED control: a fresh root with a bus ADDRESS (no `disabled:`) — agy dials it (the leg above can go red)', dialed2 >= 1, { dialed2 });
  }

  // THE /usage CAPTURE on the real agy, offline + unauthenticated: the measured refusal ⇒ auth-required, exit 2, no file
  const capOut = path.join(H, 'usage-capture.json');
  const cr = spawnSync('bwrap', ['--unshare-net', '--die-with-parent', '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--tmpfs', '/run/user', '--bind', H, H,
    'env', '-i', `HOME=${H}`, 'PATH=/usr/bin:/bin', `TMPDIR=${H}`, process.execPath, path.join(REPO, 'scripts/agy-usage-capture.mjs'), '--account', root, '--agy', agy, '--out', capOut], { encoding: 'utf8', timeout: 60000 });
  ok('the /usage capture script on the real agy (an account root, offline, not signed in): auth-required, exit 2, nothing written', cr.status === 2 && gateOf(/auth-required/.test(cr.stdout || '')) && !fs.existsSync(capOut), { status: cr.status, out: cutLinks((cr.stdout || '') + (cr.stderr || '')) });
}
