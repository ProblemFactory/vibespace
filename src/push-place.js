'use strict';
/**
 * src/push-place.js — THE PLACE A FOLDER MOUNTED ON A MACHINE HAS THERE (lane bl-storage, 主开发 r18809 B, row B-b8a3). PURE: the fixed
 * scripts src/machine-mounts.js has that machine's own sh run, and the reading of their answers.
 *
 * WHAT A PERSON MET. Files saved into such a folder wait on that machine until they are uploaded. The mount program keeps them under a name
 * made of its settings, the pass and the port of the tunnel among them (src/vfs-cache-carry.js has the rule), and takes them up again only
 * under that name. «Re-mount on the machine» made a new record with a new pass and a new port, so the program opened another folder, and
 * what waited in the old one was never uploaded, with no word.
 *
 * THE LAW. A mount keeps one PLACE on its machine for its whole life, `<home>/.vibespace/push/<the record's id>/`: `cache/`, the program's
 * own cache folder, and `pass`, readable by its owner alone. The program is told a fixed command that reads that file, and never the pass:
 * mounting again puts a fresh pass into the file and changes nothing the name is made of. The address stays with the record too. A program
 * of that machine's own that does not know such a command is started as before, and has no place; nor has a mount under a home whose path
 * holds a space or a quote: the program cuts its command at each space (v1.69.3 by strings.Split, v1.76.1 as a list that knows quotes),
 * and one spelling is right for both only where there is none.
 *
 * A folder there is removed only by the last script, only at a mount's end, and only when its program has ended, every record in it was read
 * and none says that its file waits. Everything else stays, and is said with its count and its folder.
 *
 * `"Dirty": true` in a record of `vfsMeta` is the program's own word for a file it has not uploaded (vfs/vfscache/item.go). A record that says
 * neither true nor false (cut short by a loss of power) is not known, and so is a place that is not there: never «none».
 *
 * WHAT IS NOT THIS PLACE'S IS NOT TOUCHED (主开发 r19005). A mount point is a person's own folder: their disk or another mount may stand there already, or
 * by now. The two scripts that take it down (OFF) let a mount alone whose SOURCE in that machine's table of mounts is another's: ours is this program's
 * name for its remote, `vsdav…:`, also behind a program that has died (on a Mac `localhost:`, and the address of a mount of the system's own). A caller
 * that does not know whether its start mounted anything there, or that knows another mount of this hub at the same point, says `own` as well, and then
 * a point whose source proves nothing is touched only while this place's own program is seen.
 *
 * WHOSE OF THIS PROGRAM'S MOUNTS IT IS (主开发 r19271, seen with the real program). The `…` is a mark the program makes of the settings it was given (fs/newfs.go), another one for
 * every mount, and it names the folder of its cache by the same word: a mount whose word is no folder of this place's cache is another's. That matters, for THE PROGRAM DOES NOT
 * REFUSE A POINT THAT IS TAKEN: started with --daemon, its first process waits until something of this program stands at the point (cmd/mountlib WaitMountReady), finds the other one,
 * and ends well, before the second one has so much as made its folder; that one gives up behind its back. So the table is asked before a start (TAKEN), and behind every start (UP), and there the
 * folder of that name must be there: «not told» is not «mine». A READ-ONLY mount keeps no cache (`--vfs-cache-mode off`: the program makes no folder at all), so nothing on that machine tells its source from
 * another of this kind: mine is then one that stands there while this place's program still runs a second later, for one that gives up has ended by then. And at its end, or before it is mounted again, that
 * machine's list of programs is asked: with this place's program gone, one that another program of the kind holds is another VibeSpace's (主开发 r19316); one that none holds is our own dead one.
 */
const ID = /^mm-[0-9a-f]{8}$/;

/** a mount's place under that machine's home → a path, or null for an id that is not a record's, or for a home that holds more than plain printable letters (its `ps` may show
 *  others as «?», and RUNS would not see a program that runs) */
const placeOf = (home, id) => (ID.test(String(id || '')) && /^\/(?:(?!["'`\\])[!-~])*$/.test(String(home || '')) ? `${String(home).replace(/\/+$/, '')}/.vibespace/push/${id}` : null);
const cacheOf = (place) => `${place}/cache`;

// what every script below asks the same way. waits <folder of records>: how many say that their file waits, or «?» where one could not be read or says neither
const WAITS = `waits() { [ -d "$1" ] || { [ -e "$1" ] && echo '?' || echo 0; return; }; w=$(grep -rl '"Dirty": *true' "$1" 2>/dev/null); [ $? -le 1 ] || { echo '?'; return; }; [ -z "$(grep -rLE '"Dirty": *(true|false)' "$1" 2>/dev/null)" ] || { echo '?'; return; }; [ -n "$w" ] && printf '%s\\n' "$w" | wc -l | tr -d ' ' || echo 0; }`;
// progs: that machine's list of programs, each with its words. Where there is no ps the kernel's own list is read (a small Linux image has none). runs <place>: a program that was given this place's cache
// folder: yes, no, or «?» (a list in which not even this script's own shell stands is no list). held <mount point>: a program of this kind over that very point: every command line of ours has the remote,
// the point and a switch behind each other (src/mount-argv.js); asked where this place's own program does not run, so it is another's
const RUNS = `progs() { p=$(ps axww -o args= 2>/dev/null); [ -n "$p" ] || p=$(cat /proc/[0-9]*/cmdline 2>/dev/null | tr '\\0' ' '); }; runs() { progs; case "$p" in *"--cache-dir $1/cache"*) echo yes ;; *sh*) echo no ;; *) echo '?' ;; esac; }`;
const HELD = `held() { progs; case "$p" in *" vsdav: $1 --"*) return 0 ;; esac; return 1; }`;
// line <mount point>: what that machine's own table says of this very point: «<source> on <point> type <kind> (<options>)», on a Mac without the kind. The last « (…)» is cut off before the point is looked for: a
// folder «X (copy)» stands in the table as « on X (copy) (», and is not X
const LINE = `line() { mount 2>/dev/null | while IFS= read -r x; do case "\${x% [(]*}" in *" on $1"|*" on $1 type "*) printf '%s\\n' "$x" ;; esac; done | tail -n 1; }`;
// other <mount point>: does somebody else's mount stand there? `s`: its source
const OTHER = `${LINE}; other() { l=$(line "$1"); s=\${l%%" on $1 "*}; case "$s" in ''|vsdav*) return 1 ;; localhost:*|http*/dav|http*/dav/) [ "$(uname -s)" != Darwin ] ;; esac; }`;
// whose <place>: behind `other`, what the source itself proves → `w`: mine (its mark is a folder of this place's cache), its (the place keeps a cache, and no folder of that name is in it), or «?»: no place, a place that
// keeps no cache (read-only), a source that carries no mark (a Mac's localhost: or address; a program that writes no brace)
const WHOSE = `whose() { w='?'; case "$s" in "vsdav{"*) if [ -n "$1" ] && [ -d "$1/cache/vfs/\${s%%:*}" ]; then w=mine; elif [ -n "$1" ] && [ -d "$1/cache/vfs" ]; then w=its; fi ;; esac; }`;
// may <mount point> <place> [own]: is what stands there this mount's to take down? Where the source proves nothing: while this place's program runs; and where that does not run, what no other program of the kind
// holds is what is left of our own (a caller that says `own` does not know that, or knows another mount at the point). off: taken down, and its program waited for, ten seconds at the most (it writes down what waits as it goes)
const OFF = `${OTHER}; ${WHOSE}; ${HELD}; may() { other "$1" && return 1; whose "$2"; case "$w" in mine) return 0 ;; its) return 1 ;; esac; [ "$(runs "$2")" = yes ] && return 0; [ "$3" != own ] && ! held "$1"; }; off() { if may "$1" "$2" "$3"; then fusermount -u "$1" 2>/dev/null || fusermount3 -u "$1" 2>/dev/null || umount "$1" 2>/dev/null; fi; i=0; while r=$(runs "$2"); [ "$r" = yes ] && [ $i -lt 10 ]; do i=$((i+1)); sleep 1; done; }`;

/** $1 the program → «yes» where it can have its pass read by a command */
const KNOWS = `"$1" help backend webdav 2>/dev/null | grep -q -e bearer-token-command && echo yes || echo no`;
/** $1 the place; the pass is the first line of the input → «kept» */
const KEEP = `umask 077; IFS= read -r p; [ -n "$p" ] || { echo 'no share pass on the input' >&2; exit 3; }; mkdir -p "$1/cache" && printf '%s\\n' "$p" > "$1/pass.new" && mv -f "$1/pass.new" "$1/pass" && echo kept`;
/** $1 the place → «waits <n>», and where they are few, each by its path: «file <the program's own name for the remote>/<path>» */
const ASK = `${WAITS}; [ -d "$1" ] && n=$(waits "$1/cache/vfsMeta") || n='?'; echo "waits $n"; case "$n" in [1-9]|1[0-9]|20) cd "$1/cache/vfsMeta" && grep -rl '"Dirty": *true' . 2>/dev/null | sed 's,^\\./,file ,' ;; esac`;
/** $1 the mount point, $2 the place, $3 «own» or nothing: taken down so that it can be mounted again → «runs <yes|no|?>» and «waits <n>» */
const DOWN = `${WAITS}; ${RUNS}; ${OFF}; off "$1" "$2" "$3"; echo "runs $r"; [ -d "$2" ] && echo "waits $(waits "$2/cache/vfsMeta")" || echo 'waits ?'`;
/** $1 the mount point, $2 the place, $3 «own» or nothing: its end. The pass goes, and the place only when nothing waits in it → the same two lines, and «gone» or «kept» */
const LEAVE = `${WAITS}; ${RUNS}; ${OFF}; case "$2" in */.vibespace/push/mm-????????) ;; *) echo 'not a place of a mount' >&2; exit 4 ;; esac; off "$1" "$2" "$3"; [ -d "$2" ] && n=$(waits "$2/cache/vfsMeta") || n='?'; echo "runs $r"; echo "waits $n"; rm -f "$2/pass" "$2/pass.new"; if [ "$r" = no ] && [ "$n" = 0 ]; then rm -rf "$2" && echo gone; else echo kept; fi`;
/** $1 the mount point, $2 «own» or nothing: the end of a mount that has no place */
const FREE = `${OTHER}; [ "$2" = own ] || other "$1" || fusermount -u "$1" 2>/dev/null || umount "$1" 2>/dev/null || true`;
/** $1 the mount point, $2 the place of a mount whose program is ours: ends 0 where a mount of this kind stands there, by that machine's own table, and is not known to be another place's: a second folder of
 *  that name, or another VibeSpace's, may have the point */
const STANDS = `${OTHER}; ${WHOSE}; ${RUNS}; ! other "$1" && [ -n "$s" ] && { whose "$2"; [ "$w" != its ]; } && { [ -z "$2" ] || [ "$(runs "$2")" != no ]; }`;
/** Before a start. $1 the mount point, $2 the place of a mount that is made again: «taken <what that machine's table names there>», «left <…>» where that is what is left of this very mount (it was to be
 *  taken down right before, so something still uses it), or «free» */
const TAKEN = `${OTHER}; ${WHOSE}; ${RUNS}; ${HELD}; t=; if other "$1"; then t=taken; elif [ -n "$s" ]; then whose "$2"; t=left; if [ -z "$2" ] || [ "$w" = its ] || { [ "$w" != mine ] && held "$1"; }; then t=taken; fi; fi; [ -n "$t" ] && printf '%s %s\\n' "$t" "$s" || echo free`;
/** Behind a start that ended well. $1 the mount point, $2 the place where it has one, $3 «rw» where it keeps a cache, «dav» for a mount of a Mac's own: «mine» as soon as this mount stands there and its program runs, waited for while that runs, ten seconds at the most;
 *  else «not <what stands there>», or «?» where that machine lists no mounts at all */
const UP = `${OTHER}; ${RUNS}; ours() { case "$s" in "vsdav{"*) [ "$2" != dav ] && { [ -z "$1" ] || [ -d "$1/cache/vfs/\${s%%:*}" ] || { [ "$2" != rw ] && [ ! -d "$1/cache/vfs" ] && [ $i -gt 0 ]; }; } ;; vsdav*) [ "$2" != dav ] && { [ -z "$1" ] || [ $i -gt 0 ]; } ;; http*) [ "$2" = dav ] ;; *) [ "$2" != dav ] ;; esac; }; i=0; while :; do r=yes; [ -z "$2" ] || r=$(runs "$2"); if ! other "$1" && [ -n "$s" ] && [ "$r" != no ] && ours "$2" "$3"; then echo mine; exit 0; fi; if [ "$r" = no ] || [ $i -ge 10 ]; then break; fi; i=$((i+1)); sleep 1; done; [ -n "$(mount 2>/dev/null)" ] && printf 'not %s\\n' "\${s:-there}" || echo '?'`;
/** $1 the place, $2 the address the mount was made from: does it still lead to this hub? Asked with the pass that lies there, which no other hub takes; curl reads it from its input.
 *  «yes», «no» (not now, whatever the reason: another VibeSpace may stand there by now, which refuses the pass in the same words as this one
 *  would), or «?» (no curl or no pass there) */
const LEADS = `command -v curl >/dev/null 2>&1 && [ -s "$1/pass" ] || { echo '?'; exit 0; }; printf 'header = "Authorization: Bearer %s"\n' "$(cat "$1/pass")" | curl -s -K - -X PROPFIND -H 'Depth: 0' -D - -o /dev/null --max-time 8 "$2/" 2>/dev/null | grep -q -e '^HTTP/[0-9.]* 207' && echo yes || echo no`;
/** What lies there with no mount that would upload it. The program's own cache folder first, for mounts made without a place: which of its folders was whose cannot be told,
 *  so all of this kind count together. $1 «all», or how many minutes a record has not changed: one that is being uploaded now is no news → «waits <n>» and «in <folder>».
 *  Then, behind $1, the names of the places that have a mount: the others are counted too → «places <n>» and «at <folder>» */
const OLD = `${WAITS}; b="\${XDG_CACHE_HOME:-$HOME/.cache}/rclone"; [ "$(uname -s)" = Darwin ] && b="$HOME/Library/Caches/rclone"; n=0; for d in "$b"/vfsMeta/vsdav*; do [ -d "$d" ] || continue; k=$(waits "$d"); [ "$k" = '?' ] && { n='?'; break; }; [ "$k" -gt 0 ] && [ "$1" != all ] && k=$(find "$d" -type f -mmin "+$1" -exec grep -l '"Dirty": *true' {} + 2>/dev/null | wc -l | tr -d ' '); n=$((n+k)); done; echo "waits $n"; echo "in $b/vfs"; [ "$1" = all ] && exit 0; m=$1; shift; own=" $* "; p=0; for d in "$HOME"/.vibespace/push/mm-*; do case "$own" in *" \${d##*/} "*) continue ;; esac; [ -d "$d/cache/vfsMeta" ] || continue; k=$(find "$d/cache/vfsMeta" -type f -mmin "+$m" -exec grep -l '"Dirty": *true' {} + 2>/dev/null | wc -l | tr -d ' '); p=$((p+k)); done; echo "places $p"; echo "at $HOME/.vibespace/push"`;

/** An answer's lines → { files, sure, runs, gone, folder, said, names }: `sure` only where a count was said; no answer is never «none» (`said`: the script ran to its end). `names`: which files wait, only
 *  where every one of them was named and its name is plain letters (another alphabet's may be written in another form in that machine's folder), else null */
function read(r) {
  const out = String((r && r.stdout) || ''), said = (k) => (new RegExp(`^${k} (.+)$`, 'm').exec(out) || [])[1];
  const n = said('waits'), sure = !!r && r.code === 0 && /^\d+$/.test(String(n || '')), p = Number(said('places')) || 0;
  const names = [...out.matchAll(/^file [^/\n]+\/([ -~]+)$/gm)].map((m) => m[1]);
  return { names: sure && names.length === Number(n) ? names : null, files: sure ? Number(n) : 0, sure, said: !!r && r.code === 0, runs: said('runs') || '?', gone: /^gone$/m.test(out), folder: said('in') || null, places: p, at: p ? said('at') || null : null };
}

/** the folder that two paths lie in together */
const above = (a, b) => { const x = String(a).split('/'), y = String(b).split('/'); let i = 0; while (i < x.length && x[i] === y[i]) i++; return x.slice(0, i).join('/') || '/'; };

module.exports = { RUNS, above, placeOf, cacheOf, KNOWS, KEEP, ASK, DOWN, LEAVE, FREE, STANDS, TAKEN, UP, LEADS, OLD, read };
