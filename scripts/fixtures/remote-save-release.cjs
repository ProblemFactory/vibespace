'use strict';
// THE SAVE's ORACLE (B-3972 unit 2, 主开发 r14388 (1)): src/remote-shell.js's save command AS IT STOOD AT THE RELEASE — frozen verbatim
// from 4939da70d (the base of B-3972's units): its values in the script's text, the file one quoted argument, sixteen «!» in eight
// forms. scripts/test-remote-save-safe.mjs runs every scene of its equality table under this text and under today's built command
// (the one builder's) and finds them EQUAL: the same words, the same files. A fixture, never product code.
const shqSh = (s) => `'${String(s).replace(/[\\']/g, (c) => (c === '\\' ? `'"\\\\"'` : `'"'"'`))}'`;
function saveFileArgs(file) { const s = String(file); if (s === '~') return `home ${shqSh('')}`; if (s.startsWith('~/')) return `home ${shqSh(s.slice(2))}`; return `path ${shqSh(s)}`; }
function saveScriptOf({ bytes, rnd, syncFile, direct = null }) {
  const R = String(rnd || '').replace(/[^0-9a-f]/g, '').slice(0, 24) || '0', n = Math.max(0, Math.trunc(Number(bytes) || 0));
  const D = String(direct || '').replace(/[^a-z-]/g, '').slice(0, 24);
  const script = [
    "trap '' PIPE",
    String(syncFile || 'sync_file() { :; }'),
    'case $1 in home) f=$HOME${2:+/$2} ;; *) f=$2 ;; esac; case $f in -*) f=./$f ;; esac',
    `n=${n}; D=${D}; d=$(dirname -- "$f"); mkdir -p -- "$d" || exit 1`,
    'cnt() { wc -c < "$1" | tr -d " "; }',
    'mkc() { ( umask 077; set -C; : > "$1" ) 2>/dev/null; }',
    'mko() { ( set -C; : > "$1" ) 2>/dev/null; }',
    'modeoct() { o=0; i=1; for w in 256 128 64 32 16 8 4 2 1; do i=$((i+1)); c=$(printf "%s" "$1" | cut -c"$i"); case $c in [rwxst]) o=$((o+w)) ;; esac; done; printf "%o" "$o"; }',
    'ino() { set -f; set -- $(ls -id -- "$1" 2>/dev/null); set +f; printf "%s" "${1-}"; }',
    'mw() { set -f; set -- $(ls -lnd -- "$1" 2>/dev/null); set +f; printf "%s" "${1-}"; }',
    'fkb() { du -k -- "$f" 2>/dev/null | awk \'{print $1; exit}\'; }',
    "room() { set -f; set -- $(df -Pk -- \"$d\" 2>/dev/null | awk 'NR==2{for(i=2;i<=NF;i++) if ($i ~ /^[0-9]+%$/) {print $(i-3), $(i-2), $(i-1); exit}}'); set +f; [ \"${1-}\" != 0 ] || return 0; a=${3-}; if [ \"$(id -u)\" = 0 ] && [ -n \"${2-}\" ]; then a=$(( $1 - $2 )); fi; h=0; [ ! -f \"$f\" ] || h=$(fkb); [ ! -s \"$f\" ] || [ \"${h:-0}\" != 0 ] || return 0; case \"${a#-}:$h\" in *[!0-9:]*|:*|*:) return 0 ;; esac; mz=1; [ $(( (n + 1023) / 1024 )) -le $(( a + h )) ]; }",
    'noroom() { [ -z "${nf-}" ] || rm -f -- "$f"; echo "that machine could not hold the new bytes beside the file: the file is as it was" >&2; exit 1; }',
    'lnk=; if [ -L "$f" ]; then r=$( { realpath "$f" || readlink -f "$f"; } 2>/dev/null | head -n 1); if [ -n "$r" ] && [ -e "$r" ]; then f=$r; d=$(dirname -- "$f"); else lnk=1; fi; fi',
    'os=$(uname -s 2>/dev/null); bb=; gf=; case $(ls --help 2>&1) in *BusyBox*) bb=1 ;; esac; case $os in MINGW*|MSYS*|CYGWIN*) bb=1 ;; Linux) if command -v getfattr >/dev/null 2>&1; then gf=1; else bb=1; fi ;; esac; dm=$(mw "$d")',
    'safe=; o=; g=; i0=; if [ -z "$D" ] && [ -z "$lnk" ] && [ -w "$d" ]; then if [ ! -e "$f" ] && [ ! -L "$f" ]; then safe=new; elif [ -z "$bb" ] && [ "${#dm}" -eq 10 ] && [ -f "$f" ] && [ ! -L "$f" ] && [ -w "$f" ]; then set -f; set -- $(ls -lnid -- "$f"); set +f; if [ "${#2}" -eq 10 ] && [ "$3" = 1 ] && [ "$4" = "$(id -u)" ] && { if [ -n "$gf" ]; then gx=$(getfattr -m - -- "$f" 2>/dev/null) && [ -z "$gx" ]; else [ -z "$(getfattr -m - -- "$f" 2>/dev/null)" ]; fi; }; then safe=plain; i0=$1; o=$(modeoct "$2"); g=$5; fi; fi; fi',
    `t=; own=; bs=; copying=; trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"' EXIT; trap '[ -z "$own" ] || [ -n "$copying" ] || rm -f -- "$t"; exit 1' HUP INT TERM`,
    `if [ -z "$D" ]; then t="$d/.vs-save-${R}"; { if [ "$safe" = new ]; then mko "$t"; else mkc "$t"; fi; } && own=1 && bs=1 || { safe=; t="\${TMPDIR:-/tmp}/.vs-save-${R}"; mkc "$t" && own=1 || t=; }; fi`,
    'if [ -n "$bs" ]; then mz=; if room && [ -n "$mz" ] && [ $(( (n + 1023) / 1024 )) -gt "$a" ]; then rm -f -- "$t"; own=; t=; bs=; D=no-room; fi; fi',
    'if [ -z "$t" ]; then [ -n "$D" ] || room || noroom; opened=; if ! { opened=1; echo VS-SAVE-OPEN >&2; cat; } > "$f"; then [ -z "$opened" ] || echo VS-SAVE-CUT >&2; exit 1; fi; if [ -f "$f" ] && [ -r "$f" ]; then [ "$(cnt "$f")" -ge "$n" ] || { echo "the direct write stopped short" >&2; echo VS-SAVE-CUT >&2; exit 1; }; sync_file "$f" || true; fi; echo "VS-SAVE-DIRECT ${D:-no-temp}"; exit 0; fi',
    'if ! cat > "$t"; then p=$(cnt "$t" 2>/dev/null); rm -f -- "$t"; own=; h=0; [ ! -f "$f" ] || h=$(fkb); if [ -n "$bs" ]; then if [ -s "$f" ] && [ "${h:-0}" = 0 ]; then :; else [ "$n" -le $(( ${p:-0} + ${h:-0} * 1024 )) ] || noroom; fi; else room || noroom; fi; echo "VS-SAVE-AGAIN no-room ${p:-0}"; exit 0; fi',
    '[ "$(cnt "$t")" -eq "$n" ] || { echo "the save did not arrive whole: the file is as it was" >&2; exit 1; }',
    'exec 3< "$t" || exit 1; ti=$(ino "$t")',
    'if [ -n "$safe" ]; then sok=1; [ ! -r "$t" ] || sync_file "$t" || sok=; if [ -n "$sok" ] && { [ "$safe" = new ] || { { [ -z "$g" ] || chgrp "$g" "$t" 2>/dev/null; } && chmod "$o" "$t"; }; }; then still=; if [ "$safe" = new ]; then [ -e "$f" ] || [ -L "$f" ] || still=1; else [ "$(ino "$f")" != "$i0" ] || still=1; fi; [ -n "$still" ] || { echo "the file changed on that machine while this save was on its way: not saved, save again" >&2; exit 1; }; if mv -f -- "$t" "$f"; then echo VS-SAVE-SAFE; exit 0; fi; [ "$(ino "$f")" != "$ti" ] || { own=; echo VS-SAVE-SAFE; exit 0; }; fi; fi',
    'nf=; [ -e "$f" ] || [ -L "$f" ] || nf=1; true >> "$f" || exit 1',
    'if ! room; then exec 3<&-; rm -f -- "$t"; own=; [ -n "$bs" ] || room || noroom; [ -z "$nf" ] || rm -f -- "$f"; echo "VS-SAVE-AGAIN no-room $n"; exit 0; fi',
    'opened=; copying=1; if ! { opened=1; cat <&3; } > "$f"; then copying=; if [ -z "$opened" ]; then [ -z "$nf" ] || rm -f -- "$f"; echo "the file could not be opened for the copy: it is as it was" >&2; exit 1; fi; if echo "VS-SAVE-AGAIN torn"; then exec 3<&-; rm -f -- "$t"; own=; else own=; fi; exit 0; fi; copying=; if [ -f "$f" ] && [ -r "$f" ]; then sync_file "$f" || true; fi; echo VS-SAVE-LOCAL; exit 0',
  ].join('\n');
  return script;
}
function buildRemoteSave(o) { return `sh -c ${shqSh(saveScriptOf(o))} sh ${saveFileArgs(o.file)}`; }

module.exports = { shqSh, saveFileArgs, saveScriptOf, buildRemoteSave };
