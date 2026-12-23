#!/usr/bin/env node
// B-a18e — THE SPAWN-TIME RE-RESOLVE OF THE AGENT-CLI PATH.
//
// On a fleet instance (2026-08-11) an Update restart landed inside the
// installer's window ("old version deleted, new one not yet placed"); the
// boot-time resolve pinned a path that no longer existed and EVERY spawn failed
// until somebody restarted again. src/server/cli-cmd.js re-checks the resolved
// path at each local spawn and re-resolves ONCE when it has gone.
//
//   ① the helper over injected resolve/usable (no process): a live path costs
//      no re-resolve; a gone path is re-resolved, handed to the adapter and
//      logged naming both paths; a failed re-resolve leaves the command as it
//      was (the existing error path); overrides / ssh / node / unregistered
//      backends pass through; the async lookup finds what the boot lookup finds.
//   ② wiring pins: ONE resolver (server.js imports it), cli-env registers
//      claude + codex + every ACP harness, ws-create re-checks BEFORE the ONE
//      local argv (pty terminal = chat wrapper = daemon pipe).
//   ③ a REAL scratch server (worktree + own data/ + scratch HOME) booted with
//      a FAKE `claude` in dir A: the binary is renamed to dir B and back
//      between spawns — each spawn runs the binary where it NOW is, without a
//      restart (RED on the pre-fix code: the second spawn runs nothing), and
//      with it gone entirely the create is REFUSED by name — cli-missing, no
//      dtach, one journal line (lane cli-shell-truth: this leg used to pin
//      «the spawn fails the way it always did», the owner's silent codex
//      death). The server's SHELL is a scratch login shell: the real road.
//   ④ the same server's /api/backend-status (lane antigravity-card-fixes): it
//      booted with no agy; an agy placed in dir B afterwards is INSTALLED at the
//      next forced read (Manage agents' Install / Re-check), and not installed
//      again once removed — no restart (RED on the pre-fix code).
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, withoutVendorKeys, vncEnv, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice K6): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's road ends the roots first too (a crash's or a signal's road); every end by a handle it had stays, no pattern.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { hubEnds } from './lib/hub-ends.mjs';   // B-a2fc (主开发 r16016): no end by a folder's name — a stopped hub's agent held before the stop, what still runs READ at the end
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-cli-cmd-refresh'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(every); } return pred(); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const read = (f) => { try { return fs.readFileSync(path.join(repo, f), 'utf8'); } catch { return ''; } };

let srv = null;
const ROOT = scratch('cli-cmd');
let fakeHome = null;
const HUB = hubEnds(() => [ROOT, fakeHome]);
const cleanup = () => {
  endsOf([ROOT, fakeHome]);   // B-1279 (r12768, slice K6): the roots first — what the hub started, by identity
  try { srv?.kill('SIGKILL'); } catch { }
  HUB.end();   // B-a2fc: the held agents, then the roots once more, by number and start — no pattern
  try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', path.join(ROOT, 'wt')], { stdio: 'ignore' }); } catch { }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  try { if (fakeHome) fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
const done = () => {
  console.log(`\n${fail ? fail + ' FAILED (' + pass + ' passed' + (skipped ? ', ' + skipped + ' skipped' : '') + ')' : 'ALL PASS (' + pass + (skipped ? ', ' + skipped + ' skipped' : '') + ')'}`);
  process.exit(fail ? 1 : 0);
};

// ═══ ① the helper ═══════════════════════════════════════════════════════════
console.log('\n① createCliCmds.forSpawn over injected facts');
let mod = null;
try { mod = require('../src/server/cli-cmd.js'); } catch (e) { ok(false, `src/server/cli-cmd.js loads (${e.message.split('\n')[0]})`); }
if (mod) {
  // lane cli-shell-truth: the lookup is the person's LOGIN SHELL (an injected ask here: `shell` = what it answers — a
  // path, 'none', a function or a throw), the hub's own walk (`hub`) only a hint / the unanswered fallback
  const mk = (present, shell, hub = 'claude') => {
    const calls = { ask: 0, resolve: 0, logs: [], applied: [] };
    const c = mod.createCliCmds({
      ask: async (name) => {
        calls.ask++;
        const a = typeof shell === 'function' ? await shell(name) : shell;
        return a.startsWith('/') ? { kind: 'path', path: a, shell: '/bin/zsh', shellPath: '/sh/bin:/usr/bin' } : { kind: 'none', shell: '/bin/zsh' };
      },
      resolve: async () => { calls.resolve++; return hub; },
      usable: async (p) => present.has(p),
      log: (l) => calls.logs.push(l),
    });
    c.register('claude', { name: 'claude', current: '/old/claude', apply: (p) => calls.applied.push(p) });
    return { c, calls };
  };
  const refusedBy = async (pr) => { try { await pr; return null; } catch (e) { return e; } };
  {
    const { c, calls } = mk(new Set(['/old/claude']), '/old/claude');
    const r = await c.forSpawn('claude', '/old/claude');
    ok(r === '/old/claude' && calls.ask === 1 && calls.resolve === 0 && !calls.logs.length && !calls.applied.length, 'the FIRST spawn asks the login shell once; it answers the boot path — spawned as-is, no log line, nothing handed over');
    ok(await c.forSpawn('claude', '/old/claude') === '/old/claude' && calls.ask === 1, 'the next spawn: one access, no ask');
  }
  {
    const { c, calls } = mk(new Set(['/new/claude']), '/new/claude');
    const r = await c.forSpawn('claude', '/old/claude');
    ok(r === '/new/claude', `a GONE path: the shell is asked and the path it names is spawned (${r})`);
    ok(calls.ask === 1, `the shell was asked exactly ONCE (${calls.ask})`);
    ok(calls.applied.join() === '/new/claude', 'the new path is handed to the adapter (later spawns are born right)');
    ok(calls.logs.length === 1 && gateOf(calls.logs[0].includes("'/old/claude'")) && verdictOf(calls.logs[0].includes("'/new/claude'")), `ONE log line naming the old AND the new path (${calls.logs[0]})`);
    ok(c.current('claude') === '/new/claude', 'the registry now answers the new path');
    const r2 = await c.forSpawn('claude', '/new/claude');
    ok(r2 === '/new/claude' && calls.ask === 1 && calls.logs.length === 1, 'the next spawn with the new path costs nothing more');
  }
  {
    const { c, calls } = mk(new Set(), 'none');
    const e = await refusedBy(c.forSpawn('claude', '/old/claude'));
    ok(!!e && e.code === 'cli-missing' && e.cli === 'claude' && e.shell === 'zsh' && e.answer === 'none', `found NOTHING ⇒ the create is REFUSED by name (CliMissing ${e && e.code}) — never «spawning it as before» (lane cli-shell-truth: this leg CHANGED MEANING)`);
    ok(!calls.applied.length, 'nothing is handed to the adapter');
    ok(calls.logs.length === 1 && gateOf(/refused \(cli-missing\)/.test(calls.logs[0])) && verdictOf(/not found as a program by your zsh/.test(calls.logs[0])), `and ONE line says so (${calls.logs[0]})`);
  }
  {
    const { c, calls } = mk(new Set(['/old/claude']), async () => { throw new Error('boom'); });
    ok(await c.forSpawn('claude', '/old/claude') === '/old/claude' && calls.logs.length === 1 && verdictOf(/could not be asked/.test(calls.logs[0])), 'a throwing shell ask could not ANSWER: the provisional path that works is spawned, the degradation named in one line');
    const { c: c2 } = mk(new Set(), async () => { throw new Error('boom'); });
    const e = await refusedBy(c2.forSpawn('claude', '/old/claude'));
    ok(!!e && e.code === 'cli-missing' && e.answer === 'unanswered', '…and with the provisional path gone and the hub\'s walk empty too, refused (unanswered)');
  }
  {
    const { c, calls } = mk(new Set(), '/new/claude');
    const a = await c.forSpawn('claude', '/usr/bin/ssh');
    const b = await c.forSpawn('claude', '/opt/custom/claude-override');
    const d = await c.forSpawn('shell', '/bin/bash');
    const e = await c.forSpawn('codex', '/old/claude');
    ok(a === '/usr/bin/ssh' && b === '/opt/custom/claude-override' && d === '/bin/bash' && e === '/old/claude' && calls.ask === 0 && calls.resolve === 0,
      'only the registered, boot-resolved command is ever looked up: ssh, a spec override, a shell and an unregistered backend pass through untouched');
  }
  // SINGLE-FLIGHT (batch r1): creates that land in the stale window TOGETHER
  // share ONE lookup — one shell ask, one adapter hand-off, one journal line
  // — and every one of them spawns the fresh path. (Before: three creates in
  // flight = three lookups, three applies, three identical 'old → new' lines.)
  {
    const { c, calls } = mk(new Set(['/new/claude']), async () => { await new Promise((r) => setTimeout(r, 20)); return '/new/claude'; });
    const rs = await Promise.all([1, 2, 3].map(() => c.forSpawn('claude', '/old/claude')));
    ok(verdictOf(rs.every((r) => r === '/new/claude')), `three concurrent spawns in the stale window all get the fresh path (${rs.join(', ')})`);
    ok(calls.ask === 1 && calls.applied.length === 1 && calls.logs.length === 1,
      `…through ONE shared ask: asks=${calls.ask} applies=${calls.applied.length} journal lines=${calls.logs.length}`);
    const r4 = await c.forSpawn('claude', '/old/claude');
    ok(r4 === '/old/claude' && calls.ask === 1, 'a caller still passing the OLD path AFTER the adoption is passed through untouched (it is no longer the registered command)');
  }
  {
    const { c, calls } = mk(new Set(), async () => { await new Promise((r) => setTimeout(r, 20)); return 'none'; });
    const rs = await Promise.all([1, 2, 3].map(() => refusedBy(c.forSpawn('claude', '/old/claude'))));
    ok(gateOf(rs.every((e) => e && e.code === 'cli-missing')) && calls.ask === 1,
      `a binary still missing: the concurrent creates share ONE ask and are each refused by name (asks=${calls.ask})`);
    await refusedBy(c.forSpawn('claude', '/old/claude'));
    ok(calls.ask === 2, 'and the NEXT create asks again (the shared lookup is released when it settles — never a cached "missing")');
  }
  {
    const { c, calls } = mk(new Set(['/found/claude']), '/found/claude');
    c.register('claude', { name: 'claude', current: 'claude', apply: (p) => calls.applied.push(p) });
    ok(await c.forSpawn('claude', 'claude') === '/found/claude', 'a boot resolve that came back BARE (nothing found at boot) is resolved at the next spawn');
  }
  {
    // the async lookup is the boot lookup's twin
    const want = mod.resolveCmd('sh');
    const got = await mod.resolveCmdAsync('sh');
    ok(want === got && verdictOf(got.startsWith('/')), `resolveCmdAsync answers what resolveCmd answers (sh → ${got})`);
    const none = 'vs-no-such-cmd-' + process.pid;
    ok(mod.resolveCmd(none) === none && await mod.resolveCmdAsync(none) === none, 'both answer the bare name when nothing is found');
  }
}

// (② the wiring pins — MOVED to the fast scripts/test-cli-cmd-refresh-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)

// ═══ ③ a real scratch server ════════════════════════════════════════════════
console.log('\n③ a scratch server: the fake claude renamed away and back between spawns');
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
const FALLBACK_DIRS = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'];
const hasClaude = (d) => { try { fs.accessSync(path.join(d, 'claude'), fs.constants.X_OK); return true; } catch { return false; } };
const shadow = FALLBACK_DIRS.filter(hasClaude);
if (!dtachOk) { skip('dtach is not installed — a local terminal session cannot be created here'); done(); }
else if (shadow.length) { skip(`a real claude sits in a resolver fallback dir (${shadow.join(', ')}) — the "gone" leg would find it`); done(); }
else {
  fs.rmSync(ROOT, { recursive: true, force: true });
  const A = path.join(ROOT, 'binA'), B = path.join(ROOT, 'binB'), WORK = path.join(ROOT, 'work'), MARK = path.join(ROOT, 'ran.log');
  const wt = path.join(ROOT, 'wt');
  for (const d of [A, B, WORK]) fs.mkdirSync(d, { recursive: true });
  fakeHome = scratchHome('cli-cmd-home', fs);
  // A fake CLI: records the path it was run AS, then holds the pty briefly.
  const PATHMARK = path.join(ROOT, 'ran-path.txt');
  const STDIN_MARK = path.join(ROOT, 'ran-stdin.txt');
  // the fake CLI: answers --version; records what it ran AS (and its PATH); a CHAT spawn (stream flags) records every
  // stdin line it is handed — proof that the chat wrapper's stdin reaches a directly spawned CLI
  fs.writeFileSync(path.join(A, 'claude'), `#!/bin/sh\n[ "$1" = --version ] && { echo "2.1.300 (Claude Code)"; exit 0; }\necho "$0" >> '${MARK}'\necho "$PATH" > '${PATHMARK}'\ncase " $* " in *" --output-format "*) while IFS= read -r l; do printf '%s\\n' "$l" >> '${STDIN_MARK}'; done; exit 0;; esac\nexec sleep 15\n`, { mode: 0o755 });
  // THE PERSON'S LOGIN SHELL (lane cli-shell-truth): a scratch sh script named by the server's SHELL — the REAL road is
  // driven (never this machine's own zsh under a suite). Its "rc" prints a banner and puts a marker dir first on PATH.
  const LOGIN_SH = path.join(ROOT, 'login-shell'), SHMARK = path.join(ROOT, 'shell-path-mark');
  fs.mkdirSync(SHMARK, { recursive: true });
  fs.writeFileSync(LOGIN_SH, `#!/bin/sh\necho "scratch rc banner"\nPATH="${SHMARK}:$PATH"; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });
  const marks = () => { try { return fs.readFileSync(MARK, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' });
  for (const f of ['src', 'public', 'server.js', 'package.json']) {
    execFileSync('rm', ['-rf', path.join(wt, f)]);
    execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]);
  }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  // PATH: A then B, and NO directory that holds a real claude — the re-resolve
  // must only ever find the fake.
  const basePath = (process.env.PATH || '').split(path.delimiter).filter((d) => d && !hasClaude(d));
  const env = { ...driverEnv({ ...withoutVendorKeys(), ...VNC_ENV, PATH: [A, B, ...basePath].join(path.delimiter), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', SHELL: LOGIN_SH }), TMPDIR: SCRUB_TMP };
  delete env.CLAUDE_CMD;
  const PORT = await freePort();
  env.PORT = String(PORT);
  let journal = '';
  srv = spawn(process.execPath, ['server.js'], { cwd: wt, env, stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stdout.on('data', (d) => { journal += d; });
  srv.stderr.on('data', (d) => { journal += d; });
  const ready = await until(() => journal.includes('Ready.'), 40000, 50);
  if (!ok(verdictOf(ready), 'the scratch server booted')) { console.error(journal.slice(-1500)); done(); }
  ok(verdictOf(journal.includes(`claude: ${path.join(A, 'claude')}`)), `boot resolved claude to dir A (${(journal.match(/claude: \S+/) || [''])[0]})`);
  const { WebSocket } = await import('ws');
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const msgs = []; ws.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  let n = 0;
  const create = async () => {
    const reqId = 'c' + (++n);
    ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'terminal', cwd: WORK, cols: 80, rows: 24, reqId }));
    await until(() => msgs.some((m) => m.reqId === reqId && (m.type === 'created' || m.type === 'error')), 20000);
    return msgs.find((m) => m.reqId === reqId && (m.type === 'created' || m.type === 'error')) || null;
  };
  const cliLines = () => journal.split('\n').filter((l) => l.includes('[cli-cmd] claude:'));
  const spawnRuns = async (want, label) => {
    const before = marks().length;
    const r = await create();
    const ran = await until(() => marks().length > before, 8000);
    const last = marks()[marks().length - 1];
    ok(r?.type === 'created' && gateOf(ran) && last === want, `${label}: the spawn ran ${want} (${r?.type}${r?.type === 'error' ? ' ' + String(r.message).slice(0, 80) : ''}; ran=${ran}${ran ? ' as ' + last : ''})`);
  };

  await spawnRuns(path.join(A, 'claude'), 'spawn 1, binary in A (the boot answer — the login shell, asked now, names the same path)');
  ok(cliLines().length === 0, 'a spawn whose path is present logs nothing and adopts nothing');
  let ranPath = ''; try { ranPath = fs.readFileSync(PATHMARK, 'utf8').trim(); } catch { }
  ok(verdictOf(ranPath.split(':').includes(SHMARK)), `the spawn's PATH is the login shell's own (its rc's marker dir rode it: ${ranPath.split(':').slice(0, 3).join(':')}…)`);

  fs.renameSync(path.join(A, 'claude'), path.join(B, 'claude'));
  await spawnRuns(path.join(B, 'claude'), 'spawn 2, binary MOVED to B — THE FINDING (pre-fix: the dead A path is spawned, nothing runs)');
  const l1 = cliLines()[0] || '';
  ok(cliLines().length === 1 && gateOf(l1.includes(`'${path.join(A, 'claude')}'`)) && verdictOf(l1.includes(`'${path.join(B, 'claude')}'`)), `ONE journal line naming the old and the new path (${l1.trim().slice(0, 200)})`);

  fs.renameSync(path.join(B, 'claude'), path.join(A, 'claude'));
  await spawnRuns(path.join(A, 'claude'), 'spawn 3, binary moved BACK to A — no restart in between');
  ok(cliLines().length === 2, `the move back is re-resolved too (${cliLines().length} lines)`);
  await spawnRuns(path.join(A, 'claude'), 'spawn 4, nothing moved');
  ok(cliLines().length === 2, 'and a spawn with the path in place adds no line');

  fs.renameSync(path.join(A, 'claude'), path.join(A, 'claude.gone'));
  const before = marks().length;
  // every dtach master of THIS suite carries ROOT in its argv (its socket lives under the scratch worktree)
  const dtachPids = () => { const out = new Set(); for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (c.startsWith('dtach\0') || c.includes('/dtach\0')) { if (c.includes(ROOT)) out.add(d); } } catch { } } return out; };
  const dBefore = dtachPids();
  const r5 = await create();
  await sleep(3000);
  const dNew = [...dtachPids()].filter((x) => !dBefore.has(x));
  // lane cli-shell-truth: THIS LEG CHANGED MEANING — it used to pin «the spawn fails the way it always did» (a dead path
  // spawned, a wrapper dying ~30 s later, the UI silent: the owner's codex incident). Gone everywhere ⇒ REFUSED by name.
  ok(r5?.type === 'error' && r5.code === 'cli-missing' && r5.cli === 'claude' && r5.shell === 'login-shell' && r5.answer === 'none', `CONTROL: with the binary gone everywhere the create answers cli-missing by name (${r5?.type} ${r5?.code} — ${String(r5?.message || '').slice(0, 160)})`);
  ok(gateOf(Array.isArray(r5?.looked)) && gateOf(r5.looked.includes(A)) && verdictOf(r5.looked.includes(B)), `…naming where the hub looked too (${(r5?.looked || []).length} dirs)`);
  ok(marks().length === before && dNew.length === 0, `…and NOTHING was spawned: no CLI ran, no new dtach master (${dNew.length})`);
  const l3 = cliLines()[2] || '';
  ok(cliLines().length === 3 && gateOf(/refused \(cli-missing\)/.test(l3)) && verdictOf(/not found as a program by your login-shell/.test(l3)), `ONE journal line says the create is refused (${l3.trim().slice(0, 200)})`);
  // ④ (lane antigravity-card-fixes, the owner's 「Antigravity CLI 未安装」 for an agy installed after the hub booted):
  // THE STATUS READ re-checks the CLI paths (src/server/cli-cmd.js `check`) — on THIS server, after its spawn legs (a
  // status read runs `claude --version`, which would add a mark; here the fake claude is already gone)
  console.log('\n④ the same server: /api/backend-status sees an agy installed after boot, and its removal');
  const agyStatus = async (q = '') => { try { const r = await fetch(`http://127.0.0.1:${PORT}/api/backend-status${q}`); return (await r.json())?.antigravity || {}; } catch (e) { return { error: e.message }; } };
  const FALLBACK_AGY = FALLBACK_DIRS.filter((d) => fs.existsSync(path.join(d, 'agy')));
  if (FALLBACK_AGY.length) skip(`a real agy sits in a resolver fallback dir (${FALLBACK_AGY.join(', ')}) — the "not installed" start cannot be made here`);
  else {
    const s0 = await agyStatus();
    ok(s0.installed === false && s0.cmdPath === null, `booted with no agy on its PATH: the Antigravity row says not installed (${JSON.stringify(s0)})`);
    fs.writeFileSync(path.join(B, 'agy'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
    const s1 = await agyStatus('?recheck=1');
    ok(s1.installed === true && s1.cmdPath === path.join(B, 'agy'), `agy appears in dir B; Manage agents' forced read (Install / Re-check) says INSTALLED there — THE FINDING, no restart (pre-fix: still not installed) (${JSON.stringify(s1)})`);
    ok(verdictOf(journal.includes(`[cli-cmd] antigravity: your login-shell (login shell) found 'agy' at '${path.join(B, 'agy')}'`)), 'the adoption is one journal line naming who found it (later spawns are born with the path)');
    fs.rmSync(path.join(B, 'agy'));
    const s2 = await agyStatus();
    ok(s2.installed === false && s2.cmdPath === null, `agy removed: the next plain read says not installed (${JSON.stringify(s2)})`);
  }
  // ⑤ (lane cli-shell-truth round 5 — the final shape) THE SHELL SAYS WHERE; THE SPAWN IS ALWAYS A PROGRAM: the login
  // shell's rc now makes `claude` a FUNCTION over the program on its PATH. A person's Re-check names the wrapper; the next
  // CHAT create spawns the PROGRAM directly (never the person's interactive shell — round 4's shim made such a chat deaf:
  // the -i shell took the pty's foreground) and a message reaches the CLI's stdin through the chat wrapper.
  console.log('\n⑤ the same server: a FUNCTION wearing the name — the chat spawns the program, and its stdin is alive');
  {
    try { fs.renameSync(path.join(A, 'claude.gone'), path.join(A, 'claude')); } catch { }
    const RCFN = path.join(ROOT, 'rc-function.sh');
    fs.writeFileSync(RCFN, `claude() { VSX=1 command claude "$@"; }\n`);
    fs.writeFileSync(LOGIN_SH, `#!/bin/sh\necho "scratch rc banner"\nPATH="${SHMARK}:$PATH"; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; L="$1"; shift; exec /bin/sh -c ". '${RCFN}'; $L" "$@";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });
    try { await fetch(`http://127.0.0.1:${PORT}/api/backend-status?recheck=1`); } catch { }
    const st = await (async () => { try { return (await (await fetch(`http://127.0.0.1:${PORT}/api/backend-status`)).json())?.claude || {}; } catch (e) { return { error: e.message }; } })();
    ok(st.via === 'program' && gateOf(st.wrapper) && st.wrapper.kind === 'function' && st.cmdPath === path.join(A, 'claude'), `a person's Re-check: the shell wraps claude in a FUNCTION — the census NAMES it and keeps the PATH program (${st.cmdPath}, via ${st.via})`);
    const before = marks().length;
    const reqId = 'chat5';
    ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, reqId }));
    await until(() => msgs.some((m) => m.reqId === reqId && (m.type === 'created' || m.type === 'error')), 20000);
    const r6 = msgs.find((m) => m.reqId === reqId && (m.type === 'created' || m.type === 'error')) || null;
    const ran = await until(() => marks().length > before, 10000);
    ok(r6?.type === 'created' && gateOf(ran) && marks()[marks().length - 1] === path.join(A, 'claude'), `the CHAT create spawns the PROGRAM directly (never the shell): ${path.join(A, 'claude')} ran (${r6?.type}; ran=${ran})`);
    const said = 'hello-through-the-chat-wrapper-' + process.pid;
    if (r6?.sessionId) ws.send(JSON.stringify({ type: 'chat-input', sessionId: r6.sessionId, text: said }));
    const heard = await until(() => { try { return fs.readFileSync(STDIN_MARK, 'utf8').includes(said); } catch { return false; } }, 15000, 200);
    ok(verdictOf(heard), `…and the chat is NOT deaf: a message sent through the chat wrapper reached the CLI's stdin (${heard ? 'heard' : 'nothing heard'})`);
    ok(verdictOf(journal.split('\n').some((l) => /\[cli-cmd\] claude: .*found 'claude' at .* it wraps it in a function, which VibeSpace does not run/.test(l))), 'ONE journal line names the function the program runs without');
  }
  { // B-1279 / B-442c (主开发 r12768, slice K6): what the hub started, ended by identity while the hub lives, judged
    const hubPid = srv ? srv.pid : null, first = endsOf([ROOT, fakeHome]), again = endsOf([ROOT, fakeHome]);
    ok(hubPid != null && first.includes(hubPid) && again.length === 0, `B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing${again.length ? ' (' + JSON.stringify({ first, again }) + ')' : ''}`);
    HUB.rest((n, c) => ok(c, n));
  }
  try { ws.close(); } catch { }
  done();
}
