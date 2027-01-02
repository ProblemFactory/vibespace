'use strict';
// Codex harness descriptor (S1).
const { BACKEND_CAPS } = require('../backend-caps');
const { HARNESS_SETTINGS } = require('../harness-settings'); // PURE: THE declared settings table (design-harness-settings §2)
const { cliConfigFile } = require('../harness-config');       // SHARED: the descriptor-side file objects over the table's `files`
const { CodexAdapter } = require('../adapters/codex');
const { codexTakenBack, codexFileIdOf, codexThreadIdOf, codexLaterFile } = require('../discovery-facts');
/** B-437e unit 1 B3: WHICH FILE OF A PAIRED MACHINE's CONVERSATION IS FETCHED NEXT, picked here from the names it listed (never by its sort):
 *  with no `base` the present file — null: it was never taken back; else the file that `base` names (the history_base in the head of the copy
 *  in hand), `holds` = how much of it the history takes (Codex writes to no earlier file again: a copy that has that much is whole). null: its first file, which every fetch asks
 *  for itself, or one that machine does not list. A name is taken only in Codex's own closed form: it goes into a command and a path. */
const LATER_NAME = /^rollout-\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-([0-9a-f-]{36})_[0-9a-f-]{36}\.jsonl(?:\.zst)?$/;
const laterNames = (id, names) => names.map((p) => p.slice(p.lastIndexOf('/') + 1)).filter((n) => (LATER_NAME.exec(n) || [])[1] === id);
function laterRemoteFile(id, names, base = null) {
  const files = laterNames(id, names);
  const want = base ? files.find((n) => codexFileIdOf(n) === base.fileId) : files.reduce((a, n) => (!a || codexLaterFile(n, a) ? n : a), null);
  if (!want) return null;
  const name = want.replace(/\.zst$/, '');
  return { findExpr: `-maxdepth 5 -type f \\( -name "${name}" -o -name "${name}.zst" \\)`, cacheRel: path.join('codex', name), holds: base ? base.endOffset : null };
}
/** Codex's folders on this machine (row B-333c, a deletion's question): the one that the list reads, the one the environment names, and each added account's, whose records are a link to the first one's while its archive may be its own */
const codexHomes = async (dataDir) => [...new Set([path.join(os.homedir(), '.codex'), ...(process.env.CODEX_HOME ? [process.env.CODEX_HOME] : [])]), ...(dataDir ? await fs.promises.readdir(path.join(dataDir, 'codex-subs')).catch((e) => { if (e && e.code === 'ENOENT') return []; throw e; }) : []).map((n) => path.join(dataDir, 'codex-subs', n))];
/** what the head of a copy names as the file it goes on from (null: nothing before it; undefined: a head that cannot be read here) */
async function copyBase(copy) {
  if (!COPY_BASES.has(copy)) {
    const { base, unread } = await transcriptWorkerCall('goesOnFrom', { backend: 'codex', fp: copy }, (e) => { throw e; });
    if (unread) return undefined;
    keepBounded(COPY_BASES, copy, base);
  }
  return COPY_BASES.get(copy);
}
const COPY_BASES = new Map();   // a copy's path → what its head names (null: nothing before it). A head is written once, so each copy's is asked for once, not at every fetch; a file replaced under its name is asked for again (`replaced`)
const { keepBounded, findCodexSessionJsonlPath, findCodexSessionJsonlPathAsync, codexRolloutLookupAsync, codexFileLookup, codexFileLookupAsync, knownCodexRolloutPath, codexConversationFiles, knownCodexFiles, noteCodexRollout, codexRolloutPlaces, noteCodexPlace, noteCodexNotFetched, extractCodexThreadMeta, lastCodexTurnContextAsync, codexThreadOwnFolderAsync, transcriptWorkerCall } = require('../adapters/codex');
const { CodexMessageManager } = require('../codex-message-manager');
const codexStore = require('../codex-session-store');
const codexThreadRead = require('../codex-thread-read');
/** the ids a conversation took over, as these files of it name them (the wrapper's `forked_from`), the first file's before the present one's */
const chainOf = (...fps) => [...new Set(fps.filter(Boolean).flatMap((fp) => extractCodexThreadMeta(fp).forkedFrom || []))];
const { sweepSharedFns, sweepSharedRun, parentShellFn, fdScanShellFns, cliIdentityShellFns } = require('../writer-sweep');
// the Codex programs that hold THIS conversation's history open ($RID), each handed to the sh function `act`
const holderLegs = (act) => `if [ -d /proc/1 ] || [ -d /proc/self ]; then
  for pid in $(vs_fd_pids "/rollout-[^_/]*-$RID(_[0-9A-Fa-f-]+)?[.]jsonl"); do
    vs_is_cli "$pid" codex || continue
    ${act} "$pid"
  done
elif command -v lsof >/dev/null 2>&1; then
  find "$HOME/.codex/sessions" \\( -name "rollout-*-$RID.jsonl*" -o -name "rollout-*-\${RID}_[0-9A-Fa-f]*.jsonl*" \\) 2>/dev/null | while read -r J; do
    for pid in $(lsof -t -- "$J" 2>/dev/null); do
      vs_is_cli "$pid" codex || continue
      ${act} "$pid"
    done
  done
fi`;
/** WHICH RUN OF VIBESPACE'S OWN IS THIS CONVERSATION'S (B-a69b; a part of src/writer-sweep.js runLookScript, whose `$RID` and `$runs` it reads): a chat BORN on a machine
 *  names its thread nowhere in that machine's record of it (its start line had none to name), and Codex keeps no lock file. So it is known as the sweep above knows
 *  a writer, by the history it holds open, and the run is the one whose record names a parent of that program: never the mark in its environment, which a start
 *  without the agent tools does not carry and which every program an agent starts inherits. A Codex started by a tool inside a run is none of VibeSpace's (another Codex
 *  stands above a program that is none). One line, `<transport>|<sid>|held`, or `|part`: a helper's thread, which that run holds beside its own; then whose login that run is
 *  on, by its record (`vs_rec_acct`, the look's). It only reads */
const codexRunHolder = `cxruns=$(printf '%s\\n' "$runs" | while read -r a b c d; do [ -n "$d" ] && grep -q "[ '\\"]app-server[ '\\"]" "$d" 2>/dev/null && echo "$a $b $c $d"; done)
if [ -n "$cxruns" ]; then
[ -d /proc/self ] || command -v lsof >/dev/null 2>&1 || exit 4
${fdScanShellFns()}
${cliIdentityShellFns()}
${parentShellFn()}
vs_helpers_thread() {
  hf=$(ls -l "/proc/$1/fd" 2>/dev/null | sed -n 's/^.* -> //p' | grep -e "/rollout-[^_/]*-$RID" | head -1)
  [ -n "$hf" ] || hf=$(find "$HOME/.codex/sessions" -name "rollout-*-$RID*.jsonl" 2>/dev/null | head -1)
  [ -n "$hf" ] && head -n 1 "$hf" 2>/dev/null | grep -qE '"thread_source":"subagent"|"(subagent|subAgent|sub_agent)":'
}
vs_run_of() {
  up=$1; gap=; hops=0
  while [ "$hops" -lt 40 ] && [ "\${up:-0}" -gt 1 ] 2>/dev/null; do
    if vs_is_cli "$up" codex; then [ -z "$gap" ] || return 0; else gap=1; fi
    run=$(printf '%s\\n' "$cxruns" | sed -n "s/^$up //p" | head -1)
    if [ -n "$run" ]; then
      how=held; vs_helpers_thread "$1" && how=part
      rest=\${run#* }
      echo "\${run%% *}|\${rest%% *}|$how|@$(vs_rec_acct "\${rest#* }")"; return 0
    fi
    up=$(vs_up "$up"); hops=$((hops+1))
  done
  return 0
}
${holderLegs('vs_run_of')}
fi`;
// WRITER SWEEP holder legs (store.writerSweep; the generic runner is
// writer-sweep.js sweepWriters): an open `rollout-*-<threadId>.jsonl` (or
// `.jsonl.zst`, codex >=0.153 may compress) + a `codex resume <threadId>` /
// `CODEX_WEBUI_RESUME_ID=<threadId>` argv. `protectSids` = webui ids of LIVE
// VibeSpace codex sessions on the target machine (src/resume-store.js): an
// app-server keeps EVERY rollout of its thread tree open for its lifetime, so
// a holder spawned under a live session is never a target.
// B-437e unit 1 A (主开发 r15055): a conversation taken back in Codex's own terminal goes on in rollout-*-<threadId>_<file id>.jsonl
// (discovery-facts.js, THE name rule): its holder is this conversation's writer too. The FIRST id only: a «-» stands before it and a «_»
// before the second one, so a file whose SECOND id is this one (another conversation's) never makes a target, on either road.
// NO ID, NO SWEEP: an empty one would make the argv leg name EVERY «codex resume» of the machine, so it throws before a text is built
// (each road's failed-sweep answer: a warning on the Resume of a paired machine, a line in this machine's journal), as the ssh road's own
// first line refuses a lost argument.
function codexWriterSweep(rid, shq, { protectSids = [], otherSids = [] } = {}) {
  if (typeof rid !== 'string' || !/^[\w-]+$/.test(rid)) throw new Error('the codex writer sweep refused: no conversation id was handed to it');
  const words = (sids) => sids.map((s) => String(s)).filter((s) => /^[\w-]+$/.test(s)).join(' ');
  return `RID=${shq(rid)}
PROTECT=${shq(words(protectSids))}
OTHERS=${shq(words(otherSids))}
# codex writer sweep (VS_WRITER_SWEEP): the app-server keeps rollout-*-<threadId>.jsonl
# (codex >=0.153 may write .jsonl.zst) open for its lifetime — and EVERY thread of its
# tree (sub-agent rollouts included), so a holder spawned under a LIVE VibeSpace codex
# session (PROTECT) is never a target; only external/orphaned writers are swept.
vs_sid_of() {
  { ps -p "$1" -o args= 2>/dev/null | tr ' ' '\\n'
    tr '\\0' '\\n' 2>/dev/null < "/proc/$1/environ" || ps -p "$1" -E -o command= 2>/dev/null | tr ' ' '\\n'
  } | sed -n 's/^CLAUDE_WEBUI_SESSION_ID=//p' | head -1
}
${fdScanShellFns()}
${cliIdentityShellFns()}
${sweepSharedFns()}
# a start without the agent tools carries no mark in its environment: there the record of the run this program stands in says whose it is
vs_spared() { case " $PROTECT " in *" $(basename "$1" .json) "*) return 0;; esac; return 1; }
# $1=pid. The PROTECT check + the kill; the CALLER supplies the evidence that
# this pid is a codex writer at all — an open rollout fd (which needs the
# vs_is_cli executable test, since holding a file open says nothing about who
# you are) or an argv that NAMES this thread id (self-evidencing, and the shape
# that matches is a VibeSpace wrapper/dtach master that is not the codex binary).
vs_codex_kill() {
  sid=$(vs_sid_of "$1")
  if [ -n "$sid" ]; then case " $PROTECT " in *" $sid "*) vs_codex_held "$1" "$sid"; return 0;; esac; fi
  vs_spared_run "$1" codex && vs_codex_held "$1" "$vs_run" && return 0
  kill -TERM "$1" 2>/dev/null && echo "SWEPT:$1"
}
# row B-449d: a LIVE window's program that holds this very conversation's file open is never ended, AND IT IS SAID. Codex lets go of none it had open: after a /new or a
# /resume inside, the one before and the one the hub has not heard of are both held, and in another account's home nothing of its own refuses a second program.
# An argv alone (the leg below) proves no open file: passed by, as ever.
vs_codex_held() { [ -z "$vs_holds" ] || echo "HELD:$1:$2"; return 0; }
vs_holds=1
${holderLegs('vs_codex_kill')}
vs_holds=
# argv leg: \`codex resume <threadId>\` (a TUI in an external terminal) names the thread
# on its command line; so does an orphaned VibeSpace wrapper (CODEX_WEBUI_RESUME_ID=).
# On the device road the sweep's own shell carries RID in argv too (sh -c <this
# script>) — the VS_WRITER_SWEEP sentinel skips it and its subshells. On the ssh
# road (B-3972: sh -s, this text on its input) its argv holds RID alone, which no
# pattern below matches.
ps -eo pid=,args= 2>/dev/null | while read -r pid args; do
  case "$args" in *VS_WRITER_SWEEP*|*CODEX_WEBUI_FORK=1*) continue;; esac   # a fork's start line names its parent: no writer of it
  case "$args" in *"CODEX_WEBUI_RESUME_ID=$RID"*) vs_codex_kill "$pid"; continue;; esac
  # a shell that only holds that line names it and writes nothing (an agent's own, which asks for this very resume: row B-de11), and so does the server of tmux or screen, which keeps the line of its first window for as long as any is open; a codex they run has an argv of its own
  case "\${args%% *}" in sh|dash|bash|zsh|ksh|fish|-*sh|*/sh|*/dash|*/bash|*/zsh|*/ksh|*/fish|tmux|screen|SCREEN|*/tmux|*/screen|*/SCREEN) continue;; esac
  case "$args" in *codex*resume*"$RID"*) vs_codex_kill "$pid";; esac
done
${sweepSharedRun()}`;
}
const fs = require('fs');
const os = require('os');
const path = require('path');
const RR = require('../run-reads.js'); // one ask per file of the mount per synchronous run
/** creds.signInAgain's line, handed to sh between single quotes (it holds none): it runs in a folder of its own name alone */
const SIGN_IN_AGAIN = 'd=$1; case "$d" in */.vibespace-signin-*) ;; *) exit 2 ;; esac; '
  + 'p=$2; case "$p" in */*) PATH="${p%/*}:$PATH" ;; esac; command -v "$p" >/dev/null 2>&1 || p=codex; '
  + 'fin() { c=$?; trap - EXIT HUP INT TERM; if [ -f "$d/.begun" ]; then echo "$c" > "$d/.ended"; else rm -rf -- "$d"; rmdir -- "${d%/*}" 2>/dev/null; fi; exit "$c"; }; '
  + 'trap fin EXIT; trap "exit 129" HUP INT TERM; CODEX_HOME=$d "$p" login --device-auth';

// Decode a JWT payload without verifying (identity display only — never trust
// for auth). Returns {} on any malformation.
function jwtPayload(tok) {
  try { const seg = String(tok).split('.')[1]; return JSON.parse(Buffer.from(seg.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf-8')) || {}; } catch { return {}; }
}
/** Read-only parse of a codex auth.json (never refreshes): loggedIn + auth
 *  mode + identity (email/plan) from the id_token claims. `subscriptionType`
 *  mirrors `plan` so every harness reports the same shape. */
function parseCodexAuthFile(file, rd = RR) {   // rd: run-reads (the decision roads: a pool's round finds the file read ahead, B-f8f8), or the accounts list's kept snapshot (B-360d, src/account-display-facts.js)
  try {
    const raw = typeof rd.json === 'function' ? rd.json(file) : JSON.parse(rd.readText(file));   // a landing's snapshot parses it ONCE (rd.json)
    const mode = raw.auth_mode || (raw.tokens ? 'chatgpt' : (raw.OPENAI_API_KEY ? 'apikey' : null));
    const hasTok = !!(raw.tokens?.access_token || raw.tokens?.id_token || raw.OPENAI_API_KEY);
    if (!hasTok) return { loggedIn: false };
    let email = null, plan = null;
    if (raw.tokens?.id_token) {
      const c = jwtPayload(raw.tokens.id_token);
      email = c.email || null;
      const auth = c['https://api.openai.com/auth'] || {};
      plan = auth.chatgpt_plan_type || auth.plan_type || null;
    }
    return { loggedIn: true, authMode: mode, email, plan, subscriptionType: plan };
  } catch { return { loggedIn: false }; }
}
const parseCodexAuth = (dir, rd = RR) => parseCodexAuthFile(path.join(dir, 'auth.json'), rd);
/** WHO THIS SIGN-IN FOLDER IS SIGNED IN AS (row B-87fd unit 2, src/account-identity.js): `{ email, seat, orgId }` or null —
 *  the id_token's address; the seat = the ChatGPT user (chatgpt_user_id, else user_id) and orgId = its workspace
 *  (chatgpt_account_id), kept APART (the record pairs them: one person holds a seat in each workspace). No id_token (an API key
 *  names no person), a malformed file or token, or ids that are not strings ⇒ null, never a throw. NO DEFAULT READER (round
 *  wvjd20mpa): only the handed snapshot answers — never a synchronous read of the folder. Its one parse is shared with
 *  parseCodexAuthFile (rd.json); never part of its answer (finalize sends that to the person's page): the ids stay in memory */
function codexFolderIdentity(dir, rd) {
  if (!rd || typeof rd.readText !== 'function') return null;
  try {
    const s = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
    const file = path.join(dir, 'auth.json');
    const raw = typeof rd.json === 'function' ? rd.json(file) : JSON.parse(rd.readText(file));
    const tok = raw && typeof raw === 'object' && raw.tokens && typeof raw.tokens === 'object' ? s(raw.tokens.id_token) : null;
    if (!tok) return null;
    const c = jwtPayload(tok);
    const claims = c && typeof c === 'object' ? c : {};
    const auth = claims['https://api.openai.com/auth'] && typeof claims['https://api.openai.com/auth'] === 'object' ? claims['https://api.openai.com/auth'] : {};
    const out = { email: s(claims.email), seat: s(auth.chatgpt_user_id) || s(auth.user_id), orgId: s(auth.chatgpt_account_id) };
    return out.email || out.seat || out.orgId ? out : null;
  } catch { return null; }
}

// THE CLI config files VibeSpace may write for codex (design-harness-settings
// §2): paths spelled ONCE in the PURE table's `files`, resolved here. Both
// are created when ~/.codex exists ('dir-exists' — the rule they always had
// under the old `true`: the writer never created the directory; a missing
// ~/.codex means codex has not run here), the same rule as claude's.
const HOOKS_FILE = cliConfigFile(HARNESS_SETTINGS.codex.files.hooks, { createIfMissing: 'dir-exists' });
const CONFIG_TOML = cliConfigFile(HARNESS_SETTINGS.codex.files.config, { createIfMissing: 'dir-exists' });

/** BILLING IDENTITY of a live codex session (moved from server.js sessionAuth):
 *  a named ChatGPT account (isolated CODEX_HOME), a codex pool, or the
 *  machine's own ~/.codex login. */
function codexBillingIdentity(s, { accounts, withHost, poolAuth }) {
  if (s._accountId) {
    const a = accounts.get(s._accountId);
    if (!a && /^pv-/.test(String(s._accountId))) { const p = typeof accounts.providerRecordOf === 'function' ? accounts.providerRecordOf(s._accountId) : null; return withHost({ source: 'api-other', name: (p && p.label) || 'Third-party model', accountId: s._accountId /* NO key tail (B-ba7d) */, provider: true }); }   // lane lg-providers: a third party, billed by use — never «ChatGPT»
    if (a && a.type === 'pooled') return poolAuth(a);
    return withHost({ source: 'codex-subscription', name: a?.name || 'ChatGPT' });
  }
  return withHost({ source: 'codex-cli' });
}


/** THE THIRD-PARTY PROVIDER SPAWN (lane lg-providers, B-d578 U2 — design q-045 §2.3, measured on codex 0.159.3: only a
 *  `-c model_providers.<id>.{base_url, env_key, wire_api = "responses"}` table is read; OPENAI_BASE_URL is not, and
 *  `wire_api = "chat"` is refused): a provider record + its key → the `-c` items (NON-secret: the table names the key's
 *  VARIABLE, never its value) + the env. PURE. `home` = an isolated CODEX_HOME of this provider's own, seeded like an
 *  account's (sessions + config.toml shared, NO auth.json) — the ChatGPT login cannot ride along. `requires_openai_auth
 *  = false`: codex sends the provider the env_key's value and nothing of its own login. TOML basic strings = JSON's. */
const PROVIDER_KEY_VAR = 'VIBESPACE_PROVIDER_KEY';
function codexProviderSpawn({ provider, key, home }) {
  const p = provider || {};
  const t = 'pv_' + String(p.id || '').replace(/^pv-/, '').replace(/[^A-Za-z0-9_]/g, '_');
  const q = (v) => JSON.stringify(String(v == null ? '' : v));
  const rows = Array.isArray(p.models) ? p.models : [];
  const def = String(p.defaultModel || (rows[0] && rows[0].id) || '');
  const c = [`model_provider=${q(t)}`, `model_providers.${t}.name=${q(p.label || t)}`, `model_providers.${t}.base_url=${q(p.baseUrl || '')}`,
    `model_providers.${t}.env_key=${q(PROVIDER_KEY_VAR)}`, `model_providers.${t}.wire_api="responses"`, `model_providers.${t}.requires_openai_auth=false`,
    ...(def ? [`model=${q(def)}`] : [])];
  const env = { [PROVIDER_KEY_VAR]: String(key || '') };
  if (home) env.CODEX_HOME = home;
  return { localEnv: env, argv: c.flatMap((x) => ['-c', x]), secret: { var: PROVIDER_KEY_VAR, value: String(key || '') }, plainEnv: home ? { CODEX_HOME: home } : {} };
}

module.exports = {
  id: 'codex',
  label: 'Codex',
  kind: 'chat',
  caps: BACKEND_CAPS.codex,
  Adapter: CodexAdapter,
  adapterConfig: (cfg) => ({ codexCmd: cfg.codexCmd, codexSandboxSupported: cfg.codexSandboxSupported, chatWrapper: cfg.codexChatWrapper, ptyWrapper: cfg.ptyWrapper }),
  wrapper: 'data/bin/codex-chat-wrapper.js',
  Normalizer: CodexMessageManager,
  // STORE (S3): discover = the worker-side rollout walk + /proc liveness
  // (external = a codex process holds the rollout open); locate handles
  // .jsonl and .jsonl.zst; forkChain = the persisted forked_from chain the
  // wrapper merges on resume.
  store: {
    // what the program keeps of one conversation (row B-333c: src/program-files.js): each of its files, for a take-back begins a later one, plain or compressed, also archived; an added account's home links to the same folder, and may have an archive of its own
    ownFiles: { home: '.codex', homes: (dataDir) => codexHomes(dataDir),
      globs: (id) => ['sessions/*/*/*', 'archived_sessions'].flatMap((d) => [`${d}/rollout-*-${id}.*`, `${d}/rollout-*-${id}_*`]).concat(`shell_snapshots/${id}.*`, `generated_images/${id}`), shared: ['typed', 'title'],
      heads: { under: 'sessions archived_sessions', name: 'rollout-*.jsonl', marks: ['history_base', 'forked_from_ordinal_exclusive'] } },   // a branch of a newer Codex holds nothing of its parent's: it names the file and the place in it
    relatives: async (ids, dataDir) => codexStore.codexRelatives(ids, { homes: await codexHomes(dataDir) }),   // row B-333c: its helpers' threads, the earlier ids merged into it, the branches that read its files
    recordFrom: 'file',   // row B-333c: a conversation's record is made of the program's own files (src/codex-record.js); made and checked, and shown once those files are gone
    recordBy: 'rollout',   // …read as those are (src/record-store.js)
    recordOpens: true,   // …and a window on the history of a stopped one is drawn from it, however long it is (src/server/record-view.js)
    recordFar: true,   // …of a paired machine's conversation too: its files are the copies that are here
    recordFiles: (id, forkedFrom, o) => codexStore.codexRecordFiles(id, forkedFrom, o),   // …a list of them: a fork's parent, each that a take-back began, the one that is written now
    // …and where one stands now → its last file, or one that its program filed away, which the lookup does not look for · null: nowhere · undefined: not known, or the folder where it stood (`also`) is not there itself (src/server/conversation-record.js). A paired machine's copy is no file that stands here
    standsAt: async (id, cwd, also, { dataDir } = {}) => { const r = await codexRolloutLookupAsync(id); return !r.known ? undefined : r.fp && !r.fp.includes(`${path.sep}remote-jsonl${path.sep}`) ? r.fp : codexHomes(dataDir).then((homes) => codexStore.codexFiledAway(id, homes, also)).catch(() => undefined); },
    discover: ({ activeSessions } = {}) => codexStore.listCodexThreadsAsync({ activeSessions }),
    locate: (id) => findCodexSessionJsonlPath(id),   // (threadId) → rollout path|null (cwd irrelevant) — on the hub's thread never a walk (B-a60e remainder: the rollout index; null = «none» or «not known yet»)
    locateAsync: (id) => findCodexSessionJsonlPathAsync(id),   // B-a60e remainder: the same, AWAITED in the rollout index (an asynchronous caller's road)
    // B-437e unit 1 B2: A CONVERSATION TAKEN BACK IN CODEX's OWN TERMINAL HAS SEVERAL FILES — the three words its readers ask beside `locate`:
    presentFile: (id) => { const fp = knownCodexRolloutPath(id); return fp && codexTakenBack(fp) ? fp : null; },   // the later file this hub knows of (no disk read), else null: handed to a worker that walked before it was there
    filesOf: (id) => codexConversationFiles(id),   // its files, the latest first, one place a file (a copy of its first file in another day's folder is not named); [] = it has one
    goesOnFrom: (fp) => codexStore.codexGoesOnFrom(fp),   // { base }: the file that `fp` goes on from, as its head names it (null: none; `unread`: the head cannot be read here); reads the head: the transcript worker's
    earlierFiles: (id, fp, known) => codexStore.codexEarlierFiles(id, fp, known),   // the files before `fp`, each to where the history left it, oldest first; null = none (the older pages, the turn map, the search on disk). It reads their heads: a hub asks it in the transcript worker (its op of this name)
    knownFiles: (id) => knownCodexFiles(id),   // …with every file of it the hub's memory names, so that worker need not walk for them (no file call)
    wentBack: (fp) => codexTakenBack(fp),          // this file began at a take-back: turns the one before it holds may be out of the conversation
    takenBackSpans: (id) => codexStore.codexTakenBackSpans(id),   // when those turns were written → { spans: [{ after, before }] in ms, missed: null | 'passes' | 'node' (a time not read yet) } (a worker's: it reads the files, and unpacks them)
    noteUnanswered: (...a) => codexStore.noteUnanswered(...a),   // row B-333c: as the claude descriptor's three — a machine that did not answer is no «not found» (src/codex-session-store.js _markRead)
    hostUnanswered: (...a) => codexStore.hostUnanswered(...a),
    forgetUnanswered: (...a) => codexStore.forgetUnanswered(...a),
    noteFetched: (id, fp) => noteCodexRollout(id, fp),   // B-a60e remainder (r1638): a fetch WROTE its rollout into the remote cache — the index knows it at once
    placesOf: (id) => codexRolloutPlaces(id),   // r15241: the places the lookup would take, from memory — an older page's reader asks each in the transcript worker, never on the hub's loop
    notePlace: (id, fp) => noteCodexPlace(id, fp),   // …and where the worker's search found it, remembered as the lookup's own answer
    noteNotFetched: noteCodexNotFetched,   // B-437e unit 1 B3: the present file it named and could not bring (null: it came) — the history says so where it ends
    locateIsProof: true, // a null PROVES no rollout is here (the walk + the remote cache) — the transcript worker's `locate` op (a worker's thread walks)
    // lane chat-attachments-persist (the cut): WHERE A PICTURE SITS IN A ROLLOUT LINE — a function output's input_image data
    // URL (a view_image); the key = the output's call_id; no sub-agent files (a Codex sub-agent is a thread of its own)
    pictures: {
      marks: ['"input_image"'],
      subagents: false,
      keyOf: (r) => r.str(r.get(r.get(r.root, 'payload'), 'call_id')),
      picturesOf: (r) => {
        const out = [];
        for (const it of r.items(r.get(r.get(r.root, 'payload'), 'output'))) {
          if (r.str(r.get(it, 'type')) !== 'input_image') continue;
          const u = r.get(it, 'image_url');
          const m = r.isStr(u) ? /^data:([^;,]+);base64,/.exec(r.head(u, 128)) : null;
          if (m) out.push({ mediaType: m[1], span: r.from(u, m[0].length) });
        }
        return out;
      },
      // 主开发 r13978 / r13980 R2 (B-38ce): THE LOOKS INSIDE A CALL — in code mode a look runs inside the custom tool «exec» (or a cell
      // the wait tool continued: a function call); its id is the event_msg item_completed ImageView line's `exec-<uuid>`, and its
      // picture lands on THAT call's output line (custom_tool_call_output / function_call_output, the call's own call_id). The reader
      // binds the looks seen while ONE call is open, IN ORDER, to that call's pictures; counts that do not agree, two calls open at
      // once, or a look with no call open bind nothing (src/transcript-picture.js)
      // r14012: A CALL THAT NEVER GOT ITS OUTPUT LINE (a turn stopped, a process ended inside it) is closed at the record's own turn
      // boundary — the event_msg task_started / task_complete / turn_aborted / task_failed line — so a later call binds again
      trackMarks: ['"custom_tool_call', '"function_call', '"ImageView"', '"task_started"', '"task_complete"', '"turn_aborted"', '"task_failed"'],
      track: (r) => {
        const p = r.get(r.root, 'payload'), t = r.str(r.get(p, 'type'));
        if (t === 'custom_tool_call' || t === 'function_call') return { open: r.str(r.get(p, 'call_id')) };
        if (t === 'custom_tool_call_output' || t === 'function_call_output') return { close: r.str(r.get(p, 'call_id')) };
        if (t === 'item_completed') { const it = r.get(p, 'item'); if (r.str(r.get(it, 'type')) === 'ImageView') return { look: r.str(r.get(it, 'id')) }; }
        if (t === 'task_started' || t === 'task_complete' || t === 'turn_aborted' || t === 'task_failed') return { turn: true };
        return null;
      },
    },
    resumeIdOf: (meta) => (meta && typeof meta.backendSessionId === 'string' && meta.backendSessionId) || null, // THE RESUMABLE ID (boot-restore): the thread id
    createReader: (session, sessionId, opts) => new codexStore.CodexSessionMessages(session, sessionId, opts || {}),
    compressedRecords: true,                       // B-574d (r15547): codex ≥ 0.153 may keep a record compressed (.jsonl.zst) — an older paired machine that cannot unpack one answers it as empty (src/transcript-service.js deviceAnswer)
    ringReader: true,                              // B-54e3 (主开发 r14378): its reader with { ringOnly: true } reads NO rollout — the output ring alone answers a window not on screen (stage B) and C3's release act lets a codex history go by it
    // B-437e unit 1: a file a take-back began carries no such list (measured at 0.177.3: no file of the program does), so its FIRST file is asked too
    forkChain: (id) => { const p = findCodexSessionJsonlPath(id); return chainOf(p && codexTakenBack(p) && codexFileLookup(id).fp, p); },
    forkChainAsync: async (id) => { const p = await findCodexSessionJsonlPathAsync(id); return chainOf(p && codexTakenBack(p) && (await codexFileLookupAsync(id)).fp, p); },   // B-a60e remainder: the resume's road
    forkChainEnv: 'CODEX_WEBUI_FORKED_FROM',       // where codex-chat-wrapper reads the chain (src/resume-store.js forkChainEnv)
    // RESUME CONTINUITY (B-6b6d): what this CONVERSATION last ran at, for a
    // resume/fork carrying no explicit pick (src/resume-continuity.js states
    // the ladder; the hook's PRESENCE is the declaration that this harness can
    // answer, so there is no second boolean to drift). codex writes a
    // `turn_context` per turn, so BOTH knobs are recoverable — the B-21e4
    // continuity fallback, moved out of ws-create's codex branch and onto the
    // descriptor where the claude twin could join it.
    // read off the loop, one read for both (lane resume-all-paced L2)
    lastTurnModel: async (id) => ((await lastCodexTurnContextAsync(id)) || {}).model || null,
    lastTurnEffort: async (id) => ((await lastCodexTurnContextAsync(id)) || {}).effort || null,
    // 主开发 r14865 / r14868 (unit three): THE THREAD'S OWN FOLDER — its own session_meta's (the id-matched one), read off the loop at
    // a resume's start (src/server/resume-thread-folder.js): a Codex conversation runs in its thread's own folder
    threadFolder: (id) => codexThreadOwnFolderAsync(id),
    // (id, cwd, {remote}) → Promise<bool>: the pre-read hook consumers await before
    // constructing a reader (claude warms its worker parse cache here). For codex
    // it is the 0.153 `thread/read` FALLBACK: a thread with NO rollout file on this
    // machine is read once from a bounded `codex app-server` child and served by
    // parseCodexSessionJsonl from the cache (B-21e4 item 5; local only — the local
    // app-server knows no remote thread; a present rollout is always authoritative).
    // B-a60e remainder: the rollout is AWAITED in the rollout index first — a thread/read only for a KNOWN «none» (a rollout
    // «not known yet» may be there: no app-server is started for it; the next view asks again)
    warmTranscript: async (id, cwd, opts) => {
      if (opts && opts.remote) return codexThreadRead.warmMissingThread(id, { remote: true });
      const got = await codexRolloutLookupAsync(id);
      if (got.fp || !got.known) return false;
      return codexThreadRead.warmMissingThread(id, { locate: () => null, remote: false });
    },
    writerSweep: codexWriterSweep,                 // (rid, shq, {protectSids}) → POSIX sweep script
    runHolder: codexRunHolder,                     // sh text inside the look for a standing run (src/writer-sweep.js runLookScript): which run of VibeSpace's own there holds the thread
    scene: { process: 'codex', listings: [['codex sessions', '.codex/sessions', 10]], version: 'codex' },   // the incident scene (src/incident.js)
    remoteFind: (id) => ({
      root: '"$HOME"/.codex/sessions',
      findExpr: `-maxdepth 5 -type f \\( -name ${JSON.stringify('rollout-*' + id + '.jsonl')} -o -name ${JSON.stringify('rollout-*' + id + '.jsonl.zst')} -o -name ${JSON.stringify('rollout-*' + id + '_*.jsonl')} -o -name ${JSON.stringify('rollout-*' + id + '_*.jsonl.zst')} \\)`,
      cacheRel: path.join('codex', id + '.jsonl'), maxBytes: 64 * 1024 * 1024,   // its first file's copy; one a take-back began gets its own beside it
      later: id + '_', laterFile: (names) => laterRemoteFile(id, names),   // B-437e unit 1 B3: what marks a later file's name, and which of them is the present one
      fileBefore: async (names, copy) => {   // …and the one `copy` goes on from: its head says it, and the transcript worker reads that head (r15241: never the hub's loop)
        if (!laterNames(id, names).length) return null;   // never taken back, by that machine's own list: no copy's head is asked for
        const base = await copyBase(copy);
        return base ? laterRemoteFile(id, names, base) : null;
      },
      drawnFrom: async (copy, names) => {   // …and which of the copies here (`names`) is of that file, whosever it is: a fork's is its parent's (B-1309 step A)
        const base = await copyBase(copy), is = base && base.fileId;
        if (base === undefined) throw new Error('the head of that copy cannot be read here');
        return (is && names.find((n) => n === `${is}.jsonl` || n.endsWith(`_${is}.jsonl`))) || null;
      },
      replaced: (copy) => { COPY_BASES.delete(copy); },   // that copy is another file's now
      conversationOf: (name) => codexThreadIdOf(name) || name.replace(/\.jsonl(?:\.zst)?$/, ''),   // whose a copy is, by its name: its copies go together (src/hosts.js sweepListCopies)
    }),
  },
  quota: require('./codex-quota.js'),    // QuotaSignalSource (S4)
  // CREDENTIAL mechanics (S2): one isolated CODEX_HOME per named account
  // (auth.json isolated; sessions/ + config.toml symlink the shared ~/.codex).
  creds: {
    subsDirName: 'codex-subs',                 // data/codex-subs/<id>
    files: ['auth.json'],                      // the only per-account file (sessions/config.toml are shared symlinks)
    bumpFile: null,                            // auth.json needs no mtime bump on a pool swap
    hostFactsKey: 'codex',                     // hosts.js backend-status facts bucket
    longLivedToken: false,
    supportsApiKeys: false,                    // codex accounts are always ChatGPT logins (type 'subscription')
    remoteSymlinks: { sessions: '$HOME/.codex/sessions', 'config.toml': '$HOME/.codex/config.toml' },
    ensureTargets: ['mkdir -p "$HOME/.codex/sessions"', 'touch "$HOME/.codex/config.toml"'],
    // row B-449d: …and ONE FOLDER OF LOCKS, by a rule of its own, for a folder of an account's own may stand there with a program's lock in it (src/codex-lock-home.js): before each start in an account's home (or a model provider's) on this computer, and within the
    // ship of that home to another one (`$1` = that home there). Neither ever refuses a start
    readyHome({ home, id }) { return require('../codex-lock-home.js').shareLocks({ home, shared: this.sharedHome(), id }); },
    remoteReady: { text: () => `${require('../codex-lock-home.js').lockHomeFns()}\nvs_lock_home "$1" "$HOME/.codex"`, step(quote, dir) { return require('../codex-lock-home.js').stepThere(this.text(), quote, dir); }, heard: (out, id) => require('../codex-lock-home.js').heardThere(out, id) },
    probe: { file: 'auth.json', marker: 'auth_mode|tokens|OPENAI_API_KEY' },
    // WHOSE SIGN-IN AN ACCOUNT'S FOLDER ON ANOTHER MACHINE HOLDS (row B-9f45; the claude descriptor says the contract): the id_token's
    // CLAIMS alone leave that machine (its middle part, no signature, no other token) — the login names its own account here. A file without
    // the probe's own mark holds no login: «none»
    heldLook: {
      script: 'o=$(tr -d "\\n\\r" 2>/dev/null < "$d/auth.json"); if printf %s "$o" | grep -q -e auth_mode -e tokens -e OPENAI_API_KEY; then :; else printf "\\nnone\\n"; exit 0; fi; '
        + 'printf "\\njwt %s\\n" "$(printf %s "$o" | grep -o "\\"id_token\\": *\\"[^\\"]*" | head -n 1 | cut -s -d. -f2)"',
      who(out) {   // null and `none`: as the claude descriptor's
        if (!/^jwt /m.test(String(out || ''))) return /^none$/m.test(String(out || '')) ? { email: null, seat: null, orgId: null, none: true } : null;
        const m = /^jwt ([A-Za-z0-9_-]+)=*$/m.exec(String(out || '')), c = m ? jwtPayload(`.${m[1]}`) : null, s = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
        const auth = c && typeof c === 'object' ? c['https://api.openai.com/auth'] : null;
        return { email: s(c && c.email), seat: s(auth && auth.chatgpt_user_id) || s(auth && auth.user_id), orgId: s(auth && auth.chatgpt_account_id) };   // codexFolderIdentity's three, the same claims
      },
    },
    sharedHome() { return process.env.CODEX_HOME || path.join(os.homedir(), '.codex'); },
    // An isolated CODEX_HOME whose sessions/ + config.toml SYMLINK the shared
    // home: threads land in one place (unified discovery), model/approval
    // settings are shared, only auth.json is per-account.
    seedDir(dir) {
      const shared = this.sharedHome();
      try { fs.mkdirSync(path.join(shared, 'sessions'), { recursive: true }); } catch { }
      try { if (!fs.existsSync(path.join(shared, 'config.toml'))) fs.writeFileSync(path.join(shared, 'config.toml'), ''); } catch { }
      const link = (name) => {
        const p = path.join(dir, name);
        try { fs.rmSync(p, { recursive: true, force: true }); } catch { }
        try { fs.symlinkSync(path.join(shared, name), p); } catch { }
      };
      link('sessions');
      link('config.toml');
    },
    authFile: 'auth.json',
    // WHAT TELLS THIS SIGN-IN FROM ANOTHER (row B-8764; the claude descriptor says the contract). A refresh writes this file anew (its published source, `persist_tokens`:
    // the access token, `last_refresh`), so it changes the word too, and rightly: codex itself, at a 401, reads the file again and drops the failure it had kept
    // where the stored sign-in is another one (login/src/auth/manager.rs, UnauthorizedRecovery and the guarded reload). A refresh that failed writes nothing
    signInMark: (o) => (o && o.tokens && o.tokens.access_token) || null,
    // …and when it was made: codex writes the time beside it at every sign-in and every renewal (`last_refresh`)
    signInMadeAt: (o) => Date.parse(o && o.last_refresh) || null,
    // A SIGN-IN MADE ANEW ON AN ACCOUNT THAT STANDS (row B-8764, src/server/signin-again.js): the line a terminal runs, for the vendor's own sign-in into the fresh folder `dir`. Behind it,
    // however it ends (done, Ctrl-C, its terminal closed), the line writes its code there; where the hub took the folder away meanwhile, it takes away what codex made of it since
    signInAgain: { command: (dir, prog = 'codex') => { const q = (x) => `"${String(x).replace(/(["\\$\x60])/g, '\\$1')}"`; return `sh -c '${SIGN_IN_AGAIN}' vibespace-sign-in ${q(dir)} ${q(prog)}`; } },
    ledgerType: 'codex-subscription',          // the usage ledger's account type for EVERY codex account (server.js resolveAccount)
    spawnEnvVar: 'CODEX_HOME',
    // B-6be2 (src/harness-env.js): the account's home IS the CLI's home — agents keep an ambient one
    // (the machine login; sharedHome() reads it), jobs drop it. Codex ACCOUNTS hold no key (logins only); a third-party
    // provider's key rides the one name below.
    homeEnvVar: 'CODEX_HOME',
    // VIBESPACE_PROVIDER_KEY: the variable a third-party provider's key rides (lane lg-providers U2) — VibeSpace writes it,
    // so both env doors strip an ambient copy (src/harness-env.js)
    keyEnvVars: [PROVIDER_KEY_VAR],
    providerSpawn: codexProviderSpawn,
    // THE PROVIDER TEST's own words (lane lg-providers U4): `codex exec` once, read-only, no repository needed
    providerTest: { argv: (model, items = []) => ['exec', ...items, '--skip-git-repo-check', '--sandbox', 'read-only', ...(model ? ['--model', String(model)] : []), 'ok'] },
    loginLabel: 'ChatGPT',
    defaultIdField: 'defaultCodexAccountId',
    spawnForm: 'isolated-home',                // accounts.resolveForSpawn: spawnEnvVar = the account's own dir (a pool = its symlink); no API keys, no oat
    keychainSensitive: false,                  // plain file ⇒ pools work wherever directory symlinks do
    parseAuth: parseCodexAuth,
    parseAuthFile: parseCodexAuthFile,
    // how a start is paid, on the machine's own sign-in or on an account's (`at` = its folder; the claude descriptor says the contract): a ChatGPT login, or a key, which a person may have signed an account's folder in with as well. One that its program keeps elsewhere (a keyring) is not seen: 'none'
    async ownPays(read, env = process.env, at = null) { const own = (await read(path.join(at || this.sharedHome(), 'auth.json'))) || {}, mode = String(own.auth_mode || (own.tokens ? 'chatgpt' : own.OPENAI_API_KEY ? 'apikey' : '')).toLowerCase(); return mode === 'apikey' ? 'billed' : mode.startsWith('chatgpt') ? 'subscription' : mode ? null : at ? 'subscription' : 'none'; },
    displayFiles: (dir) => [path.join(dir, 'auth.json')],   // the file parseAuth opens — read OFF the loop for the accounts list (B-360d)
    // …and what the list KEEPS of it after the parse (row B-87fd, r2779 (B)): its shape only — the mode and the token fields (masked by the
    // scrub) — never the workspace id (tokens.account_id) nor anything else of the file: no list-time reader reads more
    displayKeep: () => (o) => (o && typeof o === 'object' ? { auth_mode: o.auth_mode, ...(o.tokens && typeof o.tokens === 'object' ? { tokens: { access_token: o.tokens.access_token, id_token: o.tokens.id_token, refresh_token: o.tokens.refresh_token } } : {}), ...(o.OPENAI_API_KEY !== undefined ? { OPENAI_API_KEY: o.OPENAI_API_KEY } : {}) } : null),
    folderIdentityOf: codexFolderIdentity,   // WHO the folder is signed in as, read in the same landing, kept in memory only (row B-87fd unit 2)
  },
  // AUTO-RESUME'S RESUME VERB (owner ruling 2026-09-08) — see the claude
  // descriptor for the law. FORM 'turn-start': the wrapper owns the app-server
  // RPC connection, so a chat-input frame arriving while the thread is IDLE
  // becomes `turn/start` (a real billed turn on the same thread); while a turn
  // is running it becomes `thread/queue/add`. Auto-resume never fires at a
  // streaming session (attemptFire refuses on `_isStreaming`), so the idle arm
  // is the one this verb rides — and it is the SAME lane the delivery ladder's
  // 'rpc-queue' rung uses, deliberately, rather than a second injector.
  resume: {
    form: 'turn-start',
    deliver: (session, text, deps) => !!deps.sendChatInput(session, text),
  },
  rewind: { request: (plan, opts) => CodexAdapter.rewindRequest(plan, opts) }, // B-437e unit 3: «Rewind to here» = thread/revert, asked by the wrapper
  // SPAWN FACTS (lane dc-ws-create): what src/ws-create.js used to ask as
  // `backend === 'codex'` — rows/hooks of the spawn contract (./index.js SPAWN_ROWS).
  spawn: {
    strictestPermission: 'default', // it asks, and keeps to the workspace; «read-only» writes nothing and does not carry the work on, so «default»
    permissionOrder: BACKEND_CAPS.codex.modeOrder,
    // the thread id appears AFTER the spawn: the create captures it against the threads that existed before
    threadBaseline: ({ activeSessions }) => new Set(codexStore.listCodexThreads({ activeSessions }).map((entry) => entry.backendSessionId || entry.sessionId).filter(Boolean)),
    // CHAT over a dial byte pipe is not wired (B-0588): the chat wrapper speaks
    // JSON-RPC to a LOCAL app-server; TERMINAL on dial works (TUI over the pty)
    deviceChatRefusal: (hostName) => `Codex CHAT on a paired device isn't wired yet — use TERMINAL mode for codex on "${hostName}", or codex chat on an ssh host. Claude chat works on devices.`,
  },
  billingIdentity: codexBillingIdentity,
  models: require('./codex-models.js').models, // the /api/available-models list: the JOIN of every home's models_cache.json (B-0444), union-persisted
  modelHomes: require('./codex-models.js'),     // B-0444: the CLI writes its list into the home it RUNS under — a menu reads its own home's (attach / ready / listFor)
  // THE DECLARED UI ROW (lane dc-client-billing, 2026-10-04): billing words, the accounts-store default field,
  // the usage bucket, effort/lock facts and the legacy id forms — the chrome reads THESE, never an id. The
  // client META mirrors it key for key (test-harness-contract deep-compares).
  ui: { billing: { globalLogin: 'ChatGPT login', cliLogin: 'ChatGPT login', pickLogin: 'ChatGPT login', pickLoginHost: 'ChatGPT login (on the host)', planSuffix: '', switchLogin: 'ChatGPT login', defaultIdField: 'defaultCodexAccountId', apiKeys: false, longLivedToken: false, hostLogin: false, machineUsage: false, usage: 'codexAccounts', globalUsageKey: '__global_codex__', estimates: false }, effortReport: 'per-turn', effortLevels: 'model-catalog', modelLock: false, legacyIds: false, resumeResend: true, subagents: 'threads', statusBar: { context: 'reported', cache: true, odometer: true, model: true, duration: false, windows: null } },
  settingsPrefix: 'codex',
  // THE SETTINGS TABLE (design-harness-settings §2) — object identity, like caps.
  settings: HARNESS_SETTINGS.codex,
  // The CLI config files VibeSpace may write: hooks.json (our hook entries;
  // created when missing — the app-server reads it from ~/.codex which must
  // already exist) and config.toml (WRITABLE since 2.369.123 through the
  // comment-preserving TOML setter; `[history] persistence` is the managed
  // row). Both objects are shared with `inject`/`creds` by identity.
  configFiles: { hooks: HOOKS_FILE, config: CONFIG_TOML },
  artifactTools: require('./artifacts-of.js').ARTIFACT_TOOLS.codex, // lane artifacts-prompt-hint: the tools the intro names (artifactsIntroLine)
  // B-e243 (lane lg-providers, 主开发 r12727 / r12733): the vendor refused the conversation's model — the two codes the incident's 400
  // carried (model_not_found, model_not_in_accessible_catalog), read in the failed task's words: src/harnesses/model-refusals.js
  refusalOf: require('./model-refusals.js').codexRefusalOf,
  // row B-5418: how each state is known (./now-from.js). Its app-server's stream was never recorded whole: its methods and items were measured one by one (0.153.4 to 0.177.3), and a turn is put together of them
  nowFrom: (({ recorded, format, count, names }) => Object.freeze({
    begins: format('the app-server\'s turn/started'), ends: format('turn/completed: completed, interrupted or failed'), thinks: format('a reasoning item begins and ends, whether it says words or not'), writes: format('item/agentMessage/delta, till that message is over'),
    runs: format('a commandExecution item, from its begin to its end'), works: format('any other item that is a step, from its begin to its end'), yes: format('an approval that the app-server asks for (requestApproval), till it is answered'), asks: format('its question (item/tool/requestUserInput, or a form of a server of its tools), till it is answered'),
    helpers: format('its own call that waits for them (wait)'), behind: format('each helper is a thread: turn/started and turn/completed of that thread, and its activity (started, completed)'),
    terminal: recorded('0.177.3', 'what it tells its terminal: the title and the notification of its own'),
    kept: (side) => ({ helpers: count(side.helpersOn), asks: names(side.pendingRequests), left: [] }),
  }))(require('./now-from.js')),
  // 主开发 r18315: its compaction as the program's own item ends (an older wrapper's `rpc` was said as it was asked for) → {id, at}, or null; `words` = what to look for in its wrapper's file. The live stream reads the same (src/server/stdout/codex-events.js).
  // …and a take-back of turns (row B-74ae): ours that was answered with the thread, or somebody else's; one whose own ask ended in an error may have cut, so the program's list behind it counts too, but where it says that the last turn of before stands
  compactionSaid: Object.freeze({ words: ['"context_compacted"', '"rewind_answer"', '"thread_reverted"'], of: (r) => {
    const p = (r && r.type === 'event_msg' && r.payload) || {}, id = p.type === 'context_compacted' ? p.source === 'item' && p.item_id : p.type === 'rewind_answer' ? p.result && p.request_id : p.type === 'thread_reverted' && !(p.unsure && p.after_turn_id && p.after_turn_id === p.through_turn_id) && 'reverted';
    return id ? { id, at: r.timestamp } : null;
  } }),
  artifactsOf: require('./artifacts-of.js').codex, // lane artifacts-model: apply_patch (envelope or JSON changes) → the deliverable rows
  // CONTEXT INJECTION strategy (S6): hooks are registered (the app-server
  // RUNS them) but their SessionStart output is IGNORED, so the WRAPPER
  // delivers teaching through thread/inject_items (prompt-context route) and
  // the stop-time nudge rides turn/completed — no Stop hook. Seen-gates in
  // agent-routes must NOT advance on SessionStart for this harness.
  inject: {
    kind: 'wrapper',
    hookFile: HOOKS_FILE,                  // the SAME object as configFiles.hooks
    hookEvents: ['SessionStart', 'UserPromptSubmit'],
    sessionStartHonoured: false,
  },
};
