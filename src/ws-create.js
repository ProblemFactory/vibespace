const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it) — the B-f276 remainder's held refusals
const BY_USE_ASKS = i18nKey('Your default, “{name}”, is paid by use, and only a new conversation starts on it by itself. Pick what this one runs on.');   // row B-6631 (`byUse`)
/**
 * WS 'create' handler (拆分P2): the session-CREATE case family — new session /
 * resume / fork, local + remote (ssh/dial/daemon pipe), account resolution,
 * crash-loop + resume breakers, writer sweep, keeper adoption. Extracted
 * VERBATIM from src/ws-handler.js's switch; the body runs inside a
 * `do { ... } while (0)` so every case-level `break;` keeps its exact
 * pre-extraction meaning (inner loops' breaks are untouched).
 */

const DAY_ONE = require('./day-one.js');   // lane door-day-one-landing: SIGN_IN — a sign-in terminal is not a session row
const LOCKCTX = require('./lock-context.js'); // B-6c55: the context a lock keeps (PURE)
const SFW = require('./settings-file-words.js'); // B-8dcf item two: a person's own settings file at a start (PURE; loaded with the create, never on a pass)
const MANAGED = require('./managed-claude-settings.js'); // lane lg-providers (主开发 23:45Z): a managed key helper outranks every setting a start passes
const BILLPICK = require('./billing-pick.js'); // unit «billing pick alive»: a subscription pick sets the machine's key helper aside (PURE)
const { ensureGitIdentity } = require('./server/git-identity.js');   // lane door-day-one-landing: git's name / email default from the sign-in's account
const { MessageManager } = require('./message-manager');
const WINDOWS = require('./window-standing.js'), STANDING = require('./server/window-standing.js'), OLDER = require('./older-in-place.js');   // row B-0848: which conversation an open Claude terminal runs now (PURE; and the hub's one that asks); an older one that it went on with (PURE)
const { capsOf, worktreeRefusal, worktreeSpawnArgs, toolAllowlistArgs, forkMinterOfSession } = require('./backend-caps');
const { spawnGroupIds } = require('./new-session-spec'); // PURE (lane new-session-form): the Task Groups a new session joins, in selection order
const { get: harnessOf, rewindFilesRoad } = require('./harnesses'); // S9: store-side fork (opencode serve) before the spawn · B-437e U1: the files road
const FC = require('./file-checkpoints.js'); // PURE (row B-437e U1): the files switch's plan at a CLI's start
const { createMessageManager } = require('./normalizers');
const { cwdToProjectDir, findSessionJsonlPathAsync, warmSessionJsonlAsync } = require('./session-store');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { spawnFor } = require('./spawn'); // decoupling wave 2b: the per-transport spawn ladders (local / ssh / dial)
const HOLD = require('./spawn/dial-hold.js'); // PURE (B-fb3d): the way back into a program a paired machine still holds
const { ownWordThere, headThere } = require('./remote-shell');
const { remoteCmdFor, remoteRefusal } = require('./server/remote-cli'); // B-69ec: a paired machine's OWN login shell says where its CLI is
const { sessionSpawnLine, splitExtraArgs, sshChatRoad } = require('./spawn/line'); // PURE (lane antigravity-spawn-argv): THE local session line — node <wrapper> <buf> <meta> <ONE executable> …args + the env; the ssh chat's ONE road verdict (B-3972 r12036 (S1))
const { machineLoginOf, machineLoginKey } = require('./resume-account.js');   // PURE (row B-a69b): whose another machine's own login is, and that as one word
const { heldLoginCard, defaultThereCard, loginThereCard, wayBackOf, endAskedOf, asksRun, paysThere, runVerdict, endWaitOf, startWarning, pressedBy, startedBy, pressed } = require('./spawn/line'); // PURE (row B-9f45): the refusal of a start whose account's folder on that machine holds another account's sign-in
const { clientCaps } = require('./server/session-broadcast.js');   // C3 (r8894): the creator's client entry keeps its page's caps words
const SPRI = require('./server/spawn-priority.js'); // B-460d: the start's CPU priority — a local conversation starts below the hub (nice +5 on the line itself)
const { pipePtyShim } = require('./pty-duck'); // B-ae4b: the R6 pipe duck holds a listener SET (the liveness stamp + the consumer)
const { writerSweepOpts, forkChainEnvAsync } = require('./resume-store'); // descriptor store hooks (writerSweep / forkChain), no id branch
const { runsNow } = require('./window-conversation'); // row B-8c35: which conversation a window's program runs now
const { lockCaptureWanted, captureLockId, captureForkProof, armLockCapture, adoptCapturedId, forkSourceOf, liveForkPending, addressableId, neverTold } = require('./claude-lock-capture'); // the ONE local lock capture (create + boot re-arm; a terminal fork included; the witness is the wrapper's pid, 2026-09-25)
const { readPpid } = require('./cli-identity');
const { resumeSpawnPick, applyOriginHint, continuityLogLine } = require('./resume-continuity');
const { restartCarry, restartLine, savedAtStart } = require('./resume-continuity');   // 主开发 r15027: what a restart carries of the run it ended (r15096: what was saved with the conversation as a run began)
const { takenStart } = require('./resume-continuity');   // rows B-ea64 / B-0848: how a conversation nobody had spoken to yet starts, below
/** …what it lays goes through this create's own door for a frame's: a model that is no model's id is dropped, and the default spawns */
const onlyModels = (d) => { for (const k of ['model', 'lockModel']) if (d[k]) d[k] = require('./model-providers.js').namedModel(d[k]) || undefined; return d; };
const { startGoesOn } = require('./task-membership.js');   // PURE: what a start still owes its Task Groups goes on with a restart (row B-16eb)
const NAMES = require('./server/name-ask.js'), { handedName, goesOnGiven } = require('./session-name.js');   // PURE: the ladder of names
const CALLED = require('./server/called.js');   // what a conversation is called: its one writer
const STATED = require('./stated-picks.js');   // PURE (主开发 r15027 / r15029): the stated picks live with the conversation
const TICKS = require('./start-ticks.js');   // PURE (row B-604a): what a person ticked in the form for the conversation of a start
const THIRD = require('./server/interactive-start.js'), INTERACTIVE = require('./server/interactive-road.js');   // row B-1c52: the third mode, Chat (interactive)
const { openOpencodePty } = require('./server/opencode-pty-bridge'); // S9 remainder (c): a serve-owned pty as a normal terminal session
/** B-460d's remainder: a serve terminal runs at the SERVE's priority — the fact its start got (src/opencode-serve.js snapshot cpuNice:
 *  a serve this process started below the hub), or null (a serve adopted from another life claims nothing) */
const ocServeFact = () => { try { return SPRI.factOf(require('./opencode-serve').facts()?.locator?.state?.()?.cpuNice); } catch { return null; } };
const browserProfiles = require('./browser-profiles'); // agent-browser P0: the browser key's continuity ladder + the env composition (PURE)
const browserKeyMod = require('./server/browser-key'); // B-f7ab: THE mint + THE key's session fields (the spawn and a live session's first use)
// row B-8604: the account saved with a conversation was removed: refused by the resume bar's own sentence (src/resume-account.js 'missing-account')
const ACCT_REMOVED = i18nKey('The account this conversation resumes on was removed, so it can’t resume until you pick another.');
const ACCT_REMOVED_RUN = i18nKey('The account this conversation was running on was removed, so nothing was started. Resuming it uses the account saved for it.');   // (a restart: the run's own is gone, another one is saved)
const ACCT_REMOVED_FORK = i18nKey('The account picked for this fork was removed, so nothing was started. Pick another account for it.');
// row B-22bb: …the one picked for the conversation it comes from · another one would pay than its dialog named · its run's, which nobody had picked: gone as the fork starts · gone before: the default pays, or no account of VibeSpace's does
const ACCT_REMOVED_SOURCE = i18nKey('The account picked for the conversation you are forking was removed, so the fork can’t start. Pick another one in that conversation’s Session Properties.');
// row B-eccc: typed or ticked beside a resume flag in the extra arguments, and no Resume does it
const TYPED_COPY = i18nKey('Nothing was started. The extra arguments ask for a copy of a conversation, or go back to an earlier message of it: use “Fork…” in its menu, or “Fork from here” at that message, instead.');
const TYPED_TWO = i18nKey('Nothing was started. The extra arguments name more than one conversation to bring back: leave only the one you want.');
const TYPED_TREE = i18nKey('Nothing was started. A conversation that is brought back keeps its own folder: untick “Run in a git worktree”, or take the resume flag out of the extra arguments.');
// row B-7c5e: a conversation that may run still on another machine than the one its Resume would start it on. `says`: that alone, where nobody is asked (one of many, a resume nobody pressed, a Cancel). `asks`: what the person who pressed is asked. One that runs there for sure is
// opened there, and no start here is offered beside it. `reply`: behind a person's reply in For you, where nobody can be asked: the way to that question
const RUNS_AWAY = {
  silent: { says: i18nKey('This conversation may still be running on “{machine}”, which does not answer now.'), asks: i18nKey('This conversation may still be running on “{machine}”, which does not answer now. Resume it here anyway?'), reply: i18nKey('This conversation may still be running on “{machine}”, which does not answer now. Open it and press Resume to go on.') },
  gone: { says: i18nKey('This conversation may still be running on a machine that was removed from VibeSpace.'), asks: i18nKey('This conversation may still be running on a machine that was removed from VibeSpace. Resume it here anyway?'), reply: i18nKey('This conversation may still be running on a machine that was removed from VibeSpace. Open it and press Resume to go on.') },
  runs: { says: i18nKey('This conversation is still running on “{machine}”.'), asks: i18nKey('This conversation is still running on “{machine}”. Open it there?'), reply: i18nKey('This conversation is still running on “{machine}”. Open it and press Resume to go on.') } };
const DELETED_NO = { gone: i18nKey('This conversation was deleted, so it is not started again.'), going: i18nKey('This conversation is being deleted right now. Look at the list again in a moment.') };   // row B-333c
const WENT_ON_SINCE = i18nKey('Not started: before it ended, this window had gone on with a new conversation, which is in your list. To go on with this one instead, press Resume.');   // row B-8656
const FORK_PAYS_ANOTHER = i18nKey('Nothing was started: the account this fork would run on now is not the one its dialog named. Open the fork again: it says who pays now.');
const ACCT_GONE_NOW = i18nKey('Nothing was started: the account this fork was to run on was removed a moment ago. Fork the conversation again.');
const ACCT_GONE_FORK = i18nKey('{name}: the account of the conversation it was forked from was removed, so the fork started on your default account, {account}.');
const ACCT_GONE_FORK_OWN = i18nKey('{name}: the account of the conversation it was forked from was removed, so the fork started on the login of the machine it runs on.');

/**
 * Is a `WorktreeCreate` hook configured for a claude run in `cwd`? — the
 * SECOND half of the CLI's own --worktree gate (2.1.257:
 * `pX(){return fB("WorktreeCreate").length>0}`, OR'd with is-git-repo), so a
 * user driving another VCS through the hook the CLI's error text recommends is
 * not refused by a preflight that only looked for `.git`.
 *
 * Asked of the ONE reader of Claude's settings (row B-487f: src/server/permission-rules.js readClaudeLayers — the managed ones, their drop-ins, the
 * person's, the project's, the local ones), off the loop and size-capped; a file that this read alone could not take, or that is there and does not
 * parse, answers `null` = "could not tell" rather than `false`. One that Claude Code cannot read either (no right to it, a plain file in its folder's
 * place) names no hook for it, so it is none here too. Only the presence of the event key matters — we never execute, inspect or report the hook's command.
 * (Asked only where the folder is in no git repository, so a local file at a repository's root never comes into it.)
 * @returns {Promise<boolean|null>}
 */
async function claudeWorktreeHookConfigured(cwd, managed = '') {
  const has = (o) => { const h = o && o.hooks && o.hooks.WorktreeCreate; return Array.isArray(h) ? h.length > 0 : !!h; };
  let layers;
  try { layers = await require('./server/permission-rules.js').readClaudeLayers({ cwd: cwd || '', configDir: process.env.CLAUDE_CONFIG_DIR || '', managed }); } catch { return null; }
  if (layers.some((l) => has(l.settings) || (l.dropIns || []).some((d) => has(d.settings)))) return true;
  return layers.some((l) => l.unread || (l.present && l.error) || l.dropInsUnread || (l.dropInsLeft || []).some((d) => d.present)) ? null : false;
}

/** THE PIN A RESUME CARRIES (2026-09-28; verify r1): `data.poolPin` = the conversation's own pin from
 *  the client's session config `{memberId, at, poolId?}`. Honoured only when ALL of this holds —
 *  never on a FORK (a fork starts unpinned), never for a remote conversation; the pool is the one
 *  THIS SPAWN BILLS, resolved per backend exactly as resolveForSpawn resolves it (a codex
 *  conversation on the default bills `defaultCodexAccountId` — the claude default was asked for
 *  both, so a codex pin on the default pool was dropped at the one moment it can apply); a pin that
 *  names its pool is a pin on THAT pool (it used to follow the conversation onto any other pool
 *  that lists the same member — a pin nobody made there); a pin that names its pool is kept while its member is
 *  out of the pool (as a live conversation keeps it — verify r2), a carrier without a pool needs a listed member.
 *  → {poolId, pin: {memberId, at, by}} | null */
function resumePoolPin(data, accounts, backend = 'claude') {
  try {
    if (!data || data.fork || data.hostId || !accounts) return null;
    const p = data.poolPin;
    if (!p || typeof p !== 'object' || typeof p.memberId !== 'string' || !p.memberId) return null;
    if (data.accountId === 'subscription') return null; // the CLI's own login — no pool
    // the default THIS backend bills — the descriptor's creds.defaultIdField (codex: defaultCodexAccountId)
    const poolId = data.accountId || require('./server/conversation-ops.js').defaultIdOf(backend, accounts);
    if (!poolId || accounts.get(poolId)?.type !== 'pooled') return null;
    if (typeof p.poolId === 'string' && p.poolId && p.poolId !== poolId) return null;
    // a pin that NAMES this pool is the owner's choice FOR it: kept while its member is out of the pool — placed
    // automatically meanwhile (pin-member-unknown), honoured again when the member is re-added — exactly as a LIVE
    // conversation keeps it (verify r2: a resume dropped it from the session while the client still held it). A
    // carrier that names no pool is judged by membership, as before.
    const named = typeof p.poolId === 'string' && p.poolId === poolId;
    if (!named && !(accounts.poolMembership(poolId) || []).includes(p.memberId)) return null;
    return { poolId, pin: { memberId: p.memberId, at: Number(p.at) || Date.now(), by: 'user' } };
  } catch { return null; }
}

/** WHEN AN ACCOUNT WAS NAMED FOR A START, by this hub's clock (row B-a2bc): so long before the start `came` as its page says (`age`). A start that waited for the socket, or was sent again after it dropped, is the same frame and says less than it was: there the moment
 *  itself, which the page told by this hub's clock (`at`), counts. Only where it is more than a few seconds earlier: that page's idea of the clock is as late as the list that told it */
/** the word of a hold for the wrapper of a conversation that is taken up again: a member that is on hold in its team starts nothing by itself from its first moment (src/server/hold-wrappers.js startWord) */
function holdWord(mode, backend, data) {
  if (mode !== 'chat' || !data || !data.resume || !data.resumeId || data.fork) return {};
  try { const W = require('./server/conversation-ops.js').provide({}).holdWrappers, word = W && W.startWord(`${backend}:${data.resumeId}`); return word ? { VIBESPACE_HOLD: word } : {}; } catch { return {}; }
}
const pressedAt = (word, came) => { const at = came - Math.max(0, Number(word.age) || 0), said = Number(word.at) || 0; return Math.max(1, said > 0 && at - said > 5000 ? said : at); };
function createWsCreateHandler({ ctx, agentEnv, crashLoopRef, noConvoRef,
  execFileAsync, pickCodexThreadCandidate, getSessionKey, normalizeComparablePath, helperFactMs = 8000, managedClaudeDir = null }) {   // managedClaudeDir: the factory's seam for a suite (a stand-in managed folder) — never a ctx key
  const {
    activeSessions, WS_OPEN, broadcastActiveSessions, broadcastToSession, resizeSessionToMin,
    setupSessionPty, refreshWebuiPids, deleteSessionMeta, writeSessionMeta, readSessionMeta,
    readLayouts, writeLayouts, getSyncStore, serverSetting, integrationEnabled, agentdRemote, dialBridge,
    harnessSetting, harnessDeclares, harnessSpawnSettings, cliConfigPlanB64, cliConfigGate, ownerWriteRefusal,
    sessionCounterRef, createSessionMessages, poolChooser, markProofStartBind,
    SOCKETS_DIR, BUFFERS_DIR, PTY_WRAPPER, CHAT_WRAPPER,
    browserEnvSocketPlace = () => ({}), browserEnvReads = () => ({}),   // the hub cannot leave them out (WS_CTX_CONTRACT: it does not start); a suite's own small ctx may, and hands nothing then
    NODE_CMD, DTACH_CMD, CLAUDE_CMD, EDITOR_CMD, AGENT_BIN_DIR, PORT, X_ENV, cliCmds, toolsLanded,
    adapterRegistry, pty, path, fs, os, ensureDir, hosts,
    accounts, scheduleCtxSync, activeSessionsPayload, otelEnv,
    USAGE_STATUSLINE_CMD, userStatuslineCmd, serverNotice, autoResume,
  } = ctx;
  const helperSaidKeys = new Set();   // unit «billing pick alive»: the helper-set-aside keys this hub has said (for the notice, a said key asks no machine again)
  // THE FACT (the unit's cure, src/billing-pick.js): does the machine the CLI runs on name a key helper? → true / false / null (it
  // cannot be read). A paired machine: its backend status, bounded (no answer in HELPER_FACT_MS = cannot be read). This machine:
  // the CLI's settings file as the SPAWN's own env places it (its config dir, its HOME) — opened non-blocking (a FIFO never holds a
  // start), a regular file under 1 MiB, else cannot be read; no such file names nothing.
  // BOTH roads are bounded (its reader's S1: a config dir on a stuck mount never holds a start): no answer in HELPER_FACT_MS = cannot be read
  const HELPER_FACT_MS = Number(helperFactMs) > 0 ? Number(helperFactMs) : 8000;   // (helperFactMs: the factory's seam for a suite — the bound's own leg; never a ctx key)
  // (a stuck mount: the race below frees the START at the bound, never the libuv threadpool thread a hung open holds — named in the kb)
  const readHelperFactOf = async ({ hostId, backend, creds, env, cwd = null, ownFile = null, sink = null, by }) => {
    const row = creds && creds.keyHelper;
    if (hostId) return BILLPICK.remoteHelperFact(await hosts.backendStatus(hostId, { helper: { cwd, ownFile }, by }), backend);   // B-77ed: the start's files on ITS machine
    const file = BILLPICK.settingsFileOf(row, { creds, env, home: (env && env.HOME) || os.homedir() });
    if (!file) return null;
    // cure 2 (主开发 11:18Z): every file the CLI reads a helper from on this machine — its config dir's, the project's two, the person's own
    const placed = BILLPICK.startFilesOf({ cwd, ownFile }, BILLPICK.nodeAt(path, (env && env.HOME) || os.homedir()));   // B-77ed: ONE placement for every road
    const files = [file, ...placed.files];
    const reads = await Promise.all(files.map((f) => readOneFactOnce(f, row)));
    const own = BILLPICK.ownSettingsPathOf(cwd, ownFile), k = own ? files.indexOf(own) : -1;
    if (sink) sink.text = k >= 0 ? reads[k].text : null;   // B-e7c0: the person's own file's text, for THIS start (a late read lands after it moved on)
    const facts = reads.map((x) => x.fact);
    // row B-487f: …and the repository's own local file, where the folder is below its root. Looked for once the folder's own two have answered: a folder that hangs holds no thread more than those
    { const r = await require('./claude-local-root.js').rootLocalOf(placed.base, (env && env.HOME) || os.homedir()); if (r) facts.push(r.file ? (await readOneFactOnce(r.file, row)).fact : null); }
    return BILLPICK.combinedFact(placed.unplaced ? facts.concat([null]) : facts);
  };
  // ONE READ IN FLIGHT PER FILE across starts (cure 2, its readers' should): a start that finds a read of the same file still pending
  // joins it — a hung open on a stuck mount holds ONE threadpool thread, never one more per start; the entry leaves when the read ends
  const factReadsInFlight = new Map();
  const readOneFactOnce = (file, row) => {
    const had = factReadsInFlight.get(file);
    if (had) return had;
    const p = readOneFact(file, row).finally(() => factReadsInFlight.delete(file));
    factReadsInFlight.set(file, p);
    return p;
  };
  const readOneFact = async (file, row) => {   // → { fact, text } (B-e7c0: the text it read, for the start whose own file it is)
    let fh = null;
    try {
      fh = await fs.promises.open(file, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK);
      const st = await fh.stat();
      if (!(st.isFile() && st.size <= BILLPICK.SETTINGS_READ_MAX)) return { fact: null, text: null };   // B-bc9f's bound
      const text = await fh.readFile('utf8');
      return { fact: BILLPICK.localHelperFact({ text }, row), text };
    } catch (e) { return { fact: e && e.code === 'ENOENT' ? BILLPICK.localHelperFact({ missing: true }, row) : null, text: null }; } finally { try { await fh?.close(); } catch { } }
  };
  /** B-e7c0: the one --settings value → <BUFFERS_DIR>/<id>.settings (created 0600, exclusive — no temp file); the line carries the path.
   *  Cannot write ⇒ the RELEASE'S SET-ASIDE (the adapter's own build without the person's file: the override kept, nothing of the person's)
   *  + what a later step of this start added — and SAID like it (its settingsNotes). */
  const ownSettingsOnDisk = async (args, id, spec) => {   // off the loop (the sync-fs and store-write censuses): the create is async
    const i = args.indexOf('--settings');
    if (i < 0) return args;
    const out = args.slice(), file = BUFFERS_DIR ? path.join(BUFFERS_DIR, `${id}.settings`) : null;
    try {
      if (!file) throw new Error('no buffers folder');   // the merged JSON never stays inline: the set-aside, as a write failure
      await fs.promises.unlink(file).catch(() => { });
      await fs.promises.writeFile(file, String(out[i + 1]), { mode: 0o600, flag: 'wx' });
      out[i + 1] = file;
      spec.ownFile = file;   // a start that fails after this removes it (no end path knows a conversation never registered)
    } catch (e) {
      const parse = (v) => { try { const o = JSON.parse(v); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
      const built = parse(spec.setAside && spec.setAside.merged), fin = parse(out[i + 1]);
      const later = Object.fromEntries(Object.entries(fin).filter(([k, v]) => JSON.stringify(built[k]) !== JSON.stringify(v)));
      out[i + 1] = JSON.stringify({ ...parse(spec.setAside && spec.setAside.settings), ...later });
      spec.settingsNotes = (spec.setAside && spec.setAside.settingsNotes) || [];
      spec.ownFellBack = true;
      console.warn(`[ws-create] ${id}: the merged settings file could not be written (${(e && e.code) || (e && e.message)}) — the person's settings file is set aside for this start`);
    }
    return out;
  };
  const readHelperFact = (o) => {
    let timer = null;
    const late = new Promise((r) => { timer = setTimeout(() => { if (o && o.sink) o.sink.late = true; r(null); }, HELPER_FACT_MS); timer.unref?.(); });   // B-e7c0: a machine that did not answer is not asked again
    return Promise.race([readHelperFactOf(o).catch(() => null), late]).finally(() => clearTimeout(timer));
  };

  // ── THE AGENT BROWSER'S SPAWN ENVIRONMENT (P0, docs/design-agent-browser-v2
  //    §3.2) — constructed HERE, not in server.js, for two reasons that are both
  //    load-bearing. (1) This file is the ONE spawn composition: the local
  //    `r6Argv` lives below and all five `buildRemoteExec` call sites in the
  //    transport ladders it hands its pieces to (src/spawn/, `ladderCtx`), so a
  //    resolver built here reaches both without a second wiring. (2) server.js
  //    is AT its size ratchet (≤2100); a new mechanism belongs in a module, and
  //    this is that module's natural constructor.
  //
  //    LAZY, and that is not tidiness. Registering the ws handler must cost
  //    NOTHING: the gate constructs it with a minimal ctx (test-contributions
  //    passes no `path`, no `BUFFERS_DIR`) and an eager `path.dirname(...)`
  //    here took the whole release gate down with a TypeError at registration
  //    time. It is also the repo's own extraction discipline — a late singleton
  //    is reached through a getter, never captured at construction — and it
  //    means an instance where nobody ever creates a session never touches the
  //    filesystem for this feature at all.
  let _browserEnv;                      // undefined = not asked yet; null = deps missing
  // r3786: THIS process's kept store (the keeper's), asked lazily — null when there is none
  const liveKeptStore = () => { try { const k = require('./server/browser-keeper.js').keeper(); return k && typeof k.keptStore === 'function' ? k.keptStore() : null; } catch { return null; } };
  const browserEnvOf = () => {
    if (_browserEnv !== undefined) return _browserEnv;
    try {
      _browserEnv = require('./server/browser-env.js').create({
        ...browserEnvSocketPlace(),   // 主开发 r9828: the hub's ONE judged socket base, READ (unset: nothing — today's place)
        // `<root>/data`, derived from BUFFERS_DIR (`<root>/data/session-buffers`)
        // rather than added to the ws ctx contract, for the same ratchet reason.
        dataDir: require('path').dirname(BUFFERS_DIR),
        ...browserEnvReads(),   // row B-f36a: the hub's file door for the project's folder
        serverSetting, serverNotice, telemetry: ctx.telemetry || null,
        // r3786 (LAW 4): the boot sweep judges the kept list by THE kept store's own verdict and facts (undefined: none in this process)
        keptKeys: () => { const ks = liveKeptStore(); return ks && typeof ks.keyVerdict === 'function' ? ks.keyVerdict() : undefined; },
        keptNoted: () => { const ks = liveKeptStore(); return ks && typeof ks.notedKeys === 'function' ? ks.notedKeys() : undefined; },
        keptReady: () => { const ks = liveKeptStore(); return ks && typeof ks.reconciled === 'function' ? ks.reconciled() : Promise.resolve({ done: true, code: null }); },   // r3961 (hold 3 (a))
      });
    } catch (e) {
      // A degrade path that prints the message VERBATIM is the only reason this
      // class of bug is ever found (2.276.0's swallowed ReferenceError).
      console.warn('[browser] per-session browser environment unavailable — ' + (e && e.message));
      _browserEnv = null;
    }
    return _browserEnv;
  };
  // D1's floor is probed ONCE, off the spawn path and only on an instance that
  // has at least registered a ws handler with real deps. A too-old binary
  // degrades by CAPABILITY with one honest notice — it never blocks a create,
  // because P0's own isolation is measured working on the installed 0.32.0.
  setTimeout(() => { try { browserEnvOf()?.checkFloor().catch(() => { }); } catch { } }, 3000).unref?.();
  // …AND RE-ASKED UNTIL SOMEBODY HEARS IT (r5). A systemd / update.sh restart
  // has NO client at boot+3 s, `serverNotice` deliberately burns its key only
  // when a client received it, and round 4's resolver latched BEFORE asking
  // — so the notice went to nobody for the life of the process (measured: a
  // client at Ready+6.3 s got zero frames while the journal carried the
  // line). The resolver now latches on DELIVERY; ws-handler calls this on
  // every client connection (free once latched; a cached probe inside the
  // TTL otherwise), and the 6 h re-probe follows the other health probes so
  // a binary upgraded mid-run is re-read.
  const onClientConnected = () => { try { browserEnvOf()?.checkFloor().catch(() => { }); } catch { } };
  setInterval(() => { try { browserEnvOf()?.checkFloor({ reprobe: true }).catch(() => { }); } catch { } }, 6 * 3600e3).unref?.();
  // Boot sweep of the indirection objects and variant-C scratch dirs no live
  // session carries. §3.2.2 promises those directories are swept; a fallback
  // rung that farms orphans is the very problem this feature exists to end.
  // The live set is passed EXPLICITLY — `sweep(null)` means "I could not
  // enumerate" and deliberately removes nothing.
  // 主开发 r15710: …and the conversations' RECORDS are waited for, however long their storage takes (this sweep has no person waiting and
  // runs once: asked before their fill's end it would remove nothing, for the hub's whole life). The live set is taken after that wait,
  // and again at each removal: the sweep goes in steps (row B-fc0d)
  setTimeout(async () => {
    try { await browserEnvOf()?.recordsRead(); await browserEnvOf()?.sweep(() => new Set([...activeSessions.values()].map(browserKeyMod.keyOf).filter(Boolean))); } catch { }
  }, 20000).unref?.();

  // B-f698 verify r1: conversation → the promise its in-flight resume settles (see the resume guard)
  forksInFlight.clear(); const resumesInFlight = new Map(), beside = new Set();   // `beside` (row B-7c5e): the runs that a person started though theirs may run on another machine: a restart of one asks them no more, nor does that restart's own
  liveInFlight = resumesInFlight;   // B-4373 slice 1a: the move's judge asks it (resumeInFlight below) — a resume past this guard holds the conversation
  async function createBody(ws, data, attachedSessions, held) {
    do {
          const backend = data.backend || 'claude';
          const adapter = adapterRegistry?.get?.(backend) || null;
          // THE HARNESS'S DECLARED SPAWN ROWS (lane dc-ws-create): every per-harness fact of this
          // create is a row/hook on the descriptor (src/harnesses/<id>.js `spawn`, checked by
          // assertSpawnContract) or a caps row — never a literal-id branch here.
          const harness = (() => { try { return harnessOf(backend); } catch { return null; } })();
          const SP = (harness && harness.spawn) || {};
          const convIdField = SP.conversationIdField || null; // claude: the claudeSessionId twin beside backendSessionId
          if (!adapter) {
            ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: `Unknown backend "${backend}".` })); // the request named (r4 N2)
            break;
          }
          // row B-1c52, the third mode: asked for by its form, refused by name where it cannot be (nobody reaches it yet: its switch is off and stands in no settings page)
          let third = false; delete data._formLeft;   // (`_formLeft`: this hub's own word, never a frame's: it had the form, and goes on as a terminal)
          const takesForm = (form) => { data.form = form; third = THIRD.asked(data); const no = third ? THIRD.refusal(data, { on: THIRD.switchedOn(), person: ws && ws._personPage === true, backend }) : null; if (!no) return true; if (THIRD.goesOnAsTerminal(no, data)) { data.form = undefined; third = false; data._formLeft = true; return true; } ws.send(JSON.stringify(THIRD.errorOf(no, data.reqId))); return false; };
          if (!takesForm(data.form)) break;
          // row B-604a: WHAT A PERSON TICKED IN THE FORM FOR THIS ONE CONVERSATION (channel accounts, automation keys) is owed by the hub: judged once, before anything starts, for a grant is a person's
          const askedUnder = require('./server/trail.js').leans().filter((k) => !k.startsWith('mode|'));   // …and by which right that was given (an automation key's; its mode leans on more)
          const asker = require('./server/who-acts.js').kept();   // who asked for this start: what it owes is paid long after this message is over, and it is theirs then (the book of decisions)
          const ticks = require('./server/conversation-ops.js').ticksAsked(data.ticked, ws);
          if (!ticks.ok) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: ticks.code, message: ticks.message, i18n: ticks.i18n })); break; }
          { const v = require('./server/conversation-ops.js').leadsAsked(data, ws); if (!v.ok) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: v.code, message: v.message, i18n: v.i18n })); break; } }   // row B-5418: a start that shall lead a new team
          // row B-0848: A PERSON'S RESTART OF A TERMINAL THAT IS NOBODY (`startsOver`: the window it ended) begins a NEW conversation there: what that window was started with goes over what the page filled in. Of one
          // that an earlier release opened the note is made of what its run is known to have; what nobody knows takes the narrower road, as a restart's carry does (WINDOWS.startOver), and is said (below)
          let over = null;   // { left: started without the instance's arguments that name a mode, as that window was (row B-4492), byKey, after: the conversation this one comes after, ran: what it is left out with, unknown, ticksHere: what was ticked for that window (row B-604a) }
          if (data.startsOver && !data.resume && !data.fork && !data.keeperSid) {
            const O = require('./server/conversation-ops.js'), of = String(data.startsOver), as = O.startAsOf(activeSessions, of) || WINDOWS.START_NOT_KNOWN, byKey = typeof as.byKey === 'boolean' ? as.byKey : O.keyOpened(of, ''), unknown = as.run === 'not-known';
            Object.assign(data, WINDOWS.startOver(as, { page: { ...data }, strictest: SP.strictestPermission || '', byPerson: byKey === false }));
            if (data.form && !third && !takesForm(data.form)) break;
            over = { left: as.argsLeft === true || unknown, byKey, after: as.after || null, ticksHere: as.ticksHere || null, ran: [...(Array.isArray(data.ranBefore) ? data.ranBefore.slice(0, 4).map(String) : []), ...(as.ran || []), `webui:${of}`], unknown, of, seen: as !== WINDOWS.START_NOT_KNOWN };   // (`ranBefore`: what the page saw there, for a hub that was started again since. A name too many leaves it out of more, never of less)
            console.log(`[create] a restart of ${of.slice(0, 60)} begins a new conversation ${unknown ? 'in the strictest mode (how that window was started is not known)' : `with what that window ${as.run ? 'is known to have run with' : 'was started with'}`}`);
          }
          // row B-eccc: A RESUME FLAG TYPED INTO THE EXTRA ARGUMENTS (New Session's row, or the default ones in the settings) BRINGS A CONVERSATION BACK AS A RESUME DOES, and nothing that keeps one program to a conversation was asked: two could write it. Where it names one by its whole
          // id (the adapter's `typedResume`), this start IS a Resume of it from here on: every guard below, and the look for another program before the start, goes by `resumeId`. It stays on the machine its sender named, what else was typed stays that person's word (`_typedHere`), and it ends
          // nobody's program: one that writes this conversation refuses it by name (`look`, src/writer-sweep.js), for the person did not press Resume on a row that says it is stopped. A start that names its conversation itself, or that begins a new one in the place of a window that is nobody (`over`),
          // takes no second one: the flag alone goes. One that names none by its id (the last one, a list to pick from) stands: which it is, is not known before it runs. What a Resume cannot do, typed or ticked beside it (a copy, a message to go back to, a second conversation, a folder of its own), is refused, by what to press: without it, in silence, the wrong conversation would be written, or in the wrong folder
          const typed = typeof adapter.typedResume === 'function' ? adapter.typedResume(splitExtraArgs(data.extraArgs), { terminal: data.mode !== 'chat' }) : null, typedHere = data._typedHere = !!typed && !(data.resumeId || data.keeperSid || data.heldSid || over);
          let nameFilled = false, nameTyped = '', chainOpen = null, formPays = typedHere;   // …and who pays is what New Session's form says, in the words of a new session
          if (typedHere && (typed.two || typed.copy || data.worktree)) { const key = typed.two ? TYPED_TWO : typed.copy ? TYPED_COPY : TYPED_TREE; ws.send(JSON.stringify({ type: 'error', code: 'typed-resume-beside', reqId: data.reqId, i18n: { key }, message: key })); break; }
          if (typed) {
            data.extraArgs = typed.args.length ? typed.args : undefined; if (typedHere) Object.assign(data, { resume: true, resumeId: typed.id });
            // …and a browser profile that the form only filled in as the default is no pick for a conversation that may have its own: said as one, it was pinned to it for good. One picked by hand is
            if (typedHere && ['task-group', 'instance'].includes((data.spawnOriginHint || {}).browserProfile)) data.browserProfileId = undefined;
            // …nor is the folder's name, which the form sends for a blank row, a name that anybody gave: a Resume that names nothing (below) keeps the one its record holds
            nameFilled = typedHere && Array.isArray((data.spawnOriginHint || {}).untouched) && data.spawnOriginHint.untouched.includes('name'); if (nameFilled) data.sessionName = undefined;
            nameTyped = typedHere && typeof data.sessionName === 'string' ? data.sessionName.trim() : '';   // …and one that was typed there is that conversation's own where it has none, once its run is proven (conversation-ops `typedRun`): read here, before the look for the name its record holds
            console.log(`[create] a resume flag in the extra arguments names ${backend} ${typed.id.slice(0, 8)}: ${typedHere ? 'a Resume of it' : 'left out, this start has a conversation of its own'}`);
          }
          data._savedAsked = require('./server/conversation-ops.js').savedAsked(data, { hub: !!ws && ws._headless === true });   // row B-f2a0: what its sender knows of what is saved, before anything is waited for (this side's own word, never a frame's)
          // THE SAME DOOR as set-model (lane fable-52-cli-321 r6, model-providers namedModel), ONE behavior with the client's road
          // (round 14): a saved model or lock target that is no model id is DROPPED — the conversation starts on its default (the client
          // says so in one line before it sends; an older bundle's frame starts the same way) — never a resume on the model a door refused
          { const MP = require('./model-providers.js');
            for (const k of ['model', 'lockModel']) if (data[k] != null && data[k] !== '') { const named = MP.namedModel(data[k]); if (!named) console.warn(`[create] ${k} is not a model id — dropped, the default spawns`); data[k] = named || undefined; } }
          { const m = data.restartOf && data.restartOf.modelOf; if (m && typeof m === 'object') m.saved = require('./model-providers.js').namedModel(m.saved) || ''; }   // r15131: …and the saved model a restart may go back to
          if (data.restartOf && data.restartOf.modelSaved !== undefined) data.restartOf.modelSaved = require('./model-providers.js').namedModel(data.restartOf.modelSaved) || '';   // r15186: …and the one saved beside a move back
          // An ACP harness whose executable is not on this machine (S8) is refused by THE ONE verdict below
          // (cliCmds.forSpawn's cli-missing, lane cli-shell-truth) — one road for every harness, before any spawn.
          // Writer-sweep options per backend (P1 codex double-writer, see
          // writer-sweep.js): the codex legs get the webui ids of the LIVE
          // codex sessions on the TARGET machine as a protect list — a codex
          // app-server holds every rollout of its thread tree open (sub-agent
          // threads included, for its whole lifetime), so without it a resume
          // of a finished sub-agent thread would SIGTERM a healthy live
          // session's app-server (the 2.284.4 class). Live sessions are the
          // resume-already-live guard's business; the sweep reaches
          // external/orphaned writers only.
          // …and, on this machine, the programs of the open Claude terminals (row B-0848): one of them that runs this conversation is never signalled, the start is refused
          const sweepOpts = (hostId) => ({ ...writerSweepOpts(backend, activeSessions, hostId, { ends: data.endHeld }), ...(hostId ? {} : { protectPids: STANDING.current().witnesses() }) });
          // Resume guard (2.179.0, userW's duplicate-session incident): a
          // plain claude --resume REUSES the conversation id — spawning it
          // while the original session is still LIVE puts TWO claude
          // processes on ONE JSONL (transcript double-writer class) and
          // duplicates the sidebar card. Refuse and hand the LIVE session
          // back; the client attaches it instead. Forks mint a new id (skip).
          // CODEX TOO (P1): the wrapper's `thread/resume` REUSES the thread
          // id (only `thread/fork` mints a new one — the old "codex resume
          // forks a new thread id" exemption was FALSE for the current
          // wrapper), so a second app-server on one rollout is the same
          // B-4058 double-writer class; match on backendSessionId (the live
          // thread id, kept current by session-stdout on every meta record).
          // Gated on the harness CAPS row (every chat harness with a stream
          // protocol — claude/codex/opencode…), never an id list: the S9
          // OpenCode serve store lists sessions this instance may already be
          // driving through a live acp-wrapper, and a plain resume from a
          // stale card would spawn a second `opencode acp` on one session.
          // 主开发 r13382 / r13426 / r13429 (lane lg-providers): A REQUEST THAT CARRIES THE FORK FLAG EITHER MINTS A NEW CONVERSATION OR IS
          // REFUSED BY NAME BEFORE ANYTHING STARTS. Who mints is read off the harness (src/backend-caps.js forkMinterOf, the function the
          // page asks too): its own spawn (the adapter), or its store for a conversation on this machine — never the flag alone. Nothing
          // minting = a spawn that would resume the very conversation it was asked to fork, beside its live parent
          const forkMinter = data.fork ? forkMinterHere(data, backend) : null;
          const machineNameOf = (id) => { try { const h = (hosts && hosts.get(id)) || {}; return h.name || h.host || String(id); } catch { return String(id); } };   // a refusal's words name the machine
          if (data.fork && !forkMinter) {
            const refusedFork = forkRefusalOf(data, backend, data.hostId ? machineNameOf(data.hostId) : null);
            ws.send(JSON.stringify({ type: 'error', code: refusedFork.code, reqId: data.reqId, message: refusedFork.message, i18n: refusedFork.i18n }));
            break;
          }
          // THE WAY BACK INTO A PROGRAM THAT STILL RUNS ON ANOTHER MACHINE (rows B-fb3d and B-a69b, 主开发 r16717 / r16770): the press on the card of a held terminal, or on a refused
          // resume's bar, names it (`heldSid`). It only attaches (src/spawn/dial.js, ssh.js: that machine is asked again, and a program that is over is said), so it carries no
          // account: one saved with the conversation, or the default, would be a start's. A terminal's is an adopted process from here (`keeperSid`), as a chat's card names one
          delete data._wentInto; delete data._endsRun; delete data._loginSaid; delete data._paysThere; delete data._hostFound; delete data._deniedHere; delete data._teamMode; if (!ws._headless) delete data._planJudged;   // the hub's own words, never a frame's (that a plan was judged is said by the starts of the hub itself, which come by no page's socket: row B-5418): a look found a run of this conversation, and the create goes into it (src/spawn/ssh.js, dial.js), or ends it · the login its own rule laid (below) · what a run refused of its tools beside its conversation's own word (src/resume-continuity.js restartCarry, which says it behind this) · whose account that run is on, as its machine's record or this hub's own says · the machine was found by this create
          if (data.keeperSid != null && !(typeof data.keeperSid === 'string' && /^[\w-]+$/.test(data.keeperSid))) delete data.keeperSid;   // it names no run by a lawful id: each road passes it by, so nothing below may tell this start as one that entered a run
          if (data.heldSid != null) {
            let heldOn = null; try { heldOn = hosts.get(data.hostId); } catch { }   // a list not read is refused by its own words below
            const way = wayBackOf(data, { dial: !heldOn || spawnFor(heldOn).id === 'dial' }), chat = data.mode === 'chat';
            if (!way.sid) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...HOLD.heldGone(heldOn) })); break; }
            data.ignoreNoConvo = true; require('./server/boot-restore.js').askAnew(way.sid);   // (row B-7c5e: a person goes and sees: it may have ended since that machine said that it runs)
            // …a chat's: nor a model lock (it would be sent to the run at its next turn), nor the page's own permission (it would be told as the run's)
            for (const k of ['accountId', 'poolPin', 'restartOf', 'endHeld', ...(chat ? ['keeperSid', 'keeperKind', 'modelLock', 'lockModel', 'lockContext', 'permissionMode'] : [])]) delete data[k];
            if (!chat) data.keeperSid = way.sid;
          }
          // A PRESS THAT ASKED FOR THE END OF WHICHEVER PROGRAM RUNS THERE (`endHeld: true`) and is refused for another cause is asked again by a dialog that may stand for hours: the
          // refusal names the one that runs now, a held terminal's or a chat's, and the yes ends that one alone (主开发 r16837; the page: src/lib/session-lifecycle.js)
          const endNamed = async () => {
            if (!(data.hostId && data.resumeId && endAskedOf(data, { press: !ws._headless }) === true)) return {};
            const sid = await dialBridge?.holds?.holderOf?.(data.hostId, String(data.resumeId), { by: startedBy(ws, data), backend })
              || (await hosts.findKeeperFor(data.hostId, String(data.resumeId), { backend, protectSids: sweepOpts(data.hostId).onOther?.(data.resumeId), press: true, by: ws._actBy, ...endWaitOf(data, ws, machineNameOf(data.hostId)) }).then((k) => (k && !k.part && k.sid) || null, () => null));
            return sid ? { heldSid: sid } : {};
          };
          // …at a refusal that is about this hub alone (the conversation is not found), the person does not wait for a machine that is away: past 4 s the refusal names no program, and its yes then asks for no end
          const endNamedSoon = async (ms = 4000) => { let t = null; const late = new Promise((r) => { t = setTimeout(() => r({}), ms); }); try { return await Promise.race([endNamed(), late]); } finally { clearTimeout(t); } };
          // WHICH MACHINE HOLDS A CONVERSATION THAT THE FRAME NAMES WITHOUT ONE is found before the guard below (row B-8dd4): that compares machines, and a resume waits in the line of the machine it goes to. Looked for behind them, a Resume that named
          // none passed both, and a second window opened on a conversation whose window stood there. One answer (homeOf, at this file's end) for this create and for the Fork dialog that asked before it (row B-22bb).
          // Where the machines list cannot be read, that is said behind the guard: a window of this conversation that stands anywhere is opened first
          let homeless = null, owners = [], unsure = false;
          const nameless = !!(data.resume && data.resumeId && !data.hostId && !typedHere), findHome = async () => {   // (row B-04b2: off the loop; the guard below judges and claims in one step behind it, so two that come at once still meet)
            ({ refused: homeless, owners, unsure } = await homeOf(data.resumeId, { harness, hosts, cwd: data.cwd }));
            if (owners.length !== 1) { if (data._hostFound) { data.hostId = null; data._hostFound = false; } return; }   // (asked again behind a wait, below: another machine was named meanwhile)
            if (data.hostId !== owners[0]) console.log(`[session] resume host inferred: ${String(data.resumeId).slice(0, 8)} → ${owners[0]} (host-less resume of a cached remote conversation)`);
            data.hostId = owners[0]; data._hostFound = true;   // (row B-22bb: a fork's dialog had taken it for a conversation of this machine)
          };
          if (nameless) await findHome();
          // THE WINDOW IN WHICH THIS CONVERSATION STANDS on the machine of this start, or on another one where `anywhere(its id, it)` says that it counts → { existing: [its id, the session] | null, waits: a fork of it that waits for its first message | null }
          const standing = (anywhere) => {
            let existing = null, ran = null, waits = null;
            for (const [eid, es] of activeSessions) {
              if ((es.backend || 'claude') !== backend) continue;
              const liveId = (convIdField && es[convIdField]) || es.backendSessionId; // the harness's own conversation-id field (spawn.conversationIdField), else the generic one
              if (liveId !== data.resumeId && runsNow(es).id !== data.resumeId) continue;
              if ((es.host || null) !== (data.hostId || null) && !(owners.length && !es.host) && !anywhere(eid, es)) continue;   // (where the frame named none: one that stands on this machine is met beside one on the machine found)
              if (liveId !== data.resumeId) { ran = ran || [eid, es]; continue; }   // row B-8c35: after a /clear its program writes THIS conversation, under a window that goes by the one before it
              if (liveForkPending(es)) { waits = waits || es; continue; }   // row B-34bd: it shows this conversation's id and is another one
              existing = [eid, es]; break;
            }
            return { existing: existing || ran, waits };
          };
          const opensThat = ([id, es]) => ws.send(JSON.stringify({
            type: 'error', code: 'resume-already-live', reqId: data.reqId,
            existingId: id, existingName: es.name || '',
            existingCwd: es.cwd || '', existingMode: es.mode || 'chat', existingHostId: es.host || '',   // (always said, '' = this machine: the page may not know that one, or have named another)
            message: 'This conversation is already running in a live session — opening that instead of starting a second copy.',
          }));
          // ...and the guard below waves a request through only for a fork that something MINTS, never for the word alone
          if (capsOf(backend).streamProtocol && data.resume && data.resumeId && !forkMinter) {
            // row B-0848: a terminal that is nobody and may still run this conversation is asked once more, first of all (it may be that conversation's again, or proven to have left it); a Resume that named no machine meets it too, wherever the search above placed the conversation
            // row B-8656: A RESTART NEVER GOES BACK TO WHAT ITS WINDOW HAS LET GO: pressed on a page that had not heard of it, it ended nothing (src/ws-handler.js pressedOnLeft), and that window lives on: it is shown. Where it has ended since, nothing is started, and that is said
            { const run = data.restartOf && typeof data.restartOf.run === 'string' ? data.restartOf.run : '', past = run ? STANDING.current().wentPast(run, String(data.resumeId)) : '';
              if (past === 'lives') { opensThat([run, activeSessions.get(run)]); break; }
              if (past) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'went-on', resumeId: data.resumeId, i18n: { key: WENT_ON_SINCE }, message: WENT_ON_SINCE })); break; } }
            const mayRunIt = () => WINDOWS.windowMayRun(activeSessions, data.resumeId, nameless ? {} : { on: data.hostId || null });   // (row B-8656: a terminal of a paired machine goes on too: a start for a machine meets those that are there)
            { const may = mayRunIt(); if (may) { try { await STANDING.current().askNow(...may); } catch { } } }
            { try { const due = STANDING.current().paid(String(data.resumeId)); if (due) await due; } catch { } }   // B-574d: what is still owed to it is on disk before the guard below judges it (nothing owed: no turn goes by, for two Resumes of one moment are told apart by their order)
            // B-f698 verify r1: TWO resumes of one conversation in flight at once BOTH passed this guard — a create
            // registers its session only after its awaits (knob reads, the writer sweep), so the respawn after an
            // unexpected exit racing the user's own Resume click spawned two CLIs on one transcript (B-4058). A resume
            // in flight HOLDS the conversation until it settles; a second one waits for it, then meets the guard.
            const flightKey = (h) => `${backend}|${h || ''}|${data.resumeId}`;
            // …ONE THAT NAMED NO MACHINE takes the word of none and that of each other machine that may hold the conversation (row B-8dd4): another such, on its way since before anything told the machine, is waited for, and who asks by that word (boot-restore) hears of this one.
            // One on its way to ANY machine is waited for, as a window on any is met below (row B-7c5e: over ssh it takes its time, and until its window stands nothing else tells of it)
            const words = () => (nameless ? ['', ...owners] : [data.hostId]).map(flightKey), onWay = () => { for (const [k, way] of resumesInFlight) if (k.startsWith(`${backend}|`) && k.endsWith(`|${data.resumeId}`)) return way; return null; };
            // (behind a wait the machine is asked for again: the one waited for, or a machines list that reads again, may have told it meanwhile)
            for (const t0 = Date.now(); onWay() && Date.now() - t0 < 60000;) { await Promise.race([onWay(), new Promise((r) => setTimeout(r, 1000))]); if (nameless && !onWay()) await findHome(); }
            if (onWay()) {
              ws.send(JSON.stringify({ type: 'error', code: 'resume-in-flight', reqId: data.reqId, message: 'This conversation is already being resumed — its window opens when that finishes.' }));
              break;
            }
            // (one on another machine counts too, row B-7c5e: it is this conversation, and a person who pressed is shown it, never a second program beside it; a fork there that waits for its first message is another one, and counts only where no machine was found for sure. The way back into a run, `heldSid`, names that very one)
            const { existing, waits } = standing((id, es) => !data.heldSid && (unsure || !liveForkPending(es)));
            // A FORK OF IT THAT WAITS FOR ITS FIRST MESSAGE is never opened in its name (it was handed back as «already running», and a reply or a
            // wake meant for this conversation went to the fork). Nor is this one started beside it: the program's own lock may name the fork by
            // this id until then, and the sweep before a start ends whoever holds the id. Refused, with the one act that opens the way
            if (waits && !existing) {
              ws.send(JSON.stringify({ type: 'error', code: 'resume-fork-waits', reqId: data.reqId, resumeId: data.resumeId,
                unnamed: 'a fork of this conversation still waits for its first message — it is sent one, or ended, before this conversation is resumed',   // what a credential's road hands on (conversation-ops, inbox-reopen): it may not reach that fork, so its name is a person's to read
                i18n: { key: i18nKey('“{name}” was forked from this conversation and still waits for its first message — send it one, or end it, then resume this conversation.'), params: { name: waits.name || String(data.resumeId).slice(0, 8) } },
                message: `“${waits.name || String(data.resumeId).slice(0, 8)}” was forked from this conversation and still waits for its first message — send it one, or end it, then resume this conversation.` }));
              break;
            }
            if (existing) {
              opensThat(existing); break;
            }
            // …AND NEVER BESIDE A TERMINAL WHOSE PROGRAM RUNS IT, or may (row B-0848): the sweep before a start would end that program, and nobody asked for its end
            // (first: one that began in a terminal, and for which a person's narrower word on the one before it is not written yet, opens nowhere: WINDOWS.leftOutRefusal)
            { const out = STANDING.current().startHeld(String(data.resumeId), data.sessionName), may = out ? null : mayRunIt(); if (out || may) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...(out || WINDOWS.refusedBy(may, data.resumeId, data.sessionName)) })); break; } }
            { let release; const way = new Promise((r) => { release = r; }), mine = words(); for (const k of mine) resumesInFlight.set(k, way); held.release = () => { for (const k of mine) resumesInFlight.delete(k); release(); }; }
          }
          // row B-333c: A CONVERSATION THAT A PERSON DELETED IS NOT BEGUN AGAIN, nor forked, by a card of an older page, an automation or a restart. Asked in the step that claims it (above), as the deletion marks it first and then looks who claims it: of a start and a deletion that meet, one is refused
          if (data.resume && data.resumeId) {
            const src = String(data.resumeId), D = require('./server/deleted-list.js'); if (data.fork) { const k = Symbol('a branch'), was = held.release; forksInFlight.set(k, `${backend}|${src}`); held.release = () => { was?.(); forksInFlight.delete(k); }; }   // its source is read as it starts
            let no = D.startHeld(src, backend); if (no === 'gone' && await require('./server/conversation-delete-wiring.js').broughtBack(backend, src, data.hostId || '')) no = D.startHeld(src, backend);   // its file stands again: somebody put it back
            if (no) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'conversation-deleted', resumeId: data.resumeId, i18n: { key: DELETED_NO[no] }, message: DELETED_NO[no] })); break; } }
          // Unresumable-conversation circuit breaker (2.207.1, real bootloop:
          // a remote session killed 9s after creation never flushed a
          // transcript — every resume died in ~2s with the CLI's "No
          // conversation found", and an automated recreation fed the loop 5×
          // in 2 minutes). Refuse further resumes for 10 minutes with the
          // honest explanation instead of another guaranteed death.
          // (row B-eccc: not where a flag was typed: that person states the folder with it and corrects it there, and their form has no way past a refusal)
          if (data.resume && data.resumeId && !data.ignoreNoConvo && !typedHere) {
            const hit = noConvoRef.map.get(data.resumeId);
            if (hit && Date.now() - hit < 600000) {
              // VERIFY BEFORE BLAMING (2.227.3, userN's 46MB "修轮子"): the
              // CLI's "No conversation found" only proves claude looked in the
              // WRONG PLACE — a stale display-cwd ("Host: /path", the 2.225.2
              // bug) made it search the wrong project dir while the transcript
              // sat intact on the machine. The old text told the user to CLOSE
              // THE CARD AND START OVER, i.e. discard a live conversation.
              // Now: if a transcript for this id EXISTS anywhere we can see
              // (local project dirs OR the remote-jsonl cache), say the truth —
              // we know it exists, the last attempt looked in the wrong folder
              // — and let the client offer a retry instead of a dead end.
              if (homeless && homeless.code === 'home-wait') { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...homeless })); return; }   // row B-04b2: that disk has just had its time
              const known = !!(await findSessionJsonlPathAsync(data.resumeId, data.cwd || '').catch(() => null));
              global.__vsEvent?.('resume-refused-no-transcript', known ? 'transcript-exists' : 'transcript-absent');
              ws.send(JSON.stringify({
                type: 'error', reqId: data.reqId, code: 'no-convo-breaker', resumeId: data.resumeId, transcriptKnown: known, ...(known ? await endNamedSoon() : {}),
                message: known
                  ? 'The last resume attempt failed: the CLI could not find this conversation in the folder it was started from — but a transcript for it DOES exist, so the conversation is NOT lost. Check the session\'s working directory / machine, then try again (further attempts are paused for a few minutes to avoid a crash loop).'
                  : 'The last resume attempt failed with "no conversation found", and no transcript for it turned up on this machine or in the cache. It may have ended before anything was written — or it lives on a machine this instance can\'t see right now. Further attempts are paused for a few minutes; nothing has been deleted.',
              }));
              break;
            }
          }
          const runPays = (sid) => require('./server/conversation-ops.js').runPays(activeSessions, sid, { backend, conversationId: String(data.resumeId || '') });   // row B-8604: whose account a run is on that still stands on another machine, by its own record here
          // Resume HOST INFERENCE (2.218.0, real incident): pre-hostId-era
          // window specs resumed REMOTE conversations host-less — a local
          // `claude --resume` of an h200 transcript died "No conversation
          // found" four times in a row while the conversation's home host was
          // reachable the whole time. If a host-less claude resume has no
          // LOCAL transcript but the remote-jsonl cache holds the
          // conversation under exactly ONE registered host, resume it ON that
          // host — and when the host still runs a live keeper child for the
          // conversation, ATTACH (keeperSid) instead of spawning a second
          // writer onto the same JSONL.
          // (WHICH machine that is, is found above, before the guard: `_hostFound`; here, whether the conversation still runs there)
          if (homeless) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...homeless })); return; }
          // row B-7c5e: IT MAY RUN STILL ON ANOTHER MACHINE THAN THIS START WOULD BE ON: no window of it came back since this hub began, and that machine says that it runs there, does not answer, or is in VibeSpace no more. It is asked now, once; then the
          // person who pressed is. Where that machine says that it runs, they are offered the way into that very run (`there`), never a start beside it. Else their yes (`startsBeside`) starts it here, unless that machine says by then that it runs, and holds for a restart of that very run (`beside`): from then on the record of that older run holds nobody back (src/server/mounts-plugins-wiring.js endSeen). A key and a wake are refused before they come here, and a page's own resume, which nobody pressed, is here, by the same words, as is the one behind a person's reply in For you (`_forReply`: src/server/inbox-reopen.js). A start on that very machine asks for itself, below
          if (data.resume && data.resumeId && !data.fork && !data.heldSid && !data.keeperSid && !beside.has((data.restartOf || {}).run) && (pressed(ws, data) || ws._forReply === true || (data.byItself === true && !ws._headless))) {
            const { runsElsewhere } = require('./server/conversation-ops.js'), start = { hostId: data.hostId || null, by: startedBy(ws, data), press: pressed(ws, data) || ws._forReply === true }, before = new Set(activeSessions.keys()); let at = await runsElsewhere(String(data.resumeId), start), named = null; const asks = () => !!at && !(data.startsBeside === true && at.why !== 'runs');
            if (asks()) { named = await endNamedSoon(); at = await runsElsewhere(String(data.resumeId), { ...start, ask: false }); }   // (seconds: that machine may have said meanwhile that it has ended)
            { const { existing } = standing((id) => !before.has(id)); if (existing) { opensThat(existing); return; } }   // …or its window has come back while that machine was asked, on whichever one: that window, never a second program beside it
            if (asks()) {
              const { says: said, asks: q, reply } = RUNS_AWAY[at.why] || RUNS_AWAY.silent, says = ws._forReply === true ? reply : said, machine = at.why === 'gone' ? '' : machineNameOf(at.host), worded = (key) => ({ key, ...(machine ? { params: { machine } } : {}) });
              ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'may-run-elsewhere', resumeId: data.resumeId, ...named, ...(at.why === 'runs' ? { there: { hostId: at.host, sid: at.run, cwd: at.cwd || '' } } : {}), i18n: worded(says), ask: worded(q), message: says.replace('{machine}', () => machine) })); return;
            }
          }
          if (data._hostFound) {
            { const no = require('./team-opening.js').elsewhere(ws, machineNameOf(owners[0])); if (no) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...no })); return; } }   // row B-5418
            // the same rule as with the machine named (asksRun): a CHAT alone goes into a run there. A terminal's start asks for itself (src/spawn/dial.js: this look handed it the run as
            // one to go into, its own look was passed over, and its sweep ENDED that chat); a press that asked for the end goes into nothing
            if (data.mode === 'chat' && asksRun(data, { press: pressed(ws, data) })) {
              try {
                const k = await hosts.findKeeperFor(owners[0], data.resumeId, { backend, protectSids: sweepOpts(owners[0]).onOther?.(data.resumeId), press: pressed(ws, data), by: startedBy(ws, data), ...endWaitOf(data, ws, machineNameOf(owners[0])) });
                // findKeeperFor scans ~/.vibespace/<each>/state/sessions = AGENTD pipe
                // sids — tag them (B-218d): the ssh branch must adopt via the
                // attach-cli, NOT the legacy keeper binary (which only knows
                // ~/.vibespace/run and can never find these sids).
                // k.error = the probe FAILED (host lag) — refuse rather than
                // sweep+respawn onto a possibly-live claude (2.271.0 T1-1).
                // The answer is the two roads' own (src/spawn/line.js runVerdict): an end named is not answered by going into the run it was to end, and an account
                // picked is refused here, unless that run is on the very one (`paysThere`); an automation's own resume goes on with no program that runs already
                const met = runVerdict(k, { data, h: hosts.get(owners[0]), press: pressed(ws, data), creator: ws, pays: await paysThere(k, data, runPays) });
                if (met && met.card) { ws.send(JSON.stringify(met.card)); return; }
                if (met) { data.keeperSid = met.sid; data.keeperKind = met.kind; data._wentInto = true; data._paysThere = met.pays; console.log(`[session] live ${met.kind} session ${met.sid} holds ${data.resumeId.slice(0, 8)} — attaching instead of spawning a second writer`); }
              } catch { }
            }
          }
          // 主开发 r15027: A RESTART CARRIES THE ENDING RUN's OWN VALUES — the door that ended a run names it (`restartOf`), and its
          // permission, effort, account and name (noted as it ended) go over this create's saved ones; what the press itself chose stands;
          // a value not known takes the narrower road. The rule is PURE src/resume-continuity.js restartCarry (r15096: over a pick saved since that run began it lays nothing); the model's ladder is untouched
          // r15131: can a picked account start one here? A login's own spawn answer (a pool: any member signed in whose subscription still serves; a provider: a model it can start, `held` = the one this start is held to); accounts not read yet are no «cannot»; a paired machine may hold the login itself, so there it is not asked
          let asked = true;   // row B-04b2: did the disk say anything of these accounts in time? If not, that is no «cannot» either: the start itself is refused by name below
          const canStart = (acct, held = '') => { if (!asked) return true; try { const a = accounts.get(acct); if (a && a.type === 'pooled') return accounts.poolMembers(acct).some((m) => (accounts.serveStateOf(m.id) || {}).state !== 'lapsed'); const m = accounts.providerModelFor(acct, backend, held); if (m && !m.ok) return false; accounts.resolveForSpawn(acct, backend, { aside: {} }); return true; } catch (e) { return !!(e && e.code === 'accounts_unread'); } };
          const serves = (acct, model) => { try { const m = accounts.providerModelFor(acct, backend, model); return m ? !!m.ok : require('./model-family.js').loginModel(model); } catch { return false; } };   // r15186: can a start on that account be commanded with it (a provider answers for its own rows; a login or a pool of them takes the CLI's own words)
          // 主开发 r16359: the run it names is known to this hub, or its kept record says it (a hub restarted in between), or the restart takes the narrower road, said in the line
          const restarts = !!(data.resume && data.resumeId && !data.fork && data.restartOf), OPS = require('./server/conversation-ops.js');
          let ended = restarts ? OPS.runOf(activeSessions, data.restartOf.run) : null, known = '', argsLeft = false;
          if (restarts && !ended) { const k = await require('./server/boot-restore.js').keptRunOf(backend, String(data.resumeId), data.restartOf); ended = k.run; argsLeft = k.argsLeft === true; known = k.run ? 'its kept record' : `not known (${k.why})`; }
          if ((third && !takesForm(data.form)) || (ended && ended.form && data.form === undefined && data.mode === 'terminal' && !takesForm(ended.form))) break;   // row B-1c52: asked again, for its machine may have been found since · a restart comes back in the form its run had, or says why not: never as a terminal in silence
          if (third) { const version = await THIRD.oldOne(cliCmds?.current?.('claude') || CLAUDE_CMD, cliCmds); if (version) { ws.send(JSON.stringify(THIRD.errorOf('old', data.reqId, { version, since: THIRD.SINCE }))); break; } }
          if (restarts) await OPS.savesHeard(data);   // row B-d14f
          if (restarts) ended = OPS.restartNote(ended, data);   // row B-f2a0: what is saved with it by now, and what of that was picked since that run began
          else if (data.resume && data.resumeId && !data.fork && !data.heldSid && (!data.keeperSid || (data.accountId && data._paysThere !== data.accountId))) { await OPS.savesHeard(data, { bound: !data.hostId && !!(harness && harness.store && harness.store.accountBound === true) }); OPS.resumeNote(data); }   // row B-4e07: a plan that stands beside the saved mode: the start is in the plan (one that names an account lets go below of the run its card named, and may begin a new program: it is asked too)
          if (ended && ended.accountOnly) known = `not known but for who pays it, the mode it named or how it was started (it had gone back into a program that ran already)${known ? ', by ' + known : ''}`;
          // ROW B-a2bc: WHOSE WORD THE ACCOUNT IS that this conversation is saved with: one VibeSpace noted itself as its terminal left it is nobody's pick (`noted`: src/stated-picks.js ⑫)
          const itsKey = data.resume && data.resumeId && !data.fork ? `${backend}:${data.resumeId}` : '', noted = itsKey ? OPS.notedWith(itsKey) : '';   // (a list that cannot be read: what the sender says stands, as a pick)
          // …AND A PERSON WHO NAMES THE ACCOUNT OF THIS START MEANS IT FOR THE CONVERSATION (the Resume bar, the billing switcher: the page's one door for that, `keepAccount`, with how long ago it was pressed as the start was made, and when by this hub's clock where the page knows it: pressedAt). Saved below, once the start runs on it.
          // A press alone: never a wake's word, a For-you reply's, an automation key's, one of many's or any start's by itself
          const asks = itsKey && data.keepAccount && typeof data.keepAccount === 'object' && data.accountId && pressed(ws, data) && data.bulk !== true && !(ws && ws._byKey === true) ? { account: String(data.accountId), at: pressedAt(data.keepAccount, (held && held.askedAt) || Date.now()) } : null;
          const carryOn = (read = true) => { asked = read; return restartCarry(data, ended, { noted, listed: OPS.accountWith(itsKey), keyOpened: () => OPS.keyOpened(data.restartOf.run, data.resumeId), strictest: SP.strictestPermission || '', accounts: !!(harness && harness.creds), bound: !data.hostId && !!(harness && harness.store && harness.store.accountBound === true),
              canStart: data.hostId ? null : canStart, serves, argsLeft }); };
          // …and `canStart` reads that account's sign-in (a pool: every member's): beside the loop, for the one restart that asks it, one nobody pressed
          const picked = restarts && data.restartOf.alone === true && !data.hostId && typeof accounts?.besideTheLoop === 'function' ? [...new Set([data.savedPicks && data.savedPicks.account, ended && ended.saved && ended.saved.account, OPS.accountWith(itsKey)])].filter((x) => x && typeof x === 'string') : [];
          const carry = !restarts ? null : picked.length ? await accounts.besideTheLoop(picked, backend, carryOn) : carryOn();
          if (carry) carry.owes = OPS.stillOwed(itsKey, carry.owes);   // row B-604a: …and of what was ticked for it, only what is offered with it still: a person may have given it, or let it go, since
          let savedSaid = data.savedPicks;   // row B-8604: what the sender says is saved NOW: a pick put off is laid over below as what was saved before it
          const askedName = data.sessionName;
          if (carry) { Object.assign(data, carry.data); if (goesOnGiven(data.sessionName, { given: carry.nameExplicit, asked: askedName, folder: data.cwd })) delete data.nameGiven; if (carry.unheard) savedSaid = data.savedPicks; data._pickPutOff = carry.putOff; console.log(restartLine(backend, data.resumeId, carry, known)); }
          // row B-22bb: WHO PAYS A FORK IS THIS HUB'S ANSWER (src/server/fork-start.js payerOf), whoever asked for it: one that names no account goes where a Resume of its source would. Its dialog showed that answer, and says so here
          // (`forkTold`): another payer by now starts nothing, and neither does a start on a machine this create found by itself, where that machine's own login may pay (`_hostFound`, 主开发 r17225). An account nobody picked that was removed is the default's to pay, told by the dialog, or once it runs. A picked one refuses the fork by name below; so does a source that may be a run still being read, here. On another machine
          // the dialog may have named that machine's own login in place of the default (`own`): the start is held to that login too (`named`, below)
          data._forkGone = false; data._forkPays = null;   // (this side's own words, never a frame's)
          if (data.fork && data.resumeId && !data.accountId) {
            const FORK = require('./server/fork-start.js'), told = data.forkTold, pays = await FORK.payerOf({ ...data, backend }, { activeSessions, harness, accounts });
            if (pays && pays.unread) { const name = pays.lost, key = name ? FORK.PAYER_LOST : FORK.PAYER_UNREAD; ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'run_unread', resumeId: data.resumeId, i18n: { key, ...(name ? { params: { name } } : {}) }, message: key.replace('{name}', () => name) })); break; }
            if (FORK.paysAnother(told, pays, data.hostId, data._hostFound === true)) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'fork_pays_another', resumeId: data.resumeId, i18n: { key: FORK_PAYS_ANOTHER }, message: FORK_PAYS_ANOTHER })); break; }
            if (pays) {
              savedSaid = { account: pays.saved ? pays.id : '' }; data._forkGone = pays.gone && !told; data._forkPays = pays;
              data.accountId = pays.id || (told && told.own === true && data.hostId ? 'subscription' : undefined);
              if (pays.saved) data.spawnOriginHint = { ...(data.spawnOriginHint || {}), account: 'chosen' };
            }
          }
          // rows B-ea64 / B-0848: A CONVERSATION NOBODY HAD SPOKEN TO YET, begun in a terminal after another one, has nothing saved with it: how the one before it was saved to run is saved with it from its first word on. Started
          // again before one (a Restart, a Resume by any door, after this hub or its computer was started again too) it starts so, and has it saved then (below). Where that list cannot be read nothing is started: it might start wider
          const due = data.resume && data.resumeId && !data.fork && !data.keeperSid ? (carry && carry.takes ? { from: carry.takes, stood: STATED.stoodBack(carry.stood), paid: '' } : await OPS.takesOf(activeSessions, backend, String(data.resumeId))) : null, takes = due && due.from;
          const unsaid = data.resume && data.resumeId && !data.fork && !typedHere && typeof SP.sameIdArgs === 'function' ? await OPS.unsaidIn(activeSessions, backend, String(data.resumeId)) : false;   // row B-853f: has nobody ever said a word in it, as far as this hub knows
          const ranLast = unsaid === true ? await OPS.lastRunOf(activeSessions, backend, String(data.resumeId)) : null; let here = {};   // …and what that window was opened with; `here`: what a new conversation gets
          let from = null, laidHere = false;
          if (takes) {
            let own = null;
            try { own = OPS.savedWith(`${backend}:${data.resumeId}`); from = due.stood ? due.stood.saved : OPS.savedWith(`${backend}:${takes}`); }   // (row B-69d0: as that one stood when this one began. What is saved with this one itself is read first, whatever is noted: it stands over that, and a page may not have heard of it)
            catch (e) { const words = i18nKey('The settings this conversation is to start with cannot be read right now, so nothing was started. Try again in a moment.'); ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: (e && e.code) || 'store_unread', resumeId: data.resumeId, i18n: { key: words }, message: words })); break; }
            const named = !!data.accountId;
            Object.assign(data, onlyModels(takenStart(data, STATED.startsBy(own, from), { restarts: !!carry, keyed: !!ws && ws._byKey === true, paid: due.paid })));
            laidHere = !named && !!data.accountId;   // (row B-a2bc, below)
          }
          // (row B-a2bc) …and one nobody had spoken to goes on the account of its last run, by the rules above, no word of its sender: picked where it was picked for the one before it, else nobody's. A wake was judged on another one where that account was
          // removed (`_ranGone`, below): picked for the one before, it is not given way, and refuses this start by its name as at any other door
          const pickedFor = STATED.pickedAccountOf(from), told = ws && typeof ws._ranGone === 'string' ? ws._ranGone : '', stays = !!told && pickedFor === told; if (stays) data.accountId = told;
          if (noted && !asks && (savedSaid ? savedSaid.account : data.accountId) === noted) savedSaid = { ...savedSaid, account: '' };
          if (takes && data.accountId && !(savedSaid && savedSaid.account) && (pickedFor === data.accountId || laidHere || (carry && /^(run|stands-in)$/.test(carry.from.account || '')))) savedSaid = { account: pickedFor === data.accountId ? pickedFor : '' };
          data._loginSaid = !!(carry && carry.loginSaid);   // r16410: this machine's own login, laid by the rule above and stated by nobody: the two looks for a process that still runs on a paired machine go on (src/spawn/ssh.js, dial.js); never a frame's word
          data._runLeftArgs = (carry && carry.argsLeft) || false;   // row B-4492: this hub's record says that the run this restart goes on from was started without the instance's arguments that name a mode, or (of a program nobody here can speak for) the mode it named; never a frame's word either
          data._modeNotKnown = !!(carry && carry.argsLeft === true && carry.from.permission === 'strictest');   // …and where that word is all that is known of it, the mode this restart names is the rule's stand-in, not that run's: the notice says so (主开发 r17225)
          if (over && over.left) { data._runLeftArgs = true; data._modeNotKnown = over.unknown; }   // …or its record of the window that is started anew (row B-0848)
          const startAsked = WINDOWS.startAs(data);   // row B-0848: how it is started, as asked (a restart: as the run it names had it)
          const startedByKey = carry ? carry.byKey : over ? over.byKey : ws && ws._byKey === true ? true : data.keeperSid ? null : false;   // r16359: …an automation key's own open or resume says so on its creator (this side's object, never the frame); a restart goes on as the run it names; one attached to a process that runs already: not known (found only as it is spawned: src/spawn/ssh.js, dial.js say so there)
          // 主开发 r15027 (the name's roads): A RESUME THAT NAMES NOTHING takes the name its own kept record holds — a conversation is never
          // renamed «Session N» by its resume; a name nobody gave stays nobody's word
          let keptGiven = null, keptNames = null;
          if (data.resume && data.resumeId && !data.fork && !data.keeperSid) {
            let kept = null; try { kept = (await require('./server/boot-restore.js').keptRecordOf(`${backend}:${data.resumeId}`))?.meta || null; } catch { kept = null; }
            keptNames = kept; const saved = CALLED.savedName(`${backend}:${data.resumeId}`), own = saved ? { name: saved, explicit: true } : CALLED.ownIn(kept);   // (the person's own name first, as it stands now)
            if (own.name && !(typeof data.sessionName === 'string' && data.sessionName.trim())) { data.sessionName = own.name; keptGiven = own.explicit; }
          }
          const goesOnHere = () => (data.mode === 'chat' || third) && !!data.resume && !!data.resumeId && !data.fork;   // row B-cf46: the same conversation going on in a chat, whoever started it — never a fork, never a terminal (one of the third mode has a box: row B-1c52)
          const keptChat = goesOnHere() && !OPS.lastChatOf(activeSessions, backend, data.hostId, data.resumeId) ? await OPS.keptChatOf(backend, String(data.resumeId)) : null;   // asked only where this hub's memory knows nothing
          // A RESUME THAT STATES NO ACCOUNT GOES TO THE ACCOUNT ITS CONVERSATION IS HELD ON (lane dead-socket-keeps-chat-meta
          // r2 — the ONE seam every door crosses: the page's Resume, the For-you reply reopen, an automation's open): the
          // conversation's stopped row names it (a kept meta's, the account root whose index lists it); a harness that keeps
          // a conversation in its account's own store with no account named is refused by name — never the default, whose
          // store does not hold it (acceptance r1: a For-you reply started agy on the default and adopted a NEW conversation).
          // B-4373 unit B (the memo's unit 3; its home ruled by 主开发 r6902): A CONVERSATION's POOL MARK is read from its ONE home by its own
          // id (src/server/pool-marks.js) — never the page's word; asked only for a harness whose pools are member-bound (capsOf … memberBound).
          // A mark that cannot be read refuses the resume BY NAME (r6902 law 4) — never a default. A resume that STATES a member-bound pool
          // (it has no current account) lands on the account that HOLDS the conversation — the seam just below answers it — never a pick
          delete data._poolMarkOf;
          // 主开发 r7105 (B3): A RESUME THAT STATES A MEMBER-BOUND POOL OR CARRIES A MARK (`boundResume`) LANDS ONLY ON THE ONE ACCOUNT TOLD
          // TO HOLD IT: the conversation's OWN files in each account's store (the harness's `store.holders` — the r6946 measure: never the
          // shared index); the seam's stopped row is asked ONLY when that lookup gives no reply (no hook, or it threw — 主开发 r7488), and a
          // store it could not read refuses. «Not known» and «two accounts each hold a copy» are REFUSED BY NAME, nothing spawns
          // — never the machine's own login (whose store does not hold it), never «the first that matches» (a stale copy is two histories)
          let boundResume = null;
          if (data.fork && data.accountId && !data.hostId && capsOf(backend).memberBound === true) {   // (b) a FORK that states such a pool
            let fp = null; try { fp = accounts.get(data.accountId); } catch { fp = null; }
            if (fp && accounts.memberBoundPool(fp)) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'pool_fork_member', resumeId: data.resumeId || null, pool: fp.id, i18n: { key: i18nKey("A conversation of pool \"{pool}\" is not forked into the pool — the fork would start on an account whose store does not hold the conversation it copies; fork it on the account that holds it."), params: { pool: fp.name || fp.id } }, message: `a conversation of pool "${fp.name || fp.id}" is not forked into the pool — the fork would start on an account whose store does not hold the conversation it copies; fork it on the account that holds it` })); break; }
          }
          if (data.resume && data.resumeId && !data.hostId && !data.fork && capsOf(backend).memberBound === true) {
            const PM = require('./server/pool-marks.js').shared();
            let mk = null;
            try { mk = PM ? PM.markOf(backend, String(data.resumeId)) : null; }
            catch (e) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: (e && e.code) || 'store_unread', resumeId: data.resumeId, i18n: { key: i18nKey("This conversation's pool mark could not be read ({why}) — it is not resumed until it reads."), params: { why: String((e && e.message) || 'held').slice(0, 160) } }, message: `this conversation's pool mark could not be read (${String((e && e.message) || 'held').slice(0, 160)}) — it is not resumed until it reads` })); break; }
            if (mk) { data._poolMarkOf = mk.pool; boundResume = mk.pool; }
            let stated = null; try { stated = data.accountId ? accounts.get(data.accountId) : null; } catch { stated = null; }
            if (stated && accounts.memberBoundPool(stated)) { data.accountId = null; boundResume = stated.id; }   // no account to resume on: the holder answers below
            if (boundResume && !data.accountId) {
              let hr = null; try { const st = harnessOf(backend)?.store; hr = st && typeof st.holders === 'function' ? await st.holders(String(data.resumeId)) : null; } catch { hr = null; }
              const hs = Array.isArray(hr) ? hr : hr && Array.isArray(hr.holders) ? hr.holders : null;
              // 主开发 r7488: a store that could NOT BE READ (a stat failed, the accounts' folder unlisted, the lookup past its bound) leaves the holder untold — REFUSED BY NAME, nothing spawns (never the other root's stale copy, never the machine's own login)
              if (hr && Array.isArray(hr.unread) && hr.unread.length) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'resume-holder-unknown', resumeId: data.resumeId, pool: boundResume, unread: hr.unread.length, i18n: hr.timedOut ? { key: i18nKey("The account that holds this conversation cannot be told yet — the account stores did not answer in time; nothing was started. Try again in a moment.") } : { key: i18nKey("The account that holds this conversation cannot be told yet — {n} of the account stores could not be read; nothing was started. Try again in a moment."), params: { n: hr.unread.length } }, message: `the account that holds this conversation cannot be told yet — ${hr.timedOut ? 'the account stores did not answer in time' : `${hr.unread.length} account store(s) could not be read`}; nothing was started. Try again in a moment.` })); break; }
              if (Array.isArray(hs) && hs.length > 1) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'resume-two-holders', resumeId: data.resumeId, accounts: hs.map((x) => x || 'subscription'), i18n: { key: i18nKey("{n} accounts each hold a copy of this conversation ({names}) — it is not resumed on any of them: a conversation of this pool lives under one account at a time."), params: { n: hs.length, names: hs.map((x) => { let a = null; try { a = x ? accounts.get(x) : null; } catch { a = null; } return (a && a.name) || x || 'this machine\'s own login'; }).join(', ') } }, message: `${hs.length} accounts each hold a copy of this conversation (${hs.map((x) => { let a = null; try { a = x ? accounts.get(x) : null; } catch { a = null; } return (a && a.name) || x || 'this machine\'s own login'; }).join(', ')}) — it is not resumed on any of them: a conversation of this pool lives under one account at a time` })); break; }
              if (Array.isArray(hs) && hs.length === 1) formPays = false, data.accountId = hs[0] || 'subscription';   // its own files name its one holder (null: this machine's own login — meant by the holder law, and it cannot arise today: a mark is put only on a conversation of a pool's member, a named account whose own store holds it, and the machine's own login is never a member; 主开发 r7488)
              if (Array.isArray(hs) && hs.length === 0) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'resume-holder-unknown', resumeId: data.resumeId, pool: boundResume, i18n: { key: i18nKey("No account's store on this machine holds this conversation — it is not resumed on another account.") }, message: 'no account\'s store on this machine holds this conversation — it is not resumed on another account' })); break; }
            }
          }
          const openedBefore = data.resume && data.resumeId ? (carry && carry.opened) || await openedModeOf({ backend, id: data.resumeId, activeSessions }) : null;   // …a restart: as the run it names has it, whose record may be on its way to the disk still
          const saysWho = !!data.accountId || typedHere;   // (by its sender, or by the restart's rule above; else the look below names it. A typed flag comes with a form that says «Default» where it names nobody)
          if (data.resume && data.resumeId && !data.hostId && !data.accountId && !data.fork) {
            let held = null;
            try { held = await require('./routes/sessions').heldAccountOfNow(backend, data.resumeId, { accounts }); } catch { held = null; }   // B-a5a4 (3): before the first sweep too
            if (held && held.refuse) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: held.code || 'resume-account-unknown', resumeId: data.resumeId, message: held.refuse, ...(held.i18n ? { i18n: held.i18n } : {}) })); break; }   // B-4373 slice 1a: a move in flight / a holder record not read, by its own code
            // row B-eccc: New Session's «Default» beside a typed flag is the account a new session takes, not the one that conversation ran on last; a program whose conversations live in one account's store has the account that holds it all the same
            if (held && held.accountId && (!typedHere || !!(harness && harness.store && harness.store.accountBound === true))) { data.accountId = held.accountId; formPays = false; }
            // 主开发 r7105 (B3): a bound resume whose holder nobody can tell is REFUSED BY NAME — «nothing said» is no account to start on
            if (boundResume && !data.accountId) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'resume-holder-unknown', resumeId: data.resumeId, pool: boundResume, i18n: { key: i18nKey("The account that holds this conversation cannot be told yet — it is not resumed on another account; try again once the hub has read its accounts' conversations.") }, message: 'the account that holds this conversation cannot be told yet — it is not resumed on another account; try again once the hub has read its accounts\' conversations' })); break; }
          } else if (data.resume && data.resumeId && !data.hostId && data.accountId && !data.fork) {
            // B-a5a4 r1 (1): an account-bound harness resumes ONLY on the account its conversation's row names
            let wrong = null;
            try { wrong = await require('./routes/sessions').boundElsewhereOf(backend, data.resumeId, data.accountId, { accounts }); } catch { wrong = null; }
            // B-a5a4 follow-up: the account that holds it, named (the sentence filled; its key + params for the page's words)
            if (wrong && wrong.refuse) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: wrong.code || 'resume-account-bound', resumeId: data.resumeId, accountId: wrong.accountId, message: wrong.message || wrong.refuse, ...(wrong.params ? { i18n: { key: wrong.refuse, params: wrong.params, ...(wrong.words ? { words: wrong.words } : {}), ...(wrong.names ? { names: wrong.names } : {}) } } : {}) })); break; }
          }
          // ROW B-a2bc (主开发 r17147 / r17186): …AND ONE THAT NOBODY PICKED AND THAT WAS REMOVED SINCE IS NOBODY'S: this start takes what a New Session takes today, the default by the default's own rules, on another machine too, and with none set its machine's own login.
          // A person's press was asked first (src/resume-account.js `run-gone`) and names the account; every other start says it once its program runs (`ranGone`, below). One picked for the conversation is refused by its name further down
          let ranGone = stays ? '' : told;   // (a wake: judged on the account that pays instead, and named so: src/server/delivery-wake.js; this side's object, never a frame's word)
          if (data.resume && data.resumeId && !data.fork && data.accountId && !boundResume && (savedSaid ? !savedSaid.account : !saysWho || /^(run|stands-in)$/.test((carry && carry.from.account) || '')) && require('./server/fork-start.js').removedNow(data.accountId, backend, accounts) && !(harness && harness.store && harness.store.accountBound === true)) { ranGone = String(data.accountId); data.accountId = null; }
          // ONE counter value for BOTH the id and the socket name (a fleet user's
          // 2026-08-11 incident, proven in production data): sockName re-read
          // `sessionCounterRef.value` ~100 lines and several AWAITS later
          // (cwd preflight, host inference, findKeeperFor), so a burst of
          // concurrent creates — exactly what a multi-agent orchestrator
          // produces — had every session read the counter's LATEST value:
          // four sessions with ids sess-21/22/31/34 all took sockName cw-36,
          // differing only in the Date.now() millisecond. Two landing in the
          // SAME millisecond share a socket path AND a session-meta file, so
          // one session's metadata (name, claudeSessionId, account, taskId)
          // silently overwrites the other's — the state-crossing class.
          const seq = ++sessionCounterRef.value;
          const id = 'sess-' + seq + '-' + Date.now();
          // cwd default: a REMOTE/DIAL session with no explicit cwd must land
          // in the DEVICE's home, NOT this server's (B-0d70: the pod's
          // /home/<user> doesn't exist on a Mac → `cd` failed and, on the
          // pipe-session path, a nonexistent spawn cwd crashed the daemon).
          let cwd = data.cwd || '';
          let cwdRecreated = false; // B-7812: set when the missing cwd was rebuilt on user confirm
          // Server-side twin of the client's stripCwdHostLabel (utils.js): the
          // sidebar's folder-grouping display cwd "<host name>: /path" leaked
          // into persisted openSpecs, and a resume that `cd`'d into the literal
          // label fell back to $HOME — claude then said "No conversation found"
          // (real incident, userL h200). Strip iff the remainder is a real
          // absolute/home path; heals old clients + already-persisted layouts.
          {
            const bare = require('./user-state-ops.js').bareFolder(cwd);   // THE ONE label rule (the follow, 主开发 r11489 F1: a POSIX, a drive-letter and a UNC path)
            if (bare !== cwd) { console.warn(`[session] ${id}: a machine's label before its folder was stripped (${data.hostId || 'this machine'})`); cwd = bare; }
          }
          // 主开发 r14865 / r14868 (lane hub-loop-stalls, unit three): A CODEX CONVERSATION RUNS IN ITS THREAD'S OWN FOLDER — at every
          // resume the folder handed here is judged against the thread's own (src/server/resume-thread-folder.js, the descriptor's
          // store hook read off the loop): moved back only on the proof, else kept where it was and said once by id
          if (cwd && data.resume && data.resumeId && !data.fork) {
            try {
              const tst = harnessOf(backend)?.store;
              if (tst && typeof tst.threadFolder === 'function') cwd = (await require('./server/resume-thread-folder.js').startFolder({ data, cwd, hstore: tst })).cwd || cwd;
            } catch (e) { console.warn(`[codex-folder] ${String(data.resumeId).slice(0, 40)} — the thread's own folder was not judged (${(e && (e.code || e.name)) || 'Error'}), kept where it was`); }
          }
          if (!cwd) {
            if (data.hostId && hosts) {
              try { const hh = hosts.get(data.hostId); cwd = (hh && await hosts.homeDir(hh, { by: pressedBy(ws, data) })) || ''; } catch { }
            }
            if (!cwd) cwd = os.homedir();
          } else {   // 主开发 r7317 (6): a SHELL asks the start door too — refused like a conversation, never the bare folder, never $HOME in
            // its place; spawn.homeFallback (shell) keeps $HOME for a MISSING folder only (no recreate, no cwd-missing refusal below)
            // Spawn-cwd preflight (2.226.0, user directive "不要静默失败"): an
            // EXPLICIT cwd that doesn't exist used to fall back to $HOME
            // silently — for claude/codex that broke resumes ("No conversation
            // found" from the wrong project dir) and misplaced new sessions.
            // Fail fast with the honest reason. BEST-EFFORT: only a definitive
            // MISSING refuses; a probe error/timeout proceeds as before.
            // (Shell terminals keep the home fallback — a terminal in $HOME is
            // usable; a transcript-coupled session in the wrong dir is not.)
            let missing = false;
            let hostName = '';
            const dirMissing = () => require('./server/cwd-wait.js').missingAt(cwd, { label: `the start of ${id}` });   // 主开发 r7317: THE one folder probe of every start door
            try {
              if (!data.hostId) {
                // Child-process probe, NEVER node fs (§2.108.3 hung-mount
                // doctrine: a wedged FUSE path blocks sync fs / eats a
                // threadpool slot; a stuck child just gets killed by timeout).
                missing = await dirMissing();
              } else if (hosts && !SP.homeFallback && !data.heldSid) {   // a shell on another machine: that machine's folders are its own (r7317 (4)), no probe; nor for the way back: nothing starts in it (B-fb3d, B-a69b)
                const hh = hosts.get(data.hostId);
                if (hh) {
                  hostName = hh.name || hh.host || '';
                  // 主开发 r14049 (B-3972 S2): THE FOLDER IS AN ENCODED ARGUMENT of the one builder, never text — read as written, as the start's
                  // own `cd` reads it (no home step); a refusal of the builder (a NUL, a length) is a probe failure, never a blocked create
                  const RCW = require('./remote-command.js');
                  const out = await Promise.race([
                    hosts._hostShell(hh, RCW.remoteCommand(`${RCW.decodeArg('d', 1)}; [ -d "$d" ] && echo __VS_DIR_OK__ || echo __VS_DIR_MISSING__`, [cwd]), { timeoutMs: 5000, by: pressedBy(ws, data) }),   // row B-0577: the start's own looks are its presser's
                    new Promise((r) => setTimeout(() => r(''), 5500)),
                  ]);
                  missing = String(out).includes('__VS_DIR_MISSING__');
                }
              }
            } catch { /* probe failure must never block a create */ }
            // A FOLDER THAT WAITS IS NOT GONE (B-864f, src/server/cwd-wait.js), asked for EVERY local cwd (a mount point left as a
            // bare folder passes `test -d`) and BEFORE the recreate below (an empty folder made under a mount point that is not up
            // would shadow the mount): the vault locked over the mount's secret ⇒ vault_locked (the page resumes it at the unlock);
            // a mount being brought up ⇒ waited for, bounded; a missing folder under a recorded mount still down ⇒ mount_down.
            if (!data.hostId) {
              const CW = require('./server/cwd-wait.js');
              let w = CW.verdict(cwd, { missing });
              if (w && w.why === 'mount_starting') {
                // B-ce65: SAID before the bounded wait — the page tells the person what the create waits for (the mount's name) and its
                // reply watchdog waits that long too, instead of «taking unusually long» at 15 s while the hub waits up to BACK_MS
                ws.send(JSON.stringify({ type: 'create-waiting', reqId: data.reqId, cwd, waitsFor: w.name, ms: CW.BACK_MS }));
                if (await CW.whenBack(cwd)) missing = await dirMissing();
                ws.send(JSON.stringify({ type: 'create-waiting', reqId: data.reqId, cwd, waitsFor: w.name, done: true }));   // its read (1): the wait is over — the page's line goes back to its own words
                w = CW.verdict(cwd, { missing });
                if (w && w.why === 'mount_starting') w = { ...w, why: 'mount_down' };   // it waited its bound: still not up
              }
              if (w && (w.why === 'vault_locked' || w.why === 'mount_down')) {
                global.__vsEvent?.('spawn-cwd-waits', `${w.why}/${data.resume ? 'resume' : 'new'}`);
                // B-edbe (主开发 r7242 (b)): a PARKED storage's refusal carries its mark — its next try, a try in flight, or the refusal that
                // stopped the tries — so the page says the door's own sentence (its dictionary form) where the person started it
                ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: w.why, cwd, waitsFor: w.name, ...(w.held ? { held: true } : {}), ...(w.parked ? { parked: w.parked } : {}), message: w.why === 'vault_locked' ? CW.lockedWords(cwd, w) : CW.downWords(cwd, w) }));
                break;
              }
            }
            // Recreate-empty-and-resume (B-7812, user-approved DANGER path):
            // only on the client's EXPLICIT flag (set after a red confirm that
            // spells out the files are gone). The resumed agent is told the
            // dir was recreated empty via prompt-context (_cwdRecreated) — the
            // user's hard requirement against silently continuing on a false
            // premise.
            if (!SP.homeFallback && missing && data.recreateCwd === true) {
              let made = false;
              try {
                if (!data.hostId) {
                  made = await new Promise((resolve) => {
                    execFile('mkdir', ['-p', cwd], { timeout: 8000 }, (err) => resolve(!err));
                  });
                } else if (hosts) {
                  const hh = hosts.get(data.hostId);
                  // 主开发 r14049 (B-3972 S2): the folder the builder's encoded argument; mkdir ends its options (a folder «-x» was read as one)
                  const RCW = require('./remote-command.js');
                  const out = hh ? await hosts._hostShell(hh, RCW.remoteCommand(`${RCW.decodeArg('d', 1)}; mkdir -p -- "$d" && echo __VS_MKDIR_OK__`, [cwd]), { timeoutMs: 8000, by: pressedBy(ws, data) }) : '';
                  made = String(out).includes('__VS_MKDIR_OK__');
                }
              } catch { }
              if (made) {
                missing = false;
                cwdRecreated = true;
                global.__vsEvent?.('spawn-cwd-recreated', data.hostId ? 'host' : 'local');
                console.log(`[session] ${id}: its missing folder was made again, on the person's yes (${data.hostId || 'this machine'})`);
              } else {
                ws.send(JSON.stringify({
                  type: 'error', reqId: data.reqId, code: 'cwd-mkdir-failed',
                  message: `Could not recreate the directory${hostName ? ` on ${hostName}` : ''}: ${cwd}`,
                }));
                break;
              }
            }
            if (missing && !SP.homeFallback) {
              global.__vsEvent?.('spawn-cwd-missing', `${data.hostId ? 'host' : 'local'}/${data.resume ? 'resume' : 'new'}`);
              ws.send(JSON.stringify({
                type: 'error', reqId: data.reqId, code: 'cwd-missing', cwd, hostName: hostName || undefined, ...await endNamed(),
                message: `Working directory does not exist${data.hostId ? " on the session's machine" : ''}: ${cwd}` +
                  (data.resume ? ' — the folder may have been moved or deleted; restore it or start a new session in a valid folder.' : ''),
              }));
              break;
            }
          }
          // row B-5418: a team's member does no more unasked than its lead may. BEFORE ITS FOLDER IS JUDGED: that door steps aside for a start whose own arguments say which settings files are read (`--setting-sources`), and this rule may leave those out
          if (!data.fork) { if (data.resume && data.resumeId && !ws._headless) await require('./server/conversation-ops.js').teamResumes(data, { person: ws._personPage === true, adapter }); }
          // WHAT THE FOLDER BRINGS OF ITS OWN (src/server/folder-door.js): how this chat starts in it is settled here, before anything of it stands. A person who opens it may be asked first; the page sends the same start again with the answer
          // (`folderAnswer`). Not for the way back into a program that runs: nothing starts there
          data._folder = null;
          { const door = require('./server/folder-door.js').installed();
            if (door && !data.heldSid && !data.keeperSid) {
              const unpressed = !!(ws && ws._headless) || data.byItself === true, again = !!(data.resume && data.resumeId && !data.fork);
              const s = { by: pressedBy(ws, data), agent: backend, chat: data.mode === 'chat', hostId: data.hostId || '', cwd, person: !unpressed, answer: ws && ws._personPage === true && !unpressed && ['with', 'without'].includes(data.folderAnswer) ? data.folderAnswer : null, may: !!(ws && ws._mayFolder), byKey: !!(ws && ws._byKey), ofTeam: !!((ws && ws._ofTeam) || (openedBefore && openedBefore.ofTeam)), again, tree: !!data.worktree, kept: (!data.fork && openedBefore && openedBefore.folder) || null, ran: !data.fork && !!openedBefore && require('./resume-line.js').apartOf(openedBefore) === null,
                goesOn: !!data.restartOf || (unpressed && again && !(ws && ws._byKey)), typed: require('./harnesses/claude-transport.js').flagWords(splitExtraArgs(data.extraArgs)).flags.some((a) => a === '--setting-sources' || a.startsWith('--setting-sources=')) };
              const v = await door.judge(s); if (v.asked || v.no) { ws.send(JSON.stringify({ ...(v.asked ? door.refusal(v.asked, data.reqId) : { type: 'error', reqId: data.reqId, ...v.no }), ...await endNamed() })); break; }
              data._folder = { s, v };
            }
          }
          // A KEY THAT ASKS AT EACH STEP (row B-36ef U3): what the files there allow whole is asked about by the start itself. THE TICK STAYS WITH THE CONVERSATION (主开发 r19337): whichever key brings it back, or a restart of ours of a run that asked.
          // A person's own start asks for nothing by itself, and the way back into a program that runs goes on as that was started
          { const was = !data.fork && openedBefore ? openedBefore.asks : null, each = data.mode === 'chat' && !data.hostId && !!(data.restartOf ? was && was !== 'kept' : startedByKey === true && ((ws && ws._asksEach) || was)), A = each ? require('./server/asks-said.js').installed() : null;
            data._asks = data.heldSid || data.keeperSid ? undefined : !each ? null : A ? await A.rulesFor({ agent: backend, folder: cwd, mode: data.permissionMode || null, brought: (data._folder && data._folder.v.how) || null, fences: (data._folder && data._folder.v.how === 'without' && data._folder.v.ask) || [] }) : { tools: [], but: [] }; }
          // PER-SESSION GIT WORKTREE preflight (owner ruling 9). `--worktree`
          // makes the CLI exit 1 outside a git repo BEFORE the session exists
          // ("Error: Can only use --worktree in a git repository, but <dir> is
          // not a git repository." — measured on 2.1.257), so the user would
          // see a window that died instantly with the reason buried in the
          // buffer. Refuse HERE, with the reason and scope:'action' (a
          // session-scoped error flips live windows read-only — inc-mt2arppw).
          // CS separation: `hostId` is a PARAMETER — the same probe runs
          // locally through a bounded child process and on any machine handle
          // (ssh host OR dial device) through hosts._hostShell, exactly like
          // the cwd preflight above. A probe that cannot ANSWER (unreachable,
          // timeout) is not a refusal: it is `null`, and the spawn proceeds
          // with the CLI free to speak for itself.
          // The CLI's gate is `WorktreeCreate hook OR git repo` (2.1.257:
          // `if(!pX() && !await rh())`), so the probe answers BOTH halves —
          // mirroring only the repo half would refuse the very configuration
          // the CLI's own error text tells a non-git user to create.
          if (data.worktree) {
            const refuseNow = worktreeRefusal({ backend, want: true, isGitRepo: true, hasWorktreeHook: null }); // caps-only check first (no probe for a harness that has no flag)
            if (refuseNow) {
              ws.send(JSON.stringify({
                type: 'error', reqId: data.reqId, scope: 'action', code: 'worktree-unsupported',
                message: `${backend} sessions cannot run in their own git worktree — that flag exists only on Claude Code.`,
              }));
              break;
            }
          }
          // …but the REPO probe may only gate the spawns that actually EMIT the
          // flag. Round-2 verifier: gating it on `data.worktree` alone refused
          // a spawn that would never have sent `--worktree` at all — a plain
          // RESUME (worktreeSpawnArgs `resume-rebinds`: the CLI re-enters its
          // own recorded worktree), which carries the standing pick on every
          // restart/resume-all. A user whose repo later disappeared (incl. the
          // B-7812 recreate-cwd path, which rebuilds the folder EMPTY) could
          // then never resume that conversation again, refused for a flag the
          // spawn does not send. That is exactly what the comment above
          // forbids: a preflight STRICTER than the CLI it protects is a false
          // refusal. `unsupported` above stays unconditional — asking a
          // harness for something it has no flag for is a broken promise
          // whatever the spawn kind, and accept-and-ignore is the 2.361.4
          // failure.
          const wtWillPass = worktreeSpawnArgs({
            backend,
            want: !!data.worktree,
            resume: !!(data.resume && data.resumeId),
            fork: !!data.fork,
          }).pass;
          if (wtWillPass) {
            let isGitRepo = null;
            let hasWorktreeHook = null;
            let hostName = '';
            try {
              if (!data.hostId) {
                isGitRepo = await new Promise((resolve) => {
                  execFile('git', ['-C', cwd, 'rev-parse', '--is-inside-work-tree'], { timeout: 6000 }, (err, out) => {
                    if (err && err.killed) return resolve(null);            // timeout ⇒ unknown, never a refusal
                    if (err && err.code === undefined) return resolve(null); // git missing / spawn failure ⇒ unknown
                    resolve(String(out || '').trim() === 'true');
                  });
                });
                // Only worth asking when the repo half already failed — this
                // is the rescue branch, not a fact any other surface wants.
                if (isGitRepo === false) hasWorktreeHook = await claudeWorktreeHookConfigured(cwd, managedClaudeDir || '');
              } else if (hosts) {
                const hh = hosts.get(data.hostId);
                if (hh) {
                  hostName = hh.name || hh.host || '';
                  // ONE round trip answers both halves — a second ssh hop to
                  // ask about the hook would double the preflight's latency on
                  // every non-repo folder.
                  // 主开发 r14049 (B-3972 S3): THE FOLDER IS AN ENCODED ARGUMENT of the one builder, never text — read as written (the start's
                  // own `cd` reads it so); `cd` ends its options (a folder «-x» was read as one: «not a repo», a wrong answer); the hook's grep
                  // still reads the folder's own settings from inside it; a refusal of the builder is a probe failure, as before
                  const RCW = require('./remote-command.js');
                  const out = await Promise.race([
                    hosts._hostShell(hh, RCW.remoteCommand(`${RCW.decodeArg('d', 1)}; cd -- "$d" 2>/dev/null && git rev-parse --is-inside-work-tree 2>/dev/null && echo __VS_GIT_OK__ || echo __VS_GIT_NO__; `
                      + `grep -l '"WorktreeCreate"' "$HOME/.claude/settings.json" .claude/settings.json .claude/settings.local.json 2>/dev/null | head -1 | grep -q . && echo __VS_WTHOOK_YES__ || echo __VS_WTHOOK_NO__`, [cwd]), { timeoutMs: 8000, by: pressedBy(ws, data) }),
                    new Promise((r) => setTimeout(() => r(''), 8500)),
                  ]);
                  const txt = String(out);
                  isGitRepo = txt.includes('__VS_GIT_OK__') ? true : (txt.includes('__VS_GIT_NO__') ? false : null);
                  hasWorktreeHook = txt.includes('__VS_WTHOOK_YES__') ? true : (txt.includes('__VS_WTHOOK_NO__') ? false : null);
                }
              }
            } catch { /* probe failure = unknown, never a refusal */ }
            const refusal = worktreeRefusal({ backend, want: true, isGitRepo, hasWorktreeHook });
            if (refusal) {
              global.__vsEvent?.('spawn-worktree-refused', `${data.hostId ? 'host' : 'local'}/${refusal.reason}`);
              ws.send(JSON.stringify({
                type: 'error', reqId: data.reqId, scope: 'action', code: 'worktree-not-a-git-repo', cwd, hostName: hostName || undefined,
                // The escape hatch is the CLI's OWN advice, so a user working
                // in another VCS is told what to configure instead of being
                // left at a dead end (and a hook we simply could not read is
                // named here rather than silently overruling them).
                message: `"Run in a git worktree" needs a git repository${data.hostId ? ` on ${hostName || "the session's machine"}` : ''}, and ${cwd} is not one — start the session there without the worktree option, run \`git init\` in that folder, or configure a ${refusal.hookEscape || 'WorktreeCreate'} hook in settings.json to use --worktree with another VCS.`,
              }));
              break;
            }
            if (isGitRepo === null) console.warn(`[session] ${id}: a worktree was asked for and the git-repo probe of its folder could not answer (${data.hostId || 'this machine'}) — letting the CLI decide`);
          }
          // ROOT FIX (2.304.0): the socket name is DERIVED FROM THE ID, not
          // minted independently. A session had TWO identities built from two
          // separate expressions (`sess-<seq>-<now>` and `cw-<seq>-<now>`);
          // any divergence between them — a re-read counter, a millisecond
          // drift, a future edit to one and not the other — silently maps two
          // sessions onto one session-meta file. Deriving makes them ONE
          // identity: the meta filename is now a pure function of the session
          // id, so a collision requires duplicate session ids, which the
          // counter+timestamp already excludes.
          const sockName = 'cw-' + id.slice('sess-'.length);
          const socketPath = path.join(SOCKETS_DIR, sockName);
          const sessionMode = data.mode === 'chat' ? 'chat' : 'terminal';
          const settingsHeldNow = () => { try { const h = serverSetting(Symbol.for('vibespace.settings-held')); return !!h && typeof h.kind === 'string'; } catch { return false; } };   // the hold's own fact (src/routes/persistence.js), as src/server/spend-guard.js reads it
          // ROW B-a545 (主开发 r16905 / r16912): A BRANCH STARTS WITH NO MORE LEAVE THAN ITS SOURCE KEEPS, whoever asked for it and whatever that create names: the narrower permission mode of the two, and what of the
          // source's tools narrows (the rule is PURE src/fork-keeps.js). What was taken from the source is saved with the branch. Judged behind the
          // checks of its machine and its folder (what the program's own setting is read from), and before the store mints a copy: a refusal leaves nothing behind
          data._branch = null; data._pickLeft = null; data._leftAs = ''; data._wordOf = ''; data._argsLeft = null; data._byHand = false; data._modeRule = null;   // (this side's own words, never a frame's)
          if (data.fork && data.resumeId) {
            const b = await require('./server/fork-start.js').branchOf({ ...data, cwd }, { activeSessions, adapter, harness, accounts });
            if (!b.ok) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: b.code, resumeId: data.resumeId, message: b.message, i18n: b.i18n })); break; }
            if (b.gives) Object.assign(data, onlyModels(takenStart(data, b.gives, { branch: true })));   // row B-0848: a source nobody had spoken to yet: how the one before it was saved to run
            Object.assign(data, { _branch: b, permissionMode: b.mode || undefined, tools: b.tools || undefined, ...(b.args ? { extraArgs: b.args, _argsLeft: b.argsLeft || null } : {}), ...(b.keep ? { spawnOriginHint: { ...(data.spawnOriginHint || {}), permission: 'chosen' } } : {}) });
            console.log(`[session] a fork of ${backend} ${String(data.resumeId).slice(0, 8)}: permission=${b.runs || '∅'}(${b.from})${b.keeps ? ' and what of its tools narrows' : ''}`);
          }
          // ROW B-4492 (主开发 r16952 / r16957): A STRICTER MODE A PERSON PICKED BY HAND WINS OVER THE INSTANCE'S «Default extra args», at every road that starts a conversation or starts it again: they end here
          else { Object.assign(data, require('./server/hand-mode.js').atStart(data, { before: from, person: ws._personPage === true, strictest: SP.strictestPermission || '', adapter, ownArgs: () => {
            try { return settingsHeldNow() ? null : harnessDeclares(backend, 'defaultExtraArgs') ? String(harnessSetting(backend, 'defaultExtraArgs') ?? '') : ''; } catch { return null; }
          } })); }
          const startRan = WINDOWS.startAsRan(startAsked, data);   // row B-0848: …and as these rules left it
          if (data._argsLeft) console.log(`[session] a start of ${backend} leaves out the default extra arguments that name another permission mode than ${data.permissionMode || '∅'}`);
          // Shell-style tokenization: quoted segments stay one argument (plain split broke e.g. --append-system-prompt "two words") —
          // THE ONE SPLIT (src/spawn/line.js), shared with the start's failure card (B-3972 (ii-c), r11890 M2)
          const extraArgs = splitExtraArgs(data.extraArgs);
          // …arguments that bring a conversation back: not one that a person's narrower word is owed to (row B-0848; a Resume was asked by its id above)
          { const out = !data.fork && !data.resumeId && capsOf(backend).terminalGoesOn === true && (adapter?.bringsBack?.(extraArgs) || (data.mode !== 'chat' && WINDOWS.listsBack(backend, extraArgs))) ? await STANDING.current().typedHeld(extraArgs, cwd, data.hostId || null, { backend }) : null; if (out) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...out })); break; } }
          // row B-9a0f (主开发 r19021): A RESTART OF A TERMINAL NOBODY HAD SPOKEN IN, OF A PROGRAM THAT TELLS ITS FIRST CONVERSATION ONLY ONCE SOMEBODY HAS (Codex; its window goes by its name alone till then): what a person left that terminal out of, by its window's name, this one is left out of too, on the disk before it starts, and it is out of the Task Groups that one was taken out of; where that cannot be written it does not start.
          // The marks of the groups come last, behind the exceptions: a start that is refused leaves nothing of a window that never was. Pressed on a row that is out of date, the terminal had a conversation by then: what that one was taken out and left out of goes along too (`ran`; r19078).
          // (Of the others the window is nobody till its first conversation is left out: STANDING.begins, below)
          if (over && !(data.mode !== 'chat' && capsOf(backend).terminalRecord === true)) {
            const O = require('./server/conversation-ops.js'), unread = O.marksUnread(), out = unread ? WINDOWS.anewRefusal(unread) : await STANDING.current().nameLeftOut(id, over.ran, over.of, over.seen), late = out ? null : O.outAlong(over.of, id, over.ran.filter((x) => !/^webui:/.test(x)).map((x) => `${backend}:${x}`));
            if (out || late) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...(out || WINDOWS.anewRefusal(late)) })); break; } over.rested = true;
          }
          // S9 (B-03f2): a harness whose STORE forks server-side (opencode:
          // POST /session/:id/fork on the serve API) mints the NEW conversation
          // id BEFORE the spawn — the session then resumes THAT id (the wrapper's
          // session/load), nothing to adopt later. The user asked for a fork:
          // any failure (not installed / serve parked / no fork endpoint / 404)
          // is refused LOUDLY here, never degraded into a plain resume (that
          // would put two writers on the parent — the B-4058 class).
          // 主开发 r13536 small 1: the host-less resume inference above may give the request a machine AFTER its minter was read — a store's
          // fork that now names a machine is refused by the paired-machine sentence, never a fall-through to the parent's resume there
          if (forkMinter === 'store' && data.hostId) {
            const refusedFork = forkRefusalOf(data, backend, machineNameOf(data.hostId));
            if (refusedFork) { ws.send(JSON.stringify({ type: 'error', code: refusedFork.code, reqId: data.reqId, message: refusedFork.message, i18n: refusedFork.i18n })); break; }
          }
          let forkMinted = null;   // row B-16eb: the id of the fork minted for this create
          if (data.fork && data.resume && data.resumeId && !data.hostId && typeof harnessOf(backend).store?.forkSession === 'function') {
            let forked;
            try { forked = await harnessOf(backend).store.forkSession(data.resumeId, { cwd }); }
            catch (e) {
              ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'fork-failed', message: `Fork failed: ${e.message}`, ...(e.i18n ? { i18n: e.i18n } : {}) }));
              break;
            }
            console.log(`[session] ${backend} fork minted ${forked.id} from ${data.resumeId}`);
            data.forkedFromId = data.resumeId;
            data.resumeId = forked.id;
            forkMinted = forked.id;
          }
          // ── RESUME CONTINUITY LADDER (B-6b6d, owner ruling 2026-09-07) ──
          // explicit pick > the CONVERSATION's own last value > instance
          // default (logged). The rule and the reason it is not two `||`
          // chains live in src/resume-continuity.js; the per-harness READER is
          // the descriptor's `store.lastTurn<Knob>` hook, whose presence IS the
          // "this harness can answer" declaration (codex: model+effort from its
          // rollout's turn_context; claude: model from the transcript's last
          // assistant record, and NO effort source at all — nothing claude
          // writes records it, so a claude resume with no pick commands none).
          // The client stopped filling the instance default on resumes in the
          // same change: it is a NEW-session default, and filling it there is
          // what suppressed this ladder and resumed an `ultra` conversation at
          // `xhigh` (2.369.62's known residue).
          {
            const isResume = !!(data.resume && data.resumeId);
            const hstore = (() => { try { return harnessOf(backend).store || {}; } catch { return {}; } })();
            // THE instance default of a spawn knob = the harness's DECLARED row
            // (design-harness-settings §5): typed, defaulted, and absent for a
            // harness that never declared it (a plain '' — never another
            // harness's value).
            const instDefault = (key) => { try { return harnessDeclares(backend, key) ? String(harnessSetting(backend, key) ?? '') : ''; } catch { return ''; } };
            const fromConversation = async (hook) => {
              if (!isResume || typeof hook !== 'function') return '';
              // A conversation whose records cannot be read is a MISSING FACT,
              // never a silent zero: it degrades to the instance default one
              // rung down, and the reason is logged verbatim (the swallowed-
              // degrade lesson).
              try { return (await hook(data.resumeId, cwd)) || ''; }
              catch (e) { console.warn(`[session] resume continuity: could not read ${backend} ${String(data.resumeId).slice(0, 8)} — ${e.message}`); return ''; }
            };
            // An explicit pick wins inside the ladder anyway, so do not pay for
            // a store read whose answer cannot be used (an opencode read talks
            // to the serve; a transcript read hits the disk, on the spawn path).
            // `explicit` is forwarded UNTOUCHED: only the ladder may decide what
            // `''` means, and on a NEW session it means a STATED "Auto (model
            // default)" rather than silence (r2 review — normalising it here is
            // how the dialog's explicit Auto became `codex.defaultEffort`).
            const pickKnob = async (explicit, hook, key) => {
              const stated = explicit !== undefined && explicit !== null && String(explicit).trim() !== '';
              const conversation = stated ? '' : await fromConversation(hook);
              return resumeSpawnPick({
                explicit, conversation, instanceDefault: instDefault(key),
                resume: isResume, hasSource: typeof hook === 'function',
              });
            };
            const picks = {
              model: await pickKnob(data.model, hstore.lastTurnModel, 'defaultModel'),
              effort: await pickKnob(data.effort, hstore.lastTurnEffort, 'defaultEffort'),
            };
            // …and on a NEW session the client already ran the same ladder to
            // fill its own chip, so a resolved `<prefix>.default*` arrives here
            // as a bare string indistinguishable from a pick. `spawnOriginHint`
            // is the client saying which it was; applyOriginHint may only turn
            // OUR 'chosen' into 'instance'/'harness' and never touches the value
            // (round 3 — src/resume-continuity.js carries the whole argument).
            const hint = data.spawnOriginHint || {};
            picks.model.origin = applyOriginHint(picks.model.origin, hint.model);
            picks.effort.origin = applyOriginHint(picks.effort.origin, hint.effort);
            if (carry && carry.effortOrigin) picks.effort.origin = carry.effortOrigin;   // r15027: the run's effort (laid ⇒ its origin is said, r15131) keeps the origin it had there — the page's hint speaks of what IT resolved, which had none
            if (carry && picks.effort.origin === 'instance' && !carry.effortOrigin) picks.effort = { value: '', origin: 'harness' };   // …and a restart never takes the instance's effort
            if (isResume && data.mode !== 'chat' && picks.model.origin === 'instance' && adapter && adapter.terminalResumesAsSaved === true) picks.model = { value: '', origin: 'harness' };   // OpenCode's terminal (主开发 r19504): what is saved with the conversation, or none
            // A MODEL GOES WITH ITS PROVIDER (rows B-a545, B-a2bc, B-206b, B-fc32; 主开发 r17638), at a Resume and at a fork alike: the hub's one question (src/server/fork-start.js staysBehind) asks whether the picked word, or the one read back from the conversation, is another account's, a third
            // party's, that the account which pays now does not have: that one was removed since, or the conversation was moved, or the fork starts elsewhere. Then the start takes that account's default, what is saved stays, and it is said once it runs. The run keeps whose word it is (`_modelLeft`), for the next start of
            // that conversation, also where it was asked for since nobody knew whether that account has it; a fork that left one only where its program reads the model back from the conversation, for nothing of the pick is saved with it. Looked up only for a word that is none of the login's own (the adapter's
            // `loginTakesModel`); a pick on a provider's account is answered for by that one below, `pvModelHere` (`onPv`), a locked model goes along wherever (`locked`; a provider that has it not refuses that start by its name), and whose word it is, is noted all the same. A FORK WHOSE SOURCE'S PAYER NOBODY KNOWS (`pays` '', rounds 718 / 724), or whose source is another machine's, leaves a word behind that is none of Claude Code's own: it may be a provider's; and so does one whose source is on a provider that stands, where nobody can say whose the word is (`adrift`: that provider's list may have dropped the row it was picked by), for a first message that is refused is the worse end
            const FS = require('./server/fork-start.js'), words = typeof adapter.loginTakesModel === 'function', own = words && adapter.loginTakesModel(picks.model.value, require('./model-family.js').loginWord), strange = isResume && !data.hostId && !!picks.model.value && /^(chosen|conversation)$/.test(picks.model.origin) && !own, onPv = picks.model.origin === 'chosen' && require('./provider-ids.js').isThirdPartyAccount(data.accountId);
            const judged = strange ? await FS.staysBehind({ backend, id: String(data.resumeId), model: picks.model.value, on: data.accountId || (data._forkPays ? data._forkPays.on : OPS.openDefaults(backend, { accounts }).accountId) || '', read: picks.model.origin === 'conversation', gone: ranGone, named: saysWho || !!data.fork, locked: !!data.modelLock, run: ended }, { activeSessions, harness, adapter, accounts }) : null, lostPv = judged && !onPv ? judged.as : '';
            const unsure = !!data._branch && data._branch.pays !== 'login' && (!data._branch.pays || !strange || judged.adrift) && words && !own && !data.modelLock && picks.model.origin === 'chosen' && !(accounts && typeof accounts.providerModelFor === 'function' && accounts.providerModelFor(data.accountId, backend, ''));
            data._wordOf = judged && !((lostPv || unsure) && data._branch && words) ? judged.note : '';
            if (lostPv || unsure) { data._pickLeft = picks.model.value; data._leftAs = lostPv; picks.model = { value: '', origin: 'harness' }; }
            // Every downstream reader (the spawn, the pool chooser's declared
            // model, _spawnModel, the lock's implicit target, session._effort)
            // must see the value this session ACTUALLY starts with — one
            // resolved fact, not the request's intent.
            data.model = picks.model.value || undefined;
            data.effort = picks.effort.value || undefined;
            data._modeAsked = data.permissionMode || '';   // r15542: the mode AS ASKED — the strict word laid below is the hub's own while it cannot read the settings, never the person's pick
            // THE SETTINGS HELD UNREAD (B-2063 C, 主开发 r15143): a new start that states no mode takes the strict word the other doors read
            // (src/settings-held-strict.js through the held view: Antigravity's is Plan, the others' is empty and fills nothing). With the
            // settings read nothing is filled: an unpicked mode stays unpicked. A resume, a fork and an adopted process keep their own.
            // …AND CLAUDE CODE, whose own setting lies in files, names the mode that asks (主开发 r20030): a new start alone, never a restart, nor one whose own arguments name a mode.
            if (!data.permissionMode && !isResume && !data.fork && !data.keeperSid && settingsHeldNow()) data.permissionMode = instDefault('defaultPermissionMode') || undefined;
            data._modeHeld = !data.permissionMode && !isResume && !data.fork && !data.keeperSid && !data.restartOf && settingsHeldNow() && !(adapter && typeof adapter.modeOfArgs === 'function' && adapter.modeOfArgs(extraArgs).mode) ? require('./server/hand-mode.js').asksByName(backend) : '';
            if (data._modeHeld) data.permissionMode = data._modeHeld;
            data._modelOrigin = picks.model.origin;
            data._effortOrigin = picks.effort.origin;
            data._pickedAs = picks.model.value || '';   // 主开发 r15029: the model AS PICKED (an alias stays the alias): a provider's own row for it, resolved below, is the command, never the pick
            data._stated = STATED.statedOf({ origins: { model: picks.model.origin, effort: picks.effort.origin }, hint, values: { model: picks.model.value, effort: picks.effort.value }, defaults: { model: instDefault('defaultModel'), effort: instDefault('defaultEffort') } });   // 主开发 r15027: which knobs somebody STATED (a form's untouched prefill is none)
            // PLACEMENT IS NOT COMMANDING (round 3). The pooled-spawn chooser
            // downstream wants a model FAMILY ('fable'/'opus'/'sonnet' —
            // src/model-family.js, coarse by construction: no point release, no
            // `[1m]` variant) to project each member's model-scoped weekly cap.
            // A claude resume now deliberately commands NOTHING, so `data.model`
            // is undefined there, `familyOfModel(null)` is null and the chooser
            // short-circuits BEFORE decidePoolSwitch — the session lands on the
            // pool's current target with no placement evaluation at all, even
            // when that member's scoped weekly bucket is spent (the 2.305.0
            // class), and a claude pool switch does not reach a running CLI for
            // ~25min (2.361.0) so the spawn-time placement is the one that
            // counts. This restores exactly the input master had (the client
            // used to fill `claude.defaultModel` into every resume) as a
            // PLACEMENT-ONLY hint: it never reaches data.model, the spawn spec,
            // the argv or session._spawnModel — that field records what the
            // spawn COMMANDED, and this spawn commanded nothing, so putting the
            // hint there would leak a value we never sent into session-meta,
            // the attach payload, the restart chip and sessionModelFor's floor.
            // Unset setting ⇒ null ⇒ master's behaviour when it was unset (the
            // chooser's default target).
            here = { model: instDefault('defaultModel'), effort: instDefault('defaultEffort') };
            data._placementModelHint = data.model || (ranLast && ranLast.model) || here.model || null;
            if (isResume) console.log(continuityLogLine(backend, data.resumeId, picks));
          }
          // A REASONING EFFORT THE HARNESS'S CLI CANNOT TAKE (lane effort-menu-per-harness) is refused BY NAME before
          // anything spawns — never dropped (agy started a picked «ultracode» as no effort at all, without a word). The
          // adapter names its levels (agy: AGY_EFFORTS); the menus never offer such a value, so this is the fence behind them.
          // 主开发 r5979 (c): for a harness whose models CARRY their level (ui.modelEffort) the fence runs AFTER the verdict (below): a stored
          // word of an older release never refuses a resume by name — the verdict drops it and says so, as any other stored pair
          const effortNo = typeof adapter.effortRefusal === 'function' && !(harness && harness.ui && harness.ui.modelEffort) ? adapter.effortRefusal(data.effort) : null;
          if (effortNo) {
            ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, scope: 'action', code: effortNo.code, effort: effortNo.effort, levels: effortNo.levels, message: effortNo.message }));
            break;
          }
          // A THIRD-PARTY PROVIDER serves only ITS OWN rows (lane lg-providers U2 r1): the model this session starts with is
          // re-resolved against them — an alias onto its row, nothing ⇒ its default; one it does not serve is REFUSED by name
          const pvModelOf = (id) => (accounts && typeof accounts.providerModelFor === 'function' ? ((r) => { if (!(r && !r.ok && r.code === 'model-not-served' && /^(instance|harness)$/.test(String(data._modelOrigin || '')))) return r; const bare = String(data.model || '').replace(/\[1m\]$/i, ''); const a = bare !== String(data.model || '') ? accounts.providerModelFor(id, backend, bare) : null; return a && a.ok ? a : accounts.providerModelFor(id, backend, ''); })(accounts.providerModelFor(id, backend, data.model)) : null);   // an instance / harness DEFAULT the provider does not serve (through its aliases) is no pick at a third party: its own default (U2 cure)
          // 主开发 r15029: A RESUME NEVER FAILS FOR ITS SAVED PICK — a model the provider this resume runs on does not serve (retired there, or
          // picked while the conversation ran elsewhere) gives way to the provider's own default, SAID by name after the start; the pick stays
          // saved. ONLY a pick (r15159): a model the harness read back off the conversation's record, one a pool chose for its own account and a
          // LOCKED one are refused by name as in the release — the sentence would call them the person's pick, and a lock starts on nothing else.
          // A NEW conversation's pick is refused by name too: the person is there to pick another
          const pickedHere = data._modelOrigin === 'chosen' && !data.modelLock && !(data.restartOf && (data.restartOf.modelOf || data.restartOf.modelKept) && !(carry && /^(saved|picked)$/.test(carry.from.model || '')));
          const pvModelHere = (id) => { const r = pvModelOf(id); if (!(r && !r.ok && r.code === 'model-not-served' && pickedHere && data.resume && data.resumeId)) return r; const own = accounts.providerModelFor(id, backend, ''); if (!own || !own.ok) return r; data._pickNotServed = { id, picked: String(data.model || ''), runs: String(own.model || '') }; data._modelOrigin = 'harness'; return own; };
          // A START THAT NAMES NOBODY GOES ON THE PERSON'S DEFAULT, AND THAT MAY BE A THIRD PARTY'S KEY, PAID BY USE (row B-6631, the owner 2026-12-30). What the person put there is where NEW CONVERSATIONS start: so a new one goes there, by
          // every door alike (New Session, the phone, an agent or an automation that opens one, a member of a team: all of them come through here). NOTHING THAT EXISTS MOVES THERE BY ITSELF: a conversation that is resumed or forked while nobody can say
          // who paid for it is refused by name, and the page asks; New Session's form beside a typed one names who pays before the press (`formPays`)
          // …ONE READING OF THE DEFAULT SETTLES IT (`dflt`): the choice of the account below waits for the disk, and goes by this one, whatever star is pressed meanwhile
          const dflt = accounts ? OPS.defaultIdOf(backend, accounts) : null, byUse = !data.accountId && !data.heldSid && require('./provider-ids.js').isThirdPartyAccount(dflt) ? dflt : null, paid = !data.accountId && !data.heldSid && OPS.paidByUse(dflt, accounts) ? dflt : null, payer = data.accountId || (data.hostId ? '' : byUse) || '';
          // (`paid`: an API key of the list too. That one goes to another machine as well, so there the same question is asked; a third party's key has its own answer there, below)
          if (paid && !(byUse && data.hostId) && data.resumeId && !data.keeperSid && !formPays) {
            const params = { name: OPS.paidName(paid, accounts) };
            ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'default_by_use', resumeId: data.resumeId, i18n: { key: BY_USE_ASKS, params }, message: BY_USE_ASKS.replace('{name}', () => params.name) })); break;
          }
          const pvModel = pvModelHere(payer);   // (the same rule for a pooled create the store places on a provider member: pool unit (d), below)
          if (pvModel && !pvModel.ok) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, scope: 'action', code: pvModel.code, message: pvModel.message, ...(pvModel.i18n ? { i18n: pvModel.i18n } : {}) })); break; }
          if (pvModel) data.model = pvModel.model;
          // A MACHINE WHOSE MANAGED CLAUDE SETTINGS SET A KEY HELPER, OR AN ANTHROPIC CREDENTIAL OR ADDRESS (主开发 23:45Z, as if a must —
          // read from the CLI itself, src/managed-claude-settings.js): the CLI applies the managed source over the inline override and
          // the spawn's env, so a third-party provider's start would hand the organisation's credential to the provider's address —
          // REFUSED BY NAME before anything spawns; what cannot be told refuses too. Only Claude Code (creds.keyHelper)
          // (a start aimed at a PAIRED machine is refused below by its own name — provider-remote, this machine only — never by this one)
          if (!data.hostId && pvModel && harness && harness.creds && harness.creds.keyHelper) {
            const mh = await MANAGED.managedHelperFact({ dir: typeof managedClaudeDir === 'string' ? managedClaudeDir : null });
            if (mh.named !== false) {
              const said = MANAGED.refusalOf(mh, (() => { try { return accounts?.providerRecordOf?.(payer)?.label || payer; } catch { return payer; } })());
              ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, scope: 'action', code: said.code, message: said.message, i18n: said.i18n }));
              break;
            }
          }
          // B-6c55: A LOCKED CONVERSATION'S CONTEXT ASK rides the spawn — the saved fact (the person's, src/lock-context.js), else the
          // spawn's own model when it names [1m]. The TARGET (data.model, the lock, _spawnModel, the pool's request model) stays as it
          // was (law b): only the --model the CLI is COMMANDED with gains [1m]. A CLI whose own catalog says the model has no long
          // context is SAID to the person by name (law c) — never a silent short context
          // the saved fact applies only to the model the lock holds (a model the gear set beside a stale fact is never given it), and
          // without one the spawn's model speaks only when it was the person's own pick (origin 'chosen' — never an instance default)
          const lockOn = !!data.modelLock && !!data.model && require('./server/model-ask.js').sameModel(data.model, data.lockModel || data.model);
          data._lockContext = lockOn ? (LOCKCTX.lockContextOf(data.lockContext) || (data._modelOrigin === 'chosen' ? LOCKCTX.lockContextFor(data.model) : null)) : null;
          let catalog = null;
          if (data._lockContext && !data.hostId) { try { catalog = require('./server/cli-model-catalog.js').view(); } catch { catalog = null; } }   // a remote machine's CLI is not this catalog's: not judged
          const cmdOf = LOCKCTX.commandOf(data.model, data._lockContext, catalog);
          let commandModel = data._lockContext ? cmdOf.model : data.model;   // (`let`: pool unit (d) re-commands a pooled provider placement's model below)
          data._spawnContext = LOCKCTX.contextOf(commandModel);   // what the spawn COMMANDED (a later Lock on this process reads it)
          // SAID after the start registered (batch 21's cure: below, beside the settings-file notices) — a resume refused on the way
          // never «resumed with the standard context»
          data._contextRefused = cmdOf.refused ? String(data.model || '') : null;
          const codexThreadBaseline = typeof SP.threadBaseline === 'function' && !data.resumeId // spawn.threadBaseline: the id appears after the spawn
            ? SP.threadBaseline({ activeSessions })
            : null;

          ensureDir(SOCKETS_DIR);
          ensureDir(BUFFERS_DIR);

          // Billing identity (Claude: subscription ↔ API/console account; Codex:
          // ChatGPT subscription via an isolated CODEX_HOME). Local sessions get
          // the auth via the spawn process env; REMOTE sessions get an API key
          // via an ssh-stdin-shipped 0600 file + shell prefix assignment (see
          // remoteAccountEnv — subscription accounts stay local-only). Resolved
          // BEFORE the session object so a bad account aborts the create cleanly.
          let spawnAccount = null;
          // A LINKED account (same email as the host's own login) spawns via
          // the host's login (spawnAccount nulled below) but the PICKED
          // identity must survive onto session._accountId — else the badge
          // and the billing switcher's ✓ degrade to "CLI login @ host" and a
          // successful switch reads as failed (2.241.0, userN's report).
          let linkedAccountId = null;
          // ADOPT vs explicit billing pick (B-b87b): an adopted session keeps
          // the SURVIVING child's original billing — the requested account
          // would be stamped on the badge but never take effect (billing lie,
          // exactly what the switcher exists to change). With an explicit
          // pick, the run its card named is let go here: the road looks at that
          // machine again, and goes into a run on that very account or refuses by
          // name (rows B-a69b, B-8604). Not where the look above found that very one: `_paysThere`
          if (data.accountId && data.keeperSid && data._paysThere !== data.accountId) {
            console.log(`[session] explicit account pick ${String(data.accountId).slice(0, 12)} — ${data.keeperSid} is not entered by its name alone (the road looks there again: into it, or refused)`);
            delete data.keeperSid; delete data.keeperKind; delete data._wentInto;
          }
          // the DECLARED pool row (caps.pool) on a harness whose credentials VibeSpace manages — or a harness whose creds
          // declare how a named account spawns (creds.spawnForm) without a pool: antigravity's per-session Google accounts
          let poolFallbackRec = null;   // (B-d578 F2 cure, r2939 (1)) the record of a move onto the pool's fallback — rides THIS create's first meta write
          // B-a69b (主开发 r16770): WHICH login of that machine New Session's line named under this press (src/resume-account.js machineLoginKey; 'default' = the default itself). A
          // person's page alone says it: from a create with no page, or a resume, the word counts for nothing
          const named = data.hostId && (data.fork ? !data.accountId || data.accountId === 'subscription' : !data.accountId && (!data.resumeId || data._typedHere === true)) && ws._headless !== true && typeof data.defaultTold === 'string' ? data.defaultTold : '';   // (a fork's dialog names that machine's own login too where its source runs on it: row B-22bb)
          if (!data.heldSid && harness && harness.creds && accounts && (capsOf(backend).pool || !!harness.creds.spawnForm)) {   // the way back starts nothing: no account is chosen for it (B-fb3d, B-a69b)
            try {
              // Plan C (2.315.0): a LOCAL pooled session gets its own link,
              // chosen by the session's declared model (deps.poolChooser reads
              // the usage caches with the estimator overlay — the store never
              // does). Remote pools stay refused upstream; non-pool accounts
              // ignore the opts entirely.
              // The model here is a FAMILY hint for placement, NOT the spawn's
              // command — a claude resume commands nothing (B-6b6d) and
              // `familyOfModel(null)` skips the whole evaluation, so
              // `_placementModelHint` (set with the ladder above) carries the
              // instance default in as the family guess master used to get.
              // THE CONVERSATION'S PIN (2026-09-28): a RESUME carries the conversation's own pin
              // (the client's session config `poolPin`); a FORK starts unpinned. It is honoured only
              // for the pool this spawn bills and a member that pool still lists — the chooser then
              // starts the conversation on it when it can serve (a codex pool spawns straight onto
              // the pinned member's CODEX_HOME, which is how its process HOLDS it).
              const rp = resumePoolPin(data, accounts, backend);
              data._poolPin = rp ? rp.pin : null;
              data._poolPinPool = rp ? rp.poolId : null;
              // a REMOTE spawn says so (`remote`): a localOnly creds row (antigravity) refuses it by name
              const whoPays = data.hostId ? { remote: true, dflt } : {
                dflt,
                ...(capsOf(backend).planC ? { sessionKey: id } : {}), // a per-session pool link only where the harness DECLARES plan C (caps.planC — claude)
                // the store hands the chooser THE POOL IT RESOLVED for this spawn (per backend: a codex conversation on
                // the default bills the CODEX default) — the caller never re-derives it (verify r2: a re-derivation here
                // asked the claude default for a codex resume and nothing noticed)
                // (…and the pool DEFAULT the store self-heals is the POOL's choice: the conversation's pin rides only its own link)
                // (`hinted`: the family is the instance default standing in for a resume that commands none — no spare-lane placement on a guess, B-8a65 verify r1)
                // (`forDefault`: the store is placing the POOL's default, not this conversation — no proving spawn there, lane reset-unproven r3)
                // (`resumeOf`, B-d578 pool unit (a): a RESUME names the backend id it resumes — a conversation the pool moved to another
                // provider starts on the member it was moved to, not where the rules under 'never' would put it back; a fork never)
                // 主开发 r7633 (2): ONE id a create, minted at its chooser's first ask and kept on the frame — the reservation binds to THIS create alone (the bind reads data._startProofId)
                chooseMember: (poolId, how = {}) => poolChooser?.(poolId, { model: data.model || data._placementModelHint || null, hinted: !data.model, forDefault: !!how.forDefault, ...(how.fallbackOnly ? { fallbackOnly: true } : {}), ...(data._poolPin && !how.forDefault ? { pin: data._poolPin.memberId } : {}), ...(data.resumeId && !data.fork ? { resumeOf: String(data.resumeId) } : {}), startProofId: data._startProofId || (data._startProofId = 'sp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)) }),
                pinned: !!data._poolPin, // a codex pool spawns straight onto the chooser's answer only for a pinned conversation
              };
              // (row B-6631) that key runs on this machine alone. On another one a start goes on that machine's own login where the page named it before the press (`named`, and it is still that one: below), as a pool's does; every other start says why not
              if (byUse && data.hostId) {
                if (!named && !data.keeperSid) { let h = null; try { h = hosts?.get(data.hostId) || null; } catch { } ws.send(JSON.stringify(defaultThereCard({ reqId: data.reqId, h: h || { name: String(data.hostId) }, account: { name: OPS.paidName(byUse, accounts) }, resumeId: data.resumeId }))); return; }
                spawnAccount = { id: byUse, notThere: true };   // (which account the page named is compared first; then it is that machine's own login)
              } else
              // row B-04b2 (主开发 r18354): the choice reads its files, and lays the conversation's link, beside the loop; the start waits for both, and says so after 3 s. Not there in 30 s:
              // refused by name below, nothing started and nothing left. (Absent in a rig whose accounts are a stub: the same choice in this step)
              if (typeof accounts.resolveForStart === 'function') {
                const say = (o) => { try { ws.send(JSON.stringify({ type: 'create-waiting', reqId: data.reqId, cwd, what: 'account', ...o })); } catch { } };
                let told = false; const sayAt = setTimeout(() => { told = true; say({ ms: accounts.startWaitMs - 3000 }); }, 3000);
                try { spawnAccount = await accounts.resolveForStart(payer || data.accountId, backend, whoPays); } finally { clearTimeout(sayAt); if (told) say({ done: true }); }
                if (spawnAccount && spawnAccount.sessionLink) { const on = spawnAccount.id; held.linkBack = () => accounts.takeStartLink(on, id); }   // until something runs, a refusal below takes the link away again
              } else spawnAccount = accounts.resolveForSpawn(payer || data.accountId, backend, whoPays);
              // row B-5418: a member of a team starts on the account that its limits were asked about (conversation-ops `judgedOn`), or not at all: the settings may give another by now, one that bills by use
              if (typeof ws._judgedOn === 'string' && String((spawnAccount && ((spawnAccount.pool && spawnAccount.pool.id) || spawnAccount.id)) || '') !== ws._judgedOn) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'not_ready', message: 'the account that the settings give was changed at this moment: nothing was opened, ask again' })); return; }
              // row B-22bb: a fork of nobody's account goes on the default its dialog named: its folder and its settings were looked at since that was compared, and another default by now starts nothing
              if (data.fork && data.forkTold && !data.accountId && String((spawnAccount && spawnAccount.id) || '') !== data.forkTold.on) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'fork_pays_another', resumeId: data.resumeId, i18n: { key: FORK_PAYS_ANOTHER }, message: FORK_PAYS_ANOTHER })); return; }
            }
            catch (e) {
              // the B-f276 family's accounts store (lane bl-windows, 主开发 r2947 — THE MONEY): the accounts could not be read, so NOTHING
              // starts or resumes on another login — never the «deleted account» degrade below (it rewrites the conversation's account to
              // none for good): refused by name, the conversation and its meta untouched; it starts once the accounts read
              if (e && e.code === 'accounts_unread') { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'accounts_unread', ...(data.resumeId ? { resumeId: data.resumeId } : {}), message: e.message })); return; }
              // row B-574d (主开发 r18304): an account that is being removed, or whose folder holds another account's fresh sign-in, or one nobody proved: its own words, the conversation and the account saved with it untouched
              if (e && e.code === 'account_leaving') { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: e.code, ...(data.resumeId ? { resumeId: data.resumeId } : {}), i18n: { key: e.message }, message: e.message })); return; }
              // B-87fd (1), THE OWNER's SETTING (r5472): the pool waits by its own setting and nothing that bills nothing can take the start —
              // refused by name with the way on (a pin, the pool's «Members & placement…»), the conversation and its meta untouched
              if (e && e.code === 'pool_waits') { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'pool_waits', ...(data.resumeId ? { resumeId: data.resumeId } : {}), message: e.message })); return; }
              // row B-04b2 (主开发 r18354): the disk did not say in time whom this start would bill ⇒ it is no start, on no account by a guess
              if (e && e.code === 'accounts-wait') {
                const key = i18nKey('Not started: the disk did not say within {s} s which account this conversation runs on. Nothing is running — start it again in a moment.'), params = { s: Math.round(e.boundMs / 1000) };
                console.warn(`[session] ${id}: not started — its account could not be read (${params.s} s)`);
                ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: e.code, slow: true, ...(data.resumeId ? { resumeId: data.resumeId } : {}), message: key.replace('{s}', String(params.s)), i18n: { key, params } }));
                return;
              }
              // Host-held subscription (2.199.0): an account whose login lives
              // ONLY on a host has an EMPTY local dir — resolveForSpawn throws
              // "not logged in" before the hostSubs mapping below ever runs
              // (real report: picking the account for a session on that very
              // host failed). Probe the host before failing the create; the
              // spawn then points at the host-side dir, nothing ships.
              let rescued = null;
              // DELETED billing account on a RESUME (2.335.0, real report):
              // the stored accountId no longer exists — nothing to re-login,
              // so a hard throw bricks the conversation forever. Degrade to
              // the global login and SAY so; a fresh create keeps the throw
              // (the user just picked that account — failing loud is right).
              // …ONE PICKED FOR THIS CONVERSATION IS NEVER SWAPPED (row B-8604): saved with it, and removed since: refused by name, in the resume bar's own
              // sentence; the conversation and its pick untouched. A restart's too, where the removed one is the run's and another is saved (in words that say so): the next resume runs on the saved one. A fork's, in its own, whoever picked it: none goes on on another login by itself (row B-22bb). What still degrades is a conversation with none saved
              // whose last run, or whose list row, names a removed one (`savedSaid`: what is saved now, a pick put off too; a create that says nothing of it, an older page's, states a pick)
              // (row B-eccc: a flag typed in New Session, whose form names who pays: refused as a new session is, below)
              if (data.resumeId && !formPays && /unknown account/.test(String(e.message))) {
                // B-a5a4 (1): a harness whose conversation lives in its account's OWN store never degrades — refused by name
                const gone = (() => { try { return require('./routes/sessions').acctGoneOf(backend); } catch { return null; } })();
                if (gone && gone.refuse) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'resume-account-gone', resumeId: data.resumeId, message: gone.refuse })); return; }
                if (data.accountId && (data.fork || (savedSaid ? !!savedSaid.account : !(carry && /^(run|stands-in)$/.test(carry.from.account || ''))))) { const key = data.fork ? (!savedSaid ? ACCT_REMOVED_FORK : savedSaid.account ? ACCT_REMOVED_SOURCE : ACCT_GONE_NOW) : savedSaid && savedSaid.account !== data.accountId ? ACCT_REMOVED_RUN : ACCT_REMOVED; ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'resume-account-gone', resumeId: data.resumeId, i18n: { key }, message: key })); return; }
                ranGone = String(data.accountId || 'default');   // (removed in this very moment: this start alone goes on its machine's own login)
                console.warn(`[session] resume ${id}: stored account ${String(data.accountId).slice(0, 16)} no longer exists — degrading to global login`);
                rescued = { id: null, kind: null, _acctGone: true };
                data.accountId = null; // the dead id must not hold the keeper-adopt gates closed downstream
              }
              if (!rescued && data.hostId && hosts && SP.hostHeldLogin
                  && typeof data.accountId === 'string' && /^sub-[\w-]{1,40}$/.test(data.accountId)
                  && /not logged in/.test(String(e.message))) {
                try {
                  // SINGLE-AUTHORITY verdict (B-f531, 2.244.0): the same
                  // evaluateOnHost that feeds every display surface decides
                  // the rescue — held dir first (deterministic creds), then
                  // email-linked; and a held dir whose REPORTED identity
                  // mismatches the account is refused loudly instead of
                  // billing whoever's creds sit in it.
                  const rs = await hosts.accountsStatus(data.hostId, { by: pressedBy(ws, data) });
                  const facts = { ...rs, hostId: data.hostId, transport: spawnFor(hosts.get(data.hostId) || {}).id };
                  const v = accounts.evaluateOnHost(accounts.get(data.accountId), facts, {});
                  if (v.reason === 'held-identity-mismatch') {
                    ws.send(JSON.stringify(heldLoginCard({ reqId: data.reqId, h: hosts.get(data.hostId), account: accounts.get(data.accountId), backend, other: { email: v.dirEmail, sameAddress: !!v.otherOrg, otherOrg: !!v.otherOrg }, ws })));   // B-9f45: one refusal, one act
                    return;
                  }
                  if (v.usable && v.how === 'host-held') {
                    rescued = {
                      id: data.accountId, kind: 'subscription', _hostSubReady: true,
                      remoteCreds: { dirName: 'subs/' + data.accountId, envVar: 'CLAUDE_SECURESTORAGE_CONFIG_DIR' },
                    };
                  } else if (v.usable && v.how === 'host-login') {
                    rescued = { id: null, kind: null, _useHostLogin: true };
                  }
                } catch { /* probe failed — fall through to the original error */ }
              }
              if (!rescued) {
                // the last resort (lane resume-account-door): a refusal the resume bar's verdict did not foresee names the doors too
                // a THIRD-PARTY provider's refusal says itself, with its code (an unlock door for vault_locked — lane lg-providers r1)
                if (/^(provider-|providers_|vault_|key-unreadable|no-key|pool_empty)/.test(String(e && e.code || ''))) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: e.code, message: e.message, ...(e.i18n ? { i18n: e.i18n } : {}) })); return; }
                // row B-04b2 (主开发 r18701): a sign-in the disk would not give is no signed-out account: nobody is sent to log in again
                if (e && e.signInUnread) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: `Account error: ${e.message} — start it again in a moment, or pick another account.` })); return; }
                // a NEW conversation has no Session Properties, and an account that is gone has no name here (only its id): the form is where another is picked. A create
                // no page made (an automation's: `_headless`) has no form, and the id is what its caller named: the words below
                if ((!data.resumeId || formPays) && !ws._headless) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: 'Account error: ' + (/^unknown account: /.test(String(e.message)) ? `the ${data.accountId ? 'picked' : 'default'} account was removed — pick another account in the New Session form.` : e.message + ' — log it in again in Manage agents, or pick another account in the New Session form.') })); return; }
                ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: 'Account error: ' + e.message + ' — log it in again in Manage agents, or pick another account in Session Properties.' }));
                return;
              }
              spawnAccount = rescued;
              // email-linked rescue resolves to the host's own login = the
              // same null the 'subscription' sentinel produces downstream
              if (spawnAccount && spawnAccount._useHostLogin) { linkedAccountId = data.accountId; spawnAccount = null; }
              if (spawnAccount && spawnAccount._acctGone) spawnAccount = null; // deleted-account degrade = plain global login
            }
            // REMOTE + the account came from the DEFAULT (nothing specified) +
            // it could only reach the host by shipping subscription creds →
            // fall back to the HOST's own CLI login instead of failing the
            // spawn later with the shipping-disabled error (real report:
            // resuming a remote session with no account picked errored).
            // An EXPLICITLY chosen subscription still errors with guidance,
            // and an opted-in shipSubscriptionToRemote still ships.
            // B-a69b: known by the STORE's type — a ChatGPT pool's spawn row carries no `pooled`, so it went on to the ship as an account with nothing to send
            if (spawnAccount && spawnAccount.notThere) spawnAccount = null;   // = the host's own login
            if (data.hostId && spawnAccount && (spawnAccount.pooled || accounts.get(spawnAccount.id)?.type === 'pooled')) {
              // Pools are LOCAL-ONLY (the symlink dir lives on this machine;
              // its path in a remote spawn env is meaningless — the session
              // would silently bill the host's own login while badged as the
              // pool, B-b87b). Default-picked pool → fall back to the host's
              // login honestly; explicitly picked → refuse with guidance.
              if (data.accountId) {
                ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: 'Account error: pooled accounts are local-only (the pool switches a credentials directory on THIS machine) — pick a real account for remote sessions, or the host’s own CLI login' }));
                return;
              }
              // B-a69b (主开发 r16701 (A) / (C)): a ChatGPT pool was refused here at the release. It starts on that machine's own login only where the page named that
              // login before the press (`named`), and it still is that one (below); every other start — a card's Resume, a resume of many, one nobody pressed, a page
              // older than this — stays refused, by the default's name (the page's resume bar then asks)
              if (!spawnAccount.pooled && !named) {
                let h = null; try { h = hosts?.get(data.hostId) || null; } catch { }
                ws.send(JSON.stringify(defaultThereCard({ reqId: data.reqId, h: h || { name: String(data.hostId) }, account: spawnAccount, resumeId: data.resumeId })));
                return;
              }
              spawnAccount = null; // = the host's own login
            }
            // B-4373 unit B (the memo's unit 3): a create NOBODY PRESSED (an automation's open, a dispatch, a job — conversation-ops' open,
            // marked `unattended` there) is never sent into a wall the held readings name: a member-bound pool's pick that answers «every
            // account at its limit» refuses it BY NAME, with the pool's name and the time its first limit lifts (a person's create starts
            // on the account whose limit lifts first, and the line after the create says so)
            if (data.unattended === true && spawnAccount && spawnAccount.pool && spawnAccount.pool.pick && spawnAccount.pool.pick.basis === 'all-at-limit') {
              const liftsAt = Number(spawnAccount.pool.pick.liftsAt) > 0 ? Number(spawnAccount.pool.pick.liftsAt) : null;
              ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'pool_all_at_limit', pool: spawnAccount.pool.id, ...(liftsAt ? { liftsAt } : {}), i18n: liftsAt ? { key: i18nKey("Every account of pool \"{pool}\" is at its limit — the first lifts at {time}: a start nobody pressed is not sent into it."), params: { pool: spawnAccount.pool.name, time: liftsAt * 1000 }, instants: ['time'] } : { key: i18nKey("Every account of pool \"{pool}\" is at its limit: a start nobody pressed is not sent into it."), params: { pool: spawnAccount.pool.name } }, message: `every account of pool "${spawnAccount.pool.name}" is at its limit${liftsAt ? ` — the first lifts at ${new Date(liftsAt * 1000).toISOString()}` : ''}: a start nobody pressed is not sent into it` }));
              return;
            }
            // POOL UNIT (d) (row B-d578, ruling r1516): a POOLED create the store placed on a third-party PROVIDER member is judged
            // against THAT provider — the create named the pool, so the two checks a provider account takes above (its model
            // re-resolved against its own rows or refused by name; the machine's managed Claude settings) met no provider: they run
            // here, now that the member is known, before anything spawns
            const pooledPv = !data.hostId && spawnAccount && spawnAccount.pooled && spawnAccount.kind === 'provider' && /^pv-/.test(String(spawnAccount.poolTarget || '')) ? String(spawnAccount.poolTarget) : null;
            if (pooledPv) {
              // the record a move onto this fallback left in the engine's carry (the resume of a conversation the pool moved): the session takes it now
              if (data.resumeId && !data.fork) { try { const rec = poolChooser?.(spawnAccount.id, { resumeOf: String(data.resumeId), carryRecord: true }); if (rec && rec.provider === pooledPv) { const was = data.restartOf && data.restartOf.modelOf; poolFallbackRec = was && typeof was.saved === 'string' ? { ...rec, savedModel: was.saved } : rec; } } catch { } }   // r15186: …with the model saved beside the conversation as the fallback began (one saved since stands at the move back)
              // (row B-a545: the pick that a login would not take may be this member's own row: it is the command then, and nothing is said. It is not saved with the fork: the pool goes back to its logins)
              if (data._pickLeft) { const has = accounts.providerModelFor(pooledPv, backend, data._pickLeft); if (has && has.ok) { data.model = data._pickLeft; data._modelOrigin = 'chosen'; data._pickLeft = null; data._wordOf = ''; } }
              const pm = pvModelHere(pooledPv);
              if (pm && !pm.ok) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, scope: 'action', code: pm.code, message: pm.message, ...(pm.i18n ? { i18n: pm.i18n } : {}) })); return; }
              if (pm) {   // the member's own row is what the spawn COMMANDS (the command was fixed before the member was known)
                data.model = pm.model;
                const cmdPool = LOCKCTX.commandOf(data.model, data._lockContext, catalog);
                commandModel = data._lockContext ? cmdPool.model : data.model;
                data._spawnContext = LOCKCTX.contextOf(commandModel);
              }
              if (harness && harness.creds && harness.creds.keyHelper) {
                const mhPool = await MANAGED.managedHelperFact({ dir: typeof managedClaudeDir === 'string' ? managedClaudeDir : null });
                if (mhPool.named !== false) {
                  const said = MANAGED.refusalOf(mhPool, (() => { try { return accounts?.providerRecordOf?.(pooledPv)?.label || pooledPv; } catch { return pooledPv; } })());
                  ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, scope: 'action', code: said.code, message: said.message, i18n: said.i18n }));
                  return;
                }
              }
            }
            // (B-a69b, 主开发 r16701 (B)) The setting ALONE answers here: with it on, a default whose machine has no road for a login (a paired one) goes on to
            // that road's refusal BY NAME — never moved to that machine's own login, whose bill nobody chose
            if (spawnAccount?.remoteCreds && !spawnAccount.secret && data.hostId && !data.accountId) {
              let allowShip = false;
              try { allowShip = !!serverSetting('accounts.shipSubscriptionToRemote'); } catch {}
              if (!allowShip || spawnAccount.remoteCreds.shippable === false) spawnAccount = null; // = the host's own login (an oat-bearing account keeps its secret channel instead; macOS Keychain-backed logins never ship — PR #23)
            }
            // B-a69b: may a PICKED login be SENT to that machine — the setting, and a road that can carry one: a paired machine has none, so its start asks what is
            // signed in THERE whatever the setting says (its guard refused a picked account signed in there). A machines list that cannot be read: the
            // setting alone answers, and the start's own lookup refuses the machine by name
            const maySend = () => {
              try { if (!serverSetting('accounts.shipSubscriptionToRemote')) return false; } catch { return false; }
              try { return spawnFor(hosts?.get(data.hostId) || {}).shipsLogins !== false; } catch { return true; }
            };
            // EXPLICITLY-chosen subscription on a remote host without the
            // ship opt-in: when the account IS the machine's own login (same
            // email — the identity probe is reliable since 2.197.0), run on
            // the host's login directly instead of failing (real report: "I
            // logged this exact account in ON the machine, yet picking it
            // says this-machine-only"). Zero creds ship — §ban-safety
            // unchanged; a non-matching account still errors with guidance.
            if ((spawnAccount?.remoteCreds || spawnAccount?.oatOnly) && data.hostId && data.accountId && hosts) {
              const allowShip = maySend();
              // oatOnly always probes: a host-HELD login outranks the oat
              // (full capability, same identity) and the held-identity-
              // mismatch refusal must not be skippable by adding a token.
              // shippable===false (macOS Keychain-backed, PR #23) probes too —
              // held/linked still work there; only shipping is off the table.
              if (!allowShip || spawnAccount.oatOnly || spawnAccount.remoteCreds?.shippable === false) {
                try {
                  // SINGLE-AUTHORITY verdict (B-f531, 2.244.0) — same
                  // evaluateOnHost as the display surfaces and the rescue
                  // path above. Precedence lesson (2.243.2): host-held beats
                  // email-linked (the dir's creds are deterministic; the
                  // host's config email goes stale right after a /login
                  // switch — the 2.114.1 class — and a stale match billed
                  // the machine's ACTUAL new login under the picked badge).
                  const rs = await hosts.accountsStatus(data.hostId, { by: pressedBy(ws, data) });
                  const facts = { ...rs, hostId: data.hostId, transport: spawnFor(hosts.get(data.hostId) || {}).id };
                  const v = accounts.evaluateOnHost(accounts.get(spawnAccount.id), facts, {});
                  if (v.reason === 'held-identity-mismatch') {
                    ws.send(JSON.stringify(heldLoginCard({ reqId: data.reqId, h: hosts.get(data.hostId), account: spawnAccount, backend, other: { email: v.dirEmail, sameAddress: !!v.otherOrg, otherOrg: !!v.otherOrg }, ws })));   // B-9f45: one refusal, one act
                    return;
                  }
                  if (v.usable && v.how === 'host-held') {
                    spawnAccount._hostSubReady = true;
                    // oatOnly shape carries no remoteCreds — the held-dir
                    // pointer paths need one (dirName/envVar only, nothing ships)
                    if (!spawnAccount.remoteCreds) spawnAccount.remoteCreds = { dirName: 'subs/' + spawnAccount.id, envVar: 'CLAUDE_SECURESTORAGE_CONFIG_DIR' };
                  } else if (v.usable && v.how === 'host-login') {
                    linkedAccountId = spawnAccount.id; // identity survives the host-login mapping
                    spawnAccount = null; // = the host's own login (same account)
                  }
                } catch { spawnAccount._lookFailed = true; /* probe failed — keep the explicit-account path (errors later with guidance; a paired machine's says that it did not answer) */ }
              }
            }
          }
          // THE LOGIN NAMED IS THE LOGIN USED (B-a69b, 主开发 r16770). The form's line is as old as that machine's last answer: somebody may have signed in there since,
          // or a setting sends the default another way now. So that machine is asked HERE, and another login than the one named, or no answer, starts nothing
          if (named) {
            const no = (unheard) => { let h = null; try { h = hosts.get(data.hostId); } catch { } ws.send(JSON.stringify(loginThereCard({ reqId: data.reqId, h: h || { name: String(data.hostId) }, unheard, fork: !!data.fork }))); };
            if (spawnAccount) {   // the default itself goes there: named so, or by that machine's login while the two were one
              if (named !== 'default' && named !== machineLoginKey({ email: accounts.identityEmailOf(accounts.get(spawnAccount.id) || {}) })) { no(false); return; }
            } else {
              const facts = await hosts.accountsStatus(data.hostId, { by: pressedBy(ws, data) }).catch(() => null);
              if (!facts || facts.error) { no(true); return; }
              if (named !== machineLoginKey(machineLoginOf(facts, harness && harness.creds && harness.creds.hostFactsKey))) { no(false); return; }
            }
          }

          // A SUBSCRIPTION PICK SETS THE MACHINE'S KEY HELPER ASIDE (unit «billing pick alive», 主开发 2026-11-18 01:45Z;
          // src/billing-pick.js). A helper named in the machine's Claude settings outranks every OAuth login, and from 2.236.0 nothing
          // passed the adapter its neutralizer — a picked subscription billed the helper's paid credential. So the ONE spawn spec is
          // built HERE, after the account is resolved: the local dtach line, the daemon pipe and every remote builder run its args.
          // ONE VARIABLE (主开发 22:14Z, the meeting with lane lg-providers): the helper is set aside when the billing pick's verdict says so
          // OR the conversation runs on a third-party provider — the rule answers both (src/billing-pick.js: the resolved account's kind
          // 'provider'; its own key must never be outranked by the machine's helper — U2); every reader below (the named fact, the
          // notice a person sees) follows it, and a provider's words are its own (onProvider)
          const keyHelperOff = BILLPICK.setsHelperAside({ creds: harness && harness.creds, account: spawnAccount, linked: linkedAccountId });
          const onProvider = !!(spawnAccount && spawnAccount.kind === 'provider');
          // THE CURE (主开发 09:09Z, «as if a must»): the person's own settings FILE is set aside only when that is needed — the ONE read of
          // the fact for this start (shared with the notice below), asked BEFORE the build only by a start that carries such a file (a
          // start without one never waits on a machine); the spawn's own env places the CLI's settings (agentEnv + the account's env)
          let helperFactP = null;
          const ownRead = {};   // B-e7c0: the fact's read of the person's own file leaves its text here (this start's)
          const helperFact = () => (helperFactP = helperFactP || readHelperFact({ hostId: data.hostId || null, by: pressedBy(ws, data), backend, creds: harness && harness.creds, sink: ownRead,
            env: { ...agentEnv(), ...((spawnAccount && spawnAccount.localEnv) || {}) },
            ...BILLPICK.helperPlaces({ cwd, ownFile: typeof adapter.ownSettingsFile === 'function' ? adapter.ownSettingsFile(extraArgs) : null, apart: !!data._folder && require('./server/folder-door.js').leftOut(data._folder.v) }) }));
          // (an ADOPTED process — keeperSid known here — keeps the argv it started with: nothing is asked, and its record reads the file as
          // GOVERNING — false — so no later push to the running CLI writes over a file it may hold; its reader's m1)
          const keyHelperNamed = keyHelperOff && typeof adapter.ownSettingsFile === 'function' && adapter.ownSettingsFile(extraArgs) !== null ? (data.keeperSid ? false : await helperFact()) : undefined;
          // B-e7c0: where the person's own settings FILE would be set aside (a helper named, or that fact unread) on THIS machine, the
          // text the fact's read found is merged instead (src/adapters/claude-code.js) — a paired machine keeps the set-aside (its file
          // is not this hub's to read); a file that is no JSON object, or was not read in time, is set aside as before
          // …only for a SUBSCRIPTION pick (a provider's start keeps its own road) whose own file does not ITSELF name a helper (that file is
          // about billing: set aside and said, as the release does)
          const ownGot = keyHelperNamed !== undefined && keyHelperNamed !== false && !data.hostId && !onProvider ? BILLPICK.ownSettingsOf(ownRead.text) : null;
          const ownSettings = ownGot && !BILLPICK.namesHelper(ownGot.settings, harness && harness.creds && harness.creds.keyHelper) ? ownGot.settings : null;
          const ownDropped = ownSettings ? ownGot.dropped : [];   // the names the merged copy does not carry — said once at the start
          // row B-d4c0: a folder that is left out hands its narrower mode over, and the person's own settings FILE stands beside it: the mode that this one picks goes before the folder's, as it does with the folder's files. '' none, null: not read
          const besideFile = !!data._folder && data._folder.v.how === 'without' && !!(data._folder.v.permissions || {}).defaultMode && typeof adapter.ownSettingsFile === 'function' && adapter.ownSettingsFile(extraArgs) !== null; if (besideFile && !data.hostId) await helperFact();
          const fileMode = !besideFile ? '' : (() => { try { const o = JSON.parse(ownRead.text), m = o && o.permissions && o.permissions.defaultMode; return typeof m === 'string' ? m : ''; } catch { return null; } })();
          // B-ddf3 unit 2 line 1 (the coordinator's r1407 (a)): a LOCAL start waits, bounded, for this machine's CLI config to land
          // (the shipped helper's run through the starter). A person is never refused their conversation for it: past the bound,
          // or after a failed landing, it STARTS and says once, by name, what may be missing (below, after the start)
          const cliLate = !data.hostId && !data.keeperSid && typeof cliConfigGate === 'function' ? await Promise.resolve(cliConfigGate()).catch(() => null) : null;
          // THE MODEL / EFFORT VERDICT (lane lg-providers, 主开发 r5749): NO DOOR SENDS A PAIR THE HARNESS WILL REFUSE. Judged HERE, on the
          // model the CLI is COMMANDED with (after a provider's re-resolve and a pool's re-command — the pair judged is the pair spawned)
          // and AFTER the word fence for every other harness (a value its CLI has no such word for is refused by name); for one whose models
          // carry their level, BEFORE it (r5979 (c): the verdict judges the stored word with the CLI's own levels and drops it). A model whose own slug
          // fixes its effort (agy «gemini-4-carbon-high») starts with NO --effort; a stored pair the CLI would refuse (a resume, a
          // restart, a default carried over) starts at the model's own level — never a conversation that ends at once — and the start
          // SAYS once a conversation what it changed (below) and tells its creator the value it did not send (the saved pair is mended)
          {
            const EV = require('./effort-verdict.js'), ui = harness && harness.ui;
            const judgedModel = commandModel || data.model || '';
            const ev = EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), model: judgedModel, effort: data.effort || '' });
            if (ev.kind !== 'choose' || ev.changed) { data.effort = ev.effort || undefined; data._effortJudged = true; }   // a model that fixes its effort (or takes none) is sent no --effort at all
            if (ev.changed) data._effortSaid = { v: ev, model: String(judgedModel), key: `${backend}:${data.resumeId || id}:${ev.was}` };
            // row B-853f (r19555): …AND WHAT THIS RESUME NAMES IF IT TURNS OUT TO BE A START (src/spawn/line.js startsAnew): decided here, where who pays is known. A word of a provider's own goes to a login only where a login has it too
            if (unsaid === true && sessionMode === 'chat') {
              const pv = spawnAccount && spawnAccount.kind === 'provider' ? String((spawnAccount.pooled && spawnAccount.poolTarget) || spawnAccount.id || '') : '', theirs = !!ranLast && (!!ranLast.servedBy || require('./provider-ids.js').isThirdPartyAccount(ranLast.accountId));
              const takes = (m) => { if (!pv) return theirs && typeof adapter.loginTakesModel === 'function' && !adapter.loginTakesModel(m, require('./model-family.js').loginWord) ? null : m; for (const w of [m, String(m).replace(/\[1m\]$/i, '')]) { const r = accounts.providerModelFor(pv, backend, w); if (r && r.ok) return r.model; } return null; };
              const as = require('./resume-continuity').openedAgain({ named: { model: data._modelOrigin === 'chosen' || data._pickNotServed ? data.model : '', effort: data.effort }, ran: ranLast, defaults: here, takes }), be = EV.effortVerdict({ ui, levels: EV.declaredLevelsOf(ui), model: as.model || judgedModel, effort: as.effort || '' });
              data._anew = as.effort && (be.kind !== 'choose' || be.changed) ? { ...as, effort: be.effort || '' } : as;
            }
          }
          // THE COMMAND SANDBOX (lane lg-providers, 主开发 r5749 unit two / r5751): a harness that DECLARES one hands its wrapper the fact of
          // the machine it runs on — this hub's (src/machine-probes.js, kept per start) or a paired machine's (its device op, asked when its
          // link came up). A create NEVER waits for it (主开发 r6246 (B)): the fact if one is there, else none (the card then says the
          // check has no answer yet).
          const sandboxFact = harness && harness.sandbox && harness.sandbox.needs === 'nested-proc' ? sandboxFactNow(hosts, data.hostId) : null;
          const sessionSpec = adapter.buildSessionArgs({
            cwd,
            model: commandModel,
            permissionMode: data.permissionMode,
            modeRule: data._modeRule || undefined,   // row B-4492: what a program that starts anew at a press judges that press by (Antigravity's wrapper)
            resumeId: data.resume && data.resumeId ? data.resumeId : null,
            fork: data.fork || false,
            asItRuns: !!data.heldSid,   // B-a69b: back into a run that stands: nothing of this window's is put on it (Codex's wrapper sends its settings with every turn)
            // the message a fork is cut at (the chat's fork-from-here) — the
            // adapter derives the fork flags from these two facts (B-8b7b)
            forkAt: data.fork && data.forkAtUuid ? String(data.forkAtUuid) : null,
            sessionName: handedName(data, { kept: keptGiven, carried: carry ? carry.nameExplicit : null }),
            effort: data.effort,
            // client value wins; else the instance default (covers every create
            // path uniformly — resume, layout restore, billing switch)
            // RESPONSE STYLE (2.369.58): client value wins; else the
            // instance default for THIS harness's settings family
            // (`<prefix>.outputStyle` — never the hardcoded claude key, which
            // would have handed a codex spawn "Concise"). A value outside the
            // harness's own vocabulary is dropped here so it never reaches a
            // spawn: the caps row is the ONE enum.
            outputStyle: (data._effOutputStyle = (() => {
              const rs = capsOf(backend).responseStyle || { closed: true, values: [] };
              const want = data.outputStyle || (() => { try { return harnessDeclares(backend, 'outputStyle') ? String(harnessSetting(backend, 'outputStyle') || '') : ''; } catch { return ''; } })();
              // A CLOSED vocabulary (codex Personality) is validated here so an
              // out-of-enum value can never reach a spawn; an OPEN one (claude,
              // whose ~/.claude/output-styles/<name>.md are real user-defined styles)
              // passes through — `values` there is only what the picker offers,
              // and filtering on it would silently eat the user's own style.
              return (!rs.closed || rs.values.includes(want)) ? want : '';
            })()),
            extraArgs,
            // PER-SESSION GIT WORKTREE (owner ruling 9): the client's tick,
            // preflighted above. `fork` already rides this object; the PURE
            // rule in backend-caps decides whether the flag is actually
            // emitted (never on a plain resume — the CLI re-enters its own).
            worktree: !!data.worktree,
            // THE 「可用工具」 PICK (lane new-session-form): the harness's own tool switch — each adapter judges it with
            // backend-caps toolAllowlistArgs (claude --allowedTools/--disallowedTools, codex sandbox + approval)
            tools: data.tools && typeof data.tools === 'object' ? data.tools : undefined,
            ...(data._folder && data._folder.v.how === 'without' ? { folderWithout: { deny: data._folder.v.deny, ask: data._folder.v.ask, permissions: data._folder.v.permissions, tree: data._folder.v.tree, fileMode } } : {}), folderTrust: (data._folder && data._folder.v.trust) || null,   // what the folder brings: left out · Codex: the word about it that goes with each request
            askTools: data._asks ? data._asks.tools : [],   // …and what it asks about by itself (row B-36ef U3)
            byKey: startedByKey === true || !!(ws && ws._byKey === true && ws._lineHere === true),   // an automation key, or a team, opened it, and so for its restarts, and a team's member that is woken, whoever ran it last (row B-36ef: Codex asks the person then, whatever its own file says)
            // EVERY declared spawn row of this harness, typed, in ONE bag
            // (design-harness-settings §5): --brief, the prompt-cache trio,
            // disableModelFallback, tuiRenderer, … — INSTANCE settings read
            // server-side so every create path (new, resume, layout restore,
            // billing switch) behaves the same, and the adapter consumes them
            // as `opts.settings.<key>` (test-harness-contract drives each row).
            settings: (() => { try { return harnessSpawnSettings(backend); } catch { return {}; } })(),
            initialPrompt: data.initialPrompt || '',
            mode: sessionMode, remote: !!data.hostId,   // (remote: this machine's own checks say nothing of a paired one: codex's sandbox)
            // an explicit per-session pick only; the instance default rides `settings.tuiRenderer`
            tuiRenderer: data.tuiRenderer || '',
            // Shell helper terminals auto-type this — the adapter arms the
            // DISABLE_UPDATE_PROMPT guard (oh-my-zsh's rc-time [Y/n] eats the
            // first typed char: "claude /login" → "laude"). 2.196.0: the field
            // never reached the server before, so the guard was dead code and
            // the mangling hit REMOTE shells (env rides the exec-env prefix).
            initialCommand: data.initialCommand || undefined,
            // Background-job owner notify (2.344.0): our sessions run bypass-
            // permissions, whose inbound default HOLDS an unattested peer
            // message — pre-accept via the CLI's documented --settings knob so
            // job notifications actually deliver. Follows the same global
            // toggle that gates sending; repo/managed settings can tighten.
            // LOCAL spawns only (the remote field is data.hostId — a data.host
            // guard was a dead check, caught by the 2.344.0 review): accept
            // only where our peer-messaging can actually deliver.
            replyLetters: !third && (() => { try { return !data.hostId && serverSetting('agentd.localPipeSessions') !== true && serverSetting('chat.replyLetters') !== false; } catch { return !data.hostId; } })(),   // row B-f955: a chat of this computer, from this start on (the claude adapter reads it alone); not over this machine's own agent, which keeps all that is said in a file, nor the third mode, whose program says no pieces
            acceptPeerMessages: !third && (() => { try { return !data.hostId && serverSetting('agents.jobNotify') !== false; } catch { return !data.hostId; } })(),
            // unit «billing pick alive» (src/billing-pick.js): a subscription the person picked sets the machine's key helper aside —
            // false for the bare «the CLI's own login» case, whose argv stays the release's byte for byte
            neutralizeKeyHelper: keyHelperOff,
            // the fact (true / false / null = cannot be read; undefined = not read: the start carries no settings file of the person's)
            keyHelperNamed,
            ownSettings,   // B-e7c0: the person's file to merge (this machine only), else null
            // 主开发 r4672 (1): the RESOLVED account's kind, a fact — a third-party provider's conversation ('provider') never carries the
            // entry label (src/claude-entry-label.js entryNameFor): its requests go to that provider's own address, not the vendor's
            accountKind: (spawnAccount && spawnAccount.kind) || null,
            // a THIRD-PARTY PROVIDER's command-line items (lane lg-providers U2 — codex's `-c model_providers…` table), the descriptor's PURE
            // plan, NON-secret by construction (the key rides localEnv / the 0600 file). The ADAPTER places them: it knows where its
            // program's subcommand ends, and codex reads them on every version only from there (主开发 r15180)
            accountArgs: (spawnAccount && Array.isArray(spawnAccount.argv) && spawnAccount.argv) || [],
            // lane lg-providers (r5751): the harness's own sandbox words + the machine's fact (the wrapper's card)
            sandbox: harness && harness.sandbox ? { words: harness.sandbox.failWords || '', fact: sandboxFact } : null,
          });
          // Resume: the harness's persisted fork chain (store.forkChain → store.forkChainEnv; codex's forked_from).
          // MODEL CONTINUITY (2.369.32) and EFFORT CONTINUITY (B-21e4 item 4)
          // used to sit HERE, as two `if (!sessionSpec.env.CODEX_WEBUI_*)`
          // post-fills. They now run BEFORE the spawn spec, for every harness,
          // through the resume-continuity ladder above — the post-fill could
          // only ever fire when the client sent nothing, and the client sent
          // the instance default on every resume (B-6b6d), so the fallback the
          // env test was guarding was unreachable exactly when it was needed.
          if (data.resumeId && sessionSpec.env) Object.assign(sessionSpec.env, await forkChainEnvAsync(backend, data.resumeId));   // B-a60e remainder: codex's rollout awaited in the rollout index, never walked here

          // THE MEMBER THIS PROCESS WILL HOLD (design-reset-credits r2): a pool on
          // a backend that cannot hot-switch (caps row, never an id — codex's
          // app-server canonicalizes CODEX_HOME at startup) bills the member the
          // pool pointed at NOW for its whole life, whatever the link says after
          // a switch. Local only (pools are local-only); resolved AFTER
          // resolveForSpawn's self-heal re-pointed a dead target.
          let heldPoolMember = null;
          try {
            const pa = spawnAccount && !data.hostId && accounts ? accounts.get(spawnAccount.id) : null;
            if (pa && pa.type === 'pooled' && capsOf(backend).hotSwitch !== 'verified') heldPoolMember = spawnAccount.pinnedMember || (spawnAccount.onMember ? accounts.linkShown(pa.id).id || spawnAccount.onMember : accounts.poolCurrent(pa.id)) || null; // a pinned codex spawn HOLDS its pin (2026-09-28); B-04b2: the link as this hub knows it, read for this start a moment ago and told of every write since
            if (pa && pa.type === 'pooled' && spawnAccount.kind === 'provider' && spawnAccount.poolTarget) heldPoolMember = spawnAccount.poolTarget; // B-d578 pool unit (c): a PROVIDER member is held by its process whatever the hot switch (its key rides the env: no link can point at it)
          } catch { heldPoolMember = null; }
          // WHICH LONG-LIVED TOKEN this process carries (lane oat-identity-fix, verify r1 F1): the ENV road holds the
          // generation it spawned with for life; a LOCAL creds dir is the FILE road (the engine reads the token file's
          // generation per turn); a remote creds dir is not ours to read — no road, so its readings never judge a token
          const oatEnvRoad = !!spawnAccount && !spawnAccount._hostSubReady && (data.hostId ? spawnAccount.secret?.var === 'CLAUDE_CODE_OAUTH_TOKEN' : !!spawnAccount.localEnv?.CLAUDE_CODE_OAUTH_TOKEN);
          // lane new-session-form: the New Session form picks SEVERAL Task Groups (`taskIds`, in selection order); an older
          // page sends one `taskId`. The first stays `_initialGroupId` (and the meta `taskId` old pages read); the list rides
          // `_initialGroupIds` into every groupsForSession ask and the meta `taskIds`. A remote session joins them the same.
          const spawnGroups = spawnGroupIds(data);
          // row B-34bd: the groups' defaults below (a browser profile, a cap) are asked by the conversation's NAME where it has one: a resumed one a
          // person took out of a group gets nothing of it. A fork is no conversation yet: its source's name is not its own
          const groupName = data.resume && data.resumeId && !data.fork ? { sessionKey: `${backend}:${data.resumeId}` } : {};
          const thirdNot = third ? THIRD.shape(sessionSpec, { node: NODE_CMD }) : null; if (thirdNot) { ws.send(JSON.stringify(THIRD.errorOf(thirdNot, data.reqId))); break; }
          const session = {
            mode: sessionMode, ...(third ? { form: data.form } : {}),
            pty: null, clients: new Map([[ws, { cols: data.cols || 120, rows: data.rows || 30 }]]),
            cwd, name: data.sessionName || `Session ${seq}`, // seq, not a re-read — two concurrent creates otherwise BOTH default to 'Session N'
            // lane peer-card-sender: a name GIVEN at creation (the client sends `sessionName` only for one — its 'Session N' default
            // stays client-side) outranks the first message on the sidebar card; persisted as meta `nameExplicit`
            _nameExplicit: typeof data.sessionName === 'string' && !!data.sessionName.trim() && data.nameGiven !== false,   // (`nameGiven` false: the page knew it by its program's own title or its first words)
            _pressedBy: pressedBy(ws, data) || null,
            // lane resume-all-paced L3: a bulk resume's conversation — its FIRST attach reads its history in the hub's bulk line
            // (codex-session-store.js oneReadAtATime), behind every read a person's own window asks for; every later attach is a person's
            _bulkRead: !!(data.resume && data.resumeId && data.bulk === true),   // B-cd4b r1093: the same resume as the first load's below (with no id there is no history to read)
            // lane door-day-one-landing (the naive-user studies: the sign-in terminal and the claude inside it showed as two
            // ACTIVE sessions nobody made): a terminal a sign-in opened says so — the sidebar lists no row for it, the live
            // count skips it, and the claude it runs is no discovered row (routes/sessions.js) — src/day-one.js SIGN_IN
            _purpose: DAY_ONE.knownPurpose(data.purpose),   // …and one that installs a program says which (row B-6631)
            createdAt: Date.now(), _startAskedAt: (held && held.askedAt) || null,
            // Per-session bearer for the agent-facing API (vibespace-status):
            // spawned into the CLI's env, scopes writes to this session only
            agentToken: 'vsst_' + crypto.randomBytes(12).toString('hex'),
            // Task Group this session was spawned INTO (from the New-session
            // dialog). Belonging is otherwise LIVE-derived server-side from the
            // session token; this only covers the window before the async UI
            // bind lands. VALIDATED to the id shape (metachar-free — kept as
            // defense-in-depth even though it's no longer shell-interpolated).
            _initialGroupId: spawnGroups[0] || null,
            _initialGroupIds: spawnGroups,
            // lane open-task-binds (the owner 2026-10-23: the lanes an automation opened with --task were missing from their
            // group's panel): the group it was opened INTO is a MEMBERSHIP, not a note — bound through the ONE bind writer
            // (src/server/conversation-ops.js settleBirthGroups, asked at the session list's notify point) the moment the
            // conversation has its own id (PURE src/task-membership.js birthBindVerdict); an automation's open adds `by`
            // int346 (new-session-form × open-task-binds): EVERY group the create names (`taskIds`, in the order picked) is
            // bound through that ONE writer — a New Session ticked into two groups is a member of both
            _birthBind: spawnGroups.length ? { groupId: spawnGroups[0], groupIds: spawnGroups.slice(), by: null, ...(asker ? { who: asker, ...(askedUnder.length ? { under: askedUnder } : {}) } : {}), ...(over && over.after ? { follows: over.after } : {}) } : null,
            // row B-16eb: a resume shows a conversation that was there before this window: its start began none of it, known here and asked of nobody (claude-lock-capture begunWord). A fork a store minted
            // for this very create is its own, whatever time its id carries
            _begunNot: data.fork ? null : data.resume && data.resumeId ? { id: String(data.resumeId), is: 'older', why: 'resumed', groups: [] } : typeof adapter?.bringsBack === 'function' && adapter.bringsBack(extraArgs) ? { id: null, is: 'older', why: 'typed', groups: [] } : null,
            _begunId: forkMinted,
            // Billing identity badge (the key itself only lives in the spawn
            // env); a linked account spawns via the host's login but IS that
            // account — keep its identity (2.241.0)
            _accountId: spawnAccount?.id || linkedAccountId || null,
            // B-4373 unit B: the pool mark's MIRROR (its one home: src/server/pool-marks.js) — a new start on a member-bound pool (written
            // to the home when the conversation's id is first known: src/server/stdout/acp-events.js), or the mark its resume read
            _poolMark: spawnAccount && spawnAccount.pool && spawnAccount.pool.id ? { pool: spawnAccount.pool.id } : (data._poolMarkOf ? { pool: data._poolMarkOf } : null),
            _poolPick: spawnAccount && spawnAccount.pool && spawnAccount.pool.pick ? { pool: spawnAccount.pool.id, basis: spawnAccount.pool.pick.basis, pct: spawnAccount.pool.pick.pct, readAt: spawnAccount.pool.pick.readAt, liftsAt: spawnAccount.pool.pick.liftsAt, group: spawnAccount.pool.pick.group || null } : null,   // B-4373 unit C (r7362): the line after the create, kept for Billing › This run
            _goOnKey: data.resume && data.resumeId && !data.fork && data.restartOf && typeof data.restartOf.goOn === 'string' && data.restartOf.goOn ? data.restartOf.goOn.slice(0, 64) : null,   // r15151: a landed move's one automatic continue — the key the door that started this run was handed (usage-pool-engine takeGoOn)
            _poolFallback: poolFallbackRec, // B-d578 F2 cure: the fallback move's record, in the create's FIRST meta write (poolFallback)
            _heldPoolMember: heldPoolMember, // the pool member this (non-hot) process bills for its life — src/server/usage-pool-engine.js heldPoolMemberFor
            _oatRoad: oatEnvRoad ? 'env' : (spawnAccount && !data.hostId ? 'file' : null), // src/server/usage-pool-engine.js tokenGenOf
            _oatGen: oatEnvRoad && Number(spawnAccount.oatGen) > 0 ? Number(spawnAccount.oatGen) : null,
            _poolPin: (data._poolPin && spawnAccount && spawnAccount.id === data._poolPinPool) ? data._poolPin : null, // THE CONVERSATION'S PIN (2026-09-28): carried by a resume, never by a fork — for the pool the spawn bills (resumePoolPin)
            // HOW the billing resolved (B-f531): rides the created reply so
            // the client persists/displays the POST-FACTO truth, never the
            // pre-facto intent
            _billingHow: spawnAccount?._hostSubReady ? 'host-held'
              // oat rung BEFORE remoteCreds: a logged-in+oat account carries
              // BOTH, but remote spawns use the SECRET channel (env token) —
              // stamping 'ship' told the client its rotating login was tarred
              // to the host, the exact action the oat exists to avoid
              : (spawnAccount?.secret?.var === 'CLAUDE_CODE_OAUTH_TOKEN' && (data.hostId || spawnAccount?.oatOnly)) ? 'oat'
              : (spawnAccount?.remoteCreds && data.hostId) ? 'ship'
              : spawnAccount ? 'local-env'
              : linkedAccountId ? 'host-login'
              : 'cli-login',
            // Billing intent at spawn: without an env key the CLI follows its
            // GLOBAL login — record what that was RIGHT NOW so the badge can
            // warn about API-billed sessions even after the user re-logins to
            // the subscription. The stream's init record (apiKeySource) later
            // CONFIRMS/overrides this guess (chat sessions).
            _authAtSpawn: (spawnAccount?.kind === 'subscription' || spawnAccount?.kind === 'codex-subscription') ? 'subscription-acct'
              : spawnAccount ? 'env-key'
              : typeof SP.authAtSpawn === 'function' ? SP.authAtSpawn({ hostId: data.hostId, accounts }) : null, // the harness's global-login guess (claude)
            backend,
            backendSessionId: data.resumeId || null,
            claudeSessionId: null, // the harness's own conversation-id field is stamped below (spawn.conversationIdField)
            sourceKind: data.sourceKind || null,
            agentKind: data.agentKind || 'primary',
            agentRole: data.agentRole || '',
            agentNickname: data.agentNickname || '',
            parentThreadId: data.parentThreadId || null,
            // Permission mode is not recoverable from the JSONL (init records
            // are stdout-only) — remember what this session was started with
            // so attach can restore the status bar immediately
            _permissionMode: data.permissionMode || null,
            _openedMode: require('./resume-line.js').openedAs({ named: data.permissionMode, again: !!(data.resume && data.resumeId), prior: openedBefore, ofTeam: !!ws && ws._ofTeam === true, fork: !!data.fork, folder: data._folder ? data._folder.v.word : undefined, apart: !data._folder ? undefined : require('./server/folder-door.js').leftOut(data._folder.v) ? data._folder.v.noDoc || '' : null, asks: data._asks || (ws && ws._asksEach && startedByKey === true ? 'kept' : data._asks) }),   // …beside what its conversation was OPENED with (r16227 (4)): a key's resume is judged as that opening was
            _modeSaid: sessionSpec && (sessionSpec.oursAsked === true || sessionSpec.modeNamed) ? { ...(sessionSpec.oursAsked === true ? { oursAsked: true } : {}), ...(sessionSpec.modeNamed ? { named: sessionSpec.modeNamed } : {}) } : null,   // what is STATED of the permission it runs under (src/mode-reach.js): the start's own fact now, the program's words as they come
            // Effort is never reported back by claude — remember the commanded
            // value (spawn flag now, set-effort later) for the status bar
            _effort: data.effort || null,
            // WHICH FACT the spawn's model/effort came from (B-6b6d):
            // 'chosen' (a pick for this session) / 'conversation' (its own last
            // turn) / 'instance' (the <prefix>.default* setting) / 'harness'
            // (nothing sent — the agent's own config decides). Session
            // Properties SAYS this instead of guessing it from the value, which
            // cannot be done: a conversation's own value and the instance
            // default are frequently the same string.
            _modelOrigin: data._modelOrigin || null,
            _effortOrigin: data._effortOrigin || null,
            _startedByKey: startedByKey,   // 主开发 r16359: its restart lays none of the instance's extra arguments (null: not known)
            _modelLeft: (!data.keeperSid && data._wordOf) || null,   // rows B-a2bc, B-206b: …and whose word the model is that this start left behind, or asked for without knowing whether its account has it (src/stated-picks.js `noteOf`)
            _argsLeftOut: (data._branch ? data._branch.args : data._argsLeft) ? true : null,   // row B-4492: …and this start left those of them out that name a mode, a branch of a key's run all of them (a restart of it does the first too)
            _savedAtStart: savedAtStart(noted && ranGone === noted && data.savedPicks ? { ...data, savedPicks: { ...data.savedPicks, account: '' } } : data),   // 主开发 r15096: the permission, effort and account SAVED with the conversation as this run begins — its restart compares
            _modelLocked: !!data.modelLock,  // #6 lock v2: re-pin the target model after any fallback (turn-end)
            // EXPLICIT target only (review-caught): inferring it from data.model
            // re-targeted the lock to claude.defaultModel on any resume whose
            // saved config had no model. No target ⇒ the server latches the
            // first main-thread served model instead.
            _lockedModel: data.modelLock ? (data.lockModel || data.model || null) : null,
            _lockedContext: data._lockContext || null,   // B-6c55: the person's context ask beside the target (the repin sends both)
            _spawnContext: data._spawnContext || null,   // B-6c55: the context the spawn's --model carried
            _settingsFileGoverns: sessionSpec && sessionSpec.settingsFileGoverns ? [...SFW.GOVERNED_KINDS] : [],   // B-8dcf item two: what the person's settings file governs (running-CLI pushes skip it) — EVERY kind it covers (batch 21's cure)
            // Claude --fork-session mints a NEW session id at startup; this arms
            // the stdout parser to adopt it (so the fork becomes its own session
            // instead of shadowing the parent). One-shot, cleared on adoption.
            _forkRequested: !!data.fork && !!forkMinterHere(data, backend) && !!forkSourceOf(data), // per-harness (codex thread/fork since 2.369.21); 主开发 r13676 (2) / r13680 (2a): only where a minter stands (a fork nothing mints is refused above, forkRefusalOf) AND the one source rule names a source — a fork word with no source is a new conversation with no fork fact
            _forkSourceId: forkMinterHere(data, backend) ? forkSourceOf(data) : null,   // 主开发 r13787 (1) (2): WHO MINTS, the one answer the flag above and the refusal ask (an OpenCode fork made before the serve's lazy probe keeps its source too); B-5a4d root (r3282): the conversation a fork was made FROM, on the LIVE session too (the meta's forkSourceId below, the same rule); r3330: asked of the harness's fork capability as the request flag above is
            // resume spawn marker (2.219.0): lets the parser adopt claude's
            // IMPLICIT fork (locked-conversation resume mints a new id)
            _resumeSpawn: !!SP.resumeMayFork && !!(data.resume && data.resumeId),
            // lane cache-warmth-compact r2: a conversation this hub STARTED — nothing before its first record (the cache facts'
            // «no request yet» is true only for it; a resume, a fork or an adopted keeper session carries history, and so does one that a flag of the
            // program's own among the person's arguments brings back (`--continue`): its file holds messages this hub never saw, 主开发 r17789)
            _bornHere: !(data.resume && data.resumeId) && !data.fork && !data.keeperSid && !(typeof adapter?.bringsBack === 'function' && adapter.bringsBack(extraArgs)),
            _unsaid: unsaid === 'resume' ? 'resumed' : !!unsaid || (sessionMode === 'chat' && typeof SP.sameIdArgs === 'function' && !(data.resume && data.resumeId) && !data.fork && !data.keeperSid && !data.worktree && !extraArgs.some((a) => /^-w/.test(String(a)) || String(a).split('=')[0] === capsOf(backend).worktree?.flag) && !(typeof adapter?.bringsBack === 'function' && adapter.bringsBack(extraArgs))),   // row B-853f: nobody has said a word in it yet (not one in a git worktree of its own: its resume names none, and a start would go to the person's own checkout)
            // 主开发 r15027 / r15029 (src/stated-picks.js): what this create STATED, owed to the conversation's own settings until it has its own id
            // (conversation-ops settlePicks) — an instance default, a form's untouched prefill, is none of it
            _picks: STATED.birthPicks({ continues: !!(data.resume && data.resumeId && !data.fork) || !!data.keeperSid, broughtBack: !data.fork && typeof adapter?.bringsBack === 'function' && adapter.bringsBack(extraArgs), dropped: (kinds) => { held.letGo = kinds; }, mode: sessionMode, model: data._pickedAs, effort: data.effort, permission: data._modeAsked, account: data.purpose === DAY_ONE.SIGN_IN || harness?.store?.accountBound === true ? '' : data.accountId, branch: data._branch, byHand: data._byHand === true, askFirst: SP.strictestPermission || '', name: data.sessionName, nameGiven: data.purpose !== 'sign-in',
              stated: data._stated, reads: { model: typeof harness?.store?.lastTurnModel === 'function', effort: typeof harness?.store?.lastTurnEffort === 'function' } }),
            sockName, socketPath, buffer: '',
          };
          session._beforePlan = OPS.planAtStart(data, { ended, from, birth: session._picks.permission === 'plan', at: session.createdAt });   // row B-4e07: what it was in before the plan it starts in
          session._startGave = sessionMode === 'terminal' && !session._picks.saved ? STATED.startGaveOf(session._picks) : null; session._nextWaits = false;   // row B-0848: what a next conversation of this window is owed too; it is «before its first id», never nobody
          STANDING.current().knowsThere(id, session, { kept: false });   // row B-9a0f, step three: a Codex terminal of a paired machine whose agent can say what stands in front is followed, and so noted, from its start on (its record, below, has the mark)
          const anew = over && WINDOWS.byRecord(session) && !session._begunNot; session._nobody = anew ? STANDING.current().begins(over.ran) : null;   // …but where a Restart began it and what ran before is left out of something: nobody until its first conversation is left out there too
          if (anew && session._poolPin) session._picks = { ...session._picks, poolPin: { ...session._poolPin, poolId: data._poolPinPool } };   // …and the member a person pinned that window to is saved with the new one, as at a clear
          session._startAs = WINDOWS.standsFor(session) ? { ...WINDOWS.startAsNew(startRan, !data.fork && typeof adapter?.bringsBack === 'function' && adapter.bringsBack(extraArgs)), ...(data._pickNotServed || (startRan.model && !data._pickedAs) ? { model: '' } : {}), ...(session._argsLeftOut ? { argsLeft: true } : {}) } : null;   // …and how this window was started: a Restart of it, once it is nobody, begins the next conversation so ('': a picked model that this start left behind, or that its provider does not serve, is not asked for again: the account's own default, as it ran)
          // row B-16eb: the OTHER groups a fork joins (src/lib/fork-groups.js) come with its create, in a field of their own (`taskIds` says besides that a form judged the browser profile): owed by its start as the first is,
          // and added by the one writer once the fork has its own id. They came later, from the page that opened it, and were lost with it
          if (data.fork && Array.isArray(data.joinIds)) { const all = [...new Set([...spawnGroups, ...spawnGroupIds({ taskIds: data.joinIds })])]; if (all.length) session._birthBind = { groupId: all[0], groupIds: all, by: null, ...(asker ? { who: asker, ...(askedUnder.length ? { under: askedUnder } : {}) } : {}) }; }
          if (carry && carry.owes) Object.assign(session, startGoesOn({ ...carry.owes, groups: [...new Set([...carry.owes.groups, ...spawnGroups])] }));   // row B-16eb: what the start of the run a restart names still owes its groups goes on with it (asked by that start's own time). A page's restart may name a group that lists the conversation already: it stands among the start's, and takes the place of nothing that is owed
          if (ticks.rows) session._ticked = TICKS.askedBy({ rows: ticks.rows }, asker);   // row B-604a: owed to the conversation this start begins (src/server/start-ticks.js pays it)
          { const c0 = session.clients.get(ws); if (c0) c0.caps = clientCaps(data); }   // C3 (r8894): the creating page's entry keeps its create's caps words (history-let-go: its window may be let go)
          if ((carry && carry.nameExplicit === false) || keptGiven === false) session._nameExplicit = false;   // r15027: a carried «Session N» stays nobody's word
          session._nameAsk = NAMES.atStart({ adapter, mode: sessionMode, old: !!(data.resume && data.resumeId) || !!data.fork || !!data.keeperSid, owed: carry && carry.nameAsk });   // row B-333c: its program is asked once what to call it
          if (convIdField) session[convIdField] = data.resumeId || null;
          if (codexThreadBaseline) session._codexThreadBaseline = codexThreadBaseline;
          if (sessionMode === 'chat') {
            session._normalizer = createMessageManager(backend, id);
            session._normEpoch = Date.now();
            try { require('./server/old-page.js').mark(session, clientCaps(data), ws); } catch { }   // 主开发 r11414: an older page's create marks the conversation with its epoch (the re-key waits for it)
            try { require('./server/history-floor.js').markWordless(session, clientCaps(data), ws); } catch { }   // …and one that cannot read about a floor (E8 cut (ii) unit 11)
            session._convFacts = require('./conversation-facts.js').factsFresh(); // lane conversation-facts: a CLI process this hub started — read from its first record
            // A NEW CONVERSATION IS BORN WITH ITS HISTORY LOADED (inc-mvl02dkn-gop0): `_historyLoaded` says "this
            // normalizer holds the whole conversation", and one that sees the conversation's FIRST record does — there
            // is nothing on disk before it. It used to be set only by the first ATTACH's rebuild, and the creator never
            // attaches (2.368.4): every chat started here stayed "not loaded" for its whole life (the owner's busy
            // chat, 1.4 h) — every history page re-read and re-converted the transcript under ids the live
            // stream does not use, and the browser / proposal / group cards waited for an attach that never came. A
            // resume, a fork or an adopted keeper session carries history from before this normalizer: the first
            // attach still loads it.
            if (!(data.resume && data.resumeId) && !data.fork && !data.keeperSid) { session._historyLoaded = true; session._normalizer.recordsFromStart = true; }   // B-437e: born here — every record seen
            session._normalizer.onOp((op) => {
              OPS.heard(id, session, op);   // row B-853f
              broadcastToSession(session, id, { type: 'msg', sessionId: id, ...op });
            });
          }

          // Use appropriate wrapper inside dtach:
          // - Terminal: pty-wrapper.js (spawns claude with PTY for TUI mode)
          // - Chat: chat-wrapper.js (spawns claude with --output-format stream-json)
          const bufFile = third ? INTERACTIVE.journalOf(BUFFERS_DIR, id) : path.join(BUFFERS_DIR, id + '.buf');
          const metaFileW = path.join(BUFFERS_DIR, id + '.json');
          const wrapper = sessionSpec.wrapper || (sessionMode === 'chat' ? CHAT_WRAPPER : PTY_WRAPPER);
          // Remote session (collaboration P2, terminal mode): the LOCAL dtach+
          // pty-wrapper machinery stays (buffer/restore all work unchanged) but
          // the wrapped command becomes ssh -t … dtach -A on the REMOTE — a
          // network drop doesn't kill the agent; reattach = re-ssh.
          let spawnCmd = sessionSpec.cmd || cliCmds?.current?.('claude') || CLAUDE_CMD; // ONE CLI, ONE BINARY (lane cli-shell-truth r2)
          let spawnArgs = sessionSpec.args || [];
          let spawnEnvPairs = Object.entries(sessionSpec.env || {}).map(([k, v]) => `${k}=${v == null ? '' : String(v)}`);
          // ── B-437e U1, THE FILES SWITCH (主开发 r5719 / r5725): the conversation's OWN switch (its session config `fileCheckpoints`, carried
          // here like outputStyle; absent = off, as at 2.369.423). The harness's variable is set in THIS one env list — the spawn's own, on
          // both transports, reaching no other child — and ONLY when the build that starts was measured SAME (src/file-checkpoints.js
          // checkpointsPlan over accounts.ckptCaps: the release road's record, else the hub's own check). A paired machine's CLI is not
          // this hub's build: unmeasured there. An unmeasured local build is asked of the hub's own check — only because this switch is on
          const ckptWant = data.fileCheckpoints === true;
          const ckptCaps = ckptWant && !data.hostId && accounts && typeof accounts.ckptCaps === 'function' ? (() => { try { return accounts.ckptCaps(); } catch { return null; } })() : null;
          const ckptPlan = FC.checkpointsPlan({ want: ckptWant, filesSwitch: FC.filesSwitchOf(backend, { filesRoad: !!rewindFilesRoad(backend) }), mode: sessionMode, verdict: ckptCaps ? ckptCaps.verdict : null });
          if (ckptPlan.env) for (const [k, v] of Object.entries(ckptPlan.env)) spawnEnvPairs.push(`${k}=${v}`);
          // row B-437e U1b (主开发 r6228 M1): the resume ALONE is asked on the real road too — a local start whose person's switch is on, on
          // a build the hub's OWN row reads SAME with no resume (measured before U1b, or left unfinished): askCkpt answers «measured» and
          // starts no run unless that resume is due (its retry bound), so the wider ask starts nothing more
          if ((ckptPlan.why === 'unmeasured' || (ckptWant && ckptCaps && ckptCaps.from === 'hub' && ckptCaps.verdict === 'SAME' && !ckptCaps.resume)) && !data.hostId && accounts && typeof accounts.askCkptMeasure === 'function') { try { accounts.askCkptMeasure(); } catch { } }
          data._ckptFacts = FC.factsOf(ckptPlan, { version: ckptCaps ? ckptCaps.cli : null, resume: ckptCaps ? ckptCaps.resume : null, build: ckptCaps && ckptCaps.cli && ckptCaps.sha256 ? `${ckptCaps.cli}@${ckptCaps.sha256}` : null });   // r6294 (2): the build is its bytes
          // row B-437e U1b (主开发 r6144 / r6148 / r6228): a RESUMED conversation of a harness with a files road (the descriptor's switch:
          // today Claude's; the store keys only `claude:` — another harness reads no chain, as U1) notes this start in its chain (src/server/
          // file-checkpoint-chains.js) when its switch is on, it has a chain, or the store's boot read is still out (then it is queued): the
          // files door may then judge by the chain's first start (only on a build measured RESUME-KEEPS, one build); no chain (not read,
          // held, cut) ⇒ this run's start, as U1. A RUN THIS HUB STARTS WITHOUT COPIES IS A GAP (r6228 (a)): the switch off, a terminal-mode
          // run, a run on a paired machine — each notes a start without copies, which ends the chain. A fork carries its PARENT's id in
          // resumeId: it never notes (its own id opens its own chain when adopted). A NEW conversation notes its first start when its id is
          // adopted (src/claude-lock-capture.js). The note writes off the loop: this start waits on nothing
          if (data.resume && data.resumeId && !data.fork && FC.filesSwitchOf(backend, { filesRoad: !!rewindFilesRoad(backend) })) {
            const CH = require('./server/file-checkpoint-chains.js'), key = `${backend}:${data.resumeId}`;
            if (ckptWant || CH.has(key) || !CH.isRead()) {
              const f0 = data._ckptFacts, on = !data.hostId && sessionMode === 'chat' && !!(f0 && f0.on === true);
              const start = { key, on, at: on ? f0.at : Date.now(), keeps: on && f0.resume === 'RESUME-KEEPS', build: on ? f0.build : null };
              if (typedHere) chainOpen = () => CH.noteOpen(start);   // row B-eccc: a start that a look refuses, or whose program finds no such conversation, ends no chain: noted where nothing refuses it any more, and taken back where the program says so (session-stdout; conversation-ops `typedRun`)
              const ch = typedHere ? null : CH.noteStart(start);
              if (ch && on && Number(ch.firstAt) > 0 && Number(ch.firstAt) < Number(f0.at)) data._ckptFacts = { ...f0, firstAt: Number(ch.firstAt), chainOf: data.resumeId };
              else if (ch && on && ch.cut) data._ckptFacts = { ...f0, cut: true };
            }
          }
          // B-0f13: REMOTE claude terminal sessions get the SAME passive
          // statusline capture local ones have had since 2.60.0 — the script
          // ships with the agent tools (per-spawn tar), the cache lands in
          // ~/.vibespace/usage-cache on the host (VIBESPACE_USAGE_CACHE — the
          // host has no data/ layout), and the quota-refresh read path merges
          // it back (fetchedAt-guarded, zero vendor calls). The --settings
          // JSON rides the normal rargs quoting (each remote arg is shq'd),
          // which is the whole quoting hazard handled in one place. Local
          // sessions keep their existing injection below, untouched.
          if (typeof SP.statusline === 'function' && sessionMode === 'terminal' && data.hostId) {
            try {
              spawnArgs = SP.statusline(spawnArgs, '"$HOME"/.vibespace/bin/vibespace-usage'); // the harness's statusline carrier (claude: --settings)
              // Spawn-fixed BY CONSTRUCTION on a remote host (no VIBESPACE_
              // ACCOUNT_LINK twin, unlike the local branch below): a host gets
              // the credentials TARRED to it at spawn and the engine's
              // re-points skip host sessions (`s2.host` ⇒ continue), so there
              // is no later switch for this key to be wrong about.
              const acctKey = spawnAccount?.poolTarget || spawnAccount?.id || '__global__';
              spawnEnvPairs.push(`VIBESPACE_ACCOUNT_KEY=${acctKey}`);
              // NO cache-dir env: env pairs are shq-quoted (a $HOME inside
              // single quotes never expands), and none is needed — the script
              // defaults to __dirname/../usage-cache, which at its shipped
              // location ~/.vibespace/bin resolves to ~/.vibespace/usage-cache
              // exactly. The env override exists for tests only.
            } catch { }
          }
          // B-e7c0 ON A PAIRED MACHINE (r723): where this start sets the person's own settings file aside (a subscription pick, the
          // machine's helper named or unread — the adapter said «billing» / «billingUnread»), its agent merges it THERE (src/server/settings-merge-device.js)
          // — after every layer this hub adds (the statusline above), before the ladder; a start whose agent cannot keeps the set-aside
          let deviceMerged = null;
          if (data.hostId && !data.keeperSid && keyHelperOff && !onProvider && keyHelperNamed !== undefined && keyHelperNamed !== false && !ownRead.late   // a machine whose probe went unanswered is not asked again (no second wait)
            && sessionSpec && Array.isArray(sessionSpec.settingsNotes) && sessionSpec.settingsNotes.some((k) => k === 'billing' || k === 'billingUnread')) {
            const ownFile = typeof adapter.ownSettingsFile === 'function' ? adapter.ownSettingsFile(extraArgs) : null;
            const r = ownFile ? await require('./server/settings-merge-device.js').askDeviceMerge({ hosts, hostId: data.hostId, id, args: spawnArgs, cwd, ownFile, by: startedBy(ws, data) }) : null;
            if (r && r.args) { spawnArgs = r.args; deviceMerged = r; sessionSpec.settingsNotes = sessionSpec.settingsNotes.filter((k) => k !== 'billing' && k !== 'billingUnread'); }
            else if (r && r.refused) console.warn(`[ws-create] ${id}: the paired machine did not merge the person's settings file (${r.refused}) — it is set aside for this start, as before`);
          }
          let spawnCwd = cwd;
          // Integration master switch (agents.vibespaceIntegration, 2.190.0):
          // OFF ⇒ this spawn carries nothing AGENT-VISIBLE — no VIBESPACE_API,
          // no agent tools on PATH, no remote tools/hook-register/reverse-
          // tunnel. Model-invisible plumbing is EXEMPT by design (2.190.1,
          // user decision): the usage statusline, billing env, and
          // VIBESPACE_SESSION_TOKEN (Ctrl+G editor auth; inert without the
          // api var — every consumer guards on both). Read per spawn = live.
          let integrationOn = integrationEnabled ? integrationEnabled() : true;
          if (data.hostId && hosts && typeof hosts.toolsKeptOff === 'function' && hosts.toolsKeptOff(data.hostId)) integrationOn = false;   // row B-6631: a computer that a person keeps free of VibeSpace's tools: the same start, there alone

          // ── AGENT BROWSER, P0 (docs/design-agent-browser-v2 §3.2) ────────
          // Four variables at spawn, and that is the whole feature: no new
          // process, no daemon. They go into `spawnEnvPairs` HERE — above every
          // remote branch, which consumes that array and then empties it, and
          // above the local `r6Argv`, which reads whatever survives. One push,
          // both transports; `hostId` selects a transport, it never branches
          // the decision.
          //
          // The KEY is the CONVERSATION's, not this webui id's (§3.2.1): the id
          // minted 700 lines up changes on every resume, so keying on it would
          // leak a browser, a namespace, a daemon and a pinned tab per resume.
          // A fork mints a NEW key — a fork is a new conversation and must not
          // inherit another one's cookies (D15).
          //
          // A REMOTE session also gets `spawnBrowserPre` (r3): the shell
          // fragment that decides its user-data-dir rung ON THE HOST, from that
          // machine's own config, riding every `buildRemoteExec` below in its
          // named `browser` slot — the names alone were measured to make two
          // browsers collide on a host whose config names a profile.
          let spawnBrowserPre = '';
          // B-f7ab verify r2: a KEYLESS spawn (per-session browsers off) still runs the pin ladder — its pick is recorded
          // in the session's record (`browserPinAtStart`) as the WITNESS the late key restores, so a default the user
          // changes AFTER this session started never reaches it (a default reaches a conversation only at its start)
          let spawnPinWitness = null;
          let spawnKeyNotKept = false;   // r4099: a key handed past the kept reconcile's bound — NOT KEPT: written into no record of this session (no binding)
          let spawnPicked = null;        // row B-8656 (主开发 r18328 a): the named browser profile that a person picked for this very start, the window's as a tick is
          let spawnKeyBeside = false;    // 主开发 r15104 (c): a key minted beside the conversation's own one, which another live session uses — decided for no conversation
          {
            const be0 = browserEnvOf();
            // r3786 (hold 3, THE START's ORDER): no conversation is handed a NEW browser before this start's reconcile of the kept folders'
            // notes has ended or its bound is over (the kept store's RECONCILE_WAIT_MS) — a resume in the first seconds would otherwise mint
            // a new key while its own folder's note (and the binding made again from it) is still unread
            // r3961: the wait and the prior key's read are ONE door of browser-env (startKeyOrder) — the reconcile in flight, whoever began it
            let keptOrder = null;
            const resumeAsk = (be0 && data.resume && data.resumeId && !data.fork) ? String(data.resumeId) : '';
            // row B-8656 (主开发 r18431): begun by a clear, and its window ended before anybody spoke to it: started once more (a Restart), its window has the browser that stood there in hand again, which waits on for that word
            const goes = resumeAsk && integrationOn ? require('./server/browser-goes-on.js').current().opens(resumeAsk) : null;
            if (be0 && integrationOn && typeof be0.startKeyOrder === 'function') { try { keptOrder = await be0.startKeyOrder({ resumeId: resumeAsk }); } catch { keptOrder = null; } }
            if (goes) keptOrder = { prior: goes.key };
            const prior = resumeAsk ? (keptOrder ? keptOrder.prior : be0.priorKeyFor(data.resumeId)) : '';
            // 主开发 r15104 (c): the conversation's own key while another live session uses it (a paired terminal whose program ended and which
            // runs another conversation now) is a FORK's case: a new key for this run, its pin copied, the conversation's binding untouched
            // row B-f36a (主开发 r18180 B): the key and its files are AWAITED (the disk, off the loop, by a bound). Whose key it is gets asked again behind
            // that wait (a session that took it meanwhile is the same fork's case; one that ended meanwhile gives it back, asked once: a start ends on its own key only
            // where nobody holds it by then), and what a person chooses is READ behind it: the
            // pin, the groups' default, the cap, below. The program starts on what stands whole on the disk by then, never before; where the disk did not
            // answer by the bound it starts with no browser named (variant null, r18236: the road of a keyless session), and its first command composes it
            let priorHolder = null, beside = '', bk = null, be = { pairs: [], remotePrelude: '', variant: null };
            for (let first = true; ; first = false) {
              priorHolder = prior ? browserKeyMod.heldByAnother(activeSessions, prior, resumeAsk) : null;
              spawnKeyBeside = !!priorHolder;
              beside = browserKeyMod.besideOf(activeSessions, resumeAsk, priorHolder);   // …and this run restarted meanwhile: the key it was given then, never a third one (r15142 (2))
              bk = browserProfiles.browserKeyFor({
                prior: beside || prior, resume: !!(data.resume && data.resumeId), fork: !!data.fork || (!!priorHolder && !beside),
                mint: browserKeyMod.mintKey, // THE mint (src/server/browser-key.js — a live session's first use mints through it too, B-f7ab; the fresh-key rule lives there, identity r4)
              });
              bk.key = await bk.key;   // (a minted one: its names are looked for on the disk)
              // `cwd` is the session's own directory — the one the CLI reads
              // `./agent-browser.json` from (finding ① r3: a project-level fence
              // was dropped whole by the generated config). For a remote session
              // it is a path on the OTHER machine; the resolver never reads it
              // here, the host's prelude does.
              // OWNER RULING A (2026-09-26): the pin is the conversation's DEFAULT ATTACHMENT, opened through the keeper by
              // its first bare browser command (the profile's ONE browser, joined when another conversation runs it) —
              // the spawn is NEVER handed the profile's directory (`pinnedDir: null` always). The study's path B: a pinned
              // conversation's own browser launched a second Chrome on the directory the keeper's held — exit 21
              // SingletonLock in the live view, then a silent fall-back to a temporary browser.
              if (be0) be = await be0.envFor({
                browserKey: bk.key, integrationOn, remote: !!data.hostId, cwd, pinnedDir: null,
              });
              const held = prior ? !!browserKeyMod.heldByAnother(activeSessions, prior, resumeAsk) : false;
              if (held === !!priorHolder || (!held && !first)) break;
            }
            if (goes && bk.key === goes.key) session._browserWent = [goes];
            // THE PROFILE PIN (P1, §3.2.5): explicit > this conversation's own
            // pin (a FORK copies its parent's, D15) > the Task Group default
            // (P1's second half hands it in) > the instance default > none.
            // The keeper answers lazily (null before wiring ⇒ ephemeral); the
            // ORIGIN is stated by the ladder and recorded beside the value.
            let pin = { profileId: '', dir: null, origin: 'harness' };
            let forkParentKey = ''; // VERIFY S5: the fork's copy of the parent's pin needs the parent's KEY below
            let left = '';          // row B-8656 (主开发 r18415): …or, where its browser went along with the conversation begun in its window, or waits there for the first word to that one (r18454), that conversation by name: what a person had picked for it stays its own, and a fork of it has it as of any parent
            let pinOwed = null; // the B-f276 remainder, its read r2 (M3): the facts a create the held registry could not judge owes to its read
            try {
              const kp = require('./server/browser-keeper.js').keeper();
              // B-55dc THE SPAWN ROAD DECIDES: the Task Group store's first reads for this create (the cwd's realpath, a
              // relative discover row) are awaited off the loop, bounded — the profile and cap rungs below then answer as the release
              if (kp && integrationOn && typeof kp.taskGroupReadFor === 'function') { const rp = kp.taskGroupReadFor({ ...groupName, cwd, hostId: data.hostId || null, initialGroupId: spawnGroups[0] || null, initialGroupIds: spawnGroups }); if (rp) await rp; }
              if (kp && integrationOn) {
                forkParentKey = priorHolder ? (beside || prior) : (data.fork && be0) ? be0.priorKeyFor(data.forkedFromId || data.resumeId) : '';
                if (!beside && be0 && typeof be0.leftRef === 'function') { left = be0.leftRef(data.fork ? data.forkedFromId || data.resumeId : resumeAsk); forkParentKey = left || forkParentKey; }
                // 主开发 r15710: past the records' bound (startKeyOrder waited above), or where one does not read, a parent no store names is «not
                // known» — the fork starts without its parent's profile, and is told (r15944: the journal, its first start's word, its card)
                if (data.fork && be0 && !forkParentKey && !priorHolder && !data.browserProfileId && typeof be0.recordOrder === 'function' && be0.recordOrder(data.forkedFromId || data.resumeId).code) { console.warn(`[browser] ${id}: fork_profile_unread — the conversations' records were not all read when this conversation was forked: whether its parent has a browser profile is not known; it starts without one`); try { liveKeptStore()?.noteStartCode?.(bk.key, 'fork_profile_unread'); } catch { } }
                // the Task-Group rung asks the store with the facts a create has (cwd + the dialog's taskId)
                const taskGroupDefault = kp.taskGroupDefaultFor({ ...groupName, cwd, hostId: data.hostId || null, initialGroupId: spawnGroups[0] || null, initialGroupIds: spawnGroups });
                // THE verdict (the keeper's ONE helper — the B-f276 remainder, its read r2 S2: the same for a create judged now and
                // one the held registry owes to its read): the ladder; then B-6b6d r3 — the New Session dialog sends the value it
                // filled in on the user's behalf (the group's / the instance default) as an EXPLICIT string, and its hint may only
                // DOWNGRADE the ladder's own 'chosen' to that rung; then lane new-session-form — the two-column form (it sends
                // `taskIds`) lists ONLY the profiles its groups admit, and a pick it sends is judged by the SAME verdict here
                // (mayAttach over those groups), never added to the profile's "Who can use it" at create
                const pinFacts = { explicit: data.browserProfileId || '', priorKey: prior, forkParentKey, taskGroupDefault, resume: !!(data.resume && data.resumeId), fork: !!data.fork || !!priorHolder || !!left, ...(left && !data.fork ? { own: true } : {}) };   // (`own`: that conversation itself, so its number of browsers is its own too)
                const hint = data.spawnOriginHint && typeof data.spawnOriginHint === 'object' ? data.spawnOriginHint.browserProfile : null;
                const formGroups = Array.isArray(data.taskIds) ? spawnGroups : null;
                pin = kp.pinVerdictForCreate({ facts: pinFacts, hint, formGroups });
                // the B-f276 remainder (bl-jobs): a HELD profile registry names no profile — the pin is never «no longer exists»: this
                // create OWES its pin to the registry's read (its read r2, M3: keyed by the conversation's browser key in the keeper,
                // carried by the conversation's record for a restart — never a live session's closure), judged by the same verdict
                if (pin.held) {
                  console.warn(`[browser] ${id}: its pin waits (${pin.refusedCode || 'refused'}) — it is judged once the registry reads`);   // r13013 (1): never the refusal's words (a typed label can ride them)
                  // its read r3 (S8): the defaults AT THE START ride the facts — the instance default's raw setting and the Task Group's cap
                  // (both readable without the registry), judged with them later (a default reaches a conversation only at its start)
                  const gf = { ...groupName, cwd, hostId: data.hostId || null, initialGroupId: spawnGroups[0] || null, initialGroupIds: spawnGroups };
                  pinOwed = { facts: { ...pinFacts, instanceRef: typeof kp.instanceDefaultRef === 'function' ? kp.instanceDefaultRef() : undefined }, hint: hint || null, formGroups, remote: !!data.hostId, groupFacts: gf, cap: typeof kp.taskGroupCapFor === 'function' ? kp.taskGroupCapFor(gf) : null, at: Date.now() };
                  pin = { profileId: '', dir: null, origin: 'harness', held: true };
                }
                else if (pin.formRefused) console.warn(`[browser] ${id}: the New Session pick ${pin.formRefused} is not open to this conversation (${pin.refusedCode || 'refused'}) — starting without it`);
                else if (pin.refused) console.warn(`[browser] ${id}: its pin was refused (${pin.refusedCode || 'refused'}) — starting ephemeral`);   // r13013 (1): found beside the two: never the refusal's words
              }
            } catch (e) { console.warn('[browser] pin ladder unavailable — ' + (e && e.message)); }
            if (pin.profileId && pin.origin === 'chosen') spawnPicked = { kind: 'browser', id: pin.profileId, name: pin.label || '' };
            if (!be.variant && pin.profileId && pin.origin !== 'conversation') {
              // no key today (the switch is off): the ladder's pick at THIS instant is the witness (its date = the start)
              spawnPinWitness = { profileId: pin.profileId, origin: pin.origin, at: Date.now(), by: 'user' };
            } else if (!be.variant && pin.profileId && (data.fork || priorHolder || left) && forkParentKey) {
              // a keyless FORK: the copy the spawn would have made (the parent's row verbatim — never laundered)
              try { const pp = require('./server/browser-keeper.js').keeper()?.pinFor(forkParentKey); if (pp && pp.profileId) spawnPinWitness = { profileId: pp.profileId, origin: 'conversation', at: Number(pp.at) || 0, by: pp.by === 'agent' ? 'agent' : 'user' }; } catch { spawnPinWitness = null; }
            }
            if (!be.variant && spawnPinWitness) {
              // + the Task Group's default cap in force NOW (stampGroupCap's read, unstamped — there is no key to stamp it on)
              try { const kc = require('./server/browser-keeper.js').keeper(); const c0 = kc && typeof kc.taskGroupCapFor === 'function' ? kc.taskGroupCapFor({ ...groupName, cwd, hostId: data.hostId || null, initialGroupId: spawnGroups[0] || null, initialGroupIds: spawnGroups }) : null; spawnPinWitness.cap = c0 === undefined ? 'unread' : c0; } catch { spawnPinWitness.cap = null; }   // undefined = Task Groups held: witnessed UNKNOWN
            } else if (!be.variant && pinOwed) {
              // its read r2 (S5): a KEYLESS create the held registry could not judge — its WITNESS is the facts it owes, judged by the
              // late key (the same verdict) once the registry reads: the start's pick, a fork's parent row, never the default by then
              spawnPinWitness = { owed: pinOwed, at: Date.now() };
            } else if (!be.variant && be0 && integrationOn && !pin.held) {   // held: no empty start record (a late key judges afresh then)
              // the ladder ran and picked NOTHING: witnessed too (a cap may still be in force), so the late key knows the
              // start had no default rather than guessing from the default the user has by then
              let c = null; try { const kc = require('./server/browser-keeper.js').keeper(); c = kc && typeof kc.taskGroupCapFor === 'function' ? kc.taskGroupCapFor({ ...groupName, cwd, hostId: data.hostId || null, initialGroupId: spawnGroups[0] || null, initialGroupIds: spawnGroups }) : null; if (c === undefined) c = 'unread'; } catch { c = null; }   // undefined = Task Groups held: witnessed UNKNOWN
              spawnPinWitness = { profileId: '', origin: 'harness', at: Date.now(), by: 'user', cap: c };
            }
            if (be.variant) {
              // The key and the rung are recorded even for `none` (nothing
              // emitted): a later resume of this conversation reuses the key,
              // and a properties row can say WHICH rung decided.
              // THE session fields a key brings (key, rung, pin + origin, and — P2 §4.2 — the very pairs this process
              // browses with, so the live view of an EPHEMERAL browser asks its stream port under exactly these, never
              // a re-run of the ladder): ONE writer shared with a live session's late key (B-f7ab)
              browserKeyMod.applyKey(session, { key: bk.key, env: be, pin });
              // its read r2 (M3): a keyed create the held registry could not judge OWES its pin under its key (judged at the read whatever
              // becomes of this session); the record carries the facts for a restart before then (`browserPinOwed`, re-owed at the boot)
              if (pinOwed) { session._browserPinOwed = pinOwed; try { const ko = require('./server/browser-keeper.js').keeper()?.owePin?.(bk.key, pinOwed); if (ko && ko.kept) session._browserPinOwed = ko.kept; } catch (e) { console.warn(`[browser] ${id}: its owed pin was not registered — ${e && e.message}`); } }   // r4 S12: the record carries the facts the keeper KEEPS (a resume while held keeps the create's pick)
              // A pin that came from anywhere but this conversation's own record
              // becomes its record now, ORIGIN kept — that is what makes the
              // `conversation` rung answer on the next resume (and a fork's copy
              // stick to the fork, not to its parent).
              if (pin.profileId && pin.origin !== 'conversation' && !pin.held) {
                // identity verify r2 (2026-09-28): a REMOTE spawn's explicit pick never writes the conversation into "Who can use
                // it" — a session on another machine never reaches this machine's browser (the pin itself stays a preference)
                try { require('./server/browser-keeper.js').keeper()?.setPin(bk.key, pin.profileId, { origin: pin.origin, remote: !!data.hostId }); } catch { }
              } else if (pin.profileId && (data.fork || priorHolder || left) && forkParentKey && forkParentKey !== bk.key && !pin.held) {
                // VERIFY S5 (2026-09-26) MAJOR: a FORK's key is NEW and the 'conversation' rung above is the PARENT's pin —
                // copied into the keeper under the fork's key (the parent's `by`/`at` verbatim: no laundering), else the
                // fork's Session properties say "Pinned: work" while its bare commands open a temporary browser (the pin
                // is the default ATTACHMENT now, carried by the keeper's record alone — no directory rides the spawn env)
                try { require('./server/browser-keeper.js').keeper()?.copyPin(forkParentKey, bk.key); } catch (e) { console.warn(`[browser] ${id}: the fork's pin was not copied — ${e && e.message}`); }
              }
              if (pin.profileId) console.log(`[browser] ${id}: pinned to profile ${pin.profileId} (${pin.origin})${be.pinRefused ? ' — REFUSED at the browser layer (its fence ' + be.pinRefused.key + ')' : ''}`);
              // MULTIVIEW D4 (design-browser-multiview): the conversation's OWN browser cap — kept per conversation by the
              // keeper like the pin (a resume carries the same key ⇒ the same cap); this is the session's copy for the meta
              // lane P verify (finding 5): the Task Group's default cap is STAMPED here, when the conversation starts
              // (once — a conversation that has its stamp keeps it), never read live off the group afterwards
              try {
                const kc = require('./server/browser-keeper.js').keeper();
                if (left && !data.fork) kc?.copyLeftCap?.(left, bk.key);   // (row B-8656: …and the number of browsers that a person had set for it, before its group's is stamped)
                if (kc && typeof kc.stampGroupCap === 'function') kc.stampGroupCap(bk.key, { ...groupName, cwd, hostId: data.hostId || null, initialGroupId: spawnGroups[0] || null, initialGroupIds: spawnGroups });
                session._browserCap = kc && typeof kc.capOf === 'function' ? kc.capOf(bk.key) : null;
              } catch { session._browserCap = null; }
              spawnBrowserPre = be.remotePrelude || '';
              // lane S2 (naive study 2, T4): a SHARED profile chosen in the New Session dialog needs no attach-at-start here —
              // under owner ruling A the dialog's pick IS the pin, and a pin is the conversation's default ATTACHMENT (the
              // keeper opens / joins the profile's one browser on the first bare command; a refusal names the button)
              // `resume-unknown` is the leak this ladder exists to prevent, so
              // it is SAID rather than inferred later from orphaned dirs.
              if (priorHolder) {
                browserKeyMod.noteBeside(resumeAsk, bk.key);
                if (left) { try { liveKeptStore()?.noteStartCode?.(bk.key, 'browser_went_along'); } catch { } }   // row B-8656 (主开发 r18454): an empty browser beside its own one, which goes along with the conversation begun behind it: told why, now. At the first word there this one is its own, and nobody would say it any more
                const waits = require('./server/browser-goes-on.js').current().holderOf(prior) === resumeAsk;
                console.log(`[browser] ${id}: resuming ${resumeAsk.slice(0, 8)}, whose browser ${prior} is in use by session ${priorHolder} — ${beside ? `back on ${bk.key}, the one it was given beside it` : `minted ${bk.key} for this run`}; ${waits ? `${prior} waits there for the first word to the conversation begun behind this one, and goes along with that one then: ${bk.key} is this conversation's own from there on. Where that session ends before it, ${prior} comes back at this one's next resume` : `${prior} stays that conversation's own and comes back at its next resume after that session has ended`}`);
              }
              if (bk.origin === 'resume-unknown') {
                console.warn(`[browser] ${id}: resuming ${String(data.resumeId).slice(0, 8)} but no previous browser key was recorded — minted ${bk.key} (this conversation's earlier browser, if any, is not reused)`);
                // r3786 (hold 3): past the start's reconcile's bound — TOLD BY NAME (its code: the agent's first browser answer, the card)
                // r15944: the reading ENDED and a record does not read: a new key, KEPT as it always was, and told (never «not kept» in every life of the hub)
                if (keptOrder && keptOrder.code && keptOrder.kept) { console.warn(`[browser] ${id}: ${keptOrder.code} — ${keptOrder.what}: a browser this conversation had before, if it had one, was not found; ${bk.key} is a new one, kept as any other`); try { liveKeptStore()?.noteStartCode?.(bk.key, keptOrder.code); } catch { } }
                else if (keptOrder && keptOrder.code) { console.warn(`[browser] ${id}: ${keptOrder.code} — ${keptOrder.what || 'the kept browsers\' notes'} were not read to their end within their bound when this conversation resumed; its earlier browser, if it had one, was not found in time and ${bk.key} is a new one, NOT KEPT (no binding, no note: its own kept browser stays its own)`); spawnKeyNotKept = true; try { require('./server/browser-kept-note.js').markNotKept(bk.key, keptOrder.code); } catch { } try { liveKeptStore()?.noteStartCode?.(bk.key, keptOrder.code); } catch { } }   // r4145 (5): marked in the note module even with no live store
              }
            }
            // row B-d63b: a start of this machine whose disk did not answer: its key, its pick and its group's cap are the conversation's from now on. (Not where that key is for this run alone: beside one in use, or not kept)
            const notKept = bk.origin === 'resume-unknown' && !!keptOrder && !!keptOrder.code && !keptOrder.kept;
            if (!be.variant && be.unanswered && !data.hostId && !priorHolder && !notKept) {
              let kq = null; try { kq = require('./server/browser-keeper.js').keeper(); } catch { }
              browserKeyMod.oweKey(session, { key: bk.key, pin, pinOwed, parentKey: data.fork || left ? forkParentKey : '', keeper: kq });
              try { if (kq && left && !data.fork) kq.copyLeftCap?.(left, bk.key); } catch { }
              try { if (kq) kq.stampGroupCap(bk.key, { ...groupName, cwd, hostId: data.hostId || null, initialGroupId: spawnGroups[0] || null, initialGroupIds: spawnGroups }); } catch { }   // the group's cap, as above
              if (bk.origin === 'resume-unknown' && keptOrder && keptOrder.code) { try { liveKeptStore()?.noteStartCode?.(bk.key, keptOrder.code); } catch { } }   // its first browser command finds a key, and asks nobody why there was none before
              console.log(`[browser] ${id}: its disk did not answer: ${bk.key} is kept for its first browser command${pin.profileId ? `, with profile ${pin.profileId}` : ''}`);
            }
            if (be.pairs.length) spawnEnvPairs.push(...be.pairs);
          }
          // A remote Add-subscription helper terminal needs this one transport
          // utility even when agent-visible Integration is OFF. It handles the
          // host's own Keychain/file login only and exposes nothing to agents.
          const needsClaudeLoginHelper = !!SP.loginShell
            && String(data.initialCommand || '').includes('/vibespace-claude-subscription-login.mjs');
          // ── THE SPAWN LADDER, ONE FILE PER TRANSPORT (decoupling wave 2b, lane dc-seams-server) ──
          // src/spawn/<transport>.js behind spawnFor(host) (src/spawn/index.js): this machine, an
          // ssh host, a dial device — tool shipping, account placement and adopt-vs-spawn live in the
          // member. A ladder answers the spawn line {spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd}
          // for the shared dtach / pipe spawn tail below, or nothing once it has answered the socket.
          // row B-de11: a restart after an unexpected end, which nobody pressed: it ends no program that somebody started since (the pool's own restart ends the run it moves). Its frame says so itself, for it may come long after the hub asked for it, or to the next run of the hub;
          // the hub's own memory of having asked stands for a page of the release before. That word can only narrow what a start may do. What the ended run itself left behind is nobody's: `ends` (src/writer-sweep.js)
          const afterExit = data.byItself === true && !!(data.resume && data.resumeId) && (data.afterExit === true || require('./server/unexpected-exit.js').asked(data.resumeId)), itsRun = afterExit && !typedHere ? String((data.restartOf || {}).run || '') : '';
          const ladderCtx = (extra) => ({ ctx, execFileAsync, ws, data, id, backend, SP, sessionMode, session, cwd, empty: unsaid === true && sessionMode === 'chat',   // row B-853f: the look before this start says besides whether the conversation has a file
            spawnAccount, integrationOn, spawnBrowserPre, needsClaudeLoginHelper, sweepOpts: typedHere || require('./resume-line.js').endsNone(ws) || afterExit ? (h) => ({ ...sweepOpts(h), look: typedHere || 'resume', ...(itsRun && !activeSessions.has(itsRun) ? { ends: itsRun } : {}) }) : sweepOpts, runPays, laid: (back) => { held.takeBack = back; },   // what a ladder has laid by now goes with every refusal (r16862 (4), r16988)
            spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd, ...extra });
          // 主开发 r11073 law 1: a CLI starts only over a WHOLE tool set — this machine's own (the local ladder), or the set a remote ladder
          // ships from data/bin to the machine it starts on (src/spawn/ssh.js tars it at every start, src/spawn/dial.js writes the editor):
          // the agent tools' landings in flight are waited for (bounded) BEFORE ANY LADDER; at the bound the start is refused by name,
          // never started over a set half old, half new (a new conversation, a resume, a delivery's reopen — every road of handleCreate)
          if (typeof toolsLanded === 'function') { const tl = await toolsLanded({ why: 'a new conversation' }); if (tl && tl.ok === false) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: tl.held ? 'tools-held' : 'tools-landing', message: tl.why, i18n: { key: tl.held ? i18nKey('The agent tools cannot be written: the data folder’s disk does not answer — the conversation was not started. Restart VibeSpace once the disk answers.') : i18nKey('The agent tools are still being written to disk — the conversation was not started (it would run some of the old tools beside the new ones). Start it again in a moment.') } })); return; } }   // r11208 S3: a landing held for good says so, with what to do
          if (data.hostId && hosts && sessionMode === 'terminal') {
            let h;
            try { h = hosts.get(data.hostId); }
            catch (e) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...(e && e.code === 'hosts-unread' ? { code: e.code, message: e.message, i18n: { key: i18nKey('VibeSpace cannot read its paired machines right now — nothing was started. Open it again in a few minutes (it reads them again by itself).') } } : { message: 'Unknown host: ' + data.hostId }) })); return; } // the request named (lane phone-resume-keeps-layout r4 N2: a bare error ended no create on the page)
            const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
            // B-69ec THE REMOTE TWIN: a CLI's terminal runs the program THAT machine's login shell found (src/server/remote-cli.js);
            // it holds none ⇒ refused by name before anything starts; it could not be asked ⇒ the prelude decides, as before. The way back
            // (`heldSid`, B-fb3d) starts nothing: not asked for it
            let rcmdT = null;
            if (cliCmds?.current?.(backend) != null) {
              try { if (!data.heldSid) rcmdT = await remoteCmdFor({ hosts, h, backend, name: cliCmds.remoteName ? cliCmds.remoteName(backend, spawnCmd) : (spawnCmd.includes('/') ? path.basename(spawnCmd) : spawnCmd), integrationOn, road: 'terminal' }); } catch (e) {
                if (!e || e.code !== 'cli-missing') throw e;
                global.__vsEvent?.('spawn-cli-missing', `${backend}/remote`);
                ws.send(JSON.stringify(remoteRefusal(e, data.reqId))); return;
              }
            }
            if (sessionSpec.from && !data.heldSid) {   // 主开发 r19497: …and there it is asked by that machine's own shell, at the start
              const t = headThere(sessionSpec.from, rcmdT || (cliCmds?.remoteName ? cliCmds.remoteName(backend, spawnCmd) : path.basename(spawnCmd)));
              spawnBrowserPre += t.pre; rcmdT = t.cmd; spawnArgs = spawnArgs.slice(sessionSpec.from.head.length);
            }
            const sp = await spawnFor(h).terminal(ladderCtx({ h, shq, ...(rcmdT ? { rcmd: rcmdT } : {}) }));
            if (!sp) return; // the ladder answered the socket
            ({ spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd } = sp); held.takeBack = sp.takeBack || null;
          } else if (data.hostId && hosts && sessionMode === 'chat') {
            // 2.139.0 (B-0588): codex remote chat rides the SAME keeper —
            // it's a content-agnostic byte pipe, so app-server JSON-RPC
            // (bidirectional incl. approvals) replays fine by byte offset.
            // Claude's stream-json flags are claude-only (they killed codex
            // spawns opaquely pre-2.129.1 — keep them gated).
            // Remote CHAT (P3): ssh -T gives a CLEAN pipe — stream-json must
            // NOT cross a remote dtach/pty layer (echo + CRLF corrupt JSON).
            // Local dtach still keeps the pipeline across server restarts; an
            // ssh drop ends the remote process (transcript survives remotely,
            // resume-able). Stream flags ride INSIDE the remote string; the
            // wrapper's appended flags land as harmless sh -lc positionals.
            let h;
            try { h = hosts.get(data.hostId); }
            catch (e) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...(e && e.code === 'hosts-unread' ? { code: e.code, message: e.message, i18n: { key: i18nKey('VibeSpace cannot read its paired machines right now — nothing was started. Open it again in a few minutes (it reads them again by itself).') } } : { message: 'Unknown host: ' + data.hostId }) })); return; } // the request named (lane phone-resume-keeps-layout r4 N2: a bare error ended no create on the page)
            const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
            // ── B-4058 writer sweep script, SHARED by the ssh AND dial resume
            // paths (audit #11/#47 — it was ssh-only, so a device-side orphan
            // claude raced every dial resume as a second JSONL writer). The ONE
            // invariant before a resume: no other process may still be writing
            // this conversation's transcript. Legs: fd scan (kills ANY claude
            // holding <RID>.jsonl open — /proc on Linux, lsof on macOS/BSD),
            // lock-file scan, agentd PIPE-SESSION metas (both the ssh-agentd
            // root and per-instance device@/agentd@ roots — their setsid claude
            // survives pod recreation), keeper run-file bookkeeping (harmless
            // no-op on devices without the keeper).
            // the LOCAL shell's answer is LOCAL (lane cli-shell-truth r3): the remote runs the CLI's configured NAME
            const rcmd = cliCmds?.remoteName ? cliCmds.remoteName(backend, spawnCmd) : (spawnCmd.includes('/') ? path.basename(spawnCmd) : spawnCmd);
            // B-69ec THE REMOTE TWIN: the chat runs the program THAT machine's login shell found for the name (none ⇒ refused)
            let rcmdR = rcmd;
            if (cliCmds?.current?.(backend) != null) {
              // r12036 (S1): the ask is told the road its spawn will take — the ssh chat's keeper road (its prelude carries the node finder) or
              // the device agent's pipe (the base prelude): ONE verdict with the start's own (src/spawn/line.js sshChatRoad)
              // (the way back into a run that stands starts no program: none is looked for)
              if (!data.heldSid) try { rcmdR = (await remoteCmdFor({ hosts, h, backend, name: rcmd, integrationOn, road: sshChatRoad(agentdRemote, data) === 'keeper' ? 'keeper' : 'chat' })) || rcmd; } catch (e) {
                if (!e || e.code !== 'cli-missing') throw e;
                global.__vsEvent?.('spawn-cli-missing', `${backend}/remote`);
                ws.send(JSON.stringify(remoteRefusal(e, data.reqId))); return;
              }
            }
            const rargs = [...spawnArgs], typedText = adapter && typeof adapter.flagsEnd === 'function' ? rargs.splice(adapter.flagsEnd(rargs)) : [];   // row B-4b24: what a person typed behind the program's own separator is text for it, and so would be every flag behind that
            // The harness's chat transport flags (adapter.chatTransportArgs —
            // claude's stream-json set; the local chat-wrapper appends the same
            // list): only a harness that DECLARES the hook gets any (the P4
            // hazard: a blanket append once reached every future backend).
            const ta = adapter && typeof adapter.chatTransportArgs === 'function' ? adapter.chatTransportArgs() : [];
            for (const fl of ta) { if (!rargs.includes(fl[0])) rargs.push(...fl); }
            rargs.push(...typedText);
            if (!data.keeperSid && !data.heldSid) spawnBrowserPre += ownWordThere(sessionSpec.env, rcmdR);   // the word of the server that program opens for itself, made on that machine; a run that stands there has its own
            const sp = await spawnFor(h).chat(ladderCtx({ h, shq, rcmd: rcmdR, rargs }));
            if (!sp) return; // the ladder answered the socket
            // B-a69b: back in a run that stood there on its own (`_wentInto`: by the way back, by a resume that named no account and met it, or by one that named the very account it is on; `keeperSid` alone: its card named it, and nobody looked) — nobody read what THAT
            // one runs with, so no account, billing road, token or permission of this create, nor that it left the instance's mode arguments out (row B-4492; on the way back its effort too) is told as its own: the badge says «unknown», and a restart of it takes what is saved
            // with the conversation (resume-continuity runValuesOf)
            // …BUT WHO PAYS FOR IT is told and kept where that machine's own record of the run says it (r16850), else this hub's own (`_paysThere`, row B-8604; on every way in: 主开发 r17050), as on the way back into a held terminal (src/spawn/
            // dial.js): that account, or that machine's own login, SAID. Left blank, a restart with nothing saved went where a start with no account goes (this hub's default one, or that machine's own login), and who pays moved with nobody told
            if (data.keeperSid && !data._wentInto) data._paysThere = await runPays(data.keeperSid);
            // …AN ACCOUNT THIS HUB HAS NOT is not known: the run is another hub's, on a machine that both reach. Kept as if it were one of here, the next Restart asked for it, was told that it «was deleted», and went to that machine's own login past this hub's
            // default one. One that was here and is removed since is told as before (this hub's own record of the run names it), and a list that is not read takes nothing away
            { const payer = data._paysThere; if (payer && payer !== 'subscription' && !accounts?.held?.() && !(accounts?.get?.(payer) || accounts?.providerRecordOf?.(payer)) && (await runPays(data.keeperSid)) !== payer) data._paysThere = null; }
            if (data.heldSid || data._wentInto || data.keeperSid) { const on = data._paysThere || null, own = on === 'subscription'; for (const k of ['_accountId', '_billingHow', '_oatRoad', '_oatGen', '_authAtSpawn', '_argsLeftOut', '_permissionMode', ...(data.heldSid ? ['_effort', '_modelOrigin', '_effortOrigin'] : [])]) session[k] = null; if (own) session._authAtSpawn = 'remote-global'; else session._accountId = on; session._valuesNotKnown = own ? 'own-login' : true; }
            ({ spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd } = sp); held.takeBack = sp.takeBack || null;
            // row B-4492: …BUT THAT THE RUN'S OWN START LEFT THEM OUT is told where this hub's own record of that run says so: its restart leaves them out too, also before its program has named its mode (主开发 r17225). Asked for itself, not
            // on the way of who pays: that machine's own record can say who pays, and nobody opens this hub's then (主开发 r17249)
            if (data.keeperSid && await require('./server/conversation-ops.js').startLeft(activeSessions, data.keeperSid, { backend, conversationId: String(data.resumeId || '') })) session._argsLeftOut = true;
          }
          // SPAWN-TIME RE-RESOLVE (B-a18e) + THE CLI LOCATION LAW (lane cli-shell-truth): the pty terminal, the chat
          // wrapper and the daemon pipe all run THIS command — checked here, ONCE, for a new session AND a resume. The
          // person's login shell is the truth for where the CLI is (src/server/cli-cmd.js); found NOTHING ⇒ the create
          // is REFUSED by name with what was asked and where it looked, BEFORE the local ladder (its pre-resume writer
          // sweep), dtach, the socket, the buffer or the meta file — the client draws a dialog (cli-missing). Local
          // only: every remote branch above already replaced spawnCmd (ssh / node) or answered the socket.
          let cliShellPath = null;
          if (!session.host && cliCmds) {
            try { spawnCmd = await cliCmds.forSpawn(backend, spawnCmd); } catch (e) {
              if (!e || e.code !== 'cli-missing') throw e;
              global.__vsEvent?.('spawn-cli-missing', `${backend}/${e.answer || 'none'}`);
              ws.send(JSON.stringify({ type: 'error', code: 'cli-missing', reqId: data.reqId, backend, cli: e.cli, shell: e.shell || null, answer: e.answer || null, why: e.why || null, wrapper: e.wrapper || null, envName: e.envName || null, notExecutable: e.notExecutable || null, dangling: e.dangling || null, via: e.via || null, looked: e.looked || [], hubPath: e.hubPath || null, hint: e.hint || null, message: e.message }));
              return;
            }
            cliShellPath = cliCmds.spawnPath?.(backend) || null; // the shell found it ⇒ its PATH is the spawn's base
          }
          // 主开发 r19497: a program whose terminal is started in other words from one version on (OpenCode 2): asked of the very file that starts now
          if (sessionSpec.from && !session.host) {
            const t = await require('./server/program-version.js').shared().terminalWords({ id: backend, cmd: spawnCmd, from: sessionSpec.from, args: spawnArgs, own: agentEnv(), PATH: cliShellPath || '', cwd: spawnCwd });
            spawnArgs = t.args; spawnEnvPairs.push(...t.pairs);
          }
          // 2.368.0: what this session was spawned with / prefers. undefined on
          // _autoResume means "follow the global default" — the tri-state is
          // deliberate so a per-session OFF survives the default being ON.
          // the EFFECTIVE style (client pick OR the instance default): the chip
          // must report what the session actually runs with, not just what the
          // client asked for (a default-sourced Concise showed as "默认")
          if (data._effOutputStyle) session._outputStyle = data._effOutputStyle;
          if (data._ckptFacts) { session._fileCheckpointsFacts = data._ckptFacts; session._fileCheckpoints = data._ckptFacts.on === true; }   // B-437e U1: the files switch as this start set it
          if (data.worktree) session._worktree = true;   // owner ruling 9: the tick is a per-session fact (badge + Session Properties + resume carry)
          { const tp = toolAllowlistArgs({ backend, pick: data.tools }); if (tp.dirty) session._toolPick = Array.isArray(data._deniedHere) ? { ...tp.pick, here: data._deniedHere } : tp.pick; }   // lane new-session-form: the 「可用工具」 pick as the spawn judged it (meta + resume carry)
          { const tools = ticks.said ? TICKS.toolsRow(session._toolPick) : null; if (tools) session._ticked = TICKS.withRow(session._ticked, tools); session._ticked = TICKS.askedBy(session._ticked, asker); }   // row B-604a: …and saved with the conversation that this start begins: the form's word (`said`), as the accounts and the keys are
          // …and all of it is the WINDOW'S (主开发 r17635): each conversation that its own program begins there is owed it anew. A restart is that window: of the conversation it showed (the run the restart names), or as nobody, whose new one has it from the first
          session._ticksHere = ticks.said ? TICKS.hereOf(session._ticked) : over ? over.ticksHere : (ended && ended.ticksHere && ended.ids.includes(String(data.resumeId)) && ended.ticksHere) || null;
          if (over && over.ticksHere) session._ticked = TICKS.nextOf(over.ticksHere);
          if (over && over.rested && !activeSessions.has(over.of)) require('./server/conversation-ops.js').nameEnds(over.of);   // row B-9a0f: the groups that window was put into by its own name are this one's start's now
          // row B-8656 (主开发 r18328 a): …and a browser profile picked for this start goes along too, where the pick has put the conversation it opens on that profile's list, or it stood there (a new one has no id yet: no list names it, its Task Groups or everybody admit it)
          if (spawnPicked && data.resume && data.resumeId && !data.fork && !data.hostId) { const is = require('./server/browser-keeper.js').keeper()?.conversationStands?.(spawnPicked.id, [String(data.resumeId)]); if (is && is[0].named) session._ticksHere = TICKS.hereWith(session._ticksHere, spawnPicked, String(data.resumeId)); }
          if (!ticks.said && !over && Array.isArray(data.taskIds) && (data._typedHere === true || !(data.resume && data.resumeId))) OPS.oldForm(session);   // (the form's create that says nothing of any tick: a page from before this release, which writes them itself; also one that became a Resume by a flag typed there. A start over a window's old program is no form's: it goes on with that window's own ticks and groups)
          if (data.autoResume !== undefined && data.autoResume !== null) session._autoResume = !!data.autoResume;
          session._cwdRecreated = cwdRecreated; // B-7812: prompt-context tells the agent once
          // THE RECORD LANDS BEFORE ANYTHING STARTS (主开发 r15710 (3), the hub that stood still with its disk): the record
          // is handed to the store writer and its landing waited for, off the loop and bounded (landFirstRecord,
          // src/server/session-stdout.js). It stands after the paired machine's ladder (whose host, bridge and tunnel it names) and before this
          // machine's (whose writer sweep ends a process): no process of this conversation, dtach's, the daemon's or the OpenCode serve's, is
          // started before it. Not landed ⇒ refused by name, and what this start had laid goes (handleCreate's finally: `held`)
          const r6Wanted = !data.hostId && sessionMode === 'chat' && !!SP.localPipe
            && serverSetting?.('agentd.localPipeSessions') === true;
          const land = writeSessionMeta.first;   // absent in a rig whose record writer is a stub
          if (typeof land === 'function') {
            // said after 3 s of waiting: the page's line and its reply watchdog wait as long as the hub does (the create-waiting frame)
            const waitSaid = (o) => { try { ws.send(JSON.stringify({ type: 'create-waiting', reqId: data.reqId, cwd, what: 'record', ...o })); } catch { } };   // from a timer: a socket that left is no crash
            let told = false; const sayAt = setTimeout(() => { told = true; waitSaid({ ms: land.boundMs - 3000 }); }, 3000);
            let got; try { got = await land(sockName, recordOf({ pipe: r6Wanted })); } finally { clearTimeout(sayAt); }
            if (told) waitSaid({ done: true });
            if (!got.ok) {
              const key = got.slow ? i18nKey('Not started: the conversation’s record could not be saved within {s} s because the disk is slow. Nothing is running — start it again in a moment.') : i18nKey('Not started: the conversation’s record could not be saved ({why}). Nothing is running.');
              const params = got.slow ? { s: Math.round(land.boundMs / 1000) } : { why: got.code || 'write failed' };
              console.warn(`[session] ${id}: not started — its record did not land (${got.slow ? `${params.s} s` : params.why})`);
              global.__vsEvent?.('spawn-record-not-saved', got.slow ? 'slow' : params.why);
              ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, code: 'record-not-saved', slow: !!got.slow, message: key.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)), i18n: { key, params } }));
              return;
            }
            held.unstarted = () => writeSessionMeta.dropFirst(sockName);   // until something runs, a refusal below takes the record away again
          }
          const usageEnvPairs = [];
          if (!data.hostId) await X_ENV?.ready?.();   // 主开发 r7303: a LOCAL start awaits the hub's FIRST display probe (src/x-env.js) — at most its one deadline after the hub's start, nothing once it has landed
          if (!data.hostId) {   // B-0bd4 U1: the local ladder too answers nothing once it has answered the socket (a resume refused by name)
            const lsp = await spawnFor(null)[sessionMode](ladderCtx({ usageEnvPairs }));
            if (!lsp) return;
            ({ spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd } = lsp);
          }
          // R6 / session-brain step 4 (2.318.0, FLAG-GATED default OFF —
          // the design's own sequencing law: step 3 must soak first): a local
          // CHAT session spawns as a device-#0 PIPE session — the SAME
          // chat-wrapper with the SAME buffer/meta paths, supervised by the
          // daemon instead of dtach. Adoption-based: existing sessions stay
          // on their dtach path forever; only NEW creates route here, and any
          // failure falls through to the dtach spawn below (never worse).
          let r6Handle = null;
          // OPENCODE SERVE TERMINAL (S9 remainder piece (c), B-eac2): a shell
          // the OpenCode SERVE owns, bridged onto the normal ws terminal path.
          // `data.opencodePty` = "open a terminal in this OpenCode session" —
          // the serve creates the pty on ITS machine and streams it over a
          // loopback websocket that NEVER reaches the browser: we connect to
          // it here and hand setupSessionPty the same {onData,onExit,write,
          // resize,kill,pid} shape the daemon pipe shim uses, so xterm, input,
          // resize, the buffer file and every window action work unchanged.
          let ocPty = null;
          if (data.opencodePty) {
            // LOCAL ONLY, said out loud. The serve streams its ptys over a
            // loopback websocket, so a remote machine's shell is not reachable
            // from here (the access layer refuses the op for a hostId too);
            // the sidebar only offers the row locally, but a ws message is not
            // a promise — refusing with the reason beats a window that never
            // fills.
            if (data.hostId || session.host) {
              ws.send(JSON.stringify({ type: 'error', code: 'opencode-pty-remote', reqId: data.reqId, message: `The OpenCode terminal only works on this machine — the serve streams its terminals over a loopback socket that ${session.host || data.hostId} does not share. Open a normal terminal on that machine instead.` }));
              return;
            }
            try {
              ocPty = await openOpencodePty({ cwd: spawnCwd, title: data.name || null });
              // 主开发 r16145 (c): the serve's shell is open, and no window has it yet — a later step of this start that throws closes it there, and its record goes
              const record = held.unstarted; held.unstarted = () => { try { ocPty.shim.kill(); } catch { } record?.(); };
            } catch (e) {
              // reqId is what un-hangs the client's `ws.request` — an error
              // without it leaves the window spinning with nothing to read, and
              // it must be READ OFF `data` like every other refusal in this
              // file: a bare `reqId` here is a free identifier whose
              // ReferenceError only fires when a user actually clicks the row
              // (test-server-globals is the net; test-opencode-s9 pins the shape)
              ws.send(JSON.stringify({ type: 'error', code: 'opencode-pty-failed', reqId: data.reqId, message: `Could not open an OpenCode terminal: ${e.message}` }));   // (its own sentence: the key of the one it quotes would stand in its place, and says that terminals work)
              return;
            }
          }
          let createPty;
          try {
            // THE SESSION'S NAMES (lane antigravity-spawn-argv, 2026-10-21): every pair below rides the spawn's ENV.
            // The wrapper is born with it (dtach and the R6 daemon pipe both pass `env`) and hands it to its CLI. It
            // never rides the command line. Until 2.369.336 these were an `env K=V … <cli>` prefix INSIDE the
            // wrapper's argv, which made `/usr/bin/env` the program agy-wrapper ran, with its flags in front of the
            // assignments (env's usage exit 125: every Antigravity conversation dead at its start). It also put the
            // session token in /proc/<pid>/cmdline, which every user can read. THE ONE LINE: src/spawn/line.js.
            const r6Pairs = [
              `EDITOR=${EDITOR_CMD}`, `CLAUDE_WEBUI_PORT=${PORT}`, `CLAUDE_WEBUI_SESSION_ID=${id}`,
              ...usageEnvPairs,
              // Agent-facing env: the vibespace tools (data/bin on PATH)
              // authenticate with the per-session token; Task Group belonging is
              // resolved server-side from that token (no task id in the env).
              // Integration OFF strips VIBESPACE_API + the data/bin PATH prefix
              // (the sane-PATH fallback itself stays — the systemd-minimal-env
              // incident class); the TOKEN stays deliberately (it is r6Base's —
              // the wrapper's env carried it already): data/bin/code
              // (Ctrl+G, invoked via the absolute EDITOR path) authenticates
              // with it, it's never model-visible, and every consumer (hook,
              // tools, codex wrapper) guards on api AND token so token-alone is
              // inert. The CLI itself never reads either var.
              ...(integrationOn ? [`VIBESPACE_API=http://127.0.0.1:${PORT}`] : []),
              // lane L r5 F3: the SESSION's directory — the browser tool's write fence (never the agent shell's
              // cwd). A LOCAL session's own cwd (`spawnCwd` = the session's cwd field, host label stripped above);
              // a remote session's CLI gets it from buildRemoteExec's prelude (this argv only runs the local
              // ssh/wrapper there, in the server's home), so it is not repeated here. Like the token it is inert
              // plumbing with integration OFF (no tool on PATH reads it), and structural like the remote export.
              ...(!session.host ? [`VIBESPACE_SESSION_CWD=${spawnCwd}`] : []),
              // AGENT_BIN_DIR (vibespace-* tools), NOT dirname(EDITOR_CMD):
              // the fake `code` lives in editor/ precisely so PATH never
              // resolves it (B-b87b — it shadowed real VS Code locally)
              // lane cli-shell-truth: the base is the person's login-shell PATH when the shell found the CLI (a
              // `#!/usr/bin/env node` shim finds the node their shell would); the hub's own otherwise
              `PATH=${integrationOn ? AGENT_BIN_DIR + ':' : ''}${cliShellPath || process.env.PATH || '/usr/local/bin:/usr/bin:/bin'}`,
              // Probed working X display (src/x-env.js; a LOCAL start awaited its first landing above) — the CLI
              // reads the clipboard itself on Ctrl+V, so it needs BOTH vars
              `DISPLAY=${X_ENV?.DISPLAY || process.env.DISPLAY || ''}`,
              ...(X_ENV?.XAUTHORITY ? [`XAUTHORITY=${X_ENV.XAUTHORITY}`] : []),
              `TERM=xterm-256color`, `COLORTERM=truecolor`,
              ...spawnEnvPairs,
            ];
            const r6Base = (() => {
                const env = {
                  ...agentEnv(), TERM: 'xterm-256color', COLORTERM: 'truecolor',
                  // The WRAPPER (always local, even for remote sessions) needs the
                  // agent API in its OWN env: the codex-chat-wrapper injects task
                  // context via thread/inject_items by calling /api/agent/<route>. The
                  // pairs above join this env in the ONE line (a pair wins, as the
                  // old `env VAR=val` prefix did), so the wrapper and its CLI see
                  // the same names. Always the LOCAL port.
                  // Integration OFF drops VIBESPACE_API (token kept — see the
                  // note above; wrapper guards require api AND token).
                  ...(integrationOn ? { VIBESPACE_API: `http://127.0.0.1:${PORT}` } : {}),
                  VIBESPACE_SESSION_TOKEN: session.agentToken,
                  ...Object.fromEntries(Object.entries(sessionSpec.env || {}).map(([k, v]) => [k, v == null ? '' : String(v)])),
                  // Remote resilience (2.124.0): tell the wrapper HOW to
                  // survive ssh death — chat reconnects the keeper pipe with
                  // an offset; terminal respawns ssh (remote dtach -A reattaches).
                  ...holdWord(sessionMode, backend, data),   // a member that is on hold in its team: its wrapper holds from its first moment (src/server/hold-wrappers.js)
                  ...(session.host ? (sessionMode === 'chat' ? { VIBESPACE_REMOTE_SID: id } : { VIBESPACE_REMOTE_RETRY: '1' }) : {}),
                  ...(sessionMode === 'terminal' && capsOf(backend).terminalWord ? { VIBESPACE_TERMINAL_WORD: '1' } : {}),   // row B-1c52: its own program tells its terminal whether it works: the terminal's wrapper listens (data/bin/pty-wrapper.js), and takes this mark out before that program starts
                };
                // Billing identity: the key rides the PROCESS-ENV channel only
                // (dtach → wrapper `env: process.env` → CLI), never argv — argv
                // is world-readable in /proc/cmdline. No account → explicitly
                // strip any ambient key so the CLI uses its global login.
                // r2203: Integration OFF hands on NO hub address — an INHERITED one neither. A hub started by hand inside another VibeSpace
                // (its terminal or job) carries that hub's VIBESPACE_API, and agentEnv keeps the name (the device agent's back-tunnel rides it),
                // so this start drops it itself; ON, this hub's own address is set above. The hub's own env is untouched.
                if (!integrationOn) delete env.VIBESPACE_API;
                for (const n of require('./server/provider-spawn.js').ambientPlanNames(backend, env, undefined, process.env)) delete env[n];   // lane lg-providers U2 cure: no start inherits a provider's plan (address, key, models — told by its home, so BEFORE the deletes below) from the hub's env; a provider start lays its own below
                delete env.ANTHROPIC_API_KEY;
                delete env.CLAUDE_SECURESTORAGE_CONFIG_DIR;
                delete env.CLAUDE_CODE_OAUTH_TOKEN;                 // top-precedence in the CLI — ambient copy = wrong billing
                delete env.CLAUDE_CODE_OAUTH_TOKEN_FILE_DESCRIPTOR;
                // Claude API key → ANTHROPIC_API_KEY; Claude subscription → its
                // own CLAUDE_SECURESTORAGE_CONFIG_DIR (relocates ONLY the creds
                // store, transcripts stay shared); Codex subscription → its own
                // CODEX_HOME (auth isolated, sessions/config symlinked shared).
                // All ride process-env, never argv. No account → the CLI's env
                // is left as-is (CODEX_HOME inherited from the server, if any).
                if (spawnAccount?.localEnv) Object.assign(env, spawnAccount.localEnv);
                // Per-request billing TRUTH (2.361.0, B-345b): LOCAL claude
                // sessions export the CLI's own api_request telemetry
                // (organization.id + request_id) to the loopback OTLP
                // receiver — the only channel that NAMES the billing org per
                // request (hot-switch stale tokens make link-intent
                // attribution wrong). Structurally local-only (remote CLIs
                // get env via buildRemoteExec, never r6Env) but gated
                // explicitly anyway; a user-provided OTEL endpoint in the
                // session spec wins (we never clobber their telemetry).
                if (!session.host && SP.otelExport && typeof otelEnv === 'function'
                    && !(sessionSpec.env && sessionSpec.env.OTEL_EXPORTER_OTLP_ENDPOINT)) {
                  const oe = otelEnv();
                  if (oe) Object.assign(env, oe);
                }
                return env;
              })();
            // THE ONE LINE: `node <wrapper> <buf> <meta> <spawnCmd> …spawnArgs`; the names ride r6Env. B-460d: a LOCAL
            // conversation's line starts with `nice -n 5` (both roads run it: dtach below, the daemon pipe above it) — the
            // setting read at THIS start; the fact rides the session (Session Properties) and its meta (a restart keeps it)
            // B-e7c0: the merged settings (the person's file + the override) go to <id>.settings (0600, THE ONE LIST's kind) — the line
            // carries its path; a file that cannot be written sets the person's file aside as before (only what this start adds)
            if (sessionSpec.ownFileMerged) spawnArgs = await ownSettingsOnDisk(spawnArgs, id, sessionSpec);
            const r6Pri = SPRI.priorityFor({ serverSetting, local: !session.host });
            session._cpuNice = ocPty ? ocServeFact() : (session.host && session._cpuNice !== undefined ? (session._cpuNice || SPRI.factOf((readSessionMeta(sockName) || {}).cpuNice)) : r6Pri.fact);   // an OpenCode serve terminal runs in the serve's pty, not this line: no fact; a paired machine's start brings ITS fact (src/spawn/dial.js, B-460d's remainder); an ADOPTED one keeps what its meta holds and claims nothing new (r705 (3))
            const r6Line = sessionSpawnLine({ node: NODE_CMD, wrapper, bufFile, metaFile: metaFileW, env: r6Base, pairs: r6Pairs,
              exe: spawnCmd, args: spawnArgs, priority: r6Pri.priority,
              handedFrom: agentEnv(),   // B-ba47's follow-up (主开发 r979): the mark = what this create handed against its sanitized base
            });
            const r6Argv = r6Line.argv, r6Env = r6Line.env;
            if (third) THIRD.lastEnv(r6Env, sessionSpec);
            if (r6Wanted && hosts?.device) {
              try {
                const dm = await hosts.device(null);
                r6Handle = await dm.openPipeSession({ sid: id, cmd: r6Argv[0], args: r6Argv.slice(1), cwd: spawnCwd, env: r6Env });
                // kill/terminate + the step-2/3 device streams key on the daemon sid
                session.agentdSession = true; session.keeperSid = id; held.unstarted = held.takeBack = held.linkBack = null;
              } catch (e) { console.warn('[r6] device session.open failed — dtach fallback:', e.message); r6Handle = null; }
            }
            // (a throw of the starter is read as «nothing was started»: the record goes by that reading, and so does what was laid on the machine)
            if (!r6Handle && !ocPty) createPty = pty.spawn(DTACH_CMD, ['-c', socketPath, '-E', '-r', 'none', ...r6Argv], {
              name: 'xterm-256color', cols: data.cols || 120, rows: data.rows || 30, cwd: spawnCwd, env: r6Env,
            });
            if (!ocPty) held.unstarted = held.takeBack = null; if (!ocPty) held.linkBack = null;   // it runs: its record stays (the serve's shell: once the session holds it, below)
            // B-318f (主开发 r8919 / r8920): the HOLDER's identity, read in the spawn's own turn (its pid and start, while the hub's own child
            // is surely that process) — the end signals it FIRST by this record (src/ws-handler.js endSessionBody), never by its number alone
            if (createPty) { try { session._holderId = require('./proc-identity').identityOf(createPty.pid); } catch { session._holderId = null; } }
          } catch (err) {
            if (sessionSpec && sessionSpec.ownFile) fs.promises.unlink(sessionSpec.ownFile).catch(() => { });   // B-e7c0 cure: the merged file goes with the failed start
            ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: `Failed to spawn session: ${err.message}\ndtach=${DTACH_CMD} node=${NODE_CMD} cwd=${cwd}` })); // the request named (r4 N2): the page's window says it failed
            return;
          }
          if (ocPty) {
            session._opencodePtyId = ocPty.ptyId;
            // no dtach socket exists for this one — the pty lives in the SERVE.
            // Leaving a socketPath on it would point every dtach-shaped path
            // (boot restore, the broken-stdin re-attach) at a file that never
            // existed; the pty's persistence story is the serve's, not ours.
            session.socketPath = null;
            setupSessionPty(session, id, ocPty.shim, { newWrapper: true });   // (f) r6410: a NEW wrapper process
          } else if (r6Handle) {
            // pipe → pty-shaped duck: setupSessionPty consumes onData(string)/
            // onExit({exitCode})/write/kill/pid; resize is a chat no-op. The
            // duck holds a listener SET (src/pty-duck.js): setupSessionPty
            // registers the liveness stamp FIRST and the consumer second, and
            // the one-slot literal that lived here let the consumer REPLACE the
            // stamp — ptyQuietSince then read "silent" for a relaying bridge,
            // and the broken-stdin detector's healer (whose first act kills the
            // pipe) was one late ack away (B-ae4b). No dtach socket exists for a
            // pipe either (B-b675): the cw-* path above is never created, and
            // keeping it armed the detector (+ the dead-bridge watch) on every
            // input — a late _stdin_ack + 5 s of quiet killed a healthy pipe.
            // Null it the way the ocPty branch does (the R6 boot re-open never
            // set one); the healer refuses a pipe duck as the belt.
            session.socketPath = null;
            setupSessionPty(session, id, pipePtyShim(r6Handle), { newWrapper: true });
          } else setupSessionPty(session, id, createPty, { newWrapper: true });   // (f) r6410: each spawn is a NEW wrapper process

          if (typedHere) require('./server/conversation-ops.js').typedRun.begins(session, nameTyped);   // row B-eccc: where a folder was mistyped beside the flag, this run says nothing of that conversation's last one
          activeSessions.set(id, session);
          require('./server/boot-restore.js').windowStands(session); CALLED.remember(session, id, keptNames); CALLED.settle(session, id);   // (one that goes on under an id of its own is called as the person saved it) · row B-1137: a window of this conversation that a silent machine kept from coming back at this hub's start comes back no more: what it held is judged now
          // the book of decisions (data/trail.jsonl): in which mode it was opened, and how that came about
          try { const N = require('./server/mode-notes.js'); N.noteOpened(session, id, data, { who: asker, via: require('./server/who-acts.js').door(), under: require('./server/trail.js').leans(), saved: data.resume && data.resumeId ? OPS.savedNoteOf(backend, String(data.resumeId)) : null, ran: ended ? ended.permission : ws && typeof ws._ranIn === 'string' ? ws._ranIn : null, laid: data._teamMode === true || (!!ws && (ws._lineHere === true || ws._laid === true)), headless: !!ws && ws._headless === true, lead: data._modeLess === true && data.resumeId ? OPS.leadOver(`${backend}:${data.resumeId}`) : null }); } catch (e) { console.warn(`[trail] ${id}: the mode it was opened in is not in the book of decisions (${(e && (e.code || e.name)) || 'an error'})`); }
          if (data._folder) require('./server/folder-door.js').installed().stands(id, data._folder.s, data._folder.v);   // row B-d4c0
          const led = OPS.leadBegins(data, id);   // row B-5418: the team of this press has its lead from here on
          if (chainOpen) require('./server/conversation-ops.js').typedRun.notes(session, chainOpen);   // (behind the window: whatever becomes of that note, a program that runs has one)
          // row B-a2bc: THE ACCOUNT A PERSON NAMED FOR THIS START IS SAVED HERE, by the hub, and the answer says so: the page saved it only where it heard that the start stands, and a socket that drops for two seconds was enough to lose it. Only where this run is on that very account
          // (one it went into that ran already: as far as is known of that one, `_valuesNotKnown`; a pool of one-account conversations: the account of it that holds this one); on another one nothing is saved, by nobody (''). null: not asked, or the list takes nothing now, and the page saves it alone, as before
          const paysNow = session._accountId || (session._valuesNotKnown === true ? '' : 'subscription'), keptOn = asks && paysNow && (paysNow === asks.account || (session._poolMark && session._poolMark.pool === asks.account)) ? paysNow : '';
          const kept = !asks || (keptOn && !OPS.keepAccount(session, itsKey, keptOn, asks.at)) ? null : (keptOn && OPS.accountWith(itsKey)) || keptOn;   // (what stands there now: an account picked since that press, where one was)
          if (carry && (carry.unheard || carry.off) && session._savedAtStart) session._savedAtStart = { ...session._savedAtStart, ...(carry.unheard ? { was: carry.unheard.was } : {}), ...(carry.off ? { off: carry.off } : {}) };   // (`off`, row B-4e07: a picked account that this start put off is news to the next restart still)
          if (takes) OPS.takesSaved(id, session, takes, { stood: due.stood });   // row B-ea64: nobody had spoken to it yet: how the one before it was saved to run is saved with it now
          held.unstarted = held.linkBack = null;
          // row B-cf46 (主开发 r17167): WHAT A PERSON HAD TYPED GOES ON WITH ITS CONVERSATION — the box of its last ended chat, before any page hears of this run
          if (goesOnHere()) {
            const last = OPS.lastChatOf(activeSessions, backend, session.host, data.resumeId) || (keptChat && keptChat.host === (session.host || '') ? keptChat.run : null);
            if (last) require('./server/queue-putback.js').create({ getSyncStore, activeSessions }).goesOn(id, last);
          }
          if (held.letGo) console.warn(STATED.droppedLine(id, 'brought-back', held.letGo));   // (主开发 r16791: said once the window stands; a start refused above opened none)
          if (sessionMode === 'chat') require('./shown-clock.js').noteCreator(session, ws, Date.now());   // C2 (stage C): the creating page shows the window it opened
          // the B-f276 remainder, its read r3 (M4): a pin this create OWED may have been judged while it was still spawning (the read
          // landed in its awaits: the keeper's hook found no session holding the key) — the session takes the keeper's answer now and
          // its record keeps no facts to re-judge; still owed (held), the hook finds it from here on
          if (session._browserPinOwed && session._browserKey) {
            try { const kq = require('./server/browser-keeper.js').keeper(); if (kq && typeof kq.owedPending === 'function' && !kq.owedPending(session._browserKey) && !kq.held()) { const pq = kq.pinFor(session._browserKey); session._browserProfileId = pq ? pq.profileId : null; session._browserPinOrigin = pq ? pq.origin : null; session._browserCap = typeof kq.capOf === 'function' ? kq.capOf(session._browserKey) : session._browserCap; session._browserPinOwed = null; } } catch (e) { console.warn(`[browser] ${id}: its owed pin's answer was not taken — ${e && e.message}`); }
          }
          // THE ONE END RECORD meets B-a5a4 (2) (主开发's ruling 2026-11-19 03:17Z): the create road consumes NOTHING — a kept copy and
          // its end record leave only at a turn that RAN well (src/server/boot-restore.js consumeKeptOf, server.js noteTurnEnd) or by
          // the stopped list's live check; never at registration: a resume that fails keeps both (B-a5a4's first round lost them)
          session._webuiId = id;
          if (data.startsBeside === true || beside.has((data.restartOf || {}).run)) { beside.add(id); if (beside.size > 200) beside.delete(beside.values().next().value); }
          // B-87fd (3) (B), 主开发 r6417 / r6418: THE RECORD CARRIES THE HOLD — the member this local process holds (its stamp, above) is
          // written to the slot ledger as this conversation's own row by the accounts' one writer, in the turn after this create (the
          // ledger's append is synchronous: nothing of it runs inside the create's own turn); a refused or failed write changes nothing
          if (session._heldPoolMember && session._accountId && accounts && typeof accounts.noteHeldStart === 'function') { const held = [session._accountId, id, session._heldPoolMember, { why: spawnAccount && spawnAccount.pinnedMember && spawnAccount.pinnedMember === session._heldPoolMember ? 'held-pin' : 'held-start' }]; setImmediate(() => { try { accounts.noteHeldStart(...held); } catch { } }); }   // r6435 (4): a pinned start's row says so (held-pin)
          // B-8dcf item two: what the person's own settings file met at this start (the adapter's `settingsNotes`, read off the argv the hub
          // builds — local and remote alike, nothing reads the file) — SAID by name, once per start, where the person looks, with its door;
          // only a start that got this far is told (a refused one says its refusal)
          // (unit «billing pick alive»: an ADOPTED process — keeperSid — keeps the argv it started with; this start's notes are not its own)
          for (const k of (!data.keeperSid && sessionSpec && sessionSpec.settingsNotes) || []) {
            // a third-party provider's start says ITS billing words (no subscription bills it; no «CLI login» door)
            const w = (onProvider && SFW.PROVIDER_BILLING_WORDS[k]) || SFW.SETTINGS_FILE_WORDS[k], name = String(session.name || data.name || '').slice(0, 80) || 'This conversation';
            if (w) { try { serverNotice?.(`settings-file-${k}-${id}`, w.replace('{name}', () => name), { level: 1, i18n: { key: w, params: { name } } }); } catch { } }   // a function: a «$&» in a name is words
          }
          // B-e7c0 cure: a merged copy that dropped names SAYS them once, by name, with the door to the pick (a fallen-back start said «billing»)
          const mergedDropped = deviceMerged ? deviceMerged.dropped : (sessionSpec && sessionSpec.ownFileMerged && !sessionSpec.ownFellBack ? ownDropped : []);   // B-e7c0: a paired machine's merge says its own
          if (!data.keeperSid && mergedDropped.length) {
            const w = SFW.MERGE_DROPPED_WORDS, name = String(session.name || data.name || '').slice(0, 80) || 'This conversation', names = [...new Set(mergedDropped)].join(', ').slice(0, 400);
            try { serverNotice?.(`settings-file-mergeDropped-${id}`, w.replace('{name}', () => name).replace('{names}', () => names), { level: 1, i18n: { key: w, params: { name, names } }, journal: `dropped ${[...new Set(mergedDropped)].join(',').slice(0, 400)}` }); } catch { }   // B-ae8c step two (W4)
          }
          if (cliLate) {   // (r1407 (a)) said once, by name: the start ran on the CLI config as it stood before — once per CAUSE and spell (r3064)
            const w = SFW.CLI_CONFIG_LATE_WORDS, name = String(session.name || data.name || '').slice(0, 80) || 'This conversation', why = String(cliLate.why || (cliLate.late ? 'late' : 'failed')).slice(0, 200);
            const causeKey = crypto.createHash('sha1').update(String(cliLate.cause || why)).digest('hex').slice(0, 12);
            // r3784 (said in the note): ONE notice a cause and a spell — the FIRST conversation started on the old config in that spell is named;
            // a later one in the same spell is not (r1407 / r3064: the person is told the config is late once, not once a conversation)
            try { serverNotice?.(`cli-config-late-${cliLate.spell || 0}-${causeKey}`, w.replace('{name}', () => name).replace('{why}', () => why), { level: 1, i18n: { key: w, params: { name, why } }, journal: require('./account-pool-auto.js').journalTextOf(why, 200) }); } catch { }   // B-ae8c step two (W5)
          }
          // …and the model this start left behind: a fork its source's pick (row B-a545, round 718), a conversation another account's, at each start (rows B-a2bc, B-206b). Said below by a notice, at each such start. Where nobody pressed (a wake, a For you reply) and an account gave way at this very start, the item of For you that says so says this too (one item for a start that left a model behind, one for one that did not: a filing with no detail leaves the old one standing in the store); any other model left behind, a provider's that stands above all, has the notice alone, for an item would come again at every start nobody pressed
          const leftSaid = data._pickLeft && !data.keeperSid ? (() => {
            const params = { name: String(session.name || '').slice(0, 80) || 'This conversation', picked: String(data._pickLeft).slice(0, 80) }, key = !data._branch ? STATED.LEFT_HERE : data._leftAs === 'gone' ? STATED.LEFT_GONE : data._leftAs ? STATED.LEFT_BY_FORK : STATED.LEFT_UNKNOWN;
            return { key, params, text: key.replace(/\{(name|picked)\}/g, (m, k) => params[k]) };
          })() : null;
          // The account it last ran on was removed, none is saved for it: this start is on the default, named, or with none on its machine's own login. Said HERE, of a program this start began: before the start it was said of one that was refused
          // further down too, and of one that went into a run still standing on that machine, whoever pays for that one. Where nobody pressed no page may be open to hear it: it stands in For you too (主开发 r17186, Q1)
          if (ranGone && !data.keeperSid) {
            if (noted === ranGone) OPS.notedGone(session, itsKey, noted);   // (the hub's own word, taken back by the hub)
            const RCY = require('./resume-continuity.js'), at = session._accountId || '', rec = (() => { try { return (at && (accounts?.get?.(at) || accounts?.providerRecordOf?.(at))) || null; } catch { return null; } })(), words = rec ? RCY.RAN_GONE_ON : RCY.RAN_GONE;
            const params = { name: String(session.name || '').slice(0, 80) || 'This conversation', ...(rec ? { account: String(rec.name || rec.label || at).slice(0, 80) } : {}) }, said = words.replace(/\{(name|account)\}/g, (m, k) => params[k]);
            try { serverNotice?.(`resume-acct-gone-${id}`, said, { level: 1, i18n: { key: words, params }, journal: `account ${ranGone}` }); } catch { }
            if (ws && ws._headless === true) try { require('./server/conversation-ops.js').callOp('forYou', `${backend}:${data.resumeId}`, { kind: 'notice', urgency: 'normal', by: 'system', sessionName: params.name, itemKey: `acct-gone-${leftSaid ? 'model' : 'alone'}`, text: said, ...(leftSaid ? { detail: leftSaid.text } : {}), i18n: { text: { key: words, params }, ...(leftSaid ? { detail: [{ key: leftSaid.key, params: leftSaid.params }] } : {}) } }); } catch { }
          }
          if (leftSaid) { try { serverNotice?.(`fork-pick-left-${id}`, leftSaid.text, { level: 1, i18n: { key: leftSaid.key, params: leftSaid.params }, journal: `model ${leftSaid.params.picked}` }); } catch { } }
          // a Restart of a terminal of which nobody knows how it was opened (row B-0848): what it starts with instead, said once
          if (over && over.unknown) { const params = { name: String(session.name || '').slice(0, 80) || 'This conversation' }; try { serverNotice?.(`start-not-known-${id}`, WINDOWS.START_NOT_KNOWN_SAID.split('{name}').join(params.name), { level: 1, i18n: { key: WINDOWS.START_NOT_KNOWN_SAID, params } }); } catch { } }
          // B-6c55 (c): the CLI's own catalog gives the locked model no 1M form — SAID here, after the start's refusals (batch 21's cure);
          // an adopted process keeps the context it started with
          if (data._contextRefused && !data.keeperSid) {
            const said = LOCKCTX.NO_LONG_CONTEXT, model = data._contextRefused, name = String(data.name || data.sessionName || '').slice(0, 80) || 'This conversation';
            try { serverNotice?.(`lock-context-${id}`, said.replace(/\{(model|name)\}/g, (m, k) => (k === 'model' ? model : name)), { level: 2, i18n: { key: said, params: { model, name } }, journal: `model ${model}` }); } catch { }   // B-ae8c step two (W6)
          }
          // r15159 (its own readers): a restart nobody pressed that could not go to the account picked for the conversation — said once a pick, by name
          if (data._pickPutOff && !data.keeperSid) {
            const RCY = require('./resume-continuity.js'), at = String(data._pickPutOff), rec = (() => { try { return accounts?.get?.(at) || accounts?.providerRecordOf?.(at) || null; } catch { return {}; } })(), words = rec ? RCY.PUT_OFF : RCY.PUT_OFF_GONE;   // (removed since: no wait for it is promised)
            const params = { name: String(session.name || '').slice(0, 80) || 'This conversation', ...(rec ? { account: String(rec.name || rec.label || at).slice(0, 80) } : {}) };
            try { serverNotice?.(`pick-put-off-${backend}:${data.resumeId}:${at}`, words.replace(/\{(name|account)\}/g, (m, k) => params[k]), { level: 1, i18n: { key: words, params }, journal: `account ${at}` }); } catch { }
          }
          // 主开发 r15029: the resume that ran on the provider's own default because its saved pick is not served there — said once, by name
          if (data._pickNotServed && !data.keeperSid) {
            const pn = data._pickNotServed, params = { name: String(session.name || '').slice(0, 80) || 'This conversation', provider: String((() => { try { return accounts?.providerRecordOf?.(pn.id)?.label; } catch { return null; } })() || pn.id).slice(0, 80), picked: pn.picked.slice(0, 80), model: pn.runs.slice(0, 80) };
            try { serverNotice?.(`pick-not-served-${backend}:${data.resumeId}:${pn.id}:${pn.picked}`, STATED.NOT_SERVED.replace(/\{(name|provider|picked|model)\}/g, (m, k) => params[k]), { level: 1, i18n: { key: STATED.NOT_SERVED, params }, journal: `model ${params.picked}` }); } catch { }
          }
          if (data._forkGone) {
            const on = require('./server/fork-start.js').whoIs(session._accountId, accounts).name.slice(0, 80);
            const key = on ? ACCT_GONE_FORK : ACCT_GONE_FORK_OWN, params = { name: String(session.name || '').slice(0, 80) || 'This conversation', ...(on ? { account: on } : {}) };
            try { serverNotice?.(`fork-acct-gone-${id}`, key.replace(/\{(name|account)\}/g, (m, k) => params[k]), { level: 1, i18n: { key, params } }); } catch { }
          }
          // …and the instance's arguments that gave way to a stricter mode (row B-4492): once a conversation, and never where the start met a program that still runs there and took it over: that one keeps its own
          if (data._argsLeft && !(session.keeperSid && session.keeperSid !== id)) {
            const H = require('./server/hand-mode.js'), ARGS_LEFT = data.permissionMode && !data._modeNotKnown ? H.ARGS_LEFT : H.ARGS_LEFT_UNKNOWN, params = { name: String(session.name || '').slice(0, 80) || 'This conversation', args: String(data._argsLeft).slice(0, 120) };
            try { serverNotice?.(`mode-args-left-${backend}:${(!data.fork && data.resumeId) || id}`, ARGS_LEFT.replace(/\{(name|args)\}/g, (m, k) => params[k]), { level: 1, i18n: { key: ARGS_LEFT, params }, journal: `mode ${data.permissionMode || ''}` }); } catch { }
          }
          if (data._modeHeld) {   // …and a new one that asks because nobody could read the settings (above): why
            const { MODE_HELD } = require('./server/hand-mode.js'), params = { name: String(session.name || '').slice(0, 80) || 'This conversation' };
            try { serverNotice?.(`mode-held-${backend}:${id}`, MODE_HELD.replace('{name}', () => params.name), { level: 1, i18n: { key: MODE_HELD, params }, journal: `mode ${data._modeHeld}` }); } catch { }
          }
          // THE MODEL / EFFORT VERDICT's word (主开发 r5749 (5)): the pair this start did NOT send, said once a conversation, by name
          if (data._effortSaid && !data.keeperSid) {
            const said = require('./effort-verdict.js').effortSaid(data._effortSaid.v, { model: data._effortSaid.model, name: String(session.name || data.name || '').slice(0, 80) || 'This conversation' });
            if (said) { try { serverNotice?.(`effort-verdict-${data._effortSaid.key}`, said.words, { level: 1, i18n: { key: said.key, params: said.params }, journal: `model ${data._effortSaid.model}` }); } catch { } }   // B-ae8c step two (W7)   // keyed by the CONVERSATION (its resumed id) and the value: once, never at every start
          }
          // unit «billing pick alive»: the rule SAID where the person looks — once per picked account and machine (src/billing-pick.js
          // noticeKey), only at a start that spawned with it (an adopted process keeps the argv it started with) and only when the
          // Claude settings of the machine the CLI runs on name a helper it set aside — the ONE fact of this start (helperFact: read
          // before the build when the start carries the person's settings file, else now, after the spawn: the start never waits on it)
          if (keyHelperOff && !data.keeperSid && harness && harness.creds && harness.creds.keyHelper) {
            const acctId = (spawnAccount && spawnAccount.id) || linkedAccountId;
            // the paired machine by the name the person reads (the hosts store's record), never its id
            const hostName = data.hostId ? (() => { try { const h = (hosts && hosts.get(data.hostId)) || {}; return h.name || h.host || null; } catch { return null; } })() : null;
            const said = BILLPICK.helperNotice({ name: session.name || data.name, accountId: acctId, host: hostName, hostId: data.hostId || null, provider: onProvider,
              account: (() => { try { return (typeof accounts?.nameShownOf === 'function' ? accounts.nameShownOf(acctId) : accounts?.get?.(acctId)?.name) || accounts?.providerRecordOf?.(acctId)?.label || acctId; } catch { return acctId; } })() });   // a provider conversation: its record's name, never its pv- id
            // a key this hub already said asks the machine nothing more — the notice channel says a key once per hub run
            if (said && !helperSaidKeys.has(said.key)) try { helperFact().then((on) => {
              if (on === true && serverNotice && serverNotice(said.key, said.text, { level: 1, i18n: { key: said.words, params: said.params } }) > 0) helperSaidKeys.add(said.key);
            }).catch(() => { }); } catch { }   // a notice never ends a registered start (a line comment: suites strip block comments across the file)
          }
          session._spawnModel = data.model || null; // model ladder's floor (plan C) // per-session pool link key (plan C) — the id the session is registered under
          attachedSessions.add(id);
          console.log(`[session] created ${id} mode=${sessionMode} backend=${backend}${data.hostId ? ' host=' + data.hostId : ''}${session._accountId ? ' account=' + session._accountId : ''}${data.resumeId ? ' resume=' + data.resumeId : ''}`);
          global.__vsEvent?.('session-created', `${sessionMode}/${backend}${data.hostId ? '/remote' : ''}${data.resumeId ? '/resume' : ''}`);
          // Unresumable-conversation circuit breaker (2.207.1): a resume that
          // recently died with "No conversation found" has NO transcript on
          // its machine — every retry is a guaranteed ~2s death. Note this is
          // checked at CREATE below via noConvoRef (the refusal must run
          // BEFORE the spawn; see the guard further up).
          // Crash-loop detector (2.207.0, the userN incident: one
          // conversation restarted 4× in 3.5 minutes with zero signal): ≥3
          // creates of the SAME conversation within 10 minutes is a loop —
          // flag it loudly so Diagnostics/opslog show it in real time.
          if (data.resumeId) {
            const rl = (crashLoopRef.map ||= new Map());
            const arr = (rl.get(data.resumeId) || []).filter((t) => Date.now() - t < 600000);
            arr.push(Date.now());
            rl.set(data.resumeId, arr);
            if (rl.size > 200) rl.delete(rl.keys().next().value);
            if (arr.length >= 3) {
              console.warn(`[session] crash-loop suspected: conversation ${data.resumeId} created ${arr.length}× in 10min`);
              global.__vsEvent?.('session-crash-loop', `${arr.length}x`);
            }
          }
          // Remote session: push its groups' context folders to the host now
          // (the 60s timer + prompt-time trigger keep them fresh afterwards);
          // bust the host's discovery cache so the sidebar's remote zone sees
          // the new session on the next poll instead of after the TTL.
          if (session.host) {
            if (integrationOn) scheduleCtxSync?.(session, id); // ctx-folder sync is task-context machinery
            setTimeout(() => { try { hosts?.invalidateDiscovery?.(session.host); } catch {} }, 3000);
          }

          if (!session.host) ensureGitIdentity().catch(() => {});   // lane door-day-one-landing: a local agent's first commit has an identity (once; never over git's own)
          // the record as the start left it (an ordinary paced write: the file is on the disk). A DECLARATION, called above too: the landing hands
          // the same record, before the start, less what only the start gives (its daemon's pipe, its CPU priority, an owed pin's answer)
          function recordOf({ pipe = false } = {}) { return {
            name: session.name,
            nameExplicit: session._nameExplicit || undefined, // lane peer-card-sender: restored by boot-restore
            nameAsk: NAMES.kept(session._nameAsk) || undefined,
            ...(session._ownName ? { ownName: session._ownName } : {}), ...(session._namesGiven ? { namesGiven: session._namesGiven } : {}),   // …and what it is called by itself, where the person's name stands (src/server/called.js)
            form: session.form || undefined,   // row B-1c52: which of the forms of its mode it runs in
            purpose: session._purpose || undefined, // lane door-day-one-landing: a sign-in terminal stays one after a restart
            cwd,
            spawnModel: data.model || null, // plan C model ladder's floor — survives restarts
            cpuNice: session._cpuNice || undefined, // B-460d: the CPU priority this start got — a restored session still says it
            autoResume: data.autoResume !== undefined && data.autoResume !== null ? !!data.autoResume : undefined, // lane auto-resume-bulk: the carried choice survives a restart (boot-restore reads it)
            agentdPipe: pipe ? true : undefined, // R6: daemon-owned pipe session (restore re-opens it, no dtach socket exists)
            host: session.host || null,
            hostName: session.hostName || null,
            keeperSid: session.keeperSid || null,
            dialDeviceId: session._dialDeviceId || null,
            bridgePort: session._bridgePort || null,
            // the device-side VIBESPACE_API back-tunnel port (audit #49): the
            // dial-in handler re-owns it on every re-link — without the record
            // a server restart / re-dial silently killed the agent tools' API
            dialReversePort: session._dialReversePort || null,
            // transport mechanism + fork intent survive restarts (2.219.0
            // audit: a restored agentd session's terminate took the keeper
            // branch = silent no-op, remote claude ran on; a restored fork's
            // new id could never be adopted)
            agentdSession: !!session._agentdSession,
            cwdRecreated: session._cwdRecreated || undefined, // B-7812: agent notice pending
            forkRequested: !!session._forkRequested,
            // AGENT BROWSER (P0 r6): the conversation this session was asked to
            // fork FROM. A claude fork resumes the PARENT's id (`--fork-session`)
            // and a codex fork the parent's thread id; the fork's OWN id arrives
            // later from the harness (init frame / wrapper_meta). Until then this
            // record names a conversation that is NOT this session's, so the
            // binding hook (session-stdout.writeSessionMeta → browser-bindings
            // .bindableIdOf) must not bind the parent to THIS session's browser
            // key — it did, and the parent's next resume landed on the fork's
            // browser (measured, the round-5 finding). Carried forward by every
            // later write's spread; an opencode fork is minted BEFORE the spawn,
            // so its id already differs from this source and binds at once.
            forkSourceId: session._forkSourceId || undefined,   // 主开发 r13787 (1): the LIVE session's source (the one minter answer above), never written whoever mints
            // AGENT BROWSER (P0 r7): the conversation the browser key was
            // DECIDED for — a resume's resumeId (the ladder looked THAT id up,
            // or minted for it). A resume whose harness announces a DIFFERENT
            // id (claude's implicit fork on a locked conversation; a codex/ACP
            // resume that re-mints) is adopted by the consumer, and the record
            // then names an id this key was never decided for — without this
            // statement the choke point bound it, and two conversations
            // shared one browser for ever with no fork flag and no journal
            // line (the round-6 finding). A fork states nothing (its key
            // belongs to the id the harness will announce; `forkSourceId`
            // guards the parent) and a new session states nothing (its first
            // announced id is the one). Spread forward by every later write.
            // …and a key minted beside one in another live session's use (主开发 r15104 (c)) is decided for NO conversation: nothing binds it, at the comeback on it too (r15162).
            browserKeyFor: (browserKeyMod.keyOf(session) && data.resume && data.resumeId && !data.fork) ? (spawnKeyBeside ? require('./server/browser-bindings.js').KEY_FOR_NONE : session._browserWent && session._browserWent[0].waits ? session._browserWent[0].from : String(data.resumeId)) : undefined,   // (…or, where that browser waits for the first word: the one that has it till then, row B-8656)
            // B-f7ab verify r2: a keyless spawn's WITNESS of its pin ladder's pick (+ the group cap) at the start — the late
            // key restores exactly this, never the default the user has by then (browser-key.js; PURE lateDefaultPin)
            browserPinAtStart: (!session._browserKey && spawnPinWitness) ? spawnPinWitness : undefined,
            // the B-f276 remainder, its read r2 (M3 c): a keyed create the held profile registry could not judge — the facts its pin
            // owes to the read (re-owed at a boot that restores this conversation before then; cleared once judged)
            browserPinOwed: session._browserPinOwed || undefined,
            // implicit-fork adoption (2.218.0) is armed by _resumeSpawn and
            // disarmed by _sawFirstId — neither survived a restart, so a
            // restored resume whose claude implicitly forked could never be
            // adopted (B-b87b; the exact 2.219.0 fork-divergence class)
            resumeSpawn: !!session._resumeSpawn,
            sawFirstId: !!session._sawFirstId,
            remotePort: session._remotePort || null, // tools back-tunnel port (boot re-adopt revives it)
            backend: session.backend,
            backendSessionId: session.backendSessionId,
            claudeSessionId: session.claudeSessionId,
            sourceKind: session.sourceKind,
            agentKind: session.agentKind,
            agentRole: session.agentRole,
            agentNickname: session.agentNickname,
            parentThreadId: session.parentThreadId,
            permissionMode: session._permissionMode || null,
            openedMode: session._openedMode || null, modeSaid: session._modeSaid || undefined,
            effort: session._effort || null,
            modelOrigin: session._modelOrigin || null, // B-6b6d: which fact the spawn's model/effort came from — a restart must not turn an honest
            effortOrigin: session._effortOrigin || null, // "this conversation's own value" row into a guess
            valuesNotKnown: session._valuesNotKnown || undefined, // B-fb3d, B-a69b: …or that nobody has read what it runs with (the way back into a running program)
            startedByKey: typeof session._startedByKey === 'boolean' ? session._startedByKey : undefined, // r16359: …and whether a key started it
            argsLeftOut: session._argsLeftOut || undefined, // row B-4492: …or left the instance's mode arguments out
            modelLeft: session._modelLeft || undefined, // rows B-a2bc, B-206b: …or whose word its model was
            savedAtStart: session._savedAtStart || null, // r15096: …kept in the record, so a hub restart in between knows it (boot-restore)
            beforePlan: session._beforePlan || undefined, // row B-4e07: …and what it was in before its plan
            startGave: session._startGave || undefined,   // row B-0848: what the start stated, for the next conversation that begins in this window
            startAs: session._startAs || undefined, nobody: session._nobody || undefined, home: session._home || undefined, fronts: session._fronts || undefined,   // row B-0848: how this window was started, and that it is nobody yet; and the way back from an older conversation it went on with (step two)
            picks: session._picks,   // 主开发 r15027: what the conversation still owes of its stated picks, or that none are owed (a restart of the hub asks again)
            outputStyle: session._outputStyle || null, // 2.369.58: the EFFECTIVE response style survives a server restart (the chip otherwise reported "default" for a session really running one)
            fileCheckpoints: session._fileCheckpointsFacts || null, // B-437e U1: the files switch as this start set it (a hub restart restores it: boot-restore)
            // AGENT BROWSER (P0, §3.2.1): the browser key is how a CONVERSATION
            // keeps one browser across resume/restart. This write is ALSO where
            // the conversation → key binding is recorded (r5): writeSessionMeta
            // hands it to src/server/browser-bindings.js, a store the kill and
            // pty-exit paths never unlink — the meta file itself IS unlinked by
            // them, which is why `browserEnv.priorKeyFor` asks the store first
            // and this file's join only second. Without the record, every
            // resume mints a new key and leaks a browser, which is the defect
            // the ladder exists to prevent. The variant rides along so a log
            // line, a properties row and the tools intro (r5: the Browsing
            // sentence is chosen by this rung) can say which rung this session
            // landed on without re-deriving it.
            browserKey: session._browserKey || undefined, browserKeyOwed: session._browserKeyOwed || undefined,   // (…Owed: row B-d63b)
            browserWent: session._browserWent || undefined,   // (row B-8656: a browser that waits for the first word)
            browserVariant: session._browserVariant || undefined,
            browserProfileId: session._browserProfileId || undefined, // P1 §3.2.5: the pin + its origin survive a restart
            browserPinOrigin: session._browserPinOrigin || undefined,
            browserEnv: session._browserEnv || undefined,        // P2: the ephemeral live view's stream is asked under these after a restart
            browserCap: Number.isInteger(session._browserCap) ? session._browserCap : undefined, // MULTIVIEW D4: the conversation's explicit browser cap (null = the default)
            browserProfileActive: session._browserProfileActive === undefined ? undefined : (session._browserProfileActive === null ? undefined : session._browserProfileActive), // P2 §3.8 ③: the profile the agent LAST USED ('' = the ephemeral one)
            worktree: session._worktree || undefined,       // owner ruling 9: the badge + properties row survive a server restart
            worktreePath: session._worktreePath || undefined, // filled by the init frame (the CLI's own announced cwd)
            modelLocked: session._modelLocked || undefined, // #6: survive server restart (else a resumed lock's badge silently reverts — review-caught)
            lockedModel: session._lockedModel || undefined,
            lockedContext: session._lockedContext || undefined,   // B-6c55: survives a server restart beside the target
            spawnContext: session._spawnContext || undefined,     // B-6c55: what the spawn commanded (a Lock after a restart reads it)
            settingsFileGoverns: session._settingsFileGoverns && session._settingsFileGoverns.length ? session._settingsFileGoverns : undefined,   // B-8dcf item two
            agentToken: session.agentToken || null,
            taskId: session._initialGroupId || null, // group spawned into (meta key kept for back-compat)
            taskIds: session._initialGroupIds && session._initialGroupIds.length ? session._initialGroupIds : undefined, // lane new-session-form: every group, in selection order
            startOwes: session._birthBind || null, begunNot: session._begunNot || undefined, begunId: session._begunId || undefined, unsaid: session._unsaid || undefined, openedThere: session._openedThere || undefined, frontThere: session._frontThere || undefined,   // row B-16eb: what the start still owes its groups, and what is known of whose conversation it shows (boot-restore reads them back; conversation-ops keepStart writes them after) · row B-9a0f
            ticked: session._ticked || undefined, ticksHere: session._ticksHere || undefined,   // row B-604a: …and what a person ticked for its conversation and is not given yet, and for each its window begins (src/server/start-ticks.js keeps both after)
            toolPick: session._toolPick || undefined, // lane new-session-form: the 「可用工具」 pick survives a restart (Session Properties / a resume re-passes it)
            accountId: session._accountId || null, // billing identity (badge restore across server restarts)
            // THE READING'S ROAD IS A FACT OF THE SESSION (lane oat-identity-fix-r3, verify r3 F-R1): HOW it billed, WHICH road
            // its long-lived token rides and its GENERATION survive a restart — boot-restore's sessionFromMeta restores them, so a
            // restored conversation's readings are never guessed to be the login's (src/server/usage-pool-engine.js readingRoad)
            billingHow: session._billingHow || undefined, oatRoad: session._oatRoad || undefined, oatGen: session._oatGen || undefined,
            poolMark: session._poolMark || undefined,   // B-4373 unit B: the mark's MIRROR (its one home: src/server/pool-marks.js)
            heldPoolMember: session._heldPoolMember || undefined, // the member a non-hot pool process holds — survives a server restart with the process it describes
            poolFallback: session._poolFallback || undefined, // B-d578 F2: the record of a move onto the pool's fallback provider (the engine stamps it on the resumed conversation)
            poolFallbackDwell: session._poolFallbackDwell || undefined, // B-d578 F3a: the dwell after a move back (the engine stamps it)
            poolPin: session._poolPin || undefined, // THE CONVERSATION'S PIN (2026-09-28) — survives a server restart (boot-restore's three sites read it back)
            authAtSpawn: session._authAtSpawn || null,
            createdAt: session.createdAt,
            webuiSessionId: id,
            mode: sessionMode,
            // r4099 / r4145 (4): a key handed past the kept reconcile's bound is NOT KEPT — in no record (no binding: the conversation's place
            // stays empty), and its environment pairs go with it (a restart restores no half of that browser)
            ...(spawnKeyNotKept ? { browserKey: undefined, browserKeyFor: undefined, browserEnv: undefined } : {}),
          }; }
          writeSessionMeta(sockName, recordOf({ pipe: !!r6Handle }));

          // Capture claudeSessionId from lock file for new (non-resume) Claude sessions.
          // LOCAL sessions only (2.156.2, trace finding): a REMOTE session's
          // claude runs on the host — scanning the LOCAL lock dir here could
          // FALSE-MATCH a same-cwd local session and adopt the WRONG id.
          // Remote sessions get their id from the stream parser's first-capture
          // (2.156.1), which every stream-json line feeds.
          // A TERMINAL-MODE FORK too (2026-09-25): its row is seeded with the
          // PARENT's id and terminal mode has no stream parser to adopt the
          // fork's own — the one predicate lives in src/claude-lock-capture.js
          // (re-asked on every attempt: a stream parser that won the race ends
          // the chain, so a seeded fork can never make its parent adopt the
          // fork's lock).
          STANDING.current().rings(id, session);   // row B-0848: (one that is nobody from its start on is asked by the standing's own chain, and `lockCaptureWanted` says no)
          if (lockCaptureWanted(session)) {
            const { SESSIONS_DIR } = require('./session-store');
            // THE WITNESS IS THE PID (src/claude-lock-capture.js): a lock is
            // this session's iff its pid is alive and descends from THIS
            // session's wrapper (the sidecar names the wrapper's pid) — never
            // the first same-cwd lock by clock, which swapped the ids of two
            // sessions created together. Armed until adopted / exited / no
            // longer wanted (no attempt cap: a slow fork's CLI once outlived
            // the old ~17 s window and kept its parent's id for life).
            armLockCapture({
              id, session, activeSessions,
              attempt: () => captureLockId({ session, id, activeSessions, sessionsDir: SESSIONS_DIR, sidecarPath: metaFileW, readPpid }),
              // A FORK IS PROVEN BEFORE THE CHILD WRITES (B-8b7b): a pending
              // fork whose own CLI holds its PARENT's id resumed the parent — a
              // second writer on its transcript. Its CLI is killed (SIGKILL: no
              // turn, no flush) with the session, and the creator told by name.
              proof: () => captureForkProof({ session, sessionsDir: SESSIONS_DIR, sidecarPath: metaFileW, readPpid }),
              onResumedParent: (lock) => {
                const parent = session.claudeSessionId;
                console.error(`[session] ${id}: fork-resumed-parent — the fork's CLI (pid ${lock.pid}) holds its parent ${parent}; killed before its first turn`);
                session._exitAsked = { by: 'fork-resumed-parent', at: Date.now() };
                try { process.kill(Number(lock.pid), 'SIGKILL'); } catch { }
                try { session.pty?.kill(); } catch { }
                try { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, code: 'fork-resumed-parent', message: `Fork stopped: "${session.name || id}" resumed its original (${parent}) instead of forking, so it was ended before its first turn — the original is untouched.` })); } catch { }
              },
              onAdopt: (lockId) => {
                const adopted = adoptCapturedId(session, lockId);
                // MERGE into the existing meta (spread base) — a hardcoded
                // field list here silently dropped later-added keys
                // (agentToken, taskId, accountId) on id capture.
                // Spread the base ONLY when the on-disk meta is ours — a
                // foreign meta (sockName collision) would graft another
                // session's name/cwd/account onto this record, which is
                // exactly how the identity crossing was produced.
                const base = readSessionMeta(sockName) || {};
                const own = !base.webuiSessionId || base.webuiSessionId === id;
                if (!own) console.error(`[session] refusing to inherit foreign meta ${sockName} (owner ${base.webuiSessionId}, me ${id})`);
                writeSessionMeta(sockName, {
                  ...(own ? base : {}),
                  webuiSessionId: id,
                  ...adopted,
                }, { durable: true });
                broadcastActiveSessions();
              },
            });
          }
          require('./server/window-standing.js').current().follows(id, session);   // row B-9a0f: a Codex terminal opened on a conversation (here, or on a paired machine whose agent can tell): from here on its program's locks say which one is in front (one with no id yet: as it has its first, below)
          OPS.askedThere.arm(id, session);   // row B-8656: a Claude terminal on a paired machine: that machine is asked which conversation its program runs (src/server/claude-there.js; a no for any other)

          // B-7e2d (主开发 r11456): A LOCAL TERMINAL codex conversation learns its thread BY ITS OWN PROCESS — the rollout its CLI (a
          // descendant of this conversation's wrapper, proven by number AND start) holds open — never by its folder or its clock, and
          // with no end while it lives without an id: codex writes its rollout at the FIRST PROMPT, however late (tonight's 26 minutes).
          // CHAT MODE never guesses: its stream names its thread (codex-events). The folder-and-time picker stays only where no witness
          // can be read — a remote host (it reads only THIS machine's rollouts) and a machine with no process file system.
          const adoptCodexThread = (threadId, matched) => {
              // B-7e2d F4 (主开发 r11503): ONE THREAD, ONE CONVERSATION — refused, said by ids, when another live conversation holds it
              const holder = threadId ? [...activeSessions].find(([oid, os]) => oid !== id && !!os && (os.backendSessionId === threadId || os.claudeSessionId === threadId)) : null;
              if (holder) { console.log(`[session] ${id}: codex thread ${threadId} is already conversation ${holder[0]}'s — not adopted`); return false; }
              const m = matched || {};
              require('./server/window-standing.js').current().firstId(id, session, threadId);   // row B-9a0f (r19078): what this terminal was left out of by its window's name, its conversation is left out of too, before it answers to that id anywhere
              session._captureReservedThreadId = threadId || null;
              session.backendSessionId = threadId || session.backendSessionId;
              session.claudeSessionId = null;
              require('./server/sent-record.js').adoptFor(session);   // B-9a2e part 2: an id report — a send made before the thread was matched follows it
              if (m.name) CALLED.own(session, m.name);
              if (m.cwd) session.cwd = m.cwd;
              if (m.sourceKind) session.sourceKind = m.sourceKind;
              if (m.agentKind) session.agentKind = m.agentKind;
              if (m.agentRole != null) session.agentRole = m.agentRole || '';
              if (m.agentNickname != null) session.agentNickname = m.agentNickname || '';
              if (m.parentThreadId !== undefined) session.parentThreadId = m.parentThreadId || null;

              writeSessionMeta(sockName, {
                ...(readSessionMeta(sockName) || {}), // preserve keys not re-listed (agentToken/taskId/accountId)
                ...CALLED.facts(session),
                cwd: session.cwd,
                backend: session.backend,
                backendSessionId: session.backendSessionId,
                claudeSessionId: session.claudeSessionId,
                sourceKind: session.sourceKind,
                agentKind: session.agentKind,
                agentRole: session.agentRole,
                agentNickname: session.agentNickname,
                parentThreadId: session.parentThreadId,
                forkedFrom: session.forkedFrom || null,
                copiedFrom: session.copiedFrom || null,   // row B-98ea unit 3 M3 (src/copied-from.js)
                permissionMode: session._permissionMode || null,
                openedMode: session._openedMode || null,
                modeSaid: session._modeSaid || undefined,
                effort: session._effort || null,
                modelOrigin: session._modelOrigin || null,
                effortOrigin: session._effortOrigin || null,
                valuesNotKnown: session._valuesNotKnown || undefined,
                argsLeftOut: session._argsLeftOut || undefined,
                modelLeft: session._modelLeft || undefined,
                startedByKey: typeof session._startedByKey === 'boolean' ? session._startedByKey : undefined,
                savedAtStart: session._savedAtStart || null, beforePlan: session._beforePlan || undefined,
                outputStyle: session._outputStyle || null,
                fileCheckpoints: session._fileCheckpointsFacts || null,
                createdAt: session.createdAt,
                webuiSessionId: id,
                mode: sessionMode,
              }, { durable: true, whole: true });   // r3141: a whole record from the live conversation (restates a torn one)
              delete session._codexThreadBaseline;
              delete session._captureReservedThreadId;
              delete session._codexPicking;
              require('./server/window-standing.js').current().follows(id, session);   // row B-9a0f, step two
              broadcastActiveSessions();
              return true;
          };
          const codexStore = typeof SP.threadBaseline === 'function' ? require('./codex-session-store') : null;
          const codexRoad = codexStore ? codexStore.captureRoadOf({ mode: sessionMode, host: session.host, backendSessionId: session.backendSessionId }) : null;   // the ONE decision (the restore asks it too)
          // the folder-and-time picker: the road where no witness can be read (another machine, no process file system) — and, M1 (主开发
          // r11625), of a conversation whose own sidecar records NO birth (the witness can never come)
          const startCodexPicker = () => {
            session._codexPicking = true;   // the refusal says «not matched yet» while it runs (codex-session-store codexIdWhy)
            const tryCapture = (attempts) => {
              if (!activeSessions.has(id)) return;
              if (session.backendSessionId) { delete session._codexPicking; return; }   // B-7e2d (r14710 (3)): its device's own answer came first — the picker stops, never a guess over it
              if (attempts <= 0) { delete session._codexPicking; if (!session.backendSessionId) session._codexCaptureEnded = true; return; }   // its true way out, said

              const matched = pickCodexThreadCandidate({
                activeSessions,
                webuiSessionId: id,
                cwd: session.cwd,
                createdAt: session.createdAt,
                baselineThreadIds: session._codexThreadBaseline,
                pathLib: path,
              });

              if (matched) {   // S1 (主开发 r11628): ONE THREAD, ONE CONVERSATION AT THE PICK — while a local conversation waits for its witness, adopted only on a holders walk that began after the pick
                const tid = matched.backendSessionId || matched.sessionId || null;
                codexStore.pickStands(activeSessions, id, tid).then((ok) => {
                  if (session.backendSessionId) { delete session._codexPicking; return; }   // B-7e2d (r14722): an id set while the pick waited (its device's own answer) ends the pick — as the restore's picker looks again
                  let adopted = false;
                  try { adopted = ok && activeSessions.has(id) && adoptCodexThread(tid, matched) === true; } catch { adopted = false; }   // r11740 F2: a throw in the adoption is a no — the next try comes
                  if (adopted) return;   // S5 (主开发 r11625): a refused adoption keeps trying
                  setTimeout(() => tryCapture(attempts - 1), 1500);
                });
                return;
              }

              setTimeout(() => tryCapture(attempts - 1), 1500);
            };
            setTimeout(() => tryCapture(40), 1500);
          };
          if (codexRoad === 'witness') {
            codexStore.armCodexWitness({ id, session, activeSessions, wrapperOf: () => require('./server/wrapper-files.js').readSidecarFacts(BUFFERS_DIR, id, null).then(codexStore.sidecarBirthOf),   // this create's own sidecar (no resolver walk), off the loop
              onAdopt: (threadId) => adoptCodexThread(threadId, codexStore.keptThreadEntryOf(threadId)), onNoBirth: startCodexPicker, announce: broadcastActiveSessions, watch: require('./watch-door.js').watch, tells: () => require('./server/terminal-says.js').hasTold(session) });   // (the last two: row B-9a0f)
          } else if (codexRoad === 'picker' && session._agentdSession && hosts && typeof hosts.connectedDevice === 'function') {
            // B-7e2d (主开发 r14696): a terminal conversation on a PAIRED MACHINE — its own device answers its thread (the op
            // codex-own-thread, asked by this conversation's id alone; the device judges the terminal it opened under that id). An agent
            // without the op, or a machine with no process file system: the picker, as the release does
            codexStore.armCodexWitness({ id, session, activeSessions, wrapperOf: () => null,
              ownAsync: codexStore.deviceOwnThreadAsk({ deviceOf: () => hosts.connectedDevice(session.host), sid: id, opening: () => OPS.openedSince(id, session) }),
              onAdopt: (threadId) => adoptCodexThread(threadId, codexStore.keptThreadEntryOf(threadId)), onNoBirth: startCodexPicker, announce: broadcastActiveSessions });
          } else if (codexRoad === 'picker') startCodexPicker();

          // Read childPid from wrapper metadata after it has time to spawn
          setTimeout(() => refreshWebuiPids(), 3000);

          ws.send(JSON.stringify({
            type: 'created', sessionId: id, name: session.name, cwd, mode: sessionMode, ...(third ? { form: session.form } : {}), ...(data._formLeft === true ? { formLeft: true } : {}), reqId: data.reqId || undefined,
            ...(data._folder && require('./server/folder-door.js').leftOut(data._folder.v) ? { folderWithout: true, folderBrings: require('./server/folder-door.js').installed().saidOf(id) } : {}), ...(data._folder && data._folder.v.unread ? { folderUnread: true } : {}), ...(require('./resume-line.js').asksCommands(session._openedMode) ? { asksEach: true } : {}),   // row B-d4c0: it runs without what its folder brings · what a folder of another machine brings could not be read
            ...(led ? { leads: led.ok ? data.leads : null } : {}),   // row B-5418: which team it leads; null: it runs and leads none, and the page says so
            ...(nameFilled ? { nameFilled } : {}),   // row B-eccc: a conversation that a typed flag brought back is not named after the folder the form sent for a blank name
            ...(sessionMode === 'chat' ? { shownWord: true } : {}),   // C2 (stage C): this hub reads the page's view-shown frames
            // POST-FACTO billing truth (B-f531): what the spawn ACTUALLY
            // resolved to — the client persists/labels from this, never from
            // the requested intent (the badge-vs-reality split class)
            billing: {
              accountId: session._accountId || null,
              how: session._billingHow || null,
              name: session._accountId ? (() => { try { return accounts?.get?.(session._accountId)?.name || null; } catch { return null; } })() : null,
              // B-4373 unit B: a conversation of a member-bound pool names its pool beside the member (accountId above) — and a NEW start the
              // pick's basis, its room, the age of the reading it rests on and when a limit lifts (the line after the create says them)
              ...(session._poolMark ? { pool: { id: session._poolMark.pool, name: (() => { try { return accounts?.get?.(session._poolMark.pool)?.name || null; } catch { return null; } })() },
                ...(spawnAccount && spawnAccount.pool && spawnAccount.pool.pick ? { pick: { basis: spawnAccount.pool.pick.basis, pct: spawnAccount.pool.pick.pct, readAt: spawnAccount.pool.pick.readAt, liftsAt: spawnAccount.pool.pick.liftsAt, group: spawnAccount.pool.pick.group || null } } : {}) } : {}),
              ...(() => { try { const pf = markProofStartBind?.(session, { startProofId: data._startProofId || null, sent: !!data.initialPrompt }); return pf ? { proof: pf } : {}; } catch { return {}; } })(),   // 主开发 r7397 (3): a new conversation placed as a reset mark's proof — said on the page
              ...require('./accounts.js').hubChoseSaid(spawnAccount, session._poolPin),   // B-b189: the account this start chose because the pool could not say who pays
            },
            // The CREATOR never gets an 'attached' payload, so the live style /
            // auto-resume state must ride here or the resumed window shows
            // "default" forever (2.368.4, owner-caught on the resume it was
            // built for). Always present (null = CLI default) so the client's
            // carries-the-key guard fires.
            outputStyle: session._outputStyle || null,
            ...(sessionMode === 'chat' ? require('./server/draft-pictures.js').attachOf(id) : {}),   // row B-1e68: draftPictures, the pictures that went on into this run's box with the words (goesOn above): the page that began it hears of them here alone
            ...(kept === null ? {} : { accountKept: kept }),   // row B-a2bc: the account the conversation is saved with now: the one this press named, which the run is on, or one picked since the press; '' = the run is on another one, and nobody saves it
            backInRun: !!(data._wentInto && data.endHeld),   // a person's yes was about another run of this conversation (its terminal, or a chat's; ended first, or over by then), and this start then went into the chat's run that still stood: the window says so, with how to end it
            permissionNotKnown: require('./resume-continuity').modeNotRead(session),   // B-a69b: it went into a run whose mode nobody has read: the strip says so, never «Default» (always present: a yes or a no)
            // …and so must the effort this spawn RESOLVED to (B-6b6d). The
            // creator's chip used to show the value the CLIENT sent, which on a
            // resume is now deliberately nothing — the server is the only party
            // that read the conversation's own last turn. `spawnOrigin` names
            // WHICH fact it is, for the same reason Session Properties needs it.
            effort: session._effort || null,
            spawnModel: session._spawnModel || null,
            spawnOrigin: { model: session._modelOrigin || null, effort: session._effortOrigin || null },
            // (lane lg-providers, r5749) the verdict SENT no effort: the creator's chip never falls back to the value it asked, and the
            // value not sent is named — the creator mends the conversation's saved pair
            ...(data._effortJudged && !session._effort ? { effortSent: '', ...(data._effortSaid ? { effortDropped: data._effortSaid.v.was } : {}) } : {}),
            // Same reason (2.368.4): the CREATOR is the window that has to
            // draw the worktree badge, and it never receives an 'attached'.
            // Always present so the client's carries-the-key guard fires.
            worktree: !!session._worktree,
            worktreePath: session._worktreePath || null,
            fileCheckpoints: session._fileCheckpoints === true,   // B-437e U1 (r5839 (1)): the creator's window learns its files fact
            toolPick: OLDER.ownPick(session._toolPick), // lane new-session-form: the creator latches it as the conversation's own pick (its resume carry)
            ...(data._branch ? { branch: { mode: data._branch.runs, from: data._branch.from, keeps: data._branch.keeps, ...(data._branch.over ? { over: true } : {}), ...((/^(kept|asks)$/.test(data._branch.from) || data._branch.keeps) && neverTold(session) ? { unkept: true } : {}), ...(data._forkPays ? { account: require('./server/fork-start.js').paidBy(data._forkPays, (session._poolMark && session._poolMark.pool) || session._accountId, accounts, session.host) } : {}) } } : {}),   // row B-a545: a terminal's fork has no dialog: its window says what it started in, and where that cannot be saved with it, and who pays it (row B-22bb)
            autoResume: autoResume?.statusFor?.(id) || null,
            // A freshly spawned/resumed wrapper always starts with an EMPTY
            // input queue — stated explicitly (not omitted) so the creator's
            // carries-the-key guard clears any strip a recycled window kept.
            queue: [],
            // …but it is NOT a FACT (2026-09-09): the app-server's queue
            // belongs to the THREAD, so a RESUMED thread hands the new wrapper
            // items it never filled (measured: `queue_changed n=25` two
            // seconds after boot). The `[]` above is the placeholder that
            // clears a recycled window's strip; the FACT is the wrapper's own
            // forced baseline publication, seconds later. Saying so keeps the
            // client from ever showing a row nobody can act on.
            queueKnown: false,
            // The wrapper has not written its sidecar yet, so we do not KNOW
            // whether it publishes a queue: say false and let its own baseline
            // `queue_changed` (published at boot, seconds later) turn the
            // controls on. Guessing 'true' here is the skew bug in miniature —
            // and nothing can be queued before the first turn anyway.
            queueSupported: false,
            // …and NOTHING is known about its verbs yet — `null`, never `[]`
            // (an empty list is a real answer the client would intersect with,
            // leaving a session with no controls at all).
            queueVerbs: null,
            // NO `turnState` here either, for the same reason and one more: a
            // just-spawned CLI has not run a turn yet, so it has said nothing
            // about turn state. null/absent = "not told yet"; the client keeps
            // the derived path until the first `turn-state` push arrives — the
            // same tri-state honesty as responseStyleLive below.
            // NO `responseStyleLive` here, deliberately: the sidecar that
            // adverts it is written seconds later, and the client's third
            // state (undefined = "not told yet") is the honest one — it TRIES
            // the live verb and a refusal flips it to false with the restart
            // row in the same menu (2.369.58). Guessing either way is the
            // capability-skew bug in miniature.
            ...(ws._headless === true ? {} : startWarning(session, ws)),   // 2.271.0 T1-2: sweep-skipped-under-lag double-write risk · a start with no page: the first window opened on it is told (row B-0577)
            // A sweep is DESTRUCTIVE by design (it SIGTERMs another claude that
            // held this transcript). Never do that silently — 2.276.0.
            swept: session._resumeSwept || undefined,
          }));
          broadcastActiveSessions();
    } while (0);
  }
  // the resume-in-flight hold is released however the create ends (created, refused, thrown)
  return Object.assign(async function handleCreate(ws, data, attachedSessions) {
    try { require('./server/loop-counts.js').inc(data && (data.resumeId || data.resume) ? 'resumes' : 'creates'); } catch { }   // loop-day-report M5
    const held = { release: null, unstarted: null, takeBack: null, linkBack: null, askedAt: Date.now() };   // askedAt: when this start was asked (session._startAskedAt, row B-34bd)
    if (data && typeof data === 'object') { data._contextRefused = null; data._effortSaid = null; data._effortJudged = null; data._anew = null; }   // the hub's own fields (B-6c55's block, the effort verdict, row B-853f's write them): a client's create frame never sets them
    // (what a ladder laid goes in the loop's next turn: a step that threw is told to the person by the caller, src/ws-handler.js, a moment behind this)
    try { return await createBody(ws, data, attachedSessions, held); } finally { try { held.release?.(); } catch { } try { held.unstarted?.(); } catch { } try { held.linkBack?.(); } catch { } if (held.takeBack) setImmediate((back) => { Promise.resolve().then(back).catch(() => { }); }, held.takeBack); try { if (data && data._startProofId) markProofStartBind?.(null, { startProofId: data._startProofId, end: true }); } catch { } }   // 主开发 r8899 (3): a reservation this create made and never bound is dropped
  }, { onClientConnected });
}

// THE MACHINE's COMMAND-SANDBOX FACT for a create (lane lg-providers, 主开发 r5751 / r6246 (B)) — read, never awaited: this hub's own
// (machine-probes' peek: the kept fact, else null while the check runs — it starts it), or a paired machine's (the answer its link
// holds: DeviceManager.sandboxFactNow). A machine with no device agent linked (reached by ssh alone, or its link down) and one whose
// agent is too old cannot be checked: said so (r6325 (2b)); no answer yet = null. Line comments ON PURPOSE: a block
// comment's close here would pair with a slash-star a line comment above may hold, for the suites' comment strippers (test-fork-flag).
function sandboxFactNow(hosts, hostId) {
  try {
    if (!hostId) return require('./machine-probes').nestedProcPeek();
    const dm = hosts && typeof hosts.connectedDevice === 'function' ? hosts.connectedDevice(hostId) : null;
    if (!dm) return { state: 'no-check', why: 'no device agent is linked to this machine, so its check cannot be asked', at: null };
    const f = typeof dm.sandboxFactNow === 'function' ? dm.sandboxFactNow() : null;
    return f && typeof f.state === 'string' ? { state: f.state, why: String(f.why || '').slice(0, 200), at: Number(f.at) || null } : null;
  } catch { return null; }
}

// B-4373 slice 1a (主开发 r10995): A RESUME IN FLIGHT holds its conversation against a move — the judge asks this AFTER its 'moving' row is
// durable (a resume that starts later reads that row at the account seam and is refused by name), so no resume and no move overlap
let liveInFlight = null; const forksInFlight = new Map();   // (a branch on its way holds the conversation that it is made of: row B-333c)
/** …on whichever machine: a deletion asks (src/server/conversation-delete-wiring.js) */
function resumeAnywhere(backend, id) { return [...forksInFlight.values()].includes(`${backend}|${id}`) || (!!liveInFlight && [...liveInFlight.keys()].some((k) => k.startsWith(`${backend}|`) && k.endsWith(`|${id}`))); }
function resumeInFlight(backend, id, hostId = '') { return !!liveInFlight && liveInFlight.has(`${backend}|${hostId || ''}|${id}`); }
/** WHAT THE CONVERSATION A START RESUMES OR FORKS WAS OPENED WITH (r16227 (4), src/resume-line.js openedAs): its live session's fact (a fork's source may run), else its kept
 *  record's (it stands until the resumed one ended a turn well); null = not known */
async function openedModeOf({ backend, id, activeSessions }) {
  for (const s of activeSessions.values()) if (s && (s.backend || 'claude') === backend && addressableId(s) === id) return s._openedMode || null;
  try { const k = await require('./server/boot-restore.js').keptRecordOf(`${backend}:${id}`); return (k && k.meta && k.meta.openedMode) || null; } catch { return null; }
}
// 主开发 r13426 / r13429 (lane lg-providers): WHO MINTS THIS REQUEST's FORK, as the hub reads it — forkMinterOf over this hub's caps
// row, the mode as the create reads it (chat, else terminal) and the request's machine; the store's mint only where the harness's
// descriptor states the function. Reads the caps rows and the harness registry: 'adapter' | 'store' | null
function forkMinterHere(data, backend) {
  // 主开发 r13536: ON THE HUB A STORE's FORK IS THE STORE's — a row that says the store mints, a conversation on this machine and the
  // descriptor's function mint WHETHER OR NOT the serve's lazy probe has verified the cap in this hub's life (a hub just restarted has
  // not, while a page open before the restart still offers Fork); the mint answers for itself — a failed mint is refused by the
  // store's own words, never a resume. The page stays on its copy of the caps (it offers nothing it was not told)
  const who = forkMinterOfSession(backend, data && data.mode === 'chat' ? 'chat' : 'terminal', !(data && data.hostId));   // 主开发 r13787: the ONE answer (src/backend-caps.js), the store's lift in it
  if (who !== 'store') return who;
  let store = null; try { store = harnessOf(backend).store; } catch { store = null; }
  return store && typeof store.forkSession === 'function' ? 'store' : null;
}
// WHICH OTHER MACHINE HOLDS A CONVERSATION THAT A PAGE NAMES WITHOUT ONE (2.218.0; an ended conversation's row names none: src/lib/sidebar.js) → {owners: the machines that do, by the transcripts kept here and by the
// index: one = that one, none = it is here, or nobody knows, more = nobody can tell which, refused: the refusal, or null, unsure: it is not here, and which machine it is on is not known for sure}. The create goes there, and the Fork dialog is told so before it (row B-22bb: judged as a
// conversation of this machine, its fork was offered on an account that it would not start on).
// Row B-04b2 (lane hub-loop-stalls): asked OFF THE LOOP, one file after another (it walked every project folder of this machine in one step: a call each); the folder it was started in first (`cwd`),
// where it nearly always is. A disk that has not said it within `waitMs` ⇒ refused by name: started here by a guess, it would be a second conversation
async function homeOf(resumeId, { harness, hosts, cwd = '', waitMs = 30e3 }) {
  const slow = () => ({ owners: [], unsure: true, refused: { code: 'home-wait', message: HOME_WAIT, i18n: { key: HOME_WAIT } } });
  let t = null; const late = new Promise((r) => { t = setTimeout(() => r(slow()), waitMs); });
  try { return await Promise.race([homeNow(resumeId, { harness, hosts, cwd }), late]); } finally { clearTimeout(t); }
}
const HOME_WAIT = i18nKey('Not started: the disk did not say in time which machine this conversation is on. Open it again in a moment.');
async function homeNow(resumeId, { harness, hosts, cwd }) {
  const fsp = require('fs').promises, path = require('path'), SP = (harness && harness.spawn) || {}, owners = [];
  if (!resumeId || typeof SP.isLocalConversation !== 'function' || !hosts || !/^[\w-]+$/.test(resumeId)) return { owners, refused: null, unsure: false };   // (an agent whose descriptor does not say what is here: judged as here)
  try {
    const local = !!(await SP.isLocalConversation(resumeId, { cwd })); // the descriptor's answer (claude: ~/.claude/projects/<project>/<id>.jsonl)
    if (local) return { owners, refused: null, unsure: false };
    // the B-f276 remainder's cure (主开发 23:20Z, its audit H4): while hosts.json is HELD no paired machine can be named — the
    // conversation is not on this machine, so it is NOT resumed here (the cache scan's get threw into a bare catch and the
    // resume ran locally: «No conversation found», or a second conversation forked on this machine); refused by name
    if (hosts.held && hosts.held()) return { owners, unsure: true, refused: { code: 'hosts-unread', message: `This conversation is not on this machine (a paired machine may hold it), and ${hosts.unreadWords()}`, i18n: { key: i18nKey('VibeSpace cannot read its paired machines right now — nothing was started. Open it again in a few minutes (it reads them again by itself).') } } };
    const cacheRoot = path.join(__dirname, '..', 'data', 'remote-jsonl');
    const cacheRel = harness.store.remoteFind(resumeId).cacheRel; // where hosts.fetchTranscript caches this harness's transcript
    try {
      for (const hd of await fsp.readdir(cacheRoot)) {
        try { if (hosts.get(hd)) { const f = path.join(cacheRoot, hd, cacheRel); await fsp.access(f).catch(() => fsp.access(require('./copy-pack.js').packedName(f))); owners.push(hd); } } catch { }   // (a folder left of a machine that was removed: hosts.get throws for it, and the others are read on)
      }
    } catch { }
    // conversation-location INDEX (R3 tail, 2.297.0): the
    // cache scan only knows conversations whose transcript was
    // already pulled once — the index also knows DISCOVERY-listed
    // ones. When both sources answer they must AGREE (disagreement
    // = ambiguous ⇒ refuse to infer, exactly like owners.length>1).
    const idxOwner = hosts.conversationOwner?.(resumeId) || null;
    if (idxOwner && !owners.length) owners.push(idxOwner);
    else if (idxOwner && owners.length === 1 && owners[0] !== idxOwner) owners.push(idxOwner); // force ambiguity
  } catch { return { owners: [], refused: null, unsure: true }; }
  return { owners, refused: null, unsure: owners.length !== 1 };
}
// 主开发 r13382 / r13395 / r13426 / r13429 (lane lg-providers): THE REFUSAL OF A FORK NOTHING MINTS, under the one code fork-not-here,
// the harness by its own label (its descriptor's), the machine by its name: a store's fork asked for a conversation on a paired
// machine; a terminal whose spawn cannot fork (the vendor's resume of the id); a harness that states no fork. Reads the caps rows and
// the harness registry. Answers {code, message, i18n: {key, params}} for a request that carries the flag and that nothing mints,
// else null. (Line comments, never a block: a block's close would pair with any slash-star a line comment above holds, for every
// suite that strips blocks before lines.)
function forkRefusalOf(data, backend, machine = null) {
  if (!data || !data.fork || forkMinterHere(data, backend)) return null;
  let h = null; try { h = harnessOf(backend); } catch { h = null; }
  const agent = (h && h.label) || String(backend || ''), caps = capsOf(backend), mode = data.mode === 'chat' ? 'chat' : 'terminal';
  const said = (key, params) => ({ code: 'fork-not-here', message: key.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)), i18n: { key, params } });
  if (caps.forkBy === 'store' && data.hostId) return said(i18nKey('This {agent} conversation on {machine} cannot be forked here — its fork would have to be made on that machine.'), { agent, machine: machine || String(data.hostId) });
  if (caps.fork && mode !== 'chat' && caps.forkTerminal === false) return said(i18nKey('This {agent} conversation in terminal mode cannot be forked here.'), { agent });
  return said(i18nKey('This {agent} conversation cannot be forked here.'), { agent });
}

module.exports = { createWsCreateHandler, pressedBy, resumePoolPin, sandboxFactNow, resumeInFlight, resumeAnywhere, homeOf, forkRefusalOf, forkMinterHere, openedModeOf };
