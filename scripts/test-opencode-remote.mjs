#!/usr/bin/env node
// PARITY GATE for "reach the OpenCode serve on ANY machine" (S9 remainder
// piece (e), B-eac2) — the CS separation law made testable.
//
// There is ONE definition of what can be asked of an OpenCode serve:
// src/opencode-remote.js's OPENCODE_OPS table. Three rungs must obey it:
//   1. LOCAL   — runOpencodeOp against the in-process facts (hostId falsy);
//   2. DEVICE  — the `opencode-serve` agentd op, which BUNDLES the shared
//                module and calls the very same runOpencodeOp;
//   3. SSH     — data/bin/vibespace-opencode-op, the shipped single file for a
//                checkout-less host (the documented exception: it cannot
//                require the module, so it MIRRORS the table — and that mirror
//                is exactly what silently drifted twice for the usage scanner,
//                which is why this suite exists).
//
// A one-sided edit (a new op, a renamed param, a changed result key) fails
// here BEFORE it can ship as a feature that works on one machine and not
// another.
import './scratch.mjs';
import { scratchDir } from './scratch.mjs';   // 主开发 r12733 (o3): every home and file under this run's own scratch
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { startMockServe, createMockState } from './dev/mock-opencode-serve.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const remote = require(path.join(REPO, 'src/opencode-remote.js'));
const serve = require(path.join(REPO, 'src/opencode-serve.js'));
const PI = require(path.join(REPO, 'src/proc-identity.js'));   // B-0bd4 U2 (H): a record's birth, as the op records it
// 主开发 r12733 (the fence read, o1 / o2 / o3): EVERY run of the shipped op is handed the STAND-IN by name (OPENCODE_CMD) — never the
// program «opencode» on PATH, which the op's default would start detached, with the whole environment, the moment a recorded serve
// misses one health probe. The stand-in logs each invocation with the IDENTITY it took in its own start (pid, kernel start, boot —
// r12482) and ANSWERS /global/health, so a spawn that happens really succeeds and a leg can tell «refused to spawn» from «spawned
// and failed»; it is ended by that identity (the product's one choke point judges it again at the signal), never by a number read
// from a file. Its file, every home and every copy live under this run's OWN scratch, removed at its exit
const RUN_ROOT = scratchDir('oc-remote');
process.on('exit', () => { try { fs.rmSync(RUN_ROOT, { recursive: true, force: true }); } catch { } });
const STAND_IN = path.join(RUN_ROOT, 'stand-in-opencode');
fs.writeFileSync(STAND_IN, `#!/usr/bin/env node
if(process.argv[2]==='--version'){console.log('1.19.6');process.exit(0);}   // asked before each start, and no start itself
const fs=require('fs'),http=require('http');
let id=null;try{id=require(process.env.FAKE_PI).identityOf(process.pid);}catch{}
fs.appendFileSync(process.env.FAKE_LOG,JSON.stringify({pid:process.pid,starttime:id?id.starttime:null,bootId:id?id.bootId:null,argv:process.argv.slice(2).join(' ')})+'\\n');
const port=Number(process.argv[process.argv.indexOf('--port')+1]);
http.createServer((q,s)=>{s.setHeader('content-type','application/json');s.end(JSON.stringify({healthy:true,version:'fake'}))}).listen(port,'127.0.0.1');
`, { mode: 0o755 });
/** the op's environment for one HOME: the stand-in BY NAME, its log, its identity reader — or null, said, where the stand-in is not there */
const opEnv = (home) => (fs.existsSync(STAND_IN) ? { ...process.env, HOME: home, OPENCODE_CMD: STAND_IN, FAKE_LOG: path.join(home, 'spawn.log'), FAKE_PI: path.join(REPO, 'src/proc-identity.js') } : null);
const REFUSED_NO_STAND_IN = 'REFUSED (r12733 o1): the stand-in is not there — the shipped op is NOT run (it would start the program «opencode» found on PATH)';
/** what the stand-in logged in HOME: one identity a start */
const spawnedIn = (home) => { try { return fs.readFileSync(path.join(home, 'spawn.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }); } catch { return []; } };
/** each stand-in a HOME started, ended by the identity it took in its own start; one with no identity is said, never signalled */
const endSpawned = (home) => { for (const id of spawnedIn(home)) { if (id && id.starttime != null) PI.signalIdentity(id, 'SIGKILL'); else console.log(`  · (r12733 o2) a stand-in of ${path.basename(home)} logged no identity — not signalled (it holds its port until the run's scratch is removed)`); } };

let pass = 0; const fails = [];
const ok = (name, cond, detail) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fails.push(name); console.log(`  ✗ ${name}${detail ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const skip = (name, why) => { pass++; console.log(`  ⊘ SKIP ${name} — ${why}`); };
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf-8');
const SCRIPT = read('data/bin/vibespace-opencode-op');

console.log('\n— THE OP TABLE IS ONE DEFINITION —');
{
  const names = remote.OPENCODE_OP_NAMES;
  ok('the table is non-empty and frozen', names.length >= 10 && verdictOf(Object.isFrozen(names)), names);
  // the shipped ssh script's own OPS object, parsed out of the source
  const opsBlock = SCRIPT.slice(SCRIPT.indexOf('const OPS = {'), SCRIPT.indexOf('\n};', SCRIPT.indexOf('const OPS = {')));
  // exactly-two-space indent = a top-level entry of the OPS object; anything
  // deeper is code inside one (a loose \s+ matched `for`/`if` and passed)
  const shipped = [...opsBlock.matchAll(/^ {2}(?:async ([A-Za-z]+)\(|'([^']+)': async)/gm)].map((m) => m[1] || m[2]);
  const missing = names.filter((n) => !shipped.includes(n));
  const extra = shipped.filter((n) => !names.includes(n));
  ok('the SHIPPED ssh script implements EVERY op in the table (the usage-scanner drift class)', missing.length === 0, missing);
  ok('…and invents none of its own', extra.length === 0, extra);

  // required params must match, or a rung fails with a different error than the others
  const requiredIn = (op) => remote.OPENCODE_OPS[op].required;
  ok("the local rung REFUSES a call missing a required param, naming the op and the key", verdictOf((() => {
    try { remote.checkOpParams('revert', { id: 'ses_a1' }); return false; } catch (e) { return /revert/.test(e.message) && /messageID/.test(e.message); }
  })()));
  ok('an UNKNOWN op is refused with the known list (never a silent 500)', verdictOf((() => {
    try { remote.checkOpParams('teleport', {}); return false; } catch (e) { return /teleport/.test(e.message) && /revert/.test(e.message); }
  })()));
  // (the script's unknown-op refusal pin — MOVED to the fast scripts/test-opencode-remote-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  ok('every required param the table names is READ by the shipped script', gateOf(requiredIn('revert').every((k) => SCRIPT.includes(`p.${k}`))) && verdictOf(requiredIn('answer').every((k) => SCRIPT.includes(`p.${k}`))));
}

console.log('\n— RESULT SHAPES —');
{
  const mock = await startMockServe({ state: createMockState() });
  const client = new serve.OpencodeServeClient(mock.url);
  const facts = serve.createFacts({ client: async () => client, ensure: async () => client, state: () => ({ ready: true, installed: true, parked: false, caps: { fork: true }, version: '1.18.29' }), invalidate: () => { } }, { log: { warn() { } } });

  const local = {};
  for (const op of ['state', 'read', 'status']) { // discover / questions / todos left the table with their caller-less routes (lane dc-dead-sweep, 2026-10-05)
    local[op] = await remote.runOpencodeOp(facts, op, op === 'read' ? { id: 'ses_a1' } : {});
  }
  ok('local `read` returns {session, records}', !!local.read.session && verdictOf(Array.isArray(local.read.records)));
  ok('local `state` reports the shape the panel reads', verdictOf(['installed', 'ready', 'parked', 'version', 'liveLaneHealthy'].every((k) => k in local.state)), local.state);

  // the SSH rung, for real: run the shipped script against the same mock serve
  const home = fs.mkdtempSync(path.join(RUN_ROOT, 'ssh-'));   // r12733 (o3)
  fs.mkdirSync(path.join(home, '.vibespace'), { recursive: true });
  fs.writeFileSync(path.join(home, '.vibespace', 'opencode-serve.json'), JSON.stringify({ port: mock.port, pid: process.pid, startedAt: Date.now(), cwd: home }));
  const runShipped = (op, params = {}) => new Promise((resolve, reject) => {
    const env = opEnv(home); if (!env) return reject(new Error(REFUSED_NO_STAND_IN));   // r12733 (o1): the stand-in by name, or no run
    const child = execFile(process.execPath, [path.join(REPO, 'data/bin/vibespace-opencode-op')], { env, timeout: 30000 }, (err, stdout) => {
      if (err) return reject(new Error(err.message + '\n' + stdout));
      try { resolve(JSON.parse(stdout.trim().split('\n').pop())); } catch (e) { reject(new Error('unparsable: ' + stdout)); }
    });
    child.stdin.end(JSON.stringify({ op, params }));
  });

  try {   // r12733 (o4): its ends on every road
  const sshState = await runShipped('state');
  ok('the SSH rung reuses a RECORDED healthy serve instead of starting one', sshState.ok === true, sshState);
  ok('…and `state` answers the same keys', verdictOf(['installed', 'ready', 'parked', 'version', 'liveLaneHealthy'].every((k) => k in sshState.result)), sshState.result);

  const sshRead = await runShipped('read', { id: 'ses_a1' });
  ok('…`read` ships the RAW v1 messages (a checkout-less host has no record synthesis)', gateOf(Array.isArray(sshRead.result.messages)) && sshRead.result.records === null);
  // …and the ACCESS layer turns them into the SAME records the local rung returns
  const accessMod = require(path.join(REPO, 'src/server/opencode-access.js'));
  const layer = accessMod.create({ facts, hosts: { opencodeOp: async (_h, op, p) => (await runShipped(op, p)).result } });
  const viaSsh = await layer.readConversation('h1', 'ses_a1');
  const viaLocal = await layer.readConversation(null, 'ses_a1');
  ok('the hub synthesises the records ONCE for every rung (ssh === local, record for record)', JSON.stringify(viaSsh.records) === JSON.stringify(viaLocal.records), { ssh: viaSsh.records.length, local: viaLocal.records.length });

  const sshRevert = await runShipped('revert', { id: 'ses_a1', messageID: 'msg_u2' });
  ok('…`revert` returns {session} with the staged roll-back, exactly like the local rung', sshRevert.result.session?.revert?.messageID === 'msg_u2', sshRevert.result.session?.revert);
  await runShipped('unrevert', { id: 'ses_a1' });

  const sshBad = await runShipped('revert', { id: 'ses_a1' });
  ok('a missing required param FAILS on the ssh rung too (never a half-done action)', sshBad.ok === false && verdictOf(/messageID|400|required/i.test(sshBad.error)), sshBad);
  const sshPty = await runShipped('pty-open', {});
  ok('the ssh rung REFUSES the pty ops and says why (the serve ws is loopback-only on that host)', sshPty.ok === false && verdictOf(/loopback|websocket/i.test(sshPty.error)), sshPty.error);
  ok('…and the ACCESS layer refuses them for ANY remote machine before the transport is even used', verdictOf(await (async () => {
    try { await layer.call('h1', 'pty-open', {}); return false; } catch (e) { return /only works on this machine/.test(e.message); }
  })()));

  } finally {
    const started = spawnedIn(home).length;   // r12733 (o1): the mock missed a health probe (a loaded machine) — said, never judged here
    if (started) console.log(`  · (r12733 o1) the shipped op started the STAND-IN ${started} time(s) in this block (the recorded mock missed a health probe): ended by its identity`);
    endSpawned(home);
    fs.rmSync(home, { recursive: true, force: true });
    await mock.close();
  }
}

console.log('\n— THE DEVICE RUNG (three-touch rule) —');
{
  // (the device rung's three-touch pins — MOVED to the fast scripts/test-opencode-remote-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  ok('the daemon bundle actually carries the shared module + table', verdictOf((() => {
    const b = path.join(REPO, 'data/bin/vibespace-agentd.js');
    if (!fs.existsSync(b)) return false;
    const t = fs.readFileSync(b, 'utf-8');
    return t.includes('runOpencodeOp') && t.includes('OpencodeServeClient');
  })()), 'run npm run build:agentd');

  // (the shared serve record + the access layer's routing pins — MOVED to the fast scripts/test-opencode-remote-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
}

// (resource discipline on someone else's machine — the script's pins — MOVED to the fast scripts/test-opencode-remote-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)

// ─────────────────────────────────────────────────────────────────────────────
// THE RECORDED-SERVE SETTLEMENT IS ONE DECISION ON EVERY MACHINE (round 11).
//
// Round 10 fixed the local keeper: a recorded serve that is ALIVE but silent is
// never spawned over. The shipped script carried the UNFIXED twin — `locate()`
// probed the recorded port and, on any non-answer, started a second serve and
// overwrote the record. Out here that is strictly worse than at home: an ssh
// host has no keeper, no runaway guard, no park and no ⚙ card, so an orphaned
// `opencode serve` keeps indexing + inotify-watching whatever tree it was
// started on and NOTHING can ever reach it again (the 2.369.50 burn, on someone
// else's machine).
//
// This section is the usage-scanner parity pattern applied to a DECISION rather
// than to a data walk: the two classifiers are driven over the SAME table and
// must not disagree, the three budgets are pinned to the module's exported
// numbers, and then the real script is driven through each verdict against a
// real silent socket and real processes.
console.log('\n— THE RECORDED-SERVE SETTLEMENT IS ONE DECISION ON EVERY MACHINE (round 11) —');
{
  /** The script cannot be require()d (it is a stdin CLI, and a checkout-less
   *  host is the whole point), so the classifier is lifted out of its source
   *  by brace-matching and evaluated. It is a PURE function of its two
   *  arguments — if that ever stops being true this extraction throws and the
   *  assert below goes red rather than quietly testing nothing. */
  const scriptClassify = (() => {
    const i = SCRIPT.indexOf('function classifyRecordedPid(');
    if (i < 0) return null;
    let depth = 0, end = -1;
    for (let k = SCRIPT.indexOf('{', i); k < SCRIPT.length; k++) {
      if (SCRIPT[k] === '{') depth++;
      else if (SCRIPT[k] === '}' && --depth === 0) { end = k; break; }
    }
    if (end < 0) return null;
    try { return new Function(`${SCRIPT.slice(i, end + 1)}; return classifyRecordedPid;`)(); } catch { return null; }
  })();
  ok('the shipped script carries its OWN copy of the verdict, and it is extractable — so "the two rungs agree" is testable at all', typeof scriptClassify === 'function');

  const REC = { port: 4711, pid: 321, command: '/usr/bin/opencode' };
  const self = { selfUid: 1000, selfPid: 999 };
  // one row per DECISION the settlement can reach, on both rungs
  const TABLE = [
    ['a live serve running the recorded port, as us', { pid: 321, argv: ['/usr/bin/opencode', 'serve', '--port', '4711'], uid: 1000 }, 'ours'],
    ['…the `--port=N` spelling of the same fact', { pid: 321, argv: ['opencode', 'serve', '--port=4711'], uid: 1000 }, 'ours'],
    ['…re-exec\'d through a runtime (argv[0] is not the discriminator, the PORT is)', { pid: 321, argv: ['/usr/bin/bun', 'opencode.js', 'serve', '--port', '4711'], uid: 1000 }, 'ours'],
    ['a serve on a DIFFERENT port is not this record\'s serve', { pid: 321, argv: ['opencode', 'serve', '--port', '4712'], uid: 1000 }, 'other'],
    // …and the two halves of "ours" are BOTH required, each pinned on its own:
    // a loosened word test or a dropped port test is exactly the one-sided edit
    // this parity gate exists to catch (it slipped through once, unpinned).
    ['a word that merely LOOKS like it (`server`, not `serve`)', { pid: 321, argv: ['opencode', 'server', '--port', '4711'], uid: 1000 }, 'other'],
    ['`serve` with no port at all', { pid: 321, argv: ['opencode', 'serve'], uid: 1000 }, 'other'],
    ['the recorded port on a process that is not serving', { pid: 321, argv: ['curl', 'http://127.0.0.1', '--port', '4711'], uid: 1000 }, 'other'],
    ['a port that only PREFIX-matches the record (4711 vs 47110)', { pid: 321, argv: ['opencode', 'serve', '--port', '47110'], uid: 1000 }, 'other'],
    ['an unrelated program that inherited the pid', { pid: 321, argv: ['/usr/bin/python3', 'train.py'], uid: 1000 }, 'other'],
    ['another USER\'s process — never ours, never signalled', { pid: 321, argv: ['opencode', 'serve', '--port', '4711'], uid: 1001 }, 'other'],
    ['the record naming THIS process (a recycled pid)', { pid: 999, argv: ['node', 'x.js'], uid: 1000 }, 'other'],
    ['a record with no pid at all', { pid: null }, 'other'],
    ['UNREADABLE on a host that reads other processes (hidepid / it just vanished)', { pid: 321, argv: null, uid: null, hostReadable: true }, 'unknown'],
    ['an EMPTY command line there (a zombie)', { pid: 321, argv: [], uid: 1000, hostReadable: true }, 'unknown'],
    ['…the SAME silence on a host that cannot read its own pid = no reader at all', { pid: 321, argv: null, uid: null, hostReadable: false }, 'blind'],
    ['…and evidence still beats the host-level claim', { pid: 321, argv: ['opencode', 'serve', '--port', '4711'], uid: 1000, hostReadable: false }, 'ours'],
  ];
  const rows = TABLE.map(([label, o, want]) => ({
    label, want,
    local: serve.classifyRecordedPid(REC, { ...self, ...o }).verdict,
    ssh: scriptClassify ? scriptClassify(REC, { ...self, ...o }).verdict : null,
  }));
  ok('PARITY: every input reaches the SAME verdict on the local rung and the shipped script — and it is the verdict the table names',
    verdictOf(rows.every((r) => r.local === r.want && r.ssh === r.want)), rows.filter((r) => r.local !== r.want || r.ssh !== r.want));
  // …and a one-sided edit is what this catches, so prove the comparison BITES
  ok('(the control) the comparison is not vacuous: a deliberately wrong expectation is rejected by both rungs',
    !!scriptClassify && serve.classifyRecordedPid(REC, { ...self, pid: 321, argv: ['python3'], uid: 1000 }).verdict !== 'ours'
    && scriptClassify(REC, { ...self, pid: 321, argv: ['python3'], uid: 1000 }).verdict !== 'ours');
  const num = (name) => { const m = new RegExp(`const ${name} = (\\d+);`).exec(SCRIPT); return m ? Number(m[1]) : null; };
  ok('…and the two rungs wait the SAME number of milliseconds before deciding (confirm probe / SIGTERM budget / poll)',
    num('RECORD_CONFIRM_TIMEOUT_MS') === serve.RECORD_CONFIRM_TIMEOUT_MS && num('RECORD_KILL_WAIT_MS') === serve.RECORD_KILL_WAIT_MS
    && num('RECORD_KILL_POLL_MS') === serve.RECORD_KILL_POLL_MS,
    { ssh: ['RECORD_CONFIRM_TIMEOUT_MS', 'RECORD_KILL_WAIT_MS', 'RECORD_KILL_POLL_MS'].map(num), local: [serve.RECORD_CONFIRM_TIMEOUT_MS, serve.RECORD_KILL_WAIT_MS, serve.RECORD_KILL_POLL_MS] });
  ok('…and the script names the two ways out in its refusal, exactly like the local park does (stop that process, or delete the record)',
    verdictOf(/Refusing to start a second serve over it: stop that process, or delete/.test(SCRIPT)));

  // ── THE HOST-READABLE PROBE IS THE SAME RULE ON BOTH RUNGS (residual (b)) ──
  // `hostCanIdentify()` decides whether a silent pid means "hidepid / it just
  // vanished" (verdict 'unknown' — refuse) or "there is no reader on this
  // machine at all" (verdict 'blind' — clear the record and spawn over it). A
  // NO is therefore a licence to spawn over a live pid, and it must never be
  // reached from ONE failed probe: the reader can miss for reasons that are
  // about the MOMENT (EMFILE/ENOMEM, a `ps` fork lost to a load spike, /proc
  // still being mounted at boot). So the YES is memoised and the NO is not —
  // on both rungs, because a checkout-less host runs the OTHER copy.
  const liftFn = (src, name, params) => {
    const i = src.indexOf(`function ${name}(`);
    if (i < 0) return null;
    // the `let hostReadable = null;` this closure owns sits directly above it
    const declAt = src.lastIndexOf('let hostReadable = null;', i);
    if (declAt < 0) return null;
    let depth = 0, end = -1;
    for (let k = src.indexOf('{', i); k < src.length; k++) {
      if (src[k] === '{') depth++;
      else if (src[k] === '}' && --depth === 0) { end = k; break; }
    }
    if (end < 0) return null;
    const body = src.slice(declAt, end + 1);
    try { return new Function(...params, `${body}; return ${name};`); } catch { return null; }
  };
  const localHostFactory = liftFn(read('src/opencode-serve.js'), 'hostCanIdentify', ['readCmdline', 'log', 'process']);
  const sshHostFactory = liftFn(SCRIPT, 'hostCanIdentify', ['readProcCmdline', 'process']);
  ok('both rungs carry their own hostCanIdentify and it is extractable — so "the memoisation rule agrees" is testable at all',
    typeof localHostFactory === 'function' && typeof sshHostFactory === 'function');
  if (localHostFactory && sshHostFactory) {
    // a reader that misses ONCE and then works, exactly like a transient probe
    const flaky = () => { let n = 0; return () => (++n === 1 ? null : ['node', 'server.js']); };
    const proc = { pid: 4242 };
    const rungs = {
      local: localHostFactory(flaky(), { warn: () => { } }, proc),
      ssh: sshHostFactory(flaky(), proc),
    };
    const seq = Object.fromEntries(Object.entries(rungs).map(([k, f]) => [k, [f(), f(), f()]]));
    ok('a transient miss is NOT memoised: the next probe re-asks and the host is readable again — on BOTH rungs',
      seq.local.join(',') === 'false,true,true' && seq.ssh.join(',') === 'false,true,true', seq);
    // …and the YES still costs one probe for the life of the process
    const counted = () => { let n = 0; const f = () => { n++; return ['node', 'server.js']; }; f.count = () => n; return f; };
    const cl = counted(), cs = counted();
    const yl = localHostFactory(cl, { warn: () => { } }, proc), ys = sshHostFactory(cs, proc);
    yl(); yl(); yl(); ys(); ys(); ys();
    ok('…while a YES is still memoised for the process (it is a property of the platform): one probe, three answers, both rungs',
      cl.count() === 1 && cs.count() === 1, { local: cl.count(), ssh: cs.count() });
    // NEGATIVE CONTROL: the pre-fix `if (hostReadable === null)` shape, driven
    // by the same flaky reader, latches the transient NO forever.
    const preFix = new Function('readProcCmdline', 'process', `
      let hostReadable = null;
      function hostCanIdentify() {
        if (hostReadable === null) { const own = readProcCmdline(process.pid); hostReadable = Array.isArray(own) && own.length > 0; }
        return hostReadable;
      }
      return hostCanIdentify;`)(flaky(), proc);
    ok('NEGATIVE CONTROL: the pre-fix shape latches the transient NO — every later verdict is "blind", the one that spawns over a live unidentified pid',
      [preFix(), preFix(), preFix()].join(',') === 'false,false,false');
  }
}

/** …AND NOW THE REAL SCRIPT, against a real silent socket and real processes.
 *  Only two things are faked: the `opencode` binary (OPENCODE_CMD → a script
 *  that logs every invocation, so "spawned NOTHING" is a measurement, not an
 *  inference) and the recorded serve's socket. */
{
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  const http = await import('node:http');
  const { spawn } = await import('node:child_process');
  const homes = [], kids = [], servers = [];

  /** accepts, answers the first `hangFirst` requests never, then answers. */
  const socket = async (hangFirst = Infinity) => {
    let seen = 0; const held = [];
    const srv = http.createServer((req, res) => {
      if (++seen <= hangFirst) { held.push(res); return; }
      res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ healthy: true, version: '1.18.29' }));
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const h = { port: srv.address().port, close: () => new Promise((r) => { for (const x of held) { try { x.destroy(); } catch { } } srv.close(() => r()); }) };
    servers.push(h); return h;
  };
  const mkHome = () => { const d = fs.mkdtempSync(path.join(RUN_ROOT, 'r11-'));   // r12733 (o3)
    fs.mkdirSync(path.join(d, '.vibespace'), { recursive: true }); homes.push(d); return d; };
  const writeRec = (home, rec) => fs.writeFileSync(path.join(home, '.vibespace', 'opencode-serve.json'), JSON.stringify(rec));
  const readRec = (home) => { try { return JSON.parse(fs.readFileSync(path.join(home, '.vibespace', 'opencode-serve.json'), 'utf8')); } catch { return null; } };
  // r12733 (o1 / o2): the fake `opencode` is the run's ONE stand-in (above): it ANSWERS /global/health and logs each start with its
  // identity in the HOME's spawn.log, so «spawned NOTHING» stays a measurement
  /** a REAL process the record can name. `ours:true` ⇒ its /proc cmdline is
   *  `… serve --port <port>`; `stubborn:true` ⇒ it records SIGTERM and lives. */
  const holder = async (home, { ours, port, stubborn = false }) => {
    const sigFile = path.join(home, `sigterm-${Math.random().toString(36).slice(2)}`);
    const body = `const fs=require('fs');process.on('SIGTERM',()=>{try{fs.appendFileSync(${JSON.stringify(sigFile)},'x')}catch{}${stubborn ? '' : ';process.exit(0)'}});setInterval(()=>{},10000)`;
    const argv = ours ? ['serve', '--port', String(port), '--hostname', '127.0.0.1'] : ['train.py', '--epochs', '3'];
    const kid = spawn(process.execPath, ['-e', body, ...argv], { stdio: 'ignore' });
    kids.push(kid);
    for (let i = 0; i < 40 && !alive(kid.pid); i++) await sleep(25);
    return { pid: kid.pid, signalled: () => fs.existsSync(sigFile) };
  };
  /** the REAL shipped script (or a pre-fix copy of it), one op, one HOME. */
  const runIn = (home, { script = path.join(REPO, 'data/bin/vibespace-opencode-op'), op = 'state', params = {} } = {}) => new Promise((resolve) => {
    const env = opEnv(home); if (!env) { resolve({ ok: false, error: REFUSED_NO_STAND_IN }); return; }   // r12733 (o1): the stand-in by name, or no run
    const child = execFile(process.execPath, [script], {
      env, timeout: 60000,
    }, (err, stdout) => {
      if (err) return resolve({ ok: false, error: 'RUNNER: ' + err.message + '\n' + stdout });
      try { resolve(JSON.parse(String(stdout).trim().split('\n').pop())); } catch { resolve({ ok: false, error: 'unparsable: ' + stdout }); }
    });
    child.stdin.end(JSON.stringify({ op, params }));
  });
  const spawns = (home) => { try { return fs.readFileSync(path.join(home, 'spawn.log'), 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } };

  // the PRE-FIX copy of the script: the one line round 11 replaced
  const preFix = (() => {
    const from = "  if (rec) {\n    if (await healthy(rec.port)) return rec.port;\n    if (await settleRecordedServe(rec) === 'answered') return rec.port;\n  }";
    if (SCRIPT.split(from).length - 1 !== 1) return null;
    const f = path.join(RUN_ROOT, 'op-prefix');   // r12733 (o3): no pid-keyed file in the machine's temp folder
    fs.writeFileSync(f, editAnchor(SCRIPT, from, '  if (rec && await healthy(rec.port)) return rec.port;', "data/bin/vibespace-opencode-op", 'join'), { mode: 0o755 });
    return f;
  })();
  ok('(the control itself) a PRE-FIX copy of the shipped script can be built — the A/B below is only meaningful against it', !!preFix);

  try {   // r12733 (o4): the ends below run on every road — a throw or a red leg leaves no holder and no stand-in standing
  // ① THE ONE THE ROUND FIXED: alive, verifiably that serve, and it will not die.
  {
    const home = mkHome(); const sock = await socket();
    const h = await holder(home, { ours: true, port: sock.port, stubborn: true });
    writeRec(home, { port: sock.port, pid: h.pid, start: PI.startToken(h.pid), bootId: PI.bootToken(), startedAt: Date.now(), cwd: home });   // its TRUE birth (B-0bd4 U2 H: the op signals only by it)
    const r = await runIn(home);
    const rec = readRec(home);
    ok('a recorded serve that is ALIVE and silent is NOT spawned over: the op fails honestly and starts nothing',
      r.ok === false && spawns(home).length === 0, { r, spawns: spawns(home) });
    ok('…the record still names the OLD serve (the next op can still find it; nothing was orphaned)',
      !!rec && rec.port === sock.port && rec.pid === h.pid, rec);
    ok('…the refusal names the pid, the port, the record file and both ways out',
      gateOf(/did not exit within/.test(r.error || '')) && gateOf((r.error || '').includes(String(h.pid))) && gateOf((r.error || '').includes(String(sock.port)))
      && gateOf(/opencode-serve\.json/.test(r.error || '')) && verdictOf(/stop that process, or delete/.test(r.error || '')), r.error);
    ok('…and it DID try to stop it first (a refusal is the last rung, not the first)', h.signalled() === true && alive(h.pid) === true);
    if (!preFix) skip('NEGATIVE CONTROL: the pre-fix script orphans that serve', 'no pre-fix copy');
    else {
      const home2 = mkHome(); const sock2 = await socket();
      const h2 = await holder(home2, { ours: true, port: sock2.port, stubborn: true });
      writeRec(home2, { port: sock2.port, pid: h2.pid, start: PI.startToken(h2.pid), bootId: PI.bootToken(), startedAt: Date.now(), cwd: home2 });
      const ctl = await runIn(home2, { script: preFix });
      const rec2 = readRec(home2);
      ok('NEGATIVE CONTROL: the PRE-FIX script starts a SECOND serve and overwrites the record — the live one is now unnamed, and on an ssh host nothing can ever reach it again',
        ctl.ok === true && spawns(home2).length === 1 && !!rec2 && rec2.port !== sock2.port && alive(h2.pid) === true, { ctl, rec2, spawns: spawns(home2) });
    }
  }

  // ② THE DEAD PID: the record is stale bookkeeping — clear it and start one.
  {
    const home = mkHome(); const sock = await socket();
    const gone = spawn(process.execPath, ['-e', 'process.exit(0)'], { stdio: 'ignore' });
    await new Promise((r) => gone.once('exit', r));
    for (let i = 0; i < 40 && alive(gone.pid); i++) await sleep(25);
    writeRec(home, { port: sock.port, pid: gone.pid, startedAt: Date.now(), cwd: home });
    const r = await runIn(home);
    const rec = readRec(home);
    ok('a recorded serve whose pid is DEAD is cleared and replaced — the op succeeds on the new serve',
      r.ok === true && spawns(home).length === 1 && !!rec && rec.port !== sock.port, { r, rec, spawns: spawns(home) });
    ok('…and the new record carries its serve\'s BIRTH, read at the spawn (B-0bd4 U2 H: its start and the boot, the hub\'s record\'s shape)',
      !!rec && typeof rec.start === 'string' && rec.start.length > 1 && rec.bootId === (PI.bootToken() || null) && (!alive(rec.pid) || rec.start === PI.startToken(rec.pid)), rec);
  }

  // ③ A RECYCLED PID: alive, provably NOT that serve — replace the record, and
  //    never signal a stranger by number.
  {
    const home = mkHome(); const sock = await socket();
    const h = await holder(home, { ours: false, port: sock.port });
    writeRec(home, { port: sock.port, pid: h.pid, startedAt: Date.now(), cwd: home });
    const r = await runIn(home);
    const rec = readRec(home);
    ok('a recorded pid that is alive but is NOT that serve (a recycled number) is cleared and replaced',
      r.ok === true && spawns(home).length === 1 && !!rec && rec.port !== sock.port, { r, rec, spawns: spawns(home) });
    ok('…and that stranger is never signalled — it is still running, and it never saw a SIGTERM',
      alive(h.pid) === true && h.signalled() === false);
  }

  // ④ SLOW IS NOT WEDGED: the confirm probe answers, so the serve is REUSED and
  //    nothing is stopped or started (the positive control the refusal needs).
  {
    const home = mkHome(); const sock = await socket(1);   // the first probe hangs, the confirm probe answers
    const h = await holder(home, { ours: true, port: sock.port });
    writeRec(home, { port: sock.port, pid: h.pid, startedAt: Date.now(), cwd: home });
    const r = await runIn(home);
    const rec = readRec(home);
    ok('a recorded serve that misses the first probe but answers the LONGER confirm one is adopted, not replaced',
      r.ok === true && spawns(home).length === 0 && !!rec && rec.port === sock.port && rec.pid === h.pid, { r, rec, spawns: spawns(home) });
    ok('…and it is never signalled for being slow', alive(h.pid) === true && h.signalled() === false);
  }

  // ⑤ B-0bd4 U2 (H, 主开发 r6855 / r7640): alive, «serve» by its command line, silent — but its record holds NO BIRTH (an older op wrote
  //    it): NEVER signalled, refused by name with the way to end it there, the record kept, nothing started. RED: the release's settle
  //    (the command line alone) signals it.
  {
    const RELEASE_FROM = "  if (bv === 'pid-recycled' || bv === 'gone' || bv === 'zombie') { deleteRecord(); return 'clear'; }\n  if (bv !== 'same') {";   // r7941: the clear names gone and zombie too
    const relHome = mkHome();
    const relSettle = SCRIPT.split(RELEASE_FROM).length - 1 === 1 ? (() => { const f = path.join(relHome, 'op-release-settle'); fs.writeFileSync(f, editAnchor(SCRIPT, RELEASE_FROM, "  if (bv === 'pid-recycled' || bv === 'gone' || bv === 'zombie') { deleteRecord(); return 'clear'; }\n  if (false) {", 'data/bin/vibespace-opencode-op'), { mode: 0o755 }); return f; })() : null;
    const home = mkHome(); const sock = await socket();
    const h = await holder(home, { ours: true, port: sock.port, stubborn: true });
    writeRec(home, { port: sock.port, pid: h.pid, startedAt: Date.now(), cwd: home });   // no start: an older op's record
    const r = await runIn(home);
    const rec = readRec(home), e = r.error || '';
    ok('⑤ a silent recorded serve whose record holds NO BIRTH is NEVER signalled (B-0bd4 U2 H): nothing started, the record kept',
      r.ok === false && h.signalled() === false && alive(h.pid) === true && spawns(home).length === 0 && !!rec && rec.pid === h.pid, { r, rec });
    ok('…its refusal says «not stopped», names the pid and the port, and TEACHES THE WAY (what to run there to see it and end it, then ask again)',
      e.includes('not stopped: the recorded') && e.includes(`pid ${h.pid}, port ${sock.port}`) && e.includes('its record holds no start') && e.includes(`«ps -p ${h.pid} -o args»`) && e.includes(`«kill ${h.pid}» ends it. Then ask again.`), e);
    if (!relSettle) ok('RED: the release\'s settle copy can be built (its anchor stands)', false);
    else {
      const home2 = mkHome(); const sock2 = await socket();
      const h2 = await holder(home2, { ours: true, port: sock2.port, stubborn: true });
      writeRec(home2, { port: sock2.port, pid: h2.pid, startedAt: Date.now(), cwd: home2 });
      await runIn(home2, { script: relSettle });
      ok('RED: the release\'s settle (the command line alone) SIGTERMs that birth-less serve', h2.signalled() === true);
    }
  }

  } finally {
    // r12733 (o2 / o4): a holder by its HANDLE, its exit read first; a stand-in by the IDENTITY it took in its own start, judged again at
    // the signal — never a number read from a file, never a number of a holder that may be reaped
    for (const k of kids) { if (k.exitCode === null && k.signalCode === null) { try { k.kill('SIGKILL'); } catch { } } }
    for (const h of homes) endSpawned(h);
    for (const s of servers) { try { await s.close(); } catch { } }
    if (preFix) { try { fs.rmSync(preFix, { force: true }); } catch { } }
    for (const h of homes) fs.rmSync(h, { recursive: true, force: true });
  }
}

console.log(`\n${fails.length ? fails.length + ' FAILED' : 'ALL PASS'} (${pass} passed)`);
if (fails.length) { for (const f of fails) console.log('  - ' + f); process.exit(1); }
