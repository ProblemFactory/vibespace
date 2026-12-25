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
import { buffersOf } from './lib/hub-data.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold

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
  const SOCK = scratchDir('fc-sock'), BUF = buffersOf('fc-hub'), CWD = scratchDir('fc-cwd'), DIAL = scratchDir('fc-dial');
  const wsCreate = require(path.join(REPO, 'src/ws-create.js'));
  // a paired machine on the dial road, as test-session-spawn-line drives it: the device's hello, the bridge, the agent's folder
  const HOST = { id: 'dial-fc1', name: 'fc one', deviceId: 'fc1', transport: 'dial' };
  const helloDm = { helloInfo: () => ({ nicePath: '/usr/bin/nice', platform: 'linux' }) };
  async function createWith({ mode = 'chat', backend = 'claude', want, verdict = 'SAME', hostId = null, pipe = false, mod = wsCreate, resume = null, extra = {}, from = undefined, sha = 'a'.repeat(64) }) {
    const active = new Map(), noop = () => undefined, spawned = [], sent = [], asked = [], capsAsked = [], pipes = [], metas = [];
    const accounts = { _state: { accounts: [], defaultAccountId: null }, resolveForSpawn: () => null, get: () => null, poolMembership: () => [], poolCurrent: () => null,
      ckptCaps: () => { capsAsked.push(1); return { cli: '2.1.322', verdict, from: from !== undefined ? from : (verdict ? 'fixture' : null), resume, sha256: sha }; }, askCkptMeasure: () => { asked.push(1); } };   // the store's two methods, in its answers' shape
    const hosts = hostId
      ? new Proxy({ get: (hid) => (hid === HOST.id ? HOST : null), connectedDevice: () => helloDm, findKeeperFor: async () => null }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined)) })
      : pipe ? { device: async () => ({ openPipeSession: async (spec) => { pipes.push(spec); return { pid: noProcessPid(4343), write() { }, kill() { } }; } }) } : null;
    const ctx = new Proxy({
      activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: registry(), hosts, accounts, os, fs, path, writeSessionMeta: (sock, m) => { metas.push(m); },
      execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: W('pty-wrapper.js'), CHAT_WRAPPER: W('chat-wrapper.js'),
      NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: EXE, EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
      cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
      serverSetting: (k) => (pipe && k === 'agentd.localPipeSessions' ? true : undefined), harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
      integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null, serverNotice: () => 1,
      pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4242), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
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
    " data._ckptFacts = { ...f0, firstAt: Number(ch.firstAt), chainOf: data.resumeId };", ' { }', 'U1b: the chain\'s facts line'), 'ws-create-reds');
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
  // U1b (r6144 / r6148 / r6228): a RESUMED conversation notes this start in its chain — an installed stand-in store holds its earlier start
  const CHM = require(path.join(REPO, 'src/server/file-checkpoint-chains.js'));
  const RID = '0e2e0000-0000-4000-8000-000000000401', KR = `claude:${RID}`, T1 = Date.now() - 3600e3;
  const chW = { writes: [], dirty: (f, o) => { chW.writes.push(o); } };
  const BUILD = `2.1.322@${'a'.repeat(64)}`;   // r6294 (2): the build is its bytes — the version and the binary's sha256
  const KEEP_REC = { firstAt: T1, lastAt: T1 + 60e3, lastOn: true, keeps: true, build: BUILD };
  const chainStore = (rec = KEEP_REC) => { chW.writes.length = 0; return CHM.install({ dataDir: scratchDir('fc-chain-create'), writer: chW, readFile: async () => J({ v: 1, chains: { [KR]: rec } }), log: () => { } }); };
  const lastRec = () => { const w = chW.writes[chW.writes.length - 1]; return w ? (JSON.parse(w.produce()).chains[KR] || null) : null; };
  const RES = { resume: true, resumeId: RID };
  const GUARD = "          if (data.resume && data.resumeId && !data.fork && FC.filesSwitchOf(backend, { filesRoad: !!rewindFilesRoad(backend) })) {\n";
  const redOf = (from, to, why, tag) => M.load('src/ws-create.js', anchored(SRCW, from, to, why), tag);
  try {
    await chainStore().read;
    const rk = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: RES });
    ok(rk.spawns >= 1 && !!rk.session && rk.carried && rk.session._fileCheckpointsFacts.firstAt === T1 && rk.session._fileCheckpointsFacts.resume === 'RESUME-KEEPS' && rk.session._fileCheckpointsFacts.chainOf === RID,
      'U1b: a RESUMED conversation on a build measured RESUME-KEEPS (its chain\'s own build): its start continues the chain — the session\'s facts keep the chain\'s first start and the conversation it was noted for', { facts: rk.session && rk.session._fileCheckpointsFacts, errors: rk.errors });
    await chainStore().read;
    const ru = await createWith({ want: true, resume: null, extra: RES });
    const ruRec = lastRec();
    ok(ru.spawns >= 1 && !!ru.session && ru.session._fileCheckpointsFacts.firstAt === undefined && ru.session._fileCheckpointsFacts.resume === null && !!ruRec && ruRec.firstAt === ru.session._fileCheckpointsFacts.at && ruRec.keeps === false,
      'U1b: the same resume on a build NOT measured RESUME-KEEPS: no first start kept — its facts are U1\'s byte for byte (r6144 (e)) — and the store\'s record begins again at this start (keeps false)', { facts: ru.session && ru.session._fileCheckpointsFacts, rec: ruRec });
    await chainStore().read;
    const rr = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: RES, mod: NOC });
    ok(rr.spawns >= 1 && !!rr.session && rr.session._fileCheckpointsFacts.firstAt === undefined, 'RED CONTROL: a create without the chain\'s facts line keeps no first start on a KEEPS build — the first U1b leg is red on it', rr.session && rr.session._fileCheckpointsFacts);
    // r6228 (b): A CHANGE OF BUILD ends the chain — each build was measured only against itself
    await chainStore({ ...KEEP_REC, build: '2.1.300' }).read;
    const rb = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: RES });
    const rbRec = lastRec();
    ok(!!rb.session && rb.session._fileCheckpointsFacts.firstAt === undefined && rb.session._fileCheckpointsFacts.cut === true && !!rbRec && rbRec.build === BUILD && rbRec.firstAt === rb.session._fileCheckpointsFacts.at,
      'U1b r6228 (b): a resume on ANOTHER build (both read RESUME-KEEPS) does not continue the chain: it begins again at this start, said as cut', { facts: rb.session && rb.session._fileCheckpointsFacts, rec: rbRec });
    // r6294 (2): ONE BUILD MEANS THE BYTES — the same version text, another binary (another sha256): the chain begins again
    await chainStore({ ...KEEP_REC, build: `2.1.322@${'b'.repeat(64)}` }).read;
    const rv = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: RES });
    ok(!!rv.session && rv.session._fileCheckpointsFacts.firstAt === undefined && rv.session._fileCheckpointsFacts.cut === true && rv.session._fileCheckpointsFacts.build === BUILD,
      'U1b r6294 (2): a resume on the SAME version text but another binary (another sha256) does not continue the chain — one build is its bytes, keyed as the hub\'s own row is: it begins again, said as cut', rv.session && rv.session._fileCheckpointsFacts);
    await chainStore({ ...KEEP_REC, build: '2.1.322' }).read;
    const rvX = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: RES, mod: redOf("build: ckptCaps && ckptCaps.cli && ckptCaps.sha256 ? `${ckptCaps.cli}@${ckptCaps.sha256}` : null })", "build: ckptCaps && ckptCaps.cli ? ckptCaps.cli : null })", 'a build keyed by its version text alone', 'fc-red-bytes') });
    ok(!!rvX.session && rvX.session._fileCheckpointsFacts.firstAt === T1, 'RED CONTROL: a build keyed by its version text alone continues one chain across two binaries of that version — the leg above is red on it', rvX.session && rvX.session._fileCheckpointsFacts);
    // M2 (1) + r6228 (a): a resume with the switch OFF of a conversation with a chain notes a start without copies — the gap ENDS it
    await chainStore().read;
    const ro = await createWith({ want: false, extra: RES });
    const roRec = lastRec();
    ok(!!ro.session && !!roRec && roRec.lastOn === false && roRec.firstAt === null, 'U1b M2 (1): a resume with the switch OFF of a conversation with a chain notes a start without copies — the chain ENDS (the gap is recorded)', roRec);
    await chainStore().read;
    const roX = await createWith({ want: false, extra: RES, mod: redOf("            if (ckptWant || CH.has(key) || !CH.isRead()) {\n", "            if (ckptWant || !CH.isRead()) {\n", 'the note of a resume with the switch off', 'fc-red-off') });
    ok(!!roX.session && chW.writes.length === 0, 'RED CONTROL: a create that notes only a switched-on start leaves that gap unrecorded — the leg above is red on it', chW.writes.length);
    // r6228 (a): the same OFF resume while the store's boot read is still out is QUEUED, and ends the chain once the read answers
    let answer = null; const slow = new Promise((r) => { answer = r; });
    chW.writes.length = 0;
    const inst = CHM.install({ dataDir: scratchDir('fc-chain-slow'), writer: chW, readFile: () => slow, log: () => { } });
    const rq = await createWith({ want: false, extra: RES });
    const pend = inst.state().pending;
    answer(J({ v: 1, chains: { [KR]: KEEP_REC } })); await inst.read;
    const rqRec = lastRec();
    ok(!!rq.session && pend === 1 && !!rqRec && rqRec.lastOn === false, 'U1b r6228 (a): a resume with the switch off while the boot read is still out is queued like a switch-on start, and ends the chain when the read answers', { pend, rec: rqRec });
    let answer2 = null; const slow2 = new Promise((r) => { answer2 = r; });
    const inst2 = CHM.install({ dataDir: scratchDir('fc-chain-slow2'), writer: chW, readFile: () => slow2, log: () => { } });
    await createWith({ want: false, extra: RES, mod: redOf("            if (ckptWant || CH.has(key) || !CH.isRead()) {\n", "            if (ckptWant || CH.has(key)) {\n", 'the queue before the read', 'fc-red-queue') });   // stale-pins: kept — the red restores the lined tip's form
    const pend2 = inst2.state().pending; answer2(J({ v: 1, chains: {} })); await inst2.read;
    ok(pend2 === 0, 'RED CONTROL: a create that does not queue an off start before the read loses that gap — the leg above is red on it', pend2);
    // M2 (2): a FORK carries its PARENT's id in resumeId — it never continues the parent's chain
    await chainStore().read;
    const rf = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: { ...RES, fork: true } });
    ok(!!rf.session && !!rf.session._fileCheckpointsFacts && rf.session._fileCheckpointsFacts.firstAt === undefined && chW.writes.length === 0, 'U1b M2 (2): a FORK (its resumeId is its PARENT\'s) never continues the parent\'s chain and writes nothing for the parent', { facts: rf.session && rf.session._fileCheckpointsFacts, writes: chW.writes.length, errors: rf.errors });
    await chainStore().read;
    const rfX = await createWith({ want: true, resume: 'RESUME-KEEPS', extra: { ...RES, fork: true }, mod: redOf(GUARD, GUARD.replace('!data.fork && ', ''), 'the fork clause', 'fc-red-fork') });
    ok(!!rfX.session && !!rfX.session._fileCheckpointsFacts && rfX.session._fileCheckpointsFacts.firstAt === T1, 'RED CONTROL: without the fork clause the fork continues its parent\'s chain (its first start: the parent\'s) — the leg above is red on it', rfX.session && rfX.session._fileCheckpointsFacts);
    // M2 (3) + r6228 (a): a resume on a PAIRED machine (never this hub's copies) ends the chain
    await chainStore().read;
    const rh = await createWith({ want: true, resume: 'RESUME-KEEPS', hostId: HOST.id, extra: RES });
    const rhRec = lastRec();
    ok(!!rh.session && !!rhRec && rhRec.lastOn === false && rhRec.firstAt === null, 'U1b M2 (3): a resume on a PAIRED machine notes a start without copies — the chain ENDS', { rec: rhRec, errors: rh.errors });
    await chainStore().read;
    const rhX = await createWith({ want: true, resume: 'RESUME-KEEPS', hostId: HOST.id, extra: RES, mod: redOf(GUARD, GUARD.replace('!data.fork && ', '!data.fork && !data.hostId && '), 'a paired machine skipped, as the lined tip did', 'fc-red-host') });
    ok(!!rhX.session && chW.writes.length === 0, 'RED CONTROL: a create that skips a paired machine\'s resume leaves the chain standing across it — the leg above is red on it', chW.writes.length);
    // r6228 (a): a TERMINAL-mode resume of that conversation (no copies) ends the chain
    await chainStore().read;
    const rt = await createWith({ mode: 'terminal', want: true, extra: RES });
    const rtRec = lastRec();
    ok(!!rt.session && !!rtRec && rtRec.lastOn === false, 'U1b r6228 (a): a TERMINAL-mode resume of that conversation notes a start without copies — the chain ENDS', { rec: rtRec, errors: rt.errors });
    await chainStore().read;
    const rtX = await createWith({ mode: 'terminal', want: true, extra: RES, mod: redOf(GUARD, GUARD.replace('!data.fork && ', "!data.fork && sessionMode === 'chat' && "), 'a terminal resume skipped, as the lined tip did', 'fc-red-term') });
    ok(!!rtX.session && chW.writes.length === 0, 'RED CONTROL: a create that skips a terminal resume leaves the chain standing across it — the leg above is red on it', chW.writes.length);
  } finally { CHM.install(null); }
  // M1 (r6228): the resume ALONE is asked on the real road — a local start, the switch on, the hub's OWN row SAME with no resume
  const m1 = await createWith({ want: true, verdict: 'SAME', from: 'hub', resume: null });
  const m1k = await createWith({ want: true, verdict: 'SAME', from: 'hub', resume: 'RESUME-KEEPS' }), m1f = await createWith({ want: true, verdict: 'SAME', from: 'fixture', resume: null });
  const m1h = await createWith({ want: true, verdict: 'SAME', from: 'hub', resume: null, hostId: HOST.id }), m1o = await createWith({ want: false, verdict: 'SAME', from: 'hub', resume: null });
  ok(m1.asked === 1 && m1k.asked === 0 && m1f.asked === 0 && m1h.asked === 0 && m1o.asked === 0,
    'U1b M1: a local start with the switch on, on a build the hub\'s OWN row reads SAME with no resume, asks the hub\'s check (it starts the resume alone only when that is due); a measured resume, the release road\'s record, a paired machine, the switch off: nothing asked', { m1: m1.asked, k: m1k.asked, f: m1f.asked, h: m1h.asked, o: m1o.asked });
  const m1x = await createWith({ want: true, verdict: 'SAME', from: 'hub', resume: null, mod: M.load('src/ws-create.js', anchored(SRCW, "(ckptPlan.why === 'unmeasured' || (ckptWant && ckptCaps && ckptCaps.from === 'hub' && ckptCaps.verdict === 'SAME' && !ckptCaps.resume))", "ckptPlan.why === 'unmeasured'", 'the resume-alone ask'), 'fc-red-m1') });
  ok(m1x.asked === 0, 'RED CONTROL: a create that asks only for an unmeasured build never reaches the resume-alone road — the leg above is red on it', m1x.asked);
}

console.log('④ the facts across a hub restart');
{
  const f = FC.factsOf(FC.checkpointsPlan({ want: true, filesSwitch: CKPT_SWITCH, mode: 'chat', verdict: 'SAME' }), { now: 1795800000000, version: '2.1.322' });
  const back = FC.factsFromMeta(JSON.parse(J(f)));
  ok(J(back) === J({ ...f, firstAt: null, cut: false, chainOf: null }) && back.on === true && back.at === 1795800000000, 'the meta keeps the start\'s facts whole (on, at, the build; U1b: its resume verdict, and no chain read back ⇒ firstAt null, cut false)', back);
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
  const iB = conf.indexOf("const ff = FC.factsHeldOf(session); if (F.beforeSwitch(f.msg, ff)) return { ...plain, said: F.spansRestarts(ff) ? 'before-chain' : 'before-switch', from: F.filesFrom(ff) };"), iJ = conf.indexOf('const j = await judgeOf(session, f, { hosts, by, stat, dryMs });');
  const press = D.slice(D.indexOf('async function pressFiles('));
  const pB = press.indexOf("const ff = FC.factsHeldOf(session); if (F.beforeSwitch(f.msg, ff)) { const why = F.spansRestarts(ff) ? 'before-chain' : 'before-switch'; return { ok: false, reason: why"), pK = press.indexOf('await KD.') , pA = press.indexOf('askCli(');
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
  ok(OR.split('fork(probePath, [], {').length === 2 && OR.split('forkFn(probePath, [], {').length === 2 && OR.split('forkProbe(root, (e) => {').length === 4 && /child\.on\('error', onError\);/.test(OR) && /if \(run\) \{ ckptAsked = true; ckptViewNow\(\); return \{ state: 'queued' \}; \}/.test(OR) && /if \(ckptAsked && !stopped\) \{ ckptAsked = false; askCkpt\(\); \}/.test(OR),
    'ONE fork site for all three runs (the models question the third; its env a literal), and one run at a time: a pair asked while the sign-in check runs is queued and starts when it ends');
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
  ok(SMSRC.includes("if (settleAs) { settle(me, settleAs); if (run !== me) { askQueuedCkpt(); return; } }") && SMSRC.includes('function askWaiting() { decideWaiting(); if (!run) askQueuedCkpt(); }') && SMSRC.split('askQueuedCkpt();').length === 4,
    'both exits of a run\'s end ask the queued pair (the settle\'s early return too), and so does the end of the models question when no run took its place');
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
    '⑪ r6228 (i): a void resume run (a door the trace cannot see through: the measure could not be trusted) is no measurement: the pair\'s SAME stands, the resume reads as today (null) — nothing says RESUME-KEEPS without a measured record', b.row());
  b.o.stop();
  // (b2) 主开发 r6228 (ii): the build broke a FENCE during the resume (a guarded read): that voids the pair for that build — «could not run»
  const SMSRC_B = fs.readFileSync(path.join(REPO, 'src/server/cli-self-measure.js'), 'utf8');
  const seedRow = (dir) => { fs.mkdirSync(path.join(dir, 'sm'), { recursive: true }); fs.writeFileSync(path.join(dir, 'sm', 'cli-self-measure.json'), J({ schema: 1, binaries: {}, ckpt: { '2.1.405': { [SHA]: { cli: '2.1.405', sha256: SHA, state: 'measured', verdict: 'SAME', probe: 2, startedAt: 1, endedAt: 2 } } } })); };
  const d2b = scratchDir('fc-u1b-b2'), b2 = world(d2b); await b2.o.tick();
  b2.am.askCkptMeasure(); await forked(b2.forks, 1);
  b2.forks[0].c.emit('message', REC('SAME', RES('RESUME-KEEPS', { void: 'guarded-read' })));
  ok(!!b2.row() && b2.row().state === 'cannot-run' && b2.row().reason.code === 'resume-fence' && b2.am.ckptCaps().verdict === null,
    '⑪ r6228 (ii): a resume during which the build broke a fence (a guarded read — src/ckpt-switch.js RESUME_FENCE_VOIDS) voids the pair for that build: «could not run», the switch never set on it', b2.row());
  b2.o.stop();
  // (b3) 主开发 r6294 (3): the launcher found changed before the resume's second process is the FENCE's kind — it voids the pair
  const d2c = scratchDir('fc-u1b-b3'), b3 = world(d2c); await b3.o.tick();
  b3.am.askCkptMeasure(); await forked(b3.forks, 1);
  b3.forks[0].c.emit('message', REC('SAME', RES('RESUME-KEEPS', { void: 'launcher-changed' })));
  ok(!!b3.row() && b3.row().state === 'cannot-run' && b3.row().reason.code === 'resume-fence' && b3.am.ckptCaps().verdict === null,
    '⑪ r6294 (3): the launcher found changed before the resume\'s second process voids the pair for that build (a build that rewrites the launcher it is measured through keeps no verdict made through it)', b3.row());
  b3.o.stop();
  const OLDTWO = M.load('src/server/cli-self-measure.js', anchored(SMSRC_B, "      const breach = !!(rs && RESUME_FENCE_VOIDS.includes(rs.void));\n", "      const breach = !!(rs && ['foreign-token', 'guarded-read'].includes(rs.void));\n", 'the launcher left out of the fence kind'), 'u1b-old-two');
  const d2cx = scratchDir('fc-u1b-b3x'), b3x = world(d2cx, { Mod: OLDTWO }); await b3x.o.tick();
  b3x.am.askCkptMeasure(); await forked(b3x.forks, 1);
  b3x.forks[0].c.emit('message', REC('SAME', RES('RESUME-KEEPS', { void: 'launcher-changed' })));
  ok(!!b3x.row() && b3x.row().state === 'measured', 'RED CONTROL: a fence kind without the launcher keeps the pair after the launcher was found changed — the leg above is red on it', b3x.row());
  b3x.o.stop();
  const NOFENCE = M.load('src/server/cli-self-measure.js', anchored(SMSRC_B, "      const breach = !!(rs && RESUME_FENCE_VOIDS.includes(rs.void));\n", "      const breach = false;\n", 'the fence kind'), 'u1b-no-fence');
  const d2x = scratchDir('fc-u1b-b2x'), b2x = world(d2x, { Mod: NOFENCE }); await b2x.o.tick();
  b2x.am.askCkptMeasure(); await forked(b2x.forks, 1);
  b2x.forks[0].c.emit('message', REC('SAME', RES('RESUME-KEEPS', { void: 'guarded-read' })));
  ok(!!b2x.row() && b2x.row().state === 'measured', 'RED CONTROL: a check that reads every resume void as unfinished keeps the pair after a fence breach — the leg above is red on it', b2x.row());
  b2x.o.stop();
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
  const NOGUARD = M.load('src/server/cli-self-measure.js', anchored(SMSRC, "    if (me.resumeOnly && rec.state !== 'measured' && rec.fence !== true) { const prev = ckptRecOf(me.cli, me.sha); rec = prev && prev.state === 'measured' ? { ...prev, state: 'measured', resume: 'INCOMPLETE', resumeAt: now() } : { state: 'cannot-run', reason: { code: 'row-gone', observation: 'the measured row this resume rode on was gone when it ended' } }; }\n", '', 'the resume-only guard'), 'u1b-no-guard');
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
  // (c2) r6228 (ii) on the resume-ALONE road: a fence broken while resuming voids the measured pair too — the guard keeps a pair only for kind (i)
  const d5 = scratchDir('fc-u1b-c2'); seedRow(d5);
  const f5 = world(d5); await f5.o.tick(); f5.am.askCkptMeasure(); await forked(f5.forks, 1);
  f5.forks[0].c.emit('message', { type: 'record', record: { results: [RES('RESUME-KEEPS', { void: 'foreign-token' })] } });
  ok(!!f5.row() && f5.row().state === 'cannot-run' && f5.row().reason.code === 'resume-fence' && f5.row().fence === undefined && f5.am.ckptCaps().verdict === null,
    '⑪ r6228 (ii) on the resume-alone road: a foreign value seen while resuming voids the measured pair («could not run», said by its code)', f5.row());
  f5.o.stop();
  const NOFENCEG = M.load('src/server/cli-self-measure.js', anchored(SMSRC, " && rec.fence !== true) { const prev = ckptRecOf(me.cli, me.sha);", ") { const prev = ckptRecOf(me.cli, me.sha);", 'the fence kept out of the guard'), 'u1b-no-fence-guard');
  const d5x = scratchDir('fc-u1b-c2x'); seedRow(d5x);
  const f5x = world(d5x, { Mod: NOFENCEG }); await f5x.o.tick(); f5x.am.askCkptMeasure(); await forked(f5x.forks, 1);
  f5x.forks[0].c.emit('message', { type: 'record', record: { results: [RES('RESUME-KEEPS', { void: 'foreign-token' })] } });
  ok(!!f5x.row() && f5x.row().state === 'measured', 'RED CONTROL: a guard that keeps the pair for every failed resume-alone run keeps it after a fence breach — the leg above is red on it', f5x.row());
  f5x.o.stop();
  // (f) the resume-alone retry bound: an unfinished resume is not asked again in the same life before its bound
  const d6 = scratchDir('fc-u1b-f'); seedRow(d6);
  const g6 = world(d6); await g6.o.tick(); g6.am.askCkptMeasure(); await forked(g6.forks, 1);
  g6.forks[0].c.emit('exit', 1, null);
  const g6Row = g6.row(); g6.am.askCkptMeasure(); const again6 = g6.o.state().ckptRunning !== null;
  ok(!!g6Row && g6Row.resume === 'INCOMPLETE' && !again6 && g6.forks.length === 1, '⑪ the resume-alone retry bound: an unfinished resume is not asked again in the same life before its bound — the next press starts no run', { row: g6Row, again: again6 });
  g6.o.stop();
  const NOBOUND = M.load('src/server/cli-self-measure.js', anchored(SMSRC, "(r.resume === 'INCOMPLETE' && (Number(r.resumeAt) < lifeStart || now() - Number(r.resumeAt) >= B.retry))", "r.resume === 'INCOMPLETE'", 'the retry bound'), 'u1b-no-bound');
  const d6x = scratchDir('fc-u1b-f-red'); seedRow(d6x);
  const g6x = world(d6x, { Mod: NOBOUND }); await g6x.o.tick(); g6x.am.askCkptMeasure(); await forked(g6x.forks, 1);
  g6x.forks[0].c.emit('exit', 1, null); g6x.am.askCkptMeasure(); const again6x = g6x.o.state().ckptRunning !== null;
  ok(again6x === true, 'RED CONTROL: without the retry bound every press in the same life starts the resume alone again — the leg above is red on it', again6x);
  g6x.o.stop();
  // (g) r6228 (d): the measured row gone while its resume ran (the scene planted in a copy: its row read answers none after the fork) ⇒ «could not run»
  const SCENE = (src) => anchored(src, "  const ckptRecOf = (v, sha) => { const m = ledger.ckpt && ledger.ckpt[v];", "  const ckptRecOf = (v, sha) => { if (globalThis.__fcRowGone) return null; const m = ledger.ckpt && ledger.ckpt[v];", 'the scene: a row gone mid-run');
  const GONE = M.load('src/server/cli-self-measure.js', SCENE(SMSRC), 'u1b-row-gone');
  const GONEX = M.load('src/server/cli-self-measure.js', anchored(SCENE(SMSRC), "        endCkpt(me, prev && prev.state === 'measured' ? { ...prev, state: 'measured', resume, resumeAt: now() } : { state: 'cannot-run', reason: { code: 'row-gone', observation: 'the measured row this resume rode on was gone when it ended' } }); return;\n", "        endCkpt(me, { ...(prev || {}), state: 'measured', resume, resumeAt: now() }); return;\n", 'the row-gone answer'), 'u1b-row-gone-red');
  const goneRow = async (Mod, tag) => { const d = scratchDir(tag); seedRow(d); const g = world(d, { Mod }); await g.o.tick(); g.am.askCkptMeasure(); await forked(g.forks, 1); globalThis.__fcRowGone = true; try { g.forks[0].c.emit('message', { type: 'record', record: { results: [RES('RESUME-KEEPS')] } }); } finally { globalThis.__fcRowGone = false; } const r = g.row(); g.o.stop(); return r; };
  const gr = await goneRow(GONE, 'fc-u1b-g'), grx = await goneRow(GONEX, 'fc-u1b-g-red');
  ok(!!gr && gr.state === 'cannot-run' && gr.reason.code === 'row-gone' && gr.verdict === undefined, '⑪ r6228 (d): a measured row gone while its resume ran answers «could not run» (asked again by a later switch) — never a measured row with no verdict', gr);
  ok(!!grx && grx.state === 'measured' && grx.verdict === undefined, 'RED CONTROL: the lined tip\'s form keeps a «measured» row with no verdict — the leg above is red on it', grx);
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
  const B1 = '2.1.401', B2 = '2.1.402';
  const n1 = CH.nextChain(null, { on: true, at: T0, keeps: true, build: B1 }), n2 = CH.nextChain(n1, { on: true, at: T0 + 10, keeps: true, build: B1 });
  const n3 = CH.nextChain(n2, { on: false, at: T0 + 20, keeps: true, build: B1 }), n4 = CH.nextChain(n3, { on: true, at: T0 + 30, keeps: true, build: B1 });
  const n5 = CH.nextChain(n2, { on: true, at: T0 + 40, keeps: false, build: B1 });
  const n6 = CH.nextChain(n2, { on: true, at: T0 + 50, keeps: true, build: B2 }), n7 = CH.nextChain({ firstAt: T0, lastAt: T0 + 5, lastOn: true, keeps: true }, { on: true, at: T0 + 60, keeps: true, build: B1 }), n8 = CH.nextChain(n2, { on: true, at: T0 + 70, keeps: true });
  ok(n1.firstAt === T0 && n2.firstAt === T0 && n3.firstAt === null && n3.lastOn === false && n4.firstAt === T0 + 30 && n5.firstAt === T0 + 40 && n5.keeps === false
    && n6.firstAt === T0 + 50 && n6.build === B2 && n7.firstAt === T0 + 60 && n8.firstAt === T0 + 70,
    '⑫ the chain continues ONLY while every start ran with copies on ONE build measured RESUME-KEEPS: a start without copies ends it; a start on a build not measured KEEPS, on ANOTHER build (r6228 (b)), after a record without its build, or naming no build begins it again at itself', { n1, n2, n3, n4, n5, n6, n7, n8 });
  const CHSRC = fs.readFileSync(path.join(REPO, 'src/server/file-checkpoint-chains.js'), 'utf8');
  const ANYB = M.load('src/server/file-checkpoint-chains.js', anchored(CHSRC, ' && p.build === b) return', ') return', 'the one-build rule'), 'chains-any-build');
  ok(ANYB.nextChain(n2, { on: true, at: T0 + 50, keeps: true, build: B2 }).firstAt === T0, 'RED CONTROL: a chain rule without the one-build clause carries the chain across a change of build — the leg above is red on it');
  // (b) the store's laws: a stand-in writer records each write; the read is the store's own (a stand-in readFile)
  const writerOf = () => { const w = { writes: [], dirty: (file, o) => { w.writes.push({ file, o }); } }; return w; };
  const storeOf = (readFile) => { const writer = writerOf(); const st = CH.create({ dataDir: scratchDir('fc-chain'), writer, readFile, log: () => { } }); return { st, writer }; };
  const ENOENT = Object.assign(new Error('no file'), { code: 'ENOENT' }), EIO = Object.assign(new Error('io'), { code: 'EIO' });
  const K = 'claude:0e2e0000-0000-4000-8000-000000000201', K2 = 'claude:0e2e0000-0000-4000-8000-000000000202', K3 = 'claude:0e2e0000-0000-4000-8000-000000000203';
  const miss = storeOf(async () => { throw ENOENT; });
  const early = miss.st.noteStart({ key: K, on: true, at: T0, keeps: true, build: B1 });   // before the read answered: kept pending, no chain now
  await miss.st.read;
  const afterRead = miss.writer.writes.length, s1 = miss.st.state();
  const c2 = miss.st.noteStart({ key: K, on: true, at: T0 + 10, keeps: true, build: B1 }), again = miss.st.noteStart({ key: K, on: true, at: T0 + 10, keeps: true, build: B1 });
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
  const shaped = storeOf(async () => JSON.stringify({ v: 1, chains: { [K]: { firstAt: T0, lastAt: T0 + 5, lastOn: true, keeps: true, build: B1 }, [K2]: { firstAt: 'x', lastAt: 1 }, [K3]: { firstAt: T0, lastAt: T0 + 5, lastOn: true, keeps: true } } }));
  await shaped.st.read;
  const sK = shaped.st.noteStart({ key: K, on: true, at: T0 + 10, keeps: true, build: B1 }), sK2 = shaped.st.noteStart({ key: K2, on: true, at: T0 + 10, keeps: true, build: B1 }), sK3 = shaped.st.noteStart({ key: K3, on: true, at: T0 + 10, keeps: true, build: B1 });
  ok(!!sK && sK.firstAt === T0 && !!sK2 && sK2.firstAt === T0 + 10 && sK2.cut === false && !!sK3 && sK3.firstAt === T0 + 10,
    '⑫ a read record continues its chain (on its own build); a record of another shape, or one written before its build was kept (r6228 (b)), is NO chain (its next start begins one at itself) — never a wider span than a read record proves', { sK, sK2, sK3 });
  const many = storeOf(async () => { throw ENOENT; }); await many.st.read;
  for (let i = 0; i < CH.CONV_MAX + 3; i++) many.st.noteStart({ key: `claude:0e2e0000-0000-4000-8000-${String(i).padStart(12, '0')}`, on: true, at: T0 + i, keeps: true });
  const before = many.st.state().size, kept = Object.keys(JSON.parse(many.writer.writes[many.writer.writes.length - 1].o.produce()).chains).length;
  ok(before === CH.CONV_MAX + 3 && kept === CH.CONV_MAX && many.st.state().size === CH.CONV_MAX, '⑫ r6148 (2): the store is pruned only INSIDE one of its own writes (the newest kept), never at a start or on a timer', { before, kept });
  // r6228 (c): the queue before the first read is bounded — one start more than PENDING_MAX holds the store (no chain, nothing written)
  let openQ = null; const hangQ = new Promise((r) => { openQ = r; });
  const full = storeOf(() => hangQ);
  for (let i = 0; i <= CH.PENDING_MAX; i++) full.st.noteStart({ key: K, on: true, at: T0 + i, keeps: true, build: B1 });
  const fullHeld = full.st.state();
  openQ(J({ v: 1, chains: {} })); await full.st.read;
  ok(fullHeld.held === 'too-many-starts-before-the-read' && fullHeld.pending === 0 && full.writer.writes.length === 0 && full.st.state().read === false && full.st.noteStart({ key: K, on: true, at: T0 + 9e6, keeps: true, build: B1 }) === null,
    '⑫ r6228 (c): the starts kept before the boot read are bounded (PENDING_MAX): one more holds the store — no chain for this hub\'s life, nothing written when the read answers', fullHeld);
  let openR = null; const hangR = new Promise((r) => { openR = r; });
  const reQ = storeOf(() => hangR);
  reQ.st.noteStart({ key: K, on: true, at: T0 + 5, keeps: true, build: B1 }); reQ.st.noteStart({ key: K2, on: false, at: T0 + 6, keeps: false });
  openR(J({ v: 1, chains: { [K]: { firstAt: T0, lastAt: T0 + 5, lastOn: true, keeps: true, build: B1 } } })); await reQ.st.read;
  ok(reQ.writer.writes.length === 0 && reQ.st.state().size === 1, '⑫ queued before the read: a boot re-adopt of the record\'s own last run, and an off start of a conversation with no record, write nothing (r6148 (2))', { writes: reQ.writer.writes.length, size: reQ.st.state().size });
  // (c) the door's ONE judge of the span (src/rewind-files.js filesFrom): the chain only on a build measured RESUME-KEEPS
  const fK = { on: true, at: T0 + 100, firstAt: T0, resume: 'RESUME-KEEPS' }, fU1 = { on: true, at: T0 + 100, firstAt: T0, resume: null }, fL = { on: true, at: T0 + 100, firstAt: T0, resume: 'RESUME-LOSES' };
  ok(RF.filesFrom(fK) === T0 && RF.spansRestarts(fK) && RF.filesFrom(fU1) === T0 + 100 && !RF.spansRestarts(fU1) && RF.filesFrom(fL) === T0 + 100
    && !RF.beforeSwitch({ ts: T0 + 50 }, fK) && RF.beforeSwitch({ ts: T0 - 1 }, fK) && RF.beforeSwitch({ ts: T0 + 50 }, fU1) && RF.FILES_REFUSALS['before-chain'] === 'cannot',
    '⑫ the door\'s one judge: a message from an earlier run inside the chain may have its files put back only on a build measured RESUME-KEEPS; every other build judges by this run\'s start, as U1 (r6144 (e))');
  const DOOR = fs.readFileSync(path.join(REPO, 'src/server/rewind-files-door.js'), 'utf8');
  ok(DOOR.includes("const ff = FC.factsHeldOf(session); if (F.beforeSwitch(f.msg, ff)) return { ...plain, said: F.spansRestarts(ff) ? 'before-chain' : 'before-switch', from: F.filesFrom(ff) };")
    && DOOR.includes("const ff = FC.factsHeldOf(session); if (F.beforeSwitch(f.msg, ff)) { const why = F.spansRestarts(ff) ? 'before-chain' : 'before-switch'; return { ok: false, reason: why, cls: F.FILES_REFUSALS[why], from: F.filesFrom(ff) }; }"),
    '⑫ the draw and the PRESS both judge by filesFrom over the facts as they hold now (factsHeldOf — the press judges again: r6144 (c)) and name the span they judged');
  // (d) a NEW conversation's first start opens its chain when its id is adopted; a hub restart's re-adopt is the same run
  const NW = writerOf();
  const inst = CH.install({ dataDir: scratchDir('fc-chain-installed'), writer: NW, readFile: async () => { throw ENOENT; }, log: () => { } });
  try {
    await inst.read;
    const sess = { backend: 'claude', host: null, _fileCheckpointsFacts: { on: true, at: T0 + 200, resume: 'RESUME-KEEPS' } };
    LC.adoptCapturedId(sess, '0e2e0000-0000-4000-8000-000000000301');
    LC.adoptCapturedId(sess, '0e2e0000-0000-4000-8000-000000000301');
    ok(CH.has('claude:0e2e0000-0000-4000-8000-000000000301') && NW.writes.length === 1, '⑫ a NEW conversation\'s id adopted: its first start opens its chain (one write); the same run adopted again writes nothing', NW.writes.length);
    const one = NW.writes.length;
    LC.adoptCapturedId({ backend: 'claude', host: 'h-1', _fileCheckpointsFacts: { on: true, at: T0 + 300, resume: 'RESUME-KEEPS', version: B1 } }, '0e2e0000-0000-4000-8000-000000000302');
    LC.adoptCapturedId({ backend: 'claude', host: null, _fileCheckpointsFacts: { on: false, at: null, why: 'not-chat' } }, '0e2e0000-0000-4000-8000-000000000303');
    ok(NW.writes.length === one && !CH.has('claude:0e2e0000-0000-4000-8000-000000000302') && !CH.has('claude:0e2e0000-0000-4000-8000-000000000303'), '⑫ M2 (4): an id adopted on a paired machine, or for a conversation outside a chat (not-chat), opens no chain and writes nothing', NW.writes.length - one);
    const LCSRC = fs.readFileSync(path.join(REPO, 'src/claude-lock-capture.js'), 'utf8');
    const LCX = M.load('src/claude-lock-capture.js', anchored(LCSRC, "if (f && !session.host && f.why !== 'not-offered' && f.why !== 'not-chat') require(", "if (f && f.why !== 'not-offered') require(", 'the adopt guards'), 'lc-no-guards');
    LCX.adoptCapturedId({ backend: 'claude', host: 'h-1', _fileCheckpointsFacts: { on: true, at: T0 + 300, resume: 'RESUME-KEEPS', version: B1 } }, '0e2e0000-0000-4000-8000-000000000304');
    LCX.adoptCapturedId({ backend: 'claude', host: null, _fileCheckpointsFacts: { on: false, at: null, why: 'not-chat' } }, '0e2e0000-0000-4000-8000-000000000305');
    ok(CH.has('claude:0e2e0000-0000-4000-8000-000000000304') && CH.has('claude:0e2e0000-0000-4000-8000-000000000305'), 'RED CONTROL: an adopt without its host and not-chat guards opens a chain for both — the leg above is red on it');
  } finally { CH.install(null); }
  // (e) the facts keep the chain's first start and the start's build verdict across a hub restart; a malformed one is none
  const fm = FC.factsFromMeta({ on: true, at: T0 + 100, why: null, verdict: 'SAME', version: '2.1.401', resume: 'RESUME-KEEPS', firstAt: T0, cut: false, chainOf: 'c0nv-00001' });
  const wide = FC.factsFromMeta({ on: true, at: T0 + 100, why: null, resume: 'RESUME-KEEPS', firstAt: T0 + 500 }), odd = FC.factsFromMeta({ on: true, at: T0 + 100, resume: 'MAYBE', firstAt: 'x', chainOf: 'not an id!' });
  ok(fm.firstAt === T0 && fm.resume === 'RESUME-KEEPS' && fm.chainOf === 'c0nv-00001' && wide.firstAt === null && odd.resume === null && odd.firstAt === null && odd.chainOf === null,
    '⑫ the meta keeps the chain\'s first start, the conversation it was noted for and the build\'s resume verdict; a first start after this start, a verdict of no known word, or a conversation that is no id is none (never a wider span)', { fm, wide, odd });
  // (g) r6294 (1): AN IMPLICIT FORK AT A RESUME IS NOT THE PARENT's RUN — when the parser adopts it, the parent's note for that start is «off»
  const PK = 'claude:0e2e0000-0000-4000-8000-000000000501', PID = PK.slice('claude:'.length), TS = T0 + 900;
  const parentRec = { firstAt: T0, lastAt: TS, lastOn: true, keeps: true, build: B1 };
  const fkW = writerOf();
  const fkSt = CH.install({ dataDir: scratchDir('fc-chain-fork'), writer: fkW, readFile: async () => J({ v: 1, chains: { [PK]: parentRec } }), log: () => { } });
  let fkRec = null, fkOff = null;
  try {
    await fkSt.read;
    const offRun = CH.forkTookRun({ backendSessionId: PID, _fileCheckpointsFacts: { on: false, why: 'unmeasured' } });
    fkOff = fkW.writes.length;
    const took = CH.forkTookRun({ backendSessionId: PID, _fileCheckpointsFacts: { on: true, at: TS } });
    fkRec = JSON.parse(fkW.writes[fkW.writes.length - 1].o.produce()).chains[PK];
    ok(offRun === false && fkOff === 0 && took === true && fkRec.lastOn === false && fkRec.firstAt === null && fkRec.lastAt === TS,
      '⑫ r6294 (1): an implicit fork adopted at a resume makes the PARENT\'s note for that start «off» — a gap, its chain ends there (a run without copies noted nothing to end)', fkRec);
  } finally { CH.install(null); }
  let openF = null; const hangF = new Promise((r) => { openF = r; });
  const qW = writerOf(), qSt = CH.install({ dataDir: scratchDir('fc-chain-fork-q'), writer: qW, readFile: () => hangF, log: () => { } });
  try {
    qSt.noteStart({ key: PK, on: true, at: TS + 50, keeps: true, build: B1 });
    CH.forkTookRun({ backendSessionId: PID, _fileCheckpointsFacts: { on: true, at: TS + 50 } });
    openF(J({ v: 1, chains: { [PK]: parentRec } })); await qSt.read;
    const qRec = JSON.parse(qW.writes[qW.writes.length - 1].o.produce()).chains[PK];
    ok(qRec.lastOn === false && qRec.lastAt === TS + 50, '⑫ r6294 (1): the same, queued before the boot read: the start and its end are applied in order — the parent\'s chain ends there', qRec);
  } finally { CH.install(null); }
  const NOEND = M.load('src/server/file-checkpoint-chains.js', anchored(CHSRC, "    chains.set(key, { firstAt: null, lastAt: Number(at), lastOn: false, keeps: false, build: null });\n    save();\n    return true;\n", "    return false;\n", 'the fork\'s gap'), 'chains-no-end');
  const xW = writerOf(), xSt = NOEND.install({ dataDir: scratchDir('fc-chain-fork-red'), writer: xW, readFile: async () => J({ v: 1, chains: { [PK]: parentRec } }), log: () => { } });
  await xSt.read; NOEND.forkTookRun({ backendSessionId: PID, _fileCheckpointsFacts: { on: true, at: TS } });
  ok(xW.writes.length === 0, 'RED CONTROL: a store that never makes the forked start «off» leaves the parent\'s chain standing across the fork\'s run — the leg above is red on it', xW.writes.length);
  NOEND.install(null);
  const SJF = fs.readFileSync(path.join(REPO, 'src/server/stdout/claude-stream-json.js'), 'utf8');
  const iAdopt = SJF.indexOf('&& (!session.backendSessionId || ((session._forkRequested || implicitFork) && session.backendSessionId !== msg.session_id))) {'), iEnd = SJF.indexOf("if (implicitFork) { try { require('../file-checkpoint-chains.js').forkTookRun(session); } catch { } }"), iTake = SJF.indexOf('session.backendSessionId = msg.session_id;', iAdopt);
  ok(iAdopt > 0 && iEnd > iAdopt && iTake > iEnd && SJF.split('forkTookRun(').length === 2, '⑫ r6294 (1): the stream parser asks forkTookRun inside the implicit-fork adoption, BEFORE the session takes the new id (the parent\'s id is the one ended)', { iAdopt, iEnd, iTake });
  // (f) r6228: THE CHAIN HELD only while the session and its CLI speak for the conversation it was noted for
  const heldS = { _fileCheckpoints: true, claudeSessionId: 'c0nv-00001', _fileCheckpointsFacts: { on: true, at: T0 + 100, why: null, verdict: 'SAME', version: B1, resume: 'RESUME-KEEPS', firstAt: T0, cut: false, chainOf: 'c0nv-00001' } };
  const forkedS = { ...heldS, claudeSessionId: 'c0nv-00002' }, clearedS = { ...heldS, _cliSaidId: 'c0nv-00003' }, saidS = { ...heldS, _cliSaidId: 'c0nv-00001' }, noOfS = { ...heldS, _fileCheckpointsFacts: { ...heldS._fileCheckpointsFacts, chainOf: null } };
  ok(FC.factsHeldOf(heldS).firstAt === T0 && FC.factsHeldOf(saidS).firstAt === T0 && FC.factsHeldOf(forkedS).firstAt === null && FC.factsHeldOf(clearedS).firstAt === null && FC.factsHeldOf(noOfS).firstAt === null
    && FC.liveFactOf(heldS).firstAt === T0 && FC.liveFactOf(forkedS).firstAt === null && RF.filesFrom(FC.factsHeldOf(forkedS)) === T0 + 100 && RF.filesFrom(FC.factsHeldOf(heldS)) === T0,
    '⑫ r6228: the chain holds only while the session and its CLI speak for the conversation it was noted for — a fork or an implicit fork (another id adopted), a /clear (the CLI reporting another id) or a chain with no conversation read as U1, on the row and at the door', { held: FC.factsHeldOf(heldS), forked: FC.factsHeldOf(forkedS) });
  const FCSRC = fs.readFileSync(path.join(REPO, 'src/file-checkpoints.js'), 'utf8');
  const NOHELD = M.load('src/file-checkpoints.js', anchored(FCSRC, "  return f.chainOf && f.chainOf === id && (!said || said === f.chainOf) ? f : { ...f, firstAt: null };\n", "  return f;\n", 'the chain held'), 'fc-no-held');
  ok(NOHELD.factsHeldOf(forkedS).firstAt === T0 && NOHELD.factsHeldOf(clearedS).firstAt === T0, 'RED CONTROL: facts that keep the chain whoever the session now speaks for widen the span after a fork or a /clear — the leg above is red on it');
  const SJ = fs.readFileSync(path.join(REPO, 'src/server/stdout/claude-stream-json.js'), 'utf8');
  ok(SJ.split('session._cliSaidId = msg.session_id').length === 2 && SJ.indexOf('session._cliSaidId = msg.session_id') < SJ.indexOf('const implicitFork = session._resumeSpawn'),
    '⑫ the stream parser keeps the conversation the CLI speaks for now (_cliSaidId) on every id-bearing line, before its fork adoption — the one fact the held rule reads for a /clear');
}

report();
