'use strict';
/**
 * WHAT A FOLDER OF ANOTHER MACHINE BRINGS (rows B-f1e6 / B-d4c0, 主开发 r18836): the files that have a say, fetched in ONE question through the road that asks whether the folder is there (src/hosts.js _hostShell, ssh and a paired machine alike), and judged here by
 * the reader of this machine's folders (src/server/team-line-read.js) over what came. No operation of the machine's agent, nothing written there.
 *
 * A FIXED LIST, BOUNDED: the files below, FILES_MAX of them, FILE_MAX bytes each, ALL_MAX together. One that is past that is named as not read. Of the person's own files there Codex's config.toml alone is asked for, for its words of trust, and one word of
 * Claude Code's settings, the mode they pick: a folder's narrower one is handed on by it. What Claude Code keeps of its trust stands in a file with much else, and is not fetched: a folder trusted there alone is asked about once.
 */
const RCW = require('../remote-command.js');

// (ALL_MAX: a paired machine's agent cuts an answer at 1 MiB, src/agentd/agentd.js, and base64 makes four bytes of three)
const FILES_MAX = 200, FILE_MAX = 256 * 1024, ALL_MAX = 600 * 1024, ASK_MS = 8000, END = '__VS_FOLDER_END__';
/** one line for each file: `F <its size> <its path, base64>`, then its bytes in base64, then a dot · `D <path>`: a folder · `X <path>`: there, and not sent · R, H: the folder's real path, the home · M: the mode that the home's own settings pick, that one word of them */
const SCRIPT = [   // (one line of it is sent: src/remote-command.js scriptFault)
  "b() { printf %s \"$1\" | base64 | tr -d '\\n'; };", 'set -f; n=0; all=0; nl=$(printf "\\nx"); nl=${nl%x};',
  `f() { [ -f "$1" ] || return 0; n=$((n+1)); [ "$n" -gt ${FILES_MAX + 1} ] && return 0; s=$(wc -c < "$1" 2>/dev/null | tr -d " "); if [ -z "$s" ] || [ "$n" -gt ${FILES_MAX} ] || [ "$s" -gt ${FILE_MAX} ] || [ $((all+s)) -gt ${ALL_MAX} ]; then echo "X $(b "$1")"; return 0; fi;`,
  'all=$((all+s)); echo "F $s $(b "$1")"; base64 < "$1"; echo .; };',
  // (by the links too, as the program goes; a name that holds a line's end is not asked for one by one: its folder counts as not read)
  `t() { [ -d "$1" ] || return 0; [ -z "$(find -L "$1" -maxdepth "$2" -name "*$nl*" 2>/dev/null | head -n 1)" ] || echo "X $(b "$1")"; IFS=$nl; for p in $(find -L "$1" -maxdepth "$2" -type f -name "$3" 2>/dev/null | head -n ${FILES_MAX + 1}); do f "$p"; done; unset IFS; };`,
  `cd -- "$d" 2>/dev/null || { echo ${END}; exit 0; };`,
  'r=$(pwd -P); h=$(cd 2>/dev/null && pwd -P); echo "R $(b "$r")"; echo "H $(b "$h")";',
  'top=; x=$r; while :; do if [ -e "$x/.git/HEAD" ] || [ -f "$x/.git" ]; then top=$x; break; fi; [ "$x" = / ] && break; x=$(dirname -- "$x"); done;',
  'if [ -n "$top" ] && [ -d "$top/.git" ]; then echo "D $(b "$top/.git")"; f "$top/.git/HEAD";',
  'elif [ -n "$top" ]; then f "$top/.git"; g=$(sed -n "s/^gitdir: *//p" "$top/.git" | head -n 1); g=$(cd -- "$top" && cd -- "$g" 2>/dev/null && pwd -P); if [ -n "$g" ]; then f "$g/gitdir"; f "$g/commondir";',
  'm=$(cd -- "$g" && cd -- "$(head -n 1 commondir)" 2>/dev/null && pwd -P); case "$m" in */.git) f "${m%/.git}/.claude/settings.local.json";; esac; fi; fi;',
  'x=$r; i=1; while :; do if [ "$x" = "$h" ]; then :; else f "$x/.mcp.json"; if [ -n "$i" ]; then c="$x/.claude"; f "$c/settings.json"; f "$c/settings.local.json"; f "$x/.codex/config.toml"; f "$x/.codex/hooks.json";',
  't "$c/skills" 5 SKILL.md; t "$c/commands" 6 "*.md"; t "$c/agents" 6 "*.md"; t "$x/.codex/rules" 1 "*.rules"; fi; fi;',
  'if [ "$x" = "$top" ]; then i=; fi; if [ "$x" = / ]; then break; fi; x=$(dirname -- "$x"); done;',
  'm=$(grep -o ".defaultMode.[[:space:]]*:[[:space:]]*.[A-Za-z]*." "$h/.claude/settings.json" 2>/dev/null | head -n 1); [ -z "$m" ] || echo "M $(b "$m")";',
  `f "$h/.codex/config.toml"; echo ${END}`,
].join(' ');

/** what came → { real, home, call }, `call`: the reader's questions answered out of it (src/safe-fs.js call); null: it is no whole answer */
function treeOf(text, folder) {
  const lines = String(text).split(/\r?\n/), end = lines.lastIndexOf(END); if (end < 0) return null;
  const files = new Map(), dirs = new Set(['/']), un = (s) => Buffer.from(String(s || ''), 'base64').toString('utf8'); let real = null, home = '';
  const above = (p) => { for (let d = p.slice(0, p.lastIndexOf('/')) || '/'; !dirs.has(d); d = d.slice(0, d.lastIndexOf('/')) || '/') dirs.add(d); };
  for (let i = 0; i < end; i++) {
    const [k, a, c] = lines[i].split(' ');
    if (k === 'R') { real = un(a); dirs.add(real); above(real); } else if (k === 'H') home = un(a); else if (k === 'D') { const p = un(a); dirs.add(p); above(p); } else if (k === 'X') { const p = un(a); files.set(p, null); above(p); }
    else if (k === 'M') { const m = /"([A-Za-z]+)"$/.exec(un(a)); if (m && home) { const p = `${home}/.claude/settings.json`; files.set(p, Buffer.from(JSON.stringify({ permissions: { defaultMode: m[1] } }))); above(p); } }
    else if (k === 'F') { const body = []; for (i++; i < end && lines[i] !== '.'; i++) body.push(lines[i]); const p = un(c), bytes = Buffer.from(body.join(''), 'base64'); files.set(p, bytes.length === Number(a) ? bytes : null); above(p); }
  }
  if (!real) return null;
  const no = (code, p) => Object.assign(new Error(`${code}: ${p}`), { code }), entries = (d) => { const at = d === '/' ? '/' : d + '/', out = new Map(); for (const [all, isDirectory] of [[files.keys(), false], [dirs, true]]) for (const p of all) if (p !== d && p.startsWith(at) && !p.slice(at.length).includes('/')) out.set(p.slice(at.length), { name: p.slice(at.length), isDirectory }); return [...out.values()]; };
  const ops = {
    realpath: (p) => (p === folder ? { path: real } : files.has(p) || dirs.has(p) ? { path: p } : (() => { throw no('ENOENT', p); })()),
    stat: (p) => { if (files.has(p)) { const b = files.get(p); return { isFile: true, isDirectory: false, size: b ? b.length : 0 }; } if (dirs.has(p)) return { isFile: false, isDirectory: true, size: 0 }; throw no('ENOENT', p); },
    readText: (p) => { if (!files.has(p)) throw no('ENOENT', p); const b = files.get(p); if (!b) throw no('E2BIG', p); return { content: b.toString('utf8') }; },
    readdirNames: (p) => { if (files.has(p)) throw no(files.get(p) ? 'ENOTDIR' : 'E2BIG', p); if (!dirs.has(p)) throw no('ENOENT', p); return { entries: entries(p) }; },
  };
  return { real, home, call: async (op, { path: p }) => { if (!ops[op]) throw no('ENOTSUP', op); return ops[op](p); } };
}

/** → { brings(agent, folder), name } of the machine `h`. `hosts`: src/hosts.js, whose _hostShell asks it. `makeReader`: src/server/team-line-read.js create · `by`: who pressed */
function create({ hosts, h, makeReader, by = null }) {
  return {
    name: h.name || h.host || '',
    async brings(agent, folder) {
      const out = await Promise.race([
        hosts._hostShell(h, RCW.remoteCommand(`${RCW.decodeArg('d', 1)}; ${SCRIPT}`, [folder]), { timeoutMs: ASK_MS, by }),
        new Promise((r) => { const t = setTimeout(() => r(''), ASK_MS + 500); if (t.unref) t.unref(); })]);
      const tree = treeOf(out, folder); if (!tree) return null;
      return makeReader({ call: tree.call, home: () => tree.home || '/', configDir: () => '', codexHome: () => '' }).bringsOf(agent, folder);
    },
  };
}

module.exports = { create, treeOf, SCRIPT, END, FILES_MAX, FILE_MAX, ALL_MAX };
