#!/usr/bin/env node
// ROW B-079b N5a (lane bl-jobs; 主开发 r6797 / r6889): THE PROFILE LOCKS OF THE POD BEFORE THIS ONE, cleared at the pod's start —
// deploy/docker/entrypoint.sh's vs_clear_profile_roots, THE ONE EXCEPTION to «nothing is deleted at a start». Text laws over the
// script, then its functions RUN in bash over a scratch home (a planted tree: profiles, links the browser would write, a person's
// plain files, links that lead out); each law with its RED (an anchored mutant of the block, judged by the same law or run the
// same way; and the RELEASE's own lock line run over the same home). Nothing of the real home is touched.
//   §1 the three lock names, only where the entry IS a link, and nothing else of a profile; the product's own roots (the two walked
//      ones + the desktop table's fixed folders, ONE truth with src/desktop-browser-app.js); the call once, before the server's
//      start; no wildcard reaching a folder a person names; a folder with a link on its path left whole and said
//   §2 the run: the three links gone; every other file kept BYTE FOR BYTE (a plain file of a lock's name too); a link on the way
//      never followed and said by the folder's own id only; a lock that cannot be removed said; an absent root no error
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
import { scratchDir, removeOwnTree, anchored } from './scratch.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const ENTRY = fs.readFileSync(path.join(ROOT, 'deploy/docker/entrypoint.sh'), 'utf8');
const TABLE = fs.readFileSync(path.join(ROOT, 'src/desktop-browser-app.js'), 'utf8');
const NAMES = ['SingletonLock', 'SingletonSocket', 'SingletonCookie'];
const CALL = 'vs_clear_profile_roots "$HOME" "$APP/data"\n';
const START = 'vs_link_on_path() {';
/** the RELEASE's own lock line (2.369.426, 1509228d5, deploy/docker/entrypoint.sh — the one line this unit replaced) */
const RELEASE_LINE = 'rm -f "$HOME/.config/chromium/Singleton"* 2>/dev/null || true';

/** the block: its four functions (from the first to the call, the call excluded) */
const blockOf = (text) => { const a = text.indexOf(START), b = text.indexOf(CALL); return a >= 0 && b > a ? text.slice(a, b) : ''; };
/** the Chrome-family profile folders of src/desktop-browser-app.js's table ('.config/x' strings; `-$1` over its alternation) */
const tableFolders = (text) => {
  const out = [];
  for (const m of text.matchAll(/\[\/\^([^\]]*?)\$\/i, '(\.config\/[^']+)'\]/g)) {
    if (m[2].includes('$1')) { const alt = /\(([a-z|]+)\)/.exec(m[1]); for (const v of (alt ? alt[1].split('|') : [])) out.push(m[2].replace('$1', v)); }
    else out.push(m[2]);
  }
  return [...new Set(out)].sort();
};
/** the fixed folders the block names (the `for d in .config/…; do` list) */
const blockFolders = (block) => { const m = /for d in (\.config\/[\s\S]*?); do\n/.exec(block); return m ? m[1].replace(/\\\n/g, ' ').split(/\s+/).filter(Boolean).sort() : []; };
/** THE TEXT LAWS of one entrypoint text → the names of the laws it breaks */
function lawsOf(text) {
  const bad = [], block = blockOf(text);
  if (!block) return ['the block stands'];
  const rms = block.match(/\brm\b[^\n]*/g) || [];
  if (rms.length !== 1 || rms[0] !== 'rm -f -- "$d/$f" 2>/dev/null || echo "[entrypoint] a profile lock could not be removed: ${id}/${f}" >&2; fi' || !block.includes(`for f in ${NAMES.join(' ')}; do`)
    || /Singleton\*|\*\s*Singleton|\bfind\b|-delete\b|rm -r/.test(block)) bad.push('the three names and nothing else');
  if (!block.includes('    if [ -L "$d/$f" ]; then rm -f -- "$d/$f"') || /\[ -[ef] "\$d\/\$f" \]/.test(block)) bad.push('only a link is removed');
  const globs = (block.replace(/\$\{[^}]*\}/g, '${}').match(/[^\s"]*"[^"\n]*"[^\s;]*\*[^\s;]*|\S*\*\S*/g) || []).filter((g) => g.includes('*'));   // a ${d##*/} is no glob
  if (JSON.stringify(globs) !== JSON.stringify(['"$data/browser-profiles"/*/', '"$h/.agent-browser"/vs-bp-*/'])) bad.push('no wildcard reaches a folder a person names');
  if (!block.includes('vs_link_on_path() { [ -L "$1" ] || [ "$(cd -P -- "$1" 2>/dev/null && pwd -P)" != "$1" ]; }') || !block.includes('  if vs_link_on_path "$1"; then echo "[entrypoint] profile locks left: $2 has a link on its path" >&2; return 1; fi')
    || !block.includes('  vs_root_ok "$d" "$id" || return 0') || (block.match(/vs_root_ok "\$(data\/browser-profiles|h\/\.agent-browser)"/g) || []).length !== 2) bad.push('a link is never followed, and said');
  const echoVars = block.split('\n').map((l) => (l.match(/echo ("[^"]*")/) || [])[1] || '').join(' ').match(/\$\{?\w+\}?/g) || [];
  if (echoVars.some((v) => !['$2', '${id}', '${f}'].includes(v)) || echoVars.length !== 3) bad.push('a line says the folder\'s id only');
  if (JSON.stringify(blockFolders(block)) !== JSON.stringify(tableFolders(TABLE))) bad.push('the desktop folders are the table\'s');
  const at = text.indexOf(CALL), server = text.indexOf('  node server.js &\n'), app = text.indexOf('APP="$HOME/vibespace"\n');
  if (!(app >= 0 && at > app && server > at && text.indexOf(CALL, at + 1) < 0)) bad.push('once, before the server\'s start');
  return bad;
}

console.log('§1 the text laws');
{
  const L = lawsOf(ENTRY);
  ok(L.length === 0, 'the entrypoint keeps every law: three names, links only, the product\'s roots, no link followed and said, ids only, the table\'s folders, once before the server', L);
  ok(tableFolders(TABLE).length >= 12 && tableFolders(TABLE).includes('.config/chromium') && tableFolders(TABLE).includes('.config/microsoft-edge-dev'), `the desktop table read whole (${tableFolders(TABLE).length} folders; its «-$1» rows expanded)`, tableFolders(TABLE));
  ok(/THE ONE EXCEPTION to «nothing\n# is deleted at a start»/.test(ENTRY), 'the script names the law this block is the one exception to');
  const MUT = [
    ['the three names and nothing else', anchored(ENTRY, `for f in ${NAMES.join(' ')}; do`, 'for f in SingletonLock SingletonSocket SingletonCookie Preferences; do', 'a fourth name')],
    ['the three names and nothing else', anchored(ENTRY, '  for f in SingletonLock', '  rm -f -- "$d"/Singleton* 2>/dev/null || true\n  for f in SingletonLock', 'a Singleton glob')],
    ['only a link is removed', anchored(ENTRY, '    if [ -L "$d/$f" ]; then rm', '    if [ -L "$d/$f" ] || [ -e "$d/$f" ]; then rm', 'any entry of the name')],
    ['no wildcard reaches a folder a person names', anchored(ENTRY, 'for d in "$h/.agent-browser"/vs-bp-*/;', 'for d in "$h/.config"/*/; do vs_clear_profile_locks "${d%/}" x; done\n    for d in "$h/.agent-browser"/vs-bp-*/;', 'a person\'s .config walked')],
    ['no wildcard reaches a folder a person names', anchored(ENTRY, '"$h/.agent-browser"/vs-bp-*/', '"$h/.agent-browser"/*/', 'the named profiles\' prefix dropped')],
    ['a link is never followed, and said', anchored(ENTRY, ' || [ "$(cd -P -- "$1" 2>/dev/null && pwd -P)" != "$1" ]; }', '; }', 'the physical-path check dropped')],
    ['a line says the folder\'s id only', anchored(ENTRY, 'echo "[entrypoint] profile locks left: $2 has a link on its path"', 'echo "[entrypoint] profile locks left: $1 has a link on its path"', 'the path said')],
    ['the desktop folders are the table\'s', anchored(ENTRY, ' .config/vivaldi-snapshot;', ';', 'a table folder dropped')],
    ['once, before the server\'s start', anchored(anchored(ENTRY, CALL, '', 'the call taken out'), '  node server.js &\n', '  node server.js &\n  ' + CALL, 'the call after the server\'s start')],
  ];
  for (const [law, text] of MUT) ok(lawsOf(text).includes(law), `RED: «${law}» — a mutant of the block breaks it`, lawsOf(text));
  ok(!/\bkill\b|\bpkill\b|\bchown\b|\bchmod\b/.test(blockOf(ENTRY)), 'the block signals nothing and changes no owner or mode');
}

console.log('§2 the run (bash over a scratch home)');
const S = fs.realpathSync(scratchDir('pod-start-locks'));
const restore = [];
process.on('exit', () => { for (const d of restore) { try { fs.chmodSync(d, 0o755); } catch { } } try { removeOwnTree(S); } catch { } });
const put = (p, body) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
const link = (target, p) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.symlinkSync(target, p); };
const there = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };
const stateOf = (p) => { const st = fs.lstatSync(p); return st.isSymbolicLink() ? 'link:' + fs.readlinkSync(p) : 'file:' + fs.readFileSync(p, 'utf8'); };
/** run the block's functions in bash, as the script does (set -euo pipefail), over (home, data) → { status, lines } */
const runBlock = (text, home, data) => {
  const r = spawnSync('bash', ['-c', 'set -euo pipefail\n' + blockOf(text) + 'vs_clear_profile_roots "$1" "$2"\n', 'vs-locks', home, data], { encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH || '/usr/bin:/bin', LANG: 'C' } });
  return { status: r.status, lines: String(r.stderr || '').split('\n').filter(Boolean) };
};
/** the RELEASE's own line, run the same way with HOME at the planted home */
const runRelease = (home) => spawnSync('bash', ['-c', RELEASE_LINE], { encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH || '/usr/bin:/bin', HOME: home, LANG: 'C' } });
/** a planted home: what must go (links), what must stay (bytes or link targets recorded), links that lead out */
function plant(tag) {
  const H = path.join(S, tag, 'home'), OUT = path.join(S, tag, 'outside'), D = path.join(H, 'vibespace', 'data');
  const gone = [], kept = new Map();
  const keep = (p, body) => { put(p, body); kept.set(p, null); };
  const goneLink = (target, p) => { link(target, p); gone.push(p); };
  const k1 = path.join(D, 'browser-profiles', 'bk-1');
  goneLink('vs-pod-0-123', path.join(k1, 'SingletonLock')); goneLink('/tmp/vs-gone-socket-dir/SingletonSocket', path.join(k1, 'SingletonSocket')); goneLink('4242', path.join(k1, 'SingletonCookie'));
  keep(path.join(k1, 'Preferences'), 'keep: the profile\'s preferences'); keep(path.join(k1, 'Default', 'Cookies'), 'keep: its cookies'); link('vs-pod-0-9', path.join(k1, 'Default', 'SingletonLock')); kept.set(path.join(k1, 'Default', 'SingletonLock'), null);
  goneLink('vs-pod-0-77', path.join(D, 'browser-profiles', '-dash key', 'SingletonLock'));
  keep(path.join(OUT, 'prof', 'SingletonLock'), 'keep: behind a linked profile'); link(path.join(OUT, 'prof'), path.join(D, 'browser-profiles', 'bk-linked'));
  goneLink('vs-pod-0-5', path.join(H, '.agent-browser', 'vs-bp-abc', 'SingletonLock'));
  keep(path.join(H, '.agent-browser', 'vs-bp-abc', 'SingletonCookie'), 'keep: a PLAIN file of a lock\'s name is somebody else\'s');
  keep(path.join(H, '.agent-browser', 'vs-bp-abc', 'Local State'), 'keep: local state');
  link('vs-pod-0-6', path.join(H, '.agent-browser', 'mine', 'SingletonLock')); kept.set(path.join(H, '.agent-browser', 'mine', 'SingletonLock'), null);
  goneLink('vs-pod-0-8', path.join(H, '.config', 'chromium', 'SingletonLock')); keep(path.join(H, '.config', 'chromium', 'SingletonLockX'), 'keep: a name that only begins alike');
  goneLink('77', path.join(H, '.config', 'microsoft-edge-dev', 'SingletonCookie'));
  goneLink('/tmp/vs-gone/SingletonSocket', path.join(H, '.config', 'BraveSoftware', 'Brave-Browser', 'SingletonSocket'));
  keep(path.join(OUT, 'viv', 'SingletonLock'), 'keep: behind a linked desktop folder'); link(path.join(OUT, 'viv'), path.join(H, '.config', 'vivaldi'));
  keep(path.join(OUT, 'target'), 'keep: what a lock link points at'); goneLink(path.join(OUT, 'target'), path.join(H, '.config', 'google-chrome', 'SingletonLock'));
  link('vs-pod-0-1', path.join(H, 'notes', 'SingletonLock')); kept.set(path.join(H, 'notes', 'SingletonLock'), null);
  for (const p of kept.keys()) kept.set(p, stateOf(p));
  return { home: H, data: D, gone, kept, OUT };
}
const keptSame = (P) => [...P.kept].filter(([p, was]) => !there(p) || stateOf(p) !== was).map(([p]) => path.relative(S, p));
{
  const P = plant('real'), r = runBlock(ENTRY, P.home, P.data);
  ok(r.status === 0, 'the block runs clean under set -euo pipefail', r);
  ok(P.gone.every((p) => !there(p)), `the three lock LINKS gone from every profile of the product's roots (${P.gone.length})`, P.gone.filter(there).map((p) => path.relative(S, p)));
  ok(keptSame(P).length === 0, `everything else kept BYTE FOR BYTE (${P.kept.size}): a profile's own files, a PLAIN file of a lock's name, a lock one folder down, a name that only begins alike, a folder outside the prefix, a person's own folder, what a link leads to`, keptSame(P));
  ok(JSON.stringify(r.lines.sort()) === JSON.stringify(['[entrypoint] profile locks left: .config/vivaldi has a link on its path', '[entrypoint] profile locks left: browser-profiles/bk-linked has a link on its path']) && !r.lines.join('\n').includes(S), 'each folder left for a link on its path is SAID once, by its own id — no path of the home', r.lines);
  const E = path.join(S, 'empty', 'home'); fs.mkdirSync(E, { recursive: true });
  const e = runBlock(ENTRY, E, path.join(E, 'vibespace', 'data'));
  ok(e.status === 0 && e.lines.length === 0, 'every root absent: no error, nothing said', e);
  const way = (tag) => {
    const H = path.join(S, tag, 'home'), OUT = path.join(S, tag, 'outside'), D = path.join(H, 'vibespace', 'data');
    link('vs-pod-0-3', path.join(OUT, 'brave', 'Brave-Browser', 'SingletonLock')); link(path.join(OUT, 'brave'), path.join(H, '.config', 'BraveSoftware'));
    link('vs-pod-0-2', path.join(OUT, 'bp', 'bk-9', 'SingletonLock')); link(path.join(OUT, 'bp'), path.join(D, 'browser-profiles'));
    return { home: H, data: D, outs: [path.join(OUT, 'brave', 'Brave-Browser', 'SingletonLock'), path.join(OUT, 'bp', 'bk-9', 'SingletonLock')] };
  };
  const W = way('way'), w = runBlock(ENTRY, W.home, W.data);
  ok(w.status === 0 && W.outs.every(there) && JSON.stringify(w.lines.sort()) === JSON.stringify(['[entrypoint] profile locks left: .config/BraveSoftware/Brave-Browser has a link on its path', '[entrypoint] profile locks left: browser-profiles has a link on its path']), 'a link ON THE WAY (a linked ~/.config/BraveSoftware; a linked browser-profiles root) is not followed, and each is said ONCE by its id', w.lines);
  const Lk = way('nolink'), rr = runBlock(anchored(ENTRY, ' || [ "$(cd -P -- "$1" 2>/dev/null && pwd -P)" != "$1" ]; }', '; }', 'the physical-path check dropped'), Lk.home, Lk.data);
  ok(rr.status === 0 && !there(Lk.outs[0]), 'RED: without the physical-path check the link ABOVE a desktop folder (~/.config/BraveSoftware) is followed — the lock in the folder it leads to is removed (the law above bites)');
  const Wd = plant('wide'); runBlock(anchored(ENTRY, '    if [ -L "$d/$f" ]; then rm', '    if [ -L "$d/$f" ] || [ -e "$d/$f" ]; then rm', 'any entry of the name'), Wd.home, Wd.data);
  ok(!there(path.join(Wd.home, '.agent-browser', 'vs-bp-abc', 'SingletonCookie')), 'RED: removing any entry of the name takes a PLAIN file that is somebody else\'s (the law above bites)');
  const Rl = plant('release'), rel = runRelease(Rl.home);
  ok(rel.status === 0 && there(path.join(Rl.data, 'browser-profiles', 'bk-1', 'SingletonLock')) && there(path.join(Rl.home, '.agent-browser', 'vs-bp-abc', 'SingletonLock')) && !there(path.join(Rl.home, '.config', 'chromium', 'SingletonLock')), 'RED: the RELEASE\'s own lock line, run over the same home, leaves the kept profiles\' and the named profiles\' locks in place (what this unit cures)');
  if (typeof process.getuid === 'function' && process.getuid() === 0) console.log('  … SKIP the unremovable lock: this suite runs as root, which no folder mode stops (said, not judged)');
  else {
    const U = plant('stuck'), dir = path.join(U.home, '.config', 'microsoft-edge-dev'); fs.chmodSync(dir, 0o555); restore.push(dir);
    const u = runBlock(ENTRY, U.home, U.data); fs.chmodSync(dir, 0o755);
    ok(u.status === 0 && u.lines.includes('[entrypoint] a profile lock could not be removed: .config/microsoft-edge-dev/SingletonCookie') && there(path.join(dir, 'SingletonCookie')), 'a lock that cannot be removed (its folder read-only) is SAID by the folder\'s id and the name; the start goes on', u.lines);
  }
}
report();
