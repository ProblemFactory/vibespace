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
// nothing · ④ the facts across a hub restart (the meta's shape; a malformed value is off) · ⑤ before-switch, judged by the hub.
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
  acc.noteCliMeasured({ state: 'pass', cli: '2.1.332', sha256: 'c'.repeat(64), ckpt: { verdict: 'SAME' } });
  const d = acc.ckptCaps();
  acc.noteCliMeasured({ state: 'pass', cli: '2.1.332', sha256: 'd'.repeat(64), ckpt: { verdict: 'SAME' } });
  const e = acc.ckptCaps();
  ok(a.verdict === 'SAME' && a.from === 'fixture' && b.verdict === null && c.verdict === null && d.verdict === 'SAME' && d.from === 'hub' && e.verdict === null,
    'the release road\'s record of EXACTLY this version (a record keyed by one version naming another counts for nothing); else the hub\'s own check of EXACTLY these bytes (another sha ⇒ nothing)', { a, b, c, d, e });
  const shipped = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/claude-checkpoint-switch.json'), 'utf8'));
  ok(shipped.versions['2.1.322'].verdict === 'SAME' && shipped.versions['2.1.322'].files.off === 0 && shipped.versions['2.1.322'].files.on === 1, 'the shipped record: 2.1.322 SAME (checkpoint files 0 without / 1 with the switch) — U0\'s real pair');
}

console.log('③ THE SPAWN — the real create handler, this machine\'s dtach road');
{
  const W = (f) => '/w/' + f;
  const EXE = '/opt/bin/claude';
  const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
  const registry = () => createAdapterRegistry({ claudeCmd: EXE, codexCmd: '/opt/bin/codex', chatWrapper: W('chat-wrapper.js'), codexChatWrapper: W('codex-chat-wrapper.js'), acpWrapper: W('acp-wrapper.js'), acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: W('pty-wrapper.js'), buffersDir: '/b' });
  const SOCK = scratchDir('fc-sock'), BUF = scratchDir('fc-buf'), CWD = scratchDir('fc-cwd');
  const wsCreate = require(path.join(REPO, 'src/ws-create.js'));
  async function createWith({ mode = 'chat', backend = 'claude', want, verdict = 'SAME', hostId = null }) {
    const active = new Map(), noop = () => undefined, spawned = [], sent = [], asked = [];
    const accounts = { _state: { accounts: [], defaultAccountId: null }, resolveForSpawn: () => null, get: () => null, poolMembership: () => [], poolCurrent: () => null,
      ckptCaps: () => ({ cli: '2.1.322', verdict, from: verdict ? 'fixture' : null }), askCkptMeasure: () => { asked.push(1); } };   // the store's two methods, in its answers' shape
    const ctx = new Proxy({
      activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: registry(), hosts: null, accounts, os, fs, path,
      execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: W('pty-wrapper.js'), CHAT_WRAPPER: W('chat-wrapper.js'),
      NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: EXE, EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
      cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
      serverSetting: () => undefined, harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
      integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null, serverNotice: () => 1,
      pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: 4242, onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
      setupSessionPty: (s, id, p) => { s.pty = p; },
    }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
    const handler = wsCreate.createWsCreateHandler({ ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: os.homedir() }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
      execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null, getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p });
    await handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode, backend, cwd: CWD, reqId: 'r1', ...(want !== undefined ? { fileCheckpoints: want } : {}), ...(hostId ? { hostId } : {}) }, new Set());
    const sp = spawned.find((s) => s.cmd === '/stub/dtach') || spawned[0] || null;
    const carried = (x) => !!x && ((x.env && x.env[CKPT_SWITCH] === 'true') || (x.args || []).some((a) => String(a) === `${CKPT_SWITCH}=true`));
    const s = [...active.values()][0] || null;
    return { carried: carried(sp), anyCarried: spawned.some(carried), spawns: spawned.length, session: s, asked: asked.length, errors: sent.filter((m) => m.type === 'error').map((m) => m.message || m.code) };
  }
  const on = await createWith({ want: true });
  ok(on.spawns >= 1 && on.carried && on.session && on.session._fileCheckpoints === true && on.session._fileCheckpointsFacts.on === true && Number.isFinite(on.session._fileCheckpointsFacts.at) && on.session._fileCheckpointsFacts.version === '2.1.322' && on.asked === 0,
    'the switch ON + a SAME build: the variable rides THIS spawn\'s env, the session\'s facts say on since its start (the build named), nothing asked', { carried: on.carried, facts: on.session && on.session._fileCheckpointsFacts, errors: on.errors });
  const off = await createWith({ want: undefined });
  ok(off.spawns >= 1 && !off.anyCarried && off.session && off.session._fileCheckpoints === undefined && off.session._fileCheckpointsFacts === undefined && off.asked === 0, 'the switch ABSENT: no variable on any spawn, no fact on the session, nothing asked — as at 2.369.423', { errors: off.errors });
  const un = await createWith({ want: true, verdict: null });
  ok(!un.anyCarried && un.session._fileCheckpoints === false && un.session._fileCheckpointsFacts.why === 'unmeasured' && un.asked === 1, 'an UNMEASURED build: no variable; the session says unmeasured; the hub\'s own check is asked ONCE, because this switch is on', { facts: un.session && un.session._fileCheckpointsFacts, asked: un.asked });
  const diff = await createWith({ want: true, verdict: 'DIFFERENT' });
  ok(!diff.anyCarried && diff.session._fileCheckpointsFacts.why === 'not-same' && diff.session._fileCheckpointsFacts.verdict === 'DIFFERENT' && diff.asked === 0, 'a build measured DIFFERENT: never the variable, the verdict named, nothing asked again');
  const term = await createWith({ want: true, mode: 'terminal' });
  ok(!term.anyCarried && term.session._fileCheckpointsFacts.why === 'not-chat', 'a terminal conversation: no variable (not-chat)');
  const cx = await createWith({ want: true, backend: 'codex' });
  ok(!cx.anyCarried && (!cx.session || !cx.session._fileCheckpoints), 'a codex conversation: no variable (not-offered — the owner\'s word)', { errors: cx.errors });
  const SRCW = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8');
  const iList = SRCW.indexOf('let spawnEnvPairs = Object.entries(sessionSpec.env || {})'), iPlan = SRCW.indexOf('const ckptPlan = FC.checkpointsPlan('), iPush = SRCW.indexOf('if (ckptPlan.env) for (const [k, v] of Object.entries(ckptPlan.env)) spawnEnvPairs.push(`${k}=${v}`);');
  const iRemote = SRCW.indexOf("if (typeof SP.statusline === 'function' && sessionMode === 'terminal' && data.hostId)");
  ok(iList > 0 && iPlan > iList && iPush > iPlan && iRemote > iPush && SRCW.split('ckptPlan.env').length === 3 && SRCW.split(CKPT_SWITCH).length === 1,
    'the variable is pushed ONLY into the spawn\'s one env list, right where it is made — above every remote branch (both transports read it) — and ws-create never spells the variable itself', { iList, iPlan, iPush, iRemote });
  ok(/const ckptCaps = ckptWant && !data\.hostId && accounts/.test(SRCW) && /if \(ckptPlan\.why === 'unmeasured' && !data\.hostId && accounts/.test(SRCW), 'a paired machine\'s CLI is not this hub\'s build: never judged by this hub\'s record, never asked of its check (unmeasured there)');
}

console.log('④ the facts across a hub restart');
{
  const f = FC.factsOf(FC.checkpointsPlan({ want: true, filesSwitch: CKPT_SWITCH, mode: 'chat', verdict: 'SAME' }), { now: 1795800000000, version: '2.1.322' });
  const back = FC.factsFromMeta(JSON.parse(J(f)));
  ok(J(back) === J(f) && back.on === true && back.at === 1795800000000, 'the meta keeps the start\'s facts whole (on, at, the build)', back);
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
  const iB = conf.indexOf("if (F.beforeSwitch(f.msg, session._fileCheckpointsFacts)) return { ...plain, said: 'before-switch', from: session._fileCheckpointsFacts.at };"), iJ = conf.indexOf('const j = await judgeOf(session, f, { hosts, stat, dryMs });');
  const press = D.slice(D.indexOf('async function pressFiles('));
  const pB = press.indexOf("if (F.beforeSwitch(f.msg, session._fileCheckpointsFacts)) return { ok: false, reason: 'before-switch'"), pK = press.indexOf('await KD.') , pA = press.indexOf('askCli(');
  ok(iB > 0 && iJ > iB && pB > 0 && (pK < 0 || pK > pB) && (pA < 0 || pA > pB), 'the confirm says before-switch BEFORE its dry run asks the CLI, and the press refuses it BEFORE anything is kept or asked', { iB, iJ, pB, pK, pA });
}

report();
