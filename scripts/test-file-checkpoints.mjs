#!/usr/bin/env node
// test-file-checkpoints — FAST (PURE + the real account store + the REAL create handler over stand-ins). Row B-437e U1, THE FILES
// SWITCH (the owner's A, 2026-11-28 — 主开发 r5719 / r5725; lane lg-rewind): a conversation's own switch, off by default, read at a
// CLI's start. ① the plan (src/file-checkpoints.js checkpointsPlan): off/absent ⇒ off and nothing kept; no files road ⇒ not-offered;
// terminal ⇒ not-chat; an unmeasured build ⇒ unmeasured; a verdict that is not SAME ⇒ not-same, named; SAME ⇒ the harness's variable
// + RED (a plan that does not ask the verdict sets it on an unmeasured build) · ② the measured answer (the REAL account store, its own
// roads noteCliVersion / noteCliMeasured): the release road's record of exactly this version, else the hub's own check of exactly
// these bytes, nothing else · ③ THE SPAWN (the REAL ws-create handler, this machine's dtach road): the variable in the spawn's one
// env list ONLY for a switch on + a SAME build; the session's facts; an unmeasured build asked of the hub's own check ONCE a start,
// only because the switch is on; a paired machine unmeasured and never asked; terminal / codex / a fork-free absent switch carry
// nothing; THE ROUND's CURE (r5839): the «created» frame carries the files fact (+ RED), every no-variable leg first asserts its spawn,
// the R6 pipe road carries the same list, a paired machine's start driven over the dial road (+ RED) · ④ the facts across a hub
// restart (the meta's shape; a malformed value is off) · ⑤ before-switch, judged by the hub · ⑥ the hub's own check · ⑦ the For-you
// reopen carries the switch (+ RED) · ⑧ a check that ended is said: the row's fact carries the hub's current check, its end notifies
// the session list, «nothing will check it here» by name (+ RED) · ⑨ one run at a time BOTH ways: a sign-in check waits for a pair,
// a disturbed pair is no verdict, a queued pair is never dropped (+ three REDs).
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const J = (x) => JSON.stringify(x);
const FC = require(path.join(REPO, 'src/file-checkpoints.js'));
const { CKPT_SWITCH } = require(path.join(REPO, 'src/ckpt-switch.js'));
const RF = require(path.join(REPO, 'src/rewind-files.js'));
const M = mutantCopies('file-checkpoints', REPO);

console.log('① the plan');
{
  const P = (o) => FC.checkpointsPlan({ filesSwitch: CKPT_SWITCH, mode: 'chat', verdict: 'SAME', ...o });
  ok(P({ want: undefined }).why === 'off' && P({ want: false }).why === 'off' && P({ want: 'true' }).why === 'off' && P({ want: undefined }).env === null && FC.factsOf(P({ want: undefined })) === null,
    'the switch ABSENT, false or anything but true ⇒ off, no variable, NOTHING kept (a conversation that never touched it is as at 2.369.423)');
  ok(P({ want: true, filesSwitch: null }).why === 'not-offered' && P({ want: true, mode: 'terminal' }).why === 'not-chat', 'no files road ⇒ not-offered; a terminal conversation ⇒ not-chat');
  ok(P({ want: true, verdict: null }).why === 'unmeasured' && P({ want: true, verdict: null }).env === null, 'a build not measured ⇒ unmeasured, no variable');
  const others = ['DIFFERENT', 'ALREADY-ON', 'NO-EFFECT'].map((v) => P({ want: true, verdict: v }));
  ok(others.every((p, i) => p.why === 'not-same' && p.verdict === ['DIFFERENT', 'ALREADY-ON', 'NO-EFFECT'][i] && p.env === null), 'any verdict but SAME ⇒ not-same with the verdict named, NEVER the variable', others);
  const on = P({ want: true });
  ok(on.on === true && J(on.env) === J({ [CKPT_SWITCH]: 'true' }) && CKPT_SWITCH === 'CLAUDE_CODE_ENABLE_SDK_FILE_CHECKPOINTING', 'SAME ⇒ on: the harness\'s own variable, `true` (the measured value)', on);
  ok(FC.filesSwitchOf('claude', { filesRoad: true }) === CKPT_SWITCH && FC.filesSwitchOf('claude', { filesRoad: false }) === null && FC.filesSwitchOf('codex', { filesRoad: true }) === null && FC.filesSwitchOf('opencode', { filesRoad: true }) === null,
    'the variable is named for claude only, and only where its files road exists (codex / opencode: the owner\'s word, not built)');
  const SRC = fs.readFileSync(path.join(REPO, 'src/file-checkpoints.js'), 'utf8');
  const X = M.load('src/file-checkpoints.js', anchored(SRC, "  if (verdict !== 'SAME') return off(verdict ? 'not-same' : 'unmeasured', { verdict: verdict || null });\n", '', 'no-verdict'), 'no-verdict');
  ok(X.checkpointsPlan({ want: true, filesSwitch: CKPT_SWITCH, mode: 'chat', verdict: null }).env !== null, 'RED (computed — a plan that does not ask the verdict): an UNMEASURED build gets the variable — the legs above tell the two apart');
}

console.log('② the measured answer (the real account store, its own roads)');
{
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const dir = scratchDir('fc-accounts'), fx = path.join(dir, 'ckpt.json');
  fs.writeFileSync(fx, J({ versions: { '2.1.322': { cliVersion: '2.1.322', verdict: 'SAME' }, '2.1.330': { cliVersion: '2.1.329', verdict: 'SAME' } } }));
  const acc = new AccountManager({ dataDir: path.join(dir, 'data'), ckptFixture: fx });
  const BIN = (sha) => ({ path: '/opt/bin/claude', cmd: '/opt/bin/claude', sha256: sha, identity: 'i-' + sha });
  acc.noteCliVersion('2.1.322', BIN('a'.repeat(64)));
  const a = acc.ckptCaps();
  acc.noteCliVersion('2.1.330', BIN('b'.repeat(64)));
  const b = acc.ckptCaps();
  acc.noteCliVersion('2.1.332', BIN('c'.repeat(64)));
  const c = acc.ckptCaps();
  acc.noteCkptMeasured({ cli: '2.1.332', sha256: 'c'.repeat(64), verdict: 'SAME' });
  const d = acc.ckptCaps();
  acc.noteCkptMeasured({ cli: '2.1.332', sha256: 'd'.repeat(64), verdict: 'SAME' });
  const e = acc.ckptCaps();
  ok(a.verdict === 'SAME' && a.from === 'fixture' && b.verdict === null && c.verdict === null && d.verdict === 'SAME' && d.from === 'hub' && e.verdict === null,
    'the release road\'s record of EXACTLY this version (a record keyed by one version naming another counts for nothing); else the hub\'s own check of EXACTLY these bytes (another sha ⇒ nothing)', { a, b, c, d, e });
  const shipped = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/claude-checkpoint-switch.json'), 'utf8'));
  ok(shipped.versions['2.1.322'].verdict === 'SAME' && shipped.versions['2.1.322'].files.off === 0 && shipped.versions['2.1.322'].files.on === 1, 'the shipped record: 2.1.322 SAME (checkpoint files 0 without / 1 with the switch) — U0\'s real pair');
}

console.log('③ THE SPAWN — the real create handler: this machine\'s dtach and pipe roads, a paired machine\'s dial road');
{
  const W = (f) => '/w/' + f;
  const EXE = '/opt/bin/claude';
  const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
  const registry = () => createAdapterRegistry({ claudeCmd: EXE, codexCmd: '/opt/bin/codex', chatWrapper: W('chat-wrapper.js'), codexChatWrapper: W('codex-chat-wrapper.js'), acpWrapper: W('acp-wrapper.js'), acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: W('pty-wrapper.js'), buffersDir: '/b' });
  const SOCK = scratchDir('fc-sock'), BUF = scratchDir('fc-buf'), CWD = scratchDir('fc-cwd'), DIAL = scratchDir('fc-dial');
  const wsCreate = require(path.join(REPO, 'src/ws-create.js'));
  // a paired machine on the dial road, as test-session-spawn-line drives it: the device's hello, the bridge, the agent's folder
  const HOST = { id: 'dial-fc1', name: 'fc one', deviceId: 'fc1', transport: 'dial' };
  const helloDm = { helloInfo: () => ({ nicePath: '/usr/bin/nice', platform: 'linux' }) };
  async function createWith({ mode = 'chat', backend = 'claude', want, verdict = 'SAME', hostId = null, pipe = false, mod = wsCreate, resume = null, extra = {} }) {
    const active = new Map(), noop = () => undefined, spawned = [], sent = [], asked = [], capsAsked = [], pipes = [], metas = [];
    const accounts = { _state: { accounts: [], defaultAccountId: null }, resolveForSpawn: () => null, get: () => null, poolMembership: () => [], poolCurrent: () => null,
      ckptCaps: () => { capsAsked.push(1); return { cli: '2.1.322', verdict, from: verdict ? 'fixture' : null, resume }; }, askCkptMeasure: () => { asked.push(1); } };   // the store's two methods, in its answers' shape
    const hosts = hostId
      ? new Proxy({ get: (hid) => (hid === HOST.id ? HOST : null), connectedDevice: () => helloDm }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined)) })
      : pipe ? { device: async () => ({ openPipeSession: async (spec) => { pipes.push(spec); return { pid: 4343, write() { }, kill() { } }; } }) } : null;
    const ctx = new Proxy({
      activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: registry(), hosts, accounts, os, fs, path, writeSessionMeta: (sock, m) => { metas.push(m); },
      execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: W('pty-wrapper.js'), CHAT_WRAPPER: W('chat-wrapper.js'),
      NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: EXE, EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
      cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
      serverSetting: (k) => (pipe && k === 'agentd.localPipeSessions' ? true : undefined), harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
      integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null, serverNotice: () => 1,
      pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: 4242, onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
      setupSessionPty: (s, id, p) => { s.pty = p; },
      ...(hostId ? { dialBridge: { ensure: async () => 41236 }, agentdRemote: { lockedWhy: () => null, agentdDir: DIAL, attachBundle: '/a/attach.js' } } : {}),
    }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
    const handler = mod.createWsCreateHandler({ ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: os.homedir() }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
      execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null, getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p });
    await handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode, backend, cwd: CWD, reqId: 'r1', ...(want !== undefined ? { fileCheckpoints: want } : {}), ...(hostId ? { hostId } : {}), ...extra }, new Set());
    const [id, s] = [...active.entries()][0] || [];
    let dialCfg = null; if (hostId && id) { try { dialCfg = fs.readFileSync(path.join(DIAL, 'session-' + id + '.json'), 'utf8'); } catch { dialCfg = null; } }
    const sp = spawned.find((x) => x.cmd === '/stub/dtach') || spawned[0] || null;
    const carried = (x) => !!x && ((x.env && x.env[CKPT_SWITCH] === 'true') || (x.args || []).some((a) => String(a) === `${CKPT_SWITCH}=true`));
    return { carried: carried(sp), anyCarried: spawned.some(carried), named: J({ spawned, pipes, metas, dialCfg }).includes(CKPT_SWITCH), spawns: spawned.length, pipes, session: s || null,
      created: sent.find((m) => m.type === 'created') || null, dialCfg, asked: asked.length, capsAsked: capsAsked.length, errors: sent.filter((m) => m.type === 'error').map((m) => m.message || m.code) };
  }
  const on = await createWith({ want: true });
  ok(on.spawns >= 1 && on.carried && on.session && on.session._fileCheckpoints === true && on.session._fileCheckpointsFacts.on === true && Number.isFinite(on.session._fileCheckpointsFacts.at) && on.session._fileCheckpointsFacts.version === '2.1.322' && on.asked === 0,
    'the switch ON + a SAME build: the variable rides THIS spawn\'s env, the session\'s facts say on since its start (the build named), nothing asked', { carried: on.carried, facts: on.session && on.session._fileCheckpointsFacts, errors: on.errors });
  ok(!!on.created && on.created.fileCheckpoints === true, 'r5839 (1) THE CREATOR\'s WINDOW learns its files fact: the «created» frame carries fileCheckpoints (that window never receives an «attached»)', on.created && Object.keys(on.created));
  const off = await createWith({ want: undefined });
  ok(off.spawns >= 1 && !off.anyCarried && off.session && off.session._fileCheckpoints === undefined && off.session._fileCheckpointsFacts === undefined && off.asked === 0 && !!off.created && off.created.fileCheckpoints === false,
    'the switch ABSENT: a spawn, no variable on it, no fact on the session, nothing asked — as at 2.369.423; its «created» frame says files off', { errors: off.errors });
  const un = await createWith({ want: true, verdict: null });
  ok(un.spawns >= 1 && !!un.session && !un.anyCarried && un.session._fileCheckpoints === false && un.session._fileCheckpointsFacts.why === 'unmeasured' && un.asked === 1 && !!un.created && un.created.fileCheckpoints === false,
    'an UNMEASURED build: a spawn without the variable; the session says unmeasured; the hub\'s own check is asked ONCE, because this switch is on', { facts: un.session && un.session._fileCheckpointsFacts, asked: un.asked, errors: un.errors });
  const diff = await createWith({ want: true, verdict: 'DIFFERENT' });
  ok(diff.spawns >= 1 && !!diff.session && !diff.anyCarried && diff.session._fileCheckpointsFacts.why === 'not-same' && diff.session._fileCheckpointsFacts.verdict === 'DIFFERENT' && diff.asked === 0,
    'a build measured DIFFERENT: a spawn, never the variable, the verdict named, nothing asked again', { errors: diff.errors });
  const term = await createWith({ want: true, mode: 'terminal' });
  ok(term.spawns >= 1 && !!term.session && !term.anyCarried && term.session._fileCheckpointsFacts.why === 'not-chat', 'a terminal conversation: a spawn, no variable (not-chat)', { errors: term.errors });
  const cx = await createWith({ want: true, backend: 'codex' });
  ok(cx.spawns >= 1 && !!cx.session && !cx.anyCarried && !cx.session._fileCheckpoints, 'a codex conversation: a spawn, no variable (not-offered — the owner\'s word)', { errors: cx.errors });
  const SRCW = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const CREATED = "            fileCheckpoints: session._fileCheckpoints === true,   // B-437e U1 (r5839 (1)): the creator's window learns its files fact\n";
  // ONE red copy of the create for this section's two reds (each reads only its own effect): the created frame's line gone, a
  // paired start judged by this hub's record
  const NOC = M.load('src/ws-create.js', anchored(anchored(anchored(SRCW, CREATED, '', 'the created frame\'s files fact'), 'const ckptCaps = ckptWant && !data.hostId && accounts', 'const ckptCaps = ckptWant && accounts', 'a paired start judged by this hub'),
    " data._ckptFacts = { ...f0, firstAt: Number(ch.firstAt) };", ' { }', 'U1b: the chain\'s facts line'), 'ws-create-reds');
  const r1 = await createWith({ want: true, mod: NOC });
  ok(r1.spawns >= 1 && !!r1.created && !('fileCheckpoints' in r1.created), 'RED CONTROL: a create whose «created» frame drops that line leaves the creator\'s window without its files fact — the leg above is red on it', r1.created && Object.keys(r1.created));
  // BOTH TRANSPORTS of this machine: the R6 daemon pipe (agentd.localPipeSessions) hands the CLI the same one env list
  const pp = await createWith({ want: true, pipe: true });
  const pspec = J(pp.pipes[0] || null);
  ok(pp.pipes.length >= 1 && new RegExp(CKPT_SWITCH + '["=:]+"?true').test(pspec) && !!pp.session && pp.session._fileCheckpoints === true,
    'BOTH TRANSPORTS: this machine\'s R6 pipe road carries the variable in its spawn spec as the dtach road does — the one env list', { spec: pspec.slice(0, 240), errors: pp.errors });
  // r5839 (6) A PAIRED MACHINE's START, behaviourally: the real create over the dial road (its spawn spec written)
  const pr = await createWith({ want: true, hostId: HOST.id });
  ok(!!pr.session && pr.session.host === HOST.id && !!pr.dialCfg && !pr.named && pr.capsAsked === 0 && pr.asked === 0 && pr.session._fileCheckpoints === false
    && !!pr.session._fileCheckpointsFacts && pr.session._fileCheckpointsFacts.why === 'unmeasured' && pr.session._fileCheckpointsFacts.version === null,
    'A PAIRED MACHINE\'s START (the real create, its dial road — its spec written): this hub\'s record is never asked for that machine\'s build (unmeasured there), no variable anywhere in the start, nothing asked of the hub\'s check',
    { host: pr.session && pr.session.host, cfg: !!pr.dialCfg, named: pr.named, caps: pr.capsAsked, asked: pr.asked, facts: pr.session && pr.session._fileCheckpointsFacts, errors: pr.errors });
  const r6 = await createWith({ want: true, hostId: HOST.id, mod: NOC });
  ok(!!r6.session && r6.capsAsked === 1, 'RED CONTROL: a create that judges a paired start by this hub\'s record asks it for that machine\'s build — the leg above is red on it', { caps: r6.capsAsked, named: r6.named, errors: r6.errors });
  const iList = SRCW.indexOf('let spawnEnvPairs = Object.entries(sessionSpec.env || {})'), iPlan = SRCW.indexOf('const ckptPlan = FC.checkpointsPlan('), iPush = SRCW.indexOf('if (ckptPlan.env) for (const [k, v] of Object.entries(ckptPlan.env)) spawnEnvPairs.push(`${k}=${v}`);');
  const iRemote = SRCW.indexOf("if (typeof SP.statusline === 'function' && sessionMode === 'terminal' && data.hostId)");
  ok(iList > 0 && iPlan > iList && iPush > iPlan && iRemote > iPush && SRCW.split('ckptPlan.env').length === 3 && SRCW.split(CKPT_SWITCH).length === 1,
    'the variable is pushed ONLY into the spawn\'s one env list, right where it is made — above every remote branch (both transports read it) — and ws-create never spells the variable itself', { iList, iPlan, iPush, iRemote });
  // U1b (r6144 / r6148): a RESUMED conversation notes this start in its chain — an installed stand-in store holds its earlier start
  const CHM = require(path.join(REPO, 'src/server/file-checkpoint-chains.js'));
  const RID = '0e2e0000-0000-4000-8000-000000000401', T1 = Date.now() - 3600e3;
  const chW = { writes: [], dirty: (f, o) => { chW.writes.push(o); } };
  const chainStore = () => CHM.install({ dataDir: scratchDir('fc-chain-create'), writer: chW, readFile: async () => J({ v: 1, chains: { [`claude:${RID}`]: { firstAt: T1, lastAt: T1 + 60e3, lastOn: true, keeps: true } } }), log: () => { } });
  try {
    await chainStore().read;
    const rk = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: { resume: true, resumeId: RID } });
    ok(rk.spawns >= 1 && !!rk.session && rk.carried && rk.session._fileCheckpointsFacts.firstAt === T1 && rk.session._fileCheckpointsFacts.resume === 'RESUME-KEEPS',
      'U1b: a RESUMED conversation on a build measured RESUME-KEEPS: its start continues the chain — the session\'s facts keep the chain\'s first start (the door may judge by it)', { facts: rk.session && rk.session._fileCheckpointsFacts, errors: rk.errors });
    await chainStore().read;
    const ru = await createWith({ want: true, resume: null, extra: { resume: true, resumeId: RID } });
    ok(ru.spawns >= 1 && !!ru.session && ru.session._fileCheckpointsFacts.firstAt === undefined && ru.session._fileCheckpointsFacts.resume === null,
      'U1b: the same resume on a build NOT measured RESUME-KEEPS: no first start kept — its facts are U1\'s byte for byte (r6144 (e)), and its start cuts the chain', { facts: ru.session && ru.session._fileCheckpointsFacts });
    await chainStore().read;
    const rr = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: { resume: true, resumeId: RID }, mod: NOC });
    ok(rr.spawns >= 1 && !!rr.session && rr.session._fileCheckpointsFacts.firstAt === undefined, 'RED CONTROL: a create without the chain\'s facts line keeps no first start on a KEEPS build — the first U1b leg is red on it', rr.session && rr.session._fileCheckpointsFacts);
  } finally { CHM.install(null); }
}

console.log('④ the facts across a hub restart');
{
  const f = FC.factsOf(FC.checkpointsPlan({ want: true, filesSwitch: CKPT_SWITCH, mode: 'chat', verdict: 'SAME' }), { now: 1795800000000, version: '2.1.322' });
  const back = FC.factsFromMeta(JSON.parse(J(f)));
  ok(J(back) === J({ ...f, firstAt: null, cut: false }) && back.on === true && back.at === 1795800000000, 'the meta keeps the start\'s facts whole (on, at, the build; U1b: its resume verdict, and no chain read back ⇒ firstAt null, cut false)', back);
  ok(FC.factsFromMeta(null) === null && FC.factsFromMeta('on') === null && FC.factsFromMeta({ on: 'yes' }) === null && FC.factsFromMeta({ why: 'made-up' }) === null && FC.factsFromMeta({ on: false, why: 'unmeasured' }).why === 'unmeasured',
    'a missing or malformed meta value is NO fact (off); a known why is kept');
  const BR = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
  ok(BR.includes("...(meta.fileCheckpoints && typeof meta.fileCheckpoints === 'object' ? { _fileCheckpointsFacts: meta.fileCheckpoints, _fileCheckpoints: meta.fileCheckpoints.on === true && Number(meta.fileCheckpoints.at) > 0 } : {}),")
    && !/sessionFromMeta[\s\S]{0,4000}require\('\.\.\/file-checkpoints/.test(BR.slice(BR.indexOf('function sessionFromMeta('), BR.indexOf('function sessionFromMeta(') + 6000)),
    'boot-restore takes the facts back from the meta as stored, with no free name in sessionFromMeta (the suites lift it on its own)');
  const odd = FC.liveFactOf({ _fileCheckpoints: true, _fileCheckpointsFacts: { on: 'yes', at: 'x' } }), good = FC.liveFactOf({ _fileCheckpoints: true, _fileCheckpointsFacts: JSON.parse(J(f)) });
  ok(odd === null && good && good.on === true && good.at === 1795800000000, 'a stored fact is said only through the one reader: a malformed one is no fact, a whole one reads back', { odd, good });
  const WC = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  ok(WC.split('fileCheckpoints: session._fileCheckpointsFacts || null').length === 3, 'both meta writes of ws-create keep the facts (the create\'s and the rewrite when the CLI\'s own id arrives)');
}

console.log('⑤ before-switch — judged by the hub before anything is asked of the CLI');
{
  const facts = { on: true, at: 1000 };
  ok(RF.beforeSwitch({ ts: 999 }, facts) === true && RF.beforeSwitch({ ts: 1000 }, facts) === false && RF.beforeSwitch({ ts: 2000 }, facts) === false && RF.beforeSwitch({}, facts) === false && RF.beforeSwitch({ ts: 5 }, null) === false && RF.FILES_REFUSALS['before-switch'] === 'cannot',
    'a message older than the start ⇒ before-switch (cannot); at or after it ⇒ judged by the CLI as before; a message with no time ⇒ the CLI\'s own dry run decides');
  const D = fs.readFileSync(path.join(REPO, 'src/server/rewind-files-door.js'), 'utf8');
  const conf = D.slice(D.indexOf('async function filesConfirmOf('), D.indexOf('async function pressFiles('));
  const iB = conf.indexOf("if (F.beforeSwitch(f.msg, session._fileCheckpointsFacts)) return { ...plain, said: F.spansRestarts(session._fileCheckpointsFacts) ? 'before-chain' : 'before-switch', from: F.filesFrom(session._fileCheckpointsFacts) };"), iJ = conf.indexOf('const j = await judgeOf(session, f, { hosts, stat, dryMs });');
  const press = D.slice(D.indexOf('async function pressFiles('));
  const pB = press.indexOf("if (F.beforeSwitch(f.msg, session._fileCheckpointsFacts)) { const why = F.spansRestarts(session._fileCheckpointsFacts) ? 'before-chain' : 'before-switch'; return { ok: false, reason: why"), pK = press.indexOf('await KD.') , pA = press.indexOf('askCli(');
  ok(iB > 0 && iJ > iB && pB > 0 && (pK < 0 || pK > pB) && (pA < 0 || pA > pB), 'the confirm says before-switch (U1b: or before-chain, by filesFrom) BEFORE its dry run asks the CLI, and the press refuses it BEFORE anything is kept or asked', { iB, iJ, pB, pK, pA });
}

console.log('⑥ THE HUB\'S OWN CHECK of an unmeasured build — the real self-measure over the real store, a stand-in child');
{
  const { EventEmitter } = await import('node:events');
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const SM = require(path.join(REPO, 'src/server/cli-self-measure.js'));
  const { CKPT_VARIANTS } = require(path.join(REPO, 'src/ckpt-switch.js'));
  class Child extends EventEmitter { constructor() { super(); this.stderr = new EventEmitter(); this.exitCode = null; this.killed = false; this.sent = []; } send(m) { this.sent.push(m); } kill() { this.killed = true; } }
  const SHA = 'e'.repeat(64);
  const world = (tag, { smSrc = null } = {}) => {
    const dir = scratchDir('fc-sm-' + tag), base = scratchDir('fc-sm-base-' + tag), empty = path.join(dir, 'none.json');
    fs.writeFileSync(empty, J({ versions: {} }));
    const am = new AccountManager({ dataDir: path.join(dir, 'data'), ckptFixture: empty });
    am.noteCliVersion('2.1.399 (Claude Code)', { path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-399' });
    const forks = [];
    const Mod = smSrc || SM;
    const o = Mod.create({ accounts: () => am, dataDir: path.join(dir, 'sm'), scratchBases: () => [base], forkFn: (file, args, opts) => { const c = new Child(); forks.push({ file, opts, c }); return c; }, log: () => { }, event: () => { } });
    return { am, o, forks, dir };
  };
  // THE ONE ASYNC STEP is the fork (after the scratch sweep): wait for it as a fact, 1 ms a turn, a counted ceiling (2000 turns);
  // everything else (a record's end, the ledger write, the store's view) is synchronous, and a start that should not happen is read
  // off state().ckptRunning, which a start sets at once
  const forked = async (list, n) => { for (let i = 0; i < 2000 && list.length < n; i++) await new Promise((r) => setTimeout(r, 1)); return list.length >= n; };
  const RECORD = (verdict, extra = {}) => ({ type: 'record', record: { results: [{ variant: 'ckpt-off' }, { variant: 'ckpt-on', ckpt: { verdict, findings: [], files: { off: 0, on: 1 } } }], ...extra } });
  const w = world('a');
  await w.o.tick(); await w.o.tick();
  ok(w.forks.length === 0 && w.o.state().ckptRunning === null && w.am.ckptCaps().verdict === null, 'NOTHING is measured by itself: ticks and a start fork no child until a person\'s switch asks');
  const a1 = w.am.askCkptMeasure();
  await forked(w.forks, 1);
  const f = w.forks[0];
  ok(a1 && a1.state === 'checking' && w.forks.length === 1 && J(f.c.sent[0].variants) === J([...CKPT_VARIANTS, 'ckpt-resume']) && J(Object.keys(f.opts.env).sort()) === J(['HOME', 'LANG', 'PATH', 'TMPDIR']) && J(f.opts.execArgv) === '[]',
    'a switch\'s ask forks the probe child ONCE, with the checkpoint pair\'s two variants and the resume (U1b, r6144 (a)) only and the env literal (nothing of the hub\'s own env)', { a1, variants: f && f.c.sent[0] && f.c.sent[0].variants, env: f && Object.keys(f.opts.env) });
  const a2 = w.am.askCkptMeasure();
  ok(a2 && a2.state === 'checking' && w.forks.length === 1, 'a second ask while it runs starts nothing (one run)', a2);
  f.c.emit('message', RECORD('SAME'));
  const caps = w.am.ckptCaps();
  ok(caps.verdict === 'SAME' && caps.from === 'hub' && f.c.killed === true, 'the record\'s verdict is kept and handed to the store: ckptCaps answers SAME from the hub\'s own check of exactly these bytes', caps);
  const a3 = w.am.askCkptMeasure();
  ok(a3 && a3.state === 'measured' && a3.verdict === 'SAME' && w.forks.length === 1 && w.o.state().ckptRunning === null, 'ONCE a build: the next ask (the next conversation) measures nothing again', a3);
  const led = JSON.parse(fs.readFileSync(path.join(w.dir, 'sm', 'cli-self-measure.json'), 'utf8'));
  ok(led.ckpt && led.ckpt['2.1.399'] && led.ckpt['2.1.399'][SHA] && led.ckpt['2.1.399'][SHA].state === 'measured' && led.ckpt['2.1.399'][SHA].verdict === 'SAME' && J(led.binaries) === '{}',
    'the ledger keeps the pair beside the sign-in rows (none written for it)', led.ckpt);
  // a hub restart: a fresh store and check over the same ledger — the verdict reads back, nothing forked
  const am2 = new AccountManager({ dataDir: path.join(w.dir, 'data2'), ckptFixture: path.join(w.dir, 'none.json') });
  am2.noteCliVersion('2.1.399 (Claude Code)', { path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-399' });
  const forks2 = [];
  const o2 = SM.create({ accounts: () => am2, dataDir: path.join(w.dir, 'sm'), scratchBases: () => [scratchDir('fc-sm-base-r')], forkFn: () => { const c = new Child(); forks2.push(c); return c; }, log: () => { }, event: () => { } });
  await o2.tick();
  ok(am2.ckptCaps().verdict === 'SAME' && forks2.length === 0 && o2.state().ckptRunning === null, 'a hub restart reads the kept verdict back — no new measure', am2.ckptCaps());
  o2.stop();
  // a void record is NO verdict; a DIFFERENT one is kept and named
  const v = world('void'); await v.o.tick(); v.am.askCkptMeasure(); await forked(v.forks, 1); v.forks[0].c.emit('message', RECORD('SAME', { void: 'off-loopback' }));
  const vr = v.am.askCkptMeasure();
  ok(v.am.ckptCaps().verdict === null && vr.state === 'cannot-run' && v.forks.length === 1 && v.o.state().ckptRunning === null, 'a record that did not hold its fences (void) is no verdict: cannot-run, no switch, not asked again inside the retry bound', vr);
  const d = world('diff'); await d.o.tick(); d.am.askCkptMeasure(); await forked(d.forks, 1); d.forks[0].c.emit('message', RECORD('DIFFERENT'));
  ok(d.am.ckptCaps().verdict === 'DIFFERENT' && FC.checkpointsPlan({ want: true, filesSwitch: CKPT_SWITCH, mode: 'chat', verdict: d.am.ckptCaps().verdict }).why === 'not-same', 'a pair measured DIFFERENT is kept and named: the plan never sets the variable (not-same)');
  v.o.stop(); d.o.stop(); w.o.stop();
  // RED (computed — a check that measures again whatever it has on record)
  const SMSRC = fs.readFileSync(path.join(REPO, 'src/server/cli-self-measure.js'), 'utf8');
  const X = M.load('src/server/cli-self-measure.js', anchored(SMSRC, "    if (r && r.state === 'measured') return { state: 'measured', verdict: r.verdict, resume:", "    if (false) return { state: 'measured', verdict: r.verdict, resume:", 'ckpt-again'), 'ckpt-again');
  const x = world('red', { smSrc: X }); await x.o.tick(); x.am.askCkptMeasure(); await forked(x.forks, 1); x.forks[0].c.emit('message', RECORD('SAME')); x.am.askCkptMeasure();
  const again = x.o.state().ckptRunning !== null; await forked(x.forks, 2);
  ok(again && x.forks.length === 2, 'RED (computed — a check without its «measured» row): the next conversation measures the same build again — the ONCE leg above tells the two apart', x.forks.length);
  x.o.stop();
  const OR = fs.readFileSync(path.join(REPO, 'src/server/cli-self-measure.js'), 'utf8');
  ok(OR.split('fork(probePath, [], {').length === 2 && OR.split('forkFn(probePath, [], {').length === 2 && OR.split('forkProbe(root, (e) => {').length === 3 && /child\.on\('error', onError\);/.test(OR) && /if \(run\) \{ ckptAsked = true; ckptViewNow\(\); return \{ state: 'queued' \}; \}/.test(OR) && /if \(ckptAsked && !stopped\) \{ ckptAsked = false; askCkpt\(\); \}/.test(OR),
    'ONE fork site for both checks (its env a literal), and one run at a time: a pair asked while the sign-in check runs is queued and starts when it ends');
}


console.log('⑦ THE FOR-YOU REOPEN carries the switch (r5839 (2))');
{
  const RSRC = fs.readFileSync(path.join(REPO, 'src/inbox-reopen.js'), 'utf8');
  const RO = require(path.join(REPO, 'src/inbox-reopen.js'));
  const key = 'claude:0e2e0000-0000-4000-8000-000000000101', entry = { cwd: '/home/u/p' };
  const yes = RO.reopenCreate({ key, entry, cfg: { fileCheckpoints: true } }), none = RO.reopenCreate({ key, entry, cfg: {} }), no = RO.reopenCreate({ key, entry, cfg: { fileCheckpoints: false } });
  ok(yes.ok && yes.data.fileCheckpoints === true && none.ok && none.data.fileCheckpoints === undefined && no.ok && no.data.fileCheckpoints === undefined,
    'a reply from For-you to a stopped conversation whose switch is on builds a create that carries it; a conversation without it (or a stored false) sends nothing', { yes: yes.data && yes.data.fileCheckpoints, none: none.data && none.data.fileCheckpoints, no: no.data && no.data.fileCheckpoints });
  const LINE = "    fileCheckpoints: c.fileCheckpoints === true || undefined,   // B-437e U1 (r5839 (2)): the files switch rides the reopen as it rides a resume\n";
  const X = M.load('src/inbox-reopen.js', anchored(RSRC, LINE, '', 'the reopen\'s files switch'), 'reopen-files');
  const red = X.reopenCreate({ key, entry, cfg: { fileCheckpoints: true } });
  ok(red.ok && red.data.fileCheckpoints === undefined, 'RED CONTROL: a reopen without that line starts the conversation without its switch — the leg above is red on it', red.data && red.data.fileCheckpoints);
}

// ONE red copy of the store for the reds of ⑧ and ⑩ (each red reads only its own effect): the check's notify gone, the refresh
// at a read gone, the prime's memo gone — one compile of a 300 KB module instead of three
const ACC_SRC = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
const ACC_REDS = M.load('src/accounts.js', anchored(anchored(anchored(ACC_SRC,
  '    this._notifyLinks();   // r5839 (3): the open pages learn the check\'s state (the session list carries it)\n', '', 'the check\'s notify'),
  "    if (this._ckptRefresh) { try { this._ckptRefresh(); } catch { } }   // r6024: the check as it stands NOW (in memory; it notifies only when it moved)\n", '', 'the refresh'),
  "if (this._ckptFixtureMemo === undefined) { try { this._ckptFixtureMemo = JSON.parse(txt); } catch { this._ckptFixtureMemo = null; } } return this._ckptFixtureMemo; },", "return null; },", 'the prime\'s memo'), 'ckpt-store-reds');

console.log('⑧ A CHECK THAT ENDED IS SAID (r5839 (3)) — the hub\'s current check rides the row\'s fact; its end notifies the open pages');
{
  const { EventEmitter } = await import('node:events');
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const SM = require(path.join(REPO, 'src/server/cli-self-measure.js'));
  class Child extends EventEmitter { constructor() { super(); this.stderr = new EventEmitter(); this.exitCode = null; this.killed = false; this.sent = []; } send(m) { this.sent.push(m); } kill() { this.killed = true; } }
  const forked = async (list, n) => { for (let i = 0; i < 2000 && list.length < n; i++) await new Promise((r) => setTimeout(r, 1)); return list.length >= n; };
  const turn = () => new Promise((r) => setImmediate(r));
  const SHA = 'd'.repeat(64);
  const RECORD = (verdict, extra = {}) => ({ type: 'record', record: { results: [{ variant: 'ckpt-off' }, { variant: 'ckpt-on', ckpt: { verdict, findings: [], files: { off: 0, on: 1 } } }], ...extra } });
  const world = (tag, { smSrc = null, AM = AccountManager, opts = {} } = {}) => {
    const dir = scratchDir('fc-said-' + tag), base = scratchDir('fc-said-base-' + tag), empty = path.join(dir, 'none.json');
    fs.writeFileSync(empty, J({ versions: {} }));
    let links = 0;
    const am = new AM({ dataDir: path.join(dir, 'data'), ckptFixture: empty, onSessionLinks: () => { links++; } });
    am.noteCliVersion('2.1.401 (Claude Code)', { path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-401' });
    const forks = [];
    const o = (smSrc || SM).create({ accounts: () => am, dataDir: path.join(dir, 'sm'), scratchBases: () => [base], forkFn: () => { const c = new Child(); forks.push({ c }); return c; }, log: () => { }, event: () => { }, statIdentity: async () => null, ...opts });
    return { am, o, forks, links: () => links };
  };
  const row = (over = {}) => ({ _fileCheckpoints: false, _fileCheckpointsFacts: { on: false, at: 1795800000000, why: 'unmeasured', verdict: null, version: '2.1.401' }, host: null, ...over });
  const w = world('a'); await w.o.tick(); await turn();
  const before = FC.liveFactOf(row(), w.am);
  w.am.askCkptMeasure(); await forked(w.forks, 1);
  const during = FC.liveFactOf(row(), w.am);
  const l0 = w.links(); w.forks[0].c.emit('message', RECORD('SAME')); await turn(); await turn();
  const after = FC.liveFactOf(row(), w.am), l1 = w.links();
  ok(before && before.check && before.check.state === 'due' && during.check.state === 'checking' && after.check.state === 'measured' && after.check.verdict === 'SAME' && after.check.cli === '2.1.401' && l1 > l0,
    'the row\'s fact of a start that found its build unmeasured carries the hub\'s CURRENT check (one computation: accounts.ckptCaps): not asked yet ⇒ being checked ⇒ SAME, and the end NOTIFIES the session list (the open pages draw it)', { before: before && before.check, during: during && during.check, after: after && after.check, links: [l0, l1] });
  ok(FC.liveFactOf(row({ host: 'dial-x' }), w.am).check === undefined && FC.liveFactOf(row({ _fileCheckpoints: true, _fileCheckpointsFacts: { on: true, at: 1795800000000, why: null, verdict: 'SAME', version: '2.1.401' } }), w.am).check === undefined,
    'a paired machine\'s start (never this hub\'s build) and a start that is on carry no check');
  w.o.stop();
  const off = world('off', { opts: { enabled: () => false } }); await off.o.tick(); await turn();
  const mac = world('mac', { opts: { platform: 'darwin' } }); await mac.o.tick(); await turn();
  const v = world('void'); await v.o.tick(); v.am.askCkptMeasure(); await forked(v.forks, 1); v.forks[0].c.emit('message', RECORD('SAME', { void: 'off-loopback' })); await turn();
  const sOff = FC.liveFactOf(row(), off.am).check, sMac = FC.liveFactOf(row(), mac.am).check, sVoid = FC.liveFactOf(row(), v.am).check;
  ok(sOff.state === 'setting-off' && sMac.state === 'other-system' && sVoid.state === 'cannot-run' && sVoid.reason === 'void',
    'what is true is said BY NAME when nothing will check this build: the setting off, a hub of another system, a failed run inside its retry bound (its reason)', { sOff, sMac, sVoid });
  off.o.stop(); mac.o.stop(); v.o.stop();
  // RED: a store that does not notify when the check's state moves leaves every open page on the old words
  const q = world('quiet', { AM: ACC_REDS.AccountManager }); await q.o.tick(); await turn(); q.am.askCkptMeasure(); await forked(q.forks, 1);
  const q0 = q.links(); q.forks[0].c.emit('message', RECORD('SAME')); await turn(); await turn();
  ok(q.links() === q0, 'RED CONTROL: a store that keeps the check\'s state without notifying sends the pages nothing at the check\'s end — the leg above is red on it', [q0, q.links()]);
  q.o.stop();
}

console.log('⑨ ONE RUN AT A TIME, BOTH WAYS (r5839 (5)) — the sign-in check and the checkpoint pair never run side by side');
{
  const { EventEmitter } = await import('node:events');
  const SM = require(path.join(REPO, 'src/server/cli-self-measure.js'));
  const { CKPT_VARIANTS } = require(path.join(REPO, 'src/ckpt-switch.js'));
  class Child extends EventEmitter { constructor() { super(); this.stderr = new EventEmitter(); this.exitCode = null; this.killed = false; this.sent = []; } send(m) { this.sent.push(m); } kill() { this.killed = true; } }
  const forked = async (list, n) => { for (let i = 0; i < 2000 && list.length < n; i++) await new Promise((r) => setTimeout(r, 1)); return list.length >= n; };
  const SHA = 'f'.repeat(64);
  const RECORD = (verdict) => ({ type: 'record', record: { results: [{ variant: 'ckpt-off' }, { variant: 'ckpt-on', ckpt: { verdict, findings: [], files: { off: 0, on: 1 } } }] } });
  // the store's side as the sign-in check reads it: a long-lived token member held on an unmeasured build (no fixture names it) — its
  // token turned on by each leg when it means the sign-in check to be due (a tick before it places nothing)
  const stub = () => { const a = { notes: [], oatFileCaps: () => ({ known: true, cli: '2.1.402 (Claude Code)', ok: false, local: false }), cliBinary: () => ({ path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-402' }),
    tokens: false, hasLongLivedTokens: () => a.tokens === true, cliUnmeasuredMembers: () => [{ id: 'm1' }], noteCliMeasured: (x) => a.notes.push(['cli', x]), noteCkptMeasured: (x) => a.notes.push(['ckpt', x]),
    setCkptAsk: (fn) => { a.ask = fn; }, setCliNoteHook: () => { }, oatFileSettled: async () => { }, recheckCli: async () => { } }; return a; };
  const world = (tag, smSrc = null) => {
    const dir = scratchDir('fc-one-' + tag), base = scratchDir('fc-one-base-' + tag), a = stub(), forks = [];
    const o = (smSrc || SM).create({ accounts: () => a, dataDir: path.join(dir, 'sm'), scratchBases: () => [base], forkFn: (file, args, opts) => { const c = new Child(); forks.push({ opts, c }); return c; }, log: () => { }, event: () => { }, statIdentity: async () => null });
    return { a, o, forks };
  };
  const isPair = (f) => !!f && J(f.c.sent[0] && f.c.sent[0].variants) === J([...CKPT_VARIANTS, 'ckpt-resume']);   // U1b: a full run carries the resume with the pair
  const lastCkpt = (a) => { const n = a.notes.filter((x) => x[0] === 'ckpt' && x[1]).pop(); return n ? n[1] : null; };
  const SMSRC = fs.readFileSync(path.join(REPO, 'src/server/cli-self-measure.js'), 'utf8');
  const WAIT = "    if (ckpt) { signInAsked = { attended: !!(attended || (signInAsked && signInAsked.attended)) }; return { state: 'queued' }; }\n";
  const DISTURBED = "      if (me.disturbed) { endCkpt(me, { state: 'cannot-run', reason: { code: 'disturbed', observation: 'another check ran beside this pair — its record is not a verdict' } }); return; }\n";
  const ENDASK = "    askQueuedCkpt();   // B-437e U1: a pair a person's switch asked while this check ran starts now (one run at a time)\n";
  // (a) a pair in flight: a sign-in check that becomes due (the owner's «check again», attended) WAITS, and starts at the pair's end
  const w = world('wait'); await w.o.tick();
  w.a.ask(); await forked(w.forks, 1); w.a.tokens = true;
  const root = path.dirname(w.forks[0].opts.env.HOME);
  const d1 = w.o.decide(w.a.oatFileCaps(), { attended: true });
  ok(isPair(w.forks[0]) && d1.state === 'queued' && w.o.state().running === null && w.forks.length === 1 && fs.existsSync(root),
    'a pair in flight: a sign-in check that becomes due waits (queued) — no second child, the pair\'s folder untouched', { d1, forks: w.forks.length, root: fs.existsSync(root) });
  w.forks[0].c.emit('message', RECORD('SAME')); await forked(w.forks, 2);
  ok(w.forks.length === 2 && !isPair(w.forks[1]) && w.o.state().running !== null && (lastCkpt(w.a) || {}).state === 'measured',
    '…the pair ends with its verdict kept, and the sign-in check that waited starts then', { forks: w.forks.length, ckpt: lastCkpt(w.a) });
  w.o.stop();
  // RED (the wait gone): the sign-in check forks beside the pair; the pair a second check ran beside is NO verdict
  const x = world('nowait', M.load('src/server/cli-self-measure.js', anchored(SMSRC, WAIT, '', 'the sign-in check\'s wait'), 'no-wait'));
  await x.o.tick(); x.a.ask(); await forked(x.forks, 1); x.a.tokens = true;
  const xRoot = path.dirname(x.forks[0].opts.env.HOME);
  x.o.decide(x.a.oatFileCaps(), { attended: true }); await forked(x.forks, 2);
  x.forks[0].c.emit('message', RECORD('SAME'));
  const xn = lastCkpt(x.a);
  ok(x.forks.length === 2 && fs.existsSync(xRoot) && !!xn && xn.state === 'cannot-run' && xn.reason === 'disturbed',
    'RED CONTROL (the wait gone): the sign-in check forks beside the pair — the leg above is red on it; and the record of a pair another check ran beside is NO verdict (cannot-run, «disturbed»), its folder spared by the sweep', { forks: x.forks.length, root: fs.existsSync(xRoot), xn });
  x.o.stop();
  // ONE copy for the last two reds (each reads only its own effect): the wait, the disturbed rule and the end's ask gone
  const YZ = M.load('src/server/cli-self-measure.js', anchored(anchored(anchored(SMSRC, WAIT, '', 'the sign-in check\'s wait'), DISTURBED, '', 'the disturbed rule'), ENDASK, '', 'the run\'s end asks the queued pair'), 'no-wait-kept-dropped');
  const y = world('nowait-kept', YZ);
  await y.o.tick(); y.a.ask(); await forked(y.forks, 1); y.a.tokens = true; y.o.decide(y.a.oatFileCaps(), { attended: true }); await forked(y.forks, 2);
  y.forks[0].c.emit('message', RECORD('SAME'));
  ok((lastCkpt(y.a) || {}).state === 'measured', 'RED CONTROL (the wait and the disturbed rule gone): that pair\'s record is kept as a verdict for those bytes for good — the «disturbed» leg is red on it', lastCkpt(y.a));
  y.o.stop();
  // (b) a sign-in run in flight: a pair asked meanwhile is queued, and starts when that run ends (never dropped)
  const q = world('queued'); await q.o.tick(); q.a.tokens = true;
  q.o.decide(q.a.oatFileCaps(), { attended: true }); await forked(q.forks, 1);
  const qa = q.a.ask();
  ok(!isPair(q.forks[0]) && qa.state === 'queued' && q.forks.length === 1, 'a pair asked while the sign-in check runs is queued', qa);
  // the run's end starts the queued pair at once (startCkpt sets it synchronously): read off state(), then its fork as a fact
  q.forks[0].c.emit('exit', 1, null);
  const started = q.o.state().ckptRunning !== null; await forked(q.forks, 2);
  ok(started && q.forks.length === 2 && isPair(q.forks[1]), '…and starts when that run ends (its child gone, its record kept) — never dropped', { started, forks: q.forks.length });
  q.o.stop();
  const z = world('queued-dropped', YZ);
  await z.o.tick(); z.a.tokens = true; z.o.decide(z.a.oatFileCaps(), { attended: true }); await forked(z.forks, 1); z.a.ask();
  z.forks[0].c.emit('exit', 1, null);
  ok(z.o.state().ckptRunning === null && z.forks.length === 1, 'RED CONTROL: a run\'s end that does not ask the queued pair drops it — the leg above is red on it', z.forks.length);
  z.o.stop();
  ok(SMSRC.includes("if (settleAs) { settle(me, settleAs); if (run !== me) { askQueuedCkpt(); return; } }") && SMSRC.split('askQueuedCkpt();').length === 3,
    'both exits of a run\'s end ask the queued pair (the settle\'s early return too)');
}

console.log('⑩ THE FOLLOW (r6024): «Check again» while a pair runs is said as it is; the check read as it stands NOW; the fixture read off the loop');
{
  const { EventEmitter } = await import('node:events');
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const SM = require(path.join(REPO, 'src/server/cli-self-measure.js'));
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default, JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
  class Child extends EventEmitter { constructor() { super(); this.stderr = new EventEmitter(); this.exitCode = null; this.killed = false; this.sent = []; } send(m) { this.sent.push(m); } kill() { this.killed = true; } }
  const forked = async (list, n) => { for (let i = 0; i < 2000 && list.length < n; i++) await new Promise((r) => setTimeout(r, 1)); return list.length >= n; };
  const turn = () => new Promise((r) => setImmediate(r));
  const SHA = 'c'.repeat(64);
  // (1) REQUIRED — the owner's «Check again» while a checkpoint pair runs: the real check answers `queued`, the row says it, the page maps it
  const stub = () => { const a = { notes: [], tokens: false, oatFileCaps: () => ({ known: true, cli: '2.1.403 (Claude Code)', ok: false, local: false }), cliBinary: () => ({ path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-403' }),
    hasLongLivedTokens: () => a.tokens === true, cliUnmeasuredMembers: () => [{ id: 'm1' }], noteCliMeasured: (x) => a.notes.push(['cli', x]), noteCkptMeasured: (x) => a.notes.push(['ckpt', x]),
    setCkptAsk: (fn) => { a.ask = fn; }, setCkptRefresh: () => { }, primeCkptFixture: async () => null, setCliNoteHook: () => { }, oatFileSettled: async () => { }, recheckCli: async () => { } }; return a; };
  const dir = scratchDir('fc-again'), base = scratchDir('fc-again-base'), a = stub(), forks = [];
  const o = SM.create({ accounts: () => a, dataDir: path.join(dir, 'sm'), scratchBases: () => [base], forkFn: () => { const c = new Child(); forks.push({ c }); return c; }, log: () => { }, event: () => { }, statIdentity: async () => null });
  await o.tick(); a.ask(); await forked(forks, 1); a.tokens = true;
  const ca = await o.checkAgain();
  o.stop();
  const row = FA.ROW_OF['cli-check-again'];
  const q = row && row.checkSaid && row.checkSaid.queued;
  const UTA = fs.readFileSync(path.join(REPO, 'src/lib/user-todos-actions.js'), 'utf8');
  const PICK_LINE = UTA.split('\n').find((l) => l.includes("if (r && r.ok) { showToast(t(r.state === 'pass'")) || '';
  const pickOf = (line) => { const m = line.match(/showToast\(t\((r\.state === 'pass'[\s\S]*?said\.none)\), r\.state === 'off' &&/); return m ? new Function('r', 'said', 'return ' + m[1]) : null; };
  const pick = pickOf(PICK_LINE);
  ok(ca && ca.state === 'queued' && forks.length === 1 && typeof q === 'string' && !!ZH[q] && !!JA[q] && !!pick && pick({ state: 'queued' }, row.checkSaid) === q && pick({ state: 'checking' }, row.checkSaid) === row.checkSaid.started,
    '«Check again» while a checkpoint pair runs: the real check answers `queued` (no second child), the row says it — «' + q + '» — in zh and ja, and the page\'s own toast line picks it (never «Nothing to check»)', { ca, q, picked: pick && pick({ state: 'queued' }, row.checkSaid) });
  const pickOld = pickOf(anchored(PICK_LINE, "r.state === 'queued' && said.queued ? said.queued : ", '', 'the queued word'));
  ok(!!pickOld && pickOld({ state: 'queued' }, row.checkSaid) === row.checkSaid.none, 'RED CONTROL: the toast line without the queued word says «' + row.checkSaid.none + '» while the check is queued — the leg above is red on it', pickOld && pickOld({ state: 'queued' }, row.checkSaid));
  // (3) the check as it stands NOW: a setting turned on shows at the next read, no tick to wait for
  const worldN = (tag, AM, enabled) => {
    const d = scratchDir('fc-now-' + tag), b = scratchDir('fc-now-base-' + tag), empty = path.join(d, 'none.json');
    fs.writeFileSync(empty, J({ versions: {} }));
    const am = new AM({ dataDir: path.join(d, 'data'), ckptFixture: empty });
    am.noteCliVersion('2.1.404 (Claude Code)', { path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-404' });
    const sm = SM.create({ accounts: () => am, dataDir: path.join(d, 'sm'), scratchBases: () => [b], forkFn: () => new Child(), log: () => { }, event: () => { }, statIdentity: async () => null, enabled });
    return { am, sm };
  };
  const rowU = { _fileCheckpoints: false, _fileCheckpointsFacts: { on: false, at: 1795800000000, why: 'unmeasured', verdict: null, version: '2.1.404' }, host: null };
  let on = false;
  const n1 = worldN('flip', AccountManager, () => on); await n1.sm.tick(); await turn();
  const before = FC.liveFactOf(rowU, n1.am).check.state; on = true;
  const after = FC.liveFactOf(rowU, n1.am).check.state;
  ok(before === 'setting-off' && after === 'due', 'the setting turned on is read at once: the row\'s check moves from «setting off» to «not checked yet» at the next list frame, no 60 s tick to wait for', { before, after });
  n1.sm.stop();
  let on2 = false;
  const n2 = worldN('flip-red', ACC_REDS.AccountManager, () => on2); await n2.sm.tick(); await turn();
  on2 = true;
  ok(FC.liveFactOf(rowU, n2.am).check.state === 'setting-off', 'RED CONTROL: a store that reads its stored view without the refresh keeps saying «the setting is off» after it was turned on — the leg above is red on it');
  n2.sm.stop();
  // (2) the fixture read OFF the loop at boot: the first ckptCaps after the prime reads no file
  const FX = path.join(REPO, 'scripts/fixtures/claude-checkpoint-switch.json');
  const fsm = require('fs'), real = fsm.readFileSync;
  const firstRead = async (AM, tag) => {
    const am = new AM({ dataDir: path.join(scratchDir('fc-prime-' + tag), 'data'), ckptFixture: FX });
    await am.primeCkptFixture();
    let n = 0;
    fsm.readFileSync = function (p, ...rest) { if (String(p) === FX) n++; return real.call(this, p, ...rest); };
    try { am.noteCliVersion('2.1.322 (Claude Code)', { path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-322' }); const c = am.ckptCaps(); return { n, c }; } finally { fsm.readFileSync = real; }
  };
  const p1 = await firstRead(AccountManager, 'a');
  ok(p1.n === 0 && p1.c.verdict === 'SAME' && p1.c.from === 'fixture', 'the checkpoint fixture is read off the loop once, early: the first ckptCaps reads no file, and the shipped 2.1.322 SAME stands', p1);
  const p2 = await firstRead(ACC_REDS.AccountManager, 'b');
  ok(p2.n === 1, 'RED CONTROL: a prime that keeps nothing leaves the first ckptCaps its synchronous read (inside whatever asked it — a broadcast) — the leg above is red on it', p2.n);
  const SMS = fs.readFileSync(path.join(REPO, 'src/server/cli-self-measure.js'), 'utf8');
  ok(SMS.includes("if (typeof a.setCkptRefresh === 'function') a.setCkptRefresh(() => ckptViewNow()); if (typeof a.primeCkptFixture === 'function') a.primeCkptFixture().catch(() => { }); return true; };"),
    'the check hands the store its refresh and primes the fixture as soon as it finds the store (its hook, at boot)');
}

console.log('⑪ U1b (r6144 (a)): the hub\'s own check measures the resume WITH the pair; a pair measured before U1b gets its resume ALONE');
{
  const { EventEmitter } = await import('node:events');
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const SM = require(path.join(REPO, 'src/server/cli-self-measure.js'));
  const { CKPT_VARIANTS } = require(path.join(REPO, 'src/ckpt-switch.js'));
  class Child extends EventEmitter { constructor() { super(); this.stderr = new EventEmitter(); this.exitCode = null; this.killed = false; this.sent = []; } send(m) { this.sent.push(m); } kill() { this.killed = true; } }
  const forked = async (list, n) => { for (let i = 0; i < 2000 && list.length < n; i++) await new Promise((r) => setTimeout(r, 1)); return list.length >= n; };
  const SHA = '9'.repeat(64);
  const REC = (verdict, resume) => ({ type: 'record', record: { results: [{ variant: 'ckpt-off' }, { variant: 'ckpt-on', ckpt: { verdict, findings: [], files: { off: 0, on: 1 } } }, ...(resume ? [resume] : [])] } });
  const RES = (verdict, extra = {}) => ({ variant: 'ckpt-resume', resume: { verdict, findings: [] }, ...extra });
  const world = (dir, { Mod = SM, fixture = null } = {}) => {
    const base = scratchDir(path.basename(dir) + '-base'), fx = fixture || path.join(dir, 'none.json');
    if (!fixture) fs.writeFileSync(fx, J({ versions: {} }));
    const am = new AccountManager({ dataDir: path.join(dir, 'data'), ckptFixture: fx });
    am.noteCliVersion('2.1.405 (Claude Code)', { path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-405' });
    const forks = [];
    const o = Mod.create({ accounts: () => am, dataDir: path.join(dir, 'sm'), scratchBases: () => [base], forkFn: () => { const c = new Child(); forks.push({ c }); return c; }, log: () => { }, event: () => { }, statIdentity: async () => null });
    return { am, o, forks, row: () => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'sm', 'cli-self-measure.json'), 'utf8')).ckpt['2.1.405'][SHA]; } catch { return null; } } };
  };
  // (a) a fresh build: the pair AND the resume in one run; the verdict reaches the store
  const d1 = scratchDir('fc-u1b-a'), a = world(d1); await a.o.tick();
  a.am.askCkptMeasure(); await forked(a.forks, 1);
  const sentA = a.forks[0] && a.forks[0].c.sent[0];
  a.forks[0].c.emit('message', REC('SAME', RES('RESUME-KEEPS')));
  const capsA = a.am.ckptCaps();
  ok(!!sentA && J(sentA.variants) === J([...CKPT_VARIANTS, 'ckpt-resume']) && capsA.verdict === 'SAME' && capsA.resume === 'RESUME-KEEPS' && a.row().resume === 'RESUME-KEEPS',
    '⑪ a fresh build on a person\'s switch: ONE run carries the pair and the resume; RESUME-KEEPS is kept in its row and read by the store (ckptCaps.resume)', { variants: sentA && sentA.variants, caps: capsA });
  a.o.stop();
  // (b) a resume run that was void measured nothing: the pair's SAME stands, its resume reads as today (null)
  const d2 = scratchDir('fc-u1b-b'), b = world(d2); await b.o.tick();
  b.am.askCkptMeasure(); await forked(b.forks, 1);
  b.forks[0].c.emit('message', REC('SAME', RES('RESUME-KEEPS', { void: 'door' })));
  ok(b.am.ckptCaps().verdict === 'SAME' && b.am.ckptCaps().resume === null && b.row().resume === 'INCOMPLETE',
    '⑪ a void resume run is no measurement: the pair\'s SAME stands, the resume reads as today (null) — nothing says RESUME-KEEPS without a measured record', b.row());
  b.o.stop();
  // (c) a NEW LIFE over (b)'s ledger: the SAME row without a measured resume is due its resume ALONE; a run that fails keeps the pair
  const life = (Mod) => { const o = world(d2, { Mod }); return o; };
  const c = life(SM); await c.o.tick();
  const askC = c.am.askCkptMeasure(); await forked(c.forks, 1);
  const sentC = c.forks[0] && c.forks[0].c.sent[0];
  c.forks[0].c.emit('exit', 1, null);
  ok(askC && askC.state === 'measured' && !!sentC && J(sentC.variants) === J(['ckpt-resume']) && c.row().state === 'measured' && c.row().verdict === 'SAME' && c.row().resume === 'INCOMPLETE' && c.am.ckptCaps().verdict === 'SAME',
    '⑪ a new life: the SAME row whose resume is unmeasured gets the resume ALONE (variants: ckpt-resume), and that run failing keeps the measured pair — never cannot-run', { variants: sentC && sentC.variants, row: c.row() });
  c.o.stop();
  const SMSRC = fs.readFileSync(path.join(REPO, 'src/server/cli-self-measure.js'), 'utf8');
  const NOGUARD = M.load('src/server/cli-self-measure.js', anchored(SMSRC, "    if (me.resumeOnly && rec.state !== 'measured') rec = { ...(ckptRecOf(me.cli, me.sha) || {}), state: 'measured', resume: 'INCOMPLETE', resumeAt: now() };\n", '', 'the resume-only guard'), 'u1b-no-guard');
  const d3 = scratchDir('fc-u1b-red');
  fs.mkdirSync(path.join(d3, 'sm'), { recursive: true });
  fs.writeFileSync(path.join(d3, 'sm', 'cli-self-measure.json'), J({ schema: 1, binaries: {}, ckpt: { '2.1.405': { [SHA]: { cli: '2.1.405', sha256: SHA, state: 'measured', verdict: 'SAME', probe: 2, startedAt: 1, endedAt: 2 } } } }));
  const x = world(d3, { Mod: NOGUARD }); await x.o.tick(); x.am.askCkptMeasure(); await forked(x.forks, 1); x.forks[0].c.emit('exit', 1, null);
  ok(x.row() && x.row().state === 'cannot-run' && x.am.ckptCaps().verdict === null, 'RED CONTROL: without the guard a failed resume-only run turns a measured SAME build cannot-run — the switch stops working on it (the leg above is red on it)', x.row());
  x.o.stop();
  // (d) a row measured BEFORE U1b (no resume at all) gets its resume alone, and a refusal is kept: RESUME-LOSES
  const d4 = scratchDir('fc-u1b-d');
  fs.mkdirSync(path.join(d4, 'sm'), { recursive: true });
  fs.writeFileSync(path.join(d4, 'sm', 'cli-self-measure.json'), J({ schema: 1, binaries: {}, ckpt: { '2.1.405': { [SHA]: { cli: '2.1.405', sha256: SHA, state: 'measured', verdict: 'SAME', probe: 2, startedAt: 1, endedAt: 2 } } } }));
  const e = world(d4); await e.o.tick(); e.am.askCkptMeasure(); await forked(e.forks, 1);
  e.forks[0].c.emit('message', { type: 'record', record: { results: [RES('RESUME-LOSES')] } });
  ok(J(e.forks[0].c.sent[0].variants) === J(['ckpt-resume']) && e.row().verdict === 'SAME' && e.row().resume === 'RESUME-LOSES' && e.am.ckptCaps().resume === 'RESUME-LOSES',
    '⑪ a row measured before U1b gets its resume alone; the CLI\'s refusal is kept (RESUME-LOSES) beside the pair\'s SAME', e.row());
  e.o.stop();
  // (e) the shipped road: a fixture record's resume is the store's for exactly that version; a record without one says nothing
  const fxDir = scratchDir('fc-u1b-fx'), fxKeeps = path.join(fxDir, 'keeps.json'), fxPair = path.join(fxDir, 'pair.json');
  fs.writeFileSync(fxKeeps, J({ versions: { '2.1.405': { cliVersion: '2.1.405', verdict: 'SAME', resume: 'RESUME-KEEPS' } } }));
  fs.writeFileSync(fxPair, J({ versions: { '2.1.405': { cliVersion: '2.1.405', verdict: 'SAME' } } }));
  const amK = new AccountManager({ dataDir: path.join(fxDir, 'k'), ckptFixture: fxKeeps }), amP = new AccountManager({ dataDir: path.join(fxDir, 'p'), ckptFixture: fxPair });
  for (const am of [amK, amP]) am.noteCliVersion('2.1.405 (Claude Code)', { path: '/opt/claude', cmd: '/opt/claude', sha256: SHA, identity: 'i-405' });
  ok(amK.ckptCaps().resume === 'RESUME-KEEPS' && amK.ckptCaps().from === 'fixture' && amP.ckptCaps().resume === null && amP.ckptCaps().verdict === 'SAME',
    '⑪ the shipped fixture: a record\'s resume is the store\'s for that version; a pair-only record reads no resume (today\'s words)', { k: amK.ckptCaps(), p: amP.ckptCaps() });
}

console.log('⑫ U1b THE CHAIN (r6144 / r6148): the store a conversation, its laws, its notes, the door\'s one judge');
{
  const CH = require(path.join(REPO, 'src/server/file-checkpoint-chains.js'));
  const LC = require(path.join(REPO, 'src/claude-lock-capture.js'));
  const T0 = 1795900000000;
  // (a) the chain's rule, PURE
  const n1 = CH.nextChain(null, { on: true, at: T0, keeps: true }), n2 = CH.nextChain(n1, { on: true, at: T0 + 10, keeps: true });
  const n3 = CH.nextChain(n2, { on: false, at: T0 + 20, keeps: true }), n4 = CH.nextChain(n3, { on: true, at: T0 + 30, keeps: true });
  const n5 = CH.nextChain(n2, { on: true, at: T0 + 40, keeps: false });
  ok(n1.firstAt === T0 && n2.firstAt === T0 && n3.firstAt === null && n3.lastOn === false && n4.firstAt === T0 + 30 && n5.firstAt === T0 + 40 && n5.keeps === false,
    '⑫ the chain continues ONLY while every start ran with copies on a build measured RESUME-KEEPS: a start without copies ends it, a start on a build not measured KEEPS starts it again at itself', { n1, n2, n3, n4, n5 });
  // (b) the store's laws: a stand-in writer records each write; the read is the store's own (a stand-in readFile)
  const writerOf = () => { const w = { writes: [], dirty: (file, o) => { w.writes.push({ file, o }); } }; return w; };
  const storeOf = (readFile) => { const writer = writerOf(); const st = CH.create({ dataDir: scratchDir('fc-chain'), writer, readFile, log: () => { } }); return { st, writer }; };
  const ENOENT = Object.assign(new Error('no file'), { code: 'ENOENT' }), EIO = Object.assign(new Error('io'), { code: 'EIO' });
  const K = 'claude:0e2e0000-0000-4000-8000-000000000201', K2 = 'claude:0e2e0000-0000-4000-8000-000000000202';
  const miss = storeOf(async () => { throw ENOENT; });
  const early = miss.st.noteStart({ key: K, on: true, at: T0, keeps: true });   // before the read answered: kept pending, no chain now
  await miss.st.read;
  const afterRead = miss.writer.writes.length, s1 = miss.st.state();
  const c2 = miss.st.noteStart({ key: K, on: true, at: T0 + 10, keeps: true }), again = miss.st.noteStart({ key: K, on: true, at: T0 + 10, keeps: true });
  const doc = JSON.parse(miss.writer.writes[miss.writer.writes.length - 1].o.produce());
  ok(early === null && afterRead === 1 && s1.read === true && s1.size === 1 && !!c2 && c2.firstAt === T0 && !!again && again.firstAt === T0 && miss.writer.writes.length === 2
    && miss.writer.writes[0].o.name === CH.STORE_NAME && miss.writer.writes[0].o.mode === 0o600 && doc.v === 1 && doc.chains[K].firstAt === T0,
    '⑫ missing ⇒ empty and writable: a start noted before the read is applied on top of it (no chain for that start itself); the next start continues it; the same run noted again writes nothing; each write is the store writer\'s (its name, 0600)', { early, writes: miss.writer.writes.length, doc });
  const torn = storeOf(async () => '{"v":1,"chains":'), bad = storeOf(async () => { throw EIO; });
  torn.st.noteStart({ key: K, on: true, at: T0, keeps: true }); bad.st.noteStart({ key: K, on: true, at: T0, keeps: true });
  await torn.st.read; await bad.st.read;
  const tNow = torn.st.noteStart({ key: K, on: true, at: T0 + 10, keeps: true }), bNow = bad.st.noteStart({ key: K, on: true, at: T0 + 10, keeps: true });
  ok(tNow === null && bNow === null && torn.writer.writes.length === 0 && bad.writer.writes.length === 0 && !!torn.st.state().held && !!bad.st.state().held,
    '⑫ r6148 (1)(2): a TORN store and one that did not read each read as NO chain, and NOTHING is written over them — not the pending start, not a later one', { torn: torn.st.state(), bad: bad.st.state() });
  const STORE_SRC = fs.readFileSync(path.join(REPO, 'src/server/file-checkpoint-chains.js'), 'utf8');
  const OVER = M.load('src/server/file-checkpoint-chains.js', anchored(STORE_SRC, '    held = a.why || a.state; pending = [];\n', '    chains = new Map(); held = null;\n', 'a torn store read as empty'), 'chains-over');
  const ow = writerOf(), os2 = OVER.create({ dataDir: scratchDir('fc-chain-red'), writer: ow, readFile: async () => '{"v":1,"chains":', log: () => { } });
  await os2.read; os2.noteStart({ key: K, on: true, at: T0 + 10, keeps: true });
  ok(ow.writes.length === 1, 'RED CONTROL: a store that reads a torn file as empty writes over it at the next start — the leg above is red on it', ow.writes.length);
  const shaped = storeOf(async () => JSON.stringify({ v: 1, chains: { [K]: { firstAt: T0, lastAt: T0 + 5, lastOn: true, keeps: true }, [K2]: { firstAt: 'x', lastAt: 1 } } }));
  await shaped.st.read;
  const sK = shaped.st.noteStart({ key: K, on: true, at: T0 + 10, keeps: true }), sK2 = shaped.st.noteStart({ key: K2, on: true, at: T0 + 10, keeps: true });
  ok(!!sK && sK.firstAt === T0 && !!sK2 && sK2.firstAt === T0 + 10 && sK2.cut === false,
    '⑫ a read record continues its chain; a record of another shape is NO chain (its next start begins one at itself) — never a wider span than a read record proves', { sK, sK2 });
  const many = storeOf(async () => { throw ENOENT; }); await many.st.read;
  for (let i = 0; i < CH.CONV_MAX + 3; i++) many.st.noteStart({ key: `claude:0e2e0000-0000-4000-8000-${String(i).padStart(12, '0')}`, on: true, at: T0 + i, keeps: true });
  const before = many.st.state().size, kept = Object.keys(JSON.parse(many.writer.writes[many.writer.writes.length - 1].o.produce()).chains).length;
  ok(before === CH.CONV_MAX + 3 && kept === CH.CONV_MAX && many.st.state().size === CH.CONV_MAX, '⑫ r6148 (2): the store is pruned only INSIDE one of its own writes (the newest kept), never at a start or on a timer', { before, kept });
  // (c) the door's ONE judge of the span (src/rewind-files.js filesFrom): the chain only on a build measured RESUME-KEEPS
  const fK = { on: true, at: T0 + 100, firstAt: T0, resume: 'RESUME-KEEPS' }, fU1 = { on: true, at: T0 + 100, firstAt: T0, resume: null }, fL = { on: true, at: T0 + 100, firstAt: T0, resume: 'RESUME-LOSES' };
  ok(RF.filesFrom(fK) === T0 && RF.spansRestarts(fK) && RF.filesFrom(fU1) === T0 + 100 && !RF.spansRestarts(fU1) && RF.filesFrom(fL) === T0 + 100
    && !RF.beforeSwitch({ ts: T0 + 50 }, fK) && RF.beforeSwitch({ ts: T0 - 1 }, fK) && RF.beforeSwitch({ ts: T0 + 50 }, fU1) && RF.FILES_REFUSALS['before-chain'] === 'cannot',
    '⑫ the door\'s one judge: a message from an earlier run inside the chain may have its files put back only on a build measured RESUME-KEEPS; every other build judges by this run\'s start, as U1 (r6144 (e))');
  const DOOR = fs.readFileSync(path.join(REPO, 'src/server/rewind-files-door.js'), 'utf8');
  ok(DOOR.includes("said: F.spansRestarts(session._fileCheckpointsFacts) ? 'before-chain' : 'before-switch', from: F.filesFrom(session._fileCheckpointsFacts) }")
    && DOOR.includes("const why = F.spansRestarts(session._fileCheckpointsFacts) ? 'before-chain' : 'before-switch'; return { ok: false, reason: why, cls: F.FILES_REFUSALS[why], from: F.filesFrom(session._fileCheckpointsFacts) }; }"),
    '⑫ the draw and the PRESS both judge by filesFrom (the press judges again: r6144 (c)) and name the span they judged');
  // (d) a NEW conversation's first start opens its chain when its id is adopted; a hub restart's re-adopt is the same run
  const NW = writerOf();
  const inst = CH.install({ dataDir: scratchDir('fc-chain-installed'), writer: NW, readFile: async () => { throw ENOENT; }, log: () => { } });
  try {
    await inst.read;
    const sess = { backend: 'claude', host: null, _fileCheckpointsFacts: { on: true, at: T0 + 200, resume: 'RESUME-KEEPS' } };
    LC.adoptCapturedId(sess, '0e2e0000-0000-4000-8000-000000000301');
    LC.adoptCapturedId(sess, '0e2e0000-0000-4000-8000-000000000301');
    ok(CH.has('claude:0e2e0000-0000-4000-8000-000000000301') && NW.writes.length === 1, '⑫ a NEW conversation\'s id adopted: its first start opens its chain (one write); the same run adopted again writes nothing', NW.writes.length);
  } finally { CH.install(null); }
  // (e) the facts keep the chain's first start and the start's build verdict across a hub restart; a malformed one is none
  const fm = FC.factsFromMeta({ on: true, at: T0 + 100, why: null, verdict: 'SAME', version: '2.1.401', resume: 'RESUME-KEEPS', firstAt: T0, cut: false });
  const wide = FC.factsFromMeta({ on: true, at: T0 + 100, why: null, resume: 'RESUME-KEEPS', firstAt: T0 + 500 }), odd = FC.factsFromMeta({ on: true, at: T0 + 100, resume: 'MAYBE', firstAt: 'x' });
  ok(fm.firstAt === T0 && fm.resume === 'RESUME-KEEPS' && wide.firstAt === null && odd.resume === null && odd.firstAt === null,
    '⑫ the meta keeps the chain\'s first start and the build\'s resume verdict; a first start after this start, or a verdict of no known word, is none (never a wider span)', { fm, wide, odd });
}

report();
