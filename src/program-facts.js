'use strict';
/**
 * WHICH AGENT PROGRAMS STAND ON A MACHINE (row B-6631) — SHARED: the device agent runs it where the facts are (probe-cli with `programs`), the hub runs the same two texts over ssh or a machine's run
 * op where that agent is older. One text for both roads, so the two cannot part (scripts/test-machine-programs.mjs).
 *   WHERE A PROGRAM IS is what the PERSON'S LOGIN SHELL says there (src/login-shell.js, the CLI location law), asked once for all of them, as a start on that machine asks it
 *     (src/server/remote-cli.js); a shell that holds none, and the PATH that VibeSpace adds there does: that one runs, and is said to.
 *   WHAT IT SAYS OF ITSELF is its `--version`, its own folder first on the PATH, five seconds; asked once for as long as its file is the same one. An answer that does not come takes nothing else away:
 *     the program stands there, its version not read.
 *   ITS SIGN-IN only where the harness's descriptor names the one file that says so (`file`: Antigravity's), and only whether that file holds something. OpenCode keeps its own and nobody reads them.
 *   DOES AN INSTALL STILL RUN: a terminal in which a person installs one of them carries that mark at the hub, and its end is known only where it runs: who has the front of it (`frontOf`, the rule that the
 *     hub's own terminals are read by, src/server/harness-setup.js). Not known stays not known.
 * What a look costs that machine: one start of its shell and one of each program. Kept in memory (`create`): a program that was found, for as long as its file runs; one that was not found is looked for
 * again after half a minute, or at once where a person asked (`force`). Nothing is written, nothing leaves the machine, no path is remembered on disk.
 */
const fs = require('fs');
const path = require('path');
const LS = require('./login-shell.js');
const { buildRemoteShellPrelude } = require('./remote-prelude.js');

const MAX = 8;
const WHERE_MS = 9000;     // the shell's rc, and a login sh for the PATH beside it
const SAYS_MS = 8000;      // every program at once, five seconds each
const AGAIN_MS = 30 * 1000;
const ID_OK = /^[a-z][a-z0-9-]{0,39}$/, FILE_OK = /^(?!\/)(?!.*\.\.)[A-Za-z0-9._/-]{1,200}$/;
const PRE = '__VS_PPRE__=', SAID = '__VS_PSAID__', KEPT = '__VS_PIN__', FRONT = '__VS_PFRONT__';
const SID_OK = /^[A-Za-z0-9_-]{1,80}$/, FRONTS_MAX = 8;
const sq = (x) => `'${String(x).replace(/'/g, `'\\''`)}'`;

/** the programs that may be asked for: { id: name } or [{ id, name, file }] → the rows that hold, MAX of them */
function rowsOf(programs) {
  const list = Array.isArray(programs) ? programs : Object.entries(programs && typeof programs === 'object' ? programs : {}).map(([id, name]) => ({ id, name }));
  return list.filter((p) => p && ID_OK.test(String(p.id || '')) && LS.NAME_OK.test(String(p.name || ''))).slice(0, MAX)
    .map((p) => ({ id: String(p.id), name: String(p.name), ...(typeof p.file === 'string' && FILE_OK.test(p.file) ? { file: p.file } : {}) }));
}
/** …of the harnesses that `registry` (src/harnesses) knows: `names` = { <harness>: the word that starts it }; the one file that says it is signed in is its descriptor's (`creds.machineFile`) */
const rowsFor = (names, registry) => rowsOf(Object.entries(names && typeof names === 'object' ? names : {}).filter(([id]) => registry.has(id)).map(([id, name]) => ({ id, name, file: (registry.get(id).creds || {}).machineFile })));
/** the first text: where is each. `finder`: the start there has the node finder on its PATH (VibeSpace's own tools are on for that machine) */
function whereScript(rows, { finder = true, timeoutS = 6 } = {}) {
  const names = rows.map((r) => r.name);
  const beside = `${buildRemoteShellPrelude({ toolsOnPath: finder, withNodeFinder: finder })}for n in ${names.join(' ')}; do printf '\\n${PRE}%s %s\\n' "$n" "$(command -v "$n" 2>/dev/null | head -n 1)"; done`;
  return `${LS.remoteAskAllScript(names, { timeoutS })}; sh -lc ${sq(beside)} </dev/null 2>/dev/null; true`;
}
function whereOf(out, rows) {
  const said = LS.remoteAnswers(out, rows.map((r) => r.name)), lines = String(out || '').split(/\r?\n/).reverse();
  return Object.fromEntries(rows.map((r) => {
    const a = said[r.name], l = lines.find((x) => x.startsWith(`${PRE}${r.name} `)), beside = l ? l.slice(PRE.length + r.name.length + 1).trim() : '';
    return [r.id, { cli: r.name, answer: a.kind, path: a.kind === 'path' ? a.path : null, via: a.kind === 'path' ? a.via || 'program' : null, prelude: a.kind !== 'path' && beside.startsWith('/') ? beside : null,
      wrapper: a.wrapper ? { kind: a.wrapper.kind, text: a.wrapper.text } : null, shell: a.shell ? LS.shellName(a.shell) : null, why: a.kind === 'unanswered' ? a.why || 'no-answer' : null, searched: a.shellPath || null }];
  }));
}
/** the second text: of each path, does it run, which file is it, what does it say of itself; and of each sign-in file, does it hold something. `asks`: [{ id, path, silent: its file alone, never started }] */
function saysScript(asks, files = []) {
  const one = ({ id, path: p, silent }) => `( p=${sq(p)}; d="\${p%/*}"; x=no; [ -f "$p" ] && [ -x "$p" ] && x=yes; r="$(readlink -f "$p" 2>/dev/null || realpath "$p" 2>/dev/null)"; k="$(cd "\${d:-/}" 2>/dev/null && pwd -P)"; v=; `
    + `${silent ? '' : `[ "$x" = yes ] && v="$(PATH="\${d:-/}:$PATH"; export PATH; vs_t "$p" --version </dev/null 2>/dev/null | grep '[0-9]\\.[0-9]' | head -n 1 | cut -c 1-200)"; `}printf '\\n${SAID}\\t%s\\t%s\\t%s\\t%s\\t%s\\n' ${id} "$x" "$r" "$k" "$v" ) &`;
  return `vs_t() { if command -v timeout >/dev/null 2>&1; then timeout 5 "$@"; elif command -v perl >/dev/null 2>&1; then perl -e 'alarm shift; exec @ARGV' 5 "$@"; else "$@"; fi; }; `
    + `${asks.map(one).join(' ')} ${files.map((f) => `[ -s "$HOME/${f.file}" ] && printf '\\n${KEPT}\\t%s\\n' ${f.id}; `).join('')}wait; echo ${SAID}`;
}
function saysOf(out) {
  const rows = {}, signedIn = [], lines = String(out || '').split(/\r?\n/), abs = (x) => (String(x || '').startsWith('/') ? x : null);
  for (const l of lines) {
    const f = l.split('\t'); if (f[0] === KEPT && f[1]) signedIn.push(f[1]); if (f[0] !== SAID || f.length < 6) continue;
    rows[f[1]] = { runs: f[2] === 'yes', real: abs(f[3]), dirReal: abs(f[4]), version: f.slice(5).join('\t').trim() || null };
  }
  return { rows, signedIn, whole: lines.includes(SAID) };
}
const SHELLS = new Set(['sh', 'bash', 'zsh', 'fish', 'dash', 'ash', 'ksh', 'mksh', 'csh', 'tcsh', 'nu', 'xonsh', 'elvish', 'pwsh']);
/** WHO HAS THE FRONT OF A TERMINAL, by the process group of its shell, the group in front, and the shell's name → true: a command · false: the shell itself · null: not known (the front held by another
 *  program than a shell: an rc that hands its place to tmux) */
const frontOf = (own, front, name) => (!(own > 0 && front > 0) ? null : own !== front ? true : SHELLS.has(String(name || '').split('/').pop().replace(/^-/, '')) ? false : null);
/** the third text: the terminals `sids` of the hub on that machine. Its first process is written down where its terminal is held (src/spawn/dial-hold.js); else it is the first of its session that carries the
 *  terminal's name in what it was given (Linux; only the processes that began a terminal are asked for that) */
const sidsOf = (sids) => (Array.isArray(sids) ? sids : []).map(String).filter((s) => SID_OK.test(s)).slice(0, FRONTS_MAX);
const frontScript = (sids) => `vs_front() { p=; f="$HOME/.vibespace/hold/$1/p"; [ -s "$f" ] && IFS= read -r p < "$f"; `
  + `if [ -z "$p" ] && [ -d /proc/1 ]; then for q in $(ps -e -o pid= -o sess= -o tpgid= 2>/dev/null | while read -r a b c; do [ "$a" = "$b" ] && [ "\${c:-0}" -gt 0 ] 2>/dev/null && echo "$a"; done); do grep -qzsx "CLAUDE_WEBUI_SESSION_ID=$1" "/proc/$q/environ" 2>/dev/null && { p=$q; break; }; done; fi; `
  + `case "$p" in ''|*[!0-9]*) return 0;; esac; printf '\\n${FRONT}\\t%s\\t%s\\n' "$1" "$(ps -o pgid= -o tpgid= -o comm= -p "$p" 2>/dev/null)"; }; ${sidsOf(sids).map((s) => `vs_front ${s}; `).join('')}true`;
const frontsOf = (out, sids) => { const said = {}; for (const l of String(out || '').split(/\r?\n/)) { const f = l.split('\t'), m = f[0] === FRONT && /^\s*(\d+)\s+(-?\d+)\s+(.*?)\s*$/.exec(f[2] || ''); if (m) said[f[1]] = frontOf(Number(m[1]), Number(m[2]), m[3]); } return Object.fromEntries(sidsOf(sids).map((s) => [s, s in said ? said[s] : null])); };
/** what a machine without an sh is asked: the PATH alone (Windows: the name with each of its endings) */
async function onPath(name, { env = process.env, platform = process.platform, usable } = {}) {
  const its = (name) => env[Object.keys(env).find((k) => k.toUpperCase() === name)], win = platform === 'win32', P = win ? path.win32 : path.posix;   // (Windows writes them in any case)
  const ends = win ? String(its('PATHEXT') || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean) : [''];
  for (const d of String(its('PATH') || '').split(P.delimiter).filter(Boolean)) for (const e of ends) { const p = P.join(d, name + e); if (await usable(p)) return p; }
  return null;
}
const runsHere = async (p) => { try { const st = await fs.promises.stat(p); if (!st.isFile()) return false; await fs.promises.access(p, fs.constants.X_OK); return true; } catch { return false; } };
const fileHere = async (p) => { try { const st = await fs.promises.stat(p); return `${p}|${st.ino}|${st.size}|${st.mtimeMs}`; } catch { return null; } };

/** @param {object} o
 *  @param {(script: string, ms: number) => Promise<string|null>} o.sh runs one text under that machine's sh, bounded → what it printed (null, or thrown: no answer)
 *  @param {(id: string, path: string) => string|null} [o.refuse] a reason never to start that program (VS_NO_REAL_CLI), or null
 *  @param {boolean} [o.here] the machine is this process's own: its files are looked at, so what was found and said is kept for as long as they stand
 *  @param {string} [o.platform] */
function create({ sh, refuse = () => null, here = false, platform = process.platform, runs = runsHere, fileOf = fileHere, env = process.env, home = () => require('os').homedir(), now = Date.now } = {}) {
  const kept = new Map();      // id → { name, finder, where, at, key, says }
  let busy = null;
  async function ask(rows, finder) {
    let out = null; try { out = await sh(whereScript(rows, { finder }), WHERE_MS); } catch { out = null; }
    const w = whereOf(out, rows);
    if (here && platform === 'win32' && rows.every((r) => w[r.id].answer === 'unanswered')) for (const r of rows) { const p = await onPath(r.name, { env, platform, usable: runs }); Object.assign(w[r.id], { answer: p ? 'path' : 'none', path: p, via: p ? 'program' : null, why: null }); }
    return w;
  }
  const runOf = (w) => (w && (w.path || w.prelude)) || null;
  async function lookOnce(rows, { force, finder }) {
    const old = [], t = now();
    await Promise.all(rows.map(async (r) => {
      const e = here ? kept.get(r.id) : null;
      const good = !!e && !force && e.name === r.name && e.finder === finder && (e.where.answer === 'path' ? await runs(e.where.path) : t - e.at < AGAIN_MS);
      if (!good) old.push(r);
    }));
    if (old.length) { const w = await ask(old, finder); for (const r of old) kept.set(r.id, { ...(kept.get(r.id) || {}), name: r.name, finder, where: w[r.id], at: now() }); }
    const asks = [], keys = {}, stands = {};
    await Promise.all(rows.map(async (r) => {
      const e = kept.get(r.id), p = runOf(e.where); if (!p) return;
      const key = here ? await fileOf(p) : null, silent = !!refuse(r.id, p); if (key && !force && e.key === key && e.says && (e.says.version || silent)) { stands[r.id] = e.says; return; }
      keys[r.id] = key; asks.push({ id: r.id, path: p, silent });
    }));
    const files = rows.filter((r) => r.file); let said = { rows: {}, signedIn: [], whole: false };
    if (asks.length || files.length) { try { said = saysOf(await sh(saysScript(asks, files), SAYS_MS)); } catch { } }
    for (const a of asks) { const e = kept.get(a.id); e.key = keys[a.id] || null; e.says = said.rows[a.id] || null; }
    const base = here ? String(home() || '') : null;
    return Object.fromEntries(rows.map((r) => {
      const e = kept.get(r.id), { searched, ...w } = e.where, p = runOf(w), s = stands[r.id] || (p && e.says) || null, gone = !!p && !!s && !s.runs, real = s && s.real;
      const where = { ...w, ...(gone && w.path ? { answer: 'none', path: null, notExecutable: w.path } : {}), at: e.at };
      const installed = !!p && !gone, notRun = installed ? refuse(r.id, p) : null;
      return [r.id, { installed, cmdPath: installed ? p : null, version: installed && s ? s.version : null, ...(real ? { real, dirReal: s.dirReal || null } : {}), ...(real && base ? { userLocal: real.startsWith(base + path.sep) } : {}), ...(notRun ? { notRun } : {}),
        ...(r.file ? { loggedIn: said.signedIn.includes(r.id) ? true : null } : {}), where }];
    }));
  }
  /** → { <id>: { installed, cmdPath, version, real, dirReal, loggedIn?: true | null, where } }. One look at a time: a second one waits for the first, and shares it where it asks for the same */
  function look(programs, { force = false, finder = true } = {}) {
    const rows = rowsOf(programs); if (!rows.length) return Promise.resolve({});
    const same = JSON.stringify([rows, !!force, !!finder]); if (busy && busy.same === same) return busy.p;
    const p = Promise.resolve(busy ? busy.p : null).catch(() => null).then(() => lookOnce(rows, { force: !!force, finder: !!finder })), mine = { same, p }; busy = mine;
    const over = () => { if (busy === mine) busy = null; }; p.then(over, over);
    return p;
  }
  /** the terminals `sids` of the hub here → { <sid>: does a command still run in it (true, false, null: not known) } */
  async function fronts(sids) { const its = sidsOf(sids); if (!its.length) return {}; let out = null; try { out = await sh(frontScript(its), SAYS_MS); } catch { out = null; } return frontsOf(out, its); }
  /** what the last look found of one program, with no look: its path, the PATH of that shell, how it was found */
  const known = (id) => { const e = kept.get(id); return e ? { ...e.where, run: runOf(e.where) } : null; };
  const forget = (id) => { kept.delete(id); };
  return { look, fronts, known, forget };
}

module.exports = { create, rowsFor, frontOf, frontScript, frontsOf, rowsOf, whereScript, whereOf, saysScript, saysOf, onPath, MAX, WHERE_MS, SAYS_MS, AGAIN_MS };
