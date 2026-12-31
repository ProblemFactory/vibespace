/**
 * THE SSH SPAWN LADDER (decoupling wave 2b, lane dc-seams-server, 2026-10-05) — one member of the
 * spawn-ladder registry (src/spawn/index.js `spawnFor(host)`; docs/design-cs-unification.md
 * "Remaining 2"). A host record that names no `transport` (ssh hosts predate the field):
 * the agent tools + reverse tunnel (remoteAgentSetup), the account key over ssh stdin
 * (remoteAccountEnv), the `ssh -t … dtach` terminal line and the chat pipe (agentd over
 * `ssh … --stdio`, the keeper as the provisioning fallback).
 * MOVED VERBATIM out of src/ws-create.js's createBody (the lines below keep their indentation there,
 * so `git diff --color-moved` / `git blame -C` show a move): the closures it captured arrive as the
 * ladder context `c` (ws-create `ladderCtx`), the four spawn-line `let`s it assigned are its answer.
 * A ladder ANSWERS {spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd} for ws-create's shared dtach /
 * pipe spawn tail, or undefined once it has answered the socket itself (the old `return;` that
 * ended the create — ws-create returns on it). No `break;` crosses the seam (a stray one would be a
 * SyntaxError here, not a silent change of the do{}while(0) exit).
 */
const { REMOTE_PRELUDE, AGENT_STDIO, nodeFinder, buildRemoteExec, buildRemoteShellPrelude, acctFolderAssign, keeperRunTail } = require('../remote-shell');
const { sweepWriters, sweepBlock } = require('../writer-sweep');   // B-0bd4 U1: sweepBlock — a resume beside an unproven writer is refused by name
const { askFirst, actGoes, agentWay } = require('../server/hub-act-ask.js'), { SAYS } = require('../hub-act-policy.js'); // row B-0577: what the hub does on that machine by itself asks the machine's own list first
const { refusedByName } = require('../device-acts.js');   // PURE
const { strangerRefusal } = require('../resume-line.js');   // PURE (row B-de11): an automation's own start ends nobody
const { locksOf, hasWriterSweep, heldRefusal } = require('../resume-store'); // B-fb3d: where a harness's own locks name a conversation (a held terminal's look), and whether it declares a sweep
const SPRI = require('../server/spawn-priority.js'); // B-460d's remainder (its ssh half): the ONE start verdict, fed by the machine's own answer
const { startsAnew, priorityArgv, withPriority, splitExtraArgs, sshChatRoad, heldLoginCard, asksRun, paysThere, runVerdict, terminalStands, endAskedOf, endUnheard, lookUnheard, sweptByThen, sweepUnrun, toolsUnlaid, warnStart, startedBy, pressed, lookBroke, endWaitOf } = require('./line.js'); // …and the ONE composer (PURE): the line from the hub's own constants; the chat's ONE road verdict (r12036 (S1))

// B-3972 unit (ii-c) (主开发 r11806 (B), r11876): THE THREE STARTS RIDE THE ONE BUILDER (src/remote-command.js). The terminal's line and
// the chat keeper road's line are each a FIXED script run by sh, holding only the hub's own session id and its own priority prefix (from
// the hub's list) — NOTHING a person typed; the inner (the folder, the name, the arguments, the first prompt, the stored ids, the
// prelude) rides as ONE encoded argument, decoded by that machine's sh, so no login shell (fish, csh) reads a byte of it. The bound is
// read on the BUILT command, as it leaves: a start past it is refused BY NAME — the start's own failure card, naming the ONE largest
// piece a person typed — and nothing is sent first (the line is composed with the pieces a landed ship makes BEFORE anything ships),
// so a refused start leaves nothing on either machine.
const RC = require('../remote-command');
const IDENT = require('../account-identity.js');   // PURE (row B-87fd unit 2): the ONE «same account?» comparison
const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
const TERMINAL_SCRIPT = (id, pri) => `${RC.decodeArg('i', 1)}; exec dtach -A /tmp/vs-${id} -r winch ${priorityArgv(pri).map((x) => x + ' ').join('')}sh -lc "$i"`;
const KEEPER_SCRIPT = `${RC.decodeArg('i', 1)}; exec sh -c "$i"`;   // non-login, as sshd's own run of the login shell is today
// r11890 M1: under plain sh (dash) nvm.sh does nothing — the keeper road with integration OFF starts the keeper by «node» after THE ONE node
// finder (src/remote-shell.js, its one composition), as the integration-on prelude always did
const KEEPER_PRELUDE = buildRemoteShellPrelude({ withNodeFinder: true });
const START_TOO_LONG = i18nKey('This conversation was not started on {machine}: {piece} has {chars} characters, and its first {fit} fit in one start to that machine. Nothing was started.');
const START_TOO_LONG_WHOLE = i18nKey('This conversation was not started on {machine}: the start is too long to send to that machine in one go. Nothing was started.');
const TYPED_PIECES = [['extraArgs', i18nKey('the extra arguments')], ['initialPrompt', i18nKey('the first prompt')], ['cwd', i18nKey('the folder')], ['sessionName', i18nKey('the conversation’s name')]];
/** THE START's OWN FAILURE CARD for a built command past the bound (C3; r11879 W1; r11890 M2; r11915 (a)): it speaks in what the person
 *  TYPED and counts what the hub BUILT. A piece's characters are what the person typed (the extra arguments read by the hub's ONE split,
 *  src/spawn/line.js splitExtraArgs); its cost is THE BUILT LENGTH WITH IT AND WITHOUT IT — the line composed once more with that piece
 *  empty (`lengthOf`, from the road itself: the builder's own length of the line composed with the pieces given, no line made). The ONE
 *  piece whose removal alone would fit (the largest such) is named, with its characters and HOW MANY OF ITS FIRST CHARACTERS FIT — a
 *  figure that STARTS (r11915, r11981 (C)): the piece cut to its first N characters EXACTLY as typed (nothing repaired), measured the same way,
 *  found by HALVING between a count measured as fitting (none of it: its removal fits) and one that does not, at most CUT_CEILING
 *  length computations — never a walk a step at a time, never an average (a head of Chinese and a tail of English cost unlike their
 *  average). r11916 W1: THE HALVING'S WORK IS BOUNDED BY THE BOUND, NOT BY WHAT WAS TYPED — its upper count is the smaller of the
 *  piece's length and the bound plus one (no more characters than the bound has bytes can fit: a character costs at least one encoded
 *  byte), and each piece's characters are read ONCE; the extra arguments are split ONCE (r11981 (B)). The figure is always one it MEASURED
 *  as fitting as typed; it may not be the largest: extra arguments padded with blanks (a blank BETWEEN arguments costs nothing), and a
 *  cut inside a quoted span (the open quote splits the rest into words, so «fits» need not grow with N). NOT BUILT, named: an argument
 *  or a pair's value EQUAL to the typed piece is cut with it (a contrived pair).
 *  Where no piece would fit alone, or none of it fits, the sentence names no piece. Its words in the person's language (the card reads
 *  `i18n`; `words` = the params that are keys themselves). */
const CUT_CEILING = 24;   // r11915: the most length computations the figure may take (each one composition of the line, no line made)
/** r11981 (C) (r11915 (a) asked for the wrong thing): the extra arguments cut to their FIRST n characters EXACTLY AS TYPED — nothing
 *  repaired: a quote the cut leaves open stays open, as it does for a person who keeps those characters, and a quote the person never
 *  closed stays unclosed — then read by the hub's ONE split; a list keeps its elements, the last one cut. `pts`: the typed text's
 *  characters (a list: each element's), read once by the caller */
function cutExtraArgs(v, n, pts) {
  if (Array.isArray(v)) { const out = []; let left = n; for (const cs of pts) { if (left <= 0) break; out.push(cs.slice(0, left).join('')); left -= cs.length + 1; } return out; }
  return splitExtraArgs(pts.slice(0, n).join(''));
}
function tooLongCard({ data, h, bytes, base, lengthOf }) {
  const swap = (list, v, to) => list.map((x) => (x === v ? to : x));
  const swapPairs = (pairs, v, to) => pairs.map((p) => { const s = String(p), i = s.indexOf('='); return i > 0 && s.slice(i + 1) === v ? s.slice(0, i + 1) + to : p; });
  const typed = { extraArgs: Array.isArray(data.extraArgs) ? data.extraArgs.map(String).join(' ') : String(data.extraArgs || ''), initialPrompt: String(data.initialPrompt || ''), cwd: String(base.cwd || ''), sessionName: String(data.sessionName || '') };
  // the start composed with piece k cut to its first n characters (n = 0: the piece empty — where it stands whole, as an argument, a
  // pair's value, the extra-argument run)
  const read = {}, pointsOf = (k) => read[k] || (read[k] = k === 'extraArgs' && Array.isArray(data.extraArgs) ? data.extraArgs.map((e) => [...String(e)]) : [...typed[k]]);   // each piece's characters, ONCE
  const charsOf = (k) => (k === 'extraArgs' && Array.isArray(data.extraArgs) ? pointsOf(k).reduce((a, cs) => a + cs.length, 0) + Math.max(0, pointsOf(k).length - 1) : pointsOf(k).length);
  // r11981 (B): the extra arguments split ONCE by the hub's one split, and the run's place in the line found ONCE; each cut splices there
  // (row B-4b24: Claude Code's line has the words typed behind its separator at its end, `xaLast` of them, and those in front where they were typed; the length is one either way)
  const xaRun = typed.extraArgs ? splitExtraArgs(data.extraArgs) : [], xaEnd = base.args.length; let xaLast = 0;
  while (xaLast < Math.min(xaRun.length, xaEnd) && base.args[xaEnd - 1 - xaLast] === xaRun[xaRun.length - 1 - xaLast]) xaLast++;
  const xaHead = xaRun.length - xaLast, xaAt = (() => { for (let i = xaEnd - xaRun.length; xaRun.length && i >= 0; i--) { let m = true; for (let j = 0; m && j < xaHead; j++) m = base.args[i + j] === xaRun[j]; if (m) return i; } return -1; })();
  const cutOf = (k, n) => {
    if (k === 'extraArgs') return xaAt < 0 ? { ...base } : { ...base, args: [...base.args.slice(0, xaAt), ...(n > 0 ? cutExtraArgs(data.extraArgs, n, pointsOf(k)) : []), ...base.args.slice(xaAt + xaHead, xaEnd - xaLast)] };
    const to = pointsOf(k).slice(0, n).join('');
    return k === 'cwd' ? { cwd: to, args: swap(base.args, typed.cwd, to), envPairs: swapPairs(base.envPairs, typed.cwd, to) }
      : { ...base, args: swap(base.args, typed[k], to), envPairs: swapPairs(base.envPairs, typed[k], to) };
  };
  const over = Number(bytes) - RC.MAX_COMMAND;
  const sized = TYPED_PIECES.filter(([k]) => typed[k]).map(([k, words]) => ({ k, words, chars: charsOf(k), cost: Number(bytes) - lengthOf(cutOf(k, 0)) }));
  const best = sized.filter((x) => x.cost > 0 && x.cost >= over).sort((a, b) => b.cost - a.cost)[0] || null;
  let fit = 0;
  if (best) {   // lo: a count measured as fitting (0: the piece's removal, its cost ≥ the overflow); hi: one that does not (W1: at most the bound plus one)
    let lo = 0, hi = Math.min(best.chars, RC.MAX_COMMAND + 1);
    for (let step = 0; hi - lo > 1 && step < CUT_CEILING; step++) { const mid = lo + Math.floor((hi - lo) / 2); if (lengthOf(cutOf(best.k, mid)) <= RC.MAX_COMMAND) lo = mid; else hi = mid; }
    fit = lo;
  }
  const card = (key, params, words) => ({ type: 'error', reqId: data.reqId, code: 'start_too_long', message: key.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? params[k] : m)), i18n: { key, params, ...(words ? { words } : {}) } });
  const machine = String((h && h.name) || '');
  if (!best || fit < 1) return card(START_TOO_LONG_WHOLE, { machine });
  return card(START_TOO_LONG, { machine, piece: best.words, chars: String(best.chars), fit: String(fit) }, ['piece']);
}
// B-9f45 (主开发 r16642 (C5), r16683): a look that could not tell lets the start go on; a newer sign-in of somebody else there is then
// billed under this account's name, so the journal says it: no answer, an answer that is none of the look's, or a side that names nobody
// (this account's own sign-in here, or a login kept there) — by a code and two ids, never an address and never the fault's own words (they
// name the machine's). Once for a machine and a code: a second account on that machine is not named; past 500 the hub says no more for its life
const LOOKS_SAID = new Set();
const sayNoLook = (code, h, account) => {
  const k = `${h && h.id} ${code}`; if (LOOKS_SAID.has(k) || LOOKS_SAID.size >= 500) return;
  LOOKS_SAID.add(k); console.warn(`[remote] ${code}: machine ${h && h.id}, account ${account && account.id} — whether another account's sign-in is kept there could not be told, the start went on`);
};

function sshLadder(c) {
  const { ctx, execFileAsync, ws, data, id, backend, sessionMode, session, cwd, spawnAccount, integrationOn,
    spawnBrowserPre, needsClaudeLoginHelper, sweepOpts, runPays, h, shq, rcmd, rargs, laid } = c;
  const { hosts, path, fs, os, AGENT_BIN_DIR, EDITOR_CMD, PORT, ownerWriteRefusal, rootFactsNow, cliConfigPlanB64, serverSetting, ensureDir, NODE_CMD, agentdRemote, dialBridge } = ctx;
  let { spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd } = c;
  const answer = () => ({ spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd });
  // B-460d's remainder (主开发 r1362 (3)): a FRESH start on this machine (new or resumed — one door) starts below ITS agent when the
  // machine's agent, on a link already up, names a nice program the hub's own list holds; else the release's start, at once
  const sshPri = () => SPRI.sshPriorityFor({ serverSetting, hello: SPRI.linkedHello(hosts, h && h.id), machine: h });
          // Remote agent enablement (P3): a remote session can't reach the local
          // API at 127.0.0.1:<PORT>, and the vibespace-status/-task tools don't
          // exist on the remote box. So for any remote session we (1) open an
          // ssh REVERSE tunnel (remote 127.0.0.1:<rport> → this server) and (2)
          // write the two tools into ~/.vibespace/bin on the remote + prepend
          // PATH. Returns pieces spliced into the ssh inner command. Node's
          // base64 is unwrapped (no newlines) so the blob is a single safe word.
          let presentOnce = null, credFilesOnce = null;   // r11890 S1: the tools and the account's files, statted ONCE a start
          // ROW B-0577: WHAT A START LAYS THERE (the tools and their hook, an account's key or sign-in) IS ONE ASK OF THAT MACHINE'S HUB AUTOMATION LIST, before the first of it goes out,
          // as over an agent's link (src/spawn/dial.js). A person's press goes as ever. → null, or the list's no, by its name; asked once a start, whoever asks first here. A start that goes into a
          // run which stands there needs none of it, for that program keeps what it began with: where the list does not let it, nothing is laid, nobody is asked and nothing is missed (`quiet`)
          let layAsk = null;
          const layNo = () => (layAsk ||= (async () => {
            const act = { op: 'run-cmd', by: startedBy(ws, data), says: spawnAccount && !(spawnAccount._hostSubReady && spawnAccount.remoteCreds) ? SAYS.toolsSignIn : SAYS.tools };
            if (data.keeperSid && /^[\w-]+$/.test(data.keeperSid) && !actGoes(hosts, h.id, act, { consent: press })) return { quiet: true };
            try { await askFirst(hosts, h.id, act, { consent: press }); return null; } catch (e) { return e; }
          })());
          let toolsNo = null, keeperLaid = false;   // the no that left this start without tools · its keeper was laid there now
          const remoteAgentSetup = async ({ dry = false } = {}) => {   // B-3972 (ii-c) dry: the text a LANDED ship makes, nothing sent, no state touched
            // Base PATH/nvm exports — the terminal branch relies on the prelude
            // alone to find node/claude on the host (chat branches re-export
            // inside their inner command), so this part is UNCONDITIONAL even
            // when tool shipping fails below.
            // ONE definition (src/remote-shell.js) — copies drifted between builders. Its FLAVOR follows the integration switch
            // whatever the ship's outcome (batch 63 cure: the remote CLI ask asks this same composition — src/server/remote-cli.js
            // — so a ship that failed must not leave the spawn a shorter prelude than the ask; the register runs only after a ship)
            let prelude = integrationOn ? buildRemoteShellPrelude({ toolsOnPath: true, withNodeFinder: true }) : REMOTE_PRELUDE;
            // B-1bdf unit 2a's follow (主开发 r9243 (4)): Integration OFF ⇒ no hook and no sign-in reach this conversation — «Not on there»
            if (!integrationOn) session._noticeThere = { on: false, why: require('../server/sign-in-notice.js').INTEGRATION_OFF_WHY };
            let tokenAssign = '';
            // the token assignment: ONE text, for the landed ship and for the dry composition (ii-c) — the register runs in its own bounded call (B-1bdf 2a)
            const tokenAssignOf = (tokName) => `VIBESPACE_SESSION_TOKEN="$(cat "$HOME/.vibespace/bin/${tokName}")" EDITOR="$HOME/.vibespace/editor/code" `;
            // ONE ship list, parameterized by the Integration master switch:
            // ON  → all agent tools + hook + keeper + the per-session vsst_
            //       token (over ssh STDIN — 2.126.0, argv is world-readable
            //       via /proc/cmdline on the remote; secrets ride stdin into
            //       0600 files, the inner command references the token via a
            //       `VAR="$(cat …)"` shell prefix so the value never enters
            //       any argv), then hook-register + tools PATH in the prelude.
            // OFF → pristine agent spawn: ship only model-invisible transport
            //       utilities as needed — the keeper for CHAT persistence and
            //       the Claude login helper for an explicit Add-subscription
            //       shell. No hook-register, token, tools PATH, or VIBESPACE_API
            //       reverse tunnel. A hook a PREVIOUS spawn registered on the
            //       host stays inert (it guards on env we no longer pass) —
            //       «Remove» of that machine's «VibeSpace integration» (Manage agents) strips it.
            // + the fake `code` editor helper (remote Ctrl+G, B-2de8) — moved
            // OUT of the PATH dir after extract: its basename must be `code`
            // (claude's GUI-editor check) but shadowing a real vscode `code`
            // on the host's PATH would hang any `code …` shell command.
            const names = integrationOn
              ? [...require('../hosts').HostManager.agentTools(), 'code'] // static tools + plugin shims (Ph4)
              : [
                ...(sessionMode === 'chat' ? ['vibespace-remote-keeper'] : []),
                // A remote Add-subscription helper terminal needs this one
                // transport utility even when agent-visible Integration is
                // OFF (PR #23) — it handles the host's own login only.
                ...(needsClaudeLoginHelper ? ['vibespace-claude-subscription-login.mjs'] : []),
              ];
            // tools live in AGENT_BIN_DIR; the fake `code` moved to its own
            // editor/ subdir (B-b87b, local-PATH shadow fix) — tar it from
            // there via a second -C so the remote layout is unchanged
            const toolDir = AGENT_BIN_DIR;
            const dirFor = (n) => (n === 'code' ? path.dirname(EDITOR_CMD) : toolDir);
            const present = presentOnce || (presentOnce = names.filter((n) => { try { return fs.statSync(path.join(dirFor(n), n)).isFile(); } catch { return false; } }));   // r11890 S1: statted ONCE a start (both passes)
            if (needsClaudeLoginHelper && !present.includes('vibespace-claude-subscription-login.mjs')) {
              throw new Error('Claude subscription login helper is unavailable on the VibeSpace server');
            }

            if (present.length && dry) {   // (ii-c) the ship's own text, as if it landed (the longest the start can be), nothing sent
              if (integrationOn) tokenAssign = tokenAssignOf(`.tok-${id}`);   // the train's landed start carries no register (B-1bdf unit 2a: its own bounded call): the dry text neither
            } else if (present.length && (toolsNo = await layNo())) {   // its list said no: nothing goes there, no hook is registered and no way back is opened; the conversation starts without them, and its window says so
              if (needsClaudeLoginHelper) throw toolsNo;
              if (!toolsNo.quiet) console.warn(`[remote] ${id}: its tools were not laid on its machine, whose Hub automation did not let them (${toolsNo.code})`);
              if (integrationOn && !toolsNo.quiet) toolsUnlaid(session, h);
              return { prelude, envPairs: [], tokenAssign: '', reverse: null };
            } else if (present.length) {
              try {
                const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-tok-'));
                try {
                  const tokName = `.tok-${id}`; // id is [\w-] — shell-safe
                  const tokArgs = [];
                  if (integrationOn) {
                    fs.writeFileSync(path.join(tmpDir, tokName), session.agentToken, { mode: 0o600 });
                    tokArgs.push('-C', tmpDir, tokName);
                  }
                  const tarArgs = ['-c', '-C', toolDir, ...present.filter((n) => n !== 'code')];
                  if (present.includes('code')) tarArgs.push('-C', path.dirname(EDITOR_CMD), 'code');
                  const tar = await execFileAsync('tar', [...tarArgs, ...tokArgs], { timeout: 15000 });
                  const h2 = hosts.get(data.hostId);
                  if (integrationOn) { tokLaid = tokName; if (typeof laid === 'function') laid(takeBack); }   // from here the file may lie there, whatever the ship answers (and also where it did not answer in time)
                  await execFileAsync('ssh', [...hosts.sshArgs(h2, { multiplex: true }), '--', 'umask 077; mkdir -p "$HOME/.vibespace/bin" "$HOME/.vibespace/editor"; tar -x -C "$HOME/.vibespace/bin"; chmod +x "$HOME/.vibespace/bin"/vibespace-* "$HOME/.vibespace/bin/agent-browser" 2>/dev/null; [ -f "$HOME/.vibespace/bin/code" ] && { mv -f "$HOME/.vibespace/bin/code" "$HOME/.vibespace/editor/code"; chmod +x "$HOME/.vibespace/editor/code"; } || true'],
                    { env: hosts.sshEnv(), input: tar, timeout: 20000 });
                  keeperLaid = present.includes('vibespace-remote-keeper');
                  // B-1bdf unit 2a (主开发 r9179) + its follow (r9243 (1)): THE REGISTER IN A CALL OF ITS OWN, WITH A BOUND OF ITS OWN, after the
                  // tools landed (the host Install's composition: REMOTE_PRELUDE, the POSIX node finder, the register), its CFG| and LOCALHOOKS
                  // lines KEPT: «What it may use» says the sign-in notice is on there only from them. A slow node or a slow home costs the
                  // notice («Not on there», its words) — never the conversation its sign-in: the token's assign below waits on nothing it does.
                  // THE ROOT VERDICT (src/server-root.js) first: a worktree / temp server ships the tools but never runs the register
                  let registerHere = false;
                  if (integrationOn) { if (typeof rootFactsNow === 'function') await rootFactsNow(); registerHere = !ownerWriteRefusal(); }   // B-1425: the root's true facts first (off the loop, bounded)
                  if (integrationOn) session._noticeThere = registerHere
                    ? await require('../server/sign-in-notice.js').registerBounded(() => execFileAsync('ssh', [...hosts.sshArgs(h2, { multiplex: true }), '--', REMOTE_PRELUDE + nodeFinder() + `[ -n "$VS_NODE" ] && VIBESPACE_CLI_CONFIG=${cliConfigPlanB64()} "$VS_NODE" "$HOME/.vibespace/bin/vibespace-hook-register.mjs" 2>/dev/null; true`], { env: hosts.sshEnv(), timeout: require('../server/sign-in-notice.js').REGISTER_BOUND_MS }))
                    : { on: false, why: 'this VibeSpace writes no other machine\'s CLI config (its root is refused)' };
                  if (integrationOn) {
                    // NODE FINDER (2.244.4, userN's Novita — the chicken-and-egg
                    // behind "hook still says node: not found"): the spawn shell is
                    // POSIX sh (dash on Debian), where nvm never loads — a bare
                    // `node` resolves to NOTHING there, so the register (which
                    // rewrites hook entries to an absolute interpreter) could never
                    // run, and every `#!/usr/bin/env node` agent tool was dead too.
                    // Locate node POSIX-portably (PATH → newest nvm → common
                    // locations), EXPORT its dir onto PATH (revives tools + any
                    // old-format hook entries immediately), then run the register
                    // with the absolute path so entries self-heal to execPath.
                    // tools on PATH + the POSIX node finder (ONE definition in
                    // src/remote-shell.js), then self-heal the hook entries.
                    // VIBESPACE_CLI_CONFIG (design-harness-settings §6): the SAME
                    // base64 plan the install site sends — a host only ever
                    // spawned into (never Installed) gets the managed CLI-config
                    // keys at its next session start. base64 is shell-safe bare.
                    // ONE composition (src/remote-shell.js), made ONCE at this setup's
                    // top (integration on ⇒ REMOTE_PRELUDE → node finder → tools LAST,
                    // so ~/.vibespace/bin — the browser shim included — stays first on
                    // PATH over node's own bin dir). B-1bdf unit 2a: the register (the root verdict first, the same node finder before it)
                    // runs in A BOUNDED CALL OF ITS OWN above, after the ship — no longer in this prelude — and its receipt is kept there
                    // EDITOR needs $HOME expansion → shell prefix assignment
                    // (envPairs are shq'd); PORT/SESSION_ID are static values.
                    tokenAssign = tokenAssignOf(tokName);
                  }
                } finally { try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {} }
              } catch (e) {
                // Ordinary agent-tool shipping is best-effort; the explicit
                // login terminal's helper is required and must fail closed.
                console.error('[remote] tool distribution failed:', e.message);
                if (needsClaudeLoginHelper) throw e;
              }
            }
            if (!integrationOn) return { prelude, envPairs: [], tokenAssign: '', reverse: null };
            // Wide range → per-host collision (two sessions picking the same
            // port) is negligible; a collision only degrades the loser's tools
            // (ssh -R bind warns, session still runs), never breaks the session.
            // VIBESPACE_API is not a secret; the token rides tokenAssign only.
            // CLAUDE_WEBUI_PORT = the reverse-tunnel port: the remote `code`
            // helper POSTs /api/editor/open through it (remote Ctrl+G, B-2de8).
            const rport = dry ? 20000 : (session._remotePort = 20000 + Math.floor(Math.random() * 40000));   // (ii-c) dry: five digits like every port here, no state touched
            return {
              prelude,
              envPairs: [`VIBESPACE_API=http://127.0.0.1:${rport}`, `CLAUDE_WEBUI_PORT=${rport}`, `CLAUDE_WEBUI_SESSION_ID=${id}`],
              tokenAssign, reverse: `${rport}:127.0.0.1:${require('../server/agent-listener.js').tunnelPort(PORT, id)}`, // lane lg-remote-hardening (D8b): the tunnel ends at the agent door, never the whole hub
            };
          };
          // B-9f45 (主开发 r16537), WHOSE SIGN-IN THAT FOLDER HOLDS NOW — one short read of the ONE folder about to be written, by the
          // program's own description (creds.heldLook), before our login is sent, for a picked account and the default alike:
          // newest-wins per FILE kept another person's newer login there and billed it under this account's name. The one comparison
          // (src/account-identity.js): the person and the organization where both sides name both, else the address, and the organization
          // only where both name one. A machine that did not answer, or a side that names nobody, is NO READING: null, the start goes on, and the
          // journal says it once.
          // It reads files on that machine alone.
          const otherLoginThere = async (h, rc) => {
            if (!rc.look || typeof rc.who !== 'function') return null;
            let there = null, mine = null;
            try {
              const said = await execFileAsync('ssh', [...hosts.sshArgs(h, { multiplex: true }), '--', RC.remoteCommand(`${RC.decodeArg('d', 1)}; d="$HOME/.vibespace/$d"; ${rc.look.script}`, [rc.dirName])], { env: hosts.sshEnv(), timeout: 15000 });
              try { there = rc.look.who(String(said)); } catch { }
            } catch { sayNoLook('held_look_no_answer', h, spawnAccount); return null; }
            if (!there) { sayNoLook('held_look_no_reading', h, spawnAccount); return null; }   // an answer that is none of the look's
            try { mine = rc.who(); } catch { }   // not read here: it names nobody
            const rec = (auth) => IDENT.identityRecordOf({ harness: backend, auth }), a = rec(mine), b = rec(there), named = (r) => !!(r.address || r.seat);
            if (IDENT.sameAccount(a, b) !== 'different') { if (!there.none && !(named(a) && named(b))) sayNoLook('held_look_unnamed', h, spawnAccount); return null; }
            const sameAddress = a.address === b.address;
            return { email: there.email, sameAddress, otherOrg: sameAddress && !!a.org && !!b.org && a.org !== b.org };   // the verdict's own reason, for the sentence
          };
          // Remote account key distribution: the env-pair channel is OUT for
          // secrets (the inner command is argv on BOTH sides — local ssh proc +
          // remote sh -lc — and /proc/cmdline is world-readable). Instead ship
          // the key over ssh STDIN into a 0600 file on the remote, and have the
          // inner command reference it via $(cat …) — the command text carries
          // only the PATH, never the value. Returns the raw (pre-quoted) env
          // assignment to splice into the inner command, or '' when no account.
          // Throws on write failure — silently billing the wrong account is
          // worse than failing the create.
          const remoteAccountEnv = async (h, { dry = false } = {}) => {   // B-3972 (ii-c) dry: the same text, nothing sent
            if (!spawnAccount) return '';
            // Host-side subscription login (2.199.0): the host already holds
            // this account's creds dir — minted ON the host, never shipped.
            // Point the CLI at it and skip the ship gate entirely (nothing
            // crosses machines; the §ban-safety concern doesn't apply).
            if (spawnAccount._hostSubReady && spawnAccount.remoteCreds) {
              return acctFolderAssign(spawnAccount.remoteCreds.envVar, `$HOME/.vibespace/${spawnAccount.remoteCreds.dirName}`);
            }
            // API key: ship the single value to a 0600 file, reference via a
            // shell prefix assignment (the VALUE never enters any argv). API
            // keys are the SANCTIONED programmatic path — always shippable.
            if (spawnAccount.secret) {
              const kf = `$HOME/.vibespace/${spawnAccount.id}.key`; // id shape acct-/sub-<hex>, metachar-free
              if (!dry) { const no = await layNo(); if (no) { if (no.quiet) return ''; throw no; } }   // row B-0577: without its key this start would run on whatever sign-in lies there
              if (!dry) await execFileAsync('ssh', [...hosts.sshArgs(h), '--', `umask 077; mkdir -p "$HOME/.vibespace"; cat > "${kf}"`],
                { env: hosts.sshEnv(), input: spawnAccount.secret.value, timeout: 15000 });
              return `${spawnAccount.secret.var}="$(cat "${kf}")" `;
            }
            if (spawnAccount.remoteCreds?.shippable === false) {
              throw new Error('this macOS Keychain-backed subscription login cannot be copied to another machine because OAuth refresh tokens rotate. Log in as this account on the host instead, or use an API-key account.');
            }
            // §ban-safety GATE: shipping a SUBSCRIPTION's OAuth creds to a remote
            // host means that subscription token is live from a (likely
            // datacenter) IP different from where you normally use it — an
            // impossible-travel / datacenter-ASN signal that helped get a Max
            // account banned. OFF BY DEFAULT: the user must instead LOG IN ON
            // THE HOST (the host's own login bills there). Opt in via
            // Settings → accounts.shipSubscriptionToRemote only if you accept
            // the risk. API keys (above) are unaffected.
            let allowSubRemote = false;
            try { allowSubRemote = !!serverSetting('accounts.shipSubscriptionToRemote'); } catch {}
            if (!allowSubRemote) {
              throw new Error('shipping a subscription login to a remote host is disabled (it risks the account — a subscription token from a datacenter IP looks like abuse). Log in on the host instead (Manage agents → select the host → "Log in on host…"), or use an API-key account. To override: Settings → "Ship subscription logins to remote hosts".');
            }
            // Subscription (Claude securestorage dir / Codex CODEX_HOME): ship
            // the account's creds DIR to the host over an ssh-stdin tar stream
            // (channel-encrypted, lands in a 0700 dir), symlink the shared
            // subdirs, and point the env var at the remote copy. NEWEST WINS
            // for the login file (tar --keep-newer-files, GNU; verified exit 0;
            // the account's other files go with it, below): OAuth
            // refresh tokens ROTATE, so after a remote session refreshes, the
            // HOST copy holds the live token — blindly re-shipping the stale
            // local copy would invalid_grant the account there. No rm -rf
            // either: a concurrent session of the same account on the same
            // host must not have its creds dir yanked mid-run.
            const rc = spawnAccount.remoteCreds;
            if (!rc) throw new Error('this account cannot run on a remote host');
            const files = credFilesOnce || (credFilesOnce = (rc.files || []).filter(f => { try { return fs.statSync(path.join(rc.srcDir, f)).isFile(); } catch { return false; } }));   // r11890 S1: once a start
            if (!files.length) throw new Error('account creds unreadable');
            if (dry) return acctFolderAssign(rc.envVar, `$HOME/.vibespace/${rc.dirName}`);   // (ii-c) the same text, nothing shipped
            { const no = await layNo(); if (no) { if (no.quiet) return ''; throw no; } }   // row B-0577
            const other = await otherLoginThere(h, rc);
            if (other) throw Object.assign(new Error('another account’s sign-in is kept there'), { code: 'held_login_other', other });
            const tar = await execFileAsync('tar', ['-c', '-C', rc.srcDir, ...files], { timeout: 15000 });
            const rdir = `$HOME/.vibespace/${rc.dirName}`; // dirName = subs/<id> | codex-subs/<id>, metachar-free
            const links = Object.entries(rc.symlinks || {}).map(([n, tgt]) => `ln -sfn ${tgt} "${rdir}/${n}"`);
            // Poison-heal: a remote primary creds file that LOST its validity
            // marker (a Console /login inside a remote session wipes it to {}
            // with a fresh mtime) would win newest-wins forever — delete it
            // first so the valid local copy restores it. Known residual risk:
            // clock skew between machines can misorder newest-wins when both
            // sides refreshed within the skew window (NTP makes this ~ms).
            // B-9f45: the marker is read over the file as one line; a login file that cannot be READ is no such file and stays
            const heal = rc.probe
              ? [`if [ -r "${rdir}/${rc.probe.file}" ] && ! tr -d "\\n\\r" < "${rdir}/${rc.probe.file}" | grep -qE '${rc.probe.marker}'; then rm -f "${rdir}/${rc.probe.file}"; fi`]
              : [];
            // B-9f45: THE ACCOUNT'S OTHER FILES GO WITH ITS LOGIN, never by their own age. A login there newer than ours stays (newest wins), and
            // ours stay out: where the look could not say whose it is, our settings file beside it would say from then on that it is this
            // account's — the one state no look can see, made by this very ship. A login there that is not newer (or is none) makes way for
            // ours, and what stands beside it goes with it: another's settings file, newer than ours, stayed beside our login, and the next
            // start was refused over a folder this ship had filled. Ours is dated by a mark in the folder (its second, as tar keeps it); no
            // mark ⇒ neither
            const beside = rc.probe && files.includes(rc.probe.file) ? rc.files.filter((f) => f !== rc.probe.file) : [];
            const ours = beside.length ? (await fs.promises.stat(path.join(rc.srcDir, rc.probe.file))).mtime.toISOString().replace(/[-T:]/g, '').replace(/^(\d{12})(\d\d).*/, '$1.$2') : '';
            const kept = beside.length ? [`set --; o="${rdir}/.ours-$$"; if TZ=UTC touch -t ${ours} "$o"; then if [ "${rdir}/${rc.probe.file}" -nt "$o" ]; then set -- ${beside.map((f) => `--exclude=${f}`).join(' ')}; else rm -f ${beside.map((f) => `"${rdir}/${f}"`).join(' ')}; fi; fi; rm -f "$o"`] : [];
            // GNU-tar-only flag; no `|| tar -x` fallback — the first tar already
            // consumed the ssh stdin stream, a fallback would extract nothing
            // and silently spawn with missing creds. Non-GNU hosts fail LOUD.
            const script = [`umask 077`, `mkdir -p "${rdir}"`, ...heal, ...kept, `tar -x --keep-newer-files${beside.length ? ' "$@"' : ''} -C "${rdir}"`, ...(rc.ensureTargets || []), ...links, ...(rc.ready ? rc.ready.step(RC.quoteScript, `"${rdir}"`) : [])].join('; ');   // row B-449d: …and what its harness does to that home behind them, within a bound of its own: it says a word, and the ship's own end stays what it was
            const laidOut = await execFileAsync('ssh', [...hosts.sshArgs(h), '--', script], { env: hosts.sshEnv(), input: tar, timeout: 20000 });
            if (rc.ready) rc.ready.heard(laidOut, `${spawnAccount.id} ${h.id}`);
            return acctFolderAssign(rc.envVar, rdir);
          };
  // B-3972 (ii-c) THE BOUND FIRST: the start's line composed with the pieces a LANDED ship makes, NOTHING sent; past the bound ⇒ the
  // start's own failure card and nothing started or left. Any other fault of the dry composition is the real road's own to say.
  // r11890 M2: the built length of a line, exactly as the builder makes it (its script quoted, each argument encoded) — no line made
  const builtLength = (script, args) => `sh -c ${RC.quoteScript(script)} sh`.length + args.reduce((n, a) => n + 3 + RC.encodeArg(a).length, 0);
  const sayTooLong = (bytes, script, again, base, inner) => ws.send(JSON.stringify(tooLongCard({ data, cwd, h, inner, bytes, base, lengthOf: (o) => builtLength(script, [again(o)]) })));
  const refusedFirst = async (innerOf, script, base) => {
    let ra0, acct0 = '';
    try { ra0 = await remoteAgentSetup({ dry: true }); acct0 = await remoteAccountEnv(h, { dry: true }); } catch { return false; }
    const inner0 = innerOf(ra0, acct0);
    try { RC.remoteCommand(script, [inner0]); return false; } catch (e) { if (!e || e.code !== 'remote_command_too_long') return false; sayTooLong(e.bytes, script, (o) => innerOf(ra0, acct0, o), base, inner0); return true; }   // the builder's refusal carries the built length
  };
  // WHAT THIS START LAID GOES WITH A REFUSAL, FROM ONE PLACE (主开发 r15710 (3), r16862 (4)): its token file there, the attach's own file here. The create is handed the
  // take-back before the ship goes out (`laid`) and runs it behind every way out on which nothing was started, once the person has been told (src/ws-create.js `held.takeBack`);
  // it lets go of it as the start is handed over: from then on a program may read that file. A way out of this ladder takes nothing back by itself. Bounded, over the ship's own
  // connection where that still stands; it never throws
  let tokLaid = null;   // this start's token file, by its name
  const takeBack = async () => {
    if (session._agentdCfgFile) fs.promises.unlink(session._agentdCfgFile).catch(() => { });
    if (!tokLaid) return;
    let at = h; try { at = hosts.get(data.hostId) || h; } catch { }   // the machine as it is now; gone from the list, or the list not read: the one this start had in hand
    try { await execFileAsync('ssh', [...hosts.sshArgs(at, { multiplex: true }), '--', RC.remoteCommand(`${RC.decodeArg('t', 1)}; rm -f "$HOME/.vibespace/bin/$t"`, [tokLaid])], { env: hosts.sshEnv(), timeout: 15000 }); } catch (e) { console.warn(`[remote] ${id}: a file this refused start may have laid on its machine was not taken back (${e && e.killed ? 'timeout' : typeof (e && e.code) === 'string' ? e.code : e && e.code ? `exit ${Number(e.code)}` : 'an error'}): it may still lie there`); }   // (never the error's own words: they hold the command line, and with it the machine's address)
  };
  const refuseHeld = (e) => ws.send(JSON.stringify(heldLoginCard({ reqId: data.reqId, h, account: spawnAccount, backend, other: e.other, ws })));   // B-9f45
  const refuseLate = (e, script, again, base, inner0) => { if (!e || e.code !== 'remote_command_too_long') throw e; sayTooLong(e.bytes, script, again, base, inner0); };
  const press = pressed(ws, data);
  const unplaced = (e) => ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...(refusedByName(e) ? { code: e.code } : {}), message: 'Failed to place the account key on ' + h.name + ': ' + e.message }));
  // row B-0577: THE SWEEP's two roads there. Its connect carries whose start it is; its ssh road, which no agent there judges, asks that machine's list itself, in the sweep's own name as over the
  // link (src/writer-sweep.js: the signed agent bundles that file, so its caller hands it both). A no is thrown on, and the start goes on with the word that nobody could look
  const sweepRoads = () => {
    const by = startedBy(ws, data), asked = { op: 'run-cmd', by: /^human:/.test(by) ? by : 'system:writer-sweep', says: SAYS.sweep };
    return [{ get: (x) => hosts.get(x), sshArgs: hosts.sshArgs?.bind(hosts), sshEnv: hosts.sshEnv?.bind(hosts), deviceBounded: (x, ms) => hosts.deviceBounded(x, ms, { by, consent: press }) },
      async (...a) => { await askFirst(hosts, h.id, asked, { consent: press }); return execFileAsync(...a); }];
  };
  // a start the look refuses is one line in the journal, with the run or the holder that stands there, as on a paired machine (src/spawn/dial.js); never the sentence, which names the machine
  const refusedBy = (card, sid) => { console.log(`[remote] the look refused the start of ${String(data.resumeId).slice(0, 8)}: ${card.code}${sid ? `, ${sid} stands there` : ''} — nothing is started or ended`); return { card }; };
  /** WHAT STANDS THERE OF THIS CONVERSATION, asked before anything is laid there, for a chat's start and a terminal's (B-a69b, 主开发 r16767 / r16770; r16834): one call to the machine. A run VibeSpace
   *  started there: the verdict is src/spawn/line.js runVerdict's. A terminal the machine holds, opened through its pairing: refused, for no window of this road reaches it
   *  → null: none, or its end is asked for · { sid }: a chat goes into it · { card }: refused */
  const standsThere = async ({ terminal = false } = {}) => {
    if (!(agentdRemote || data.heldSid) || !asksRun(data, { press, terminal })) return null;   // the way back into a run (`heldSid`) starts nothing on any road
    const k = await hosts.findKeeperFor(h.id, data.resumeId, { backend, protectSids: sweepOpts(h.id).onOther?.(data.resumeId), press, by: startedBy(ws, data), terminals: data.heldSid ? null : locksOf(backend), ...endWaitOf(data, ws, h.name) }).catch(lookBroke);
    const v = runVerdict(k, { data, h, press, creator: ws, terminal, pays: await paysThere(k, data, runPays) }); if (v) return v.card ? refusedBy(v.card, v.card.heldSid || (k && k.sid)) : v;
    const t = k && k.terminals;
    const card = await terminalStands(t, { data, h, rowOf: dialBridge?.holds?.rowOf, creator: ws }); return card && refusedBy(card, t.live[0] || t.lost[0] || t.unread[0]);
  };
  /** the one thing that must be true before a resume (B-4058): no other process still writes this conversation there → true: refused by name, the socket is answered */
  const sweepFirst = async () => {
    if (!(data.resume && data.resumeId && !data.fork && /^[\w-]+$/.test(data.resumeId))) return false;   // asked here, whoever calls: a fork only reads its parent's conversation, so its parent is never swept (2.284.4)
    let sweepRefused = null;
    try {
      const [roads, bySsh] = sweepRoads();
      const r = await sweepWriters(roads, h.id, data.resumeId, { shq, execFileAsync: bySsh, rc: RC, ...sweepOpts(h.id), empty: c.empty, press, by: startedBy(ws, data) });   // B-3972 slice 3: the builder handed (the ssh road's sh -s)
      if (r.swept.length) session._resumeSwept = { host: h.name, pids: r.swept };
      sweepRefused = sweepBlock(r, h.name);
      sweepRefused = strangerRefusal(ws, sweepRefused, r);
      sweepRefused = heldRefusal(r, sweepOpts(h.id).windowOf, data, h.name, ws) || sweepRefused;   // row B-449d: a living window's program there holds it open
      // 主开发 r7941 (4): ADMITTED (the sweep refused nothing: a may-run pid read gone) — a kept may-run record of this conversation goes now
      if (!sweepRefused) require('../server/boot-restore.js').dropMayRunNow((session && session.backend) || 'claude', data.resumeId, data._typedHere).catch(() => { });
      if (!sweepRefused) startsAnew(c, c.rargs, r);   // row B-853f
      hosts.invalidateDiscovery(h.id);
    } catch (e) {
      // The sweep exists to guarantee no other writer holds this
      // transcript; it fails exactly under the host lag that makes
      // a second writer likely (2.271.0 T1-2). Proceed (the user
      // asked to resume) but SURFACE it — the created reply carries
      // a warning so the window can show it, not a silent double-
      // write risk.
      // …but not beside a run the look just saw alive, whose end a person asked for (B-a69b)
      sweptByThen(session, h.name, e);
      sweepRefused ||= endUnheard(data, h, e) || lookUnheard(ws, data, h, e);   // …nor for an automation's own start, whose window nobody reads (row B-de11)
      if (!sweepRefused) {
        console.warn('[remote] pre-resume cleanup failed (continuing):', (e && (e.code || e.name)) || 'error');   // its code: a refusal's sentence holds the machine's name
        warnStart(session, sweepUnrun(h, e));
      }
    }
    if (sweepRefused) { console.warn(`[remote] resume of ${data.resumeId} refused: ${sweepRefused.unnamed || sweepRefused.message}`); ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, ...sweepRefused, swept: session._resumeSwept || undefined })); return true; }
    return false;
  };
  async function terminal() {
            // locally-resolved binary paths mean nothing on the remote
            // the LOCAL shell's answer is LOCAL (lane cli-shell-truth r3): the CLI's configured NAME, never a local path's basename
            const rcmd = ctx.cliCmds?.remoteName ? ctx.cliCmds.remoteName(backend, spawnCmd) : (spawnCmd.includes('/') ? path.basename(spawnCmd) : spawnCmd);
            const rcmdT = c.rcmd || rcmd; // B-69ec: the machine's own login shell's program (ws-create asked it), else the configured name
            const tPri = sshPri();   // (dtach -A attaches to a live one: the prefix only ever starts a NEW shell)
            const argsT = spawnArgs, pairsT = spawnEnvPairs, tBase = { cwd, args: argsT, envPairs: pairsT };   // r11890 M2: the start's own pieces
            const tInner = (ra0, acct0, { cwd: cwdO = cwd, envPairs: spawnEnvPairs = pairsT, args: spawnArgs = argsT } = {}) => buildRemoteExec({
              cwd: cwdO, shq, pre: ra0.prelude, browser: spawnBrowserPre, tokenAssign: ra0.tokenAssign, acctEnv: acct0,
              parts: ['TERM=xterm-256color', 'COLORTERM=truecolor', ...ra0.envPairs.map(shq), ...spawnEnvPairs.map(shq), rcmdT, ...spawnArgs.map(shq)],
            });
            if (await refusedFirst(tInner, TERMINAL_SCRIPT(id, tPri.priority), tBase)) return;
            const stands = await standsThere({ terminal: true }); if (stands) { ws.send(JSON.stringify({ ...stands.card, sessionId: id })); return; }
            // …and the end a person's press asked for (a Restart, a move to another account, the yes on the refusal's bar) is the sweep's, as a chat's start has it; with none asked for, a terminal's start ends nothing here
            // …where that end is of something: whatever runs there, or the very run the look just met (`_endsRun`); a yes that named one which is gone meanwhile ends none, and a harness without a sweep has nothing to do it with
            // …and a resume flag typed into the extra arguments has the machine looked over for another program first: that look ends none (`_typedHere`, row B-eccc)
            const ends = data.resume && data.resumeId && !data.fork && /^[\w-]+$/.test(data.resumeId) && (data._endsRun === true || endAskedOf(data, { press }) === true || data._typedHere === true) && hasWriterSweep(backend);
            const ra = await remoteAgentSetup();
            let acctEnv = '';
            try { acctEnv = await remoteAccountEnv(h); }
            catch (e) { if (e && e.code === 'held_login_other') refuseHeld(e); else unplaced(e); return; }
            if (ends && await sweepFirst()) return;   // the last thing before the start, as a chat's: an account that cannot be laid there refused it above, and nothing had ended
            // acctEnv rides as a SHELL PREFIX ASSIGNMENT before exec — the shell
            // setenvs it internally, so the VALUE never appears in any argv
            // (an `env KEY=$(cat …)` argument would expand into env's argv).
            const innerT = tInner(ra, acctEnv);
            try { spawnArgs = [...hosts.sshArgs(h, { tty: true, reverse: ra.reverse }), '--', RC.remoteCommand(TERMINAL_SCRIPT(id, tPri.priority), [innerT])]; }
            catch (e) { refuseLate(e, TERMINAL_SCRIPT(id, tPri.priority), (o) => tInner(ra, acctEnv, o), tBase, innerT); return; }
            spawnCmd = 'ssh';
            session._cpuNice = SPRI.sshFactOf(tPri.fact, { join: true });   // below the ssh login; a joined shell keeps its own (the round's should)
            spawnEnvPairs = [];
            spawnCwd = os.homedir(); // remote cwd rides inside the ssh command
            session.host = h.id;
            session.hostName = h.name;
    return { ...answer(), takeBack };
  }
  async function chat() {
            // the keeper road's inner — ONE composition for the dry pass and the real one (as the terminal's tInner)
            // r11890 M1: integration OFF, the keeper road's prelude carries THE ONE node finder (the release's login shell found node by nvm)
            // r11890 M2: the start's own pieces captured; its tail made from the arguments, so a piece can be emptied and the line composed again
            const argsK = rargs, pairsK = spawnEnvPairs, kBase = { cwd, args: argsK, envPairs: pairsK };
            const tailOfK = (attachSid, cPri) => (rargs) => (attachSid ? keeperRunTail({ sid: attachSid, shq }) : keeperRunTail({ sid: id, shq, cmd: [...priorityArgv(cPri && cPri.priority), rcmd, ...rargs.map(shq)] }));   // the priority road's ONE keeper place (spawn-env-census)
            const kInner = (ra0, acct0, tailOf, { cwd: cwdO = cwd, envPairs: spawnEnvPairs = pairsK, args = argsK } = {}) => buildRemoteExec({
              cwd: cwdO, shq, pre: integrationOn ? ra0.prelude : KEEPER_PRELUDE, browser: spawnBrowserPre, tokenAssign: ra0.tokenAssign, acctEnv: acct0,
              parts: [...ra0.envPairs.map(shq), ...spawnEnvPairs.map(shq)],
              tail: tailOf(args),
            });
            // (ii-c) THE BOUND FIRST where the keeper road is certain (no device agent to carry the start): composed with the longest tail
            // this start can take (an attach's is shorter), nothing sent yet
            const ks = data.keeperSid && /^[\w-]+$/.test(data.keeperSid) ? data.keeperSid : null;   // r11890 S2: the real road's own shape test
            if (sshChatRoad(agentdRemote, data) === 'keeper') {   // r12036 (S1): the ONE verdict the CLI ask was told (src/spawn/line.js)
              const tail0 = tailOfK(ks, ks ? null : sshPri());
              if (await refusedFirst((ra0, acct0, o) => kInner(ra0, acct0, tail0, o), KEEPER_SCRIPT, kBase)) return;
            }
            // EXPLICIT-host adopt probe (2.247.2, the B-218d completion): the
            // dial branch probes the device's pipe-session store on every
            // sidebar resume (its discovery carries no pipe sids) — the ssh
            // branch never did, so an explicit-host resume ALWAYS swept and
            // respawned even when a healthy surviving claude was one
            // attach-pipe-session away (userL's 12 orphans). Probe first;
            // a hit skips the sweep below and adopts via the attach-cli.
            // B-a69b (主开发 r16767 / r16770): asked of a create WITH an account too, and before anything is laid there: a run that stands is refused by name,
            // never swept, unless a person's press asked for its end (src/spawn/line.js runVerdict)
            const k = await standsThere();
            if (k && k.card) { ws.send(JSON.stringify(k.card)); if (k.card.code === 'held-gone') hosts.invalidateDiscovery(h.id); return; }
            if (k) { data.keeperSid = k.sid; data.keeperKind = k.kind; data._wentInto = true; data._paysThere = k.pays; console.log(`[remote] live ${k.kind} session ${k.sid} holds ${data.resumeId.slice(0, 8)} — adopting instead of sweep+respawn`); }
            // lane vault-e2e-password-fix-r2: the machine's link token is the vault's — LOCKED ⇒ the device road is refused BY
            // NAME (never a silent fall back to the keeper road: the page opens the vault's door on `vault_locked`). Before anything is laid there or ended, as on a paired machine
            // (row B-fb3d): the sweep goes by ssh and needs no vault, so it ended a run for a start that could not begin
            if (agentdRemote && (data.keeperKind === 'agentd' || !(data.keeperSid && /^[\w-]+$/.test(data.keeperSid)))) { const lw = typeof agentdRemote.lockedWhy === 'function' ? agentdRemote.lockedWhy(h.id) : null; if (lw) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, code: 'vault_locked', message: lw })); return; } }
            const ra = await remoteAgentSetup();
            let acctEnv = '', heldBy = null;   // B-9f45: another account's sign-in is kept there — judged once it is known whether this START is an attach
            if (!data._wentInto) try { acctEnv = await remoteAccountEnv(h); }   // (a run that was met starts nothing: no sign-in is laid there for it, B-a69b)
            catch (e) { if (e && e.code === 'held_login_other') heldBy = e; else { unplaced(e); return; } }
            // acctEnv = shell prefix assignment (see the terminal branch note)
            // 2.124.0: claude no longer hangs directly off the ssh pipe — it
            // runs DETACHED on the host under vibespace-remote-keeper (buffer
            // file + unix-socket stdin), so an ssh drop kills only the pipe.
            // __VS_OFFSET__ is substituted by the LOCAL chat-wrapper at every
            // (re)spawn with the byte offset it has consumed — the keeper
            // replays exactly the missed bytes. env pairs precede the keeper
            // so claude (spawned by the keeper daemon) inherits them.
            // ── B-4058 pre-spawn orphan cleanup (resume-with-respawn only) ──
            // A pod rebuild loses local state; a later plain resume used to
            // race a still-alive orphan claude holding the SAME claude session
            // id (double JSONL writers, 'resume did nothing', keeper remnants
            // that fooled diagnosis). Before respawning with --resume: SIGTERM
            // any lock-holding claude for this session id (cmdline-verified)
            // and stop any live keeper session referencing it. Never runs for
            // keeper-ATTACH (data.keeperSid — we adopt, not respawn).
            // B-9f45: refused BEFORE the sweep below (it ends other writers); a conversation still RUNNING there is attached to as it runs —
            // nothing starts, and no login of ours was put beside the one it holds
            if (heldBy && !(data.keeperSid && /^[\w-]+$/.test(data.keeperSid))) { refuseHeld(heldBy); return; }
            // !data.fork: a fork's resume target is the LIVE parent's own
            // conversation — sweeping it kills the parent (2.284.4).
            // ROOT-CAUSE writer sweep (mechanism-agnostic): the ONE thing
            // that must be true before a resume is that NO other process is
            // still writing this conversation's transcript — else we get
            // multiple concurrent writers on one JSONL ("resume did
            // nothing / session ends"; real incident with agentd remote
            // sessions, whose setsid-detached claude survives a local pod
            // rebuild that the sidebar-driven cold resume then races). The
            // fd scan kills ANY claude holding <RID>.jsonl open regardless
            // of how it was spawned (bare / keeper / agentd pipe-session) —
            // it subsumes the id-lock grep (a --resumed claude's lock
            // carries a NEW session id, so grepping the lock for RID missed
            // it); a fork of it and a window that moved on are left alone. The pipe-meta + keeper legs clean their own bookkeeping.
            // Codex sessions get the codex legs (open rollout / argv).
            // B-0bd4 U1 (r6722 (i)): an unproven writer there ⇒ the resume is refused by name (a later Resume sweeps again)
            if (data.resume && data.resumeId && !data.fork && !data.keeperSid && /^[\w-]+$/.test(data.resumeId) && await sweepFirst()) return;
            // keeper-ATTACH (B-4058): the card carried a live keeper sid —
            // reattach to the surviving remote claude from byte 0 (full
            // replay rebuilds the view) instead of killing + respawning.
            // No command after the sid: keeper adopts (takeover if the
            // daemon died) or drains/synthesizes an exit — never spawns.
            const keeperSid = data.keeperSid && /^[\w-]+$/.test(data.keeperSid) ? data.keeperSid : null;
            session.keeperSid = keeperSid || id;
            if (keeperSid) session._startedByKey = null;   // it attaches to a process that runs already: who started that one is not known (r16359)
            const cPri = keeperSid ? null : sshPri();   // an attach to a surviving process starts nothing: no step, no fact (B-460d (4))
            const runTailOf = tailOfK(keeperSid, cPri);   // the keeper's run: an attach's, or a fresh start's with the CLI's line
            // ── The session runs as a persistent PIPE SESSION inside the
            // standing remote device daemon; the local chat-wrapper spawns the
            // agentd-attach bridge (SAME contract as `keeper run`: raw bytes +
            // __VS_OFFSET__ + sentinel), so the wrapper machinery is
            // untouched. GRADUATED (flags removed): keeper survives only as
            // the provisioning-failure fallback + for pre-existing keeper
            // sessions (keeperSid resumes). ──
            let agentdMode = !!agentdRemote;
            // B-218d: an AGENTD pipe sid must be adopted through the attach-cli
            // (no spawn spec ⇒ attach-pipe-session, never spawns — the dial
            // branch's exact contract). Routing it into the legacy keeper
            // runTail below silently failed: the keeper binary only reads
            // ~/.vibespace/run and has never heard of these sids, so the
            // keeper-attach optimization never worked on modern ssh sessions.
            const agentdAttach = !!(agentdMode && keeperSid && data.keeperKind === 'agentd');
            if (agentdMode && (!keeperSid || agentdAttach)) {
              try {
                // row B-0577: laid and started as ever where a person pressed or that machine's list lets it; else the start goes to the agent that runs there, as it is
                const version = require('../../package.json').version;
                await agentWay(hosts, h.id, { by: startedBy(ws, data), consent: press, version, ensure: (x) => agentdRemote.ensureAgentdOnHost(x) });
                // the child claude runs under `sh -lc` on the host so the
                // existing shell-expanded prefixes (token file reads, $HOME
                // account paths) keep their exact semantics
                const shellCmd = buildRemoteExec({
                  cwd, shq, pre: ra.prelude, browser: spawnBrowserPre, tokenAssign: ra.tokenAssign, acctEnv,
                  parts: [...ra.envPairs.map(shq), ...spawnEnvPairs.map(shq), rcmd, ...rargs.map(shq)],
                });
                const cfg = {   // NO TOKEN (lane vault-e2e-password-fix-r2) — the attach asks the hub (`hub`) at every (re)start
                  sshBin: 'ssh',
                  sshArgs: hosts.sshArgs(h, { reverse: ra.reverse }),
                  remoteCmd: AGENT_STDIO,   // …for its whole life: whether a way in may start the agent is the hub's word at each of them (src/routes/vault.js link-token `reach`)
                  hub: { port: PORT },
                  sid: agentdAttach ? keeperSid : id,
                  version,
                  // adopt (agentdAttach) sends NO spawn spec — the daemon
                  // attach-pipe-sessions the surviving claude from offset 0
                  ...(agentdAttach ? {} : { spawn: { ...withPriority({ cmd: 'sh', args: ['-lc', shellCmd] }, cPri && cPri.priority), cwd: os.homedir() } }),
                };
                ensureDir(agentdRemote.agentdDir);
                const cfgFile = path.join(agentdRemote.agentdDir, 'session-' + id + '.json');
                fs.writeFileSync(cfgFile, JSON.stringify(cfg), { mode: 0o600 });
                spawnCmd = NODE_CMD;
                spawnArgs = [agentdRemote.attachBundle, '--config', cfgFile, '--offset', '__VS_OFFSET__'];
                spawnEnvPairs = [];
                spawnCwd = os.homedir();
                session.host = h.id;
                session.hostName = h.name;
                session._agentdSession = true;
                session._cpuNice = agentdAttach ? null : (cPri ? cPri.fact : null);
                session._agentdCfgFile = cfgFile;
                if (press || /^human:/.test(startedBy(ws, data))) session._agentPressAt = Date.now();   // its attach may start that agent for this press; a later one is nobody's press (src/routes/vault.js link-token)
              } catch (e) {
                if (e && e.code === 'vault_locked') { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, code: 'vault_locked', message: e.message })); return; }   // r2: locked mid-spawn — by name, never the keeper road
                // row B-0577: that machine's list lets nobody lay or start its agent now. The older keeper carries the start where it lies there; else nothing starts, and that is said by its name
                // A machine that did not answer is told as that: with nothing laid nothing can carry the start either, and what stopped it is the way there, no list
                const no = refusedByName(e), said = no || (toolsNo && !toolsNo.quiet);
                if (said && (agentdAttach || !(keeperLaid || (e && e.keeper)))) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, ...(no ? { code: e.code } : {}), message: `Not started on ${h.name}: ${(e && e.message) || 'it did not answer'}` })); return; }
                console.warn('[device] remote provisioning failed — keeper fallback:', e.message);
                agentdMode = false;
              }
            }
            if (!agentdMode || (keeperSid && !agentdAttach)) {
              const inner = kInner(ra, acctEnv, runTailOf);
              try { spawnArgs = [...hosts.sshArgs(h, { reverse: ra.reverse }), '-T', '--', RC.remoteCommand(KEEPER_SCRIPT, [inner])]; }
              catch (e) { refuseLate(e, KEEPER_SCRIPT, (o) => kInner(ra, acctEnv, runTailOf, o), kBase, inner); return; }
              spawnCmd = 'ssh';
              spawnEnvPairs = [];
              spawnCwd = os.homedir();
              session.host = h.id;
              session.hostName = h.name;
              session._cpuNice = keeperSid ? null : (cPri ? SPRI.sshFactOf(cPri.fact) : null);   // B-460d's remainder: the keeper road's fresh start — below the ssh login (the keeper starts under it), not the agent
            }
    return { ...answer(), takeBack };
  }
  return { terminal, chat };
}

module.exports = {
  id: 'ssh',
  hostDefault: true, // the member for a host record that names no transport
  terminal: (c) => sshLadder(c).terminal(),
  chat: (c) => sshLadder(c).chat(),
  tooLongCard, CUT_CEILING,   // r11916 W1: the card is PURE given the road's lengthOf — its legs count its work with their own
};
