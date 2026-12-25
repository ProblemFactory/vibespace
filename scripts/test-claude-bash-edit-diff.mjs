#!/usr/bin/env node
// THE BASH EDIT DIFF STORES ARE NOT MADE (B-0a39 — the owner's word of 2026-12-08, «A 关掉（建议）»; 主开发 r10262 / r10314): every
// Claude conversation's start hands the CLI its own switch CLAUDE_CODE_BASH_EDIT_DIFF=0 (src/adapters/claude-code.js
// BASH_EDIT_DIFF_VAR), on the adapter's spawn env — after the sanitize — unless the advanced row claude.keepBashEditDiff is on.
//   ① THE ROW: declared (a boolean, off, advanced, spawn in both modes), checkTable and the words census clean, the words (what the
//      CLI records, its copies piling up and never removed, a running conversation keeping its start) with zh and ja for each, the
//      derived Settings row, the hub's typed read (nothing stored ⇒ off).
//   ② THE ADAPTER: buildSessionArgs in chat and terminal over every stored value — the switch at 0 unless the row is exactly true;
//      on, the start is the off start's byte for byte save that ONE name; never on argv; any account's kind; no mode named.
//   ③ THE ROADS, each its own assertion: the REAL create (the production adapter registry, a stub pty, nothing executes) on this
//      machine's dtach road in chat and in terminal and on the device agent's pipe road; the REAL create over a paired machine's dial
//      road (its spec written); the ssh ladder's three roads (the terminal's dtach line, the device road's spec, the keeper road's
//      run) and the dial ladder's two (the terminal's pty spec, the chat's pipe spec), each driven with the adapter's own pairs as
//      the create hands them. The row on: the name on NO road. The census of the roads the create opens, and the drift guards.
//   ④ A ONE-SHOT GAINS NOTHING: the mint's and the sign-in's allowlist (mintEnvOf over a hub env that holds the name), the
//      self-measure's allowlist (its file names it nowhere), the provider test's vendor strip; the name is spelled only in the
//      adapter (its one constant) and in the row's words (the apply note).
//   ⑤ RED CONTROLS (scripts/mutant-copy.mjs, anchored edits): ONE remote road without the pairs (the ssh keeper road) — that road's
//      leg goes RED and only it; the adapter without its line (the release's form) — the adapter's and the roads' legs go RED; the
//      row read loosely (a stored "true" string would keep the record) — the value leg goes RED.
// Run: node scripts/test-claude-bash-edit-diff.mjs
import './scratch.mjs';   // FIRST (§113 THE ROW): the create below reads a home — the re-home comes before any of this suite's code
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { buffersOf } from './lib/hub-data.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152: a planted process number no process can hold
import { readable } from './lib/built-command.mjs';   // B-3972 (ii-c): a remote start's line is the builder's form — read decoded
import { mutantCopies } from './mutant-copy.mjs';
import { gitEnvFrom } from './git-env.mjs';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
let pass = 0, fail = 0;
const ok = (c, msg, detail) => {
  if (typeof msg !== 'string' || msg.length === 0) throw new TypeError(`ok(cond, name): the name is a ${typeof msg} — the arguments are swapped`);
  if (c === true) { pass++; console.log(`  ✓ ${msg}`); } else { fail++; console.log(`  ✗ ${msg}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 600) : ''}`); }
};
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ClaudeCodeAdapter, BASH_EDIT_DIFF_VAR: VAR } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const ROW_KEY = 'keepBashEditDiff';
const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

console.log('— ① THE ROW: declared, checked, its words, derived, read');
const HS = require(path.join(REPO, 'src/harness-settings.js'));
const HSW = require(path.join(REPO, 'src/harness-settings-words.js'));
const W8 = HSW.HARNESS_SETTINGS_WORDS.claude.rows[ROW_KEY];
{
  ok(VAR === 'CLAUDE_CODE_BASH_EDIT_DIFF', 'the switch is the CLI\'s own name, CLAUDE_CODE_BASH_EDIT_DIFF (the adapter\'s one constant)');
  const row = HS.rowOf(HS.HARNESS_SETTINGS.claude, ROW_KEY);
  ok(!!row && row.type === 'boolean' && row.default === false && row.tier === 'advanced' && JSON.stringify(row.apply) === '{"kind":"spawn"}',
    'the row: a boolean, off by default, advanced, applied at a spawn in BOTH modes (no mode named)', row);
  ok(HS.checkTable(HSW.withWords(HS.HARNESS_SETTINGS.claude)).length === 0 && HS.checkTable(HS.HARNESS_SETTINGS.claude, { wordsApart: true }).length === 0, 'checkTable passes the claude table, joined to its words and bare');
  const census = HSW.wordsCensus(HS.HARNESS_SETTINGS).filter((x) => x.includes(ROW_KEY));
  ok(census.length === 0, 'the words census names nothing of the row (its words live apart, none left in the device\'s table)', census);
  const words = W8 ? [W8.label, W8.description, ...(W8.details || [])] : [];
  const all = words.join(' ');
  ok(!!W8 && W8.how === `${VAR}=0` && words.length === 4 && W8.description.length <= 240,
    'its words: a label, a description of at most 240 characters, two details folded, the apply note naming the switch at 0', W8 && { how: W8.how, desc: W8.description.length, details: (W8.details || []).length });
  ok(/temp folder/.test(W8.description) && /pile up/.test(W8.description) && /not removed/.test(W8.description) && /uncommitted files/.test(all)
    && /keeps what it was started with/.test(all) && /your own hooks/.test(all) && !/\d+\s*(?:MB|GB|KB|%)/.test(all) && !/[A-Z][A-Z0-9]*_[A-Z0-9_]{2,}/.test(all),
    'what they say (主开发 r10314 (2)): what the CLI records, that the copies pile up in the temp folder and are not removed, that a running conversation keeps what it was started with, what a person\'s own hooks lose — no figure, no variable shown');
  const dicts = await Promise.all(['zh', 'ja'].map(async (l) => (await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default));
  const missing = dicts.flatMap((d, i) => words.filter((w) => typeof d[w] !== 'string' || !d[w].trim()).map((w) => `${['zh', 'ja'][i]}: ${w.slice(0, 40)}`));
  ok(missing.length === 0, 'zh and ja: every word of the row has its entry', missing);
  const SCH = await import(path.join(REPO, 'src/lib/settings-schema.js'));
  const d = SCH.SETTINGS_SCHEMA[`claude.${ROW_KEY}`];
  ok(!!d && d.type === 'boolean' && d.default === false && d.harness === 'claude' && d.apply.kind === 'spawn' && d.apply.how === `${VAR}=0` && Array.isArray(d.details) && d.details.length === 2,
    'the derived Settings row carries the words, the two details and the apply note', d && { type: d.type, def: d.default, how: d.apply && d.apply.how });
  const harnesses = require(path.join(REPO, 'src/harnesses/index.js'));
  const { create: createSync } = require(path.join(REPO, 'src/server/harness-config-sync.js'));
  const store = {};
  const sync = createSync({ serverSetting: (k) => store[k], harnesses, adapterRegistry: { get: () => null }, activeSessions: new Map(), hookRegistrationSafe: () => false, log: () => { }, warn: () => { } });
  const bag0 = sync.harnessSpawnSettings('claude');
  store[`claude.${ROW_KEY}`] = true; const bag1 = sync.harnessSpawnSettings('claude');
  delete store[`claude.${ROW_KEY}`];
  ok(bag0[ROW_KEY] === false && bag1[ROW_KEY] === true, 'the hub\'s typed read (harnessSpawnSettings): nothing stored ⇒ false; stored on ⇒ true', [bag0[ROW_KEY], bag1[ROW_KEY]]);
}

console.log('— ② THE ADAPTER: the switch at 0 on every start unless the row is on');
const mk = (A) => new A({ claudeCmd: '/opt/bin/claude', chatWrapper: '/w/chat', ptyWrapper: '/w/pty', buffersDir: '/b' });
const specOf = (A, mode, bag, more = {}) => mk(A).buildSessionArgs({ cwd: '/home/u/proj', ...(mode === undefined ? {} : { mode }), permissionMode: 'default', settings: bag, ...more });
// [the bag the start is handed, the switch's value on the env — null = the name absent]
const VALUES = [[undefined, '0'], [{}, '0'], [{ [ROW_KEY]: false }, '0'], [{ [ROW_KEY]: 'true' }, '0'], [{ [ROW_KEY]: 1 }, '0'], [{ [ROW_KEY]: null }, '0'], [{ [ROW_KEY]: true }, null]];
const valuesHold = (A) => ['chat', 'terminal'].every((m) => VALUES.every(([bag, want]) => { const e = specOf(A, m, bag).env; return want === null ? !has(e, VAR) : e[VAR] === want; }));
{
  ok(valuesHold(ClaudeCodeAdapter), `chat and terminal, each of ${VALUES.length} bags: the switch at 0 unless the row is exactly true (nothing stored, off, a stored "true" string, 1, null ⇒ 0; on ⇒ absent)`,
    ['chat', 'terminal'].map((m) => VALUES.map(([bag]) => specOf(ClaudeCodeAdapter, m, bag).env[VAR] ?? null)));
  const strip = (s) => { const e = { ...s.env }; delete e[VAR]; return JSON.stringify({ args: s.args, env: e, wrapper: s.wrapper, mode: s.mode }); };
  ok(['chat', 'terminal'].every((m) => strip(specOf(ClaudeCodeAdapter, m, { [ROW_KEY]: true })) === strip(specOf(ClaudeCodeAdapter, m, {}))),
    'in both modes the row on gives the off start byte for byte save that ONE name (args, wrapper, every other env name)');
  ok(['chat', 'terminal'].every((m) => !specOf(ClaudeCodeAdapter, m, {}).args.some((a) => String(a).includes(VAR))), 'the switch never rides argv (env only)');
  ok(['provider', 'subscription', 'api', null].every((k) => specOf(ClaudeCodeAdapter, 'chat', {}, { accountKind: k }).env[VAR] === '0') && specOf(ClaudeCodeAdapter, undefined, {}).env[VAR] === '0',
    'any account\'s kind (a provider\'s, a subscription\'s, a key\'s, none) and a caller that names no mode: the switch at 0 — the temp folder is the CLI\'s, whoever pays');
}

console.log('— ③ THE ROADS: the real create on this machine and over the dial road; the ssh and dial ladders, each road its own leg');
const W = (f) => '/w/' + f;
const EXE = '/opt/bin/claude';
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const registry = () => createAdapterRegistry({
  claudeCmd: EXE, codexCmd: '/opt/bin/codex', chatWrapper: W('chat-wrapper.js'), codexChatWrapper: W('codex-chat-wrapper.js'),
  acpWrapper: W('acp-wrapper.js'), acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: W('pty-wrapper.js'), buffersDir: '/b',
});
/** the production registry with its claude adapter taken from `A` (a red copy's class) */
const registryWith = (A) => { const r = registry(); const own = new A({ claudeCmd: EXE, chatWrapper: W('chat-wrapper.js'), ptyWrapper: W('pty-wrapper.js'), buffersDir: '/b' }); return { get: (b) => (b === 'claude' ? own : r.get(b)) }; };
const accountsStub = () => ({ _state: { accounts: [], defaultAccountId: null }, resolveForSpawn: () => null, get: () => null, poolMembership: () => [], poolCurrent: () => null });
const SOCK = scratchDir('bed-sock'), BUF = buffersOf('bed-hub'), CWD = scratchDir('bed-cwd'), DIAL = scratchDir('bed-dial');
const wsCreate = require(path.join(REPO, 'src/ws-create.js'));
// a paired machine on the dial road, as test-file-checkpoints drives it: the device's hello, the bridge, the agent's folder
const HOST = { id: 'dial-bed1', name: 'bed one', deviceId: 'bed1', transport: 'dial' };
const helloDm = { helloInfo: () => ({ nicePath: '/usr/bin/nice', platform: 'linux' }) };
/** one create through the REAL handler: `bag` = the claude spawn settings the hub's typed read hands it (harnessSpawnSettings) */
async function createWith({ mode, bag, pipe = false, hostId = null, reg = registry() }) {
  const active = new Map(), noop = () => undefined, pipes = [], spawned = [], sent = [];
  const hosts = hostId
    ? new Proxy({ get: (hid) => (hid === HOST.id ? HOST : null), connectedDevice: () => helloDm }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined)) })
    : pipe ? { device: async () => ({ openPipeSession: async (spec) => { pipes.push(spec); return { pid: noProcessPid(4343), write() { }, kill() { } }; } }) } : null;
  const ctx = new Proxy({
    activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: reg, hosts, accounts: accountsStub(), os, fs, path,
    execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
    SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: W('pty-wrapper.js'), CHAT_WRAPPER: W('chat-wrapper.js'),
    NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: EXE, EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
    cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
    serverSetting: (k) => (pipe && k === 'agentd.localPipeSessions' ? true : undefined), harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({ ...bag }),
    integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null, serverNotice: () => 1,
    pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4242), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
    setupSessionPty: (s, id, p) => { s.pty = p; },
    ...(hostId ? { dialBridge: { ensure: async () => 41237 }, agentdRemote: { lockedWhy: () => null, agentdDir: DIAL, attachBundle: '/a/attach.js' } } : {}),
  }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
  const handler = wsCreate.createWsCreateHandler({
    ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: os.homedir() }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
    execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null,
    getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p,
  });
  await handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode, backend: 'claude', cwd: CWD, reqId: 'r1', ...(hostId ? { hostId } : {}) }, new Set());
  const [id] = [...active.keys()];
  let dialCfg = null; if (hostId && id) { try { dialCfg = fs.readFileSync(path.join(DIAL, 'session-' + id + '.json'), 'utf8'); } catch { dialCfg = null; } }
  return { spawned, pipes, dialCfg, errors: sent.filter((m) => m.type === 'error').map((m) => m.message || m.code) };
}
/** what a spawn hands the CLI: the env's value, else an argv NAME=value word — null when it carries none */
const valueOn = (sp) => { if (!sp) return undefined; if (sp.env && has(sp.env, VAR)) return sp.env[VAR]; const w = (sp.args || []).find((a) => String(a).startsWith(VAR + '=')); return w ? w.slice(VAR.length + 1) : null; };
/** what a remote line (a spec's or a dtach tail's text) hands the CLI: '0', another value, or null (no such word) */
const lineValue = (text) => { if (typeof text !== 'string') return undefined; const m = new RegExp(`'?${VAR}=([^'\\s]*)'?`).exec(text); return m ? m[1] : null; };
const dtachOf = (x) => x.spawned.find((s) => s.cmd === '/stub/dtach');
// THE LADDERS, driven as test-session-spawn-line drives them, with the adapter's own pairs as ws-create builds them (its one line)
const pairsOf = (mode, bag) => Object.entries(specOf(ClaudeCodeAdapter, mode, bag).env).map(([k, v]) => `${k}=${v == null ? '' : String(v)}`);
const shq = (x) => `'${String(x).split("'").join(`'\\''`)}'`;
const SSH_DIR = scratchDir('bed-ssh'), DIAL_DIR = scratchDir('bed-dl');
let sn = 0;
async function ladder(kind, mode, { bag = {}, agentd = true, mod = null } = {}) {
  const sent = [], session = {}, id = `bed-${kind}-${mode}-${++sn}`, dir = kind === 'ssh' ? SSH_DIR : DIAL_DIR;
  const L = mod || require(path.join(REPO, `src/spawn/${kind}.js`));
  const hostsAll = new Proxy({}, { get: (t, k) => (k === 'sshArgs' ? () => ['-o', 'BatchMode=yes', 'u@ssh-host'] : k === 'sshEnv' ? () => ({}) : (typeof k === 'string' ? async () => null : undefined)) });
  const ctx = { hosts: kind === 'ssh' ? hostsAll : {}, path, fs, os, AGENT_BIN_DIR: '/x/bin', EDITOR_CMD: '/x/code', PORT: 3999, ownerWriteRefusal: () => null, cliConfigPlanB64: () => '', serverSetting: () => undefined,
    ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), NODE_CMD: '/n/node',
    agentdRemote: agentd ? { lockedWhy: () => null, agentdDir: dir, attachBundle: '/a/attach.js', ensureAgentdOnHost: async () => true } : null,
    ...(kind === 'dial' ? { dialBridge: { ensure: async () => 41238 } } : {}) };
  const c = { ctx, execFileAsync: async () => ({ stdout: '' }), ws: { send: (m) => sent.push(m) }, data: { reqId: 1 }, id, backend: 'claude', SP: {}, sessionMode: mode, session, cwd: '/home/u/p',
    spawnAccount: null, integrationOn: false, spawnBrowserPre: '', needsClaudeLoginHelper: false, sweepOpts: () => ({}),
    h: kind === 'ssh' ? { id: 'ssh-bed', name: 'bed' } : { id: 'dial-bed', name: 'bed', deviceId: 'bed', transport: 'dial' },
    shq, rcmd: 'claude', rargs: [], spawnCmd: 'claude', spawnArgs: [], spawnEnvPairs: pairsOf(mode, bag), spawnCwd: '/home/u/p' };
  const ans = await L[mode](c);
  let cfg = null; try { cfg = fs.readFileSync(path.join(dir, 'session-' + id + '.json'), 'utf8'); } catch { }
  return { ans, cfg, sent };
}
const tailOf = (x) => readable((x.ans && x.ans.spawnArgs || []).slice(-1)[0] || '');
// THE ROADS a remote start runs, each read where its line lands: [what, the drive, where its text is]
const REMOTE = [
  ['the ssh terminal (its dtach line on the host)', (o) => ladder('ssh', 'terminal', o), (x) => tailOf(x)],
  ['the ssh device road, chat (the pipe-session spec the host\'s agent runs)', (o) => ladder('ssh', 'chat', o), (x) => x.cfg],
  ['the ssh keeper road, chat (no agent on the host: the keeper\'s run)', (o) => ladder('ssh', 'chat', { ...o, agentd: false }), (x) => tailOf(x)],
  ['the dial terminal (the pty spec the device runs)', (o) => ladder('dial', 'terminal', o), (x) => x.cfg],
  ['the dial chat (the pipe-session spec the device runs)', (o) => ladder('dial', 'chat', o), (x) => x.cfg],
];
// THE ROADS ws-create has — a row each (the census leg below names every road the create's code opens)
const ROADS = ['spawnFor(null)[sessionMode](', 'dm.openPipeSession(', 'spawnFor(h).chat(', 'spawnFor(h).terminal('];
{
  for (const [what, opt, pick] of [
    ['this machine\'s dtach road, chat', { mode: 'chat' }, dtachOf],
    ['this machine\'s dtach road, terminal', { mode: 'terminal' }, dtachOf],
    ['the device agent\'s pipe road (agentd.localPipeSessions), chat', { mode: 'chat', pipe: true }, (x) => x.pipes[0]],
  ]) {
    const off = await createWith({ ...opt, bag: {} }), on = await createWith({ ...opt, bag: { [ROW_KEY]: true } });
    ok(valueOn(pick(off)) === '0', `${what}: the start hands the CLI ${VAR}=0 (the real create)`, { got: valueOn(pick(off)), errors: off.errors });
    ok(pick(on) !== undefined && valueOn(pick(on)) === null, `${what}: the row on ⇒ the name absent from the start`, { got: valueOn(pick(on)), errors: on.errors });
  }
  const dOff = await createWith({ mode: 'chat', bag: {}, hostId: HOST.id }), dOn = await createWith({ mode: 'chat', bag: { [ROW_KEY]: true }, hostId: HOST.id });
  ok(lineValue(dOff.dialCfg) === '0' && lineValue(dOn.dialCfg) === null,
    'a paired machine\'s start over the dial road, through the REAL create (its spec written): the line carries the switch at 0; the row on ⇒ no such word', { off: lineValue(dOff.dialCfg), on: lineValue(dOn.dialCfg), errors: [...dOff.errors, ...dOn.errors] });
  for (const [what, drive, text] of REMOTE) {
    const off = await drive({}), on = await drive({ bag: { [ROW_KEY]: true } });
    ok(lineValue(text(off)) === '0' && lineValue(text(on)) === null, `${what}: the line carries the switch at 0; the row on ⇒ no such word`, { off: lineValue(text(off)), on: lineValue(text(on)), sent: [...off.sent, ...on.sent] });
  }
  // every remote line the ladders compose quotes the spawn pairs — five compositions, the same five roads
  const comp = ['src/spawn/ssh.js', 'src/spawn/dial.js'].map((f) => { const lines = read(f).split('\n').filter((l) => l.includes('parts: [')); return [f, lines.length, lines.filter((l) => l.includes('...spawnEnvPairs.map(shq)')).length]; });
  ok(comp.every(([, n, w]) => n > 0 && n === w) && comp.reduce((a, [, n]) => a + n, 0) === REMOTE.length,
    `the ssh and dial ladders: every remote line they compose (each \`parts: [\`, ${REMOTE.length} in all — one a road above) quotes the spawn pairs`, comp);
  // THE CENSUS of roads + the drift guards (the create's own code)
  const code = read('src/ws-create.js').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  const opened = [...new Set([...code.matchAll(/spawnFor\([^)]*\)(?:\.\w+|\[\w+\])\(/g), ...code.matchAll(/\b\w+\.openPipeSession\(/g)].map((m) => m[0]))];
  ok(JSON.stringify([...opened].sort()) === JSON.stringify([...ROADS].sort()), `the census: every road the create's code opens is a row here (${opened.length}: ${opened.join(' ')})`, opened);
  const iBuild = code.indexOf('const sessionSpec = adapter.buildSessionArgs({'), iPairs = code.indexOf('let spawnEnvPairs = Object.entries(sessionSpec.env || {})');
  const roadsAt = ROADS.map((r) => code.indexOf(r));
  ok((code.match(/\.buildSessionArgs\(/g) || []).length === 1 && iBuild > 0 && iPairs > iBuild && roadsAt.every((i) => i > iPairs), 'drift guard: ONE buildSessionArgs call; the spawn pairs are its env, built after it and before every road', { iBuild, iPairs, roadsAt });
  const WSC = read('src/ws-create.js');
  ok(WSC.includes('...Object.fromEntries(Object.entries(sessionSpec.env || {}).map(([k, v]) => [k, v == null ? \'\' : String(v)])),') && /\.\.\.agentEnv\(\), TERM: 'xterm-256color'/.test(WSC),
    'after the sanitize: this machine\'s start env is the sanitized base (agentEnv) with the adapter\'s env laid over it');
}

console.log('— ④ A ONE-SHOT GAINS NOTHING: each builds its own env, and the name is spelled only by the adapter');
{
  const MM = require(path.join(REPO, 'src/oat-mint-model.js'));
  const AE = require(path.join(REPO, 'src/agent-env.js'));
  const hubEnv = { PATH: '/usr/bin:/bin', HOME: '/home/u', LANG: 'C.UTF-8', [VAR]: '0', CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS: '1' };
  const mint = MM.mintEnvOf(AE.agentEnv(hubEnv), { home: '/h', configDir: '/c', browser: '/b' });
  ok(!has(mint, VAR) && mint.PATH === '/usr/bin:/bin', 'the oat mint and the sign-in (mintEnvOf, an allowlist): a hub env holding the name hands it NOT to setup-token or auth login', Object.keys(mint));
  ok(!read('src/claude-oat-probe.js').includes(VAR) && !read('src/server/cli-self-measure.js').includes(VAR), 'the self-measure: its env is its allowlist (src/claude-oat-probe.js ENV_ALLOW), which names nothing of the switch');
  const fam = /const VENDOR_FAMILY = (\/.+\/);/.exec(read('src/server/provider-test.js'));
  const famRe = fam ? new RegExp(fam[1].slice(1, -1)) : null;
  ok(!!famRe && famRe.test(VAR), 'the provider test: its vendor strip (VENDOR_FAMILY) drops the name from whatever it is handed', fam && fam[1]);
  const files = execFileSync('git', ['-C', REPO, 'ls-files', '-z', '--', 'src', 'server.js', 'data/bin'], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 24 })
    .split('\0').filter((f) => f && /\.(?:c?js|mjs)$|^server\.js$|^data\/bin\/[^/.]+$/.test(f));
  const naming = files.filter((f) => { try { const st = fs.statSync(path.join(REPO, f)); return st.size < (2 << 20) && read(f).includes(VAR); } catch { return false; } });
  ok(JSON.stringify(naming.sort()) === JSON.stringify(['src/adapters/claude-code.js', 'src/harness-settings-words.js']),
    `the name is spelled in the adapter (its one constant) and the row's words (the apply note) — in no one-shot, no wrapper, no other start (${files.length} files read)`, naming);
  const AS = read('src/adapters/claude-code.js');
  ok(AS.split(`'${VAR}'`).length === 2 && (AS.match(/env\[BASH_EDIT_DIFF_VAR\] = /g) || []).length === 1, 'the adapter: the name spelled once, the switch set in ONE place');
}

console.log('— ⑤ RED CONTROLS');
{
  const M = mutantCopies('bash-edit-diff', REPO);
  // ONE remote road without the pairs: the ssh keeper road's line — that road's leg goes RED, and only it
  const SSH = read('src/spawn/ssh.js');
  // B-3972 (ii-c): the keeper road's inner is ONE closure (kInner) for the bound read first and the real line
  const KEEPER = '              parts: [...ra0.envPairs.map(shq), ...spawnEnvPairs.map(shq)],\n';
  const sshCut = M.load('src/spawn/ssh.js', anchored(SSH, KEEPER, '              parts: [...ra0.envPairs.map(shq)],\n', 'the keeper road without the pairs'), 'keeper-cut');
  const rows = await Promise.all(REMOTE.slice(0, 3).map(async ([what, , text], i) => {
    const x = i === 0 ? await ladder('ssh', 'terminal', { mod: sshCut }) : i === 1 ? await ladder('ssh', 'chat', { mod: sshCut }) : await ladder('ssh', 'chat', { mod: sshCut, agentd: false });
    return [what, lineValue(text(x))];
  }));
  ok(rows[2][1] === null && rows[0][1] === '0' && rows[1][1] === '0', 'RED: the ssh ladder with ONE road\'s pairs cut (the keeper road) ⇒ that road\'s leg goes RED (no switch on its run) — the other two ssh roads still carry it', rows);
  // the adapter without its line (the release's form, built from the tip)
  const AS = read('src/adapters/claude-code.js');
  const LINE = "    if (S.keepBashEditDiff !== true) env[BASH_EDIT_DIFF_VAR] = '0';\n";
  const R = M.load('src/adapters/claude-code.js', anchored(AS, LINE, '', 'the switch\'s line removed'), 'release-form');
  const rd = await createWith({ mode: 'chat', bag: {}, reg: registryWith(R.ClaudeCodeAdapter) });
  ok(!valuesHold(R.ClaudeCodeAdapter) && valueOn(dtachOf(rd)) === null, 'RED: the adapter without its line (the release\'s form) ⇒ the adapter\'s leg and the dtach road\'s leg go RED (no switch on the start)', { dtach: valueOn(dtachOf(rd)), errors: rd.errors });
  // the row read loosely: a stored "true" string (or any truthy value) would keep the record
  const loose = M.load('src/adapters/claude-code.js', anchored(AS, LINE, "    if (!S.keepBashEditDiff) env[BASH_EDIT_DIFF_VAR] = '0';\n", 'the row read loosely'), 'loose');
  ok(!valuesHold(loose.ClaudeCodeAdapter) && specOf(loose.ClaudeCodeAdapter, 'chat', { [ROW_KEY]: 'true' }).env[VAR] === undefined, 'RED: the row read loosely ⇒ a stored "true" string drops the switch — the value leg goes RED');
}

console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
