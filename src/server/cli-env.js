'use strict';
// CLI ENVIRONMENT (decomposition #14): X display detection + xauth
// stabilization (clipboard image paste), the adapter registry, CLI capability
// probes (PERMISSION_MODES / EFFORT_LEVELS / --name support), and the model
// registry (known baseline + passive discovery via noteModelSeen +
// /v1/models refresh). Extracted VERBATIM. ORCH tier.
const https = require('https');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, execFileSync } = require('child_process');
const { createAdapterRegistry } = require('../adapters');
const { createCliCmds } = require('./cli-cmd.js');
const { capsOf, setVerifiedCap } = require('../backend-caps');
const { LETTERS_FLAG } = require('../harnesses/claude-transport.js');   // PURE
const { codexFenceAnswer } = require('../codex-permission-table.js');   // PURE: what the check of codex's sandbox said
const { realCliRefusal } = require('../machine-probes'); // B-ec25: no self-found agent CLI is started under VS_NO_REAL_CLI=1
const SR = require('../store-read.js');   // B-f276 (s1126): the learned models list's read answers through the law
const HOLD = require('../store-read-hold.js');   // …and its hold: a failed or torn read held, read again off the loop

/** THE predicate "this harness's STORE is broken", or null. Module scope on
 *  purpose: /api/home (harnessAvailability) and the live harness-store-updated
 *  push must answer it the SAME way, and they used to be twins that disagreed.
 *
 *  A store that is deliberately OFF is NOT broken. The old /api/home half also
 *  fired on "not ready AND the keeper's autostart flag is off" — only ever true
 *  for the ops kill switch while autostart defaulted ON. The moment the OpenCode
 *  background service became an opt-in PLUGIN (DEFAULT OFF, 2026-09-07), that
 *  became the NORMAL shipped state reporting a store FAILURE, and the client's
 *  "a park must never be silent" handler popped a RED ERROR TOAST on every
 *  single page load: on a fresh instance, after the user answered "Not now",
 *  and on instances that never had OpenCode at all. Exactly the every-boot nag
 *  the passive sidebar row exists to avoid.
 *
 *  So only a PARK — the crash loop or the 2.369.50 runaway kill — is a
 *  failure. "Off because nobody turned it on" (and "off because ops set
 *  VIBESPACE_OPENCODE_SERVE=0") travels as `row.service`, and is shown
 *  passively by the sidebar's hidden-history row and the ⚙ → Plugins card.
 *  @param st optional snapshot the caller already has (the push has one). */
function storeFailureReason(h, st = null) {
  try {
    const s = st || h?.store?.serveState?.();
    if (!s || !s.parked) return null;
    if (s.otherStands) return null;   // (a program of another generation is no broken store: its card and the list say it)
    const why = h?.store?.unavailableReason ? String(h.store.unavailableReason()) : '';
    return why || s.lastError || null;
  } catch { return null; }
}

function create({ rootDir, CLAUDE_CMD_RAW, CODEX_CMD_RAW, resolveCmd,
  getOAuthToken, usagePollingEnabled, refreshHarnessModels, broadcast = null,
  getTelemetry = () => null, getPlugins = () => null, getHeldPtyIds = () => [], serverSetting = () => undefined }) {
  const USAGE_CACHE_DIR = path.join(rootDir, 'data', 'usage-cache');
// ── X display detection (Linux clipboard / xclip) ──
// THE PROBE LIVES IN src/x-env.js (主开发 r7294 / r7303, lane hub-loop-stalls): never on the hub's loop — no synchronous child, ONE
// deadline for the whole probe, a socket nobody listens on costs no child, every child through the hub's starter with its service
// env plus DISPLAY / XAUTHORITY. X_ENV stays the ONE mutable object (ws-handler and app.locals hold references to it, so a refresh
// propagates everywhere — new spawns + the paste route — without rewiring); it holds the inherited pair until the first probe lands,
// and a local conversation's start awaits that landing (X_ENV.ready(), src/ws-create.js). refreshXEnv() answers a promise: one
// probe at a time. A suite's own resolveCmd (a stand-in) still names the tools; the hub's own (cli-cmd's SYNCHRONOUS lookup) is
// never asked here — the probe takes its async twin (the starter's which).
const XE = require('../x-env.js').createXEnv(resolveCmd && resolveCmd !== require('./cli-cmd.js').resolveCmd ? { resolveTool: async (name) => resolveCmd(name) } : {});
const X_ENV = XE.X_ENV;
function refreshXEnv() { return XE.refresh(); }
const detectXDisplay = XE.detect, stabilizeXAuth = XE.stabilize;   // promises now; their names kept on the export line
const CLAUDE_CMD = CLAUDE_CMD_RAW.startsWith('/') ? CLAUDE_CMD_RAW : resolveCmd(CLAUDE_CMD_RAW);
const CODEX_CMD = CODEX_CMD_RAW.startsWith('/') ? CODEX_CMD_RAW : resolveCmd(CODEX_CMD_RAW);
// codex 0.153 thread/read fallback (B-21e4 item 5): the codex store's warmTranscript may run ONE
// bounded `codex app-server` read for a thread with no rollout file here — wired where the
// command is resolved (disabled when codex is absent; server.js stays bootstrap-sized)
require('../codex-thread-read').configure({ codexCmd: CODEX_CMD || null, enabled: !!CODEX_CMD });
const CLAUDE_SUBSCRIPTION_LOGIN_HELPER = path.join(rootDir, 'data', 'bin', 'vibespace-claude-subscription-login.mjs');
const CODEX_LINUX_SANDBOX_CMD = resolveCmd('codex-linux-sandbox');
// FUNCTIONAL probe (2.369.17): the PATH lookup above said "not found" on every
// npm install (the vendor dir ships only `codex`; the sandbox is the main
// binary re-exec'd), so TERMINAL codex at 'default' silently ran
// danger-full-access while CHAT was sandboxed. Assume supported until the
// async `codex sandbox -- true` answers; only a check that ANSWERED no flips
// the adapter to the degraded path (row B-73e4 (d): no answer is no «no»).
const CODEX_SANDBOX_SUPPORTED = true;
function probeCodexSandbox(registry) {
  if (process.platform !== 'linux' || !CODEX_CMD) return;
  const notRun = realCliRefusal('codex', { cmd: CODEX_CMD });   // B-ec25: assumed supported, as before any probe answers
  if (notRun) { console.log(`[cli-probe] codex sandbox -- true ${notRun} (the sandbox is assumed supported)`); return; }
  const ad = registry.get('codex');
  // (row B-73e4: kept while it runs, for the judge of a key's mode, which reads the same answer as the start behind it. IT ENDS, ONCE, WHATEVER COMES: a program that cannot be
  // started is partly thrown at execFile's caller and never told to its callback, and one that does not end when its time runs out leaves the callback waiting; both are no answer)
  const asked = new Promise((done) => {
    let told = false, child = null;
    const end = (err) => {
      if (told) return;
      told = true; clearTimeout(bound);
      const { works, why } = codexFenceAnswer(err);
      if (ad?.config && works !== null) ad.config.codexSandboxSupported = works;
      if (ad?.config) ad.config.codexSandboxAnswer = works;   // the ANSWER stands beside what a start assumes: none, or nobody asked = no answer, and a team has Codex on a yes alone (src/team-ceiling.js `fence`)
      if (works === false) console.log(`[codex] the sandbox does not work on this machine (its check answered: ${why}); a terminal runs without it, a read-only chat starts as default`);
      else if (works === null) console.log(`[codex] the check of the sandbox gave no answer (${why}); the sandbox is assumed to work`);
      done();
    };
    const bound = setTimeout(() => { try { if (child) child.kill('SIGKILL'); } catch { } end({ killed: true }); }, 21000); bound.unref();   // (the soft signal of its time limit was not heard: it is ended by its own handle)
    try { child = execFile(CODEX_CMD, ['sandbox', '--', 'true'], { timeout: 20000, env: { ...process.env, CODEX_HOME: process.env.CODEX_HOME || path.join(os.homedir(), '.codex') } }, end); } catch (e) { end(e); }
  });
  if (ad?.config) ad.config.codexSandboxAsked = asked;
}
// ACP harnesses (S8): each descriptor names its executable; resolve it ONCE
// here (null = not installed → the New Session dialog hides the backend and a
// create fails loudly). Env override per harness: <ID>_CMD (OPENCODE_CMD).
const { list: listHarnesses, isBuiltin: isBuiltinHarness } = require('../harnesses');
const ACP_COMMANDS = {};
const ACP_RAW = {}; // what the spawn-time re-resolve asks for (B-a18e)
for (const h of listHarnesses()) {
  const exe = h.acp || h.exe; // an ACP agent, or a non-ACP agent executable (antigravity's `agy`)
  if (!exe) continue;
  const raw = process.env[h.id.toUpperCase().replace(/-/g, '_') + '_CMD'] || exe.command;
  ACP_COMMANDS[h.id] = raw.startsWith('/') ? raw : (resolveCmd(raw) || null);
  ACP_RAW[h.id] = raw;
}
const adapterRegistry = createAdapterRegistry({
  claudeCmd: CLAUDE_CMD,
  codexCmd: CODEX_CMD,
  codexSandboxSupported: CODEX_SANDBOX_SUPPORTED,
  chatWrapper: path.join(rootDir, 'data', 'bin', 'chat-wrapper.js'),
  codexChatWrapper: path.join(rootDir, 'data', 'bin', 'codex-chat-wrapper.js'),
  acpWrapper: path.join(rootDir, 'data', 'bin', 'acp-wrapper.js'),
  acpCommands: ACP_COMMANDS,
  ptyWrapper: path.join(rootDir, 'data', 'bin', 'pty-wrapper.js'),
  buffersDir: path.join(rootDir, 'data', 'session-buffers'),
});
// SPAWN-TIME RE-RESOLVE (B-a18e): the paths above are the BOOT answer; a spawn
// whose path has gone (an Update restart inside an installer's window) asks
// once more and hands the new path to the adapter ⇒ src/server/cli-cmd.js
const cliCmds = createCliCmds();
cliCmds.register('claude', { name: CLAUDE_CMD_RAW, current: CLAUDE_CMD, apply: (p) => { const ad = adapterRegistry.get('claude'); if (ad) ad.config.claudeCmd = p; askSwitches(p); } });
cliCmds.register('codex', { name: CODEX_CMD_RAW, current: CODEX_CMD, apply: (p) => { const ad = adapterRegistry.get('codex'); if (ad) ad.config.codexCmd = p; require('../codex-thread-read').configure({ codexCmd: p, enabled: true }); } });
for (const id of Object.keys(ACP_COMMANDS)) {
  cliCmds.register(id, { name: ACP_RAW[id], current: ACP_COMMANDS[id], apply: (p) => { ACP_COMMANDS[id] = p; const ad = adapterRegistry.get(id); if (ad) ad.config.command = p; } });
}
/** Installed-state per harness for the client (New Session backend picker).
 *  ACP harnesses also carry their RUNTIME-VERIFIED feature caps (S9: opencode
 *  fork = the serve OpenAPI evidence) so the client's BACKEND_META merges the
 *  verdict instead of shipping a guess. */
function harnessAvailability() {
  return listHarnesses().map((h) => {
    // B-544d: an ACP / exe harness the login shell found NO program for leaves the New Session picker too (a create is refused)
    const row = { id: h.id, label: h.label, kind: h.kind, installed: (h.acp || h.exe) ? !!ACP_COMMANDS[h.id] && !(cliCmds.census(h.id) || {}).missing : true, ...(h.acp ? { caps: { fork: !!capsOf(h.id).fork } } : {}) };
    // `cli` (B-df40 part 2): did this harness's CLI RESOLVE on this machine? `installed` keeps claude/codex/shell
    // listed in the New Session picker whatever the PATH says; the Settings window hides a harness's section
    // (`when: { harness }`) only on this fact. B-544d: THE LOGIN SHELL'S VERDICT once it was asked (it found no
    // program ⇒ absent, though the boot path is absolute), else the boot fact (an absolute path; an ACP / exe harness's
    // bare name stays present until its shell is asked, as before) — read, never asked, here (cli-cmd.js resolvedHere).
    row.cli = cliCmds.resolvedHere(h.id, { unaskedBare: !!(h.acp || h.exe) });
    // A harness whose STORE is BROKEN must say so where the user looks (the
    // 2.369.42 runaway burned for two hours in silence) — the ONE predicate,
    // shared with the live push below (see storeFailureReason).
    const failed = storeFailureReason(h);
    if (failed) row.storeReason = failed;
    // A harness whose store runs behind a CONTROL PLUGIN declares it
    // (store.servicePlugin); the client needs enabled/prompted to decide
    // whether to show the first-use prompt and the "history is hidden" row.
    if (h.store?.servicePlugin) { try { row.service = getPlugins()?.serviceState?.(h.store.servicePlugin) || null; } catch { row.service = null; } }
    // A CONTRIBUTED harness (register(), plugin tier-5) ships its settings
    // table to the client, which derives its Settings section from it
    // (design-harness-settings §7); built-ins are already in the bundle.
    if (h.settings && !isBuiltinHarness(h.id)) row.settings = h.settings;
    return row;
  });
}
// ── OpenCode serve locator (S9, B-03f2): the opencode harness's STORE facts
// come from ONE `opencode serve` instance per VibeSpace — reused from
// data/opencode-serve.json when it still answers, else started LAZILY on the
// first discovery (never at boot) under agentEnv(), kept by the module's own
// keeper (backoff, parked after 5 crashes, stopped on exit). The fork verdict
// from its OpenAPI flips capsOf('opencode').fork and is BROADCAST so open
// clients learn it without a reload (the cache-invalidation-must-notify law).
// Autostart is DEFAULT OFF (owner decision 2026-09-07): the switch is the
// built-in 'opencode-serve' PLUGIN the user enables deliberately. The decision
// itself lives ONCE, in the shared module (decideAutostart): the ops override
// VIBESPACE_OPENCODE_SERVE=0/1 wins, else the plugin record (enabled &&
// desiredUp). Read through a FUNCTION so enabling the plugin takes effect
// without a restart; reuse of an already-running recorded instance still works
// with autostart off. (The old agents.opencodeServeAutostart setting — retired, src/retired-settings.js — and the
// VIBESPACE_SKIP_AGENT_HOOKS belt are GONE with it — nothing starts a
// third-party daemon on a fresh instance any more, so smokes need no belt.)
const opencodeServeModule = require('../opencode-serve');
const opencodeServeAutostart = () => opencodeServeModule.decideAutostart({
  pluginWantsUp: (() => { try { return !!getPlugins()?.wantsServiceUp?.(opencodeServeModule.SERVICE_PLUGIN_ID); } catch { return false; } })(),
});
let _opencodeStoreReason = null;
/** THE FLOOR between two "the OpenCode store changed" pushes (see onChange).
 *  Deliberately not as small as it could be: each push makes every open client
 *  re-run the /api/sessions discovery sweep, and OUR OWN opencode turns write
 *  the same sqlite the watch lane fires on — a 1s floor turned every live turn
 *  into a 5x poll rate for every browser. 2s still beats the client's own 5s
 *  poll (which is what "live" is measured against) at a bounded cost. */
const OPENCODE_CHANGE_COALESCE_MS = 2000;
const opencodeServe = opencodeServeModule.install({
  dataDir: path.join(rootDir, 'data'),
  command: () => ACP_COMMANDS.opencode || null,
  versionOf: (cmd) => require('./program-version.js').lineOf('opencode', cmd, { PATH: cliCmds.spawnPath('opencode') || '' }),
  env: () => require('../ws-handler').agentEnv(),
  // OPENCODE 2's OWN READER (主开发 r19496): one bounded process of ours a question, begun by the starter, in the empty folder of the service (made once a run). It is told where that program keeps its things, as a chat is: the starter's own
  // environment names no folder but the home, and an instance whose data stands elsewhere would be shown another store
  two: ((folder) => require('../opencode-two.js').readerBy(async ([what, ...args]) => {
    const T = require('../opencode-two.js'), { childStarter, execFileVia } = require('./child-starter.js'), dir = await (folder || (folder = opencodeServeModule.ensureServeCwd(path.join(rootDir, 'data')).then((r) => r.dir, (e) => { folder = null; throw e; })));
    const own = Object.fromEntries(Object.entries(require('../ws-handler').agentEnv()).filter(([k]) => /^(?:XDG|OPENCODE)_/.test(k)));
    const r = await execFileVia(childStarter())(process.execPath, [path.join(__dirname, 'opencode-two-child.js'), ACP_COMMANDS.opencode || '', dir, what, ...args], { timeout: { list: T.LIST_MS, read: T.READ_MS, fork: T.FORK_MS }[what] + 5000, maxBuffer: T.READ_MAX * 2, envAdd: { ...own, PATH: cliCmds.spawnPath('opencode') || process.env.PATH || '' } });
    if (r.err) throw new T.OpencodeTwoError(r.err.late ? 'opencode did not answer' : `opencode did not answer (its reader ended${r.err.code == null ? '' : ` with code ${r.err.code}`})`, { code: 'no-answer' });   // (the starter's own words name a file of node)
    return r.stdout;
  }))(null),
  log: console,
  stopOnExit: true,
  autostart: opencodeServeAutostart,
  // B-460d's remainder (主开发 r1362): the serve STARTS below the hub — the ONE start verdict, read at each start where every other
  // start reads it (the person's `agents.lowerCpuPriority`, through server.js's serverSetting itself), composed by the ONE
  // composer (src/spawn/line.js priorityArgv). Unproven on the real program: the box and the test machines hold no `opencode`
  startPrefix: () => {
    const pri = require('./spawn-priority.js').priorityFor({ serverSetting });   // server.js's ONE serverSetting, handed in (the round's should: no second reader)
    return { argv: require('../spawn/line.js').priorityArgv(pri.priority), fact: pri.fact };
  },
  telemetry: (ev) => { try { getTelemetry()?.record({ kind: 'event', ...ev }); } catch { } },
  // ORPHANED SERVE TERMINALS (S9 remainder round 4). The serve outlives this
  // process: on a SIGKILL/OOM restart — and on ANY restart while the serve was
  // adopted from data/opencode-serve.json, where our exit hook has no child to
  // kill — every serve-owned shell keeps running with no session, no
  // socketPath (a serve pty is deliberately not dtach-restorable) and no window
  // able to reach it. The facts sweep them on the ready edge of each serve
  // PROCESS, keeping every pty this process opened plus every one a live
  // session still holds — which is the only consumer of session._opencodePtyId.
  heldPtyIds: () => { try { return getHeldPtyIds() || []; } catch { return []; } },
  // THE LIVE LANE'S DIRTY SIGNAL IS A CACHE INVALIDATION A CLIENT ALSO CACHES
  // (S9 remainder piece (d), B-eac2): the sidebar holds the merged session
  // list, so "the OpenCode store changed" must NOTIFY — the law, and the only
  // way a conversation another process (a TUI) just touched appears without
  // waiting for that browser's own 5s poll. COALESCED on purpose: a
  // serve-driven turn dirties the cache on every streamed part, and the
  // recomputation itself is single-flight + floored inside the facts, so N
  // clients reacting to one signal still cost ONE listing.
  onChange: (() => {
    let timer = null, pendingReason = null;
    return ({ reason } = {}) => {
      // 'lane' is the SSE/watch connection state changing, not the store;
      // 'messages' is a streamed part of a turn — it moves no row the sidebar
      // shows that the client's own 5s poll will not pick up, and pushing one
      // per delta would make every browser re-run /api/sessions at stream rate
      if (reason === 'lane' || reason === 'messages') return;
      pendingReason = reason || 'store';
      if (timer) return;
      timer = setTimeout(() => {
        const r = pendingReason; timer = null; pendingReason = null;
        try { broadcast?.({ type: 'opencode-updated', kind: 'store', reason: r }); } catch { }
      }, OPENCODE_CHANGE_COALESCE_MS);
      timer.unref?.();
    };
  })(),
  onCaps: (caps) => {
    setVerifiedCap('opencode', 'fork', !!caps.fork);
    try { broadcast?.({ type: 'harness-caps-updated', backend: 'opencode', caps: { fork: !!caps.fork } }); } catch { }
  },
  // the runaway/park state is a USER-VISIBLE fact, not just telemetry: push it
  // the moment it changes so open clients show it without a reload
  onState: (st) => {
    if (st.otherStands && st.autostart && !capsOf('opencode').fork) { setVerifiedCap('opencode', 'fork', true); try { broadcast?.({ type: 'harness-caps-updated', backend: 'opencode', caps: { fork: true } }); } catch { } }   // OpenCode 2 forks by its own protocol (主开发 r19496): nothing of a service is probed for it
    const reason = storeFailureReason(harnessOf('opencode'), st);
    // the READINESS transition matters too (the first-use prompt waits for
    // "starting → running"), so the dedupe key carries it — a bare reason
    // compare would swallow every state change that has no error text
    const key = `${reason || ''}|${st.ready ? 1 : 0}|${st.parkedKind || ''}|${st.otherVersion || ''}|${st.open ? 1 : 0}${st.openAgain ? 1 : 0}${st.outgrown ? 1 : 0}`;   // (…and whether it answers without its word, learnt after the first word that it is up)
    if (key === _opencodeStoreReason) return;
    _opencodeStoreReason = key;
    let service = null;
    try { service = getPlugins()?.serviceState?.(opencodeServeModule.SERVICE_PLUGIN_ID) || null; } catch { }
    try { broadcast?.({ type: 'harness-store-updated', backend: 'opencode', parked: !!st.parked, parkedKind: st.parkedKind || null, ready: !!st.ready, reason, service }); } catch { }
  },
});
function harnessOf(id) { try { return require('../harnesses').get(id); } catch { return null; } }

probeCodexSandbox(adapterRegistry);

// Parse available permission modes, effort levels, and supported flags from claude --help
let PERMISSION_MODES = ['default', 'acceptEdits', 'auto', 'bypassPermissions', 'dontAsk', 'plan'];
// The effortLevel enum (parsed from `claude --help` below, which lists it on a
// wrapped line: "(low, medium, high, xhigh, max)"). This is the fallback if the
// parse ever fails — keep it matching. NOTE: "ultracode" is deliberately NOT
// here — it's not an effortLevel value but a separate session mode (xhigh +
// dynamic-workflow orchestration), appended as a pseudo-level client-side.
let EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'];
let CLAUDE_SUPPORTS_NAME = false;
// WHICH SWITCHES THIS CLAUDE CODE KNOWS, by its own help (row B-f955: one that does not know LETTERS_FLAG would open no chat at all, and that switch is on for everybody). Read here at the boot, and asked again beside the loop (主开发 r19143) where another
// program is adopted (cliCmds' `apply`), and at the version tick (global.__vsCliBinary) where the version is another or no answer came yet. `switches`: whose answer the adapter holds. Until a program that was just found has answered, no letters are asked of it.
// Where it cannot take them the journal says so, once for each such program: the setting stands on, and nothing else would tell why a reply still comes a paragraph at a time
const switches = { cmd: CLAUDE_CMD, version: null, read: false, asking: null, n: 0, said: null };
const claudeKnows = (k) => Object.assign(adapterRegistry.get('claude').config, k);
function noteSwitches(help) {
  switches.read = !!help;
  if (help) claudeKnows({ supportsName: /--name\b/.test(help), supportsLetters: help.includes(LETTERS_FLAG) });   // (no answer: what is held stands)
  const line = adapterRegistry.get('claude').config.supportsLetters || !path.isAbsolute(String(switches.cmd || '')) ? null : `[cli-probe] claude at '${switches.cmd}' ${help ? `does not know ${LETTERS_FLAG}` : 'gave no answer to --help'} — its chats show each reply a paragraph at a time, whatever the setting says (asked again ${help ? 'when its version is another' : 'within 15 minutes'})`;
  if (line && line !== switches.said) console.log(line);
  switches.said = line;
}
/** its `--help`, asked of the hub's starter as the version tick asks `--version`: no start from this process, and nobody waits for it, so its bound is wide → the text · null: no answer */
const helpOf = (cmd) => Promise.resolve().then(() => require('./child-starter.js').childStarter().run(cmd, ['--help'], { timeoutMs: 20000, capture: true, maxBuffer: 1024 * 1024, envAdd: {} }))
  .then((r) => (r && r.started !== false && !r.unknown && !r.timedOut && !r.overflow && r.code === 0 ? String(r.stdout || '') : null), () => null);
function askSwitches(cmd, version = null) {
  const S = switches, other = cmd !== S.cmd;
  if (!cmd) return null;
  if (!other && (S.read || S.asking) && (!version || !S.version || version === S.version)) { S.version = S.version || version; return S.asking; }
  if (other) { S.read = false; claudeKnows({ supportsLetters: false }); }
  S.cmd = cmd; S.version = version;
  const n = ++S.n;
  if (!path.isAbsolute(cmd) || realCliRefusal('claude', { cmd })) { S.asking = null; return null; }   // (no program here; B-ec25: said at the boot)
  S.asking = helpOf(cmd).then((help) => { if (n === S.n) { S.asking = null; noteSwitches(help); } });
  return S.asking;
}
claudeKnows({ supportsName: false, supportsLetters: false });
const HELP_NOT_RUN = CLAUDE_CMD ? realCliRefusal('claude', { cmd: CLAUDE_CMD }) : null;   // B-ec25: the modes, levels and what flags it knows keep the defaults above
if (HELP_NOT_RUN) console.log(`[cli-probe] claude --help ${HELP_NOT_RUN} (permission modes, effort levels and --name support keep their defaults)`);
else try {
  const help = execFileSync(CLAUDE_CMD, ['--help'], { encoding: 'utf-8', timeout: 5000 });
  const permMatch = help.match(/--permission-mode.*choices:\s*(.+)\)/);
  if (permMatch) {
    PERMISSION_MODES = permMatch[1].match(/"([^"]+)"/g)?.map(s => s.replace(/"/g, '')) || PERMISSION_MODES;
  }
  // --effort <level>  Effort level ... (low, medium, high, max)
  const effortMatch = help.match(/--effort\s+\S+\s+[^(]*\(([^)]+)\)/);
  if (effortMatch) {
    EFFORT_LEVELS = effortMatch[1].split(',').map(s => s.trim()).filter(Boolean);
  }
  CLAUDE_SUPPORTS_NAME = /--name\b/.test(help);
  noteSwitches(help);
} catch { noteSwitches(null); }
// Discover available models per backend (cached, refreshed periodically)
const CLAUDE_MODEL_ALIASES = [
  { id: '', label: 'Default' },
  { id: 'fable', label: 'fable (latest, 200k)' },
  { id: 'fable[1m]', label: 'fable[1m] (latest, 1M context)' },
  { id: 'opus', label: 'opus (latest, 200k)' },
  { id: 'opus[1m]', label: 'opus[1m] (latest, 1M context)' },
  { id: 'sonnet', label: 'sonnet (latest)' },
  { id: 'sonnet[1m]', label: 'sonnet[1m] (latest, 1M context)' },
  { id: 'haiku', label: 'haiku (latest)' },
];
// Known GA full model ids — the BASELINE the dropdown always carries.
// The passive statusline discovery only learns models that have SERVED a
// LOCAL TERMINAL session here (real report: the list held Opus 4.8 —
// once seen — but never Opus 5), and the /v1/models fetch is §ban-safety
// opt-in. A new tier ships → add it here (same convention as the aliases).
// No context-size claims on these labels: a full id can serve the long
// context (a claude-opus-5 session was observed at 222k/1M under an old
// "(200k)" label) — the status bar derives the real window from usage.
const CLAUDE_KNOWN_MODELS = [
  { id: 'claude-fable-5', label: 'Fable 5' },
  { id: 'claude-fable-5-1', label: 'Fable 5.1' },
  // Fable 5.2 (2026-11-09): the `fable` alias names it only from CLI 2.1.321 on (2.1.319 resolves `fable` to 5.1, measured);
  // this full id reaches the API from any CLI (2.1.319 sends it as given). test-pricing-tiers §4 = the census of the
  // Fable family across the model-id tables (this list, the price rows, the family / cap lane, the lock, the echo).
  { id: 'claude-fable-5-2', label: 'Fable 5.2' },
  // …and its [1m] form as its OWN row: 2.1.319 does not know 5.2, so the bare id runs there with the CLI's unknown-model defaults (a
  // 200k window, 32k output — measured on a loopback mock); `claude-fable-5-2[1m]` gets the 1M window. Without this row the provider's
  // resolveModel matched the bare row and dropped the suffix (src/model-providers.js sameModel ignores [1m]).
  { id: 'claude-fable-5-2[1m]', label: 'Fable 5.2 [1m]' },
  { id: 'claude-opus-5', label: 'Opus 5' },
  { id: 'claude-sonnet-5', label: 'Sonnet 5' },
  { id: 'claude-haiku-4-5-20251001', label: 'Haiku 4.5' },
];
// Served-model passive discovery: EVERY session's assistant records name the
// model that actually served — feed the same __models__.json the statusline
// hook writes, so chat/remote sessions teach the dropdown too (both writers
// preserve-merge; ingestPassiveModels picks it up within ~30s).
const _modelsSeenRam = new Set();
// (B-f276, lane lg-providers s1126) THE LIST's READ, by the store-read law through the family's hold (src/store-read-hold.js — as the
// login-expiry store's): data merges, missing starts the list; a read that FAILS, or bytes that do not parse, HOLD the list: nothing
// is written over it and NOTHING more is read on a sighting's road while it is held (the ids seen meanwhile wait in _modelsPending).
// The hold reads again OFF the loop on store-read's ladder and keeps torn bytes aside off the loop (once per content); at its lift the
// waiting ids are merged and written. A lift from torn bytes (or a file gone meanwhile) starts a fresh list and forgets what this
// process had learned, so every model is learned again at its next sighting. Nothing synchronous is added: one read and one write.
const _modelsPending = new Set();
let _modelsHold = null;
const modelsFile = () => path.join(USAGE_CACHE_DIR, '__models__.json');
const modelsLabel = (id) => CMC.nameOfId(id);
// (r5060 (b)) WHOLE OR NOT AT ALL, OFF THE LOOP: the list is THE STORE WRITER's (src/store-writer.js — its temp, write and rename on
// its own thread, the bytes made at the write from the newest list; a failed write said by the writer and written again; one owed at
// a stop written by the hub's exit). A reader (the statusline hook) never meets a half-written list it could take as torn, and the
// hub's own read takes what the writer still OWES first (a sighting right after another reads the newest list, never the older file)
let _modelsList = null;
const modelsWriter = () => require('../store-writer.js').storeWriter();
let _modelsAppeared = false;   // (r5110) the writer refused an exclusive write — a file appeared: its owed bytes are the REFUSED list, not the file's
function modelsOwed(file) { if (_modelsAppeared) return null; try { const w = modelsWriter(); return typeof w.owed === 'function' ? w.owed(file) : null; } catch { return null; } }
// (r5110) A LIST READ MISSING IS WRITTEN EXCLUSIVELY (the store writer's door, B-f276 1b): a file that appeared since — the statusline
// hook's — is kept as it is, never written over; the writer answers onWritten(false, EEXIST) and the ids this write carried are
// forgotten here, so their next sighting reads the file that appeared and merges into it (a read that answered DATA writes as before)
// (r5157) THE EXCLUSIVE MARK IS STICKY from a «missing» read until the first landing or its refusal: a second sighting inside that wait
// reads the hub's OWN owed list as «data» — it never turns the door off, so the first write still never lands over a list the hook
// wrote meanwhile. A refusal whose file is later removed: the next «missing» read clears the writer's «appeared» first, then writes
// exclusively again (before, the writer dropped every later write while «appeared» stood)
let _modelsExclusive = false;
function writeModels(list, { exclusive = false } = {}) {
  _modelsList = list;
  let w, file; try { w = modelsWriter(); file = modelsFile(); } catch { return false; }   // no writer: nothing written (the id is asked again)
  // THE ORDER IS LOAD-BEARING (r5300): the clearing call below has no producer of its own, so the writer ALSO queues a NON-exclusive
  // write of the old bytes (schedule() only arms a timer; post() reads s.exclusive when it makes the job) — safe ONLY because the
  // exclusive dirty() at the end of this function follows IN THE SAME TURN and sets exclusive again before any job leaves. Never split
  // the two (a writer verb that clears «appeared» without dirtying would be the clean form). A clear that throws leaves «appeared»
  // standing: the writer then drops this function's write (and says so) until a later «missing» read's clear succeeds — dirty() does
  // not throw today.
  if (exclusive && _modelsAppeared) { try { w.dirty(file, { exclusive: false }); _modelsAppeared = false; } catch { /* «appeared» stands: the writer drops this write */ } }   // the file that appeared is gone: the writer's «appeared» cleared
  if (exclusive) _modelsExclusive = true;
  const excl = _modelsExclusive;
  const answered = (ok, err) => {
    if (ok) { _modelsExclusive = false; return; }   // landed: the file is the hub's own now
    if (err && err.code === 'EEXIST') { _modelsExclusive = false; _modelsAppeared = true; for (const m of _modelsList || []) if (m && m.id) _modelsSeenRam.delete(m.id); }
  };
  if (!excl) _modelsAppeared = false;   // this write took the file in (its read answered data): the writer's owed bytes are ours again
  try { w.dirty(file, { name: 'models.write', exclusive: excl, onWritten: answered, produce: () => JSON.stringify(_modelsList) }); return true; } catch { return false; }
}
function modelsHoldOf() {
  if (_modelsHold) return _modelsHold;
  const file = modelsFile();
  _modelsHold = HOLD.create({ file, valid: Array.isArray, code: 'models_unread', aside: (m) => file + '.corrupt-' + m,
    words: (h) => `the list of models VibeSpace learned from its conversations could not be read (${h && h.code}) — VibeSpace reads it again by itself every few minutes. Nothing is written over it; the models seen meanwhile are added once it reads`,
    log: (l) => console.warn(`[models] ${l}`),
    onLift: (v, facts) => {
      const list = Array.isArray(v) ? v.slice() : [];
      if (!Array.isArray(v)) { const waiting = [..._modelsPending]; _modelsSeenRam.clear(); for (const id of waiting) _modelsSeenRam.add(id); }
      for (const id of _modelsPending) if (!list.some((m) => m && m.id === id)) list.push({ id, label: modelsLabel(id) });
      if (_modelsPending.size && !writeModels(list, { exclusive: !Array.isArray(v) && !(facts && facts.setAside) })) for (const id of _modelsPending) _modelsSeenRam.delete(id);   // a failed write: tried again at the next sighting; a lift from «missing» writes exclusively
      _modelsPending.clear();
    } });
  return _modelsHold;
}
function noteModelSeen(id) {
  if (!id || typeof id !== 'string' || id === '<synthetic>' || _modelsSeenRam.has(id)) return;
  _modelsSeenRam.add(id);
  if (_modelsHold && _modelsHold.held()) { _modelsPending.add(id); return; }   // HELD: no read on this road; the hold's lift writes it
  try {
    const fp = modelsFile();
    let read; const owed = modelsOwed(fp); if (owed != null) read = { text: owed }; else try { read = { text: fs.readFileSync(fp, 'utf-8') }; } catch (e) { read = { error: e }; }
    const a = SR.storeAnswer(read, { valid: Array.isArray });
    const st = modelsHoldOf().start(a);
    if (st !== 'data' && st !== 'missing') { _modelsPending.add(id); return; }
    const list = st === 'data' ? a.value : [];
    if (!list.some((m) => m && m.id === id)) {
      list.push({ id, label: modelsLabel(id) });
      if (!writeModels(list, { exclusive: st === 'missing' })) _modelsSeenRam.delete(id);   // a write that failed: tried again at the next sighting
    }
  } catch { }
}
// THE INSTALLED CLAUDE CODE'S OWN CATALOG FIRST (lane cli-update-needs-nothing): src/server/cli-model-catalog.js reads the
// binary the sessions spawn (never runs it) and hands its view here — per family the catalog's latest id + every id the list
// above names, each with its [1m] form, labelled and sized by the CLI; the aliases labelled by what they mean on THIS CLI.
// The two hand lists are the SEED. A binary whose catalog cannot be read: the newest list an earlier build stated stands, its alias
// rows without a claim (`view.kept`, 主开发 r15168); no build ever stated one ⇒ the two lists as they are.
const CMC = require('../claude-model-catalog.js');
let claudeCatalogView = null;
const claudeRows = () => CMC.menuRows(claudeCatalogView, CLAUDE_MODEL_ALIASES, CLAUDE_KNOWN_MODELS);
const AVAILABLE_MODELS = {
  claude: claudeRows(),
  codex: [{ id: '', label: 'Default' }],
};
for (const id of Object.keys(ACP_COMMANDS)) AVAILABLE_MODELS[id] = [{ id: '', label: 'Default' }];
// ACP harnesses learn their model list from the AGENT (session config
// options at session/new) — the stdout consumer feeds it here so the
// dropdowns/settings offer what the agent actually serves (union, in-memory).
function noteHarnessModels(backend, models) {
  if (!backend || !Array.isArray(models) || !models.length || !(backend in ACP_COMMANDS)) return;
  const cur = new Map((AVAILABLE_MODELS[backend] || []).filter((m) => m && m.id).map((m) => [m.id, m]));
  for (const m of models) if (m && m.id) cur.set(String(m.id), { id: String(m.id), label: m.label || String(m.id) });
  AVAILABLE_MODELS[backend] = [{ id: '', label: 'Default' }, ...cur.values()];
}
const CMCS = require('./cli-model-catalog.js');
global.__vsCliBinary = (o) => { if (o) askSwitches(o.cmd, o.version || null); return CMCS.noteBinary(o); }; // oat-file-sync's --version tick tells it which binary the sessions spawn
let claudeBaseIds = new Set(AVAILABLE_MODELS.claude.map((r) => r.id));
let claudeBehind = [];   // rows from elsewhere that wait behind a base row of the same id (CMC.rejoined)
CMCS.onView((view) => {
  claudeCatalogView = view;
  // the recomputed base + every row that came from elsewhere (the /v1/models fetch, the passive ingest of served models):
  // a catalog read never drops them (acceptance r1, smaller 1)
  const base = claudeRows(), now = CMC.rejoined(base, { prev: AVAILABLE_MODELS.claude, was: claudeBaseIds, behind: claudeBehind });
  claudeBehind = now.behind;
  claudeBaseIds = new Set(base.map((r) => r.id));
  AVAILABLE_MODELS.claude = now.rows;
  // THE NOTIFY LAW (smaller 2): one dirty signal per recomputation — every client re-reads /api/available-models once
  try { broadcast?.({ type: 'available-models-dirty', backend: 'claude' }); } catch { }
});
// LAW A (acceptance r1): what the hub read is in force from the first answer after a restart — the ledger is loaded here,
// at create, before any --version tick (no re-read)
try { CMCS.boot({ dataDir: path.join(rootDir, 'data') }); } catch { }
try { require('./cli-level-reported.js').boot({ dataDir: path.join(rootDir, 'data'), log: (m) => console.log(m) }); } catch { }   // B-24e2: what the paired machines read of their own binaries
function refreshAvailableModels() {
  // /v1/models accepts both auth schemes now (OAuth needs Bearer + the oauth
  // beta header — it used to 401, fixed server-side ~2026-06). The old
  // bootstrap endpoint's additional_model_options now returns null, so
  // /v1/models is the single source for full model IDs; CLI aliases
  // (fable/opus/sonnet/haiku) stay hardcoded since they're CLI-side names.
  function fetchModels(token, useOAuth) {
    const headers = { 'anthropic-version': '2023-06-01' };
    if (useOAuth) {
      headers['Authorization'] = 'Bearer ' + token;
      headers['anthropic-beta'] = 'oauth-2025-04-20';
    } else {
      headers['x-api-key'] = token;
    }
    const req = https.request('https://api.anthropic.com/v1/models?limit=100', {
      method: 'GET', headers,
    }, (res) => {
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => {
        try {
          const data = JSON.parse(body);
          if (data.data?.length) {
            const models = data.data.map(m => {
              const ctx = m.max_input_tokens >= 1000000 ? '1M' : m.max_input_tokens >= 200000 ? '200k' : Math.round(m.max_input_tokens / 1000) + 'k';
              return { id: m.id, label: `${m.display_name || m.id} (${ctx})` };
            });
            const base = claudeRows();
            claudeBehind = CMC.behindOf(base, models);
            AVAILABLE_MODELS.claude = CMC.withKeyRows(base, models);
          } else if (res.statusCode !== 200) {
            console.warn(`[models] /v1/models failed: HTTP ${res.statusCode}`);
          }
        } catch {}
      });
    });
    req.on('error', () => {});
    req.end();
  }

  // §ban-safety: a /v1/models fetch with the OAuth (subscription) token is the
  // same off-CLI background-call pattern as the usage poll, so it's gated behind
  // the SAME opt-in. Default OFF → the dropdown falls back to the hardcoded CLI
  // aliases (fable/opus/sonnet/haiku[+1m]); only full model IDs are missed, and
  // "Custom…" still lets you type one. An API KEY (sanctioned) is always used.
  // B-9dd0: a hub a SUITE boots (VS_NO_REAL_CLI=1 — the test machines' runner, a suite's scratch hub) asks no vendor: an
  // inherited ANTHROPIC_API_KEY never sends it to api.anthropic.com (the dropdown keeps the CLI aliases; the harness lists stand)
  const apiKey = process.env.ANTHROPIC_API_KEY || null;
  if (process.env.VS_NO_REAL_CLI === '1') {
    // nothing from the vendor under a suite
  } else if (apiKey) {
    fetchModels(apiKey, false);
  } else if (usagePollingEnabled()) {
    getOAuthToken((oauthToken) => { if (oauthToken) fetchModels(oauthToken, true); });
  }
  refreshHarnessModels();
}

  return { X_ENV, detectXDisplay, refreshXEnv, stabilizeXAuth, adapterRegistry,
    CLAUDE_CMD, CODEX_CMD, CODEX_LINUX_SANDBOX_CMD, CODEX_SANDBOX_SUPPORTED,
    CLAUDE_SUBSCRIPTION_LOGIN_HELPER, CLAUDE_SUPPORTS_NAME, PERMISSION_MODES,
    EFFORT_LEVELS, CLAUDE_MODEL_ALIASES, CLAUDE_KNOWN_MODELS, AVAILABLE_MODELS,
    noteModelSeen, modelsHeld: () => (_modelsHold ? _modelsHold.held() : null), modelsReadAgain: () => (_modelsHold ? _modelsHold.again() : Promise.resolve(false)), refreshAvailableModels, ACP_COMMANDS, harnessAvailability, noteHarnessModels, opencodeServe, cliCmds };
}
// The declared-extras gate (ultracode rides only when the CLI parsed xhigh) lives in the PURE src/harness-efforts.js
// since lane effort-menu-per-harness: /api/session-options answers each harness its OWN levels + extras per backend.
const { effortExtrasFor } = require('../harness-efforts.js');
module.exports = { create, storeFailureReason, effortExtrasFor };
