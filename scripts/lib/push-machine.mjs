// scripts/lib/push-machine.mjs — A PAIRED MACHINE AND THE HUB'S MOUNTS ON IT, for the suites of src/push-place.js (test-push-place, test-push-place-acts; lane bl-storage, 主开发 r18809 B).
// The machine is this one, seen through a folder of its own as its home; its mount program, its unmount and its pause are stand-ins. (A suite's first own import stays ./scratch.mjs.)
import { scratchDir } from '../scratch.mjs';
import { untilFact } from './disk-answers.mjs';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), ROOT = scratchDir('push-place');
export const PP = require(path.join(REPO, 'src/push-place.js')), MW = require(path.join(REPO, 'src/mount-error-words.js')), { MachineMounts } = require(path.join(REPO, 'src/machine-mounts.js'));
require(path.join(REPO, 'src/server/push-mount-door.js')).setApp((req, res) => res.end());
const said = { log: console.log, warn: console.warn }; export const quiet = async (fn) => { console.log = console.warn = () => { }; try { return await fn(); } finally { Object.assign(console, said); } };
/** every machine made; ends() takes their mounts down and waits for their programs */
const all = [];
// ── the machine ──
export const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN);
export const tool = (dir, name, text) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), `#!/bin/sh\n${text}\n`, { mode: 0o755 }); };
for (const n of ['fusermount', 'fusermount3']) tool(BIN, n, '[ "$1" = -u ] && [ -e "$2/.mounted" ] && [ ! -e "$2.busy" ] && rm -f "$2/.mounted"');
tool(BIN, 'umount', '[ -e "$1/.mounted" ] && [ ! -e "$1.busy" ] && rm -f "$1/.mounted"'); tool(BIN, 'sleep', 'exec /bin/sleep 0.05'); tool(BIN, 'mount', 'exit 0');
// its mount program: a cache folder named after its settings, what waits in that folder uploaded at the start, and a process that lives as long as the mount
const PROGRAM = `case "$1" in
  version) echo 'rclone v0.0.0-stand-in'; exit 0 ;;
  help) [ -e "$HOME/old-program" ] || echo '      --webdav-bearer-token-command SpaceSepList   Command to run to get a bearer token'; exit 0 ;;
  serve) while [ -e "$2/.mounted" ]; do /bin/sleep 0.05; done; exit 0 ;;
  mount|nfsmount) [ "$2" = --help ] && exit 0 ;;
  *) exit 2 ;;
esac
mp=$3; printf '%s\\n' "$*" >> "$HOME/argv"; cache="$HOME/.cache/rclone"; while [ $# -gt 0 ]; do [ "$1" = --cache-dir ] && cache=$2; shift; done
[ -e "$HOME/fails" ] && { echo 'no such luck (stand-in)' >&2; exit 1; }
name="vsdav{$(printf '%s|%s|%s' "$RCLONE_CONFIG_VSDAV_URL" "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN" "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND" | cksum | cut -c1-5)}"
if [ -n "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND" ]; then set -f; $RCLONE_CONFIG_VSDAV_BEARER_TOKEN_COMMAND; set +f; else printf '%s\\n' "$RCLONE_CONFIG_VSDAV_BEARER_TOKEN"; fi >> "$HOME/passes"
mkdir -p "$cache/vfs/$name" "$cache/vfsMeta/$name" "$mp"; printf '%s\\n' "$cache/vfsMeta/$name" >> "$HOME/folders"
for f in "$cache/vfsMeta/$name"/*; do [ -f "$f" ] && grep -q '"Dirty": true' "$f" && { basename "$f" >> "$HOME/uploaded"; printf '{\\n\\t"Dirty": false\\n}\\n' > "$f"; }; done
: > "$mp/.mounted"; "$0" serve "$mp" --cache-dir "$cache" </dev/null >/dev/null 2>&1 &
[ ! -e "$HOME/leaves" ] || { echo 'gave up, and left what it began (stand-in)' >&2; exit 1; }
exit 0`;
let machines = 0;
/** a paired machine and the hub's push mounts on it. `m.words`: every word the hub handed it; `m.taken`: ports that another program holds there */
export const machine = ({ old = false, dir = 'home-', transport = 'dial' } = {}) => {
  const home = path.join(ROOT, `${dir}${++machines}`), words = [], m = { home, words, taken: new Set(), online: true, during: null, hold: null, says: null, tunnel: true, pub: null, casts: [] }; tool(path.join(home, '.vibespace', 'bin'), 'rclone', PROGRAM); if (old) fs.writeFileSync(path.join(home, 'old-program'), '');
  all.push(m); const env = { HOME: home, PATH: `${home}/tools:${BIN}:${process.env.PATH}` }; let port = 50000;
  const run = (cmd, args, { stdin = '' } = {}) => new Promise((res) => {
    const c = spawn(cmd, args, { env, stdio: ['pipe', 'pipe', 'pipe'] }), out = { stdout: '', stderr: '' };
    for (const k of ['stdout', 'stderr']) c[k].on('data', (d) => { out[k] += d; }); c.on('error', () => res({ code: 127, ...out })); c.on('close', (code) => res({ code, ...out })); c.stdin.on('error', () => { }); c.stdin.end(stdin); });
  const dm = { runCmd: async (cmd, args, o) => { words.push(...[cmd, ...args].map(String)); m.during?.(args); if (m.hold) await m.hold(args); const says = m.says?.(args); return says ? { code: 0, stdout: says, stderr: '' } : run(cmd, args, o); },
  reverseForward: async ({ port: want }) => { if (!m.tunnel) throw new Error('no tunnel just now (stand-in)'); if (m.taken.has(want)) throw new Error(`listen EADDRINUSE: address already in use 127.0.0.1:${want}`); return { port: want || ++port }; }, reverseUnforward: async () => { } };
  const live = new Map(); let minted = 0; m.passes = live;
  const mm = m.mm = new MachineMounts({ dataDir: fs.mkdtempSync(path.join(ROOT, 'hub-')), localPort: () => 1, publicUrl: () => m.pub, rcloneBin: () => 'none', broadcast: (c) => { m.casts.push(c); }, log: () => { },
    hosts: { get: (id) => ({ id, name: 'made-up.example', transport, deviceId: 'd1' }), dialOnline: () => m.online, dataPlaneOn: () => true, deviceBounded: async () => { if (!m.online) throw new Error('not dialed in'); return dm; } },
    mountTokens: { readRoot: async (p) => ({ real: p }), mint: () => { const id = `t${++minted}`, raw = `vsmt_made-up-${machines}-${minted}`; live.set(id, raw); return { raw, rec: { id } }; }, revoke: (id) => live.delete(id), list: () => [] } }); clearInterval(mm._sweep);
  m.push = (o = {}) => quiet(() => mm.mountPush('h1', { folder: path.join(ROOT, 'shared'), mode: 'rw', ...o })); m.again = (id) => quiet(() => mm.remount(id)).catch((e) => ({ refused: e.code, words: e.message, params: e.params })); m.end = (id) => quiet(() => mm.unmount(id));
  m.up = (r = m.rec()) => fs.existsSync(path.join(r.mountpoint, '.mounted')); m.has = (p) => fs.existsSync(path.join(home, p)); m.rec = () => mm._state.mounts[0]; m.lines = (f) => { try { return fs.readFileSync(path.join(home, f), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
  /** a file saved into the mount that is not uploaded yet: a record in the folder that the program opened last */
  m.saves = (name) => { const d = m.lines('folders').at(-1); fs.writeFileSync(path.join(d, name), '{\n\t"Dirty": true\n}\n'); return d; };
  m.restarts = () => fs.rmSync(path.join(m.rec().mountpoint, '.mounted'), { force: true });
  return m;
};
for (const f of ['shared', 'second', 'third']) fs.mkdirSync(path.join(ROOT, f));
export const ends = async () => {
  for (const x of all) for (const r of x.mm._state.mounts) fs.rmSync(path.join(r.mountpoint, '.mounted'), { force: true });
  await untilFact(() => !spawnSync('ps', ['ax', '-o', 'args='], { encoding: 'utf8' }).stdout.includes(`--cache-dir ${ROOT}`), 'the end of this suite\'s stand-ins');
};
