#!/usr/bin/env node
// A MACHINE THAT CANNOT HOLD A HARNESS'S COMMAND SANDBOX IS KNOWN BEFORE A CONVERSATION LOSES ITS TOOLS (lane lg-providers, 主开发
// r5749 unit two / r5751). The owner's report: on a fleet instance every Antigravity command failed («connecting to sandbox
// server … connection reset by peer») while file reads worked; the coordinator measured a container of that kind — user, mount and
// network namespaces are made, BUT a new /proc in a nested process namespace is refused («mount: /proc: permission denied»: the
// container's own /proc carries masked paths), so the vendor's sandbox, which hides the host's processes, cannot stand there while
// every switch it reads says «available». THE CHECK tries WHAT FAILS (src/machine-probes.js nestedProcFact), never a switch; legs
// with PLANTED answers only — never this machine's own namespaces, never the vendor's program.
//   ① the verdict over planted answers: ok / refused (its own words) / unshare missing / no answer in time / not Linux / not run
//      under VS_NO_REAL_CLI; the argv is the nested-proc check and the program is unshare (util-linux);
//   ② a fact of THE MACHINE, kept until the next start: one run, every later ask the same answer; through the hub's starter;
//   ③ THE HARNESS DECLARES IT (antigravity's `sandbox`: needs / failWords / refusedMode) and the route reads the declaration —
//      /api/backend-status carries `<id>.sandbox` for a declaring harness that is installed, nothing for one that is not;
//   ④ THE MACHINE A PARAMETER: a paired machine answers its own fact through the device op `probe-sandbox` (the daemon calls the
//      same function: parity), classed a read, its answer bounded;
//   ⑤ where the harness is listed (Manage agents' roster) a refused machine says so in a person's words (en/zh/ja);
//   ⑥ RED CONTROLS: a check that does not read what failed (any exit «ok», as one that reads only a switch) says «ok» on the
//      refused machine; a check with no lane gate makes a namespace on a lane or test machine.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker();
const ROOT = scratch('agy-sandbox-check');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.env.HOME = ROOT;
const MP = require(path.join(REPO, 'src/machine-probes.js'));
const REFUSED = { code: 1, stderr: 'mount: /proc: permission denied.\n', missing: false, timedOut: false };

console.log('① the verdict over planted answers');
{
  const runs = [];
  const planted = (answer) => (bin, argv, ms) => { runs.push({ bin, argv, ms }); return Promise.resolve(answer); };
  const okF = await MP.nestedProcFact({ run: planted({ code: 0, stderr: '' }), platform: 'linux', env: {} });
  const refF = await MP.nestedProcFact({ run: planted(REFUSED), platform: 'linux', env: {} });
  const missF = await MP.nestedProcFact({ run: planted({ code: null, stderr: '', missing: true }), platform: 'linux', env: {} });
  const slowF = await MP.nestedProcFact({ run: planted({ code: null, stderr: '', timedOut: true }), platform: 'linux', env: {} });
  const macF = await MP.nestedProcFact({ run: planted({ code: 0 }), platform: 'darwin', env: {} });
  ok(okF.state === 'ok' && refF.state === 'refused' && refF.why === 'mount: /proc: permission denied.' && missF.state === 'unknown' && /unshare/.test(missF.why) && slowF.state === 'unknown' && /within 5 s/.test(slowF.why) && macF.state === 'n/a',
    'ok · REFUSED with the machine\'s own words · unshare missing = unknown · no answer in time = unknown · not Linux = n/a', JSON.stringify({ okF, refF, missF, slowF, macF }));
  ok(runs.length === 4 && runs.every((r) => r.bin === 'unshare' && JSON.stringify(r.argv) === JSON.stringify(['--user', '--map-root-user', '--mount', '--pid', '--fork', '--mount-proc', 'true']) && r.ms === 5000),
    'the check is ONE throwaway nested process namespace that mounts its own /proc (unshare, util-linux — never the vendor\'s program), bounded 5 s; not Linux runs nothing', JSON.stringify(runs));
  const none = await MP.nestedProcFact({ platform: 'linux', env: { VS_NO_REAL_CLI: '1' } });
  ok(none.state === 'unknown' && /not checked/.test(none.why), 'on a lane or test machine (VS_NO_REAL_CLI) the check NEVER runs: «not checked»', JSON.stringify(none));
  MP._nestedProcReset();
}

console.log('② a fact of the machine, kept until the next start (through the hub\'s starter)');
{
  const asks = [];
  MP.useStarter((bin, argv, o) => { asks.push({ bin, argv, o }); return Promise.resolve({ err: Object.assign(new Error('unshare: exit 1'), { code: 1, killed: false }), stdout: '', stderr: 'mount: /proc: permission denied.\n' }); });
  const a = await MP.nestedProcFact({ platform: 'linux', env: {} }), b = await MP.nestedProcFact({ platform: 'linux', env: {} });
  ok(a.state === 'refused' && a.why === 'mount: /proc: permission denied.' && b === a && asks.length === 1 && asks[0].bin === 'unshare' && asks[0].o.timeout === 5000,
    'the first ask runs the check through the hub\'s starter (never a fork of the hub); every later ask answers the SAME fact, nothing run again', JSON.stringify({ a, asks: asks.length }));
  MP._nestedProcReset();
  const c = await MP.nestedProcFact({ platform: 'linux', env: {} });
  ok(asks.length === 2 && c.state === 'refused', '…a new start (the memo forgotten) checks again, once');
  MP.useStarter(null); MP._nestedProcReset();
  const CS = require(path.join(REPO, 'src/server/child-starter.js'));
  const via = CS.execFileVia({ run: async () => ({ started: true, code: 1, stdout: '', stderr: 'mount: /proc: permission denied.\n' }) });
  const r = await via('unshare', ['true'], { timeout: 5000 });
  ok(r.err && r.err.code === 1 && r.stderr === 'mount: /proc: permission denied.\n', 'the hub\'s starter says a run\'s stderr (the check\'s own words reach the fact)', JSON.stringify({ code: r.err && r.err.code, stderr: r.stderr }));
}

console.log('③ the harness declares it; the route reads the declaration');
{
  const harnesses = require(path.join(REPO, 'src/harnesses'));
  const agy = harnesses.get('antigravity');
  ok(!!agy.sandbox && agy.sandbox.needs === 'nested-proc' && agy.sandbox.failWords === 'connecting to sandbox server' && agy.sandbox.refusedMode === 'accept-edits' && Object.isFrozen(agy.sandbox),
    'antigravity DECLARES its sandbox (needs nested-proc · the CLI\'s own failing words · the mode a refused machine starts in)', JSON.stringify(agy.sandbox));
  const others = harnesses.list().filter((h) => h.id !== 'antigravity' && h.sandbox);
  ok(others.length === 0, 'no other built-in harness declares one today (a declaration, never a vendor\'s name, decides)', others.map((h) => h.id).join(','));
  const route = (planted, installed = true) => new Promise((resolve) => {
    const handlers = {};
    require(path.join(REPO, 'src/server/backend-status-route.js')).create({ app: { get: (p, h) => { handlers[p] = h; } }, machineProbes: { cliFacts: async () => ({ claude: {}, codex: {} }), nestedProcFact: planted },
      accounts: { list: () => ({ accounts: [] }), held: () => null }, cliCmds: { ids: () => ['antigravity'], check: async () => (installed ? '/stand-in/agy' : null), current: () => (installed ? '/stand-in/agy' : null), census: () => (installed ? { provenance: 'shell' } : { missing: true }) } });
    handlers['/api/backend-status']({ query: {} }, { json: resolve, status: () => ({ json: resolve }) });
  });
  let asked = 0;
  const fact = { state: 'refused', why: 'mount: /proc: permission denied.', at: 1 };
  const out = await route(async () => { asked++; return fact; });
  const gone = await route(async () => { asked++; return fact; }, false);
  ok(out.antigravity && out.antigravity.sandbox === fact && !(out.claude && out.claude.sandbox) && asked === 1 && gone.antigravity && !('sandbox' in gone.antigravity),
    '/api/backend-status carries the machine\'s fact on the declaring harness\'s row; none on a harness that declares none; none (and no check) where the CLI is not installed', JSON.stringify({ agy: out.antigravity && out.antigravity.sandbox, asked, gone: gone.antigravity }));
}

console.log('④ the machine a parameter: a paired machine answers its own fact (parity)');
{
  const AG = read('src/agentd/agentd.js'), CL = read('src/agentd/client.js');
  ok(/if \(msg\.op === 'probe-sandbox'\) \{[^\n]*\n\s*machineProbes\.nestedProcFact\(\)\.then\(/.test(AG) && /probeSandbox\(\) \{ return this\._request\(\{ op: 'probe-sandbox', timeoutMs: 9000 \}\); \}/.test(CL),
    'PARITY: the device daemon answers `probe-sandbox` with the SAME function the hub calls for its own machine (no second ladder); the hub asks it bounded');
  const ACTS = require(path.join(REPO, 'src/device-acts.js'));
  const CAPS = read('src/agentd/answer-caps.js');
  ok(JSON.stringify(ACTS).includes('"probe-sandbox":"read"') || read('src/device-acts.js').includes("'probe-sandbox': 'read'"), 'the op is classed a READ of the machine (device acts), its answer bounded (answer caps)', CAPS.includes("'probe-sandbox': SMALL") ? '' : 'no answer cap');
  ok(CAPS.includes("'probe-sandbox': SMALL") && read('src/lib/device-acts-dialog.js').includes("'probe-sandbox': 'Read system information'"), '…its words in the device\'s acts dialog are «Read system information»');
}

console.log('⑤ where the harness is listed, a refused machine says so');
{
  const MA = await import(pathToFileURL(path.join(REPO, 'src/lib/manage-agents.js')).href);
  const html = MA.sandboxNoteHtml({ state: 'refused', why: 'mount: /proc: permission denied.' }, 'Antigravity CLI');
  ok(/acct-sandbox-note/.test(html) && /cannot hold Antigravity CLI(&#39;|&apos;|')s command sandbox/.test(html) && /mount: \/proc: permission denied\./.test(html) && /asks before each command/.test(html), 'the roster says it in a person\'s words, with the check\'s own', html);
  ok(['ok', 'unknown', 'n/a'].every((s) => MA.sandboxNoteHtml({ state: s, why: 'x' }, 'X') === '') && MA.sandboxNoteHtml(null, 'X') === '', '…and nothing for any other answer');
  const K = "This machine cannot hold {cli}'s command sandbox: a nested process namespace cannot mount its own /proc ({why}). New conversations start in the mode that asks before each command.";
  ok([read('src/lib/i18n-zh.js'), read('src/lib/i18n-ja.js')].every((d) => d.includes(JSON.stringify(K) + ':')), '…in zh and ja too');
  ok(read('src/lib/manage-agents.js').includes("${sandboxNoteHtml(st.sandbox, label)}`;"), '…drawn under the roster of the harness, from its own row of /api/backend-status');
}

console.log('⑥ red controls (patched copies outside the tree)');
{
  const M = mutantCopies('agy-sandbox-check', REPO);
  const SRC = read('src/machine-probes.js');
  const one = (from, to) => { const n = SRC.split(from).length - 1; ok(n === 1, `ANCHOR (src/machine-probes.js): ${JSON.stringify(from).slice(0, 80)} — found ${n} times, one meant`); return SRC.replace(from, to); };
  const ANY = M.load('src/machine-probes.js', one("  if (code === 0) return { state: 'ok',", "  if (true) return { state: 'ok',"), 'any-exit-ok');
  const r1 = await ANY.nestedProcFact({ run: () => Promise.resolve(REFUSED), platform: 'linux', env: {} });
  ok(r1.state === 'ok', 'CONTROL any-exit-ok (a check that does not read what failed — like one that reads only a switch): the refused machine reads «ok», so ① is RED there', JSON.stringify(r1));
  const NOGATE = M.load('src/machine-probes.js', one("    : !run && env.VS_NO_REAL_CLI === '1' ?", "    : false ?"), 'no-lane-gate');
  let asked = 0;
  NOGATE.useStarter(() => { asked++; return Promise.resolve({ err: null, stdout: '', stderr: '' }); });
  const r2 = await NOGATE.nestedProcFact({ platform: 'linux', env: { VS_NO_REAL_CLI: '1' } });
  ok(asked === 1 && r2.state === 'ok', 'CONTROL no-lane-gate (the check run on a lane or test machine): a namespace is made there, so ①\'s «never runs» leg is RED', JSON.stringify({ asked, r2 }));
  for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 2 })) ok(c.pass, c.name, c.detail);
}
fs.rmSync(ROOT, { recursive: true, force: true });
report();
