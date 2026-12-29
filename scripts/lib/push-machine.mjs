// scripts/lib/push-machine.mjs — A PAIRED MACHINE AND THE HUB'S MOUNTS ON IT, for the suites of src/push-place.js (test-push-place, test-push-place-acts; lane bl-storage, 主开发 r18809 B).
// The machine is this one, seen through a folder of its own as its home; its mount program, its unmount and its pause are stand-ins. (A suite's first own import stays ./scratch.mjs.)
import { scratchDir } from '../scratch.mjs';
import { untilFact } from './disk-answers.mjs';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), ROOT = fs.realpathSync(scratchDir('push-place'));
export const PP = require(path.join(REPO, 'src/push-place.js')), MW = require(path.join(REPO, 'src/mount-error-words.js')), { MachineMounts } = require(path.join(REPO, 'src/machine-mounts.js'));
/** the hub's own door for these mounts: the real /dav, each pass in its own folder */
const app = require('express')();
require(path.join(REPO, 'src/webdav.js')).registerWebdav(app, { tokens: { resolve: (raw) => all.map((x) => x.tokens.resolve(raw)).find(Boolean) || null, over: (id, root) => { const x = all.find((y) => y.passes.has(id)); return x && x.tokens.over ? x.tokens.over(id, root) : null; } } });
require(path.join(REPO, 'src/server/push-mount-door.js')).setApp(app);
/** every line the hub said, for the leg that looks for a pass in them */
export const heard = [];
const said = { log: console.log, warn: console.warn }; export const quiet = async (fn) => { console.log = console.warn = (...a) => { heard.push(a.map(String).join(' ')); }; try { return await fn(); } finally { Object.assign(console, said); } };
/** every machine made; ends() takes their mounts down and waits for their programs */
const all = [];
// ── the machine ──
export const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN);
export const tool = (dir, name, text) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), `#!/bin/sh\n${text}\n`, { mode: 0o755 }); };
for (const n of ['fusermount', 'fusermount3']) tool(BIN, n, '[ "$1" = -u ] && [ -e "$2/.mounted" ] && [ ! -e "$2.busy" ] && rm -f "$2/.mounted"');
tool(BIN, 'umount', '[ -e "$1/.mounted" ] && [ ! -e "$1.busy" ] && rm -f "$1/.mounted"'); tool(BIN, 'sleep', 'exec /bin/sleep 0.05'); tool(BIN, 'mount', 'if [ "$(uname -s)" = Darwin ]; then echo "/dev/disk1 on / (apfs, local)"; k="(nfs, nodev)"; else echo "/dev/root on / type ext4 (rw)"; k="type fuse (rw)"; fi; for d in "$HOME"/vibespace-remote/*; do [ -e "$d/.mounted" ] && { s=; IFS= read -r s < "$d/.mounted"; printf "%s\\n" "$s on $d $k"; }; done; exit 0');   // (what stands there says whose it is; the table of a Mac has another form; asked some hundred times, so it starts one program and no more)
/** the shells that are here, each by its words */
export const SHELLS = [['sh'], ['dash'], ['bash'], ['busybox', 'sh'], ['zsh', '--emulate', 'sh']].filter(([c, ...a]) => { const r = spawnSync(c, [...a, '-c', 'echo up'], { encoding: 'utf8' }); return r.status === 0 && r.stdout === 'up\n'; });
/** What stands before a script under one of them, '' for a shell that asks the PATH. A busybox may be built to run its own mount, ps and sleep before any on the PATH (Debian's and Ubuntu's are; 2026-12-29: a machine without
 *  busybox had read these legs green): it never asks a stand-in there, but looks for a function first, so it is given each stand-in as one. `dirs`: where they lie, the first wins */
const own = new Map();
export const standIns = (sh, dirs) => {
  const k = sh.join(' '), names = ['mount', 'ps', 'uname', 'sleep 0'];
  if (!own.has(k)) { const d = path.join(ROOT, 'asks-the-path'); for (const n of names) tool(d, n.split(' ')[0], 'echo asked'); const r = spawnSync(sh[0], [...sh.slice(1), '-c', names.join('; ')], { encoding: 'utf8', env: { HOME: ROOT, PATH: `${d}:${process.env.PATH}` } }); own.set(k, r.stdout !== 'asked\n'.repeat(names.length)); }
  if (!own.get(k)) return '';
  const at = new Map(); for (const d of dirs) if (fs.existsSync(d)) for (const n of fs.readdirSync(d)) if (!at.has(n) && fs.statSync(path.join(d, n)).mode & 0o100) at.set(n, path.join(d, n));
  return [...at].map(([n, f]) => `${n}() { '${f}' "$@"; }; `).join('');
};
// the tunnel's own check, and the question whether an address still leads to this hub: it is asked with the pass on the input
tool(BIN, 'curl', 'printf "%s\\n" "$*" >> "$HOME/curls"; case "$*" in *PROPFIND*) cat >> "$HOME/asked-with"; cat "$HOME/leads" 2>/dev/null ;; esac; [ ! -e "$HOME/no-tunnel" ]');
// its mount program: a cache folder named after its settings, what waits in that folder uploaded at the start, and a process that lives as long as the mount (`dies`: it ends and its mount stays in the table).
// Over a point that is taken it does as the real one did (主开发 r19271): its first process ends WELL and at once; the second one makes its cache folder a moment later, gives up, and only its log says why. A
// read-only mount has no cache folder (`--vfs-cache-mode off`), and over a Mac's nfs the table names no mark. The command line of what runs is the real one's: the remote, the point, a switch. (The mark is made without
// the kind of server that is named: what that changes, test-push-place-real holds)
const PROGRAM = `case "$1" in
  version) echo 'rclone v0.0.0-stand-in'; exit 0 ;;
  help) [ -e "$HOME/old-program" ] || echo '      --webdav-bearer-token-command SpaceSepList   Command to run to get a bearer token'; exit 0 ;;
  serve) while [ -e "$3/.mounted" ] && [ ! -e "$HOME/dies" ]; do /bin/sleep 0.05; done; exit 0 ;;
  gives-up) /bin/sleep 0.4; [ -z "$6" ] || mkdir -p "$5/vfs/$6" "$5/vfsMeta/$6"; echo 'directory already mounted (stand-in)' >> "$7"; exit 0 ;;
  mount|nfsmount) [ "$2" = --help ] && exit 0 ;;
  *) exit 2 ;;
esac
sub=$1; mp=$3; printf '%s\\n' "$*" >> "$HOME/argv"; cache="$HOME/.cache/rclone"; log=/dev/null; while [ $# -gt 0 ]; do [ "$1" = --cache-dir ] && cache=$2; [ "$1" = --log-file ] && log=$2; [ "$1" = --vfs-cache-mode ] && how=$2; shift; done
[ -e "$HOME/fails" ] && { echo 'no such luck (stand-in)' >&2; exit 1; }; [ -e "$HOME/mute" ] && exit 1
name="vsdav{$(printf '%s|%s|%s' "$RCLONE_CONFIG_VSDAV_URL" "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN" "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND" | cksum | cut -c1-5)}"
if [ -n "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND" ]; then set -f; $RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND; set +f; else printf '%s\\n' "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN"; fi >> "$HOME/passes"
made=$name; [ "$how" = off ] && made=; [ -e "$mp/.mounted" ] && { "$0" gives-up vsdav: "$mp" --cache-dir "$cache" "$made" "$log" </dev/null >/dev/null 2>&1 & exit 0; }; mkdir -p "$mp"; [ -z "$made" ] || mkdir -p "$cache/vfs/$name" "$cache/vfsMeta/$name"; printf '%s\\n' "$cache/vfsMeta/$name" >> "$HOME/folders"
for f in "$cache/vfsMeta/$name"/*; do [ -f "$f" ] && grep -q '"Dirty": true' "$f" && { basename "$f" >> "$HOME/uploaded"; printf '{\\n\\t"Dirty": false\\n}\\n' > "$f"; }; done
[ "$sub" = nfsmount ] && name=localhost; echo "$name:" > "$mp/.mounted"; printf '%s\\n' "$mp" >> "$HOME/mounted"; "$0" serve vsdav: "$mp" --cache-dir "$cache" </dev/null >/dev/null 2>&1 &
[ ! -e "$HOME/leaves" ] || { echo 'gave up, and left what it began (stand-in)' >&2; exit 1; }
exit 0`;
const runsOver = (cache) => spawnSync('ps', ['ax', '-o', 'args='], { encoding: 'utf8' }).stdout.includes(`--cache-dir ${cache}`);
let machines = 0;
/** a paired machine and the hub's push mounts on it. `m.words`: every word the hub handed it; `m.taken`: ports that another program holds there; `m.breaks`:
 *  the script at which its link is lost; `m.blinks`: the same, and the link is back at once; `m.denies`: its list lets a person's press through and nothing that the hub asks by itself. `C`: another copy of the hub's class */
export const machine = ({ old = false, dir = 'home-', transport = 'dial', C = MachineMounts } = {}) => {
  const home = path.join(ROOT, `${dir}${++machines}`), words = [], m = { home, words, taken: new Set(), online: true, during: null, hold: null, denies: false, says: null, breaks: null, blinks: null, tunnel: true, pub: null, casts: [], roots: new Map(), doors: new Map(), minted: [] }; tool(path.join(home, '.vibespace', 'bin'), 'rclone', PROGRAM); if (old) fs.writeFileSync(path.join(home, 'old-program'), '');
  all.push(m); const env = { HOME: home, PATH: `${home}/tools:${BIN}:${process.env.PATH}` }; let port = 50000;
  const run = (cmd, args, { stdin = '' } = {}) => new Promise((res) => {
    const c = spawn(cmd, args, { env, stdio: ['pipe', 'pipe', 'pipe'] }), out = { stdout: '', stderr: '' };
    for (const k of ['stdout', 'stderr']) c[k].on('data', (d) => { out[k] += d; }); c.on('error', () => res({ code: 127, ...out })); c.on('close', (code) => res({ code, ...out })); c.stdin.on('error', () => { }); c.stdin.end(stdin); });
  const dm = { runCmd: async (cmd, args, o) => { if (m.denies && /^system:/.test(String(o && o.by))) throw Object.assign(new Error('its list lets no act of the hub\'s own through (stand-in)'), { code: 'ask_standing' }); words.push(...[cmd, ...args].map(String)); m.during?.(args); if (m.breaks?.(args)) { m.online = false; m.breaks = null; throw new Error('its link was lost (stand-in)'); } if (m.blinks?.(args)) { m.blinks = null; throw new Error('its link was lost for a moment (stand-in)'); } if (m.hold) await m.hold(args); const says = m.says?.(args); return says ? { code: 0, stdout: says, stderr: '' } : run(cmd, args, o); },
  reverseForward: async ({ port: want, connectLocal }) => { if (!m.tunnel) throw new Error('no tunnel just now (stand-in)'); if (m.taken.has(want)) throw new Error(`listen EADDRINUSE: address already in use 127.0.0.1:${want}`); const at = want || ++port; m.doors.set(at, connectLocal); return { port: at }; }, reverseUnforward: async (p) => { m.doors.delete(p); } };
  const live = new Map(), id0 = machines, dataDir = fs.mkdtempSync(path.join(ROOT, 'hub-')); let minted = 0; m.passes = live;
  m.tokens = { resolve: (raw) => { const [id] = [...live].find(([, r]) => r === raw) || []; return id ? { id, root: m.roots.get(id), mode: 'rw' } : null; }, readRoot: async (p) => ({ real: fs.realpathSync(p) }), mint: ({ root: typed, real: root = typed }) => { const id = `t${id0}-${++minted}`, raw = `vsmt_made-up-${id0}-${minted}`; live.set(id, raw); m.roots.set(id, root); m.minted.push(raw); return { raw, rec: { id } }; }, revoke: (id) => live.delete(id), list: () => [] };
  /** a hub over that data folder: the first, or the next one after its restart */
  m.hub = () => { const mm = m.mm = new C({ dataDir, localPort: () => 1, publicUrl: () => m.pub, rcloneBin: () => 'none', broadcast: (c) => { m.casts.push(c); }, log: (l) => { heard.push(String(l)); },
    hosts: { get: (id) => ({ id, name: 'made-up.example', transport, deviceId: 'd1' }), dialOnline: () => m.online, dataPlaneOn: () => true, deviceBounded: async () => { if (!m.online) throw new Error('not dialed in'); return dm; } },
    mountTokens: m.tokens }); clearInterval(mm._sweep); return mm; };
  /** no device agent there: the hub reaches it over ssh alone (stood in for by the same shell) */
  m.overSsh = () => { mm.hosts.deviceBounded = async () => { throw new Error('no device agent there (stand-in)'); }; mm._run = (id, cmd, args, { input = '' } = {}) => run(cmd, args, { stdin: input }); };
  let mm = m.hub(); m.restart = () => { clearInterval(mm._sweep); mm = m.hub(); return mm; };
  /** a request through the tunnel of that mount, as its program there would send it → { status, text } */
  m.knock = (method, name, { pass = m.passes.get(m.rec().tokenId), body = '', port: at = m.rec().tunnelPort, headers = {} } = {}) => new Promise((res, no) => {
    const q = http.request({ createConnection: () => m.doors.get(at)(), method, path: `/dav/${encodeURIComponent(name)}`, headers: { Authorization: `Bearer ${pass}`, 'Content-Length': Buffer.byteLength(body), ...headers } }, (r) => { let text = ''; r.on('data', (d) => { text += d; }); r.on('end', () => res({ status: r.statusCode, text })); });
    q.on('error', no); q.end(body); });
  m.push = (o = {}) => quiet(() => mm.mountPush('h1', { folder: path.join(ROOT, 'shared'), mode: 'rw', ...o })); m.again = (id) => quiet(() => mm.remount(id)).catch((e) => ({ refused: e.code, words: e.message, params: e.params })); m.end = (id) => quiet(() => mm.unmount(id));
  m.up = (r = m.rec()) => fs.existsSync(path.join(r.mountpoint, '.mounted')); m.has = (p) => fs.existsSync(path.join(home, p)); m.rec = () => mm._state.mounts[0]; m.lines = (f) => { try { return fs.readFileSync(path.join(home, f), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
  /** a file saved into the mount that is not uploaded yet: a record in the folder that the program opened last */
  m.saves = (name) => { const d = m.lines('folders').at(-1); fs.writeFileSync(path.join(d, name), '{\n\t"Dirty": true\n}\n'); return d; };
  /** the hub's own minute; and its row for that mount */
  m.sweep = () => quiet(() => mm._healthSweep()); m.row = () => mm.list()[0];
  m.restarts = () => fs.rmSync(path.join(m.rec().mountpoint, '.mounted'), { force: true }); m.idle = (r = m.rec()) => untilFact(() => !runsOver(`${r.place}/cache`), 'the end of its program');
  /** another VibeSpace mounts a folder of its own at that point of the machine, read-only (`sub`: by which of the program's words) */
  m.another = (mp, sub = 'mount') => spawnSync(path.join(home, '.vibespace', 'bin', 'rclone'), [sub, 'vsdav:', mp, '--daemon', '--vfs-cache-mode', 'off', '--cache-dir', path.join(home, 'another/cache')], { env: { ...env, RCLONE_CONFIG_VSDAV_URL: 'http://another.example/dav', RCLONE_CONFIG_VSDAV_BEARER_TOKEN: 'its own' }, stdio: 'ignore' }).status;
  /** its program ends there by itself, and its mount stays in that machine's table */
  m.dies = async (r = m.rec()) => { fs.writeFileSync(path.join(home, 'dies'), ''); await m.idle(r); fs.rmSync(path.join(home, 'dies')); };
  return m;
};
for (const f of ['shared', 'second', 'third']) fs.mkdirSync(path.join(ROOT, f));
export const ends = async () => {
  for (const x of all) for (const at of [...x.mm._state.mounts.map((r) => r.mountpoint), ...x.lines('mounted')]) fs.rmSync(path.join(at, '.mounted'), { force: true });   // (one whose record went without it too)
  await untilFact(() => !runsOver(ROOT), 'the end of this suite\'s stand-ins');
};
