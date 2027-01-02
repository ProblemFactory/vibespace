'use strict';
// Claude Code harness descriptor (S1). Declarations only reference the
// existing implementations — behaviour lives where it always did.
const { BACKEND_CAPS } = require('../backend-caps');
const { ClaudeCodeAdapter } = require('../adapters/claude-code');
const { MessageManager } = require('../message-manager');
const store = require('../session-store');
const idOf = (v) => (typeof v === 'string' && v ? v : null);
const { sweepSharedFns, sweepSharedRun, fdScanShellFns, cliIdentityShellFns } = require('../writer-sweep');
const { CLAUDE_RESUME_FLAG, CLAUDE_FORK_FLAG, CLAUDE_SESSION_ID_FLAG, claudeSameIdArgs } = require('./claude-transport');
// WRITER SWEEP holder legs (store.writerSweep; the generic runner is
// writer-sweep.js sweepWriters): an fd on `<rid>.jsonl` (/proc scan, lsof on
// macOS/BSD ssh hosts) + the CLI's own ~/.claude/sessions lock files. Those two
// say who writes THIS id now, but for two programs whose lock can still name it
// though they write another: a FORK of it, until its first message (主开发 r16850),
// and one that copied it by itself at its resume (`otherSids` = this hub's live
// windows that run another conversation now). Neither is ended where it is known:
// VibeSpace's record of the run says so (`vs_spared`), or the program's own arguments,
// for the second with the window's mark in its environment and its wrapper above it (on
// this machine a window's program stands in no record; the mark is read from /proc).
// A program that came to this conversation by itself was started on another one, or
// on none: that is its writer, whatever window it is in.
// `protectPids` (row B-0848): the programs of this machine's open Claude terminals, by number and start. A person may have brought this very conversation back INSIDE one
// of them: its program lives and nobody asked for its end, so it is never signalled. It is said (REFUSED:<pid>:in-terminal), and the start is refused by name. Asked before
// the fork's arguments: a terminal that waits as a fork of it was met before the sweep (`resume-fork-waits`), so one found here has come back to it. A copy is passed over first.
// null = which programs those are could not be read: none found by the file or the lock is signalled, each that runs this conversation is said (REFUSED:<pid>:terminals-unread), and the start is refused.
// `empty` (row B-853f): by the hub's note nobody ever said a word in it, so it may be started under its own id (src/spawn/line.js startsAnew), which nothing forbids beside a first run that still lives. So whoever was signalled here is waited for,
// whichever leg found it, and one that stays is said, and the start is refused by its number ('look' = nobody is ended but what an ended run left: `ENDED`, src/writer-sweep.js). A program that began it a moment ago has no lock yet: it is found by its
// own words. And whether there is a file is asked where it would lie: none, there, or unread, for what could not be looked at is no «none».
// (that search and a clock write into one pipe, and who is first is heard: nothing waits for the other. Each has its errors put away ITSELF: a group that puts them away for both keeps the look's own error line open in each, and whoever
// started the look waits until that is closed, for the clock at every start, and for a search that hangs until it ends)
// THE PLACE IS THE PROGRAM'S OWN (`vs_c`): the folder that CLAUDE_CONFIG_DIR names where this shell sees that word, with the locks that lie there, and the home's beside it. And the search over every program's words has a bound of its own, some three
// seconds: to read them one has to wait for each program, and one that hangs on a disk that is away never answers. Past it nobody knows whether such a young one runs, so the file is «unread»
const EMPTY_HEAD = `vs_c=\${CLAUDE_CONFIG_DIR:-$HOME/.claude}; vs_c=\${vs_c%/}; vs_k=; [ "$vs_c" = "$HOME/.claude" ] || vs_k=$vs_c/sessions
vs_young() {
  { { pgrep -f -- "${CLAUDE_SESSION_ID_FLAG}[ =]$RID"; echo end; } 2>/dev/null & { sleep 3; echo late; } 2>/dev/null & } | while IFS= read -r pid; do [ "$pid" = end ] && break; echo "$pid"; [ "$pid" = late ] && break; done
}
vs_all() {
for pid in $(vs_young); do [ "$pid" = late ] && { echo LATE; continue; }; [ -e "$HOME/.claude/sessions/$pid.json" ] || { [ -n "$vs_k" ] && [ -e "$vs_k/$pid.json" ]; } || vs_claude_kill "$pid"; done
[ -z "$vs_k" ] || for f in "$vs_k"/[!.]*.json; do
  grep -q "\\"sessionId\\":\\"$RID\\"" "$f" 2>/dev/null || continue; pid=$(basename "$f" .json); vs_claude_kill "$pid"
done
`;
const emptyTail = (look) => `
}
vs_in() {
  [ -e "$1" ] || [ -L "$1" ] || { echo "$2"; return; }
  [ -d "$1" ] && [ -r "$1" ] && [ -x "$1" ] || { echo unread; return; }
  vs_p=$1/projects; vs_a=none
  [ -e "$vs_p" ] || [ -L "$vs_p" ] || { echo none; return; }
  [ -d "$vs_p" ] && [ -r "$vs_p" ] && [ -x "$vs_p" ] || { echo unread; return; }
  for vs_d in "$vs_p"/[!.]*; do
    if [ -e "$vs_d/$RID.jsonl" ] || [ -L "$vs_d/$RID.jsonl" ]; then echo there; return; fi
    if [ ! -e "$vs_d" ]; then [ "$vs_d" = "$vs_p/[!.]*" ] || vs_a=unread; elif [ -d "$vs_d" ] && [ ! -x "$vs_d" ]; then vs_a=unread; fi
  done
  echo "$vs_a"
}
vs_file() {
  case "$vs_c" in [/]*) vs_1=$(vs_in "$vs_c" unread);; *) vs_1=unread;; esac; vs_2=none; [ -z "$vs_k" ] || vs_2=$(vs_in "$HOME/.claude" none)
  case "$vs_1 $vs_2 $vs_late" in *there*) echo there;; *unread*|*late*) echo unread;; *) echo none;; esac
}
vs_all "$@" | {
  vs_left=; vs_n=0; vs_late=
  while IFS= read -r vs_l; do [ "$vs_l" = LATE ] && { vs_late=late; continue; }; printf '%s\\n' "$vs_l"; case "$vs_l" in ${look ? 'ENDED' : 'SWEPT'}:*) vs_left="$vs_left \${vs_l#*:}";; esac; done
  while :; do
    vs_w=; for pid in $vs_left; do if vs_is_cli "$pid" claude; then vs_w="$vs_w $pid"; fi; done; vs_left=$vs_w
    [ -n "$vs_left" ] && [ "$vs_n" -lt 10 ] || break
    vs_n=$((vs_n + 1)); sleep 0.5 2>/dev/null || sleep 1
  done
  for pid in $vs_left; do echo "REFUSED:$pid:still-there"; done
  echo "FILE:$(vs_file)"
}`;
function claudeWriterSweep(rid, shq, { otherSids = [], protectPids = [], empty = false } = {}) {
  const others = otherSids.map((s) => String(s)).filter((s) => /^[\w-]+$/.test(s)).join(' ');
  const held = (protectPids || []).filter((p) => p && Number.isSafeInteger(p.pid) && p.pid > 1 && /^\d{1,20}$/.test(String(p.start))).map((p) => `${p.pid}:${p.start}`).join(' ');
  const COPY = '  case $(vs_args_say "$1") in resume) vs_marked_other "$1" && return 0;; esac\n';
  const guard = protectPids === null ? `${COPY}  echo "REFUSED:$1:terminals-unread"; return 0\n` : held ? `${COPY}  at=$(sed 's/^.*) //' "/proc/$1/stat" 2>/dev/null | cut -d' ' -f20)\n  case " ${held} " in *" $1:$at "*) echo "REFUSED:$1:in-terminal"; return 0;; esac\n` : '';
  return `RID=${shq(rid)}
OTHERS=${shq(others)}
# writer sweep (VS_WRITER_SWEEP), portable: /proc fd scan on Linux; lsof on
# macOS/BSD ssh hosts (no /proc there — the old script silently swept NOTHING,
# audit 2.192.0). Holding the transcript open is the EVIDENCE; vs_is_cli decides
# whether the holder is the CLI (a writer) or a reader that must survive.
${fdScanShellFns()}
${cliIdentityShellFns()}
${sweepSharedFns()}
# $1=pid. What its own arguments say of the conversation asked for: a fork of it, a resume of it, or nothing. One a line
# where /proc gives them apart (a flag inside a title is no flag); ps gives one line, so there only a fork is told, by the
# two side by side.
vs_args_say() {
  if [ -r "/proc/$1/cmdline" ]; then
    { tr '\\n' ' ' < "/proc/$1/cmdline" | tr '\\000' '\\n' | awk -v id="$RID" '$0 == "${CLAUDE_FORK_FLAG}" { f = 1 } $0 == "${CLAUDE_RESUME_FLAG}=" id || ($0 == id && (was == "${CLAUDE_RESUME_FLAG}" || was == "-r")) { r = 1 } { was = $0 } END { if (r) print (f ? "fork" : "resume") }'; } 2>/dev/null
  else
    words=$(ps -p "$1" -ww -o args= 2>/dev/null)
    for w in "${CLAUDE_RESUME_FLAG} $RID" "${CLAUDE_RESUME_FLAG}=$RID" "-r $RID"; do
      case " $words " in *" $w ${CLAUDE_FORK_FLAG} "*|*" ${CLAUDE_FORK_FLAG} $w "*) echo fork; return 0;; esac
    done
  fi
}
vs_mark() { { tr '\\000' '\\n' < "/proc/$1/environ" | sed -n 's/^CLAUDE_WEBUI_SESSION_ID=//p' | head -1; } 2>/dev/null; }
# $1=pid. Is it the program of a window on another conversation: it bears that window's mark, and the window's own wrapper
# (data/bin) stands above it with no other Claude in between? Every program that window's agent starts bears the mark too:
# one inside a tool, or one that went on by itself after its tool had ended, is a writer of its own.
vs_marked_other() {
  mark=$(vs_mark "$1"); [ -n "$mark" ] || return 1
  case " $OTHERS " in *" $mark "*) ;; *) return 1;; esac
  up=$(vs_up "$1"); gap=
  while [ "\${up:-0}" -gt 1 ] 2>/dev/null && [ "$(vs_mark "$up")" = "$mark" ]; do
    case "$(vs_argv "$up" 1)" in *"/chat-wrapper.js"|*"/pty-wrapper.js"|*"/interactive-wrapper.js") return 0;; esac
    if vs_is_cli "$up" claude; then [ -z "$gap" ] || return 1; else gap=1; fi
    up=$(vs_up "$up")
  done
  return 1
}
vs_spared() { vs_rec_forks "$1" "$RID" || { vs_others_run "$1" && vs_rec_names "$1" "$RID"; }; }
vs_claude_kill() {
  vs_is_cli "$1" claude || return 0
  vs_spared_run "$1" claude && return 0
${guard}  case $(vs_args_say "$1") in fork) return 0;; resume) vs_marked_other "$1" && return 0;; esac
  kill -TERM "$1" 2>/dev/null && echo "SWEPT:$1"
}
${empty ? EMPTY_HEAD : ''}if [ -d /proc/1 ] || [ -d /proc/self ]; then
  for pid in $(vs_fd_pids "/$RID.jsonl"); do vs_claude_kill "$pid"; done
elif command -v lsof >/dev/null 2>&1; then
  J=$(find "$HOME/.claude/projects" -maxdepth 2 -name "$RID.jsonl" 2>/dev/null | head -1)
  if [ -n "$J" ]; then
    for pid in $(lsof -t -- "$J" 2>/dev/null); do vs_claude_kill "$pid"; done
  fi
fi
# The CLI's own lock file names the pid; the executable test is what keeps a
# STALE file whose pid has been reused from killing an unrelated process.
find "$HOME/.claude/sessions" -maxdepth 1 -name '*.json' 2>/dev/null | while read -r f; do
  pid=$(basename "$f" .json)
  grep -q "\\"sessionId\\":\\"$RID\\"" "$f" 2>/dev/null || continue
  kill -0 "$pid" 2>/dev/null || continue
  vs_claude_kill "$pid"
done
${sweepSharedRun()}${empty ? emptyTail(empty === 'look') : ''}`;
}
const { loginState, oatFileOf, OAT_FILE_MARK } = require('../login-expiry'); // PURE: refreshTokenExpiresAt -> ok/expiring/expired/logged-out/unknown; oatFileOf = OUR materialized long-lived-token file
const { HARNESS_SETTINGS } = require('../harness-settings'); // PURE: THE declared settings table (design-harness-settings §2)
const { cliConfigFile } = require('../harness-config');       // SHARED: the descriptor-side file object over the table's `files` entry
const fs = require('fs');
const RR = require('../run-reads.js'); // B-403e: one ask per file of the mount per synchronous run
const os = require('os');
const path = require('path');

/** Read-only parse of a claude subscription account dir (NEVER writes or
 *  refreshes — rotation would break the account, issue #20): loggedIn +
 *  identity + the access token IF currently valid (for the usage poll). */
function parseClaudeAuth(dir, rd = RR) {   // rd: the reader — run-reads (the decision roads), or the accounts list's kept snapshot (src/account-display-facts.js)
  try {
    const cp = path.join(dir, '.credentials.json');
    const raw = typeof rd.json === 'function' ? rd.json(cp) : JSON.parse(rd.facts(cp).text);   // B-403e: the run's ONE ask of the file; a landing's snapshot parses it ONCE (rd.json)
    const o = raw?.claudeAiOauth;
    if (!o?.accessToken) return { loggedIn: false };
    const valid = !o.expiresAt || Date.now() < o.expiresAt - 60000;
    // Identity (email/org) is NOT in .credentials.json — it's in the dir's
    // .claude.json (written because LOGIN also set CLAUDE_CONFIG_DIR=dir).
    let email = o.email || o.emailAddress || null, org = null;
    if (!email) {
      try {
        const sp = path.join(dir, '.claude.json');
        const cfg = typeof rd.json === 'function' ? rd.json(sp) : JSON.parse(rd.readText(sp));
        email = cfg?.oauthAccount?.emailAddress || null;
        org = cfg?.oauthAccount?.organizationName || null;
      } catch { }
    }
    // oatFile: the file is the long-lived token VibeSpace MATERIALIZED (lane pool-oat-materialize) —
    // the CLI reads it like a login, but there is no OAuth login in it (no refresh token). `oatFileGen` = WHICH token
    // (our mark's mint instant — lane oat-identity-fix: a reading judges only the generation the CLI read)
    // refreshable: a refresh token sits beside the access token — a LOGIN, never a long-lived token (the usage bearer law's
    // shape, login-expiry usageBearerOk); a boolean, the refresh token itself never leaves the file
    return { loggedIn: true, subscriptionType: o.subscriptionType || null, rateLimitTier: typeof o.rateLimitTier === 'string' && /^[a-z0-9_]{1,60}$/.test(o.rateLimitTier) ? o.rateLimitTier : null, email, org, accessToken: valid ? o.accessToken : null, refreshable: !!o.refreshToken, expiresAt: o.expiresAt || null, ...(oatFileOf(raw) ? { oatFile: true, oatFileGen: Number(raw.vibespaceOat && raw.vibespaceOat.mintedAt) || null } : {}) };
  } catch { return { loggedIn: false }; }
}

/** WHO THIS SIGN-IN FOLDER IS SIGNED IN AS (row B-87fd unit 2, src/account-identity.js): `{ email, seat, orgId }` or null.
 *  The seat is the PERSON's accountUuid and orgId its organizationUuid, kept APART (the record pairs them: one person holds a
 *  seat in each organisation), both as the CLI's own record names them (.claude.json oauthAccount). Round wvjd20mpa:
 *  - NO DEFAULT READER: only the handed snapshot answers (the kept facts' landing, src/account-display-facts.js) — without it,
 *    null; never a synchronous read of the folder (a mount) on the loop. The landing's ONE parse of each file is shared
 *    with parseClaudeAuth (rd.json).
 *  - THE CONFIG NAMES THE FOLDER'S LAST OAuth LOGIN, trusted only beside that login's own token (a refresh token: `claude
 *    login` writes one). A long-lived token — ours (login-expiry oatFileOf) or one pasted — names no seat and no organisation
 *    from it (else a token of one account beside an old login of another reads «same» as the old one: the false merge this
 *    row ends); and a config whose address differs from the credentials' own names none either (a stale record).
 *  - Malformed files or ids (not JSON, not strings) name nothing: null, never a throw.
 *  - THE RECORD NEVER NAMES A SEAT BY A CONFIG IT CANNOT TIE TO THE CREDENTIALS BESIDE IT (主开发 r2779): a /login inside one of the
 *    row's sessions writes the new account's credentials here while the config keeps the login before (sessions relocate only the
 *    secret store). A caller that knows the row passes `tied(claudeAiOauth) → boolean` (AccountManager: the login session the
 *    product's own sign-in saw — its deadline, refreshTokenExpiresAt, which a refresh keeps and a new sign-in replaces, or the
 *    refresh token it saw, by a hash in memory); untied ⇒ NO seat and NO organisation (the config's address alone stays: one
 *    address never makes «same» without an organisation on both rows). Without `tied` (a caller with no row) the config counts.
 *  Never part of parseAuth's answer (finalize sends that to the person's page); the ids stay in memory */
function claudeFolderIdentity(dir, rd, { tied = null } = {}) {
  if (!rd || typeof rd.facts !== 'function') return null;
  try {
    const s = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
    const parse = (p, text) => (typeof rd.json === 'function' ? rd.json(p) : JSON.parse(text()));
    const cp = path.join(dir, '.credentials.json');
    const raw = parse(cp, () => rd.facts(cp).text);
    const o = raw && typeof raw === 'object' ? raw.claudeAiOauth : null;
    if (!o || typeof o !== 'object' || !s(o.accessToken)) return null;
    const own = s(o.email) || s(o.emailAddress);
    const named = (x) => (x.email || x.seat || x.orgId ? x : null);
    if (!s(o.refreshToken)) return named({ email: own, seat: null, orgId: null });   // a long-lived token: nothing from the config
    let acct = null;
    try { const sp = path.join(dir, '.claude.json'); const c = parse(sp, () => rd.readText(sp)); acct = c && typeof c === 'object' && c.oauthAccount && typeof c.oauthAccount === 'object' ? c.oauthAccount : null; } catch { }
    const cfgEmail = s(acct && acct.emailAddress);
    if (own && cfgEmail && own.toLowerCase() !== cfgEmail.toLowerCase()) return named({ email: own, seat: null, orgId: null });   // another login's record
    if (typeof tied === 'function' && !tied(o)) return named({ email: own || cfgEmail, seat: null, orgId: null });   // a config not tied to these credentials
    return named({ email: own || cfgEmail, seat: s(acct && acct.accountUuid), orgId: s(acct && acct.organizationUuid) });
  } catch { return null; }
}

/** THE LAST LOGIN OF A FOLDER WHOSE SIGN-IN THE CLI ITSELF ENDED (row B-87fd identity unit 3, 主开发 r2536 R4) — the relogin's
 *  BEFORE ONLY: nothing else reads it, and who a folder IS stays claudeFolderIdentity's (law 5 untouched). → `{ email, seat, orgId }`
 *  from the config's oauthAccount, or null. Only beside THE CLI's OWN BLANKED RESIDUE, by its EXACT shape (src/login-state.js,
 *  src/login-expiry.js: a `/logout` or a passed refresh deadline blanks the tokens and keeps the deadline and scopes): accessToken
 *  and refreshToken the empty string, expiresAt 0, a numeric refreshTokenExpiresAt, a non-empty list of scope strings, and no mark
 *  of ours. A long-lived token, a live sign-in, a missing or malformed file are NOT it ⇒ null. No default reader (round wvjd20mpa).
 *  UNPROVEN, said: whether the vendor's sign-out also clears the config's account block — the door is right either way (it falls
 *  to the row's own word) */
function claudeFolderLastLogin(dir, rd, { tied = null } = {}) {
  if (!rd || typeof rd.facts !== 'function') return null;
  try {
    const s = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
    const parse = (p, text) => (typeof rd.json === 'function' ? rd.json(p) : JSON.parse(text()));
    const cp = path.join(dir, '.credentials.json');
    const raw = parse(cp, () => rd.facts(cp).text);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw[OAT_FILE_MARK]) return null;
    const o = raw.claudeAiOauth;
    const residue = !!o && typeof o === 'object' && !Array.isArray(o) && o.accessToken === '' && o.refreshToken === '' && o.expiresAt === 0
      && Number.isFinite(o.refreshTokenExpiresAt) && Array.isArray(o.scopes) && o.scopes.length > 0 && o.scopes.every((x) => typeof x === 'string' && x);
    if (!residue) return null;
    let acct = null;
    try { const sp = path.join(dir, '.claude.json'); const c = parse(sp, () => rd.readText(sp)); acct = c && typeof c === 'object' && c.oauthAccount && typeof c.oauthAccount === 'object' ? c.oauthAccount : null; } catch { }
    if (!acct) return null;
    const untied = typeof tied === 'function' && !tied(o);   // the residue keeps its login's deadline: tied to the row's last sign-in by it (r2779)
    const out = { email: s(acct.emailAddress), seat: untied ? null : s(acct.accountUuid), orgId: untied ? null : s(acct.organizationUuid) };
    return out.email || out.seat || out.orgId ? out : null;
  } catch { return null; }
}

/** LOGIN LIFETIME of an account dir (2026-09-07). The SAME file parseAuth
 *  already reads, asked a different question: not "is there a token" but "when
 *  does this LOGIN SESSION end". Read-only, never refreshes. A dir with no
 *  readable credentials answers 'unknown' — NO CLAIM, which every consumer
 *  treats as "do not block". Only harnesses whose credential format carries a
 *  login deadline declare this; the others simply do not, and accounts.js
 *  answers 'unknown' for them rather than inventing a verdict. */
// THE ONE CLI config file VibeSpace may write for claude (design-harness-settings
// §2): ~/.claude/settings.json — the hook entries AND the managed keys
// (cleanupPeriodDays) live in it, so `inject.hookFile` and `configFiles.settings`
// are the SAME object (test-harness-contract pins the identity; the path is
// spelled once, in the PURE table's `files.settings.rel`). CREATED BY US WHEN
// ~/.claude EXISTS ('dir-exists', lane hooks-create 2026-10-01): the CLI does
// NOT write settings.json on its first run — only when somebody changes a
// setting — so a fleet user who only chats never had one, VibeSpace's hooks
// were never registered and her agents never learned the tools. ~/.claude
// existing proves the CLI has run here; the directory itself is never created.
const SETTINGS_FILE = cliConfigFile(HARNESS_SETTINGS.claude.files.settings, { createIfMissing: 'dir-exists' });

function claudeLoginState(dir, now = Date.now(), rd = RR) {
  const fp = path.join(dir, '.credentials.json');
  let raw = null;
  // a MISSING file is said apart from an unreadable one (lane pool-silent-members R1): `absent` lets the row's long-lived
  // token answer for it (login-expiry withOat) — never «not logged in» for a member whose token file was taken back
  let fx = null;   // B-403e: the file's text and its write time in the run's ONE ask
  try { fx = rd.facts(fp); raw = JSON.parse(fx.text); } catch (e) { return e && e.code === 'ENOENT' ? { ...loginState(null, now), absent: true } : loginState(null, now); }
  // `writtenAt` = the file's last write. It is the ONLY on-disk clock that
  // says anything about when this login session STARTED, but it is NOT the
  // login time: every access-token refresh rewrites this file while
  // refreshTokenExpiresAt stays put, so on an actively-used account it walks
  // forward and "deadline − writtenAt" shrinks towards zero. Nothing may treat
  // it as the session length on its own — the watch only uses it at a moment
  // it WITNESSED the deadline change (login-expiry-watch.measureLoginSpan).
  let writtenAt = null;
  writtenAt = fx && Number.isFinite(fx.mtimeMs) ? fx.mtimeMs : null;
  return { ...loginState(raw, now), writtenAt };
}

/** THE GLOBAL-LOGIN GUESS at spawn (moved from ws-create's `_authAtSpawn`):
 *  a spawn with no account follows the CLI's GLOBAL login — record what that
 *  was RIGHT NOW so the badge can warn about API billing; the stream's init
 *  record (apiKeySource) later confirms or overrides it. */
function claudeAuthAtSpawn({ hostId, accounts }) {
  if (hostId) return 'remote-global';
  return accounts?.subscriptionStatus?.().loggedIn ? 'subscription'
    : (accounts?.cliPrimaryKey?.().present ? 'console' : 'unknown');
}

const isJsonObject = (v) => { try { const o = JSON.parse(v); return !!o && typeof o === 'object' && !Array.isArray(o); } catch { return false; } };
/** The usage statusline rides the CLI's `--settings` JSON (merged into one the
 *  spawn already carries — the existing arg is rewritten IN PLACE, as before). */
function withStatusline(line, command) {
  const { flags: args, text } = require('./claude-transport.js').flagWords(line);   // row B-4b24: in front of the program's own separator
  let settingsObj = {};
  const si = args.indexOf('--settings');
  // B-8dcf item two: a value that is not an inline JSON object is the PERSON's settings FILE — it governs, used as it is: the usage
  // statusline stands down (never a rewrite of the file into `{statusLine}` — the terminal road dropped the file whole)
  if (si >= 0 && args[si + 1] && !isJsonObject(args[si + 1])) { console.warn('[claude] usage statusline stands down: the session\'s own --settings is a file'); return line; }
  if (si >= 0 && args[si + 1]) { try { settingsObj = JSON.parse(args[si + 1]) || {}; } catch {} }
  settingsObj.statusLine = { type: 'command', command, padding: 0 };
  const sjson = JSON.stringify(settingsObj);
  if (si >= 0) { args[si + 1] = sjson; return [...args, ...text]; }
  return [...args, '--settings', sjson, ...text];
}

/** BILLING IDENTITY of a live session (moved from server.js sessionAuth): a
 *  named account / pool, else the stream's apiKeySource, else the spawn-time
 *  guess. `withHost` / `poolAuth` are server.js's generic helpers (host-name
 *  qualification, the ONE pooled shape). */
function claudeBillingIdentity(s, { accounts, withHost, poolAuth }) {
  if (s._accountId) {
    const a = accounts.get(s._accountId);
    if (!a && /^pv-/.test(String(s._accountId))) return providerBillingIdentity(s, accounts, withHost);   // lane lg-providers: a third party
    if (!a && typeof accounts.held === 'function' && accounts.held()) return withHost({ source: 'unknown', name: null });   // r3044 (5): the list UNREAD makes no billing claim (never the amber «API key»)
    if (a && a.type === 'pooled') return poolAuth(a);
    // A named SUBSCRIPTION account bills the subscription (not API) — show its
    // name, no amber key warning.
    if (a && (a.type || 'api') === 'subscription') return withHost({ source: 'subscription', name: a.name });
    return withHost({ source: 'api-key', name: (typeof accounts.nameShownOf === 'function' ? accounts.nameShownOf(s._accountId) : a?.name) || 'API key', accountId: s._accountId });   // NO key tail (B-ba7d: the live payload reaches every client; the page lays the person's read on by id)
  }
  const src = s._apiKeySource;
  if (src === 'none') return withHost({ source: 'subscription' });
  if (src === '/login managed key') return withHost({ source: 'api-console' });
  if (src === 'ANTHROPIC_API_KEY') return withHost({ source: 'api-key', name: 'env key' });
  if (typeof src === 'string' && src) return withHost({ source: 'api-other', detail: src });
  const at = s._authAtSpawn;
  if (at === 'subscription') return withHost({ source: 'subscription', guessed: true });
  if (at === 'console') return withHost({ source: 'api-console', guessed: true });
  if (at === 'env-key') return withHost({ source: 'api-key', guessed: true });
  // remote session with no explicit account: billed by the HOST's own CLI
  // login — a real subscription-or-key on that machine, never "unknown"
  // (2.188.0: remote TERMINAL sessions showed "KEY?" forever — apiKeySource
  // is chat-stream-only and the /proc backfill probes the LOCAL ssh wrapper).
  if (at === 'remote-global') return withHost({ source: 'subscription', guessed: true });
  return withHost({ source: 'unknown' });
}


/** THE THIRD-PARTY PROVIDER SPAWN (lane lg-providers, B-d578 U2 — design q-045 §2.3, measured on claude 2.1.296 against a
 *  loopback recorder, q-045 §1.2): a provider record (an Anthropic-compatible address) + its key → what the CLI reads.
 *  PURE. `home` = an EMPTY secret-store dir of this provider's own (CLAUDE_SECURESTORAGE_CONFIG_DIR): the machine's
 *  subscription login is not in it, so the CLI cannot fall back to it — the key is the only credential the child holds.
 *  The model env (D7): every alias the CLI resolves on its own side (opus / sonnet / haiku / fable, the small-fast one)
 *  lands on the provider's row — the record's alias when it names one, else the default — never a claude-* id at a
 *  third party. The key rides the ENV only (localEnv; remote: `secret`, ONE 0600 file); argv carries nothing. */
function claudeProviderSpawn({ provider, key, home }) {
  const p = provider || {};
  const keyVar = p.auth === 'x-api-key' ? 'ANTHROPIC_API_KEY' : 'ANTHROPIC_AUTH_TOKEN';
  const rows = Array.isArray(p.models) ? p.models : [];
  const def = String(p.defaultModel || (rows[0] && rows[0].id) || '');
  const al = (name) => { const a = p.aliases && p.aliases[name]; return a && rows.some((r) => r.id === a) ? String(a) : def; };
  // the OTHER key variable and the cloud switches EMPTIED (an ambient ANTHROPIC_AUTH_TOKEN outranks a key in ANTHROPIC_API_KEY;
  // CLAUDE_CODE_USE_BEDROCK / _VERTEX would send the turn elsewhere — adversarial read r1)
  const other = keyVar === 'ANTHROPIC_API_KEY' ? 'ANTHROPIC_AUTH_TOKEN' : 'ANTHROPIC_API_KEY';
  const env = { ANTHROPIC_BASE_URL: String(p.baseUrl || ''), [keyVar]: String(key || ''), [other]: '', CLAUDE_CODE_USE_BEDROCK: '', CLAUDE_CODE_USE_VERTEX: '' };
  if (home) env.CLAUDE_SECURESTORAGE_CONFIG_DIR = home;
  if (def) Object.assign(env, { ANTHROPIC_MODEL: def, ANTHROPIC_DEFAULT_OPUS_MODEL: al('opus'), ANTHROPIC_DEFAULT_SONNET_MODEL: al('sonnet'), ANTHROPIC_DEFAULT_HAIKU_MODEL: al('haiku'), ANTHROPIC_DEFAULT_FABLE_MODEL: al('fable'), ANTHROPIC_SMALL_FAST_MODEL: al('haiku') });
  return { localEnv: env, argv: [], secret: { var: keyVar, value: String(key || '') }, plainEnv: Object.fromEntries(Object.entries(env).filter(([k]) => k !== keyVar)) };
}
/** a provider session's badge (adversarial read r1, MAJOR 3): not an account — its record's name and tail, billed by use
 *  ('api-other': the page draws it as pay-per-use with the name) — never «API key» / «ChatGPT» */
function providerBillingIdentity(s, accounts, withHost) {
  const p = accounts && typeof accounts.providerRecordOf === 'function' ? accounts.providerRecordOf(s._accountId) : null;
  return withHost({ source: 'api-other', name: (p && p.label) || 'Third-party model', provider: true, accountId: s._accountId });   // NO key tail (B-ba7d)
}

module.exports = {
  id: 'claude',
  label: 'Claude Code',
  kind: 'chat',                 // chat + terminal
  caps: BACKEND_CAPS.claude,
  Adapter: ClaudeCodeAdapter,
  adapterConfig: (cfg) => ({ claudeCmd: cfg.claudeCmd, chatWrapper: cfg.chatWrapper, ptyWrapper: cfg.ptyWrapper, buffersDir: cfg.buffersDir }),
  wrapper: 'data/bin/chat-wrapper.js',
  Normalizer: MessageManager,
  // STORE (S3): everything "where do this harness's conversations live and
  // how are they read" — routes/sessions and transcript-service call these,
  // never a backend ternary. discover = the lock-first sweep (RUNNING
  // detection: locks + tmux + webui pids; moved verbatim into session-store).
  store: {
    discover: store.discoverClaudeSessions,        // async ({activeSessions, webuiPids, devSnap}) → session entries
    discoverInSweep: true,   // B-891e: the route runs this discover OFF the loop, in the sessions sweep's worker (src/sessions-sweep.js)
    locate: (id, cwd) => store.findSessionJsonlPath(id, cwd), // (sessionId, cwd) → path|null
    standsAt: (id, cwd, also = []) => store.transcriptStandsAt(id, cwd, { also }),   // where it stands now, looked for beside the loop → path · null: nowhere · undefined: not known (src/server/conversation-record.js)
    transcripts: () => store.oneTranscriptIndex(),   // …and of all of them, one walk → { ok, has(id), at(id), away }
    placeOf: (id, cwd) => store.knownPathOf(id, cwd),   // r9990 (a), r10056 (ii): the place with no find and no read (the E4 attach's) — a find's path, else the folder's own path, computed
    placesOf: (id, cwd) => store.placesOf(id, cwd),   // r15241: the places a find would take, from memory — an older page's reader asks each in the transcript worker, never on the hub's loop
    notePlace: (id, fp) => store.notePlace(id, fp),   // …and where the worker's search found it, remembered as a find's answer
    clearsAfter: (setting) => { const n = Number(setting('transcriptRetentionDays')); return n > 0 ? n : 30; },   // row B-333c: after how many days of rest it takes a conversation away: as it is set here, else its own default (a longer one in its own file costs nothing: a copy is made sooner)
    recordFrom: 'file',   // row B-333c: a conversation's record is made of the program's own transcript (src/record-pass.js); made and checked, and shown to nobody yet
    locateIsProof: true, // a null from locate PROVES no transcript is here (a conversation IS its .jsonl) — the transcript worker's `locate` op
    // lane chat-attachments-persist (the cut): WHERE A PICTURE SITS IN THIS HARNESS'S RECORD — src/transcript-picture.js reads
    // a picture back from the line it came in through these: the bytes a line holding one carries (a tool result's image
    // block; the owner's rescue stub, so a place there says «rescued»), the record's key (its uuid — the live stream's is the
    // same, measured on 2.1.322), its pictures in document order (the message's own image blocks and each tool result's, as
    // message-manager.js pictureOrdinalsOf counts them), and a sub-agent's records in <session>/subagents/agent-<id>.jsonl
    pictures: {
      marks: ['"type":"image"', '"text":"[rescued '],
      subagents: true,
      keyOf: (r) => r.str(r.get(r.root, 'uuid')),
      picturesOf: (r) => {
        const out = [];
        const push = (src) => { const d = r.get(src, 'data'); out.push(r.str(r.get(src, 'type')) === 'base64' && r.isStr(d) ? { mediaType: r.str(r.get(src, 'media_type')), span: d } : null); };
        for (const blk of r.items(r.get(r.get(r.root, 'message'), 'content'))) {
          const ty = r.str(r.get(blk, 'type'));
          if (ty === 'image') push(r.get(blk, 'source'));
          else if (ty === 'tool_result') for (const sub of r.items(r.get(blk, 'content'))) if (r.str(r.get(sub, 'type')) === 'image') push(r.get(sub, 'source'));
        }
        return out;
      },
      rescued: (r) => r.items(r.get(r.get(r.root, 'message'), 'content')).some((it) => r.str(r.get(it, 'type')) === 'text' && /^\[rescued /.test(String(r.str(r.get(it, 'text')) || ''))),
    },
    // THE RESUMABLE ID (lane dead-socket-keeps-chat-meta): the conversation a session meta can be RESUMED by — boot-restore's
    // retireDeadSocket keeps a dead local session STOPPED when this answers, deletes it when it answers null (PURE, no fs)
    resumeIdOf: (meta) => idOf(meta && meta.claudeSessionId) || idOf(meta && meta.backendSessionId), // the CLI's session uuid (spawn.conversationIdField), else the generic twin
    transcriptPathOf: (id, cwd) => store.transcriptPathOf(id, cwd), // (sessionId, cwd) → path|null — PURE (no fs): the person's CLI index carries it
    // RESUME CONTINUITY (B-6b6d, round 2): claude declares NEITHER
    // `lastTurnModel` NOR `lastTurnEffort`, and the ABSENCE is the whole
    // declaration (src/resume-continuity.js: a knob with no source sends
    // NOTHING on a resume, never the instance default). Both knobs are absent
    // for the SAME reason — nothing claude writes records them in a form a
    // spawn can command:
    //   · EFFORT: nothing anywhere records the effort a turn ran at.
    //   · MODEL: every assistant record names the model that SERVED it, but
    //     never its context-window variant — measured over 2650 local
    //     transcripts, ZERO `message.model` values carry a `[…]` suffix while
    //     the CLI's own model_refusal_fallback records prove conversations on
    //     `claude-fable-5[1m]`. Commanding the served id would turn a 1M
    //     conversation into a 200k one on every resume. The reader round 1
    //     shipped for this is gone; the long-form reasoning (and the classifier
    //     -reroute measurement that also broke it) is in session-store.js.
    // So a claude resume commands neither knob and the CLI's own session
    // record — variant-exact — decides. Adding a hook back here is all it takes
    // if a future CLI records the commanded value.
    warmTranscript: (id, cwd, opts) => store.warmSessionJsonlAsync(id, cwd, { ...(opts || {}), steps: 'behind' }),   // worker-side parse cache: a conversation's records, and never the wait for a long look through its whole file for the steps (主开发 r19447): warmTaskState has those
    noteUnanswered: store.noteHostUnanswered,      // 主开发 r7942: hosts.fetchTranscript's failure (a cause) or its answer (null) — the load says «not loaded»
    hostUnanswered: store.hostUnansweredOf,        // …and the gap family reads it when its own fetch was throttled
    forgetUnanswered: store.forgetHostUnanswered,  // r8097 (3): a removed machine's notes go with it (src/hosts.js remove)
    warmTaskState: store.warmSessionJsonlAsync,    // B-299b A2: before EVERY taskState answer (the attach's payload) — the task-tool scan rides this warm; `standing: true` (a loaded conversation): its kept facts, never its tail again (B-54e3 unit 7)
    letTailGo: store.letTailGo,                    // B-54e3 unit 7 (主开发 r15241): a window drew the conversation — its parsed tail goes, the facts a status asks stay
    // row B-a417: ITS PROGRAM TAKES ROWS OUT OF ITS OWN FILE (an answer that broke off, a message taken back in place). `names`: how the names of its records' cards begin, the program's own ids (src/message-manager.js recordKey);
    // `beginsAt`: the byte at which a reader's list begins in the file, or null where it is not known; `everyLine`: the file's records from that byte on, a helper's lines too, which no list holds. Asked by the search over every
    // conversation (src/search-index-worker.js dropGone)
    rowsOfRecords: { names: ['m:', 'u:'], beginsAt: (records) => { const at = store.residentStartOf(records); return at && Number.isFinite(at.byte) ? at.byte : null; }, everyLine: store.everyLineOf },
    messageRuns: true,                             // its file holds ONE message as several records (src/history-seam.js): where a loaded part begins is the run rule's answer (主开发 r16099)
    ringKeepsQueue: true,                          // B-54e3 (主开发 r14394 M2): its output ring carries the last OWED queue record through every trim (src/chat-ring.js) — a rebuild from it redraws the queue's rows, so C3 needs no «queued» hold for it
    ringReader: true,                              // STAGE B (r7043): its reader with { ringOnly: true } reads NO transcript — the output ring alone answers a window not on screen (status, asks, the queue, the live tasks)
    taskStateFromTranscript: true,                 // its task state is READ FROM ITS TRANSCRIPT: a conversation on another machine is asked of that machine (transcript-service taskState) — a harness whose state lives elsewhere (codex's wrapper side file) leaves it unset
    createReader: (session, sessionId, opts) => new store.SessionMessages(session, sessionId, opts || {}), // SessionMessages-shaped reader
    homeRename: require('./claude-home'),           // ~/.claude/projects re-encoding after a home rename (server.js / boot-restore call it)
    writerSweep: claudeWriterSweep,                  // (rid, shq, {otherSids}) → POSIX sweep script (writer-sweep.js runs it)
    // the incident SCENE (src/incident.js, dc-twins M4 — local and remote read the same row): the process word, the
    // lock files the CLI deletes on exit, the state dirs worth a listing [label, $HOME-relative dir, max], the CLI
    scene: { process: 'claude', locks: '.claude/sessions', listings: [['project dirs', '.claude/projects', 30]], version: 'claude' },
    // WHAT THE PROGRAM KEEPS OF ONE CONVERSATION (row B-333c: src/program-files.js): its transcript in each project folder that has it (a rescue's backup beside it), the folder of its helpers and long outputs, and what stands under its id in the program's other
    // folders: copies of files from before its edits, its to-dos, its environment, pasted pictures, what the program's own report says of it. The transcript is named first, for the first goes last. The program's list of typed lines is one file for all of them, and stays
    ownFiles: { home: '.claude', homes: async () => [path.join(os.homedir(), '.claude')], globs: (id) => [`projects/*/${id}.*`, `projects/*/${id}`, ...['file-history', 'todos', 'session-env', 'tasks', 'debug', 'image-cache', 'usage-data/*'].flatMap((d) => [`${d}/${id}`, `${d}/${id}.*`, `${d}/${id}-*`])], shared: ['typed'] },
    // remote transcript location (hosts.fetchTranscript): where find(1) looks + the cache name
    remoteFind: (id) => ({ root: '"$HOME"/.claude/projects', findExpr: `-maxdepth 2 -name ${JSON.stringify(id + '.jsonl')}`, cacheRel: id + '.jsonl', maxBytes: 64 * 1024 * 1024 }),
  },
  quota: require('./claude-quota.js'),   // QuotaSignalSource (S4): normalize/signalFromStream/probe/classifyAuthFailure
  // CREDENTIAL mechanics (S2): where a named account lives, which env var
  // relocates the CLI's secret store, how to read its auth (read-only), what
  // the login is called, which store field holds the default account.
  creds: {
    subsDirName: 'subs',                       // data/subs/<id>
    files: ['.credentials.json', '.claude.json'], // what an account dir ships/backs up (export, remote tar)
    bumpFile: '.credentials.json',             // creds-mtime bump on pool symlink swap (the CLI's cred-cache invalidation)
    hostFactsKey: 'subscription',              // hosts.js backend-status facts bucket carrying this harness's login email
    longLivedToken: true,                      // `claude setup-token` oat accounts exist (accounts._oatMeta)
    supportsApiKeys: true,                     // account records may be API keys (type 'api'); subscription otherwise
    remoteSymlinks: {}, ensureTargets: [],     // nothing shared on the host — securestorage relocates the secret store only
    // remote poison-heal marker, read over the file as ONE line: the LOGIN holds a token — a wiped {} file, one a sign-out blanked, or one whose only
    // tokens are its MCP servers' must not win newest-wins (a shape this cannot read, a brace before the token, counts as a login: never deleted on a guess)
    probe: { file: '.credentials.json', marker: '"claudeAiOauth": *[{][^{}]*("accessToken": *"[^"]|[{])' },
    // WHOSE SIGN-IN AN ACCOUNT'S FOLDER ON ANOTHER MACHINE HOLDS (row B-9f45) — asked by the one road that sends a login there
    // (src/spawn/ssh.js), before that login is sent. `script` runs THERE by sh over "$d" (the folder) and prints only the names a
    // sign-in is known by, never a token; no login in the folder prints the one word «none». Its first line begins on a line of its own,
    // whatever a start file of that machine printed before it. `who` reads them by claudeFolderIdentity's order: the
    // login's own address where it names one, else the settings file's — beside a refresh token alone (a long-lived token is nobody's by
    // it); a person's id and an organisation only from a settings file of that same address. On a Mac the login itself is in the
    // Keychain, out of sight, so there the settings file alone is the reading
    heldLook: {
      script: 'o=$(tr -d "\\n\\r" 2>/dev/null < "$d/.credentials.json" | grep -o "\\"claudeAiOauth\\": *{[^{}]*" | head -n 1); '
        + 's=$(tr -d "\\n\\r" 2>/dev/null < "$d/.claude.json" | grep -o "\\"oauthAccount\\": *{[^{}]*" | head -n 1); '
        + 'if printf %s "$o" | grep -q "\\"accessToken\\": *\\"[^\\"]"; then printf %s "$o" | grep -q "\\"refreshToken\\": *\\"[^\\"]" || s=; '
        + 'elif [ "$(uname -s 2>/dev/null)" = Darwin ] && [ -e "$d/.claude.json" ]; then :; else printf "\\nnone\\n"; exit 0; fi; '
        + 'printf "\\nown %s\\n" "$(printf %s "$o" | grep -o "\\"email\\(Address\\)*\\": *\\"[^\\"]*" | head -n 1)"; '
        + 'printf "cfg %s\\n" "$(printf %s "$s" | grep -o "\\"emailAddress\\": *\\"[^\\"]*" | head -n 1)"; '
        + 'printf "sid %s\\n" "$(printf %s "$s" | grep -o "\\"accountUuid\\": *\\"[^\\"]*" | head -n 1)"; '
        + 'printf "org %s\\n" "$(printf %s "$s" | grep -o "\\"organizationUuid\\": *\\"[^\\"]*" | head -n 1)"',
      who(out) {   // null: an answer that holds none of the script's lines, so no reading; `none`: the script's own word for «no login there»
        if (!/^own /m.test(String(out || ''))) return /^none$/m.test(String(out || '')) ? { email: null, seat: null, orgId: null, none: true } : null;
        const said = (k) => { const m = new RegExp(`^${k} "[A-Za-z]+": *"([^"]+)$`, 'm').exec(String(out || '')); return m ? m[1].trim() || null : null; };
        const own = said('own'), cfg = said('cfg'), one = !!cfg && (!own || own.toLowerCase() === cfg.toLowerCase());
        return { email: own || cfg, seat: one ? said('sid') : null, orgId: one ? said('org') : null };
      },
    },
    // Pre-seed an isolated login dir's .claude.json with the onboarding-complete
    // flags so `claude auth login` under CLAUDE_CONFIG_DIR=dir skips first-run
    // onboarding; the identity lands IN the dir — the global ~/.claude.json is
    // never clobbered.
    seedDir(dir) {
      const seed = { hasCompletedOnboarding: true, hasTrustDialogAccepted: true, theme: 'dark' };
      try { const g = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.claude.json'), 'utf-8')); if (g.theme) seed.theme = g.theme; } catch { }
      try { fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify(seed), { mode: 0o600 }); } catch { }
    },
    authFile: '.credentials.json',
    // WHAT TELLS THIS SIGN-IN FROM ANOTHER (row B-8764): the piece of `authFile` that a new sign-in changes, handed to accounts.signInMarkOf alone, which keeps its
    // digest. The CLI's own refresh changes it too, and rightly: it got through behind the refusal, so the vendor takes this sign-in again
    signInMark: (o) => (o && o.claudeAiOauth && o.claudeAiOauth.accessToken) || null,
    // OPTIONAL (2026-09-07): the login-session deadline this credential format
    // carries. Declared only where the format has one — an absent key is the
    // honest "this harness makes no claim".
    loginState: claudeLoginState,
    spawnEnvVar: 'CLAUDE_SECURESTORAGE_CONFIG_DIR',
    // B-6be2 (src/harness-env.js): the CLI's whole config dir — the machine login a no-account spawn
    // rides, so agents keep it and jobs drop it — and the key/token names the account resolver writes
    // (accounts.resolveForSpawn localEnv). Every `creds.*EnvVar(s)` joins the job door's strip.
    homeEnvVar: 'CLAUDE_CONFIG_DIR',
    keyEnvVars: ['ANTHROPIC_API_KEY', 'CLAUDE_CODE_OAUTH_TOKEN'],
    // a third-party provider (an Anthropic-compatible address + its own key): the spawn plan (lane lg-providers U2)
    providerSpawn: claudeProviderSpawn,
    // THE PROVIDER TEST's own words (lane lg-providers U4, src/server/provider-test.js): one non-interactive «ok», one turn —
    // ONLY ever with a third party's address and key, in a child whose homes are empty (never a subscription: §ban-safety)
    // (not --bare: its own help says Anthropic auth there is ANTHROPIC_API_KEY or apiKeyHelper only — the presets' bearer key
    // would read as refused; the empty homes keep the run as bare as --bare would; adversarial read r1)
    providerTest: { argv: (model) => ['-p', 'ok', '--max-turns', '1', '--settings', '{"apiKeyHelper":""}', '--disallowedTools', 'Bash,Read,Edit,Write,WebFetch,WebSearch,Glob,Grep,NotebookEdit,Task,Agent,TodoWrite,ExitPlanMode,Skill', ...(model ? ['--model', String(model)] : [])] },
    loginLabel: 'Claude',
    defaultIdField: 'defaultAccountId',
    // THE KEY HELPER THAT OUTRANKS THE LOGIN (2.191.0; unit «billing pick alive», src/billing-pick.js): a helper this setting
    // names in this file of the CLI's config dir (homeEnvVar, else ~/.claude, on the machine the CLI runs on) bills every turn,
    // whatever login the CLI holds — a subscription pick sets it aside at spawn (buildSessionArgs neutralizeKeyHelper)
    keyHelper: { setting: 'apiKeyHelper', file: 'settings.json' },
    // HOW A START IS PAID, for whoever judges one before it is made (row B-5418, the limits of a team): on the machine's own sign-in, or on that of an account of VibeSpace's (`at` = its folder, where the sign-in lies then). `read(file)` → what its JSON holds, null where the file is not there
    // → 'subscription' | 'billed' | 'beside', it bills by use too, and not by its sign-in: what stands in the person's settings of the program, or where the hub runs, pays for every start | null, not known | 'none', no sign-in is seen here (of the machine's own alone: on an account without one nothing starts, and its record's word stands).
    // In the program's own order: a token of the environment (the other key names reach no agent, src/harness-env.js), a switch that sends its turns to a cloud, on in the environment or in its settings, whatever login lies beside it, the key
    // helper, a key in its settings, the login. Behind an address of the person's own nobody here can say who pays. An account that says of itself that it bills by use does, whatever holds its login. A Mac keeps the login in the keychain: there the settings file names the account, and it is known only where the account's
    // own field says how it is billed (the program asks that very field; how a console login stands there was not measured).
    // ON AN ACCOUNT all of that is asked as well, for the person's settings and the environment are read by the program all the same, and an account's folder says itself how it is billed. But for the key helper: a pick sets it aside (src/billing-pick.js)
    async ownPays(read, env = process.env, at = null) {
      const { ENV_SWITCHES, switchedOff } = require('../claude-route-names.js'), dir = env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), set = (await read(path.join(dir, this.keyHelper.file))) || {}, own = set.env && typeof set.env === 'object' ? set.env : {};
      const cloud = [env, own].some((e) => Object.entries(e).some(([k, v]) => ENV_SWITCHES.has(k.toUpperCase()) && !switchedOff(v))); if (env.ANTHROPIC_AUTH_TOKEN || cloud || (!at && set[this.keyHelper.setting]) || own.ANTHROPIC_API_KEY || own.ANTHROPIC_AUTH_TOKEN) return 'beside';
      if (env.ANTHROPIC_BASE_URL || own.ANTHROPIC_BASE_URL) return null; const said = (await read(path.join(at || (env.CLAUDE_CONFIG_DIR ? dir : os.homedir()), '.claude.json'))) || {}, how = String((said.oauthAccount || {}).billingType || ''); if (how === 'usage_based') return 'billed'; if (at) return 'subscription';
      const login = await read(path.join(dir, '.credentials.json')); if (login && login.claudeAiOauth && login.claudeAiOauth.accessToken) return 'subscription'; return said.primaryApiKey ? 'billed' : how.includes('subscription') ? 'subscription' : said.oauthAccount ? null : 'none';
    },
    spawnForm: 'securestorage',                // accounts.resolveForSpawn: subscription (pool link / oat) or API key; spawnEnvVar relocates the secret store
    legacyGlobalKey: '__global__',             // the pre-registry harness: its machine login's usage key; its records may omit `backend`
    keychainSensitive: true,                   // darwin keychain service name hashes the env string ⇒ pools need Linux
    parseAuth: parseClaudeAuth,
    // the files parseAuth and loginState open — the accounts list reads them OFF the loop (B-360d, src/account-display-facts.js)
    displayFiles: (dir) => [path.join(dir, '.credentials.json'), path.join(dir, '.claude.json')],
    // …and what the list KEEPS of each after the parse (round wldn7whag): only what its list-time readers read — the login's own
    // shape (claudeLoginState) and our long-lived-token mark; the settings file keeps NO text (parseAuth read its identity at landing)
    // …and WHO the folder is signed in as, read in the same landing and kept in memory only (row B-87fd unit 2)
    folderIdentityOf: claudeFolderIdentity,
    // …and the LAST login of a folder the CLI itself signed out — the relogin's BEFORE only (row B-87fd identity unit 3, R4)
    folderLastLoginOf: claudeFolderLastLogin,
    displayKeep: (p) => (path.basename(p) === '.credentials.json' ? (o) => (o && typeof o === 'object' ? { claudeAiOauth: o.claudeAiOauth, ...(o[OAT_FILE_MARK] ? { [OAT_FILE_MARK]: o[OAT_FILE_MARK] } : {}) } : null) : null),
  },
  // AUTO-RESUME'S RESUME VERB (owner ruling 2026-09-08: auto-resume is generic,
  // "形式可以不一样 — 有些是发消息, 有些是 start turn 之类的固有指令"). This is
  // ONE of the two harness-specific halves; the other is quota.signalFromStream
  // above. Everything else — the timer, the loop breaker, the notices, restart
  // survival — is src/server/auto-resume.js and is harness-neutral.
  //   FORM 'message': claude's continue is an ordinary USER MESSAGE. The wrapper
  //   takes the adapter's stream-json chat-input frame on stdin and the CLI runs
  //   it as if it had been typed — which is exactly what the CLI's own TUI
  //   auto-continue does, so the conversation sees nothing new.
  // `deps.sendChatInput` is the ORCH channel (server.js's sendToSession) — the
  // descriptor names the verb, the orchestrator owns the socket, so this file
  // stays SHARED and the daemon can still bundle it.
  resume: {
    form: 'message',
    deliver: (session, text, deps) => !!deps.sendChatInput(session, text),
  },
  rewind: { request: (plan, opts) => ClaudeCodeAdapter.rewindRequest(plan, opts), files: (body, opts) => ClaudeCodeAdapter.rewindFilesRequest(body, opts) }, // B-437e: THIS harness's roads (rewind_conversation; the files tier's rewind_files)
  // SPAWN FACTS (lane dc-ws-create): what src/ws-create.js used to ask as
  // `backend === 'claude'` — rows/hooks of the spawn contract (./index.js SPAWN_ROWS).
  spawn: {
    strictestPermission: 'default', // it asks before an edit or a command; «plan» holds its edits back and does not carry the work on, so «default»
    permissionOrder: BACKEND_CAPS.claude.modeOrder,
    conversationIdField: 'claudeSessionId', // the resume guard + the session's stamp read it beside backendSessionId
    // a host-less resume of a conversation NOT here is looked for in the remote caches (2.297.0)
    // (off the loop, one file after another: row B-04b2; `cwd` = the folder it was started in, asked first)
    isLocalConversation: async (id, { cwd = '' } = {}) => {
      const projectsDir = path.join(os.homedir(), '.claude', 'projects'), there = (d) => fs.promises.access(path.join(projectsDir, d, id + '.jsonl')).then(() => true, () => false);
      if (cwd && await there(store.cwdToProjectDir(cwd))) return true;
      for (const d of await fs.promises.readdir(projectsDir).catch(() => [])) if (await there(d)) return true;
      return false;
    },
    hostHeldLogin: true,          // a remote sub- account the host alone holds is rescued through evaluateOnHost (B-f531)
    authAtSpawn: claudeAuthAtSpawn,
    resumeMayFork: true,          // resuming a locked conversation mints a new id the parser adopts (2.219.0)
    sameIdArgs: claudeSameIdArgs, // a conversation without a word has no file to go on in (row B-853f)
    statusline: withStatusline,   // only the claude CLI understands --settings (a shell/codex spawn exits on it)
    localPipe: true,              // R6: agentd.localPipeSessions may route a local chat spawn through the device-#0 pipe
    otelExport: true,             // local spawns export api_request telemetry to the loopback OTLP receiver (B-345b)
  },
  billingIdentity: claudeBillingIdentity,
  // THE DECLARED UI ROW (lane dc-client-billing, 2026-10-04): billing words, the accounts-store default field,
  // the usage bucket, effort/lock facts and the legacy id forms — the chrome reads THESE, never an id. The
  // client META mirrors it key for key (test-harness-contract deep-compares). effortExtras (lane effort-ultracode): the effort
  // rows that are NOT --effort values — appended AFTER the CLI's parsed levels, never replaced by them; a row
  // whose requiresLevel the probe did not parse is absent by name (ultracode spawns as --effort xhigh). effortLevels
  // 'cli-help' = the levels are the CLI's own --help parse (src/harness-efforts.js answers them per backend).
  ui: { billing: { globalLogin: 'Subscription', cliLogin: 'CLI login', pickLogin: 'Subscription (Pro/Max login)', pickLoginHost: '', planSuffix: ' (Pro/Max)', switchLogin: 'Subscription (Pro/Max)', defaultIdField: 'defaultAccountId', apiKeys: true, longLivedToken: true, hostLogin: true, machineUsage: true, usage: 'accounts', globalUsageKey: '__global__', estimates: true }, effortReport: 'commanded', effortLevels: 'cli-help', effortExtras: [{ value: 'ultracode', label: 'Ultracode', hint: 'xhigh effort + standing dynamic-workflow orchestration', requiresLevel: 'xhigh' }], modelLock: true, legacyIds: true, resumeResend: true, subagents: 'virtual', statusBar: { context: 'reported', cache: true, odometer: false, model: true, duration: false, windows: null } },
  expirySweep: require('./claude-oat-expiry.js').checkOatExpiry, // the long-lived setup-token expiry notices (B-211a; server.js's sweep timer asks every descriptor)
  laidAt: Object.freeze([Object.freeze({ word: '.local/bin/claude', file: '.local/share/claude/versions/<version>' })]),   // row B-6631: where its installer lays it, under the home: taking it off takes that, and nothing else that goes by its name (src/cli-update-plan.js planRemove)
  ownUpdate: Object.freeze(['update']),   // 主开发 r5800: the CLI's own updater (`claude update`) — the update door (src/server/cli-update.js) runs it on a copy no npm folder owns
  settingsPrefix: 'claude',
  // THE SETTINGS TABLE (design-harness-settings §2): joined by OBJECT IDENTITY
  // like `caps` above — the schema derives the Claude section from it, the
  // server reads every row through harnessSetting(), and every cli-config row
  // names one of `configFiles` below.
  settings: HARNESS_SETTINGS.claude,
  configFiles: { settings: SETTINGS_FILE },
  artifactTools: require('./artifacts-of.js').ARTIFACT_TOOLS.claude, // lane artifacts-prompt-hint: the tools the intro names (artifactsIntroLine)
  // B-e243 (lane lg-providers, 主开发 r12733): the vendor refused the conversation's model — THE recogniser the model ask stands on (the
  // tree's measured note at CLI 2.1.321; its probe file is not in the tree): src/harnesses/model-refusals.js
  refusalOf: require('./model-refusals.js').claudeRefusalOf,
  // row B-5418: how each state is known (./now-from.js)
  nowFrom: (({ recorded, format }) => Object.freeze({
    begins: recorded('2.1.312', 'its own state word (session_state_changed: running)'), ends: recorded('2.1.312', 'the turn\'s result, and its state word idle'),
    thinks: format('the vendor\'s stream: a block of thinking begins and ends', { where: 'a chat of this computer that shows its words as they come' }), writes: format('the vendor\'s stream: the letters of a text', { where: 'a chat of this computer that shows its words as they come' }),
    runs: recorded('2.1.312', 'the call of its Bash tool, till its result'), works: format('the call of any other tool, till its result'), yes: recorded('2.1.332', 'its state word requires_action, and the request it sends (can_use_tool)'), asks: format('the same request, for its tool AskUserQuestion'),
    helpers: recorded('2.1.312', 'the call of its Agent tool, till its result'), behind: recorded('2.1.281', 'its own list of what runs behind (background_tasks_changed)'),
    terminal: recorded('2.1.358', 'the small record it keeps of each of its processes (sessions/<pid>.json: busy, idle, waiting and for what)'),
    kept: (side) => ({ helpers: side.facts && Array.isArray(side.facts.bg) ? side.facts.bg.filter((t) => /^(local_)?(agent|workflow)$/.test(String((t && t.type) || ''))).length : null, asks: [], left: [] }),
  }))(require('./now-from.js')),
  // its compaction is said by its start hook, and answered there and then (src/agent-routes.js startCameIn). A REWIND by its answer to our request (row B-74ae): what a hook added to a message goes with it (主开发 r18634, measured at 2.1.358). It bears no time
  compactionSaid: Object.freeze({ words: ['"rewound":true'], of: (r) => { const a = (r && r.type === 'control_response' && r.response) || {}; return a.response && a.response.rewound === true && String(a.request_id).startsWith('vsr-') ? { id: a.request_id } : null; } }),
  artifactsOf: require('./artifacts-of.js').claude, // lane artifacts-model: Write / Edit / MultiEdit / NotebookEdit → the deliverable rows (src/artifacts.js)
  helperTranscriptsOf: require('./helper-transcripts.js').claude, // lane artifacts-handover: a Task / workflow agent's own transcript at its end → the parent's rows (via: subagent)
  helperFilesBehind: 'list',   // row B-512b: the list the hub keeps does not wait for those transcripts, it learns their files behind the answer; a View History does (nobody could tell it later: its cards of them stand from the first)
  // CONTEXT INJECTION strategy (S6): the CLI's own hooks carry task context
  // (SessionStart), per-prompt notices (UserPromptSubmit) and the stop-time
  // bookkeeping nudge (Stop); SessionStart output is honoured, so the
  // seen-gates in agent-routes advance on delivery.
  inject: {
    kind: 'hooks',
    hookFile: SETTINGS_FILE,               // the SAME object as configFiles.settings — one spelling of the path
    hookEvents: ['SessionStart', 'UserPromptSubmit', 'Stop'],
    // B-1bdf unit 1 (lane bl-windows, 主开发 r6856): THE SIGN-IN NOTICE's hook — on THIS hub's own machine ONLY (the plan the hub
    // applies to itself carries it; the plan shipped to a paired machine never does: unit 2). Its command starts node only when the
    // call's input names `prefilter` and always exits 0 (src/harness-config.js registerMatchedHookEntries).
    localHooks: [{ event: 'PreToolUse', matcher: 'Read|Edit|Write|MultiEdit|NotebookRead|NotebookEdit|Glob|Grep|Bash|PowerShell', prefilter: '.ssh|.aws|AWS_SHARED_CREDENTIALS_FILE|AWS_LOGIN_CACHE_DIRECTORY|application_default_credentials|CLOUDSDK_CONFIG|.azure|msal_token_cache|AZURE_CONFIG_DIR|.kube|KUBECONFIG|.docker|DOCKER_CONFIG|auth.json|REGISTRY_AUTH_FILE|.netrc|_netrc|NETRC|.git-credentials|git credentials|credentials.tfrc|.npmrc|NPM_CONFIG_USERCONFIG|npm_config_userconfig|TF_CLI_CONFIG_FILE|.pypirc|.gnupg|GNUPGHOME|.cargo|CARGO_HOME|.terraformrc|terraform.rc|print-access-token|get-access-token|export-credentials|aws_secret_access_key|aws_access_key_id|aws_session_token|--raw|auth token|--show-token|credential fill|credential-store|--export-secret' }],
    sessionStartHonoured: true,
  },
};
