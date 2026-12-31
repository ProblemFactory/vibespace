#!/usr/bin/env node
// THE SESSION SPAWN LINE (lane antigravity-spawn-argv, 2026-10-21) — src/spawn/line.js, the ONE builder of what a local
// session's dtach / the R6 daemon pipe runs: `node <wrapper> <buf> <meta> <ONE executable> …its args`, with the session's
// names in the spawn's ENV.
// The owner's 2.369.334 hub put `env K=V … <cli>` INSIDE every wrapper's argv. agy-wrapper puts agy's flags FIRST, so it
// ran `env --input-format …` ⇒ env's usage exit 125: every Antigravity conversation died at its start. The session
// token rode that line too (/proc/<pid>/cmdline is world-readable).
//   ① PURE: the builder table, one row per harness (each production adapter's own chat spawn spec). argv[4] = the
//     adapter's executable, argv[5…] = its args verbatim, no NAME=value word; env = the base + the pairs (a later pair
//     wins, as `env K=V` did); a launcher / an assignment / nothing at the executable's place throws BY NAME.
//   ② THE REAL ws-create (the production adapter registry, a stub pty: nothing executes): a chat create per harness —
//     claude, codex, opencode (ACP), antigravity — spawns dtach → the harness's wrapper → its ONE absolute executable.
//     No NAME=value word and no token on the line; the token, the session id, EDITOR, the cwd and the adapter's env in
//     the spawn's env.
//   ③ MUTANTS (ws-create copies): the pre-fix line (`env` + the pairs inside the wrapper's argv), and the pairs left
//     off the env ⇒ each leg goes RED.
//   ④ B-460d — WHAT A CONVERSATION STARTS NEVER OUTRANKS THE HUB (src/server/spawn-priority.js): the line's priority words
//     (PURE), the verdict (the setting, a remote conversation, a machine with no nice program — said once), BOTH local roads
//     of the real ws-create (dtach and the daemon pipe) and the real JobManager's wrapper spawn carry `nice -n 5`; the
//     setting off = the release's spawn byte for byte (the RED control: a copy with the priority cut); REAL processes —
//     the line started, its child and the child's child report min(19, base + 5) from the suite's own niceness, from 15 and
//     from 19 (a judged premise there; r598: never a red for the niceness the suite runs at); the fact rides the session and
//     its meta, and its words are Session Properties' row; the job wrapper's 'error' listener runs (a late exec failure is
//     ONE journal line, never a throw — RED: a copy without the listener throws).
//   ⑤ B-460d's remainder — A PAIRED MACHINE'S CONVERSATION STARTS BELOW ITS MACHINE'S AGENT: the nice look in ONE shared file
//     (src/nice-program.js — the hub's verdict and the device agent's hello); the device's verdict IS priorityFor with the
//     machine's own program (nicePathOf: its shape); the paired spec's builder (none ⇒ the release's spec byte for byte); both
//     dial branches wired; the spawn census RED for a spec without the builder and a hello without nicePath; the Windows shell
//     door still sees `sh`; the row's words; r705: the switch off said as off, the journal line once a machine, ONE real
//     dial create driven to its meta write (an adopted start keeps its meta's fact). The REAL agent's processes: test-sysinfo-op 4c.
// Run: node scripts/test-session-spawn-line.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { buffersOf } from './lib/hub-data.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
import { readable } from './lib/built-command.mjs';   // B-3972 (ii-c): a remote start's line is the builder's form — read decoded
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${msg}`); } else { fail++; console.log(`  ✗ ${msg}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 500) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
/** a machine's link on which nobody writes the conversation: the sweep before a start is answered to its end; `asked` = how often it was swept */
const sweptThere = () => { const link = { asked: 0, runCmd: async (_sh, a) => { const text = String((a || [])[1] || ''); if (text.includes('SWEPT:')) link.asked++; return { stdout: /__VS_SWEEP_END__\n$/.test(text) ? '__VS_SWEEP_END__\n' : '' }; } }; return link; };
const ASSIGN = /^[A-Za-z_][A-Za-z0-9_]*=/;
const L = require(path.join(REPO, 'src/spawn/line.js'));
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const W = (f) => '/w/' + f;
const EXE = { claude: '/opt/bin/claude', codex: '/opt/bin/codex', opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' };
const registry = () => createAdapterRegistry({
  claudeCmd: EXE.claude, codexCmd: EXE.codex, chatWrapper: W('chat-wrapper.js'), codexChatWrapper: W('codex-chat-wrapper.js'),
  acpWrapper: W('acp-wrapper.js'), acpCommands: { opencode: EXE.opencode, antigravity: EXE.antigravity }, ptyWrapper: W('pty-wrapper.js'), buffersDir: '/b',
});
const WRAPPER = { claude: W('chat-wrapper.js'), codex: W('codex-chat-wrapper.js'), opencode: W('acp-wrapper.js'), antigravity: W('agy-wrapper.js') };

console.log('— ① PURE: the builder table, one row per harness (each production adapter\'s chat spawn spec)');
{
  const reg = registry();
  for (const id of Object.keys(EXE)) {
    const spec = reg.get(id).buildSessionArgs({ mode: 'chat', cwd: '/w x', model: 'm-1', extraArgs: ['--extra', 'two words'] });
    const line = L.sessionSpawnLine({ node: '/n/node', wrapper: spec.wrapper, bufFile: '/b/s.buf', metaFile: '/b/s.json', exe: spec.cmd, args: spec.args,
      env: { BASE: '1', TERM: 'dumb', ...spec.env }, pairs: ['EDITOR=/e/code', 'TERM=xterm-256color', 'VIBESPACE_SESSION_TOKEN=vsst_x', 'EQ=a=b'] });
    ok(line.argv[1] === WRAPPER[id] && line.argv[4] === EXE[id] && JSON.stringify(line.argv.slice(5)) === JSON.stringify(spec.args) && !line.argv.some((w) => ASSIGN.test(w)),
      `${id}: node <its wrapper> <buf> <meta> <${EXE[id]}> + the adapter's args verbatim — no NAME=value word`, line.argv);
    ok(line.env.BASE === '1' && line.env.TERM === 'xterm-256color' && line.env.EDITOR === '/e/code' && line.env.VIBESPACE_SESSION_TOKEN === 'vsst_x' && line.env.EQ === 'a=b'
      && verdictOf(Object.entries(spec.env).every(([k, v]) => line.env[k] === v)),
      `${id}: env = the base + the adapter's env + the pairs (a later pair wins, a value keeps its own "=")`);
  }
  const throws = (exe) => { try { L.sessionSpawnLine({ node: 'n', wrapper: 'w', bufFile: 'b', metaFile: 'm', exe }); return ''; } catch (e) { return e.message; } };
  ok(gateOf(/\/usr\/bin\/env is a launcher, not the agent's executable/.test(throws('/usr/bin/env'))) && gateOf(/env is a launcher/.test(throws('env')))
    && gateOf(/an env assignment where the executable goes: EDITOR=…/.test(throws('EDITOR=/e/code'))) && gateOf(/no executable/.test(throws(''))) && verdictOf(/no executable/.test(throws(null))),
    'the executable\'s place refuses a launcher (/usr/bin/env, env), an assignment and nothing — BY NAME, before anything spawns', [throws('/usr/bin/env'), throws('EDITOR=/e/code')]);
  let bad = ''; try { L.pairsEnv(['NOT A PAIR']); } catch (e) { bad = e.message; }
  ok(verdictOf(/not a NAME=value pair/.test(bad)), 'a malformed pair throws (never a name silently dropped)', bad);
}

console.log('— ② the REAL ws-create: a chat create per harness, down to the (stub) pty spawn');
const SOCK = scratchDir('sline-sock'), BUF = buffersOf('sline-hub'), CWD = scratchDir('sline-cwd');
async function drive(mod, data, { setting = () => undefined, hosts = null, extra = {}, creator = {}, beside = null, behind = [] } = {}) {
  const sent = [], spawned = [], metas = [], active = new Map(), noop = () => undefined;
  const ctx = new Proxy({
    activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: registry(), hosts, accounts: null, os, fs, path, writeSessionMeta: (sock, m) => { metas.push(m); },
    execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
    SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: W('pty-wrapper.js'), CHAT_WRAPPER: W('chat-wrapper.js'),
    NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: EXE.claude, EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
    cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
    serverSetting: setting, harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
    integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null,
    pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4242), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
    setupSessionPty: (s, id, p) => { s.pty = p; },
    ...extra,   // a create's own stand-ins (r705 (5): the dial bridge, the agent root, a stored meta)
  }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
  const handler = mod.createWsCreateHandler({
    ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: '/home/u' }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
    execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null,
    getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p,
  });
  await Promise.all([data, ...(beside ? [{ ...beside, reqId: 'r2' }] : [])].map((asked) => handler({ readyState: 1, ...creator, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode: 'chat', cwd: CWD, reqId: 'r1', ...asked }, new Set())));   // (`beside`: a second create in the same moment)
  for (const next of behind) await handler({ readyState: 1, ...creator, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode: 'chat', cwd: CWD, reqId: 'r3', ...next() }, new Set());   // (…and others behind them, one after the other)
  const [id, session] = [...active.entries()][0] || [];
  return { sent, spawned, metas, id, session, windows: active.size };
}
/** the judge of ONE chat create: dtach → <wrapper> <buf> <meta> <the absolute executable> …, names in the env */
function judge(x, backend) {
  const sp = x.spawned[0];
  if (!sp || !x.session) return `no spawn (${x.sent.map((m) => m.type + (m.message ? ': ' + m.message : '')).join(' | ')})`;
  const a = sp.args, i = a.indexOf('/n/node');
  if (sp.cmd !== '/stub/dtach' || a[0] !== '-c' || i < 0) return `not dtach → node: ${sp.cmd} ${a.slice(0, 7).join(' ')}`;
  const line = a.slice(i);
  if (line[1] !== WRAPPER[backend]) return `wrapper ${line[1]}`;
  if (line[4] !== EXE[backend]) return `the wrapper's executable is ${line[4]}, not ${EXE[backend]}`;
  const named = a.filter((w) => ASSIGN.test(w)).map((w) => w.split('=')[0]);
  if (named.length) return `NAME=value words on the line: ${named.join(' ')}`;
  if (a.join(' ').includes(x.session.agentToken)) return 'the session token is on the line';
  const e = sp.env || {};
  const want = { CLAUDE_WEBUI_SESSION_ID: x.id, VIBESPACE_SESSION_TOKEN: x.session.agentToken, EDITOR: '/stub/editor/code', VIBESPACE_SESSION_CWD: CWD, TERM: 'xterm-256color' };
  const miss = Object.entries(want).filter(([k, v]) => e[k] !== v).map(([k]) => k);
  if (!String(e.PATH || '').startsWith('/stub/bin:')) miss.push('PATH (the tools first)');
  if (miss.length) return `the spawn's env misses ${miss.join(', ')}`;
  return '';
}
const wsCreate = require(path.join(REPO, 'src/ws-create.js'));
const runs = {};
for (const backend of Object.keys(EXE)) {
  const x = await drive(wsCreate, { backend, model: backend === 'antigravity' ? 'gemini-4-argon-high' : undefined, extraArgs: ['--extra'] });
  runs[backend] = x;
  const why = judge(x, backend);
  ok(!why, `${backend}: dtach → ${path.basename(WRAPPER[backend])} → ${EXE[backend]} …; no NAME=value word, no token on the line; the session's names in the spawn's env`, why);
}
{
  const x = runs.antigravity, sp = x.spawned[0], line = sp ? sp.args.slice(sp.args.indexOf('/n/node')) : [];
  ok(JSON.stringify(line.slice(5)) === '["--extra"]' && gateOf(sp) && sp.env.AGY_WEBUI_MODEL === 'gemini-4-argon-high' && sp.env.AGY_WEBUI_BACKEND === 'antigravity',
    'antigravity: after agy only the settings row\'s extra args (the wrapper adds its own flags FIRST); model and mode ride AGY_WEBUI_*', line.slice(4));
}

console.log('— ③ MUTANTS: each restores a pre-fix shape in a ws-create copy ⇒ the leg goes RED');
{
  const src = read('src/ws-create.js');
  const M = mutantCopies('session-spawn-line', REPO);
  const A = '            const r6Argv = r6Line.argv, r6Env = r6Line.env;\n';
  ok(src.split(A).length === 2, 'setup: the line is ONE identifiable statement in src/ws-create.js');
  const MUT = [
    ['the env prefix inside the wrapper\'s argv (2.369.336: `env K=V … <cli>` at the executable\'s place)',
      '            const r6Argv = [NODE_CMD, wrapper, bufFile, metaFileW, \'/usr/bin/env\', ...r6Pairs, `VIBESPACE_SESSION_TOKEN=${session.agentToken}`, spawnCmd, ...spawnArgs], r6Env = r6Line.env;\n',
      /the wrapper's executable is \/usr\/bin\/env/],
    ['the names off the env (the line built, its pairs dropped)', '            const r6Argv = r6Line.argv, r6Env = r6Base;\n', /the spawn's env misses/],
  ];
  for (const [name, line, want] of MUT) {
    const mod = M.load('src/ws-create.js', editAnchor(src, A, line, "src/ws-create.js"), name.replace(/\W+/g, '-').slice(0, 40));
    const verdicts = [];
    for (const backend of Object.keys(EXE)) verdicts.push(judge(await drive(mod, { backend, extraArgs: ['--extra'] }), backend));
    ok(verdictOf(verdicts.every((v) => want.test(v))), `MUTANT ${name} ⇒ RED on every harness`, verdicts);
  }
}
console.log('— ④ B-460d: what a conversation starts never outranks the hub — nice -n 5 on the spawn itself');
{
  const SPRI = require(path.join(REPO, 'src/server/spawn-priority.js'));
  const NICE = SPRI.niceProgram();
  ok(typeof NICE === 'string' && gateOf(NICE.startsWith('/')) && verdictOf(SPRI.NICE_DIRS.includes(path.dirname(NICE))), `setup: this machine's nice program is found in a fixed system directory (${NICE})`);
  // PURE: the words
  let bad = []; for (const p of [{ nice: 'nice', by: 5 }, { nice: '/usr/bin/nice', by: 0 }, { nice: '/usr/bin/nice', by: 20 }, { nice: '/usr/bin/ni ce', by: 5 }]) { try { L.priorityArgv(p); } catch (e) { bad.push(e.message); } }
  ok(JSON.stringify(L.priorityArgv({ nice: '/usr/bin/nice', by: 5 })) === '["/usr/bin/nice","-n","5"]' && L.priorityArgv(null).length === 0 && bad.length === 4 && L.PRIORITY_BY === 5,
    'the words of a start\'s priority: `<absolute nice> -n 5`, none for null; a bare name, a step of 0 or 20, a path with a space refused by name', bad);
  const base = { node: '/n/node', wrapper: '/w/chat-wrapper.js', bufFile: '/b/s.buf', metaFile: '/b/s.json', exe: '/opt/bin/claude', args: ['--x'], env: { A: '1' }, pairs: ['B=2'] };
  const plain = L.sessionSpawnLine(base), low = L.sessionSpawnLine({ ...base, priority: { nice: NICE, by: 5 } });
  ok(JSON.stringify(low.argv) === JSON.stringify([NICE, '-n', '5', ...plain.argv]) && JSON.stringify(plain.argv) === '["/n/node","/w/chat-wrapper.js","/b/s.buf","/b/s.json","/opt/bin/claude","--x"]' && JSON.stringify(low.env) === JSON.stringify(plain.env),
    'the line with a priority = `nice -n 5` + the line without it, word for word; with none it is the release\'s line (node first); the env never changes', low.argv);
  // the verdict
  const said = [], quiet = { warn: (l) => said.push(l) };
  const on = SPRI.priorityFor({ log: quiet }), off = SPRI.priorityFor({ serverSetting: (k) => (k === SPRI.SETTING ? false : undefined), log: quiet }), remote = SPRI.priorityFor({ local: false, log: quiet });
  const none1 = SPRI.priorityFor({ nice: () => null, log: quiet }), none2 = SPRI.priorityFor({ nice: () => null, log: quiet });
  ok(gateOf(on.priority) && on.priority.nice === NICE && on.priority.by === 5 && on.fact.by === 5 && off.priority === null && off.fact.why === 'off' && remote.priority === null && remote.fact.why === 'remote'
    && none1.priority === null && none1.fact.why === 'no-nice' && none2.fact.why === 'no-nice' && said.length === 1 && gateOf(/no nice program/.test(said[0])) && SPRI.SETTING === 'agents.lowerCpuPriority',
    'the verdict: on (unset) ⇒ nice +5; the setting off ⇒ none; a remote conversation ⇒ none (its machine\'s own); a machine with NO nice program ⇒ it still starts, at the hub\'s priority, and the journal says so ONCE', { on, off, remote, none1, said });
  const throwing = SPRI.priorityFor({ serverSetting: () => { throw new Error('settings not ready'); }, log: quiet });
  ok(gateOf(throwing.priority) && throwing.priority.by === 5, 'a setting that cannot be read is the default (on) — never a start refused');
  ok(SPRI.factOf({ by: 5 }).by === 5 && SPRI.factOf({ by: 0, why: 'off' }).why === 'off' && SPRI.factOf({ by: 0, why: 'other' }) === null && SPRI.factOf({ by: 30 }) === null && SPRI.factOf('5') === null,
    'a stored fact reads back only in its own shapes');
  // THE REAL ws-create: BOTH local roads
  const X = await drive(wsCreate, { backend: 'claude' });
  const dt = X.spawned[0] ? X.spawned[0].args : [];
  // the dtach road's judgement, ONE function (the red control below re-runs it on the release's copy)
  const dtachNice = (x) => { const a = x && x.spawned[0] ? x.spawned[0].args : []; return a[0] === '-c' && a.indexOf('/n/node') === 8 && JSON.stringify(a.slice(5, 8)) === JSON.stringify([NICE, '-n', '5']); };
  ok(gateOf(dtachNice(X)) && gateOf(X.session) && gateOf(X.session._cpuNice) && X.session._cpuNice.by === 5 && verdictOf(X.metas.some((m) => m.cpuNice && m.cpuNice.by === 5)),
    `the dtach road: dtach -c <sock> -E -r none ${NICE} -n 5 /n/node <wrapper> …; the session's fact {by: 5} and its meta's cpuNice (a restart keeps it)`, dt.slice(0, 10));
  const pipes = [];
  const hosts = { device: async () => ({ openPipeSession: async (o) => { pipes.push(o); return { pid: noProcessPid(77), ready: Promise.resolve({ pid: noProcessPid(77) }), write() { }, kill() { }, resize() { }, onData: null, onExit: null }; } }) };
  const P = await drive(wsCreate, { backend: 'claude' }, { hosts, setting: (k) => (k === 'agentd.localPipeSessions' ? true : undefined) });
  ok(pipes.length === 1 && pipes[0].cmd === NICE && JSON.stringify(pipes[0].args.slice(0, 3)) === '["-n","5","/n/node"]' && !P.spawned.length,
    'the daemon pipe road (agentd.localPipeSessions on): the pipe opens `nice -n 5 /n/node <wrapper> …` — the same line, nothing spawned by dtach', pipes[0] && [pipes[0].cmd, ...pipes[0].args.slice(0, 4)]);
  const OFF = (k) => (k === SPRI.SETTING ? false : undefined);
  const XO = await drive(wsCreate, { backend: 'claude' }, { setting: OFF });
  // THE RED CONTROL: the release's spawn = a ws-create copy with the priority cut out of the line
  const src = read('src/ws-create.js'), M = mutantCopies('session-spawn-line-nice', REPO);
  const CUTP = '              exe: spawnCmd, args: spawnArgs, priority: r6Pri.priority,\n';
  const rel = src.split(CUTP).length === 2 ? M.load('src/ws-create.js', editAnchor(src, CUTP, '              exe: spawnCmd, args: spawnArgs,\n', "src/ws-create.js"), 'no-priority') : null;   // stale-pins: kept (the red control rebuilds the release's line)
  const XR = rel ? await drive(rel, { backend: 'claude' }) : null;
  const scrub = (x) => JSON.stringify(x.spawned[0] && x.spawned[0].args.map((w) => String(w).replace(/sess-\d+-\d+|cw-\d+-\d+/g, 'ID')));
  ok(gateOf(XO.spawned[0]) && gateOf(XR) && gateOf(XR.spawned[0]) && scrub(XO) === scrub(XR) && !XO.spawned[0].args.includes(NICE) && XO.session._cpuNice.why === 'off',
    'the setting OFF = the release\'s spawn, word for word (a copy with the priority cut out of the line) — and the fact says why', { off: scrub(XO), release: XR && scrub(XR) });
  ok(gateOf(XR) && gateOf(XR.spawned[0]) && !XR.spawned[0].args.includes(NICE) && !dtachNice(XR), 'RED CONTROL: that copy (the release) starts the conversation at the hub\'s priority — the dtach-road judgement above, re-run on it, is red', XR && XR.spawned[0] && XR.spawned[0].args.slice(0, 8));
  SPRI._reset(); SPRI.niceProgram({ dirs: [path.join(os.tmpdir(), 'vs-no-nice-here')] });   // this process: a machine with no nice program
  const XN = await drive(wsCreate, { backend: 'claude' });
  ok(gateOf(XN.spawned[0]) && XN.spawned[0].args[5] === '/n/node' && XN.session._cpuNice.why === 'no-nice', 'a machine without the nice program still starts the conversation — at the hub\'s priority, the fact says why', XN.spawned[0] && XN.spawned[0].args.slice(0, 7));
  SPRI._reset();
  // THE REAL JobManager (a copy whose child_process.spawn records — nothing executes): the wrapper's spawn carries it
  const JSRC = read('src/jobs.js'), SP0 = "const { spawn, execFile } = require('child_process');";
  const jobsMod = JSRC.split(SP0).length === 2 ? M.load('src/jobs.js', editAnchor(JSRC, SP0, "const { execFile } = require('child_process'); const spawn = (...a) => globalThis.__vsJobSpawn(...a);", "src/jobs.js"), 'jobs-spawn-seam') : null;
  // B-91aa's remainder (r4591): a job's wrapper is a start of THE STARTER — a vault job's alone the engine's own spawn: this suite's starter
  // records its ask exactly as the seam records a spawn (nothing executes); handed back below
  const CSm = require(path.join(REPO, 'src/server/child-starter.js'));
  CSm.setChildStarter({ run: (cmd, args) => { try { if (globalThis.__vsJobAsked) globalThis.__vsJobAsked(cmd, args); } catch { } return Promise.resolve({ started: true, pid: noProcessPid(4343), starttime: null }); }, noteDirect() { }, stats: () => ({}) });
  // B-574d family (4) (主开发 r11620): the start's answer (its spawn rides its spec's landing on the writer's thread), awaited at most 5 s
  const startedOf = (jm, r) => { const j = r && r.job ? jm.jobs.get(r.job.id) : null; return j ? Promise.race([jm.startAnswer(j, 0), new Promise((res) => setTimeout(res, 5000))]) : Promise.resolve(null); };
  const jobArgv = async (setting) => {
    const got = [];
    globalThis.__vsJobSpawn = (cmd, args) => { got.push([cmd, ...args]); return { pid: noProcessPid(4343), unref() { }, on() { }, once() { }, stdio: [], kill() { } }; };
    globalThis.__vsJobAsked = (cmd, args) => { got.push([cmd, ...args]); };
    const dir = scratchDir('sline-jobs');
    const jm = new jobsMod.JobManager({ dataDir: dir, broadcast() { }, notifyUser() { return { ok: true }; }, log() { }, spawnPriority: () => SPRI.priorityFor({ serverSetting: setting, log: quiet }) });
    jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
    const r = jm.create({ kind: 'task', name: 'nice-check', cmd: { argv: ['sh', '-c', 'true'], cwd: dir }, owner: { conversation: null, sessionId: 's-N', sessionCreatedAt: 1, groupsSnapshot: [] } }, { isUser: true, groups: new Set() });
    await startedOf(jm, r);   // B-574d family (4): a start waits on nothing — its wrapper is asked at its spec's landing, its answer awaited
    try { for (const j of jm.jobs.values()) j.desiredUp = false; jm.shutdown(); } catch { }
    const sp = (got[0] || []).find((w) => /\/spec\.\d+\.json$/.test(String(w)));   // B-f494: the spec the wrapper would read (nothing ran: still on disk)
    let spec = null; try { spec = sp ? JSON.parse(fs.readFileSync(sp, 'utf8')) : null; } catch { spec = null; }
    return { argv: got[0] || null, err: r && r.error, spec };
  };
  const JON = jobsMod ? await jobArgv(() => undefined) : null, JOFF = jobsMod ? await jobArgv(OFF) : null;
  ok(gateOf(JON) && gateOf(JON.argv) && JSON.stringify(JON.argv.slice(0, 4)) === JSON.stringify([NICE, '-n', '5', process.execPath]) && gateOf(/job-wrapper\.js$/.test(JON.argv[4]))
    && gateOf(JOFF) && gateOf(JOFF.argv) && JOFF.argv[0] === process.execPath && JSON.stringify(JOFF.argv.slice(1).map((w) => w.replace(/\/[^ ]*sline-jobs[^/]*/, 'D').replace(/jb-[0-9a-f]+/g, 'J').replace(/\d{10,}/g, 'T'))) === JSON.stringify(JON.argv.slice(4).map((w) => w.replace(/\/[^ ]*sline-jobs[^/]*/, 'D').replace(/jb-[0-9a-f]+/g, 'J').replace(/\d{10,}/g, 'T'))),
    'the jobs road (the real JobManager): its wrapper starts as `nice -n 5 node job-wrapper.js …`; the setting off = `node job-wrapper.js …`, the same words after it', { on: JON && (JON.argv || JON.err), off: JOFF && (JOFF.argv || JOFF.err) });
  // B-f494: A LOWERED JOB'S SCOPE WEIGHS LESS — the spec carries cpuWeight 33 when the start is lowered, none when it is not; RED CONTROL
  // (in memory): the engine without that line writes no weight under the same priority
  const CW = '    if (pri && pri.priority) spec.cpuWeight = JOB_CPU_WEIGHT;\n';   // B-574d unit 2: in the spec's bytes, before the one wait
  let jobsNoW = null, noW = null;   // both edits through scratch.mjs anchored() (test-suite-files-parse §3): a moved line fails by name
  try { jobsNoW = M.load('src/jobs.js', anchored(anchored(JSRC, SP0, "const { execFile } = require('child_process'); const spawn = (...a) => globalThis.__vsJobSpawn(...a);", 'B-f494 the jobs spawn seam'), CW, '', 'B-f494 the engine without the job\'s cpu weight'), 'jobs-no-cpu-weight'); } catch (e) { noW = String((e && e.message) || e).slice(0, 200); }
  if (!jobsNoW) ok(false, `the control «the engine without the job's cpu weight» built nothing — ${noW}`);
  else {
    const ctl = await (async () => { const got = []; globalThis.__vsJobSpawn = (cmd, args) => { got.push([cmd, ...args]); return { pid: noProcessPid(4345), unref() { }, on() { }, once() { }, stdio: [], kill() { } }; }; globalThis.__vsJobAsked = (cmd, args) => { got.push([cmd, ...args]); };
      const dir = scratchDir('sline-jobs-nw'); const jm = new jobsNoW.JobManager({ dataDir: dir, broadcast() { }, notifyUser() { return { ok: true }; }, log() { }, spawnPriority: () => SPRI.priorityFor({ serverSetting: () => undefined, log: quiet }) });
      jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
      await startedOf(jm, jm.create({ kind: 'task', name: 'nice-cw', cmd: { argv: ['sh', '-c', 'true'], cwd: dir }, owner: { conversation: null, sessionId: 's-W', sessionCreatedAt: 1, groupsSnapshot: [] } }, { isUser: true, groups: new Set() }));
      try { for (const j of jm.jobs.values()) j.desiredUp = false; jm.shutdown(); } catch { }
      const sp = (got[0] || []).find((w) => /\/spec\.\d+\.json$/.test(String(w))); try { return sp ? JSON.parse(fs.readFileSync(sp, 'utf8')) : null; } catch { return null; } })();
    ok(!!JON && !!JON.spec && JON.spec.cpuWeight === 33 && !!JOFF && !!JOFF.spec && JOFF.spec.cpuWeight === undefined && !!ctl && ctl.cpuWeight === undefined,
      `B-f494: a lowered job's spec asks its scope for CPUWeight ${JON && JON.spec && JON.spec.cpuWeight} (nice +5's share of 100); the setting off asks none; RED CONTROL: the engine without that line asks none under the same priority`, { on: JON && JON.spec && JON.spec.cpuWeight, off: JOFF && JOFF.spec && JOFF.spec.cpuWeight, ctl: ctl && ctl.cpuWeight });
  }
  // (its verdict's LENS THREE should) THE WRAPPER'S 'error' LISTENER RUNS: the stub child is a real EventEmitter; an exec that
  // fails late (the nice program gone since the one look) is ONE journal line, never a throw out of the child's emitter. B-91aa's
  // remainder: the engine's own spawn is a VAULT job's alone (its values ride fd 3) — the scene starts the job through the starter, then
  // its vault start (a stand-in door) on that road
  const { EventEmitter } = require('events');
  const errRun = async (mod, tag) => {
    const logs = []; let kid = null;
    globalThis.__vsJobSpawn = () => { kid = Object.assign(new EventEmitter(), { pid: noProcessPid(4344), unref() { }, stdio: [], kill() { } }); return kid; };
    globalThis.__vsJobAsked = null;
    const dir = scratchDir(`sline-jobs-${tag}`);
    const door = { gate: () => ({ go: true, plan: [{ name: 'K', fd: 3, env: 'K_FD' }] }), payload: () => ({ ok: true, frame: Buffer.from('a stand-in frame') }), noteUses() { } };
    const jm = new mod.JobManager({ dataDir: dir, broadcast() { }, notifyUser() { return { ok: true }; }, log: (l) => logs.push(String(l)), vaultJob: door, spawnPriority: () => SPRI.priorityFor({ serverSetting: () => undefined, log: quiet }) });
    jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
    const made = jm.create({ kind: 'task', name: 'nice-err', cmd: { argv: ['sh', '-c', 'true'], cwd: dir }, owner: { conversation: null, sessionId: 's-E', sessionCreatedAt: 1, groupsSnapshot: [] } }, { isUser: true, groups: new Set() });
    const j0 = made && made.job ? jm.jobs.get(made.job.id) : null;
    if (j0) { await Promise.race([jm.startAnswer(j0, 0), new Promise((res) => setTimeout(res, 5000))]); j0.vault = [{ name: 'K', ref: 'vault://k' }]; try { jm._spawn(j0, 'manual'); } catch { } await Promise.race([jm.startAnswer(j0, 0), new Promise((res) => setTimeout(res, 5000))]); }   // a vault job's start: the engine's own spawn (B-574d family (4): at its spec's landing, awaited)
    let threw = null;
    try { if (kid) kid.emit('error', Object.assign(new Error(`spawn ${NICE} ENOENT`), { code: 'ENOENT' })); } catch (e) { threw = e; }
    try { for (const j of jm.jobs.values()) j.desiredUp = false; jm.shutdown(); } catch { }
    return { spawned: !!kid, threw: threw ? (threw.code || threw.message) : null, said: logs.filter((l) => l.includes(`its wrapper did not start (${NICE}): spawn ${NICE} ENOENT`)).length };
  };
  const ERR = jobsMod ? await errRun(jobsMod, 'err') : null;
  const LIS = "      child.once('error', (e) => {";
  const SEAM = JSRC.split(SP0).length === 2 ? JSRC.replace(SP0, "const { execFile } = require('child_process'); const spawn = (...a) => globalThis.__vsJobSpawn(...a);").split('\n') : [];
  const noLis = SEAM.filter((l) => !l.startsWith(LIS));
  const jobsNoLis = SEAM.length && noLis.length === SEAM.length - 1 ? M.load('src/jobs.js', noLis.join('\n'), 'jobs-no-error-listener') : null;
  const NOL = jobsNoLis ? await errRun(jobsNoLis, 'err-red') : null;
  ok(gateOf(ERR) && gateOf(ERR.spawned) && ERR.threw === null && ERR.said === 1 && gateOf(NOL) && gateOf(NOL.spawned) && NOL.threw === 'ENOENT' && NOL.said === 0,
    `a job wrapper whose exec fails late (a vault job: the engine's own spawn) is ONE journal line («its wrapper did not start (${NICE}): …»), never a throw out of the child; RED CONTROL: without the listener the same 'error' throws (${NOL && NOL.threw})`, { ERR, NOL });
  delete globalThis.__vsJobSpawn; delete globalThis.__vsJobAsked; CSm.setChildStarter(null);   // the hub's own starter again
  // REAL PROCESSES: the line started as the roads start it — the wrapper, its child and the child's child each report their niceness
  const { spawnSync } = require('child_process');
  const stand = path.join(scratchDir('sline-nice'), 'stand-in.cjs');
  fs.writeFileSync(stand, "const os = require('os'), { spawnSync } = require('child_process');\n"
    + "if (process.argv[2] === 'child') { const g = spawnSync(process.execPath, ['-e', 'process.stdout.write(String(require(\"os\").getPriority()))'], { encoding: 'utf8' }); process.stdout.write(os.getPriority() + ' ' + g.stdout); }\n"
    + "else { const c = spawnSync(process.execPath, [__filename, 'child'], { encoding: 'utf8' }); process.stdout.write(os.getPriority() + ' ' + c.stdout); }\n");
  const mine = os.getPriority();
  // run(priority, from): THE line started as the roads start it, from a parent at niceness `from` — the suite's own, or raised to
  // it by the REAL nice program in front (its own name, never a copy: a multi-call program decides what it is by its file name)
  const run = (priority, from = mine) => {
    const l = L.sessionSpawnLine({ node: process.execPath, wrapper: stand, bufFile: 'b', metaFile: 'm', exe: '/bin/true', priority });
    const argv = from > mine ? [NICE, '-n', String(from - mine), ...l.argv] : l.argv;
    const r = spawnSync(argv[0], argv.slice(1), { encoding: 'utf8', timeout: 20000 }); return String(r.stdout || '').trim().split(/\s+/).map(Number);
  };
  // THE JUDGE, one for EVERY niceness it can meet (主开发 r598: the box's tier runs at 15 since the hub starts its jobs lowered):
  // lowered = min(19, base + 5) and ABOVE plain, plain = base. At 19 itself no step can be shown: a judged PREMISE (all six read
  // 19), said by name — never a silent pass and never a red for the place it runs in
  const judge = (base, low, plain) => (base >= 19
    ? { premise: true, ok: low.length === 3 && plain.length === 3 && [...low, ...plain].every((n) => n === 19) }
    : { premise: false, ok: low.length === 3 && plain.length === 3 && low.every((n) => n === Math.min(19, base + 5)) && plain.every((n) => n === base) && Math.min(19, base + 5) > base });
  const LOW = SPRI.priorityFor({ log: quiet }).priority, PLAIN = SPRI.priorityFor({ serverSetting: OFF, log: quiet }).priority;
  // from this suite's own niceness, from 15 (the box's tier today) and from 19 (the cap) — each one this suite can reach (a niceness
  // is never lowered without privilege, so a base under the suite's own is not made, and that is said)
  // r6142 (主开发, lane bl-ci): A LEG THAT DOES NOT FORM AT THE RUN's NICENESS SAYS SO BY NAME. Below 15 the judge runs from three places
  // (its own, 15, 19: two legs each under the cap, one PREMISE at it — five legs); a run at a higher niceness forms fewer (a base under
  // its own is never made, and its own may BE 15 or 19). The legs it does not form are one NAMED skip line — the gate counts it, the
  // step-A compare reads «(the run's niceness N): L legs not formed» as the same, by the run's form — never a smaller «all pass» alone
  // ONE rule, read by the loop below AND by the count: the judges a run at niceness m makes (its own, 15, 19 — never a base under its own),
  // the legs each makes (a PREMISE at the cap, REAL + CONTROL under it), the five a run under 15 forms, and the one named line for the rest
  const legsAt = (base) => (base >= 19 ? 1 : 2), basesAt = (m) => [...new Set([m, 15, 19])].sort((a, b) => a - b).filter((b) => b >= m);
  const formedAt = (m) => basesAt(m).reduce((n, b) => n + legsAt(b), 0), FULL_FORM = formedAt(0);
  const runFormLine = (m) => (formedAt(m) < FULL_FORM ? `  ⊘ SKIP (the run's niceness ${m}): ${FULL_FORM - formedAt(m)} legs not formed — of the judge's ${FULL_FORM} a run under 15 forms (from its own niceness, 15 and 19), a run at ${m} forms ${formedAt(m)}: a niceness is never lowered without privilege` : '');
  // THE TABLE, pinned where the tier runs (niceness 0 on the test machines; the box's step A runs at 19): five below 15, three from 15 to
  // 18, one at 19 — and the printed line reads, by the step-A compare's own pattern, the legs the count lacks
  const RUNFORM_RE = /\(the run's niceness (\d+)\): (\d+) legs? not formed/;   // the step-A compare's reading (compare-step-a-d.py), the same pattern
  const table = Array.from({ length: 20 }, (_, m) => formedAt(m)), want = Array.from({ length: 20 }, (_, m) => (m < 15 ? 5 : m < 19 ? 3 : 1));
  const readBack = (m) => { const x = RUNFORM_RE.exec(runFormLine(m)); return x ? [Number(x[1]), Number(x[2])] : null; };
  ok(JSON.stringify(table) === JSON.stringify(want) && runFormLine(0) === '' && runFormLine(14) === '' && JSON.stringify(readBack(15)) === '[15,2]' && JSON.stringify(readBack(17)) === '[17,2]' && JSON.stringify(readBack(19)) === '[19,4]'
    && verdictOf(Array.from({ length: 20 }, (_, m) => (readBack(m) ? readBack(m)[1] : 0) + formedAt(m)).every((n) => n === FULL_FORM)),
    `THE RUN's FORM (r6142): the judges a run makes, by its niceness 0–19, form ${table.join(' ')} legs (five under 15, three from 15 to 18, one at 19); a run that forms fewer says so on ONE named line the step-A compare reads back to the full ${FULL_FORM} (at 15: 2 not formed, at 19: 4) — and a run under 15 says nothing`);
  if (runFormLine(mine)) console.log(runFormLine(mine));
  for (const base of basesAt(mine)) {
    const low = run(LOW, base), plain = run(PLAIN, base), j = judge(base, low, plain);
    ok(verdictOf(j.ok), j.premise
      ? `PREMISE (judged) from niceness ${base}, the cap: no step below it can be shown — all three processes read 19, lowered and plain alike`
      : `REAL processes from niceness ${base}${base === mine ? ' (this suite\'s own)' : ''}: the line's first process, its child and the child's child run at ${Math.min(19, base + 5)} (${base} + 5, at most 19) — born with it, inherited; the setting off ⇒ all three at ${base}`, { low, plain });
    if (legsAt(base) > 1) ok(!judge(base, plain, plain).ok, `CONTROL from niceness ${base}: the same judge on a start NOT lowered (the plain run in the lowered place) is RED`, { plain });
  }
  // THE SPAWN CENSUS reads each road's ONE place (scripts/spawn-env-census.mjs PRIORITY_ROADS — test-architecture §94b)
  const C = await import(path.join(REPO, 'scripts/spawn-env-census.mjs'));
  const FILES = C.filesOf(REPO), rd = (patch) => (f) => (f in patch ? patch[f] : (() => { try { return read(f); } catch { return ''; } })());
  const clean = C.priorityJudge(rd({}), FILES);
  const cutWs = C.priorityJudge(rd({ 'src/ws-create.js': src.replace(CUTP, '              exe: spawnCmd, args: spawnArgs,\n') }), FILES);   // stale-pins: kept (the red control rebuilds the release's line)
  const cutJob = C.priorityJudge(rd({ 'src/jobs.js': JSRC.replace('const argv = [...priorityArgv(pri && pri.priority), process.execPath,', 'const argv = [process.execPath,') }), FILES);
  const VRS = read('src/server/vault-run-door.js'), cutVault = C.priorityJudge(rd({ 'src/server/vault-run-door.js': VRS.replace('if (by && child && child.pid) { try { lowerImpl(child.pid, by); } catch { } }', '') }), FILES);   // B-7f18
  const BRS = read('src/server/boot-restore.js'), RA = "exe: 'ssh', args: sshArgs });";
  const twoInBr = C.priorityJudge(rd({ 'src/server/boot-restore.js': BRS.replace(RA, RA + "\n      sessionSpawnLine({ node: NODE_CMD, wrapper: CHAT_WRAPPER, bufFile, metaFile: metaFileW, exe: 'claude' });") }), FILES);
  const newRoad = C.priorityJudge(rd({ 'src/server/new-road.js': "const { sessionSpawnLine } = require('../spawn/line.js');\nsessionSpawnLine({ node: 'n', wrapper: 'w', bufFile: 'b', metaFile: 'm', exe: 'x' });\n" }), [...FILES, 'src/server/new-road.js']);
  ok(!clean.length && gateOf(cutWs.some((r) => /PRIORITY ROAD src\/ws-create\.js/.test(r))) && gateOf(cutJob.some((r) => /PRIORITY ROAD src\/jobs\.js/.test(r))) && gateOf(newRoad.some((r) => /UNLISTED session line src\/server\/new-road\.js/.test(r)))
    && gateOf(twoInBr.some((r) => /PRIORITY EXCEPTION src\/server\/boot-restore\.js: 2 session line/.test(r))) && verdictOf(cutVault.some((r) => /PRIORITY ROAD src\/server\/vault-run-door\.js/.test(r))),
    `THE SPAWN CENSUS: the ${C.PRIORITY_ROADS.length} places read clean; RED for the ws-create line with its priority cut, the job spawn without it, the vault run door's command without it (B-7f18), a NEW caller of the session line with no row, and a SECOND (local) line in the excepted file`, { clean, cutWs, cutJob, cutVault, newRoad, twoInBr });
  ok(gateOf(/session\._cpuNice = ocPty \? ocServeFact\(\) : \(session\.host && session\._cpuNice !== undefined \? \(session\._cpuNice \|\| SPRI\.factOf\(\(readSessionMeta\(sockName\) \|\| \{\}\)\.cpuNice\)\) : r6Pri\.fact\);/.test(src)) && verdictOf(/child\.once\('error', /.test(JSRC)),
    'an OpenCode serve terminal (its pty is the serve\'s, never this line) states the SERVE\'s fact (B-460d\'s remainder: ocServeFact — the serve starts below the hub); a job wrapper whose exec fails late is an error event the engine catches, never the hub\'s crash');
  // the words a person reads (Session Properties' row, src/lib/cpu-priority-words.js)
  const { cpuPriorityWords } = await import(path.join(REPO, 'src/lib/cpu-priority-words.js'));
  const tt = (k, p) => String(k).replace(/\{(\w+)\}/g, (m, n) => (p && p[n] !== undefined ? p[n] : m));
  const words = [{ by: 5 }, { by: 0, why: 'off' }, { by: 0, why: 'no-nice' }, { by: 0, why: 'remote' }, null, { by: 0, why: 'x' }].map((f) => cpuPriorityWords(f, tt));
  ok(words[0] === 'Below the server (nice +5) — and everything it starts' && gateOf(/off in Settings/.test(words[1])) && gateOf(/no nice program/.test(words[2])) && gateOf(/its own machine/.test(words[3])) && words[4] === null && words[5] === null,
    'Session Properties\' «CPU priority» row: below the server (nice +5), the server\'s own with its reason, a remote machine\'s own — no row for a start that predates the fact', words);
  const SPROPS = read('src/lib/session-props.js'), SV = read('server.js'), BR = read('src/server/boot-restore.js'), SB = read('src/lib/sidebar.js');
  ok(gateOf(/const cpuWords = cpuPriorityWords\(s\.cpuNice, t, \{ remote: !!s\.host \}\);[^\n]*\n    if \(cpuWords\) row\(idSec, t\('CPU priority'\), escHtml\(cpuWords\)\);/.test(SPROPS)) && gateOf(/cpuNice: s\._cpuNice \|\| null/.test(SV)) && gateOf(/\n  cpuNice: \{ digest: null \},/.test(SB)) && verdictOf(/\n    _cpuNice: meta\.cpuNice && /.test(BR)),
    'the fact\'s road to the row: the session list carries `cpuNice` (a carried-only live fact), the restore reads the meta back, the identity section draws the row');
}
console.log('— ⑤ B-460d\'s remainder: a PAIRED machine\'s conversation starts below ITS machine\'s agent — the same verdict, that machine\'s own nice program');
{
  const SPRI = require(path.join(REPO, 'src/server/spawn-priority.js')), NP = require(path.join(REPO, 'src/nice-program.js'));
  const AG = read('src/agentd/agentd.js');
  NP._resetNice(); const winLook = NP.niceProgram({ platform: 'win32', access: () => { } }); NP._resetNice();
  ok(SPRI.niceProgram === NP.niceProgram && SPRI.NICE_DIRS === NP.NICE_DIRS && winLook === null && !/function niceProgram/.test(read('src/server/spawn-priority.js'))   // stale-pins: kept (the look moved OUT of spawn-priority.js on purpose: this pins its absence there)
    && gateOf(AG.includes("const { niceProgram, serveStartOf } = require('../nice-program.js');")) && verdictOf(AG.includes('nicePath: niceProgram(),')),
    'THE nice look lives in ONE shared file (src/nice-program.js): the hub\'s verdict uses it, the device agent\'s hello says its answer (nicePath); none on Windows', { winLook });
  const T = [[{ nicePath: '/usr/bin/nice', platform: 'linux' }, '/usr/bin/nice'], [{ nicePath: '/opt/homebrew/bin/nice', platform: 'darwin' }, '/opt/homebrew/bin/nice'],
    [{ nicePath: 'nice' }, null], [{ nicePath: '/usr/bin/ni ce' }, null], [{ nicePath: '/usr/bin/nice\u202e' }, null], [{ nicePath: '/usr/bin/nice\n' }, null],
    [{ nicePath: '/' + 'x'.repeat(1024) }, null], [{ nicePath: '/usr/bin/nice', platform: 'win32' }, null], [{ nicePath: 42 }, null], [{ nicePath: null }, null], [{}, null], [null, null]];
  const wrongP = T.filter(([h, want]) => SPRI.nicePathOf(h) !== want);
  ok(!wrongP.length, `PURE nicePathOf, ${T.length} rows: an absolute path with no space, control or direction-changing character, ≤ 1024, never from a Windows agent — else none`, wrongP);
  const H = { nicePath: '/usr/bin/nice', platform: 'linux' }, OFFS = (k) => (k === SPRI.SETTING ? false : undefined);
  const dOn = SPRI.devicePriorityFor({ hello: H }), dOff = SPRI.devicePriorityFor({ serverSetting: OFFS, hello: H }), dOld = SPRI.devicePriorityFor({ hello: { platform: 'linux' } });
  const dNone = SPRI.devicePriorityFor({ hello: { nicePath: null, platform: 'linux' } }), dWin = SPRI.devicePriorityFor({ hello: { nicePath: '/usr/bin/nice', platform: 'win32' } }), dNo = SPRI.devicePriorityFor({});
  const dThrow = SPRI.devicePriorityFor({ serverSetting: () => { throw new Error('settings not ready'); }, hello: H });
  const remoteFact = (x) => x.priority === null && x.fact.by === 0 && x.fact.why === 'remote';
  ok(JSON.stringify(dOn) === JSON.stringify({ priority: { nice: '/usr/bin/nice', by: 5 }, fact: { by: 5 } }) && gateOf(dThrow.priority) && dThrow.priority.by === 5 && gateOf([dOld, dNone, dWin, dNo].every(remoteFact))
    && dOff.priority === null && dOff.fact.by === 0 && dOff.fact.why === 'off' && SPRI.devicePriorityFor({ serverSetting: OFFS, hello: {} }).fact.why === 'off',
    'the device\'s verdict IS priorityFor with the machine\'s own nice program: on ⇒ ITS nice -n 5, the fact {by: 5}; a setting that cannot be read = on; the hub\'s switch OFF ⇒ none, the fact «off in Settings» (r705 (1): the reason a person can change, as a local start says it — an older agent too); an older agent (no nicePath), a machine with none, a Windows agent, no hello ⇒ today\'s answer (none, «set by its own machine»)', { dOn, dOff, dOld, dNone, dWin, dNo });
  SPRI._reset();
  { const jl = [], jlog = { warn: (l) => jl.push(l) }, m1 = { id: 'dial-m1', name: 'desk one' }, m2 = { id: 'dial-m2', name: 'desk two' };
    SPRI.devicePriorityFor({ hello: { platform: 'linux' }, machine: m1, log: jlog }); SPRI.devicePriorityFor({ hello: { nicePath: null, platform: 'linux' }, machine: m1, log: jlog });
    SPRI.devicePriorityFor({ hello: { platform: 'win32' }, machine: m2, log: jlog }); SPRI.devicePriorityFor({ hello: H, machine: { id: 'dial-m3', name: 'desk three' }, log: jlog });
    SPRI.devicePriorityFor({ serverSetting: OFFS, hello: {}, machine: { id: 'dial-m4', name: 'desk four' }, log: jlog });
    ok(jl.length === 2 && gateOf(/^\[spawn-priority\] dial-m1: its agent states no nice program/.test(jl[0])) && gateOf(/^\[spawn-priority\] dial-m2: /.test(jl[1])) && !jl.some((l) => /dial-m3|dial-m4|desk /.test(l)),
      'r705 (2): a paired machine whose agent states no nice program (an older agent, none there, Windows) is said in the journal ONCE a machine, by its id (never the name a person gave it — row B-ae8c); a lowered one and the switch off say nothing', jl); }
  SPRI._reset(); const said = []; SPRI.devicePriorityFor({ hello: { nicePath: null } }); SPRI.devicePriorityFor({ hello: H });
  const hubNone = SPRI.priorityFor({ nice: () => null, log: { warn: (l) => said.push(l) } }); SPRI._reset();
  ok(hubNone.fact.why === 'no-nice' && said.length === 1, 'a paired machine\'s answer never says nor spends the hub\'s own once-said «no nice program» line', said);
  const plainSpec = L.withPriority({ cmd: 'sh', args: ['-lc', 'x'] }, null), lowSpec = L.withPriority({ cmd: 'sh', args: ['-lc', 'x'] }, dOn.priority);
  let badW = null; try { L.withPriority({ cmd: 'sh', args: [] }, { nice: 'nice', by: 5 }); } catch (e) { badW = e.message; }
  ok(JSON.stringify({ ...plainSpec, cwd: '/w' }) === JSON.stringify({ cmd: 'sh', args: ['-lc', 'x'], cwd: '/w' }) && JSON.stringify(lowSpec) === JSON.stringify({ cmd: '/usr/bin/nice', args: ['-n', '5', 'sh', '-lc', 'x'] }) && verdictOf(/absolute/.test(String(badW))),
    'the paired spec\'s builder: none ⇒ the release\'s spec byte for byte (its keys in their order); a priority ⇒ `<its nice> -n 5 sh -lc …` (priorityArgv\'s words); a bare name refused by name', { plainSpec, lowSpec, badW });
  const DIAL = read('src/spawn/dial.js'), WSC = read('src/ws-create.js'), cnt = (s, x) => s.split(x).length - 1;
  ok(cnt(DIAL, 'SPRI.devicePriorityFor({ serverSetting, hello: await deviceHello(), machine: h })') === 2 && cnt(DIAL, 'const devPri = dialKeeperSid ? null : SPRI.devicePriorityFor(') === 1
    && cnt(DIAL, 'const devPri = heldSid ? null : SPRI.devicePriorityFor(') === 1 && cnt(DIAL, 'pty: heldSid ? again : { ...withPriority(HOLD.startSpec({ sid: id,') === 1 && cnt(DIAL, 'command: shellCmd }), devPri.priority), ...screen },') === 1
    && cnt(DIAL, "spawn: { ...withPriority({ cmd: 'sh', args: ['-lc', shellCmd] }, devPri.priority), cwd } }") === 1
    && cnt(DIAL, "{ cmd: 'sh', args: ['-lc', shellCmd]") === 1 && cnt(DIAL, 'session._cpuNice = heldSid ? null : devPri.fact;') === 1 && cnt(DIAL, 'session._cpuNice = dialKeeperSid ? null : devPri.fact;') === 1 && gateOf(DIAL.includes('hosts.connectedDevice(h.id)'))
    && verdictOf(WSC.includes('session._cpuNice = ocPty ? ocServeFact() : (session.host && session._cpuNice !== undefined ? (session._cpuNice || SPRI.factOf((readSessionMeta(sockName) || {}).cpuNice)) : r6Pri.fact);')),
    'THE WIRING: both dial branches (the terminal\'s pty, the chat\'s pipe session) ask the device\'s verdict from a link already up and build their spec with the builder — no spec left without it; each fresh start keeps ITS machine\'s fact (ws-create keeps a paired start\'s own)');
  // THE LADDER ITSELF (the round's S2): src/spawn/dial.js's terminal and chat, driven with a stand-in device — Integration off, no
  // account, a bridge that answers a port — and the cfg file each writes read back (what the attach client hands the device)
  const DL = require(path.join(REPO, 'src/spawn/dial.js')), dlDir = scratchDir('sline-dial');
  const helloDm = { helloInfo: () => ({ nicePath: '/usr/bin/nice', platform: 'linux' }) };
  let dn = 0;
  const drive5 = async (mode, { hosts, data = {}, setting, DLm = DL, creator = {} } = {}) => {
    const sent = [], session = {}, id = `d5-${mode}-${++dn}`;
    const ctx = { hosts, path, fs, os, AGENT_BIN_DIR: '/x/bin', EDITOR_CMD: '/x/code', PORT: 3999, ownerWriteRefusal: () => null, cliConfigPlanB64: () => '', serverSetting: setting || (() => undefined),
      ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node', agentdRemote: { lockedWhy: () => null, agentdDir: dlDir, attachBundle: '/a/attach.js' }, dialBridge: { ensure: async () => 41234 } };
    const c = { ctx, execFileAsync: async () => ({ stdout: '' }), ws: { ...creator, send: (m) => sent.push(m) }, data: { reqId: 1, ...data }, id, backend: 'claude', SP: {}, sessionMode: mode, session, cwd: '/home/u/p',
      spawnAccount: null, integrationOn: false, spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts: () => require('../src/resume-store.js').writerSweepOpts('claude', new Map(), null), h: { id: 'dial-d5', name: 'd5', deviceId: 'd5', transport: 'dial' },
      shq: (x) => `'${String(x).split("'").join(`'\\''`)}'`, rcmd: 'claude', rargs: [], spawnCmd: 'claude', spawnArgs: [], spawnEnvPairs: [], spawnCwd: '/home/u/p' };
    const ans = await DLm[mode](c);
    let cfg = null; try { cfg = JSON.parse(fs.readFileSync(path.join(dlDir, 'session-' + id + '.json'), 'utf8')); } catch { }
    return { ans, cfg, session, sent };
  };
  const upH = { connectedDevice: () => helloDm };
  const cT = await drive5('terminal', { hosts: upH }), cC = await drive5('chat', { hosts: upH });
  const lowCfg = (x, c = '-lc') => !!x && x.cmd === '/usr/bin/nice' && JSON.stringify(x.args.slice(0, 4)) === JSON.stringify(['-n', '5', 'sh', c]);
  const relCfg = (x, keys, c = '-lc') => !!x && x.cmd === 'sh' && x.args[0] === c && JSON.stringify(Object.keys(x)) === JSON.stringify(keys);
  // B-fb3d: a terminal's one start is the holder's text (src/spawn/dial-hold.js: sh -c START sh <sid> …) — the same words in front of it
  const heldStart = (x, n) => !!x && JSON.stringify(x.args.slice(-4, -3)) === JSON.stringify([n]) && x.args[x.args.length - 1].includes('claude');
  ok(gateOf(lowCfg(cT.cfg && cT.cfg.pty, '-c')) && gateOf(heldStart(cT.cfg.pty, 'd5-terminal-1')) && cT.cfg.again.cmd === 'sh' && cT.cfg.hold.sid === 'd5-terminal-1' && cT.session.keeperSid === 'd5-terminal-1' && JSON.stringify(Object.keys(cT.cfg.pty)) === '["cmd","args","cwd","env","cols","rows"]' && gateOf(lowCfg(cC.cfg && cC.cfg.spawn)) && cT.session._cpuNice?.by === 5 && cC.session._cpuNice?.by === 5 && !cT.sent.length && !cC.sent.length,
    'THE LADDER (src/spawn/dial.js, a stand-in device whose hello names its nice): the terminal\'s one start (nice -n 5 sh -c <the holder\'s text>) and the chat\'s pipe-session spec (nice -n 5 sh -lc …) start with THAT nice; each start\'s fact {by: 5}', { pty: cT.cfg && cT.cfg.pty, spawn: cC.cfg && cC.cfg.spawn, sent: [...cT.sent, ...cC.sent] });
  const reD = await drive5('chat', { hosts: { connectedDevice: () => null, device: async () => helloDm } });
  ok(gateOf(lowCfg(reD.cfg && reD.cfg.spawn)) && reD.session._cpuNice?.by === 5, 'a cached handle a re-dial left behind (connectedDevice: none): the create asks the dial road itself and still lowers');
  const noneC = await drive5('chat', { hosts: {} }), noneT = await drive5('terminal', { hosts: {} }), offC = await drive5('chat', { hosts: upH, setting: OFFS }), adopt = await drive5('chat', { hosts: upH, data: { keeperSid: 'k-live-1' } });
  ok(gateOf(relCfg(noneC.cfg && noneC.cfg.spawn, ['cmd', 'args', 'cwd'])) && gateOf(relCfg(noneT.cfg && noneT.cfg.pty, ['cmd', 'args', 'cwd', 'env', 'cols', 'rows'], '-c')) && noneC.session._cpuNice?.why === 'remote' && noneT.session._cpuNice?.why === 'remote'
    && gateOf(relCfg(offC.cfg && offC.cfg.spawn, ['cmd', 'args', 'cwd'])) && offC.session._cpuNice?.why === 'off' && !!adopt.cfg && !adopt.cfg.spawn && adopt.session._cpuNice === null
    && !lowCfg(noneC.cfg && noneC.cfg.spawn) && !lowCfg(offC.cfg && offC.cfg.spawn),
    'the release\'s spec, its keys in their order: no hello (an older agent, no handle) — both branches — with the fact «set by its own machine», and the setting off with «off in Settings»; an ADOPTED start sends no spec and states NO fact (no row: its child keeps the priority it started with); the judge reads each of them NOT lowered (the control)', { noneC: noneC.cfg, offC: offC.cfg, adopt: adopt.cfg, adoptFact: adopt.session._cpuNice });
  // THE CREATE TO ITS META WRITE (主开发 r705 (5)): the REAL ws-create with a dial host — the fact the ladder sets survives to
  // the meta write; an ADOPTED start keeps what its meta held and claims nothing when it held none (r705 (3)). RED CONTROL: a
  // ws-create copy whose line drops the ladder's fact (the release's form) writes «set by its own machine» for a lowered start
  const H5 = { id: 'dial-d5c', name: 'd5c', deviceId: 'd5c', transport: 'dial' };
  const hostsC = new Proxy({ get: (hid) => (hid === H5.id ? H5 : null), connectedDevice: () => helloDm }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined)) });
  const DCTX = { dialBridge: { ensure: async () => 41235 }, agentdRemote: { lockedWhy: () => null, agentdDir: dlDir, attachBundle: '/a/attach.js' } };
  const metaFact = (x) => { const m = x.metas.find((mm) => mm && 'cpuNice' in mm && 'host' in mm); return m ? m.cpuNice : 'no meta'; };
  const sentOf = (x) => x.sent.map((m) => m.type + (m.message ? ': ' + String(m.message).slice(0, 120) : ''));
  const xLow = await drive(wsCreate, { hostId: H5.id, backend: 'claude' }, { hosts: hostsC, extra: DCTX });
  const xKept = await drive(wsCreate, { hostId: H5.id, backend: 'claude', keeperSid: 'k-live-2' }, { hosts: hostsC, extra: { ...DCTX, readSessionMeta: () => ({ cpuNice: { by: 5 } }) } });
  const xNone = await drive(wsCreate, { hostId: H5.id, backend: 'claude', keeperSid: 'k-live-3' }, { hosts: hostsC, extra: DCTX });
  const MD = mutantCopies('session-spawn-line-dial', REPO), WSRC = read('src/ws-create.js');
  const KEEP = '(session.host && session._cpuNice !== undefined ? (session._cpuNice || SPRI.factOf((readSessionMeta(sockName) || {}).cpuNice)) : r6Pri.fact)';
  let xRel = null; try { xRel = await drive(MD.load('src/ws-create.js', anchored(WSRC, KEEP, 'r6Pri.fact', 'r705 the ladder fact dropped'), 'dial-fact-dropped'), { hostId: H5.id, backend: 'claude' }, { hosts: hostsC, extra: DCTX }); } catch (e) { xRel = { error: String(e && e.message).slice(0, 200) }; }
  ok(gateOf(xLow.session) && xLow.session._cpuNice?.by === 5 && metaFact(xLow)?.by === 5 && gateOf(xKept.session) && xKept.session._cpuNice?.by === 5 && metaFact(xKept)?.by === 5
    && gateOf(xNone.session) && xNone.session._cpuNice === null && metaFact(xNone) === undefined,
    'THE CREATE (the real ws-create, a dial host): the fact the ladder sets survives to the meta write ({by: 5}); an ADOPTED start keeps the fact its meta held ({by: 5}) and, holding none, claims nothing (no cpuNice)',
    { low: [xLow.session && xLow.session._cpuNice, metaFact(xLow), sentOf(xLow)], kept: [xKept.session && xKept.session._cpuNice, metaFact(xKept), sentOf(xKept)], none: [xNone.session && xNone.session._cpuNice, metaFact(xNone), sentOf(xNone)] });
  ok(!!xRel && !xRel.error && gateOf(xRel.session) && metaFact(xRel)?.why === 'remote', 'RED CONTROL: a ws-create whose line drops the ladder\'s fact writes «set by its own machine» for that lowered start — the leg above is red on it', xRel && (xRel.error || { fact: metaFact(xRel), sent: sentOf(xRel) }));
  await looksFirst('src/spawn/dial.js', (hosts, data, DLm) => drive5('chat', { hosts: { ...upH, ...hosts }, data, DLm }), (src, tag) => MD.load('src/spawn/dial.js', src, tag));
  await goesOnWithNone('src/spawn/dial.js', (hosts, data, creator, DLm) => drive5('chat', { hosts: { ...upH, ...hosts }, data, creator, DLm }), (src, tag) => MD.load('src/spawn/dial.js', src, tag), { named: true });
  // a member of a team: its mode was judged for the hub's own machine (src/team-opening.js elsewhere), so its start goes to no paired one, whether its program still runs there or not
  {
    const to = async (live, creator, mod) => { const x = await drive(mod || wsCreate, { backend: 'claude', resume: true, resumeId: 'r9-abc' }, { hosts: new Proxy({ conversationOwner: () => H5.id, findKeeperFor: async () => (live ? { sid: 'k-live-9', kind: 'agentd' } : null) }, { get: (t, k) => (k in t ? t[k] : hostsC[k]) }), extra: DCTX, creator }), err = x.sent.map((m) => (typeof m === 'string' ? JSON.parse(m) : m)).find((m) => m.type === 'error'); return err ? `${x.session ? 'something' : 'nothing'} ${err.code}: ${err.message}` : x.session && x.session.host === H5.id ? 'goes there' : 'nothing'; };
    const LINE_HERE = { _lineHere: true }, four = async (mod) => [await to(true, LINE_HERE, mod), await to(false, LINE_HERE, mod), await to(true, {}, mod), await to(false, {}, mod)], got = await four(), red = await four(MD.load('src/ws-create.js', anchored(WSRC, "require('./team-opening.js').elsewhere(ws, ", "require('./team-opening.js').elsewhere(null, ", 'nobody asks where it was judged for'), 'judged-here-start-there'));
    ok(got.slice(0, 2).every((r) => /^nothing team_here_only: it was last seen on \S+, and a team runs on VibeSpace's own machine alone: nothing was started there$/.test(r)) && got[2] === 'goes there' && got[3] === 'goes there', 'src/ws-create.js: a resume of a team\'s member that finds its conversation on a paired machine is refused by name, nothing attached and nothing started; any other goes there as before', got);
    ok(red.every((r) => r === 'goes there'), 'src/ws-create.js, RED (where it was judged for is not asked): it starts there in a mode judged for here', red);
  }
  // …and before either road: a resume that names no machine, of a conversation one paired machine alone holds
  await goesOnWithNone('src/ws-create.js', async (hosts, data, creator, mod) => { const owned = { ...hosts, conversationOwner: () => H5.id }, x = await drive(mod || wsCreate, { backend: 'claude', ...data }, { hosts: new Proxy(owned, { get: (t, k) => (k in t ? t[k] : hostsC[k]) }), extra: DCTX, creator }); let cfg = null; try { cfg = JSON.parse(fs.readFileSync(path.join(dlDir, 'session-' + x.id + '.json'), 'utf8')); } catch { } return { ...x, cfg }; }, (src, tag) => MD.load('src/ws-create.js', src, tag));
  // …and what it hands on (主开发 r16850): a CHAT alone goes into the run found there. A terminal's start is refused by the look of its own road, the run untouched; a press that asked for the end goes into nothing
  const hostless = async (data, mod) => { let looks = 0; const owned = { conversationOwner: () => H5.id, findKeeperFor: async () => { looks++; return { sid: 'k-live-9', kind: 'agentd' }; }, deviceBounded: async () => sweptThere() };   // (its writers' sweep is answered)
    const x = await drive(mod || wsCreate, { backend: 'claude', resume: true, resumeId: 'r9-abc', ...data }, { hosts: new Proxy(owned, { get: (t, k) => (k in t ? t[k] : hostsC[k]) }), extra: DCTX }), err = x.sent.find((m) => m.type === 'error');
    return [err ? `${err.code} ${err.heldSid} ${err.heldIn} ${err.hostId}` : '-', !x.session ? 'none' : x.session.keeperSid === 'k-live-9' ? 'into it' : 'its own', looks].join(' · '); };
  const ANYMODE = MD.load('src/ws-create.js', anchored(WSRC, "if (data.mode === 'chat' && asksRun(data, { press: pressed(ws, data) })) {", 'if (!data.keeperSid) {', 'the run found is handed to any start'), 'handed-to-any');
  const PAST = MD.load('src/ws-create.js', anchored(WSRC, 'const met = runVerdict(k, { data, h: hosts.get(owners[0]), press: pressed(ws, data), creator: ws, pays: await paysThere(k, data, runPays) });', 'const met = k && { sid: k.sid, kind: k.kind };', 'the run found is gone into whatever the start says'), 'gone-into-anyway');
  const PICKS = { accountId: 'subscription' }, ENDS9 = { endHeld: 'k-live-9' }, judged9 = [await hostless(PICKS), await hostless(ENDS9), await hostless({ endHeld: 'k-other' })], judged9Red = [await hostless(PICKS, PAST), await hostless(ENDS9, PAST)];
  const hl = [await hostless({}), await hostless({ mode: 'terminal' }), await hostless({ endHeld: true })], hlRed = [await hostless({ mode: 'terminal' }, ANYMODE), await hostless({ endHeld: true }, ANYMODE)];
  ok(hl[0] === '- · into it · 1' && hl[1] === `held-running k-live-9 chat ${H5.id} · none · 1` && hl[2] === '- · its own · 0', 'a resume that names no machine, of a conversation whose chat still runs on a paired one: a chat goes into it; «Resume in Terminal» is refused by name, with that machine and its two ways; a Restart goes into nothing, it asked for the end', hl);
  ok(judged9[0] === `held-running k-live-9 chat ${H5.id} · none · 1` && judged9[1] === '- · its own · 2' && judged9[2] === '- · into it · 1', '…judged there by the two roads\' own rule: with an account picked it is refused by name, that machine told, and the run is not gone into under that account\'s name; the end of that very run asked for by its name ⇒ a start of its own, never back into it; another run\'s end asked for: gone into', judged9);
  ok(judged9Red[0] === `held-running k-live-9 chat ${H5.id} · none · 2` && judged9Red[1] === '- · into it · 1', 'RED (the run found gone into whatever the start says, a copy): the end asked for is answered by going back into the run it was to end; the one with an account is refused at the second look, its own road\'s', judged9Red);
  ok(hlRed[0] === `held-running k-live-9 chat ${H5.id} · none · 2` && hlRed[1] === '- · into it · 1', 'RED (the run found handed to any start, a copy): a Restart goes back into the run it was to end; the terminal is refused all the same, for its own look is excused by no run that was handed to it', hlRed);
  // THE GUARD AGAINST A SECOND WINDOW KNOWS THAT MACHINE (row B-8dd4): the search for it stands before the guard and before the line of the resumes in flight
  // (row B-7c5e: a window on ANY machine is met, and a Resume on its way to any is waited for. A copy that shows what the search for the machine is worth goes by the machine of the start alone, as before that row, or the two would meet it all the same)
  const ANYLIVE = 'standing((id, es) => !data.heldSid && (unsure || !liveForkPending(es)))', ANYWAY = 'if (k.startsWith(`${backend}|`) && k.endsWith(`|${data.resumeId}`)) return way;', OWNWAY = 'if (words().includes(k)) return way;', ownAlone = (src) => anchored(anchored(src, ANYLIVE, 'standing(() => unsure)', 'a window elsewhere is passed over'), ANYWAY, OWNWAY, 'its own words alone looked for');
  const LOOK = '          if (nameless) await findHome();\n', BEHIND = '          if (homeless) { ws.send(';
  const LATE = MD.load('src/ws-create.js', anchored(anchored(anchored(ownAlone(WSRC), LOOK, '', 'the search taken from before the guard'), BEHIND, LOOK + BEHIND, '…and laid behind it'), ' if (existing) { opensThat(existing); return; }', '', '…and the look behind the question (row B-7c5e), which would meet it too'), 'search-late');
  const HERELESS = MD.load('src/ws-create.js', anchored(ownAlone(WSRC), ' && !(owners.length && !es.host) && !anywhere(', ' && !anywhere(', 'a window on this machine passed over'), 'here-passed');
  const WORDS = "(nameless ? ['', ...owners] : [data.hostId])", BAREWORD = MD.load('src/ws-create.js', anchored(ownAlone(WSRC), WORDS, '[data.hostId]', "the machine's word alone held"), 'one-word');
  const UNMET = [ANYLIVE, 'standing(() => false)', 'a window passed over where no one machine is sure'], ELSEWHERE = MD.load('src/ws-create.js', anchored(WSRC, ANYLIVE, 'standing(() => unsure)', 'a window elsewhere is passed over'), 'elsewhere-passed');
  // TWO OF ONE MOMENT, each scene in one fixed order (row B-04b2: the machine is looked for beside the loop, and a disk answers when it likes). The first search is answered at once, one behind it when the first is over;
  // and neither start goes on (its folder, that machine's look and sweep) before every search of the two is over: whoever is judged second meets the other on its way. (`begun`: which search a list of machines is read for)
  const CLS = require(path.join(REPO, 'src/harnesses/claude.js')).spawn, CWW = require(path.join(REPO, 'src/server/cwd-wait.js')), soon = async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); };
  const paced = (two) => { let asked = 0, begun = 0, open = 0, left = two.filter((c) => !c.hostId).length, first, all; const one = new Promise((r) => { first = r; }), every = new Promise((r) => { all = r; }), was = [CLS.isLocalConversation, CWW.missingAt], bound = setTimeout(() => { first(); all(); }, 5000);   // (the bound only ends a scene that fails)
    if (!left) all();
    CLS.isLocalConversation = async () => { if (++asked > 1) { await one; await soon(); } begun++; open++; return false; };
    CWW.missingAt = async (...a) => { await every; return was[1].apply(CWW, a); };
    return { every, begun: () => begun, over: () => { if (!open) return; open--; first(); if (--left === 0) soon().then(all); }, end: () => { clearTimeout(bound); [CLS.isLocalConversation, CWW.missingAt] = was; } }; };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), ran = async (data, { mod = wsCreate, live, beside = null, held = false, owner = () => H5.id, onLook = () => { }, where = false, as = {}, creator = {} } = {}) => { const pace = beside && paced([data, beside]), unread = typeof held === 'function' ? held : () => held;
    const owned = { get: (id) => (id === 'other-m' ? { ...H5, id } : hostsC.get(id)), conversationOwner: (...a) => { pace?.over(); return owner(...a); }, held: () => { const not = unread(pace ? pace.begun() : 0); if (not) pace?.over(); return not; }, unreadWords: () => 'the list is not read', findKeeperFor: async () => { onLook(); await pace?.every; return null; }, deviceBounded: async () => { await pace?.every; return sweptThere(); } };
    const stands = live === undefined ? {} : { activeSessions: new Map([['win-9', { backend: 'claude', claudeSessionId: 'r9-abc', backendSessionId: 'r9-abc', host: live, name: 'n9', mode: 'chat', cwd: CWD, ...as }]]) };
    const x = await drive(mod, { backend: 'claude', resume: true, resumeId: 'r9-abc', ...data }, { hosts: new Proxy(owned, { get: (t, k) => (k in t ? t[k] : hostsC[k]) }), extra: { ...DCTX, ...stands }, creator, beside: beside && { backend: 'claude', resume: true, resumeId: 'r9-abc', ...beside } }).finally(() => pace?.end());
    return [x.sent.filter((m) => m.type === 'error').map((m) => `${m.reqId} ${m.code}${m.existingId ? ' ' + (m.existingId === x.id ? 'the first' : m.existingId) : ''}`).join(', ') || '-', live === undefined ? x.windows : stands.activeSessions.size, ...(where ? [x.session ? `on ${x.session.host || 'this machine'}` : 'nowhere'] : [])].join(' · '); };
  const TERM = { mode: 'terminal' }, g1 = [await ran({}, { live: H5.id }), await ran(TERM, { live: H5.id }), await ran({ hostId: H5.id }, { live: H5.id }), await ran({}, { live: null }), await ran({}, { live: null, held: true }), await ran({}, { live: 'other-m', held: true }), await ran({}, { held: true }), await ran({}, { live: 'other-m' })], g1Red = [await ran({}, { live: H5.id, mod: LATE }), await ran(TERM, { live: H5.id, mod: LATE }), await ran({}, { live: null, mod: HERELESS }), await ran({}, { live: 'other-m', mod: ELSEWHERE })];
  ok(same(g1, ['r1 resume-already-live win-9 · 1', 'r1 resume-already-live win-9 · 1', 'r1 resume-already-live win-9 · 1', 'r1 resume-already-live win-9 · 1', 'r1 resume-already-live win-9 · 1', 'r1 resume-already-live win-9 · 1', 'r1 hosts-unread · 0', 'r1 resume-already-live win-9 · 1']), 'a Resume that names no machine, of a conversation whose window is open on the machine that holds it: that window is opened, a chat\'s and for a terminal alike, as where the machine is named; one that stands on this machine is met as before; while the machines list cannot be read, one on any machine is, and with none to meet, that is what is said; and where the machine is known, one that stands on a third machine is met too (row B-7c5e: it is this conversation, and nothing starts beside it)', g1);
  ok(same(g1Red, ['- · 2', '- · 2', '- · 2', '- · 2']), 'RED, the search behind the guard (a copy): a second window beside the first, twice; a window on this machine passed over; and one on a third machine', g1Red);
  const g2 = [await ran({}, { beside: { hostId: H5.id } }), await ran({ hostId: H5.id }, { beside: {} })], g2Red = await ran({}, { beside: { hostId: H5.id }, mod: LATE });
  ok(same(g2, ['r1 resume-already-live the first · 1', 'r2 resume-already-live the first · 1']), 'two Resumes in the same moment, one with the machine and one without, whichever came first: the one whose machine is looked for (beside the loop, row B-04b2) waits for the other, then opens its window', g2);
  ok(g2Red === '- · 2', 'RED, the search behind them (a copy): neither waits for the other, two windows', g2Red);
  // …and a terminal of THIS machine that may still run it (row B-0848) is met by a Resume that named no machine, though a kept copy of it placed it on a paired one; the machine named by the frame itself is that machine's
  const OFF = { live: null, as: { mode: 'terminal', claudeSessionId: null, backendSessionId: null, _nobody: { was: 'r9-abc', named: null } } }, FOUND = MD.load('src/ws-create.js', anchored(WSRC, 'data.resumeId, nameless ? {} : { on: data.hostId || null });', 'data.resumeId, { on: data.hostId || null });', 'a machine found taken for one that was named'), 'found-as-named');
  const g8 = [await ran({}, OFF), await ran({}, { ...OFF, owner: () => null }), await ran({ hostId: H5.id }, OFF)], g8Red = await ran({}, { ...OFF, mod: FOUND });
  ok(same(g8, ['r1 resume-in-terminal · 1', 'r1 resume-in-terminal · 1', '- · 2']) && g8Red === '- · 2', 'a terminal on this machine that may still run it refuses such a Resume by name, wherever the search placed the conversation. RED, the machine found taken for one that was named (a copy): a second start beside that terminal', { g8, g8Red });
  // row B-7c5e: IT MAY RUN STILL ON ANOTHER MACHINE THAN THIS START WOULD BE ON (src/server/boot-restore.js mayRunAt, asked by the hub's one seam): that machine is asked, then the person who pressed is, by one of three sentences; their yes starts it, but where that machine says that it runs: they are offered the way into that very run (`there`), and a yes given before that was known starts nothing beside it. Never asked of a key's resume or the hub's own (each has its own judge),
  // of a start on that very machine, or of a fork, which goes into no run. A PAGE'S OWN RESUME, which nobody pressed, has no other judge: it is refused by the same words, and no press is claimed for it
  const OPSC = require(path.join(REPO, 'src/server/conversation-ops.js')), TYPED9 = 'c0ffee09-0000-4000-8000-000000000009', far = { asked: [] }, asksThem = async (data, { at = 'other-m', why = 'silent', says = null, mod = wsCreate, creator = {}, runs = null, meanwhile = false, back = false, again = [], twin = null } = {}) => {   // (`runs`: the program that the start's own machine names; `meanwhile`: as that one is asked, the other says that the run has ended; `back`: a window of it comes back on the other one as that is asked; `again`: that run is ended and started again, as its page asks, once for each: true, or the name of another run; `twin`: a second press in the same moment, judged behind the first: `paced`)
    const windows = new Map(), pace = twin && paced([data, twin]); Object.assign(far, { at, why, asked: [] }); OPSC.provide({ runsAway: (cid, on) => (['r9-abc', TYPED9].includes(cid) && far.at && far.at !== (on || '') ? { host: far.at, why: far.why, ...(far.why === 'runs' ? { run: 'k-far-9', cwd: '/far/w' } : {}) } : null), askAway: async (cid, o) => { far.asked.push(`asked for ${o.hostId || 'here'}${o.press ? ' by a press' : ''}`); if (says === 'ended' || back) far.at = null; if (back) windows.set('win-back', { backend: 'claude', claudeSessionId: cid, backendSessionId: cid, host: at, name: 'n9', mode: 'chat', cwd: CWD }); } });
    try { const owned = { get: (id) => (id === 'other-m' ? { ...H5, id, name: 'nine' } : hostsC.get(id)), conversationOwner: () => { pace?.over(); return null; }, findKeeperFor: async () => { await pace?.every; if (meanwhile) far.at = null; return runs ? { kind: 'agentd', sid: runs } : null; }, deviceBounded: async () => { await pace?.every; return sweptThere(); } };
      const x = await drive(mod, { backend: 'claude', resume: true, resumeId: 'r9-abc', ...data }, { hosts: new Proxy(owned, { get: (t, k) => (k in t ? t[k] : hostsC[k]) }), extra: { ...DCTX, activeSessions: windows }, creator, beside: twin && { backend: 'claude', resume: true, resumeId: 'r9-abc', ...twin }, behind: again.map((run) => () => { const [id] = [...windows.keys()]; windows.clear(); return { backend: 'claude', resume: true, resumeId: 'r9-abc', restartOf: { run: run === true ? id : run, states: [] } }; }) }), errs = x.sent.filter((m) => m.type === 'error'), err = errs[0], filled = (w) => (w ? w.key.replace('{machine}', () => (w.params || {}).machine) : ''), asksOf = (m) => (filled(m.ask).startsWith(filled(m.i18n)) && filled(m.i18n) === m.message ? `«${m.message}|${filled(m.ask).slice(m.message.length)}»` : filled(m.i18n) === m.message ? `«${m.message}» told` : `«${m.message}» and not the same «${filled(m.i18n)}»`);
      if (twin) return `${errs.map((m) => `${m.reqId} ${m.code}`).join(', ')} · ${windows.size}`;
      return `${err ? `${err.code} ${err.existingId || asksOf(err)}${err.heldSid ? ` beside ${err.heldSid}` : ''}${err.there ? ` into ${err.there.hostId} ${err.there.sid} ${err.there.cwd}` : ''}` : [...windows.keys()].some((k) => k !== 'win-back') ? 'started' : 'nothing'}; ${far.asked.join(', ') || 'nobody asked'}`;
    } finally { pace?.end(); OPSC.provide({ runsAway: null, askAway: null }); } };
  const Q = (words, q = 'Resume it here anyway?', way = '') => `may-run-elsewhere «This conversation ${words}| ${q}»${way}; asked for here by a press`, SILENT = Q('may still be running on “nine”, which does not answer now.'), QS = [SILENT, SILENT, Q('is still running on “nine”.', 'Open it there?', ' into other-m k-far-9 /far/w'), Q('may still be running on a machine that was removed from VibeSpace.')];
  const g9 = [await asksThem({}), await asksThem({}, { why: 'dial' }), await asksThem({}, { why: 'runs' }), await asksThem({}, { why: 'gone' })], go9 = [await asksThem({ startsBeside: true }), await asksThem({}, { says: 'ended' }), await asksThem({ hostId: 'other-m' }), await asksThem({ fork: true }), await asksThem({}, { at: null }), await asksThem({}, { creator: { _headless: true, _byKey: true } })], own9 = [await asksThem({ byItself: true }), await asksThem({ byItself: true }, { says: 'ended' }), await asksThem({ byItself: true }, { creator: { _headless: true } })];
  const YESBY9 = "const asks = () => !!at && !(data.startsBeside === true && at.why !== 'runs');", HELD9 = "!beside.has((data.restartOf || {}).run) && ", WHO9 = HELD9 + '(pressed(ws, data) || ws._forReply === true || (data.byItself === true && !ws._headless))) {', ASKS9 = "if (data.resume && data.resumeId && !data.fork && !data.heldSid && !data.keeperSid && " + WHO9, g9Red = [await asksThem({}, { mod: MD.load('src/ws-create.js', anchored(WSRC, ASKS9, 'if (false) {', 'nobody asks the person'), 'person-unasked') }), await asksThem({ startsBeside: true }, { mod: MD.load('src/ws-create.js', anchored(WSRC, YESBY9, 'const asks = () => !!at;', 'their yes is not heard'), 'yes-unheard') }), await asksThem({}, { creator: { _headless: true, _byKey: true }, mod: MD.load('src/ws-create.js', anchored(WSRC, ' && ' + WHO9, ') {', 'a key is asked like a person'), 'key-asked') }), await asksThem({ byItself: true }, { mod: MD.load('src/ws-create.js', anchored(WSRC, WHO9, HELD9 + 'pressed(ws, data)) {', 'a page alone asks nobody'), 'page-alone') })];
  ok(same(g9, QS), 'a person\'s Resume of a conversation that may run still on another machine is put to them, by what is known of that one: it does not answer, it says that it runs there, or it was removed from VibeSpace; that machine was asked first, for the machine this start would be on. The refusal says the same without the question, for where nobody is asked; and of a run that lives it names the machine, the run and its folder', g9);
  ok(same(go9.map((x) => x.split(';')[0]), Array(6).fill('started')) && [0, 1].every((i) => go9[i] === 'started; asked for here by a press') && [2, 3, 4, 5].every((i) => go9[i].endsWith('nobody asked')), 'their yes starts it here, that machine asked once more; so does that machine\'s word that it has ended; a start on that very machine asks for itself; and a fork, a conversation nobody holds back and an automation\'s own start are put to nobody here', go9);
  // …and the start behind a person's REPLY in For you: nobody is there to be asked, and none of the hub's own judges stands before it. It is refused by the same words, which the person reads where they sent it
  const REPLY9 = { creator: { _headless: true, _forReply: true } }, TOLD9 = (words) => `may-run-elsewhere «This conversation ${words} Open it and press Resume to go on.» told`, rep9 = [await asksThem({}, REPLY9), await asksThem({}, { ...REPLY9, why: 'runs' }), await asksThem({}, { ...REPLY9, why: 'gone' }), await asksThem({}, { ...REPLY9, says: 'ended' })], rep9Bare = await asksThem({}, { ...REPLY9, mod: MD.load('src/ws-create.js', anchored(WSRC, 'says = ws._forReply === true ? reply : said', 'says = said', 'a reply hears no way on'), 'reply-no-way') }), rep9Red = await asksThem({}, { ...REPLY9, mod: MD.load('src/ws-create.js', anchored(WSRC, ' || ws._forReply === true || (data.byItself', ' || (data.byItself', 'a reply is held for a start of the hub itself'), 'reply-unasked') });
  ok(rep9[0].startsWith(TOLD9('may still be running on “nine”, which does not answer now.')) && rep9[1].startsWith(TOLD9('is still running on “nine”.')) && rep9[2].startsWith(TOLD9('may still be running on a machine that was removed from VibeSpace.')) && rep9.slice(0, 3).every((x) => x.endsWith('; asked for here by a press')) && rep9[3] === 'started; asked for here by a press' && rep9Bare === QS[0] && rep9Red === 'started; nobody asked', 'a reply in For you to a conversation that may run still on another machine: that machine is asked, nothing is started beside the run, and the refusal says so and how to go on; where it says that the run has ended, it starts. RED twice (copies), the plain statement alone, with no way on; and the reply taken for a start of the hub itself: a second program beside the run', { rep9, rep9Bare, rep9Red });
  // …AND A YES IS NEVER ONE TO A RUN THAT LIVES (主开发 r17781): that machine answered while the question stood, and it runs there. Two presses at once are each put the question, and nothing starts by either
  const late9 = await asksThem({ startsBeside: true }, { why: 'runs' }), late9Red = await asksThem({ startsBeside: true }, { why: 'runs', mod: MD.load('src/ws-create.js', anchored(WSRC, YESBY9, 'const asks = () => !!at && data.startsBeside !== true;', 'a yes is one to whatever is known'), 'yes-to-all') });
  ok(late9 === QS[2] && late9Red === 'started; asked for here by a press', 'their yes to a machine that did not answer comes when it has answered that the conversation runs there: nothing is started beside that run, and they are offered the way into it. RED (a copy), a yes to whatever is known by then: a second program', { late9, late9Red });
  const twins9 = [await asksThem({}, { twin: {} }), await asksThem({}, { twin: { startsBeside: true } }), await asksThem({ startsBeside: true }, { twin: {} })], twins9Red = await asksThem({}, { twin: {}, mod: MD.load('src/ws-create.js', anchored(WSRC, ASKS9, 'if (false) {', 'nobody asks either of them'), 'twins-unasked') });
  ok(same(twins9, ['r1 may-run-elsewhere, r2 may-run-elsewhere · 0', 'r1 may-run-elsewhere · 1', 'r2 resume-already-live · 1']) && twins9Red === 'r2 resume-already-live · 1', 'two presses in the same moment: the second waits for the first, and each is put the question; where the second one is a yes, that one starts; where the first one is, it starts and the other is shown its window. RED (a copy), nobody asked: one starts and the other is shown its window', { twins9, twins9Red });
  const NEXT9 = "if (data.startsBeside === true || beside.has((data.restartOf || {}).run)) {", re9 = [await asksThem({ startsBeside: true }, { again: [true, true] }), await asksThem({ startsBeside: true }, { again: ['sess-9-9'] })], re9Red = [await asksThem({ startsBeside: true }, { again: [true], mod: MD.load('src/ws-create.js', anchored(WSRC, HELD9, '', 'their yes is for one start'), 'yes-once') }), await asksThem({ startsBeside: true }, { again: [true, true], mod: MD.load('src/ws-create.js', anchored(WSRC, NEXT9, 'if (data.startsBeside === true) {', 'their yes ends with the first restart'), 'yes-twice') })];
  const ASKED2 = `${SILENT}, asked for here by a press`;
  ok(same(re9, ['started; asked for here by a press', ASKED2]) && same(re9Red, [ASKED2, ASKED2]), 'a run that a person started with that yes is restarted, twice: they are asked no more; a restart that names another run is asked for as ever (RED twice, copies: their yes counts for the one start, or for the first restart alone: the same question at each)', { re9, re9Red });
  const UNPRESSED9 = SILENT.replace(' by a press', '');
  ok(same(own9, [UNPRESSED9, 'started; asked for here', 'started; nobody asked']), 'a resume that a page makes by itself is refused by the same words, and that machine is asked as for one that nobody pressed; it goes on once that run has ended; the hub\'s own start has its judge before it comes here', own9);
  ok(g9Red[3] === 'started; nobody asked', 'RED (a copy), such a resume put to nobody: a second program starts beside the one there', g9Red[3]);
  // …a move to another account asked for the end of whichever program runs on the start's own machine: the refusal names that one, so that the yes ends it and no other
  const MOVES9 = { hostId: H5.id, endHeld: true }, mv9 = [await asksThem(MOVES9, { runs: 'k-live-9' }), await asksThem(MOVES9), await asksThem(MOVES9, { runs: 'k-live-9', mod: MD.load('src/ws-create.js', anchored(WSRC, "resumeId: data.resumeId, ...named, ...(at.why", 'resumeId: data.resumeId, ...(at.why', 'the program to end is not named'), 'end-unnamed') })], THERE9 = SILENT.replace('for here', `for ${H5.id}`);
  ok(same(mv9, [THERE9.replace('»;', '» beside k-live-9;'), THERE9, THERE9]), 'a press that asked for the end of whatever runs on the start\'s machine, and is asked this question first: the refusal names the program that runs there, or none. RED (a copy), not named: the yes starts beside it', mv9);
  // …and that took its time: the other machine has said meanwhile that the run has ended, and nobody is asked about it
  const meant9 = [await asksThem(MOVES9, { meanwhile: true }), await asksThem(MOVES9, { meanwhile: true, mod: MD.load('src/ws-create.js', anchored(WSRC, ' at = await runsElsewhere(String(data.resumeId), { ...start, ask: false }); }', ' }', 'what was known before is asked by'), 'known-before') })];
  ok(same(meant9, [`started; asked for ${H5.id} by a press`, THERE9]), 'the machine of the older run says that it has ended while the start\'s own one is asked which program runs there: it starts, and no question is put. RED (a copy), what was known before: a person is asked about a run that is over', meant9);
  // …and a window of it that has come back meanwhile, on whichever machine, is met by their yes
  const FORK9 = { _forkRequested: true, _forkSourceId: 'r9-abc' }, YES9 = { startsBeside: true }, met9 = [await ran(YES9, { live: 'other-m' }), await ran({}, { live: 'other-m' })], met9Fork = await ran({}, { live: 'other-m', as: FORK9 }), met9Red = await ran(YES9, { live: 'other-m', mod: ELSEWHERE });
  ok(same(met9, Array(2).fill('r1 resume-already-live win-9 · 1')) && met9Fork === '- · 2' && met9Red === '- · 2', 'a press, and their yes, open the window of it that stands on the other machine, or came back there meanwhile, and start nothing; a fork there that waits for its first message is another conversation. RED (a copy), passed over: a second program beside it', { met9, met9Fork, met9Red });
  // …and one that comes back while that machine is asked, before anybody was put a question: nothing holds the start back any more, and it would begin beside that window. For a start that no page asks for, a key's, a wake's or an answer's in «For you», the wait lies before the create: it goes into that window too; a fork that waits there for its first message is another conversation
  const LOOK9 = '            { const { existing } = standing((id) => !before.has(id)); if (existing) { opensThat(existing); return; } }', back9 = [await asksThem({}, { back: true }), await asksThem({ byItself: true }, { back: true })], back9Red = await asksThem({}, { back: true, mod: MD.load('src/ws-create.js', anchored(WSRC, LOOK9, '', 'nobody looks for its window behind the ask'), 'back-unmet') });
  ok(same(back9, ['resume-already-live win-back; asked for here by a press', 'resume-already-live win-back; asked for here']) && back9Red === 'started; asked for here by a press', 'a window of it comes back on the other machine while that one is asked: that window is opened, for a person\'s press and for a page\'s own resume. RED (a copy), not looked for behind the ask: a second program beside it', { back9, back9Red });
  const NOPAGE = { _headless: true, _byKey: true }, key9 = [await ran({}, { live: 'other-m', creator: NOPAGE }), await ran({}, { live: 'other-m', creator: NOPAGE, as: FORK9 })], key9Red = await ran({}, { live: 'other-m', creator: NOPAGE, mod: ELSEWHERE }), key9Fork = await ran({}, { live: 'other-m', creator: NOPAGE, as: FORK9, mod: MD.load('src/ws-create.js', anchored(WSRC, ANYLIVE, 'standing(() => true)', 'a fork there counts'), 'fork-there-counts') });
  ok(same(key9, ['r1 resume-already-live win-9 · 1', '- · 2']) && key9Red === '- · 2' && key9Fork === 'r1 resume-fork-waits · 1', 'an automation\'s start goes into the window of that conversation that stands on another machine, and is not held by a fork there that waits for its first message. RED twice (copies), passed by: a second program beside it; that fork counted: this one is refused for a message that another waits for', { key9, key9Red, key9Fork });
  // …A RESUME TYPED INTO THE EXTRA ARGUMENTS (row B-eccc) is one: it meets the same question, and the yes is heard
  const typed9 = { resume: undefined, resumeId: undefined, extraArgs: `--resume ${TYPED9}` }, ty9 = [await asksThem(typed9), await asksThem({ ...typed9, startsBeside: true })];
  ok(same(ty9, [SILENT, 'started; asked for here by a press']), 'a resume that is typed as a flag into New Session, of a conversation that may run still on another machine: the same question, and their yes starts it', ty9);
  ok(g9Red[0] === 'started; nobody asked' && g9Red[1] === SILENT && g9Red[2] === UNPRESSED9, 'RED three times (copies): the person is not asked, and a second program starts beside the one there; their yes is not heard, and they are asked for good; an automation\'s start is put to a person who is not there', g9Red);
  // …and a Resume FOR a paired machine is refused by a terminal of that very machine (row B-8656, line 9), not by one of a third
  const FAROFF = { ...OFF, live: H5.id }, UNSAID9 = MD.load('src/ws-create.js', anchored(WSRC, 'nameless ? {} : { on: data.hostId || null });', 'nameless ? {} : { on: null });', 'every start taken for one of this machine'), 'its-machine-unsaid');
  const gThere = [await ran({ hostId: H5.id }, FAROFF), await ran({ hostId: H5.id, mode: 'terminal' }, FAROFF), await ran({}, FAROFF), await ran({ hostId: H5.id }, { ...OFF, live: 'other-m' })], gThereRed = await ran({ hostId: H5.id }, { ...FAROFF, mod: UNSAID9 });
  ok(same(gThere, ['r1 resume-in-terminal · 1', 'r1 resume-in-terminal · 1', 'r1 resume-in-terminal · 1', '- · 2']) && gThereRed === '- · 2', 'a terminal of a paired machine that may still run it refuses a Resume for that machine by name, a chat\'s and a terminal\'s, and one that names none; the same terminal on a third machine refuses nothing. RED, the create does not say which machine it means (a copy): a second start beside that terminal', { gThere, gThereRed });
  // …WHERE THE MACHINE WAS TOLD ONLY BETWEEN THE TWO: the first starts here, for nothing named a machine yet; the second holds the word of a resume that names none too, waits, and meets it. That word is what boot-restore asks by
  const between = () => { let n = 0; return () => (n++ ? H5.id : null); }, word9 = async (mod) => { const said = []; await ran({}, { mod, onLook: () => said.push([H5.id, '', 'other-m'].map((h) => !!mod.resumeInFlight('claude', 'r9-abc', h)).join(' ')) }); return [...new Set(said), [H5.id, ''].some((h) => mod.resumeInFlight('claude', 'r9-abc', h))].join(' · '); };
  const g3 = [await ran({}, { beside: {}, owner: between() }), await word9(wsCreate)], g3Red = [await ran({}, { beside: {}, owner: between(), mod: BAREWORD }), await word9(BAREWORD)];
  ok(same(g3, ['r2 resume-already-live the first · 1', 'true true false · false']), 'two Resumes that name no machine, the machine told between them: the second waits and opens the first one\'s window; on its way it is heard of by the machine\'s word and by none, and by neither once it has ended', g3);
  ok(same(g3Red, ['- · 2', 'true false false · false']), 'RED, the machine\'s word alone held (a copy): two windows, and who asks by no machine hears nothing', g3Red);
  // …AND ITS WINDOW IS TOLD ON AS IT ENTERS THE LIVE SET, once and in that very turn (row B-1137, src/server/boot-restore.js windowStands: the road of the old window, which a machine that did not answer kept open, closes by that word)
  const BRW = require(path.join(REPO, 'src/server/boot-restore.js')), INTO = '          activeSessions.set(id, session);\n', TOLD = INTO + "          require('./server/boot-restore.js').windowStands(session);", word10 = async (mod) => { const live = new Map(), said = [], was = BRW.windowStands; BRW.windowStands = (s) => said.push(`${[...live.values()].includes(s) ? 'live' : 'not yet live'} ${s && s.claudeSessionId}`);
    try { await drive(mod, { backend: 'claude', resume: true, resumeId: 'r9-abc' }, { extra: { ...DCTX, activeSessions: live } }); } finally { BRW.windowStands = was; } return said.join(', ') || '-'; };
  const g10 = await word10(wsCreate), g10Red = [await word10(MD.load('src/ws-create.js', anchored(WSRC, TOLD, INTO, 'the word of it gone'), 'window-untold')), await word10(MD.load('src/ws-create.js', anchored(WSRC, TOLD, "          require('./server/boot-restore.js').windowStands(session);\n" + INTO, 'the word before its window stands'), 'window-told-early'))];
  ok(g10 === 'live r9-abc', 'a Resume\'s window is told on as it stands in the live set, with its conversation', g10);
  ok(same(g10Red, ['-', 'not yet live r9-abc']), 'RED, that word gone, or said before the window stands there (copies)', g10Red);
  // …AND WHERE NO ONE MACHINE IS SURE (a kept transcript says one, the index the other; or nothing places it, and it is not here): a window on any is met; nobody can tell which to start on, so with none it starts as before
  const KEPT9 = scratchDir('sline-kept'); fs.mkdirSync(path.join(KEPT9, 'other-m')); fs.writeFileSync(path.join(KEPT9, 'other-m', 'r9-abc.jsonl'), '{}\n');
  const TWOSRC = anchored(WSRC, "path.join(__dirname, '..', 'data', 'remote-jsonl')", JSON.stringify(KEPT9), 'the kept transcripts of this leg'), TWO = MD.load('src/ws-create.js', TWOSRC, 'two-claims'), ONEMET = MD.load('src/ws-create.js', anchored(TWOSRC, ...UNMET), 'claims-unmet'), NOTSURE = MD.load('src/ws-create.js', anchored(WSRC, ...UNMET), 'unplaced-unmet');
  const g4 = [await ran({}, { live: H5.id, mod: TWO }), await ran({}, { live: 'other-m', mod: TWO }), await ran({}, { live: 'third-m', mod: TWO }), await ran({}, { live: 'third-m', owner: () => null }), await ran({}, { owner: () => null, where: true })], g4Red = [await ran({}, { live: H5.id, mod: ONEMET }), await ran({}, { live: 'other-m', mod: ONEMET }), await ran({}, { live: 'third-m', owner: () => null, mod: NOTSURE })];
  const g5 = await ran({ hostId: H5.id }, { beside: {}, mod: TWO }), g5Red = await ran({ hostId: H5.id }, { beside: {}, mod: MD.load('src/ws-create.js', anchored(anchored(TWOSRC, WORDS, '[data.hostId]', 'its own word alone held'), ANYWAY, OWNWAY, '…and no other looked for'), 'claims-unwaited') });
  const NOWHERE = { beside: {}, owner: () => null }, g6 = await ran({ hostId: H5.id }, NOWHERE), g6Red = await ran({ hostId: H5.id }, { ...NOWHERE, mod: MD.load('src/ws-create.js', anchored(WSRC, ANYWAY, OWNWAY, 'its own words alone looked for'), 'any-unwaited') });
  const TWOWAYS = { beside: { hostId: H5.id } }, g11 = await ran({ hostId: 'other-m' }, TWOWAYS), g11Red = await ran({ hostId: 'other-m' }, { ...TWOWAYS, mod: MD.load('src/ws-create.js', anchored(WSRC, ANYWAY, OWNWAY, 'its own words alone looked for'), 'other-unwaited') });
  ok(g11 === 'r2 resume-already-live the first · 1' && g11Red === '- · 2', '…and so is one on its way to another machine than the one that this Resume names (row B-7c5e: until its window stands nothing else tells of it). RED, its own words alone looked for (a copy): two windows', { g11, g11Red });
  ok(g5 === 'r2 resume-already-live the first · 1' && g5Red === '- · 2', '…and a Resume on its way to either one is waited for. RED, its own word alone held (a copy): two windows', { g5, g5Red });
  ok(g6 === 'r2 resume-already-live the first · 1' && g6Red === '- · 2', '…so is one on its way to a machine, where nothing tells the second which one holds it. RED, its own words alone looked for (a copy): two windows', { g6, g6Red });
  ok(same(g4, [...Array(4).fill('r1 resume-already-live win-9 · 1'), '- · 1 · on this machine']), 'a conversation that two machines may hold, or that nothing places: its window is opened, whichever machine it stands on; with none it starts here, as before', g4);
  ok(same(g4Red, ['- · 2', '- · 2', '- · 2']), 'RED, such a window passed over (a copy): a second start, on this machine, beside it', g4Red);
  // …AND THE MACHINE IS ASKED FOR AGAIN BEHIND A WAIT: the first Resume ends without a window (its folder is gone), and what tells the machine came while the second waited for it: the index, or a machines list that reads again
  const GONE9 = { cwd: path.join(CWD, 'gone-9') }, behind = (n) => () => (n-- > 0 ? null : H5.id), unreadOnce = () => (search) => search === 2;
  const g7 = async (mod) => [await ran(GONE9, { beside: {}, owner: behind(2), where: true, mod }), await ran(GONE9, { beside: {}, owner: behind(1), held: unreadOnce(), where: true, mod })], again = await g7(wsCreate), againRed = await g7(MD.load('src/ws-create.js', anchored(WSRC, ' if (nameless && !onWay()) await findHome(); }', ' }', 'asked for once'), 'asked-once'));
  ok(same(again, Array(2).fill(`r1 cwd-missing · 1 · on ${H5.id}`)), 'a machine told while a Resume waited for another one that opened no window: it starts there', again);
  ok(same(againRed, ['r1 cwd-missing · 1 · on this machine', 'r1 cwd-missing, r2 hosts-unread · 0 · nowhere']), 'RED, asked for once, before the wait (a copy): a start on this machine of a conversation that another one holds; and a list that reads again is called unread', againRed);
  const tells = await drive(wsCreate, { backend: 'claude', resume: true, resumeId: 'r9-abc' }, { hosts: new Proxy({ conversationOwner: () => H5.id, held: () => false }, { get: (t, k) => (k in t ? t[k] : hostsC[k]) }), extra: { ...DCTX, activeSessions: new Map([['win-9', { backend: 'claude', claudeSessionId: 'r9-abc', backendSessionId: 'r9-abc', host: H5.id, mode: 'chat', cwd: CWD }]]) } });
  ok(tells.sent.find((m) => m.code === 'resume-already-live')?.existingHostId === H5.id, 'the refusal names the machine that window stands on (the page opens it as one of that machine: test-fork-pays)', tells.sent[0]);
  // …THIS MACHINE TOO (row B-7c5e): a Resume that names another one meets the window that stands here, and an answer that named none would be taken for that other one
  const names9 = async (mod) => { const x = await drive(mod, { backend: 'claude', resume: true, resumeId: 'r9-abc', hostId: H5.id }, { extra: { ...DCTX, activeSessions: new Map([['win-9', { backend: 'claude', claudeSessionId: 'r9-abc', backendSessionId: 'r9-abc', host: null, mode: 'chat', cwd: CWD }]]) } }), m = JSON.parse(JSON.stringify(x.sent.find((q) => q.code === 'resume-already-live') || {})); return `${m.existingId} ${'existingHostId' in m ? `on «${m.existingHostId}»` : 'on no machine named'}`; };
  const nm9 = await names9(wsCreate), nm9Red = await names9(MD.load('src/ws-create.js', anchored(WSRC, "existingHostId: es.host || '',", 'existingHostId: es.host || undefined,', 'this machine is not said'), 'here-unsaid'));
  ok(nm9 === 'win-9 on «»' && nm9Red === 'win-9 on no machine named', 'a Resume that names another machine, and the window of that conversation stands on this one: the answer says that it is this one. RED (a copy), left out', { nm9, nm9Red });
  // …AND THE WAY BACK INTO A RUN (`heldSid`) NAMES THAT VERY ONE: a window on another machine is another run, and is not shown in its place; one on that machine is. It is gone by then: that is said, nothing starts, and whoever wants the conversation next has that machine asked anew
  const BACK9 = { hostId: H5.id, heldSid: 'k-live-9' }, BRA = require(path.join(REPO, 'src/server/boot-restore.js')), into9 = async (live, mod = wsCreate) => { const told = [], was = BRA.askAnew; BRA.askAnew = (run) => told.push(run); try { return `${await ran(BACK9, { live, mod })} · ${told.join() || 'nothing told'}`; } finally { BRA.askAnew = was; } };
  const in9 = [await into9(null), await into9('other-m'), await into9(H5.id)], in9Red = [await into9(null, MD.load('src/ws-create.js', anchored(WSRC, ANYLIVE, 'standing((id, es) => unsure || !liveForkPending(es))', 'a window elsewhere stands for that run'), 'back-elsewhere')), await into9(null, MD.load('src/ws-create.js', anchored(WSRC, " require('./server/boot-restore.js').askAnew(way.sid);", '', 'nobody is told'), 'back-untold'))];
  ok(same(in9, ['r1 held-gone · 1 · k-live-9', 'r1 held-gone · 1 · k-live-9', 'r1 resume-already-live win-9 · 1 · k-live-9']) && same(in9Red, ['r1 resume-already-live win-9 · 1 · k-live-9', 'r1 held-gone · 1 · nothing told']), 'the way back into a run is not answered by a window of that conversation on another machine; by one on its own it is. RED twice (copies): the other window is shown in its place; and what that machine said before stands though a person met no run there', { in9, in9Red });
  // …a FORK that names no machine (row B-22bb): it starts on the one that holds the conversation, and who pays is judged THERE: a dialog that had taken it for one of this machine named another payer, so nothing starts
  const ACCTS = new Proxy({ _state: { accounts: [], defaultAccountId: 'sub-a1' }, get: (id) => (id === 'sub-a1' ? { id, name: 'Work Max', type: 'subscription' } : null), async resolveForStart(...a) { return this.resolveForSpawn(...a); }, resolveForSpawn: (id) => (id === 'subscription' ? null : { id: 'sub-a1', name: 'Work Max', kind: 'subscription', remoteCreds: { dirName: 'subs/sub-a1', envVar: 'CLAUDE_SECURESTORAGE_CONFIG_DIR' }, localEnv: {}, secret: null }), providerModelFor: () => null, defaultOf() { return this._state.defaultAccountId; } }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined)) });
  const forkThere = async (forkTold, mod) => { const owned = { conversationOwner: () => H5.id, findKeeperFor: async () => null, deviceBounded: async () => sweptThere() };
    const x = await drive(mod || wsCreate, { backend: 'claude', resume: true, resumeId: 'r9-abc', fork: true, forkTold }, { hosts: new Proxy(owned, { get: (t, k) => (k in t ? t[k] : hostsC[k]) }), extra: { ...DCTX, accounts: ACCTS } }), err = x.sent.find((m) => m.type === 'error'); return err ? err.code || err.message : x.session ? x.session.host || 'here' : 'none'; };
  const NOLOOK = MD.load('src/ws-create.js', anchored(WSRC, 'if (nameless) await findHome();', '', 'its machine is not looked for'), 'no-look'), THERE = { id: '', on: 'sub-a1', own: true }, ft = [await forkThere(THERE), await forkThere({ id: 'sub-a1', on: 'sub-a1' }), await forkThere(THERE, NOLOOK)];
  const HERE9 = { id: '', on: 'sub-a1' }, UNFOUND = MD.load('src/ws-create.js', anchored(WSRC, 'FORK.paysAnother(told, pays, data.hostId, data._hostFound === true)', 'FORK.paysAnother(told, pays, data.hostId)', 'it does not say that it found the machine'), 'found-untold'), fh = [await forkThere(HERE9), await forkThere(undefined), await forkThere(HERE9, UNFOUND)];
  ok(ft[0] === H5.id && ft[1] === 'fork_pays_another' && ft[2] === 'fork_pays_another', 'a fork that names no machine, of a conversation that a paired one holds, starts THERE, on that machine\'s own login as its dialog said; one whose dialog had judged it as of this machine starts nothing; RED, its machine not looked for: it is judged as one of this machine, where that login pays nothing, and starts nowhere', ft);
  ok(fh[0] === 'fork_pays_another' && fh[1] === H5.id && fh[2] === H5.id, '…nor does one whose dialog named the default account here (主开发 r17225): the create found another machine, whose own login may pay, and nobody said so. A fork with no dialog starts there. RED, that not told to the rule: it starts there, on a login its dialog never named', fh);
  const C = await import(path.join(REPO, 'scripts/spawn-env-census.mjs'));
  const FILES = C.filesOf(REPO), rdp = (patch) => (f) => (f in patch ? patch[f] : (() => { try { return read(f); } catch { return ''; } })());
  const cutPty = C.priorityJudge(rdp({ 'src/spawn/dial.js': anchored(DIAL, 'pty: heldSid ? again : { ...withPriority(HOLD.startSpec({ sid: id,', 'pty: heldSid ? again : { ...(HOLD.startSpec({ sid: id,', 'the terminal\'s start without the builder') }), FILES);
  const cutHello = C.priorityJudge(rdp({ 'src/agentd/agentd.js': AG.replace('nicePath: niceProgram(),', '') }), FILES);
  ok(!C.priorityJudge(rdp({}), FILES).length && gateOf(cutPty.some((r) => /PRIORITY ROAD src\/spawn\/dial\.js/.test(r))) && verdictOf(cutHello.some((r) => /PRIORITY ROAD src\/agentd\/agentd\.js/.test(r))),
    'THE SPAWN CENSUS holds the paired machine\'s places: RED for a dial spec built without the builder, and for an agent whose hello says no nice program', { cutPty, cutHello });
  const CL = require(path.join(REPO, 'src/agentd/client.js'));
  ok(!!CL.posixShellRefusal({ platform: 'win32', posixShells: [] }, 'sh') && SPRI.nicePathOf({ platform: 'win32', nicePath: '/usr/bin/nice' }) === null,
    'the Windows shell door still sees `sh`: a Windows agent is never handed the prefix, so its spec keeps the shell first (the door keys on it)');
  const { cpuPriorityWords } = await import(path.join(REPO, 'src/lib/cpu-priority-words.js'));
  const tt = (k, p) => String(k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? p[x] : m));
  const KEY = 'Below its machine’s agent (nice +{n}), and everything it starts';
  const wr5 = cpuPriorityWords({ by: 5 }, tt, { remote: true }), wl5 = cpuPriorityWords({ by: 5 }, tt), wrr = cpuPriorityWords({ by: 0, why: 'remote' }, tt, { remote: true });
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js'), SPROPS = read('src/lib/session-props.js');
  ok(wr5 === 'Below its machine’s agent (nice +5), and everything it starts' && wl5 === 'Below the server (nice +5) — and everything it starts' && gateOf(/its own machine/.test(wrr))
    && gateOf(ZH.includes(JSON.stringify(KEY) + ': ')) && gateOf(JA.includes(JSON.stringify(KEY) + ': ')) && verdictOf(SPROPS.includes('cpuPriorityWords(s.cpuNice, t, { remote: !!s.host })')),
    'Session Properties\' row for a paired machine\'s conversation: «Below its machine’s agent (nice +5), and everything it starts» (en, zh, ja); a local one keeps «Below the server…»; every not-lowered case keeps today\'s sentence', { wr5, wl5, wrr });
}
/** 主开发 r16410 (C2): THE LOOK FOR A PROCESS THAT STILL RUNS THERE goes before the sweep of writers (which ENDS one). It is asked where no account is named, and where the account is this machine's own login
 *  laid by the restart's rule (`_loginSaid`: src/ws-create.js sets it, never a frame): a hit is attached to, a machine that does not answer refuses. An account a PERSON picked looks too (主开发 r16767): a hit is refused by
 *  name, for its sweep would end it. One table, both roads. The rule is src/spawn/line.js's (asksRun, runVerdict): `rule` = the road over a copy of it */
function rule(ML, road, tag, from = '!!(data && data.resume && data.resumeId && !data.fork &&', to = '!!(data && !data.accountId && data.resume && data.resumeId && !data.fork &&') {   // (as it stands: the look only where no account is named)
  return anchored(read(road), "require('./line.js')", `require(${JSON.stringify(ML.write('src/spawn/line.js', anchored(read('src/spawn/line.js'), from, to, tag), tag))})`, `${road}: ${tag}`);
}
async function looksFirst(road, drive, copyOf) {
  const SAID = { accountId: 'subscription', _loginSaid: true }, ALIVE = { sid: 'k-live-9', kind: 'agentd' }, MUTE = { error: 'no answer' };
  const one = async (answer, data, mod) => { let asked = 0; const x = await drive({ findKeeperFor: async () => { asked++; return answer; } }, { resume: true, resumeId: 'r9-abc', ...data }, mod), err = x.sent.map((m) => JSON.parse(m)).find((m) => m.code); return { asked, attached: !!x.cfg && !x.cfg.spawn && x.session.keeperSid === 'k-live-9', started: !!(x.cfg && x.cfg.spawn), refused: err ? err.code : null }; };
  const table = async (mod) => ({ said: await one(ALIVE, SAID, mod), saidMute: await one(MUTE, SAID, mod), none: await one(ALIVE, {}, mod), picked: await one(ALIVE, { accountId: 'subscription' }, mod) });
  const HIT = { asked: 1, attached: true, started: false, refused: null }, NO = { asked: 1, attached: false, started: false, refused: 'keeper-probe-failed' }, OWN = { asked: 0, attached: false, started: true, refused: null }, STANDS = { asked: 1, attached: false, started: false, refused: 'held-running' };
  const ML = mutantCopies('session-spawn-line-rule', REPO), got = await table(), red = await table(copyOf(rule(ML, road, 'the look only where no account is named'), 'look-unnamed-only')), red2 = await table(copyOf(rule(ML, road, "the hub's own word on the login not read", ' || data._loginSaid === true)', ')'), 'login-not-said')), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok(eq(got, { said: HIT, saidMute: NO, none: HIT, picked: STANDS }), `${road}: this machine's own login laid by a restart's rule: the look goes first — one that runs is attached to, a machine that does not answer refuses; one a person picked: the program that runs is refused by name, never ended`, got);
  ok(eq(red2, { said: STANDS, saidMute: NO, none: HIT, picked: STANDS }), `${road}, RED (who stated that login is not asked): a restart is refused for an account that nobody chose`, red2);
  ok(eq(red, { said: OWN, saidMute: OWN, none: HIT, picked: OWN }), `${road}, RED (the look only where no account is named): such a start, and one on a picked account, goes past a process that still runs there, and past a machine that does not answer`, red);
}
/** AN AUTOMATION'S RESUME GOES ON WITH NO PROGRAM THAT RUNS ALREADY (src/resume-line.js attachRefusal), at each of the three places that find one: refused by name, nothing attached, nothing started. A
 *  person's own resume goes on with it, as before, also where the frame claims the mark; where the look finds nothing, the automation's start is as it was. `named`: the two roads of a named
 *  machine, driven with an account too: a person's is refused by its own name there, an automation's by this one, and neither ends anything (the third place: `hostless` above). The
 *  machine is swept by its link, which answers that nobody writes there (what each start does where somebody does: scripts/test-unpressed-start.mjs) */
async function goesOnWithNone(road, run, copyOf, { named = false } = {}) {
  const ASKED = road === 'src/ws-create.js' ? 'press: pressed(ws, data), creator: ' : 'press, creator: ', NO_ATTACH = [`${ASKED}ws`, `${ASKED}null`], ALIVE = { sid: 'k-live-9', kind: 'agentd' }, KEY = { _byKey: true };
  const one = async (answer, creator, data, mod) => { const there = sweptThere(), x = await run({ findKeeperFor: async () => answer, deviceBounded: async () => there, invalidateDiscovery() { } }, { resume: true, resumeId: 'r9-abc', ...data }, creator, mod), err = x.sent.map((m) => (typeof m === 'string' ? JSON.parse(m) : m)).find((m) => m.type === 'error');
    return `${x.session && x.session.keeperSid === 'k-live-9' && x.cfg && !x.cfg.spawn ? 'attached' : x.cfg && x.cfg.spawn ? 'started' : 'nothing'}${named && there.asked ? ' after the sweep' : ''}${err ? ` ${err.code}: ${err.message}` : ''}`; };
  const table = async (mod) => ({ key: await one(ALIVE, KEY, {}, mod), person: await one(ALIVE, {}, {}, mod), claimed: await one(ALIVE, {}, { _byKey: true }, mod), none: await one(null, KEY, {}, mod) });
  const STARTS = named ? 'started after the sweep' : 'started', got = await table(), red = await table(copyOf(anchored(read(road), ...NO_ATTACH, `${road}: nobody asks who starts it`), 'attaches-for-anybody'));
  ok(/^nothing still_runs_there: its program still runs on (d5|d5c|s6), in a permission mode nobody has read, so nothing was started and nothing attached$/.test(got.key) && got.person === 'attached' && got.claimed === 'attached' && got.none === STARTS, `${road}: a program of the conversation still runs there: an automation's own resume is refused by name, nothing attached and nothing started; a person's goes on with it, also where a frame claims to be an automation's; where the look finds none, the automation's start is as it was`, got);
  ok(red.key === 'attached' && red.person === 'attached' && red.none === STARTS, `${road}, RED (who starts it is not asked): the automation's resume goes on with a program whose mode nobody has read`, red);
  if (!named) return;
  const LOGIN = { accountId: 'subscription' }, picks = async (mod) => ({ key: await one(ALIVE, KEY, LOGIN, mod), mute: await one({ error: 'no answer' }, KEY, LOGIN, mod), none: await one(null, KEY, LOGIN, mod), person: await one(ALIVE, {}, LOGIN, mod), claimed: await one(ALIVE, {}, { ...LOGIN, _byKey: true }, mod) });
  const pick = await picks(), pickRed = await picks(copyOf(rule(mutantCopies('session-spawn-line-named', REPO), road, 'a start that names an account does not look'), 'a-named-account-goes-past'));
  ok(/^nothing still_runs_there: /.test(pick.key) && /^nothing keeper-probe-failed: /.test(pick.mute) && pick.none === STARTS && [pick.person, pick.claimed].every((x) => /^nothing held-running: This conversation still runs on /.test(x)), `${road}: …the same where the automation's start names an account: refused by name, and the program that runs is not ended; a machine that does not answer refuses too; where the look finds none, it starts; a person's own start with a picked account is refused by its own name, with the two ways on, also where a frame claims to be an automation's`, pick);
  ok(pickRed.key === STARTS && pickRed.mute === STARTS && pickRed.person === STARTS, `${road}, RED (such a start does not look): the sweep goes over the program that still runs there, and the conversation starts anew`, pickRed);
}
// ── B-460d's REMAINDER, ITS ssh HALF (lane login-request-card, 主开发 r1362 (3)): an ssh-ONLY machine's fresh start asks the SAME
// verdict, fed by its agent's hello on a link ALREADY UP (memory only: never a dial, never a wait) and taken as a CHOICE among the
// hub's own fixed list (src/nice-program.js listedNicePath — the machine's bytes never reach the line); no answer ⇒ the release's
// start, at once. The REAL src/spawn/ssh.js terminal and chat (the device road and the keeper road), driven with stand-ins.
console.log('\n── B-460d\'s remainder (ssh half): an ssh-only machine starts below ITS agent only on an answer from the hub\'s own list ──');
{
  const SPRI = require(path.join(REPO, 'src/server/spawn-priority.js')), NP = require(path.join(REPO, 'src/nice-program.js'));
  const OFFS = (k) => (k === SPRI.SETTING ? false : undefined);
  // (b) THE CHOICE, PURE: exact matches of the hub's own list only — a crafted line, a near miss, Windows ⇒ none
  const crafted = ['/usr/bin/nice; touch /tmp/pwned', '/usr/bin/nice ', ' /usr/bin/nice', '/usr/bin/nice\n', '/usr/bin/../bin/nice', '/tmp/nice', '/usr/bin/nicer', 'nice', '', null, 42, { toString: () => '/usr/bin/nice' }];
  const wrongC = crafted.filter((x) => NP.listedNicePath(x) !== null);
  ok(gateOf(NP.LISTED.every((p) => NP.listedNicePath(p) === p)) && !wrongC.length && NP.listedNicePath('/usr/bin/nice', { platform: 'win32' }) === null,
    'PURE listedNicePath: each of the hub\'s own listed paths is accepted (the hub\'s constant handed back); every crafted or near-miss answer, a non-string and a Windows machine are refused', wrongC);
  NP._resetNice(); const here = NP.niceProgram(); NP._resetNice();
  ok(here === null || NP.listedNicePath(here) === here, 'THE PARITY (the device\'s look ⇄ the hub\'s list, one module): what this machine\'s own look answers is a path the hub\'s list holds — the two never drift', here);
  // (c) THE LOOK IS MEMORY ONLY: no link up ⇒ null at once, the dial road never asked
  let dialled = 0;
  const never = { connectedDevice: () => null, device: () => { dialled++; return new Promise(() => { }); } };
  const t0 = process.hrtime.bigint(), hNone = SPRI.linkedHello(never, 'ssh-1'), dt = Number(process.hrtime.bigint() - t0) / 1e6;
  const vNone = SPRI.sshPriorityFor({ hello: hNone }), vOff = SPRI.sshPriorityFor({ serverSetting: OFFS, hello: { nicePath: '/usr/bin/nice', platform: 'linux' } });
  ok(hNone === null && dialled === 0 && typeof dt === 'number' && vNone.priority === null && vNone.fact.why === 'remote' && vOff.priority === null && vOff.fact.why === 'off',
    'THE LOOK (no link up, a dial road that never answers): no hello, the dial road NEVER asked, the release\'s start with «set by its own machine»; the setting off ⇒ «off in Settings»', { hNone, dialled, vNone, vOff });
  // THE LADDER ITSELF: the real ssh terminal / chat, a stand-in machine
  const SL = require(path.join(REPO, 'src/spawn/ssh.js')), slDir = scratchDir('sline-ssh');
  let sn = 0;
  const driveS = async (mode, { hosts, data = {}, setting, agentd = true, agentdFails = false, SLm = SL, creator = {}, bin = null } = {}) => {   // `bin`: a folder with an agent tool, so that the start ships it and its own file; `ran` = the programs it ran for that
    let back = null; const sent = [], ran = [], session = bin ? { agentToken: 'a stand-in' } : {}, id = `s6-${mode}-${++sn}`;
    const hostsAll = new Proxy(hosts || {}, { get: (t, k) => (k in t ? t[k] : (k === 'sshArgs' ? () => ['-o', 'BatchMode=yes', 'u@ssh-host'] : k === 'sshEnv' ? () => ({}) : (typeof k === 'string' ? async () => null : undefined))) });
    const ctx = { hosts: hostsAll, path, fs, os, AGENT_BIN_DIR: bin || '/x/bin', EDITOR_CMD: '/x/code', PORT: 3999, ownerWriteRefusal: () => null, cliConfigPlanB64: () => '', serverSetting: setting || (() => undefined),
      ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node',
      agentdRemote: agentd ? { lockedWhy: () => null, agentdDir: slDir, attachBundle: '/a/attach.js', ensureAgentdOnHost: async () => { if (agentdFails) throw new Error('provisioning refused (a stand-in)'); return true; } } : null };
    const c = { ctx, execFileAsync: async (cmd, args) => { ran.push(`${cmd} ${args.slice(0, -1).join(' ')} ${readable(args[args.length - 1])}`); return { stdout: '' }; }, ws: { ...creator, send: (m) => sent.push(m) }, data: { reqId: 1, ...data }, id, backend: 'claude', SP: {}, sessionMode: mode, session, cwd: '/home/u/p',
      spawnAccount: null, integrationOn: !!bin, laid: (f) => { ran.push('the create is told'); back = f; }, spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts: () => require('../src/resume-store.js').writerSweepOpts('claude', new Map(), null), h: { id: 'ssh-6', name: 's6' },
      shq: (x) => `'${String(x).split("'").join(`'\\''`)}'`, rcmd: 'claude', rargs: [], spawnCmd: 'claude', spawnArgs: [], spawnEnvPairs: [], spawnCwd: '/home/u/p' };
    const ans = await SLm[mode](c);
    let cfg = null; try { cfg = JSON.parse(fs.readFileSync(path.join(slDir, 'session-' + id + '.json'), 'utf8')); } catch { }
    return { ans, cfg, session, sent, ran, id, back: () => back };
  };
  const upAs = (nicePath, platform = 'linux') => ({ connectedDevice: () => ({ helloInfo: () => ({ nicePath, platform }) }) });
  const LOW = '/usr/bin/nice';
  const tLow = await driveS('terminal', { hosts: upAs(LOW) }), cLow = await driveS('chat', { hosts: upAs(LOW) }), kLow = await driveS('chat', { hosts: upAs(LOW), agentd: false });
  const tLine = (x) => readable((x.ans && x.ans.spawnArgs || []).slice(-1)[0] || '');   // its script + its decoded argument (B-3972 (ii-c))
  ok(gateOf(/dtach -A \/tmp\/vs-\S+ -r winch \/usr\/bin\/nice -n 5 sh -lc /.test(tLine(tLow))) && tLow.session._cpuNice?.by === 5
    && !!cLow.cfg && gateOf(cLow.cfg.spawn) && cLow.cfg.spawn.cmd === LOW && JSON.stringify(cLow.cfg.spawn.args.slice(0, 4)) === '["-n","5","sh","-lc"]' && cLow.session._cpuNice?.by === 5
    && gateOf(/ -- \/usr\/bin\/nice -n 5 claude\b/.test(tLine(kLow))) && kLow.session._cpuNice?.by === 5 && !tLow.sent.length && !cLow.sent.length && !kLow.sent.length,
    'THE LADDER (src/spawn/ssh.js, a machine whose agent names a LISTED nice on a link up): the terminal\'s dtach line, the device road\'s pipe-session spec and the keeper road\'s run each start with the hub\'s /usr/bin/nice -n 5; each start\'s fact {by: 5}', { t: tLine(tLow), c: cLow.cfg && cLow.cfg.spawn, k: tLine(kLow) });
  const tBad = await driveS('terminal', { hosts: upAs('/usr/bin/nice; touch /tmp/pwned') }), cBad = await driveS('chat', { hosts: upAs('/tmp/nice') }), kNone = await driveS('chat', { hosts: never, agentd: false });
  const tNone = await driveS('terminal', { hosts: never }), cWin = await driveS('chat', { hosts: upAs(LOW, 'win32') }), cOff = await driveS('chat', { hosts: upAs(LOW), setting: OFFS });
  ok(gateOf(/ -r winch sh -lc /.test(tLine(tBad))) && !tLine(tBad).includes('pwned') && tBad.session._cpuNice?.why === 'remote'
    && !!cBad.cfg && cBad.cfg.spawn.cmd === 'sh' && JSON.stringify(Object.keys(cBad.cfg.spawn)) === '["cmd","args","cwd"]' && cBad.session._cpuNice?.why === 'remote'
    && gateOf(/ -- claude\b/.test(tLine(kNone))) && !/nice/.test(tLine(kNone)) && gateOf(/ -r winch sh -lc /.test(tLine(tNone))) && dialled === 0
    && cWin.cfg.spawn.cmd === 'sh' && cOff.cfg.spawn.cmd === 'sh' && cOff.session._cpuNice?.why === 'off',
    'NO ANSWER FROM THE LIST ⇒ THE RELEASE\'S START, AT ONCE: a crafted answer (its bytes nowhere in the line), another path, no link up (the dial road never asked — a look that never returns cannot hold a create), a Windows machine — each the release\'s argv with «set by its own machine»; the setting off ⇒ «off»', { tBad: tLine(tBad), cBad: cBad.cfg && cBad.cfg.spawn, kNone: tLine(kNone), dialled });
  // (d) A RESUME takes the same door: the same verdict, the same step, the same fact
  const rLow = await driveS('chat', { hosts: { ...upAs(LOW), findKeeperFor: async () => null }, data: { resume: true, resumeId: 'r6-abc' } });
  const attach = await driveS('chat', { hosts: upAs(LOW), data: { keeperSid: 'k-live-6', keeperKind: 'agentd' } });
  ok(!!rLow.cfg && gateOf(rLow.cfg.spawn) && rLow.cfg.spawn.cmd === LOW && rLow.session._cpuNice?.by === 5 && !!attach.cfg && !attach.cfg.spawn && attach.session._cpuNice === null,
    'A RESUME on that machine gets the same step (one door: the same verdict, the same fact {by: 5}); an ATTACH to a surviving process starts nothing and states no fact (B-460d (4): a running process is never re-prioritised)', { r: rLow.cfg && rLow.cfg.spawn, a: attach.cfg });
  // REDs: the census over copies whose road lost the step; the verdict fed the machine's bytes
  const C = await import(path.join(REPO, 'scripts/spawn-env-census.mjs'));
  const FILES = C.filesOf(REPO), rdp = (patch) => (f) => (f in patch ? patch[f] : (() => { try { return read(f); } catch { return ''; } })());
  const SSH = read('src/spawn/ssh.js'), OCS = read('src/opencode-serve.js');
  const cutT = C.priorityJudge(rdp({ 'src/spawn/ssh.js': anchored(SSH, "-r winch ${priorityArgv(pri).map((x) => x + ' ').join('')}sh -lc", '-r winch sh -lc', 'the ssh terminal without the words') }), FILES);   // stale-pins: kept (the red control puts the release's line back)
  const cutK = C.priorityJudge(rdp({ 'src/spawn/ssh.js': anchored(SSH, '[...priorityArgv(cPri && cPri.priority), rcmd, ...rargs.map(shq)]', '[rcmd, ...rargs.map(shq)]', 'the keeper run without the words') }), FILES);   // stale-pins: kept (the red control puts the release's line back)
  const cutO = C.priorityJudge(rdp({ 'src/opencode-serve.js': anchored(OCS, 'child = spawnImpl(preArgv.length ? preArgv[0] : cmd, preArgv.length ? [...preArgv.slice(1), cmd, ...serveArgs] : serveArgs, {', 'child = spawnImpl(cmd, serveArgs, {', 'the serve without its prefix') }), FILES);
  ok(!C.priorityJudge(rdp({}), FILES).length && gateOf(cutT.some((r) => /PRIORITY ROAD src\/spawn\/ssh\.js/.test(r))) && gateOf(cutK.some((r) => /PRIORITY ROAD src\/spawn\/ssh\.js/.test(r))) && verdictOf(cutO.some((r) => /PRIORITY ROAD src\/opencode-serve\.js/.test(r))),
    'THE SPAWN CENSUS holds the new places: RED for an ssh terminal or keeper run without the words, and for a serve spawned without its prefix', { cutT, cutK, cutO });
  const MS = mutantCopies('session-spawn-line-ssh', REPO), SPSRC = read('src/server/spawn-priority.js');
  const RAW = MS.load('src/server/spawn-priority.js', anchored(SPSRC, '  const p = NP.listedNicePath(hello && hello.nicePath, { platform: hello && hello.platform });', '  const p = hello && typeof hello.nicePath === \'string\' ? hello.nicePath : null;', 'ssh verdict fed the raw answer'), 'ssh-raw-answer');
  const rawV = RAW.sshPriorityFor({ hello: { nicePath: '/tmp/evil-nice', platform: 'linux' } });
  ok(!!rawV.priority && rawV.priority.nice === '/tmp/evil-nice', 'RED CONTROL: a verdict fed the machine\'s own bytes (no choice among the list, in a copy) puts THAT machine\'s string in front of the line — the legs above are red on it', rawV);
  await looksFirst('src/spawn/ssh.js', (hosts, data, SLm) => driveS('chat', { hosts: { ...upAs(LOW), ...hosts }, data, SLm }), (src, tag) => MS.load('src/spawn/ssh.js', src, tag));
  await goesOnWithNone('src/spawn/ssh.js', (hosts, data, creator, SLm) => driveS('chat', { hosts: { ...upAs(LOW), ...hosts }, data, creator, SLm }), (src, tag) => MS.load('src/spawn/ssh.js', src, tag), { named: true });
  // …and the create is told how to take back what this start lays there, BEFORE it is laid: the ladder's own ways out take nothing back (主开发 r16862 (4); the create does, for every
  // way out behind it before a program starts: test-start-laid-there ②). A start the look refuses has laid nothing
  const TOOLS = path.join(scratchDir('sline-ssh-tools'), 'bin'); fs.mkdirSync(TOOLS); fs.writeFileSync(path.join(TOOLS, 'vibespace-status'), '');
  const lays = async (answer, creator, SLm) => { const x = await driveS('chat', { hosts: { ...upAs(LOW), findKeeperFor: async () => answer, deviceBounded: async () => sweptThere() }, data: { resume: true, resumeId: 'r9-abc' }, creator, SLm, bin: TOOLS }), of = (l) => l.endsWith(`.tok-${x.id}`), at = () => ({ told: x.ran.indexOf('the create is told'), laid: x.ran.findIndex((l) => l.startsWith('tar ') && of(l)), ship: x.ran.findIndex((l) => l.startsWith('ssh ')), goes: x.ran.filter((l) => /; rm -f "\$HOME\/\.vibespace\/bin\/\$t" /.test(l) && of(l)).length }), y = at();
    const own = y.goes; if (x.back()) await x.back()(); return `${y.laid >= 0 ? 'laid' : 'not laid'}, ${y.told < 0 ? 'untold' : y.told < y.ship ? 'told before' : 'told after'}, ${own} by itself, ${at().goes} by the create, ${x.cfg ? 'goes on' : 'refused'}`; };
  const HERE = { sid: 'k-live-9', kind: 'agentd' }, laid = [await lays(HERE, { _byKey: true }), await lays(HERE, {}), await lays(null, { _byKey: true })], laidRed = await lays(null, { _byKey: true }, MS.load('src/spawn/ssh.js', anchored(SSH, " if (typeof laid === 'function') laid(takeBack);", '', 'the create is not told'), 'the-create-is-not-told'));
  ok(JSON.stringify(laid) === JSON.stringify(['not laid, untold, 0 by itself, 0 by the create, refused', 'laid, told before, 0 by itself, 1 by the create, goes on', 'laid, told before, 0 by itself, 1 by the create, goes on']) && laidRed === 'laid, untold, 0 by itself, 0 by the create, goes on', 'the ladder hands the create the take-back of this very start\'s file before the ship goes out, and takes nothing back by itself; an automation\'s resume that the look refuses has laid nothing (RED: the create is told nothing)', { laid, laidRed });
  // the round's should (wmm5vpkhl, lens 3): the control RE-RUNS the ladder's own check — the real ssh.js, its verdict swapped for the
  // copy's for the length of one drive (ssh.js asks SPRI.sshPriorityFor on the one module at each start), then put back
  const onlyListed = async () => {
    const t = await driveS('terminal', { hosts: upAs('/tmp/evil-nice') }), c = await driveS('chat', { hosts: upAs('/tmp/evil-nice') });
    return { ok: / -r winch sh -lc /.test(tLine(t)) && !tLine(t).includes('evil') && !!c.cfg && c.cfg.spawn.cmd === 'sh' && t.session._cpuNice?.why === 'remote', t: tLine(t), c: c.cfg && c.cfg.spawn };
  };
  const realOL = await onlyListed(), keepF = SPRI.sshPriorityFor;
  let rawOL = null; SPRI.sshPriorityFor = RAW.sshPriorityFor; try { rawOL = await onlyListed(); } finally { SPRI.sshPriorityFor = keepF; }
  ok(gateOf(realOL.ok) && !!rawOL && !rawOL.ok && SPRI.sshPriorityFor === keepF, 'RED CONTROL, RE-RUN: the ladder\'s own check (another path named ⇒ the release\'s line, «set by its own machine») is green on the tree and RED with the copy\'s verdict in its place', { realOL, rawOL });
}
// ── THE FOLLOW (lane login-request-card, round wmm5vpkhl's shoulds on line 208): an ssh road's fact says what its step is BELOW,
// the terminal's says it may have JOINED a running shell, an ssh-only machine with no answer is said once, the device road's
// fallback keeps the keeper road's fact, a stored fact keeps its base across a restart, the serve's start reads server.js's ONE
// serverSetting
console.log('\n── B-460d follow: the ssh roads\' facts say what they are below; a machine with no answer is said once ──');
{
  const SPRI = require(path.join(REPO, 'src/server/spawn-priority.js'));
  const SL = require(path.join(REPO, 'src/spawn/ssh.js')), slDir = scratchDir('sline-ssh-fu');
  let sn = 0;
  const driveF = async (mode, { hosts, data = {}, agentdFails = false, SLm = SL, log = null } = {}) => {
    const sent = [], session = {}, id = `s7-${mode}-${++sn}`;
    const hostsAll = new Proxy(hosts || {}, { get: (t, k) => (k in t ? t[k] : (k === 'sshArgs' ? () => ['-o', 'BatchMode=yes', 'u@ssh-host'] : k === 'sshEnv' ? () => ({}) : (typeof k === 'string' ? async () => null : undefined))) });
    const ctx = { hosts: hostsAll, path, fs, os, AGENT_BIN_DIR: '/x/bin', EDITOR_CMD: '/x/code', PORT: 3999, ownerWriteRefusal: () => null, cliConfigPlanB64: () => '', serverSetting: () => undefined,
      ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node',
      agentdRemote: { lockedWhy: () => null, agentdDir: slDir, attachBundle: '/a/attach.js', ensureAgentdOnHost: async () => { if (agentdFails) throw new Error('provisioning refused (a stand-in)'); return true; } } };
    const c = { ctx, execFileAsync: async () => ({ stdout: '' }), ws: { send: (m) => sent.push(m) }, data: { reqId: 1, ...data }, id, backend: 'claude', SP: {}, sessionMode: mode, session, cwd: '/home/u/p',
      spawnAccount: null, integrationOn: false, spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts: () => ({}), h: { id: 'ssh-7', name: 's7' },
      shq: (x) => `'${String(x).split("'").join(`'\\''`)}'`, rcmd: 'claude', rargs: [], spawnCmd: 'claude', spawnArgs: [], spawnEnvPairs: [], spawnCwd: '/home/u/p' };
    const warn = console.warn, said = [];
    console.warn = (...a) => { said.push(a.join(' ')); };
    let ans; try { ans = await SLm[mode](c); } finally { console.warn = warn; }
    let cfg = null; try { cfg = JSON.parse(fs.readFileSync(path.join(slDir, 'session-' + id + '.json'), 'utf8')); } catch { }
    return { ans, cfg, session, sent, said };
  };
  const upAs = (nicePath) => ({ connectedDevice: () => ({ helloInfo: () => ({ nicePath, platform: 'linux' }) }) });
  const LOW = '/usr/bin/nice', J = (x) => JSON.stringify(x), lineOf = (x) => readable((x.ans && x.ans.spawnArgs || []).slice(-1)[0] || '');
  // (1) THE BASE OF THE STEP, per road — the check the RED below re-runs
  const basesOf = async (SLm = SL) => {
    const t = await driveF('terminal', { hosts: upAs(LOW), SLm }), k = await driveF('chat', { hosts: upAs(LOW), agentdFails: true, SLm }), d = await driveF('chat', { hosts: upAs(LOW), SLm });
    return { t: t.session._cpuNice, k: k.session._cpuNice, d: d.session._cpuNice, kLine: lineOf(k), kCfg: k.cfg, kSaid: k.said, dCfg: d.cfg && d.cfg.spawn };
  };
  const B = await basesOf();
  const basesRight = (b) => J(b.t) === J({ by: 5, of: 'login', join: true }) && J(b.k) === J({ by: 5, of: 'login' }) && J(b.d) === J({ by: 5 });
  ok(verdictOf(basesRight(B)), 'EACH ROAD SAYS WHAT ITS STEP IS BELOW: the ssh terminal {by: 5, of: login, join} (its dtach -A may join a running shell, which keeps its own), the keeper road {by: 5, of: login} (the keeper starts under the ssh session), the device road {by: 5} (its machine\'s agent spawns it)', B);
  // (4) THE DEVICE ROAD's FALLBACK (lens 3): a provisioning the machine refuses falls to the keeper road — its line lowered, its fact the keeper road's, said
  ok(gateOf(/ -- \/usr\/bin\/nice -n 5 claude\b/.test(B.kLine)) && B.kCfg === null && gateOf(B.kSaid.some((l) => /keeper fallback/.test(l))) && !!B.dCfg && B.dCfg.cmd === LOW,
    'THE DEVICE ROAD\'S FALLBACK, DRIVEN: a refused provisioning starts the keeper road (`… -- /usr/bin/nice -n 5 claude`, no device config written, the fallback said) and its fact is the keeper road\'s', { kLine: B.kLine, kSaid: B.kSaid });
  // RED: a copy whose terminal states the bare verdict (the line as taken) claims a step for a joined shell
  const MF = mutantCopies('session-spawn-line-fu', REPO), SSHSRC = read('src/spawn/ssh.js');
  const SLX = MF.load('src/spawn/ssh.js', anchored(SSHSRC, '            session._cpuNice = SPRI.sshFactOf(tPri.fact, { join: true });', '            session._cpuNice = tPri.fact;', 'the terminal states the bare verdict'), 'ssh-bare-fact');   // stale-pins: kept (the red control puts the taken line back)
  const BX = SLX ? await basesOf(SLX) : null;
  ok(!!BX && !basesRight(BX) && J(BX.t) === J({ by: 5 }), 'RED CONTROL (the terminal stating the bare verdict, in a copy — the line as taken): a terminal that may have joined a running shell claims {by: 5} — the check above is red on it', BX && BX.t);
  // (2) THE WORDS a person reads, and a stored fact keeps its base across a restart (boot-restore reads it through factOf)
  const { cpuPriorityWords } = await import(path.join(REPO, 'src/lib/cpu-priority-words.js'));
  const tt = (k, p) => String(k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] !== undefined ? p[x] : m));
  const KL = 'Below its ssh login on that machine (nice +{n}), and everything it starts', KJ = 'Below its ssh login on that machine (nice +{n}) when this terminal started its shell — a terminal that joined a shell already running keeps that shell’s';
  const wL = cpuPriorityWords({ by: 5, of: 'login' }, tt, { remote: true }), wJ = cpuPriorityWords({ by: 5, of: 'login', join: true }, tt, { remote: true }), wA = cpuPriorityWords({ by: 5 }, tt, { remote: true });
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js'), BR = read('src/server/boot-restore.js');
  ok(wL === tt(KL, { n: '5' }) && wJ === tt(KJ, { n: '5' }) && wA === 'Below its machine’s agent (nice +5), and everything it starts' && verdictOf([KL, KJ].every((k) => ZH.includes(J(k) + ': ') && JA.includes(J(k) + ': '))),
    'Session Properties says it: «Below its ssh login on that machine (nice +5)…», and for the terminal «… when this terminal started its shell — a terminal that joined a shell already running keeps that shell’s» (en, zh, ja); the device road keeps «Below its machine’s agent»', { wL, wJ, wA });
  // the boot's restore: sessionFromMeta stands alone (its suites hand it os, poolPinFromMeta, restoreMarks, BUILD_VERSION, restoredForkSource only) — so its
  // rule is inline; held equal to factOf over every shape here
  const restoredSame = () => {
    const br = read('src/server/boot-restore.js'), body = (br.match(/\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/) || [''])[0];
    if (!body) return false;
    const sfm = new Function('os', 'poolPinFromMeta', 'restoreMarks', 'BUILD_VERSION', 'restoredForkSource', `${body}\nreturn sessionFromMeta;`)(os, () => null, () => ({}), '', () => null);
    // r1911: the shapes are the PRODUCERS' own output (every fact a start can write), each held to a ROUND TRIP — a field a producer adds
    // and the restore drops is red here — beside hand-made junk the restore must read as factOf reads it
    const q = { warn() { } }, offS = (k) => (k === SPRI.SETTING ? false : undefined);
    const base = [SPRI.priorityFor({ log: q }).fact, SPRI.priorityFor({ serverSetting: offS, log: q }).fact, SPRI.priorityFor({ nice: () => null, log: q }).fact, SPRI.priorityFor({ local: false }).fact];
    const produced = [...base, ...base.flatMap((f) => [SPRI.sshFactOf(f), SPRI.sshFactOf(f, { join: true })])];
    const junk = [{ by: 5, of: 'agent' }, { by: 5, join: true }, { by: 0, why: 'remote', of: 'login' }, { by: 0, why: 'other' }, { by: 30 }, null, 'x', [5]];
    const restore = (c) => { try { const got = sfm({ id: 'x', cwd: '/w', cpuNice: c }, {})._cpuNice; return got === undefined ? null : got; } catch { return { threw: true }; } };
    return produced.length >= 12 && produced.every((p) => J(restore(p)) === J(p) && J(SPRI.factOf(p)) === J(p)) && junk.every((c) => J(restore(c)) === J(SPRI.factOf(c)));
  };
  const kept = [{ by: 5, of: 'login', join: true }, { by: 5, of: 'login' }, { by: 5 }, { by: 5, of: 'agent' }, { by: 5, join: true }, { by: 0, why: 'remote', of: 'login' }].map((x) => SPRI.factOf(x));
  ok(J(kept) === J([{ by: 5, of: 'login', join: true }, { by: 5, of: 'login' }, { by: 5 }, { by: 5 }, { by: 5 }, { by: 0, why: 'remote' }])
    && verdictOf(restoredSame()),
    'A STORED FACT keeps its base: factOf keeps `of: login` (and `join` only with it), drops any other base; the boot\'s restore (sessionFromMeta, evaluated ON ITS OWN as test-seen-marks and test-oat-identity evaluate it) rebuilds every fact exactly as factOf reads it — its inline copy dropped the base at a restart', kept);
  // (3) AN ssh-ONLY MACHINE WITH NO ANSWER IT CAN USE is said ONCE a machine — never its bytes; RED: a copy without the line
  const noAnswerLines = (SP) => {
    const got = [], log = { warn: (l) => got.push(l) };
    SP._reset?.();
    SP.sshPriorityFor({ hello: null, machine: { id: 'm1', name: 'desk one' }, log }); SP.sshPriorityFor({ hello: null, machine: { id: 'm1', name: 'desk one' }, log });
    SP.sshPriorityFor({ hello: { nicePath: '/tmp/evil-nice', platform: 'linux' }, machine: { id: 'm2', name: 'desk two' }, log });
    SP.sshPriorityFor({ hello: { nicePath: '/usr/bin/nice', platform: 'linux' }, machine: { id: 'm3', name: 'desk three' }, log });
    SP.sshPriorityFor({ serverSetting: (k) => (k === SP.SETTING ? false : undefined), hello: null, machine: { id: 'm4', name: 'desk four' }, log });
    return got;
  };
  const NL = noAnswerLines(SPRI);
  ok(NL.length === 2 && gateOf(/^\[spawn-priority\] m1: no answer it can use from its agent at this start/.test(NL[0])) && gateOf(/this start runs at that machine's own priority/.test(NL[0])) && !NL.some((l) => /its conversations start at/.test(l)) && gateOf(/^\[spawn-priority\] m2: /.test(NL[1])) && !NL.some((l) => /evil|\] m3: |\] m4: |desk /.test(l)),
    'AN ssh-ONLY MACHINE WITH NO ANSWER IT CAN USE is said ONCE a machine in the journal (no link up, another path named), as a paired machine\'s is, by its id (never the name a person gave it — row B-ae8c); never the path it named; a listed answer and the setting off say nothing', NL);
  const SPSRC = read('src/server/spawn-priority.js');
  const SPX = MF.load('src/server/spawn-priority.js', anchored(SPSRC, '  if (id && !saidNoSsh.has(id) && saidNoSsh.size < 256) {', '  if (false) {', 'the ssh no-answer line cut'), 'ssh-no-line');
  const NLX = SPX ? noAnswerLines(SPX) : null;
  ok(!!NLX && NLX.length === 0, 'RED CONTROL (the line cut, in a copy): a machine with no answer starts at its own priority and the journal never says why — the check above is red on it', NLX);
  // r1911 (3)(4): a terminal with NO usable reply may still have JOINED a shell another start lowered — its fact says `join` too; and a
  // conversation on another machine with the setting off is THAT machine's own priority, never «the server's own»
  const tNo = await driveF('terminal', { hosts: { connectedDevice: () => null } });
  const wNoJ = cpuPriorityWords(tNo.session._cpuNice, tt, { remote: true }), wOffR = cpuPriorityWords({ by: 0, why: 'off' }, tt, { remote: true }), wOffRJ = cpuPriorityWords({ by: 0, why: 'off', join: true }, tt, { remote: true }), wOffL = cpuPriorityWords({ by: 0, why: 'off' }, tt);
  const NEWK = ['Its machine’s own — lowering it is off in Settings', 'Its machine’s own when this terminal started its shell — lowering it is off in Settings; a terminal that joined a shell already running keeps that shell’s', 'Set by its own machine when this terminal started its shell — a terminal that joined a shell already running keeps that shell’s'];
  ok(J(tNo.session._cpuNice) === J({ by: 0, why: 'remote', join: true }) && wNoJ === NEWK[2] && wOffR === NEWK[0] && wOffRJ === NEWK[1] && gateOf(/^The server’s own — lowering it is off in Settings$/.test(wOffL)) && verdictOf(NEWK.every((k) => ZH.includes(J(k) + ': ') && JA.includes(J(k) + ': '))),
    'r1911: a terminal with no usable reply says it may have joined a running shell («Set by its own machine when this terminal started its shell — …»); the setting off on ANOTHER machine reads «Its machine’s own — lowering it is off in Settings» (a joined terminal says so too), never «the server’s own» (en, zh, ja)', { fact: tNo.session._cpuNice, wNoJ, wOffR, wOffRJ, wOffL });
  const SPX2 = MF.load('src/server/spawn-priority.js', anchored(SPSRC, '  if (!(fact.by > 0)) return join ? { ...fact, join: true } : fact;', '  if (!(fact.by > 0)) return fact;', 'unlowered-join-cut'), 'ssh-unlowered-join');
  ok(!!SPX2 && J(SPX2.sshFactOf({ by: 0, why: 'remote' }, { join: true })) === J({ by: 0, why: 'remote' }), 'CONTROL (the unlowered start without `join`, in a copy — the line as taken): a terminal that joined a lowered shell is told «set by its own machine» as if it started one — red');
  // (5) the serve's start reads server.js's ONE serverSetting (lens 1): handed in, no second reader in cli-env
  const CLI = read('src/server/cli-env.js'), SRV = read('server.js');
  ok(CLI.split("priorityFor({ serverSetting });").length === 2 && !CLI.includes('readSettings()[k]') && gateOf(/getHeldPtyIds = \(\) => \[\], serverSetting = \(\) => undefined \}\) \{/.test(CLI))   // stale-pins: kept (a deliberate absence check: no second settings reader)
    && SRV.split('resolveCmd, serverSetting: (k) => serverSetting(k),').length === 2,
    'THE SERVE\'S START reads the setting through server.js\'s ONE serverSetting, handed to cli-env\'s create — no second reader of the settings in cli-env');
  SPRI._reset();
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
