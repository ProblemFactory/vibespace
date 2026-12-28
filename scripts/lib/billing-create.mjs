// THE REAL CREATE (src/ws-create.js) OVER ITS STAND-INS, shared by test-billing-pick and test-helper-root: the production adapter registry, a stub pty, a stub accounts store. Nothing executes; what a leg reads is the line that would have been run, what was said and which
// files the create opened. Moved out of test-billing-pick word for word (row B-487f).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir } from '../scratch.mjs';
import { buffersOf } from './hub-data.mjs';
import { noProcessPid } from './no-process.mjs';   // 主开发 r11152: a planted process number no process can hold

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
/** one suite's creates, its folders by `tag` */
export function createsOf(tag) {
const W = (f) => '/w/' + f;
const EXE = '/opt/bin/claude';
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const SPAWNS_BY = {
  claudeCmd: EXE, codexCmd: '/opt/bin/codex', chatWrapper: W('chat-wrapper.js'), codexChatWrapper: W('codex-chat-wrapper.js'),
  acpWrapper: W('acp-wrapper.js'), acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: W('pty-wrapper.js'), buffersDir: '/b',
};
/** …`Claude`: a copy of Claude Code's adapter in the place of the real one */
const registry = (Claude = null) => { const real = createAdapterRegistry(SPAWNS_BY), copy = Claude && new Claude(require(path.join(REPO, 'src/harnesses')).HARNESSES.claude.adapterConfig(SPAWNS_BY)); return copy ? { get: (id) => (id === 'claude' ? copy : real.get(id)) } : real; };
// the account store's answers, by what the create asks (accounts.resolveForSpawn's shapes, src/accounts.js)
const ACCOUNTS = {
  'sub-a1': { rec: { id: 'sub-a1', name: 'Work Max', type: 'subscription' }, spawn: { id: 'sub-a1', name: 'Work Max', kind: 'subscription', localEnv: { CLAUDE_SECURESTORAGE_CONFIG_DIR: '/stub/subs/sub-a1' }, secret: null } },
  'pool-p1': { rec: { id: 'pool-p1', name: 'Team pool', type: 'pooled' }, spawn: { id: 'pool-p1', name: 'Team pool', kind: 'subscription', pooled: true, poolTarget: 'sub-a1', linkPath: '/stub/subs/pool-p1', localEnv: { CLAUDE_SECURESTORAGE_CONFIG_DIR: '/stub/subs/pool-p1' }, secret: null } },
  'acct-k1': { rec: { id: 'acct-k1', name: 'Console key', type: 'api' }, spawn: { id: 'acct-k1', name: 'Console key', tail: 'tail', kind: 'api', localEnv: { ANTHROPIC_API_KEY: ['not', 'a', 'key'].join('-') }, secret: { var: 'ANTHROPIC_API_KEY', value: ['not', 'a', 'key'].join('-') } } },
};
function accountsStub({ defaultId = null } = {}) {
  const asked = [];
  return {
    asked, _state: { accounts: Object.values(ACCOUNTS).map((a) => a.rec), defaultAccountId: defaultId },
    resolveForSpawn(requested, backend) { asked.push({ requested, backend }); if (requested === 'subscription') return null; const id = requested || defaultId; if (!id) return null; const a = ACCOUNTS[id]; if (!a) throw new Error('unknown account: ' + id); return { ...a.spawn }; },
    get: (id) => (ACCOUNTS[id] ? { ...ACCOUNTS[id].rec } : null), poolMembership: () => [], poolCurrent: () => 'sub-a1',
  };
}
const SOCK = scratchDir(`${tag}-sock`), BUF = buffersOf(`${tag}-hub`), CWD = scratchDir(`${tag}-cwd`);
const LR = require(path.join(REPO, 'src/claude-local-root.js'));
// THE FACT A LEG WAITS ON (the cure: never a fixed window): the create's read of the machine's settings file — its open refused, or
// its handle closed — or a paired machine's backend status answered or failed; `factDone` settles a turn after that (the create's
// own continuation — judge, then say or not — runs first)
// …and, since row B-487f, its look for a repository's own local file, which begins as those reads end and asks node's own fs, unseen by this spy: `look` joins it, and a file that it names is one read more (主开发 r19021)
function factSpy({ hangOpen = false, look = async () => null } = {}) {
  let done = null; const settled = new Promise((r) => { done = r; });
  // every open the create makes is a read of THE FACT (ws-create opens no other file through fs.promises.open) — since cure 2 one start
  // reads several files at once (the config dir's, the project's two, the person's own): the fact is settled when ALL have finished
  let pending = 0;
  const turn = () => setImmediate(() => setImmediate(() => look().then(() => setImmediate(() => { if (pending === 0) done(); }))));
  const end = () => { if (--pending === 0) turn(); };
  const reads = [];
  const open = async (file, ...rest) => {
    reads.push(String(file));
    if (hangOpen) return new Promise(() => { });   // a config dir on a stuck mount: the open never answers
    pending++;
    let fh;
    try { fh = await fs.promises.open(file, ...rest); } catch (e) { end(); throw e; }
    const close = fh.close.bind(fh);
    fh.close = async () => { try { return await close(); } finally { end(); } };
    return fh;
  };
  const promises = new Proxy(fs.promises, { get: (t, k) => (k === 'open' ? open : t[k]) });
  return { fs: new Proxy(fs, { get: (t, k) => (k === 'promises' ? promises : t[k]) }), reads, settled, turn };
}
const within = (p, ms = 5000) => Promise.race([p.then(() => true), new Promise((r) => setTimeout(() => r(false), ms))]);
const NONE_CAME_MS = 250;   // a leg that waits for a notice waits for the notice itself; where none is due it is told so this long after the fact
/** ONE create handler (its own said-once memo, as one hub run) — `create` runs one create through it */
function makeCreate(mod, { accounts = accountsStub(), pipe = false, hosts: hostsIn = null, env = {}, helperFactMs = undefined, hangOpen = false, failSpawn = false, Claude = null, managedDir = null } = {}) {
  const active = new Map(), noop = () => undefined, pipes = [];
  let st = null;   // the current create's record
  const hosts = hostsIn || (pipe ? { device: async () => ({ openPipeSession: async (spec) => { pipes.push(spec); return { pid: noProcessPid(4343), write() { }, kill() { } }; } }) } : null);
  let spy = factSpy({ hangOpen });
  const fsOf = new Proxy({}, { get: (t, k) => spy.fs[k] });
  const ctx = new Proxy({
    activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: registry(Claude), hosts, accounts, os, fs: fsOf, path,
    execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
    SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: W('pty-wrapper.js'), CHAT_WRAPPER: W('chat-wrapper.js'),
    NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: EXE, EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
    cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
    serverSetting: (k) => (pipe && k === 'agentd.localPipeSessions' ? true : undefined), harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
    integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null,
    serverNotice: (key, text, o) => { st.notices.push({ key, text, ...(o || {}) }); st.heard(); return 1; },
    pty: { spawn: (cmd, args, opts) => { if (failSpawn) throw new Error('the pty refused the spawn (stand-in)'); st.spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4242), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
    setupSessionPty: (s, id, p) => { s.pty = p; },
  }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
  const handler = mod.createWsCreateHandler({
    ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: os.homedir(), ...env }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
    execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null,
    getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p,
    ...(helperFactMs ? { helperFactMs } : {}), ...(managedDir ? { managedClaudeDir: managedDir } : {}),   // the factory's seams: the bound's own legs, a managed folder of a leg's own
  });
  return {
    hosts,
    async create(data, { wait = 0, ws = null } = {}) {   // `ws`: the creating socket (C3 follow: a headless sink)
      spy = factSpy({ hangOpen, look: () => LR.rootLocalOf((data && data.cwd) || CWD, env.HOME || os.homedir()) });
      let heard = null; const noticed = new Promise((r) => { heard = r; });
      if (hosts && hosts._onFact) hosts._onFact = spy.turn;
      st = { sent: [], spawned: [], pipes, notices: [], accounts, reads: spy.reads, factDone: spy.settled, heard };
      const before = new Set(active.keys());
      await handler(ws || { readyState: 1, send: (t) => st.sent.push(JSON.parse(t)) }, { type: 'create', mode: 'chat', backend: 'claude', cwd: CWD, reqId: 'r1', ...data }, new Set());
      // a leg that asks for the notice waits for THE FACT (the read settled) and then for the notice, bounded — never a fixed window
      if (wait) await within(st.factDone.then(() => within(noticed, NONE_CAME_MS)), wait);
      const [id, session] = [...active.entries()].find(([k]) => !before.has(k)) || [];
      return { ...st, id, session };
    },
  };
}
const drive = (mod, data, opts = {}) => makeCreate(mod, opts).create(data, opts);
/** the line a road runs (dtach's argv from node on, or the pipe's argv) → {line, settings} | {why} */
function lineOf(x, road = 'dtach') {
  const errs = x.sent.filter((m) => m.type === 'error').map((m) => m.message || m.code);
  let line = null;
  if (road === 'pipe') { const p = x.pipes[0]; if (p) line = [p.cmd, ...p.args]; }
  else { const sp = x.spawned[0]; if (sp && sp.cmd === '/stub/dtach') line = sp.args.slice(sp.args.indexOf('/n/node')); }
  if (!line || !x.session) return { why: `no ${road} spawn (${errs.join(' | ') || 'no error'})` };
  const i = line.indexOf('--settings');
  let settings = null;
  try { settings = i >= 0 ? JSON.parse(line[i + 1]) : null; } catch { settings = undefined; }
  return { line, settings };
}
const neutralized = (l) => !!l.settings && Object.prototype.hasOwnProperty.call(l.settings, 'apiKeyHelper') && l.settings.apiKeyHelper === '';
const carriesNone = (l) => !!l.line && !(l.settings && Object.prototype.hasOwnProperty.call(l.settings, 'apiKeyHelper'));
return { W, EXE, accountsStub, makeCreate, drive, lineOf, neutralized, carriesNone, within, BUF, CWD };
}
