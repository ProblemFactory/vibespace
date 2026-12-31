'use strict';
/**
 * ONE FOLDER OF LOCKS FOR EVERY CODEX HOME OF A MACHINE (row B-449d, second half; 主开发 r18829, r18835) ⇒ kb-file-structure «ONE FOLDER OF LOCKS».
 * Codex keeps a lock for each conversation it has open, `<its home>/thread-writer-locks/<id>.lock`, and refuses a second program on one that is held. An account has a home of its own here, whose `sessions` is a link to the shared one: the same
 * conversations, and, until this, other locks. So two programs on two accounts wrote into one file, each blind to the other (measured, 0.177.3). The folder of locks is a link like `sessions` now, and the program refuses by itself, in a terminal and in a chat.
 *
 * ONE implementation: the text of a `sh`, run on this computer before a start (src/spawn/local.js) and within the ship of an account's home to another one (src/spawn/ssh.js). It says ONE word of a closed list:
 *   linked · same     it is a link to the shared folder already · this home is the shared one
 *   made · moved      no folder stood there: linked · one stood there and no program held a file in it: set aside, asked once more, linked, the old one gone
 *   busy              another start does it in this very moment
 *   held · unread     a program holds a lock in it, or nobody can tell: IT STAYS AS IT IS, under its name, with its files; the next start in that home asks again
 *   apart             it was set aside, a program held a file in it by then, and its name was taken meanwhile: it could not go back. Nothing of it is deleted
 *   other · failed    something else stands there (a link of somebody's, a file) · the shared folder, or the link, could not be made
 * NEVER UNDER A RUNNING PROGRAM: Codex opens and deletes its locks by their path. With the link laid under it, its own would lie where nobody looks, and at a let go it would delete, through the link, a file of the same name in the shared folder: another program's.
 * One that has begun and holds none yet takes its first through the link: it opens each by the path.
 * WHO HOLDS, THE CHEAP QUESTION FIRST: Codex's lock file is there for as long as the conversation is held (measured), so a folder with no `*.lock` in it is nobody's, and so is one that was set aside with none in it. That is the ordinary home, and it costs nothing. Only where one lies there, held or
 * left behind by a program that crashed, are the open files looked through: some three seconds a look on a computer with thousands of programs, and two looks in one run, so the whole run may take BOUND_MS. A run that is cut leaves a state that the next one ends. (What a crash left goes anyway, as the
 * next Codex in that home takes its first lock.) Those are the open files of this user's programs, whichever they are, 400 at a time (nobody's command line is read for it: that waits for as long as a program is held up in its own memory); a Codex (src/cli-identity.js) whose files cannot be read: nobody can tell. Without a process file system `lsof` says it; with neither, nobody can. A home on a drive that
 * several computers use: each sees its own programs alone. ONE AT A TIME A HOME, whoever asks (two starts, two ships, a pool's name and its account's): `.thread-writer-locks.turn`, a folder that is made; one older than two minutes was left by a run that was cut, and so was a folder set
 * aside with no link in its place: the next one ends what it began, by the same question.
 * The program begins over a link whose folder is there and empty (measured); over a link to nothing it could not make it, so the shared folder is made first, each time. Every `(pattern)` below has both its brackets: an older bash, a Mac's `sh`, reads no other kind inside `$( )`.
 */
const LOCKS = 'thread-writer-locks';
const WORDS = Object.freeze(['linked', 'same', 'made', 'moved', 'busy', 'held', 'unread', 'apart', 'other', 'failed']);

/** the functions, for a script that has more to do: `vs_lock_home <home> <shared home>` prints `LOCKS:<word>` */
function lockHomeFns() {
  const { cliIdentityShellFns } = require('./cli-identity.js');
  return `unset CDPATH
${cliIdentityShellFns()}
vs_lock_open() { case "$(ls -l "$@" 2>/dev/null)" in (*" -> $vs_lf/"*) return 0;; esac; return 1; }
vs_lock_any() { for vs_lp in "$1"/?*.lock; do if [ -e "$vs_lp" ]; then return 0; fi; done; return 1; }
vs_lock_free() {
  vs_lf=$(cd "$1" 2>/dev/null && pwd -P) && [ -r "$1" ] || return 2
  vs_lock_any "$1" || return 0
  [ -z "$VS_LOCK_NO_LOOK" ] || return 2
  if [ -d /proc/self/fd ]; then
    set --
    for vs_lp in /proc/[0-9]*; do
      [ -O "$vs_lp" ] || continue
      if [ ! -r "$vs_lp/fd" ]; then if [ -d "$vs_lp" ] && vs_is_cli "\${vs_lp#/proc/}" codex; then return 2; fi; continue; fi
      set -- "$@" "$vs_lp/fd"
      [ $# -lt 400 ] || { if vs_lock_open "$@"; then return 1; fi; set --; }
    done
    if [ $# -gt 0 ] && vs_lock_open "$@"; then return 1; fi
    return 0
  fi
  command -v lsof >/dev/null 2>&1 || return 2
  vs_lo=$(lsof -Fn +D "$vs_lf" 2>/dev/null)
  case "$vs_lo" in (*n/*) return 1;; esac
  [ -d "$vs_lf" ]
}
vs_lock_drop() { [ -d "$1" ] && [ ! -L "$1" ] && { rm -f "$1"/*.lock "$1"/.coordination.lock; rmdir "$1"; } 2>/dev/null; return 0; }
vs_lock_home() {
  vs_lh=$(cd "$1" 2>/dev/null && pwd -P) || { echo LOCKS:failed; return 0; }
  mkdir -p "$2/${LOCKS}" 2>/dev/null; vs_lt=$(cd "$2/${LOCKS}" 2>/dev/null && pwd -P) || { echo LOCKS:failed; return 0; }
  vs_ln="$vs_lh/${LOCKS}"
  [ "$vs_ln" = "$vs_lt" ] && { echo LOCKS:same; return 0; }
  if [ -L "$vs_ln" ]; then [ "$(cd "$vs_ln" 2>/dev/null && pwd -P)" = "$vs_lt" ] && echo LOCKS:linked || echo LOCKS:other; return 0; fi
  vs_lm="$vs_lh/.${LOCKS}.turn"
  if ! mkdir "$vs_lm" 2>/dev/null; then
    [ -d "$vs_lm" ] || { echo LOCKS:failed; return 0; }
    [ -n "$(find "$vs_lm" -prune -mmin +2 2>/dev/null)" ] && rmdir "$vs_lm" 2>/dev/null && mkdir "$vs_lm" 2>/dev/null || { echo LOCKS:busy; return 0; }
  fi
  vs_lock_turn; rmdir "$vs_lm" 2>/dev/null; return 0
}
vs_lock_turn() {
  for vs_la in "$vs_ln".apart-*; do
    [ -d "$vs_la" ] && [ ! -L "$vs_la" ] || continue
    if vs_lock_free "$vs_la"; then vs_lock_drop "$vs_la"
    elif [ ! -e "$vs_ln" ] && [ ! -L "$vs_ln" ]; then mv "$vs_la" "$vs_ln" 2>/dev/null; fi
  done
  if [ -L "$vs_ln" ]; then echo LOCKS:linked; return 0; fi
  if [ ! -e "$vs_ln" ]; then ln -s "$vs_lt" "$vs_ln" 2>/dev/null && [ -L "$vs_ln" ] && echo LOCKS:made || echo LOCKS:failed; return 0; fi
  [ -d "$vs_ln" ] || { echo LOCKS:other; return 0; }
  vs_lock_free "$vs_ln"; case $? in (0) ;; (1) echo LOCKS:held; return 0;; (*) echo LOCKS:unread; return 0;; esac
  vs_la="$vs_ln.apart-$$"; mv "$vs_ln" "$vs_la" 2>/dev/null || { echo LOCKS:failed; return 0; }
  vs_lock_free "$vs_la"; vs_lr=$?
  if [ $vs_lr -ne 0 ]; then
    if [ ! -e "$vs_ln" ] && [ ! -L "$vs_ln" ] && mv "$vs_la" "$vs_ln" 2>/dev/null; then [ $vs_lr -eq 1 ] && echo LOCKS:held || echo LOCKS:unread; else echo LOCKS:apart; fi
    return 0
  fi
  [ -e "$vs_ln" ] || ln -s "$vs_lt" "$vs_ln" 2>/dev/null
  if [ -L "$vs_ln" ]; then vs_lock_drop "$vs_la"; echo LOCKS:moved
  elif [ -d "$vs_ln" ]; then vs_lock_drop "$vs_la"; echo LOCKS:held
  else mv "$vs_la" "$vs_ln" 2>/dev/null; echo LOCKS:failed; fi
  return 0
}`;
}
/** the whole text, for one home of this computer */
const lockHomeScript = (home, shared, shq) => `${lockHomeFns()}\nvs_lock_home ${shq(home)} ${shq(shared)}\n`;
/** what it said → a word of the list, or 'unread': it did not run to its end */
const wordOf = (out) => { const m = /^LOCKS:(\w+)$/m.exec(String(out || '')); return m && WORDS.includes(m[1]) ? m[1] : 'unread'; };

const BOUND_MS = 15000;   // a start waits no longer for it: what is not done now is asked at the next one. It holds both looks of a home in which a lock file lies; without one there is none, and it is over at once
const THERE_S = 10;       // …and within the ship of an account's home to another machine, which has 20 s for all it does: a bound of its own, so that it never ends the ship. A machine that has no `timeout` is asked the cheap question alone
/** the same text as a step of that ship, behind all else (`$vs_rc` is the ship's own end, and stays it) → the pieces of its line. An empty line comes first: what the login shell there printed before may have no end of its own. `quote`: the one that quotes a script for that line · `dir`: that home there, for a shell */
const stepThere = (text, quote, dir) => ['vs_rc=$?', `vs_rt=${quote(text)}`, 'echo', `if command -v timeout >/dev/null 2>&1; then timeout ${THERE_S} sh -c "$vs_rt" sh ${dir}; else VS_LOCK_NO_LOOK=1 sh -c "$vs_rt" sh ${dir}; fi`, 'exit $vs_rc'];
const looks = new Map(), said = new Map();
const tell = (at, id, word, log) => { if (said.get(at) === word) return word; said.set(at, word); if (SAYS[word]) { try { log(`[codex-locks] ${id}: ${SAYS[word]}`); } catch { } } return word; };
/** …of a home on another machine, by what its ship printed (src/spawn/ssh.js) → the word */
const heardThere = (out, id, log = console.log) => tell(`there ${id}`, `${id}, on another machine`, wordOf(out), log);
/** BEFORE A START IN `home`, on this computer → a word. Never throws, never refuses a start. One at a time for a home: two starts of one moment do not set one folder aside twice. The journal hears a home's word once, and again when it is another one (`id` = the account's, no path) */
function shareLocks({ home, shared, id = 'an account', run = runSh, log = console.log }) {
  const had = looks.get(home); if (had) return had;
  const p = Promise.resolve().then(() => run(lockHomeScript(home, shared, (v) => `'${String(v).replace(/'/g, `'\\''`)}'`), BOUND_MS)).then(wordOf, () => 'unread').then((word) => tell(home, id, word, log)).finally(() => { looks.delete(home); });
  looks.set(home, p); return p;
}
const SAYS = Object.freeze({
  made: 'its home shares the folder of locks now: a conversation open on one account is refused on another',
  moved: 'its home shares the folder of locks now (its own held nothing and is gone): a conversation open on one account is refused on another',
  held: 'its home keeps a folder of locks of its own for now, for a program holds one there: asked again at its next start',
  unread: 'its home keeps its folder of locks for now, for who holds one there could not be read: asked again at its next start',
  apart: 'its folder of locks was set aside, a program held one in it by then, and its name was taken: left as it is, nothing deleted',
  other: 'something else stands where its folder of locks would be shared: left as it is',
  failed: 'its folder of locks could not be shared: asked again at its next start',
});
/** a plain `sh`, off the loop, with the environment of a service */
function runSh(text, timeout) {
  return new Promise((res, rej) => { require('child_process').execFile('sh', ['-c', text], { timeout, encoding: 'utf8', windowsHide: true, env: require('./agent-env.js').serviceEnv(process.env) }, (e, out) => (e ? rej(e) : res(out))); });
}

module.exports = { LOCKS, WORDS, BOUND_MS, lockHomeFns, lockHomeScript, stepThere, wordOf, shareLocks, heardThere };
