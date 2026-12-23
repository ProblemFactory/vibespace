#!/usr/bin/env node
// test-folder-server-key — 主开发 r15982 (lane bl-tests-chrome): THE FOLDER A DEVICE SERVES FOR A MOUNT ANSWERS ONLY THE HUB THAT ASKED IT.
//   The device agent serves a pulled folder over WebDAV at a port of its machine's loopback, where every account of that machine and every
//   page in a browser there may knock. Now the hub makes a secret for each serve and the agent answers nobody without it; a request whose
//   Host is no loopback literal is refused on every serve.
//   ① a REAL agent (the built bundle, the hub's own DeviceManager on its socket): with the secret the file is whole; without it, or with
//      any other, ONE answer for every path and method, 401 with an empty body — the path is not judged (a file that is not there answers
//      the same); a request in any other form (an absolute target, a header twice, an upgrade, two at once, a body) reads nothing either, and
//      a refused caller's connection is ended (each 401 says «Connection: close»); RED: a copy that asks nothing though it was given one; a
//      copy whose 401 leaves the connection open
//   ② the Host rule, also WITH the secret and also on a serve that was given none (an older hub: served as before); RED: the rule cut
//   ③ a secret that is not one is refused by the agent, never served open instead; RED: the copy of ① takes any word
//   ④ THE HUB'S ROAD: the real deviceFolderMount with a stand-in mount program that writes down its argv and its environment: the secret
//      stands in one name of the environment and in no word of the argv; a caller of the hub's BRIDGE PORT without it gets the agent's
//      own 401 through it; the hub's own stat passes with it and is told nothing without, and a path that leads out of the folder is «not
//      a file» to it, as before; the refresher of the held files hands it over; what a refused caller still sends reaches no channel; a
//      mount program that was refused is said once in the hub's journal. RED: the same bridge before a copy that asks nothing; copies of
//      the module, one a claim
//   ⑤ AN OLDER AGENT (a copy with none of it, and no such word in its hello): it is sent no secret, it serves as before, the hub's journal
//      says so once by the machine's id, and again when it is older once more; the mount says it to its owner (its row); RED: a hub's client that asks no capability; a module that
//      never forgets what it said. An ask that is held while the link changes: the hello read is that of the link it goes out on, both
//      ways; RED: a client that reads it before the ask
//   ⑥ NOWHERE ELSE: no secret of this run in the hub's log, its act lines, its data folder, the agent's log and records, or the text of a
//      mount that failed with the secret in its program's last words; RED: the text as it was built before; a copy of the agent whose own
//      log line prints it is named by the same search
//   ⑦ THE REAL MOUNT PROGRAM (the box's own row, VS_RCLONE_REAL_ROW=1, the pinned data/bin/rclone; a named skip elsewhere): what it sends
//      — its Host and its Authorization's scheme, MEASURED at a tap before the bridge — and it reads the folder with the environment the
//      hub hands it, and not without the secret, which it says in the words the hub looks for. No mount: `lsf` and `cat` over the same backend
// Every wait is bounded on what happened. The daemons and stand-ins are this suite's own, ended by their identity.
// Run: node scripts/test-folder-server-key.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, endDaemonsAndWait } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { idOf, endIds, PI } from './lib/ends-by-identity.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
let partAt = Date.now(); const part = (name) => { const t = Date.now(); console.log(`  · ${t - partAt} ms`); partAt = t; if (name) console.log(name); };   // the time of the part that ended, then the next one's name
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WAIT_MS = 20000;
const until = async (fn, ms = WAIT_MS, step = 20) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await sleep(step); } };
const T = scratchDir('folder-key');
const kids = [], standIns = [], links = [];
const endAll = () => {
  for (const l of links) { try { l.dm.stop(); } catch { } try { l.sock.destroy(); } catch { } }
  try { endIds(standIns, 'SIGKILL'); } catch { }
  for (const c of kids) if (c.exitCode === null && c.signalCode === null) { try { c.kill('SIGKILL'); } catch { } }
  try { endDaemonsAndWait(T); } catch { }
};
process.on('exit', () => { endAll(); try { fs.rmSync(T, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => process.exit(128 + os.constants.signals[sig]));

// ── the agent as it is built, and its red copies ──
const VERSION = require('../package.json').version;
const bundle = await agentdBundle({ version: VERSION, outfile: path.join(T, 'agentd.js') });
const bsrc = fs.readFileSync(bundle, 'utf8');
const edits = [];   // every edit of every copy stands at exactly one place of the bundle
const copyOf = (name, ...rows) => rows.reduce((src, [from, to]) => {
  const n = src.split(from).length - 1; edits.push(`${name} ${n === 1 ? 'applied' : `NOT APPLIED (${n} places)`}`);
  return n === 1 ? src.replace(from, typeof to === 'function' ? to : () => to) : src;
}, bsrc);
const copies = {
  asksNothing: copyOf('asksNothing', ['if (secret === null) return 0;', 'return 0;'], ['FOLDER_SECRET_RE.test(secret)', 'true']),   // given a secret, it never asks for it (and takes any word as one)
  anyHost: copyOf('anyHost', [/if \(!FOLDER_HOST_RE\.test\([^;]*\)\)\s*return 403;/, ''], [/(?<=writeHead\(no, \{\s*"Content-Length": 0),\s*Connection: "close"(?=\s*\})/, '']),   // …and its 401 leaves the connection open
  older: copyOf('older', [/\bfolderRefusal = function\([\w$]+, [\w$]+\) \{/, 'folderRefusal = function() { return 0;'], [/"folder-secret"\s*,/, '']),   // an agent of a release before this one (the bundler writes the agent's own functions as «name = function(…)»)
  prints: copyOf('prints', [/[\w$]+ === null \? " \(the hub gave it no secret\)" : ""/, (m) => `${m.split(' ')[0]} === null ? "" : ${m.split(' ')[0]}`]),   // its own log line of a serve says the secret
};
ok(edits.length === 7 && edits.every((e) => / applied$/.test(e)), `(the base: the built agent ${VERSION} and ${Object.keys(copies).length} copies of it: ${edits.join(', ')})`);

const HOMEN = path.join(T, 'home'); fs.mkdirSync(HOMEN, { recursive: true });
const install = (name, src) => {
  const root = path.join(T, name), inst = path.join(root, VERSION), state = path.join(root, 'state');
  fs.mkdirSync(inst, { recursive: true }); fs.writeFileSync(path.join(inst, 'agentd.js'), src); fs.symlinkSync(inst, path.join(root, 'current'));
  fs.mkdirSync(state, { recursive: true, mode: 0o700 });
  const token = ['vsht', '_'].join('') + crypto.randomBytes(12).toString('hex');
  fs.writeFileSync(path.join(state, 'token'), token, { mode: 0o600 });
  const c = spawn(process.execPath, [path.join(root, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env, HOME: HOMEN, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_DEVICE_ROOT: root } });
  c.unref(); kids.push(c);
  return { name, root, state, token };
};
const { DeviceManager } = require('../src/agentd/client.js');
const hubLog = [], acts = [], sent = {};
/** the hub's own client on the agent's socket; every control line it sends is kept (what the agent was told) */
const sockOf = async (d) => {
  const at = await until(() => { try { const p = fs.readFileSync(path.join(d.state, 'socket-path'), 'utf8').trim(); return fs.existsSync(p) ? p : null; } catch { return null; } });
  if (!at) throw new Error(`the agent ${d.name} opened no socket in ${WAIT_MS / 1000} s`);
  const sock = net.connect(at); await new Promise((r, j) => { sock.once('connect', r); sock.once('error', j); });
  return sock;
};
const clientOf = (Mgr, name, transport, more = {}) => {
  const dataDir = path.join(T, 'hub', name); fs.mkdirSync(dataDir, { recursive: true });
  return new Mgr({ dataDir, bundlePath: bundle, version: VERSION, log: (...a) => hubLog.push(a.join(' ')), onAct: (l) => acts.push(l), transport: { kind: 'stream', ...transport }, ...more });
};
const linkTo = async (d, Mgr = DeviceManager, name = d.name) => {
  const sock = await sockOf(d), dm = clientOf(Mgr, name, { hostToken: d.token, getStream: () => sock });
  links.push({ dm, sock });
  const conn = await dm.connect(), control = conn.mux.control.bind(conn.mux);
  sent[name] = [];
  conn.mux.control = (m) => { sent[name].push(m); return control(m); };
  return dm;
};
/** a serve whose ask is held on the link to `first`, which then ends; the hub links to `then`, and the ask is allowed → what it was answered, and whether the secret went out */
const heldAsk = async (first, then, Mgr, name) => {
  let at = { d: first, sock: await sockOf(first) }, allow = null; const lines = [], secret = secretNow();
  const dm = clientOf(Mgr, name, { hostToken: () => at.d.token, getStream: () => at.sock }, { actGate: { check: () => new Promise((r) => { allow = () => r({ ok: true }); }) } });
  const row = { dm, sock: at.sock }; links.push(row);
  const one = await dm.connect(), asked = dm.serveFolder(share, { ...BY, secret }).then((r) => r, (e) => ({ err: String(e && e.message) }));
  await until(() => allow); at.sock.destroy(); await until(() => dm._conn !== one);
  at = { d: then, sock: await sockOf(then) }; row.sock = at.sock;
  const two = await dm.connect(), control = two.mux.control.bind(two.mux); two.mux.control = (m) => { lines.push(m); sent[then.name].push(m); return control(m); };
  allow(); const r = await asked, out = lines.filter((m) => m.op === 'serve-folder');
  return { secret, moved: two !== one, sent: out.length, told: out.some((m) => m.secret === secret), fenced: r.fenced, port: r.port > 0, err: r.err };
};
/** the agent's link as the hub's bridge uses it, each channel written down: what it carried, whether the agent ended it, and what was written after that */
const tapped = (dm) => {
  const rows = [];
  return { rows, dev: { serveFolder: (...a) => dm.serveFolder(...a), unserveFolder: (p) => dm.unserveFolder(p), tcpForward: async (p) => {
    const f = await dm.tcpForward(p), row = { wrote: '', over: false, late: '', closed: false }; rows.push(row);
    const face = { onData: null, onClose: null, write: (b) => { const s = b.toString('latin1'); if (row.over) row.late += s; else row.wrote += s; return f.write(b); }, close: () => { row.closed = true; return f.close(); } };
    f.onData = (b) => { if (face.onData) face.onData(b); }; f.onClose = () => { row.over = true; if (face.onClose) face.onClose(); };
    return face;
  } } };
};

const share = path.join(T, 'share'); fs.mkdirSync(path.join(share, 'sub'), { recursive: true });
const CONTENT = 'a file of the shared folder\n';
fs.writeFileSync(path.join(share, 'hello.txt'), CONTENT);
fs.writeFileSync(path.join(share, 'sub', 'nested.txt'), 'nested\n');
fs.writeFileSync(path.join(T, 'beside.txt'), 'a file that nobody shared\n'); fs.symlinkSync(path.join(T, 'beside.txt'), path.join(share, 'leads-out.txt'));
const BY = { by: 'system:test' };
const secretNow = () => crypto.randomBytes(32).toString('base64url');
/** one request, byte for byte, to a port of the agent's loopback through the link; → its status, its head without the date, its body */
const ask = async (dm, port, { p = '/hello.txt', method = 'GET', host = '127.0.0.1:1', auth = null, http10 = false } = {}) => {
  const f = await dm.tcpForward(port); let got = '', closed = false;
  f.onData = (b) => { if (got.length < 65536) got += b.toString('latin1'); };
  f.onClose = () => { closed = true; };
  f.write(Buffer.from(`${method} ${p} HTTP/1.${http10 ? 0 : 1}\r\n${host === null ? '' : `Host: ${host}\r\n`}${auth === null ? '' : `Authorization: ${auth}\r\n`}Connection: close\r\n\r\n`));
  await until(() => closed); try { f.close(); } catch { }
  const at = got.indexOf('\r\n\r\n'), head = at < 0 ? got : got.slice(0, at);
  return { status: Number((/^HTTP\/1\.1 (\d{3}) /.exec(got) || [])[1] || 0), head: head.split('\r\n').filter((l) => !/^date:/i.test(l)).join(' | '), body: at < 0 ? '' : got.slice(at + 4), closed };
};
/** the request's own bytes, nothing added; the AGENT must end the connection (`headOnly`: read up to the first head's end) → what came back */
const raw = async (dm, port, text, headOnly = false) => {
  const f = await dm.tcpForward(port); let got = '', closed = false;
  f.onData = (b) => { if (got.length < 65536) got += b.toString('latin1'); }; f.onClose = () => { closed = true; };
  f.write(Buffer.from(text)); await until(() => closed || (headOnly && got.includes('\r\n\r\n'))); try { f.close(); } catch { }
  const heads = [...got.matchAll(/(?:^|\r\n\r\n)(HTTP\/1\.1 (\d{3}) [\s\S]*?)(?=\r\n\r\n)/g)];
  return { got, closed, statuses: heads.map((m) => Number(m[2])), says: heads.filter((m) => m[2] === '401').map((m) => /\r\nConnection: close(?:\r\n|$)/i.test(m[1])) };
};
/** hello.txt read through the hub's bridge port, as the mount program reads it (the bridge sees a GET) */
const read = (port, auth) => new Promise((resolve) => { const req = http.get({ host: '127.0.0.1', port, path: '/hello.txt', headers: { Authorization: auth }, agent: false, timeout: WAIT_MS }, (res) => { let body = ''; res.on('data', (d) => { body += d; }); res.on('end', () => resolve(body)); res.on('error', () => resolve('cut')); }); req.on('timeout', () => req.destroy()); req.on('error', () => resolve('')); });
/** a PROPFIND from this machine's loopback to the hub's bridge port (what any program here may send) */
const knock = (port, auth = null) => new Promise((resolve) => {
  const req = http.request({ host: '127.0.0.1', port, method: 'PROPFIND', path: '/', headers: { Depth: '1', ...(auth ? { Authorization: auth } : {}) }, agent: false, timeout: WAIT_MS }, (res) => { let body = ''; res.on('data', (d) => { body += d; }); res.on('end', () => resolve({ status: res.statusCode, body })); res.on('error', () => resolve({ status: 0, body: 'cut' })); });
  req.on('timeout', () => req.destroy()); req.on('error', (e) => resolve({ status: 0, body: String(e.code || e) })); req.end();
});

// ── the stand-in mount programs: `mount vsdev: <mount point> …`, as the hub starts the real one ──
const bin = path.join(T, 'bin'); fs.mkdirSync(bin, { recursive: true });
for (const f of ['fusermount3', 'fusermount']) fs.writeFileSync(path.join(bin, f), '#!/bin/sh\nexit 0\n', { mode: 0o755 });   // never the machine's own: nothing is mounted here
const STAYS = path.join(bin, 'stand-in-stays'), DIES = path.join(bin, 'stand-in-dies');
fs.writeFileSync(STAYS, '#!/bin/sh\numask 077\n{ echo "PID $$"; for a in "$@"; do printf \'ARG %s\\n\' "$a"; done; env | while IFS= read -r l; do printf \'ENV %s\\n\' "$l"; done; } > "$3.rec.part"\nmv "$3.rec.part" "$3.rec"\nexec sleep 120\n', { mode: 0o755 });
const REFUSED = path.join(bin, 'stand-in-refused');   // STAYS, after two refusals in its own words, read apart by the hub
fs.writeFileSync(REFUSED, fs.readFileSync(STAYS, 'utf8').replace('umask 077\n', () => 'umask 077\necho "couldn\'t list files: 401 Unauthorized" >&2\nsleep 0.3\necho "couldn\'t list files: 401 Unauthorized" >&2\n'), { mode: 0o755 });
fs.writeFileSync(DIES, '#!/bin/sh\necho "the backend said no to $RCLONE_CONFIG_VSDEV_BEARER_TOKEN, twice $RCLONE_CONFIG_VSDEV_BEARER_TOKEN" >&2\n: > "$3.died"\nexit 3\n', { mode: 0o755 });
// the wait for a mount lists its folder, and a plain folder lists at once: of a program that dies the listing answers after its end alone
const REAL_LS = ['/bin/ls', '/usr/bin/ls'].find((f) => fs.existsSync(f)) || 'ls';
fs.writeFileSync(path.join(bin, 'ls'), `#!/bin/sh\ncase "$1" in */mnt-f*) while [ ! -e "$1.died" ]; do sleep 0.05; done; sleep 0.3;; esac\nexec ${REAL_LS} "$@"\n`, { mode: 0o755 });
const PATH0 = process.env.PATH; process.env.PATH = `${bin}:${PATH0}`;
const recOf = async (mp) => {
  const text = await until(() => { try { return fs.readFileSync(`${mp}.rec`, 'utf8'); } catch { return null; } }) || '';
  const of = (k) => text.split('\n').filter((l) => l.startsWith(`${k} `)).map((l) => l.slice(k.length + 1));
  const id = idOf(Number(of('PID')[0])); if (id) standIns.push(id);
  const env = Object.fromEntries(of('ENV').map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  return { argv: of('ARG'), env, secret: env.RCLONE_CONFIG_VSDEV_BEARER_TOKEN || null };
};
const CL_REL = 'src/agentd/client.js', CL_SRC = fs.readFileSync(path.join(REPO, CL_REL), 'utf8');
const DM_REL = 'src/device-mount.js', DMOUNT = require(path.join(REPO, DM_REL)), DM_SRC = fs.readFileSync(path.join(REPO, DM_REL), 'utf8');
const MUT = mutantCopies('folder-key', REPO);
const mounts = [];
const mount = async (o, mod = DMOUNT) => {
  const rec = recOf(o.mountpoint);   // read beside the start: a mount that fails still leaves its stand-in's identity to be ended
  const h = await mod.deviceFolderMount({ remotePath: share, preCleaned: true, rcloneBin: STAYS, log: (l) => hubLog.push(`${path.basename(o.mountpoint)}: ${l}`), ...o }); mounts.push(h);   // the line behind its mount's id, as MachineMounts._logOf writes it (r15183)
  return { h, rec: await rec };
};

try {
  const dA = install('agent', bsrc), dN = install('asks-nothing', copies.asksNothing), dH = install('any-host', copies.anyHost), dO = install('older', copies.older), dP = install('prints', copies.prints);
  const [A, N, H, O, P] = await Promise.all([dA, dN, dH, dO, dP].map((d) => linkTo(d)));
  const minted = [];
  const S = secretNow(); minted.push(S);
  const serve = async (dm, secret) => dm.serveFolder(share, secret === undefined ? { ...BY } : { ...BY, secret });
  const [fA, fN, fH, fAopen, fHopen] = await Promise.all([serve(A, S), serve(N, S), serve(H, S), serve(A), serve(H)]);

  part('① THE SECRET — a real agent');
  {
    const whole = await ask(A, fA.port, { auth: `Bearer ${S}` }), low = await ask(A, fA.port, { auth: `bearer ${S}` });
    ok(fA.fenced === true && fA.port > 0 && whole.status === 200 && whole.body === CONTENT && low.status === 200, 'with the secret the file is whole (the scheme\'s word in either case)', { fA, whole, low });
    const other = secretNow(), flip = (S[0] === 'A' ? 'B' : 'A') + S.slice(1);
    const bad = [null, `Bearer ${other}`, `Bearer ${flip}`, `Bearer ${S.slice(0, -1)}`, `Bearer ${S}A`, `Bearer ${S} x`, 'Bearer ', S, `Basic ${Buffer.from(`x:${S}`).toString('base64')}`, `Digest ${S}`];
    const asks = [...bad.map((auth) => ({ auth })), ...[{ p: '/not-there.txt' }, { p: '/%zz' }, { p: '/../../etc/hostname' }, { p: '/sub' }, { p: '/', method: 'PROPFIND' }, { method: 'HEAD' }, { method: 'OPTIONS' }, { method: 'PUT' }, { method: 'DELETE' }]];
    const got = await Promise.all(asks.map((a) => ask(A, fA.port, a)));
    const heads = [...new Set(got.map((g) => g.head))];
    ok(got.every((g) => g.status === 401 && g.body === '' && g.closed) && heads.length === 1, `${asks.length} asks without it (none, a wrong one, one changed at its first letter, one cut, one longer, other schemes; a file that is there, one that is not, a bad escape, a folder, other methods): ONE answer, 401 with an empty body`, { heads, off: asks.map((a, i) => ({ ...a, auth: a.auth ? '(one)' : a.auth, status: got[i].status, body: got[i].body.slice(0, 40) })).filter((x) => x.status !== 401 || x.body) });
    const forms = { 'an absolute target': `GET http://127.0.0.1/hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\n\r\n`, 'its Host twice': 'GET /hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\nHost: evil.example\r\n\r\n',
      'a wrong secret, then the right one': `GET /hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\nAuthorization: Bearer ${other}\r\nAuthorization: Bearer ${S}\r\n\r\n`, 'an upgrade': 'GET /hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n',
      'two at once': 'GET /hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\n\r\n'.repeat(2), 'a body announced and begun': `PUT /hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\nContent-Length: 100000000\r\n\r\n${'x'.repeat(100000)}`,
      'a body asked for first': 'PUT /hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\nExpect: 100-continue\r\nContent-Length: 10\r\n\r\n', 'no Host': 'GET /hello.txt HTTP/1.1\r\n\r\n', 'CONNECT': 'CONNECT 127.0.0.1:1 HTTP/1.1\r\nHost: 127.0.0.1:1\r\n\r\n' };
    const names = Object.keys(forms), rg = await Promise.all(names.map((k) => raw(A, fA.port, forms[k])));
    const plain = ['an absolute target', 'its Host twice', 'a wrong secret, then the right one', 'an upgrade', 'two at once'];   // what Node hands to the server as it hands any request
    ok(rg.every((g, i) => g.closed && !g.got.includes(CONTENT.trim()) && !g.got.includes('nested') && g.statuses.every((c) => [100, 400, 401].includes(c)) && (!plain.includes(names[i]) || g.statuses[0] === 401)), `${names.length} requests of other forms without it: nothing of the folder, and the agent ends each connection itself (${names.map((k, i) => `${k} ${rg[i].statuses.join('+') || 'cut'}`).join(', ')})`, names.map((k, i) => [k, rg[i].closed, rg[i].statuses]));
    const open = await raw(H, fH.port, 'GET /hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\n\r\n', true);
    ok(rg.flatMap((g) => g.says).length >= plain.length && rg.every((g) => g.says.every(Boolean)), 'every 401 among them says that its connection ends (never left to the five idle seconds of the server)', names.map((k, i) => [k, rg[i].says]));
    ok(open.statuses[0] === 401 && open.says[0] === false, 'RED: a copy without that word refuses the same request and keeps its connection', { statuses: open.statuses, says: open.says });
    const red = await ask(N, fN.port);
    ok(fN.fenced === true && red.status === 200 && red.body === CONTENT, 'RED: a copy that never asks for the secret it was given hands the file to a request with nothing', red);
  }

  part('② THE HOST RULE — on every serve');
  {
    const foreign = ['evil.example', 'evil.example:80', '127.0.0.1.evil.example', 'localhost.evil.example:1', '127.0.0.1@evil.example', 'x127.0.0.1', '127.0.0.2:1', '0.0.0.0:1', '[::2]:1', '127.0.0.1:x', '2130706433'];
    const own = ['127.0.0.1', ['127.0.0.1', 65535].join(':'), 'localhost:1', 'LocalHost', '[::1]', '[::1]:1'];
    const [f1, f2, o1, o2, none10] = await Promise.all([
      Promise.all(foreign.map((host) => ask(A, fA.port, { host, auth: `Bearer ${S}` }))), Promise.all(foreign.map((host) => ask(A, fAopen.port, { host }))),
      Promise.all(own.map((host) => ask(A, fA.port, { host, auth: `Bearer ${S}` }))), Promise.all(own.map((host) => ask(A, fAopen.port, { host }))), ask(A, fAopen.port, { host: null, http10: true })]);
    ok(f1.every((g) => g.status === 403 && g.body === ''), `${foreign.length} hosts that are no loopback literal are refused, the secret with them: 403, an empty body`, foreign.map((h, i) => `${h} ${f1[i].status}`));
    ok(fAopen.fenced === false && f2.every((g) => g.status === 403 && g.body === '') && none10.status === 403, '…and on a serve that was given no secret (an older hub), and with no Host at all', { f2: foreign.map((h, i) => `${h} ${f2[i].status}`), none10 });
    ok(o1.every((g) => g.status === 200 && g.body === CONTENT) && o2.every((g) => g.status === 200 && g.body === CONTENT), `${own.length} loopback literals pass, any port: with the secret where one was given, and as before where an older hub gave none`, { o1: o1.map((g) => g.status), o2: o2.map((g) => g.status) });
    const red = await ask(H, fHopen.port, { host: 'evil.example' });
    ok(red.status === 200 && red.body === CONTENT, 'RED: the rule cut, a page\'s own name reads the file', red);
  }

  part('③ A SECRET THAT IS NOT ONE');
  {
    const odd = ['short', `${secretNow()}A`, `${secretNow().slice(0, 42)}!`, `${secretNow().slice(0, 42)}\n`, [secretNow()], { toString: 1 }];
    const r = await Promise.all(odd.map((s) => serve(A, s).then((x) => ({ port: x.port }), (e) => ({ err: String(e && e.message) }))));
    ok(r.every((x) => x.port === undefined && x.err === 'its secret is not one'), `the agent refuses the serve by name (its words hold none of it), ${odd.length} kinds of them; it is never served open instead`, r.map((x) => ({ served: x.port !== undefined, err: x.err })));
    const red = await serve(N, 'short').then((x) => x.port > 0, () => false);
    ok(red, 'RED: the copy that takes any word serves the folder behind it');
  }

  part('④ THE HUB\'S ROAD — the real mount module, a stand-in for the mount program');
  const mp = (n) => path.join(T, `mnt-${n}`);
  {
    const quiet = hubLog.length;
    const [m1, m2, mN] = await Promise.all([mount({ device: A, machineId: 'm-one', mountpoint: mp('one') }), mount({ device: A, machineId: 'm-one', mountpoint: mp('two') }), mount({ device: N, machineId: 'm-n', mountpoint: mp('n') })]);
    const s1 = m1.rec.secret, s2 = m2.rec.secret; minted.push(...[s1, s2, mN.rec.secret].filter(Boolean));
    ok(/^[A-Za-z0-9_-]{43}$/.test(String(s1)) && /^[A-Za-z0-9_-]{43}$/.test(String(s2)) && s1 !== s2, 'each mount has a secret of its own: 32 bytes, another one each time', { same: s1 === s2, kinds: [typeof s1, typeof s2] });
    const names = Object.entries(m1.rec.env).filter(([, v]) => v.includes(String(s1))).map(([k]) => k);
    ok(m1.rec.argv[0] === 'mount' && m1.rec.argv.length > 3 && m1.rec.argv.every((a) => !a.includes(String(s1))) && names.length === 1 && names[0] === 'RCLONE_CONFIG_VSDEV_BEARER_TOKEN', `the mount program was handed it in one name of its environment and in none of its ${m1.rec.argv.length} words`, { names, argv: m1.rec.argv.length });
    const told = sent[dA.name].filter((m) => JSON.stringify(m).includes(String(s1)));
    ok(told.length === 1 && told[0].op === 'serve-folder' && told[0].secret === s1, 'on the link it rides the one serve-folder of its mount and no other line', told.map((m) => m.op));
    const [none, wrong, right] = [await knock(m1.h.bridgePort), await knock(m1.h.bridgePort, `Bearer ${s2}`), await knock(m1.h.bridgePort, `Bearer ${s1}`)];
    ok(none.status === 401 && none.body === '' && wrong.status === 401 && wrong.body === '', 'a caller of the hub\'s bridge port with nothing, or with another mount\'s secret, gets the agent\'s own 401 through it', { none, wrong });
    ok(right.status === 207 && right.body.includes('hello.txt'), 'the mount program\'s own request passes (the folder is listed)', right.status);
    const st = await DMOUNT.bridgeStat({ bridgePort: m1.h.bridgePort, rel: 'hello.txt', secret: s1 }), st0 = await DMOUNT.bridgeStat({ bridgePort: m1.h.bridgePort, rel: 'hello.txt' });
    ok(!!st && st.size === CONTENT.length && st0 === null, 'the hub\'s own stat of a held file passes with it; without it nothing is known of the file (never «not a file»)', { st, st0 });
    const statOf = (mod, rel) => mod.bridgeStat({ bridgePort: m1.h.bridgePort, rel, secret: s1 }), ONLY = 'if (res.statusCode === 401) return resolve(null);', UP = '../beside.txt', out = await statOf(DMOUNT, 'leads-out.txt'), none1 = await statOf(DMOUNT, 'not-there.txt'), up = await statOf(DMOUNT, UP);
    ok(out === false && none1 === false && up === false, 'a path that leads out of the folder now is «not a file» to it, as one that is not there, and as one that climbs out by its words: the agent\'s 403 to the right caller is about the path', { out, none1, up });
    if (DM_SRC.split(ONLY).length !== 2) ok(false, 'ANCHOR: the one place that reads a refusal of the caller', DM_SRC.split(ONLY).length - 1);
    else { const r = await statOf(MUT.load(DM_REL, DM_SRC.replace(ONLY, 'if (res.statusCode === 401 || res.statusCode === 403) return resolve(null);'), 'any-refusal'), UP); ok(r === null, 'RED: a module that reads every refusal so knows nothing of that path', r); }
    // four scenes that need nothing of each other, beside each other: each waits for mounts of its own
    const refresher = async () => {
      // the refresher of held files: a program holds hello.txt under the mount point (a list of processes of this suite's own making, never the machine's)
      const PROC = path.join(T, 'proc'), HOLDS = 'mountpoint: realMp, log,', HANDS = 'secret: fenced ? secret : null }),\n    invalidate: openHeld,', holds = (n) => { fs.mkdirSync(mp(n), { recursive: true }); fs.writeFileSync(path.join(mp(n), 'hello.txt'), CONTENT); const fd = path.join(PROC, String(process.pid), 'fd'); fs.mkdirSync(fd, { recursive: true }); fs.symlinkSync(path.join(fs.realpathSync(mp(n)), 'hello.txt'), path.join(fd, n === 'held' ? '7' : '8')); };
      if (DM_SRC.split(HOLDS).length !== 2 || DM_SRC.split(HANDS).length !== 2) ok(false, 'ANCHOR: the one place that hands the refresher its stat', [DM_SRC.split(HOLDS).length - 1, DM_SRC.split(HANDS).length - 1]);
      else {
        const soon = DM_SRC.replace(HOLDS, () => `${HOLDS} procRoot: ${JSON.stringify(PROC)}, tickMs: 50, scanDelayMs: 10,`), looks = (rows) => rows.filter((r) => /^PROPFIND \/hello\.txt HTTP/.test(r.wrote));
        const [held, bare] = await Promise.all([['held', soon], ['held-bare', soon.replace(HANDS, 'secret: null }),\n    invalidate: openHeld,')]].map(async ([n, src]) => {
          holds(n); const t = tapped(A), m = await mount({ device: t.dev, machineId: 'm-one', mountpoint: mp(n) }, MUT.load(DM_REL, src, n)), s = String(m.rec.secret); minted.push(s);
          await read(m.h.bridgePort, `Bearer ${s}`); await until(() => looks(t.rows).some((r) => r.over));
          return { asked: looks(t.rows).length, withIt: looks(t.rows).filter((r) => r.wrote.includes(`Authorization: Bearer ${s}\r\n`)).length };
        }));
        ok(held.asked > 0 && held.withIt === held.asked, 'the refresher\'s own look at a file somebody holds open under the mount carries the secret', held);
        ok(bare.asked > 0 && bare.withIt === 0, 'RED: a module that hands its refresher none asks without it (each look a refusal, the file read stale)', bare);
      }
    };
    const stillSends = async () => {
      // what a refused caller still sends
      const DROPS = 'if (gone) return; ';
      if (DM_SRC.split(DROPS).length !== 2) ok(false, 'ANCHOR: the one place that drops what comes after the end', DM_SRC.split(DROPS).length - 1);
      else {
        const [now, was] = await Promise.all([['late', DMOUNT], ['late-kept', MUT.load(DM_REL, DM_SRC.replace(DROPS, ''), 'late-kept')]].map(async ([n, mod]) => {
          const t = tapped(A), m = await mount({ device: t.dev, machineId: 'm-one', mountpoint: mp(n) }, mod); minted.push(String(m.rec.secret));
          const c = net.connect({ port: m.h.bridgePort, host: '127.0.0.1', allowHalfOpen: true }); let got = '', ended = false; c.on('error', () => { }); c.on('data', (d) => { got += d; }); c.on('end', () => { ended = true; });
          c.write('PUT /hello.txt HTTP/1.1\r\nHost: 127.0.0.1:1\r\nContent-Length: 1000\r\n\r\n'); await until(() => ended && t.rows[0] && t.rows[0].over);
          c.write('and still it sends'); c.end(); await until(() => t.rows[0] && t.rows[0].closed);
          return { status: got.split('\r\n')[0], over: !!(t.rows[0] && t.rows[0].over), closed: !!(t.rows[0] && t.rows[0].closed), late: t.rows[0] ? t.rows[0].late : null };
        }));
        ok(/^HTTP\/1\.1 401 /.test(now.status) && now.over && now.closed && now.late === '', 'a refused caller that goes on sending: the bridge writes none of it into the channel the agent has ended', now);
        ok(/^HTTP\/1\.1 401 /.test(was.status) && was.over && was.late === 'and still it sends', 'RED: a module without that word writes it there, to nobody', was);
      }
    };
    const inArgv = async () => {
      const ARGS = 'const args = pullMountArgs(mountpoint, cv.dir);';
      if (DM_SRC.split(ARGS).length !== 2) ok(false, 'ANCHOR: the one place that builds the mount program\'s words', DM_SRC.split(ARGS).length - 1);
      else { const mR = await mount({ device: A, machineId: 'm-one', mountpoint: mp('argv') }, MUT.load(DM_REL, DM_SRC.replace(ARGS, () => 'const args = [...pullMountArgs(mountpoint, cv.dir), `--webdav-bearer-token=${secret}`];'), 'in-argv')); minted.push(String(mR.rec.secret)); ok(mR.rec.argv.some((a) => a.includes(String(mR.rec.secret))), 'RED: a module that hands it in the argv is seen to', mR.rec.argv.length); }
    };
    const saysOnce = async () => {
      const refusals = () => hubLog.filter((l) => l.includes('refused the mount program (401)')), saidOf = (n) => refusals().filter((l) => l.startsWith(`${path.basename(mp(n))}: `)).length;
      const AGAIN = 'said401 = true; ';
      if (DM_SRC.split(AGAIN).length !== 2) ok(false, 'ANCHOR: the one place that marks the refusal as said', DM_SRC.split(AGAIN).length - 1);
      else {
        let heard = 0;
        const mR = await Promise.all([mount({ device: A, machineId: 'm-one', mountpoint: mp('refused'), rcloneBin: REFUSED, onRefused: () => { heard++; } }), mount({ device: A, machineId: 'm-one', mountpoint: mp('refused-again'), rcloneBin: REFUSED }, MUT.load(DM_REL, DM_SRC.replace(AGAIN, ''), 'says-again'))]);
        minted.push(...mR.map((m) => m.rec.secret).filter(Boolean));
        await until(() => saidOf('refused') >= 1 && saidOf('refused-again') >= 2);
        ok(saidOf('refused') === 1 && saidOf('one') === 0 && !refusals().some((l) => l.includes(T)), 'a mount program whose requests are refused stands and reads nothing: the hub\'s journal says it once, by its mount\'s id and without its folder, and of no other', { refused: saidOf('refused'), one: saidOf('one'), said: refusals() });
        ok(heard === 1 && mR[0].h.refused() === true && m1.h.refused() === false && m1.h.fenced === true, 'the mount says it to its owner too, once, at that moment (the mount\'s row is drawn from it), and one that was not refused says nothing', { heard, refused: mR[0].h.refused(), other: m1.h.refused(), fenced: m1.h.fenced });
        ok(saidOf('refused-again') >= 2, 'RED: a module that does not mark it says it at every refusal', saidOf('refused-again'));
      }
    };
    await Promise.all([refresher(), stillSends(), inArgv(), saysOnce()]);
    const red = await knock(mN.h.bridgePort);
    ok(red.status === 207 && red.body.includes('hello.txt'), 'RED: before an agent that never asks, the same bridge lists the folder to a caller with nothing', red.status);
    ok(!hubLog.slice(quiet).some((l) => l.includes('older device agent')), 'nothing is said of an older agent where there is none', hubLog.slice(quiet).filter((l) => l.includes('older')));
  }

  part('⑤ AN OLDER AGENT');
  {
    const from = hubLog.length;
    const [o1, o2] = await Promise.all(['o1', 'o2'].map((n) => mount({ device: O, machineId: 'm-older', mountpoint: mp(n) })));
    const serves = sent[dO.name].filter((m) => m.op === 'serve-folder');
    ok(serves.length === 2 && serves.every((m) => !('secret' in m)) && [o1, o2].every((o) => o.rec.secret === null && o.rec.argv[0] === 'mount' && /^http:/.test(o.rec.env.RCLONE_CONFIG_VSDEV_URL || '')), 'it is sent no secret, and its mount program is handed none', serves.map((m) => Object.keys(m)));
    const plain = await knock(o1.h.bridgePort);
    ok(plain.status === 207 && plain.body.includes('hello.txt') && [o1, o2].every((o) => o.h.fenced === false && o.h.refused() === false), 'it serves as before: no mount is refused for an older end, and each says that its folder asks for no secret (its row\'s sentence)', { status: plain.status, fenced: [o1, o2].map((o) => o.h.fenced) });
    const said = hubLog.slice(from).filter((l) => l.includes('older device agent'));
    ok(said.length === 1 && said[0].includes('m-older') && said[0].includes('asks for no secret'), 'the hub\'s journal says it once over two mounts, by the machine\'s id', said);
    const oldLines = (id) => hubLog.slice(from).filter((l) => l.includes('older device agent') && l.includes(`machine ${id} `)).length;
    const FORGET = "if (fenced) unfencedSaid.delete(String(machineId || 'not named')); else sayUnfenced(machineId, log);";
    if (DM_SRC.split(FORGET).length !== 2) ok(false, 'ANCHOR: the one place that forgets what was said of a machine', DM_SRC.split(FORGET).length - 1);
    else {
      const mK = MUT.load(DM_REL, DM_SRC.replace(FORGET, 'if (!fenced) sayUnfenced(machineId, log);'), 'never-forgets');
      const turns = [['m-older', DMOUNT, A, O], ['m-kept', mK, O, A, O]];   // a machine's own turns one after the other, the two machines beside each other
      await Promise.all(turns.map(async ([machineId, mod, ...agents]) => { for (const [i, device] of agents.entries()) { const m = await mount({ device, machineId, mountpoint: mp(`${machineId}-${i}`) }, mod); if (m.rec.secret) minted.push(m.rec.secret); } }));
      ok(oldLines('m-older') === 2, 'the machine\'s agent was updated, then an older one stood there again: that is said again', oldLines('m-older'));
      ok(oldLines('m-kept') === 1, 'RED: a module that never forgets says nothing the second time', oldLines('m-kept'));
    }
    const CAP = "conn.info?.capabilities?.includes?.('folder-secret')";
    if (CL_SRC.split(CAP).length !== 2) ok(false, 'ANCHOR: the one place that asks for the capability', CL_SRC.split(CAP).length - 1);
    else {
      const R = await linkTo(dO, MUT.load(CL_REL, CL_SRC.replace(CAP, 'true'), 'any-agent').DeviceManager, 'older-red'), sR = secretNow(); minted.push(sR);
      const f = await serve(R, sR), open = await ask(R, f.port);
      ok(sent['older-red'].some((m) => m.secret === sR) && f.fenced === true && open.status === 200, 'RED: a client that asks no capability gives an older agent the secret and calls its open folder fenced', { fenced: f.fenced, open: open.status });
    }
    const NAMES = 'device, machineId: rec.hostId, remotePath, mountpoint: rec.mountpoint,', asksIn = (src) => src.split('DM.deviceFolderMount({').slice(1).map((s) => s.split('});')[0]), MM_SRC = fs.readFileSync(path.join(REPO, 'src/machine-mounts.js'), 'utf8'), names = (src) => asksIn(src).length === 1 && asksIn(src)[0].includes(NAMES);
    ok(names(MM_SRC) && !names(MM_SRC.replace(NAMES, NAMES.replace(' machineId: rec.hostId,', ''))), 'the one caller of the mount module hands it the machine\'s id (without it every older machine would be «not named», and said once for them all); the text without it is seen', asksIn(MM_SRC).length);
  }

  part('⑤ AN ASK THAT IS HELD WHILE THE LINK CHANGES');
  {
    const LATE = '...(forLink ? forLink(conn) : null)', FIRST = 'const act = DA.needsBy(payload);\n    if (act && !DA.validBy(payload.by)) return this._refuseAct(payload);\n    // r10878 (2)';
    if (CL_SRC.split(LATE).length !== 2 || CL_SRC.split(FIRST).length !== 2) ok(false, 'ANCHOR: the one place that reads the hello, at the send', [CL_SRC.split(LATE).length - 1, CL_SRC.split(FIRST).length - 1]);
    else {
      const early = MUT.load(CL_REL, CL_SRC.replace(LATE, '...toldFirst').replace(FIRST, () => `const toldFirst = forLink && this._conn ? forLink(this._conn) : null; ${FIRST}`), 'hello-first').DeviceManager;
      const [down, up, red] = await Promise.all([heldAsk(dA, dO, DeviceManager, 'held-down'), heldAsk(dO, dA, DeviceManager, 'held-up'), heldAsk(dA, dO, early, 'held-red')]); minted.push(down.secret, up.secret, red.secret);
      const bare = ({ secret, ...r }) => r;
      ok(down.moved && down.sent === 1 && !down.told && down.fenced === false && down.port, 'asked of an agent that knows it, sent to an older one: no secret goes out, and the serve is not called fenced', bare(down));
      ok(up.moved && up.sent === 1 && up.told && up.fenced === true && up.port, '…and the other way round: it goes out, and the serve is fenced', bare(up));
      ok(red.moved && red.sent === 1 && red.told && red.fenced === true, 'RED: a client that reads the hello before the ask gives the older agent the secret and calls its open folder fenced', bare(red));
    }
  }

  part('⑥ NOWHERE ELSE');
  {
    const failOf = async (mod, n) => { try { await mod.deviceFolderMount({ device: A, machineId: 'm-one', remotePath: share, mountpoint: mp(n), preCleaned: true, rcloneBin: DIES, log: (l) => hubLog.push(String(l)) }); return 'NOT REFUSED'; } catch (e) { return String(e && e.message); } };
    const seen = () => sent[dA.name].filter((m) => m.op === 'serve-folder' && typeof m.secret === 'string' && /^[A-Za-z0-9_-]{43}$/.test(m.secret)).map((m) => m.secret);
    const text = await failOf(DMOUNT, 'f1'), sF = seen().at(-1);
    ok(text.includes('the backend said no to …, twice …') && !text.includes(sF), 'a mount that failed, its program\'s last words holding the secret: the error says them without it', text.split(String(sF)).join('(the secret)'));
    const cut = ".split(secret).join('…')";
    if (DM_SRC.split(cut).length !== 2) ok(false, 'ANCHOR: the one place that takes the secret out of the program\'s words', DM_SRC.split(cut).length - 1);
    else { const t2 = await failOf(MUT.load(DM_REL, DM_SRC.replace(cut, ''), 'words-kept'), 'f2'); ok(t2.includes(seen().at(-1)), 'RED: the words as they came hold it', t2.length); }
    const all = [...new Set([...minted, ...seen()])];
    const filesOf = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesOf(path.join(d, e.name)) : e.isFile() ? [path.join(d, e.name)] : []));
    const readAll = () => [dA, dN, dH, dO].flatMap((d) => filesOf(d.state)).concat(filesOf(path.join(T, 'hub'))).map((f) => ({ at: path.relative(T, f), text: fs.readFileSync(f, 'latin1') })).concat([{ at: 'the hub\'s log', text: hubLog.join('\n') }, { at: 'its act lines', text: JSON.stringify(acts) }]);
    const holding = (places) => places.filter((p) => all.some((s) => p.text.includes(s))).map((p) => p.at);
    const linesOf = () => { try { return fs.readFileSync(path.join(dA.state, 'acts.log'), 'utf8').split('\n').filter((l) => l.includes('"op":"serve-folder"')).length; } catch { return 0; } };
    const asked = sent[dA.name].filter((m) => m.op === 'serve-folder').length;
    ok(await until(() => linesOf() >= asked), `(the agent, which writes its act lines behind its answers, has written one for each of its ${asked} serves)`, { asked, lines: linesOf() });
    const places = readAll();
    ok(all.length >= 6 && acts.filter((l) => l.op === 'serve-folder').length >= 8 && places.some((p) => /agentd\.log$/.test(p.at) && p.text.includes('serve-folder')) && places.some((p) => /acts\.log$/.test(p.at) && p.text.includes('serve-folder')), `(read: ${all.length} secrets against ${places.length} places, the agents' logs and act records and the hub's own lines among them, each with its serves)`, { secrets: all.length, places: places.map((p) => p.at) });
    ok(holding(places).length === 0, 'none of them holds one', holding(places));
    ok(holding([...places, { at: 'a planted line', text: `x ${all[0]} y` }]).length === 1, 'RED: a planted line is named', null);
    const sP = secretNow(); await serve(P, sP);
    const named = () => filesOf(dP.state).filter((f) => fs.readFileSync(f, 'latin1').includes(sP)).map((f) => path.relative(dP.state, f));
    ok(await until(() => named().length > 0) && named().join() === 'agentd.log', 'RED: a copy of the agent whose own line of a serve prints it: the same search names its log, and no other file', named());
  }

  part('⑦ THE REAL MOUNT PROGRAM — the box\'s own row, no mount');
  {
    const RC = path.join(REPO, 'data', 'bin', 'rclone');
    const there = (() => { try { fs.accessSync(RC, fs.constants.X_OK); return true; } catch { return false; } })();
    if (process.env.VS_RCLONE_REAL_ROW !== '1') console.log('  · SKIPPED (named): runs only on the box\'s own row (VS_RCLONE_REAL_ROW=1 — 主开发\'s host-binary row)');
    else if (!there) ok(false, 'the box\'s row opted in but the pinned rclone is not at data/bin/rclone', RC);
    else {
      const { h, rec } = await mount({ device: A, machineId: 'm-one', mountpoint: mp('real') });
      const heads = [];   // the tap: what the program sends, its first bytes read, everything handed on to the bridge
      const tap = net.createServer({ allowHalfOpen: true }, (c) => {
        const up = net.connect({ host: '127.0.0.1', port: h.bridgePort, allowHalfOpen: true });
        for (const s of [c, up]) s.on('error', () => { c.destroy(); up.destroy(); });
        c.on('data', (b) => { for (const m of b.toString('latin1').matchAll(/(?:^|\r\n\r\n)([A-Z]+) (\S+) HTTP\/1\.1\r\n([\s\S]*?)\r\n\r\n/g)) heads.push({ method: m[1], host: (/^Host: (.*)$/mi.exec(m[3]) || [])[1], scheme: (/^Authorization: (\S+) /mi.exec(m[3]) || [])[1] || null }); up.write(b); });
        c.on('end', () => up.end()); up.on('data', (b) => c.write(b)); up.on('end', () => c.end());
      });
      await new Promise((r) => tap.listen(0, '127.0.0.1', r));
      const tp = tap.address().port;
      const run = (args, env) => new Promise((res) => {
        const c = spawn(RC, args, { env, stdio: ['ignore', 'pipe', 'pipe'] }); kids.push(c);
        let out = '', errs = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { errs += d; });
        const t = setTimeout(() => c.kill('SIGKILL'), 30000); c.on('close', (code) => { clearTimeout(t); res({ code, out, errs: errs.split(String(rec.secret)).join('…').slice(-300) }); });
      });
      const env = { ...rec.env, RCLONE_CONFIG_VSDEV_URL: `http://127.0.0.1:${tp}`, RCLONE_CONFIG: path.join(T, 'no-rclone.conf') }, bare = { ...env }; delete bare.RCLONE_CONFIG_VSDEV_BEARER_TOKEN;
      const ver = await run(['version'], env), ls = await run(['lsf', 'vsdev:'], env), cat = await run(['cat', 'vsdev:hello.txt'], env), no = await run(['lsf', 'vsdev:', '--retries', '1', '--low-level-retries', '1'], bare);
      console.log(`  · MEASURED (${ver.out.split('\n')[0]}): ${heads.length} requests; Host ${[...new Set(heads.map((x) => String(x.host).replace(String(tp), '<the port it was given>')))].join(', ')}; Authorization ${[...new Set(heads.map((x) => x.scheme || 'none'))].join(', ')}; methods ${[...new Set(heads.map((x) => x.method))].join(', ')}`);
      ok(heads.length > 0 && heads.every((x) => x.host === `127.0.0.1:${tp}`), 'every request of the real program names the loopback literal it was given, with its port', heads);
      ok(ls.code === 0 && ls.out.includes('hello.txt') && cat.code === 0 && cat.out === CONTENT, 'with the environment the hub hands it, it lists the folder and reads the file', { ls, cat });
      ok(no.code !== 0 && !no.out.includes('hello.txt') && /\b401 Unauthorized\b/i.test(no.errs), 'and without the secret it reads nothing, and says so in the words the hub\'s journal line is made from', no);
      tap.close();
    }
  }
} catch (e) {
  ok(false, `the suite threw: ${String((e && e.stack) || e).slice(0, 1200)}`);
} finally {
  await Promise.all(mounts.map((h) => h.teardown().catch(() => { })));
  await until(() => standIns.every((id) => PI.aliveIdentity(id) !== true), 5000);   // each stand-in is ended by its own mount
  process.env.PATH = PATH0;
}
part();
report();
