// live-roads-world.mjs — THE ONE RIG of the suites of the roads into the live set (src/server/boot-restore.js roadOf / openRoads / onRoadClosed / whenRoadsKnown; the ten-second rule of a fast row, row B-7c5e, lane bl-fleet): test-live-set-roads and test-live-set-readopt import it, moved word for word.
// A restore's folders, the pool links and the window leases of its conversations, the hosts' stand-in with each paired machine's own answer, and a changed copy of the restore: everything over scratch folders of its own. NOT a test-*.mjs on purpose: the tier census would demand a tier.
import { scratch } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
export const require = createRequire(import.meta.url);
export const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIR = scratch('live-roads');
export const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
export const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
export const WTE = require(path.join(REPO, 'src/server/window-targets-engine.js'));
export const within = (p, ms) => { let t = null; const bound = new Promise((r) => { t = setTimeout(() => r('late'), ms); }); return Promise.race([p, bound]).finally(() => clearTimeout(t)); };
// a red control's product edit, its anchor judged BY NAME (B-0d3e): any count but one ('all': none) is a red row naming the anchor and the file
export function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), n = t.split(String(from)).length - 1;
  if (mode === 'all' ? n === 0 : n !== 1) throw new Error(`ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, ${mode === 'all' ? 'at least one' : 'one'} meant: the copy is not the control it says`);
  return mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
export const quietly = async (fn) => { const l0 = console.log, w0 = console.warn; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = l0; console.warn = w0; } };

// ── a restore's folders: two local survivors, one paired machine's conversation kept as `.json.orphan`; its fuser held by the scene's own hand ──
export const ORPHAN = { sock: 'cw-9-1793300009000', id: 'sess-9-1793300009000', key: 'bk-0000abcd', pays: 'sub-0000abcd' }, GONE = 'sess-77-1793300077000';
export function sceneOf(tag) {
  const d = path.join(DIR, tag), bin = path.join(d, 'bin'), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  for (const x of [bin, SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
  fs.writeFileSync(path.join(bin, 'fuser'), `#!/bin/sh\nn=0; while [ ! -e "${path.join(d, 'go')}" ] && [ $n -lt 250 ]; do n=$((n+1)); sleep 0.02; done\necho 4242\nexit 0\n`, { mode: 0o755 });   // THE HELD PASS: each ask answers once the scene lets it (`go`; by itself after five seconds)
  fs.writeFileSync(path.join(bin, 'pgrep'), '#!/bin/sh\necho 4242\nexit 0\n', { mode: 0o755 });
  const ids = [1, 2].map((n) => {
    const sock = `cw-${n}-${1793300000000 + n}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ webuiSessionId: id, createdAt: 1793300000000, cwd: d, backend: 'shell', mode: 'terminal', name: `${tag}-${n}` }));
    fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid: 4242, childPid: 4243 })); fs.writeFileSync(path.join(BUF, id + '.buf'), '$ ');
    return id;
  });
  fs.writeFileSync(path.join(META, ORPHAN.sock + '.json.orphan'), JSON.stringify({ webuiSessionId: ORPHAN.id, host: 'h-paired', keeperSid: 'k9', mode: 'chat', backend: 'claude', name: 'on the paired machine', browserKey: ORPHAN.key, accountId: ORPHAN.pays, orphanedAt: 1793300009500 }));
  const active = new Map();
  const api = BR.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
    readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(path.join(META, s + '.json'), 'utf8')); } catch { return {}; } }, writeSessionMeta: (s, m) => fs.writeFileSync(path.join(META, s + '.json'), JSON.stringify(m)), deleteSessionMeta: () => { },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { }, refreshWebuiPids: () => { } });
  return { d, bin, api, active, ids, go: () => fs.writeFileSync(path.join(d, 'go'), ''), all: [...ids, ORPHAN.id, GONE] };
}
// ── the per-session pool links of every conversation of a scene (a member, a pool, one link each) ──
export function linksOf(d, ids) {
  const am = new AccountManager({ dataDir: path.join(d, 'accounts') });
  const login = (id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'x', refreshToken: 'r', expiresAt: Date.now() + 36e5, subscriptionType: 'max' } }), { mode: 0o600 });
  const A = am.createSubscription({ name: 'Acct A' }).id; login(A);
  const P = am.createPool({ name: 'Pool' }).id;
  for (const id of ids) am.ensureSessionPoolLink(P, id, A);
  return { am, P, left: () => am.sessionPoolLinks(P).map((l) => l.sessKey).filter(Boolean).sort() };
}
// ── the window leases of a scene's conversations: a first life where each holds one window, then the boot under test ──
export const mkRec = (id) => ({ id, label: `App ${id}`, exec: 'x', state: 'ready', display: ':77', pids: { app: 4242, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1 });
export function windowsOf(dir, sessions, roadOf) {
  WTE.landedIn(dir);
  const records = new Map(['w-1', 'w-2', 'w-3'].map((h) => [h, mkRec(h)]));
  const keeper = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: (rec) => Object.values(rec.pids).filter(Boolean), x11EnvFor: () => null,
    launch: async () => null, stop: async () => ({ ok: true }), relaunch: async () => null, takeoverViewer: (id, v) => ({ ok: true, viewers: [v] }), registry: () => [] };
  return WTE.create({ keeper, dataDir: dir, env: () => ({}), activeSessions: sessions, ...(roadOf ? { roadOf } : {}), bins: { xdotool: null, gdbus: null }, procExe: () => null, log: { warn() { }, log() { } }, broadcast: () => { } });
}
export function leasesOf(d, holders) {   // holders: [id, …] — each holds its own window ('w-1', 'w-2', …)
  const dir = path.join(d, 'windows'); fs.mkdirSync(dir, { recursive: true });
  const sessions = new Map(holders.map((id, i) => [id, { agentToken: 'vsst_' + i, claudeSessionId: id, backendSessionId: id, backend: 'claude', name: 'agent ' + i, mode: 'chat' }]));
  const e = windowsOf(dir, sessions, null); e.boot();
  holders.forEach((id, i) => { e.grantReach('w-' + (i + 1), { kind: 'session', id, name: 'agent ' + i }); e.attach('w-' + (i + 1), e.factsForToken('vsst_' + i)); });
  e.shutdown();
  return dir;
}
export const bootOf = (dir, sessions, roadOf) => { const e = windowsOf(dir, sessions, roadOf); let r = null; try { r = e.boot(); } finally { e.shutdown(); } return { dropped: r ? r.dropped : -1, kept: r ? r.leases : -1 }; };

// ── 主开发 r11153 (the follow): THE LAW IT COMPLETES — A ROAD IS OPEN ONLY WHILE SOMETHING OF THIS HUB CAN STILL BRING THE CONVERSATION
// BACK, AND «NOT JUDGED YET» IS NEVER «NOT JUDGED FOR GOOD» ──
export const M = mutantCopies('live-roads', REPO);
export const BRSRC = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
export const brCopy = (tag, edits) => { let t = BRSRC; for (const [a, b, mode] of edits) t = editAnchor(t, a, b, 'src/server/boot-restore.js', mode); return M.load('src/server/boot-restore.js', t, tag); };
export const FAST = path.join(DIR, 'fast-bin'); fs.mkdirSync(FAST, { recursive: true });
fs.writeFileSync(path.join(FAST, 'fuser'), '#!/bin/sh\necho 4242\nexit 0\n', { mode: 0o755 });   // every survivor answered at once: alive
fs.writeFileSync(path.join(FAST, 'pgrep'), '#!/bin/sh\necho 4242\nexit 0\n', { mode: 0o755 });
// each paired machine's own answer to the re-adoption's probe, by its name (the hosts' stand-in hands `h=<id>` as ssh's first word)
fs.writeFileSync(path.join(FAST, 'ssh'), '#!/bin/sh\ncase "$1" in\n  h=exit3) exit 3;;\n  h=exit4) exit 4;;\n  h=live) echo "PID=4242"; exit 0;;\n  h=slow) n=0; while [ ! -e "$VS_SLOW_GATE" ] && [ $n -lt 240 ]; do n=$((n+1)); sleep 0.05; done; echo "PID=4242"; exit 0;;\n  h=mute) n=0; while [ ! -e "$VS_SLOW_GATE" ] && [ $n -lt 240 ]; do n=$((n+1)); sleep 0.05; done; exit 255;;\n  *) exit 255;;\nesac\n', { mode: 0o755 });
fs.writeFileSync(path.join(FAST, 'dtach-stand-in'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
export const withPath = async (fn) => { const p0 = process.env.PATH; process.env.PATH = FAST + ':' + p0; try { return await fn(); } finally { process.env.PATH = p0; } };
export const HOSTS = { exit3: { id: 'exit3' }, exit4: { id: 'exit4' }, down: { id: 'down' }, live: { id: 'live' }, dial: { id: 'dial', transport: 'dial' } };
// (a machine the list does not hold is THROWN by its code, as src/hosts.js get does: an answer of null hid that the re-adoption ended at such a record)
export const hostsStub = { get: (id) => { if (!HOSTS[id]) throw Object.assign(new Error('host not found'), { code: 'host_not_found' }); return HOSTS[id]; }, sshArgs: (h) => ['h=' + h.id], sshEnv: () => ({ ...process.env }), held: () => false };
export const MARK = { state: 'may-run', pid: 4242, why: 'no-birth', at: 1796200000000 };
export const F2_RED_END_MS = 20000;   // ⑤ RED F2's bound for the copy's early pass to END with the listing held (its own few ms, any load): past it, NOT FORMED by name
/** a restore's folders: `survivors` local ones, the paired machines' records `orphans` ([{ name, n, host, mode, cid, mark }]) */
export function roadsScene(tag, { BRm = BR, survivors = 2, orphans = [], active = null, extra = {} } = {}) {
  const d = path.join(DIR, tag), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  for (const x of [SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
  const ids = [];
  for (let n = 1; n <= survivors; n++) {
    const sock = `cw-${n}-${1793400000000 + n}`, id = 'sess-' + sock.slice(3); ids.push(id);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ webuiSessionId: id, createdAt: 1793400000000, cwd: d, backend: 'shell', mode: 'terminal', name: `${tag}-${n}` }));
    fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid: 4242, childPid: 4243 })); fs.writeFileSync(path.join(BUF, id + '.buf'), '$ ');
  }
  const O = {};
  for (const o of orphans) {
    const sock = `cw-${o.n}-${1793400000000 + o.n}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(META, sock + '.json.orphan'), o.raw != null ? o.raw : JSON.stringify({ webuiSessionId: id, host: o.host, keeperSid: 'k' + o.n, mode: o.mode || 'chat', backend: 'claude', claudeSessionId: o.cid || `c0ffee00-0000-4000-8000-${String(o.n).padStart(12, '0')}`, backendSessionId: o.cid || `c0ffee00-0000-4000-8000-${String(o.n).padStart(12, '0')}`, name: 'paired ' + o.name, browserKey: 'bk-' + o.n, orphanedAt: 1, ...(o.more || {}) }));
    if (o.mark) fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ childExitCode: null, childExitSignal: null, remote: o.mark }));
    O[o.name] = { id, sock };
  }
  const act = active || new Map();
  const api = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: path.join(FAST, 'dtach-stand-in'), NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: act, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
    readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(path.join(META, s + '.json'), 'utf8')); } catch { return {}; } }, writeSessionMeta: (s, m) => fs.writeFileSync(path.join(META, s + '.json'), JSON.stringify(m)), deleteSessionMeta: () => { },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { }, sbNoteServerOp: () => { }, getHosts: () => hostsStub, getDialBridge: () => null, getExitProxy: () => null, note: () => { }, refreshWebuiPids: () => { }, agentEnv: () => ({}), readoptGapMs: 0, ...extra });   // (no pause behind a window brought back: nothing here is about it)
  // …and a window of this hub enters the live set as a create puts it there (src/ws-create.js: that line, then the word of it)
  const enter = (id, s) => { act.set(id, s); BRm.windowStands(s); };
  return { d, META, BUF, SOCK, api, active: act, ids, O, enter };
}
export const restoreOf = (sc, { probe = true } = {}) => withPath(() => quietly(async () => { if (probe) await sc.api.probeSockets(); return sc.api.restoreSessions(); }));
export const nRoads = (sc) => Object.fromEntries(Object.entries(sc.O).map(([k, o]) => [k, sc.api.roadOf(o.id)]));
/** fs.promises.readdir of `dir` HELD until released (a placement: the read that never answers), or refused with `code` */
export const holdReaddir = (dir, { code = null, first = false } = {}) => {   // (first: that read alone; every one behind it is answered)
  const rd0 = fs.promises.readdir; let release = null, asked = false;
  const gate = new Promise((r) => { release = r; });
  fs.promises.readdir = function (p, ...a) { if (String(p) !== dir || (first && asked)) return rd0.call(this, p, ...a); asked = true; if (code) return Promise.reject(Object.assign(new Error(`planted ${code}`), { code })); return gate.then(() => rd0.call(this, p, ...a)); };
  return { release: () => release(), asked: () => asked, restore: () => { fs.promises.readdir = rd0; } };
};
