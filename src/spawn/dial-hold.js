'use strict';
/**
 * THE HOLDER OF A PAIRED MACHINE'S TERMINAL (row B-fb3d, 主开发 r15048). PURE: four sh texts and their readers; it starts nothing.
 *
 * A paired terminal's program ran directly under the device agent's pty: a dropped link, a hub restart or an agent update ended it,
 * and the attach that came back sent the whole start line again — another conversation, another fork, a typed prompt billed again. Now
 * dtach on that machine holds the program (docs/design-remote-cs.md, decision 2) and the agent's pty holds only a dtach client.
 *
 * THE START LINE RUNS ONCE. Three locks, each enough alone:
 *   · the hub's: the attach sends START at most once in a window's life (data/bin/pty-wrapper.js remembers it was sent; not known = sent);
 *   · the verb: START creates (`dtach -c`), AGAIN only attaches (`dtach -a`) and holds no start command. Never `-A`, which starts its
 *     command when it finds no holder;
 *   · the machine's: START makes the MARK with mkdir, one act; a second START meets the mark and behaves as AGAIN.
 *
 * THE MARK: ~/.vibespace/hold/<sid>/ (0700) — `p` = the program's pid, birth and boot id, then its holder's (dtach's master) pid and birth,
 * one a line; `c` = the conversation id it was started to resume (a program that moved to another conversation inside itself keeps it: only a
 * CLI's own lock file tells that); `d` = where that machine's dtach is (an agent started again with another PATH still finds it); `bare` = no
 * dtach there (src/dtach-fact.js looked, the one search the machine's row reads too), the program runs as before and ends with its link: SAID in
 * the window before its first line, once, with that system's own command to copy (主开发 r15441 3 b); `stop` = its end was asked for before it had started, `left` = its window
 * gave it up before it had (a start that comes after either runs nothing; each word is taken back by its own writer alone); `w.<pid>` = a
 * window's client: its pid, birth and boot id, its shell's and its agent's pid and birth. Nothing else is
 * written there: no command, no account, no sign-in. The socket is /tmp/vs-<sid>, as the ssh road's; one that is not this user's own, or whose
 * holder is gone, is never attached to.
 *
 * The held program is run by an inner sh that writes its own pid and birth and then execs: the recorded pid IS the program's.
 * Every value travels as an ARGUMENT of a fixed text (主开发 r13927 S0 (b)), never as text of it — and THE START LINE STAYS IN NO PROCESS'S
 * ARGUMENTS: LAUNCH hands it on in the environment and execs, so the shell and the dtach master that live as long as the program name no
 * CLI and no conversation (a writer sweep reads arguments: src/harnesses/codex.js would have ended them for another conversation's
 * Resume); the program itself is started without that variable.
 *
 * THE PROGRAM'S END IS SAID, never guessed: START and AGAIN exit EXIT_ENDED for it, or the number of the sentence that says it (OVER, but MAY_LIVE's two), and
 * neither for anything else. EXIT_NO_ROAD and those two end the window and leave its program's end unsaid. Any other code — the agent's word
 * for a shell a signal ended is 0 — is a client that is gone, and the program's own fate is asked. AND THAT IT IS THERE is said too
 * (HELD_WORD, 主开发 r15117): written by the way back once the program is judged alive and before a client goes to it, never otherwise.
 * A signal is sent only to a pid whose recorded birth is proven the moment before (vs_same_proc, src/proc-identity.js: the sh twin, not
 * edited here — the device agent bundles that file, this one is the hub's alone).
 *
 * A BOOT ID THAT COULD NOT BE READ IS NO OTHER BOOT: where the boot alone disagrees (vs_hold_same asks again without it) nothing is judged gone.
 *
 * A CLIENT LEFT BEHIND (主开发 r15737). An agent that was killed ends none of its terminals, and on Linux a program started after a terminal
 * keeps that terminal open: the client on it stays attached, blocked on a terminal nobody reads, and dtach's master waits for it — the
 * program stalls, or the next window stays dark. AGAIN and STOP look at every `w.<pid>` first (vs_hold_left) and end a client whose agent, or
 * whose shell, is PROVEN gone; one a living agent holds is a second window and is left; one that cannot be judged is left and said. The empty
 * `w` says that a client was judged gone here: no record left is then no «could not be judged». With no dtach there that client IS the program:
 * where it was left, or not judged, the way back says that it may still run (never that it ended) and the mark stays, with the one record of it;
 * a stop asked once its window is gone, or lost its link and is not back (`gone`), leaves it standing too and answers that it lives, or is not
 * judged, with LEFT: no window comes back to it, so its end is owed, a person's Terminate too. On a Mac such a program is never signalled (its
 * birth is no kernel tick, `same`), but one whose shell or agent is gone has had its hangup and may be closing down: it is waited for, about
 * three seconds, before anything is said of it (vs_hold_closing). After
 * another boot of that machine, where a boot has an id, it is simply over. AN AGENT GONE BEFORE ITS SHELL BEGAN: the shell's parent is then who
 * adopted it; the system's first process and the user's service manager are known as that, and recorded with no birth.
 *
 * Gate: scripts/test-dial-terminal-hold.mjs (fast, a stand-in dtach), -owed.mjs (fast, a stand-in machine), scripts/test-agentd-session.mjs (heavy, the real ones).
 */
const { procIdentityShellFns } = require('../proc-identity.js');
const DTACH = require('../dtach-fact.js');

const D = '$';   // a shell `${…}` inside a template literal
const SID_RE = /^[A-Za-z0-9_-]{1,64}$/;   // so short that the holder's socket stays under every system's path bound
const sidOk = (sid) => SID_RE.test(String(sid == null ? '' : sid));

/** the exit codes START and AGAIN answer the bridge with */
const EXIT_ENDED = 75;         // the program ended in front of its window: this window is over, and nothing of it runs there
const EXIT_CLIENT_LOST = 76;   // the dtach client ended while the program lives: attach again
const EXIT_NO_ROAD = 77;       // no client can reach the program, and it lives or may: this window is over, and that its program is over is not said
// WHY A WINDOW IS OVER, IN ONE WORD (主开发 r16484): each sentence below that ends a window (WORDS) has an exit number of its own, said right
// beside it, and this is the one table of them. The number goes no further than the hub's bridge (overOf): the word rides the session's end to
// its page, which says it in the reader's language (src/lib/stopped-why.js heldOverText); no text of the machine travels. The two numbers above
// carry no word, and either is what a window opened by an earlier hub answers with, whatever it was told. A WINDOW'S CONFIG ON DISK HOLDS THE
// TEXT WITH THESE NUMBERS IN IT and a later hub reads its answer: a number is never changed and never given to another sentence (the suite pins
// the table), and a new sentence that does not prove its program over is written into MAY_LIVE with it
const OVER = Object.freeze({ ended: 81, endedBare: 82, gone: 83, unstarted: 84, stopped: 85, unchecked: 86, noRoad: 87 });
const MAY_LIVE = Object.freeze(['unchecked', 'noRoad']);   // as EXIT_NO_ROAD: that the program is over is not said
/** an exit number of START or AGAIN → { word: one of OVER's, or null: none was said, ended: its program is over } · null: this window is not over by it */
function overOf(code) {
  const word = Object.keys(OVER).find((w) => OVER[w] === code) || null;
  return word ? { word, ended: !MAY_LIVE.includes(word) } : code === EXIT_ENDED || code === EXIT_NO_ROAD ? { word, ended: code === EXIT_ENDED } : null;
}
// THE HOLDER'S WORD that the program is there (above): the one thing that lets the hub answer a way back `existing` (src/agentd/client.js
// openSession). A private control string (OSC … ST), a terminal shows nothing for it. A window's config on disk holds the text that writes it
// and a later hub reads it: this spelling never changes
const HELD_WORD = '\u001b]7727;vibespace-held\u001b\\';
// …and, before it, that an earlier client of this window could not be judged and was left alone (vs_hold_left): the hub's log says it, by a code
const UNREAD_WORD = '\u001b]7727;vibespace-client-unread\u001b\\';

// WHAT A PERSON READS in the window (English, as the wrapper's own lines are)
const WORDS = Object.freeze({
  ended: 'the program in this window ended while its machine was not connected; nothing was started again. A conversation can be resumed from the sidebar.',
  endedBare: 'the program in this window ended when the connection to its machine was lost: that machine has no dtach. Nothing was started again. Once dtach is installed there, new terminals keep running when the connection drops. A conversation can be resumed from the sidebar.',
  gone: 'no program of this window was found on the machine: it ended, or never started, while the connection was lost; nothing was started again. A conversation can be resumed from the sidebar.',
  unstarted: 'the connection to the machine was lost before the program in this window had started; nothing was started again.',
  stopped: 'this window was ended before its program had started; nothing was started.',
  unchecked: 'the connection to the machine was lost, and VibeSpace could not make sure that the program in this window ended: it may still run there. Nothing was started again. A conversation still running there is listed in the sidebar: end it there, then resume it.',
  noRoad: 'this window cannot reach its program on the machine any more. A conversation still running there is listed in the sidebar: end it there, then resume it. Anything else left there is ended.',
  noDtach: DTACH.SAY.no('the program in this window'),   // + «: <the command>», nothing behind it (a person copies it), or «.»
  windows: DTACH.SAY.windows('the program in this window'),
});

// a pid's birth in the form vs_same_proc compares (startToken's: the kernel's ticks, else ps in C and UTC)
const BIRTH = `vs_hold_birth() {
  VS_HB=; vs_hb_t=
  if [ -r "/proc/$1/stat" ]; then
    vs_hb_st=$(cat "/proc/$1/stat" 2>/dev/null)
    vs_hb_t=$(printf '%s\\n' "${D}{vs_hb_st##*) }" | cut -d' ' -f20)
    [ -n "$vs_hb_t" ] && VS_HB=l$vs_hb_t
  fi
  if [ -z "$VS_HB" ]; then
    vs_hb_t=$(LC_ALL=C LANG=C TZ=UTC0 ps -p "$1" -o lstart= 2>/dev/null | sed 's/^ *//;s/ *$//;s/  */ /g')
    [ -n "$vs_hb_t" ] && VS_HB=u$vs_hb_t
  fi
}`;

const FNS = `${procIdentityShellFns()}
${BIRTH}
vs_hold_at() { S=$1; M="$H/$S"; K="/tmp/vs-$S"; }
vs_hold_same() {
  vs_same_proc "$1" "$2" "$3" && return 0
  if [ "$VS_SAME_WHY" = gone ] && [ -n "$3" ] && vs_same_proc "$1" "$2" ''; then VS_SAME_WHY=unknown; fi
  return 1
}
vs_hold_held() {
  [ -n "$HP" ] && [ -n "$HT" ] || return 0
  vs_hold_same "$HP" "$HT" "$B" && return 0
  case "$VS_SAME_WHY" in gone|zombie|pid-recycled) return 1;; esac
  return 0
}
vs_hold_sock() { [ -S "$K" ] && [ -O "$K" ] && vs_hold_held; }
vs_hold_state() {
  ST=none; P=; T=; B=; HP=; HT=
  [ -d "$M" ] || return 0
  if [ -f "$M/bare" ]; then ST=bare; return 0; fi
  if [ -f "$M/p" ]; then { IFS= read -r P; IFS= read -r T; IFS= read -r B; IFS= read -r HP; IFS= read -r HT; } < "$M/p"; fi
  if [ -z "$P" ]; then vs_hold_sock && ST=nobirth; return 0; fi
  if [ -r /proc/self/stat ] && [ ! -d "/proc/$P" ]; then ST=dead; return 0; fi
  if vs_hold_same "$P" "$T" "$B"; then ST=alive; return 0; fi
  case "$VS_SAME_WHY" in
    gone|zombie) ST=dead;;
    pid-recycled) ST=recycled;;
    unknown-identity) if kill -0 "$P" 2>/dev/null && ! vs_ended "$P"; then ST=nobirth; else ST=dead; fi;;
    *) ST=unread;;
  esac
  return 0
}
vs_hold_rm() {
  if [ -n "$S" ] && [ -d "$M" ]; then
    if mv "$M" "$M.gone.$$"; then rm -rf "$M.gone.$$"; else rm -rf "$M"; fi
    rm -f "$K" "$HOME/.vibespace/bin/.tok-$S"
  fi 2>/dev/null
  return 0
}
vs_hold_judge() {
  VJ=unread
  if [ -n "$1" ] && [ -r /proc/self/stat ] && [ ! -d "/proc/$1" ]; then VJ=gone; return 0; fi
  case "$2" in l*) ;; u*) [ "$ST" = bare ] || return 0;; *) return 0;; esac
  if vs_hold_same "$1" "$2" "$3"; then case "$2" in l*) VJ=lives;; *) VJ=same;; esac; return 0; fi
  case "$VS_SAME_WHY" in gone|zombie|pid-recycled) VJ=gone;; esac
  return 0
}
vs_hold_end() { vs_same_proc "$1" "$2" "$CB" && kill -$3 "$1" 2>/dev/null; }
vs_hold_run() (
  CP=$(exec sh -c 'echo "$PPID"'); vs_hold_birth "$CP"; CT=$VS_HB; vs_hold_birth "$$"; YT=$VS_HB
  WF="$M/w.0"; case "$CT" in l*) WF="$M/w.$CP";; esac
  ( umask 077; printf '%s\\n%s\\n%s\\n%s\\n%s\\n%s\\n%s\\n' "$CP" "$CT" "$(cat /proc/sys/kernel/random/boot_id 2>/dev/null)" "$$" "$YT" "$PPID" "$AB" > "$M/new.$CP" && mv "$M/new.$CP" "$WF" ) 2>/dev/null
  [ -z "$HL" ] || { VS_HOLD_LINE=$HL; export VS_HOLD_LINE; }
  trap : INT QUIT
  exec "$@"
)
vs_hold_agent() { vs_hold_birth "$PPID"; AB=$VS_HB; case "$PPID $(cat "/proc/$PPID/comm" 2>/dev/null)" in '1 '*|*' systemd') AB=;; esac; }
vs_hold_closing() {
  vs_hold_judge "$YP" "$YT" "$CB"; vs_hl_y=$VJ; vs_hold_judge "$AP" "$AT" "$CB"
  case "$vs_hl_y.$VJ" in gone.*|*.gone) vs_hl_i=0;; *) vs_hl_i=15;; esac
  while vs_hold_judge "$CP" "$CT" "$CB"; [ $VJ = same ] && [ $vs_hl_i -lt 15 ]; do vs_hold_nap; vs_hl_i=$((vs_hl_i+1)); done
}
vs_hold_going() { vs_hl_i=0; while vs_hold_judge "$CP" "$CT" "$CB"; [ $VJ != gone ] && [ $vs_hl_i -lt $1 ]; do vs_hold_nap; vs_hl_i=$((vs_hl_i+1)); done; }
vs_hold_left() {
  LU=1; [ ! -e "$M/w" ] || LU=
  vs_hl_p=; vs_hl_rb=; vs_hl_b=$(cat /proc/sys/kernel/random/boot_id 2>/dev/null)
  for vs_hl in "$M"/w.*; do
    [ -f "$vs_hl" ] || continue
    [ "$LU" = 1 ] && LU=
    { IFS= read -r CP; IFS= read -r CT; IFS= read -r CB; IFS= read -r YP; IFS= read -r YT; IFS= read -r AP; IFS= read -r AT; } < "$vs_hl"
    vs_hold_judge "$CP" "$CT" "$CB"
    [ $VJ != same ] || vs_hold_closing
    if [ $VJ = lives ]; then
      vs_hold_judge "$YP" "$YT" "$CB"; vs_hl_y=$VJ; vs_hold_judge "$AP" "$AT" "$CB"
      case "$vs_hl_y.$VJ" in gone.*|*.gone) ;; lives.lives) vs_hl_p=$CP; continue;; *) LU=2; vs_hl_p=$CP; continue;; esac
      vs_hold_end "$YP" "$YT" HUP; vs_hl_n=5
      if [ "$ST" = bare ]; then vs_hold_end "$CP" "$CT" HUP; vs_hl_n=15; fi
      vs_hold_going $vs_hl_n
      if [ $VJ = lives ]; then vs_hold_end "$CP" "$CT" KILL; vs_hold_going 10; fi
    fi
    case $VJ in
      gone) rm -f "$vs_hl"; ( umask 077; : > "$M/w" ) 2>/dev/null; [ -z "$CB" ] || [ -z "$vs_hl_b" ] || [ "$CB" = "$vs_hl_b" ] || vs_hl_rb=1;;
      lives) vs_hl_p=$CP;;
      *) LU=2; vs_hl_p=$CP;;
    esac
  done
}
vs_hold_unread() { [ -n "$LU" ] || return 1; case "$ST" in none|dead|recycled) return 1;; esac; }
vs_hold_given_up() { [ ! -d "$M" ] || [ -e "$M/stop" ] || [ -e "$M/left" ]; }
vs_hold_say() { printf '\\r\\n\\033[33m[vibespace] %s\\033[0m\\r\\n' "$1"; }
${DTACH.FIND_SH}
vs_hold_dtach() {
  DT=; if [ -s "$M/d" ]; then IFS= read -r DT < "$M/d"; case "$DT" in /*) [ -x "$DT" ] && return 0;; esac; fi
  vs_dtach_find
}
vs_hold_nap() { if sleep 0.2 2>/dev/null; then :; else sleep 1; fi; }
vs_hold_settled() {
  vs_hs=0
  while [ $vs_hs -lt 5 ]; do vs_hold_state; case "$ST" in alive|unread) ;; *) return 0;; esac; vs_hold_nap; vs_hs=$((vs_hs+1)); done
}
vs_hold_again() {
  vs_hold_state; vs_ha=0
  if [ -e "$M/stop" ]; then case "$ST" in alive|unread|nobirth) ;; *) vs_hold_say "$W_STOPPED"; exit ${OVER.stopped};; esac; fi
  while [ "$ST" = none ] && [ -d "$M" ] && [ $vs_ha -lt 10 ]; do vs_hold_nap; vs_ha=$((vs_ha+1)); vs_hold_state; done
  if [ "$ST" = none ] && [ -d "$M" ]; then
    ( umask 077; : > "$M/left" ) 2>/dev/null; vs_hold_state
    [ "$ST" = none ] || { vs_hold_nap; vs_hold_state; }
    case "$ST" in none|dead|recycled) vs_hold_say "$W_UNSTARTED"; vs_hold_rm; exit ${OVER.unstarted};; esac
    rm -f "$M/left"
  fi
  vs_hold_left; vs_hold_state; vs_hold_unread && printf '\\033]7727;vibespace-client-unread\\033\\\\'
  case "$ST" in
    none) vs_hold_say "$W_GONE"; vs_hold_rm; exit ${OVER.gone};;
    bare) if [ "$LU" = 1 ]; then ( umask 077; : > "$M/left" ) 2>/dev/null; fi
      if [ -n "$LU$vs_hl_p" ]; then vs_hold_say "$W_UNCHECKED"; exit ${OVER.unchecked}; fi
      if [ -s "$M/bare" ] || [ -n "$vs_hl_rb" ]; then vs_hold_say "$W_ENDED"; vs_hold_rm; exit ${OVER.ended}; fi
      vs_hold_say "$W_BARE"; vs_hold_rm; exit ${OVER.endedBare};;
    dead|recycled) vs_hold_say "$W_ENDED"; vs_hold_rm; exit ${OVER.ended};;
  esac
  if ! vs_hold_sock || ! vs_hold_dtach; then vs_hold_say "$W_NOROAD"; exit ${OVER.noRoad}; fi
  printf '\\033]7727;vibespace-held\\033\\\\'
  vs_hold_run "$DT" -a "$K" -E -z -r winch
  vs_hold_over
}
vs_hold_over() {
  vs_hold_settled
  case "$ST" in alive|unread|nobirth) exit ${EXIT_CLIENT_LOST};; esac
  vs_hold_rm; exit ${EXIT_ENDED}
}
H="$HOME/.vibespace/hold"
unset C HL; HL=
W_ENDED='${WORDS.ended}'
W_BARE='${WORDS.endedBare}'
W_GONE='${WORDS.gone}'
W_UNSTARTED='${WORDS.unstarted}'
W_STOPPED='${WORDS.stopped}'
W_UNCHECKED='${WORDS.unchecked}'
W_NOROAD='${WORDS.noRoad}'`;

// the held program's first process: its own pid and birth on disk (whole, by a rename), then the start line in its place. THE LAST LOOK is
// after its own record: a mark that is gone by then was taken by a window that already said «nothing was started» (moved away in one act, then
// removed: never half a mark), `stop` in it is a Terminate's word, `left` such a window's — each wrote it before IT looked for the record, so at
// least one of the two sees the other. Either way the line does not run. Its parent is the holder (dtach's master): its pid and birth stand
// beside the program's, so a socket whose holder died under a program that outlived it is told from a living one
const INNER = `${BIRTH}
M=$1
vs_hold_birth $$; vs_hi_t=$VS_HB; vs_hold_birth "$PPID"; vs_hi_b=$(cat /proc/sys/kernel/random/boot_id 2>/dev/null)
( umask 077; printf '%s\\n%s\\n%s\\n%s\\n%s\\n' "$$" "$vs_hi_t" "$vs_hi_b" "$PPID" "$VS_HB" > "$M/p.new" && mv "$M/p.new" "$M/p" ) 2>/dev/null
[ -d "$M" ] && [ ! -e "$M/stop" ] && [ ! -e "$M/left" ] || exit 1
unset C; C=$VS_HOLD_LINE; unset VS_HOLD_LINE
exec sh -lc "$C"`;

// LAUNCH <the START text> <sid> <conversation id or ''> <inner text> <the start line>: the one process that has the line in its arguments
const LAUNCH = `T=$1; VS_HOLD_CONV=$3; VS_HOLD_LINE=$5; export VS_HOLD_CONV VS_HOLD_LINE; exec sh -c "$T" sh "$2" "$4"`;
// START <sid> <inner text>. Its shell stays beside the program's terminal: a Ctrl+C typed before the program took the keyboard ends neither it
// nor anything it looks with (a read cut short is no proof); the client, or the program, has the keys again at its exec. The agent's birth is
// read as the text begins: an agent that dies while the client is still on its way is known for gone all the same
// The sweep takes marks of thirty days whose program is over; one with no dtach there holds its program's record in `w.<pid>` alone, and goes once that is gone
// With no dtach there: whatever takes time (vs_dtach_how) comes BEFORE the last look whether its end was asked for meanwhile
const START = `${FNS}
${DTACH.HOW_SH}
W_NODTACH='${WORDS.noDtach}'
W_WINDOWS='${WORDS.windows}'
trap '' INT QUIT
vs_hold_agent
vs_hold_at "$1"; I=$2; C=$VS_HOLD_LINE; V=$VS_HOLD_CONV; unset VS_HOLD_LINE VS_HOLD_CONV
vs_hold_lived() {
  for vs_hl in "$M"/w.*; do
    [ -f "$vs_hl" ] || continue
    { IFS= read -r CP; IFS= read -r CT; IFS= read -r CB; } < "$vs_hl"
    vs_hold_judge "$CP" "$CT" "$CB"; [ $VJ = gone ] || return 0
  done
  return 1
}
vs_hold_plain() { vs_hold_run sh -lc "$C"; vs_hold_rm; exit ${EXIT_ENDED}; }
( umask 077; mkdir -p "$H" ) 2>/dev/null
if ! ( umask 077; mkdir "$M" ) 2>/dev/null; then
  if [ -d "$M" ]; then vs_hold_again; fi
  vs_hold_plain
fi
( BT=$(cat /proc/sys/kernel/random/boot_id 2>/dev/null)
  for m in "$H"/*; do
    [ -d "$m" ] && [ -n "$(find "$m" -prune -mtime +30 2>/dev/null)" ] || continue
    vs_hold_at "${D}{m##*/}"; vs_hold_state
    [ -z "$B" ] || [ "$B" = "$BT" ] || [ -n "$(find "$m" -prune -mtime +365 2>/dev/null)" ] || continue
    case "$ST" in dead|recycled|none) vs_hold_rm;; bare) vs_hold_lived || vs_hold_rm;; esac
  done ) 2>/dev/null
[ -n "$V" ] && ( umask 077; printf '%s\\n' "$V" > "$M/c" ) 2>/dev/null
if ! vs_hold_dtach; then
  ( umask 077; : > "$M/bare" ) 2>/dev/null
  vs_dtach_how
  if vs_hold_given_up; then vs_hold_say "$W_STOPPED"; exit ${OVER.stopped}; fi
  if [ $vs_ok = windows ]; then ( umask 077; echo windows > "$M/bare" ) 2>/dev/null; vs_hold_say "$W_WINDOWS"; elif [ -n "$vs_cmd" ]; then vs_hold_say "$W_NODTACH: $vs_cmd"; else vs_hold_say "$W_NODTACH."; fi
  vs_hold_plain
fi
( umask 077; printf '%s\\n' "$DT" > "$M/d" ) 2>/dev/null
HL=$C; vs_hold_run "$DT" -c "$K" -E -z -r winch sh -c "$I" sh "$M"
vs_hold_over`;

// AGAIN <sid> — attaches to a living holder, or says why there is none. It holds no start command
const AGAIN = `${FNS}
trap '' INT QUIT
vs_hold_agent
vs_hold_at "$1"; vs_hold_again`;

const STOP_MARK = 'VS-HOLD-STOP', FIND_MARK = 'VS-HOLD-FIND', UNREAD_MARK = 'VS-HOLD-CLIENT UNREAD';
// STOP <sid> [unfound or ''] [gone] — one answer line. Each signal follows a proof of the recorded birth: hangup (what the pty's end sent before), stop,
// force. Nothing on record: `stop` is left in the mark FIRST and the record looked for again, so a start still on its way runs nothing
// (INNER, THE LAST LOOK); a program found by that second look had started, and the word is taken back. The state is read again after the look
// at what was left: a program may end as its client lets it go. With «unfound» a program whose
// conversation id is on record and which a client can still reach is KEPT: a Resume finds it and attaches. A program with no holder ends with
// its window's terminal, so a Terminate's answer is BARE; with «gone» no such terminal is left, and what still stands is said
const STOP = `${FNS}
vs_hold_at "$1"; vs_hold_state; n=0
while [ "$ST" = nobirth ] && [ -z "$P" ] && [ $n -lt 10 ]; do vs_hold_nap; n=$((n+1)); vs_hold_state; done
if [ "$ST" = none ]; then ( umask 077; mkdir -p "$M" && : > "$M/stop" ) 2>/dev/null; vs_hold_state; [ -z "$P" ] || rm -f "$M/stop" 2>/dev/null; fi
if [ "$2" = unfound ] && [ -s "$M/c" ] && vs_hold_sock; then case "$ST" in alive|unread|nobirth) echo "${STOP_MARK} KEPT"; exit 0;; esac; fi
vs_hold_left; [ "$ST" = none ] || vs_hold_state; vs_hold_unread && echo "${UNREAD_MARK}"
case "$ST" in
  none) rm -f "$HOME/.vibespace/bin/.tok-$S" 2>/dev/null; echo "${STOP_MARK} NONE"; exit 0;;
  bare)
    if [ "$3" = gone ] && [ -n "$vs_hl_p" ]; then if [ -n "$LU" ]; then echo "${STOP_MARK} UNREAD $vs_hl_p LEFT"; else echo "${STOP_MARK} ALIVE $vs_hl_p LEFT"; fi; exit 0; fi
    vs_hold_rm; echo "${STOP_MARK} BARE"; exit 0;;
  dead) vs_hold_rm; echo "${STOP_MARK} GONE"; exit 0;;
  recycled) vs_hold_rm; echo "${STOP_MARK} RECYCLED $P"; exit 0;;
  nobirth) echo "${STOP_MARK} NOBIRTH $P"; exit 0;;
  unread) echo "${STOP_MARK} UNREAD $P"; exit 0;;
esac
for g in HUP TERM KILL; do
  vs_same_proc "$P" "$T" "$B" || break
  kill -$g "$P" 2>/dev/null
  n=0; while [ $n -lt 12 ]; do vs_hold_nap; vs_hold_state; [ "$ST" = alive ] || [ "$ST" = unread ] || break 2; n=$((n+1)); done
done
vs_hold_state
case "$ST" in
  dead|recycled|none) vs_hold_rm; echo "${STOP_MARK} ENDED";;
  *) echo "${STOP_MARK} ALIVE $P";;
esac`;

// FIND <conversation id> <the folder, below the home, where that CLI's lock files name a pid's conversation, or ''> — the living holders of
// that conversation, each with its program's pid. The CLI's own lock of the held pid decides where there is one (a conversation changed inside
// the program) — a lock older than the program's own record was left by an earlier process of that number and says nothing; else the id
// recorded at the start; neither: NOID, a program whose conversation nobody can tell. The end line proves the scan ran whole
const FIND = `${FNS}
V=$1; LK=$2
[ -n "$V" ] || exit 3
for m in "$H"/*; do
  [ -d "$m" ] || continue
  vs_hold_at "${D}{m##*/}"; vs_hold_state
  case "$ST" in alive|unread|nobirth) ;; *) continue;; esac
  L=
  if [ -n "$LK" ] && [ -n "$P" ]; then for f in "$HOME/$LK/$P.json" "$HOME"/.vibespace/subs/*/sessions/"$P.json"; do [ -f "$f" ] && ! [ "$M/p" -nt "$f" ] && L=$f; done; fi
  if [ -n "$L" ]; then grep -q -F -e "$V" "$L" 2>/dev/null || continue
  elif [ -s "$M/c" ]; then [ "$(cat "$M/c" 2>/dev/null)" = "$V" ] || continue
  else echo "${FIND_MARK} NOID $S $P"; continue; fi
  if [ "$ST" != alive ]; then echo "${FIND_MARK} UNREAD $S $P"; elif vs_hold_sock; then echo "${FIND_MARK} LIVE $S $P"; else echo "${FIND_MARK} LOST $S $P"; fi
done
echo "${FIND_MARK} END"`;

const need = (sid) => { const s = String(sid == null ? '' : sid); if (!sidOk(s)) throw new Error('a held terminal needs an id of letters, digits, «-» and «_»'); return s; };
/** the ONE start: the program under dtach where that machine has it, else as before → { cmd, args } */
const startSpec = ({ sid, conversationId = '', command }) => ({ cmd: 'sh', args: ['-c', LAUNCH, 'sh', START, need(sid), String(conversationId || ''), INNER, String(command)] });
/** the way back to a living holder; it holds no start command → { cmd, args } */
const againSpec = ({ sid }) => ({ cmd: 'sh', args: ['-c', AGAIN, 'sh', need(sid)] });
/** `unfound`: end it only when no Resume could find it (a program with its conversation's id on record answers KEPT); `gone`: no window here has its terminal any more */
const stopSpec = ({ sid, unfound = false, gone = false }) => ({ cmd: 'sh', args: ['-c', STOP, 'sh', need(sid), ...(unfound || gone ? [unfound ? 'unfound' : ''] : []), ...(gone ? ['gone'] : [])] });
/** the holder an act's payload asks to end, or null: no STOP of ours */
const stopOf = (p) => (p && Array.isArray(p.args) && p.args[1] === STOP && sidOk(p.args[3]) ? p.args[3] : null);
/** `locks`: src/resume-store.js locksOf(backend) — the harness's own word, '' for a CLI that writes none */
const findSpec = ({ conversationId, locks = '' }) => ({ cmd: 'sh', args: ['-c', FIND, 'sh', String(conversationId || ''), String(locks || '')] });

/** STOP's answer → { answer, pid, unread: an earlier client could not be judged and was left, left: that program has no holder and no terminal there } or null (no line of ours: not an answer) */
function parseStop(stdout) {
  const m = /^VS-HOLD-STOP (NONE|BARE|GONE|ENDED|RECYCLED|NOBIRTH|UNREAD|ALIVE|KEPT)(?: (\d{1,10}))?( LEFT)?\s*$/m.exec(String(stdout || ''));
  return m ? { answer: m[1], pid: m[2] ? Number(m[2]) : null, ...(m[3] ? { left: true } : {}), ...(String(stdout).includes(UNREAD_MARK) ? { unread: true } : {}) } : null;
}
/** the answers after which nothing of that window runs there any more */
const STOPPED = Object.freeze(['NONE', 'BARE', 'GONE', 'ENDED', 'RECYCLED']);
const stopped = (a) => !!a && STOPPED.includes(a.answer);
/** FIND's answer → { live, lost, unread, noid, pids }: lists of holders' ids (lost = the program lives and no client can reach it; unread = it
 *  could not be judged; noid = whose conversation nobody can tell) and each one's program's pid, or null: it did not run to its end */
function parseFind(stdout) {
  const s = String(stdout || ''), pids = {};
  const of = (w) => [...s.matchAll(new RegExp(`^${FIND_MARK} ${w} ([A-Za-z0-9_-]{1,64})(?: (\\d{1,10}))?\\s*$`, 'gm'))].map((m) => { if (m[2]) pids[m[1]] = Number(m[2]); return m[1]; });
  return new RegExp(`^${FIND_MARK} END\\s*$`, 'm').test(s) ? { live: of('LIVE'), lost: of('LOST'), unread: of('UNREAD'), noid: of('NOID'), pids } : null;
}

const i18nKey = (k) => k;   // marks a dictionary key (the i18n check reads it)
const HELD_GONE_KEY = i18nKey('No program on {machine} runs this conversation any more; nothing was started. Resume it again to start it.');
const HELD_RUNS_KEY = i18nKey('This conversation still runs in a terminal on {machine}, so nothing was started. You can go back into it from its window, and end it there.');
const HELD_OTHER_KEY = i18nKey('This conversation still runs in a terminal on {machine}, on another account than the one chosen for it, so nothing was started. You can go back into it as it runs from its window, and end it there.');
const HELD_UNKNOWN_KEY = i18nKey('This conversation still runs in a terminal on {machine}, on an account VibeSpace does not know, so nothing was started. You can go back into it as it runs from its window, and end it there.');
const HELD_ROW_KEY = i18nKey('This conversation still runs in a terminal on {machine}, so nothing was started. That terminal is listed under the machine {row}: go back into it there, or end it there first.');
const HELD_NO_ROW_KEY = i18nKey('This conversation still runs in a terminal on {machine}, so nothing was started. This VibeSpace has no window for that terminal: end it on that machine first.');
const HELD_LOST_KEY = i18nKey('The program of this conversation still runs on {machine}, where nobody can read or answer it, so nothing was started. Resume it from its window and confirm to end it first.');
const MUTE_KEY = i18nKey('{machine} isn’t responding — couldn’t verify whether this conversation is still running there. Retry in a moment.');
const LOCKED_KEY = i18nKey('The vault is locked, so VibeSpace cannot ask {machine} whether this conversation still runs there. Nothing was started. Unlock it first (Unlock… at the top of the page; For you names what is waiting on it), then try again.');
const ENDING_KEY = i18nKey('An earlier Terminate still waits for {machine} to answer, so nothing was started. Try again in a moment.');
const BARRED_KEY = i18nKey('{machine} does not allow VibeSpace to start sessions there, so nothing was started. Its own allow list leaves that off; only re-running its pairing command changes the list (Remote → its row → Pairing command).');
const SHUT_KEY = i18nKey('{machine} and this VibeSpace do not accept each other, so it is not known whether this conversation still runs there. Nothing was started. Look at its row under Remote.');
const UNASKED_KEY = i18nKey('{machine} does not let VibeSpace look there by itself, so it is not known whether this conversation still runs there. Nothing was started. Resume it from its window, or change its Hub automation (Remote → its row → Who can use it).');
const ANOTHER = i18nKey('another machine'), ANOTHER_FIRST = i18nKey('Another machine');   // …in a sentence, and as its first word
/** NO START ENDS A PROGRAM THAT LIVES AND WHOSE END NOBODY ASKED FOR (主开发 r16737, r16746): the terminal of the same conversation still runs there · …and no window can be opened on it */
const HELD_RUNS = 'held-running', HELD_LOST = 'held-lost';
/** where that is, for a sentence → { machine: the name a person gave it, else «another machine», words: that one is an interface word (src/lib/stopped-why.js i18nParams) } */
const placeOf = (h, first = false) => { const n = givenName(h); return n ? { machine: n, words: null } : { machine: first ? ANOTHER_FIRST : ANOTHER, words: ['machine'] }; };
const refusalAt = (h, code, key) => { const at = placeOf(h, key.startsWith('{machine}')); return { code, message: key.replace(/\{machine\}/g, () => at.machine), i18n: { key, params: { machine: at.machine }, ...(at.words ? { words: at.words } : {}) } }; };
/** `why`: the account asked for is why it is not gone back into: 'other' = it runs on another one, 'unknown' = this hub does not know which. `heldSid`: which one, so that
 *  the page can offer the person the way back into it, or ask, and name it in the yes; `hostId`: on which machine, for a page that named none (the create inferred it);
 *  `heldIn`: what it stands in, a terminal or a chat (src/spawn/line.js runStandsCard): the way back opens that */
const heldRuns = (h, sid, why = null) => ({ ...refusalAt(h, HELD_RUNS, why === 'other' ? HELD_OTHER_KEY : why === 'unknown' ? HELD_UNKNOWN_KEY : HELD_RUNS_KEY), heldSid: String(sid), hostId: h.id, heldIn: 'terminal' });
const heldLost = (h, sid) => ({ ...refusalAt(h, HELD_LOST, HELD_LOST_KEY), heldSid: String(sid), hostId: h.id });
/** …met by a start over that machine's OTHER road, ssh, whose windows have no way into it (主开发 r16834): it was opened through the machine's pairing, and its card is under that row
 *  of the machines list. `row` = that row, by the hub's own record of the holder; null: this hub has none of it (another hub's, or one long gone); undefined: its records could not be read */
const heldElsewhere = (h, row) => { const at = row && givenName(row); if (!at) return refusalAt(h, HELD_RUNS, row === null ? HELD_NO_ROW_KEY : HELD_RUNS_KEY);
  const r = refusalAt(h, HELD_RUNS, HELD_ROW_KEY); return { ...r, message: r.message.replace(/\{row\}/g, () => at), i18n: { ...r.i18n, params: { ...r.i18n.params, row: at } } }; };
/** the look was not answered: never read as «nothing runs there» */
const heldMute = (h) => refusalAt(h, 'keeper-probe-failed', MUTE_KEY);
/** …and where it did answer, and only the end somebody asked for earlier is out still, past this create's one wait: that is said, never that the machine is silent */
const heldEnding = (h) => refusalAt(h, 'keeper-probe-failed', ENDING_KEY);
/** …and where this hub could not ask at all, for its own vault is locked: the link's token and this hub's key lie in it */
const heldLocked = (h) => refusalAt(h, 'vault_locked', LOCKED_KEY);
/** a fault as the two looks keep it: its code, its words' values, whose word a refusal was (`ask`), and that only an unlock of the vault ends it (`vault`); never its text */
const faultOf = (e) => (e && e.code ? { code: e.code, params: e.params, ...(e.ask ? { ask: e.ask } : {}), ...(e.vault === true ? { vault: true } : {}) } : {});
/** …and the look refused by name for good, by the machine's own allow list or by the link between the two: nobody is told to try again in a moment (主开发 r16837) */
const heldBarred = (h, code) => refusalAt(h, code, code === 'op-not-allowed' ? BARRED_KEY : SHUT_KEY);
/** …and the look its Hub automation list refuses, or asks a person about who does not answer (src/hub-act-policy.js): a start nobody pressed; a person's press passes that list */
const heldUnasked = (h, code) => refusalAt(h, code, UNASKED_KEY);
/** THE END A PERSON's PRESS ASKS FOR BEFORE ITS START (主开发 r16746): `endHeld` of a create: true = whichever terminal of this conversation runs there (a Restart, a move to another
 *  account), or the very holder a person was asked about → that, else null. Never a create nobody pressed (`press`: false) */
const endAskedOf = (data, { press = true } = {}) => (press && data && (data.endHeld === true || (typeof data.endHeld === 'string' && sidOk(data.endHeld))) ? data.endHeld : null);
/** a machine's name where it is one a person gave → else null: a record made without a name wears the pairing's own id, and no sentence says an id */
const givenName = (h) => { const n = h && typeof h.name === 'string' ? h.name.trim() : ''; return n && n !== h.id && n !== `host-dial-${h.deviceId}` && !(n === h.deviceId && /^grad-/.test(n)) ? n : null; };
/** THE WAY BACK (主开发 r16712 / r16717): a create that names a holder (`heldSid`: the press on the card of a terminal that still runs on its paired
 *  machine) only attaches. → null: no such create · { sid } · { sid: null }: it is no resume of a terminal on a paired machine, or names no
 *  holder — refused as heldGone, never taken for a plain start */
const wayBackOf = (data, { dial = false } = {}) => (!data || data.heldSid == null ? null
  : { sid: dial && data.mode !== 'chat' && data.hostId && data.resume && data.resumeId && !data.fork && typeof data.heldSid === 'string' && sidOk(data.heldSid) ? data.heldSid : null });
/** …and its refusal where no program of that conversation is met there any more */
const heldGone = (h) => refusalAt(h, 'held-gone', HELD_GONE_KEY);

module.exports = { wayBackOf, heldGone, heldRuns, heldElsewhere, heldLost, heldMute, heldLocked, faultOf, heldEnding, heldBarred, heldUnasked, endAskedOf, placeOf, refusalAt, givenName, HELD_RUNS, HELD_LOST, startSpec, againSpec, stopSpec, stopOf, findSpec, parseStop, parseFind, stopped, sidOk, WORDS, HELD_WORD, UNREAD_WORD, EXIT_ENDED, EXIT_CLIENT_LOST, EXIT_NO_ROAD, OVER, overOf, _texts: { LAUNCH, START, AGAIN, STOP, FIND, INNER } };
