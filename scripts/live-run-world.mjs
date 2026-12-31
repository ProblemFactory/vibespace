// live-run-world.mjs — A RUN'S WHOLE LIFE IN ONE PROCESS, for the suites that ask what a conversation comes back with (test-restart-carry;
// lane lg-providers, 主开发 r15027). Nothing is spawned: the REAL create (src/ws-create.js with the production adapter registry, a stand-in
// pty and a stand-in accounts store), the REAL ws handler (src/ws-handler.js over a stand-in socket: its kill, its picks) and the REAL page
// doors (src/lib/session-lifecycle.js over scripts/layout-dup-world.mjs), all over ONE map of live sessions. The instance's own defaults are
// WIDER than every run (bypassPermissions, effort max). NOT a test-*.mjs on purpose: the tier census would demand a tier.
import { scratchDir } from './scratch.mjs';
import { buffersOf } from './lib/hub-data.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { REPO, J, tick, hub, loadHandler, pageOn, DOC, S, T } from './layout-dup-world.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const mute = () => { console.log = console.warn = console.error = () => { }; };
/** the hub's journal and the page's words are kept out of a suite's lines (its runs go side by side): a suite binds its own first */
export const quiet = async (fn) => { mute(); return fn(); };
export const until = async (fn, ms = 6000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { if (fn()) return true; await tick(20); } return !!fn(); };

export function runWorld(tag) {
const SOCK = scratchDir(tag + '-sock'), BUF = buffersOf(tag + '-hubdata'), CWD = scratchDir(tag + '-cwd'), MANAGED = scratchDir(tag + '-managed');   // MANAGED: an EMPTY folder for the managed Claude settings — a provider's start never reads this machine's own
// ── the hub: ONE map of live sessions; the real create and the real kill over it ───────────────────────────────────────────────────
const W = (f) => '/w/' + f;
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const registry = createAdapterRegistry({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', chatWrapper: W('chat-wrapper.js'), codexChatWrapper: W('codex-chat-wrapper.js'),
  acpWrapper: W('acp-wrapper.js'), acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: W('pty-wrapper.js'), buffersDir: '/b' });
const SUB = (id, name) => ({ rec: { id, name, type: 'subscription' }, spawn: { id, name, kind: 'subscription', localEnv: { CLAUDE_SECURESTORAGE_CONFIG_DIR: '/stub/subs/' + id }, secret: null } });
const POOL = (id) => ({ rec: { id, name: 'Team pool', type: 'pooled' }, spawn: { id, name: 'Team pool', kind: 'subscription', pooled: true, poolTarget: 'sub-a1', linkPath: '/stub/subs/' + id, localEnv: { CLAUDE_SECURESTORAGE_CONFIG_DIR: '/stub/subs/' + id }, secret: null } });
const ACCOUNTS = { 'sub-a1': SUB('sub-a1', 'Work Max'), 'sub-b2': SUB('sub-b2', 'Home Max'), 'pool-p1': POOL('pool-p1'), 'sub-lapsed': SUB('sub-lapsed', 'Ended Max'),
  'sub-out': { rec: { id: 'sub-out', name: 'Old Max', type: 'subscription' }, get spawn() { throw new Error('subscription not logged in: Old Max'); } },   // signed out: its spawn refuses as the store's does
  'pool-p9': { rec: { id: 'pool-p9', name: 'Old pool', type: 'pooled' }, get spawn() { throw new Error('every member of pool "Old pool" that is signed in has an inactive subscription'); } } };   // signed in, its subscriptions ended: refused as the store refuses it
const accounts = { _state: { accounts: Object.values(ACCOUNTS).map((a) => a.rec), defaultAccountId: 'sub-b2' },   // the instance's default account: another than the run's
  resolveForSpawn(requested) { if (requested === 'subscription') return null; if (/^pv-/.test(requested || '')) return { id: requested, name: 'Mirror AI', kind: 'provider', provider: { id: requested, label: 'Mirror AI' }, localEnv: {}, argv: [], secret: null, plainEnv: {} }; const id = requested || accounts._state.defaultAccountId, a = ACCOUNTS[id]; if (!id) return null; if (!a) throw new Error('unknown account: ' + id); return { ...a.spawn }; },
  get: (id) => (ACCOUNTS[id] ? { ...ACCOUNTS[id].rec } : null), poolMembership: () => [], poolMembers: (id) => [ACCOUNTS[id === 'pool-p9' ? 'sub-lapsed' : 'sub-a1'].rec], poolCurrent: () => 'sub-a1',
  serveStateOf: (id) => (id === 'sub-lapsed' ? { state: 'lapsed' } : null),
  providerModelFor: (id, b, model) => (!/^pv-/.test(id || '') ? null : !model || model === 'mirror-1' ? { ok: true, model: 'mirror-1' } : { ok: false, code: 'model-not-served', message: `Mirror AI does not serve the model “${model}”` }) };
const DEFAULTS = { permission: 'bypassPermissions', effort: 'max' };   // the instance's own: WIDER than every run below
/** the real create over `active`: `create(frame)` → {id, session, argv, env, errs} */
function creator(active, mod = require(path.join(REPO, 'src/ws-create.js')), over = {}) {   // `over`: parts of the create's context a suite brings
  let spawned = null;
  const noop = () => undefined;
  const ctx = new Proxy({
    activeSessions: active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: registry, hosts: null, accounts, os, fs, path,
    execFileSync: () => '', ensureDir: (d) => fs.mkdirSync(d, { recursive: true }), SOCKETS_DIR: SOCK, BUFFERS_DIR: BUF, PTY_WRAPPER: W('pty-wrapper.js'), CHAT_WRAPPER: W('chat-wrapper.js'),
    NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: '/opt/bin/claude', EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
    cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '', serverSetting: noop,
    harnessDeclares: (b, k) => k === 'defaultEffort', harnessSetting: (b, k) => (k === 'defaultEffort' ? DEFAULTS.effort : undefined), harnessSpawnSettings: () => ({}),
    integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null, serverNotice: () => 1,
    pty: { spawn: (cmd, args, opts) => { spawned = { cmd, args, env: opts.env || {} }; return { pid: noProcessPid(4242), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
    setupSessionPty: (s, id, p) => { s.pty = p; }, ...over,
  }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
  const noConvo = { map: new Map() };
  const handler = mod.createWsCreateHandler({ ctx, agentEnv: over.agentEnv || (() => ({ PATH: '/usr/bin:/bin', HOME: process.env.HOME })), crashLoopRef: { map: new Map() }, noConvoRef: noConvo,
    execFileAsync: over.execFileAsync || (async () => ({ stdout: '', stderr: '' })), managedClaudeDir: MANAGED, pickCodexThreadCandidate: () => null, getSessionKey: (s) => `${s.backend}:${s.claudeSessionId || s.backendSessionId}`, normalizeComparablePath: (p) => p });
  const handle = async (ws, frame, attached = new Set()) => { spawned = null; await handler(ws, frame, attached); return spawned; };
  return { handle, noConvo, async create(frame) {
    const sent = [], before = new Set(active.keys());
    const sp = await quiet(() => handle({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, JSON.parse(J(frame))));
    const [id, session] = [...active.entries()].find(([k]) => !before.has(k)) || [];
    return { id, session, sp, errs: sent.filter((m) => m.type === 'error').map((m) => m.message || m.code) };
  } };
}
const flag = (x, name) => { const a = (x && x.sp && x.sp.args) || [], i = a.indexOf(name); return i < 0 ? null : a[i + 1]; };
/** what a run was started with, read off its argument list, its environment and the hub's own record of it */
const startOf = (x) => (!x || !x.session ? { none: x ? x.errs.join(' | ') || 'nothing started' : 'no frame' } : {
  permission: x.session.backend === 'codex' ? (x.sp.env.CODEX_WEBUI_PERMISSION_MODE || null) : flag(x, '--permission-mode'), effort: x.session.backend === 'codex' ? x.sp.env.CODEX_WEBUI_EFFORT || null : flag(x, '--effort'),
  account: x.session._accountId || null, name: x.session.name, given: x.session._nameExplicit === true });
/** the real ws handler over `active`: `send(m)` = one message of a page; `exited` = the ids it told the pages ended */
function wsDoor(active, WSH = require(path.join(REPO, 'src/ws-handler.js')), over = {}) {
  const exited = [], hears = new Set();
  const ctx = new Proxy({ activeSessions: active, WS_OPEN: 1, adapterRegistry: registry, BUFFERS_DIR: BUF, SOCKETS_DIR: SOCK, DTACH_CMD: '/stub/dtach', NODE_CMD: '/n/node', fs, path, os, telemetry: { record() { } },
    serverNotice: () => 1, activeSessionsPayload: () => [], broadcastActiveSessions() { }, refreshWebuiPids() { }, deleteSessionMeta() { }, readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true),
    broadcastToSession: (s, id, m) => { if (m && m.type === 'exited') { exited.push(id); for (const f of hears) f(m); } }, readLayouts: () => ({}), writeLayouts() { }, ...over }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } }, h = {};
  const said = [], sock = { readyState: 1, bufferedAmount: 0, send(text) { if (said.push(text) > 200) said.shift(); }, on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
  WSH.registerWsHandler(wss, ctx); wss.clients.add(sock); on.connection(sock);
  return { exited, hears, sock, said, send: (m) => h.message(J(m)) };   // `said`: the last frames that page was sent
}

const PAGE_HUB = loadHandler();   // (the pages' own hub: its frames are kept, never answered)
function page(install, door, rows, { cfg = {}, app = {}, sidebar = {} } = {}) {   // `cfg` = what is saved with every conversation; `app` / `sidebar` = a suite's own parts
  const P = pageOn(hub(PAGE_HUB, DOC({ 'desk-v': [] }), { alive: [S, T] }), install, 'desk-v', { attachMs: 60000 });
  class Life { } install(Life);
  for (const k of ['resumeSession', 'createSession', '_windowPending', '_snapshotWinBounds', '_seatAgain', '_placeCarried', '_reopenWin', '_reopenedAs', '_attachInRow', '_closeSecondView', '_markResume', '_closeFenced', '_fenceSays', '_winIs', '_pendingResumeWin', '_openStartNow', '_runStandsWays',
    'restartConversationInPlace', '_respawnAfterExit', '_poolBoundRestart', '_poolBoundRowOf']) if (Life.prototype[k]) P.app[k] = Life.prototype[k].bind(P.app);
  Object.assign(P.app, { isMobile: false, _viewIntoWindow: () => null, _getBackendSessionDefaults: () => ({ ...DEFAULTS }), ...app });
  Object.assign(P.app.sidebar, { _allSessions: rows, getSessionConfig: () => ({ ...cfg }), _getSessionTasks: () => [], getCustomName: () => null, refresh() { }, ...sidebar });
  P.creates = [];
  P.app.ws.request = (m) => { if (m && m.type === 'create') P.creates.push(JSON.parse(J(m))); return () => { }; };
  door.hears.add((m) => P.app.ws._told?.(m));
  const told = new Set(); P.app.ws.onGlobal = (f) => { told.add(f); }; P.app.ws.offGlobal = (f) => { told.delete(f); }; P.app.ws._told = (m) => { for (const f of [...told]) f(m); };
  P.kills = [];
  P.app.killSession = (id, cid) => { P.kills.push(id); quiet(() => door.send({ type: 'kill', sessionId: id, backendSessionId: cid })); };
  return P;
}
return { SOCK, BUF, CWD, registry, SUB, POOL, ACCOUNTS, accounts, DEFAULTS, creator, flag, startOf, wsDoor, page };
}
