/**
 * THE LOCAL SPAWN LADDER (decoupling wave 2b, lane dc-seams-server, 2026-10-05) — one member of the
 * spawn-ladder registry (src/spawn/index.js `spawnFor(host)`; docs/design-cs-unification.md
 * "Remaining 2"). A create with no hostId (this machine, device #0): the passive usage
 * statusline of a terminal and the pre-resume writer sweep over device #0. The spawn line itself
 * is ws-create's shared tail (dtach, or the R6 daemon pipe for a chat).
 * MOVED VERBATIM out of src/ws-create.js's createBody (the lines below keep their indentation there,
 * so `git diff --color-moved` / `git blame -C` show a move): the closures it captured arrive as the
 * ladder context `c` (ws-create `ladderCtx`), the four spawn-line `let`s it assigned are its answer.
 * A ladder ANSWERS {spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd} for ws-create's shared dtach /
 * pipe spawn tail, or undefined once it has answered the socket itself (the old `return;` that
 * ended the create — ws-create returns on it). No `break;` crosses the seam (a stray one would be a
 * SyntaxError here, not a silent change of the do{}while(0) exit).
 */
const { sweepWriters, sweepBlock } = require('../writer-sweep');   // B-0bd4 U1: sweepBlock — a resume beside an unproven writer is refused by name
const { inTerminalRefusal } = require('../window-standing.js');   // row B-0848
const { capsOf } = require('../backend-caps.js');
const { hasWriterSweep, heldRefusal } = require('../resume-store'), { refusedByName } = require('../device-acts.js');
const { strangerRefusal } = require('../resume-line.js'), { startsAnew, lookUnheard, sweptByThen } = require('./line.js');   // PURE (row B-de11): an automation's own start ends nobody
/** …and WHO LOOKS on this machine where its own device daemon did not come up at the boot (a start goes on by its pty then), or came up and answers no more: a plain shell. An answer that was cut at its bound is one: nobody is asked behind it, nor behind a refusal by name.
 *  A person's sweep is left out there, as ever, but where its answer decides what is started (`empty`, row B-853f) */
const lookBy = (hosts, look, run) => {
  if (!look || typeof run !== 'function') return hosts;
  const byShell = async (cmd, args, { timeoutMs }) => { try { return { stdout: await run(cmd, args, { timeout: timeoutMs, encoding: 'utf-8', env: require('../agent-env.js').serviceEnv(process.env) }) }; } catch (e) { if (e && e.signal) return { stdout: e.stdout, signal: e.signal }; throw e; } }, shell = { runCmd: byShell };   // (cut at its bound: with whom it had named by then)
  if (typeof hosts.connectedDevice === 'function' && hosts.connectedDevice(null) === null) return { deviceBounded: async () => shell };
  const orShell = (asked, then) => asked.catch((e) => { if (refusedByName(e)) throw e; return then(); });
  return { deviceBounded: (id, ms) => orShell(hosts.deviceBounded(id, ms).then((dm) => ({ runCmd: (cmd, args, o) => orShell(dm.runCmd(cmd, args, { ...o, by: o.by }), () => byShell(cmd, args, o)) })), () => shell) };
};

const credsOf = (backend) => { try { return require('../harnesses').get(backend).creds || null; } catch { return null; } };   // (a plain shell has no harness)

async function prepare(c) {
  const { ctx, data, backend, SP, sessionMode, session, spawnAccount, sweepOpts, usageEnvPairs } = c;
  const { hosts, USAGE_STATUSLINE_CMD, userStatuslineCmd, activeSessions } = ctx;
  let { spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd } = c;
  const answer = () => ({ spawnCmd, spawnArgs, spawnEnvPairs, spawnCwd });
          // PASSIVE usage capture (§ban-safety): for LOCAL CLAUDE TERMINAL
          // sessions (a statusLine only renders in the TUI — chat/stream-json
          // has none), inject a statusLine command that harvests the CLI's OWN
          // 5h/7d rate_limits into data/usage-cache/. This is why VibeSpace
          // makes NO background /api/oauth/usage calls with subscription
          // tokens. Merged into any existing --settings (e.g. ultracode) so
          // there's ONE flag. The harness gate (spawn.statusline) is load-bearing: only the claude
          // CLI understands --settings — appending it to `zsh -l` (shell
          // terminals, incl. the Manage-Agents update/login helpers) or codex
          // made them exit instantly ("terminated").
          // Deliberately NOT gated by the Integration master switch (2.190.1,
          // user decision): the statusline is never model-visible — it renders
          // in the TUI and writes usage-cache locally. The switch scopes to
          // AGENT-VISIBLE integration only (hooks/context/tools); billing env
          // is likewise exempt.
          if (typeof SP.statusline === 'function' && sessionMode === 'terminal' && !data.hostId && USAGE_STATUSLINE_CMD) {
            try {
              spawnArgs = SP.statusline(spawnArgs, USAGE_STATUSLINE_CMD);
              // A POOLED spawn attributes usage to the real TARGET account, not
              // the pool: the statusline cache + quota popup are per-account.
              // The old comment here claimed "the target is fixed for this
              // process's lifetime anyway (a hot re-point is a known
              // attribution seam handled by the ledger's time-based records)".
              // It was wrong on both halves (2026-09-07): the CLI re-reads the
              // credential file on the re-point's mtime bump, and the STATUSLINE
              // cache is not the ledger — nothing re-attributed it by time, so
              // every later reading of a hot-switched terminal session landed on
              // the member it started on. The link itself is the slot, so ship
              // its PATH and let the statusline resolve it per write.
              const acctKey = spawnAccount?.poolTarget || spawnAccount?.id || '__global__';
              const orig = (userStatuslineCmd && await userStatuslineCmd({ unread: (why, seq) => { const W = require('../settings-file-words.js').STATUSLINE_UNREAD_WORDS; try { return ctx.serverNotice?.(`statusline-unread-${seq}`, W.replace('{why}', () => why), { level: 1, i18n: { key: W, params: { why } }, journal: require('../account-pool-auto.js').journalTextOf(why, 200) }) || 0; } catch { return 0; } } })) || '';   /* B-ae8c step two (L1): why, by its code */   // r2345 (b): off the loop, through the runner's guard (≤ 2 s); r2513 (2) / r2592 (1): a start without the person's statusLine says so — the pages it reached are handed back (0: no one saw it, said again at the next start), a fresh name each silent spell
              usageEnvPairs.push(`VIBESPACE_ACCOUNT_KEY=${acctKey}`);
              // resolveForSpawn NAMES the credential symlink (`linkPath`) — the
              // per-session plan-C link, else the pool default. Not derived
              // from localEnv here: the consumer must not guess which key of a
              // spawn env happens to hold the slot.
              if (spawnAccount?.pooled && spawnAccount.linkPath) usageEnvPairs.push(`VIBESPACE_ACCOUNT_LINK=${spawnAccount.linkPath}`);
              if (orig) usageEnvPairs.push(`VIBESPACE_ORIG_STATUSLINE=${orig}`);
            } catch {}
          }
          // ── LOCAL pre-resume writer sweep (CS separation, 2.276.0) ──
          // The SAME invariant the remote paths have enforced since B-4058:
          // no other process may still be writing this conversation. Local
          // never had it — not because local is safe (a claude running in an
          // external terminal holds the transcript exactly the same way) but
          // because the incident that motivated the sweep happened remotely,
          // and the local twin is the one nobody exercises. Now hostId is a
          // parameter: the identical script runs over device #0.
          // The live-session case is already refused earlier (2.179.0
          // resume-already-live) — EXCEPT forks, which that guard exempts by
          // design (branching a live conversation is legitimate). A fork must
          // therefore skip the sweep too: its resume target is the live
          // parent's own conversation, and sweeping it SIGTERMs the parent
          // mid-turn (2.284.4, real incident on this very machine — the fork
          // writes a NEW id's JSONL, so there is no double-writer to prevent).
          // Codex too (P1): `thread/resume` reuses the thread id, and a codex
          // app-server holds its rollout open for its lifetime — a `codex
          // resume <id>` TUI in an external terminal is exactly the local
          // double-writer the claude leg exists for.
          let sweepRefused = null;
          if (data.resume && data.resumeId && !data.fork && !data.hostId && !data.keeperSid
              && hasWriterSweep(backend) && /^[\w-]+$/.test(data.resumeId) && hosts) {
            try {
              // shq is defined in the remote branches' scope, not here — the
              // undefined ref was swallowed by this catch and the local sweep
              // NEVER ran (caught in a fleet console ring: "sweep skipped:
              // shq is not defined"). Inline the same quoting.
              const shqL = (v) => `'${String(v).replace(/'/g, `'\''`)}'`;
              const known = !capsOf(backend).terminalRecord || await require('../server/window-standing.js').current().askPrograms();   // row B-0848: which programs the open terminals run; where that could not be read the sweep ends none, and one that runs this conversation refuses the start (sweepBlock)
              const r = await sweepWriters(lookBy(hosts, sweepOpts(null).look || c.empty, c.execFileAsync), null, data.resumeId, { shq: shqL, connectMs: 8000, ...sweepOpts(null), empty: c.empty, ...(known ? {} : { protectPids: null }) });
              if (r.swept.length) session._resumeSwept = { host: 'this machine', pids: r.swept };
              // row B-0848: an open terminal's program runs it: left running, and the start is refused by the words of that terminal
              const inside = (r.refused || []).find((x) => x.why === 'in-terminal'), w = inside && (sweepOpts(null).protectPids || []).find((p) => String(p.pid) === inside.pid), own = w && activeSessions && activeSessions.get(w.id);
              if (own) { try { await require('../server/window-standing.js').current().askNow(w.id, own); } catch { } }   // (that window did not know it yet: it is asked before the refusal is answered)
              sweepRefused = sweepBlock(r, 'this machine');   // B-0bd4 U1 (r6722 (i)): an unproven writer here ⇒ the resume refused by name
              sweepRefused = strangerRefusal(c.ws, sweepRefused, r);   // …to an automation in its own words
              if (inside) sweepRefused = inTerminalRefusal({ id: data.resumeId, name: data.sessionName, window: own && own.name, inId: own ? w.id : null });
              sweepRefused = heldRefusal(r, sweepOpts(null).windowOf, data, 'this machine', c.ws) || sweepRefused;   // row B-449d: …by the file it holds
              // 主开发 r7941 (4): ADMITTED — a kept may-run record of this conversation goes now (never past an admitted Resume)
              if (!sweepRefused) require('../server/boot-restore.js').dropMayRunNow((session && session.backend) || 'claude', data.resumeId, data._typedHere).catch(() => { });
              if (!sweepRefused) startsAnew(c, spawnArgs, r);   // row B-853f
            } catch (e) {
              // Local device daemon down ⇒ legacy behaviour (no sweep), which
              // is what every release before this one did — warn, never block.
              // …but an automation's own start waits for an answer (row B-de11)
              sweptByThen(session, 'this machine', e);
              sweepRefused ||= lookUnheard(c.ws, data, null, e);
              if (!sweepRefused) console.warn('[session] local pre-resume sweep skipped:', e.message);
            }
            if (sweepRefused) { console.warn(`[session] resume of ${data.resumeId} refused: ${sweepRefused.unnamed || sweepRefused.message}`); c.ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, sessionId: c.id, ...sweepRefused, swept: session._resumeSwept || undefined })); return null; }   // the socket answered: no spawn line
          }
          // row B-449d: THE HARNESS'S OWN LAST WORD before a program begins in an account's home, or a model provider's, on this computer (Codex: one folder of locks for all of them). Bounded, and it refuses no start
          const creds = credsOf(backend), home = creds && typeof creds.readyHome === 'function' && creds.homeEnvVar && spawnAccount && spawnAccount.localEnv && spawnAccount.localEnv[creds.homeEnvVar];
          if (home) await creds.readyHome({ home, id: spawnAccount.id || 'an account' });
  return answer();
}

module.exports = {
  id: 'local',
  hostless: true, // the member for a create that names no host
  terminal: prepare,
  chat: prepare,
};
