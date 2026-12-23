'use strict';
/**
 * A CONNECTION OF OURS NEVER KEEPS ITS NUMBER FROM A PROGRAM (row B-4893). SHARED: the hub, the device agent, the attach program.
 *
 * rclone answers a storage sign-in at ONE fixed port of this machine, 53682 (its lib/oauthutil bindPort, a constant: no
 * option names another), and that number lies inside the range Linux hands to outgoing connections (32768 to 60999 as
 * shipped). A connection to a loopback address that was given that number — the hub's own to a browser, to a forward, to an
 * agent's server — made every sign-in fail for as long as it stood: rclone's bind was refused, «address already in use».
 *
 * THE RULE of the system (LINUX's; macOS and Windows: not measured): a bind to an address and port that a CONNECTION already
 * has is allowed when both sockets said they share (SO_REUSEADDR). rclone's listener says so (Go sets it on every listener),
 * and so does every socket node binds to an address before it connects (libuv sets it in uv_tcp_bind) — but a socket that
 * connects without a bind of its own does not. So the cure is one bind: a dial to a loopback address first binds 127.0.0.1
 * with no port named. Whatever number the system then picks, a program may still listen there. That holds after the connection
 * ended too: one this side ended keeps its number for a minute (TIME_WAIT), shared or not as it was born.
 *
 * ONE PLACE: every dial of a process passes net.Socket.prototype.connect — net.connect, the http agents, tls, ws, fetch —
 * so the place is wrapped once at its start and no door has to remember it.
 *
 * WHOSE CONNECTIONS (scripts/test-loopback-dial-census.mjs: every program file of ours that can dial is a row, a new one without
 * its row is red): the hub (server.js) and its one thread that dials, the picture's (a thread has a `net` of its own); the
 * device agent (src/agentd/agentd.js); the attach program of a conversation on a dialled-in machine (src/agentd/attach-cli.js),
 * which holds one connection to the hub for as long as the conversation is attached. NOT COVERED, among them: what VibeSpace
 * starts and is not ours — the mount program, the browsers it drives and their driver, the relay client of a shared address
 * (one connection to the hub for each visitor's), ssh, the agent programs, a plugin's or a job's own programs — and our command
 * line tools and chat wrappers, whose asks of the hub end by themselves.
 *
 * WHAT A BOUND DIAL COSTS. The number comes from ANOTHER POOL than a plain dial's: a bind that names no port asks for a number
 * nobody has at that address, in the strict form where two sockets that share still conflict (so no two dials get one number,
 * a connection in its last minute included; test-signin-port ① holds it with 200 at once), and it looks in the lower half of
 * the range first, at the parity a plain dial avoids: where a listener that names no port gets its number too. And the number is
 * taken for EVERY destination, and through the minute after this side ended it. THE CEILING: the range's 28232 numbers, standing ones and
 * those of the last minute together: some 470 new loopback dials a second, sustained. THE SYMPTOM past it: a DIAL refused
 * at once with EADDRINUSE. No road of the hub comes near. IT RESTS ON one setting being as Linux ships it,
 * net.ipv4.ip_autobind_reuse = 0: with 1, a range used up may give two dials one number, and the second to the same door fails.
 *
 * A DIAL BY NAME («localhost») is not bound: its address is known only once the name is read, and a bind chosen before
 * would refuse an answer in the other family. It is KEPT IN SIGHT instead (`own`), and a sign-in that meets it takes the
 * number back (`giveBack`: reset, so nothing stays behind). What it carried ends there: a door of ours dials again, an answer
 * from an address a person typed by name (a local model's) is cut. The same for 0.0.0.0 and the mapped form of 127.x: both
 * reach the loopback from 127.0.0.1, and only an address a person typed is one. IN THE HUB'S OWN PROCESS ONLY: the sign-in is
 * the hub's and `own` is each process's own, so a device agent on this same machine that was given the hub as «localhost»
 * can still have the number; the refusal then names a connection of another process, and its far end.
 *
 * `openFor` = the sign-in's side: is the number open to a listener now, and if not, who has it (/proc/net/tcp, read as a
 * table: no process is opened). It changes no setting of the system.
 */
const net = require('net');
const fs = require('fs');

const MARK = Symbol.for('vibespace.loopback-share');
const LOOP4 = /^127(?:\.\d{1,3}){3}$/;
const ALSO4 = /^(?:0\.0\.0\.0|::ffff:(?:127(?:\.\d{1,3}){3}|7f[0-9a-f]{2}:[0-9a-f]{1,4}))$/i;   // the loopback under another address: dialled from 127.0.0.1 too
const own = new Map();   // number → Set of our by-name connections that have it (live ones only)

const isNumber = (v) => typeof v === 'number' || (typeof v === 'string' && /^\d+$/.test(v));

/** PURE: what a dial's options ask for → 'share' (an address of the loopback, no bind of its own), 'name' (a host name, none =
 *  localhost, or the loopback under another address: kept in sight), or null (a socket file, another machine's address, a bind the caller chose) */
function kindOf(o) {
  if (!o || typeof o !== 'object' || o.path || o.localAddress || o.localPort) return null;
  const host = o.host;
  if (host === undefined || host === null || host === '') return 'name';
  if (LOOP4.test(String(host))) return 'share';
  return net.isIP(String(host)) && !ALSO4.test(String(host)) ? null : 'name';
}

/** The caller's options are never written on (an http agent names its kept sockets by them): a copy carries the bind */
const bound = (o) => Object.assign(Object.create(Object.getPrototypeOf(o)), o, { localAddress: '127.0.0.1' });

function keep(sock) {
  sock.once('connect', () => {
    const at = sock.localPort;
    if (!at || !LOOP4.test(String(sock.localAddress || '').replace(/^::ffff:/, ''))) return;
    if (!own.has(at)) own.set(at, new Set());
    own.get(at).add(sock);
    sock.once('close', () => { const s = own.get(at); if (s) { s.delete(sock); if (!s.size) own.delete(at); } });
  });
}

/** One dial's arguments, as net.Socket.prototype.connect takes them: node's own normalised pair ([options, cb]), an
 *  options object, or (port, host, cb) */
function argsFor(sock, args) {
  const a = args[0];
  const pair = Array.isArray(a);
  if (!pair && isNumber(a)) {
    const host = typeof args[1] === 'string' ? args[1] : undefined;
    const k = kindOf({ host });
    if (k === 'share') return [bound({ port: a, host }), ...args.slice(2)];
    if (k === 'name') keep(sock);
    return args;
  }
  const o = pair ? a[0] : a, k = kindOf(o);
  if (k === 'name') keep(sock);
  if (k !== 'share') return args;
  if (pair) { a[0] = bound(o); return args; }   // the pair is node's own, made for this dial
  return [bound(o), ...args.slice(1)];
}

/** Wrap THE place, once a process (a second ask, or a second copy of this file in a bundle, changes nothing). */
function install({ proto = net.Socket.prototype } = {}) {
  const real = proto.connect;
  if (real[MARK]) return false;
  const connect = function connect(...args) { return real.apply(this, argsFor(this, args)); };
  connect[MARK] = real;
  proto.connect = connect;
  return true;
}
/** The place as node ships it (a suite's control). */
function uninstall({ proto = net.Socket.prototype } = {}) { const real = proto.connect[MARK]; if (real) proto.connect = real; return !!real; }

/** Our by-name connections that have `port` are ended by a RESET — a plain end would leave the number taken for a minute. */
function giveBack(port) {
  const held = own.get(Number(port)); let n = 0;
  if (!held) return 0;
  own.delete(Number(port));   // asked for once: a second look counts only what came since
  for (const s of held) { if (s.destroyed) continue; try { if (typeof s.resetAndDestroy === 'function') s.resetAndDestroy(); else s.destroy(); n++; } catch { /* it ended meanwhile */ } }
  return n;
}

const ANY4 = new Set(['0100007F', '7F000001', '00000000']);
const addr4 = (hex) => (/^[0-9A-F]{8}$/.test(hex) ? [6, 4, 2, 0].map((i) => parseInt(hex.slice(i, i + 2), 16)).join('.') : null);
/** PURE: /proc/net/tcp + tcp6 (their text) → who stands in the way of a listener at 127.0.0.1:`port`:
 *  { listening, connections: ['127.0.0.1:9222', …] (the far ends), ended (connections that ended and still have the number) } */
function holdersOf(text, port) {
  const want = Number(port).toString(16).toUpperCase().padStart(4, '0');
  const out = { listening: false, connections: [], ended: 0 };
  for (const line of String(text || '').split('\n')) {
    const f = line.trim().split(/\s+/);
    if (f.length < 4 || !/^\d+:$/.test(f[0])) continue;
    const [local, p] = f[1].split(':');
    if (p !== want) continue;
    const at = local.length === 32 ? (/^0{32}$/.test(local) ? '00000000' : /^0{16}(?:0000FFFF|FFFF0000)/.test(local) ? local.slice(24) : null) : local;   // `::` takes both families, a mapped address is its IPv4 one
    if (!at || !ANY4.has(at)) continue;
    if (f[3] === '0A') { out.listening = true; continue; }
    if (f[3] === '06') { out.ended++; continue; }
    const [far, fp] = f[2].split(':'), ip = addr4(far.length === 32 ? far.slice(24) : far);
    out.connections.push(`${ip || '?'}:${parseInt(fp, 16)}`);
  }
  return out;
}
async function readTables({ procRoot = '/proc' } = {}) {
  let text = '', read = false;
  for (const f of ['tcp', 'tcp6']) { try { text += await fs.promises.readFile(`${procRoot}/net/${f}`, 'utf8') + '\n'; read = true; } catch { /* no such table here */ } }
  return read ? text : null;
}

/** One try at the listener's own bind: null = open, else the refusal's code. Given back at once (a listener that never
 *  took a connection leaves nothing behind). */
const tryListen = (port) => new Promise((resolve) => {
  const s = net.createServer();
  s.once('error', (e) => resolve((e && e.code) || 'error'));
  s.listen({ port, host: '127.0.0.1', exclusive: true }, () => s.close(() => resolve(null)));
});

/**
 * Wait until a program may listen at 127.0.0.1:`port`: our own by-name connection there is given back, another program's
 * short one ends by itself; a LISTENER is waited for only `graceMs` (a sign-in just ended by us is still going away).
 * → { open: true } | { open: false, stopped } | { open: false, who } (who = null: this system has no such table)
 */
async function openFor(port, { waitMs = 8000, stepMs = 250, graceMs = 1500, stop = () => false, tables = readTables } = {}) {
  const t0 = Date.now(); let moved = 0;
  for (;;) {
    if (stop()) return { open: false, stopped: true, moved };
    const why = await tryListen(port);
    if (why !== 'EADDRINUSE') return { open: true, moved };   // open, or refused for another cause: the program says it itself
    moved += giveBack(port);
    const text = await tables(), who = text === null ? null : holdersOf(text, port), age = Date.now() - t0;
    if (age >= waitMs || (who && who.listening && age >= graceMs)) return { open: false, who, moved };
    await new Promise((r) => setTimeout(r, stepMs));
  }
}

module.exports = { install, uninstall, giveBack, holdersOf, openFor, kindOf, argsFor };
