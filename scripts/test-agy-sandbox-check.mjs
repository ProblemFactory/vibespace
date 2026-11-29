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
//   ⑦ THE CARD (piece 2): the REAL wrapper over the stand-in agy (scripts/fixtures/antigravity-agy `sandboxfail`: a command DONE with
//      the sandbox's words of the person's report) says ONE card a conversation — the recipe, the machine check's answer — never a
//      silent tool death; a resume of the same conversation says nothing new; RED: the release's wrapper says nothing;
//   ⑧ OUR DEFAULT ON A REFUSED MACHINE (piece 3): the CLI's own mode becomes the harness's declared accept-edits (a person's
//      mode stands; any other answer changes nothing), ws-create asks that ONE rule, the spawn carries --mode accept-edits and the
//      conversation SAYS it once (the real wrapper); RED: the release's start (the CLI's own mode, its sandbox dying);
//   ⑥ RED CONTROLS: a check that does not read what failed (any exit «ok», as one that reads only a switch) says «ok» on the
//      refused machine; a check with no lane gate makes a namespace on a lane or test machine.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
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
  const sig = await MP.nestedProcFact({ run: planted({ code: null, stderr: '' }), platform: 'linux', env: {} });
  ok(sig.state === 'unknown' && !('transient' in sig), 'a run that never reached an answer (the starter failed, a signal, no exit code) is UNKNOWN — never «refused» (only unshare\'s own exit code refuses)', JSON.stringify(sig));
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
  MP._nestedProcReset();
  let n2 = 0;
  MP.useStarter(() => { n2++; return Promise.resolve({ err: Object.assign(new Error('unshare: the starter gave no answer'), { code: null, killed: false }), stdout: '', stderr: '' }); });
  const t1 = await MP.nestedProcFact({ platform: 'linux', env: {} }), t2 = await MP.nestedProcFact({ platform: 'linux', env: {} });
  ok(t1.state === 'unknown' && t2.state === 'unknown' && n2 === 2, '…a TRANSIENT answer (the starter gave none) is not a fact of the machine: never kept, the next ask checks again', JSON.stringify({ t1, n2 }));
  MP._nestedProcReset();
  let n3 = 0;
  MP.useStarter(() => { n3++; return Promise.resolve({ err: null, stdout: '', stderr: '' }); });
  const k0 = MP.nestedProcPeek({ platform: 'linux', env: {} });
  await new Promise((r) => setTimeout(r, 20));
  const k1 = MP.nestedProcPeek({ platform: 'linux', env: {} });
  ok(k0 === null && k1 && k1.state === 'ok' && n3 === 1, 'the PEEK a route uses never waits: null while the check runs (it starts it), the fact once answered — one run', JSON.stringify({ k0, k1, n3 }));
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
    require(path.join(REPO, 'src/server/backend-status-route.js')).create({ app: { get: (p, h) => { handlers[p] = h; } }, machineProbes: { cliFacts: async () => ({ claude: {}, codex: {} }), nestedProcPeek: planted },
      accounts: { list: () => ({ accounts: [] }), held: () => null }, cliCmds: { ids: () => ['antigravity'], check: async () => (installed ? '/stand-in/agy' : null), current: () => (installed ? '/stand-in/agy' : null), census: () => (installed ? { provenance: 'shell' } : { missing: true }) } });
    handlers['/api/backend-status']({ query: {} }, { json: resolve, status: () => ({ json: resolve }) });
  });
  let asked = 0;
  const fact = { state: 'refused', why: 'mount: /proc: permission denied.', at: 1 };
  const out = await route(() => { asked++; return fact; });
  const gone = await route(() => { asked++; return fact; }, false);
  const early = await route(() => null);
  ok(early.antigravity && early.antigravity.sandbox && early.antigravity.sandbox.state === 'checking', 'the route NEVER waits for the check: before its answer the row says «checking»', JSON.stringify(early.antigravity && early.antigravity.sandbox));
  ok(out.antigravity && out.antigravity.sandbox === fact && !(out.claude && out.claude.sandbox) && asked === 1 && gone.antigravity && !('sandbox' in gone.antigravity),
    '/api/backend-status carries the machine\'s fact on the declaring harness\'s row; none on a harness that declares none; none (and no check) where the CLI is not installed', JSON.stringify({ agy: out.antigravity && out.antigravity.sandbox, asked, gone: gone.antigravity }));
}

console.log('④ the machine a parameter: a paired machine answers its own fact (parity)');
{
  const AG = read('src/agentd/agentd.js'), CL = read('src/agentd/client.js');
  ok(/if \(msg\.op === 'probe-sandbox'\) \{[^\n]*\n\s*machineProbes\.nestedProcFact\(\)\.then\(/.test(AG) && /'producer-bounds' \/\*[^*]*\*\/, 'probe-sandbox' \/\* lane lg-providers/.test(AG),
    'PARITY: the device daemon answers `probe-sandbox` with the SAME function the hub calls for its own machine (no second ladder), and ADVERTISES it in its hello');
  const DC = require(path.join(REPO, 'src/agentd/client.js'));
  const probeSandbox = Object.values(DC).map((v) => v && v.prototype && v.prototype.probeSandbox).find(Boolean);
  let req = 0;
  const old = { helloInfo: () => ({ capabilities: ['probe'] }), _request: () => { req++; return new Promise(() => { }); } };
  const a0 = probeSandbox ? await probeSandbox.call(old) : 'no method';   // an older agent: answered at once (its request never made — `req` stays 0)
  const info = { capabilities: ['probe', 'probe-sandbox'] };
  const neu = { helloInfo: () => info, _request: (m) => { req++; return Promise.resolve({ facts: { state: 'refused', why: 'w' }, op: m.op }); } };
  const b1 = await probeSandbox.call(neu), b2 = await probeSandbox.call(neu);
  ok(a0 === null && b1 && b1.facts.state === 'refused' && b2 === b1 && req === 1,
    'an OLDER agent (no `probe-sandbox` in its hello) is never asked — null at once, no 9 s hang at every start; a newer one is asked ONCE for the link\'s life', JSON.stringify({ a0, req }));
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

console.log('⑦ the card: the CLI\'s own words on a failed command, once a conversation (the real wrapper, the stand-in agy)');
{
  const WRAPPER = path.join(REPO, 'data/bin/agy-wrapper.js'), STUB = path.join(REPO, 'scripts/fixtures/antigravity-agy');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const start = ({ dir, env = {}, wrapper = WRAPPER }) => {
    const buf = path.join(dir, 's.buf'), meta = path.join(dir, 's.json');
    const child = spawn(process.execPath, [wrapper, buf, meta, STUB], { env: { ...process.env, HOME: ROOT, AGY_WEBUI_CWD: dir, AGY_WEBUI_BACKEND: 'antigravity', AGY_STUB_LOG: path.join(dir, 'stub.log'), AGY_WEBUI_AUTH_GRACE_MS: '400', ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
    const h = { child, records: [], closed: false };
    let lb = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) !== -1) { const l = lb.slice(0, i).trim(); lb = lb.slice(i + 1); if (!l) continue; try { h.records.push(JSON.parse(l)); } catch { } } });
    child.on('close', () => { h.closed = true; });
    h.send = (text) => { try { child.stdin.write(JSON.stringify({ type: 'chat-input', text, msgId: 'm-' + Math.random().toString(36).slice(2) }) + '\n'); } catch { } };
    h.all = (kind, pred = () => true) => h.records.filter((r) => r.type === 'acp' && r.kind === kind && pred(r));
    h.until = async (pred, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(20); } return false; };
    h.stop = async () => { try { child.kill('SIGTERM'); } catch { } const t0 = Date.now(); while (!h.closed && Date.now() - t0 < 2000) await sleep(10); };
    return h;
  };
  const SBX = { AGY_WEBUI_SANDBOX_WORDS: 'connecting to sandbox server', AGY_WEBUI_SANDBOX_FACT: JSON.stringify({ state: 'refused', why: 'mount: /proc: permission denied.' }) };
  const cards = (h) => h.all('notice', (r) => r.noticeKind === 'sandbox-refused');
  const turns = (h) => h.all('prompt_end').length + h.all('result').length;
  const D1 = fs.mkdtempSync(path.join(ROOT, 'card-'));
  const w1 = start({ dir: D1, env: SBX });
  w1.send('run sandboxfail now');
  const saw = await w1.until(() => cards(w1).length >= 1);
  w1.send('run sandboxfail again');
  await w1.until(() => w1.all('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update?.status === 'failed').length >= 2);
  await sleep(200);
  const c = cards(w1);
  ok(saw && c.length === 1 && c[0].level === 'error', 'a command the CLI\'s OWN sandbox failed ⇒ ONE card (two failed commands, one card a conversation)', JSON.stringify({ n: c.length, kinds: w1.records.map((r) => r.kind).slice(-12) }));
  ok(c[0] && /could not run that command: its command sandbox failed on this machine \(«connecting to sandbox server»\)/.test(c[0].text) && /The machine check agrees: a nested process namespace cannot mount its own \/proc here \(mount: \/proc: permission denied\.\)/.test(c[0].text)
    && /Accept edits — each command asks before it runs \(the CLI's sandbox belongs to its automatic mode\)/.test(c[0].text) && /Plan — reads and plans, runs nothing/.test(c[0].text) && /Bypass permissions \(your own pick\) — commands run unreviewed/.test(c[0].text) && /another harness/.test(c[0].text) && c[0].sandbox && c[0].sandbox.fact && c[0].sandbox.fact.state === 'refused',
    '…the card says the CLI\'s words, the machine check\'s answer, and the recipe — each choice with what it gives up', c[0] && c[0].text);
  const conv = (w1.records.find((r) => r.type === 'acp' && r.kind === 'session_created') || w1.records.find((r) => r.sessionId) || {}).sessionId || null;
  await w1.stop();
  const w2 = start({ dir: D1, env: { ...SBX, ...(conv ? { AGY_WEBUI_RESUME_ID: conv } : {}) } });
  w2.send('run sandboxfail after the resume');
  await w2.until(() => w2.all('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update?.status === 'failed').length >= 1);
  await sleep(200);
  ok(!!conv && cards(w2).length === 0, '…a RESUME of the same conversation says nothing new (the mark beside the conversation\'s mode record)', JSON.stringify({ conv, n: cards(w2).length }));
  await w2.stop();
  const D3 = fs.mkdtempSync(path.join(ROOT, 'card-ok-'));
  const w3 = start({ dir: D3, env: { ...SBX, AGY_WEBUI_SANDBOX_FACT: JSON.stringify({ state: 'ok', why: 'a nested process namespace mounted its own /proc' }) } });
  w3.send('run sandboxfail');
  await w3.until(() => cards(w3).length >= 1);
  ok(cards(w3).length === 1 && /so this failure is the CLI's own/.test(cards(w3)[0].text), '…where the check found the machine CAN hold it, the card says the failure is the CLI\'s own', cards(w3)[0] && cards(w3)[0].text);
  await w3.stop();
  const D4 = fs.mkdtempSync(path.join(ROOT, 'card-none-'));
  const w4 = start({ dir: D4, env: {} });
  w4.send('run sandboxfail');
  await w4.until(() => w4.all('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update?.status === 'failed').length >= 1);
  await sleep(200);
  ok(cards(w4).length === 0, '…a harness that declares no sandbox words gets no card (the words are the harness\'s declaration, handed by the hub)');
  await w4.stop();
  // RED: the release's wrapper (no card): a copy without the two calls
  const WSRC = read('data/bin/agy-wrapper.js');
  // a wrapper COPY lives at <root>/data/bin beside <root>/src → the repo's src (its requires of src/… resolve), as test-agy-harness-wrappers does
  fs.mkdirSync(path.join(ROOT, 'data', 'bin'), { recursive: true });
  try { fs.symlinkSync(path.join(REPO, 'src'), path.join(ROOT, 'src')); } catch { }
  const relW = path.join(ROOT, 'data', 'bin', 'agy-wrapper-release.js');
  const relSrc = anchored(anchored(WSRC, "        if (err) sandboxFailed(err);   // r5751: a FAILED command whose error is the CLI's sandbox words ⇒ the card, once a conversation (a tool that merely READ the words is no failure)\n", '', 'the release wrapper (no card on a failed command)'), '  sandboxFailed(line);   // r5751: the same words said on stderr\n', '', 'the release wrapper (no card on stderr)');
  fs.writeFileSync(relW, relSrc);
  ok(relSrc !== WSRC && relSrc.split('sandboxFailed(').length === 2, 'setup: the release copy drops both calls (the function stays, never called)');
  const D5 = fs.mkdtempSync(path.join(ROOT, 'card-rel-'));
  const w5 = start({ dir: D5, env: SBX, wrapper: relW });
  w5.send('run sandboxfail');
  await w5.until(() => w5.all('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update?.status === 'failed').length >= 1, 8000);
  await sleep(200);
  ok(cards(w5).length === 0 && w5.all('update', (r) => r.update?.status === 'failed').length >= 1, 'RED CONTROL (the release\'s wrapper): the same failed command reaches the chat as a failed tool and NOTHING says why — the card leg is RED there');
  await w5.stop();
  // piece 3, said in the conversation: the hub started it in the declared mode — ONE note, before the CLI's first run; the CLI runs with --mode accept-edits
  const D6 = fs.mkdtempSync(path.join(ROOT, 'mode-'));
  const w6 = start({ dir: D6, env: { ...SBX, AGY_WEBUI_MODE: 'accept-edits', AGY_WEBUI_SANDBOX_MODE_SET: '1' } });
  w6.send('hello there');
  const notes = () => w6.all('notice', (r) => r.noticeKind === 'sandbox-mode');
  await w6.until(() => notes().length >= 1 && turns(w6) >= 1);
  w6.send('hello again');
  await sleep(300);
  const argvs = (() => { try { return fs.readFileSync(path.join(D6, 'stub.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => Array.isArray(x.argv) && x.argv.includes('--input-format')).map((x) => x.argv); } catch { return []; } })();   // the chat runs (not the stand-in's other asks)
  ok(notes().length === 1 && /^This conversation started in Accept edits: this machine cannot hold Antigravity's command sandbox \(mount: \/proc: permission denied\.\) — each command asks before it runs\./.test(notes()[0].text) && argvs.length >= 1 && argvs.every((a) => a[a.indexOf('--mode') + 1] === 'accept-edits'),
    'OUR DEFAULT, SAID: the conversation says ONCE why it runs in Accept edits (the machine check\'s own words), and the CLI runs with --mode accept-edits', JSON.stringify({ notes: notes().map((n) => n.text), argvs }));
  await w6.stop();
  const D7 = fs.mkdtempSync(path.join(ROOT, 'mode-chosen-'));
  const w7 = start({ dir: D7, env: { ...SBX, AGY_WEBUI_MODE: 'plan' } });
  w7.send('hello there');
  await w7.until(() => turns(w7) >= 1);
  ok(w7.all('notice', (r) => r.noticeKind === 'sandbox-mode').length === 0, '…a mode the person chose (Plan) is not ours: nothing said');
  await w7.stop();
}

console.log('⑧ our default on a machine the check refuses: accept-edits, said');
{
  const agySbx = require(path.join(REPO, 'src/harnesses')).get('antigravity').sandbox;
  const refused = { state: 'refused', why: 'mount: /proc: permission denied.' };
  const r1 = MP.sandboxModeFor({ sandbox: agySbx, fact: refused, mode: '' }), r2 = MP.sandboxModeFor({ sandbox: agySbx, fact: refused, mode: 'bypassPermissions' }), r3 = MP.sandboxModeFor({ sandbox: agySbx, fact: { state: 'ok' }, mode: '' }), r4 = MP.sandboxModeFor({ sandbox: agySbx, fact: { state: 'unknown' }, mode: null }), r5 = MP.sandboxModeFor({ sandbox: null, fact: refused, mode: '' });
  ok(r1.set === true && r1.mode === 'accept-edits' && !r2.set && r2.mode === 'bypassPermissions' && !r3.set && r3.mode === '' && !r4.set && !r5.set,
    'THE RULE: the CLI\'s own mode on a refused machine ⇒ accept-edits (commands ask, nothing dies); a mode a person chose (even Bypass) stands; ok / unknown / a harness with no declaration change nothing', JSON.stringify([r1, r2, r3, r4, r5]));
  const WC = read('src/ws-create.js');
  ok(WC.includes("const sandboxMode = !(data.resume && data.resumeId) && !data.keeperSid && sessionMode === 'chat' ? require('./machine-probes').sandboxModeFor({ sandbox: harness && harness.sandbox, fact: sandboxFact, mode: data.permissionMode }) : { set: false };") && WC.includes('if (sandboxModeSet) data.permissionMode = sandboxMode.mode;')
    && WC.indexOf('const sandboxMode = require(') < WC.indexOf('const sessionSpec = adapter.buildSessionArgs({'), 'ws-create asks THAT rule before it builds the spawn, for a NEW chat conversation only — a resume keeps the mode its conversation recorded, an adopted process its argv, a terminal shows agy\'s own');
  const { AgyAdapter } = require(path.join(REPO, 'src/adapters/agy.js'));
  const agy = new AgyAdapter({ command: '/stand-in/agy', chatWrapper: '/w.js', harnessId: 'antigravity' });
  const spec = agy.buildSessionArgs({ mode: 'chat', permissionMode: 'accept-edits', sandbox: { words: agySbx.failWords, fact: refused, modeSet: true } });
  const spec0 = agy.buildSessionArgs({ mode: 'chat', permissionMode: '' });
  ok(spec.env.AGY_WEBUI_MODE === 'accept-edits' && spec.env.AGY_WEBUI_SANDBOX_MODE_SET === '1' && spec.env.AGY_WEBUI_SANDBOX_WORDS === 'connecting to sandbox server' && JSON.parse(spec.env.AGY_WEBUI_SANDBOX_FACT).state === 'refused'
    && !('AGY_WEBUI_SANDBOX_MODE_SET' in spec0.env) && !('AGY_WEBUI_SANDBOX_WORDS' in spec0.env), 'the chat spawn carries the mode, the card\'s words, the machine\'s fact and the mark that OUR default set the mode — nothing of it without the declaration', JSON.stringify(spec.env));
}

console.log('⑥ red controls (patched copies outside the tree)');
{
  const M = mutantCopies('agy-sandbox-check', REPO);
  const SRC = read('src/machine-probes.js');
  const one = (from, to) => anchored(SRC, from, to, 'src/machine-probes.js');   // a control's edit judged BY NAME (scratch.mjs anchored)
  const ANY = M.load('src/machine-probes.js', one("  if (code === 0) return { state: 'ok',", "  if (true) return { state: 'ok',"), 'any-exit-ok');
  const r1 = await ANY.nestedProcFact({ run: () => Promise.resolve(REFUSED), platform: 'linux', env: {} });
  ok(r1.state === 'ok', 'CONTROL any-exit-ok (a check that does not read what failed — like one that reads only a switch): the refused machine reads «ok», so ① is RED there', JSON.stringify(r1));
  const NOGATE = M.load('src/machine-probes.js', one("    : !run && env.VS_NO_REAL_CLI === '1' ?", "    : false ?"), 'no-lane-gate');
  let asked = 0;
  NOGATE.useStarter(() => { asked++; return Promise.resolve({ err: null, stdout: '', stderr: '' }); });
  const r2 = await NOGATE.nestedProcFact({ platform: 'linux', env: { VS_NO_REAL_CLI: '1' } });
  ok(asked === 1 && r2.state === 'ok', 'CONTROL no-lane-gate (the check run on a lane or test machine): a namespace is made there, so ①\'s «never runs» leg is RED', JSON.stringify({ asked, r2 }));
  const NODEF = M.load('src/machine-probes.js', one("  const set = !!(sandbox && sandbox.refusedMode && fact && fact.state === 'refused' && !mode);", '  const set = false;'), 'no-default');
  const r3 = NODEF.sandboxModeFor({ sandbox: { refusedMode: 'accept-edits' }, fact: { state: 'refused', why: 'x' }, mode: '' });
  ok(r3.set === false && r3.mode === '', 'CONTROL no-default (the release: the CLI\'s own mode on the refused machine — every command dies in its sandbox): ⑧\'s rule leg is RED', JSON.stringify(r3));
  for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 3 })) ok(c.pass, c.name, c.detail);
}
fs.rmSync(ROOT, { recursive: true, force: true });
report();
