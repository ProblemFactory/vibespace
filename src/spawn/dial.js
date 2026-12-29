/**
 * THE DIAL SPAWN LADDER (decoupling wave 2b, lane dc-seams-server, 2026-10-05) — one member of the
 * spawn-ladder registry (src/spawn/index.js `spawnFor(host)`; docs/design-cs-unification.md
 * "Remaining 2"). A paired dial-out device (`transport: 'dial'`, no ssh): the agent tools,
 * token and back-tunnel over the device link (deviceAgentSetup), a host-held subscription
 * (dialAcctAssign), the terminal through the DialSessionBridge (pty mode) and the chat as a
 * persistent pipe session in the device daemon.
 * MOVED VERBATIM out of src/ws-create.js's createBody (the lines below keep their indentation there,
 * so `git diff --color-moved` / `git blame -C` show a move): the closures it captured arrive as the
 * ladder context `c` (ws-create `ladderCtx`), the four spawn-line `let`s it assigned are its answer.
 * A ladder ANSWERS {spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd} for ws-create's shared dtach /
 * pipe spawn tail, or undefined once it has answered the socket itself (the old `return;` that
 * ended the create — ws-create returns on it). No `break;` crosses the seam (a stray one would be a
 * SyntaxError here, not a silent change of the do{}while(0) exit).
 */
const { buildRemoteExec, nodeFinder, agentNodeOf, buildRemoteShellPrelude, acctFolderAssign, acctSecretAssign } = require('../remote-shell');
const { sweepWriters, sweepBlock } = require('../writer-sweep');   // B-0bd4 U1: sweepBlock — a resume beside an unproven writer is refused by name
const { refusedByName } = require('../device-acts.js');   // PURE
const { strangerRefusal } = require('../resume-line.js');   // PURE (row B-de11): an automation's own start ends nobody
const { S0_SH } = require('../login-shell'); // the login-shell ladder, spelled once (lane cli-shell-truth)
const SPRI = require('../server/spawn-priority.js'); // B-460d's remainder: a paired machine's start, the hub's SAME verdict
const { startsAnew, withPriority, pairedLoginCard, asksRun, goesInto, paysThere, runVerdict, endUnheard, lookUnheard, sweptByThen, sweepUnrun, toolsUnlaid, warnStart, startedBy, pressed, lookBroke, endWaitOf, endWaited } = require('./line.js'); // …and the SAME words in front of the device's spec (PURE) · the refusal of a sign-in here (B-a69b)
const HOLD = require('./dial-hold.js'); // B-fb3d: dtach on the machine holds a terminal's program; its start line runs once
const { hasWriterSweep, heldRefusal } = require('../resume-store'); // B-fb3d: a terminal's harness may declare no sweep of its own
const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
const HOLD_DARK_KEY = i18nKey('This server could not read or clear its own record of a terminal on {machine}. The cause is this server’s disk, not {machine}: nothing was opened or ended there. Retry in a moment.');
const holdDark = (machine) => ({ code: 'hold-records-unread', message: HOLD_DARK_KEY.replace(/\{machine\}/g, () => machine), i18n: { key: HOLD_DARK_KEY, params: { machine } } });   // B-fb3d (主开发 r15214): never «isn’t responding» for this hub's own fault

function dialLadder(c) {
  const { ctx, execFileAsync, ws, data, id, backend, SP, sessionMode, session, cwd, spawnAccount, integrationOn,
    spawnBrowserPre, needsClaudeLoginHelper, sweepOpts, runPays, h, shq, rcmd, rargs, laid } = c;
  const { hosts, path, fs, os, AGENT_BIN_DIR, EDITOR_CMD, PORT, ownerWriteRefusal, rootFactsNow, cliConfigPlanB64, serverSetting, ensureDir, NODE_CMD, agentdRemote, dialBridge } = ctx;
  let { spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd } = c;
  const answer = () => ({ spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd });
  // WHAT THIS START LAID GOES WITH A REFUSAL, FROM ONE PLACE, as over ssh (主开发 r15710 (3), r16862 (4), r16988): its bridge and the attach's own file here, its token file and its
  // back-tunnel on the device. The create is handed the take-back before the first of them (`lays`) and runs it behind every way out on which nothing was started, once the person
  // has been told (src/ws-create.js `held.takeBack`); it lets go of it as the start is handed over. A way out of this ladder takes nothing back by itself. A device that nothing was
  // laid on is asked nothing; of the two things there, one that fails, or waits, holds up no other. Asked by whoever pressed, as the start's own acts and a Terminate's. Bounded; it never throws
  let laidThere = false;   // this start's token file may lie on the device
  const takeBack = async () => {
    try { dialBridge.close(id); } catch { }
    if (session._agentdCfgFile) fs.promises.unlink(session._agentdCfgFile).catch(() => { });
    if (!laidThere) return;
    const left = [], step = async (f) => { try { await f(); } catch (e) { left.push(typeof (e && e.code) === 'string' ? e.code : 'an error'); } };
    await step(async () => {
      const dm = await hosts.deviceBounded(h.id, 8000);
      await Promise.all([step(async () => {
        const r = await dm.runCmd('sh', ['-c', 'rm -f "$HOME/.vibespace/bin/.tok-$1"', 'sh', String(id).replace(/[^\w-]/g, '')], { timeoutMs: 10000, by: (data.byItself !== true && ws && ws._actBy) || 'system:session-end' });
        if (r && (r.timedOut || r.code)) throw Object.assign(new Error('not removed'), { code: r.timedOut ? 'timeout' : `exit ${Number(r.code)}` });   // an answer, and the file still there
      }), session._dialReversePort && step(() => dm.reverseUnforward(session._dialReversePort))]);
    });
    if (left.length) console.warn(`[dial] ${id}: what this refused start laid on its machine was not all taken back (${left.join(', ')}): it may still lie there`);
  };
  const lays = () => { if (typeof laid === 'function') laid(takeBack); };
  // B-460d's remainder: the device's OWN hello — from the link that is up (connectedDevice: memory only); a cached handle a re-dial
  // left behind (the agent's self-upgrade re-exec, the moment nicePath first appears) is not linked, so the create asks the dial
  // road itself, as a session-establishing path does (deviceForDial rebuilds a stale handle, fails fast when the device is
  // offline). None ⇒ null — the release's spec
  const deviceHello = async () => {
    const helloOf = (dm) => (typeof dm.helloInfo === 'function' ? dm.helloInfo() : dm.status().info);
    try { const up = typeof hosts.connectedDevice === 'function' ? hosts.connectedDevice(h.id) : null; if (up) return helloOf(up); } catch { }
    try { const dm = typeof hosts.device === 'function' ? await hosts.device(h.id) : null; return dm ? helloOf(dm) : null; } catch { return null; }
  };
          // B.3: the same agent prelude for a DIAL device, over the device
          // link (no ssh). Tools + the 0600 token ride fsWrite; VIBESPACE_API
          // is a REVERSE-FORWARD (device binds a loopback port whose bytes
          // tunnel back to our server port — the same NAT-proof primitive
          // host-mounts uses); the hook is registered with runCmd. Returns the
          // same shape as remoteAgentSetup ({envPairs, tokenAssign}) minus the
          // ssh-only prelude/reverse fields. Degrades to bare env on any error
          // (the session still runs; tools just aren't present).
          const deviceAgentSetup = async (h, sid) => {
            // Integration OFF ⇒ tools/token/hook-register/back-tunnel are all
            // skipped — the device pipe/pty session itself is transport (the
            // daemon IS the persistence layer). Only BILLING (an API-key file)
            // still needs device round trips; with no key either, there is
            // nothing to place at all.
            // B-1bdf unit 2a's follow (主开发 r9243 (4)): Integration OFF ⇒ no hook and no sign-in reach this conversation — said «Not on
            // there» (the hub knows it here), never «Not known there»
            if (!integrationOn) session._noticeThere = { on: false, why: require('../server/sign-in-notice.js').INTEGRATION_OFF_WHY };
            if (!integrationOn && !spawnAccount?.secret && !needsClaudeLoginHelper) return { envPairs: [], tokenAssign: '' };
            const dm = await hosts.device(h.id); // dial → deviceForDial
            // lane device-allow-flags (design q-042 D5): a machine whose OWN allow list leaves `sessions` off runs no conversation
            // here — asked BEFORE the first setup act, so no tool, no session token, no account key or OAuth env ever travels
            // to it (the open itself is refused the same way; the device refuses regardless)
            { const off = await dm.refusalOf({ op: 'open-pipe-session', sid }); if (off) throw off; }
            // lane device-act-audit: the session's setup acts name WHO created it (the browser sign-in of the socket that asked —
            // ws-handler stamps it), else the spawn ladder itself
            const by = startedBy(ws, data);
            // B-9644 (主开发 r12253 item 21): ON A WINDOWS MACHINE the setup's home is its hello's own, with forward slashes («C:/Users/x»),
            // for EVERY file op and EVERY shell line below (the tools, the editor helper, the session token, the account key, the chmod
            // and register line, EDITOR, the token's read): the agent's file ops read Git Bash's «/c/Users/x» as «C:\c\Users\x», a folder
            // the shell never looks in. Every other system, and an agent whose hello names no home, keeps today's sh answer, its bytes.
            // Unmeasured on Windows until the real run of row B-9644
            const winHome = require('../hosts').windowsHomeOf((() => { try { return typeof dm.helloInfo === 'function' ? dm.helloInfo() : dm.status().info; } catch { return null; } })());
            const home = winHome || String((await dm.runCmd('sh', ['-c', 'printf %s "$HOME"'], { timeoutMs: 8000, by }))?.stdout || '').trim() || '/root';
            const bin = `${home}/.vibespace/bin`;
            const tokName = `.tok-${sid}`;
            let rf = null;
            if (integrationOn || needsClaudeLoginHelper) {
              await dm.fsMkdir(bin, { by });
              const toolDir = AGENT_BIN_DIR;
              const names = integrationOn
                ? require('../hosts').HostManager.agentTools() // static tools + plugin shims (Ph4)
                : ['vibespace-claude-subscription-login.mjs']; // PR #23: the login helper ships alone when Integration is OFF
              for (const n of names) {
                try {
                  const buf = fs.readFileSync(path.join(toolDir, n));
                  await dm.fsWrite(`${bin}/${n}`, buf, { by });
                } catch (e) {
                  if (needsClaudeLoginHelper && n === 'vibespace-claude-subscription-login.mjs') throw e;
                }
              }
            }
            if (integrationOn) {
              // fake `code` editor helper (remote Ctrl+G, B-2de8) — OUTSIDE the
              // PATH dir so it can't shadow a real vscode `code` on the device
              try {
                await dm.fsWrite(`${home}/.vibespace/editor/code`, fs.readFileSync(EDITOR_CMD), { by });
              } catch { }
              laidThere = true;   // from here the token file may lie there, whatever the device answers
              try { await dm.placeSecret(`${bin}/${tokName}`, Buffer.from(session.agentToken), { by }); }
              catch { await dm.fsWrite(`${bin}/${tokName}`, Buffer.from(session.agentToken), { by }); }
              // chmod: tools executable, token 0600, then register the hook in
              // the device's OWN claude/codex configs (its local CLI fires it)
              const agentNode = agentNodeOf((() => { try { return typeof dm.helloInfo === 'function' ? dm.helloInfo() : dm.status().info; } catch { return null; } })()); // B-b83c: the agent's own node (its hello said it) — read from memory (B-24e2's helloInfo)
              if (typeof rootFactsNow === 'function') await rootFactsNow();   // B-1425: the register helper's verdict on the root's TRUE facts (off the loop, bounded) — never an empty cache
              // B-1bdf unit 2a (主开发 r9179): the register's RECEIPT is kept on the session — «What it may use» says the sign-in notice is
              // on there ONLY from it (src/server/sign-in-notice.js thereOf: a hooks row AND its LOCALHOOKS line, r9243 (2)); the run is
              // BOUNDED (registerBounded, r9243 (1)): a run that failed, printed none or never answers is «not on there», by its words
              session._noticeThere = await require('../server/sign-in-notice.js').registerBounded(() => dm.runCmd('sh', ['-c',
                `chmod +x "${bin}"/vibespace-* "${bin}/agent-browser" "${home}/.vibespace/editor/code" 2>/dev/null; chmod 600 "${bin}/${tokName}"; `
                // same POSIX node finder as the ssh prelude (2.244.4 — a bare
                // `node` is unresolvable in dash/non-login shells on nvm hosts); the agent's own node FIRST when its hello said it
                + nodeFinder({ agentNode: !!agentNode })
                // the root verdict (src/server-root.js): no register on a refused root
                + (ownerWriteRefusal() ? 'true' : `[ -n "$VS_NODE" ] && "$VS_NODE" "${bin}/vibespace-hook-register.mjs" 2>/dev/null || true`)],
                // VIBESPACE_CLI_CONFIG rides the daemon's run-cmd env merge (no new
                // op, no capability bit — run-cmd predates this): the device's own
                // claude/codex configs get the managed keys too (design §6).
                { env: { VIBESPACE_CLI_CONFIG: cliConfigPlanB64(), ...(agentNode ? { VS_AGENT_NODE: agentNode } : {}) }, timeoutMs: 12000, by }));
              // VIBESPACE_API back-tunnel: a loopback port ON THE DEVICE whose
              // accepts ride the dial link back into our own server port.
              const net = require('net');
              rf = await dm.reverseForward({ port: 0, connectLocal: () => net.connect(require('../server/agent-listener.js').tunnelPort(PORT), '127.0.0.1') }); // lane lg-remote-hardening (D8b): the agent door, never the whole hub
              session._dialReversePort = rf.port;
            }
            // Account billing over the device link (B.3 tail, user directive
            // 2026-07-15: "oauth默认禁止搬运，api key可以"). Mirrors
            // remoteAccountEnv: an API KEY value ships via fsWrite into a 0600
            // file on the device, referenced by $(cat …) so the value never
            // enters any argv; a SUBSCRIPTION's OAuth creds are NEVER shipped
            // by default (§ban-safety — a sub token live from a device IP is an
            // impossible-travel/abuse signal), gated behind the SAME setting.
            // API key only (subscriptions are rejected upstream at the dial
            // branch). The value rides fsWrite into a 0600 file; $(cat …) keeps
            // it out of every argv.
            let acctAssign = '';
            if (spawnAccount && spawnAccount.secret && !spawnAccount._hostSubReady) {
              await dm.fsMkdir(`${home}/.vibespace`, { by }); // integration-OFF path skipped the bin mkdir
              const kf = `${home}/.vibespace/${spawnAccount.id}.key`;
              // place-secret op (2.298.0): atomic 0600 at open — the old
              // fsWrite-then-chmod pair left a mode-race window with the key
              // world-readable. Old daemons keep the legacy pair.
              try { await dm.placeSecret(kf, Buffer.from(spawnAccount.secret.value), { by }); }
              catch {
                await dm.fsWrite(kf, Buffer.from(spawnAccount.secret.value), { by });
                await dm.runCmd('sh', ['-c', `chmod 600 "${kf}"`], { timeoutMs: 6000, by }).catch(() => {});
              }
              acctAssign = acctSecretAssign(spawnAccount.secret.var, kf);
            }
            if (!integrationOn) return { envPairs: [], tokenAssign: acctAssign };
            return {
              // home is concrete here, so EDITOR can ride envPairs (shq-safe);
              // CLAUDE_WEBUI_PORT = the device back-tunnel (remote Ctrl+G)
              envPairs: [
                `VIBESPACE_API=http://127.0.0.1:${rf.port}`,
                `CLAUDE_WEBUI_PORT=${rf.port}`,
                `CLAUDE_WEBUI_SESSION_ID=${sid}`,
                `EDITOR=${home}/.vibespace/editor/code`,
              ],
              tokenAssign: acctAssign + `VIBESPACE_SESSION_TOKEN="$(cat "${bin}/${tokName}")" `,
            };
          };
          // Host-held subscription on a DIAL device (2.208.0): the device
          // already holds this account's creds dir (~/.vibespace/subs/<id>,
          // minted by an on-device login — 2.199.0) — a shell prefix
          // assignment points the CLI at it. NOTHING ships, so the §ban-safety
          // dial guards below must not reject it (they used to, with a
          // misleading "shipping not implemented" error). Empty otherwise.
          const dialAcctAssign = (spawnAccount?._hostSubReady && spawnAccount.remoteCreds)
            ? acctFolderAssign(spawnAccount.remoteCreds.envVar, `$HOME/.vibespace/${spawnAccount.remoteCreds.dirName}`) : '';
              // Pre-resume writer sweep over the DEVICE LINK (both roads: a chat's, and since B-fb3d a terminal's) — the ssh-only
              // cleanScript never ran for dial, so a pod-recreation-orphaned
              // pipe-session claude (setsid-detached, survives everything the
              // daemon does) raced every later resume as a second JSONL writer.
              // Never runs for an ATTACH to what still runs there (we adopt, not respawn: the callers' own gate) and
              // NEVER for a FORK (2.284.4, real incident: forking a LIVE
              // conversation SIGTERMed the parent's claude mid-turn — a fork
              // only READS the parent transcript and writes a NEW id's JSONL,
              // so a live parent writer is legitimate, not a corruption risk;
              // the resume-already-live guard exempts forks for the same
              // reason, which voids the "can only reach external writers"
              // assumption these sweeps were written under).
              // → null: refused, the socket is answered; else true
              const sweepBeforeResume = async () => {
                let sweepRefused = null;   // B-0bd4 U1 (r6722 (i)): an unproven writer there ⇒ the resume is refused by name (a later Resume sweeps again)
                if (data.resume && data.resumeId && !data.fork && /^[\w-]+$/.test(data.resumeId)) {
                  try {
                    const r = await sweepWriters(hosts, h.id, data.resumeId, { shq, execFileAsync, ...sweepOpts(h.id), empty: c.empty, press: pressed(ws, data), by: startedBy(ws, data) });
                    if (r.swept.length) session._resumeSwept = { host: h.name, pids: r.swept };
                    sweepRefused = sweepBlock(r, h.name);
                    sweepRefused = strangerRefusal(ws, sweepRefused, r);
                    sweepRefused = heldRefusal(r, sweepOpts(h.id).windowOf, data, h.name, ws) || sweepRefused;   // row B-449d: a living window's program there holds it open
                    // 主开发 r7941 (4): ADMITTED — a kept may-run record of this conversation goes now (never past an admitted Resume)
                    if (!sweepRefused) require('../server/boot-restore.js').dropMayRunNow((session && session.backend) || 'claude', data.resumeId, data._typedHere).catch(() => { });
                    if (!sweepRefused) startsAnew(c, c.rargs, r);   // row B-853f
                    hosts.invalidateDiscovery(h.id);
                  } catch (e) {
                    sweptByThen(session, h.name, e);
                    sweepRefused ||= endUnheard(data, h, e) || lookUnheard(ws, data, h, e);   // …nor for an automation's own start, whose window nobody reads (row B-de11)
                    if (!sweepRefused) {
                      console.warn('[dial] pre-resume cleanup failed (continuing):', (e && (e.code || e.name)) || 'error');   // its code: a refusal's sentence holds the machine's name
                      warnStart(session, sweepUnrun(h, e));
                    }
                  }
                  if (sweepRefused) { console.warn(`[dial] resume of ${data.resumeId} refused: ${sweepRefused.unnamed || sweepRefused.message}`); ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, ...sweepRefused, swept: session._resumeSwept || undefined })); return null; }
                }
                return true;
              };
              // THE LOOK FOR A CHAT'S RUN OF THIS CONVERSATION THAT STILL STANDS THERE (B-a69b), one for both kinds of start → null: none, or its end is asked for · { card }: refused ·
              // { sid }: a chat goes into it. The rule: src/spawn/line.js asksRun, runVerdict; a terminal's start attaches to none (`terminal`)
              const chatThere = async (o = {}) => {
                const press = pressed(ws, data); if (!asksRun(data, { press, ...o })) return null;
                const k = await hosts.findKeeperFor(h.id, data.resumeId, { backend, protectSids: sweepOpts(h.id).onOther?.(data.resumeId), press, by: startedBy(ws, data), ...endWaitOf(data, ws, h.name) }).catch(lookBroke);
                return runVerdict(k, { data, h, press, creator: ws, noBack: typeof SP.deviceChatRefusal === 'function', pays: await paysThere(k, data, runPays), ...o });   // (`chat()` below opens none of that harness here)
              };
              // A LOOK FOR A LIVING HOLDER (B-fb3d; dial-holds.js `find`) that lets nothing start, by its own words → true: the socket is answered
              const endAsked = HOLD.endAskedOf(data, { press: !(ws && ws._headless) });   // a person's press that says so: a Restart, a move to another account, the yes of the question about one nobody can reach
              const heldSays = (k) => {
                const no = (m) => { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, ...m })); return true; };
                if (k && k.refused) return no(k.refused);   // refused by name for good (its allow list, no shell on that Windows machine): its own words, never «retry in a moment»
                if (k && k.window) { return no({ code: 'resume-already-live', ...k.window, existingHostId: h.id, message: 'This conversation is already running in a live session — opening that instead of starting a second copy.' }); }
                if (k && k.coming) { return no({ code: 'resume-in-flight', message: 'This conversation is already being resumed — its window opens when that finishes.' }); }
                const at = HOLD.placeOf(h), there = (m) => (at.words ? { ...m, i18n: { ...m.i18n, words: at.words } } : m);   // a machine nobody named is no id in a sentence
                if (k && k.mayWrite) { const m = strangerRefusal(ws, sweepBlock({ unproven: [k.mayWrite], look: data._typedHere }, at.machine)); return no(m.i18n ? there(m) : m); }   // (row B-de11: to an automation in its own words)
                if (k && k.dark) { return no(there(holdDark(at.machine))); }   // the machine answered; what this hub owes there, or a record it kept, could not be read
                // it lives there and nobody asked for its end (主开发 r16737, r16746): refused by name, nothing started, nothing ended
                if (k && (k.held || k.lost)) { console.log(`[dial] the held terminal ${k.held || k.lost} runs ${String(data.resumeId).slice(0, 8)}${k.lost ? ' and no window can reach it' : ''} — nothing is started beside it`); return no(k.held ? HOLD.heldRuns(h, k.held, k.why) : HOLD.heldLost(h, k.lost)); }
                return k ? false : no(HOLD.heldMute(h));
              };
  async function terminal() {
            // TERMINAL-on-dial (B-0d70): the device runs claude/codex in a
            // node-pty via the daemon's open-session, proxied through the
            // DialSessionBridge (pty mode). Locally it's dtach → pty-wrapper →
            // vibespace-agentd-attach (pty/raw mode) — the exact `ssh -t`
            // shape, but over the dialed link. Live pty (no offset/replay);
            // pty-wrapper's REMOTE_RETRY respawns the attach on a link drop.
            // THE PROGRAM IS HELD BY dtach ON THE MACHINE (B-fb3d, 主开发 r15048; src/spawn/dial-hold.js): the config carries two specs —
            // `pty`, the one start, and `again`, the way back to the living holder, with no start command in it. A respawned attach
            // sends only the second (src/agentd/attach-cli.js), so no drop, hub restart or agent update starts the line again.
              if (!dialBridge || !agentdRemote) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, message: 'dial sessions not wired on this server' })); return; }
              // lane vault-e2e-password-fix-r2: the device's link token is the vault's — LOCKED ⇒ refused BY NAME before anything
              // is set up on the device (the page opens the vault's door on `vault_locked`)
              { const lw = typeof agentdRemote.lockedWhy === 'function' ? agentdRemote.lockedWhy('dial-' + h.deviceId) : null; if (lw) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, code: 'vault_locked', message: lw })); return; } }
              // Account billing on a device: API keys ship (below); a
              // host-HELD subscription uses the device's own creds dir (no
              // ship — dialAcctAssign); any OTHER subscription can't be
              // honored on a device (OAuth ship is off by default,
              // §ban-safety) — fail LOUD, don't silently bill the device's
              // own login (mirror the chat-dial guard).
              if (spawnAccount && !spawnAccount.secret && !dialAcctAssign) {
                ws.send(JSON.stringify(pairedLoginCard({ reqId: data.reqId, sessionId: id, h, account: spawnAccount, backend, byDefault: !data.accountId })));
                return;
              }
              // A RESUME FINDS THE LIVING HOLDER AND ATTACHES (B-fb3d), as a chat's finds its pipe session (chat() below): a held program
              // outlives its window, so a second one beside it would write the same conversation. Refused, nothing started, each by its own
              // words: the look not answered (the chat's); a live window of this hub holds it, or its window is still on its way back at this
              // start (the live guard's own two, src/ws-create.js: the page opens that window); a program there that may write it and could
              // not be judged or ended (the writer sweep's). None ⇒ the chat's writer sweep. AN ACCOUNT, picked or SAVED with the
              // conversation (the page sends both the same way): one this hub's own record says runs on that very account is attached to; any
              // other is refused by name, and so is one no window can reach (主开发 r16746: no start ends a program that lives unless a press
              // asked for that end: `endAsked`, or an end owed since). THE LIMIT: a NEW conversation of a CLI
              // with no lock file of its own is on no record — a codex one meets the sweep, which ends a held program no live window of this
              // hub holds and resumes the conversation; of a CLI with neither, one this hub still owes an end is ended there.
              // THE WAY BACK (主开发 r16712 / r16717): a press on the card of a program that runs there named its holder (`back`: src/ws-create.js took the
              // account off it). It attaches or is refused by name; no road below starts, sweeps or ends anything for it
              const back = data.heldSid || null; let heldSid = null;
              if (data.resume && data.resumeId && !data.fork && dialBridge.holds && /^[\w-]+$/.test(data.resumeId)) {
                // an end of that program is still out (a Terminate whose window went by itself meanwhile): waited for, and the window that waits says so (row B-ce17)
                const k = await dialBridge.holds.find(h.id, data.resumeId, { by: startedBy(ws, data), backend, account: data.accountId || null, back, end: endAsked, ...endWaitOf(data, ws, h.name) });
                if (heldSays(k)) return;
                if (k.sid) { heldSid = data.keeperSid = k.sid; console.log(`[dial] the held terminal ${k.sid} runs ${data.resumeId.slice(0, 8)} — attaching, nothing started`); }
                if (k.sid) {   // the program's own account, and that its start left the instance's mode arguments out (row B-4492), as this hub has them on record, or not known; what else it runs with nobody has read: never this start's
                  session._accountId = k.account || null; session._billingHow = null; session._oatRoad = null; session._oatGen = null; session._authAtSpawn = k.own ? 'remote-global' : null; session._valuesNotKnown = k.own ? 'own-login' : true; session._argsLeftOut = k.argsLeft === true || null;
                  session._permissionMode = null; session._effort = null; session._modelOrigin = null; session._effortOrigin = null;
                }
              }
              if (back && !heldSid) {
                console.log(`[dial] no program there runs ${String(data.resumeId).slice(0, 8)} any more — the way back is refused, nothing started`);
                ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, ...HOLD.heldGone(h) })); hosts.invalidateDiscovery(h.id); return;   // its card is drawn anew
              }
              // A CHAT OF THIS CONVERSATION THAT STILL RUNS THERE (主开发 r16850) is not started beside either, and the sweep below would END it: refused by name, with its two ways
              if (!heldSid) { const run = await chatThere({ terminal: true }); if (run) { ws.send(JSON.stringify({ ...run.card, sessionId: id })); return; } }
              if (!heldSid && hasWriterSweep(backend) && (await sweepBeforeResume()) === null) return;
              // shell terminal: run the DEVICE user's own login shell, not the
              // basename of OUR spawn command (the pod's $SHELL is bash — a Mac
              // zsh user got bash + Apple's chsh nag, real report). $SHELL may
              // be absent under launchd → fall back to the account's UserShell
              // (macOS dscl) → zsh → bash. S0 is resolved in the shellCmd
              // preamble; rcmd0 just execs it.
              // the LOCAL shell's answer is LOCAL (lane cli-shell-truth r3): the CLI's configured NAME, never a local path's basename
              const rcmd0 = SP.loginShell ? '"$S0"' : (ctx.cliCmds?.remoteName ? ctx.cliCmds.remoteName(backend, spawnCmd) : (spawnCmd.includes('/') ? path.basename(spawnCmd) : spawnCmd));
              const rcmd1 = SP.loginShell ? rcmd0 : (rcmd || rcmd0); // B-69ec: the device's own login shell's program (ws-create asked it), else the name
              // THE LADDER is spelled ONCE (src/login-shell.js S0_SH — the hub's own CLI ask reads the same rungs; test-cli-env
              // runs this string under sh against pickLoginShell on the same inputs).
              const shellResolve = SP.loginShell ? S0_SH : '';
              let oweBack = null;   // what owes the held program's end again, once this window took it
              try {
                lays();
                // A tool/tunnel setup error degrades to bare env, EXCEPT when
                // an API key must be placed — a swallowed failure would run the
                // session on the device's own login = wrong billing (review).
                // Skipped whole where a held program is met again: it keeps the environment it started with (as a chat's pipe-ATTACH)
                const da = heldSid ? { envPairs: [], tokenAssign: '' } : await deviceAgentSetup(h, id).catch((e) => {
                  if ((spawnAccount?.secret && !spawnAccount._hostSubReady) || needsClaudeLoginHelper) throw e; // held billing rides dialAcctAssign — only a real key placement failure (or the required login helper, PR #23) is fatal
                  console.warn('[dial] agent setup degraded:', e.message); if (integrationOn && refusedByName(e)) toolsUnlaid(session, h); return { envPairs: [], tokenAssign: '' };
                });
                // B-460d's remainder: it starts below ITS machine's agent — the hub's SAME verdict with that machine's own nice
                // program (its hello's nicePath); an older agent, none there, the setting off ⇒ the release's spec and today's fact
                const devPri = heldSid ? null : SPRI.devicePriorityFor({ serverSetting, hello: await deviceHello(), machine: h });
                // tools PATH only while integrated — leftover tools from an
                // earlier ON spawn must not be name-resolvable in a pristine one
                const shellCmd = buildRemoteExec({
                  cwd, shq,
                  pre: buildRemoteShellPrelude({ toolsOnPath: integrationOn, withNodeFinder: integrationOn }),
                  browser: spawnBrowserPre,
                  resolve: shellResolve, tokenAssign: da.tokenAssign, acctEnv: dialAcctAssign,
                  parts: [...da.envPairs.map(shq), ...spawnEnvPairs.map(shq), rcmd1, ...(SP.loginShell ? ['-l'] : spawnArgs.map(shq))],
                });
                // lane vault-e2e-password-fix-r2: NO TOKEN in this file — the attach asks the hub for its link token at every
                // (re)start (src/agentd/attach-cli.js askLinkToken; `hub` = where), holding it in memory only
                const holdSid = heldSid || id, screen = { cwd, env: { TERM: 'xterm-256color', COLORTERM: 'truecolor' }, cols: 120, rows: 30 };
                const again = { ...HOLD.againSpec({ sid: holdSid }), ...screen };
                const bridgePort = await dialBridge.ensure({ sid: id, deviceId: h.deviceId });   // after the setup: a bridge whose window is not live within minutes is given up
                // this window holds it now: no owed end may meet it. Not cleared on disk ⇒ nothing is opened (the program would be ended under it); a start that fails below owes it again. An id made just now can owe nothing
                if (heldSid && dialBridge.holds && !(oweBack = await dialBridge.holds.take(holdSid, h.deviceId))) { heldSays({ dark: true }); return; }
                const cfg = {
                  tcp: { port: bridgePort },
                  hub: { port: PORT },
                  sid: id,
                  version: require('../../package.json').version,
                  hold: { sid: holdSid, resumable: dialBridge.holds ? dialBridge.holds.resumableOf(backend) : !SP.loginShell, kept: !!heldSid },   // who can find it again once its window is gone for good (src/server/dial-holds.js); kept: the program was there before this window
                  pty: heldSid ? again : { ...withPriority(HOLD.startSpec({ sid: id, conversationId: data.resume && !data.fork ? data.resumeId : '', command: shellCmd }), devPri.priority), ...screen },
                  again,
                };
                ensureDir(agentdRemote.agentdDir);
                const cfgFile = path.join(agentdRemote.agentdDir, 'session-' + id + '.json');
                session._agentdCfgFile = cfgFile;   // named before it is written: a write that breaks off may leave a piece of it
                fs.writeFileSync(cfgFile, JSON.stringify(cfg), { mode: 0o600 });
                spawnCmd = NODE_CMD;
                spawnArgs = [agentdRemote.attachBundle, '--config', cfgFile];
                spawnEnvPairs = [];
                spawnCwd = os.homedir();
                session.host = h.id;
                session.hostName = h.name;
                session._agentdSession = true;
                session._dialDeviceId = h.deviceId;
                session._bridgePort = bridgePort;
                session._cpuNice = heldSid ? null : devPri.fact;   // B-460d's remainder: THIS machine's fact — ws-create keeps a paired start's own; a held program met again states none, as an adopted chat
                session.keeperSid = heldSid || id;   // the holder's id on the machine: what a Terminate asks it to end
                if (heldSid) session._startedByKey = null;   // …attached to a program that runs already: who started that one is not known (r16359, r16687)
                if (!heldSid) hosts.askDtach?.(h.id);   // what its start is about to look for there is read anew for the machine's row; nothing waits for it
              } catch (e) {
                if (oweBack) await oweBack();
                ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, message: `dial terminal failed: ${e.message} (is the device online?)` })); return;
              }
              // fall through to the shared pty-wrapper/dtach spawn tail
    return { ...answer(), takeBack };
  }
  async function chat() {
              // Graduation B.2/B.3: the session runs as a persistent PIPE
              // SESSION in the DIALED-IN device's daemon; the attach child
              // reaches it through the server's loopback mux proxy
              // (DialSessionBridge) — the dial link lives inside this process,
              // unreachable to a child directly. B.3 ports the ssh-coupled
              // agent prelude to DEVICE FS OPS: tools + token via fsWrite, the
              // VIBESPACE_API back-tunnel via reverseForward, hook registration
              // via runCmd — so vibespace-status/task/ask work on the device.
              if (!dialBridge || !agentdRemote) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: 'dial sessions not wired on this server' })); return; }
              // lane vault-e2e-password-fix-r2: LOCKED ⇒ refused by name (the device's link token is the vault's)
              { const lw = typeof agentdRemote.lockedWhy === 'function' ? agentdRemote.lockedWhy('dial-' + h.deviceId) : null; if (lw) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, code: 'vault_locked', message: lw })); return; } }
              // A harness may declare CHAT over a byte pipe unwired (codex, B-0588, same as the
              // ssh path): the codex-chat-wrapper speaks JSON-RPC to a local
              // codex app-server, not to the pipe-relayed device one. Fail
              // LOUD rather than blank. Codex TERMINAL on dial works (TUI over
              // the pty path); claude chat works.
              if (typeof SP.deviceChatRefusal === 'function') { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: id, message: SP.deviceChatRefusal(h.name) })); return; }
              // A selected SUBSCRIPTION account can't be honored on a device
              // (OAuth shipping is off by default — §ban-safety) — fail loudly
              // rather than silently billing the device's own login (the ssh
              // path fails the same way). API keys are shippable (below);
              // host-HELD logins use the device's own creds dir (dialAcctAssign).
              if (spawnAccount && !spawnAccount.secret && !dialAcctAssign) {
                ws.send(JSON.stringify(pairedLoginCard({ reqId: data.reqId, h, account: spawnAccount, backend, byDefault: !data.accountId })));
                return;
              }
              // pipe-ATTACH (B-4058 dial edition, audit #11/#47): the card
              // carried a live device pipe sid — reattach to the SURVIVING
              // device-side claude from byte 0 (full replay rebuilds the view)
              // instead of spawning a second writer onto the same JSONL. No
              // spawn spec in the cfg ⇒ attach-pipe-session (never spawns).
              let dialKeeperSid = data.keeperSid && /^[\w-]+$/.test(data.keeperSid) ? data.keeperSid : null;
              // Dial discovery carries no pipe sids, so a plain sidebar resume
              // never arrives with keeperSid — probe the device's pipe-session
              // store directly and ADOPT a surviving claude over respawning.
              // A TERMINAL OF THIS CONVERSATION THAT STILL RUNS THERE (B-fb3d) is not started beside, and the sweep below would END it: a chat that anybody asks for (the
              // history window's Resume, a reply in For you, «Resume all», a wake) is refused by name. One whose end is owed, or that this very press asks to end, is ended first, by its record
              const heldThere = async () => {   // → true: the socket is answered
                if (!dialKeeperSid && data.resume && data.resumeId && !data.fork && dialBridge?.holds && /^[\w-]+$/.test(data.resumeId)) {
                  const k = await dialBridge.holds.find(h.id, data.resumeId, { by: startedBy(ws, data), backend, look: true, end: endAsked, ...endWaitOf(data, ws, h.name) });
                  if (!(k && k.refused && k.refused.code === 'windows_no_shell') && heldSays(k)) return true;   // (no shell on that Windows machine: it holds no terminal either)
                }
                return false;
              };
              // WHERE BOTH STAND (a terminal that went over to this conversation by itself, beside its chat), each is asked about, and a yes is about one: a held terminal is ended at once,
              // by its record, a chat's run by the sweep alone, once both looks let the start go. So a start that goes into no run there asks for the terminal FIRST, as a terminal's own does:
              // the other way round each yes was met by the other one's refusal, and nothing was ever ended
              const heldFirst = !!endAsked || !goesInto(data);
              // …A START THAT NAMES AN ACCOUNT may yet go into the run there, where that run is on the very one (`onThatLogin`; row B-8604, r16850). That is known of a run and of nothing else, so
              // the run is looked for before the terminal is asked about, and the one answer serves both: gone into, the terminal beside it is left alone, as with no account; else it is said first, as ever.
              // With no account a run that is met answers the start by itself, and the terminal is asked about only where none is
              let run = endAsked ? undefined : await chatThere();
              if (!(run && (run.sid || !heldFirst)) && await heldThere()) return;
              // B-a69b (主开发 r16767 / r16770): asked of a create WITH an account too: a run that stands is refused by name, never swept, unless a person's press
              // asked for its end (`chatThere`). …And asked again where none was met before the wait for an end (thirty seconds at the most): the sweep below acts on what stands there now (主开发 r17014)
              if (run === undefined || (!run && endWaited(data))) run = await chatThere();
              if (run && run.card) { ws.send(JSON.stringify(run.card)); if (run.card.code === 'held-gone') hosts.invalidateDiscovery(h.id); return; }
              if (run) { dialKeeperSid = data.keeperSid = run.sid; data._wentInto = true; data._paysThere = run.pays; console.log(`[dial] live pipe session ${run.sid} holds ${data.resumeId.slice(0, 8)} — attaching instead of spawning a second writer`); }
              if (!dialKeeperSid && (await sweepBeforeResume()) === null) return;   // never for a pipe-ATTACH (above, beside its text)
              try {
                lays();
                const bridgePort = await dialBridge.ensure({ sid: id, deviceId: h.deviceId });
                // Tool/token/tunnel setup degrades to bare env on error (session
                // still runs); the API-key ship inside is NOT degradable — a
                // write failure throws out of the try and fails the create.
                // Skipped entirely on pipe-ATTACH: the surviving claude keeps
                // its original env, and a fresh reverseForward here would leak
                // an unused device port per attach.
                const da = dialKeeperSid ? { envPairs: [], tokenAssign: '' } : await deviceAgentSetup(h, id).catch((e) => {
                  if ((spawnAccount?.secret && !spawnAccount._hostSubReady) || needsClaudeLoginHelper) throw e; // wrong billing / a required login helper must fail, not silently degrade (held rides dialAcctAssign — placement can't fail)
                  console.warn('[dial] agent setup degraded:', e.message); if (integrationOn && refusedByName(e)) toolsUnlaid(session, h); return { envPairs: [], tokenAssign: '' };
                });
                // B-460d's remainder: it starts below ITS machine's agent — the hub's SAME verdict with that machine's own nice
                // program (its hello's nicePath); an older agent, none there, the setting off ⇒ the release's spec and today's fact
                const devPri = dialKeeperSid ? null : SPRI.devicePriorityFor({ serverSetting, hello: await deviceHello(), machine: h });   // r705 (4): an adopted start sends no spec — no hello asked
                // tools PATH only while integrated (see the pty branch note)
                const shellCmd = buildRemoteExec({
                  cwd, shq,
                  pre: buildRemoteShellPrelude({ toolsOnPath: integrationOn, withNodeFinder: integrationOn }),
                  browser: spawnBrowserPre,
                  tokenAssign: da.tokenAssign, acctEnv: dialAcctAssign,
                  parts: [...da.envPairs.map(shq), ...spawnEnvPairs.map(shq), rcmd, ...rargs.map(shq)],
                });
                const cfg = {   // NO TOKEN (lane vault-e2e-password-fix-r2) — the attach asks the hub (`hub`) at every (re)start
                  tcp: { port: bridgePort },
                  hub: { port: PORT },
                  sid: dialKeeperSid || id,
                  version: require('../../package.json').version,
                  // cwd runs ON THE DEVICE — send the resolved device cwd, not
                  // this server's homedir (a path absent on the device). The
                  // daemon also falls back to HOME if it still doesn't exist.
                  ...(dialKeeperSid ? {} : { spawn: { ...withPriority({ cmd: 'sh', args: ['-lc', shellCmd] }, devPri.priority), cwd } }),
                };
                ensureDir(agentdRemote.agentdDir);
                const cfgFile = path.join(agentdRemote.agentdDir, 'session-' + id + '.json');
                session._agentdCfgFile = cfgFile;   // named before it is written: a write that breaks off may leave a piece of it
                fs.writeFileSync(cfgFile, JSON.stringify(cfg), { mode: 0o600 });
                spawnCmd = NODE_CMD;
                spawnArgs = [agentdRemote.attachBundle, '--config', cfgFile, '--offset', '__VS_OFFSET__'];
                spawnEnvPairs = [];
                spawnCwd = os.homedir();
                session.host = h.id;
                session.hostName = h.name;
                session._agentdSession = true;
                session._dialDeviceId = h.deviceId;
                session._bridgePort = bridgePort;
                session._cpuNice = dialKeeperSid ? null : devPri.fact;   // a fresh start's fact; an ADOPTED one states none (no row): its child keeps the priority it started with, which this create cannot read
                // the pipe sid the kill path must target (attach-adopted
                // sessions keep the SURVIVING sid, not the fresh webui id)
                session.keeperSid = dialKeeperSid || id;
                if (dialKeeperSid) session._startedByKey = null;   // …attached to a process that runs already: who started that one is not known (r16359)
              } catch (e) {
                ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: `dial session failed: ${e.message} (is the device online?)` })); return;
              }
    return { ...answer(), takeBack };
  }
  return { terminal, chat };
}

module.exports = {
  id: 'dial',
  shipsLogins: false, // no road here carries a sign-in (an API key's value goes, place-secret): the create asks the device's own sign-in first (B-a69b)
  terminal: (c) => dialLadder(c).terminal(),
  chat: (c) => dialLadder(c).chat(),
};
