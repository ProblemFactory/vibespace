#!/usr/bin/env node
// ROW B-079b N5a (lane bl-jobs; 主开发 r6797): THE PROFILE LOCKS OF THE POD BEFORE THIS ONE, cleared at the pod's start —
// deploy/docker/entrypoint.sh's vs_clear_profile_roots. Text laws over the script, then its two functions RUN in bash over a
// scratch home (a planted tree: profiles, lock files, a person's files, links that lead out); each law with its RED (an anchored
// mutant of the block, judged by the same law or run the same way). Nothing of the real home is touched.
//   §1 the three lock names and nothing else of a profile; the product's own roots (the two walked ones + the desktop table's
//      fixed folders, ONE truth with src/desktop-browser-app.js); the call before the server's start; no wildcard reaching a
//      folder a person names
//   §2 the run: the three names gone, every other file of a profile kept; a link never followed (a profile folder, a .config,
//      a lock that points out); a folder outside the product's prefix untouched; an absent root is no error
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
const START = 'vs_clear_profile_locks() {';

/** the block: its two functions (from the first function to the call, the call excluded) */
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
  if (rms.length !== 1 || rms[0] !== 'rm -f -- "$d/$f" 2>/dev/null || true; fi' || !block.includes(`for f in ${NAMES.join(' ')}; do`)) bad.push('the three names and nothing else');
  if (/Singleton\*|\*\s*Singleton|find\b|-delete\b|rm -r/.test(block)) bad.push('the three names and nothing else');
  const globs = (block.match(/[^\s"]*"[^"\n]*"[^\s;]*\*[^\s;]*|\S*\*\S*/g) || []).filter((g) => g.includes('*'));
  if (JSON.stringify(globs) !== JSON.stringify(['"$data/browser-profiles"/*/', '"$h/.agent-browser"/vs-bp-*/'])) bad.push('no wildcard reaches a folder a person names');
  if (!block.includes('[ -d "$d" ] && [ ! -L "$d" ] || return 0') || !block.includes('[ "$(cd -P -- "$d" 2>/dev/null && pwd -P)" = "$d" ] || return 0')) bad.push('a link is never followed');
  if (JSON.stringify(blockFolders(block)) !== JSON.stringify(tableFolders(TABLE))) bad.push('the desktop folders are the table\'s');
  const at = text.indexOf(CALL), server = text.indexOf('  node server.js &\n'), app = text.indexOf('APP="$HOME/vibespace"\n');
  if (!(app >= 0 && at > app && server > at && text.indexOf(CALL, at + 1) < 0)) bad.push('once, before the server\'s start');
  return bad;
}

console.log('§1 the text laws');
{
  const L = lawsOf(ENTRY);
  ok(L.length === 0, 'the entrypoint keeps every law: three names, the product\'s roots, no link followed, the table\'s folders, once before the server', L);
  ok(tableFolders(TABLE).length >= 12 && tableFolders(TABLE).includes('.config/chromium') && tableFolders(TABLE).includes('.config/microsoft-edge-dev'), `the desktop table read whole (${tableFolders(TABLE).length} folders; its «-$1» rows expanded)`, tableFolders(TABLE));
  const block = blockOf(ENTRY);
  const MUT = [
    ['the three names and nothing else', anchored(ENTRY, `for f in ${NAMES.join(' ')}; do`, 'for f in SingletonLock SingletonSocket SingletonCookie Preferences; do', 'a fourth name'), true],
    ['the three names and nothing else', anchored(ENTRY, '  for f in SingletonLock', '  rm -f -- "$d"/Singleton* 2>/dev/null || true\n  for f in SingletonLock', 'a Singleton glob'), true],
    ['no wildcard reaches a folder a person names', anchored(ENTRY, '  for d in "$h/.agent-browser"/vs-bp-*/;', '  for d in "$h/.config"/*/; do vs_clear_profile_locks "${d%/}"; done\n  for d in "$h/.agent-browser"/vs-bp-*/;', 'a person\'s .config walked'), true],
    ['no wildcard reaches a folder a person names', anchored(ENTRY, '"$h/.agent-browser"/vs-bp-*/', '"$h/.agent-browser"/*/', 'the named profiles\' prefix dropped'), true],
    ['a link is never followed', anchored(ENTRY, '  [ "$(cd -P -- "$d" 2>/dev/null && pwd -P)" = "$d" ] || return 0\n', '', 'the physical-path check dropped'), true],
    ['the desktop folders are the table\'s', anchored(ENTRY, ' .config/vivaldi-snapshot;', ';', 'a table folder dropped'), true],
    ['once, before the server\'s start', anchored(anchored(ENTRY, CALL, '', 'the call taken out'), '  node server.js &\n', '  node server.js &\n  ' + CALL, 'the call after the server\'s start'), true],
  ];
  for (const [law, text] of MUT) ok(lawsOf(text).includes(law), `RED: «${law}» — a mutant of the block breaks it`, lawsOf(text));
  ok(block.length > 0 && !/\bkill\b|\bpkill\b|\bchown\b|\bchmod\b/.test(block), 'the block signals nothing and changes no owner or mode');
}

console.log('§2 the run (bash over a scratch home)');
const S = fs.realpathSync(scratchDir('pod-start-locks'));
process.on('exit', () => { try { removeOwnTree(S); } catch { } });
const put = (p, body = 'x') => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, body); };
const link = (target, p) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.symlinkSync(target, p); };
const there = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };
/** run the block's two functions in bash, as the script does (set -euo pipefail), over (home, data) → { status, stderr } */
const runBlock = (text, home, data) => {
  const r = spawnSync('bash', ['-c', 'set -euo pipefail\n' + blockOf(text) + 'vs_clear_profile_roots "$1" "$2"\n', 'vs-locks', home, data], { encoding: 'utf8', timeout: 20000, env: { PATH: process.env.PATH || '/usr/bin:/bin', LANG: 'C' } });
  return { status: r.status, stderr: String(r.stderr || '') };
};
/** a planted home: what must go, what must stay, links that lead out → { home, data, gone: [...], kept: [...] } */
function plant(tag) {
  const H = path.join(S, tag, 'home'), OUT = path.join(S, tag, 'outside'), D = path.join(H, 'vibespace', 'data');
  const gone = [], kept = [];
  const k1 = path.join(D, 'browser-profiles', 'bk-1');
  link('vs-pod-0-123', path.join(k1, 'SingletonLock')); gone.push(path.join(k1, 'SingletonLock'));
  link('/tmp/vs-gone-socket-dir/SingletonSocket', path.join(k1, 'SingletonSocket')); gone.push(path.join(k1, 'SingletonSocket'));
  link('4242', path.join(k1, 'SingletonCookie')); gone.push(path.join(k1, 'SingletonCookie'));
  put(path.join(k1, 'Preferences')); put(path.join(k1, 'Default', 'Cookies')); put(path.join(k1, 'Default', 'SingletonLock'));
  kept.push(path.join(k1, 'Preferences'), path.join(k1, 'Default', 'Cookies'), path.join(k1, 'Default', 'SingletonLock'));
  put(path.join(D, 'browser-profiles', '-dash key', 'SingletonLock')); gone.push(path.join(D, 'browser-profiles', '-dash key', 'SingletonLock'));
  put(path.join(OUT, 'prof', 'SingletonLock')); kept.push(path.join(OUT, 'prof', 'SingletonLock'));
  link(path.join(OUT, 'prof'), path.join(D, 'browser-profiles', 'bk-linked'));   // a profile folder that is a LINK out
  put(path.join(H, '.agent-browser', 'vs-bp-abc', 'SingletonLock')); gone.push(path.join(H, '.agent-browser', 'vs-bp-abc', 'SingletonLock'));
  put(path.join(H, '.agent-browser', 'vs-bp-abc', 'Local State')); kept.push(path.join(H, '.agent-browser', 'vs-bp-abc', 'Local State'));
  put(path.join(H, '.agent-browser', 'mine', 'SingletonLock')); kept.push(path.join(H, '.agent-browser', 'mine', 'SingletonLock'));
  put(path.join(H, '.config', 'chromium', 'SingletonLock')); gone.push(path.join(H, '.config', 'chromium', 'SingletonLock'));
  put(path.join(H, '.config', 'chromium', 'SingletonLockX')); kept.push(path.join(H, '.config', 'chromium', 'SingletonLockX'));
  put(path.join(H, '.config', 'microsoft-edge-dev', 'SingletonCookie')); gone.push(path.join(H, '.config', 'microsoft-edge-dev', 'SingletonCookie'));
  put(path.join(H, '.config', 'BraveSoftware', 'Brave-Browser', 'SingletonSocket')); gone.push(path.join(H, '.config', 'BraveSoftware', 'Brave-Browser', 'SingletonSocket'));
  put(path.join(OUT, 'viv', 'SingletonLock')); kept.push(path.join(OUT, 'viv', 'SingletonLock'));
  link(path.join(OUT, 'viv'), path.join(H, '.config', 'vivaldi'));   // a desktop folder that is a LINK out
  put(path.join(OUT, 'target')); kept.push(path.join(OUT, 'target'));
  link(path.join(OUT, 'target'), path.join(H, '.config', 'google-chrome', 'SingletonLock')); gone.push(path.join(H, '.config', 'google-chrome', 'SingletonLock'));   // the LINK goes, its target stays
  put(path.join(H, 'notes', 'SingletonLock')); kept.push(path.join(H, 'notes', 'SingletonLock'));   // a person's own folder
  return { home: H, data: D, gone, kept };
}
{
  const P = plant('real'), r = runBlock(ENTRY, P.home, P.data);
  ok(r.status === 0 && r.stderr === '', 'the block runs clean under set -euo pipefail', r);
  ok(P.gone.every((p) => !there(p)), `the three lock names gone from every profile of the product's roots (${P.gone.length})`, P.gone.filter(there));
  ok(P.kept.every(there), `everything else kept (${P.kept.length}): a profile's own files, a lock one folder down, a name that only begins alike, a folder outside the prefix, a person's own folder, what a LINK leads to`, P.kept.filter((p) => !there(p)));
  const E = path.join(S, 'empty', 'home'); fs.mkdirSync(E, { recursive: true });
  const e = runBlock(ENTRY, E, path.join(E, 'vibespace', 'data'));
  ok(e.status === 0 && e.stderr === '', 'every root absent: no error, nothing said', e);
  // a link ON THE WAY (not the last name): ~/.config/BraveSoftware and the data folder's browser-profiles lead out
  const way = (tag) => {
    const H = path.join(S, tag, 'home'), OUT = path.join(S, tag, 'outside'), D = path.join(H, 'vibespace', 'data');
    put(path.join(OUT, 'brave', 'Brave-Browser', 'SingletonLock')); link(path.join(OUT, 'brave'), path.join(H, '.config', 'BraveSoftware'));
    put(path.join(OUT, 'bp', 'bk-9', 'SingletonLock')); link(path.join(OUT, 'bp'), path.join(D, 'browser-profiles'));
    return { home: H, data: D, outs: [path.join(OUT, 'brave', 'Brave-Browser', 'SingletonLock'), path.join(OUT, 'bp', 'bk-9', 'SingletonLock')] };
  };
  const W = way('way'), w = runBlock(ENTRY, W.home, W.data);
  ok(w.status === 0 && W.outs.every(there), 'a link ON THE WAY (a linked ~/.config/BraveSoftware; a linked browser-profiles root) is not followed: what it leads to keeps its locks', { w, kept: W.outs.map(there) });
  const Lk = way('nolink'), red = anchored(ENTRY, '  [ "$(cd -P -- "$d" 2>/dev/null && pwd -P)" = "$d" ] || return 0\n', '', 'the physical-path check dropped');
  const rr = runBlock(red, Lk.home, Lk.data);
  ok(rr.status === 0 && Lk.outs.every((p) => !there(p)), 'RED: without the physical-path check both links on the way are followed — the locks in the folders they lead to are removed (the law above bites)', Lk.outs.map(there));
  const Wd = plant('wide'), wide = anchored(ENTRY, `for f in ${NAMES.join(' ')}; do`, 'for f in SingletonLock SingletonSocket SingletonCookie Preferences; do', 'a fourth name');
  runBlock(wide, Wd.home, Wd.data);
  ok(!there(path.join(Wd.data, 'browser-profiles', 'bk-1', 'Preferences')), 'RED: a fourth name in the list removes a profile\'s own file (the law above bites)');
}
report();
