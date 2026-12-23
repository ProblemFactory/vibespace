#!/usr/bin/env node
// test-live-socket-census — row B-e351 (主开发 r10134 / r10190, lane bl-scratch — a hotfix on the release). EVERY LIVE SOCKET THE HUB's PROCESS
// ACCEPTS OR DIALS HOLDS ITS ERROR FROM ITS CREATION. The page's socket held none: the socket library closes a socket on a receiver fault
// (a message over its bound, a frame that breaks the protocol, text that is not valid UTF-8) AND emits an error on it; nobody listening,
// the runtime throws it and server.js's handler for an uncaught throw ends the hub (the vault locked at the restart).
//   ① THE CENSUS, ON THE SYNTAX TREE (acorn: no comment and no string is ever read as code) of server.js and every src/ file:
//      · a DIAL: every construction through the socket library's OWN BINDING — `require('ws')` in any form (whole, destructured, renamed,
//        a member of it, inline) and every seam handed in for it (a name of the WebSocket / WS kind, and every name derived from one) —
//        and any other `new` of that kind of name; its socket is the name it is given. A file that takes the library and yields no site
//        and no row is RED. `createWebSocketStream` is a site too
//      · an ACCEPT, BY ITS ROLE (主开发 r10237 (1)): every call of the library's accept method (`.handleUpgrade(`) with a function callback,
//        whatever its arguments are called — its socket is the callback's first parameter
//      · an UPGRADE LISTENER, BY ITS ROLE: every function registered for 'upgrade' — `.on/.once/addListener/prependListener('upgrade', fn)`
//        and the hub's own servers' `attachToServers('upgrade', fn)`: fn's SECOND parameter is the RAW socket, whatever its name; every call
//        inside fn handed that name is a RAW HAND-OFF (but its accept, and its holder) — held before it (its block, nothing between, in fn or
//        the function inside fn that makes the call), or a row names where it is held. A listener passed BY REFERENCE (a name, a member) is a
//        site, red until its row. NOT READ: a listener registered under an event name that is not the literal 'upgrade' (a computed one)
//      · a socket is HELD where a listener on its name (`.on/.once('error'`, `holdSocket(`, `holdRawSocket(`) stands in its creating
//        function's own run (never in a later callback: `.then(`, a timer, an 'open' handler), unconditionally, after its creation and
//        before any wait (`await`, `yield`) or RETURN at that level — an awaited `new Promise(` executor runs before the wait; a return in
//        the catch of the creation's own try is the creation failing. A creation it cannot follow is RED until its row is written; a
//        hand-off's row pins its holder's text, which must stand AS CODE (a statement of its file) within its bound
//      · a socket server: `noServer` only (it never listens itself)
//      · THE TRAIN FORM (主开发 r10335): a creation bound through a conditional (`up = k ? a : new WebSocket(u)`) is bound to its name;
//        an OPENER's call (OPENERS) is a dial; a holder takes the socket FIRST — a call only NAMED like one (`auth.holdSocket(req, socket)`,
//        the train's keep) is a hand-off
//   ② no dead row; RED CONTROLS over scratch texts — each rule reds its fault and passes its held form
//   ③ THE LEGS, each in a CHILD (or on the page's own module) so its red can die: the page socket (a server wired by the hub's own handler,
//      a small bound of its own); the embedded browser's proxy (a client that resets while the upstream is dialled); the page's own module
//      after a close for a frame too large (never sent again, said once); the journal's bound (a kind said at most so many times a minute)
//   WHAT IT DOES NOT JUDGE (r10190 (d)), each named: code loaded into the hub's process at run time from outside the tree (plug-ins: the
//   plugin loader's servers run as their own children; a browser engine's plug-in) — not judged here; the page's shared modules under
//   src/lib/ that the hub also requires ARE walked (their browser sockets are rows by FILE); the interface's own process (src/interface/)
//   and the device agent's (src/agentd/) are their own — rows by file where a site shows; net and tls sockets of other roads — the class's
//   next unit; a vendor SDK's own sockets (the Lark SDK's long connection: optional, installed in no copy here) — before its start
//   resolves and any it makes at a reconnect — NOT READ (the one the hub reaches after its start is held, a row)
// Run: node scripts/test-live-socket-census.mjs
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(path.join(REPO, 'package.json'));
const acorn = require('acorn');
let pass = 0, fail = 0;
const ok = (c, n, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (detail ? `\n      ${String(detail).slice(0, 1500)}` : '')); } };

// a file whose sockets are not the hub's: [file, why] — BY FILE (each must still show a site: a stale row is red)
const OTHER = [
  ['src/lib/ws.js', 'the page\'s own socket to its hub (the browser\'s WebSocket) — its fault ends a page, never the hub'],
  ['src/lib/vnc-view.js', 'the page\'s desktop viewer socket (the browser\'s WebSocket)'],
  ['src/lib/browser-live-window.js', 'the page\'s live-view socket (the browser\'s WebSocket)'],
  ['src/interface/front.js', 'the interface\'s OWN process (M1): its page socket is held by its front from the first byte (`socket.on(\'error\', () => { })`), never the hub\'s'],
];
// a file that TAKES the socket library (or a seam for it) and makes no socket itself: [file, why]
const TAKERS = [
  ['src/server/browser-cover-read.js', 'a ledger WRAPS the socket class it is handed (askLedger: a subclass that counts the asks) — it makes no socket; the class it hands back is constructed, and judged, where its callers make their sockets'],
  ['src/server/browser-picture-take-worker.js', 'THE TRAIN\'s picture take worker (B-98ea): it hands the library to src/server/browser-picture-take.js bracketRun (its WebSocketImpl) — the socket is made, and judged, there (held in its run)'],
];
// an OPENER (THE TRAIN's B-8b15 stage 2): a function of the tree that makes the library's socket and RETURNS it — its own creation is
// its caller's to hold, so it is excused only while it returns that socket, and each CALL of it, in any file, is a DIAL judged in the
// caller's run (a stale opener is red): { file, name, why }
const OPENERS = [
  { file: 'src/server/browser-viewport.js', name: 'openPageSocket', why: 'the ONE opener of a tab\'s page socket: it tells the let-go listeners at its close and returns it to its caller' },
];
// a creation the census cannot follow, by name: { file, key (text on the creation's line), why, pin?: { file, anchor, text, within }, to? }
const ROWS = [
  { file: 'server.js', key: "wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));", why: 'the page\'s socket — handed to its \'connection\' listeners: src/ws-handler.js\'s connection handler holds it first thing (row B-e351)',
    pin: { file: 'src/ws-handler.js', anchor: "  wss.on('connection', (ws, req) => {", text: "    require('./server/live-socket.js').holdSocket(ws, 'a page\\'s socket');", within: 20 } },
  { file: 'server.js', key: 'desktopStream.handleUpgrade(', why: 'a raw hand-off — src/server/desktop-stream.js accepts it (a parked socket held there; its accept judged here)', to: 'src/server/desktop-stream.js' },
  { file: 'server.js', key: 'browserStream.handleUpgrade(', why: 'a raw hand-off — src/server/browser-stream.js accepts it at once (its accept judged here)', to: 'src/server/browser-stream.js' },
  { file: 'server.js', key: 'pathMounts.handleUpgrade(', why: 'a raw hand-off — src/server/path-mounts.js relays the upgrade RAW to its service: the person\'s socket and the service\'s both hold their error',
    pin: { file: 'src/server/path-mounts.js', anchor: '  function handleUpgrade(req, socket, head) {', text: "    up.on('error', () => { try { socket.destroy(); } catch { } });\n    socket.on('error', () => { /* its close follows, and says it */ });", within: 25 } },
  { file: 'src/channels/live/lark.js', key: 'const client = new Lark.WSClient({', why: 'the Lark SDK\'s long-connection client (an OPTIONAL vendor SDK, installed in no copy of this tree: its own sockets are NOT READ here — before its start resolves, and any it makes at a reconnect, the hub never reaches; named in the head) — the one socket the hub reaches after its start has its error held',
    pin: { file: 'src/channels/live/lark.js', anchor: '          await client.start({ eventDispatcher: dispatcher });', text: "            try { sock.on('error', (e) => h.closed(`socket error ${(e && e.code) || ''}`.trim()));", within: 6 } },
  { file: 'server.js', key: 'auth.refuseHeldUpgrade(socket)', why: 'a held sign-in refuses every upgrade: its refusal is written and the raw socket destroyed in the same turn (a socket destroyed in that turn emits no later error)',
    pin: { file: 'src/auth.js', anchor: '  refuseHeldUpgrade(socket) {', text: 'try { socket.write(HELD_UPGRADE); } catch { } try { socket.destroy(); } catch { }', within: 1 } },
  { file: 'server.js', key: 'auth.holdSocket(req, socket)', why: 'THE TRAIN\'s B-2c22 U1: the sign-in\'s keep of a page road\'s raw socket (src/login-sockets.js keep) — it files the socket under its login and drops it at its close; it writes and reads nothing, and the road\'s own hand-off follows in the same turn, judged on its own (the accept, the proxy\'s holdRawSocket, the streams\' rows); a revoke ends it with destroy() (no error)',
    pin: { file: 'src/login-sockets.js', anchor: '  function keep(socket, digest) {', text: "socket.once('close', () => drop(socket));", within: 4 } },
  { file: 'server.js', key: 'gateDialUpgrade(req, socket)', why: 'the device dial-in\'s gate holds the raw socket FIRST, before any road (verify-r3 B-rst)',
    pin: { file: 'src/server/dial-pairing.js', anchor: 'function gateDialUpgrade(req, socket) {', text: "  socket.on('error', () => { try { socket.destroy(); } catch { } });", within: 8 } },
  { file: 'server.js', key: 'admitDial(deviceId, gate.facts, socket)', why: 'the same raw socket, already held by the dial gate\'s first statement (its listener stays) while the current link is asked',
    pin: { file: 'src/server/dial-pairing.js', anchor: 'function gateDialUpgrade(req, socket) {', text: "  socket.on('error', () => { try { socket.destroy(); } catch { } });", within: 8 } },
  { file: 'src/server/proxy-pass.js', key: "asked.once('upgrade', first);", why: 'the end of a wait (B-9d93, a socket the site opens): `first` takes no argument, it clears the ask\'s bound and its two listeners. The site\'s connection of that event is held by the package\'s own listener, which stands before it (lib/websockets.js: its error and the browser\'s), and ended by the listener of the row\'s pin',
    pin: { file: 'src/server/proxy-pass.js', anchor: "    asked.once('upgrade', (site, line) => {", text: "for (const s of [socket, line]) s.once('end', other)", within: 4 } },
  { file: 'src/server/cdp-mediator.js', key: "server.on('upgrade', onUpgrade);", why: 'the CDP mediation\'s own server, its upgrade listener BY REFERENCE: onUpgrade holds the raw socket (parkedError) before the upstream is dialled — its refusals before it write and destroy at once (rawRefuse)',
    pin: { file: 'src/server/cdp-mediator.js', anchor: '  function onUpgrade(req, socket, head) {', text: "    socket.on('error', parkedError);", within: 30 } },
  { file: 'src/server/cdp-mediator.js', key: '(ws) => wire(g, p, ws, up));', why: 'an agent\'s CDP connection — handed to wire(), whose own run (no wait) holds it at its end',
    pin: { file: 'src/server/cdp-mediator.js', anchor: '  function wire(g, p, ws, up) {', text: "    ws.on('error', () => closeBoth(1011, 'client error'));", within: 400 } },
];

// ── THE JUDGE, on the syntax tree ──────────────────────────────────────────────────────────────────────────────────────────────────────
const MAY_HOLD = /require\(\s*['"]ws['"]\s*\)|WebSocket|\bWS(?:Class|Impl|Client)?\b|WSClient|DefaultWS|socket,\s*head|'upgrade'|"upgrade"|handleUpgrade/;   // a file that may hold a site (the rest are never parsed)
const SEAM = /^(?:WebSocket[A-Z]?\w*|WS(?:Class|Impl|Client)?|DefaultWS)$/;   // a name of the socket library's kind (a seam handed in for it) — never a constant (WS_OPEN) nor the page's manager class
function parse(text) {
  for (const sourceType of ['script', 'module']) { try { return acorn.parse(text, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch { } }
  return null;
}
/** every node with its parent (a list in source order) */
function nodesOf(ast) {
  const out = [];
  (function walk(n, parent) { if (!n || typeof n.type !== 'string') return; n._p = parent; out.push(n); for (const k of Object.keys(n)) { if (k === '_p') continue; const v = n[k]; if (Array.isArray(v)) v.forEach((c) => walk(c, n)); else if (v && typeof v.type === 'string') walk(v, n); } })(ast, null);
  return out;
}
const isFn = (n) => /Function/.test(n.type);
/** every node under n, n first — WITHOUT touching their parents */
function collect(n, out = []) { if (!n || typeof n.type !== 'string') return out; out.push(n); for (const k of Object.keys(n)) { if (k === '_p') continue; const v = n[k]; if (Array.isArray(v)) v.forEach((c) => collect(c, out)); else if (v && typeof v.type === 'string') collect(v, out); } return out; }
const fnOf = (n) => { for (let p = n._p; p; p = p._p) if (isFn(p)) return p; return null; };   // the innermost function holding n (null: the file's top)
const isRequireWs = (n) => n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require' && n.arguments[0] && n.arguments[0].type === 'Literal' && n.arguments[0].value === 'ws';
const textOf = (src, n) => (n ? src.slice(n.start, n.end) : '');
const lineOf = (src, at) => src.slice(0, at).split('\n').length;
const isAncestor = (a, n) => { for (let p = n; p; p = p._p) if (p === a) return true; return false; };

/** the socket library's bindings in one file → Map name → 'socket' | 'server' | 'module' | 'stream'; and whether it takes the library */
function bindingsOf(nodes) {
  const b = new Map(); let takes = false;
  const kindOfKey = (k) => (k === 'WebSocketServer' || k === 'Server' ? 'server' : k === 'createWebSocketStream' ? 'stream' : 'socket');
  for (const n of nodes) {
    if (isRequireWs(n)) {
      takes = true;
      const p = n._p;
      if (p.type === 'VariableDeclarator' && p.init === n && p.id.type === 'Identifier') b.set(p.id.name, 'module');
      else if (p.type === 'VariableDeclarator' && p.init === n && p.id.type === 'ObjectPattern') { for (const pr of p.id.properties) if (pr.type === 'Property') { const v = pr.value.type === 'AssignmentPattern' ? pr.value.left : pr.value; if (v.type === 'Identifier') b.set(v.name, kindOfKey(pr.key.name || pr.key.value)); } }
      else if (p.type === 'MemberExpression' && p.object === n) {
        const k = kindOfKey(p.property.name), q = p._p;
        if (q.type === 'VariableDeclarator' && q.id.type === 'Identifier') b.set(q.id.name, k);
        else if (q.type === 'AssignmentExpression' && q.left.type === 'Identifier') b.set(q.left.name, k);
      } else if (p.type === 'AssignmentExpression' && p.left.type === 'Identifier') b.set(p.left.name, 'module');
    }
    // a seam handed in for it: a parameter, a destructured property, a variable of the library's kind of name
    if (n.type === 'Identifier' && SEAM.test(n.name)) {
      const p = n._p;
      if (p && (isFn(p) && p.params.includes(n))) { b.set(n.name, b.get(n.name) || 'socket'); takes = true; }
      if (p && p.type === 'AssignmentPattern' && p.left === n) { b.set(n.name, b.get(n.name) || (/Server$/.test(n.name) ? 'server' : 'socket')); takes = true; }
      if (p && p.type === 'Property' && p.value === n && p._p && p._p.type === 'ObjectPattern') { b.set(n.name, b.get(n.name) || (/Server$/.test(n.name) ? 'server' : 'socket')); takes = true; }
    }
  }
  // a name derived from one (`const WSClass = WebSocketImpl || DefaultWS`) — to its fixed point
  for (let moved = true; moved;) {
    moved = false;
    for (const n of nodes) {
      const [id, init] = n.type === 'VariableDeclarator' ? [n.id, n.init] : n.type === 'AssignmentExpression' ? [n.left, n.right] : [null, null];
      if (!id || id.type !== 'Identifier' || !init || b.has(id.name) || !['Identifier', 'LogicalExpression', 'ConditionalExpression', 'MemberExpression'].includes(init.type)) continue;   // an alias of the constructor — never a socket made by it
      const used = collect(init).find((x) => x.type === 'Identifier' && b.get(x.name) && b.get(x.name) !== 'stream');
      if (used) { b.set(id.name, b.get(used.name) === 'module' ? 'module' : b.get(used.name)); moved = true; }
    }
  }
  return { b, takes };
}

/** a listener of `name` in `F`'s own run, unconditional, after `from` (a dial, an accept) — or before `before` (a raw hand-off) */
function heldIn(src, nodes, F, name, { from = null, before = null, creation = null, upTo = null } = {}) {
  const isListener = (n) => n.type === 'CallExpression' && (
    (n.callee.type === 'MemberExpression' && ['on', 'once', 'addListener', 'prependListener'].includes(n.callee.property.name) && textOf(src, n.callee.object) === name && n.arguments[0] && n.arguments[0].type === 'Literal' && n.arguments[0].value === 'error')
    || (/(?:^|\.)hold(?:Raw)?Socket$/.test(textOf(src, n.callee)) && n.arguments[0] && textOf(src, n.arguments[0]) === name));
  const ref = creation || before;
  const ownRun = (L) => {
    let f = fnOf(L);
    if (before && upTo && f !== F && (f === upTo || (f && isAncestor(upTo, f))) && isAncestor(f, before)) return !hasCond(L, f);   // a hand-off's holder in the listener (or a function enclosing the hand-off within it)
    if (f !== F) {   // an awaited Promise's executor runs before the wait
      const ex = f && f._p && f._p.type === 'NewExpression' && f._p.callee.type === 'Identifier' && f._p.callee.name === 'Promise' && f._p.arguments[0] === f ? f._p : null;
      if (!ex || fnOf(ex) !== F) return false;
    }
    return !hasCond(L, F);
  };
  const hasCond = (L, top) => { for (let p = L._p; p && p !== top; p = p._p) if (['IfStatement', 'ConditionalExpression', 'LogicalExpression', 'SwitchCase'].includes(p.type) && !(ref && isAncestor(p, ref))) return true; return false; };   // conditional: not on every path the socket takes
  const stops = (a, z, L) => nodes.some((n) => n.start >= a && n.start < z && (n.type === 'AwaitExpression' || n.type === 'YieldExpression' || n.type === 'ReturnStatement') && fnOf(n) === F && !isAncestor(n, L)
    && !(n.type === 'ReturnStatement' && creation && (() => { for (let p = n._p; p && p !== F; p = p._p) if (p.type === 'CatchClause' && p._p.type === 'TryStatement' && isAncestor(p._p.block, creation)) return true; return false; })()));
  for (const L of nodes) {
    if (!isListener(L) || !ownRun(L)) continue;
    if (from != null && L.start > from && !stops(from, L.start, L)) return true;
    if (before != null && L.end <= before.start) {
      const blk = (() => { for (let p = L._p; p; p = p._p) if (p.type === 'BlockStatement' || p.type === 'Program') return p; return null; })();
      if (blk && isAncestor(blk, before) && !nodes.some((n) => n.start >= L.end && n.start < before.start && (n.type === 'AwaitExpression' || n.type === 'YieldExpression') && (fnOf(n) === F || fnOf(n) === fnOf(L)))) return true;
    }
  }
  return false;
}

/** one file's text → its sites: { kind, at, line, name, held, text } and whether it takes the library */
function sitesOf(file, src, openers = OPENERS) {
  const ast = parse(src);
  if (!ast) return { sites: [{ kind: 'unread', at: `${file}:1`, line: '', text: 'the file does not parse', held: null }], takes: false };
  const nodes = nodesOf(ast), { b, takes } = bindingsOf(nodes), sites = [], rawListeners = [];
  const site = (kind, n, extra) => { const ln = lineOf(src, n.start); sites.push({ kind, at: `${file}:${ln}`, line: src.split('\n')[ln - 1], text: src.split('\n')[ln - 1].trim().slice(0, 110), code: textOf(src, n), ...extra }); };
  // the name a creation is bound to — through a conditional's branch too (the train form: `up = k ? opener(…) : new WebSocket(…)`)
  const boundName = (n) => {
    let q = n; while (q._p && q._p.type === 'ConditionalExpression' && q._p.test !== q) q = q._p;
    const p = q._p, nameNode = p && p.type === 'VariableDeclarator' && p.init === q ? p.id : p && p.type === 'AssignmentExpression' && p.right === q ? p.left : null;
    return nameNode && (nameNode.type === 'Identifier' || nameNode.type === 'MemberExpression') ? textOf(src, nameNode) : null;
  };
  for (const n of nodes) {
    if (n.type === 'NewExpression') {
      const c = n.callee, cName = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? c.property.name : null;
      let kind = null;
      if (isRequireWs(c)) kind = 'socket';
      else if (c.type === 'Identifier' && b.has(c.name)) kind = b.get(c.name) === 'module' ? 'socket' : b.get(c.name);
      else if (c.type === 'MemberExpression' && (b.get(textOf(src, c.object)) === 'module' || isRequireWs(c.object))) kind = /Server$/.test(cName) ? 'server' : 'socket';
      else if (cName && SEAM.test(cName)) kind = /Server$/.test(cName) ? 'server' : 'socket';   // any other `new` of the library's kind of name (fails toward red)
      if (!kind) continue;
      if (kind === 'server') { const o = n.arguments[0]; const noServer = !!(o && o.type === 'ObjectExpression' && o.properties.some((pr) => pr.key && (pr.key.name === 'noServer' || pr.key.value === 'noServer') && pr.value.type === 'Literal' && pr.value.value === true)); site('server', n, { held: noServer ? 'noServer' : null }); continue; }
      const name = boundName(n), F = fnOf(n);
      // an OPENER's own creation: excused while its function RETURNS that socket (each call of it is judged where it is made)
      const own = name && F && F.id ? openers.find((o) => o.file === file && o.name === F.id.name) : null;
      const returns = !!own && collect(F.body).some((r) => r.type === 'ReturnStatement' && r.argument && textOf(src, r.argument) === name && fnOf(r) === F);
      site('dial', n, { name, held: name && heldIn(src, nodes, F, name, { from: n.end, creation: n }) ? 'its run' : returns ? 'an opener: each call judged' : null, openerOf: returns ? own.name : null });
    } else if (n.type === 'CallExpression') {
      const a = n.arguments;
      if (n.callee.type === 'Identifier' && b.get(n.callee.name) === 'stream') { site('stream', n, { held: null }); continue; }
      // an OPENER's call (the train form): a dial, judged in its caller's run
      const oName = n.callee.type === 'Identifier' ? n.callee.name : n.callee.type === 'MemberExpression' && !n.callee.computed ? n.callee.property.name : null;
      if (oName && openers.some((o) => o.name === oName)) { const nm = boundName(n); site('dial', n, { name: nm, held: nm && heldIn(src, nodes, fnOf(n), nm, { from: n.end, creation: n }) ? 'its run' : null }); continue; }
      // r10237 (1): AN ACCEPT BY ROLE — every call of the library's accept method with a function callback, whatever its arguments are called
      const cb = n.callee.type === 'MemberExpression' && n.callee.property.name === 'handleUpgrade' ? [...a].reverse().find(isFn) : null;
      if (cb) {
        const nm = cb.params[0] && cb.params[0].type === 'Identifier' ? cb.params[0].name : null;
        site('accept', n, { name: nm, held: nm && heldIn(src, nodes, cb, nm, { from: cb.body.start }) ? 'its run' : null });
        continue;
      }
      // r10237 (1): AN UPGRADE LISTENER BY ROLE — `.on/.once/addListener/prependListener('upgrade', fn)` and the hub's own servers'
      // `attachToServers('upgrade', fn)`: fn's SECOND parameter is the raw socket, whatever its name; a listener by reference is a site
      const cName = n.callee.type === 'MemberExpression' ? n.callee.property.name : n.callee.type === 'Identifier' ? n.callee.name : null;
      if (['on', 'once', 'addListener', 'prependListener', 'attachToServers'].includes(cName) && a[0] && a[0].type === 'Literal' && a[0].value === 'upgrade' && a[1]) {
        if (!isFn(a[1])) { site('listener', n, { name: textOf(src, a[1]), held: null }); continue; }   // by reference: red until its row
        const raw = a[1].params[1] && a[1].params[1].type === 'Identifier' ? a[1].params[1].name : null;
        if (!raw) { site('listener', n, { name: '(no raw socket parameter)', held: null }); continue; }
        rawListeners.push({ fn: a[1], raw });
      }
    }
  }
  // every call inside an upgrade listener handed its raw socket (by its own name) is a HAND-OFF — but its accept (judged above) and its holders
  for (const { fn, raw } of rawListeners) {
    for (const c of collect(fn.body)) {
      if (c.type !== 'CallExpression' || !c.arguments.some((x) => x.type === 'Identifier' && x.name === raw)) continue;
      if (c.callee.type === 'MemberExpression' && c.callee.property.name === 'handleUpgrade' && c.arguments.some(isFn)) continue;
      if (/(?:^|\.)hold(?:Raw)?Socket$/.test(textOf(src, c.callee)) && c.arguments[0] && c.arguments[0].type === 'Identifier' && c.arguments[0].name === raw) continue;   // a holder takes the socket FIRST (heldIn's rule): a call only NAMED like one is a hand-off
      site('handoff', c, { name: raw, held: heldIn(src, nodes, fnOf(c), raw, { before: c, upTo: fn }) ? 'held before it' : null });
    }
  }
  return { sites, takes };
}

/** a row's pin: its text once in its file AS CODE (a statement starts there), within `within` lines after its anchor, no wait between */
function pinStands(pin, read) {
  let t = ''; try { t = read(pin.file); } catch { return `${pin.file} unreadable`; }
  if (t.split(pin.anchor).length !== 2) return `its anchor is not once in ${pin.file}`;
  if (t.split(pin.text).length !== 2) return `its holder's text is not once in ${pin.file}`;
  const at = t.indexOf(pin.text) + (pin.text.length - pin.text.trimStart().length), ast = parse(t);
  if (!ast || !collect(ast).some((n) => n.start === at && /Statement|Declaration/.test(n.type))) return `its holder's text is not code there (a comment, or inside another statement)`;
  const a = t.slice(0, t.indexOf(pin.anchor)).split('\n').length, p = t.slice(0, t.indexOf(pin.text)).split('\n').length;
  if (!(p >= a && p - a <= pin.within && t.indexOf(pin.text) > t.indexOf(pin.anchor))) return `its holder is not within ${pin.within} lines after its anchor (${p - a})`;
  const all = nodesOf(ast), fnNode = all.filter((n) => isFn(n) && n.start <= t.indexOf(pin.anchor) + pin.anchor.length && n.end > at).sort((x, y) => (y.start - x.start))[0];
  const anchorEnd = t.indexOf(pin.anchor) + pin.anchor.length;
  if (fnNode && collect(fnNode).some((n) => (n.type === 'AwaitExpression' || n.type === 'YieldExpression') && n.start >= anchorEnd && n.start < at && fnOf(n) === fnNode)) return `a wait stands between its anchor and its holder`;
  return null;
}

// 主开发 r13177 (lane bl-ci, a speed unit): THE PURE JUDGE, MEMOISED BY TEXT — sitesOf and pinStands are pure over the file, its EXACT text
// and the openers (the pin); judge() still reads EVERY file in every pass, and only a text it has judged already is answered from the memo
// (a RED control's replaced file is a new text: judged fresh). Nothing judged is mutated after.
const SITES_MEMO = new Map(), PIN_MEMO = new Map();   // file → Map(text → [openers, sites]) · pin → Map(text → verdict)
const sitesOfMemo = (file, src, openers = OPENERS) => {
  let byText = SITES_MEMO.get(file); if (!byText) SITES_MEMO.set(file, (byText = new Map()));
  const hit = byText.get(src); if (hit && hit[0] === openers) return hit[1];
  const res = sitesOf(file, src, openers); byText.set(src, [openers, res]); return res;
};
const pinStandsMemo = (pin, read) => {
  let t; try { t = read(pin.file); } catch { return pinStands(pin, read); }
  let byText = PIN_MEMO.get(pin); if (!byText) PIN_MEMO.set(pin, (byText = new Map()));
  if (!byText.has(t)) byText.set(t, pinStands(pin, () => t));
  return byText.get(t);
};
/** the whole judgement over a tree: { sites, faults, dead } */
function judge(files, read, rows = ROWS, other = OTHER, takers = TAKERS, openers = OPENERS) {
  const sites = [], faults = [], used = new Set(), otherSeen = new Set(), takerSeen = new Set(), openerSeen = new Set();
  for (const f of files) {
    const o = other.find(([p]) => f === p);
    const text = read(f);
    if (!MAY_HOLD.test(text)) { if (o) continue; continue; }   // no name of the library's kind, no require of it, no raw hand-off: nothing to judge
    const { sites: ss, takes } = sitesOfMemo(f, text, openers);
    if (o) { if (ss.length) otherSeen.add(o); continue; }
    if (takes && !ss.length && takers.some(([p]) => p === f)) takerSeen.add(f);
    else if (takes && !ss.length && !rows.some((r) => r.file === f)) faults.push(`${f}: it takes the socket library (or a seam for it) and makes no socket the census can judge — red until its row`);
    for (const s of ss) {
      sites.push(s);
      if (s.openerOf) openerSeen.add(s.openerOf);
      if (s.held) continue;
      // the row whose key is in the site's OWN call first (two hand-offs on one line: the train's keep and a stream's), then its line
      const r = rows.find((x) => x.file === f && s.code && s.code.includes(x.key)) || rows.find((x) => x.file === f && s.line.includes(x.key));
      if (!r) { faults.push(`${s.at} ${s.kind}${s.name ? ` [${s.name}]` : ''}: ${s.text} — not held in its own run (a listener on its name, before any wait or return), and no row names it`); continue; }
      used.add(r);
      const why = r.pin ? pinStandsMemo(r.pin, read) : r.to ? (sitesOfMemo(r.to, read(r.to)).sites.some((x) => x.kind === 'accept' && x.held) ? null : `${r.to} accepts nothing it holds`) : null;
      if (why) faults.push(`${s.at}: its row («${r.key}») — ${why}`);
    }
  }
  const dead = [...rows.filter((r) => !used.has(r)).map((r) => `row ${r.file} «${r.key}» names no unheld site`), ...other.filter((o) => !otherSeen.has(o)).map(([p]) => `${p} shows no site`), ...takers.filter(([p]) => !takerSeen.has(p)).map(([p]) => `taker ${p} no longer takes the library without a site`), ...openers.filter((o) => !openerSeen.has(o.name)).map((o) => `opener ${o.file} «${o.name}» makes and returns no socket`)];
  return { sites, faults, dead };
}

const treeFiles = () => {
  const out = ['server.js'];
  const walk = (dir) => { for (const n of fs.readdirSync(path.join(REPO, dir)).sort()) { const rel = `${dir}/${n}`; const st = fs.statSync(path.join(REPO, rel)); if (st.isDirectory()) walk(rel); else if (n.endsWith('.js')) out.push(rel); } };
  walk('src');
  return out;
};
const TREE_TEXT = new Map(), readTree = (f) => { if (!TREE_TEXT.has(f)) TREE_TEXT.set(f, fs.readFileSync(path.join(REPO, f), 'utf8')); return TREE_TEXT.get(f); };   // r13177: the tree does not change under the run
const WSH_SRC = readTree('src/ws-handler.js'), HOLD_LINE = WSH_SRC.split('\n').find((l) => l.startsWith(ROWS[0].pin.text)) || ROWS[0].pin.text;   // the page socket's holding line, whole (its comment too)

// 主开发 r13177 (lane bl-ci, a speed unit): THE FOUR CHILDREN (③'s page socket, good and deaf; ③b's proxy road, held and not) START HERE,
// before the census, each in a fresh process of its own (its own script, its own ports), and each is AWAITED where it is judged below
const MR = mutantCopies('live-socket-legs', REPO), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-live-socket-'));
const CHILD = path.join(tmp, 'page-socket.cjs');
fs.writeFileSync(CHILD, [
  "'use strict';",
  '// the page socket\'s leg (test-live-socket-census, row B-e351): a real client over a SMALL bound (this leg\'s own server: the hub\'s default',
  '// is not touched), and a text frame that is not valid UTF-8 — each on its own socket, to a server wired by the hub\'s own handler',
  'const [mod, repo, bound] = process.argv.slice(2);',
  "const rq = require('module').createRequire(repo + '/package.json');",
  "const { WebSocketServer, WebSocket } = rq('ws');",
  'const WSH = require(mod);',
  "const said = []; const warn0 = console.warn; console.warn = (...a) => { said.push(a.join(' ')); warn0(...a); };",
  "const wss = new WebSocketServer({ host: '127.0.0.1', port: 0, maxPayload: Number(bound) });",
  'wss._heartbeatTimer = true;   // no heartbeat in a leg (test-caps-held\'s own form)',
  "const ctx = new Proxy({ activeSessions: new Map(), WS_OPEN: 1, fs: require('fs'), path: require('path'), os: require('os'), telemetry: { record() { } }, serverNotice: () => 1, activeSessionsPayload: () => [], broadcastActiveSessions() { }, broadcastToSession() { }, refreshWebuiPids() { }, readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), readLayouts: () => ({}), writeLayouts() { } }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });",
  'WSH.registerWsHandler(wss, ctx);',
  'const one = (port, send) => new Promise((resolve) => {',
  "  const c = new WebSocket('ws://127.0.0.1:' + port + '/');",
  "  c.on('error', () => { });",
  "  c.on('open', () => send(c));",
  "  c.on('close', (code) => resolve(code));",
  '});',
  "wss.on('listening', async () => {",
  '  const port = wss.address().port;',
  "  const big = await one(port, (c) => c.send('x'.repeat(Number(bound) * 4)));",
  '  const bad = await one(port, (c) => c.send(Buffer.from([0x68, 0xff, 0xfe, 0x69]), { binary: false }));',
  '  setTimeout(() => {   // a turn later: a late throw would have ended this process by now',
  "    process.stdout.write(JSON.stringify({ alive: true, big, bad, said: said.filter((l) => l.includes('[live-socket]')) }) + '\\n');",
  '    process.exit(0);',
  '  }, 300);',
  '});',
  "setTimeout(() => { process.stdout.write(JSON.stringify({ alive: true, hung: true }) + '\\n'); process.exit(3); }, 15000);",
  '',
].join('\n'));
const DEAF = MR.write('src/ws-handler.js', anchored(WSH_SRC, HOLD_LINE + '\n', '', 'the page socket held'), 'page-socket-deaf');
const inChild = (mod) => new Promise((resolve) => {
  const c = spawn(process.execPath, [CHILD, mod, REPO, '1024'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let so = '', se = ''; c.stdout.on('data', (d) => { so += d; }); c.stderr.on('data', (d) => { se += d; });
  let hung = false; const kill = setTimeout(() => { hung = true; try { c.kill('SIGKILL'); } catch { } }, 25000);
  c.on('close', (code) => { clearTimeout(kill); let v = null; try { v = JSON.parse(so.trim().split('\n').pop()); } catch { } resolve({ code, hung, v, why: (se.match(/WS_ERR_[A-Z0-9_]+/) || [''])[0], tail: se.slice(-400) }); });
});
const CHILD_P = path.join(tmp, 'proxy-reset.cjs');
fs.writeFileSync(CHILD_P, [
  "'use strict';",
  '// the proxy road\'s leg (test-live-socket-census, 主开发 r10190 MUST one): unblocker (its installed version) handed a raw upgrade socket; its',
  '// upstream is dialled and never answers; the client resets meanwhile — with the hub\'s holder before the hand-off, or (the red) without it',
  'const [repo, hold] = process.argv.slice(2);',
  "const rq = require('module').createRequire(repo + '/package.json');",
  "const http = require('http'), net = require('net');",
  "const Unblocker = rq('unblocker');",
  "const { holdRawSocket } = require(repo + '/src/server/live-socket.js');",
  "const said = []; const warn0 = console.warn; console.warn = (...a) => { said.push(a.join(' ')); warn0(...a); };",
  "const unblocker = new Unblocker({ prefix: '/proxy/' });",
  'let client = null, dialled = false;',
  'const upstream = net.createServer(() => { dialled = true; if (client) setTimeout(() => client.resetAndDestroy(), 30); });   // dialled — and never answers',
  "upstream.listen(0, '127.0.0.1', () => {",
  '  const hub = http.createServer((q, s) => s.end());',
  "  hub.on('upgrade', (req, socket, head) => { if (hold === 'hold') holdRawSocket(socket, 'the embedded browser\\'s proxy'); unblocker.onUpgrade(req, socket, head); });",
  "  hub.listen(0, '127.0.0.1', () => {",
  "    client = net.connect(hub.address().port, '127.0.0.1', () => client.write('GET /proxy/http://127.0.0.1:' + upstream.address().port + '/ HTTP/1.1\\r\\nHost: 127.0.0.1\\r\\nConnection: Upgrade\\r\\nUpgrade: websocket\\r\\nSec-WebSocket-Version: 13\\r\\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\\r\\n\\r\\n'));",
  "    client.on('error', () => { });",
  '  });',
  '});',
  "setTimeout(() => { process.stdout.write(JSON.stringify({ alive: true, dialled, said: said.filter((l) => l.includes('[live-socket]')) }) + '\\n'); process.exit(0); }, 1500);",
  '',
].join('\n'));
const inChildP = (hold) => new Promise((resolve) => {
  const c = spawn(process.execPath, [CHILD_P, REPO, hold], { stdio: ['ignore', 'pipe', 'pipe'] });
  let so = '', se = ''; c.stdout.on('data', (d) => { so += d; }); c.stderr.on('data', (d) => { se += d; });
  let hung = false; const kill = setTimeout(() => { hung = true; try { c.kill('SIGKILL'); } catch { } }, 20000);
  c.on('close', (code) => { clearTimeout(kill); let v = null; try { v = JSON.parse(so.trim().split('\n').pop()); } catch { } resolve({ code, hung, v, why: (se.match(/ECONNRESET|EPIPE/) || [''])[0], tail: se.slice(-400) }); });
});
const KIDS = { g: inChild(path.join(REPO, 'src/ws-handler.js')), r: inChild(DEAF), pg: inChildP('hold'), pr: inChildP('none') };

console.log('① every live socket the hub\'s process accepts or dials holds its error from its creation (row B-e351) — on the syntax tree');
const FILES = treeFiles(), J = judge(FILES, readTree);
const n = (k) => J.sites.filter((s) => s.kind === k).length;
console.log(`  · ${FILES.length} files — ${n('accept')} accepts, ${n('dial')} dials, ${n('handoff')} raw hand-offs, ${n('server')} socket servers; ${ROWS.length} rows, ${OTHER.length} files not the hub's`);
for (const s of J.sites) console.log(`    ${s.held ? `held (${s.held})` : 'row'}  ${s.kind.padEnd(8)} ${s.at}${s.name ? ` [${s.name}]` : ''}`);
ok(n('accept') >= 5 && n('dial') >= 16 && n('handoff') >= 4 && J.faults.length === 0, `every accept, dial and raw hand-off is held in its own run, or its row's holder stands (${J.sites.length} sites)`, J.faults.join(' | '));
ok(J.dead.length === 0, '② no dead row (each names an unheld site; each file not the hub\'s still shows its sockets)', J.dead.join(' | '));
{
  // B-9d93 U1 (主开发 r11743): the hand-off is the wrapper's (the hub's sign-in cut, then the package's onUpgrade): read by its own text
  const proxy = J.sites.find((s) => s.kind === 'handoff' && /\.upgrade\(unblocker\)\(req, socket, head\)/.test(s.line));
  ok(!!proxy && proxy.held === 'held before it', `r10190 MUST one: the embedded browser's proxy road is a raw hand-off the census reads — held BEFORE it by the hub (${proxy ? proxy.at : 'NOT SEEN'})`);
  // ...and the fact it now guards (主开发 r11761): the socket handed to the package WITHOUT the wrapper's cut is not that road
  const direct = readTree('server.js').replace("require('./src/server/tailnet-door.js').upgrade(unblocker)(req, socket, head)", 'unblocker.onUpgrade(req, socket, head)');
  const rd = judge(FILES, (f) => (f === 'server.js' ? direct : readTree(f)));
  ok(direct !== readTree('server.js') && !rd.sites.some((s) => s.kind === 'handoff' && /\.upgrade\(unblocker\)\(req, socket, head\)/.test(s.line)), 'RED CONTROL (B-9d93 U1): a dispatcher that hands the socket to the package WITHOUT the wrapper\'s cut of the sign-in is NOT SEEN by the leg above — it goes red');
  // r11905 F6: A SECOND HAND-OFF IS HEARD — the red above covers a REPLACED hand-off; one added BESIDE the wrapped one would leave it
  // green. The census's own sites: NO bare hand-off of a socket to the package (its onUpgrade) in server.js
  const bareOf = (J0) => J0.sites.filter((s) => s.kind === 'handoff' && /^server\.js:/.test(s.at) && /\bonUpgrade\s*\(/.test(s.line));
  ok(bareOf(J).length === 0, `r11905 F6: server.js hands NO socket to the package bare — the wrapper's is its one hand-off (${bareOf(J).map((s) => s.at).join(', ') || 'none'})`);
  const WRAPPED = "require('./src/server/tailnet-door.js').upgrade(unblocker)(req, socket, head)";
  const beside = readTree('server.js').replace(`${WRAPPED};`, `${WRAPPED};\n    unblocker.onUpgrade(req, socket, head);`);   // a line of its own (a site is read by its line)
  const rb = judge(FILES, (f) => (f === 'server.js' ? beside : readTree(f)));
  ok(beside !== readTree('server.js') && bareOf(rb).length === 1 && rb.sites.some((s) => s.kind === 'handoff' && /\.upgrade\(unblocker\)\(req, socket, head\)/.test(s.line)), 'RED CONTROL (r11905 F6): a bare hand-off added BESIDE the wrapped one (the wrapped one still seen) is counted — the leg above goes red');
}

console.log('② red controls over scratch texts (each judged on its syntax tree)');
const scratch = (text, file = 'x.js') => judge([file], () => text, [], [], []);
const red = (text) => scratch(text).faults.length > 0, green = (text) => scratch(text).faults.length === 0 && scratch(text).sites.length > 0;
ok(red("const WebSocket = require('ws');\nconst s = new WebSocket(u);\nsend(s);\n") && green("const WebSocket = require('ws');\nconst s = new WebSocket(u);\ns.on('error', () => { });\n"), 'c1 a dial with no listener is RED; its held form passes');
ok(red("const { WebSocket } = require('ws');\nconst s = new WebSocket(u);\nrs.on('error', () => { });\nx.s.on('error', () => { });\n"), 'c2 a NEIGHBOUR\'s listener (another name, or a member of another) never holds it: RED');
ok(red("async function f() {\n  const s = new WS(u);\n  await ready;\n  s.on('error', () => { });\n}\n"), 'c3 a listener AFTER A WAIT is RED');
ok(red("const s = new WS(u); // s.on('error', () => { });\n") && red("const s = new WS(u); //s.on('error', () => { });\n") && red("const s = new WS(u); /* s.on('error', () => { }); */\n") && red("const s = new WS(u); log(\"s.on('error', f)\");\n"),
  'c4 a listener in a COMMENT (any form) or a STRING is never code: RED');
ok(red("const s = new WS(u);\ns.on('open', () => {\n  s.on('error', () => { });\n});\n") && red("const s = new WS(u); s.on('open', () => s.on('error', f));\n") && red("const s = new WS(u); p.then(() => s.on('error', f));\n") && red("const s = new WS(u); setTimeout(() => s.on('error', f), 10);\n"),
  'c5 a listener in a LATER callback (an \'open\' handler, a .then, a timer — on its own line or one line) is RED');
ok(red("wss.handleUpgrade(req, socket, head, (ws) => { route(ws); });\n") && green("wss.handleUpgrade(req, socket, head, (ws) => { holdSocket(ws, 'x'); route(ws); });\n")
  && green("wss.handleUpgrade(req, socket, head, (ws) => {\n  ws.on('error', () => { });\n  route(ws);\n});\n"), 'c6 an ACCEPT with no listener in its callback is RED; held in its own run passes');
ok(red("const w = new WebSocketServer({ port: 0 });\n") && green("const w = new WebSocketServer({ noServer: true });\n"), 'c7 a LISTENING socket server is RED; noServer passes');
ok(red("const { WebSocket } = require('ws');\ntrack(new WebSocket(u));\n") && red("server.on('upgrade', (req, socket, head) => { x.handleUpgrade(req, socket, head); });\n"), 'c8 a dial with NO NAME and a raw hand-off with no holder are RED');
ok(green("function f() {\n  let ws = null;\n  try {\n    ws = new WSClass(u, {\n      a: 1,\n    });\n  } catch (e) { return; }\n  ws.on('error', () => { });\n}\n"), 'c9 a dial in a `try` (its catch returns: the creation failed), held after it in its block, passes');
ok(green("async function f() {\n  let ws = null; try { ws = new WebSocketImpl(u); } catch (e) { return; }\n  const opened = await new Promise((r) => { ws.once('open', () => r(true)); ws.once('error', () => r(false)); });\n}\n")
  && red("async function f() {\n  let ws = null; try { ws = new WebSocketImpl(u); } catch (e) { return; }\n  await later(); ws.on('error', () => { });\n}\n"), 'c10 an awaited Promise\'s executor holds it (it runs before the wait); a listener after an await is RED');
ok(red("const { WebSocket: Sock } = require('ws');\nconst s = new Sock(u);\n") && red("const ws = require('ws');\nconst s = new ws.WebSocket(u);\n") && red("const s = new (require('ws'))(u);\n") && red("function make({ WebSocketImpl }) { const Impl = WebSocketImpl; const s = new Impl(u); return s; }\n"),
  'c11 r10190 MUST two: the constructor under ANOTHER NAME — renamed, a member of the library, inline, a seam renamed again — is SEEN (and red unheld)');
ok(red("const ws = require('ws');\nmodule.exports = { ws };\n") && red("const { createWebSocketStream } = require('ws');\nconst d = createWebSocketStream(s);\n"), 'c12 a file that TAKES the library and makes nothing judged is RED until its row; a stream over a socket is a site');
ok(red("wss.handleUpgrade(req, socket, head, (ws) => {\n  if (bad) { refuse(ws, 'x'); return; }\n  ws.on('error', f);\n});\n") && red("function f() {\n  const s = new WS(u);\n  if (!ok) return;\n  s.on('error', g);\n}\n"),
  'c13 r10190 MUST two: an EARLY RETURN before the holder leaves that path unheld — RED');
ok(red("const s = new WS(u);\nif (a) s.on('error', f);\n") && red("const s = new WS(u);\na && s.on('error', f);\n"), 'c14 a CONDITIONAL listener (not on every path) is RED');
ok(red("server.on('upgrade', (req, socket, head) => {\n  if (p) lib.onUpgrade(req, socket, head);\n});\n") && green("server.on('upgrade', (req, socket, head) => {\n  if (p) { holdRawSocket(socket, 'x'); lib.onUpgrade(req, socket, head); }\n});\n")
  && red("server.on('upgrade', (req, socket, head) => {\n  if (q) holdRawSocket(socket, 'x');\n  lib.anyName(req, socket, head);\n});\n"), 'c15 r10190 MUST one: a RAW HAND-OFF under ANY name is read by its three arguments — held BEFORE it in its block passes; none, or a conditional one, is RED');
ok(red("server.on('upgrade', (q, s, h) => lib.onUpgrade(q, s, h));\n") && green("server.on('upgrade', (q, s, h) => { holdRawSocket(s, 'x'); lib.onUpgrade(q, s, h); });\n") && red("hub.attachToServers('upgrade', (rq, conn, hd) => { relay(conn); });\n"),
  'c18 r10237 (1): an upgrade listener\'s RENAMED arguments — its raw socket is its SECOND parameter, whatever its name: handed on unheld is RED, held before it passes');
ok(red("server.on('upgrade', onUp);\n") && red("srv.once('upgrade', this.handle);\n") && red("hub.attachToServers('upgrade', routes.upgrade);\n"), 'c19 r10237 (1): a listener passed BY REFERENCE (a name or a member) is a site, RED until its row');
ok(red("wss.handleUpgrade(q, sock, hd, (c) => route(c));\n") && green("wss.handleUpgrade(q, sock, hd, (c) => { holdSocket(c, 'x'); route(c); });\n"), 'c20 r10237 (1): an ACCEPT whose arguments have other names is an accept by its role — unheld RED, held passes');
// THE TRAIN FORM (主开发 r10335): its three readings — each red in its fault, its held form passing
{
  const O = [{ file: 'x.js', name: 'open', why: 'a control' }];
  const jo = (text) => judge(['x.js'], () => text, [], [], [], O), redO = (text) => jo(text).faults.length > 0, greenO = (text) => jo(text).faults.length === 0 && jo(text).sites.length > 0;
  const OPEN = "function open(u, WebSocketImpl) {\n  const ws = new WebSocketImpl(u);\n  return ws;\n}\n";
  ok(redO(OPEN + "function f() { const s = open(u, null); send(s); }\n") && greenO(OPEN + "function f() { const s = open(u, null); s.on('error', () => { }); }\n")
    && redO("function open(u, WebSocketImpl) {\n  const ws = new WebSocketImpl(u);\n  keep(ws);\n}\n") && jo("function g() { }\n").dead.length === 1,
    'c21 the train form: an OPENER\'s call is a dial (unheld RED, held passes); an opener that does not return its socket is RED; a stale opener is a dead row');
  ok(redO(OPEN + "function f(k) { let s; s = k ? open(u, null) : new WebSocketImpl(u); send(s); }\n") && greenO(OPEN + "function f(k) { let s; s = k ? open(u, null) : new WebSocketImpl(u); s.on('error', () => { }); }\n"),
    'c22 the train form: a creation bound through a conditional\'s branch is judged by its name — unheld RED, held passes');
  const keepFirst = scratch("server.on('upgrade', (req, socket, head) => {\n  auth.holdSocket(req, socket);\n  holdRawSocket(socket, 'x');\n  lib.onUpgrade(req, socket, head);\n});\n");
  ok(keepFirst.faults.length === 1 && /auth\.holdSocket\(req, socket\)/.test(keepFirst.faults[0])
    && green("server.on('upgrade', (req, socket, head) => {\n  holdRawSocket(socket, 'x');\n  auth.holdSocket(req, socket);\n  lib.onUpgrade(req, socket, head);\n});\n"),
    'c23 the train form: a call only NAMED like a holder (the socket not its first argument: the train\'s keep) is a hand-off — before the holder RED, after it passes');
}
{
  const t = readTree('src/ws-handler.js'), cut = t.replace(HOLD_LINE + '\n', ''), cmt = t.replace(HOLD_LINE, '    /*\n' + HOLD_LINE + '\n    */');
  const r1 = judge(FILES, (f) => (f === 'src/ws-handler.js' ? cut : readTree(f))), r2 = judge(FILES, (f) => (f === 'src/ws-handler.js' ? cmt : readTree(f)));
  ok(t !== cut && r1.faults.some((x) => x.includes("holder's text is not once")) && r2.faults.some((x) => x.includes('not code there')), 'c16 a row\'s holder that went away — or was commented out — reds its row (the page socket\'s hold, in src/ws-handler.js)');
  const SJ = readTree('server.js'), noHold = SJ.replace("require('./src/server/live-socket.js').holdRawSocket(socket, 'the embedded browser\\'s proxy'); ", '');
  const r3 = judge(FILES, (f) => (f === 'server.js' ? noHold : readTree(f)));
  ok(SJ !== noHold && r3.faults.some((x) => /\.upgrade\(unblocker\)/.test(x)), 'c17 the proxy road without the hub\'s holder is RED in the census (a raw hand-off, no row)');
}

console.log('③ the page socket\'s leg — a server wired by the hub\'s own handler, in a child');
const g = await KIDS.g, r = await KIDS.r;   // started above the census (r13177)
const lines = (g.v && Array.isArray(g.v.said)) ? g.v.said : [];
ok(g.code === 0 && !!g.v && g.v.alive === true && g.v.big === 1009 && g.v.bad === 1007,
  `a message over the bound and a frame that is not valid UTF-8 each end THAT socket (closed ${g.v && g.v.big} and ${g.v && g.v.bad}); the hub lives`, JSON.stringify({ code: g.code, v: g.v, tail: g.tail }));
ok(lines.length === 2 && lines.filter((l) => l.includes('WS_ERR_UNSUPPORTED_MESSAGE_LENGTH')).length === 1 && lines.filter((l) => l.includes('WS_ERR_INVALID_UTF8')).length === 1,
  `each fault is said ONCE, with its code (${lines.length} lines)`, JSON.stringify(lines));
ok(!r.hung && r.code !== 0 && r.why === 'WS_ERR_UNSUPPORTED_MESSAGE_LENGTH',
  `RED (the holding line cut): the child dies by the uncaught throw (${r.hung ? 'HUNG' : `${r.why || 'no code'}, exit ${r.code}`})`, JSON.stringify({ code: r.code, why: r.why, tail: r.tail }));

console.log('③b the embedded browser\'s proxy road — a client that resets while the upstream is still being dialled, in a child');
{
  const pg = await KIDS.pg, pr = await KIDS.pr;   // started above the census (r13177)
  ok(pg.code === 0 && !!pg.v && pg.v.alive === true && pg.v.dialled === true && pg.v.said.length === 1 && /ECONNRESET|EPIPE/.test(pg.v.said[0]),
    `the proxy road, HELD before the hand-off: a client that resets while its upstream is dialled ends THAT socket, said once (${pg.v && pg.v.said[0]}); the hub alive`, JSON.stringify({ code: pg.code, v: pg.v, tail: pg.tail }));
  ok(!pr.hung && pr.code !== 0 && pr.why === 'ECONNRESET', `RED (no holder — unblocker 2.3.1 alone): the child DIES by the uncaught reset (${pr.hung ? 'HUNG' : `${pr.why || 'no code'}, exit ${pr.code}`}) — the hub could die there`, JSON.stringify({ code: pr.code, v: pr.v, tail: pr.tail }));
}

console.log('③c the page after the hub closed its socket for a frame — its own module (src/lib/ws.js, its one import stubbed)');
{
  const { pathToFileURL } = await import('node:url');
  const WSJ = readTree('src/lib/ws.js');
  const stub = (src) => anchored(src, "import { metric } from './telemetry-client.js';", 'const metric = () => { };', 'the page module\'s one import, stubbed');
  const write = (src, tag) => { const f = path.join(tmp, `ws-${tag}.mjs`); fs.writeFileSync(f, stub(src)); return f; };
  // THE LINED LAW (f77fe9978), the red: the LARGEST frame since the page last heard the hub was marked at BOTH closes, and its text KEPT
  const LINED = (src) => {
    const a = src.indexOf('  _refusedAt(code) {\n'), endMark = '    this.onRefused(code);\n  }\n', b = src.indexOf(endMark, a);
    if (a < 0 || b < 0) throw new Error('the page\'s refusal moved: read it again');
    const old = "  _refusedAt(code) {\n    const u = this._unheard || []; this._unheard = [];\n    if (code !== 1009 && code !== 1007) return;\n    const m = u.reduce((x, y) => (y.length > x.length ? y : x), '');\n    if (m) { (this._refused || (this._refused = new Set())).add(m); for (const r of [...(this._resends || [])]) if (wireText(r.msg) === m) r.stop(); }\n" + endMark;
    return anchored(src.slice(0, a) + old + src.slice(b + endMark.length), 'u.push(m.length);', 'u.push(m);', 'the lined law kept each frame\'s text');
  };
  class FakeWS { constructor(u) { this.url = u; this.sent = []; this.readyState = 0; FakeWS.all.push(this); } send(m) { this.sent.push(m); } open() { this.readyState = 1; if (this.onopen) this.onopen(); } close(code) { this.readyState = 3; if (this.onclose) this.onclose({ code }); } }
  const MB2 = 'x'.repeat(2 * 1048576);
  const run = async (file, scene) => {
    FakeWS.all = [];
    const keep = { WebSocket: globalThis.WebSocket, location: globalThis.location, window: globalThis.window, fetch: globalThis.fetch, setTimeout: globalThis.setTimeout };
    Object.assign(globalThis, { WebSocket: FakeWS, location: { protocol: 'http:', host: 'hub' }, window: {}, fetch: async () => ({ status: 200 }), setTimeout: () => ({ unref() { } }) });
    try {
      const { WsManager } = await import(pathToFileURL(file).href + '?' + Math.random());
      const m = new WsManager(), said = [];
      m.onRefused = (code) => said.push(code);
      FakeWS.all[0].open();
      scene(m, FakeWS);
      m.connect(); const last = FakeWS.all[FakeWS.all.length - 1]; last.open();   // the reconnect (its timer's own act, done now)
      return { said, m, last };
    } finally { Object.assign(globalThis, keep); }
  };
  // (i) a too-large close after a frame the hub sent had cleared the list: what is left is a small attach — never the one refused
  const s1 = (m, W) => { m.send({ type: 'chat-input', text: MB2 }); W.all[0].onmessage({ data: JSON.stringify({ type: 'sessions-changed' }) }); m.request({ type: 'attach', sessionId: 's1' }, () => false, { resend: true }); W.all[0].close(1009); };
  // (ii) a close for text the hub could not read: nothing is marked
  const s2 = (m, W) => { m.request({ type: 'attach', sessionId: 's2' }, () => false, { resend: true }); W.all[0].close(1007); };
  // (iii) a too-large request marked to be sent again: stopped — and nothing of it kept
  const s3 = (m, W) => { m.request({ type: 'attach', sessionId: 's3', pad: MB2 }, () => false, { resend: true }); W.all[0].close(1009); };
  const sentAgain = (r, sid) => r.last.sent.some((x) => x.includes(`"sessionId":"${sid}"`));
  const bigKept = (m) => { const seen = new Set(); const walk = (v, d) => { if (d > 3 || v == null) return false; if (typeof v === 'string') return v.length >= 1048576; if (typeof v !== 'object' || seen.has(v)) return false; seen.add(v); const vals = v instanceof Map ? [...v.values()] : v instanceof Set ? [...v] : Array.isArray(v) ? v : Object.values(v); return vals.some((x) => walk(x, d + 1)); }; return Object.entries(m).some(([k, v]) => k !== 'ws' && walk(v, 0)); };
  const F = write(WSJ, 'page'), R = write(LINED(WSJ), 'page-lined');
  const g1 = await run(F, s1), g2 = await run(F, s2), g3 = await run(F, s3), r1 = await run(R, s1), r2 = await run(R, s2), r3 = await run(R, s3);
  ok(sentAgain(g1, 's1') && g1.said.join() === '1009' && sentAgain(g2, 's2') && g2.said.join() === '1007',
    `r10237 (2) THE PAGE NEVER SILENCES A HEALTHY REQUEST: after a too-large close whose frame a hub frame had cleared, and after an unreadable-text close, the small request IS sent again — each close said once (${g1.said}, ${g2.said})`);
  ok(!sentAgain(g3, 's3') && g3.said.join() === '1009' && !bigKept(g3.m), 'a too-large request (a megabyte or more) marked to be sent again is STOPPED, said once, and NOTHING of it is kept');
  ok(!sentAgain(r1, 's1') && !sentAgain(r2, 's2') && bigKept(r3.m), 'RED (the lined law: the largest frame marked at both closes, its text kept): the small request is silenced at both closes, and the refused text is kept');
}

console.log('③d the journal\'s bound — one kind of socket said at most so many times a minute');
{
  const { EventEmitter } = await import('node:events');
  const burst = (mod, kind) => {
    const lines = [], log = { warn: (l) => lines.push(l) }; let t = 1000000;
    const fault = () => { const e = new EventEmitter(); e.readyState = 2; mod.holdSocket(e, kind, { log, now: () => t }); e.emit('error', Object.assign(new Error('x'), { code: 'WS_ERR_X' })); };
    for (let i = 0; i < 20; i++) fault();
    t += 61000; fault();
    return lines;
  };
  const LS = require(path.join(REPO, 'src/server/live-socket.js')), L1 = burst(LS, 'a leg\'s kind');
  ok(L1.length === LS.SAY_PER_MIN + 1 && /and 14 more of this kind in the minute before, unsaid/.test(L1[L1.length - 1]),
    `r10190 (b) 20 faults of one kind in a minute: ${LS.SAY_PER_MIN} said, the rest counted — and said as a count with the kind's next fault (${L1.length} lines)`, L1.slice(-2).join(' | '));
  const NOBOUND = MR.write('src/server/live-socket.js', anchored(readTree('src/server/live-socket.js'), 'const SAY_PER_MIN = 6,', 'const SAY_PER_MIN = Infinity,', 'the journal\'s bound'), 'no-bound');
  const L2 = burst(require(NOBOUND), 'a red kind');
  ok(L2.length === 21, `RED (the bound cut): every fault a line (${L2.length})`);
}
for (const x of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 1, label: '' })) ok(x.pass === true, x.name + (x.pass ? '' : ' — ' + x.detail));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
