// THE BOOT PROBE's ONE WALK, as a suite's stand-in answers it (r10662 (b), r10686, lane hub-loop-stalls). src/server/boot-restore.js
// asks ONE `fuser -a -v <name …>` over every socket and ONE `pgrep -a -f <a|b|…>` (each name quoted) over those no process holds, and
// reads each name's verdict from the tool's own printed line by an EXACT comparison of that name — a name with no line of its own is
// NO answer (alive, asked again), never «nobody». The installed tools print (psmisc fuser 23.7, its manual): with -a every name given,
// `<name>:` on stderr, a row after it for each process using it, the PIDs alone on stdout; exit 0 when one is used, 1 when none is.
// pgrep -a: a line «pid command line» for each process the pattern matched; exit 1 when none did.
// The single-name forms (`fuser <path>`, `pgrep -f <path>` — the re-probe's and the retire's) are read as before: the PIDs on stdout.
//
// NONE_BODY / HELD_BODY: a fake whose every name has ONE answer, in both forms (a script's body after its #! line).
// WALK_FORM: put first in a fake that answers the SINGLE form name by name (a mode per socket): it answers the walk by asking the
// script itself once a name in the single form and printing the answers back in the walk's form. A name the single form leaves
// hanging hangs the whole call (one walk); an exit that is neither 0 nor 1 ends the call with that exit (the tool's own fault).

/** every name: no process (fuser: each name its line on stderr, exit 1; pgrep: nothing, exit 1 — r10889 T3 reads a pgrep «none» with words on
 *  its error stream as NO answer, as a tool's usage text is: one body serves both files, so it says the names only when it runs as fuser) */
export const NONE_BODY = String.raw`case "$(basename "$0")" in fuser) for a; do case "$a" in -*) ;; *) printf '%s:\n' "$a" >&2;; esac; done;; esac
exit 1`;

/** every name: held by pid 4242 (fuser: each name its line and a row; the PIDs on stdout — the single form's «4242»; pgrep -a: a line
 *  naming each name of its pattern) */
export const HELD_BODY = String.raw`if [ "$1" = -a ] && [ "$2" = -f ]; then printf '%s\n' "$3" | tr '|' '\n' | sed 's/\\\(.\)/\1/g' | while IFS= read -r n; do printf '4242 dtach -A %s\n' "$n"; done; exit 0; fi
for a; do case "$a" in -*) ;; *) printf '%s:  user  F.... dtach\n' "$a" >&2;; esac; done
echo 4242
exit 0`;

export const NONE_FAKE = '#!/bin/sh\n' + NONE_BODY + '\n';
export const HELD_FAKE = '#!/bin/sh\n' + HELD_BODY + '\n';

/** the walk's form over a single-form fake: `#!/bin/sh\n${WALK_FORM}\n<the single form's lines>` */
export const WALK_FORM = String.raw`if [ "$1" = -a ]; then
  w=$2
  if [ "$w" = -f ]; then names=$(printf '%s\n' "$3" | tr '|' '\n' | sed 's/\\\(.\)/\1/g'); else shift 2; names=$(printf '%s\n' "$@"); fi
  rc=1
  IFS='
'
  set -f
  for n in $names; do
    p=$("$0" "$n" 2>/dev/null </dev/null); c=$?
    case $c in
      0) rc=0
         if [ "$w" = -f ]; then for q in $(printf '%s\n' "$p" | tr ' ' '\n'); do [ -n "$q" ] && printf '%s held-by-a-fake %s\n' "$q" "$n"; done
         else printf '%s:  user  F.... fake\n' "$n" >&2; printf ' %s' $p; fi;;
      1) [ "$w" = -f ] || printf '%s:\n' "$n" >&2;;
      *) exit $c;;
    esac
  done
  [ "$w" = -f ] || echo
  exit $rc
fi`;

// THE RELEASE's PASS, planted back in a copy (the RED of the one walk, by its count of walks): one fuser a survivor, then its pgrep,
// four asks at a time, each a loop turn apart (r10424) — its two asking lines VERBATIM from src/server/boot-restore.js at cd6bd3625 in
// place of the one walk, and the race without the walk
export const RELEASE_ASKS = "    const asks = sockets.map((sockFile) => async () => { const v = await ownedP(path.join(SOCKETS_DIR, sockFile), true, (q) => { if (closed) throw new Error('past the cap'); asking.set(sockFile, q); }); if (v === false) { const f = await deadFactsOf(widOf(metaOf.get(sockFile))); answer(out.deadFacts, sockFile, f); answer(out.runKept, sockFile, await runKeptOf(sockFile)); } answer(out.alive, sockFile, v); });   // B-882d: a dead socket's run's own facts, read here, off the loop — its «dead» answered only WITH them (a read the cap cut: unanswered, the re-probe reads them)\n    for (const { sockFile, m } of metas) if (m.host) asks.push(async () => answer(out.remoteAlive, sockFile, await ownedP(path.join(SOCKETS_DIR, sockFile), false)));\n";
/** src (src/server/boot-restore.js's text) → { text: the copy's text, found: the walk's block and the race's walk each met ONCE (not
 *  found ⇒ the text unchanged — the suite's own anchor check says so by name) } */
export function todaysPass(src) {
  const A = '    const remote = new Set(metas.filter(({ m }) => m.host).map(({ sockFile }) => sockFile));\n', B = '    const asks = [];\n', RW = ', readsDone, walked]), ';
  const a = src.indexOf(A), b = a >= 0 ? src.indexOf(B, a) : -1;
  const found = a >= 0 && b > a && src.split(A).length === 2 && src.split(RW).length === 2;
  if (!found) return { text: src, found };
  return { text: src.slice(0, a) + RELEASE_ASKS + src.slice(b + B.length).replace(RW, ', readsDone]), '), found };
}
